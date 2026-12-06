// A tiny SQL engine for teaching: tokenizer, parser, planner and executor with row counters at every stage.

export type Value = number | string;
export type Row = Record<string, Value>;
export type Op = '=' | '!=' | '<' | '<=' | '>' | '>=';

export interface Condition {
  column: string;
  op: Op;
  value: Value;
}

export interface Select {
  columns: string[] | '*';
  table: string;
  where: Condition[];
  orderBy: { column: string; desc: boolean } | null;
  limit: number | null;
}

export type Token = { kind: 'word' | 'number' | 'string' | 'op' | 'punct'; text: string };

export class SqlError extends Error {}

const KEYWORDS = new Set(['SELECT', 'FROM', 'WHERE', 'AND', 'ORDER', 'BY', 'ASC', 'DESC', 'LIMIT']);

export function tokenize(sql: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < sql.length) {
    const c = sql[i] as string;
    if (/\s/.test(c)) {
      i++;
    } else if (/[A-Za-z_]/.test(c)) {
      let j = i;
      while (j < sql.length && /[A-Za-z0-9_]/.test(sql[j] as string)) j++;
      out.push({ kind: 'word', text: sql.slice(i, j) });
      i = j;
    } else if (/[0-9]/.test(c)) {
      let j = i;
      while (j < sql.length && /[0-9.]/.test(sql[j] as string)) j++;
      out.push({ kind: 'number', text: sql.slice(i, j) });
      i = j;
    } else if (c === "'") {
      const j = sql.indexOf("'", i + 1);
      if (j < 0) throw new SqlError('unterminated string');
      out.push({ kind: 'string', text: sql.slice(i + 1, j) });
      i = j + 1;
    } else if ('<>!='.includes(c)) {
      const two = sql.slice(i, i + 2);
      const op = ['<=', '>=', '!='].includes(two) ? two : c;
      if (!['=', '!=', '<', '<=', '>', '>='].includes(op)) throw new SqlError(`unknown operator ${op}`);
      out.push({ kind: 'op', text: op });
      i += op.length;
    } else if (',;*'.includes(c)) {
      out.push({ kind: 'punct', text: c });
      i++;
    } else {
      throw new SqlError(`unexpected character "${c}"`);
    }
  }
  return out;
}

export function parse(sql: string): Select {
  const tokens = tokenize(sql);
  let p = 0;
  const peek = (): Token | undefined => tokens[p];
  const isWord = (w: string): boolean => {
    const t = peek();
    return !!t && t.kind === 'word' && t.text.toUpperCase() === w;
  };
  const expectWord = (w: string): void => {
    if (!isWord(w)) throw new SqlError(`expected ${w}`);
    p++;
  };
  const ident = (): string => {
    const t = peek();
    if (!t || t.kind !== 'word' || KEYWORDS.has(t.text.toUpperCase())) throw new SqlError(`expected a name`);
    p++;
    return t.text;
  };
  const literal = (): Value => {
    const t = peek();
    if (!t) throw new SqlError('expected a value');
    p++;
    if (t.kind === 'number') return Number(t.text);
    if (t.kind === 'string') return t.text;
    throw new SqlError(`expected a value, got ${t.text}`);
  };

  expectWord('SELECT');
  let columns: string[] | '*';
  if (peek()?.text === '*') {
    p++;
    columns = '*';
  } else {
    columns = [ident()];
    while (peek()?.text === ',') {
      p++;
      columns.push(ident());
    }
  }
  expectWord('FROM');
  const table = ident();
  const where: Condition[] = [];
  if (isWord('WHERE')) {
    p++;
    do {
      const column = ident();
      const op = peek();
      if (!op || op.kind !== 'op') throw new SqlError('expected a comparison');
      p++;
      where.push({ column, op: op.text as Op, value: literal() });
    } while (isWord('AND') && ++p);
  }
  let orderBy: Select['orderBy'] = null;
  if (isWord('ORDER')) {
    p++;
    expectWord('BY');
    const column = ident();
    let desc = false;
    if (isWord('DESC')) {
      desc = true;
      p++;
    } else if (isWord('ASC')) p++;
    orderBy = { column, desc };
  }
  let limit: number | null = null;
  if (isWord('LIMIT')) {
    p++;
    const n = literal();
    if (typeof n !== 'number' || n < 0) throw new SqlError('LIMIT needs a positive number');
    limit = n;
  }
  while (peek()?.text === ';') p++;
  if (p < tokens.length) throw new SqlError(`unexpected ${tokens[p]?.text}`);
  return { columns, table, where, orderBy, limit };
}

export interface Table {
  name: string;
  rows: Row[];
  indexes: Set<string>;
}

export interface Plan {
  steps: Array<{
    op: 'scan' | 'index' | 'filter' | 'sort' | 'limit' | 'project';
    detail: string;
    rowsIn: number;
    rowsOut: number;
  }>;
  rows: Row[];
}

function test(row: Row, c: Condition): boolean {
  const v = row[c.column];
  if (v === undefined) return false;
  switch (c.op) {
    case '=':
      return v === c.value;
    case '!=':
      return v !== c.value;
    case '<':
      return v < c.value;
    case '<=':
      return v <= c.value;
    case '>':
      return v > c.value;
    case '>=':
      return v >= c.value;
  }
}

/** Runs the query and records each step. With an index on the first equality column, only matching rows are read. */
export function execute(q: Select, tables: Record<string, Table>): Plan {
  const t = tables[q.table];
  if (!t) throw new SqlError(`no table "${q.table}"`);
  const cols = t.rows[0] ? Object.keys(t.rows[0]) : [];
  for (const c of q.where) if (!cols.includes(c.column)) throw new SqlError(`no column "${c.column}"`);
  if (q.orderBy && !cols.includes(q.orderBy.column)) throw new SqlError(`no column "${q.orderBy.column}"`);
  if (q.columns !== '*') for (const c of q.columns) if (!cols.includes(c)) throw new SqlError(`no column "${c}"`);

  const steps: Plan['steps'] = [];
  const eq = q.where.find((c) => c.op === '=' && t.indexes.has(c.column));
  let rows: Row[];
  if (eq) {
    rows = t.rows.filter((r) => r[eq.column] === eq.value);
    steps.push({
      op: 'index',
      detail: `${q.table}.${eq.column} = ${String(eq.value)}`,
      rowsIn: t.rows.length,
      rowsOut: rows.length,
    });
  } else {
    rows = [...t.rows];
    steps.push({ op: 'scan', detail: q.table, rowsIn: t.rows.length, rowsOut: rows.length });
  }
  for (const c of q.where) {
    if (eq && c === eq) continue;
    const before = rows.length;
    rows = rows.filter((r) => test(r, c));
    steps.push({ op: 'filter', detail: `${c.column} ${c.op} ${String(c.value)}`, rowsIn: before, rowsOut: rows.length });
  }
  if (q.orderBy) {
    const { column, desc } = q.orderBy;
    rows = [...rows].sort((a, b) => {
      const x = a[column] ?? 0;
      const y = b[column] ?? 0;
      const r = x < y ? -1 : x > y ? 1 : 0;
      return desc ? -r : r;
    });
    steps.push({ op: 'sort', detail: `${column}${desc ? ' DESC' : ''}`, rowsIn: rows.length, rowsOut: rows.length });
  }
  if (q.limit !== null) {
    const before = rows.length;
    rows = rows.slice(0, q.limit);
    steps.push({ op: 'limit', detail: String(q.limit), rowsIn: before, rowsOut: rows.length });
  }
  const projected =
    q.columns === '*' ? rows : rows.map((r) => Object.fromEntries((q.columns as string[]).map((c) => [c, r[c] ?? ''])));
  steps.push({
    op: 'project',
    detail: q.columns === '*' ? '*' : q.columns.join(', '),
    rowsIn: rows.length,
    rowsOut: projected.length,
  });
  return { steps, rows: projected };
}

export const SAMPLE: Table = {
  name: 'cities',
  indexes: new Set(['country']),
  rows: [
    { id: 1, city: 'Paris', country: 'FR', population: 2161 },
    { id: 2, city: 'Lyon', country: 'FR', population: 522 },
    { id: 3, city: 'Berlin', country: 'DE', population: 3645 },
    { id: 4, city: 'Munich', country: 'DE', population: 1472 },
    { id: 5, city: 'Madrid', country: 'ES', population: 3223 },
    { id: 6, city: 'Seville', country: 'ES', population: 681 },
    { id: 7, city: 'Rome', country: 'IT', population: 2873 },
    { id: 8, city: 'Milan', country: 'IT', population: 1352 },
    { id: 9, city: 'Lisbon', country: 'PT', population: 545 },
    { id: 10, city: 'Porto', country: 'PT', population: 232 },
    { id: 11, city: 'Vienna', country: 'AT', population: 1897 },
    { id: 12, city: 'Graz', country: 'AT', population: 291 },
  ],
};

// Interface: query box, index switch, stage table with row counts, tokens, tree and result.
import { applyStatic, detectLang, lang, onLang, setLang, t, pick } from './i18n';
import { EXAMPLES } from './examples';
import { SAMPLE, SqlError, execute, parse, tokenize, type Plan, type Table } from './engine';

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const node = document.getElementById(id);
  if (!node) throw new Error(`missing #${id}`);
  return node as T;
};

let indexOn = true;
const table = (): Table => ({ ...SAMPLE, indexes: indexOn ? new Set(['country']) : new Set() });

function stageLabel(op: string): string {
  return t('st_' + op);
}

function renderTable(rows: Array<Record<string, string | number>>, cols: string[]): HTMLTableElement {
  const tbl = document.createElement('table');
  const head = tbl.createTHead().insertRow();
  for (const c of cols) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = c;
    head.append(th);
  }
  const body = tbl.createTBody();
  for (const r of rows) {
    const tr = body.insertRow();
    for (const c of cols) tr.insertCell().textContent = String(r[c] ?? '');
  }
  return tbl;
}

function run(): void {
  const sql = $<HTMLTextAreaElement>('sql').value;
  const stages = $('stages');
  const out = $('result');
  const tokensBox = $('tokens');
  const treeBox = $('tree');
  stages.replaceChildren();
  out.replaceChildren();
  $('error').textContent = '';
  try {
    tokensBox.textContent = tokenize(sql)
      .map((x) => x.text)
      .join('  ');
    const q = parse(sql);
    treeBox.textContent = JSON.stringify(q, null, 2);
    const plan: Plan = execute(q, { [q.table]: table() });
    const cols = q.columns === '*' ? Object.keys(plan.rows[0] ?? table().rows[0] ?? {}) : q.columns;
    for (const s of plan.steps) {
      const li = document.createElement('li');
      const label = document.createElement('strong');
      label.textContent = stageLabel(s.op);
      li.append(label, ` ${s.detail} — ${s.rowsIn} → ${s.rowsOut}`);
      stages.append(li);
    }
    // The first stage is what touches the table: a full scan produces every row, an index lookup only the matches.
    const read = plan.steps[0]?.rowsOut ?? 0;
    const total = table().rows.length;
    const summary = document.createElement('p');
    summary.className = 'muted';
    summary.textContent = `${t('rowsRead')}: ${read} / ${total} · ${t('rowsKept')}: ${plan.rows.length}`;
    out.append(summary);
    out.append(renderTable(plan.rows, cols));
  } catch (e) {
    const msg = e instanceof SqlError ? e.message : e instanceof Error ? e.message : String(e);
    $('error').textContent = t('error') + msg;
  }
}

function renderExamples(): void {
  const sel = $<HTMLSelectElement>('example');
  sel.replaceChildren();
  EXAMPLES.forEach((ex, i) => {
    const o = document.createElement('option');
    o.value = String(i);
    o.textContent = pick(ex);
    sel.append(o);
  });
}

function boot(): void {
  setLang(detectLang());
  applyStatic();
  renderExamples();
  $<HTMLTextAreaElement>('sql').value = EXAMPLES[0]?.sql ?? '';
  $('run').addEventListener('click', run);
  $('load-example').addEventListener('click', () => {
    $<HTMLTextAreaElement>('sql').value = EXAMPLES[Number($<HTMLSelectElement>('example').value)]?.sql ?? '';
    run();
  });
  $<HTMLInputElement>('index-on').addEventListener('change', (ev) => {
    indexOn = (ev.target as HTMLInputElement).checked;
    run();
  });
  $('lang').addEventListener('click', () => setLang(lang() === 'en' ? 'fr' : 'en'));
  onLang(() => {
    applyStatic();
    renderExamples();
    run();
  });
  run();
  const dlg = $<HTMLDialogElement>('onboard');
  if (!localStorage.getItem('sql-xray:onboarded') && typeof dlg.showModal === 'function') {
    dlg.showModal();
    dlg.addEventListener('close', () => {
      try {
        localStorage.setItem('sql-xray:onboarded', '1');
      } catch {
        // ignore blocked storage
      }
    });
  }
  document.body.dataset['ready'] = 'true';
}

boot();

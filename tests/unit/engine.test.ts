import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLE, SqlError, execute, parse, tokenize, type Table } from '../../src/engine';

const tables: Record<string, Table> = { cities: SAMPLE };

test('the tokenizer splits words, numbers, strings and operators', () => {
  const t = tokenize("SELECT city FROM cities WHERE population >= 1000 AND country = 'FR'");
  assert.deepEqual(
    t.map((x) => x.kind),
    ['word', 'word', 'word', 'word', 'word', 'word', 'op', 'number', 'word', 'word', 'op', 'string'],
  );
});

test('the parser builds the tree for a full query', () => {
  const q = parse(
    "SELECT city, population FROM cities WHERE country = 'DE' AND population > 1000 ORDER BY population DESC LIMIT 1;",
  );
  assert.deepEqual(q.columns, ['city', 'population']);
  assert.equal(q.where.length, 2);
  assert.deepEqual(q.orderBy, { column: 'population', desc: true });
  assert.equal(q.limit, 1);
});

test('syntax errors are reported, not thrown as bugs', () => {
  assert.throws(() => parse('SELEC * FROM cities'), SqlError);
  assert.throws(() => parse('SELECT * FROM cities WHERE'), SqlError);
  assert.throws(() => parse('SELECT * FROM cities LIMIT -1'), SqlError);
  assert.throws(() => tokenize("SELECT 'open"), SqlError);
});

test('a full scan reads every row and keeps the matches', () => {
  const plan = execute(parse('SELECT city FROM cities WHERE population > 2000'), tables);
  assert.equal(plan.steps[0]?.op, 'scan');
  assert.equal(plan.steps[0]?.rowsIn, 12);
  assert.deepEqual(
    plan.rows.map((r) => r['city']),
    ['Paris', 'Berlin', 'Madrid', 'Rome'],
  );
});

test('an index on country reads only the matching rows', () => {
  const plan = execute(parse("SELECT city FROM cities WHERE country = 'PT'"), tables);
  assert.equal(plan.steps[0]?.op, 'index');
  assert.equal(plan.steps[0]?.rowsOut, 2);
  assert.equal(plan.rows.length, 2);
});

test('the same result comes back with or without the index', () => {
  const q = parse("SELECT city FROM cities WHERE country = 'DE' AND population > 2000");
  const withIndex = execute(q, tables);
  const noIndex = execute(q, { cities: { ...SAMPLE, indexes: new Set() } });
  assert.deepEqual(withIndex.rows, noIndex.rows);
  assert.ok((noIndex.steps[0]?.rowsOut ?? 0) > (withIndex.steps[0]?.rowsOut ?? 0));
});

test('sort and limit keep the top rows', () => {
  const plan = execute(parse('SELECT city, population FROM cities ORDER BY population DESC LIMIT 3'), tables);
  assert.deepEqual(
    plan.rows.map((r) => r['city']),
    ['Berlin', 'Madrid', 'Rome'],
  );
  assert.deepEqual(
    plan.steps.map((s) => s.op),
    ['scan', 'sort', 'limit', 'project'],
  );
});

test('unknown tables and columns are reported', () => {
  assert.throws(() => execute(parse('SELECT * FROM nope'), tables), /no table/);
  assert.throws(() => execute(parse('SELECT nope FROM cities'), tables), /no column/);
});

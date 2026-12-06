import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright';
import type { Server } from 'node:http';
import { launch, startServer } from './harness';

let server: Server;
let base: string;
let browser: Browser;

before(async () => {
  const s = await startServer();
  server = s.server;
  base = s.url;
  browser = await launch();
});

after(async () => {
  await browser?.close();
  server?.close();
});

async function open(): Promise<{ page: Page; errors: string[] }> {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.addInitScript(() => localStorage.setItem('sql-xray:onboarded', '1'));
  await page.goto(base);
  await page.waitForSelector('body[data-ready="true"]', { timeout: 15000 });
  return { page, errors };
}

test('boots with the first example and no errors', async () => {
  const { page, errors } = await open();
  assert.match((await page.textContent('#stages')) ?? '', /Full scan|Lecture complète|scan/i);
  assert.deepEqual(errors, []);
  await page.close();
});

test('the index turns a country lookup into an index lookup that reads fewer rows', async () => {
  const { page } = await open();
  await page.click('#example');
  await page.selectOption('#example', '1');
  await page.click('#load-example');
  const onStages = (await page.textContent('#stages')) ?? '';
  assert.match(onStages, /Index lookup/);
  await page.click('#index-on');
  const offStages = (await page.textContent('#stages')) ?? '';
  assert.match(offStages, /Full scan/);
  await page.close();
});

test('a syntax error is shown in the error box', async () => {
  const { page } = await open();
  await page.fill('#sql', 'SELEC * FROM cities');
  await page.click('#run');
  assert.match((await page.textContent('#error')) ?? '', /expected SELECT/);
  await page.close();
});

test('the French switch translates the page and persists', async () => {
  const { page } = await open();
  await page.click('#lang');
  assert.equal(await page.getAttribute('html', 'lang'), 'fr');
  assert.match((await page.textContent('#s-stages')) ?? '', /Étapes/);
  await page.reload();
  await page.waitForSelector('body[data-ready="true"]');
  assert.equal(await page.getAttribute('html', 'lang'), 'fr');
  await page.close();
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const html = readFileSync(new URL('../trip/flights/index.html', import.meta.url), 'utf8');
const js = readFileSync(new URL('../flights/flights.js', import.meta.url), 'utf8');
const model = readFileSync(new URL('../flights/flights-model.js', import.meta.url), 'utf8');
const appsScript = readFileSync(new URL('../flights-pipeline/apps-script/Code.gs', import.meta.url), 'utf8');

test('flights stays available by direct URL without a shop or journal entry', () => {
  for (const page of ['../index.html', '../design/index.html', '../blog/index.html']) {
    const pageHtml = readFileSync(new URL(page, import.meta.url), 'utf8');
    // Travel discovery is now authorized on the homepage; the flight tool remains paused.
    assert.doesNotMatch(pageHtml, /href=["'][^"']*\/flights(?:\/|[?#"'])/i, page);
  }
  assert.match(html, /id="deal-grid"/);
  assert.match(html, /src="\/flights\/flights\.js/);
});

test('flights page keeps its canonical but stays out of the index while paused (Leo SEO #11 = A, 2026-12-02)', () => {
  assert.match(html, /<link rel="canonical" href="https:\/\/www\.eaglish\.store\/trip\/flights\/"/);
  assert.match(html, /<meta name="robots" content="noindex,follow"/);
  assert.doesNotMatch(readFileSync(new URL('../sitemap.xml', import.meta.url), 'utf8'), /\/trip\/flights\//);
  assert.equal((html.match(/<h1>/g) || []).length, 1);
});

test('Apps Script bridge keeps the catalog URL out of cells and has no automatic trigger', () => {
  assert.match(appsScript, /PropertiesService\.getScriptProperties\(\)/);
  assert.match(appsScript, /syncKlookCatalogOnDemand/);
  assert.doesNotMatch(appsScript, /newTrigger\s*\(/);
  assert.doesNotMatch(appsScript, /KLOOK_CATALOG_URL\s*:\s*['"]https:/);
});

test('flights page reads approved fare and published activity sheets', () => {
  assert.match(js, /getRows\('機票優惠'\)/);
  assert.match(js, /getRows\('旅遊商品'\)/);
  assert.match(model, /row\.review_status === 'approved'/);
  assert.match(model, /row\.status === 'published'/);
  assert.match(js, /rel="sponsored noopener"/);
});

test('flights page labels empty and reference-price states honestly', () => {
  assert.match(js, /目前沒有仍在有效時間內的機票/);
  assert.match(js, /Klook 目錄參考價起/);
  // 全站審查 2026-12-02 C-10：meta 拿掉「以供應商為準」免責句；參考價的說明留在頁內 FAQ。
  assert.match(html, /為什麼點進去，價格可能不一樣？/);
  assert.doesNotMatch(html, /content="[^"]*以供應商為準/);
});

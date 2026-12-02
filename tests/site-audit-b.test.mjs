import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const read = rel => readFileSync(join(root, rel), 'utf8');
function htmlUnder(dir) {
  const out = [];
  for (const name of readdirSync(join(root, dir))) {
    const rel = join(dir, name);
    if (statSync(join(root, rel)).isDirectory()) out.push(...htmlUnder(rel));
    else if (name.endsWith('.html')) out.push(rel);
  }
  return out;
}

// Hiram 2026-12-02 16:43 拿掉實訪：旅遊頁的內文、alt、連結文字、標題與 meta 都不再寫「實訪」。
test('no public travel page, travel source package or llms.txt says 實訪', () => {
  const pages = htmlUnder('trip');
  assert.ok(pages.length > 40);
  for (const page of pages) assert.doesNotMatch(read(page), /實訪/, page);
  assert.doesNotMatch(read('llms.txt'), /實訪/);
  for (const name of readdirSync(join(root, 'trip/data')).filter(n => n.endsWith('.json'))) {
    assert.doesNotMatch(read('trip/data/' + name), /實訪/, name);
  }
  assert.doesNotMatch(read('trip/atlas-ui-bundle.mjs'), /實訪/);
});

// Elio 2026-12-01 brief：有結束日的團購不寫死日期，只寫「結束日依團購頁為準」。
test('KINYO articles state the end date only as 結束日依團購頁為準 (meta, schema, opening, FAQ, offer heading)', () => {
  for (const slug of ['kinyo', 'kinyo-adapter', 'kinyo-travel-pot']) {
    const html = read(`blog/${slug}/index.html`);
    assert.doesNotMatch(html, /12\/31|團購到 ?\d/, slug);
    for (const pattern of [/name="description" content="[^"]*結束日依團購頁為準/, /og:description" content="[^"]*結束日依團購頁為準/, /twitter:description" content="[^"]*結束日依團購頁為準/, /"description":"[^"]*結束日依團購頁為準/, /<strong>結束日依團購頁為準<\/strong>/, /<\/summary><p>結束日依團購頁為準。/]) {
      assert.match(html, pattern, `${slug} ${pattern}`);
    }
    const offer = html.slice(html.indexOf('id="offer"'));
    assert.doesNotMatch(offer.slice(0, offer.indexOf('</h2>')), /\d+\/\d+/, slug);
  }
});

test('editorial guidelines carry the end-date exception and the self-check skips only that sentence', () => {
  const doc = read('docs/journal-editorial-guidelines.md');
  assert.match(doc, /唯一例外：團購結束日/);
  assert.match(doc, /> 結束日依團購頁為準/);
  assert.match(doc, /sed 's\/結束日依團購頁為準\/\/g'/);
  assert.doesNotMatch(doc, /團購到 11\/22，選好款式就能下單/);
});

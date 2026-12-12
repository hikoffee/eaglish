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

// 全站審查 2026-12-02 B-8：曼谷、清邁、杜拜的聯盟揭露放文末一行，景點旁只留「聯盟連結」小字。
test('Bangkok, Chiang Mai and Dubai end with one affiliate disclosure line; place boxes keep only a short label', () => {
  for (const slug of ['bangkok-with-kids', 'chiang-mai-with-kids', 'dubai-with-kids']) {
    const html = read(`trip/guides/${slug}/index.html`);
    const lines = html.match(/<p class="affiliate-note affiliate-disclosure">[^<]*<\/p>/g) || [];
    assert.equal(lines.length, 1, slug);
    assert.match(lines[0], /本頁含 [^<]*聯盟連結，透過連結購買我們可能獲得分潤，價格不變。/, slug);
    const article = html.slice(html.indexOf('<article class="prose">'), html.indexOf('</article>', html.indexOf('<article class="prose">')));
    assert.ok(article.trimEnd().endsWith(lines[0]), `${slug}: disclosure is the last line of the article`);
    assert.doesNotMatch(html, /價格與方案依預訂頁顯示|請比較方案包含內容/, slug);
  }
});

// 全站審查 2026-12-02 B-12：舊旅遊網址在 Cloudflare Pages 走 301，目標和原本的 meta refresh 一致。
test('_redirects sends each legacy travel URL to the page its meta refresh already points to', () => {
  const rules = read('_redirects').split('\n').filter(l => l.trim() && !l.startsWith('#')).map(l => l.trim().split(/\s+/)).filter(([, , code]) => code !== '302');
  assert.ok(rules.length >= 5);
  for (const [from, to, code] of rules) {
    assert.equal(code, '301', from);
    const page = read(from.replace(/^\//, '').replace(/\/?$/, '/') + 'index.html');
    assert.match(page, new RegExp(`http-equiv="refresh" content="0;url=${to.replace(/[/]/g, '\\/')}"`), from);
    assert.match(read(to.replace(/^\//, '') + 'index.html'), /<meta name="robots" content="index/, to);
  }
});

// 2026-12-11 #131 撤下：Cloudflare Pages 會用舊部署繼續回刪掉的網址，撤下的頁面用 302 轉走。
// 302 只能用在 repo 裡已經沒有的頁面（頁面重新上線時要記得刪規則），目標必須存在。
test('_redirects 302 takedowns only cover pages that are no longer in the repo', () => {
  const rules = read('_redirects').split('\n').filter(l => l.trim() && !l.startsWith('#')).map(l => l.trim().split(/\s+/));
  for (const [from, to, code] of rules) {
    assert.ok(code === '301' || code === '302', from);
    if (code !== '302') continue;
    assert.throws(() => read(from.replace(/^\//, '').replace(/\/?$/, '/') + 'index.html'), from + ' is back in the repo; remove its takedown rule');
    assert.ok(read(to.replace(/^\//, '') + 'index.html').length > 0, to);
  }
});

// Elio 審 #60（2026-12-02）：Kamee 的碼留在本文，延伸閱讀、選物指南與選物誌索引不再帶 ZZ100。
test('Kamee code stays out of related-reading rows, the guides hub and the journal index card', () => {
  const rows = [];
  for (const dir of readdirSync(join(root, 'blog'))) {
    let html; try { html = read(`blog/${dir}/index.html`); } catch { continue; }
    if (dir === 'kamee') continue;
    for (const m of html.matchAll(/<span class="rr-title">([^<]*)<\/span>/g)) rows.push([dir, m[1]]);
  }
  assert.ok(rows.some(([, t]) => t.startsWith('Kamee')), 'Kamee still appears in related reading');
  for (const [dir, t] of rows) assert.doesNotMatch(t, /ZZ100/, dir);
  const card = read('blog/index.html').match(/<article class="article-card" data-article="kamee"[\s\S]*?<\/article>/)[0];
  assert.doesNotMatch(card.replace(/<img\b[^>]*>/g, ''), /ZZ100/);
  assert.doesNotMatch(read('guides/index.html'), /ZZ100/);
});

// CTA-EVERYWHERE：每篇選物誌都有一個行動按鈕（Hiram 2026-12-11：「每一篇都要加上這些按鈕連結」）。
// 順序：正在開團 > 周邊推薦 > 常用商品 > 文章自己的聯盟連結 > 繼續閱讀（連到有聯盟連結的文章）。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import {buttonFor, renderLinkBlock, validateRegistries, loadRegistries, LINK_BLOCK_START, LINK_BLOCK_END} from '../scripts/link-buttons.mjs';
import {renderLinkButtons, inlineLinksOf, readItemsOf, hasOwnGroupbuy, pageList} from '../scripts/render-link-buttons.mjs';

const require = createRequire(import.meta.url);
globalThis.ProductContent ??= require('../product-content.js');
const root = new URL('../', import.meta.url).pathname;
const read = path => readFileSync(join(root, path), 'utf8');
const blockOf = html => html.includes(LINK_BLOCK_START) ? html.slice(html.indexOf(LINK_BLOCK_START), html.indexOf(LINK_BLOCK_END) + LINK_BLOCK_END.length) : '';

const blogArticles = () => readdirSync(join(root, 'blog')).filter(slug => existsSync(join(root, 'blog', slug, 'index.html')))
  .map(slug => ({slug, html: read(`blog/${slug}/index.html`)}))
  .filter(({html}) => !/<meta name="robots" content="noindex/.test(html) && /<section\b[^>]*class="[^"]*\bopening\b/.test(html));

test('每篇公開的選物誌都有行動按鈕：自己的團購按鈕，或相關按鈕（不是空的）', () => {
  const missing = blogArticles().filter(({html}) => !hasOwnGroupbuy(html) && !/data-link-block data-kind="(groupbuy|nearby|buy-links|inline|read)"/.test(blockOf(html)));
  assert.deepEqual(missing.map(a => a.slug), [], '這些文章沒有任何按鈕：請跑 npm run build:link-buttons，或把缺的連結交給 Elio');
});

test('提交的 HTML 跟重算結果一致，日期變了也一樣（verify 不讀 Sheet）', () => {
  for (const today of ['2026-12-11', '2027-03-01']) {
    const stale = renderLinkButtons({today, write: false}).filter(r => r.changed).map(r => r.slug);
    assert.deepEqual(stale, [], `${today} 重算後不一樣：請跑 npm run build:link-buttons`);
  }
});

test('自己有團購按鈕的文章不再放相關按鈕', () => {
  const listed = new Set(pageList().map(p => p.slug));
  for (const {slug, html} of blogArticles().filter(a => hasOwnGroupbuy(a.html))) {
    if (listed.has(slug)) continue;
    assert.equal(blockOf(html), '', `${slug} 已有團購按鈕，不該再放相關按鈕`);
  }
});

test('文章聯盟連結：只拿正文的 sponsored 連結，同網址一次，最多 3 個，開新分頁', () => {
  const html = `<article><section class="opening"><p><a href="https://s.shopee.tw/AAA" rel="sponsored nofollow">蝦皮：好用地墊</a></p></section>
<h2>02／怎麼挑</h2><p><a href="https://s.shopee.tw/AAA" rel="sponsored">再一次</a> <a href="https://www.klook.com/x/?aid=1" rel="sponsored noopener">Klook 門票 ↗</a>
<a href="https://example.com/" rel="sponsored">不是聯盟平台</a> <a href="https://s.momoshop.com.tw/s/B">沒有 sponsored</a></p>
<!-- related-reading:start --><a href="https://s.momoshop.com.tw/s/C" rel="sponsored">延伸閱讀裡的</a><!-- related-reading:end --></article>`;
  const links = inlineLinksOf(html);
  assert.deepEqual(links.map(l => [l.label, l.text]), [['蝦皮：好用地墊', '文章開頭提到'], ['Klook：門票', '文中「怎麼挑」提到']]);
  const button = buttonFor({slug: 'x', path: '/blog/x/', category: 'journal', topics: [], inlineLinks: links, readItems: []}, {...loadRegistries(), today: '2026-12-11'});
  assert.equal(button.kind, 'inline');
  const block = renderLinkBlock(button);
  assert.equal((block.match(/target="_blank"/g) || []).length, 2);
  assert.match(block, /rel="sponsored nofollow noopener noreferrer"/);
  assert.doesNotMatch(block, /聯盟行銷|實測|實拍|實訪/);
});

test('繼續閱讀：只連到公開、有團購或聯盟連結的文章，相關文章優先', () => {
  const pages = {
    good: '<a href="https://s.shopee.tw/G" rel="sponsored">蝦皮：好物</a>',
    plain: '<p>沒有連結</p>',
    hidden: '<meta name="robots" content="noindex"><a href="https://s.shopee.tw/H" rel="sponsored">x</a>',
    shelf: '<a href="https://s.shopee.tw/S" rel="sponsored">x</a>',
  };
  const articles = {
    me: {relatedArticles: ['plain', 'hidden', 'good']},
    good: {title: '好文章：副標', description: '第一句。第二句。'}, plain: {title: 'p'}, hidden: {title: 'h'}, shelf: {title: '書架', description: ''},
  };
  const html = '<p>正文</p><!-- related-reading:start --><a href="/blog/shelf/">書架</a><!-- related-reading:end -->';
  const items = readItemsOf('me', html, {articles, readPage: s => pages[s] || null});
  assert.deepEqual(items.map(i => [i.id, i.label, i.text, i.href]), [['good', '好文章', '第一句', '/blog/good/']], '頁尾書架只在前面都沒有時才補');
  const none = readItemsOf('me', html, {articles: {...articles, me: {}}, readPage: s => pages[s] || null});
  assert.deepEqual(none.map(i => i.id), ['shelf']);
  const block = renderLinkBlock(buttonFor({slug: 'me', path: '/blog/me/', category: 'journal', topics: [], inlineLinks: [], readItems: items}, {...loadRegistries(), today: '2026-12-11'}));
  assert.match(block, /data-kind="read" aria-label="繼續閱讀"/);
  assert.doesNotMatch(block, /target="_blank"|sponsored/);
});

test('按鈕字 readLabel 也照讀者用字規則檢查', () => {
  const registries = loadRegistries();
  assert.deepEqual(validateRegistries(registries), []);
  const bad = {...registries, labels: {...registries.labels, readLabel: '聯盟行銷推薦'}};
  assert.ok(validateRegistries(bad).some(e => e.includes('readLabel')));
});

// 選物誌不列品項價格、SKU、規格卡片（Hiram 2026-12-03 17:16、17:25，Hugo／Bingo 轉入 Kingdom GB-082；docs/journal-editorial-guidelines.md）。
// 已改好的文章列在 SLUGS；舊文改稿時一併改，改完加進來。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const SLUGS = ['luk', 'playmobil', 'christmas-gifts-kids', 'play-mat-guide', 'kietla-kids-sunglasses', 'newborn-essentials', 'kids-travel-packing-list', 'kids-english-apps', 'kids-learning-apps', 'kids-typing', 'zhuyin-apps', 'zhuyin-game-vs-flashcards'];
const body = slug => {
  const html = readFileSync(new URL(`../blog/${slug}/index.html`, import.meta.url), 'utf8');
  return html.match(/<article>([\s\S]*?)<\/article>/)?.[1] || '';
};

for (const slug of SLUGS) test(`${slug}: no per-item price cards or price lists in the article body`, () => {
  const article = body(slug);
  assert.ok(article.length > 1000, 'article body found');
  // 品項價格表或卡片：表頭欄位、手機卡片的欄位標籤、款式表
  assert.doesNotMatch(article, /<th[^>]*>\s*(?:團購價|原價)\s*<\/th>/, 'price column');
  assert.doesNotMatch(article, /class="cell-label">\s*(?:團購價|原價)/, 'price card label');
  assert.doesNotMatch(article, /data-table-kind="models"/, 'model/price card table');
  assert.doesNotMatch(article, /<table\b/, 'SKU/spec table');
  assert.doesNotMatch(article, /原價\s*NT\$/, 'original price');
  // 正文的 NT$ 只允許出現在滿額門檻（滿 NT$…）
  const prices = [...article.replace(/<[^>]+>/g, '').matchAll(/(.{0,2})NT\$[\d,]+/g)].filter(m => !/滿\s*$/.test(m[1]));
  assert.deepEqual(prices.map(m => m[0]), [], 'item prices in body');
});

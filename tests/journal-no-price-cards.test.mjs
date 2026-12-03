// 選物誌不列品項價格、SKU、規格卡片（Hiram 2026-12-03 17:16、17:25，Hugo／Bingo 轉入 Kingdom GB-082；docs/journal-editorial-guidelines.md）。
// 已改好的文章列在 SLUGS；舊文改稿時一併改，改完加進來。只測選物誌 /blog/，遠行所 /trip/ 的實用資料表不在此限。
// 段落裡偶爾一句有助決策的價格可以（工單、Elio 12/3 審稿）；逐款團購價／原價、規格卡片、表格或清單都不行。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const SLUGS = ['jowua', 'luk', 'playmobil', 'yookidoo-trixie', 'maylily-copper-pearl', 'elpheco', 'zoofamily-kids-camera', 'kinyo-adapter', 'kinyo-travel-pot', 'momax-locator', 'guxon', 'christmas-gifts-kids', 'play-mat-guide', 'kietla-kids-sunglasses', 'newborn-essentials', 'kids-travel-packing-list', 'kids-english-apps', 'kids-learning-apps', 'kids-typing', 'zhuyin-apps', 'zhuyin-game-vs-flashcards', 'mitoy-rice-blocks', 'chulu-aomori-drinks', 'kids-active-toys', 'happymoon', 'jan-jul-winter', 'ilovekids-rotating-bookcase', 'aisenuo-scissors', 'kinyo', 'kamee', 'shinwa-living'];
const MAX_PROSE_PRICES = 2; // 整篇最多兩句敘述價，再多就是把清單拆成段落

const body = slug => {
  assert.match(slug, /^[a-z0-9-]+$/, 'journal slug only (never a /trip/ path)');
  const html = readFileSync(new URL(`../blog/${slug}/index.html`, import.meta.url), 'utf8');
  return html.match(/<article>([\s\S]*?)<\/article>/)?.[1] || '';
};

// 品項價格：NT$ 金額，但「滿 NT$…」的滿額門檻不算。
const itemPrices = text => [...text.replace(/<[^>]+>/g, '').matchAll(/(.{0,2})NT\$\s?[\d,]+/g)].filter(m => !/滿\s*$/.test(m[1])).map(m => m[0]);

export function priceCardProblems(article) {
  const problems = [];
  // 卡片和表格：不管有沒有價格都不做（規格卡、款式表一樣不行）
  if (/<table\b/.test(article)) problems.push('table');
  if (/data-table-kind="models"/.test(article)) problems.push('model card table');
  if (/class="cell-label">\s*(?:團購價|原價|規格|容量|尺寸|貨號)/.test(article)) problems.push('price/spec card label');
  if (/<th[^>]*>\s*(?:團購價|原價)\s*<\/th>/.test(article)) problems.push('price column');
  if (/原價\s*NT\$/.test(article.replace(/<[^>]+>/g, ''))) problems.push('original price');
  // 清單：清單項目裡不放品項價格
  for (const [li] of article.matchAll(/<li\b[\s\S]*?<\/li>/g)) if (itemPrices(li).length) problems.push(`price in list item: ${itemPrices(li).join('、')}`);
  // 段落：一段最多一個價格
  for (const [block] of article.matchAll(/<(p|dd|td|figcaption)\b[\s\S]*?<\/\1>/g)) if (itemPrices(block).length > 1) problems.push(`several prices in one block: ${itemPrices(block).join('、')}`);
  // 整篇：偶爾一句，不是每款一句
  const all = itemPrices(article);
  if (all.length > MAX_PROSE_PRICES) problems.push(`${all.length} item prices in body`);
  return problems;
}

test('fixtures: one useful price in prose passes; per-SKU price/spec cards or lists fail', () => {
  const ok = [
    '<p>這組團購價 NT$1,280，兩個孩子一起玩比單買划算。</p>',
    '<p>滿 NT$1,000 送幸運包，滿 NT$3,000 再加著色本。</p>',
    '<p>入門款 NT$888 就能先試試孩子玩不玩得起來。</p><p>喜歡的話再看大盒，NT$2,480 那組最耐玩。</p>',
    '<ul><li><b>值得</b>：孩子喜歡扮演。</li><li><b>先想一下</b>：零件多，要有地方收。</li></ul>',
  ];
  for (const html of ok) assert.deepEqual(priceCardProblems(html), [], html);
  const bad = {
    'per-SKU list': '<ul><li>71088 聖誕烘焙屋 團購價 NT$888</li><li>6624 聖誕農場 NT$888</li></ul>',
    'price pile in a paragraph': '<p>30L 除臭款 NT$2,480、15L 邊桌款 NT$2,290、12L 小夜燈款 NT$1,290。</p>',
    'price per paragraph': '<p>A 款 NT$1,280。</p><p>B 款 NT$1,580。</p><p>C 款 NT$1,880。</p>',
    'group/original price pair': '<p>團購價 NT$6,199（原價 NT$9,999）。</p>',
    'price table': '<table><tr><th>款式</th><th>團購價</th></tr><tr><td>A</td><td>NT$888</td></tr></table>',
    'spec table without prices': '<table><tr><th>款式</th><th>容量</th></tr><tr><td>A</td><td>9L</td></tr></table>',
    'mobile price card': '<div data-table-kind="models"><span class="cell-label">團購價</span>NT$888</div>',
    'spec card': '<div><span class="cell-label">規格</span>30 x 20 cm</div>',
  };
  for (const [name, html] of Object.entries(bad)) assert.notDeepEqual(priceCardProblems(html), [], name);
});

for (const slug of SLUGS) test(`${slug}: no per-item price cards or price lists in the article body`, () => {
  const article = body(slug);
  assert.ok(article.length > 1000, 'article body found');
  assert.deepEqual(priceCardProblems(article), []);
});

// 合併時曾把 #98 改好的 ZooFamily 列表標題蓋回「…與價格比較」（Elio 12/3 #99 合併後複核）：
// 已改好的文章，product-content 的標題、封面 alt 和 /blog/ 列表卡片也不能再寫「價格」。
test('no-price journal articles keep price-free titles in the catalog and the /blog/ list', async () => {
  const {createRequire} = await import('node:module');
  const ProductContent = createRequire(import.meta.url)('../product-content.js');
  const list = readFileSync(new URL('../blog/index.html', import.meta.url), 'utf8');
  for (const slug of SLUGS) {
    for (const item of Object.values(ProductContent.catalog).filter(v => v.article === `/blog/${slug}/`)) {
      for (const field of ['title', 'readingTitle', 'coverAlt']) assert.doesNotMatch(item[field] || '', /價格/, `${slug} catalog ${field}`);
    }
    const card = list.match(new RegExp(`<article class="article-card"[^>]*>(?:(?!</article>)[\\s\\S])*?href="/blog/${slug}/"[\\s\\S]*?</article>`))?.[0] || '';
    assert.doesNotMatch(card.replace(/<img[^>]*>/g, m => m.match(/alt="([^"]*)"/)?.[1] || ''), /價格/, `${slug} /blog/ card`);
  }
});

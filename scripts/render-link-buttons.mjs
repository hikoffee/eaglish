// 相關按鈕（正在開團／在哪裡買）寫進文章（LINKMAP 第 3 支，Hiram 2026-12-11 10:56 一個按鈕位置自動切換）。
//   node scripts/render-link-buttons.mjs                      → repo（npm run verify）：不讀 Sheet，
//       所以不會出現「正在開團」，輸出不隨日期變，CI 不會因為換日失敗；審稿看到的是常用商品連結那一種。
//   node scripts/render-link-buttons.mjs --dist /tmp/dist --sheet → 部署時（每次推 main＋每天 00:07 排程）：
//       依台北今天的日期和「現正開團」Sheet 重算；抓不到 Sheet 就照不確認處理（不出現「正在開團」），不擋部署。
// 只改 <!-- link-block:start/end --> 之間；沒有標記的文章放在開頭區塊之後。重跑不會重複插入。
import {readFileSync, writeFileSync, existsSync, readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadRegistries, buttonFor, renderLinkBlock, applyLinkBlock, sheetConfirmer, taipeiToday, nearbyFor, renderNearbySection, applyNearbySection, LINK_BLOCK_START, LINK_BLOCK_END} from './link-buttons.mjs';

const require = createRequire(import.meta.url);
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));

export function loadPages() {
  return JSON.parse(readFileSync(join(root, 'config/link-button-pages.json'), 'utf8')).articles || {};
}

const AFF_HREF = /^https:\/\/(?:[\w-]+\.)*(klook\.com|kkday\.com|agoda\.com|momoshop\.com\.tw|shopee\.tw|whitehippo\.net|buyforfun\.biz|easyfun\.biz|dreamstore\.info|shopsquare\.co|iorange\.biz|oeya\.com\.tw)\//;
const PLATFORM = {'klook.com': 'Klook', 'kkday.com': 'KKday', 'agoda.com': 'Agoda', 'momoshop.com.tw': 'momo', 'shopee.tw': '蝦皮', 'whitehippo.net': '博客來'};
const decode = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const plain = s => decode(s.replace(/<[^>]+>/g, '')).replace(/[↗→]/g, '').replace(/\s+/g, ' ').trim();
const BLOCKS = [[LINK_BLOCK_START, LINK_BLOCK_END], ['<!-- nearby:start -->', '<!-- nearby:end -->'], ['<!-- related-reading:start -->', '<!-- related-reading:end -->'], ['<!-- site-navigation:start -->', '<!-- site-navigation:end -->']];
const stripBlocks = html => BLOCKS.reduce((h, [a, b]) => { const i = h.indexOf(a); const j = i === -1 ? -1 : h.indexOf(b, i); return i === -1 || j === -1 ? h : h.slice(0, i) + h.slice(j + b.length); }, html);

// 頁面本身有沒有自己的團購按鈕（Sheet 驅動的開團、或長期折扣碼的浮動按鈕）：有的話不再放相關按鈕。
export const hasOwnGroupbuy = html => /data-sheet-offer|data-current-offer|\/design\/permanent-offers\.js/.test(html);

// 文章本身的聯盟連結（每個網址一次，照出現順序），按鈕面板用；名稱用平台＋連結文字，說明寫在哪一段提到。
export function inlineLinksOf(html) {
  const body = stripBlocks(html);
  const seen = new Set(), out = [];
  const heads = [...body.matchAll(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/g)].map(m => ({at: m.index, text: plain(m[1])}));
  for (const m of body.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
    const href = decode((m[1].match(/href="([^"]+)"/) || [])[1] || '');
    const rel = (m[1].match(/rel="([^"]+)"/) || [])[1] || '';
    if (!AFF_HREF.test(href) || !/sponsored/.test(rel) || seen.has(href)) continue;
    const host = AFF_HREF.exec(href)[1];
    let text = plain(m[2]).replace(/^(Klook|KKday|Agoda|momo|蝦皮|博客來)[：:\s]*/i, '');
    if (!text) continue;
    if (text.length > 26) text = text.slice(0, 25) + '…';
    seen.add(href);
    const head = heads.filter(h => h.at < m.index).at(-1)?.text;
    out.push({label: `${PLATFORM[host] || host}：${text}`, text: head ? `文中「${head.replace(/^\d+\s*[／/・]\s*/, '').slice(0, 24)}」提到` : '文章開頭提到', href, rel: 'sponsored nofollow noopener'});
  }
  return out;
}

// 「繼續閱讀」：依序挑 這篇設定的相關文章 → 把這篇列為相關的文章 → 內文自己連到的文章 → 頁尾延伸閱讀；
// 只留有團購或聯盟連結、公開中的文章（Hiram 12/11：沒有聯盟連結的文章，按鈕連到有的文章）。
export function readItemsOf(slug, html, {articles, readPage}) {
  const blogLinks = h => [...h.matchAll(/<a\b[^>]*href="\/blog\/([a-z0-9-]+)\/(?:#[^"]*)?"/g)].map(m => m[1]);
  const rr = (() => { const i = html.indexOf('<!-- related-reading:start -->'), j = html.indexOf('<!-- related-reading:end -->'); return i === -1 || j === -1 ? '' : html.slice(i, j); })();
  const order = [
    ...(articles[slug]?.relatedArticles || []),
    ...Object.keys(articles).filter(s => (articles[s].relatedArticles || []).includes(slug)),
    ...blogLinks(stripBlocks(html)),
  ];
  // 頁尾書架是整類共用的，關聯弱：前面都沒有可用的文章時才拿第一篇。
  const shelf = blogLinks(rr);
  const out = [];
  for (const s of [...order, ...shelf]) {
    if (out.length && !order.includes(s)) break;
    if (s === slug || out.some(o => o.id === s) || !articles[s] || articles[s].publicationState === 'archived') continue;
    const h = readPage(s);
    if (!h || /noindex/.test(h.slice(0, 3000)) || !(hasOwnGroupbuy(h) || inlineLinksOf(h).length)) continue;
    const desc = String(articles[s].description || '').split('。')[0];
    out.push({id: s, label: articles[s].title.split(/[：｜]/)[0].slice(0, 28), text: desc.length > 46 ? desc.slice(0, 45) + '…' : desc, href: `/blog/${s}/`});
    if (out.length === 3) break;
  }
  return out;
}

// 要放按鈕的頁面：config/link-button-pages.json、config/nearby-picks.json 有登記的頁面，
// 加上所有沒有自己團購按鈕的選物誌（/blog/*/，有開頭區塊、不是 noindex）——Hiram 12/11「每一篇都要有 CTA」。
export function pageList({pages = loadPages(), registries = loadRegistries(), dir = root} = {}) {
  const list = new Map();
  for (const [slug, category] of Object.entries(pages)) list.set(`/blog/${slug}/`, {path: `/blog/${slug}/`, slug, category});
  for (const path of Object.keys(registries.nearby?.pages || {})) {
    if (!list.has(path)) list.set(path, {path, slug: path.split('/').filter(Boolean).at(-1), category: 'travel'});
  }
  const articles = registries.articles || {};
  for (const slug of readdirSync(join(dir, 'blog')).sort()) {
    const path = `/blog/${slug}/`, file = join(dir, 'blog', slug, 'index.html');
    if (list.has(path) || !existsSync(file)) continue;
    const html = readFileSync(file, 'utf8');
    if (/<meta name="robots" content="noindex/.test(html) || hasOwnGroupbuy(html) || !/<section\b[^>]*class="[^"]*\bopening\b/.test(html)) continue;
    list.set(path, {path, slug, category: articles[slug]?.cluster === 'travel' ? 'travel' : 'journal'});
  }
  return [...list.values()];
}

// 回傳每篇的結果 [{slug, kind, items, changed}]；write=false 只算不寫。
export function renderLinkButtons({dir = root, today = taipeiToday(), confirmOpen, registries = loadRegistries(), pages = loadPages(), write = true} = {}) {
  const results = [];
  const articles = registries.articles || {};
  const readPage = s => { const f = join(dir, 'blog', s, 'index.html'); return existsSync(f) ? readFileSync(f, 'utf8') : null; };
  for (const {path, slug, category} of pageList({pages, registries, dir})) {
    const file = join(dir, path.slice(1), 'index.html');
    if (!existsSync(file)) throw new Error(`相關按鈕：找不到 ${path.slice(1)}index.html`);
    const html = readFileSync(file, 'utf8');
    const topics = registries.topics.articles?.[slug] || [];
    const inlineLinks = inlineLinksOf(html);
    const readItems = inlineLinks.length ? [] : readItemsOf(slug, html, {articles, readPage});
    const button = buttonFor({slug, path, category, topics, inlineLinks, readItems}, {...registries, today, confirmOpen});
    let next = applyLinkBlock(html, renderLinkBlock(button));
    next = applyNearbySection(next, renderNearbySection(nearbyFor(path, registries)));
    if (write && next !== html) writeFileSync(file, next);
    results.push({slug, path, kind: button?.kind || 'none', items: button?.items.map(i => i.id || i.label) || [], changed: next !== html});
  }
  return results;
}

async function sheetRows() {
  globalThis.ProductContent ??= require('../product-content.js');
  globalThis.Papa ??= require('../design/papaparse.min.js');
  const CatalogCore = require('../design/catalog-core.js');
  return CatalogCore.fetchRows('現正開團');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const at = args.indexOf('--dist');
  if (at !== -1 && (!args[at + 1] || args[at + 1].startsWith('--'))) throw new Error('--dist 後面要接資料夾，例如 --dist /tmp/dist');
  const dir = at === -1 ? root : resolve(args[at + 1]);
  const today = taipeiToday();
  let confirmOpen = () => false;
  if (args.includes('--sheet')) {
    try {
      const rows = await sheetRows();
      confirmOpen = sheetConfirmer(rows, {catalog: globalThis.ProductContent.catalog, today});
    } catch (error) {
      // 抓不到 Sheet：不確認任何團購，照常用商品連結或不放按鈕（Elio 12/11），不擋部署。
      console.warn(`link buttons: Sheet 讀不到，這次不顯示「正在開團」（${error.message}）`);
    }
  }
  for (const r of renderLinkButtons({dir, today, confirmOpen})) {
    console.log(`link buttons ${today}: ${r.slug} → ${r.kind}${r.items.length ? ` (${r.items.join(', ')})` : ''}${r.changed ? ' [updated]' : ''}`);
  }
}

// 相關按鈕（正在開團／在哪裡買）寫進文章（LINKMAP 第 3 支，Hiram 2026-12-11 10:56 一個按鈕位置自動切換）。
//   node scripts/render-link-buttons.mjs                      → repo（npm run verify）：不讀 Sheet，
//       所以不會出現「正在開團」，輸出不隨日期變，CI 不會因為換日失敗；審稿看到的是常用商品連結那一種。
//   node scripts/render-link-buttons.mjs --dist /tmp/dist --sheet → 部署時（每次推 main＋每天 00:07 排程）：
//       依台北今天的日期和「現正開團」Sheet 重算；抓不到 Sheet 就照不確認處理（不出現「正在開團」），不擋部署。
// 只改 <!-- link-block:start/end --> 之間；沒有標記的文章放在開頭區塊之後。重跑不會重複插入。
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadRegistries, buttonFor, renderLinkBlock, applyLinkBlock, sheetConfirmer, taipeiToday, nearbyFor, renderNearbySection, applyNearbySection} from './link-buttons.mjs';

const require = createRequire(import.meta.url);
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));

export function loadPages() {
  return JSON.parse(readFileSync(join(root, 'config/link-button-pages.json'), 'utf8')).articles || {};
}

// 要放按鈕的頁面：config/link-button-pages.json 的文章，加上 config/nearby-picks.json 有登記的頁面（旅遊文）。
export function pageList({pages = loadPages(), registries = loadRegistries()} = {}) {
  const list = new Map();
  for (const [slug, category] of Object.entries(pages)) list.set(`/blog/${slug}/`, {path: `/blog/${slug}/`, slug, category});
  for (const path of Object.keys(registries.nearby?.pages || {})) {
    if (!list.has(path)) list.set(path, {path, slug: path.split('/').filter(Boolean).at(-1), category: 'travel'});
  }
  return [...list.values()];
}

// 回傳每篇的結果 [{slug, kind, items, changed}]；write=false 只算不寫。
export function renderLinkButtons({dir = root, today = taipeiToday(), confirmOpen, registries = loadRegistries(), pages = loadPages(), write = true} = {}) {
  const results = [];
  for (const {path, slug, category} of pageList({pages, registries})) {
    const file = join(dir, path.slice(1), 'index.html');
    if (!existsSync(file)) throw new Error(`相關按鈕：找不到 ${path.slice(1)}index.html`);
    const topics = registries.topics.articles?.[slug] || [];
    const button = buttonFor({slug, path, category, topics}, {...registries, today, confirmOpen});
    const html = readFileSync(file, 'utf8');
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

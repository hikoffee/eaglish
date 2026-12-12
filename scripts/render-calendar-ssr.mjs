// /calendar/ 的開團清單在伺服器端先輸出成 HTML（Leo SEO P0，Hiram 2026-12-02 同意）。
// 部署時抓公開的 Google Sheet，用和頁面同一套 catalog-core 規則分組，寫進 dist 的 calendar/index.html；
// 打開頁面後 calendar.js 會用即時資料重畫。抓不到 Sheet 就保留原頁（只靠 JS），不擋部署。
import {readFileSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const require = createRequire(import.meta.url);
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
globalThis.ProductContent ??= require('../product-content.js');
globalThis.Papa ??= require('../design/papaparse.min.js');
globalThis.PermanentOffers ??= require('../design/permanent-offers.js');
const CatalogCore = require('../design/catalog-core.js');
const PC = globalThis.ProductContent;
const esc = s => PC.escape(s);
const short = date => date ? date.slice(5).replace('-', '/') : '';
const byEnd = (a, b) => (a.end || '9999').localeCompare(b.end || '9999');
const byStart = (a, b) => (a.start || '9999').localeCompare(b.start || '9999');
export const GROUPS = {
  closing: '目前沒有 3 天內截止的團。',
  open: '目前沒有其他限時開團。',
  upcoming: '下一檔還在準備中，先加入 LINE 社群收預告。',
  evergreen: '目前沒有常駐商品。',
};

// Same filters as calendar.js grouped(), so the server list and the live list agree.
export function groupProducts(products, now = Date.now()) {
  const timed = products.filter(p => !p.kind && p.status.key === 'open' && !p.status.long).sort(byEnd);
  const closing = timed.filter(p => p.end && CatalogCore.isClosingSoon(p.end, now));
  return {
    closing,
    open: timed.filter(p => !closing.includes(p)),
    upcoming: products.filter(p => !p.kind && p.status.key === 'upcoming').sort(byStart),
    evergreen: products.filter(p => !p.kind && p.status.long && p.status.key === 'open'),
  };
}

function datesLine(p, group) {
  if (group === 'upcoming') return p.start ? `<strong>${short(p.start)}</strong> 開團${p.end ? `・${short(p.end)} 截止` : ''}` : '開團日期確認中';
  if (group === 'evergreen') return '常駐開團';
  return `${p.start ? `${short(p.start)} 開團・` : ''}<strong>${short(p.end)}</strong> 截止`;
}

// Mirrors calendar.js itemMarkup(); the reminder button needs JS and is added when the page re-renders.
function itemMarkup({product: p, leofooPlans}, group, now) {
  const leofoo = leofooPlans.length === CatalogCore.LEOFOO_PLANS.length;
  const title = leofoo ? '六福莊住宿｜三種方案' : p.brand;
  const image = p.images[0] || '';
  const thumb = /^https:\/\/lh3\.googleusercontent\.com\/d\/[^\s]+=w\d+$/.test(image) ? image.replace(/=w\d+$/, '=w240') : image;
  const reading = leofoo ? '/blog/leofoo/' : (p.article?.article || p.article?.contentUrl || p.blogUrl || '');
  const countdown = CatalogCore.timedCampaign(p)
    ? `<span class="cal-countdown${CatalogCore.isClosingSoon(p.end, now) ? ' is-urgent' : ''}" data-closing-date="${esc(p.end)}">${CatalogCore.countdownText(p.end, now)}</span>`
    : '';
  const buy = leofoo
    ? (p.status.key === 'open' ? '<a class="button primary" href="/blog/leofoo/#plans">比較三種方案</a>' : '')
    : p.status.key === 'open' && p.url
      ? `<a class="button primary" href="${esc(PC.withUTM(p.url, p.brand))}" target="_blank" rel="sponsored nofollow noopener noreferrer">去團購 <span aria-hidden="true">↗</span></a>`
      : '';
  return `<article class="cal-item" data-product-key="${esc(p.key)}"><div class="cal-thumb">${thumb ? `<img src="${esc(thumb)}" alt="" width="240" height="180" loading="lazy" decoding="async">` : ''}</div><div class="cal-body"><h3>${esc(title)}</h3><p class="cal-dates">${datesLine(p, group)} ${countdown}</p><div class="cal-actions">${buy}${reading ? `<a class="cal-link" href="${esc(reading)}">看選物誌</a>` : ''}</div></div></article>`;
}

const stamp = now => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Taipei', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false}).formatToParts(new Date(now)).map(x => [x.type, x.value])); return `${p.month}/${p.day} ${p.hour}:${p.minute}`; };

// Fills the committed page's empty lists. Returns the page unchanged if its hooks are missing.
export function renderCalendarHtml(html, products, now = Date.now()) {
  const groups = groupProducts(products, now);
  let out = html;
  const counts = {};
  for (const [group, list] of Object.entries(groups)) {
    const shown = CatalogCore.groupLeofooForDisplay(list, products);
    counts[group] = shown.length;
    const items = shown.map(item => itemMarkup(item, group, now)).join('');
    const empty = shown.length ? '' : `<p class="calendar-empty">${GROUPS[group]}</p>`;
    out = out.replace(`<div class="calendar-items" data-group="${group}"></div>`, () => `<div class="calendar-items" data-group="${group}">${items}</div>${empty}`);
    if (group !== 'evergreen') out = out.replace(new RegExp(`(<h2 id="${group}-title">[^<]*)</h2>`), (_, h) => `${h}<span class="count">${shown.length} 檔</span></h2>`);
    else out = out.replace('<span class="count" data-count="evergreen"></span>', `<span class="count" data-count="evergreen">${shown.length} 檔</span>`);
  }
  const total = counts.closing + counts.open;
  out = out.replace(/(<p class="summary" id="calendar-summary" aria-live="polite">)[^<]*(<\/p>)/, (_, open, close) => `${open}限時開團 ${total} 檔（3 天內截止 ${counts.closing} 檔）・即將開團 ${counts.upcoming} 檔。這份清單在 ${stamp(now)} 整理，打開頁面會再更新。${close}`);
  out = out.replace('<div class="wrap calendar-lists" id="calendar-lists" aria-busy="true">', '<div class="wrap calendar-lists" id="calendar-lists">');
  const list = itemListJsonLd(groups, products);
  if (list && out.includes('</head>')) out = out.replace('</head>', () => `<script type="application/ld+json" id="calendar-itemlist">${JSON.stringify(list).replace(/</g, '\\u003c')}</script></head>`);
  return out;
}

// Same items as the visible lists (Leo SEO/GEO P1 #2). ItemList of on-site articles only: the Sheet has no
// structured price, so Product/Offer would be invalid without inventing one; group-buy windows are not Events.
export function itemListJsonLd(groups, products) {
  const seen = new Set();
  const items = [];
  for (const group of ['closing', 'open', 'upcoming', 'evergreen']) {
    for (const {product: p, leofooPlans} of CatalogCore.groupLeofooForDisplay(groups[group], products)) {
      const leofoo = leofooPlans.length === CatalogCore.LEOFOO_PLANS.length;
      const path = leofoo ? '/blog/leofoo/' : (p.article?.article || '');
      if (!path.startsWith('/') || seen.has(path)) continue;
      seen.add(path);
      items.push({'@type': 'ListItem', position: items.length + 1, name: leofoo ? '六福莊住宿｜三種方案' : p.brand, url: `https://www.eaglish.store${path}`});
    }
  }
  return items.length ? {'@context': 'https://schema.org', '@type': 'ItemList', name: '鷹家買物社目前的團購', itemListOrder: 'https://schema.org/ItemListUnordered', numberOfItems: items.length, itemListElement: items} : null;
}

export async function loadProducts(rootDir = root) {
  const offers = await globalThis.PermanentOffers.load('/config/permanent-offers.json', async url => {
    const json = JSON.parse(readFileSync(resolve(rootDir, url.slice(1)), 'utf8'));
    return {ok: true, json: async () => json};
  });
  return CatalogCore.buildCatalog(await CatalogCore.fetchRows('現正開團'), offers);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const target = process.argv[2];
  if (!target) throw Error('Usage: node scripts/render-calendar-ssr.mjs <dist>/calendar/index.html');
  try {
    const products = await loadProducts();
    if (products.length < 5) throw Error('Unexpectedly empty catalogue');
    writeFileSync(target, renderCalendarHtml(readFileSync(target, 'utf8'), products));
    console.log(`calendar SSR: ${products.length} products rendered into ${target}`);
  } catch (error) {
    // Never block a deploy on the Sheet: the page still works with its live JS list.
    console.warn(`calendar SSR skipped: ${error.message}`);
  }
}

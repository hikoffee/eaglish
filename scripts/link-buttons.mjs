// 相關按鈕的資料與規則（Hiram 2026-12-11 10:51 決定 A／C、10:56 一個按鈕位置兩種狀態、10:59 按鈕字照設定）。
// - 團購總表 config/groupbuy-registry.json：依台北今天的日期算出哪些團購開團中；連結一律指向站內文章的 #offer。
// - 常用商品連結總表 config/buy-links.json：一直有效的商品連結，沒有相關團購開團時才出現，最多 maxItems 項。
// - 按鈕字 config/link-button-labels.json：開團中是 openLabel；其他時候 文章覆寫 > 分類預設 > 全站預設。
// - 「正在開團」要 Sheet 也對得上（Elio 12/11）：總表的檔期到了，還要「現正開團」Sheet 那一列是開團中、截止日落在這一檔；
//   Sheet 還沒上當檔賣場、仍是舊檔、或抓不到 Sheet，都不算開團，照原規則回常用商品連結或不放按鈕。
// - 周邊推薦 config/nearby-picks.json（Hiram 12/11 11:54，docs/nearby-block-design.md）：旅遊文的住宿／門票／行程／交通，
//   沒有團購開團時優先於常用商品連結；按鈕點了捲到同一頁的 #nearby 區塊。
// 按鈕與彈窗的 HTML 也在這裡產生（renderLinkBlock／applyLinkBlock），scripts/render-link-buttons.mjs 在 verify 與部署時套用。
import {readFileSync, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const readJson = path => JSON.parse(readFileSync(root + path, 'utf8'));

export function loadRegistries() {
  return {
    topics: readJson('config/article-topics.json'),
    groupbuy: readJson('config/groupbuy-registry.json'),
    buyLinks: readJson('config/buy-links.json'),
    labels: readJson('config/link-button-labels.json'),
    nearby: readJson('config/nearby-picks.json'),
    articles: readJson('config/content-articles.json').articles || {},
    articleOverrides: Object.fromEntries(Object.entries(readJson('config/content-articles.json').articles || {})
      .filter(([, a]) => 'buttonLabel' in a).map(([slug, a]) => [slug, a.buttonLabel])),
  };
}

// Sheet 的日期欄可能是 YYYY-MM-DD，也可能是試算表序號（1899-12-30 起算的天數，例如 46366 = 2026-12-10）。
export function parseSheetDate(value) {
  if (typeof value === 'number' || /^\d{4,6}$/.test(String(value ?? '').trim())) {
    const days = Number(value);
    if (!Number.isInteger(days) || days < 20000 || days > 80000) throw new Error(`不合理的日期序號：${value}`);
    return new Date(Date.UTC(1899, 11, 30) + days * 86400000).toISOString().slice(0, 10);
  }
  const text = String(value ?? '').trim();
  const m = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (!m) throw new Error(`看不懂的日期：${value}`);
  const iso = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  if (new Date(iso + 'T00:00:00Z').toISOString().slice(0, 10) !== iso) throw new Error(`不存在的日期：${value}`);
  return iso;
}

// 台北今天（YYYY-MM-DD）。部署時用這個日期重算，每天 00:07 的排程部署也會換日。
export function taipeiToday(now = new Date()) {
  return new Date(now.getTime() + 8 * 3600000).toISOString().slice(0, 10);
}

export function roundsOf(item) {
  return (item.rounds || []).map(r => ({opens: parseSheetDate(r.opens), closes: parseSheetDate(r.closes)}));
}

// 截止日當天仍算開團中（Sheet 的截止是當天 23:59）。
// 常駐團購（standing: true，Hiram 12/11 13:00）永遠算在檔期內，沒有開團日和截止日；實際有沒有開，交給 Sheet 確認。
export function openRound(item, today) {
  if (item.standing) return {opens: null, closes: null, standing: true};
  return roundsOf(item).find(r => r.opens <= today && today <= r.closes) || null;
}

export function nextOpens(item, today) {
  if (item.standing) return null;
  return roundsOf(item).filter(r => r.opens > today).map(r => r.opens).sort()[0] || null;
}

const overlaps = (a = [], b = []) => a.some(t => b.includes(t));

// 沒有開團時的按鈕字：文章覆寫 > 分類預設 > 全站預設（Hiram 12/11 10:59）。
export function resolveLabel({slug, category, buttonLabel} = {}, {labels, articleOverrides = {}}) {
  const override = buttonLabel ?? articleOverrides[slug] ?? labels.articles?.[slug];
  if (override !== undefined) return override;
  return labels.categories?.[category] ?? labels.default;
}

// Sheet 確認（Elio 12/11 審 #143、7609429648 常駐團購）：不靠 campaignFor（它要求同品牌只有一列）。
// 只看這個團購品牌的列（ProductContent.catalog[catalogKey].brands），排除類型是即將開團／折扣碼／結團的列；
// 要有 https 連結、沒有標售完。
//   - 常駐團購（round.standing）：只認類型含「長期」的列，不看日期（常駐沒有結束日）。
//   - 限時團購：不拿「長期」列確認；那一列的開團日～截止日要和總表這一檔有重疊，而且今天在那一列的區間內（含截止當天）。
// 日期欄可以是 YYYY-MM-DD 或試算表序號（parseSheetDate）。
// rows = Sheet 列（ProductContent.sheetRows 的輸出）；沒有 rows（抓不到 Sheet、verify 時）一律不確認。
const SKIP_TYPES = /即將|upcoming|折扣碼|coupon|結團|已結束|closed|ended/i;
const STANDING_TYPE = /長期|long/i;
const sheetDate = value => { try { return String(value ?? '').trim() ? parseSheetDate(value) : null; } catch { return null; } };
export function sheetConfirmer(rows, {catalog, today}) {
  if (!Array.isArray(rows) || !rows.length || !catalog) return () => false;
  return (item, round) => {
    const brands = new Set((catalog[item.catalogKey]?.brands || []).map(b => String(b).trim()));
    if (!brands.size) return false;
    return rows.some(r => {
      const type = String(r['類型'] || '');
      if (!brands.has(String(r['品牌'] || '').trim()) || SKIP_TYPES.test(type)) return false;
      if (!/^https:\/\//.test(String(r['連結'] || '').trim()) || String(r['庫存狀態'] || '').trim() === '售完') return false;
      if (round.standing) return STANDING_TYPE.test(type);
      if (STANDING_TYPE.test(type)) return false;
      const start = sheetDate(r['開團日期']), end = sheetDate(r['結束日期']);
      if (!start || !end || start > round.closes || end < round.opens) return false;
      return start <= today && today <= end;
    });
  };
}

// 周邊推薦：這一頁登記的項目裡，status 是 active 的（paused／ended 先不出現，資料照留）。
export function nearbyFor(path, {nearby} = {}) {
  return (nearby?.pages?.[path]?.picks || []).filter(p => p.status === 'active');
}

// 一個按鈕位置，優先順序固定（Hiram 12/11 10:56、11:54）：
//   1. 至少一個相關團購開團中（日期到了而且 Sheet 確認）→ openLabel，列出全部開團中的相關團購；
//   2. 這一頁有周邊推薦 → 旅遊分類的字（預設「這趟怎麼訂」），點了捲到 #nearby；主題標籤是空的也照樣出現；
//   3. 有相關的常用商品連結 → 照 resolveLabel 的字，最多 maxItems 項；
//   都沒有 → 不放按鈕（null）。
// article = {slug, path?, category, topics, buttonLabel?}；confirmOpen(item, round) 沒給就是沒確認，不會出現「正在開團」。
export function buttonFor(article, {today, groupbuy, buyLinks, labels, articleOverrides, nearby, confirmOpen = () => false}) {
  const topics = article?.topics || [];
  const open = Object.entries(groupbuy.items)
    .map(([id, item]) => ({id, item, round: overlaps(item.topics, topics) ? openRound(item, today) : null}))
    .filter(({item, round}) => round && confirmOpen(item, round))
    .map(({id, item, round}) => ({id, label: item.label, text: item.text, href: `${item.article}#offer`, closes: round.closes}));
  if (open.length) return {kind: 'groupbuy', label: labels.openLabel, title: labels.openLabel, items: open};
  const picks = article?.path ? nearbyFor(article.path, {nearby}) : [];
  if (picks.length) {
    const label = resolveLabel({...article, category: 'travel'}, {labels, articleOverrides});
    return {kind: 'nearby', label, title: '周邊推薦', href: '#nearby', items: picks};
  }
  const fallback = () => {
    // 文章本身已有聯盟連結：列出文中的連結（最多 3 個），揭露沿用頁面原本那一行（Hiram 12/11 每篇都要有 CTA）。
    if (article?.inlineLinks?.length) {
      const label = resolveLabel(article, {labels, articleOverrides});
      return {kind: 'inline', label, title: label, items: article.inlineLinks.slice(0, 3)};
    }
    // 什麼都沒有：「繼續閱讀」連到站內 1～3 篇有團購或聯盟連結的相關文章。
    if (article?.readItems?.length) {
      const label = labels.readLabel || '繼續閱讀';
      return {kind: 'read', label, title: label, items: article.readItems.slice(0, 3)};
    }
    return null;
  };
  if (!topics.length) return fallback();
  // 有相關的常駐團購（不論這次有沒有確認開團）就不放 momo／蝦皮備援；備援只給沒有常駐團購的商品（Elio 7609429648）。
  if (Object.values(groupbuy.items).some(item => item.standing && overlaps(item.topics, topics))) return fallback();
  const links = Object.entries(buyLinks.items)
    .filter(([, item]) => item.status !== 'ended' && overlaps(item.topics, topics))
    .slice(0, buyLinks.maxItems)
    .map(([id, item]) => ({id, label: item.label, text: item.text, href: item.url, rel: item.rel}));
  if (!links.length) return fallback();
  const upcoming = Object.values(groupbuy.items)
    .filter(item => overlaps(item.topics, topics))
    .map(item => ({label: item.label, opens: nextOpens(item, today)}))
    .filter(x => x.opens)
    .sort((a, b) => a.opens.localeCompare(b.opens));
  const label = resolveLabel(article, {labels, articleOverrides});
  return {kind: 'buy-links', label, title: label, disclosure: buyLinks.disclosure, items: links, upcoming};
}

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const slashDate = iso => iso.replace(/^(\d{4})-(\d{2})-(\d{2})$/, (_, y, m, d) => `${y}/${Number(m)}/${Number(d)}`);

export const LINK_BLOCK_START = '<!-- link-block:start -->';
export const LINK_BLOCK_END = '<!-- link-block:end -->';
export const LINK_BLOCK_ASSETS = {css: '/blog/link-block.css?v=20261211-1', js: '/blog/link-block.js?v=20261211-1'};

// 按鈕＋面板的 HTML。面板是一般的 <aside>：沒有 JS 也讀得到，按鈕是連到面板的頁內錨點；
// 有 JS 時 /blog/link-block.js 把面板收進 <dialog>，只有讀者點按鈕才打開（第九節）。
// button = null 時輸出空的標記，部署時重算才有地方放。
export function renderLinkBlock(button) {
  if (!button) return `${LINK_BLOCK_START}${LINK_BLOCK_END}`;
  // 周邊推薦：按鈕只是捲到同一頁的 #nearby，不開彈窗（區塊本身由 renderNearbySection 產生）。
  if (button.kind === 'nearby') {
    return `${LINK_BLOCK_START}<link rel="stylesheet" href="${LINK_BLOCK_ASSETS.css}">`
      + `<aside class="link-block" data-link-block data-kind="nearby" aria-label="${escapeHtml(button.label)}">`
      + `<a class="link-block-button" href="#nearby" data-link-nearby>${escapeHtml(button.label)}</a></aside>${LINK_BLOCK_END}`;
  }
  const groupbuy = button.kind === 'groupbuy';
  if (button.kind === 'inline' || button.kind === 'read') {
    const read = button.kind === 'read';
    const list = button.items.map(item => {
      const attrs = read
        ? `href="${escapeHtml(item.href)}" data-link-kind="read" data-link-id="${escapeHtml(item.id)}"`
        : `href="${escapeHtml(item.href)}" target="_blank" rel="${escapeHtml([...new Set(`${item.rel} noopener noreferrer`.split(/\s+/).filter(Boolean))].join(' '))}" data-link-kind="inline"`;
      return `<li><p>${escapeHtml(item.text)}</p><a class="link-panel-go" ${attrs}>${escapeHtml(item.label)}${read ? '' : ' <span aria-hidden="true">↗</span>'}</a></li>`;
    }).join('');
    return `${LINK_BLOCK_START}<link rel="stylesheet" href="${LINK_BLOCK_ASSETS.css}">`
      + `<aside class="link-block" data-link-block data-kind="${button.kind}" aria-label="${escapeHtml(button.label)}">`
      + `<a class="link-block-button" href="#link-panel" data-link-open aria-controls="link-panel">${escapeHtml(button.label)}</a>`
      + `<section class="link-panel" id="link-panel" aria-labelledby="link-panel-title">`
      + `<div class="link-panel-head"><h2 id="link-panel-title">${escapeHtml(button.title)}</h2><button type="button" class="link-panel-close" data-link-close hidden>關閉</button></div>`
      + `<ul class="link-panel-list">${list}</ul></section></aside>`
      + `<script defer src="${LINK_BLOCK_ASSETS.js}"></script>${LINK_BLOCK_END}`;
  }
  const items = button.items.map(item => {
    const attrs = groupbuy
      ? `href="${escapeHtml(item.href)}" data-link-kind="groupbuy" data-link-id="${escapeHtml(item.id)}"`
      : `href="${escapeHtml(item.href)}" target="_blank" rel="${escapeHtml([...new Set(`${item.rel} noopener noreferrer`.split(/\s+/).filter(Boolean))].join(' '))}" data-link-kind="buy-link" data-link-id="${escapeHtml(item.id)}"`;
    const closes = groupbuy && item.closes ? `<span class="link-panel-when">${slashDate(item.closes)} 23:59 截止，結束日依團購頁為準。</span>` : '';
    return `<li><p>${escapeHtml(item.text)}${closes}</p><a class="link-panel-go" ${attrs}>${escapeHtml(item.label)}${groupbuy ? '' : ' <span aria-hidden="true">↗</span>'}</a></li>`;
  }).join('');
  // 下一檔日期不寫進面板：它會隨日期變，verify 的輸出就不固定；要看日期的人去 /calendar/。
  const upcoming = !groupbuy && button.upcoming?.length ? '<p class="link-panel-note">之後的團購日期看<a href="/calendar/">開團行事曆</a>。</p>' : '';
  const disclosure = groupbuy ? '' : `<p class="link-panel-disclosure">${escapeHtml(button.disclosure)}</p>`;
  return `${LINK_BLOCK_START}<link rel="stylesheet" href="${LINK_BLOCK_ASSETS.css}">`
    + `<aside class="link-block" data-link-block data-kind="${button.kind}" aria-label="${escapeHtml(button.label)}">`
    + `<a class="link-block-button" href="#link-panel" data-link-open aria-controls="link-panel">${escapeHtml(button.label)}</a>`
    + `<section class="link-panel" id="link-panel" aria-labelledby="link-panel-title">`
    + `<div class="link-panel-head"><h2 id="link-panel-title">${escapeHtml(button.title)}</h2><button type="button" class="link-panel-close" data-link-close hidden>關閉</button></div>`
    + `<ul class="link-panel-list">${items}</ul>${upcoming}${disclosure}</section></aside>`
    + `<script defer src="${LINK_BLOCK_ASSETS.js}"></script>${LINK_BLOCK_END}`;
}

// 把區塊放進文章：一篇只有這一個按鈕位置，放在開頭區塊（class="opening" 的 <section>）之後；
// 開頭後面緊接著文章目錄（data-reading-nav 的 <nav>）時，放在目錄之後，不把封面和目錄拆開。
// 已有標記就先拿掉再放回同一個位置，重跑結果不變、不會重複插入。
export function applyLinkBlock(html, block) {
  const start = html.indexOf(LINK_BLOCK_START);
  if (start !== -1) {
    const end = html.indexOf(LINK_BLOCK_END, start);
    if (end === -1) throw new Error('link-block 標記只有開頭沒有結尾');
    if (html.indexOf(LINK_BLOCK_START, start + 1) !== -1) throw new Error('一篇只能有一個 link-block');
    html = html.slice(0, start) + html.slice(end + LINK_BLOCK_END.length);
  }
  const opening = html.search(/<section\b[^>]*class="[^"]*\bopening\b[^"]*"[^>]*>/);
  if (opening === -1) throw new Error('找不到開頭區塊（class="opening"），不知道按鈕放哪裡');
  const close = html.indexOf('</section>', opening);
  if (close === -1) throw new Error('開頭區塊沒有結尾');
  let at = close + '</section>'.length;
  const toc = html.slice(at).match(/^\s*<nav\b[^>]*data-reading-nav[^>]*>[\s\S]*?<\/nav>/);
  if (toc) at += toc[0].length;
  return html.slice(0, at) + block + html.slice(at);
}

export const NEARBY_START = '<!-- nearby:start -->';
export const NEARBY_END = '<!-- nearby:end -->';
export const NEARBY_KINDS = {lodging: '看住宿', ticket: '看門票', tour: '看行程', transport: '看交通'};
const NEARBY_NOUNS = {lodging: '住宿', ticket: '門票', tour: '行程', transport: '交通'};

// 周邊推薦區塊（docs/nearby-block-design.md「版面」）：H2「周邊推薦」＋一句導語；項目單欄直排，
// 左邊 88px 縮圖、右邊名稱與一行說明、下面整列寬的按鈕。名稱不用 H3；揭露沿用頁面原本那一句，這裡不再放。
export function renderNearbySection(picks) {
  if (!picks?.length) return '';
  const items = picks.map(p => `<li class="nearby-item"><img src="${escapeHtml(p.image.src)}" alt="${escapeHtml(p.image.alt)}" width="88" height="88" loading="lazy" decoding="async">`
    + `<div class="nearby-text"><p class="nearby-name">${escapeHtml(p.label)}</p><p>${escapeHtml(p.text)}</p></div>`
    + `<a class="nearby-go" href="${escapeHtml(p.url)}" target="_blank" rel="${escapeHtml(p.rel)}" data-link-kind="nearby" data-nearby-kind="${escapeHtml(p.kind)}">${NEARBY_KINDS[p.kind]} <span aria-hidden="true">↗</span></a></li>`).join('');
  return `${NEARBY_START}<section id="nearby" class="nearby" aria-labelledby="nearby-title"><h2 id="nearby-title">周邊推薦</h2>`
    + `<p class="nearby-intro">${[...new Set(picks.map(p => NEARBY_NOUNS[p.kind]))].join('、')}，照這趟會用到的順序排。</p><ul class="nearby-list">${items}</ul></section>${NEARBY_END}`;
}

// 放在文末「接著讀」之前；沒有「接著讀」就放在頁尾資料來源或文章本文結束之前。已有就先拿掉再放回，重跑不變。
export function applyNearbySection(html, section) {
  const start = html.indexOf(NEARBY_START);
  if (start !== -1) {
    const end = html.indexOf(NEARBY_END, start);
    if (end === -1) throw new Error('nearby 標記只有開頭沒有結尾');
    html = html.slice(0, start) + html.slice(end + NEARBY_END.length);
  }
  if (!section) return html;
  const spots = [html.search(/<section\b[^>]*\bid="series"/), html.search(/<footer\b[^>]*class="[^"]*\bsources\b/), html.indexOf('</div></article>')].filter(i => i !== -1);
  if (!spots.length) throw new Error('找不到周邊推薦要放的位置（接著讀／頁尾／文章結尾）');
  const at = Math.min(...spots);
  return html.slice(0, at) + section + html.slice(at);
}

const BANNED = /實測|實拍|實訪|聯盟行銷/;
const PRICE = /NT\$|＄|\$\s*\d|\d+\s*元|原價|特價|售價|價格/;

// CI 檢查：回傳錯誤清單（空陣列 = 通過）。
export function validateRegistries({topics, groupbuy, buyLinks, labels, nearby, articleOverrides = {}} = loadRegistries(), {catalogKeys} = {}) {
  const errors = [];
  const topicIds = new Set(Object.keys(topics.topics || {}));
  const articleExists = path => /^\/blog\/[a-z0-9-]+\/$/.test(path) && existsSync(root + path.slice(1) + 'index.html');
  const checkText = (where, text) => {
    if (!text || !String(text).trim()) errors.push(`${where}: 缺推薦文字`);
    if (BANNED.test(text)) errors.push(`${where}: 推薦文字不能用實測／實拍／實訪或「聯盟行銷」`);
    if (PRICE.test(text)) errors.push(`${where}: 推薦文字不能放價格`);
  };
  const checkReaderText = (where, text) => {
    if (typeof text !== 'string' || !text.trim()) errors.push(`${where}: 不能是空的`);
    else if (BANNED.test(text)) errors.push(`${where}: 讀者看到的字不能用實測／實拍／實訪或「聯盟行銷」`);
  };
  if (!groupbuy.items || !Object.keys(groupbuy.items).length) errors.push('groupbuy: 沒有項目');
  if (!buyLinks.items || !Object.keys(buyLinks.items).length) errors.push('buyLinks: 沒有項目');
  checkReaderText('labels.openLabel', labels.openLabel);
  if ('readLabel' in labels) checkReaderText('labels.readLabel', labels.readLabel);
  checkReaderText('labels.default', labels.default);
  for (const required of ['journal', 'travel']) if (!(required in (labels.categories || {}))) errors.push(`labels.categories: 缺 ${required} 的預設`);
  for (const [cat, text] of Object.entries(labels.categories || {})) checkReaderText(`labels.categories.${cat}`, text);
  for (const [slug, text] of Object.entries(labels.articles || {})) checkReaderText(`labels.articles.${slug}`, text);
  for (const [slug, text] of Object.entries(articleOverrides)) checkReaderText(`content-articles.${slug}.buttonLabel`, text);
  for (const [slug, list] of Object.entries(topics.articles || {})) {
    if (!/^[a-z0-9-]+$/.test(slug) || !existsSync(root + `blog/${slug}/index.html`)) errors.push(`article-topics.${slug}: 找不到文章`);
    if (!Array.isArray(list) || !list.length) errors.push(`article-topics.${slug}: 至少要一個主題`);
    for (const t of list || []) if (!topicIds.has(t)) errors.push(`article-topics.${slug}: 主題 ${t} 不在主題清單`);
  }
  checkReaderText('buyLinks.disclosure', buyLinks.disclosure);
  if (!(Number.isInteger(buyLinks.maxItems) && buyLinks.maxItems >= 1 && buyLinks.maxItems <= 3)) errors.push('buyLinks: maxItems 要是 1～3');
  for (const [id, item] of Object.entries(groupbuy.items || {})) {
    const where = `groupbuy.${id}`;
    if (!/^[a-z0-9-]+$/.test(id)) errors.push(`${where}: id 只能用小寫英數和 -`);
    if ('url' in item) errors.push(`${where}: 團購不放購買網址，連結指向站內 #offer（決定 C）`);
    if (!item.article || !articleExists(item.article)) errors.push(`${where}: 找不到站內文章 ${item.article}`);
    if (catalogKeys && !catalogKeys.has(item.catalogKey)) errors.push(`${where}: product-content.js 沒有 catalogKey ${item.catalogKey}`);
    if (!item.topics?.length) errors.push(`${where}: 至少要一個主題`);
    for (const t of item.topics || []) if (!topicIds.has(t)) errors.push(`${where}: 主題 ${t} 不在 config/article-topics.json`);
    checkText(where, item.text);
    if ('standing' in item && typeof item.standing !== 'boolean') errors.push(`${where}: standing 只能是 true 或 false`);
    let rounds = [];
    try { rounds = roundsOf(item); } catch (e) { errors.push(`${where}: ${e.message}`); }
    if (!rounds.length && !item.standing) errors.push(`${where}: 至少要一檔開團日期（常駐團購寫 standing: true，不用寫日期）`);
    rounds.forEach((r, i) => {
      if (r.opens > r.closes) errors.push(`${where}: 第 ${i + 1} 檔開團日晚於截止日`);
      if (i && rounds[i - 1].closes >= r.opens) errors.push(`${where}: 第 ${i + 1} 檔和前一檔重疊或沒照時間排`);
    });
  }
  const NEARBY_HOSTS = {klook: [/(^|\.)klook\.com$/, /[?&]aid=43858\b/], kkday: [/(^|\.)kkday\.com$/, /[?&]cid=22159\b/], agoda: [/(^|\.)agoda\.com$/, /[?&]cid=1957330\b/]};
  const pageExists = path => /^\/(blog|trip|guides)\/[a-z0-9/-]*\/$/.test(path) && !path.includes('..') && existsSync(root + path.slice(1) + 'index.html');
  for (const [path, page] of Object.entries(nearby?.pages || {})) {
    const where = `nearby.${path}`;
    if (!pageExists(path)) errors.push(`${where}: 找不到頁面`);
    const picks = page?.picks || [];
    if (picks.length < 1 || picks.length > 4) errors.push(`${where}: 每頁 1～4 項`);
    const urls = picks.map(p => p.url);
    if (new Set(urls).size !== urls.length) errors.push(`${where}: 同一頁的網址不能重複`);
    picks.forEach((p, i) => {
      const at = `${where}[${i}]`;
      if (!(p.kind in NEARBY_KINDS)) errors.push(`${at}: kind 只能是 lodging、ticket、tour、transport`);
      if (!['active', 'paused', 'ended'].includes(p.status)) errors.push(`${at}: status 只能是 active、paused、ended`);
      checkReaderText(`${at}.label`, p.label);
      checkText(at, p.text);
      if (/gbf\.tw/i.test(JSON.stringify(p))) errors.push(`${at}: 不放 gbf.tw，團購一律指向站內 #offer`);
      let u = null;
      try { u = new URL(p.url); } catch { errors.push(`${at}: url 不是網址`); }
      const rule = NEARBY_HOSTS[p.platform];
      if (!rule) errors.push(`${at}: platform 只能是 klook、kkday、agoda`);
      else if (u && (u.protocol !== 'https:' || !rule[0].test(u.hostname) || !rule[1].test(u.search))) errors.push(`${at}: url 要是 https 的 ${p.platform}，而且帶我們的 aid／cid`);
      const rel = String(p.rel || '').split(/\s+/);
      if (!rel.includes('sponsored') || !rel.includes('nofollow')) errors.push(`${at}: rel 要有 sponsored nofollow`);
      if (!p.image?.src || !String(p.image.alt || '').trim()) errors.push(`${at}: 縮圖和 alt 都要有`);
      else if (!existsSync(root + String(p.image.src).replace(/^\//, '').split('?')[0])) errors.push(`${at}: 找不到縮圖 ${p.image.src}`);
    });
    if (pageExists(path)) {
      const html = readFileSync(root + path.slice(1) + 'index.html', 'utf8');
      if (!/聯盟連結/.test(html) || !/(分潤|回饋)/.test(html)) errors.push(`${where}: 頁面要有一行聯盟揭露（本文含聯盟連結…）`);
    }
  }
  for (const [id, item] of Object.entries(buyLinks.items || {})) {
    const where = `buyLinks.${id}`;
    if (!/^[a-z0-9-]+$/.test(id)) errors.push(`${where}: id 只能用小寫英數和 -`);
    if (!/^https:\/\//.test(item.url || '')) errors.push(`${where}: url 要是 https`);
    const rel = String(item.rel || '').split(/\s+/);
    if (!rel.includes('sponsored') || !rel.includes('nofollow')) errors.push(`${where}: rel 要有 sponsored nofollow`);
    if (!['active', 'paused', 'ended'].includes(item.status)) errors.push(`${where}: status 只能是 active、paused、ended`);
    if (!item.topics?.length) errors.push(`${where}: 至少要一個主題`);
    for (const t of item.topics || []) if (!topicIds.has(t)) errors.push(`${where}: 主題 ${t} 不在 config/article-topics.json`);
    for (const p of item.usedIn || []) if (!articleExists(p)) errors.push(`${where}: usedIn 找不到 ${p}`);
    checkText(where, item.text);
  }
  return errors;
}

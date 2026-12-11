// 相關按鈕的資料與規則（Hiram 2026-12-11 10:51 決定 A／C、10:56 一個按鈕位置兩種狀態、10:59 按鈕字照設定）。
// - 團購總表 config/groupbuy-registry.json：依台北今天的日期算出哪些團購開團中；連結一律指向站內文章的 #offer。
// - 常用商品連結總表 config/buy-links.json：一直有效的商品連結，沒有相關團購開團時才出現，最多 maxItems 項。
// - 按鈕字 config/link-button-labels.json：開團中是 openLabel；其他時候 文章覆寫 > 分類預設 > 全站預設。
// 這一支只放資料與規則（含 CI 檢查），不改任何頁面；按鈕與彈窗在之後的 PR 由部署時重算。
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
export function openRound(item, today) {
  return roundsOf(item).find(r => r.opens <= today && today <= r.closes) || null;
}

export function nextOpens(item, today) {
  return roundsOf(item).filter(r => r.opens > today).map(r => r.opens).sort()[0] || null;
}

const overlaps = (a = [], b = []) => a.some(t => b.includes(t));

// 沒有開團時的按鈕字：文章覆寫 > 分類預設 > 全站預設（Hiram 12/11 10:59）。
export function resolveLabel({slug, category, buttonLabel} = {}, {labels, articleOverrides = {}}) {
  const override = buttonLabel ?? articleOverrides[slug] ?? labels.articles?.[slug];
  if (override !== undefined) return override;
  return labels.categories?.[category] ?? labels.default;
}

// 一個按鈕位置：至少一個相關團購開團中 → openLabel，列出全部開團中的相關團購；
// 否則有相關的常用商品連結 → 照 resolveLabel 的字，最多 maxItems 項；兩者都沒有 → 不放按鈕（null）。
// article = {slug, category, topics, buttonLabel?}
export function buttonFor(article, {today, groupbuy, buyLinks, labels, articleOverrides}) {
  const topics = article?.topics || [];
  if (!topics.length) return null;
  const open = Object.entries(groupbuy.items)
    .filter(([, item]) => overlaps(item.topics, topics) && openRound(item, today))
    .map(([id, item]) => ({id, label: item.label, text: item.text, href: `${item.article}#offer`, closes: openRound(item, today).closes}));
  if (open.length) return {kind: 'groupbuy', label: labels.openLabel, title: labels.openLabel, items: open};
  const links = Object.entries(buyLinks.items)
    .filter(([, item]) => item.status !== 'ended' && overlaps(item.topics, topics))
    .slice(0, buyLinks.maxItems)
    .map(([id, item]) => ({id, label: item.label, text: item.text, href: item.url, rel: item.rel}));
  if (!links.length) return null;
  const upcoming = Object.values(groupbuy.items)
    .filter(item => overlaps(item.topics, topics))
    .map(item => ({label: item.label, opens: nextOpens(item, today)}))
    .filter(x => x.opens)
    .sort((a, b) => a.opens.localeCompare(b.opens));
  const label = resolveLabel(article, {labels, articleOverrides});
  return {kind: 'buy-links', label, title: label, disclosure: buyLinks.disclosure, items: links, upcoming};
}

const BANNED = /實測|實拍|實訪|聯盟行銷/;
const PRICE = /NT\$|＄|\$\s*\d|\d+\s*元|原價|特價|售價|價格/;

// CI 檢查：回傳錯誤清單（空陣列 = 通過）。
export function validateRegistries({topics, groupbuy, buyLinks, labels, articleOverrides = {}} = loadRegistries(), {catalogKeys} = {}) {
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
    let rounds = [];
    try { rounds = roundsOf(item); } catch (e) { errors.push(`${where}: ${e.message}`); }
    if (!rounds.length) errors.push(`${where}: 至少要一檔開團日期`);
    rounds.forEach((r, i) => {
      if (r.opens > r.closes) errors.push(`${where}: 第 ${i + 1} 檔開團日晚於截止日`);
      if (i && rounds[i - 1].closes >= r.opens) errors.push(`${where}: 第 ${i + 1} 檔和前一檔重疊或沒照時間排`);
    });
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

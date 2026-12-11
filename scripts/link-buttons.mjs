// 相關按鈕的資料與規則（Hiram 2026-12-11 10:51 決定 A／C、10:56 修正：一個按鈕位置，兩種狀態自動切換）。
// - 團購總表 config/groupbuy-registry.json：依台北今天的日期算出哪些團購開團中；連結一律指向站內文章的 #offer。
// - 鷹家愛用總表 config/favorites-registry.json：一直有效的商品連結，沒有相關團購開團時才出現，最多 maxItems 項。
// 這一支只放資料與規則（含 CI 檢查），不改任何頁面；按鈕與彈窗在之後的 PR 由部署時重算。
import {readFileSync, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const readJson = path => JSON.parse(readFileSync(root + path, 'utf8'));

export function loadRegistries() {
  return {
    topics: readJson('config/article-topics.json'),
    groupbuy: readJson('config/groupbuy-registry.json'),
    favorites: readJson('config/favorites-registry.json'),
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

// 一個按鈕位置：至少一個相關團購開團中 → 「正在開團」，列出全部開團中的相關團購；
// 否則有相關的鷹家愛用 → 「鷹家愛用」，最多 maxItems 項；兩者都沒有 → 不放按鈕（null）。
export function buttonFor(articleTopics, {today, groupbuy, favorites}) {
  if (!articleTopics?.length) return null;
  const open = Object.entries(groupbuy.items)
    .filter(([, item]) => overlaps(item.topics, articleTopics) && openRound(item, today))
    .map(([id, item]) => ({id, label: item.label, text: item.text, href: `${item.article}#offer`, closes: openRound(item, today).closes}));
  if (open.length) return {kind: 'groupbuy', label: groupbuy.buttonLabel, title: groupbuy.panelTitle, items: open};
  const fav = Object.entries(favorites.items)
    .filter(([, item]) => item.status !== 'ended' && overlaps(item.topics, articleTopics))
    .slice(0, favorites.maxItems)
    .map(([id, item]) => ({id, label: item.label, text: item.text, href: item.url, rel: item.rel}));
  if (!fav.length) return null;
  const upcoming = Object.values(groupbuy.items)
    .filter(item => overlaps(item.topics, articleTopics))
    .map(item => ({label: item.label, opens: nextOpens(item, today)}))
    .filter(x => x.opens)
    .sort((a, b) => a.opens.localeCompare(b.opens));
  return {kind: 'favorites', label: favorites.buttonLabel, title: favorites.panelTitle, disclosure: favorites.disclosure, items: fav, upcoming};
}

const BANNED = /實測|實拍|實訪|聯盟行銷/;
const PRICE = /NT\$|＄|\$\s*\d|\d+\s*元|原價|特價|售價|價格/;

// CI 檢查：回傳錯誤清單（空陣列 = 通過）。
export function validateRegistries({topics, groupbuy, favorites} = loadRegistries(), {catalogKeys} = {}) {
  const errors = [];
  const topicIds = new Set(Object.keys(topics.topics || {}));
  const articleExists = path => /^\/blog\/[a-z0-9-]+\/$/.test(path) && existsSync(root + path.slice(1) + 'index.html');
  const checkText = (where, text) => {
    if (!text || !String(text).trim()) errors.push(`${where}: 缺推薦文字`);
    if (BANNED.test(text)) errors.push(`${where}: 推薦文字不能用實測／實拍／實訪或「聯盟行銷」`);
    if (PRICE.test(text)) errors.push(`${where}: 推薦文字不能放價格`);
  };
  for (const [name, reg] of [['groupbuy', groupbuy], ['favorites', favorites]]) {
    if (!reg.buttonLabel?.trim()) errors.push(`${name}: 缺 buttonLabel`);
    if (!reg.items || !Object.keys(reg.items).length) errors.push(`${name}: 沒有項目`);
  }
  if (!favorites.disclosure?.trim()) errors.push('favorites: 缺彈窗揭露句');
  if (BANNED.test(favorites.disclosure || '')) errors.push('favorites: 揭露句不能出現「聯盟行銷」');
  if (!(Number.isInteger(favorites.maxItems) && favorites.maxItems >= 1 && favorites.maxItems <= 3)) errors.push('favorites: maxItems 要是 1～3');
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
  for (const [id, item] of Object.entries(favorites.items || {})) {
    const where = `favorites.${id}`;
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

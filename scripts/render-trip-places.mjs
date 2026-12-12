#!/usr/bin/env node
// LINKMAP 第 4 支：遠行所「行程規劃」浮動按鈕改成景點面板（Hiram 2026-12-11 10:51；Elio 規格 Kingdom PR #1 7607043290）。
// 面板 HTML 寫在頁面裡（#trip-places，放在 #plan 前面），沒有 JS 也讀得到；trip/planner-entry.js 有 dialog 時才把它收進彈窗。
// 景點＝頁面裡每個 data-place-id 段落；段落裡有 sponsored 的 Klook／KKday／Agoda 連結就放第一條，沒有就只連到本頁段落。
// build:trip 最後一步會跑這支；重跑結果不變。
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
export const START = '<!-- trip-places:start -->';
export const END = '<!-- trip-places:end -->';
const AFF = /^https:\/\/(?:[\w-]+\.)*(klook\.com|kkday\.com|agoda\.com)\//;
const PLATFORM = {'klook.com': 'Klook', 'kkday.com': 'KKday', 'agoda.com': 'Agoda'};
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const decode = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const plain = s => decode(s.replace(/<[^>]+>/g, '')).replace(/[↗→]/g, '').replace(/\s+/g, ' ').trim();

export const loadConfig = (dir = root) => JSON.parse(readFileSync(join(dir, 'config/trip-place-panel.json'), 'utf8'));

// 頁面裡的景點：[{id, name, link?: {href, label, platform}}]
export function placesOf(html) {
  const out = [];
  // 兩種版型：<section id data-place-id><h2>（approved city guide）和 <section id class="city-editorial-place" data-place-id><h3>（編輯版）。
  for (const m of html.matchAll(/<section id="([^"]+)"[^>]*\bdata-place-id="([^"]+)"[^>]*><h([23])>([\s\S]*?)<\/h\3>/g)) {
    const end = html.indexOf('</section>', m.index);
    const body = html.slice(m.index, end === -1 ? undefined : end);
    // 段落裡的訂票按鈕（文字帶 ↗）優先；「Klook 商品頁：…」這類資料來源連結只在沒有按鈕時才用。
    const candidates = [];
    for (const a of body.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
      const href = decode((a[1].match(/href="([^"]+)"/) || [])[1] || '');
      const rel = (a[1].match(/rel="([^"]+)"/) || [])[1] || '';
      if (!AFF.test(href) || !/sponsored/.test(rel)) continue;
      const platform = PLATFORM[AFF.exec(href)[1]];
      const label = plain(a[2]).replace(/^(Klook|KKday|Agoda)\s*(商品頁)?[：:\s]*/i, '');
      if (label) candidates.push({href, label: `${platform}：${label}`, platform, cta: a[2].includes('↗')});
    }
    const pick = candidates.find(c => c.cta) || candidates[0];
    const link = pick ? {href: pick.href, label: pick.label, platform: pick.platform} : null;
    out.push({id: m[1], placeId: m[2], name: plain(m[4]).split('：')[0], link});
  }
  return out;
}

export function renderPanel(places, {title, names = {}}) {
  if (!places.length) return '';
  places = places.map(p => ({...p, name: names[p.placeId] || p.name}));
  const platforms = [...new Set(places.filter(p => p.link).map(p => p.link.platform))];
  const items = places.map(p => `<li><a class="trip-places-name" href="#${esc(p.id)}">${esc(p.name)}</a>${p.link
    ? `<a class="trip-places-go" href="${esc(p.link.href)}" target="_blank" rel="sponsored nofollow noopener noreferrer" data-link-kind="trip-place">${esc(p.link.label)} <span aria-hidden="true">↗</span></a>`
    : ''}</li>`).join('');
  const disclosure = platforms.length ? '<p class="trip-places-disclosure">本區含合作連結，透過連結購買我們可能獲得分潤。</p>' : '';
  return `${START}<section class="trip-places" id="trip-places" aria-labelledby="trip-places-title" data-trip-places><div class="trip-places-head"><h2 id="trip-places-title">${esc(title)}</h2><button type="button" class="trip-places-close" data-trip-places-close hidden>關閉</button></div><p class="trip-places-sub">${platforms.length ? '點景點名稱，看本頁的整理；有訂票入口的，直接連到票券頁。' : '點景點名稱，看本頁的整理。'}</p><ul class="trip-places-list">${items}</ul><a class="trip-places-plan" href="#plan">選天數和步調，試排行程</a>${disclosure}</section>${END}`;
}

// 放進頁面：拿掉舊面板，放在 #plan 前面；浮動按鈕改成打開面板（沒有 JS 時是到 #trip-places 的錨點）。
export function applyPanel(html, panel) {
  let next = html;
  const i = next.indexOf(START), j = next.indexOf(END);
  if (i !== -1 && j !== -1) next = next.slice(0, i) + next.slice(j + END.length);
  const entryOld = '<a class="trip-plan-entry" href="#plan" aria-label="行程規劃" data-plan-entry>';
  const entryNew = '<a class="trip-plan-entry" href="#trip-places" aria-label="行程規劃：我們去過的景點" data-plan-entry data-places-open>';
  next = next.replace(entryNew, entryOld);
  if (!panel) return next;
  const at = next.indexOf('<section id="plan"');
  if (at === -1) throw new Error('景點面板：找不到 <section id="plan">');
  if (!next.includes(entryOld)) throw new Error('景點面板：找不到「行程規劃」浮動按鈕');
  return (next.slice(0, at) + panel + next.slice(at)).replace(entryOld, entryNew);
}

export function renderTripPlaces({dir = root, config = loadConfig(dir), write = true} = {}) {
  const results = [];
  for (const path of config.pages) {
    const file = join(dir, path.slice(1), 'index.html');
    if (!existsSync(file)) throw new Error(`景點面板：找不到 ${path}`);
    const html = readFileSync(file, 'utf8');
    const places = placesOf(html);
    if (!places.length) throw new Error(`景點面板：${path} 沒有 data-place-id 段落`);
    const next = applyPanel(html, renderPanel(places, config));
    if (write && next !== html) writeFileSync(file, next);
    results.push({path, places: places.length, affiliate: places.filter(p => p.link).length, changed: next !== html});
  }
  return results;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const r of renderTripPlaces()) console.log(`trip places: ${r.path} → ${r.places} 個景點（${r.affiliate} 個有訂票入口）${r.changed ? ' [updated]' : ''}`);
}

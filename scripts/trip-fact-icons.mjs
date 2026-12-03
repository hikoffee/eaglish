// 遠行所「實用資料」左欄的小圖示（Hiram 2026-12-03：左小標、右內容的表格，左欄用圖示加文字輔助）。
// 線條圖示依 Lucide（ISC 授權）的路徑手寫，不引入套件；顏色跟標籤同色（currentColor），標籤文字照舊保留。
// 圖示先看標籤字面，認不出來才用 key（conditions 依標籤分雨天／炎熱／同行條件）。
// 歐洲 16 個景點原本把「建議停留」放在 arrival、「交通」放在 duration，12/3 已從資料包改正；
// FACT_KEY_LABELS 是每個 key 可用的標籤，tests/trip-fact-icons.test.mjs 用它擋住以後再放反。
export const FACT_KEY_LABELS = Object.freeze({
  what: /^(這)?是什麼$/,
  play: /^(怎麼玩|玩什麼)$/,
  arrival: /^(交通|怎麼去)$/,
  duration: /^(建議停留|遊玩時長|留多久)$/,
  availability: /^(營業／場次|開放與預約|何時能去)$/,
  conditions: /^(雨天與天候|雨天或特殊條件|炎熱或特殊情況|同行條件)$/
});
const ICONS = {
  what: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  play: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
  duration: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  arrival: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
  availability: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  rain: '<path d="M22 12a10.06 10.06 1 0 0-20 0Z"/><path d="M12 12v8a2 2 0 0 0 4 0"/><path d="M12 2v1"/>',
  heat: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  companions: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  location: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>'
};
const BY_LABEL = [
  [/^(這)?是什麼$/, 'what'],
  [/^(怎麼玩|玩什麼)$/, 'play'],
  [/^(建議停留|遊玩時長|留多久)$/, 'duration'],
  [/^(交通|怎麼去)$/, 'arrival'],
  [/^(營業／場次|開放與預約|何時能去)$/, 'availability'],
  [/雨天/, 'rain'],
  [/^炎熱/, 'heat'],
  [/^同行條件$/, 'companions'],
  [/^位置$/, 'location'],
  [/^(門票|門票參考|票券選擇)$/, 'ticket']
];
const BY_KEY = {what: 'what', play: 'play', duration: 'duration', arrival: 'arrival', availability: 'availability', conditions: 'rain'};

export function factKind(label, key = '') {
  const text = String(label ?? '').trim();
  for (const [pattern, kind] of BY_LABEL) if (pattern.test(text)) return kind;
  return BY_KEY[key] || '';
}

export const factIcon = kind => ICONS[kind]
  ? `<svg class="bkk-fact-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[kind]}</svg>`
  : '';

// 七個字的長標籤（例如「雨天或特殊條件」）在窄欄會換行；在「或／與」後面分段，換行時斷在詞的邊界。
const labelHtml = (label, esc) => {
  const text = String(label ?? '');
  const parts = [...text].length > 5 ? text.split(/(?<=[或與])/) : [text];
  return parts.length > 1 ? parts.map(p => `<span class="bkk-fact-chunk">${esc(p)}</span>`).join('') : esc(text);
};

// facts: [{key?, label, value}]；同一張表只要有一列有圖示，沒有對應圖示的列就留同寬空位，文字才對齊。
export function factRows(facts, {esc, inline}) {
  const rows = facts.map(f => ({...f, kind: factKind(f.label, f.key)}));
  const anyIcon = rows.some(r => ICONS[r.kind]);
  return rows.map(r => {
    const icon = factIcon(r.kind) || (anyIcon ? '<span class="bkk-fact-icon" aria-hidden="true"></span>' : '');
    return `<div${r.kind ? ` data-fact="${r.kind}"` : ''}><dt>${icon}<span class="bkk-fact-label">${labelHtml(r.label, esc)}</span></dt><dd>${inline(r.value)}</dd></div>`;
  }).join('');
}

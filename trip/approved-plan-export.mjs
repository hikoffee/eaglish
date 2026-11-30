// 遠行所行程匯出（Hiram 2026-11-30：排好的行程要能複製、分享、存起來）。
// 純函式（文字、行事曆、地圖路線、預覽）不碰 DOM，方便測試；mountPlanExport 只負責匯出區。
// 一份「匯出模型」：{title, subtitle, url, days:[{heading, date, title, description,
//   items:[{start,end,text,places:[{title,mapUrl,query}]}], stops:[{title,mapUrl,query}], notes:[]}]}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

export function dateLabel(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return '';
  const d = new Date(date + 'T00:00:00Z');
  return `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}（${WEEKDAYS[d.getUTCDay()]}）`;
}

// 地點的 Google 地圖：優先用地點資料裡的地圖連結，沒有就用名稱＋城市搜尋。
export function placeForExport(place, cityName = '') {
  if (!place) return null;
  const link = (place.links || []).find(l => /google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps/i.test(l.url || ''));
  let query = '';
  if (link) {
    try { query = new URL(link.url).searchParams.get('query') || new URL(link.url).searchParams.get('q') || ''; } catch { query = ''; }
  }
  if (!query) query = [place.title, cityName].filter(Boolean).join(' ');
  return {title: place.title, mapUrl: link?.url || mapsSearchUrl(query), query};
}

export const mapsSearchUrl = query => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query);

// 一天的 Google 地圖路線：依序串起當天地點（重複的只算一次）。
export function dayRouteUrl(day) {
  const seen = new Set(), stops = [];
  for (const p of [...(day.items || []).flatMap(i => i.places || []), ...(day.stops || [])]) {
    if (!p?.query || seen.has(p.query)) continue;
    seen.add(p.query); stops.push(p.query);
  }
  if (stops.length < 2) return stops.length ? mapsSearchUrl(stops[0]) : '';
  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');
  url.searchParams.set('destination', stops[stops.length - 1]);
  url.searchParams.set('origin', stops[0]);
  if (stops.length > 2) url.searchParams.set('waypoints', stops.slice(1, -1).join('|'));
  url.searchParams.set('travelmode', 'driving');
  return url.href;
}

// 複製成文字：貼到 LINE、備忘錄、Google 文件都能讀。
export function planText(model) {
  const lines = [model.title];
  if (model.subtitle) lines.push(model.subtitle);
  for (const day of model.days) {
    lines.push('', `${day.heading}${day.date ? '｜' + dateLabel(day.date) : ''}${day.title ? '｜' + day.title : ''}`);
    if (day.description) lines.push(day.description);
    if (day.items?.length) {
      for (const item of day.items) {
        lines.push(`${item.start && item.end ? `${item.start}–${item.end} ` : ''}${item.text}`);
        for (const p of item.places || []) lines.push(`　📍 ${p.title} ${p.mapUrl}`);
      }
    } else if (day.stops?.length) {
      lines.push(day.stops.map(p => p.title).join(' → '));
      for (const p of day.stops) lines.push(`　📍 ${p.title} ${p.mapUrl}`);
    }
    const route = dayRouteUrl(day);
    if (route && (day.items?.flatMap(i => i.places || []).length || day.stops?.length) > 1) lines.push(`　🗺 當天路線 ${route}`);
    for (const note of day.notes || []) lines.push(`　・${note}`);
  }
  if (model.url) lines.push('', `行程連結：${model.url}`);
  lines.push('鷹家遠行所 www.eaglish.store/trip/');
  return lines.join('\n');
}

// 行事曆（.ics）：有日期才產生；有時段的每段一個行程，沒有時段的那天是全天行程。
const icsEscape = s => String(s ?? '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, m => '\\' + m);
const icsFold = line => {
  const out = []; let rest = line;
  while (new TextEncoder().encode(rest).length > 74) {
    let cut = 74; while (new TextEncoder().encode(rest.slice(0, cut)).length > 74) cut--;
    out.push(rest.slice(0, cut)); rest = ' ' + rest.slice(cut);
  }
  out.push(rest); return out.join('\r\n');
};
const compactDate = date => date.replaceAll('-', '');
const nextDate = date => { const d = new Date(date + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
const clock = value => /^\d{2}:\d{2}$/.test(value || '') ? value.replace(':', '') + '00' : '';

export function planIcs(model, {stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')} = {}) {
  const dated = model.days.filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d.date || ''));
  if (!dated.length) return '';
  const events = [];
  dated.forEach((day, di) => {
    const timed = (day.items || []).filter(i => clock(i.start) && clock(i.end) && i.end !== '24:00');
    if (timed.length) timed.forEach((item, ii) => events.push({
      uid: `${compactDate(day.date)}-${di}-${ii}`, start: `${compactDate(day.date)}T${clock(item.start)}`, end: `${compactDate(day.date)}T${clock(item.end)}`,
      summary: (item.places?.[0]?.title || item.text).slice(0, 80), description: [item.text, ...(item.places || []).map(p => `${p.title} ${p.mapUrl}`)].join('\n'),
      location: item.places?.[0]?.query || ''
    }));
    else events.push({uid: `${compactDate(day.date)}-${di}`, allDay: true, start: compactDate(day.date), end: compactDate(nextDate(day.date)),
      summary: `${model.title}｜${day.title || day.heading}`, description: planText({...model, subtitle: '', days: [day]}), location: ''});
  });
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//eaglish.store//trip plan//ZH-TW', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${icsEscape(model.title)}`];
  for (const e of events) {
    body.push('BEGIN:VEVENT', `UID:${e.uid}@trip.eaglish.store`, `DTSTAMP:${stamp}`,
      e.allDay ? `DTSTART;VALUE=DATE:${e.start}` : `DTSTART:${e.start}`, e.allDay ? `DTEND;VALUE=DATE:${e.end}` : `DTEND:${e.end}`,
      `SUMMARY:${icsEscape(e.summary)}`, `DESCRIPTION:${icsEscape(e.description)}`, ...(e.location ? [`LOCATION:${icsEscape(e.location)}`] : []),
      ...(model.url ? [`URL:${model.url}`] : []), 'END:VEVENT');
  }
  body.push('END:VCALENDAR');
  return body.map(icsFold).join('\r\n') + '\r\n';
}

// 列印版：只有行程本身，所有天數一次印出。
export function printHtml(model) {
  const day = d => `<section><h2>${esc(d.heading)}${d.date ? '｜' + esc(dateLabel(d.date)) : ''}${d.title ? '｜' + esc(d.title) : ''}</h2>${d.description ? `<p>${esc(d.description)}</p>` : ''}${d.items?.length ? `<table>${d.items.map(i => `<tr><th>${i.start && i.end ? esc(i.start) + '–' + esc(i.end) : ''}</th><td>${esc(i.text)}${(i.places || []).length ? `<div class="p">📍 ${i.places.map(p => esc(p.title)).join('、')}</div>` : ''}</td></tr>`).join('')}</table>` : d.stops?.length ? `<p>${d.stops.map(p => esc(p.title)).join(' → ')}</p>` : ''}${(d.notes || []).length ? `<ul>${d.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</section>`;
  return `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>${esc(model.title)}</title><style>body{font:14px/1.7 -apple-system,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif;color:#222;margin:24px}h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;margin:18px 0 6px;padding-top:10px;border-top:1px solid #ccc}section{break-inside:avoid}table{border-collapse:collapse;width:100%}th{width:7.5em;text-align:left;vertical-align:top;padding:4px 8px 4px 0;font-weight:600;white-space:nowrap}td{padding:4px 0}.p{color:#555;font-size:13px}.sub,.foot{color:#555}ul{margin:4px 0 0;padding-left:18px;color:#555;font-size:13px}@page{margin:14mm}</style></head><body><h1>${esc(model.title)}</h1>${model.subtitle ? `<p class="sub">${esc(model.subtitle)}</p>` : ''}${model.days.map(day).join('')}<p class="foot">${model.url ? esc(model.url) + '<br>' : ''}鷹家遠行所 www.eaglish.store/trip/</p></body></html>`;
}

// ───────── DOM ─────────
async function copyText(text, status) {
  try { await navigator.clipboard.writeText(text); status.textContent = '已複製，可以直接貼到 LINE、備忘錄或 Google 文件。'; return true; }
  catch {
    status.innerHTML = '<label>按住全選後複製<textarea readonly rows="8"></textarea></label>';
    const area = status.querySelector('textarea'); area.value = text; area.focus(); area.select(); return false;
  }
}
function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], {type}));
  const a = Object.assign(document.createElement('a'), {href: url, download: name});
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function printModel(model) {
  const frame = Object.assign(document.createElement('iframe'), {title: '列印行程'});
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  frame.srcdoc = printHtml(model);
  frame.addEventListener('load', () => { frame.contentWindow.focus(); frame.contentWindow.print(); setTimeout(() => frame.remove(), 60000); }, {once: true});
  document.body.append(frame);
}

// 圖示：線條 SVG，跟著文字顏色；只做裝飾，按鈕本身有文字。
const ICON = {
  copy: '<path d="M8 8h11v11H8z"/><path d="M5 15H4V4h11v1"/>',
  done: '<path d="m5 12 5 5 9-10"/>',
  share: '<path d="M12 3v12"/><path d="m7 8 5-5 5 5"/><path d="M5 13v7h14v-7"/>',
  calendar: '<path d="M4 6h16v14H4z"/><path d="M4 10h16M9 3v5M15 3v5"/>',
  print: '<path d="M7 9V3h10v6"/><path d="M5 9h14v8H5z"/><path d="M8 14h8v7H8z"/>',
  route: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7"/>'
};
export const icon = name => `<svg class="approved-plan-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">${ICON[name]}</svg>`;

// 這天的地圖路線：放在當天行程最後一行，跟著那一天走。
export function dayRouteLink(day, label = '在 Google 地圖開這天的路線') {
  const url = day && dayRouteUrl(day);
  if (!url) return '';
  return `<p class="approved-plan-route"><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon('route')}<span>${esc(label)}</span></a></p>`;
}

// 「全部天數」放在選天的那一排，跟第 1 天、第 2 天並排。
export const allDaysButton = on => `<button type="button" data-plan-all aria-pressed="${on}">全部天數</button>`;

// 預覽：貼到 LINE 之後看得到的前幾行（不含網址，網址在真正複製的文字裡）。
export function planPreview(model, lines = 8) {
  const all = planText(model).split('\n').filter(line => !/https?:\/\//.test(line) && !line.startsWith('鷹家遠行所'));
  return all.length > lines ? [...all.slice(0, lines - 1), '……'].join('\n') : all.join('\n');
}

// host：規劃器容器；after：匯出區插在這個元素後面；getModel()：目前的匯出模型（null＝目前沒有可匯出的行程）。
export function mountPlanExport(host, after, {getModel, fileName = 'trip'}) {
  if (!host || !after || host.querySelector('[data-plan-export]')) return null;
  const bar = document.createElement('section');
  bar.className = 'approved-plan-export'; bar.setAttribute('data-plan-export', ''); bar.setAttribute('aria-label', '帶走這份行程');
  bar.innerHTML = `<h3 class="approved-plan-export-title">帶走這份行程</h3><p class="approved-plan-export-lead">複製後貼到 LINE 或備忘錄，會是下面這樣，每個地點都附 Google 地圖。</p><div class="approved-plan-export-slip" data-export-preview aria-hidden="true"></div><div class="approved-plan-export-actions"><button type="button" class="approved-plan-export-primary" data-export="text">${icon('copy')}<span>複製整份行程</span></button><div class="approved-plan-export-more"><button type="button" data-export="share">${icon('share')}<span>傳給家人</span></button><button type="button" data-export="ics">${icon('calendar')}<span>加到行事曆</span></button><button type="button" data-export="print">${icon('print')}<span>列印或存 PDF</span></button></div></div><p class="approved-plan-export-status" data-export-status role="status" aria-live="polite"></p>`;
  after.after(bar);
  const status = bar.querySelector('[data-export-status]'), preview = bar.querySelector('[data-export-preview]'), ics = bar.querySelector('[data-export="ics"]'), primary = bar.querySelector('[data-export="text"]');
  let doneTimer = 0;
  const markDone = () => {
    primary.classList.add('is-done'); primary.innerHTML = `${icon('done')}<span>已複製</span>`;
    clearTimeout(doneTimer); doneTimer = setTimeout(() => { primary.classList.remove('is-done'); primary.innerHTML = `${icon('copy')}<span>複製整份行程</span>`; }, 2400);
  };
  const refresh = () => {
    const model = getModel();
    bar.hidden = !model?.days?.length;
    if (!model?.days?.length) return;
    preview.textContent = planPreview(model);
    ics.title = model.days.some(d => d.date) ? '' : '先選第一個遊玩日（出發日期），才能放進行事曆';
  };
  bar.addEventListener('click', async event => {
    const button = event.target.closest('button[data-export]'); if (!button) return;
    const model = getModel(); if (!model) return;
    const kind = button.dataset.export;
    if (kind === 'text' && await copyText(planText(model), status)) markDone();
    if (kind === 'share') {
      const text = planText(model);
      if (navigator.share) { try { await navigator.share({title: model.title, text}); status.textContent = ''; } catch (e) { if (e?.name !== 'AbortError') await copyText(text, status); } }
      else await copyText(text, status);
    }
    if (kind === 'ics') {
      const body = planIcs(model);
      if (!body) { status.textContent = '先選「第一個遊玩日」，行程才有日期，才能放進行事曆。'; return; }
      download(`${fileName}.ics`, body, 'text/calendar;charset=utf-8');
      status.textContent = '已下載行事曆檔，打開後選擇加入行事曆。時間以當地時間為準。';
    }
    if (kind === 'print') { printModel(model); status.textContent = ''; }
  });
  refresh();
  return {refresh};
}

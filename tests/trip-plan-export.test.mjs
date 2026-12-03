import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {planText, planIcs, dayRouteUrl, placeForExport, dateLabel, printHtml, planPreview, dayRouteLink, allDaysButton} from '../trip/approved-plan-export.mjs';

const place = (title, query) => placeForExport({title, links: [{label: 'Google 地圖', url: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query)}]}, '清邁');
const model = {
  title: '清邁親子行程', subtitle: '2 天・2026-12-19 出發', url: 'https://www.eaglish.store/trip/guides/chiang-mai-with-kids/?days=2#plan',
  days: [
    {heading: '第 1 天', date: '2026-12-19', title: 'A｜市集', description: '週末早上逛市集。',
      items: [{start: '08:30', end: '10:30', text: '逛 Jing Jai', places: [place('Jing Jai 真心市集', 'Jing Jai Market Chiang Mai')]},
        {start: '11:30', end: '14:00', text: '午餐', places: [place('One Nimman', 'One Nimman Chiang Mai')]}],
      stops: [], notes: ['某某：這天是公告休館日。']},
    {heading: '第 2 天', date: '2026-12-20', title: '彈性休息日', description: '休息。', items: [], stops: [], notes: []}
  ]
};

test('date labels carry the weekday', () => {
  assert.equal(dateLabel('2026-12-19'), '12/19（六）');
  assert.equal(dateLabel(''), '');
});

test('place map uses the reviewed Google Maps query, else name + city', () => {
  assert.equal(place('Jing Jai 真心市集', 'Jing Jai Market Chiang Mai').query, 'Jing Jai Market Chiang Mai');
  const fallback = placeForExport({title: '大象紙園', links: [{label: '官網', url: 'https://example.com'}]}, '清邁');
  assert.equal(fallback.query, '大象紙園 清邁');
  assert.match(fallback.mapUrl, /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/);
});

test('copied text lists every day, time, place map and the plan link', () => {
  const text = planText(model);
  for (const s of ['清邁親子行程', '第 1 天｜12/19（六）｜A｜市集', '08:30–10:30 逛 Jing Jai', '📍 Jing Jai 真心市集 https://www.google.com/maps/', '🗺 當天路線 https://www.google.com/maps/dir/', '・某某：這天是公告休館日。', '第 2 天｜12/20（日）｜彈性休息日', '行程連結：https://www.eaglish.store/trip/guides/chiang-mai-with-kids/?days=2#plan'])
    assert.ok(text.includes(s), s);
  assert.ok(!/<[a-z]/i.test(text), 'plain text, no markup');
});

test('day route joins places in order and needs two stops for directions', () => {
  const url = new URL(dayRouteUrl(model.days[0]));
  assert.equal(url.searchParams.get('origin'), 'Jing Jai Market Chiang Mai');
  assert.equal(url.searchParams.get('destination'), 'One Nimman Chiang Mai');
  assert.equal(dayRouteUrl(model.days[1]), '');
});

test('calendar file has a timed event per block and an all-day event otherwise', () => {
  const ics = planIcs(model, {stamp: '20261130T000000Z'});
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.endsWith('END:VCALENDAR\r\n'));
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 3);
  assert.ok(ics.includes('DTSTART:20261219T083000') && ics.includes('DTEND:20261219T103000'));
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20261220') && ics.includes('DTEND;VALUE=DATE:20261221'));
  for (const line of ics.split('\r\n')) assert.ok(new TextEncoder().encode(line).length <= 75, line);
  assert.equal(planIcs({...model, days: model.days.map(d => ({...d, date: ''}))}), '', 'no dates, no calendar');
});

test('print page escapes text and prints all days', () => {
  const html = printHtml({...model, title: '<b>x</b>'});
  assert.ok(html.includes('&lt;b&gt;x&lt;/b&gt;') && !html.includes('<b>x</b>'));
  assert.equal((html.match(/<section>/g) || []).length, 2);
});

test('city and country planners mount the shared export toolbar', () => {
  for (const file of ['trip/approved-city-planner.mjs', 'trip/approved-country-planner.mjs']) {
    const src = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
    assert.ok(src.includes("from './approved-plan-export.mjs'") && src.includes('mountPlanExport('), file);
    assert.ok(src.includes('history.replaceState'), `${file} remembers choices in the URL`);
  }
});

test('export toolbar comes after the timeline, not between the inputs and the days (Hiram 12/3)', () => {
  const city = readFileSync(new URL('../trip/approved-city-planner.mjs', import.meta.url), 'utf8');
  assert.ok(city.includes("mountPlanExport(host,host.querySelector('[data-plan-alternatives]'),"), 'city export sits after the alternatives');
  assert.ok(!city.includes("mountPlanExport(host,host.querySelector('[data-plan-summary]'),"));
  const country = readFileSync(new URL('../trip/approved-country-planner.mjs', import.meta.url), 'utf8');
  assert.ok(country.includes('mountPlanExport(host,result,'), 'country export sits after the plan result');
  const template = readFileSync(new URL('../scripts/trip-approved-city-planner.mjs', import.meta.url), 'utf8');
  const order = ['data-plan-summary', 'data-plan-days', 'data-plan-day>', 'data-plan-alternatives'].map(k => template.indexOf(k));
  assert.ok(order.every(i => i > 0) && order.every((v, i) => !i || v > order[i - 1]), 'summary → day tabs → timeline → alternatives');
});

test('preview shows the first lines people will paste, without links', () => {
  const preview = planPreview(model);
  assert.ok(preview.startsWith('清邁親子行程\n2 天・2026-12-19 出發'));
  assert.ok(preview.includes('逛 Jing Jai'));
  assert.ok(!/https?:\/\//.test(preview) && !preview.includes('鷹家遠行所'));
  assert.ok(preview.split('\n').length <= 8);
});

test('each day carries its own map route link; all-days lives with the day tabs', () => {
  const html = dayRouteLink(model.days[0], '在 Google 地圖開第 1 天的路線');
  assert.ok(html.includes('class="approved-plan-route"') && html.includes('maps/dir/') && html.includes('rel="noopener noreferrer"'));
  assert.ok(html.includes('aria-hidden="true"'), 'route icon is decorative');
  assert.equal(dayRouteLink({heading: '第 3 天', items: [], stops: []}), '');
  assert.ok(allDaysButton(true).includes('aria-pressed="true"') && allDaysButton(false).includes('data-plan-all'));
  for (const file of ['trip/approved-city-planner.mjs', 'trip/approved-country-planner.mjs']) {
    const src = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
    assert.ok(src.includes('allDaysButton(') && src.includes('dayRouteLink('), file);
  }
});

// GRACE-1130-TRIP-UI-COPY（Alma 第 5、8、11 項的功能條件）：手機瀏覽器一條路線最多 5 站；.ics 定時項目照當地時區換成 UTC。
import {dayRouteSegments, localToUtcStamp, timeZoneFor} from '../trip/approved-plan-export.mjs';
test('routes longer than five stops split into labelled segments that share their joining stop', () => {
  const stop = n => ({title: `站${n}`, query: `站${n}`});
  const day = {items: [{start: '09:00', end: '18:00', text: 'x', places: [1, 2, 3, 4, 5, 6].map(stop)}], stops: []};
  const segs = dayRouteSegments(day);
  assert.deepEqual(segs.map(s => [s.from, s.to]), [[1, 5], [5, 6]]);
  for (const seg of segs) assert.ok((new URL(seg.url).searchParams.get('waypoints') || '').split('|').filter(Boolean).length <= 3);
  const html = dayRouteLink(day);
  assert.match(html, /（第 1–5 站）/); assert.match(html, /（第 5–6 站）/);
  assert.match(planText({title: 't', subtitle: '', days: [{heading: '第 1 天', ...day}]}), /當天路線（第 5–6 站）/);
});
test('timed calendar events are written in UTC from the destination time zone; all-day items keep their date', () => {
  assert.equal(timeZoneFor('chiang-mai'), 'Asia/Bangkok');
  assert.equal(localToUtcStamp('2026-12-19', '08:30', 'Asia/Bangkok'), '20261219T013000Z');
  assert.equal(localToUtcStamp('2026-07-01', '10:00', 'Europe/Oslo'), '20260701T080000Z');
  const ics = planIcs({title: '清邁', timeZone: 'Asia/Bangkok', days: [
    {heading: '第 1 天', date: '2026-12-19', items: [{start: '08:30', end: '10:30', text: 'Jing Jai', places: []}]},
    {heading: '第 2 天', date: '2026-12-20', items: [], stops: []}]}, {stamp: '20261201T000000Z'});
  assert.match(ics, /DTSTART:20261219T013000Z/);
  assert.match(ics, /DTEND:20261219T033000Z/);
  assert.match(ics, /DTSTART;VALUE=DATE:20261220/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderCalendarHtml, groupProducts} from '../scripts/render-calendar-ssr.mjs';

// Leo SEO P0（Hiram 2026-12-02 07:04 同意）：404 不指回首頁、/calendar/ 開團清單在伺服器端先輸出。
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('404 page is its own noindex page: no canonical to home and no auto refresh', () => {
  const html = read('404.html');
  assert.doesNotMatch(html, /rel="canonical"/);
  assert.doesNotMatch(html, /http-equiv="refresh"/i);
  assert.doesNotMatch(html, /location\.href\s*=|setInterval\(|countdown/);
  assert.match(html, /<meta name="robots" content="noindex,follow">/);
  for (const href of ['/', '/blog/', '/trip/']) assert.match(html, new RegExp(`<a href="${href}" class="button`));
  assert.match(html, /page_not_found/);
});

test('deploy workflow renders the calendar lists into HTML, never blocking the deploy', () => {
  const yml = read('.github/workflows/deploy-cloudflare.yml');
  const ssr = yml.indexOf('node scripts/render-calendar-ssr.mjs /tmp/dist/calendar/index.html');
  assert.ok(ssr > yml.indexOf('git archive HEAD') && ssr < yml.indexOf('pages deploy'), 'SSR runs after building dist, before deploy');
  assert.match(yml, /schedule:\s*\n\s*- cron: '7 16 \* \* \*'/);
  assert.match(read('scripts/render-calendar-ssr.mjs'), /calendar SSR skipped/);
});

const day = 86400000;
const now = Date.parse('2026-12-02T09:00:00+08:00');
const product = (brand, status, start, end, extra = {}) => ({
  key: brand, brand, kind: '', status: {key: status, long: false, soldOut: false, ...extra.status},
  start, end, images: [], url: 'https://example.com/buy', article: extra.article || null, blogUrl: '',
});
const products = [
  product('快截止', 'open', '2026-11-25', '2026-12-03'),
  product('開團中', 'open', '2026-11-28', '2026-12-20', {article: {article: '/blog/kamee/'}}),
  product('下一檔', 'upcoming', '2026-12-10', '2026-12-17'),
  product('常駐', 'open', '', '', {status: {long: true}}),
];

test('calendar SSR fills every list, counts and summary in the committed page', () => {
  const groups = groupProducts(products, now);
  assert.deepEqual(Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.map(p => p.brand)])),
    {closing: ['快截止'], open: ['開團中'], upcoming: ['下一檔'], evergreen: ['常駐']});
  const html = renderCalendarHtml(read('calendar/index.html'), products, now);
  for (const [group, brand] of [['closing', '快截止'], ['open', '開團中'], ['upcoming', '下一檔'], ['evergreen', '常駐']]) {
    const list = html.split(`data-group="${group}">`)[1].split('</article></div>')[0];
    assert.match(list, new RegExp(`<h3>${brand}</h3>`), group);
  }
  assert.match(html, /<a class="cal-link" href="\/blog\/kamee\/">看選物誌<\/a>/);
  assert.match(html, /<h2 id="closing-title">即將截止<span class="count">1 檔<\/span><\/h2>/);
  const summary = html.match(/id="calendar-summary" aria-live="polite">([^<]*)</)[1];
  assert.match(summary, /^限時開團 2 檔（3 天內截止 1 檔）・即將開團 1 檔。這份清單在 12\/02 09:00 整理，打開頁面會再更新。$/, summary);
  assert.doesNotMatch(html, /id="calendar-lists" aria-busy="true"/);
  assert.match(html, /<script defer src="\/calendar\/calendar\.js/, 'live JS still loads and re-renders');
});

test('empty groups get the same empty-state text as the live page', () => {
  const html = renderCalendarHtml(read('calendar/index.html'), products.slice(1, 2), now);
  assert.match(html, /<div class="calendar-items" data-group="closing"><\/div><p class="calendar-empty">目前沒有 3 天內截止的團。<\/p>/);
});

// Elio 驗 #130 正式站（2026-12-11）：只寫在 product-content contentUrl 的選物誌（smartgames），SSR 也要有「看選物誌」。
test('calendar SSR links the journal from contentUrl like the live page does', () => {
  const items = [product('只有 contentUrl', 'open', '2026-11-28', '2026-12-20', {article: {article: null, contentUrl: '/blog/smart-games/'}})];
  const html = renderCalendarHtml(read('calendar/index.html'), items, now);
  assert.match(html, /<a class="cal-link" href="\/blog\/smart-games\/">看選物誌<\/a>/);
});

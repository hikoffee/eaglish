import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('the /trip/ list card offers reorder, copy, map route and share actions', () => {
  const html = read('trip/index.html');
  const card = html.match(/<article class="plan-card plan-list"[\s\S]*?<\/article>/)[0];
  for (const s of ['data-trip-list-actions', 'data-list-action="copy"', 'data-list-action="route"', 'data-list-action="share"', 'data-list-action="save" hidden', 'data-trip-list-shared hidden', 'data-trip-list-status'])
    assert.ok(card.includes(s), s);
  const tag = html.match(/<script type="application\/json" id="trip-list-places"[^>]*>/)[0];
  assert.match(tag, /data-maps-search="https:\/\/www\.google\.com\/maps\/search\/\?api=1&amp;query="/);
  assert.match(tag, /data-maps-dir="https:\/\/www\.google\.com\/maps\/dir\/\?api=1"/);
  const data = JSON.parse(html.match(/id="trip-list-places"[^>]*>([\s\S]*?)<\/script>/)[1]);
  const entries = Object.values(data);
  assert.equal(entries.length, 53);
  for (const [name, href, query, category, county] of entries) {
    assert.ok(name && href && query, name);
    assert.ok(['景點', '餐廳', '住宿'].includes(category), name);
    assert.match(county, /[市縣]$/, name);
  }
});

test('the list script stays local: no network, no hard-coded external URL, shared lists need an explicit save', () => {
  const js = read('trip/trip-home.js');
  assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|import\(|https?:\/\//);
  assert.ok(js.includes("get('list')"), 'reads a shared ?list= link');
  assert.ok(js.includes("kind === 'save' && shared"), 'a shared list is stored only after 存成我的清單');
  assert.ok(js.includes('data-move') || js.includes('dataset.move'), 'items can be reordered');
});

test('the list card has one primary action and labelled icon controls', () => {
  const html = read('trip/index.html');
  const card = html.match(/<article class="plan-card plan-list"[\s\S]*?<\/article>/)[0];
  assert.equal((card.match(/class="is-primary"/g) || []).length, 1, 'only 存成我的清單 is marked primary in markup; the route link is promoted by script on your own list');
  for (const svg of card.match(/<svg[^>]*>/g) || []) assert.ok(svg.includes('aria-hidden="true"'), 'icons are decorative');
  assert.ok(!/↑|↓/.test(card), 'no text arrows');
  const js = read('trip/trip-home.js');
  assert.ok(js.includes("classList.toggle('is-primary', !shared)"), 'route is the primary action on your own list');
  assert.ok(js.includes("setAttribute('aria-label', label)") && js.includes('plan-stop-number'), 'icon buttons carry labels; stops are numbered');
  const css = read('trip/trip-home.css');
  assert.doesNotMatch(css.replace(/:root\{[\s\S]*?\}/, '').replace(/\/\*[\s\S]*?\*\//g, ''), /#[0-9a-f]{3,6}\b/i, 'colours come from :root tokens');
});

test('the copied list text uses the same route segments as the buttons (no leftover routeUrl)', () => {
  const js = read('trip/trip-home.js');
  assert.doesNotMatch(js, /\brouteUrl\b/);
  assert.match(js, /Google 地圖路線（第 \$\{seg\.from\}–\$\{seg\.to\} 站）/);
  assert.doesNotMatch(js, /前 10 站/);
});

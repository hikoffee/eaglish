import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {factKind, factRows} from '../scripts/trip-fact-icons.mjs';
import {renderApprovedFactsStory} from '../scripts/trip-city-approved-adapter.mjs';
import {singaporePracticalCss} from '../scripts/trip-singapore-practical-style.mjs';

const esc = v => String(v).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

test('fact kind follows the label first, so swapped keys still get the right icon', () => {
  assert.equal(factKind('建議停留', 'arrival'), 'duration');
  assert.equal(factKind('交通', 'duration'), 'arrival');
  assert.equal(factKind('雨天或特殊條件', 'conditions'), 'rain');
  assert.equal(factKind('位置'), 'location');
  assert.equal(factKind('星空花園'), '');
});

test('practical facts: decorative line icons, label text kept, no emoji (Hiram 12/3 J)', () => {
  const place = {facts: Object.fromEntries([['what', '是什麼'], ['play', '怎麼玩'], ['arrival', '交通'], ['duration', '建議停留'], ['availability', '營業／場次'], ['conditions', '雨天與天候']].map(([k, label]) => [k, {label, value: '內容'}])), extraFacts: [{label: '位置', value: '地圖'}, {label: '星空花園', value: '說明'}]};
  const html = renderApprovedFactsStory(place);
  assert.equal((html.match(/<svg class="bkk-fact-icon"/g) || []).length, 7);
  assert.ok([...html.matchAll(/<svg[^>]*>/g)].every(m => /aria-hidden="true"/.test(m[0]) && /focusable="false"/.test(m[0]) && /stroke="currentColor"/.test(m[0])));
  assert.match(html, /<span class="bkk-fact-icon" aria-hidden="true"><\/span><span class="bkk-fact-label">星空花園<\/span>/, 'rows without an icon keep the same indent');
  const labels = [...html.matchAll(/<dt>(.*?)<\/dt>/g)].map(m => m[1].replace(/<[^>]+>/g, ''));
  assert.deepEqual(labels, ['是什麼', '怎麼玩', '交通', '建議停留', '營業／場次', '雨天與天候', '位置', '星空花園']);
  assert.ok(!/\p{Extended_Pictographic}/u.test(html));
});

test('long labels split at 或／與 so a wrap falls on a word boundary', () => {
  const html = factRows([{label: '雨天或特殊條件', value: 'x'}], {esc, inline: esc});
  assert.match(html, /<span class="bkk-fact-chunk">雨天或<\/span><span class="bkk-fact-chunk">特殊條件<\/span>/);
});

test('phones keep the two-column facts table', () => {
  const mobile = singaporePracticalCss.match(/@media\(max-width:700px\)\{(.*)\}/)[1];
  assert.match(mobile, /\.bkk-facts>div\{grid-template-columns:6\.4em minmax\(0,1fr\)\}/);
  assert.doesNotMatch(mobile, /grid-template-columns:minmax\(0,1fr\)[;}]/);
  assert.doesNotMatch(readFileSync(new URL('../trip/bangkok.css', import.meta.url), 'utf8'), /\.bkk-facts>div\{grid-template-columns:1fr;/);
});

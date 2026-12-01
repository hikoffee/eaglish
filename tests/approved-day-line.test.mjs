import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderDayLine, dayLineSegments, dayLineKind, formatDuration} from '../trip/approved-day-line.mjs';
import {renderApprovedPlanDay} from '../trip/approved-city-planner.mjs';

const thai = JSON.parse(readFileSync(new URL('../trip/data/thailand-approved-travel-v1.json', import.meta.url)));
const cm = thai.cities.find(c => c.id === 'chiang-mai');
const places = new Map(cm.places.map(p => [p.id, p]));
const day1 = cm.planner.routes.find(r => r.id === 'chiang-mai-2d-leisure').days[0];

test('day line follows the blocks of any city day, proportional segments with no overlap', () => {
  const segs = dayLineSegments(day1, places);
  assert.equal(segs.length, day1.blocks.length);
  assert.deepEqual(segs.map(s => s.kind), ['market', 'transit', 'meal', 'rest', 'market']);
  for (let i = 1; i < segs.length; i++) assert.equal(segs[i].from, segs[i - 1].to);
});

test('gaps between blocks become a dashed free-time segment', () => {
  const segs = dayLineSegments({blocks: [
    {start: '10:00', end: '12:00', description: 'Polaria室內海豹與水族展', placeIds: ['a']},
    {start: '14:00', end: '15:00', description: '午餐與移動', placeIds: []},
  ]});
  assert.deepEqual(segs.map(s => s.kind), ['activity', 'gap', 'meal']);
});

test('kinds: Malaysia block kinds and Chinese wording map to the same five icons', () => {
  assert.equal(dayLineKind({kind: 'transfer', description: '', placeIds: []}), 'transit');
  assert.equal(dayLineKind({kind: 'meal_rest_transfer', description: '', placeIds: []}), 'meal');
  assert.equal(dayLineKind({description: '回住宿休息，或留在市中心用餐。', placeIds: []}), 'rest');
  assert.equal(dayLineKind({description: '從宮之澤搭地鐵、步行回大通與狸小路，預留一小時。', placeIds: []}), 'transit');
  assert.equal(dayLineKind({description: '午餐與休息；找店及候位包含在預留時間內。', placeIds: []}), 'meal');
});

test('durations read like people talk', () => {
  assert.equal(formatDuration(45), '45 分');
  assert.equal(formatDuration(120), '2 小時');
  assert.equal(formatDuration(150), '2.5 小時');
  assert.equal(formatDuration(75), '1 小時 15 分');
});

test('rendered once per day, hidden from screen readers (the list below is the accessible version)', () => {
  const html = renderDayLine(day1, places);
  assert.match(html, /^<figure class="approved-day-line" aria-hidden="true">/);
  assert.match(html, /approved-day-line-wide/);
  assert.match(html, /approved-day-line-tall/);
  assert.doesNotMatch(html, /https?:\/\/(?!www\.w3\.org)/);
  assert.equal(renderDayLine({blocks: []}), '');
  assert.equal(renderDayLine({stops: ['x']}), '');
  const day = renderApprovedPlanDay(cm, day1, {blocked: [], unknown: [], reminders: []});
  assert.equal(day.match(/class="approved-day-line"/g).length, 1);
  assert.ok(day.indexOf('approved-day-line') < day.indexOf('approved-plan-timeline'));
});

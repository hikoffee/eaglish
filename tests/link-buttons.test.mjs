import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadRegistries, validateRegistries, parseSheetDate, taipeiToday, openRound, nextOpens, buttonFor} from '../scripts/link-buttons.mjs';

// Hiram 2026-12-11 10:51（決定 A／C）、10:56（一個按鈕位置、兩種狀態自動切換）；Elio 交件 Kingdom PR #1 #7607043290、#7607093134。
const catalogKeys = (() => {
  const src = readFileSync(new URL('../product-content.js', import.meta.url), 'utf8');
  return new Set([...src.matchAll(/^\s{4}([A-Za-z0-9]+):\{id:/gm)].map(m => m[1]));
})();

test('團購總表和鷹家愛用總表通過檢查', () => {
  assert.deepEqual(validateRegistries(loadRegistries(), {catalogKeys}), []);
});

test('Sheet 日期：YYYY-MM-DD 和序號都能讀', () => {
  assert.equal(parseSheetDate('2026-12-11'), '2026-12-11');
  assert.equal(parseSheetDate('2027/4/12'), '2027-04-12');
  assert.equal(parseSheetDate(46366), '2026-12-10');
  assert.equal(parseSheetDate('46366'), '2026-12-10');
  assert.throws(() => parseSheetDate('2026-02-30'));
  assert.throws(() => parseSheetDate('下週'));
});

test('台北今天：UTC 16:00 之後就是台北的隔天', () => {
  assert.equal(taipeiToday(new Date('2026-12-11T15:59:00Z')), '2026-12-11');
  assert.equal(taipeiToday(new Date('2026-12-11T16:00:00Z')), '2026-12-12');
});

test('KidsRead：截止當天仍開團，隔天自動結束，下一檔 2027-04-12', () => {
  const {groupbuy} = loadRegistries();
  const kr = groupbuy.items.kidsread;
  assert.deepEqual(openRound(kr, '2026-12-11'), {opens: '2026-11-30', closes: '2026-12-11'});
  assert.equal(openRound(kr, '2026-12-12'), null);
  assert.equal(nextOpens(kr, '2026-12-12'), '2027-04-12');
});

test('一個按鈕位置：有開團中的相關團購 → 正在開團，列出全部；沒有 → 鷹家愛用（最多 3 項）；都沒有 → 不放', () => {
  const reg = loadRegistries();
  const open = buttonFor(['english', 'english-books'], {...reg, today: '2026-12-11'});
  assert.equal(open.kind, 'groupbuy');
  assert.equal(open.label, '正在開團');
  assert.deepEqual(open.items.map(i => i.href), ['/blog/kidsread/#offer']);

  const fav = buttonFor(['english', 'english-books'], {...reg, today: '2026-12-12'});
  assert.equal(fav.kind, 'favorites');
  assert.equal(fav.label, '鷹家愛用');
  assert.ok(fav.items.length >= 1 && fav.items.length <= 3);
  assert.ok(fav.items.every(i => /sponsored/.test(i.rel) && /nofollow/.test(i.rel)));
  assert.deepEqual(fav.upcoming, [{label: 'KidsRead 點讀筆', opens: '2027-04-12'}]);

  assert.equal(buttonFor(['learning-magazine'], {...reg, today: '2026-12-12'}), null, '康軒沒開團、也沒有相關鷹家愛用 → 不放按鈕');
  assert.equal(buttonFor([], {...reg, today: '2026-12-11'}), null);
});

test('同時有好幾個相關團購開團時全部列出，不互相取代', () => {
  const reg = loadRegistries();
  const groupbuy = structuredClone(reg.groupbuy);
  groupbuy.items.knsh.topics = ['english'];
  groupbuy.items.knsh.rounds = [{opens: '2026-12-01', closes: '2026-12-31'}];
  const b = buttonFor(['english'], {...reg, groupbuy, today: '2026-12-11'});
  assert.deepEqual(b.items.map(i => i.id).sort(), ['kidsread', 'knsh']);
});

test('檢查會擋下：團購放網址、價格、實測字樣、缺 sponsored、不存在的主題或文章', () => {
  const reg = loadRegistries();
  const bad = structuredClone(reg);
  bad.groupbuy.items.kidsread.url = 'https://gbf.tw/ucds6';
  bad.groupbuy.items.kidsread.text = '實測好用，現在 NT$1,990';
  bad.groupbuy.items.kidsread.article = '/blog/no-such-article/';
  bad.favorites.items['momo-english-picture-books'].rel = 'noopener';
  bad.favorites.items['momo-english-picture-books'].topics = ['no-such-topic'];
  bad.favorites.disclosure = '本文含聯盟行銷連結';
  const errors = validateRegistries(bad, {catalogKeys}).join('\n');
  for (const want of ['不放購買網址', '實測', '價格', '找不到站內文章', 'sponsored nofollow', '主題 no-such-topic', '聯盟行銷']) {
    assert.match(errors, new RegExp(want), want);
  }
});

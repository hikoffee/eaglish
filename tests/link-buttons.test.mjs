import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadRegistries, validateRegistries, parseSheetDate, taipeiToday, openRound, nextOpens, buttonFor, resolveLabel} from '../scripts/link-buttons.mjs';

// Hiram 2026-12-11 10:51（決定 A／C）、10:56（一個按鈕位置、兩種狀態自動切換）、10:59（按鈕字照設定，不寫死）；
// Elio 交件 Kingdom PR #1 #7607043290、#7607093134、#7607132828，審稿 PR #2 #7607246719。
const catalogKeys = (() => {
  const src = readFileSync(new URL('../product-content.js', import.meta.url), 'utf8');
  return new Set([...src.matchAll(/^\s{4}([A-Za-z0-9]+):\{id:/gm)].map(m => m[1]));
})();
const english = {slug: 'kids-books', category: 'journal', topics: ['english', 'english-books']};

test('團購總表、常用商品連結總表和按鈕字設定通過檢查', () => {
  assert.deepEqual(validateRegistries(loadRegistries(), {catalogKeys}), []);
});

test('Sheet 日期：YYYY-MM-DD 和序號都能讀', () => {
  assert.equal(parseSheetDate('2026-12-11'), '2026-12-11');
  assert.equal(parseSheetDate('2027/4/12'), '2027-04-12');
  assert.equal(parseSheetDate(46366), '2026-12-10');
  assert.equal(parseSheetDate('46366'), '2026-12-10');
  assert.throws(() => parseSheetDate('2026-02-30'));
  assert.throws(() => parseSheetDate('46366.5'));
  assert.throws(() => parseSheetDate('下週'));
});

test('台北今天：UTC 16:00 之後就是台北的隔天', () => {
  assert.equal(taipeiToday(new Date('2026-12-11T15:59:00Z')), '2026-12-11');
  assert.equal(taipeiToday(new Date('2026-12-11T16:00:00Z')), '2026-12-12');
});

test('KidsRead：截止當天仍開團，隔天自動結束，下一檔 2027-04-12', () => {
  const kr = loadRegistries().groupbuy.items.kidsread;
  assert.deepEqual(openRound(kr, '2026-12-11'), {opens: '2026-11-30', closes: '2026-12-11'});
  assert.equal(openRound(kr, '2026-12-12'), null);
  assert.equal(nextOpens(kr, '2026-12-12'), '2027-04-12');
});

test('按鈕字：文章覆寫 > 分類預設 > 全站預設「在哪裡買」', () => {
  const reg = loadRegistries();
  const labels = {...reg.labels, articles: {'lapo': '我們這次帶的'}};
  assert.equal(resolveLabel({slug: 'x', category: 'journal'}, {labels}), '在哪裡買');
  assert.equal(resolveLabel({slug: 'x', category: 'travel'}, {labels}), '這趟怎麼訂');
  assert.equal(resolveLabel({slug: 'x', category: 'brand-new-category'}, {labels}), '在哪裡買', '沒有設定的分類用全站預設');
  assert.equal(resolveLabel({slug: 'lapo', category: 'travel'}, {labels}), '我們這次帶的', '設定檔的文章覆寫優先於分類');
  assert.equal(resolveLabel({slug: 'y', category: 'travel'}, {labels, articleOverrides: {y: '門票與住宿'}}), '門票與住宿', 'content-articles 的覆寫優先於分類');
  assert.equal(resolveLabel({slug: 'y', category: 'travel', buttonLabel: '照著玩一遍'}, {labels, articleOverrides: {y: '門票與住宿'}}), '照著玩一遍', '頁面直接帶的覆寫最優先');
});

test('一個按鈕位置：有開團中的相關團購 → 正在開團，列出全部；沒有 → 照設定的字（最多 3 項）；都沒有 → 不放', () => {
  const reg = loadRegistries();
  assert.equal(buttonFor(english, {...reg, today: '2026-12-11'}).kind, 'buy-links', 'Sheet 沒確認 → 不出現正在開團');
  const open = buttonFor(english, {...reg, today: '2026-12-11', confirmOpen: () => true});
  assert.equal(open.kind, 'groupbuy');
  assert.equal(open.label, '正在開團');
  assert.equal(open.title, '正在開團');
  assert.deepEqual(open.items.map(i => i.href), ['/blog/kidsread/#offer']);

  const links = buttonFor(english, {...reg, today: '2026-12-12'});
  assert.equal(links.kind, 'buy-links');
  assert.equal(links.label, '在哪裡買');
  assert.equal(links.title, links.label, '彈窗標題跟著按鈕字，不另外寫死');
  assert.ok(links.items.length >= 1 && links.items.length <= 3);
  assert.ok(links.items.every(i => /sponsored/.test(i.rel) && /nofollow/.test(i.rel)));
  assert.deepEqual(links.upcoming, [{label: 'KidsRead 點讀筆', opens: '2027-04-12'}]);
  assert.equal(buttonFor({...english, category: 'travel'}, {...reg, today: '2026-12-12'}).label, '這趟怎麼訂');

  assert.equal(buttonFor({slug: 'knsh', category: 'journal', topics: ['learning-magazine']}, {...reg, today: '2026-12-12'}), null, '康軒沒開團、也沒有相關商品連結 → 不放按鈕');
  assert.equal(buttonFor({slug: 'x', category: 'journal', topics: []}, {...reg, today: '2026-12-11'}), null);
});

test('同時有好幾個相關團購開團時全部列出，不互相取代', () => {
  const reg = loadRegistries();
  const groupbuy = structuredClone(reg.groupbuy);
  groupbuy.items.knsh.topics = ['english'];
  groupbuy.items.knsh.rounds = [{opens: '2026-12-01', closes: '2026-12-31'}];
  const b = buttonFor({...english, topics: ['english']}, {...reg, groupbuy, today: '2026-12-11', confirmOpen: () => true});
  assert.deepEqual(b.items.map(i => i.id).sort(), ['kidsread', 'knsh']);
});

test('檢查會擋下：團購放網址、價格、實測字樣、缺 sponsored、不存在的主題或文章、空的或違規的按鈕字', () => {
  const reg = loadRegistries();
  const bad = structuredClone(reg);
  bad.groupbuy.items.kidsread.url = 'https://example.com/x';
  bad.groupbuy.items.kidsread.text = '實測好用，現在 NT$1,990';
  bad.groupbuy.items.kidsread.article = '/blog/no-such-article/';
  bad.buyLinks.items['momo-english-picture-books'].rel = 'noopener';
  bad.buyLinks.items['momo-english-picture-books'].topics = ['no-such-topic'];
  bad.buyLinks.disclosure = '本文含聯盟行銷連結';
  bad.labels.default = '';
  bad.labels.categories = {journal: '實拍好物'};
  bad.articleOverrides = {'kids-books': ' '};
  const errors = validateRegistries(bad, {catalogKeys}).join('\n');
  for (const want of ['不放購買網址', '實測', '價格', '找不到站內文章', 'sponsored nofollow', '主題 no-such-topic', 'buyLinks.disclosure', 'labels.default: 不能是空的', '缺 travel 的預設', 'labels.categories.journal', 'content-articles.kids-books.buttonLabel']) {
    assert.match(errors, new RegExp(want.replace(/[.]/g, '\\.')), want);
  }
});

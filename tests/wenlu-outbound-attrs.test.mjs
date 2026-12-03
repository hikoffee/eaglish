// 問路九篇：每顆 App Store／Google Play 下載鈕都要帶 site-runtime.js 讀的 data-outbound-* 屬性，
// 點擊才會進 outbound_groupbuy_click。這只核對網站點擊，不是商店安裝歸因；不檢查也不加 Apple campaign token。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// slug → utm_campaign（= data-outbound-campaign-key）與按鈕位置（= utm_content）
const ARTICLES = {
  'wenlu': {campaign: 'wenlu-intro', positions: ['hero', 'mid', 'footer']},
  'wenlu-price': {campaign: 'wenlu-pricing', positions: ['hero', 'mid', 'footer']},
  'kids-learning-apps': {campaign: 'kids-learning-apps', positions: ['hero', 'table', 'zhuyin', 'footer']},
  'zhuyin-apps': {campaign: 'zhuyin-apps', positions: ['hero', 'table', 'mid', 'footer']},
  'when-to-learn-zhuyin': {campaign: 'zhuyin-when', positions: ['mid', 'footer']},
  'zhuyin-game-vs-flashcards': {campaign: 'zhuyin-game', positions: ['mid', 'footer']},
  'kids-typing': {campaign: 'kids-typing', positions: ['footer']},
  'kids-english-apps': {campaign: 'kids-english-apps', positions: ['footer']},
  'grade1-prep': {campaign: 'grade1-prep', positions: ['zhuyin', 'footer']},
};

const PLATFORM = {
  'apps.apple.com': {productId: 'wenlu-ios', retailer: 'App Store'},
  'play.google.com': {productId: 'wenlu-android', retailer: 'Google Play'},
};

const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

// 只抓帶 UTM 的問路下載鈕；資料來源和他牌 App 的純連結不算按鈕。
const storeButtons = (html) => [...html.matchAll(/<a\s[^>]*href="(https:\/\/(?:apps\.apple\.com|play\.google\.com)\/[^"]*)"[^>]*>/g)]
  .map(([tag, href]) => ({tag, url: new URL(href.replaceAll('&amp;', '&'))}))
  .filter(({url}) => url.searchParams.has('utm_content'))
  .filter(({url}) => url.searchParams.get('id') === 'wenlu.store' || /\/id6827108724$/.test(url.pathname));

let total = 0;
for (const [slug, {campaign, positions}] of Object.entries(ARTICLES)) {
  const html = readFileSync(new URL(`../blog/${slug}/index.html`, import.meta.url), 'utf8');
  const buttons = storeButtons(html);
  total += buttons.length;

  test(`${slug}: every 問路 store button carries the structured outbound attributes`, () => {
    assert.ok(buttons.length > 0, 'has store buttons');
    for (const {tag, url} of buttons) {
      const platform = PLATFORM[url.hostname];
      const where = `${url.hostname} ${url.searchParams.get('utm_content')}`;
      assert.equal(attr(tag, 'data-outbound-product-id'), platform.productId, where);
      assert.equal(attr(tag, 'data-outbound-product-name'), '問路', where);
      assert.equal(attr(tag, 'data-outbound-group-type'), 'app', where);
      assert.equal(attr(tag, 'data-outbound-source-surface'), 'journal_article', where);
      assert.equal(attr(tag, 'data-outbound-article-slug'), slug, where);
      assert.equal(attr(tag, 'data-outbound-campaign-key'), campaign, where);
      assert.equal(attr(tag, 'data-outbound-retailer'), platform.retailer, where);
      assert.equal(url.searchParams.get('utm_campaign'), campaign, where);
    }
  });

  test(`${slug}: each position has exactly one App Store and one Google Play button`, () => {
    const seen = buttons.map(({url}) => url.searchParams.get('utm_content'));
    assert.deepEqual([...new Set(seen)].sort(), [...positions].sort());
    for (const position of positions) {
      const hosts = buttons.filter(({url}) => url.searchParams.get('utm_content') === position).map(({url}) => url.hostname).sort();
      assert.deepEqual(hosts, ['apps.apple.com', 'play.google.com'], position);
    }
  });
}

test('wenlu series: 22 position pairs, 44 store buttons in total', () => {
  const pairs = Object.values(ARTICLES).reduce((n, {positions}) => n + positions.length, 0);
  assert.equal(pairs, 22);
  assert.equal(total, 44);
});

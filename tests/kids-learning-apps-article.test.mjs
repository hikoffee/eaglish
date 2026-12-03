// 問路系列（Elio brief WENLU-9，Hiram 12/1 核准）：開頭揭露、兩店並列下載鈕與 UTM、禁寫事項。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html = readFileSync(new URL('../blog/kids-learning-apps/index.html', import.meta.url), 'utf8');
const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
const CAMPAIGN = 'kids-learning-apps';
const POSITIONS = ["hero","table","zhuyin","footer"];

test('kids-learning-apps: the opening discloses that 問路 is made by our Zenk Studio', () => {
  const opening = html.match(/<section class="opening"[\s\S]*?<\/section>/)[0];
  assert.match(opening, /《問路》由我們的 Zenk Studio 製作/);
});

test('kids-learning-apps: every store button pairs App Store and Google Play with the same UTM set', () => {
  const links = [...html.matchAll(/href="(https:\/\/(?:apps\.apple\.com|play\.google\.com)[^"]*)"/g)].map((m) => m[1].replaceAll('&amp;', '&'));
  const tagged = links.filter((href) => href.includes('utm_'));
  for (const href of tagged) {
    const u = new URL(href);
    assert.equal(u.searchParams.get('utm_source'), 'eaglish', href);
    assert.equal(u.searchParams.get('utm_medium'), 'blog', href);
    assert.equal(u.searchParams.get('utm_campaign'), CAMPAIGN, href);
    if (u.hostname === 'play.google.com') assert.equal(u.searchParams.get('id'), 'wenlu.store');
    else assert.match(u.pathname, /\/id6827108724$/);
  }
  const positions = [...new Set(tagged.map((href) => new URL(href).searchParams.get('utm_content')))].sort();
  assert.deepEqual(positions, [...POSITIONS].sort());
  for (const position of POSITIONS) {
    const hosts = tagged.filter((href) => new URL(href).searchParams.get('utm_content') === position).map((href) => new URL(href).hostname).sort();
    assert.deepEqual([...new Set(hosts)], ['apps.apple.com', 'play.google.com'], position);
  }
  for (const tag of html.match(/<a class="store-btn"[^>]*>/g) || []) assert.match(tag, /rel="noopener"/);
});

test('kids-learning-apps: no prices, web version, AI wording or internal numbers', () => {
  assert.doesNotMatch(text, /NT\$|新台幣|\d+\s*元|790|1,?290|1,?490/);
  assert.doesNotMatch(html, /pages\.dev|網頁版|瀏覽器免費玩|全部免費|保證學會|最好玩|溫馨國語文|Mirrorfish/);
  assert.doesNotMatch(text, /\bAI\b|人工智慧/);
  assert.ok((text.match(/符合 108 課綱/g) || []).length <= 1, 'only one 符合 108 課綱 sentence');
});

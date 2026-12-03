// 問路系列 zhuyin-game-vs-flashcards：鎖住揭露原句、兩店並列下載鈕的 UTM，以及 WENLU brief 的禁寫字（Elio 審稿 2026-12-03）。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html = readFileSync(new URL('../blog/zhuyin-game-vs-flashcards/index.html', import.meta.url), 'utf8');
const body = html.slice(html.indexOf('<main'), html.indexOf('<!-- related-reading:start -->'));
const text = body.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, '');

test('zhuyin-game-vs-flashcards discloses that 問路 is made by our Zenk Studio', () => {
  assert.ok(text.includes('《問路》由我們的 Zenk Studio 製作'));
});

test('zhuyin-game-vs-flashcards store buttons come in App Store + Google Play pairs with the same UTM', () => {
  const apple = [...body.matchAll(/href="https:\/\/apps\.apple\.com\/tw\/app\/%E5%95%8F%E8%B7%AF\/id6827108724\?([^"]+)"/g)].map((m) => m[1]);
  const play = [...body.matchAll(/href="https:\/\/play\.google\.com\/store\/apps\/details\?id=wenlu\.store&amp;([^"]+)"/g)].map((m) => m[1]);
  assert.ok(apple.length >= 1);
  assert.deepEqual(apple, play);
  for (const q of apple) assert.match(q, /^utm_source=eaglish&amp;utm_medium=blog&amp;utm_campaign=zhuyin-game&amp;utm_content=[a-z]+$/);
});

test('zhuyin-game-vs-flashcards keeps out banned wording', () => {
  for (const banned of ['為準', '網頁版', 'pages.dev', 'NT$', '790', '1,290', '家人共享', '溫馨國語文', '保證', '實測', '實拍']) {
    assert.ok(!html.includes(banned), banned);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const html = readFileSync(new URL('../blog/insta360-ezway/index.html', import.meta.url), 'utf8');
const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
const clean = (t) => t.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

test('Insta360 清關攻略: title and the 新增 hint stay up front', () => {
  assert.match(html, /<h1>Insta360 官網台灣清關攻略：EZ WAY、關稅與 NCC 切結書怎麼做<\/h1>/);
  const intro = html.slice(html.indexOf('id="intro"'), html.indexOf('id="three"'));
  assert.match(intro, /清單一開始是空的[\s\S]*「新增」/);
  assert.match(html, /<h2>步驟 A：NCC 自用切結書，清單空白就按「新增」<\/h2>/);
});

test('Insta360 清關攻略: FAQPage mirrors the visible questions', () => {
  const faq = graph.find((n) => n['@type'] === 'FAQPage');
  assert.ok(faq, 'FAQPage present');
  const visible = [...html.matchAll(/<summary>([\s\S]*?)<\/summary>/g)].map((m) => clean(m[1]));
  assert.deepEqual(faq.mainEntity.map((q) => q.name), visible);
  for (const q of faq.mainEntity) assert.ok(q.acceptedAnswer.text.length > 20);
});

test('Insta360 清關攻略: dates and sources are refreshed', () => {
  const article = graph.find((n) => n['@type'] === 'Article');
  assert.equal(article.datePublished, '2026-11-17');
  assert.equal(article.dateModified, '2026-12-02');
  assert.match(html, /官方來源（2026\/12\/02 整理）/);
});

test('Insta360 清關攻略: no illustrations (Hiram 2026-12-02 15:23)', () => {
  assert.doesNotMatch(html, /ezway-f\d|操作示意圖/);
  assert.ok(!existsSync(new URL('../assets/insta360-ezway/ezway-f2.webp', import.meta.url)));
});

test('Insta360 清關攻略: no evasion advice; affiliate link carries our code and is sponsored', () => {
  const body = html.slice(html.indexOf('<main'), html.indexOf('<!-- related-reading:start -->'));
  assert.match(body, /<a class="offer-link" href="https:\/\/www\.insta360\.com\/[^"]*utm_term=INRAEZ8" target="_blank" rel="sponsored nofollow noopener">/);
  assert.match(body, /不能分開申報/);
  assert.match(body, /擇一/);
  for (const a of body.match(/<a [^>]*href="https?:\/\/[^"]*insta360[^"]*"[^>]*>/g) || []) {
    if (/utm_source=AffiliateCenter|utm_term=/.test(a)) assert.match(a, /rel="[^"]*sponsored[^"]*nofollow|rel="[^"]*nofollow[^"]*sponsored/);
  }
  assert.match(body, /<p class="disclosure">揭露：/);
});

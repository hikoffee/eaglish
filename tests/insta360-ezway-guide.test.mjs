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

test('Insta360 清關攻略: EZ WAY illustrations exist and are described', () => {
  for (let n = 1; n <= 7; n += 1) {
    const src = `/assets/insta360-ezway/ezway-f${n}.webp`;
    assert.ok(existsSync(new URL(`..${src}`, import.meta.url)), src);
    const tag = html.match(new RegExp(`<img src="${src}"[^>]*>`))?.[0];
    assert.ok(tag, `${src} used`);
    assert.match(tag, /alt="[^"]{8,}"/);
    assert.match(tag, /loading="lazy"/);
  }
});

test('Insta360 清關攻略: no evasion advice, no coupon code in body, sponsored links marked', () => {
  const body = html.slice(html.indexOf('<main'), html.indexOf('<!-- related-reading:start -->'));
  assert.doesNotMatch(body, /INRAEZ8/);
  assert.match(body, /不能分開申報/);
  assert.match(body, /擇一/);
  for (const a of body.match(/<a [^>]*href="https?:\/\/[^"]*insta360[^"]*"[^>]*>/g) || []) {
    if (/utm_source=AffiliateCenter|utm_term=/.test(a)) assert.match(a, /rel="[^"]*sponsored[^"]*nofollow|rel="[^"]*nofollow[^"]*sponsored/);
  }
  assert.match(body, /<p class="disclosure">揭露：/);
});

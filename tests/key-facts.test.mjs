import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ProductContent = require('../product-content.js');

test('campaign results carry the start date so the key-facts card can show the whole window', () => {
  const row = { '品牌': '加拿大 Jan & Jul 秋冬保暖系列', '類型': '限時', '開團日期': '2026/11/16', '結束日期': '2026/12/07', '連結': 'https://example.com/janjul' };
  const open = ProductContent.campaignFor([row], 'janJulWinter', '2026-11-25');
  assert.equal(open.state, 'open');
  assert.equal(open.start, '2026-11-16');
  assert.equal(open.end, '2026-12-07');
  const upcoming = ProductContent.campaignFor([row], 'janJulWinter', '2026-11-10');
  assert.equal(upcoming.state, 'upcoming');
  assert.equal(upcoming.start, '2026-11-16');
});

test('key-facts card: open campaigns get facts written from the article itself; both article scripts mount it', () => {
  assert.equal(typeof ProductContent.mountKeyFacts, 'function');
  for (const key of ['janJulWinter', 'ilovekidsBookcase', 'momaxLocator']) {
    const f = ProductContent.catalog[key].facts;
    assert.ok(f && f.shipping && f.delivery, key);
    // Hiram 2026-12-03 17:16（rejected.md #40b）：選物誌不在上方列品項價格，重點卡不放 price。
    assert.equal(f.price, undefined, key);
  }
  assert.match(fs.readFileSync(new URL('../articles/sheet-offer.js', import.meta.url), 'utf8'), /mountKeyFacts\?\.\(key, campaign/);
  assert.match(fs.readFileSync(new URL('../articles/article.js', import.meta.url), 'utf8'), /mountKeyFacts\?\.\(articleKey,c,/);
  const source = fs.readFileSync(new URL('../product-content.js', import.meta.url), 'utf8');
  // Hiram 2026-11-25：結團也要有下一步——重點卡改成「已結團＋加入 LINE」，只有狀態不明時不出卡。
  assert.match(source, /\['open','upcoming','closed'\]\.includes\(c\.state\)/);
  assert.match(source, /這一檔已結團[\s\S]*?lineNotifyLink\(\{surface:'article_key_facts'/);
});

test('closed key facts offer affiliate booking links plus LINE when the catalog item has them', async () => {
  const { readFileSync } = await import('node:fs');
  const src = fs.readFileSync(new URL('../product-content.js', import.meta.url), 'utf8');
  const assert = (await import('node:assert/strict')).default;
  assert.match(src, /affiliate:\[\{platform:'agoda',label:'Agoda 查房價',url:'https:\/\/www\.agoda\.com\/partners\/partnersearch\.aspx\?pcs=1&cid=1957330&hl=zh-tw&hid=2842'\}\]/);
  assert.match(src, /rel="sponsored nofollow noopener noreferrer" data-affiliate=/);
  assert.match(src, /等下次開團・加入 LINE/);
  assert.match(src, /kf-aff-note">上面的訂房、票券連結是聯盟連結/);
});

test('group-buy buttons are marked sponsored nofollow (site audit 2026-12-02)', () => {
  const src = fs.readFileSync(new URL('../product-content.js', import.meta.url), 'utf8');
  assert.match(src, /<a class="kf-buy" href="\$\{escape\(buy\.href\)\}" target="_blank" rel="sponsored nofollow noopener noreferrer"/);
  for (const f of ['../design/design.js', '../everyday/play.js']) {
    const s = fs.readFileSync(new URL(f, import.meta.url), 'utf8');
    assert.doesNotMatch(s, /rel="noopener noreferrer">前往團購</, f);
  }
  // Elio 複審 #35：書店／通路連結與三富 bbnet 訂房按鈕也要 sponsored nofollow。
  const design = fs.readFileSync(new URL('../design/design.js', import.meta.url), 'utf8');
  assert.match(design, /<a class="retailer-link" [^`]*rel="sponsored nofollow noopener noreferrer"/);
  const sanfu = fs.readFileSync(new URL('../go/sanfu-farm/index.html', import.meta.url), 'utf8');
  const booking = sanfu.match(/<a [^>]*bbnet\.com\.tw[^>]*>/g) || [];
  assert.ok(booking.length > 0);
  for (const a of booking) assert.match(a, /rel="sponsored nofollow noopener noreferrer"/);
  const sanfuArticle = fs.readFileSync(new URL('../blog/sanfufarm/index.html', import.meta.url), 'utf8');
  for (const a of sanfuArticle.match(/<a class="offer-cta"[^>]*>/g)) assert.match(a, /rel="sponsored nofollow"/);
});

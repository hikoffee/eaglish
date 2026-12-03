// build-guides.mjs 的 modified 欄位：日期校驗、非 legacy byline、JSON-LD／sitemap 同步（Elio #64 審查跟進）。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {checkModified, checkGuide, modified, published, page} from '../scripts/build-guides.mjs';
import {supportedLastmod} from '../scripts/generate-sitemap.mjs';
import {taipeiToday} from '../scripts/content-dates.mjs';

const guide = slug => JSON.parse(readFileSync(new URL(`../data/guides/${slug}.json`, import.meta.url), 'utf8'));
const allGuides = readdirSync(new URL('../data/guides/', import.meta.url)).filter(f => f.endsWith('.json')).map(f => guide(f.slice(0, -5)));
const legacy = guide('lapo');
const fresh = allGuides.find(g => !g.legacy && !g.modified && g.published);
const TODAY = '2026-12-31';
const byline = html => html.match(/<p class="byline">.*?<\/p>/)[0];
const ld = html => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph'][0];

test('fixtures: lapo 是 legacy、另有一篇沒 modified 的非 legacy 篇', () => {
  assert.ok(legacy.legacy && legacy.modified);
  assert.ok(fresh, '找不到沒有 modified 的非 legacy 指南');
});

test('合法 modified 通過；現有 data/guides 全數通過校驗', () => {
  assert.doesNotThrow(() => checkModified(legacy, TODAY));
  assert.doesNotThrow(() => checkModified({...fresh, modified: fresh.published}, TODAY));
  assert.doesNotThrow(() => checkModified({...fresh, modified: TODAY}, TODAY));
  assert.doesNotThrow(() => checkModified(fresh, TODAY));
  const today = taipeiToday();
  for (const g of allGuides) assert.doesNotThrow(() => checkGuide(g, today), g.slug);
});

test('非法日期格式 throw，訊息指出 slug', () => {
  for (const bad of ['2026-02-30', '2026-2-3', '2026/12/03', '20261203', '2026-12-03T10:00', '', null, 20261203]) {
    assert.throws(() => checkModified({...fresh, modified: bad}, TODAY), err => err.message.includes(fresh.slug) && err.message.includes('不是合法日期'), String(bad));
  }
});

test('早於發布日 throw（legacy 以實際用的發布日 published(g) 為準）', () => {
  const before = d => new Date(Date.parse(d + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);
  assert.throws(() => checkModified({...fresh, modified: before(fresh.published)}, TODAY), err => err.message.includes(fresh.slug) && err.message.includes('早於發布日'));
  // lapo 原刊 2023-04，但站上 datePublished 是搬遷日；比搬遷日早就不合法。
  assert.ok(before(published(legacy)) > legacy.legacy.published);
  assert.throws(() => checkModified({...legacy, modified: before(published(legacy))}, TODAY), err => err.message.includes('lapo') && err.message.includes('早於發布日'));
});

test('晚於台北今天 throw', () => {
  assert.throws(() => checkModified({...fresh, modified: '2027-01-01'}, TODAY), err => err.message.includes(fresh.slug) && err.message.includes('晚於今天'));
  assert.throws(() => checkGuide({...legacy, modified: '2027-01-01'}, TODAY), /lapo modified 2027-01-01 晚於今天/);
});

test('非 legacy 篇有 modified：byline 出現更新日，JSON-LD dateModified 與 sitemap lastmod 同步', () => {
  const g = {...fresh, modified: TODAY};
  const html = page(g);
  const slash = TODAY.replaceAll('-', '/');
  assert.equal(byline(html), byline(page(fresh)).replace('</p>', `｜更新 <time datetime="${TODAY}">${slash}</time></p>`));
  assert.equal(ld(html).datePublished, fresh.published);
  assert.equal(ld(html).dateModified, TODAY);
  assert.equal(modified(g), TODAY);
  assert.equal(supportedLastmod({file: `blog/${g.slug}/index.html`, html, today: TODAY}), TODAY);
});

test('沒給 modified（或等於發布日）時輸出不變：沒有更新字樣，dateModified = datePublished', () => {
  const html = page(fresh);
  assert.doesNotMatch(byline(html), /更新/);
  assert.match(byline(html), new RegExp(`<time datetime="${fresh.published}">${fresh.published.replaceAll('-', '/')}</time></p>$`));
  assert.equal(ld(html).dateModified, ld(html).datePublished);
  assert.equal(page({...fresh, modified: fresh.published}), html);
  assert.equal(supportedLastmod({file: `blog/${fresh.slug}/index.html`, html, today: TODAY}), fresh.published);
});

test('legacy 篇 byline 照舊：改寫日 = modified，附原刊年月', () => {
  const html = page(legacy);
  assert.equal(byline(html), `<p class="byline">鷹式一家｜${legacy.meta}｜<time datetime="${legacy.modified}">${legacy.modified.replaceAll('-', '/')}</time> 改寫（原刊於鷹式家庭 ${legacy.legacy.published.slice(0, 7).replace('-', '/')}）</p>`);
  assert.equal(ld(html).dateModified, legacy.modified);
});

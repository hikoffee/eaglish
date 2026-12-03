import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

// 全站審查 2026-12-02 b 類：開團中的購買鈕連到團購頁，是商業連結，rel 要含 sponsored nofollow。
const source = readFileSync(new URL('../articles/sheet-offer.js', import.meta.url), 'utf8');

function fakeLink(text) {
  const attrs = new Map([['href', '/#catalog']]);
  return {
    textContent: text, dataset: {openLabel: '選購 ↗'}, classList: {remove() {}, add() {}},
    target: '', rel: '',
    getAttribute: name => attrs.get(name) ?? null,
    setAttribute: (name, value) => attrs.set(name, value),
    removeAttribute: name => attrs.delete(name),
    addEventListener() {}, after() {},
  };
}

async function runWith(campaign) {
  const offer = fakeLink('看團購'), early = fakeLink('看團購');
  const document = {
    readyState: 'complete', hidden: false,
    currentScript: {dataset: {catalogKey: 'demo'}},
    querySelector: selector => selector === '[data-sheet-offer]' ? offer : selector === '[data-sheet-early]' ? early : null,
    createElement: () => ({setAttribute() {}, className: '', textContent: ''}),
    addEventListener() {},
  };
  const ProductContent = {
    catalog: {demo: {brands: ['示範品牌']}},
    sheetRows: rows => rows, campaignFor: () => campaign, withUTM: url => url, LINE_COMMUNITY: 'https://line.me/ti/g2/demo',
  };
  const window = {ProductContent, addEventListener() {}};
  const context = {
    document, window, ProductContent, console: {warn() {}},
    fetch: async () => ({ok: true, text: async () => 'a,b\n1,2'}),
    Papa: {parse: () => ({errors: [], data: []})},
    AbortSignal: {timeout: () => undefined}, setInterval() {}, Date,
  };
  vm.runInNewContext(source, context);
  await new Promise(resolve => setTimeout(resolve, 20));
  return {offer, early};
}

test('open campaign: purchase buttons carry sponsored nofollow noopener noreferrer', async () => {
  const {offer, early} = await runWith({state: 'open', url: 'https://gbf.tw/demo', end: '2026-12-31'});
  for (const link of [offer, early]) {
    assert.equal(link.getAttribute('href'), 'https://gbf.tw/demo');
    assert.deepEqual(link.rel.split(/\s+/).sort(), ['noopener', 'noreferrer', 'nofollow', 'sponsored'].sort());
  }
});

test('no open campaign: the crawlable fallback has no rel and stays on /#catalog', async () => {
  const {offer} = await runWith({state: 'none'});
  assert.equal(offer.getAttribute('href'), '/#catalog');
  assert.equal(offer.getAttribute('rel'), null);
});

test('source keeps a single open-state rel assignment with sponsored nofollow', () => {
  assert.match(source, /link\.rel = 'sponsored nofollow noopener noreferrer'/);
  assert.doesNotMatch(source, /if \(open\) \{[^}]*link\.rel = 'noopener noreferrer'/);
});

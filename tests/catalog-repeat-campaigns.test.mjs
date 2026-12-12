import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const ProductContent = require('../product-content.js');
globalThis.ProductContent = ProductContent;
globalThis.PermanentOffers = require('../design/permanent-offers.js');
const CatalogCore = require('../design/catalog-core.js');
const registry = JSON.parse(readFileSync(new URL('../config/permanent-offers.json', import.meta.url), 'utf8'));

const row = (start, end, link = 'https://example.com/kidsread', type = '短期') => ({
  '品牌': 'Kidsread 點讀筆', '商品描述': '每季開團熱賣的育兒神器點讀筆', '連結': link, '分類': '母嬰',
  '國家': '台灣', '開團日期': start, '結束日期': end, '類型': type, 'image': '',
});
const build = (rows, today) => {
  const original = ProductContent.today;
  ProductContent.today = () => today;
  try { return CatalogCore.buildCatalog(rows, registry).filter(p => p.brand === 'Kidsread 點讀筆'); }
  finally { ProductContent.today = original; }
};

test('a brand scheduled again later keeps the current campaign, not a data conflict (Kidsread 12/11)', () => {
  const rows = [row('2026-11-30', '2026-12-11'), row('2027-04-12', '2027-04-21', '', '即將開團'), row('2027-08-02', '2027-08-11', '', '即將開團')];
  const onLastDay = build(rows, '2026-12-11');
  assert.equal(onLastDay.length, 1);
  assert.equal(onLastDay[0].end, '2026-12-11');
  assert.equal(onLastDay[0].status.key, 'open');
  const nextDay = build(rows, '2026-12-12');
  assert.equal(nextDay.length, 1);
  assert.equal(nextDay[0].start, '2027-04-12');
  assert.equal(nextDay[0].status.key, 'upcoming');
});

test('overlapping or undated repeats of one brand still fail closed', () => {
  const overlapping = build([row('2026-11-30', '2026-12-11'), row('2026-12-05', '2026-12-20')], '2026-12-08');
  assert.ok(overlapping.length === 2 && overlapping.every(p => p.status.key === 'unknown'));
  const undated = build([row('2026-11-30', '2026-12-11'), row('', '', 'https://example.com/other', '長期')], '2026-12-08');
  assert.ok(undated.every(p => p.status.key === 'unknown'));
});

const catalog = (rows, today) => {
  const original = ProductContent.today;
  ProductContent.today = () => today;
  try { return CatalogCore.buildCatalog(rows, registry); }
  finally { ProductContent.today = original; }
};

test("GB-088: the open campaign may leave 開團日期 blank when the next one starts after its end (LUK, Sheet rows 9 and 57)", () => {
  const luk = { 品牌: "德國LUK腦力開發", 連結: "https://gbf.tw/yj7pm", 類型: "短期", 開團日期: "", 結束日期: "2026-12-13" };
  const next = { 品牌: "德國LUK腦力開發", 連結: "", 類型: "即將開團", 開團日期: "2027-01-07", 結束日期: "2027-01-13" };
  const cards = catalog([luk, next], "2026-12-12").filter((p) => p.brand === "德國LUK腦力開發");
  assert.equal(cards.length, 1);
  assert.equal(cards[0].status.key, "open");
  assert.equal(cards[0].end, "2026-12-13");
  // After it closes, the next campaign is the one shown.
  const later = catalog([luk, next], "2026-12-20").filter((p) => p.brand === "德國LUK腦力開發");
  assert.deepEqual(later.map((p) => [p.status.key, p.start]), [["upcoming", "2027-01-07"]]);
  // Two undated rows, or a later row without a start, still fail closed.
  const undated = catalog([luk, { ...next, 開團日期: "" }], "2026-12-12").filter((p) => p.brand === "德國LUK腦力開發");
  assert.ok(undated.every((p) => p.status.key === "unknown"));
});

test("GB-088: a brand with no journal entry still gets 看選物誌 from the Sheet's 網誌網址 (Alzipmat)", () => {
  const card = catalog([{ 品牌: "Alzipmat ", 連結: "https://gbf.tw/uy4xr", 類型: "長期", 開團日期: "", 結束日期: "", 網誌網址: "https://www.eaglish.store/blog/alzipmat/" }], "2026-12-12")[0];
  assert.equal(card.status.key, "open");
  assert.equal(card.blogUrl, "https://www.eaglish.store/blog/alzipmat/");
});

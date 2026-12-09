// /blog/lapo/ 搭機規定與型號（Kingdom 門鈴 12/3）：100–160Wh 依執飛航空、華航不收超過 100Wh 的行動電源；
// 二代 10,000mAh／22.5W（WT-03CM）品牌寫不支援筆電充電，正文、配圖 alt、FAQ 都不能再暗示能充筆電。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const g = JSON.parse(readFileSync(new URL('../data/guides/lapo.json', import.meta.url), 'utf8'));
const html = readFileSync(new URL('../blog/lapo/index.html', import.meta.url), 'utf8');
const text = s => s.replace(/<[^>]+>/g, '');
const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph'];
const faqLd = graph.find(n => n['@type'] === 'FAQPage').mainEntity.map(q => q.acceptedAnswer.text).join('\n');
const WH = '超過 100Wh 至 160Wh，要先查實際執飛航空是否接受；接受才可事前申請。華航不接受超過 100Wh 的行動電源。';
const sec = id => g.sections.find(s => s[0] === id);

test('lapo：100–160Wh 那句出現在開頭、正文、讀者 FAQ 和生成的 FAQPage', () => {
  assert.ok(text(g.answer).includes(WH), '開頭');
  assert.ok(text(sec('fly')[3]).includes(WH), '搭飛機正文');
  assert.ok(g.faq.some(([, a]) => a.includes(WH)), '讀者 FAQ');
  assert.ok(faqLd.includes(WH), '生成 FAQPage');
  assert.ok(text(html).includes(WH), '正式頁');
});

// LAPO-DGR-2027（Kingdom PR #1 #7511662312）：IATA 第 68 版 2027-01-01 生效，§2.3.1.4 超過 100Wh 的鋰離子行動電源不得由旅客攜帶。
// 2026 年依航空申請的例外要標明只到 2026 年底；剛好 100Wh 不算「超過」；不寫成台灣法令或所有航空已改。
const Y2026 = '2026 年 12 月 31 日前，' + WH;
const Y2027 = '2027 年 1 月 1 日起，依 IATA 第 68 版規範，超過 100Wh 的鋰離子行動電源不得由旅客攜帶，2026 年可向執飛航空申請的例外不再沿用。這是行動電源規則，不是相機等設備的一般備用電池規則；出發前仍請查實際執飛航空的規定。';
test('lapo：2026 例外標明適用到 2026 年底，2027 起超過 100Wh 不能帶，四處同步', () => {
  for (const [label, t] of [['開頭', text(g.answer)], ['讀者 FAQ', g.faq.map(([, a]) => a).join('\n')], ['生成 FAQPage', faqLd], ['正式頁', text(html)]]) {
    assert.ok(t.includes(Y2026), `${label}：2026 例外要帶日期`);
    assert.ok(t.includes(Y2027), `${label}：2027 規定`);
  }
  const fly = text(sec('fly')[3]);
  assert.ok(fly.includes(Y2026), '搭飛機正文：2026 例外要帶日期');
  assert.match(fly, /2027 年 1 月 1 日起，超過 100Wh 不能帶：依 IATA 2027 年版《危險物品規則》（第 68 版，重點 §2\.3\.1\.4），超過 100Wh 的鋰離子行動電源不得由旅客攜帶/);
  assert.match(sec('fly')[3], /href="https:\/\/www\.iata\.org\/dgr-updates"/);
  assert.match(sec('fly')[3], /href="https:\/\/www\.iata\.org\/contentassets\/9dece0d6bb3c41d2bd95456b18215908\/dgr-68-en-significant-changes\.pdf"/);
  assert.match(text(g.answer), /100Wh 以下可以帶/, '剛好 100Wh 不算超過');
  assert.match(text(g.answer), /10,000mAh 大約 37Wh，在 100Wh 以下/, 'LaPO 不受新上限影響');
  const all = text(JSON.stringify(g)) + text(html);
  assert.doesNotMatch(all, /(台灣|民航局|法令).{0,12}2027|2027.{0,30}(台灣法令|民航局規定|所有航空)/, '不寫成台灣法令或所有航空已改');
});

test('lapo：不把華航「備用電池」表當成行動電源規定，不再寫 100–160Wh 經航空公司同意就能帶', () => {
  const all = text(JSON.stringify(g));
  assert.doesNotMatch(all, /超過 100Wh ?(到|、不超過) ?160Wh[，,]?\s*要(先經)?航空公司同意/);
  assert.match(text(sec('fly')[3]), /行動電源那張寫 101–160Wh 禁止攜帶上機/);
});

test('lapo：保留每人 2 個、只隨身不託運；登機口改託運先取出；機上照民航局基準與華航搭機安全須知', () => {
  const fly = text(sec('fly')[3]);
  assert.match(fly, /每人最多 2 個/);
  assert.match(fly, /只能隨身帶，不能託運/);
  assert.match(fly, /登機口若要把隨身包（含推車袋）改成託運，先把行動電源取出。/);
  assert.match(g.faq[0][1], /登機口若要把隨身包（含推車袋）改成託運，先把行動電源取出。/);
  const all = text(JSON.stringify(g)) + text(html);
  // 民航局 2026-04-02 新聞稿：飛行途中禁止替行動電源充電、呼籲機上不要使用；華航「搭機安全須知」全程禁止使用和充電。
  const BASE = '飛行途中不可替行動電源充電，民航局也呼籲機上不要使用行動電源；華航全程禁止使用和充電';
  assert.ok(text(g.answer).includes(BASE), '開頭');
  assert.ok(g.faq.some(([q, a]) => q.includes('飛機上') && a.includes(BASE)), '讀者 FAQ');
  assert.ok(faqLd.includes(BASE), '生成 FAQPage');
  assert.match(fly, /飛行途中禁止替行動電源充電，也呼籲旅客機上不要使用行動電源。華航搭機安全須知寫全程禁止使用和充電/);
  assert.match(sec('fly')[3], /href="https:\/\/www\.caa\.gov\.tw\/NewsPublish-Content\.aspx\?a=381&amp;nid=2547&amp;lang=1"/);
  assert.match(sec('fly')[3], /href="https:\/\/www\.china-airlines\.com\/tw\/zh\/prepare-for-the-fly\/information\/inflight-safety-and-health-care\/inflight-safety-care"/);
  assert.doesNotMatch(all, /各家航空規定不同/);
  assert.doesNotMatch(all, /以實際搭乘航空公司的規定為準/);
});

test('lapo：不暗示二代 10,000mAh 能充筆電；召回寫清楚是 WT-08P', () => {
  const imgs = g.sections.flatMap(s => s[4] || []);
  for (const im of imgs) assert.doesNotMatch(im.alt, /筆電/, `alt 不提筆電：${im.name}`);
  for (const [, , , body] of g.sections) assert.doesNotMatch(text(body), /(筆電都靠它|充筆電.{0,6}(可以|沒問題)|手機、相機和筆電)/);
  assert.doesNotMatch(text(g.desc + g.excerpt), /筆電/);
  assert.match(text(sec('lapo')[3]), /WT-03CM；品牌常見問題寫這款不支援筆電充電/);
  assert.match(text(sec('lapo')[3]), /WT-08P.*產製期間 2025 年 4 月到 10 月.*不是召回的型號/);
  const alts = [...html.matchAll(/<img [^>]*alt="([^"]*)"/g)].map(m => m[1]);
  for (const a of alts) assert.doesNotMatch(a, /筆電/);
});

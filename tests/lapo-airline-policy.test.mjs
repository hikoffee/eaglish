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

test('lapo：不把華航「備用電池」表當成行動電源規定，不再寫 100–160Wh 經航空公司同意就能帶', () => {
  const all = text(JSON.stringify(g));
  assert.doesNotMatch(all, /超過 100Wh ?(到|、不超過) ?160Wh[，,]?\s*要(先經)?航空公司同意/);
  assert.match(text(sec('fly')[3]), /行動電源那張寫 101–160Wh 禁止攜帶上機/);
});

test('lapo：保留每人 2 個、只隨身不託運；登機口改託運先取出；機上使用不寫成一體適用的禁令', () => {
  const fly = text(sec('fly')[3]);
  assert.match(fly, /每人最多 2 個/);
  assert.match(fly, /只能隨身帶，不能託運/);
  assert.match(fly, /登機口若要把隨身包（含推車袋）改成託運，先把行動電源取出。/);
  assert.match(g.faq[0][1], /登機口若要把隨身包（含推車袋）改成託運，先把行動電源取出。/);
  const all = text(JSON.stringify(g)) + text(html);
  assert.doesNotMatch(all, /飛行途中不能使用|機上不能用、不能充|機上不能使用也不能充電/);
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

// 擋下公開內文寫死的運費、免運門檻、團購結束日與出貨日（Elio 12/2 要求）。
// 運費與檔期每團不同、會變，文章一律寫「運費依團購頁為準」「結束日依團購頁為準」「出貨時間依團購頁為準」。
//
// 掃描範圍：
//   data/guides/*.json 的所有字串值（含字串裡的 HTML，去標籤後檢查）
//   blog/*/index.html、go/*/index.html 的可見正文、meta description／og:description／twitter:description、
//   以及 <script type="application/ld+json"> 裡的字串值（其他 <script>、<style> 去掉）。
//
// 舊頁目前命中的句子列在 LEGACY_ALLOWLIST（以「檔案＋片段」為單位，不整檔豁免），
// 等「移除結束日／運費」跟進 PR 清掉後逐條刪除；白名單裡已經對不到的條目會印警告（不 fail），提醒刪掉。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// ---------- 樣式 ----------
// 金額：NT$1,200／NT$ 80／$999／1,500 元；數字後面不能再接數字或逗號，回溯時不會切在「NT$1,00」這種數字中間（Elio M4）
const MONEY = String.raw`(?:(?:NT\$|\$) ?\d[\d,]*|(?<![\d,])\d[\d,]* ?元)(?![\d,])`;
// 沒有 NT$／元的裸數字金額：100、1200、1,500（前後不能接數字、斜線、小數點、冒號，避免吃到日期或時間）
const BARE = String.raw`(?<![\d\/.:])(?:\d{1,3}(?:,\d{3})+|\d{2,5})(?![\d\/.:])`;
// 月 1–12、日 1–31；前面不能接數字／斜線／小數點（排除「21/2」「1.5」這類）
const M = String.raw`(?:1[0-2]|0?[1-9])`;
const D = String.raw`(?:3[01]|[12]\d|0?[1-9])`;
// 日期後面可帶星期「（日）」「(一)」
const WEEKDAY = String.raw`(?: ?[（(][一二三四五六日天][)）])?`;
// 月日：12/31、2026/11/16、11 月 30 日、12 月 20 號、2026 年 2 月 23 日
const DAY = String.raw`(?:(?<![\d\/.])(?:\d{4} ?\/ ?)?${M} ?\/ ?${D}(?![\d\/])|(?<!\d)(?:\d{4} ?年 ?)?${M} ?月 ?${D} ?[日號])${WEEKDAY}`;
// 日期在前的寫法另外接受「12.20」（只用在後面緊接開團／截止等字的 3b，避免吃到 1.5 公分、3.5 折）
const DAY_DOT = String.raw`(?:${DAY}|(?<![\d\/.])${M}\.${D}(?![\d.])${WEEKDAY})`;
// 月份區段：12 月底、12 月上旬、12 月中下旬、12 月
const MONTH = String.raw`(?<!\d)${M} ?月 ?(?:底|初|中下旬|上旬|中旬|下旬|中)?`;
const MONTH_PART = String.raw`(?<!\d)${M} ?月 ?(?:底|初|中下旬|上旬|中旬|下旬|中)`;
// 星期：週三、周五、星期三、禮拜三
const WEEK = String.raw`(?:週|周|星期|禮拜)[一二三四五六日天]`;
// 同一句內的間隔字（不跨句號、驚嘆號、問號、分號、換行）
const GAP = n => String.raw`[^。！？；;\n]{0,${n}}?`;
const GAP_NO_COMMA = n => String.raw`[^。！？；;，,\n]{0,${n}}?`;

// 團購語境：日期區間、「日期＋結束」、日期＋到貨，只有同一句出現這些字才算團購日期。
const GROUPBUY_CONTEXT = /團購|開團|這一?檔|(?<!聖誕|節慶|節日|新年)檔期|預購|下單/;
// 不是團購的結束：結束營業、休園（例如 #76 埔心「2026 年 2 月 23 日起結束營業、休園重整」）
const NOT_GROUPBUY = /結束營業|休園|營業時間/;

// context: true 的樣式，同一句要有 GROUPBUY_CONTEXT 才算命中。
export const PATTERNS = [
  // 1. 運費金額：「運費」後 0～6 字內接金額（運費 NT$100、每筆運費 NT$80、本島運費 110 元、運費：單筆 NT$100）
  {kind: '運費金額', re: new RegExp(String.raw`運費${GAP(6)}(?:${MONEY})`, 'g')},
  // 1a. 運費接裸數字：「運費 100」「運費只要 80」「每筆運費100」（「運費依團購頁為準」沒數字，不會命中）
  {kind: '運費金額', re: new RegExp(String.raw`運費${GAP_NO_COMMA(4)}${BARE}(?! ?(?:個|天|日|週|周|小時|件|盒|組|%|％))`, 'g')},
  // 1b. 未滿門檻的運費：「免運，未滿 NT$100」「未滿 NT$180 運費」
  {kind: '運費金額', re: new RegExp(String.raw`免運[，,、 ]{0,2}未滿 ?(?:${MONEY})|未滿 ?(?:${MONEY})${GAP(4)}運費`, 'g')},
  // 2. 免運門檻：「滿 NT$3,000 免運」「單筆滿 1,500 元免運」「湊到 NT$1,200 免運」「NT$3,000 的免運門檻」
  {kind: '免運門檻', re: new RegExp(String.raw`(?:${MONEY}) ?(?:以上)? ?的? ?免運`, 'g')},
  // 2a. 「滿」＋金額（可無 NT$／元）＋（逗號）即／就／可／享＋免運：「滿 3000 免運」「消費滿1200免運」「滿 1,200 元即免運」「滿 NT$1,200，免運」「滿 $1,500 享免運」
  {kind: '免運門檻', re: new RegExp(String.raw`滿 ?(?:NT\$|\$)? ?\d[\d,]* ?(?:元)?(?:以上)? ?[，,]? ?(?:即|就|可|便|也)?(?:可)?(?:享)? ?免運`, 'g')},
  // 2b. 先講免運再講門檻：「滿額免運：超商取貨滿 NT$699」「滿額免運，滿 NT$1,200」（後面接「折」的折扣不算）
  {kind: '免運門檻', re: new RegExp(String.raw`免運${GAP(8)}滿 ?(?:${MONEY}|${BARE})(?![\d,])(?! ?(?:元 ?)?折)`, 'g')},
  // 2c. 件數免運：「8 盒免運」「8 盒一組免運」「2 件免運」
  {kind: '免運門檻', re: new RegExp(String.raw`\d+ ?(?:盒|組|件|入|包|罐|瓶|箱)${GAP_NO_COMMA(3)}免運`, 'g')},
  // 2d. 「免運門檻 1,500」「免運費門檻 1,500」（單獨「免運門檻」沒有數字不擋）
  {kind: '免運門檻', re: new RegExp(String.raw`免運費?門檻${GAP_NO_COMMA(4)}\d`, 'g')},
  // 3. 關鍵字在前的結束日：「團購到 12/31」「開到 11/22」「團購只到 12 月 20 號」「結束日 12/9」「截止：12/2」「團購 2026/11/16～12/07」
  {kind: '團購日期', re: new RegExp(String.raw`(?:團購|開團|開到|開放到|截止|結束日?|收單)${GAP_NO_COMMA(5)}(?:${DAY}|${MONTH_PART})`, 'g')},
  // 3b. 日期在前，後面接團購專用字：「11/23 開團」「12/20（日）截止」「團購 12.20 截止」「12.20 開團」「11/28 前下單」
  {kind: '團購日期', re: new RegExp(String.raw`(?:${DAY_DOT}) ?(?:\d{1,2}:\d{2} ?)?(?:起 ?)?(?:開團|截止|收單|前(?:下單|訂購|結帳|購買))`, 'g')},
  // 3b'. 日期＋結束：「12/20(日) 23:59 結束」；「結束營業」不算，句子有休園／結束營業也不算
  {kind: '團購日期', re: new RegExp(String.raw`(?:${DAY_DOT}) ?(?:\d{1,2}:\d{2} ?)?(?:起 ?)?結束(?!營業)`, 'g'), exclude: NOT_GROUPBUY},
  // 3c. 檔期區間：「團購 11/12～11/22」「這一檔 11/19～11/28」——只在同一句有團購語境時才算（排除「1/4～1/2 顆」「住宿 12/20–12/22」）
  {kind: '團購日期', re: new RegExp(String.raw`(?:${DAY}) ?[～~〜–—-] ?(?:${DAY})`, 'g'), context: true},
  // 3d. 「這一檔 11/1–11/30」「檔期 11/1」
  {kind: '團購日期', re: new RegExp(String.raw`(?:(?<!聖誕|節慶|節日|新年)檔期|這一?檔)${GAP_NO_COMMA(3)}(?:${DAY})`, 'g')},
  // 4. 寫死出貨日：「12/22 起陸續出貨」「11/30 起出貨」「預計 12 月底前出貨」「12 月中下旬陸續出貨」「約 12 月中出貨」
  //    只認月日或月份；相對天數（付款後 2～4 個工作天出貨）不會命中。
  {kind: '出貨日期', re: new RegExp(String.raw`(?:${DAY}|${MONTH}) ?(?:前|起|後|左右)? ?(?:會|將)?(?:陸續|開始|統一|依序|分批)? ?(?:出貨|寄出|發貨)`, 'g')},
  // 4a. 日期＋到貨：「12/20 前到貨」要有前／起／陸續，或同一句有團購語境；「4/5 到貨量」「2/3 到貨」不算
  {kind: '出貨日期', re: new RegExp(String.raw`(?:${DAY}|${MONTH_PART}) ?(?:前|起|左右) ?(?:會|將)?(?:陸續)? ?到貨(?!量)`, 'g')},
  {kind: '出貨日期', re: new RegExp(String.raw`(?:${DAY}|${MONTH_PART}) ?(?:會|將)?(?:陸續)? ?到貨(?!量)`, 'g'), context: true},
  // 4b. 「出貨日 12/22」「出貨時間：12/22 起」
  {kind: '出貨日期', re: new RegExp(String.raw`(?:出貨|寄出|發貨)(?:日|時間|日期)${GAP_NO_COMMA(4)}(?:${DAY})`, 'g')},
  // 4c. 星期出貨：「週三前出貨」「周三前出貨」「週五出貨」「下週出貨」「下週週間出貨」
  {kind: '出貨日期', re: new RegExp(String.raw`${WEEK} ?(?:前|起|後)? ?(?:會|將)?(?:陸續|開始|統一|依序|分批)? ?(?:出貨|寄出|發貨)|下(?:週|周|星期|禮拜)${GAP_NO_COMMA(3)}(?:出貨|寄出|發貨)`, 'g')},
];

// 已結束舊檔期的歷史日期：句子本身寫明「已經結束／已結束／已在…結束」才放行（只放行日期類，不放行運費）。
const HISTORICAL = /已經?結束|已在[^。！？；\n]{0,12}結束|已經截止|已截止/;

// ---------- 抽文字 ----------
const decode = s => s
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&amp;/g, '&');
const INLINE = 'a|b|strong|em|i|u|span|small|mark|abbr|sup|sub|code|time|wbr|br|s|del|ins|q|cite|data';
// 行內標籤直接拿掉（同一句接起來），區塊標籤換成換行（當句子邊界）。
export const stripTags = html => decode(String(html)
  .replace(new RegExp(String.raw`<\/?(?:${INLINE})\b[^>]*>`, 'gi'), '')
  .replace(/<[^>]+>/g, '\n'));
const norm = s => s.replace(/[ \t\r\f\v\u00a0\u3000]+/g, ' ').replace(/ *\n[\s]*/g, '\n').trim();
const jsonStrings = (v, out = []) => {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach(x => jsonStrings(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach(x => jsonStrings(x, out));
  return out;
};
export function htmlText(html) {
  const parts = [];
  for (const [, body] of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { parts.push(...jsonStrings(JSON.parse(body)).map(stripTags)); } catch { parts.push(stripTags(body)); }
  }
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    if (!/(?:name|property)=["'](?:description|og:description|twitter:description)["']/i.test(tag)) continue;
    const c = tag.match(/content=["']([^"']*)["']/i);
    if (c) parts.push(stripTags(c[1]));
  }
  const body = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '\n').replace(/<head\b[\s\S]*?<\/head>/i, '\n');
  parts.push(stripTags(body));
  return norm(parts.join('\n'));
}
export const guideText = json => norm(jsonStrings(JSON.parse(json)).map(stripTags).join('\n'));

// ---------- 命中 ----------
const SENTENCE_END = /[。！？；;\n]/;
// 片段＝命中字串往前後各延伸最多 12 字，不跨句子邊界；白名單就記這段。
const CONTEXT = 12;
// 片段邊界不切在英數字中間（避免 "NT$349" 變成 "T$349"）。
const WORDCH = /[A-Za-z0-9$,.]/;
const snippetOf = (text, h) => {
  let a = Math.max(h.ss, h.s - CONTEXT), b = Math.min(h.se, h.e + CONTEXT);
  while (a > h.ss && WORDCH.test(text[a - 1]) && WORDCH.test(text[a])) a--;
  while (b < h.se && WORDCH.test(text[b - 1]) && WORDCH.test(text[b])) b++;
  return text.slice(a, b).trim();
};
export function findHits(text) {
  // 先收集所有命中，再把同一句裡的命中併成一筆（同一句只記一個片段）。
  const bySentence = new Map();
  for (const {kind, re, context, exclude} of PATTERNS) {
    re.lastIndex = 0;
    for (const m of text.matchAll(re)) {
      const s = m.index, e = m.index + m[0].length;
      let ss = s; while (ss > 0 && !SENTENCE_END.test(text[ss - 1])) ss--;
      let se = e; while (se < text.length && !SENTENCE_END.test(text[se])) se++;
      const sentence = text.slice(ss, se);
      if ((kind === '團購日期' || kind === '出貨日期') && HISTORICAL.test(sentence)) continue;
      if (context && !GROUPBUY_CONTEXT.test(sentence)) continue;
      if (exclude && exclude.test(sentence)) continue;
      if ((kind === '團購日期' || kind === '出貨日期') && NOT_GROUPBUY.test(sentence) && !GROUPBUY_CONTEXT.test(sentence)) continue;
      const hit = bySentence.get(ss) || {ss, se, s, e, kinds: new Set(), matches: []};
      hit.s = Math.min(hit.s, s); hit.e = Math.max(hit.e, e);
      hit.kinds.add(kind); hit.matches.push(m[0]);
      bySentence.set(ss, hit);
    }
  }
  return [...bySentence.values()].sort((a, b) => a.ss - b.ss).map(h => ({
    kind: [...h.kinds].join('、'),
    kinds: [...h.kinds],
    matches: h.matches,
    snippet: snippetOf(text, h),
  }));
}

export function scanSite() {
  const files = [];
  const guides = resolve(root, 'data/guides');
  for (const f of readdirSync(guides).filter(f => f.endsWith('.json')).sort()) files.push([`data/guides/${f}`, guideText(readFileSync(resolve(guides, f), 'utf8'))]);
  for (const dir of ['blog', 'go']) {
    for (const d of readdirSync(resolve(root, dir), {withFileTypes: true}).filter(d => d.isDirectory()).map(d => d.name).sort()) {
      const p = resolve(root, dir, d, 'index.html');
      if (existsSync(p)) files.push([`${dir}/${d}/index.html`, htmlText(readFileSync(p, 'utf8'))]);
    }
  }
  const out = [];
  for (const [file, text] of files) for (const h of findHits(text)) out.push({file, ...h});
  return out;
}

// ---------- 白名單（只對 main；跟進 PR 清掉後刪條目） ----------
// 以「檔案 → 片段」列出：片段＝命中處前後各 12 字（不跨句），要完全一樣才放行。
// 所以舊頁新加一句寫死的運費或日期、或改動了白名單那句，都會被擋下來。
// 2026-12-02 在 origin/main e754fed 上產生，併入 95ebcdd、5661cac 後更新；其他 PR 改掉某句後，測試會印警告列出要刪的條目（不 fail）。
// 重新產生：先把要清的條目刪掉跑 `node --test tests/no-hardcoded-shipping.test.mjs`，失敗訊息會列出所有未放行的片段。
export const LEGACY_ALLOWLIST = {
  // TODO：等「移除結束日／運費」跟進 PR 清掉 data/guides/play-mat-guide.json 這幾句後，刪掉這組條目。
  "data/guides/play-mat-guide.json": [
    "11/17 之後的訂單約 12 月中出貨", // 出貨日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/aisenuo-scissors/index.html 這幾句後，刪掉這組條目。
  "blog/aisenuo-scissors/index.html": [
    "12/7 開團，團購到 12/13", // 團購日期
    "挑好顏色，12/7 開團", // 團購日期
    "團購 2026/12/7～12/13", // 團購日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/brush-baby/index.html 這幾句後，刪掉這組條目。
  "blog/brush-baby/index.html": [
    "11/23 開團，團購到 12/02", // 團購日期
    "11/23 開團，團購到 12/02 23:59", // 團購日期
    "先決定孩子的年齡階段，團購到 12/02", // 團購日期
    "團購 2026/11/23～12/02 23:59", // 團購日期
    "Baby 兒童電動牙刷（團購到 12/02 23:59）", // 團購日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/elodie-inchblue/index.html 這幾句後，刪掉這組條目。
  "blog/elodie-inchblue/index.html": [
    "12/3 開團，團購到 12/9", // 團購日期
    "先量好腳長，12/3 開團", // 團購日期
    "團購 2026/12/3～12/9", // 團購日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/elpheco/index.html 這幾句後，刪掉這組條目。
  "blog/elpheco/index.html": [
    "ELPHECO 感應垃圾桶團購到 12/31：靠近就開蓋，30L 除", // 團購日期
    "這次團購 12/01 到 12/31，30L", // 團購日期
    "團購到 12/31", // 團購日期
    "選好要放的位置，團購到 12/31", // 團購日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/giaretti/index.html 這幾句後，刪掉這組條目。
  "blog/giaretti/index.html": [
    "這一檔 2026/12/31 開團、2027/1/6 結束", // 團購日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/guxon/index.html 這幾句後，刪掉這組條目。
  "blog/guxon/index.html": [
    "購價 NT$1,150，團購到 12/31", // 團購日期
    "兩入 NT$2,180，滿 NT$880 免運，團購到 12/31", // 免運門檻、團購日期
    "全館滿 NT$880 免運，單買一顆極方塊就達到門", // 免運門檻
    "團購到 12/31", // 團購日期
    "入組 NT$2,180，滿 NT$880 免運", // 免運門檻
    "選好顏色，團購到 12/31", // 團購日期
    "兩入 NT$2,180，滿 NT$880 免運", // 免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/happymoon/index.html 這幾句後，刪掉這組條目。
  "blog/happymoon/index.html": [
    "攀爬架四色預計 12 月底前出貨", // 出貨日期
    "架是預購，四個顏色預計 12 月底前出貨", // 出貨日期
    "運費：單筆 NT$100，同一個地址滿 NT$3,000 免運", // 運費金額、免運門檻
    "單筆運費 NT$100，同地址滿 NT$3,000 免運，寄台灣本島、澎湖、金門", // 運費金額、免運門檻
    "同地址滿 NT$3,000 免運，滿 NT$12,000 起另有滿額贈", // 免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/ilovekids-rotating-bookcase/index.html 這幾句後，刪掉這組條目。
  "blog/ilovekids-rotating-bookcase/index.html": [
    "間、孩子好拿的地方，以及這一檔 11/19～11/28 的價格、出貨與 DIY", // 團購日期
    "這一檔團購 2026/11/19～11/28 晚上 23:59，旋轉", // 團購日期
    "轉書櫃和第四層都是預購，11/30 起陸續出貨，2～3 個工作天內寄完", // 出貨日期
    "運費：台灣本島滿 NT$2,399 免運，單買書櫃就過門檻", // 免運門檻
    "團購 2026/11/19～11/28 晚上 23:59", // 團購日期
    "NT$2,099，本島滿 NT$2,399 免運", // 免運門檻
    "量好位置，11/28 前下單", // 團購日期
    "11/30 起陸續出貨", // 出貨日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/jan-jul-winter/index.html 這幾句後，刪掉這組條目。
  "blog/jan-jul-winter/index.html": [
    "團購 11/16～12/07，本島滿 NT$3,000 免運", // 免運門檻、團購日期
    "團購 11/16～12/07 晚上 23:59，預計 12 月上旬陸續出貨", // 團購日期、出貨日期
    "台灣本島單筆滿 NT$3,000 免運，未滿運費 NT$90", // 運費金額、免運門檻
    "NT$3,460，已經過 NT$3,000 的免運門檻", // 免運門檻
    "預計 12 月上旬陸續出貨，週末和國定假日不出貨", // 出貨日期
    "外島運費單筆 NT$200", // 運費金額
    "團購 2026/11/16～12/07 晚上 23:59，預計 12 月上旬陸續出貨", // 團購日期、出貨日期
    "台灣本島單筆滿 NT$3,000 免運", // 免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/jowua/index.html 這幾句後，刪掉這組條目。
  "blog/jowua/index.html": [
    "滿 NT$2,000 免運，用折扣後的金額算", // 免運門檻
    "小提醒：官網滿 NT$2,000 免運，是用折扣後的金額算", // 免運門檻
    "單筆滿 NT$2,000 免運，未滿酌收 NT$80（", // 免運門檻
    "單筆滿 NT$2,000 免運，用的是折扣後金額", // 免運門檻
    "滿 NT$2,000 免運是用折扣後的金額算", // 免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/kids-active-toys/index.html 這幾句後，刪掉這組條目。
  "blog/kids-active-toys/index.html": [
    "兒童放電神器團購 11/12～11/22：Nadle S900", // 團購日期
    "整理五樣怎麼挑，台灣本島滿 $1,500 免運", // 免運門檻
    "這檔放電神器團開到 11/22，這篇整理五樣：Nadle", // 團購日期
    "團購 11/12～11/22，台灣本島滿 $1,500 免運，這五樣單買一樣就過門檻", // 免運門檻、團購日期
    "是預購，12 月下旬陸續出貨", // 出貨日期
    "是預購，12 月中下旬陸續出貨", // 出貨日期
    "是預購，12 月中旬陸續出貨", // 出貨日期
    "團購 11/12～11/22", // 團購日期
    "台灣本島滿 $1,500 免運，未滿運費 $100", // 運費金額、免運門檻
    "、Nadle S900 12 月下旬陸續出貨", // 出貨日期
    "團購到 11/22，選好款式就能下單", // 團購日期
    "團購 2026/11/12～11/22", // 團購日期
    "台灣本島滿 $1,500 免運，外島要先問客服運費，這", // 免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/kidsread/index.html 這幾句後，刪掉這組條目。
  "blog/kidsread/index.html": [
    "11/30 開團套組：照年齡直接選一組", // 團購日期
    "11/30（一）開團後到開團下單", // 團購日期
    "KidsRead 團購 11/30（一）開團", // 團購日期
    "KidsRead 這一檔 2026/11/30（一）開團", // 團購日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/kidsread-chinese/index.html 這幾句後，刪掉這組條目。
  "blog/kidsread-chinese/index.html": [
    "KidsRead 團購 11/30（一）開團", // 團購日期
    "KidsRead 這一檔 2026/11/30（一）開團", // 團購日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/kidsread-english/index.html 這幾句後，刪掉這組條目。
  "blog/kidsread-english/index.html": [
    "KidsRead 團購 11/30（一）開團", // 團購日期
    "KidsRead 這一檔 2026/11/30（一）開團", // 團購日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/kidsread-pen/index.html 這幾句後，刪掉這組條目。
  "blog/kidsread-pen/index.html": [
    "KidsRead 團購 11/30（一）開團", // 團購日期
    "KidsRead 這一檔 2026/11/30（一）開團", // 團購日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/kidsread-phonics-roadmap/index.html 這幾句後，刪掉這組條目。
  "blog/kidsread-phonics-roadmap/index.html": [
    "KidsRead 團購 11/30（一）開團", // 團購日期
    "KidsRead 這一檔 2026/11/30（一）開團", // 團購日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/kidsread-zhuyin/index.html 這幾句後，刪掉這組條目。
  "blog/kidsread-zhuyin/index.html": [
    "KidsRead 團購 11/30（一）開團", // 團購日期
    "KidsRead 這一檔 2026/11/30（一）開團", // 團購日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/kietla-kids-sunglasses/index.html 這幾句後，刪掉這組條目。
  "blog/kietla-kids-sunglasses/index.html": [
    "內（不含六日）出貨，本島運費 100 元，單筆滿 2,500 元免運", // 運費金額、免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/kinyo/index.html 這幾句後，刪掉這組條目。
  "blog/kinyo/index.html": [
    "起），同一個團購頁、本島滿 NT$1,200 免運，團購到 12/31", // 免運門檻、團購日期
    "NT$349 起，本島滿 NT$1,200 免運，團購到 12/31 23:59", // 免運門檻、團購日期
    "起買也比較容易湊到本島 NT$1,200 免運", // 免運門檻
    "團購到 12/31 23:59", // 團購日期
    "本島滿 NT$1,200 免運，未滿 NT$100，外島 NT$350，不", // 運費金額、免運門檻
    "兩樣同一個團購頁，團購到 12/31", // 團購日期
    "本島滿 NT$1,200 免運", // 免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/kinyo-adapter/index.html 這幾句後，刪掉這組條目。
  "blog/kinyo-adapter/index.html": [
    "行款 NT$599，本島滿 NT$1,200 免運，團購到 12/31", // 免運門檻、團購日期
    "本島滿 NT$1,200 免運，團購到 12/31 23:59", // 免運門檻、團購日期
    "本島滿 NT$1,200 免運，未滿運費 NT$100", // 運費金額、免運門檻
    "外島運費 NT$350，不寄送海外", // 運費金額
    "合計NT$1,347 免運", // 免運門檻
    "合計NT$1,447 免運", // 免運門檻
    "合計NT$1,248 免運", // 免運門檻
    "團購到 12/31 23:59", // 團購日期
    "本島滿 NT$1,200 免運，未滿 NT$100", // 運費金額、免運門檻
    "選好轉接頭，團購到 12/31", // 團購日期
    "本島滿 NT$1,200 免運", // 免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/kinyo-travel-pot/index.html 這幾句後，刪掉這組條目。
  "blog/kinyo-travel-pot/index.html": [
    "，蒸架 NT$99，本島滿 NT$1,200 免運，團購到 12/31", // 免運門檻、團購日期
    "本島滿 NT$1,200 免運，團購到 12/31 23:59", // 免運門檻、團購日期
    "本島滿 NT$1,200 免運，未滿運費 NT$100", // 運費金額、免運門檻
    "外島運費 NT$350，不寄送海外", // 運費金額
    "NT$1,248 免運", // 免運門檻
    "NT$1,497 免運", // 免運門檻
    "NT$1,798 免運", // 免運門檻
    "團購到 12/31 23:59", // 團購日期
    "本島滿 NT$1,200 免運，未滿 NT$100", // 運費金額、免運門檻
    "選好小圓鍋，團購到 12/31", // 團購日期
    "本島滿 NT$1,200 免運", // 免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/maylily-copper-pearl/index.html 這幾句後，刪掉這組條目。
  "blog/maylily-copper-pearl/index.html": [
    "滿 NT$3,000 免運", // 免運門檻
    "每筆運費 NT$80、滿 NT$3,000 免運", // 運費金額、免運門檻
    "想湊滿 NT$3,000 免運，可以和朋友一起挑", // 免運門檻
    "每筆運費 NT$80，滿 NT$3,000 免運", // 運費金額、免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/meroware/index.html 這幾句後，刪掉這組條目。
  "blog/meroware/index.html": [
    "本島運費 100 元，單筆滿 1,500 元免運，外島運費 250 元", // 運費金額、免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/mitoy-rice-blocks/index.html 這幾句後，刪掉這組條目。
  "blog/mitoy-rice-blocks/index.html": [
    "都超過 MiToy 官網滿 $999 免運的門檻", // 免運門檻
    "積木組合都達滿 $999 免運", // 免運門檻
    "組各 NT$2,048，滿 $999 免運", // 免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/momax-locator/index.html 這幾句後，刪掉這組條目。
  "blog/momax-locator/index.html": [
    "這一檔 11/1–11/30", // 團購日期
    "滿額免運：超商取貨滿 NT$699、宅配滿 NT$1,200", // 免運門檻
    "賣場標示檔期 11/1–11/30，下單後五個工作天內寄出", // 團購日期
    "貨滿 NT$699、宅配滿 NT$1,200 免運", // 免運門檻
    "賣場標示本檔期 11/1–11/30，下單後五個工作天內寄出", // 團購日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/play-mat-guide/index.html 這幾句後，刪掉這組條目。
  "blog/play-mat-guide/index.html": [
    "11/17 之後的訂單約 12 月中出貨", // 出貨日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/playzu/index.html 這幾句後，刪掉這組條目。
  "blog/playzu/index.html": [
    "麼搭，再確認拼接、清潔與滿 NT$3,000 免運", // 免運門檻
    "本島訂單滿 NT$3,000 免運", // 免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/shoumaji/index.html 這幾句後，刪掉這組條目。
  "blog/shoumaji/index.html": [
    "這一檔團購到 12/27：XS 每包 3 片 298", // 團購日期
    "本島運費 110 元，滿 2,000 元免運", // 運費金額、免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/wave-hummus/index.html 這幾句後，刪掉這組條目。
  "blog/wave-hummus/index.html": [
    "15 盒和香料烤蔬菜 8 盒免運，其他組合另付運費", // 免運門檻
    "黑貓冷凍宅配，當週下單、下週週間出貨", // 出貨日期
    "團購從 9/1 開始、長期開到合作結束", // 團購日期
    "盒、10 盒、15 盒（15 盒免運）", // 免運門檻
    "這一團的組合8 盒一組（免運）", // 免運門檻
    "15 盒或香料烤蔬菜 8 盒（都免運）", // 免運門檻
    "15 盒一組、香料烤蔬菜 8 盒一組免運，訂兩組經典 15 盒也", // 免運門檻
    "15 盒、香料烤蔬菜 8 盒免運，其他組合運費依團購頁為", // 免運門檻
    "15 盒和香料烤蔬菜 8 盒免運", // 免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/yookidoo-trixie/index.html 這幾句後，刪掉這組條目。
  "blog/yookidoo-trixie/index.html": [
    "滿 NT$3,000 免運送疊疊杯", // 免運門檻
    "每筆運費 NT$80、滿 NT$3,000 免運，單筆滿 NT$3,000 再送一組 Yookidoo", // 運費金額、免運門檻
    "每筆運費 NT$80，滿 NT$3,000 免運", // 運費金額、免運門檻
    "滿 NT$3,000 免運並送捉迷藏疊疊杯", // 免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 blog/zoofamily-kids-camera/index.html 這幾句後，刪掉這組條目。
  "blog/zoofamily-kids-camera/index.html": [
    "台灣本島同址運費 NT$100，不論件數", // 運費金額
    "單筆滿 NT$2,500 免運，所以買任何一台相機都會", // 免運門檻
    "台灣本島同址運費 NT$100，單筆滿 NT$2,500 免運", // 運費金額、免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 go/20261117-kids-active-toys-pm/index.html 這幾句後，刪掉這組條目。
  "go/20261117-kids-active-toys-pm/index.html": [
    "兒童放電神器團購 11/12～11/22：Nadle S900", // 團購日期
    "整理五樣怎麼挑，台灣本島滿 $1,500 免運", // 免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 go/20261119-ilovekids-am/index.html 這幾句後，刪掉這組條目。
  "go/20261119-ilovekids-am/index.html": [
    "間、孩子好拿的地方，以及這一檔 11/19～11/28 的價格、出貨與 DIY", // 團購日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 go/20261120-kids-active-toys-am/index.html 這幾句後，刪掉這組條目。
  "go/20261120-kids-active-toys-am/index.html": [
    "兒童放電神器團購 11/12～11/22：Nadle S900", // 團購日期
    "整理五樣怎麼挑，台灣本島滿 $1,500 免運", // 免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 go/20261121-ilovekids-pm/index.html 這幾句後，刪掉這組條目。
  "go/20261121-ilovekids-pm/index.html": [
    "間、孩子好拿的地方，以及這一檔 11/19～11/28 的價格、出貨與 DIY", // 團購日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 go/20261121-playzu-am/index.html 這幾句後，刪掉這組條目。
  "go/20261121-playzu-am/index.html": [
    "麼搭，再確認拼接、清潔與滿 NT$3,000 免運", // 免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 go/20261122-ilovekids-pm/index.html 這幾句後，刪掉這組條目。
  "go/20261122-ilovekids-pm/index.html": [
    "間、孩子好拿的地方，以及這一檔 11/19～11/28 的價格、出貨與 DIY", // 團購日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 go/20261122-kids-active-toys-pm/index.html 這幾句後，刪掉這組條目。
  "go/20261122-kids-active-toys-pm/index.html": [
    "兒童放電神器團購 11/12～11/22：Nadle S900", // 團購日期
    "整理五樣怎麼挑，台灣本島滿 $1,500 免運", // 免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 go/20261123-brushbaby-am/index.html 這幾句後，刪掉這組條目。
  "go/20261123-brushbaby-am/index.html": [
    "11/23 開團，團購到 12/02", // 團購日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 go/20261123-janjul-am/index.html 這幾句後，刪掉這組條目。
  "go/20261123-janjul-am/index.html": [
    "團購 11/16～12/07，本島滿 NT$3,000 免運", // 免運門檻、團購日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 go/20261124-ilovekids-pm/index.html 這幾句後，刪掉這組條目。
  "go/20261124-ilovekids-pm/index.html": [
    "間、孩子好拿的地方，以及這一檔 11/19～11/28 的價格、出貨與 DIY", // 團購日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 go/20261125-ilovekids-pm/index.html 這幾句後，刪掉這組條目。
  "go/20261125-ilovekids-pm/index.html": [
    "間、孩子好拿的地方，以及這一檔 11/19～11/28 的價格、出貨與 DIY", // 團購日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 go/elpheco/index.html 這幾句後，刪掉這組條目。
  "go/elpheco/index.html": [
    "ELPHECO 感應垃圾桶團購到 12/31：靠近就開蓋，30L 除", // 團購日期
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 go/kids-active-toys/index.html 這幾句後，刪掉這組條目。
  "go/kids-active-toys/index.html": [
    "兒童放電神器團購 11/12～11/22：Nadle S900", // 團購日期
    "整理五樣怎麼挑，台灣本島滿 $1,500 免運", // 免運門檻
  ],
  // TODO：等「移除結束日／運費」跟進 PR 清掉 go/kinyo/index.html 這幾句後，刪掉這組條目。
  "go/kinyo/index.html": [
    "NT$349 起，本島滿 NT$1,200 免運，團購到 12/31", // 免運門檻、團購日期
  ],
};

// ---------- 測試 ----------
const allowed = h => (LEGACY_ALLOWLIST[h.file] || []).includes(h.snippet);
const blocked = s => findHits(norm(s)).flatMap(h => h.kinds);

test('合成正例：寫死運費、免運門檻、團購日期、出貨日期都會被擋', () => {
  const cases = {
    '運費金額': ['運費 NT$100', '每筆運費 NT$80，同一筆訂單一起寄。', '本島運費 110 元', '運費：單筆 NT$100', '本島滿 NT$1,200 免運，未滿 NT$100；外島另計', '未滿 NT$180 要付運費',
      '運費 100', '運費只要 80', '每筆運費100'],
    '免運門檻': ['滿 NT$3,000 免運', '滿 1,500 元免運', '單筆滿 NT$3,000 免運', '台灣本島滿 $1,500 免運。', '經典款 6 盒免運', '8 盒一組免運', '已經過 NT$3,000 的免運門檻', '滿額免運：超商取貨滿 NT$699',
      '滿 3000 免運', '消費滿1200免運', '滿 1,200 元即免運', '滿 NT$1,200，免運', '滿 $1,500 享免運', '滿額免運，滿 NT$1,200', '免運門檻 1,500', '免運費門檻 1,500'],
    '團購日期': ['團購到 12/31', '這檔開到 11/22，這篇整理五樣', '團購 2026/11/16～12/07', '11/23 開團，團購到 12/02。', '結束日 12/9', '這一檔開到 11 月 30 日', '團購到 12/02 23:59', '截止：12/2', '這一檔 11/19～11/28 的價格', '賣場標示檔期 11/1–11/30', '量好位置，11/28 前下單',
      '12/7 開團，團購到 12/13', '12/20（日）截止', '12/20(日) 23:59 結束', '團購只到 12 月 20 號', '12.20 開團', '團購 12.20 截止', '團購 11/12～11/22，台灣本島滿額'],
    '出貨日期': ['12/22 起陸續出貨', '預計 12 月底前出貨', '11/30 起出貨', '12 月中下旬陸續出貨', '後的訂單約 12 月中出貨', '出貨日：12/22',
      '週三前出貨', '周三前出貨', '週五出貨', '下週出貨', '當週訂單下週週間出貨', '預購商品 12/20 前到貨'],
  };
  for (const [kind, list] of Object.entries(cases)) for (const s of list) assert.ok(blocked(s).includes(kind), `應擋下（${kind}）：${s}`);
});

test('合成反例：依團購頁為準、相對出貨天數、商品價格、折扣、非團購日期都不擋', () => {
  for (const s of [
    '結束日依團購頁為準', '這團開放中，結束日依團購頁為準。', '運費依團購頁為準', '出貨時間依團購頁為準',
    '付款後 2～4 個工作天出貨', '現貨下單後 3 到 10 個工作天出貨。', '預計 10 日內出貨完畢', '收到出貨通知 Email 後 3 個工作天內取貨',
    '團購價 NT$2,590 起', '單入 NT$1,150、雙入 NT$2,180', '滿 NT$1,000 折 NT$100', '本島宅配免運', '地墊類本島免運。',
    '12/25 聖誕節前收到剛好', '聖誕節 12/25 一起拆禮物', '週一至週四開到 21:00、週五至週日開到 22:00', '下午再慢慢開到鯉魚潭',
    '退貨運費由 Insta360 負擔', '換貨的來回運費由買家負擔', '國際運費誰出？',
    '這一檔訂房已經結束，下次開放前可以先看選房方式。', '樂扣團購已在 10/15 結束。', '團購已經結束：11/19～11/28 這檔的價格整理。',
    '本島宅配免運，滿 NT$1,000 折 NT$100', '免運，滿 1,000 元折 100 元', '免運門檻', '免運條件依官網為準', '週末和國定假日不出貨', '團購價 3.5 折',
    '加 1/2-3/4 杯水', '每次 1/4～1/2 顆', '日本行程 12/20～12/23 東京', '住宿 12/20–12/22 兩晚', '展期 12/1～12/31', '聖誕檔期 12/1～12/25 限定餐廳',
    '12/20 結束營業前入場', '2026 年 2 月 23 日起結束營業、休園重整', '4/5 到貨量', '2/3 到貨',
  ]) assert.deepEqual(blocked(s), [], `不該擋：${s}`);
});

test('抽文字：JSON-LD、meta description 會掃到，一般 <script> 不掃', () => {
  const html = '<html><head><meta name="description" content="團購到 12/31。"><script type="application/ld+json">{"a":"滿 NT$1,200 免運"}</script></head>'
    + '<body><p>正文<strong>運費 NT$80</strong></p><script>var x="12/22 起陸續出貨"</script></body></html>';
  const kinds = findHits(htmlText(html)).flatMap(h => h.kinds).sort();
  assert.deepEqual(kinds, ['免運門檻', '團購日期', '運費金額']);
});

test('白名單以「檔案＋片段」為單位：舊頁新加的寫死句子不會被放行', () => {
  const [file, list] = Object.entries(LEGACY_ALLOWLIST)[0];
  assert.ok(allowed({file, snippet: list[0]}));
  assert.ok(!allowed({file, snippet: '最後一天了，團購到 12/31，運費 NT$80'}));
  assert.ok(!allowed({file: 'blog/not-in-allowlist/index.html', snippet: list[0]}), '別的檔案不能借用同一句');
});

test('公開內文不能寫死運費、免運門檻、團購結束日或出貨日（舊頁白名單除外）', () => {
  const bad = scanSite().filter(h => !allowed(h));
  const uniq = [...new Map(bad.map(h => [`${h.file}\u0000${h.snippet}`, h])).values()];
  assert.equal(uniq.length, 0,
    '下列內文寫死了運費／免運門檻／團購或出貨日期，請改成「運費依團購頁為準」「結束日依團購頁為準」「出貨時間依團購頁為準」：\n'
    + uniq.map(h => `  ${h.file}：${JSON.stringify(h.snippet)} // ${h.kind}`).join('\n'));
});

// 白名單過期只警告、不 fail（Elio 12/2 M3）：跟進 PR 改掉舊句子時不必同時改這個檔，最後由 Grace 統一清條目。
test('白名單過期只警告：對不到內文的條目印出來提醒刪除（不讓測試失敗）', () => {
  const seen = new Set(scanSite().map(h => `${h.file}\u0000${h.snippet}`));
  const entries = Object.entries(LEGACY_ALLOWLIST).flatMap(([file, list]) => list.map(snippet => ({file, snippet})));
  const stale = entries.filter(a => !seen.has(`${a.file}\u0000${a.snippet}`));
  if (stale.length) console.warn(`[no-hardcoded-shipping] 警告：${stale.length} 條白名單已經對不到內文（句子已改掉或檔案已刪），請從 LEGACY_ALLOWLIST 刪掉：\n` + stale.map(a => `  ${a.file}：${JSON.stringify(a.snippet)}`).join('\n'));
  const dup = entries.filter((a, i) => entries.findIndex(b => b.file === a.file && b.snippet === a.snippet) !== i);
  assert.equal(dup.length, 0, '白名單有重複條目：' + dup.map(a => a.snippet).join('、'));
  for (const [file, list] of Object.entries(LEGACY_ALLOWLIST)) assert.ok(list.length > 0, `${file} 已經沒有條目，整組刪掉`);
});

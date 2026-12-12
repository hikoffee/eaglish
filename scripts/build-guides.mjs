// 舊部落格搬遷的「育兒知識」文章（GRACE-1129-BLOG-MIGRATE；IA：Kingdom results/GRACE-1129-BLOG-MIGRATE/ia-v1.md）。
// 每篇一個 data/guides/<slug>.json → blog/<slug>/index.html，並登錄 content-articles、選物誌卡片、封面雜湊。
// Usage: node scripts/build-guides.mjs [--covers]   --covers 用 Chromium 依 assets/guides/<slug>/cover-source.html 重畫封面。
import {readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {validDate, taipeiToday} from './content-dates.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = p => readFileSync(root + p, 'utf8');
const write = (p, s) => { mkdirSync(root + p.replace(/[^/]+$/, ''), {recursive: true}); writeFileSync(root + p, s); };
const sha = p => createHash('sha256').update(readFileSync(root + p.replace(/^\//, ''))).digest('hex');
const esc = v => String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const attr = v => String(v ?? '').replaceAll('&', '&amp;').replaceAll('"', '&quot;');
const ORIGIN = 'https://www.eaglish.store';
const PUBLISHED = '2026-11-29';
const LINE_COMMUNITY = 'https://line.me/ti/g2/YOQM0ZQlrN3jj_R5BP4W-hnxE3Ij1005VxJT7w';
const GUIDES_CSS = '/assets/guides/guides.css?v=20261130-itinerary';

const GUIDES = readdirSync(root + 'data/guides').filter(f => f.endsWith('.json')).sort().map(f => JSON.parse(read('data/guides/' + f)));
export function checkGuide(g, today = taipeiToday()) {
  for (const [id] of g.sections) if (['faq', 'offer', 'series', 'plan'].includes(id)) throw new Error(`${g.slug}: section id "${id}" is reserved`);
  for (const k of ['slug', 'identity', 'title', 'h1', 'desc', 'excerpt', 'answer', 'cover', 'sections', 'faq', 'subcat', ...(g.kind === 'itinerary' ? ['county', 'published', 'timeline', 'book'] : g.kind === 'picks' ? ['published', 'book'] : ['legacy'])])
    if (!g[k]) throw Error(`guides: ${g.slug || '?'} 缺 ${k}`);
  if (g.book) for (const [, href] of g.book.links) if (!/^https:\/\//.test(href)) throw Error(`guides: ${g.slug} 聯盟連結要 https：${href}`);
  if (!existsSync(root + g.cover.photo.slice(1))) throw Error(`guides: ${g.slug} 封面照片不存在 ${g.cover.photo}`);
  if (g.kind === 'travel') for (const k of ['county', 'place']) if (!g[k]) throw Error(`guides: ${g.slug} 旅遊文缺 ${k}`);
  if (g.kind === 'travel') for (const k of ['name', 'mapsQuery', 'checkedOn', 'facts']) if (!g.place[k]) throw Error(`guides: ${g.slug} place 缺 ${k}`);
  for (const a of inlineHtml(g).match(AFF_A) || []) {
    const rel = (a.match(/\brel="([^"]*)"/) || [, ''])[1].split(/\s+/);
    if (!AFF_REL.split(' ').every(t => rel.includes(t)) || !a.includes('target="_blank"')) throw Error(`guides: ${g.slug} 正文聯盟連結要 target="_blank"，rel 要含 ${AFF_REL}：${a}`);
  }
  if (hasInlineAff(g) && !disclosureText(g).includes('本文含聯盟連結') && !inlineHtml(g).includes('guide-aff-note')) throw Error(`guides: ${g.slug} 正文有聯盟連結，揭露要含「本文含聯盟連結」`);
  checkModified(g, today);
}
const isTravel = g => g.kind === 'travel';
// AFF-004 組合行程（兩天一夜、三天兩夜）：行程一覽時間軸 → 各站 → 周邊推薦 → 怎麼訂（聯盟連結、折扣碼）→ 文末一行揭露。
// 台灣以外的組合行程用 crumb: [連結, 文字] 指定麵包屑（例如 ["/trip/thailand/", "遠行所・泰國"]），沒寫就是遠行所・台灣。
const isItinerary = g => g.kind === 'itinerary';
const isTrip = g => isTravel(g) || isItinerary(g);
// AFF-004 商品比較／清單（kind:"picks"）：選物誌知識版型＋「去哪買」（團購頁、聯盟連結）＋文末一行揭露。
const isPicks = g => g.kind === 'picks';
// faq 每題 [問, 答]；需要站內連結時加第三格 HTML 版答案 [問, 答, html]（文字要和答一致，結構化資料取畫面文字）。
export const published = g => g.published && !g.legacy ? g.published : PUBLISHED;
// 已上線的文章有實質改寫（例如法規更新）時，在 data 寫 modified: 'YYYY-MM-DD'，dateModified、byline、sitemap lastmod 都跟著走。
// modified 必須是合法日期、不早於實際用的發布日 published(g)（legacy 篇是搬遷日 PUBLISHED）、不晚於台北今天，否則 build 失敗（Elio #64 審查）。
export function checkModified(g, today = taipeiToday()) {
  if (g.modified === undefined) return;
  if (!validDate(g.modified)) throw Error(`guides: ${g.slug} modified 不是合法日期 YYYY-MM-DD：${JSON.stringify(g.modified)}`);
  if (g.modified < published(g)) throw Error(`guides: ${g.slug} modified ${g.modified} 早於發布日 ${published(g)}`);
  if (g.modified > today) throw Error(`guides: ${g.slug} modified ${g.modified} 晚於今天（台北）${today}`);
}
export const modified = g => g.modified && g.modified > published(g) ? g.modified : published(g);
// 非 legacy 篇有更新日時 byline 加「更新 <time>」，日期寫法照 legacy 篇（YYYY/MM/DD）。
const bylineDate = g => g.legacy
  ? `<time datetime="${modified(g)}">${modified(g).replaceAll('-', '/')}</time> 改寫（原刊於鷹式家庭 ${ym(g.legacy.published)}）`
  : `<time datetime="${g.published}">${g.published.replaceAll('-', '/')}</time>${modified(g) !== published(g) ? `｜更新 <time datetime="${modified(g)}">${modified(g).replaceAll('-', '/')}</time>` : ''}`;
const AFF_DISCLOSURE = '本文含聯盟連結，透過連結購買我們可能獲得分潤，價格不變。';
const AFF_REL = 'sponsored nofollow noopener';
// 正文裡的聯盟連結（Hiram 12/09：沒開團的文章要有聯盟連結、散在文中）。Klook／KKday／Agoda／momo／蝦皮／通路王與聯盟網短網址的連結都要標 sponsored，頁尾要有揭露。
const AFF_A = /<a\b[^>]*href="https:\/\/(?:[\w-]+\.)*(?:klook\.com|kkday\.com|agoda\.com|momoshop\.com\.tw|shopee\.tw|whitehippo\.net|buyforfun\.biz|easyfun\.biz|dreamstore\.info|shopsquare\.co|iorange\.biz|oeya\.com\.tw|gamepark\.com\.tw|getcubo\.com)[^"]*"[^>]*>/g;
const inlineHtml = g => [g.answer, ...g.sections.map(s => s[3]), ...g.faq.map(f => f[2] || '')].join('');
export const hasInlineAff = g => (inlineHtml(g).match(AFF_A) || []).length > 0;
const hasAff = g => !!g.book || hasInlineAff(g);
// 正文有聯盟連結時，標準句一定要在；頁面自訂的揭露（團購、合作招待）接在後面。
// 正文已有自己的揭露句（guide-aff-note）且沒有自訂揭露的頁面，不再重複。
export const disclosureText = g => {
  if (!hasAff(g)) return '';
  if (!hasInlineAff(g)) return g.disclosure || AFF_DISCLOSURE;
  if (!g.disclosure) return inlineHtml(g).includes('guide-aff-note') ? '' : AFF_DISCLOSURE;
  return g.disclosure.includes('本文含聯盟連結') ? g.disclosure : AFF_DISCLOSURE + g.disclosure;
};
const mapsUrl = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const url = g => `/blog/${g.slug}/`;
const coverPath = g => `/assets/guides/${g.slug}/cover.webp`;
const coverAlt = g => `${g.cover.title.replace(/<br>/g, '')}：${g.cover.sub}`;
const ym = d => d.slice(0, 7).replace('-', '/');

export function page(g) {
  const S = g.sections;
  const IT = isItinerary(g);
  const n = i => String(i + 1).padStart(2, '0');
  const fig = im => { const b = im.from ? `/assets/guides/${im.from}/${im.name}` : `/assets/guides/${g.slug}/${im.name}`; return `<figure class="guide-figure${im.h > im.w * 1.1 ? ' is-tall' : ''}"><img ${im.src ? `src="${attr(im.src)}"` : `src="${b}-640.webp" srcset="${b}-640.webp 640w, ${b}-1080.webp 1080w" sizes="(max-width:760px) 100vw, 680px"`} width="${im.w}" height="${im.h}" alt="${attr(im.alt)}" loading="lazy" decoding="async">${im.cap ? `<figcaption>${esc(im.cap)}</figcaption>` : ''}</figure>`; };
  const sections = S.map(([id, label, h2, html, imgs], i) => `<section id="${id}" data-editorial-section>\n<p class="section-label">${n(i + (IT ? 1 : 0))}・${esc(label)}</p>\n<h2>${esc(h2)}</h2>\n${(imgs || []).map(fig).join('')}${html}\n</section>`).join('\n\n');
  const toc = `<nav class="choice-links" data-reading-nav aria-label="文章目錄">${IT ? '<a href="#overview">行程一覽</a>' : ''}${S.map(([id, label]) => `<a href="#${id}">${esc(label)}</a>`).join('')}${isTravel(g) ? '<a href="#plan">出發前</a>' : ''}${g.nearby ? '<a href="#nearby">周邊推薦</a>' : ''}${g.book ? `<a href="#book">${esc(g.book.label || '怎麼訂')}</a>` : ''}<a href="#faq">常見問題</a></nav>`;
  const off = IT ? 1 : 0;
  const overview = IT ? `<section id="overview" data-editorial-section><p class="section-label">01・行程一覽</p><h2>${esc(g.timeline.h2)}</h2>${g.timeline.intro || ''}${g.timeline.days.map(([day, items, figures]) => `<div class="itinerary-day"><h3>${esc(day)}</h3><ol class="itinerary-timeline">${items.map(([t, what, href]) => `<li><span class="itinerary-time">${esc(t)}</span><span class="itinerary-what">${href ? `<a href="${attr(href)}">${esc(what)}</a>` : esc(what)}</span></li>`).join('')}</ol>${figures || ''}</div>`).join('')}</section>` : '';
  const nearby = g.nearby ? `<section id="nearby" data-editorial-section><p class="section-label">${String(S.length + off + 1).padStart(2, '0')}・周邊推薦</p><h2>${esc(g.nearby.h2)}</h2>${g.nearby.intro || ''}<ul class="itinerary-nearby">${g.nearby.items.map(([name, what]) => `<li><strong>${esc(name)}</strong><span>${esc(what)}</span></li>`).join('')}</ul></section>` : '';
  const book = g.book ? `<section id="book" data-editorial-section><p class="section-label">${String(S.length + off + (g.nearby ? 2 : 1)).padStart(2, '0')}・${esc(g.book.label || '怎麼訂')}</p><h2>${esc(g.book.h2)}</h2>${g.book.intro || ''}<ul class="itinerary-book">${g.book.links.map(([label, href, note]) => `<li><a href="${attr(href)}" target="_blank" rel="${AFF_REL}">${esc(label)} ↗</a>${note ? `<span>${esc(note)}</span>` : ''}</li>`).join('')}</ul>${(g.book.codes || []).length ? `<div class="itinerary-codes">${g.book.codes.map(([code, what]) => what.includes(code) ? `<p>${esc(what).replace(esc(code), `<b>${esc(code)}</b>`)}</p>` : `<p><strong>${esc(code)}</strong>${esc(what)}</p>`).join('')}</div>` : ''}</section>` : '';
  // 旅遊文：地址、交通、營業與票價摘要放在 FAQ 前，連 Google 地圖、官網與遠行所台灣專頁。
  const P = g.place || {};
  const plan = isTravel(g) ? `<section id="plan" data-editorial-section><p class="section-label">${n(S.length)}・出發前</p><h2>出發前看一下</h2><dl class="guide-facts">${P.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><p class="guide-plan-links"><a href="${attr(mapsUrl(P.mapsQuery))}" target="_blank" rel="noopener noreferrer">Google 地圖 ↗</a>${P.officialUrl ? `<a href="${attr(P.officialUrl)}" target="_blank" rel="noopener noreferrer">官方網站 ↗</a>` : ''}<a href="/trip/taiwan/">更多台灣親子景點 →</a></p><p class="guide-aff-note">${P.note ? esc(P.note) : `營業時間和票價是 ${esc(P.checkedOn)} 對照官網整理。`}</p></section>` : '';
  const faq = `<section id="faq" data-editorial-section><p class="section-label">${n(S.length + (isTravel(g) ? 1 : 0) + off + (g.nearby ? 1 : 0) + (g.book ? 1 : 0))}・常見問題</p><h2>常見問題</h2>${g.faq.map(([q, a, html]) => `<details><summary>${esc(q)}</summary><p>${html || esc(a)}</p></details>`).join('')}</section>`;
  const related = (g.related || []).length ? `<section id="series" data-editorial-section><p class="section-label">延伸閱讀</p><h2>接著讀</h2><ul class="guide-related">${g.related.map(([href, t]) => `<li><a href="${attr(href)}">${esc(t)}</a></li>`).join('')}</ul></section>` : '';
  // 每篇指南底部都放 LINE 開團提醒（Hiram 12/09：聯盟連結和「加入 LINE 社群，關注下次的開團」並列）；floating-offer.js 讓它在讀到一半時浮起來。
  const offer = `<section id="offer" class="purchase" data-editorial-section><p class="section-label">開團提醒</p><h2>想等我們下一次開團？</h2><p>${hasAff(g) ? '現在想訂，可以用上面的連結；想等我們開團，加入我們的 LINE 社群，關注下次的開團，開團時第一時間通知你。' : '我們會把用過、覺得值得的東西整理成團購。加入 LINE 社群，開團時第一時間通知你；也可以先到買物社看現在正在開團的好物。'}</p><a class="line-notify" href="${LINE_COMMUNITY}" target="_blank" rel="noopener noreferrer" data-line-notify="guide_offer" data-line-product="${attr(g.slug)}">開團通知我・加入 LINE<span aria-hidden="true">↗</span></a>${hasAff(g) ? '' : '<a class="offer-link" href="/#catalog">看正在開團的好物 ↗</a>'}</section>`;
  const canonical = ORIGIN + url(g);
  const titleTag = `${g.title}｜鷹家選物誌`;
  const ld = {'@context': 'https://schema.org', '@graph': [
    {'@type': 'Article', headline: g.title, description: g.desc, image: [ORIGIN + coverPath(g)], datePublished: published(g), dateModified: modified(g), inLanguage: 'zh-Hant-TW',
      author: {'@type': 'Organization', name: '鷹式一家', url: ORIGIN + '/'}, publisher: {'@type': 'Organization', '@id': ORIGIN + '/#organization', name: '鷹式一家', url: ORIGIN + '/'},
      mainEntityOfPage: canonical, isAccessibleForFree: true, keywords: g.keywords},
    {'@type': 'BreadcrumbList', itemListElement: [
      {'@type': 'ListItem', position: 1, name: '鷹家買物社', item: ORIGIN + '/'},
      {'@type': 'ListItem', position: 2, name: '鷹家選物誌', item: ORIGIN + '/blog/'},
      {'@type': 'ListItem', position: 3, name: g.title, item: canonical}]}]};
  return `<!doctype html>
<html lang="zh-Hant-TW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="index,follow,max-image-preview:large"><title>${esc(titleTag)}</title><meta name="description" content="${attr(g.desc)}"><link rel="canonical" href="${canonical}"><meta property="og:type" content="article"><meta property="og:title" content="${attr(titleTag)}"><meta property="og:description" content="${attr(g.desc)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${ORIGIN + coverPath(g)}"><meta property="og:image:width" content="1600"><meta property="og:image:height" content="1000"><meta property="og:image:alt" content="${attr(coverAlt(g))}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${attr(g.title)}"><meta name="twitter:description" content="${attr(g.desc)}"><meta name="twitter:image" content="${ORIGIN + coverPath(g)}"><link rel="stylesheet" href="/product-content.css?v=20260911-video-poster-${g.slug}"><link rel="stylesheet" href="/articles/article.css?v=20261211-h1wrap"><link rel="stylesheet" href="/release.css"><link rel="stylesheet" href="/blog/journal-nav.css?v=20261125-g"><link rel="stylesheet" href="/blog/reading-nav.css?v=20261125-ticks"><link rel="stylesheet" href="/content-hubs.css"><link rel="stylesheet" href="/blog/article-toc.css?v=20261201-kr"><link rel="stylesheet" href="${GUIDES_CSS}"><script defer src="/product-content.js?v=20260911-video-poster-${g.slug}"></script><script defer src="/articles/floating-offer.js"></script><script defer src="/site-runtime.js"></script><script defer src="/blog/journal-nav.js?v=20260910-2"></script><script defer src="/blog/reading-nav.js?v=20261125-ticks"></script><script type="application/ld+json">${JSON.stringify(ld).replaceAll('<', '\\u003c')}</script></head>
<body class="guide-article" data-article-key="${g.slug}" data-reading-nav-instant><a class="skip" href="#article">跳到文章</a><div class="journal-chrome"><header class="masthead"><a class="brand" href="/blog/" aria-label="鷹家選物誌，返回首頁"><span class="sr-only">鷹家選物誌</span><img src="/assets/editorial/eaglish-journal-wordmark-v1.svg" width="420" height="100" alt="" aria-hidden="true"></a><a href="/blog/">回到選物誌 ↗</a></header></div>
<main id="article" class="article-layout"><article><div class="article-body">
<section class="opening" id="intro" data-editorial-section data-answer-block>
<p class="guide-crumb">${isTrip(g) ? `<a href="${attr((g.crumb || [])[0] || '/trip/taiwan/')}">${esc((g.crumb || [])[1] || '遠行所・台灣')}</a> › ${esc(g.county)}` : `<a href="/blog/#guides">知識指南</a> › ${esc(g.subcat)}`}</p><p class="eyebrow">${esc(g.eyebrow)}</p>
<h1>${g.h1}</h1>
<p class="byline">鷹式一家｜${esc(g.meta)}｜${bylineDate(g)}</p>
<div class="answer">${g.answer}</div><img class="article-cover" src="${coverPath(g)}" alt="${attr(coverAlt(g))}" width="1600" height="1000" fetchpriority="high">
</section>
${toc}
${overview}
${sections}

${plan}${nearby}${book}
${faq}
${offer}
${related}${disclosureText(g) ? `\n<p class="itinerary-disclosure">${esc(disclosureText(g))}</p>` : ''}
</div></article></main>
</body></html>
`;
}

function coverSource(g) {
  return `<!doctype html><html lang="zh-Hant-TW"><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>${esc(g.slug)} 封面原稿</title><style>*{box-sizing:border-box}body{margin:0}p,h1{margin:0}
.stage{position:relative;width:1600px;height:1000px;overflow:hidden;background:#faf9f3;font-family:"Noto Serif CJK TC","Noto Serif TC","Songti TC",serif;color:#333b32}
.photo{position:absolute;inset:0}.photo img{width:100%;height:100%;object-fit:cover;display:block}
.card{position:absolute;left:56px;bottom:56px;max-width:720px;background:rgba(250,249,243,.96);padding:36px 44px 38px;border-left:8px solid #36594f}
.brand{font:600 26px "Noto Serif CJK TC",serif;letter-spacing:.2em;color:#9a654c;margin-bottom:14px}
h1{font-size:84px;font-weight:600;line-height:1.18;letter-spacing:.02em}
h1 small{display:block;font-size:38px;color:#36594f;font-weight:600;letter-spacing:.06em;margin-bottom:8px}
.sub{font:500 30px/1.5 "Noto Sans CJK TC","Noto Sans TC",sans-serif;margin-top:16px;color:#646b60}
.is-plain .card{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);padding:0;border:0}
.card.at-right{left:auto;right:56px}
.is-split{background:#f4f1ea}.is-split .photo{inset:0 auto 0 0;width:1040px;display:flex;align-items:center;padding:40px}.is-split .photo img{height:auto;object-fit:contain;border-radius:18px}
.is-split .card{left:auto;right:48px;top:50%;bottom:auto;transform:translateY(-50%);max-width:500px}.is-split h1{font-size:76px}
</style><div class="stage${g.cover.plain ? ' is-plain' : ''}${g.cover.split ? ' is-split' : ''}"><div class="photo"><img src="${g.cover.photo.startsWith(`/assets/guides/${g.slug}/`) ? g.cover.photo.split('/').pop() : g.cover.photo.startsWith('/trip/') ? '../../..' + g.cover.photo : '../../' + g.cover.photo.split('/').slice(2).join('/')}" alt="" style="object-position:${g.cover.position || '50% 50%'}"></div><div class="card${g.cover.cardRight ? ' at-right' : ''}"><p class="brand">${isTrip(g) ? '鷹家遠行所' : '鷹家選物誌'}</p><h1><small>${esc(g.cover.kicker)}</small>${g.cover.title}</h1><p class="sub">${esc(g.cover.sub)}</p></div></div></html>
`;
}

async function renderCovers() {
  const {createRequire} = await import('node:module');
  const {chromium} = createRequire(import.meta.url)('playwright');
  const sharp = (await import('sharp')).default;
  const browser = await chromium.launch();
  for (const g of GUIDES) {
    const src = `assets/guides/${g.slug}/cover-source.html`;
    write(src, coverSource(g));
    const pg = await browser.newPage({viewport: {width: 1600, height: 1000}, deviceScaleFactor: 1});
    await pg.goto('file://' + root + src); await pg.waitForTimeout(600);
    const png = await pg.screenshot({clip: {x: 0, y: 0, width: 1600, height: 1000}});
    await pg.close();
    await sharp(png).webp({quality: 82}).toFile(root + coverPath(g).slice(1));
    for (const w of [480, 960]) await sharp(png).resize(w).webp({quality: 80}).toFile(root + coverPath(g).slice(1).replace('.webp', `-${w}.webp`));
  }
  await browser.close();
}

function registerArticles() {
  const path = 'config/content-articles.json';
  const d = JSON.parse(read(path)), box = d.articles || d;
  for (const g of GUIDES) box[g.slug] = {mode: 'explainer', intent: `Migrated guide (${g.subcat}): ${g.keywords.slice(0, 3).join(', ')}`,
    title: g.title, description: g.desc, image: coverPath(g), alt: coverAlt(g), productNames: [], cluster: isTrip(g) ? 'travel' : 'family',
    relatedArticles: (g.related || []).filter(([h]) => h.startsWith('/blog/')).map(([h]) => h.split('/').filter(Boolean).pop()).filter(s => s !== g.slug),
    publicationState: 'published', datePublished: published(g), dateModified: modified(g), datePrepared: published(g)};
  write(path, JSON.stringify(d, null, 2) + '\n');
}
const IT_LABEL = g => isItinerary(g) ? '閱讀組合行程' : isPicks(g) ? '閱讀選購比較' : '閱讀知識指南';
function registerCards() {
  const path = 'blog/index.html';
  let s = read(path);
  s = s.replace(/\n?\s*<article class="article-card" data-article="[a-z0-9-]+" data-guide-subcat="[^"]*"[\s\S]*?<\/article>/g, '');
  const card = g => `
        <article class="article-card" data-article="${g.slug}" data-guide-subcat="${attr(g.subcat)}" data-content-kind="explainer" data-category="${attr(g.category || '母嬰')}" data-prepared="${published(g)}" data-published="${published(g)}" data-state="journal">
          <a class="card-image" href="${url(g)}"><img src="${coverPath(g)}" width="1600" height="1000" alt="${attr(coverAlt(g))}" loading="lazy" decoding="async" fetchpriority="low" srcset="${coverPath(g).replace('.webp', '-480.webp')} 480w, ${coverPath(g).replace('.webp', '-960.webp')} 960w, ${coverPath(g)} 1600w" sizes="(max-width:700px) 90vw, 45vw"></a>
          <div class="card-copy"><div class="card-meta"><span data-status>${IT_LABEL(g)}</span><span>${isTrip(g) ? `遠行所・${esc(g.county)}` : `育兒知識・${esc(g.subcat)}`}</span></div><h3><a href="${url(g)}">${esc(g.title)}</a></h3><p>${esc(g.excerpt)}</p><div class="card-actions"><a class="read" href="${url(g)}">${esc(g.readLabel)}</a></div></div>
        </article>`;
  const anchor = s.search(/\n\s*<article class="article-card" data-article="insta360-ezway"/);
  if (anchor < 0) throw Error('blog/index.html: insertion anchor (insta360-ezway card) not found');
  s = s.slice(0, anchor) + GUIDES.map(card).join('') + s.slice(anchor);
  write(path, s);
}
function registerCovers() {
  const path = 'config/blog-cover-identities.json';
  const d = JSON.parse(read(path));
  const reviewPath = 'docs/guides/cover-review.json';
  const review = existsSync(root + reviewPath) ? JSON.parse(read(reviewPath)) : {};
  for (const g of GUIDES) {
    const image = coverPath(g), source = `/assets/guides/${g.slug}/cover-source.html`;
    if (!existsSync(root + image.slice(1))) throw Error(`guides: ${g.slug} 沒有封面，先跑 --covers`);
    const imageSha256 = sha(image), r = review[g.slug];
    d.articles[url(g)] = {identity: g.identity, image, imageSha256, source, sourceSha256: sha(source),
      review: r && r.imageSha256 === imageSha256 ? r : {identityVisible: false, realPhotoPreserved: false, imageSha256: '', viewportWidths: [], mobileCardLegible: false}};
  }
  write(path, JSON.stringify(d, null, 2) + '\n');
}

// 測試會 import 這支腳本取 page／checkModified，直接執行時才寫檔。
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const today = taipeiToday();
  for (const g of GUIDES) checkGuide(g, today);
  if (process.argv.includes('--covers')) await renderCovers();
  for (const g of GUIDES) write(`blog/${g.slug}/index.html`, page(g));
  registerArticles(); registerCards(); registerCovers();
  console.log(`[guides] ${GUIDES.length} pages: ${GUIDES.map(g => g.slug).join(', ')}`);
}

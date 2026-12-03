import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {createRequire} from 'node:module';
import {readSnapshot,snapshotCards} from './catalog-snapshot.mjs';
import {renderHomepageTravelEntry} from './homepage-travel-entry.mjs';
const require=createRequire(import.meta.url),{catalog,escape}=require('../product-content.js');
const root = new URL('../', import.meta.url);
const release = '20261021-calendar-g1';
// 20261202-content-line：內容線改到三站同一條 1180 線（Hiram 2026-12-02 選 A）。
const productMediaRelease = '20261202-content-line';
const designScriptRelease = '20261125-upcoming';
// catalog-core.js decides open/upcoming for the home page and /calendar/; bumped so LINE and phones drop the cached copy (GB-015-6).
const catalogCoreRelease = '20261129-guozi';
const campaignBannersRelease = '20261108-luna-link';
// First-visit「你想找什麼？」guide (Hiram 2026-11-10).
const welcomeGuideRelease = '20261112-design-align';
// welcome-guide.css 另有版號：鷹家日常入口框對齊 1180 線（2026-12-02）。
const welcomeGuideStyleRelease = '20261202-content-line';
// permanent-offers.js learned percentage discounts (Jowua 95折); an old cached copy would reject the registry.
const permanentOffersRelease = '20261116-jowua-percent';
let html = readFileSync(new URL('design/index.html', root), 'utf8');
const firstPick=Object.entries(catalog).filter(([,item])=>item.article&&item.image&&item.title&&/^\d{4}-\d{2}-\d{2}$/.test(item.published||''))
  .sort((a,b)=>b[1].published.localeCompare(a[1].published))[0];
if(!firstPick)throw Error('Missing editorial first pick');
const [pickKey,pick]=firstPick;
const pickTitle=pick.readingTitle||pick.title;
const pickAlt=pick.coverAlt||`${pick.brands?.[0]||'選物文章'}：${pick.title}`;
const staticPick=`<article class="hero-slide is-active" data-pick-key="${escape(pickKey)}" aria-label="第 1 篇精選文章">
                <a class="hero-image-link" href="${escape(pick.article)}" aria-label="閱讀：${escape(pickTitle)}">
                  <img src="${escape(pick.image)}" alt="${escape(pickAlt)}" fetchpriority="high" width="1600" height="1000" />
                </a>
                <div class="hero-caption" aria-hidden="true"><strong>${escape(pickTitle)}</strong></div>
                <span class="photo-index">EDITOR'S PICK / 01</span>
              </article>`;
html=html.replace(/<article class="hero-slide is-active"[\s\S]*?<\/article>/,staticPick);
// The journal's campaign banner (blog/journal-home.js) starts from the same newest pick as its no-JS slide,
// on every width, then swaps in the open campaigns once the Sheet loads.
const journalPath=new URL('blog/index.html',root),journal=readFileSync(journalPath,'utf8');
// Hiram 2026-11-29：「在選物誌裡面先把kidsread固定在hero banner第一個」——選物誌的靜態第一張固定是 KidsRead 指南（買物社首頁仍是最新一篇）。
const journalPinKey='kidsread',journalPin=catalog[journalPinKey];
if(!journalPin?.image||!(journalPin.article||journalPin.contentUrl))throw Error('Missing pinned journal pick: '+journalPinKey);
const journalPinTitle='KidsRead 點讀筆完整指南：幾歲開始、怎麼選、這次有哪些點讀教材';
const journalPick=`<article class="hero-slide is-active" data-pick-key="${escape(journalPinKey)}" aria-label="第 1 篇精選文章">
                <a class="hero-image-link" href="${escape(journalPin.article||journalPin.contentUrl)}" aria-label="閱讀：${escape(journalPinTitle)}">
                  <img src="${escape(journalPin.image)}" alt="${escape(journalPin.coverAlt||journalPinTitle)}" loading="eager" fetchpriority="high" decoding="async" width="1600" height="1000" />
                </a>
                <div class="hero-caption" aria-hidden="true"><strong>${escape(journalPinTitle)}</strong></div>
                <span class="photo-index">EDITOR'S PICK / 01</span>
              </article>`;
if(!/<article class="hero-slide is-active"[\s\S]*?<\/article>/.test(journal))throw Error('Journal hero slide missing');
writeFileSync(journalPath,journal.replace(/<article class="hero-slide is-active"[\s\S]*?<\/article>/,journalPick.replace(/\n {16}/g,'\n          ').replace(/\n {14}<\/article>/,'\n        </article>')));
html = html.replace('lang="zh-Hant-TW"', 'lang="zh-Hant-TW"')
  .replace(/<title>[^<]*<\/title>/, `<title>鷹式一家團購｜鷹家買物社：當期開團、折扣碼與選物誌</title>`)
  .replace('<span class="sr-only">把喜歡的日常帶回家</span>', '<span class="sr-only">鷹式一家團購：把喜歡的日常帶回家</span>')
  .replace('content="noindex,nofollow"', 'content="index,follow,max-image-preview:large"')
  .replace(/<div class="preview-strip">[\s\S]*?<\/div>/, '')
  .replace('href="./" class="logo"', 'href="/" class="logo"')
  .replaceAll('href="./', 'href="/design/')
  .replaceAll('src="./', 'src="/design/')
  .replace(/content="從餐桌、居家到旅行，跟著鷹式一家發現生活選物、當期團購與真實使用筆記。"/,
    'content="鷹式一家 Eaglish Family 官方團購網站。看當期開團、團購行事曆、常駐折扣碼，以及鷹家親自用過的選物誌與親子旅行指南，從餐桌好食到居家生活與旅行選物。"')
  // The source file wraps this tag over three lines; keep it on one line so a plain-text check (grep, curl) finds it.
  .replace(/<meta\s+name="description"\s+content="([^"]*)"\s*\/>/, '<meta name="description" content="$1">')
  .replace('</head>', `<link rel="canonical" href="https://www.eaglish.store/">
    <meta name="google-site-verification" content="FdPBW_xSaPXriw8r-beUzCvUXbh0J4BqT-0ADmKbdSY">
    <meta property="og:site_name" content="鷹家買物社">
    <meta property="og:title" content="鷹式一家團購｜鷹家買物社：當期開團、折扣碼與選物誌">
    <meta property="og:description" content="鷹式一家 Eaglish Family 官方團購網站。看當期開團、團購行事曆、常駐折扣碼，以及鷹家親自用過的選物誌與親子旅行指南，從餐桌好食到居家生活與旅行選物。">
    <meta property="og:url" content="https://www.eaglish.store/">
    <meta property="og:type" content="website">
    <meta property="og:locale" content="zh_TW">
    <meta property="og:image" content="https://www.eaglish.store/assets/og/eaglish-share-1200x630.png">
    <link rel="icon" href="/icons/favicon.svg" type="image/svg+xml">
    <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
    <link rel="manifest" href="/icons/site.webmanifest">
    <meta name="agd-partner-manual-verification">
    <script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":"https://www.eaglish.store/#organization","name":"鷹家買物社","alternateName":["鷹式一家","Eaglish Family"],"url":"https://www.eaglish.store/","logo":"https://www.eaglish.store/logo-eaglish-text.png","sameAs":["https://www.facebook.com/eaglish.family/","https://www.instagram.com/eaglish.fam/","https://www.youtube.com/@eaglish.family","https://www.tiktok.com/@eaglish.family/"]},{"@type":"WebSite","@id":"https://www.eaglish.store/#website","url":"https://www.eaglish.store/","name":"鷹家買物社","alternateName":["鷹式一家團購","鷹式一家","Eaglish Family"],"inLanguage":"zh-Hant-TW","publisher":{"@id":"https://www.eaglish.store/#organization"}}]}</script>
  </head>`);
html=html.replace(/<!-- travel-entry:start -->[\s\S]*?<!-- travel-entry:end -->/,renderHomepageTravelEntry());
if(!html.includes('id="travel-entry"'))throw Error('Homepage travel entry insertion failed');
const snapshot=readSnapshot();
html=html.replace('正在讀取最新團購…','商品選購目錄')
 .replace('<div class="product-grid" id="products" aria-busy="true">\n            <div class="loading">正在為你整理今天的好物…</div>\n          </div>',`<div class="product-grid" id="products" aria-busy="false" data-snapshot-date="${snapshot.observedAt.slice(0,10)}">${snapshotCards(snapshot)}</div>`)
 .replace('<p class="source-status" id="source-status" aria-live="polite"></p>',`<p class="source-status" id="source-status" aria-live="polite">先閱讀商品介紹與選購筆記；即時開團狀態載入後更新。目錄整理：${snapshot.observedAt.slice(0,10)}。</p>`);
if(!html.includes('data-snapshot-card'))throw Error('Homepage snapshot insertion failed');
html = html.replace(/((?:src|href)="\/[^"]+\.(?:js|css))(?:\?[^"]*)?"/g, '$1?v=' + release + '"');
html = html.replace(`src="/design/design.js?v=${release}"`, `src="/design/design.js?v=${designScriptRelease}"`);
html = html.replace(`src="/design/catalog-core.js?v=${release}"`, `src="/design/catalog-core.js?v=${catalogCoreRelease}"`);
html = html.replace(`src="/design/campaign-banners.js?v=${release}"`, `src="/design/campaign-banners.js?v=${campaignBannersRelease}"`);
html = html.replace(`src="/design/permanent-offers.js?v=${release}"`, `src="/design/permanent-offers.js?v=${permanentOffersRelease}"`);
html = html.replace(`src="/design/welcome-guide.js?v=${release}"`, `src="/design/welcome-guide.js?v=${welcomeGuideRelease}"`)
  .replace(`href="/design/welcome-guide.css?v=${release}"`, `href="/design/welcome-guide.css?v=${welcomeGuideStyleRelease}"`);
// Hiram 2026-12-02 ADH travel rail: its own version so phones drop the old two-card styles.
html = html.replace(`href="/design/travel-entry.css?v=${release}"`, 'href="/design/travel-entry.css?v=20261202-rail"')
  .replace(`src="/design/travel-entry.js?v=${release}"`, 'src="/design/travel-entry.js?v=20261202-rail"');
for (const file of ['design.css','mobile-grid.css','complete-content.css']) {
  html = html.replace(`href="/design/${file}?v=${release}"`, `href="/design/${file}?v=${productMediaRelease}"`);
}
if (html.includes('noindex') || html.includes('獨立設計提案') || !html.includes('id="original-notice"')) throw Error('Invalid production homepage');
writeFileSync(new URL('index.html', root), html.replace(/[ \t]+$/gm, ''));
console.log('Built production homepage from design/index.html');

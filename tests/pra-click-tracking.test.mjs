// PR-A click tracking (spec 2026-12-03 §6 step 1): outbound_travel_click on /blog/, join_line_click
// source_surface, calendar_card_click and lead_cta_click skeletons, and outbound_groupbuy_click untouched.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {extname, resolve} from 'node:path';
import vm from 'node:vm';
import {loadBrowserRuntime} from './browser-runtime.mjs';

const root = resolve(import.meta.dirname, '..');
const read = file => readFileSync(resolve(root, file), 'utf8');
const source = read('site-runtime.js');

// The production runtime in a VM, with anchors described by the selectors they sit inside.
function runtime({path = '/', hostname = 'www.eaglish.store', breadcrumbs = []} = {}) {
  const listeners = {};
  const context = {
    URL,
    location: {hostname, pathname: path, origin: `https://${hostname}`, href: `https://${hostname}${path}`},
    navigator: {},
    document: {
      referrer: '', head: {append() {}}, createElement: () => ({}),
      querySelector: () => null,
      querySelectorAll: () => breadcrumbs.map(data => ({textContent: JSON.stringify(data)})),
      addEventListener(name, handler) { (listeners[name] ??= []).push(handler); },
    },
  };
  context.window = context;
  vm.createContext(context);
  vm.runInContext(source, context);
  const events = () => [...(context.dataLayer || [])].filter(row => row[0] === 'event').map(row => [row[1], {...row[2]}]);
  const click = (href, matches = {}, {attributes = {}, text = 'Link'} = {}) => {
    const a = {
      href, textContent: text, getAttribute: name => name === 'href' ? href : attributes[name] ?? null,
      hasAttribute: name => name in attributes, classList: {contains: () => false},
      closest: selector => matches[selector] || null,
    };
    const target = {closest: selector => selector === 'a' ? a : matches[selector] || null};
    for (const handler of listeners.click) handler({target});
  };
  return {context, events, click};
}

// 同一個目的地在文中可以出現不只一次（Elio 單 7608055256：首次提及處也放連結），這裡比的是不重複的三個聯盟目的地。
const leofooLinks = [...new Set([...read('blog/leofoo/index.html').matchAll(/<a href="(https:\/\/[^"]*(?:agoda|klook|kkday)\.com[^"]*)"[^>]*rel="sponsored nofollow noopener"/g)]
  .map(match => match[1].replaceAll('&amp;', '&')))];

test('/blog/leofoo/ Agoda, Klook and KKday links each send one outbound_travel_click with their provider', () => {
  assert.equal(leofooLinks.length, 3, 'the article keeps its three affiliate destinations');
  const r = runtime({path: '/blog/leofoo/'});
  for (const href of leofooLinks) r.click(href);
  const events = r.events();
  assert.deepEqual(events.map(([name]) => name), ['outbound_travel_click', 'outbound_travel_click', 'outbound_travel_click']);
  assert.deepEqual(events.map(([, data]) => data.provider), ['agoda', 'klook', 'kkday']);
  for (const [[, data], href] of events.map((event, i) => [event, leofooLinks[i]])) {
    assert.deepEqual(data, {
      country_id: 'unknown', provider: data.provider, destination_host: new URL(href).hostname,
      source_surface: 'blog_article_inline', article_slug: 'leofoo', transport_type: 'beacon',
    });
    assert.doesNotMatch(JSON.stringify(data), /aid=|cid=|43858|22159|1957330/, 'no affiliate IDs or query in the event');
  }
});

test('blog affiliate detection is by host only: look-alike hosts and other pages send nothing', () => {
  const r = runtime({path: '/blog/leofoo/'});
  for (const href of ['https://not-klook.com/', 'https://klook.com.evil.test/', 'https://evil.test/www.agoda.com', 'https://example.com/?ref=kkday.com']) r.click(href);
  assert.equal(r.events().length, 0);
  // /blog/ 只收規格三家（Mufasa 12/03 讀版）：Skyscanner 在 /blog/ 不送，/trip/ 照舊送且保留原 source_surface
  r.click('https://www.skyscanner.com.tw/');
  assert.equal(r.events().length, 0, 'skyscanner on /blog/ sends nothing');
  const trip = runtime({path: '/trip/guides/cebu-bohol-with-kids/'});
  trip.click('https://www.skyscanner.com.tw/');
  assert.equal(trip.events().length, 1, 'skyscanner on /trip/ still sends');
  assert.equal(trip.events()[0][1].provider, 'skyscanner');
  assert.equal(trip.events()[0][1].source_surface, 'travel_article');
  r.click('https://affiliate.klook.com/redirect?aid=43858');
  assert.equal(r.events()[0][1].provider, 'klook');
  // The shop and shopping guides keep sending no travel event, as before.
  for (const path of ['/', '/guides/', '/calendar/']) {
    const page = runtime({path});
    page.click(leofooLinks[0]);
    assert.equal(page.events().length, 0, path);
  }
});

test('/trip/ outbound_travel_click keeps every existing value and only gains article_slug', () => {
  const thailand = [{'@type': 'BreadcrumbList', itemListElement: [{item: 'https://www.eaglish.store/trip/thailand/'}]}];
  const cases = [
    // [page, link, selectors around the link, the payload main 3d3a800 sends]
    ['/trip/guides/bangkok-with-kids/', 'https://www.klook.com/zh-TW/activity/357-sea-life-bangkok/?aid=43858', {},
      {country_id: 'thailand', provider: 'klook', destination_host: 'www.klook.com', source_surface: 'travel_article', transport_type: 'beacon'}, 'bangkok-with-kids'],
    ['/trip/', 'https://www.kkday.com/zh-tw/product/2735?cid=22159', {'[data-offer-country]': {dataset: {offerCountry: 'thailand'}}},
      {country_id: 'thailand', provider: 'kkday', destination_host: 'www.kkday.com', source_surface: 'travel_home_offer', transport_type: 'beacon'}, ''],
    ['/trip/guides/cebu-bohol-with-kids/', 'https://www.skyscanner.com.tw/', {'[data-country]': {dataset: {country: 'philippines'}}},
      {country_id: 'philippines', provider: 'skyscanner', destination_host: 'www.skyscanner.com.tw', source_surface: 'travel_article', transport_type: 'beacon'}, 'cebu-bohol-with-kids'],
    ['/trip/japan/', 'https://www.agoda.com/partners/partnersearch.aspx?cid=1957330', {},
      {country_id: 'japan', provider: 'agoda', destination_host: 'www.agoda.com', source_surface: 'travel_article', transport_type: 'beacon'}, 'japan'],
  ];
  for (const [path, href, matches, before, slug] of cases) {
    const r = runtime({path, breadcrumbs: path.includes('bangkok') ? thailand : []});
    r.click(href, matches);
    const events = r.events();
    assert.equal(events.length, 1, path);
    const [name, data] = events[0];
    assert.equal(name, 'outbound_travel_click');
    const {article_slug: articleSlug, ...rest} = data;
    assert.deepEqual(rest, before, path);
    assert.equal(articleSlug, slug, path);
  }
});

test('outbound_groupbuy_click still fires once per click with the same parameters', () => {
  const r = runtime({path: '/blog/atojet/'});
  const outbound = {dataset: {
    outboundProductId: 'atojet-home-shower', outboundProductName: 'Atojet 濾芯蓮蓬頭', outboundGroupType: 'limited',
    outboundSourceSurface: 'blog_inline_cta', outboundArticleSlug: 'atojet', outboundCampaignKey: '2026-12-10',
    outboundLegacyEvent: 'click_group_from_blog',
  }};
  r.click('https://gbf.tw/atojet?utm_source=eaglish&utm_medium=groupbuy', {'[data-outbound-product-id]': outbound}, {text: '前往團購'});
  const events = r.events();
  assert.deepEqual(events.map(([name]) => name), ['outbound_groupbuy_click', 'click_group_from_blog']);
  assert.deepEqual(events[0][1], {
    product_id: 'atojet-home-shower', product_name: 'Atojet 濾芯蓮蓬頭', group_type: 'limited', source_surface: 'blog_inline_cta',
    article_slug: 'atojet', vendor_key: 'gbf.tw', cta_label: '前往團購', campaign_key: '2026-12-10',
    destination_host: 'gbf.tw', event_category: 'conversion', transport_type: 'beacon',
  });
  // Buttons the page script handles itself (data-buy-key) are still left to that script.
  r.click('https://gbf.tw/atojet', {}, {attributes: {'data-buy-key': 'atojet'}});
  assert.equal(r.events().length, 2);
});

test('join_line_click always names its surface and each LINE join also sends lead_cta_click', () => {
  const r = runtime({path: '/blog/atojet/'});
  const line = 'https://line.me/ti/g2/YOQM0ZQlrN3jj_R5BP4W-hnxE3Ij1005VxJT7w';
  r.click(line, {'[data-line-notify]': {dataset: {lineNotify: 'article_key_facts', lineProduct: 'Atojet 濾芯蓮蓬頭'}}});
  assert.deepEqual(r.events(), [
    ['join_line_click', {source_surface: 'article_key_facts', group_name: 'Atojet 濾芯蓮蓬頭', transport_type: 'beacon'}],
    ['lead_cta_click', {channel: 'line', source_surface: 'article_key_facts', article_slug: 'atojet', transport_type: 'beacon'}],
  ]);
  // A link built without a surface used to send an empty source_surface.
  const empty = runtime({path: '/'});
  empty.click(line, {'[data-line-notify]': {dataset: {lineNotify: ''}}});
  assert.equal(empty.events()[0][1].source_surface, 'home');
  // The calendar's own 「加入 LINE 社群」 button: a LINE join and a lead, and its click_social is kept.
  const calendar = runtime({path: '/calendar/'});
  calendar.click(line);
  assert.deepEqual(calendar.events().map(([name, data]) => [name, data.source_surface || data.social_platform]), [
    ['join_line_click', 'calendar_page'], ['lead_cta_click', 'calendar_page'], ['click_social', 'line.me'],
  ]);
  // The footer social list stays a social click only.
  const footer = runtime({path: '/'});
  footer.click(line, {'.social-links': {}});
  assert.deepEqual(footer.events().map(([name]) => name), ['click_social']);
});

test('new event helpers carry the spec parameters and reject incomplete calls', () => {
  const {context, events} = runtime({path: '/calendar/'});
  const api = context.SiteAnalytics;
  assert.equal(api.calendarCardClick({
    cardGroup: 'closing', cardPosition: 2, ctaType: 'read', productId: 'atojet-home-shower', productName: 'Atojet 濾芯蓮蓬頭',
    articleSlug: 'atojet', campaignKey: '2026-12-05', daysToEnd: 2,
  }), true);
  assert.equal(api.calendarCardClick({cardGroup: 'evergreen', cardPosition: 1, ctaType: 'remind', productId: 'jowua', productName: 'Jowua', campaignKey: 'evergreen'}), true);
  assert.equal(api.calendarCardClick({cardGroup: 'open', cardPosition: 1, ctaType: 'buy', productId: 'x', productName: 'X'}), false, 'buying stays outbound_groupbuy_click');
  assert.equal(api.calendarCardClick({cardGroup: 'open', cardPosition: 0, ctaType: 'read', productId: 'x'}), false);
  assert.equal(api.leadCtaClick({channel: 'line', sourceSurface: 'calendar_footer'}), true);
  assert.equal(api.leadCtaClick({channel: 'email', sourceSurface: 'article_footer', articleSlug: 'leofoo'}), true);
  assert.equal(api.leadCtaClick({channel: 'fax', sourceSurface: 'home'}), false);
  assert.equal(api.leadCtaClick({channel: 'line'}), false);
  assert.deepEqual(events(), [
    ['calendar_card_click', {card_group: 'closing', card_position: 2, cta_type: 'read', product_id: 'atojet-home-shower', product_name: 'Atojet 濾芯蓮蓬頭',
      article_slug: 'atojet', campaign_key: '2026-12-05', days_to_end: 2, transport_type: 'beacon'}],
    ['calendar_card_click', {card_group: 'evergreen', card_position: 1, cta_type: 'remind', product_id: 'jowua', product_name: 'Jowua',
      article_slug: '', campaign_key: 'evergreen', transport_type: 'beacon'}],
    ['lead_cta_click', {channel: 'line', source_surface: 'calendar_footer', article_slug: '', transport_type: 'beacon'}],
    ['lead_cta_click', {channel: 'email', source_surface: 'article_footer', article_slug: 'leofoo', transport_type: 'beacon'}],
  ]);
  // Preview hosts keep the API but send nothing.
  const preview = runtime({path: '/calendar/', hostname: 'localhost'});
  preview.context.SiteAnalytics.leadCtaClick({channel: 'line', sourceSurface: 'home'});
  assert.equal(preview.context.dataLayer, undefined);
});

test('the article offer button in its LINE state goes through the shared LINE join', () => {
  const code = read('articles/article.js');
  assert.match(code, /window\.SiteAnalytics\?\.joinLine\?\.\(\{sourceSurface:'article_offer',groupName:article\.brands\[0\]\}\)/);
  assert.doesNotMatch(code, /track\?\.\('join_line_click'/);
});

// Real pages in Chromium, served as www.eaglish.store so the production runtime is active; gtag is a stub.
test('in the browser: calendar CTAs, the 去團購 conversion and the travel links send the expected events', {timeout: 90_000}, async t => {
  const browserRuntime = await loadBrowserRuntime();
  if (!browserRuntime) return t.skip('Playwright is unavailable');
  const {chromium, executablePath} = browserRuntime;
  const mime = {'.css': 'text/css', '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2'};
  const fileFor = pathname => {
    let file = resolve(root, `.${decodeURIComponent(pathname)}`);
    if (!file.startsWith(root) || !existsSync(file)) return '';
    if (statSync(file).isDirectory()) file = resolve(file, 'index.html');
    return existsSync(file) ? file : '';
  };
  const header = ['品牌', '商品ID', '連結', '類型', '開團日期', '結束日期', '商品描述', '方案詳情', '圖片網址', '分類'];
  const rows = [
    ['Atojet 濾芯蓮蓬頭', 'atojet-row', 'https://gbf.example/atojet', '短期', '2026-10-15', '2026-10-23', '說明', '', '', '居家'],
    ['開團中商品', 'open-1', 'https://gbf.example/open', '短期', '2026-10-15', '2026-10-30', '說明', '', '', '食品'],
    ['下一檔商品', 'upcoming-1', 'https://gbf.example/upcoming', '短期', '2026-10-28', '2026-11-05', '說明', '', '', '母嬰'],
  ];
  // The Leofoo card only shows 比較三種方案 while its three verified plan rows are open (product-content.js campaignFor).
  const leofooRows = [['六福莊住宿 A｜樂園無限玩', 'https://pse.is/9p7sug'], ['六福莊住宿 B｜經典探險', 'https://pse.is/9p7svd'], ['六福莊住宿 C｜FUN肆玩樂季', 'https://pse.is/9p7svv']]
    .map(([brand, url], i) => [brand, `leofoo-${i}`, url, '短期', '2026-10-02', '2026-10-07', '說明', '', '', '旅遊']);
  const toCsv = list => [header, ...list].map(row => row.map(v => `"${v}"`).join(',')).join('\n');
  const browser = await chromium.launch({headless: true, executablePath});
  t.after(() => browser.close());
  const open = async (path, {time = '2026-10-21T04:00:00Z', csv = toCsv(rows), width = 390} = {}) => {
    const context = await browser.newContext({viewport: {width, height: 900}, serviceWorkers: 'block'});
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.hostname === 'docs.google.com') return route.fulfill({contentType: 'text/csv', body: csv});
      if (url.hostname === 'www.eaglish.store') {
        const file = fileFor(url.pathname);
        return file ? route.fulfill({contentType: mime[extname(file)] || 'application/octet-stream', body: readFileSync(file)}) : route.fulfill({status: 404, body: ''});
      }
      return route.fulfill({status: 204, body: ''});
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.clock.install({time: new Date(time)});
    await page.addInitScript(() => {
      window.dataLayer = [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.sent = [];
      window.open = () => ({opener: null, document: {}, closed: false, location: {replace: url => window.sent.push(url)}, close() { this.closed = true; }});
      // Keep the test on this page: same-tab article links and new-tab affiliate/LINE links do not navigate.
      addEventListener('click', e => { if (e.target.closest('a')) e.preventDefault(); }, true);
    });
    await page.goto(`https://www.eaglish.store${path}`, {waitUntil: 'domcontentloaded'});
    const events = async () => page.evaluate(() => window.dataLayer.filter(row => row[0] === 'event').map(row => [row[1], {...row[2]}]));
    const take = async () => { const list = await events(); await page.evaluate(() => { window.dataLayer.length = 0; }); return list; };
    return {page, context, errors, take};
  };

  // /calendar/
  const calendar = await open('/calendar/');
  const {page} = calendar;
  const atojet = page.locator('[data-group="closing"] .cal-item').first();
  await atojet.waitFor();
  assert.equal(await atojet.locator('h3').innerText(), 'Atojet 濾芯蓮蓬頭');
  await calendar.take();
  const atojetCard = {card_group: 'closing', card_position: 1, product_id: 'atojet-home-shower', product_name: 'Atojet 濾芯蓮蓬頭',
    article_slug: 'atojet', campaign_key: '2026-10-23', days_to_end: 2, transport_type: 'beacon'};

  await atojet.locator('[data-card-cta="read"]').click();
  let events = await calendar.take();
  assert.deepEqual(events.map(([name]) => name), ['calendar_card_click', 'open_blog_modal']);
  assert.deepEqual(events[0][1], {...atojetCard, cta_type: 'read'});
  assert.equal(events[1][1].article_path, '/blog/atojet/');

  await atojet.locator('[data-card-cta="remind"]').click();
  events = await calendar.take();
  assert.deepEqual(events.map(([name]) => name), ['calendar_card_click', 'add_to_calendar']);
  assert.deepEqual(events[0][1], {...atojetCard, cta_type: 'remind'});
  await page.keyboard.press('Escape');


  // A picked day's agenda cards count their position within that day's list.
  await page.locator('#month-grid [data-day="2026-10-28"]').click();
  await page.locator('#agenda-items [data-card-cta="remind"]').first().click();
  events = await calendar.take();
  assert.deepEqual(events[0][1], {card_group: 'upcoming', card_position: 1, cta_type: 'remind', product_id: 'upcoming-1', product_name: '下一檔商品',
    article_slug: '', campaign_key: '2026-11-05', days_to_end: 15, transport_type: 'beacon'});
  await page.keyboard.press('Escape');

  // 去團購: exactly one outbound_groupbuy_click with the existing parameters, its legacy click_group, nothing else.
  await atojet.locator('[data-buy-key]').click();
  await page.waitForFunction(() => window.sent.length === 1);
  events = await calendar.take();
  assert.deepEqual(events.map(([name]) => name), ['outbound_groupbuy_click', 'click_group']);
  const destination = new URL(await page.evaluate(() => window.sent[0]));
  assert.deepEqual(events[0][1], {
    product_id: 'atojet-home-shower', product_name: 'Atojet 濾芯蓮蓬頭', group_type: 'limited', source_surface: 'calendar_page',
    article_slug: 'atojet', vendor_key: 'gbf.example', cta_label: '去團購 ↗', campaign_key: '2026-10-23',
    destination_host: 'gbf.example', event_category: 'conversion', transport_type: 'beacon',
  });
  assert.equal(destination.searchParams.get('utm_medium'), 'groupbuy');

  await page.locator('.calendar-intro a[href^="https://line.me/"]').click();
  events = await calendar.take();
  assert.deepEqual(events.map(([name]) => name), ['join_line_click', 'lead_cta_click', 'click_social']);
  assert.deepEqual(events[1][1], {channel: 'line', source_surface: 'calendar_page', article_slug: '', transport_type: 'beacon'});
  assert.deepEqual(calendar.errors, []);
  await calendar.context.close();

  // Leofoo's grouped card: 比較三種方案 is leofoo_compare, 看選物誌 is read, both on the same card.
  const leofooCalendar = await open('/calendar/', {time: '2026-10-05T04:00:00Z', csv: toCsv(leofooRows)});
  const leofoo = leofooCalendar.page.locator('.calendar-lists .cal-item', {has: leofooCalendar.page.locator('[data-card-cta="leofoo_compare"]')});
  await leofoo.waitFor();
  await leofooCalendar.take();
  await leofoo.locator('[data-card-cta="leofoo_compare"]').click();
  await leofoo.locator('[data-card-cta="read"]').click();
  events = await leofooCalendar.take();
  assert.deepEqual(events.map(([name, data]) => [name, data.cta_type || data.article_path]), [
    ['calendar_card_click', 'leofoo_compare'], ['open_blog_modal', '/blog/leofoo/'],
    ['calendar_card_click', 'read'], ['open_blog_modal', '/blog/leofoo/'],
  ]);
  assert.deepEqual(events[0][1], {card_group: await leofoo.getAttribute('data-card-group'), card_position: Number(await leofoo.getAttribute('data-card-position')),
    cta_type: 'leofoo_compare', product_id: 'leofoo', product_name: '六福莊住宿 A｜樂園無限玩', article_slug: 'leofoo', campaign_key: '2026-10-07',
    days_to_end: 2, transport_type: 'beacon'});
  assert.deepEqual(leofooCalendar.errors, []);
  await leofooCalendar.context.close();

  // /blog/leofoo/: the article's own Agoda, Klook and KKday links.
  const blog = await open('/blog/leofoo/');
  await blog.take();
  for (const href of leofooLinks) await blog.page.locator(`a[href="${href}"]`).first().click();
  events = await blog.take();
  assert.deepEqual(events.map(([name, data]) => [name, data.provider, data.source_surface, data.article_slug]), [
    ['outbound_travel_click', 'agoda', 'blog_article_inline', 'leofoo'],
    ['outbound_travel_click', 'klook', 'blog_article_inline', 'leofoo'],
    ['outbound_travel_click', 'kkday', 'blog_article_inline', 'leofoo'],
  ]);
  await blog.context.close();

  // /trip/: unchanged values plus the page slug.
  const trip = await open('/trip/guides/bangkok-with-kids/');
  await trip.take();
  await trip.page.locator('a[href="https://www.klook.com/zh-TW/activity/357-sea-life-bangkok/?aid=43858"]').first().click();
  events = await trip.take();
  assert.equal(events.length, 1);
  assert.deepEqual(events[0], ['outbound_travel_click', {country_id: 'thailand', provider: 'klook', destination_host: 'www.klook.com',
    source_surface: 'travel_article', article_slug: 'bangkok-with-kids', transport_type: 'beacon'}]);
  await trip.context.close();
});

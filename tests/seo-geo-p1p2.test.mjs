import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {renderCalendarHtml} from '../scripts/render-calendar-ssr.mjs';
import {supportedLastmod} from '../scripts/generate-sitemap.mjs';

// Leo SEO／GEO P1–P2（Hiram 2026-12-02 核准）。
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('robots.txt names the AI crawlers explicitly, all allowed like *', () => {
  const robots = read('robots.txt');
  for (const bot of ['GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'CCBot']) {
    const block = robots.split(`User-agent: ${bot}\n`)[1]?.split('\n\n')[0] || '';
    assert.match(block, /^Allow: \/$/m, bot);
    assert.doesNotMatch(block, /^Disallow: \/$/m, bot);
    assert.match(block, /^Disallow: \/lab\/$/m, bot);
  }
  assert.match(robots, /^Sitemap: https:\/\/www\.eaglish\.store\/sitemap\.xml$/m);
});

test('production host sends HSTS without touching other subdomains', () => {
  const headers = read('_headers');
  const block = headers.split('https://www.eaglish.store/*\n')[1] || '';
  assert.match(block, /^\s+Strict-Transport-Security: max-age=31536000$/m);
  assert.doesNotMatch(headers, /^\s+Strict-Transport-Security:.*includeSubDomains/m);
});

test('sitemap lastmod is never later than the Taipei calendar day', () => {
  assert.equal(supportedLastmod({file: 'blog/x/index.html', html: '"dateModified":"2026-12-03"', today: '2026-12-02'}), '2026-12-02');
  assert.equal(supportedLastmod({file: 'blog/x/index.html', html: '"dateModified":"2026-11-30"', today: '2026-12-02'}), '2026-11-30');
  assert.equal(supportedLastmod({file: 'trip/x/index.html', committed: '2026-12-09', today: '2026-12-02'}), '2026-12-02');
});

test('llms.txt lists the home page and the calendar', () => {
  const llms = read('llms.txt');
  assert.match(llms, /\]\(https:\/\/www\.eaglish\.store\/\)：/);
  assert.match(llms, /\]\(https:\/\/www\.eaglish\.store\/calendar\/\)：/);
});

test('one language tag everywhere: zh-Hant-TW for html lang and inLanguage', () => {
  for (const path of ['index.html', 'blog/index.html', 'calendar/index.html', 'trip/index.html', 'how-we-select/index.html', 'blog/lapo/index.html', 'trip/japan/index.html']) {
    const html = read(path);
    assert.match(html, /<html lang="zh-Hant-TW"/, path);
    for (const m of html.matchAll(/"inLanguage":"([^"]+)"/g)) assert.equal(m[1], 'zh-Hant-TW', path);
  }
});

test('Organization sameAs includes TikTok; share image is at least 1200x630', () => {
  const html = read('index.html');
  assert.match(html, /"sameAs":\[[^\]]*"https:\/\/www\.tiktok\.com\/@eaglish\.family\/"\]/);
  assert.match(html, /<meta property="og:image" content="https:\/\/www\.eaglish\.store\/assets\/og\/eaglish-share-1200x630\.png">/);
  assert.match(html, /<meta property="og:image:width" content="1200">/);
  assert.match(html, /<meta property="og:image:height" content="630">/);
  const png = readFileSync(new URL('../assets/og/eaglish-share-1200x630.png', import.meta.url));
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
});

test('knowledge articles mirror their visible FAQ into FAQPage; author stays 鷹式一家', () => {
  const meta = JSON.parse(read('config/content-articles.json'));
  const articles = meta.articles || meta;
  let checked = 0;
  for (const slug of readdirSync(new URL('../blog/', import.meta.url))) {
    const file = `blog/${slug}/index.html`;
    if (!existsSync(new URL(`../${file}`, import.meta.url))) continue;
    const html = read(file);
    const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const graph = data['@graph'] || [data];
    const article = graph.find(n => n['@type'] === 'Article');
    assert.equal(article.author.name, '鷹式一家', slug);
    const faq = graph.find(n => n['@type'] === 'FAQPage');
    if (articles[slug]?.mode !== 'explainer') { assert.equal(faq, undefined, `${slug}: commercial article has no FAQPage`); continue; }
    assert.ok(faq, `${slug}: knowledge article has FAQPage`);
    const visible = [...html.matchAll(/<summary\b[^>]*>([\s\S]*?)<\/summary>/g)].map(m => m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
    for (const q of faq.mainEntity) assert.ok(visible.includes(q.name), `${slug}: ${q.name}`);
    checked += 1;
  }
  assert.ok(checked >= 60, `checked ${checked}`);
});

test('calendar SSR adds an ItemList of on-site articles and marks group-buy buttons sponsored', () => {
  const product = (brand, status, start, end, article) => ({key: brand, brand, kind: '', status: {key: status, long: false, soldOut: false}, start, end, images: [], url: 'https://example.com/buy', article: article ? {article} : null, blogUrl: ''});
  const html = renderCalendarHtml(read('calendar/index.html'), [
    product('開團中', 'open', '2026-11-28', '2026-12-20', '/blog/kamee/'),
    product('沒文章', 'open', '2026-11-28', '2026-12-21'),
    product('下一檔', 'upcoming', '2026-12-10', '2026-12-17', '/blog/lapo/'),
  ], Date.parse('2026-12-02T09:00:00+08:00'));
  const list = JSON.parse(html.match(/<script type="application\/ld\+json" id="calendar-itemlist">([\s\S]*?)<\/script>/)[1]);
  assert.equal(list['@type'], 'ItemList');
  assert.deepEqual(list.itemListElement.map(i => i.url), ['https://www.eaglish.store/blog/kamee/', 'https://www.eaglish.store/blog/lapo/']);
  assert.match(html, /rel="sponsored nofollow noopener noreferrer">去團購/);
  assert.doesNotMatch(html, /"@type":"(Product|Event)"/);
});

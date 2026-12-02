import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync, readdirSync} from 'node:fs';

// 延伸閱讀分類（Hiram 2026-12-02 定 ADGJL）：A 分組清單、D 8 類、G 最多 8 條（同類 4＋兩個順路分類各 2）、
// J 品牌改成標題下的小字不重複、L 選物誌與遠行所的 blog/ 文章一起改（/trip/ 國家頁不動）。
const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const shelves = JSON.parse(read('config/reading-shelves.json'));
const index = JSON.parse(read('content-index.json')).articles;
const guides = read('guides/index.html');
const nav = slug => read(`blog/${slug}/index.html`).match(/<!-- related-reading:start -->([\s\S]*?)<!-- related-reading:end -->/)?.[1] || '';
const groupsOf = html => [...html.matchAll(/<section class="rr-shelf( is-same)?">([\s\S]*?)<\/section>/g)].map(m => ({same: !!m[1], body: m[2], links: [...m[2].matchAll(/<li><a href="(\/blog\/[a-z0-9-]+\/)">/g)].map(x => x[1])}));
const guideJson = slug => existsSync(new URL(`data/guides/${slug}.json`, root)) ? JSON.parse(read(`data/guides/${slug}.json`)) : null;

test('eight shelves with valid neighbours, and every content-index article belongs to exactly one', () => {
  assert.equal(shelves.shelves.length, 8);
  const ids = new Set(shelves.shelves.map(s => s.id));
  for (const s of shelves.shelves) {
    assert.equal(s.neighbors.length, 2, s.id);
    for (const n of s.neighbors) assert.ok(ids.has(n) && n !== s.id, `${s.id} -> ${n}`);
  }
  assert.equal(index.length, Object.keys(shelves.articles).length);
  for (const a of index) assert.ok(ids.has(shelves.articles[a.slug]), `shelf for ${a.slug}`);
  assert.deepEqual(Object.keys(shelves.articles).filter(slug => !index.some(a => a.slug === slug)), []);
});

test('each article shows at most 8 server-rendered links: 4 from its own shelf, 2 from each neighbour', () => {
  for (const {slug} of index) {
    const html = nav(slug);
    assert.ok(html.includes('<nav class="related-reading" aria-label="延伸閱讀">'), slug);
    const groups = groupsOf(html);
    assert.ok(groups.length >= 1 && groups.length <= 3, slug);
    assert.ok(groups[0].same, `${slug}: own shelf first`);
    assert.ok(groups[0].links.length <= 4, slug);
    for (const g of groups.slice(1)) assert.ok(!g.same && g.links.length <= 2, slug);
    const links = groups.flatMap(g => g.links);
    assert.ok(links.length >= 1 && links.length <= 8, `${slug}: ${links.length}`);
    assert.equal(new Set(links).size, links.length, `${slug}: no duplicates`);
    assert.ok(!links.includes(`/blog/${slug}/`), `${slug}: no self link`);
    for (const href of links) assert.ok(existsSync(new URL(href.slice(1) + 'index.html', root)), href);
    const own = shelves.articles[slug];
    for (const href of groups[0].links) assert.equal(shelves.articles[href.split('/')[2]], own, `${slug}: ${href} is same shelf`);
  }
});

test('"看全部" links land on a populated /guides/ shelf section', () => {
  for (const {slug} of index) for (const [, id] of nav(slug).matchAll(/class="rr-all" href="\/guides\/#([a-z-]+)"/g)) {
    const section = guides.match(new RegExp(`<section id="${id}">([\\s\\S]*?)</section>`))?.[1];
    assert.ok(section && /<li><a href="\/blog\//.test(section), `${slug} -> #${id}`);
  }
  for (const s of shelves.shelves) {
    const section = guides.match(new RegExp(`<section id="${s.id}">([\\s\\S]*?)</section>`))[1];
    assert.equal((section.match(/<li>/g) || []).length, Object.values(shelves.articles).filter(x => x === s.id).length, s.id);
  }
  // Old cluster anchors keep working.
  for (const id of ['family', 'travel', 'table', 'home']) assert.match(guides, new RegExp(`id="${id}"`));
});

test('brand names are not repeated in titles and thumbnails are decorative', () => {
  for (const {slug} of index) {
    const html = nav(slug);
    assert.doesNotMatch(html, /(\S{2,})｜\1/, slug);
    assert.doesNotMatch(html, /墾丁凱撒大飯店｜墾丁凱撒大飯店/);
    for (const img of html.match(/<img\b[^>]*>/g) || []) assert.match(img, /alt="" aria-hidden="true"/, slug);
  }
});

test('same county ranks first only for guides that have a county, and in-article 接著讀 is not repeated', () => {
  for (const {slug} of index) {
    const g = guideJson(slug);
    const groups = groupsOf(nav(slug));
    const shown = groups.flatMap(x => x.links);
    for (const [href] of g?.related || []) assert.ok(!shown.includes(href), `${slug}: ${href} already in 接著讀`);
    if (!g?.county) continue;
    const counties = groups[0].links.map(href => guideJson(href.split('/')[2])?.county || null);
    const firstOther = counties.findIndex(c => c !== g.county);
    if (firstOther >= 0) assert.ok(counties.slice(firstOther).every(c => c !== g.county), `${slug}: same county first`);
  }
});

test('the scope is blog/ only: /trip/ country pages keep no shared related-reading shelf', () => {
  for (const dir of readdirSync(new URL('trip/', root), {withFileTypes: true}).filter(d => d.isDirectory())) {
    const file = new URL(`trip/${dir.name}/index.html`, root);
    if (existsSync(file)) assert.doesNotMatch(readFileSync(file, 'utf8'), /related-reading:start/, dir.name);
  }
});

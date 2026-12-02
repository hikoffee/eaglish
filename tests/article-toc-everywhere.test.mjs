import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';

// 文章目錄規範（Hiram 2026-12-01）：全站用 KidsRead 原本那種目錄——上下細線、「這篇目錄」、章名分開不黏在一起。
// 「清楚又不會佔空間，但重點是你要把它分開……你應該要把它做成一個規範」。規範全文：docs/journal-editorial-guidelines.md「文章目錄」。
const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const pages = readdirSync(new URL('blog/', root)).filter(d => existsSync(new URL(`blog/${d}/index.html`, root)));
const TOC_CLASSES = /\.(choice-links|guide-nav|age-links|pattern-links|reading-nav-source|article-toc)\b/;

test('every blog article with an in-article TOC loads the shared article-toc.css', () => {
  const missing = [];
  for (const d of pages) {
    const html = read(`blog/${d}/index.html`);
    const hasToc = /<nav[^>]*(data-reading-nav|class="[^"]*\b(choice-links|guide-nav|age-links|pattern-links|article-toc)\b)/.test(html);
    if (hasToc && !/href="\/blog\/article-toc\.css(\?v=[^"]*)?"/.test(html)) missing.push(d);
  }
  assert.deepEqual(missing, []);
});

test('no article stylesheet restyles the TOC: the shared template is the only one', () => {
  const offenders = [];
  for (const d of pages) {
    for (const f of readdirSync(new URL(`blog/${d}/`, root)).filter(f => f.endsWith('.css'))) {
      const css = read(`blog/${d}/${f}`);
      for (const [, selector] of css.matchAll(/([^{}]+)\{[^{}]*\}/g)) if (TOC_CLASSES.test(selector) && !/reading-nav__flight/.test(selector)) offenders.push(`blog/${d}/${f}: ${selector.trim().slice(0, 60)}`);
    }
  }
  for (const builder of ['scripts/build-guides.mjs', 'scripts/build-kidsread.mjs']) assert.ok(read(builder).includes('/blog/article-toc.css'), builder);
  assert.deepEqual(offenders, []);
});

test('the shared TOC keeps chapter names apart: label, hairlines, at least 24px between names, no boxes', () => {
  const css = read('blog/article-toc.css');
  assert.match(css, /\[data-reading-nav\]/);
  assert.match(css, /content:"這篇目錄"/);
  assert.match(css, /border-block:1px solid/);
  const nav = css.match(/pattern-links\)\{([^}]*)\}/)[1];
  const link = css.match(/pattern-links\) > a\{([^}]*)\}/)[1];
  const columnGap = Number(nav.match(/gap:\s*\d+px\s+(\d+)px/)[1]);
  const pad = Number(link.match(/padding:\s*0\s+(\d+)px/)[1]);
  assert.ok(columnGap + 2 * pad >= 24, `space between chapter names ${columnGap + 2 * pad}px`);
  assert.match(link, /border:0/);
  assert.match(link, /min-height:44px/);
});

test('KidsRead no longer restyles its TOC on its own', () => {
  assert.doesNotMatch(read('blog/kidsread/kidsread.css'), /\.choice-links/);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';

// Hiram 2026-12-01：所有文章的目錄用同一個公版，一顆一顆分開，不能黏成一串字。
// 公版樣式在 /blog/article-toc.css；任何文章只要有目錄，就要載入它，且不能再有自己的目錄樣式。
const root = new URL('../', import.meta.url);
const pages = readdirSync(new URL('blog/', root)).filter(d => existsSync(new URL(`blog/${d}/index.html`, root)));

test('every blog article with an in-article TOC loads the shared article-toc.css', () => {
  const missing = [];
  for (const d of pages) {
    const html = readFileSync(new URL(`blog/${d}/index.html`, root), 'utf8');
    const hasToc = /<nav[^>]*(data-reading-nav|class="[^"]*\b(choice-links|guide-nav|age-links|pattern-links|article-toc)\b)/.test(html);
    if (hasToc && !/href="\/blog\/article-toc\.css(\?v=[^"]*)?"/.test(html)) missing.push(d);
  }
  assert.deepEqual(missing, []);
});

test('the shared TOC styles cover every TOC variant, including a bare data-reading-nav', () => {
  const css = readFileSync(new URL('blog/article-toc.css', root), 'utf8');
  assert.match(css, /\.article-body nav:is\([^)]*\[data-reading-nav\][^)]*\)>?\s*a?/);
  assert.match(css, /border:1px solid/);
});

test('KidsRead no longer restyles its TOC on its own', () => {
  const css = readFileSync(new URL('blog/kidsread/kidsread.css', root), 'utf8');
  assert.doesNotMatch(css, /\.choice-links/);
});

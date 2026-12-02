import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {regions} from '../trip/new-zealand-data.mjs';
const html = readFileSync(new URL('../blog/caesar-kenting/index.html', import.meta.url), 'utf8');
test('Caesar reading navigation has one opt-in source and every section in document order', () => {
  assert.equal((html.match(/data-reading-nav/g) || []).length, 1);
  const nav = html.match(/<nav[^>]*data-reading-nav[^>]*>(.*?)<\/nav>/s)[1];
  const targets = [...nav.matchAll(/href="#([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(targets, ['room-guide', 'family-memory', 'superior', 'scenic', 'garden', 'poolside', 'suite', 'meals', 'around', 'questions'] /* 全站審查 2026-12-02 C-2：拿掉 9 月專案試算段 */);
  const positions = targets.map(id => html.indexOf(`id="${id}"`));
  assert.ok(positions.every((position, i) => position >= 0 && (!i || position > positions[i - 1])));
  assert.match(html, /\/blog\/reading-nav\.css\?v=/);
  assert.match(html, /defer src="\/blog\/reading-nav\.js\?v=/);
});

test('every published article loads the shared reading navigation', () => {
  const blog = new URL('../blog/', import.meta.url);
  const articles = readdirSync(blog, {withFileTypes: true}).filter(entry => entry.isDirectory() &&
    readdirSync(new URL(`${entry.name}/`, blog)).includes('index.html'));
  assert.ok(articles.length >= 15);
  for (const article of articles) {
    const page = readFileSync(new URL(`${article.name}/index.html`, blog), 'utf8');
    assert.match(page, /\/blog\/reading-nav\.css(?:\?v=[^" ]+)?/, `${article.name}: missing CSS`);
    assert.match(page, /\/blog\/reading-nav\.js(?:\?v=[^" ]+)?/, `${article.name}: missing script`);
    assert.match(page, /<div class="article-body">/, `${article.name}: no article body for chapter fallback`);
  }
});

test('mobile reading tab uses the approved compact size without the arrow', () => {
  const css = readFileSync(new URL('../blog/reading-nav.css', import.meta.url), 'utf8');
  assert.match(css, /@media\(max-width:1199px\)[\s\S]*?\.reading-nav__tab\{width:24px;padding-left:5px;padding-right:2px;border-radius:0 12px 12px 0;align-items:flex-start;/);
  assert.match(css, /@media\(max-width:1199px\)[\s\S]*?\.reading-nav__tab-label\{line-height:1\.3\}/);
  assert.match(css, /@media\(max-width:1199px\)[\s\S]*?\.reading-nav__chevron\{display:none\}/);
});

test('phone text column clears the 24px reading tab', () => {
  const css = readFileSync(new URL('../blog/reading-nav.css', import.meta.url), 'utf8');
  assert.match(css, /@media\(max-width:760px\)\{[\s\S]*?body:not\(\.hummus-guide\):has\(>\.reading-nav\) :is\(\.article-layout\.wrap,\.article-body\)\{padding-left:28px\}/);
});

test('all eight New Zealand guides opt into the shared reading navigation', () => {
  // The guides render from the approved package; the country page is the approved country template.
  assert.match(readFileSync(new URL('../trip/new-zealand/index.html', import.meta.url),'utf8'),/data-approved-country="new-zealand"/);
  for (const path of regions.map(region=>region.route)) {
    const page = readFileSync(new URL(`..${path}index.html`, import.meta.url),'utf8');
    assert.equal((page.match(/data-reading-nav(?!-)/g)||[]).length,1,path);
    assert.match(page,/defer src="\/blog\/reading-nav\.js"/,path);
    const nav = page.match(/<nav[^>]*data-reading-nav[^>]*>([\s\S]*?)<\/nav>/)?.[1];
    assert.ok(nav,path);
    for (const [,anchor] of nav.matchAll(/href="#([^"]+)"/g)) assert.match(page,new RegExp(`id="${anchor}"`),`${path} #${anchor}`);
  }
});

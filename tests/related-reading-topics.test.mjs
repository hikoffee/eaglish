import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// Hiram 2026-12-11 10:51 決定 A：延伸閱讀「同類 4 條」先排共同主題多的文章（config/article-topics.json）。
// 起因（規劃 v3 第一節）：英文繪本底部同類 4 條原本是小一先修、打字、學習 App、注音，沒有一條是英文。
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const topics = JSON.parse(read('config/article-topics.json')).articles;
const sameShelf = slug => {
  const html = read(`blog/${slug}/index.html`);
  const seg = html.slice(html.indexOf('rr-shelf is-same'));
  return [...seg.slice(0, seg.indexOf('</ul>')).matchAll(/href="\/blog\/([^/]+)\/"/g)].map(m => m[1]);
};
const manual = slug => JSON.parse(read('config/content-articles.json')).articles[slug]?.relatedArticles || [];
const shared = (a, b) => (topics[a] || []).filter(t => (topics[b] || []).includes(t)).length;

test('英文繪本的同類 4 條，至少 3 條和它有共同主題', () => {
  const rows = sameShelf('english-picture-books');
  assert.equal(rows.length, 4);
  assert.ok(rows.filter(s => shared('english-picture-books', s) > 0).length >= 3, rows.join(', '));
});

test('有主題的文章：同類 4 條裡，有共同主題的排在沒有共同主題的前面（人工指定的相關文章除外）', () => {
  for (const slug of ['kids-english-apps', 'zhuyin-apps', 'magnetic-tiles', 'kidsread-phonics-roadmap']) {
    const scores = sameShelf(slug).filter(s => !manual(slug).includes(s)).map(s => shared(slug, s));
    const firstZero = scores.indexOf(0);
    if (firstZero >= 0) assert.ok(scores.slice(firstZero).every(x => x === 0), `${slug}: ${scores.join(',')}`);
  }
});

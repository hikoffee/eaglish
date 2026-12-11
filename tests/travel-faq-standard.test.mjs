import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// 互連第 5 支（Hiram 2026-12-11 10:51 決定 I、K；Elio Kingdom PR #1 #7607043290）：遠行所文章的標準常見問題
// 玩幾天、適合幾歲、交通、預算，答案只能從文章本身整理；文章沒寫的（例如預算）就不放那一題。結構化資料維持 Article＋FAQPage。
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const STANDARD = {days: /要多久|玩幾天|幾天/, ages: /幾歲|寶寶|小小孩/, transport: /怎麼去|交通/, budget: /預算|多少錢|費用/};

const cases = [{slug: 'guishan-island', keys: ['days', 'ages', 'transport'], omit: ['budget']}];

for (const {slug, keys, omit} of cases) {
  test(`${slug}: 標準 FAQ 有 ${keys.join('、')}，文章沒寫的 ${omit.join('、')} 不放`, () => {
    const g = JSON.parse(read(`data/guides/${slug}.json`));
    const qs = g.faq.map(f => f[0]);
    for (const k of keys) assert.ok(qs.some(q => STANDARD[k].test(q)), `${slug} 缺 ${k} 題`);
    for (const k of omit) assert.ok(!qs.some(q => STANDARD[k].test(q)), `${slug} 文章沒寫 ${k}，不能放這題`);
  });

  test(`${slug}: FAQ 答案裡的數字和地名都能在文章內文找到（不是 FAQ 自己編的）`, () => {
    const g = JSON.parse(read(`data/guides/${slug}.json`));
    const body = JSON.stringify({answer: g.answer, timeline: g.timeline, sections: g.sections, book: g.book}).replace(/<[^>]+>/g, '');
    for (const [q, a] of g.faq) {
      const facts = [...a.matchAll(/\d+|烏石港|龜尾湖|牛奶海|硫磺/g)].map(m => m[0]);
      for (const fact of facts) assert.ok(body.replace(/\s+/g, ' ').includes(fact), `${slug}「${q}」的「${fact}」在文章內文找不到`);
    }
  });

  test(`${slug}: 頁面 FAQPage 結構化資料和畫面上的常見問題一致`, () => {
    const html = read(`blog/${slug}/index.html`);
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    const graph = ld['@graph'] || [ld];
    assert.ok(graph.some(n => n['@type'] === 'Article'), '維持 Article（決定 K）');
    const faq = graph.find(n => n['@type'] === 'FAQPage');
    const g = JSON.parse(read(`data/guides/${slug}.json`));
    assert.deepEqual(faq.mainEntity.map(e => e.name), g.faq.map(f => f[0]));
    for (const [q] of g.faq) assert.ok(html.includes(`<summary>${q}</summary>`), `畫面上缺「${q}」`);
  });
}

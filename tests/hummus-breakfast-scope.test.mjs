// SAT-01（#66）2026-12-03 Elio：先砍和知識文、商品文重疊的段落，本篇只留早餐怎麼組。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const data=JSON.parse(readFileSync(new URL('../data/guides/hummus-breakfast.json',import.meta.url),'utf8'));
const html=readFileSync(new URL('../blog/hummus-breakfast/index.html',import.meta.url),'utf8');
const body=[data.answer,...data.sections.map(s=>s[3]),data.book.intro,...data.faq.flat()].join(' ');
const text=body.replace(/<[^>]+>/g,' ');

test('hummus-breakfast keeps only the breakfast scenario sections',()=>{
 assert.deepEqual(data.sections.map(s=>s[0]),['easiest','combos','night-before','serve-order','kids']);
 assert.doesNotMatch(data.title,/鷹嘴豆泥怎麼吃/);
 assert.ok(!data.keywords.includes('鷹嘴豆泥 怎麼吃'));
});
test('hummus-breakfast links out instead of repeating definition, nutrition, storage, thawing and kids details',()=>{
 for(const href of ['/blog/hummus-guide/#what-is-hummus','/blog/hummus-guide/#nutrition','/blog/hummus-guide/#kids','/blog/wave-hummus/#thaw','/blog/wave-hummus/#storage'])assert.ok(body.includes(`href="${href}"`),href);
 for(const repeated of ['微波 7 秒','四天內','六個月','300g','以色列白芝麻醬','第一口副食品','一歲前'])assert.ok(!text.includes(repeated),repeated);
 assert.match(text,/小孩可以吃，但先看三件事/);
 assert.doesNotMatch(body,/weekday-breakfast-prep|where-to-buy-hummus/);
});
test('hummus-breakfast: toast caption matches the photo; shipping is not frozen',()=>{
 const toast=data.sections.flatMap(s=>s[4]).find(img=>img.src==='/assets/wave/toast.webp');
 assert.equal(toast.cap,'抹在麵包上');
 assert.match(text,/運費依團購頁為準/);
 assert.doesNotMatch(text,/NT\$|免運|15 盒|8 盒/);
 assert.match(html,/<figcaption>抹在麵包上<\/figcaption>/);
});

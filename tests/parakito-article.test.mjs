import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const pc=createRequire(import.meta.url)('../product-content.js');
const read=path=>readFileSync(new URL(`../${path}`,import.meta.url));
const row={'品牌':'法國帕洛防蚊液','連結':'https://gbf.tw/qdfm4','類型':'短期','開團日期':'2026-10-15','結束日期':'2026-10-21'};

test('Para’Kito article body is the accepted #44 delivery',()=>{
 // Codex accepted this <article> in 057e6e9; GB-061 (2026-11-20) removed closed-campaign terms; Hiram 2026-12-02 16:43 dropped 實拍 from the photo alt. Only the body is pinned: builders legitimately
 // rewrite the shared head, navigation and related-reading blocks around it.
 // 2026-12-11 CTA-EVERYWHERE: the generated link-block (<!-- link-block:start/end -->) is stripped too; it is rebuilt by build:link-buttons.
 const body=read('blog/parakito/index.html').toString().replace(/<!-- link-block:start -->[\s\S]*?<!-- link-block:end -->/g,'').match(/<article>[\s\S]*?<\/article>/)?.[0];
 assert.equal(createHash('sha256').update(body||'').digest('hex'),'c6168aed1cfcb78e682342deec80511858a6c8b4452eb1531189e2cebca612e1');
});

test('Para’Kito catalog entry binds only the exact Sheet brand',()=>{
 const entry=pc.entry(row.品牌);
 assert.equal(entry?.id,'parakito');assert.equal(entry.article,'/blog/parakito/');
 assert.equal(pc.entry('Para’Kito'),undefined);assert.equal(pc.entry('帕洛防蚊液'),undefined);
 assert.equal(entry.image,'/assets/parakito/cover.webp');assert.equal(entry.published,'2026-10-15');
 assert.equal(entry.url,undefined);assert.equal(entry.buyUrl,undefined);
});

test('Para’Kito offer opens only inside the Sheet dates and fails closed otherwise',()=>{
 assert.equal(pc.campaignFor([row],'parakito','2026-10-15').state,'open');
 assert.equal(pc.campaignFor([row],'parakito','2026-10-21').state,'open');
 assert.equal(pc.campaignFor([row],'parakito','2026-10-22').state,'closed');
 assert.equal(pc.campaignFor([row,row],'parakito','2026-10-16').state,'unavailable');
 assert.equal(pc.campaignFor([],'parakito','2026-10-16').state,'unavailable');
 assert.equal(pc.campaignFor([row],'parakito','2026-10-14').state,'upcoming');
 assert.equal(pc.campaignFor([{...row,'品牌':'Para’Kito'}],'parakito','2026-10-16').state,'unavailable');
});

test('Para’Kito page keeps one H1, resolvable chapters and a single offer link',()=>{
 const html=read('blog/parakito/index.html').toString();
 assert.equal((html.match(/<h1\b/g)||[]).length,1);
 assert.equal((html.match(/data-parakito-offer/g)||[]).length,1);
 const nav=html.match(/<nav[^>]*data-reading-nav[^>]*>([\s\S]*?)<\/nav>/)?.[1];
 assert.ok(nav,'chapter navigation');
 const anchors=[...nav.matchAll(/href="#([^"]+)"/g)].map(m=>m[1]);
 assert.ok(anchors.length>=6,`chapters: ${anchors.length}`);
 for(const id of anchors) assert.match(html,new RegExp(`id="${id}"`),`#${id}`);
 // No purchase URL is baked into the page; parakito.js fills it from the Sheet when open.
 assert.doesNotMatch(html,/gbf\.tw\/qdfm4/);
});

test('Para’Kito is listed in the journal with the shared cover',()=>{
 const index=read('blog/index.html').toString();
 const card=index.match(/<article class="article-card" data-article="parakito"[\s\S]*?<\/article>/)?.[0];
 assert.ok(card,'journal card');
 assert.ok(card.includes('src="/assets/parakito/cover.webp"'));
 assert.ok(card.includes('<a class="buy" data-buy hidden>'),'buy link stays hidden until the Sheet says open');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {resolve} from 'node:path';
import {catalog,routes} from '../scripts/trip-chiang-mai.mjs';
const root=resolve(import.meta.dirname,'..');
const read=p=>readFileSync(resolve(root,p),'utf8');
const html=read('trip/guides/chiang-mai-with-kids/index.html');

test('one source catalog drives 9 reusable places, real media, maps and current source notes',()=>{
 const media=JSON.parse(read('trip/assets/chiang-mai-media.json'));
 assert.equal(catalog.places.length,9);assert.equal(media.length,25);
 assert.equal(new Set(catalog.places.map(p=>p.id)).size,9);
 for(const p of catalog.places){
  assert.match(html,new RegExp(`id="${p.anchor}" data-place-id="${p.id}"`));
  assert.ok(html.includes(encodeURIComponent(p.mapsQuery)));
  assert.ok(p.sources.length);if(p.video)assert.ok(catalog.videos.some(v=>v.id===p.video));else assert.equal(p.anchor,'thai-costume');
  for(const id of p.gallery)assert.ok(media.some(m=>m.id===id));
 }
 for(const m of media){
  if(m.kind==='owned-video-frame'){assert.ok(catalog.videos.some(v=>v.id===m.video));assert.ok(m.second>=0);}else assert.equal(m.kind,'user-supplied-photo');assert.ok(m.sha256);
  for(const suffix of ['',...[640,960].filter(w=>w<m.width).map(w=>'-'+w)])assert.ok(existsSync(resolve(root,`trip/assets/${m.id}${suffix}.webp`)));
 }
 assert.equal(catalog.places.find(p=>p.anchor==='plane').hoursStatus,'confirm-before-going');
 assert.match(html,/rel="sponsored nofollow noopener"/);assert.match(html,/可能獲得分潤，價格不變/); // 全站審查 2026-12-02 B-8：文末揭露
 assert.match(html,/週日不提供中文導覽/);
 assert.doesNotMatch(html,/\/Users\/|API_KEY|AI 生成|2～4 日/);
});
test('Chiang Mai guide is discoverable and has accessible static content and structured metadata',()=>{
 assert.match(read('trip/thailand/index.html'),/href="\/trip\/guides\/chiang-mai-with-kids\/"/);
 assert.match(read('trip/index.html'),/href="\/trip\/guides\/chiang-mai-with-kids\/"/);
 assert.match(read('trip/thailand/chiang-mai/index.html'),/url=\/trip\/guides\/chiang-mai-with-kids\//);
 assert.equal((html.match(/<h1>/g)||[]).length,1);
 assert.match(html,/data-reading-nav/);assert.match(html,/role="status" aria-live="polite"/);
 assert.match(html,/data-approved-city-planner/);assert.match(html,/type="date"/);
 for(const match of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)){const d=JSON.parse(match[1]);assert.ok(d['@type']||d['@graph']?.every(n=>n['@type']));}
 const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
 for(const match of html.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(match[1]),match[1]);
});

test('all ten supplied photos are visible in the guide, full-ratio originals are compressed and no EXIF leaks',async()=>{
 const photos=JSON.parse(read('trip/assets/chiang-mai-media.json')).filter(m=>m.kind==='user-supplied-photo');
 assert.deepEqual(photos.map(m=>m.attachmentNumber).sort((a,b)=>a-b),[1,2,3,4,5,6,7,8,9,10]);
 for(const p of photos){
  assert.ok(html.includes(`/trip/assets/${p.id}.webp`),p.id);
  const buffer=readFileSync(resolve(root,`trip/assets/${p.id}.webp`));
  assert.equal(createHash('sha256').update(buffer).digest('hex'),p.sha256);
  const meta=await sharp(buffer).metadata();assert.ok(!meta.exif);assert.ok(buffer.length<200000);
  assert.ok(Math.abs(meta.width/meta.height-p.originalWidth/p.originalHeight)<0.005);
 }
 const costume=catalog.places.find(p=>p.anchor==='thai-costume');
 assert.ok(!costume.video);assert.match(costume.mapsLabel,/拍照地標/);
 assert.match(costume.mapsContext,/不是.*店址/);
 assert.equal(costume.hoursStatus,'provider-confirmation-required');
 assert.ok(routes.routes.some(r=>r.id==='oldcity'&&r.steps.some(s=>s.anchor==='thai-costume')));
 assert.doesNotMatch(html,/watch\?v=undefined|undefineds/);
});

test('Elefin is a separate evidence-bound cafe and route, never an alias for Ran-Tong',()=>{
 const elefin=catalog.places.find(p=>p.anchor==='elefin');
 const rantong=catalog.places.find(p=>p.anchor==='rantong');
 assert.notEqual(elefin.id,rantong.id);assert.notEqual(elefin.mapsQuery,rantong.mapsQuery);
 assert.equal(elefin.video,'DroH1Lm7DMo');assert.equal(elefin.videoSeconds,288);
 assert.equal(rantong.video,'tP4X3XKEaX0');
 assert.match(elefin.hours,/10:00–17:00/);assert.match(elefin.area,/Hang Dong/);
 const media=JSON.parse(read('trip/assets/chiang-mai-media.json'));
 for(const id of elefin.gallery){
  const frame=media.find(m=>m.id===id);
  assert.equal(frame.video,elefin.video);assert.ok(frame.second>=288&&frame.second<=550);
  assert.ok(html.includes(`/trip/assets/${id}.webp`));
  assert.equal(createHash('sha256').update(readFileSync(resolve(root,`trip/assets/${id}.webp`))).digest('hex'),frame.sha256);
 }
 const route=routes.routes.find(r=>r.id==='hangdong');
 for(const list of [route.steps,route.compactSteps]){
  assert.equal(list.find(s=>s.anchor==='elefin').time,'10:30');
  assert.ok(!list.some(s=>['paper','plane','rantong'].includes(s.anchor)));
 }
 // The Hang Dong Elefin day is still offered on its own, as a one-day route.
 assert.match(html,/chiang-mai-1d-hangdong-leisure/);assert.match(html,/9 個景點與體驗/);
 assert.ok(!routes.combinations.some(c=>c.routes.includes('hangdong')));
});

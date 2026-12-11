import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {validateApprovedTravelPackage} from '../trip/approved-travel-contract.mjs';
const root=new URL('../',import.meta.url),data=JSON.parse(readFileSync(new URL('trip/data/europe-malaysia-approved-travel-v1.json',root),'utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex'),penang=data.cities.find(c=>c.id==='penang');
const replaced={
 'my-penang-george-town':['my-penang-george-town-1-g3-v3','my-penang-george-town-bicycle-social-g5-r1','my-penang-george-town-street-social-g5-r1'],
 'my-penang-peranakan-mansion':['my-penang-peranakan-mansion-1-g4-r1','my-penang-peranakan-mansion-2-g3-v3','my-penang-peranakan-mansion-3-g3-v3'],
 'my-penang-top-jurassic':['my-penang-top-jurassic-1-g4-r1','my-penang-top-jurassic-2-g3-v3','my-penang-top-jurassic-3-g4-r1'],
 'my-penang-top-mirror-maze':['my-penang-top-mirror-maze-1-g4-r1','my-penang-top-mirror-maze-2-g3-v4','my-penang-top-mirror-maze-3-g3-v3'],
 'my-penang-top-aquarium':['my-penang-top-aquarium-3-g3-v3','my-penang-top-aquarium-2-g3-v3','my-penang-top-aquarium-detail-g4-r1'],
 'my-kl-tower':['my-kl-tower-1-g3-v3','my-kl-tower-2-g4-r1','my-kl-tower-3-g3-v3'],
 'my-kl-kwai-chai-hong':['my-kl-kwai-chai-hong-1-g3-v3','my-kl-kwai-chai-hong-2-g3-v3','my-kl-kwai-chai-hong-family-social-g5-r1'],
 'my-kl-rexkl-bookxcess':['my-kl-rexkl-father-social-g5-r1','my-kl-rexkl-children-social-g5-r1','my-kl-rexkl-mother-social-g5-r1']
};
test('Malaysia social-media corrections use exact per-place order, not recursive ID substitutions',()=>{
 validateApprovedTravelPackage(data);const places=data.cities.filter(c=>c.countryId==='malaysia').flatMap(c=>c.places);assert.equal(places.length,23);
 for(const [id,images]of Object.entries(replaced))assert.deepEqual(places.find(p=>p.id===id).images,images);
 for(const p of places){assert.equal(p.images.length,3);assert.equal(new Set(p.images).size,3);}
 assert.ok(data.assets.some(a=>a.assetId==='my-penang-top-aquarium-3-g3-v3'),'Promoted entrance remains registered');assert.ok(!data.assets.some(a=>a.assetId==='my-penang-top-aquarium-1-g3-v3'),'Rejected former main is retired');
});
test('mansion card uses the new body identity and separately approved 3:2 crop and focal point',()=>{
 const card=penang.cards.find(c=>c.target==='my-penang-peranakan-mansion');assert.equal(card.assetId,'my-penang-peranakan-mansion-1-g4-r1');assert.deepEqual(card.focalPoint,[50,50]);
 const a=data.assets.find(x=>x.assetId===card.assetId);assert.ok(a.cardPhoto);assert.equal(a.cardPhoto.width/a.cardPhoto.height,1.5);assert.deepEqual(a.cardPhoto.activePicture,{x:150,y:0,width:1620,height:1080});
});
test('archived dinosaur body/hero crops remain distinct; active hero now uses approved actual photographs',()=>{
 assert.deepEqual(penang.hero,['my-penang-george-town-bicycle-social-g5-r1-card','my-penang-coast-parents-social-g5-r1','my-penang-george-town-street-social-g5-r1']);assert.equal(data.countries.find(c=>c.id==='malaysia').image,penang.hero[0]);
 const body=data.assets.find(a=>a.assetId==='my-penang-top-jurassic-3-g4-r1'),hero=data.assets.find(a=>a.assetId==='my-penang-hero-support-2-g4-r1');assert.equal(body.lineage.pts,270003);assert.equal(hero.lineage.pts,270003);assert.notDeepEqual(body.lineage.activePicture,hero.lineage.activePicture);assert.equal(hero.width/hero.height,1.5);assert.doesNotMatch(body.caption+body.alt+hero.caption+hero.alt,/孩子|骨架/);
});
test('new public variants retain declared hashes and budgets; source originals and private ledgers are unnecessary for public validation',()=>{
 const assets=data.assets.filter(a=>/-g4-r[123]$/.test(a.assetId));assert.equal(assets.length,7);const variants=assets.flatMap(a=>[...a.variants,...(a.cardPhoto?.variants||[])]);assert.equal(variants.length,24);
 for(const v of variants){const bytes=readFileSync(new URL(v.url.slice(1),root));assert.equal(hash(bytes),v.sha256);assert.equal(bytes.length,v.bytes);assert.ok(v.bytes<=(v.width<=640?120000:v.width<=960?220000:400000));}
 assert.doesNotMatch(JSON.stringify(data),/\/Users\/|\/tmp\/|file:\/\/|packetSha256|dispatchId/);
});
test('photo correction does not rewrite facts, stories, planner, source rights, other guides or discovery content',()=>{
 const refreshSources=['refresh-ig-da3x-tcttg9-10','refresh-ig-dbjbstjtzbf-11','refresh-ig-dbjbstjtzbf-16','refresh-ig-dbjbstjtzbf-15','frame-hans-grietje-clean-tower-g2-r1'];
 const value=structuredClone(data);delete value.assets;const approvedPhotoSources=['my-ig-dctad4hkwmw-slide-1','my-ig-dctad4hkwmw-slide-3','my-ig-dctad4hkwmw-slide-4','my-ig-dctad4hkwmw-slide-12','my-ig-dctad4hkwmw-slide-13','my-ig-dctad4hkwmw-slide-14','my-ig-djt0fkttw4u-slide-1','my-ig-djt0fkttw4u-slide-3','my-ig-djt0fkttw4u-slide-4'];assert.equal(value.sources.filter(s=>approvedPhotoSources.includes(s.id)).length,9);value.sources=value.sources.filter(s=>!approvedPhotoSources.includes(s.id));const country=value.countries.find(c=>c.id==='malaysia');country.image='my-penang-hero-main-g3-v3';country.discovery.assetId=country.image;for(const c of value.cities){delete c.hero;delete c.entryImagePair;for(const p of c.places)delete p.images;for(const card of c.cards){delete card.assetId;delete card.focalPoint;delete card.imagePair;}}
 assert.equal(value.sources.filter(s=>refreshSources.includes(s.id)).length,5);value.sources=value.sources.filter(s=>!refreshSources.includes(s.id));
 const oldEurope=JSON.parse(readFileSync(new URL('trip/data/europe-approved-travel-v1.json',root),'utf8'));
 const nl=value.countries.find(c=>c.id==='netherlands'),oldNl=oldEurope.countries.find(c=>c.id==='netherlands');nl.image=oldNl.image;nl.discovery.assetId=oldNl.discovery.assetId;
 assert.equal(hash(JSON.stringify(value)),'2d0bbe97c7d469dbb5fbb048a3c0580b5d3bbadd033808d8273da3935dc5ca7f'); // Hiram 2026-12-02 16:43 拿掉實訪；全站審查 2026-12-02 B-9 meta、B-11 延伸閱讀後重新凍結；Hiram 2026-12-03 歐洲 16 景點 fact key 改正（arrival／duration 對調，標籤與內容不變）後重新凍結；Elio 單 7608055256（Hiram 12/11 11:31 全站聯盟連結）第 1 批：檳城 THE TOP、Entopia、升旗山加 booking 後重新凍結
});

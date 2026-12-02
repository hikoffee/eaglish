import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {travelHomeModel} from '../scripts/render-travel-home-r24.mjs';
import {renderHomepageTravelEntry} from '../scripts/homepage-travel-entry.mjs';

// Hiram 2026-12-02 ADH: a horizontal rail of every published destination, reordered per day and per phone.
const countries=travelHomeModel().countries;

test('homepage travel rail lists every published destination with real routes and responsive photos',()=>{
 const html=renderHomepageTravelEntry();
 assert.ok(countries.length>=9);
 for(const country of countries){
  assert.ok(html.includes(`href="${country.href}"`),country.id);
  assert.ok(html.includes(`data-country="${country.id}"`),country.id);
  assert.ok(existsSync(new URL('..'+country.href+'index.html',import.meta.url)),country.href);
  assert.ok(html.includes(`${country.guides.length} 份指南`));
 }
 assert.equal((html.match(/class="travel-entry-place"/g)||[]).length,countries.length);
 assert.equal((html.match(/loading="lazy"/g)||[]).length,countries.length);
 assert.equal((html.match(/srcset=/g)||[]).length,countries.length);
 assert.doesNotMatch(html,/<script|fetchpriority="high"|<canvas|globe\.js/);
 const page=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.ok(page.indexOf('id="catalog"')<page.indexOf('id="travel-entry"'));
 assert.ok(page.indexOf('id="travel-entry"')<page.indexOf('id="calendar"'));
 assert.match(page,/<script defer src="\/design\/travel-entry\.js\?v=20261202-rail"><\/script>/);
 const nav=page.match(/<nav class="content-nav"[\s\S]*?<\/nav>/)[0];
 assert.deepEqual([...nav.matchAll(/href="([^"]+)"/g)].slice(0,4).map(m=>m[1]),['#catalog','/everyday/','/calendar/','#coupon']); // 11/12 Hiram：鷹家日常入口放明顯
 assert.match(page,/<nav class="site-switcher"[\s\S]*?aria-label="鷹家選物誌">選物誌<\/a>[\s\S]*?aria-label="鷹家遠行所">遠行所<\/a>/);
 assert.match(page,/<a class="hero-travel-link" href="\/trip\/">/);
 assert.match(page,/<link rel="canonical" href="https:\/\/www.eaglish.store\/">/);
});

test('the rail script reorders by day and keeps seen destinations only in this browser',()=>{
 const js=readFileSync(new URL('../design/travel-entry.js',import.meta.url),'utf8');
 assert.match(js,/localStorage/);
 assert.doesNotMatch(js,/document\.cookie|fetch\(|XMLHttpRequest|sendBeacon/);
 assert.match(js,/86400e3/);
 assert.match(js,/IntersectionObserver/);
});

test('a future country reuses the rail and the homepage stays a bounded preview',()=>{
 const extra=Array.from({length:20},(_,i)=>({...structuredClone(countries[0]),id:'fixture-'+i,name:'測試 & 國家 '+i,href:'/trip/fixture-'+i+'/'}));
 const html=renderHomepageTravelEntry([...extra,...countries]);
 assert.ok(html.includes('測試 &amp; 國家 0'));
 assert.equal((html.match(/class="travel-entry-place"/g)||[]).length,12);
 assert.ok(html.includes('href="/trip/"'));
 assert.doesNotMatch(readFileSync(new URL('../index.html',import.meta.url),'utf8'),/\/trip\/fixture/);
});

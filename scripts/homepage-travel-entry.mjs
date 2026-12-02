import {travelHomeModel} from './render-travel-home-r24.mjs';

const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll("'",'&#39;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const EN={japan:'Japan',thailand:'Thailand',malaysia:'Malaysia',philippines:'Philippines',singapore:'Singapore',uae:'United Arab Emirates',norway:'Norway',netherlands:'Netherlands','new-zealand':'New Zealand'};
const MAX=12;

function photo(picture,position){
 const variants=[...picture.variants].sort((a,b)=>a.width-b.width).filter(v=>v.width<=960);
 const src=(variants.find(v=>v.width===640)||variants[0]).url;
 return `<img src="${esc(src)}" srcset="${esc(variants.map(v=>`${v.url} ${v.width}w`).join(', '))}" sizes="(max-width: 700px) 72vw, 260px" width="${picture.width}" height="${picture.height}" alt="${esc(picture.alt)}"${position?` style="object-position:${esc(position)}"`:''} loading="lazy" decoding="async">`;
}

// Hiram 2026-12-02 ADH: every published destination in a horizontal rail. The server HTML keeps one fixed,
// complete order (crawlable); design/travel-entry.js reorders it per day and per phone (unseen first).
export function renderHomepageTravelEntry(countries=travelHomeModel().countries){
 if(!countries.length)throw Error('Homepage travel entry needs at least one destination');
 const shown=countries.slice(0,MAX);
 return `<section class="travel-entry wrap" id="travel-entry" aria-labelledby="travel-entry-title">
  <div class="travel-entry-copy">
   <p class="eyebrow">鷹家遠行所 · 旅行指南</p>
   <h2 id="travel-entry-title">下一趟，<br>想一起去哪裡？</h2>
   <p>滑滑看，我們一家走過的 ${shown.length} 個國家。<br>從實訪照片找靈感，再看景點、交通與行程。</p>
   <a class="button primary" href="/trip/">探索所有目的地 <span aria-hidden="true">→</span></a>
  </div>
  <div class="travel-entry-rail-wrap">
   <div class="travel-entry-rail" data-travel-rail role="list" aria-label="遠行所目的地，左右滑動">${shown.map(c=>`<a class="travel-entry-place" role="listitem" data-country="${esc(c.id)}" href="${esc(c.href)}">
    <div class="travel-entry-photo">${photo(c.picture,c.position)}</div>
    <div class="travel-entry-caption">${EN[c.id]?`<span>${esc(EN[c.id].toUpperCase())}</span>`:''}<h3>${esc(c.name)} <span aria-hidden="true">→</span></h3><p>${c.guides.length} 份指南</p></div>
   </a>`).join('')}</div>
   <div class="travel-entry-rail-controls" hidden><button type="button" data-rail-prev aria-label="上一個目的地">←</button><button type="button" data-rail-next aria-label="下一個目的地">→</button></div>
  </div>
 </section>`;
}

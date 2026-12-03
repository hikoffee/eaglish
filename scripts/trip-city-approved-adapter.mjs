import {renderRelatedJournal} from './related-journal.mjs';
import {readFileSync} from 'node:fs';
import {validateApprovedTravelPackage,publicUrl,publicDiagramUrl,focalPoint} from '../trip/approved-travel-contract.mjs';
import {cityGuideTemplate,cityGuideHeader,cityGuideChapters,cityGuideBody,cityGuideTemplateStyle} from './trip-city-guide-template.mjs';
import {singaporePracticalCss} from './trip-singapore-practical-style.mjs';
import {plannerEntry,plannerAssets} from './trip-planner-entry.mjs';
import {prioritizeFirstTravelImage} from './trip-image-priority.mjs';
import {renderSiteNavigation} from './site-navigation.mjs';
import {renderApprovedCityPlanner} from './trip-approved-city-planner.mjs';
import {approvedParagraphs,approvedInlineText} from './trip-approved-text.mjs';
import {approvedPublicationFont} from './trip-approved-publication-font.mjs';
import {renderApprovedPhotoPair} from '../trip/approved-photo-pair.mjs';
import {factRows} from './trip-fact-icons.mjs';
const origin='https://www.eaglish.store';
export const escapeTravel=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const travelScriptJson=value=>JSON.stringify(value).replaceAll('<','\\u003c');
const esc=escapeTravel;
export const paragraphs=approvedParagraphs;
// Klook／KKday／Agoda links carrying our affiliate id are always marked sponsored, even as a cited source.
export const affiliateUrl=url=>/^https:\/\/www\.(klook|kkday|agoda)\.com\/.*[?&](aid|cid)=/.test(url);
export const travelLink=({url,label})=>`<a href="${esc(publicUrl(url))}"${url.startsWith('https://')?` target="_blank" rel="${affiliateUrl(url)?'sponsored nofollow noopener':'noopener noreferrer'}"`:''}>${esc(label)}</a>`;
export function approvedPicture(asset,{sizes='(max-width:700px) calc(100vw - 40px), 760px',focal,card=false}={}){
 if(card&&asset.cardPhoto)asset={...asset,...asset.cardPhoto};
 const v=asset.variants,src=v.find(v=>v.width===960)||v.at(-1);
 const pos=focal?`object-position:${focalPoint(focal).join('% ')}%;`:'';
 return `<img style="${pos}--photo-ratio:${asset.width}/${asset.height}" src="${esc(src.url)}" srcset="${esc(v.map(v=>`${v.url} ${v.width}w`).join(', '))}" sizes="${esc(sizes)}" width="${asset.width}" height="${asset.height}" alt="${esc(asset.alt)}" loading="lazy" fetchpriority="low" decoding="async">`;
}
export const approvedFigure=(asset,options)=>`<figure data-asset-id="${esc(asset.assetId)}">${approvedPicture(asset,options)}<figcaption>${esc(asset.caption)}</figcaption></figure>`;
export function approvedRouteDiagram(d){
 if(d.compact===true)return `<figure data-route-diagram="${esc(d.id)}" aria-label="${esc(d.title)}"><img src="${esc(publicDiagramUrl(d.url))}" width="${d.width}" height="${d.height}" alt="${esc(d.alt)}" loading="lazy" decoding="async"><figcaption><p>${esc(d.caption)}</p><p>交通資料核對：<time datetime="${d.checkedOn}">${d.checkedOn.replaceAll('-','.')}</time></p></figcaption></figure>`;
 return `<figure data-route-diagram="${esc(d.id)}" aria-label="${esc(d.title)}"><img src="${esc(publicDiagramUrl(d.url))}" width="${d.width}" height="${d.height}" alt="${esc(d.alt)}" loading="lazy" decoding="async"><figcaption><p>班表核對：<time datetime="${d.checkedOn}">${d.checkedOn.replaceAll('-','.')}</time></p><dl class="bkk-facts">${d.routes.map(r=>`<div><dt>${esc(r.title)}</dt><dd>${esc(r.sampleCaption)}${r.edgeLabels?.length?`<br>${r.edgeLabels.map(esc).join('；')}`:''}</dd></div>`).join('')}</dl><p>${esc(d.caption)}</p></figcaption></figure>`;
}
const columns=assets=>{const ratios=assets.map(a=>a.width/a.height),sum=ratios.reduce((a,b)=>a+b,0);return ratios.map(r=>(ratios.length*r/sum).toFixed(6)+'fr').join(' ');};
export function approvedAttractionGallery(images){
 if(![1,2,3].includes(images.length)||new Set(images.map(i=>i.assetId)).size!==images.length)throw Error('One to three distinct approved attraction images required');
 if(images.length===1)return `<div class="city-attraction-gallery city-attraction-gallery--single"><div class="city-gallery-lead">${approvedFigure(images[0])}</div></div>`;
 if(images.length===2)return `<div class="city-attraction-gallery city-attraction-gallery--pair"><div class="city-gallery-pair" style="--city-pair-columns:${columns(images)}">${images.map(a=>approvedFigure(a,{sizes:'(max-width:700px) calc(50vw - 24px), 380px'})).join('')}</div></div>`;
 return `<div class="city-attraction-gallery"><div class="city-gallery-lead">${approvedFigure(images[0])}</div><div class="city-gallery-pair" style="--city-pair-columns:${columns(images.slice(1))}">${images.slice(1).map(a=>approvedFigure(a,{sizes:'(max-width:700px) calc(50vw - 24px), 380px'})).join('')}</div></div>`;
}
// Legacy booking boxes keep rel="sponsored" on affiliate links and their disclosure.
const placeBooking=(b,level=3)=>b?`<aside class="bkk-booking"><h${level}>${esc(b.title)}</h${level}><p>${esc(b.intro)}</p><div class="actions">${b.links.map(l=>`<a class="button" href="${esc(l.url)}" target="_blank" rel="${l.sponsored?'sponsored nofollow ':''}noopener">${esc(l.label)} ↗</a>`).join('')}</div><p class="affiliate-note">聯盟連結</p></aside>`:'';
// 全站審查 2026-12-02 B-8：景點旁只留「聯盟連結」小字，完整揭露固定放文末一行，三頁同一句。
// 品牌依頁面實際的 sponsored 連結列出；原揭露帶折扣碼的頁面，文末照規定寫法保留折扣碼。
const affiliateBrands=[['klook','Klook'],['kkday','KKday'],['agoda','Agoda']];
export function affiliateDisclosure(html,notes=[]){
 const hrefs=[...html.matchAll(/<a\b[^>]*>/g)].map(m=>m[0]).filter(tag=>/\brel="sponsored\b/.test(tag)).map(tag=>tag.match(/\bhref="([^"]+)"/)?.[1]||'');
 const brands=affiliateBrands.filter(([host])=>hrefs.some(h=>h.includes(host))).map(([,name])=>name);
 if(!brands.length)return '';
 const codes=[['ZZKLOOK','部分商品結帳可用折扣碼 ZZKLOOK，以結帳頁為準。'],['KKDAYZZ','部分商品結帳可用折扣碼 KKDAYZZ，以結帳頁為準。']].filter(([code])=>notes.some(n=>n.includes(code))).map(([,t])=>t).join('');
 return `<p class="affiliate-note affiliate-disclosure">本頁含 ${brands.join('、')} 聯盟連結，透過連結購買我們可能獲得分潤，價格不變。${codes}</p>`;
}
const links=value=>`<div class="actions">${(value||[]).map(travelLink).join('')}</div>`;
export function renderApprovedFactsStory(place,{level=3,storyTitle='我們那次的小記錄'}={}){
 if(![3,4].includes(level))throw Error('Invalid practical heading level');
 const facts=['what','play','arrival','duration','availability','conditions'].map(key=>({key,...place.facts[key]}));
 return `${place.story?`<aside class="bkk-experience"><h${level}>${esc(storyTitle)}</h${level}>${paragraphs(place.story.paragraphs||[place.story.text])}</aside>`:''}<h${level}>實用資料</h${level}><dl class="bkk-facts">${factRows([...facts,...(place.extraFacts||[])],{esc,inline:approvedInlineText})}</dl>`;
}
export function approvedNavigationCards(city,assets){
 return `<section id="places"><h2>${cityGuideTemplate.labels.places}</h2><div class="bkk-overview city-approved-cards">${city.cards.map(card=>`<a href="#${esc(card.target)}" data-place-ref="${esc(city.places.find(p=>p.id===card.target).stableId)}" data-asset-id="${esc(card.assetId)}">${card.imagePair?renderApprovedPhotoPair(card.imagePair.map(id=>assets.get(id)),{sizes:'(max-width:700px) calc(25vw - 12px), 125px'}):approvedPicture(assets.get(card.assetId),{sizes:'(max-width:700px) calc(50vw - 24px), 250px',focal:card.focalPoint,card:true})}<span class="bkk-overview-copy"><strong>${esc(card.title)}</strong><span>${esc(card.play)}</span><small>${esc(card.time)}</small></span></a>`).join('')}</div></section>`;
}
// Up to three module photos share one row; four or more go two to a row so none shrink to a thumbnail.
function moduleGallery(ids,assets){
 const rows=ids.length>3?ids.reduce((out,id,i)=>(i%2?out.at(-1).push(id):out.push([id]),out),[]):ids.length?[ids]:[];
 return rows.map(row=>`<div class="city-module-gallery" style="--city-pair-columns:${columns(row.map(a=>assets.get(a)))}">${row.map(a=>approvedFigure(assets.get(a))).join('')}</div>`).join('');
}
// A migrated guide keeps the anchors other pages already link to (e.g. #dining → #food).
function withAnchorAliases(html,aliases={}){
 for(const [alias,target] of Object.entries(aliases)){
  const at=html.indexOf(`<section id="${target}"`);if(at<0)throw Error('Unknown anchor alias target '+target);
  const end=html.indexOf('>',at)+1;html=html.slice(0,end)+`<span id="${alias}" class="approved-anchor-alias" aria-hidden="true"></span>`+html.slice(end);
 }
 return html;
}
function moduleHtml(id,value,assets,{level=2}={}){
 return `<section id="${id}"${level===3?' class="city-module-subsection"':''}><h${level}>${esc(value.title)}</h${level}>${paragraphs(value.paragraphs)}${id==='arrival'&&value.diagram?approvedRouteDiagram(value.diagram):''}${value.diagrams?.length?`<div class="approved-route-panels">${value.diagrams.map(approvedRouteDiagram).join('')}</div>`:''}${moduleGallery(value.images||[],assets)}${(value.subsections||[]).map(s=>moduleHtml(s.id,s,assets,{level:3})).join('')}${links(value.links)}</section>`;
}
function chapterDetails(city,assets){
 const places=new Map(city.places.map(p=>[p.id,p]));
 return city.chapters.map(chapter=>`<section id="${chapter.id}" class="city-editorial-chapter"><h2>${esc(chapter.title)}</h2>${paragraphs(chapter.paragraphs||[])}${chapter.placeIds.map(id=>{const p=places.get(id);return `<section id="${p.id}" class="city-editorial-place" data-place-id="${p.stableId}"><h3>${esc(p.sectionTitle||p.title)}</h3>${paragraphs(p.paragraphs)}${approvedAttractionGallery(p.images.map(a=>assets.get(a)))}${renderApprovedFactsStory(p,{level:4,storyTitle:p.story?.title||'我們這次怎麼玩'})}${links(p.links)}${placeBooking(p.booking,4)}</section>`;}).join('')}</section>`).join('');
}
export function approvedTravelMetadata(page,country,faq,{publication=false,imageUrl,relatedPages=[]}={}){
 const url=origin+page.path,isCountry=page===country;
 const siteRuntime=publication?approvedPublicationFont()+'<script defer src="/site-runtime.js?v=20260914-analytics-v1"></script>':'';
 const crumbs=[{name:'鷹家遠行所',path:'/trip/'},...(country.singleDestination?[]:[{name:country.name,path:country.path}]),...(!isCountry?[{name:page.name,path:page.path}]:[])];
 const graph=[{'@type':isCountry?'CollectionPage':'Article',name:page.title,headline:page.title,description:page.description,inLanguage:'zh-Hant-TW',dateModified:page.updatedOn,mainEntityOfPage:url,...(imageUrl?{image:[origin+imageUrl]}:{}),...(isCountry?{hasPart:relatedPages.map(p=>({'@type':'WebPage',name:p.name,url:origin+p.path}))}:{author:{'@type':'Organization',name:page.author}})},{'@type':'BreadcrumbList',itemListElement:crumbs.map((v,i)=>({'@type':'ListItem',position:i+1,name:v.name,item:origin+v.path}))},{'@type':'FAQPage',mainEntity:faq.map(q=>({'@type':'Question',name:q.question,acceptedAnswer:{'@type':'Answer',text:q.answer}}))}];
 return `<meta name="robots" content="${publication?'index,follow,max-image-preview:large':'noindex,nofollow'}"><link rel="canonical" href="${url}"><meta property="og:url" content="${url}"><meta property="og:type" content="${isCountry?'website':'article'}"><meta property="og:title" content="${esc(page.title)}"><meta name="description" content="${esc(page.description)}"><meta property="og:description" content="${esc(page.description)}"><script type="application/ld+json">${travelScriptJson({'@context':'https://schema.org','@graph':graph})}</script>${siteRuntime}`;
}
export function renderApprovedCity(data,cityId,{publication=false}={}){
 const view=validateApprovedTravelPackage(data),city=view.cities.get(cityId);if(!city)throw Error('Unknown approved city');
 const country=view.countries.get(city.countryId),assets=view.assets;
 const breadcrumbs=country.singleDestination?`${travelLink({url:'/trip/',label:'鷹家遠行所'})} / <span aria-current="page">${esc(city.name)}</span>`:`${travelLink({url:'/trip/',label:'鷹家遠行所'})} / ${travelLink({url:country.path,label:country.name})} / <span aria-current="page">${esc(city.name)}</span>`;
 const header=cityGuideHeader({...city,images:city.hero.map(id=>assets.get(id)),eyebrow:city.englishName,breadcrumbs}, {esc,figure:approvedFigure}).replace('</h1>',`</h1>${city.subtitle?`<p class="city-subtitle">${esc(city.subtitle)}</p>`:''}`);
 const chapters=cityGuideChapters({details:[...(city.reading?[['day-reading',city.reading.title]]:[]),...(city.chapters||city.places).map(p=>[p.id,p.title])],extensions:city.extension?[['extension',city.extension.title]]:[],omit:['food','stay','arrival','rain'].filter(id=>!city[id])});
 const details=(city.reading?moduleHtml('day-reading',city.reading,assets):'')+(city.chapters?chapterDetails(city,assets):city.places.map(p=>`<section id="${p.id}" data-place-id="${p.stableId}"><h2>${esc(p.title)}</h2>${paragraphs(p.paragraphs)}${approvedAttractionGallery(p.images.map(a=>assets.get(a)))}${(p.additionalGalleries||[]).map(g=>`<h3>${esc(g.title)}</h3>${approvedAttractionGallery(g.images.map(a=>assets.get(a)))}`).join('')}${p.supportImages?.length?`<div class="city-module-gallery" style="--city-pair-columns:${columns(p.supportImages.map(a=>assets.get(a)))}">${p.supportImages.map(a=>approvedFigure(assets.get(a))).join('')}</div>`:''}${renderApprovedFactsStory(p)}${links(p.links)}${placeBooking(p.booking)}${renderRelatedJournal(p.relatedReading)}</section>`).join(''));
 const faq=`<section id="faq"><h2>${cityGuideTemplate.labels.faq}</h2>${city.faq.map(q=>`<details><summary>${esc(q.question)}</summary>${paragraphs([q.answer])}</details>`).join('')}</section>`;
 // The same source-owned routes back both the static fallback and controller.
 const plan=renderApprovedCityPlanner(city);
 const videos=`<section id="videos"><h2>${cityGuideTemplate.labels.videos}</h2>${links(city.videoSourceIds.map(id=>({url:view.sources.get(id).url,label:view.sources.get(id).label||id})))}</section>`;
 // Route articles that pass through this city lead the city's further reading, so each route has a way back in.
 const routeLinks=[...view.routes.values()].filter(r=>r.cityIds.includes(city.id)).map(r=>({url:r.path,label:r.name}));
 const extension=city.extension&&{...city.extension,links:[...routeLinks,...(city.extension.links||[]).filter(l=>!routeLinks.some(r=>r.url===l.url))]};
 const body=withAnchorAliases(cityGuideBody({places:approvedNavigationCards(city,assets),details,...Object.fromEntries(['food','stay','arrival','rain'].map(id=>[id,city[id]?moduleHtml(id,city[id],assets):''])),faq,plan,videos,extension:extension?moduleHtml('extension',extension,assets):''}),city.anchorAliases);
 const compat=readFileSync(new URL('../trip/approved-city-guide.css',import.meta.url),'utf8')+'\n'+singaporePracticalCss.replaceAll('.sg-guide','.approved-city-guide')+'\n'+readFileSync(new URL('../trip/approved-heading-hierarchy.css',import.meta.url),'utf8')+(city.chapters?'\n'+readFileSync(new URL('../trip/approved-editorial-chapters.css',import.meta.url),'utf8'):'');
 const html=`<!doctype html><html lang="zh-Hant-TW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(city.metadataTitle||city.title+'｜鷹家遠行所')}</title>${approvedTravelMetadata(city,country,city.faq,{publication,imageUrl:assets.get(city.hero[0]).variants.at(-1).url})}<meta property="og:image" content="${origin+assets.get(city.hero[0]).variants.at(-1).url}"><link rel="icon" href="/icons/favicon.svg">${cityGuideTemplateStyle({compatCss:compat})}${plannerAssets}<script defer src="/blog/reading-nav.js"></script></head><body class="bkk-guide city-guide approved-city-guide" data-reading-nav-instant><a class="skip" href="#main">跳到主要內容</a><header class="masthead wrap" data-reading-nav-chrome><a class="brand" href="/trip/" aria-label="鷹家遠行所首頁"><img src="/flights/assets/faraway-wordmark.svg" width="220" height="65" alt="鷹家遠行所"></a><nav aria-label="主要導覽"><a href="/trip/#destinations">目的地</a><a href="/trip/#guides">找玩法</a><a href="#plan">排行程</a></nav></header><main id="main"><header class="article-header wrap bkk-header" data-city-guide-template="${cityGuideTemplate.id}">${header}</header><div class="article-layout wrap"><nav class="toc guide-nav" data-reading-nav aria-label="文章目錄">${chapters.map(([id,label])=>`<a href="#${id}">${esc(label)}</a>`).join('')}</nav><article class="prose">${body}${city.places.some(p=>p.booking)?affiliateDisclosure(body,city.places.filter(p=>p.booking).map(p=>p.booking.note)):''}</article></div></main>${plannerEntry}<footer class="footer"><div class="footer-inner wrap"><p>© 鷹式一家 Eaglish Family</p>${travelLink(country.singleDestination?{url:'/trip/',label:'回鷹家遠行所'}:{url:country.path,label:'回'+country.name+'旅行總覽'})}</div></footer>${renderSiteNavigation(city.path)}</body></html>`;
 return prioritizeFirstTravelImage(city.chapters?html.replace('</head>','<script type="module" src="/trip/approved-editorial-navigation.mjs"></script></head>').replace('class="bkk-guide city-guide approved-city-guide"','class="bkk-guide city-guide approved-city-guide approved-chapter-guide"'):html);
}

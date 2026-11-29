import {readFile,stat} from 'node:fs/promises';
import {existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import sharp from 'sharp';
import {regions} from '../trip/new-zealand-data.mjs';
import {approvedTravelRegistrations} from './trip-approved-registration.mjs';

const root=resolve(import.meta.dirname,'..');
const pages=['/trip/','/trip/new-zealand/','/trip/new-zealand/christchurch/','/trip/new-zealand/akaroa/',...regions.map(region=>region.route)];
const maxBytes=width=>width<=640?120_000:width<=960?220_000:400_000;
const approved=approvedTravelRegistrations(root);
for(const {data} of approved)pages.push(...data.countries.map(p=>p.path),...data.cities.map(p=>p.path));
const approvedUrls=new Set(approved.flatMap(({data})=>data.assets.flatMap(a=>[...a.variants,...(a.cardPhoto?.variants||[])].map(v=>v.url))));
const imageBudget=(width,url)=>approvedUrls.has(url)&&width>960?409600:maxBytes(width);
pages.push('/trip/guides/cebu-bohol-with-kids/');
pages.push('/trip/singapore/');
const hotelReceipt=resolve(root,'trip/data/cebu-bohol-hotel-publication-v1.json');
if(existsSync(hotelReceipt))pages.push(...JSON.parse(readFileSync(hotelReceipt)).pages.filter(p=>p.articleType==='hotel').map(p=>p.slug));
let checked=0;
for(const page of pages){
 const html=await readFile(resolve(root,page.slice(1),'index.html'),'utf8');
 for(const [tag] of html.matchAll(/<img\b[^>]*>/g)){
  const src=tag.match(/\bsrc="(\/trip\/assets\/[^"?]+\.webp)"/)?.[1];
  if(!src)continue;
  const srcPath=resolve(root,'.'+src);
  const [srcMeta,srcFile]=await Promise.all([sharp(srcPath).metadata(),stat(srcPath)]);
  if(srcMeta.width>1440||srcFile.size>imageBudget(srcMeta.width,src))throw new Error(`${page}: fallback ${src} is ${srcMeta.width}px/${srcFile.size} bytes; use a compressed desktop variant`);
  const srcset=tag.match(/\bsrcset="([^"]+)"/)?.[1];
  const sizes=tag.match(/\bsizes="([^"]+)"/)?.[1];
  // A single source that is itself phone-sized (the 480/640px Taiwan place cards) already
  // meets the <=640px rule; it must still declare its size and stay lazy.
  if(!srcset&&!sizes&&srcMeta.width<=640){
   if(!/\bloading="lazy"/.test(tag)||tag.match(/\bwidth="(\d+)"/)?.[1]!==String(srcMeta.width)||tag.match(/\bheight="(\d+)"/)?.[1]!==String(srcMeta.height))throw new Error(`${page}: ${src} needs lazy loading and its real width/height`);
   checked++;continue;
  }
  if(!srcset||!sizes)throw new Error(`${page}: ${src} needs srcset and sizes`);
  const variants=[...srcset.matchAll(/(\/trip\/assets\/[^\s,]+\.webp)\s+(\d+)w/g)];
  if(variants.length<2||!variants.some(v=>Number(v[2])<=640))throw new Error(`${page}: ${src} needs a <=640px variant`);
  for(const [,url,declared] of variants){
   const path=resolve(root,'.'+url);
   const [meta,file]=await Promise.all([sharp(path).metadata(),stat(path)]);
   const width=Number(declared);
   if(meta.width!==width)throw new Error(`${page}: ${url} declares ${width}px, actual ${meta.width}px`);
   if(file.size>imageBudget(width,url))throw new Error(`${page}: ${url} is ${file.size} bytes; budget ${imageBudget(width,url)}`);
   checked++;
  }
 }
}
console.log(`Trip image check: ${checked} responsive candidates across ${pages.length} pages within size budgets.`);

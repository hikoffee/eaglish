// Turns the video frames listed in trip/data/japan-fukuoka-okinawa-frames-v1.json
// into published WebP sizes (/trip/assets/<assetId>-{640,960,1440}.webp), each kept
// under the approved byte budgets. A frame with a crop is cut to that box first.
// The JPEG frames come from Kingdom results/TRIP-JP-002 outside this repo; pass its
// folder (<dir>/<videoId>/frames/<file>). Same steps as uae-frames-v1.mjs.
// Run: node scripts/migrate/japan-fukuoka-okinawa-frames-v1.mjs <dir>
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {root} from './legacy-approved-helpers.mjs';

const dir=process.argv[2];if(!dir)throw Error('Usage: japan-fukuoka-okinawa-frames-v1.mjs <frames-dir>');
const manifest=JSON.parse(readFileSync(resolve(root,'trip/data/japan-fukuoka-okinawa-frames-v1.json'),'utf8'));
const budget=width=>width<=640?120000:width<=960?220000:409600;
let made=0;
for(const f of manifest.frames){
 const source=resolve(dir,f.video,'frames',f.file);if(!existsSync(source))throw Error('Missing frame '+source);
 const bytes=readFileSync(source);
 if(createHash('sha256').update(bytes).digest('hex')!==f.sourceSha256)throw Error('Frame bytes changed '+f.file);
 const box=f.crop||{x:0,y:0,width:f.sourceWidth,height:f.sourceHeight};
 for(const target of [640,960,1440].filter(w=>w<=box.width)){
  const out=resolve(root,`trip/assets/${f.assetId}-${target}.webp`);
  let quality=82,buffer;
  do{buffer=await sharp(bytes).extract({left:box.x,top:box.y,width:box.width,height:box.height}).resize({width:target,kernel:'lanczos3'}).webp({quality}).toBuffer();quality-=6;}while(buffer.length>budget(target)&&quality>40);
  if(buffer.length>budget(target))throw Error(`Over budget ${f.assetId}-${target}: ${buffer.length}`);
  writeFileSync(out,buffer);made++;
 }
}
console.log('WebP variants written',made,'for',manifest.frames.length,'frames');

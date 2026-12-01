// 行程試排的「一天時間軸」公版：任何城市、任何一天，只要有時段（blocks）就畫。
// 一條線從第一段開始到最後一段結束；線段長度按實際時間等比例，圖示放在線段中間、時數在圖示下方，
// 交會點（每個時刻）不被任何東西蓋住。寬畫面橫著畫，手機直著畫。下方原本的時段清單是無障礙版本，
// 所以這張圖 aria-hidden。
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mins=t=>{const [h,m]=String(t).split(':').map(Number);return h*60+m;};

// 24×24 線條圖示
const ICONS={
 activity:'<path d="M9 11a3 3 0 1 0 6 0a3 3 0 0 0 -6 0"/><path d="M17.657 16.657l-4.243 4.243a2 2 0 0 1 -2.827 0l-4.244 -4.243a8 8 0 1 1 11.314 0z"/>',
 market:'<path d="M6.331 8h11.339a2 2 0 0 1 1.977 2.304l-1.255 8.152a3 3 0 0 1 -2.966 2.544h-6.852a3 3 0 0 1 -2.965 -2.544l-1.255 -8.152a2 2 0 0 1 1.977 -2.304z"/><path d="M9 11v-5a3 3 0 0 1 6 0v5"/>',
 transit:'<path d="M5 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/><path d="M15 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/><path d="M5 17h-2v-6l2 -5h9l4 5h1a2 2 0 0 1 2 2v4h-2m-4 0h-6m-6 -6h15m-6 0v-5"/>',
 meal:'<path d="M4 10h16a1 1 0 0 1 1 1c0 3.5 -3 7 -9 7s-9 -3.5 -9 -7a1 1 0 0 1 1 -1z"/><path d="M8 20h8"/><path d="M9 4c-.5 1 .5 2 0 3"/><path d="M13 4c-.5 1 .5 2 0 3"/>',
 rest:'<path d="M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454z"/>',
};
const KIND_LABEL={activity:'行程',market:'逛市集',transit:'移動',meal:'用餐',rest:'休息'};
const MALAYSIA_KIND={transfer:'transit',transfer_check_in:'transit',check_in:'transit',rest:'rest',rest_transfer:'rest',transfer_rest:'rest',meal_rest:'meal',meal_rest_transfer:'meal',meal_transfer:'meal',meal_stroll:'meal',visit:'activity',embedded_activity:'activity',optional_slot:'activity'};

const head=text=>{const s=String(text||'').trim(),colon=s.indexOf('：');return (colon>0?s.slice(0,colon):s.split(/[，；。（(]/)[0]).trim();};
export function dayLineKind(block){
 if(MALAYSIA_KIND[block.kind])return MALAYSIA_KIND[block.kind];
 const h=head(block.description),places=block.placeIds?.length||0;
 if(/^(早餐|午餐|晚餐|用餐)/.test(h))return 'meal';
 if(!places){
  if(/^(從|轉往|前往|返回|移動|搭)|搭(地鐵|車|捷運|計程車|巴士|電車|纜車|船)|車程|移動/.test(h))return 'transit';
  if(/^回(住宿|飯店|酒店|住處)|午休|午睡/.test(h))return 'rest';
  if(/早餐|午餐|晚餐|用餐|吃/.test(h))return 'meal';
  if(/休息/.test(h))return 'rest';
 }
 const lead=String(block.description||'').split('。')[0];
 if(/市集|夜市|小店|商場|購物/.test(places?lead:h))return 'market';
 if(/早餐|午餐|晚餐/.test(h))return 'meal';
 return 'activity';
}
// 粗估寬度（全形 1、半形 0.55）
const width=s=>[...s].reduce((n,c)=>n+(c.charCodeAt(0)<0x2e80?0.55:1),0);
function clip(s,max){
 if(width(s)<=max)return s;let out='';for(const c of s){if(width(out+c)>max-1)break;out+=c;}return out.trimEnd()+'…';
}
export function dayLineLabel(block,places,kind=dayLineKind(block)){
 const h=head(block.description);if(h&&width(h)<=14)return h;
 const titles=(block.placeIds||[]).map(id=>places.get(id)?.title).filter(Boolean);
 if(titles.length)return titles.length>1?clip(titles[0],12)+' 等':titles[0];
 return KIND_LABEL[kind];
}
export function formatDuration(m){
 if(m<60)return `${m} 分`;
 if(m%30===0)return `${m/60} 小時`;
 return `${Math.floor(m/60)} 小時 ${m%60} 分`;
}
// 把清單拆成線段：時段之間若有空檔，補一段「自由時間」虛線。
export function dayLineSegments(day,places=new Map()){
 const blocks=(day.blocks||[]).filter(b=>/^\d{1,2}:\d{2}$/.test(b.start)&&/^\d{1,2}:\d{2}$/.test(b.end)&&mins(b.end)>mins(b.start));
 if(blocks.length<2)return [];
 const out=[];
 blocks.forEach((b,i)=>{
  const prev=out.at(-1);
  if(prev&&mins(b.start)>prev.to)out.push({kind:'gap',from:prev.to,to:mins(b.start),start:prev.end,end:b.start,label:'自由時間'});
  const kind=dayLineKind(b),from=Math.max(mins(b.start),prev?prev.to:0);
  if(mins(b.end)<=from)return;
  out.push({kind,from,to:mins(b.end),start:prev&&from>mins(b.start)?prev.end:b.start,end:b.end,label:dayLineLabel(b,places,kind)});
 });
 return out;
}
const T=(x,y,s,cls,anchor='middle')=>`<text x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" class="${cls}" text-anchor="${anchor}">${esc(s)}</text>`;
const icon=(kind,cx,cy,size,cls)=>{const k=size/24;return `<g class="${cls}" transform="translate(${+(cx-size/2).toFixed(1)} ${+(cy-size/2).toFixed(1)}) scale(${+k.toFixed(4)})" stroke-width="${+(1.5/k).toFixed(3)}">${ICONS[kind]}</g>`;};
const hm=m=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;

function wide(segs){
 const W=720,X0=40,X1=W-40,t0=segs[0].from,t1=segs.at(-1).to,k=(X1-X0)/(t1-t0),X=m=>X0+(m-t0)*k,LY=78,o=[];
 segs.forEach((s,i)=>{
  if(s.kind==='gap')return;
  const xa=X(s.from),xb=X(s.to),cx=(xa+xb)/2,room=Math.max(xb-xa,0);
  const max=Math.max(5,Math.min(13,(room*1.8)/13));
  const up=i%2===0,lines=[[clip(s.label,max),'dl-label'+(s.kind==='rest'?' dl-label-rest':'')],[`${s.start}–${s.end}`,'dl-range']];
  if(up){o.push(`<line x1="${+cx.toFixed(1)}" y1="${LY-40}" x2="${+cx.toFixed(1)}" y2="${LY-21}" class="dl-leader"/>`);o.push(T(cx,LY-62,lines[0][0],lines[0][1]),T(cx,LY-46,lines[1][0],lines[1][1]));}
  else{o.push(`<line x1="${+cx.toFixed(1)}" y1="${LY+52}" x2="${+cx.toFixed(1)}" y2="${LY+66}" class="dl-leader"/>`);o.push(T(cx,LY+82,lines[0][0],lines[0][1]),T(cx,LY+98,lines[1][0],lines[1][1]));}
 });
 for(const s of segs){
  const xa=X(s.from),xb=X(s.to),cx=(xa+xb)/2,room=xb-xa;
  if(s.kind==='gap'){o.push(`<line x1="${+xa.toFixed(1)}" y1="${LY}" x2="${+xb.toFixed(1)}" y2="${LY}" class="dl-gap"/>`);continue;}
  if(s.kind==='rest'&&room>26)o.push(`<rect x="${+(xa+7).toFixed(1)}" y="${LY-16}" width="${+(room-14).toFixed(1)}" height="32" rx="16" class="dl-rest"/>`);
  else o.push(`<line x1="${+xa.toFixed(1)}" y1="${LY}" x2="${+xb.toFixed(1)}" y2="${LY}" class="${s.kind==='transit'?'dl-move':s.kind==='rest'?'dl-rest-line':'dl-stay'}"/>`);
  if(room>=36){
   if(s.kind!=='rest')o.push(`<circle cx="${+cx.toFixed(1)}" cy="${LY}" r="14" class="dl-badge"/>`);
   o.push(icon(s.kind,cx,LY,s.kind==='rest'?20:17,s.kind==='rest'?'dl-icon dl-icon-rest':'dl-icon'));
  }
  if(room>=46)o.push(T(cx,LY+40,formatDuration(s.to-s.from),'dl-dur'+(s.kind==='rest'?' dl-dur-rest':'')));
 }
 const bounds=[...new Set(segs.flatMap(s=>[s.from,s.to]))];
 let lastTime=-99;
 for(const m of bounds){
  o.push(`<circle cx="${+X(m).toFixed(1)}" cy="${LY}" r="4.5" class="dl-dot"/>`);
  if(X(m)-lastTime>=34){o.push(T(X(m),LY+22,hm(m),'dl-time'));lastTime=X(m);}
 }
 return `<svg class="approved-day-line-wide" viewBox="0 0 ${W} ${LY+110}" xmlns="http://www.w3.org/2000/svg" focusable="false">${o.join('')}</svg>`;
}

function tall(segs){
 const W=340,LX=104,TX=130,Y0=16,o=[];let y=Y0;
 const rows=segs.map(s=>{const h=Math.max(s.kind==='gap'?28:58,(s.to-s.from)*0.62);const r={...s,ya:y,yb:y+h};y+=h;return r;});
 for(const s of rows){
  const cy=(s.ya+s.yb)/2,room=s.yb-s.ya;
  if(s.kind==='gap'){o.push(`<line x1="${LX}" y1="${+s.ya.toFixed(1)}" x2="${LX}" y2="${+s.yb.toFixed(1)}" class="dl-gap"/>`,T(TX,cy+4,'自由時間','dl-range','start'));continue;}
  if(s.kind==='rest')o.push(`<rect x="${LX-16}" y="${+(s.ya+7).toFixed(1)}" width="32" height="${+(room-14).toFixed(1)}" rx="16" class="dl-rest"/>`);
  else o.push(`<line x1="${LX}" y1="${+s.ya.toFixed(1)}" x2="${LX}" y2="${+s.yb.toFixed(1)}" class="${s.kind==='transit'?'dl-move':'dl-stay'}"/>`);
  if(s.kind!=='rest')o.push(`<circle cx="${LX}" cy="${+cy.toFixed(1)}" r="14" class="dl-badge"/>`);
  o.push(icon(s.kind,LX,cy,s.kind==='rest'?20:17,s.kind==='rest'?'dl-icon dl-icon-rest':'dl-icon'));
  o.push(T(LX-24,cy+5,formatDuration(s.to-s.from),'dl-dur'+(s.kind==='rest'?' dl-dur-rest':''),'end'));
  o.push(T(TX,cy-2,clip(s.label,16),'dl-label'+(s.kind==='rest'?' dl-label-rest':''),'start'),T(TX,cy+15,`${s.start}–${s.end}`,'dl-range','start'));
 }
 const bounds=[...new Set(rows.flatMap(s=>[s.ya,s.yb]))];
 for(const b of bounds)o.push(`<circle cx="${LX}" cy="${+b.toFixed(1)}" r="4.5" class="dl-dot"/>`);
 return `<svg class="approved-day-line-tall" viewBox="0 0 ${W} ${Math.ceil(y+Y0)}" xmlns="http://www.w3.org/2000/svg" focusable="false">${o.join('')}</svg>`;
}

export function renderDayLine(day,places=new Map()){
 const segs=dayLineSegments(day,places);if(!segs.length)return '';
 const kinds=new Set(segs.map(s=>s.kind));
 const legend=[['stay','行程',kinds.has('activity')||kinds.has('market')||kinds.has('meal')],['move','移動',kinds.has('transit')],['rest','休息',kinds.has('rest')],['gap','自由時間',kinds.has('gap')]].filter(l=>l[2]);
 return `<figure class="approved-day-line" aria-hidden="true">${wide(segs)}${tall(segs)}<figcaption>${legend.map(([k,t])=>`<span class="dl-key dl-key-${k}">${t}</span>`).join('')}<span>線段長度大致按時間比例</span></figcaption></figure>`;
}

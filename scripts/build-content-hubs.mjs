import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {articleIdentity,articlePublication,isKnowledgeArticle} from './content-identity.mjs';

export function buildContentHubs({root=new URL('../',import.meta.url)}={}) {
const {catalog,escape:e}=createRequire(import.meta.url)(fileURLToPath(new URL('product-content.js',root)));
const origin='https://www.eaglish.store';
const clusters=JSON.parse(readFileSync(new URL('config/content-clusters.json',root),'utf8')).clusters.map(c=>({...c,articles:[...c.articles]}));
const metadata=JSON.parse(readFileSync(new URL('config/content-articles.json',root),'utf8'));
if(metadata.version!==1||!metadata.articles||Array.isArray(metadata.articles))throw Error('Invalid content article metadata');
const entries=Object.values(catalog);
const knowledge=new Map();
for(const [slug,descriptor] of Object.entries(metadata.articles)) {
 const identity=articleIdentity(slug,entries.find(p=>p.article===`/blog/${slug}/`),descriptor);
 if(!isKnowledgeArticle(identity))continue;
 const cluster=clusters.find(c=>c.id===identity.cluster);
 if(!cluster)throw Error('Unknown knowledge cluster: '+identity.cluster);
 if(!existsSync(new URL(`blog/${slug}/index.html`,root)))throw Error('Missing knowledge article: '+slug);
 if(!cluster.articles.includes(slug))cluster.articles.push(slug);
 knowledge.set(slug,{article:`/blog/${slug}/`,title:identity.title,excerpt:identity.description,image:identity.image,alt:identity.alt,knowledge:true});
}
const readingEntry=slug=>entries.find(p=>p.article===`/blog/${slug}/`)||knowledge.get(slug);
// 延伸閱讀分類（Hiram 2026-12-02 定 ADGJL）：config/reading-shelves.json 每篇歸一類；
// 底部最多 8 條＝同類 4＋兩個順路分類各 2。沒有分類表時（測試用的小樣本）全部當同一類。
const shelfPath=new URL('config/reading-shelves.json',root);
const shelfConfig=existsSync(shelfPath)?JSON.parse(readFileSync(shelfPath,'utf8')):null;
if(shelfConfig&&(shelfConfig.version!==1||!Array.isArray(shelfConfig.shelves)||!shelfConfig.articles))throw Error('Invalid reading shelves');
const topicConfigPath=new URL('config/article-topics.json',root);
const topicTags=existsSync(topicConfigPath)?JSON.parse(readFileSync(topicConfigPath,'utf8')).articles||{}:{};
const shelves=shelfConfig?shelfConfig.shelves:[{id:'all',title:'延伸閱讀',intro:'',neighbors:[]}];
const shelfById=new Map(shelves.map(s=>[s.id,s]));
for(const s of shelves)for(const n of s.neighbors)if(!shelfById.has(n)||n===s.id)throw Error('Unknown neighbor shelf: '+n);
const SAME=4,NEIGHBOR=2;
const plain=t=>String(t||'').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/&quot;/g,'"').trim();
const cleanTitle=t=>plain(t).replace(/｜(?:鷹家選物誌|鷹式一家)$/,'').replace(/｜(?:鷹家選物誌|鷹式一家)$/,'').trim();
const norm=t=>String(t||'').toLowerCase().replace(/[\s'’·・.,，、｜|&＆()（）\-–—_:：!！?？]/g,'');
// 品牌改成標題下的小字；標題已經有品牌名（去掉國名、取第一段）就不再顯示。
const brandLabel=(brand,title)=>{
 if(!brand)return '';
 const core=brand.replace(/^(?:法國|美國|瑞士|丹麥|比利時|加拿大|澳洲|德國|日本|韓國|英國|台灣)\s*/,'').split(/[｜|]/)[0].trim();
 const t=norm(title);
 // 品牌名任一段（英文字或連續中文，至少兩個字）已在標題裡，就算標題有品牌。
 const parts=core.split(/[\s＋+&＆]+/).flatMap(w=>w.match(/[A-Za-z0-9'’.]+|[一-鿿]+/g)||[]).map(norm).filter(w=>w.length>=2);
 if(!parts.length||parts.some(w=>t.includes(w)||(/^[一-鿿]/.test(w)&&w.length>=3&&t.includes(w.slice(0,3)))))return '';
 return core;
};
const smallImage=src=>{
 if(!src)return null;
 const clean=src.split('?')[0];
 for(const candidate of [clean.replace(/\.webp$/,'-480.webp'),clean.replace(/\/[^/]+\.webp$/,'/product-card-480.webp'),clean.replace(/\/[^/]+\.webp$/,'/cover-480.webp'),clean]){
  if(candidate.startsWith('/assets/')&&existsSync(new URL(candidate.slice(1),root)))return candidate;
 }
 return null;
};
const guideData=slug=>{const f=new URL(`data/guides/${slug}.json`,root);return existsSync(f)?JSON.parse(readFileSync(f,'utf8')):null;};
const articleOutputs=[];
const pages=readdirSync(new URL('blog/',root),{withFileTypes:true}).filter(x=>x.isDirectory()).flatMap(x=>{
 let html;try{html=readFileSync(new URL(`blog/${x.name}/index.html`,root),'utf8');}catch{return [];}
 const slug=x.name;
 const entry=entries.find(p=>p.article===`/blog/${slug}/`);
 const identity=articleIdentity(slug,entry,metadata.articles[slug]);
 const schema=[...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].flatMap(m=>{const v=JSON.parse(m[1]);return v['@graph']||[v];}).find(v=>v['@type']==='Article');
 const cluster=clusters.find(c=>c.articles.includes(slug));
 const publication=articlePublication(identity,schema);
 const shelfId=shelfConfig?shelfConfig.articles[slug]:'all';
 if(!shelfById.has(shelfId))throw Error(`Article ${slug} needs a shelf in config/reading-shelves.json`);
 const guide=guideData(slug);
 // 延伸閱讀與選物指南卡片優先用商品條目的 readingTitle（短標題，例如 Kamee 不帶折扣碼；全站審查 2026-12-02 B-14）。
 const title=cleanTitle(isKnowledgeArticle(identity)?identity.title:(entry?.readingTitle||html.match(/<title>(.*?)<\/title>/s)?.[1]||entry?.title));
 const description=plain(isKnowledgeArticle(identity)?identity.description:(entry?.excerpt||html.match(/<meta name="description" content="([^"]*)"/)?.[1]||''));
 return [{slug,html,entry,identity,schema,cluster,publication,shelfId,
  href:`/blog/${slug}/`,title,description,brand:entry?brandLabel(entry.brands[0],title):'',
  thumb:smallImage(entry?(entry.cardImage||entry.image):identity.image),knowledge:isKnowledgeArticle(identity),
  date:publication.modified||publication.published||publication.prepared||'',county:guide?.county||null,
  // 文中「接著讀」已經列過的文章，底部就不再重複。
  series:new Set((guide?.related||[]).map(([href])=>href)),
  manual:[...new Set([...(identity.relatedArticles||[]),...(metadata.articles[slug]?.relatedArticles||[])])],
  topicTags:topicTags[slug]||[]}];
});
const bySlug=new Map(pages.map(p=>[p.slug,p]));
const spread=(from,to)=>parseInt(createHash('sha256').update(from+'>'+to).digest('hex').slice(0,8),16);
const rank=(page,list)=>list.filter(c=>c.slug!==page.slug&&!page.series.has(c.href)).sort((a,b)=>{
 const ma=page.manual.indexOf(a.slug),mb=page.manual.indexOf(b.slug);
 if((ma>=0)!==(mb>=0))return ma>=0?-1:1;if(ma>=0&&ma!==mb)return ma-mb;
 // Hiram 12/11 10:51 決定 A：同類裡先排和這篇共同主題多的（config/article-topics.json）。
 const pt=page.topicTags||[],ta=(a.topicTags||[]).filter(t=>pt.includes(t)).length,tb=(b.topicTags||[]).filter(t=>pt.includes(t)).length;
 if(ta!==tb)return tb-ta;
 const ca=!!(page.county&&a.county===page.county),cb=!!(page.county&&b.county===page.county);
 if(ca!==cb)return ca?-1:1;
 // 相關度：原本同一個大主題（cluster）的排前面。
 const ka=!!(page.cluster&&a.cluster?.id===page.cluster.id),kb=!!(page.cluster&&b.cluster?.id===page.cluster.id);
 if(ka!==kb)return ka?-1:1;
 // 同一天更新的很多（11/29 搬家），同分時依「這一頁＋候選」固定輪替，連結才不會集中在字母前面幾篇。
 return b.date.localeCompare(a.date)||spread(page.slug,a.slug)-spread(page.slug,b.slug)||a.slug.localeCompare(b.slug);
});
const members=id=>pages.filter(p=>p.shelfId===id);
const rowHtml=p=>`<li><a href="${p.href}">${p.thumb?`<img src="${e(p.thumb)}" width="56" height="56" alt="" aria-hidden="true" loading="lazy" decoding="async">`:'<span class="rr-thumb" aria-hidden="true"></span>'}<span class="rr-text"><span class="rr-title">${e(p.title)}</span>${p.brand?`<span class="rr-brand">${e(p.brand)}</span>`:''}</span></a></li>`;
const articles=pages.map(page=>{
 const {slug,entry,identity,cluster}=page;
 for(const s of identity.relatedArticles||[])if(!readingEntry(s)&&!bySlug.has(s))throw Error('Missing reviewed related article: '+s);
 const shelf=shelfById.get(page.shelfId);
 const groups=[[shelf,rank(page,members(shelf.id)).slice(0,SAME),true],...shelf.neighbors.map(id=>[shelfById.get(id),rank(page,members(id)).slice(0,NEIGHBOR),false])].filter(([,list])=>list.length);
 const catalogueLink=entry?.planBrands?'/?p='+encodeURIComponent(entry.brands[0].replace(/飯店$/,'')):'/#product-'+(entry?.id||'');
 const more=shelfConfig?(id,label)=>`<a class="rr-all" href="/guides/#${id}">${label}</a>`:()=>'';
 const related=`<!-- related-reading:start --><nav class="related-reading" aria-label="延伸閱讀"><h2>延伸閱讀</h2><p class="rr-sub">同類先看，再看順路會用到的。</p>${groups.map(([s,list,same])=>`<section class="rr-shelf${same?' is-same':''}"><div class="rr-head"><h3>${e(s.title)}${same&&shelfConfig?'<span class="rr-tag">同類</span>':''}</h3>${more(s.id,same?`看全部${s.title}`:'看全部')}</div><ul>${list.map(rowHtml).join('')}</ul></section>`).join('')}<p class="rr-foot"><a href="/how-we-select/">我們怎麼選物</a>${entry?` · <a href="${e(catalogueLink)}">回到${e(entry.displayName||entry.brands[0])}商品介紹</a>`:''}</p></nav><!-- related-reading:end -->`;
 let html=page.html.replace(/<!-- related-reading:start -->[\s\S]*?<!-- related-reading:end -->/g,'');
 if(!html.includes('</main>'))throw Error('Missing article main: '+slug);
 html=html.replace('</main>',related+'</main>');
 html=html.replace(/<link rel="stylesheet" href="\/content-hubs\.css\?v=[^"]*">/,'<link rel="stylesheet" href="/content-hubs.css?v=20261202-shelves">');
 if(!html.includes('content-hubs.css'))html=html.replace('</head>','<link rel="stylesheet" href="/content-hubs.css?v=20261202-shelves">\n</head>');
 articleOutputs.push([new URL(`blog/${slug}/index.html`,root),html]);
 return {slug,url:origin+`/blog/${slug}/`,title:html.match(/<title>(.*?)<\/title>/s)?.[1]||entry?.title,
  ...identity,
  topics:page.schema?.keywords||[],cluster:cluster?.id||null,...page.publication,
  sourceHash:createHash('sha256').update(html).digest('hex')};
});
const manifest={version:1,origin,articles};
// Validate all descriptors and lifecycle dates before writing any article.
for(const [path,html] of articleOutputs)writeFileSync(path,html);
writeFileSync(new URL('content-index.json',root),JSON.stringify(manifest,null,2)+'\n');
const shell=(path,title,description,body)=>`<!doctype html><html lang="zh-Hant-TW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(title)}｜鷹家選物誌</title><meta name="description" content="${e(description)}"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="${origin}${path}"><meta property="og:url" content="${origin}${path}"><meta property="og:title" content="${e(title)}｜鷹家選物誌"><meta property="og:description" content="${e(description)}"><meta property="og:type" content="website"><meta property="og:image" content="${origin}/logo-eaglish-text.png"><link rel="stylesheet" href="/content-hubs.css?v=20261202-shelves"><script src="/site-runtime.js" defer></script><script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':path==='/guides/'?'CollectionPage':'AboutPage',url:origin+path,name:title,inLanguage:'zh-Hant-TW',publisher:{'@type':'Organization',name:'鷹式一家',url:origin+'/'}})}</script></head><body class="guide-page"><header><a href="/">鷹家買物社</a><nav aria-label="網站導覽"><a href="/blog/">選物誌</a><a href="/guides/">選購指南</a><a href="/how-we-select/">我們怎麼選物</a></nav></header><main><h1>${e(title)}</h1>${body}</main><footer><a href="/#catalog">回到商品目錄 →</a></footer></body></html>`;
const aliases=Object.entries(shelfConfig?.aliases||{});
const guideCard=p=>`<li><a href="${p.href}"><h3>${e(p.knowledge?p.title:(p.entry?.displayName||p.entry?.brands[0]||p.title))}</h3><p>${e(p.description)}</p><span>${p.knowledge?'閱讀知識指南':'閱讀完整選購筆記 →'}</span></a></li>`;
const guide=`<p class="lead">不用先記住品牌。先找到你正在解決的問題，再進入對應的選購筆記。</p><nav aria-label="選購主題">${shelves.map(s=>`<a href="#${s.id}">${e(s.title)}</a>`).join(' · ')}</nav>${shelves.map(s=>`${aliases.filter(([,to])=>to===s.id).map(([from])=>`<span id="${from}" class="anchor-alias"></span>`).join('')}<section id="${s.id}"><h2>${e(s.title)}</h2>${s.intro?`<p>${e(s.intro)}</p>`:''}<ul class="guide-cards">${rank({slug:'',series:new Set(),manual:[],county:null,cluster:null},members(s.id)).map(guideCard).join('')}</ul></section>`).join('')}<p>想知道照片與規格怎麼整理？<a href="/how-we-select/">看看我們的選物方式</a>。</p>`;
const about=`<p class="lead">我們希望選物誌不只是告訴你「有什麼可以買」，也幫你判斷「什麼才適合現在的生活」。</p><section><h2>鷹式一家是誰</h2><p>「鷹式一家」是一個家庭的品牌名稱，也是這個網站所有文章的作者署名。家裡有兩個男孩，我們把帶孩子吃飯、出門、學習、旅行時真的用到、看到的東西記下來。署名統一寫「鷹式一家」，不另外標個人姓名。</p><p>網站分成三個部分：<a href="/">鷹家買物社</a>放當期團購與常駐折扣碼；<a href="/blog/">鷹家選物誌</a>放選購筆記、知識指南和使用紀錄；<a href="/trip/">鷹家遠行所</a>放親子旅行的目的地與行程。社群帳號在 Facebook、Instagram、YouTube 和 TikTok，名稱都是鷹式一家。</p></section><section><h2>先看問題，再看商品</h2><p>年齡、使用空間、同行人數、喜歡的口味，都可能比品項名稱更重要。文章會整理用途、差異與限制，讓你先縮小選擇，而不是每件都推薦。</p></section><section><h2>生活紀錄與廠商資料，分開說明</h2><p>有照片不代表每款都親自使用過。無法核對的款式、測試與使用心得，不應當成確定資訊。</p><p><a href="/blog/playzu/">看我們家的地墊紀錄</a> · <a href="/blog/kietla-kids-sunglasses/">看真實配戴照片</a> · <a href="/blog/caesar-kenting/">看選房筆記與旅行影片</a></p></section><section><h2>規格用來比較，不用來替代需求</h2><p>尺寸、容量、適用年齡和方案條件，依文章列出的商品或官方來源整理。看似相近的兩個數值，可能採不同測量條件；無法用相同基準比較時，會保留差異，不把推測寫成規格。</p></section><section><h2>團購合作與當期條件</h2><p>本站提供團購合作商品與選購內容，購買入口會連到廠商賣場。付款、配送、取消和售後依各賣場規則。舊文中的活動案例不等於現在的價格；選好當期品項、日期與人數後，請再次確認訂單總額與條件。</p></section><section><h2>工具協助整理，內容仍需要核對</h2><p>我們使用 AI 協助整理資料與規劃閱讀方式。真實產品圖片、引用來源、數字與文章內容仍須核對，不能用生成圖冒充使用紀錄。選物誌統一以「鷹式一家」為作者；文章上的更新日期代表內容更新，不表示每次開團都重新測試過所有商品。</p></section><section><h2>一篇文章怎麼寫出來</h2><ol><li><strong>先講結論</strong>：開頭先回答讀者最想知道的事，例如怎麼選、要注意什麼。</li><li><strong>來源寫清楚</strong>：規格、價格條件、法規與官方說明，附上來源連結和整理日期；查不到的就寫查不到，不用推測補齊。</li><li><strong>親身經驗另外標示</strong>：只有我們家真的用過、去過的，才寫成使用紀錄或旅行紀錄；其他來自廠商或官方的資訊，會寫明出處。</li><li><strong>定期更新</strong>：內容有實質修改時更新文章日期；團購檔期、價格和庫存以當期團購頁為準。</li></ol></section><section><h2>合作與連結怎麼標示</h2><p>文章裡的團購連結和聯盟連結，透過連結購買時我們可能獲得回饋，價格不會因此變高；這類連結會標示為贊助連結（sponsored），文末也會有一行揭露。合作與否不改變我們寫出商品限制和不適合的情況。</p></section><section><h2>看到錯誤或有不同經驗？</h2><p>可以透過<a href="https://www.instagram.com/eaglish.fam/" rel="noopener noreferrer" target="_blank">鷹式一家 Instagram</a>回饋，附上文章連結和需要確認的段落，讓我們知道要核對哪一筆資料。</p></section>`;
for(const [path,title,desc,body] of [['/guides/','從問題開始，找到適合你的選購方向','從親子用品、飯店住宿、餐桌送禮到居家清潔，先辨認使用需求，再閱讀鷹式一家整理的商品比較、真實紀錄與選購筆記。',guide],['/how-we-select/','我們怎麼選物','鷹家選物誌如何整理真實生活照片、廠商規格與團購條件：區分親身使用、來源資訊與推論，幫助讀者做出適合自己的選擇。',about]]){
 mkdirSync(new URL(path.slice(1),root),{recursive:true});writeFileSync(new URL(path.slice(1)+'index.html',root),shell(path,title,desc,body));
}
return manifest;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
 const manifest=buildContentHubs();
 console.log(`Built 2 reading hubs, ${manifest.articles.length} reciprocal article links and source-hashed content index`);
}

// Adds two Japan guides to trip/data/japan-approved-travel-v1.json (Kingdom
// TRIP-JP-002 batch 1):
//  - /trip/guides/fukuoka-with-kids/: our July 2025 Fukuoka trip with the two boys
//    (JA8u9hZ7_oY LaLaport and KidZania; VuxP9r4kjpc Dazaifu, Kyushu National
//    Museum and Tenjin) plus the autumn 2026 trip the two of us took without the
//    children (0HE3fNTPKvc: Ichiran's main shop, motsunabe, Nokonoshima).
//  - /trip/guides/okinawa-north-with-kids/: our 2026 three-day trip to northern
//    Okinawa (JSXlCKDIkZ4: Nago, Kouri Island, Churaumi Aquarium, Junglia).
// What only the videos show is written as that year's experience; current prices,
// hours and rules are only what the official pages said on 2026-12-03 (Kingdom
// results/TRIP-JP-002/official-facts-batch1.md). Segments and quotes:
// results/TRIP-JP-002/<videoId>/{segments,evidence-quotes}.md.
// Photos are the frames in trip/data/japan-fukuoka-okinawa-frames-v1.json (run
// japan-fukuoka-okinawa-frames-v1.mjs first). A place with no frame of its own is
// left out, and a city joins the package only with three hero frames and at least
// one place; until the frames arrive the script changes nothing.
// The script is idempotent: it removes what it added before re-adding it, then
// updates the Japan country page and binds the package bytes in the registration.
// Run: node scripts/migrate/japan-fukuoka-okinawa-v1.mjs
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {root,publishedVariants} from './legacy-approved-helpers.mjs';

const pkgPath=resolve(root,'trip/data/japan-approved-travel-v1.json');
const pkg=JSON.parse(readFileSync(pkgPath,'utf8'));
const manifest=JSON.parse(readFileSync(resolve(root,'trip/data/japan-fukuoka-okinawa-frames-v1.json'),'utf8'));
const checkedOn='2026-12-03',updatedOn='2026-12-03';
const CITY_IDS=['fukuoka','okinawa-north'];

// Start from the package without anything this script added earlier.
const frameIds=new Set(manifest.frames.map(f=>f.assetId));
pkg.sources=pkg.sources.filter(s=>!s.id.startsWith('fo-'));
pkg.assets=pkg.assets.filter(a=>!frameIds.has(a.assetId)&&!a.assetId.startsWith('jp-fo-'));
pkg.cities=pkg.cities.filter(c=>!CITY_IDS.includes(c.id));
const japan=pkg.countries.find(c=>c.id==='japan');
japan.cityIds=japan.cityIds.filter(id=>!CITY_IDS.includes(id));
pkg.coverage.cityIds=pkg.coverage.cityIds.filter(id=>!CITY_IDS.includes(id));

const sources=new Map(pkg.sources.map(s=>[s.id,s]));
const add=s=>{if(!sources.has(s.id))sources.set(s.id,s);return s.id;};
const own='鷹式一家自有影片。';
const yt=id=>'https://www.youtube.com/watch?v='+id;
const video=(id,videoId,label)=>add({id,kind:'youtube',url:yt(videoId),label,rights:own});
const clip=(id,videoId,seconds,label)=>add({id,kind:'youtube',url:`${yt(videoId)}&t=${seconds}s`,label,rights:own});
const official=(id,url,label)=>add({id,kind:'official',url,label,checkedOn,rights:'第一方公開資訊摘要；照片不採用'});

const V={kz:'JA8u9hZ7_oY',dz:'VuxP9r4kjpc',two:'0HE3fNTPKvc',oki:'JSXlCKDIkZ4'};
const v={
 kz:video('fo-v-kz',V.kz,'福岡 LaLaport 與 KidZania 一日（2025）'),
 dz:video('fo-v-dz',V.dz,'太宰府一蘭、天滿宮、九州國立博物館與天神逛街（2025）'),
 two:video('fo-v-two',V.two,'爸媽兩人的福岡：改飛熊本、一蘭總本店與能古島（2026）'),
 oki:video('fo-v-oki',V.oki,'北沖繩三天兩夜：古宇利島、美麗海水族館與 Junglia（2026）')
};
const c={
 // JA8u9hZ7_oY — LaLaport and KidZania Fukuoka, July 2025
 lala:clip('fo-c-lala',V.kz,0,'福岡第一站：LaLaport 福岡'),
 taxi:clip('fo-c-taxi',V.kz,97,'計程車司機推薦他喜歡的甜點店'),
 rain:clip('fo-c-rain',V.kz,153,'下雨天選 LaLaport'),
 kzEnglish:clip('fo-c-kz-english',V.kz,165,'KidZania 英語場與日語場的職業數'),
 kzIntro:clip('fo-c-kz-intro',V.kz,417,'KidZania 福岡：孩子自己進去工作'),
 kzBook:clip('fo-c-kz-book',V.kz,468,'先到大廳預約工作'),
 kzHospital:clip('fo-c-kz-hospital',V.kz,553,'在恩當臨床工學技士，在熙在外面哭'),
 kzQuiz:clip('fo-c-kz-quiz',V.kz,646,'5 分鐘的職業適性問答'),
 kzSushi:clip('fo-c-kz-sushi',V.kz,722,'兩兄弟一起做壽司'),
 kzMovie:clip('fo-c-kz-movie',V.kz,853,'在恩做熊的動畫'),
 kzShop:clip('fo-c-kz-shop',V.kz,867,'KidZo 只能在園內用，最低 50'),
 kzSummary:clip('fo-c-kz-summary',V.kz,910,'在恩最喜歡做壽司'),
 hub:clip('fo-c-hub',V.kz,263,'福岡航班多：從福岡進出九州、一日生活圈'),
 lalaShop:clip('fo-c-lala-shop',V.kz,974,'答應兩兄弟各挑一個玩具'),
 lalaKids:clip('fo-c-lala-kids',V.kz,1044,'替妹妹挑衣服'),
 sweets:clip('fo-c-sweets',V.kz,1121,'北海道哈密瓜甜點與冷凍草莓糖葫蘆'),
 kzStay:clip('fo-c-kz-stay',V.kz,1280,'LaLaport 待到晚上 7 點，KidZania 3 到 4 小時'),
 // VuxP9r4kjpc — Dazaifu, Kyushu National Museum and Tenjin, July 2025
 suica:clip('fo-c-suica',V.dz,38,'手機 Suica 與付款方式'),
 nishitetsu:clip('fo-c-nishitetsu',V.dz,89,'搭西鐵往太宰府'),
 gokaku:clip('fo-c-gokaku',V.dz,194,'一蘭太宰府參道店的五角合格碗'),
 split:clip('fo-c-split',V.dz,238,'座位少，全家拆開坐'),
 chopsticks:clip('fo-c-chopsticks',V.dz,328,'五角形筷子，孩子很快吃完'),
 taste:clip('fo-c-taste',V.dz,352,'跟台灣一蘭比較口味'),
 umegae:clip('fo-c-umegae',V.dz,389,'參道上的梅枝餅'),
 ox:clip('fo-c-ox',V.dz,444,'天滿宮排隊摸神牛、自動手水'),
 shrine:clip('fo-c-shrine',V.dz,468,'天滿宮像孔廟，考生來求合格'),
 park:clip('fo-c-park',V.dz,480,'だざいふ遊園地：入園費與設施票券'),
 gem:clip('fo-c-gem',V.dz,506,'挖寶石 200 日圓'),
 ride:clip('fo-c-ride',V.dz,746,'兩兄弟自己坐的 300 日圓設施'),
 parkCost:clip('fo-c-park-cost',V.dz,785,'遊園地幾乎都是日本家庭'),
 museum:clip('fo-c-museum',V.dz,821,'九州國立博物館'),
 photo:clip('fo-c-photo',V.dz,861,'有標記的展品不能拍'),
 kidsRoom:clip('fo-c-kids-room',V.dz,874,'適合孩子的展區，兩兄弟玩很久'),
 brunch:clip('fo-c-brunch',V.dz,1147,'走 15 分鐘去吃早午餐'),
 uniqlo:clip('fo-c-uniqlo',V.dz,1431,'UNIQLO 一次買 31,000 日圓'),
 donki:clip('fo-c-donki',V.dz,1484,'天神唐吉訶德退稅加優惠券'),
 underground:clip('fo-c-underground',V.dz,1544,'天神地下街找咖啡店休息'),
 // 0HE3fNTPKvc — the two of us, autumn 2026
 two:clip('fo-c-two',V.two,0,'這趟只有爸媽兩人'),
 reroute:clip('fo-c-reroute',V.two,183,'福岡滿位，改飛熊本'),
 train:clip('fo-c-train',V.two,838,'熊本到博多：指定席被分開，乘客主動換位'),
 locker:clip('fo-c-locker',V.two,866,'博多站置物櫃全滿，改用行李寄放'),
 motsu:clip('fo-c-motsu',V.two,1140,'牛腸鍋'),
 motsuPrice:clip('fo-c-motsu-price',V.two,1280,'牛腸鍋一人 3,990 日圓、強棒麵'),
 honten:clip('fo-c-honten',V.two,1505,'一蘭本社總本店排隊'),
 hontenWait:clip('fo-c-honten-wait',V.two,1636,'說要等 60–80 分鐘，實際約 30 分鐘'),
 noko:clip('fo-c-noko',V.two,1974,'爸爸提議去能古島看花'),
 ferry:clip('fo-c-ferry',V.two,2035,'週末加開的渡輪'),
 bus:clip('fo-c-bus',V.two,2061,'能古島等巴士，走路要 51 分鐘'),
 bbq:clip('fo-c-bbq',V.two,2131,'能古島アイランドパーク：買票、BBQ 看海'),
 families:clip('fo-c-families',V.two,2320,'園內很多日本家庭'),
 athletic:clip('fo-c-athletic',V.two,2478,'體能遊具'),
 flowers:clip('fo-c-flowers',V.two,2558,'10 月的大理花與大波斯菊'),
 books:clip('fo-c-books',V.two,2674,'3,000 冊繪本的兒童書區'),
 sled:clip('fo-c-sled',V.two,2768,'滑草：15 分鐘 300 日圓'),
 halfDay:clip('fo-c-half-day',V.two,2882,'能古島可以玩半天到一天'),
 // JSXlCKDIkZ4 — northern Okinawa, 2026
 flight:clip('fo-c-flight',V.oki,29,'台灣飛沖繩約一小時'),
 carSeat:clip('fo-c-car-seat',V.oki,55,'租車與兒童座椅的認證貼紙'),
 airbnb:clip('fo-c-airbnb',V.oki,170,'名護的三房 Airbnb'),
 beach:clip('fo-c-beach',V.oki,263,'住處走 5 分鐘的海灘'),
 nagoMall:clip('fo-c-nago-mall',V.oki,353,'名護的定食店與嬰幼兒用品店'),
 kouri:clip('fo-c-kouri',V.oki,838,'早上到古宇利島'),
 mosquito:clip('fo-c-mosquito',V.oki,905,'防蚊、防曬'),
 crab:clip('fo-c-crab',V.oki,932,'抓到寄居蟹，不能帶走'),
 heart:clip('fo-c-heart',V.oki,1002,'心形岩'),
 tower:clip('fo-c-tower',V.oki,1079,'古宇利海洋塔：自動駕駛電動車'),
 shells:clip('fo-c-shells',V.oki,1138,'在熙最愛的貝殼展'),
 top:clip('fo-c-top',V.oki,1213,'海洋塔頂與黑糖試吃'),
 shrimp:clip('fo-c-shrimp',V.oki,1298,'古宇利島的蒜味蝦飯'),
 chura:clip('fo-c-chura',V.oki,1800,'抵達美麗海水族館'),
 glass:clip('fo-c-glass',V.oki,1843,'坐在大水槽玻璃下，舟夏盯著看'),
 shark:clip('fo-c-shark',V.oki,1927,'鯊魚為什麼要一直游'),
 night:clip('fo-c-night',V.oki,2090,'吃完晚餐回名護'),
 jgRain:clip('fo-c-jg-rain',V.oki,2102,'Junglia 那天下大雨'),
 jgTicket:clip('fo-c-jg-ticket',V.oki,2187,'線上票與海外旅客通道'),
 jgCave:clip('fo-c-jg-cave',V.oki,2398,'戴安全帽鑽洞窟'),
 jgSafari:clip('fo-c-jg-safari',V.oki,2521,'Dinosaur Safari 與 rider switch'),
 jgLunch:clip('fo-c-jg-lunch',V.oki,2725,'鳥巢座位的午餐'),
 jgPlay:clip('fo-c-jg-play',V.oki,2763,'設施偏互動體驗'),
 jgBuggy:clip('fo-c-jg-buggy',V.oki,2979,'Buggy Voltage'),
 jgEnd:clip('fo-c-jg-end',V.oki,3217,'雨停了，在熙說喜歡 Junglia'),
 okiWrap:clip('fo-c-oki-wrap',V.oki,3269,'三天兩夜的總結：推薦住名護')
};
const o={
 kzFee:official('fo-o-kz-fee','https://www.kidzania.jp/membersite/reserve/fee','KidZania 福岡 料金・プラン一覧'),
 kzTop:official('fo-o-kz-top','https://www.kidzania.jp/fukuoka/','KidZania 福岡 首頁'),
 kzAccess:official('fo-o-kz-access','https://www.kidzania.jp/fukuoka/access/','KidZania 福岡 交通'),
 kzFaq:official('fo-o-kz-faq','https://www.kidzania.jp/guide/faq','KidZania 常見問題'),
 kzEnglish:official('fo-o-kz-english','https://www.kidzania.jp/fukuoka/english/','KidZania 福岡 英語活動'),
 lalaHours:official('fo-o-lala-hours','https://mitsui-shopping-park.com/lalaport/fukuoka/hour/','LaLaport 福岡 營業時間'),
 ichiranSando:official('fo-o-ichiran-sando','https://ichiran.com/shop/kyushu/dazaifu-sando/','一蘭 太宰府參道店'),
 ichiranHonten:official('fo-o-ichiran-honten','https://ichiran.com/shop/kyushu/souhonten/','一蘭 本社總本店'),
 tmTop:official('fo-o-tm-top','https://www.dazaifutenmangu.or.jp/','太宰府天滿宮 參拜時間'),
 tmAbout:official('fo-o-tm-about','https://www.dazaifutenmangu.or.jp/about','太宰府天滿宮 介紹'),
 tmAccess:official('fo-o-tm-access','https://www.dazaifutenmangu.or.jp/access','太宰府天滿宮 交通'),
 tmFaq:official('fo-o-tm-faq','https://www.dazaifutenmangu.or.jp/faq','太宰府天滿宮 常見問題'),
 dzy:official('fo-o-dzy-ticket','https://www.dazaifuyuuenchi.com/ticket/','だざいふ遊園地 營業時間與票價'),
 kyuhaku:official('fo-o-kyuhaku-visit','https://www.kyuhaku.jp/visit/visit_top.html','九州國立博物館 參觀資訊'),
 ajippa:official('fo-o-kyuhaku-ajippa','https://www.kyuhaku.jp/exhibition/exhibition_info04.html','九州國立博物館 體驗展區あじっぱ'),
 exhibit:official('fo-o-kyuhaku-exhibit','https://www.kyuhaku.jp/exhibition/exhibition_info01.html','九州國立博物館 文化交流展'),
 nokoInfo:official('fo-o-noko-info','https://nokonoshima.com/info','のこのしまアイランドパーク 營業時間與入園費'),
 nokoAccess:official('fo-o-noko-access','https://nokonoshima.com/access','のこのしまアイランドパーク 交通'),
 nokoFlowers:official('fo-o-noko-flowers','https://nokonoshima.com/flowers','のこのしまアイランドパーク 花'),
 churaTop:official('fo-o-chura-top','https://churaumi.okinawa/','沖繩美麗海水族館 首頁'),
 churaHour:official('fo-o-chura-hour','https://churaumi.okinawa/guide/hour/','沖繩美麗海水族館 營業時間'),
 churaFee:official('fo-o-chura-fee','https://churaumi.okinawa/guide/info/','沖繩美麗海水族館 入館費'),
 churaAccess:official('fo-o-chura-access','https://churaumi.okinawa/guide/access/','沖繩美麗海水族館 交通'),
 churaBaby:official('fo-o-chura-baby','https://churaumi.okinawa/guide/baby/','沖繩美麗海水族館 帶嬰幼兒'),
 jgTicket:official('fo-o-jg-ticket','https://junglia.jp/ticket','Junglia 票券'),
 jgHours:official('fo-o-jg-hours','https://junglia.jp/opening-hours','Junglia 營業時間'),
 jgAccess:official('fo-o-jg-access','https://junglia.jp/access','Junglia 交通'),
 jgSafari:official('fo-o-jg-safari','https://junglia.jp/attractions/dinosaur-safari','Junglia Dinosaur Safari'),
 jgFinding:official('fo-o-jg-finding','https://junglia.jp/attractions/finding-dinosaurs','Junglia Finding Dinosaurs'),
 jgBuggy:official('fo-o-jg-buggy','https://junglia.jp/attractions/buggy-voltage-fun-adventure-course','Junglia Buggy Voltage'),
 kotTop:official('fo-o-kot-top','https://www.kouri-oceantower.com/','古宇利海洋塔 介紹'),
 kotFacility:official('fo-o-kot-facility','https://www.kouri-oceantower.com/facility.html','古宇利海洋塔 營業時間、入園費與交通'),
 geoFukuoka:official('fo-o-geo-fukuoka','https://www.city.fukuoka.lg.jp/','福岡市 官方網站'),
 geoNago:official('fo-o-geo-nago','https://www.city.nago.okinawa.jp/','名護市 官方網站')
};
const kindOf=ids=>ids.every(id=>sources.get(id).kind==='official')?'source_based':ids.some(id=>sources.get(id).kind==='official')?'source_based_and_experience':'experience';
const fact=(label,value,sourceIds)=>({label,value,sourceIds,kind:kindOf(sourceIds),checkedOn});
const facts=([what,play,arrival,duration,availability,conditions])=>({
 what:fact('是什麼',...what),play:fact('怎麼玩',...play),arrival:fact('交通',...arrival),
 duration:fact('建議停留',...duration),availability:fact('營業／場次',...availability),conditions:fact('雨天與天候',...conditions)});

// Frames → assets (lineage: the delivered 1920px frame and its crop box).
const frames=manifest.frames;
const assets=frames.map(f=>{
 const sid=add({id:'fo-frame-'+f.assetId.replace(/^jp-/,''),kind:'youtube',url:`${yt(f.video)}&t=${Math.floor(f.seconds)}s`,label:f.caption,rights:'鷹式一家自有影片畫格。'});
 const variants=publishedVariants(f.assetId),master=variants.at(-1);
 const box=f.crop||{x:0,y:0,width:f.sourceWidth,height:f.sourceHeight};
 return {assetId:f.assetId,width:master.width,height:master.height,alt:f.alt,caption:f.caption,focalPoint:[50,50],sourceIds:[sid],variants,
  lineage:{sourceSha256:f.sourceSha256,sourceWidth:f.sourceWidth,sourceHeight:f.sourceHeight,kind:'video-frame',activePicture:box,pts:Math.round(f.seconds*90000),timebase:'1/90000'}};
});
const pics=key=>frames.filter(f=>f.place===key).map(f=>f.assetId).slice(0,3);
const story=(paragraphs,sourceIds)=>({title:'我們這次怎麼玩',text:paragraphs.join(''),paragraphs,sourceIds});
const place=p=>({...p,images:pics(p.id),sourceIds:[...new Set([...Object.values(p.facts).flatMap(f=>f.sourceIds),...p.story.sourceIds])]});
const sub=(id,title,paragraphs,sourceIds,links=[])=>({id,title,paragraphs,sourceIds,links,...(pics(id).length?{images:pics(id)}:{})});
const withImages=(module,key)=>pics(key).length?{...module,images:pics(key)}:module;

// ---------- Fukuoka ----------
const fukuokaPlaces=[
 place({id:'kidzania-fukuoka',stableId:'jp-fukuoka-kidzania',title:'KidZania 福岡：孩子自己上班、賺 KidZo',locality:'福岡市博多區（LaLaport 福岡內）',
  paragraphs:['KidZania 是給孩子的職業體驗城市，福岡館在 LaLaport 福岡裡。孩子換上制服，到醫院、壽司店、動畫工作室這些「店」裡工作，做完領園內的貨幣 KidZo，再拿去園內的店花掉或存起來。',
   '大人不能進工作區，只能在外面看。工作人員說日文；官網另有英語活動，我們去的那天沒有英語場，孩子聽不懂也跟著動作做完。'],
  facts:facts([
   ['孩子的職業體驗設施，在 LaLaport 福岡的 KidZania 棟 2 樓。',[o.kzAccess,c.kzIntro]],
   ['先到大廳預約想做的工作，再去各職業區體驗；做完領 KidZo，可以在園內的店換東西。在恩這天做了醫院、壽司和動畫三項。',[c.kzBook,c.kzSummary]],
   ['官網寫 LaLaport 福岡有巴士總站：JR 竹下站搭路線巴士約 4 分鐘、西鐵大橋站搭直行巴士約 10 分鐘、博多巴士總站約 20 分鐘。我們從市區搭計程車過去。',[o.kzAccess,c.taxi]],
   ['我們在 KidZania 待了 3 到 4 小時，加上在 LaLaport 吃飯、逛街，從白天待到晚上 7 點。',[c.kzStay]],
   ['採預約制，官網每月 1 日 10:00 開放三個月內的預約。兩部制的日子第 1 部 9:00–14:30、第 2 部 15:30–20:00，也有 9 點起停留 8 小時的一部制票。兩部制平日第 1 部 3–12 歲 4,800 日圓、16 歲以上 2,500 日圓，假日和長假較貴。2 歲以下免費但不能參加活動；不能只訂孩子或只訂大人的票。',[o.kzFee,o.kzTop,o.kzFaq]],
   ['全在室內，下雨天也能玩。我們去那天福岡下雨，就是因為這樣才排 LaLaport。',[c.rain,o.kzAccess]]]),
  story:story(['在熙一開始很怕生，原本排了照顧新生兒的工作，最後在外面哭，沒有做成。在恩在醫院當臨床工學技士，負責按機器；出來說工作人員講的都是日文、他聽不懂，還是賺了 10 KidZo。',
   '等做壽司的空檔，工作人員把媽媽帶去一個約 5 分鐘的問答站，問了很多問題，替在恩選出三種適合的工作。在熙想去太空訓練，又不敢自己去，最後跟哥哥一起做壽司；他說不會做，在恩馬上說：「我幫他做。」到了園內的店，最便宜的東西也要 50 KidZo，在恩決定把錢存起來。'],[c.kzHospital,c.kzQuiz,c.kzSushi,c.kzShop]),
  links:[{label:'KidZania 福岡 料金・プラン',url:'https://www.kidzania.jp/membersite/reserve/fee'},{label:'KidZania 福岡 交通',url:'https://www.kidzania.jp/fukuoka/access/'}]}),
 place({id:'lalaport-fukuoka',stableId:'jp-fukuoka-lalaport',title:'LaLaport 福岡：下雨天待一整天的購物中心',locality:'福岡市博多區',
  paragraphs:['LaLaport 福岡在博多區那珂，KidZania 福岡就在裡面。館內有 3COINS、ZARA、UNIQLO、玩具店和美食街，我們排在福岡第一天，正好遇到下雨。',
   '去程的計程車司機一聽我們要去 LaLaport，主動拿手機給我們看他最喜歡的甜點店。在日本很少遇到司機這樣跟我們聊天。'],
  facts:facts([
   ['博多區那珂的大型購物中心，KidZania 福岡在裡面。',[o.kzAccess,c.lala]],
   ['逛 3COINS、童裝和玩具店，吃館內的甜點。我們答應兩兄弟各挑一個玩具，也替妹妹挑了衣服。',[c.lalaShop,c.lalaKids]],
   ['地址是博多區那珂 6-23-1，館內有巴士總站，官網寫從博多巴士總站搭路線巴士約 20 分鐘。我們搭計程車去。',[o.kzAccess,c.taxi]],
   ['我們從中午前待到晚上 7 點，大部分時間給 KidZania。',[c.kzStay]],
   ['商店與服務 10:00–21:00，餐廳與美食街 11:00–22:00，平日假日相同；部分店家時間不同。',[o.lalaHours]],
   ['整天都在室內，下雨不影響。館內的拉麵我們覺得偏鹹，隔天就去吃一蘭。',[c.rain,c.kzStay]]]),
  story:story(['買完東西，我們吃了早上司機推薦的北海道哈密瓜甜點，還有一支冷凍草莓糖葫蘆，草莓和外面的糖衣都是冰的，孩子邊吃邊喊冰。',
   '我們 2025 年那次，館內童裝一件 7,500 日圓，約台幣 1,500 元，媽媽覺得不算貴。兩兄弟各挑了一個玩具，說好是今天上班的獎勵。'],[c.sweets,c.lalaKids,c.lalaShop]),
  links:[{label:'LaLaport 福岡 營業時間',url:'https://mitsui-shopping-park.com/lalaport/fukuoka/hour/'}]}),
 place({id:'ichiran-dazaifu',stableId:'jp-fukuoka-ichiran-dazaifu',title:'一蘭太宰府參道店：五角形的合格碗',locality:'太宰府市（天滿宮參道）',
  paragraphs:['一蘭是福岡起家的豚骨拉麵店，太宰府參道店開在往天滿宮的參道上。這間店專門做「合格」：碗是五角形，日文的「五角」和「合格」音近，碗緣畫著合格繪馬，連筷子也是五角形。',
   '官網寫這間的「合格麵」特別做成 59 公分長，是一般的兩倍多；店員打招呼也用「幸福」「合格」。'],
  facts:facts([
   ['一蘭在太宰府參道上的分店，用五角形的合格碗。',[o.ichiranSando,c.gokaku]],
   ['坐一人一格的味集中座位吃豚骨拉麵，看看碗和筷子的五角形。',[o.ichiranSando,c.chopsticks]],
   ['在天滿宮參道上，搭西鐵到太宰府站走過去。店家沒有停車場。',[o.ichiranSando,c.nishitetsu]],
   ['排隊入座、一碗吃完，接著逛參道。孩子吃得很快。',[c.gokaku,c.chopsticks]],
   ['官網營業時間 9:00–19:00，最後點餐 18:45；味集中座位 16 席，沒有桌位。',[o.ichiranSando]],
   ['座位少，我們全家被拆開坐。官網寫店內有兒童餐具。',[c.split,o.ichiranSando]]]),
  story:story(['這天早上 10 點半才出門，就為了這碗拉麵搭西鐵到太宰府，同一班車上好像很多人都是來吃一蘭的。座位是一格一格的，空位不多，我們只好拆開坐。',
   '在恩很快就吃完，說自己「神速」；麵沒吃乾淨的被大人笑說考試不合格。大人覺得味道跟台灣的一蘭差不多，店裡大概一半是外國客。'],[c.nishitetsu,c.gokaku,c.split,c.chopsticks,c.taste]),
  links:[{label:'一蘭 太宰府參道店',url:'https://ichiran.com/shop/kyushu/dazaifu-sando/'}]}),
 place({id:'dazaifu-tenmangu',stableId:'jp-fukuoka-dazaifu-tenmangu',title:'太宰府天滿宮：摸神牛、吃梅枝餅',locality:'太宰府市',
  paragraphs:['太宰府天滿宮供奉學問之神菅原道真，是全日本天滿宮的總本宮。日本考生會來這裡祈求合格；從西鐵太宰府站出來就是參道，兩旁是梅枝餅和伴手禮的店。',
   '境內有好幾尊臥牛像，官網寫一共 11 尊，大家排隊摸牛祈福。だざいふ遊園地就在境內，九州國立博物館也有電扶梯連過去，可以排成一天。'],
  facts:facts([
   ['供奉菅原道真的天滿宮總本宮，考生會來祈求合格。',[o.tmAbout,c.shrine]],
   ['走參道吃梅枝餅、排隊摸神牛、在手水舍洗手。',[c.umegae,c.ox,o.tmFaq]],
   ['官網寫從博多搭地鐵到天神，換西鐵在二日市轉太宰府線，約 60 分鐘，太宰府站下車走 5 分鐘；福岡機場國際線有直行巴士「旅人」約 25 分鐘。我們從市區搭西鐵。',[o.tmAccess,c.nishitetsu]],
   ['我們中午到太宰府，吃拉麵、逛參道和天滿宮，再去遊園地和博物館，整個下午都在這一帶。',[c.gokaku,c.park,c.museum]],
   ['開門時間春分起 6:00、秋分起 6:30；關門 4–5 月與 9–11 月 19:00、6–8 月 19:30、12–3 月 18:30。正月期間另外公布。',[o.tmTop,o.tmFaq]],
   ['參道和境內都在戶外；下雨時可以把時間多留給室內的九州國立博物館。',[o.tmFaq,o.kyuhaku]]]),
  story:story(['從一蘭出來，參道上很多人在買梅枝餅，外皮烤得像米餅，咬下去是紅豆餡，有一點麻糬的口感。到了天滿宮，大家排隊摸神牛；手水舍現在是自動出水，不用自己舀。',
   '爸媽跟孩子說，天滿宮有點像台灣的孔廟，日本的考生都會來這裡求合格。'],[c.umegae,c.ox,c.shrine]),
  links:[{label:'太宰府天滿宮 交通',url:'https://www.dazaifutenmangu.or.jp/access'}]}),
 place({id:'dazaifu-amusement-park',stableId:'jp-fukuoka-dazaifu-amusement-park',title:'だざいふ遊園地：天滿宮旁的小遊樂園',locality:'太宰府市（天滿宮境內）',
  paragraphs:['だざいふ遊園地在太宰府天滿宮境內，是一座小型遊樂園。入園費另外付，設施用票券一項一項付，也可以買手環型的設施通行。',
   '九州國立博物館官網寫，拿博物館的票根去遊園地，入園費半價；要用這個優惠，就先去博物館再來遊園地。我們這次是先玩遊園地。'],
  facts:facts([
   ['太宰府天滿宮境內的小型遊樂園。',[o.kyuhaku,c.park]],
   ['兩兄弟挖寶石，再坐一項兩人可以自己坐、不用大人陪的設施。',[c.gem,c.ride]],
   ['在天滿宮境內，逛完天滿宮直接走過去。',[o.kyuhaku,c.park]],
   ['我們只挑兩項玩，其他時間留給博物館。',[c.gem,c.ride,c.museum]],
   ['平日 10:30–16:30，週末與假日 10:00–17:00，休園日在官網公告。入園費國中以上 700 日圓、65 歲以上 600 日圓、3 歲到小學生 500 日圓；設施每人每項 300–600 日圓，3 歲起收費；入園加設施手環國中以上 3,200 日圓、小孩 3,000 日圓。',[o.dzy]],
   ['大多是戶外設施。部分設施有年齡、身高限制，3–5 歲的孩子很多設施要大人同乘。',[o.dzy]]]),
  story:story(['我們 2025 年去時，挖寶石一次 200 日圓，兩兄弟蹲在那裡挖了很久，挖到就舉起來給我們看。另一項設施一次 300 日圓，在恩和在熙可以自己坐，我們在外面看。',
   '園裡幾乎都是日本家庭。一項一項付下來不算便宜，想多玩幾項，買手環比較划算。'],[c.gem,c.ride,c.parkCost]),
  links:[{label:'だざいふ遊園地 營業時間與票價',url:'https://www.dazaifuyuuenchi.com/ticket/'}]}),
 place({id:'kyushu-national-museum',stableId:'jp-fukuoka-kyushu-national-museum',title:'九州國立博物館：踩地板就會動的投影展區',locality:'太宰府市',
  paragraphs:['九州國立博物館在太宰府天滿宮旁，常設的文化交流展講日本和亞洲、歐洲往來的歷史，從舊石器時代到江戶時代分成五個主題，其中一段是遣唐使的時代。',
   '文化交流展裡有一間投影展區，正面和左右的牆上投影各時代的動畫，踩到地板上的圖示，圖示會跑到牆上開始解說。兩兄弟在這裡玩最久。官網另外介紹一進館就看得到的體驗展區「あじっぱ」，可以看、摸、敲、做，要脫鞋進去。'],
  facts:facts([
   ['國立博物館，常設的文化交流展講日本與亞洲、歐洲的交流史。',[o.exhibit,c.museum]],
   ['看文化交流展，帶孩子玩踩地板的投影展區；體驗展區あじっぱ也是給孩子動手的地方。',[o.exhibit,o.ajippa,c.kidsRoom]],
   ['從天滿宮境內有通往博物館的電扶梯。',[o.tmFaq]],
   ['我們看了一部分展廳，其他時間都給孩子玩投影展區。',[c.kidsRoom]],
   ['9:30–17:00（16:30 停止入館），特展期間的週六延長到 19:00；週一休館（遇假日改隔天），年末休館。文化交流展一般 700 日圓、大學生 350 日圓，高中以下或未滿 18 歲免費；特展另外收費。',[o.kyuhaku]],
   ['全在室內，下雨天也適合。文化交流展可以拍照，有標記的展品不能拍。',[o.exhibit,c.photo]]]),
  story:story(['館內大部分展品可以拍，有標記的不行，我們進展廳前先看清楚。爸爸最想看秦始皇派去找長生不老藥的徐福，這次沒有看到相關的展品。',
   '兩兄弟一走進投影展區就不想出來，在地板上跑來跑去踩圖示，玩了很久，展廳我們只看了一部分。'],[c.photo,c.museum,c.kidsRoom]),
  links:[{label:'九州國立博物館 參觀資訊',url:'https://www.kyuhaku.jp/visit/visit_top.html'},{label:'文化交流展',url:'https://www.kyuhaku.jp/exhibition/exhibition_info01.html'}]}),
 place({id:'nokonoshima-island-park',stableId:'jp-fukuoka-nokonoshima-island-park',title:'能古島アイランドパーク：搭渡輪去看海邊花田',locality:'福岡市西區能古島',
  paragraphs:['能古島在博多灣裡，從姪濱渡船場搭渡輪約 10 分鐘，下船再搭巴士約 13 分鐘，就到のこのしまアイランドパーク。園區在山坡上，花田的下面就是海。',
   '這一天是爸媽兩個人的旅行，孩子沒有一起來。園裡很多日本家庭帶著孩子，有體能遊具、繪本區和滑草，我們邊走邊說下次一定要帶他們來。'],
  facts:facts([
   ['能古島上的花園公園，看花、看海，也有給孩子玩的遊具和滑草。',[o.nokoFlowers,c.families]],
   ['看季節花田、在海景座位吃 BBQ，孩子可以玩體能遊具、看繪本、滑草。我們 10 月去是大理花和大波斯菊。',[c.bbq,c.flowers,c.books,c.sled]],
   ['從博多站、天神有西鐵巴士直達姪濱渡船場；渡輪約 10 分鐘，官網寫單程大人 230 日圓、小孩 140 日圓，平常一小時一班；下船搭巴士約 13 分鐘到園區，巴士配合船班。',[o.nokoAccess]],
   ['我們上午出發，中午在園內吃飯，下午回到碼頭；能古島可以玩半天到一天。',[c.ferry,c.bbq,c.halfDay]],
   ['全年無休，9:00–17:30，週日與假日到 18:30（冬季週日假日也是 17:30）。入園費高中以上 1,500 日圓、國中小 800 日圓、3 歲以上幼兒 500 日圓。',[o.nokoInfo]],
   ['園區大多在戶外，要走坡道。滑草的道具在櫃台借，我們 2026 年去時是 15 分鐘 300 日圓。',[c.sled,c.bus]]]),
  story:story(['原本媽媽排了整天逛街，爸爸說能古島剛好是花季，硬是把她拉來。週末渡輪加開，我們趕上那班船；下船等巴士時看了一下地圖，走到公園要 51 分鐘，最後還是等巴士。',
   '進園第一件事是吃飯。BBQ 座位看出去就是海和山坡上的花，旁邊很多日本家庭，爸媽在烤肉，孩子在草地上跑。10 月是大理花和大波斯菊，媽媽說阿嬤來一定很開心。',
   '園裡有一間放了 3,000 冊繪本的兒童書區，還有體能遊具和滑草，爸爸自己爬了一段體能遊具，爬到一半就沒力。整天遇到的幾乎都是日本人，我們覺得帶孩子來會很好玩。'],[c.noko,c.ferry,c.bus,c.bbq,c.families,c.flowers,c.books,c.athletic]),
  links:[{label:'のこのしまアイランドパーク 營業時間與入園費',url:'https://nokonoshima.com/info'},{label:'のこのしまアイランドパーク 交通',url:'https://nokonoshima.com/access'}]})
];

// ---------- Northern Okinawa ----------
const okinawaPlaces=[
 place({id:'churaumi-aquarium',stableId:'jp-okinawa-churaumi-aquarium',title:'沖繩美麗海水族館：坐在大水槽前看魚',locality:'本部町（海洋博公園內）',
  paragraphs:['沖繩美麗海水族館在本部町的海洋博公園裡。館內最有名的是大水槽「黑潮之海」，官網寫裡面有世界最大的魚鯨鯊，還有鬼蝠魟；另外有珊瑚之海和深海的水槽。',
   '我們把水族館排在古宇利島之後的下午。舟夏第一次盯著水槽看那麼久，一放回推車就抗議。'],
  facts:facts([
   ['本部町海洋博公園裡的水族館，大水槽「黑潮之海」有鯨鯊和鬼蝠魟。',[o.churaTop]],
   ['坐在大水槽前看魚、看鯊魚的展示；爸爸順便跟孩子講鯊魚為什麼要一直游。',[c.glass,c.shark]],
   ['官網寫從那霸機場開車走高速公路約 2 小時，高速巴士約 2 小時 30 分鐘；海洋博公園的停車場都免費。我們住名護，從古宇利島開過去。',[o.churaAccess,c.chura]],
   ['我們下午進館，看完吃晚餐再回名護。',[c.chura,c.night]],
   ['8:30–18:30（17:30 停止入館），部分期間延長。大人 2,180 日圓、高中生 1,440 日圓、國中小 710 日圓，未滿 6 歲免費。',[o.churaHour,o.churaFee]],
   ['全在室內，下雨也能去。館內有坡道，推嬰兒車可以走；海洋博公園的入口和部分設施免費借嬰兒車，館內入口（3 樓）和美ら海劇場前（2 樓）各有一間哺乳室。',[o.churaBaby]]]),
  story:story(['水族館裡可以坐在大水槽的玻璃下方看魚，媽媽覺得很值得。舟夏去很多地方眼睛都不太對焦，這次一直盯著水槽看，我們一把她放回推車，她就大翻臉。',
   '看到鯊魚一直張著嘴游，媽媽問為什麼，爸爸就開講：鯊魚是軟骨魚，沒有魚鰾，要一直游、讓水流過鰓才能呼吸，所以一輩子都不能停。'],[c.glass,c.shark]),
  links:[{label:'美麗海水族館 營業時間',url:'https://churaumi.okinawa/guide/hour/'},{label:'美麗海水族館 入館費',url:'https://churaumi.okinawa/guide/info/'}]}),
 place({id:'junglia',stableId:'jp-okinawa-junglia',title:'Junglia：下雨天的恐龍樂園',locality:'沖繩北部',
  paragraphs:['Junglia（ジャングリア沖縄）是沖繩北部山林裡的主題樂園，很多設施跟恐龍和叢林探險有關。我們住名護，第三天去。',
   '那天剛好下大雨，我們照原計畫入園，設施大多照常可以玩。這裡的設施偏互動體驗，不是排隊坐一下就結束。'],
  facts:facts([
   ['沖繩北部的主題樂園，以恐龍和叢林探險為主題。',[o.jgSafari,o.jgFinding,c.jgPlay]],
   ['坐 Dinosaur Safari 越野車看恐龍、在 Finding Dinosaurs 鑽叢林和洞窟；大一點的孩子可以坐 Buggy Voltage 越野車。',[o.jgSafari,o.jgFinding,o.jgBuggy,c.jgSafari,c.jgCave]],
   ['官網寫從那霸機場開車約 90 分鐘，直行巴士約 120 分鐘；園區停車場一台 2,000 日圓。我們從名護的住處開車過去。',[o.jgAccess,c.jgRain]],
   ['我們早上入園，下午雨停了才離開，玩了一整天。',[c.jgRain,c.jgEnd]],
   ['官網每月底公布四個月內的營業時間；2027 年 1 月起原則上每週一定期維護休園（假日、旺季除外）。1Day 票的日本國內居住者價格，大人（12 歲以上）含稅 6,930 日圓、兒童（4–11 歲）4,950 日圓，3 歲以下免費。',[o.jgHours,o.jgTicket]],
   ['Dinosaur Safari 上不能撐傘，下雨要穿雨衣；要 4 歲以上、身高 95 公分以上，未滿 10 歲要 16 歲以上的人陪。Buggy Voltage 自己開要 10 歲以上、132 公分以上，同乘要 6 歲以上、120 公分以上。',[o.jgSafari,o.jgBuggy]]]),
  story:story(['Dinosaur Safari 4 歲以下不能坐，阿婆先陪舟夏在外面；這裡可以用 rider switch，大人輪流陪，換手的人不用重新排隊。車上不能手持攝影。爸爸說今天下雨，反而很像恐龍電影裡的場景。',
   '另一項要戴安全帽、彎著腰走的洞窟，媽媽背著舟夏撞到頭三次。中午雨太大，我們先去吃飯，座位像一個個鳥巢；我們 2026 年點的主餐，魚 2,800 日圓、雞 3,000 日圓，以樂園來說可以接受，甜點做得很精緻。',
   '下午爸爸帶在恩去坐 Buggy Voltage，在熙還不夠大。要離開時雨剛好停了，在熙一直說「我喜歡 Junglia」，問下次能不能再來；他最喜歡的是 Dinosaur Safari。'],[c.jgSafari,c.jgCave,c.jgLunch,c.jgBuggy,c.jgEnd]),
  links:[{label:'Junglia 票券',url:'https://junglia.jp/ticket'},{label:'Junglia 交通',url:'https://junglia.jp/access'}]}),
 place({id:'kouri-island',stableId:'jp-okinawa-kouri-island',title:'古宇利島：心形岩、海洋塔和蒜味蝦飯',locality:'今歸仁村',
  paragraphs:['古宇利島在沖繩北部，我們第二天早上開車上島，先在海灘玩水，再去看心形岩，接著上古宇利海洋塔，中午吃島上的蒜味蝦飯。',
   '海洋塔是島上最高的建築，官網寫塔頂海拔 82 公尺，看得到古宇利大橋；從入口坐電動車穿過亞熱帶庭園上去，塔裡有一萬多個貝殼的展示。'],
  facts:facts([
   ['沖繩北部的小島，有心形岩、海灘和古宇利海洋塔。',[c.kouri,c.heart,o.kotTop]],
   ['在海灘玩水、看心形岩，上海洋塔看海和貝殼展，中午吃蒜味蝦飯。',[c.crab,c.heart,c.shells,c.shrimp]],
   ['官網寫從美麗海水族館開車到海洋塔約 25 分鐘，從那霸走高速公路約 1.5 到 2 小時。我們從名護的住處開車上島。',[o.kotFacility,c.kouri]],
   ['我們上午上島，吃完午餐再開去美麗海水族館。',[c.kouri,c.shrimp,c.chura]],
   ['海洋塔 10:00–18:00（17:30 最後入園），全年無休；入園費 16 歲以上 1,000 日圓、6–15 歲 500 日圓，學齡前免費。',[o.kotFacility]],
   ['海灘和心形岩都在戶外，太陽大要擦防曬，蚊子也多；海灘上抓到的生物不能帶走。',[c.mosquito,c.crab]]]),
  story:story(['在海灘上，孩子一下子就抓到寄居蟹，問能不能帶回台灣，我們說不行，帶走會被罰。心形岩要用一點想像力看，爸媽聊到它跟野柳女王頭一樣，總有一天會被風化和海水侵蝕。',
   '海洋塔從入口坐電動車上去，車子自己會轉彎，大家都很驚訝。在熙最愛塔裡的貝殼展，一走進去就說「我喜歡這些」，手乖乖背在後面看。上到最高點看出去很美，商店還能試吃沖繩黑糖。',
   '中午去吃大家推薦的蒜味蝦飯，停到最後一個車位。蝦子炸過、拌了很多蒜，比台灣的椒鹽蝦濕潤，附的細薯條也好吃。'],[c.crab,c.heart,c.tower,c.shells,c.top,c.shrimp]),
  links:[{label:'古宇利海洋塔 營業時間與入園費',url:'https://www.kouri-oceantower.com/facility.html'}]})
];

const ready=list=>list.filter(p=>p.images.length);
const cities=[];

// Fukuoka city
{
 const places=ready(fukuokaPlaces),has=id=>places.some(p=>p.id===id);
 const hero=(manifest.hero?.fukuoka||[]).filter(id=>frameIds.has(id));
 if(places.length&&hero.length===3){
  const chapterDefs=[
   {id:'hakata-south',title:'博多南邊：LaLaport 與 KidZania',paragraphs:['福岡第一天下雨，我們整天待在 LaLaport 福岡，孩子在 KidZania 上班，大人逛街。'],sourceIds:[c.rain,c.kzStay],placeIds:['kidzania-fukuoka','lalaport-fukuoka']},
   {id:'dazaifu',title:'太宰府：一蘭、天滿宮、遊園地與博物館',paragraphs:['第二天搭西鐵到太宰府，參道、天滿宮、だざいふ遊園地和九州國立博物館都在走路範圍內，一天剛好。'],sourceIds:[c.nishitetsu,c.park,c.museum],placeIds:['ichiran-dazaifu','dazaifu-tenmangu','dazaifu-amusement-park','kyushu-national-museum']},
   {id:'nokonoshima',title:'能古島：爸媽兩人的一天',paragraphs:['2026 年秋天，爸媽兩人沒帶孩子再來福岡，其中一天搭渡輪到能古島。'],sourceIds:[c.two,c.noko],placeIds:['nokonoshima-island-park']}
  ].map(ch=>({...ch,placeIds:ch.placeIds.filter(has)})).filter(ch=>ch.placeIds.length);
  const short={'kidzania-fukuoka':'KidZania 福岡','lalaport-fukuoka':'LaLaport 福岡','ichiran-dazaifu':'一蘭太宰府參道店','dazaifu-tenmangu':'太宰府天滿宮','dazaifu-amusement-park':'だざいふ遊園地','kyushu-national-museum':'九州國立博物館','nokonoshima-island-park':'能古島アイランドパーク'};
  const cardPlay={'kidzania-fukuoka':'孩子的職業體驗','lalaport-fukuoka':'雨天逛街、吃甜點','ichiran-dazaifu':'五角合格碗','dazaifu-tenmangu':'摸神牛、吃梅枝餅','dazaifu-amusement-park':'挖寶石、小設施','kyushu-national-museum':'踩地板的投影展區','nokonoshima-island-park':'渡輪、花田與滑草'};
  const cardTime={'kidzania-fukuoka':'3–4 小時','lalaport-fukuoka':'一整天','ichiran-dazaifu':'一餐','dazaifu-tenmangu':'半天','dazaifu-amusement-park':'1 小時','kyushu-national-museum':'1–2 小時','nokonoshima-island-park':'半天到一天'};
  const day=(title,description,stops)=>({title,description,stops:stops.filter(has)});
  const route=(r)=>{const days=r.days.filter(d=>d.stops.length);return {...r,days,sightseeingDays:days.length};};
  cities.push({id:'fukuoka',countryId:'japan',path:'/trip/guides/fukuoka-with-kids/',name:'福岡',englishName:'Fukuoka',destinationKind:'city',
   title:'福岡親子攻略：KidZania、太宰府天滿宮、九州國立博物館與能古島',
   metadataTitle:'福岡親子旅遊攻略｜KidZania 福岡、LaLaport、太宰府天滿宮、九州國立博物館、能古島｜鷹家遠行所',
   description:'鷹式一家的福岡紀錄：2025 年帶兩兄弟玩 KidZania 福岡、LaLaport，搭西鐵到太宰府吃一蘭、逛天滿宮和九州國立博物館；2026 年爸媽兩人搭渡輪去能古島看花。附 2026 年官網票價、營業時間和交通。',
   leadFormat:'longform-context/v1',
   intro:['以前我們都只在福岡轉車，去九州其他地方；2025 年 7 月終於專程來福岡，帶在恩、在熙玩了 KidZania、太宰府，最後一天在天神逛街。',
    '福岡航班多，很多人從這裡進出九州，也有人早上飛來吃喝買東西、晚上搭最晚的班機回台灣。我們第一天遇到下雨，我們整天待在 LaLaport 福岡；第二天搭西鐵到太宰府，吃一蘭、逛天滿宮和九州國立博物館。',
    '2026 年秋天，爸媽兩人沒帶孩子又來了一次，其中一天搭渡輪去能古島看花。每站附現在官網的營業時間、票價和交通，吃飯與交通放在後面。'],
   author:'鷹式一家',updatedOn,sourceIds:[v.kz,v.dz,v.two,c.hub],
   hero,chapters:chapterDefs,places,
   cards:places.map(p=>({target:p.id,assetId:p.images[0],title:short[p.id],play:cardPlay[p.id],time:cardTime[p.id],focalPoint:[50,50]})),
   food:withImages({title:'吃什麼：一蘭總本店、牛腸鍋與甜點',paragraphs:[
     '一蘭我們在福岡吃了兩次。2025 年帶孩子去太宰府參道店；2026 年秋天爸媽兩人來，晚上到中洲的一蘭本社總本店，店員說要等 60 到 80 分鐘，實際排了大約 30 分鐘就入座。官網寫總本店的味集中座位 10:00 到隔天 5:00，1 樓的一蘭屋台 24 小時，地鐵中洲川端站 2 號出口走 1 分鐘；一蘭官網也寫，22:00 到隔天 6:00 依各地條例可能不讓未成年入店，帶孩子去要早一點。',
     '同一趟也吃了福岡的牛腸鍋，最後加強棒麵。我們 2026 年吃的是一人 3,990 日圓、兩人 9,800 日圓；我們覺得牛腸太油，強棒麵倒是很好吃，喜歡吃內臟的人應該會喜歡。',
     '2025 年那趟，孩子在 LaLaport 吃了北海道哈密瓜甜點和冷凍草莓糖葫蘆；最後一天早上我們走 15 分鐘去吃早午餐，鬆餅很綿密，三人份加三杯飲料，比在台灣吃早午餐便宜。'],
    sourceIds:[c.honten,c.hontenWait,o.ichiranHonten,o.ichiranSando,c.motsu,c.motsuPrice,c.sweets,c.brunch],links:[{label:'一蘭 本社總本店',url:'https://ichiran.com/shop/kyushu/souhonten/'}]},'food'),
   arrival:{title:'交通：Suica、西鐵、巴士與渡輪',paragraphs:[
     '2025 年那趟我們用手機裡的 Suica 搭地鐵、西鐵，買飲料也刷它，其他消費用行動支付或信用卡。去太宰府搭西鐵，去 LaLaport 搭計程車。',
     '2026 年秋天那趟原本要直飛福岡，員工票候補不到位子，改飛熊本住一晚，隔天搭列車到博多。我們買了指定席反而被分開坐，旁邊的日本乘客主動跟我們換位子。博多站的置物櫃全滿，最後用車站的行李寄放。',
     '去能古島要先到姪濱渡船場：能古島アイランドパーク官網寫，從博多站或天神有西鐵巴士直達，也可以搭地鐵到姪濱站再轉巴士約 15 分鐘。'],
    sourceIds:[c.suica,c.nishitetsu,c.taxi,c.reroute,c.train,c.locker,o.nokoAccess],links:[{label:'太宰府天滿宮 交通',url:'https://www.dazaifutenmangu.or.jp/access'},{label:'能古島交通',url:'https://nokonoshima.com/access'}]},
   rain:{title:'下雨天：KidZania、博物館與天神地下街',paragraphs:['福岡第一天就下雨，我們整天待在 LaLaport 和 KidZania。太宰府那天，九州國立博物館也在室內，孩子在投影展區玩了很久。'],sourceIds:[c.rain,c.kidsRoom],links:[],
    subsections:[sub('rain-tenjin','天神：UNIQLO、唐吉訶德與地下街',['2025 年最後一天整天在天神逛街。UNIQLO 一次買了 31,000 日圓，約台幣 6,000 元；兩兄弟原本說不要逛，看到 Minecraft、皮卡丘、瑪利歐的衣服就一件一件挑。','唐吉訶德退稅後再用優惠券打 93 折，44,000 日圓變成約 41,000。逛累了走進天神地下街找咖啡店，讓孩子吃甜點休息。'],[c.uniqlo,c.donki,c.underground])]},
   faq:[
    {question:'KidZania 福岡要先準備什麼？',answer:'先在官網預約，每月 1 日 10:00 開放三個月內的日期。工作人員說日文，我們去那天沒有英語場，孩子跟著動作也能完成。家長在外面看，我們覺得 3 歲以上、喜歡扮演的孩子最適合。',sourceIds:[o.kzFaq,c.kzEnglish,c.kzStay]},
    {question:'太宰府一天怎麼排？',answer:'我們從福岡市區搭西鐵到太宰府，先吃參道上的一蘭，再逛天滿宮、だざいふ遊園地，最後去九州國立博物館。想用博物館票根讓遊園地入園費半價，就先去博物館。',sourceIds:[c.nishitetsu,c.gokaku,c.park,c.museum,o.kyuhaku]},
    {question:'能古島適合帶孩子嗎？',answer:'我們這次是爸媽兩人去的，園裡很多日本家庭：有體能遊具、繪本區和滑草，花田下面就是海。從姪濱渡船場搭渡輪約 10 分鐘，可以玩半天到一天。',sourceIds:[c.two,c.families,c.books,c.sled,o.nokoAccess,c.halfDay]}],
   videoSourceIds:[v.kz,v.dz,v.two],
   planner:{title:'福岡怎麼排',paragraphs:['下面照我們走過的順序排：一天給 LaLaport 和 KidZania，一天給太宰府，能古島可以另外加一天。文中的票價和營業時間是 2026 年 12 月 3 日對照各官網寫的。'],sourceIds:[c.kzStay,c.nishitetsu,c.halfDay,o.kzFee,o.kyuhaku],
    routes:[
     route({id:'fukuoka-3-days',label:'三天：KidZania、太宰府與能古島',pace:'leisure',note:'KidZania 要先在官網預約；能古島的渡輪平常一小時一班。',sourceIds:[o.kzFaq,o.nokoAccess,c.kzStay],
      days:[day('LaLaport 與 KidZania','上午到 LaLaport 福岡，孩子在 KidZania 待 3 到 4 小時，大人逛街，晚上在館內吃完再回市區。',['kidzania-fukuoka','lalaport-fukuoka']),
       day('太宰府一日','搭西鐵到太宰府，參道吃一蘭和梅枝餅，逛天滿宮、九州國立博物館，再去だざいふ遊園地。',['ichiran-dazaifu','dazaifu-tenmangu','kyushu-national-museum','dazaifu-amusement-park']),
       day('能古島','從姪濱渡船場搭渡輪上島，在アイランドパーク看花、吃飯、玩遊具和滑草。',['nokonoshima-island-park'])]}),
     route({id:'fukuoka-2-days',label:'兩天：KidZania 與太宰府',pace:'compact',note:'只有兩天，就把天神逛街排在回程前的空檔。',sourceIds:[c.kzStay,c.nishitetsu,c.donki],
      days:[day('LaLaport 與 KidZania','整天在 LaLaport 福岡，下雨也不影響。',['kidzania-fukuoka','lalaport-fukuoka']),
       day('太宰府一日','一蘭、天滿宮、九州國立博物館與だざいふ遊園地。',['ichiran-dazaifu','dazaifu-tenmangu','kyushu-national-museum','dazaifu-amusement-park'])]})
    ].filter(r=>r.days.length)},
   extension:{title:'下一站：北沖繩',paragraphs:['從台灣飛沖繩約一小時，我們 2026 年帶三個孩子去了北部名護，玩古宇利島、美麗海水族館和 Junglia。'],sourceIds:[c.flight,c.okiWrap],links:[{label:'北沖繩親子攻略',url:'/trip/guides/okinawa-north-with-kids/'},{label:'日本親子旅行總覽',url:'/trip/japan/'}]}
  });
 }else console.warn('Fukuoka not added: places with photos',places.length,'hero frames',hero.length,'(needs at least one place and three hero frames)');
}

// Northern Okinawa city
{
 const places=ready(okinawaPlaces),has=id=>places.some(p=>p.id===id);
 const hero=(manifest.hero?.['okinawa-north']||[]).filter(id=>frameIds.has(id));
 if(places.length&&hero.length===3){
  const short={'churaumi-aquarium':'沖繩美麗海水族館',junglia:'Junglia','kouri-island':'古宇利島'};
  const cardPlay={'churaumi-aquarium':'大水槽與鯊魚','junglia':'恐龍與叢林設施','kouri-island':'心形岩、海洋塔、蝦飯'};
  const cardTime={'churaumi-aquarium':'半天','junglia':'一整天','kouri-island':'半天'};
  const day=(title,description,stops)=>({title,description,stops:stops.filter(has)});
  const days=[day('古宇利島與美麗海水族館','上午在古宇利島玩水、看心形岩、上海洋塔，中午吃蒜味蝦飯，下午開去美麗海水族館。',['kouri-island','churaumi-aquarium']),
   day('Junglia','早上從名護開去 Junglia，玩 Dinosaur Safari、Finding Dinosaurs，雨天也照常玩。',['junglia'])].filter(d=>d.stops.length);
  cities.push({id:'okinawa-north',countryId:'japan',path:'/trip/guides/okinawa-north-with-kids/',name:'北沖繩',englishName:'Northern Okinawa',destinationKind:'region',
   title:'北沖繩親子攻略：美麗海水族館、Junglia 與古宇利島',
   metadataTitle:'北沖繩親子旅遊攻略｜美麗海水族館、Junglia、古宇利島、名護住宿｜鷹家遠行所',
   description:'鷹式一家帶三個孩子和阿婆玩北沖繩三天兩夜：住名護的 Airbnb，古宇利島看心形岩、上海洋塔，美麗海水族館看大水槽，下雨天玩 Junglia。附 2026 年官網票價、營業時間、身高年齡限制與租車兒童座椅經驗。',
   leadFormat:'longform-context/v1',
   intro:['從台灣飛沖繩，扣掉滑行實際飛行只要一小時左右，對帶小孩的家庭很友善。2026 年我們帶在恩、在熙、還是嬰兒的妹妹舟夏和阿婆，在沖繩北部玩了三天兩夜。',
    '我們一到就租車，開到北部的名護住 Airbnb。名護去美麗海水族館、Junglia 和古宇利島都方便，住處走路就到海邊。',
    '這篇照我們走的順序寫：古宇利島、美麗海水族館，最後一天在下雨的 Junglia。每站附現在官網的營業時間、票價和年齡身高限制，住宿和租車放在後面。'],
   author:'鷹式一家',updatedOn,sourceIds:[v.oki,c.flight,o.geoNago],
   hero,places,
   cards:places.map(p=>({target:p.id,assetId:p.images[0],title:short[p.id],play:cardPlay[p.id],time:cardTime[p.id],focalPoint:[50,50]})),
   stay:withImages({title:'住宿：名護的三房 Airbnb',paragraphs:[
     '這趟我們三天兩夜都住名護的 Airbnb：三間房，有嬰兒床和兒童椅，還有烘衣機，很適合我們一家。名護到美麗海水族館和 Junglia 都近，北部的行程從這裡出發很順。',
     '住處走路 5 分鐘就到海邊，海很平靜、沒有浪，也很乾淨，舟夏第一次摸沙也沒有哭。附近的購物中心有定食店和嬰幼兒用品店 Birthday，我們在這裡替舟夏補買副食品，孩子們一到就點沖繩麵。'],
    sourceIds:[c.airbnb,c.beach,c.nagoMall],links:[]},'stay-nago'),
   arrival:{title:'交通：租車與兒童座椅',paragraphs:[
     '我們一到沖繩就先去租車，開到北部的名護。北部的景點分散，美麗海水族館官網寫從那霸機場開車約 2 小時，Junglia 官網寫約 90 分鐘，帶孩子自駕最省力。',
     '在熙用自己帶的增高座椅，舟夏用自己的提籃。日本的兒童座椅要看認證貼紙，我們的提籃在租車櫃台當場確認可以用；要帶自己的座椅，先確認符合日本的規定。'],
    sourceIds:[c.carSeat,o.churaAccess,o.jgAccess],links:[]},
   rain:{title:'下雨天：水族館與 Junglia',paragraphs:['我們去的時候遇到梅雨季，Junglia 那天整天下雨。美麗海水族館全在室內；Junglia 的設施雨天大多照常，下雨反而不熱，Dinosaur Safari 上要穿雨衣、不能撐傘。'],sourceIds:[c.jgRain,c.jgEnd,o.jgSafari],links:[]},
   faq:[
    {question:'北沖繩要住哪裡？',answer:'我們三天兩夜都住名護，去美麗海水族館、Junglia 和古宇利島都方便，住處附近也有海灘讓孩子玩沙。挑浪小、看起來安全的沙灘就好。',sourceIds:[c.airbnb,c.beach,c.okiWrap]},
    {question:'Junglia 下雨還能玩嗎？',answer:'我們就是下雨天去的，設施大多照常玩。Dinosaur Safari 上不能撐傘，要穿雨衣；下雨反而不熱，在熙玩完還說下次要再來。',sourceIds:[c.jgRain,c.jgEnd,o.jgSafari]},
    {question:'帶嬰兒去 Junglia 可以玩什麼？',answer:'Dinosaur Safari 要 4 歲以上，我們用 rider switch 讓大人輪流陪舟夏，換手的人不用重新排隊。Finding Dinosaurs 沒有身高限制，未滿 10 歲要 16 歲以上的人陪。',sourceIds:[c.jgSafari,o.jgSafari,o.jgFinding]}],
   videoSourceIds:[v.oki],
   planner:{title:'北沖繩怎麼排',paragraphs:['下面是我們實際走的三天兩夜：第一天抵達、租車到名護，第二天古宇利島和美麗海水族館，第三天 Junglia。文中的票價和營業時間是 2026 年 12 月 3 日對照各官網寫的。'],sourceIds:[c.okiWrap,o.churaHour,o.jgHours],
    routes:[{id:'okinawa-north-3-days',label:'三天兩夜：住名護',pace:'leisure',note:'第一天抵達租車、開到名護，只在住處附近的海灘走走。',sourceIds:[c.carSeat,c.beach,c.okiWrap],sightseeingDays:days.length,days}]},
   extension:{title:'另一站：福岡',paragraphs:['福岡也是從台灣飛來很方便的城市，我們寫了 KidZania、太宰府和能古島。'],sourceIds:[v.kz,v.dz],links:[{label:'福岡親子攻略',url:'/trip/guides/fukuoka-with-kids/'},{label:'日本親子旅行總覽',url:'/trip/japan/'}]}
  });
 }else console.warn('Northern Okinawa not added: places with photos',places.length,'hero frames',hero.length,'(needs at least one place and three hero frames)');
}

if(!cities.length){console.log('No Fukuoka/Okinawa frames yet; the Japan package is unchanged.');process.exit(0);}
for(const city of cities)if(city.extension)city.extension.links=city.extension.links.filter(l=>!l.url.startsWith('/trip/guides/')||cities.some(c=>c.path===l.url));
for(const city of cities)if(city.extension&&!city.extension.links.length)delete city.extension;

// Package: assets used by the new cities, the cities themselves and the Japan country page.
const used=new Set(cities.flatMap(city=>[...city.hero,...city.places.flatMap(p=>p.images),...['food','stay'].flatMap(k=>city[k]?.images||[]),...(city.rain?.subsections||[]).flatMap(s=>s.images||[])]));
pkg.assets.push(...assets.filter(a=>used.has(a.assetId)));
pkg.cities.push(...cities);
const ids=cities.map(c=>c.id);
japan.cityIds.push(...ids);pkg.coverage.cityIds.push(...ids);
const has=id=>ids.includes(id);
const names=['北海道',...(has('fukuoka')?['福岡']:[]),...(has('okinawa-north')?['北沖繩']:[])];
Object.assign(japan,{
 title:`日本親子旅行：${names.join('、')}攻略`,
 subtitle:'北海道的動物園與雪場，'+[has('fukuoka')&&'福岡的 KidZania 和太宰府',has('okinawa-north')&&'北沖繩的水族館與 Junglia'].filter(Boolean).join('，'),
 metadataTitle:`日本親子旅行｜北海道旭川、札幌、小樽、余市${has('fukuoka')?'，福岡':''}${has('okinawa-north')?'，北沖繩':''}親子行程｜鷹家遠行所`,
 description:'日本親子旅行整理：北海道旭川動物園、札幌滑雪、小樽運河、余市海邊度假屋'+(has('fukuoka')?'；福岡 KidZania、太宰府天滿宮、九州國立博物館與能古島':'')+(has('okinawa-north')?'；北沖繩美麗海水族館、Junglia 與古宇利島':'')+'，附照片、交通和官網資訊。',
 intro:['我們的日本親子旅行從北海道開始：旭川看動物、玩科學，札幌帶孩子上雪場，小樽沿著運河散步，余市住進海邊的度假屋。',
  [has('fukuoka')&&'後來我們去了福岡，孩子在 KidZania 上班、到太宰府吃一蘭',has('okinawa-north')&&'也在沖繩北部住名護，看美麗海水族館、下雨天玩 Junglia'].filter(Boolean).join('；')+'。北海道兩趟都是冬天；福岡是 2025 年夏天，沖繩是 2026 年的雨季。'],
 updatedOn
});
japan.sourceIds=[...new Set([...japan.sourceIds,...cities.flatMap(c=>c.videoSourceIds)])];
const p=japan.presentation;
p.overviewText='先挑想去的地區和玩法：北海道的動物園與雪場、福岡的職業體驗和神社，或北沖繩的水族館與樂園，再按停留時間安排。';
const summaries={fukuoka:{cityId:'fukuoka',tag:'職業體驗與神社',intro:'孩子在 KidZania 福岡上班，搭西鐵到太宰府吃一蘭、逛天滿宮和九州國立博物館；能古島可以另外留一天。',sourceIds:[c.kzIntro,c.nishitetsu,c.halfDay]},
 'okinawa-north':{cityId:'okinawa-north',tag:'水族館與樂園',intro:'住名護的 Airbnb，古宇利島看心形岩、上海洋塔，美麗海水族館看大水槽，下雨天也能玩 Junglia。',sourceIds:[c.airbnb,c.kouri,c.chura,c.jgRain]}};
p.citySummaries=p.citySummaries.filter(s=>!CITY_IDS.includes(s.cityId)).concat(ids.map(id=>summaries[id]));
const theme={'kidzania-fukuoka':'hands-on','dazaifu-tenmangu':'local-history','kyushu-national-museum':'local-history','churaumi-aquarium':'animals'};
p.placeThemes=p.placeThemes.filter(t=>!CITY_IDS.includes(t.cityId)).concat(cities.flatMap(city=>city.places.filter(pl=>theme[pl.id]).map(pl=>({cityId:city.id,placeId:pl.id,themeIds:[theme[pl.id]]}))));
for(const id of CITY_IDS)delete p.cityEntryLabels[id];
if(has('fukuoka'))p.cityEntryLabels.fukuoka='看福岡攻略';
if(has('okinawa-north'))p.cityEntryLabels['okinawa-north']='看北沖繩攻略';
japan.planInfo={...japan.planInfo,paragraphs:['旭川先選動物園或兩座室內館舍；札幌先決定是否安排兩天滑雪；小樽可以當作一天散步，余市則適合住幾晚、上雪場再看在地景點。'+(has('fukuoka')?'福岡一天給 KidZania、一天給太宰府；':'')+(has('okinawa-north')?'北沖繩住名護，古宇利島與美麗海水族館排一天、Junglia 一天。':'')+'下方可分別試排各城市的遊玩日。'],
 sourceIds:[...new Set([...japan.planInfo.sourceIds,...(has('fukuoka')?[c.kzStay,c.nishitetsu]:[]),...(has('okinawa-north')?[c.okiWrap]:[])])]};
const linkSet=(module,links,sourceIds)=>{module.links=module.links.filter(l=>!links.some(x=>x.url===l.url)).concat(links);module.sourceIds=[...new Set([...module.sourceIds,...sourceIds])];};
const videoLinks={fukuoka:[{label:'福岡 LaLaport 與 KidZania',url:yt(V.kz)},{label:'太宰府與九州國立博物館',url:yt(V.dz)},{label:'爸媽兩人的福岡與能古島',url:yt(V.two)}],'okinawa-north':[{label:'北沖繩三天兩夜',url:yt(V.oki)}]};
japan.videos.links=japan.videos.links.filter(l=>!Object.values(V).some(id=>l.url===yt(id)));
linkSet(japan.videos,ids.flatMap(id=>videoLinks[id]),cities.flatMap(c=>c.videoSourceIds));
japan.related.links=japan.related.links.filter(l=>!['/trip/guides/fukuoka-with-kids/','/trip/guides/okinawa-north-with-kids/'].includes(l.url));
linkSet(japan.related,cities.map(c=>({label:c.name+'篇',url:c.path})),cities.flatMap(c=>c.videoSourceIds));
const faqs={fukuoka:{question:'福岡適合帶孩子玩什麼？',answer:'我們 2025 年帶兩兄弟去：下雨天整天待在 LaLaport 福岡，孩子在 KidZania 上班；隔天搭西鐵到太宰府，吃一蘭、逛天滿宮和九州國立博物館，孩子在館內的投影展區玩很久。',sourceIds:[c.rain,c.kzStay,c.nishitetsu,c.kidsRoom]},
 'okinawa-north':{question:'沖繩北部怎麼安排三天？',answer:'我們租車住名護：第二天上午古宇利島、下午美麗海水族館，第三天整天在 Junglia。那天下大雨，設施大多照常玩。',sourceIds:[c.airbnb,c.kouri,c.chura,c.jgRain]}};
japan.faq=japan.faq.filter(f=>!Object.values(faqs).some(x=>x.question===f.question)).concat(ids.map(id=>faqs[id]));
// Map: the two guides join the whole-Japan view (its bounds already cover Kyushu and Okinawa).
const gm=japan.geographicMap,whole=gm.views.find(view=>view.id==='japan');
const pins={fukuoka:{cityId:'fukuoka',label:'福岡',point:[130.401667,33.590278],sourceIds:[o.geoFukuoka]},'okinawa-north':{cityId:'okinawa-north',label:'名護',point:[127.9775,26.591667],sourceIds:[o.geoNago]}};
whole.points=whole.points.filter(pt=>!CITY_IDS.includes(pt.cityId)).concat(ids.map(id=>pins[id]));
whole.note='以主要島嶼與我們走過的北海道、福岡、沖繩北部為中心；部分離島因圖資比例省略。';
gm.caption='日本旅行位置示意；點地名閱讀攻略或七天建議行程，交通安排見各城市說明。';
gm.sourceIds=[...new Set([...gm.sourceIds,...ids.map(id=>pins[id].sourceIds[0])])];

pkg.sources=[...sources.values()].filter(s=>!s.id.startsWith('fo-')||JSON.stringify(pkg).includes(`"${s.id}"`));
const bytes=JSON.stringify(pkg,null,2)+'\n';
writeFileSync(pkgPath,bytes);

// Bind the package bytes and city list in the published registration.
const regPath=resolve(root,'trip/data/approved-travel-registration-v1.json');
const reg=JSON.parse(readFileSync(regPath,'utf8'));
const entry=reg.packages.find(x=>x.dataPath==='trip/data/japan-approved-travel-v1.json');
entry.expectedSha256=createHash('sha256').update(bytes).digest('hex');
entry.cityIds=[...pkg.coverage.cityIds];
writeFileSync(regPath,JSON.stringify(reg,null,2)+'\n');
console.log('Japan package:',cities.map(c=>`${c.id} ${c.places.length} places`).join('; '),'; sha256',entry.expectedSha256);

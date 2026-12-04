// Builds the UAE travel package (trip/data/uae-approved-travel-v1.json): one guide,
// /trip/guides/dubai-with-kids/, for our 2024 self-drive trip through Abu Dhabi,
// Al Ain and Dubai (videos _L4X51p4GoY, 0WGuVfI_sxA, MCbu4vQY7Qc, Xbc16UlCbvU and
// the GunzJqXG08s compilation; Kingdom TRIP-UAE-001). The places are grouped by
// area as chapters. What only the videos show is written as our 2024 experience;
// current prices and hours are only the items the 2026-11-29 official re-check
// confirmed. Photos are the frames in trip/data/uae-frames-v1.json (run
// uae-frames-v1.mjs first). The script also binds the package in
// trip/data/approved-travel-registration-v1.json.
// Run: node scripts/migrate/uae-dubai-v1.mjs
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {root,publishedVariants} from './legacy-approved-helpers.mjs';

const pkgPath=resolve(root,'trip/data/uae-approved-travel-v1.json');
const frames=JSON.parse(readFileSync(resolve(root,'trip/data/uae-frames-v1.json'),'utf8')).frames;
const checkedOn='2026-11-29',updatedOn='2026-11-29',path='/trip/guides/dubai-with-kids/';
const sources=new Map();
const add=s=>{if(!sources.has(s.id))sources.set(s.id,s);return s.id;};
const own='鷹式一家自有影片。';
const yt=id=>'https://www.youtube.com/watch?v='+id;
const video=(id,videoId,label)=>add({id,kind:'youtube',url:yt(videoId),label,rights:own});
const clip=(id,videoId,seconds,label)=>add({id,kind:'youtube',url:`${yt(videoId)}&t=${seconds}s`,label,rights:own});
const official=(id,url,label)=>add({id,kind:'official',url,label,checkedOn,rights:'第一方公開資訊摘要；照片不採用'});

const V={abu:'_L4X51p4GoY',zoo:'0WGuVfI_sxA',bab:'MCbu4vQY7Qc',burj:'Xbc16UlCbvU',all:'GunzJqXG08s'};
const v={
 all:video('ae-v-all',V.all,'杜拜親子旅遊總整理（完整版）'),
 abu:video('ae-v-abu',V.abu,'清真寺、羅浮宮兒童博物館與法拉利樂園'),
 zoo:video('ae-v-zoo',V.zoo,'艾因動物園 Al Ain Zoo'),
 bab:video('ae-v-bab',V.bab,'沙漠度假村 Bab Al Shams 與樂高樂園'),
 burj:video('ae-v-burj',V.burj,'哈里發塔、杜拜相框、舊城與水族館')
};
const c={
 drive:clip('ae-c-drive',V.abu,17,'清晨從杜拜開車往阿布達比，約 1.5 小時'),
 dress:clip('ae-c-dress',V.abu,92,'進清真寺前到服飾店挑頭巾'),
 mosque:clip('ae-c-mosque',V.abu,155,'謝赫扎耶德大清真寺：入口提醒與迴廊'),
 lunch:clip('ae-c-lunch',V.abu,271,'阿布達比的地毯座位餐廳'),
 louvre:clip('ae-c-louvre',V.abu,362,'阿布達比羅浮宮：接駁車與穹頂'),
 kids:clip('ae-c-kids',V.abu,448,'羅浮宮兒童博物館的互動關卡'),
 louvreWrap:clip('ae-c-louvre-wrap',V.abu,607,'羅浮宮心得：只看建築和兒童博物館'),
 yas:clip('ae-c-yas',V.abu,657,'Yas Island 的飯店與贈票'),
 ferrari:clip('ae-c-ferrari',V.abu,741,'法拉利樂園：訂房贈票與入園'),
 rides:clip('ae-c-rides',V.abu,851,'法拉利樂園的兒童設施'),
 pizza:clip('ae-c-pizza',V.abu,1010,'法拉利樂園園內的披薩'),
 ferrariWrap:clip('ae-c-ferrari-wrap',V.abu,1198,'法拉利樂園心得：120 公分以上更好玩'),
 radisson:clip('ae-c-radisson',V.zoo,43,'艾因的 Radisson Blu 飯店'),
 heat:clip('ae-c-heat',V.zoo,164,'往動物園的路上：最熱的時段'),
 ticket:clip('ae-c-ticket',V.zoo,203,'艾因動物園售票與 Safari 車種'),
 safari:clip('ae-c-safari',V.zoo,387,'Safari：放養區的動物'),
 giraffe:clip('ae-c-giraffe',V.zoo,661,'Safari：餵長頸鹿'),
 tram:clip('ae-c-tram',V.zoo,724,'Safari 結束後坐遊園車逛動物園'),
 hot:clip('ae-c-hot',V.zoo,919,'離開動物園時 45 度'),
 babRoom:clip('ae-c-bab-room',V.bab,29,'抵達 Bab Al Shams 與升等的房間'),
 camel:clip('ae-c-camel',V.bab,155,'Bab Al Shams：騎駱駝與獵鷹'),
 pool:clip('ae-c-pool',V.bab,218,'Bab Al Shams 的泳池'),
 dinner:clip('ae-c-dinner',V.bab,256,'Bab Al Shams 的沙漠晚餐'),
 kidsClub:clip('ae-c-kids-club',V.bab,420,'早餐與兒童俱樂部'),
 lapita:clip('ae-c-lapita',V.bab,523,'開往 Dubai Parks、入住 Lapita'),
 lego:clip('ae-c-lego',V.bab,694,'杜拜樂高樂園'),
 legoWrap:clip('ae-c-lego-wrap',V.bab,975,'樂高樂園的飲水與停留時間'),
 mall:clip('ae-c-mall',V.burj,48,'Dubai Mall 裡找哈里發塔入口'),
 burj:clip('ae-c-burj',V.burj,89,'哈里發塔：換票與 148 樓'),
 burjDown:clip('ae-c-burj-down',V.burj,321,'哈里發塔：孩子不舒服，提早下樓'),
 fountain:clip('ae-c-fountain',V.burj,355,'塔前的水舞與走回停車場'),
 frame:clip('ae-c-frame',V.burj,476,'杜拜相框'),
 souk:clip('ae-c-souk',V.burj,748,'杜拜舊城的香料與椰棗'),
 aquarium:clip('ae-c-aquarium',V.burj,860,'Dubai Aquarium 與玻璃底船'),
 chinatown:clip('ae-c-chinatown',V.burj,1156,'Dubai Mall 的唐人街'),
 visa:clip('ae-c-visa',V.all,76,'總整理：2024 年辦簽證的經驗')
};
const o={
 mosque:official('ae-o-szgmc-booking','https://www.szgmc.gov.ae/en/individual-booking','謝赫扎耶德大清真寺個人預約'),
 louvreTicket:official('ae-o-louvre-ticket','https://www.louvreabudhabi.ae/en/buy-ticket','阿布達比羅浮宮購票'),
 louvreVisit:official('ae-o-louvre-visit','https://www.louvreabudhabi.ae/en/visit-us','阿布達比羅浮宮參觀資訊'),
 louvreHours:official('ae-o-louvre-hours','https://www.louvreabudhabi.ae/en/visit/plan-your-visit/opening-times','阿布達比羅浮宮開放時間'),
 louvreExplore:official('ae-o-louvre-explore','https://www.louvreabudhabi.ae/en/explore','阿布達比羅浮宮展覽與兒童博物館'),
 ferrari:official('ae-o-ferrari-hours','https://www.ferrariworldabudhabi.com/en/park-overview/opening-hours','法拉利樂園營業日曆'),
 ferrariOutdoor:add({id:'ae-o-ferrari-outdoor',kind:'official',url:'https://www.yasisland.com/en/blog/best-time-to-visit-abu-dhabi',label:'亞斯島官方：法拉利樂園戶外雲霄飛車',checkedOn:'2026-12-05',rights:'第一方公開資訊摘要；照片不採用'}),
 zooFaq:official('ae-o-alainzoo-faq','https://www.alainzoo.com/en/plan-your-visit/faq','艾因動物園常見問題'),
 zooHours:official('ae-o-alainzoo-hours','https://www.alainzoo.com/en/plan-your-visit/opening-hours','艾因動物園開放日曆'),
 babKids:official('ae-o-bab-kids-club','https://www.babalshams.com/experiences/kids-club','Bab Al Shams 兒童俱樂部'),
 babKidsPdf:official('ae-o-bab-kids-programme','https://damstatic.kerzner.com/v1/static/BAS-KidsClub-Programme-pdf','Bab Al Shams 兒童俱樂部活動表'),
 babAbout:official('ae-o-bab-about','https://www.babalshams.com/about-us','Bab Al Shams 介紹'),
 burj:official('ae-o-burj-silver','https://ticket.atthetop.ae/experiences/at-the-top-burj-khalifa/','哈里發塔 At the Top 介紹'),
 burjTickets:official('ae-o-burj-tickets','https://ticket.atthetop.ae/tickets/','哈里發塔觀景台票種'),
 burjSilver:official('ae-o-burj-silver-date','https://ticket.atthetop.ae/make-your-ticket/?id=1053','哈里發塔 Silver 選日訂票'),
 burjGold:official('ae-o-burj-gold-date','https://ticket.atthetop.ae/make-your-ticket/?id=798','哈里發塔 Gold 選日訂票'),
 burjPlatinum:official('ae-o-burj-platinum-date','https://ticket.atthetop.ae/make-your-ticket/?id=512','哈里發塔 Platinum 選日訂票'),
 rta:official('ae-o-rta-children','https://www.rta.ae/wps/portal/rta/ae/home/rta-services/service-details?lang=en&serviceId=647','杜拜道路交通局：兒童搭乘大眾運輸'),
 visa:official('ae-o-uae-tourist-visa','https://u.ae/en/information-and-services/visa-and-emirates-id/Types-of-visas/tourist-visa','阿聯政府入口網：觀光簽證'),
 facts:official('ae-o-uae-fact-sheet','https://u.ae/en/about-the-uae/fact-sheet','阿聯政府入口網：國家概況')
};
const fact=(label,value,sourceIds)=>({label,value,sourceIds,kind:sourceIds.every(id=>sources.get(id).kind==='official')?'source_based':sourceIds.some(id=>sources.get(id).kind==='official')?'source_based_and_experience':'experience',checkedOn});

// Frames → assets. Lineage points at the delivered 1920px frame (hash, decoded
// time) and the crop box when one was cut.
const assets=frames.map(f=>{
 const sid=add({id:'ae-frame-'+f.assetId.slice(5),kind:'youtube',url:`${yt(f.video)}&t=${Math.floor(f.seconds)}s`,label:f.caption,rights:'鷹式一家自有影片畫格。'});
 const variants=publishedVariants(f.assetId),master=variants.at(-1);
 const box=f.crop||{x:0,y:0,width:f.sourceWidth,height:f.sourceHeight};
 return {assetId:f.assetId,width:master.width,height:master.height,alt:f.alt,caption:f.caption,focalPoint:[50,50],sourceIds:[sid],variants,
  lineage:{sourceSha256:f.sourceSha256,sourceWidth:f.sourceWidth,sourceHeight:f.sourceHeight,kind:'video-frame',activePicture:box,pts:Math.round(f.seconds*90000),timebase:'1/90000'}};
});
const pics=key=>frames.filter(f=>f.place===key).map(f=>f.assetId);

const story=(paragraphs,sourceIds)=>({title:'我們這次怎麼玩',text:paragraphs.join(''),paragraphs,sourceIds});
const place=p=>({...p,images:pics(p.id),sourceIds:[...new Set([...Object.values(p.facts).flatMap(f=>f.sourceIds),...p.story.sourceIds])]});

const places=[
 place({id:'sheikh-zayed-mosque',stableId:'ae-abu-dhabi-sheikh-zayed-mosque',title:'謝赫扎耶德大清真寺：白色圓頂與花卉迴廊',sectionTitle:'謝赫扎耶德大清真寺：白色圓頂與花卉迴廊',locality:'阿布達比',
  paragraphs:['謝赫扎耶德大清真寺是阿布達比的大清真寺，整座建築是白色的，有好幾個圓頂和高高的叫拜塔。外圍是一整排柱子的迴廊，柱子上鑲著彩色花卉；禮拜大廳裡掛著巨大的水晶吊燈，地上鋪著整片花紋地毯。',
   '這裡是正在使用的清真寺，參觀前要先在官網預約，服裝也要包好。我們那次媽媽還差頭巾，先在附近的服飾店挑了一條才進去。'],
  facts:{what:fact('是什麼','阿布達比的大清真寺，迴廊、庭院和禮拜大廳都能參觀。',[c.mosque]),
   play:fact('玩什麼','沿著迴廊走、看白色圓頂和柱子上的花卉，再進禮拜大廳看水晶吊燈。',[c.mosque]),
   arrival:fact('怎麼去','我們從杜拜租車開過去，路上約 1.5 小時。',[c.drive]),
   duration:fact('留多久','我們上午逛完迴廊和禮拜大廳，中午就去吃午餐。',[c.mosque,c.lunch]),
   availability:fact('何時能去','先在官網個人預約頁選日期和人數；預約表上觀光客 4–18 歲 AED 10，0–3 歲 AED 0。',[o.mosque]),
   conditions:fact('炎熱或特殊情況','庭院太陽很大，上午就很熱。女生要包頭巾；我們入口被告知不能裝麥克風、不能用補光燈。',[c.mosque,c.dress])},
  story:story(['那天不到早上 7 點，我們就從杜拜開車出發，一路開了約 1.5 小時。媽媽以為自己穿得夠保守，結果還差頭巾要包起來，就先到清真寺附近的服飾店挑頭巾；店員還跟孩子聊天，問我們是從台北還是台中來的。',
   '進去前工作人員提醒我們不能裝麥克風、也不能用補光燈。迴廊很長，庭院的太陽很大，走一圈下來大家都很熱；逛完禮拜大廳，直接去找午餐。'],[c.drive,c.dress,c.mosque]),
  links:[{label:'清真寺個人預約',url:'https://www.szgmc.gov.ae/en/individual-booking'}]}),
 place({id:'louvre-abu-dhabi',stableId:'ae-abu-dhabi-louvre',title:'阿布達比羅浮宮：海邊的穹頂與兒童博物館',sectionTitle:'阿布達比羅浮宮：海邊的穹頂與兒童博物館',locality:'阿布達比',
  paragraphs:['阿布達比羅浮宮蓋在海邊，有一部分建築直接立在水上，上面罩著一個鏤空的大穹頂，陽光從縫隙灑下來。',
   '館裡有專門給孩子的兒童博物館，是互動展：孩子先在螢幕上輸入自己的名字，再一關一關用觸控螢幕和身體動作解題。我們 2024 年去時是太空主題，現在官網兒童博物館列的展覽是 A Board Game Adventure。'],
  facts:{what:fact('是什麼','海邊的美術館，館內有給孩子的兒童博物館。',[c.louvre,o.louvreExplore]),
   play:fact('玩什麼','看穹頂和水上的建築，帶孩子到兒童博物館玩互動關卡。',[c.louvre,c.kids]),
   arrival:fact('怎麼去','我們開車到停車場，再坐園區的接駁車到入口。',[c.louvre]),
   duration:fact('留多久','我們吃完午餐去，只看建築和兒童博物館，展廳完全沒進去；想看展廳要多留時間。',[c.louvreWrap]),
   availability:fact('何時能去','官網寫展廳週一至週四 10:00–18:30、週五至週日 10:00–20:30，最後入場是閉館前 30 分鐘；穹頂開到午夜，最後入場 23:00。門票 18 歲以上 AED 70，未滿 18 歲免費。',[o.louvreVisit,o.louvreTicket,o.louvreHours]),
   conditions:fact('炎熱或特殊情況','兒童博物館在室內，大熱天也能玩；展覽主題會換，現在是 A Board Game Adventure。',[o.louvreExplore,c.kids])},
  story:story(['兒童博物館的第一關，是孩子自己在螢幕上一個字母一個字母拼名字。接下來每一關都要自己找答案，媽媽在旁邊忍不住想給提示，工作人員請她「Give the kids some moments.」，讓孩子自己想一下。',
   '這次我們其實只看了建築和兒童博物館，展廳一間都沒進去。最讓我們印象深刻的是工作人員：他們不只打個招呼，是真的主動跟孩子聊天、陪他們玩。'],[c.kids,c.louvreWrap]),
  links:[{label:'羅浮宮參觀資訊',url:'https://www.louvreabudhabi.ae/en/visit-us'},{label:'羅浮宮購票',url:'https://www.louvreabudhabi.ae/en/buy-ticket'}]}),
 place({id:'ferrari-world',stableId:'ae-abu-dhabi-ferrari-world',title:'法拉利樂園：以室內為主的賽車主題樂園',sectionTitle:'法拉利樂園：以室內為主的賽車主題樂園',locality:'阿布達比 Yas Island',
  paragraphs:['法拉利樂園位於阿布達比亞斯島（Yas Island），以法拉利和賽車為主題，以室內設施為主。Formula Rossa、Flying Aces 等雲霄飛車在戶外，出發前可查園方當日開放狀況。',
   '刺激的大型雲霄飛車和高塔要身高夠才能玩；年紀小的孩子可以玩兒童雲霄飛車、自己開的小船、兒童碰碰車，還有像童話故事場景的室內設施。'],
  facts:{what:fact('是什麼','Yas Island 上的法拉利主題樂園，以室內設施為主；Formula Rossa、Flying Aces 等雲霄飛車在戶外。',[c.ferrari,o.ferrariOutdoor]),
   play:fact('玩什麼','兒童雲霄飛車、孩子自己開的小船、兒童碰碰車和故事場景設施。',[c.rides]),
   arrival:fact('怎麼去','我們前一晚住 Yas Island 的飯店，早上直接過去。',[c.yas,c.ferrari]),
   duration:fact('留多久','我們整個白天都在園內，中午在裡面吃披薩，玩完再開車去艾因。',[c.pizza,c.ferrariWrap]),
   availability:fact('何時能去','官網營業日曆上，2026 年 11 月底是 10:00–19:00。',[o.ferrari]),
   conditions:fact('炎熱或特殊情況','以室內設施為主，熱天也能玩；Formula Rossa、Flying Aces 等雲霄飛車在戶外，出發前可查園方當日開放狀況。很多刺激設施有身高限制，我們覺得 120 公分以上的孩子會玩得最盡興。',[c.ferrariWrap,o.ferrariOutdoor])},
  story:story(['我們在 Yas Island 官網訂了一晚飯店，訂房送了三張樂園門票。我們 2024 年那次，一張門票大約台幣 2,500 元，等於住宿把門票錢省下來了。',
   '進去先挑孩子能玩的：兒童雲霄飛車、兒童碰碰車，還有孩子自己握方向盤開的小船。中午吃披薩，一片 AED 32、一整個 AED 65，一整個我們根本吃不完。'],[c.ferrari,c.rides,c.pizza]),
  links:[{label:'法拉利樂園營業日曆',url:'https://www.ferrariworldabudhabi.com/en/park-overview/opening-hours'}]}),
 place({id:'al-ain-zoo',stableId:'ae-al-ain-zoo',title:'艾因動物園：坐 Safari 車看長頸鹿',sectionTitle:'艾因動物園：坐 Safari 車看長頸鹿',locality:'艾因',
  paragraphs:['艾因動物園分成一般動物園和 Safari 兩區。一般動物園可以自己走，看羊駝、猴子和蜥蜴；Safari 要另外付費，坐車開進放養區，看旋角羚、牛羚、斑馬、鴕鳥和獅子，還能餵長頸鹿。',
   'Safari 可以選大巴士，或包一台 SUV。我們包 SUV，司機會自己找動物、停在旁邊讓我們看。園區大部分在戶外，一般動物園也有遊園車可以坐。'],
  facts:{what:fact('是什麼','艾因的大型動物園，分成一般動物園和要另外付費的 Safari 區。',[c.ticket]),
   play:fact('玩什麼','坐 Safari 車看放養動物、餵長頸鹿；一般動物園區看羊駝、猴子和蜥蜴。',[c.safari,c.giraffe,c.tram]),
   arrival:fact('怎麼去','我們前一晚住艾因的飯店，早上開車過去。',[c.radisson,c.heat]),
   duration:fact('留多久','Safari 我們坐了大約一小時，之後再坐遊園車逛一般動物園。',[c.tram]),
   availability:fact('何時能去','官網日曆 2026 年 11 月 29 日開放 09:00–19:00，閉園時間隨季節調整。門票成人 AED 31.50、3–12 歲 AED 10.50，未滿 3 歲免費。',[o.zooHours,o.zooFaq]),
   conditions:fact('炎熱或特殊情況','大部分在戶外，我們離開時手機顯示 45 度。我們 2024 年那次，Safari SUV 要 3 歲以上，大巴士要 5 歲以上。',[c.hot,c.ticket])},
  story:story(['到售票處時，爸爸一度把 SUV 的價錢聽錯，跟工作人員確認後反而拿到折扣。我們 2024 年那次包的 Safari SUV，收據上實付 AED 682.50。',
   '開進放養區後，經過鴕鳥時大人被嚇了一大跳。Safari 的最後是餵長頸鹿；問在恩開不開心，他說：「開心。」下車後爸爸又花了台幣一千多元，讓全家坐遊園車逛一般動物園。'],[c.ticket,c.safari,c.giraffe,c.tram]),
  links:[{label:'艾因動物園開放日曆',url:'https://www.alainzoo.com/en/plan-your-visit/opening-hours'},{label:'艾因動物園常見問題',url:'https://www.alainzoo.com/en/plan-your-visit/faq'}]}),
 place({id:'bab-al-shams',stableId:'ae-dubai-bab-al-shams',title:'Bab Al Shams：住進沙漠度假村騎駱駝',sectionTitle:'Bab Al Shams：住進沙漠度假村騎駱駝',locality:'杜拜郊區沙漠',
  paragraphs:['Bab Al Shams 是杜拜郊區沙漠裡的度假村，房間外的露台就看得到沙漠。度假村裡可以騎駱駝、看獵鷹，有泳池和兒童俱樂部，晚上有沙漠晚餐和表演。',
   '我們選這裡，是因為孩子還小，網路上的沙漠套裝行程很多項目都不能參加。住一晚沙漠飯店，孩子一樣看得到沙、騎得到駱駝。'],
  facts:{what:fact('是什麼','杜拜郊區沙漠裡的度假村，有駱駝、獵鷹、泳池和兒童俱樂部。',[c.babRoom,c.camel]),
   play:fact('玩什麼','騎駱駝、看獵鷹、泳池戲水、吃沙漠晚餐看表演，早上去兒童俱樂部。',[c.camel,c.pool,c.dinner,c.kidsClub]),
   arrival:fact('怎麼去','官網寫離杜拜市區約 45 分鐘、離杜拜國際機場約 60 分鐘車程。我們從艾因動物園直接開過去。',[o.babAbout,c.hot]),
   duration:fact('留多久','我們住一晚：下午騎駱駝、游泳，晚上吃沙漠晚餐，隔天早餐後去兒童俱樂部再退房。',[c.camel,c.dinner,c.kidsClub]),
   availability:fact('何時能去','兒童俱樂部每天 09:00–18:00。',[o.babKids,o.babKidsPdf]),
   conditions:fact('炎熱或特殊情況','駱駝和獵鷹在戶外，最熱的時段改去泳池或兒童俱樂部。沙漠晚餐我們 2024 年那次是每人 AED 299，4 歲以上兒童五折、住客七折。',[c.camel,c.dinner])},
  story:story(['從艾因開到 Bab Al Shams，房間被升等了。我們 2024 年那次的房價大約 AED 1,122，約台幣 9,900 元。',
   '下午去騎駱駝，駱駝站起來那一下，大家都喊在恩抓好；爸爸什麼都想試，還讓獵鷹停在手上。隔天早餐後我們帶兩兄弟去兒童俱樂部，坐下來就玩起桌遊，在恩說：「我要在這裡。」'],[c.babRoom,c.camel,c.kidsClub]),
  links:[{label:'Bab Al Shams 兒童俱樂部',url:'https://www.babalshams.com/experiences/kids-club'}]}),
 place({id:'burj-khalifa',stableId:'ae-dubai-burj-khalifa',title:'哈里發塔：上到 148 樓看杜拜',sectionTitle:'哈里發塔：上到 148 樓看杜拜',locality:'杜拜市區',
  paragraphs:['哈里發塔是世界最高的建築，觀景台入口在 Dubai Mall 的 LG 樓層。觀景台有好幾種票：Silver 最便宜；Gold 包含 124、125 和 148 樓；Platinum 是 152 到 154 樓。',
   '晚上下樓後，塔前的廣場有水舞表演，塔身也會打上燈光。我們把上塔和看水舞排在同一個晚上。'],
  facts:{what:fact('是什麼','世界最高的建築，在 Dubai Mall 旁邊，可以上觀景台。',[c.mall,o.burj]),
   play:fact('玩什麼','上觀景台看城市；我們到了 148 樓的戶外觀景區。晚上在塔前看水舞。',[c.burj,c.fountain]),
   arrival:fact('怎麼去','入口在 Dubai Mall 的 LG 樓層，搭地鐵紅線到 Burj Khalifa 站。我們開車停在 Dubai Mall，回停車場走了大約 15 分鐘。',[o.burj,c.fountain]),
   duration:fact('留多久','在上面沒待多久，孩子不舒服就先下樓；看完水舞，晚上 8 點半回到停車場。',[c.burjDown,c.fountain]),
   availability:fact('何時能去','訂票要選日期和入場時段，同一天不同時段價格不同。以 2026 年 11 月 29 日為例：Silver 10:00 成人 AED 189、3–7 歲 AED 149，17:00 成人 AED 219、3–7 歲 AED 165；Gold 17:00 成人和兒童都是 AED 399；Platinum AED 769。未滿 3 歲免費。',[o.burj,o.burjTickets,o.burjSilver,o.burjGold,o.burjPlatinum]),
   conditions:fact('炎熱或特殊情況','148 樓有戶外觀景區，往下看非常高，怕高的孩子可以留在室內窗邊；孩子不舒服就提早下樓，我們那次就是這樣。',[c.burj,c.burjDown])},
  story:story(['我們 2024 年買的是到 148 樓的票。上到 148 樓的戶外觀景區，連大人都不太敢往下看；地板還有一塊互動螢幕，踩上去像站在城市上空。媽媽的心得是：很值得上去，但票不用買到最貴，真的會心痛。',
   '在上面沒多久，在恩開始咳嗽、說不太舒服，我們就提早下樓。到樓下他說比較好一點，全家又在塔前看了一場水舞才回去。'],[c.burj,c.burjDown,c.fountain]),
  links:[{label:'哈里發塔觀景台票種',url:'https://ticket.atthetop.ae/tickets/'}]})
];
const ids=places.map(p=>p.id);
const chapters=[
 {id:'abu-dhabi',title:'阿布達比：清真寺、羅浮宮與法拉利樂園',paragraphs:['阿布達比是阿聯的首都，從杜拜開車過去約 1.5 小時。我們第一天看清真寺和羅浮宮，晚上住 Yas Island；第二天整天留給法拉利樂園。'],sourceIds:[c.drive,c.yas],placeIds:['sheikh-zayed-mosque','louvre-abu-dhabi','ferrari-world']},
 {id:'al-ain',title:'艾因：動物園與 Safari',paragraphs:['艾因在阿布達比的內陸。我們玩完法拉利樂園開車過去住一晚，隔天一早進動物園。'],sourceIds:[c.radisson,c.heat],placeIds:['al-ain-zoo']},
 {id:'dubai',title:'杜拜：沙漠度假村與哈里發塔',paragraphs:['回到杜拜，我們先在郊區的沙漠度假村住一晚，再住樂高樂園旁的飯店，最後幾天在市區。樂高樂園寫在住宿段落，杜拜相框、水族館和唐人街寫在雨天替換段落。'],sourceIds:[c.babRoom,c.lapita,c.burj],placeIds:['bab-al-shams','burj-khalifa']}
];
const short={'sheikh-zayed-mosque':'謝赫扎耶德大清真寺','louvre-abu-dhabi':'阿布達比羅浮宮','ferrari-world':'法拉利樂園','al-ain-zoo':'艾因動物園','bab-al-shams':'Bab Al Shams 沙漠度假村','burj-khalifa':'哈里發塔'};
const cardPlay={'sheikh-zayed-mosque':'白色迴廊與禮拜大廳','louvre-abu-dhabi':'穹頂與兒童博物館','ferrari-world':'賽車主題與兒童設施','al-ain-zoo':'坐 Safari 車餵長頸鹿','bab-al-shams':'騎駱駝、兒童俱樂部','burj-khalifa':'148 樓觀景與水舞'};
const cardTime={'sheikh-zayed-mosque':'上午','louvre-abu-dhabi':'半天','ferrari-world':'一整天','al-ain-zoo':'半天','bab-al-shams':'住一晚','burj-khalifa':'一個晚上'};
const sub=(id,title,paragraphs,sourceIds,links=[])=>({id,title,paragraphs,sourceIds,links,...(pics(id).length?{images:pics(id)}:{})});

const city={id:'dubai',countryId:'uae',path,name:'杜拜與阿布達比',englishName:'Dubai & Abu Dhabi',destinationKind:'region',
 title:'杜拜與阿布達比親子攻略：法拉利樂園、艾因動物園、沙漠度假村',
 metadataTitle:'杜拜親子旅遊攻略｜阿布達比清真寺、羅浮宮、法拉利樂園、艾因動物園、哈里發塔｜鷹家遠行所',
 description:'鷹式一家帶兩個孩子自駕阿聯：阿布達比清真寺、羅浮宮兒童博物館、法拉利樂園、艾因動物園 Safari、Bab Al Shams 沙漠度假村與哈里發塔，附照片、2026 年官網票價、住宿和行程。',
 leadFormat:'longform-context/v1',
 intro:['很多人只在杜拜轉機，很少人帶孩子專程來玩。我們聽過「育兒天堂的天花板」這個說法，2024 年 5 月底帶著在恩、在熙飛到杜拜，在機場租車，一路開到阿布達比、艾因，再回到杜拜。',
  '阿聯由七個酋長國組成，杜拜和首都阿布達比是其中兩個，開車相距約 1.5 小時。這趟最讓我們意外的，是清真寺、羅浮宮、樂園的工作人員都很主動跟孩子互動；也真的很熱，什麼都不便宜。',
  '這篇照我們走的順序分成阿布達比、艾因和杜拜三段，每站寫玩什麼、怎麼去、留多久，以及現在的開放時間和票價；吃飯、住宿和太熱時的室內行程放在後面。'],
 author:'鷹式一家',updatedOn,sourceIds:[v.all,c.drive,o.facts],
 hero:['ae24-l-183','ae24-w-862','ae24-x-228'],chapters,places,
 cards:places.map(p=>({target:p.id,assetId:p.images[0],title:short[p.id],play:cardPlay[p.id],time:cardTime[p.id],focalPoint:[50,50]})),
 food:{title:'吃什麼：鷹嘴豆泥、披薩與椰棗',paragraphs:[
   '第一天逛完清真寺，我們在阿布達比找了一間要脫鞋、坐在地毯上的餐廳，點了鷹嘴豆泥、炸鷹嘴豆餅和茶。孩子自己拿餅，一口接一口說超好吃。',
   '爸爸說來中東一定要吃鷹嘴豆泥，在艾因的飯店吃飯也夾了一大盤。法拉利樂園裡我們吃披薩；Bab Al Shams 的沙漠晚餐是自助餐，邊吃邊看表演。',
   '哈里發塔上的伴手禮店就有賣椰棗；後來到杜拜舊城的市集，藏紅花、椰棗一整排，我們買了一盒椰棗回去送人。'],sourceIds:[c.lunch,c.radisson,c.pizza,c.dinner,c.burj,c.souk],links:[],images:pics('food')},
 stay:{title:'住宿：Yas Island、艾因、沙漠與樂高樂園旁',paragraphs:[
   '這趟我們每到一區就換一間飯店：阿布達比住 Yas Island，艾因住 Radisson Blu，回杜拜先住沙漠度假村 Bab Al Shams（寫在上方），再住樂高樂園旁的 Lapita。杜拜很多樂園和飯店合作，Yas Island 的飯店訂房送樂園門票，Lapita 則是住宿加價含樂高樂園門票。'],sourceIds:[c.yas,c.radisson,c.babRoom,c.lapita],links:[],
  subsections:[
   sub('stay-yas','Yas Island：訂房送法拉利樂園門票',['我們住 Park Inn by Radisson Abu Dhabi, Yas Island，房間不大，兩張床一進門就被孩子拿來跳。我們 2024 年 5 月底那次，一晚大約台幣 11,000 到 12,000 元，含早餐和泳池，訂房送了三張樂園門票。'],[c.yas]),
   sub('stay-al-ain','艾因：Radisson Blu 的溜滑梯泳池',['艾因住 Radisson Blu Hotel & Resort, Al Ain。花園走過去就是泳池，泳池有溜滑梯，孩子在水裡玩得很開心；隔天早上從這裡開車去動物園。'],[c.radisson]),
   sub('stay-lapita','Lapita：住宿含樂高樂園門票',['從 Bab Al Shams 開車到 Dubai Parks 大約 50 分鐘。我們住 Lapita，入住時就領樂園門票，飯店有接駁車。我們 2024 年那次住宿大約台幣 9,900 元，樂高樂園門票一人 AED 190、約台幣 2,000 元，含門票算起來很划算。','Dubai Parks 裡有好幾個樂園，我們這次只進了樂高樂園；旁邊的樂高水上樂園只有經過門口。'],[c.lapita]),
   sub('stay-legoland','樂高樂園：Miniland 和兒童駕訓場',['我們大約下午 1 點半進園、5 點半離開。Miniland 用樂高拼出一整排高樓，孩子看到其中一棟就喊「101！」；兩兄弟還戴著帽子自己開小車繞駕訓場。園區大多在戶外，很熱，我們在裡面買水，一瓶 AED 10，紀念杯 AED 79。'],[c.lego,c.legoWrap])
  ]},
 arrival:{title:'交通：租車串起杜拜、阿布達比和艾因',paragraphs:[
   '我們在杜拜機場租車，第一天一早開往阿布達比，約 1.5 小時；之後從 Yas Island 開去艾因，再從艾因回到杜拜郊區的沙漠度假村，最後到 Dubai Parks 和市區。景點分散、白天又熱，帶孩子自駕最省力。',
   '不開車的話，杜拜市區可以搭地鐵，哈里發塔有地鐵紅線的 Burj Khalifa 站。杜拜道路交通局寫，未滿 5 歲搭地鐵、電車和公車免費，也不用辦 nol 卡。'],sourceIds:[c.drive,c.radisson,c.hot,c.lapita,o.burj,o.rta],links:[]},
 rain:{title:'太熱或下雨時：Dubai Mall、水族館與杜拜相框',paragraphs:[
   '我們去的時候白天常常 40 幾度，戶外行程盡量排在早上，中午到下午改去室內。杜拜市區這幾個地方都在室內，孩子比較撐得住。'],sourceIds:[c.hot,c.aquarium,c.frame,c.chinatown],links:[],
  subsections:[
   sub('rain-aquarium','Dubai Mall 的水族館',['Dubai Aquarium & Underwater Zoo 就在 Dubai Mall 裡，有海底隧道，我們另外搭了玻璃底船，從船上往下看魚。館內很多體驗都要另外加費；我們 2024 年那次，兩歲以上就要買票，沒有兒童票。'],[c.aquarium]),
   sub('rain-frame','杜拜相框：一邊舊城、一邊新城',['杜拜相框是一座像畫框的高塔。樓下展示杜拜以前靠捕魚維生的舊漁村，搭電梯上到頂樓的空中走廊，一邊看得到舊城區、一邊是新市區，地板還有一段是透明的；最後是想像未來杜拜的展廳。我們覺得票價比哈里發塔便宜，也是室內行程。'],[c.frame]),
   sub('rain-chinatown','Dubai Mall 的唐人街',['這趟的最後一站，我們在 Dubai Mall 的唐人街拍了結尾，頭上掛滿中文霓虹招牌。逛累了在商場裡吹冷氣，也是熱天的好去處。'],[c.chinatown])
  ]},
 faq:[
  {question:'杜拜和阿布達比要分開住嗎？',answer:'我們是分開住：阿布達比住 Yas Island，玩清真寺、羅浮宮和法拉利樂園；艾因住一晚看動物園；回杜拜再住沙漠度假村和樂高樂園旁。兩地開車約 1.5 小時，當天來回也行，只是帶孩子會比較累。',sourceIds:[c.drive,c.yas,c.radisson,c.babRoom,c.lapita]},
  {question:'什麼時候去比較好？',answer:'我們 2024 年 5 月底去，白天常常 40 幾度，離開艾因動物園時手機顯示 45 度。媽媽的建議是冬天再去；夏天去就把戶外排在早上，下午改去室內。',sourceIds:[c.hot,c.heat]},
  {question:'樂園門票怎麼省？',answer:'住樂園合作的飯店。我們在 Yas Island 官網訂飯店，送了三張法拉利樂園門票；住 Lapita 則是住宿加價含樂高樂園門票。',sourceIds:[c.ferrari,c.lapita]},
  {question:'簽證怎麼辦？',answer:'我們 2024 年來回都搭阿聯酋航空，用訂位代號在航空公司官網申請簽證。阿聯政府網站寫，觀光簽證可以線上向 ICP 或 GDRFA 申請，也可以透過航空公司、旅行社或飯店辦理。',sourceIds:[c.visa,o.visa]},
  {question:'阿聯用什麼錢？',answer:'阿聯用迪拉姆（AED），1 迪拉姆是 100 費爾；從 2002 年起，匯率固定在 1 美元兌 3.6725 迪拉姆。',sourceIds:[o.facts]}],
 videoSourceIds:[v.all,v.abu,v.zoo,v.bab,v.burj],
 planner:{title:'杜拜、阿布達比怎麼排',paragraphs:['下面是我們實際走的順序，也可以只挑阿布達比和杜拜市區。文中的門票與開放時間是 2026 年 11 月 29 日對照各官網寫的。'],sourceIds:[c.drive,c.ferrari,c.ticket,c.babRoom,c.burj,o.ferrari,o.zooHours],
  routes:[
   {id:'uae-5-days',label:'五天：阿布達比、艾因到杜拜',sightseeingDays:5,pace:'leisure',note:'我們一路自駕；跨區那幾天另外預留 1 到 2 小時車程。',sourceIds:[c.drive,c.radisson,c.lapita],
    days:[{title:'阿布達比：清真寺與羅浮宮',description:'一早從杜拜開往阿布達比，上午逛清真寺，午餐後去羅浮宮兒童博物館，晚上住 Yas Island。',stops:['sheikh-zayed-mosque','louvre-abu-dhabi']},
     {title:'Yas Island：法拉利樂園',description:'整個白天在法拉利樂園，中午在園內吃飯，玩完開車到艾因住。',stops:['ferrari-world']},
     {title:'艾因動物園，傍晚到沙漠',description:'早上坐 Safari 看動物、餵長頸鹿，再開回杜拜郊區住 Bab Al Shams，下午騎駱駝、晚上吃沙漠晚餐。',stops:['al-ain-zoo','bab-al-shams']},
     {title:'兒童俱樂部與樂高樂園',description:'早餐後去兒童俱樂部，退房後開到 Dubai Parks，住 Lapita，下午進樂高樂園。',stops:['bab-al-shams']},
     {title:'杜拜市區：哈里發塔',description:'白天去杜拜相框或 Dubai Mall 的水族館，晚上上哈里發塔、看塔前水舞。',stops:['burj-khalifa']}]},
   {id:'uae-3-days',label:'三天：阿布達比與杜拜市區',sightseeingDays:3,pace:'compact',note:'住杜拜市區的話，前兩天往返阿布達比各要約 1.5 小時車程。',sourceIds:[c.drive,c.ferrari,c.burj],
    days:[{title:'阿布達比：清真寺與羅浮宮',description:'上午清真寺，下午羅浮宮兒童博物館。',stops:['sheikh-zayed-mosque','louvre-abu-dhabi']},
     {title:'Yas Island：法拉利樂園',description:'整天在法拉利樂園，熱天以室內設施為主。',stops:['ferrari-world']},
     {title:'杜拜市區：哈里發塔',description:'白天去室內的水族館或杜拜相框，晚上上哈里發塔、看水舞。',stops:['burj-khalifa']}]}
  ]}
};
if(chapters.flatMap(ch=>ch.placeIds).sort().join()!==[...ids].sort().join())throw Error('Every place belongs to one chapter');

const country={id:'uae',path,singleDestination:true,name:'阿聯酋',englishName:'United Arab Emirates',flag:'🇦🇪',title:city.title,description:city.description,
 intro:city.intro.slice(0,2),author:'鷹式一家',updatedOn,sourceIds:city.sourceIds,cityIds:['dubai'],image:city.hero[0],faq:city.faq.slice(0,2)};

const pkg={schema:'eaglish.approved-travel-package/v1',approved:true,sources:[...sources.values()],assets,countries:[country],cities:[city],routes:[],coverage:{countryIds:['uae'],cityIds:['dubai']}};
const bytes=JSON.stringify(pkg,null,2)+'\n';
writeFileSync(pkgPath,bytes);

// Bind the package bytes in the published registration (replace or append).
const regPath=resolve(root,'trip/data/approved-travel-registration-v1.json');
const reg=JSON.parse(readFileSync(regPath,'utf8'));
const entry={dataPath:'trip/data/uae-approved-travel-v1.json',expectedSha256:createHash('sha256').update(bytes).digest('hex'),countryIds:['uae'],cityIds:['dubai'],publication:true};
const at=reg.packages.findIndex(p=>p.dataPath===entry.dataPath);
if(at<0)reg.packages.push(entry);else reg.packages[at]=entry;
writeFileSync(regPath,JSON.stringify(reg,null,2)+'\n');
console.log('UAE package:',places.length,'places,',assets.length,'photos; sha256',entry.expectedSha256);

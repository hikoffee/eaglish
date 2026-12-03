// Adds TRIP-JP-002 batch 3 to trip/data/japan-approved-travel-v1.json:
//  - /trip/guides/narita-sawara-with-kids/: summer 2024 (LcTxb1co0Ek, the whole family on
//    a Narita layover day) and November 2025 (oW11RmnePOg, Mum and the two boys while Dad
//    flew Narita turns): Sawara, the Museum of Aeronautical Sciences, Naritasan Shinshoji
//    and its park, the Omotesando, AEON MALL Narita.
//  - /trip/guides/echigo-yuzawa-with-kids/: January 2025 (IrPrgGnoQgs), lessons at
//    Ishiuchi Maruyama and the heated dome tent. The lessons (iSKI) and the gear rental
//    (雪物嚴選) were a partnership; the video's Taiwan indoor-slope part (1757s on) is left out.
//  - /trip/guides/kumamoto-aso-with-kids/: the early-2024 winter self-drive trip
//    (c5PeWjiSR8w: Cuddly Dominion and the helicopter, Kusasenri, the Nakadake crater;
//    _CbRp-Mhyuc: Kyushu Natural Animal Park in Oita). 375Kv3TJlr0 is a compilation of the
//    two and is not a separate trip.
//  - /trip/guides/hakodate-with-kids/ and /trip/guides/toya-with-kids/: the hosted
//    five-day southern Hokkaido trip of summer 2026 (s2WIdtLmKIE, Km_YqW2xpMA).
//  - Sapporo guide: two places from the January 2026 winter trip (bJb8KGwDito), Maruyama
//    Zoo and THE NORTH SNOW LAND in Chitose, with the strawberry tasting as a small gallery.
//    Only additions: the existing Sapporo places, facts and text stay as they are.
//  - Hokkaido seven-day route: links to the two new Hokkaido guides in its related reading.
// Partnerships are disclosed the way the Yoichi and Sapporo pages do. What only the
// videos show is written as that year's experience; current prices, hours and rules are
// only what the official pages said on 2026-12-03 (Kingdom
// results/TRIP-JP-002/official-facts-batch3.md). Segments and quotes:
// results/TRIP-JP-002/<videoId>/{segments,evidence-quotes}.md. Photos are the frames in
// trip/data/japan-batch3-frames-v1.json (run japan-batch3-frames-v1.mjs first).
// Run after japan-kansai-v1.mjs: it removes what it added before re-adding it, rewrites
// the Japan country page text for every guide in the package and binds the package bytes
// in the registration.
// Run: node scripts/migrate/japan-batch3-v1.mjs
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {root,publishedVariants} from './legacy-approved-helpers.mjs';

const pkgPath=resolve(root,'trip/data/japan-approved-travel-v1.json');
const pkg=JSON.parse(readFileSync(pkgPath,'utf8'));
const manifest=JSON.parse(readFileSync(resolve(root,'trip/data/japan-batch3-frames-v1.json'),'utf8'));
const checkedOn='2026-12-03',updatedOn='2026-12-03';
const CITY_IDS=['narita-sawara','echigo-yuzawa','kumamoto-aso','hakodate','toya'];
const SAPPORO_PLACES=['maruyama-zoo','the-north-snow-land'];

// Start from the package without anything this script added earlier.
const frameIds=new Set(manifest.frames.map(f=>f.assetId));
pkg.sources=pkg.sources.filter(s=>!s.id.startsWith('b3-'));
pkg.assets=pkg.assets.filter(a=>!frameIds.has(a.assetId)&&!a.assetId.startsWith('jp-b3-'));
pkg.cities=pkg.cities.filter(c=>!CITY_IDS.includes(c.id));
const japan=pkg.countries.find(c=>c.id==='japan');
japan.cityIds=japan.cityIds.filter(id=>!CITY_IDS.includes(id));
pkg.coverage.cityIds=pkg.coverage.cityIds.filter(id=>!CITY_IDS.includes(id));
const stripB3=list=>list.filter(id=>!String(id).startsWith('b3-'));
const sapporo=pkg.cities.find(c=>c.id==='sapporo');
sapporo.places=sapporo.places.filter(p=>!SAPPORO_PLACES.includes(p.id));
sapporo.cards=sapporo.cards.filter(c=>!SAPPORO_PLACES.includes(c.target));
sapporo.faq=sapporo.faq.filter(f=>!f.sourceIds.some(id=>String(id).startsWith('b3-')));
sapporo.intro=sapporo.intro.filter(t=>!t.startsWith('2026 年 1 月'));
sapporo.planner.routes=sapporo.planner.routes.filter(r=>r.id!=='sapporo-chitose-winter-2-days');
sapporo.videoSourceIds=stripB3(sapporo.videoSourceIds);
sapporo.sourceIds=stripB3(sapporo.sourceIds);
const route=pkg.routes.find(r=>r.id==='hokkaido-seven-days');
route.related.links=route.related.links.filter(l=>!['/trip/guides/hakodate-with-kids/','/trip/guides/toya-with-kids/'].includes(l.url));
route.related.sourceIds=stripB3(route.related.sourceIds);

const sources=new Map(pkg.sources.map(s=>[s.id,s]));
const add=s=>{if(!sources.has(s.id))sources.set(s.id,s);return s.id;};
const own='鷹式一家自有影片。';
const yt=id=>'https://www.youtube.com/watch?v='+id;
const video=(id,videoId,label)=>add({id,kind:'youtube',url:yt(videoId),label,rights:own});
const clip=(id,videoId,seconds,label)=>add({id,kind:'youtube',url:`${yt(videoId)}&t=${seconds}s`,label,rights:own});
const official=(id,url,label)=>add({id,kind:'official',url,label,checkedOn,rights:'第一方公開資訊摘要；照片不採用'});

const V={na25:'oW11RmnePOg',na24:'LcTxb1co0Ek',yz:'IrPrgGnoQgs',aso:'c5PeWjiSR8w',saf:'_CbRp-Mhyuc',hk:'s2WIdtLmKIE',ty:'Km_YqW2xpMA',sp:'bJb8KGwDito'};
const v={
 na25:video('b3-v-na25',V.na25,'成田機場周邊：佐原老街、航空科學博物館與成田山（2025）'),
 na24:video('b3-v-na24',V.na24,'機長下班的成田一日：表參道、鰻魚飯與購物（2024）'),
 yz:video('b3-v-yz',V.yz,'越後湯澤學滑雪與圓頂帳篷（2025，iSKI、雪物嚴選合作）'),
 aso:video('b3-v-aso',V.aso,'搭直升機看阿蘇火山（2024）'),
 saf:video('b3-v-saf',V.saf,'九州自然動物公園自駕與叢林巴士（2024）'),
 hk:video('b3-v-hk',V.hk,'函館親子兩日遊（2026，觀光單位邀請）'),
 ty:video('b3-v-ty',V.ty,'洞爺湖親子旅遊：有珠山、中島健行與白老（2026，觀光單位邀請）'),
 sp:video('b3-v-sp',V.sp,'北海道冬天：千歲玩雪、草莓評比與圓山動物園（2026）')
};
const c={
 // oW11RmnePOg — Narita, November 2025
 naStay:clip('b3-c-na-stay',V.na25,65,'爸爸飛成田來回班，我們在成田住 5 天'),
 naFirst:clip('b3-c-na-first',V.na25,126,'孩子從媽媽懷孕後期就沒出國'),
 sawaraTrain:clip('b3-c-sawara-train',V.na25,212,'搭 13:40 的火車往北到佐原'),
 sawaraBoat:clip('b3-c-sawara-boat',V.na25,234,'佐原的船大概開到 3 點半'),
 sawaraWalk:clip('b3-c-sawara-walk',V.na25,310,'從車站走 10 分鐘到老街'),
 sawaraJp:clip('b3-c-sawara-jp',V.na25,340,'網路評價說遊船全講日文'),
 sawaraPretty:clip('b3-c-sawara-pretty',V.na25,352,'這裡滿美的'),
 sawaraDucks:clip('b3-c-sawara-ducks',V.na25,376,'河邊的鴨子和天鵝'),
 sawaraDaifuku:clip('b3-c-sawara-daifuku',V.na25,401,'孩子只吃草莓大福裡的草莓'),
 sawaraEel:clip('b3-c-sawara-eel',V.na25,483,'佐原的鰻魚飯 5,800 日圓'),
 sawaraTempura:clip('b3-c-sawara-tempura',V.na25,502,'天婦羅很清爽'),
 sawaraEarly:clip('b3-c-sawara-early',V.na25,528,'餐廳兩點前關、景點四點左右關，要早上來'),
 sawaraShoyu:clip('b3-c-sawara-shoyu',V.na25,554,'這裡有名的是醬油，有 200 多年的老店'),
 shoyu1800:clip('b3-c-shoyu-1800',V.na25,681,'正上醬油店，1800 年創業'),
 shoyuPowder:clip('b3-c-shoyu-powder',V.na25,707,'店員推薦粉醬油的吃法'),
 yakiniku:clip('b3-c-na-yakiniku',V.na25,865,'晚餐吃燒肉，店白天賣肉'),
 uniqlo:clip('b3-c-na-uniqlo',V.na25,1149,'UNIQLO 羽絨外套 12,900 日圓'),
 uniqloTotal:clip('b3-c-na-uniqlo-total',V.na25,1169,'UNIQLO 結帳 28,741 日圓'),
 suitcase:clip('b3-c-na-suitcase',V.na25,1174,'帶行李箱去買'),
 street:clip('b3-c-na-street',V.na25,1282,'GU、UNIQLO、唐吉訶德、西松屋都在附近'),
 sister:clip('b3-c-na-sister',V.na25,1232,'到西松屋買妹妹的東西'),
 kidsJp:clip('b3-c-na-kids-jp',V.na25,1329,'托兒遊戲區要孩子會講日文'),
 kidsWhy:clip('b3-c-na-kids-why',V.na25,1346,'災害時要用日文引導孩子'),
 zoo60:clip('b3-c-na-zoo60',V.na25,1368,'改去另一個付費遊戲區玩 60 分鐘'),
 threeCoins:clip('b3-c-na-3coins',V.na25,1381,'遊戲區對面就是 3COINS'),
 bus:clip('b3-c-aero-bus',V.na25,1499,'等往博物館的公車'),
 aeroTicket:clip('b3-c-aero-ticket',V.na25,1549,'線上買票，大人 900 日圓'),
 dc10:clip('b3-c-aero-dc10',V.na25,1577,'DC-10 的開門訓練機'),
 simBook:clip('b3-c-aero-sim-book',V.na25,1588,'飛行體驗要先拿號碼，只剩下午的班'),
 simEarly:clip('b3-c-aero-sim-early',V.na25,1602,'想玩要早點來登記'),
 papi:clip('b3-c-aero-papi',V.na25,1822,'兩紅兩白代表高度剛好'),
 deck:clip('b3-c-aero-deck',V.na25,2044,'展望台可以看到比較近的飛機起飛'),
 history:clip('b3-c-aero-history',V.na25,2098,'旁邊有講機場抗爭歷史的紀念館'),
 sunset:clip('b3-c-na-sunset',V.na25,2160,'趕在日落前去看楓葉'),
 leavesPast:clip('b3-c-na-leaves-past',V.na25,2216,'最美的時候已經過了'),
 fishFood:clip('b3-c-na-fish-food',V.na25,2267,'孩子自己用英文買魚飼料'),
 night:clip('b3-c-na-night',V.na25,2361,'晚上的表參道'),
 ipad:clip('b3-c-na-ipad',V.na25,2402,'老餐廳換成平板點餐'),
 uber:clip('b3-c-na-uber',V.na25,2440,'前一天的 Uber 司機沒照導航走'),
 // LcTxb1co0Ek — Narita, summer 2024
 route:clip('b3-c-na-route',V.na24,26,'成田站、表參道、新勝寺，再去購物'),
 hotels:clip('b3-c-na-hotels',V.na24,59,'成田的飯店兩三千台幣，早班機前一晚住'),
 shuttle:clip('b3-c-na-shuttle',V.na24,67,'這邊的飯店多半有機場接送'),
 zodiac:clip('b3-c-na-zodiac',V.na24,125,'孩子沿路找生肖動物'),
 number:clip('b3-c-na-number',V.na24,168,'鰻魚店要抽號碼'),
 hot:clip('b3-c-na-hot',V.na24,177,'夏天來真的超熱'),
 cash:clip('b3-c-na-cash',V.na24,294,'鰻魚店只收現金'),
 fishy:clip('b3-c-na-fishy',V.na24,314,'怕魚腥味的人可能不能吃'),
 taiwanEel:clip('b3-c-na-taiwan-eel',V.na24,365,'老闆說鰻魚是從台灣來的'),
 pricey:clip('b3-c-na-pricey',V.na24,395,'很貴的鰻魚飯'),
 photo:clip('b3-c-na-photo',V.na24,419,'比淺草雷門好拍'),
 omamori:clip('b3-c-na-omamori',V.na24,443,'幸福、航空、戀愛的護身符都在這裡'),
 park11:clip('b3-c-na-park11',V.na24,463,'成田山公園很值得走，11 月有楓葉'),
 rainSoon:clip('b3-c-na-rain-soon',V.na24,536,'快下雨又拖著行李，沒走到瀑布'),
 underwear:clip('b3-c-na-underwear',V.na24,615,'UNIQLO 990 日圓，台灣要 399'),
 spend13k:clip('b3-c-na-spend13k',V.na24,637,'在 UNIQLO 花了 13,000 日圓'),
 taxiRain:clip('b3-c-na-taxi-rain',V.na24,662,'下雨搭計程車 1 分半，約 500 日圓'),
 aeonNear:clip('b3-c-na-aeon-near',V.na24,696,'唐吉訶德再往前就是 AEON'),
 threeCoinsToy:clip('b3-c-na-3coins-toy',V.na24,748,'3COINS 的玩具 500 日圓'),
 deli:clip('b3-c-na-deli',V.na24,865,'超市熟食帶回飯店吃'),
 busWalk:clip('b3-c-na-bus-walk',V.na24,888,'可以等接駁公車，飯店走過來二三十分鐘'),
 dinnerBook:clip('b3-c-na-dinner-book',V.na24,947,'晚餐打電話才訂到'),
 dinnerSlot:clip('b3-c-na-dinner-slot',V.na24,956,'只訂到 5 點半到 7 點'),
 pizza:clip('b3-c-na-pizza',V.na24,969,'店家招待明太子披薩'),
 fishEye:clip('b3-c-na-fish-eye',V.na24,1074,'誰要先吃魚眼睛'),
 omiyage:clip('b3-c-na-omiyage',V.na24,1153,'晚上可以去超市買伴手禮'),
 lastStop:clip('b3-c-na-last-stop',V.na24,1163,'成田是上飛機前最後的停留'),
 // IrPrgGnoQgs — Echigo-Yuzawa, January 2025 (iSKI and 雪物嚴選 partnership)
 yzWhy:clip('b3-c-yz-why',V.yz,27,'從羽田搭電車轉新幹線到越後湯澤'),
 yzTrain:clip('b3-c-yz-train',V.yz,68,'新幹線坐一個多小時'),
 yzSnow:clip('b3-c-yz-snow',V.yz,147,'前一站還跟東京一樣，到越後湯澤整個變雪山'),
 yzHats:clip('b3-c-yz-hats',V.yz,164,'帽子手套放隨身行李，下車馬上戴'),
 yzHotel:clip('b3-c-yz-hotel',V.yz,212,'雪季的飯店一晚約台幣一萬五，平常五到七千'),
 yzBreakfast:clip('b3-c-yz-breakfast',V.yz,230,'選了含早餐的那間'),
 yzWait:clip('b3-c-yz-wait',V.yz,239,'到了入住時間房間還沒好'),
 yzAgoda:clip('b3-c-yz-agoda',V.yz,249,'訂房時不指定房型'),
 yzQueue:clip('b3-c-yz-queue',V.yz,418,'雪季餐廳排三四十分鐘起跳'),
 rental:clip('b3-c-yz-rental',V.yz,502,'雪具店有中文服務'),
 rentalForm:clip('b3-c-yz-rental-form',V.yz,541,'在台灣先線上填表預約'),
 rentalWalk:clip('b3-c-yz-rental-walk',V.yz,547,'從車站走到店只要一分鐘'),
 rentalSize:clip('b3-c-yz-rental-size',V.yz,553,'先填身高體重配雪板'),
 rentalCar:clip('b3-c-yz-rental-car',V.yz,681,'專車到飯店接我們去雪場'),
 gearTired:clip('b3-c-yz-gear-tired',V.yz,715,'幫小孩穿雪具和護具很累'),
 twinTip:clip('b3-c-yz-ski',V.yz,757,'孩子學雙板比較穩'),
 lessonHours:clip('b3-c-yz-lesson-hours',V.yz,769,'課程五到六小時，中間吃午餐'),
 sweater:clip('b3-c-yz-sweater',V.yz,878,'雪衣裡穿毛衣太熱'),
 meltdown:clip('b3-c-yz-meltdown',V.yz,895,'弟弟累到崩潰'),
 heated:clip('b3-c-yz-heated',V.yz,915,'纜車有加熱'),
 sunny:clip('b3-c-yz-sunny',V.yz,949,'第一天天氣超好'),
 sightsee:clip('b3-c-yz-sightsee',V.yz,964,'不滑雪也可以來玩雪'),
 tent:clip('b3-c-yz-tent',V.yz,1238,'帶野餐籃進玻璃帳篷吃'),
 tentWarm:clip('b3-c-yz-tent-warm',V.yz,1273,'帳篷有時間限制，裡面很暖'),
 knee:clip('b3-c-yz-knee',V.yz,1417,'媽媽膝蓋很痛'),
 rainTop:clip('b3-c-yz-rain-top',V.yz,1452,'山上下雨，山下反而下大雪'),
 coach:clip('b3-c-yz-coach',V.yz,1474,'一定要上教練課'),
 chinese:clip('b3-c-yz-chinese',V.yz,1648,'教練講中文真的有差'),
 threeDays:clip('b3-c-yz-three-days',V.yz,1688,'大概要三天的課才能自己滑'),
 threeLessons:clip('b3-c-yz-three-lessons',V.yz,1699,'一天上三堂課很硬'),
 pretty:clip('b3-c-yz-pretty',V.yz,1740,'這座雪場很漂亮'),
 january:clip('b3-c-yz-january',V.yz,1757,'是一月的時候'),
 // c5PeWjiSR8w — Aso, winter 2024
 heliTwo:clip('b3-c-aso-heli-two',V.aso,41,'阿蘇有兩個搭直升機的點'),
 heliZooFee:clip('b3-c-aso-zoo-fee',V.aso,51,'在動物園搭要多付入園費'),
 heliNoBook:clip('b3-c-aso-no-book',V.aso,67,'直升機不能預約，現場排'),
 heliTime:clip('b3-c-aso-heli-time',V.aso,74,'動物園 10 點開，直升機 11 點開始飛'),
 scared:clip('b3-c-aso-scared',V.aso,96,'弟弟怕高不敢坐'),
 bears:clip('b3-c-aso-bears',V.aso,136,'熊真的很多'),
 weight:clip('b3-c-aso-weight',V.aso,172,'搭乘要誠實填體重'),
 fewPeople:clip('b3-c-aso-few',V.aso,203,'直升機比想像中少人'),
 heliPrice:clip('b3-c-aso-heli-price',V.aso,219,'包機 5 萬日圓飛 15 分鐘，最多 3 人'),
 heliWait:clip('b3-c-aso-heli-wait',V.aso,228,'等直升機時孩子可以看動物'),
 sulfur:clip('b3-c-aso-sulfur',V.aso,351,'直升機上聞到硫磺味'),
 worth:clip('b3-c-aso-worth',V.aso,369,'好恐怖，但是很值得'),
 feed:clip('b3-c-aso-feed',V.aso,411,'奶奶自己去餵熊'),
 tall:clip('b3-c-aso-tall',V.aso,447,'熊站起來比孩子還高'),
 cafe:clip('b3-c-aso-cafe',V.aso,497,'草千里大家都在咖啡廳打卡'),
 horse:clip('b3-c-aso-horse',V.aso,529,'馬肉吃起來像雞肉'),
 cold:clip('b3-c-aso-cold',V.aso,576,'有太陽，只有 4 度'),
 drive:clip('b3-c-aso-drive',V.aso,643,'自駕很方便，帶孩子還是會累'),
 twitter:clip('b3-c-aso-twitter',V.aso,671,'看直升機的推特判斷幾點額滿'),
 busStop:clip('b3-c-aso-bus',V.aso,694,'沒自駕的話，從公車站走上來'),
 crater:clip('b3-c-aso-crater',V.aso,716,'離火山口最近的地方，旁邊是避難所'),
 craterCold:clip('b3-c-aso-crater-cold',V.aso,733,'火口很冷'),
 ice:clip('b3-c-aso-ice',V.aso,757,'想帶孩子看雪，只有一塊冰'),
 heliCost:clip('b3-c-aso-heli-cost',V.aso,836,'三個人分攤，費用還算合理'),
 allDay:clip('b3-c-aso-all-day',V.aso,857,'建議在阿蘇待一整天'),
 // _CbRp-Mhyuc — Kyushu Natural Animal Park, same trip
 safBus:clip('b3-c-saf-bus',V.saf,0,'遊園車可以餵動物'),
 safFirst:clip('b3-c-saf-first',V.saf,34,'10:10 的第一班錯過，排到 11:20'),
 safIndoor:clip('b3-c-saf-indoor',V.saf,47,'室內等候區很大，有販賣機'),
 safLoop:clip('b3-c-saf-loop',V.saf,64,'先自己開進去一圈要 40 分鐘'),
 safStay:clip('b3-c-saf-stay',V.saf,81,'不能下車'),
 safBear:clip('b3-c-saf-bear',V.saf,142,'熊從車旁邊走過去'),
 safGuard:clip('b3-c-saf-guard',V.saf,149,'斑馬紋的車是保護我們的工作人員'),
 safWorth:clip('b3-c-saf-worth',V.saf,199,'動物迷的孩子覺得很值得'),
 safBison:clip('b3-c-saf-bison',V.saf,233,'美洲野牛走在路中間'),
 safOvertake:clip('b3-c-saf-overtake',V.saf,268,'別一直跟在叢林巴士後面'),
 safTiger:clip('b3-c-saf-tiger',V.saf,285,'看到老虎，沒看到獵豹'),
 safIncluded:clip('b3-c-saf-included',V.saf,337,'買門票就可以自己開車進去'),
 safRain:clip('b3-c-saf-rain',V.saf,360,'外面下大雨又起濃霧'),
 safColdBus:clip('b3-c-saf-cold-bus',V.saf,409,'開放式的車很冷'),
 safList:clip('b3-c-saf-list',V.saf,424,'哪些能餵、哪些不能餵'),
 safLion:clip('b3-c-saf-lion',V.saf,445,'孩子知道手不能伸給獅子'),
 safCamel:clip('b3-c-saf-camel',V.saf,497,'孩子省著餵，最後留給駱駝'),
 safAgain:clip('b3-c-saf-again',V.saf,606,'一定要自駕，可以一直繞'),
 safSheet:clip('b3-c-saf-sheet',V.saf,618,'自駕會拿到注意單'),
 safNearby:clip('b3-c-saf-nearby',V.saf,636,'附近可以排別府、湯布院'),
 // s2WIdtLmKIE — Hakodate, summer 2026 (hosted)
 hkHost:clip('b3-c-hk-host',V.hk,19,'觀光單位帶我們來探索北海道南邊'),
 hkSummer:clip('b3-c-hk-summer',V.hk,55,'阿婆怕冬天，先帶她來北海道的夏天'),
 hkTemp:clip('b3-c-hk-temp',V.hk,64,'夏天大概 23 到 25 度'),
 hkDrive:clip('b3-c-hk-drive',V.hk,76,'我們自己來的話會自駕'),
 lp:clip('b3-c-hk-lp',V.hk,126,'只有函館吃得到的漢堡店'),
 lpOnly:clip('b3-c-hk-lp-only',V.hk,404,'只在這裡吃得到，不開分店'),
 lpTime:clip('b3-c-hk-lp-time',V.hk,417,'1 點人超多，2 點就沒人'),
 slopes:clip('b3-c-hk-slopes',V.hk,323,'這一帶有 19 條坂道'),
 conan:clip('b3-c-hk-conan',V.hk,469,'名偵探電影的場景'),
 breeze:clip('b3-c-hk-breeze',V.hk,566,'陽台的海風很舒服'),
 fire:clip('b3-c-hk-fire',V.hk,579,'大火之後改成防火建築'),
 threeMin:clip('b3-c-hk-three-min',V.hk,590,'給孩子三分鐘玩'),
 melon:clip('b3-c-hk-melon',V.hk,627,'店名叫世界第二好吃'),
 melonTaste:clip('b3-c-hk-melon-taste',V.hk,677,'哈密瓜的味道'),
 cruise:clip('b3-c-hk-cruise',V.hk,728,'港口有很多郵輪進來'),
 calm:clip('b3-c-hk-calm',V.hk,750,'不像老街那麼擠，很舒服'),
 church:clip('b3-c-hk-church',V.hk,811,'教堂裡面幾乎都不能拍'),
 ropeway:clip('b3-c-hk-ropeway',V.hk,853,'從公會堂一路走到纜車站一個半到兩小時'),
 noRopeway:clip('b3-c-hk-no-ropeway',V.hk,859,'這次沒搭纜車，留給下次'),
 hakotaro:clip('b3-c-hk-hakotaro',V.hk,956,'大人點套餐，孩子自己選'),
 kaiten:clip('b3-c-hk-kaiten',V.hk,972,'包廂也能點迴轉壽司'),
 tatami:clip('b3-c-hk-tatami',V.hk,983,'和室包廂適合帶小孩'),
 chestnut:clip('b3-c-hk-chestnut',V.hk,1107,'北海道的茶碗蒸放栗子'),
 tower:clip('b3-c-hk-tower',V.hk,1165,'孩子以為五稜郭塔是塔台'),
 breakfast:clip('b3-c-hk-breakfast',V.hk,1271,'飯店早餐的兒童用品很齊、鮭魚卵吃到飽'),
 parkHour:clip('b3-c-hk-park-hour',V.hk,1339,'在公園一個小時再上塔'),
 war:clip('b3-c-hk-war',V.hk,1407,'箱館戰爭的舞台'),
 walkLot:clip('b3-c-hk-walk',V.hk,1497,'走路量有點大，換上布鞋'),
 kamuy:clip('b3-c-hk-kamuy',V.hk,1607,'推薦先看《黃金神威》'),
 hkRain:clip('b3-c-hk-rain',V.hk,1728,'下雨了，改去五稜郭塔'),
 canoe8:clip('b3-c-hk-canoe8',V.hk,2071,'一艘獨木舟坐 8 個人'),
 waves:clip('b3-c-hk-waves',V.hk,2089,'有風浪，像遊樂園等級的挑戰'),
 magnet:clip('b3-c-hk-magnet',V.hk,2190,'這邊的沙含鐵'),
 restore:clip('b3-c-hk-restore',V.hk,2224,'離開前要恢復原狀'),
 canoeBreak:clip('b3-c-hk-canoe-break',V.hk,2273,'中途會上岸休息'),
 dig:clip('b3-c-hk-dig',V.hk,2295,'孩子挖沙一個小時都不結束'),
 kidsMeal:clip('b3-c-hk-kids-meal',V.hk,2398,'BBQ 有兒童餐'),
 bear:clip('b3-c-hk-bear',V.hk,2496,'夏天在北海道戶外可能有熊'),
 next2h:clip('b3-c-hk-next',V.hk,2699,'接下來兩小時車程'),
 // Km_YqW2xpMA — Lake Toya and Shiraoi, same trip (hosted)
 tyHost:clip('b3-c-ty-host',V.ty,0,'繼續跟著觀光單位探索北海道'),
 nachuFree:clip('b3-c-ty-nachu-free',V.ty,67,'入場免費，還有咖啡廳'),
 nachuSchool:clip('b3-c-ty-nachu-school',V.ty,77,'這裡原本是國中'),
 nachuNoLimit:clip('b3-c-ty-nachu-nolimit',V.ty,193,'付完錢就能開始做'),
 nachuAll:clip('b3-c-ty-nachu-all',V.ty,205,'孩子說每一個都要做'),
 nachuMix:clip('b3-c-ty-nachu-mix',V.ty,270,'從 10 種裡選 3 到 5 種'),
 nachuSlide:clip('b3-c-ty-nachu-slide',V.ty,345,'調香是大人在做，孩子跑去溜滑梯'),
 nachuWater:clip('b3-c-ty-nachu-water',V.ty,733,'泉水好冰'),
 nachuPony:clip('b3-c-ty-nachu-pony',V.ty,783,'迷你馬最大就這麼大'),
 lamb:clip('b3-c-ty-lamb',V.ty,879,'阿婆不相信羊肉沒有騷味'),
 usuEruption:clip('b3-c-ty-usu-eruption',V.ty,1042,'最近一次噴發是 2000 年'),
 usuBarrier:clip('b3-c-ty-usu-barrier',V.ty,1078,'沒有電梯，但有無障礙通道'),
 usuRight:clip('b3-c-ty-usu-right',V.ty,1122,'風景在右邊，看得到昭和新山'),
 usu6:clip('b3-c-ty-usu-6',V.ty,1160,'纜車才 6 分鐘'),
 usuOk:clip('b3-c-ty-usu-ok',V.ty,1182,'孩子說纜車還好，不可怕'),
 usuCloud:clip('b3-c-ty-usu-cloud',V.ty,1204,'山頂下雨，我們在雲裡'),
 bearFeed:clip('b3-c-ty-bear-feed',V.ty,1388,'還可以餵熊'),
 bearOld:clip('b3-c-ty-bear-old',V.ty,1489,'導遊說登別那間比較觀光，這間比較老字號'),
 fireworks:clip('b3-c-ty-fireworks',V.ty,1519,'晚上湖上有煙火'),
 tyRoom:clip('b3-c-ty-room',V.ty,1542,'四人房大得誇張'),
 tyPlay:clip('b3-c-ty-play',V.ty,1619,'飯店有小小孩遊戲區'),
 nkHike:clip('b3-c-ty-nk-hike',V.ty,1771,'中島健行單程一小時，共兩小時'),
 nkPath:clip('b3-c-ty-nk-path',V.ty,1790,'只能走規定的路線'),
 gulls:clip('b3-c-ty-gulls',V.ty,1859,'船上可以餵海鷗，小心被咬'),
 toilets:clip('b3-c-ty-toilets',V.ty,1873,'廁所只有港口、船上和島上各一處'),
 noTouch:clip('b3-c-ty-no-touch',V.ty,1892,'不要亂碰植物，連石頭都不能撿'),
 pumice:clip('b3-c-ty-pumice',V.ty,1984,'浮石丟在水上會浮起來'),
 shade:clip('b3-c-ty-shade',V.ty,2025,'沒曬到太陽很舒服'),
 cobra:clip('b3-c-ty-cobra',V.ty,2080,'有毒的植物 Cobra Lily'),
 slow:clip('b3-c-ty-slow',V.ty,2108,'孩子一路問問題，走得很慢'),
 windHole:clip('b3-c-ty-wind-hole',V.ty,2180,'風穴是天然冷氣'),
 easy:clip('b3-c-ty-easy',V.ty,2264,'只覺得在散步，不像在爬山'),
 snacks:clip('b3-c-ty-snacks',V.ty,2403,'帶孩子爬山要鼓勵和零食'),
 twoHours:clip('b3-c-ty-two-hours',V.ty,2525,'實際走了兩小時'),
 noGuide:clip('b3-c-ty-no-guide',V.ty,2558,'沒有導遊也能走，標示清楚'),
 babyCarrier:clip('b3-c-ty-carrier',V.ty,2597,'背著嬰兒也走得完'),
 grandma:clip('b3-c-ty-grandma',V.ty,2659,'店裡的員工都是奶奶，平均 83 歲'),
 ageSum:clip('b3-c-ty-age-sum',V.ty,2771,'年齡加總超過員工就打九折'),
 dance:clip('b3-c-ty-dance',V.ty,2974,'愛努歌舞表演不能拍攝'),
 museumPhoto:clip('b3-c-ty-museum-photo',V.ty,3228,'博物館不能錄影，可以拍照'),
 museumKids:clip('b3-c-ty-museum-kids',V.ty,3233,'博物館有很多孩子能互動的地方'),
 archery:clip('b3-c-ty-archery',V.ty,3393,'有射箭體驗'),
 jerky:clip('b3-c-ty-jerky',V.ty,3474,'熊肉乾很硬，味道很重'),
 recommend:clip('b3-c-ty-recommend',V.ty,3764,'出國不太會排爬山，但這趟很值得'),
 // bJb8KGwDito — Chitose and Sapporo, January 2026
 spUber:clip('b3-c-sp-uber',V.sp,41,'機場叫不到 Uber，櫃台幫忙預約計程車'),
 spTaxi:clip('b3-c-sp-taxi',V.sp,68,'計程車 12 分鐘到千歲的飯店'),
 spGear:clip('b3-c-sp-gear',V.sp,202,'到了才補買手套和雪靴'),
 spGearPrice:clip('b3-c-sp-gear-price',V.sp,304,'手套和雪靴 4,668 日圓'),
 nslTaxi:clip('b3-c-nsl-taxi',V.sp,340,'計程車 2,400 多日圓，其實有接駁車'),
 nslShuttle:clip('b3-c-nsl-shuttle',V.sp,364,'時間夠就坐接駁車'),
 nslNotSki:clip('b3-c-nsl-not-ski',V.sp,366,'不是滑雪場，是玩雪的地方'),
 nslStay:clip('b3-c-nsl-stay',V.sp,385,'住 JR 千歲站附近就能過去'),
 nslPrice:clip('b3-c-nsl-price',V.sp,405,'入場加甜甜圈滑道大人 800、國小以上 600'),
 nslFree:clip('b3-c-nsl-free',V.sp,422,'幼兒園的孩子免費'),
 nslAgain:clip('b3-c-nsl-again',V.sp,458,'孩子一直要玩'),
 nslCold:clip('b3-c-nsl-cold',V.sp,477,'零下四度，太陽下山變零下五度'),
 nslTour:clip('b3-c-nsl-tour',V.sp,485,'很多台灣旅行團'),
 nslPowder:clip('b3-c-nsl-powder',V.sp,539,'雪真的很鬆'),
 nslBaby:clip('b3-c-nsl-baby',V.sp,606,'小妹妹太小，不適合'),
 nslFrozen:clip('b3-c-nsl-frozen',V.sp,665,'手套襪子都濕透結冰'),
 nslLimit:clip('b3-c-nsl-limit',V.sp,695,'在外面大概一個半小時就到極限'),
 nslWet:clip('b3-c-nsl-wet',V.sp,716,'孩子在雪裡滾，全身都濕'),
 curry:clip('b3-c-sp-curry',V.sp,800,'北海道最有名的是湯咖哩'),
 curryHot:clip('b3-c-sp-curry-hot',V.sp,952,'辣度分到 20 級'),
 curryWarn:clip('b3-c-sp-curry-warn',V.sp,1015,'不敢吃辣千萬別點中辣'),
 berries:clip('b3-c-sp-berries',V.sp,1066,'買了五款草莓'),
 awayuki:clip('b3-c-sp-awayuki',V.sp,1112,'淡雪 2,380 日圓'),
 berryRank:clip('b3-c-sp-berry-rank',V.sp,1262,'關東產的那款第一名，淡雪第二名'),
 spMinus11:clip('b3-c-sp-minus11',V.sp,1305,'早上零下 11 度'),
 spSuit:clip('b3-c-sp-suit',V.sp,1338,'不玩雪的日子孩子也穿雪衣'),
 zooPrice:clip('b3-c-zoo-price',V.sp,1515,'大人 800 日圓'),
 zooFree:clip('b3-c-zoo-free',V.sp,1524,'國中以下都不用錢'),
 zooKids:clip('b3-c-zoo-kids',V.sp,1497,'兒童區普通，北極熊才值回票價'),
 zooWarm:clip('b3-c-zoo-warm',V.sp,1631,'大象館裡有暖氣'),
 zooFog:clip('b3-c-zoo-fog',V.sp,1650,'鏡頭起霧了'),
 zooWindow:clip('b3-c-zoo-window',V.sp,1655,'兒童觀賞窗更近、玻璃更乾淨'),
 zooIndoor:clip('b3-c-zoo-indoor',V.sp,1734,'體感零下七度，每一區都有室內館'),
 zooBear:clip('b3-c-zoo-bear',V.sp,1888,'先看到北極熊在雪裡玩'),
 zooTunnel:clip('b3-c-zoo-tunnel',V.sp,1926,'裡面有海底隧道'),
 zooShow:clip('b3-c-zoo-show',V.sp,1949,'北極熊餵食秀'),
 zooSmell:clip('b3-c-zoo-smell',V.sp,1956,'熱帶鳥館的味道很重'),
 gyutan:clip('b3-c-sp-gyutan',V.sp,2192,'牛舌一份約 1,000 日圓'),
 steps:clip('b3-c-sp-steps',V.sp,2340,'今天走了一萬一千多步'),
 nslSkip:clip('b3-c-nsl-skip',V.sp,2369,'去過滑雪場就不用再排這裡'),
 zooRecommend:clip('b3-c-zoo-recommend',V.sp,2376,'很推薦動物園，看到北極熊很興奮')
};
const o={
 aeroGuide:official('b3-o-aero-guide','https://www.aeromuseum.or.jp/guide/','航空科學博物館 利用案內'),
 aeroExp:official('b3-o-aero-exp','https://www.aeromuseum.or.jp/experience/','航空科學博物館 體驗項目'),
 aeroBus:official('b3-o-aero-bus','https://www.aeromuseum.or.jp/access/bypublic/','航空科學博物館 搭大眾運輸'),
 aeroInfo:official('b3-o-aero-info','https://www.aeromuseum.or.jp/information/','航空科學博物館 館內介紹'),
 nsAccess:official('b3-o-ns-access','https://www.naritasan.or.jp/access/','成田山新勝寺 交通'),
 nsPark:official('b3-o-ns-park','https://www.naritasan.or.jp/tour/other/','成田山公園與書道美術館'),
 kawatoyo:official('b3-o-kawatoyo','https://maruchiba.jp/spot/detail_12594.html','川豐本店（千葉縣觀光物產協會）'),
 sawara:official('b3-o-sawara','https://maruchiba.jp/feature/detail_365.html','佐原的町並み（千葉縣觀光物產協會）'),
 sawaraBoat:official('b3-o-sawara-boat','https://maruchiba.jp/spot/detail_12514.html','佐原小野川遊船（千葉縣觀光物產協會）'),
 aeon:official('b3-o-aeon','https://narita.aeonmall.jp/','AEON MALL 成田 營業時間'),
 aeonAccess:official('b3-o-aeon-access','https://narita.aeonmall.jp/access','AEON MALL 成田 交通'),
 ishAccess:official('b3-o-ish-access','https://ishiuchi.or.jp/winter/access/','石打丸山 交通'),
 ishTop:official('b3-o-ish-top','https://ishiuchi.or.jp/winter/','石打丸山 冬季營業'),
 ishSunrise:official('b3-o-ish-sunrise','https://ishiuchi.or.jp/winter/facilities/sunrise-express/','石打丸山 Sunrise Express'),
 ishVeranda:official('b3-o-ish-veranda','https://ishiuchi.or.jp/tips/snowterrace/','石打丸山 展望露台與圓頂帳篷'),
 iskiYz:official('b3-o-iski-yz','https://www.iski.com.tw/index.php?route=common/snowing_buy','iSKI 越後湯澤團體課'),
 cudSchedule:official('b3-o-cud-schedule','https://www.cuddly.co.jp/schedule.html','阿蘇 Cuddly Dominion 營業時間與入園費'),
 cudAccess:official('b3-o-cud-access','https://www.cuddly.co.jp/access.html','阿蘇 Cuddly Dominion 交通'),
 cudBear:official('b3-o-cud-bear','https://www.cuddly.co.jp/bearvalley.html','阿蘇 Cuddly Dominion 熊的區域'),
 kusasenri:official('b3-o-kusasenri','https://www.env.go.jp/nature/nationalparks/list/aso-kuju/spot/','阿蘇九重國立公園 景點（環境省）'),
 asoVolcano:official('b3-o-aso-volcano','https://www.aso-volcano.jp/','阿蘇火山防災會議協議會 火口規制情報'),
 safInfo:official('b3-o-saf-info','https://africansafari.co.jp/information/','九州自然動物公園 營業時間與費用'),
 safBus:official('b3-o-saf-bus','https://africansafari.co.jp/jungle-bus/','九州自然動物公園 叢林巴士'),
 safCar:official('b3-o-saf-car','https://africansafari.co.jp/mycar/','九州自然動物公園 自駕'),
 safAccess:official('b3-o-saf-access','https://africansafari.co.jp/access/','九州自然動物公園 交通'),
 lp:official('b3-o-lp','https://luckypierrot.jp/shop/','Lucky Pierrot 店舖介紹'),
 kokaido:official('b3-o-kokaido','https://hakodate-kokaido.jp/','舊函館區公會堂'),
 kokaidoWinter:official('b3-o-kokaido-winter','https://hakodate-kokaido.jp/2026/10/31/winterseasonopeninghoursknotice1101to0331/','舊函館區公會堂 11–3 月開放時間'),
 slopes:official('b3-o-slopes','https://www.hakobura.jp/features/47','函館的 19 條坂道（函館市公式觀光情報）'),
 gorPrice:official('b3-o-gor-price','https://www.goryokaku-tower.co.jp/price/','五稜郭塔 費用與營業時間'),
 gorTop:official('b3-o-gor-top','https://www.goryokaku-tower.co.jp/','五稜郭塔 設施'),
 gorAccess:official('b3-o-gor-access','https://www.goryokaku-tower.co.jp/access/','五稜郭塔 交通'),
 bugInfo:official('b3-o-bug-info','https://hakodate-bugyosho.jp/information/','箱館奉行所 入館資訊'),
 bugAccess:official('b3-o-bug-access','https://hakodate-bugyosho.jp/access/','箱館奉行所 交通'),
 nachu:official('b3-o-nachu','https://nachunomori.jp/','Nachu no Mori 營業資訊'),
 nachuAccess:official('b3-o-nachu-access','https://nachunomori.jp/access/','Nachu no Mori 交通'),
 nachuPerfume:official('b3-o-nachu-perfume','https://nachunomori.jp/activity/202311_perfumedesign','Nachu no Mori 調香體驗'),
 usuzan:official('b3-o-usuzan','https://usuzan.hokkaido.jp/ja/','有珠山纜車 票價與時間'),
 envToya:official('b3-o-env-toya','https://www.env.go.jp/nature/nationalparks/list/shikotsu-toya/spot/','洞爺湖一帶的國立公園景點（環境省）'),
 kumaInfo:official('b3-o-kuma-info','https://kumakuma.co.jp/information/','昭和新山熊牧場 入場料與營業時間'),
 kumaTop:official('b3-o-kuma-top','https://kumakuma.co.jp/','昭和新山熊牧場 營業時間'),
 kisenPrice:official('b3-o-kisen-price','https://www.toyakokisen.com/price/','洞爺湖汽船 運航時間與費用'),
 kisenAccess:official('b3-o-kisen-access','https://www.toyakokisen.com/access/','洞爺湖汽船 交通'),
 upoHours:official('b3-o-upo-hours','https://ainu-upopoy.go.jp/guide/hours/','Upopoy 開園時間'),
 upoFee:official('b3-o-upo-fee','https://ainu-upopoy.go.jp/guide/admission/','Upopoy 門票'),
 upoAccess:official('b3-o-upo-access','https://ainu-upopoy.go.jp/access/','Upopoy 交通'),
 upoBow:official('b3-o-upo-bow','https://ainu-upopoy.go.jp/facility/park/?f_id=park05','Upopoy 射箭體驗館'),
 nslPrice:official('b3-o-nsl-price','https://northsnowland.com/price/','THE NORTH SNOW LAND 費用'),
 nslTop:official('b3-o-nsl-top','https://northsnowland.com/','THE NORTH SNOW LAND 營業時間'),
 nslAccess:official('b3-o-nsl-access','https://northsnowland.com/access/','THE NORTH SNOW LAND 交通'),
 nslAct:official('b3-o-nsl-act','https://northsnowland.com/activity/','THE NORTH SNOW LAND 活動'),
 zooHours:official('b3-o-zoo-hours','https://www.city.sapporo.jp/zoo/s077/166519.html','札幌市圓山動物園 開園時間與休園日'),
 zooFee:official('b3-o-zoo-fee','https://www.city.sapporo.jp/zoo/s077/76124.html','札幌市圓山動物園 入園料'),
 zooAccess:official('b3-o-zoo-access','https://www.city.sapporo.jp/zoo/s077/25827.html','札幌市圓山動物園 交通'),
 zooPolar:official('b3-o-zoo-polar','https://www.city.sapporo.jp/zoo/b_f/b_18/hottukyoku.html','札幌市圓山動物園 北極熊館'),
 geoNarita:official('b3-o-geo-narita','https://www.city.narita.chiba.jp/','成田市 官方網站'),
 geoYuzawa:official('b3-o-geo-yuzawa','https://www.town.yuzawa.lg.jp/','湯澤町 官方網站'),
 geoAso:official('b3-o-geo-aso','https://www.city.aso.kumamoto.jp/','阿蘇市 官方網站'),
 geoHakodate:official('b3-o-geo-hakodate','https://www.city.hakodate.hokkaido.jp/','函館市 官方網站'),
 geoShiraoi:official('b3-o-geo-shiraoi','https://www.town.shiraoi.hokkaido.jp/','白老町 官方網站')
};
const kindOf=ids=>ids.every(id=>sources.get(id).kind==='official')?'source_based':ids.some(id=>sources.get(id).kind==='official')?'source_based_and_experience':'experience';
const fact=(label,value,sourceIds)=>({label,value,sourceIds,kind:kindOf(sourceIds),checkedOn});
const labelsNew=['是什麼','怎麼玩','交通','建議停留','營業／場次','雨天與天候'];
// The Sapporo guide names the same six facts its own way; its new places follow the page.
const labelsSapporo=['是什麼','玩什麼','怎麼去','留多久','何時能去','雨天或特殊條件'];
const factsWith=labels=>([what,play,arrival,duration,availability,conditions])=>({
 what:fact(labels[0],...what),play:fact(labels[1],...play),arrival:fact(labels[2],...arrival),
 duration:fact(labels[3],...duration),availability:fact(labels[4],...availability),conditions:fact(labels[5],...conditions)});
const facts=factsWith(labelsNew),factsSapporo=factsWith(labelsSapporo);

// Frames → assets (lineage: the delivered 1920px frame and its crop box).
const frames=manifest.frames;
const assets=frames.map(f=>{
 const sid=add({id:'b3-frame-'+f.assetId.replace(/^jp-b3-/,''),kind:'youtube',url:`${yt(f.video)}&t=${Math.floor(f.seconds)}s`,label:f.caption,rights:'鷹式一家自有影片畫格。'});
 const variants=publishedVariants(f.assetId),master=variants.at(-1);
 const box=f.crop||{x:0,y:0,width:f.sourceWidth,height:f.sourceHeight};
 return {assetId:f.assetId,width:master.width,height:master.height,alt:f.alt,caption:f.caption,focalPoint:[50,50],sourceIds:[sid],variants,
  lineage:{sourceSha256:f.sourceSha256,sourceWidth:f.sourceWidth,sourceHeight:f.sourceHeight,kind:'video-frame',activePicture:box,pts:Math.round(f.seconds*90000),timebase:'1/90000'}};
});
const pics=key=>frames.filter(f=>f.place===key).map(f=>f.assetId).slice(0,3);
const story=(paragraphs,sourceIds)=>({title:'我們這次怎麼玩',text:paragraphs.join(''),paragraphs,sourceIds});
const place=p=>({...p,images:pics(p.id),sourceIds:[...new Set([...Object.values(p.facts).flatMap(f=>f.sourceIds),...p.story.sourceIds])]});
const withImages=(module,key)=>pics(key).length?{...module,images:pics(key)}:module;
const discYz='本文的 iSKI 滑雪課與雪物嚴選雪具租借為合作體驗。';
const discHost='本篇的行程、交通與導覽為觀光單位邀請的體驗。';

// ---------- Narita and Sawara ----------
const naritaPlaces=[
 place({id:'sawara-ono-river',stableId:'jp-sawara-ono-river',title:'佐原：小野川邊的老屋與醬油老店',locality:'千葉縣香取市',
  paragraphs:['佐原在成田北邊，從成田搭 JR 成田線就到。小野川兩岸是土藏造的老商家，千葉縣的觀光網站寫，這裡是關東第一個被選為重要傳統建造物群保存地區的地方。',
   '2025 年 11 月我們趁爸爸飛成田的空檔，下午搭火車過來。走在河邊看老屋、看鴨子和天鵝，再到 1800 年創業的正上醬油店買醬油回台灣。'],
  facts:facts([
   ['小野川沿岸的老街，兩岸是土藏造的商家與町屋。',[o.sawara]],
   ['沿河散步、看水鳥，在老店買醬油；最有名的是坐小船遊小野川，約 30 分鐘，船頭會用日文導覽。',[c.sawaraDucks,c.shoyu1800,o.sawaraBoat]],
   ['都內搭 JR 總武本線、成田線快速，在千葉或成田換車到佐原站，約 100 分鐘；佐原站走到遊船乘船處約 15 分鐘。我們從成田搭 13:40 的 JR 往北，出站走 10 分鐘到老街。',[o.sawara,o.sawaraBoat,c.sawaraTrain,c.sawaraWalk]],
   ['我們下午才到，很多店已經準備關門。建議早上來，留半天。',[c.sawaraEarly]],
   ['遊船 10:00–16:30，收班時間依季節調整，不定休；大人 1,300、小學生 700 日圓。',[o.sawaraBoat]],
   ['大多在戶外。千葉縣的觀光網站寫，冬天船上會放暖桌。',[o.sawaraBoat]]]),
  story:story(['為了趕在遊船收班前到，我們一接到爸爸就衝去搭 13:40 的火車。網路上的評價說遊船全程講日文，不會日文的人聽不太懂；我們沿著河邊走，覺得這裡真的很美，孩子一路追著鴨子和天鵝。',
   '午餐在河邊的和式餐廳吃鰻魚飯和天婦羅，天婦羅很清爽，不油膩。吃完才發現很多店兩點左右就關，景點四點前也收了，我們應該先去買東西。最後趕到正上醬油店，介紹牌寫 1800 年創業，店員推薦粉醬油，回家撒在菜上吃；孩子只想吃草莓大福裡的草莓。'],[c.sawaraTrain,c.sawaraJp,c.sawaraPretty,c.sawaraDucks,c.sawaraTempura,c.sawaraEarly,c.shoyu1800,c.shoyuPowder,c.sawaraDaifuku]),
  links:[{label:'佐原小野川遊船（千葉縣觀光物產協會）',url:'https://maruchiba.jp/spot/detail_12514.html'}]}),
 place({id:'aeromuseum',stableId:'jp-narita-aeromuseum',title:'航空科學博物館：看 747、玩模擬機、看成田機場起降',locality:'千葉縣芝山町（成田機場旁）',
  paragraphs:['航空科學博物館就在成田機場旁邊，館內有 747 的駕駛艙、機身剖面、各種模擬機，展望台看出去就是跑道，飛機一架架起降。',
   '爸爸是機長，這一站是他帶孩子逛。體驗項目都要付費、先到先得，想玩模擬機一進館就先去登記。'],
  facts:facts([
   ['成田機場旁的航空博物館，有實機、大型模型、模擬機和展望台。',[o.aeroInfo]],
   ['看 747 駕駛艙和機身剖面，坐舊座椅、玩飛行模擬遊戲，再上展望台看起降。付費體驗有 DC-8 飛行體驗、747 大型模型操縱、747 機首導覽和 B737-MAX、B777 模擬機。',[c.dc10,c.papi,c.deck,o.aeroExp,o.aeroInfo]],
   ['成田機場第 1 航廈 30 號站牌搭 JR 巴士約 20 分鐘、240 日圓；第 2 航廈 4 號站牌約 22 分鐘；JR 成田站東口搭 JR 巴士約 35–45 分鐘、570 日圓。有免費停車場。我們等公車等到遲到，也考慮過搭計程車。',[o.aeroBus,o.aeroGuide,c.bus]],
   ['我們從下午待到黃昏，看完展望台才離開，抓半天。',[c.simBook,c.deck]],
   ['10:00–17:00（入館到 16:30），週一休（遇假日改隔天），12/29–31 休，8 月每天開。大人 900、國高中 400、4 歲以上兒童 300 日圓。DC-8 飛行體驗要拿整理券，駕駛座 700 日圓（2 席）、約 30 分鐘；B737-MAX 小學 4 年級以上 1,000 日圓，B777 小學生以上 500 日圓。',[o.aeroGuide,o.aeroExp]],
   ['展示和模擬機在室內，下雨也能來。館內有授乳室、兒童廁所，可以借嬰兒車。',[o.aeroGuide,o.aeroInfo]]]),
  story:story(['2025 年 11 月這天，我們在網路上先買好票，大人 900 日圓。一進門就看到 DC-10 的開門訓練機，爸爸說這是空服員練習開艙門逃生用的。',
   '飛行體驗要先登記，我們到的時候只剩下午的班，想玩的人要早點來。孩子在模擬遊戲前坐好，爸爸教他們看進場燈：兩紅兩白代表高度剛好，四紅太低、四白太高。最後上展望台看飛機起飛，旁邊還有講成田機場抗爭歷史的紀念館。'],[c.aeroTicket,c.dc10,c.simBook,c.simEarly,c.papi,c.deck,c.history]),
  links:[{label:'航空科學博物館 利用案內',url:'https://www.aeromuseum.or.jp/guide/'},{label:'航空科學博物館 體驗項目',url:'https://www.aeromuseum.or.jp/experience/'},{label:'搭大眾運輸前往',url:'https://www.aeromuseum.or.jp/access/bypublic/'}]}),
 place({id:'naritasan',stableId:'jp-narita-naritasan',title:'成田山新勝寺與成田山公園：池邊餵魚、看紅葉',locality:'千葉縣成田市',
  paragraphs:['成田山新勝寺離成田站走 10 分鐘，大本堂後面是一大片成田山公園，有三座池、瀑布和西洋庭園。',
   '我們兩次都來了：2024 年夏天拖著行李逛寺裡、買護身符；2025 年 11 月趕在日落前到公園，孩子在池邊餵魚。'],
  facts:facts([
   ['成田的大寺院，後面的成田山公園約 16 萬 5,000 平方公尺，有三座池、雄飛瀑布和西洋庭園。',[o.nsPark]],
   ['參拜、在護身符的櫃台挑護身符，再走進公園看池和瀑布、在茶屋買魚飼料餵魚。梅、櫻、藤、紅葉四季都可以看。',[c.omamori,c.fishFood,o.nsPark]],
   ['京成成田站或 JR 成田站走 10 分鐘。JR 從東京站搭總武本線快速約 75 分鐘，從機場的第 2 航廈站約 8 分鐘。寺方停車場走 3 分鐘。',[o.nsAccess]],
   ['寺裡加公園走一圈抓 1.5–2 小時。我們 2024 年快下雨，又拖著行李，沒走到瀑布。',[c.rainSoon,c.park11]],
   ['公園裡的成田山書道美術館 9:00–16:00（入館到 15:30），週一休，一般 800 日圓，高中以下免費。',[o.nsPark]],
   ['大多在戶外。11 月是紅葉的季節，太陽下山後就看不清楚了。',[c.park11,c.leavesPast]]]),
  story:story(['2024 年夏天我們從表參道一路走到山門。比起淺草雷門，這裡人少很多，很快就能拍到照片。護身符的櫃台有幸福、戀愛，也有航空相關的護身符，機長爸爸當然要看一下。',
   '2025 年 11 月再來是為了公園的紅葉。太陽再 25 分鐘就下山，我們用跑的進公園，最美的時候其實已經過了。孩子在名取亭用英文說 fish food，自己買到魚飼料，在池邊一顆一顆丟給魚吃。'],[c.route,c.photo,c.omamori,c.sunset,c.leavesPast,c.fishFood]),
  links:[{label:'成田山新勝寺 交通',url:'https://www.naritasan.or.jp/access/'},{label:'成田山公園',url:'https://www.naritasan.or.jp/tour/other/'}]}),
 place({id:'naritasan-omotesando',stableId:'jp-narita-omotesando',title:'成田山表參道：找十二生肖、吃川豐鰻魚飯',locality:'千葉縣成田市',
  paragraphs:['成田山表參道是從成田站走到新勝寺的參道，兩旁是老店、土產店和鰻魚飯店，路邊藏著十二生肖的石雕。',
   '2024 年夏天孩子一路找生肖，我們在川豐抽號碼排鰻魚飯；2025 年 11 月是傍晚來，表參道已經亮燈。'],
  facts:facts([
   ['從成田站到成田山新勝寺的參道，鰻魚飯店很多。',[o.nsAccess,o.kawatoyo]],
   ['邊走邊找十二生肖石雕，吃鰻魚飯、逛土產店，走到底就是新勝寺。',[c.zodiac,c.number,c.route]],
   ['京成成田站、JR 成田站出站就能走上參道，走到新勝寺約 10 分鐘；川豐本店離車站走約 12 分鐘。',[o.nsAccess,o.kawatoyo]],
   ['吃鰻魚飯加逛街抓 2 小時，川豐要抽號碼排隊。',[c.number]],
   ['川豐本店 10:00–17:00，無休（千葉縣觀光物產協會的資料）。',[o.kawatoyo]],
   ['參道在戶外，夏天很熱。我們那天等位子時躲進沒冷氣的遊戲攤，熱到後悔。',[c.hot]]]),
  story:story(['2024 年夏天，孩子沿路認石雕：我看到 Pig、我看到 Dragon。川豐現在要抽號碼，以前來還不用排，我們先帶孩子去旁邊玩遊戲攤等。',
   '鰻魚飯很貴，那天只收現金；菜單有簡體中文，店裡只賣鰻魚飯。老闆說他們的鰻魚是從台灣來的，我們聽了都笑了。怕魚腥味的人可能吃不習慣。','2025 年 11 月是晚上來，表參道亮了燈，我們找八年前來過的老餐廳，現在改成平板點餐，中文版比較好用。'],[c.zodiac,c.number,c.hot,c.pricey,c.cash,c.taiwanEel,c.fishy,c.night,c.ipad]),
  links:[{label:'川豐本店（千葉縣觀光物產協會）',url:'https://maruchiba.jp/spot/detail_12594.html'}]}),
 place({id:'aeon-mall-narita',stableId:'jp-narita-aeon-mall',title:'AEON MALL 成田：回國前補貨與兒童遊戲區',locality:'千葉縣成田市',
  paragraphs:['AEON MALL 成田在成田市區，附近還有 UNIQLO、唐吉訶德、西松屋，是我們回國前的補貨站。',
   '商場裡有付費的兒童遊戲區，對面就是 3COINS，孩子在裡面玩，媽媽可以在附近逛。'],
  facts:facts([
   ['成田市的大型購物中心，有超市、3COINS 和兒童遊戲區。',[o.aeon,c.threeCoins]],
   ['買衣服、生活用品和伴手禮，讓孩子玩付費遊戲區，晚上買超市熟食回飯店吃。',[c.zoo60,c.deli,c.omiyage]],
   ['京成成田站 6 號巴士站有直達巴士，約 10 分鐘、大人 220 日圓；成田機場第 2 航廈 13 號站牌也有巴士（不停第 1 航廈）。開車入庫 3 小時內免費。我們從 UNIQLO 下雨搭計程車過來，1 分半約 500 日圓。',[o.aeonAccess,c.taxiRain]],
   ['我們每次都逛半天，帶行李箱去裝。',[c.suitcase]],
   ['專門店 10:00–21:00，超市、餐廳時間另計。',[o.aeon]],
   ['全在室內，下雨天可以排這裡。',[c.taxiRain]]]),
  story:story(['2025 年 11 月我們在 UNIQLO 買了一件 12,900 日圓的羽絨外套，結帳一共 28,741 日圓；對面的唐吉訶德買玩具，再到西松屋替妹妹買衣服。2024 年夏天也在 UNIQLO 買內衣，990 日圓，台灣要賣 399 台幣，還能退稅。',
   '商場裡有一個托兒式的遊戲區，可以讓孩子自己進去、爸媽去逛街，但工作人員說孩子一定要會講日文，因為發生災害時要用日文引導孩子避難。我們改去另一個付費遊戲區，讓兩兄弟玩 60 分鐘，對面就是 3COINS，他們一叫我就能出來。'],[c.uniqlo,c.uniqloTotal,c.street,c.sister,c.underwear,c.kidsJp,c.kidsWhy,c.zoo60,c.threeCoins]),
  links:[{label:'AEON MALL 成田 交通',url:'https://narita.aeonmall.jp/access'}]})
];

// ---------- Echigo-Yuzawa ----------
const yuzawaPlaces=[
 place({id:'ishiuchi-maruyama',stableId:'jp-echigo-ishiuchi-maruyama',title:'石打丸山與 iSKI：孩子學雙板、爸爸學單板',locality:'新潟縣南魚沼市',
  paragraphs:['石打丸山在越後湯澤北邊，看得到整片魚沼平野。2025 年 1 月我們在這裡上了兩天 iSKI 的中文滑雪課：兩個孩子上教練課學雙板，爸爸學單板，媽媽也跟著上團體課。',
   '主纜車 Sunrise Express 一條線上有 10 人座車廂和有頂罩的 6 人座吊椅，吊椅還有座椅加熱。我們坐上去才發現，連纜車都是熱的。'],
  facts:facts([
   ['南魚沼市的大型雪場，主纜車 Sunrise Express 是 10 人座車廂加 6 人座加熱吊椅的混合纜車。',[o.ishSunrise]],
   ['上滑雪課、坐纜車上中段的展望點看魚沼平野；不滑雪的人也能坐車廂上山。我們的孩子學雙板，比較穩。',[o.ishSunrise,c.twinTip]],
   ['東京站到越後湯沢站上越新幹線最短約 80 分鐘，越後湯沢站東口有免費接駁巴士，或搭計程車約 10 分鐘。我們是雪具店的專車到飯店接送。',[o.ishAccess,c.rentalCar]],
   ['一整天。iSKI 的團體課時段是 09:00–11:00、11:30–13:30、14:30–16:30，我們一天上兩堂，中間吃午餐。',[o.iskiYz,c.lessonHours]],
   ['官網寫 2026–27 冬季預定 12 月 18 日開始營業；iSKI 在越後湯澤的團體課有湯澤中里和石打丸山兩座雪場。冬季平日停車免費。',[o.ishTop,o.iskiYz,o.ishAccess]],
   ['山上和山下天氣常常不一樣。我們第二天在山下遇到大雪，上了山反而在下雨；雪衣裡別穿毛衣，會熱。',[c.rainTop,c.sweater]]]),
  story:story(['這趟是為了孩子的生日來學滑雪。光是幫孩子穿雪具和護具就很累。第一天天氣超好，孩子練了一下就累了，弟弟還累到崩潰，辛苦教練了；孩子說下次不要來了。',
   '教練講中文真的有差，教練說大概要三天的課才能自己滑，我們覺得一天三堂太硬，可以拆成幾天。媽媽學雙板學到膝蓋痛。我們的結論是一定要上教練課，不然都在亂學。'+discYz],[c.gearTired,c.sunny,c.meltdown,c.chinese,c.threeDays,c.threeLessons,c.knee,c.coach,c.pretty]),
  links:[{label:'石打丸山 交通',url:'https://ishiuchi.or.jp/winter/access/'},{label:'Sunrise Express',url:'https://ishiuchi.or.jp/winter/facilities/sunrise-express/'},{label:'iSKI 越後湯澤團體課',url:'https://www.iski.com.tw/index.php?route=common/snowing_buy'}]}),
 place({id:'veranda-dome-tent',stableId:'jp-echigo-ishiuchi-dome-tent',title:'石打丸山的圓頂帳篷：坐纜車上山野餐',locality:'新潟縣南魚沼市（石打丸山中段）',
  paragraphs:['坐 Sunrise Express 約 7 分鐘到中段，那裡有展望露台、咖啡館和一排透明的圓頂帳篷，石打丸山把這一區叫 The Veranda。',
   '帳篷有暖氣和桌椅，要先預約。我們點了野餐籃，帶進帳篷裡邊吃邊看雪景，上完課在這裡休息剛剛好。'],
  facts:facts([
   ['石打丸山中段的展望區，有露台、咖啡館、圓頂帳篷和不穿雪板也能玩的雪上活動。',[o.ishVeranda]],
   ['在有暖氣的圓頂帳篷裡吃東西、休息，看魚沼平野和越後三山；孩子可以在旁邊的活動區玩雪橇。',[o.ishVeranda,c.tent]],
   ['從山下坐 Sunrise Express 的車廂約 7 分鐘。',[o.ishVeranda]],
   ['我們上午的課結束後進帳篷吃午餐，帳篷有使用時間限制。',[c.tentWarm]],
   ['帳篷要預約，在咖啡館 1 樓報到，官網建議體驗時間前 30 分鐘到；咖啡館賣可以帶進帳篷吃的外帶餐點。',[o.ishVeranda]],
   ['帳篷有暖氣，下雪天也能坐。官網寫積雪狀況不同時，部分區域可能不能用。',[o.ishVeranda]]]),
  story:story(['上完一堂課，我們在中段的帳篷吃午餐。打開野餐籃，孩子穿著雪衣就坐進去了。',
   '帳篷裡很暖，外面是雪道和吊椅，看出去整片都是白的。爸爸說，不滑雪的人上來看看風景也很值得。'+discYz],[c.tent,c.tentWarm,c.sightsee]),
  links:[{label:'石打丸山 展望露台與圓頂帳篷',url:'https://ishiuchi.or.jp/tips/snowterrace/'}]})
];

// ---------- Kumamoto and Aso ----------
const asoPlaces=[
 place({id:'aso-cuddly-dominion',stableId:'jp-aso-cuddly-dominion',title:'阿蘇 Cuddly Dominion：看熊、餵熊，在園裡搭直升機',locality:'熊本縣阿蘇市',
  paragraphs:['阿蘇 Cuddly Dominion 是阿蘇的動物園，最有名的是熊，園方寫有 3 種、約 130 頭熊。2024 年冬天我們來，是為了在園裡搭直升機看阿蘇火山。',
   '那時阿蘇有兩個搭直升機的點，一個在山上、一個在這座動物園裡。在動物園搭要多付門票，但等候時孩子可以去看熊、餵熊，不會無聊。'],
  facts:facts([
   ['阿蘇市的動物園，有熊、小動物和動物表演。',[o.cudBear,o.cudSchedule]],
   ['看熊、買點心餵熊，看動物表演。我們 2024 年在園裡搭了直升機。',[o.cudBear,c.feed,c.heliPrice]],
   ['JR 豐肥本線阿蘇站約 1.5 公里，計程車約 3 分鐘；熊本 IC 走國道 57 號約 36 公里；熊本往大分、別府的都市間巴士在動物園前停；阿蘇熊本機場搭計程車約 40 分鐘。我們是自駕。',[o.cudAccess,c.drive]],
   ['我們早上 10 點開園就進去，看熊、搭直升機、餵熊，中午前後離開。',[c.heliTime,c.fewPeople]],
   ['冬時間 10:00–16:30（2026/10/13–2027/3/19），夏時間 9:30–17:00；12–2 月的週三休園（寒假、假日除外）。平日大人 2,600、小人 1,400 日圓，週末假日大人 2,900 日圓。',[o.cudSchedule]],
   ['熊的區域有屋頂，下雨也能看。冬天的阿蘇很冷，要穿厚外套。',[o.cudBear,c.cold]]]),
  story:story(['這趟是在恩的生日之旅。早上我們打電話問直升機能不能預約，對方說不能，直接來現場排。10 點開園後先去看熊，熊多到孩子看到就一直叫。10 點 35 分去買票，結果人比想像少，我們包了一台，5 萬日圓飛 15 分鐘，一次最多坐 3 個人，登記時體重要誠實填，不然直升機會不平衡。',
   '弟弟在熙怕高，說什麼都不坐，哭著留在地上。爸爸、媽媽和在恩上了直升機，在空中一直聞到硫磺味；媽媽的心得是：好恐怖，但是很值得。下來之後奶奶自己去餵熊，熊站起來比孩子還高。'],[c.heliNoBook,c.heliTime,c.bears,c.fewPeople,c.heliPrice,c.weight,c.scared,c.sulfur,c.worth,c.feed,c.tall,c.heliCost]),
  links:[{label:'阿蘇 Cuddly Dominion 營業時間與入園費',url:'https://www.cuddly.co.jp/schedule.html'},{label:'Cuddly Dominion 交通',url:'https://www.cuddly.co.jp/access.html'}]}),
 place({id:'kusasenri',stableId:'jp-aso-kusasenri',title:'草千里：4 度的太陽和馬肉串',locality:'熊本縣阿蘇市',
  paragraphs:['草千里是阿蘇山上的一片大草原，環境省的介紹寫，這裡是直徑約 1 公里的火口裡又生出新火口的雙重火口地形，有兩座池，可以看到冒煙的中岳。',
   '我們從動物園開上來，草原上有牛在吃草。太陽很大，氣溫卻只有 4 度。'],
  facts:facts([
   ['阿蘇山上的草原，雙重火口地形，有兩座池，可望見中岳。',[o.kusasenri]],
   ['看草原和牛、在路邊攤吃串燒，大人可以在咖啡廳坐一下；體力好的可以從停車場走上附近的山。',[c.cafe,c.horse,o.kusasenri]],
   ['我們從 Cuddly Dominion 自駕上山。從草千里的停車場就能走到草原邊。',[c.drive,o.kusasenri]],
   ['看風景、吃點東西，抓 1 小時。',[c.cafe,c.cold]],
   ['草原隨時看得到；往中岳火口的阿蘇山公園道路，12/1–3/19 是 9:00–17:00（16:30 關門）。',[o.asoVolcano]],
   ['全在戶外，風大。我們冬天去，有太陽也只有 4 度。',[c.cold]]]),
  story:story(['這裡讓我們想到陽明山的擎天崗，但看久了覺得完全不一樣。草千里有一間咖啡廳，每個人都在那邊打卡喝咖啡。',
   '孩子試吃馬肉串，沒有馬騷味，吃起來偏像雞肉。太陽很大，卻只有 4 度，但風景真的美得不得了。'],[c.cafe,c.horse,c.cold]),
  links:[]}),
 place({id:'aso-nakadake',stableId:'jp-aso-nakadake',title:'阿蘇中岳火口：離火山口最近的地方',locality:'熊本縣阿蘇市',
  paragraphs:['從草千里再往上，就到中岳火口旁邊。火口一直冒白煙，步道旁蓋了一座座混凝土避難所，萬一噴發就躲進去。',
   '能不能走到火口邊，要看當天的噴火警戒等級和火山氣體，出發前先看阿蘇火山防災會議協議會的規制情報。'],
  facts:facts([
   ['阿蘇中岳的火口，是看得到冒煙火口的活火山。',[o.asoVolcano,c.crater]],
   ['走到火口旁的展望區看冒煙的火口，看路邊的避難所。',[c.crater]],
   ['走阿蘇山公園道路開上去。沒有開車的人，可以搭公車到站再走上來。',[o.asoVolcano,c.busStop]],
   ['看火口抓 30 分鐘到 1 小時；我們建議阿蘇整天留給動物園、草千里和火口。',[c.allDay]],
   ['阿蘇山公園道路：3/20–10/31 8:30–18:00（17:30 關門）、11 月 8:30–17:30、12/1–3/19 9:00–17:00（16:30 關門），夜間全面禁止進入；時間會依火山氣體和天候變更，火口見學依噴火警戒等級規制。',[o.asoVolcano]],
   ['山上比草千里更冷，風很大。我們冬天去，手機冰到不行，地上只有一小塊冰。',[c.craterCold,c.ice]]]),
  story:story(['到了火口邊，旁邊的混凝土建築是避難所，孩子問這是什麼，我們說萬一火山突然爆發，就要躲進去。',
   '原本說要帶在恩來看雪，結果只有一塊冰，他還是用腳一直踩。這裡應該不止 4 度了，冷到手機都冰的。'],[c.crater,c.ice,c.craterCold]),
  links:[{label:'阿蘇火山防災會議協議會 火口規制情報',url:'https://www.aso-volcano.jp/'}]}),
 place({id:'kyushu-african-safari',stableId:'jp-oita-african-safari',title:'九州自然動物公園：自駕看獅子，再坐叢林巴士餵動物',locality:'大分縣宇佐市（安心院）',
  paragraphs:['九州自然動物公園在大分縣宇佐市，靠近別府和湯布院。園裡可以自己開車進動物區，也可以坐叢林巴士，邊走邊餵獅子、熊和駱駝。',
   '我們本來只打算坐巴士，到了才知道門票就含自駕，而且可以繞好幾圈。那天下大雨又起霧，獅子、美洲野牛就從霧裡走出來。'],
  facts:facts([
   ['大分縣的野生動物園，自駕或坐叢林巴士逛動物區。',[o.safInfo,o.safCar]],
   ['自己開車繞園區看動物，再坐叢林巴士用夾子餵動物；巴士約 50 分鐘。',[o.safCar,o.safBus,c.safCamel]],
   ['大分縣宇佐市安心院町；有 ETC 走別府灣 Smart IC 約 7 分鐘，沒有就走湯布院 IC 或別府 IC。我們從阿蘇自駕過來。',[o.safAccess,c.safNearby]],
   ['自駕一圈約 30–40 分鐘，加上巴士和午餐，抓半天。',[o.safCar,o.safBus]],
   ['3/1–10/31 9:15–16:30（動物區入園到 16:00），11/1–2 月底 9:15–16:00（入園到 15:30）。大人（高中以上）2,600、兒童（4 歲到國中）1,500 日圓；叢林巴士 4 歲以上 1,500 日圓，大多當天先到先得，部分午後班可以網路預約。園內沒有 ATM。',[o.safInfo,o.safBus]],
   ['自駕時不能下車，車窗全關、鎖門，沒有車頂或軟頂的車不能開進去。官網提醒冬天山區很冷、風大，坐巴士要帶手套和厚外套；我們那天下大雨又有濃霧。',[o.safCar,o.safBus,c.safRain]]]),
  story:story(['我們錯過了 10:10 的第一班叢林巴士，被排到 11:20。工作人員說可以先自己開進去，一圈要 40 分鐘。不能下車，熊就從車旁邊走過去，我們都嚇一跳；旁邊斑馬紋的車是保護遊客的工作人員。跟在叢林巴士後面看不到動物，因為動物都被巴士吸走了，我們乾脆超車。',
   '叢林巴士是開放式的，非常冷。上車會拿到一張表，寫哪些動物能餵、哪些不能餵；孩子知道手不能伸給獅子，還省著餵，最後留給駱駝。吃完午餐我們又自駕繞了一圈，動物迷的孩子覺得開十趟都值得。'],[c.safFirst,c.safLoop,c.safStay,c.safBear,c.safGuard,c.safOvertake,c.safColdBus,c.safList,c.safLion,c.safCamel,c.safAgain,c.safWorth]),
  links:[{label:'九州自然動物公園 營業時間與費用',url:'https://africansafari.co.jp/information/'},{label:'叢林巴士',url:'https://africansafari.co.jp/jungle-bus/'},{label:'自駕注意事項',url:'https://africansafari.co.jp/mycar/'}]})
];

// ---------- Hakodate ----------
const hakodatePlaces=[
 place({id:'lucky-pierrot',stableId:'jp-hakodate-lucky-pierrot',title:'Lucky Pierrot：函館才吃得到的漢堡',locality:'北海道函館市',
  paragraphs:['Lucky Pierrot 是函館起家的漢堡店，官網店舖頁列的分店都在函館一帶，每間店的裝潢主題都不一樣。導遊說，在函館長大的人都吃過。',
   '2026 年夏天我們一到函館就先來吃，點了漢堡和漢堡排飯，孩子拿著漢堡就開始啃。'],
  facts:facts([
   ['函館起家的手作漢堡和咖哩店，分店都在函館一帶。',[o.lp]],
   ['吃漢堡、漢堡排飯和雞腿漢堡。',[c.lp]],
   ['官網寫函館站前店離函館站走 2 分鐘，五稜郭公園前店離五稜郭塔走 1 分鐘，Bay Area 本店在金森紅磚倉庫旁。',[o.lp]],
   ['吃一餐抓 1 小時。',[c.lpTime]],
   ['我們 13 點進去人超多，14 點就沒人了，避開正午比較好。',[c.lpTime]],
   ['在室內，下雨天可以排。',[c.lpTime]]]),
  story:story(['導遊說，這家只有在函館才吃得到，不開分店到別的地方。我們進去時剛好 1 點，人爆多；吃完 2 點，店裡就空了。','孩子拆開漢堡就說：好豐富。'+discHost],[c.lp,c.lpOnly,c.lpTime]),
  links:[{label:'Lucky Pierrot 店舖介紹',url:'https://luckypierrot.jp/shop/'}]}),
 place({id:'kokaido-motomachi',stableId:'jp-hakodate-kokaido-motomachi',title:'舊函館區公會堂與元町：洋館陽台看港口',locality:'北海道函館市元町',
  paragraphs:['舊函館區公會堂是 1910 年蓋好的洋館，是國家重要文化財。官網寫，1907 年函館大火燒掉了原本的會所，市民才在這裡重建。陽台可以看函館港，館內還有租洋裝拍照的洋裝租借。',
   '公會堂在元町，這一帶是函館的老港區，有名字的坂道就有 19 條，教堂、洋館一路排過去，走起來不擠。'],
  facts:facts([
   ['元町的明治洋館，國家重要文化財，陽台看得到函館港。',[o.kokaido]],
   ['參觀大廳和房間、上陽台看港口，可以租洋裝拍照；出來沿元町的坂道散步，吃路邊的菠蘿麵包冰淇淋。',[o.kokaido,c.melon]],
   ['市電末廣町電停走 7 分鐘，函館巴士「公會堂前」走 3 分鐘，函館站開車約 10 分鐘。',[o.kokaido]],
   ['公會堂 1 小時；導遊說從公會堂一路逛到函館山纜車站，抓 1.5–2 小時。',[c.ropeway]],
   ['4–10 月週二到週五 9:00–18:00、週六到週一 9:00–19:00；11–3 月 9:00–17:00（最後入館 16:30）。一般 300、學生 150 日圓。',[o.kokaido,o.kokaidoWinter]],
   ['館內參觀不怕雨，坂道散步在戶外。我們去那天有點悶熱，站在陽台吹海風很舒服。',[c.breeze]]]),
  story:story(['導遊說，函館是日本最早開港的港口之一；這棟公會堂也在動畫電影《百萬美元的五稜星》裡出現過。大火之後，這一帶的建築都改成了防火建築。',
   '館裡有一間空房間，我們給孩子三分鐘，讓他們在木地板上跑。出來在元町吃了一家店名叫「世界第二好吃」的菠蘿麵包冰淇淋，現烤的，有哈密瓜的味道。元町的街道不像老街那麼擠，下午 3 點半走起來很舒服；教堂裡幾乎都不能拍照。'+discHost],[c.conan,c.fire,c.threeMin,c.melon,c.melonTaste,c.calm,c.church]),
  links:[{label:'舊函館區公會堂',url:'https://hakodate-kokaido.jp/'},{label:'函館的 19 條坂道（函館市觀光網站）',url:'https://www.hakobura.jp/features/47'}]}),
 place({id:'goryokaku',stableId:'jp-hakodate-goryokaku',title:'五稜郭：箱館奉行所與五稜郭塔',locality:'北海道函館市五稜郭町',
  paragraphs:['五稜郭是星形的西式城郭，箱館戰爭的舞台。中央的箱館奉行所照當年的工法復原，進去要脫鞋；旁邊的五稜郭塔從 90 公尺高的展望台看下去，星形看得最清楚。',
   '導遊帶我們邊走邊講歷史，也推薦先看《黃金神威》再來，土方歲三在這裡很有名。'],
  facts:facts([
   ['星形的城郭遺址，中央是復原的箱館奉行所，旁邊是五稜郭塔。',[o.bugInfo,o.gorTop]],
   ['逛公園和奉行所，上五稜郭塔看星形、看 1/250 的復原模型，站上 86 公尺高的透明地板。',[o.gorTop,c.parkHour]],
   ['市電函館站前到五稜郭公園前約 16 分鐘、230 日圓，再走約 10 分鐘到五稜郭塔；奉行所從電停走約 18 分鐘。五稜郭塔沒有停車場。',[o.gorAccess,o.bugAccess,o.gorPrice]],
   ['我們在公園待一小時，再上塔，抓半天。走路量不小，穿好走的鞋。',[c.parkHour,c.walkLot]],
   ['五稜郭塔 9:00–18:00 全年無休，展望大人 1,200、國高中 900、小學生 600 日圓。箱館奉行所 4–10 月 9:00–18:00、11–3 月 9:00–17:00，12/31–1/3 休，一般 500、學生 250 日圓。',[o.gorPrice,o.bugInfo]],
   ['公園在戶外，塔和奉行所在室內。我們走到一半下雨，就改上五稜郭塔。',[c.hkRain]]]),
  story:story(['前一晚吃壽司時，孩子看到窗外的五稜郭塔，說那是機場的塔台。隔天導遊帶我們走進五稜郭，講箱館戰爭，講土方歲三，也說了奉行所的石牆為什麼要蓋這麼高。',
   '走著走著下起雨，我們就去五稜郭塔，看展間裡的五稜郭模型和《黃金神威》的展示。'+discHost],[c.tower,c.war,c.kamuy,c.hkRain,c.walkLot]),
  links:[{label:'五稜郭塔 費用與營業時間',url:'https://www.goryokaku-tower.co.jp/price/'},{label:'箱館奉行所 入館資訊',url:'https://hakodate-bugyosho.jp/information/'}]})
];

// ---------- Lake Toya and Shiraoi ----------
const toyaPlaces=[
 place({id:'nachu-no-mori',stableId:'jp-shiraoi-nachu-no-mori',title:'Nachu no Mori：中學校舍改建的工廠，調香和迷你馬',locality:'北海道白老町',
  paragraphs:['Nachu no Mori 在白老町，是一家保養品公司把沒有學生的國中改建成的工廠和園區。園裡有調香工作坊、依季節換書的圖書室、溜滑梯、泉水和迷你馬。',
   '我們去的那天剛好是休館日，因為拍攝特別開給我們；一般去要先看開館日。'],
  facts:facts([
   ['國中校舍改建的保養品工廠和園區，有工作坊、圖書室和戶外空間。',[o.nachu,c.nachuSchool]],
   ['大人調香，孩子玩溜滑梯、看迷你馬、喝泉水。調香是從 10 種香味自己組合，100 毫升一瓶 2,200 日圓，約 30 分鐘。',[o.nachuPerfume,c.nachuSlide,c.nachuPony,c.nachuWater]],
   ['札幌或新千歲機場開車約 1.5 小時；JR 登別站搭計程車約 8 分鐘，週末假日有登別站出發的免費循環巴士。',[o.nachuAccess]],
   ['逛園區加調香抓 2–3 小時。',[c.nachuMix,c.nachuSlide]],
   ['10:00–17:00，週三、四休（遇假日照開），年末年始休。調香 10:00–16:00 分 5 個時段，當天在售票機登記買票。我們那天入場免費。',[o.nachu,o.nachuPerfume,c.nachuFree]],
   ['調香、圖書室在室內，溜滑梯和迷你馬在戶外。',[c.nachuSlide,c.nachuPony]]]),
  story:story(['媽媽和爸爸一起調香，從香精裡選 3 到 5 種組合。孩子一聽說可以做，說每一種都要；結果調香真的是大人在做，孩子很快就跑去外面玩溜滑梯。',
   '校舍蓋好十年就因為少子化沒有學生了，現在改成工廠。我們喝了園裡的泉水，冰到孩子大叫，再去看迷你馬，最大的也只有六七十公斤。'+discHost],[c.nachuMix,c.nachuAll,c.nachuSlide,c.nachuSchool,c.nachuWater,c.nachuPony]),
  links:[{label:'Nachu no Mori',url:'https://nachunomori.jp/'},{label:'Nachu no Mori 交通',url:'https://nachunomori.jp/access/'}]}),
 place({id:'usuzan-ropeway',stableId:'jp-toya-usuzan-ropeway',title:'有珠山纜車：6 分鐘上活火山',locality:'北海道洞爺湖旁',
  paragraphs:['有珠山是洞爺湖旁的活火山，纜車官網寫 20 世紀噴發了 4 次，2000 年在洞爺湖溫泉後方噴發，事前避難沒有傷亡。坐纜車約 6 分鐘到山頂，往右後方看得到昭和新山和洞爺湖的中島。',
   '纜車站沒有電梯，但有無障礙通道，我們推著嬰兒車也上得去。'],
  facts:facts([
   ['洞爺湖旁的活火山，纜車上到山頂看洞爺湖、昭和新山和火口。',[o.usuzan]],
   ['坐纜車上山，走到洞爺湖展望台和有珠火口原展望台；體力好的可以再走外輪山遊步道，單程約 1.1 公里、40–50 分鐘。',[o.usuzan]],
   ['我們是坐觀光巴士過來，纜車約 6 分鐘到山頂。',[c.usu6]],
   ['官網寫纜車加洞爺湖展望台約 40 分鐘，再加火口原展望台約 60 分鐘。',[o.usuzan]],
   ['來回大人（國中以上）2,000、小學生 1,000 日圓。班次依季節不同，12 月 4 日官網寫上山首班 9:00、下山末班 16:00。',[o.usuzan]],
   ['山上天氣變得快。我們上去時下雨，整個人在雲裡，什麼都看不到。',[c.usuCloud]]]),
  story:story(['導遊說，有珠山最近一次噴發是 2000 年，差不多每 30 年就噴一次。纜車上要坐右邊，風景都在那一側。',
   '孩子說纜車一點都不可怕。到了山頂開始下雨，濃霧裡只看得到腳下的紅色步道，我們就在雲裡走了一段。'+discHost],[c.usuEruption,c.usuRight,c.usuOk,c.usuCloud,c.usuBarrier]),
  links:[{label:'有珠山纜車',url:'https://usuzan.hokkaido.jp/ja/'}]}),
 place({id:'showa-shinzan-bear-ranch',stableId:'jp-toya-showa-shinzan-bear-ranch',title:'昭和新山熊牧場：熊會站起來討食物',locality:'北海道洞爺湖旁（昭和新山）',
  paragraphs:['昭和新山熊牧場就在有珠山纜車旁邊，裡面的熊按年齡分組生活。入口賣熊吃的餅乾，熊看到人手上拿著食物，就會站起來招手。',
   '昭和新山是 1943 年噴發時把麥田頂起來的火山，是國家特別天然記念物，就在熊牧場後面。'],
  facts:facts([
   ['昭和新山山腳下的熊牧場，可以近距離看熊、餵熊。',[o.kumaInfo,o.envToya]],
   ['買餅乾或蘋果餵熊，看熊站起來接食物。',[o.kumaInfo,c.bearFeed]],
   ['在有珠山纜車山下的車站旁邊，我們坐完纜車走過去。',[c.bearFeed]],
   ['看熊、餵熊抓 30 分鐘到 1 小時。',[c.bearFeed]],
   ['4/28–10 月 8:30–17:00、11 月–4/27 8:30–16:30，年中無休。大人（國中以上）1,000、小人（6 歲以上）500 日圓，只收現金；熊的餅乾 200 日圓，蘋果 300 日圓（秋天到 3 月左右）。',[o.kumaInfo,o.kumaTop]],
   ['在戶外看熊，雨天要撐傘。',[c.bearFeed]]]),
  story:story(['我們一走進去，就看到可以買飼料餵熊。孩子一丟餅乾，熊就站起來，用手接。',
   '導遊說登別也有一間熊牧場，比較觀光；這一間是比較老字號的。'+discHost],[c.bearFeed,c.bearOld]),
  links:[{label:'昭和新山熊牧場 入場料',url:'https://kumakuma.co.jp/information/'}]}),
 place({id:'toya-nakajima',stableId:'jp-toya-nakajima',title:'洞爺湖中島：坐船上島，在森林步道走兩小時',locality:'北海道洞爺湖（中島）',
  paragraphs:['洞爺湖中間的中島是 4 座島的總稱，夏天坐洞爺湖汽船的遊覽船，可以在最大的大島下船。島上有森林博物館和散步路線，環境省的介紹寫，有 45 分鐘、2 小時、3 小時三種。',
   '我們跟著導遊走了兩小時，看浮石、有毒的植物，還有會吹出冷風的風穴。'],
  facts:facts([
   ['洞爺湖中的島群，大島上有森林博物館和散步路線。',[o.kisenPrice,o.envToya]],
   ['坐遊覽船上島，走森林步道；船上可以餵海鷗。',[o.kisenPrice,c.gulls,o.envToya]],
   ['遊覽船從洞爺湖溫泉的站前棧橋出發，在 Hotel Grand Toya 後方，有免費停車場。JR 洞爺站再搭道南巴士或計程車到溫泉街；新千歲機場到洞爺搭特急約 1.5 小時。',[o.kisenPrice,o.kisenAccess]],
   ['我們走的路線單程 1 小時、來回 2 小時，加上船程抓半天。',[c.nkHike,c.twoHours]],
   ['夏季（4 月下旬到 10 月底）8:30–16:30 每 30 分鐘一班，可以在中島下船，不下船約 50 分鐘；冬季（11 月到 4 月初）9:00–16:00 每小時一班，不能下船。大人 1,800、小學生 900 日圓。',[o.kisenPrice]],
   ['步道大多在樹蔭下，夏天很舒服。廁所只有港口、船上和島上各一處，出發前先上；只能走規定的路線，不要碰植物，石頭也不能撿。',[c.shade,c.toilets,c.nkPath,c.noTouch]]]),
  story:story(['上船前導遊先講注意事項：廁所只有三處，兩小時內沒有廁所；不能亂碰植物，有些有毒，石頭也不能撿。船上有大海鷗停在欄杆，可以餵，但要小心被咬。',
   '上島後孩子一路問問題，一分半的路我們走了十分鐘。導遊撿起浮石丟進水裡，真的會浮；路邊有毒的 Cobra Lily 不能碰，鹿不吃有毒的植物，所以島上特別多。走到風穴，岩縫吹出來的風好冰，像天然冷氣。爸爸背著小妹妹也走完了，我們只覺得在散步，不像爬山。帶孩子爬山最重要的是一直鼓勵和帶夠零食，爬完再獎勵一支冰淇淋。'+discHost],[c.toilets,c.noTouch,c.gulls,c.slow,c.pumice,c.cobra,c.windHole,c.babyCarrier,c.easy,c.snacks,c.noGuide]),
  links:[{label:'洞爺湖汽船 運航時間與費用',url:'https://www.toyakokisen.com/price/'}]}),
 place({id:'upopoy',stableId:'jp-shiraoi-upopoy',title:'民族共生象徵空間 Upopoy：愛努文化、服飾和射箭體驗',locality:'北海道白老町',
  paragraphs:['Upopoy 在白老町，是介紹愛努歷史和文化的國立設施，有博物館、歌舞表演、傳統房屋和體驗館。',
   '孩子換上愛努的服飾，在射箭體驗館用兒童尺寸的器材射箭；博物館裡也有很多孩子能動手的展示。'],
  facts:facts([
   ['介紹愛努歷史與文化的國立設施，有博物館、表演和體驗館。',[o.upoAccess,o.upoBow]],
   ['看愛努歌舞表演、逛博物館，在射箭體驗館體驗愛努的狩獵方法。',[o.upoBow,c.dance,c.museumKids]],
   ['JR 白老站北口走約 500 公尺、10 分鐘；札幌開車約 1 小時，新千歲機場約 40 分鐘。第 1 停車場一次 500 日圓。',[o.upoAccess]],
   ['看表演、博物館加體驗，抓半天。',[c.dance,c.archery]],
   ['4/1–10/31 9:00–18:00、11/1–3/31 9:00–17:00；週一休（遇假日改隔天以後的平日），另有年末年始和 2 月底到 3 月初的休園日；閉園前 1 小時停止入園。大人 1,200、高中生 600 日圓，國中以下免費。',[o.upoHours,o.upoFee]],
   ['表演、博物館和體驗館在室內，園區之間要走戶外。',[c.museumKids]]]),
  story:story(['這天有講中文的導覽員帶我們。愛努的歌舞表演不能拍攝；博物館不能錄影，可以拍照，裡面有很多小互動，孩子玩得很專心。',
   '孩子換上藍色的愛努服飾、戴上頭帶，再去射箭。出來買了愛努的傳統樂器 Mukkuri，也買了熊肉乾試吃，很硬、味道很重。'+discHost],[c.dance,c.museumPhoto,c.museumKids,c.archery,c.jerky]),
  links:[{label:'Upopoy 開園時間',url:'https://ainu-upopoy.go.jp/guide/hours/'},{label:'Upopoy 門票',url:'https://ainu-upopoy.go.jp/guide/admission/'}]})
];

// ---------- Sapporo additions (winter 2026) ----------
const sapporoNew=[
 place({id:'maruyama-zoo',stableId:'jp-sapporo-maruyama-zoo',sectionTitle:'冬天看北極熊跳雪',title:'札幌市圓山動物園：冬天看北極熊跳雪',locality:'札幌市中央區',
  paragraphs:['札幌市圓山動物園在圓山公園旁邊，冬天也開。每一區都有室內館，北極熊館有水中隧道，大象館裡有暖氣和比較低的兒童觀賞窗。',
   '2026 年 1 月這趟，媽媽帶兩兄弟住在千歲，搭車進札幌看動物園。我們運氣很好，看到北極熊在雪裡玩、跳進水裡。'],
  facts:factsSapporo([
   ['札幌市立的動物園，冬天每一區都有室內館。',[o.zooHours,c.zooIndoor]],
   ['看北極熊和海豹（北極熊館的水中隧道）、大象館的室內水池，還有北極熊的餵食時間。',[o.zooPolar,c.zooTunnel,c.zooShow,c.zooWarm]],
   ['地下鐵東西線圓山公園站走約 15 分鐘，或從圓山巴士總站 4 號乘車處搭 JR 巴士約 5 分鐘到西門或正門。',[o.zooAccess]],
   ['我們從早上逛到中午，加上逛街那天走了一萬一千多步，抓半天。',[c.steps]],
   ['夏期 3/1–10/31 9:30–16:30，冬期 11/1–2 月底 9:30–16:00（閉園前 30 分鐘停止入園）；每月第 2、4 個週三休，12/29–31 休。大人 800 日圓，高中生帶學生證 400 日圓，國中以下免費。',[o.zooHours,o.zooFee]],
   ['冬天很冷，室內外溫差大，相機鏡頭會起霧。熱帶鳥館很潮濕，味道也重。',[c.zooIndoor,c.zooFog,c.zooSmell]]]),
  story:story(['那天早上零下 11 度，孩子只有一套雪衣，不玩雪也照穿，因為他們走一走就會趴到雪地上。入口的票價寫大人 800 日圓，國中以下不用錢。',
   '兒童動物區普通，真正值回票價的是北極熊：我們隔著兩扇門，看牠在雪裡玩、再跳進水裡，孩子興奮得一直叫。大象館一進去就有暖氣，兒童的觀賞窗更低、玻璃更乾淨，看得很近；鏡頭一進去就起霧。'],[c.spMinus11,c.spSuit,c.zooPrice,c.zooFree,c.zooKids,c.zooBear,c.zooWarm,c.zooWindow,c.zooFog,c.zooRecommend]),
  links:[{label:'圓山動物園 開園時間',url:'https://www.city.sapporo.jp/zoo/s077/166519.html'},{label:'圓山動物園 入園費',url:'https://www.city.sapporo.jp/zoo/s077/76124.html'},{label:'圓山動物園 交通',url:'https://www.city.sapporo.jp/zoo/s077/25827.html'}]}),
 place({id:'the-north-snow-land',stableId:'jp-chitose-the-north-snow-land',sectionTitle:'不滑雪也能玩雪',title:'千歲 THE NORTH SNOW LAND：不滑雪也能玩雪',locality:'北海道千歲市',
  paragraphs:['THE NORTH SNOW LAND in chitose 在新千歲機場附近的高爾夫球場裡，冬天變成玩雪的地方。這裡不是滑雪場，入場就能玩甜甜圈雪橇的滑道和雪地。',
   '這趟我們住在千歲市區的飯店，下午搭計程車過來，孩子滑到不想走。'],
  facts:factsSapporo([
   ['新千歲機場附近的玩雪樂園，不是滑雪場。',[o.nslTop,c.nslNotSki]],
   ['入場就能玩約 4 公尺高的甜甜圈雪橇滑道和雪地；雪上泛舟、迷你雪上摩托車、雪原香蕉船等另外付費。',[o.nslPrice,o.nslAct]],
   ['新千歲機場開車約 15 分鐘；冬季有千歲市區的接駁巴士，經新千歲機場、JR 千歲站等地（2026/12/30–2027/3/5，1/1 停駛）。我們搭計程車，2,400 多日圓。',[o.nslAccess,c.nslTaxi]],
   ['戶外玩雪大概 1.5 小時就到極限。',[c.nslLimit]],
   ['9:00–16:00（15:30 停止受理），2027/1/1 休。入場大人 1,000、兒童（12 歲以下）500 日圓，5 歲以下免費。我們 2026 年 1 月去時，入場加甜甜圈雪橇是大人 800、國小以上 600 日圓。',[o.nslTop,o.nslPrice,c.nslPrice]],
   ['全在戶外，很冷。孩子在雪裡滾，手套、襪子會濕透結冰，帶一套換的。',[c.nslCold,c.nslFrozen,c.nslWet]]]),
  story:story(['這裡的中文資料很少。下午到的時候零下 4 度，太陽快下山就變零下 5 度。雪真的很鬆，難怪大家都要來北海道；遇到好多台灣的旅行團。甜甜圈雪橇可以一直滑，孩子玩到停不下來，小妹妹則太小，不適合來。',
   '我們的建議：這趟沒去滑雪場的話，可以排這裡；去過滑雪場，就不用再來。回飯店的路上買了五款草莓做評比，淡雪一盒 2,380 日圓，全家投票關東產的那款第一、淡雪第二。'],[c.nslNotSki,c.nslCold,c.nslPowder,c.nslTour,c.nslAgain,c.nslBaby,c.nslSkip,c.berries,c.awayuki,c.berryRank]),
  links:[{label:'THE NORTH SNOW LAND 費用',url:'https://northsnowland.com/price/'},{label:'交通與接駁',url:'https://northsnowland.com/access/'}]})
];
// The strawberry tasting that evening, as a small gallery under the snow park.
sapporoNew[1].additionalGalleries=[{title:'回飯店的草莓評比',images:frames.filter(f=>f.place==='strawberries').map(f=>f.assetId)}];
sapporoNew.forEach(p=>{p.sourceIds=[...new Set([...p.sourceIds,...(p.additionalGalleries||[]).flatMap(g=>g.images).map(id=>assets.find(a=>a.assetId===id).sourceIds[0])])];});

const ready=list=>list.filter(p=>p.images.length);
const cities=[];
const day=has=>(title,description,stops)=>({title,description,stops:stops.filter(has)});
const routeOf=r=>{const days=r.days.filter(d=>d.stops.length);return {...r,days,sightseeingDays:days.length};};
const heroOf=id=>(manifest.hero?.[id]||[]).filter(a=>frameIds.has(a));
const cardsOf=(places,short,play,time)=>places.map(p=>({target:p.id,assetId:p.images[0],title:short[p.id],play:play[p.id],time:time[p.id],focalPoint:[50,50]}));

// Narita and Sawara
{
 const places=ready(naritaPlaces),has=id=>places.some(p=>p.id===id),d=day(has),hero=heroOf('narita-sawara');
 if(places.length&&hero.length===3)cities.push({id:'narita-sawara',countryId:'japan',path:'/trip/guides/narita-sawara-with-kids/',name:'成田・佐原',englishName:'Narita and Sawara',destinationKind:'region',
  title:'成田・佐原親子攻略：航空科學博物館、成田山、佐原老街與回國前購物',
  metadataTitle:'成田佐原親子旅遊攻略｜航空科學博物館、成田山新勝寺、表參道鰻魚飯、佐原小野川、AEON MALL 成田｜鷹家遠行所',
  description:'鷹式一家的成田紀錄：機長爸爸飛成田，我們在機場周邊玩了兩趟，看航空科學博物館的模擬機和跑道、成田山公園餵魚看紅葉、表參道吃鰻魚飯，搭 JR 到佐原老街，回國前在 AEON MALL 成田補貨。附 2026 年官網時間、票價與交通。',
  leadFormat:'longform-context/v1',
  intro:['爸爸是機長，常飛東京成田。我們跟著他在成田待過兩次：2024 年夏天是他下班那一天，全家從表參道走到新勝寺，再去購物；2025 年 11 月他飛成田來回班，媽媽帶兩兄弟在成田住了 5 天。',
   '成田離機場很近，飯店便宜、多半有機場接送，早班機前一晚來住很方便。航空科學博物館看得到跑道，成田山公園有紅葉，搭 JR 往北還有江戶時代留下來的佐原老街。',
   '每站附現在官網的營業時間、票價和交通，吃什麼、住哪裡放在後面。'],
  author:'鷹式一家',updatedOn,sourceIds:[v.na25,v.na24,c.naStay,c.hotels],
  hero,places,
  cards:cardsOf(places,{'sawara-ono-river':'佐原老街',aeromuseum:'航空科學博物館',naritasan:'成田山新勝寺','naritasan-omotesando':'成田山表參道','aeon-mall-narita':'AEON MALL 成田'},
   {'sawara-ono-river':'老屋、醬油與遊船',aeromuseum:'模擬機與跑道',naritasan:'池邊餵魚、紅葉','naritasan-omotesando':'生肖石雕與鰻魚飯','aeon-mall-narita':'補貨與遊戲區'},
   {'sawara-ono-river':'半天',aeromuseum:'半天',naritasan:'1.5–2 小時','naritasan-omotesando':'2 小時','aeon-mall-narita':'半天'}),
  food:withImages({title:'吃什麼：鰻魚飯、燒肉和在地居酒屋',paragraphs:[
    '成田一帶的鰻魚飯很有名。2024 年在表參道的川豐抽號碼吃；2025 年在佐原河邊的和式餐廳吃，大份 5,800 日圓，配的天婦羅很清爽。',
    '2025 年 11 月的晚餐吃了一間白天賣肉、晚上開燒肉的店。2024 年夏天的晚餐是在地人常去的居酒屋，我們打電話才訂到 5 點半到 7 點；店家招待了明太子披薩，桌上還有一整隻炸半雞和魚頭，孩子吵著誰要先吃魚眼睛。'],
   sourceIds:[c.number,c.sawaraEel,c.sawaraTempura,c.yakiniku,c.dinnerBook,c.dinnerSlot,c.pizza,c.fishEye],links:[]},'food-narita'),
  stay:{title:'住宿：成田的飯店與機場接送',paragraphs:[
    '成田的飯店一晚約台幣兩三千元，多半有機場接送，隔天搭早班機的話，前一晚住這裡最方便。',
    '2024 年住的飯店有接駁公車到購物區，平常我們從飯店走過去要二三十分鐘。晚上可以到超市買熟食回飯店吃，順便買伴手禮和零食。'],
   sourceIds:[c.hotels,c.shuttle,c.busWalk,c.deli,c.omiyage],links:[]},
  arrival:{title:'交通：JR、巴士和計程車',paragraphs:[
    '成田站（JR、京成）走 10 分鐘就是表參道和新勝寺。往佐原搭 JR 成田線往北；往航空科學博物館和 AEON MALL 都有巴士，班次不多，我們等過遲到的公車。',
    '下雨或帶行李時，短程計程車很划算，1 分半的車程約 500 日圓。2025 年有一次叫 Uber，司機沒照導航走、又說不會英文，最後打電話請家人用日文溝通。'],
   sourceIds:[o.nsAccess,c.sawaraTrain,o.aeroBus,o.aeonAccess,c.bus,c.taxiRain,c.uber],links:[]},
  rain:{title:'下雨天：航空科學博物館和 AEON MALL',paragraphs:['航空科學博物館的展示和模擬機都在室內，AEON MALL 有遊戲區和超市，下雨天可以排這兩站。2024 年夏天我們在新勝寺遇到快下雨，就直接搭計程車去購物。'],sourceIds:[o.aeroGuide,c.zoo60,c.rainSoon,c.taxiRain],links:[]},
  faq:[
   {question:'成田機場附近帶孩子可以去哪裡？',answer:'航空科學博物館就在機場旁邊，有模擬機、747 的駕駛艙和看跑道的展望台；成田山新勝寺和公園離成田站走 10 分鐘；時間多一點，可以搭 JR 去佐原老街。',sourceIds:[o.aeroInfo,o.nsAccess,o.sawara]},
   {question:'航空科學博物館的模擬機要預約嗎？',answer:'體驗項目都要付費、先到先得，DC-8 飛行體驗要拿整理券。我們下午到時只剩最後幾班，想玩的話一進館就先去體驗受付登記。',sourceIds:[o.aeroExp,c.simBook,c.simEarly]},
   {question:'佐原要幾點去？',answer:'早上去。我們下午才到，很多餐廳兩點前就關、景點四點左右收；遊船 10:00–16:30，收班時間依季節調整。',sourceIds:[c.sawaraEarly,o.sawaraBoat]}],
  videoSourceIds:[v.na25,v.na24],
  planner:{title:'成田・佐原怎麼排',paragraphs:['成田適合排在回國前一兩天，或轉機、早班機前一晚。下面照我們走過的順序排，文中的時間和票價是 2026 年 12 月 3 日對照各官網寫的。'],sourceIds:[c.lastStop,c.hotels,o.aeroGuide,o.sawaraBoat],
   routes:[routeOf({id:'narita-2-days',label:'兩天：佐原一天、成田一天',pace:'leisure',note:'佐原早上出發；航空科學博物館週一休。',sourceIds:[c.sawaraEarly,o.aeroGuide],
     days:[d('佐原老街','早上搭 JR 到佐原，沿小野川散步、坐遊船，中午吃鰻魚飯，下午買醬油再回成田。',['sawara-ono-river']),
      d('航空科學博物館與成田山','上午到航空科學博物館登記模擬機、看跑道，下午到成田山公園，傍晚走表參道，晚上到 AEON MALL 補貨。',['aeromuseum','naritasan','naritasan-omotesando','aeon-mall-narita'])]}),
    routeOf({id:'narita-1-day',label:'一天：回國前的成田',pace:'compact',note:'行李可以先寄放飯店，晚上再回 AEON MALL 買東西。',sourceIds:[c.route,c.lastStop],
     days:[d('表參道、新勝寺與購物','從成田站走表參道吃鰻魚飯，逛新勝寺和公園，下午到 AEON MALL 一帶購物。',['naritasan-omotesando','naritasan','aeon-mall-narita'])]})].filter(r=>r.days.length)},
  extension:{title:'延伸閱讀',paragraphs:['冬天從東京搭新幹線一個多小時，就能到越後湯澤學滑雪。'],sourceIds:[v.yz],links:[{label:'越後湯澤親子攻略',url:'/trip/guides/echigo-yuzawa-with-kids/'},{label:'日本親子旅行總覽',url:'/trip/japan/'}]}
 });
 else console.warn('Narita not added: places with photos',places.length,'hero frames',hero.length);
}

// Echigo-Yuzawa
{
 const places=ready(yuzawaPlaces),has=id=>places.some(p=>p.id===id),d=day(has),hero=heroOf('echigo-yuzawa');
 if(places.length&&hero.length===3)cities.push({id:'echigo-yuzawa',countryId:'japan',path:'/trip/guides/echigo-yuzawa-with-kids/',name:'越後湯澤',englishName:'Echigo-Yuzawa',destinationKind:'region',
  title:'越後湯澤親子攻略：石打丸山學滑雪與雪上圓頂帳篷',
  metadataTitle:'越後湯澤親子滑雪攻略｜東京搭新幹線、石打丸山 iSKI 中文滑雪課、圓頂帳篷、雪具租借｜鷹家遠行所',
  description:'鷹式一家 2025 年 1 月從東京搭新幹線到越後湯澤，在石打丸山上兩天 iSKI 中文滑雪課，孩子學雙板、爸爸學單板，午餐在有暖氣的圓頂帳篷野餐。附 2026 年官網交通、課程時段與注意事項。'+discYz,
  leadFormat:'longform-context/v1',
  intro:['2025 年 1 月，為了孩子的生日，我們從羽田機場搭電車轉上越新幹線，一個多小時就到越後湯澤。前一站還跟東京一樣，一過隧道，整片都是雪。',
   '這趟在石打丸山上了兩天 iSKI 的中文滑雪課，雪具在站前的雪物嚴選租，店家專車到飯店接送；中午在纜車上去的圓頂帳篷野餐。',
   '每站附現在官網的交通、時段和注意事項，住宿和交通放在後面。'+discYz],
  author:'鷹式一家',updatedOn,sourceIds:[v.yz,c.yzWhy,c.yzSnow,c.january],
  hero,places,
  cards:cardsOf(places,{'ishiuchi-maruyama':'石打丸山與 iSKI','veranda-dome-tent':'圓頂帳篷'},{'ishiuchi-maruyama':'中文滑雪課','veranda-dome-tent':'暖氣帳篷野餐'},{'ishiuchi-maruyama':'一整天','veranda-dome-tent':'1 小時'}),
  stay:withImages({title:'住宿：雪季的越後湯澤飯店',paragraphs:[
    '雪季的越後湯澤很搶手，我們住的飯店一晚約台幣一萬五，含早餐；平常大概五到七千。訂房時是不指定房型，到了入住時間房間還沒好，等了一下。房間很大，窗外堆滿了雪。',
    '站前的餐廳每天都在排隊，三四十分鐘起跳，我們找到一間只排 15 分鐘的拉麵。孩子一下車就衝去玩雪，帽子手套記得放隨身行李，到站馬上戴。'],
   sourceIds:[c.yzHotel,c.yzBreakfast,c.yzAgoda,c.yzWait,c.yzQueue,c.yzHats],links:[]},'stay-yuzawa'),
  arrival:{title:'交通與雪具：新幹線和站前租借',paragraphs:[
    '東京站到越後湯沢站搭上越新幹線最短約 80 分鐘；石打丸山從越後湯沢站東口有免費接駁巴士，或搭計程車約 10 分鐘。東京站進站時，我們一個人要放兩張票再刷 Suica，有點複雜，好在站務都很有耐心。',
    '雪具在站前的雪物嚴選租，從車站走一分鐘；在台灣先線上填身高體重預約，店員講中文，到了直接配雪板和雪鞋，再由專車到飯店接我們去雪場。幫孩子穿雪具和護具真的很累，預留時間。'+discYz],
   sourceIds:[o.ishAccess,c.yzTrain,c.rental,c.rentalForm,c.rentalWalk,c.rentalSize,c.rentalCar,c.gearTired],links:[{label:'石打丸山 交通',url:'https://ishiuchi.or.jp/winter/access/'}]},
  faq:[
   {question:'從東京去越後湯澤滑雪要多久？',answer:'東京站搭上越新幹線到越後湯沢站最短約 80 分鐘，石打丸山再坐免費接駁巴士或計程車約 10 分鐘。我們從羽田機場搭電車轉新幹線，一個多小時就到雪國。',sourceIds:[o.ishAccess,c.yzWhy,c.yzTrain]},
   {question:'第一次帶孩子學滑雪要上幾天課？',answer:'教練說大概要三天的課才能自己滑。iSKI 的團體課一堂兩小時，一天上三堂很硬，我們建議拆成幾天。',sourceIds:[c.threeDays,c.threeLessons,o.iskiYz]},
   {question:'不滑雪的家人可以做什麼？',answer:'可以坐 Sunrise Express 的車廂上中段的展望區，看魚沼平野、在咖啡館或圓頂帳篷休息，旁邊還有不穿雪板也能玩的雪上活動。',sourceIds:[o.ishSunrise,o.ishVeranda,c.sightsee]}],
  videoSourceIds:[v.yz],
  planner:{title:'越後湯澤怎麼排',paragraphs:['我們第一天到站、租雪具、玩雪，下面是接著上課的兩天。課程時段是 2026 年 12 月 3 日對照 iSKI 官網寫的。'],sourceIds:[c.yzWhy,o.iskiYz,c.lessonHours],
   routes:[routeOf({id:'echigo-yuzawa-3-days',label:'兩天：滑雪課',pace:'leisure',note:'一天上兩堂課比較剛好；帳篷要先預約。',sourceIds:[c.threeLessons,o.ishVeranda],
    days:[d('上課第一天','上午上一堂課，中午坐纜車到中段的圓頂帳篷野餐，下午再上一堂。',['ishiuchi-maruyama','veranda-dome-tent']),
     d('上課第二天','繼續上課，山上山下天氣不同，多帶一層衣服。',['ishiuchi-maruyama'])]})]},
  extension:{title:'延伸閱讀',paragraphs:['北海道的滑雪，我們在札幌手稻也上過兩天 iSKI 單板課；回國前的成田一兩天，可以看成田篇。'+discYz],sourceIds:[v.yz],links:[{label:'札幌親子攻略',url:'/trip/guides/sapporo-with-kids/'},{label:'成田・佐原親子攻略',url:'/trip/guides/narita-sawara-with-kids/'},{label:'日本親子旅行總覽',url:'/trip/japan/'}]}
 });
 else console.warn('Echigo-Yuzawa not added: places with photos',places.length,'hero frames',hero.length);
}

// Kumamoto and Aso
{
 const places=ready(asoPlaces),has=id=>places.some(p=>p.id===id),d=day(has),hero=heroOf('kumamoto-aso');
 if(places.length&&hero.length===3)cities.push({id:'kumamoto-aso',countryId:'japan',path:'/trip/guides/kumamoto-aso-with-kids/',name:'熊本・阿蘇',englishName:'Kumamoto and Aso',destinationKind:'region',
  title:'熊本・阿蘇親子攻略：搭直升機看火山、草千里、中岳火口與九州自然動物公園',
  metadataTitle:'熊本阿蘇親子旅遊攻略｜阿蘇 Cuddly Dominion 直升機、草千里、中岳火口、九州自然動物公園自駕｜鷹家遠行所',
  description:'鷹式一家 2024 年冬天的九州自駕：在阿蘇 Cuddly Dominion 看熊、搭直升機看火山，到草千里吃馬肉串、走到中岳火口邊，再開到大分的九州自然動物公園自駕看獅子、坐叢林巴士餵動物。附 2026 年官網時間、票價與規定。',
  leadFormat:'longform-context/v1',
  intro:['2024 年冬天我們在九州自駕，帶著奶奶，替在恩過生日。阿蘇那天先到 Cuddly Dominion 看熊、搭直升機看火山，再開上草千里和中岳火口；另一天開到大分縣的九州自然動物公園，自己開車看獅子，再坐叢林巴士餵動物。',
   '阿蘇的景點都在山上，大眾運輸班次少，自駕最方便，但帶孩子一整天還是會累。冬天山上很冷，有太陽也只有 4 度。',
   '每站附現在官網的營業時間、票價和規定，交通放在後面。'],
  author:'鷹式一家',updatedOn,sourceIds:[v.aso,v.saf,c.drive,c.allDay],
  hero,places,
  cards:cardsOf(places,{'aso-cuddly-dominion':'阿蘇 Cuddly Dominion',kusasenri:'草千里','aso-nakadake':'中岳火口','kyushu-african-safari':'九州自然動物公園'},
   {'aso-cuddly-dominion':'看熊、餵熊',kusasenri:'草原與馬肉串','aso-nakadake':'冒煙的火口','kyushu-african-safari':'自駕與叢林巴士'},
   {'aso-cuddly-dominion':'2–3 小時',kusasenri:'1 小時','aso-nakadake':'30 分鐘–1 小時','kyushu-african-safari':'半天'}),
  arrival:{title:'交通：九州自駕',paragraphs:[
    '我們全程租車自駕。阿蘇 Cuddly Dominion、草千里、中岳火口可以排同一天；九州自然動物公園在大分縣宇佐市，靠近別府和湯布院，可以接著排溫泉。',
    '沒有開車的話，Cuddly Dominion 離 JR 阿蘇站計程車約 3 分鐘，也有都市間巴士在門口停；中岳火口可以搭公車到站再走上去。九州自然動物公園的叢林巴士票照開車到園的順序賣，不能下車走到前面去買。'],
   sourceIds:[c.drive,c.safNearby,o.cudAccess,c.busStop,o.safBus],links:[]},
  rain:{title:'下雨與天候',paragraphs:['九州自然動物公園那天下大雨又起濃霧，自駕照樣能逛，動物從霧裡走出來反而很有氣氛；叢林巴士是開放式的，很冷。阿蘇的火口要看噴火警戒等級和火山氣體，出發前先看規制情報。'],sourceIds:[c.safRain,c.safColdBus,o.asoVolcano],links:[{label:'阿蘇火山防災會議協議會 火口規制情報',url:'https://www.aso-volcano.jp/'}]},
  faq:[
   {question:'帶孩子在阿蘇搭直升機要預約嗎？',answer:'我們 2024 年去時，Cuddly Dominion 園裡的直升機不能預約，要現場排，包機 5 萬日圓飛 15 分鐘，一次最多 3 人，要登記體重。在動物園搭要多付門票，但等候時孩子可以看熊。',sourceIds:[c.heliNoBook,c.heliPrice,c.weight,c.heliWait]},
   {question:'九州自然動物公園要自駕還是坐巴士？',answer:'兩個都做。門票就含自駕，入園期間可以繞好幾圈；叢林巴士另外付費，可以餵動物，大多當天先到先得，第一班要早點排。',sourceIds:[o.safCar,o.safBus,c.safFirst,c.safAgain]},
   {question:'冬天去阿蘇要穿多少？',answer:'草千里有太陽也只有 4 度，中岳火口更冷，帶厚外套、帽子和手套。我們原本想帶孩子看雪，結果只看到一塊冰。',sourceIds:[c.cold,c.craterCold,c.ice]}],
  videoSourceIds:[v.aso,v.saf],
  planner:{title:'熊本・阿蘇怎麼排',paragraphs:['下面照我們自駕走的順序排：阿蘇一整天，九州自然動物公園半天，可以接別府或湯布院。文中的時間和票價是 2026 年 12 月 3 日對照各官網寫的。'],sourceIds:[c.allDay,c.safNearby,o.cudSchedule,o.safInfo],
   routes:[routeOf({id:'kumamoto-aso-2-days',label:'兩天：阿蘇一天、動物公園一天',pace:'leisure',note:'Cuddly Dominion 冬天的週三休園；叢林巴士第一班要早點到。',sourceIds:[o.cudSchedule,c.safFirst],
    days:[d('阿蘇','早上 10 點到 Cuddly Dominion 看熊，中午開上草千里吃東西，下午到中岳火口。',['aso-cuddly-dominion','kusasenri','aso-nakadake']),
     d('九州自然動物公園','開到大分縣宇佐市，先排叢林巴士，等候時自駕繞一圈；下午可以接別府或湯布院。',['kyushu-african-safari'])]})]},
  extension:{title:'延伸閱讀',paragraphs:['九州的另一趟，我們 2025 年夏天去了福岡。'],sourceIds:[v.aso],links:[{label:'福岡親子攻略',url:'/trip/guides/fukuoka-with-kids/'},{label:'日本親子旅行總覽',url:'/trip/japan/'}]}
 });
 else console.warn('Kumamoto-Aso not added: places with photos',places.length,'hero frames',hero.length);
}

// Hakodate
{
 const places=ready(hakodatePlaces),has=id=>places.some(p=>p.id===id),d=day(has),hero=heroOf('hakodate');
 if(places.length&&hero.length===3)cities.push({id:'hakodate',countryId:'japan',path:'/trip/guides/hakodate-with-kids/',name:'函館',englishName:'Hakodate',destinationKind:'city',
  title:'函館親子攻略：Lucky Pierrot、舊函館區公會堂、元町與五稜郭',
  metadataTitle:'函館親子旅遊攻略｜Lucky Pierrot、舊函館區公會堂、元町坂道、五稜郭塔、箱館奉行所、函太郎｜鷹家遠行所',
  description:'鷹式一家 2026 年夏天帶阿婆和快一歲的小妹妹玩函館：吃 Lucky Pierrot、在舊函館區公會堂陽台看港口、逛元町，跟著導遊走五稜郭、上五稜郭塔，晚上在函太郎的和室包廂吃壽司。附 2026 年官網開放時間、票價與交通。'+discHost,
  leadFormat:'longform-context/v1',
  intro:['2026 年夏天，我們帶著阿婆、兩個兒子和快一歲的小妹妹去北海道南部。阿婆怕北海道的冬天，所以選了夏天，函館大概 23 到 25 度，很舒服。',
   '這趟五天的前兩天在函館：第一天吃漢堡、逛元町和公會堂，晚上吃迴轉壽司；第二天走五稜郭、上五稜郭塔，下午到郊外的湖上划獨木舟。全程有巴士和導遊，我們自己來的話會自駕。',
   '每站附現在官網的開放時間、票價和交通，吃什麼、住哪裡放在後面。'+discHost],
  author:'鷹式一家',updatedOn,sourceIds:[v.hk,c.hkHost,c.hkSummer,c.hkTemp,c.hkDrive],
  hero,places,
  cards:cardsOf(places,{'lucky-pierrot':'Lucky Pierrot','kokaido-motomachi':'公會堂與元町',goryokaku:'五稜郭'},{'lucky-pierrot':'函館限定漢堡','kokaido-motomachi':'洋館與坂道',goryokaku:'奉行所與展望塔'},{'lucky-pierrot':'1 小時','kokaido-motomachi':'2 小時',goryokaku:'半天'}),
  food:withImages({title:'吃什麼：函太郎的和室包廂',paragraphs:[
    '第一天晚上吃函太郎，這是函館本地的迴轉壽司。我們坐和室包廂，大人點套餐，孩子從菜單自己選，包廂裡也能點迴轉壽司的盤子；小妹妹可以直接躺在榻榻米上，帶嬰兒很方便。',
    '導遊說北海道的茶碗蒸裡會放栗子，吃起來甜甜的，孩子很喜歡。'+discHost],
   sourceIds:[c.hakotaro,c.kaiten,c.tatami,c.chestnut],links:[]},'food-hakodate'),
  stay:withImages({title:'住宿：飯店早餐，和湖邊的帳篷一晚',paragraphs:[
    '函館的飯店早餐很豐盛，兒童用品準備得很齊全，鮭魚卵可以一直加。',
    '第二天下午我們到郊外的湖上划獨木舟，一艘坐 8 個人，那天有風浪，像在玩遊樂設施。中途上小島休息，孩子盪鞦韆、用磁鐵吸沙裡的鐵，挖沙挖了一個小時都不想走；離開前要把小島恢復原狀。晚上住帳篷、吃 BBQ，有兒童餐。導遊提醒，夏天在北海道的戶外可能有熊。'+discHost],
   sourceIds:[c.breakfast,c.canoe8,c.waves,c.canoeBreak,c.magnet,c.dig,c.restore,c.kidsMeal,c.bear],links:[]},'stay-hakodate'),
  arrival:{title:'交通：市電與巴士',paragraphs:[
    '函館市區搭市電最方便：函館站前到五稜郭公園前約 16 分鐘、230 日圓；去公會堂在末廣町電停下車。這趟我們全程坐觀光單位安排的巴士，離開函館往洞爺湖的車程約 2 小時。',
    '導遊說，從公會堂一路逛到函館山纜車站約 1.5–2 小時，我們這次沒搭纜車，留給下次自己來。'],
   sourceIds:[o.gorAccess,o.kokaido,c.next2h,c.ropeway,c.noRopeway],links:[{label:'五稜郭塔 交通',url:'https://www.goryokaku-tower.co.jp/access/'}]},
  rain:{title:'下雨天：五稜郭塔和公會堂',paragraphs:['五稜郭那天走到一半下雨，我們改上五稜郭塔；舊函館區公會堂和箱館奉行所也都在室內。'],sourceIds:[c.hkRain,o.kokaido,o.bugInfo],links:[]},
  faq:[
   {question:'函館帶孩子要排幾天？',answer:'我們排兩天：一天元町和公會堂，一天五稜郭。Lucky Pierrot 避開正午比較不用排，我們 13 點去人超多、14 點就空了。',sourceIds:[c.ropeway,c.parkHour,c.lpTime]},
   {question:'舊函館區公會堂適合帶小孩嗎？',answer:'適合待一小時：陽台看港口、大廳給孩子走走，也可以租洋裝拍照。官網票價一般 300、學生 150 日圓。',sourceIds:[o.kokaido,c.threeMin]},
   {question:'五稜郭要怎麼看星形？',answer:'上五稜郭塔，90 公尺高的展望台看得最清楚，展望 2 樓還有 1/250 的復原模型。塔 9:00–18:00 全年無休。',sourceIds:[o.gorTop,o.gorPrice]}],
  videoSourceIds:[v.hk],
  planner:{title:'函館怎麼排',paragraphs:['下面是我們實際走的兩天。文中的時間和票價是 2026 年 12 月 3 日對照各官網寫的。'],sourceIds:[c.parkHour,o.kokaido,o.gorPrice],
   routes:[routeOf({id:'hakodate-2-days',label:'兩天：元町一天、五稜郭一天',pace:'leisure',note:'Lucky Pierrot 避開 12–13 點；箱館奉行所要脫鞋。',sourceIds:[c.lpTime,o.bugInfo],
    days:[d('元町與公會堂','中午吃 Lucky Pierrot，下午逛舊函館區公會堂和元町的坂道，晚上吃迴轉壽司。',['lucky-pierrot','kokaido-motomachi']),
     d('五稜郭','早上走五稜郭公園和箱館奉行所，再上五稜郭塔。',['goryokaku'])]})]},
  extension:{title:'同一趟的下一站',paragraphs:['離開函館，我們坐兩小時的車到洞爺湖，接著玩有珠山、中島和白老。'+discHost],sourceIds:[v.ty],links:[{label:'洞爺湖・白老親子攻略',url:'/trip/guides/toya-with-kids/'},{label:'札幌親子攻略',url:'/trip/guides/sapporo-with-kids/'},{label:'日本親子旅行總覽',url:'/trip/japan/'}]}
 });
 else console.warn('Hakodate not added: places with photos',places.length,'hero frames',hero.length);
}

// Lake Toya and Shiraoi
{
 const places=ready(toyaPlaces),has=id=>places.some(p=>p.id===id),d=day(has),hero=heroOf('toya');
 if(places.length&&hero.length===3)cities.push({id:'toya',countryId:'japan',path:'/trip/guides/toya-with-kids/',name:'洞爺湖・白老',englishName:'Lake Toya and Shiraoi',destinationKind:'region',
  title:'洞爺湖・白老親子攻略：有珠山纜車、熊牧場、中島健行與 Upopoy',
  metadataTitle:'洞爺湖白老親子旅遊攻略｜有珠山纜車、昭和新山熊牧場、洞爺湖中島、民族共生象徵空間 Upopoy、Nachu no Mori｜鷹家遠行所',
  description:'鷹式一家 2026 年夏天從函館到洞爺湖：在白老的 Nachu no Mori 調香、看迷你馬，坐有珠山纜車上活火山、到昭和新山熊牧場餵熊，晚上看湖上煙火；隔天坐船上洞爺湖中島走森林步道，最後到 Upopoy 認識愛努文化。附 2026 年官網時間、票價與交通。'+discHost,
  leadFormat:'longform-context/v1',
  intro:['2026 年夏天這趟北海道南部，離開函館後的三天在洞爺湖和白老。第一天在白老的 Nachu no Mori 調香，中午到登別吃成吉思汗烤肉，下午坐有珠山纜車、去昭和新山熊牧場，晚上住洞爺湖溫泉看煙火。',
   '第二天坐遊覽船上洞爺湖的中島，跟著導遊在森林步道走兩小時；下午回白老，吃奶奶們開的食堂，再到 Upopoy 認識愛努文化。出國很少排爬山，但中島這段我們覺得最值得。',
   '每站附現在官網的時間、票價和交通，吃什麼、住哪裡放在後面。'+discHost],
  author:'鷹式一家',updatedOn,sourceIds:[v.ty,c.tyHost,c.recommend],
  hero,places,
  cards:cardsOf(places,{'nachu-no-mori':'Nachu no Mori','usuzan-ropeway':'有珠山纜車','showa-shinzan-bear-ranch':'昭和新山熊牧場','toya-nakajima':'洞爺湖中島',upopoy:'Upopoy'},
   {'nachu-no-mori':'調香與迷你馬','usuzan-ropeway':'上活火山','showa-shinzan-bear-ranch':'餵熊','toya-nakajima':'森林步道','upopoy':'愛努文化與射箭'},
   {'nachu-no-mori':'2–3 小時','usuzan-ropeway':'1 小時','showa-shinzan-bear-ranch':'30 分鐘–1 小時','toya-nakajima':'半天',upopoy:'半天'}),
  food:withImages({title:'吃什麼：登別的成吉思汗與白老的奶奶食堂',paragraphs:[
    '第一天中午在登別的 Suimi 吃成吉思汗烤羊肉，阿婆一直不相信羊肉可以沒有騷味，吃完也說好吃。',
    '第二天中午在白老吃一間奶奶們開的食堂，員工都是 65 歲以上，那天平均 83 歲，賣咖哩和家常菜；店裡說，來吃的人年齡加總超過當天員工的年齡加總，就打九折。'+discHost],
   sourceIds:[c.lamb,c.grandma,c.ageSum],links:[]},'food-toya'),
  stay:withImages({title:'住宿：洞爺湖溫泉的飯店和湖上煙火',paragraphs:[
    '洞爺湖溫泉的飯店四人房大得誇張，還有給小小孩玩的遊戲區，對帶嬰兒的我們很重要。',
    '晚上湖上會放煙火，洞爺湖汽船的官網寫，洞爺湖長期煙火大會是 4 月下旬到 10 月底，也有在湖上看煙火的鑑賞船，約 20:35–21:20。'+discHost],
   sourceIds:[c.tyRoom,c.tyPlay,c.fireworks,o.kisenPrice],links:[]},'stay-toya'),
  arrival:{title:'交通：JR 洞爺站、白老站與自駕',paragraphs:[
    '洞爺湖溫泉最近的車站是 JR 洞爺站，再搭道南巴士或計程車；新千歲機場到洞爺搭特急約 1.5 小時，函館到洞爺約 1.5 小時。Upopoy 離 JR 白老站走 10 分鐘；Nachu no Mori 從 JR 登別站搭計程車約 8 分鐘。',
    '這趟我們坐觀光單位安排的巴士，從 Upopoy 到最後一晚的飯店約 30 分鐘。景點分散，自己來的話自駕最方便。'],
   sourceIds:[o.kisenAccess,o.upoAccess,o.nachuAccess,c.hkDrive],links:[{label:'洞爺湖汽船 交通',url:'https://www.toyakokisen.com/access/'}]},
  rain:{title:'下雨天：Upopoy 和 Nachu no Mori',paragraphs:['Upopoy 的博物館、表演和體驗館，Nachu no Mori 的調香和圖書室都在室內。有珠山上天氣變得快，我們那天山頂在下雨、整片是雲。'],sourceIds:[c.museumKids,o.nachuPerfume,c.usuCloud],links:[]},
  faq:[
   {question:'洞爺湖中島帶小孩走得動嗎？',answer:'走得動。我們走的路線來回兩小時，大多在樹蔭下，爸爸背著小妹妹也走完了。廁所只有港口、船上和島上各一處，先上再出發；夏季才能在中島下船。',sourceIds:[c.twoHours,c.babyCarrier,c.toilets,o.kisenPrice]},
   {question:'有珠山纜車和熊牧場可以一起排嗎？',answer:'可以，熊牧場就在纜車山下的車站旁邊。纜車加展望台約 40–60 分鐘，熊牧場再留 30 分鐘到 1 小時；熊牧場入場只收現金。',sourceIds:[o.usuzan,o.kumaInfo,c.bearFeed]},
   {question:'Upopoy 適合孩子嗎？',answer:'適合。國中以下免費，有兒童射箭的體驗館，博物館裡也有很多能動手的展示；歌舞表演不能拍攝。',sourceIds:[o.upoFee,o.upoBow,c.museumKids,c.dance]}],
  videoSourceIds:[v.ty],
  planner:{title:'洞爺湖・白老怎麼排',paragraphs:['下面是我們實際走的兩天。文中的時間和票價是 2026 年 12 月 3 日對照各官網寫的。'],sourceIds:[c.nkHike,o.kisenPrice,o.upoHours],
   routes:[routeOf({id:'toya-shiraoi-2-days',label:'兩天：白老與有珠山一天、中島與 Upopoy 一天',pace:'leisure',note:'Nachu no Mori 週三、四休，Upopoy 週一休；中島只有夏季能下船。',sourceIds:[o.nachu,o.upoHours,o.kisenPrice],
    days:[d('Nachu no Mori、有珠山與熊牧場','上午在白老的 Nachu no Mori 調香、看迷你馬，下午坐有珠山纜車、到昭和新山熊牧場餵熊，晚上住洞爺湖溫泉。',['nachu-no-mori','usuzan-ropeway','showa-shinzan-bear-ranch']),
     d('中島與 Upopoy','上午坐遊覽船上中島走森林步道，下午回白老逛 Upopoy。',['toya-nakajima','upopoy'])]})]},
  extension:{title:'同一趟的前兩天',paragraphs:['這趟我們從函館開始，先玩了元町和五稜郭。'+discHost],sourceIds:[v.hk],links:[{label:'函館親子攻略',url:'/trip/guides/hakodate-with-kids/'},{label:'北海道七天親子行程',url:'/trip/japan/hokkaido-asahikawa-sapporo-7-days/'},{label:'日本親子旅行總覽',url:'/trip/japan/'}]}
 });
 else console.warn('Toya not added: places with photos',places.length,'hero frames',hero.length);
}

if(!cities.length){console.log('No batch 3 frames yet; the Japan package is unchanged.');process.exit(0);}
for(const city of cities)if(city.extension)city.extension.links=city.extension.links.filter(l=>!l.url.startsWith('/trip/guides/')||cities.some(c=>c.path===l.url)||pkg.cities.some(c=>c.path===l.url));

// Sapporo: add the two winter places, their cards, an intro paragraph, FAQ, a planner route and the video.
const sapporoAdded=ready(sapporoNew);
if(sapporoAdded.length){
 sapporo.places.push(...sapporoAdded);
 const short={'maruyama-zoo':'圓山動物園','the-north-snow-land':'THE NORTH SNOW LAND'},play={'maruyama-zoo':'冬天看北極熊','the-north-snow-land':'甜甜圈雪橇'},time={'maruyama-zoo':'半天','the-north-snow-land':'1.5 小時'};
 sapporo.cards.push(...cardsOf(sapporoAdded,short,play,time));
 sapporo.intro.push('2026 年 1 月冬天，我們又來了一趟：媽媽帶兩兄弟住在千歲，下午到機場附近的 THE NORTH SNOW LAND 玩雪，隔天進札幌看圓山動物園的北極熊。這兩站接在下面。');
 sapporo.faq.push(
  {question:'冬天去圓山動物園會不會太冷？',answer:'很冷，但每一區都有室內館，大象館裡有暖氣。我們那天早上零下 11 度，孩子照樣穿雪衣；國中以下免費，大人 800 日圓。',sourceIds:[c.zooIndoor,c.zooWarm,c.spMinus11,o.zooFee]},
  {question:'沒時間上雪場，機場附近能玩雪嗎？',answer:'新千歲機場開車約 15 分鐘的 THE NORTH SNOW LAND in chitose 可以玩甜甜圈雪橇，冬季有接駁車經過機場和 JR 千歲站。去過滑雪場的話，就不一定要排。',sourceIds:[o.nslAccess,o.nslPrice,c.nslSkip]});
 const has=id=>sapporo.places.some(p=>p.id===id);
 sapporo.planner.routes.push(routeOf({id:'sapporo-chitose-winter-2-days',label:'兩天｜千歲玩雪與圓山動物園',pace:'leisure',note:'住 JR 千歲站附近；THE NORTH SNOW LAND 在戶外，玩 1.5 小時就要回室內暖身。',sourceIds:[c.nslStay,c.nslLimit],
  days:[day(has)('千歲：THE NORTH SNOW LAND','下午搭接駁車或計程車到 THE NORTH SNOW LAND 玩甜甜圈雪橇，傍晚回千歲吃湯咖哩。',['the-north-snow-land']),
   day(has)('札幌：圓山動物園','早上進札幌，逛圓山動物園的北極熊館和大象館，下午逛街再回千歲。',['maruyama-zoo'])]}));
 sapporo.videoSourceIds=[...new Set([...sapporo.videoSourceIds,v.sp])];
 sapporo.sourceIds=[...new Set([...sapporo.sourceIds,v.sp])];
}
// Hokkaido seven-day route: point readers to the two southern Hokkaido guides.
const southern=cities.filter(c=>['hakodate','toya'].includes(c.id));
route.related.links.push(...southern.map(c=>({label:c.name+'親子攻略',url:c.path})));
route.related.sourceIds=[...new Set([...route.related.sourceIds,...southern.flatMap(c=>c.videoSourceIds)])];

// Package: assets used by the new cities and the Sapporo additions, the cities themselves and the Japan country page.
const used=new Set([...cities.flatMap(city=>[...city.hero,...city.places.flatMap(p=>p.images),...['food','stay'].flatMap(k=>city[k]?.images||[])]),
 ...sapporoAdded.flatMap(p=>[...p.images,...(p.additionalGalleries||[]).flatMap(g=>g.images)])]);
pkg.assets.push(...assets.filter(a=>used.has(a.assetId)));
pkg.cities.push(...cities);
const ids=cities.map(c=>c.id);
japan.cityIds.push(...ids);pkg.coverage.cityIds.push(...ids);
const has=id=>japan.cityIds.includes(id);
const kansai=has('osaka')||has('kyoto-nara')||has('awaji-naruto');
const partners=[kansai&&'豌豆包車',has('echigo-yuzawa')&&'iSKI 滑雪課與雪物嚴選雪具租借'].filter(Boolean);
const disclosure=[partners.length&&'本文的'+partners.join('、')+'為合作體驗',kansai&&'大阪環球影城的小孩視角影片是 Insta360 合作影片',(has('hakodate')||has('toya'))&&'函館、洞爺湖篇的行程、交通與導覽為觀光單位邀請的體驗'].filter(Boolean).join('；')+'。';
const years='北海道三趟在冬天、一趟在 2026 年夏天；成田是 2024 年夏天和 2025 年 11 月，越後湯澤是 2025 年 1 月；關西是 2024 年 11 月底和 2025 年冬天；福岡是 2025 年夏天，熊本阿蘇是 2024 年冬天；沖繩是 2026 年的雨季。';
const regions=['北海道',...(has('narita-sawara')?['成田']:[]),...(has('echigo-yuzawa')?['越後湯澤']:[]),...(kansai?['關西']:[]),...(has('fukuoka')||has('kumamoto-aso')?['九州']:[]),...(has('okinawa-north')?['北沖繩']:[])];
Object.assign(japan,{
 title:`日本親子旅行：${regions.join('、')}攻略`,
 subtitle:['北海道的動物園、雪場和函館洞爺湖',has('narita-sawara')&&'成田的航空博物館',has('echigo-yuzawa')&&'越後湯澤的滑雪課',kansai&&'關西的 USJ、奈良的鹿和鳴門的漩渦',(has('fukuoka')||has('kumamoto-aso'))&&'九州的 KidZania 和阿蘇火山',has('okinawa-north')&&'北沖繩的水族館與 Junglia'].filter(Boolean).join('，'),
 metadataTitle:`日本親子旅行｜北海道${has('hakodate')?'、函館':''}${has('toya')?'、洞爺湖':''}${has('narita-sawara')?'、成田':''}${has('echigo-yuzawa')?'、越後湯澤':''}${has('osaka')?'、大阪':''}${has('kyoto-nara')?'、京都奈良':''}${has('awaji-naruto')?'、淡路島鳴門':''}${has('fukuoka')?'、福岡':''}${has('kumamoto-aso')?'、熊本阿蘇':''}${has('okinawa-north')?'、北沖繩':''}親子行程｜鷹家遠行所`,
 description:'日本親子旅行整理：北海道旭川動物園、札幌滑雪與圓山動物園、小樽運河、余市海邊度假屋'+(has('hakodate')?'、函館五稜郭':'')+(has('toya')?'、洞爺湖中島與 Upopoy':'')+(has('narita-sawara')?'；成田航空科學博物館、成田山與佐原老街':'')+(has('echigo-yuzawa')?'；越後湯澤石打丸山滑雪課':'')+(has('osaka')?'；大阪環球影城、LEGOLAND 與黑門市場':'')+(has('kyoto-nara')?'；奈良餵鹿、清水寺與嵯峨野小火車':'')+(has('awaji-naruto')?'；淡路島採草莓與德島鳴門漩渦':'')+(has('fukuoka')?'；福岡 KidZania、太宰府天滿宮與能古島':'')+(has('kumamoto-aso')?'；阿蘇搭直升機與九州自然動物公園':'')+(has('okinawa-north')?'；北沖繩美麗海水族館、Junglia 與古宇利島':'')+'，附照片、交通和官網資訊。',
 intro:['我們的日本親子旅行從北海道開始：旭川看動物、玩科學，札幌帶孩子上雪場，小樽沿著運河散步，余市住進海邊的度假屋。'+(has('hakodate')||has('toya')?'2026 年夏天帶著阿婆去了函館和洞爺湖，冬天再到千歲玩雪、看圓山動物園的北極熊。':''),
  [has('narita-sawara')&&'爸爸常飛成田，我們跟著在機場周邊看航空博物館、逛成田山和佐原',has('echigo-yuzawa')&&'冬天從東京搭新幹線到越後湯澤學滑雪',kansai&&'關西是帶長輩包車去奈良餵鹿、淡路島採草莓、德島鳴門看漩渦，另一趟住在 USJ 旁邊',has('fukuoka')&&'福岡的孩子在 KidZania 上班、到太宰府吃一蘭',has('kumamoto-aso')&&'熊本阿蘇搭直升機看火山，再到大分的動物公園自駕看獅子',has('okinawa-north')&&'沖繩北部住名護，看美麗海水族館、下雨天玩 Junglia'].filter(Boolean).join('；')+'。'+years+disclosure],
 updatedOn
});
japan.sourceIds=[...new Set([...japan.sourceIds,...cities.flatMap(c=>c.videoSourceIds),...(sapporoAdded.length?[v.sp]:[])])];
const p=japan.presentation;
p.overviewText='先挑想去的地區和玩法：北海道的動物園、雪場和湖邊健行，成田的航空博物館，越後湯澤的滑雪課，關西的 USJ 和奈良的鹿，九州的職業體驗和阿蘇火山，或北沖繩的水族館與樂園，再按停留時間安排。';
const summaries={'narita-sawara':{cityId:'narita-sawara',tag:'飛機與老街',intro:'航空科學博物館玩模擬機、看跑道，成田山公園餵魚看紅葉，表參道吃鰻魚飯，搭 JR 去佐原老街。',sourceIds:[c.papi,c.fishFood,c.number,c.sawaraTrain]},
 'echigo-yuzawa':{cityId:'echigo-yuzawa',tag:'滑雪課',intro:'東京搭新幹線一個多小時到雪國，在石打丸山上中文滑雪課，中午在有暖氣的圓頂帳篷野餐。',sourceIds:[c.yzTrain,c.chinese,c.tent]},
 'kumamoto-aso':{cityId:'kumamoto-aso',tag:'火山與動物',intro:'阿蘇搭直升機看火山、到草千里和中岳火口，再到大分的九州自然動物公園自駕看獅子。',sourceIds:[c.heliPrice,c.cold,c.crater,c.safAgain]},
 hakodate:{cityId:'hakodate',tag:'洋館與五稜郭',intro:'吃 Lucky Pierrot、在舊函館區公會堂陽台看港口、逛元町，跟著導遊走五稜郭、上五稜郭塔。',sourceIds:[c.lp,c.breeze,c.war]},
 toya:{cityId:'toya',tag:'火山與湖',intro:'坐有珠山纜車、到熊牧場餵熊，坐船上洞爺湖中島走森林步道，在白老認識愛努文化。',sourceIds:[c.usu6,c.bearFeed,c.twoHours,c.archery]}};
p.citySummaries=p.citySummaries.filter(s=>!CITY_IDS.includes(s.cityId)).concat(ids.map(id=>summaries[id]));
const sapporoSummary=p.citySummaries.find(s=>s.cityId==='sapporo'),zooLine='冬天另一趟去圓山動物園看北極熊、在千歲玩雪。';
if(sapporoSummary){sapporoSummary.intro=sapporoSummary.intro.replace(zooLine,'');sapporoSummary.sourceIds=stripB3(sapporoSummary.sourceIds);
 if(sapporoAdded.length){sapporoSummary.intro+=zooLine;sapporoSummary.sourceIds.push(c.zooBear,c.nslAgain);}}
const theme={aeromuseum:'hands-on',naritasan:'local-history','ishiuchi-maruyama':'snow','aso-cuddly-dominion':'animals','kyushu-african-safari':'animals','kokaido-motomachi':'local-history',goryokaku:'local-history','nachu-no-mori':'hands-on','showa-shinzan-bear-ranch':'animals',upopoy:'local-history'};
p.placeThemes=p.placeThemes.filter(t=>!CITY_IDS.includes(t.cityId)&&!(t.cityId==='sapporo'&&SAPPORO_PLACES.includes(t.placeId)))
 .concat(cities.flatMap(city=>city.places.filter(pl=>theme[pl.id]).map(pl=>({cityId:city.id,placeId:pl.id,themeIds:[theme[pl.id]]}))))
 .concat(sapporoAdded.map(pl=>({cityId:'sapporo',placeId:pl.id,themeIds:[pl.id==='maruyama-zoo'?'animals':'snow']})));
for(const id of CITY_IDS)delete p.cityEntryLabels[id];
const entry={'narita-sawara':'看成田・佐原攻略','echigo-yuzawa':'看越後湯澤攻略','kumamoto-aso':'看熊本・阿蘇攻略',hakodate:'看函館攻略',toya:'看洞爺湖・白老攻略'};
for(const id of ids)p.cityEntryLabels[id]=entry[id];
const planB3=[has('hakodate')&&'函館元町一天、五稜郭一天；',has('toya')&&'洞爺湖和白老各排一天，中島只有夏季能下船；',has('narita-sawara')&&'成田適合排在回國前，佐原另留半天；',has('echigo-yuzawa')&&'越後湯澤至少兩天滑雪課；',has('kumamoto-aso')&&'阿蘇自駕一整天，九州自然動物公園半天。'].filter(Boolean).join('');
japan.planInfo={...japan.planInfo,paragraphs:[japan.planInfo.paragraphs[0].replace(/函館元町一天.*?(?=下方可分別)/,'').replace('下方可分別',planB3+'下方可分別')],
 sourceIds:[...new Set([...stripB3(japan.planInfo.sourceIds),...(ids.length?[c.parkHour,c.nkHike,c.lastStop,c.threeDays,c.allDay]:[])])]};
const linkSet=(module,links,sourceIds)=>{module.links=module.links.filter(l=>!links.some(x=>x.url===l.url)).concat(links);module.sourceIds=[...new Set([...module.sourceIds,...sourceIds])];};
const videoLinks={'narita-sawara':[{label:'成田周邊：佐原、航空科學博物館與成田山',url:yt(V.na25)},{label:'機長下班的成田一日',url:yt(V.na24)}],'echigo-yuzawa':[{label:'越後湯澤學滑雪（iSKI、雪物嚴選合作）',url:yt(V.yz)}],'kumamoto-aso':[{label:'搭直升機看阿蘇火山',url:yt(V.aso)},{label:'九州自然動物公園自駕',url:yt(V.saf)}],hakodate:[{label:'函館親子兩日遊（觀光單位邀請）',url:yt(V.hk)}],toya:[{label:'洞爺湖與白老（觀光單位邀請）',url:yt(V.ty)}]};
japan.videos.links=japan.videos.links.filter(l=>!Object.values(V).some(id=>l.url===yt(id)));
japan.videos.sourceIds=stripB3(japan.videos.sourceIds);
linkSet(japan.videos,[...ids.flatMap(id=>videoLinks[id]),...(sapporoAdded.length?[{label:'北海道冬天：千歲玩雪與圓山動物園',url:yt(V.sp)}]:[])],[...cities.flatMap(c=>c.videoSourceIds),...(sapporoAdded.length?[v.sp]:[])]);
japan.related.links=japan.related.links.filter(l=>!cities.some(c=>c.path===l.url)&&!CITY_IDS.some(id=>l.url===`/trip/guides/${id}-with-kids/`));
japan.related.sourceIds=stripB3(japan.related.sourceIds);
linkSet(japan.related,cities.map(c=>({label:c.name+'篇',url:c.path})),cities.flatMap(c=>c.videoSourceIds));
const faqs={'narita-sawara':{question:'成田機場附近帶孩子可以玩什麼？',answer:'航空科學博物館看得到跑道、可以玩模擬機；成田山新勝寺和公園離成田站走 10 分鐘；時間多一點可以搭 JR 去佐原老街。',sourceIds:[c.deck,o.nsAccess,c.sawaraTrain]},
 'echigo-yuzawa':{question:'從東京帶孩子去哪裡滑雪最近？',answer:'我們去越後湯澤：東京站搭上越新幹線最短約 80 分鐘，在石打丸山上中文滑雪課，雪具在站前租。',sourceIds:[o.ishAccess,c.chinese,c.rentalWalk]},
 'kumamoto-aso':{question:'熊本阿蘇帶孩子怎麼玩？',answer:'我們自駕：一天在阿蘇看熊、搭直升機、走草千里和中岳火口，另一天到大分的九州自然動物公園自駕看獅子、坐叢林巴士餵動物。',sourceIds:[c.heliPrice,c.allDay,c.safAgain]},
 hakodate:{question:'夏天帶長輩去北海道，函館怎麼排？',answer:'我們 2026 年夏天帶阿婆去，函館大概 23 到 25 度：一天吃 Lucky Pierrot、逛公會堂和元町，一天走五稜郭、上五稜郭塔。',sourceIds:[c.hkTemp,c.lp,c.parkHour]},
 toya:{question:'洞爺湖帶孩子有什麼可以玩？',answer:'坐有珠山纜車上活火山、到昭和新山熊牧場餵熊，夏天坐船上中島走森林步道，晚上看湖上煙火；順路到白老的 Upopoy 認識愛努文化。',sourceIds:[c.usu6,c.bearFeed,c.nkHike,c.fireworks]}};
japan.faq=japan.faq.filter(f=>!Object.values(faqs).some(x=>x.question===f.question)).concat(ids.map(id=>faqs[id]));
// Map: Narita, Echigo-Yuzawa and Aso join the whole-Japan view; Hakodate and Lake Toya join the Hokkaido view.
const gm=japan.geographicMap,whole=gm.views.find(view=>view.id==='japan'),hokkaido=gm.views.find(view=>view.id==='hokkaido');
const pin=(cityId,label,point,sid)=>({cityId,label,point,sourceIds:[sid]});
const wholePins=[...(has('narita-sawara')?[pin('narita-sawara','成田',[140.318056,35.776667],o.geoNarita)]:[]),
 ...(has('echigo-yuzawa')?[pin('echigo-yuzawa','越後湯澤',[138.809444,36.935833],o.geoYuzawa)]:[]),
 ...(has('kumamoto-aso')?[pin('kumamoto-aso','阿蘇',[131.121389,32.952222],o.geoAso)]:[])];
const hokkaidoPins=[...(has('hakodate')?[pin('hakodate','函館',[140.728889,41.768611],o.geoHakodate)]:[]),
 ...(has('toya')?[pin('toya','洞爺湖',[140.856667,42.566111],o.kisenAccess)]:[])];
whole.points=whole.points.filter(pt=>!CITY_IDS.includes(pt.cityId)).concat(wholePins);
whole.note='以主要島嶼與我們走過的北海道、成田、越後湯澤、關西、九州和沖繩北部為中心；部分離島因圖資比例省略。';
hokkaido.points=hokkaido.points.filter(pt=>!CITY_IDS.includes(pt.cityId)).concat(hokkaidoPins);
hokkaido.note='旭川、札幌、函館、洞爺湖，以及七天建議行程經過的小樽與新千歲機場；點地名閱讀攻略。';
gm.sourceIds=[...new Set([...stripB3(gm.sourceIds),...wholePins.map(pt=>pt.sourceIds[0]),...hokkaidoPins.map(pt=>pt.sourceIds[0])])];

pkg.sources=[...sources.values()].filter(s=>!s.id.startsWith('b3-')||JSON.stringify(pkg).includes(`"${s.id}"`));
const bytes=JSON.stringify(pkg,null,2)+'\n';
writeFileSync(pkgPath,bytes);

// Bind the package bytes and city list in the published registration.
const regPath=resolve(root,'trip/data/approved-travel-registration-v1.json');
const reg=JSON.parse(readFileSync(regPath,'utf8'));
const regEntry=reg.packages.find(x=>x.dataPath==='trip/data/japan-approved-travel-v1.json');
regEntry.expectedSha256=createHash('sha256').update(bytes).digest('hex');
regEntry.cityIds=[...pkg.coverage.cityIds];
writeFileSync(regPath,JSON.stringify(reg,null,2)+'\n');
console.log('Japan package:',cities.map(c=>`${c.id} ${c.places.length} places`).join('; '),'; Sapporo +',sapporoAdded.length,'; sha256',regEntry.expectedSha256);

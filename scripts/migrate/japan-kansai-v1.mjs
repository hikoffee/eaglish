// Adds three Kansai guides to trip/data/japan-approved-travel-v1.json (Kingdom
// TRIP-JP-002 batch 2):
//  - /trip/guides/osaka-with-kids/: our winter 2025 Osaka trip with the two boys
//    (DZC6XBy3rd8: USJ, LEGOLAND Discovery Center, Tsutenkaku, Kuromon, Solaniwa;
//    xdl0Gs5EwTs is the same trip from the children's camera, an Insta360
//    partnership video) and the November 2024 family trip with both grandmothers
//    (i9ZZHwEz5Qo: the owl cafe, Dotonbori, Tennoji Zoo).
//  - /trip/guides/kyoto-nara-with-kids/: the same November 2024 trip, kimono and deer
//    in Nara, Kiyomizu-dera and the Sagano Romantic Train (ssCnw_KuFRg).
//  - /trip/guides/awaji-naruto-with-kids/: the same trip, strawberry picking on Awaji
//    and the whirlpools from the Tokushima side of the Naruto Strait (47SmnsCT2Jg).
// The November 2024 trip used a chartered car from 豌豆包車, a partnership; the pages
// say so the way the Yoichi and Sapporo pages disclose hosted or partner experiences.
// What only the videos show is written as that year's experience; current prices,
// hours and rules are only what the official pages said on 2026-12-03 (Kingdom
// results/TRIP-JP-002/official-facts-batch2.md). Segments and quotes:
// results/TRIP-JP-002/<videoId>/{segments,evidence-quotes}.md.
// Photos are the frames in trip/data/japan-kansai-frames-v1.json (run
// japan-kansai-frames-v1.mjs first). A place with no frame of its own is left out.
// Run after japan-fukuoka-okinawa-v1.mjs: it removes what it added before re-adding
// it, then rewrites the Japan country page text for every guide in the package and
// binds the package bytes in the registration.
// Run: node scripts/migrate/japan-kansai-v1.mjs
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {root,publishedVariants} from './legacy-approved-helpers.mjs';

const pkgPath=resolve(root,'trip/data/japan-approved-travel-v1.json');
const pkg=JSON.parse(readFileSync(pkgPath,'utf8'));
const manifest=JSON.parse(readFileSync(resolve(root,'trip/data/japan-kansai-frames-v1.json'),'utf8'));
const checkedOn='2026-12-03',updatedOn='2026-12-03';
const CITY_IDS=['osaka','kyoto-nara','awaji-naruto'];

// Start from the package without anything this script added earlier.
const frameIds=new Set(manifest.frames.map(f=>f.assetId));
pkg.sources=pkg.sources.filter(s=>!s.id.startsWith('ks-'));
pkg.assets=pkg.assets.filter(a=>!frameIds.has(a.assetId)&&!a.assetId.startsWith('jp-ks-'));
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

const V={ow:'DZC6XBy3rd8',oc:'xdl0Gs5EwTs',of:'i9ZZHwEz5Qo',nk:'ssCnw_KuFRg',an:'47SmnsCT2Jg'};
const v={
 ow:video('ks-v-ow',V.ow,'大阪冬天：USJ、LEGOLAND、通天閣、黑門市場與空庭溫泉（2025）'),
 oc:video('ks-v-oc',V.oc,'小孩視角的大阪環球影城（2025，Insta360 合作影片）'),
 of:video('ks-v-of',V.of,'大阪家族旅行：貓頭鷹咖啡廳、道頓堀與天王寺動物園（2024，豌豆包車合作）'),
 nk:video('ks-v-nk',V.nk,'奈良穿和服餵鹿、清水寺與嵯峨野小火車（2024，豌豆包車合作）'),
 an:video('ks-v-an',V.an,'淡路島採草莓與鳴門漩渦觀潮船（2024，豌豆包車合作）')
};
const c={
 // DZC6XBy3rd8 — Osaka in winter 2025
 hotel:clip('ks-c-hotel',V.ow,12,'環球影城旁的飯店住兩晚'),
 hotelEnd:clip('ks-c-hotel-end',V.ow,580,'住園區旁，可以玩到最後再回房'),
 cityWalk:clip('ks-c-citywalk',V.ow,146,'從市區搭電車，經 CityWalk 走進 USJ'),
 hamburg:clip('ks-c-hamburg',V.ow,159,'CityWalk 吃漢堡排'),
 usj2018:clip('ks-c-usj-2018',V.ow,221,'上次來 USJ 是 2018 年'),
 band:clip('ks-c-band',V.ow,334,'替孩子買互動手環'),
 kart:clip('ks-c-kart',V.ow,370,'在熙身高不夠，不能搭庫巴的設施'),
 childSwitch:clip('ks-c-child-switch',V.ow,378,'拿單子讓爸媽輪流陪在恩搭'),
 usjHours:clip('ks-c-usj-hours',V.ow,534,'10 點半到、11 點入園、玩到晚上 7 點'),
 usjFood:clip('ks-c-usj-food',V.ow,600,'園內吃東西太貴'),
 pass:clip('ks-c-pass',V.ow,637,'在 KLOOK 買周遊券，一人 641 台幣'),
 passItems:clip('ks-c-pass-items',V.ow,844,'一張券用在 LEGOLAND、遊船和車票'),
 vr:clip('ks-c-vr',V.ow,667,'LEGOLAND 的 VR 另外付費'),
 legoKids:clip('ks-c-lego-kids',V.ow,687,'LEGOLAND 是小孩開心'),
 legoTime:clip('ks-c-lego-time',V.ow,696,'在 LEGOLAND 待了兩個半小時'),
 snow:clip('ks-c-snow',V.ow,706,'難得遇到大阪下雪'),
 airbnbWalk:clip('ks-c-airbnb-walk',V.ow,720,'Airbnb 離地鐵站要走 20 分鐘'),
 boat:clip('ks-c-boat',V.ow,768,'遊船廣播只有日文和韓文'),
 boatToilet:clip('ks-c-boat-toilet',V.ow,792,'船上的廁所很小'),
 yakiniku:clip('ks-c-yakiniku',V.ow,854,'來日本就是要吃燒肉'),
 taxi:clip('ks-c-taxi',V.ow,1030,'住的地方不方便，這幾天都搭計程車'),
 tsuPass:clip('ks-c-tsu-pass',V.ow,1038,'周遊券只到中間的展望台'),
 tsuShort:clip('ks-c-tsu-short',V.ow,1074,'待在塔裡最短的一次'),
 tsuSlide:clip('ks-c-tsu-slide',V.ow,1124,'這裡比較適合來溜滑梯'),
 tsuRule:clip('ks-c-tsu-rule',V.ow,1136,'孕婦不能坐、孩子身高不夠'),
 kuroSnow:clip('ks-c-kuro-snow',V.ow,1149,'到黑門市場時開始飄雪'),
 kuroCash:clip('ks-c-kuro-cash',V.ow,1160,'七年前來黑門市場都要付現'),
 paypay:clip('ks-c-paypay',V.ow,1174,'現在很多店可以用 PayPay'),
 tofu:clip('ks-c-tofu',V.ow,1191,'有名的豆漿豆腐店只收現金'),
 daifuku70:clip('ks-c-daifuku-70',V.ow,1238,'70 年老店的草莓大福'),
 crab:clip('ks-c-crab',V.ow,1331,'一口螃蟹大概 500 日圓'),
 sanpei:clip('ks-c-sanpei',V.ow,1371,'黑門三平的海產店'),
 weekday:clip('ks-c-weekday',V.ow,1382,'平日去，不用排隊就坐進去'),
 kuroSpend:clip('ks-c-kuro-spend',V.ow,1399,'在黑門市場花了兩萬日圓'),
 yukata:clip('ks-c-yukata',V.ow,1417,'空庭溫泉進門換浴衣'),
 privateBath:clip('ks-c-private-bath',V.ow,1442,'家庭湯那天已經約滿'),
 lockers:clip('ks-c-lockers',V.ow,1470,'浴場沒有更衣間，在置物櫃前換'),
 ganban:clip('ks-c-ganban',V.ow,1483,'岩盤浴、按摩和露天浴池'),
 onsenKids:clip('ks-c-onsen-kids',V.ow,1653,'孩子說泡溫泉很熱、很喜歡'),
 onsenHard:clip('ks-c-onsen-hard',V.ow,1661,'帶小孩泡湯很難放鬆'),
 solSpend:clip('ks-c-sol-spend',V.ow,1712,'館內花了 9,200 日圓'),
 solPass:clip('ks-c-sol-pass',V.ow,1722,'空庭溫泉也用周遊券入場'),
 solLate:clip('ks-c-sol-late',V.ow,1725,'從下午待到晚上，越晚越多人'),
 solTip:clip('ks-c-sol-tip',V.ow,1735,'玩完 USJ、LEGOLAND 再來泡湯'),
 // xdl0Gs5EwTs — same trip, the children's camera (Insta360 partnership video)
 transfer:clip('ks-c-transfer',V.oc,167,'行李多，叫了機場接送'),
 wind:clip('ks-c-wind',V.oc,255,'USJ 那天風很大、很冷'),
 usjRain:clip('ks-c-usj-rain',V.oc,491,'下午開始下雨'),
 waterworld:clip('ks-c-waterworld',V.oc,521,'趕去看水世界表演'),
 sad:clip('ks-c-sad',V.oc,556,'有人沒看到想看的，心情不好'),
 quiet:clip('ks-c-quiet',V.oc,854,'在日本公共場合要注意音量'),
 // i9ZZHwEz5Qo — November 2024 family trip in Osaka (豌豆包車 partnership)
 charter:clip('ks-c-charter',V.of,28,'長輩多，我們就包車'),
 bigCar:clip('ks-c-big-car',V.of,48,'人多行李多，車子超大'),
 trains:clip('ks-c-trains',V.of,64,'平常是拖行李擠電車'),
 birthday:clip('ks-c-birthday',V.of,89,'為了替孩子過生日來吃草莓'),
 owlHour:clip('ks-c-owl-hour',V.of,181,'貓頭鷹咖啡廳以一小時計'),
 owlSoft:clip('ks-c-owl-soft',V.of,223,'貓頭鷹的毛好軟'),
 owlFood:clip('ks-c-owl-food',V.of,340,'店員說餵的是鳥肉'),
 owlRush:clip('ks-c-owl-rush',V.of,367,'一家人一小時有點趕'),
 owlPrice:clip('ks-c-owl-price',V.of,395,'一小時 2,800 日圓，含讓貓頭鷹停在身上'),
 owlValue:clip('ks-c-owl-value',V.of,406,'爸媽一個覺得貴，一個覺得值得'),
 dotonbori:clip('ks-c-dotonbori',V.of,437,'到道頓堀當觀光客'),
 berries:clip('ks-c-berries',V.of,451,'大阪街上的草莓比東京便宜'),
 daifuku:clip('ks-c-daifuku',V.of,496,'草莓冰淇淋和草莓大福'),
 sour:clip('ks-c-sour',V.of,528,'冰淇淋上的草莓還是酸的'),
 airbnb:clip('ks-c-airbnb',V.of,676,'整棟三層樓、五間房各有廁所'),
 konbini:clip('ks-c-konbini',V.of,804,'便利商店一千日圓購物遊戲'),
 zoo:clip('ks-c-zoo',V.of,862,'早上動物園給孩子，下午給大人'),
 zooName:clip('ks-c-zoo-name',V.of,885,'天王寺動物園有北極熊'),
 rhino:clip('ks-c-rhino',V.of,956,'動物園的犀牛'),
 zooSmall:clip('ks-c-zoo-small',V.of,1032,'一般的小型動物園'),
 charterWhat:clip('ks-c-charter-what',V.of,1204,'豌豆包車：機場接送和全日本包車'),
 charterCost:clip('ks-c-charter-cost',V.of,1227,'人多時平均下來跟租車加油差不多'),
 shopping:clip('ks-c-shopping',V.of,1436,'長輩一直逛街'),
 // ssCnw_KuFRg — Nara and Kyoto, same trip
 naraWhy:clip('ks-c-nara-why',V.nk,0,'在奈良換和服人比較少'),
 kimonoPrice:clip('ks-c-kimono-price',V.nk,181,'六個人租和服約台幣一萬二'),
 kimonoTime:clip('ks-c-kimono-time',V.nk,328,'從 10 點換到 12 點'),
 hungry:clip('ks-c-hungry',V.nk,345,'換完孩子已經喊餓'),
 insurance:clip('ks-c-insurance',V.nk,451,'和服加保險 550 日圓'),
 bitten:clip('ks-c-bitten',V.nk,584,'2018 年被鹿咬屁股'),
 poop:clip('ks-c-poop',V.nk,690,'地上很多鹿大便'),
 tired:clip('ks-c-tired',V.nk,701,'餵完鹿孩子累了'),
 farBack:clip('ks-c-far-back',V.nk,731,'走不回和服店，改坐包車'),
 senbei:clip('ks-c-senbei',V.nk,742,'買了鹿餅，鹿就圍上來'),
 obi:clip('ks-c-obi',V.nk,786,'和服至少綁了五條帶子'),
 drive:clip('ks-c-drive',V.nk,905,'早上 9 點出發，開到京都一小時多'),
 charterFar:clip('ks-c-charter-far',V.nk,922,'包車適合去遠的地方'),
 kiyoCrowd:clip('ks-c-kiyo-crowd',V.nk,1041,'人山人海的清水寺'),
 kiyoKimono:clip('ks-c-kiyo-kimono',V.nk,1078,'在奈良穿和服是對的'),
 kiyoOk:clip('ks-c-kiyo-ok',V.nk,1129,'清水寺來第三次就覺得還好'),
 card:clip('ks-c-card',V.nk,1215,'刷卡或用 PayPay'),
 kiyoRain:clip('ks-c-kiyo-rain',V.nk,1258,'吃午餐時開始下雨'),
 kiyoEat:clip('ks-c-kiyo-eat',V.nk,1288,'在參道的店裡悠閒吃飯'),
 repair:clip('ks-c-repair',V.nk,1403,'2018 年來時清水寺在整修'),
 dango:clip('ks-c-dango',V.nk,1411,'參道上吃丸子'),
 toKameoka:clip('ks-c-to-kameoka',V.nk,1499,'再一小時多的車程'),
 pickup:clip('ks-c-pickup',V.nk,1516,'司機到下車的站接我們，直接去機場'),
 mist:clip('ks-c-mist',V.nk,1525,'陰天起霧下小雨'),
 booking:clip('ks-c-booking',V.nk,1597,'小火車一定要先訂票'),
 release:clip('ks-c-release',V.nk,1607,'前一晚釋票才搶到'),
 pairs:clip('ks-c-pairs',V.nk,1654,'站務要大家兩兩排隊'),
 kix:clip('ks-c-kix',V.nk,1779,'關西機場安檢和海關都很快'),
 // 47SmnsCT2Jg — Awaji and Naruto, same trip
 awajiDrive:clip('ks-c-awaji-drive',V.an,38,'淡路島離大阪兩小時車程'),
 awajiOnly:clip('ks-c-awaji-only',V.an,120,'大阪一帶只有這間 11 月就開'),
 awajiCall:clip('ks-c-awaji-call',V.an,125,'台灣查不到，到了才打電話確認'),
 awajiPrice:clip('ks-c-awaji-price',V.an,157,'孩子和大人分開計價'),
 awajiFew:clip('ks-c-awaji-few',V.an,204,'草莓量沒有很多'),
 awajiKinds:clip('ks-c-awaji-kinds',V.an,208,'每區都標了品種'),
 awajiSweet:clip('ks-c-awaji-sweet',V.an,224,'好甜，比台灣的好吃'),
 awajiWater:clip('ks-c-awaji-water',V.an,243,'有水可以洗草莓'),
 awajiWash:clip('ks-c-awaji-wash',V.an,380,'婆婆說下次只去有水洗的'),
 awajiCrisp:clip('ks-c-awaji-crisp',V.an,401,'有一種草莓很脆'),
 awajiDaifuku:clip('ks-c-awaji-daifuku',V.an,491,'草莓大福 500 日圓'),
 narutoName:clip('ks-c-naruto-name',V.an,562,'火影忍者漩渦鳴人的名字由來'),
 waypoint:clip('ks-c-waypoint',V.an,634,'飛關西機場的航點叫 Naruto'),
 basin:clip('ks-c-basin',V.an,660,'漩渦就像臉盆拔掉塞子'),
 order:clip('ks-c-order',V.an,668,'先看紀念館，再上橋，再搭船'),
 tide:clip('ks-c-tide',V.an,689,'這次是中潮，不是大潮'),
 little:clip('ks-c-little',V.an,705,'橋上只看到一點點漩渦'),
 shake:clip('ks-c-shake',V.an,813,'步道在車道下面會震'),
 longWalk:clip('ks-c-long-walk',V.an,835,'走了很長一段路'),
 kidsTired:clip('ks-c-kids-tired',V.an,850,'兩個孩子走累了'),
 boatPay:clip('ks-c-boat-pay',V.an,884,'先預約、現場付款，我們 2024 年全家一共 14,400 日圓'),
 noisy:clip('ks-c-noisy',V.an,964,'船很吵，但速度很快'),
 hot:clip('ks-c-hot',V.an,975,'船艙悶熱，穿太多'),
 ninja:clip('ks-c-ninja',V.an,1033,'忍者村還要再開 50 幾分鐘'),
 ninjaCost:clip('ks-c-ninja-cost',V.an,1046,'門票 600 多台幣、設施另付，所以沒去')
};
const o={
 usjTop:official('ks-o-usj-top','https://www.usj.co.jp/web/ja/jp','日本環球影城 首頁（當日營業時間）'),
 usjTicket:official('ks-o-usj-ticket','https://store.usj.co.jp/ja/jp/c/ticket','日本環球影城 WEB 票券'),
 usjSwitch:official('ks-o-usj-switch','https://www.usj.co.jp/web/ja/jp/attractions/how-to-fun/child-switch','日本環球影城 Child Switch'),
 usjKart:official('ks-o-usj-kart','https://www.usj.co.jp/web/ja/jp/attractions/mario-kart-koopas-challenge','瑪利歐賽車～庫巴的挑戰書～'),
 usjKids:official('ks-o-usj-kids','https://www.usj.co.jp/web/ja/jp/service-guide/children','日本環球影城 帶孩子的服務'),
 hotel:official('ks-o-hotel','https://universalport.orixhotelsandresorts.com/','Hotel Universal Port'),
 ucw:official('ks-o-ucw','https://ucw.jp/about/access/','Universal CityWalk Osaka 交通'),
 ucwHours:official('ks-o-ucw-hours','https://ucw.jp/','Universal CityWalk Osaka 營業時間'),
 ldcTicket:official('ks-o-ldc-ticket','https://www.legolanddiscoverycenter.com/osaka/tickets-passes/','LEGOLAND Discovery Center 大阪 票券'),
 ldcAccess:official('ks-o-ldc-access','https://www.legolanddiscoverycenter.com/osaka/plan/before-you-visit/how-to-get-here/','LEGOLAND Discovery Center 大阪 交通'),
 ldcTop:official('ks-o-ldc-top','https://www.legolanddiscoverycenter.com/osaka/','LEGOLAND Discovery Center 大阪 首頁'),
 tsuHours:official('ks-o-tsu-hours','https://www.tsutenkaku.co.jp/annai/index.html','通天閣 營業時間與票價'),
 tsuSlider:official('ks-o-tsu-slider','https://www.tsutenkaku.co.jp/tour/tower-slider.html','通天閣 TOWER SLIDER'),
 tsuParadise:official('ks-o-tsu-paradise','https://www.tsutenkaku.co.jp/tour/tenbo-paradise.html','通天閣 特別戶外展望台'),
 tsuAccess:official('ks-o-tsu-access','https://www.tsutenkaku.co.jp/access/index.html','通天閣 交通'),
 kuromon:official('ks-o-kuromon','https://osaka-info.jp/spot/kuromon-market/','黑門市場（大阪觀光局 OSAKA-INFO）'),
 solPrice:official('ks-o-sol-price','https://solaniwa.com/price/','空庭溫泉 營業時間與入館料'),
 solPrivate:official('ks-o-sol-private','https://solaniwa.com/explore/private_bath/','空庭溫泉 包場露天浴池'),
 solAccess:official('ks-o-sol-access','https://solaniwa.com/access/','空庭溫泉 交通'),
 owlUse:official('ks-o-owl-use','https://chouette1.jp/use/','Chouette 貓頭鷹咖啡廳 利用方法'),
 owlTop:official('ks-o-owl-top','https://chouette1.jp/','Chouette 貓頭鷹咖啡廳 首頁與交通'),
 owlHours:official('ks-o-owl-hours','https://chouette1.jp/blog/2025/05/23309/','Chouette 貓頭鷹咖啡廳 營業時間'),
 zoo:official('ks-o-zoo','https://www.tennojizoo.jp/info/outline/','天王寺動物園 入園料、營業時間與交通'),
 nara:official('ks-o-nara-deer','https://www.pref.nara.lg.jp/site/park/1232.html','奈良公園 與鹿相處的注意事項'),
 kiyo:official('ks-o-kiyo','https://www.kiyomizudera.or.jp/access.php','清水寺 拜觀時間與交通'),
 sgTicket:official('ks-o-sg-ticket','https://www.sagano-kanko.co.jp/ticket','嵯峨野觀光鐵道 票價'),
 sgFaq:official('ks-o-sg-faq','https://www.sagano-kanko.co.jp/faq','嵯峨野觀光鐵道 常見問題'),
 sgAbout:official('ks-o-sg-about','https://www.sagano-kanko.co.jp/about','嵯峨野觀光鐵道 介紹'),
 uzTop:official('ks-o-uz-top','https://www.uzunomichi.jp/','渦の道 首頁'),
 uzGuide:official('ks-o-uz-guide','https://www.uzunomichi.jp/usage-guide-uzu-no-michi/','渦の道 營業時間與入場料'),
 uzAccess:official('ks-o-uz-access','https://www.uzunomichi.jp/access/','渦の道 交通'),
 eddy:official('ks-o-eddy','https://www.uzunomichi.jp/eddy/','大鳴門橋架橋記念館 Eddy'),
 boatFare:official('ks-o-boat-fare','https://www.uzusio.com/geton/','鳴門觀潮船 時刻表與票價'),
 boatBook:official('ks-o-boat-book','https://www.uzusio.com/yoyaku/','鳴門觀潮船 預約'),
 boatAccess:official('ks-o-boat-access','https://www.uzusio.com/access/','鳴門觀潮船 交通'),
 geoOsaka:official('ks-o-geo-osaka','https://www.city.osaka.lg.jp/','大阪市 官方網站'),
 geoKyoto:official('ks-o-geo-kyoto','https://www.city.kyoto.lg.jp/','京都市 官方網站'),
 geoNara:official('ks-o-geo-nara','https://www.city.nara.lg.jp/','奈良市 官方網站'),
 geoNaruto:official('ks-o-geo-naruto','https://www.city.naruto.tokushima.jp/','鳴門市 官方網站')
};
const kindOf=ids=>ids.every(id=>sources.get(id).kind==='official')?'source_based':ids.some(id=>sources.get(id).kind==='official')?'source_based_and_experience':'experience';
const fact=(label,value,sourceIds)=>({label,value,sourceIds,kind:kindOf(sourceIds),checkedOn});
const facts=([what,play,arrival,duration,availability,conditions])=>({
 what:fact('是什麼',...what),play:fact('怎麼玩',...play),arrival:fact('交通',...arrival),
 duration:fact('建議停留',...duration),availability:fact('營業／場次',...availability),conditions:fact('雨天與天候',...conditions)});

// Frames → assets (lineage: the delivered 1920px frame and its crop box).
const frames=manifest.frames;
const assets=frames.map(f=>{
 const sid=add({id:'ks-frame-'+f.assetId.replace(/^jp-ks-/,''),kind:'youtube',url:`${yt(f.video)}&t=${Math.floor(f.seconds)}s`,label:f.caption,rights:'鷹式一家自有影片畫格。'});
 const variants=publishedVariants(f.assetId),master=variants.at(-1);
 const box=f.crop||{x:0,y:0,width:f.sourceWidth,height:f.sourceHeight};
 return {assetId:f.assetId,width:master.width,height:master.height,alt:f.alt,caption:f.caption,focalPoint:[50,50],sourceIds:[sid],variants,
  lineage:{sourceSha256:f.sourceSha256,sourceWidth:f.sourceWidth,sourceHeight:f.sourceHeight,kind:'video-frame',activePicture:box,pts:Math.round(f.seconds*90000),timebase:'1/90000'}};
});
const pics=key=>frames.filter(f=>f.place===key).map(f=>f.assetId).slice(0,3);
const story=(paragraphs,sourceIds)=>({title:'我們這次怎麼玩',text:paragraphs.join(''),paragraphs,sourceIds});
const place=p=>({...p,images:pics(p.id),sourceIds:[...new Set([...Object.values(p.facts).flatMap(f=>f.sourceIds),...p.story.sourceIds])]});
const withImages=(module,key)=>pics(key).length?{...module,images:pics(key)}:module;
const disclosure='本文的豌豆包車為合作體驗；大阪環球影城的小孩視角影片是 Insta360 合作影片。';

// ---------- Osaka ----------
const osakaPlaces=[
 place({id:'usj',stableId:'jp-osaka-usj',title:'日本環球影城 USJ：手環、Child Switch 與水世界',locality:'大阪市此花區',
  paragraphs:['日本環球影城在大阪灣邊，從大阪站搭 JR 直通列車約 10 分鐘到 Universal City 站，出站走過 Universal CityWalk 就到入口。2025 年冬天我們住園區旁的飯店，第一天就進園。',
   '這次最常用的兩樣東西：超級任天堂世界的互動手環，和 Child Switch。在熙身高不夠，不能搭瑪利歐賽車，工作人員給我們一張單子，爸爸媽媽輪流陪在恩搭，不用重新排隊。'],
  facts:facts([
   ['大阪的主題樂園，有超級任天堂世界、哈利波特、小小兵等區域。',[o.usjSwitch,c.usj2018]],
   ['替孩子買互動手環，在超級任天堂世界到處打卡；遇到身高不夠的設施就用 Child Switch。我們也看了水世界表演。',[c.band,c.childSwitch,c.waterworld,o.usjSwitch]],
   ['CityWalk 官網寫 JR 大阪站到 Universal City 站直通列車約 10 分鐘，出站經 CityWalk 走進園區。我們住旁邊的 Hotel Universal Port，官網寫走到 USJ 約 4 分鐘。',[o.ucw,o.hotel,c.cityWalk]],
   ['我們 10 點半到，11 點入園，一直玩到晚上 7 點。',[c.usjHours]],
   ['營業時間每天不同，12 月 3 日官網寫 9:00–22:00。1 日券依入園日變動，大人 8,400 日圓起。瑪利歐賽車要 122 公分以上，有中學生以上的人陪同是 107 公分以上；進超級任天堂世界有時要先買區域入場確約券，或當天用 App 抽整理券。',[o.usjTop,o.usjTicket,o.usjKart]],
   ['大部分在戶外。我們那天風很大、很冷，下午還下了雨。園內有家庭服務室可以餵奶、換尿布；官網寫可以租嬰兒車，一台 1,100 日圓（1–48 個月）。',[c.wind,c.usjRain,o.usjKids]]]),
  story:story(['上次來 USJ 是 2018 年，這次是兩個兒子第一次來，一進園就仰頭看。',
   '在熙太矮，不能坐庫巴的瑪利歐賽車，我們拿 Child Switch 的單子，第一趟媽媽陪在恩，第二趟換爸爸，在熙在外面等。我們覺得手環很必備，園區很多地方都要用手環互動。',
   '下午看完小小兵，大家趕去看水世界表演，有人沒看到自己想看的，心情不好了一陣子。園內吃東西真的很貴，我們一直在想要不要出去吃；住園區旁的好處就是可以玩到最後一刻，再直接回飯店。'],[c.usj2018,c.kart,c.childSwitch,c.band,c.waterworld,c.sad,c.usjFood,c.hotelEnd]),
  links:[{label:'日本環球影城 Child Switch',url:'https://www.usj.co.jp/web/ja/jp/attractions/how-to-fun/child-switch'},{label:'瑪利歐賽車 身高限制',url:'https://www.usj.co.jp/web/ja/jp/attractions/mario-kart-koopas-challenge'}]}),
 place({id:'legoland-discovery-center-osaka',stableId:'jp-osaka-legoland-discovery-center',title:'LEGOLAND Discovery Center 大阪：下雪天的室內樂高館',locality:'大阪市港區（天保山）',
  paragraphs:['LEGOLAND Discovery Center 大阪在天保山 Marketplace 3 樓，是室內的樂高樂園，有樂高城市遊戲區、迷你樂園、4D 電影和遊樂設施。第二天早上我們從 USJ 那邊過來。',
   '這裡規定大人和孩子要一起入場，只有大人或只有孩子都不行。孩子在裡面玩，我們在旁邊找位子坐，竟然把工作處理完了。'],
  facts:facts([
   ['天保山 Marketplace 3 樓的室內樂高館。',[o.ldcAccess]],
   ['孩子在樂高區玩、坐設施；VR 賽車另外付費。',[c.vr,c.legoKids,o.ldcTicket]],
   ['官網寫 Osaka Metro 大阪港站走 5 分鐘，也可以從 JR Universal City 站搭渡輪約 10 分鐘。',[o.ldcAccess]],
   ['我們待了兩個半小時。官網寫週末假日人多時，使用時間最多約 3 小時。',[c.legoTime,o.ldcTicket]],
   ['日期時段指定票 2,900–3,300 日圓（變動票價），3 歲以上收費，前一天以前買比較便宜；12 月 3 日官網寫營業 10:00–18:00。只有 16 歲以上的大人、或只有 15 歲以下的孩子，都不能入場。VR 一人 800 日圓，身高未滿 100 公分不能坐，平日 11:00–16:00、週末假日 11:00–17:00。',[o.ldcTicket,o.ldcTop]],
   ['全在室內。我們去那天大阪下雪，正好排在這天。',[c.snow,o.ldcAccess]]]),
  story:story(['這天我們用在 KLOOK 買的周遊券換票。我們 2025 年玩的 VR 是一人 800 日圓。',
   'LEGOLAND 真的是小孩開心，大人就是在旁邊等。我們在裡面待了兩個半小時，出來才發現外面在下雪，大阪很難得下雪。'],[c.pass,c.vr,c.legoKids,c.legoTime,c.snow]),
  links:[{label:'LEGOLAND Discovery Center 大阪 票券',url:'https://www.legolanddiscoverycenter.com/osaka/tickets-passes/'},{label:'LEGOLAND Discovery Center 大阪 交通',url:'https://www.legolanddiscoverycenter.com/osaka/plan/before-you-visit/how-to-get-here/'}]}),
 place({id:'tsutenkaku',stableId:'jp-osaka-tsutenkaku',title:'通天閣：Billiken 與塔外的溜滑梯',locality:'大阪市浪速區（新世界）',
  paragraphs:['通天閣在新世界，是大阪的老展望塔。塔裡有福神 Billiken，展望台可以看大阪市區；3 樓還有一條繞著塔滑到地下 1 樓的溜滑梯 TOWER SLIDER。',
   '我們用周遊券換票，只能上一般展望台，最上面的戶外展望台要另外買。老實說只參觀有點小失望，這裡比較適合來坐溜滑梯。'],
  facts:facts([
   ['新世界的展望塔，有一般展望台、戶外的特別展望台和溜滑梯 TOWER SLIDER。',[o.tsuHours,o.tsuSlider,o.tsuParadise]],
   ['上展望台看市區、找 Billiken；身高夠的孩子可以坐 TOWER SLIDER，官網寫全長 60 公尺、約 10 秒滑到地下 1 樓。',[o.tsuSlider,c.tsuSlide]],
   ['官網寫 Osaka Metro 惠美須町站 3 號出口走 3 分鐘、動物園前站 1 號出口 6 分鐘，JR 新今宮站 6 分鐘；沒有停車場。我們住的地方不方便，搭計程車去。',[o.tsuAccess,c.taxi]],
   ['我們上去看完很快就下來，是我們在展望塔待最短的一次。',[c.tsuShort]],
   ['一般展望台多為 9:00 或 9:30 到 21:45（最後入場 21:15），採入場時間預約制，周遊券要當天到窗口預約時間。一般展望台大人（15 歲以上）1,500 日圓、5–14 歲 800 日圓，12/30–1/3 較貴；戶外展望台只賣和一般展望台的套票。TOWER SLIDER 大人 1,100、7–14 歲 600 日圓，展望台另計。',[o.tsuHours,o.tsuParadise,o.tsuSlider]],
   ['TOWER SLIDER 不能坐的有：6 歲以下、身高未滿 120 公分、懷孕中；7–12 歲要 18 歲以上的家長同行。戶外展望台雨天、強風、濃霧可能關閉。',[o.tsuSlider,o.tsuParadise]]]),
  story:story(['這是第四天。我們透過周遊券換的票只到中間那層，展望台看出去孩子說「沒有很高啊」。平常我們去展望塔，常會在塔裡的咖啡店帶孩子休息、看風景，這次很快就逛完。',
   '溜滑梯我們這趟都沒人坐：媽媽懷孕不能坐，孩子身高也不夠。看別人滑下來都很開心。'],[c.tsuPass,c.tsuShort,c.tsuSlide,c.tsuRule]),
  links:[{label:'通天閣 營業時間與票價',url:'https://www.tsutenkaku.co.jp/annai/index.html'},{label:'TOWER SLIDER',url:'https://www.tsutenkaku.co.jp/tour/tower-slider.html'}]}),
 place({id:'kuromon-market',stableId:'jp-osaka-kuromon-market',title:'黑門市場：海鮮丼、草莓大福與只收現金的老店',locality:'大阪市中央區（日本橋）',
  paragraphs:['黑門市場是從江戶時代後期就有的市場，大阪觀光局的介紹寫，從千日前往南約 580 公尺、大概 150 間店，以鮮魚和河豚店多出名。',
   '七年前我們來的時候幾乎都要付現，這次很多店可以用 PayPay；不過有幾間老店還是只收現金，身上帶一點日圓比較安心。'],
  facts:facts([
   ['大阪的老市場，約 150 間店，賣鮮魚、水果和熟食。',[o.kuromon]],
   ['邊走邊吃：海鮮、草莓大福、豆漿，再找一間海產店坐下來吃海鮮丼。',[c.daifuku70,c.tofu,c.sanpei]],
   ['官網寫 Osaka Metro 千日前線日本橋站下車就到。我們從通天閣搭計程車過去。',[o.kuromon,c.taxi]],
   ['我們中午到，吃到下午才離開。',[c.kuroSnow,c.kuroSpend]],
   ['營業時間和公休日各店不同。',[o.kuromon]],
   ['我們去那天開始飄雪，邊走邊吃要注意保暖。',[c.kuroSnow]]]),
  story:story(['我們到的時候開始飄雪。市場裡很有名的豆漿豆腐店門口寫著只收現金；另一間 70 年的老店賣草莓大福。',
   '海鮮試吃一口就要大概 500 日圓，吃得好心痛。最後我們走進黑門三平，裡面的海產店後面有座位，那天是平日，不用排隊就坐進去。吃完一算，在黑門市場已經花了兩萬日圓，不是黑門吃，是噴錢吃。'],[c.kuroSnow,c.kuroCash,c.paypay,c.tofu,c.daifuku70,c.crab,c.sanpei,c.weekday,c.kuroSpend]),
  links:[{label:'黑門市場（OSAKA-INFO）',url:'https://osaka-info.jp/spot/kuromon-market/'}]}),
 place({id:'solaniwa-onsen',stableId:'jp-osaka-solaniwa-onsen',title:'空庭溫泉 OSAKA BAY TOWER：換浴衣、泡湯、吃到晚上',locality:'大阪市港區（弁天町）',
  paragraphs:['空庭溫泉在弁天町站旁的 Osaka Bay Tower 裡，是一座溫泉主題館：進門換浴衣，裡面有大浴場、露天浴池、岩盤浴、按摩、小吃街和遊戲。',
   '大浴場男女分開、不穿衣服泡；全家人想一起泡要訂包場浴池，我們那天到的時候已經被約滿了。'],
  facts:facts([
   ['弁天町站旁的溫泉主題館，有大浴場、露天浴池、岩盤浴和小吃街。',[o.solPrice,o.solAccess,c.ganban]],
   ['換浴衣泡湯、吃館內的小吃和甜點、玩遊戲。岩盤浴只限大人。',[c.yukata,c.ganban,o.solPrice]],
   ['官網寫 JR／Osaka Metro 弁天町站直結，大阪站（梅田）搭電車約 10 分鐘。',[o.solAccess]],
   ['我們從下午待到晚上，越晚人越多。',[c.solLate]],
   ['11:00–23:00（最後入館 22:00，大浴場到 22:30）。大人入館料依日期 2,310–3,630 日圓，17:00 以後部分日期較便宜；4 歲到小學生一律 1,320 日圓，未滿 4 歲免費，含毛巾和館內浴衣。包場露天浴池 11:00–22:00，4 人左右的個室 8,800 日圓起／90 分鐘，入館料另計，男女一起用限家人。',[o.solPrice,o.solPrivate]],
   ['全在室內，下雨下雪都可以來。',[c.solTip,o.solAccess]]]),
  story:story(['空庭溫泉也是用周遊券入場。一進去先換浴衣，我們繞了一圈找更衣間，才發現大家都是在置物櫃前直接換。在館內吃草莓大福、玩遊戲、試喝啤酒，吃吃喝喝一共花了 9,200 日圓，約台幣 2,000 元。',
   '泡完湯，在恩說很熱，但很喜歡。爸爸的心得是帶小孩泡湯很難放鬆，孩子在裡面跑來跑去，還差點滑倒。我們的建議是玩完 USJ、LEGOLAND 那幾天，晚上來這裡休息，大人可以輪流去泡。'],[c.solPass,c.lockers,c.solSpend,c.onsenKids,c.onsenHard,c.solTip]),
  links:[{label:'空庭溫泉 營業時間與入館料',url:'https://solaniwa.com/price/'},{label:'空庭溫泉 包場露天浴池',url:'https://solaniwa.com/explore/private_bath/'}]}),
 place({id:'owl-cafe-chouette',stableId:'jp-osaka-owl-cafe-chouette',title:'貓頭鷹咖啡廳 Chouette：摸、餵、讓貓頭鷹停在手上',locality:'大阪市中央區（心齋橋）',
  paragraphs:['Chouette 貓頭鷹咖啡廳 在心齋橋一棟大樓的 2 樓，店裡有很多隻貓頭鷹，可以摸、餵，也可以加價讓貓頭鷹停在手上。2024 年 11 月底帶長輩來大阪的第一天，我們先來這裡。',
   '進門先噴消毒再進觸摸區。官網寫只能摸頭，不能用閃光燈拍照；大行李不能帶進店。'],
  facts:facts([
   ['心齋橋的貓頭鷹咖啡廳，以時間計費。',[o.owlTop,o.owlUse]],
   ['摸貓頭鷹的頭、餵食，加價可以讓貓頭鷹停在手上。',[c.owlSoft,c.owlFood,o.owlUse]],
   ['官網寫長堀橋站約 100 公尺、心齋橋站南 5 號出口 150 公尺。',[o.owlTop]],
   ['我們用一小時，一家大小都想摸、想拍，一小時有點趕。',[c.owlHour,c.owlRush]],
   ['官網寫 2026 年 4 月起是 60 分鐘加一份點餐（500、800、1,000 日圓三種，另計）：觸摸方案大人 2,300、4–12 歲 1,300 日圓，3 歲以下免費；加貓頭鷹停在手上大人 2,600、孩子 1,600 日圓；也有 80 分鐘方案。餵食 300 日圓。2025 年 6 月起閉店 19:30、最後入店 18:30，建議先在官網預約，遲到 10 分鐘就算取消。',[o.owlUse,o.owlHours,o.owlTop]],
   ['全在室內。貓頭鷹可能弄髒衣服，官網建議穿可以弄髒的衣服。',[o.owlUse]]]),
  story:story(['那天清晨 4 點就起床，到大阪後先來看貓頭鷹。摸起來毛好軟，軟到像假的。餵食的時候店員說，夾子上的是鳥肉。',
   '我們 2024 年付的是一小時 2,800 日圓，因為有讓貓頭鷹飛到身上。我們一個覺得有點貴，一個覺得在台灣沒辦法這樣跟貓頭鷹互動，互動這麼多，算便宜。一家人每個人都想輪到，一小時其實很趕。'],[c.owlSoft,c.owlFood,c.owlPrice,c.owlValue,c.owlRush]),
  links:[{label:'Chouette 利用方法與價格',url:'https://chouette1.jp/use/'}]})
];

// ---------- Kyoto and Nara ----------
const kyotoNaraPlaces=[
 place({id:'nara-park-deer',stableId:'jp-nara-park-deer',title:'奈良公園：穿和服餵鹿',locality:'奈良市',
  paragraphs:['奈良公園的鹿是國家天然記念物，可以買鹿仙貝餵。我們這次先在奈良租和服，讓兩兄弟穿著去餵鹿。',
   '奈良縣的官網提醒，鹿是野生動物，可能衝撞、用角頂、咬或踢人，不要讓孩子單獨靠近；除了鹿仙貝不能餵別的東西，手上的塑膠袋和地圖也會被吃。'],
  facts:facts([
   ['奈良公園裡的野生鹿，是國家天然記念物。',[o.nara]],
   ['買鹿仙貝餵鹿、拍照。我們這次全家先租和服再去。',[c.naraWhy,c.senbei,o.nara]],
   ['我們從大阪包車過來，和服店到餵鹿的地方有一段距離，回程走不動就改坐車。',[c.farBack,c.charterFar]],
   ['換和服花了兩個小時，餵鹿、拍照一個多小時，孩子就累了。',[c.kimonoTime,c.tired]],
   ['鹿仙貝以外的食物都不能餵；公園內沒有垃圾桶，垃圾要自己帶走。官網寫春天母鹿、秋天公鹿比較兇。',[o.nara]],
   ['全在戶外。地上很多鹿大便，穿和服要特別小心。',[c.poop]]]),
  story:story(['大部分人都在清水寺一帶換和服，我們選在奈良換，人比較少。全家六個人租和服加起來約台幣一萬二，另外加買了 550 日圓的保險，怕孩子弄髒。店家人手不太夠，從 10 點換到 12 點，換好孩子已經在喊餓。',
   '吃完飯才去餵鹿。爸媽 2018 年初來奈良時，有人被鹿咬過屁股。鹿不會去吃攤子上的鹿仙貝，可是你一付錢拿到手，鹿就圍上來。地上滿滿的鹿大便，穿著和服走路要看地上。和服綁了至少五條帶子，玩一個多小時孩子就說累了。'],[c.naraWhy,c.kimonoPrice,c.insurance,c.kimonoTime,c.hungry,c.bitten,c.senbei,c.poop,c.obi,c.tired]),
  links:[{label:'奈良公園 與鹿相處的注意事項',url:'https://www.pref.nara.lg.jp/site/park/1232.html'}]}),
 place({id:'kiyomizu-dera',stableId:'jp-kyoto-kiyomizu-dera',title:'清水寺：下雨天在參道吃丸子',locality:'京都市東山區',
  paragraphs:['清水寺在京都東山，我們這次是長輩想來看楓葉。最後一天早上 9 點從大阪出發，包車開了一個多小時到京都。',
   '參道上人山人海，很多人穿著和服，我們很慶幸前一天選在奈良穿。中午開始下雨，我們躲進參道上的店裡吃麵、吃丸子。'],
  facts:facts([
   ['京都東山的古寺，參道兩旁是老街和店家。',[o.kiyo,c.kiyoCrowd]],
   ['走參道、參拜、吃丸子；雨天就進店裡坐。',[c.dango,c.kiyoEat]],
   ['官網寫從 JR 京都站搭市巴士 206 或 100 系統到五条坂，走 10 分鐘；境內沒有停車場；上山只有清水坂（仁王門）和茶碗坂兩條路，地圖 App 可能帶錯路。我們包車從大阪過來，約一小時多。',[o.kiyo,c.drive]],
   ['我們上午到，吃完午餐、逛完參道就往嵐山。',[c.kiyoEat,c.toKameoka]],
   ['開門 6:00；閉門平常 18:00，7–8 月 18:30，春、夏、秋的夜間特別拜觀期間延長到 21:30（21:00 停止受理），2026 年秋季是 11/21–11/30。',[o.kiyo]],
   ['大多在戶外，人很多。我們去那天中午開始下雨，在參道的店裡坐著吃飯反而很悠閒。',[c.kiyoCrowd,c.kiyoRain,c.kiyoEat]]]),
  story:story(['爸媽 2018 年初來的時候，清水寺正在整修。這次人超級多，媽媽說清水寺來了三次，就覺得還好了。',
   '吃午餐時開始下雨，坐在店裡吃熱的覺得好幸福。後來又找了一間店吃丸子，很燙，有一點抹茶的甜味。在日本付錢我們都是刷卡或用 PayPay。'],[c.repair,c.kiyoCrowd,c.kiyoOk,c.kiyoRain,c.dango,c.card]),
  links:[{label:'清水寺 拜觀時間與交通',url:'https://www.kiyomizudera.or.jp/access.php'}]}),
 place({id:'sagano-romantic-train',stableId:'jp-kyoto-sagano-romantic-train',title:'嵯峨野小火車：龜岡上車，沿著保津川看楓葉',locality:'京都市右京區・龜岡市',
  paragraphs:['嵯峨野觀光鐵道的小火車在龜岡和嵯峨之間，沿著保津川溪谷開，官網寫單程約 7 公里、約 25 分鐘。我們從清水寺包車到龜岡站上車，坐到嵐山那一頭，司機再到下車的站接我們直接去機場。',
   '這班車一定要先訂票。我們行前一直訂不到，出發前一晚剛好釋出，家人馬上搶到。'],
  facts:facts([
   ['龜岡到嵯峨、沿保津川溪谷的觀光小火車。',[o.sgAbout]],
   ['坐車看溪谷和楓葉。官網寫往嵯峨方向（上行）是 A、B 座位朝前。',[o.sgFaq,c.mist]],
   ['我們從清水寺包車到龜岡站，又開了一個多小時；坐到嵐山那一頭，司機在下車的站接我們。',[c.toKameoka,c.pickup]],
   ['車程約 25 分鐘，加上等車、排隊，抓一個小時。',[o.sgAbout,c.pairs]],
   ['單程均一大人 880 日圓，6–12 歲 440 日圓；1–6 歲的幼兒，官網寫由 6 歲以上的旅客帶一人免費，要坐位置要買兒童票。官網乘車日一個月前的 0:00 開賣，指定席賣完時當天在各站（保津峽站除外）賣立席；前一天 23:59 以前退票免費。紅葉大約 11 月中旬到 12 月上旬。',[o.sgTicket,o.sgFaq]],
   ['5 號車（Rich 號）沒有玻璃窗，下雨會淋濕，車上不能撐傘。我們那天陰天起霧、下小雨。',[o.sgFaq,c.mist]]]),
  story:story(['到龜岡站時是陰天、起霧、下小雨。月台上站務一直請大家兩兩排隊，火車進站再一起過去。',
   '我們訂到的是下午的車，坐到嵐山那一頭，雨越下越大。司機已經在下車的站等我們，上車就直接開去關西機場。'],[c.mist,c.pairs,c.booking,c.release,c.pickup]),
  links:[{label:'嵯峨野觀光鐵道 票價',url:'https://www.sagano-kanko.co.jp/ticket'},{label:'嵯峨野觀光鐵道 常見問題',url:'https://www.sagano-kanko.co.jp/faq'}]})
];

// ---------- Awaji and Naruto ----------
const awajiNarutoPlaces=[
 place({id:'awaji-fruit-farm',stableId:'jp-awaji-fruit-farm',title:'淡路島フルーツ農園：2024 年 11 月底採到的草莓',locality:'兵庫縣淡路島',
  paragraphs:['這天是在熙的生日，他想吃草莓。台灣的草莓季還沒到，我們問了一圈，大阪一帶的草莓園多半 12 月中下旬或 1 月才開，只有淡路島這間 11 月就開了。',
   '溫室裡每一區都標了品種，有水可以洗草莓，也有煉乳。11 月是剛開始的時候，草莓沒有很多，但孩子吃得很開心，我們都覺得比台灣的甜。'],
  facts:facts([
   ['淡路島上的觀光農園，有溫室採草莓。',[c.awajiOnly]],
   ['在溫室裡採草莓吃到飽，每區都標了品種，可以用水洗、沾煉乳。',[c.awajiKinds,c.awajiWater]],
   ['從大阪包車約兩小時。',[c.awajiDrive]],
   ['我們 2024 年是 30 分鐘吃到飽，吃完再買草莓大福。',[c.awajiPrice,c.awajiDaifuku]],
   ['我們在台灣查不到資料、也聯絡不上，到日本才打電話確認有草莓。2024 年 11 月的價目牌：小學生以上 2,500 日圓、2 歲以上 1,800 日圓。',[c.awajiCall,c.awajiPrice]],
   ['在溫室裡採，下雨也可以。',[c.awajiKinds]]]),
  story:story(['我們五個大人、兩個孩子分開計價。草莓量不多，品種倒是很多，其中一種吃起來很脆，像糖果。大家一邊吃一邊說好甜，台灣的比較酸。',
   '溫室裡有水可以洗，婆婆說下次不敢去沒有水洗的草莓園，草莓上總會有一點泥沙。上次在熊本採草莓有給煉乳，這裡也有。最後買了草莓大福，一顆 500 日圓，約台幣 100 多元。'],[c.awajiPrice,c.awajiFew,c.awajiKinds,c.awajiCrisp,c.awajiSweet,c.awajiWater,c.awajiWash,c.awajiDaifuku]),
  links:[]}),
 place({id:'uzu-no-michi',stableId:'jp-tokushima-uzu-no-michi',title:'渦の道：德島鳴門，從大鳴門橋下往下看漩渦',locality:'德島縣鳴門市（鳴門公園）',
  paragraphs:['大鳴門橋連接淡路島和德島縣的鳴門。渦の道在德島這一側，是建在大鳴門橋車道下面的步道，官網寫離海面 45 公尺，走到中間有幾塊玻璃地板，正下方就是鳴門海峽。',
   '入口旁邊是大鳴門橋架橋記念館 Eddy，介紹漩渦怎麼形成、大橋怎麼蓋。我們照這個順序：先看紀念館，再上橋從上面看，最後搭船從船底看。'],
  facts:facts([
   ['德島縣鳴門市鳴門公園內、大鳴門橋下的海上步道。',[o.uzTop,o.uzAccess]],
   ['走到步道中間，從玻璃地板往下看海和漩渦；先去旁邊的 Eddy 看漩渦和大橋的展示。',[o.uzTop,o.eddy,c.order]],
   ['官網寫沒有專用停車場，要停鳴門公園停車場（收費），導航請設「大鳴門橋架橋記念館 Eddy」；高速巴士大阪到鳴門公園口約 2 小時。我們從淡路島包車過橋。',[o.uzAccess,c.charterFar]],
   ['步道來回要走很長一段，孩子走到最後已經累了。',[c.longWalk,c.kidsTired]],
   ['3–9 月 9:00–18:00（入場到 17:30），黃金週和暑假 8:00–19:00；10–2 月 9:00–17:00（入場到 16:30）；3、6、9、12 月的第 2 個週一休館。大人 510、中高生 410、小學生 260 日圓，未滿 6 歲免費；和 Eddy 的共通券大人 900、小學生 400 日圓。',[o.uzGuide]],
   ['漩渦大小看潮汐，官網每天公布最佳時間。步道在車道下面，走起來會震，怕高的人要有心理準備。',[o.uzTop,c.tide,c.shake]]]),
  story:story(['在紀念館裡，爸爸跟孩子講漩渦：就像在臉盆裡拔掉塞子，水一下子轉起來。爸爸是機長，他說飛關西機場的航路上真的有一個航點就叫 Naruto；火影忍者主角漩渦鳴人的名字也是從這裡來的。',
   '我們去那天是中潮，不是大潮，從橋上只看到一點點漩渦。步道在車道正下方，車子開過會震，膽子小的人走起來會怕。來回走了很長一段，兩個孩子最後都說走不動了。'],[c.basin,c.waypoint,c.narutoName,c.tide,c.little,c.shake,c.longWalk,c.kidsTired]),
  links:[{label:'渦の道 營業時間與入場料',url:'https://www.uzunomichi.jp/usage-guide-uzu-no-michi/'},{label:'渦の道 交通',url:'https://www.uzunomichi.jp/access/'}]}),
 place({id:'naruto-whirlpool-boat',stableId:'jp-tokushima-naruto-whirlpool-boat',title:'鳴門觀潮船 Aqua Eddy：從船底的窗戶看漩渦',locality:'德島縣鳴門市（龜浦觀光港）',
  paragraphs:['德島這一側的鳴門觀潮船有兩艘：大船「Wonder Naruto」（わんだーなると），和我們搭的小型水中觀潮船「Aqua Eddy」（アクアエディ）。Aqua Eddy 的展望室在水面下 1 公尺，坐在船底就能從窗戶看海裡的漩渦，再上甲板看浪。',
   '小船要預約。我們 2024 年先預約、到現場才付錢，全家一共 14,400 日圓（含不同年齡的孩子）。'],
  facts:facts([
   ['鳴門海峽的觀潮船，Aqua Eddy 有水面下 1 公尺的水中展望室。',[o.boatFare]],
   ['坐在船底的水中展望室看漩渦，再到甲板看海面。',[o.boatFare,c.noisy]],
   ['官網寫在鳴門公園的龜浦觀光港，有免費停車場，鳴門站開車約 15 分鐘。我們從渦の道那邊過去。',[o.boatAccess,c.order]],
   ['船程約 25 分鐘，我們覺得一下子就結束了。',[o.boatFare,c.noisy]],
   ['Aqua Eddy 大人 2,500、小學生 1,200 日圓，9:15–16:15 每 30 分鐘一班，要預約；網路受理 4 天以後的日期，3 天內要打電話，出航前 10 分鐘到窗口買票。大船 Wonder Naruto 約 30 分鐘、不用預約，大人 2,000、小學生 1,000 日圓。',[o.boatFare,o.boatBook]],
   ['小船比較晃、有樓梯，官網寫行走困難的人不能搭小船。船底艙很悶，冬天別穿太多。',[o.boatBook,c.hot]]]),
  story:story(['上船前兩個孩子已經走到沒力。一進船底的展望室，孩子張大嘴巴看窗外，綠色的海水和白色的泡泡一直捲過去。',
   '船開得很快、很吵，時間其實不長。船底很悶，穿太多會受不了，回程我們寧可站到甲板上吹風。'],[c.kidsTired,c.noisy,c.hot]),
  links:[{label:'鳴門觀潮船 時刻表與票價',url:'https://www.uzusio.com/geton/'},{label:'Aqua Eddy 預約',url:'https://www.uzusio.com/yoyaku/'}]})
];

const ready=list=>list.filter(p=>p.images.length);
const cities=[];
const day=has=>(title,description,stops)=>({title,description,stops:stops.filter(has)});
const route=r=>{const days=r.days.filter(d=>d.stops.length);return {...r,days,sightseeingDays:days.length};};

// Osaka
{
 const places=ready(osakaPlaces),has=id=>places.some(p=>p.id===id),d=day(has);
 const hero=(manifest.hero?.osaka||[]).filter(id=>frameIds.has(id));
 if(places.length&&hero.length===3){
  const chapters=[
   {id:'osaka-winter',title:'2025 年冬天：USJ、LEGOLAND 與新世界',paragraphs:['這趟是一家人自己去，前兩晚住 USJ 旁的飯店，後面幾天住 Airbnb。遇到大阪下雪，室內的 LEGOLAND 和空庭溫泉剛好派上用場。'],sourceIds:[c.hotel,c.snow,c.solTip],placeIds:['usj','legoland-discovery-center-osaka','tsutenkaku','kuromon-market','solaniwa-onsen']},
   {id:'osaka-family',title:'2024 年 11 月：帶兩位阿嬤的大阪',paragraphs:['這趟長輩同行，我們包車。第一天看貓頭鷹、逛道頓堀；另一天早上先帶孩子去天王寺動物園看北極熊和犀牛，下午換大人去逛街。天王寺動物園官網寫 9:30–17:00（入園到 16:00）、週一休園，大人 800 日圓，學齡前免費。'],sourceIds:[c.charter,c.zoo,c.zooName,c.rhino,o.zoo],placeIds:['owl-cafe-chouette']}
  ].map(ch=>({...ch,placeIds:ch.placeIds.filter(has)})).filter(ch=>ch.placeIds.length);
  const short={usj:'日本環球影城','legoland-discovery-center-osaka':'LEGOLAND 大阪',tsutenkaku:'通天閣','kuromon-market':'黑門市場','solaniwa-onsen':'空庭溫泉','owl-cafe-chouette':'貓頭鷹咖啡廳'};
  const cardPlay={usj:'手環與 Child Switch','legoland-discovery-center-osaka':'室內樂高館',tsutenkaku:'展望台與溜滑梯','kuromon-market':'邊走邊吃','solaniwa-onsen':'換浴衣泡湯','owl-cafe-chouette':'摸貓頭鷹、餵食'};
  const cardTime={usj:'一整天','legoland-discovery-center-osaka':'2–3 小時',tsutenkaku:'1 小時','kuromon-market':'半天','solaniwa-onsen':'半天','owl-cafe-chouette':'1 小時'};
  cities.push({id:'osaka',countryId:'japan',path:'/trip/guides/osaka-with-kids/',name:'大阪',englishName:'Osaka',destinationKind:'city',
   title:'大阪親子攻略：日本環球影城、LEGOLAND、通天閣、黑門市場與空庭溫泉',
   metadataTitle:'大阪親子旅遊攻略｜日本環球影城、LEGOLAND、通天閣、黑門市場、空庭溫泉、貓頭鷹咖啡廳｜鷹家遠行所',
   description:'鷹式一家的大阪紀錄：2025 年冬天住 USJ 旁的飯店，用 Child Switch 輪流陪孩子玩，再去 LEGOLAND、通天閣、黑門市場和空庭溫泉；2024 年帶長輩包車，看心齋橋的貓頭鷹咖啡廳。附 2026 年官網票價、營業時間和身高限制。'+disclosure,
   leadFormat:'longform-context/v1',
   intro:['大阪我們去了兩次。2025 年冬天是一家人自己去，住在日本環球影城旁邊，接著玩 LEGOLAND、通天閣、黑門市場，晚上去空庭溫泉泡湯，那幾天大阪還下了雪。',
    '2024 年 11 月底帶著兩位阿嬤一起來，長輩多、行李多，我們包車，第一天在心齋橋看貓頭鷹、到道頓堀吃草莓，也去了天王寺動物園。',
    '每站附現在官網的營業時間、票價和身高限制，住宿、交通和吃什麼放在後面。'+disclosure],
   author:'鷹式一家',updatedOn,sourceIds:[v.ow,v.oc,v.of,c.hotel,c.charter],
   hero,chapters,places,
   cards:places.map(p=>({target:p.id,assetId:p.images[0],title:short[p.id],play:cardPlay[p.id],time:cardTime[p.id],focalPoint:[50,50]})),
   food:withImages({title:'吃什麼：燒肉、漢堡排與道頓堀的草莓',paragraphs:[
     '2025 年那趟，第一天在 CityWalk 吃漢堡排，大家都說來日本就要吃漢堡排。晚上去吃燒肉，在台灣吃燒肉太貴，在大阪吃得很滿足。',
     '2024 年 11 月那趟是為了在熙的生日來吃草莓。我們 2024 年看到道頓堀街上的草莓一盒 489、498 日圓，比我們上次在東京看到的便宜；我們吃了草莓冰淇淋和草莓大福，冰淇淋上的草莓還是有點酸。'],
    sourceIds:[c.hamburg,c.yakiniku,c.birthday,c.berries,c.daifuku,c.sour],links:[]},'food'),
   stay:withImages({title:'住宿：USJ 旁的飯店與整棟 Airbnb',paragraphs:[
     '2025 年前兩晚住 Hotel Universal Port，官網寫是 USJ 的官方飯店，走到園區約 4 分鐘，大廳是小小兵的裝飾，還有水族箱。住這裡最大的好處是可以玩到最後一刻，再直接回房；房間也很乾淨。',
     '後面幾天住 Airbnb，離地鐵站要走 20 分鐘，那幾天我們都搭計程車。2024 年帶長輩那次也住 Airbnb：整棟三層樓、五間房，每間都有自己的廁所，多代同行很方便。'],
    sourceIds:[c.hotel,o.hotel,c.hotelEnd,c.airbnbWalk,c.taxi,c.airbnb],links:[{label:'Hotel Universal Port',url:'https://universalport.orixhotelsandresorts.com/'}]},'stay-osaka'),
   arrival:{title:'交通：機場接送、周遊券、計程車與包車',paragraphs:[
     '2025 年那趟行李多、飯店又在 USJ 旁邊，我們叫了機場接送。之後在 KLOOK 買周遊券，一人 641 台幣，LEGOLAND、晚上的遊船、通天閣和空庭溫泉都是用它換票；遊船的廣播只有日文和韓文，船上的廁所很小。',
     '2024 年 11 月那趟用豌豆包車。他們原本做機場接送，現在也有日本各地的包車。長輩和孩子多，上車就能休息；人多的時候平均下來，跟租車加油差不多。只有兩個人的話，包車就比較貴。',
     '在日本搭車、逛街，帶孩子要注意音量。'],
    sourceIds:[c.transfer,c.pass,c.passItems,c.boat,c.boatToilet,c.solPass,c.charterWhat,c.charter,c.bigCar,c.charterCost,c.quiet],links:[]},
   rain:{title:'下雨下雪天：LEGOLAND、空庭溫泉與貓頭鷹咖啡廳',paragraphs:['我們在 USJ 那天下午下雨，隔天大阪下雪。LEGOLAND、空庭溫泉和貓頭鷹咖啡廳都在室內，黑門市場可以邊走邊找店躲雨。'],sourceIds:[c.usjRain,c.snow,o.ldcAccess,o.solAccess,c.kuroSnow],links:[]},
   faq:[
    {question:'USJ 孩子身高不夠怎麼辦？',answer:'用 Child Switch：一位大人陪大孩子搭，另一位在外面陪小的，第二趟換人不用重排。我們在瑪利歐賽車就是這樣，官網寫這項要 122 公分以上，有中學生以上的人陪同是 107 公分以上。',sourceIds:[c.childSwitch,o.usjSwitch,o.usjKart]},
    {question:'LEGOLAND Discovery Center 大阪可以只讓孩子進去嗎？',answer:'不行，官網寫只有大人或只有孩子都不能入場，3 歲以上收費。我們在裡面待了兩個半小時，大人坐在旁邊等。',sourceIds:[o.ldcTicket,c.legoTime]},
    {question:'帶孩子去空庭溫泉適合嗎？',answer:'孩子很喜歡，但大人很難放鬆。大浴場男女分開，全家一起泡要訂包場浴池，我們那天到現場已經約滿。小孩入館料一律 1,320 日圓，未滿 4 歲免費。',sourceIds:[c.onsenKids,c.onsenHard,c.privateBath,o.solPrice]}],
   videoSourceIds:[v.ow,v.oc,v.of],
   planner:{title:'大阪怎麼排',paragraphs:['下面照我們 2025 年冬天走的順序排：一天給 USJ，一天給 LEGOLAND，一天新世界加黑門市場，晚上泡湯；帶長輩來可以再加一天心齋橋。文中的票價和營業時間是 2026 年 12 月 3 日對照各官網寫的。'],sourceIds:[c.usjHours,c.legoTime,c.solTip,o.usjTop,o.tsuHours],
    routes:[
     route({id:'osaka-4-days',label:'四天：USJ、LEGOLAND、新世界與心齋橋',pace:'leisure',note:'USJ 前後住園區旁最省力；通天閣要預約入場時間，周遊券要當天到窗口預約。',sourceIds:[c.hotelEnd,o.tsuHours],
      days:[d('日本環球影城','從 CityWalk 走進園區，先買手環，身高不夠的設施用 Child Switch，玩到晚上直接回飯店。',['usj']),
       d('LEGOLAND','早上到天保山的 LEGOLAND，孩子玩兩三個小時，下午搭遊船。',['legoland-discovery-center-osaka']),
       d('新世界、黑門市場與空庭溫泉','上午上通天閣，中午到黑門市場邊走邊吃，下午到晚上在空庭溫泉換浴衣泡湯。',['tsutenkaku','kuromon-market','solaniwa-onsen']),
       d('心齋橋與道頓堀','到心齋橋的貓頭鷹咖啡廳待一小時，再去道頓堀吃草莓甜點、逛街。',['owl-cafe-chouette'])]}),
     route({id:'osaka-2-days',label:'兩天：USJ 加一天市區',pace:'compact',note:'只有兩天，就把 LEGOLAND 換成市區的通天閣與黑門市場。',sourceIds:[c.usjHours,c.kuroSpend],
      days:[d('日本環球影城','整天在 USJ。',['usj']),
       d('新世界與黑門市場','通天閣、黑門市場，晚上空庭溫泉。',['tsutenkaku','kuromon-market','solaniwa-onsen'])]})
    ].filter(r=>r.days.length)},
   extension:{title:'下一站：京都・奈良、淡路島・鳴門',paragraphs:['2024 年同一趟包車，我們另外排了一天奈良、一天淡路島和德島的鳴門，最後一天經京都去機場。'+disclosure],sourceIds:[v.nk,v.an,c.charter],links:[{label:'京都・奈良親子攻略',url:'/trip/guides/kyoto-nara-with-kids/'},{label:'淡路島・鳴門親子攻略',url:'/trip/guides/awaji-naruto-with-kids/'},{label:'日本親子旅行總覽',url:'/trip/japan/'}]}
  });
 }else console.warn('Osaka not added: places with photos',places.length,'hero frames',hero.length);
}

// Kyoto and Nara
{
 const places=ready(kyotoNaraPlaces),has=id=>places.some(p=>p.id===id),d=day(has);
 const hero=(manifest.hero?.['kyoto-nara']||[]).filter(id=>frameIds.has(id));
 if(places.length&&hero.length===3){
  const short={'nara-park-deer':'奈良公園','kiyomizu-dera':'清水寺','sagano-romantic-train':'嵯峨野小火車'};
  const cardPlay={'nara-park-deer':'穿和服餵鹿','kiyomizu-dera':'參道與丸子','sagano-romantic-train':'保津川與楓葉'};
  const cardTime={'nara-park-deer':'半天','kiyomizu-dera':'半天','sagano-romantic-train':'1 小時'};
  cities.push({id:'kyoto-nara',countryId:'japan',path:'/trip/guides/kyoto-nara-with-kids/',name:'京都・奈良',englishName:'Kyoto and Nara',destinationKind:'region',
   title:'京都・奈良親子攻略：穿和服餵鹿、清水寺與嵯峨野小火車',
   metadataTitle:'京都奈良親子旅遊攻略｜奈良公園餵鹿、和服租借、清水寺、嵯峨野小火車｜鷹家遠行所',
   description:'鷹式一家 2024 年 11 月底帶長輩從大阪包車：在奈良換和服餵鹿，最後一天到清水寺、搭嵯峨野小火車看楓葉，再直接去關西機場。附 2026 年官網拜觀時間、小火車票價與訂票方式。本文的豌豆包車為合作體驗。',
   leadFormat:'longform-context/v1',
   intro:['2024 年 11 月底，我們帶著兩位阿嬤和兩個兒子從大阪出發，包車玩了奈良和京都。奈良那天全家換上和服去餵鹿；最後一天早上去清水寺，下午搭嵯峨野小火車，司機在下車的站接我們直接去機場。',
    '奈良和京都都離大阪一個多小時車程，長輩和孩子多、最後一天又要帶行李去機場，包車很省力。',
    '每站附現在官網的時間、票價和訂票方式，交通放在後面。本文的豌豆包車為合作體驗。'],
   author:'鷹式一家',updatedOn,sourceIds:[v.nk,c.drive,c.charterFar],
   hero,places,
   cards:places.map(p=>({target:p.id,assetId:p.images[0],title:short[p.id],play:cardPlay[p.id],time:cardTime[p.id],focalPoint:[50,50]})),
   arrival:{title:'交通：包車與關西機場',paragraphs:[
     '這兩天都從大阪包車出發。最後一天早上 9 點出發，開到京都一個多小時；清水寺到龜岡又一個多小時；嵐山那一頭到關西機場將近兩個小時。在市區其實不太需要包車，要去遠的地方、帶長輩和行李才划算。',
     '清水寺官網寫從 JR 京都站搭市巴士到五条坂，再走 10 分鐘。我們在關西機場排安檢和海關都很快。'],
    sourceIds:[c.drive,c.toKameoka,c.charterFar,c.pickup,o.kiyo,o.sgFaq,c.kix],links:[{label:'清水寺 交通',url:'https://www.kiyomizudera.or.jp/access.php'}]},
   rain:{title:'下雨天：清水寺參道的店與小火車',paragraphs:['京都那天中午開始下雨，我們在清水寺參道的店裡坐著吃飯。小火車照常開，嵯峨野觀光鐵道官網寫 5 號車沒有玻璃窗，雨天會淋濕、不能撐傘。'],sourceIds:[c.kiyoRain,c.kiyoEat,o.sgFaq],links:[]},
   faq:[
    {question:'和服要在奈良還是京都租？',answer:'我們選在奈良換，人少、拍照不擠，清水寺一帶穿和服的人多很多。全家六人約台幣一萬二，換裝花了兩個小時，另外加買了 550 日圓的保險。',sourceIds:[c.naraWhy,c.kiyoKimono,c.kimonoPrice,c.kimonoTime,c.insurance]},
    {question:'嵯峨野小火車怎麼訂？',answer:'官網在乘車日一個月前的 0:00 開賣，我們行前訂不到，出發前一晚剛好有人退票才搶到。指定席賣完時，當天各站（保津峽站除外）會賣立席票。',sourceIds:[o.sgFaq,c.booking,c.release]},
    {question:'帶孩子餵鹿要注意什麼？',answer:'鹿是野生動物，會頂人、咬人，不要讓孩子單獨靠近，手上的袋子和地圖也會被吃。我們穿和服去，地上很多鹿大便要小心。',sourceIds:[o.nara,c.poop,c.bitten]}],
   videoSourceIds:[v.nk],
   planner:{title:'京都・奈良怎麼排',paragraphs:['下面是我們實際走的兩天：一天奈良，最後一天京都接機場。文中的時間和票價是 2026 年 12 月 3 日對照各官網寫的。'],sourceIds:[c.kimonoTime,c.drive,o.kiyo,o.sgTicket],
    routes:[route({id:'kyoto-nara-2-days',label:'兩天：奈良一天、京都一天',pace:'leisure',note:'和服換裝預留兩小時；小火車一個月前開賣，最後一天帶行李就讓車子載。',sourceIds:[c.kimonoTime,o.sgFaq,c.pickup],
     days:[d('奈良：和服與鹿','上午在奈良換和服，吃過午餐再去奈良公園餵鹿，傍晚回大阪。',['nara-park-deer']),
      d('京都：清水寺與小火車','早上從大阪到清水寺，中午在參道吃飯，下午從龜岡搭小火車，下車後直接去關西機場。',['kiyomizu-dera','sagano-romantic-train'])]})]},
   extension:{title:'同一趟的其他天',paragraphs:['這趟我們從大阪出發，另外去了淡路島採草莓、到德島的鳴門看漩渦。本文的豌豆包車為合作體驗。'],sourceIds:[v.of,v.an],links:[{label:'大阪親子攻略',url:'/trip/guides/osaka-with-kids/'},{label:'淡路島・鳴門親子攻略',url:'/trip/guides/awaji-naruto-with-kids/'},{label:'日本親子旅行總覽',url:'/trip/japan/'}]}
  });
 }else console.warn('Kyoto–Nara not added: places with photos',places.length,'hero frames',hero.length);
}

// Awaji and Naruto
{
 const places=ready(awajiNarutoPlaces),has=id=>places.some(p=>p.id===id),d=day(has);
 const hero=(manifest.hero?.['awaji-naruto']||[]).filter(id=>frameIds.has(id));
 if(places.length&&hero.length===3){
  const short={'awaji-fruit-farm':'淡路島フルーツ農園','uzu-no-michi':'渦の道','naruto-whirlpool-boat':'觀潮船 Aqua Eddy'};
  const cardPlay={'awaji-fruit-farm':'採草莓吃到飽','uzu-no-michi':'玻璃地板看海','naruto-whirlpool-boat':'船底看漩渦'};
  const cardTime={'awaji-fruit-farm':'1 小時','uzu-no-michi':'1–2 小時','naruto-whirlpool-boat':'1 小時'};
  cities.push({id:'awaji-naruto',countryId:'japan',path:'/trip/guides/awaji-naruto-with-kids/',name:'淡路島・鳴門',englishName:'Awaji and Naruto',destinationKind:'region',
   title:'淡路島・鳴門親子攻略：採草莓、渦の道與觀潮船',
   metadataTitle:'淡路島鳴門親子旅遊攻略｜淡路島採草莓、德島渦の道、鳴門漩渦觀潮船 Aqua Eddy｜鷹家遠行所',
   description:'鷹式一家 2024 年 11 月底從大阪包車一日：上午在淡路島採草莓替在熙慶生，下午過大鳴門橋到德島縣鳴門，走渦の道、搭 Aqua Eddy 從船底看漩渦。附 2026 年官網票價、營業時間與預約方式。本文的豌豆包車為合作體驗。',
   leadFormat:'longform-context/v1',
   intro:['2024 年 11 月底，我們從大阪包車一天：早上開兩個小時到淡路島採草莓，替在熙過生日；下午過大鳴門橋到德島縣的鳴門，先看紀念館，再走橋下的渦の道，最後搭觀潮船從船底看漩渦。',
    '要注意，大鳴門橋連接淡路島和德島，渦の道、Eddy 和我們搭的觀潮船都在德島這一側。早上給孩子、下午給爸爸，這天兩邊都滿足了。',
    '每站附現在官網的營業時間、票價和預約方式，交通放在後面。本文的豌豆包車為合作體驗。'],
   author:'鷹式一家',updatedOn,sourceIds:[v.an,c.awajiDrive,o.uzAccess],
   hero,places,
   cards:places.map(p=>({target:p.id,assetId:p.images[0],title:short[p.id],play:cardPlay[p.id],time:cardTime[p.id],focalPoint:[50,50]})),
   arrival:{title:'交通：從大阪包車一日',paragraphs:[
     '我們從大阪包車，開到淡路島的草莓園約兩小時，下午再過大鳴門橋到德島的鳴門公園，晚上回大阪。',
     '自己去的話，渦の道官網寫高速巴士從大阪到鳴門公園口約 2 小時；渦の道沒有專用停車場，觀潮船的龜浦觀光港有免費停車場。',
     '回程時還有人提議去 50 多分鐘外的忍者村和蠟筆小新園區，當時門票一人約台幣 600 多元，裡面的設施還要另外付錢，孩子也不熟那些角色，我們就沒去。'],
    sourceIds:[c.awajiDrive,c.charterFar,o.uzAccess,o.boatAccess,c.ninja,c.ninjaCost],links:[{label:'渦の道 交通',url:'https://www.uzunomichi.jp/access/'},{label:'觀潮船 交通',url:'https://www.uzusio.com/access/'}]},
   faq:[
    {question:'鳴門的漩渦在淡路島還是德島？',answer:'大鳴門橋連接淡路島和德島縣鳴門市。我們走的渦の道、旁邊的 Eddy 和搭的 Aqua Eddy 觀潮船，都在德島這一側的鳴門公園。',sourceIds:[o.uzAccess,o.boatAccess]},
    {question:'什麼時候看得到漩渦？',answer:'漩渦大小看潮汐，渦の道和觀潮船的官網每天公布最佳時間。我們去那天是中潮，從橋上只看到一點點，坐船才看清楚。',sourceIds:[o.uzTop,o.boatFare,c.tide,c.little]},
    {question:'11 月有地方採草莓嗎？',answer:'我們 2024 年問到的是大阪一帶多半 12 月中下旬才開，淡路島フルーツ農園 11 月就開了，只是草莓還不多。我們在台灣查不到資料，到了才打電話確認。',sourceIds:[c.awajiOnly,c.awajiFew,c.awajiCall]}],
   videoSourceIds:[v.an],
   planner:{title:'淡路島・鳴門怎麼排',paragraphs:['下面是我們實際走的一天：上午採草莓，下午在鳴門公園看紀念館、走渦の道、搭觀潮船。出發前先看官網的潮汐最佳時間，船班盡量排在那個時間附近。'],sourceIds:[c.order,o.uzTop,o.boatFare],
    routes:[route({id:'awaji-naruto-1-day',label:'一天：淡路島草莓與德島鳴門',pace:'leisure',note:'Aqua Eddy 要預約，網路只受理 4 天以後的日期。',sourceIds:[o.boatBook,c.boatPay],
     days:[d('草莓、渦の道與觀潮船','早上從大阪開到淡路島採草莓，下午過大鳴門橋到德島的鳴門公園，看 Eddy、走渦の道，最後搭 Aqua Eddy。',['awaji-fruit-farm','uzu-no-michi','naruto-whirlpool-boat'])]})]},
   extension:{title:'同一趟的其他天',paragraphs:['這趟我們住大阪，另外排了奈良、京都。本文的豌豆包車為合作體驗。'],sourceIds:[v.of,v.nk],links:[{label:'大阪親子攻略',url:'/trip/guides/osaka-with-kids/'},{label:'京都・奈良親子攻略',url:'/trip/guides/kyoto-nara-with-kids/'},{label:'日本親子旅行總覽',url:'/trip/japan/'}]}
  });
 }else console.warn('Awaji–Naruto not added: places with photos',places.length,'hero frames',hero.length);
}

if(!cities.length){console.log('No Kansai frames yet; the Japan package is unchanged.');process.exit(0);}
for(const city of cities)if(city.extension)city.extension.links=city.extension.links.filter(l=>!l.url.startsWith('/trip/guides/')||cities.some(c=>c.path===l.url));

// Package: assets used by the new cities, the cities themselves and the Japan country page.
const used=new Set(cities.flatMap(city=>[...city.hero,...city.places.flatMap(p=>p.images),...['food','stay'].flatMap(k=>city[k]?.images||[])]));
pkg.assets.push(...assets.filter(a=>used.has(a.assetId)));
pkg.cities.push(...cities);
const ids=cities.map(c=>c.id);
japan.cityIds.push(...ids);pkg.coverage.cityIds.push(...ids);
const has=id=>japan.cityIds.includes(id);
const kansai=ids.length>0;
const regions=['北海道',...(has('fukuoka')?['福岡']:[]),...(has('okinawa-north')?['北沖繩']:[]),...(kansai?['關西']:[])];
Object.assign(japan,{
 title:`日本親子旅行：${regions.join('、')}攻略`,
 subtitle:['北海道的動物園與雪場',has('fukuoka')&&'福岡的 KidZania 和太宰府',has('okinawa-north')&&'北沖繩的水族館與 Junglia',kansai&&'關西的 USJ、奈良的鹿和鳴門的漩渦'].filter(Boolean).join('，'),
 metadataTitle:`日本親子旅行｜北海道${has('fukuoka')?'、福岡':''}${has('okinawa-north')?'、北沖繩':''}${has('osaka')?'、大阪':''}${has('kyoto-nara')?'、京都奈良':''}${has('awaji-naruto')?'、淡路島鳴門':''}親子行程｜鷹家遠行所`,
 description:'日本親子旅行整理：北海道旭川動物園、札幌滑雪、小樽運河、余市海邊度假屋'+(has('fukuoka')?'；福岡 KidZania、太宰府天滿宮與能古島':'')+(has('okinawa-north')?'；北沖繩美麗海水族館、Junglia 與古宇利島':'')+(has('osaka')?'；大阪環球影城、LEGOLAND 與黑門市場':'')+(has('kyoto-nara')?'；奈良餵鹿、清水寺與嵯峨野小火車':'')+(has('awaji-naruto')?'；淡路島採草莓與德島鳴門漩渦':'')+'，附照片、交通和官網資訊。',
 intro:['我們的日本親子旅行從北海道開始：旭川看動物、玩科學，札幌帶孩子上雪場，小樽沿著運河散步，余市住進海邊的度假屋。',
  [has('fukuoka')&&'後來我們去了福岡，孩子在 KidZania 上班、到太宰府吃一蘭',has('okinawa-north')&&'也在沖繩北部住名護，看美麗海水族館、下雨天玩 Junglia',kansai&&'關西則是帶長輩包車去奈良餵鹿、淡路島採草莓、德島鳴門看漩渦，另一趟住在 USJ 旁邊'].filter(Boolean).join('；')+'。北海道兩趟都是冬天；福岡是 2025 年夏天，沖繩是 2026 年的雨季'+(kansai?'，關西是 2024 年 11 月底和 2025 年冬天。'+disclosure:'。')],
 updatedOn
});
japan.sourceIds=[...new Set([...japan.sourceIds,...cities.flatMap(c=>c.videoSourceIds)])];
const p=japan.presentation;
p.overviewText='先挑想去的地區和玩法：北海道的動物園與雪場、福岡的職業體驗和神社、北沖繩的水族館與樂園，或關西的 USJ、奈良的鹿和鳴門漩渦，再按停留時間安排。';
const summaries={osaka:{cityId:'osaka',tag:'樂園與市場',intro:'住 USJ 旁玩到閉園，再去 LEGOLAND、通天閣、黑門市場，晚上泡空庭溫泉；帶長輩可以加心齋橋的貓頭鷹咖啡廳。',sourceIds:[c.hotelEnd,c.legoTime,c.kuroSpend,c.solTip]},
 'kyoto-nara':{cityId:'kyoto-nara',tag:'和服與古寺',intro:'在奈良換和服餵鹿，最後一天去清水寺、搭嵯峨野小火車看楓葉，下車直接去機場。',sourceIds:[c.naraWhy,c.kiyoCrowd,c.pickup]},
 'awaji-naruto':{cityId:'awaji-naruto',tag:'草莓與漩渦',intro:'上午在淡路島採草莓，下午到德島的鳴門走渦の道，搭觀潮船從船底看漩渦。',sourceIds:[c.awajiOnly,c.order,c.noisy]}};
p.citySummaries=p.citySummaries.filter(s=>!CITY_IDS.includes(s.cityId)).concat(ids.map(id=>summaries[id]));
const theme={'owl-cafe-chouette':'animals','legoland-discovery-center-osaka':'hands-on','nara-park-deer':'animals','kiyomizu-dera':'local-history','uzu-no-michi':'local-history'};
p.placeThemes=p.placeThemes.filter(t=>!CITY_IDS.includes(t.cityId)).concat(cities.flatMap(city=>city.places.filter(pl=>theme[pl.id]).map(pl=>({cityId:city.id,placeId:pl.id,themeIds:[theme[pl.id]]}))));
for(const id of CITY_IDS)delete p.cityEntryLabels[id];
const entry={osaka:'看大阪攻略','kyoto-nara':'看京都・奈良攻略','awaji-naruto':'看淡路島・鳴門攻略'};
for(const id of ids)p.cityEntryLabels[id]=entry[id];
japan.planInfo={...japan.planInfo,paragraphs:['旭川先選動物園或兩座室內館舍；札幌先決定是否安排兩天滑雪；小樽可以當作一天散步，余市則適合住幾晚、上雪場再看在地景點。'+(has('fukuoka')?'福岡一天給 KidZania、一天給太宰府；':'')+(has('okinawa-north')?'北沖繩住名護，古宇利島與美麗海水族館排一天、Junglia 一天。':'')+(kansai?'關西住大阪：USJ 一天、市區一兩天，奈良、京都和淡路島・鳴門各排一天。':'')+'下方可分別試排各城市的遊玩日。'],
 sourceIds:[...new Set([...japan.planInfo.sourceIds,...(kansai?[c.usjHours,c.kimonoTime,c.awajiDrive]:[])])]};
const linkSet=(module,links,sourceIds)=>{module.links=module.links.filter(l=>!links.some(x=>x.url===l.url)).concat(links);module.sourceIds=[...new Set([...module.sourceIds,...sourceIds])];};
const videoLinks={osaka:[{label:'大阪冬天：USJ 到空庭溫泉',url:yt(V.ow)},{label:'小孩視角的 USJ（Insta360 合作）',url:yt(V.oc)},{label:'帶長輩的大阪家族旅行（豌豆包車合作）',url:yt(V.of)}],'kyoto-nara':[{label:'奈良和服餵鹿與嵯峨野小火車（豌豆包車合作）',url:yt(V.nk)}],'awaji-naruto':[{label:'淡路島草莓與鳴門漩渦（豌豆包車合作）',url:yt(V.an)}]};
japan.videos.links=japan.videos.links.filter(l=>!Object.values(V).some(id=>l.url===yt(id)));
linkSet(japan.videos,ids.flatMap(id=>videoLinks[id]),cities.flatMap(c=>c.videoSourceIds));
japan.related.links=japan.related.links.filter(l=>!cities.some(c=>c.path===l.url)&&!CITY_IDS.some(id=>l.url===`/trip/guides/${id}-with-kids/`));
linkSet(japan.related,cities.map(c=>({label:c.name+'篇',url:c.path})),cities.flatMap(c=>c.videoSourceIds));
const faqs={osaka:{question:'大阪帶孩子怎麼玩？',answer:'我們 2025 年冬天住 USJ 旁的飯店，第一天玩到閉園，隔天去室內的 LEGOLAND，再一天上通天閣、逛黑門市場，晚上到空庭溫泉換浴衣泡湯。',sourceIds:[c.hotelEnd,c.legoTime,c.kuroSpend,c.solTip]},
 'kyoto-nara':{question:'帶長輩去奈良、京都怎麼安排？',answer:'我們從大阪包車：一天在奈良換和服餵鹿，最後一天去清水寺、搭嵯峨野小火車，司機在下車的站接我們直接去關西機場。',sourceIds:[c.naraWhy,c.drive,c.pickup]},
 'awaji-naruto':{question:'淡路島和鳴門一天玩得完嗎？',answer:'我們從大阪包車一天：上午在淡路島採草莓，下午過大鳴門橋到德島的鳴門，看紀念館、走渦の道、搭觀潮船，晚上回大阪。',sourceIds:[c.awajiDrive,c.order]}};
japan.faq=japan.faq.filter(f=>!Object.values(faqs).some(x=>x.question===f.question)).concat(ids.map(id=>faqs[id]));
// Map: Osaka joins the whole-Japan view; a Kansai view shows the three guides (Kyoto–Nara as two labels).
const gm=japan.geographicMap,whole=gm.views.find(view=>view.id==='japan');
const pin=(cityId,label,point,sid)=>({cityId,label,point,sourceIds:[sid]});
const kansaiPins=[...(has('osaka')?[pin('osaka','大阪',[135.502222,34.693889],o.geoOsaka)]:[]),
 ...(has('kyoto-nara')?[pin('kyoto-nara','京都',[135.768056,35.011667],o.geoKyoto),pin('kyoto-nara','奈良',[135.804722,34.685278],o.geoNara)]:[]),
 ...(has('awaji-naruto')?[pin('awaji-naruto','鳴門',[134.608611,34.172222],o.geoNaruto)]:[])];
whole.points=whole.points.filter(pt=>!CITY_IDS.includes(pt.cityId)).concat(kansaiPins.filter(pt=>pt.cityId==='osaka'));
whole.note='以主要島嶼與我們走過的北海道、福岡、沖繩北部和關西為中心；部分離島因圖資比例省略。';
gm.views=gm.views.filter(view=>view.id!=='kansai');
if(kansaiPins.length)gm.views.push({id:'kansai',label:'關西放大',note:'大阪、京都、奈良，以及德島縣的鳴門（淡路島在大阪與鳴門之間）；點地名閱讀攻略。',bounds:[134.25,33.95,136.25,35.25],points:kansaiPins});
gm.sourceIds=[...new Set([...gm.sourceIds.filter(id=>!id.startsWith('ks-')),...kansaiPins.map(pt=>pt.sourceIds[0])])];

pkg.sources=[...sources.values()].filter(s=>!s.id.startsWith('ks-')||JSON.stringify(pkg).includes(`"${s.id}"`));
const bytes=JSON.stringify(pkg,null,2)+'\n';
writeFileSync(pkgPath,bytes);

// Bind the package bytes and city list in the published registration.
const regPath=resolve(root,'trip/data/approved-travel-registration-v1.json');
const reg=JSON.parse(readFileSync(regPath,'utf8'));
const regEntry=reg.packages.find(x=>x.dataPath==='trip/data/japan-approved-travel-v1.json');
regEntry.expectedSha256=createHash('sha256').update(bytes).digest('hex');
regEntry.cityIds=[...pkg.coverage.cityIds];
writeFileSync(regPath,JSON.stringify(reg,null,2)+'\n');
console.log('Japan package:',cities.map(c=>`${c.id} ${c.places.length} places`).join('; '),'; sha256',regEntry.expectedSha256);

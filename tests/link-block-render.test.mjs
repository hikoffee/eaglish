// LINKMAP 第 3 支：相關按鈕寫進文章、部署時重算（Hiram 2026-12-11 10:56）＋ Elio 12/11 的上線前缺口。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync, mkdtempSync, mkdirSync, writeFileSync, cpSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {loadRegistries, buttonFor, renderLinkBlock, applyLinkBlock, sheetConfirmer, validateRegistries, LINK_BLOCK_START, LINK_BLOCK_END} from '../scripts/link-buttons.mjs';
import {renderLinkButtons, loadPages} from '../scripts/render-link-buttons.mjs';

const require = createRequire(import.meta.url);
const root = new URL('../', import.meta.url).pathname;
const read = path => readFileSync(join(root, path), 'utf8');
globalThis.ProductContent ??= require('../product-content.js');
const PC = globalThis.ProductContent;
const blockOf = html => html.slice(html.indexOf(LINK_BLOCK_START), html.indexOf(LINK_BLOCK_END) + LINK_BLOCK_END.length);

// 「現正開團」Sheet 的一列（只放判斷要用的欄位）。
const row = (brand, start, end, url = 'https://gbf.tw/example', type = '短期') => ({品牌: brand, 連結: url, 類型: type, 開團日期: start, 結束日期: end, 庫存狀態: ''});
const kidsreadBrand = PC.catalog.kidsread.brands[0];

test('英文第一批 4 篇都有一個相關按鈕，提交的 HTML 跟重算結果一致（verify 不讀 Sheet，輸出不隨日期變）', () => {
  const pages = loadPages();
  assert.deepEqual(Object.keys(pages).sort(), ['6-kids-ytchannel', 'kids-books', 'kids-english-apps', 'teach-english-baby-bottle']);
  for (const today of ['2026-12-11', '2026-12-12', '2027-04-15']) {
    const results = renderLinkButtons({today, write: false});
    for (const r of results.filter(r => r.path.startsWith('/blog/') && r.slug in pages)) {
      assert.equal(r.changed, false, `${r.slug} 在 ${today} 重算後跟提交的不一樣：請跑 npm run build:link-buttons`);
      assert.equal(r.kind, 'buy-links', `${r.slug}：沒有 Sheet 確認就不會是正在開團`);
    }
  }
  for (const slug of Object.keys(pages)) {
    const html = read(`blog/${slug}/index.html`);
    assert.equal(html.split(LINK_BLOCK_START).length, 2, `${slug} 只能有一個按鈕位置`);
    assert.equal(html.split('data-link-block').length, 2, `${slug} 只能有一個按鈕`);
    assert.ok(html.indexOf(LINK_BLOCK_START) > html.search(/class="opening"/), `${slug}：按鈕在開頭區塊之後`);
    const toc = html.search(/<nav\b[^>]*data-reading-nav/);
    if (toc !== -1 && toc < html.indexOf(LINK_BLOCK_START) + 2000) assert.ok(toc < html.indexOf(LINK_BLOCK_START), `${slug}：按鈕在文章目錄之後，不拆開封面和目錄`);
  }
});

test('Sheet 確認：日期到了、Sheet 開團中而且截止日落在這一檔才算「正在開團」', () => {
  const reg = loadRegistries();
  const article = {slug: 'teach-english-baby-bottle', category: 'journal', topics: ['english']};
  const at = (today, rows) => buttonFor(article, {...reg, today, confirmOpen: sheetConfirmer(rows, {catalog: PC.catalog, today})});
  const open = at('2026-12-11', [row(kidsreadBrand, '2026-11-30', '2026-12-11')]);
  assert.equal(open.kind, 'groupbuy');
  assert.deepEqual(open.items.map(i => i.href), ['/blog/kidsread/#offer']);
  // 已到登記開團日，但 Sheet 還是舊檔／還沒有當檔賣場／抓不到 → 不顯示可購買狀態，回常用商品連結
  assert.equal(at('2027-04-12', [row(kidsreadBrand, '2026-11-30', '2026-12-11')]).kind, 'buy-links', 'Sheet 仍是舊檔');
  assert.equal(at('2027-04-12', [row(kidsreadBrand, '2027-04-12', '2027-04-21', '')]).kind, 'buy-links', 'Sheet 還沒有賣場連結');
  assert.equal(at('2027-04-12', [row('別的品牌', '2027-04-12', '2027-04-21')]).kind, 'buy-links', 'Sheet 沒有這一列');
  assert.equal(at('2027-04-12', null).kind, 'buy-links', '抓不到 Sheet');
  assert.equal(at('2027-04-12', [row(kidsreadBrand, '2027-04-12', '2027-04-21')]).kind, 'groupbuy', 'Sheet 上了當檔就切換');
  // Sheet 開團中、但總表沒有這一檔 → 不算（兩邊都要對得上）
  assert.equal(at('2027-01-05', [row(kidsreadBrand, '2027-01-01', '2027-01-10')]).kind, 'buy-links');
});

test('真的 Sheet 結構：同品牌有現檔＋好幾列即將開團，也要認得出現檔（Elio 12/11 審 #143）', () => {
  const reg = loadRegistries();
  const article = {slug: 'teach-english-baby-bottle', category: 'journal', topics: ['english']};
  const at = (today, rows) => buttonFor(article, {...reg, today, confirmOpen: sheetConfirmer(rows, {catalog: PC.catalog, today})});
  // 2026-12-11 實際 Sheet：Kidsread 一列短期 11/30–12/11，加三列即將開團（下一檔還沒有連結）
  const live = [
    row(kidsreadBrand, '2026-11-30', '2026-12-11'),
    row(kidsreadBrand, '2027-04-12', '2027-04-21', '', '即將開團'),
    row(kidsreadBrand, '2027-08-02', '2027-08-11', '', '即將開團'),
    row(kidsreadBrand, '2027-12-20', '2027-12-29', '', '即將開團'),
    row('別的品牌', '2026-12-01', '2026-12-31'),
  ];
  assert.equal(PC.campaignFor(live, 'kidsread', '2026-12-11').state, 'unavailable', '舊做法遇到多列會判成沒開團');
  assert.equal(at('2026-12-11', live).kind, 'groupbuy', '截止當天、現檔那一列 → 正在開團');
  assert.equal(at('2026-12-12', live).kind, 'buy-links', '截止隔天 → 在哪裡買');
  // 下一檔日期到了，但 Sheet 上那一列還是「即將開團」、沒有連結 → 不算
  assert.equal(at('2027-04-12', live).kind, 'buy-links');
  // 換成短期、有連結 → 算
  const next = live.map((r, i) => i === 1 ? row(kidsreadBrand, '2027-04-12', '2027-04-21') : r);
  assert.equal(at('2027-04-12', next).kind, 'groupbuy');
  // Sheet 日期是序號（46366 = 2026-12-10）也看得懂
  assert.equal(at('2026-12-11', [row(kidsreadBrand, 46356, 46367)]).kind, 'groupbuy');
  // 售完、折扣碼列、截止日超出這一檔 → 不算
  assert.equal(at('2026-12-11', [{...row(kidsreadBrand, '2026-11-30', '2026-12-11'), 庫存狀態: '售完'}]).kind, 'buy-links');
  assert.equal(at('2026-12-11', [row(kidsreadBrand, '2026-11-30', '2026-12-11', 'https://gbf.tw/x', '折扣碼')]).kind, 'buy-links');
  // Sheet 截止日比總表晚（延長）：改成「有重疊、今天在 Sheet 區間內」之後照算（Elio 7609429648 選做）；總表那一檔過了就不算，見下面的測試
  assert.equal(at('2026-12-11', [row(kidsreadBrand, '2026-11-30', '2026-12-20')]).kind, 'groupbuy');
});

test('部署時重算：同一份 dist 換日、換 Sheet 都會切換按鈕，重跑不會重複插入', () => {
  const dir = mkdtempSync(join(tmpdir(), 'link-block-'));
  for (const slug of [...Object.keys(loadPages()), 'leofoo']) {
    mkdirSync(join(dir, 'blog', slug), {recursive: true});
    cpSync(join(root, 'blog', slug, 'index.html'), join(dir, 'blog', slug, 'index.html'));
  }
  const rows = [row(kidsreadBrand, '2026-11-30', '2026-12-11')];
  const confirm = today => sheetConfirmer(rows, {catalog: PC.catalog, today});
  const first = renderLinkButtons({dir, today: '2026-12-11', confirmOpen: confirm('2026-12-11')});
  assert.deepEqual(first.map(r => r.kind), ['groupbuy', 'groupbuy', 'buy-links', 'groupbuy', 'nearby'], 'kids-books 只有英文繪本主題，沒有相關團購；六福莊是周邊推薦');
  const html = readFileSync(join(dir, 'blog/teach-english-baby-bottle/index.html'), 'utf8');
  assert.match(blockOf(html), /data-kind="groupbuy"/);
  assert.match(blockOf(html), />正在開團</);
  assert.match(blockOf(html), /2026\/12\/11 23:59 截止/);
  assert.equal(renderLinkButtons({dir, today: '2026-12-11', confirmOpen: confirm('2026-12-11')}).some(r => r.changed), false, '同一天重跑不變');
  const next = renderLinkButtons({dir, today: '2026-12-12', confirmOpen: confirm('2026-12-12')});
  assert.ok(next.filter(r => r.slug !== 'leofoo').every(r => r.kind === 'buy-links'), '截止隔天自動切回在哪裡買');
  assert.equal(next.find(r => r.slug === 'leofoo').kind, 'nearby', '周邊推薦不隨日期變');
  const after = readFileSync(join(dir, 'blog/teach-english-baby-bottle/index.html'), 'utf8');
  assert.equal(after, read('blog/teach-english-baby-bottle/index.html'), '切回來跟提交的版本一字不差');
});

test('按鈕與面板：真正的 <a>、商品連結 sponsored nofollow、一行揭露、最多 3 項、沒有價格', () => {
  for (const slug of Object.keys(loadPages())) {
    const block = blockOf(read(`blog/${slug}/index.html`));
    assert.match(block, /<a class="link-block-button" href="#link-panel" data-link-open/, `${slug}：沒有 JS 時按鈕是連到面板的頁內錨點`);
    assert.match(block, /<section class="link-panel" id="link-panel"/);
    const links = [...block.matchAll(/<a class="link-panel-go" ([^>]*)>/g)].map(m => m[1]);
    assert.ok(links.length >= 1 && links.length <= 3, `${slug}：在哪裡買最多 3 項`);
    for (const attrs of links) {
      assert.match(attrs, /href="https:\/\//);
      assert.match(attrs, /rel="[^"]*\bsponsored\b[^"]*\bnofollow\b/);
    }
    assert.match(block, /class="link-panel-disclosure">透過這裡的連結購買，我們可能獲得分潤，價格不變。</);
    assert.doesNotMatch(block, /NT\$|原價|特價|售價|實測|實拍|實訪/);
    assert.match(block, /\/blog\/link-block\.js/);
  }
  assert.equal(renderLinkBlock(null), `${LINK_BLOCK_START}${LINK_BLOCK_END}`, '沒有按鈕時留空標記，部署時才有地方放');
  assert.throws(() => applyLinkBlock(`${LINK_BLOCK_START}x${LINK_BLOCK_END}${LINK_BLOCK_START}${LINK_BLOCK_END}`, ''), /只能有一個/);
});

test('團購連結指到的 #offer 在那篇文章裡真的有對應的 id（康軒補 #offer，保留 #buy）', () => {
  const {groupbuy} = loadRegistries();
  for (const [id, item] of Object.entries(groupbuy.items)) {
    const html = read(item.article.slice(1) + 'index.html');
    assert.match(html, /\bid="offer"/, `${id}：${item.article} 沒有 id="offer"`);
  }
  assert.match(read('blog/knsh/index.html'), /\bid="buy"/, '康軒原本的 #buy 保留');
  // 產生出來的每個頁內連結 fragment 都要有對應 id
  const reg = loadRegistries();
  const open = buttonFor({slug: 'x', category: 'journal', topics: ['english', 'learning-magazine']}, {...reg, today: '2027-10-15', confirmOpen: () => true});
  for (const item of open.items) {
    const [path, hash] = item.href.split('#');
    assert.match(read(path.slice(1) + 'index.html'), new RegExp(`\\bid="${hash}"`), item.href);
  }
});

test('讀者看到的頁面都不出現「聯盟行銷」（全站 HTML 掃描）', () => {
  const hits = [];
  const walk = dir => {
    for (const entry of readdirSync(join(root, dir), {withFileTypes: true})) {
      if (entry.name.startsWith('.') || ['node_modules', 'docs', 'reports', 'tests', 'scripts'].includes(entry.name)) continue;
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith('.html') && read(path).includes('聯盟行銷')) hits.push(path);
    }
  };
  walk('.');
  assert.deepEqual(hits, []);
});

test('部署流程在上傳前重算按鈕，verify 也會跑', () => {
  const deploy = read('.github/workflows/deploy-cloudflare.yml');
  const step = deploy.indexOf('node scripts/render-link-buttons.mjs --dist /tmp/dist --sheet');
  assert.ok(step > deploy.indexOf('git archive') && step < deploy.indexOf('wrangler'), '在打包之後、上傳之前');
  assert.match(JSON.parse(read('package.json')).scripts.verify, /npm run build:content && npm run build:link-buttons/);
  assert.ok(existsSync(join(root, 'blog/link-block.css')) && existsSync(join(root, 'blog/link-block.js')));
});

// 常駐團購（Elio 7609429648，Hiram 12/11 13:00：團購分常駐與限時，常駐永遠開著，不需要 momo／蝦皮備援）
test('常駐團購：Sheet「長期」列有連結 → 正在開團（不寫截止）；售完、沒連結、抓不到 → 不算，也不放常用商品連結', () => {
  const reg = loadRegistries();
  const groupbuy = structuredClone(reg.groupbuy);
  groupbuy.items.playzu = {label: 'Playzu', catalogKey: 'playzu', article: '/blog/kidsread/', topics: ['english-books'], text: '想給孩子一套可以鋪在地上玩的拼圖，可以看 Playzu。', standing: true};
  const article = {slug: 'kids-books', category: 'journal', topics: ['english-books']};
  const at = (today, rows) => buttonFor(article, {...reg, groupbuy, today, confirmOpen: sheetConfirmer(rows, {catalog: PC.catalog, today})});
  const longRow = (extra = {}) => ({品牌: 'Playzu', 連結: 'https://gbf.tw/playzu', 類型: '長期', 開團日期: '2026-09-01', 結束日期: '', 庫存狀態: '', ...extra});
  const open = at('2026-12-20', [longRow()]);
  assert.equal(open.kind, 'groupbuy');
  assert.deepEqual(open.items.map(i => [i.id, i.closes]), [['playzu', null]]);
  assert.doesNotMatch(renderLinkBlock(open), /截止/, '常駐沒有截止日，面板不寫 23:59 截止');
  assert.equal(at('2026-12-20', [longRow({庫存狀態: '售完'})]), null, '售完不算；有常駐團購的主題也不放 momo／蝦皮備援');
  assert.equal(at('2026-12-20', [longRow({連結: ''})]), null, '沒連結不算');
  assert.equal(at('2026-12-20', [longRow({類型: '已結團'})]), null, '結團不算');
  assert.equal(at('2026-12-20', null), null, '抓不到 Sheet 也不放備援');
  // 限時團購不被「長期」列誤確認
  const kidsread = {slug: 'teach-english-baby-bottle', category: 'journal', topics: ['english']};
  const kr = (today, rows) => buttonFor(kidsread, {...reg, today, confirmOpen: sheetConfirmer(rows, {catalog: PC.catalog, today})});
  assert.equal(kr('2026-12-11', [{品牌: kidsreadBrand, 連結: 'https://gbf.tw/x', 類型: '長期', 開團日期: '2026-11-30', 結束日期: '2026-12-11', 庫存狀態: ''}]).kind, 'buy-links');
});

test('限時團購：Sheet 那一列和總表這一檔有重疊、今天在那一列的區間內就算（提早開團、延長都認得）', () => {
  const reg = loadRegistries();
  const article = {slug: 'teach-english-baby-bottle', category: 'journal', topics: ['english']};
  const at = (today, rows) => buttonFor(article, {...reg, today, confirmOpen: sheetConfirmer(rows, {catalog: PC.catalog, today})});
  assert.equal(at('2026-12-01', [row(kidsreadBrand, '2026-11-28', '2026-12-11')]).kind, 'groupbuy', 'Sheet 提早兩天開團，總表檔期內照算');
  assert.equal(at('2026-12-11', [row(kidsreadBrand, '2026-11-30', '2026-12-13')]).kind, 'groupbuy', 'Sheet 延長，總表最後一天照算');
  assert.equal(at('2026-12-12', [row(kidsreadBrand, '2026-11-30', '2026-12-13')]).kind, 'buy-links', '總表這一檔已過（日期以總表為準）');
  assert.equal(at('2026-12-05', [row(kidsreadBrand, '2026-12-06', '2026-12-11')]).kind, 'buy-links', '今天還沒到 Sheet 的開團日');
});

test('總表檢查：常駐團購可以不寫日期；standing 只能是布林值；限時團購仍要至少一檔', () => {
  const reg = loadRegistries();
  const ok = structuredClone(reg);
  ok.groupbuy.items.playzu = {label: 'Playzu', catalogKey: 'playzu', article: '/blog/kidsread/', topics: ['english-books'], text: '想給孩子一套可以鋪在地上玩的拼圖，可以看 Playzu。', standing: true};
  assert.deepEqual(validateRegistries(ok), []);
  const bad = structuredClone(ok);
  bad.groupbuy.items.playzu.standing = 'yes';
  delete bad.groupbuy.items.knsh.rounds;
  const errors = validateRegistries(bad).join('\n');
  assert.match(errors, /playzu: standing 只能是 true 或 false/);
  assert.match(errors, /knsh: 至少要一檔開團日期/);
});

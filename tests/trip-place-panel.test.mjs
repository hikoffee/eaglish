// LINKMAP 第 4 支：遠行所「行程規劃」按鈕改成景點面板（Hiram 2026-12-11 10:51；Elio 規格 Kingdom PR #1 7607043290）。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {loadConfig, placesOf, renderPanel, applyPanel, renderTripPlaces, START, END} from '../scripts/render-trip-places.mjs';

const root = new URL('../', import.meta.url).pathname;
const read = path => readFileSync(join(root, path), 'utf8');
const panelOf = html => html.slice(html.indexOf(START), html.indexOf(END) + END.length);

test('試做頁都有景點面板，提交的 HTML 跟重算結果一致', () => {
  const config = loadConfig();
  // Hiram 12/12：每一篇都要有 CTA → 所有有景點段落和 #plan 的 /trip/ 頁面都要在清單裡。
  assert.ok(config.pages.length >= 33, `只有 ${config.pages.length} 頁`);
  for (const path of ['/trip/guides/bangkok-with-kids/', '/trip/guides/chiang-mai-with-kids/', '/trip/guides/dubai-with-kids/', '/trip/new-zealand/otago/', '/trip/singapore/']) assert.ok(config.pages.includes(path), path);
  for (const r of renderTripPlaces({write: false})) assert.equal(r.changed, false, `${r.path} 跟重算的不一樣：請跑 node scripts/render-trip-places.mjs`);
});

test('面板在伺服器輸出的 HTML 裡、放在 #plan 前面，按鈕沒有 JS 時是到面板的錨點', () => {
  for (const path of loadConfig().pages) {
    const html = read(`${path.slice(1)}index.html`);
    const panel = panelOf(html);
    assert.ok(panel.length > 100, `${path} 沒有面板`);
    assert.ok(html.indexOf(START) < html.indexOf('<section id="plan"'));
    assert.equal((html.match(/id="trip-places"/g) || []).length, 1);
    assert.match(html, /<a class="trip-plan-entry" href="#trip-places" aria-label="行程規劃：我們去過的景點" data-plan-entry data-places-open><span>行程<\/span><span>規劃<\/span><\/a>/);
    // 每個景點都在面板裡，連到本頁存在的段落。
    for (const [, id] of panel.matchAll(/class="trip-places-name" href="#([^"]+)"/g)) assert.match(html, new RegExp(`<section id="${id}"[^>]*data-place-id=`), id);
    assert.equal((panel.match(/class="trip-places-name"/g) || []).length, placesOf(html).length);
    assert.match(panel, /<a class="trip-places-plan" href="#plan">/);
    // 聯盟連結：sponsored nofollow、開新分頁、一行揭露；不用「實測／實拍／實訪」，不放價格。
    for (const [a] of panel.matchAll(/<a class="trip-places-go"[^>]*>/g)) {
      assert.match(a, /rel="sponsored nofollow noopener noreferrer"/);
      assert.match(a, /target="_blank"/);
      assert.match(a, /href="https:\/\/(www\.)?(klook|kkday|agoda)\.com\//);
    }
    // 有聯盟連結才放揭露和「訂票入口」那句；沒有就不放。
    if (/trip-places-go/.test(panel)) assert.match(panel, /<p class="trip-places-disclosure">本區含合作連結，透過連結購買我們可能獲得分潤。<\/p>/);
    else assert.doesNotMatch(panel, /trip-places-disclosure|訂票入口/);
    assert.doesNotMatch(panel, /實測|實拍|實訪|聯盟|NT\$|TWD|THB|元起/);
  }
});

test('沒有景點段落的總覽頁照舊：按鈕捲到 #plan，沒有面板', () => {
  const html = read('trip/japan/index.html');
  assert.doesNotMatch(html, /id="trip-places"|data-places-open/);
  assert.match(html, /<a class="trip-plan-entry" href="#plan" aria-label="行程規劃" data-plan-entry>/);
});

test('景點的訂票連結：段落裡的按鈕（↗）優先，資料來源連結只在沒有按鈕時用；沒有聯盟連結就只連本頁', () => {
  const html = `<section id="a" data-place-id="x-a"><h2>甲景點</h2><a href="https://www.klook.com/x/?aid=1" rel="sponsored nofollow noopener">Klook 商品頁：資料來源</a><a href="https://www.klook.com/y/?aid=1" rel="sponsored nofollow noopener">比較方案 ↗</a></section>
<section id="b" data-place-id="x-b"><h2>乙&amp;景點</h2><a href="https://example.com/" rel="sponsored">不是聯盟平台</a><a href="https://www.kkday.com/p/1">沒有 sponsored</a></section>
<section id="c" data-place-id="x-c"><h2>丙景點</h2><a href="https://www.kkday.com/p/2?cid=1" rel="sponsored nofollow noopener">KKday：資料頁</a></section>`;
  const places = placesOf(html);
  assert.deepEqual(places.map(p => [p.id, p.name, p.link?.label || null]), [['a', '甲景點', 'Klook：比較方案'], ['b', '乙&景點', null], ['c', '丙景點', 'KKday：資料頁']]);
  const panel = renderPanel(places, {title: '我們去過的景點', names: {'x-c': '丙景點正式名'}});
  assert.match(panel, /本區含合作連結/);
  assert.match(panel, /href="#b">乙&amp;景點<\/a><\/li>/);
  assert.match(panel, /href="#c">丙景點正式名<\/a>/, '段落標題不是景點名時用 config.names');
});

test('重跑不重複；沒有 #plan 或按鈕時直接報錯', () => {
  const base = '<main><section id="plan"><h2>試排</h2></section></main><a class="trip-plan-entry" href="#plan" aria-label="行程規劃" data-plan-entry><span>行程</span><span>規劃</span></a>';
  const panel = renderPanel([{id: 'a', name: '甲', link: null}], {title: '我們去過的景點'});
  const once = applyPanel(base, panel);
  assert.equal(applyPanel(once, panel), once);
  assert.equal(applyPanel(once, ''), base, '拿掉面板時按鈕也換回 #plan');
  assert.throws(() => applyPanel('<main></main>', panel), /id="plan"/);
});

test('檳城：段落標題是一句話的景點，面板用正式名稱（Hugo 7643029152）', () => {
  const panel = panelOf(read('trip/guides/penang-with-kids/index.html'));
  for (const name of ['娘惹博物館', 'Durian Tree House 榴槤果園', 'Entopia 蝴蝶園', '升旗山']) assert.match(panel, new RegExp(`>${name}</a>`), name);
  assert.doesNotMatch(panel, /聽懂一座宅邸|等一隻蝴蝶|沿軌道看城市|到果園試一口/);
});

test('清邁古城泰服段不再寫「不列代訂連結」，和面板的 Klook 連結不衝突（Elio 7639862161）', () => {
  const html = read('trip/guides/chiang-mai-with-kids/index.html');
  assert.doesNotMatch(html, /代訂連結|不列舊價|不要套用影片中的舊價/, '寫給自己看的審稿用語不留在頁面上（Elio 7645292091）');
  assert.match(panelOf(html), /Klook：古城泰服體驗/);
});

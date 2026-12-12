import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

// GB-079（Hiram 2026-12-02）：Yookidoo＋trixie、Maylily＋Copper Pearl 兩團選物誌，Janod Magnéti’book 產品介紹。
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const content = createRequire(import.meta.url)('../product-content.js');

test('GB-079: both group-buy articles point their buttons at their own vendor page', () => {
  for (const [slug, url] of [['yookidoo-trixie', 'https://groupbuy.tomali.com.tw/otkpt'], ['maylily-copper-pearl', 'https://groupbuy.tomali.com.tw/2ieci']]) {
    const html = read(`blog/${slug}/index.html`);
    assert.match(html, new RegExp(`<a class="offer-link" href="${url}" target="_blank" rel="sponsored nofollow noopener" data-sheet-offer`), slug);
    assert.match(html.split('<noscript>')[1], new RegExp(url), `${slug} noscript`);
    assert.doesNotMatch(html, /href="\/#catalog" data-sheet-offer/);
  }
});

test('GB-079: Maylily card shows the current name, never the old travel/folding wording', () => {
  const entry = content.entry('Maylily旅行小睡床&Copper Pearl');
  assert.equal(entry.displayName, 'Maylily 竹纖雙面睡窩＋Copper Pearl');
  assert.doesNotMatch(entry.description, /旅行|折疊/);
  const home = read('index.html');
  assert.doesNotMatch(home, /旅行小睡床|折疊小睡床/);
  const article = read('blog/maylily-copper-pearl/index.html').replace(/<!-- related-reading:start -->[\s\S]*?<!-- related-reading:end -->/, m => m.replace(/<ul>[\s\S]*<\/ul>/g, ''));
  assert.match(article, /睡窩不是嬰兒床/);
  assert.match(article, /平坦、堅實、獨立的嬰兒睡面上仰睡/);
  assert.doesNotMatch(article, /旅行小睡床|折疊/);
});

test('GB-079: Janod is a product introduction with no purchase button, price or campaign date', () => {
  const html = read('blog/janod-magnetibook/index.html');
  assert.doesNotMatch(html, /id="offer"|offer-link|data-sheet-offer|groupbuy|NT\$/);
  assert.doesNotMatch(html, /\d{1,2}\/\d{1,2}（[一二三四五六日]）/);
  assert.match(html, /目前沒有開團/);
});

test('GB-079: no photo-source lines (Hiram 2026-12-02 16:43)', () => {
  for (const slug of ['yookidoo-trixie', 'maylily-copper-pearl', 'janod-magnetibook']) {
    const html = read(`blog/${slug}/index.html`);
    assert.doesNotMatch(html, /實拍|實測|實訪|我們拍|圖由.{0,8}提供|照片由/, slug);
  }
});

test('GB-079 review (Elio 2026-12-02): title has no size claim, names spelled right, payment limits stated', () => {
  const y = read('blog/yookidoo-trixie/index.html').replace(/<span class="ph">([\s\S]*?)<\/span>/g, '$1');
  assert.doesNotMatch(y.match(/<title>[^<]*<\/title>/)[0] + y.match(/<h1>[^<]*<\/h1>/)[0], /尺寸/);
  assert.equal(content.entry('Yookido 水玩具＋trixie 背包').displayName, 'Yookidoo 戲水玩具＋trixie 背包');
  for (const f of ['guides/index.html', 'blog/yookidoo-trixie/index.html', 'blog/maylily-copper-pearl/index.html']) assert.doesNotMatch(read(f), /Yookido 水玩具/, f);
  assert.doesNotMatch(read('blog/index.html'), /團購到 12\/15|團購到 12\/31。/);
  const journal = read('blog/index.html');
  for (const key of ['yookidooTrixie', 'maylilyCopperPearl']) {
    const card = journal.match(new RegExp(`<article class="article-card" data-article="${key}"[\\s\\S]*?</article>`))[0];
    assert.match(card, /結束日依團購頁為準/, key);
    assert.doesNotMatch(card, /12\/15|12\/31/, key);
  }
  const m = read('blog/maylily-copper-pearl/index.html');
  assert.match(m, /不收大來（Diners）、美國運通（AmEx）和銀聯/);
  assert.match(read('blog/janod-magnetibook/index.html').replace(/<span class="ph">([^<]*)<\/span>/g, '$1'), /<h1>[^<]*<span class="nowrap">Magnéti’book<\/span>/);
  // 結束日不寫死在靜態稿（Elio 12/1 brief：團購可能延長或提早結束）；日期由 sheet-offer.js 從 Sheet 即時帶出。
  for (const [html, end] of [[y, /12\/15/], [m, /12\/31/]]) {
    assert.match(html, /結束日依團購頁為準/);
    assert.doesNotMatch(html.replace(/<!-- related-reading:start -->[\s\S]*?<!-- related-reading:end -->/, ''), end);
  }
  assert.match(read('articles/sheet-offer.js'), /本期團購至 \$\{end\} 23:59，結束日依團購頁為準。/);
  assert.match(read('design/design.js'), /alt="\$\{esc\(p\.displayName \|\| p\.brand\)\}"/);
});

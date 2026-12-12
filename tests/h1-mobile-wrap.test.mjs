// H1-EM-MOBILE-AUDIT（Elio／Hiram 2026-12-12）：每篇選物誌文章的 H1 在 320／375／414 寬時，
// 不能把詞拆到兩行、不能在 <span class="ph"> 詞組裡換行，也不能溢出。
// 量法照 Hiram 的建議：等標題字型載完，用 DOM Range 量整個 H1 的實際行（含 em／span）。
// 保護詞在 config/h1-protected-words.json；新文章出現新的被拆詞，就加詞並在 H1 用 .ph 包詞組。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadBrowserRuntime } from './browser-runtime.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const words = JSON.parse(readFileSync(resolve(root, 'config/h1-protected-words.json'), 'utf8')).words;
const slugs = readdirSync(resolve(root, 'blog')).filter((slug) => {
  const file = resolve(root, 'blog', slug, 'index.html');
  return existsSync(file) && /<h1\b/.test(readFileSync(file, 'utf8'));
}).sort();
const WIDTHS = [320, 375, 414];

test('H1 phrase spans have a shared inline-block rule', () => {
  assert.match(readFileSync(resolve(root, 'articles/hallmark-article.css'), 'utf8'), /h1 \.ph\{display:inline-block;max-width:100%\}/);
});

test('H1 never splits a protected word or a .ph phrase on 320/375/414 phones', { timeout: 600_000 }, async (t) => {
  const runtime = await loadBrowserRuntime();
  if (!runtime) return t.skip('Playwright is unavailable');
  const { chromium, executablePath } = runtime;
  const mime = { '.css': 'text/css', '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
  const server = http.createServer((request, response) => {
    const url = new URL(request.url, 'http://local');
    let file = resolve(root, `.${decodeURIComponent(url.pathname)}`);
    if (!file.startsWith(root) || !existsSync(file)) { response.statusCode = 404; return response.end(); }
    if (statSync(file).isDirectory()) file = resolve(file, 'index.html');
    response.setHeader('Content-Type', mime[extname(file)] || 'application/octet-stream');
    response.end(readFileSync(file));
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true, executablePath });
  t.after(async () => { await browser.close(); server.close(); });
  const failures = [];
  for (const width of WIDTHS) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, serviceWorkers: 'block' });
    // Only the local site: images, scripts and fonts outside it would make the measurement depend on the network.
    await context.route('**/*', (route) => (new URL(route.request().url()).origin === base ? route.continue() : route.fulfill({ status: 204, body: '' })));
    const page = await context.newPage();
    for (const slug of slugs) {
      await page.goto(`${base}/blog/${slug}/`, { waitUntil: 'load' });
      const result = await page.evaluate(async () => {
        const h1 = document.querySelector('main h1') || document.querySelector('h1');
        // The heading serif downloads in a second phase (site-font-loader.js); measure with it, as readers see it.
        const families = ['Eaglish Heading Serif'];
        await Promise.race([
          Promise.all(families.map((family) => document.fonts.load(`500 36px "${family}"`, h1.textContent))).catch(() => {}),
          new Promise((done) => setTimeout(done, 1500)),
        ]);
        await document.fonts.ready;
        const range = document.createRange();
        const walker = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
        const chars = [];
        let top = null; let line = -1; let node;
        while ((node = walker.nextNode())) {
          const phrase = node.parentElement.closest('.ph');
          for (let i = 0; i < node.length; i += 1) {
            range.setStart(node, i); range.setEnd(node, i + 1);
            const rect = range.getClientRects()[0];
            if (!rect) continue;
            const y = Math.round(rect.top);
            if (top === null || Math.abs(y - top) > 4) { line += 1; top = y; }
            chars.push({ ch: node.data[i], line, phrase });
          }
        }
        return {
          text: chars.map((c) => c.ch).join(''),
          lines: chars.map((c) => c.line),
          phraseBreaks: chars.filter((c, i) => i && c.phrase && c.phrase === chars[i - 1].phrase && c.line !== chars[i - 1].line).map((c) => c.phrase.textContent),
          overflow: h1.scrollWidth > h1.clientWidth + 1,
        };
      });
      const where = `${slug} @${width}`;
      if (result.overflow) failures.push(`${where}: H1 overflows`);
      for (const phrase of result.phraseBreaks) failures.push(`${where}: breaks inside phrase 「${phrase}」`);
      for (const word of words) {
        let at = result.text.indexOf(word);
        while (at !== -1) {
          if (result.lines[at] !== result.lines[at + word.length - 1]) failures.push(`${where}: splits 「${word}」 in 「${result.text}」`);
          at = result.text.indexOf(word, at + 1);
        }
      }
    }
    await context.close();
  }
  assert.deepEqual(failures, [], `H1 mobile line breaks:\n${failures.join('\n')}`);
});

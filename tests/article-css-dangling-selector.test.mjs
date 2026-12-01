import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';

// 2026-12-01：guxon.css 第 4 行結尾留了一段沒有大括號的 `body:has(.reading-nav.is-open)`，
// 下一行的 @media(max-width:600px) 整段手機規則因此失效，又被複製到 13 篇文章。選擇器後面一定要接 {…}。
const root = new URL('../', import.meta.url);
test('no article stylesheet leaves a selector without a block in front of an @-rule', () => {
  const bad = [];
  for (const d of readdirSync(new URL('blog/', root))) {
    if (!existsSync(new URL(`blog/${d}/`, root)) || d.includes('.')) continue;
    for (const f of readdirSync(new URL(`blog/${d}/`, root)).filter(f => f.endsWith('.css'))) {
      const css = readFileSync(new URL(`blog/${d}/${f}`, root), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      if (/(^|\})[^{}@]*[^\s{}@][^{}@]*@(media|supports|container)/.test(css)) bad.push(`blog/${d}/${f}`);
    }
  }
  assert.deepEqual(bad, []);
});

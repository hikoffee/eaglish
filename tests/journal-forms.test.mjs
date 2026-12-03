// 選物誌十二種文章形式（Hiram 2026-12-03 17:45、18:11、18:41 台北，Bingo 轉入 Kingdom GB-083）。
// 清單：config/journal-forms.json。寫法：docs/journal-article-framework.md「三、文章形式」。
// 後備規則：docs/journal-editorial-guidelines.md「選物誌文章形式」——對不上就先寫新形式給 Hiram 看，通過後才加進清單。
// 文章包的 identity.form 是可選的；有標就必須是已通過的形式（短碼或中文名）。
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync} from 'node:fs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const config = JSON.parse(read('config/journal-forms.json'));
const forms = config.forms;
const codeOf = value => forms.find(f => f.code === value || f.name === value)?.code;

test('journal forms config lists the twelve approved forms with unique codes, names and live template articles', () => {
  // 清單以 config 為準：Hiram 2026-12-03 通過十二種；第十三種起要他點頭後才加進 config，這裡不寫死數量。
  assert.ok(forms.length >= 12, 'at least the twelve forms Hiram approved on 2026-12-03');
  assert.equal(new Set(forms.map(f => f.code)).size, forms.length, 'unique codes');
  assert.equal(new Set(forms.map(f => f.name)).size, forms.length, 'unique names');
  for (const f of forms) {
    assert.match(f.code, /^[a-z]+(?:-[a-z]+)*$/, f.code);
    assert.ok(f.templates.length > 0, `${f.code} has a template`);
    for (const url of f.templates) {
      assert.match(url, /^\/blog\/[a-z0-9-]+\/$/, url);
      assert.ok(existsSync(new URL(`.${url}index.html`, root)), `${f.code}: ${url} exists`);
    }
  }
});

test('journal guidelines and framework carry all twelve forms and the fallback rule', () => {
  const framework = read('docs/journal-article-framework.md');
  const guidelines = read('docs/journal-editorial-guidelines.md');
  for (const f of forms) {
    assert.ok(framework.includes(`、${f.name}（\`${f.code}\`）`), `framework section for ${f.name}`);
    assert.ok(guidelines.includes(`| ${f.name} | \`${f.code}\` |`), `guidelines table row for ${f.name}`);
  }
  assert.match(guidelines, /\*\*後備規則\*\*/);
  assert.match(guidelines, /先寫一篇新形式給 Hiram 看/);
  assert.match(guidelines, /沒點頭之前，不作為下一篇的範本/);
  assert.match(framework, /這次不獨立成類/);
  // GB-082／GB-083：框架不得再鼓勵規格表或手機卡片款式表
  assert.doesNotMatch(framework, /比較方式\*\*：規格表/);
  assert.doesNotMatch(framework, /表格太寬就給左右滑或改卡片/);
});

test('article packages that declare a form use an approved one', () => {
  const packages = readdirSync(new URL('docs/', root)).filter(f => /-article-package-v\d+\.json$/.test(f));
  assert.ok(packages.length > 0, 'article packages found');
  const templateForm = new Map(forms.flatMap(f => f.templates.map(url => [url.split('/')[2], f.code])));
  let tagged = 0;
  for (const file of packages) {
    const pkg = JSON.parse(read(`docs/${file}`));
    assert.equal(pkg.form, undefined, `${file}: put the form in identity.form, not at the top level`);
    const value = pkg.identity?.form;
    if (value === undefined) continue;
    tagged++;
    const code = codeOf(value);
    assert.ok(code, `${file}: form "${value}" 不在 Hiram 已通過的十二種（config/journal-forms.json）。新形式要先寫一篇給 Hiram 看、說明為什麼十二種不夠；他通過後才加進清單，沒通過前不要標在文章包、也不要當下一篇的範本。`);
    const expected = templateForm.get(pkg.identity.slug);
    if (expected) assert.equal(code, expected, `${file}: /blog/${pkg.identity.slug}/ is the template for ${expected}`);
  }
  assert.ok(tagged >= 3, 'template packages are tagged');
  // 已標的三個範本文章包要對到正確形式
  const formOf = slug => {
    const file = packages.find(f => JSON.parse(read(`docs/${f}`)).identity?.slug === slug);
    return file ? codeOf(JSON.parse(read(`docs/${file}`)).identity?.form) : undefined;
  };
  assert.equal(formOf('luk'), 'staged-by-age');
  assert.equal(formOf('playmobil'), 'brand-lineup');
  assert.equal(formOf('eben-kombucha'), 'food-and-drink');
});

test('form check rejects an unapproved value and accepts code or Chinese name', () => {
  assert.equal(codeOf('brand-lineup'), 'brand-lineup');
  assert.equal(codeOf('同一品牌多款怎麼挑'), 'brand-lineup');
  // 反例用不會跟日後真形式撞名的測試值
  assert.equal(codeOf('__unapproved-form-fixture__'), undefined);
  assert.equal(codeOf('未通過的測試形式'), undefined);
});

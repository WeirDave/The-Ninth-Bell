// "START HERE.html" in the ZIP, and the page "About" in both versions.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { guide, html } from '../build/guide.mjs';
import { credits, SRD } from '../pixel/credits.js';

const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');

test('the guide in the ZIP is complete, and every link and picture in it is there without the internet', () => {
  const page = guide().replace(/base64,[A-Za-z0-9+/=]+/g, 'base64,'),
    ids = [...page.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'no name is given twice');
  assert.ok(page.includes(`Version ${JSON.parse(read('package.json')).version}.`));
  assert.ok(!/\/\*[A-Z]+\*\/|<!--[A-Z]+-->/.test(page));
  for (const [, to] of page.matchAll(/href="([^"]+)"/g)) assert.ok(to[0] === '#' ? ids.includes(to.slice(1)) : /^https:/.test(to), to);
  for (const [, to] of page.matchAll(/ src="([^"]+)"/g)) assert.match(to, /^data:image\/(png|jpeg);base64,$/);
  assert.ok(!/<(link|script|iframe)[^>]+(src|href)=/.test(page));
  const names = [...page.matchAll(/data-name="([^"]+)"/g)].map(m => m[1]);
  for (const [, f] of page.matchAll(/data-same="([^"]+)"/g)) assert.ok(names.includes(f), f);
  for (const f of ['getting-started', 'user-manual', '3d-version'])
    assert.equal((read(`docs/${f}.md`).match(/^#+ /gm) || []).length, html(read(`docs/${f}.md`), 'x').match(/<h\d /g).length, f);
  const plain = page.replace(/<(style|script|pre|code)[\s\S]*?<\/\1>/g, ' ');
  assert.ok(!/\*\*|\]\(|<p>\||<p>#/.test(plain), 'no Markdown is left');
});

test('the guide names every file of the ZIP that is started, and the ZIP gets the guide', () => {
  const page = read('build/guide.html'),
    yml = read('.github/workflows/release.yml');
  for (const n of ['The Ninth Bell', 'The Ninth Bell 3D'])
    for (const end of ['.bat', '.command', '.sh', '.html']) {
      const f = (end === '.html' ? '' : 'Play ') + n + end;
      assert.ok(page.includes(`<code>${f}</code>`), f);
      assert.ok(fs.existsSync(f), f);
    }
  assert.ok(yml.includes('node build/guide.mjs "$folder/START HERE.html"'));
  assert.ok(
    [...read('build/guide.mjs').matchAll(/from '([^']+)'/g)].every(m => /^(node:|\.\/policy)/.test(m[1])) &&
      !/from '(?!node:)/.test(read('build/policy.mjs')),
    'the release installs no packages for it',
  );
});

test('Markdown in the guides becomes what it means', () => {
  assert.equal(html('A **b** and `**c** <d>`.', 'x'), '<p>A <strong>b</strong> and <code>**c** &lt;d&gt;</code>.</p>');
  assert.equal(
    html('[a](user-manual.md#two-words) [b](#c) [d](../SECURITY.md)', 'solid'),
    '<p><a href="#manual-two-words">a</a> <a href="#solid-c">b</a> <a href="https://github.com/WeirDave/The-Ninth-Bell/blob/main/SECURITY.md">d</a></p>',
  );
  assert.equal(
    html('1. a\n2. b\n\n   | h |\n   |---|\n   | r |\n\n3. c', 'x').replace(/\n/g, ''),
    '<ol><li>a</li><li><p>b</p><div class="wide"><table><thead><tr><th>h</th></tr></thead><tbody><tr><td>r</td></tr></tbody></table></div></li><li>c</li></ol>',
  );
});

test('"About" of the 3D version lists every font and package that it is built with', () => {
  const own = credits(true).find(q => q[0] === 'Included')[1],
    names = [
      ...read('build/build.mjs')
        .match(/const PACKAGES = \[([\s\S]*?)\n\];/)[1]
        .matchAll(/\[\s*'([^']+)',\s*'(?:@fontsource|three)/g),
    ].map(m => m[1].replace(' (font)', ''));
  assert.equal(names.length, 6);
  for (const n of names) assert.ok(own.includes(n), n);
});
test('the pixel version names its one font in "About" and carries the license of it', () => {
  const page = read('The Ninth Bell.html'),
    fonts = [...page.matchAll(/@font-face\{font-family:"([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(fonts, ['La Belle Aurore']);
  assert.ok(
    credits(false)
      .find(q => q[0] === 'Included')[1]
      .includes(fonts[0]),
  );
  assert.match(page.slice(page.lastIndexOf('<!--')), /Kimberly Geswein[\s\S]+SIL OPEN FONT LICENSE/);
});

test('the rules that some names come from are credited in the words of their license, in both versions and in the ZIP', () => {
  for (const solid of [false, true]) assert.ok(credits(solid).some(q => q[1] === SRD));
  for (const f of ['THIRD-PARTY-NOTICES.txt', 'README.md']) assert.ok(read(f).includes(SRD), f);
});

test('names that belong to older rule books are in neither game nor in the guides', () => {
  const old =
    /THAC0|Spiritual Hammer|Chromatic Orb|Protection from Evil|Cure (Light|Serious|Critical)|Ring of Free Action|Ring of Wizardry|Extra Healing|Elixir of Health|Footman|Petrification|Breath weapon/;
  for (const f of [
    ...['pixel', 'src'].flatMap(d => fs.readdirSync(d).map(n => `${d}/${n}`)),
    'docs/getting-started.md',
    'docs/user-manual.md',
    'docs/3d-version.md',
  ])
    if (/\.(js|md)$/.test(f)) {
      const s = read(f).replace(/const RENAMED = \[[\s\S]*?\n\];/, '');
      assert.ok(!old.test(s), `${f}: ${s.match(old)?.[0]}`);
    }
});

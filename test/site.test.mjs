// The web page: the released game with a way to the 3D version, and nothing else changed.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { descend, newGame } from '../pixel/saga.js';
import { makeMember, rollFor } from '../pixel/party.js';
import { rng } from '../pixel/rules.js';
import { scriptsOf } from '../build/policy.mjs';
import { site } from '../build/site.mjs';
import { cover, iconText, readPng, writePng } from '../build/pictures.mjs';

const read = (...p) => fs.readFileSync(path.join(...p), 'utf8');

test('the web page offers both built games, each marked so that it leads to the other one', t => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ninthbell-site-'));
  t.after(() => fs.rmSync(out, { recursive: true, force: true }));
  site(out);
  const headOf = page => {
    const at = page.indexOf('<meta property="og:type"'),
      end = page.indexOf('<style>');
    assert.ok(at > 0 && end > at);
    return page.slice(at, end);
  };
  for (const [dir, other, file] of [
    ['pixel', '3d', 'The Ninth Bell.html'],
    ['3d', 'pixel', 'The Ninth Bell 3D.html'],
  ]) {
    const page = read(out, dir, 'index.html'),
      mark = ` data-beside="../${other}/"`;
    assert.equal(page.split(mark).length, 2);
    const head = headOf(page);
    assert.equal(
      page
        .replace(mark, '')
        .replace(head, () => '')
        .replace("img-src 'self' ", 'img-src ')
        .replace("connect-src 'self' ", 'connect-src '),
      read(file),
      'nothing else is changed',
    );
    assert.match(page, /dataset\??\.beside/, 'the built game reads the mark');
    for (const [, to] of head.matchAll(/href="([^":]*)"/g)) assert.ok(fs.existsSync(path.join(out, dir, to)), to);
  }
  assert.deepEqual(fs.readdirSync(out).sort(), [
    '3d',
    '3d.jpg',
    'cover.png',
    'game.webmanifest',
    'icon-192.png',
    'icon-512.png',
    'index.html',
    'pixel',
    'pixel.png',
    'version.json',
  ]);

  // The address itself is the choice between them, and everything that it leads to or shows is there.
  const choice = read(out, 'index.html'),
    head = headOf(choice),
    { version } = JSON.parse(read('package.json'));
  assert.deepEqual(JSON.parse(read(out, 'version.json')), { version });
  assert.ok(choice.includes(`>Version ${version}<`), 'the choice says which version is there');
  assert.ok(!/\/\*[A-Z]+\*\/|<!--HEAD-->/.test(choice), 'nothing is left to fill in');
  assert.ok(choice.includes('@font-face'));
  const links = [...choice.matchAll(/<a [^>]*href="([^"]*)"/g)].map(q => q[1]);
  assert.deepEqual(links.slice(0, 2), ['pixel/', '3d/']);
  assert.ok(
    choice.includes('<!--\nIM Fell English SC (font)') && choice.includes('SIL OPEN FONT LICENSE Version 1.1'),
    'the font travels with its notice',
  );
  // The other links lead to parts of the README and the manual that are really there.
  const names = md =>
      [...md.matchAll(/^#+ (.+)$/gm)].map(q =>
        q[1]
          .toLowerCase()
          .replace(/[^\w -]/g, '')
          .replaceAll(' ', '-'),
      ),
    HUB = 'https://github.com/WeirDave/The-Ninth-Bell';
  assert.equal(links.length, 7);
  for (const l of links.slice(2)) {
    assert.ok(l.startsWith(HUB), l);
    const rest = l.slice(HUB.length);
    if (rest[0] === '#') assert.ok(names(read('README.md')).includes(rest.slice(1)), l);
    else assert.ok(fs.existsSync(rest.replace('/blob/main/', '')), l);
  }
  for (const [, to] of choice.slice(choice.indexOf('<body>')).matchAll(/(?:href|src)="([^":]*)"/g))
    assert.ok(fs.existsSync(path.join(out, to)), to);

  // What a link to the page shows, and what a phone needs for its home screen, is all there and is what it is said to be.
  const has = k => head.match(new RegExp(`(?:property|name)="${k}" content="([^"]*)"`))?.[1],
    size = f => {
      const { w, h } = readPng(fs.readFileSync(path.join(out, f)));
      return `${w}x${h}`;
    };
  assert.equal(has('og:title'), 'The Ninth Bell');
  assert.ok(has('og:description').length > 50 && has('og:description').length < 200);
  assert.match(has('og:image'), /^https:.*\/cover\.png$/);
  assert.equal(size('cover.png'), `${has('og:image:width')}x${has('og:image:height')}`);
  const M = JSON.parse(read(out, 'game.webmanifest'));
  assert.equal(M.display, 'fullscreen');
  assert.equal(M.orientation, 'landscape');
  for (const i of M.icons) assert.equal(size(i.src), i.sizes);
  assert.ok(M.start_url === './' && head.includes('href="game.webmanifest"') && head.includes('href="icon-192.png"'));
});

test('the choice of version names who is waiting in each saved game, and keeps quiet about one that cannot be read', () => {
  const code = scriptsOf(read('build', 'choose.html'))[0];
  const says = saves => {
    const E = { pixel: {}, solid: {} };
    new Function('localStorage', 'document', 'addEventListener', code)(
      { getItem: k => saves[k] ?? null },
      { getElementById: k => E[k] },
      () => {},
    );
    return [E.pixel.textContent, E.solid.textContent];
  };
  const hero = makeMember({ name: 'Corvin', cls: 'mage', race: 'human', ab: rollFor('mage', 'human', rng(3)).ab }),
    S = newGame(3, hero),
    K = 'ninthbell.pixel.saga',
    put = q => ({ [K]: JSON.stringify(q) });
  assert.deepEqual(says({}), ['', '']);
  assert.deepEqual(says({ [K]: '{', 'ninthbell.auto': '[' }), ['', '']);
  assert.equal(says(put(S))[0], 'Saved game: Corvin, Vessen');
  assert.equal(says(put({ ...S, stage: 'done' }))[0], '');
  descend(S, 1);
  assert.equal(says(put(S))[0], `Saved game: Corvin, ${S.levels[1].name}`);
  assert.ok(S.levels[1].name);
  const other = { ...S, party: [{ ...S.party[0], name: 'Ada' }] },
    both = { ...put(S), [K + '.2']: JSON.stringify(other) };
  assert.match(says({ ...both, 'ninthbell.pixel.slot': '2' })[0], /: Ada,/);
  assert.match(says({ ...both, 'ninthbell.pixel.slot': '1' })[0], /: Corvin,/);
  assert.equal(says({ ...both, 'ninthbell.pixel.slot': '3' })[0], '');
  assert.equal(says({ 'ninthbell.auto': JSON.stringify({ name: 'Ada', place: 'Vessen' }) })[1], 'Saved game: Ada, Vessen');
});

test('what the choice of version and the README say about each version is what the code has', async () => {
  const { TALENTS } = await import('../pixel/talents.js'),
    { WEAPONS } = await import('../pixel/weapons.js'),
    { CLASSES, SINGLE } = await import('../pixel/party.js'),
    { BASES } = await import('../src/items.js'),
    S = await import('../src/talents.js'),
    R = await import('../src/rules.js');
  const n = o => Object.keys(o).length,
    arms = Object.values(BASES).filter(b => b.grp && b.slot === 'main').length,
    page = read('build', 'choose.html'),
    me = read('README.md');
  const pixel = [SINGLE.length, n(CLASSES) - SINGLE.length, n(WEAPONS), n(TALENTS)],
    solid = [arms, n(S.TALENTS), n(R.CLASSES) - R.SINGLE.length];
  assert.ok(page.includes(`${pixel[0]} classes, ${pixel[1]} class pairs, ${pixel[2]} weapons, ${pixel[3]} talents`));
  assert.ok(page.includes(`6 classes, ${solid[2]} class pairs, ${solid[0]} weapons, ${solid[1]} talents`), solid.join());
  assert.ok(me.includes(`| **Classes** | 6, and ${pixel[1]} pairs of classes | 6, and ${solid[2]} pairs of classes |`));
  assert.ok(me.includes(`| **Weapons** | ${pixel[2]} | ${solid[0]} |`));
  assert.ok(me.includes(`| **Talents** | ${pixel[3]} | ${solid[1]} |`));
});

test('the game itself has an icon and a description, and asks for no other file', () => {
  const page = read('pixel', 'page.html');
  assert.ok(page.includes(`<link rel="icon" href="${iconText()}">`));
  assert.match(page, /<meta name="description" content="[^"]{50,}">/);
  for (const [, to] of page.matchAll(/(?:href|src)="([^"]*)"/g)) assert.ok(to.startsWith('data:'), to);
  assert.ok(!page.includes('og:'));
});

test('a picture that is written can be read again, in every way that a row can be stored', () => {
  const w = 9,
    h = 7,
    d = Buffer.from(Array.from({ length: w * h * 3 }, (_, i) => ((i * 37) % 256) ^ (i >> 3)));
  assert.deepEqual(readPng(writePng({ w, h, d })), { w, h, d });
  const t = readPng(fs.readFileSync('docs/images/title.png'));
  assert.deepEqual([t.w, t.h], [960, 540]);
  const c = cover(t);
  assert.ok(c.d.subarray(0, 960 * 400 * 3).equals(t.d.subarray(0, 960 * 400 * 3)));
});

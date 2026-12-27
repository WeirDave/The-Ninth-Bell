// The web page: the released game with a way to the 3D version, and nothing else changed.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { site } from '../build/site.mjs';
import { cover, iconText, readPng, writePng } from '../build/pictures.mjs';

const read = (...p) => fs.readFileSync(path.join(...p), 'utf8');

test('the web page is the built game, marked so that its title leads to the 3D version', t => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ninthbell-site-')); t.after(() => fs.rmSync(out, { recursive: true, force: true }));
  site(out);
  const page = read(out, 'index.html'), mark = ' data-beside="3d/"', game = read('The Ninth Bell.html');
  assert.equal(page.split(mark).length, 2); const at = page.indexOf('<meta property="og:type"'), end = page.indexOf('<style>');
  assert.ok(at > 0 && end > at); const head = page.slice(at, end); assert.equal(page.replace(mark, '').replace(head, () => ''), game);
  assert.ok(page.includes('dataset.beside'), 'the built game reads the mark');
  assert.equal(read(out, '3d', 'index.html'), read('The Ninth Bell 3D.html'));
  assert.deepEqual(fs.readdirSync(out).sort(), ['3d', 'cover.png', 'game.webmanifest', 'icon-192.png', 'icon-512.png', 'index.html']);

  // What a link to the page shows, and what a phone needs for its home screen, is all there and is what it is said to be.
  const has = k => head.match(new RegExp(`(?:property|name)="${k}" content="([^"]*)"`))?.[1], size = f => { const { w, h } = readPng(fs.readFileSync(path.join(out, f))); return `${w}x${h}`; };
  assert.equal(has('og:title'), 'The Ninth Bell'); assert.ok(has('og:description').length > 50 && has('og:description').length < 200);
  assert.match(has('og:image'), /^https:.*\/cover\.png$/); assert.equal(size('cover.png'), `${has('og:image:width')}x${has('og:image:height')}`);
  const M = JSON.parse(read(out, 'game.webmanifest')); assert.equal(M.display, 'fullscreen'); assert.equal(M.orientation, 'landscape'); for (const i of M.icons) assert.equal(size(i.src), i.sizes);
  assert.ok(M.start_url === './' && head.includes('href="game.webmanifest"') && head.includes('href="icon-192.png"'));
});

test('the game itself has an icon and a description, and asks for no other file', () => {
  const page = read('pixel', 'page.html'); assert.ok(page.includes(`<link rel="icon" href="${iconText()}">`)); assert.match(page, /<meta name="description" content="[^"]{50,}">/);
  for (const [, to] of page.matchAll(/(?:href|src)="([^"]*)"/g)) assert.ok(to.startsWith('data:'), to); assert.ok(!page.includes('og:'));
});

test('a picture that is written can be read again, in every way that a row can be stored', () => {
  const w = 9, h = 7, d = Buffer.from(Array.from({ length: w * h * 3 }, (_, i) => i * 37 % 256 ^ (i >> 3))); assert.deepEqual(readPng(writePng({ w, h, d })), { w, h, d });
  const t = readPng(fs.readFileSync('docs/images/title.png')); assert.deepEqual([t.w, t.h], [960, 540]); const c = cover(t); assert.ok(c.d.subarray(0, 960 * 400 * 3).equals(t.d.subarray(0, 960 * 400 * 3)));
});

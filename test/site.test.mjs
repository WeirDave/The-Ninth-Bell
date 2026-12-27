// The web page: the released game with a way to the 3D version, and nothing else changed.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { site } from '../build/site.mjs';

const read = (...p) => fs.readFileSync(path.join(...p), 'utf8');

test('the web page is the built game, marked so that its title leads to the 3D version', t => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ninthbell-site-')); t.after(() => fs.rmSync(out, { recursive: true, force: true }));
  site(out);
  const page = read(out, 'index.html'), mark = ' data-beside="3d/"';
  assert.equal(page.split(mark).length, 2); assert.equal(page.replace(mark, ''), read('The Ninth Bell.html'));
  assert.ok(page.includes('dataset.beside'), 'the built game reads the mark');
  assert.equal(read(out, '3d', 'index.html'), read('The Ninth Bell 3D.html'));
  assert.deepEqual(fs.readdirSync(out).sort(), ['3d', 'index.html']);
});

// The number of the next release, and its note, made from what waits in docs/releases/next/.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { following, stamp, waiting } from '../build/release.mjs';

const LOCK = `{\n  "name": "x",\n  "version": "4.9.3",\n  "lockfileVersion": 3,\n  "packages": {\n    "": {\n      "version": "4.9.3"\n    },\n    "node_modules/y": {\n      "version": "4.9.3"\n    }\n  }\n}\n`;
function folder(t, notes) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ninthbell-release-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(dir, 'docs/releases/next'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'package.json'), '{\n  "name": "x",\n  "version": "4.9.3"\n}\n');
  fs.writeFileSync(path.join(dir, 'package-lock.json'), LOCK);
  for (const f in notes) fs.writeFileSync(path.join(dir, 'docs/releases/next', f), notes[f]);
  return { dir, read: f => fs.readFileSync(path.join(dir, f), 'utf8') };
}

test('something new counts up the second number, and corrections alone the third', () => {
  assert.equal(following('4.9.3', [{ fix: true }]), '4.9.4');
  assert.equal(following('4.9.3', [{ fix: true }, { fix: false }]), '4.10.0');
});

test('one note becomes the note of the release as it is', t => {
  const { dir, read } = folder(t, { 'owls.fix.md': '# Owls\n\n## What changed\n\n- They blink.\n' });
  assert.deepEqual(stamp(dir), { version: '4.9.4', title: 'Owls' });
  assert.equal(read('docs/releases/v4.9.4.md'), '# Owls\n\n## What changed\n\n- They blink.\n');
  assert.equal(JSON.parse(read('package.json')).version, '4.9.4');
  assert.equal(read('package-lock.json'), LOCK.replace('4.9.3', '4.9.4').replace('4.9.3', '4.9.4'));
  assert.deepEqual(waiting(dir), []);
  assert.deepEqual(stamp(dir), { version: '4.9.4', title: '' }, 'nothing waits, so nothing changes');
});

test('notes that wait together are one release', t => {
  const { dir, read } = folder(t, { 'b.fix.md': '# Bells\n\n- Louder.\n', 'a.md': '# Antlers\n\n## What changed\n\n- New.\n' });
  assert.deepEqual(stamp(dir), { version: '4.10.0', title: 'Antlers · Bells' });
  assert.equal(
    read('docs/releases/v4.10.0.md'),
    '# Antlers · Bells\n\n## Antlers\n\n### What changed\n\n- New.\n\n## Bells\n\n- Louder.\n',
  );
});

test('a note without a title or a text is refused', t => {
  for (const s of ['', 'Owls\n\n- Blink.\n', '# Owls\n']) assert.throws(() => waiting(folder(t, { 'x.md': s }).dir), /x\.md needs/);
});

test('the notes that wait now can be released', () => {
  waiting();
});

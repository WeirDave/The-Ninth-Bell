// "Report a problem": the file with the log, and the form on GitHub that asks for it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { downloads } from './sim/downloads.mjs';
globalThis.location = { protocol: 'file:', pathname: '/' };
const { begin, click, frame, key, playOn, push } = await import('./pixel-screen.mjs'),
  { game, SEED } = await import('./sim/games.mjs'),
  { pack, PIXEL } = await import('../pixel/keep.js'),
  { brief, formFor } = await import('../pixel/report.js'),
  Log = await import('../pixel/playlog.js');
await begin();
await playOn(game(SEED, ['fighter', 'thief', 'cleric', 'mage'], 50));
const form = fs.readFileSync(new URL('../.github/ISSUE_TEMPLATE/bug_report.yml', import.meta.url), 'utf8');

test('a player who never opened the dev tools gets a file with what happened, the error and the game, and a form that names it', async () => {
  const files = downloads(),
    was = globalThis.open,
    make = document.createElement,
    went = [];
  let name = '';
  document.createElement = k => (k === 'a' ? { click() { name = this.download; } } : make(k)); // prettier-ignore
  globalThis.open = (...a) => went.push(a);
  try {
    assert.equal(Log.recording(), false);
    await key('j');
    await key('Escape');
    console.error(new Error('the bell is cracked'));
    await key('Home');
    await push('Help');
    // The cards are not read out by their words here.
    const { ui } = await import('../pixel/draw.js'),
      b = ui.hot.find(q => q.s === 'Report a problem');
    await click(b.x + 5, b.y + 5);
    await frame(1);
  } finally {
    files.end();
    globalThis.open = was;
    document.createElement = make;
  }
  assert.equal(files.L.length, 1);
  assert.match(name, /^The Ninth Bell - Report - \d{4}-\d\d-\d\d \d\d\.\d\d\.txt$/);
  const q = JSON.parse(files.L[0]);
  assert.deepEqual([q.kind, q.of], ['log', 'pixel']);
  assert.equal(q.entries[0].k, 'begin');
  assert.ok(q.entries.some(e => e.k === 'key' && e.s === 'j'));
  assert.ok(q.entries.some(e => e.k === 'button' && e.s.startsWith('Report a problem')));
  assert.ok(q.entries.some(e => e.k === 'error' && e.s.includes('the bell is cracked')));
  assert.equal(globalThis.bell.game.fromFile(pack(PIXEL, q.saves)).S.seed, globalThis.bell.S.seed);
  assert.equal(went.length, 1);
  const P = new URL(went[0][0]).searchParams;
  assert.ok(P.get('log').includes(name));
  // Whoever does not bring the file still sends the last lines.
  assert.match(P.get('recent'), /keys: j Escape[^]*error: Error: the bell is cracked[^]*button: Report a problem/);
  assert.match(P.get('environment'), /\(pixel\)[^]+downloaded copy[^]+the bell is cracked/);
});
test('the names in the address are fields of the form, and its address stays short', () => {
  for (const solid of [false, true]) {
    const to = formFor([{ k: 'error', s: '\n<é>'.repeat(500) }], solid, 'x.txt'),
      P = new URL(to).searchParams;
    for (const k of P.keys()) if (k !== 'template') assert.match(form, new RegExp(`^    id: ${k}\\r?$`, 'm'));
    assert.ok(form.includes(`- ${P.get('which')}\n`) || form.includes(`- ${P.get('which')}\r\n`));
    // Somebody who has to sign in first gets it packed into another address.
    assert.ok(encodeURIComponent(to).length < 5500, String(encodeURIComponent(to).length));
  }
  // GitHub takes no files in a box that shows its text as code.
  const box = form.split(/^  - type:/m).find(s => /id: log\b/.test(s));
  assert.doesNotMatch(box, /render:/);
});
test('the form gets as many of the last lines as there is room for, and none that is cut', () => {
  const L = Array.from({ length: 900 }, (_, i) => ({ t: i * 1000, k: 'says', s: `Wren hits "Ghoul" & <b> for ${i}.` })),
    to = formFor(L, true, 'x.txt'),
    got = new URL(to).searchParams.get('recent').split('\n');
  assert.ok(encodeURIComponent(to).length <= 5500 && got.length > 20, `${got.length}`);
  assert.deepEqual(got, brief(L).slice(-got.length));
  assert.equal(got.at(-1), '-0s says: Wren hits "Ghoul" & <b> for 899.');
  assert.equal(new URL(formFor([], true, '')).searchParams.has('recent'), false);
});
test('only the last entries are kept in memory', () => {
  for (let i = 0; i < 1500; i++) Log.note('key', { s: String(i) });
  assert.equal(Log.recent().length, 1000);
  assert.equal(Log.recent().at(-1).s, '1499');
});

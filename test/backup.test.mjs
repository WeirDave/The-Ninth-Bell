// The saved games of the 3D version as a file.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { secureIds } from '../build/build.mjs';
import { load, fakeUI } from './sim/load.mjs';
import { DEEP, PIXEL, pack, plain } from '../pixel/keep.js';
const M = await load(),
  { R, I } = M,
  at = k => JSON.parse(localStorage.getItem('ninthbell.' + k)),
  put = (k, s) => localStorage.setItem('ninthbell.' + k, JSON.stringify(s));
const g = new M.Game(fakeUI());
g.lights = () => {};
g.start(
  R.makeCharacter({
    name: 'Ada',
    race: 'human',
    cls: 'mage',
    sex: 'f',
    align: 'Lawful Good',
    spec: null,
    ab: { str: 15, dex: 13, con: 14, int: 16, wis: 13, cha: 12 },
    exStr: 50,
    look: { hair: '#222', cloth: '#333', cloak: '#444' },
  }),
  'standard',
  'turns',
);
g.join('brannoc');
g.enter('l1');

test('three.js in the built game takes its ids from a secure source, and each is a UUID of its own', () => {
  const code = secureIds(fs.readFileSync(new URL('../node_modules/three/build/three.core.js', import.meta.url), 'utf8')),
    lut = code.match(/const _lut = \[[^\]]*\];/)[0],
    made = code.match(/function generateUUID\(\) \{[\s\S]*?\n\}/)[0],
    id = new Function(`${lut}\n${made}\nreturn generateUUID;`)(),
    L = Array.from({ length: 200 }, id);
  assert.doesNotMatch(made, /Math\.random/);
  for (const q of L) assert.match(q, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(new Set(L).size, L.length);
  assert.throws(() => secureIds('const d0 = 1;'), /has changed/);
});

test('a file holds every slot, and puts each back where it was without touching the others', () => {
  for (let i = 0; i < 60; i++) g.pack.push(I.genItem(1 + (i % 6), i % 3, M.D.SPELLS, new Set()));
  assert.ok(g.save('auto') && g.save('2'));
  const a = at('auto'),
    text = M.Game.toFile(),
    { games } = M.Game.fromFile(text);
  assert.deepEqual(Object.keys(games).sort(), ['2', 'auto']);
  assert.deepEqual(games.auto, a, 'nothing in a saved game of its own is changed by reading it from a file');
  // Two of the signs that a map is written in are also signs of HTML, and are only taken out of everything else.
  const m = structuredClone(a),
    id = Object.keys(m.levels)[0];
  m.levels[id].known = '0<=>?o';
  m.levels[id].name = '<b>';
  put('auto', m);
  let q = M.Game.fromFile(M.Game.toFile()).games.auto.levels[id];
  assert.deepEqual([q.known, q.name], ['0<=>?o', 'b']);
  // The signs just outside of 0 to o, each beside one that is only left alone in a map.
  for (const [known, kept] of [
    ['0<o', '0<o'],
    ['0</', '0/'],
    ['0<p', '0p'],
  ]) {
    m.levels[id].known = known;
    put('auto', m);
    assert.equal(M.Game.fromFile(M.Game.toFile()).games.auto.levels[id].known, kept);
  }
  m.levels[id].known = '<img src=x>';
  put('auto', m);
  assert.doesNotMatch(M.Game.fromFile(M.Game.toFile()).games.auto.levels[id].known, /[<>]/);
  put('auto', a);
  put('auto', { ...a, gold: 1 });
  put('3', { ...a, gold: 3 });
  assert.ok(M.Game.restore(games));
  assert.equal(at('auto').gold, a.gold);
  assert.equal(at('3').gold, 3);
  const h = new M.Game(fakeUI());
  h.lights = () => {};
  h.load('2');
  assert.equal(h.hero.name, 'Ada');
  assert.equal(h.pack.length, g.pack.length);
});
test('a file cannot bring markup into the pages, and a broken or foreign one is refused', () => {
  const s = at('auto');
  s.name = s.party[0].ch.name = '<img src=x onerror="alert(1)">';
  const { games } = M.Game.fromFile(pack(DEEP, { auto: JSON.stringify(s), 1: '{"v":1}', 2: '{', other: JSON.stringify(s) }));
  assert.deepEqual(Object.keys(games), ['auto']);
  assert.doesNotMatch(JSON.stringify([games.auto.name, games.auto.party[0].ch.name]).replace(/^\["|","|"\]$/g, ''), /[<>"]/);
  assert.deepEqual(plain({ '<b>': 1 }), { b: 1 });
  assert.match(M.Game.fromFile(pack(PIXEL, {})).why, /does not belong/);
  assert.match(M.Game.fromFile(pack(DEEP, { 1: 'null' })).why, /cannot be read/);
  assert.match(M.Game.fromFile(null).why, /no saved game/);
});
/** A window of its own, which hears what the browser tells it. */
function another() {
  const on = {},
    was = globalThis.addEventListener;
  globalThis.addEventListener = (k, f) => (on[k] ||= []).push(f);
  const w = new M.Game(fakeUI());
  globalThis.addEventListener = was;
  w.lights = () => {};
  w.hears = k => on[k]?.forEach(f => f({}));
  return w;
}
test('a window in which the game has gone on elsewhere stops and saves nothing more', () => {
  const a = another(),
    b = another();
  a.load('2');
  a.goldN = 700;
  a.hears('blur');
  assert.equal(at('auto').gold, 700, 'it saves as it is left, so that the other one goes on from there');
  a.hears('storage');
  assert.ok(a.playing, 'its own saves do not stop it');
  b.load('auto');
  assert.equal(b.goldN, 700);
  a.goldN = 1;
  a.hears('storage');
  assert.equal(a.playing, false);
  assert.equal(a.ui.last, 'elsewhere');
  a.hears('pagehide');
  a.playing = true;
  assert.equal(a.save(), false);
  assert.equal(a.trySave('2'), false);
  assert.equal(a.playing, false);
  assert.equal(at('auto').gold, 700);
  assert.notEqual(at('2').gold, 1);
  b.goldN = 800;
  assert.ok(b.save());
  assert.equal(at('auto').gold, 800);
});
test('a window finds out by itself, a file stops the others too, and cleared data stops nobody', () => {
  const a = another(),
    b = another();
  a.load('auto');
  b.load('auto');
  a.goldN = 1;
  assert.equal(a.save(), false, 'seen without being told');
  assert.equal(at('auto').gold, 800);
  assert.ok(b.save());
  const { games } = M.Game.fromFile(M.Game.toFile());
  M.Game.restore(games);
  b.goldN = 1;
  assert.equal(b.save(), false);
  assert.equal(at('auto').gold, 800);
  const c = another(),
    get = localStorage.getItem;
  c.load('auto');
  localStorage.getItem = k => (k === 'ninthbell.window' ? null : get(k));
  try {
    assert.ok(c.save());
  } finally {
    localStorage.getItem = get;
  }
});

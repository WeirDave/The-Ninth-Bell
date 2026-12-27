// The saved games of the 3D version as a file.
import test from 'node:test'; import assert from 'node:assert/strict'; import { load, fakeUI } from './sim/load.mjs';
import { DEEP, PIXEL, pack, plain } from '../pixel/keep.js';
const M = await load(), { R, I } = M, at = k => JSON.parse(localStorage.getItem('ninthbell.' + k)), put = (k, s) => localStorage.setItem('ninthbell.' + k, JSON.stringify(s));
const g = new M.Game(fakeUI()); g.lights = () => {};
g.start(R.makeCharacter({ name: 'Ada', race: 'human', cls: 'mage', sex: 'f', align: 'Lawful Good', spec: null, ab: { str: 15, dex: 13, con: 14, int: 16, wis: 13, cha: 12 }, exStr: 50, look: { hair: '#222', cloth: '#333', cloak: '#444' } }), 'standard', 'turns'); g.join('brannoc'); g.enter('l1');

test('a file holds every slot, and puts each back where it was without touching the others', () => {
  for (let i = 0; i < 60; i++) g.pack.push(I.genItem(1 + i % 6, i % 3, M.D.SPELLS, new Set())); assert.ok(g.save('auto') && g.save('2')); const a = at('auto'), text = M.Game.toFile(), { games } = M.Game.fromFile(text); assert.deepEqual(Object.keys(games).sort(), ['2', 'auto']);
  assert.deepEqual(games.auto, a, 'nothing in a saved game of its own is changed by reading it from a file');
  put('auto', { ...a, gold: 1 }); put('3', { ...a, gold: 3 }); assert.ok(M.Game.restore(games)); assert.equal(at('auto').gold, a.gold); assert.equal(at('3').gold, 3);
  const h = new M.Game(fakeUI()); h.lights = () => {}; h.load('2'); assert.equal(h.hero.name, 'Ada'); assert.equal(h.pack.length, g.pack.length);
});
test('a file cannot bring markup into the pages, and a broken or foreign one is refused', () => {
  const s = at('auto'); s.name = s.party[0].ch.name = '<img src=x onerror="alert(1)">'; const { games } = M.Game.fromFile(pack(DEEP, { auto: JSON.stringify(s), 1: '{"v":1}', 2: '{', other: JSON.stringify(s) }));
  assert.deepEqual(Object.keys(games), ['auto']); assert.doesNotMatch(JSON.stringify([games.auto.name, games.auto.party[0].ch.name]).replace(/^\["|","|"\]$/g, ''), /[<>"]/); assert.deepEqual(plain({ '<b>': 1 }), { b: 1 });
  assert.match(M.Game.fromFile(pack(PIXEL, {})).why, /does not belong/); assert.match(M.Game.fromFile(pack(DEEP, { 1: 'null' })).why, /cannot be read/); assert.match(M.Game.fromFile(null).why, /no saved game/);
});

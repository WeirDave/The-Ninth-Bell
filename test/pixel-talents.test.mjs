// What somebody can learn has to be possible: with the weapon in their hands, under their vows, and in a game that was saved before the tree changed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Fight, about } from '../pixel/rules.js';
import { TREE, TALENTS, renew, before } from '../pixel/talents.js';
import * as P from '../pixel/party.js';
import * as Saga from '../pixel/saga.js';
import { kitOf, armsOf } from '../pixel/weapons.js';

const AB = { str: 16, dex: 15, con: 15, int: 13, wis: 16, cha: 10 };
const game = (cls, wep, talents, race = 'halfelf') => {
  const S = Saga.newGame(5, P.makeMember({ name: 'Rowan', cls, race, ab: AB, wep })); S.party[0].talents = talents; return S;
};
const fight = (cls, wep, talents) => {
  const S = game(cls, wep, talents), room = { h: Array.from({ length: 10 }, () => Array(11).fill(0)), props: {}, bell: { x: 10, y: 0 }, home: [[4, 5]], lairs: [[5, 5]], door: [0, 0] };
  const m = S.party[0], F = Saga.full(m);
  const f = new Fight({ seed: 1, goal: 'slay', pack: ['prior'], room, party: [ready(m, F)] }); f.pct = () => true; return [f, f.heroes[0], f.foes[0]];
};
const ready = (m, F) => ({ kind: m.id, name: m.name, cls: m.cls, hp: F.max, max: F.max, ac: F.ac, thac0: F.thac0, mv: F.mv, sv: F.sv, hit: F.hit, plus: F.dmg, pow: F.pow, kit: kitOf(m.cls, m.wep), arms: armsOf(m.cls, m.wep), spells: [], tal: m.talents, finds: [] });

test('Two Blades needs a free hand, and keeps a cleric to weapons without an edge', () => {
  const blows = (cls, wep) => { const [f, u, t] = fight(cls, wep, ['blades']), L = [], strike = f.strike; f.strike = function (a, b, ab, o) { L.push(ab); return strike.call(this, a, b, ab, o); }; assert.ok(f.use(u, wep, t.x, t.y)); return L; };
  assert.deepEqual(blows('ranger', 'sword'), ['sword', 'blade']);
  for (const w of ['great', 'halberd', 'staff']) assert.deepEqual(blows('ranger', w), [w], 'both hands are full');
  assert.deepEqual(blows('ranger+cleric', 'hammer'), ['hammer', 'club']);
  const say = w => about(fight('ranger', w, ['blades'])[1], w); assert.match(say('sword'), /other hand/); assert.doesNotMatch(say('great'), /other hand/);
});

test('a talent that was replaced becomes the new one, and can be exchanged', () => {
  assert.deepEqual(renew(['memory', 'veil', 'twin']), { talents: ['memory', 'extend', 'twin'], fresh: ['extend'] });
  assert.deepEqual(renew(['dusk'], ['dusk']), { talents: ['dusk'], fresh: ['dusk'] });
  const S = game('mage', 'staff', ['memory', 'veil'], 'human'); S.party[0].points = 0; S.party[0].fresh = [];
  S.fight = { units: [{ tal: ['veil'] }, {}] };
  const L = Saga.load(JSON.stringify(S)), m = L.party[0]; assert.deepEqual(m.talents, ['memory', 'extend']); assert.deepEqual(L.fight.units[0].tal, ['extend']);
  assert.ok(Saga.unlearn(L, 'm1', 'extend')); assert.equal(m.points, 1); assert.ok(Saga.learn(L, 'm1', 'bolts'));
  assert.deepEqual(Saga.load(JSON.stringify(L)).party[0].talents, ['memory', 'bolts']);
});

test('every class has seven different talents, and no shot rests on a blade', () => {
  for (const c of P.SINGLE) { const L = TREE[c].flat(); assert.equal(new Set(L).size, 7); assert.ok(L.every(t => TALENTS[t])); }
  assert.deepEqual(before('pin', 'ranger'), ['steady']); assert.deepEqual(before('volley', 'ranger'), ['pin', 'fleet']);
});

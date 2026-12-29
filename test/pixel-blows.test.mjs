// The sounds of blows, and of what a fighter and a paladin can do: that they can be heard without crackling, and that the rules say which of them is due.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOWS, DEEDS, PLAIN, TOP, blowWave, loudness, soundOf } from '../pixel/blows.js';
import { ABIL } from '../pixel/rules.js';
import { FOES } from '../pixel/foes.js';
import { WEAPONS, SIDEARMS } from '../pixel/weapons.js';
import * as Saga from '../pixel/saga.js';
import { game, SEED } from './sim/games.mjs';

const SR = 48000;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

test('every blow and deed is as loud as it should be, never crackles, and ends in silence', () => {
  for (const [id, [long, db]] of Object.entries({ ...BLOWS, ...DEEDS }))
    for (let i = 0; i < 4; i++) {
      const w = blowWave(SR, id, rnd);
      assert.equal(w.length, Math.round(long * SR), id);
      assert.ok(
        w.every(x => Number.isFinite(x) && Math.abs(x) <= TOP + 1e-6),
        id,
      );
      assert.ok(Math.abs(loudness(w, SR) - PLAIN - db) < 1, `${id} ${loudness(w, SR)}`);
      assert.ok(Math.abs(w[0]) < 0.01 && Math.abs(w.at(-1)) < 0.01, id);
    }
});

test('blows are short, and no two of a kind are the same', () => {
  for (const id in BLOWS) {
    if (id !== 'strong') assert.ok(BLOWS[id][0] < 0.5, id);
    assert.ok(!same(blowWave(SR, id, rnd), blowWave(SR, id, rnd)), id);
  }
});

test('every weapon for close by has a sound, no other weapon has one, and every enemy that is named exists', () => {
  for (const [k, w] of Object.entries({ ...WEAPONS, ...SIDEARMS })) assert.equal(!!soundOf(k), !!w.near, k);
  for (const k of ['dagger', 'bash']) assert.ok(ABIL[k] && BLOWS[soundOf(k)], k);
  for (const k of ['skel', 'guard', 'wight', 'miner', 'sworn', 'prior', 'hammerman', 'doorward'])
    assert.ok(FOES[k] && BLOWS[soundOf(k)], k);
  for (const k of ['rat', 'hound', 'ghoul']) assert.equal(soundOf(k), undefined, k);
});

/** An empty floor with these people at the left edge, and an enemy beside the first of them. */
function field(classes, kind = 'sworn', tal = []) {
  const S = game(SEED, classes);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  const F = Saga.battle(S);
  F.units = F.units.filter(u => u.side === 'hero');
  Object.assign(F, { props: {}, surf: {}, h: F.h.map(r => r.map(() => 0)), goal: 'slay', side: 'hero', over: null, round: 1, meek: 0 });
  F.heroes.forEach((h, i) => {
    Object.assign(h, { x: 0, y: 2 + i, max: 40, hp: 40, down: false, held: 0, stuck: 0, prone: 0, hidden: 0, first: 1 });
    if (!i) h.tal = tal;
    F.fresh(h);
  });
  const f = F.foe(kind, 1, 2);
  f.hp = f.max = 500;
  F.saves = () => new Set();
  F.take();
  return [F, ...F.heroes, f];
}
const heard = F =>
  F.take()
    .map(e => e.hear || (e.e === 'hear' && e.s))
    .filter(Boolean);

test('a blow says what struck, and a near miss is stopped only by armour', () => {
  const [F, h, f] = field(['fighter'], 'guard'),
    blow = (a, t, ab, die) => {
      F.d20 = () => die;
      F.strike(a, t, ab);
      return F.take().find(e => e.e === 'melee');
    },
    need = 21 - Math.round(F.odds(h, f, 'sword').p / 5);
  assert.equal(blow(h, f, 'sword', 20).with, 'sword');
  assert.equal(blow(h, f, 'sword', need - 1).stopped, 1);
  assert.equal(blow(h, f, 'sword', need).stopped, undefined, 'it hit');
  if (need > 6) assert.equal(blow(h, f, 'sword', need - 5).stopped, undefined, 'a wide miss');
  assert.equal(blow(f, h, null, 20).with, 'guard');
  f.ac = 8;
  assert.equal(blow(h, f, 'sword', 21 - Math.round(F.odds(h, f, 'sword').p / 5) - 1)?.stopped, undefined, 'no armour');
});

test('Defend is a drag that grows, and then a thud that is louder than all of it', () => {
  for (let i = 0; i < 6; i++) {
    const w = blowWave(SR, 'defend', rnd),
      most = (a, b) => w.subarray(a * SR, b * SR).reduce((m, x) => Math.max(m, Math.abs(x)), 0),
      sum = (a, b) => Math.sqrt(w.subarray(a * SR, b * SR).reduce((m, x) => m + x * x, 0) / (b - a) / SR);
    assert.ok(sum(0.4, 0.58) > sum(0.02, 0.2) * 1.2, `${sum(0.4, 0.58)} ${sum(0.02, 0.2)}`);
    assert.ok(sum(0.02, 0.2) > sum(0.62, 0.72) * 0.08, 'the drag is heard from the start');
    assert.ok(most(0.62, 0.72) > most(0, 0.6) * 1.2, `${most(0.62, 0.72)} ${most(0, 0.6)}`);
  }
});

test('Challenge, Defend, Ready, Lay on Hands and the talents each have a sound of their own', () => {
  let [F, h, f] = field(['paladin'], 'sworn', ['riposte', 'unbroken']);
  const act = (ab, u = h) => {
    u.acted = false;
    u.cd = {};
    if (!u.bar.includes(ab)) u.bar.push(ab);
    assert.ok(F.use(u, ab, u.x, u.y), ab);
    return heard(F);
  };
  assert.deepEqual(act('challenge'), ['challenge']);
  assert.deepEqual(act('defend'), ['defend']);
  assert.deepEqual(act('ready'), ['ready']);
  h.hp = 5;
  h.uses.lay = 1;
  assert.deepEqual(act('lay'), ['lay']);
  F.hurt(h, 99);
  assert.deepEqual(heard(F), ['unbroken']);
  F.d20 = () => 1;
  F.strike(f, h, null);
  assert.deepEqual(heard(F), ['riposte']);
  [F, h, f] = field(['fighter'], 'sworn', ['whirl', 'surge']);
  assert.deepEqual(act('whirl'), ['whirl']);
  h.acted = false;
  h.bar.push('surge');
  assert.ok(F.use(h, 'surge', h.x, h.y));
  assert.equal(F.take().find(e => e.e === 'aura').s, 'breath');
});

test('Give Thanks is heard once, however many it heals', () => {
  const [F, p, m, t, f] = field(['paladin', 'mage', 'thief'], 'sworn', ['triumph']);
  m.hp = t.hp = 10;
  f.hp = 1;
  F.foe('sworn', 9, 9);
  F.d20 = () => 19;
  assert.ok(F.use(p, p.arms.near, f.x, f.y));
  assert.ok(f.dead && m.hp === 15 && t.hp === 15);
  assert.deepEqual(heard(F), ['thanks', 'none']);
});

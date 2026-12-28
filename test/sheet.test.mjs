// One person has the same numbers in both versions: what src/sheet.js gives the 3D version is compared with real fights of the pixel version.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as P from '../pixel/party.js';
import { Fight, GEAR, SAVES, diceOf, written, needOf, placeOf } from '../pixel/rules.js';
import { CHOICE, RARE, armsOf, kitOf } from '../pixel/weapons.js';
import { choicesOf } from '../pixel/talents.js';
import * as Saga from '../pixel/saga.js';
import { sheet, WALK, ROUND } from '../src/sheet.js';
import * as R from '../src/rules.js';

const SCORES = [
  { str: 16, dex: 15, con: 15, int: 13, wis: 16, cha: 10 },
  { str: 9, dex: 18, con: 8, int: 17, wis: 7, cha: 12 },
  { str: 18, dex: 6, con: 17, int: 18, wis: 18, cha: 17 },
];
const COMBOS = Object.keys(P.CLASSES).flatMap(cls =>
  Object.keys(P.RACES)
    .filter(r => P.RACES[r].classes.includes(cls))
    .map(race => [cls, race]),
);
const someone = (cls, race, level = 1, ab = SCORES[0], wep = undefined) => {
  const m = P.makeMember({ id: 'm1', name: 'Rowan', cls, race, ab, ...(wep && { wep }) });
  if (level > 1) P.grant(m, P.xpFor(cls, level), () => 0.7);
  assert.equal(m.level, level);
  return m;
};
/** The person in a fight of the pixel version, beside an enemy who stands on flat ground. */
const fight = m => {
  const F = Saga.full(m),
    room = {
      h: Array.from({ length: 10 }, () => Array(11).fill(0)),
      props: {},
      bell: { x: 10, y: 0 },
      home: [[4, 5]],
      lairs: [[5, 5]],
      door: [0, 0],
    };
  const f = new Fight({
    seed: 1,
    goal: 'slay',
    pack: ['skel'],
    room,
    party: [
      {
        kind: m.id,
        name: m.name,
        cls: m.cls,
        lv: m.level,
        race: m.race,
        hp: F.max,
        max: F.max,
        ac: F.ac,
        thac0: F.thac0,
        sv: F.sv,
        mv: F.mv,
        hit: F.hit,
        plus: F.dmg,
        arc: F.arc,
        pow: F.pow,
        pray: F.heal,
        kit: kitOf(m.cls, m.wep, m),
        arms: armsOf(m.cls, m.wep),
        spells: [],
        tal: m.talents,
        finds: m.finds,
      },
    ],
  });
  return [f, f.heroes[0], f.foes[0]];
};
/** What the 3D version has to roll on a d20, where a 1 always fails and a 20 never does. */
const roll = need => Math.max(2, Math.min(20, need));
function same(m, what) {
  const st = sheet(m),
    [f, u, t] = fight(m),
    arms = armsOf(m.cls, m.wep);
  assert.deepEqual([st.maxhp, st.ac, st.thac0, st.squares, st.lv, st.pow], [u.max, u.ac, u.thac0, u.mv, u.lv, u.pow], what);
  assert.deepEqual(
    st.saves,
    Object.keys(SAVES).map(k => needOf(f.save(u, null, k))),
    what + ', saving throws',
  );
  for (const [w, k] of [
    [st.main, arms.lead],
    [st.side, arms.near === arms.lead ? arms.far : arms.near],
  ]) {
    assert.equal(!!w, !!k, what);
    if (!w) continue;
    const ab = u.bar.includes(k) ? k : 'dagger';
    assert.ok(u.bar.includes(ab) || m.cls === 'mage', `${what}: ${k}`);
    // The enemy wears too little for the weapons that go through armour, and nobody is hidden, blessed or helped.
    for (const ac of [5, 7, 10]) {
      t.ac = ac;
      const O = f.odds(u, t, ab),
        extra = O.notes.reduce((n, q) => n + q[1], 0);
      if (O.p > 5 && O.p < 95)
        assert.equal(roll(R.attackRoll(st.thac0, w.hit, ac).need), roll(needOf(O.p - extra)), `${what}, ${k} against ${ac}`);
    }
    assert.equal(w.d + (w.dmg ? (w.dmg > 0 ? '+' : '') + w.dmg : ''), written(diceOf(u, ab)), `${what}, damage of ${k}`);
  }
  if (P.CLASSES[m.cls].spells) {
    const [, , p] = diceOf(u, 'ember');
    assert.equal(st.mind.dmg + 2, p, what + ', cantrip');
    t.ac = 7;
    const O = f.odds(u, t, 'ember'),
      n = O.notes.reduce((q, r) => q + r[1], 0);
    if (O.p > 5 && O.p < 95) assert.equal(roll(R.attackRoll(st.thac0, st.mind.hit, 7).need), roll(needOf(O.p - n)), what + ', cantrip');
  }
}

test('every class of every race has the same numbers on every level', () => {
  assert.equal(Object.keys(P.CLASSES).length, 14);
  let n = 0;
  for (const [cls, race] of COMBOS)
    for (const ab of SCORES)
      for (let l = 1; l <= P.TOP_LEVEL; l++) {
        same(someone(cls, race, l, ab), `${race} ${cls} ${l}`);
        n++;
      }
  assert.equal(n, COMBOS.length * SCORES.length * P.TOP_LEVEL);
});
test('and with every weapon, find, talent and improvement', () => {
  for (const cls of Object.keys(P.CLASSES)) {
    const race = COMBOS.find(c => c[0] === cls)[1];
    for (const k of [...CHOICE[cls], ...RARE[cls]]) {
      const m = someone(cls, race, 5, SCORES[1], k);
      m.plus = { w: 2, a: 3 };
      same(m, `${cls} with ${k}`);
    }
    for (const k of Object.keys(GEAR)) {
      const m = someone(cls, race, 5);
      if (!Saga.canWear(m, k)) continue;
      m.finds = [k];
      same(m, `${cls} with ${k} (${placeOf(k)})`);
    }
    for (const t of choicesOf(cls)) {
      const m = someone(cls, race, 8);
      m.talents = [t];
      const st = sheet(m);
      assert.equal(st.maxhp, Saga.maxOf(m), `${cls} who knows ${t}`);
    }
  }
});
test('the saving throws are in the order that the 3D version counts them in', () => {
  assert.deepEqual(Object.keys(SAVES), ['death', 'rod', 'stone', 'breath', 'spell']);
  assert.deepEqual(R.SV, { DEATH: 0, ROD: 1, PETRI: 2, BREATH: 3, SPELL: 4 });
});
test('a round and a step are as long as in the fights of the 3D version', () => {
  const src = fs.readFileSync('src/combat.js', 'utf8').replace(/\s+/g, ' ');
  assert.equal(+src.match(/export const ROUND = ([\d.]+)/)[1], ROUND);
  assert.equal(+src.match(/a\.ch \? ([\d.]+) \* \(this\.px && this\.inFight \? a\.st\.pace : a\.st\.speed\)/)[1], WALK);
  const st = sheet(someone('fighter', 'human'));
  assert.ok(Math.abs(st.speed * WALK * ROUND - st.squares) < 1e-9);
});

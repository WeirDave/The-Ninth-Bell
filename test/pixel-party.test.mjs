// Characters: the dice, the classes and what they need, levels, and the strangers at the inn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rng, KIT } from '../pixel/rules.js';
import { SPR, PAL } from '../pixel/art.js';
import { PEOPLE, PAL_PEOPLE, LOOKS, rowsFor } from '../pixel/art-people.js';
import * as P from '../pixel/party.js';
import { SPELLBOOK } from '../pixel/rules.js';
import { TREE } from '../pixel/talents.js';
import { mayUse } from '../pixel/weapons.js';
import { PAIRS, partsOf, isPair } from '../pixel/classes.js';

const flat = Object.fromEntries(P.ABILITIES.map(k => [k, 11]));
const make = (o = {}) => P.makeMember({ name: 'Rowan', cls: 'fighter', race: 'human', ab: flat, ...o });

test('a score is the best three of its four dice', () => {
  const r = rng(5);
  for (let i = 0; i < 300; i++) {
    const { ab, dice } = P.rollAbilities(r);
    for (const k of P.ABILITIES) {
      assert.equal(dice[k].length, 4); assert.ok(dice[k].every(n => n >= 1 && n <= 6));
      assert.equal(ab[k], [...dice[k]].sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b));
    }
  }
});

test('every race can roll for every class that is open to it, the rare ones too', () => {
  for (const race in P.RACES) for (const cls of P.RACES[race].classes) for (let s = 1; s < 6; s++) {
    const { ab, dice } = P.rollFor(cls, race, rng(s * 77));
    assert.ok(P.qualifies(cls, race, ab), `${race} ${cls}`);
    for (const k of P.ABILITIES) assert.equal(ab[k], dice[k].reduce((a, b) => a + b) - Math.min(...dice[k]));
  }
  assert.ok(P.qualifies('paladin', 'human', P.rollFor('paladin', 'human', () => 0).ab), 'even with dice that only show ones');
  assert.ok(!P.qualifies('paladin', 'elf', { str: 18, dex: 18, con: 18, int: 18, wis: 18, cha: 18 }));
  assert.ok(P.qualifies('thief', 'halfling', { ...flat, dex: 8 }) && !P.qualifies('thief', 'human', { ...flat, dex: 8 }), 'race counts');
});

test('ordinary scores give the numbers that the fights are balanced for', () => {
  const of = cls => P.stats(make({ cls }));
  assert.deepEqual([of('fighter').max, of('fighter').ac, of('fighter').thac0], [44, 2, 16]);
  for (const [cls, hp, ac, thac0] of [['thief', 27, 5, 16], ['cleric', 31, 4, 17], ['mage', 20, 6, 18]]) {
    const s = of(cls); assert.ok(Math.abs(s.max - hp) <= 1, `${cls} ${s.max}`); assert.equal(s.ac, ac); assert.equal(s.thac0, thac0);
  }
  for (const cls in P.CLASSES) { const s = of(cls); assert.ok(s.sv >= 50 && s.sv <= 60 && [5, 6].includes(s.mv)); assert.ok(KIT[cls].length); }
});

test('every good score is worth something', () => {
  const up = (k, cls) => [P.stats(make({ cls })), P.stats(make({ cls, ab: { ...flat, [k]: 18 } }))];
  const better = (k, cls, f, sign = 1) => { const [a, b] = up(k, cls); assert.ok((b[f] - a[f]) * sign > 0, `${k} ${f}`); };
  better('str', 'fighter', 'dmg'); better('str', 'fighter', 'hit'); better('dex', 'thief', 'ac', -1); better('dex', 'thief', 'hit'); better('dex', 'ranger', 'dmg');
  better('con', 'cleric', 'max'); better('int', 'mage', 'pow'); better('wis', 'cleric', 'sv'); better('wis', 'cleric', 'heal');
  const m = P.recruits(rng(3), { party: [make()] })[0];
  assert.ok(P.feeOf(m, make({ ab: { ...flat, cha: 18 } })) < P.feeOf(m, make()));
});

test('experience gives levels, hit points and talent points, up to the last level', () => {
  const m = make({ cls: 'mage' }), max = P.stats(m).max; m.hp = 5;
  assert.equal(P.grant(m, P.XP[1] - 1), 0); assert.equal(m.level, 1);
  assert.equal(P.grant(m, 1), 1); assert.equal(m.points, 2); assert.equal(m.rolls.length, 2);
  const now = P.stats(m).max; assert.ok(now > max); assert.equal(m.hp, 5 + now - max);
  assert.equal(P.grant(m, 1e6, rng(1)), 6); assert.equal(m.level, 8); assert.equal(P.grant(m, 1e6), 0); assert.equal(P.nextXp(m), null);
  const dead = make(); dead.hp = 0; P.grant(dead, 5000); assert.equal(dead.hp, 0);
  assert.deepEqual(JSON.parse(JSON.stringify(m)), m, 'plain data');
  assert.equal(P.stats({ ...make(), talents: ['tough'] }).max, P.stats(make()).max + 12);
});

test('the inn has one of each ordinary class, and enough of the leader\'s own for a party of four', () => {
  for (const cls in P.CLASSES) for (let s = 1; s < 25; s++) {
    const lead = make({ cls }); P.grant(lead, P.XP[s % 8]);
    const n = 6 + s % 3, L = P.recruits(rng(s), { party: [lead], n }), all = [lead, ...L], held = P.XP.filter(x => x <= lead.xp).length;
    assert.equal(L.length, n); if (n === 8) assert.ok(L.some(m => isPair(m.cls) && m.cls !== cls), 'somebody of two classes is always there'); for (const c of P.CORE) assert.ok(L.some(m => m.cls === c));
    assert.ok(L.filter(m => m.cls === cls).length >= (P.CORE.includes(cls) ? 3 : 2));
    for (const f of [m => m.id, m => m.name, m => m.cls + m.look]) assert.equal(new Set(all.map(f)).size, n + 1);
    assert.equal(new Set(L.map(m => m.line)).size, n);
    for (const m of L) {
      assert.ok(m.fee >= 10 && m.fee % 5 === 0 && Number.isInteger(m.fee)); assert.ok(P.RACES[m.race].classes.includes(m.cls));
      assert.ok(m.level <= held && m.level >= Math.max(1, held - (isPair(m.cls) ? 3 : 1)), `${m.cls} ${m.level} of ${held}`); assert.equal(m.points + m.talents.length, m.level); assert.equal(m.hp, P.stats(m).max);
    }
  }
  assert.deepEqual(P.recruits(rng(9), { party: [make()] }), P.recruits(rng(9), { party: [make()] }), 'the same dice give the same people');
});

test('a leaning shows in the scores, the weapon, the spells and the first talent', () => {
  const score = {}, seen = new Set();
  for (const cls in P.CLASSES) for (let s = 1; s < 60; s++) {
    const lead = make({ cls }); P.grant(lead, P.XP[s % 4]);
    for (const m of P.recruits(rng(s), { party: [lead], n: 7 })) {
      const way = P.leaningOf(m); assert.ok(way, 'everybody for hire has one'); seen.add(way); assert.ok(way.wep.includes(m.wep) && mayUse(m.cls, m.wep)); assert.ok(TREE[m.cls][0].includes(way.tal));
      assert.deepEqual(m.talents, m.level > 1 ? [way.tal] : []); assert.ok(P.lacks(m.cls, m.race, m.ab) !== null); for (const [k, v] of Object.entries(P.CLASSES[m.cls].min)) assert.ok(m.ab[k] >= v, `${m.cls} ${k}`);
      if (partsOf(m.cls).includes('mage')) { assert.equal(m.spells.length, P.slots(m)); assert.ok(m.spells.every(k => SPELLBOOK.includes(k))); }
      const q = score[m.cls + '.' + m.lean] ||= { n: 0 }; q.n++; for (const k of P.ABILITIES) q[k] = (q[k] || 0) + m.ab[k];
    }
  }
  assert.equal(seen.size, Object.values(P.LEANINGS).flatMap(Object.values).length, 'every leaning turns up'); const mean = (id, k) => score[id][k] / score[id].n;
  assert.ok(mean('cleric.healer', 'wis') > mean('cleric.warrior', 'wis') + 2); assert.ok(mean('cleric.warrior', 'str') > mean('cleric.healer', 'str') + 2);
  assert.ok(mean('fighter.quick', 'dex') > mean('fighter.heavy', 'dex') + 2); assert.ok(mean('fighter.heavy', 'str') > mean('fighter.guard', 'str')); assert.ok(mean('ranger.archer', 'dex') > mean('ranger.blades', 'dex'));
  // Three of one class at the inn are there to be chosen between.
  for (let s = 1; s < 30; s++) for (const cls of P.CORE) { const L = P.recruits(rng(s), { party: [make({ cls })], n: 7 }).filter(m => m.cls === cls); assert.ok(new Set(L.map(m => m.lean)).size >= Math.min(L.length, Object.keys(P.LEANINGS[cls]).length)); }
});

test('a whole character for somebody who does not want to choose is always a proper one', () => {
  for (let s = 0; s < 300; s++) {
    const q = P.anybody(rng(s)), m = P.makeMember(q); assert.ok(P.qualifies(q.cls, q.race, q.ab)); assert.ok(LOOKS[m.cls][m.look]); assert.equal(m.hp, P.stats(m).max);
    assert.ok(P.CLASSES[q.cls].prime.some(k => m.ab[k] >= 14));
  }
  for (const race in P.NAMES) for (const n of P.NAMES[race]) assert.ok(n.length <= 8 && /^[A-Z][a-z]+$/.test(n), n);
});

test('every look can be drawn, for every people, and no two of a class are alike', () => {
  const pal = { ...PAL, ...PAL_PEOPLE };
  for (const [k, s] of Object.entries(PEOPLE)) { const R = s.split('\n').slice(1); assert.ok(R.length <= 24 && R.every(q => q.length === R[0].length && q.length <= 18), k); }
  for (const cls in P.CLASSES) {
    assert.ok(LOOKS[cls].length >= 4 && new Set(LOOKS[cls].map(l => l.spr)).size >= 2);
    assert.equal(new Set(LOOKS[cls].map(l => l.spr + JSON.stringify(l.pal))).size, LOOKS[cls].length);
    LOOKS[cls].forEach((l, i) => {
      assert.ok(PEOPLE[l.spr] || SPR[l.spr], l.spr);
      for (const c of Object.values(l.pal)) assert.match(c, /^[0-9a-f]{6}$/);
      // An elf is known by the ears, so they must stand out from whatever they are drawn over.
      const P = { ...pal, ...l.pal }, rgb = c => [0, 2, 4].map(n => parseInt(P[c].slice(n, n + 2), 16)), E = rowsFor(cls, i, 'elf'), e = E.findIndex(q => q.includes('x')), at = E[e].indexOf('x') - 1;
      const seen = [[2, 1], [3, 1], [4, 2]].filter(([a, b]) => { const under = rowsFor(cls, i)[e - b]?.[at - a]; return at - a >= 0 && (!under || under === '.' || Math.hypot(...rgb('s').map((v, n) => v - rgb(under)[n])) > 45); });
      assert.ok(seen.length > 1, `${l.name}: the ears of an elf cannot be seen`);
      const tall = rowsFor(cls, i).length;
      for (const race in P.RACES) {
        const R = rowsFor(cls, i, race); for (const c of R.join('')) assert.ok(c === '.' || pal[c], `${l.spr} ${c}`);
        const less = tall - R.length; if (race === 'gnome') assert.ok(less > 1 && less <= 5); else assert.equal(less, { elf: -3, halfelf: -1, dwarf: 4, halfling: 6 }[race] || 0);
        assert.ok(R.every(q => q.length <= (race === 'dwarf' ? 20 : 18)), `${l.name}: ${race} is too wide`);
        for (const other in P.RACES) if (other !== race) assert.notDeepEqual(R, rowsFor(cls, i, other), `${l.name}: ${race} looks the same as ${other}`);
      }
    });
  }
});

test('each people has its own pairs of classes, and humans have none', () => {
  const of = k => P.RACES[k].classes.filter(isPair); assert.deepEqual(of('human'), []); assert.deepEqual(of('halfling'), ['fighter+thief']); assert.deepEqual([...of('dwarf')].sort(), ['fighter+cleric', 'fighter+thief']);
  for (const c of PAIRS) { assert.ok(Object.keys(P.RACES).some(k => of(k).includes(c)), `nobody can be ${c}`); assert.ok(P.CLASSES[c] && TREE[c] && KIT[c] && LOOKS[c] && P.LEANINGS[c]); }
  for (const k in P.RACES) for (const c of of(k)) for (const h of partsOf(c)) assert.ok(P.RACES[k].classes.includes(h) || h === 'ranger', `${k} ${c}`);
});

test('two classes need the scores of both, share the experience, and are worth the mean of the two', () => {
  for (const c of PAIRS) {
    const [a, b] = partsOf(c).map(h => P.CLASSES[h]), C = P.CLASSES[c];
    for (const h of [a, b]) for (const k in h.min) assert.ok(C.min[k] >= h.min[k], `${c} ${k}`);
    assert.equal(C.hp, Math.floor((a.hp + b.hp) / 2)); assert.equal(C.hd, (a.hd + b.hd) / 2); assert.equal(C.thac0, Math.min(a.thac0, b.thac0)); assert.equal(C.sv, Math.max(a.sv, b.sv)); assert.equal(C.ac, Math.max(a.ac, b.ac), 'the lighter armour');
    const race = Object.keys(P.RACES).find(k => P.RACES[k].classes.includes(c)), m = make({ cls: c, race }), one = make({ cls: partsOf(c)[0] });
    assert.equal(P.nextXp(m), P.XP[1] * 1.5); P.grant(m, P.XP[1]); P.grant(one, P.XP[1]); assert.equal(m.level, 1); assert.equal(one.level, 2); P.grant(m, P.XP[1] / 2); assert.equal(m.level, 2);
    P.grant(m, 1e6); assert.equal(m.level, 8); assert.equal(P.nextXp(m), null); assert.ok(m.rolls.every(Number.isInteger)); assert.ok(Number.isInteger(P.stats(m).max));
  }
});

test('half a mage takes two spells, and one more with a good memory', () => {
  const m = make({ cls: 'cleric+mage', race: 'gnome' }); assert.equal(P.slots(m), 2); assert.equal(m.spells.length, 2); m.talents.push('memory'); assert.equal(P.slots(m), 3);
  assert.equal(P.slots(make({ cls: 'fighter+cleric', race: 'dwarf' })), 0); assert.equal(P.slots(make({ cls: 'mage' })), 4);
});

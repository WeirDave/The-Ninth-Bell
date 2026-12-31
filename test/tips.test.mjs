// Every spell, skill, effect and number has a tooltip, and every tooltip is made of complete sentences.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './sim/load.mjs';
const M = await load(),
  { D, T, R } = M,
  ok = (s, k) => assert.match(s, /^[A-Z].*[.]$/, k);
test('every spell and skill says what it does, when it helps and how to use it', () => {
  for (const k in D.SPELLS) {
    const s = T.SPELL[k];
    assert.ok(s, k);
    s.forEach(x => ok(x, k));
    ok(T.how(D.SPELLS[k].target, 3), k);
    for (let lv = 1; lv < 13; lv++) {
      const n = T.now(k, lv, { tal: ['mercy', 'pyre'] });
      assert.ok(n === null || !/undefined|NaN/.test(n), k + lv);
    }
  }
  for (const k in M.SKILLS) {
    const s = T.SKILL[k];
    assert.ok(s, k);
    ok(s[0], k);
    ok(s[1], k);
    ok(T.how(s[2], 0), k);
  }
});
test('every status and number on the character sheet is explained', () => {
  for (const L of [T.EFFECT, T.PLIGHT]) for (const k in L) ok(L[k][1], k);
  for (const k of [...Object.values(R.ABIL_NAME), ...R.SAVE_NAME, 'Armour class', 'Hit number', 'Hit points', 'Spells by level'])
    ok(T.STAT[k], k);
  for (const px of [false, true]) for (const k in T.STAT) ok(T.statOf(k, px), k);
});
test('dice are explained once each', () => {
  assert.equal(T.dice('It does 2d4+2 damage, and 2d4+2 again.'), 'It does 2d4+2 (4 to 10) damage, and 2d4+2 again.');
  assert.equal(T.dice('1d4'), '1d4 (1 to 4)');
});
test('unfamiliar words are explained only where they are used', () => {
  assert.match(T.words('A successful save halves it.'), /Saving throw/);
  assert.equal(T.words('It never misses.'), '');
});

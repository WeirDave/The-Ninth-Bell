// The suggested party at the inn: who is hired, what it costs, and what comes back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rng } from '../pixel/rules.js';
import { makeMember, rollFor, CLASSES, RACES } from '../pixel/party.js';
import { isA, PAIRS } from '../pixel/classes.js';
import { newGame } from '../pixel/saga.js';
import * as M from '../pixel/market.js';

function game(cls, seed) {
  const race = Object.keys(RACES).find(k => RACES[k].classes.includes(cls)),
    S = newGame(seed, makeMember({ name: 'Corvin', cls, race, ab: rollFor(cls, race, rng(seed)).ab }));
  S.stage = 'town';
  // What Odile promised in her letter.
  S.gold = 160;
  M.settle(S);
  return S;
}
const JOBS = [['fighter', 'paladin', 'ranger'], ['cleric'], ['mage'], ['thief']];
const complete = S => JOBS.every(L => S.party.some(m => isA(m, ...L)));

test('whatever the first character is, one click makes a balanced party that a new game can pay for', () => {
  let helped = 0;
  for (const cls of [...new Set([...Object.keys(CLASSES), ...PAIRS])])
    for (let s = 1; s < 40; s++) {
      const S = game(cls, s * 31),
        hero = S.party[0].id,
        n = S.recruits.length,
        Q = M.balanced(S);
      assert.deepEqual(Q.lacks, [], cls);
      if (Q.helps) helped++;
      assert.ok(M.hireBalanced(S));
      assert.ok(complete(S), cls);
      assert.ok(S.party.length <= M.MOST && S.gold >= 0);
      assert.equal(S.gold, Math.max(0, 160 - Q.cost));
      assert.equal(S.recruits.length + S.party.length, n + 1);
      assert.ok(S.party.some(m => m.id === hero));
      assert.ok(isA(S.party[0], ...JOBS[0]), 'somebody who can take it stands in front');
      assert.equal(M.hireBalanced(S), false, 'nothing is left to hire');
    }
  assert.ok(helped > 0, 'Joss had to pay a part of it at times');
});

test('hiring and letting go again earns no gold', () => {
  for (let s = 1; s < 60; s++) {
    const S = game('cleric', s * 17);
    M.hireBalanced(S);
    for (const m of S.party.filter(q => q.id !== 'm1')) assert.ok(M.dismiss(S, m.id));
    assert.equal(S.gold, 160);
  }
});

test('whoever is in the party already is kept, and their work counts', () => {
  const S = game('fighter', 5),
    cleric = S.recruits.find(m => m.cls === 'cleric');
  assert.ok(M.hire(S, cleric.id));
  const Q = M.balanced(S);
  assert.deepEqual(
    Q.hire.map(q => q.job),
    ['cast', 'sneak'],
  );
});

test('after the first trip nobody pays the rest, and only what the gold reaches for is hired', () => {
  const S = game('fighter', 5);
  S.deepest = 1;
  S.gold = 60;
  const Q = M.balanced(S);
  assert.equal(Q.helps, 0);
  assert.ok(Q.cost <= 60 && Q.lacks.length);
});

test('gold that was spent on something else is not paid by Joss', () => {
  const S = game('fighter', 5);
  S.gold = 0;
  const Q = M.balanced(S);
  assert.ok(Q.cost <= 40 && Q.lacks.length);
  for (let s = 1; s < 60; s++) {
    const T = game('mage', s * 13);
    T.gold = 90;
    M.hireBalanced(T);
    for (const m of T.party.filter(q => q.id !== 'm1')) M.dismiss(T, m.id);
    assert.equal(T.gold, 90);
  }
});
test('the suggested party takes whoever suits the work best, and somebody cheaper only if the gold does not reach', () => {
  let cheaper = 0;
  for (let s = 1; s < 80; s++) {
    const S = game('fighter', s * 13),
      four = S.recruits.slice(0, 4).map(m => m.id);
    S.gold = 1000;
    for (const { m } of M.balanced(S).hire) assert.ok(four.includes(m.id), `${m.cls} is not the one whom it suits best`);
    S.gold = 110;
    const Q = M.balanced(S);
    if (!Q.lacks.length && Q.hire.some(({ m }) => !four.includes(m.id))) cheaper++;
  }
  assert.ok(cheaper > 0);
});

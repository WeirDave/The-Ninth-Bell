// Where the numbers of a new game come from.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chance, newSeed } from '../pixel/chance.js';
import { rng } from '../pixel/rules.js';
import { seeded } from './seeded.mjs';

const real = crypto.getRandomValues,
  plain = Math.random;
test.afterEach(() => {
  crypto.getRandomValues = real;
  Math.random = plain;
});

test('chance stays below 1 and a seed is a whole number below 1e9, also at both ends', () => {
  for (const [v, seed] of [
    [0, 0],
    [2 ** 32 - 1, 999999999],
  ]) {
    crypto.getRandomValues = a => a.fill(v);
    assert.ok(chance() >= 0 && chance() < 1);
    assert.equal(newSeed(), seed);
  }
});
test('nothing of it comes from Math.random', () => {
  Math.random = () => assert.fail('Math.random was asked');
  const L = Array.from({ length: 50 }, newSeed);
  assert.ok(new Set(L).size > 45);
});
test('a test that is seeded gets the same numbers again', () => {
  const six = () => {
    seeded(rng(7));
    return Array.from({ length: 6 }, chance);
  };
  assert.deepEqual(six(), six());
});

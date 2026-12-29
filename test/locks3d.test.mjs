// The rules of the locks in the 3D version, where every try shows for each number whether it is right.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeLock, tryLock, feltIn, nextGuess, TOP, TRIES } from '../src/locks.js';
import { SEED, rnd } from './sim/games.mjs';

test('a lock opens when every number is known, and every try shows for each number whether it is right', () => {
  const r = rnd(SEED),
    L = { ...makeLock(r, 'ossuary', 3), code: [1, 2, 3, 4] };
  assert.equal(tryLock(L, [1, 2], 0, r), null);
  assert.equal(tryLock(L, [1, 2, 3, 9], 0, r), null);
  assert.equal(L.left, TRIES, 'a try that cannot be made costs nothing');
  assert.equal(tryLock(L, [1, 1, 1, 1], 0, r), 'go on');
  assert.equal(L.left, TRIES - 1);
  assert.deepEqual(feltIn(L), [
    { right: 1, wrong: [] },
    { right: 0, wrong: [1] },
    { right: 0, wrong: [1] },
    { right: 0, wrong: [1] },
  ]);
  assert.equal(tryLock(L, [1, 5, 3, 4], 100, r), 'go on');
  assert.equal(L.left, TRIES - 1, 'a light hand costs the lock nothing');
  assert.equal(L.log[1].light, 1);
  assert.deepEqual(nextGuess(L), [1, 6, 3, 4], 'what is right stays, and the rest moves on');
  assert.equal(tryLock(L, [6, 2, 6, 6], 0, r), 'open', 'every number is known now, even if they were not all set at once');
  const E = { ...makeLock(r, 'undercroft', 1), code: [6, 1, 1], left: 40 };
  for (let n = 1; n < TOP - 1; n++) assert.equal(tryLock(E, [n, 1, 1], 0, r), 'go on');
  assert.equal(tryLock(E, [TOP - 1, 1, 1], 0, r), 'open', 'the only number left is the right one');
  const J = makeLock(r, 'undercroft', 1);
  J.code = [6, 6, 6];
  for (let i = 1; i < TRIES; i++) assert.equal(tryLock(J, [1, 1, 1], 0, r), 'go on');
  assert.equal(tryLock(J, [1, 1, 1], 0, r), 'jam');
  assert.equal(tryLock(J, [6, 6, 6], 0, r), null, 'a jammed lock stays shut');
});

test('a lock from an older game, with numbers that were not felt, shows all of them now', () => {
  const L = { code: [3, 4, 5], left: 6, trap: 0, log: [{ guess: [3, 1, 2], felt: [null, null, false] }] };
  assert.deepEqual(
    feltIn(L).map(q => q.right),
    [3, 0, 0],
  );
  assert.deepEqual(nextGuess(L), [3, 2, 3]);
});

test('the numbers that the thief takes next have never been tried, whatever has been felt', () => {
  for (let i = 0; i < 400; i++) {
    const r = rnd(SEED * 1000 + i),
      L = makeLock(r, ['undercroft', 'ossuary', 'foundry'][i % 3], 1);
    L.left = 40;
    let how = 'go on';
    while (how === 'go on') {
      const g = nextGuess(L);
      assert.ok(!L.log.some(q => String(q.guess) === String(g)), JSON.stringify(L));
      how = tryLock(L, g, i % 40, r);
    }
  }
});

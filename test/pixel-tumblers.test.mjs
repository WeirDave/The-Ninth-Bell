// The sound of a lock that is solved: one note for each dial, a chord with the bolt, and a lid that waits for it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TOP, loudness } from '../pixel/cunning.js';
import { RUN, boltAt, catches, noteOf, solvedWave } from '../pixel/tumblers.js';
import { lockKey, tuneFor } from '../pixel/music.js';
import { SFX } from '../pixel/sound.js';
import { TUMBLERS } from '../pixel/locks.js';

const SR = 44100;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** How much of one pitch there is in `long` seconds from `at`. */
const much = (w, f, at, long = 0.12) => {
  let a = 0,
    b = 0;
  const from = Math.round(at * SR),
    n = Math.round(long * SR);
  for (let i = 0; i < n; i++) {
    const v = w[from + i] * Math.sin((Math.PI * i) / n) ** 2;
    a += v * Math.cos((2 * Math.PI * f * i) / SR);
    b += v * Math.sin((2 * Math.PI * f * i) / SR);
  }
  return Math.hypot(a, b) / n;
};

test('a solved lock is as loud as it should be with any number of dials, never crackles, and ends in silence', () => {
  for (const sr of [44100, 48000])
    for (const n of Object.values(TUMBLERS)) {
      const w = solvedWave(sr, n, 0, rnd);
      assert.ok(w.every(x => Number.isFinite(x) && Math.abs(x) <= TOP + 1e-6));
      assert.ok(Math.abs(loudness(w, sr) / 0.075 - 1) < 0.25, `${n} ${loudness(w, sr)}`);
      assert.ok(Math.abs(w[0]) < 0.02 && Math.abs(w.at(-1)) < 0.001);
    }
});

test('every dial has a note of its own, each higher than the last, and the bolt comes after them', () => {
  for (const [area, n] of Object.entries(TUMBLERS)) {
    const up = { undercroft: 0, ossuary: -2, foundry: -4 }[area],
      w = solvedWave(SR, n, up, rnd),
      at = catches(n);
    assert.equal(at.length, n);
    for (const [i, t] of at.entries()) {
      const f = noteOf(up + 12 + RUN[i]);
      assert.ok(!i || (t > at[i - 1] && RUN[i] > RUN[i - 1]));
      assert.ok(much(w, f, t) > 4 * much(w, f * 2 ** (1 / 12), t), `${area} ${i}`);
      if (i) assert.ok(much(w, f, t) > 2 * much(w, f, t - 0.13), `${area} ${i} before its time`);
    }
    assert.ok(boltAt(n) > at.at(-1) + 0.1);
  }
});

test('the sound of the open lock is in the key of the music on every level', () => {
  for (let depth = 1; depth <= 6; depth++) assert.deepEqual(tuneFor({ S: { stage: 'lock', depth } }), ['lock', lockKey(depth)]);
});

test('without sound nothing is waited for', () => {
  assert.equal(SFX.unlock(4, 0), 0);
  SFX.readyLock(4, 0);
});

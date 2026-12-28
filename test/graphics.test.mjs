import test from 'node:test';
import assert from 'node:assert/strict';
import { renderScale as r } from '../src/util.js';
const screens = [
  [1920, 1080, 1],
  [2560, 1440, 1],
  [3840, 2160, 1],
  [2560, 1440, 1.5],
  [3440, 1440, 1],
  [5120, 2880, 1],
  [1366, 768, 1],
];
test('High always matches the screen', () => {
  for (const [w, h, d] of screens) assert.equal(r('high', d, w, h), d);
});
test('Ultra is never below High, and stays within its pixel limit unless the screen itself is larger', () => {
  for (const [w, h, d] of screens) {
    const u = r('ultra', d, w, h);
    assert.ok(u >= d);
    assert.ok(w * h * u * u <= Math.max(12e6, w * h * d * d) + 1);
  }
});
test('Ultra is finer than High on common screens', () => {
  for (const s of screens.filter(([w, h, d]) => w * h * d * d < 12e6)) assert.ok(r('ultra', s[2], s[0], s[1]) > s[2]);
});
test('the random numbers for surface detail are spread evenly, and join up from one square to the next and at the edges', async () => {
  const { noiseCorners } = await import('../src/gfx.js'),
    N = 256,
    d = noiseCorners(N).image.data,
    at = (x, y, k) => d[((y % N) * N + (x % N)) * 4 + k];
  const tenths = Array(10).fill(0);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      tenths[Math.floor(at(x, y, 0) / 25.6)]++;
      if (at(x, y, 1) !== at(x + 1, y, 0) || at(x, y, 2) !== at(x, y + 1, 0) || at(x, y, 3) !== at(x + 1, y + 1, 0))
        assert.fail(`${x}, ${y} does not join up`);
    }
  for (const n of tenths) assert.ok(Math.abs(n / N / N - 0.1) < 0.01, String(tenths));
});
test('Low and Medium draw fewer points than the screen has, and a very large screen does not make them slow', () => {
  for (const [w, h, d] of screens) {
    const [l, m, x] = ['low', 'medium', 'high'].map(q => r(q, d, w, h));
    assert.ok(l < m && m < x);
    assert.ok(w * h * l * l <= 1.5e6 + 1);
    assert.ok(w * h * m * m <= 3.5e6 + 1);
  }
});
test('each setting costs no more than the next, a saved one stays, and an unknown one is Ultra', async () => {
  const { QUALITY, quality } = await import('../src/graphics.js'),
    L = Object.values(QUALITY);
  assert.deepEqual(Object.keys(QUALITY), ['low', 'medium', 'high', 'ultra']);
  for (let i = 1; i < L.length; i++) for (const k of ['map', 'moon', 'edges', 'lamps', 'glow']) assert.ok(+L[i][k] >= +L[i - 1][k], k);
  for (const q in QUALITY) assert.equal(quality(q), q);
  for (const q of [undefined, 'toString', '', 3]) assert.equal(quality(q), 'ultra');
});
test('the first choice depends on the time that a picture takes, and one hiccup does not count', async () => {
  const { suits, timing } = await import('../src/graphics.js');
  assert.deepEqual([0.5, 3, 6, 40].map(suits), ['ultra', 'high', 'medium', 'low']);
  let t = 0,
    n = 0;
  const ms = timing(
    () => {
      t += ++n === 5 ? 300 : 4;
    },
    () => t,
  );
  assert.equal(ms, 4);
  t = n = 0;
  assert.equal(
    timing(
      () => {
        t += ++n < 25 ? 21 : 2.5;
      },
      () => t,
    ),
    2.5,
    'a card that has to wake up first',
  );
  t = 0;
  assert.ok(
    timing(
      () => {
        t += 900;
      },
      () => t,
    ) > 100,
  );
  assert.ok(t <= 2700, 'a slow computer is not kept waiting');
});
test('the limit gives as many pictures a second as it says, on a slow and on a fast screen', async () => {
  const { Pace } = await import('../src/graphics.js');
  for (const hz of [60, 75, 120, 144, 240])
    for (const fps of [30, 60]) {
      const p = new Pace();
      let n = 0;
      for (let i = 0; i < hz * 10; i++) if (p.due(5000 + (i * 1000) / hz + (i % 3) * 0.2, fps)) n++;
      assert.ok(Math.abs(n / 10 - fps) < 1.5, `${fps} at ${hz}: ${n / 10}`);
    }
  const p = new Pace();
  for (let i = 0; i < 100; i++) assert.ok(p.due(i * 4, 0));
});

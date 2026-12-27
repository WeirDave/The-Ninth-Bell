import test from 'node:test'; import assert from 'node:assert/strict'; import { renderScale as r } from '../src/util.js';
const screens = [[1920, 1080, 1], [2560, 1440, 1], [3840, 2160, 1], [2560, 1440, 1.5], [3440, 1440, 1], [5120, 2880, 1], [1366, 768, 1]];
test('High always matches the screen', () => { for (const [w, h, d] of screens) assert.equal(r('high', d, w, h), d); });
test('Ultra is never below High, and stays within its pixel limit unless the screen itself is larger', () => { for (const [w, h, d] of screens) { const u = r('ultra', d, w, h); assert.ok(u >= d); assert.ok(w * h * u * u <= Math.max(12e6, w * h * d * d) + 1); } });
test('Ultra is finer than High on common screens', () => { for (const s of screens.filter(([w, h, d]) => w * h * d * d < 12e6)) assert.ok(r('ultra', s[2], s[0], s[1]) > s[2]); });
test('the random numbers for surface detail are spread evenly, and join up from one square to the next and at the edges', async () => {
  const { noiseCorners } = await import('../src/gfx.js'), N = 256, d = noiseCorners(N).image.data, at = (x, y, k) => d[((y % N) * N + x % N) * 4 + k]; const tenths = Array(10).fill(0);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    tenths[Math.floor(at(x, y, 0) / 25.6)]++; if (at(x, y, 1) !== at(x + 1, y, 0) || at(x, y, 2) !== at(x, y + 1, 0) || at(x, y, 3) !== at(x + 1, y + 1, 0)) assert.fail(`${x}, ${y} does not join up`);
  }
  for (const n of tenths) assert.ok(Math.abs(n / N / N - .1) < .01, String(tenths));
});

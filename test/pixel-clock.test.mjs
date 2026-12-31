// The pixel game in the tests has a clock of its own, so that a slow computer sees the same pictures as a fast one.
import test from 'node:test';
import assert from 'node:assert/strict';
// As if the computer had taken a minute to get here.
const real = performance.now.bind(performance);
performance.now = () => real() + 60000;
const { begin, frame } = await import('./pixel-screen.mjs');
await begin();
const { ui } = await import('../pixel/draw.js');

test('a game that took long to load begins with its first frame', async () => {
  assert.equal(ui.now, 100, 'two frames of 50 ms');
  await frame(3);
  assert.equal(ui.now, 250);
});

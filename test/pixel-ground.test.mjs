// Every square of a fight must be seen and clicked, whatever stands higher in front of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { survey, spot, diamond } from '../pixel/ground.js';
import { makeLevel } from '../pixel/dungeon.js';
import { GW, GH } from '../pixel/rules.js';
import { Fight } from './pixel-four.mjs';

const W = 480,
  H = 270,
  base = +(process.env.SEED || 1) * 1000;
const flat = () => Array.from({ length: GH }, () => Array(GW).fill(0));
/** How many dots of a square can be seen. */
const seen = (V, h, x, y) => {
  const [a, m] = spot(x, y, h[y][x]);
  return diamond.filter(([i, j]) => V.shows(x, y, a + i, m - 8 + j)).length;
};

test('a low square with platforms all round its front can still be seen and clicked', () => {
  const h = flat();
  h[5][6] = h[6][5] = h[6][6] = 16;
  const V = survey(h, W, H),
    n = seen(V, h, 5, 5);
  assert.ok(n > diamond.length / 3, `${n} of ${diamond.length} dots`);
  assert.deepEqual(V.at(...spot(5, 5)), [5, 5]);
});

test('in every room, a click on the middle of a square finds that square', () => {
  const rooms = [];
  for (let i = 0; i < 60; i++) rooms.push(new Fight({ seed: base + i }).h);
  for (let g = 0; g < 12; g++)
    for (let d = 1; d <= 6; d++) for (const R of makeLevel(base + g * 7, d).rooms) if (R.floor) rooms.push(R.floor.h);
  assert.ok(rooms.length > 200);
  for (const h of rooms) {
    const V = survey(h, W, H);
    for (let y = 0; y < GH; y++)
      for (let x = 0; x < GW; x++) {
        assert.deepEqual(V.at(...spot(x, y, h[y][x])), [x, y], JSON.stringify(h));
        assert.ok(seen(V, h, x, y) > diamond.length / 3);
      }
  }
});

test('the colour over a low square stops at the ledge in front of it', () => {
  const h = flat();
  h[6][6] = 16;
  const V = survey(h, W, H),
    [a, m] = spot(5, 5);
  assert.ok(V.shows(5, 5, a, m));
  assert.ok(!V.shows(5, 5, a, m + 6));
  assert.deepEqual(V.at(a, m + 6), [6, 6]);
  assert.equal(V.at(2, 2), null, 'outside of the room');
});

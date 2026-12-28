// The corner at the upper right belongs to the speaker: it lies there on every screen, and nothing else does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, tour } from './pixel-screen.mjs';
await begin();
const { ui } = await import('../pixel/draw.js'),
  { SPEAKER } = await import('../pixel/screens.js'),
  [X, Y] = SPEAKER,
  over = q => q.x < X + 14 && q.x + q.w > X && q.y < Y + 14 && q.y + (q.h || 7) > Y;

test('the speaker is at the same place on every screen, and no word and no button lies under it', async () => {
  const wrong = [];
  let seen = 0;
  await tour(async at => {
    seen++;
    const own = ui.hot.filter(b => b.w === 14 && b.h === 14 && b.x === X && b.y === Y);
    if (own.length !== 1) wrong.push(`${at}: ${own.length} speakers`);
    // What closes a whole page may reach under it.
    for (const b of ui.hot) if (!own.includes(b) && b.w < 200 && over(b)) wrong.push(`${at}: a button at ${b.x},${b.y}`);
    for (const q of ui.words) if (q.s.trim() && over(q)) wrong.push(`${at}: "${q.s}"`);
  });
  assert.ok(seen > 50);
  assert.deepEqual(wrong, []);
});

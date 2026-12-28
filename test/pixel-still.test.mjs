// Nothing moves under the menu, so the halls behind it are painted once and not for every frame.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, frame, key, playOn, see } from './pixel-screen.mjs';
const B = await begin(),
  Saga = await import('../pixel/saga.js'),
  { game } = await import('./sim/games.mjs');
/** The milliseconds of a middling frame. */
async function cost(n = 60) {
  const T = [];
  for (let i = 0; i < n; i++) {
    const from = performance.now();
    await frame(1, 16);
    T.push(performance.now() - from);
  }
  return T.sort((a, b) => a - b)[n >> 1];
}

test('under 1 ms a frame while the game is paused in the halls', async t => {
  const S = game(1, ['fighter', 'thief', 'cleric', 'mage'], 100);
  Saga.descend(S, 1);
  S.talk = null;
  S.stage = 'walk';
  await playOn(S);
  await frame(5);
  const walks = await cost(30);
  B.game.menu();
  await frame(3);
  const still = await cost();
  t.diagnostic(`${still.toFixed(2)} ms paused, ${walks.toFixed(2)} ms walking`);
  assert.ok(still < 1);
  assert.ok(still < walks / 3);
  assert.ok(see('The game is paused'));
  await key('Escape');
  await frame(2);
  assert.ok(!see('The game is paused'));
  assert.ok((await cost(20)) > still * 2, 'and the halls go on');
});

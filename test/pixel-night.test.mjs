// The dark of a night at the inn or in a camp, in the whole game on a false screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, button, click, frame, key, playOn, push, see, tap } from './pixel-screen.mjs';
const B = await begin(),
  Saga = await import('../pixel/saga.js'),
  { NIGHT, darkAt } = await import('../pixel/night.js'),
  { motion } = await import('../pixel/motion.js'),
  { game } = await import('./sim/games.mjs');
const NIGHTS = 'The night passes';
/** A party beside the fire that it can make. */
async function camp(who = ['fighter', 'thief']) {
  const S = game(1, who, 100);
  Saga.descend(S, 1);
  S.talk = null;
  S.camps = 2;
  S.stage = 'camp';
  await playOn(S);
  await frame(3);
  assert.ok(see('Set up camp here?'));
  return B.S;
}

test('it gets dark, stays dark for a moment, and gets light again, all in under two seconds', () => {
  const all = NIGHT.dusk + NIGHT.dark + NIGHT.dawn;
  assert.ok(all < 2000);
  assert.deepEqual(
    [-1, 0, NIGHT.dusk, NIGHT.dusk + NIGHT.dark, all].map(t => darkAt(t)),
    [0, 0, 1, 1, 0],
  );
  for (let t = 0; t <= all; t += 10) assert.ok(darkAt(t) >= 0 && darkAt(t) <= 1);
});

test('the night has passed at once, and the next page is hidden until the morning', async () => {
  motion.on = true;
  const S = await camp();
  await push('Set up camp');
  assert.equal(S.camps, 1);
  assert.equal(S.stage, 'walk', 'nothing waits for the picture');
  assert.ok(!button(b => b.fn && b.y > 30), 'nothing hidden can be clicked');
  await frame(12);
  assert.ok(see(NIGHTS));
  await frame(40);
  assert.ok(!see(NIGHTS));
  assert.ok(button(b => b.fn && b.y > 30));
});

test('a click, a finger or a key in the dark brings the morning, and does nothing else', async () => {
  for (const wake of [() => click(240, 135), () => tap(240, 135), () => key('r'), () => key('Escape')]) {
    motion.on = true;
    const S = await camp(['mage', 'cleric']);
    await push('Set up camp');
    await frame(12);
    assert.ok(see(NIGHTS));
    const was = JSON.stringify(S);
    await wake();
    assert.ok(!see(NIGHTS));
    assert.equal(S.stage, 'spells');
    assert.equal(JSON.stringify(S), was);
    await frame(20);
  }
});

test('with "Shaking and flashing" off, the picture just changes', async () => {
  await camp();
  motion.on = false;
  await push('Set up camp');
  for (let i = 0; i < 30; i++) {
    assert.ok(!see(NIGHTS));
    await frame();
  }
  motion.on = true;
});

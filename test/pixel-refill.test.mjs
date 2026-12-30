// On a phone, the full screen ends when another app comes to the front. The first touch after that brings it back.
import test from 'node:test';
import assert from 'node:assert/strict';
const { begin, frame, playOn, system, tabbed, tap } = await import('./pixel-screen.mjs');
system.touch = true;
let asked = 0;
Object.assign(document, {
  fullscreenEnabled: true,
  fullscreenElement: null,
  documentElement: {
    dataset: {},
    requestFullscreen() {
      asked++;
      document.fullscreenElement = this;
      return Promise.resolve();
    },
  },
  exitFullscreen() {
    document.fullscreenElement = null;
    return Promise.resolve();
  },
});
const { game } = await import('./sim/games.mjs'),
  Saga = await import('../pixel/saga.js'),
  { opt } = await import('../pixel/screens.js');
await begin();
await playOn(game(1, ['fighter', 'thief', 'cleric', 'mage'], 50));
/** Another app comes to the front, and then the game again. */
const away = () => {
  document.fullscreenElement = null;
  tabbed(true);
  tabbed(false);
  asked = 0;
};

test('the first touch after another app fills the screen again, and only that one', async () => {
  away();
  assert.equal(asked, 0, 'a page may only ask when it is touched');
  await tap(240, 12);
  assert.equal(asked, 1);
  document.fullscreenElement = null;
  await tap(240, 12);
  assert.equal(asked, 1, 'whoever ends it by hand is left alone');
});
test('it also works for a finger that walks in the halls', async () => {
  const S = globalThis.bell.S;
  Saga.descend(S, 1);
  Object.assign(S, { talk: null, says: '', stage: 'walk' });
  globalThis.bell.game.halls();
  await frame(3);
  away();
  await tap(240, 100);
  assert.equal(asked, 1);
});
test('nothing happens where the setting is off', async () => {
  opt.full = false;
  away();
  await tap(240, 100);
  assert.equal(asked, 0);
  opt.full = true;
});

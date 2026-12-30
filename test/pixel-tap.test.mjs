// A finger in a fight, where somebody of the party stands in front of an enemy.
import test from 'node:test';
import assert from 'node:assert/strict';
const { begin, click, key, playOn, rest, system, tap } = await import('./pixel-screen.mjs');
system.touch = true;
const { game } = await import('./sim/games.mjs'),
  Saga = await import('../pixel/saga.js');
await begin();
await playOn(game(1, ['fighter', 'thief', 'cleric', 'mage'], 50));
const B = globalThis.bell;
Saga.descend(B.S, 1);
Saga.meetRoom(B.S, B.S.levels[1].rooms.find(r => r.kind === 'crypt' && r.pack.length).id, 0);
Object.assign(B.S, { talk: null, says: '', stage: 'prep' });
B.game.fight();
await rest();
const F = B.F,
  [front, thief] = F.heroes,
  foe = F.foes[0];
/** Puts the enemy right behind the fighter, and returns a point that is on both. */
async function lineUp() {
  const free = (x, y) =>
    F.h[y]?.[x] === 0 && !F.props[[x, y]] && !F.up.concat(F.foes).some(u => u !== front && u !== foe && u.x === x && u.y === y);
  for (let y = 1; y < 9; y++)
    for (let x = 1; x < 10; x++)
      if (free(x, y) && free(x - 1, y - 1)) {
        Object.assign(front, { x, y });
        Object.assign(foe, { x: x - 1, y: y - 1 });
        // The picture follows the rules with the next order.
        await key('F4');
        await key('g');
        await click(240, 130);
        await rest();
        return B.spot(x, y, 0);
      }
  throw new Error('There is no room for them.');
}

test('the tap goes to the enemy behind, and to the one in front once nothing can be struck any more', async () => {
  const [x, y] = await lineUp();
  await key('F2');
  await click(1, 100);
  assert.equal(B.sel, thief);
  await tap(x, y - 17);
  assert.equal(B.sel, thief, 'the first tap shows what would happen');
  thief.acted = true;
  await tap(x, y - 17);
  assert.equal(B.sel, front);
});
test('a tap where only the one in front stands still chooses them, and so does a mouse', async () => {
  thief.acted = false;
  await key('F2');
  const [x, y] = B.spot(front.x, front.y, 0);
  await tap(x, y);
  assert.equal(B.sel, front);
  await key('F2');
  assert.equal(B.sel, thief);
  await click(x, y - 17);
  assert.equal(B.sel, front);
});

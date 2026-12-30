// The small signs for what affects somebody in a fight: every state has one, and they are shown where the hit points are.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, frame, playOn, rest, spy, system } from './pixel-screen.mjs';
import { game } from './sim/games.mjs';
import * as Saga from '../pixel/saga.js';
system.touch = false;
await begin();
const { isDrawn, fits, SIZE } = await import('../pixel/badges.js'),
  { placeOf } = await import('../pixel/bar.js'),
  { linesOf } = await import('../pixel/whois.js'),
  { Fight } = await import('./pixel-four.mjs');

/** What is painted on the upper edge of the portraits in the next picture, as [picture, x, y], and every place where the first of those is painted. */
async function signs() {
  const L = [];
  spy.paint = (k, a) => k === 'drawImage' && a[3] === SIZE && a[4] === SIZE && L.push(a);
  await frame();
  spy.paint = null;
  const edge = L.filter(([, x, y]) => y === placeOf(0).y - 6 && x < 180);
  return { edge, same: L.filter(q => q[0] === edge[0]?.[0]) };
}
async function fight() {
  const S = game(1, ['cleric', 'fighter', 'thief', 'mage'], 100);
  Saga.descend(S, 1);
  const r = S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length);
  Saga.meetRoom(S, r.id, 0);
  S.talk = null;
  S.stage = 'fight';
  return S;
}
test('everything that can affect somebody has a sign of its own', () => {
  const F = new Fight({ seed: 3 });
  F.prayed = 2;
  for (const side of ['hero', 'foe']) {
    const all = new Proxy({ side }, { get: (o, k) => (k in o ? o[k] : k === 'still' || k === 'charmed' ? 0 : 1) });
    const L = F.tags(all);
    assert.ok(L.length > 20);
    for (const k of L) assert.ok(isDrawn(k), k);
  }
  assert.deepEqual([fits(3, 42), fits(9, 42)], [3, 5]);
});
test('Bless shows a sign over everybody, on every portrait and beside the hit points', async () => {
  const S = await fight(),
    F = Saga.battle(S);
  S.fight = F.toJSON();
  await playOn(S);
  await rest();
  assert.equal((await signs()).edge.length, 0);
  for (const h of F.heroes) h.blessed = 3;
  S.fight = F.toJSON();
  await playOn(S);
  await rest();
  const { edge, same } = await signs();
  assert.deepEqual(
    edge.map(q => q[1]),
    [0, 1, 2, 3].map(i => placeOf(i).x),
  );
  assert.equal(same.length, 4 + 4 + 1, 'the figures, the portraits and the large picture');
});
test('the box about somebody says how many rounds Bless and Prayer last', () => {
  const F = new Fight({ seed: 3 }),
    u = F.heroes[0],
    said = () => linesOf(F, u, { hp: 5, tags: F.tags(u), wide: 400 })[1][0];
  u.blessed = 3;
  assert.equal(said(), 'Blessed (3 rounds)');
  F.prayed = 1;
  assert.equal(said(), 'Blessed (3 rounds), Prayer (last round)');
});

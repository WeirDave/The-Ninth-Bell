// Somebody hidden is drawn faintly for as long as they are hidden, whatever else is on them and wherever they walk.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, frame, key, playOn, rest, spy } from './pixel-screen.mjs';
import { game } from './sim/games.mjs';
import * as Saga from '../pixel/saga.js';
await begin();

/** A fight with the thief in it, on the screen and waiting for the party. */
async function fight() {
  const S = game(1, ['fighter', 'thief', 'cleric', 'mage'], 100);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  S.talk = null;
  await playOn(S);
  const B = globalThis.bell;
  B.game.act(q => {
    q.stage = 'prep';
  });
  B.game.fight();
  await rest();
  return B.F;
}
/** How solid the bodies are in one frame. Only a body is painted in two pieces, cut at the neck. */
async function bodies() {
  const L = [];
  spy.paint = (k, a, pen) => {
    if (k === 'drawImage' && a.length === 9 && a[1] === 0 && a[2] === 0) L.push(+(pen.globalAlpha ?? 1).toFixed(2));
  };
  await frame();
  spy.paint = null;
  return L;
}

/** Everything that can be on somebody besides, as the rules keep it. */
const SPELLS = ['safe', 'images', 'disc', 'stone', 'blessed', 'aided', 'extra', 'guard', 'ready', 'chill', 'slowed', 'hammer'];

test('a thief who hides is faint under every spell, and stays so while walking', async () => {
  const F = await fight(),
    u = F.heroes.find(h => h.cls === 'thief'),
    faint = async (n, why) => assert.equal((await bodies()).filter(a => a === n).length, 1, why);
  u.tal = ['dusk'];
  let walks = 0;
  for (const [hidden, n] of [
    [1, 0.45],
    [2, 0.28],
  ])
    for (const k of ['', ...SPELLS]) {
      for (const q of SPELLS) u[q] = q === k ? 1 : 0;
      Object.assign(u, { hidden, acted: false, passed: false, left: u.mv, cd: {} });
      for (let i = 1; i < 9 && globalThis.bell.sel !== u; i++) await key('F' + i);
      assert.equal(globalThis.bell.sel, u);
      // Once to choose it, and once more to do it.
      for (let i = 0; i < 2; i++) await key(String(u.bar.indexOf('hide') + 1));
      await rest();
      assert.ok(u.cd.hide, 'has hidden');
      await faint(n, `${k} standing`);
      const { x, y } = u;
      for (const [w, a, b] of [
        ['w', 0, -1],
        ['a', -1, 0],
        ['s', 0, 1],
        ['d', 1, 0],
      ]) {
        if (u.x !== x || u.y !== y) break;
        // Walking into something would strike it, and that does end the hiding.
        if (!F.reach(u).ok(x + a, y + b) || F.surf[[x + a, y + b]]) continue;
        await key(w);
        await key('f');
        if (globalThis.bell.busy) {
          walks++;
          await faint(n, `${k} walking`);
        }
        await rest();
      }
      assert.ok(u.x !== x || u.y !== y, 'has walked');
      assert.equal(u.hidden, hidden);
      await faint(n, `${k} after the walk`);
    }
  assert.ok(walks, 'seen in the middle of a walk');
});

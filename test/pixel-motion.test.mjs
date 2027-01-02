// The setting "Shaking and flashing": with "Off" nothing blinks, on any screen, and it begins as the system is set.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, frame, playOn, spy, system, tour } from './pixel-screen.mjs';
import { game } from './sim/games.mjs';
system.still = true;
await begin();
const { motion, blink, pulse, tick } = await import('../pixel/motion.js'),
  { opt } = await import('../pixel/screens.js'),
  { W, H, looks } = await import('../pixel/draw.js'),
  Town = await import('../pixel/town.js');
/** What is still moving there is weather, a figure, or dice on their way. */
const ALIVE = /^(title|opening|arrival|street|halls|map|dice rolling|board|menu|fight|talk|inn|shop|forge|chapel|gate)/;
/** Everything of some size that is painted in a frame. */
async function painted() {
  const L = new Set();
  spy.paint = (k, a, pen) => {
    if (k === 'fillRect' && a[2] * a[3] >= 60 && a[2] * a[3] < W * H)
      L.add([...a.map(v => Math.round(v * 2)), pen.fillStyle, (pen.globalAlpha ?? 1).toFixed(2)].join());
  };
  await frame(1, 45);
  spy.paint = null;
  return [...L].sort().join('\n');
}
async function restless() {
  const bad = [];
  let seen = 0;
  await tour(async s => {
    if (ALIVE.test(s)) return;
    seen++;
    await frame(12);
    const L = [];
    for (let i = 0; i < 30; i++) L.push(await painted());
    if (L.some(q => q !== L[0])) bad.push(s);
  });
  assert.ok(seen > 20, seen + '');
  return bad;
}

test('it follows the system at first', () => {
  assert.equal(opt.shake, false);
  assert.equal(motion.on, false);
});
test('with it off nothing blinks or pulses, and what blinks elsewhere is always there', async () => {
  assert.ok(blink(0, 400) && blink(400, 400));
  assert.equal(pulse(1.5), 0);
  assert.equal(tick(99), 0);
  assert.deepEqual(await restless(), []);
});
test('with it on, the same look at a page does find what blinks', async () => {
  motion.on = true;
  try {
    assert.ok(!blink(0, 400) && blink(400, 400));
    const S = game(1, ['fighter', 'thief', 'cleric', 'mage'], 100);
    S.deepest = 1;
    S.party[0].points = 1;
    await playOn(S);
    Town.openPlace('shop');
    const L = new Set();
    for (let i = 0; i < 30; i++) L.add(await painted());
    Town.openPlace();
    assert.ok(L.size > 1);
  } finally {
    motion.on = false;
  }
});
test('nobody turns white when struck', async () => {
  const Saga = await import('../pixel/saga.js'),
    { rest, key } = await import('./pixel-screen.mjs'),
    white = () => Object.keys(looks).filter(k => k.endsWith('white')).length,
    was = white();
  const S = game(1, ['fighter', 'thief', 'cleric', 'mage'], 100);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  S.talk = null;
  await playOn(S);
  const B = globalThis.bell;
  for (const on of [false, true]) {
    motion.on = on;
    B.game.act(q => {
      q.stage = 'prep';
      for (const m of q.party) m.hp = Saga.maxOf(m);
    });
    B.game.fight();
    await rest();
    let hurt = 0;
    for (let i = 0; i < 12 && B.S.stage === 'fight' && !hurt; i++) {
      const before = B.F.units.reduce((n, u) => n + u.hp, 0);
      await key(' ');
      await rest();
      if (B.S.stage !== 'fight' || B.F.units.reduce((n, u) => n + u.hp, 0) < before) hurt = 1;
    }
    assert.ok(hurt);
    if (!on) assert.equal(white(), was);
    else assert.ok(white() > was);
  }
  motion.on = false;
});

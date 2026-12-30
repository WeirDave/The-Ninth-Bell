// The bell that is seen when the game starts: any key rings it, and the title follows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, frame, key, see, click, words } from './pixel-screen.mjs';
const B = await begin({ bell: true }),
  { belfry, anyKey, radius, bellAt, leaning, ballAt, thrown, PULL } = await import('../pixel/belfry.js'),
  { ring, ringed } = await import('../pixel/focus.js'),
  { motion } = await import('../pixel/motion.js'),
  { ui } = await import('../pixel/draw.js');

test('the game opens with the bell, and waits', async () => {
  await frame(200);
  assert.ok(belfry.open && B.game.title);
  assert.ok(see('The Ninth Bell') && !see('New game'));
});
test('keys that belong to the browser, and the one for the sound, do not ring it', async () => {
  for (const k of ['Shift', 'Control', 'F5', 'F12', 'Delete']) await key(k);
  await frame(60);
  assert.ok(belfry.open);
  for (const k of ['a', ' ', 'Enter', 'Escape', 'ArrowDown', 'Tab', '1']) assert.ok(anyKey(k), k);
});
test('a key rings it, and the title begins with the ring on its first button', async () => {
  await key('Enter');
  assert.ok(belfry.open, 'it rings for a moment');
  await frame(40);
  assert.ok(!belfry.open && B.game.title && !B.game.making, 'the key has not pressed a button of the title as well');
  assert.ok(see('New game'), words().join(' | '));
  const b = ringed();
  assert.ok(ui.words.some(q => q.s === 'New game' && q.x >= b.x && q.x < b.x + b.w && q.y >= b.y && q.y < b.y + b.h));
});
test('a click rings it too, a second one does not wait, and neither leaves a ring round a button', async () => {
  ring.at = null;
  belfry.open = true;
  await frame();
  await click(100, 100);
  assert.ok(belfry.open);
  await click(100, 100);
  await frame(2);
  assert.ok(!belfry.open && !ring.at);
});
test('the bell hangs from its beam without a gap, and hangs still where nothing may move', () => {
  for (let y = -10; y < 110; y++)
    assert.ok(
      [0, 5, 6, 7].some(x => bellAt(x, y, 0, 0)),
      `nothing at ${y}`,
    );
  assert.ok(radius(110) > radius(60) && radius(60) > radius(30));
  motion.on = false;
  assert.equal(leaning(1234, null), 0);
  motion.on = true;
  for (let t = 0; t < 9000; t += 50) assert.ok(Math.abs(leaning(t, 0)) <= 0.2);
});
test('the clapper hangs in the mouth of the bell, and nothing of it below the lip', () => {
  const iron = ['#16141c', '#2c2a36', '#4a4856', '#706e7e', '#a09eae'];
  for (const a of [-0.15, 0, 0.15]) {
    const at = [];
    for (let y = 100; y < 150; y++)
      for (let x = -80; x < 80; x++) if (iron.includes(bellAt(x, y, x & 3, y & 3, ballAt(a, 0)))) at.push([x, y]);
    assert.ok(at.length > 60, `${at.length} dots at ${a}`);
    for (const [x, y] of at) assert.ok(y < 126 && Math.abs(x) < 16, `${x}, ${y} at ${a}`);
  }
});
test('the pull at the rope throws the clapper against the rim, and only then the bell swings and sounds', async () => {
  const { SFX } = await import('../pixel/sound.js'),
    toll = SFX.toll;
  assert.equal(thrown(0), 0);
  assert.ok(thrown(PULL / 2) < 0 && thrown(PULL / 2) > thrown(PULL));
  assert.ok(thrown(PULL + 380) > 15, 'it swings back to the other side');
  for (let s = 0; s < 1600; s += 10) {
    assert.ok(Math.abs(ballAt(leaning(5000 + s, 5000), s)) <= Math.abs(thrown(PULL)));
    if (s <= PULL) assert.equal(leaning(5000 + s, 5000), leaning(5000 + s, null));
  }
  assert.ok(leaning(5000 + PULL + 300, 5000) > leaning(5000 + PULL + 300, null) + 0.05);
  let heard = 0;
  SFX.toll = () => heard++;
  try {
    await frame(20);
    belfry.open = true;
    await frame();
    await key('Enter');
    assert.equal(heard, 0, 'the clapper is still on its way');
    await frame(4);
    assert.equal(heard, 1);
    await frame(40);
    assert.equal(heard, 1, 'one pull, one stroke');
    belfry.open = true;
    await frame();
    await key('Enter');
    await key('Enter');
    assert.equal(heard, 2, 'a ring that is cut short is heard all the same');
    await frame(20);
    motion.on = false;
    belfry.open = true;
    await frame();
    await key('Enter');
    assert.equal(heard, 3, 'where nothing may move there is nothing to wait for');
  } finally {
    SFX.toll = toll;
    motion.on = true;
  }
});

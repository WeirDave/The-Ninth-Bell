// The picture of the title: the bell over Vessen, which rings when it is clicked, and the buttons below it, which are those of the 3D version.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, button, frame, key, push, see, click, words } from './pixel-screen.mjs';
const B = await begin(),
  { anyKey, radius, bellAt, leaning, ballAt, thrown, PULL } = await import('../pixel/belfry.js'),
  { ringed, stops } = await import('../pixel/focus.js'),
  { motion } = await import('../pixel/motion.js'),
  { ui, W, H } = await import('../pixel/draw.js'),
  bell = () => ui.hot.find(b => b.toy);

test('the game opens on one screen, with the bell and every button', async () => {
  await frame(20);
  assert.ok(B.game.title && bell());
  for (const s of ['New game', 'Load game', 'How to play', 'Settings', 'Help']) assert.ok(button(s), `${s}: ${words().join(' | ')}`);
  assert.ok(see('The Ninth Bell') && !see('any key'));
});
test('keys go to the buttons and never to the bell', async () => {
  for (const k of ['a', ' ', 'Enter', 'Escape', 'ArrowDown', 'Tab', '1']) assert.ok(anyKey(k), k);
  for (const k of ['Shift', 'Control', 'F5', 'F12', 'Delete']) assert.ok(!anyKey(k), k);
  await key('ArrowRight');
  const b = ringed();
  assert.ok(b && !b.toy);
  assert.ok(!stops(ui.hot).includes(bell()));
});
test('"How to play" opens from the title, every page of it fits, and Escape leads back', async () => {
  await push('How to play');
  for (const s of ['The game', 'The halls', 'Fights', 'The dice', 'Magic', 'Vessen', 'Keys']) {
    await push(s);
    const L = ui.words.filter(q => q.s.trim() && q.y > 30);
    assert.ok(L.length > 12, s);
    L.forEach((q, i) => {
      assert.ok(q.x >= 8 && q.x + q.w <= W - 8 && q.y + 8 < H, `${s}: "${q.s}" is cut`);
      if (q.s !== 'Done') assert.ok(q.y + 8 < 238, `${s}: "${q.s}" lies on the buttons`);
      for (const o of L.slice(i + 1))
        assert.ok(Math.abs(q.y - o.y) >= 9 || q.x + q.w <= o.x || o.x + o.w <= q.x, `${s}: "${q.s}" lies on "${o.s}"`);
    });
  }
  await key('Escape');
  assert.ok(B.game.title && button('New game'));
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
    const pull = () => click(bell().x + 60, bell().y + 60);
    await frame(20);
    await pull();
    await frame(12);
    assert.equal(heard, 1, 'one pull, one stroke');
    await frame(40);
    assert.equal(heard, 1);
    assert.ok(B.game.title && button('New game'), 'the title stays');
    motion.on = false;
    await pull();
    assert.equal(heard, 2, 'where nothing may move there is nothing to wait for');
  } finally {
    SFX.toll = toll;
    motion.on = true;
  }
});

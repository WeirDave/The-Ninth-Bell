// The two versions open with the same screen: the same buttons in the same order, and the same picture behind them.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { open } from './sim/ui.mjs';
const { ui, $$, $ } = open();

test('the 3D title has the buttons of the pixel title, in the order in which they stand there', () => {
  const code = fs.readFileSync(new URL('../pixel/screens.js', import.meta.url), 'utf8'),
    part = code.slice(code.indexOf('const games = ['), code.indexOf('[games, rest].forEach')),
    pixel = [
      'Full screen (looks best)',
      'Continue',
      'New game',
      'Load game',
      'How to play',
      'Settings',
      'Help',
      'In a window',
      '3D version',
      'Quit',
    ],
    at = pixel.map(s => part.indexOf(`'${s}'`));
  assert.ok(
    at.every((v, i) => v >= 0 && (!i || v > at[i - 1])),
    at.join(),
  );
  const L = $$('.title nav button').map(b => b.textContent.trim());
  assert.deepEqual(
    L,
    pixel.map(s => (s === '3D version' ? 'Pixel version' : s)).filter(s => L.includes(s)),
  );
  for (const s of ['New game', 'Load game', 'How to play', 'Settings', 'Help']) assert.ok(L.includes(s), s);
});
test('both say the same below the name, and a click beside the buttons rings the bell', () => {
  const said = 'Something is ringing under the abbey, and the dead are walking home.';
  assert.ok($('.title').textContent.includes(said));
  assert.ok(fs.readFileSync(new URL('../pixel/screens.js', import.meta.url), 'utf8').includes(said));
  let n = 0;
  ui.ringBell = () => n++;
  $('.title').click();
  assert.equal(n, 1);
});
test('the moon and the abbey stand clear of the words and of each other, and the roofs reach from side to side', async () => {
  const { ABBEY, FOOT, HOUSES, MOON, hillAt } = await import('../pixel/vista.js'),
    [x, y, w] = ABBEY.nave;
  assert.ok(MOON.y + MOON.r < hillAt(MOON.x) && MOON.x - MOON.r > x + w);
  assert.ok(y - ABBEY.up.nave > 96);
  assert.ok(HOUSES.every(h => h.top + 16 <= FOOT));
  assert.ok(HOUSES.at(-1).x + HOUSES.at(-1).w >= 480);
});

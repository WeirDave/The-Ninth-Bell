// The box that says what came out of a chest: it stays until somebody closes it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, button, frame, key, playOn, words } from './pixel-screen.mjs';
const B = await begin(),
  Saga = await import('../pixel/saga.js'),
  { large } = await import('../pixel/large.js'),
  { ui, H } = await import('../pixel/draw.js'),
  { GEAR } = await import('../pixel/rules.js'),
  { game } = await import('./sim/games.mjs');

const FIND = Object.keys(GEAR).find(k => GEAR[k].rolled === 'weapon' && GEAR[k].power);
/** A party in the halls that has just opened a chest with this in it. */
async function chest(find, more = '') {
  const S = game(1, ['fighter', 'thief', 'cleric', 'mage'], 100);
  Saga.descend(S, 1);
  S.talk = null;
  S.stage = 'walk';
  S.opened = { gold: 40, potions: 1, ...(find && { find }) };
  S.says = `The chest holds 40 gold pieces and a healing potion.${more}`;
  await playOn(S);
  await frame(60);
}
const shown = () => ui.words.map(q => q.s).join(' ');

for (const size of [false, true])
  test(`what a chest held stays on the screen until it is closed, with ${size ? 'large' : 'normal'} text`, async () => {
    large.on = size;
    for (const find of [undefined, FIND]) {
      await chest(find);
      const at = JSON.stringify(B.S.pos);
      ui.now += 600000;
      await key('w');
      await key('p');
      await frame(60);
      assert.match(shown(), /The chest holds 40/);
      if (find) assert.ok(shown().includes(GEAR[find].n) && shown().includes(GEAR[find].d.split(' ')[0]));
      assert.ok(button('Go on'));
      assert.equal(JSON.stringify(B.S.pos), at);
      await key(find ? 'f' : 'Escape');
      await frame(3);
      assert.ok(!B.S.opened && !B.S.says);
      assert.ok(!button('Go on'));
      assert.doesNotMatch(shown(), /The chest holds/);
    }
    large.on = false;
  });

test('long words are divided, and nothing of them is lost', async () => {
  large.on = true;
  const more = Array.from({ length: 45 }, (_, i) => ` Word${i} of the experience.`).join('');
  await chest(FIND, more);
  let got = '',
    n = 0;
  for (; B.S.opened; n++) {
    assert.ok(n < 20);
    assert.ok(ui.words.every(q => q.y + q.h <= H + 2));
    got += shown() + ' ';
    await key('f');
    await frame(3);
  }
  assert.ok(n > 1);
  for (let i = 0; i < 45; i++) assert.ok(got.includes(`Word${i}`), `Word${i}`);
  large.on = false;
});

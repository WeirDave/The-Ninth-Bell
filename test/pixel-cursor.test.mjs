// With the keys there is always a cursor on a button, F and Enter mean "yes" on every screen, and Esc means "back".
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, button, frame, hover, key, playOn, see, tour, words } from './pixel-screen.mjs';
const B = await begin(),
  Saga = await import('../pixel/saga.js'),
  Story = await import('../pixel/story.js'),
  Town = await import('../pixel/town.js'),
  { ring, ringed } = await import('../pixel/focus.js'),
  { ui } = await import('../pixel/draw.js'),
  { opt, settings } = await import('../pixel/screens.js'),
  { game } = await import('./sim/games.mjs');
const four = ['fighter', 'thief', 'cleric', 'mage'],
  said = b =>
    b
      ? ui.words
          .filter(q => q.x >= b.x - 1 && q.y >= b.y - 1 && q.x + q.w <= b.x + b.w + 1 && q.y < b.y + b.h)
          .map(q => q.s)
          .join(' ')
      : '',
  /** These have a choice of their own for the keys, and no ring. */
  OWN = /^(halls|map|menu|menu in a fight|fight.*|journal)$/;

test('on every screen the cursor is on a button, and on the one with (F) if there is one', async () => {
  const none = [],
    wrong = [],
    away = [];
  await tour(async name => {
    // A key without a use anywhere.
    await key('k');
    await frame(2);
    if (OWN.test(name)) return;
    const b = ringed();
    if (!b?.fn) {
      none.push(name);
      return;
    }
    const F = ui.hot.filter(q => q.fn && q.h < 40 && /^\(F\)/.test(said(q)));
    if (F.length && !/^\(F\)/.test(said(b))) wrong.push(`${name}: ${said(b)}`);
    if (/^(Back to town|\(Home\) Menu|Yes, delete it|Move|About)/.test(said(b)) && name.indexOf('board') !== 0)
      away.push(`${name}: ${said(b)}`);
    await hover(1, 100);
    assert.equal(ring.at, null, `${name}: a mouse takes the cursor away`);
  });
  assert.deepEqual(none, []);
  assert.deepEqual(wrong, []);
  assert.deepEqual(away, []);
});
test('F presses the button that the cursor was moved to, as Enter does', async () => {
  settings(false);
  for (const k of ['f', 'Enter']) {
    await playOn(game(1, four, 100));
    Town.openPlace('gate');
    await key('k');
    assert.match(said(ringed()), /^\(F\) Go down/);
    for (let i = 0; i < 40 && said(ringed()) !== 'Back to town'; i++) await key('Tab');
    await key(k);
    await frame(2);
    assert.equal(B.S.stage, 'town');
    assert.ok(!button('Back to town'), words().join(' | '));
  }
});
test('in a shop: yes on a thing chooses it, the cursor goes to the button that buys it, and yes again buys', async () => {
  await playOn(game(1, four, 900));
  Town.openPlace('shop');
  await key('k');
  await frame(12);
  assert.ok(ringed().tipKey.good);
  const gold = B.S.gold;
  await key('f');
  await frame(12);
  assert.equal(B.S.gold, gold);
  assert.match(said(ringed()), /^\(F\)/);
  await key('f');
  await frame(2);
  assert.ok(B.S.gold < gold, words().join(' | '));
  Town.openPlace();
});
test('hurrying through a conversation gives no answer', async () => {
  await playOn(game(1, four, 100));
  opt.dice = false;
  await key('k');
  B.game.talk('odile');
  const node = B.S.talk.node;
  await frame(2);
  for (let i = 0; i < 12; i++) await key('f');
  assert.equal(B.S.talk.node, node);
  assert.equal(B.S.talk.said, null);
  await frame(20);
  assert.match(said(ringed()), /^1/);
  await key('f');
  assert.ok(B.S.talk?.node !== node || B.S.talk.said !== null, 'after a moment it does');
  B.S.talk = null;
  B.S.stage = 'town';
  opt.dice = true;
});
test('after an answer the cursor begins again at the first one', async () => {
  B.game.talk('odile');
  await frame(20);
  await key('ArrowDown');
  assert.match(said(ringed()), /^2/);
  await key('f');
  await frame(40);
  if (B.S.talk) assert.ok(ring.auto, said(ringed()));
  B.S.talk = null;
  B.S.stage = 'town';
});
test('Esc goes back from every screen, or opens the menu where there is nothing to go back to', async () => {
  const S = game(1, four, 100);
  Saga.descend(S, 1);
  S.talk = { note: Object.keys(Story.NOTES)[0] };
  S.stage = 'note';
  await playOn(S);
  await key('Escape');
  assert.equal(B.S.stage, 'walk', 'a note is put away');
  assert.ok(!see('Resume'), 'and the menu stays shut');
  await playOn(game(1, four, 100));
  for (const k of ['inn', 'hire', 'school', 'shop', 'forge', 'chapel', 'gate', 'board']) {
    Town.openPlace(k);
    await frame(2);
    await key('Escape');
    await frame(2);
    if (k === 'hire') {
      assert.equal(Town.inPlace(), 'inn', 'first to the bar');
      await key('Escape');
      await frame(2);
    }
    assert.ok(!button('Back to town'), k);
  }
  B.game.character('m1');
  await frame(2);
  await key('Escape');
  await key('Escape');
  await frame(2);
  assert.ok(see('Resume') && see('How to play'), words().join(' | '));
  await key('Escape');
});

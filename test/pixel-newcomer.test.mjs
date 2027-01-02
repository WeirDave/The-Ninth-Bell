// The first hour with nothing but F: the key that means "yes" must always lead on, and never into a dead end or a circle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, button, frame, key, playOn, see, settle, words } from './pixel-screen.mjs';
const B = await begin(),
  Saga = await import('../pixel/saga.js'),
  Town = await import('../pixel/town.js'),
  { made } = await import('../pixel/create.js'),
  { ringed } = await import('../pixel/focus.js'),
  { opt } = await import('../pixel/screens.js'),
  { large } = await import('../pixel/large.js'),
  { game } = await import('./sim/games.mjs');
opt.dice = false;
const create = async k => {
  B.game.toTitle();
  B.game.create();
  await frame();
  while (!button('Choose for me')) await key(k);
};
const four = ['fighter', 'cleric', 'thief', 'mage'],
  on = () => ringed()?.s || '';

test('F pressed once too often in the story is not the name of the character', async () => {
  await create('f');
  await frame();
  const name = made().name;
  assert.ok(name.length > 2);
  for (let i = 0; i < 4; i++) {
    await key('f');
    await frame(6);
  }
  assert.equal(made().name, name);
  await settle();
  await key('F');
  await key('i');
  assert.equal(made().name, 'Fi', 'later it is a letter');
});
test('a space alone does not take the suggested name away', async () => {
  await create('Enter');
  await settle();
  const name = made().name;
  await key(' ');
  assert.equal(made().name, name);
});
test('F leads out of every conversation in town', async () => {
  for (const wide of [false, true])
    for (const who of ['odile', 'innkeeper', 'anselm', 'edda']) {
      await playOn(game(1, four, 100));
      opt.large = large.on = wide;
      await key('k');
      B.game.talk(who);
      let n = 0;
      for (; B.S.stage === 'talk' && n < 80; n++) {
        await key('f');
        await frame(24);
      }
      assert.equal(B.S.stage, 'town', `${who}: ${words().join(' | ')}`);
    }
  opt.large = large.on = false;
});
test('at the inn the cursor of somebody alone begins on the suggested party, until that is put away', async () => {
  const S = game(1, ['fighter'], 200);
  S.deepest = 0;
  await playOn(S);
  Town.openPlace('hire');
  await key('k');
  await frame(12);
  assert.match(on(), /suggested party/);
  await key('f');
  await frame(12);
  assert.ok(see('A suggested party'));
  assert.match(on(), /^\(F\) Hire/);
  await key('Escape');
  await frame(12);
  assert.doesNotMatch(on(), /suggested party/, words().join(' | '));
  Town.openPlace();
});
test('after the last talent F closes the page', async () => {
  const S = game(1, four, 100);
  for (const m of S.party) Object.assign(m, { talents: [], fresh: [], points: 1 });
  await playOn(S);
  await key('t');
  await frame(12);
  for (let i = 0; i < 7; i++) {
    assert.ok(see(/talent point|Talents and ability/), words().join(' | '));
    await key('f');
    await frame(12);
  }
  assert.ok(B.S.party.every(m => m.talents.length === 1));
  assert.equal(on(), '(Esc) Back');
  await key('f');
  await frame(12);
  assert.ok(!button('(Esc) Back'));
});
test('an improvement that was found is spoken of', () => {
  const S = game(1, four, 100);
  Saga.descend(S, 1);
  const r = S.levels[1].rooms.find(q => q.pack?.length);
  S.enc = { ...S.enc, room: r.id };
  S.stage = 'reward';
  S.says = '';
  S.offers = [{ k: 'plus', who: S.party[1].id, slot: 'w' }];
  assert.ok(Saga.take(S, 0));
  assert.match(S.says, /uses the .* \+1 from now on\./);
});

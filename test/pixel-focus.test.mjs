// The whole way with the keys alone: no pointer is moved in this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, button, frame, key, playOn, rest, see, words } from './pixel-screen.mjs';
const B = await begin(),
  Saga = await import('../pixel/saga.js'),
  Town = await import('../pixel/town.js'),
  { ring, ringed, stops } = await import('../pixel/focus.js'),
  { ui } = await import('../pixel/draw.js'),
  { opt, settings, tree } = await import('../pixel/screens.js'),
  { game } = await import('./sim/games.mjs');
const said = b =>
  b
    ? ui.words
        .filter(q => q.x >= b.x - 1 && q.y >= b.y - 1 && q.x + q.w <= b.x + b.w + 1 && q.y < b.y + b.h)
        .map(q => q.s)
        .join(' ')
    : '';
/** Goes to the button with these words with Tab, and presses it. */
async function press(s, by = 'Enter') {
  const seen = [];
  for (let i = 0; i < 90; i++) {
    await key('Tab');
    const q = said(ringed());
    seen.push(q);
    if (s instanceof RegExp ? s.test(q) : q.includes(s)) {
      await key(by);
      await frame(2);
      return;
    }
  }
  assert.fail(`Tab does not reach "${s}", only: ${[...new Set(seen)].join(' | ')}`);
}

test('a new game, from the title to the street', async () => {
  await press('Settings');
  assert.ok(settings.open());
  const was = opt.rolls;
  await press(/^Dice in fights/);
  assert.notEqual(opt.rolls, was, 'a setting was changed');
  await key('Escape');
  assert.ok(!settings.open());
  await key('Enter');
  assert.ok(B.game.making);
  while (!button('Choose for me')) await key('Enter');
  await press('Choose for me');
  await press('Begin');
  await press('Start');
  assert.ok(!B.game.making && B.S.party.length === 1);
});
test('hiring, healing and a better weapon', async () => {
  const S = game(1, ['fighter', 'thief'], 900);
  await playOn(S);
  Town.openPlace('hire');
  await frame(2);
  const n = B.S.party.length;
  for (let i = 0; i < 20 && !button('Hire') && !button('(F) Hire'); i++) await key('ArrowRight');
  await press(/Hire|Join/);
  assert.equal(B.S.party.length, n + 1);
  B.S.party[0].hp = 1;
  Town.openPlace('chapel');
  await frame(2);
  await press(/Heal/);
  assert.ok(B.S.party[0].hp > 1, words().join(' | '));
  Town.openPlace('forge');
  await frame(12);
  const was = JSON.stringify(B.S.party),
    gold = B.S.gold;
  await press(/^Weapon$/);
  assert.equal(B.S.gold, gold, 'marking something costs nothing');
  await press(/Improve/);
  assert.notEqual(JSON.stringify(B.S.party), was, words().join(' | '));
  assert.ok(B.S.gold < gold);
  Town.openPlace();
});
test('a fight is won', async () => {
  const S = game(1, ['fighter', 'thief', 'cleric', 'mage'], 100);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  S.talk = null;
  S.stage = 'prep';
  await playOn(S);
  ui.ptr = { x: -1, y: -1 };
  await key('Enter');
  await rest();
  assert.equal(B.S.stage, 'fight');
  B.F.goal = 'slay';
  for (const f of B.F.foes) f.hp = Math.min(f.hp, 4);
  // Every one attacks with 1 and Enter, and whoever reaches nobody ends the turn.
  for (let i = 0; i < 400 && B.S.stage === 'fight'; i++) {
    const u = B.sel;
    await key('1');
    await key('Enter');
    await key('Enter');
    await rest();
    if (B.S.stage === 'fight' && B.sel === u) {
      await key('Escape');
      if (button('Resume')) await key('Escape');
      await key(' ');
      await rest();
    }
  }
  assert.equal(B.S.stage, 'reward');
});
test('the ring goes everywhere and back, and away with the screen', async () => {
  await playOn(game(1, ['fighter', 'thief'], 100));
  ring.at = null;
  B.game.toTitle();
  await frame(2);
  const L = stops(ui.hot),
    from = L.indexOf(ringed());
  assert.ok(L.length > 3);
  assert.equal(said(L[from]), 'Continue');
  for (let i = 1; i <= L.length; i++) {
    await key('Tab');
    const b = L[(from + i) % L.length];
    assert.deepEqual([ringed().x, ringed().y], [b.x, b.y]);
  }
  while (ringed().y !== L[0].y) await key('Tab');
  await key('Tab', { shiftKey: true });
  assert.equal(ringed().x, L.at(-1).x);
  await key('ArrowUp');
  assert.ok(ringed().y < L.at(-1).y || L.at(-1).y === L[0].y);
  await key('Tab');
  await key('Escape');
  await frame(2);
  assert.ok(!B.game.title);
  assert.ok(!ring.at || ringed());
  tree(false);
  assert.ok(see(/./));
});

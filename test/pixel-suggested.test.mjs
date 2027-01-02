// What the game suggests, through the real screen: a party at the inn, and a move in a fight.
import { begin, frame, key, words, see, push, button, playOn, rest } from './pixel-screen.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Saga from '../pixel/saga.js';
import { game } from './sim/games.mjs';
import { opt } from '../pixel/screens.js';
import { large } from '../pixel/large.js';
import { RACES, makeMember, rollFor } from '../pixel/party.js';
import { rng } from '../pixel/rules.js';
import { ui } from '../pixel/draw.js';
import { openPlace, inPlace } from '../pixel/town.js';

await begin();
const BUTTON = 'New to this?';
async function atTheInn(cls = 'mage', seed = 7) {
  const race = Object.keys(RACES).find(k => RACES[k].classes.includes(cls)),
    S = Saga.newGame(seed, makeMember({ name: 'Rowan', cls, race, ab: rollFor(cls, race, rng(seed)).ab }));
  S.stage = 'town';
  S.gold = 160;
  S.flags.spoke_innkeeper = 9;
  const T = await playOn(S);
  openPlace('hire');
  await frame(2);
  return T;
}

test('one button at the inn shows a whole party, says what each of them does, and hires them', async () => {
  for (const cls of ['fighter', 'cleric', 'mage', 'thief', 'fighter+mage', 'cleric+thief']) {
    const S = await atTheInn(cls);
    await push(BUTTON);
    assert.ok(see('A suggested party'), cls);
    for (const s of ['You', 'Rowan']) assert.ok(see(s));
    for (const q of ui.words) assert.ok(q.x >= 0 && q.x + q.w <= 481, q.s);
    assert.equal(S.party.length, 1, 'looking hires nobody');
    await key('Escape');
    assert.ok(see('People for hire') && inPlace() === 'hire');
    await push(BUTTON);
    await key('f');
    assert.ok(globalThis.bell.S.party.length >= 3);
    assert.ok(globalThis.bell.S.gold >= 0);
    assert.ok(!see(BUTTON), 'nothing is left to suggest');
  }
});

test('whoever wants to choose for themselves goes back, and the button is gone after the first trip', async () => {
  const S = await atTheInn();
  await push(BUTTON);
  await push('Choose for myself');
  assert.ok(button('Compare everybody'));
  assert.equal(S.party.length, 1);
  S.deepest = 1;
  await frame(2);
  assert.ok(!see(BUTTON));
  assert.ok(words().length);
});

/** A fight on level 1 with a balanced party, at the first turn of the player. */
async function inAFight(seed = 5, text = false, party = ['fighter', 'cleric', 'thief', 'mage']) {
  const S = game(seed, party);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(r => r.kind === 'crypt').id, 0);
  opt.helped = true;
  large.on = text;
  await playOn(S);
  globalThis.bell.game.fight();
  await rest();
  await frame(40);
}
const F = () => globalThis.bell.F;

test('a suggested move says what and why, changes nothing until it is taken, and is then carried out', async () => {
  await inAFight();
  const was = JSON.stringify(F());
  await key('n');
  assert.ok(see('Suggested move') && see('Why') && see('Do it'));
  assert.equal(JSON.stringify(F()), was);
  await key('Escape');
  assert.ok(!see('Suggested move'), 'Escape puts it away');
  assert.equal(JSON.stringify(F()), was);
  await push('Suggest');
  assert.ok(see('Suggested move'));
  await key('f');
  await rest();
  assert.notEqual(JSON.stringify(F()), was);
  assert.ok(!see('Suggested move'), 'it goes away when it has been done');
});

test('a whole fight can be won with suggestions alone, and every panel fits the screen, also in large text', async () => {
  for (const text of [false, true]) {
    await inAFight(9, text);
    let asked = 0;
    for (let i = 0; i < 150 && globalThis.bell.S.stage === 'fight' && !F().over; i++) {
      await key('n');
      if (see('Suggested move')) {
        asked++;
        for (const q of ui.words) assert.ok(q.x >= -1 && q.x + q.w <= 482 && q.y >= 0 && q.y + q.h <= 271, `${q.s} at ${q.x},${q.y}`);
        await key('f');
      } else await key(' ');
      await rest();
      await frame(4);
    }
    assert.ok(asked > 5, `${asked}`);
    assert.equal(F().over, 'won');
  }
  large.on = false;
});

test('the panel is there at once, also while something is announced across the room', async () => {
  await inAFight(12);
  for (let i = 0; i < 30 && !see('Suggested move'); i++) {
    await key('n');
    if (globalThis.bell.busy) await rest();
  }
  assert.ok(see('Suggested move'));
  // The next turn of the player begins with "Your turn" across the room.
  await key('Escape');
  for (let i = 0; i < 8 && !see('Your turn'); i++) {
    await key(' ');
    for (let n = 0; n < 900 && (globalThis.bell.busy || F().side !== 'hero'); n++) await frame();
  }
  assert.ok(see('Your turn'));
  await key('n');
  assert.ok(see('Suggested move') && !see('Your turn'));
});

test('somebody who fights alone gets no suggestions', async () => {
  await inAFight(5, false, ['fighter']);
  assert.ok(!see('Suggest'));
  await key('n');
  assert.ok(!see('Suggested move'));
});

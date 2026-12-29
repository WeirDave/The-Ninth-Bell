// The order of the party: who walks and stands in front, which need not be the player's own character.
import { begin, playOn, frame, key, button, click, words, see } from './pixel-screen.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Saga from '../pixel/saga.js';
import * as Shop from '../pixel/market.js';
import * as Past from '../pixel/past.js';
import * as Town from '../pixel/town.js';
import { leaderOf } from '../pixel/classes.js';
import { sheet } from '../pixel/character.js';
import { actor, say } from '../pixel/story.js';
import { game, SEED } from './sim/games.mjs';

const four = ['mage', 'fighter', 'cleric', 'thief'],
  ids = S => S.party.map(m => m.id);
const arrow = d => button(b => b.fn && b.tipKey?.line === d),
  press = async d => {
    const b = arrow(d);
    await click(b.x + 4, b.y + 4);
  };

test('anybody can change places with a neighbour in line, and a saved game keeps the order', () => {
  const S = game(SEED, four);
  assert.ok(!Shop.move(S, 'm1', -1), 'nobody goes in front of the first');
  assert.ok(Shop.move(S, 'm1', 1));
  assert.ok(Shop.move(S, 'm1', 1));
  assert.ok(Shop.move(S, 'm1', 1));
  assert.ok(!Shop.move(S, 'm1', 1), 'or behind the last');
  assert.deepEqual(ids(S), ['x0', 'x1', 'x2', 'm1']);
  assert.deepEqual(ids(Saga.load(JSON.stringify(S))), ['x0', 'x1', 'x2', 'm1']);
  S.stage = 'fight';
  assert.ok(!Shop.move(S, 'm1', -1), 'not during a fight');
});
test("the player's own character stays the leader from any place in line", () => {
  const S = game(SEED, four),
    me = S.party[0];
  me.finds = ['ring'];
  Shop.move(S, 'm1', 1);
  assert.equal(leaderOf(S.party), me);
  assert.ok(!Shop.dismiss(S, 'm1'), 'cannot be let go');
  assert.equal(say('{hero}', S), me.name);
  assert.equal(actor({}, S), me);
  assert.equal(Saga.actor(S, 'ranger'), me);
  assert.deepEqual(Past.mayLeave(S), ['ring']);
  assert.equal(Past.write([], S, 'home').party[0].name, me.name);
  assert.ok(Shop.dismiss(S, 'x0'), 'whoever is first in line can be');
});
test('the first in line has the first turn, and stands furthest from the door', () => {
  const S = game(SEED, four);
  for (let i = 0; i < 3; i++) Shop.move(S, 'm1', 1);
  Saga.descend(S, 1);
  const r = S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length);
  Saga.meetRoom(S, r.id, 0);
  const F = Saga.battle(S, false),
    { home } = Saga.placesIn(S, r, r.doors[0]);
  assert.deepEqual(
    F.heroes.map(h => h.kind),
    ids(S),
  );
  assert.deepEqual(
    F.heroes.map(h => [h.x, h.y]),
    [...home].reverse(),
  );
});
test('the page about a person and the inn have buttons for it', async () => {
  const B = await begin();
  await playOn(game(SEED, four, 100));
  B.game.character('m1');
  await frame(2);
  const beside = () => {
    const last = button(b => b.tipKey?.member === 'x2'),
      b = arrow(1) || arrow(-1);
    return b.y >= last.y && b.x >= last.x + last.w && b.x < last.x + last.w + 125;
  };
  assert.ok(see('Change party order') && !arrow(-1) && arrow(1), 'only the way that is free');
  assert.ok(beside(), 'in the row of the portraits');
  await press(1);
  assert.deepEqual(ids(B.S), ['x0', 'm1', 'x1', 'x2']);
  assert.ok(see(/is second in line/), words().join(' | '));
  await key('ArrowRight', { shiftKey: true });
  assert.deepEqual(ids(B.S), ['x0', 'x1', 'm1', 'x2']);
  assert.equal(sheet.id, 'm1', 'the page stays open');
  await key('Escape');
  Town.openPlace('inn');
  await frame(10);
  const p = button(b => b.tipKey?.member === 'm1');
  await click(p.x + 5, p.y + 5);
  assert.ok(see("The party's leader") && see('Change party order') && beside());
  await press(-1);
  await press(-1);
  assert.equal(B.S.party[0].id, 'm1');
  assert.ok(!arrow(-1) && arrow(1));
});

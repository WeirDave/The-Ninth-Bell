// The dice of a fight: a twenty-sided one for each attack, a six-sided one for each side at the start, and how both are shown.
import test from 'node:test';
import assert from 'node:assert/strict';
import { needOf } from '../pixel/rules.js';
import { Fight } from './pixel-four.mjs';
import * as Saga from '../pixel/saga.js';
import * as Skills from '../pixel/skills.js';
import { quickest } from '../pixel/party.js';
import { SEED, game } from './sim/games.mjs';

function atDoor(seed = SEED, classes = ['fighter', 'thief', 'cleric', 'mage']) {
  const S = game(seed, classes);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  S.talk = null;
  S.stage = 'prep';
  return S;
}
/** A fighter beside a guard, with everybody else out of the way. */
function duel(nat = 1) {
  const F = Saga.battle(atDoor(), false),
    u = F.heroes[0],
    t = F.foes[0];
  for (const f of F.foes) if (f !== t) f.dead = 1;
  F.props = {};
  F.surf = {};
  Object.assign(u, { x: 4, y: 4 });
  Object.assign(t, { x: 5, y: 4, hp: 900, max: 900, images: 0 });
  F.heroes.slice(1).forEach((h, i) => {
    h.x = 0;
    h.y = i;
  });
  F.nat = nat;
  F.take();
  return { F, u, t, ab: u.bar[0] };
}

test('the die of an attack hits exactly as often as the percentage says, and hits the same as before it was a die', () => {
  for (let p = 5; p <= 100; p += 5) {
    let n = 0;
    for (let d = 1; d <= 20; d++) if (d >= needOf(p)) n++;
    assert.equal(n * 5, p);
  }
  const a = new Fight({ seed: SEED }),
    b = Fight.from(a.toJSON());
  for (let i = 0; i < 500; i++) {
    const p = 5 + 5 * (i % 19);
    assert.equal(a.d20() >= needOf(p), b.pct(p));
  }
});
test('every number of the die misses or hits as it says, and a natural 20 does double damage', () => {
  for (let d = 1; d <= 20; d++) {
    const { F, u, t, ab } = duel(),
      p = F.odds(u, t, ab).p;
    F.d20 = () => d;
    F.pct = () => false;
    F.strike(u, t, ab);
    const e = F.take().find(q => q.roll);
    assert.deepEqual(e.roll, { n: d, need: needOf(p) });
    assert.equal(e.hit, d >= needOf(p));
    assert.equal(e.k, d === 20 ? 2 : 1);
    assert.equal(t.hp < t.max, e.hit);
  }
  {
    const { F, u, t, ab } = duel(0);
    F.d20 = () => 20;
    F.pct = () => false;
    F.strike(u, t, ab);
    assert.equal(F.take().find(q => q.roll).k, 1, 'not in a fight from before that rule');
  }
  {
    const { F, u, t, ab } = duel();
    t.held = 1;
    F.d20 = () => 20;
    F.pct = () => false;
    F.strike(u, t, ab);
    const e = F.take().find(q => q.e === 'melee');
    assert.equal(e.roll, null, 'nobody rolls against somebody helpless');
    assert.equal(e.k, 1);
  }
});
test('the side with the higher die moves first, Dexterity helps, and the party wins a tie', () => {
  let we = 0,
    they = 0;
  for (let s = 0; s < 120; s++) {
    const S = atDoor(SEED + (s % 10));
    S.enc.seed = s * 7919;
    const F = Saga.battle(S, false),
      at = JSON.stringify(F.units.map(u => [u.x, u.y])),
      q = quickest(S.party);
    F.begin(q);
    const L = F.take(),
      e = L[0];
    assert.equal(e.e, 'first');
    assert.ok(e.we >= 1 && e.we <= 6 && e.they >= 1 && e.they <= 6);
    assert.equal(e.first, e.we + q >= e.they);
    assert.equal(F.round, 1);
    if (!F.over) assert.equal(F.side, 'hero');
    if (e.first) {
      we++;
      assert.equal(JSON.stringify(F.units.map(u => [u.x, u.y])), at);
      assert.equal(L.length, 1);
    } else {
      they++;
      assert.ok(L.length > 1, 'the enemies do something with it');
    }
  }
  assert.ok(we > they && they > 5, `${we} to ${they}`);
});
test('a door that is opened badly lets the enemies move first, and other skills leave it to the dice', () => {
  const seen = {};
  for (const [k, cls] of [
    ['sneak', 'thief'],
    ['oath', 'paladin'],
  ])
    for (let i = 0; i < 40; i++) {
      const S = atDoor(SEED + i, [cls]);
      S.stage = 'skills';
      S.talk = { skills: 1 };
      if (!Skills.attempt(S, k)) continue;
      const e = Saga.battle(S).take()[0],
        ok = Saga.roomOf(S).tries[0].ok;
      (seen[k + ok] ||= []).push([e.sure, e.first].join());
    }
  assert.ok(seen.sneaktrue.every(q => q === 'true,true'));
  assert.ok(seen.sneakfalse.every(q => q === 'true,false'));
  assert.ok(seen.oathtrue.every(q => q.startsWith('false')));
  assert.ok(seen.oathfalse.every(q => q.startsWith('false')));
});
test('a skill that worked at the door takes the enemies by surprise', () => {
  let n = 0;
  for (let i = 0; i < 60; i++) {
    const S = atDoor(SEED + i);
    S.stage = 'skills';
    S.talk = { skills: 1 };
    if (!Skills.attempt(S, 'door') || !Saga.roomOf(S).tries[0].ok) continue;
    n++;
    const F = Saga.battle(S),
      e = F.take()[0];
    assert.ok(e.sure && e.first);
    assert.ok(
      F.foes.some(f => f.prone),
      'and those on the floor are still there',
    );
  }
  assert.ok(n > 10);
});

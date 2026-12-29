// What keeps the second half of the game worth playing: improvements, finds, spells and enemies that grow, and the setting "Enemies".
import test from 'node:test';
import assert from 'node:assert/strict';
import './sim/screen.mjs';
import { KINDS, ODDS } from '../pixel/treasure.js';
import { edgeOf, readStrength, GENTLE, ORDINARY, STRONGER } from '../pixel/danger.js';
import * as Saga from '../pixel/saga.js';
import * as Market from '../pixel/market.js';
import * as Skills from '../pixel/skills.js';
import { Fight, GEAR, PLACES, placeOf, numberOf, about, blastDice, boltsOf, explain } from '../pixel/rules.js';
import { SEED, game } from './sim/games.mjs';

test('the smith goes one step further from the third level, and another from the fifth', () => {
  const S = game(SEED, ['fighter', 'mage'], 5000),
    [m] = S.party,
    best = () => {
      while (Market.forge(S, m.id, 'w'));
      return m.plus.w;
    };
  assert.equal(best(), 3);
  S.deepest = 3;
  assert.equal(best(), 4);
  S.deepest = 5;
  assert.equal(best(), 5);
  assert.equal(Saga.load(JSON.stringify(S)).party[0].plus.w, 5);
  assert.ok(Saga.called(m, 'w').endsWith('+5'));
});
test('a better find is offered to somebody who already has one, and +3 waits for the third level', () => {
  const S = game(SEED, ['fighter', 'cleric']),
    [m] = S.party;
  m.finds = ['cinder'];
  S.depth = 1;
  m.wep = 'broad';
  assert.ok(!Saga.canWear(m, 'sword2'));
  const big = Object.keys(GEAR).filter(k => / \+3$/.test(GEAR[k].n));
  assert.ok(big.length);
  assert.ok(!Saga.mayTurnUp(S).some(k => big.includes(k)));
  S.depth = 3;
  assert.ok(Saga.mayTurnUp(S).some(k => big.includes(k)));
  const k = big.find(k => GEAR[k].arm && Saga.lifts(m, k));
  assert.ok(k);
  const who = Saga.give(S, k);
  assert.deepEqual([who.pack, m.finds], [[k], ['cinder']], 'nobody puts it on by themselves');
  Saga.wear(k, m);
  assert.deepEqual([m.finds, m.pack.includes('cinder')], [[k], true]);
  assert.ok(!Saga.lifts(m, 'cinder'));
});
test('finds are rolled on a table that does not look at the party, and get better further down', () => {
  assert.equal(
    Object.values(KINDS).reduce((a, n) => a + n),
    100,
  );
  for (const L of ODDS)
    assert.equal(
      L.reduce((a, n) => a + n),
      100,
    );
  const S = game(SEED, ['mage', 'mage']),
    mean = [];
  for (let d = 1; d <= 6; d++) {
    S.depth = S.deepest = d;
    const L = Array.from({ length: 1500 }, () => Saga.treasure(S)),
      magic = L.filter(k => GEAR[k].rolled);
    mean.push(magic.reduce((a, k) => a + numberOf(k), 0) / magic.length);
    assert.ok(new Set(L).size > 60);
    assert.ok(
      L.some(k => !S.party.some(m => Saga.fits(k, m))),
      'some of it is for others',
    );
    assert.ok(d > 2 || L.every(k => numberOf(k) < 3));
    for (const p of PLACES)
      assert.ok(
        L.some(k => placeOf(k) === p),
        `${p} on level ${d}`,
      );
  }
  for (let d = 1; d < 6; d++) assert.ok(mean[d] > mean[d - 1]);
  // There is only one of what has a name of its own.
  S.party[1].pack = ['cinder'];
  assert.ok(!Saga.mayTurnUp(S).includes('cinder'));
  assert.ok(!Saga.treasure(S, 1, ['ring']).includes('cinder'));
});
test('a find is only what its name says, and the smith makes that very thing better', () => {
  const S = game(SEED, ['fighter', 'mage'], 5000),
    [m] = S.party;
  S.stage = 'town';
  m.wep = 'sword';
  m.plus = { w: 3, a: 2 };
  m.shot = 0;
  const bare = Saga.full({ ...m, plus: { w: 0, a: 0 } });
  m.pack = ['axe+1', 'plate+1'];
  assert.ok(Market.equip(S, m.id, 0));
  assert.deepEqual(
    [m.wep, m.finds, m.pack.at(-1)],
    ['axe', ['axe+1'], { k: 'sword', plus: 3, shot: 0 }],
    'the old one goes into the bag as it is',
  );
  assert.equal(Saga.full(m).hit, bare.hit + 1);
  assert.equal(Saga.called(m, 'w'), 'Battle Axe +1');
  assert.ok(Market.equip(S, m.id, 0));
  assert.equal(Saga.full(m).ac, bare.ac - 1);
  const gold = S.gold;
  assert.ok(Market.forge(S, m.id, 'w'));
  assert.deepEqual([m.finds.includes('axe+2'), gold - S.gold], [true, 70]);
  while (Market.forge(S, m.id, 'w'));
  assert.equal(Saga.called(m, 'w'), 'Battle Axe +3', 'up to the same limit');
  while (Market.canUndo(S)) assert.ok(Market.undo(S));
  assert.deepEqual([m.wep, m.plus, m.finds], ['sword', { w: 3, a: 2 }, []]);
  // What has a name of its own stays as it is.
  m.pack = ['cinder'];
  assert.ok(Market.equip(S, m.id, 0));
  assert.equal(Market.forge(S, m.id, 'w'), false);
  // Changing weapons does not fill a quiver.
  m.pack = ['bow+1', 'sling+1'];
  assert.ok(Market.equip(S, m.id, 0));
  m.shot = 7;
  assert.ok(Market.equip(S, m.id, 0));
  assert.equal(m.shot, 0);
  assert.ok(Market.equip(S, m.id, m.pack.indexOf('bow+1')));
  assert.equal(m.shot, 7);
  // Before version 4.59.0 a magic weapon lay over the ordinary one.
  const old = JSON.parse(JSON.stringify(S));
  Object.assign(old.party[0], { wep: 'great', plus: { w: 2, a: 0 }, finds: ['cinder'], pack: [] });
  const T = Saga.load(JSON.stringify(old)).party[0];
  assert.deepEqual([T.wep, T.plus.w, T.finds, T.pack], ['broad', 0, ['cinder'], [{ k: 'great', plus: 2, shot: 7 }]]);
});
test('Fireball and Magic Missile grow with the level, and an old saved fight keeps its numbers', () => {
  for (let l = 2; l < 9; l++) {
    assert.ok(blastDice({ lv: l }) >= blastDice({ lv: l - 1 }));
    assert.ok(boltsOf({ lv: l }) >= boltsOf({ lv: l - 1 }));
  }
  assert.ok(blastDice({ lv: 8 }) > blastDice({ lv: 1 }));
  assert.equal(blastDice({}), 5);
  assert.equal(boltsOf({}), 3);
  assert.equal(boltsOf({ lv: 8, tal: ['bolts'] }), 7);
  assert.match(about({ name: 'A', lv: 8, tal: ['sculpt'] }, 'fireball'), /^7d6/);
  assert.match(explain({ name: 'A', lv: 8 }, 'fireball'), /7 to 42 damage \(7d6\)/);
  assert.match(explain({ name: 'A', lv: 4 }, 'missile'), /^Four/);
});
test('somebody alone has it no easier: they meet every enemy of a room, at least as strong as for four people', () => {
  const meet = L => {
    const S = game(SEED, L);
    S.tough = STRONGER;
    Saga.descend(S, 2);
    S.stage = 'walk';
    const r = S.levels[2].rooms.find(q => q.kind === 'boss'),
      n = r.pack.length;
    Skills.stopAt(S, r.id, 0);
    Skills.leaveDoor(S);
    Saga.meetRoom(S, r.id, 0);
    S.talk = null;
    assert.equal(r.pack.length, n);
    return Saga.battle(S, false).foes.map(f => [f.max, f.hit, f.dmg]);
  };
  const one = meet(['fighter']),
    four = meet(['fighter', 'thief', 'cleric', 'mage']);
  assert.equal(one.length, four.length);
  one.forEach((f, i) => f.forEach((n, j) => assert.ok(n >= four[i][j])));
  assert.ok(one[0][0] > meet(['fighter', 'thief'])[0][0]);
});
test('no level is a wall for a full party, and somebody alone meets more than four people do', () => {
  for (let d = 1; d < 7; d++) {
    const four = edgeOf(ORDINARY, d, 4),
      lone = edgeOf(ORDINARY, d, 4, true);
    for (const [a, b] of [
      [four, lone],
      [four.boss, lone.boss],
    ])
      for (const k of ['hp', 'hit', 'dmg']) assert.ok(b[k] >= a[k], `${k} on level ${d}`);
    if (d > 2) assert.ok(four.dmg - edgeOf(ORDINARY, d - 1, 4).dmg <= 1, `level ${d} is one step harder and not three`);
    if (d > 2) assert.ok(lone.dmg > four.dmg);
    assert.ok(edgeOf(ORDINARY, d, 3).boss.doom <= four.boss.doom);
  }
  const S = game(SEED, ['fighter', 'thief', 'cleric', 'mage']);
  Saga.descend(S, 5);
  Saga.meetRoom(S, S.levels[5].rooms.find(q => q.kind === 'crypt').id, 0);
  S.talk = null;
  const dmg = () => Saga.battle(S, false).foes[0].dmg[2],
    all = dmg();
  for (const m of S.party.slice(1)) m.hp = 0;
  assert.ok(dmg() > all, 'the last one alive has it harder, not easier');
});
test('the last one alive is stopped at the stairs down and at the door of a boss, and can always go home', () => {
  const S = game(SEED, ['fighter', 'thief']);
  Saga.descend(S, 2);
  S.stage = 'walk';
  const L = S.levels[2],
    boss = L.rooms.find(r => r.kind === 'boss'),
    other = L.rooms.find(r => r.kind === 'crypt'),
    down = L.things.find(t => t.k === 'down'),
    at = { x: 3, y: 3, a: 0 };
  assert.ok(!Saga.turnBack(S, boss, at));
  S.party[1].hp = 0;
  assert.ok(Saga.alone(S));
  assert.ok(!Saga.turnBack(S, other, at));
  assert.ok(Saga.turnBack(S, boss, at));
  assert.equal(S.pos, at);
  assert.match(S.says, /alone/);
  assert.equal(Saga.sizeOf(S), 4, 'and the enemies are as strong as for four');
  Saga.meet(S, down.id, true);
  assert.deepEqual([S.depth, S.stage], [2, 'walk']);
  S.party[1].hp = 5;
  Saga.meet(S, down.id, true);
  assert.equal(S.depth, 3);
  S.party[1].hp = 0;
  Saga.meet(S, S.levels[3].things.find(t => t.k === 'up').id, true);
  assert.equal(S.depth, 2, 'up is always open');
});
test('"Enemies: Stronger" gives them more hit points and better aim', () => {
  const S = game(SEED, ['fighter', 'thief', 'cleric', 'mage']);
  Saga.descend(S, 4);
  const r = S.levels[4].rooms.find(q => q.kind === 'crypt');
  Saga.meetRoom(S, r.id, 0);
  S.talk = null;
  const a = Saga.battle(S, false);
  S.tough = 1;
  const b = Saga.battle(S, false);
  assert.ok(b.foes[0].max > a.foes[0].max);
  assert.ok(b.foes[0].hit > a.foes[0].hit);
  assert.equal(Fight.from(JSON.parse(JSON.stringify(b))).foe('skel', 0, 0).hit, b.foes[0].hit, 'also those who come later, after loading');
});
test('the three strengths of enemies: a game from an older version stays as it was, and a small party meets no more than before', () => {
  const plain = edgeOf(GENTLE, 5, 4),
    at = (S, t) => {
      S.tough = t;
      return Saga.battle(S, false).foes[0];
    };
  assert.deepEqual([plain.hp, plain.hit, plain.dmg, plain.keen, plain.boss.hp, plain.boss.doom], [1, 0, 0, 0, 1, 3]);
  for (const t of [ORDINARY, STRONGER])
    for (let d = 1; d < 7; d++) {
      for (const n of [1, 2]) assert.deepEqual(edgeOf(t, d, n), plain);
      for (const k of ['hp', 'hit', 'dmg']) {
        assert.ok(edgeOf(t, d, 4)[k] >= edgeOf(t, d, 3)[k]);
      }
    }
  assert.equal(game(SEED, ['fighter']).tough, ORDINARY);
  assert.deepEqual([true, false, undefined, 0, 1, 2].map(readStrength), [STRONGER, ORDINARY, ORDINARY, GENTLE, STRONGER, ORDINARY]);
  for (const n of [4, 2]) {
    const S = game(SEED, ['fighter', 'thief', 'cleric', 'mage'].slice(0, n));
    Saga.descend(S, 1);
    Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt').id, 0);
    S.talk = null;
    const old = at(S, undefined),
      g = at(S, GENTLE),
      o = at(S, ORDINARY),
      s = at(S, STRONGER);
    assert.deepEqual([old.max, old.hit, old.dmg], [g.max, g.hit, g.dmg]);
    assert.ok(n < 3 ? o.max === g.max : s.dmg[2] > g.dmg[2]);
    assert.equal(Saga.foeHpIn(S, s.kind), s.max, 'as the screen before the fight says');
  }
});
test('the picture of a blow says when the enemy bursts over the party', () => {
  const S = game(SEED, ['fighter', 'thief']);
  Saga.descend(S, 5);
  Saga.meetRoom(S, S.levels[5].rooms.find(q => q.kind === 'crypt').id, 0);
  const F = Saga.battle(S, false),
    u = F.heroes[0];
  F.props = {};
  F.units = F.heroes;
  const c = F.foe('cinder', 5, 4);
  Object.assign(u, { x: 4, y: 4 });
  F.heroes[1].x = 0;
  F.h = F.h.map(r => r.map(() => 0));
  c.hp = 1;
  const D = F.forecast(u, u.bar[0], 5, 4);
  assert.ok(D.ok, D.why);
  assert.match(D.notes[0][0], /^Bursts: \d+/);
  c.hp = 500;
  assert.ok(!F.forecast(u, u.bar[0], 5, 4).notes.some(n => /Bursts/.test(n[0])), 'not when it stays on its feet');
});
test('Haste helps in this round and in the next, and then it is over', () => {
  const S = game(SEED, ['mage', 'fighter']);
  S.party[0].spells = ['haste'];
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt').id, 0);
  const F = Saga.battle(S, false),
    [m, f] = F.heroes;
  F.units = F.heroes;
  const d = F.foe('guard', 10, 9);
  d.hp = d.max = 900;
  Object.assign(m, { x: 1, y: 1 });
  Object.assign(f, { x: 2, y: 1 });
  assert.ok(F.use(m, 'haste', 2, 1));
  assert.equal(f.extra, 1);
  assert.equal(f.quick, 1);
  for (const n of [1, 0]) {
    F.endTurn ? F.endTurn() : F.end();
    assert.equal(f.extra || 0, n);
  }
});
test('the words of a spell say the dice that are thrown', () => {
  assert.match(about({ name: 'A', lv: 8, tal: [] }, 'fireball'), /^7d6/);
  assert.match(about({ name: 'A', lv: 1, tal: [] }, 'bolt'), /^4d6/);
});

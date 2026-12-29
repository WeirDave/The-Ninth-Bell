// Defending, the five saving throws, and enemies that lose their nerve.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Fight, ABIL, FOES, SAVES, saveOf, needOf } from '../pixel/rules.js';
import { CLASSES } from '../pixel/party.js';
import * as Saga from '../pixel/saga.js';
import { play, check } from './pixel-bot.mjs';
import { SEED, ALL, game } from './sim/games.mjs';

/** A fight in the first room of a kind, laid out but not begun, in an empty room. */
function room(kind = 'crypt', classes = ['fighter', 'thief', 'cleric', 'mage'], seed = SEED) {
  const S = game(seed, classes);
  Saga.descend(S, 1);
  Saga.levelAt(S, 2);
  let d = 1;
  if (kind === 'boss') {
    Saga.descend(S, 2);
    d = 2;
  }
  Saga.meetRoom(S, S.levels[d].rooms.find(q => q.kind === kind && q.pack.length).id, 0);
  S.talk = null;
  S.stage = 'prep';
  const F = Saga.battle(S, false);
  F.props = {};
  F.surf = {};
  F.goal = 'slay';
  F.take();
  return { S, F };
}
const fell = (F, n) => {
  for (const f of F.foes.slice(0, n)) f.dead = true;
};

test('everybody can defend, after moving too, and is hit less often until their next turn', () => {
  for (const c of ALL) {
    const { F } = room('crypt', [c]),
      u = F.heroes[0];
    assert.equal(u.bar.at(-1), 'defend', c);
  }
  const { F } = room(),
    u = F.heroes[0],
    f = F.foes[0];
  Object.assign(u, { x: 4, y: 4 });
  Object.assign(f, { x: 5, y: 4, thac0: 10 });
  for (const q of F.foes.slice(1)) q.dead = true;
  F.heroes.slice(1).forEach((h, i) => {
    h.x = 0;
    h.y = i;
  });
  const p = F.odds(f, u, null).p;
  assert.ok(F.move(u, 4, 5));
  assert.ok(F.use(u, 'defend'));
  assert.ok(u.acted);
  Object.assign(u, { y: 4 });
  assert.equal(F.odds(f, u, null).p, p - 20);
  assert.ok(F.tags(u).includes('Defending'));
  F.endTurn();
  assert.ok(!u.guard && !F.tags(u).includes('Defending'));
});
test('Ready and Defend reach the picture at once, so that their sign stands over the head', () => {
  for (const [k, tag] of [
    ['ready', 'Ready'],
    ['defend', 'Defending'],
  ]) {
    const F = new Fight({ seed: 5 }),
      u = F.heroes[0];
    F.take();
    assert.ok(F.use(u, k));
    const e = F.take().at(-1);
    assert.ok(e?.snap.units.find(q => q.id === u.id).tags.includes(tag), k);
  }
});
test('a fight that was saved before anybody could defend gets the button, and the runs of version 2 do not', () => {
  const { F } = room(),
    o = JSON.parse(JSON.stringify(F));
  for (const u of o.units) if (u.bar) u.bar.pop();
  assert.ok(Fight.from(o).heroes.every(u => u.bar.at(-1) === 'defend' && u.bar.filter(k => k === 'defend').length === 1));
  const old = Fight.from(JSON.parse(JSON.stringify(new Fight({ seed: SEED }))));
  assert.ok(old.heroes.every(u => !u.bar.includes('defend')));
});
test('the five saves differ by class, stay within the die, and an enemy has one for all', () => {
  for (const c of ALL)
    for (const k in SAVES)
      for (const sv of [30, CLASSES[c].sv, 85]) {
        const p = saveOf(sv, c, k);
        assert.ok(p >= 5 && p <= 95 && p % 5 === 0, `${c} ${k} ${p}`);
      }
  assert.ok(saveOf(50, 'cleric', 'death') > saveOf(50, 'mage', 'death'));
  assert.ok(saveOf(50, 'mage', 'spell') > saveOf(50, 'fighter', 'spell'));
  assert.equal(saveOf(50, 'fighter+mage', 'rod'), saveOf(50, 'mage', 'rod'), 'the better of two classes');
  for (const k in SAVES) assert.equal(saveOf(FOES.skel.sv, undefined, k), FOES.skel.sv);
});
test('everybody in a blast rolls a die, and what it shows decides', () => {
  const { F } = room(),
    u = F.heroes.find(h => h.cls === 'mage'),
    [a, b] = F.foes;
  for (const f of F.foes.slice(2)) f.dead = true;
  F.heroes.forEach((h, i) => {
    h.x = 0;
    h.y = i;
  });
  Object.assign(a, { x: 6, y: 5, hp: 90, max: 90 });
  Object.assign(b, { x: 7, y: 5, hp: 90, max: 90 });
  const dice = [20, 1];
  F.d20 = () => dice.shift();
  F.roll = () => 20;
  F.blast(
    [
      [6, 5],
      [7, 5],
    ],
    u,
  );
  const L = F.take(),
    e = L.find(q => q.e === 'saves');
  assert.deepEqual(
    e.L.map(q => [q.t, q.n, q.ok]),
    [
      [a.id, 20, true],
      [b.id, 1, false],
    ],
  );
  assert.equal(e.L[0].need, needOf(F.save(a, u)));
  assert.deepEqual([a.hp, b.hp], [80, 70]);
  assert.ok(L.findIndex(q => q.e === 'saves') < L.findIndex(q => q.e === 'dmg'));
});
test('a ghoul, a barrel, frost and a cold grip each ask for the save that belongs to them', () => {
  const asked = (kind, o = {}) => {
    const { F } = room(),
      u = F.heroes[0];
    Object.assign(u, { x: 4, y: 4, hp: 90, max: 90, race: 'human' });
    const f = F.foes[0];
    // Whoever stood there before may have been a ghoul or something cold.
    Object.assign(f, { x: 5, y: 4, para: 0, slow: 0, cold: 0 }, FOES[kind], { hp: 9 }, o);
    F.d20 = () => 19;
    F.strike(f, u, null);
    const e = F.take().find(q => q.e === 'saves');
    return [e?.kind, !!(u.held || u.chill)];
  };
  assert.deepEqual(asked('ghoul'), ['death', false]);
  assert.deepEqual(asked('frost'), ['rod', false]);
  assert.deepEqual(asked('miner'), ['stone', false]);
  assert.deepEqual(asked('skel'), [undefined, false]);
  const { F } = room(),
    u = F.heroes[0];
  Object.assign(u, { x: 4, y: 4 });
  F.props['4,5'] = 'barrel';
  F.explode(4, 5);
  assert.equal(F.take().find(q => q.e === 'saves').kind, 'breath');
});
test('when half of them have fallen, those with less nerve than the dice show run for a door, once', () => {
  const { S, F } = room();
  assert.ok(F.meek);
  F.begin(0, true);
  F.take();
  for (const f of F.foes) f.nerve = 7;
  const n = F.foes.length,
    half = Math.ceil(n / 2);
  fell(F, half - 1);
  F.falter();
  assert.ok(!F.shaken, 'not before half have fallen');
  fell(F, 1);
  F.int = k => k - 1;
  F.falter();
  const e = F.take().find(q => q.e === 'nerve');
  assert.deepEqual([e.a, e.b, e.run, e.stay], [6, 6, n - half, 0]);
  delete F.int;
  for (const h of F.heroes) h.hp = h.max = 900;
  for (let i = 0; i < 20 && !F.over; i++) {
    for (const u of F.foes) assert.ok(F.tags(u).includes('Running away'));
    F.endTurn();
    check(F);
  }
  assert.equal(F.over, 'won');
  const fled = F.units.filter(u => u.fled).length;
  assert.equal(fled, n - half, 'all of them are gone');
  assert.ok(
    F.heroes.every(h => h.hp === 900),
    'and they did not fight',
  );
  S.stage = 'fight';
  Saga.won(S, F);
  assert.equal(S.haul.fled, fled);
  assert.equal(S.haul.slain, half);
  assert.ok(Saga.roomOf(S).cleared);
});
test('nobody runs who has nothing to fear, who guards a vault or who stands beside a master', () => {
  {
    const { F } = room();
    F.begin(0, true);
    for (const f of F.foes) delete f.nerve;
    fell(F, Math.ceil(F.foes.length / 2));
    F.take();
    F.falter();
    assert.equal(F.take().length, 0);
  }
  {
    const { F } = room('boss');
    assert.ok(!F.meek);
  }
  {
    const S = game(SEED, ['fighter']);
    for (let d = 1; d < 5; d++) {
      Saga.descend(S, d);
      const r = S.levels[d].rooms.find(q => q.kind === 'vault');
      if (!r) continue;
      Saga.meetRoom(S, r.id, 0);
      assert.ok(!Saga.battle(S, false).meek);
      return;
    }
    assert.fail('no vault');
  }
});
test('whoever cannot get out turns round and fights', () => {
  const { F } = room(),
    f = F.foes[0],
    u = F.heroes[0];
  for (const q of F.foes.slice(1)) q.dead = true;
  F.heroes.slice(1).forEach((h, i) => {
    h.x = 10;
    h.y = i;
  });
  F.ways = [[-1, 9]];
  F.door = [0, 9];
  Object.assign(f, { x: 5, y: 0, broken: 1, range: 0, swings: 3, mv: 4, left: 4 });
  for (const p of [
    [4, 0],
    [4, 1],
    [5, 1],
    [6, 1],
  ])
    F.props[p] = 'tombx';
  Object.assign(u, { x: 6, y: 0 });
  assert.equal(F.runaway(f), false);
  F.foeTurn(f);
  assert.ok(F.take().some(q => q.e === 'melee'));
});
test('fights with enemies that run are still finished', () => {
  let ran = 0;
  for (let i = 0; i < 24; i++) {
    const { F } = room('crypt', ['fighter', 'cleric', 'thief', 'mage'], SEED + i);
    F.begin(0, true);
    play(F);
    assert.ok(F.over, `fight ${i}`);
    ran += F.units.filter(u => u.fled).length;
  }
  assert.ok(ran > 0);
});
test('the dice for the nerve show what they are rolled against, kind by kind', () => {
  const { F } = room(),
    [a, b, c] = F.foes;
  F.foe('skel', 10, 9);
  F.begin(0, true);
  assert.ok(F.foes.length > 3);
  for (const f of F.foes) if (![a, b, c].includes(f)) f.dead = true;
  Object.assign(a, { name: 'Ghoul', nerve: 8 });
  Object.assign(b, { name: 'Grave Rat', nerve: 5 });
  Object.assign(c, { name: 'Skeleton', nerve: undefined });
  F.band = 1;
  F.take();
  const dice = [1, 3];
  F.int = () => dice.shift();
  F.falter();
  const e = F.take().find(q => q.e === 'nerve');
  assert.deepEqual(e.who, [
    { name: 'Ghoul', nerve: 8, of: 1, run: false },
    { name: 'Grave Rat', nerve: 5, of: 1, run: true },
    { name: 'Skeleton', nerve: 0, of: 1, run: false },
  ]);
});

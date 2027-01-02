// The potions that Pell sells besides the one that heals: what they do in a fight, how they are bought, and that they are kept and travel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ABIL, diceOf } from '../pixel/rules.js';
import { BREWS, brewsIn } from '../pixel/brews.js';
import { POTIONS } from '../src/items.js';
import * as Saga from '../pixel/saga.js';
import * as Shop from '../pixel/market.js';
import * as J from '../pixel/journey.js';
import { suggest } from '../pixel/advise.js';
import { Fight } from './pixel-four.mjs';
import { game } from './sim/games.mjs';

const KINDS = Object.keys(BREWS),
  all = n => Object.fromEntries(KINDS.map(k => [k, n]));
/** A fight in an empty room, with everybody in a row and one enemy far away. */
const fight = (brews = all(1), foe = 'skel') => {
  const S = game(1, ['fighter', 'thief', 'cleric', 'mage'], 100);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  S.talk = null;
  S.brews = brews;
  const F = Saga.battle(S);
  F.units = F.units.filter(u => u.side === 'hero');
  F.props = {};
  F.surf = {};
  F.h = F.h.map(r => r.map(() => 0));
  F.goal = 'slay';
  F.side = 'hero';
  F.nat = 0;
  F.heroes.forEach((h, i) => {
    h.race = 'human';
    h.hp = h.max;
    h.x = 2;
    h.y = 2 + i;
    h.acted = h.passed = false;
    h.held = 0;
    h.left = h.mv;
  });
  const f = F.foe(foe, 10, 9);
  F.take();
  return { S, F, f, u: F.heroes[0], v: F.heroes[1] };
};
const town = (gold = 1000) => {
  const S = game(3, ['fighter', 'cleric'], 0);
  Object.assign(S, { stage: 'town', gold, deepest: 3 });
  Shop.settle(S);
  return S;
};

test('every potion of the 3D version is in this one, at a price in proportion', () => {
  assert.deepEqual(KINDS.map(k => BREWS[k].there).sort(), Object.keys(POTIONS).filter(k => k !== 'heal').sort()); // prettier-ignore
  for (const k of KINDS) {
    const rate = POTIONS[BREWS[k].there].price / BREWS[k].price;
    assert.ok(rate > 2.2 && rate < 2.6, `${k}: ${rate}`);
    assert.equal(ABIL[k], BREWS[k]);
  }
});
test('a potion takes an action and is used up, and nobody can drink what there is none of', () => {
  const { F, u } = fight({ giant: 1 });
  assert.deepEqual(F.carried, ['giant']);
  assert.equal(F.blocked(u, 'speed'), 'None left');
  assert.ok(F.use(u, 'giant', u.x, u.y));
  assert.ok(u.acted);
  assert.deepEqual(F.brews, {});
  assert.deepEqual(F.carried, []);
  assert.ok(!F.use(F.heroes[1], 'giant', 2, 3));
});
test('Strong Healing heals more, and gets the fallen up', () => {
  const { F, u, v } = fight();
  F.hurt(v, 999);
  assert.ok(v.down);
  assert.ok(!F.forecast(u, 'giant', v.x, v.y).ok, 'the others do not work on the fallen');
  assert.ok(F.use(u, 'xheal', v.x, v.y));
  assert.ok(!v.down && v.hp >= Math.min(12, v.max) && v.hp <= 30);
});
test('Great Strength makes blows from close by better, and nothing else', () => {
  const { F, u, f } = fight(),
    own = u.arms.near,
    far = { ...u, arms: { ...u.arms } };
  f.x = 3;
  f.y = 2;
  const p = F.odds(u, f, own).p,
    n = diceOf(u, own)[2],
    missile = diceOf(far, 'ember')[2];
  assert.ok(F.use(u, 'giant', u.x, u.y));
  assert.equal(F.odds(u, f, own).p, Math.min(95, p + 10));
  assert.equal(diceOf(u, own)[2], n + 5);
  assert.equal(diceOf({ ...far, mighty: 1 }, 'ember')[2], missile);
  assert.ok(F.tags(u).includes('Great Strength'));
  assert.ok(!F.forecast(F.heroes[1], 'giant', u.x, u.y).ok, 'not twice');
});
test('Speed lets somebody act twice for three rounds', () => {
  const { F, u } = fight();
  assert.ok(F.use(u, 'speed', u.x, u.y));
  let n = 0;
  const L = [];
  for (let round = 0; round < 4; round++) {
    n = round ? 0 : 1;
    while (!u.acted) {
      F.use(u, 'defend', u.x, u.y);
      n++;
    }
    L.push(n);
    F.foes[0].asleep = 9;
    F.endTurn();
  }
  assert.deepEqual(L, [2, 2, 2, 1]);
});
test('Invisibility lasts until an attack', () => {
  const { F, u, f } = fight();
  assert.ok(F.use(u, 'invis', u.x, u.y));
  assert.equal(u.hidden, 2);
  f.x = 3;
  f.y = 2;
  u.acted = false;
  assert.ok(F.use(u, u.arms.near, f.x, f.y));
  assert.equal(u.hidden, 0);
});
test('an antidote gives the turn back to whoever is paralysed, and no touch paralyses them again', () => {
  const { F, u, v, f } = fight({ antidote: 1 }, 'ghoul');
  Object.assign(v, { held: 1, acted: true, left: 0 });
  assert.ok(F.use(u, 'antidote', v.x, v.y));
  assert.ok(!v.held && !v.acted && v.left === v.mv);
  assert.ok(f.para);
  const touched = q => {
    let n = 0;
    for (let i = 0; i < 60; i++) {
      Object.assign(q, { hp: 999, max: 999, held: 0, ac: 10 });
      F.strike(f, q, 'attack');
      n += q.held ? 1 : 0;
    }
    return n;
  };
  assert.equal(touched(v), 0);
  assert.ok(touched(u) > 0);
});
test('an antidote gives back the steps that a cold touch has taken', () => {
  const { F, u } = fight({ antidote: 1 });
  u.chill = 1;
  F.foes[0].asleep = 9;
  F.endTurn();
  assert.equal(u.left, Math.ceil(u.mv / 2));
  assert.ok(F.use(u, 'antidote', u.x, u.y));
  assert.equal(u.left, u.mv);
});
test('Fire Resistance halves the damage of fire, and of nothing else', () => {
  const { F, u } = fight();
  assert.ok(F.use(u, 'fireward', u.x, u.y));
  const n = u.hp;
  F.hurt(u, 7, 'fire');
  assert.equal(u.hp, n - 4);
  F.hurt(u, 3);
  assert.equal(u.hp, n - 7);
});
test('burning oil makes a weapon burn, and a burned wound of Old Marrow stays open', () => {
  const { F, u, f } = fight({ flameoil: 2 }, 'marrow');
  f.x = 3;
  f.y = 2;
  f.hp = f.max = 9999;
  f.ac = 20;
  assert.ok(F.use(u, 'flameoil', u.x, u.y));
  assert.ok(F.tags(u).includes('Burning weapon'));
  assert.ok(!F.forecast(F.heroes[1], 'flameoil', u.x, u.y).ok, 'not twice');
  const fire = [],
    hurt = F.hurt.bind(F);
  F.hurt = (t, n, kind, ...q) => {
    if (kind === 'fire') fire.push(n);
    return hurt(t, n, kind, ...q);
  };
  for (let i = 0; i < 80; i++) F.strike(u, f, u.arms.near);
  assert.ok(fire.length > 20 && fire.every(n => n >= 1 && n <= 4), String(fire));
  assert.ok(f.burned >= 3);
  assert.ok(!Shop.brewsFor({ ...town(), deepest: 2 }).includes('flameoil'));
});
test('Pell sells them, a step can be taken back, and an extra rule keeps them away', () => {
  const S = town();
  assert.deepEqual(Shop.brewsFor(S), KINDS);
  assert.ok(!Shop.brewsFor({ ...S, deepest: 0 }).includes('invis'));
  const c = Shop.brewCost(S, 'speed');
  assert.ok(Shop.buyBrew(S, S.party[0].id, 'speed') && Shop.buyBrew(S, S.party[0].id, 'speed') && Shop.buyBrew(S, S.party[0].id, 'xheal'));
  assert.deepEqual(S.brews, { xheal: 1, speed: 2 });
  assert.ok(Saga.load(JSON.stringify(S)).deals.length === 3, 'the steps are sound');
  assert.ok(Shop.undo(S) && Shop.undo(S));
  assert.deepEqual(S.brews, { speed: 1 });
  assert.ok(Shop.undo(S));
  assert.equal(S.brews, undefined);
  assert.equal(S.gold, 1000);
  S.gold = c - 1;
  assert.ok(!Shop.buyBrew(S, S.party[0].id, 'speed'));
  Object.assign(S, { gold: 999, extra: ['potion'] });
  assert.ok(!Shop.buyBrew(S, S.party[0].id, 'speed'));
});
test('what is drunk in a fight is gone afterwards, and in the halls a strong one is only drunk if there is no other', () => {
  const { S, F, u } = fight({ speed: 1, xheal: 1 });
  assert.ok(F.use(u, 'speed', u.x, u.y));
  for (const f of F.foes) f.dead = true;
  F.over = 'won';
  S.stage = 'fight';
  S.fight = F;
  Saga.won(S, F);
  assert.deepEqual(S.brews, { xheal: 1 });
  const T = game(1, ['fighter'], 100);
  Saga.descend(T, 1);
  Object.assign(T, { stage: 'walk', potions: 1, brews: { xheal: 1 } });
  T.party[0].hp = 1;
  assert.ok(Saga.drink(T));
  assert.deepEqual([T.potions, T.brews], [0, { xheal: 1 }]);
  T.party[0].hp = 1;
  assert.ok(Saga.drink(T));
  assert.deepEqual([T.potions, T.brews], [0, undefined]);
  assert.ok(!Saga.drink(T));
});
test('a game or a fight from before there were any still loads, and nonsense is left out', () => {
  const { S, F } = fight(null);
  S.stage = 'fight';
  S.fight = JSON.parse(JSON.stringify(F));
  delete S.fight.brews;
  delete S.brews;
  const T = Saga.load(JSON.stringify(S));
  assert.ok(T && T.stage === 'fight');
  assert.deepEqual(Fight.from(T.fight).carried, []);
  assert.deepEqual(brewsIn({ speed: 2.7, giant: -1, xheal: 'x', other: 3, constructor: 2 }), { speed: 2 });
  assert.deepEqual(brewsIn(null), {});
  const Q = town();
  Q.brews = { speed: 'many', antidote: 2 };
  assert.deepEqual(Saga.load(JSON.stringify(Q)).brews, { antidote: 2 });
});
test('they are in the record that travels to the other version', () => {
  const S = town();
  S.brews = all(2);
  const R = J.read(JSON.stringify(J.depart(S)));
  assert.deepEqual(R.brews, all(2));
  assert.deepEqual(J.arrive(R, null, 1).brews, all(2));
  delete R.brews;
  assert.deepEqual(J.read(R).brews, {}, 'a record from before there were any');
});
test('the suggested move gives an antidote to somebody who is paralysed', () => {
  const { F, u, v, f } = fight({ antidote: 1 }, 'ghoul');
  Object.assign(v, { held: 1, acted: true, left: 0 });
  Object.assign(f, { x: 9, y: 9 });
  const s = suggest(F, u);
  assert.match(s.what, /antidote/i, s.what);
});

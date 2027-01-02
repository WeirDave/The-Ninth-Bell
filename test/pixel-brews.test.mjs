// The potions that Pell sells besides the one that heals: what they do in a fight, how they are bought, and that they are kept and travel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ABIL, diceOf, handing } from '../pixel/rules.js';
import { BREWS, brewsIn } from '../pixel/brews.js';
import { POTIONS } from '../src/items.js';
import * as Saga from '../pixel/saga.js';
import * as Shop from '../pixel/market.js';
import * as J from '../pixel/journey.js';
import { has, put, tally } from '../pixel/goods.js';
import { isA } from '../pixel/classes.js';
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
    // Oil is used up with one throw here, and there it burns for a whole fight.
    assert.ok(k === 'flameoil' ? rate > 2.6 : rate > 2.2 && rate < 2.6, `${k}: ${rate}`);
    assert.equal(ABIL[k], BREWS[k]);
  }
});
test('a potion takes an action and is used up, and nobody can drink what there is none of', () => {
  const { F, u } = fight({ giant: 1 });
  assert.deepEqual(F.carried(u), ['giant']);
  assert.equal(F.blocked(u, 'speed'), 'None left');
  assert.ok(F.use(u, 'giant', u.x, u.y));
  assert.ok(u.acted);
  assert.deepEqual(F.brews, {});
  assert.deepEqual(F.carried(u), []);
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
test('burning oil is thrown: Dexterity decides, whoever is good at throwing hits more often, and armour matters little', () => {
  const { F, u, v, f } = fight({ flameoil: 2 }, 'skel');
  Object.assign(f, { x: 5, y: 2, ac: 7 });
  const p = (q, o = {}) => F.aim({ ...q, ...o }, f).p;
  assert.equal(p(u, { dex: 10 }), 60);
  assert.equal(p(u, { dex: 16 }), 75);
  assert.equal(p(u, { dex: 16, thac0: 1, hit: 9 }), 75, 'skill with weapons is no help');
  assert.ok(isA(v, 'thief') && p(v, { dex: 16 }) === 85);
  f.ac = 0;
  assert.equal(p(u, { dex: 10 }), 55);
  assert.ok(!F.forecast(u, 'flameoil', 9, 2).ok, 'too far');
  assert.equal(F.blocked(v, 'flameoil'), 'None left', 'somebody else has it');
  assert.ok(!Shop.brewsFor({ ...town(), deepest: 2 }).includes('flameoil'));
});
test('a flask that hits burns its target and a little what stands beside it, and one that misses burns whoever is there', () => {
  const { F, u, v, f } = fight({ flameoil: 999 }, 'marrow');
  Object.assign(f, { x: 4, y: 4, hp: 99999, max: 99999 });
  Object.assign(u, { x: 1, y: 4, dex: 10 });
  const seen = { hit: [], beside: [], friend: 0, missed: 0 };
  for (let i = 0; i < 200; i++) {
    Object.assign(v, { x: 5, y: 4, hp: 999, max: 999 });
    Object.assign(u, { acted: false, hp: 99, max: 99 });
    for (const q of F.heroes.slice(2)) Object.assign(q, { x: 0, y: 9 - F.heroes.indexOf(q) });
    F.take();
    f.burned = 0;
    assert.ok(F.use(u, 'flameoil', f.x, f.y));
    const L = F.take(),
      d = L.filter(e => e.e === 'dmg'),
      shot = L.find(e => e.e === 'shot'),
      at = q => d.find(e => e.t === q.id)?.n;
    if (shot.to[0] === 4 && shot.to[1] === 4) {
      seen.hit.push(at(f));
      seen.beside.push(at(v));
      assert.equal(f.burned, f.sear, 'his wounds stay open');
    } else {
      seen.missed++;
      if (shot.to[0] === 5 && shot.to[1] === 4) seen.friend = Math.max(seen.friend, at(v));
    }
  }
  assert.ok(seen.hit.every(n => n >= 2 && n <= 12) && Math.max(...seen.hit) > 8);
  assert.ok(seen.beside.every(n => n >= 1 && n <= 3));
  assert.ok(seen.missed > 40 && seen.missed < 130, String(seen.missed));
  assert.ok(seen.friend > 3, 'a friend stood where it broke');
  assert.equal(has(u, 'flameoil'), 799);
});
test('everybody carries their own: nobody can use what somebody else has, and it is gone from the right bag afterwards', () => {
  const { S, F, u, v } = fight(null);
  delete u.goods;
  u.goods = { potion: 1 };
  v.goods = { potion: 2, speed: 1 };
  assert.deepEqual([F.carried(u), F.carried(v)], [[], ['speed']]);
  assert.ok(!F.use(u, 'speed', u.x, u.y));
  const c = F.heroes[2];
  delete c.goods;
  c.hp = 1;
  assert.equal(F.blocked(c, 'potion'), 'Carries no potions');
  c.x = v.x + 1;
  assert.ok(F.use(v, 'potion', c.x, c.y), 'giving one to a neighbour to drink works as before');
  const A = S.party.find(m => m.id === u.kind),
    B = S.party.find(m => m.id === v.kind);
  put(A, 'potion', -9);
  put(A, 'potion', 1);
  Object.assign(B, { goods: { potion: 2, speed: 1, camp: 1 } });
  tally(S);
  for (const f of F.foes) f.dead = true;
  F.over = 'won';
  Saga.won(S, F);
  assert.deepEqual([A.goods, B.goods], [{ potion: 1 }, { potion: 1, speed: 1, camp: 1 }]);
  assert.deepEqual([S.potions, S.brews, S.camps], [2, { speed: 1 }, 1]);
});
test('a bottle is handed to a neighbour, who keeps it: without an action, once in a turn, and not to the fallen', () => {
  const { S, F, u, v } = fight({ potion: 2, flameoil: 2 }),
    w = F.heroes[2],
    oil = handing('flameoil'),
    had = u.goods.flameoil;
  assert.equal(F.forecast(u, oil, u.x, u.y).ok, false, 'not to oneself');
  assert.equal(F.forecast(u, oil, w.x, w.y).why, 'Not beside you');
  F.hurt(v, 999);
  assert.ok(!F.forecast(u, oil, v.x, v.y).ok);
  assert.ok(F.use(u, 'potion', v.x, v.y));
  assert.ok(!v.down && u.acted);
  v.held = 1;
  assert.equal(F.forecast(u, oil, v.x, v.y).why, 'Paralysed');
  v.held = 0;
  // After the action as well, and whoever is not hurt can have a healing potion.
  v.hp = v.max;
  assert.ok(F.use(u, oil, v.x, v.y));
  assert.deepEqual([has(u, 'flameoil'), has(v, 'flameoil')], [had - 1, 1]);
  assert.equal(F.blocked(u, oil), 'Once in a turn');
  assert.equal(F.blocked(u, handing('potion')), 'Once in a turn');
  assert.ok(F.blocked(v, handing('potion')), 'None left');
  // The next round it goes on, also in a fight that was kept.
  const G = Fight.from(JSON.parse(JSON.stringify(F)));
  G.fresh(G.heroes[0]);
  assert.ok(G.use(G.heroes[0], handing('potion'), v.x, v.y));
  assert.ok(!G.heroes[0].acted);
  assert.equal(has(G.heroes[1], 'potion'), 1);
  // It is still theirs when the fight is over.
  F.heroes.forEach(h => (h.hp = Math.max(1, h.hp)));
  Saga.won(S, F);
  assert.equal(
    has(
      S.party.find(m => m.id === v.kind),
      'flameoil',
    ),
    1,
  );
});
test('goods are given one by one or all at once, sold for half, and taken back; whoever leaves leaves them behind', () => {
  const S = town(),
    [a, b] = S.party;
  a.goods = { potion: 5 };
  delete b.goods;
  tally(S);
  const bags = () => [S.party.map(m => [m.goods, m.pack?.length || 0]), S.gold],
    was = bags();
  assert.ok(Shop.giveGood(S, a.id, 'potion', b.id) && Shop.giveGood(S, a.id, 'potion', b.id, 3));
  assert.deepEqual([has(a, 'potion'), has(b, 'potion'), S.potions], [1, 4, 5]);
  assert.ok(!Shop.giveGood(S, a.id, 'potion', b.id, 2), 'not more than there is');
  assert.ok(Shop.sellGood(S, b.id, 'potion', 2));
  assert.deepEqual([S.gold, S.potions], [1024, 3]);
  assert.ok(Shop.buyPotion(S, b.id, 3) && Shop.buyCamp(S, b.id) && Shop.buyWeapon(S, b.id, 'mace', 2));
  assert.deepEqual([has(b, 'potion'), has(b, 'camp'), b.pack.length], [5, 1, 2]);
  assert.ok(!Shop.buyPotion(S, b.id, 1000) && !Shop.buyPotion(S, b.id, 0));
  while (Shop.undo(S));
  assert.deepEqual(bags(), was);
  assert.ok(Shop.giveGood(S, a.id, 'potion', b.id, 5));
  assert.ok(Shop.dismiss(S, b.id));
  assert.equal(has(a, 'potion'), 5);
  assert.equal(b.goods, undefined);
});
test('thrown weapons all come back after a victory, and stay behind when the party is carried home', () => {
  const end = (wep, won) => {
    const { S, F } = fight(null),
      h = F.heroes[1],
      m = S.party.find(q => q.id === h.kind);
    m.shot = 0;
    Object.assign(h, { quiver: 8, shots: 2, arms: { ...h.arms, far: wep } });
    if (won) {
      for (const f of F.foes) f.dead = true;
      F.over = 'won';
      Saga.won(S, F);
    } else {
      S.stage = 'fight';
      Saga.lose(S, F);
      assert.ok(Saga.carried(S));
    }
    return m.shot;
  };
  for (const k of ['knives', 'darts', 'knife', 'javelins']) assert.deepEqual([end(k, true), end(k, false)], [0, 6], k);
  for (const k of ['bow', 'crossbow', 'sling', 'blowgun']) assert.deepEqual([end(k, true), end(k, false)], [3, 3], k);
});
test('Pell sells them, a step can be taken back, and an extra rule keeps them away', () => {
  const S = town();
  assert.deepEqual(Shop.brewsFor(S), KINDS);
  assert.ok(!Shop.brewsFor({ ...S, deepest: 0 }).includes('invis'));
  const c = Shop.brewCost(S, 'speed'),
    { id } = S.party[1];
  assert.ok(Shop.buyBrew(S, id, 'speed') && Shop.buyBrew(S, id, 'speed') && Shop.buyBrew(S, id, 'xheal'));
  assert.deepEqual(S.brews, { xheal: 1, speed: 2 });
  assert.ok(Saga.load(JSON.stringify(S)).deals.length === 3, 'the steps are sound');
  assert.ok(Shop.undo(S) && Shop.undo(S));
  assert.deepEqual(S.brews, { speed: 1 });
  assert.ok(Shop.undo(S));
  assert.equal(S.brews, undefined);
  assert.equal(S.gold, 1000);
  S.gold = c - 1;
  assert.ok(!Shop.buyBrew(S, id, 'speed'));
  Object.assign(S, { gold: 999, extra: ['potion'] });
  assert.ok(!Shop.buyBrew(S, id, 'speed'));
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
  delete S.brews;
  const T = Saga.load(JSON.stringify(S));
  assert.ok(T && T.stage === 'fight');
  assert.deepEqual(Fight.from(T.fight).brews, {});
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
test('the suggested move throws oil at Old Marrow, and not at an enemy whose wounds stay open', () => {
  for (const [foe, hp, yes] of [
    ['marrow', 120, true],
    ['guard', 20, false],
  ]) {
    const { F, u, f } = fight({ flameoil: 1 }, foe);
    Object.assign(f, { x: 5, y: 2, hp });
    for (const h of F.heroes.slice(1)) h.x = 0;
    const s = suggest(F, u);
    assert.equal(s.ab === 'flameoil', yes, s.what);
    if (yes) assert.match(s.what, /throw a Flask of Burning Oil at Old Marrow/i);
  }
});
test('the bags of an older game are filled from its totals, and the other version cannot mix them up', () => {
  const S = town();
  for (const m of S.party) delete m.goods;
  Object.assign(S, { potions: 4, brews: { speed: 1 }, camps: 2 });
  const T = Saga.load(JSON.stringify(S));
  assert.deepEqual(
    T.party.map(m => m.goods),
    [{ potion: 4, speed: 1, camp: 2 }, undefined],
  );
  assert.ok(Shop.giveGood(T, T.party[0].id, 'potion', T.party[1].id, 2));
  const R = J.read(JSON.stringify(J.depart(T)));
  // One has been drunk and two others found on the way.
  Object.assign(R, { from: '3d', potions: 3, brews: { speed: 1, antidote: 2 } });
  const B = J.arrive(R, T);
  assert.deepEqual([B.potions, B.brews, B.camps], [3, { speed: 1, antidote: 2 }, 2]);
  assert.deepEqual(
    B.party.map(m => m.goods?.potion),
    [1, 2],
  );
  assert.equal(has(B.party[0], 'antidote'), 2);
});

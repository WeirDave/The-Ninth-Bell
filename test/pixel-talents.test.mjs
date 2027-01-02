// What somebody can learn has to be possible: with the weapon in their hands, under their vows, and in a game that was saved before the tree changed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Fight, about } from '../pixel/rules.js';
import { TREE, TALENTS, cost, renew, before } from '../pixel/talents.js';
import * as P from '../pixel/party.js';
import * as Saga from '../pixel/saga.js';
import { kitOf, armsOf } from '../pixel/weapons.js';

const AB = { str: 16, dex: 15, con: 15, int: 13, wis: 16, cha: 10 };
const game = (cls, wep, talents, race = 'halfelf') => {
  const S = Saga.newGame(5, P.makeMember({ name: 'Rowan', cls, race, ab: AB, wep }));
  S.party[0].talents = talents;
  return S;
};
const fight = (cls, wep, talents) => {
  const S = game(cls, wep, talents),
    room = {
      h: Array.from({ length: 10 }, () => Array(11).fill(0)),
      props: {},
      bell: { x: 10, y: 0 },
      home: [[4, 5]],
      lairs: [[5, 5]],
      door: [0, 0],
    };
  const m = S.party[0],
    F = Saga.full(m);
  const f = new Fight({ seed: 1, goal: 'slay', pack: ['prior'], room, party: [ready(m, F)] });
  f.pct = () => true;
  return [f, f.heroes[0], f.foes[0]];
};
const ready = (m, F) => ({
  kind: m.id,
  name: m.name,
  cls: m.cls,
  hp: F.max,
  max: F.max,
  ac: F.ac,
  thac0: F.thac0,
  mv: F.mv,
  sv: F.sv,
  hit: F.hit,
  plus: F.dmg,
  pow: F.pow,
  kit: kitOf(m.cls, m.wep),
  arms: armsOf(m.cls, m.wep),
  spells: [],
  tal: m.talents,
  finds: [],
});

test('Two Blades needs a free hand, and keeps a cleric to weapons without an edge', () => {
  const blows = (cls, wep) => {
    const [f, u, t] = fight(cls, wep, ['blades']),
      L = [],
      strike = f.strike;
    f.strike = function (a, b, ab, o) {
      L.push(ab);
      return strike.call(this, a, b, ab, o);
    };
    assert.ok(f.use(u, wep, t.x, t.y));
    return L;
  };
  assert.deepEqual(blows('ranger', 'sword'), ['sword', 'blade']);
  for (const w of ['great', 'halberd', 'staff']) assert.deepEqual(blows('ranger', w), [w], 'both hands are full');
  assert.deepEqual(blows('ranger+cleric', 'hammer'), ['hammer', 'club']);
  const say = w => about(fight('ranger', w, ['blades'])[1], w);
  assert.match(say('sword'), /other hand/);
  assert.doesNotMatch(say('great'), /other hand/);
});

test('a talent that was replaced becomes the new one, and can be exchanged', () => {
  assert.deepEqual(renew(['memory', 'veil', 'twin']), { talents: ['memory', 'extend', 'twin'], fresh: ['extend'] });
  assert.deepEqual(renew(['dusk'], ['dusk']), { talents: ['dusk'], fresh: ['dusk'] });
  const S = game('mage', 'staff', ['memory', 'veil'], 'human');
  S.party[0].points = 0;
  S.party[0].fresh = [];
  S.party[0].talents = ['memory'];
  S.party[0].hp = Saga.maxOf(S.party[0]);
  S.stage = 'town';
  Saga.descend(S, 1);
  S.stage = 'walk';
  Saga.meetRoom(S, S.levels[1].rooms.find(r => !r.cleared).id, 0);
  S.stage = 'fight';
  S.fight = Saga.battle(S).toJSON();
  S.fight.units[0].tal = ['veil'];
  S.party[0].talents = ['memory', 'veil', 'nonsense'];
  const L = Saga.load(JSON.stringify(S)),
    m = L.party[0];
  assert.deepEqual(m.talents, ['memory', 'extend']);
  assert.deepEqual(L.fight.units[0].tal, ['extend']);
  assert.ok(Saga.unlearn(L, 'm1', 'extend'));
  assert.equal(m.points, 1);
  assert.ok(Saga.learn(L, 'm1', 'bolts'));
  assert.deepEqual(Saga.load(JSON.stringify(L)).party[0].talents, ['memory', 'bolts']);
});

test('every class has seven different talents, and no shot rests on a blade', () => {
  for (const c of P.SINGLE) {
    const L = TREE[c].flat();
    assert.equal(new Set(L).size, 7);
    assert.ok(L.every(t => TALENTS[t]));
  }
  assert.deepEqual(before('pin', 'ranger'), ['steady']);
  assert.deepEqual(before('volley', 'ranger'), ['pin', 'fleet']);
});

test('Riposte costs two points and Unbroken one, and a game saved before that keeps what was learned', () => {
  for (const c of ['fighter', 'paladin', 'fighter+mage']) {
    assert.equal(cost('riposte', c), 2);
    assert.equal(cost('unbroken', c), 1);
  }
  const old = (cls, talents, fresh = [], race) => {
    const S = game(cls, 'sword', talents, race);
    S.party[0].points = 1;
    S.party[0].fresh = fresh;
    const q = JSON.parse(JSON.stringify(S));
    delete q.trees;
    return Saga.load(JSON.stringify(q));
  };
  let S = old('fighter', ['wall', 'tough', 'unbroken']);
  assert.deepEqual(S.party[0].talents, ['wall', 'tough', 'unbroken']);
  assert.equal(S.party[0].points, 2, 'one point back');
  S = Saga.load(JSON.stringify(S));
  assert.equal(S.party[0].points, 2, 'only once');
  assert.equal(
    Saga.load(JSON.stringify(game('fighter', 'sword', ['wall', 'tough', 'unbroken']))).party[0].points,
    game('fighter', 'sword', []).party[0].points,
    'nothing back in a new game',
  );
  S = old('fighter', ['cleave', 'riposte', 'whirl'], ['riposte']);
  assert.deepEqual(S.party[0].talents, ['cleave', 'riposte', 'whirl']);
  assert.equal(S.party[0].points, 1);
  assert.ok(!Saga.unlearn(S, 'm1', 'riposte'), 'no more back than was paid');
  S = old('paladin', ['grace', 'riposte', 'light'], [], 'human');
  const m = S.party[0];
  m.points = 1;
  assert.ok(Saga.learn(S, 'm1', 'wall'));
  assert.ok(Saga.unlearn(S, 'm1', 'wall'), 'a talent whose support has moved does not hold up the others');
  assert.deepEqual(m.talents, ['grace', 'riposte', 'light']);
});

test('Hide takes no action, so a Backstab from hiding can follow at once, and an invisible thief stays invisible', () => {
  const S = game('thief', 'bow', ['dusk']);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0);
  const F = Saga.battle(S, false),
    [u] = F.heroes;
  F.units = F.heroes;
  F.props = {};
  F.h = F.h.map(r => r.map(() => 0));
  const t = F.foe('guard', 5, 4);
  t.hp = t.max = 90;
  Object.assign(u, { x: 4, y: 4 });
  assert.match(about(u, 'hide'), /^Takes no action/);
  assert.ok(F.use(u, 'hide'));
  assert.ok(u.hidden && !u.acted);
  assert.match(F.blocked(u, 'hide'), /^Ready in/, 'but not every round');
  assert.equal(F.stab(u, t, false), 2);
  assert.ok(F.use(u, 'dagger', 5, 4));
  assert.ok(u.acted && !u.hidden);
  assert.ok(F.blocked(u, 'dagger'));
  Object.assign(u, { hidden: 2, acted: false, cd: {} });
  assert.ok(F.use(u, 'hide'));
  assert.equal(u.hidden, 2);
  // It takes no action, so it can also follow one, and gives none back.
  Object.assign(u, { hidden: 0, acted: false, cd: {} });
  assert.ok(F.use(u, 'dagger', 5, 4));
  assert.ok(u.acted && !u.hidden);
  assert.equal(F.blocked(u, 'hide'), '');
  assert.ok(F.use(u, 'hide'));
  assert.ok(u.hidden && u.acted, 'the action stays used');
  assert.equal(F.blocked(u, 'dagger'), 'Already acted');
  Object.assign(u, { hidden: 0, cd: {}, tal: [] });
  assert.equal(F.blocked(u, 'hide'), 'Must be beside cover');
});

/** A thief, hidden behind nothing on an empty floor, with one enemy six squares away. Anybody else stands far off. */
function lurking(L = ['thief', 'cleric'], bow = 'bow') {
  const S = game('thief', bow, ['dusk']);
  for (const c of L.slice(1)) S.party.push(recruit(c));
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0);
  S.talk = null;
  const F = Saga.battle(S, false),
    [u, o] = F.heroes;
  F.units = [...F.heroes];
  F.props = {};
  F.surf = {};
  F.h = F.h.map(r => r.map(() => 0));
  Object.assign(u, { x: 2, y: 4 });
  if (o) Object.assign(o, { x: 0, y: 0, hidden: 2 });
  const t = F.foe('guard', 8, 4);
  t.hp = t.max = 90;
  u.goods = { potion: 3 };
  assert.ok(F.use(u, 'hide'));
  assert.equal(u.hidden, 1);
  return { F, u, o, t };
}
const recruit = c => ({ ...game(c, { cleric: 'mace', mage: 'staff', fighter: 'sword' }[c], []).party[0], id: 'x' + c, name: c });

test('hiding lasts through everything that Hide does not name, and ends with an attack or the use of something', () => {
  const does = { ready: 1, defend: 1, potion: 0, kick: 0, wick: 0, bow: 0, dagger: 0 },
    set = {
      kick: (F, u) => {
        F.props['3,4'] = 'barrel';
        return [3, 4];
      },
      wick: (F, u) => {
        F.props['3,4'] = 'candle';
        F.goal = 'candles';
        return [3, 4];
      },
      potion: (F, u) => {
        u.hp = 1;
        return [u.x, u.y];
      },
      bow: (F, u, t) => [t.x, t.y],
      dagger: (F, u, t) => {
        t.x = 3;
        return [3, 4];
      },
    };
  for (const k in does) {
    const { F, u, t } = lurking(),
      at = set[k]?.(F, u, t) || [u.x, u.y];
    assert.ok(F.use(u, k, ...at), `${k}: ${F.forecast(u, k, ...at).why}`);
    assert.equal(!!u.hidden, !!does[k], k);
  }
  {
    const { F, u } = lurking();
    assert.ok(F.move(u, 3, 6));
    assert.ok(u.hidden, 'walking');
  }
  for (const tal of [[], ['dusk']]) assert.match(about({ name: 'A', tal }, 'hide'), /until you act or are seen\.$/);
});
test('the enemies leave a hidden defender alone, and one who comes close still sees them', () => {
  {
    const { F, u, o } = lurking();
    o.hidden = 0;
    Object.assign(o, { x: 8, y: 5 });
    const hp = u.hp;
    assert.ok(F.use(u, 'defend'));
    F.endTurn();
    assert.equal(u.hp, hp);
    assert.ok(u.hidden, 'the enemy is busy with somebody it can see');
  }
  {
    const { F, u, o, t } = lurking();
    o.hidden = 0;
    Object.assign(o, { x: 8, y: 9 });
    F.pct = () => true;
    F.d20 = () => 19;
    assert.ok(F.use(u, 'ready'));
    assert.ok(u.hidden, 'nobody sees somebody who only waits');
    F.endTurn();
    assert.ok(t.hp < t.max, 'the first enemy to move is shot');
    assert.ok(!u.hidden, 'and that is an attack');
  }
  const { F, u, o, t } = lurking();
  o.hidden = 0;
  t.x = 5;
  Object.assign(o, { x: 1, y: 4 });
  assert.ok(F.use(u, 'defend'));
  F.take();
  F.endTurn();
  const L = F.take();
  assert.ok(!u.hidden, 'the only way to the other one leads past them');
  assert.ok(L.some(e => JSON.stringify(e).includes('Seen!')));
});
test('somebody alone gains nothing from hiding: nothing that brings the end of the fight closer can be done unseen', () => {
  // Nobody looks for whoever cannot be seen, so a hidden Defend or Ready is no more than the pass that has always been possible.
  for (const k of [null, 'ready', 'defend']) {
    const { F, u, t } = lurking(['thief']),
      was = [u.hp, t.hp, t.x, t.y];
    if (k) assert.ok(F.use(u, k));
    else F.pass?.(u);
    F.endTurn();
    assert.deepEqual([u.hp, t.hp, t.x, t.y], was, k);
    assert.ok(u.hidden);
  }
});

test('the talents of a mage and a cleric work with whatever was chosen, not only with the first spells', async () => {
  const { about, harmOf, SPELLBOOK, CANTRIPS } = await import('../pixel/rules.js'),
    { TALENTS } = await import('../pixel/talents.js');
  const u = (...tal) => ({ name: 'Ada', cls: 'mage', lv: 7, tal });
  for (const k of TALENTS.bolts.for)
    if (k !== 'missile') {
      assert.equal(harmOf(u('bolts'), k)[0], harmOf(u(), k)[0] + 1, k);
      assert.notEqual(about(u('bolts'), k), about(u(), k), `${k} says so`);
    }
  for (const k of CANTRIPS) assert.match(about(u('kindle'), k), /leaps to another enemy/, k);
  for (const k of TALENTS.extend.for) assert.notEqual(about(u('extend'), k), about(u(), k), k);
  // Every spell that does harm is on the list, so that a new one cannot be forgotten.
  const { PAGES } = await import('../pixel/magic.js');
  assert.deepEqual([...PAGES.harm.L].sort(), [...TALENTS.bolts.for].sort());
  for (const k of TALENTS.extend.for) assert.ok(SPELLBOOK.includes(k), k);
});

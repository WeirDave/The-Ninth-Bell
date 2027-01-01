// Where the party stands when it arrives, what it is told to do, and the named rooms before the stairs of levels 1, 3 and 5.
import test from 'node:test';
import assert from 'node:assert/strict';
import './sim/screen.mjs';
import { SEED, game, rnd, settle } from './sim/games.mjs';
import { play } from './pixel-bot.mjs';
import * as Saga from '../pixel/saga.js';
import { FOES, worth } from '../pixel/foes.js';
import { END_ROOMS, PLANS } from '../pixel/endrooms.js';
import { arrival, layRoom, makeLevel } from '../pixel/dungeon.js';
import { rng } from '../pixel/rules.js';
import { GOALS } from '../pixel/story.js';

const { ui, dress, texts, tw, wrap } = await import('../pixel/draw.js'),
  { drawSaga } = await import('../pixel/campaign.js');
const Walk = await import('../pixel/walk.js'),
  { CROSS, SHEET } = await import('../pixel/map.js');
const base = SEED * 1000;
const open = c => '.r'.includes(c || '#');

/** How many squares lie open before somebody who stands at `p`. */
function ahead(L, p) {
  const x = Math.floor(p.x),
    y = Math.floor(p.y),
    a = Math.round(Math.cos(p.a)),
    b = Math.round(Math.sin(p.a));
  let n = 0;
  while (n < 12 && open(L.cells[y + b * (n + 1)]?.[x + a * (n + 1)])) n++;
  return n;
}
/** The rooms whose doors a party can come to without a fight. */
function byHall(L) {
  const Q = [[L.start.x, L.start.y]],
    been = new Set([Q[0].join()]),
    out = [];
  for (const [x, y] of Q)
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const X = x + a,
        Y = y + b,
        k = [X, Y].join(),
        c = L.cells[Y]?.[X];
      if (been.has(k)) continue;
      been.add(k);
      if (c === '.') Q.push([X, Y]);
      else if (c === '+') out.push(L.rooms.find(r => r.doors.some(d => d.x === X && d.y === Y)));
    }
  return out;
}
/** A game on a level, and what the screens need to show it. */
function below(classes, d, seed = base) {
  const S = game(seed, classes);
  Saga.descend(S, d);
  S.party.forEach(dress);
  const G = {
    S,
    act: f => f(S) !== false,
    menu() {},
    party() {},
    character() {},
    fight() {},
    go: s => {
      S.stage = s;
    },
    halls() {
      Walk.enterWalk(S.levels[S.depth], S.pos, {});
    },
  };
  G.halls();
  return { S, G };
}

test('a party that comes down to a new level sees some way ahead, whatever the level looks like', () => {
  for (let i = 0; i < 60; i++)
    for (let d = 1; d <= 6; d++) {
      const L = makeLevel(base + i * 13, d),
        n = ahead(L, L.start);
      assert.ok(n >= 4, `level ${d} of ${base + i * 13}: ${n} squares`);
    }
});

test('nobody arrives by a lantern or from below with a wall in front of them, and nobody arrives behind a door', () => {
  let short = 0,
    all = 0;
  for (let i = 0; i < 40; i++)
    for (let d = 1; d <= 6; d++) {
      const L = makeLevel(base + 7 + i * 13, d);
      for (const t of L.things.filter(q => q.k === 'lantern' || q.k === 'down')) {
        const p = arrival(L, t),
          x = Math.floor(p.x),
          y = Math.floor(p.y);
        all++;
        assert.ok(open(L.cells[y][x]), 'on the floor of a hall');
        assert.ok(!L.things.some(q => q.x === x && q.y === y), 'on nothing else');
        assert.ok(Math.abs(x - t.x) + Math.abs(y - t.y) <= 4, 'close by');
        assert.ok(ahead(L, p) >= 1);
        if (ahead(L, p) < 3) short++;
      }
    }
  assert.ok(short / all < 0.2, `${short} of ${all} look at a wall`);
});

test('a level that was made by an older version stays as it is, and the party still comes to it', () => {
  const S = game(base, ['fighter', 'mage']);
  Saga.descend(S, 1);
  const L = S.levels[1];
  for (const r of L.rooms) delete r.end;
  const was = JSON.stringify(L),
    T = Saga.load(JSON.stringify(S));
  assert.equal(JSON.stringify(T.levels[1]), was);
  delete T.aims;
  Saga.descend(T, 1);
  assert.equal(JSON.stringify(T.levels[1]), was);
  assert.deepEqual(T.pos, L.start);
  Saga.descend(T, 1, 'down');
  assert.ok(T.pos);
  assert.equal(JSON.stringify(T.levels[1]), was);
});

test('levels 1, 3 and 5 end with a room of their own, the others with a boss, and Old Marrow has his lair on level 4', () => {
  const plans = new Set();
  for (let i = 0; i < 40; i++)
    for (let d = 1; d <= 6; d++) {
      const L = makeLevel(base + i * 17, d, { finds: ['cinder', 'x', 'y'] }),
        E = L.rooms.filter(r => r.end),
        own = END_ROOMS[d];
      if (!own) {
        assert.equal(E.length, 0);
        assert.equal(L.rooms.filter(r => r.kind === 'boss').length, 1);
        continue;
      }
      // His lair is not before the stairs, and nobody else like him is on the level.
      assert.equal(L.rooms.filter(r => r.kind === 'boss').length, d === 4 ? 1 : 0);
      assert.equal(L.rooms.filter(r => r.pack.includes('marrow')).length, d === 4 ? 1 : 0);
      assert.equal(E.length, 1);
      const [r] = E;
      assert.equal(r.end, d);
      assert.equal(r.name, own.n);
      assert.deepEqual(r.pack, own.pack);
      assert.equal(r.kind, 'vault');
      assert.equal(r.goal, 'slay');
      assert.equal(r.floor.plan, own.plan);
      plans.add(r.floor.plan);
      if (d !== 4) assert.ok(!byHall(L).includes(r), 'never the first fight: another room lies before it');
      for (const q of L.rooms)
        if (q !== r && q.goal && q.kind !== 'boss') assert.ok(worth(q.pack) <= worth(r.pack), 'nobody on its level is harder');
    }
  assert.equal(plans.size, Object.keys(PLANS).length);
  makeLevel(base, 1).rooms.at(-1).pack.push('x');
  assert.ok(!END_ROOMS[1].pack.includes('x'), 'the table itself is not changed');
});

test('the floors of these rooms fit every pair of doors that a level can give them', () => {
  const doors = [2, 5, 8]
    .flatMap(x => [
      { x, y: -1, side: 'n' },
      { x, y: 10, side: 's' },
    ])
    .concat(
      [2, 5, 7].flatMap(y => [
        { x: -1, y, side: 'w' },
        { x: 11, y, side: 'e' },
      ]),
    );
  for (const plan in PLANS)
    for (const a of doors)
      for (const b of doors)
        if (a.side !== b.side) assert.equal(layRoom(rng(base + a.x * 7 + b.y), { goal: 'slay', doors: [a, b], only: plan }).plan, plan);
});

test('such a room always offers three finds, and each goes to somebody who can use it if there is anybody', () => {
  for (const [i, party] of [
    ['fighter', 'mage'],
    ['cleric', 'thief'],
    ['mage', 'mage', 'mage'],
    ['fighter', 'thief', 'cleric', 'mage'],
  ].entries())
    for (const d of [1, 3, 4, 5]) {
      const { S } = below(party, d, base + i);
      const r = S.levels[d].rooms.find(q => q.end);
      Saga.meetRoom(S, r.id, 0);
      settle(S, rnd(i));
      const F = Saga.battle(S, false);
      F.units = F.heroes;
      F.over = 'won';
      Saga.won(S, F);
      const L = S.offers.filter(o => o.k === 'find');
      assert.equal(L.length, 3, `${party} on level ${d}`);
      for (const o of L)
        assert.equal(
          !o.idle,
          Saga.fits(
            o.id,
            S.party.find(m => m.id === o.who),
          ),
        );
      for (const o of L.filter(q => q.idle)) assert.ok(!S.party.some(m => Saga.fits(o.id, m)));
      assert.equal(S.haul.where, d === 4 ? 'Old Marrow was guarding this.' : `The ${FOES[r.pack[0]].name} was guarding this.`);
      assert.equal(!!S.flags.marrow, d === 4);
    }
});

test('the Doorward stands by the chest, pushes whoever it hits, and a new party can beat it', () => {
  const { S } = below(['fighter', 'thief', 'cleric'], 1),
    r = S.levels[1].rooms.find(q => q.end);
  Saga.meetRoom(S, r.id, 0);
  settle(S, rnd(1));
  const F = Saga.battle(S, false),
    f = F.foes.find(q => q.kind === 'doorward'),
    [k] = Object.entries(F.props).find(q => q[1] === 'chest'),
    [x, y] = k.split(',').map(Number);
  assert.ok(Math.max(Math.abs(f.x - x), Math.abs(f.y - y)) <= 3, `${f.x},${f.y} and the chest at ${k}`);
  const u = F.heroes[0];
  F.props = {};
  F.units = [u, f];
  Object.assign(f, { x: 4, y: 4 });
  Object.assign(u, { x: 5, y: 4, hp: 90, max: 90 });
  F.d20 = () => 19;
  F.strike(f, u, null);
  assert.equal(u.x, 6);
  let won = 0;
  const N = 8;
  for (let i = 0; i < N; i++) {
    const { S } = below(i % 2 ? ['fighter', 'mage'] : ['fighter', 'thief', 'cleric'], 1, base + i * 3);
    Saga.meetRoom(S, S.levels[1].rooms.find(q => q.end).id, 0);
    settle(S, rnd(i));
    S.stage = 'fight';
    const F = Saga.battle(S);
    play(F);
    if (F.over === 'won') won++;
  }
  assert.ok(won >= N - 3, `${won} of ${N} fights won`);
});

test('their words fit the screen before the fight, and are shown there', () => {
  for (const d in END_ROOMS) {
    const E = END_ROOMS[d];
    assert.ok(tw(E.n) <= 160, E.n);
    assert.ok(wrap(E.told, 448).length <= 2, E.told);
    assert.ok(E.pack.length <= 8, 'the heads leave room for the name');
    const { S, G } = below(['fighter', 'cleric'], +d);
    const r = S.levels[d].rooms.find(q => q.end);
    // A mage has read on the door which room it is. Anybody can see whose lair it is.
    if (+d !== 4) r.tries = [{ k: 'marks', ok: true }];
    Saga.meetRoom(S, r.id, 0);
    settle(S, rnd(1));
    assert.equal(S.stage, 'prep');
    texts.clear();
    drawSaga(G, 0);
    const all = [...texts.keys()].join(' ').replace(/#\w{6}(true|false)/g, '');
    for (const l of [E.n, E.told]) assert.ok(all.includes(l), l);
  }
});

test('what to do next is said once on every arrival, after everything else, and fits', () => {
  const D = {
    1: [{}],
    2: [{}],
    3: [{ prior: 1 }],
    4: [{ prior: 1 }, { corvane: 1 }],
    5: [{ corvane: 1 }, { corvane: 1, name: 1 }],
    6: [{ corvane: 1 }, { corvane: 1, name: 1 }, { corvane: 1, founder: 1 }, { corvane: 1, founder: 1, name: 1 }],
  };
  for (const d in D)
    for (const f of D[d]) {
      const { S } = below(['fighter', 'mage'], +d);
      Object.assign(S.flags, f);
      const s = GOALS(S);
      assert.ok(wrap('Next: ' + s, 330).length <= 3, s);
      assert.ok(tw(s) <= CROSS.x - SHEET.x - 4, `${tw(s)}: ${s}`);
    }
  const { S, G } = below(['fighter', 'mage'], 2),
    L = S.levels[2];
  L.things = L.things.filter(t => t.k === 'up' || t.k === 'down');
  G.halls();
  ui.now = 1000;
  const shown = ms => {
      ui.now += ms;
      texts.clear();
      for (let i = 0; i < 3; i++) drawSaga(G, 0);
      return [...texts.keys()].join(' ');
    },
    goal = GOALS(S);
  assert.equal(S.aims, 1);
  assert.ok(!shown(1000).includes(goal), 'the words of the arrival come first');
  assert.equal(S.says, '');
  assert.ok(shown(60000).includes(goal.slice(0, 20)));
  assert.equal(S.aims, undefined);
  assert.ok(!shown(60000).includes(goal.slice(0, 20)), 'and it does not stay');
  assert.ok(Walk.walkKey({ code: 'Tab' }));
  assert.ok(shown(100).includes(goal), 'the large map says it for as long as it is open');
  Walk.walkKey({ code: 'Tab' });
  Saga.toTown(S);
  Saga.descend(S, 2);
  assert.equal(S.aims, 1, 'and it is said again on the next visit');
});

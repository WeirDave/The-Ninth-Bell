// Fights and whole runs. The rules draw nothing, so everything can be played here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { play as autoplay, check } from './pixel-bot.mjs';
import { Fight, about, ABIL, aboutBarrel, SPELLBOOK, GEAR, GW, basicOf } from '../pixel/rules.js';
import * as Run from '../pixel/run.js';
import { TREE, TALENTS, CLASS, whose, cost, before } from '../pixel/talents.js';
import { ICON } from '../pixel/icons.js';
const base = +(process.env.SEED || 1) * 1000;

/** An empty floor with exactly these people on it. */
function floor(...foes) {
  const f = new Fight({ seed: 5 });
  f.units = f.units.filter(u => u.side === 'hero');
  f.props = {};
  f.surf = {};
  f.h = f.h.map(r => r.map(() => 0));
  f.bell = { x: 10, y: 0 };
  f.heroes.forEach((h, i) => {
    h.x = 0;
    h.y = i;
  });
  const L = foes.map(([k, x, y]) => f.foe(k, x, y));
  f.pct = p => p > 50;
  f.d20 = () => 11;
  f.take();
  return [f, Object.fromEntries(f.heroes.map(h => [h.kind, h])), ...L];
}

test('a fireball burns friends as well, and says so beforehand', () => {
  const [f, H, a] = floor(['guard', 5, 5]);
  H.brannoc.x = 5;
  H.brannoc.y = 4;
  const F = f.forecast(H.corvin, 'fireball', 5, 5);
  assert.ok(F.hits.some(h => h.id === H.brannoc.id && h.ally));
  f.use(H.corvin, 'fireball', 5, 5);
  assert.ok(H.brannoc.hp < 44 && a.hp < a.max);
});
test('a barrel says what it does, and names somebody who can light it', () => {
  const f = new Fight({ seed: 3 }),
    c = f.heroes.find(h => h.bar.includes('ember'));
  assert.match(aboutBarrel(f.heroes), new RegExp(`explode.*${c.name} can light it with Firefinger`));
  c.down = true;
  assert.doesNotMatch(aboutBarrel(f.heroes), /can light/);
});
test('fire spreads through grease and sets off a barrel beside it', () => {
  const [f, H, a] = floor(['guard', 6, 5]);
  f.props['8,5'] = 'barrel';
  H.corvin.y = 5;
  H.isaude.y = 0;
  f.use(H.corvin, 'grease', 6, 5);
  assert.equal(Object.keys(f.surf).length, 9);
  H.corvin.acted = false;
  f.use(H.corvin, 'ember', 5, 5);
  assert.equal(f.surf['6,5']?.k, 'fire');
  assert.ok(!f.props['8,5'], 'the barrel is gone');
  assert.ok(a.hp < a.max);
});
test('cover makes a shot harder, and a flank or height makes a blow easier', () => {
  const [f, H, a] = floor(['skel', 6, 2]),
    w = H.wren;
  w.x = 1;
  w.y = 2;
  const p = f.odds(w, a, 'bow').p;
  f.props['5,2'] = 'tombx';
  assert.equal(f.odds(w, a, 'bow').p, p - 20);
  f.props['5,2'] = 'pillar';
  assert.equal(f.odds(w, a, 'bow').p, p - 35);
  delete f.props['5,2'];
  f.h[2][1] = 16;
  assert.equal(f.odds(w, a, 'bow').p, Math.min(95, p + 10));
  f.h[2][1] = 0;
  w.x = 5;
  const q = f.odds(w, a, 'dagger').p;
  H.brannoc.x = 7;
  H.brannoc.y = 2;
  assert.equal(f.odds(w, a, 'dagger').p, Math.min(95, q + 10));
  assert.equal(f.forecast(w, 'dagger', 6, 2).hits[0].k, 2);
});
test('a shield bash pushes an enemy off a ledge', () => {
  const [f, H, a] = floor(['guard', 5, 5]);
  H.brannoc.x = 4;
  H.brannoc.y = 5;
  f.h[5][4] = f.h[5][5] = 16;
  f.pct = () => true;
  f.d20 = () => 20;
  f.use(H.brannoc, 'bash', 5, 5);
  assert.deepEqual([a.x, a.y], [7, 5]);
  assert.ok(a.hp < a.max - 3 && a.prone);
});
test('somebody who is ready strikes the first enemy that comes close', () => {
  const [f, H, a] = floor(['skel', 5, 1]);
  for (const h of f.heroes) if (h !== H.brannoc) h.hidden = 1;
  H.brannoc.x = 1;
  f.pct = () => true;
  f.use(H.brannoc, 'ready');
  f.endTurn();
  assert.ok(a.hp < a.max || a.dead);
});
test('haste gives a whole second turn, whether or not the first has been used', () => {
  const [f, H] = floor(['skel', 9, 9]);
  f.move(H.wren, 3, 2);
  f.use(H.wren, 'ready');
  f.use(H.corvin, 'haste', 3, 2);
  assert.ok(!H.wren.acted && H.wren.left === H.wren.mv);
  H.corvin.acted = false;
  H.corvin.uses.haste = 1;
  f.use(H.corvin, 'haste', H.brannoc.x, H.brannoc.y);
  f.use(H.brannoc, 'ready');
  assert.ok(!H.brannoc.acted);
});
/** Brannoc beside the bell, on its platform. */
const atBell = (...foes) => {
  const L = floor(...foes),
    [f, H] = L;
  f.props['10,0'] = 'bell';
  f.h[0][10] = f.h[0][9] = 16;
  H.brannoc.x = 9;
  H.brannoc.y = 0;
  return L;
};
const strikeBell = (f, H) => {
  H.brannoc.acted = false;
  return f.use(H.brannoc, 'seal', 10, 0);
};
test('three strikes on the bell break its seal, and everybody down loses', () => {
  const [f, H] = atBell(['skel', 0, 9]);
  for (let i = 0; i < 3; i++) {
    assert.equal(f.seal, 3 - i);
    assert.ok(strikeBell(f, H));
  }
  assert.equal(f.seal, 0);
  assert.equal(f.over, null);
  const [g] = floor(['skel', 5, 5]);
  for (const h of g.heroes) g.hurt(h, 99);
  assert.equal(g.over, 'lost');
});
test('with the seal broken, whoever is left still has to fall, and nobody else rises', () => {
  const [f, H, a, b] = atBell(['skel', 0, 9], ['skel', 1, 9]);
  for (let i = 0; i < 3; i++) assert.ok(strikeBell(f, H));
  assert.equal(f.over, null);
  assert.equal(f.seal, 0);
  assert.ok(!strikeBell(f, H), 'there is nothing left to strike');
  a.asleep = b.asleep = 99;
  const n = f.units.length;
  f.take();
  for (let i = 0; i < 6; i++) f.endTurn();
  assert.equal(f.units.length, n);
  assert.ok(!f.take().some(e => e.e === 'toll'));
  const g = Fight.from(JSON.parse(JSON.stringify(f)));
  g.hurt(g.foes[0], 99);
  assert.equal(g.over, null);
  g.hurt(g.foes[0], 99);
  assert.equal(g.over, 'won');
});
test('an empty room is won at once, and its seal breaks by itself', () => {
  const [f, , a] = atBell(['skel', 0, 9]);
  f.hurt(a, 99);
  assert.equal(f.over, 'won');
  assert.equal(f.seal, 0);
  const L = f.take();
  assert.ok(L.some(e => e.e === 'banner' && /breaks by itself/.test(e.s)) && L.at(-1).e === 'won');
});
test('the dead rise beside the bell, or as near to it as there is space', () => {
  const rise = f => {
      f.toll = 1;
      f.take();
      f.newRound();
      const e = f.take().find(q => q.e === 'rise');
      return e && f.unit(e.t);
    },
    off = (f, u) => Math.max(Math.abs(u.x - f.bell.x), Math.abs(u.y - f.bell.y)),
    where = new Set();
  for (const goal of ['seal', 'prior'])
    for (let i = 0; i < 30; i++) {
      const f = new Fight({ seed: base + i, goal, pack: goal === 'prior' ? ['prior'] : ['skel'] }),
        u = rise(f);
      assert.equal(off(f, u), 1);
      where.add([u.x - f.bell.x, u.y - f.bell.y].join());
    }
  assert.ok(where.size > 3, 'not always on the same side');
  const [f, H] = atBell();
  [
    [9, 0],
    [9, 1],
    [10, 1],
  ].forEach(([x, y], i) => {
    f.heroes[i].x = x;
    f.heroes[i].y = y;
  });
  void H;
  const u = rise(f);
  assert.equal(off(f, u), 2);
  assert.equal(f.units.filter(q => q.x === u.x && q.y === u.y).length, 1);
});
test('every find belongs to somebody and changes something', () => {
  for (const [k, G] of Object.entries(GEAR).filter(q => q[1].who)) {
    const a = new Fight({ seed: 3 }),
      b = new Fight({ seed: 3, gear: [k] }),
      pick = f => {
        const u = f.heroes.find(h => h.kind === G.who);
        return JSON.stringify([u.ac, u.mv, u.hit, u.plus, u.fire, u.triple, u.regen, u.uses]);
      };
    assert.notEqual(pick(a), pick(b), k);
    assert.ok(basicOf({ kind: G.who }));
  }
});

// ---------- runs
test('every talent can be reached, has a picture, and is paid for once', () => {
  const all = Object.values(CLASS).flatMap(c => TREE[c].flat());
  assert.equal(all.length, 28);
  for (const id of all) {
    const T = TALENTS[id];
    assert.ok(whose(id), id);
    assert.ok(ICON[T.icon || id], id + ' has no picture');
    if (T.ab) assert.ok(ABIL[T.ab] && ICON[T.ab]);
    for (const a in T.says || {}) assert.ok(ABIL[a], a);
  }
  for (const id of all) {
    const R = Run.newRun(2);
    R.points = 9;
    const path = [id];
    while (before(path[0]).length) path.unshift(before(path[0])[0]);
    if (path.length > 1) assert.ok(!Run.learn(R, id), 'not before what it rests on');
    for (const q of path) assert.ok(Run.learn(R, q), q);
    assert.equal(R.points, 9 - path.reduce((n, q) => n + cost(q), 0));
    assert.ok(!Run.learn(R, id));
    if (path.length > 1) assert.ok(!Run.unlearn(R, path[0]), 'something rests on it');
    for (const q of path.reverse()) assert.ok(Run.unlearn(R, q));
    assert.deepEqual([R.points, R.talents, R.hp], [9, [], Run.newRun(2).hp]);
  }
  const R = Run.newRun(2);
  R.points = 20;
  for (const q of ['wall', 'ram', 'riposte']) assert.ok(Run.learn(R, q));
  assert.equal(Run.why(R, 'whirl'), 'Only one of these two');
});
test('every step of the way has a name and something to say about it', () => {
  assert.equal(Run.STEPS.length, Run.LAST + 1);
  for (const [n, d] of Run.STEPS) assert.ok(n && d.length < 80);
  const R = Run.newRun(6);
  assert.equal(Run.step(R), 0);
  Run.go(R, Run.ways(R)[0]);
  R.stage = 'map';
  assert.equal(Run.step(R), 1);
});
test('points come from fights, and a talent is settled once the next fight is won', () => {
  const R = Run.newRun(4);
  Run.go(R, Run.ways(R)[0]);
  R.points = 1;
  Run.learn(R, 'tough');
  Run.learn(R, 'wall');
  const f = Run.battle(R);
  assert.deepEqual(f.heroes.find(h => h.kind === 'brannoc').tal, ['wall']);
  f.over = 'won';
  Run.won(R, f);
  assert.equal(R.points, 2);
  assert.ok(!Run.unlearn(R, 'wall'));
  const old = Run.newRun(4);
  old.tally.fights = 3;
  for (const k of ['talents', 'fresh', 'points']) delete old[k];
  const L = Run.load(JSON.stringify(old));
  assert.deepEqual([L.talents, L.fresh, L.points], [[], [], 6]);
});
/** A floor where everybody has learned these. */
const wise = (T, ...foes) => {
  const r = floor(...foes);
  for (const h of r[0].heroes) h.tal = T.filter(t => whose(t) === h.kind);
  r[0].pct = () => true;
  r[0].d20 = () => 20;
  return r;
};
test('bolts left over when an enemy falls fly on to the nearest one in range and in sight', () => {
  const cast = (T, set, ...foes) => {
    const r = wise(T, ...foes),
      [f, H] = r;
    set(...r);
    f.use(H.corvin, 'missile', 5, 0);
    return [
      f
        .take()
        .filter(e => e.e === 'shot')
        .map(e => e.t),
      ...r.slice(2),
    ];
  };
  let [L, a, b, c] = cast(
    [],
    (f, H, a, b) => {
      b.hp = 1;
    },
    ['prior', 9, 0],
    ['guard', 5, 0],
    ['guard', 7, 0],
  );
  assert.deepEqual(L, [b.id, c.id, c.id]);
  assert.ok(b.dead && c.hp < c.max && a.hp === a.max);
  [L, a, b, c] = cast(
    ['bolts'],
    (f, H, a, b) => {
      a.hp = b.hp = 1;
    },
    ['guard', 5, 0],
    ['guard', 6, 0],
    ['prior', 8, 0],
  );
  assert.deepEqual(L, [a.id, b.id, c.id, c.id, c.id]);
  assert.ok(a.dead && b.dead && c.max - c.hp >= 6);
  [L, a, b] = cast([], () => {}, ['prior', 5, 0], ['guard', 6, 0]);
  assert.deepEqual(L, [a.id, a.id, a.id], 'they stay on whoever is still standing');
  assert.equal(b.hp, b.max);
  [L, a, b] = cast(
    [],
    (f, H, a) => {
      a.hp = 1;
    },
    ['guard', 5, 0],
    ['guard', 11, 0],
  );
  assert.deepEqual(L, [a.id, a.id, a.id], 'nobody else is in range');
  assert.equal(b.hp, b.max);
  [L, a, b] = cast(
    [],
    (f, H, a) => {
      a.hp = 1;
      f.props['7,0'] = 'pillar';
    },
    ['guard', 5, 0],
    ['guard', 9, 0],
  );
  assert.deepEqual(L, [a.id, a.id, a.id], 'nobody else is in sight');
  assert.equal(b.hp, b.max);
  [L, a] = cast(
    [],
    (f, H, a) => {
      a.hp = 1;
    },
    ['heap', 5, 0],
  );
  assert.equal(L[0], a.id);
  assert.ok(L.length === 3 && !L.slice(1).includes(a.id), 'the skeletons it falls apart into are next');
});
test("Corvin's talents", () => {
  let [f, H, a, b] = wise(['kindle'], ['guard', 4, 0], ['guard', 6, 0]);
  f.use(H.corvin, 'ember', 4, 0);
  assert.ok(a.hp < a.max && b.hp < b.max);
  [f, H, a] = wise(['sculpt'], ['guard', 5, 5]);
  H.wren.x = 5;
  H.wren.y = 4;
  f.pct = () => false;
  assert.ok(!f.forecast(H.corvin, 'fireball', 5, 5).hits.some(h => h.ally));
  f.use(H.corvin, 'fireball', 5, 5);
  assert.ok(H.wren.hp === H.wren.max && a.hp < a.max);
  [f, H, a] = wise(['bolts'], ['prior', 5, 0]);
  assert.equal(f.forecast(H.corvin, 'missile', 5, 0).hits[0].lo, 10);
  f.use(H.corvin, 'missile', 5, 0);
  assert.ok(a.max - a.hp >= 10);
  [f, H, a] = wise(['inferno'], ['guard', 5, 5]);
  H.wren.x = 4;
  H.wren.y = 5;
  f.surf['4,5'] = f.surf['5,5'] = { k: 'grease', t: 5 };
  f.ignite([[5, 5]]);
  assert.ok(H.wren.hp === H.wren.max && a.max - a.hp >= 4);
  [f, H, a] = wise(['twin'], ['prior', 5, 0]);
  const n = H.corvin.uses.missile;
  f.use(H.corvin, 'missile', 5, 0);
  assert.ok(!H.corvin.acted && H.corvin.uses.missile === n - 1, 'a spell that is cast is gone');
  f.use(H.corvin, 'missile', 5, 0);
  assert.ok(H.corvin.acted && H.corvin.uses.missile === n - 2);
  for (const [T, sleep, web] of [
    [[], 3, 5],
    [['extend'], 6, 10],
  ]) {
    [f, H, a] = wise(T, ['sworn', 5, 5]);
    H.corvin.uses.sleep = 1;
    f.use(H.corvin, 'sleep', 5, 5);
    assert.equal(a.asleep, sleep);
    H.corvin.acted = false;
    f.use(H.corvin, 'web', 5, 5);
    assert.equal(f.surf['5,5'].t, web);
  }
  [f, H, a] = wise(['inferno'], ['guard', 9, 9]);
  f.scorch(H.wren, 3);
  assert.equal(H.wren.hp, H.wren.max);
  f.hurt(H.corvin, 99);
  f.scorch(H.wren, 3);
  assert.equal(H.wren.hp, H.wren.max - 3, 'nobody holds the fire back any more');
  const R = Run.newRun(1);
  R.points = 1;
  Run.learn(R, 'memory');
  assert.equal(Run.slots(R), 5);
  R.spells.push('sleep');
  Run.unlearn(R, 'memory');
  assert.equal(R.spells.length, 4);
});
test("Brannoc's talents", () => {
  let [f, H, a, b] = wise(['wall'], ['skel', 5, 5]);
  H.brannoc.x = 4;
  H.brannoc.y = 4;
  H.wren.x = 4;
  H.wren.y = 5;
  const p = f.odds(a, H.wren, null).p;
  H.brannoc.tal = [];
  assert.equal(f.odds(a, H.wren, null).p, p + 10);
  [f, H, a, b] = wise(['cleave'], ['skel', 5, 5], ['skel', 4, 6]);
  H.brannoc.x = 4;
  H.brannoc.y = 5;
  a.hp = b.hp = 1;
  f.use(H.brannoc, 'sword', 5, 5);
  assert.ok(a.dead && b.dead);
  [f, H, a, b] = wise(['ram'], ['guard', 5, 5], ['guard', 8, 5]);
  H.brannoc.x = 4;
  H.brannoc.y = 5;
  f.use(H.brannoc, 'bash', 5, 5);
  assert.equal(a.x, 7);
  assert.ok(b.hp < b.max);
  [f, H, a] = wise(['riposte'], ['guard', 1, 1]);
  const D = [1, 20, 1];
  f.d20 = () => D.shift();
  f.strike(a, H.brannoc, null);
  assert.ok(a.hp < a.max);
  const hp = a.hp;
  f.strike(a, H.brannoc, null);
  assert.equal(a.hp, hp, 'only once a round');
  [f, H] = wise(['unbroken'], ['guard', 5, 5]);
  H.brannoc.hp = 5;
  f.hurt(H.brannoc, 99);
  assert.deepEqual([H.brannoc.hp, H.brannoc.down], [5, false], 'a blow never heals');
  f.hurt(H.brannoc, 99);
  assert.ok(H.brannoc.down);
  [f, H, a, b] = wise(['whirl'], ['guard', 5, 5], ['guard', 3, 4]);
  H.brannoc.x = 4;
  H.brannoc.y = 5;
  f.use(H.brannoc, 'whirl');
  assert.ok(a.hp < a.max && b.hp < b.max);
  assert.ok(f.blocked(H.brannoc, 'whirl'));
  assert.equal(new Fight({ seed: 3, talents: ['tough'] }).heroes[1].max, 56);
});
test("Wren's talents", () => {
  let [f, H, a, b] = wise(['dusk'], ['guard', 9, 9]);
  assert.ok(f.use(H.wren, 'hide'));
  [f, H, a] = wise(['steady'], ['skel', 6, 2]);
  H.wren.x = 1;
  H.wren.y = 2;
  const p = f.odds(H.wren, a, 'bow').p;
  f.props['5,2'] = 'tombx';
  assert.equal(f.odds(H.wren, a, 'bow').p, p);
  f.props['5,2'] = 'pillar';
  assert.equal(f.odds(H.wren, a, 'bow').p, p - 20);
  [f, H, a] = wise(['triple'], ['prior', 5, 5]);
  H.wren.x = 4;
  H.wren.y = 5;
  assert.equal(f.stab(H.wren, a, true), 3);
  assert.equal(f.stab(H.wren, a, false), 1, 'only from hiding or a flank');
  assert.match(about(H.wren, 'dagger'), /Triple/);
  H.wren.triple = 1;
  assert.equal(f.stab(H.wren, a, true), 4);
  assert.match(about(H.wren, 'dagger'), /Four times/);
  H.wren.tal = [];
  assert.equal(f.stab(H.wren, a, true), 3);
  H.wren.triple = 0;
  assert.match(about(H.wren, 'dagger'), /Double/);
  [f, H, a] = wise(['fleet'], ['prior', 5, 2]);
  H.wren.left = 0;
  f.use(H.wren, 'bow', 5, 2);
  assert.equal(H.wren.left, 3);
  assert.ok(f.move(H.wren, 2, 2));
  [f, H, a] = wise(['pin'], ['guard', 5, 2]);
  f.use(H.wren, 'pin', 5, 2);
  assert.ok(a.stuck);
  [f, H, a, b] = wise(['deathblow'], ['skel', 5, 5], ['skel', 4, 6]);
  H.wren.x = 4;
  H.wren.y = 5;
  a.hp = b.hp = 1;
  f.use(H.wren, 'dagger', 5, 5);
  assert.ok(!H.wren.acted);
  f.use(H.wren, 'dagger', 4, 6);
  assert.ok(H.wren.acted, 'once a round');
  [f, H, a, b] = wise(['volley'], ['guard', 5, 3], ['guard', 6, 3]);
  H.brannoc.x = 5;
  H.brannoc.y = 4;
  f.use(H.wren, 'volley', 5, 3);
  assert.ok(a.hp < a.max && b.hp < b.max && H.brannoc.hp === H.brannoc.max);
});
test("Isaude's talents", () => {
  assert.equal(new Fight({ seed: 3, talents: ['balm'] }).heroes[3].uses.cure, 3);
  let [f, H, a] = wise(['circle', 'balm'], ['guard', 9, 9]);
  H.wren.hp = H.brannoc.hp = 5;
  f.use(H.isaude, 'cure', H.wren.x, H.wren.y);
  assert.ok(H.wren.hp >= 15 && H.brannoc.hp >= 10);
  [f, H, a] = wise(['scour'], ['guard', 2, 3]);
  f.use(H.isaude, 'turn');
  assert.ok(a.hp < a.max);
  [f, H, a] = wise(['ward'], ['skel', 5, 5]);
  const p = f.odds(a, H.wren, null).p;
  f.use(H.isaude, 'bless');
  assert.equal(H.wren.blessed, 5);
  assert.ok(
    f.events.some(e => e.e === 'aura' && e.s === 'bless'),
    'a choir sings',
  );
  assert.equal(f.odds(a, H.wren, null).p, p - 10);
  [f, H, a] = wise(['smite'], ['prior', 1, 3]);
  f.use(H.isaude, 'smite', 1, 3);
  assert.ok(a.max - a.hp >= 7);
  // It is a spell: it is cast from a distance, and no weapon is swung.
  [f, H, a] = wise(['smite'], ['prior', 6, 3]);
  assert.ok(f.use(H.isaude, 'smite', 6, 3));
  assert.ok(a.hp < a.max);
  const seen = f.take();
  assert.ok(seen.some(e => e.e === 'shot' && e.kind === 'smite' && e.t === a.id));
  assert.ok(!seen.some(e => e.e === 'melee'));
  [f, H] = wise(['smite'], ['prior', 7, 3]);
  assert.ok(!f.use(H.isaude, 'smite', 7, 3));
  [f, H] = wise(['miracle'], ['guard', 9, 9]);
  f.hurt(H.wren, 99);
  H.isaude.uses.miracle = 1;
  f.take();
  f.use(H.isaude, 'miracle');
  const healed = f.take().filter(e => e.e === 'heal');
  assert.ok(healed.length && healed.every(e => e.u === undefined), 'a Miracle is heard once and not again for everybody it heals');
  assert.ok(!H.wren.down && H.wren.hp === 15);
  [f, H, a] = wise(['light'], ['guard', 5, 3]);
  H.wren.x = 5;
  H.wren.y = 4;
  H.isaude.uses.light = 1;
  f.use(H.isaude, 'light', 5, 3);
  assert.ok(a.hp < a.max && H.wren.hp === H.wren.max);
});
test('two hundred fights with everything learned that can be learned together run to an end', () => {
  for (let i = 0; i < 200; i++) {
    const T = Object.values(CLASS)
        .map(c => TREE[c])
        .flatMap((t, j) => [...t[0], ...t[1], t[2][(i >> j) & 1]]),
      f = new Fight({
        seed: base + i,
        depth: 2,
        talents: T,
        potions: 1,
        goal: ['seal', 'slay', 'prior'][i % 3],
        ...(i % 3 === 2 ? { pack: ['prior', 'ghoul', 'skel', 'archer'] } : {}),
      });
    autoplay(f, 40);
    if (i % 20 === 0)
      assert.deepEqual(JSON.parse(JSON.stringify(Fight.from(JSON.parse(JSON.stringify(f))))), JSON.parse(JSON.stringify(f)));
  }
});

test('every map offers a choice at most steps, and every stop on it can be reached and left', () => {
  let forks = 0,
    steps = 0;
  for (let i = 0; i < 300; i++) {
    const N = Object.values(Run.newRun(base + i).map);
    for (const n of N) {
      if (n.l < Run.LAST) {
        assert.ok(n.to.length, 'a dead end');
        steps++;
        if (n.to.length > 1) forks++;
      }
      if (n.l)
        assert.ok(
          N.some(m => m.to.includes(n.id)),
          'nobody can get here',
        );
      for (const t of n.to)
        for (const m of N)
          if (m.l === n.l && m.lane > n.lane)
            for (const u of m.to) assert.ok(Number(u.split('-')[1]) >= Number(t.split('-')[1]), 'paths cross');
    }
    for (const [l, k] of [
      [3, 'vault'],
      [4, 'camp'],
      [5, 'vault'],
      [7, 'camp'],
    ])
      assert.ok(
        N.some(n => n.l === l && n.k === k),
        `no ${k} on step ${l}`,
      );
  }
  assert.ok(forks / steps > 0.45, (forks / steps).toFixed(2));
});
test('no way through the map has fewer than three fights before the Prior', () => {
  for (let s = 1; s < 300; s++) {
    const M = Run.newRun(s).map,
      least = n => (n.k === 'fight' || n.k === 'vault' ? 1 : 0) + (n.to.length ? Math.min(...n.to.map(i => least(M[i]))) : 0);
    for (const n of Object.values(M)) if (!n.l) assert.ok(least(n) >= 3, `map ${s}`);
  }
});
test('a fight saved half way goes on exactly as it would have', () => {
  const f = new Fight({ seed: base + 9, depth: 1, potions: 2 });
  autoplay(f, 2);
  if (f.over) return;
  const g = Fight.from(JSON.parse(JSON.stringify(f)));
  autoplay(f, 40);
  autoplay(g, 40);
  assert.equal(JSON.stringify(f), JSON.stringify(g));
});
test('a fight that was decided when the game was closed is still decided after loading', () => {
  const R = Run.newRun(4);
  Run.go(R, Run.ways(R)[0]);
  R.stage = 'fight';
  const F = Run.battle(R);
  F.over = 'won';
  F.events.push({ k: 'won' });
  R.fight = F.toJSON();
  const Q = Run.load(JSON.stringify(R)),
    G = Fight.from(Q.fight);
  assert.equal(G.over, 'won');
  assert.equal(G.take().length, 0);
  Run.won(Q, G);
  assert.equal(Q.stage, 'reward');
  assert.equal(Q.offers.length, 3);
});
test('a vault is won when everybody in it has fallen, and the Prior ends his fight when he falls last', () => {
  const v = new Fight({ seed: 4, goal: 'slay', pack: ['skel', 'skel'] });
  assert.ok(Object.values(v.props).includes('chest'));
  assert.ok(!v.forecast(v.heroes[0], 'seal', v.bell.x, v.bell.y).ok);
  for (const e of [...v.foes]) v.hurt(e, 99);
  assert.equal(v.over, 'won');
  const p = new Fight({ seed: 4, goal: 'prior', pack: ['prior', 'skel'] }),
    b = p.foes.find(e => e.boss);
  p.hurt(
    p.foes.find(e => !e.boss),
    99,
  );
  assert.equal(p.over, null);
  p.foeTurn(b);
  assert.ok(p.doom.tiles.length, 'the floor is marked a turn before it bursts');
  assert.ok(p.snap().doom);
  p.hurt(b, 999);
  assert.equal(p.over, 'won');
});
test('when a boss falls, those who rose from his bell fall with him, and only the others have to be beaten', () => {
  for (const boss of ['prior', 'corvane', 'halvard']) {
    const f = new Fight({ seed: 4, goal: 'prior', pack: [boss, 'skel'] }),
      b = f.foes.find(e => e.boss);
    f.toll = 1;
    f.newRound();
    f.foeTurn(b);
    assert.ok(f.doom);
    const n = f.foes.length;
    assert.ok(n > 2);
    f.take();
    f.hurt(b, 999);
    const L = f.take();
    assert.equal(f.over, null);
    const up = f.units.filter(u => u.risen);
    assert.ok(up.length && up.every(u => u.dead));
    assert.equal(f.foes.length, n - 1 - up.length);
    assert.deepEqual(
      L.find(e => e.e === 'rest').L,
      up.map(u => u.id),
    );
    assert.equal(f.doom, null, 'the marked floor goes with him');
    assert.ok(L.some(e => e.e === 'banner' && /Finish those/.test(e.s)) && !L.some(e => e.e === 'won'));
    for (const h of f.heroes) h.hp = h.max = 999;
    const g = Fight.from(JSON.parse(JSON.stringify(f)));
    for (let i = 0; i < 6; i++) g.endTurn();
    assert.ok(!g.take().some(e => e.e === 'rise' || e.e === 'toll'));
    assert.equal(g.over, null);
    for (const e of [...g.foes]) g.hurt(e, 999);
    assert.equal(g.over, 'won');
  }
});
test('improvements and finds add up in the name and in the fight', () => {
  const R = Run.newRun(3);
  assert.equal(Run.called(R, 'brannoc', 'w'), 'Long Sword');
  Run.improve(R, 'brannoc', 'w');
  assert.equal(Run.called(R, 'brannoc', 'w'), 'Long Sword +1');
  R.gear.push('sword2');
  assert.equal(Run.called(R, 'brannoc', 'w'), 'The Old Guard +3');
  Run.improve(R, 'corvin', 'w');
  Run.go(R, Run.ways(R)[0]);
  const f = Run.battle(R),
    b = f.heroes.find(h => h.kind === 'brannoc'),
    c = f.heroes.find(h => h.kind === 'corvin');
  assert.deepEqual([b.hit, b.plus], [3, 3]);
  assert.equal(f.save(f.foes[0], c), f.foes[0].sv - 5);
});
test('a lost fight can be tried again unless the run is grim, and a broken save is refused', () => {
  const R = Run.newRun(3);
  Run.go(R, Run.ways(R)[0]);
  const hp = { ...R.hp };
  Run.lose(R);
  assert.ok(Run.again(R));
  assert.equal(R.stage, 'prep');
  assert.deepEqual(R.hp, hp);
  const G = Run.newRun(3, true);
  Run.go(G, Run.ways(G)[0]);
  Run.lose(G);
  assert.ok(!Run.again(G));
  assert.equal(Run.load('{'), null);
  assert.equal(Run.load('{"v":9}'), null);
  assert.equal(Run.load(null), null);
});
test('every choice met on the way does something and can be read', () => {
  for (const [id, T] of Object.entries(Run.TALES))
    T.o.forEach((o, i) => {
      for (const luck of [0, 1]) {
        const R = Run.newRun(5);
        R.stage = 'event';
        R.tale = { id, said: null };
        R.gold = 100;
        R.s = luck ? 77 : 1234;
        assert.ok(Run.choose(R, i), `${id} ${i}`);
        assert.ok(R.tale.said.length > 20 && !R.tale.said.includes('undefined'));
      }
    });
});
/** A floor with a barrel at (3, 5) and Brannoc on its left. */
const cask = (...foes) => {
  const [f, H, ...L] = floor(...foes);
  f.props['3,5'] = 'barrel';
  H.brannoc.x = 2;
  H.brannoc.y = 5;
  return [f, H, ...L];
};
test('anybody can kick a barrel into somebody, who is hurt and stands in oil', () => {
  for (const k of ['brannoc', 'corvin', 'wren', 'isaude']) {
    const [f, H, a] = cask(['guard', 6, 5]);
    H.brannoc.x = 0;
    H[k].x = 2;
    H[k].y = 5;
    const F = f.forecast(H[k], 'kick', 3, 5);
    assert.ok(F.ok, k);
    assert.deepEqual(F.roll.at(-1), [5, 5]);
    assert.equal(F.struck, a.id);
    const was = a.hp;
    assert.ok(f.use(H[k], 'kick', 3, 5));
    assert.ok(H[k].acted);
    assert.ok(was - a.hp >= 3 && was - a.hp <= 8, 'as was foretold');
    assert.ok(!f.props['3,5']);
    assert.equal(f.surf['6,5'].k, 'grease');
    assert.equal(Object.keys(f.surf).length, 5);
  }
});
test('a barrel rolls to the wall or to the foot of a step, and over a drop', () => {
  const [f, H] = cask(['guard', 0, 9]);
  assert.deepEqual(f.forecast(H.brannoc, 'kick', 3, 5).roll.at(-1), [GW - 1, 5]);
  f.h[5][7] = 8;
  assert.deepEqual(f.forecast(H.brannoc, 'kick', 3, 5).roll.at(-1), [6, 5]);
  assert.ok(!f.forecast(H.brannoc, 'kick', 3, 5).tiles.some(p => p.join() === '7,5'), 'oil does not run uphill');
  f.h[5][7] = 0;
  f.h[5][2] = f.h[5][3] = f.h[5][4] = 16;
  assert.deepEqual(f.forecast(H.brannoc, 'kick', 3, 5).roll.at(-1), [GW - 1, 5]);
});
test('a barrel that is stuck or too far away cannot be kicked', () => {
  const [f, H] = cask(['guard', 0, 9]);
  f.props['4,5'] = 'pillar';
  assert.equal(f.forecast(H.brannoc, 'kick', 3, 5).why, 'No space to roll');
  assert.ok(!f.use(H.brannoc, 'kick', 3, 5));
  assert.ok(!H.brannoc.acted);
  assert.equal(f.forecast(H.corvin, 'kick', 3, 5).why, 'Stand beside it');
});
test('a barrel kicked into fire explodes there, and oil beside fire burns', () => {
  const [f, H, a] = cask(['guard', 7, 6]);
  f.surf['6,5'] = { k: 'fire', t: 3 };
  const F = f.forecast(H.brannoc, 'kick', 3, 5),
    was = a.hp;
  assert.ok(F.fiery);
  assert.ok(F.hits.some(h => h.id === a.id));
  f.use(H.brannoc, 'kick', 3, 5);
  assert.ok(a.hp < was);
  assert.ok(!Object.values(f.props).includes('barrel'));
  const [q, K] = cask(['guard', 6, 5]);
  q.surf['7,6'] = { k: 'fire', t: 3 };
  q.use(K.brannoc, 'kick', 3, 5);
  assert.equal(q.surf['6,5'].k, 'fire');
});
test('a friend in the way is named before the kick', () => {
  const [f, H] = cask(['guard', 0, 9]);
  H.wren.x = 6;
  H.wren.y = 5;
  assert.ok(f.forecast(H.brannoc, 'kick', 3, 5).hits.some(h => h.id === H.wren.id && h.ally));
});
test('every barrel of many rooms can be kicked from every side without breaking anything', () => {
  let n = 0;
  for (let i = 0; i < 60; i++) {
    const start = new Fight({ seed: base + i });
    for (const k in start.props)
      if (start.props[k] === 'barrel') {
        const [x, y] = k.split(',').map(Number);
        for (const [a, b] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [1, 1],
          [-1, -1],
        ]) {
          const f = Fight.from(start.toJSON()),
            u = f.heroes[1];
          if (!f.h[y + b] || f.h[y + b][x + a] === undefined || f.props[[x + a, y + b]] || f.at(x + a, y + b)) continue;
          u.x = x + a;
          u.y = y + b;
          if (f.use(u, 'kick', x, y)) n++;
          check(f);
        }
      }
  }
  assert.ok(n > 200, String(n));
});

test('every square that an attack can come from is known, the best one first', () => {
  const [f, H] = wise([], ['guard', 5, 5]),
    u = H.brannoc,
    L = f.approaches(u, { x: 5, y: 5 }, 'sword'),
    b = f.approach(u, { x: 5, y: 5 }, 'sword');
  if (L.length) assert.deepEqual([b.x, b.y], [L[0].x, L[0].y]);
  u.x = 5;
  u.y = 8;
  const N = f.approaches(u, { x: 5, y: 5 }, 'sword');
  assert.ok(N.length > 1, 'there is more than one side');
  for (const q of N) {
    assert.ok(Math.max(Math.abs(q.x - 5), Math.abs(q.y - 5)) <= 2);
    assert.ok(q.F.ok);
    if (q.path.length) assert.deepEqual(q.path.at(-1), [q.x, q.y]);
  }
});

// The skills of each class are on its bar, and those of thieves and rangers can be used from there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './sim/load.mjs';
const M = await load(),
  { R } = M;
const make = (cls, o = {}) =>
  R.makeCharacter({
    name: 'Ada',
    race: 'human',
    cls,
    sex: 'f',
    align: 'Neutral Good',
    spec: cls === 'fighter' ? 'sword' : null,
    ab: { str: 16, dex: 16, con: 15, int: 15, wis: 15, cha: 17 },
    look: { hair: '#222', cloth: '#333', cloak: '#444' },
    ...o,
  });
const begin = (cls, id = 'l1') => {
  const g = new M.Game(fakeUI());
  g.lights = () => {};
  g.start(make(cls), 'standard');
  g.enter(id);
  for (const f of g.foes) f.dispose();
  g.foes = [];
  g.items = [];
  return g;
};
const run = (g, s) => {
    for (let t = 0; t < s; t += 0.05) {
      g.tick(0.05);
      clock.run(0.05);
    }
  },
  ids = g => g.bar.map(b => b.id),
  THIEF = ['stealth', 'silent', 'locks', 'traps'];
const free = (g, r = 1.2) => {
  const h = g.hero;
  for (let q = 0; q < 6.28; q += 0.2) {
    const x = h.x + Math.cos(q) * r,
      z = h.z + Math.sin(q) * r;
    if (g.world.walkable(x, z, 0.3) && g.world.clear(h.x, h.z, x, z)) return { x, z };
  }
};

test('every class has its own actions on the bar', () => {
  for (const cls of ['fighter', 'paladin', 'ranger', 'cleric', 'thief', 'mage']) {
    const g = begin(cls),
      b = ids(g);
    assert.ok(b.length >= 2, cls);
    for (const k of M.skillsOf(g.hero.ch)) assert.ok(b.includes(k), cls + k);
  }
  assert.deepEqual(ids(begin('thief')), THIEF);
  assert.ok(ids(begin('ranger')).includes('track'));
});
test('an older save gains the new skills once, and what is taken off stays off', () => {
  let g = begin('thief'),
    c = g.hero.ch;
  delete c.trade;
  delete c.off;
  c.bar = [{ t: 'skill', id: 'stealth' }];
  g.save('1');
  assert.ok(g.load('1'));
  assert.deepEqual(ids(g), THIEF);
  g.setBar(g.hero, { t: 'skill', id: 'locks' }, false);
  g.save('1');
  g.load('1');
  assert.ok(!ids(g).includes('locks'));
  g.growBar(g.hero);
  assert.ok(!ids(g).includes('locks'));
});
test('Open Locks picks the nearest lock, and never breaks it open', () => {
  const g = begin('thief'),
    h = g.hero,
    W = g.world;
  g.traps = [];
  g.uses = [];
  assert.ok(!g.orderSkill(h, 'locks', {}));
  const o = { locked: true, isOpen: false },
    p = free(g);
  W.known[W.map.i(Math.floor(p.x), Math.floor(p.z))] = 1;
  g.uses.push({
    ...p,
    range: 1.9,
    door: o,
    act: () => {
      if (g.tryLock(o, 15)) o.locked = false;
    },
  });
  h.st.skills.ol = -99;
  h.refresh = () => {};
  let n = 0;
  do {
    o.tried = 0;
    assert.ok(g.orderSkill(h, 'locks', {}));
    run(g, 0.3);
  } while (!o.locked && (o.locked = true) && ++n < 40);
  assert.equal(o.tried, h.st.lv);
  assert.ok(o.locked);
  const logs = g.ui.logs.length;
  g.orderSkill(h, 'locks', {});
  run(g, 0.3);
  assert.ok(o.locked);
  assert.ok(!g.ui.logs.slice(logs).some(s => /break/.test(s)));
  assert.ok(!g.picker);
  h.st.skills.ol = 999;
  for (let k = 0; k < 40 && o.locked; k++) {
    o.tried = 0;
    g.orderSkill(h, 'locks', {});
    run(g, 0.3);
  }
  assert.ok(!o.locked);
});
test('Find and Remove Traps searches first, and then disarms what it finds', () => {
  const g = begin('thief'),
    h = g.hero;
  h.refresh = () => {};
  h.st.skills.ft = 95;
  const p = free(g),
    t = { ...p, type: 'dart', seen: false, done: false, by: Object.fromEntries(g.party.map(q => [q.id, 1])) };
  g.traps = [t];
  for (let k = 0; k < 60 && !t.seen; k++) {
    t.sought = {};
    h.trapsCd = 0;
    assert.ok(g.orderSkill(h, 'traps', {}));
    run(g, 1.2);
  }
  assert.ok(t.seen);
  assert.ok(!t.done);
  for (let k = 0; k < 60 && !t.done; k++) {
    t.tried = {};
    h.trapsCd = 0;
    assert.ok(g.orderSkill(h, 'traps', {}));
    run(g, 1.2);
  }
  assert.ok(t.done);
});
test('a failed search cannot be repeated until the thief gains a level', () => {
  const g = begin('thief'),
    h = g.hero,
    t = { ...free(g), type: 'dart' };
  h.st.skills.ft = -999;
  g.traps = [t];
  g.searchTraps(h);
  h.st.skills.ft = 95;
  for (let k = 0; k < 50; k++) g.searchTraps(h);
  assert.ok(!t.seen);
});
test('Move Silently is switched on and off, slows the walk, and ends with a blow', () => {
  const g = begin('thief'),
    h = g.hero,
    v = g.speed(h);
  assert.ok(g.skill(h, 'silent'));
  assert.ok(h.buffs.quiet);
  assert.ok(g.speed(h) < v);
  assert.ok(g.skill(h, 'silent'));
  assert.ok(!h.buffs.quiet);
  g.skill(h, 'silent');
  const f = g.spawnFoe({ m: 'zombie', ...free(g) });
  g.strike(h, f);
  assert.ok(!h.buffs.quiet);
});
test('Track names the side of the screen where the nearest enemy is', () => {
  const g = begin('ranger'),
    h = g.hero,
    at = (x, z) => {
      g.foes = [{ x: h.x + x, z: h.z + z }];
      g.ui.logs.length = 0;
      g.track(h);
      g.foes = [];
      return g.ui.logs.at(-1);
    };
  for (const [x, z, w] of [
    [5, -5, 'right'],
    [-5, 5, 'left'],
    [-5, -5, 'top'],
    [5, 5, 'bottom'],
    [5, 0, 'lower right'],
    [-5, 0, 'upper left'],
    [0, -5, 'upper right'],
    [0, 5, 'lower left'],
  ])
    assert.ok(at(x, z).includes(`towards the ${w} of`), w);
  g.track(h);
  assert.match(g.ui.logs.at(-1), /no tracks/);
});
test('in a turn, picking a lock uses the action', () => {
  const g = begin('thief'),
    h = g.hero,
    W = g.world,
    o = { locked: true },
    p = free(g);
  g.uses = [{ ...p, range: 1.9, door: o, act: () => g.tryLock(o, 15) }];
  W.known[W.map.i(Math.floor(p.x), Math.floor(p.z))] = 1;
  g.turns = { cur: h, phase: 'act', acted: 0, swings: 0, left: 1, stamp: 1, n: 1, t0: 0 };
  assert.ok(g.orderSkill(h, 'locks', {}));
  g.orderTick(h, 0.05);
  assert.equal(g.turns.acted, 1);
  assert.ok(!g.orderSkill(h, 'locks', {}));
  g.turns = null;
});
test('Move Silently ends when a fight begins in plain view, whoever was noticed', () => {
  const g = begin('thief'),
    h = g.hero;
  g.traps = [];
  g.skill(h, 'silent');
  const f = g.spawnFoe({ m: 'zombie', ...free(g) });
  f.hp = f.maxhp = 500;
  h.hp = h.maxhp = 500;
  g.alertPack(f);
  for (let t = 0; t < 3 && h.buffs.quiet; t += 0.05) {
    f.act = null;
    g.strike = () => {};
    g.tick(0.05);
    clock.run(0.05);
  }
  assert.ok(g.fight?.begun);
  assert.ok(!h.buffs.quiet);
});

// Named enemies, lamp oil, and what the smith can do with gold and bell iron.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './sim/load.mjs';
const M = await load(),
  { R, I, D, CH } = M;
function setup(level = 'l1', mode = 'free', cls = 'fighter') {
  const g = new M.Game(fakeUI());
  g.lights = () => {};
  g.start(
    R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls,
      sex: 'f',
      align: 'Lawful Good',
      spec: null,
      ab: { str: 15, dex: 13, con: 14, int: 17, wis: 13, cha: 12 },
      exStr: 50,
      look: { hair: '#222222', cloth: '#333333', cloak: '#444444' },
    }),
    'standard',
    mode,
  );
  if (level !== 'town') g.enter(level);
  return g;
}
const run = (g, s) => {
    for (let t = 0; t < s; t += 0.05) {
      g.paused = false;
      g.tick(0.05);
      clock.run(0.05);
    }
  },
  empty = g => {
    for (const f of g.foes) f.dispose();
    g.foes = [];
    g.traps = [];
    return g;
  };
const near = (g, m, r = 1.5, o = {}) => {
  const h = g.hero,
    p = g.freeNear(h.x + r, h.z) || g.freeNear(h.x, h.z);
  return g.spawnFoe({ m, ...p, alert: true, ...o });
};
const champ = (g, L, m = 'skeleton', o = {}) => near(g, m, 1.5, { champ: L, name: 'Rake the Test', ...o });

test('each level has its champions, and only one creature of a pack is chosen', () => {
  for (const [id, n] of [
    ['l1', 1],
    ['l2', 2],
    ['l3', 2],
    ['l4', 2],
    ['l5', 3],
    ['l6', 0],
  ]) {
    const g = setup(id),
      L = g.foes.filter(f => f.champ);
    assert.equal(L.length, n, id);
    assert.equal(new Set(L.map(f => f.pack)).size, n);
    for (const f of L) {
      assert.ok(!f.boss && !f.unique);
      assert.equal(f.champ.length, id === 'l4' || id === 'l5' ? 2 : 1);
      assert.notEqual(g.nameOf(f), f.M.n);
    }
  }
  for (let i = 0; i < 12; i++)
    assert.ok(
      !setup('l1').foes.some(f => f.champ?.some(k => k === 'bursting' || k === 'swift')),
      'nothing on the first level explodes or strikes twice',
    );
});
test('a champion is stronger than its kind, and leaves the kind as it was', () => {
  const was = structuredClone(D.MONSTERS.skeleton),
    g = empty(setup()),
    f = champ(g, ['ironhide', 'swift']);
  assert.equal(f.ac(), was.ac - 4);
  assert.ok(f.M.mv > was.mv && f.M.apr > (was.apr || 1) && f.M.xp === was.xp * 3 && f.maxhp > 7);
  assert.deepEqual(D.MONSTERS.skeleton, was);
  assert.ok(!g.cowed(f));
});
test('a champion survives saving and loading with its name, marks and wounds', () => {
  const g = setup(),
    f = g.foes.find(f => f.champ);
  f.hp = f.maxhp - 3;
  const was = [f.name, f.champ, f.hp, f.maxhp, f.M.thac0];
  assert.ok(g.save('4'));
  const q = new M.Game(fakeUI());
  q.lights = () => {};
  assert.ok(q.load('4'));
  const e = q.foes.find(f => f.champ);
  assert.deepEqual([e.name, e.champ, e.hp, e.maxhp, e.M.thac0], was);
});
test('a save from before there were champions keeps its levels and its enemies', () => {
  const g = setup('l1');
  g.save('5');
  const s = JSON.parse(localStorage.getItem('ninthbell.5'));
  for (const f of s.levels.l1.foes) delete f.champ;
  s.levels.l1.v = 5;
  s.levels.l1.props = {};
  delete s.flags.champs;
  localStorage.setItem('ninthbell.5', JSON.stringify(s));
  assert.ok(g.load('5'));
  assert.ok(!g.foes.some(f => f.champ));
  assert.ok(!g.world.dyn.some(d => d.kind === 'oil'));
  run(g, 1);
  g.enter('l2');
  assert.equal(g.foes.filter(f => f.champ).length, 2);
});
test('fire does nothing to a burning champion, and cold does half as much again', () => {
  const g = empty(setup()),
    f = champ(g, ['burning'], 'skeleton', { maxhp: 100 });
  g.damage(f, 10, { type: 'fire' });
  assert.equal(f.hp, 100);
  g.damage(f, 10, { type: 'cold' });
  assert.equal(f.hp, 85);
  assert.ok(!g.know('skeleton').t.fireImm);
});
test('a thirsting champion heals, a burning one burns, and a thorned one hurts whoever strikes it by hand', () => {
  const g = empty(setup()),
    h = g.hero;
  h.maxhp = h.hp = 200;
  const t = champ(g, ['thirsting'], 'skeleton', { maxhp: 100, hp: 50 });
  g.riders(t, h, 10);
  assert.equal(t.hp, 55);
  const b = champ(g, ['burning']);
  g.riders(b, h, 1);
  assert.ok(h.hp < 200);
  const k = champ(g, ['thorned'], 'skeleton', { maxhp: 100 }),
    was = h.hp;
  g.damage(k, 5, { src: h, melee: false });
  assert.equal(h.hp, was);
  g.damage(k, 5, { src: h, melee: true });
  assert.ok(h.hp < was);
});
test('a commanding champion helps those near it, but not itself, and they do not run', () => {
  const g = empty(setup('l3')),
    a = near(g, 'gnoll');
  assert.equal(g.led(a), 0);
  assert.ok(g.cowed(a));
  const c = champ(g, ['commanding'], 'gnoll');
  assert.equal(g.led(a), 2);
  assert.equal(g.led(c), 0);
  assert.ok(!g.cowed(a));
  g.kill(c);
  assert.equal(g.led(a), 0);
  assert.ok(g.cowed(a));
});
test('packs strike better on the deeper levels, but not on levels from older saves', () => {
  for (const [id, n] of [
    ['l3', 0],
    ['l4', 1],
    ['l5', 2],
  ]) {
    const g = empty(setup(id)),
      f = near(g, 'gnoll');
    assert.equal(g.keen(f), n);
    g.levels[id].v = 5;
    assert.equal(g.keen(f), 0);
  }
});
test('a champion cannot be charmed', () => {
  const g = empty(setup('l3'));
  assert.ok(g.charmable(near(g, 'gnoll')));
  assert.ok(!g.charmable(champ(g, ['swift'], 'gnoll')));
});
test('a champion leaves a splinter and something magical, and the journal remembers it', () => {
  const g = empty(setup()),
    f = champ(g, ['thorned']);
  g.items = [];
  g.meet(f);
  assert.match(CH.hunted(g.flags.champs)[0], /still alive/);
  g.kill(f, g.hero);
  assert.equal(g.flags.iron, 1);
  assert.ok(g.items.some(i => i.item && I.isMagic(i.item)));
  assert.match(CH.hunted(g.flags.champs)[0], /^I killed Rake the Test, a Skeleton/);
});
test('a bursting champion explodes among friend and foe', () => {
  const g = empty(setup('l3')),
    h = g.hero;
  h.maxhp = h.hp = 300;
  const f = champ(g, ['bursting'], 'gnoll'),
    o = near(g, 'ogre', 1.5, { maxhp: 300 });
  o.x = f.x;
  o.z = f.z;
  h.x = f.x;
  h.z = f.z;
  g.kill(f, h);
  g.runTasks(true);
  assert.ok(h.hp < 300);
  assert.ok(o.hp < 300);
});

test('lamp oil never cuts anything off, and the rest of the level is as it was', () => {
  for (const id of ['l1', 'l2', 'l3', 'l4', 'l5']) {
    let n = 0;
    for (let s = 1; s < 60; s++) {
      const a = M.generate(id, s * 991, {}, 5),
        b = M.generate(id, s * 991, {}, 6),
        oil = b.props.filter(p => p.k === 'oil');
      n += oil.length;
      assert.deepEqual(b.spawns, a.spawns);
      assert.ok(
        !b.spawns.some(q => !b.walk(Math.floor(q.x), Math.floor(q.z)) && a.walk(Math.floor(q.x), Math.floor(q.z))),
        `${id} seed ${s} has an enemy inside a barrel`,
      );
      assert.deepEqual(
        b.props.slice(0, a.props.length).map(p => [p.k, p.x, p.z]),
        a.props.map(p => [p.k, p.x, p.z]),
      );
      const A = M.bfs(a, ...a.start),
        B = M.bfs(b, ...b.start);
      for (let i = 0; i < A.length; i++)
        if (A[i] >= 0 && B[i] < 0)
          assert.ok(
            oil.some(p => b.i(Math.floor(p.x), Math.floor(p.z)) === i),
            `${id} seed ${s} lost a tile`,
          );
    }
    assert.ok(n > 120, `${id} has only ${n} barrels in 59 levels`);
  }
});
const byOil = (mode = 'free') => {
  for (let i = 0; i < 30; i++) {
    const g = empty(setup('l3', mode)),
      D = g.world.dyn.find(d => d.kind === 'oil');
    if (!D) continue;
    for (const [a, b] of [
      [4, 0],
      [-4, 0],
      [0, 4],
      [0, -4],
    ]) {
      const x = D.p.x + a,
        z = D.p.z + b;
      if (g.world.walkable(x, z) && g.world.los({ x, z }, D.p)) {
        g.hero.x = x;
        g.hero.z = z;
        return { g, D, on: d => ({ x: D.p.x + (a / 4) * d, z: D.p.z + (b / 4) * d }) };
      } // on(d) is d tiles from the barrel, on the clear line to the hero
    }
  }
  assert.fail('no barrel in the open');
};
test('throwing a light at oil burns whoever stands beside it, once, and it stays gone', () => {
  const { g, D, on } = byOil(),
    f = g.spawnFoe({ m: 'ogre', ...on(0.9), maxhp: 300 }),
    u = g.uses.find(u => u.far && u.x === D.p.x && u.z === D.p.z);
  f.buff('hold', 30);
  g.give(g.hero, { k: 'use', o: u });
  run(g, 2);
  assert.ok(f.hp < 300);
  const hp = f.hp;
  assert.equal(g.levels.l3.props[D.p.i], 1);
  assert.equal(g.ignite(g.hero, D), false);
  g.burst(D);
  assert.equal(f.hp, hp);
  assert.ok(u.gone());
  assert.ok(!g.world.map.block[g.world.map.i(Math.floor(D.p.x), Math.floor(D.p.z))]);
});
test('a fireball sets off the oil that it reaches', () => {
  const { g, D } = byOil();
  g.kindle(D.p.x + 1, D.p.z, 2);
  run(g, 0.5);
  assert.equal(g.levels.l3.props[D.p.i], 1);
});
test('a fire trap sets off the oil beside it', () => {
  const { g, D } = byOil();
  g.spring('fire', D.p.x + 1, D.p.z, g.hero);
  run(g, 0.5);
  assert.equal(g.levels.l3.props[D.p.i], 1);
});
test('in a turn-based fight, lighting oil is the one action of the turn', () => {
  const { g, D, on } = byOil('turns'),
    p = on(2),
    f = g.spawnFoe({ m: 'ogre', ...p, maxhp: 400, alert: true });
  g.hero.maxhp = g.hero.hp = 900;
  f.maxhp = f.hp = 400;
  for (let i = 0; i < 600 && g.mover !== g.hero; i++) run(g, 0.05);
  assert.ok(g.mover === g.hero, 'the hero never got a turn');
  g.turns.acted = 1;
  assert.equal(g.ignite(g.hero, D), false);
  g.turns.acted = 0;
  assert.equal(g.ignite(g.hero, D), true);
  assert.equal(g.turns.acted, 1);
  assert.equal(g.mayAct(g.hero), false);
});
test('a companion lights oil only when it catches two enemies and no friend', () => {
  const { g, D, on } = byOil(),
    a = g.hero,
    at = () => g.spawnFoe({ m: 'gnoll', ...on(0.9), alert: true }),
    one = at();
  one.hp = 10;
  assert.equal(g.useOil(a, [one]), false);
  const two = at(),
    was = [a.x, a.z];
  Object.assign(a, on(1.5));
  assert.equal(g.useOil(a, [one, two]), false);
  [a.x, a.z] = was;
  assert.equal(g.useOil(a, [one, two]), true);
});

test('the smith improves gear for gold, then for gold and bell iron, up to +4', () => {
  const g = setup('town'),
    i = (g.hero.ch.equip.main = I.mk('longsword'));
  g.refreshAll();
  g.goldN = 100;
  assert.equal(g.improve(i), false);
  assert.equal(i.plus, 0);
  g.goldN = 600;
  const hit = g.hero.st.hit;
  assert.ok(g.improve(i));
  assert.deepEqual([i.plus, i.name, g.goldN], [1, 'Long Sword +1', 0]);
  assert.equal(g.hero.st.hit, hit + 1);
  g.goldN = 1e5;
  assert.equal(g.improve(i), false, 'the second needs a splinter');
  g.flags.iron = 6;
  for (const n of [2, 3, 4]) {
    assert.ok(g.improve(i));
    assert.equal(i.name, `Long Sword +${n}`);
  }
  assert.equal(g.flags.iron, 0);
  assert.equal(g.goldN, 1e5 - 17000);
  g.flags.iron = 9;
  assert.equal(g.improve(i), false);
  assert.equal(g.temper(i), null);
});
test('improved gear never sells for more than it cost, and only known weapons and armour can be improved', () => {
  const g = setup('town');
  for (const b of ['longsword', 'plate', 'shield']) {
    const i = I.mk(b),
      was = g.offer(i);
    g.goldN = 1e5;
    g.flags.iron = 6;
    for (let k = 0; k < 4; k++) assert.ok(g.improve(i));
    assert.ok(g.offer(i) - was < 1e5 - g.goldN);
  }
  const u = I.enchant(I.mk('mace'), 1);
  assert.equal(g.temper(u), null);
  assert.equal(g.temper(I.mk('ringj')), null);
  const n = I.named('gravel');
  g.flags.iron = 9;
  g.goldN = 1e5;
  assert.ok(g.improve(n));
  assert.equal(n.name, 'Quarryman +3');
});
test('a creature caught by a web in mid-leap does not hold up the fight', () => {
  const g = empty(setup('l2', 'turns')),
    h = g.hero;
  h.maxhp = h.hp = 900;
  const f = near(g, 'ghoul', 2, { maxhp: 400 });
  for (let i = 0; i < 900 && !(g.turns?.cur === f && g.turns.phase === 'act'); i++) {
    if (g.mover) g.endTurn();
    run(g, 0.05);
  }
  assert.ok(g.turns?.cur === f, 'the ghoul never got a turn ' + JSON.stringify([g.turns?.phase, g.turns?.cur?.name, f.x, f.hp]));
  f.act = null;
  f.rush = { dx: 1, dz: 0, left: 3, v: 10.5, leap: 1, t: h, hit: new Set() };
  f.buff('web', 9);
  const n = g.turns.stamp;
  run(g, 3);
  assert.ok(!f.rush);
  assert.ok(g.turns.stamp > n);
});

// What happens once a fight is over, and what a mage can always do.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './sim/load.mjs';
const M = await load(),
  { R, D, I, dist } = M;
function setup(cls = 'mage') {
  const ui = fakeUI(),
    g = new M.Game(ui);
  g.lights = () => {};
  g.start(
    R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls,
      sex: 'f',
      align: 'Lawful Good',
      spec: null,
      ab: { str: 15, dex: 13, con: 14, int: 16, wis: 13, cha: 12 },
      exStr: 50,
      look: { hair: '#222', cloth: '#333', cloak: '#444' },
    }),
    'standard',
  );
  g.enter('l1');
  for (const f of g.foes) f.dispose();
  g.foes = [];
  g.items = [];
  g.traps = [];
  g.opt.auto = { fight: false, hurt: false, done: false };
  g.hero.refresh = () => {};
  g.hero.hp = g.hero.maxhp = 400;
  return g;
}
const spot = (g, a, b) => {
  const h = g.hero;
  for (const lo of [a, 1.6])
    for (let d = lo; d < b; d += 0.4)
      for (let q = 0; q < 6.28; q += 0.3) {
        const x = h.x + Math.cos(q) * d,
          z = h.z + Math.sin(q) * d;
        if (g.world.walkable(x, z, 0.3) && g.world.clear(h.x, h.z, x, z) && !g.items.some(i => dist(i, { x, z }) < 0.8)) return { x, z };
      }
  assert.fail('no room');
};
const foe = (g, m = 'zombie', hp = 300) => {
  const f = g.spawnFoe({ m, ...spot(g, 3.4, 7), alert: true });
  f.hp = f.maxhp = hp;
  f.buffs.held = { t: 99, max: 99 };
  return f;
};
const run = (g, s) => {
  for (let t = 0; t < s; t += 0.05) {
    g.tick(0.05);
    clock.run(0.05);
  }
};

test('a fight ends when no enemy has been in sight for a while, even if one is still alert nearby', () => {
  const g = setup(),
    f = foe(g);
  run(g, 1);
  assert.equal(g.inFight, true);
  const sees = g.world.sees;
  g.world.sees = () => false;
  g.struck = null;
  run(g, 3);
  assert.equal(g.inFight, true);
  run(g, 4);
  assert.equal(g.inFight, false);
  assert.equal(g.fight, null);
  run(g, 2);
  assert.equal(g.inFight, false);
  g.world.sees = sees;
  run(g, 1);
  assert.equal(g.inFight, true);
  assert.ok(f.alert);
});
test('coming back to the window ends the pause, but not in the middle of a fight', () => {
  const g = setup(),
    leave = () => {
      g.setPause(true, 'Paused while you were away');
      g.away = true;
    };
  leave();
  g.back();
  assert.equal(g.paused, false);
  g.setPause(true);
  g.back();
  assert.equal(g.paused, true);
  g.setPause(false);
  foe(g);
  run(g, 1);
  leave();
  g.back();
  assert.equal(g.paused, true);
});
test('one order picks up everything nearby except what the player has put down', () => {
  const g = setup(),
    h = g.hero,
    gold = g.goldN;
  for (let i = 0; i < 3; i++) {
    const p = spot(g, 2, 7);
    i ? g.dropAt(I.mk('dagger'), p.x, p.z, 0, true) : g.dropAt(null, p.x, p.z, 25, true);
  }
  const old = I.mk('staff');
  g.pack.push(old);
  g.drop(old);
  const n = g.pack.length;
  run(g, 0.3);
  assert.equal(g.loot().length, 3);
  g.collect();
  run(g, 14);
  assert.equal(g.goldN, gold + 25);
  assert.equal(g.pack.length, n + 2);
  assert.equal(g.items.length, 1);
  assert.equal(h.order, null);
});
test('nobody goes looting in the middle of a fight', () => {
  const g = setup(),
    p = spot(g, 2, 7);
  g.dropAt(I.mk('dagger'), p.x, p.z, 0, true);
  foe(g);
  run(g, 1);
  g.collect();
  assert.ok(!g.hero.order);
  assert.equal(g.items.length, 1);
});
test('Spark never runs out, repeats until the enemy is dead, and leaves room for an attack', () => {
  const g = setup(),
    h = g.hero,
    f = foe(g);
  h.ch.ready = {};
  run(g, 0.5);
  assert.equal(g.casts(h, 'spark'), Infinity);
  assert.ok(g.orderSpell(h, 'spark', { target: f, x: f.x, z: f.z }));
  run(g, 25);
  assert.ok(f.hp < 290, `only ${300 - f.hp} damage`);
  assert.equal(h.order.id, 'spark');
  f.hp = 1;
  run(g, 12);
  assert.ok(f.dead);
  assert.equal(h.order, null);
  const c = g.foes.length && foe(g);
  h.act = null;
  h.cd = 0;
  h.sparkCd = 0;
  run(g, 0.3);
  g.cast(h, 'spark', { target: c, x: c.x, z: c.z });
  assert.ok(h.cd <= 0);
});
test('a dazzled enemy is worse at hitting', () => {
  const g = setup(),
    h = g.hero,
    f = foe(g),
    i = M.rnd.i;
  const th = () => {
    const L = [];
    g.log = s => L.push(String(s));
    M.rnd.i = () => 2;
    try {
      g.strike(f, h);
    } finally {
      M.rnd.i = i;
    }
    return +/needed (\d+)/.exec(L.join())[1];
  };
  f.M = { ...f.M, thac0: 14 };
  const a = th();
  f.buffs.dazzle = { t: 9, max: 9 };
  assert.equal(th(), Math.min(20, a + 4));
});
test('using the last memorised spell says so and makes Spark the chosen spell', () => {
  const g = setup(),
    h = g.hero,
    f = foe(g),
    L = [];
  g.log = s => L.push(s);
  h.ch.ready = { magicMissile: 1 };
  h.ch.pick = 'magicMissile';
  assert.ok(g.cast(h, 'magicMissile', { target: f, x: f.x, z: f.z }));
  assert.equal(h.ch.pick, 'spark');
  assert.ok(L.some(s => /no spells left in memory/.test(s)));
});
test('a mage from an older save gains the cantrips once', () => {
  const g = setup(),
    c = g.hero.ch;
  delete c.cantrips;
  c.bar = [{ t: 'spell', id: 'magicMissile' }];
  g.save('1');
  assert.ok(g.load(M.Game.name('1')));
  const b = g.hero.ch.bar;
  assert.deepEqual(
    b.map(o => o.id),
    ['spark', 'dazzle', 'magicMissile'],
  );
  b.splice(1, 1);
  g.save('1');
  g.load(M.Game.name('1'));
  assert.deepEqual(
    g.hero.ch.bar.map(o => o.id),
    ['spark', 'magicMissile'],
  );
});
test('dead creatures lie still', () => {
  for (const m of ['rat', 'spider', 'skeleton', 'hound']) {
    const g = setup(),
      f = foe(g, m);
    g.kill(f, g.hero);
    run(g, 2);
    const pose = () =>
      f.rig.bones.map(b => [b.rotation.x, b.rotation.y, b.rotation.z, b.position.y].map(n => n.toFixed(4)).join()).join('|');
    const a = pose();
    run(g, 1);
    assert.equal(pose(), a, m);
  }
});
test('a mage who gains a level is never offered a cantrip or a spell already in the book', () => {
  const S = D.SPELLS,
    start = D.START_SPELLS.mage;
  assert.ok(R.spellChoices(S, start, 1).every(k => S[k].lvl === 1));
  assert.deepEqual(R.spellChoices(S, Object.keys(S), 1), []);
  assert.deepEqual(R.nextSpells(2), { at: 3, lvl: 2 });
  assert.equal(R.nextSpells(10), null);
  const two = R.spellChoices(S, start, 2);
  assert.ok(two.length > 1 && two.every(k => S[k].lvl > 0) && S[two[0]].lvl === 2);
  assert.ok(!R.spellChoices(S, [...start, two[0]], 5).some(k => S[k].lvl === 0 || k === two[0]));
});

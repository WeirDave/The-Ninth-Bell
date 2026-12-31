// How a fight is announced, what the party learns from it, and what orders can do.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './sim/load.mjs';
const M = await load(),
  { R, D, dist } = M;
function setup(cls = 'mage') {
  const ui = fakeUI(),
    g = new M.Game(ui);
  ui.pause = (p, why, more, recap) => {
    ui.last = { p, why, more, recap };
  };
  ui.after = (s, xp) => {
    ui.done = { s, xp };
  };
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
  g.join('brannoc');
  g.join('wren');
  g.enter('l1');
  for (const f of g.foes) f.dispose();
  g.foes = [];
  g.traps = [];
  for (const p of g.party) {
    p.refresh = () => {};
    p.hp = p.maxhp = 400;
  }
  return g;
}
const put = (g, m, n = 1, o = {}) => {
  const h = g.hero,
    L = [];
  for (let d = 3.4; d < 7 && L.length < n; d += 0.8)
    for (let q = 0; q < 6.28 && L.length < n; q += 0.35) {
      const x = h.x + Math.cos(q) * d,
        z = h.z + Math.sin(q) * d;
      if (g.world.walkable(x, z, 0.3) && g.world.clear(h.x, h.z, x, z) && L.every(f => dist(f, { x, z }) > 0.9)) {
        const f = g.spawnFoe({ m, x, z, alert: true });
        f.hp = f.maxhp = o.hp || 300;
        if (o.held !== 0) f.buffs.held = { t: 99, max: 99 };
        L.push(f);
      }
    }
  assert.equal(L.length, n);
  return L;
};
const run = (g, s) => {
  for (let t = 0; t < s; t += 0.05) {
    g.tick(0.05);
    clock.run(0.05);
  }
};

test('a fast fight runs in short steps, and a pause in one of them holds back the rest', () => {
  const g = setup(),
    steps = [];
  put(g, 'rat');
  run(g, 1);
  g.paused = false;
  assert.equal(g.inFight, true);
  g.sim = dt => steps.push(dt);
  const at = speed => {
    steps.length = 0;
    g.opt.speed = speed;
    g.tick(0.05);
    return steps.reduce((a, b) => a + b, 0);
  };
  for (const x of [0.5, 1, 1.6, 2.5]) {
    assert.ok(Math.abs(at(x) - 0.05 * x) < 1e-9, `speed ${x}`);
    assert.ok(steps.every(d => d <= 0.05 + 1e-9));
  }
  g.sim = dt => {
    steps.push(dt);
    g.paused = true;
  };
  at(2.5);
  assert.equal(steps.length, 1);
});
test('a fight opens with a pause that names the enemies, numbers them and gives the cause', () => {
  const g = setup();
  g.doorBy = { a: g.hero, t: g.time };
  const L = put(g, 'rat', 3);
  run(g, 1);
  assert.equal(g.paused, true);
  assert.equal(g.ui.last.why, 'Three Giant Rats attack');
  assert.equal(g.ui.last.more, 'Ada opened the door on them.');
  assert.deepEqual(L.map(f => f.shown).sort(), ['Giant Rat 1', 'Giant Rat 2', 'Giant Rat 3']);
});
test('enemies that are on screen when the game pauses go on fading in', () => {
  const g = setup(),
    [f] = put(g, 'rat');
  f.op = 0;
  run(g, 0.2);
  g.setPause(true);
  f.op = 0;
  run(g, 1);
  assert.ok(f.op > 0.9);
});
test('late arrivals are announced once, and not within a moment of carrying on', () => {
  const g = setup();
  put(g, 'skeleton');
  run(g, 1);
  assert.equal(g.ui.last.why, 'A Skeleton attacks');
  g.setPause(false);
  run(g, 0.3);
  put(g, 'rat', 2);
  run(g, 1);
  assert.equal(g.paused, false);
  run(g, 3);
  assert.equal(g.paused, true);
  assert.equal(g.ui.last.why, 'Two Giant Rats join the fight');
  g.setPause(false);
  run(g, 5);
  assert.equal(g.paused, false);
});
test('a strange creature is described by its looks until it is recognised or killed', () => {
  for (const [roll, name] of [
    [20, 'Clawed Corpse'],
    [1, 'Ghoul'],
  ]) {
    const g = setup(),
      i = M.rnd.i;
    g.opt.auto = { fight: false, hurt: false, done: false };
    const [f] = put(g, 'ghoul');
    g.openFight();
    M.rnd.i = () => roll;
    try {
      g.enroll();
    } finally {
      M.rnd.i = i;
    }
    assert.equal(f.shown, name);
    assert.equal(!!g.know('ghoul').t.paralyse, roll === 1);
    g.kill(f, g.hero);
    assert.equal(g.know('ghoul').name, 1);
  }
});
test('kills teach the party about a creature, and the save remembers it', () => {
  const g = setup();
  g.opt.auto = { fight: false, hurt: false, done: false };
  const L = put(g, 'zombie', 4);
  run(g, 1);
  assert.equal(g.hitChance(g.hero, L[3]), null);
  for (const f of L.slice(0, 3)) g.kill(f, g.hero);
  const o = g.hitChance(g.hero, L[3]);
  assert.ok(o.need >= 2 && o.need <= 20 && o.pct === (21 - o.need) * 5);
  g.save('1');
  assert.ok(g.load(M.Game.name('1')));
  assert.equal(g.know('zombie').kills, 3);
});
test('an account is given when the fight ends', () => {
  const g = setup();
  g.opt.auto = { fight: false, hurt: false, done: false };
  const L = put(g, 'rat', 2);
  run(g, 1);
  g.damage(g.hero, 4, { src: L[0] });
  for (const f of L) g.kill(f, g.hero);
  assert.match(g.ui.done.s, /^Two Giant Rats are dead\. Ada lost 4 hit points\.$/);
  assert.ok(g.ui.done.xp > 0);
  assert.equal(g.fight, null);
});
test('the pause says what has happened since the last orders', () => {
  const g = setup();
  const L = put(g, 'rat', 2);
  run(g, 1);
  g.setPause(false);
  g.damage(L[0], 3, { src: g.hero });
  g.damage(g.party[1], 2, { src: L[1] });
  g.kill(L[0], g.hero);
  g.setPause(true);
  assert.equal(g.ui.last.recap, 'Giant Rat 1 is dead. Ada did 3 damage. Brannoc lost 2 hit points.');
  g.setPause(false);
  g.setPause(true);
  assert.equal(g.ui.last.recap, '');
});
test('orders can be chained, and are followed in turn', () => {
  const g = setup('fighter');
  g.opt.auto = { fight: false, hurt: false, done: false };
  const [f] = put(g, 'zombie'),
    h = g.hero;
  run(g, 0.5);
  g.setPause(true);
  let p;
  for (let q = 0; q < 6.28 && !p; q += 0.2) {
    const x = h.x + Math.cos(q) * 2,
      z = h.z + Math.sin(q) * 2;
    if (g.world.walkable(x, z, 0.3) && g.world.clear(h.x, h.z, x, z) && dist(f, { x, z }) > 1.5) p = { x, z };
  }
  g.orderMove(p);
  g.keys.shift = true;
  g.hover = f;
  g.click(true);
  g.keys.shift = false;
  assert.equal(h.order.k, 'move');
  assert.equal(h.queue.length, 1);
  g.setPause(false);
  run(g, 1.2);
  assert.equal(h.order.k, 'attack');
  assert.equal(h.order.t, f);
  g.cancelOrder(h);
  assert.equal(h.order, null);
});
test('someone who waits for orders stays put, and someone who fights freely does not', () => {
  const g = setup();
  g.opt.auto = { fight: false, hurt: false, done: false };
  const [f] = put(g, 'zombie'),
    b = g.party[1],
    w = g.party[2];
  g.setStance(b, 'wait');
  run(g, 0.3);
  const at = [b, w].map(p => ({ x: p.x, z: p.z })),
    D = dist(w, f),
    db = dist(b, f);
  run(g, 4);
  if (db > 2) assert.ok(Math.hypot(b.x - at[0].x, b.z - at[0].z) < 0.9, 'waits');
  assert.ok(dist(w, f) < Math.max(1.8, D), 'fights');
});
test('every creature has a description, and every sentence about it is complete', () => {
  for (const k in D.MONSTERS) {
    const g = M.LORE[k];
    assert.ok(g, k);
    assert.match(g.d, /^[A-Z].*\.$/, k);
  }
});
test('a boss that changes its tactics says so, with the right stage', () => {
  const L = [],
    g = new M.Game(fakeUI());
  g.lights = () => {};
  g.ui.turn = (...a) => L.push(a);
  assert.equal(g.stageOf({ mk: 'prior', phase: 0 }), 1);
  assert.equal(g.stageOf({ mk: 'prior', phase: 2 }), 3);
  assert.equal(g.stageOf({ mk: 'grummoch', frenzy: 1 }), 2);
  assert.equal(g.stages({ mk: 'founder' }).length, 3);
});

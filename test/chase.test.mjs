// A companion finishes a chase, and an archer cannot back away for ever.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './sim/load.mjs';
const M = await load(),
  { R, dist } = M;
const setup = () => {
  const g = new M.Game(fakeUI());
  g.lights = () => {};
  g.poseActor = a => {
    a.op = 1;
    a.rig.group.position.set(a.x, 0, a.z);
  };
  g.start(
    R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls: 'fighter',
      sex: 'f',
      align: 'Lawful Good',
      spec: 'sword',
      ab: { str: 15, dex: 13, con: 14, int: 16, wis: 13, cha: 12 },
      look: {},
    }),
    'standard',
  );
  g.join('brannoc');
  g.enter('l1');
  for (const f of g.foes) f.dispose();
  g.foes = [];
  g.traps = [];
  for (const p of g.party) {
    p.maxhp = p.hp = 900;
    p.refresh = () => {};
  }
  g.opt.auto = {};
  return g;
};
const spot = (g, ok) => {
  const h = g.hero,
    W = g.world;
  for (let r = 4; r < 11; r += 0.5)
    for (let q = 0; q < 6.28; q += 0.1) {
      const x = h.x + Math.cos(q) * r,
        z = h.z + Math.sin(q) * r;
      if (W.walkable(x, z, 0.3) && ok(x, z, W)) {
        const p = W.path(h, { x, z }, true),
          e = p?.at(-1);
        if (e && Math.hypot(e.x - x, e.z - z) < 1) return { x, z };
      }
    }
  return null;
};
const run = (g, s, f) => {
  for (let t = 0; t < s; t += 0.05) {
    if (g.paused) g.setPause(false);
    for (const p of g.party) p.hp = 900;
    f?.();
    g.tick(0.05);
    clock.run(0.05);
  }
};
test('a companion follows an enemy that has gone out of sight', () => {
  const g = setup(),
    h = g.hero,
    b = g.party[1],
    p = spot(g, (x, z, W) => !W.los({ x, z }, h));
  assert.ok(p, 'there is somewhere out of sight');
  const f = g.spawnFoe({ m: 'skelarcher', ...p, alert: true });
  f.hp = f.maxhp = 900;
  f.immobile0 = 1;
  g.setStance(b, 'free');
  g.setStance(h, 'wait');
  b.hunt = { t: f, until: g.time + 7 };
  const x = f.x,
    z = f.z;
  let near = 99;
  run(g, 7, () => {
    f.x = x;
    f.z = z;
    f.path = null;
    near = Math.min(near, dist(b, f));
  });
  assert.ok(near < 1.8, 'closest approach ' + near);
});
test('an archer is caught and killed within a reasonable time', () => {
  let slow = 0;
  for (let i = 0; i < 5; i++) {
    const g = setup(),
      p = spot(g, (x, z, W) => W.los({ x, z }, g.hero));
    const f = g.spawnFoe({ m: 'skelarcher', ...p, alert: true });
    f.hp = f.maxhp = 25;
    g.setStance(g.party[1], 'free');
    g.setStance(g.hero, 'wait');
    let t = 0;
    while (!f.dead && t < 60) {
      run(g, 1);
      t++;
    }
    assert.ok(f.dead, 'still alive after a minute');
    assert.ok((f.backed || 0) <= 2);
    slow = Math.max(slow, t);
  }
  console.log('longest chase', slow, 'seconds');
});

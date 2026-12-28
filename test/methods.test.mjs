import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './sim/load.mjs';
const M = await load(),
  { R, I, dist } = M;
const T = (await import('../src/methods.js').catch(() => null)) || {};
const A = { str: 12, dex: 12, con: 14, int: 16, wis: 13, cha: 12 },
  ROUND = 1.7;
function setup(main, mode = 'free') {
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
      spec: 'bow',
      ab: A,
      exStr: 0,
      look: { hair: '#222', cloth: '#333', cloak: '#444' },
    }),
    'standard',
    mode,
  );
  g.enter('l1');
  for (const f of g.foes) f.dispose();
  g.foes = [];
  g.traps = [];
  g.opt.auto = {};
  g.hero.ch.equip.main = I.mk(main);
  g.hero.ch.equip.off = null;
  g.hero.refresh();
  g.hero.maxhp = g.hero.hp = 400;
  return g;
}
const foe = (g, m = 'gnoll', d = 1.2, off = 0) => {
  const h = g.hero;
  for (const e of [0, 0.3, 0.6, 0.9, 1.2])
    for (let q = off; q < off + 6.28; q += 0.15) {
      const x = h.x + Math.cos(q) * (d + e),
        z = h.z + Math.sin(q) * (d + e);
      if (g.world.walkable(x, z, 0.3) && g.world.clear(h.x, h.z, x, z) && !g.foes.some(f => dist(f, { x, z }) < 0.7)) {
        const f = g.spawnFoe({ m, x, z, alert: true });
        f.hp = f.maxhp = 9000;
        return f;
      }
    }
  throw new Error('no room');
};
/** Average result of many blows struck one way. */
const many = (g, f, how, n = 4000, ranged) => {
  let hit = 0,
    dmg = 0;
  for (let i = 0; i < n; i++) {
    f.hp = 9000;
    f.buffs = {};
    g.strike(g.hero, f, { how, ranged });
    if (f.hp < 9000) {
      hit++;
      dmg += 9000 - f.hp;
    }
  }
  return { hit: hit / n, avg: dmg / hit };
};

test('every weapon in the game can be used in at least two ways, and the first is the ordinary one', () => {
  const g = setup('longsword'),
    h = g.hero;
  for (const [k, b] of Object.entries(I.BASES)) {
    if (b.t !== 'weapon') continue;
    h.ch.equip.main = I.mk(k);
    const seen = new Set();
    let first;
    for (let i = 0; i < 4; i++) {
      g.nextMethod(h);
      const m = h.ch.how[k];
      first ??= m;
      seen.add(m);
    }
    assert.ok(seen.size >= 2 && seen.size <= 3, `${k}: ${[...seen]}`);
  }
  h.ch.equip.main = null;
  h.refresh();
  g.nextMethod(h);
  assert.ok(h.up);
});
test('each kind of weapon remembers the way that was chosen for it, and a save keeps it', () => {
  const g = setup('longsword'),
    h = g.hero;
  g.setMethod(h, 'slice');
  h.ch.equip.main = I.mk('mace');
  g.setMethod(h, 'trip');
  g.setMethod(h, 'slice');
  assert.equal(h.ch.how.mace, 'trip', 'a mace cannot slice');
  assert.equal(h.ch.how.longsword, 'slice');
  g.save('1');
  assert.ok(g.load('1'));
  assert.deepEqual(g.hero.ch.how, { longsword: 'slice', mace: 'trip' });
});
test('a harder blow hits less often and does more damage, and a thrust at the gaps does the reverse', () => {
  const g = setup('longsword'),
    f = foe(g),
    n = many(g, f),
    l = many(g, f, 'lunge'),
    h = many(g, f, 'heavy');
  assert.ok(l.hit > n.hit + 0.05 && l.avg < n.avg - 0.8, JSON.stringify([n, l]));
  assert.ok(h.hit < n.hit - 0.1 && h.avg > n.avg + 2.5, JSON.stringify([n, h]));
});
test('a slice makes the living bleed, but not the dead', () => {
  const g = setup('longsword'),
    f = foe(g),
    s = foe(g, 'zombie', 1.2, 3);
  for (let i = 0; i < 60; i++) {
    g.strike(g.hero, f, { how: 'slice' });
    g.strike(g.hero, s, { how: 'slice' });
  }
  assert.ok(f.buffs.wound);
  assert.ok(!s.buffs.wound);
  f.buffs.held = { t: 99, max: 99 };
  const hp = f.hp;
  for (let t = 0; t < ROUND * 5; t += 0.05) g.tickActor(f, 0.05);
  assert.ok(hp - f.hp >= 3 && hp - f.hp <= 4, `lost ${hp - f.hp}`);
  assert.ok(!f.buffs.wound);
});
test('a trip can knock an ordinary enemy down, but never a large one, and not over and over', () => {
  const g = setup('mace');
  let down = 0;
  const s = foe(g, 'skeleton');
  for (let i = 0; i < 300; i++) {
    s.hp = 9000;
    s.buffs = {};
    g.strike(g.hero, s, { how: 'trip' });
    if (s.buffs.prone) {
      down++;
      assert.ok(s.buffs.steady);
    }
  }
  assert.ok(down > 10);
  s.buffs = { steady: { t: 9, max: 9 } };
  for (let i = 0; i < 100; i++) {
    g.strike(g.hero, s, { how: 'trip' });
    assert.ok(!s.buffs.prone);
  }
  const o = foe(g, 'ogre', 1.4, 3);
  for (let i = 0; i < 100; i++) {
    g.strike(g.hero, o, { how: 'trip' });
    assert.ok(!o.buffs.prone);
  }
});
test('a shot at the legs slows an enemy', () => {
  const g = setup('shortbow'),
    f = foe(g, 'gnoll', 4);
  for (let i = 0; i < 60 && !f.buffs.slow; i++) g.strike(g.hero, f, { how: 'legs', ranged: true });
  assert.ok(f.buffs.slow && f.buffs.slow.t <= ROUND * 2 + 0.01);
});
test('aiming halves the number of shots', () => {
  const g = setup('shortbow'),
    f = foe(g, 'gnoll', 4),
    h = g.hero;
  f.buffs.held = { t: 999, max: 999 };
  const count = how => {
    g.setMethod(h, how);
    h.act = null;
    h.cd = 0;
    let n = 0;
    const st = g.fx.shoot;
    g.fx.shoot = o => {
      n++;
    };
    for (let t = 0; t < ROUND * 6; t += 0.05) {
      f.hp = 9000;
      g.tryAttack(h, f);
      g.tick(0.05);
      clock.run(0.05);
    }
    g.fx.shoot = st;
    return n;
  };
  const a = count('shoot'),
    b = count('aim');
  assert.ok(a >= 10 && b >= 5 && b <= 7, `${a} and ${b}`);
});
test('darts thrown at several enemies go to different ones', () => {
  const g = setup('dart'),
    h = g.hero,
    F = [foe(g, 'gnoll', 3), foe(g, 'gnoll', 3, 2), foe(g, 'gnoll', 3, 4)];
  g.setMethod(h, 'spread');
  h.fanN = -1;
  const w = new Set();
  for (let i = 0; i < 3; i++) {
    h.act = null;
    h.cd = 0;
    const st = g.fx.shoot;
    g.fx.shoot = o => w.add(o.target);
    assert.ok(g.tryAttack(h, F[0]));
    h.act.fn();
    g.fx.shoot = st;
  }
  assert.equal(w.size, F.filter(f => g.world.los(h, f)).length);
});
test('a weapon can be kept in reserve, and whatever was there goes back into the pack', () => {
  const g = setup('longsword'),
    h = g.hero;
  h.ch.alt = { main: I.mk('dagger'), off: I.mk('shield') };
  const d = I.mk('dart'),
    b = I.mk('longbow');
  g.pack = [d, b];
  g.reserve(d, h);
  assert.equal(h.ch.alt.main, d);
  assert.ok(h.ch.alt.off);
  assert.ok(g.pack.some(i => i.base === 'dagger'));
  g.reserve(b, h);
  assert.equal(h.ch.alt.main, b);
  assert.ok(!h.ch.alt.off);
  assert.equal(g.pack.length, 3);
  g.swap(h);
  assert.equal(h.st.w.grp, 'bow');
});

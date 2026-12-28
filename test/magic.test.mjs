// Every spell can be drawn, and its shapes are cleared away afterwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './sim/load.mjs';
const M = await load(),
  { R, D } = M;
test('every spell draws something, and leaves nothing behind', () => {
  const ui = fakeUI(),
    g = new M.Game(ui);
  g.lights = () => {};
  ui.fading = false;
  g.start(
    R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls: 'mage',
      sex: 'f',
      align: 'Lawful Good',
      spec: null,
      ab: { str: 15, dex: 15, con: 14, int: 17, wis: 13, cha: 12 },
      look: { hair: '#222', cloth: '#333', cloak: '#444' },
    }),
    'standard',
  );
  g.join('brannoc');
  g.enter('l5');
  for (const f of g.foes) f.dispose();
  g.foes = [];
  const h = g.hero,
    p = g.pitchAt(h);
  h.x = p.x;
  h.z = p.z;
  const run = s => {
    for (let t = 0; t < s; t += 0.05) {
      if (g.paused) g.setPause(false);
      h.hp = h.maxhp = 500;
      g.party[1].hp = g.party[1].maxhp;
      g.tick(0.05);
      clock.run(0.05);
    }
  };
  run(1);
  assert.equal(g.fx.temp.length, 0, 'warming up is over');
  for (const [id, s] of Object.entries(D.SPELLS)) {
    g.fx.clear();
    let f = null;
    for (let q = 0; q < 6.3 && !f; q += 0.3) {
      const x = h.x + Math.cos(q) * 2.4,
        z = h.z + Math.sin(q) * 2.4;
      if (g.world.walkable(x, z, 0.4)) f = g.spawnFoe({ m: 'gnoll', x, z, alert: true });
    }
    f.maxhp = f.hp = 5000;
    f.buff('stun', 99);
    g.party[1].buff('stun', 99);
    const T = s.target === 'ally' ? g.party[1] : s.target === 'self' ? h : f;
    g.effect(h, id, { target: T, x: T.x, z: T.z }, 9, Math.atan2(f.x - h.x, f.z - h.z));
    let most = 0;
    for (let i = 0; i < 12; i++) {
      run(0.1);
      most = Math.max(most, g.fx.temp.length);
    }
    assert.ok(most > 0, `${id} draws nothing`);
    assert.ok(most < 90, `${id} draws ${most} shapes at once`);
    for (const a of g.party) a.buffs = {};
    f.dispose();
    for (const t of g.thralls) t.dispose();
    g.foes = [];
    g.thralls = [];
    g.zones = [];
    run({ web: 15, grease: 22 }[id] || 6);
    assert.equal(g.fx.temp.length, 0, `${id} leaves ${g.fx.temp.length} shapes behind`);
  }
});
test('a ward stays while the spell lasts, once, and ends with it', () => {
  const ui = fakeUI(),
    g = new M.Game(ui);
  g.lights = () => {};
  ui.fading = false;
  g.start(
    R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls: 'mage',
      sex: 'f',
      align: 'Lawful Good',
      spec: null,
      ab: { str: 15, dex: 15, con: 14, int: 17, wis: 13, cha: 12 },
      look: { hair: '#222', cloth: '#333', cloak: '#444' },
    }),
    'standard',
  );
  const run = s => {
    for (let t = 0; t < s; t += 0.05) {
      g.tick(0.05);
      clock.run(0.05);
    }
  };
  g.vista = 0;
  run(1);
  const n = g.fx.temp.length;
  g.hero.buff('shield', 5);
  run(3);
  assert.equal(g.fx.temp.length, n + 1);
  g.setPause(true);
  run(1);
  g.setPause(false);
  run(0.5);
  assert.equal(g.fx.temp.length, n + 1, 'pausing does not draw it twice');
  run(3);
  assert.equal(g.fx.temp.length, n);
});

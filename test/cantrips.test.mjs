// Cantrips and orisons, choosing them, and an action bar that keeps to what the player wants.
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
  for (let d = a; d < b; d += 0.4)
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

const S = D.SPELLS,
  at = f => ({ target: f, x: f.x, z: f.z }),
  rolls = (n, f) => {
    const i = M.rnd.i;
    M.rnd.i = () => n;
    try {
      return f();
    } finally {
      M.rnd.i = i;
    }
  };
const zero = k => Object.keys(S).filter(q => S[q].lvl === 0 && S[q].cls === k);
test('both classes have a real choice, and a companion begins with the suggested two', () => {
  assert.ok(zero('mage').length >= 6 && zero('cleric').length >= 5);
  for (const c of ['mage', 'cleric']) {
    const g = setup(c);
    assert.deepEqual(g.cantrips(g.hero), D.CANTS[c]);
    for (const k of zero(c)) assert.equal(g.casts(g.hero, k), D.CANTS[c].includes(k) ? Infinity : 0, k);
  }
  assert.deepEqual(setup('fighter').cantrips({ ch: { cls: 'fighter' } }), []);
});
test('every cantrip can be cast and does something', t0 => {
  for (const c of ['mage', 'cleric'])
    for (const k of zero(c)) {
      const g = setup(c),
        h = g.hero,
        f = foe(g);
      f.saveT = () => 99;
      g.svt = () => false;
      h.st.thac0 = -20;
      h.ch.cant = [k];
      const di = M.rnd.i;
      M.rnd.i = (lo, hi) => Math.max(lo, Math.min(hi, 10));
      t0.after(() => (M.rnd.i = di));
      if (k === 'mend') h.hp = 100;
      run(g, 0.2);
      const t = S[k].target === 'enemy' ? f : h;
      f.x = h.x + (f.x - h.x) * 0.7;
      f.z = h.z + (f.z - h.z) * 0.7;
      const x0 = f.x,
        z0 = f.z;
      g.order = null;
      h.act = null;
      assert.ok(g.cast(h, k, at(t)), k);
      assert.equal(g.casts(h, k), Infinity);
      assert.ok(h[k + 'Cd'] > 0);
      let ok = false;
      for (let i = 0; i < 40 && !ok; i++) {
        run(g, 0.05);
        ok =
          f.hp < 300 ||
          f.buffs.dazzle ||
          f.buffs.slow ||
          f.buffs.prone ||
          Math.hypot(f.x - x0, f.z - z0) > 0.8 ||
          h.buffs.cover ||
          h.buffs.guided ||
          (k === 'mend' && h.hp > 100);
      }
      assert.ok(ok, k);
      run(g, 12);
      assert.ok(!(h[k + 'Cd'] > 0), k + ' comes back');
    }
});
test('the healing orison stops at half, and cannot raise the fallen', () => {
  const g = setup('cleric'),
    h = g.hero,
    L = [];
  g.warn = s => L.push(s);
  h.hp = 199;
  assert.ok(g.aimSpell(h, 'mend', at(h)));
  g.effect(h, 'mend', at(h), 1, 0);
  assert.equal(h.hp, 200);
  assert.equal(g.aimSpell(h, 'mend', at(h)), null);
  assert.match(L[0], /already has half/);
});
test('courage and shelter change the numbers', () => {
  const g = setup('cleric'),
    c = g.hero.ch,
    a = R.derive(c, {}),
    b = R.derive(c, { guided: { t: 1 }, cover: { t: 1 } });
  assert.equal(b.hit, a.hit + 2);
  assert.equal(b.ac, a.ac - 2);
});
test('exchanging a cantrip changes the bar too', () => {
  const g = setup(),
    h = g.hero,
    c = h.ch;
  g.bar;
  g.setCantrips(h, ['dazzle']);
  assert.ok(!c.bar.some(b => b.id === 'spark'));
  g.setCantrips(h, ['ember', 'dazzle']);
  assert.equal(c.bar[0].id, 'ember');
  assert.equal(g.casts(h, 'spark'), 0);
  assert.ok(!g.orderSpell(h, 'spark', at(foe(g))));
  g.save('1');
  g.load('1');
  assert.deepEqual(g.cantrips(g.hero), ['ember', 'dazzle']);
  assert.ok(!g.hero.ch.bar.some(b => b.id === 'spark'));
});
test('a new bar shows only what can be cast', () => {
  const g = setup(),
    h = g.hero;
  assert.deepEqual(
    g.bar.map(b => b.id),
    ['spark', 'dazzle', 'magicMissile', 'sleep'],
  );
  assert.ok(g.bar.every(b => g.casts(h, b.id) > 0));
});
test('whatever is taken off the bar stays off after resting, gaining a level and loading', () => {
  const g = setup(),
    c = g.hero.ch;
  g.setBar(g.hero, { t: 'spell', id: 'dazzle' }, false);
  g.setBar(g.hero, { t: 'spell', id: 'sleep' }, false);
  const off = () => !g.hero.ch.bar.some(b => ['dazzle', 'sleep'].includes(b.id));
  g.fullPrep(g.hero);
  assert.ok(off());
  c.xp = 2500;
  g.levelHero();
  assert.ok(off());
  g.save('1');
  g.load('1');
  assert.ok(off());
  g.fullPrep(g.hero);
  assert.ok(off());
  assert.ok(g.setBar(g.hero, { t: 'spell', id: 'sleep' }, true));
  assert.equal(g.hero.ch.bar.filter(b => b.id === 'sleep').length, 1);
});
test('a spell memorised at a rest joins the bar, and a full bar says no', () => {
  const g = setup(),
    h = g.hero;
  g.bar;
  h.ch.memo = { shield: 2 };
  g.fullPrep(h);
  assert.ok(h.ch.bar.some(b => b.id === 'shield'));
  while (h.ch.bar.length < 9) h.ch.bar.push({ t: 'spell', id: 'x' + h.ch.bar.length });
  assert.equal(g.setBar(h, { t: 'spell', id: 'grease' }, true), false);
  assert.equal(h.ch.bar.length, 9);
});
test('a cleric from an older save gains two orisons, and keeps a bar arranged by hand', () => {
  const g = setup('cleric'),
    c = g.hero.ch;
  delete c.cant;
  delete c.cantrips;
  delete c.off;
  c.bar = [{ t: 'spell', id: 'cureLight' }];
  g.save('1');
  assert.ok(g.load('1'));
  assert.deepEqual(
    g.hero.ch.bar.map(b => b.id),
    ['holyLight', 'mend', 'cureLight'],
  );
  g.fullPrep(g.hero);
  assert.ok(!g.hero.ch.bar.some(b => b.id === 'bless'));
});
test('a new character keeps the spells chosen at the start', () => {
  const g = new M.Game(fakeUI());
  g.lights = () => {};
  const ch = R.makeCharacter({
    name: 'Ada',
    race: 'human',
    cls: 'mage',
    sex: 'f',
    align: 'Lawful Good',
    spec: null,
    ab: { str: 10, dex: 13, con: 14, int: 16, wis: 13, cha: 12 },
    look: { hair: '#222', cloth: '#333', cloak: '#444' },
  });
  Object.assign(ch, { cant: ['rime', 'shove'], known: ['grease', 'charmPerson', 'chromaticOrb', 'shield'], memo: { grease: 2 } });
  g.start(ch, 'standard');
  assert.deepEqual(g.hero.ch.known, ['grease', 'charmPerson', 'chromaticOrb', 'shield']);
  assert.deepEqual(g.hero.ch.ready, { grease: 2 });
  assert.deepEqual(
    g.bar.map(b => b.id),
    ['rime', 'shove', 'grease'],
  );
});
test('a mage from an older save can replace the first four spells and keeps the others', () => {
  const g = setup(),
    h = g.hero,
    c = h.ch;
  c.level = 2;
  c.known.push('grease');
  g.bar;
  g.rebook(h, ['magicMissile', 'charmPerson', 'chromaticOrb', 'shield']);
  assert.deepEqual([...c.known].sort(), ['charmPerson', 'chromaticOrb', 'grease', 'magicMissile', 'shield']);
  assert.ok(!c.memo.sleep && !c.ready.sleep && !c.bar.some(b => b.id === 'sleep'));
  g.oweSpells(h);
  assert.equal(c.owe, 0);
});
test('companions use their cantrips', () => {
  const g = setup('cleric'),
    h = g.hero;
  g.join('brannoc');
  const b = g.party[1];
  b.maxhp = 100;
  b.hp = 20;
  b.x = h.x;
  b.z = h.z;
  h.ch.ready = {};
  let got = null;
  g.cast = (x, id, o) => {
    got = [id, o.target];
    return true;
  };
  g.allyMagic(h, []);
  assert.ok(got?.[0] === 'mend' && got[1] === b, String(got?.[0]));
  b.hp = 100;
  got = null;
  const f = foe(g);
  g.world.los = () => true;
  g.allyMagic(h, [f]);
  assert.equal(got[0], 'holyLight');
});
test('a distracted enemy stops what it is doing, but a leader is not fooled', () => {
  const g = setup(),
    h = g.hero,
    f = foe(g, 'gnoll');
  g.svt = () => false;
  f.buffs = {};
  f.act = { t: 0, dur: 1, k: 'slash' };
  g.effect(h, 'shove', at(f), 1, 0);
  assert.ok(f.buffs.stun && !f.act);
  const p = foe(g, 'prior');
  p.buffs = {};
  g.effect(h, 'shove', at(p), 1, 0);
  assert.ok(!p.buffs.stun);
});
test('mage cantrips carry the names in the Compendium', () => {
  assert.deepEqual(
    zero('mage')
      .map(k => S[k].n)
      .sort(),
    ['Chill', 'Coloured Lights', 'Distract', 'Firefinger', 'Haze', 'Spark'],
  );
});

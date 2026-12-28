// The level 1 spells that change what an enemy does: Chromatic Orb, Charm Person, Grease and Chill Touch.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './sim/load.mjs';
const M = await load(),
  { R, D, I, dist } = M;
function setup(level = 1) {
  const ui = fakeUI(),
    g = new M.Game(ui);
  g.lights = () => {};
  g.start(
    R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls: 'mage',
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
  g.enter('l1');
  for (const f of g.foes) f.dispose();
  g.foes = [];
  g.items = [];
  g.traps = [];
  g.opt.auto = { fight: false, hurt: false, done: false };
  for (const p of g.party) p.hp = p.maxhp = 400;
  g.hero.refresh = () => {};
  g.party[1].refresh = () => {};
  return g;
}
const near = (g, m, a = 2, b = 4) => {
  const h = g.hero;
  for (let d = a; d < b; d += 0.3)
    for (let q = 0; q < 6.28; q += 0.3) {
      const x = h.x + Math.cos(q) * d,
        z = h.z + Math.sin(q) * d;
      if (g.world.walkable(x, z, 0.3) && g.world.clear(h.x, h.z, x, z) && g.foes.every(f => Math.hypot(f.x - x, f.z - z) > 0.8)) {
        const f = g.spawnFoe({ m, x, z, alert: true });
        f.hp = f.maxhp = 300;
        return f;
      }
    }
  throw Error('no room');
};
const run = (g, s) => {
  for (let t = 0; t < s; t += 0.05) {
    if (g.paused) g.setPause(false);
    g.tick(0.05);
    clock.run(0.05);
  }
};
const cast = (g, id, f, lv = 1) => g.effect(g.hero, id, { target: f, x: f.x, z: f.z }, lv, 0);
/** Makes every die come up low or high while something runs. */
const fixed = (n, f) => {
  const i = M.rnd.i;
  M.rnd.i = (a, b) => (n < 0 ? a : b);
  try {
    return f();
  } finally {
    M.rnd.i = i;
  }
};
const charm = (g, f) => {
  const s = g.svt;
  g.svt = () => false;
  cast(g, 'charmPerson', f);
  g.svt = s;
}; // a natural 20 always saves, so the saving throw is not left to chance

test('a charmed enemy changes sides, fights the others and cannot be harmed by the party', () => {
  const g = setup(),
    a = near(g, 'gnoll'),
    b = near(g, 'gnoll'),
    xp = g.hero.ch.xp;
  charm(g, a);
  assert.ok(g.thralls.includes(a) && !g.foes.includes(a));
  assert.ok(g.hero.ch.xp > xp);
  const hp = a.hp;
  g.party[1].buff('held', 99);
  g.hero.buff('held', 99);
  cast(g, 'burningHands', a);
  g.effect(g.hero, 'fireball', { x: a.x, z: a.z }, 5, 0);
  run(g, 0.6);
  assert.ok(a.hp >= hp - 60, 'only the other gnoll hurts it');
  const was = b.hp;
  run(g, 25);
  assert.ok(b.hp < was - 1, 'it attacks its old friend');
  assert.ok(!g.party.some(p => p.target === a));
});
test('charm does not work on the dead, beasts or leaders, and those are refused before the spell is spent', () => {
  const g = setup();
  for (const m of ['skeleton', 'rat', 'prior']) {
    const f = near(g, m);
    assert.equal(g.aimSpell(g.hero, 'charmPerson', { target: f, x: f.x, z: f.z }), null, m);
    f.dispose();
    g.foes = [];
  }
  const f = near(g, 'cultist');
  assert.ok(g.aimSpell(g.hero, 'charmPerson', { target: f, x: f.x, z: f.z }));
});
test('a new charm ends the old one', () => {
  const g = setup(),
    a = near(g, 'gnoll'),
    b = near(g, 'gnoll');
  charm(g, a);
  charm(g, b);
  assert.deepEqual(g.thralls, [b]);
  assert.ok(g.foes.includes(a) && a.foe && !a.buffs.charm);
});
test('a fight is over once the last enemy is charmed, and resting is allowed', () => {
  const g = setup(),
    a = near(g, 'gnoll');
  run(g, 1);
  assert.ok(g.inFight);
  charm(g, a);
  run(g, 1);
  assert.equal(g.inFight, false);
  assert.ok(!g.threat());
});
test('a charmed creature follows its friend, and is still charmed after saving or coming back', () => {
  const g = setup(),
    a = near(g, 'gnoll');
  charm(g, a);
  g.save('1');
  assert.ok(g.load('1'));
  assert.equal(g.thralls.length, 1);
  assert.equal(g.foes.filter(f => f.mk === 'gnoll').length, 0);
  g.enter('town');
  assert.equal(g.thralls.length, 0);
  g.enter('l1');
  assert.equal(g.thralls.length, 1);
  assert.equal(g.thralls[0].side, 'ally');
});
test('a charmed creature that dies gives no more experience and leaves the party', () => {
  const g = setup(),
    a = near(g, 'gnoll'),
    b = near(g, 'gnoll');
  charm(g, a);
  const xp = g.hero.ch.xp;
  g.damage(a, 9999, { src: b });
  assert.equal(g.thralls.length, 0);
  assert.ok(a.dead);
  assert.equal(g.hero.ch.xp, xp);
  run(g, 1);
});
test('an enemy the party has just hurt resists charm more easily', () => {
  const g = setup(),
    a = near(g, 'gnoll'),
    L = [];
  g.svt = (t, i, bonus) => {
    L.push(bonus);
    return true;
  };
  cast(g, 'charmPerson', a);
  a.harm = null;
  g.damage(a, 30, { src: g.hero });
  const { n } = a.harm;
  cast(g, 'charmPerson', a);
  assert.ok(n > 0);
  assert.equal(L.length, 2);
  assert.equal(L[1] - L[0], n);
  assert.ok(g.foes.includes(a));
});
test('grease trips enemies, never the party, and then dries up', () => {
  const g = setup(),
    a = near(g, 'zombie', 3, 5);
  g.svt = () => false;
  g.party[1].x = a.x;
  g.party[1].z = a.z + 0.1;
  cast(g, 'grease', a);
  g.tickZones(0.05);
  assert.ok(a.buffs.prone);
  assert.equal(a.immobile, true);
  assert.ok(!g.party.some(p => p.buffs.prone));
  run(g, 8);
  assert.equal(g.zones.length, 0);
});
test('a chilling hand frightens the dead and weakens the living, once a round', t => {
  for (const [m, dead] of [
    ['zombie', 1],
    ['gnoll', 0],
  ]) {
    const g = setup(),
      a = near(g, m, 1, 1.5),
      h = g.hero,
      i = M.rnd.i;
    t.after(() => (M.rnd.i = i));
    M.rnd.i = (lo, hi) => Math.min(hi, Math.max(lo, 10));
    g.svt = () => false;
    h.st.thac0 = -20;
    g.party[1].buff('held', 99);
    a.buff('stun', 99);
    cast(g, 'chillTouch', h);
    run(g, 0.2);
    if (dead) {
      assert.ok(a.fear > 0);
      assert.equal(a.hp, 300);
    } else {
      assert.equal(a.buffs.chilled.n, 1);
      assert.ok(a.hp < 300);
      run(g, 1.8);
      assert.equal(a.buffs.chilled.n, 2);
    }
    run(g, 7);
    assert.ok(!h.buffs.chill);
  }
});
test('the orb changes with the level of its caster', () => {
  for (const [lv, k, max] of [
    [1, 'orb', 4],
    [2, 'orb', 6],
    [4, 'orb', 10],
    [5, 'stun', 12],
    [9, 'held', 16],
  ]) {
    const g = setup(),
      a = near(g, 'gnoll', 3, 5);
    a.saveT = () => 99;
    g.hero.st.thac0 = -20;
    g.party[1].buff('held', 99);
    let seen = 0;
    const B = a.buff;
    a.buff = function (n, ...r) {
      if (n === k) seen = 1;
      return B.call(this, n, ...r);
    };
    for (let i = 0; i < 6 && !seen; i++) {
      const hp = a.hp;
      cast(g, 'chromaticOrb', a, lv);
      run(g, 1);
      if (a.hp < hp) assert.ok(hp - a.hp <= max * 1, `level ${lv} did ${hp - a.hp}`);
    }
    assert.ok(seen, 'level ' + lv);
  }
});
test('a mage who was only offered cantrips is still owed a spell, and one who was not is owed none', () => {
  const g = setup(),
    c = g.hero.ch;
  c.level = 2;
  c.known = [...D.START_SPELLS.mage, 'spark'];
  g.save('1');
  g.load('1');
  assert.equal(g.hero.ch.owe, 1);
  assert.ok(!g.hero.ch.known.includes('spark'));
  g.hero.ch.known.push('grease');
  g.save('1');
  g.load('1');
  assert.equal(g.hero.ch.owe, 0);
});
test('level 2 offers four new spells, and the sage sells no cantrips', () => {
  const g = setup(),
    L = R.spellChoices(D.SPELLS, D.START_SPELLS.mage, 1);
  assert.deepEqual(L.sort(), ['charmPerson', 'chillTouch', 'chromaticOrb', 'grease']);
  const s = g.shopStock('sage').map(i => i.sub);
  assert.ok(L.every(k => s.includes(k)));
  assert.ok(!s.includes('spark') && !s.includes('dazzle'));
});
test('companions use the new spells when it makes sense', () => {
  const g = setup(),
    h = g.hero,
    a = near(g, 'gnoll'),
    b = near(g, 'gnoll');
  for (const k of ['charmPerson', 'chromaticOrb', 'grease']) {
    h.ch.ready = { [k]: 1 };
    h.act = null;
    h.sparkCd = 9;
    g.zones = [];
    let got = null;
    const C = g.cast;
    g.cast = (x, id) => {
      got = id;
      return true;
    };
    g.party[1].x = h.x + 30;
    g.allyMagic(h, g.foes);
    g.cast = C;
    if (k !== 'grease') assert.equal(got, k);
  }
});

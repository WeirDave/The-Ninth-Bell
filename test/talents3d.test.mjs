// The talents of the 3D version: the points, the page's questions, and that each talent does in a fight what its text says.
import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './sim/load.mjs';
import * as Pixel from '../pixel/talents.js';
const M = await load(),
  { R } = M;
const real = M.rnd.i;
afterEach(() => (M.rnd.i = real));
/** Every die shows its highest or its lowest number. */
const high = () => (M.rnd.i = (a, b) => b),
  low = () => (M.rnd.i = a => a);
function setup(cls, { friends = [], level = 8, mode = 'free', talents = [] } = {}) {
  const ui = fakeUI(),
    g = new M.Game(ui);
  g.lights = () => {};
  ui.fading = false;
  g.start(
    R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls,
      sex: 'f',
      align: 'Lawful Good',
      spec: null,
      ab: { str: 15, dex: 15, con: 14, int: 17, wis: 17, cha: 17 },
      exStr: 50,
      look: { hair: '#222', cloth: '#333', cloak: '#444' },
    }),
    'standard',
    mode,
  );
  while (g.hero.ch.level < level) {
    g.hero.ch.xp = R.xpNext(g.hero.ch);
    g.levelHero();
  }
  for (const f of friends) assert.ok(g.join(f));
  g.hero.ch.talents = [...talents];
  g.hero.refresh();
  g.hero.hp = g.hero.maxhp;
  g.enter('l5');
  for (const f of g.foes) f.dispose();
  g.foes = [];
  g.traps = [];
  const p = g.pitchAt(g.hero);
  g.party.forEach((a, i) => {
    a.x = p.x + (i % 2) * 0.9;
    a.z = p.z + (i >> 1) * 0.9;
  });
  return g;
}
/** An enemy that does nothing but stand there. */
function foe(g, dx, dz = 0, o = {}) {
  const h = g.hero;
  for (let q = 0; q < 6.3; q += 0.1) {
    const x = h.x + Math.cos(q) * dx - Math.sin(q) * dz,
      z = h.z + Math.sin(q) * dx + Math.cos(q) * dz;
    if (g.world.walkable(x, z, 0.35) && g.world.los(h, { x, z })) {
      const f = g.spawnFoe({ m: 'gnoll', x, z, alert: true, ...o });
      f.hp = f.maxhp = 500;
      f.buff('held', 1e6);
      return f;
    }
  }
  throw new Error('no room');
}
/** Another enemy beside one. */
function beside(g, f, d = 1.2) {
  for (let q = 0; q < 6.3; q += 0.1) {
    const x = f.x + Math.cos(q) * d,
      z = f.z + Math.sin(q) * d;
    if (
      g.world.walkable(x, z, 0.35) &&
      g.world.los(f, { x, z }) &&
      g.world.los(g.hero, { x, z }) &&
      g.foes.every(o => Math.hypot(o.x - x, o.z - z) > 0.7)
    ) {
      const n = g.spawnFoe({ m: 'gnoll', x, z, alert: true });
      n.hp = n.maxhp = 500;
      n.buff('held', 1e6);
      return n;
    }
  }
  throw new Error('no room');
}
const run = (g, s, until) => {
  for (let t = 0; t < s && !until?.(); t += 0.05) {
    if (g.paused) g.setPause(false);
    g.tick(0.05);
    clock.run(0.05);
  }
};
/** Lets the turns go by until it is somebody's own. */
function untilTurn(g, h, n = 1) {
  run(g, 60, () => {
    const T = g.turns;
    if (T?.phase !== 'act' || T.cur.foe) return false;
    if (T.cur === h && T.n >= n) return true;
    g.endTurn();
  });
  assert.ok(g.turns?.cur === h, 'nobody has a turn');
}
const lost = f => f.maxhp - f.hp;
/** Casts at a target and waits until the spell has worked. */
const cast = (g, id, t) => {
  const c = g.hero.ch;
  if (M.D.SPELLS[id].lvl) {
    if (!c.known.includes(id)) c.known.push(id);
    c.memo[id] = c.ready[id] = 3;
  }
  assert.ok(g.cast(g.hero, id, t && { target: t, x: t.x, z: t.z }), id);
};
const arm = (g, base) => {
  g.hero.ch.equip.main = M.I.mk(base);
  delete g.hero.ch.equip.off;
  g.hero.refresh();
};

test('there is a point for every level up to the eighth, and the trees and costs are those of the pixel version', () => {
  assert.deepEqual(Object.keys(M.TALENTS).sort(), Object.keys(Pixel.TALENTS).sort());
  for (const cls of Object.keys(R.CLASSES)) {
    const c = { cls, level: 1, talents: [] };
    assert.equal(M.owed(c), 1, cls);
    for (const id of Pixel.choicesOf(cls)) {
      const T = M.TALENTS[id];
      assert.ok(T?.n && T.d.length > 20, id);
      assert.ok(!/square/.test(T.d), `${id}: ${T.d}`);
      if (T.ab) assert.ok(M.SKILLS[T.ab], id);
      if (T.base) assert.ok(M.SKILLS[T.base], id);
      for (const s of T.for || []) assert.ok(M.D.SPELLS[s], `${id}: ${s}`);
    }
    c.level = 8;
    for (let k = 0; k < 20 && M.owed(c); k++) c.talents.push(Pixel.choicesOf(cls).find(t => !M.whyNot(c, t)));
    assert.equal(M.pointsOf(c), 0, cls);
    // Two classes have two trees, and no mastery.
    assert.equal(c.talents.some(M.isMastery), !cls.includes('+'), cls);
  }
});
test('learning puts a skill on the bar, taking back removes it, and a won fight settles it', () => {
  const g = setup('ranger', { friends: ['brannoc'] }),
    h = g.hero,
    c = h.ch;
  assert.ok(!g.learnTalent(h, 'volley'), 'it needs those above it');
  for (const id of Pixel.TREE.ranger.flat()) g.learnTalent(h, id);
  const ab = c.talents.find(t => M.TALENTS[t].ab);
  assert.ok(ab);
  assert.ok(c.bar.some(b => b.id === M.TALENTS[ab].ab));
  assert.ok(M.skillsOf(c).includes(M.TALENTS[ab].ab));
  while (c.talents.length) assert.ok(g.returnTalent(h, c.talents.at(-1)));
  assert.equal(M.pointsOf(c), 8);
  assert.ok(!c.bar.some(b => b.id === M.TALENTS[ab].ab));
  g.learnTalent(h, Pixel.TREE.ranger[0][0]);
  g.save('1');
  g.load('1');
  assert.deepEqual(g.hero.ch.talents, [Pixel.TREE.ranger[0][0]]);
  const f = foe(g, 1);
  run(g, 0.4);
  assert.ok(g.fight);
  g.damage(f, 999, { src: g.hero });
  run(g, 12, () => !g.fight);
  assert.ok(!g.fight);
  assert.ok(!g.returnTalent(g.hero, Pixel.TREE.ranger[0][0]));
  assert.ok(M.owed(g.party[1].ch) > 0, 'the player chooses for everybody');
});
test('talents of an earlier version stay, and each has cost a point', () => {
  const g = setup('fighter'),
    h = g.hero,
    hp = h.maxhp;
  h.ch.tal = ['tough', 'challenge'];
  h.refresh();
  assert.equal(h.maxhp, hp + 16);
  assert.equal(M.pointsOf(h.ch), 6);
  assert.ok(M.skillsOf(h.ch).includes('challenge'));
  g.save('1');
  g.load('1');
  assert.deepEqual(g.hero.ch.tal, ['tough', 'challenge']);
  assert.equal(g.hero.maxhp, hp + 16);
});
test('taking Deep Memory back does not bring spent spells back', () => {
  const g = setup('mage', { talents: ['kindle'] }),
    h = g.hero,
    all = o => Object.values(o).reduce((a, b) => a + b, 0);
  for (const k in h.ch.ready) h.ch.ready[k] = 0;
  h.ch.known.push(...['web', 'mirrorImage', 'fireball', 'haste'].filter(k => !h.ch.known.includes(k)));
  g.reslot(h);
  for (const k in h.ch.ready) h.ch.ready[k] = 0;
  const n = all(h.ch.memo);
  assert.equal(M.whyNot(h.ch, 'memory'), '');
  assert.ok(g.learnTalent(h, 'memory'));
  assert.equal(all(h.ch.memo), n + 3);
  assert.equal(all(h.ch.ready), 3);
  assert.ok(g.returnTalent(h, 'memory'));
  assert.equal(all(h.ch.memo), n);
  assert.equal(all(h.ch.ready), 0);
});

// ---- mages ----
test('Kindle: a cantrip does the same to a second enemy, whether it does harm or not', () => {
  for (const id of ['ember', 'spark', 'rime', 'dazzle']) {
    const g = setup('mage', { talents: ['kindle'] }),
      f = foe(g, 3),
      q = beside(g, f);
    high();
    g.svt = () => false;
    cast(g, id, f);
    run(g, 2, () => (id === 'dazzle' ? q.buffs.dazzle : lost(q)));
    if (id === 'dazzle') assert.ok(q.buffs.dazzle && f.buffs.dazzle);
    else assert.equal(lost(q), lost(f), id);
  }
});
test('Greater Magic: more dice, and two more bolts', () => {
  const by = (id, talents) => {
    const g = setup('mage', { talents }),
      f = foe(g, 3);
    high();
    g.svt = () => false;
    g.sv = () => false;
    cast(g, id, f);
    run(g, 3);
    return lost(f);
  };
  for (const id of M.TALENTS.bolts.for) assert.ok(by(id, ['bolts']) > by(id, []), id);
});
test('Lasting Magic, and Sculpt Spell', () => {
  const t = talents => {
    const g = setup('mage', { talents }),
      f = foe(g, 3);
    cast(g, 'haste', g.hero);
    run(g, 1.5);
    return g.hero.buffs.haste.t;
  };
  assert.ok(t(['extend']) > t([]) * 1.8);
  assert.equal(M.further({ talents: ['sculpt'] }, 'fireball'), 1.25);
  const hit = talents => {
    const g = setup('mage', { talents }),
      f = foe(g, 4),
      q = beside(g, f, 3.9);
    // The mage may also strike the other enemy with a weapon in this time, so only the fire counts.
    let burnt = 0;
    const damage = g.damage;
    g.damage = function (t, n, o) {
      if (t === q && o?.type === 'fire') burnt += n;
      return damage.call(this, t, n, o);
    };
    cast(g, 'fireball', f);
    run(g, 2.5);
    return burnt;
  };
  assert.equal(hit([]), 0);
  assert.ok(hit(['sculpt']) > 0);
});
test('Master of Fire: more harm to enemies, and none to the party from oil and traps', () => {
  const g = setup('mage', { talents: ['inferno'] }),
    h = g.hero,
    f = foe(g, 3);
  assert.equal(g.damage(f, 10, { src: h, type: 'fire' }), 15);
  assert.equal(g.damage(h, 5, { type: 'fire' }), 0);
  assert.ok(g.damage(h, 5, { type: 'fire', src: f }) > 0);
});
test('Quicken Spell, After-image and Rekindle', () => {
  let g = setup('mage', { talents: ['twin'], mode: 'turns', friends: ['brannoc'] }),
    f = foe(g, 3);
  const mine = () => untilTurn(g, g.hero);
  mine();
  cast(g, 'magicMissile', f);
  assert.equal(g.turns.acted, 0);
  run(g, 3, () => !g.hero.act);
  cast(g, 'magicMissile', f);
  assert.equal(g.turns.acted, 1);
  g = setup('mage', { talents: ['after'], mode: 'turns', friends: ['brannoc'] });
  f = foe(g, 3);
  mine();
  cast(g, 'magicMissile', f);
  run(g, 3, () => !g.hero.act);
  assert.ok(!g.cast(g.hero, 'magicMissile', { target: f, x: f.x, z: f.z }), 'only a cantrip');
  assert.ok(!g.mayStrike(g.hero));
  cast(g, 'ember', f);
  assert.equal(g.turns.acted, 1);
  g = setup('mage', { talents: ['rekindle'] });
  f = foe(g, 3);
  f.hp = 1;
  cast(g, 'magicMissile', f);
  assert.equal(g.hero.ch.ready.magicMissile, 2);
  run(g, 2, () => f.dead);
  assert.equal(g.hero.ch.ready.magicMissile, 3);
});

// ---- blows ----
const pair = (cls, talents, o = {}) => {
  const g = setup(cls, { talents, friends: ['brannoc'], ...o }),
    f = foe(g, 1);
  run(g, 0.2);
  return [g, g.hero, f, g.party[1]];
};
test('Shield Wall, Warding Prayer and Shelter protect those beside', () => {
  const [g, , f, b] = pair('fighter', ['wall']);
  assert.equal(g.shielded(b), 2);
  assert.equal(g.shielded(g.hero), 0);
  g.hero.buff('bless', 20, { ward: 1 });
  assert.equal(g.shielded(g.hero), 2);
  const n = t => {
    const [g, , f, b] = pair('paladin', t);
    high();
    g.strike(f, b);
    return b.maxhp - b.hp;
  };
  assert.equal(n(['shelter']), n([]) - 4);
});
test('Toughness, Unbroken and Riposte', () => {
  const T = setup('fighter').hero,
    plain = T.maxhp;
  T.ch.talents = ['tough'];
  T.refresh();
  assert.equal(T.maxhp, plain + 12);
  let [g, h, f] = pair('fighter', ['unbroken']);
  assert.equal(g.damage(h, 999, { src: f }), 0);
  assert.ok(h.up);
  g.damage(h, h.hp, { src: f });
  assert.ok(h.down);
  [g, h, f] = pair('fighter', ['riposte']);
  let n = 0;
  const S = g.strike;
  g.strike = function (a, t, o) {
    if (a === h && o?.back) n++;
    return S.call(this, a, t, o);
  };
  low();
  g.strike(f, h);
  g.strike(f, h);
  assert.equal(n, 1, 'once a round');
});
test('Cleave, Bull Rush and Whirlwind', () => {
  let [g, h, f] = pair('fighter', ['cleave']),
    q = beside(g, h, 1);
  high();
  f.hp = 1;
  g.strike(h, f);
  assert.ok(f.dead && lost(q) > 0);
  [g, h, f] = pair('fighter', ['ram']);
  high();
  const x = f.x,
    z = f.z;
  assert.ok(g.skill(h, 'knock', { target: f, x, z }));
  run(g, 1.2);
  assert.ok(Math.hypot(f.x - x, f.z - z) > 1.5 || lost(f) > 6);
  assert.ok(g.world.walkable(f.x, f.z));
  const far = t => {
    const [g, h] = pair('fighter', t),
      q = foe(g, 2.6);
    high();
    assert.ok(g.skill(h, 'sweep'));
    run(g, 1.2);
    return [lost(q) > 0, h.sweepCd];
  };
  const [a, b] = [far([]), far(['whirl'])];
  assert.ok(!a[0] && b[0] && b[1] < a[1]);
});
test('Gatekeeper strikes whoever walks in, every second round', () => {
  const g = setup('fighter', { talents: ['sentry'] }),
    h = g.hero,
    f = foe(g, 1);
  high();
  g.walkedIn(f, h.x + 5, h.z);
  const n = lost(f);
  assert.ok(n > 0);
  g.walkedIn(f, h.x + 5, h.z);
  assert.equal(lost(f), n);
});
test('Second Breath gives another action, and then the turn is over', () => {
  const g = setup('fighter', { talents: ['surge'], mode: 'turns', friends: ['brannoc'] }),
    h = g.hero,
    f = foe(g, 1);
  untilTurn(g, h);
  const left = g.turns.left;
  assert.ok(g.skill(h, 'surge'));
  assert.equal(g.turns.acted, 0);
  assert.ok(g.turns.left > left);
  assert.ok(g.skill(h, 'knock', { target: f, x: f.x, z: f.z }));
  run(g, 3, () => !h.act);
  assert.ok(g.mayAct(h), 'the second');
  g.turns.acted = 1;
  g.turns.swings = 0;
  assert.ok(!g.mayAct(h));
  assert.ok(!g.skill(h, 'surge'), 'not twice');
});
test('the talents of paladins', () => {
  let [g, h, f, b] = pair('paladin', ['grace']);
  b.hp = 1;
  assert.ok(M.laysOn(h.ch));
  assert.ok(g.skill(h, 'layhands', { target: b, x: b.x, z: b.z }));
  run(g, 2);
  assert.equal(b.hp, Math.min(b.maxhp, 1 + h.ch.level * 2 + 8));
  assert.ok(M.laysOn(h.ch), 'twice');
  h.ch.abilUsed.layhands = 2;
  assert.ok(!M.laysOn(h.ch));
  [g, h, f] = pair('paladin', ['smite', 'triumph']);
  high();
  assert.ok(g.skill(h, 'smite', { target: f, x: f.x, z: f.z }));
  run(g, 1.2);
  assert.ok(lost(f) >= 22);
  h.hp = 5;
  g.damage(f, 999, { src: h });
  assert.equal(h.hp, 10);
  [g, h, f] = pair('paladin', ['light']);
  assert.ok(g.skill(h, 'light', { x: f.x, z: f.z }));
  run(g, 1.5);
  assert.ok(lost(f) >= 5);
  assert.ok(!g.skill(h, 'light', { x: f.x, z: f.z }), 'once before a rest');
});

// ---- thieves and rangers ----
test('Dusk Walker, Steady Hand, Threefold and Two Blades', () => {
  let [g, h] = pair('thief', ['dusk']);
  low();
  assert.ok(g.skill(h, 'stealth'));
  assert.ok(h.unseen);
  g = setup('thief', { talents: ['steady'] });
  arm(g, 'shortbow');
  const hit = g.hero.st.hit;
  g.hero.ch.talents = [];
  g.hero.refresh();
  assert.equal(hit, g.hero.st.hit + 2);
  const stab = t => {
    const [g, h, f] = pair('thief', t);
    arm(g, 'dagger');
    h.buff('stealth', 20);
    delete f.buffs.held;
    high();
    f.rot = f.rotT = Math.atan2(f.x - h.x, f.z - h.z);
    g.strike(h, f);
    return lost(f);
  };
  assert.ok(stab(['triple']) > stab([]));
  g = setup('ranger', { talents: ['blades'] });
  arm(g, 'longsword');
  assert.ok(g.hero.st.offhand);
  arm(g, 'twohander' in M.I.BASES ? 'twohander' : 'shortbow');
  assert.ok(!g.hero.st.offhand);
});
test('Fleet, Numbing Blade, First Blood, The Hunt, Deathblow and Ghost', () => {
  let [g, h, f] = pair('thief', ['fleet']);
  const v = g.speed(h);
  g.strike(h, f);
  assert.ok(g.speed(h) > v);
  [g, h, f] = pair('thief', ['numb']);
  h.buff('stealth', 20);
  high();
  g.strike(h, f);
  assert.ok(f.buffs.stun);
  [g, h, f] = pair('ranger', ['ambush']);
  delete f.buffs.held;
  low();
  g.strike(h, f);
  const n = lost(f);
  assert.ok(n > 0);
  g.strike(h, f);
  assert.equal(lost(f), n, 'only the first');
  [g, h, f] = pair('thief', ['ghost']);
  beside(g, f);
  g.damage(f, 999, { src: h });
  assert.ok(h.unseen);
  [g, h, f] = pair('ranger', ['hunt']);
  h.cd = 3;
  g.damage(f, 999, { src: h });
  assert.equal(h.cd, 0);
});
test('Crippling Shot, Volley and Split Shot', () => {
  let g = setup('ranger', { talents: ['pin'] }),
    f = foe(g, 4);
  arm(g, 'shortbow');
  high();
  assert.ok(g.skill(g.hero, 'pin', { target: f, x: f.x, z: f.z }));
  run(g, 2, () => f.buffs.pinned);
  assert.ok(f.buffs.pinned && lost(f) > 0);
  assert.equal(g.speed(f), 0);
  assert.ok(g.hero.pinCd > 0);
  g = setup('thief', { talents: ['volley'] });
  f = foe(g, 4);
  let q = beside(g, f);
  arm(g, 'shortbow');
  high();
  assert.ok(g.skill(g.hero, 'volley', { x: f.x, z: f.z }));
  run(g, 2);
  assert.ok(lost(f) > 0 && lost(q) > 0);
  g = setup('ranger', { talents: ['split'] });
  f = foe(g, 4);
  q = beside(g, f);
  arm(g, 'shortbow');
  high();
  g.strike(g.hero, f, { ranged: true });
  run(g, 1);
  assert.equal(lost(q), lost(f));
});
test('First Light: two turns in the first round only', () => {
  const g = setup('ranger', { talents: ['dawn'], mode: 'turns', friends: ['brannoc'] }),
    h = g.hero;
  foe(g, 3);
  untilTurn(g, h);
  assert.equal(g.turns.n, 1);
  assert.equal(g.turns.again, 1);
  g.endTurn();
  untilTurn(g, h, 2);
  assert.equal(g.turns.n, 2);
  assert.equal(g.turns.again, 0);
});

// ---- clerics ----
test('Balm, Healing Circle and Swift Prayer', () => {
  const g = setup('cleric', { talents: ['balm', 'circle', 'swift'], friends: ['brannoc'], mode: 'turns' }),
    h = g.hero,
    b = g.party[1];
  foe(g, 3);
  untilTurn(g, h);
  h.hp = b.hp = 1;
  high();
  cast(g, 'cureLight', b);
  assert.equal(h.ch.ready.cureLight, 3, 'the first is not used up');
  assert.ok(!g.mayAct(h, 0, 'cureLight') && g.mayStrike(h));
  run(g, 2, () => b.hp > 1);
  assert.equal(b.hp, Math.min(b.maxhp, 13));
  assert.equal(h.hp, 7);
});
test('Scour, Miracle and Not Yet', () => {
  let g = setup('cleric', { talents: ['scour'] }),
    f = foe(g, 2, 0, { m: 'skeleton' });
  assert.ok(g.skill(g.hero, 'turn'));
  run(g, 2);
  assert.ok(f.dead || lost(f) > 0);
  let h, b;
  [g, h, f, b] = pair('cleric', ['miracle']);
  b.hp = 1;
  g.damage(b, 3, { src: f });
  assert.ok(b.down);
  h.hp = 2;
  assert.ok(g.skill(h, 'miracle'));
  run(g, 2);
  assert.ok(b.up && h.hp >= 17);
  [g, h, f, b] = pair('cleric', ['notyet']);
  g.damage(b, b.hp, { src: f });
  assert.ok(b.up);
  assert.equal(b.hp, Math.ceil(b.maxhp / 3));
  g.damage(b, b.hp, { src: f });
  assert.ok(b.down, 'once in a fight');
});
test('fights with every talent of a class go on to their end in both ways of fighting', () => {
  for (const mode of ['free', 'turns'])
    for (const cls of Object.keys(R.CLASSES)) {
      const g = setup(cls, { talents: Pixel.choicesOf(cls), friends: ['brannoc', 'isaude'], mode });
      for (const a of g.party) {
        a.ch.talents = Pixel.choicesOf(a.ch.cls);
        a.refresh();
        a.hp = a.maxhp;
      }
      const L = [foe(g, 3), foe(g, 4)];
      for (const f of L) {
        delete f.buffs.held;
        f.hp = f.maxhp = 60;
      }
      run(g, 240, () => {
        if (g.mover) g.handOver();
        else if (!g.turns && !g.hero.act && !g.hero.order) g.hero.order = { k: 'attack', t: L.find(f => !f.dead) };
        return L.every(f => f.dead) || g.party.every(p => !p.up);
      });
      assert.ok(L.every(f => f.dead) || g.party.every(p => !p.up), `${cls}, ${mode}`);
      for (const a of g.party) assert.ok(Number.isFinite(a.hp + a.x + a.z), a.name);
    }
});

/** How often each hand strikes in thirty rounds. */
function rates(g, f) {
  const h = g.hero,
    n = { first: 0, second: 0 },
    { strike } = g;
  g.strike = function (a, t, o) {
    if (a === h) n[o?.off ? 'second' : 'first']++;
    return strike.call(this, a, t, o);
  };
  for (let t = 0; t < 30 * 1.7; t += 1 / 60) {
    // Nobody else may join in, or the count would depend on luck.
    for (const q of g.foes) if (q !== f) q.dispose();
    g.foes = [f];
    h.hp = h.maxhp;
    h.order ||= { k: 'attack', t: f };
    if (g.paused) g.setPause(false);
    g.tick(1 / 60);
    clock.run(1 / 60);
  }
  g.strike = strike;
  return n;
}
test('the second hand strikes once a round, whatever is in the first, and costs it no blow', () => {
  for (const [level, main] of [
    [1, 'longsword'],
    [1, 'battleaxe'],
    [8, 'longsword'],
  ]) {
    const count = off => {
      const g = setup('fighter', { level });
      g.hero.ch.style = 'two';
      g.hero.ch.equip.off = null;
      arm(g, main);
      g.hero.ch.equip.off = off ? M.I.mk('dagger') : null;
      g.hero.refresh();
      const f = foe(g, 0.95);
      f.hp = f.maxhp = 1e6;
      return rates(g, f);
    };
    const one = count(false),
      two = count(true);
    assert.equal(one.second, 0);
    assert.ok(two.second >= 24 && two.second <= 32, `${main} ${level}: ${two.second}`);
    assert.ok(two.first >= one.first * 0.9, `${main} ${level}: ${two.first} of ${one.first}`);
  }
});
test('what helps somebody to strike helps both hands, and what a weapon adds helps only the hand that holds it', () => {
  const g = setup('ranger', { talents: ['blades'] }),
    c = g.hero.ch;
  arm(g, 'longsword');
  c.equip.off = null;
  c.equip.main.props = { hit: 2, dmg: 2 };
  let q = R.derive(c, { bless: {} });
  assert.deepEqual([q.offhand.hit, q.offhand.dmg], [q.hit, q.dmg]);
  c.equip.off = M.I.mk('shortsword');
  const a = R.derive(c),
    b = R.derive(c, { prayer: {} });
  assert.deepEqual([b.offhand.hit, b.offhand.dmg], [a.offhand.hit + 1, a.offhand.dmg + 1]);
  c.equip.off.props = { hit: 2, dmg: 2 };
  q = R.derive(c);
  assert.deepEqual([q.hit, q.dmg, q.offhand.hit, q.offhand.dmg], [a.hit, a.dmg, a.offhand.hit + 2, a.offhand.dmg + 2]);
});
test('Miracle and Pillar of Light can be used again after a rest', () => {
  for (const id of ['miracle', 'light']) {
    const g = setup('cleric', { talents: [id] }),
      h = g.hero,
      f = foe(g, 3);
    assert.ok(g.skill(h, id, f));
    for (let t = 0; t < 4; t += 0.05) {
      if (g.paused) g.setPause(false);
      g.tick(0.05);
      clock.run(0.05);
    }
    h.ch.abilUsed = {};
    assert.ok(g.skill(h, id, f), id);
  }
});
test('a creature that is no longer charmed is an enemy like any other, but has been paid for', () => {
  const g = setup('mage'),
    h = g.hero,
    a = foe(g, 2),
    b = foe(g, 3);
  g.befriend(a, 'hero');
  g.release(a, h);
  g.befriend(b, 'hero');
  g.capture();
  assert.equal(g.levels.l5.foes.filter(f => f.paid).length, 2);
  const { kills } = g.stats,
    { xp } = h.ch;
  g.damage(b, 1000, {});
  assert.equal(g.stats.kills, kills, 'it died for the party');
  g.damage(a, 1000, { src: h });
  assert.equal(g.stats.kills, kills + 1);
  assert.equal(h.ch.xp, xp);
});
test('First Blood is there again after a fight that was over with one blow', () => {
  const g = setup('ranger', { talents: ['ambush'] }),
    h = g.hero,
    f = foe(g, 1, 0, { alert: false });
  f.hp = 1;
  high();
  g.strike(h, f);
  assert.ok(f.dead);
  foe(g, 1);
  assert.ok(g.firstBlood(h));
});
test('Web does not end a stronger Slow, Knockdown is felt by whoever strikes something with thorns, and Evasion helps against traps', () => {
  let g = setup('mage'),
    f = foe(g, 3);
  f.buff('slow', 18, { full: 1 });
  high();
  g.effect(g.hero, 'web', { x: f.x, z: f.z }, 8, 0);
  g.tickZones(0.01);
  assert.ok(f.buffs.slow.full);
  g = setup('fighter');
  f = foe(g, 1);
  f.champ = ['thorned'];
  g.hero.hp = g.hero.maxhp;
  assert.ok(g.skill(g.hero, 'knock', { target: f }));
  g.hero.act.fn();
  assert.ok(f.hp < 500 && g.hero.hp < g.hero.maxhp);
  g = setup('thief');
  g.hero.ch.tal = ['evasion'];
  g.hero.hp = g.hero.maxhp;
  for (const k of ['spear', 'fire']) g.spring(k, g.hero.x, g.hero.z, g.hero);
  assert.equal(g.hero.hp, g.hero.maxhp);
});
test('a Warded Robe is improved from the number that it has, and the numbers of a spell count the talents', () => {
  const g = setup('mage'),
    r = M.I.mk('robe', { props: { ac: 3 }, name: 'Warded Robe +2', value: 1800, known: true });
  g.goldN = 9999;
  g.flags.iron = 2;
  assert.deepEqual(g.temper(r), { to: 3, gold: 5000, iron: 2 });
  g.hero.ch.equip.armor = r;
  g.hero.refresh();
  const { ac } = g.hero.st;
  assert.ok(g.improve(r));
  assert.equal(r.name, 'Warded Robe +3');
  assert.equal(g.temper(r).to, 4);
  assert.equal(g.hero.st.ac, ac - 1);
  const c = { talents: ['bolts', 'extend'], cls: 'mage' };
  for (const k of ['coneOfCold', 'iceStorm', 'grease', 'chillTouch']) assert.notEqual(M.T.now(k, 9, c), M.T.now(k, 9, { talents: [] }), k);
});

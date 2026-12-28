// The special cases of the rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI } from './sim/load.mjs';
import { itemName } from '../src/lore.js';
const M = await load(),
  { R, D, I } = M,
  ab = (o = {}) => ({ str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10, ...o });
const who = (cls, o = {}) =>
  R.makeCharacter({
    name: 'Ada',
    race: 'human',
    cls,
    sex: 'f',
    ab: ab(o.ab),
    level: 1,
    look: { hair: '#222', cloth: '#333', cloak: '#444' },
    ...o,
    ...(o.ab ? { ab: ab(o.ab) } : {}),
  });
function game(cls = 'mage', o = {}) {
  const g = new M.Game(fakeUI());
  g.lights = () => {};
  g.start(who(cls, o), 'standard');
  g.enter('l1');
  for (const f of g.foes) f.dispose();
  g.foes = [];
  g.L = [];
  g.log = s => g.L.push(String(s));
  return g;
}
const foe = (g, m, d = 1.2) => {
  const f = g.spawnFoe({ m, x: g.hero.x + d, z: g.hero.z, alert: true });
  f.hp = f.maxhp = 500;
  return f;
};
/** Fixes every d20 at one number, and every other die at its highest or lowest. */
const dice = (n, fn, hi) => {
  const i = M.rnd.i;
  M.rnd.i = (a, b) => (b === 20 && a === 1 ? n : hi ? b : a);
  try {
    return fn();
  } finally {
    M.rnd.i = i;
  }
};
const needed = (g, a, t, o) => {
  g.L.length = 0;
  dice(2, () => g.strike(a, t, o));
  return +/needed (\d+)/.exec(g.L.join())[1];
};

test('thief skills: 60 points at first level, with the Dexterity and armour tables', () => {
  assert.deepEqual(R.thiefSkills(who('thief', { ab: { dex: 13 } }), ab({ dex: 13 }), 8), { ol: 28, ft: 23, ms: 22, hs: 17, dn: 15 });
  const a = R.thiefSkills(who('thief'), ab({ dex: 18 }), 8);
  assert.deepEqual([a.ol, a.ft, a.ms, a.hs], [43, 28, 32, 27]);
  const s = R.thiefSkills(who('thief'), ab({ dex: 18 }), 7);
  assert.deepEqual([s.ol, s.ft, s.ms, s.hs], [33, 18, 12, 7]);
});
test('hit points stop using dice after ninth level, or tenth for rogues and wizards', () => {
  for (const [c, n] of [
    ['fighter', 3],
    ['cleric', 2],
  ])
    assert.equal(who(c, { level: 10, maxHP: true }).rolls[9], n);
  assert.equal(who('thief', { level: 10, maxHP: true }).rolls[9], 6);
});
test('a bow specialist gains +2 at close range only, and no extra arrows', () => {
  const g = game('fighter', { spec: 'bow' }),
    h = g.hero;
  h.ch.spec = 'bow';
  h.ch.equip = { main: I.mk('longbow') };
  h.refresh();
  assert.equal(h.st.apr, 2);
  const f = foe(g, 'ogre', 2),
    a = needed(g, h, f, { ranged: true });
  f.x = h.x + 8;
  assert.equal(needed(g, h, f, { ranged: true }), a + 2);
});
test('Haste gives no armour class; Shield gives AC 4, or 3 against missiles, and +1 on saves', () => {
  const c = who('mage'),
    a = R.derive(c),
    h = R.derive(c, { haste: {} }),
    s = R.derive(c, { shield: {} });
  assert.equal(h.ac, a.ac);
  assert.equal(h.apr, a.apr * 2);
  assert.equal(s.ac, 4);
  assert.equal(s.acShot, 3);
  assert.equal(s.saves[4], a.saves[4] - 1);
});
test('Bless does not help saves, and does not add to Aid', () => {
  const c = who('cleric'),
    a = R.derive(c),
    b = R.derive(c, { bless: {} }),
    both = R.derive(c, { bless: {}, aid: { n: 4 } });
  assert.deepEqual(b.saves, a.saves);
  assert.equal(b.hit, a.hit + 1);
  assert.equal(both.hit, a.hit + 1);
  assert.equal(both.saves[0], a.saves[0] - 1);
});
test('Wisdom helps only against spells on the mind, and a dwarf resists poison but not paralysis', () => {
  const g = game('fighter', { race: 'dwarf', ab: { wis: 18, con: 13 } }),
    h = g.hero,
    t = (i, w) => {
      g.L.length = 0;
      g.svt(h, i, 0, w);
      return +/needed (\d+)/.exec(g.L.join())[1];
    };
  assert.equal(t(4, 'fireball') - t(4, 'hold'), 4);
  assert.ok(t(0, 'paralysis') - t(0, 'poison') >= 3);
});
test('a backstab multiplies the weapon dice, and adds Strength afterwards', () => {
  const g = game('thief', { ab: { str: 18 } }),
    h = g.hero,
    f = foe(g, 'gnoll');
  h.ch.equip = { main: I.mk('shortsword') };
  h.refresh();
  h.buff('stealth', 9);
  dice(19, () => g.strike(h, f), true);
  assert.equal(500 - f.hp, 8 * 2 + 2);
});
test('Protection from Evil covers one ally', () => {
  const g = game('cleric'),
    h = g.hero,
    f = foe(g, 'ogre'),
    a = needed(g, f, h);
  h.buff('protection', 60);
  assert.equal(needed(g, f, h), Math.min(20, a + 2));
});
test('dwarves are hard for ogres to hit, but not for spiders', () => {
  const d = game('fighter', { race: 'dwarf' }),
    u = game('fighter');
  const th = (g, m) => {
    const f = foe(g, m);
    f.M = { ...f.M, thac0: 14 };
    g.hero.ch.equip = {};
    g.hero.refresh();
    return needed(g, f, g.hero);
  };
  assert.equal(th(d, 'ogre') - th(u, 'ogre'), 4);
  assert.equal(th(d, 'spider'), th(u, 'spider'));
});
test('Slow makes a creature worse at hitting and easier to hit', () => {
  const g = game(),
    f = foe(g, 'troll'),
    ac = f.ac(),
    a = needed(g, f, g.hero);
  f.buff('slow', 9, { full: 1 });
  assert.equal(f.ac(), ac + 4);
  assert.equal(needed(g, f, g.hero), Math.min(20, a + 4));
});
test('Sleep stops at 4+3 hit dice', () => {
  const g = game();
  assert.ok(foe(g, 'ogre').sleepy);
  assert.ok(!foe(g, 'spider').sleepy);
  assert.ok(!foe(g, 'skeleton').sleepy);
});
test('Hold Person holds gnolls, and never more than four', () => {
  const g = game('cleric'),
    L = Array.from({ length: 6 }, () => foe(g, 'gnoll'));
  dice(1, () => g.effect(g.hero, 'holdPerson', { x: L[0].x, z: L[0].z }, 5, 0), true);
  assert.equal(L.filter(f => f.buffs.held).length, 4);
});
test('cold hurts ghouls but not skeletons, and lightning passes through a cube', () => {
  const g = game(),
    hit = (m, type) => {
      const f = foe(g, m);
      g.damage(f, 10, { type });
      return 500 - f.hp;
    };
  assert.equal(hit('ghoul', 'cold'), 10);
  assert.equal(hit('skeleton', 'cold'), 0);
  assert.equal(hit('cube', 'cold'), 10);
  assert.equal(hit('cube', 'shock'), 0);
});
test('silver harms a wight but not a shadow', () => {
  const g = game('fighter'),
    h = g.hero,
    hit = m => {
      const f = foe(g, m);
      dice(19, () => g.strike(h, f));
      return 500 - f.hp;
    };
  h.ch.equip = { main: I.mk('longsword', { props: { silver: 1 } }) };
  h.refresh();
  assert.ok(hit('wight') > 0);
  assert.equal(hit('shadow'), 0);
});
test('a stoneskin is worn away by misses too', () => {
  const g = game(),
    f = foe(g, 'rat');
  g.hero.buff('stone', 99, { n: 3 });
  dice(1, () => g.strike(f, g.hero));
  assert.equal(g.hero.buffs.stone.n, 2);
});
test('a troll starts to heal three rounds after it is first wounded', () => {
  const g = game(),
    f = foe(g, 'troll');
  g.time = 50;
  g.damage(f, 20, {});
  assert.equal(f.blood, 50);
});
test('items are named the way a sentence needs', () => {
  for (const [n, w, o] of [
    ['Broad Sword', 'a Broad Sword'],
    ['Unknown Girdle', 'an Unknown Girdle'],
    ['A Folded Letter', 'a Folded Letter'],
    ['Boots', 'a pair of Boots'],
    ['Chain Mail', 'a suit of Chain Mail'],
    ['Darts', 'some Darts'],
    ["Tam Harrow's Wedding Band", "Tam Harrow's Wedding Band"],
  ])
    assert.equal(itemName({ ...o }, n), w);
  assert.equal(itemName({ uniq: 1, known: 1 }, 'Matins', true), 'Matins');
});

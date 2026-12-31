// What each class chooses at the beginning: weapons, a fighting style, a sworn enemy and thief skills.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './sim/load.mjs';
const M = await load(),
  { R, I, C } = M;
const AB = { str: 16, dex: 16, con: 15, int: 15, wis: 15, cha: 17 };
const make = (cls, o = {}) =>
  R.makeCharacter({
    name: 'Ada',
    race: 'human',
    cls,
    sex: 'f',
    align: 'Lawful Good',
    spec: cls === 'fighter' ? 'sword' : null,
    ab: { ...AB },
    look: { hair: '#222', cloth: '#333', cloak: '#444' },
    ...o,
  });
const begin = ch => {
  const g = new M.Game(fakeUI());
  g.lights = () => {};
  g.start(ch, 'standard');
  return g;
};
const ALL = ['fighter', 'paladin', 'ranger', 'cleric', 'thief', 'mage'],
  SP = ['sword', 'axe', 'blunt', 'great', 'bow'];

test('every class has several weapons to begin with, and all of them can be used by it', () => {
  for (const cls of ALL)
    for (const race of ['human', 'halfling', 'gnome', 'dwarf', 'elf', 'halfelf']) {
      if (!R.RACES[race]?.classes.includes(cls)) continue;
      for (const spec of cls === 'fighter' ? SP.filter(s => s !== 'great' || !['halfling', 'gnome'].includes(race)) : [null]) {
        const ch = make(cls, { race, spec }),
          L = C.mains(ch);
        assert.ok(L.length >= 1, `${race} ${cls} ${spec}`);
        if (cls !== 'fighter') assert.ok(L.length >= 3);
        for (const k of [...L, ...C.alts(ch, L[0])]) {
          assert.ok(R.canUse(ch, I.mk(k)), k);
          assert.ok(C.WEAPON[k], k);
        }
        for (const main of L)
          for (const alt of C.alts(ch, main))
            for (const style of [undefined, ...C.stylesFor(ch)]) {
              const o = C.outfit(ch, { main, alt, style });
              for (const s of [o.one, o.two]) {
                assert.ok(s.main);
                if (s.off) {
                  assert.equal(I.BASES[s.main.base].hands, 1);
                  assert.ok(R.canUse(ch, s.off), s.off.base);
                }
              }
            }
        const s = C.suggest(ch);
        assert.ok(L.includes(s.main) && s.alt && s.alt !== s.main);
        if (s.style) assert.ok(C.STYLES[s.style].fits(I.BASES[s.main]));
      }
    }
});
test('a new character begins with the weapons that were chosen, and keeps them after loading', () => {
  for (const cls of ALL) {
    const ch = make(cls),
      k = C.suggest(ch);
    ch.kit = { main: k.main, alt: k.alt, style: k.style };
    if (k.style) ch.style = k.style;
    if (k.sworn) ch.sworn = k.sworn;
    if (k.pts) ch.pts = k.pts;
    const g = begin(ch),
      c = g.hero.ch;
    assert.equal(c.equip.main.base, k.main, cls);
    assert.equal(c.alt.main.base, k.alt, cls);
    assert.ok(c.equip.armor);
    assert.ok(!c.kit);
    g.swap(g.hero);
    assert.equal(c.equip.main.base, k.alt);
    g.save('1');
    assert.ok(g.load(M.Game.name('1')));
    const d = g.hero.ch;
    assert.equal(d.style, k.style);
    assert.equal(d.sworn, k.sworn);
    assert.deepEqual(d.pts, k.pts);
  }
});
test('each fighting style does what it says, and only when it applies', () => {
  const st = (style, main, off) => {
      const ch = make('paladin');
      ch.style = style;
      ch.equip = { main: I.mk(main), ...(off ? { off: I.mk(off) } : {}), armor: I.mk('scale') };
      return R.derive(ch, {});
    },
    no = (...a) => st(undefined, ...a);
  assert.equal(st('shield', 'longsword', 'shield').ac, no('longsword', 'shield').ac - 1);
  assert.equal(st('shield', 'greatsword').ac, no('greatsword').ac);
  assert.equal(st('single', 'longsword').ac, no('longsword').ac - 2);
  assert.equal(st('single', 'longsword', 'shield').ac, no('longsword', 'shield').ac);
  assert.equal(st('single', 'longbow').ac, no('longbow').ac);
  assert.equal(st('great', 'greatsword').dmg, no('greatsword').dmg + 1);
  assert.equal(st('great', 'longsword').dmg, no('longsword').dmg);
  assert.equal(st('missile', 'longbow').hit, no('longbow').hit + 1);
  assert.equal(st('missile', 'longsword').hit, no('longsword').hit);
  const a = st('two', 'longsword', 'shortsword'),
    b = no('longsword', 'shortsword');
  assert.ok(a.hit > b.hit && a.offhand.hit > b.offhand.hit);
});
test('the sworn enemy is the one that was chosen, and is the undead in older saves', () => {
  const ch = make('ranger'),
    f = (mk, rank) => ({ mk, M: { rank } });
  assert.ok(C.swornTo(ch, f('zombie', 2)));
  assert.ok(!C.swornTo(ch, f('gnoll')));
  ch.sworn = 'gnoll';
  assert.ok(!C.swornTo(ch, f('zombie', 2)));
  assert.ok(C.swornTo(ch, f('gnollbow')));
  assert.ok(!C.swornTo(make('fighter'), f('zombie', 2)));
});
test('thief points set the skills, and older thieves keep what they had', () => {
  const ch = make('thief'),
    old = R.thiefSkills(ch, ch.ab, 8);
  ch.pts = { ol: 18, ft: 18, ms: 12, hs: 12 };
  assert.deepEqual(R.thiefSkills(ch, ch.ab, 8), old);
  ch.pts = { ol: 30, ft: 0, ms: 0, hs: 30 };
  const s = R.thiefSkills(ch, ch.ab, 8);
  assert.equal(s.ol, old.ol + 12);
  assert.equal(s.hs, old.hs + 18);
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  assert.equal(sum(C.START_POINTS), C.POINTS.first);
  assert.equal(sum(C.LEVEL_POINTS), C.POINTS.each);
  assert.deepEqual(C.pointsAt(3), { total: 120, most: 60 });
});
test('a thief who gains a level receives thirty points', () => {
  const ch = make('thief');
  ch.pts = { ...C.START_POINTS };
  const g = begin(ch);
  g.levelHero();
  assert.equal(
    Object.values(g.hero.ch.pts).reduce((a, b) => a + b, 0),
    90,
  );
});
test('a thief who moves silently is noticed later', () => {
  const seen = ms => {
    let n = 0;
    for (let k = 0; k < 6; k++) {
      const ch = make('thief'),
        g = begin(ch),
        h = g.hero;
      g.enter('l1');
      for (const f of g.foes) f.dispose();
      g.foes = [];
      g.traps = [];
      g.items = [];
      let p;
      for (let q = 0; q < 6.28 && !p; q += 0.2) {
        const x = h.x + Math.cos(q) * 5,
          z = h.z + Math.sin(q) * 5;
        if (g.world.walkable(x, z, 0.3) && g.world.clear(h.x, h.z, x, z)) p = { x, z };
      }
      if (!p)
        for (let q = 0; q < 6.28 && !p; q += 0.2) {
          const x = h.x + Math.cos(q) * 3.5,
            z = h.z + Math.sin(q) * 3.5;
          if (g.world.walkable(x, z, 0.3) && g.world.clear(h.x, h.z, x, z)) p = { x, z };
        }
      const f = g.spawnFoe({ m: 'zombie', ...p });
      f.idle = false;
      h.refresh = () => {};
      h.st.skills.ms = ms;
      const D = Math.hypot(p.x - h.x, p.z - h.z);
      f.M = { ...f.M, sight: D / 0.8 };
      for (let t = 0; t < 1.2 && !f.alert; t += 0.05) {
        f.x = p.x;
        f.z = p.z;
        g.tick(0.05);
        clock.run(0.05);
      }
      if (f.alert) n++;
    }
    return n;
  };
  assert.equal(seen(5), 6);
  assert.equal(seen(95), 0);
});

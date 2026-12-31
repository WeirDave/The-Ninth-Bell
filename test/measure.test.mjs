// Fights by the rules of the pixel version: the numbers must be the same in both versions, and a game from before them must keep the older ones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './sim/load.mjs';
import { FOES } from '../pixel/foes.js';
import { WEAPONS, mayUse } from '../pixel/weapons.js';
import { edgeOf, ORDINARY } from '../pixel/danger.js';
import { needOf, diceOf, foeHp } from '../pixel/rules.js';
import { XP } from '../pixel/party.js';
import { full } from '../pixel/sheet.js';
import { armsOf } from '../pixel/weapons.js';
import { growth } from '../pixel/saga.js';
const M = await load(),
  { R, I, D, MS, C } = M,
  AB = { str: 17, dex: 15, con: 16, int: 17, wis: 16, cha: 17 };
const make = (cls, race = 'human', level = 1) =>
  R.makeCharacter({ name: 'Ada', race, cls, spec: cls === 'fighter' ? 'sword' : null, ab: { ...AB }, exStr: 50, look: {}, level });
const game = (diff, cls = 'fighter', level = 1) => {
  const ui = fakeUI(),
    g = new M.Game(ui);
  g.lights = () => {};
  g.start(make(cls, 'human', level), diff);
  g.join('brannoc');
  g.join('wren');
  return g;
};

test('a game that was begun with a difficulty of the older rules keeps them', () => {
  assert.deepEqual(Object.keys(D.DIFF), ['merciful', 'standard', 'grim']);
  for (const k in D.DIFF) {
    const g = game(k);
    assert.equal(g.px, false);
    assert.equal(g.safe, k === 'merciful');
    assert.ok(g.party.every(p => !p.ch.measured));
    g.enter('l1');
    assert.ok(g.foes.every(f => f.M.sv === undefined));
    assert.equal(g.award(65), 65);
  }
});
test('people have the numbers of the pixel version with every weapon that both have', () => {
  let n = 0;
  for (const cls of Object.keys(R.CLASSES))
    for (const race of cls.includes('+')
      ? Object.keys(R.RACES)
      : R.RACES[cls === 'paladin' ? 'human' : 'halfling'].classes.includes(cls)
        ? ['human', 'halfling']
        : ['human', 'elf']) {
      if (!R.RACES[race].classes.includes(cls)) continue;
      for (const lv of [1, 4, 8])
        for (const base in MS.SAME) {
          const ch = MS.adopt(make(cls, race, lv)),
            it = I.mk(base),
            k = MS.SAME[base];
          if (!R.canUse(ch, it)) continue;
          it.plus = 2;
          ch.equip = { main: it, armor: { ...I.mk('leather'), plus: 1 } };
          const s = R.derive(ch),
            F = full({ cls, race, ab: ch.ab, level: lv, rolls: ch.rolls, talents: [], finds: [], plus: { w: 2, a: 1 }, wep: k }),
            why = `${cls} ${race} ${lv} ${base}`;
          assert.ok(mayUse(cls, k), why + ' cannot be used in the pixel version');
          assert.equal(s.ac, F.ac, why);
          assert.equal(s.maxhp, F.max, why);
          assert.equal(s.thac0, F.thac0, why);
          assert.equal(s.hit, F.hit + (WEAPONS[k].hit || 0), why);
          const [a, b, c] = diceOf({ cls, arms: armsOf(cls, k), plus: F.dmg }, k);
          assert.equal(s.w.d, `${a}d${b}`, why);
          assert.equal(s.dmg, c, why);
          assert.equal(s.arc ?? s.hit, F.arc?.hit ?? s.hit, why);
          n++;
        }
    }
  assert.ok(n > 150, `${n} compared`);
});
test('what is worn counts for its bonus and not for its kind', () => {
  const ch = MS.adopt(make('fighter')),
    of = E => {
      ch.equip = E;
      return R.derive(ch).ac;
    },
    bare = of({ main: I.mk('longsword') });
  assert.equal(of({ main: I.mk('longsword'), armor: I.mk('fieldplate'), off: I.mk('shield'), helm: I.mk('helm') }), bare);
  assert.equal(of({ main: I.mk('longsword'), armor: { ...I.mk('leather'), plus: 2 }, off: { ...I.mk('shield'), plus: 1 } }), bare - 3);
  assert.equal(of({ main: I.mk('longsword'), ringj: I.named('prot2') }), bare - 2);
  ch.equip = {};
  const s = R.derive(ch);
  assert.ok(s.maxhp > 0 && Number.isFinite(s.hit + s.dmg + s.ac));
});
test('spells and talents of the older rules still count', () => {
  const ch = MS.adopt(make('fighter', 'human', 5));
  ch.equip = { main: I.mk('longsword') };
  const s = R.derive(ch),
    b = R.derive(ch, { bless: { t: 9 } });
  assert.equal(b.hit, s.hit + 1);
  assert.equal(R.derive(ch, { haste: { t: 9 } }).apr, 2);
  ch.tal = ['tough', 'heavy'];
  assert.equal(R.derive(ch).maxhp, s.maxhp + 10);
  assert.equal(R.derive(ch).dmg, s.dmg + 2);
});
test('somebody from the older rules keeps the level, up to the eighth', () => {
  const ch = MS.adopt(make('mage', 'human', 10));
  assert.equal(ch.level, 8);
  assert.equal(ch.rolls.length, 8);
  assert.equal(ch.xp, XP[7]);
  assert.equal(R.canLevel(ch), false);
  const c = MS.adopt(make('mage', 'human', 3));
  assert.equal(c.xp, XP[2]);
  assert.equal(R.canLevel(c), false);
  c.xp = XP[3];
  assert.equal(R.canLevel(c), true);
  assert.equal(MS.adopt(c), c);
});
test('every creature has numbers, and the shared ones have those of the pixel version', () => {
  assert.deepEqual(Object.keys(MS.NUMBERS).sort(), Object.keys(D.MONSTERS).sort());
  const g = game('ordinary');
  g.enter('l2');
  const E = edgeOf(ORDINARY, 2, 3),
    grow = growth({ tough: ORDINARY, depth: 2, party: g.party.map(() => ({ hp: 1 })) });
  for (const [k, q] of Object.entries({ skeleton: 'skel', skelguard: 'guard', ghoul: 'ghoul' })) {
    const f = g.spawnFoe({ m: k, x: g.hero.x, z: g.hero.z }),
      F = FOES[q];
    assert.equal(f.maxhp, foeHp(q, 2, grow * (1 + (E.hp - 1) * MS.EASE)), k);
    assert.equal(f.ac(), F.ac);
    assert.equal(f.M.thac0, F.thac0);
    assert.equal(f.saveT(0), needOf(F.sv));
    assert.equal(g.toughness(f).hit, 2 + Math.round(E.hit * MS.EASE));
    assert.equal(g.toughness(f).dmg, Math.round(E.dmg * MS.EASE));
  }
});
test('the enemies are made for the number of people, and for four if somebody is alone', () => {
  const g = game('ordinary');
  g.enter('l1');
  const f = g.spawnFoe({ m: 'skeleton', x: g.hero.x, z: g.hero.z }),
    three = g.heartiness(f);
  g.party[2].dead = true;
  const two = g.heartiness(f);
  g.party[1].dead = true;
  const one = g.heartiness(f);
  assert.ok(two < three && three < one, `${two} ${three} ${one}`);
});
test('nobody dies, nobody loses a level, and the party catches its breath after a fight', () => {
  const g = game('ordinary');
  g.enter('l1');
  const [a, b, c] = g.party;
  b.hp = -30;
  g.fall(b);
  g.fall(b);
  assert.ok(b.down && !b.dead);
  a.hp = 10;
  c.hp = c.maxhp;
  g.fight = { dead: [{}] };
  g.closeFight = () => {
    g.fight = null;
  };
  g.endFight();
  assert.equal(b.hp, Math.ceil(b.maxhp * 0.3));
  assert.ok(!b.down);
  assert.equal(a.hp, 10 + Math.ceil(a.maxhp * MS.RESPITE));
  assert.equal(c.hp, c.maxhp);
  a.hp = 10;
  b.down = true;
  g.fight = { dead: [] };
  g.endFight();
  assert.equal(a.hp, 10, 'running away heals nobody');
  assert.ok(!b.down);
  const lv = g.lead.st.lv;
  g.wither();
  assert.equal(g.lead.st.lv, lv);
});
test('gold brings no experience, and all of it is on the scale of the pixel version', () => {
  const g = game('ordinary');
  g.enter('l1');
  const x = g.hero.ch.xp;
  g.gold(500);
  assert.equal(g.hero.ch.xp, x);
  g.gainXP(1000);
  assert.equal(g.hero.ch.xp, x + g.award(1000));
  assert.ok(g.award(1000) < 100);
  clock.run(1);
});
test('nobody goes down alone', () => {
  const g = game('ordinary');
  g.enter('town');
  for (const p of [...g.party].slice(1)) g.dismiss(p);
  assert.ok(g.alone());
  g.travel('l1');
  clock.run(3);
  assert.equal(g.levelId, 'town');
});

test('every new game follows these rules, and the names of how strong the enemies are come from the pixel version', async () => {
  const { STRENGTHS, ORDINARY: usual } = await import('../pixel/danger.js');
  assert.deepEqual(
    Object.values(MS.STRENGTH).map(q => q.n),
    STRENGTHS.map(q => q.n),
  );
  assert.equal(MS.STRENGTH.ordinary.tough, usual);
  for (const k in MS.STRENGTH)
    for (const cls of ['fighter', 'ranger', 'mage']) {
      const g = game(k, cls);
      assert.ok(g.px && g.safe);
      for (const a of g.party) {
        assert.ok(a.ch.measured, a.name);
        assert.equal(a.maxhp, full({ ...a.ch, talents: [], finds: [], plus: { w: 0, a: 0 } }).max, `${cls}: ${a.name}`);
      }
      const L = g.atInn();
      assert.ok(L.every(e => e.ch.measured && !e.ch.style));
      assert.ok(g.save('1'));
      assert.ok(g.load('1'));
      assert.ok(g.px && g.party.every(p => p.ch.measured));
    }
});
test('a companion who trusts somebody completely hits more often by these rules too', () => {
  const ch = MS.adopt(make('fighter'));
  ch.equip = { main: I.mk('longsword') };
  assert.equal(R.derive({ ...ch, bond: 1 }).hit, R.derive(ch).hit + 1);
});
test('nothing is offered that does nothing by these rules', () => {
  for (const cls of Object.keys(R.CLASSES)) {
    const race = cls.includes('+') ? 'halfelf' : 'human';
    if (!R.RACES[race].classes.includes(cls)) continue;
    const ch = MS.adopt(make(cls, race)),
      L = C.mains(ch);
    assert.deepEqual(C.stylesFor(ch), []);
    assert.equal(new Set(L.map(k => MS.SAME[k])).size, L.length, 'the same weapon twice');
    assert.ok(L.length > 1 && L.every(k => !WEAPONS[MS.SAME[k]].cost), cls);
    for (const main of L)
      for (const alt of C.alts(ch, main)) {
        const o = C.outfit(ch, { main, alt });
        for (const s of [o.one, o.two]) if (s.off) assert.equal(I.BASES[s.off.base].t, 'shield');
      }
  }
});

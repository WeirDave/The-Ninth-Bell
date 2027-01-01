// Fights by the rules of the pixel version: the numbers must be the same in both versions, and a game from before them must keep the older ones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './sim/load.mjs';
import { FOES, THEMES, themesFor, isWild } from '../pixel/foes.js';
import { WEAPONS, mayUse } from '../pixel/weapons.js';
import { edgeOf, ORDINARY } from '../pixel/danger.js';
import { needOf, diceOf, foeHp } from '../pixel/rules.js';
import { XP } from '../pixel/party.js';
import { full } from '../pixel/sheet.js';
import { armsOf } from '../pixel/weapons.js';
import { growth } from '../pixel/saga.js';
import { ROUND } from '../src/sheet.js';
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

// ---------- enemies that both versions have
const { HERE } = MS;
test('the first two levels have the groups of the pixel version, and its porter at the stairs', () => {
  const met = new Set();
  for (let s = 1; s < 30; s++)
    for (const id of ['l1', 'l2']) {
      const depth = D.LEVELS[id].depth,
        T = themesFor(depth).map(t => t.map(k => HERE[k] || k)),
        m = M.generate(id, s * 991, MS.STRENGTH.ordinary),
        packs = {};
      for (const q of m.spawns) if (q.pack && !q.odd) (packs[q.pack] ||= []).push(q.m);
      const L = Object.values(packs);
      assert.ok(L.length > 5, `${id} ${s}: ${L.length} groups`);
      for (const p of L) {
        for (const k of p) met.add(k);
        assert.ok(
          T.some(t => p.every(k => p.filter(q => q === k).length <= t.filter(q => q === k).length)),
          `${id}: ${p}`,
        );
      }
      const at = m.spawns.filter(q => q.m === 'doorward');
      assert.equal(at.length, depth === 1 ? 1 : 0);
      if (at[0]) assert.ok(Math.hypot(at[0].x - m.exit[0], at[0].z - m.exit[1]) < 14);
      // Levels that somebody has been to, and games by the older rules, stay as they were.
      for (const old of [M.generate(id, s * 991, MS.STRENGTH.ordinary, 8), M.generate(id, s * 991, D.DIFF.standard)])
        assert.ok(!old.spawns.some(q => ['pall', 'doorward'].includes(q.m)));
    }
  for (const k of ['skeleton', 'skelarcher', 'skelguard', 'ghoul', 'cultist', 'rat', 'pall', 'zombie', 'monk']) assert.ok(met.has(k), k);
});
/** One of the party with enemies at these distances from them, on open floor. */
const ring = (diff, L) => {
  const g = game(diff),
    F = L.map(([m, x, z]) => [m, x, z]);
  g.enter('l1');
  for (const f of g.foes) f.dispose();
  g.foes = [];
  g.world.walkable = () => true;
  const h = g.hero;
  return { g, h, F: F.map(([m, x, z]) => g.spawnFoe({ m, x: h.x + x, z: h.z + z, alert: true })) };
};
/** What `a` needs to roll against `t`, from the log. */
const need = (g, a, t) => {
  let n;
  const log = g.log;
  g.log = s => (n = +/needed (\d+)/.exec(s)?.[1] || n);
  t.hp = t.maxhp = 500;
  g.strike(a, t);
  g.log = log;
  return n;
};
test('rats find somebody more easily together, and a pall hides whoever stands beside it', () => {
  const one = ring('ordinary', [['rat', 1, 0]]),
    three = ring('ordinary', [
      ['rat', 1, 0],
      ['rat', -1, 0],
      ['rat', 0, 1],
      ['rat', 0, -1],
    ]);
  assert.equal(need(one.g, one.F[0], one.h) - need(three.g, three.F[0], three.h), 2 * FOES.rat.swarm);
  const bare = ring('ordinary', [
      ['skelguard', 1, 0],
      ['zombie', 2, 0],
    ]),
    hid = ring('ordinary', [
      ['skelguard', 1, 0],
      ['pall', 2, 0],
    ]);
  assert.equal(need(hid.g, hid.h, hid.F[0]) - need(bare.g, bare.h, bare.F[0]), FOES.pall.pall);
  const itself = ring('ordinary', [['pall', 1, 0]]),
    was = need(itself.g, itself.h, itself.F[0]);
  itself.F[0].M = { ...itself.F[0].M, pall: 0 };
  assert.equal(need(itself.g, itself.h, itself.F[0]), was, 'it does not hide itself');
});
test('a blow of the porter pushes, and a dead monk holds on to people', () => {
  const { g, h, F } = ring('ordinary', [
      ['doorward', 1.2, 0],
      ['monk', 0, 1.2],
    ]),
    [d, m] = F;
  // Nobody stands where the hero is pushed to.
  for (const p of [...g.party, ...g.npcs]) if (p !== h) p.z += 20;
  h.hp = h.maxhp = 500;
  const x = h.x,
    quick = g.speed(h);
  g.riders(d, h, 1);
  assert.ok(h.x < x - 0.9 && h.x > x - 1.6);
  g.world.walkable = () => false;
  const stay = h.x;
  g.riders(d, h, 1);
  assert.equal(h.x, stay, 'nobody is pushed into a wall');
  g.svt = () => true;
  g.riders(m, h, 1);
  assert.equal(g.speed(h), quick, 'unless they resist');
  g.svt = () => false;
  g.riders(m, h, 1);
  assert.equal(g.speed(h), quick / 2);
  const old = ring('standard', [['monk', 0, 1.2]]);
  old.g.riders(old.F[0], old.h, 1);
  assert.ok(!old.h.buffs.lame, 'not by the older rules');
});
test('a first level that somebody has already been to goes on giving the experience that it gave', () => {
  const g = game('ordinary');
  g.enter('l1');
  assert.equal(g.levels.l1.v, 13);
  assert.equal(g.award(1000), 40);
  g.levels.l1.v = 8;
  assert.equal(g.award(1000), 72);
});

// ---------- the Ossuary and the mines
test('the mines have the groups of the pixel version, and more of the living than of the dead', () => {
  const met = new Set();
  let wild = 0,
    all = 0;
  for (let s = 1; s < 30; s++)
    for (const id of ['l3', 'l4']) {
      const T = themesFor(D.LEVELS[id].depth).map(t => t.map(k => HERE[k] || k)),
        packs = {};
      for (const q of M.generate(id, s * 991, MS.STRENGTH.ordinary).spawns) if (q.pack && !q.odd) (packs[q.pack] ||= []).push(q.m);
      for (const p of Object.values(packs)) {
        for (const k of p) met.add(k);
        assert.ok(
          T.some(t => p.every(k => p.filter(q => q === k).length <= t.filter(q => q === k).length)),
          `${id}: ${p}`,
        );
        assert.ok(!p.includes('gnollchief'), 'there is only one of her');
        all++;
        if (isWild(p[0])) wild++;
      }
      const L = v => M.generate(id, s * 991, MS.STRENGTH.ordinary, v).spawns;
      assert.ok(
        !L(9).some(q => ['gravehound', 'frost', 'heap', 'mender'].includes(q.m)),
        'a level that somebody has been to stays as it was',
      );
    }
  assert.ok(wild / all > 0.5 && wild / all < 0.7, `${wild} of ${all}`);
  for (const k of ['gravehound', 'chorister', 'frost', 'tallow', 'sexton', 'heap', 'mender', 'shroud', 'shadow', 'spider', 'spiderling'])
    assert.ok(met.has(k), k);
  for (const k of ['gnoll', 'gnollbow', 'ogre', 'troll', 'cube', 'wight']) assert.ok(met.has(k), k);
});
test('a chorister helps the others to hit, and not himself', () => {
  const alone = ring('ordinary', [
      ['skelguard', 1, 0],
      ['zombie', 2, 0],
    ]),
    led = ring('ordinary', [
      ['skelguard', 1, 0],
      ['chorister', 2, 0],
    ]);
  const was = need(alone.g, alone.F[0], alone.h);
  assert.equal(was - need(led.g, led.F[0], led.h), FOES.chorister.sing);
  led.F[1].buff('sleep', 9);
  assert.equal(need(led.g, led.F[0], led.h), was);
});
test('a Tallow Man closes his wounds every round, unless he was burned', () => {
  const { g, F } = ring('ordinary', [['tallow', 4, 0]]),
    [a] = F;
  a.hp = 5;
  g.deeds(a, ROUND);
  assert.equal(a.hp, 5 + FOES.tallow.mend);
  g.damage(a, 1, { type: 'fire' });
  const hp = a.hp;
  g.deeds(a, ROUND);
  assert.equal(a.hp, hp);
  g.deeds(a, ROUND / 2);
  assert.equal(a.hp, hp, 'not before a round has passed');
  g.deeds(a, ROUND / 2);
  assert.equal(a.hp, Math.min(a.maxhp, hp + FOES.tallow.mend));
});
test('a Bonesetter heals the worst hurt within four squares', () => {
  const { g, F } = ring('ordinary', [
      ['mender', 4, 0],
      ['skelguard', 6, 0],
      ['skelguard', 12, 0],
    ]),
    [a, b, c] = F;
  b.hp = 5;
  c.hp = 1;
  g.deeds(a, ROUND);
  assert.deepEqual([b.hp, c.hp], [5 + FOES.mender.knit, 1]);
  a.buff('sleep', 9);
  g.deeds(a, ROUND);
  assert.equal(b.hp, 5 + FOES.mender.knit);
});
test('a Sexton rings for a skeleton every third round, and a Bone Giant falls into two', () => {
  const { g, F } = ring('ordinary', [
      ['sexton', 4, 0],
      ['heap', 8, 0],
    ]),
    [a, b] = F,
    risen = () => g.foes.filter(f => f.mk === 'skeleton' && !f.dead);
  g.freeNear = (x, z) => ({ x, z });
  g.deeds(a, ROUND);
  g.deeds(a, ROUND);
  assert.equal(risen().length, 0);
  g.deeds(a, ROUND);
  assert.equal(risen().length, 1);
  a.buff('sleep', 99);
  for (let i = 0; i < 6; i++) g.deeds(a, ROUND);
  assert.equal(risen().length, 1, 'not while he sleeps');
  g.kill(b, g.hero);
  assert.equal(risen().length, 3);
  assert.ok(risen().every(f => f.alert));
  const xp = g.hero.ch.xp;
  g.kill(risen()[0], g.hero);
  assert.equal(g.hero.ch.xp, xp, 'nobody grows strong by waiting for more of them');
});
test('levels three and four that somebody has been to give the experience that they gave', () => {
  const g = game('ordinary');
  for (const id of ['l3', 'l4']) {
    g.enter(id);
    assert.equal(g.levels[id].v, 13);
    g.levels[id].v = 9;
    assert.equal(g.award(100000), { l3: 5000, l4: 1700 }[id]);
  }
});

// ---------- the Foundry
test('the Foundry has the groups that the pixel version has on its last two levels', () => {
  const met = new Set(),
    T = themesFor(6).map(t => t.map(k => HERE[k] || k));
  for (let s = 1; s < 60; s++) {
    const packs = {};
    for (const q of M.generate('l5', s * 991, MS.STRENGTH.ordinary).spawns) if (q.pack && !q.odd) (packs[q.pack] ||= []).push(q.m);
    for (const p of Object.values(packs)) {
      for (const k of p) met.add(k);
      assert.ok(
        T.some(t => p.every(k => p.filter(q => q === k).length <= t.filter(q => q === k).length)),
        `${p}`,
      );
    }
    for (const old of [M.generate('l5', s * 991, MS.STRENGTH.ordinary, 10), M.generate('l5', s * 991, D.DIFF.standard)])
      assert.ok(!old.spawns.some(q => ['cinder', 'stoker', 'miner', 'iron', 'slag', 'hammerman', 'chainman'].includes(q.m)));
  }
  for (const k of ['cinder', 'stoker', 'miner', 'iron', 'slag', 'hammerman', 'chainman', 'ringer', 'hound', 'revenant', 'mimic'])
    assert.ok(met.has(k), k);
});
test('a Foundry that somebody has been to gives the experience that it gave', () => {
  const g = game('ordinary');
  g.enter('l5');
  assert.equal(g.levels.l5.v, 13);
  g.levels.l5.v = 10;
  assert.equal(g.award(100000), 1610);
});
test('every enemy of the pixel version that waits in ordinary rooms is in this one, with the same numbers', () => {
  for (const k of new Set(Object.values(THEMES).flat(2))) {
    const N = MS.NUMBERS[HERE[k] || k];
    assert.ok(N && D.MONSTERS[HERE[k] || k], k);
    assert.deepEqual(
      [N.hp, N.ac, N.thac0, N.sv, N.squares],
      ['hp', 'ac', 'thac0', 'sv', 'mv'].map(q => FOES[k][q]),
      k,
    );
  }
  for (const [k, N] of Object.entries(MS.NUMBERS))
    for (const q of ['call', 'split']) if (N[q]) assert.ok(D.MONSTERS[N[q]], `${k} leaves ${N[q]}`);
});
test('a Cinder bursts among friends and enemies, and a Slag Hulk leaves two of them', () => {
  const { g, h, F } = ring('ordinary', [
      ['cinder', 1.2, 0],
      ['stoker', 2.2, 0],
      ['revenant', 1.2, 1],
      ['stoker', 9, 0],
      ['slag', 0, 15],
    ]),
    [a, near, knight, distant, slag] = F;
  h.hp = h.maxhp = 500;
  const was = F.map(f => f.hp);
  g.kill(a, h);
  assert.equal(500 - h.hp, FOES.cinder.burst);
  assert.equal(was[1] - near.hp, FOES.cinder.burst);
  assert.deepEqual([knight.hp, distant.hp], [was[2], was[3]], 'fire does nothing to him, and the other is too far away');
  g.freeNear = (x, z) => ({ x, z });
  g.kill(slag, h);
  assert.equal(g.foes.filter(f => f.mk === 'cinder' && !f.dead).length, 2);
});
test('those of the Foundry set people on fire, knock them down and pull them close', () => {
  const { g, h, F } = ring('ordinary', [
      ['revenant', 1, 0],
      ['hammerman', 0, 1],
      ['chainman', 5, 0],
    ]),
    [knight, smith, chain] = F;
  h.hp = h.maxhp;
  g.svt = () => true;
  for (const f of [knight, smith]) g.riders(f, h, 1);
  assert.ok(!h.buffs.ablaze && !h.buffs.prone, 'unless they resist');
  g.svt = () => false;
  g.riders(knight, h, 1);
  const was = h.hp;
  g.tickActor(h, ROUND);
  assert.ok(was - h.hp >= 2 && was - h.hp <= 4, `${was - h.hp}`);
  assert.ok(!h.buffs.ablaze);
  g.riders(smith, h, 1);
  assert.ok(h.buffs.prone);
  const x = h.x;
  g.foes = [chain];
  for (const p of g.party) if (p !== h) p.x = h.x - 9; // nobody else is in the way
  g.riders(chain, h, 1);
  assert.ok(h.x > x + 1.8 && h.x < x + 2.2, `${h.x - x}`);
  for (let i = 0; i < 4; i++) g.riders(chain, h, 1);
  assert.ok(Math.hypot(chain.x - h.x, chain.z - h.z) >= chain.r + h.r, 'but never into him');
});
test('by the older rules nothing of this happens', () => {
  const { g, h, F } = ring('standard', [['revenant', 1, 0]]);
  g.svt = () => false;
  g.riders(F[0], h, 1);
  assert.ok(!h.buffs.ablaze);
});

// ---------- the three who mark the floor
const boss = (k, kit, away = 4) => {
  const q = ring('ordinary', [[k, 0, 0]]),
    [a] = q.F,
    { g } = q;
  g.kitOf = () => kit;
  g.world.los = () => true;
  a.x += away;
  g.turns = { left: 5 };
  g.party.forEach((p, i) => {
    p.hp = 9000;
    p.x = q.h.x;
    p.z = q.h.z + i * 0.9;
  });
  return { ...q, a };
};
test('a boss marks the floor in one turn, and it bursts in his next', () => {
  for (const [k, kit, n] of [
    ['prior', 0, 1],
    ['prior', 1, 2],
    ['corvane', 0, 1],
    ['corvane', 1, 3],
    ['founder', 0, 1],
    ['founder', 1, 1],
  ]) {
    const { g, a } = boss(k, kit, k === 'founder' ? 3 : 4),
      hurt = [];
    g.damage = p => hurt.push(p);
    g.marking(a, ROUND);
    assert.equal(g.danger.length, n, k + kit);
    assert.equal(hurt.length, 0);
    const on = g.party.filter(p => g.danger.some(q => g.inDanger(q, p.x, p.z, 0)));
    assert.ok(on.length, k + kit);
    const [out] = on;
    out.x += 40;
    g.marking(a, ROUND);
    assert.deepEqual(hurt, on.slice(1), 'whoever has left is not hurt');
    assert.equal(g.danger.length, 0);
    g.marking(a, ROUND);
    assert.ok(g.danger.length, 'every second turn');
  }
});
test('at half of his strength a boss marks the floor in another way', () => {
  for (const [k, kit, n] of [
    ['prior', 0, 2],
    ['prior', 1, 4],
    ['corvane', 0, 2],
  ]) {
    const { g, a } = boss(k, kit);
    g.party[2].z += 6;
    g.vanishes = () => {};
    a.hp = a.maxhp / 2;
    g.marking(a, ROUND);
    assert.equal(a.phase, 1);
    assert.equal(g.stageOf(a), 2);
    assert.equal(g.danger.length, n, k + kit);
    if (k === 'prior') assert.equal(a.M.apr, 1);
    else assert.ok(!a.M.call);
  }
  const { g, a } = boss('founder', 0, 3);
  a.hp = a.maxhp / 2;
  const inner = [];
  for (let i = 0; i < 4; i++) {
    g.marking(a, ROUND);
    if (g.danger.length) inner.push(!g.danger[0].in);
  }
  assert.deepEqual(inner, [true, false], 'the middle and the ring by turns');
  const q = boss('prior', 0);
  q.g.set('priorName', 1);
  q.a.hp = 1;
  q.g.marking(q.a, ROUND);
  assert.equal(q.a.phase, 0, 'not if he has heard his own name');
});
test('a boss has his helpers once, and those who rose from his bell fall with him', () => {
  const { g, h, a } = boss('corvane', 0);
  g.freeNear = (x, z) => ({ x, z });
  g.rally(a);
  const kinds = () => g.foes.filter(f => f !== a && !f.dead).map(f => f.mk);
  assert.deepEqual(kinds().sort(), ['chorister', 'gravehound', 'tallow', 'wight']);
  g.rally(a);
  assert.equal(kinds().length, 4);
  for (let i = 0; i < 3; i++) g.deeds(a, ROUND);
  assert.ok(kinds().includes('skeleton'));
  assert.ok(g.danger.length);
  g.turns = null;
  g.kill(a, h);
  assert.equal(kinds().length, 4);
  assert.equal(g.danger.length, 0);
});
test('what is drawn on the floor is where it bursts', () => {
  const { g } = ring('ordinary', []),
    shapes = [{ r: 2 }, { r: 4, in: 1.7 }, { r: 0.9, len: 12, dx: 0.6, dz: 0.8 }, { r: 0.55, len: 7, dx: 1, dz: 0 }];
  for (const half of [
    [1, 0],
    [0, 1],
    [-0.6, 0.8],
    [0.6, -0.8],
  ])
    shapes.push({ r: 4.3, half });
  for (const { r, ...o } of shapes) {
    const q = g.telegraph(20, 30, r, Infinity, o),
      m = q.vis.obj,
      P = m.geometry.attributes.position;
    m.updateMatrixWorld(true);
    let mid = [0, 0];
    for (let i = 0; i < P.count; i++) {
      const v = m.position.clone().fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld);
      assert.ok(g.inDanger(q, v.x, v.z, 0.01), JSON.stringify(q.half || o));
      mid = [mid[0] + v.x / P.count, mid[1] + v.z / P.count];
    }
    if (o.half) assert.ok(!g.inDanger(q, 40 - mid[0], 60 - mid[1], 0), 'and not on the other side');
  }
});
// ---------- the rooms with rules of their own
const visited = (id, cls = 'mage') => {
  const g = game('ordinary', cls);
  g.enter(id);
  const o = g.world.map.odd;
  for (const f of [...g.foes])
    if (!['friar', 'bard', 'copy'].includes(f.mk)) {
      f.dispose();
      g.foes.splice(g.foes.indexOf(f), 1);
    }
  return { g, o, h: g.hero, mid: { x: o.x + o.w / 2, z: o.z + o.h / 2 } };
};
test('in the Quiet Room, nobody can cast, pray, sing or heal', () => {
  const { g, h, mid } = visited('l1');
  assert.deepEqual(g.foes.map(f => f.mk).sort(), ['bard', 'bard', 'friar', 'friar']);
  const k = Object.keys(h.ch.ready).find(k => h.ch.ready[k] > 0);
  assert.ok(g.casts(h, k) > 0 && g.cantrips(h).length);
  Object.assign(h, mid);
  assert.equal(g.casts(h, k), 0);
  assert.deepEqual(g.cantrips(h), []);
  assert.equal(g.cast(h, k, { target: g.foes[0], x: g.foes[0].x, z: g.foes[0].z }), false);
  assert.ok(h.ch.ready[k] > 0, 'and nothing is lost by trying');
  assert.ok(g.unsaid(h, 'turn') && !g.unsaid(h, 'knock'));
  assert.equal(g.skill(h, 'turn'), false);
  const [a, b] = ['friar', 'bard'].map(k => g.foes.find(f => f.mk === k));
  for (const f of g.foes) Object.assign(f, mid, { alert: true });
  b.hp = 1;
  g.deeds(a, ROUND);
  assert.equal(b.hp, 1);
  assert.equal(g.sung(a), 0);
  const said = [];
  g.toast = (...s) => said.push(s[0]);
  g.oddTick();
  g.oddTick();
  assert.deepEqual(said, ['The Quiet Room']);
});
test('the Mirror Room has one copy of everybody in the party, with their numbers', () => {
  const { g } = visited('l2');
  assert.equal(g.foes.length, g.party.length);
  g.party.forEach(p => {
    const f = g.foes.find(f => f.copy === (p.cid || 'hero'));
    assert.equal(f.name, `Undead ${p.name}`);
    assert.equal(g.nameOf(f), f.name);
    assert.deepEqual([f.maxhp, f.M.ac, f.M.thac0], [p.maxhp, p.st.ac, p.st.thac0 - p.st.hit]);
    assert.equal(f.M.range > 0, p.ch.cls === 'mage' || !!p.st.w.range);
    g.alertPack(f);
    assert.equal(f.maxhp, p.maxhp, 'and no more when the fight begins');
  });
  // Somebody falls, and one of the copies is wounded. After loading, everything is as it was.
  const names = () =>
    g.foes
      .filter(f => f.mk === 'copy')
      .map(f => f.name)
      .sort();
  const was = names(),
    hurt = g.foes[1];
  hurt.hp = 3;
  g.party[1].dead = true;
  g.reflect();
  assert.deepEqual(names(), was);
  g.capture();
  g.enter('l2');
  assert.deepEqual(names(), was);
  const again = g.foes.find(f => f.name === hurt.name);
  assert.deepEqual([again.hp, again.maxhp, again.M.ac], [3, hurt.maxhp, hurt.M.ac]);
});
test('older levels and older rules have no such rooms', () => {
  for (const id of ['l1', 'l2']) {
    assert.ok(M.generate(id, 991, MS.STRENGTH.ordinary).odd);
    assert.ok(!M.generate(id, 991, MS.STRENGTH.ordinary, 11).odd);
    assert.ok(!M.generate(id, 991, D.DIFF.standard).odd);
    for (let s = 1; s < 25; s++) {
      const m = M.generate(id, s * 331, MS.STRENGTH.ordinary);
      assert.equal(m.spawns.filter(q => q.odd).length, 4);
    }
  }
});
test('the Clear Jelly strikes everybody around it', () => {
  const { g, F } = ring('ordinary', [['jelly', 1, 0]]),
    [a] = F,
    hit = new Set();
  g.party.forEach((p, i) => {
    p.x = a.x + [1, -1, 0][i] * 1.2;
    p.z = a.z + [0, 0, 1][i] * 1.2;
  });
  g.strike = (q, t) => hit.add(t);
  a.cd = 0;
  g.tryAttack(a, g.hero);
  for (let i = 0; i < 60 && a.act; i++) g.tickActor(a, 0.05, 0);
  assert.equal(hit.size, 3);
});
test('by the older rules the bosses fight as they did', () => {
  const { g, F } = ring('standard', [['prior', 3, 0]]);
  assert.ok(!g.marker(F[0]) && F[0].M.summon === 'ghoul' && g.stages(F[0]).length === 2);
});

// ---------- Old Marrow
test('Old Marrow strikes twice, knocks people down and heals, and does nothing else', () => {
  const { g, h, F } = ring('ordinary', [['grummoch', 1.5, 0]]),
    [a] = F;
  assert.deepEqual([a.M.apr, a.M.mend, a.M.fells, a.M.regen || 0], [FOES.marrow.swings, FOES.marrow.mend, 1, 0]);
  assert.deepEqual(g.stages(a), []);
  a.boss = 1;
  a.hp = Math.round(a.maxhp * 0.2);
  for (let i = 0; i < 400; i++) assert.ok(!g.bossTactic(a, h, 2, true, 0.1));
  assert.ok(!a.frenzy);
  const share = Math.round(a.maxhp * FOES.marrow.mend);
  g.deeds(a, ROUND);
  g.damage(a, 1, { src: h, type: 'fire' });
  const hp = a.hp;
  for (let i = 0; i < FOES.marrow.sear; i++) g.deeds(a, ROUND);
  assert.equal(a.hp, hp, 'a burn keeps his wounds open for three rounds');
  g.deeds(a, ROUND);
  assert.equal(a.hp, hp + share, 'and then he heals a share of his hit points');
  g.rally(a);
  g.rally(a);
  assert.deepEqual(
    g.foes.filter(f => f !== a).map(f => f.mk),
    ['gnoll', 'gnoll'],
    'those who bring him his meat, once',
  );
  const old = ring('standard', [['grummoch', 1.5, 0]]);
  assert.equal(old.g.stages(old.F[0]).length, 1);
});
test('burning oil makes every hit burn, and the temple has it from the third level on', () => {
  const { g, h, F } = ring('ordinary', [['grummoch', 1.5, 0]]),
    [a] = F;
  assert.ok(!g.shopStock('temple').some(i => i.sub === 'oil'));
  g.pack.push(I.potion('oil', 1));
  assert.ok(g.usePotion('oil', h));
  assert.ok(h.buffs.oiled && !g.pack.some(i => i.sub === 'oil'));
  const fire = [],
    damage = g.damage;
  g.damage = function (t, n, o) {
    if (o?.type === 'fire') fire.push(n);
    return damage.call(this, t, n, o);
  };
  for (let i = 0; i < 80; i++) {
    a.hp = a.maxhp = 999;
    g.strike(h, a);
  }
  assert.ok(fire.length > 10 && fire.every(n => n >= 1 && n <= 4), String(fire));
  assert.equal(a.seared, FOES.marrow.sear);
  // A list from before the oil is made again.
  g.levels.l3 = { foes: [], items: [] };
  g.shops.temple = { d: 3, i: [], v: 2 };
  assert.ok(g.shopStock('temple').some(i => i.sub === 'oil'));
});

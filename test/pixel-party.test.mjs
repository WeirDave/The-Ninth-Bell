// Characters: the dice, the classes and what they need, levels, and the strangers at the inn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rng, KIT, PRAYERBOOK } from '../pixel/rules.js';
import { LOOKS } from '../pixel/art-people.js';
import { isBody } from '../pixel/figures.js';
import * as P from '../pixel/party.js';
import { SPELLBOOK, openTo } from '../pixel/rules.js';
import { TREE } from '../pixel/talents.js';
import { mayUse } from '../pixel/weapons.js';
import { PAIRS, partsOf, isPair } from '../pixel/classes.js';

const flat = Object.fromEntries(P.ABILITIES.map(k => [k, 11]));
const make = (o = {}) => P.makeMember({ name: 'Rowan', cls: 'fighter', race: 'human', ab: flat, ...o });

test('a score is the best three of its four dice', () => {
  const r = rng(5);
  for (let i = 0; i < 300; i++) {
    const { ab, dice } = P.rollAbilities(r);
    for (const k of P.ABILITIES) {
      assert.equal(dice[k].length, 4);
      assert.ok(dice[k].every(n => n >= 1 && n <= 6));
      assert.equal(
        ab[k],
        [...dice[k]]
          .sort((a, b) => b - a)
          .slice(0, 3)
          .reduce((a, b) => a + b),
      );
    }
  }
});

test('every race can roll for every class that is open to it, the rare ones too', () => {
  for (const race in P.RACES)
    for (const cls of P.RACES[race].classes)
      for (let s = 1; s < 6; s++) {
        const { ab, dice } = P.rollFor(cls, race, rng(s * 77));
        assert.ok(P.qualifies(cls, race, ab), `${race} ${cls}`);
        for (const k of P.ABILITIES) assert.equal(ab[k], dice[k].reduce((a, b) => a + b) - Math.min(...dice[k]));
      }
  assert.ok(P.qualifies('paladin', 'human', P.rollFor('paladin', 'human', () => 0).ab), 'even with dice that only show ones');
  assert.ok(!P.qualifies('paladin', 'elf', { str: 18, dex: 18, con: 18, int: 18, wis: 18, cha: 18 }));
  assert.ok(P.qualifies('thief', 'halfling', { ...flat, dex: 8 }) && !P.qualifies('thief', 'human', { ...flat, dex: 8 }), 'race counts');
});

test('ordinary scores give the numbers that the fights are balanced for', () => {
  const of = cls => P.stats(make({ cls }));
  assert.deepEqual([of('fighter').max, of('fighter').ac, of('fighter').thac0], [44, 2, 16]);
  for (const [cls, hp, ac, thac0] of [
    ['thief', 31, 5, 16],
    ['cleric', 31, 4, 17],
    ['mage', 20, 6, 18],
  ]) {
    const s = of(cls);
    assert.ok(Math.abs(s.max - hp) <= 1, `${cls} ${s.max}`);
    assert.equal(s.ac, ac);
    assert.equal(s.thac0, thac0);
  }
  for (const cls in P.CLASSES) {
    const s = of(cls);
    assert.ok(s.sv >= 50 && s.sv <= 60 && [5, 6].includes(s.mv));
    assert.ok(KIT[cls].length);
  }
});

test('every good score is worth something', () => {
  const up = (k, cls) => [P.stats(make({ cls })), P.stats(make({ cls, ab: { ...flat, [k]: 18 } }))];
  const better = (k, cls, f, sign = 1) => {
    const [a, b] = up(k, cls);
    assert.ok((b[f] - a[f]) * sign > 0, `${k} ${f}`);
  };
  better('str', 'fighter', 'dmg');
  better('str', 'fighter', 'hit');
  better('dex', 'thief', 'ac', -1);
  better('dex', 'thief', 'hit');
  better('dex', 'ranger', 'dmg');
  better('con', 'cleric', 'max');
  better('int', 'mage', 'pow');
  better('wis', 'cleric', 'sv');
  better('wis', 'cleric', 'heal');
  const m = P.recruits(rng(3), { party: [make()] })[0];
  assert.ok(P.feeOf(m, make({ ab: { ...flat, cha: 18 } })) < P.feeOf(m, make()));
});

test('experience gives levels, hit points and talent points, up to the last level', () => {
  const m = make({ cls: 'mage' }),
    max = P.stats(m).max;
  m.hp = 5;
  assert.equal(P.grant(m, P.XP[1] - 1), 0);
  assert.equal(m.level, 1);
  assert.equal(P.grant(m, 1), 1);
  assert.equal(m.points, 2);
  assert.equal(m.rolls.length, 2);
  const now = P.stats(m).max;
  assert.ok(now > max);
  assert.equal(m.hp, 5 + now - max);
  assert.equal(P.grant(m, 1e6, rng(1)), 6);
  assert.equal(m.level, 8);
  assert.equal(P.grant(m, 1e6), 0);
  assert.equal(P.nextXp(m), null);
  assert.deepEqual(JSON.parse(JSON.stringify(m)), m, 'plain data');
  assert.equal(P.stats({ ...make(), talents: ['tough'] }).max, P.stats(make()).max + 12);
});

test('the inn has one of each ordinary class, and nobody there is like anybody else', () => {
  for (const cls in P.CLASSES)
    for (let s = 1; s < 25; s++) {
      const lead = make({ cls });
      P.grant(lead, P.XP[s % 8]);
      const n = 6 + (s % 3),
        L = P.recruits(rng(s), { party: [lead], n }),
        all = [lead, ...L],
        held = P.XP.filter(x => x <= lead.xp).length;
      assert.equal(L.length, n);
      for (const c of P.CORE) assert.ok(L.some(m => m.cls === c));
      for (const f of [m => m.id, m => m.name, m => m.cls + m.look]) assert.equal(new Set(all.map(f)).size, n + 1);
      assert.equal(new Set(L.map(m => m.line)).size, n);
      for (const m of L) {
        assert.ok(m.fee >= 10 && m.fee % 5 === 0 && Number.isInteger(m.fee));
        assert.ok(P.RACES[m.race].classes.includes(m.cls));
        assert.ok(m.level <= held && m.level >= Math.max(1, held - (isPair(m.cls) ? 3 : 1)), `${m.cls} ${m.level} of ${held}`);
        assert.equal(m.points + m.talents.length, m.level);
        assert.equal(m.hp, P.stats(m).max);
      }
    }
  assert.deepEqual(P.recruits(rng(9), { party: [make()] }), P.recruits(rng(9), { party: [make()] }), 'the same dice give the same people');
});

test('the dice decide what the people at the inn are, and nobody is hopeless', () => {
  const sum = m => P.ABILITIES.reduce((n, k) => n + m.ab[k], 0),
    N = 1500,
    count = {},
    totals = [];
  let pairs = 0,
    rare = 0;
  for (let s = 1; s <= N; s++) {
    const L = P.crowd(rng(s * 101));
    assert.equal(L.length, 8);
    assert.deepEqual(
      L.slice(0, 4)
        .map(m => m.cls)
        .sort(),
      [...P.CORE].sort(),
    );
    if (L.some(m => isPair(m.cls))) pairs++;
    if (L.some(m => ['paladin', 'ranger'].includes(m.cls))) rare++;
    for (const m of L) {
      const A = P.adjusted(m.race, m.ab);
      assert.ok(P.qualifies(m.cls, m.race, m.ab));
      for (const c of partsOf(m.cls))
        assert.ok(
          P.CLASSES[c].prime.some(k => A[k] >= 14),
          `${m.cls} ${JSON.stringify(A)}`,
        );
      count[m.cls] = (count[m.cls] || 0) + 1;
      totals.push(sum(m));
    }
  }
  totals.sort((a, b) => a - b);
  const at = p => totals[Math.floor(totals.length * p)];
  assert.ok(at(0.5) >= 78 && at(0.5) <= 82 && at(0.05) >= 70 && at(0.95) <= 90, `${at(0.05)} ${at(0.5)} ${at(0.95)}`);
  for (const c of P.CORE) assert.ok(count[c] > N * 1.3 && count[c] < N * 2.3, `${c} ${count[c]}`);
  assert.ok(pairs > N * 0.25 && pairs < N * 0.55, `${pairs}`);
  assert.ok(rare > N * 0.2 && rare < N * 0.45, `${rare}`);
  assert.equal(P.crowd(() => 0).length, 8, 'even with dice that only show ones');
});

test('a leaning shows in the scores, the weapon, the spells and the first talent', () => {
  const score = {},
    seen = new Set();
  for (const cls in P.CLASSES)
    for (let s = 1; s < 400; s++) {
      const lead = make({ cls });
      P.grant(lead, P.XP[s % 4]);
      for (const m of P.recruits(rng(s * 29 + cls.length), { party: [lead], n: 8 })) {
        const way = P.leaningOf(m);
        assert.ok(way, 'everybody for hire has one');
        seen.add(way);
        assert.ok(way.wep.includes(m.wep) && mayUse(m.cls, m.wep));
        assert.ok(TREE[m.cls][0].includes(way.tal));
        assert.deepEqual(m.talents, m.level > 1 ? [way.tal] : []);
        assert.ok(P.lacks(m.cls, m.race, m.ab) !== null);
        for (const [k, v] of Object.entries(P.CLASSES[m.cls].min)) assert.ok(m.ab[k] >= v, `${m.cls} ${k}`);
        if (partsOf(m.cls).includes('mage')) {
          assert.equal(m.spells.length, P.slots(m));
          assert.ok(m.spells.every(k => SPELLBOOK.includes(k)));
        }
        const q = (score[m.cls + '.' + m.lean] ||= { n: 0 });
        q.n++;
        for (const k of P.ABILITIES) q[k] = (q[k] || 0) + m.ab[k];
      }
    }
  assert.equal(seen.size, Object.values(P.LEANINGS).flatMap(Object.values).length, 'every leaning turns up');
  const mean = (id, k) => score[id][k] / score[id].n;
  assert.ok(mean('cleric.healer', 'wis') > mean('cleric.warrior', 'wis'));
  assert.ok(mean('cleric.warrior', 'str') > mean('cleric.healer', 'str') + 2);
  assert.ok(mean('fighter.quick', 'dex') > mean('fighter.heavy', 'dex') + 2);
  assert.ok(mean('fighter.heavy', 'str') > mean('fighter.guard', 'str'));
  assert.ok(mean('ranger.archer', 'dex') > mean('ranger.blades', 'dex'));
  // Everybody has a gift for what they do, and people of one class are there to be chosen between.
  let same = 0,
    alike = 0;
  for (let s = 1; s < 300; s++) {
    const L = P.recruits(rng(s), { n: 8 });
    for (const m of L) assert.ok(m.ab[P.leaningOf(m).best[0]] >= 12, `${m.cls} ${m.lean} ${JSON.stringify(m.ab)}`);
    for (const cls of P.CORE) {
      const Q = L.filter(m => m.cls === cls);
      if (Q.length !== 2) continue;
      same++;
      alike += Q[0].lean === Q[1].lean;
    }
  }
  assert.ok(alike < same * 0.4, `${alike} of ${same}`);
});

test('a whole character for somebody who does not want to choose is always a proper one', () => {
  const met = {};
  for (let s = 0; s < 900; s++) {
    const q = P.anybody(rng(s)),
      m = P.makeMember(q);
    met[q.cls] = (met[q.cls] || 0) + 1;
    assert.ok(P.qualifies(q.cls, q.race, q.ab));
    assert.ok(LOOKS[m.cls][m.look]);
    assert.equal(m.hp, P.stats(m).max);
    assert.ok(P.CLASSES[q.cls].prime.some(k => m.ab[k] >= 14));
    for (const k of P.ABILITIES)
      assert.equal(
        q.ab[k],
        q.dice[k].reduce((n, d) => n + d, 0) - Math.min(...q.dice[k]),
        'the dice on the screen are the ones that count',
      );
  }
  assert.deepEqual(Object.keys(met).sort(), Object.keys(P.CLASSES).sort(), 'every class comes up');
  const basic = P.CORE.reduce((n, k) => n + met[k], 0) / 900;
  assert.ok(basic > 0.6 && basic < 0.73, `${basic} have one of the four basic classes`);
  for (const race in P.NAMES) for (const n of P.NAMES[race]) assert.ok(n.length <= 8 && /^[A-Z][a-z]+$/.test(n), n);
});

test('no two looks of a class are alike, and their colours are colours', () => {
  for (const cls in P.CLASSES) {
    assert.ok(LOOKS[cls].length >= 4 && new Set(LOOKS[cls].map(l => l.spr)).size >= 2);
    assert.equal(new Set(LOOKS[cls].map(l => l.spr + JSON.stringify(l.pal))).size, LOOKS[cls].length);
    for (const l of LOOKS[cls]) for (const c of Object.values(l.pal)) assert.match(c, /^[0-9a-f]{6}$/);
  }
});

test('nobody of two classes wears what a single class or another pair wears', () => {
  const by = {};
  for (const cls in LOOKS) for (const { spr } of LOOKS[cls]) (by[spr] ||= new Set()).add(cls);
  for (const spr in by) assert.equal(by[spr].size, 1, `${spr}: ${[...by[spr]]}`);
  for (const c of PAIRS) {
    const own = new Set(LOOKS[c].map(l => l.spr));
    assert.equal(own.size, 2, c);
    for (const spr of own) assert.ok(isBody(spr), spr);
  }
});

// Seven are in the second edition's table of multi-class combinations. Ranger/Mage is from the first edition's Unearthed Arcana.
test('the pairs are those of the classic rules: no paladins, and never two warriors', () => {
  const warriors = ['fighter', 'paladin', 'ranger'];
  for (const c of PAIRS) {
    assert.ok(!partsOf(c).includes('paladin'), c);
    assert.ok(partsOf(c).filter(h => warriors.includes(h)).length < 2, c);
  }
});

test('somebody of two classes for hire speaks for both of them', () => {
  assert.deepEqual(Object.keys(P.PAIR_SAYS).sort(), [...PAIRS].sort());
  const all = Object.values(P.PAIR_SAYS).flat();
  assert.equal(new Set(all).size, all.length);
  for (const l of all) assert.ok(l.length <= 68, l);
  let met = 0;
  for (let s = 0; s < 300; s++)
    for (const m of P.recruits(rng(s)))
      if (isPair(m.cls)) {
        met++;
        assert.ok(P.PAIR_SAYS[m.cls].includes(m.line), `${m.cls}: ${m.line}`);
      }
  assert.ok(met > 20);
});

test('each people has its own pairs of classes, and humans have none', () => {
  const of = k => P.RACES[k].classes.filter(isPair);
  assert.deepEqual(of('human'), []);
  assert.deepEqual(of('halfling'), ['fighter+thief']);
  assert.deepEqual([...of('dwarf')].sort(), ['fighter+cleric', 'fighter+thief']);
  for (const c of PAIRS) {
    assert.ok(
      Object.keys(P.RACES).some(k => of(k).includes(c)),
      `nobody can be ${c}`,
    );
    assert.ok(P.CLASSES[c] && TREE[c] && KIT[c] && LOOKS[c] && P.LEANINGS[c]);
  }
  for (const k in P.RACES)
    for (const c of of(k)) for (const h of partsOf(c)) assert.ok(P.RACES[k].classes.includes(h) || h === 'ranger', `${k} ${c}`);
});

test('two classes need the scores of both, share the experience, and are worth the mean of the two', () => {
  for (const c of PAIRS) {
    const [a, b] = partsOf(c).map(h => P.CLASSES[h]),
      C = P.CLASSES[c];
    for (const h of [a, b]) for (const k in h.min) assert.ok(C.min[k] >= h.min[k], `${c} ${k}`);
    assert.equal(C.hp, Math.floor((a.hp + b.hp) / 2) + (partsOf(c).includes('mage') ? 6 : 0), 'the mean, and more for half a mage');
    assert.equal(C.hd, (a.hd + b.hd) / 2);
    assert.equal(C.thac0, Math.min(a.thac0, b.thac0));
    assert.equal(C.sv, Math.max(a.sv, b.sv));
    assert.equal(C.ac, Math.max(a.ac, b.ac), 'the lighter armour');
    const race = Object.keys(P.RACES).find(k => P.RACES[k].classes.includes(c)),
      m = make({ cls: c, race }),
      one = make({ cls: partsOf(c)[0] });
    assert.equal(P.nextXp(m), P.XP[1] * 1.5);
    P.grant(m, P.XP[1]);
    P.grant(one, P.XP[1]);
    assert.equal(m.level, 1);
    assert.equal(one.level, 2);
    P.grant(m, P.XP[1] / 2);
    assert.equal(m.level, 2);
    P.grant(m, 1e6);
    assert.equal(m.level, 8);
    assert.equal(P.nextXp(m), null);
    assert.ok(m.rolls.every(Number.isInteger));
    assert.ok(Number.isInteger(P.stats(m).max));
  }
});

test('half a mage takes two spells, and one more with a good memory', () => {
  const m = make({ cls: 'cleric+mage', race: 'gnome' });
  assert.equal(P.slots(m), 2);
  assert.equal(m.spells.length, 2);
  m.talents.push('memory');
  assert.equal(P.slots(m), 3);
  assert.equal(P.slots(make({ cls: 'fighter+cleric', race: 'dwarf' })), 0);
  assert.equal(P.slots(make({ cls: 'mage' })), 4);
});

test('mages for hire bring stronger spells once Ice Storm is open to them, and never one that is not', () => {
  const high = new Set();
  for (const cls of ['mage', 'cleric+mage', 'fighter+mage'])
    for (const xp of P.XP)
      for (let s = 1; s < 25; s++) {
        const lead = make({ cls });
        P.grant(lead, xp);
        for (const m of P.recruits(rng(s), { party: [lead], n: 8 })) {
          if (!P.slots(m)) continue;
          const open = openTo(SPELLBOOK, m.level),
            way = P.leaningOf(m);
          assert.ok(
            m.spells.every(k => open.includes(k)),
            `${m.cls} ${m.level}: ${m.spells}`,
          );
          if (way.later) {
            assert.equal(m.spells.includes('ice'), m.level >= 5, `${m.cls} ${m.lean} ${m.level}`);
            if (m.level >= 5) high.add(m.cls + m.lean);
          }
        }
      }
  assert.ok(high.has('magefire') && high.has('magebinder'), [...high].join());
});

test('everybody for hire who is half a mage brings a spell that does damage, and as many as there is room for', () => {
  const seen = new Set();
  for (const cls of ['fighter+mage', 'cleric+mage', 'thief+mage', 'ranger+mage'])
    for (const [i, xp] of P.XP.entries())
      for (let s = 1; s < 500; s++) {
        const lead = make({ cls });
        P.grant(lead, xp);
        for (const m of P.recruits(rng(s * 8 + i), { party: [lead], n: 8 }).filter(q => q.cls === cls)) {
          const who = `${m.cls} ${m.lean} ${m.level}: ${m.spells}`;
          assert.equal(m.spells.length, P.slots(m), who);
          assert.equal(new Set(m.spells).size, m.spells.length, who);
          assert.ok(m.spells.includes('fireball') || m.spells.includes('ice'), who);
          assert.ok(!m.spells.includes('sleep'), who);
          seen.add(m.cls + m.lean);
        }
      }
  assert.equal(seen.size, 8, [...seen].join());
});

test('clerics for hire bring prayers that are open to them, and those who heal bring more healing than those who fight', () => {
  const seen = {},
    cures = m => m.prayers.filter(k => k === 'cure' || k === 'serious').length;
  for (const cls of ['cleric', 'fighter+cleric', 'cleric+mage'])
    for (const xp of P.XP)
      for (let s = 1; s < 25; s++) {
        const lead = make({ cls });
        P.grant(lead, xp);
        for (const m of P.recruits(rng(s), { party: [lead], n: 8 })) {
          if (!P.praying(m)) continue;
          const open = openTo(PRAYERBOOK, m.level),
            heals = m.lean === 'healer',
            who = `${m.cls} ${m.lean} ${m.level}: ${m.prayers}`;
          assert.equal(m.prayers.length, P.praying(m), who);
          assert.ok(
            m.prayers.every(k => open.includes(k)),
            who,
          );
          assert.ok(m.prayers.includes('cure'), who);
          assert.equal(m.prayers.includes('serious'), m.level >= 5, who);
          assert.equal(m.prayers.includes('spirit'), m.level >= 3 && (!heals || m.level < 5), who);
          assert.ok(heals ? cures(m) >= 2 : cures(m) <= 2, who);
          if (m.cls === 'cleric') ((seen[m.level] ||= {})[heals ? 'healer' : 'fighter'] ||= []).push(cures(m));
        }
      }
  for (const l in seen) assert.ok(Math.min(...seen[l].healer) > Math.max(...seen[l].fighter), `level ${l}`);
  assert.equal(Object.keys(seen).length, P.TOP_LEVEL);
});

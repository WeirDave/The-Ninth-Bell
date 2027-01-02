// One party in both versions: whoever goes to and fro is the same as before, and what happens on one side has happened on the other.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './sim/load.mjs';
import { person, rnd, settle as talkOn } from './sim/games.mjs';
import { play } from './pixel-bot.mjs';
import * as Saga from '../pixel/saga.js';
import * as Market from '../pixel/market.js';
import * as J from '../pixel/journey.js';
import { share } from '../pixel/goods.js';
import * as D from '../src/journey.js';
import { isPair } from '../pixel/classes.js';
import { CLASSES, grant, xpFor, slots, praying } from '../pixel/party.js';
import { GEAR, SPELLBOOK, PRAYERBOOK, CANTRIPS, placeOf, openTo, numberOf } from '../pixel/rules.js';
import { PAGES } from '../pixel/magic.js';
import { choicesOf, bar, cost } from '../pixel/talents.js';
import { STRENGTHS } from '../pixel/danger.js';
import { BOSS, EVENTS } from '../pixel/story.js';
import { full } from '../pixel/sheet.js';
import { DONE } from '../src/saga.js';

const M = await load(),
  { R, I, SG } = M,
  copy = q => JSON.parse(JSON.stringify(q)),
  /** Pairs join as soon as the 3D version knows them. */
  ALL = Object.keys(CLASSES).filter(c => R.CLASSES[c]);
/** What is never the same after a journey, because it is about the journey. */
const bare = q =>
  JSON.parse(
    JSON.stringify(q, (k, v) =>
      ['tid', 'own3d', 'ownPixel', 'home', 'part'].includes(k)
        ? undefined
        : v && typeof v === 'object' && !Array.isArray(v)
          ? Object.fromEntries(Object.keys(v).sort().map(z => [z, v[z]])) // prettier-ignore
          : v,
    ),
  );

// ---------- parties
const KEYS = Object.keys(GEAR);
/** Somebody of a level who has learned and found something. */
function veteran(cls, level, r, id, finds = true) {
  const m = person(cls, r, id),
    pick = L => L[Math.floor(r() * L.length)];
  if (level > 1) grant(m, xpFor(cls, level) + Math.floor(r() * 60), r);
  for (let i = 0; i < 20 && m.points; i++) {
    const t = pick(choicesOf(cls));
    if (bar(t, m.talents, m.points, cls, m.level)) continue;
    m.points -= cost(t, cls);
    m.talents.push(t);
    if (r() < 0.5) m.fresh.push(t);
  }
  if (finds) {
    for (let i = 0; i < 6; i++) {
      const k = pick(KEYS.filter(q => Saga.canWear(m, q) && !(GEAR[q].arm && Saga.at(m, 'weapon'))));
      if (k) Saga.wear(k, m);
    }
    Saga.packOf(m).push(pick(KEYS), pick(KEYS), 'sword+1');
    m.plus.a = Math.floor(r() * 3);
    if (!Saga.at(m, 'weapon')) m.plus.w = Math.floor(r() * 3);
    m.shot = 2;
  }
  m.spells = m.spells.slice(0, 0);
  for (let i = 0; i < slots(m); i++) m.spells.push(pick(openTo(SPELLBOOK, m.level)));
  if (praying(m)) m.prayers = Array.from({ length: praying(m) }, () => pick(openTo(PRAYERBOOK, m.level)));
  m.hp = Math.max(1, Math.round(Saga.maxOf(m) * (0.3 + 0.7 * r())));
  return m;
}
function pixelGame(seed, classes, level = 1, finds = true) {
  const r = rnd(seed),
    S = Saga.newGame(seed, veteran(classes[0], level, r, 'm1', finds));
  S.party[0].hp = Math.min(S.party[0].hp, 9);
  S.party.push(...classes.slice(1).map(c => veteran(c, level, r, 'm' + ++S.made, finds)));
  Object.assign(S, { stage: 'town', gold: 160 + Math.floor(r() * 900), potions: Math.floor(r() * 5) });
  share(S);
  Market.settle(S);
  return S;
}
function deepGame(diff, cls = 'fighter', level = 1, mates = []) {
  const g = new M.Game(fakeUI());
  g.ui.g = g;
  g.lights = () => {};
  g.opt.still = 1;
  g.start(
    R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls,
      sex: 'f',
      align: 'Lawful Good',
      ab: { str: 16, dex: 15, con: 15, int: 16, wis: 14, cha: 17 },
      look: { hair: '#222222', cloth: '#333333', cloak: '#444444' },
      level,
    }),
    diff,
  );
  g.fullPrep(g.hero);
  g.goldN = 5003;
  for (const id of mates) g.join(id);
  // Loaded once, because that alone fills in what an older character lacks.
  return unfold(saved(g));
}
const unfold = s => {
  const g = new M.Game(fakeUI());
  g.ui.g = g;
  g.lights = () => {};
  g.opt.still = 1;
  assert.ok(g.unfold(copy(s)));
  return g;
};
/** The parts of a 3D game that a journey must not change. */
const deepParts = g =>
  bare({
    party: g.party.map(a => ({ cid: a.cid, ch: a.ch, hp: a.hp, dead: !!a.dead })),
    pack: g.pack,
    gold: g.goldN,
    flags: g.flags,
    quests: g.quests,
    diffId: g.diffId,
    seed: g.seed,
    levels: Object.keys(g.levels).sort(),
  });
const pixelParts = S => {
  const { party, gold, potions, flags, deepest, tough, fame = 0 } = S;
  return bare({ party, gold, potions, flags, deepest, tough, fame });
};
/** From the pixel version into a 3D game that is really loaded. */
const down = (S, save = null) => {
  const R_ = J.depart(S);
  assert.ok(R_);
  const s = D.settle(JSON.stringify(R_), save);
  assert.ok(s);
  localStorage.setItem('ninthbell.2', JSON.stringify(s));
  assert.ok(M.Game.peek('2'), 'it can be read from its slot');
  return { g: unfold(s), s, R: R_ };
};
const up = (g, S = null) => {
  const R_ = D.depart(g);
  assert.ok(R_);
  const T = J.arrive(JSON.stringify(R_), S, 5);
  assert.ok(T);
  assert.ok(Saga.load(JSON.stringify(T)), 'it can be loaded');
  return { S: T, R: R_ };
};
/** A 3D game as it lies in the browser. */
const saved = g => {
  assert.ok(g.save('1'));
  return JSON.parse(localStorage.getItem('ninthbell.1'));
};
/** Everything that the party of a pixel game has, by name. */
const thingsOf = S => S.party.flatMap(m => [...m.finds, ...(m.pack || [])]).map(q => (typeof q === 'string' ? q : `${q.k}+${q.plus}`));

test('every spell, prayer and cantrip has a counterpart, and no two have the same one', () => {
  const all = Object.values(PAGES).flatMap(P => P.L);
  assert.ok(all.length > 25);
  for (const k of new Set([...all, ...SPELLBOOK, ...PRAYERBOOK, ...CANTRIPS].filter(k => typeof k === 'string'))) {
    assert.ok(M.D.SPELLS[D.SPELL[k]], k);
    assert.equal(M.D.SPELLS[D.SPELL[k]].cls, PRAYERBOOK.includes(k) ? 'cleric' : 'mage', k);
  }
  assert.equal(new Set(Object.values(D.SPELL)).size, Object.keys(D.SPELL).length);
});

for (const level of [1, 4, 8])
  test(`a pixel party of level ${level} that has only been to the 3D version is the same as before`, () => {
    for (const [i, cls] of ALL.entries())
      for (const finds of [false, true]) {
        const S = pixelGame(
          level * 100 + i,
          [cls, ALL[(i + 1) % ALL.length], ALL[(i + 3) % ALL.length], ALL[(i + 4) % ALL.length]],
          level,
          finds,
        );
        S.party.reverse();
        S.fame = i - 3;
        Object.assign(S.flags, { odile: 1, lantern: 1 });
        const was = pixelParts(S),
          { g, s, R: R1 } = down(S);
        assert.deepEqual(pixelParts(S), was, 'leaving changes nothing');
        assert.deepEqual({ ...J.depart(S), when: 0 }, { ...R1, when: 0 }, 'and can be done twice');
        assert.equal(g.party.length, 4);
        assert.equal(g.hero.ch.tid, 'p-m1');
        for (const a of g.party) {
          const m = S.party.find(q => q.tid === a.ch.tid);
          assert.equal(a.ch.level, level);
          assert.ok(a.ch.measured);
          assert.ok(a.ch.equip.main && (a.ch.equip.armor || a.ch.equip.cloak), `${a.ch.cls} is dressed`);
          assert.ok(Math.abs(a.hp / a.maxhp - m.hp / Saga.maxOf(m)) < 0.12, `${a.hp} of ${a.maxhp}, ${m.hp} of ${Saga.maxOf(m)}`);
          for (const k of [...m.spells, ...(m.prayers || [])]) assert.ok(a.ch.known.includes(D.SPELL[k]));
          assert.equal(M.pointsOf(a.ch), m.points, 'points for talents');
        }
        assert.equal(g.goldN, S.gold * D.RATE);
        const { S: T } = up(g, S);
        assert.deepEqual(pixelParts(T), was, `${cls} ${level} ${finds}`);
        // Once more, now into the 3D game that is there, and home to nothing at all.
        const { g: h } = down(T, saved(g));
        assert.deepEqual(deepParts(h), deepParts(unfold(s)));
        const { S: U } = up(h);
        assert.deepEqual(pixelParts(U), was, 'without the game that was left');
      }
  });
test('the strength of the enemies goes along into a new game', () => {
  for (const { k } of STRENGTHS) {
    const S = pixelGame(3, ['fighter', 'cleric']);
    S.tough = k;
    const { g } = down(S);
    assert.equal(g.diff.tough, k);
    assert.ok(g.px);
  }
});

const CORE = ['fighter', 'paladin', 'ranger', 'cleric', 'thief', 'mage'];
for (const diff of ['merciful', 'standard', 'grim', 'ordinary'])
  test(`a 3D party of "${diff}" that has only been to the pixel version is the same as before`, () => {
    for (const [i, cls] of [...CORE, ...ALL.filter(isPair)].entries())
      for (const level of diff === 'ordinary' ? [1, 8] : [1, 5, 10]) {
        let g = deepGame(diff, cls, level, ['brannoc', 'isaude', 'corvin']);
        if (diff === 'ordinary') for (const a of g.party) M.MS.adopt(a.ch);
        const w = I.enchant(I.mk('longsword'), 2),
          own = [
            w,
            I.enchant(I.mk('robe'), 1),
            I.named('stout'),
            I.named('letter1'),
            I.named('belliron'),
            I.potion(Object.keys(I.POTIONS).at(-1), 2),
            { ...I.enchant(I.mk('leather'), 2), known: false },
          ];
        g.pack.push(...own.filter(q => q.name));
        g.party[1].hp -= 3;
        if (i % 2) Object.assign(g.party[2], { dead: true, hp: -10 });
        g.flags.px = { wat: 1 };
        g.quests.main = 3;
        g.quests.tam = 1;
        g.levels.l2 = D.freshLevel(g.seed, 'l2');
        // Somebody who knows much has recognised a thing or two by the time that it is loaded.
        g = unfold(saved(g));
        const was = deepParts(g),
          { S, R: R1 } = up(g);
        assert.deepEqual(deepParts(g), was, 'leaving changes nothing');
        assert.deepEqual({ ...D.depart(g), when: 0 }, { ...R1, when: 0 }, 'and can be done twice');
        assert.equal(S.party[0].level, Math.min(8, level));
        assert.equal(S.party[0].id, 'm1');
        assert.equal(S.gold, Math.floor(5003 / D.RATE));
        assert.ok(S.flags.prior && S.flags.boss2 && S.flags.shoe && S.flags.edda);
        for (const m of S.party) {
          assert.equal(m.spells.length, slots(m));
          assert.equal((m.prayers || []).length, praying(m));
          assert.ok(m.hp >= 1);
        }
        const back = D.settle(J.depart(S), saved(g));
        assert.deepEqual(deepParts(unfold(back)), was, `${cls} ${level}`);
        // The saved game may be gone. Then only the levels are made again.
        const { levels, ...most } = deepParts(unfold(D.settle(J.depart(S), null)));
        assert.ok(levels.includes('l2'));
        delete most.flags.lit;
        const { levels: _, ...before } = copy(was);
        delete before.flags.lit;
        assert.deepEqual(most, before);
      }
  });

test('what was gained in the 3D version arrives in the pixel version', () => {
  const S = pixelGame(77, ['fighter', 'mage', 'cleric', 'thief'], 3),
    before = copy(S),
    { g } = down(S);
  const mage = g.party.find(a => a.ch.cls === 'mage');
  g.gainXP(20000);
  while (R.canLevel(mage.ch)) {
    R.levelUp(mage.ch);
  }
  const t = ['bolts', 'kindle', 'sculpt', 'extend', 'memory'].find(k => !M.whyNot(mage.ch, k));
  assert.ok(g.learnTalent(mage, t) !== false && mage.ch.talents.includes(t));
  mage.ch.ab.int++;
  g.pack = g.pack.filter(i => i.home?.t !== 'p-m1');
  g.addItem({ ...I.enchant(I.mk('mace'), 3), known: true });
  // Nobody knows yet what this is, so it waits here.
  g.addItem({ ...I.enchant(I.mk('halberd'), 5), known: false });
  g.goldN -= 52;
  g.potion('heal', 2);
  g.quest('tam', 2);
  g.addItem(I.named('ringq'));
  g.settleFind('barber');
  const { S: T } = up(g, S),
    m = T.party.find(q => q.cls === 'mage'),
    was = before.party.find(q => q.cls === 'mage');
  assert.ok(m.level > was.level);
  assert.equal(m.rolls.length, m.level);
  assert.deepEqual(m.rolls.slice(0, 3), was.rolls);
  assert.ok(m.talents.includes(t) && was.talents.every(k => m.talents.includes(k)));
  assert.equal(m.ab.int, was.ab.int + 1);
  assert.equal(T.gold, Math.floor((before.gold * D.RATE - 52) / D.RATE));
  assert.equal(T.potions, before.potions + 2);
  assert.ok(T.flags.tam && !before.flags.tam);
  assert.ok(T.kept.used.includes('barber'));
  assert.ok(thingsOf(T).some(k => /^mace\+3/.test(k)));
  const sold = before.party[0].pack.length;
  assert.equal(thingsOf(T).length, thingsOf(before).length - sold + 1);
});
test('what was gained in the pixel version arrives in the 3D version', () => {
  const g = deepGame('standard', 'mage', 3, ['brannoc', 'wren']);
  g.pack.push({ ...I.enchant(I.mk('longsword'), 1), known: true }, { ...I.enchant(I.mk('mace'), 2), known: true });
  const save = saved(g),
    main = copy(g.party[1].ch.equip.main),
    { S } = up(g),
    save2 = saved(g),
    hero = S.party[0],
    b = S.party[1];
  assert.ok(save.party);
  assert.equal(thingsOf(S).filter(k => /^(sword|mace)\+[12]/.test(k)).length, 2);
  // The sword is sold, Brannoc's own weapon is improved, something is found, and the mage learns.
  const bag = Saga.packOf(hero),
    i = bag.findIndex(k => /^sword/.test(k.k || k));
  Market.sell(S, hero.id, i);
  Saga.improve(b, 'w');
  bag.push('gauntlets', 'steady');
  grant(hero, 2500, rnd(4));
  assert.ok(hero.level > 3);
  hero.spells = ['fireball', 'missile', 'web', 'grease'];
  hero.ab.int++;
  S.potions = 7;
  S.flags.beds = 1;
  const h = unfold(D.settle(J.depart(S), save2));
  assert.ok(h.hero.ch.level > 3 && !h.hero.ch.measured);
  assert.ok(h.hero.ch.xp >= R.CLASSES.mage.xp[h.hero.ch.level - 1] && h.hero.ch.xp < R.xpNext(h.hero.ch));
  assert.equal(h.hero.ch.rolls.length, h.hero.ch.level);
  assert.ok(h.hero.ch.known.includes('fireball') && h.hero.ch.known.length > g.hero.ch.known.length);
  assert.equal(h.hero.ch.ab.int, g.hero.ch.ab.int + 1);
  assert.equal(h.goldN, S.gold * D.RATE + (g.goldN % D.RATE));
  const w = h.party[1].ch.equip.main;
  assert.deepEqual([w.id, w.base, w.plus], [main.id, main.base, (main.plus || 0) + 1]);
  assert.ok(!h.owned().some(q => q.base === 'longsword' && q.plus === 1 && q !== w));
  assert.equal(h.owned().filter(q => q.base === 'mace' && q.plus === 2).length, 1);
  assert.deepEqual(h.pack.filter(q => q.pix).map(q => q.pix), ['gauntlets', 'steady']); // prettier-ignore
  assert.equal(h.pack.filter(q => q.base === 'potion' && q.sub === 'heal').reduce((n, q) => n + q.qty, 0), 7); // prettier-ignore
  assert.equal(h.q('beds'), 1);
});
test('every kind of potion travels, both ways, and what was drunk or bought on one side is so on the other', () => {
  const g = deepGame('standard', 'fighter', 3),
    count = q => bare(q.pack.filter(i => i.base === 'potion').reduce((n, i) => ({ ...n, [i.sub]: (n[i.sub] || 0) + i.qty }), {})),
    had = count(g).heal || 0;
  g.pack.push(I.potion('fire', 2), I.potion('speed', 3), I.potion('antidote', 1));
  const id = g.pack.find(i => i.sub === 'speed').id,
    { S, R: out } = up(g);
  assert.deepEqual(S.brews, { speed: 3, antidote: 1, fireward: 2 });
  assert.equal(S.potions, had);
  // One is drunk, the last of another kind too, and something new is bought.
  S.brews = { speed: 2, fireward: 4, giant: 1 };
  const h = unfold(D.settle(J.depart(S), saved(g)));
  assert.deepEqual(count(h), bare({ ...(had && { heal: had }), fire: 4, speed: 2, giant: 1 }));
  assert.equal(h.pack.find(i => i.sub === 'speed').id, id, 'it is the same bottle');
  assert.deepEqual(up(h, S).S.brews, S.brews);
  // A record from before the pixel version knew them says nothing about them, and they wait as they did then.
  const old = copy(out);
  delete old.brews;
  delete old.kept['3d'].brewed;
  const T = J.arrive(old, null, 1);
  assert.equal(T.brews, undefined);
  assert.deepEqual(count(unfold(D.settle(J.depart(T), null))), count(g));
});
test('things that only the 3D version knows wait for the way back, however often the party travels', () => {
  let g = deepGame('standard', 'mage', 5, ['brannoc', 'wren']);
  const put = (a, i, slot) => {
      i.known = true;
      const { E, back } = R.putOn(a.ch, i, slot);
      a.ch.equip = E;
      g.pack.push(...back);
    },
    unknown = { ...I.enchant(I.mk('longsword'), 3), known: false };
  // Everything there is with a name, a stone, a scroll and some potions, and something that nobody recognises. A part of it is worn.
  for (const k in I.NAMED) g.pack.push({ ...I.named(k), known: true });
  g.pack.push(
    unknown,
    { ...I.enchant(I.mk('robe'), 1), known: false },
    I.scroll('recall', M.D.SPELLS),
    I.potion(Object.keys(I.POTIONS).at(-1), 2),
    I.mk('chain'),
  );
  put(g.hero, I.named('wizring'), 'ring1');
  put(g.hero, I.named('firering'), 'ring2');
  put(g.hero, I.named('wispearl'));
  put(g.party[1], I.named('hill'));
  put(g.party[1], I.named('health'));
  put(g.party[2], I.named('dexg'));
  g = unfold(saved(g));
  const was = deepParts(g);
  let S = null,
    size = 0;
  for (let n = 0; n < 4; n++) {
    S = up(g, n === 2 ? null : S).S;
    const L = S.party.flatMap(m => m.finds.concat(m.pack || []));
    assert.ok(L.every(q => q && (typeof q !== 'string' || GEAR[q])));
    const T = J.depart(S);
    if (n === 1) size = JSON.stringify(T).length;
    // The record comes back from a file, the game that was left is there or not, and nothing is lost or doubled.
    g = unfold(D.settle(JSON.stringify(T), n === 1 ? null : saved(g)));
    const { levels, flags, ...now } = deepParts(g),
      { levels: _, flags: __, ...before } = was;
    assert.ok(levels && flags);
    assert.deepEqual(now, before, `trip ${n + 1}`);
    if (n === 3) assert.ok(JSON.stringify(T).length < size * 1.1, 'the record does not grow with every trip');
  }
  // Things are sold there and here, and what waits is not touched by it.
  S = up(g, S).S;
  for (const m of S.party) delete m.pack;
  g = unfold(D.settle(J.depart(S), saved(g)));
  for (const k of ['wizring', 'firering', 'wispearl', 'hill', 'health', 'dexg', 'stout', 'freering', 'saintbone'])
    assert.equal(g.owned().filter(i => i.key === k).length, was.pack.concat(was.party.flatMap(a => Object.values(a.ch.equip))).filter(i => i?.key === k).length, k); // prettier-ignore
  assert.equal(g.party[0].ch.equip.ring1.key, 'wizring');
  assert.ok(g.pack.some(i => i.id === unknown.id && !i.known));
  assert.ok(!g.pack.some(i => i.key === 'ogre'));
});
test('a find that nobody knows any more is left out, and the party arrives all the same', () => {
  const A = J.depart(pixelGame(14, ['fighter', 'cleric'], 3));
  A.party[0].finds = ['no such thing'];
  A.party[0].pack = ['gone', { k: 'nothing', plus: 1 }, 'steady'];
  assert.deepEqual(J.read(A).party[0].pack, ['steady']);
  assert.ok(J.arrive(A, null, 1) && unfold(D.settle(A)));
});
test('people are as strong in the 3D version as in the pixel version, with everything that they wear', () => {
  for (const [i, cls] of ALL.entries())
    for (const level of [1, 5, 8]) {
      const S = pixelGame(500 + i * 10 + level, [cls, 'cleric'], level),
        { g } = down(S),
        [a, m] = [g.hero, S.party[0]],
        F = full(m);
      assert.equal(a.st.ac, F.ac, `${cls} ${level} armour class: ${m.finds}`);
      assert.equal(a.maxhp, F.max, `${cls} ${level} hit points: ${m.finds}`);
    }
});
test('somebody can be hired or let go on either side, and nothing is there twice', () => {
  const g = deepGame('standard', 'fighter', 3, ['brannoc', 'wren']);
  const { S } = up(g),
    n = thingsOf(S).length;
  Market.settle(S);
  S.gold = 2000;
  const wren = S.party.find(m => m.name === g.party[2].name);
  assert.ok(Market.dismiss(S, wren.id));
  assert.ok(Market.hire(S, S.recruits.find(m => !m.own3d).id));
  assert.equal(thingsOf(S).length, n);
  const h = unfold(D.settle(J.depart(S), saved(g)));
  assert.equal(h.party.length, 3);
  assert.deepEqual(h.party.map(p => p.cid).slice(0, 2), [undefined, 'brannoc']);
  assert.ok(h.party[2].ch.hired && h.waiting().length === 0);
  assert.ok(h.companions.wren && h.flag('wrenTown'));
  const ids = [...h.owned(), ...Object.values(h.companions.wren.ch.equip)].filter(Boolean).map(i => i.id);
  assert.equal(new Set(ids).size, ids.length);
  // Wren is asked again here, and the one from the pixel version is let go.
  assert.ok(h.join('wren'));
  h.dismiss(h.party[2]);
  assert.equal(h.waiting().length, 1);
  const T = up(h, S).S;
  assert.deepEqual(T.party.map(m => m.name), ['Ada', g.party[1].name, wren.name]); // prettier-ignore
  assert.equal(T.friends.length, 1);
  assert.equal(new Set([...T.party, ...T.friends, ...T.recruits].map(m => m.id)).size, 3 + T.friends.length + T.recruits.length);
  // And the other way round: the friend at the inn there is hired here.
  const k = unfold(D.settle(J.depart(T), saved(h)));
  k.hire(k.waiting()[0].id);
  assert.equal(k.party.length, 4);
  const U = up(k, T).S;
  assert.deepEqual([U.party.length, U.friends.length], [4, 0]);
});

const fightHere = S => {
  const L = S.levels[S.depth],
    r = L.rooms.find(q => !q.cleared && q.kind !== 'boss');
  S.pos = { ...L.start };
  Saga.meetRoom(S, r.id, 0);
  talkOn(S, rnd(3));
  S.stage = 'fight';
  const F = Saga.battle(S);
  play(F);
  assert.ok(F.over);
};
const enterAll = g => {
  for (const id of ['l1', 'l2', 'l3', 'l4', 'l5', 'l6']) g.enter(id);
};
const DEAD = [
  [[], 2, 'l2', 1],
  [['prior'], 3, 'l3', 3],
  [['prior', 'corvane'], 5, 'l5', 5],
  [['prior', 'corvane', 'founder'], 6, 'l6', 6],
];
for (const [dead, deepest, at] of DEAD) {
  const name = dead.at(-1) || 'nobody';
  test(`a party from the pixel version that has beaten ${name} finds it so in the 3D version, and plays on`, () => {
    const S = pixelGame(900 + deepest, ['fighter', 'mage', 'cleric', 'thief'], 4);
    for (const k of dead) {
      S.flags[k] = S.flags['boss' + BOSS[k].depth] = 1;
      S.told.push(k);
    }
    S.deepest = deepest;
    const { g } = down(S);
    assert.equal(g.deepest(), +at[1]);
    for (let i = 1; i <= Math.min(5, +at[1]); i++) assert.ok(g.flag('lit')['l' + i]);
    assert.ok(!g.flag('lit')['l' + (+at[1] + 1)]);
    for (const k of dead) assert.ok(DONE[k](g));
    const xp = g.hero.ch.xp;
    for (let i = 1; i <= +at[1]; i++) {
      const id = 'l' + i;
      if (i < 6) assert.ok(g.travel(id, 'lantern'));
      else g.enter(id);
      const has = m => g.foes.some(f => f.mk === m) || g.npcs.some(n => n.npc === m);
      if (i === 2) {
        assert.equal(has('prior'), !dead.includes('prior'));
        assert.equal(!!g.levels.l2.props.gate, dead.includes('prior'));
      }
      if (i === 4) assert.equal(has('grummoch'), !dead.includes('corvane'));
      if (i === 5) assert.ok(!has('corvane') && !g.foes.some(f => f.hold));
      if (i === 6) {
        assert.equal(has('founder'), !dead.includes('founder'));
        assert.ok(has('ysolde'));
        if (dead.includes('founder')) assert.equal(g.foes.length, 0);
      }
      assert.ok(!g.bossFight(), 'the way down is open');
    }
    if (dead.length) assert.equal(g.hero.ch.xp, xp, 'nothing is paid twice');
    // Somebody is met, and it comes to blows.
    g.enter('l1');
    const f = g.foes[0];
    Object.assign(g.hero, g.freeNear(f.x + 1, f.z) || {});
    g.alertPack(f);
    g.openFight?.();
    for (let i = 0; i < 400; i++) {
      clock.run(0.05);
      g.tick(0.05);
    }
    assert.ok(g.foes.length || g.stats.kills);
    assert.ok(g.hero.st.maxhp > 0);
  });
  test(`a party from the 3D version that has beaten ${name} finds it so in the pixel version, and plays on`, () => {
    for (const later of [false, true]) {
      const g = deepGame('standard', 'fighter', 6, ['brannoc', 'wren', 'isaude']);
      let S = null;
      if (later) {
        S = up(g).S;
        for (let d = 1; d <= 6; d++) Saga.levelAt(S, d);
      }
      for (let i = 1; i <= +at[1]; i++) g.enter('l' + i);
      g.enter('town');
      if (dead.includes('prior')) g.quests.main = 3;
      if (dead.includes('corvane')) Object.assign(g.flags, { corvaneDead: 1, corvaneFought: 1 });
      if (dead.includes('corvane')) g.quests.main = 6;
      if (dead.includes('founder')) Object.assign(g.flags, { founderDead: 1, founderFought: 1 });
      if (dead.includes('founder')) g.quests.main = 7;
      const T = up(g, S).S;
      assert.equal(T.deepest, deepest === 3 ? 3 : deepest);
      for (const k in BOSS) assert.equal(!!T.flags['boss' + BOSS[k].depth], dead.includes(k), k);
      const Q = Saga.load(JSON.stringify(T));
      for (let d = 1; d <= Q.deepest; d++) {
        assert.ok(later || Saga.litOn(Q, d), 'lantern ' + d);
        Saga.descend(Q, d, 'lantern');
        const boss = Q.levels[d].rooms.find(r => r.kind === 'boss');
        if (boss)
          assert.equal(
            boss.cleared,
            dead.some(k => BOSS[k].depth === d),
          );
        assert.equal(Q.levels[d].things.some(t => t.id === 'girl'), d === 6 && dead.includes('founder')); // prettier-ignore
      }
      Saga.descend(Q, 1);
      fightHere(Q);
    }
  });
}
test('the 3D levels can all be entered by a party that has arrived, whatever has happened', () => {
  for (const n of [1, 3]) {
    const S = pixelGame(40 + n, ['ranger', 'paladin', 'cleric', 'mage'], 8);
    if (n > 1) Object.assign(S.flags, { odile: 1, prior: 1, boss2: 1, corvane: 1, boss4: 1, knew: 1, tam: 1, isaude: 1, tobin: 1, jem: 1, wat: 1, list: 1, shoe: 1, name: 1 }); // prettier-ignore
    S.deepest = n > 1 ? 5 : 1;
    const { g } = down(S);
    enterAll(g);
    g.enter('town');
    assert.ok(SG.goalOf(g));
    if (n > 1) {
      assert.ok(g.hasItem('letter1') && g.hasItem('ringq'));
      assert.ok(g.npcs.some(q => q.npc === 'isaude') && g.npcs.some(q => q.npc === 'jem'));
      const V = SG.view(g).flags;
      for (const k of Object.keys(S.flags)) if (!/^boss/.test(k)) assert.ok(V[k], k);
    }
  }
});
test('every flag of the story is known on the other side', () => {
  const all = new Set();
  JSON.stringify([EVENTS, BOSS], (k, v) => {
    if (k === 'flag' && typeof v === 'string') all.add(v);
    return v;
  });
  const S = pixelGame(8, ['fighter', 'cleric']);
  for (const k of all) S.flags[k] = 1;
  const { g } = down(S),
    V = SG.view(g).flags;
  for (const k of all) if (J.lasting(k)) assert.ok(V[k], k);
  const T = up(g).S;
  for (const k of all) if (J.lasting(k)) assert.ok(T.flags[k], k);
});
test('a story that belongs to somebody goes along, and is told to its end where they are', () => {
  const S = pixelGame(12, ['fighter', 'cleric', 'thief'], 3),
    m = S.party[1];
  m.tale = { id: 'reed', at: 1, d: 3, due: 2 };
  S.told.push('tale:reed');
  const { g } = down(S),
    a = g.party.find(p => p.ch.tid === m.tid);
  assert.deepEqual([a.ch.tale.at, a.ch.tale.lv], [1, 'l2']);
  assert.ok(g.flags.tales.includes('reed'));
  const end = Object.keys(SG.TALES.reed.after)[0];
  g.taleStep('reed:place', end);
  const T = up(g, S).S.party.find(p => p.tid === m.tid);
  assert.deepEqual([T.tale.at, T.tale.end], [2, end]);
});

test('the game that waits may have been played on, and is in Vessen all the same', () => {
  const S = pixelGame(21, ['fighter', 'mage', 'cleric'], 3),
    { g } = down(S);
  Saga.descend(S, 1);
  S.pos = { ...S.levels[1].start };
  Saga.meetRoom(S, S.levels[1].rooms.find(r => !r.cleared).id, 0);
  S.stage = 'fight';
  S.fight = JSON.parse(JSON.stringify(Saga.battle(S)));
  const T = up(g, S).S;
  assert.deepEqual([T.stage, T.depth, T.enc, T.fight, T.talk, T.offers, T.drill], ['town', 0, null, null, null, [], undefined]);
  assert.equal(S.stage, 'fight', 'the one that was given is not touched');
  g.enter('l1');
  const s = D.settle(J.depart(T), saved(g));
  assert.equal(s.levelId, 'town');
  assert.ok(Number.isFinite(s.pos.x) && Number.isFinite(s.pos.z));
  assert.equal(unfold(s).levelId, 'town');
});
test('nobody leaves in the middle of something, or after the end', () => {
  const S = pixelGame(5, ['fighter', 'mage']);
  assert.equal(J.mayLeave(S), '');
  for (const o of [
    { stage: 'talk' },
    { depth: 2, stage: 'walk' },
    { stage: 'fight', drill: {} },
    { stage: 'done' },
    { flags: { end_home: 1 } },
  ])
    assert.match(J.mayLeave({ ...S, ...o }), /\.$/);
  const g = deepGame('standard', 'fighter', 1, ['wren']);
  assert.equal(D.mayLeave(g), '');
  g.flags.ended = 1;
  assert.match(D.mayLeave(g), /\.$/);
  g.flags.ended = 0;
  g.enter('l1');
  assert.match(D.mayLeave(g), /\.$/);
  assert.match(J.mayLeave(null), /\.$/);
  assert.match(D.mayLeave(null), /\.$/);
});
test('the journey is saved in both versions, and a new 3D game has none', () => {
  const S = pixelGame(31, ['fighter', 'mage', 'cleric']),
    { g } = down(S),
    T = Saga.load(JSON.stringify(up(g, S).S));
  assert.equal(T.journey, S.journey);
  assert.ok(T.kept['3d'] && T.party.every(m => m.tid && m.own3d));
  const h = unfold(saved(g));
  assert.equal(h.journey, S.journey);
  assert.ok(h.kept.pixel);
  h.reset();
  assert.equal(h.journey, null);
  assert.ok(!('journey' in saved(deepGame('standard'))));
});

test('a record from anybody is checked, and is never the end of anything', () => {
  const S = pixelGame(61, ['fighter', 'mage', 'cleric', 'thief'], 5);
  S.flags.odile = 1;
  const good = up(down(S).g, S).S,
    A = J.depart(good),
    B = D.depart(down(good).g);
  assert.deepEqual(J.read(JSON.stringify(A)), A);
  assert.deepEqual(J.read(B), B);
  for (const q of [
    null,
    undefined,
    3,
    '',
    '{',
    '[]',
    '{}',
    [],
    { v: 1 },
    { ...A, v: 2 },
    { ...A, from: 'x' },
    { ...A, journey: '<b>' },
    { ...A, party: [] },
  ])
    // prettier-ignore
    assert.equal(J.read(q), null);
  assert.equal(J.read({ ...A, party: [...A.party, ...A.party] }), null);
  assert.equal(J.read({ ...A, gold: null }), null);
  for (const o of [{ cls: 'king' }, { cls: '__proto__' }, { race: 'constructor' }, { ab: { str: 'x' } }, { tid: '"><img>' }])
    assert.equal(J.read({ ...A, party: [{ ...A.party[0], ...o }] }), null, JSON.stringify(o));
  const odd = J.read({
    ...A,
    party: [
      { ...A.party[0], name: '<img src="x">', level: 99, xp: 1e99, hp: -4, finds: ['toString', 'nothing', 'helm', 'helm'], bogus: 1 },
    ],
  });
  assert.ok(!/[<>"]/.test(odd.party[0].name) && odd.party[0].level === 8 && odd.party[0].hp === 1 && !('bogus' in odd.party[0]));
  assert.equal(odd.party[0].finds.length, 1);
  const p = J.read(JSON.stringify(A).replace('"flags":{', '"flags":{"__proto__":1,"constructor":1,'));
  assert.ok(!Object.hasOwn(p.story.flags, '__proto__') && !Object.hasOwn(p.story.flags, 'constructor'));
  // Somebody has changed one thing somewhere.
  const r = rnd(7),
    junk = [null, -1, 1e300, 'x', '<b>', [], {}, true, 0, [null], { k: 'sword' }],
    text = [JSON.stringify(A), JSON.stringify(B)];
  let bad = 0,
    ok = 0;
  for (let i = 0; i < 700; i++) {
    const q = JSON.parse(text[i % 2]);
    for (let n = 0; n < 1 + (i % 3); n++) {
      let o = q;
      for (let deep = 0; ; deep++) {
        const K = Object.keys(o),
          k = K[Math.floor(r() * K.length)];
        if (k === undefined) break;
        if (o[k] && typeof o[k] === 'object' && r() < 0.85) o = o[k];
        else {
          if (r() < 0.3) delete o[k];
          else o[k] = copy(junk[Math.floor(r() * junk.length)]);
          break;
        }
      }
    }
    const a = J.arrive(q, null, i),
      s = D.settle(q, null);
    assert.equal(!a, !J.read(q));
    assert.equal(!s, !a);
    if (!a) {
      bad++;
      continue;
    }
    ok++;
    assert.equal(a.stage, 'town');
    if (i % 5 === 0) assert.ok(Saga.load(JSON.stringify(a)));
    assert.ok(s.party.length && Number.isFinite(s.gold) && s.party.every(p => Number.isFinite(p.hp) && p.ch.level >= 1));
    if (i % 5 === 0) unfold(s);
  }
  assert.ok(bad > 5 && ok > 50, `${bad} ${ok}`);
});
test('the party waits in the browser, and a browser that refuses is no reason to stop', () => {
  const A = J.depart(pixelGame(1, ['fighter', 'mage'])),
    keep = globalThis.localStorage;
  J.gone();
  assert.equal(J.waiting(), null);
  assert.equal(J.leave(A), true);
  assert.deepEqual(J.waiting(), A);
  localStorage.setItem(J.STORE, '{"v":');
  assert.equal(J.waiting(), null);
  J.gone();
  try {
    delete globalThis.localStorage;
    assert.equal(J.leave(A), false);
    assert.equal(J.waiting(), null);
    J.gone();
  } finally {
    globalThis.localStorage = keep;
  }
});
void [placeOf, numberOf];

test('Old Marrow falls only once, in whichever version that was', () => {
  const lair = S => S.levels[4].rooms.find(r => r.pack[0] === 'marrow');
  {
    const g = deepGame('standard', 'fighter', 6, ['brannoc', 'wren', 'isaude']),
      S = up(g).S;
    Saga.levelAt(S, 4);
    assert.ok(!lair(S).cleared);
    g.onKill({ mk: 'grummoch' });
    g.enter('town');
    assert.ok(lair(up(g, S).S).cleared, 'a level that is there already');
    const T = up(g).S;
    Saga.levelAt(T, 4);
    assert.ok(lair(T).cleared, 'and a new one');
  }
  for (const gone of [false, true]) {
    const S = up(deepGame('standard', 'fighter', 6, ['brannoc', 'wren', 'isaude'])).S;
    S.flags.prior = S.flags.boss2 = 1;
    S.told.push('prior');
    if (gone) S.flags.marrow = 1;
    S.deepest = 4;
    const { g } = down(S);
    g.enter('l4');
    assert.equal(
      g.foes.some(f => f.mk === 'grummoch'),
      !gone,
    );
  }
});

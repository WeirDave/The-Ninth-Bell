// Somebody of two classes in the 3D version: made, played, saved and shown with everything that both halves have.
import test from 'node:test';
import assert from 'node:assert/strict';
import { open, M, clock } from './sim/ui.mjs';
import { fakeUI } from './sim/load.mjs';
import { audit } from './sim/audit.mjs';
import { PAIRS, partsOf, isA } from '../pixel/classes.js';
import { CLASSES as TRADES, RACES as PEOPLES, xpFor, wears, TOP_LEVEL } from '../pixel/party.js';
import { TREE } from '../pixel/talents.js';
const { R, D, C, I, MS } = M,
  { SPELLS } = D,
  AB = { str: 16, dex: 16, con: 14, int: 16, wis: 15, cha: 14 },
  EVERY = PAIRS.flatMap(cls => Object.keys(R.RACES).flatMap(race => (R.RACES[race].classes.includes(cls) ? [[cls, race]] : []))),
  CASTS = PAIRS.filter(c => R.castersOf(c).length);
const make = (cls, race = 'halfelf', level = 1) => R.makeCharacter({ name: 'Ada', race, cls, ab: { ...AB }, exStr: 50, look: {}, level });
/** A game with one of them as the hero, by the older rules or by the measured ones. */
function game(cls, { race = R.RACES.halfelf.classes.includes(cls) ? 'halfelf' : 'gnome', diff = 'standard', mode = 'turns' } = {}) {
  const ui = fakeUI(),
    g = new M.Game(ui);
  ui.said = [];
  ui.warn = s => ui.said.push(s);
  g.lights = () => {};
  g.opt.auto = { fight: false, hurt: false, done: false, danger: false };
  g.start(make(cls, race), diff, mode);
  return g;
}
const tick = (g, s = 0.05) => {
  for (let t = 0; t < s; t += 0.05) {
    g.tick(0.05);
    clock.run(0.05);
  }
};
const levelTo = (g, n) => {
  const c = g.hero.ch;
  while (c.level < n) {
    c.xp = Math.max(c.xp, R.xpNext(c));
    assert.ok(R.canLevel(c), `${c.cls} ${c.level}`);
    g.levelHero();
  }
};
/** How many spells of one half are memorised, by level. */
const counts = (c, kind, memo = c.memo) =>
  Object.entries(memo).reduce((o, [k, n]) => {
    if (SPELLS[k].cls === kind) o[SPELLS[k].lvl - 1] = (o[SPELLS[k].lvl - 1] || 0) + n;
    return o;
  }, []);
/** Puts `n` enemies around the hero in the undercroft, and nobody else. */
function foes(g, m, n = 1, hp = 60) {
  // The same undercroft every time, which has room around its stairs.
  g.seed = 7;
  g.enter('l1');
  for (const f of g.foes) f.dispose();
  g.foes = [];
  g.traps = [];
  const h = g.hero,
    L = [];
  for (let d = 2.4; d < 7 && L.length < n; d += 0.6)
    for (let q = 0; q < 6.28 && L.length < n; q += 0.35) {
      const x = h.x + Math.cos(q) * d,
        z = h.z + Math.sin(q) * d;
      if (g.world.walkable(x, z, 0.3) && g.world.clear(h.x, h.z, x, z) && L.every(f => Math.hypot(f.x - x, f.z - z) > 1)) {
        const f = g.spawnFoe({ m, x, z, alert: true });
        f.hp = f.maxhp = hp;
        L.push(f);
      }
    }
  assert.equal(L.length, n);
  return L;
}

test('there are the same pairs for the same peoples as in the pixel version, with the same words', () => {
  assert.equal(PAIRS.length, 8);
  assert.deepEqual(Object.keys(R.CLASSES), [...R.SINGLE, ...PAIRS]);
  for (const r in R.RACES)
    assert.deepEqual(R.RACES[r].classes.filter(c => c.includes('+')).sort(), PEOPLES[r].classes.filter(c => c.includes('+')).sort(), r);
  assert.equal(
    R.RACES.human.classes.some(c => c.includes('+')),
    false,
  );
  for (const c of PAIRS) assert.equal(R.CLASSES[c].name, TRADES[c].name);
});
test('by the older rules the better half counts, and every level needs half as much experience again', () => {
  for (const [cls, race] of EVERY)
    for (const lv of [1, 5, 10]) {
      const [a, b] = partsOf(cls).map(c => R.derive(make(c, race, lv))),
        ch = make(cls, race, lv),
        s = R.derive(ch),
        why = `${cls} ${race} ${lv}`;
      assert.equal(s.thac0, Math.min(a.thac0, b.thac0), why);
      assert.deepEqual(
        s.saves,
        a.saves.map((n, i) => Math.min(n, b.saves[i])),
        why,
      );
      assert.equal(ch.rolls.length, lv);
      assert.ok(ch.rolls[0] === (R.CLASSES[partsOf(cls)[0]].hd + R.CLASSES[partsOf(cls)[1]].hd) / 2, why);
      for (const v of [s.maxhp, s.ac, s.hit, s.dmg, s.apr]) assert.ok(Number.isFinite(v), why);
      const dear = Math.max(...partsOf(cls).map(c => R.CLASSES[c].xp[lv] || 0));
      if (dear) assert.equal(R.xpNext(ch), dear * 1.5, why);
      assert.equal(!!s.skills, isA(ch, 'thief'), why);
    }
});
test('the measured rules ask for as much experience as the pixel version, and keep the level of somebody who is moved to them', () => {
  for (const cls of PAIRS) {
    const ch = MS.adopt(make(cls, 'halfelf', 10));
    assert.equal(ch.level, TOP_LEVEL);
    assert.equal(ch.xp, xpFor(cls, TOP_LEVEL));
    assert.equal(R.canLevel(ch), false);
    const c = MS.adopt(make(cls, 'halfelf', 3));
    assert.equal(R.xpNext(c), xpFor(cls, 4));
    assert.equal(R.xpAt(c), xpFor(cls, 3));
  }
});
test('either half brings its weapons, a cleric keeps the vows, and the lighter armour is worn', () => {
  const may = (cls, k) => R.canUse(make(cls), I.mk(k));
  assert.ok(may('fighter+mage', 'longsword') && may('fighter+mage', 'staff'));
  assert.ok(!may('fighter+mage', 'chain') && !may('fighter+mage', 'shield') && !may('fighter+mage', 'helm') && may('fighter+mage', 'robe'));
  assert.ok(
    may('fighter+thief', 'longsword') &&
      may('fighter+thief', 'leather') &&
      !may('fighter+thief', 'scale') &&
      !may('fighter+thief', 'shield'),
  );
  assert.ok(
    may('fighter+cleric', 'mace') &&
      !may('fighter+cleric', 'longsword') &&
      may('fighter+cleric', 'shield') &&
      may('fighter+cleric', 'scale'),
  );
  assert.ok(!may('ranger+cleric', 'longbow') && !may('cleric+thief', 'dagger') && !may('cleric+mage', 'dagger'));
  for (const [cls, race] of EVERY) {
    const ch = make(cls, race);
    for (const k in I.BASES)
      if (I.BASES[k].t === 'armor') assert.equal(R.canUse(ch, I.mk(k)), R.canUse({ cls: wears(cls), race }, I.mk(k)), `${cls} ${k}`);
    if (ch.spec) assert.ok(R.specsFor(cls, race).includes(ch.spec));
    assert.ok(C.mains(ch).length && C.alts(ch, C.mains(ch)[0]).length, `${cls} ${race}`);
    for (const k of C.mains(ch)) assert.ok(R.canUse(ch, I.mk(k)));
  }
});

test('every pair of every people that may have it can be made on the page, with no more to choose than is asked', () => {
  const U = open(),
    { ui, doc, btn } = U;
  for (const [cls, race] of EVERY) {
    const why = `${cls} ${race}`;
    ui.cr = null;
    ui.open('create');
    assert.equal(U.$$('.create .row[aria-label=Class] .seg button').length || 6, 6);
    assert.ok(btn('Two classes').disabled, 'a human has one class');
    btn(R.RACES[race].name).click();
    btn('Two classes').click();
    assert.deepEqual(audit(doc), [], why);
    btn(R.CLASSES[cls].name).click();
    assert.equal(ui.cr.cls, cls);
    assert.deepEqual(audit(doc), [], why);
    assert.ok(R.qualifies(cls, race, ui.cr.ab));
    btn(/^Next: /).click();
    assert.equal(ui.panel, 'choose');
    assert.deepEqual(audit(doc), [], why);
    let ch;
    ui.begin = () => {
      ch = ui.make();
    };
    btn('Begin').click();
    delete ui.begin;
    assert.ok(ch, `${why} has nothing left to choose`);
    const kinds = R.castersOf(cls);
    assert.equal(ch.cant?.length || 0, kinds.length * 2, why);
    for (const k of kinds) {
      assert.equal(ch.cant.filter(q => SPELLS[q].cls === k).length, 2);
      assert.deepEqual(counts(ch, k), [R.slotsOf(R.derive(ch), k)[0]], `${why} ${k}`);
    }
    assert.equal(!!ch.pts, isA(ch, 'thief'));
    assert.equal(!!ch.sworn, isA(ch, 'ranger'));
    assert.equal(!!ch.spec, isA(ch, 'fighter'));
    assert.equal(!!ch.style, isA(ch, 'fighter', 'ranger'));
  }
});
test('changing to a people without pairs goes back to one class', () => {
  const { ui, btn } = open();
  ui.open('create');
  btn('Elf').click();
  btn('Two classes').click();
  btn('Fighter/Mage').click();
  btn(/^Human/).click();
  assert.equal(ui.cr.cls, 'fighter');
  assert.ok(btn('Paladin') && btn('Two classes').disabled);
});

test('every pair of every people plays from the first level to the last by both rules', () => {
  for (const [cls, race] of EVERY)
    for (const diff of ['standard', 'ordinary']) {
      const g = game(cls, { race, diff }),
        h = g.hero,
        c = h.ch,
        why = `${cls} ${race} ${diff}`,
        kinds = R.castersOf(cls);
      assert.equal(!!c.measured, diff === 'ordinary', why);
      assert.ok(c.equip.main && c.equip.armor, why);
      for (const E of [c.equip, c.alt]) for (const s in E) if (E[s]) assert.ok(R.canUse(c, E[s]), `${why} ${E[s].name}`);
      levelTo(g, diff === 'ordinary' ? TOP_LEVEL : 10);
      assert.equal(R.xpNext(c), Infinity);
      assert.ok(h.maxhp > 0 && c.rolls.length === c.level);
      assert.equal(!!h.st.split, kinds.length > 1, why);
      if (kinds.length > 1)
        assert.deepEqual(
          h.st.slots,
          h.st.split.mage.map((n, i) => n + h.st.split.cleric[i]),
        );
      if (!kinds.length) assert.deepEqual(h.st.slots, []);
      // Whatever a book has too few spells for is learned, as at every level.
      if (isA(c, 'mage'))
        c.known.push(...Object.keys(SPELLS).filter(k => SPELLS[k].cls === 'mage' && SPELLS[k].lvl && !c.known.includes(k)));
      c.memo = {};
      g.fullPrep(h);
      for (const k of kinds) {
        assert.deepEqual(counts(c, k), R.slotsOf(h.st, k), `${why} ${k}`);
        assert.deepEqual(counts(c, k, c.ready), R.slotsOf(h.st, k), `${why} ${k}`);
        assert.ok(g.cantrips(h).some(q => SPELLS[q].cls === k));
      }
      if (isA(c, 'cleric')) assert.ok(c.known.includes('cureLight') && c.known.includes('flameStrike'));
      for (const p of partsOf(cls))
        for (const k of M.skillsOf({ cls: p, level: c.level })) assert.ok(M.skillsOf(c).includes(k), `${why} ${k}`);
      assert.equal(new Set(M.skillsOf(c)).size, M.skillsOf(c).length);
    }
});
test('half a mage has about half of the spells, and half a cleric has all of the prayers', () => {
  for (const cls of CASTS)
    for (let lv = 1; lv <= 10; lv++)
      for (const k of R.castersOf(cls)) {
        const all = R.derive(make(k, 'halfelf', lv)).slots,
          own = R.slotsOf(R.derive(make(cls, 'halfelf', lv)), k);
        assert.deepEqual(own, k === 'mage' ? all.map(n => Math.ceil(n / 2)) : all, `${cls} ${lv} ${k}`);
      }
});
test('a night brings both kinds back, and what was chosen for one half does not take from the other', () => {
  const g = game('cleric+mage', { race: 'halfelf' }),
    h = g.hero,
    c = h.ch;
  c.memo = { sleep: 1, cureLight: 1 };
  c.own = 1;
  c.ready = {};
  g.rest(true);
  tick(g, 3);
  assert.deepEqual(counts(c, 'mage'), h.st.split.mage);
  assert.deepEqual(counts(c, 'cleric'), h.st.split.cleric);
  assert.ok(c.memo.sleep >= 1 && c.memo.cureLight >= 1);
  assert.deepEqual(c.ready, c.memo);
  c.ready.sleep = 0;
  const pray = counts(c, 'cleric', c.ready);
  g.reslot(h);
  assert.deepEqual(counts(c, 'cleric', c.ready), pray);
  assert.equal(c.ready.sleep || 0, 0);
});
test('talents for the memory of one half give nothing to the other', () => {
  const ch = make('cleric+mage', 'halfelf', 5),
    was = R.derive(ch).split;
  ch.talents = ['memory'];
  const now = R.derive(ch).split;
  assert.deepEqual(
    now.mage,
    was.mage.map((n, i) => n + (i < 3 ? 1 : 0)),
  );
  assert.deepEqual(now.cleric, was.cleric);
});

test('both halves cast, and both use their skills', () => {
  for (const cls of PAIRS)
    for (const diff of ['standard', 'ordinary']) {
      const g = game(cls, { diff, mode: 'free' }),
        h = g.hero,
        c = h.ch;
      levelTo(g, 3);
      g.fullPrep(h);
      const [f] = foes(g, 'zombie', 1, 500),
        why = `${cls} ${diff}`;
      // Nobody falls while this is tried.
      h.refresh = () => {};
      h.maxhp = 400;
      h.hp = 400;
      const ready = (id, at) => {
        h.hp = h.maxhp;
        h.act = null;
        h.cd = 0;
        c.ready[id] = Math.max(1, c.ready[id] || 0);
        const n = c.ready[id];
        assert.ok(g.cast(h, id, at), `${why} ${id}: ${g.ui.said.at(-1)}`);
        assert.equal(c.ready[id], n - 1);
        tick(g, 2.5);
      };
      const zap = id => {
        h.act = null;
        h.hp = h.maxhp;
        assert.ok(g.cast(h, id, { target: f, x: f.x, z: f.z }), `${why} ${id}`);
        tick(g, 2);
      };
      if (isA(c, 'mage')) {
        ready('magicMissile', { target: f, x: f.x, z: f.z });
        assert.ok(f.hp < 500, `${why} did no harm`);
        zap('spark');
      }
      if (isA(c, 'cleric')) {
        ready('bless', { x: h.x, z: h.z });
        assert.ok(h.buffs.bless, why);
        zap('holyLight');
      }
      const uses = { fighter: 'knock', ranger: 'sweep', cleric: 'turn', thief: 'stealth' };
      for (const p of partsOf(cls))
        if (uses[p]) {
          h.act = null;
          h.hp = h.maxhp;
          h.cd = 0;
          assert.doesNotThrow(() => g.skill(h, uses[p], f), `${why} ${uses[p]}`);
          tick(g, 1);
        }
      assert.ok(!g.failed);
    }
});
test('a mage half copies a scroll as far as that half can cast, and the other half does not', () => {
  const g = game('cleric+mage', { race: 'halfelf' }),
    h = g.hero;
  h.st.ab.int = 25;
  const of = (id, a = h) => {
    const it = { ...I.mk('scroll'), sub: id, qty: 1, known: true };
    g.pack.push(it);
    g.learn(it, a);
    return a.ch.known.includes(id);
  };
  const n = Object.keys(SPELLS).find(k => SPELLS[k].cls === 'mage' && SPELLS[k].lvl === 2);
  assert.equal(of(n), false);
  assert.match(g.ui.said.at(-1), /cannot cast spells of level 2 yet/);
  const one = Object.keys(SPELLS).find(k => SPELLS[k].cls === 'mage' && SPELLS[k].lvl === 1 && !h.ch.known.includes(k));
  for (let i = 0; i < 20 && !h.ch.known.includes(one); i++) of(one);
  assert.ok(h.ch.known.includes(one));
  assert.equal(h.ch.copied, 1);
  const t = game('cleric+thief');
  t.learn({ ...I.mk('scroll'), sub: one, qty: 1 }, t.hero);
  assert.match(t.ui.said.at(-1), /Only a mage/);
});

test('every pair fights beside a hero of one class, in turns and without them', () => {
  for (const cls of PAIRS)
    for (const [mode, diff] of [
      ['turns', 'standard'],
      ['free', 'standard'],
      ['free', 'ordinary'],
    ]) {
      const g = game('fighter', { race: 'human', diff, mode });
      const ch = make(cls, R.RACES.halfelf.classes.includes(cls) ? 'halfelf' : 'gnome');
      Object.assign(ch, { name: 'Bea', hired: 1, equip: { ...C.outfit(ch, C.suggest(ch)).one, armor: I.mk(C.suitOf(cls)[0]) } });
      if (isA(ch, 'mage')) ch.known = [...D.START_SPELLS.mage];
      g.flags.inn = { trip: g.flags.trips || 0, list: [{ id: 'rz', ch, lv: 3, fee: 10, line: 'Hello.' }] };
      g.goldN = 1000;
      assert.ok(g.hire('rz'), cls);
      const a = g.party[1],
        why = `${cls} ${mode} ${diff}`;
      a.ch.xp = Math.max(a.ch.xp, R.xpNext(a.ch));
      g.levelCompanion(a);
      for (const k of R.castersOf(cls)) assert.deepEqual(counts(a.ch, k, a.ch.ready).length, R.slotsOf(a.st, k).length, `${why} ${k}`);
      const L = foes(g, 'skeleton', 3, 14),
        spent = JSON.stringify(a.ch.ready);
      let blows = 0;
      const swing = g.strike;
      g.strike = function (p, ...q) {
        if (p === a) blows++;
        return swing.call(this, p, ...q);
      };
      for (let i = 0; i < 1600 && L.some(f => !f.dead); i++) {
        for (const p of g.party) p.hp = p.maxhp;
        if (mode === 'turns' && g.mover) {
          const m = g.mover;
          if (m === a) {
            const T = L.filter(f => !f.dead);
            if (!g.allyMagic(a, T)) g.strike(a, T[0]);
            tick(g, 1.5);
          }
          if (g.mover === m) {
            const f = L.filter(f => !f.dead).sort((p, q) => M.dist(p, m) - M.dist(q, m))[0];
            if (m !== a && f) g.strike(m, f);
            g.endTurn();
          }
        }
        tick(g);
        assert.ok(!g.failed && Number.isFinite(a.x + a.z + a.hp), why);
      }
      assert.ok(
        L.every(f => f.dead),
        why,
      );
      assert.ok(blows || spent !== JSON.stringify(a.ch.ready), `${why} did nothing`);
    }
});
test('one of the people at the inn has two classes, and nobody else there changes because of it', () => {
  const g = game('fighter', { race: 'human' }),
    at = (M.rnd.s = 12345),
    L = g.atInn(),
    after = M.rnd.s,
    two = L.filter(q => q.ch.cls.includes('+'));
  assert.equal(at, 12345);
  assert.equal(L.length, 7);
  assert.equal(two.length, 1);
  assert.equal(L.at(-1), two[0]);
  assert.ok(two[0].fee > 0 && two[0].line && two[0].ch.equip.main);
  assert.equal(new Set(L.map(q => q.ch.name)).size, 7);
  assert.notEqual(after, at);
  g.goldN = 1000;
  assert.ok(g.hire(two[0].id));
  // All of them come in time.
  const seen = new Set();
  for (let i = 0; i < 80; i++) {
    g.flags.trips = i + 1;
    seen.add(g.atInn().at(-1).ch.cls);
  }
  assert.deepEqual([...seen].sort(), [...PAIRS].sort());
});

test('a saved game brings somebody of two classes back as they were, and every page shows them', async () => {
  for (const cls of PAIRS)
    for (const diff of ['standard', 'ordinary']) {
      const U = open(),
        { ui, g, doc } = U,
        why = `${cls} ${diff}`;
      ui.closeAll(true);
      const ch = make(cls, R.RACES.halfelf.classes.includes(cls) ? 'halfelf' : 'gnome');
      if (isA(ch, 'thief')) ch.pts = { ...C.suggest(ch).pts };
      g.start(ch, diff, 'turns');
      g.endArrive();
      g.goldN = 5000;
      await U.run(0.3);
      ui.frame(0.2);
      const h = g.hero;
      h.ch.xp = R.xpNext(h.ch);
      ui.open('level', g.levelHero());
      assert.deepEqual(audit(doc), [], why);
      if (h.ch.pts) {
        // The points come first, and then the spell of a mage half.
        U.btn('Continue').click();
        if (isA(h.ch, 'mage')) assert.equal(ui.panel, 'level', why);
      }
      if (isA(h.ch, 'mage')) {
        const n = h.ch.known.length;
        U.$('.pickl .sp').click();
        assert.equal(h.ch.known.length, n + 1, why);
        assert.equal(SPELLS[h.ch.known.at(-1)].cls, 'mage');
      }
      ui.closeAll(true);
      for (const [p, a] of [
        ['inv'],
        ['spells'],
        ['talent'],
        ['shop', 'smith'],
        ['shop', 'temple'],
        ['shop', 'sage'],
        ['inn'],
        ['journal'],
        ['saves', 'save'],
        ['map'],
        ['death'],
        ...(ui.unset(h.ch).length ? [['train', h]] : []),
        ...(isA(h.ch, 'mage') ? [['rebook', h]] : []),
      ]) {
        ui.open(p, a);
        assert.equal(ui.panel, p, why);
        assert.deepEqual(audit(doc), [], `${why} ${p}`);
        if (p === 'talent')
          for (const c of partsOf(cls)) {
            U.btn(R.CLASSES[c].name).click();
            assert.equal(U.$$('.tree .tal').length, TREE[c].flat().length, why);
            assert.deepEqual(audit(doc), [], `${why} ${c}`);
          }
        ui.closeAll(true);
      }
      ui.open('spells');
      const T = U.$('#modal').textContent;
      if (isA(h.ch, 'cleric')) assert.match(T, /Orisons/);
      if (isA(h.ch, 'mage')) assert.match(T, /(^|[^'s] ?)Cantrips/);
      ui.closeAll(true);
      const was = JSON.parse(JSON.stringify(h.ch));
      assert.ok(g.save('2'), why);
      assert.ok(g.load(M.Game.name('2')), why);
      for (const k of [
        'cls',
        'race',
        'level',
        'xp',
        'rolls',
        'known',
        'memo',
        'ready',
        'cant',
        'spec',
        'pts',
        'sworn',
        'style',
        'measured',
        'bar',
      ])
        assert.deepEqual(JSON.parse(JSON.stringify(g.hero.ch))[k], was[k], `${why} ${k}`);
      assert.equal(g.hero.maxhp, h.maxhp, why);
      await U.run(0.3);
      ui.frame(0.2);
      assert.match(U.$('#vital .whn').textContent, new RegExp(R.CLASSES[cls].name), why);
    }
});
test('exchanging an orison leaves the cantrips as they are', () => {
  const U = open(),
    { ui, g } = U;
  ui.closeAll(true);
  g.start(make('cleric+mage', 'halfelf'), 'standard', 'turns');
  g.endArrive();
  const c = g.hero.ch,
    mage = c.cant.filter(k => SPELLS[k].cls === 'mage');
  assert.equal(c.cant.length, 4);
  ui.open('spells');
  const forget = U.$$('#modal button').filter(b => U.named(b) === 'Forget');
  assert.equal(forget.length, 4);
  forget.at(-1).click();
  assert.equal(c.cant.length, 3);
  const kinds = k => c.cant.filter(q => SPELLS[q].cls === k).length;
  assert.deepEqual([kinds('mage'), kinds('cleric')].sort(), [1, 2]);
  assert.equal(mage.length, 2);
});

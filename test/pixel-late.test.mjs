// The masteries of the last level, the finds of the last two levels and the bronze of the forge: each of them does in a fight what its words say.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ABIL, GEAR, about, needOf } from '../pixel/rules.js';
import { blowsOf, dangerOf } from '../pixel/threat.js';
import * as Saga from '../pixel/saga.js';
import { ICON } from '../pixel/icons.js';
import { MASTERY, MASTERIES, MASTER_LEVEL } from '../pixel/mastery.js';
import { LATE_GEAR, LATE_FROM, CORES, CHIME } from '../pixel/late.js';
import { TREE, TALENTS, choicesOf } from '../pixel/talents.js';
import { CLASSES, SINGLE, TOP_LEVEL, XP, xpFor } from '../pixel/party.js';
import { WEAPONS, mayUse } from '../pixel/weapons.js';
import { PAIRS } from '../pixel/classes.js';
import { check, play } from './pixel-bot.mjs';
import { game, SEED } from './sim/games.mjs';

/** An empty floor with these people at the left edge and these enemies. Everybody hits, and no enemy makes a saving throw. */
function field(classes, foes, { die = 15, tal = {}, finds = {}, wep = {}, core } = {}) {
  const S = game(SEED, classes);
  S.party.forEach((m, i) => {
    m.level = 8;
    m.talents = tal[i] || [];
    m.finds = finds[i] || [];
    if (wep[i]) m.wep = wep[i];
    if (core && !i) m.core = core;
    if (m.spells) m.spells = ['missile', 'web', 'fireball'];
  });
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  S.party.forEach(m => {
    m.hp = Saga.maxOf(m);
  });
  const F = Saga.battle(S);
  F.units = F.units.filter(u => u.side === 'hero');
  F.props = {};
  F.surf = {};
  F.h = F.h.map(r => r.map(() => 0));
  F.goal = 'slay';
  F.side = 'hero';
  F.over = null;
  F.round = 1;
  F.meek = 0;
  F.heroes.forEach((h, i) => {
    h.x = 0;
    h.y = 2 + i * 2;
    h.hp = h.max;
    h.down = false;
    h.held = h.stuck = h.prone = 0;
    delete h.barred;
    delete h.rang;
    /* the enemies may have moved first */ F.fresh(h);
  });
  const L = foes.map(([k, x, y, hp = 90]) => {
    const f = F.foe(k, x, y);
    f.hp = f.max = hp;
    f.ac = 9;
    f.hit = 9;
    return f;
  });
  F.saves = () => new Set();
  F.d20 = () => die;
  F.take();
  return [F, ...F.heroes, ...L];
}
const strike = (F, u, t, ab = u.cls === 'thief' ? 'dagger' : u.arms.near || u.arms.far) => {
  u.acted = false;
  u.cd = {};
  return F.use(u, ab, t.x, t.y);
};

test('every class has two masteries, and a pair has none; each has words, a picture and at most one is learned, on the last level', () => {
  assert.deepEqual(Object.keys(MASTERY).sort(), [...SINGLE].sort());
  assert.equal(MASTER_LEVEL, TOP_LEVEL);
  assert.equal(new Set(Object.values(MASTERY).flat()).size, 12);
  for (const c of SINGLE) {
    const S = game(SEED, [c]),
      m = S.party[0],
      [a, b] = MASTERY[c];
    S.party[0].points = 8;
    m.level = 7;
    assert.equal(Saga.why(m, a), 'Opens at level 8');
    assert.equal(Saga.learn(S, m.id, a), false);
    m.level = 8;
    // The seven points of a tree and one more: nobody is ever told to spend a point that cannot be spent.
    for (const t of choicesOf(c)) if (!Saga.why(m, t)) Saga.learn(S, m.id, t);
    assert.equal(m.points, 0, c);
    assert.ok(m.talents.includes(a));
    m.points = 1;
    assert.equal(Saga.why(m, b), 'Only one of these two');
    assert.ok(!Saga.mayLearn(m));
    assert.equal(Saga.pointsOf(m), m.raise || 0);
    assert.ok(Saga.unlearn(S, m.id, a));
    assert.ok(Saga.learn(S, m.id, b));
    const T = Saga.load(JSON.stringify(S));
    assert.ok(T.party[0].talents.includes(b));
  }
  for (const t in MASTERIES) {
    assert.ok(ICON[t], t);
    assert.equal(TALENTS[t], MASTERIES[t]);
    if (MASTERIES[t].ab) assert.ok(ABIL[MASTERIES[t].ab]);
  }
  for (const p of PAIRS) assert.equal(choicesOf(p).length, TREE[p].flat().length);
});

test('a point that has to wait for a second one asks for nothing', () => {
  const S = game(SEED, ['fighter']),
    m = S.party[0];
  m.level = 6;
  m.points = 1;
  m.talents = TREE.fighter.slice(0, 2).flat();
  assert.ok(!Saga.canLearn(S));
  assert.equal(Saga.pointsOf(m), 0);
  m.points = 2;
  assert.ok(Saga.canLearn(S));
  assert.equal(Saga.pointsOf(m), 2);
});

test('the way to level 2 is one fight or two, the top comes late, and nobody in an older game loses a level', () => {
  assert.equal(XP[1], 100);
  for (let i = 1; i < XP.length; i++) assert.ok(XP[i] > XP[i - 1]);
  assert.ok(XP[7] - XP[6] > XP[6] - XP[5]);
  const S = game(SEED, ['fighter', 'thief']),
    [a, b] = S.party;
  Object.assign(a, { level: 8, xp: 3500 });
  Object.assign(b, { level: 7, xp: 2700 });
  const T = Saga.load(JSON.stringify(S));
  assert.deepEqual(
    T.party.map(m => m.level),
    [8, 7],
  );
  Saga.learnt(T, 10);
  assert.deepEqual(
    T.party.map(m => m.level),
    [8, 7],
  );
  Saga.learnt(T, xpFor('thief', 8) - 2710);
  assert.equal(T.party[1].level, 8);
  Saga.restock(S);
  assert.ok(
    S.recruits.every(m => m.level >= 5),
    'the people at the inn do not fall behind',
  );
});

test('Gatekeeper strikes the first enemy that walks within reach, every second round', () => {
  const [F, h, a, b] = field(
    ['fighter'],
    [
      ['sworn', 6, 2],
      ['sworn', 6, 3],
    ],
    { tal: { 0: ['sentry'] } },
  );
  F.endTurn();
  check(F);
  const E = [a, b].filter(f => f.hp < f.max);
  assert.equal(E.length, 1);
  assert.equal(h.barred, 1);
  for (const n of [1, 3]) {
    for (const f of [a, b]) Object.assign(f, { x: 6, y: f === a ? 2 : 3, hp: 90, max: 90 });
    h.hp = h.max = 900;
    F.endTurn();
    assert.equal(h.barred, n, 'not in the round after');
  }
  const [G, , c] = field(['fighter'], [['sworn', 6, 2]]);
  G.endTurn();
  assert.equal(c.hp, c.max, 'nobody else does');
  const [H, , d] = field(['fighter'], [['sworn', 6, 2, 1]], { tal: { 0: ['sentry'] } });
  H.endTurn();
  assert.ok(d.dead);
  assert.equal(H.over, 'won');
  check(H);
});

test('whoever may strike back can do it with every weapon, also a thief who leads with a bow', () => {
  let n = 0;
  for (const cls in CLASSES)
    for (const wep of Object.keys(WEAPONS).filter(w => mayUse(cls, w))) {
      const S = game(SEED, [cls]);
      S.party[0].wep = wep;
      S.party[0].level = TOP_LEVEL;
      S.party[0].talents = [...new Set([...TREE[cls].flat(), 'riposte', 'sentry'])];
      Saga.descend(S, 1);
      Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0);
      S.talk = null;
      const F = Saga.battle(S),
        [h] = F.heroes;
      F.units = [h];
      F.props = {};
      Object.assign(h, { x: 1, y: 2, held: 0, barred: undefined, struck: undefined, hp: 900, max: 900 });
      const f = F.foe('sworn', 2, 2);
      f.hp = f.max = 900;
      F.d20 = () => 1;
      F.take();
      F.strike(f, h, null);
      assert.ok(
        F.take().some(e => e.hear === 'riposte'),
        `${cls} ${wep}`,
      );
      f.x = 5;
      F.side = 'hero';
      F.endTurn();
      n++;
    }
  assert.ok(n > 100, `${n}`);
});

test('Second Breath gives a second turn every third round, without an action of its own', () => {
  const [F, h, a] = field(['fighter'], [['sworn', 1, 2]], { tal: { 0: ['surge'] } });
  assert.ok(h.bar.includes('surge'));
  assert.ok(F.use(h, 'surge', h.x, h.y));
  assert.ok(!h.acted);
  assert.ok(F.blocked(h, 'surge'));
  assert.ok(F.use(h, 'sword', 1, 2));
  assert.ok(!h.acted, 'the second turn');
  assert.equal(h.left, h.mv);
  assert.ok(F.use(h, 'sword', 1, 2));
  assert.ok(h.acted);
  assert.ok(a.hp < a.max);
  assert.equal(h.cd.surge, 3);
  a.hp = a.max = 900;
  h.hp = h.max = 900;
  for (const n of [1, 2, 3]) {
    assert.equal(!!F.blocked(h, 'surge'), true, n);
    F.endTurn();
    h.held = 0;
  }
  assert.equal(h.cd.surge, 0);
  // The enemy may have moved in between. After the action it brings the second turn at once.
  assert.ok(F.use(h, 'sword', a.x, a.y));
  assert.ok(h.acted);
  assert.ok(F.use(h, 'surge', h.x, h.y));
  assert.ok(!h.acted && !h.extra);
  assert.ok(F.use(h, 'sword', a.x, a.y));
  assert.ok(h.acted, 'and no third one');
});

test('Under My Shield takes four off every blow against a neighbour, and nothing off anybody else', () => {
  const [F, p, m, t] = field(['paladin', 'mage', 'thief'], [], { tal: { 0: ['shelter'] } });
  m.x = 1;
  m.y = 2;
  t.x = 6;
  F.hurt(m, 10, 'hit');
  F.hurt(t, 10, 'hit');
  F.hurt(p, 10, 'hit');
  assert.deepEqual(
    [m, t, p].map(u => u.max - u.hp),
    [6, 10, 10],
  );
  F.hurt(m, 5, 'fire');
  assert.equal(m.max - m.hp, 11, 'a fire is no blow');
});

test('Give Thanks heals whoever stands near when an enemy falls to the paladin', () => {
  const [F, p, m, t, a] = field(
    ['paladin', 'mage', 'thief'],
    [
      ['sworn', 1, 2, 1],
      ['sworn', 9, 9],
    ],
    { tal: { 0: ['triumph'] } },
  );
  m.hp = t.hp = 10;
  t.x = 9;
  t.y = 2;
  assert.ok(strike(F, p, a));
  assert.ok(a.dead);
  assert.equal(m.hp, 15);
  assert.equal(t.hp, 10, 'too far away');
});

test('Split Arrow goes on to the closest enemy, for just as much, and First Light gives two turns at the start', () => {
  const [F, r, a, b, c] = field(
      ['ranger'],
      [
        ['sworn', 4, 2],
        ['sworn', 5, 3],
        ['sworn', 9, 8],
      ],
      { tal: { 0: ['split'] } },
    ),
    bow = r.arms.far;
  assert.ok(bow);
  assert.ok(strike(F, r, a, bow));
  assert.ok(b.hp < b.max);
  assert.equal(c.hp, c.max);
  assert.equal(b.max - b.hp, a.max - a.hp);
  const S = game(SEED, ['ranger', 'mage']);
  S.party[0].level = 8;
  S.party[0].talents = ['dawn'];
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  assert.deepEqual(
    Saga.battle(S, false).heroes.map(h => h.extra || 0),
    [1, 0],
  );
});

test('Not Yet gets one companion up again in every fight, and only one', () => {
  const [F, c, m, t] = field(['cleric', 'mage', 'thief'], [['sworn', 8, 8]], { tal: { 0: ['notyet'] } });
  F.hurt(m, 999);
  assert.ok(!m.down);
  assert.equal(m.hp, Math.ceil(m.max / 3));
  F.hurt(t, 999);
  assert.ok(t.down);
  F.hurt(c, 999);
  assert.ok(c.down, 'not the cleric');
  check(F);
  const [G, d, e] = field(['cleric', 'mage'], [['sworn', 8, 8]], { tal: { 0: ['notyet'] } });
  G.hurt(d, 999);
  G.hurt(e, 999);
  assert.equal(G.over, 'lost');
});

test('Unbidden Prayer leaves something else to do after a prayer, and Loose Spark a cantrip after a spell, once a round', () => {
  const [F, c, a] = field(['cleric'], [['sworn', 1, 2]], { tal: { 0: ['swift'] } });
  c.uses.bless = c.uses.cure = 2;
  c.bar.push('bless', 'cure');
  assert.ok(F.use(c, 'bless', c.x, c.y));
  assert.ok(!c.acted);
  assert.equal(F.blocked(c, 'cure'), 'No second prayer');
  assert.ok(F.use(c, c.arms.near, 1, 2));
  assert.ok(c.acted);
  assert.ok(a.hp < a.max);
  F.fresh(c);
  assert.ok(F.use(c, 'bless', c.x, c.y));
  assert.ok(c.acted, 'once a round');
  const [G, m, b] = field(['mage'], [['sworn', 4, 2]], { tal: { 0: ['after'] } }),
    can = m.bar.find(k => ABIL[k].can);
  assert.ok(can);
  assert.ok(G.use(m, 'missile', 4, 2));
  assert.ok(!m.acted);
  assert.equal(G.blocked(m, 'missile'), 'Only a cantrip now');
  assert.ok(G.use(m, can, 4, 2), can);
  assert.ok(m.acted);
  assert.ok(b.hp < b.max);
});

test('Rekindling keeps two spells in every fight, and the Ring of Two Voices one', () => {
  const [F, m, a] = field(
      ['mage'],
      [
        ['sworn', 4, 2, 1],
        ['sworn', 9, 8, 1],
        ['sworn', 9, 9],
      ],
      { tal: { 0: ['rekindle'] } },
    ),
    n = m.uses.missile;
  assert.ok(F.use(m, 'missile', 4, 2));
  assert.ok(a.dead);
  assert.equal(m.uses.missile, n);
  for (const [x, left] of [
    [4, n],
    [5, n - 1],
  ]) {
    const f = F.foe('sworn', x, 3);
    f.hp = 1;
    m.acted = false;
    m.only = '';
    assert.ok(F.use(m, 'missile', x, 3));
    assert.ok(f.dead);
    assert.equal(m.uses.missile, left);
  }
  const [G, w, b] = field(['mage'], [['sworn', 4, 2]], { finds: { 0: ['voices'] } }),
    k = w.uses.missile;
  assert.ok(G.use(w, 'missile', 4, 2));
  assert.equal(w.uses.missile, k);
  w.acted = false;
  w.only = '';
  w.uses.web = 1;
  assert.ok(G.use(w, 'web', 4, 2));
  assert.equal(w.uses.web, 0, 'only the first');
  assert.ok(b.hp < b.max);
});

test('Nobody Was Here hides a thief again, and Cold Fingers takes the next two turns from whoever was struck', () => {
  const [F, t, a] = field(
    ['thief'],
    [
      ['sworn', 1, 2, 1],
      ['sworn', 9, 9],
    ],
    { tal: { 0: ['ghost'] } },
  );
  assert.ok(strike(F, t, a));
  assert.ok(a.dead);
  assert.ok(t.hidden);
  const [G, u, b] = field(['thief'], [['sworn', 1, 2]], { tal: { 0: ['numb'] } });
  u.hidden = 1;
  assert.ok(strike(G, u, b));
  assert.ok(b.held);
  const hp = u.hp;
  for (const n of [1, 0]) {
    G.endTurn();
    assert.equal(u.hp, hp);
    assert.equal(b.held, n);
  }
  const [H, v, c] = field(['thief'], [['prior', 1, 2]], { tal: { 0: ['numb'] } });
  v.hidden = 1;
  assert.ok(strike(H, v, c));
  assert.ok(!c.held && c.chill, 'a boss only slows down');
});

test('every find of the last levels has words, a picture, a place and somebody who can use it', () => {
  const L = Object.keys(LATE_GEAR);
  assert.ok(L.length >= 8 && L.length <= 10);
  for (const k of L) {
    const g = GEAR[k];
    assert.ok(g.late && g.price > 200);
    assert.ok(g.slot || ICON[g.pic], k);
    assert.doesNotMatch(g.d, /[{}]/);
  }
  for (const c in CORES) assert.ok(ICON['core_' + c]);
  for (let d = 1; d <= 6; d++) {
    const S = game(SEED + d, ['fighter', 'mage', 'cleric', 'thief']);
    S.depth = S.deepest = d;
    assert.equal(
      Saga.mayTurnUp(S).some(k => GEAR[k].late),
      d >= LATE_FROM,
    );
    S.depth = d - 1;
    S.deepest = d - 1;
    assert.equal(
      Saga.mayTurnUp(S, d).some(k => GEAR[k].late),
      d >= LATE_FROM,
      'the vault of a level knows which level it is on',
    );
  }
});

test('Boots of the Short Way step past everything to a free square in sight, without an action', () => {
  const [F, h, a, b] = field(
    ['fighter'],
    [
      ['sworn', 1, 2],
      ['sworn', 5, 2],
    ],
    { finds: { 0: ['shortway'] } },
  );
  assert.ok(h.bar.includes('step'));
  assert.ok(!F.forecast(h, 'step', 1, 2).ok, 'somebody stands there');
  assert.ok(!F.forecast(h, 'step', 9, 9).ok, 'too far');
  F.props['3,3'] = 'barrel';
  assert.ok(!F.forecast(h, 'step', 3, 3).ok);
  assert.ok(F.use(h, 'step', 4, 2));
  assert.deepEqual([h.x, h.y, h.acted], [4, 2, false]);
  check(F);
  assert.match(F.blocked(h, 'step'), /Ready in/);
  assert.ok(F.use(h, 'sword', 5, 2));
  assert.ok(b.hp < b.max);
  assert.equal(a.hp, a.max);
  assert.doesNotMatch(about(h, 'step'), /[{}]/);
});

test('the armour of the last levels burns whoever strikes it, hides whoever wears it, and crowns whoever is left', () => {
  const [F, h, a] = field(['fighter'], [['sworn', 1, 2]], { die: 19, finds: { 0: ['casting'] } });
  F.endTurn();
  assert.ok(h.hp < h.max && a.hp < a.max);
  check(F);
  const S = game(SEED, ['thief', 'fighter']);
  S.party[0].finds = ['soot'];
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  assert.deepEqual(
    Saga.battle(S, false).heroes.map(q => q.hidden || 0),
    [1, 0],
  );
  const [G, k, m] = field(['fighter', 'mage'], [['sworn', 8, 8]], { finds: { 0: ['warden'] } });
  G.hurt(m, 999);
  assert.ok(!k.extra, 'not in the round in which it happens');
  G.endTurn();
  assert.equal(k.extra, 1, 'also if the companion fell during the turn of the party');
});

test("The Bellfounder's Hands push once a round and never in the middle of a walk, and The Tenth Stroke rings through a crowd", () => {
  const [F, h, a] = field(['fighter'], [['sworn', 1, 2]], { finds: { 0: ['founder'] } });
  assert.ok(strike(F, h, a, 'sword'));
  assert.deepEqual([a.x, a.y], [3, 2]);
  a.x = 1;
  assert.ok(strike(F, h, a, 'sword'));
  assert.equal(a.x, 1, 'once a round');
  const [G, g, b] = field(['fighter'], [['sworn', 6, 2]], { finds: { 0: ['founder'] }, tal: { 0: ['sentry'] } });
  G.endTurn();
  assert.ok(b.hp < b.max && !b.dead);
  check(G);
  assert.ok(g.barred);
  const [H, t, c, d, e] = field(
    ['fighter'],
    [
      ['sworn', 1, 2],
      ['sworn', 2, 3],
      ['sworn', 5, 2],
    ],
    { finds: { 0: ['tenth'] } },
  );
  assert.ok(strike(H, t, c, 'sword'));
  assert.ok(d.hp < d.max);
  assert.equal(e.hp, e.max);
});

test('Longshadow keeps about half of its secrets, the beads protect, and the quiver has no end', () => {
  let hid = 0;
  const [F, t, a] = field(['thief'], [['iron', 1, 2, 9999]], { finds: { 0: ['longshadow'] } });
  for (let i = 0; i < 60; i++) {
    t.hidden = 1;
    a.dead = false;
    assert.ok(strike(F, t, a));
    hid += !!t.hidden;
    F.take();
  }
  assert.ok(hid > 12 && hid < 48, `${hid} of 60`);
  const [G, c, m] = field(['cleric', 'mage'], [['sworn', 9, 9]], { finds: { 0: ['beads'] } });
  m.hp = 5;
  m.x = 1;
  m.y = 2;
  c.uses.cure = 1;
  if (!c.bar.includes('cure')) c.bar.push('cure');
  assert.ok(G.use(c, 'cure', 1, 2));
  assert.equal(m.safe, 1);
  const [H, r, b] = field(['ranger'], [['sworn', 4, 2]], { finds: { 0: ['quiver'] } }),
    bow = r.arms.far,
    n = r.shots;
  assert.ok(H.use(r, bow, 4, 2));
  assert.equal(r.shots, n);
  assert.ok(b.hp < b.max);
  assert.ok(!Object.keys(r.cd).includes(bow));
  assert.equal(Saga.stockOf({ cls: 'ranger', wep: 'longbow', finds: ['quiver'] }), null);
});

test('each kind of bell bronze does its work with the first hit of a round, or with one in two', () => {
  const [F, h, a] = field(['fighter'], [['sworn', 1, 2]], { core: 'ember' });
  a.fireproof = 0;
  F.soak([[1, 2]], 'web');
  a.stuck = 0;
  assert.ok(strike(F, h, a, 'sword'));
  assert.ok(F.take().filter(e => e.e === 'dmg' && e.t === a.id).length >= 2);
  const [G, , b] = field(['fighter'], [['sworn', 1, 2]], { core: 'toll' });
  assert.ok(strike(G, G.heroes[0], b, 'sword'));
  assert.equal(b.dazed, 2);
  let down = 0;
  const [H, k, c] = field(['fighter'], [['iron', 1, 2, 9999]], { core: 'weight' });
  for (let i = 0; i < 90; i++) {
    c.prone = 0;
    assert.ok(strike(H, k, c, 'sword'));
    down += !!c.prone;
    H.take();
  }
  assert.ok(down > 27 && down < 64, `${down} of 90`);
});

test('whole fights with all of it come to an end, are saved in the middle, and go on', () => {
  const sets = [
    ['fighter', 'mage', 'cleric', 'thief'],
    ['paladin', 'ranger'],
  ];
  let won = 0;
  for (const n of [0, 1])
    for (const cls of sets)
      for (let s = 0; s < 3; s++) {
        const S = game(SEED * 50 + s, cls);
        S.party.forEach((m, i) => {
          Saga.learnt(S, 0);
          m.level = 8;
          m.points = 8;
          m.rolls = Array(8).fill(5);
          for (const t of TREE[m.cls].flat()) Saga.learn(S, m.id, t);
          Saga.learn(S, m.id, MASTERY[m.cls][n]);
          m.core = Object.keys(CORES)[(i + n) % 3];
          for (const k in LATE_GEAR) if (Saga.canWear(m, k)) m.finds.push(k);
          m.hp = Saga.maxOf(m);
        });
        S.deepest = 5;
        Saga.descend(S, 6);
        Saga.meetRoom(S, S.levels[6].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
        S.talk = null;
        S.stage = 'fight';
        let F = Saga.battle(S);
        play(F, 1);
        F = F.constructor.from(JSON.parse(JSON.stringify(F.toJSON())));
        play(F);
        assert.ok(F.over);
        won += F.over === 'won';
        check(F);
      }
  assert.ok(won >= 6, `${won} of 12`);
});

test('a second kind of bronze works beside the first, and a spell carries bronze as a blow does', () => {
  const [F, h, a] = field(['fighter'], [['sworn', 1, 2]], { core: 'ember' });
  a.fireproof = 0;
  h.core2 = 'toll';
  assert.ok(strike(F, h, a, 'sword'));
  assert.equal(a.dazed, 2);
  assert.ok(F.take().filter(e => e.e === 'dmg' && e.t === a.id).length >= 2);
  const [G, m, b, c] = field(
    ['mage'],
    [
      ['sworn', 4, 2],
      ['sworn', 9, 9],
    ],
    { core: 'toll' },
  );
  assert.ok(G.use(m, 'missile', 4, 2));
  assert.equal(b.dazed, 2);
  assert.ok(!c.dazed);
  b.dazed = 0;
  m.acted = false;
  m.only = '';
  assert.ok(G.use(m, 'missile', 4, 2));
  assert.ok(!b.dazed, 'once a round');
  const heal = n => {
    const S = game(SEED, ['cleric']);
    Object.assign(S.party[0], n > 0 && { core: 'ember' }, n > 1 && { core2: 'toll' });
    Saga.descend(S, 1);
    Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt').id, 0);
    return Saga.battle(S, false).heroes[0].pray;
  };
  assert.deepEqual([heal(1) - heal(0), heal(2) - heal(0)], [CHIME, 2 * CHIME]);
});
test('a prayer and a spell use up the turn of somebody alone, as they do in company', () => {
  for (const L of [['cleric'], ['cleric', 'fighter']]) {
    const [F, c] = field(L, [['sworn', 1, 2]]);
    c.uses.bless = 2;
    assert.ok(F.use(c, 'bless', c.x, c.y));
    assert.ok(c.acted);
  }
  const [G, m] = field(['mage'], [['sworn', 4, 2]]);
  assert.ok(G.use(m, 'missile', 4, 2));
  assert.ok(m.acted);
});
test('a thief with Nobody Was Here can walk on after an enemy has fallen', () => {
  const [F, t, a] = field(
    ['thief'],
    [
      ['sworn', 1, 2, 1],
      ['sworn', 9, 9],
    ],
    { tal: { 0: ['ghost'] } },
  );
  t.left = 0;
  assert.ok(strike(F, t, a));
  assert.equal(t.left, t.mv);
  assert.ok(F.move(t, 0, 4));
  assert.ok(t.hidden && t.acted);
});

test('a burning weapon burns in every hand that can use it, and adds nothing to a cantrip', () => {
  const kinds = F =>
    F.take()
      .filter(e => e.e === 'dmg')
      .map(e => e.kind);
  for (const [c, w] of [
    ['ranger', 'bow'],
    ['fighter', 'longbow'],
    ['thief', 'knives'],
    ['cleric', 'sling'],
  ]) {
    const [F, u, a] = field([c], [['sworn', 3, 2]], { finds: { 0: [`${w}+1-flame`] }, wep: { 0: w } });
    assert.ok(F.use(u, w, a.x, a.y));
    assert.ok(kinds(F).includes('fire'), `${c} with ${w}`);
  }
  const [G, m, b] = field(['fighter+mage'], [['sworn', 3, 2]], { finds: { 0: ['sword+1-flame'] }, wep: { 0: 'sword' } });
  assert.ok(
    G.use(
      m,
      m.bar.find(k => ABIL[k].can),
      b.x,
      b.y,
    ),
  );
  assert.deepEqual(kinds(G), ['hit']);
});

test('what the forecast says about a blow from hiding is what is rolled, and lighting something gives its owner away', () => {
  for (const [c, ab, tal, n] of [
    ['fighter', 'bash', [], 1],
    ['fighter', 'whirl', ['whirl'], 2],
    ['thief', 'volley', ['volley'], 2],
  ]) {
    const [F, u, a] = field(
      [c],
      [
        ['guard', 1, 2],
        ['guard', 1, 3],
      ],
      { tal: { 0: tal } },
    );
    u.hidden = 2;
    const at = ab === 'whirl' ? [u.x, u.y] : [a.x, a.y],
      said = F.forecast(u, ab, ...at).hits.map(h => needOf(h.p));
    assert.ok(F.use(u, ab, ...at));
    const rolled = F.take()
      .filter(e => e.roll)
      .map(e => e.roll.need);
    assert.equal(rolled.length, n);
    assert.deepEqual(rolled, said, ab);
  }
  const [G, m] = field(['mage'], [['sworn', 5, 2]]);
  m.hidden = 2;
  G.props['4,2'] = 'barrel';
  assert.ok(G.use(m, 'ember', 4, 2));
  assert.equal(m.hidden, 0);
});

test('the endless quiver also loads a crossbow after Ready, and a mark dies with whoever carried it', () => {
  const [F, u] = field(['fighter'], [['sworn', 8, 2]], { finds: { 0: ['quiver'] }, wep: { 0: 'crossbow' } });
  F.use(u, 'ready');
  F.endTurn();
  assert.ok(!u.cd.crossbow);
  const [G, r, f, a] = field(
    ['ranger', 'fighter'],
    [
      ['sworn', 3, 4, 1],
      ['sworn', 9, 8, 900],
    ],
    { tal: { 0: ['hunt'] } },
  );
  assert.ok(G.use(r, 'mark', 3, 4));
  G.use(r, 'defend');
  f.x = 1;
  G.use(f, 'ready');
  G.endTurn();
  assert.ok(a.dead);
  r.held = 0;
  r.acted = false;
  G.use(r, 'defend');
  assert.ok(r.acted, 'somebody else brought the enemy down, in an earlier round');
});

test('what works on spells and prayers does what it says, also together with something else', () => {
  const [F, m] = field(
      ['mage'],
      [
        ['sworn', 4, 2, 1],
        ['sworn', 9, 9],
      ],
      { finds: { 0: ['voices'] }, tal: { 0: ['rekindle'] } },
    ),
    n = m.uses.missile;
  assert.ok(F.use(m, 'missile', 4, 2));
  assert.equal(m.uses.missile, n, 'not used up, but no more than before');
  const [G, q] = field(['mage'], [['sworn', 5, 2]], { tal: { 0: ['twin'] } });
  assert.ok(G.use(q, 'defend'));
  assert.ok(G.use(q, 'missile', 5, 2), 'the first spell takes no action');
  assert.ok(q.acted, 'and does not give back the one that was used');
  assert.ok(!G.use(q, 'missile', 5, 2));
  const [H, p, w] = field(
    ['paladin', 'mage'],
    [
      ['ghoul', 5, 5, 1],
      ['guard', 9, 9],
    ],
    { tal: { 0: ['light', 'triumph'] } },
  );
  Object.assign(w, { hp: 5, x: 1, y: 2 });
  assert.ok(H.use(p, 'light', 5, 5));
  assert.equal(w.hp, 10);
  const [K, c, h] = field(['cleric', 'mage'], [['guard', 9, 9]], { tal: { 0: ['miracle'] }, finds: { 0: ['beads'] } });
  c.hp = h.hp = 5;
  assert.ok(K.use(c, 'miracle'));
  assert.ok(c.safe && h.safe);
});

test('a second turn that is waiting is not spent on the cantrip of Loose Spark, and a split arrow does its whole damage', () => {
  const [F, m] = field(['mage'], [['guard', 9, 9]], { tal: { 0: ['after'] } });
  m.extra = 1;
  assert.ok(F.use(m, 'web', 5, 5));
  assert.equal(F.blocked(m, 'missile'), '');
  const [G, r] = field(
    ['ranger'],
    [
      ['sworn', 4, 2, 1],
      ['sworn', 5, 3],
    ],
    { tal: { 0: ['split'] } },
  );
  assert.ok(G.use(r, 'bow', 4, 2));
  const [a, b] = G.take()
    .filter(e => e.e === 'dmg')
    .map(e => e.n);
  assert.ok(a > 1 && a === b);
});

test('the squares in danger count the haste of an enemy', () => {
  const [F, , a] = field(['fighter'], [['copy', 8, 8]]);
  a.mv = 4;
  const n = dangerOf(F, a).walk.length;
  a.hasted = 2;
  assert.ok(dangerOf(F, a).walk.length > n);
  assert.match(blowsOf(a), /twice/);
});

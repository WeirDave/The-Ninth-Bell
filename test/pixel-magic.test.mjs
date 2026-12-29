// The spells, cantrips and prayers that can be chosen after a rest, and the saving throws. How they look on the screen is in pixel-town and pixel-turns.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cureOf,
  Fight,
  ABIL,
  SAVES,
  SPELLBOOK,
  CANTRIPS,
  PRAYERBOOK,
  FIRST_BOOK,
  GEAR,
  KIT,
  basicOf,
  about,
  explain,
  opensAt,
  openTo,
  usesOf,
} from '../pixel/rules.js';
import { MAGIC, MAGIC_TEXT, PAGES } from '../pixel/magic.js';
import * as Saga from '../pixel/saga.js';
import { ICON } from '../pixel/icons.js';
import { SHOT } from '../pixel/art.js';
import { slots, praying, TOP_LEVEL, CLASSES } from '../pixel/party.js';
import { TALENTS, TREE } from '../pixel/talents.js';
import { PAIRS, isPair } from '../pixel/classes.js';
import { WEAPONS, mayUse } from '../pixel/weapons.js';
import { play, check } from './pixel-bot.mjs';
import { game, SEED } from './sim/games.mjs';
// draw.js asks for its canvas as it is loaded. Only the places of the buttons are wanted from it here.
const sheet = () => ({
  width: 0,
  height: 0,
  style: {},
  getContext: () =>
    new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ data: [], addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) }),
  addEventListener() {},
});
globalThis.document = { getElementById: sheet, createElement: sheet, addEventListener() {} };
globalThis.matchMedia = () => ({ matches: false });
const { barAt } = await import('../pixel/draw.js');

/** An empty floor with a mage, a cleric and a fighter at the left edge, and these enemies. `saves` tells whether the enemies make their saving throws. */
function field(foes, { saves = false, die = 15, real = false } = {}) {
  const S = game(SEED, ['mage', 'cleric', 'fighter']);
  for (const m of S.party) m.level = 8;
  S.party[0].spells = [];
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0);
  const F = Saga.battle(S);
  F.units = F.units.filter(u => u.side === 'hero');
  F.props = {};
  F.surf = {};
  F.h = F.h.map(r => r.map(() => 0));
  F.goal = 'slay';
  F.side = 'hero';
  F.heroes.forEach((h, i) => {
    h.x = 0;
    h.y = 2 + i * 2;
    h.hp = h.max;
    F.fresh(h);
  });
  const L = foes.map(([k, x, y]) => F.foe(k, x, y));
  if (!real) F.saves = L => new Set(saves ? L.map(q => q.id) : []);
  F.d20 = () => die;
  F.take();
  return [F, ...F.heroes, ...L];
}
/** Uses something as if it had been chosen. */
const cast = (F, u, k, x = u.x, y = u.y) => {
  u.uses[k] = 1;
  if (!u.bar.includes(k)) u.bar.push(k);
  u.acted = false;
  return F.use(u, k, x, y);
};
const round = F => {
  F.endTurn();
  check(F);
};

test('every one of them has words, a picture, a page and a level that can be reached', () => {
  const all = Object.values(PAGES).flatMap(p => p.L);
  assert.equal(new Set(all).size, all.length);
  assert.deepEqual([...all].sort(), [...SPELLBOOK, ...CANTRIPS, ...PRAYERBOOK].sort());
  for (const p of Object.values(PAGES)) assert.ok(p.L.length <= 8);
  for (const k of all) {
    assert.ok(ICON[k], k);
    assert.ok(explain({ name: 'Rowan', tal: [] }, k).length > 60, k);
    assert.ok(opensAt(k) <= TOP_LEVEL);
    if (ABIL[k].shot) assert.ok(SHOT[ABIL[k].shot], k);
    assert.doesNotMatch(about({ name: 'Rowan', cls: 'mage', tal: [] }, k), /[{}]|undefined|NaN/);
  }
  for (const k in MAGIC) assert.ok(MAGIC_TEXT[k], k);
  assert.deepEqual(
    openTo(SPELLBOOK, 1).filter(k => !MAGIC[k]),
    FIRST_BOOK,
    'what could be chosen at the first level still can',
  );
  assert.ok(!openTo(SPELLBOOK, 1).includes('cone'));
  assert.equal(FIRST_BOOK.length, 8);
  assert.deepEqual(openTo(SPELLBOOK, TOP_LEVEL), SPELLBOOK);
  assert.deepEqual(openTo(PRAYERBOOK, TOP_LEVEL), PRAYERBOOK);
});

test('everybody who can resist one of them rolls a die that is shown, of the right kind, as often as the forecast says', () => {
  const kinds = {
    hands: 'spell',
    cone: 'spell',
    orb: 'spell',
    charm: 'spell',
    slow: 'spell',
    command: 'spell',
    flames: 'spell',
    hold: 'death',
  };
  assert.deepEqual(
    Object.keys(MAGIC)
      .filter(k => MAGIC[k].save && !MAGIC[k].sure)
      .sort(),
    Object.keys(kinds).sort(),
  );
  for (const k in kinds)
    for (const die of [20, 1]) {
      const [F, m, c, , a] = field([['sworn', 2, 2]], { real: 1 }),
        u = MAGIC[k].pr ? c : m;
      a.hp = a.max = 99;
      c.y = k === 'hold' || k === 'command' ? 4 : 5;
      m.pow = c.pow = 1;
      const h = F.forecast(u, ((u.uses[k] = 1), k), 2, 2).hits.find(q => q.id === a.id);
      const first = k === 'orb' ? [19] : [];
      F.d20 = () => first.shift() ?? die;
      assert.ok(cast(F, u, k, 2, 2));
      const e = F.take().filter(q => q.e === 'saves');
      assert.equal(e.length, 1, k);
      assert.equal(e[0].kind, kinds[k]);
      assert.ok(SAVES[e[0].kind]);
      const r = e[0].L.find(q => q.t === a.id);
      assert.equal(r.ok, die === 20);
      if (k !== 'orb') assert.equal(h.p, (r.need - 1) * 5, `${k}: the forecast says what the die needs`);
    }
  for (const k of ['ice', 'acid']) {
    const [F, m] = field([['sworn', 5, 2]], { real: 1 });
    assert.ok(cast(F, m, k, 5, 2));
    assert.ok(!F.take().some(q => q.e === 'saves'), `${k} cannot be resisted`);
  }
});

test('Burning Hands and Cone of Cold strike a fan, spare whoever stands beside it, and the cold slows', () => {
  for (const [k, reach] of [
    ['hands', 2],
    ['cone', 5],
  ]) {
    const [F, m, c, f, near, far, off] = field([
      ['iron', 2, 2],
      ['iron', 6, 2],
      ['iron', 2, 9],
    ]);
    f.x = 1;
    f.y = 2;
    c.x = 0;
    c.y = 6;
    near.fireproof = far.fireproof = off.fireproof = 0;
    const D = F.forecast(m, k, 2, 2);
    assert.ok(
      D.hits.some(h => h.ally && h.id === f.id),
      'a friend is seen to be in it',
    );
    assert.ok(cast(F, m, k, 2, 2));
    assert.ok(near.hp < near.max);
    assert.equal(far.hp, far.max, 'too far');
    assert.equal(off.hp, off.max);
    assert.ok(f.hp < f.max);
    assert.equal(c.hp, c.max);
    assert.ok(D.tiles.every(([x]) => x > 0 && x <= reach));
    if (k === 'cone') assert.ok(near.chill);
    const [G, w, , g, e] = field([['iron', 2, 2]]);
    g.x = 1;
    g.y = 2;
    w.tal = ['sculpt'];
    e.fireproof = 0;
    assert.ok(cast(G, w, k, 2, 2));
    assert.equal(g.hp, g.max, 'Sculpt Spell spares friends');
    assert.ok(e.hp < e.max);
  }
  const [F, m] = field([['skel', 9, 9]]);
  assert.ok(!F.forecast(m, 'hands', m.x, m.y).ok, 'it needs a direction');
});

test('Shield turns shots aside for the whole fight, and Holy Circle every attack', () => {
  const [F, m, c, f, a, s] = field([
    ['archer', 8, 2],
    ['skel', 4, 9],
  ]);
  const p = (e, t) => F.odds(e, t, null).p;
  s.x = 1;
  s.y = 2;
  const was = p(a, m),
    blow = p(s, m);
  assert.ok(cast(F, m, 'shield'));
  assert.equal(p(a, m), Math.max(5, was - 40));
  assert.equal(p(s, m), Math.max(5, blow - 10));
  s.x = 1;
  s.y = 6;
  const old = p(s, f);
  assert.ok(cast(F, c, 'protect', f.x, f.y));
  assert.equal(p(s, f), Math.max(5, old - 20));
  assert.ok(!F.forecast(c, 'protect', f.x, f.y).ok, 'only once');
  F.newRound();
  assert.ok(m.disc && f.safe);
});

test('Shining Orb harms and blinds, and a saving throw leaves only the harm', () => {
  for (const saves of [false, true]) {
    const [F, m, , , a] = field([['iron', 5, 2]], { saves });
    const was = F.odds(a, m, null, { from: { x: 1, y: 2 } }).p;
    assert.ok(cast(F, m, 'orb', 5, 2));
    assert.ok(a.hp < a.max);
    assert.equal(a.blind || 0, saves ? 0 : 2);
    if (!saves) {
      assert.ok(F.odds(a, m, null, { from: { x: 1, y: 2 } }).p < was);
      F.newRound();
      F.newRound();
      assert.equal(a.blind, 0);
    }
  }
});

test('a charmed enemy fights the others for three rounds, and the undead and leaders do not listen', () => {
  const [F, m, c, f, a, b, d] = field([
    ['sworn', 6, 5],
    ['iron', 7, 5],
    ['skel', 5, 7],
  ]);
  assert.match(F.forecast(m, 'charm', d.x, d.y).why, /undead/);
  a.boss = 1;
  assert.ok(!F.forecast(m, 'charm', a.x, a.y).ok);
  a.boss = 0;
  assert.ok(cast(F, m, 'charm', a.x, a.y));
  assert.equal(a.charmed, 3);
  const heroes = [m, c, f].map(h => h.hp);
  F.foeTurn(a);
  assert.ok(b.hp < b.max || d.hp < d.max, 'it strikes its own');
  assert.deepEqual(
    [m, c, f].map(h => h.hp),
    heroes,
  );
  F.newRound();
  F.newRound();
  F.newRound();
  assert.equal(a.charmed, 0);
  const [G, w, , , e] = field([['sworn', 6, 5]], { saves: true });
  assert.ok(cast(G, w, 'charm', 6, 5));
  assert.ok(!e.charmed, 'or it resists');
  assert.equal(w.uses.charm, 0);
  const [H, q, , , z] = field([['sworn', 6, 5]]);
  assert.ok(cast(H, q, 'charm', 6, 5));
  H.foeTurn(z);
  assert.equal(H.over, null, 'the last enemy stands about when it is charmed');
});

test('Acid Arrow burns on for three turns, and wounds do not close meanwhile', () => {
  const [F, m, , , a] = field([['iron', 8, 9]]);
  a.mend = 50;
  a.hp = a.max = 200;
  m.x = 1;
  m.y = 9;
  assert.equal(F.forecast(m, 'acid', 8, 9).hits[0].p, 100);
  assert.ok(cast(F, m, 'acid', 8, 9));
  const L = [a.hp];
  a.mv = 0;
  for (let i = 0; i < 4; i++) {
    F.foeTurn(a);
    L.push(a.hp);
  }
  assert.ok(L[0] < 200);
  assert.ok(L[1] < L[0] && L[2] < L[1], `${L}`);
  assert.ok(L[4] > L[3], 'and heals again afterwards');
});

test('nobody aims at somebody invisible, until they act, and the attack from it hits more often', () => {
  const [F, m, , f, a] = field([['skel', 1, 7]]);
  f.x = 0;
  f.y = 7;
  m.x = 0;
  m.y = 5;
  a.mv = 0;
  assert.ok(cast(F, m, 'unseen', f.x, f.y));
  assert.equal(f.hidden, 2);
  assert.ok(F.tags(f).includes('Invisible'));
  F.foeTurn(a);
  assert.equal(f.hp, f.max);
  assert.equal(f.hidden, 2, 'also from close by');
  F.side = 'hero';
  const O = F.odds(f, a, basicOf(f));
  assert.ok(O.notes.some(n => n[1] > 0));
  f.acted = false;
  assert.ok(F.use(f, basicOf(f), a.x, a.y));
  assert.ok(!f.hidden);
});

test('Slow halves the steps, spoils the aim, and leaves one blow, and spares friends', () => {
  const [F, m, , f, a] = field([['iron', 5, 5]]);
  f.x = 5;
  f.y = 6;
  a.swings = 3;
  const was = F.odds(a, f, null).p;
  const D = F.forecast(m, 'slow', 5, 5);
  assert.ok(D.hits.every(h => h.id === a.id));
  assert.ok(cast(F, m, 'slow', 5, 5));
  assert.equal(a.slowed, 3);
  assert.equal(F.odds(a, f, null).p, Math.max(5, was - 20));
  let blows = 0;
  const strike = F.strike;
  F.strike = (...q) => {
    blows++;
    return strike.apply(F, q);
  };
  F.foeTurn(a);
  assert.equal(blows, 1);
  assert.equal(F.odds(a, f, null).p, Math.max(5, was - 20));
});

test('Ice Storm cannot be resisted and puts out fire', () => {
  const [F, m, , , a] = field([['cinder', 6, 5]], { saves: true });
  F.surf['6,6'] = { k: 'fire', t: 5 };
  assert.equal(F.forecast(m, 'ice', 6, 5).hits[0].p, 100);
  F.roll = (n, s, b = 0) => n * s + b;
  a.hp = a.max = 99;
  assert.ok(cast(F, m, 'ice', 6, 5));
  assert.equal(a.max - a.hp, 24, 'not halved, also for what fire cannot hurt');
  assert.ok(!F.surf['6,6']);
});

test('Stoneskin takes four points off everything, but never all of it', () => {
  const [F, m, , f] = field([['skel', 9, 9]]);
  assert.ok(cast(F, m, 'stone', f.x, f.y));
  f.hp = f.max = 60;
  F.hurt(f, 10, 'hit');
  assert.equal(f.hp, 54);
  F.hurt(f, 3, 'hit');
  assert.equal(f.hp, 53);
});

test('Command costs the enemy its next turn only', () => {
  const [F, , c, , a] = field([['skel', 2, 4]]);
  a.x = 1;
  const was = c.hp;
  assert.ok(cast(F, c, 'command', a.x, a.y));
  assert.ok(F.tags(a).includes('Kneeling'));
  F.foeTurn(a);
  assert.equal(c.hp, was);
  assert.ok(!a.kneel && !a.prone);
  F.foeTurn(a);
  assert.ok(F.take().some(e => e.u === a.id));
});

test('Hold Person holds people and not beasts, and every attack on them hits', () => {
  const [F, , c, f, a, b] = field([
    ['guard', 5, 4],
    ['hound', 5, 5],
  ]);
  const D = F.forecast(c, 'hold', 5, 4);
  assert.deepEqual(
    D.hits.map(h => h.id),
    [a.id],
  );
  assert.ok(!F.forecast(c, 'hold', 5, 6).ok);
  assert.ok(cast(F, c, 'hold', 5, 4));
  assert.equal(a.held, 2);
  assert.ok(!b.held);
  assert.equal(F.odds(f, a, basicOf(f), { from: { x: 4, y: 4 } }).p, 100);
  F.hurt(a, 1, 'hit');
  assert.equal(a.held, 2, 'a blow does not free them');
  F.foeTurn(a);
  F.foeTurn(a);
  assert.equal(a.held, 0);
});

test('a Ringing Hammer strikes by itself for four rounds, whatever the cleric does', () => {
  const [F, , c, , a] = field([['iron', 6, 4]]);
  a.hp = a.max = 500;
  a.mv = 0;
  assert.ok(cast(F, c, 'spirit'));
  let n = 0;
  for (let i = 0; i < 6; i++) {
    const was = a.hp;
    F.side = 'hero';
    F.hammers();
    if (a.hp < was) n++;
  }
  assert.equal(n, 4);
  assert.ok(!c.hammer);
  const [G, , d] = field([['iron', 6, 4]]);
  assert.ok(cast(G, d, 'spirit'));
  d.hidden = 1;
  G.hammers();
  assert.equal(d.hidden, 1, 'and does not give them away');
  round(G);
});

test('Aid gives hit points above the full number, which are gone after the fight', () => {
  const S = game(SEED, ['cleric', 'fighter']),
    [c, f] = S.party;
  c.level = 3;
  c.prayers = ['aid', 'aid', 'cure'];
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length && q.kind !== 'boss').id, 0);
  S.talk = null;
  const F = Saga.battle(S),
    u = F.heroes[0],
    t = F.heroes[1],
    max = t.max,
    hp = t.hp;
  F.side = 'hero';
  F.fresh(u);
  u.x = t.x;
  u.y = t.y;
  t.x += u.x ? -1 : 1;
  for (const k in F.props) if (k === `${t.x},${t.y}`) delete F.props[k];
  assert.equal(u.uses.aid, 2);
  assert.ok(F.use(u, 'aid', t.x, t.y));
  assert.equal(t.max, max + 12);
  assert.equal(t.hp, hp + 12);
  F.hurt(t, 0);
  for (const e of [...F.foes]) F.hurt(e, 999);
  F.over = 'won';
  Saga.won(S, F);
  assert.ok(f.hp <= Saga.maxOf(f), `${f.hp} of ${Saga.maxOf(f)}`);
  assert.equal(c.spent.aid, 1);
});

test('Mend Deep Wounds heals more than Cure Wounds, and gets the fallen up', () => {
  const [F, , c, f] = field([['skel', 9, 9]]);
  F.hurt(f, 999, 'hit');
  assert.ok(f.down);
  assert.ok(cast(F, c, 'serious', f.x, f.y));
  assert.ok(!f.down && f.hp >= 11);
});

test('whatever improves Cure Wounds improves Mend Deep Wounds as much', () => {
  const L = [
      [0, 0, []],
      [3, 0, []],
      [0, 2, []],
      [0, 0, ['balm']],
      [3, 2, ['balm']],
    ].map(q => ['cure', 'serious'].map(k => cureOf(k, ...q)[2])),
    [a, b] = L[0];
  assert.deepEqual([a, b], [5, 8]);
  for (const [x, y] of L) assert.equal(x - a, y - b);
  assert.equal(L.at(-1)[1], 17);
  const least = (tal, plus) => {
    const [F, m, c, f] = field([['skel', 9, 9]]);
    c.tal = tal;
    c.plus = plus;
    c.pray = 0;
    f.max = m.max = 99;
    f.hp = m.hp = 1;
    m.x = f.x;
    m.y = f.y + 1;
    assert.ok(cast(F, c, 'serious', f.x, f.y));
    return [f.hp - 1, m.hp - 1];
  };
  assert.ok(least(['balm'], 4)[0] >= 19);
  assert.equal(least([], 0)[1], 0);
  const [n, side] = least(['circle'], 0);
  assert.equal(side, n >> 1, 'Shared Mercy');
});

test('Prayer helps the party and hinders every enemy for three rounds', () => {
  const [F, , c, f, a] = field([['iron', 1, 6]]);
  const hit = F.odds(f, a, basicOf(f)).p,
    hurt = F.odds(a, f, null).p,
    own = F.save(f, null, 'death'),
    breath = F.save(a, null, 'breath'),
    sv = F.save(a, c);
  assert.ok(cast(F, c, 'prayer'));
  assert.equal(F.odds(f, a, basicOf(f)).p, Math.min(95, hit + 10));
  assert.equal(F.odds(a, f, null).p, Math.max(5, hurt - 10));
  assert.equal(F.save(a, c), sv - 10);
  assert.equal(F.save(a, null, 'breath'), breath - 10);
  assert.equal(F.save(f, null, 'death'), own);
  for (let i = 0; i < 3; i++) F.newRound();
  assert.equal(F.save(a, c), sv);
});

test('Flame Strike burns friends too, and still hurts what fire cannot', () => {
  const [F, , c, f, a] = field([['cinder', 6, 5]]);
  f.x = 6;
  f.y = 6;
  assert.ok(a.fireproof);
  a.hp = a.max = 99;
  assert.ok(cast(F, c, 'flames', 6, 5));
  assert.ok(a.hp < 99);
  assert.ok(f.hp < f.max || f.down);
});

test('every cantrip never runs out, has something of its own, and goes by Intelligence in the hands of two classes', () => {
  const hit = {};
  for (const k of CANTRIPS) {
    const [F, m, , , a] = field([['iron', 4, 2]]);
    a.hp = a.max = 99;
    m.bar[0] = k;
    m.arc = { hit: 4, plus: 3 };
    hit[k] = F.forecast(m, k, 4, 2).hits[0].p;
    for (let i = 0; i < 3; i++) {
      m.acted = false;
      assert.ok(F.use(m, k, 4, 2));
    }
    assert.equal(m.uses[k], undefined);
    assert.ok(a.hp < 99);
    assert.equal(a.chill || 0, k === 'rime' ? 1 : 0);
    assert.equal(a.dazed || 0, k === 'dazzle' ? 1 : 0);
    m.arc = { hit: 0, plus: 0 };
    m.acted = false;
    assert.ok(F.forecast(m, k, 4, 2).hits[0].p < hit[k]);
  }
  assert.ok(hit.spark > hit.ember && hit.ember === hit.rime);
});

test('a cleric prays for what was chosen, twice as often for one chosen twice, and always has Turn Undead', () => {
  const S = game(SEED, ['cleric']),
    [c] = S.party;
  assert.deepEqual(
    Object.fromEntries(Saga.castsLeft(c).map(q => [q.k, q.n])),
    { cure: 2, bless: 1, turn: 1 },
    'as it was before there was a choice',
  );
  c.prayers = ['protect', 'protect', 'command'];
  const L = Object.fromEntries(Saga.castsLeft(c).map(q => [q.k, q.n]));
  assert.deepEqual(L, { protect: 2, command: 2, turn: 1 });
  c.finds = ['lantern'];
  assert.deepEqual(Object.fromEntries(Saga.castsLeft(c).map(q => [q.k, q.n])), { protect: 3, command: 3, turn: 2 }, GEAR.lantern.d);
  c.finds = [];
  c.prayers = [];
  assert.deepEqual(
    Saga.castsLeft(c).map(q => q.k),
    ['turn'],
  );
  assert.equal(usesOf('cure', ['cure'], [], ['balm']), 2);
  assert.equal(praying({ cls: 'paladin', talents: [] }), 0);
});

test('a saved game from before there was a choice keeps what everybody had, and a wrong one is put right', () => {
  const S = game(SEED, ['mage', 'cleric', 'cleric+mage', 'fighter']);
  for (const m of S.party) {
    delete m.cantrip;
    delete m.prayers;
  }
  const T = Saga.load(JSON.stringify(S)),
    [m, c, b, f] = T.party;
  assert.equal(m.cantrip, 'ember');
  assert.deepEqual(c.prayers, ['cure', 'cure', 'bless']);
  assert.equal(b.cantrip, 'ember');
  assert.equal(b.prayers.length, 3);
  assert.equal(f.cantrip, undefined);
  assert.equal(f.prayers, undefined);
  m.cantrip = 'nothing';
  c.prayers = ['bless', 'nothing'];
  const U = Saga.load(JSON.stringify(T));
  assert.equal(U.party[0].cantrip, 'ember');
  assert.deepEqual(U.party[1].prayers, ['bless']);
  Saga.descend(U, 1);
  Saga.meetRoom(U, U.levels[1].rooms.find(q => q.pack.length).id, 0);
  U.party[0].cantrip = 'rime';
  const F = Saga.battle(U);
  assert.equal(basicOf(F.heroes[0]), 'rime');
  assert.ok(!F.heroes[0].bar.includes('ember'));
  // A fight that was saved in the middle by an older version knows nothing of all this.
  const o = JSON.parse(JSON.stringify(F.toJSON()));
  for (const u of o.units)
    if (u.bar) {
      delete u.prayers;
      delete u.cantrip;
    }
  const G = Fight.from(o);
  play(G);
  assert.ok(G.round > 1 || G.over);
});

test('the longest row of actions there can be has a place and a key for each', () => {
  let most = 0;
  for (const cls in CLASSES) {
    const S = game(SEED, [cls]),
      m = S.party[0];
    m.level = 8;
    Saga.descend(S, 1);
    Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0);
    for (const last of isPair(cls) ? [0, 1, 2, 3] : [0, 1])
      for (const wep of Object.keys(WEAPONS).filter(w => mayUse(cls, w))) {
        m.wep = wep;
        m.talents = TREE[cls].flatMap((r, i) => (i < 2 ? r : r.filter((_, j) => j % 2 === (j < 2 ? last & 1 : last >> 1))));
        if (m.prayers) m.prayers = ['protect', 'hold', 'flames'];
        m.spells = ['orb', 'slow', 'unseen', 'cone', 'web'].slice(0, slots(m));
        const u = Saga.battle(S).heroes[0],
          n = u.bar.length;
        most = Math.max(most, n);
        assert.equal(new Set(u.bar).size, n, `${u.bar}`);
        const B = barAt(n, u.top);
        assert.equal(new Set(B.map(b => b.key)).size, n);
        assert.ok(
          B.every(b => b.key && !'wcmtfg '.includes(b.key) && b.x + b.w <= 416 && b.x >= 212),
          `${cls} ${wep} ${n} ${u.top}`,
        );
      }
  }
  assert.equal(most, 15, 'this is what the longest comes to');
  assert.ok(PAIRS.length);
});

test('the choice after a rest: a spell of a later level cannot be taken, a second click adds one, "-" puts it back, and the arrows turn the pages', async () => {
  const { ui } = await import('../pixel/draw.js'),
    { drawSaga, sagaKey } = await import('../pixel/campaign.js'),
    S = game(SEED, ['cleric+mage']),
    [m] = S.party;
  m.spells = [];
  m.prayers = [];
  Saga.descend(S, 1);
  S.stage = 'spells';
  const G = {
      S,
      act: f => f(S) !== false,
      go: s => {
        S.stage = s;
      },
      menu() {},
      party() {},
      character() {},
      talk() {},
      halls() {
        S.stage = 'walk';
      },
    },
    draw = () => {
      ui.now += 3000;
      ui.hot = [];
      ui.tip = null;
      drawSaga(G, 0);
    },
    tip = f => ui.hot.find(b => b.tipKey && f(b.tipKey)),
    take = (k, v) => {
      const b = tip(t => t[k] === v);
      assert.ok(b, `${k} ${v}`);
      b.fn?.();
      draw();
    };
  draw();
  take('leaf', 'harm');
  take('spell', 'cone');
  assert.deepEqual(m.spells, [], 'Cone of Cold is for level 7');
  take('spell', 'orb');
  take('spell', 'orb');
  assert.deepEqual(m.spells, ['orb', 'orb'].slice(0, slots(m)));
  take('less', 'orb');
  assert.equal(m.spells.length, slots(m) - 1);
  take('leaf', 'cantrip');
  take('cantrip', 'rime');
  assert.equal(m.cantrip, 'rime');
  take('leaf', 'heal');
  take('spell', 'protect');
  assert.deepEqual(m.prayers, ['protect']);
  const L = new Set();
  for (let i = 0; i < 6; i++) {
    L.add(
      ui.hot
        .filter(b => b.tipKey?.spell || b.tipKey?.cantrip)
        .map(b => b.tipKey.spell || b.tipKey.cantrip)
        .join(),
    );
    assert.ok(sagaKey(G, { key: 'ArrowRight', code: 'ArrowRight' }, true));
    draw();
  }
  assert.ok(L.size >= 6, `${L.size} pages`);
  assert.ok(sagaKey(G, { key: 'f' }, true));
  draw();
  sagaKey(G, { key: 'f' }, true);
  assert.equal(S.stage, 'spells', 'nobody goes on while there is something to choose');
  assert.ok(!Saga.wake(S));
  while (m.spells.length < slots(m)) m.spells.push('orb');
  sagaKey(G, { key: 'f' }, true);
  assert.equal(S.stage, 'spells', 'prayers count as well');
  while (m.prayers.length < 3) m.prayers.push('cure');
  draw();
  sagaKey(G, { key: 'f' }, true);
  assert.notEqual(S.stage, 'spells');
});

test('losing their nerve: somebody charmed neither counts as fallen nor runs, and nobody runs who is held, on their knees or asleep', () => {
  const four = () => {
    const L = field([
        ['sworn', 9, 1],
        ['sworn', 9, 3],
        ['sworn', 9, 5],
        ['sworn', 9, 7],
      ]),
      F = L[0];
    F.meek = 1;
    F.band = 4;
    F.shaken = 0;
    F.ways = [[0, 9]];
    for (const f of L.slice(4)) f.nerve = 2;
    F.int = k => k - 1;
    for (const h of F.heroes) h.hp = h.max = 900;
    return L;
  };
  {
    const [F, , , , a, b, c, d] = four();
    a.dead = true;
    b.charmed = 3;
    F.falter();
    assert.ok(!F.shaken, 'one of four has fallen');
    c.dead = true;
    F.falter();
    const e = F.take().find(q => q.e === 'nerve');
    assert.deepEqual([e.run, e.stay], [1, 0]);
    assert.ok(d.broken && !b.broken);
  }
  {
    const [F, , , , a, b, c, d] = four();
    a.dead = b.dead = true;
    c.charmed = d.charmed = 2;
    F.falter();
    assert.ok(!F.shaken, 'it is asked later, when they are themselves again');
    c.charmed = d.charmed = 0;
    F.falter();
    assert.ok(c.broken && d.broken);
  }
  {
    const [F, , , , a, b] = four();
    a.broken = 1;
    a.charmed = 2;
    b.x = 8;
    b.y = 1;
    b.hp = b.max = 99;
    assert.ok(!F.tags(a).includes('Running away'));
    F.d20 = () => 19;
    F.foeTurn(a);
    assert.ok(!a.dead && F.foes.some(o => o !== a && o.hp < o.max), 'it fights for the party');
    a.charmed = 0;
    const x = a.x;
    F.foeTurn(a);
    assert.notEqual(a.x, x, 'and runs again afterwards');
  }
  for (const [k, turns] of [
    ['held', 2],
    ['kneel', 1],
    ['asleep', 1],
  ]) {
    const [F, , , , a] = four();
    a.broken = 1;
    a[k] = turns;
    const at = `${a.x},${a.y}`;
    for (let i = 0; i < turns; i++) {
      F.foeTurn(a);
      assert.equal(`${a.x},${a.y}`, at, k);
      assert.ok(!a.dead);
    }
    F.foeTurn(a);
    assert.notEqual(`${a.x},${a.y}`, at, k);
  }
  {
    const steps = o => {
      const [F, , , , a] = four();
      a.broken = 1;
      Object.assign(a, o);
      const p = { x: a.x, y: a.y };
      F.foeTurn(a);
      return Math.max(Math.abs(a.x - p.x), Math.abs(a.y - p.y));
    };
    assert.ok(steps({ slowed: 3 }) < steps({}), 'whoever is slowed runs half as far');
    assert.equal(steps({ slowed: 3, chill: 1, prone: 1, mv: 4 }), 0);
  }
  {
    const [F, m, c, f, a] = four();
    a.broken = 1;
    for (const h of [m, c, f]) h.hidden = 2;
    const x = a.x;
    F.foeTurn(a);
    assert.notEqual(a.x, x, 'it runs also when it sees nobody');
    assert.ok([m, c, f].every(h => h.hidden === 2));
  }
  {
    const [F, , , , a, b] = four();
    for (const f of F.foes) if (f !== a && f !== b) f.dead = true;
    b.charmed = 3;
    a.x = 1;
    a.y = 9;
    a.broken = 1;
    F.foeTurn(a);
    assert.ok(a.fled && !F.over, 'the charmed one is still there, and has to be dealt with');
  }
});

test('the list before a fight is headed by what it holds, beside the longest names as well', async () => {
  const { ui, texts } = await import('../pixel/draw.js'),
    { drawSaga } = await import('../pixel/campaign.js'),
    S = game(SEED, ['cleric+mage', 'mage', 'cleric']);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0);
  S.talk = null;
  S.stage = 'prep';
  const G = { S, act: f => f(S) !== false, go() {}, menu() {}, party() {}, character() {}, talk() {}, halls() {}, fight() {} },
    draw = () => {
      ui.now += 3000;
      ui.hot = [];
      ui.tip = null;
      texts.clear();
      drawSaga(G, 0);
      return [...texts.keys()];
    };
  for (const L of [
    ['Bram', 'Odo', 'Ada'],
    ['Bartholomew', 'Andromolight', 'Maximiliana'],
  ])
    for (const [i, what] of [
      [0, /spells and prayers/i],
      [1, /spells/i],
      [2, /prayers/i],
    ]) {
      S.party.forEach((m, j) => {
        m.name = L[j];
      });
      const T = draw(),
        t = T.map(k => k.split('|')[0]).find(k => /^(Spells|Prayers|\S+: (spells|prayers))/.test(k));
      assert.match(t || '', what, `${T.slice(0, 12)}`);
      if (i === 1) assert.doesNotMatch(t, /prayers/i);
      if (i === 2) assert.doesNotMatch(t, /spells/i);
      ui.hot.find(b => b.h === 14 && b.y === 36).fn();
    }
});

test('many parties with any choice of spells and prayers fight to an end', () => {
  for (let i = 0; i < 40; i++) {
    const S = game(SEED * 50 + i, ['mage', 'cleric', i % 2 ? 'cleric+mage' : 'fighter+mage', 'fighter']);
    for (const [j, m] of S.party.entries()) {
      m.level = 8;
      const pick = (L, n) => Array.from({ length: n }, (_, k) => L[(i * 3 + j * 5 + k * 7) % L.length]);
      m.spells = pick(SPELLBOOK, slots(m));
      if (m.prayers) m.prayers = pick(PRAYERBOOK, praying(m));
      if (m.cantrip) m.cantrip = CANTRIPS[(i + j) % 4];
      m.hp = Saga.maxOf(m);
    }
    Saga.descend(S, 1 + (i % 6));
    Saga.meetRoom(S, S.levels[1 + (i % 6)].rooms.filter(q => q.pack.length)[i % 3].id, 0);
    play(Saga.battle(S), 30);
  }
  assert.ok(Object.keys(TALENTS).length && KIT.mage[0] === 'ember');
});

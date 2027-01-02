// The words of the campaign: every one of them can be reached, fits on the screen, and leads somewhere.
import test from 'node:test';
import assert from 'node:assert/strict';
import { greet } from './sim/greet.mjs';
import { FONT } from '../pixel/art.js';
import * as St from '../pixel/story.js';
import { PAST } from '../pixel/past.js';
import { TALES } from '../pixel/tales.js';
import * as Market from '../pixel/market.js';
import * as Saga from '../pixel/saga.js';
import { makeMember, rollFor, ABILITIES, ABILITY_NAME } from '../pixel/party.js';

const {
  INTRO,
  ARRIVAL,
  AREAS,
  LEVELS,
  TALK,
  EVENTS,
  NOTES,
  BOSS,
  LINES,
  ENDINGS,
  AFTER,
  GOALS,
  optionsOf,
  textOf,
  talkOf,
  endingOf,
  endingPages,
  deal,
  arrive,
} = St;
const CLASSES = ['fighter', 'paladin', 'ranger', 'cleric', 'thief', 'mage'],
  RACES = ['human', 'elf', 'halfelf', 'dwarf', 'gnome', 'halfling'];
const base = +(process.env.SEED || 1) * 1000;
const dice = seed => {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

// The width of a text as draw.js measures it, which cannot be loaded here because it needs a page.
const wide = {},
  glyph = c => {
    const L = (FONT[c.charCodeAt(0) - 32].match(/../g) || []).map(q => parseInt(q, 16));
    while (L.length && !L[0]) L.shift();
    while (L.length && !L.at(-1)) L.pop();
    return L.length || 2;
  };
const tw = s => [...s].reduce((n, c) => n + (wide[c] ??= glyph(c)) + 1, -1);
const wrap = (s, w) => {
  if (s.includes('\n')) return s.split('\n').flatMap(q => wrap(q, w));
  const L = [];
  let l = '';
  for (const q of s.split(' '))
    if (l && tw(l + ' ' + q) > w) {
      L.push(l);
      l = q;
    } else l = l ? l + ' ' + q : q;
  return [...L, l];
};
const long = s =>
  s
    .replaceAll('{who}', 'Bartholomew')
    .replaceAll('{hero}', 'Bartholomew')
    .replaceAll('{own}', 'Bartholomew')
    .replaceAll('{past}', 'Bartholomew')
    .replaceAll('{others}', ' Below it are the names of Bartholomew, Bartholomew and Bartholomew.')
    .replaceAll('{thing}', 'Coat of Nine Pockets +2');

const talks = { ...TALK, ...EVENTS };
for (const id in BOSS) for (const k of ['before', 'after']) talks[`${id}:${k}`] = BOSS[id][k];
for (const id in TALES) for (const k of ['tell', 'place', 'last']) talks[`${id}:${k}`] = TALES[id][k];
for (const k in PAST) talks['past:' + k] = PAST[k];
const nodes = Object.entries(talks).flatMap(([id, T]) => Object.entries(T.nodes).map(([k, N]) => ({ at: `${id}/${k}`, T, k, N })));
const answers = nodes.flatMap(({ at, T, N }) => N.o.map((o, i) => ({ at: `${at}#${i}`, T, o })));
const texts = t => (typeof t === 'string' ? [t] : t.flatMap(q => (q.b ? [q.t, q.b] : [q.t])));
const conditions = [
  ...nodes.flatMap(({ N }) => (typeof N.t === 'string' ? [] : N.t.map(q => q.if))),
  ...answers.flatMap(({ o }) => [o.if, o.need]),
  ...AFTER.map(a => a.if),
  ...Object.values(ENDINGS).flatMap(e => [e.if, ...e.pages.flatMap(p => (typeof p === 'string' ? [] : p.map(q => q.if)))]),
].filter(Boolean);
const effects = answers.flatMap(({ at, o }) => [o.fx, o.ok?.fx, o.bad?.fx].filter(Boolean).map(fx => ({ at, fx })));
const given = new Set(
  [...effects.flatMap(e => [e.fx.flag, e.fx.mark]), ...Object.values(NOTES).map(n => n.fx?.flag), 'lantern'].filter(Boolean),
); // 'lantern' is set in saga.js
const asked = new Set(conditions.flatMap(c => [c.flag, c.not].flat()).filter(Boolean));
const T_QUESTION = (at, o) => TALK[at.split('/')[0]] && o.n.endsWith('?');
const who = cls => ({ id: cls, name: 'Ash', cls, race: 'human', hp: 20 });
const state = (o = {}) => ({
  party: CLASSES.slice(0, 4).map(who),
  gold: 100,
  potions: 2,
  depth: 0,
  deepest: 0,
  flags: {},
  levels: {},
  ...o,
});

/** Every piece of text in the game with where it is. */
const words = [
  ...INTRO.map((t, i) => ['intro ' + i, t]),
  ['arrival', ARRIVAL],
  ...[AREAS, LEVELS].flatMap(T =>
    Object.entries(T).flatMap(([k, v]) => [
      [k, v.n],
      [k, v.d],
    ]),
  ),
  ...nodes.flatMap(({ at, T, N }) => [[at, T.n], ...texts(N.t).map(t => [at, t])]),
  ...answers.flatMap(({ at, o }) => [[at, o.n], ...[o.ok, o.bad].filter(Boolean).map(q => [at, q.say])]),
  ...Object.entries(talks).flatMap(([id, T]) =>
    [...(T.again || []), ...(T.back || []), ...(T.liked || []), ...(T.wary || [])].map(t => [id, t]),
  ),
  ...Object.entries(NOTES).flatMap(([k, v]) => [
    [k, v.n],
    [k, v.t],
  ]),
  ...Object.entries(ENDINGS).flatMap(([k, e]) => e.pages.flatMap(texts).map(t => [k, t])),
  ...AFTER.map(a => ['after', a.t]),
  ...['hire', 'hall'].flatMap(k =>
    Object.values(LINES[k]).flatMap(T => Object.entries(T).flatMap(([q, L]) => L.map(t => [k + ' ' + q, t.t || t]))),
  ),
  ...LINES.low.map(t => ['low', t]),
];

test('every conversation holds together: each part can be reached, each answer leads somewhere, and there is always a way out', () => {
  for (const [id, T] of Object.entries(talks)) {
    assert.equal(T.id, id);
    assert.equal(talkOf(id), T);
    assert.ok(T.n && T.nodes[T.start], id);
    const seen = new Set([T.start]),
      queue = [T.start],
      out = new Set();
    while (queue.length)
      for (const o of T.nodes[queue.shift()].o) {
        assert.ok(o.to === undefined ? o.ok : o.to === null || T.nodes[o.to], `${id}: "${o.n}" leads to ${o.to}`);
        if (o.to && !seen.has(o.to)) {
          seen.add(o.to);
          queue.push(o.to);
        }
      }
    assert.deepEqual(
      Object.keys(T.nodes).filter(k => !seen.has(k)),
      [],
      `${id} has parts that nothing leads to`,
    );
    for (let more = true; more;) {
      more = false;
      for (const [k, N] of Object.entries(T.nodes))
        if (!out.has(k) && N.o.some(o => !o.need && (!o.to || out.has(o.to)))) {
          out.add(k);
          more = true;
        }
    }
    assert.equal(out.size, seen.size, `${id} has a part that cannot be left without a class, gold or luck`);
  }
  assert.equal(talkOf('nobody'), null);
  assert.equal(talkOf('prior:never'), null);
});

test('every flag that is asked for is set somewhere, and none is set for nothing', () => {
  const inGoals = ['odile', 'tam', 'ringback', 'paid1', 'paid2', 'shoe', 'name', 'founder'];
  assert.deepEqual(
    [...asked].filter(f => !given.has(f)),
    [],
  );
  assert.deepEqual(
    // `peeked` is only there so that it counts once: see fx.fame in story.js.
    [...given].filter(f => !asked.has(f) && !inGoals.includes(f) && f !== 'peeked'),
    [],
  );
  for (const c of conditions)
    for (const k in c) assert.ok(['flag', 'not', 'depth', 'cls', 'gold', 'potion', 'first', 'end', 'many', 'fame'].includes(k), k);
});

test('effects are known ones of a sensible size, prices are taken, and what the party gains or loses is always told', () => {
  const size = {
    gold: [-500, 120] /* what the town is given */,
    potion: [-1, 3],
    all: [-6, 10],
    hp: [-12, 0],
    xp: [10, 100],
    blessed: [1, 1],
    casts: [1, 1],
    dread: [1, 1],
    find: [1, 1],
    fame: [-3, 2],
  };
  for (const { at, fx } of effects)
    for (const [k, v] of Object.entries(fx)) {
      if (k === 'flag' || k === 'unflag' || k === 'mark') {
        assert.match(v, /^\w+$/);
        continue;
      }
      if (k === 'tale') {
        assert.ok(['go', 'a', 'b', 'done'].includes(v));
        continue;
      }
      if (k === 'past') {
        assert.ok(['gift', 'grave'].includes(v));
        continue;
      }
      if (k === 'pool') {
        assert.ok(at.startsWith('cistern/') && ['chest', 'drain', 'rouse'].includes(v));
        continue;
      }
      if (k === 'better') {
        assert.ok(['w', 'a', 'any'].includes(v));
        continue;
      }
      assert.ok(size[k] && v >= size[k][0] && v <= size[k][1] && v !== 0, `${at}: ${k} ${v}`);
    }
  for (const { at, T, o } of answers) {
    if (o.p !== undefined) assert.ok(o.p >= 30 && o.p <= 90 && o.ok && o.bad && ABILITIES.includes(o.check), at);
    else assert.ok(!o.bad && !o.check, at);
    for (const q of [o.ok, o.bad]) if (q) assert.ok(q.say, at);
    // Words after an answer end the conversation, and effects without words are only told by what comes next.
    if (o.ok) assert.ok(!o.to, `${at} would never get to ${o.to}`);
    const told = { blessed: /Bless/, casts: /one more time/, all: /loses \d+ hit points/, flag: / / };
    if (o.fx)
      for (const k in o.fx)
        assert.ok(
          k === 'flag' ||
            k === 'fame' /* the line below the next words says it */ ||
            k === 'tale' /* saga.js says what comes of it */ ||
            (o.to &&
              told[k] &&
              [T.nodes[o.to], ...Object.values(T.nodes).filter(N => N.o.includes(o))].some(N => texts(N.t).some(t => told[k].test(t)))),
          `${at}: ${k} is not told`,
        );
    if (o.need?.cls) assert.ok(CLASSES.includes(o.need.cls), at);
    if (o.need?.gold) {
      const all = [o.ok, o.bad, ...(o.to ? T.nodes[o.to].o.map(q => q.ok) : [])];
      assert.ok(
        all.some(q => q?.fx?.gold === -o.need.gold),
        at + ' takes no gold',
      );
    }
  }
});

test('all words fit on the screen and can be drawn with its letters', () => {
  for (const [at, t] of words) {
    assert.ok(t, at);
    assert.match(t, /^[ -~\n]+$/, `${at}: ${t}`);
    assert.doesNotMatch(t, /\s\s|\b(TODO|undefined)\b/, at);
  }
  for (const { at, T, N } of nodes) {
    assert.ok(tw(long(T.n)) < 300 && tw(T.role || '') < 110, at);
    for (const t of texts(N.t)) {
      assert.ok(t.length <= 415, `${at}: ${t.length} letters`);
      assert.ok(wrap(long(t), 322).length <= 8, at);
    }
    assert.ok(N.o.length > 0, at);
  }
  for (const { at, o } of answers) {
    assert.ok(o.n.length <= 60, `${at}: ${o.n.length} letters`);
    if (T_QUESTION(at, o)) assert.ok(tw(o.n) + tw('Asked before') < 372, at);
    const name = o.check && ABILITY_NAME[o.check] + ' check',
      note = [o.need?.gold && `Costs ${o.need.gold} gold`, name].filter(Boolean).join(', ');
    if (o.need?.cls) assert.ok(tw(long(o.n)) + tw(`Needs a ${o.need.cls}`) < 372, at);
    assert.ok(tw(long(o.n)) + tw(note) < 372, `${at} is too wide: ${o.n}`);
    for (const q of [o.ok, o.bad])
      if (q) {
        const rows = Object.keys(q.fx || {}).filter(k => !['flag', 'mark', 'tale'].includes(k)).length;
        assert.ok(wrap(long(q.say), 322).length <= 8 - Math.min(3, rows), `${at} runs into its effects: ${q.say}`);
      }
  }
  for (const t of INTRO) assert.ok(wrap(t, 380).length <= 7, t);
  for (const [k, n] of Object.entries(NOTES)) {
    assert.ok(n.t.length <= 330 && tw(n.n) < 280 && wrap(n.t, 262).length <= 11, k);
  }
  for (const e of Object.values(ENDINGS)) {
    assert.ok(tw(e.n) < 230);
    for (const t of [...e.pages.flatMap(texts), ...AFTER.map(a => a.t)]) assert.ok(t.length <= 330, `${t.length}: ${t}`);
  }
  for (const L of Object.values(LEVELS)) assert.ok(wrap(`${L.n}. ${L.d}`, 330).length <= 3, L.n);
  for (const [at, t] of words.filter(w => /^(hire|hall|low)/.test(w[0]))) assert.ok(tw(t) <= 460, `${at}: ${t}`);
});

test('"the eight" always says eight of what, because alone it reads like "the eighth"', () => {
  const texts = [];
  const walk = v => {
    if (typeof v === 'string') texts.push(v);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk({ ...St });
  assert.ok(texts.some(t => t.includes('the eight bells')));
  assert.deepEqual(
    texts.filter(t => /\bthe eight\b(?! (bells|ropes|tongues|iron tongues))/i.test(t)),
    [],
  );
});

test('the texts do not guess the sex of a player character', () => {
  // A pronoun after a name is only right if the text is about somebody else as well.
  const other =
    /dead (man|woman)|Wil|Dunn|Fenn|Aumery|Marit|Crane|Quill|abbot|priest|monk|skull|clerk|captain|boy|girl|Odo|Isaude|Tobin|Halvard|Morrow|Bastien|Captain|He shakes his head|It takes an hour|He has paid|the bear|believes/;
  for (const [at, t] of words) {
    if (/\{(who|hero)\}[^.!?"]{0,60}\b(he|she|his|her|him|himself|herself)\b/i.test(t) && t.length > 60)
      assert.match(t, other, `${at}: ${t}`);
    assert.doesNotMatch(t, /\{(who|hero)\} (loses|has|picks up|puts|gets|squares|writes|smells)[^.]{0,50}\b(his|her) own\b/, at);
  }
});

test('at most four answers are ever shown, one of them can always be chosen, and in time every one of them is shown', () => {
  const r = dice(base),
    flags = [...given],
    shown = new Set();
  for (let i = 0; i < 1500; i++) {
    const odds = r(),
      n = 1 + Math.floor(r() * 4),
      S = state({
        party: Array.from({ length: n }, () => who(CLASSES[Math.floor(r() * 6)])),
        gold: r() < 0.4 ? 0 : 60,
        potions: 0,
        deepest: Math.floor(r() * 7),
        flags: Object.fromEntries(flags.filter(() => r() < odds).map(f => [f, 1])),
      });
    for (const { at, T, N } of nodes) {
      // Somebody's own story is told by its owner, and may have ended either way.
      const [tale, part] = T.id.split(':');
      S.talk = TALES[tale]?.[part] ? { id: T.id } : null;
      if (S.talk) S.party[0].tale = { id: tale, end: i % 2 ? 'a' : 'b' };
      // Half of the time the greeting has been answered already, and the questions are there.
      const greeted = TALK[T.id] && at === `${T.id}/${T.start}` && i % 2;
      if (greeted) S.talk = { id: T.id, brief: T.again[0] };
      // And some come to somebody for the first time after they have been down there.
      else if (at === 'odile/a' && i % 4) S.talk = { id: T.id, ...arrive(S, T, T.start, true) };
      const O = optionsOf(N, S),
        t = textOf(N, S);
      assert.ok(t && !/[{}]/.test(t), at);
      // An answer that has been given for good is not offered again, so a part that only it leads to may be left with nothing.
      if (!N.o.some(o => St.check(o.if, S))) continue;
      assert.ok(O.length <= 4 && O.some(o => o.live), at);
      for (const o of O) {
        shown.add(at + '#' + o.i);
        assert.doesNotMatch(o.n + (o.ok?.say || '') + (o.bad?.say || ''), /[{}]/);
        assert.equal(o.live, !o.why);
        if (o.live && o.need?.cls) assert.equal(o.who.cls, o.need.cls);
      }
    }
  }
  assert.deepEqual(
    answers.map(a => a.at).filter(a => !shown.has(a)),
    [],
  );
});

test('talking to anybody never gets stuck and never pays twice', () => {
  const r = dice(base + 7);
  for (const id of [...Object.keys(TALK).filter(k => k !== 'ysolde'), ...Object.keys(BOSS).flatMap(b => [b + ':before', b + ':after'])])
    for (let i = 0; i < 60; i++) {
      const T = talkOf(id),
        S = state({ deepest: 6, flags: Object.fromEntries([...given].filter(() => i % 2 && r() < 0.5).map(f => [f, 1])) });
      let paid = 0;
      for (let visit = 0; visit < 6; visit++) {
        // As in the game, whoever comes back to the first words hears a short line in their place.
        const enter = (k, first) => {
          S.talk = { id, ...arrive(S, T, k, first) };
          return k;
        };
        let at = enter(T.start, true);
        const got = {};
        for (let steps = 0; at; steps++) {
          assert.ok(steps < 400, `${id} goes round and round`);
          const N = T.nodes[at],
            O = optionsOf(N, S).filter(o => o.live);
          assert.ok(O.length, `${id}/${at} is a dead end`);
          const o = O[Math.floor(r() * O.length)],
            fx = [o.fx, o.ok?.fx].filter(Boolean);
          for (const f of fx) {
            if (f.flag) S.flags[f.flag] = 1;
            if ((f.gold > 0 || f.find || f.better || f.potion) && !id.includes(':')) {
              assert.ok(f.flag && !got[f.flag], `${id} pays twice`);
              got[f.flag] = 1;
              paid++;
            }
          }
          at = o.to ? enter(o.to) : null;
        }
      }
      assert.ok(paid <= 4);
    }
});

test('nobody in town says the same thing twice, unless the same question is asked again', () => {
  const r = dice(base + 11);
  for (const id in TALK)
    for (let i = 0; i < 40; i++) {
      const S = Saga.newGame(
          base + i,
          makeMember({ id: 'm1', name: 'Ash', cls: 'thief', race: 'human', look: 0, ab: rollFor('thief', 'human', r).ab }),
        ),
        T = TALK[id],
        full = {};
      let trail = 0;
      S.flags = Object.fromEntries([...given].filter(() => i % 2 && r() < 0.3).map(f => [f, 1]));
      for (let visit = 0; visit < 7; visit++) {
        S.deepest = visit;
        Saga.speak(S, id);
        let before = null,
          by = null;
        for (let step = 0; S.talk && step < 30; step++) {
          const node = T.nodes[S.talk.node],
            t = textOf(node, S),
            brief = S.talk.brief;
          assert.ok(t);
          assert.notEqual(t, before, `${id} says it twice running: ${t}`);
          before = t;
          if (!brief) {
            assert.ok(!full[t] || trail || (id === 'ysolde' && !by.n.endsWith('?')), `${id} repeats: ${t}`);
            full[t] = 1;
          }
          const O = optionsOf(node, S).filter(o => o.live);
          for (const o of O)
            if (o.asked)
              assert.ok(
                texts(T.nodes[o.to].t).some(q => full[St.say(q, S)]),
                `${id}: "${o.n}" has not been asked`,
              );
          // New questions come first, and the way out comes last.
          const Q = O.slice(0, -1).map(o => o.asked);
          assert.deepEqual(
            Q,
            [...Q].sort((a, b) => a - b),
            id,
          );
          by = O[Math.floor(r() * O.length)];
          if (by.asked) trail = 1;
          else if (node === T.nodes[T.start]) trail = 0;
          Market.answer(S, by);
          while (S.talk && S.talk.said !== null) Market.goOn(S);
        }
        // An answer that came with the last step was heard as well.
        if (S.talk) full[textOf(T.nodes[S.talk.node], S)] = 1;
        S.talk = null;
        trail = 0;
      }
    }
});

test('an encounter that can be left is told in full only once', () => {
  for (const [id, T] of Object.entries(EVENTS)) {
    const N = Object.entries(T.nodes),
      stays = N.some(([, q]) => q.o.some(o => o.later)),
      loops = N.some(([, q]) => q.o.some(o => o.to === T.start));
    assert.equal(!!T.back, stays, `${id}: lines for coming back`);
    assert.equal(!!T.again, loops, `${id}: lines for stepping back`);
    for (const L of [T.back, T.again]) if (L) for (const t of L) assert.ok(wrap(long(t), 322).length <= 8, `${id}: ${t}`);
    if (!stays) continue;
    const S = state(),
      seen = [];
    for (let i = 0; i < 3; i++) {
      Saga.speak(S, id, 't1');
      const node = T.nodes[S.talk.node];
      seen.push(textOf(node, S));
      Market.answer(S, optionsOf(node, S).at(-1));
      assert.equal(S.talk, null, id);
    }
    assert.deepEqual(seen, [St.say(T.nodes.a.t, S), ...T.back]);
  }
  const S = Saga.newGame(
      base,
      makeMember({ id: 'm1', name: 'Ash', cls: 'thief', race: 'human', look: 0, ab: rollFor('thief', 'human', dice(base)).ab }),
    ),
    at = () => EVENTS.tomb.nodes[S.talk.node];
  Saga.speak(S, 'tomb');
  Market.answer(S, optionsOf(at(), S)[1]);
  Market.answer(S, optionsOf(at(), S)[0]);
  assert.equal(textOf(at(), S), EVENTS.tomb.again[0]);
});

test('a greeting is given once, and then a short line in its place', () => {
  const S = state(),
    at = () => TALK.anselm.nodes[S.talk.node],
    pick = n =>
      Market.answer(
        S,
        optionsOf(at(), S).find(o => o.n.startsWith(n)),
      );
  Saga.speak(S, 'anselm');
  assert.match(textOf(at(), S), /eleven bandages/);
  pick('What sort of man');
  pick('What was in those books');
  pick("That's the night");
  assert.equal(textOf(at(), S), TALK.anselm.again[0]);
  assert.deepEqual(
    optionsOf(at(), S).map(o => o.asked),
    [false, true, false],
  );
  pick('Peace');
  Saga.speak(S, 'anselm');
  assert.equal(textOf(at(), S), TALK.anselm.back[0]);
  // Something new is said in full, and whoever goes off without an answer is reminded of it.
  S.flags.clappers = 1;
  pick('Peace');
  Saga.speak(S, 'anselm');
  assert.match(textOf(at(), S), /kitchen hoist/);
  assert.deepEqual(
    optionsOf(at(), S).map(o => o.to),
    ['eight'],
  );
  S.talk = null;
  Saga.speak(S, 'anselm');
  assert.match(textOf(at(), S), /Whose are they/);
  // A game saved before this was written down greets the party once more.
  delete S.heard;
  S.talk = null;
  Saga.speak(S, 'anselm');
  assert.match(textOf(at(), S), /kitchen hoist/);
});

test('whatever somebody in town says first, one of the answers belongs to it', () => {
  for (const [id, T] of Object.entries(TALK)) {
    if (id === 'ysolde') continue;
    const { t, o } = T.nodes[T.start],
      keys = t.map(q => q.re).filter(Boolean);
    assert.deepEqual(
      o
        .filter(q => q.re)
        .map(q => q.re)
        .sort(),
      [...keys].sort(),
      id,
    );
    // The last one is for strangers, and every question fits it.
    for (const q of t.slice(0, -1).filter(q => !q.if.many)) {
      const flags = Object.fromEntries(
          [q.if.flag]
            .flat()
            .filter(Boolean)
            .map(f => [f, 1]),
        ),
        S = state({ flags, deepest: q.if.depth || 0 });
      const O = optionsOf({ ...T.nodes[T.start], t: [q] }, S);
      assert.ok(
        q.re ? O[0].re === q.re && O.filter(a => a.re).length === 1 : O.some(a => a.o.if?.flag && a.o.if.flag === q.if.flag),
        `${id}: nothing answers "${q.t}"`,
      );
    }
  }
});

test('Joss is asked about the bell until the abbot has explained it, and about the girl from then on', () => {
  const asks = flags =>
    optionsOf(TALK.innkeeper.nodes.a, state({ flags, deepest: 4, talk: { id: 'innkeeper', brief: TALK.innkeeper.again[0] } }))
      .map(o => o.n)
      .filter(n => /bell|girl/.test(n));
  assert.deepEqual(asks({ prior: 1 }), ['Does anybody here know about a ninth bell?']);
  assert.deepEqual(asks({ prior: 1, corvane: 1 }), ['Did you ever hear of a girl who was lost here?']);
  assert.deepEqual(asks({ prior: 1, corvane: 1, paid2: 1 }), ['What did your gran say about the girl?']);
});

test('Pell can be told who was fond of his supper, and asks until he has been', () => {
  const S = state({ flags: { prior: 1 }, deepest: 2 }),
    at = () => TALK.pell.nodes[S.talk.node],
    names = () => optionsOf(at(), S).map(o => o.n),
    pick = n =>
      Market.answer(
        S,
        optionsOf(at(), S).find(o => o.n.startsWith(n)),
      );
  Saga.speak(S, 'pell');
  assert.match(textOf(at(), S), /laid it on the counter/);
  assert.equal(names().length, 1);
  assert.match(names()[0], /Prior Aldous/);
  S.talk = null;
  Saga.speak(S, 'pell');
  assert.match(textOf(at(), S), /I still have that napkin/);
  assert.match(names()[0], /Prior Aldous/);
  pick('Prior Aldous');
  assert.match(textOf(at(), S), /supper is over/);
  pick('So the dead remember');
  assert.equal(textOf(at(), S), TALK.pell.again[0]);
  assert.ok(!names().some(n => /Aldous/.test(n)), 'he has been told');
  pick('Goodbye');
  Saga.speak(S, 'pell');
  assert.equal(textOf(at(), S), TALK.pell.back[0]);
});

test('Pell speaks of his mother once the list has been read, and is told what she is looking for once the abbot has explained it', () => {
  const S = Saga.newGame(
      base,
      makeMember({ id: 'm1', name: 'Ash', cls: 'thief', race: 'human', look: 0, ab: rollFor('thief', 'human', dice(base)).ab }),
    ),
    at = () => TALK.pell.nodes[S.talk.node];
  const has = n => optionsOf(at(), S).some(o => o.n.startsWith(n)),
    pick = n =>
      Market.answer(
        S,
        optionsOf(at(), S).find(o => o.n.startsWith(n)),
      );
  S.flags.corvane = 1;
  Saga.speak(S, 'pell');
  greet(S);
  assert.ok(!has('Who is the Mrs Pell') && !has('Your mother') && has('Who moves the jars'));
  Saga.apply(S, NOTES.list.fx);
  assert.ok(has('Who is the Mrs Pell') && !has('Your mother'), 'nobody speaks of his mother before he does');
  const was = [S.gold, S.potions];
  pick('Who is the Mrs Pell');
  assert.match(textOf(at(), S), /My mother/);
  pick("I'm sorry");
  pick('And what does she do');
  // Whoever goes off here can still tell him the next time.
  const left = structuredClone(S.talk);
  S.talk = null;
  Saga.speak(S, 'pell');
  assert.ok(has('Your mother') && !has('Who moves the jars'));
  S.talk = left;
  pick("She's looking for a lost child");
  assert.match(textOf(at(), S), /Of course she is/);
  pick("She'd be proud");
  assert.match(textOf(at(), S), /a cleric would have/);
  pick('Perhaps');
  assert.ok(!has('Your mother'));
  assert.deepEqual([S.gold, S.potions], was);
});

test("a game in which the abbot's list was read before it mattered still knows about it", () => {
  const S = Saga.newGame(
      base,
      makeMember({ id: 'm1', name: 'Ash', cls: 'thief', race: 'human', look: 0, ab: rollFor('thief', 'human', dice(base)).ab }),
    ),
    read = used => {
      S.levels = {};
      const L = Saga.levelAt(S, 3);
      L.things.push({ id: 't1', k: 'note', note: 'list', used, x: L.start.x, y: L.start.y });
      return Saga.load(JSON.stringify(S)).flags.list;
    };
  assert.equal(read(true), 1);
  assert.equal(read(false), undefined);
});

test('there is enough to meet and to read, with something for every class in every area', () => {
  assert.ok(Object.keys(EVENTS).length >= 14 && Object.keys(NOTES).length >= 14);
  for (const [id, E] of Object.entries(EVENTS)) {
    assert.ok(E.area === null || AREAS[E.area], id);
    if (E.depth) assert.equal(LEVELS[E.depth].area, E.area, id);
    const first = E.nodes[E.start].o;
    assert.ok(first.length <= 4 && first.length >= 3 && first.some(o => !o.need), id);
  }
  for (const [id, N] of Object.entries(NOTES)) {
    assert.ok(AREAS[N.area], id);
    if (N.depth) assert.equal(LEVELS[N.depth].area, N.area, id);
  }
  for (const cls of CLASSES)
    for (const a of Object.keys(AREAS)) {
      assert.ok(
        Object.values(EVENTS).some(E => E.area === a && Object.values(E.nodes).some(N => N.o.some(o => o.need?.cls === cls))),
        `nothing for a ${cls} in the ${a}`,
      );
    }
  for (const k of ['hire', 'hall']) {
    for (const c of CLASSES) assert.ok(LINES[k].cls[c].length >= 3);
    for (const q of RACES) assert.ok(LINES[k].race[q].length >= 2);
  }
  for (const cls of CLASSES)
    for (const race of RACES) for (const w of ['hire', 'hall', 'low']) assert.ok(St.remark(dice(3), { cls, race }, w, 'ossuary'));
});

test('events and notes are dealt out once each, on the right levels, with what the story needs first', () => {
  const plans = new Set();
  for (let i = 0; i < 200; i++) {
    const D = deal(dice(base + i));
    for (const [kind, all] of [
      ['events', EVENTS],
      ['notes', NOTES],
    ]) {
      const L = Object.values(D).flatMap(q => q[kind]);
      assert.deepEqual([...L].sort(), Object.keys(all).sort());
      for (const d in D) {
        assert.ok(D[d][kind].length >= 3, `level ${d} has ${D[d][kind].length} ${kind}`);
        for (const id of D[d][kind]) assert.ok(all[id].depth ? all[id].depth === +d : !all[id].area || all[id].area === LEVELS[d].area);
      }
    }
    plans.add(JSON.stringify(D));
    assert.deepEqual(deal(dice(base + i)), D);
    // Even with only two of each on a level, every ending can be reached.
    const two = [1, 2, 3, 4, 5, 6].flatMap(d => [...D[d].events.slice(0, 2), ...D[d].notes.slice(0, 2)]);
    for (const id of ['shoe', 'tam', 'beds', 'clappers', 'isaude', 'moulds', 'daybook', 'spoon', 'aldous']) assert.ok(two.includes(id), id);
  }
  assert.ok(plans.size > 150);
});

test('each ending has its own condition, its own words, and an answer at the rope that leads to it', () => {
  const at = (flags, party) => optionsOf(TALK.ysolde.nodes.end, state({ flags, ...(party && { party }) })).map(o => o.to);
  assert.deepEqual(at({}), ['break', 'rope']);
  assert.deepEqual(at({ name: 1 }), ['home', 'break', 'rope']);
  assert.deepEqual(at({ clappers: 1 }), ['eight', 'break', 'rope']);
  assert.deepEqual(at({ clappers: 1, name: 1 }), ['home', 'eight', 'break', 'rope']);
  assert.equal(endingOf(state()), null);
  assert.deepEqual(endingPages(state()), []);
  for (const k of ['home', 'eight', 'break', 'rope']) {
    const flag = TALK.ysolde.nodes[k].o.find(o => o.to === null).fx.flag,
      S = state({ flags: { [flag]: 1 } }),
      P = endingPages(S);
    assert.equal(endingOf(S), k);
    assert.equal(P.length, ENDINGS[k].pages.length);
    assert.ok(P.every(t => !/[{}]/.test(t)));
    for (const other of Object.keys(ENDINGS))
      if (other !== k) assert.notDeepEqual(endingPages(state({ flags: { [ENDINGS[other].if.flag]: 1 } })), P);
  }
  assert.notEqual(endingPages(state({ flags: { end_home: 1, knew: 1 } }))[0], endingPages(state({ flags: { end_home: 1 } }))[0]);
  const all = Object.fromEntries([...given].map(f => [f, 1]));
  assert.equal(
    endingPages(state({ flags: { ...all, end_home: 1 } })).length,
    ENDINGS.home.pages.length + AFTER.filter(a => !a.if.fame).length - 1,
    'all but how Halvard is found, because here he goes home',
  );
});

test('there is always one short sentence that says what to do now, and it moves on as the story does', () => {
  const r = dice(base + 3),
    T = {};
  for (let i = 0; i < 3000; i++) {
    const deepest = Math.floor(r() * 7),
      odds = r(),
      depth = Math.floor(r() * (deepest + 1));
    const t = GOALS(
      state({
        depth,
        deepest,
        party: CLASSES.slice(0, 1 + Math.floor(r() * 4)).map(who),
        flags: Object.fromEntries([...given].filter(() => r() < odds).map(f => [f, 1])),
      }),
    );
    T[t] = 1;
  }
  for (const t of Object.keys(T)) {
    assert.ok(tw(t) <= 460, `${tw(t)}: ${t}`);
    assert.match(t, /^[A-Z][ -~]+\.$/);
  }
  const g = (depth, deepest, flags = {}, o = {}) => GOALS(state({ depth, deepest, flags, ...o }));
  assert.match(g(0, 0), /Odile/);
  assert.match(g(0, 0, { odile: 1 }, { party: [who('mage')] }), /inn/);
  assert.match(g(0, 0, { odile: 1 }), /Prior Aldous on level 2/);
  assert.match(g(1, 1, { odile: 1 }), /stairs to level 2/);
  assert.match(g(2, 2), /Prior Aldous/);
  assert.match(g(0, 2, { prior: 1 }), /Tell Odile/);
  assert.match(g(3, 3, { prior: 1 }), /Corvane on level 4/);
  assert.match(g(4, 4, { prior: 1 }), /Corvane/);
  assert.match(g(0, 4, { prior: 1, corvane: 1 }), /Tell Odile/);
  assert.match(g(0, 4, { prior: 1, corvane: 1, paid2: 1, shoe: 1 }), /Miss CJ/);
  assert.match(g(5, 5, { corvane: 1 }), /name/);
  assert.match(g(6, 6, { corvane: 1, name: 1 }), /Halvard/);
  assert.match(g(6, 6, { corvane: 1, founder: 1 }), /rope/);
  // The room alone is enough, in case the game was closed before the words that follow the fight.
  const levels = { 2: { rooms: [{ kind: 'boss', cleared: true }] } };
  assert.match(g(3, 3, {}, { levels }), /Corvane/);
  assert.match(g(3, 3, { boss2: 1 }), /Corvane/);
});

test('a boss is the way on: every conversation after the fight records it, whatever is answered', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(St.bossAt), [null, 'prior', null, 'corvane', null, 'founder']);
  for (const id in BOSS) {
    const outs = T =>
        Object.values(T.nodes)
          .flatMap(N => N.o)
          .filter(o => o.to === null),
      L = outs(BOSS[id].after);
    assert.ok(L.length && L.every(o => o.fx?.flag === id), id);
    assert.ok(outs(BOSS[id].before).length, id);
  }
});

test('the little shoe is only taken by an answer that says so, and what is said about it later fits what is known', () => {
  const T = EVENTS.shoe,
    go = (S, k, n) => {
      const o = optionsOf(T.nodes[k], S).find(q => n.test(q.n));
      assert.ok(o?.live, `${k}: ${n}`);
      Saga.apply(S, o.fx);
      Saga.apply(S, o.ok?.fx);
      return o;
    };
  for (const { at, o } of answers.filter(a => [a.o.fx, a.o.ok?.fx, a.o.bad?.fx].some(fx => fx?.flag === 'shoe')))
    assert.match(o.n, /\b(take|takes)\b/i, at);
  const S = Saga.newGame(base, makeMember({ name: 'Ash', cls: 'cleric', race: 'human', ab: rollFor('cleric', 'human', dice(base)).ab }));
  const prayer = go(S, 'a', /prayer/);
  assert.ok(!S.flags.shoe && S.next.blessed === 1);
  assert.ok(!optionsOf(T.nodes.a, S).some(o => /prayer/.test(o.n)), 'the same shoe blesses the party only once');
  assert.ok(go(S, prayer.to, /^Leave/).later && !S.flags.shoe, 'the shoe can still be left, and taken later');
  assert.ok(!optionsOf(TALK.perpetua.nodes.a, S).some(o => /shoe/.test(o.n)), 'there is no shoe to show');
  assert.equal(go(S, prayer.to, /^Take/).to, 'b');
  assert.ok(S.flags.shoe);
  assert.match(textOf(T.nodes.b, S), /takes the shoe.*Miss CJ/);
  assert.ok(optionsOf(TALK.perpetua.nodes.a, S).some(o => /shoe/.test(o.n)));
  // Before the abbot has told of the girl, Miss CJ cannot send anybody to her.
  const W = TALK.perpetua.nodes,
    early = state({ flags: { shoe: 1, name: 1 } }),
    late = state({ flags: { shoe: 1, name: 1, corvane: 1 } });
  assert.doesNotMatch(textOf(W.write, early), /the girl/);
  assert.match(textOf(W.write, late), /Tell it to the girl/);
  for (const s of [early, late]) {
    const L = optionsOf(W.write, s);
    assert.equal(L.length, 1);
    assert.equal(L[0].ok.fx.flag, 'written');
  }
  // Halvard can be told with his slate alone, and then nobody has a shoe to put on her.
  const end = f => endingPages(state({ flags: { end_home: 1, knew: 1, ...f } }))[0];
  assert.doesNotMatch(end({}), /shoe/);
  assert.match(end({ shoe: 1 }), /shoe/);
});

test('nothing that a later quest needs is taken or sent away by an answer that does not say so', () => {
  const says = { shoe: /\btakes?\b/i, soldiers: /\btakes?\b.*letters/i, clappers: /\bsends?\b/i },
    T = EVENTS.clappers;
  for (const { at, o } of answers)
    for (const fx of [o.fx, o.ok?.fx, o.bad?.fx]) if (says[fx?.flag] && !at.startsWith('clappers/b')) assert.match(o.n, says[fx.flag], at);
  for (const { at, o } of answers) if (at.startsWith('clappers/') && o.to === 'b') assert.match(o.n, says.clappers, at);
  const S = Saga.newGame(base, makeMember({ name: 'Ash', cls: 'mage', race: 'human', ab: rollFor('mage', 'human', dice(base)).ab })),
    at = () => optionsOf(T.nodes[S.talk.node], S),
    pick = n =>
      Market.answer(
        S,
        at().find(o => n.test(o.n)),
      );
  Saga.speak(S, 'clappers', 't1');
  pick(/listens/);
  assert.equal(S.next.casts, 1);
  assert.ok(!S.flags.clappers);
  pick(/^Leave/);
  assert.ok(!S.flags.clappers && S.left.later);
  Saga.speak(S, 'clappers', 't1');
  assert.ok(!at().some(o => /listens/.test(o.n)), 'they are listened to only once');
  pick(/^Send/);
  pick(/Go on/);
  assert.ok(S.flags.clappers);
});

test('nobody in town speaks of what has not happened, or sends the party to somebody who has fallen', () => {
  const O = TALK.odile.nodes,
    E = TALK.edda.nodes,
    t = (N, flags, o) => textOf(N, state({ flags, ...o })),
    has = (N, flags, n) => optionsOf(N, state({ flags })).some(o => n.test(o.n));
  assert.match(t(O.key, { prior: 1 }), /abbot is the next/);
  assert.doesNotMatch(t(O.key, { prior: 1, corvane: 1 }), /abbot/);
  assert.ok(!has(O.key, { prior: 1, corvane: 1 }, /find the abbot/));
  for (const f of [{ prior: 1 }, { prior: 1, corvane: 1 }]) {
    assert.equal(optionsOf(O.key, state({ flags: f }))[0].ok.fx.flag, 'paid1');
    assert.doesNotMatch(t(O.task, f), /Aldous/);
  }
  assert.match(t(O.task, {}), /Aldous has the key/);
  assert.doesNotMatch(t(O.task, { prior: 1, corvane: 1 }), /Corvane/);
  assert.doesNotMatch(t(O.go, {}, { deepest: 2 }), /abbey gate/);
  // The town hears of the girl from Odile, and she hears of her from the party.
  for (const N of [O.town, TALK.innkeeper.nodes.a, E.a]) {
    const f = { corvane: 1, prior: 1, ringback: 1 };
    assert.notEqual(t(N, f), t(N, { ...f, paid2: 1 }));
    assert.doesNotMatch(t(N, f), /girl|She is not here/);
  }
  // Edda is only told that Tam heard her name if he did.
  const S = state({ flags: { edda: 1 } }),
    o = optionsOf(EVENTS.tam.nodes.a, S).find(q => /Edda says/.test(q.n));
  assert.ok(!has(E.ring, { tam: 1 }, /your name/));
  Saga.apply(S, o.fx);
  assert.ok(has(E.ring, S.flags, /your name/));
  assert.match(t(E.ring, { tam: 1 }), /My husband/);
  // The eight bells only ring at the end if somebody gave them back their tongues.
  const end = f => endingPages(state({ flags: { end_home: 1, ...f } })).join(' ');
  assert.doesNotMatch(end({}), /eight bells ring/);
  assert.match(end({ clappers: 1 }), /eight bells ring/);
});

test('somebody in town has news after something was done, not because the party went deeper', () => {
  const S = Saga.newGame(base, makeMember({ name: 'Ada', cls: 'fighter', race: 'human', ab: rollFor('fighter', 'human', dice(3)).ab }));
  S.stage = 'town';
  const ids = Object.keys(TALK),
    all = () => ids.filter(id => St.hasNews(S, id));
  assert.deepEqual(all(), ids);
  for (const id of ids)
    for (const depth of [0, 1, 2]) {
      S.deepest = depth;
      const T = Market.openTalk(S, { ...TALK[id], id }) && S.talk;
      assert.ok(T);
      S.talk = null;
    }
  S.deepest = 2;
  assert.deepEqual(all(), []);
  S.flags.jem = 1;
  assert.deepEqual(all(), ['innkeeper']);
});
test('what a conversation itself has opened is no news right after it', () => {
  const S = Saga.newGame(base, makeMember({ name: 'Ada', cls: 'fighter', race: 'human', ab: rollFor('fighter', 'human', dice(3)).ab }));
  S.stage = 'town';
  assert.ok(St.hasNews(S, 'odile'));
  Market.openTalk(S, TALK.odile);
  S.flags.odile = 1;
  S.talk.to = null;
  Market.goOn(S);
  assert.equal(S.talk, null);
  assert.ok(!St.hasNews(S, 'odile'), 'nobody is called back at once');
  S.flags.prior = 1;
  assert.ok(St.hasNews(S, 'odile'), 'but the fall of the prior is news');
});
test('everything that a conversation gives is listed below its words, and a loss only if they have not told it', () => {
  const S = Saga.newGame(base + 9, makeMember({ name: 'Wren', cls: 'mage', race: 'human', ab: rollFor('mage', 'human', dice(3)).ab }));
  let n = 0;
  for (const [id, T] of [
    ...Object.entries({ ...TALK, ...EVENTS, ...PAST }),
    ...Object.entries(TALES).flatMap(([k, q]) => Object.values(q).map(T => [k, T])),
  ])
    for (const [k, N] of Object.entries(T?.nodes || {}))
      for (const o of N.o || [])
        for (const good of [true, false]) {
          const end = good ? o.ok : o.bad;
          if (!end?.fx) continue;
          const m = S.party[0];
          m.hp = Saga.maxOf(m) - (end.fx.all > 0 ? 12 : 0);
          S.gold = 500;
          S.potions = 5;
          S.next = {};
          S.stage = 'talk';
          Market.openTalk(S, { ...T, id });
          S.talk.node = k;
          // The die is chosen, so that both ends are seen: 19 always succeeds and 1 never does.
          if (o.p === undefined && !good) continue;
          Market.answer(S, { o, who: m, live: true }, () => (good ? 0.05 : 0.999));
          if (!S.talk?.said) continue;
          const L = Market.sumUp(S.talk.gains, S.talk.said),
            fx = end.fx;
          n++;
          if (fx.xp) assert.ok(L[0].includes(`+${fx.xp} experience`), id);
          if (fx.gold > 0) assert.ok(L[0].includes(`+${fx.gold} gold`), id);
          if (fx.potion > 0) assert.ok(L[0].includes(`+${fx.potion} healing potion`), id);
          for (const g of L) assert.ok(tw(g) <= 322, `${id}: ${g}`);
          assert.ok(wrap(S.talk.said, 322).length + Math.min(3, L.length) <= 8, `${id}: no room for ${L}`);
          for (const g of L)
            if (!/\+\d|now has|in the bag|takes|level|^Vessen/i.test(g)) {
              const key = /\d+|Bless|harder|one more time|potion/.exec(g)[0];
              assert.ok(!S.talk.said.includes(key), `${id}: ${g} / ${S.talk.said}`);
            }
        }
  assert.ok(n > 60, n + ' results');
  assert.deepEqual(
    Market.sumUp(['+60 experience', '+2 healing potions'], 'Odo gives Wren the last two healing potions.'),
    ['+60 experience, +2 healing potions'],
    'what the words name is listed too',
  );
  assert.deepEqual(
    Market.sumUp(['+60 experience', 'Wren: -3 hit points'], 'Wren loses 8 hit points.'),
    ['+60 experience', 'Wren: -3 hit points'],
    'a different sum is told',
  );
  assert.deepEqual(
    Market.sumUp(
      ['-30 gold', 'Every spell can be cast one more time in the next fight.'],
      'Every spell can be cast one more time in the next fight.',
    ),
    ['-30 gold'],
    'and so is a price',
  );
});

test('the line at the top never names the last choice, and nobody is sent to the rope before the hammer has stopped', () => {
  for (let i = 0; i < 64; i++)
    for (const depth of [0, 1, 5, 6]) {
      const flags = Object.fromEntries(
          ['founder', 'corvane', 'prior', 'name', 'paid1', 'paid2'].filter((_, k) => (i >> k) & 1).map(f => [f, 1]),
        ),
        t = GOALS(state({ depth, deepest: 6, flags }));
      assert.doesNotMatch(t, /Ysolde|by her name|only leave with/);
      if (flags.founder && depth === 6) assert.match(t, /for the party to decide/);
      if (!flags.founder) assert.doesNotMatch(t, /at the rope/);
    }
});

test('Halvard can still be shown the name after the fight, once, and only by a party that knows it', () => {
  const N = BOSS.founder.after.nodes,
    can = f => optionsOf(N.b, state({ flags: f })).map(o => o.to);
  assert.deepEqual(can({}), [null]);
  assert.deepEqual(can({ name: 1, knew: 1 }), [null]);
  assert.deepEqual(can({ name: 1 }), ['c', null]);
  const S = state({ flags: { name: 1, corvane: 1 }, heard: {} });
  Saga.speak(S, 'founder:after');
  const at = () => optionsOf(N[S.talk.node], S);
  Market.answer(S, at()[0]);
  Market.answer(S, at()[0]);
  assert.ok(!S.flags.founder);
  Market.answer(S, at()[0]);
  assert.ok(S.flags.knew && S.flags.founder);
  assert.match(textOf(TALK.ysolde.nodes.home, S), /crawled/);
  const last = f => endingPages(state({ flags: { end_home: 1, ...f } }))[3];
  for (const f of [{}, { clappers: 1 }]) {
    assert.match(last(f), /a child laughs\.$/, 'nobody is with her who could laugh too');
    assert.match(last({ ...f, knew: 1 }), /her father laughs with her/);
  }
});

test('the girl expects somebody because the hammer has stopped, and can be told that Tam was digging', () => {
  assert.match(textOf(TALK.ysolde.nodes.a, state()), /hammer stopped/);
  // Once she has been asked something, there is room for it among the answers.
  const told = f => optionsOf(TALK.ysolde.nodes.a, state({ flags: f, heard: { 'ysolde/why:0': 1 } })).some(o => o.to === 'tam');
  assert.ok(told({ ringback: 1 }));
  assert.ok(!told({ tam: 1 }));
});

test('nobody in the halls hears a hammer or a prayer after it has stopped', () => {
  const m = { cls: 'fighter', race: 'human' },
    all = (area, flags) => {
      const S = flags && state({ flags }),
        r = dice(5);
      return new Set(Array.from({ length: 300 }, () => St.remark(r, m, 'hall', area, S)));
    },
    some = (L, re) => [...L].some(t => re.test(t));
  for (const f of [undefined, {}, { corvane: 1 }]) {
    assert.ok(some(all('foundry', f), /That hammer never stops/));
    assert.ok(!some(all('foundry', f), /without the hammer|going out/));
  }
  const L = all('foundry', { corvane: 1, founder: 1 });
  assert.ok(!some(L, /never stops|goes on hammering/));
  assert.ok(some(L, /without the hammer/) && some(L, /going out/));
  assert.ok(some(all('ossuary', {}), /hear the abbot praying/));
  const C = all('ossuary', { corvane: 1 });
  assert.ok(!some(C, /hear the abbot praying|for somebody\?/) && some(C, /has stopped praying/));
});

test('whoever tells Odile to keep half is paid half, hears where it goes, and can say so again at the end', () => {
  const O = TALK.odile.nodes,
    pays = (k, flags) => optionsOf(O[k], state({ flags })).map(o => o.ok.fx.gold),
    // After the greeting has been answered.
    at = f =>
      optionsOf(O.a, state({ talk: { id: 'odile', brief: TALK.odile.again[0] }, flags: { odile: 1, paid1: 1, paid2: 1, ...f } })).some(
        o => o.to === 'still',
      );
  for (const more of [{}, { corvane: 1 }]) {
    assert.deepEqual(pays('key', { prior: 1, ...more }), [80]);
    assert.deepEqual(pays('key', { prior: 1, kind: 1, ...more }), [40]);
  }
  for (const more of [{}, { name: 1 }]) {
    assert.deepEqual(pays('child', { corvane: 1, ...more }), [120]);
    assert.deepEqual(pays('child', { corvane: 1, kind: 1, ...more }), [60]);
  }
  for (const o of optionsOf(O.child, state({ flags: { corvane: 1, kind: 1 } }))) assert.match(o.ok.say, /back into the chest/);
  assert.ok(at({ kind: 1, founder: 1 }));
  assert.ok(!at({ founder: 1 }) && !at({ kind: 1 }) && !at({ kind: 1, founder: 1, stillkind: 1 }));
});

test('a condition can ask for several flags, and all of them count', () => {
  const c = (q, ...f) => St.check(q, state({ flags: Object.fromEntries(f.map(k => [k, 1])) }));
  assert.ok(c({ flag: ['tam', 'edda'] }, 'tam', 'edda') && !c({ flag: ['tam', 'edda'] }, 'tam'));
  assert.ok(c({ not: ['tam', 'edda'] }) && !c({ not: ['tam', 'edda'] }, 'edda'));
});

test('the prior has let the soldiers by, and still says what the abbot is looking for', () => {
  const t = textOf(BOSS.prior.before.nodes.key, state());
  assert.match(t, /soldiers/);
  assert.match(t, /found the children/);
  assert.match(t, /cord/);
});

test('whose child she is comes from the abbot, and before that the clues only point to it', () => {
  const P = TALK.perpetua.nodes,
    to = (k, f) => optionsOf(P[k], state({ flags: f })).map(o => o.to),
    early = { shoe: 1 },
    late = { shoe: 1, corvane: 1 };
  assert.ok(to('a', early).includes('letters') && !to('a', early).includes('shoe'));
  assert.ok(to('a', late).includes('shoe') && !to('a', late).includes('letters'));
  assert.ok(to('how', late).includes('shoe'));
  assert.ok(to('whose', early).includes('letters'));
  // What can be heard and read before the abbot has fallen: the first four levels, and everybody in town.
  const free = c =>
      ![c?.flag].flat().some(f => ['corvane', 'founder', 'written', 'name', 'paid2', 'ringback'].includes(f)) && !(c?.depth > 4),
    told = [];
  for (const [id, T] of Object.entries(TALK))
    if (id !== 'ysolde')
      for (const seen = new Set(['a']), Q = ['a']; Q.length;) {
        const N = T.nodes[Q.pop()];
        for (const q of typeof N.t === 'string' ? [{ t: N.t }] : N.t) if (free(q.if)) told.push(q.t);
        for (const o of N.o)
          if (free(o.if) && free(o.need) && o.to && !seen.has(o.to) && !(o.re && !N.t.some(q => q.re === o.re && free(q.if)))) {
            seen.add(o.to);
            Q.push(o.to);
          }
      }
  for (const N of Object.values(NOTES)) if (N.area !== 'foundry') told.push(N.t);
  const all = told.join('\n');
  assert.doesNotMatch(all, /Morrow|Halvard|Ysolde|cover up the crying/);
  assert.match(all, /a bellfounder's/);
  assert.match(all, /bell foundry on that hill/);
  assert.match(all, /never talk about her near the bells/);
  assert.match(all, /Two short pulls and then a rest/);
  // A game in which she has her name already goes on with it.
  const old = state({ flags: { shoe: 1, name: 1, written: 1 } });
  assert.match(textOf(P.a, old), /She has a name/);
  assert.ok(!optionsOf(P.a, old).some(o => o.to === 'letters'));
});

test('no elf has seen the abbey being built, three hundred years ago', () => {
  for (const L of Object.values(LINES))
    for (const s of [L].flatMap(function all(q) {
      return typeof q === 'string' ? [q] : q && typeof q === 'object' ? Object.values(q).flatMap(all) : [];
    }))
      assert.doesNotMatch(s, /\bI (still )?(remember|saw|watched|was there)\b.*\babbey\b.*\bbuilt\b/, s);
  assert.ok(LINES.hire.race.elf.some(s => /My mother remembers/.test(s)));
});

test('whoever has fallen in the 3D version is not asked to act', () => {
  const S = {
    party: [
      { id: 'm1', name: 'Ada', cls: 'fighter', hp: 5 },
      { id: 'm2', name: 'Kit', cls: 'thief', hp: 0 },
    ],
    flags: {},
  };
  assert.ok(!St.check({ cls: 'thief' }, S));
  assert.ok(!St.check({ many: 1 }, S));
  assert.equal(St.actor({ need: { cls: 'thief' } }, S), null);
  S.party[1].hp = 5;
  assert.ok(St.check({ cls: 'thief', many: 1 }, S));
});

test('a game saved at a part of a conversation that is gone goes on in town', () => {
  const S = Saga.newGame(
    base,
    makeMember({ id: 'm1', name: 'Ash', cls: 'thief', race: 'human', look: 0, ab: rollFor('thief', 'human', dice(base)).ab }),
  );
  Saga.speak(S, 'innkeeper');
  const save = node => Saga.load(JSON.stringify({ ...S, talk: { ...S.talk, node } }));
  assert.equal(save('pie').talk.node, 'pie');
  assert.equal(save('bite').talk, null);
  assert.equal(save('bite').stage, 'town');
});

test('nobody in town is answered with words that only close the box', () => {
  for (const [id, T] of Object.entries(TALK))
    for (const [k, N] of Object.entries(T.nodes))
      for (const o of N.o)
        assert.doesNotMatch(
          o.n,
          /^(I'll remember that|That's (good advice|sensible|nice)|I see|All right|OK|Okay|Yes|Thanks|Thank you|Continue)\.?$/i,
          `${id}/${k}`,
        );
});

// The other half of pixel/journey.js: it turns the people, the things and the story of a party into the words of the pixel version, and back.
//
// Two versions with different rules can never say exactly the same, so nothing is turned back and forth for its own sake. Whoever leaves takes along
// what they are here (`own3d`) and what was made of it (`as`). When they come back, only what is no longer like `as` is changed. In the same way
// everybody who comes from the pixel version keeps what they were there (`ownPixel`). A party that has only been to and fro is the same as before.
import { TOP_LEVEL, xpFor, raisesBy, slots, praying, wears, chooses, stats } from '../pixel/party.js';
import { GEAR, SPELLBOOK, PRAYERBOOK, DEFAULT_SPELLS, opensAt, placeOf, roomIn, numberOf } from '../pixel/rules.js';
import { mayUse, usual } from '../pixel/weapons.js';
import { full } from '../pixel/sheet.js';
import { isA, partsOf } from '../pixel/classes.js';
import { fits, handsFull } from '../pixel/saga.js';
import { GENTLE, ORDINARY, STRONGER } from '../pixel/danger.js';
import { LOOKS, tintOf } from '../pixel/art-people.js';
import { read, partOf, reachOf, lasting } from '../pixel/journey.js';
import { CLASSES, RACES, makeCharacter, xpNext, derive, putOn, canUse } from './rules.js';
import { SPELLS, CANTS, START_SPELLS, LEVELS, ORDER } from './data.js';
import { BASES, mk, named, potion, scroll } from './items.js';
import { suggest, outfit } from './classes.js';
import { lookOf } from './looks.js';
import { STRENGTH } from './measure.js';
import { pointsOf } from './talents.js';
import { Renown } from './renown.js';
import { FINDS } from './finds.js';
import { DONE } from './saga.js';
import { itemOf, armOf, keyOf } from './pixfinds.js';
import { BREWS } from '../pixel/brews.js';

/**
 * How much gold of this version one gold piece of the pixel version is worth. No single number fits every price: Bastien asks 600 for his first
 * improvement here and 40 there (15 to 1), something magical +1 costs about 1000 here and 110 there (9 to 1), a healing potion 60 and 25 (2.4 to 1),
 * and people for hire ask the same in both. 5 lies in the middle of these. With it nobody gets rich by buying on one side and selling on the other,
 * because both sell for half of the price or less. What is left over from the division stays with the party, so that nothing is lost.
 */
export const RATE = 5;

const is = q => !!q && typeof q === 'object' && !Array.isArray(q),
  copy = q => (q === undefined ? undefined : JSON.parse(JSON.stringify(q))),
  same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null),
  num = q => typeof q === 'number' && Number.isFinite(q),
  clamp = (n, a, b) => Math.max(a, Math.min(b, n));

// ---------- spells
/** Every spell, prayer and cantrip of the pixel version, and what it is called here. */
export const SPELL = {
  ember: 'ember',
  spark: 'spark',
  rime: 'rime',
  dazzle: 'dazzle',
  missile: 'magicMissile',
  hands: 'burningHands',
  orb: 'chromaticOrb',
  bolt: 'lightningBolt',
  fireball: 'fireball',
  acid: 'acidArrow',
  ice: 'iceStorm',
  cone: 'coneOfCold',
  sleep: 'sleep',
  grease: 'grease',
  web: 'web',
  charm: 'charmPerson',
  slow: 'slow',
  mirror: 'mirrorImage',
  haste: 'haste',
  shield: 'shield',
  unseen: 'invisibility',
  stone: 'stoneskin',
  cure: 'cureLight',
  bless: 'bless',
  protect: 'protectionEvil',
  aid: 'aid',
  serious: 'cureSerious',
  prayer: 'prayer',
  command: 'command',
  hold: 'holdPerson',
  spirit: 'spiritualHammer',
  flames: 'flameStrike',
};
const THERE = Object.fromEntries(Object.entries(SPELL).map(([a, b]) => [b, a]));
/** What goes into the book of a mage who has fewer spells than somebody of that level should have, the most useful ones first. */
const BOOK = (
  'magicMissile sleep burningHands shield mirrorImage web acidArrow fireball haste lightningBolt stoneskin iceStorm coneOfCold slow ' +
  'chromaticOrb charmPerson grease invisibility chillTouch'
).split(' ');
const clericBook = () => Object.keys(SPELLS).filter(k => SPELLS[k].cls === 'cleric');
/** A choice of spells as a list, one of each before the second of any. */
const inTurn = memo => {
  const L = [],
    most = Math.max(0, ...Object.values(memo));
  for (let i = 0; i < most; i++) for (const k in memo) if (memo[k] > i) L.push(k);
  return L;
};
/** What somebody has memorised here, as far as the pixel version lets them choose it, and filled up to as much as they have there. */
function chosen(memo, book, level, n, spare) {
  const open = k => book.includes(k) && opensAt(k) <= level,
    L = inTurn(memo)
      .map(k => THERE[k])
      .filter(open)
      .slice(0, n),
    more = [...new Set([...spare, ...book])].filter(open);
  for (let i = 0; L.length < n && more.length; i++) L.push(more[i % more.length]);
  return L;
}
/** Fills the places that somebody has for spells: first with what they chose there, then with what they had here, then with whatever is in the book. */
function memorise(ch, want) {
  const st = derive(ch),
    had = inTurn(ch.memo || {}),
    known = [...new Set([...BOOK, ...ch.known])].filter(k => ch.known.includes(k)),
    memo = {};
  for (const mage of [true, false]) {
    if (!isA(ch, mage ? 'mage' : 'cleric')) continue;
    // Somebody of two classes has places for both kinds, in one list for each.
    (st.split?.[mage ? 'mage' : 'cleric'] || st.slots || []).forEach((n, i) => {
      const fit = k => SPELLS[k]?.lvl === i + 1 && (SPELLS[k].cls === 'mage') === mage && ch.known.includes(k),
        all = known.filter(fit),
        Q = [...want.filter(fit), ...had.filter(fit)];
      for (let q = 0; q < n && (Q.length || all.length); q++) {
        const k = Q.length ? Q.shift() : all[q % all.length];
        memo[k] = (memo[k] || 0) + 1;
      }
    });
  }
  ch.memo = memo;
}
/** What has been cast since the last rest, by the names of the pixel version. */
const spentOf = ch => {
  const o = {};
  for (const k in ch.memo || {}) {
    const n = ch.memo[k] - (ch.ready?.[k] ?? 0);
    if (n > 0 && THERE[k]) o[THERE[k]] = n;
  }
  return o;
};
const spend = (ch, spent = {}) => {
  ch.ready = { ...ch.memo };
  for (const k in spent) if (ch.ready[SPELL[k]] > 0) ch.ready[SPELL[k]] = Math.max(0, ch.ready[SPELL[k]] - spent[k]);
};

// ---------- people
/** The hair and the cloth of src/ui.js, by the names that both versions use for them. */
const HAIR = { black: '#17120f', 'dark brown': '#3a2618', brown: '#7a4a22', fair: '#b8863a', grey: '#a5a09a', red: '#7a3a1c' },
  CLOTH = {
    green: '#3e4a3a',
    blue: '#24375f',
    red: '#5a2a24',
    brown: '#4a4238',
    purple: '#3a2f52',
    black: '#26262a',
    pale: '#b3aa98',
  };
const nearest = (T, c) => {
  if (!/^#[0-9a-f]{6}$/i.test(c || '')) return undefined;
  const far = q => [1, 3, 5].reduce((n, i) => n + (parseInt(q.slice(i, i + 2), 16) - parseInt(c.slice(i, i + 2), 16)) ** 2, 0);
  return Object.keys(T).reduce((a, b) => (far(T[b]) < far(T[a]) ? b : a));
};
/** Some figures of the pixel version have a beard or wear the habit of a nun. The others could be anybody, and then the name decides, always in the same way. */
const FIGURE = { isaude: 'f', wren: 'f', brannoc: 'm', corvin: 'm', sunstaff: 'm' };
const sexOf = p => {
  const L = LOOKS[p.cls],
    n = [...p.name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return FIGURE[L[p.look % L.length].spr] || (n % 2 ? 'f' : 'm');
};
/** The look of the pixel version that suits somebody best: a figure that could be them. The colours are chosen on top of it. */
const figureOf = ch => {
  const L = LOOKS[ch.cls],
    i = L.findIndex(q => FIGURE[q.spr] === ch.sex);
  return i < 0 ? 0 : i;
};
/** The experience at which somebody has a level by the rules that they follow. */
const levelAt = (ch, level) => (level > 1 ? xpNext({ ...ch, level: level - 1 }) : 0);
/** The share of the way to the next level. */
const partHere = ch => {
  const a = levelAt(ch, ch.level),
    b = xpNext(ch);
  return Number.isFinite(b) && b > a ? clamp((ch.xp - a) / (b - a), 0, 1) : 0;
};
const maxHere = ch => Math.max(1, derive(ch).maxhp),
  maxThere = p => Math.max(stats(p).max, full(p).max);

/** What somebody is in the pixel version, without their things. `hp` is worked out last, because things can add to it. */
function toPixel(ch) {
  const level = Math.min(TOP_LEVEL, ch.level),
    next = level < TOP_LEVEL ? xpFor(ch.cls, level + 1) : null,
    from = xpFor(ch.cls, level),
    p = {
      name: ch.name,
      cls: ch.cls,
      race: ch.race,
      look: figureOf(ch),
      hair: nearest(HAIR, ch.look?.hair),
      cloth: nearest(CLOTH, ch.look?.cloth),
      wep: usual(ch.cls),
      ab: { ...ch.ab },
      level,
      xp: next ? Math.min(next - 1, Math.round(from + (ch.level > level ? 0 : partHere(ch)) * (next - from))) : from,
      rolls: ch.rolls.slice(0, level),
      hp: 1,
      talents: [...(ch.talents || [])],
      fresh: [...(ch.fresh || [])],
      points: pointsOf(ch),
      raise: raisesBy(level),
      raised: [],
      plus: { w: 0, a: 0 },
      finds: [],
      spells: [],
    };
  if (isA(ch, 'mage')) {
    p.cantrip = THERE[(ch.cant || []).find(k => THERE[k])] || 'ember';
    p.spells = chosen(ch.memo || {}, SPELLBOOK, level, slots(p), DEFAULT_SPELLS);
  }
  if (isA(ch, 'cleric')) p.prayers = chosen(ch.memo || {}, PRAYERBOOK, level, praying(p), ['cure', 'bless']);
  chooses(p);
  const T = ch.tale;
  if (T) p.tale = { id: T.id, at: T.at, ...(T.at ? { d: DOWN[T.lv] || 2 } : {}), due: 0, ...(T.end && { end: T.end }) };
  p.spent = spentOf(ch);
  if (ch.says) p.line = ch.says;
  p.trod = 1;
  return copy(p);
}
/** Where a place of somebody's own story is, when they are to look for it in the other version. */
const DOWN = { l1: 2, l2: 3, l3: 3, l4: 4, l5: 5 },
  UP = { 1: 'l1', 2: 'l1', 3: 'l2', 4: 'l2', 5: 'l5', 6: 'l5' };
/** A list with what came to `as` and without what went from it. */
const moved = (was = [], as = [], now = []) => [
  ...was.filter(k => !as.includes(k) || now.includes(k)),
  ...now.filter(k => !as.includes(k)),
];
/** Somebody who came from the pixel version, was `as` when they arrived, and is `now`, as they are to go back. `was` is what they were there. */
function goBack(was, as, now) {
  const p = copy(was);
  for (const k of ['name', 'look', 'hair', 'cloth', 'spells', 'prayers', 'cantrip', 'spent', 'tale'])
    if (!same(as[k], now[k])) p[k] = copy(now[k]);
  for (const k in p.ab) p.ab[k] += now.ab[k] - as.ab[k];
  if (now.level !== as.level || now.xp !== as.xp) Object.assign(p, { level: now.level, xp: now.xp });
  p.rolls = [...p.rolls, ...now.rolls.slice(p.rolls.length)].slice(0, p.level);
  for (const k of ['points', 'raise']) p[k] = Math.max(0, (p[k] || 0) + now[k] - as[k]);
  for (const k of ['talents', 'fresh']) p[k] = moved(p[k], as[k], now[k]);
  return p;
}

const SUIT = {
  fighter: ['scale', 'helm', 'shield'],
  paladin: ['scale', 'helm', 'shield'],
  ranger: ['studded'],
  cleric: ['scale', 'shield'],
  thief: ['leather'],
  mage: ['robe'],
};
/** The ordinary armour of a class, with what the smith of the pixel version has done to it. */
function suitOf(ch, n) {
  const i = SUIT[wears(ch.cls)].map(b => mk(b)).find(q => BASES[q.base].t === 'armor' && canUse(ch, q)) || mk('robe');
  if (n) better(i, n);
  return i;
}
/** Makes something better by `n`, as Bastien does it. */
function better(i, n) {
  i.plus = (i.plus || 0) + n;
  i.name = `${i.name.replace(/ \+\d+$/, '')} +${i.plus}`;
  i.value = (i.value || 0) + 240 * n;
}
/** A character here who has never been here before. Everything that the pixel version does not ask for gets the usual answer. */
function newcomer(p, W) {
  const sex = sexOf(p),
    ch = makeCharacter({
      name: p.name,
      race: p.race,
      cls: p.cls,
      sex,
      align: isA(p, 'paladin') ? 'Lawful Good' : 'Neutral Good',
      ab: p.ab,
      look: lookOf(p.cls, p.race, sex, { hair: HAIR[tintOf(p, 'hair')], cloth: CLOTH[tintOf(p, 'cloth')] }),
      maxHP: !!W.maxHP,
    });
  ch.ab = { ...p.ab };
  Object.assign(ch, { level: p.level, rolls: [...p.rolls], talents: [], fresh: [], equip: {}, alt: {} });
  if (W.measured) ch.measured = 1;
  const k = suggest(ch);
  for (const q of ['style', 'sworn', 'pts']) if (k[q]) ch[q] = k[q];
  if (isA(ch, 'mage')) ch.known = [...START_SPELLS.mage];
  if (isA(ch, 'cleric')) ch.known = [...new Set([...ch.known, ...clericBook()])];
  const cants = partsOf(ch.cls).flatMap(c => CANTS[c] || []);
  if (cants.length) ch.cant = cants;
  return ch;
}
/** Somebody as they were when they left, if that can be read, laid over somebody new, so that nothing is missing. */
function asBefore(p, W) {
  const O = p.own3d,
    ch = newcomer(p, W);
  if (!is(O?.ch) || !is(O.as) || O.ch.cls !== p.cls || O.ch.race !== p.race || !is(O.as.ab) || !num(O.ch.level)) return null;
  const was = copy(O.ch);
  for (const k of ['measured', 'style', 'sworn', 'pts', 'cant', 'talents', 'fresh']) if (was[k] === undefined) delete ch[k];
  for (const k in ch)
    if (
      was[k] === undefined ||
      (ch[k] !== null && was[k] !== null && (typeof was[k] !== typeof ch[k] || Array.isArray(was[k]) !== Array.isArray(ch[k])))
    )
      was[k] = ch[k];
  was.level = clamp(Math.round(was.level), 1, 10);
  was.rolls = was.rolls.filter(num);
  while (was.rolls.length < was.level) was.rolls.push(p.rolls[was.rolls.length] || 4);
  was.known = was.known.filter(k => Object.hasOwn(SPELLS, k));
  for (const k of ['memo', 'ready'])
    if (is(was[k])) for (const s in was[k]) if (!Object.hasOwn(SPELLS, s) || !num(was[k][s])) delete was[k][s];
  return Object.assign(was, { equip: {}, alt: {} });
}
/** Brings somebody up to what the pixel version says about them now. `as` is what it was told when they left, or null for somebody new. */
function bring(ch, p, as) {
  const old = as || { ab: p.ab, level: 0, xp: -1, talents: [], fresh: [], spells: null, prayers: null, cantrip: null, spent: null };
  if (!same(p.name, old.name)) ch.name = p.name;
  for (const k in ch.ab) ch.ab[k] = clamp(ch.ab[k] + p.ab[k] - (old.ab[k] ?? p.ab[k]), 1, 25);
  if (p.level > old.level || p.xp > old.xp) {
    const was = ch.level;
    // Nobody loses a level by the journey. The ninth and the tenth are only here, and wait for whoever has them.
    if (p.level >= ch.level || !as) {
      ch.level = p.level;
      const a = levelAt(ch, ch.level),
        b = xpNext(ch),
        at = Math.round(a + partOf(p) * ((Number.isFinite(b) ? b : a) - a));
      ch.xp = as && was === ch.level ? Math.max(ch.xp, at) : at;
    }
    for (let i = ch.rolls.length; i < ch.level; i++) ch.rolls.push(p.rolls[i]);
  }
  for (const k of ['talents', 'fresh']) {
    const L = moved(ch[k], old[k], p[k]);
    // A character of an older game may have no such list, and it need not get one for nothing.
    if (L.length || ch[k]) ch[k] = L;
  }
  if (as && !same(p.hair, old.hair) && HAIR[p.hair]) ch.look = { ...ch.look, hair: HAIR[p.hair] };
  if (as && !same(p.cloth, old.cloth) && CLOTH[p.cloth]) ch.look = { ...ch.look, cloth: CLOTH[p.cloth] };
  if (p.cantrip && p.cantrip !== old.cantrip && !ch.cant?.includes(SPELL[p.cantrip])) {
    const L = ch.cant || [],
      i = Math.max(
        0,
        L.findIndex(k => SPELLS[k]?.cls === 'mage'),
      );
    ch.cant = L.map((k, j) => (j === i ? SPELL[p.cantrip] : k));
  }
  const want = [...(p.spells || []), ...(p.prayers || [])].map(k => SPELL[k]);
  if (!same(p.spells, old.spells) || !same(p.prayers, old.prayers) || p.level > old.level) {
    if (isA(ch, 'mage')) {
      const add = want.filter(k => SPELLS[k].cls === 'mage' && !ch.known.includes(k)),
        most = Math.max(1, ...BOOK.filter(k => ch.level >= 2 * SPELLS[k].lvl - 1).map(k => SPELLS[k].lvl));
      ch.known = [...ch.known, ...new Set(add)];
      const mine = () => ch.known.filter(k => SPELLS[k].cls === 'mage' && SPELLS[k].lvl);
      for (const k of BOOK)
        if (mine().length < START_SPELLS.mage.length + ch.level - 1 && !ch.known.includes(k) && SPELLS[k].lvl <= most) ch.known.push(k);
    }
    if (isA(ch, 'mage', 'cleric')) {
      memorise(ch, want);
      spend(ch, p.spent);
    }
  } else if (!same(p.spent, old.spent) && isA(ch, 'mage', 'cleric')) spend(ch, p.spent);
  if (p.tale && !same(p.tale, old.tale))
    ch.tale = {
      ...(ch.tale?.id === p.tale.id && ch.tale),
      id: p.tale.id,
      at: p.tale.at,
      ...(p.tale.at && { lv: UP[p.tale.d] || 'l2' }),
      ...(p.tale.end && { end: p.tale.end }),
    };
}

// ---------- things
const HEAL = i => i.base === 'potion' && i.sub === 'heal';
/** The name that the pixel version has for any other potion, or undefined. */
const brewOf = i => (i?.base === 'potion' ? Object.keys(BREWS).find(k => BREWS[k].there === i.sub) : undefined);
/** How many of each other potion there are, in the words of the pixel version. */
const brewsOf = L => {
  const n = {};
  for (const i of L) if (brewOf(i)) n[brewOf(i)] = (n[brewOf(i)] || 0) + (i.qty || 1);
  return n;
};
/** The list of what waits here, with as many potions as the party still has. They lie where they lay, and bought ones join their own kind. */
function refill(T, brews, counted) {
  const left = { ...brews },
    out = [];
  for (const e of T) {
    const k = counted && e.item && brewOf(e.item);
    if (!k) {
      out.push(e);
      continue;
    }
    const n = Math.min(left[k] || 0, e.item.qty || 1);
    if (!n) continue;
    left[k] -= n;
    out.push({ ...e, item: n === (e.item.qty || 1) ? e.item : { ...e.item, qty: n } });
  }
  for (const k in left) {
    if (!left[k]) continue;
    const i = out.findIndex(e => e.item && brewOf(e.item) === k);
    if (i >= 0) out[i] = { ...out[i], item: { ...out[i].item, qty: (out[i].item.qty || 1) + left[k] } };
    else out.push({ item: potion(BREWS[k].there, left[k]), tid: null, in: 'pack', slot: 1e6, as: null });
  }
  return out;
}
/** Whether something out of a record can be used as an item at all. */
const sound = i =>
  is(i) &&
  typeof i.base === 'string' &&
  Object.hasOwn(BASES, i.base) &&
  typeof i.name === 'string' &&
  (i.plus === undefined || num(i.plus));
const tidy = i => ({
  ...i,
  ...(!is(i.props) && i.props !== undefined && { props: {} }),
  ...(!(num(i.qty) && i.qty > 0) && i.qty !== undefined && { qty: 1 }),
  ...(!num(i.value) && i.value !== undefined && { value: 0 }),
});
/** Something of the pixel version without the name of the improvement, and how good it is, to know the same thing again when the smith has had it. */
const kindOf = v => (typeof v === 'string' ? v.replace(/\+\d/, '+') : v.k),
  stepOf = v => (typeof v === 'string' ? (GEAR[v].rolled ? numberOf(v) : 0) : v.plus);
const alike = (a, b) => (typeof a === 'string' || typeof b === 'string' ? a === b : a.k === b.k && a.plus === b.plus);

/** Everything that the party has, with where it is: { item, tid, in: 'equip' | 'alt' | 'pack', slot }. */
const thingsOf = s => [
  ...s.party.flatMap(({ ch }) =>
    ['equip', 'alt'].flatMap(set =>
      Object.entries(ch[set] || {})
        .filter(([, i]) => i)
        .map(([slot, item]) => ({ item, tid: ch.tid, in: set, slot })),
    ),
  ),
  ...s.pack.map((item, slot) => ({ item, tid: null, in: 'pack', slot })),
];
const spot = e => (e.in === 'pack' ? 'pack' : [e.tid, e.in, e.slot].join());

/**
 * Hands out what the party has here in the pixel version. `P` are the people there, by their tid. Returns the list that says what was made of every
 * single thing, so that it is the same thing again when they come back. Something without a counterpart is on that list, and waits.
 */
function handOut(s, P, first) {
  const L = [],
    bags = Object.fromEntries(Object.keys(P).map(t => [t, { finds: [], pack: [] }])),
    into = (t, list, v, e, i = 1e6) => bags[t][list].push({ v, e, i });
  for (const t in P) Object.assign(P[t], { finds: [], pack: [] });
  const armed = {};
  for (const e of thingsOf(s).filter(q => !HEAL(q.item))) {
    const { home, ...item } = e.item,
      own = { item, tid: e.tid, in: e.in, slot: e.slot, as: null },
      p = P[e.tid],
      b = BASES[item.base],
      put = as => (own.as = as);
    L.push(own);
    const k = b.t === 'quest' ? null : keyOf(item, e.in === 'equip' ? p?.cls : undefined);
    if (home && home.put === spot(e) && P[home.t]) {
      const now = home.list === 'suit' ? null : k,
        v = now && alike(now, home.v) ? home.v : now;
      if (home.list === 'suit') {
        P[home.t].plus.a = item.plus || 0;
        put({ t: home.t, list: 'suit', v: { k: 'suit', plus: item.plus || 0 } });
        continue;
      }
      if (home.list === 'wep' && is(v)) {
        armed[home.t] = own;
        Object.assign(P[home.t], { wep: v.k, shot: v.shot || 0 });
        P[home.t].plus.w = v.plus;
        put({ t: home.t, list: 'wep', v });
        continue;
      }
      if (v && home.list !== 'wep') {
        if (home.list === 'finds' && GEAR[v].arm) armed[home.t] = own;
        into(home.t, home.list, v, own, home.i);
        continue;
      }
    }
    if (item.suit && !(item.plus > (item.suit - 1 || 0))) continue;
    if (p && e.in === 'equip' && b.t === 'armor' && (item.suit || !k || (is(k) && k.k === 'suit'))) {
      p.plus.a = Math.max(0, Math.round(item.plus || 0));
      put({ t: e.tid, list: 'suit', v: { k: 'suit', plus: p.plus.a } });
      continue;
    }
    if (!k) continue;
    const t = P[e.tid] ? e.tid : first,
      m = P[t];
    if (e.in === 'equip' && e.slot === 'main' && !armed[t]) {
      if (is(k) && mayUse(m.cls, k.k)) {
        armed[t] = own;
        Object.assign(m, { wep: k.k, shot: 0 });
        m.plus.w = k.plus;
        put({ t, list: 'wep', v: { k: k.k, plus: k.plus } });
        continue;
      }
      if (typeof k === 'string' && GEAR[k].arm && fits(k, m)) {
        armed[t] = own;
        into(t, 'finds', k, own);
        continue;
      }
    }
    into(t, e.in === 'equip' && typeof k === 'string' && !GEAR[k].arm ? 'finds' : 'pack', k, own);
  }
  for (const t in P) {
    const m = P[t],
      B = bags[t],
      rank = (a, b) => a.i - b.i;
    B.finds.sort(rank);
    const arm = B.finds.find(q => GEAR[q.v].arm);
    if (arm) {
      Object.assign(m, { wep: GEAR[arm.v].arm });
      m.plus.w = 0;
      if (arm.i === 1e6) m.shot = 0;
    } else if (!armed[t]) {
      // Nobody stands there with bare hands. It is lent, so to speak: it is gone again when they come back.
      Object.assign(m, { wep: usual(m.cls), shot: 0 });
      m.plus.w = 0;
      L.push({ item: null, tid: t, in: 'equip', slot: 'main', as: { t, list: 'wep', v: { k: m.wep, plus: 0 } } });
    }
    // What cannot be worn there is in the bag: a second pair of gloves, a shield beside a bow, or a robe on somebody who may not wear it.
    for (const q of B.finds) {
      const G = GEAR[q.v],
        full_ = m.finds.filter(g => placeOf(g) === placeOf(q.v)).length >= roomIn(placeOf(q.v)) || m.finds.includes(q.v);
      if (full_ || (G.hand && handsFull(m)) || (q.i === 1e6 && !G.arm && !fits(q.v, m))) B.pack.push(q);
      else {
        q.e.as = { t, list: 'finds', v: q.v };
        m.finds.push(q.v);
      }
    }
    for (const q of B.pack.sort(rank)) {
      q.e.as = { t, list: 'pack', v: q.v };
      m.pack.push(copy(q.v));
    }
    if (!m.pack.length) delete m.pack;
  }
  return L;
}
/** The things that the people of a record have, one by one: { t, list, i, v }. */
const listOf = R =>
  R.party.flatMap(p => [
    ...(p.finds.some(k => GEAR[k].arm) ? [] : [{ t: p.tid, list: 'wep', i: 0, v: { k: p.wep, plus: p.plus.w, shot: p.shot || 0 } }]),
    ...p.finds.map((v, i) => ({ t: p.tid, list: 'finds', i, v })),
    ...(p.finds.some(k => placeOf(k) === 'armour') ? [] : [{ t: p.tid, list: 'suit', i: 0, v: { k: 'suit', plus: p.plus.a } }]),
    ...(p.pack || []).map((v, i) => ({ t: p.tid, list: 'pack', i, v })),
  ]);
/** What a class wears when it has just come from the pixel version. It counts for nothing there, so it is marked, and never leaves. */
const lend = i => Object.assign(i, { suit: 1 + (i.plus || 0) });

/** Gives everybody here their things. `T` is the list of `handOut` from when they left, and `C` are the characters by their tid. Returns the pack. */
function handIn(R, T, C, isNew, had) {
  const things = listOf(R),
    L = T.filter(e => e.as || e.item).map(e => ({ ...e })),
    free = L.filter(e => e.as),
    match = [
      (q, e) => e.as.t === q.t && e.as.list === q.list && alike(e.as.v, q.v),
      (q, e) => e.as.t === q.t && e.as.list === q.list && kindOf(e.as.v) === kindOf(q.v) && stepOf(e.as.v) < stepOf(q.v),
      (q, e) => alike(e.as.v, q.v),
      (q, e) => kindOf(e.as.v) === kindOf(q.v) && stepOf(e.as.v) < stepOf(q.v),
    ];
  for (const ok of match)
    for (const q of things) {
      if (q.e) continue;
      const i = free.findIndex(e => ok(q, e));
      if (i >= 0) [q.e] = free.splice(i, 1);
    }
  const pack = [],
    late = [],
    stow = (item, slot = 1e6) => pack.push({ item, slot }),
    wear = (ch, set, slot, item) => {
      if (ch[set][slot]) return false;
      ch[set][slot] = item;
      return true;
    },
    // Exactly where it was.
    back = (e, item) => {
      const ch = C[e.tid];
      if (e.in === 'pack' || !ch) stow(item, e.in === 'pack' ? e.slot : 1e6);
      else if (!wear(ch, e.in, e.slot, item)) stow(item);
    };
  for (const e of L) if (!e.as) back(e, e.item);
  for (const q of things) {
    const { e } = q,
      step = e && !alike(e.as.v, q.v) ? stepOf(q.v) - stepOf(e.as.v) : 0;
    if (e && !e.item && !step) continue;
    let item = e?.item && copy(e.item);
    if (item && step) {
      if (item.pix && typeof q.v === 'string') item = { ...itemOf(q.v), id: item.id };
      else better(item, step);
    }
    if (q.list === 'suit') {
      const ch = C[q.t];
      // Somebody who has sold their armour here does not get another one each time that they travel.
      if (!item && ((!isNew[q.t] && !q.v.plus) || ch.equip.armor)) continue;
      item ||= isNew[q.t] ? lend(suitOf(ch, q.v.plus)) : suitOf(ch, q.v.plus);
    } else if (!item && q.list === 'wep' && !q.v.plus && had[q.t]?.equip.main) continue;
    item ||= typeof q.v === 'string' ? itemOf(q.v) : armOf(q.v);
    if (!item) continue;
    item.home = { t: q.t, list: q.list, i: q.i, v: q.v };
    if (e && e.as.t === q.t && e.as.list === q.list) back(e, item);
    else late.push({ q, item });
  }
  for (const { q, item } of late) {
    const ch = C[q.t],
      slot = BASES[item.base].slot;
    if (q.list === 'pack' || !slot || !canUse(ch, item)) {
      stow(item);
      continue;
    }
    // Something from there takes the place of what is ordinary here, and of nothing else that came from there.
    const at = slot === 'ring1' && ch.equip.ring1 ? 'ring2' : slot;
    if (ch.equip[at]?.home) {
      stow(item);
      continue;
    }
    const { E, back: out } = putOn(ch, item, at);
    ch.equip = E;
    for (const i of out) stow(i);
  }
  for (const t in C) if (isNew[t]) clothe(C[t]);
  for (const t in C)
    for (const set of ['equip', 'alt'])
      for (const slot in C[t][set]) if (C[t][set][slot]?.home) C[t][set][slot].home.put = [t, set, slot].join();
  pack.sort((a, b) => a.slot - b.slot);
  for (const { item } of pack) if (item.home) item.home.put = 'pack';
  return pack.map(q => q.item);
}
/** What somebody new here still lacks: a helm, a shield where a hand is free, and a second set of weapons. */
function clothe(ch) {
  // A weapon that their class cannot use here is in the pack, and nobody stands there with bare hands.
  if (!ch.equip.main) ch.equip.main = lend(armOf({ k: usual(ch.cls), plus: 0 }));
  const main = BASES[ch.equip.main.base],
    one = main.hands === 1 && !main.range;
  for (const b of SUIT[wears(ch.cls)]) {
    const i = lend(mk(b)),
      { slot, t } = BASES[b];
    if (ch.equip[slot] || !canUse(ch, i) || (t === 'shield' && !one)) continue;
    ch.equip[slot] = i;
  }
  const two = outfit(ch, suggest(ch)).two;
  ch.alt = {};
  for (const k in two) if (two[k] && canUse(ch, two[k]) && two[k].base !== ch.equip.main?.base) ch.alt[k] = lend(two[k]);
  if (!ch.alt.main) ch.alt = {};
}

// ---------- the story
/** The scenes of this version that the pixel version has as well, and how they are settled when that has happened there. */
const SCENE = {
  choir: ['choir', 'rest'],
  coffin: ['wick', 'later'],
  odo: ['odo', 'rest'],
  tomb: ['tomb', 'gave'],
  guard: ['watch', 'rest'],
  paymaster: ['paybook', 'closed'],
  tobin: ['apprentice', 'home'],
};
const OPEN = ['deal', 'ready', 'left', 'fight'];
/** A saved game as the parts of the game see it that only ask questions. */
const seen = s => ({
  flags: s.flags,
  px: !!STRENGTH[s.diffId],
  q: k => s.quests[k] || 0,
  flag: k => s.flags[k],
  deed: k => s.flags.sc?.[k],
  hasItem: k => s.pack.some(i => i.key === k),
  repute: Renown.repute,
});
/** What Vessen thinks of the party, counted like `S.fame` of the pixel version. The scales are alike: 4 more than a stranger is trusted in both. */
const fameOf = s => Renown.repute.call(seen(s)).reduce((n, r) => n + r[0], 0);
/** What the party has done, by the names of the pixel version. */
function flagsOf(s) {
  const g = seen(s),
    o = {};
  for (const k in s.flags.px || {}) if (s.flags.px[k] && lasting(k)) o[k] = 1;
  for (const k in DONE) if (DONE[k](g)) o[k] = 1;
  if (s.flags.founderShaken) o.knew = 1;
  if (s.flags.jem || !OPEN.includes(s.flags.sc?.wick ?? 'fight')) o.jem = 1;
  return o;
}
const usedOf = s => [
  ...Object.keys(s.flags.finds || {}),
  ...Object.keys(SCENE).filter(k => !OPEN.includes(s.flags.sc?.[SCENE[k][0]] ?? 'fight')),
  ...(!OPEN.includes(s.flags.sc?.cistern ?? 'fight') ? ['cistern'] : []),
  ...(s.quests.isaude >= 2 ? ['isaude'] : []),
];
/** The deepest level that the party has seen here, as a number. */
const deepIn = s => Math.max(0, ...Object.keys(s.levels).map(l => LEVELS[l]?.depth || 0));
/** The same place in the other version. Nobody comes past a boss who still stands: there the prior is on the second level, the abbot on the fourth and the bellfounder on the sixth. */
const downTo = (n, f) => (f.founder ? 6 : f.corvane ? (n > 5 ? 6 : 5) : f.prior ? (n > 3 ? 4 : 3) : Math.min(2, n));
/** And back. The prior is on the second level here, Old Marrow on the fourth, the abbot on the fifth and the bellfounder on the sixth. */
const upTo = (n, f) => (f.founder ? 6 : f.corvane ? Math.max(5, n) : f.prior ? clamp(n, 2, 4) : Math.min(2, n));

/** What a flag of the pixel version means for the journal here. Nothing is paid for it: that has been done where it happened. */
const quests = (s, k) => {
  const to = (id, n) => (s.quests[id] = Math.max(s.quests[id] || 0, n)),
    set = o => Object.assign(s.flags, o);
  ({
    odile: () => to('main', 1),
    prior: () => to('main', 3),
    corvane: () => (to('main', 6), set({ corvaneDead: 1, corvaneFought: 1 })),
    founder: () => (to('main', 7), set({ corvaneDead: 1, corvaneFought: 1, founderDead: 1, founderFought: 1 })),
    marrow: () => set({ marrowDead: 1 }),
    kind: () => set({ kind: 1 }),
    edda: () => to('tam', 1),
    tam: () => to('tam', 2),
    ringback: () => to('tam', 3),
    lamp: () => to('isaude', 1),
    // She has gone home by herself, and is in Vessen now.
    isaude: () => (to('isaude', 2), set({ isaudeMet: 1, isaudeNine: 1, isaudeIn: 1, isaudeTown: 1 })),
    isaudetold: () => to('isaude', 3),
    name: () => (to('ysolde', 2), set({ name: 1 })),
    written: () => (to('ysolde', 3), set({ name: 1 })),
    clappers: () => to('clappers', 1),
    clapperstold: () => to('clappers', 2),
    beds: () => to('beds', 1),
    bedstold: () => to('beds', 2),
    soldiers: () => to('soldiers', 1),
    toldsoldiers: () => to('soldiers', 2),
    mrspell: () => to('pell', 1),
    childtold: () => to('pell', 2),
    knew: () => set({ founderShaken: 1 }),
    wat: () => set({ read_l2_1: s.flags.read_l2_1 || 1 }),
    list: () => set({ read_l5_1: s.flags.read_l5_1 || 1 }),
    jem: () => set({ jem: 1, sc: { ...s.flags.sc, wick: s.flags.sc?.wick || 'later' } }),
    tobin: () => set({ sc: { ...s.flags.sc, apprentice: s.flags.sc?.apprentice || 'home' } }),
  })[k]?.();
};
/** A level that nobody has entered yet, as `enter` in game.js makes it. */
export const freshLevel = (seed, id) => ({ seed: seed + ORDER.indexOf(id) * 7717, props: {}, v: 13 });
const BOSSES = { prior: ['l2', 'prior'], corvane: ['l5', 'corvane'], founder: ['l6', 'founder'] };
/** Tells the story of the pixel version here, as far as it has gone on there. */
function catchUp(s, R, K, old) {
  const f = R.story.flags,
    had = flagsOf(s),
    sent = Array.isArray(K.flags) ? K.flags : [],
    fresh = Object.keys(f).filter(k => !had[k] && !sent.includes(k));
  if (fresh.length) s.flags.px = { ...s.flags.px };
  for (const k of fresh) {
    if (!/^boss\d$/.test(k)) s.flags.px[k] = 1;
    quests(s, k);
  }
  for (const id of R.story.used) {
    const [scene, how] = SCENE[id] || [];
    if (FINDS[id] && !s.flags.finds?.[id]) s.flags.finds = { ...s.flags.finds, [id]: 1 };
    if (scene && OPEN.includes(s.flags.sc?.[scene] ?? 'left')) s.flags.sc = { ...s.flags.sc, [scene]: how };
  }
  const tales = R.story.tales.filter(id => !s.flags.tales?.includes(id));
  if (tales.length) s.flags.tales = [...(s.flags.tales || []), ...tales];
  if (Object.keys(R.story.next).length || s.flags.next) s.flags.next = Object.keys(R.story.next).length ? { ...R.story.next } : null;
  // What the story needs has to be in the pack, and what it has used up must not be. It is no reward.
  const holds = k => s.pack.some(i => i.key === k),
    give = k => holds(k) || s.pack.push(named(k)),
    now = { ...had, ...f };
  if (fresh.includes('shoe') && !now.written) give('letter1');
  if (fresh.includes('tam') && !now.ringback) give('ringq');
  if (fresh.includes('ringback')) s.pack = s.pack.filter(i => i.key !== 'ringq');
  const got = { ...s.flags.had };
  if (fresh.includes('shoe')) got.letter1 = 1;
  if (fresh.length && Object.keys(got).length) s.flags.had = got;

  // The levels. Whoever has earned a place finds its lantern lit, and no boss gets up again.
  const deep = upTo(R.story.reach, now),
    // If the game that was left is gone, the whole way that had been explored has to be there again.
    on = !old || !num(K.reach) || R.story.reach > K.reach,
    way = old || !num(K.deep) ? deep : clamp(Math.round(K.deep), deep, 6);
  if (on)
    for (let n = 1; n <= way; n++) {
      const id = 'l' + n;
      if (s.levels[id]) continue;
      s.levels[id] = freshLevel(s.seed, id);
      if (n < 6) s.flags.lit = { ...s.flags.lit, [id]: 1 };
    }
  if (fresh.includes('marrow') && s.levels.l4?.foes) s.levels.l4.foes = s.levels.l4.foes.filter(q => q.m !== 'grummoch');
  const fallen = Object.keys(BOSSES).filter(k => fresh.includes(k));
  for (const k of fallen) {
    const [id, m] = BOSSES[k];
    for (const L of [s.levels[id], ...(k === 'corvane' ? [s.levels.l4] : [])])
      if (L?.foes) L.foes = L.foes.filter(q => q.m !== m && !(k === 'corvane' && (q.m === 'grummoch' || q.hold)) && k !== 'founder');
    if (s.flags.soon) s.flags.soon = s.flags.soon.filter(q => !q.startsWith(k + '_'));
  }
  if (fallen.length) {
    s.levels.l2 ||= freshLevel(s.seed, 'l2');
    s.levels.l2.props = { ...s.levels.l2.props, gate: 1 };
    s.pack = s.pack.filter(i => i.key !== 'aldouskey');
  }
  if (now.prior && s.quests.main < 4 && s.levels.l4) s.quests.main = 4;
}
/** Who no longer stands in a level that a party enters for the first time after it has been there in the pixel version. Called by `enter` in game.js. */
export function standing(g, id, spawns) {
  const dead = m =>
    (m === 'prior' && g.q('main') >= 3) ||
    (m === 'grummoch' && (g.flag('corvaneDead') || g.flag('marrowDead'))) ||
    (m === 'founder' && g.flag('founderDead'));
  return id === 'l6' && g.flag('founderDead') ? [] : spawns.filter(s => !dead(s.m) && !(id === 'l5' && s.hold && g.flag('corvaneFought')));
}
/** Marks what lies on such a level and has been found in the other version. */
export function taken(g, props, L) {
  props.forEach((p, i) => {
    if (p.give && g.flags.had?.[p.give]) L.props[i] = 1;
  });
}

// ---------- on the way out
/** Why the party cannot leave for the pixel version now, or ''. */
export function mayLeave(g) {
  if (!g?.party?.length) return 'There is no party yet.';
  if (g.flags.ended || g.flags.ending) return 'The story of this party is over.';
  if (g.levelId !== 'town') return 'The party can only leave from Vessen.';
  // What is lent for the practice fight must not travel, and its quiet moments are no fight.
  if (g.inFight || g.turns || g.drill) return 'Finish the fight first.';
  if (g.over || !g.hero.up) return `${g.hero.name} cannot travel now.`;
  if (g.camping || g.intro) return 'Finish what you are doing first.';
  return '';
}
const TOUGH = { merciful: GENTLE, standard: ORDINARY, grim: STRONGER };
/** Whatever a new game would need if this one is lost. */
const WORLD = 'seed diffId mode flags quests hints lore stats found shops time companions'.split(' ');
/** Leaves with the party: returns the record, and writes into the game which journey it is and who is who. Doing it twice changes nothing. */
export function depart(g) {
  g.journey ||= `d${(g.seed >>> 0).toString(36)}-${Date.now().toString(36)}`;
  for (const a of g.party) a.ch.tid ||= 'd-' + String(a.cid || 'hero').replace(/[^\w-]/g, '');
  const s = copy({
      party: g.party.map(a => ({ cid: a.cid, ch: a.ch, hp: a.hp, dead: a.dead })),
      pack: g.pack,
      flags: g.flags,
      quests: g.quests,
      levels: Object.fromEntries(Object.keys(g.levels).map(k => [k, 1])),
      seed: g.seed,
      diffId: g.diffId,
      mode: g.mode,
      hints: g.hints,
      lore: g.lore,
      stats: g.stats,
      found: [...g.found],
      shops: g.shops,
      time: g.time,
      companions: Object.fromEntries(Object.entries(g.companions).filter(([id]) => !g.party.some(a => a.cid === id))),
    }),
    kept = g.kept || {},
    P = {};
  for (const [i, a] of s.party.entries()) {
    const { ch } = a,
      now = toPixel(ch),
      O = ch.ownPixel;
    a.now = now;
    const p = O ? goBack(O.was, O.as, now) : now;
    Object.assign(p, { tid: ch.tid, plus: { ...p.plus } });
    // Somebody who has been away and has rested since has a full quiver again.
    if (O && g.flags.trips !== kept.trips && !Object.keys(now.spent).length) {
      p.spent = {};
      for (const k of ['shot', 'low']) delete p[k];
    }
    if (!i) p.id = 'm1';
    P[ch.tid] = p;
  }
  const things = handOut(s, P, s.party[0].ch.tid);
  for (const a of s.party) {
    const { ch } = a,
      p = P[ch.tid],
      O = ch.ownPixel,
      max = maxThere(p),
      share = a.dead ? 0 : clamp(a.hp / maxHere(ch), 0, 1);
    p.hp = O && Math.abs(share - O.share) < 1e-9 && max === O.max ? O.was.hp : clamp(Math.round(share * max), 1, max);
  }
  // An empty bag and no bag are the same thing, and so are no shots used and nothing written down about it.
  for (const { ch } of s.party) {
    const p = P[ch.tid],
      was = ch.ownPixel?.was;
    if (was?.pack) p.pack ||= [];
    if (!p.shot && was?.shot === undefined) delete p.shot;
  }
  const people = s.party.map(a => P[a.ch.tid]);
  // They stand in the order that they had there, and whoever is new comes last.
  if (Array.isArray(kept.order)) {
    const at = p => (kept.order.includes(p.tid) ? kept.order.indexOf(p.tid) : 9);
    people.sort((a, b) => at(a) - at(b));
  }
  const flags = flagsOf(s),
    deep = deepIn(s),
    heal = s.pack.filter(HEAL);
  let reach = reachOf(flags, downTo(deep, flags));
  if (num(kept.deep) && deep <= kept.deep && num(kept.pixel?.reach) && reach <= reachOf(flags, kept.pixel.reach))
    reach = reachOf(flags, kept.pixel.reach);
  // Read once, so that what comes back can be compared with exactly this.
  const R = read({
    v: 1,
    from: '3d',
    journey: g.journey,
    when: Date.now(),
    tough: STRENGTH[g.diffId]?.tough ?? TOUGH[g.diffId] ?? ORDINARY,
    party: people,
    gold: Math.floor(g.goldN / RATE),
    potions: heal.reduce((n, i) => n + (i.qty || 1), 0),
    brews: brewsOf(s.pack),
    story: { flags, used: usedOf(s), tales: s.flags.tales || [], reach, fame: fameOf(s), next: s.flags.next || {} },
    kept: {},
  });
  if (!R) return null;
  for (const [i, a] of s.party.entries()) {
    const p = R.party.find(q => q.tid === a.ch.tid),
      as = copy(p),
      { equip, alt, ownPixel, ...ch } = a.ch;
    void [equip, alt, ownPixel];
    p.own3d = { ch, cid: a.cid || null, i, hp: a.hp, dead: a.dead ? 1 : 0, max: maxThere(p), as };
  }
  const world = {};
  for (const k of WORLD) world[k] = s[k];
  R.kept = {
    '3d': {
      world,
      things,
      brewed: 1,
      heal: heal[0] || null,
      rest: g.goldN % RATE,
      reach: R.story.reach,
      deep,
      flags: Object.keys(R.story.flags),
    },
    ...(kept.pixel && { pixel: copy(kept.pixel) }),
  };
  return read(R);
}

// ---------- on the way in
/** A new game of this version for a party that has never been here. */
function newWorld(R) {
  const seed = [...R.journey].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 11) % 1e9;
  return {
    seed,
    diffId: Object.keys(STRENGTH).find(k => STRENGTH[k].tough === R.tough),
    mode: 'turns',
    flags: { lit: { town: 1 } },
    quests: { main: 0, tam: 0, isaude: 0, iron: 0, ysolde: 0 },
    hints: {},
    lore: {},
    stats: { kills: 0, start: Date.now() },
    found: [],
    shops: {},
    time: 0,
    companions: {},
  };
}
/** Whether what the record says about the world of this version can be used as one. */
const usable = W =>
  is(W) &&
  num(W.seed) &&
  (Object.hasOwn(TOUGH, W.diffId) || Object.hasOwn(STRENGTH, W.diffId)) &&
  ['flags', 'quests', 'hints', 'lore', 'stats', 'shops', 'companions'].every(k => is(W[k])) &&
  Object.values(W.quests).every(num) &&
  Object.values(W.companions).every(c => is(c) && is(c.ch) && !!CLASSES[c.ch.cls] && !!RACES[c.ch.race] && is(c.ch.equip)) &&
  (!W.flags.lit || is(W.flags.lit)) &&
  Array.isArray(W.found) &&
  W.found.every(k => typeof k === 'string');

/**
 * Arrives with the party of a record. `save` is the saved game of the same journey, or null, and it is not changed. Returns a saved game in the form of
 * `Game.save`, in Vessen with nothing going on, or null for a record that is of no use.
 */
export function settle(record, save = null) {
  const R = read(record);
  if (!R) return null;
  try {
    return arrive(R, save);
  } catch {
    // What this version once kept for itself has been damaged. The people and the story are still sound.
    for (const p of R.party) delete p.own3d;
    delete R.kept['3d'];
    try {
      return arrive(R, save);
    } catch {
      try {
        return arrive(R, null);
      } catch {
        return null;
      }
    }
  }
}
function arrive(R, save) {
  const K = is(R.kept['3d']) ? R.kept['3d'] : {},
    old = save ? copy(save) : null,
    world = old || (usable(K.world) ? copy(K.world) : newWorld(R)),
    s = { v: 1, when: Date.now(), levels: {}, ...world, companions: { ...world.companions }, party: [], pack: [] },
    W = { measured: !!STRENGTH[s.diffId], maxHP: s.diffId === 'merciful' },
    C = {},
    isNew = {},
    had = {},
    home = R.party.map(p => {
      const ch = asBefore(p, W),
        known = ch || newcomer(p, W);
      known.tid = p.tid;
      delete known.ownPixel;
      isNew[p.tid] = !ch;
      C[p.tid] = known;
      return { p, ch: known, O: ch ? p.own3d : null };
    });
  const everybody = [...(old?.party || []), ...Object.entries(s.companions).map(([cid, c]) => ({ ...c, cid }))];
  // The rules of a world count for everybody who comes into it.
  for (const { p, ch, O } of home) {
    if (O && !!ch.measured !== W.measured) {
      if (W.measured) ch.measured = 1;
      else delete ch.measured;
      if (W.measured) ch.level = Math.min(TOP_LEVEL, ch.level);
      ch.xp = 0;
      O.as.xp = -1;
    }
    bring(ch, p, O?.as);
    ch.maxHP = W.maxHP;
  }
  const T = (Array.isArray(K.things) ? K.things : [])
    .filter(e => is(e) && (e.item === null || sound(e.item)) && ['equip', 'alt', 'pack'].includes(e.in))
    .filter(e => !e.as || (is(e.as) && (typeof e.as.v === 'string' ? Object.hasOwn(GEAR, e.as.v) : is(e.as.v) && num(e.as.v.plus))))
    .map(e => ({ ...e, item: e.item && tidy(e.item) }));
  // Somebody who was let go in the pixel version waits at the inn, in the clothes that only exist here. What is ordinary there went along, and is dealt with below.
  const gone = everybody.filter(a => a.ch && !home.some(q => q.p.tid === a.ch.tid || (q.O?.cid && q.O.cid === a.cid)));
  for (const a of old?.party || []) {
    if (!gone.includes(a) || !a.cid) continue;
    const mine = T.filter(e => e.tid === a.ch.tid && !e.as && e.in !== 'pack');
    if (T.some(e => e.tid === a.ch.tid)) {
      a.ch.equip = {};
      a.ch.alt = {};
      for (const e of mine) a.ch[e.in][e.slot] = e.item;
    }
    s.companions[a.cid] = { ch: a.ch, ...(a.dead && { dead: a.dead }) };
    if (!a.ch.hired) Object.assign(s.flags, { [a.cid + 'Town']: 1, [a.cid + 'In']: 1 });
  }
  const stay = T.filter(e => !(e.tid && !e.as && gone.some(a => a.ch.tid === e.tid)));
  // Somebody who comes back after a while at the inn has what they had there.
  for (const { p, ch, O } of home) {
    if (!O || T.some(e => e.tid === p.tid)) continue;
    const a = everybody.find(q => q.ch?.tid === p.tid);
    if (!a) continue;
    had[p.tid] = a.ch;
    Object.assign(ch, { equip: copy(a.ch.equip) || {}, alt: copy(a.ch.alt) || {} });
  }
  // Before version 4.130.0 the pixel version knew nothing of the other potions, so none of them can have been drunk there.
  s.pack = handIn(R, refill(stay, R.brews, K.brewed), C, isNew, had);
  const heal = R.potions > 0 && Object.assign(sound(K.heal) && HEAL(K.heal) ? tidy(K.heal) : potion('heal'), { qty: R.potions });
  if (heal) s.pack.unshift(heal);
  if (!old && !usable(K.world)) s.pack.push(scroll('recall', SPELLS));
  s.gold = R.gold * RATE + (num(K.rest) ? clamp(Math.floor(K.rest), 0, RATE - 1) : 0);

  // Whoever leads the party there is the hero here, and the others stand as they stood here.
  const lead = home.find(q => q.p.id === 'm1') || home[0],
    at = q => (q === lead ? -1 : num(q.O?.i) ? q.O.i : 9);
  for (const q of [...home].sort((a, b) => at(a) - at(b))) {
    const { p, ch, O } = q,
      cid = q === lead ? undefined : (typeof O?.cid === 'string' && O.cid) || 'r' + p.tid;
    if (cid && !(O && !ch.hired)) {
      ch.hired = 1;
      if (!O) Object.assign(ch, { paid: 0, since: -1, ...(p.line && { says: p.line }) });
    }
    for (const id of Object.keys(s.companions)) if (id === cid || s.companions[id].ch.tid === p.tid) delete s.companions[id];
    if (cid) s.companions[cid] = { ch };
    const max = maxHere(ch),
      there = maxThere(p),
      still = O && p.hp === O.as.hp && there === O.max && num(O.hp),
      dead = !!(still && O.dead && p.xp === O.as.xp && cid),
      hp = still ? (dead ? O.hp : clamp(O.hp, 1, max)) : clamp(Math.round((p.hp / there) * max), 1, max),
      { own3d, part, ...was } = p;
    void [own3d, part];
    ch.ownPixel = { was, as: toPixel(ch), share: dead ? 0 : clamp(hp / max, 0, 1), max: there };
    s.party.push({ cid, ch, hp, dead });
  }
  catchUp(s, R, K, old);
  for (const i of [...s.pack, ...s.party.flatMap(a => Object.values(a.ch.equip))])
    if (i?.key && !i.quest && !s.found.includes(i.key)) s.found.push(i.key);
  const esteem = R.story.fame - fameOf({ ...s, flags: { ...s.flags, esteem: 0 } });
  if (esteem) s.flags.esteem = esteem;
  else delete s.flags.esteem;
  const h = s.party[0].ch;
  s.journey = R.journey;
  s.kept = {
    order: R.party.map(p => p.tid),
    deep: deepIn(s),
    trips: s.flags.trips,
    ...(R.kept.pixel && { pixel: R.kept.pixel }),
  };
  Object.assign(s, { name: h.name, cls: h.cls, level: h.level, place: LEVELS.town.n, levelId: 'town', pos: start() });
  if (s.levels.town) delete s.levels.town.foes;
  return copy(s);
}
/** Where a game begins in Vessen: by the well, where Odile stands. `enter` in game.js looks for the nearest free place. */
const start = () => ({ x: 36.5, z: 44.5 });

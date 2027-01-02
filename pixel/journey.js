// One party in both versions of the game. The people travel, and every version keeps the world that it has made. What travels is a record: plain data in
// the words of the pixel version, so that this file has nothing to translate. src/journey.js does that for the 3D version.
//
//   { v, from, journey, when, tough, party, gold, potions, brews, story, kept }
//
// `journey` is the same in both games of one party. Everybody has a `tid`, which never changes, and `own3d`: whatever only the 3D version knows about
// them. `kept` holds the rest of what one version cannot use, by the name of the version, until the party is back there.
import { CLASSES, RACES, TOP_LEVEL, xpFor, raisesBy, slots, praying, chooses } from './party.js';
import { sexOf } from './art-people.js';
import { GEAR, SPELLBOOK, PRAYERBOOK, CANTRIPS, opensAt, placeOf, roomIn } from './rules.js';
import { WEAPONS, mayUse, usual } from './weapons.js';
import { TALENTS } from './talents.js';
import { TALES } from './tales.js';
import { EVENTS, BOSS } from './story.js';
import { STRENGTHS, ORDINARY } from './danger.js';
import { coresOf } from './late.js';
import { check } from './check.js';
import { brewsIn } from './brews.js';
import { share } from './goods.js';
import { newGame, levelAt, maxOf, restock, settled, DEEPEST } from './saga.js';

/** What a file with a party in it is called for `pack` in keep.js. */
export const PARTY = 'party';
/** Where the party waits in this browser between the two versions. */
export const STORE = 'ninthbell.party';

const is = q => !!q && typeof q === 'object' && !Array.isArray(q),
  copy = q => JSON.parse(JSON.stringify(q)),
  num = q => typeof q === 'number' && Number.isFinite(q),
  has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k),
  within = (n, a, b) => Math.max(a, Math.min(b, Math.round(n))),
  NAME = /^[\w-]{1,60}$/;

// ---------- a record from anybody
/** Text as it may be shown on a page, the same as `plain` in keep.js does it. */
const text = (s, most = 4000) => s.replace(/[<>]/g, '').replace(/"/g, '”').slice(0, most);
/** Thrown for a record that is of no use. */
class Bad extends Error {}
const bad = () => {
  throw new Bad();
};
/**
 * What the other version has packed for itself. Nobody here can judge it, so it is only made harmless: plain data, no names that JavaScript itself
 * looks for, not too deep, and not endless.
 */
function parcel(q, room = { n: 200000 }, deep = 0) {
  if (--room.n < 0 || deep > 24) bad();
  if (typeof q === 'string') return text(q);
  if (q === null || typeof q === 'boolean') return q;
  if (typeof q === 'number') return Number.isFinite(q) ? q : 0;
  if (Array.isArray(q)) return [...q].map(v => parcel(v, room, deep + 1));
  if (typeof q !== 'object') return null;
  const o = {};
  for (const [k, v] of Object.entries(q)) if (!(k in Object.prototype) && v !== undefined) o[text(k, 200)] = parcel(v, room, deep + 1);
  return o;
}
const words = (L, ok, most = 400) => (Array.isArray(L) ? L.filter(k => typeof k === 'string' && ok(k)).slice(0, most) : []);
/** Something that somebody carries: a find by its key, or an ordinary weapon. */
const thing = q =>
  has(GEAR, q)
    ? q
    : is(q) && has(WEAPONS, q.k) && num(q.plus)
      ? { k: q.k, plus: within(q.plus, 0, 9), ...(num(q.shot) && { shot: within(q.shot, 0, 99) }) }
      : null;
const counts = (o, ok) =>
  Object.fromEntries(
    Object.entries(is(o) ? o : {})
      .filter(([k, n]) => ok(k) && num(n))
      .map(([k, n]) => [k, within(n, 0, 99)]),
  );
const talent = k => has(TALENTS, k);

/** Somebody from a record, with everything that is not known left out. Whoever has no class, race or scores spoils the whole record. */
function person(q) {
  if (!is(q) || !has(CLASSES, q.cls) || !has(RACES, q.race) || !is(q.ab) || !num(q.level) || !num(q.xp) || !num(q.hp)) bad();
  if (typeof q.tid !== 'string' || !NAME.test(q.tid)) bad();
  const level = within(q.level, 1, TOP_LEVEL),
    { cls } = q,
    hd = CLASSES[cls].hd,
    m = {};
  if (typeof q.id === 'string' && NAME.test(q.id)) m.id = q.id;
  m.tid = q.tid;
  m.name = (typeof q.name === 'string' && text(q.name, 40).trim()) || CLASSES[cls].name;
  Object.assign(m, { cls, race: q.race, look: num(q.look) ? within(q.look, 0, 99) : 0 });
  m.sex = sexOf({ ...m, sex: q.sex });
  for (const k of ['hair', 'cloth', 'lean']) if (typeof q[k] === 'string') m[k] = text(q[k], 30);
  m.wep = has(WEAPONS, q.wep) && mayUse(cls, q.wep) ? q.wep : usual(cls);
  m.ab = {};
  for (const k of ['str', 'dex', 'con', 'int', 'wis', 'cha']) m.ab[k] = num(q.ab[k]) ? within(q.ab[k], 1, 25) : bad();
  const top = level < TOP_LEVEL ? xpFor(cls, level + 1) - 1 : 1e7;
  Object.assign(m, { level, xp: Math.max(xpFor(cls, level), Math.min(top, Math.round(q.xp))) });
  m.rolls = (Array.isArray(q.rolls) ? q.rolls : [])
    .filter(num)
    .slice(0, level)
    .map(n => within(n, 1, 12));
  while (m.rolls.length < level) m.rolls.push(m.rolls.length ? Math.ceil(hd / 2) + 1 : hd);
  m.hp = q.hp;
  m.talents = [...new Set(words(q.talents, talent, 40))];
  m.fresh = words(q.fresh, k => m.talents.includes(k));
  m.points = num(q.points) ? within(q.points, 0, 20) : 0;
  m.raise = num(q.raise) ? within(q.raise, 0, raisesBy(TOP_LEVEL) + 3) : 0;
  m.raised = words(q.raised, k => has(m.ab, k), 20);
  m.plus = { w: num(q.plus?.w) ? within(q.plus.w, 0, 9) : 0, a: num(q.plus?.a) ? within(q.plus.a, 0, 9) : 0 };
  m.pack = Array.isArray(q.pack) ? q.pack.slice(0, 400).map(thing).filter(Boolean) : null;
  m.finds = [];
  for (const k of words(q.finds, k => has(GEAR, k), 40))
    if (!m.finds.includes(k) && m.finds.filter(g => placeOf(g) === placeOf(k)).length < roomIn(placeOf(k))) m.finds.push(k);
    else (m.pack ||= []).push(k);
  const arm = m.finds.find(k => GEAR[k].arm);
  if (arm && mayUse(cls, GEAR[arm].arm)) {
    m.wep = GEAR[arm].arm;
    m.plus.w = 0;
  } else if (arm) {
    m.finds = m.finds.filter(k => k !== arm);
    (m.pack ||= []).push(arm);
  }
  if (!m.pack) delete m.pack;
  const open = B => k => B.includes(k) && opensAt(k) <= level;
  m.spells = words(q.spells, open(SPELLBOOK), slots(m));
  if (typeof q.cantrip === 'string' && CANTRIPS.includes(q.cantrip)) m.cantrip = q.cantrip;
  if (Array.isArray(q.prayers)) m.prayers = words(q.prayers, open(PRAYERBOOK), praying(m));
  chooses(m);
  const cores = Object.keys(coresOf(m));
  for (const k of ['core', 'core2']) if (cores.includes(q[k])) m[k] = q[k];
  for (const k of ['shot', 'trod', 'traded', 'fee', 'since', 'paid', 'asks']) if (num(q[k])) m[k] = within(q[k], -1, 1e6);
  if (is(q.low)) m.low = counts(q.low, k => has(GEAR, k));
  if (is(q.spent)) m.spent = counts(q.spent, k => /^\w{1,30}$/.test(k) && !(k in Object.prototype));
  if (typeof q.line === 'string') m.line = text(q.line, 600);
  if (is(q.tale) && has(TALES, q.tale.id) && [0, 1, 2, 3].includes(q.tale.at)) {
    const T = q.tale;
    m.tale = { id: T.id, at: T.at };
    if (num(T.d)) m.tale.d = within(T.d, 1, DEEPEST);
    if (num(T.due)) m.tale.due = within(T.due, 0, 1e6);
    if (typeof T.end === 'string' && has(TALES[T.id].after, T.end)) m.tale.end = T.end;
    // Somebody who looks for a place has to know where, and somebody who has found it has to know how it ended.
    if ((T.at === 1 && !m.tale.d) || (T.at === 2 && !m.tale.end)) m.tale = { id: T.id, at: 0, due: 0 };
  }
  m.hp = within(m.hp, 1, maxOf(m));
  m.part = partOf(m);
  if (is(q.own3d)) m.own3d = parcel(q.own3d);
  return m;
}
const mark = k => /^\w{1,40}$/.test(k) && !(k in Object.prototype);
function tell(q) {
  if (!is(q)) bad();
  const flags = {};
  for (const k of Object.keys(is(q.flags) ? q.flags : {}).slice(0, 400)) if (mark(k) && q.flags[k]) flags[k] = 1;
  const next = {};
  for (const k of ['blessed', 'casts', 'dread']) if (num(q.next?.[k]) && q.next[k] > 0) next[k] = within(q.next[k], 1, 9);
  return {
    flags,
    used: words(q.used, k => has(EVENTS, k)),
    tales: words(q.tales, k => has(TALES, k)),
    reach: num(q.reach) ? within(q.reach, 0, DEEPEST) : 0,
    fame: num(q.fame) ? within(q.fame, -99, 99) : 0,
    next,
  };
}
/** A record that can be trusted, from a text or an object that may come from anybody, or null. It never throws. */
export function read(value) {
  try {
    const q = typeof value === 'string' ? JSON.parse(value) : value;
    if (!is(q) || q.v !== 1 || !['pixel', '3d'].includes(q.from) || typeof q.journey !== 'string' || !NAME.test(q.journey)) return null;
    if (!Array.isArray(q.party) || !q.party.length || q.party.length > 4 || !num(q.gold) || !num(q.potions)) return null;
    const party = [...q.party].map(person);
    if (new Set(party.map(m => m.tid)).size < party.length) return null;
    const ids = party.map(m => m.id).filter(Boolean);
    if (new Set(ids).size < ids.length) return null;
    const kept = {};
    for (const k of ['pixel', '3d']) if (is(q.kept?.[k])) kept[k] = parcel(q.kept[k]);
    return {
      v: 1,
      from: q.from,
      journey: q.journey,
      when: num(q.when) ? q.when : 0,
      tough: STRENGTHS.some(s => s.k === q.tough) ? q.tough : ORDINARY,
      party,
      gold: within(q.gold, 0, 1e9),
      potions: within(q.potions, 0, 1e6),
      brews: brewsIn(q.brews),
      story: tell(q.story),
      kept,
    };
  } catch {
    return null;
  }
}

// ---------- on the way out
/** How much of the way to the next level somebody has behind them, from 0 to 1. */
export function partOf(m) {
  const a = xpFor(m.cls, m.level),
    b = xpFor(m.cls, m.level + 1);
  return b ? Math.max(0, Math.min(1, (m.xp - a) / (b - a))) : 0;
}
/** Which talks are over with the visit in which they happen. Nobody takes these along. */
const PASSING = ['pellno', 'lesson', 'drill'];
export const lasting = k => !PASSING.includes(k) && !k.startsWith('end_');
const over = S => S.stage === 'done' || Object.keys(S.flags || {}).some(k => k.startsWith('end_'));
/** Why the party cannot leave for the other version now, or ''. */
export function mayLeave(S) {
  if (!S?.party?.length) return 'There is no party yet.';
  if (over(S)) return 'The story of this party is over.';
  if (S.depth) return 'The party can only leave from Vessen.';
  if (S.drill || S.fight) return 'Finish the fight first.';
  if (S.stage !== 'town')
    return 'Your party can only leave from the street of Vessen. Finish what you are doing in town first, or go without them.';
  return '';
}
/** The parts of a game that the 3D version has no use for, but which a new game would need if this one is lost. */
const WORLD = 'seed grim tough camps smith visit told heard parts tally losses extra seen tales trees past help'.split(' ');
/** Which level of this version the party has earned. A boss who has fallen opens the way below him. */
export const reachOf = (flags, deepest) => Math.max(deepest || 0, flags.founder ? 6 : flags.corvane ? 5 : flags.prior ? 3 : 0);
/** The events that are over and done with, wherever they lie. */
const usedIn = S => [
  ...new Set([
    ...(S.kept?.used || []),
    ...Object.values(S.levels || {}).flatMap(L => (L?.things || []).filter(t => t.used && has(EVENTS, t.event)).map(t => t.event)),
  ]),
];
/** Leaves with the party: returns the record, and writes into the game which journey it is and who is who. Doing it twice changes nothing. */
export function depart(S) {
  S.journey ||= `j${(S.seed >>> 0).toString(36)}-${Date.now().toString(36)}`;
  for (const m of S.party) m.tid ||= 'p-' + m.id;
  const flags = Object.fromEntries(
      Object.keys(S.flags)
        .filter(k => S.flags[k] && lasting(k))
        .map(k => [k, 1]),
    ),
    reach = reachOf(flags, S.deepest),
    world = {};
  for (const k of WORLD) if (S[k] !== undefined) world[k] = S[k];
  const kept = { pixel: { world, reach } };
  if (S.kept?.['3d']) kept['3d'] = S.kept['3d'];
  return read(
    copy({
      v: 1,
      from: 'pixel',
      journey: S.journey,
      when: Date.now(),
      tough: S.tough ?? ORDINARY,
      party: S.party,
      gold: S.gold,
      potions: S.potions,
      brews: S.brews,
      story: {
        flags,
        used: usedIn(S),
        tales: (S.told || []).filter(k => k.startsWith('tale:')).map(k => k.slice(5)),
        reach,
        fame: S.fame || 0,
        next: S.next || {},
      },
      kept,
    }),
  );
}

// ---------- on the way in
/** A new game around the party, with whatever is left of one that this party has played before. */
function anew(R, hero, seed) {
  const W = R.kept.pixel?.world,
    make = () => {
      const S = newGame(seed >>> 0, copy(hero));
      return Object.assign(S, { tough: R.tough, stage: 'town' });
    };
  if (!is(W)) return make();
  const S = make();
  // Every number in it counts something, so a wild one is left out and not only a wrong one.
  for (const k of WORLD) if (has(W, k) && !(num(W[k]) && (W[k] < 0 || W[k] > 2 ** 32))) S[k] = copy(W[k]);
  if (num(S.seed)) S.s = S.seed >>> 0;
  // The world of a record that somebody has changed may be nonsense.
  try {
    return is(S.tally) && Array.isArray(S.told) && is(S.heard) && check(S) ? S : make();
  } catch {
    return make();
  }
}
/** Nothing is going on, and the party stands in Vessen. The game that is waiting may have been played on since the party left it, and may be anywhere. */
function home(S) {
  Object.assign(S, { stage: 'town', depth: 0, pos: null, enc: null, fight: null, talk: null, offers: [], says: '' });
  for (const k of ['drill', 'deals', 'haul', 'rises', 'rose', 'gain', 'opened', 'left', 'first', 'anew', 'bag', 'aims']) delete S[k];
}
/** What happened in the other version has happened here as well: no boss gets up again, and nobody is met for the first time twice. */
function catchUp(S) {
  for (const id in BOSS) {
    const d = BOSS[id].depth;
    if (!S.flags[id] && !S.flags['boss' + d]) continue;
    // One may be missing, if the party left a game that went on without it to the very end of a fight.
    S.flags[id] = S.flags['boss' + d] = 1;
    if (!S.told.includes(id)) S.told.push(id);
  }
  for (const d in S.levels) settled(S, S.levels[d]);
}
/**
 * Arrives with the party of a record, in the game `S` of the same journey, or in a new one made from `seed`. Returns the game, in Vessen with nothing
 * going on, or null for a record that is of no use. `S` itself is not changed.
 */
export function arrive(record, S = null, seed = 1) {
  const R = read(record);
  if (!R) return null;
  try {
    return enter(R, S, seed);
  } catch {
    // What this version once kept for itself has been damaged. The people and the story are still sound.
    delete R.kept.pixel;
    return enter(R, S, seed);
  }
}
function enter(R, S, seed) {
  const hero = R.party.find(m => m.id === 'm1') || R.party[0],
    fresh = !S;
  S = S ? copy(S) : anew(R, { ...hero, id: 'm1' }, seed);
  home(S);
  const old = fresh ? [] : S.party,
    known = [...old, ...(S.friends || []), ...(S.recruits || [])],
    same = m => known.find(q => q.tid === m.tid);
  // Somebody who has been here keeps the name that this game calls them by, and somebody new gets one that nobody has had.
  const taken = new Set(['m1', ...known.map(m => m.id)]);
  S.made = Math.max(S.made || 0, ...[...taken].map(k => +(/^m(\d+)$/.exec(k)?.[1] || 0)));
  S.party = R.party.map(q => {
    const m = { ...q };
    delete m.part;
    const id = m.tid === hero.tid ? 'm1' : same(m)?.id || (m.id && !taken.has(m.id) ? m.id : 'm' + ++S.made);
    taken.add(id);
    // The record only tells how much there is of everything. Whoever had something here gets it back, as far as it is still there.
    const { goods } = old.find(o => o.tid === m.tid) || {};
    return { ...m, id, ...(goods && { goods }) };
  });
  const here = q => S.party.some(m => m.tid === q.tid || m.id === q.id);
  S.friends = (S.friends || []).filter(q => !here(q));
  S.recruits = (S.recruits || []).filter(q => !here(q));
  // Whoever was let go on the way is back at the inn, and comes along again for nothing. Their things travelled with the party.
  for (const m of old)
    if (!here(m)) {
      if (m.finds.some(k => GEAR[k].arm)) Object.assign(m, { wep: usual(m.cls), shot: 0 });
      for (const k of ['pack', 'goods', 'low', 'asks', 'paid', 'since']) delete m[k];
      S.friends.push(Object.assign(m, { finds: [], fee: 0 }));
    }
  Object.assign(S, { gold: R.gold, potions: R.potions, brews: R.brews, journey: R.journey, next: R.story.next });
  if (!Object.keys(R.brews).length) delete S.brews;
  share(S);
  if (R.story.fame || S.fame) S.fame = R.story.fame;
  for (const k in S.flags) if (!lasting(k)) delete S.flags[k];
  Object.assign(S.flags, R.story.flags);
  for (const id of R.story.tales) if (!S.told.includes('tale:' + id)) S.told.push('tale:' + id);
  S.kept = { used: [...new Set([...usedIn(S), ...R.story.used])] };
  if (R.kept['3d']) S.kept['3d'] = R.kept['3d'];
  catchUp(S);
  // Every level that the party has earned below has its lantern lit, so that nobody has to walk there again.
  const sent = R.kept.pixel?.reach;
  if (fresh || !(R.story.reach <= sent)) S.deepest = Math.max(S.deepest, R.story.reach);
  for (let d = 1; d <= S.deepest; d++)
    if (!S.levels[d]) {
      levelAt(S, d);
      const t = S.levels[d].things.find(q => q.k === 'lantern');
      if (t) t.lit = true;
      if (!S.told.includes('level' + d)) S.told.push('level' + d);
    }
  restock(S);
  return S;
}
// ---------- between the two pages
/** Puts the record where the other version finds it. Returns false if the browser refuses. */
export function leave(record) {
  try {
    localStorage.setItem(STORE, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}
/** The party that is waiting in this browser, as a record that can be trusted, or null. */
export function waiting() {
  try {
    const t = localStorage.getItem(STORE);
    return t ? read(t) : null;
  } catch {
    return null;
  }
}
/** This party has arrived, or nobody waits for it any more. A different one that is waiting, while this one came out of a file, goes on waiting. */
export function gone(record) {
  const r = record && waiting();
  if (r && (r.journey !== record.journey || r.when !== record.when)) return;
  try {
    localStorage.removeItem(STORE);
  } catch {
    /* nothing was there */
  }
}

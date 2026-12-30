// Test visits for the dev tools: a copy of the game that stands in front of one encounter, room or note, as if nobody had been there. Plain data.
// The game that is copied is never changed. view.js sees to it that nothing of a visit is saved.
import { EVENTS, LEVELS, NOTES, bossAt, talkOf } from './story.js';
import { TALES, ownerOf, taleIn } from './tales.js';
import { addTale, areaOf, arrival, makeLevel, roomAt } from './dungeon.js';
import { DEEPEST, descend, maxOf, newGame } from './saga.js';
import { recruits } from './party.js';
import { rng } from './rules.js';
import { isCistern, refill } from './cistern.js';
import { shown } from './past.js';
import { mapOf, outside } from './walk.js';

const copy = q => JSON.parse(JSON.stringify(q)),
  DEPTHS = Array.from({ length: DEEPEST }, (_, i) => i + 1),
  thingsOf = S => Object.entries(S?.levels || {}).flatMap(([d, L]) => (L?.things || []).map(t => ({ t, d: +d }))),
  keyOf = t => t.event || t.note;
/** The level where a game has something, or else the first one where it can be. */
const depthOf = (S, id) => {
  const q = EVENTS[id] || NOTES[id];
  return thingsOf(S).find(({ t }) => keyOf(t) === id)?.d || q?.depth || DEPTHS.find(d => !q?.area || areaOf(d) === q.area) || 1;
};
/** What belongs to the story of a companion needs that companion, and the pack of an earlier party needs that party. */
const possible = (S, id) => (id === 'past:place' ? !!S?.past?.grave : !taleIn(id) || !!S?.party.includes(ownerOf(S, taleIn(id))));

/**
 * Everything that can be visited, as { k, id, d, n, met }. `S` is the game that is played, `others` are the other saved games, and `seen` is what
 * finished games have shown. `met` says whether the player has come across it: the names of all others give something away.
 */
export function places(S, others = [], seen = []) {
  const met = new Set([...seen, ...[S, ...others].filter(Boolean).flatMap(shown)]),
    tales = S ? S.party.filter(m => m.tale).map(m => m.tale.id + ':place') : [],
    of = (k, id, n) => ({ k, id, d: depthOf(S, id), n, met: met.has(id) }),
    byLevel = L => L.sort((a, b) => a.d - b.d || a.n.localeCompare(b.n));
  const events = [...Object.keys(EVENTS), ...tales, 'past:place'].filter(id => talkOf(id) && possible(S, id)),
    levels = Object.entries(S?.levels || {}).filter(([, L]) => L);
  return [
    ...byLevel(events.map(id => of('event', id, talkOf(id).n))),
    ...byLevel(
      levels.flatMap(([d, L]) => {
        const known = mapOf(L).rooms;
        return L.rooms.map(r => ({ k: 'room', id: r.id, d: +d, n: r.name, met: known.includes(r) || !!r.tries?.length }));
      }),
    ),
    ...byLevel(Object.keys(NOTES).map(id => of('note', id, NOTES[id].n))),
    ...DEPTHS.map(d => ({ k: 'level', id: 'new', d, n: `A new copy of ${LEVELS[d].n}`, met: false })),
  ];
}

/** Every flag that a conversation can set, so that it can be had from the beginning. */
const flagsIn = q =>
  !q || typeof q !== 'object' ? [] : Object.entries(q).flatMap(([k, v]) => (k === 'fx' && v?.flag ? [v.flag].flat() : flagsIn(v)));
function unheard(S, id) {
  for (const k of Object.keys(S.heard || {})) if (k.startsWith(id + '/') || k.startsWith(id + '*')) delete S.heard[k];
  for (const f of flagsIn(talkOf(id))) delete S.flags[f];
}
/** A place some steps in front of a thing in the halls, looking at it. */
export function before(level, t) {
  const free = (x, y) => '.r'.includes(level.cells[y]?.[x] || '#') && !level.things.some(q => q !== t && q.x === x && q.y === y);
  let best = null;
  for (const [a, b] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ]) {
    let n = 0;
    while (n < 3 && free(t.x + a * (n + 1), t.y + b * (n + 1))) n++;
    if (n > (best?.n || 0)) best = { n, x: t.x + a * n + 0.5, y: t.y + b * n + 0.5, a: Math.atan2(-b, -a) };
  }
  return best ? { x: best.x, y: best.y, a: best.a } : arrival(level, t);
}
const atDoor = (L, r) => outside(L, r.doors[0], true);
/** A party for somebody who has no game yet. */
function strangers(seed) {
  const r = rng(seed),
    [hero, ...rest] = recruits(r, { n: 8 }),
    S = newGame(seed, hero);
  S.party.push(...rest.slice(0, 3).map((m, i) => ({ ...m, id: 'v' + i })));
  return S;
}
/** Everybody rested, and nothing begun. */
function ready(S) {
  for (const m of S.party) Object.assign(m, { hp: maxOf(m), spent: {}, shot: 0 });
  Object.assign(S, { talk: null, left: null, enc: null, fight: null, haul: null, offers: [], rises: [], says: '', next: {}, aims: 0 });
  delete S.first;
  delete S.anew;
  return S;
}
function newLevel(S, d, seed, o = {}) {
  const L = makeLevel(seed, d, o);
  L.name = LEVELS[d].n;
  return (S.levels[d] = L);
}
/** A copy of the game that stands in front of `p`, one of the places above. `seed` makes the level around it. */
export function visitTo(from, p, seed) {
  const S = ready(from ? copy(from) : strangers(seed)),
    { d } = p;
  S.depth = d;
  S.deepest = Math.max(S.deepest, d);
  S.stage = 'walk';
  if (!S.told.includes('level' + d)) S.told.push('level' + d);
  if (p.k === 'level') {
    delete S.levels[d];
    S.seed = seed;
    descend(S, d);
    return S;
  }
  if (p.k === 'room') {
    const L = S.levels[d],
      r = L.rooms.find(q => q.id === p.id);
    r.cleared = !r.goal;
    delete r.tries;
    delete r.worn;
    delete r.had;
    delete r.met;
    // The chest of a vault, and whoever waits in the last room, only come once the fight is won.
    L.things = L.things.filter(t => t.id !== 'chest-' + r.id && !(t.id === 'girl' && r.kind === 'boss'));
    for (const t of L.things)
      if (roomAt(L, t.x, t.y) === r) {
        t.used = false;
        delete t.got;
        if (t.event) unheard(S, t.event);
      }
    if (r.kind === 'boss') {
      const b = bossAt(d);
      S.told = S.told.filter(q => q !== b);
      delete S.flags[b];
      delete S.flags['boss' + d];
      for (const q of ['before', 'after']) unheard(S, `${b}:${q}`);
    }
    if (isCistern(r)) refill(L);
    S.pos = atDoor(L, r);
    return S;
  }
  // The level is made anew around it, so that a visit shows the encounter as the present version of the game builds it.
  const own = taleIn(p.id),
    note = p.k === 'note',
    plain = !note && !p.id.includes(':'),
    L = newLevel(S, d, seed, { events: plain ? [p.id] : [], notes: note ? [p.id] : [] });
  if (own) {
    ownerOf(S, own).tale = { ...ownerOf(S, own).tale, at: 1, d };
    addTale(L, own, TALES[own].room, null, TALES[own].strong);
  } else if (p.id === 'past:place') {
    delete S.past.grave.had;
    addTale(L, 'past');
  }
  if (!note) unheard(S, p.id);
  const t = L.things.find(q => keyOf(q) === p.id),
    r = roomAt(L, t.x, t.y);
  S.pos = r ? atDoor(L, r) : before(L, t);
  return S;
}

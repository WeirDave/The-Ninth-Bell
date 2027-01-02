// A game: the party, the town, the levels made so far, and what every step of it does to them. Plain data and no drawing.
import {
  Fight,
  foeHp,
  ABIL,
  GEAR,
  placeOf,
  roomIn,
  SPELLBOOK,
  PRAYERBOOK,
  CANTRIPS,
  rng,
  usesOf,
  cureOf,
  flatten,
  numberOf,
} from './rules.js';
import { sexOf } from './art-people.js';
import { BOTTLES, finder, gain as receive, goodsIn, put, share, spend, tally } from './goods.js';
import { BREWS, bottlesAt, countOf, isSpecial, kindAt, wordsOf } from './brews.js';
import { WEAPONS, armed, armsOf, kitOf, weaponOf, mayUse } from './weapons.js';
import { COST, FOES, RISEN } from './foes.js';
import { ORDINARY, STRONGER, edgeOf } from './danger.js';
import { TALENTS, choicesOf, cost, holds, bar, renew, exchanged } from './talents.js';
import { grant, recruits, guessLeaning, leaningOf, slots, praying, chooses, wears, raisesBy, quickest, RAISE_TO } from './party.js';
import { full, maxOf, mend, plusAt, called, kindOf, handles, calledWhole, at, mayImprove, improve, improved, stepOf } from './sheet.js';
import { roll } from './treasure.js';
import { isA, leaderOf } from './classes.js';
import { makeLevel, addLantern, addTale, houseBeds, houseCistern, place, doorIn, arrival, roomAt } from './dungeon.js';
import { isSilent, themeOf } from './themes.js';
import { copyHp } from './mirror.js';
import { makeLock } from './locks.js';
import { TRAPS, trapKind, hurtBy } from './traps.js';
import { LATE_FROM, CORES, CHIME, coresOf } from './late.js';
import { rulesIn, ruled } from './extra-rules.js';
import { prepare, surprised, warned, angry, laidToRest, triesOf } from './approach.js';
import { NOTES, LEVELS, ENDINGS, deal, TALES_NOW, bossAt, talkOf, arrive, endingOf } from './story.js';
import { TALES, taleIn, ownerOf, isHere, named, begin } from './tales.js';
import { waiting, promised } from './past.js';
import { calls } from './lesson.js';
import { check, mended } from './check.js';
import { search, smallIn } from './loot.js';
import * as Cistern from './cistern.js';

/** How many events and notes each level has room for. dungeon.js counts the same way. */
const EVENTS_AT = [4, 4, 4, 4, 4, 4],
  NOTES_AT = [3, 3, 3, 3, 3, 3];
/** How far one thing can be improved: once more when the third level has been reached, and again on the fifth. */
export const topOf = S => 3 + (S.deepest >= 3 ? 1 : 0) + (S.deepest >= 5 ? 1 : 0);
export const DEEPEST = 6;

/** The game's own dice. They are saved with it, so that loading does not roll again. */
export const dice = S => {
  S.s = (S.s + 0x6d2b79f5) >>> 0;
  const s = S.s;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (S, L) => L[Math.floor(dice(S) * L.length)];
export const member = (S, id) => S.party.find(m => m.id === id);
/** The first standing in the marching order of a class, or the player's own character. */
export const actor = (S, cls) => (cls && S.party.find(m => isA(m, cls))) || leaderOf(S.party);

export { full, maxOf, mend, plusAt, called, kindOf, handles, calledWhole, numberOf, at, mayImprove, improve, improved, stepOf };

/** `past` is what an earlier game has left for this one: see past.js. `extra` are the added rules of extra-rules.js, and `seen` what earlier games have shown already. */
export function newGame(seed, hero, grim = false, past = null, { extra = [], seen = [] } = {}) {
  const S = {
    v: 3,
    tales: TALES_NOW,
    trees: 1,
    seed,
    s: seed >>> 0,
    grim,
    tough: ORDINARY,
    stage: 'intro',
    party: [{ ...hero, id: 'm1' }],
    recruits: [],
    gold: 160,
    potions: 2,
    camps: 0,
    made: 1,
    depth: 0,
    deepest: 0,
    levels: {},
    pos: null,
    next: {},
    flags: {},
    heard: {},
    enc: null,
    offers: [],
    talk: null,
    fight: null,
    says: '',
    told: [],
    tally: { fights: 0, foes: 0, rounds: 0, fell: 0, steps: 0 },
    ...(past && { past: JSON.parse(JSON.stringify(past)) }),
    ...(rulesIn(extra).length && { extra: rulesIn(extra) }),
    ...(seen.length && { seen: [...seen] }),
  };
  S.party[0].hp = maxOf(S.party[0]);
  share(S);
  restock(S);
  return S;
}
/** New faces at the inn. Their ids are never used twice, because pictures are kept by id. */
export function restock(S) {
  S.recruits = recruits(() => dice(S), { party: S.party, depth: Math.max(1, S.deepest), n: 8 }).map(m => ({ ...m, id: 'm' + ++S.made }));
}

// ---------- the levels
/** The level at a depth, made the first time that anybody goes there. */
export function levelAt(S, d) {
  if (!S.levels[d]) {
    // A game that began before version 4.22.0 keeps the events it was dealt then, or it could meet one twice and miss one that the story needs.
    const { events, notes } = deal(rng(S.seed ^ 0x5eed), +S.tales || 0, S.seen)[d],
      L = makeLevel(S.seed, d, { events: events.slice(0, S.tales ? EVENTS_AT[d - 1] : 3), notes: notes.slice(0, NOTES_AT[d - 1]) });
    L.name = LEVELS[d].n;
    giveFinds(S, L, d);
    S.levels[d] = L;
    if (S.past?.grave?.d === d) addTale(L, 'past');
    for (const m of S.party) if (m.tale?.at === 1 && m.tale.d === d) lay(S, m);
    settled(S, L);
  }
  return S.levels[d];
}
/** What a party that has travelled has done in the 3D version is done here as well: see journey.js. A boss who has fallen has left his room, and nobody is met for the first time twice. */
export function settled(S, L) {
  if (!S.journey) return;
  for (const t of L.things) if (t.event && S.kept?.used?.includes(t.event)) t.used = true;
  // Nobody is left in the lair of Old Marrow once he has fallen, in whichever version that was.
  const lair = S.flags.marrow && L.rooms.find(q => q.end && q.pack[0] === 'marrow');
  if (lair) lair.cleared = true;
  const r = S.flags['boss' + L.depth] && L.rooms.find(q => q.kind === 'boss');
  if (!r) return;
  r.cleared = true;
  if (L.depth === DEEPEST && !L.things.some(t => t.id === 'girl')) seat(S, L, r);
}
/** Of two classes, either can use a find, but armour has to suit whichever wears less. */
export const fits = (k, m) =>
  (GEAR[k].arm
    ? isA(m, ...GEAR[k].cls) && mayUse(m.cls, GEAR[k].arm)
    : GEAR[k].ac
      ? GEAR[k].cls.includes(wears(m.cls))
      : isA(m, ...GEAR[k].cls)) && !(GEAR[k].hand && handsFull(m));
/** Whether somebody's weapon leaves no hand for a shield. */
export const handsFull = m => {
  const W = WEAPONS[weaponOf(m)];
  return !!(W.both || W.range);
};
/** Whether somebody carries the ordinary shield of their class, which a Shield Bash is done with: see `nameOf`. */
export const hasShield = m => !isA(m, 'mage', 'thief') && !handsFull(m);
/** What somebody carries and does not wear. A find is there by its key, and a weapon that is not a find as { k, plus, shot }: how far it is improved, and how much of its quiver is gone. */
export const packOf = m => (m.pack ||= []);
/** Whether anybody has a find, worn or carried. */
export const hasFind = (S, k) => S.party.some(m => m.finds.includes(k) || packOf(m).includes(k));
/** Whether something with a name of its own is taken already. There can be any number of what is only a Long Sword +1. */
const owned = (S, k) => !GEAR[k].rolled && (hasFind(S, k) || promised(S).includes(k));
/** How good a find is, only for comparing two that go in the same place. */
const rate = k => {
  const g = GEAR[k];
  return (
    (g.hit || 0) +
    (g.dmg || 0) +
    (g.ac || 0) +
    (g.fire || 0) * 3 +
    (g.triple || 0) * 3 +
    (g.mv || 0) +
    (g.regen || 0) +
    (g.all || 0) * 3 +
    (g.pow || 0) +
    (g.more ? 1 : 0)
  );
};
/** What a weapon does in a round on the whole: how hard it hits, how often, and what it does beside that. */
const force = m => {
  const h = handles(m),
    g = GEAR[at(m, 'weapon')] || {},
    { ac, mv, pow } = full(m);
  return (
    ((h.mean + (g.fire ? 3.5 : 0)) * (31 - h.thac0)) / 20 / (WEAPONS[weaponOf(m)].cd || 1) -
    ac / 2 +
    mv / 2 +
    pow / 2 +
    (g.more ? 1 : 0) +
    3 * ((g.all || 0) + (g.triple || 0) + (g.late || 0))
  );
};
/** Whether a find would help somebody: a free place for it, or something worse in that place. Nobody is told to change from a bow to a sword. */
export function lifts(m, k) {
  if (!fits(k, m) || m.finds.includes(k)) return false;
  const p = placeOf(k);
  if (p === 'weapon') return !WEAPONS[GEAR[k].arm].range === !WEAPONS[weaponOf(m)].range && force(holding(k, m)) > force(m);
  if (p === 'armour') return rate(k) > (at(m, p) ? rate(at(m, p)) : m.plus.a);
  return canWear(m, k) || m.finds.some(g => placeOf(g) === p && rate(k) > rate(g));
}
/** Whether somebody carries a find that would help them if they wore it. */
export const hasBetter = m => packOf(m).some(k => !k.k && lifts(m, k));
/** Weapons of +3 are kept for the third level and below, and the finds in late.js for the fifth, so that there is something left to hope for. In town the deepest level counts. */
export const early = (S, k, d = S.depth || S.deepest) => (numberOf(k) > 2 && d < 3) || (!!GEAR[k].late && d < LATE_FROM);
/** What has a name of its own and could turn up now. */
export const mayTurnUp = (S, d) => Object.keys(GEAR).filter(k => !GEAR[k].rolled && !owned(S, k) && !early(S, k, d));
/** Rolls a find on the table in treasure.js. It does not ask who is in the party: what nobody can use can be sold. `not` are those that lie beside it. */
export function treasure(S, d = S.depth || S.deepest, not = [], r = () => dice(S)) {
  const L = mayTurnUp(S, d).filter(k => !not.includes(k)),
    relic = k => ['weapon', 'armour'].includes(placeOf(k)),
    pool = { relic: L.filter(relic), wonder: L.filter(k => !relic(k)) };
  for (;;) {
    const k = roll(r, d, pool);
    if (!not.includes(k)) return k;
  }
}
export const canWear = (m, k) =>
  fits(k, m) && !m.finds.includes(k) && m.finds.filter(g => placeOf(g) === placeOf(k)).length < roomIn(placeOf(k));
/** The ordinary weapon that somebody has, as an item. */
const ownArm = m => ({ k: weaponOf(m), plus: m.plus.w || 0, shot: m.shot || 0 });
/** Takes the weapon out of somebody's hand and returns it. How much of the quiver of a find is gone is kept in `low`, or changing weapons would fill it. */
export function putDown(m) {
  const f = at(m, 'weapon');
  if (!f) return ownArm(m);
  m.finds = m.finds.filter(k => k !== f);
  m.low = { ...m.low, [f]: m.shot || 0 };
  return f;
}
/** Somebody with a magic weapon in their hand. */
const inHand = (k, m) => Object.assign(m, { wep: GEAR[k].arm, plus: { ...m.plus, w: 0 }, shot: m.low?.[k] || 0, finds: [...m.finds, k] });
const holding = (k, m) => {
  const q = { ...m };
  putDown(q);
  return inHand(k, q);
};
/** Puts a find on somebody. Whatever was in its place goes into their own bag. Of two rings that is `swap`, or else the weaker one. */
export function wear(k, m, swap = null) {
  if (GEAR[k].arm) {
    packOf(m).push(putDown(m));
    inHand(k, m);
    letGo(m);
    return;
  }
  const p = placeOf(k),
    L = m.finds.filter(q => placeOf(q) === p),
    old = L.includes(swap) ? swap : L.length < roomIn(p) ? null : L.reduce((a, b) => (rate(b) < rate(a) ? b : a));
  if (!old) {
    m.finds = [...m.finds, k];
    return;
  }
  // A new ring goes on the same hand. Everything else has a place of its own, whatever its position is.
  m.finds = roomIn(p) > 1 ? m.finds.map(q => (q === old ? k : q)) : [...m.finds.filter(q => q !== old), k];
  packOf(m).push(old);
}
/** Puts into their bag what somebody can no longer hold, after a change of weapon. */
export function letGo(m) {
  for (const k of m.finds.filter(q => GEAR[q].hand && handsFull(m))) {
    m.finds = m.finds.filter(q => q !== k);
    packOf(m).push(k);
  }
}
/** Every vault holds a find, and so do some of the chests behind hidden doors. */
function giveFinds(S, L, d) {
  const had = [],
    next = () => had[had.push(treasure(S, d, had)) - 1];
  for (const r of L.rooms) if (r.kind === 'vault') r.find = next();
  for (const t of L.things) if (t.behind && dice(S) < 0.5) t.find = next();
}
/** Whether nobody is left at the leader's side. Whoever is dead does not count. Nobody goes down, or up to a boss, like that. */
export const alone = S => S.party.length < 2;
export function descend(S, d, from = 'up') {
  const L = levelAt(S, d);
  for (const m of S.party) {
    m.trod = 1;
    begin(S, m);
    lay(S, m);
  }
  delete S.deals;
  S.depth = d;
  S.deepest = Math.max(S.deepest, d);
  S.stage = 'walk';
  const t = from === 'lantern' ? litOn(S, d) : from === 'down' && L.things.find(q => q.k === 'down');
  S.pos = t ? arrival(L, t) : { ...L.start };
  S.says = S.told.includes('level' + d) ? L.name : `${L.name}. ${LEVELS[d].d}`;
  if (!S.told.includes('level' + d)) S.told.push('level' + d);
  // What to do here is said once the words of the arrival are gone: see drawHalls in campaign.js.
  S.aims = 1;
  return true;
}
/** Puts what somebody's own story is about where it belongs, as soon as there is such a level. */
function lay(S, m) {
  const T = m.tale,
    L = S.levels[T?.d];
  if (T?.at === 1 && L) addTale(L, T.id, TALES[T.id].room, T.d === S.depth ? S.pos : null, TALES[T.id].strong);
}
/** Which level that is: the next one if it can be, so that it is new and still ahead, and not the one where somebody else has to look already. */
function levelFor(S) {
  const c = Math.max(1, S.depth || S.deepest),
    many = d => S.party.filter(m => m.tale?.at === 1 && m.tale.d === d).length;
  return [c + 1, c + 2, c + 3].filter(d => d <= DEEPEST).sort((a, b) => many(a) - many(b))[0] || c;
}
/** One step on in the story that is being told: see tales.js. Returns what there is to say about it. */
function follow(S, how) {
  const m = ownerOf(S, taleIn(S.talk?.id)),
    T = m?.tale;
  if (!T) return [];
  if (how === 'go') {
    T.d = levelFor(S);
    T.at = 1;
    lay(S, m);
    return [TALES[T.id].lead.replace('{d}', T.d)];
  }
  if (how === 'done') {
    T.at = 3;
    m.raise = (m.raise || 0) + 1;
    return [`${m.name} can raise an ability score.`];
  }
  T.at = 2;
  T.end = how;
  T.due = S.tally.fights + 1;
  return [];
}
/** Takes away what belongs to the story of somebody who will not come back. */
export function forget(S) {
  for (const L of Object.values(S.levels))
    if (L?.things) L.things = L.things.filter(t => t.used || !taleIn(t.event) || ownerOf(S, taleIn(t.event)));
}
/** The lantern of a level, if the party has lit it. */
export const litOn = (S, d) => S.levels[d]?.things.find(t => t.k === 'lantern' && t.lit) || null;
/** What the gate says about a level: every room is free of enemies, or only its boss is dead. How many rooms are left is not told, because the party may not have found them all. */
export function wonOn(S, d) {
  const held = S.levels[d]?.rooms.filter(r => r.pack?.length);
  if (held?.length && held.every(r => r.cleared)) return 'Cleared';
  return S.flags['boss' + d] ? 'Boss defeated' : null;
}
/** What somebody does in front of a lit lantern: go home by it, or stay. */
export function byLantern(S, home) {
  if (S.stage !== 'lantern') return false;
  S.talk = null;
  if (home) return toTown(S);
  S.stage = 'walk';
  return true;
}
export function toTown(S) {
  S.stage = 'town';
  S.depth = 0;
  S.pos = null;
  restock(S);
  return true;
}
const line = (S, s) => {
  S.says = s;
  return true;
};

/** What happens when the party reaches something. `byHand` means that somebody chose to use it, and did not only walk into it. */
export function meet(S, id, byHand = false) {
  const L = S.levels[S.depth];
  if (id.startsWith('loot:')) {
    const got = search(
      L,
      id,
      () => dice(S),
      () => kindAt(S, id),
    );
    if (!got) return false;
    S.gold += got.gold;
    const who = pocket(S, got.brew ? { brews: { [got.brew]: 1 } } : got);
    return line(S, got.says + (who ? ` ${who.name} takes it.` : ''));
  }
  const t = L.things.find(q => q.id === id);
  if (!t || (t.used && !['up', 'down'].includes(t.k))) return false;
  if (t.room && L.rooms.find(q => q.id === t.room)?.flooded) return false;
  if (t.k === 'up') return S.depth === 1 ? toTown(S) : descend(S, S.depth - 1, 'down');
  if (t.k === 'down')
    return (
      S.depth < DEEPEST &&
      (alone(S) ? line(S, 'Nobody goes further down alone. There are people for hire at the inn in Vessen.') : descend(S, S.depth + 1))
    );
  if (t.k === 'event') {
    const own = taleIn(t.event);
    if (own && !isHere(S, own)) return line(S, named('This is something for {own}, who is not here.', ownerOf(S, own)));
    return speak(S, t.event, t.id);
  }
  if (t.k === 'lantern') {
    if (t.lit) {
      S.talk = { thing: t.id };
      S.stage = 'lantern';
      return true;
    }
    if (!S.flags.lanterns) {
      S.flags.lantern = 1;
      return line(
        S,
        "An old bronze lantern, cold, with a dry wick that no spark will light. The sign scratched into its base looks like the one you saw on some of the potions in Pell's shop.",
      );
    }
    t.lit = true;
    return line(S, 'A drop of potion on the wick, and a word about home. The lantern is lit, and it will stay lit.');
  }
  if (t.k === 'secret' && !t.found) return false;
  if (t.lock) {
    S.talk = { lock: t.id };
    S.stage = 'lock';
    return true;
  }
  if (t.k === 'trap' && byHand) {
    if (!t.found) return false;
    S.talk = { found: t.id };
    S.stage = 'found';
    return true;
  }
  t.used = true;
  // A hidden door without a lock simply opens.
  if (t.k === 'secret') return true;
  if (t.k === 'chest') {
    const g = t.gold ?? 20,
      got = bottlesAt(S, t.id, t.potions || 0);
    S.gold += g;
    const who = pocket(S, got);
    t.got = { gold: g, ...got };
    S.opened = { ...t.got };
    return line(
      S,
      `The chest holds ${[`${g} gold pieces`, ...wordsOf(got)].join(', ').replace(/, ([^,]*)$/, ' and $1')}.${who ? ` ${inBagOf(got, who)}.` : ''}`,
    );
  }
  if (t.k === 'trap') {
    const n = hurtBy(S, t),
      m = pick(S, S.party),
      was = m.hp;
    mend(m, -n);
    S.talk = {
      found: t.id,
      who: m.id,
      ok: false,
      hurt: n,
      was,
      said: `${m.name} walks into a wire. ${TRAPS[trapKind(S, t)].hit(m.name, n)}`,
    };
    S.stage = 'found';
    return true;
  }
  if (t.k === 'note') {
    S.talk = { note: t.note };
    S.stage = 'note';
    apply(S, NOTES[t.note].fx);
    return true;
  }
  return false;
}
/** Opens a conversation: somebody in town, something in the halls (`thing`), or a boss as 'prior:before'. */
export function speak(S, id, thing = null) {
  if (id === 'innkeeper' && waiting(S)) id = 'past:gift';
  if (id === 'pell' && calls(S)) id = 'lesson:call';
  const T = talkOf(id);
  if (!T) return false;
  S.talk = { id };
  S.talk = { ...arrive(S, T, T.start, true), id, gains: [], thing };
  S.stage = 'talk';
  return true;
}
/** After the last words of a conversation. `S.left` says what was talked to, and whether the party can come back to it. */
export function goOn(S, stage) {
  const { thing, later } = S.left || {},
    t = thing && S.levels[S.depth]?.things.find(q => q.id === thing);
  if (t && !later) t.used = true;
  S.left = null;
  S.talk = null;
  S.stage = endingOf(S) ? 'done' : S.enc ? 'prep' : stage;
  return true;
}
const girl = S => S.depth === DEEPEST && S.levels[DEEPEST]?.things.find(t => t.event === 'ysolde');
/** Whether the last page of the story can lead back to the rope. A game that is over as soon as everybody falls keeps the choice that was made. */
export const canUndo = S => S.stage === 'done' && !S.grim && !!girl(S);
/**
 * Back to the girl at the rope, as if nothing had been decided. Nothing has to be put back but the ending itself, because the choice does
 * nothing else to a game. So this works in every saved game that stands on its last page.
 */
export function toRope(S) {
  if (!canUndo(S)) return false;
  const t = girl(S);
  for (const k in ENDINGS) delete S.flags[ENDINGS[k].if.flag];
  t.used = false;
  S.left = null;
  return speak(S, 'ysolde', t.id);
}
/** Things that go wrong or right, as story.js writes them down. Returns what else there is to say. */
export function apply(S, fx, who = leaderOf(S.party)) {
  const out = [];
  if (!fx) return out;
  if (fx.gold) S.gold = Math.max(0, S.gold + fx.gold);
  // A gift goes to the leader. What has to be given up comes from there first, and then from whoever has the most.
  if (fx.potion > 0) receive(S, 'potion', fx.potion);
  for (let i = fx.potion; i < 0; i++) spend(S, 'potion', leaderOf(S.party));
  if (fx.all) for (const m of S.party) mend(m, fx.all);
  if (fx.hp) mend(who, fx.hp);
  if (fx.fame && !S.flags[fx.flag]) S.fame = (S.fame || 0) + fx.fame;
  if (fx.flag) S.flags[fx.flag] = 1;
  if (fx.drill) S.drill = {};
  if (fx.mark) S.flags[fx.mark] = 1;
  if (fx.pool) pool(S, fx.pool);
  if (fx.tale) out.push(...follow(S, fx.tale));
  if (fx.past) out.push(...inherit(S, fx.past));
  for (const k of ['blessed', 'casts', 'dread']) if (fx[k]) S.next[k] = (S.next[k] || 0) + fx[k];
  if (fx.better) {
    const W = room(S).filter(q => fx.better === 'any' || q[1] === fx.better);
    if (W.length) {
      const [id, s] = pick(S, W),
        m = member(S, id);
      improve(m, s);
      out.push(`${m.name} now has: ${called(m, s)}.`);
    } else {
      S.gold += 40;
      out.push('The party gains 40 gold.');
    }
  }
  if (fx.find) {
    const k = treasure(S),
      m = give(S, k);
    out.push(`${GEAR[k].n} is in the bag of ${m.name} now.`);
  }
  if (fx.xp) out.push(...learnt(S, fx.xp));
  return out;
}
/** What happens in the Old Cistern: the chest is taken, the water runs out, or what lived in it comes out as well and has to be fought at once. */
function pool(S, how) {
  const L = S.levels[S.depth];
  if (how === 'chest') Cistern.takeChest(L);
  if (how === 'drain') Cistern.drain(L);
  const R = how === 'rouse' && Cistern.rouse(L);
  if (!R) return;
  const gap = d => (S.pos ? Math.hypot(d.x + 0.5 - S.pos.x, d.y + 0.5 - S.pos.y) : 0),
    door = R.doors.reduce((a, b) => (gap(b) < gap(a) ? b : a));
  S.enc = { room: R.id, door: R.doors.indexOf(door), seed: Math.floor(dice(S) * 1e9), at: S.pos && { ...S.pos } };
}
/** The party gets what an earlier game has left. A fallen party that had found nothing still had two potions. */
function inherit(S, from) {
  const q = S.past?.[from];
  if (!q || q.had) return [];
  q.had = 1;
  if (!q.k) {
    receive(S, 'potion', 2);
    return [];
  }
  const m = give(S, q.k);
  return [`${GEAR[q.k].n} is in the bag of ${m.name} now.`];
}
const room = S => S.party.flatMap(m => ['w', 'a'].filter(s => mayImprove(m, s) && stepOf(m, s) < topOf(S)).map(s => [m.id, s]));
/** Somebody whom a find would help, or else somebody who can use it, or nobody. */
function whoFor(S, k) {
  const L = [S.party.filter(m => lifts(m, k)), S.party.filter(m => fits(k, m))].find(q => q.length);
  return L && pick(S, L);
}
/** Puts a find into the bag of somebody who has a use for it, or else of the first in the party. Nobody puts it on by themselves. Returns who has it. */
export function give(S, k) {
  const m = whoFor(S, k) || S.party[0];
  packOf(m).push(k);
  return m;
}
/** The numbers that a level can change. */
const marks = m => {
  const F = full(m);
  return { level: m.level, max: F.max, thac0: handles(m).thac0, sv: F.sv, raise: m.raise || 0 };
};
/** Writes down what somebody has gained, so that it can be shown, however long that takes. Two gains before anybody looks become one. */
function noted(S, m, was) {
  const L = (S.rises ||= []),
    old = L.find(q => q.id === m.id),
    now = marks(m);
  if (old) {
    old.to = now;
    old.points += now.level - was.level;
  } else L.push({ id: m.id, from: was, to: now, points: now.level - was.level });
}
/** The next person whose new level has not been looked at yet, or undefined. */
export const riseOf = S => S.rises?.find(q => member(S, q.id));
export function seen(S) {
  const q = riseOf(S);
  if (!q) return false;
  S.rises = S.rises.filter(o => o !== q && member(S, o.id));
  return true;
}
/** Experience for everybody. Returns a line for each level that was reached, with everybody who reached it. */
export function learnt(S, xp) {
  const up = S.party.filter(m => {
      const was = marks(m);
      if (!grant(m, xp, () => dice(S))) return false;
      noted(S, m, was);
      return true;
    }),
    levels = [...new Set(up.map(m => m.level))];
  return levels.map(n => {
    const L = up.filter(m => m.level === n).map(m => m.name);
    if (L.length > 2 && L.length === S.party.length) return `Everybody reaches level ${n}.`;
    return L.length > 1 ? `${L.slice(0, -1).join(', ')} and ${L.at(-1)} reach level ${n}.` : `${L[0]} reaches level ${n}.`;
  });
}

// ---------- fights
export const roomOf = S => S.levels[S.depth].rooms.find(r => r.id === S.enc?.room);
/** A room with enemies of its own has them in games from before that too, unless something has been tried at the door or a fight has been lost there. */
export function housed(S, id) {
  const r = S.levels[S.depth].rooms.find(q => q.id === id),
    own = themeOf(r.name);
  if (!own?.pack || !r.pack.length || r.cleared) return;
  // A mirror shows whoever stands before it, and nobody else: one copy for each of the party, whatever has happened here before.
  if (own.mirror) r.pack = Array(S.party.length).fill(own.pack[0]);
  else if (!r.worn && !triesOf(r).length) r.pack = [...own.pack];
}
/** The hit points of the undead copy of `m` in this room. */
export const copyHpIn = (S, m) => copyHp(full(m).max, wornOf(roomOf(S)));
export function meetRoom(S, id, door) {
  housed(S, id);
  S.enc = { room: id, door, seed: Math.floor(dice(S) * 1e9), at: S.pos && { ...S.pos } };
  S.stage = 'prep';
  const b = roomOf(S).kind === 'boss' && bossAt(S.depth);
  if (b && !S.told.includes(b)) {
    S.told.push(b);
    return speak(S, b + ':before');
  }
  return true;
}
/** Somebody alone turns back at the door of a boss, and stands at `at` again. */
export function turnBack(S, r, at) {
  if (r.kind !== 'boss' || !alone(S)) return false;
  S.pos = at;
  return line(S, 'Nobody goes in there alone. There are people for hire at the inn in Vessen.');
}
/** Leaves without fighting, back where the party stood. */
export function stepBack(S, at) {
  S.enc = null;
  S.stage = 'walk';
  if (at) S.pos = at;
  return true;
}
export { slots, praying };
/** How many the enemies are ready for. The game is made for a party, so nobody has it easier alone: they meet at least what four would meet. */
export const sizeOf = S => (alone(S) ? 4 : Math.min(4, S.party.length));
/**
 * A magic weapon counts for itself and not on top of the smith's work, so a party deep in the abbey is weaker than it was before version 4.59.0, and the
 * enemies there have fewer hit points. Measured with test/sim/pixel-table.mjs. Somebody alone gets nothing of it.
 */
const EASE = [1, 0.95, 0.92, 0.88, 0.84, 0.8];
/** `S.tough` is the setting "Enemies": see danger.js. All of them give enemies more hit points on every level further down. */
export const growth = S =>
  (1 + (S.tough === STRONGER ? 0.15 * Math.max(0, S.depth - 1) : 0.09 * Math.max(0, S.depth - 2))) * (0.55 + 0.15 * (sizeOf(S) - 1));
const growOf = S => growth(S) * (alone(S) ? 1 : EASE[Math.min(6, Math.max(1, S.depth)) - 1]);
/** What the setting adds to the enemies of this level. */
const edgeIn = S => edgeOf(S.tough, S.depth, sizeOf(S), alone(S));
/** The hit points of an enemy in the open room, before anybody has hurt it. */
export const foeHpIn = (S, k) => {
  const E = edgeIn(S);
  return foeHp(k, hardness(S), growOf(S) * (FOES[k].boss ? E.boss.hp : E.hp) * wornOf(roomOf(S)));
};
/** Where everybody stands in a room, coming in by one of its doors. The same from the hall and in the fight, so that what was seen is what is met. */
export const placesIn = (S, r, door) =>
  place(
    r.floor,
    doorIn(r, door),
    r.pack,
    rng(S.seed + S.depth * 1000 + r.x * 77 + r.y * 7 + r.doors.indexOf(door)),
    r.doors.map(d => doorIn(r, d)),
  );
/** What is left of the enemies of a room that has beaten the party before. Without it a weak party without gold could be stuck for good. */
export const wornOf = r => Math.max(0.5, 1 - 0.15 * (r.worn || 0));
/** How deep the enemies of the open room count as. Somebody may have warned them, or made them angry. */
export const hardness = S => {
  const r = roomOf(S);
  return Math.max(0, S.depth - 1) + (S.next.dread || angry(r) ? 1 : 0) + (ruled(S, 'deep') ? 1 : 0);
};
/** What a find is, for the words about it, because a name like "The Last Candle" does not say so. */
export const kindWord = k => {
  const p = placeOf(k);
  if (p === 'weapon') return `a magic ${WEAPONS[GEAR[k].arm].n}`;
  return {
    head: 'worn on the head',
    armour: 'magic armour',
    hands: 'magic gloves',
    legs: 'worn on the legs',
    feet: 'magic shoes',
    ring: 'a magic ring',
    neck: 'worn round the neck',
    offhand: 'held in the other hand',
  }[p];
};
/** The experience for something that takes skill and no fight: a lock, a trap, or something that worked at a door. */
export const skillXp = S => 5 + 5 * Math.max(1, S.depth);
/** What a room full of enemies is worth, which decides gold and experience. */
export const packWorth = r => r.worth || r.pack.reduce((n, k) => n + (COST[k] || 12), 0);
/** Everybody as they go into a fight, with what they have left. */
export const fightersOf = S =>
  S.party.map(m => {
    const F = full(m);
    return {
      kind: m.id,
      name: m.name,
      cls: m.cls,
      lv: m.level,
      race: m.race,
      hp: Math.min(m.hp, F.max),
      max: F.max,
      ac: F.ac,
      thac0: F.thac0,
      sv: F.sv,
      mv: F.mv,
      hit: F.hit,
      plus: F.dmg,
      arc: F.arc,
      pow: F.pow,
      pray: (F.heal || 0) + CHIME * coresOf(m).length,
      ...(m.core && { core: m.core }),
      ...(m.core2 && { core2: m.core2 }),
      kit: kitOf(m.cls, m.wep, m),
      cantrip: m.cantrip,
      prayers: prayersOf(m),
      arms: armsOf(m.cls, m.wep),
      spells: spellsOf(m),
      tal: m.talents,
      finds: m.finds,
      dex: m.ab.dex,
      goods: goodsIn(m.goods, BOTTLES),
      spent: { ...m.spent },
      ...(stockOf(m) ? { shots: stockOf(m).left, quiver: stockOf(m).left } : {}),
    };
  });
/** The fight in the open room. With `begin` off it is only laid out, and nobody has rolled for who moves first. */
export function battle(S, begin = true) {
  share(S);
  const r = roomOf(S),
    door = r.doors[S.enc.door] || r.doors[0],
    party = fightersOf(S);
  const F = new Fight({
    seed: S.enc.seed,
    depth: hardness(S),
    fierce: S.tough === STRONGER,
    edge: edgeIn(S),
    pack: r.pack,
    goal: r.goal,
    kit: r.kit,
    room: { ...r.floor, ...placesIn(S, r, door) },
    risen: RISEN[S.levels[S.depth].area],
    // A copy is as strong as whoever it shows, however many there are.
    grow: (themeOf(r.name)?.mirror ? 1 : growOf(S)) * wornOf(r),
    party,
    blessed: S.next.blessed,
    casts: S.next.casts || 0,
  });
  // Only for the picture: which stone, what stands in the room and hangs on its walls, and where there are doorways.
  // In a vault or beside a master nobody runs. They will not leave their post at the door either.
  if (r.kind === 'crypt') F.meek = 1;
  F.where = S.levels[S.depth].area;
  F.look = r.name;
  F.ways = r.doors.map(d => [d.x - r.x, d.y - r.y]);
  F.small = smallIn(S.levels[S.depth], r);
  F.nat = 1;
  if (Cistern.isCistern(r)) F.wet = 1;
  prepare(F, r);
  if (isSilent(r.name)) F.silence();
  return begin ? F.begin(quickest(S.party), surprised(r), warned(r)) : F;
}
/** Enemies that have nothing to carry things in. */
const BARE = [
  'hound',
  'heap',
  'cinder',
  'slag',
  'rat',
  'shroud',
  'jelly',
  'shadow',
  'spiderling',
  'spider',
  'hellhound',
  'mimic',
  'marrow',
];
const PLACES = {
  any: ['A chest stands against the wall.', 'A sack lies in the corner.', 'Something is hidden behind a loose stone.'],
  undercroft: ['Something glints in an open grave.', 'A box lies under a rotten shroud.'],
  ossuary: ['Something is hidden behind the skulls on a shelf.', 'A box stands among the bones.'],
  foundry: ['A tool chest stands under a workbench.', 'Something lies in a cold furnace.'],
};
/** Where the finds of a room were, in a sentence. Never the same twice in a row. */
function foundAt(S, r, F) {
  const boss = r.pack.find(k => FOES[k].boss);
  if (boss) return `${FOES[boss].name} was guarding this.`;
  if (r.end) return `${r.pack[0] === 'marrow' ? '' : 'The '}${FOES[r.pack[0]].name} was guarding this.`;
  if (r.kind === 'vault') return 'The guards were carrying something.';
  // Only somebody who lies here can have been carrying it: not those who ran away, or who lay down at the door.
  const killed = F.units.filter(u => u.side === 'foe' && u.dead && !u.fled).map(u => u.kind);
  const bodies = [...new Set(r.pack.filter(k => killed.includes(k)))]
    .filter(k => !BARE.includes(k))
    .map(k => `${/^[AEIOU]/.test(FOES[k].name) ? 'An' : 'A'} ${FOES[k].name} was carrying something.`);
  return pick(
    S,
    [...PLACES.any, ...PLACES[S.levels[S.depth].area], ...bodies].filter(s => s !== S.haul?.where),
  );
}
/** After a room has been won, Pell can be asked again and Miss CJ gives another lesson. */
export const moveOn = S => {
  delete S.flags.pellno;
  delete S.flags.lesson;
};
/** What each of the party still has of their shots and their bottles, by their id: { quiver, shots, goods }. */
const leftOf = F =>
  Object.fromEntries(
    F.heroes.map(h => [
      h.kind,
      { goods: goodsIn(h.goods, BOTTLES), ...(h.quiver && { quiver: h.quiver, shots: h.shots, thrown: armed(h.arms.far)?.thrown }) },
    ]),
  );
/** Takes what a fight has used up from whoever used it. Half of the arrows and the like is found again between the bones, and everything that was thrown, unless the party had to leave it behind. */
function usedUp(S, L, won) {
  share(S);
  for (const id in L) {
    const m = member(S, id),
      q = L[id];
    if (!m) continue;
    const left = goodsIn(q?.goods, BOTTLES),
      n = (q?.quiver || 0) - (q?.shots || 0);
    for (const k of BOTTLES) put(m, k, (left[k] || 0) - (m.goods?.[k] || 0));
    if (n > 0) m.shot = (m.shot || 0) + (q.thrown ? (won ? 0 : n) : Math.ceil(n / 2));
  }
  tally(S);
}
export function won(S, F) {
  const r = roomOf(S),
    had = F.heroes.reduce((n, h) => n + (h.down ? 0 : h.hp), 0),
    slain = F.units.filter(u => u.side === 'foe' && u.dead && !u.fled).length,
    fled = F.units.filter(u => u.fled).length;
  for (const h of F.heroes) {
    const m = member(S, h.kind);
    m.hp = h.down ? Math.ceil(h.max * 0.3) : h.hp;
    if (h.down) S.tally.fell++;
    else mend(m, Math.ceil(h.max * 0.2));
    m.fresh = [];
    m.raised = [];
    // What the next fight was given on top goes first. A fight saved before version 3.38.0 has no `had`, and costs nothing.
    for (const k in h.had || {}) {
      const n = h.had[k] - h.uses[k] - (ABIL[k].sp ? S.next.casts || 0 : 0);
      if (n > 0) (m.spent ||= {})[k] = (m.spent[k] || 0) + n;
    }
  }
  usedUp(S, leftOf(F), true);
  S.next = {};
  S.fight = null;
  moveOn(S);
  S.tally.fights++;
  S.tally.rounds += F.round;
  S.tally.foes += slain;
  const healed = S.party.reduce((n, m) => n + m.hp, 0) - had;
  r.cleared = true;
  const worth = packWorth(r),
    crypt = r.kind === 'crypt';
  // Some enemies carry nothing, and the others carry more for it, so that the average stays what the prices in Vessen were set for.
  const poor = crypt && S.paid !== 0 && dice(S) < 0.2,
    pay = poor ? 0 : Math.round((worth * 1.1 + 8 + S.depth * 4) * ((crypt ? 0.7 : 0.75) + dice(S) * (crypt ? 1 : 0.5)));
  S.gold += pay;
  if (r.kind === 'vault') hoard(S, r, worth);
  // Now and then there is less to find, but the party keeps all of it.
  const all = crypt && !S.haul?.all && dice(S) < 0.35;
  // Whoever lay down for a prayer at the door has been paid for there.
  const rest = laidToRest(r),
    xp = Math.max(0, worth - rest.worth) * 4;
  S.haul = { all, where: foundAt(S, r, F), slain, fled, rest: rest.pack.length, rose: F.units.filter(u => u.risen).length, healed };
  S.paid = pay;
  S.gain = xp;
  S.rose = learnt(S, xp);
  S.stage = 'reward';
  if (r.kind === 'boss') S.flags['boss' + S.depth] = 1;
  // There is only one of him, in both versions.
  if (r.pack.includes('marrow')) S.flags.marrow = 1;
  const o = [];
  // What nobody can use goes to the first in line, who can sell it.
  const find = k => {
    const m = whoFor(S, k);
    o.push({ k: 'find', id: k, who: (m || S.party[0]).id, ...(!m && { idle: 1 }) });
  };
  const other = () =>
    find(
      treasure(
        S,
        S.depth,
        o.map(q => q.id),
      ),
    );
  if (!crypt) {
    if (r.find && !owned(S, r.find)) find(r.find);
    while (o.length < 3) other();
  }
  const W = room(S),
    plus = () => {
      if (W.length) {
        const q = pick(S, W),
          [who, slot] = q;
        W.splice(W.indexOf(q), 1);
        o.push({ k: 'plus', who, slot });
      }
    };
  const hurt = S.party.reduce((n, m) => n + maxOf(m) - m.hp, 0),
    some = n => 5 * Math.floor(dice(S) * n),
    salve = hurt > 30 ? [{ k: 'salve' }] : [];
  // Now and then it is one of the other potions, and the card says what it does.
  const spot = `fight:${r.id}`,
    drinks = n => (isSpecial(S, spot) ? { k: 'brew', id: kindAt(S, spot, 0, true) } : { k: 'potion', n });
  if (all) {
    const gold = { k: 'gold', n: 20 + S.depth * 5 + some(5) },
      L = [drinks(1), gold, ...salve];
    if (dice(S) < 0.5) plus();
    while (o.length < 2) o.push(L.splice(Math.floor(dice(S) * L.length), 1)[0]);
  } else if (o.length < 2) {
    if (dice(S) < 0.6) other();
    plus();
    const L = [drinks(2), { k: 'gold', n: 35 + S.depth * 5 + some(5) }, ...salve];
    if (o.length < 2 && dice(S) < 0.3) plus();
    while (o.length < 3 && L.length) o.push(L.splice(Math.floor(dice(S) * L.length), 1)[0]);
  }
  S.offers = o;
}
/** The chest of a vault has a lock of its own, and can be reached once its guards have fallen. */
function hoard(S, r, worth) {
  const L = S.levels[S.depth],
    [x, y] =
      Object.keys(r.floor.props)
        .find(k => r.floor.props[k] === 'chest')
        ?.split(',')
        .map(Number) || [];
  if (x === undefined) return;
  L.things.push({
    id: 'chest-' + r.id,
    k: 'chest',
    room: r.id,
    x: r.x + x,
    y: r.y + y,
    used: false,
    gold: 20 + S.depth * 8 + Math.round(worth * 0.6),
    potions: 1,
    lock: makeLock(() => dice(S), L.area, S.depth),
  });
}
/** Takes one of the finds, or all of them where the party may keep everything. */
export function take(S, i) {
  if (S.stage !== 'reward' || !S.offers[i]) return false;
  for (const o of S.haul?.all ? S.offers : [S.offers[i]]) gain(S, o);
  const r = roomOf(S),
    b = r.kind === 'boss' && bossAt(S.depth);
  if (S.levels[S.depth].things.some(t => t.room === r.id && t.lock && !t.used))
    S.says = [S.says, 'The chest in this room is locked.'].filter(Boolean).join(' ');
  S.offers = [];
  S.stage = 'walk';
  if (b === 'founder') seat(S, S.levels[S.depth], r);
  S.enc = null;
  if (b) speak(S, b + ':after');
  return true;
}
function gain(S, o) {
  const m = o.who && member(S, o.who);
  if (o.k === 'find') {
    packOf(m).push(o.id);
    S.says = `${GEAR[o.id].n} (${kindWord(o.id)}) is in the bag of ${m.name} now. Choose the portrait of ${m.name} to equip it, or to give it to somebody else.`;
  } else if (o.k === 'plus') {
    improve(m, o.slot);
    S.says = [S.says, `${m.name} uses the ${called(m, o.slot)} from now on.`].filter(Boolean).join(' ');
  } else if (o.k === 'potion' || o.k === 'brew') {
    const got = o.k === 'potion' ? { potions: o.n } : { brews: { [o.id]: 1 } };
    S.says = [S.says, `${inBagOf(got, pocket(S, got))}.`].filter(Boolean).join(' ');
  } else if (o.k === 'gold') S.gold += o.n;
  else for (const q of S.party) mend(q, Math.ceil(maxOf(q) * 0.35));
}
/** When the bellfounder has fallen, the girl can be seen at her rope. */
function seat(S, L, r) {
  const F = r.floor,
    free = [];
  for (let y = 1; y < 9; y++)
    for (let x = 1; x < 10; x++) if (!F.props[[x, y]] && F.h[y][x] < 16) free.push([Math.hypot(x - F.bell.x, y - F.bell.y), x, y]);
  const [, x, y] = free.sort((a, b) => a[0] - b[0])[0];
  L.things.push({ id: 'girl', k: 'event', event: 'ysolde', x: r.x + x, y: r.y + y, used: false });
}
/** With `F` the party can also go home, and what was used up in it stays used up: see `carried`. Whoever tries again begins with everything. */
export const lose = (S, F = null) => {
  S.fight = null;
  if (F && S.enc) S.enc.left = leftOf(F);
  S.stage = 'lost';
  const r = roomOf(S);
  if (r) r.met = 1;
  S.losses = (S.losses | 0) + 1;
};
/** The same fight with new dice. With the old ones, the same orders would lead to the same end. */
export const again = S => {
  if (S.stage !== 'lost' || S.grim) return false;
  S.stage = 'prep';
  S.enc.seed = Math.floor(dice(S) * 1e9);
  return true;
};
/** Carried home: nothing found is lost, but half of the gold is. Everybody is healed for it, or a beaten party without gold could never recover, and the enemies keep some of their wounds. */
export function carried(S) {
  if (S.stage !== 'lost' || S.grim) return false;
  S.gold = S.gold >> 1;
  const r = roomOf(S);
  if (r) r.worn = (r.worn || 0) + 1;
  usedUp(S, S.enc?.left || {}, false);
  for (const m of S.party) m.hp = maxOf(m);
  S.enc = null;
  return toTown(S);
}
/** Whoever has lost the most hit points, or undefined if nobody is hurt. */
export const worst = S => S.party.filter(m => m.hp < maxOf(m)).sort((a, b) => maxOf(b) - b.hp - maxOf(a) + a.hp)[0];
/** Those who still have the healing prayer `k`, as [person, how often], the one with the most first. */
const healers = (S, k) =>
  S.party
    .map(m => [m, castsLeft(m).find(q => q.k === k)?.left || 0])
    .filter(q => q[1] > 0)
    .sort((a, b) => b[1] - a[1]);
/** Whether a spell of silence lies on the place where the party stands in the halls. */
const hushed = (S, at) => !!at && !!S.levels[S.depth] && isSilent(roomAt(S.levels[S.depth], Math.floor(at.x), Math.floor(at.y))?.name);
/** The healing prayer that would be used next in the halls, as { k, left }, or undefined. In a silent room only Lay on Hands is left. The stronger one is kept for later, and Lay on Hands, which no weapon improves, for last. */
export const nextCure = (S, at = S.pos) =>
  (hushed(S, at) ? ['lay'] : ['cure', 'serious', 'lay'])
    .map(k => ({ k, left: healers(S, k).reduce((n, q) => n + q[1], 0) }))
    .find(q => q.left);
/** Puts found potions into the bag of `m`, and returns who has them, or null if there were none. */
export function pocket(S, { potions = 0, brews }, m = finder(S)) {
  const all = goodsIn({ ...brews, potion: potions });
  for (const k in all) receive(S, k, all[k], m);
  return Object.keys(all).length ? m : null;
}
/** Says in whose bag found potions are. */
export const inBagOf = (got, m) =>
  `${(s => s[0].toUpperCase() + s.slice(1))(wordsOf(got).join(' and '))} ${countOf(got) > 1 ? 'are' : 'is'} in the bag of ${m.name} now`;
/** How many potions could heal somebody in the halls. */
export const healing = S => (S.potions || 0) + (S.brews?.xheal || 0);
/** Between fights a potion or a prayer goes to whoever needs it most, and heals as much as in a fight. */
function healNow(S, n, how) {
  const m = worst(S),
    was = m.hp;
  mend(m, n);
  return line(S, `${how(m)}: +${m.hp - was} hit points.`);
}
export function drink(S) {
  if (S.stage !== 'walk' || !healing(S) || !worst(S)) return false;
  share(S);
  // Whoever needs it drinks their own. If they have none, somebody hands them one.
  if (!(S.potions > 0)) {
    // The strong ones are kept until there are no others.
    spend(S, 'xheal', worst(S));
    const [n, s, p] = BREWS.xheal.heals;
    let sum = p;
    for (let i = 0; i < n; i++) sum += 1 + Math.floor(dice(S) * s);
    return healNow(S, sum, m => `${m.name} drinks a strong potion`);
  }
  spend(S, 'potion', worst(S));
  return healNow(S, 6 + 2 + Math.floor(dice(S) * 4) + Math.floor(dice(S) * 4), m => `${m.name} drinks a potion`);
}
export function tend(S) {
  const k = nextCure(S)?.k,
    [c] = k ? healers(S, k)[0] : [];
  if (S.stage !== 'walk' || !c || !worst(S)) return false;
  (c.spent ||= {})[k] = (c.spent[k] || 0) + 1;
  const F = full(c),
    [n, s, p] = cureOf(k, F.dmg, F.heal, c.talents);
  let sum = p;
  for (let i = 0; i < n; i++) sum += 1 + Math.floor(dice(S) * s);
  return healNow(S, sum, m => `${c.name} ${k === 'lay' ? 'uses' : 'casts'} ${ABIL[k].n}${m === c ? '' : ` on ${m.name}`}`);
}
/** Camping gear is sold in Vessen for a lot of gold, and used up by one rest anywhere in the halls. `S.camps` is how many the party has, in whoever's bag. */
export function pitch(S) {
  if (S.stage !== 'walk' || !(S.camps > 0)) return false;
  S.stage = 'camp';
  return true;
}
export function strike(S) {
  if (S.stage !== 'camp') return false;
  S.stage = 'walk';
  return true;
}
/** Everybody is healed, because a night at the inn with Brother Anselm next door costs far less. */
export function camp(S) {
  if (S.stage !== 'camp' || !(S.camps > 0)) return false;
  spend(S, 'camp');
  for (const m of S.party) m.hp = maxOf(m);
  S.stage = 'walk';
  rested(S);
  return true;
}
/** The spells and the prayers that somebody has ready, as often as each was chosen. */
const spellsOf = m => m.spells.filter(k => SPELLBOOK.includes(k)).slice(0, slots(m));
const prayersOf = m => (m.prayers || []).slice(0, praying(m));
/** Everything that somebody can use only so often between two rests: { k, n, left }. */
export const castsLeft = m =>
  [...new Set([...kitOf(m.cls, m.wep, m), ...spellsOf(m), ...m.talents.map(t => TALENTS[t].ab)])]
    .filter(k => ABIL[k]?.uses)
    .map(k => {
      const n = usesOf(k, [...spellsOf(m), ...prayersOf(m)], m.finds, m.talents);
      return { k, n, left: Math.max(0, n - (m.spent?.[k] || 0)) };
    });
/** What somebody has to shoot or throw until the next rest, as { ammo, n, left }, or null. `m.shot` is how many are gone. */
export function stockOf(m) {
  const k = armsOf(m.cls, m.wep).far,
    W = k && !m.finds.includes('quiver') && armed(k);
  return W ? { ammo: W.ammo, ...(W.thrown && { thrown: 1 }), n: W.carry, left: Math.max(0, W.carry - (m.shot || 0)) } : null;
}
/** Whoever has only a third of it left, or less. */
export const shortOf = S =>
  S.party.filter(m => {
    const Q = stockOf(m);
    return Q && Q.left * 3 <= Q.n;
  });
/** Whoever has used up a spell or a prayer, which only a rest brings back. */
export const wearyOf = S => S.party.filter(m => castsLeft(m).some(q => q.left < q.n));
/** 'spells' or 'prayers', when nobody can cast any more of them before a rest, or ''. One spell cast is nothing to report: that is so after almost every fight. */
export const goneOf = S => {
  const all = S.party.flatMap(castsLeft),
    gone = k => {
      const L = all.filter(q => ABIL[q.k][k]);
      return L.length > 0 && L.every(q => !q.left);
    };
  // One more cast of each for the next fight means that there are spells after all.
  return gone('sp') && !S.next?.casts ? 'spells' : gone('pr') ? 'prayers' : '';
};
/** How much is left of the spells ('sp') or the prayers ('pr') of the whole party, as { left, n }, with what the next fight adds. */
export function reserveOf(S, kind) {
  const L = S.party.flatMap(castsLeft).filter(q => ABIL[q.k][kind]),
    more = kind === 'sp' ? S.next?.casts || 0 : 0;
  return { left: L.reduce((a, q) => a + q.left + more, 0), n: L.reduce((a, q) => a + q.n, 0) };
}
/** How well the party is prepared for another fight: 'fresh', 'ready', 'low' or 'rest', when it should rest first. Wounds are another matter, because the inn heals nobody. */
export function readyOf(S) {
  const Q = [reserveOf(S, 'sp'), reserveOf(S, 'pr')].filter(q => q.n),
    least = Math.min(1, ...Q.map(q => q.left / q.n)),
    dry = S.party.some(m => stockOf(m)?.left === 0);
  if (goneOf(S) || least <= 1 / 3 || dry) return 'rest';
  if (least <= 2 / 3 || shortOf(S).length) return 'low';
  return wearyOf(S).length || S.party.some(m => m.shot > 0) ? 'ready' : 'fresh';
}
/** Mages choose their spells and clerics their prayers when the party has rested, in a camp or at the inn, and at no other time. */
export const choosersOf = S => S.party.filter(m => isA(m, 'mage', 'cleric'));
/** How many more spells and prayers somebody could take. */
export const openFor = m => [Math.max(0, slots(m) - m.spells.length), Math.max(0, praying(m) - (m.prayers || []).length)];
/** Who still has spells or prayers to choose. Nobody goes into the abbey, or on from a rest, before that is done. */
export const lackingOf = S => choosersOf(S).filter(m => openFor(m).some(n => n > 0));
/** Whether somebody has to sleep before choosing. Otherwise a spell that is used up could be exchanged for a fresh one at the gate. */
export const mustSleep = S => lackingOf(S).length > 0 && wearyOf(S).length > 0;
function rested(S) {
  for (const m of S.party) m.spent = {};
  // Every quiver is full again, also of the weapons in a bag, and undoing a purchase must not empty one.
  const all = [...S.party, ...(S.deals || []).flatMap(q => q.was.party)];
  for (const m of all) {
    m.shot = 0;
    delete m.low;
    for (const a of m.pack || []) if (a.k) a.shot = 0;
  }
  if (choosersOf(S).length) S.stage = 'spells';
}
/** What a bed at the inn costs each person. */
const BED = 3;
/** The price of a night for everybody. A party that cannot pay it sleeps for nothing, or it could be left without spells and without a way to earn. */
export const nightCost = S => {
  const n = BED * S.party.length;
  return S.gold < n ? 0 : n;
};
/** Whether a night would bring anything back. */
export const tired = S => !!(wearyOf(S).length || S.party.some(m => m.shot > 0));
/** Whoever is rested can still choose other spells and prayers at the inn. Nobody needs a bed for that, so it costs nothing. */
export const mayChoose = S => S.stage === 'town' && !tired(S) && choosersOf(S).length > 0;
export function choose(S) {
  if (!mayChoose(S)) return false;
  S.stage = 'spells';
  S.anew = 1;
  return true;
}
/** A night at the inn. Wounds are left to the chapel. */
export function sleep(S) {
  if (S.stage !== 'town') return false;
  S.gold -= nightCost(S);
  rested(S);
  return true;
}
export function wake(S) {
  if (S.stage !== 'spells' || lackingOf(S).length) return false;
  S.stage = S.depth ? 'walk' : 'town';
  delete S.first;
  delete S.anew;
  return true;
}

// ---------- talents
export const why = (m, id) => bar(id, m.talents, m.points, m.cls, m.level);
/** Whether somebody has a point for a talent that is open to them. A point that has to wait for a second one does not count: nobody may be told to spend it. */
export const mayLearn = m => m.points > 0 && choicesOf(m.cls).some(t => !why(m, t));
/** How many points somebody can spend now, on talents and on ability scores. */
export const pointsOf = m => (mayLearn(m) ? m.points : 0) + (canRaise(m) ? m.raise : 0);
export function learn(S, id, t) {
  const m = member(S, id);
  if (!m || why(m, t)) return false;
  m.points -= cost(t, m.cls);
  m.talents.push(t);
  m.fresh.push(t);
  m.hp += TALENTS[t].hp || 0;
  return true;
}
export function unlearn(S, id, t) {
  const m = member(S, id);
  if (!m?.fresh.includes(t)) return false;
  const L = m.talents.filter(q => q !== t);
  if (holds(t, m.talents, m.cls)) return false;
  m.talents = L;
  m.fresh = m.fresh.filter(q => q !== t);
  m.points += cost(t, m.cls);
  // The hit points that came with it go again, or taking it back would heal.
  m.hp = Math.max(1, Math.min(maxOf(m), m.hp - (TALENTS[t].hp || 0)));
  m.spells = m.spells.slice(0, slots(m) || m.spells.length);
  return true;
}
/** Spends an ability point. Like a talent, it can be taken back until the next fight is won. */
export function raise(S, id, k) {
  const m = member(S, id);
  if (!m || !(m.raise > 0) || !(m.ab[k] < RAISE_TO)) return false;
  const was = maxOf(m);
  m.raise--;
  m.ab[k]++;
  (m.raised ||= []).push(k);
  m.hp += maxOf(m) - was;
  return true;
}
export function lower(S, id, k) {
  const m = member(S, id),
    i = m?.raised?.indexOf(k) ?? -1;
  if (i < 0) return false;
  const was = maxOf(m);
  m.raised.splice(i, 1);
  m.raise++;
  m.ab[k]--;
  m.hp = Math.max(1, m.hp + maxOf(m) - was);
  return true;
}
export const canRaise = m => m.raise > 0 && Object.values(m.ab).some(v => v < RAISE_TO);
export const canGrow = S => canLearn(S) || S.party.some(canRaise);
export const canLearn = S => S.party.some(mayLearn);

/** In front of the wheel of the cistern, looking at it. */
function beforeWheel(L) {
  const t = L.things.find(q => q.event === 'cistern'),
    R = Cistern.cisternOf(L),
    x = t.x - R.x,
    y = t.y - R.y,
    [a, b] = !y ? [0, -1] : !x ? [-1, 0] : y === R.floor.h.length - 1 ? [0, 1] : [1, 0];
  return { x: t.x + 0.5 - a * 0.4, y: t.y + 0.5 - b * 0.4, a: Math.atan2(b, a) };
}
/** Whether the game that was read last had been damaged and was put right. */
export const repaired = () => mended() > 0;
/** A game read back from a save, or null if it cannot be used. Anything a later version adds must get its default here. */
export function load(text) {
  try {
    // The librarians of version 4.72.0 had other names.
    const S = JSON.parse(text?.replaceAll('"deadcleric"', '"friar"').replaceAll('"deadmage"', '"bard"') ?? null);
    if (!S || S.v !== 3 || !S.party?.length || !check(S)) return null;
    for (const k in S.past || {}) if (S.past[k]?.k && !GEAR[S.past[k].k]) S.past[k].k = null;
    if (S.past?.gift && !S.past.gift.k) delete S.past.gift;
    S.next ||= {};
    S.flags ||= {};
    S.heard ||= {};
    // A room with this name never had anything of a cistern in it.
    for (const L of Object.values(S.levels || {}))
      for (const r of L.rooms || []) if (r.name === 'The Dry Cistern') r.name = 'The Old Storeroom';
    S.offers ||= [];
    S.told ||= [];
    for (const m of S.party) {
      m.finds = m.finds.filter(k => GEAR[k]);
    }
    for (const m of [...S.party, ...(S.recruits ||= []), ...(S.friends || [])]) {
      Object.assign(m, renew(m.talents, m.fresh));
      for (const k of ['talents', 'fresh']) m[k] = m[k].filter(t => TALENTS[t]);
      if (m.tale && !TALES[m.tale.id]) delete m.tale;
      if (!S.trees) Object.assign(m, exchanged(m));
      if (m.core && !CORES[m.core]) delete m.core;
      if (m.core2 && (!CORES[m.core2] || !m.core)) delete m.core2;
      m.raise ??= raisesBy(m.level);
      m.raised ||= [];
      /* before there was a choice, everybody was what their picture shows */ m.sex = sexOf(m);
      m.wep = weaponOf(m);
      if (!CANTRIPS.includes(m.cantrip)) delete m.cantrip;
      if (m.prayers) m.prayers = m.prayers.filter(k => PRAYERBOOK.includes(k));
      /* before there was a choice, everybody had the same */ chooses(m);
      if (m !== leaderOf(S.party) && !leaningOf(m)) m.lean = guessLeaning(m);
    }
    S.trees = 1;
    for (const u of S.fight?.units || [])
      if (u.tal) u.tal = renew(u.tal).talents;
      else if (['friar', 'bard'].includes(u.kind)) u.name = FOES[u.kind].name;
    // Before version 4.55.0 the party had one bag, and the shops had other ways to take something back.
    packOf(S.party[0]).push(...(S.bag || []));
    for (const k of ['bag', 'sold', 'forged']) delete S[k];
    for (const m of [...S.party, ...S.recruits, ...(S.friends || [])])
      if (m.pack) m.pack = m.pack.filter(k => (k?.k ? WEAPONS[k.k] : GEAR[k]));
    // Before version 4.59.0 a magic weapon had the shape of the ordinary one, which stayed with whoever had it and gave it its improvements.
    for (const m of S.party) {
      const f = at(m, 'weapon');
      if (!f || (m.wep === GEAR[f].arm && !m.plus.w)) continue;
      m.finds = m.finds.filter(k => k !== f);
      if (fits(f, m)) wear(f, m);
      else packOf(m).push(f);
      delete S.deals;
    }
    // Before version 3.11.0 boots and slippers could be worn together. The second pair goes into the bag.
    for (const m of S.party)
      for (const k of m.finds.filter((q, i, L) => L.slice(0, i).filter(z => placeOf(z) === placeOf(q)).length >= roomIn(placeOf(q)))) {
        m.finds.splice(m.finds.lastIndexOf(k), 1);
        packOf(m).push(k);
      }
    // Before version 3.4.0 nobody could exchange a weapon, and it was not written down who had been to the abbey.
    if (S.deepest) for (const m of S.party) m.trod ??= S.stage === 'town' && S.visit === S.made && m.since === S.visit ? 0 : 1;
    for (const m of [...S.recruits, ...(S.friends || [])]) if (m.fee === 0) m.trod ??= 1;
    // Before version 3.19.0 it was not written down that the abbot's list had been read.
    if (Object.values(S.levels).some(L => L?.things?.some(t => t.note === 'list' && t.used))) S.flags.list = 1;
    // Before version 4.111.1 somebody could still be dead from an early version, and the chapel called them back for gold. Now they are alive again when the game is loaded.
    for (const m of S.party) if (m.hp <= 0) m.hp = Math.ceil(maxOf(m) / 2);
    // Before version 3.39.0 rooms had raised floors.
    flatten(S.fight);
    for (const L of Object.values(S.levels)) for (const r of L?.rooms || []) flatten(r.floor);
    // Before version 3.41.0 there were campfires in place of the lanterns, and no camping gear.
    if (S.camps === undefined) {
      S.camps = 0;
      if (S.stage === 'camp') {
        S.stage = 'walk';
        S.talk = null;
      }
    }
    // Before version 4.143.0 potions and camping gear belonged to nobody in particular.
    share(S);
    for (const L of Object.values(S.levels)) if (L) addLantern(L);
    // Before version 4.24.2 the thirty-one beds were a single one at the end of a hall.
    for (const d in S.levels) if (S.levels[d]) houseBeds(S.levels[d], +d === S.depth ? S.enc?.room : null, +d === S.depth ? S.pos : null);
    // Before version 4.48.0 the cistern was only its wheel. Whoever is standing at it goes along.
    for (const d in S.levels)
      if (S.levels[d]) {
        const here = +d === S.depth,
          talks = here && S.talk?.id === 'cistern';
        if (houseCistern(S.levels[d], here ? S.enc?.room : null, here && !talks ? S.pos : null) && talks) S.pos = beforeWheel(S.levels[d]);
      }
    // Before version 4.8.0 a room had one attempt for the whole party, and each skill was used up until the next rest.
    for (const L of Object.values(S.levels))
      for (const r of L?.rooms || [])
        if (r.tried) {
          r.tries ||= [{ ...r.tried, who: S.party.find(m => m.did?.[r.tried.k])?.id }];
          delete r.tried;
        }
    for (const m of S.party) delete m.did;
    if (S.stage === 'camp' && !S.camps) S.stage = 'walk';
    if (S.stage === 'lantern' && !litOn(S, S.depth)) {
      S.stage = S.depth ? 'walk' : 'town';
      S.talk = null;
    }
    if (S.stage === 'fight' && !S.fight) S.stage = 'prep';
    if (['prep', 'skills', 'reward', 'lost'].includes(S.stage) && !S.enc) S.stage = S.depth ? 'walk' : 'town';
    if (S.stage !== 'fight') delete S.drill;
    if (['found', 'lock'].includes(S.stage) && !S.levels[S.depth]?.things.some(t => t.id === (S.talk?.found ?? S.talk?.lock))) {
      S.stage = S.depth ? 'walk' : 'town';
      S.talk = null;
    }
    return S;
  } catch {
    return null;
  }
}

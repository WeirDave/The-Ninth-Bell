// What lasts between games: a book of every game that came to an end, and what one of them leaves for the next. Plain data and no drawing.
//
// The book is kept apart from the saved game, so that deleting a game does not touch it. A new game gets what was left once, in `S.past`,
// and from then on it is part of that game, so that a saved game is the same whatever is added to the book later.
//   an entry: { id, end, d, party: [{ name, cls, race, look, sex?, hair?, cloth?, level, wep, plus, finds }], fights, foes, fell, tales, keep?, left?, found?, seen?, extra? }
//     id     the seed of the game, which no two games share. A game that is shown twice is written down once.
//     ends   every ending that this game has seen, if there is more than one: the last page leads back to the rope. It is still one entry,
//            so whatever it leaves for the next game is left once.
//     end    how it ended the last time, as in ENDINGS in story.js, or 'fallen'. `d` is the deepest level, or the one where the party fell.
//     tales  the stories of companions that were brought to an end, as 'reed:a'.
//     keep   the find that the hero left behind. `left` is what lies in the pack of a fallen party, and `found` says that a later one has taken it.
//     seen   the events and notes that the party came across, so that the next game can begin with others. `extra` holds its added rules.
//   S.past: { gift: { k, by }, grave: { k, by, d, others, id } }, each with `had` once the party has it. Either can be missing.
import { GEAR, numberOf } from './rules.js';
import { CLASSES, RACES } from './party.js';
import { leaderOf } from './classes.js';
import { rulesIn } from './extra-rules.js';
import { LATE_FROM } from './late.js';

/** More games than anybody plays, so that the book cannot fill the storage that the saved game needs as well. */
const MOST = 200;
export const FELL = 'fallen';

/** Every ending of a game in the book. */
const endsOf = e => e.ends || [e.end];
/** The entry with these endings added to the one it has. A list is only kept if there is more than one. */
function withEnds(e, more) {
  const L = [...new Set([...(Array.isArray(more) ? more.filter(k => typeof k === 'string' && k !== FELL) : []), e.end])];
  delete e.ends;
  if (L.length > 1 && e.end !== FELL) e.ends = L;
  return e;
}
const sound = m => m && CLASSES[m.cls] && RACES[m.race] && typeof m.name === 'string';
/** The book read back from storage. An entry that cannot be used is left out, and whatever is broken gives an empty book. */
export function load(text) {
  try {
    const L = JSON.parse(text)?.games;
    if (!Array.isArray(L)) return [];
    return L.filter(e => e && typeof e.end === 'string' && Array.isArray(e.party) && e.party.length && e.party.every(sound))
      .map(e => ({
        ...e,
        ...(e.seen && { seen: ids(e.seen) }),
        ...(e.extra && { extra: rulesIn(e.extra) }),
        tales: Array.isArray(e.tales) ? e.tales : [],
        keep: GEAR[e.keep] ? e.keep : null,
        left: GEAR[e.left] ? e.left : null,
        party: e.party.map(m => ({
          ...m,
          look: m.look || 0,
          plus: { w: 0, a: 0, ...m.plus },
          finds: (m.finds || []).filter(k => GEAR[k]),
        })),
      }))
      .map(e => withEnds(e, e.ends));
  } catch {
    return [];
  }
}
/** Adds the games of another book, which comes from a file. A game that is in both stays where it is here. */
export function join(book, more) {
  for (const e of more) {
    const o = book.find(q => q.id === e.id);
    if (!o) {
      book.push(e);
      continue;
    }
    if (e.found) o.found = 1;
    if (e.end !== FELL) withEnds(o, [...endsOf(o), ...endsOf(e)]);
  }
  if (book.length > MOST) book.splice(0, book.length - MOST);
  return book;
}
const ids = L => (Array.isArray(L) ? L.filter(q => typeof q === 'string') : []);
/** Every event and note that any of these games has shown. */
export const met = book => [...new Set(book.flatMap(e => e.seen || []))];
/** Those that this game has shown so far. What somebody opened and left lying counts as well. */
export const shown = S => [
  ...new Set(
    Object.values(S.levels)
      .flatMap(L =>
        (L?.things || [])
          .filter(t => t.used || (t.event && Object.keys(S.heard || {}).some(k => k.startsWith(t.event + '/'))))
          .map(t => t.event || t.note),
      )
      .filter(Boolean),
  ),
];
export const save = book => JSON.stringify({ v: 1, games: book });

/** How good a find is, for the choice of what is left behind. */
const worth = k => {
  const g = GEAR[k];
  return numberOf(k) * 10 + (g.hit || 0) + (g.dmg || 0) + (g.ac || 0) + (g.all || 0) * 9 + (g.fire || 0) * 3 + (g.regen || 0);
};
const best = L => [...L].sort((a, b) => worth(b) - worth(a));
const findsOf = m => [...m.finds, ...(m.pack || []).filter(k => GEAR[k])];
/** What the hero can leave behind: whatever they wear or carry, the best first. */
export const mayLeave = S => best(findsOf(leaderOf(S.party)));

/**
 * Writes a game that is over into the book. `end` is the ending, or FELL. Returns the entry. A game that is there already, because it went
 * back to the rope, is brought up to date in its place. What the hero chose to leave behind stays chosen for as long as they still have it.
 */
export function write(book, S, end) {
  const old = book.find(e => e.id === S.seed);
  if (old && (end === FELL || old.end === FELL)) return old;
  const all = best(S.party.flatMap(findsOf)),
    T = S.tally,
    known = [...S.party, ...(S.friends || []), ...(S.recruits || [])];
  const e = {
    id: S.seed,
    end,
    d: end === FELL ? S.depth : S.deepest,
    fights: T.fights,
    foes: T.foes,
    fell: T.fell,
    tales: known.filter(m => m.tale?.at === 3).map(m => `${m.tale.id}:${m.tale.end}`),
    // The book has no ids, so the player's own character comes first in it, wherever they walked.
    party: [leaderOf(S.party), ...S.party.filter(m => m !== leaderOf(S.party))].map(
      ({ name, cls, race, look, sex, hair, cloth, level, wep, plus, finds }) => ({
        name,
        cls,
        race,
        look,
        ...(sex && { sex }),
        ...(hair && { hair }),
        ...(cloth && { cloth }),
        level,
        wep,
        plus: { ...plus },
        finds: [...finds],
      }),
    ),
    keep: null,
    left: null,
    seen: shown(S),
    ...(S.extra && { extra: [...S.extra] }),
  };
  if (end === FELL) e.left = all[0] || null;
  else e.keep = mayLeave(S)[0] || null;
  if (old) {
    if (mayLeave(S).includes(old.keep)) e.keep = old.keep;
    const had = endsOf(old);
    return withEnds(Object.assign(old, e), had);
  }
  book.push(e);
  if (book.length > MOST) book.splice(0, book.length - MOST);
  return e;
}

/** What a new game gets from the book: the find of the last hero who saw an ending, and the pack of the last party that fell and has not been found. */
export function bequest(book) {
  const h = book.findLast(e => e.end !== FELL && e.keep),
    f = book.findLast(e => e.end === FELL && !e.found && e.d),
    past = {};
  if (h) past.gift = { k: h.keep, by: h.party[0].name };
  // No game holds the same find twice.
  if (f)
    past.grave = {
      k: f.left === h?.keep ? null : f.left,
      by: f.party[0].name,
      others: f.party.slice(1).map(m => m.name),
      d: f.d,
      id: f.id,
    };
  return h || f ? past : null;
}
/** Crosses off the pack that this game has taken. Returns whether anything changed. */
export function cross(book, S) {
  const G = S?.past?.grave,
    e = G?.had && book.find(q => q.id === G.id);
  if (!e || e.found) return false;
  e.found = 1;
  return true;
}

/** Whether Joss has something for the party. The better it is, the deeper they must have been, or the first levels would be no trouble at all. */
export const waiting = S =>
  !!S?.past?.gift && !S.past.gift.had && S.deepest >= Math.max(1, numberOf(S.past.gift.k), GEAR[S.past.gift.k].late ? LATE_FROM : 0);
/** Finds that are still on their way to this party, so that they do not turn up anywhere else. */
export const promised = S => [S.past?.gift, S.past?.grave].filter(q => q && !q.had).map(q => q.k);

/** How often each ending has been seen, and which stories have been brought to an end. */
export const seen = book => ({
  ends: book.flatMap(endsOf).reduce((o, k) => {
    o[k] = (o[k] || 0) + 1;
    return o;
  }, {}),
  tales: new Set(book.flatMap(e => e.tales.map(t => t.split(':')[0]))),
});

// ---------- the words. The same format as in story.js.
export const PAST = {
  gift: {
    n: 'A Parcel',
    role: 'Innkeeper',
    who: 'innkeeper',
    nodes: {
      a: {
        t: `"Before I forget," says Joss, and he puts a parcel on the counter. It is wrapped in oilcloth and tied with a good knot. "This was on the shelf when I took over the inn. It says that it is for somebody who goes down there and comes up again. Well, that is you." On the label is a name that he has never heard: {past}.`,
        o: [
          {
            n: 'Open the parcel.',
            ok: {
              say: `Inside, wrapped in an old shirt, is this: {thing}. There is a card with it. "It has served me well," says the card. "Now it is your turn. Be kind to the girl."`,
              fx: { past: 'gift' },
            },
          },
        ],
      },
    },
  },
  place: {
    n: 'Somebody Was Here Before',
    who: null,
    back: [
      'The pack still leans against the wall. {past}, says the name inside the flap.',
      'Nobody has touched the pack. It is still waiting for {past}.',
    ],
    nodes: {
      a: {
        t: `A pack is leaning against the wall, buckled and neat, as if its owner had only gone round the corner. There is a name inside the flap: {past}.{others} There is nobody here. Somebody came this far, and did not come back for it.`,
        o: [
          {
            n: 'Say the name aloud, and take what is in the pack.',
            ok: {
              say: `It echoes for a long time. At the bottom of the pack is this: {thing}. There is a scrap of paper as well. "If you can read this, you have come as far as we did," it says. "Go on from here."`,
              fx: { past: 'grave' },
            },
          },
          { n: 'Leave the pack where it is.', to: null, later: 1 },
        ],
      },
    },
  },
};
for (const k in PAST) {
  const T = PAST[k];
  T.id = 'past:' + k;
  T.start = 'a';
  T.back ||= [];
  for (const q in T.nodes) T.nodes[q].at = `${T.id}/${q}`;
}
const listed = L => (L.length > 1 ? `${L.slice(0, -1).join(', ')} and ${L.at(-1)}` : L[0]);
/** Puts the names from an earlier game into a text. */
export function named(t, S) {
  if (!t.includes('{past}') && !t.includes('{thing}')) return t;
  const q = S?.past?.[S.talk?.id === 'past:gift' ? 'gift' : 'grave'],
    L = q?.others || [];
  return t
    .replaceAll('{past}', q?.by || 'Somebody')
    .replaceAll('{thing}', q?.k ? GEAR[q.k].n : 'two healing potions')
    .replaceAll('{others}', L.length ? ` Below it ${L.length > 1 ? 'are the names' : 'is the name'} of ${listed(L)}.` : '');
}

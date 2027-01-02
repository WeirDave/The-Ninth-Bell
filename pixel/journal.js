// The journal: an open book with the quests that the party has taken on, what it has done, and every note that it has read.
// Nothing of it is saved. All of it follows from what the saved game holds anyway, so a game from any version has one.
import { AREAS, EVENTS, GOALS, LEVELS, NOTES, check, talkOf } from './story.js';
import { talesOf } from './tales.js';
import {
  g,
  W,
  H,
  CR,
  DIM,
  GOLD,
  big,
  button,
  digit,
  dot,
  fine,
  glyph,
  inBox,
  panel,
  rect,
  right,
  text,
  touch,
  tw,
  ui,
  wideButton,
  wrap,
} from './draw.js';
import { bigger } from './bar.js';
import { finer } from './shade.js';
import { cap } from './keys.js';
import { K, large } from './large.js';
import { SFX } from './sound.js';
import { leaderOf } from './classes.js';
import { noise } from './noise.js';
import { opinion } from './standing.js';

// ---------- what the party knows. An entry may only say what somebody has told the party, or what it has read or seen.

const flag = (S, k) => check({ flag: k }, S),
  things = S => Object.entries(S.levels || {}).flatMap(([d, L]) => (L?.things || []).map(t => ({ ...t, d: +d })));
/** Whether the party has read one part of a conversation, such as 'bastien/boy'. Games from before version 3.4.0 did not write that down, so no entry may need it to go on once a flag is set. */
const heard = (S, at) => Object.keys(S.heard || {}).some(k => k.startsWith(at + ':'));
const thing = (S, id) => things(S).find(t => t.k === 'event' && t.event === id),
  used = (S, id) => !!thing(S, id)?.used;
/** Something in the halls that was looked at and left as it was. */
const left = (S, id) => heard(S, id + '/a') && !!thing(S, id) && !used(S, id);
const on = (S, id) => `level ${thing(S, id)?.d || EVENTS[id].depth}`;

/**
 * Every quest: { id, n, t, done }. `n` is its name and may depend on what is known. `t` gives what is known and what to do next, or '' for
 * as long as the party has not heard of it. `done` gives how it ended, or something false.
 */
const QUESTS = [
  {
    id: 'bell',
    n: 'The ninth bell',
    done: S =>
      flag(S, 'end_home') || flag(S, 'end_eight') || flag(S, 'end_rope') || flag(S, 'end_break')
        ? 'The ninth bell does not ring any more.'
        : '',
    t: S =>
      flag(S, 'founder')
        ? 'The child at the rope is on level 6, and nobody stands between her and us any more.'
        : flag(S, 'corvane')
          ? 'A lost child is ringing the ninth bell, so that somebody comes for her. The dead heard her, and have only been looking for her. She is far below, on level 6.'
          : flag(S, 'prior')
            ? 'The abbot had the tongues of the eight bells taken out, so that he could hear the ninth. It has been ringing for a very long time. Abbot Corvane is on level 4, in the Ossuary.'
            : flag(S, 'odile') || S.deepest
              ? `The way down starts at the abbey gate. Prior Aldous has the key to the lower stairs. He is on level 2, and Abbot Corvane is somewhere below him.${flag(S, 'wat') ? ' The mother of the prior called him Wat.' : ''}`
              : 'For forty nights the eight bells of the abbey have been silent, and a ninth has been ringing under the ground. When it rings, the dead go home and knock.',
  },
  {
    id: 'tenth',
    n: 'The tenth bell',
    done: S => flag(S, 'founder') && 'The mould cracked from top to bottom, and the metal ran away. There will be no tenth bell.',
    t: S =>
      flag(S, 'corvane')
        ? `Halvard Morrow, the father of the child, is casting it on level 6. It will call the living as well as the dead. He has to be stopped.${heard(S, 'bastien/deaf') ? ' He is deaf, so whatever we want to tell him has to be shown to him, or written down.' : ''}`
        : '',
  },
  {
    id: 'name',
    n: S =>
      flag(S, 'corvane')
        ? 'The name of the girl'
        : ['innkeeper/gran', 'perpetua/rec', 'perpetua/letters', 'perpetua/shoe'].some(k => heard(S, k)) || !flag(S, 'shoe')
          ? 'The girl from the river gate'
          : 'A small shoe',
    done: S => flag(S, 'written') && 'She is Ysolde Morrow. Miss CJ has written it in the burial book, where there was only a number.',
    t: S =>
      flag(S, 'name')
        ? `She is called Ysolde${flag(S, 'corvane') ? ', and she will go with somebody who knows her name' : heard(S, 'perpetua/shoe') ? ' Morrow' : ''}. Miss CJ at the schoolhouse can write it in the burial book of Vessen.`
        : flag(S, 'shoe') && flag(S, 'corvane')
          ? "She is the daughter of Halvard Morrow, and we have a child's shoe with a Y and an M stitched inside. Miss CJ at the schoolhouse can find both in the old christening book."
          : flag(S, 'shoe') && heard(S, 'perpetua/letters')
            ? "We have a child's shoe with a Y and an M stitched inside. Five girls in the old christening book had those letters, and one of them was the daughter of a bellfounder. Miss CJ will not guess. She wants to know whose child it was."
            : flag(S, 'shoe')
              ? "We have a child's shoe that was found at the river gate. A Y and an M are stitched inside. Miss CJ at the schoolhouse might know whose letters they are."
              : flag(S, 'corvane')
                ? heard(S, 'perpetua/how')
                  ? 'She will not go with a stranger. Halvard Morrow kept a daybook on level 5, where he cast his bells. Anything of hers with a letter or two on it would help Miss CJ as well.'
                  : 'She will not go with a stranger, so we have to find out what she is called. Miss CJ at the schoolhouse knows the old books.'
                : heard(S, 'perpetua/whose')
                  ? 'She went under the ice before the abbey was built, and nobody wrote down who she was. Miss CJ would like to see anything of hers, or any papers of the old bellfounder.'
                  : heard(S, 'perpetua/rec')
                    ? 'She was about nine, and she went through the ice in the year before the abbey was built. The clerk only gave her a number.'
                    : heard(S, 'innkeeper/gran')
                      ? `She went under the ice before the abbey was built, and nobody knew what she was called.${heard(S, 'innkeeper/girl') ? ' If it was ever written down, Miss CJ at the schoolhouse has it.' : ''}`
                      : '',
  },
  {
    id: 'odile',
    n: 'News for Odile Marrick',
    done: S =>
      flag(S, 'paid2') && (flag(S, 'paid1') || !flag(S, 'prior')) && 'She knows who is ringing the bell, and she has paid for the news.',
    t: S =>
      flag(S, 'corvane') && !flag(S, 'paid2')
        ? 'The reeve does not know yet that it is a child who is ringing the bell. She will pay for the news.'
        : flag(S, 'prior') && !flag(S, 'paid1')
          ? 'Prior Aldous has fallen. The reeve will want to hear it, and she will pay for the news.'
          : flag(S, 'paid1')
            ? 'She has paid the first part of the money. The abbot is the next one down.'
            : '',
  },
  {
    id: 'tam',
    n: 'Edda and Tam',
    done: S => flag(S, 'ringback') && 'Edda Harrow wears the ring beside her own. Tam lies in the straightest grave in Vessen.',
    t: S =>
      flag(S, 'tam')
        ? 'We have a wedding ring from a dead man who was digging. It says "Edda and Tam" inside. It belongs with Edda Harrow, in the churchyard.'
        : flag(S, 'edda')
          ? 'Edda Harrow misses her husband Tam. He was buried in the Undercroft, and never came home. We are to look for him on level 1, bring back his ring, and tell him that Edda says to come in now, it is late.'
          : '',
  },
  {
    id: 'isaude',
    n: 'Sister Isaude',
    done: S => flag(S, 'isaudetold') && 'She is home, and she is folding the bandages of Brother Anselm properly.',
    t: S =>
      flag(S, 'isaude')
        ? 'She is out of her cell and on her way up to Vessen. Brother Anselm at the chapel ought to know how long she held out.'
        : left(S, 'isaude')
          ? 'She is alive, behind a barred door on level 3. She is waiting for somebody to let her out.'
          : heard(S, 'anselm/down')
            ? `She held the stairs of the Ossuary with a lamp and a mace, so that nine of the monks could get away.${heard(S, 'anselm/look') ? ' We are to look for her on level 3, where the cells are, and to tell her that Brother Anselm kept the lamp lit.' : ' Nobody has gone back for her.'}`
            : '',
  },
  {
    id: 'tobin',
    n: 'Tobin Orr',
    done: S => flag(S, 'tobintold') && 'He is home, black from head to foot, and he has the best bed in the house.',
    t: S =>
      flag(S, 'tobin')
        ? 'The boy has run for the stairs. Bastien Orr at the forge ought to hear how brave he was.'
        : left(S, 'tobin')
          ? `He is on ${on(S, 'tobin')}, pumping a bellows, and he does not dare to stop. He is waiting for somebody to help him get away.`
          : heard(S, 'bastien/boy')
            ? 'He is the nephew of Bastien, and he is fourteen. He went down on the third night to see where the furnace smoke comes from. We are to look for him.'
            : '',
  },
  {
    id: 'jem',
    n: 'Jem Wick',
    done: S => flag(S, 'jemtold') && 'He sleeps in the loft of the inn, and he eats like a horse.',
    t: S =>
      flag(S, 'jem')
        ? 'The boy has run home from the abbey. Joss Tully at the inn may know whether he is well.'
        : left(S, 'coffin')
          ? `The boy is shut in a coffin on ${on(S, 'coffin')}. His dead parents stand beside it, and will not let him out.`
          : '',
  },
  {
    id: 'clappers',
    n: 'The tongues of the eight bells',
    done: S => flag(S, 'clapperstold') && 'Brother Anselm has them. He could hang them again, but he waits for word from below.',
    t: S =>
      flag(S, 'clappers')
        ? 'They have gone up to the chapel on the kitchen hoist. Brother Anselm does not know yet what they are.'
        : left(S, 'clappers')
          ? 'All eight lie on an altar cloth on level 3. The kitchen hoist beside them runs up to the chapel.'
          : flag(S, 'prior') || readNote(S, 'order')
            ? 'The abbot had them taken out of the bells, and sent down to him.'
            : heard(S, 'ropes/b')
              ? 'The bells of the abbey hang in the tower without them. Somebody has taken them out.'
              : '',
  },
  {
    id: 'pell',
    n: 'Mrs Pell',
    done: S => flag(S, 'childtold') && 'Pell knows what his mother is looking for. He puts out a lamp for her now.',
    t: S =>
      flag(S, 'mrspell')
        ? `She was the mother of Pell. She went out on the third night to see who was knocking, and she has not stayed in her grave.${flag(S, 'corvane') ? ' She is looking for the lost child like all the others, and Pell ought to be told.' : heard(S, 'pell/home') ? ' She comes home and looks under the counter, and Pell wishes he knew what she has lost.' : ''}`
        : flag(S, 'list')
          ? 'Hers is the first name on the list of the abbot. Pell at the shop might know who she was.'
          : '',
  },
  {
    id: 'beds',
    n: 'Thirty-one small beds',
    done: S =>
      flag(S, 'beds') &&
      flag(S, 'corvane') &&
      (heard(S, 'corvane:before/beds')
        ? 'The children are asleep. The abbot heard of it before the end.'
        : 'The children are asleep. The abbot never heard of it.'),
    t: S =>
      flag(S, 'beds')
        ? 'The children of the choir school had only gone home to bed, and now they are asleep. Abbot Corvane is still looking for them, and he ought to be told.'
        : left(S, 'beds')
          ? `Thirty-one children lie in their beds on ${on(S, 'beds')} with their eyes open. They have been dead since the fever, and nobody has said good night to them.`
          : '',
  },
  {
    id: 'soldiers',
    n: 'The four letters',
    done: S =>
      flag(S, 'toldsoldiers') && 'The soldiers did come. Odile Marrick has the letters back, and she does not call them cowards any more.',
    t: S =>
      flag(S, 'soldiers')
        ? 'The soldiers did come, and went straight down into the abbey. Odile Marrick ought to have her letters back, and hear of it.'
        : left(S, 'soldiers')
          ? `The letters in which Odile Marrick asked for soldiers lie in an empty camp on ${on(S, 'soldiers')}.`
          : '',
  },
  // The guard is not on level 4 in every game from before the journal, and then the word has no use.
  {
    id: 'word',
    n: 'A word for the old guard',
    done: S =>
      flag(S, 'word') &&
      used(S, 'guard') &&
      (heard(S, 'guard/b') ? 'They have been told, and they have sat down at last.' : 'The old guard has let us pass without it.'),
    t: S =>
      flag(S, 'word') && (!S.levels?.[4] || thing(S, 'guard'))
        ? `The old guard want to hear the word "Compline".${heard(S, 'odo/b') ? ' It is the last prayer of the day, and it means that they may go to bed. The four of them stand on level 4.' : ' Brother Odo told us so.'}`
        : '',
  },
  {
    id: 'lantern',
    n: 'The old lanterns',
    done: S =>
      flag(S, 'lanterns') &&
      'One drop of potion on the wick, and a word about home. A lit lantern leads to the inn, and the abbey gate leads back to it.',
    t: S =>
      flag(S, 'lantern')
        ? `They are dark, and no spark will light them. The sign on the base looks like the one on some of the potions in Pell's shop.${flag(S, 'pellno') ? ' Pell will not say how they are lit. He wants to see another fight won before he is asked again.' : ' Pell may know how they are lit.'}`
        : '',
  },
];
/** The quests that the party knows of, as { id, n, t, done }: the open ones first, each in the order of the story. */
export function questsOf(S) {
  const L = QUESTS.map(q => {
    const done = q.done(S) || '';
    return { id: q.id, n: typeof q.n === 'string' ? q.n : q.n(S), t: done || q.t(S), done: !!done };
  })
    .filter(q => q.t)
    .concat(talesOf(S));
  return [...L.filter(q => !q.done), ...L.filter(q => q.done)];
}
/** What was looked at in the halls and left, and is not part of a quest: [name, level]. */
const OWN = ['isaude', 'tobin', 'coffin', 'clappers', 'beds', 'soldiers'];
export const leftOf = S =>
  [...Object.keys(EVENTS), 'past:place']
    .filter(id => left(S, id) && !OWN.includes(id))
    .map(id => [talkOf(id).n, thing(S, id).d])
    .sort((a, b) => a[1] - b[1]);

const readNote = (S, id) => things(S).some(t => t.k === 'note' && t.note === id && t.used);
/** The notes that have been read, from the first level to the last: { id, n, t, d }. */
export const notesOf = S =>
  things(S)
    .filter(t => t.k === 'note' && t.used && NOTES[t.note])
    .sort((a, b) => a.d - b.d)
    .map(t => ({ id: t.note, d: t.d, n: NOTES[t.note].n, t: NOTES[t.note].t }));

/** What is written down once something in the halls has been settled. It has to be true however that went, because the saved game does not say. */
const MET = {
  shoe: 'Took a small shoe out of its niche.',
  tam: 'Met a dead gravedigger, and came away with his ring.',
  poorbox: 'Stopped at the alms box for the poor.',
  choir: 'Joined in a hymn that five dead monks could not finish.',
  beds: 'Put thirty-one children to sleep.',
  coffin: 'Got Jem Wick out of a coffin.',
  ropes: 'Looked into the room of the bell-ringers.',
  cistern: 'Tried for the chest in the black water.',
  isaude: 'Let Sister Isaude out of her cell.',
  clappers: 'Sent the eight bell tongues up to the chapel.',
  odo: 'Met Brother Odo, who folds shrouds.',
  guard: 'Stood before the captain of the old guard.',
  tomb: 'Answered the riddle of the first abbot.',
  soldiers: 'Found the camp of the soldiers.',
  skull: 'Disturbed Brother Leofric at his counting.',
  moulds: 'Read a name in the clay of nine broken moulds.',
  tobin: 'Got Tobin Orr away from the bellows.',
  paymaster: 'Met a clerk who still had wages to pay.',
  slag: 'Came to a stream of molten iron.',
  scales: 'Stood at a pair of scales as tall as a door.',
  prints: 'Found small wet footprints on a hot floor.',
  cat: 'Met the abbey cat.',
  dice: 'Joined two skeletons in a game of dice.',
  'past:place': 'Took over the pack of somebody who had come this far before us.',
  search: 'Met seven of the dead with dark lanterns.',
};
const IN_TOWN = [
  ['odile', 'Promised Odile Marrick to silence the ninth bell.'],
  ['kind', 'Told her to keep half of the money for seed.'],
  ['ringback', 'Brought Edda Harrow the ring of her husband.'],
  ['jemtold', 'Heard from Joss Tully that Jem Wick is well.'],
  ['toldsoldiers', 'Told Odile what became of the soldiers.'],
  ['lanterns', 'Learned how the old lanterns are lit.'],
  ['paid1', 'Told Odile about the end of Prior Aldous.'],
  ['isaudetold', 'Told Brother Anselm how long Sister Isaude held out.'],
  ['clapperstold', 'Told Brother Anselm whose the eight iron tongues are.'],
  ['resttold', 'Told Brother Anselm that the abbot is at rest.'],
  ['paid2', 'Told Odile who is ringing the bell.'],
  ['childtold', 'Told Pell what his mother is looking for.'],
  ['tobintold', 'Told Bastien Orr how brave his nephew was.'],
  ['written', 'Saw the name of Ysolde Morrow written in the burial book.'],
];
const BOSSES = {
  2: ['prior', 'Prior Aldous fell, and we have the key to the Ossuary.'],
  4: ['corvane', 'Abbot Corvane fell.'],
  6: ['founder', 'Halvard Morrow fell before the tenth bell was finished.'],
};
const many = (n, one, more) => (n > 1 ? more.replace('#', n) : one);
/** What the party has done, place by place: { n, L: [sentence] }. */
export function deedsOf(S) {
  const T = S.tally || {},
    out = [
      {
        n: 'Vessen',
        L: [
          `${leaderOf(S.party).name} came through the snow with the fifth letter.`,
          opinion(S),
          ...IN_TOWN.filter(([k]) => flag(S, k)).map(q => q[1]),
          ...(S.past?.gift?.had ? [`Opened a parcel at the inn. It was from ${S.past.gift.by}.`] : []),
        ],
      },
    ];
  for (const d of Object.keys(S.levels || {})
    .map(Number)
    .sort((a, b) => a - b)) {
    const X = S.levels[d];
    if (!X || !LEVELS[d]) continue;
    const O = (X.things || []).filter(t => t.used),
      n = (X.rooms || []).filter(r => r.cleared && r.pack?.length).length,
      c = O.filter(t => t.k === 'chest').length,
      b = BOSSES[d];
    const L = [
      ...O.filter(t => t.k === 'event' && MET[t.event]).map(t => MET[t.event]),
      (X.things || []).some(t => t.k === 'lantern' && t.lit) && 'Lit the old lantern.',
      n && many(n, 'Cleared one room.', 'Cleared # rooms.'),
      c && many(c, 'Opened one chest.', 'Opened # chests.'),
      b && flag(S, b[0]) && b[1],
    ].filter(Boolean);
    out.push({ n: `Level ${d}: ${LEVELS[d].n}`, L: L.length ? L : [`Went down into ${AREAS[LEVELS[d].area].n.replace('The', 'the')}.`] });
  }
  if (T.fights)
    out.push({
      n: 'All together',
      L: [
        many(T.fights, 'Won one fight.', 'Won # fights.'),
        T.foes && many(T.foes, 'Destroyed one enemy.', 'Destroyed # enemies.'),
        T.fell && many(T.fell, 'Saw one of us fall, and get up again.', 'Saw one of us fall # times, and get up again.'),
      ].filter(Boolean),
    });
  return out;
}

// ---------- from entries to pages. A page has ROWS lines, and an entry is only divided if it is longer than a whole page.

export const PAGE = [
    { x: 38, w: 184 },
    { x: 256, w: 184 },
  ],
  TOP = 31,
  STEP = 10,
  ROWS = 20;
const INK = '#3a2318',
  RED = '#8a2020',
  PALE = '#664c30',
  NB = 12,
  WIDE = PAGE[0].w - 3;
/** In large text a page has fewer and shorter lines. The places of the lines are in dots of the screen, and the letters are `K` times as large. */
const size = () => (large.on ? { k: K, rows: 11, step: 17, head: 2 } : { k: 1, rows: ROWS, step: STEP, head: 3 }),
  fold = (s, w) => wrap(s, Math.floor(w / size().k));
const row = (s, x = 0, c = INK, o = {}) => ({ s, x, c, ...o });
const entry = q => [
  ...fold(q.n, WIDE - NB).map((s, i) => row(s, NB, q.done ? PALE : RED, { bold: !q.done, strike: q.done, box: i ? 0 : q.done ? 2 : 1 })),
  ...fold(q.t, WIDE - NB).map(s => row(s, NB, q.done ? PALE : INK)),
];
/** Lays entries, each a list of rows, on pages. `gap` is how many rows stay free between two of them. The first page begins below the heading. */
function lay(L, used) {
  const P = [[]],
    max = size().rows;
  let y = used;
  for (const { rows, gap = 1 } of L) {
    if (y + rows.length > max && y > (P.length > 1 ? 0 : used)) {
      P.push([]);
      y = 0;
    }
    for (const r of rows) {
      if (y >= max) {
        P.push([]);
        y = 0;
      }
      P.at(-1).push({ ...r, y: y++ });
    }
    y += gap;
  }
  return P;
}
const CHAPTERS = ['Quests', 'What we have done', 'Notes we found'];
/** The whole book: { pages, first }. A page is a list of rows with their place, and `first` holds the page on which each chapter begins, always on the left. */
export function bookOf(S) {
  const quests = questsOf(S),
    rest = leftOf(S),
    notes = notesOf(S),
    C = [
      [
        { rows: [row('What to do next', 0, INK, { bold: 1 }), ...fold(GOALS(S), WIDE).map(s => row(s))] },
        ...quests.filter(q => !q.done).map(q => ({ rows: entry(q) })),
        ...(rest.length
          ? [
              {
                rows: [
                  row('Left for later', 0, INK, { bold: 1 }),
                  ...rest.flatMap(([n, d]) => fold(`Level ${d}: ${n}`, WIDE - NB).map((s, i) => row(s, NB, INK, { dash: !i }))),
                ],
              },
            ]
          : []),
        ...quests.filter(q => q.done).map(q => ({ rows: entry(q) })),
      ],
      // The name of a place stays with the first line below it.
      deedsOf(S).flatMap(({ n, L }) =>
        L.map((s, i) => ({
          rows: [...(i ? [] : [row(n, 0, RED, { bold: 1 })]), ...fold(s, WIDE - NB).map((l, j) => row(l, NB, INK, { dash: !j }))],
          gap: +(i === L.length - 1),
        })),
      ),
      notes.length
        ? notes.map(q => ({
            rows: [
              ...fold(q.n, WIDE).map(s => row(s, 0, RED, { bold: 1 })),
              row(`Found on level ${q.d}`, 0, PALE),
              ...fold(q.t, WIDE).map(s => row(s)),
            ],
          }))
        : [
            {
              rows: fold(
                'We have not read anything yet. Whatever is written on papers and walls in the abbey is copied here once it has been read.',
                WIDE,
              ).map(s => row(s)),
            },
          ],
    ];
  const pages = [],
    first = [];
  for (const L of C) {
    if (pages.length % 2) pages.push([]);
    first.push(pages.length);
    pages.push(...lay(L, size().head));
  }
  if (pages.length % 2) pages.push([]);
  return { pages, first };
}

// ---------- the book on the screen

/** Whether the journal is open. Everything else on the screen waits for as long as it is. */
export const journal = { open: false };
let book = null,
  at = 0;
/** Opens the journal at the quests. What is in it cannot change before it is closed. */
export function openJournal(S) {
  book = bookOf(S);
  at = 0;
  journal.open = true;
  SFX.tick();
}
function closeJournal() {
  if (journal.open) SFX.tick();
  journal.open = false;
  book = null;
}
const chapter = () => book.first.findLastIndex(p => p <= at),
  goTo = p => {
    if (p < 0 || p >= book.pages.length) return;
    at = p;
    SFX.tick();
  },
  turn = d => goTo(at + d * 2);

const letters = new Map();
/** A line of the game's own letters that leans to the right, as in handwriting. It has no shadow, because ink has none. */
export function hand(x, y, s, c, bold, z = 1) {
  const k = s + c + !!bold;
  let t = letters.get(k);
  if (!t) {
    if (letters.size > 400) letters.clear();
    t = fine(tw(s) + 3, 9);
    const q = t.getContext('2d');
    let R = Array.from({ length: 8 }, () => '');
    q.fillStyle = c;
    for (const ch of s) {
      for (const b of glyph(ch)) R = R.map((r, j) => r + ((b >> j) & 1 ? 'o' : '.'));
      R = R.map(r => r + '.');
    }
    finer(R, 2).forEach((r, j) => {
      for (const m of r.matchAll(/o+/g)) q.fillRect(m.index / 2 + ((15 - j) >> 2) / 2, j / 2, m[0].length / 2 + (bold ? 0.5 : 0), 0.5);
    });
    letters.set(k, t);
  }
  ui.words?.push({ x, y, w: tw(s) * z, h: 9 * z, s, c, bold: !!bold });
  if (z === 1) g.drawImage(t, x, y);
  else {
    g.imageSmoothingEnabled = true;
    g.drawImage(t, x, y, t.width * z, t.height * z);
    g.imageSmoothingEnabled = false;
  }
}

/** Noise without steps, for stains and the grain of wood. */
const drift = (x, y) => {
  const a = Math.floor(x),
    b = Math.floor(y),
    u = x - a,
    v = y - b,
    s = t => t * t * (3 - 2 * t),
    m = (p, q, t) => p + (q - p) * s(t);
  return m(m(noise(a, b), noise(a + 1, b), u), m(noise(a, b + 1), noise(a + 1, b + 1), u), v);
};
export const tones = s => s.split(' ').map(q => [0, 2, 4].map(i => parseInt(q.slice(i, i + 2), 16)));
const WOOD = tones('0d090d 170f12 221619 2f1e1e 3e2825 4f342c 624236'),
  HIDE = tones('190a0e 2c1016 43181e 5a2226 743030 8e4438'),
  PAPER = tones('5a3e28 7a5a3a 9c7c52 b8996a cdb283 dcc597 e6d3a8 efdfb8'),
  BRASS = tones('4a2e14 7c5220 b07e30 dcac4c f8dc8c');
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5],
  MID = W / 2,
  COVER = { x: 14, y: 16, X: 466, Y: 257 };
/** How far the pages sink towards the spine, and rise again on their way to the outer edge. */
const sink = d => 5 * Math.exp(-d / 9) + 1.6 * (d / 218) ** 2;
/** The desk with the open book on it. It is painted once, dot by dot, with colours taken from a few steps each. The book of spells is a lower one in blue, without lines: see spellbook.js. */
let empty = {};
export function blank({ bottom = COVER.Y, hide = HIDE, lined = true } = {}) {
  const z = size(),
    S = fine(W, H),
    n = W * 2,
    D = new ImageData(n, H * 2),
    { x: x0, y: y0, X: x1 } = COVER,
    y1 = bottom,
    foot = y1 - 10;
  for (let j = 0; j < H * 2; j++)
    for (let i = 0; i < n; i++) {
      const x = i / 2,
        y = j / 2,
        d = Math.abs(x + 0.25 - MID),
        dip = sink(d),
        out = Math.max(d - 217, y - foot - dip, 19 + dip - y - 0.01),
        side = Math.min(x - x0, x1 - x, y - y0, y1 - y);
      let R = WOOD,
        t;
      const far = Math.max(d - 218, 0),
        low = Math.max(y - foot - dip, 0);
      if (y >= 19 + dip && out < 0) {
        // A page: dark in the fold, light where it bulges, brown and worn towards its edges.
        const e = Math.min(217 - d, y - 19 - dip, foot + dip - y),
          stain = drift(x / 37 + 9, y / 31) - 0.5,
          spot = drift(x / 9, y / 9 + 40);
        R = PAPER;
        t =
          0.8 -
          0.62 * Math.exp(-d / 8) +
          0.09 * Math.exp(-(((d - 40) / 26) ** 2)) +
          stain * 0.16 -
          0.28 * Math.max(0, 1 - e / 13) ** 2 -
          (spot > 0.86 ? 0.05 : 0) +
          (x > MID ? -0.02 : 0) -
          (noise(i, j) > 0.993 ? 0.14 : 0);
        // Lines for the pen.
        const r = (y - TOP - Math.floor(8.5 * z.k * 2) / 2) / z.step;
        if (lined && d > 17 && d < 206 && r === Math.floor(r) && r >= 0 && r < z.rows) t -= 0.1;
        if (e < 0.5) t = 0.3;
      } else if (y > 19 + dip && far < 5 && low < 5 && side > 2) {
        R = PAPER;
        const k = Math.max(far, low);
        t = ((k * 2) & 1 ? 0.34 : 0.66) - k * 0.05 - (noise(i >> 3, j >> 3) > 0.8 ? 0.08 : 0);
      } else if (
        side >= 0 &&
        !(Math.min(x - x0, x1 - x) < 2 && Math.min(y - y0, y1 - y) < 2 && Math.min(x - x0, x1 - x) + Math.min(y - y0, y1 - y) < 2)
      ) {
        const cx = Math.min(x - x0, x1 - x),
          cy = Math.min(y - y0, y1 - y);
        if (cx + cy < 17 && Math.min(cx, cy) < 7) {
          R = BRASS;
          t =
            0.55 +
            (x < MID ? 0.12 : -0.08) -
            (cx + cy > 16 ? 0.4 : 0) +
            (Math.min(cx, cy) < 1 ? 0.25 : 0) -
            (Math.hypot(cx - 4, cy - 4) < 1.2 ? 0.45 : 0);
        } else {
          R = hide;
          t =
            0.5 +
            (drift(x / 5, y / 5) - 0.5) * 0.3 -
            (side < 1 ? 0.3 : side < 2 ? -0.2 : 0) -
            (Math.abs(side - 3.5) < 0.3 ? 0.22 : 0) -
            (d < 5 ? 0.25 : 0);
        }
      } else {
        const k = Math.floor(y / 38),
          v = y - k * 38,
          seam = Math.min(v, 38 - v),
          grain = drift(x / 60 + k * 17, y * 0.8 + drift(x / 50, k * 5) * 4),
          light = Math.hypot((x - 200) / 300, (y - 100) / 190);
        t = 0.62 - 0.3 * light + (grain - 0.5) * 0.42 - (seam < 0.6 ? 0.5 : 0);
        const sx = Math.max(x0 + 3 - x, x - x1 - 3, 0),
          sy = Math.max(y0 + 5 - y, y - y1 - 5, 0);
        t -= 0.34 * Math.max(0, 1 - Math.hypot(sx, sy) / 9);
      }
      const c = R[Math.max(0, Math.min(R.length - 1, Math.floor(t * (R.length - 1) + (BAYER[(j & 3) * 4 + (i & 3)] + 0.5) / 16)))],
        o = (j * n + i) * 4;
      D.data[o] = c[0];
      D.data[o + 1] = c[1];
      D.data[o + 2] = c[2];
      D.data[o + 3] = 255;
    }
  S.hi.getContext('2d').putImageData(D, 0, 0);
  const p = S.getContext('2d'),
    box = (x, y, w, h, c) => {
      p.fillStyle = c;
      p.fillRect(x, y, w, h);
    };
  // The ribbon lies in the fold and hangs out at the bottom, with a notch cut into its end.
  const tail = y1 + 9;
  for (let y = 22; y < tail; y += 0.5) {
    const x = Math.round((244 + 2.4 * Math.sin(y / 46) + (y > tail - 16 ? (y - tail + 16) * 0.15 : 0)) * 2) / 2,
      end = Math.max(0, y - tail + 4),
      a = Math.sin(y / 23) * 0.5 + 0.5;
    box(x + 5, y + 0.5, 1, 0.5, y < tail - 14 ? '#a5845a' : '#140c0e');
    for (let i = 0; i < 5; i += 0.5)
      if (Math.abs(i - 2.25) >= end - 0.5 * (end > 0 ? 1 : 0) || end <= 0)
        if (!(end > 0 && Math.abs(i - 2.25) < end * 0.7))
          box(x + i, y, 0.5, 0.5, i < 0.5 ? '#c8484a' : i > 4 ? '#5c1420' : a > 0.8 && i < 2 ? '#b83c40' : '#962832');
  }
  return S;
}
/** A bell drawn in ink, for a page with nothing on it. */
let sketch = null;
export function bell() {
  const S = fine(96, 118),
    q = S.getContext('2d'),
    put = (x, y, a, c = '#8a6a48') => {
      q.globalAlpha = a;
      q.fillStyle = c;
      q.fillRect(Math.round(x * 2) / 2, Math.round(y * 2) / 2, 0.5, 0.5);
      q.globalAlpha = 1;
    },
    half = y => (y < 8 ? 9 + 8 * Math.sqrt(y / 8) : 17 + 5 * ((y - 8) / 48) + 15 * ((y - 8) / 60) ** 5);
  const line = (x, y, X, Y, a = 0.9) => {
    const n = Math.ceil(Math.hypot(X - x, Y - y) * 2.4);
    for (let i = 0; i <= n; i++) {
      const k = i / n,
        w = (drift(i / 9, x + y) - 0.5) * 1.1;
      put(x + (X - x) * k + w, y + (Y - y) * k + w * 0.6, a);
      put(x + (X - x) * k + w + 0.5, y + (Y - y) * k + w * 0.6, a * 0.6);
    }
  };
  for (let y = 0; y < 68; y += 0.5)
    for (const s of [-1, 1]) {
      const w = half(y) + (drift(y / 6, s + 5) - 0.5);
      put(48 + s * w, 26 + y, 0.95);
      put(48 + s * (w - 0.5), 26 + y, 0.7);
      if (s > 0)
        for (let x = w - 14 - y / 9; x < w - 1; x += 0.5)
          if ((x + y) % 3 < 0.5 && noise((x * 2) | 0, (y * 2) | 0) > 0.2) put(48 + x, 26 + y, 0.55);
    }
  for (let y = 0; y < 60; y += 0.5) if (y % 2 < 1.5) put(48 - half(y) + 5 + drift(y / 5, 3), 28 + y, 0.4);
  for (const [y, k] of [
    [14, 1],
    [17, 1],
    [57, 1.5],
    [60, 1.5],
    [68, 2.6],
  ])
    for (let u = -1; u <= 1; u += 0.008) put(48 + u * half(Math.min(67.5, y)), 26 + y + Math.sqrt(1 - u * u) * k * 1.6, 0.85);
  for (let a = 0; a < 6.283; a += 0.05) {
    put(48 + Math.cos(a) * 5, 20 + Math.sin(a) * 5, 0.9);
    put(48 + Math.cos(a) * 4.5, 20 + Math.sin(a) * 4.5, 0.6);
    put(48 + Math.cos(a) * 5, 101 + Math.sin(a) * 4.5, 0.9);
    for (let r = 0; r < 4.5; r += 0.5) if ((a * 9 + r) % 2 < 0.9 && a < 2) put(48 + Math.cos(a) * r, 101 + Math.sin(a) * r, 0.6);
  }
  line(44, 15, 43, 1);
  line(52, 15, 53, 1);
  line(20, 1, 77, 1);
  line(20, 8, 77, 8);
  line(20, 1, 20, 8);
  line(77, 1, 77, 8);
  return S;
}
/** A box that has been drawn by hand, with a tick in it once the quest is done. */
function tick(x, y, done) {
  const c = done ? PALE : INK;
  dot(x, y, 7, 0.5, c);
  dot(x + 0.5, y + 6.5, 7, 0.5, c);
  dot(x, y, 0.5, 7, c);
  dot(x + 7, y - 0.5, 0.5, 7.5, c);
  if (done)
    for (let i = 0; i < 9; i++)
      dot(x + 1.5 + i * 0.5 + (i > 3 ? (i - 3) * 0.3 : 0), y + (i < 4 ? 3 + i * 0.5 : 5 - (i - 3) * 1.1), 1, 1, RED);
}
function drawPage(rows, side) {
  const { x, w } = PAGE[side];
  if (!rows.length) {
    sketch ||= bell();
    g.drawImage(sketch, Math.round(x + w / 2 - 48), 66);
    return;
  }
  for (const r of rows) {
    const z = size(),
      X = x + r.x,
      y = TOP + r.y * z.step;
    hand(X, y, r.s, r.c, r.bold, z.k);
    if (r.box) tick(x, y, r.box > 1);
    if (r.dash) dot(x + 4, y + 3.5, 4, 0.5, r.c);
    if (r.strike)
      for (let i = -1; i < tw(r.s) * z.k + 2; i += 0.5) dot(X + i, y + 3.5 * z.k + Math.round(Math.sin(i / 9 + y)) / 2, 0.5, 1, RED, 0.75);
  }
}
/** The turned-up corner of a page, with an arrow on it. */
function corner(side) {
  const x = side ? 456.5 : 23.5,
    s = side ? -1 : 1,
    hot = ui.ptr.y > 20 && ui.ptr.y < 258 && (side ? ui.ptr.x >= MID : ui.ptr.x >= 0 && ui.ptr.x < MID),
    n = hot ? 15 : 12;
  // What lies under the corner, and the corner itself, folded over.
  for (let i = 0; i < n; i += 0.5) {
    const w = n - i;
    dot(side ? x - w : x, 248 - i, w, 0.5, i < 1 ? '#4a3220' : '#8c6c44');
    if (i) dot(side ? x - n : x + n - i, 248 - i, i, 0.5, '#f4e6c0');
    dot(side ? x - w : x + w - 1, 248 - i, 1, 0.5, '#c4a474');
  }
  for (let i = 0; i < 4.5; i += 0.5) dot(x + s * (hot ? 19 : 20) + s * i, 240.5 - i, 0.5, i * 2 + 0.5, hot ? RED : PALE);
}
const COLOURS = [
    ['#8a2c30', '#5a1c24'],
    ['#3c6a48', '#24432f'],
    ['#3f5a92', '#28395f'],
  ],
  CROSS = { x: 428, y: 3, w: 19, h: 19 };
export function drawJournal(G) {
  if (!book) book = bookOf(G.S);
  const now = chapter();
  g.drawImage((empty[size().k] ||= blank()), 0, 0);
  // Before anything else, because the tabs and the cross lie on top of it.
  for (const [side, d] of [
    [0, -1],
    [1, 1],
  ])
    if (book.pages[at + d * 2]) {
      corner(side);
      button(side ? MID : 0, 23, MID, H - 23, () => turn(d));
    }
  let x = 32;
  CHAPTERS.forEach((s, i) => {
    const on = i === now,
      w = tw(s) + 16,
      y = on ? 3 : 6,
      hot = inBox({ x, y: 0, w, h: 22 }),
      [a, b] = COLOURS[i];
    rect(x + 1, y, w - 2, 20 - y, '#12090c');
    rect(x, y + 1, w, 19 - y, '#12090c');
    rect(x + 1, y + 1, w - 2, 19 - y, on || hot ? a : b);
    rect(x + 2, y + 1, w - 4, 1, '#ffffff', on ? 0.35 : 0.15);
    text(x + 8, y + 5, s, on ? '#ffffff' : hot ? GOLD : '#d8c8b8');
    button(x, 0, w, 22, () => goTo(book.first[i]), { chapter: i });
    x += w + 4;
  });
  if (book.first[now] === at) {
    big(PAGE[0].x + PAGE[0].w / 2, TOP - 3, CHAPTERS[now], RED, 2);
    const y = TOP + 18,
      { x, w } = PAGE[0];
    dot(x, y, w, 0.5, RED, 0.8);
    dot(x + 20, y + 1.5, w - 40, 0.5, RED, 0.5);
    for (let i = -2; i <= 2; i += 0.5) dot(x + w / 2 + i, y + 0.5 - (2 - Math.abs(i)), 0.5, (2 - Math.abs(i)) * 2 + 0.5, RED);
  }
  for (const side of [0, 1]) {
    drawPage(book.pages[at + side], side);
    const n = String(at + side + 1);
    hand(Math.round(PAGE[side].x + PAGE[side].w / 2 - tw(n) / 2), 236, n, PALE);
  }
  // The other pages of the row at the bottom, which has no place under a whole book.
  const who = (G.S.party.find(m => m.id === bigger.id) || G.S.party[0]).id;
  let X = CROSS.x - 8;
  for (const [s, f] of [
    ['Talents', () => G.party(true)],
    ['Spells', () => G.spells(who)],
    ['Bag', () => G.character(who)],
  ]) {
    const w = tw(s) + 9;
    X -= w + 2;
    wideButton(X, 4, w, s, f, true, 16);
  }
  const c = inBox({ x: CROSS.x - 5, y: 0, w: 38, h: 23 });
  panel(CROSS.x, CROSS.y, 19, 19, c ? GOLD : '#a88654', c ? '#7a3040' : '#5a2430');
  for (let i = 0; i < 9; i++) {
    rect(CROSS.x + 5 + i, CROSS.y + 5 + i, i < 8 ? 2 : 1, 1, c ? GOLD : CR);
    rect(CROSS.x + 13 - i, CROSS.y + 5 + i, i ? 2 : 1, 1, c ? GOLD : CR);
  }
  button(CROSS.x - 5, 0, 38, 23, closeJournal, { back: 1 });
  if (book.pages.length > 2) text(24, 260, touch ? 'Tap a page to turn it' : 'Click a page or use the arrows to turn it', DIM);
  right(W - 24, 260, touch ? 'Tap the cross to close' : `${cap('J')}, ${cap('F')} or Esc closes the journal`, DIM);
}
/** Every key belongs to the journal while it is open. True if it means anything here. */
export function journalKey(e) {
  const k = e.key.toLowerCase(),
    d = { arrowleft: -1, arrowup: -1, pageup: -1, arrowright: 1, arrowdown: 1, pagedown: 1, ' ': 1 }[k];
  if (['j', 'f', 'enter', 'escape'].includes(k)) {
    if (!e.repeat) closeJournal();
    return true;
  }
  if (d) {
    turn(d);
    return true;
  }
  if (k === 'tab') {
    if (!e.repeat) goTo(book.first[(chapter() + 1) % 3]);
    return true;
  }
  if (CHAPTERS[digit(e) - 1]) {
    goTo(book.first[digit(e) - 1]);
    return true;
  }
  return false;
}

// "Spells" in the row at the bottom: the open book of one person, with every spell and every prayer, how often each can still be used before a rest,
// what the chosen one does, and whether this person should rest.
import { ABIL } from './rules.js';
import { castsLeft, maxOf, stockOf } from './saga.js';
import { knownOf, aboutKnown, isPrayer } from './known.js';
import { className, whoIs } from './talk.js';
import { cell } from './doll.js';
import { PAGE, bell, blank, hand, tones } from './journal.js';
import { SFX } from './sound.js';
import { cap } from './keys.js';
import { GOLD, W, big, button, cursorAt, dot, g, inBox, mid, rect, touch, tw, ui, wideButton, withKey, wrap } from './draw.js';

const INK = '#3a2318',
  PALE = '#664c30',
  RED = '#8a2020',
  GREEN = '#2c5426',
  AMBER = '#8a4a10',
  /** The first line of both pages, the first entry, and where the words about a rest begin. */
  TOP = 28,
  LIST = 53,
  FOOT = 162,
  STEP = 23,
  CELL = 18;
/** Which one is chosen. Whoever does not have it has the first of their own chosen. */
let picked = null;

/** What stands in the book of somebody: a list for the spells, with the cantrip at the end, and one for the prayers, each only if there are any. */
export function chaptersOf(m) {
  const L = knownOf(m),
    pr = L.filter(q => isPrayer(q.k)),
    sp = L.filter(q => !isPrayer(q.k));
  return [
    ['Spells', sp],
    ['Prayers', pr],
  ].filter(c => c[1].length);
}
export const chosenOf = m => {
  const L = chaptersOf(m).flatMap(c => c[1]);
  return L.find(q => q.k === picked) || L[0];
};
/** The next one in the book, or the one before. */
export function pickSpell(m, d) {
  const L = chaptersOf(m).flatMap(c => c[1]);
  if (!L.length) return;
  picked = L[(L.indexOf(L.find(q => q.k === picked) || L[0]) + d + L.length) % L.length].k;
  SFX.tick();
}
const listed = L => (L.length > 1 ? `${L.slice(0, -1).join(', ')} and ${L.at(-1)}` : L[0]);
/** Whether somebody needs a rest: a headline, its colour, and how to get one. */
export function restOf(S, m, hp = m.hp) {
  const L = castsLeft(m),
    Q = stockOf(m),
    // The inn heals nobody, and a camp does. What was thrown and left behind can only be replaced in town.
    camp = S.depth > 0 && S.camps > 0,
    all = [
      ['spells', L.filter(q => !isPrayer(q.k))],
      ['prayers', L.filter(q => isPrayer(q.k))],
      ...(Q && !(camp && Q.thrown) ? [[Q.ammo, [Q]]] : []),
    ].map(([s, l]) => ({ s, n: l.reduce((a, q) => a + q.n, 0), left: l.reduce((a, q) => a + q.left, 0) })),
    used = all.filter(q => q.left < q.n).map(q => q.s),
    low = all.some(q => q.n && q.left * 3 <= q.n),
    hurt = hp < maxOf(m) / 2,
    way = camp ? `A camp${touch || S.stage !== 'walk' ? '' : ` (${cap('R')})`}` : `${S.depth ? 'Only a' : 'A'} night at the inn`,
    how = used.length ? `${way} brings the ${listed(used)} back.` : '',
    wound = hurt
      ? camp
        ? how
          ? 'It heals wounds, too.'
          : `${way} heals wounds.`
        : S.depth
          ? 'A healing potion helps.'
          : 'The chapel heals wounds.'
      : '';
  return {
    n: hurt
      ? `${m.name} is badly hurt`
      : low
        ? `${m.name} should rest`
        : used.length
          ? `${m.name} can go on without a rest`
          : `${m.name} is fully rested`,
    c: hurt || low ? RED : used.length ? AMBER : GREEN,
    d:
      [how, wound, S.next?.casts && all[0].n ? 'In the next fight, every spell can be cast one more time.' : '']
        .filter(Boolean)
        .join(' ') || 'Nothing has been used up.',
  };
}
const lineOn = ({ x, w }, y) => {
    dot(x, y, w, 0.5, RED, 0.8);
    for (let i = -2; i <= 2; i += 0.5) dot(x + w / 2 + i, y - (2 - Math.abs(i)), 0.5, (2 - Math.abs(i)) * 2 + 0.5, RED);
  },
  shade = ({ n, left }) => (n === undefined ? PALE : left <= 0 ? RED : left < n ? AMBER : GREEN),
  much = ({ n, left }) => (n === undefined ? 'Unlimited' : `${left} of ${n}`);
/** One line of the list. In a book with two lists they stand side by side, and the number goes below the name. */
function entry(m, q, x, y, w, now, narrow) {
  const A = ABIL[q.k],
    room = w - CELL - 5,
    on = now === q.k,
    hot = inBox({ x: x - 2, y: y - 2, w, h: STEP - 1 }),
    name = tw(A.n) > room && A.brief ? A.brief : A.n;
  if (on || hot) rect(x - 2, y - 2, w, STEP - 1, on ? '#b07a30' : '#8c6c44', on ? 0.42 : 0.25);
  cell(x, y, CELL, q.k, { on, no: q.left === 0 });
  hand(x + CELL + 4, y + (narrow ? 1 : 5), name, on ? RED : q.left === 0 ? PALE : INK, true);
  const s = much(q);
  hand(narrow ? x + CELL + 4 : x + w - 7 - tw(s), y + (narrow ? 10 : 5), s, shade(q));
  button(
    x - 2,
    y - 2,
    w,
    STEP - 1,
    () => {
      SFX.tick();
      picked = q.k;
    },
    { member: m.id, known: q.k },
  );
}
/** What one of them does, on the page at the right. */
function explained(m, q) {
  const { x, w } = PAGE[1],
    A = aboutKnown(m, q),
    kind = A.note.split(':')[0];
  cell(x, TOP + 1, 36, q.k, {});
  hand(x + 43, TOP + 4, A.n, RED, true);
  hand(x + 43, TOP + 15, kind, PALE);
  const s = much(q);
  hand(x + 43, TOP + 26, q.n === undefined ? s : `${s} left`, shade(q));
  wrap(A.d, w - 3).forEach((l, i) => hand(x, TOP + 46 + i * 10, l, INK));
}
/** Somebody without any: the page says so, and who has some. */
function none(S, m) {
  const { x, w } = PAGE[0],
    who = S.party
      .map(q => [q, chaptersOf(q).map(c => c[0].toLowerCase())])
      .filter(q => q[1].length)
      .map(([q, c]) => `${q.name} has ${c.join(' and ')}`);
  big(x + w / 2, TOP - 2, 'Spells', RED, 2);
  lineOn(PAGE[0], TOP + 19);
  let y = LIST + 6;
  for (const [s, c] of [
    [`${m.name} is a ${className(m).toLowerCase()} and has no spells.`, INK],
    who.length && [`${who.join(', and ')}. ${touch ? 'Tap' : 'Click'} a portrait below to see another book.`, PALE],
  ].filter(Boolean)) {
    for (const l of wrap(s, w - 3)) {
      hand(x, y, l, c);
      y += 10;
    }
    y += 8;
  }
}
let paper = null,
  drawing = null;
/** An arrow to the book of the person before (-1) or after (1). */
function arrow(x, d, turn) {
  const b = { x, y: 1, w: 18, h: 14 },
    c = inBox(b) ? '#ffffff' : GOLD;
  for (let i = 0; i < 4; i++) rect(d < 0 ? x + 6 + i : x + 11 - i, 7 - i, 1, 1 + i * 2, c);
  button(b.x, b.y, b.w, b.h, () => turn(d), { turn: d });
  cursorAt('away');
}
export function drawSpellbook(G, m, close, turn) {
  const S = G.S,
    C = chaptersOf(m),
    q = chosenOf(m),
    about = (ui.tip?.member === m.id && C.flatMap(c => c[1]).find(o => o.k === ui.tip.known)) || q,
    R = restOf(S, m, G.hpOf?.(m) ?? m.hp),
    title = `${m.name}, ${whoIs(m).replace('Level', 'level')}`,
    half = (tw(title) >> 1) + 8;
  g.drawImage((paper ||= blank({ bottom: 217, lined: false, hide: tones('0a1020 14203c 1e3058 2a4474 3c5c90 5a7cac') })), 0, 0);
  mid(W / 2, 4, title, GOLD);
  if (S.party.length > 1) {
    arrow(W / 2 - half - 16, -1, turn);
    arrow(W / 2 + half - 2, 1, turn);
  }
  wideButton(W - 84, 1, 58, withKey('Esc', 'Back'), close, true, 14);
  // The cursor of the keys begins on it, because the arrows turn to other people and other spells anyway.
  Object.assign(ui.hot.at(-1), { start: true, away: false });
  if (q) {
    const two = C.length > 1,
      // Two lists need a little more than the usual width of a page.
      { x, w } = two ? { x: 25, w: 207 } : PAGE[0];
    C.forEach(([s, L], i) => {
      const a = x + (i && 108),
        b = !two ? w : i ? w - 108 : 108;
      big(a + b / 2, TOP - 2, s, RED, 2);
      L.forEach((o, j) => entry(m, o, a + 1, LIST + j * STEP, b, q.k, two));
    });
    lineOn({ x: x + 2, w: w - 4 }, TOP + 19);
    explained(m, about);
  } else {
    none(S, m);
    g.drawImage((drawing ||= bell()), PAGE[1].x + PAGE[1].w / 2 - 48, TOP + 4);
  }
  lineOn(PAGE[1], FOOT - 3);
  hand(PAGE[1].x, FOOT + 3, R.n, R.c, true);
  wrap(R.d, PAGE[1].w - 3)
    .slice(0, 3)
    .forEach((l, i) => hand(PAGE[1].x, FOOT + 14 + i * 10, l, INK));
}

// The spells of the party: what everybody can cast or use, how often that is still possible before a rest, and whether it is time for one.
import { ABIL } from './rules.js';
import { castsLeft, maxOf, readyOf, reserveOf, stockOf } from './saga.js';
import { knownOf, aboutKnown } from './known.js';
import { briefly, className } from './talk.js';
import { cap } from './keys.js';
import {
  CR,
  DIM,
  GOLD,
  GREEN,
  OR,
  W,
  button,
  mid,
  panel,
  rect,
  right,
  short,
  text,
  touch,
  tw,
  ui,
  wash,
  wideButton,
  withKey,
  wrap,
} from './draw.js';

const WARN = '#ff9a7a',
  /** The windows of the four stand as they do in the row: from left to right, two above and two below. */
  TOP = 28,
  WIDTH = 231,
  HIGH = 66,
  LINE = 10,
  upper = s => s[0].toUpperCase() + s.slice(1),
  shade = (left, n) => (left <= 0 ? WARN : left < n ? GOLD : GREEN);
const VERDICT = {
  fresh: ['Fully rested', GREEN],
  ready: ['Ready for the next fight', GREEN],
  low: ['Running low: good for one more fight', GOLD],
  rest: ['Rest before the next fight', WARN],
};
/** What the page says about the whole party: a headline, its colour, and the words below it. */
export function verdictOf(S, hpOf = m => m.hp) {
  const hurt = S.party.filter(m => hpOf(m) < maxOf(m) / 2),
    all = S.party.every(m => hpOf(m) >= maxOf(m)),
    k = readyOf(S),
    [n, c] = hurt.length && k !== 'rest' ? ['Badly hurt: ' + hurt.map(m => m.name).join(', '), WARN] : VERDICT[k],
    count = [
      ['sp', 'spells'],
      ['pr', 'prayers'],
    ]
      .map(([q, s]) => [reserveOf(S, q), s])
      .filter(([q]) => q.n)
      .map(([q, s]) => `${upper(s)}: ${q.left} of ${q.n} casts left.`),
    how =
      k === 'fresh' && all
        ? 'There is nothing that a rest would bring back.'
        : S.depth
          ? S.camps > 0
            ? `Camping gear: ${S.camps}. A camp${touch ? '' : ` (${cap('R')})`} brings back everything here and heals everybody.`
            : 'There is no camping gear. A night at the inn brings back everything but hit points.'
          : 'A night at the inn brings back everything but hit points. The chapel heals wounds.';
  return { n, c, d: [...count, S.next?.casts ? 'The next fight adds one cast to every spell.' : '', how].filter(Boolean).join(' ') };
}
/** Everything that somebody has, with what they shoot or throw at the end. A cantrip has no numbers. */
export function listOf(m) {
  const Q = stockOf(m);
  return [...knownOf(m), ...(Q ? [{ k: 'ammo', n: Q.n, left: Q.left, thrown: Q.thrown, s: upper(Q.ammo) }] : [])];
}
function drawOne(G, m, i, on) {
  const x = 8 + (i % 2) * (WIDTH + 2),
    y = TOP + (i >> 1) * (HIGH + 2),
    hp = Math.max(0, G.hpOf?.(m) ?? m.hp),
    max = maxOf(m),
    L = listOf(m),
    tip = ui.tip?.member === m.id && ui.tip.known;
  panel(x, y, WIDTH, HIGH, on ? GOLD : '#5c4a46', '#17121f');
  text(x + 6, y + 4, m.name, GOLD);
  text(x + 10 + tw(m.name), y + 4, short(`${briefly(className(m), 60)} ${m.level}`, 150 - tw(m.name)), DIM);
  right(x + WIDTH - 6, y + 4, `HP ${hp}/${max}`, hp < max / 2 ? WARN : hp < max ? GOLD : GREEN);
  if (!L.length) text(x + 6, y + 15, 'Nothing that needs a rest', DIM);
  // Two columns, filled from above. Nobody has more than ten.
  L.forEach(({ k, n, left, s }, j) => {
    const w = 106,
      X = x + 6 + (j > 4 ? 113 : 0),
      Y0 = y + 14 + (j % 5) * LINE,
      A = ABIL[k],
      // Beside the longest cantrip there is no room for the word.
      much = n !== undefined ? `${left}/${n}` : tw(A.n) + tw('always') < w - 5 ? 'always' : '',
      name = s || (tw(A.n) > w - 6 - tw(much) && A.brief) || A.n;
    if (tip === k) rect(X - 2, Y0 - 1, w + 4, LINE, '#4a281e');
    text(X, Y0, short(name, w - 6 - tw(much)), left === 0 ? DIM : tip === k ? GOLD : CR);
    right(X + w, Y0, much, n === undefined ? DIM : shade(left, n));
    button(X - 2, Y0 - 1, w + 4, LINE, null, { member: m.id, known: k });
  });
}
/** What the box below says about whatever is pointed at. */
function pointed(S) {
  const m = ui.tip?.known && S.party.find(q => q.id === ui.tip.member);
  if (!m) return null;
  const q = listOf(m).find(o => o.k === ui.tip.known);
  if (!q) return null;
  if (q.k !== 'ammo') return aboutKnown(m, q);
  return {
    n: `${q.s} of ${m.name}`,
    d: q.thrown
      ? 'After a won fight, all of it is picked up again. If the party has to leave it behind, a night in town replaces it.'
      : 'What is shot in a fight. Half of it is found again, and a rest brings back all of it.',
    note: `${q.left} of ${q.n} left`,
  };
}
export function drawSpellbook(G, id, close) {
  const S = G.S,
    about = pointed(S),
    V = verdictOf(S, m => G.hpOf?.(m) ?? m.hp),
    caster = S.party.some(m => castsLeft(m).some(q => ABIL[q.k].sp || ABIL[q.k].pr)),
    y = TOP + 2 * HIGH + 5;
  wash();
  mid(W / 2, 11, 'What is left until the next rest', GOLD);
  wideButton(W - 84, 5, 58, withKey('Esc', 'Back'), close, true, 19);
  // There is nothing else to press here, so the cursor of the keys begins on it.
  Object.assign(ui.hot.at(-1), { start: true, away: false });
  S.party.forEach((m, i) => drawOne(G, m, i, m.id === id));
  panel(8, y, W - 16, 60, '#a88654', '#1a1524');
  text(16, y + 6, about ? about.n : V.n, about ? OR : V.c);
  if (about?.note) right(W - 16, y + 6, about.note, DIM);
  wrap(about ? about.d : V.d, W - 34)
    .slice(0, 3)
    .forEach((l, i) => text(16, y + 18 + i * 10, l));
  if (!about) {
    const s = caster
      ? `${touch ? 'Tap' : 'Point at'} a spell or a prayer to read what it does.`
      : `${touch ? 'Tap' : 'Point at'} anything to read about it.`;
    text(16, y + 48, s, DIM);
  }
}

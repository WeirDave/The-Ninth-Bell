// The small signs for everything that affects somebody in a fight. They stand over the figure, on the portrait, and under the hit points of whoever has the turn.
import { g, fine } from './draw.js';

const SHIELD = '##### ##### ##### .###. ..#..',
  HEART = '.#.#. ##### ##### .###. ..#..',
  STAR = '#.#.# .###. ##### .###. #.#.#',
  GLASS = '##### .###. ..#.. .###. #####',
  RUN = '..#.. ...#. ##### ...#. ..#..',
  DROP = '..#.. .###. ##### ##### .###.',
  FALL = '..#.. ..#.. ##### .###. ..#..';
const GOLD = '#ffd84a',
  PALE = '#f4f0ff',
  SKY = '#9adcff';
/** What helps stands on blue and what harms on red. The names are those of `tags` in rules.js. */
const GOOD = {
    Blessed: ['..#.. ##### ..#.. ..#.. ..#..', GOLD],
    Prayer: [STAR, GOLD],
    Protected: ['.###. #...# #...# #...# .###.', GOLD],
    Shielded: [SHIELD, SKY],
    Stoneskin: ['###.# ..... #.### ..... ###.#', '#d8d0c4'],
    Aided: [HEART, '#ff9ab0'],
    'Great Strength': ['..#.. .###. ##### ..#.. ..#..', '#ffb870'],
    'Resists fire': [DROP, SKY],
    'Burning weapon': [DROP, '#ff9a3c'],
    Antidote: ['.###. ..#.. .###. ##### .###.', '#8af08a'],
    Hammer: ['##### ##### ..#.. ..#.. ..#..', SKY],
    'Mirror Image': ['#.#.# ..... #.#.# #.#.# #.#.#', PALE],
    'Acts twice': ['#.#.. .#.#. ..#.# .#.#. #.#..', GOLD],
    Hidden: ['..... .###. #.#.# .###. .....', PALE],
    Invisible: ['.#.#. #...# ..... #...# .#.#.', SKY],
    Ready: ['#...# .#.#. ..#.. .#.#. #...#', PALE],
    Defending: ['##### #...# #...# .#.#. ..#..', PALE],
    Challenging: ['..#.. ..#.. ..#.. ..... ..#..', GOLD],
  },
  BAD = {
    Asleep: ['##### ...#. ..#.. .#... #####', '#d8c8ff'],
    Paralysed: ['.###. .#.#. ##### ##### #####', '#ffe49a'],
    Kneeling: [FALL, GOLD],
    Charmed: [HEART, '#ffa0d0'],
    Stuck: ['#.#.# .###. ##.## .###. #.#.#', PALE],
    Blinded: ['..... #...# .###. #.#.# .....', PALE],
    Slow: [GLASS, '#d8b8ff'],
    Slowed: [GLASS, SKY],
    Chilled: [STAR, SKY],
    Dazzled: ['..#.. ..... #.#.# ..... ..#..', GOLD],
    Acid: [DROP, '#b8f050'],
    Scalded: [DROP, PALE],
    Poisoned: [DROP, '#c8a0ff'],
    Weakened: ['#...# .#.#. .###. ..#.. .....', PALE],
    Marked: ['.###. #...# #.#.# #...# .###.', GOLD],
    'Knocked down': [FALL, PALE],
    'Running away': [RUN, PALE],
    Fleeing: [RUN, GOLD],
  };
/** How far one stands from the next, and how large one is with its dark edge. */
export const STEP = 8,
  SIZE = 9;
const made = {};
function badge(k) {
  if (made[k]) return made[k];
  // Whoever is held in some other way has a word of its own for it, such as "In coils".
  const [rows, c] = GOOD[k] || BAD[k] || BAD.Paralysed,
    S = fine(SIZE, SIZE),
    q = S.getContext('2d'),
    fill = (c, ...a) => {
      q.fillStyle = c;
      q.fillRect(...a);
    };
  fill('#08060c', 0, 0, SIZE, SIZE);
  fill(GOOD[k] ? '#3448a0' : '#981c34', 1, 1, 7, 7);
  rows.split(' ').forEach((r, j) => [...r].forEach((s, i) => s === '#' && fill(c, 2 + i, 2 + j, 1, 1)));
  return (made[k] = S);
}
export const isDrawn = k => !!(GOOD[k] || BAD[k]);
/** How many of `n` signs have room in `w`, and how wide those are together. */
export const fits = (n, w) => Math.min(n, Math.floor((w - 1) / STEP));
export const wideOf = n => (n ? n * STEP + 1 : 0);
/** The signs for `tags` from (x, y) to the right, as many as have room in `w`. */
export function badges(tags, x, y, w) {
  for (let i = 0; i < fits(tags.length, w); i++) g.drawImage(badge(tags[i]), x + i * STEP, y);
}

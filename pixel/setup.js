// "Game setup": the choices that belong to a new game and not to its hero. The page comes after the one where a character is made, and everything on it is
// chosen already, so that a beginner only has to press "Start".
import {
  W,
  CR,
  DIM,
  GOLD,
  GREEN,
  OR,
  big,
  button,
  cursorAt,
  inBox,
  keyed,
  mid,
  panel,
  right,
  text,
  ui,
  uses,
  wash,
  wideButton,
  withKey,
  wrap,
} from './draw.js';
import { SFX } from './sound.js';
import { opt, keepOpt } from './screens.js';
import { GENTLE, ORDINARY, STRONGER, strength } from './danger.js';
import { chosenExtras, mayAdd, openExtras } from './extras.js';

let open = false;
export const setupOpen = () => open;
export const openSetup = v => {
  open = v;
};
const back = () => {
  open = false;
  SFX.tick();
};

/** What each strength means for somebody who has never played. */
const FOES = [
  [GENTLE, 'Best if you mostly want the story. Three or four people seldom lose a fight.'],
  [ORDINARY, 'The usual choice. It gets dangerous from the third level of the abbey down.'],
  [STRONGER, 'For people who know the game well. It is dangerous from the very first level.'],
];
const FALL = [
  [false, 'Retry, or go home', 'Fight the same fight again, or go back to town and lose half of your gold.'],
  [true, 'The game is over', 'One lost fight ends the game for good. There is no second try.'],
];
const X = 24,
  ALL = W - X * 2,
  GAP = 8;
/** A heading with a row of cards under it, each with its name and a sentence. */
function cards(y, head, hint, h, L) {
  text(X, y, head, GOLD);
  text(X + 120, y, hint, DIM);
  const w = Math.floor((ALL - GAP * (L.length - 1)) / L.length);
  L.forEach(({ n, d, on, f }, i) => {
    const b = { x: X + i * (w + GAP), y: y + 12, w, h },
      hot = inBox(b);
    panel(b.x, b.y, w, h, on ? GOLD : hot ? '#ffffff' : '#5c4a46', on ? '#4a281e' : hot ? '#2a1e30' : '#1a1524');
    text(b.x + 8, b.y + 7, n, on ? GOLD : OR);
    // A word as well, for whoever does not see the colours.
    if (on) right(b.x + w - 8, b.y + 7, 'Chosen', GREEN);
    wrap(d, w - 16).forEach((l, j) => text(b.x + 8, b.y + 21 + j * 10, l, CR));
    button(b.x, b.y, w, h, () => {
      SFX.tick();
      f();
      keepOpt();
    });
    Object.assign(ui.hot.at(-1), { s: n, row: head });
  });
}

/** `start` begins the game. `book` holds the earlier games: the extra rules are for whoever has seen an ending. */
export function drawSetup(book, start) {
  wash();
  big(W / 2, 8, 'Game setup', '#ffd860', 2);
  mid(W / 2, 32, 'If this is your first game, leave everything as it is and press "Start".', CR);
  cards(
    50,
    'Enemies',
    'You can change this later, in "Settings".',
    66,
    FOES.map(([k, d]) => ({ n: strength(k).n, d, on: strength(opt.tough).k === k, f: () => (opt.tough = k) })),
  );
  cards(
    140,
    'When everybody falls',
    'What happens if your whole party is beaten in a fight.',
    46,
    FALL.map(([k, n, d]) => ({ n, d, on: !!opt.grim === k, f: () => (opt.grim = k) })),
  );
  if (mayAdd(book)) {
    wideButton(X, 207, 110, `Extra rules: ${chosenExtras().length || 'none'}`, openExtras, true, 20);
    text(X + 120, 214, 'Ways to make the game harder, once you know how it ends.', DIM);
  }
  wideButton(W / 2 - 124, 238, 120, withKey('Esc', 'Back'), back);
  wideButton(W / 2 + 4, 238, 120, keyed('Start'), start);
  cursorAt();
}
/** Enter and F start the game, and Escape goes back. The arrows are left to the ring. True if the key was used. */
export function setupKey(e, start) {
  if (e.key.startsWith('Arrow') || e.key === 'Delete') return false;
  if (e.repeat) return true;
  if (uses(e)) start();
  else if (e.key === 'Escape') back();
  return true;
}

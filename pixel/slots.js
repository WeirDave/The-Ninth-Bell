// Three games side by side. Each has a place of its own in the browser, and the screen "Saved games" chooses which one the title goes on with.
import {
  W,
  CR,
  DIM,
  GOLD,
  OR,
  big,
  button,
  dress,
  headOf,
  inBox,
  mid,
  palOf,
  panel,
  right,
  short,
  text,
  tw,
  wash,
  wideButton,
  cursorAt,
} from './draw.js';
import { SFX } from './sound.js';
import { leaderOf } from './classes.js';

export const SLOTS = [1, 2, 3],
  CHOSEN = 'ninthbell.pixel.slot';
/** Where a game lies. The first has the place that the only one had before, so that an older game is found there. */
export const keyOf = n => 'ninthbell.pixel.saga' + (n > 1 ? '.' + n : '');
export const chosen = () => {
  try {
    const n = +localStorage.getItem(CHOSEN);
    return SLOTS.includes(n) ? n : 1;
  } catch {
    return 1;
  }
};
export const keepChosen = n => {
  try {
    localStorage.setItem(CHOSEN, String(n));
  } catch {
    /* private window */
  }
};

let open = false,
  L = [],
  why = '';
/** Whether the screen covers the title. Called without a value, it only says so. `list` tells what is in each place, and is asked once, when the screen opens. */
export const slots = (v, list) => {
  const was = open;
  if (v !== undefined && v !== was) {
    open = v;
    why = '';
    L = v ? list() : [];
    for (const q of L) q.S?.party.forEach((m, i) => dress({ ...m, id: `slot:${q.n}:${i}` }));
    SFX.tick();
  }
  return was;
};
const whereIs = S =>
  S.stage === 'done'
    ? 'This game is finished.'
    : S.grim && S.stage === 'lost'
      ? 'This game is over.'
      : `In ${(S.depth && S.levels[S.depth]?.name) || 'Vessen'}`;
export function drawSlots(G) {
  wash();
  big(W / 2, 8, 'Saved games', '#ffd860', 2);
  mid(W / 2, 32, 'Choose the game to go on with, or an empty place for a new one.', DIM);
  L.forEach(({ n, S, bad }, i) => {
    const y = 46 + i * 56,
      on = n === G.slot,
      h = inBox({ x: 12, y, w: 456, h: 52 });
    panel(12, y, 456, 52, h ? '#ffffff' : on ? GOLD : '#5c4a46', h ? '#2a1e30' : '#1a1524');
    text(22, y + 8, `Game ${n}`, OR);
    if (on) text(22, y + 20, 'Chosen now', GOLD);
    if (S) {
      S.party.forEach((m, j) => {
        const id = `slot:${n}:${j}`;
        headOf(id, 92 + j * 25, y + 8, palOf(id), 19);
      });
      const names = S.party.map(m => m.name).join(', ');
      text(200, y + 8, tw(names) > 258 ? short(names, 258) : names, CR);
      text(200, y + 20, whereIs(S), DIM);
      text(200, y + 32, `Level ${leaderOf(S.party).level}`, DIM);
      right(458, y + 32, `Fights won: ${S.tally?.fights || 0}`, DIM);
    } else text(92, y + 14, bad ? 'This saved game cannot be read. It is kept as it is.' : 'Empty', bad ? '#ff9a7a' : DIM);
    button(12, y, 456, 52, () => {
      if (G.choose(n)) {
        slots(false);
        return;
      }
      SFX.no();
      why = 'The game chosen now could not be saved, so it stays. "Backup" copies it to a file.';
    });
    if (on) cursorAt('start');
  });
  mid(W / 2, 220, why || 'The settings and "Earlier games" are the same for all three.', why ? '#ff9a7a' : DIM);
  wideButton(W / 2 - 55, 234, 110, 'Done', () => slots(false));
}

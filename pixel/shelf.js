// The screen "Earlier games", which the title leads to: the endings and stories that have been seen, and every game that came to an end.
import { GEAR } from './rules.js';
import { CLASSES } from './party.js';
import { isPair } from './classes.js';
import { ENDINGS, LEVELS } from './story.js';
import { TALES } from './tales.js';
import { FELL, seen } from './past.js';
import { RULES } from './extra-rules.js';
import { W, CR, DIM, GOLD, OR, big, dress, headOf, mid, palOf, panel, right, short, text, wash, wideButton } from './draw.js';
import { SFX } from './sound.js';

const ROWS = 4,
  TOP = 88,
  STEP = 33;
let at = 0;
/** Whether the screen covers the title. Called without a value, it only says so. It always opens at the last game. */
let open = false;
export const shelf = v => {
  const was = open;
  if (v !== undefined && v !== was) {
    open = v;
    at = 0;
    SFX.tick();
  }
  return was;
};
export const pagesOf = book => Math.max(1, Math.ceil(book.length / ROWS));
export function turn(book, d) {
  const n = Math.max(0, Math.min(pagesOf(book) - 1, at + d));
  if (n !== at) {
    at = n;
    SFX.tick();
  }
}
export const sayHow = e =>
  e.end === FELL
    ? `Fell on level ${e.d}, ${LEVELS[e.d]?.n || 'under the abbey'}`
    : (ENDINGS[e.end]?.n || 'Finished') + (e.ends ? `, and ${e.ends.length - 1} more` : '');
/** What came of what the game left behind, or ''. */
export const sayLeft = e =>
  e.end === FELL ? (e.found ? 'Their pack was found' : 'Their pack is still down there') : e.keep ? `Left behind: ${GEAR[e.keep].n}` : '';

export function drawShelf(G) {
  const book = G.book,
    S = seen(book),
    n = pagesOf(book),
    kinds = Object.keys(ENDINGS);
  at = Math.min(at, n - 1);
  wash();
  big(W / 2, 8, 'Earlier games', '#ffd860', 2);
  // An ending that has not been seen is not named, because the name gives it away.
  kinds.forEach((k, i) => {
    const c = S.ends[k],
      w = 114,
      x = W / 2 - (kinds.length * (w + 2)) / 2 + i * (w + 2);
    panel(x, 32, w, 30, c ? '#a88654' : '#3c3448', c ? '#2a2030' : '#15111d');
    mid(x + w / 2, 38, c ? short(ENDINGS[k].n, w - 8) : '?', c ? GOLD : DIM);
    mid(x + w / 2, 49, c ? (c > 1 ? `Seen ${c} times` : 'Seen once') : 'Not seen yet', DIM);
  });
  const f = S.ends[FELL] || 0;
  mid(
    W / 2,
    70,
    `Stories of companions heard to the end: ${S.tales.size} of ${Object.keys(TALES).length}${f ? `   Parties that fell: ${f}` : ''}`,
    CR,
  );
  [...book]
    .reverse()
    .slice(at * ROWS, (at + 1) * ROWS)
    .forEach((e, i) => {
      const y = TOP + i * STEP,
        h = e.party[0];
      panel(12, y, 456, STEP - 3, e.end === FELL ? '#6a4048' : '#5c4a46', '#1a1524');
      e.party.forEach((m, j) => {
        const id = `past:${e.id}:${j}`;
        dress({ ...m, id });
        headOf(id, 18 + j * 25, y + 6, palOf(id), 19);
      });
      // The added rules of a game take a third line.
      const up = e.extra?.length ? 3 : 0;
      if (up) text(122, y + 20, `Extra rules: ${e.extra.map(k => RULES[k].short).join(', ')}`, '#d8b0ff');
      text(122, y + 6 - up, short(h.name, 130), OR);
      text(122, y + 17 - up * 2, `${CLASSES[h.cls].name}${isPair(h.cls) ? '' : ', level'} ${h.level}`, DIM);
      right(460, y + 6 - up, sayHow(e), e.end === FELL ? '#ff9a7a' : GOLD);
      right(460, y + 17 - up * 2, sayLeft(e) || `Fights won: ${e.fights}`, DIM);
    });
  if (n > 1) {
    wideButton(12, 234, 70, 'Newer', () => turn(book, -1), at > 0);
    wideButton(398, 234, 70, 'Older', () => turn(book, 1), at < n - 1);
    mid(W / 2, 223, `Page ${at + 1} of ${n}`, DIM);
  }
  wideButton(W / 2 - 55, 234, 110, 'Done', () => shelf(false));
}

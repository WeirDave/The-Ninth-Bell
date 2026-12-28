// Rules that somebody can add to a new game once they have seen the end of one. There are few, each is a sentence long, and each asks for another way of
// playing. A game keeps the names of its own in `S.extra`, and the book of earlier games remembers them.
import {
  W,
  CR,
  DIM,
  GOLD,
  GREEN,
  OR,
  big,
  button,
  digit,
  icon,
  inBox,
  mid,
  panel,
  rect,
  right,
  text,
  wash,
  wideButton,
  wrap,
} from './draw.js';
import { SFX } from './sound.js';
import { FELL } from './past.js';
import { RULES, rulesIn } from './extra-rules.js';

/** What is chosen for the next game, and whether the page for it is open. */
let chosen = [],
  open = false;
export const newExtras = () => {
  chosen = [];
  open = false;
};
export const extrasOpen = () => open;
export const chosenExtras = () => [...chosen];
/** They are offered to whoever has seen an ending. A party that fell is no end of the story. */
export const mayAdd = book => book.some(e => e.end !== FELL);
export const flip = k => {
  chosen = chosen.includes(k) ? chosen.filter(q => q !== k) : rulesIn([...chosen, k]);
  SFX.tick();
};
const show = v => {
  open = v;
  SFX.tick();
};
/** The button for the page, below the figure on the last step of a new character. */
export const extrasButton = (x, y, w) => wideButton(x, y, w, `Extra rules: ${chosen.length || 'none'}`, () => show(true));

export function drawExtras() {
  wash();
  big(W / 2, 12, 'Extra rules', '#ffd860', 2);
  mid(W / 2, 36, 'For whoever has seen the end once. They hold for this game only, from start to end.', CR);
  Object.entries(RULES).forEach(([k, q], i) => {
    const y = 56 + i * 54,
      on = chosen.includes(k),
      b = { x: 60, y, w: 360, h: 48 },
      hot = inBox(b);
    panel(b.x, y, b.w, b.h, on || hot ? GOLD : '#5c4a46', on ? '#4a281e' : '#1a1524');
    icon(q.pic, 72, y + 11, 2);
    text(112, y + 9, q.n, on ? GOLD : OR);
    wrap(q.d, 296)
      .slice(0, 2)
      .forEach((l, j) => text(112, y + 22 + j * 10, l, CR));
    right(410, y + 9, on ? 'On' : 'Off', on ? GREEN : DIM);
    button(b.x, y, b.w, b.h, () => flip(k), { extra: k });
  });
  rect(60, 222, 360, 1, '#3c3448');
  wideButton(W / 2 - 55, 234, 110, 'Done', () => show(false));
}
/** Escape and Enter close the page, and 1 to 3 turn a rule on or off. True if the key was used. */
export function extrasKey(e) {
  if (e.repeat) return true;
  const k = Object.keys(RULES)[digit(e) - 1];
  if (k) flip(k);
  else if (['Escape', 'Enter'].includes(e.key)) show(false);
  return true;
}

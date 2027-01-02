// A conversation and a note in large text. What does not fit on one page goes on to the next, and the answers follow the words.
import { CR, DIM, GOLD, OR, button, cursorAt, g, inBox, keyed, mid, panel, rect, text, touch, tw, ui, wideButton, wrap } from './draw.js';
import { LH, LW, zoomed } from './large.js';
import { SFX } from './sound.js';

const LINES = 9,
  X = 52,
  WIDE = LW - X - 4;
/** Which page of what is shown, and how many there are. */
let at = { key: '', p: 0, n: 1, asks: true };
const turn = d => {
  at.p = Math.max(0, Math.min(at.n - 1, at.p + d));
  SFX.tick();
};
/** F turns to the next page as long as there is one. True if it did. */
export function turnBig() {
  if (at.p >= at.n - 1) return false;
  turn(1);
  return true;
}
/** Whether the answers can be seen, so that a number does not choose one that nobody has read. */
export const asked = () => at.asks;
const begin = key => {
  if (at.key !== key) at = { key, p: 0, n: 1, asks: true };
};
/** The words as pages of lines, each [line, colour], and the answers as pages of [number, lines]. The last words and the answers share a page if there is room. */
export function pagesOf(lines, answers) {
  const P = [];
  for (let i = 0; i < lines.length; i += LINES) P.push({ L: lines.slice(i, i + LINES), A: [] });
  if (!P.length) P.push({ L: [], A: [] });
  const high = a => a.L.length * 10 + 7,
    room = LH - 14 - 17,
    all = answers.reduce((n, a) => n + high(a), 0),
    last = P.at(-1);
  // A few words above answers still take the height of the picture beside them.
  if (all && (last.L.length ? Math.max(last.L.length * 10 + 11, 52) + 3 : 0) + all <= room) {
    last.A = answers;
    return P;
  }
  let left = 0;
  for (const a of answers) {
    if (high(a) > left) {
      P.push({ L: [], A: [] });
      left = room;
    }
    P.at(-1).A.push(a);
    left -= high(a);
  }
  return P;
}
/** `o` has the title, `lines`, the colour of the frame, the answers as { t, why, live, dim, f }, what `next` does on the last page, and `picture`, which draws in 84 by 100 dots. */
export function drawBigTalk(key, o) {
  begin(key);
  zoomed(0, 0, () => {
    const A = o.answers.map((a, i) => ({ ...a, i, L: wrap(a.t, LW - 34) })),
      P = pagesOf(o.lines, A),
      q = P[(at.p = Math.min(at.p, P.length - 1))];
    at.n = P.length;
    at.asks = q.A.length > 0 || !A.length;
    mid(LW / 2, 3, o.title, GOLD);
    let y = 14;
    if (q.L.length) {
      const h = q.L.length * 10 + 9;
      g.save();
      g.translate(4, y);
      g.scale(0.5, 0.5);
      const zoom = ui.zoom,
        words = ui.words;
      ui.zoom = false;
      ui.words = null;
      o.picture();
      ui.zoom = zoom;
      ui.words = words;
      g.restore();
      panel(X, y, WIDE, h, o.frame, '#17121f');
      q.L.forEach(([s, c], i) => text(X + 8, y + 5 + i * 10, s, c));
      y += Math.max(h, q.A.length ? 52 : 0) + 3;
    }
    for (const a of q.A) {
      const b = { x: 4, y, w: LW - 8, h: a.L.length * 10 + 5 },
        on = a.live && inBox(b);
      panel(b.x, b.y, b.w, b.h, on ? GOLD : a.live ? '#a88654' : '#4a4050', on ? '#4a281e' : a.live ? '#2a2030' : '#1c1826');
      if (!touch) text(10, y + 4, a.i + 1, a.live ? OR : '#948aa2');
      a.L.forEach((s, i) => text(20, y + 4 + i * 10, s, !a.live || a.dim ? DIM : CR));
      button(b.x, b.y, b.w, b.h, a.f);
      if (a.start) cursorAt('start');
      y += b.h + 2;
    }
    foot(o.next);
  });
}
function foot(next, words = 'Continue') {
  const y = LH - 16,
    more = at.p < at.n - 1;
  if (at.n > 1) text(LW - 30, y + 4, `${at.p + 1} of ${at.n}`, DIM);
  if (at.p) wideButton(4, y, 50, 'Back', () => turn(-1), true, 14);
  if (more) wideButton(LW / 2 - 45, y, 90, keyed('More'), () => turn(1), true, 14);
  else if (next) wideButton(LW / 2 - 45, y, 90, keyed(words), next, true, 14);
}
/** A note on its paper. */
export function drawBigNote(key, title, words, away) {
  begin(key);
  zoomed(0, 0, () => {
    const L = wrap(words, LW - 40),
      n = 9;
    at.n = Math.ceil(L.length / n);
    at.p = Math.min(at.p, at.n - 1);
    panel(10, 4, LW - 20, LH - 23, '#a8895a', '#2a2218');
    rect(13, 7, LW - 26, LH - 29, '#d8c69a');
    text(LW / 2 - (tw(title) >> 1), 10, title, '#5c2430', false);
    L.slice(at.p * n, at.p * n + n).forEach((s, i) => text(20, 22 + i * 10, s, '#33241c', false));
    foot(away, 'Put it away');
  });
}

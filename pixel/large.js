// Large text, for small screens and weak eyes. What is drawn inside `zoomed` comes out two thirds larger, letters, buttons and all, so a screen is
// laid out once more for the smaller space of LW by LH that is left then.
import { W, g, ui } from './draw.js';

/** At this size a capital letter is 16 dots high on a phone of 812 by 375. */
export const K = 5 / 3,
  LW = Math.floor(W / K),
  LH = Math.floor(227 / K);
export const large = { on: false };
/** Draws with the point (x, y) of the screen as the place that stays where it is. Buttons and words are known by where they come out. */
export function zoomed(x, y, f) {
  const { ptr, hot, words } = ui,
    to = q => Object.assign(q, { x: x + (q.x - x) * K, y: y + (q.y - y) * K, w: q.w * K, h: q.h * K }),
    a = hot.length,
    b = words?.length;
  g.save();
  g.translate(x, y);
  g.scale(K, K);
  g.translate(-x, -y);
  g.imageSmoothingEnabled = true;
  ui.zoom = true;
  ui.ptr = { x: x + (ptr.x - x) / K, y: y + (ptr.y - y) / K };
  try {
    return f();
  } finally {
    ui.zoom = false;
    ui.ptr = ptr;
    g.imageSmoothingEnabled = false;
    g.restore();
    ui.hot.slice(a).forEach(to);
    words?.slice(b).forEach(to);
  }
}

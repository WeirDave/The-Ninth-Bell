// A ring round one button, moved with the keys, so that every screen can be used without a pointer. It goes over the list of buttons that is made anew
// on every frame, so a screen does not have to know of it. This file only chooses; view.js moves the pointer there, and with it everything that a mouse would show.
import { W, H, rect, ui } from './draw.js';

const holds = (b, x, y) => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h,
  midOf = b => [b.x + b.w / 2, b.y + b.h / 2];
/** A point of a button that no later one covers, or null: near the middle if possible. */
export function open(b, hot) {
  const over = hot.slice(hot.indexOf(b) + 1),
    [x, y] = midOf(b),
    free = (p, q) => p >= 0 && q >= 0 && p < W && q < H && holds(b, p, q) && !over.some(o => holds(o, p, q));
  for (const r of [0, 0.3, 0.45])
    for (const [i, j] of [
      [0, 0],
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      const p = Math.floor(x + i * r * b.w),
        q = Math.floor(y + j * r * b.h);
      if (free(p, q)) return { x: p, y: q };
    }
  return null;
}
/** The buttons that the ring goes to, in the order in which one reads: row by row. What lies over the whole screen, and only means "anywhere", is left out. */
export function stops(hot) {
  const L = hot.filter(b => (b.fn || b.tipKey) && !b.toy && b.w * b.h < (W * H) / 2 && open(b, hot)).sort((a, b) => a.y - b.y || a.x - b.x),
    rows = [];
  for (const b of L) {
    const r = rows.at(-1);
    if (r && b.y < r.y + Math.max(5, r.h / 2)) r.L.push(b);
    else rows.push({ y: b.y, h: b.h, L: [b] });
  }
  return rows.flatMap(r => r.L.sort((a, b) => a.x - b.x));
}
/** The button that the ring is on, as it was when it came there, or null. `auto` while it lies where the screen begins, and has not been moved from there. */
export const ring = { at: null, auto: false };
/** The rows of the party at the bottom come after everything that a screen is there for. */
const FOOT = 228;
/** Where the ring begins: on the button that F means, or else on what the screen offers first. What only leads away comes last. */
export function first(hot, isMain = b => b.main, foot = FOOT) {
  const L = stops(hot);
  return L.findLast(isMain) || L.find(b => b.start) || L.find(b => !b.away && b.y < foot) || L.find(b => b.away) || L[0] || null;
}
/** Leaves the ring where it is and counts it as moved there by hand. */
const byHand = b => {
  if (b) ring.auto = false;
  return b;
};
const same = (a, b) => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
/** The same button in the list of this frame. One that has moved is known by what it stands for. */
export const ringed = (hot = ui.hot) =>
  (ring.at &&
    (hot.findLast(b => same(b, ring.at)) ||
      (ring.at.tipKey && hot.findLast(b => b.tipKey && JSON.stringify(b.tipKey) === JSON.stringify(ring.at.tipKey))))) ||
  null;
/** To the next button, or with -1 to the one before. */
export function step(d, hot = ui.hot) {
  const L = stops(hot),
    i = L.indexOf(ringed(hot));
  return byHand((ring.at = L.length ? L[i < 0 ? (d > 0 ? 0 : L.length - 1) : (i + d + L.length) % L.length] : null));
}
/** To the closest button on one side. `x` and `y` are -1, 0 or 1. Stays where it is if there is none. Buttons with the same `row` belong together, and left and right do not lead out of it. */
export function go(x, y, hot = ui.hot) {
  const from = ringed(hot);
  if (!from) return step(1, hot);
  const [a, b] = midOf(from);
  let best = null,
    least = 1e9;
  for (const q of stops(hot)) {
    if (q === from || (x && from.row && q.row !== from.row)) continue;
    const [c, d] = midOf(q),
      along = (c - a) * x + (d - b) * y,
      off = x
        ? Math.max(0, q.y - from.y - from.h + 1, from.y - q.y - q.h + 1)
        : Math.max(0, q.x - from.x - from.w + 1, from.x - q.x - q.w + 1),
      n = along + off * 3 + Math.abs(x ? d - b : c - a) * 0.2;
    if (along > 2 && n < least) {
      least = n;
      best = q;
    }
  }
  return best ? byHand((ring.at = best)) : null;
}
export function drawRing() {
  const b = ringed();
  if (!b) return;
  const x = Math.max(1, b.x - 1),
    y = Math.max(1, b.y - 1),
    w = Math.min(W - 1, b.x + b.w + 1) - x,
    h = Math.min(H - 1, b.y + b.h + 1) - y;
  for (const [d, c] of [
    [1, '#0a080e'],
    [0, '#ffffff'],
  ]) {
    rect(x - d, y - d, w + d * 2, 1, c);
    rect(x - d, y + h - 1 + d, w + d * 2, 1, c);
    rect(x - d, y - d, 1, h + d * 2, c);
    rect(x + w - 1 + d, y - d, 1, h + d * 2, c);
  }
}

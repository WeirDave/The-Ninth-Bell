// What a finger needs and a mouse does not: a tap that may miss by a little, and a picture that can be made larger. Numbers only, so that all of it can be tested.
/** How far a finger may miss a button, in dots of the screen. On a phone held sideways that is about two millimetres. */
export const MISS = 10;
/** How far a finger may slip and still mean a tap. */
export const SLIP = 8;
export const MOST = 2.5;
const within = (b, x, y) => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h;
/** Where a tap was meant: the point itself if something is there, or else the nearest point of a button close by. Of buttons that lie over each other the last one is on top. */
export function meant(hot, { x, y }, miss = MISS) {
  if (hot.some(b => within(b, x, y))) return { x, y };
  let best = null,
    far = miss;
  for (const b of hot) {
    if (!b.fn) continue;
    const X = Math.max(b.x, Math.min(b.x + b.w - 1, x)),
      Y = Math.max(b.y, Math.min(b.y + b.h - 1, y)),
      d = Math.hypot(X - x, Y - y);
    if (d <= far && within(b, X, Y)) {
      far = d;
      best = { x: X, y: Y };
    }
  }
  return best || { x, y };
}
/** A view of a picture `w` by `h`: `k` times as large, and moved by x and y, which are never above 0. */
export const whole = (w, h) => ({ k: 1, x: 0, y: 0, w, h });
export const keep = z => {
  z.x = Math.min(0, Math.max(z.w - z.w * z.k, z.x));
  z.y = Math.min(0, Math.max(z.h - z.h * z.k, z.y));
  return z;
};
/** The point of the picture that is seen at a point of the screen. */
export const inside = (z, { x, y }) => ({ x: (x - z.x) / z.k, y: (y - z.y) / z.k });
/** Where the middle of something `w` wide has to be so that all of it is seen, when it should be at x. What is wider than the view starts at its left edge. */
export const fitting = (z, x, w) => {
  const l = -z.x / z.k + 2 + w / 2,
    r = (z.w - z.x) / z.k - 2 - w / 2;
  return Math.max(l, Math.min(r, x));
};
/** Where a stick is pushed to by a thumb at (x, y): how far to the right and how far forward, each from -1 to 1. Close to its middle it rests, so that a thumb may lie on it. */
export function pushed({ x: X, y: Y, r }, x, y) {
  const a = x - X,
    b = Y - y,
    far = Math.hypot(a, b),
    n = Math.min(1, Math.max(0, (far / r - 0.2) / 0.7));
  return n ? { x: (a / far) * n, y: (b / far) * n } : { x: 0, y: 0 };
}
/** The view after two fingers have moved from `from` to `to`, each a pair of points. What was between them stays between them. `most` is how large it can get. */
export function pinch(z, from, to, most = MOST) {
  const mid = ([a, b]) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }),
    gap = ([a, b]) => Math.max(12, Math.hypot(a.x - b.x, a.y - b.y));
  const k = Math.max(1, Math.min(most, (z.k * gap(to)) / gap(from))),
    p = inside(z, mid(from)),
    m = mid(to);
  return keep({ ...z, k, x: m.x - p.x * k, y: m.y - p.y * k });
}
/** The view with a point of the picture in the middle, as nearly as the edges allow. */
export const upon = (z, k, { x, y }) => keep({ ...z, k, x: z.w / 2 - x * k, y: z.h / 2 - y * k });
/** Moves a view a part of the way until a point of the picture is well inside it. Says whether it is there. */
export function follow(z, p, part) {
  const X = p.x * z.k + z.x,
    Y = p.y * z.k + z.y,
    a = z.w * 0.28,
    b = z.h * 0.25,
    was = [z.x, z.y];
  const dx = X < a ? a - X : X > z.w - a ? z.w - a - X : 0,
    dy = Y < b ? b - Y : Y > z.h - b ? z.h - b - Y : 0;
  z.x += dx * part;
  z.y += dy * part;
  keep(z);
  return Math.hypot(z.x - was[0], z.y - was[1]) < 0.2;
}

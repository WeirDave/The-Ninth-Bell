// The chests in the halls: their shape, their wood and iron, and how one opens. It knows nothing of the screen; walk.js draws the faces.
// Places are [s, d, z]: along the front to the right of whoever stands before it, out towards that person, and up. A square measures 1.
import { rng } from './rules.js';
import { countOf } from './brews.js';

/** Half the width, half the depth, and how high the body and the straight and the round part of the lid are. */
export const WIDE = 0.28,
  DEPTH = 0.145,
  BODY = 0.22,
  SKIRT = 0.03,
  ROUND = 0.085;
const BOARD = 0.02,
  FLOOR = 0.03,
  LEAN = 1.3,
  POINTS = 128;
/** The open lid leans back this far behind the body, so a chest has to stand at least so far from a wall. */
export const BEHIND = 0.09;

/** When each part of the opening begins and ends, in milliseconds after the lock gives way. Potions and a find leave after the first of the coins. */
export const TIMES = { lid: [90, 780], loot: [950, 1750], potion: [1150, 2300], find: [1700, 3500], end: 2100 };
/** When there is nothing more to see. `got` is what came out: { gold, potions, brews, find }. */
export const endOf = got => (got.find ? TIMES.find[1] : countOf(got) ? TIMES.potion[1] : TIMES.end - 100) + 100;
/** How high the gold lies, from 0 to 1: a few coins, or a heap. */
export const heapOf = n => (n > 0 ? Math.min(1, 0.6 + n / 150) : 0);
/**
 * Where a potion or a find is, `t` milliseconds after the chest began to open. `out` runs from its place in the gold (0) to the hands of the party (1), and `up` is how
 * far it has been lifted into view. Both hang in the air for a moment, a find for longer, so that they can be made out. Null once it is gone.
 */
export function liftAt(t, kind) {
  const k = part(t, TIMES[kind]),
    ease = q => q * q * (3 - 2 * q);
  if (k >= 1) return null;
  const [up, wait] = kind === 'potion' ? [0.4, 0.55] : [0.3, 0.75];
  return { up: ease(Math.min(1, k / up)), out: ease(Math.max(0, (k - wait) / (1 - wait))) };
}
const part = (t, [a, b]) => Math.max(0, Math.min(1, (t - a) / (b - a)));
/** How a chest stands `t` milliseconds after it began to open, or closed if `t` is null: the lid from 0 to 1, what is left of the gold, and the shine of it. */
export function stateAt(t) {
  if (t === null) return { lid: 0, gold: 1, glow: 0 };
  // The lid goes up, falls back against its hinges and settles.
  const k = part(t, TIMES.lid),
    lid = k < 0.8 ? 1.04 * Math.sin(((k / 0.8) * Math.PI) / 2) : 1 + 0.04 * Math.cos((((k - 0.8) / 0.2) * Math.PI) / 2),
    gold = 1 - part(t, TIMES.loot);
  return { lid, gold, glow: Math.min(1, k * 1.3) * gold };
}

// ---------- what it is made of
const hex = s => [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16));
const WOOD = hex('74482c'),
  IRON = hex('5e5a66'),
  GILT = hex('d8a640'),
  DARK = hex('140e12'),
  CLOTH = hex('6c2230'),
  COIN = hex('f0b838');
/** A picture `w` by `h` points, counted from the lower left, in three sizes. `f` gives a colour and how bright it is. */
function skin(w, h, f) {
  w = Math.round(w);
  h = Math.round(h);
  const out = [];
  let P = [];
  for (let v = 0; v < h; v++)
    for (let u = 0; u < w; u++) {
      const [c, m] = f(u, v, w, h);
      P.push(c.map(q => Math.min(255, q * m)));
    }
  for (let l = 0; l < 3; l++) {
    out.push({ w, h, d: Uint32Array.from(P, ([r, g, b]) => ((1 << 24) | (b << 16) | (g << 8) | r) >>> 0) });
    const W = w >> 1,
      H = h >> 1,
      N = [];
    for (let v = 0; v < H; v++)
      for (let u = 0; u < W; u++) {
        const L = [0, 1, w, w + 1].map(k => P[v * 2 * w + u * 2 + k]);
        N.push([0, 1, 2].map(k => (L[0][k] + L[1][k] + L[2][k] + L[3][k]) / 4));
      }
    P = N;
    w = W;
    h = H;
  }
  return out;
}
const r = rng(4711),
  grit = Float32Array.from({ length: 4096 }, () => r()),
  noise = (u, v) => grit[(u * 37 + v * 101) & 4095];
/** Boards that lie along the front, with a dark line between them and a grain. */
const planks = (u, v, high = 9) => [
  WOOD,
  v % high === 0
    ? 0.42
    : v % high === high - 1
      ? 1.25
      : 0.84 +
        (Math.floor(v / high) % 3) * 0.08 +
        Math.sin(u * 0.22 + Math.sin(v * 1.7) * 2) * 0.08 +
        (noise(u >> 2, v) < 0.16 ? -0.16 : 0),
];
/** Iron, bright along its upper left edge, dark along the other, with a rivet every so often. `a` runs across a strap of the width `n`, `b` along it. */
const strap = (a, b, n) => {
  const e = b % 11,
    x = a - (n - 1) / 2,
    y = e - 5,
    d = Math.hypot(x, y);
  return d < 1.8
    ? [IRON, x - y < 0 ? 1.9 : 1.2]
    : d < 2.7
      ? [IRON, 0.5]
      : [IRON, a === 0 ? 1.3 : a === n - 1 ? 0.55 : 0.85 + noise(a, b) * 0.12];
};
const STRAPS = [
    [0, 6],
    [15, 6],
    [51, 6],
    [66, 6],
  ],
  onStrap = u => STRAPS.find(([a, n]) => u >= a && u < a + n);
const wall = (u, v, w, h) => {
  const s = onStrap(u);
  return v < 3
    ? [IRON, v ? 0.8 : 0.5]
    : v >= h - 3
      ? [GILT, v === h - 1 ? 1.15 : v === h - 3 ? 0.5 : 0.85]
      : s
        ? strap(u - s[0], v, s[1])
        : planks(u, v);
};
const lining = (u, v, w, h) => [CLOTH, (0.32 + (0.6 * v) / h) * (noise(u, v) < 0.2 ? 0.86 : 1)];
const arcOf = L => L.reduce((n, p, i) => n + (i ? Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0), 0);
/** The outline of the lid from its front edge over the top to the hinge, as [out from the hinge, up]. */
const RIM = [
    [DEPTH * 2, 0],
    ...Array.from({ length: 9 }, (_, i) => {
      const a = (i / 8) * Math.PI;
      return [DEPTH + DEPTH * Math.cos(a), SKIRT + ROUND * Math.sin(a)];
    }),
    [0, 0],
  ],
  ARC = arcOf(RIM);
const X = WIDE * 2 * POINTS,
  SKINS = {
    front: skin(X, BODY * POINTS, (u, v, w, h) => {
      // the plate of the lock, with its hole
      const a = Math.abs(u - (w - 1) / 2),
        b = v - 9;
      if (a > 8 || b < 0 || b < a - 5) return wall(u, v, w, h);
      if (Math.hypot(a, b - 10) < 2.3 || (a < 1.2 && b > 3 && b < 10)) return [DARK, 1];
      return [GILT, a > 7 || b < 1.5 || b < a - 3.5 ? 0.55 : u < w / 2 - 6 ? 1.3 : 0.95 + noise(u, v) * 0.1];
    }),
    back: skin(X, BODY * POINTS, wall),
    side: skin(DEPTH * 2 * POINTS, BODY * POINTS, (u, v, w, h) => {
      const x = Math.abs(u - (w - 1) / 2),
        ring = Math.hypot(x / 1.2, v - 14); // a ring to carry it by
      if (ring > 4.2 && ring < 6 && v < 15) return [IRON, v < 10 ? 1.4 : 0.9];
      if (v > 13 && v < 18 && x < 8.5 && x > 3) return [IRON, 1.2];
      return u < 5 ? strap(u, v, 5) : u >= w - 5 ? strap(u - w + 5, v, 5) : v < 3 || v >= h - 3 ? wall(6, v, w, h) : planks(u, v);
    }),
    lid: skin(X, ARC * POINTS, (u, v, w, h) => {
      const a = Math.abs(u - (w - 1) / 2),
        s = onStrap(u);
      if (v < 12 && a < 4.5 && (v < 10 || a < 3)) return [GILT, a > 3.4 || v > 10 ? 0.6 : v > 2 && v < 5 && a < 1.5 ? 0.4 : 1.1];
      return v < 3 || v >= h - 3 ? [GILT, v === 0 ? 0.55 : v === 2 ? 1.2 : 0.9] : s ? strap(u - s[0], v, s[1]) : planks(u, v, 7);
    }),
    cap: skin(DEPTH * 2 * POINTS, (SKIRT + ROUND) * POINTS, (u, v, w) => {
      const q = Math.hypot((u - (w - 1) / 2) / (w / 2), Math.max(0, v - SKIRT * POINTS) / (ROUND * POINTS));
      return v < 3 ? [GILT, v ? 0.95 : 0.55] : q > 0.8 ? [IRON, q > 0.86 && q < 0.92 ? 1.25 : 0.8] : planks(u, v, 7);
    }),
    lining: skin(X, BODY * POINTS, lining),
    under: skin(X, ARC * POINTS, (u, v, w, h) =>
      u < 4 || u >= w - 4 || v < 4 ? [WOOD, 0.75] : [CLOTH, (0.75 + 0.2 * Math.sin((v / h) * Math.PI)) * (noise(u, v) < 0.2 ? 0.88 : 1)],
    ),
    bottom: skin(X, DEPTH * 2 * POINTS, (u, v, w, h) => [CLOTH, 0.3 + 0.25 * Math.min(1, Math.min(u, v, w - u, h - v) / 10)]),
    edge: skin(X, BOARD * POINTS, (u, v) => [WOOD, v ? 1.15 : 0.7]),
    gold: (() => {
      // coins on coins, the later ones over the earlier ones
      const w = 68,
        h = 36,
        L = Array(w * h)
          .fill(null)
          .map(() => [COIN, 0.35]);
      for (let k = 0; k < 230; k++) {
        const x = r() * w,
          y = r() * h,
          a = 3 + r() * 1.3,
          b = a * (0.55 + r() * 0.4),
          m = 0.72 + r() * 0.45,
          c = r() < 0.12 ? hex('d8dce4') : COIN;
        for (let j = -5; j <= 5; j++)
          for (let i = -5; i <= 5; i++) {
            const u = Math.round(x) + i,
              v = Math.round(y) + j,
              d = Math.hypot(i / a, j / b);
            if (d < 1 && u >= 0 && v >= 0 && u < w && v < h) L[v * w + u] = [c, d > 0.72 ? (j - i > 0 ? m * 1.45 : m * 0.5) : m];
          }
      }
      return skin(w, h, (u, v) => L[v * w + u]);
    })(),
  };

// ---------- its faces
/**
 * All flat faces of a chest in a state from `stateAt`. Each is { p: corners, o, u, v: the place and the two sides of its picture, n: which way it looks, tex, back },
 * `heap` says how much gold there is (see `heapOf`), and the picture on its other side, if that can ever be seen, `from` is where on the picture it begins, as a share of its height, and `share` how much of it is used.
 */
export function facesOf({ lid, gold, glow }, heap = 1) {
  const L = [],
    W = WIDE,
    B = DEPTH,
    quad = (o, u, v, n, tex, more) => L.push({ p: [o, add(o, u), add(add(o, u), v), add(o, v)], o, u, v, n, tex: SKINS[tex], ...more });
  quad([-W, B, 0], [2 * W, 0, 0], [0, 0, BODY], [0, 1, 0], 'front');
  quad([-W, -B, 0], [2 * W, 0, 0], [0, 0, BODY], [0, -1, 0], 'back');
  for (const s of [-1, 1]) quad([s * W, -B, 0], [0, 2 * B, 0], [0, 0, BODY], [s, 0, 0], 'side');
  if (lid > 0) {
    const w = W - BOARD,
      b = B - BOARD,
      up = [0, 0, BODY - FLOOR],
      warm = { warm: glow };
    for (const s of [-1, 1]) {
      quad([-w, s * b, FLOOR], [2 * w, 0, 0], up, [0, -s, 0], 'lining', warm);
      quad([s * w, -b, FLOOR], [0, 2 * b, 0], up, [-s, 0, 0], 'lining', warm);
      quad([-W, s > 0 ? b : -B, BODY], [2 * W, 0, 0], [0, BOARD, 0], [0, 0, 1], 'edge');
      quad([s > 0 ? w : -W, -b, BODY], [BOARD, 0, 0], [0, 2 * b, 0], [0, 0, 1], 'edge');
    }
    quad([-w, -b, FLOOR], [2 * w, 0, 0], [0, 2 * b, 0], [0, 0, 1], 'bottom', warm);
    // The heap is highest along the middle, and sinks as the coins leave it.
    if (heap * gold > 0) {
      const z = FLOOR + 0.1 * gold * heap,
        h = 0.045 * gold * heap;
      for (const s of [-1, 1]) quad([-w, s * b, z], [2 * w, 0, 0], [0, -s * b, h], [0, s * h, b], 'gold', { warm: 0.1 + glow * 0.55 });
    }
  }
  const a = lid * LEAN,
    c = Math.cos(a),
    q = Math.sin(a),
    at = (s, [d, z]) => [s, -B + d * c - z * q, BODY + d * q + z * c],
    turn = (d, z) => [0, d * c - z * q, d * q + z * c];
  let far = 0;
  for (let i = 1; i < RIM.length; i++) {
    const [d0, z0] = RIM[i - 1],
      [d1, z1] = RIM[i],
      len = Math.hypot(d1 - d0, z1 - z0);
    quad(at(-W, RIM[i - 1]), [2 * W, 0, 0], turn(d1 - d0, z1 - z0), turn(z1 - z0, d0 - d1), 'lid', {
      back: SKINS.under,
      from: far / ARC,
      share: len / ARC,
      warm: glow * 0.5,
    });
    far += len;
  }
  for (const s of [-1, 1])
    L.push({
      p: RIM.map(p => at(s * W, p)),
      o: at(s * W, [0, 0]),
      u: turn(2 * B, 0),
      v: turn(0, SKIRT + ROUND),
      n: [s, 0, 0],
      tex: SKINS.cap,
      back: SKINS.under,
      warm: glow * 0.5,
    });
  return L;
}
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// The four kinds of trap as pictures: what can be seen of each before it goes off, the moment it does, and what is left afterwards.
import { motion } from './motion.js';
import { rect, dot, big } from './draw.js';

/** The moment, in milliseconds: when it comes, when it hits, when the words follow, and when everything lies still. */
export const COMES = 260,
  HITS = 430,
  WORDS = 1000,
  STILL = 2600;
const ease = k => 1 - (1 - k) ** 3,
  part = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const STEEL = ['#4c5064', '#8a90a4', '#c8d0dc', '#ffffff'],
  IRON = ['#2a2630', '#6a6472', '#a8a0a8'],
  ROCK = ['#38333f', '#5c566a', '#7a7488'];

/** Darts: how high each flies, and how far along the hall it comes to rest. The second one hits a shoulder. */
const DARTS = [
  [43, 1],
  [50, 0.53],
  [57, 1],
  [64, 1],
  [71, 1],
];
function dart(x, y) {
  dot(x - 11, y, 9, 1, '#a87444');
  dot(x - 2, y - 0.5, 3, 2, STEEL[2]);
  dot(x + 1, y, 1.5, 1, STEEL[3]);
  dot(x - 13, y - 1, 3, 1, '#e04848');
  dot(x - 13, y + 1, 3, 1, '#a02c34');
}
/** Stones: where each lies in the end, how large it is, and how much later than the first it falls. The first two fall on somebody's head. */
const STONES = [
  [-6, 13, 0],
  [9, 11, 30],
  [-22, 10, 90],
  [24, 12, 130],
  [1, 9, 200],
  [-34, 7, 240],
  [37, 7, 180],
  [-13, 7, 300],
  [15, 6, 340],
];
function stone(x, y, s) {
  const h = Math.round(s * 0.75);
  rect(x - s / 2 + 1, y - h, s - 2, h, ROCK[1]);
  rect(x - s / 2, y - h + 1, s, h - 2, ROCK[1]);
  rect(x - s / 2 + 1, y - h, s - 3, 1, ROCK[2]);
  rect(x - s / 2, y - h + 1, 1, h - 3, ROCK[2]);
  rect(x - s / 2 + 1, y - 1, s - 2, 1, ROCK[0]);
  rect(x + s / 2 - 1, y - h + 2, 1, h - 3, ROCK[0]);
}
/** The blade on its arm, turned by `a` round a point in the ceiling. Every dot of the picture is looked up in the shape as it hangs straight down. */
function blade(X, Y, a) {
  const c = Math.cos(a),
    s = Math.sin(a),
    L = 48;
  for (let j = 0; j < 80; j++)
    for (let i = -76; i < 76; i++) {
      const u = i * c + j * s,
        v = j * c - i * s,
        d = Math.hypot(u, v - L);
      if (v > 0 && v < L && Math.abs(u) < 1.5) rect(X + i, Y + j, 1, 1, u < 0 ? IRON[2] : IRON[1]);
      if (v >= L && d < 19 && v - L < 16)
        rect(X + i, Y + j, 1, 1, v < L + 2 ? IRON[1] : d > 17 || v - L > 14 ? STEEL[3] : d > 13 ? STEEL[2] : STEEL[1]);
    }
}
/** One hook, `n` high, with its point turned to one side. */
function hook(x, y, n, side) {
  if (n < 1) return;
  rect(x, y - n, 2, n, IRON[2]);
  rect(x, y - n, 1, n, STEEL[2]);
  if (n < 8) return;
  rect(x + side, y - n - 1, 3, 2, STEEL[2]);
  rect(x + side * 3, y - n, 2, 4, STEEL[2]);
  rect(x + side * 4 + (side > 0 ? 0 : 1), y - n + 3, 1, 3, STEEL[3]);
}
const HOOKS = [-40, -26, -12, 6, 20, 34];

/** What can be seen of a trap in a hall of `w` by `h` with its corner at (x, y). `t` is how long ago it went off, or less than 0 if it has not. */
export function behind(kind, t, x, y, w, h) {
  const c = x + w / 2,
    foot = y + h - 9;
  if (kind === 'darts')
    for (const [q] of DARTS) {
      rect(x + 1, y + q - 1, 4, 4, '#8a8496');
      rect(x + 1, y + q - 1, 3, 3, '#0a080e');
    }
  if (kind === 'blade') {
    rect(c - 56, y, 112, 4, '#8a8496');
    rect(c - 55, y, 110, 3, '#0a080e');
    if (t >= COMES) blade(c, y - 6, swing(t));
    else {
      rect(c - 47, y, 14, 2, STEEL[1]);
      rect(c - 46, y + 1, 12, 1, STEEL[3]);
    }
  }
  if (kind === 'stones') {
    if (t < COMES) {
      for (const [a, b, n, m] of [
        [-30, 0, 1, 9],
        [-30, 9, 13, 1],
        [-17, 9, 1, 8],
        [-17, 17, 24, 1],
        [7, 10, 1, 8],
        [7, 10, 18, 1],
        [25, 0, 1, 11],
        [-5, 0, 1, 17],
      ])
        rect(c + a, y + b, n, m, '#16121e');
    } else
      for (let i = -32; i < 32; i += 4) {
        const n = 8 + Math.abs((i * 7) % 5) * 2 - Math.abs(i) / 6;
        rect(c + i, y, 4, n, '#0a080e');
        rect(c + i, y + n, 4, 1, ROCK[2]);
      }
  }
  if (kind === 'hooks')
    for (const q of HOOKS) {
      rect(c + q - 3, foot, 8, 3, '#8a8496');
      rect(c + q - 2, foot, 6, 2, '#0a080e');
    }
}
/** From behind one shoulder through the hall and back, until it hangs straight down. */
function swing(t) {
  const k = Math.min(t, STILL + 1200) - HITS;
  return k < 0 ? -1.45 * (-k / (HITS - COMES)) : Math.sin(k / 210) * 0.95 * Math.exp(-k / 750);
}
/** What flies, falls or snaps up in front of whoever stands there. */
export function front(kind, t, x, y, w, h) {
  if (t < COMES) return;
  const c = x + w / 2,
    foot = y + h - 9;
  if (kind === 'darts')
    for (const [i, [q, far]] of DARTS.entries()) {
      const k = part(t, COMES + i * 12, far < 1 ? HITS : HITS + 90);
      if (far < 1 && t > HITS + 60) {
        const f = part(t, HITS + 60, HITS + 420);
        dart(x + w * far - 20 * f, y + q + (h - 14 + i - q) * f * f);
      } else dart(x + 8 + (w * far - 10) * k, y + q);
    }
  if (kind === 'stones') {
    for (const [a, s, late] of STONES) {
      const k = part(t, COMES + late, COMES + late + 330);
      if (k > 0) stone(c + a, y + 6 + (foot + 3 + (Math.abs(a) % 4) - y - 6) * k * k, s);
    }
    const f = part(t, HITS, STILL);
    if (f > 0 && f < 1)
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4,
          r = ease(f) * (14 + i * 2.3);
        rect(
          c + Math.cos(a) * r - 3,
          foot - 4 + Math.sin(a) * r * 0.3 - f * 12,
          4 + (i % 4),
          3 + (i % 3),
          i % 2 ? '#8a8496' : '#6a647a',
          0.55 * (1 - f),
        );
      }
  }
  if (kind === 'hooks') {
    const k = part(t, COMES + 60, HITS),
      n = Math.round(24 * ease(k) + (t > HITS ? Math.sin((t - HITS) / 28) * 3 * Math.exp(-(t - HITS) / 160) : 0));
    HOOKS.forEach((q, i) => hook(c + q, foot + 1, n - (i % 2) * 5, i < 3 ? 1 : -1));
  }
}
/** Which way whoever was hit is thrown, so that the trap can be seen afterwards. */
const THROWN = { darts: 26, blade: -62, stones: -66, hooks: -68 };
export const thrown = (kind, t) => {
  const k = part(t, HITS, HITS + 280);
  return [THROWN[kind] * ease(k), -Math.sin(k * Math.PI) * 9];
};
/** How far the picture shakes. */
export const quake = (kind, t) => {
  const k = t - HITS;
  return k < 0 || k > 500 || !motion.on
    ? [0, 0]
    : [Math.sin(k / 13) * (kind === 'stones' ? 5 : 3) * (1 - k / 500), Math.cos(k / 17) * 2 * (1 - k / 500)].map(Math.round);
};
/** The red of the blow over the hall, and the hit points that were lost over whoever lost them. */
export function blow(t, n, X, Y, x, y, w, h) {
  const k = part(t, HITS, HITS + 320);
  if (k > 0 && k < 1 && motion.on) rect(x, y, w, h, '#e02c2c', 0.38 * (1 - k));
  const f = part(t, HITS, HITS + 1700);
  if (f > 0 && f < 1) big(X, Math.max(y + 3, Y - 8 - 8 * ease(f)), `-${n}`, '#ff6a5a');
}

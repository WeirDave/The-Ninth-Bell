// Seeded randomness, dice and small maths helpers shared by every module.
export class RNG {
  constructor(seed = 1) {
    this.s = seed >>> 0 || 1;
  }
  next() {
    let t = (this.s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  f(a = 1, b) {
    return b === undefined ? this.next() * a : a + this.next() * (b - a);
  }
  i(a, b) {
    return a + Math.floor(this.next() * (b - a + 1));
  }
  pick(a) {
    return a[Math.floor(this.next() * a.length)];
  }
  chance(p) {
    return this.next() < p;
  }
  weighted(list, w = x => x[1]) {
    let t = 0;
    for (const x of list) t += w(x);
    let r = this.next() * t;
    for (const x of list) {
      r -= w(x);
      if (r <= 0) return x;
    }
    return list[list.length - 1];
  }
  shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = this.i(0, i);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
}
export const rnd = new RNG((Date.now() ^ (Math.random() * 1e9)) >>> 0);
export const d = (n, r = rnd) => r.i(1, n);
export const d20 = (r = rnd) => r.i(1, 20);
const cache = {};
function parseDice(s) {
  if (cache[s]) return cache[s];
  const m = /^(\d+)d(\d+)([+-]\d+)?$/.exec(s);
  return (cache[s] = m ? [+m[1], +m[2], +(m[3] || 0)] : [0, 0, +s || 0]);
}
export function roll(s, r = rnd) {
  if (!s) return 0;
  if (typeof s === 'number') return s;
  const [n, k, b] = parseDice(s);
  let t = b;
  for (let i = 0; i < n; i++) t += r.i(1, k);
  return t;
}
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => t * t * (3 - 2 * t);
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/**
 * The length of (a, b, c), rounded exactly as Math.hypot rounds it in Chrome, Edge and Node, and several times faster.
 * Sculpting and textures call it millions of times while a level loads. Plain Math.sqrt would differ in the last digit
 * and so change the models slightly.
 */
export function hypot3(a, b, c) {
  if (a < 0) a = -a;
  if (b < 0) b = -b;
  if (c < 0) c = -c;
  const m = a > b ? (a > c ? a : c) : b > c ? b : c;
  if (m === 0) return 0;
  a /= m;
  b /= m;
  c /= m;
  const x = a * a,
    y = b * b,
    xy = x + y,
    z = c * c - (xy - x - y);
  return Math.sqrt(xy + z) * m;
}
/** The same for two numbers. */
export function hypot2(a, b) {
  if (a < 0) a = -a;
  if (b < 0) b = -b;
  const m = a > b ? a : b;
  if (m === 0) return 0;
  a /= m;
  b /= m;
  return Math.sqrt(a * a + b * b) * m;
}
export function angDamp(a, b, k, dt) {
  let q = (b - a) % (Math.PI * 2);
  if (q > Math.PI) q -= Math.PI * 2;
  if (q < -Math.PI) q += Math.PI * 2;
  return a + q * (1 - Math.exp(-k * dt));
}
let _uid = 1;
export const uid = () => Date.now().toString(36) + (_uid++).toString(36);

/** Drawing pixels per CSS pixel. Low and Medium draw fewer than the screen has, up to 1.5 and 3.5 million a frame. High matches the screen exactly; Ultra draws 1.5 times finer and scales down, up to 12 million pixels a frame, and never below High. */
export const renderScale = (q, dpr, w, h) =>
  q === 'low'
    ? Math.min(dpr * 0.7, Math.sqrt(1.5e6 / (w * h)))
    : q === 'medium'
      ? Math.min(dpr * 0.85, Math.sqrt(3.5e6 / (w * h)))
      : q === 'high'
        ? dpr
        : Math.max(dpr, Math.min(dpr * 1.5, Math.sqrt(12e6 / (w * h))));
/** The letters of the story have only one shape for a straight quotation mark, and it looks like a closing one. */
export const curly = s => s.replace(/(^|[\s(])"/g, '$1“').replace(/"/g, '”');

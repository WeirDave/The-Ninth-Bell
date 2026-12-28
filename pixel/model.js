// Builds pictures out of round and flat parts that are lit from the upper left, in a few steps of colour each. Two dots of a picture made here
// are one dot of the screen's own measure, so a person of 24 dots is painted with 48.
import { blend, finer } from './shade.js';

const { abs, ceil, floor, hypot, max, min, sin, sqrt } = Math,
  INK = '#0a070e',
  LIGHT = '#fff0c8',
  DUSK = '#160c24';
/** How many dots of a picture lie on one dot of the screen's own measure. */
export const FINE = 2;
const LX = -0.55,
  LY = -0.62,
  LZ = 0.56,
  N = hypot(LX, LY, LZ),
  STEPS = [0.12, 0.42, 0.72, 0.93],
  ramps = {};
const hash = c => (c[0] === '#' ? c : '#' + c);
/** Six steps from the line round a part to the light on it, from a colour and its shade. With `m` between the two it is metal, which ends in white. */
export function ramp(a, b, m) {
  const k = a + b + m;
  if (ramps[k]) return ramps[k];
  a = hash(a);
  b = hash(b);
  return (ramps[k] = m
    ? [blend(b, INK, 0.72), blend(b, DUSK, 0.3), blend(b, hash(m), 0.45), blend(hash(m), a, 0.12), a, blend(a, '#ffffff', 0.72)]
    : [blend(b, INK, 0.72), blend(b, DUSK, 0.34), b, blend(b, a, 0.84), blend(a, LIGHT, 0.2), blend(a, LIGHT, 0.56)]);
}

export class Model {
  constructor(w = 72, h = 72) {
    this.w = w;
    this.h = h;
    this.c = new Array(w * h).fill('');
    /* The light of magical things: for a dot, the colour of the line beside it, and what has to be painted there still. */ this.halo = {};
  }
  /** Puts down a part. `at` gives the surface at a dot as [x, y, z] of what sticks out of it, or null outside. `b` makes it lighter or darker, and `line` draws round it. */
  part(x0, y0, x1, y1, at, R, { b = 0, line = true, top = 5 } = {}) {
    const { w, h, c } = this,
      S = [];
    x0 = max(0, floor(x0));
    y0 = max(0, floor(y0));
    x1 = min(w - 1, ceil(x1));
    y1 = min(h - 1, ceil(y1));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const n = at(x + 0.5, y + 0.5);
        if (!n) continue;
        const d = (n[0] * LX + n[1] * LY + n[2] * LZ) / N + b;
        let i = 1;
        for (const s of STEPS) if (d >= s) i++;
        S.push([y * w + x, min(top, i)]);
      }
    if (line) {
      const own = new Set(S.map(q => q[0]));
      for (const [o] of S)
        for (const d of [-1, 1, -w, w]) {
          const p = o + d;
          if (!own.has(p) && c[p] && abs((p % w) - (o % w)) < 2) c[p] = R[0];
        }
    }
    for (const [o, i] of S) c[o] = R[i];
    return this;
  }
  /** An egg. */
  ell(x, y, rx, ry, R, o = {}) {
    return this.part(
      x - rx,
      y - ry,
      x + rx,
      y + ry,
      (X, Y) => {
        if (o.clip && !o.clip(X, Y)) return null;
        const u = (X - x) / rx,
          v = (Y - y) / ry,
          q = u * u + v * v;
        return q > 1 ? null : [u, v, sqrt(1 - q)];
      },
      R,
      o,
    );
  }
  /** A limb between two points, as thick at each end as `r` and `s` say. */
  cap(x, y, X, Y, r, s, R, o = {}) {
    const dx = X - x,
      dy = Y - y,
      L = dx * dx + dy * dy || 1,
      m = max(r, s);
    return this.part(
      min(x, X) - m,
      min(y, Y) - m,
      max(x, X) + m,
      max(y, Y) + m,
      (a, c) => {
        if (o.clip && !o.clip(a, c)) return null;
        const t = max(0, min(1, ((a - x) * dx + (c - y) * dy) / L)),
          k = r + (s - r) * t,
          u = (a - x - dx * t) / k,
          v = (c - y - dy * t) / k,
          q = u * u + v * v;
        return q > 1 ? null : [u, v, sqrt(1 - q)];
      },
      R,
      o,
    );
  }
  /** A flat or bulging piece with corners. `round` is how much it bulges from side to side, `tilt` turns it up or down, and `folds` hangs it like cloth. */
  poly(P, R, o = {}) {
    const { round = 0.8, tilt = 0, folds = 0, lean = 0 } = o,
      ys = P.map(p => p[1]),
      xs = P.map(p => p[0]),
      rows = {};
    const row = y =>
      (rows[y] ||= (() => {
        const X = [];
        P.forEach(([a, b], i) => {
          const [c, d] = P[(i + 1) % P.length];
          if (b <= y !== d <= y) X.push(a + ((y - b) * (c - a)) / (d - b));
        });
        return X.sort((p, q) => p - q);
      })());
    return this.part(
      min(...xs),
      min(...ys),
      max(...xs),
      max(...ys),
      (x, y) => {
        const X = row(y);
        let inside = false;
        for (let i = 0; i + 1 < X.length; i += 2) if (x >= X[i] && x <= X[i + 1]) inside = true;
        if (!inside) return null;
        const t = (x - X[0]) / max(1, X.at(-1) - X[0]);
        let u = (t * 2 - 1) * round;
        if (folds) u = u * 0.5 + 0.75 * sin(t * folds * 6.283 + lean * y);
        u = max(-0.95, min(0.95, u));
        return [u, tilt, sqrt(max(0, 1 - u * u - tilt * tilt))];
      },
      R,
      o,
    );
  }
  /** Single dots from rows of letters. `key` says what a letter is: a colour. A letter that is not in it leaves what is there. */
  dots(x, y, rows, key) {
    x = Math.round(x);
    y = Math.round(y);
    rows.forEach((r, j) =>
      [...r].forEach((l, i) => {
        const c = key[l],
          X = x + i,
          Y = y + j;
        if (c && X >= 0 && Y >= 0 && X < this.w && Y < this.h) this.c[Y * this.w + X] = c;
      }),
    );
    return this;
  }
  box(x, y, w, h, c) {
    x = Math.round(x);
    y = Math.round(y);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) if (x + i >= 0 && x + i < this.w && y + j >= 0 && y + j < this.h) this.c[(y + j) * this.w + x + i] = c;
    return this;
  }
  cut(x, y, w = 1, h = 1) {
    return this.box(x, y, w, h, '');
  }
  /**
   * The finished picture. `width` and `height` are in the screen's own measure, and `hi` is the canvas with the finer dots, which `draw.js` knows how to show.
   * The middle of the body is always in the middle of the picture, so that somebody who turns round does not jump. `face` is where the head begins, for small portraits.
   */
  done({ flip = false, mode = '', face = null, neck = 0 } = {}) {
    const { w, h, c } = this,
      full = [...c];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const o = y * w + x;
        if (c[o]) continue;
        const p = y + 1 < h && c[o + w] ? o + w : x + 1 < w && c[o + 1] ? o + 1 : x && c[o - 1] ? o - 1 : y && c[o - w] ? o - w : -1;
        if (p < 0) continue;
        const [t, own] = this.halo[p] || [];
        full[o] = blend(INK, c[p], 0.14);
        if (t && own === c[p]) full[o] = blend(full[o], t, 0.5);
      }
    let top = h,
      bot = 0,
      side = 0;
    full.forEach((q, o) => {
      if (q) {
        const y = (o / w) | 0,
          x = o % w;
        top = min(top, y);
        bot = max(bot, y);
        side = max(side, abs(x + 0.5 - w / 2) + 0.5);
      }
    });
    side = ceil(side / FINE) * FINE;
    const H = ceil((bot + 1 - top) / FINE) * FINE;
    top = bot + 1 - H;
    const x0 = w / 2 - side,
      W = side * 2;
    const seen = [],
      names = new Map();
    for (let y = 0; y < H; y++) {
      let r = '';
      for (let x = 0; x < W; x++) {
        const o = (y + top) * w + x0 + (flip ? W - 1 - x : x);
        let k = y + top < 0 ? '' : full[o];
        if (k && mode === 'white') k = c[o] ? '#ffffff' : INK;
        else if (k && mode === 'dark') {
          const v = [1, 3, 5].reduce((s, i, j) => s + parseInt(k.slice(i, i + 2), 16) * [3, 6, 1][j], 0) / 2550;
          k = `rgb(${(30 + 62 * v) | 0},${(25 + 54 * v) | 0},${(50 + 88 * v) | 0})`;
        }
        // One letter for each colour, from a part of the alphabet that nothing else uses.
        if (k && !names.has(k)) names.set(k, String.fromCharCode(0x4e00 + names.size));
        r += k ? names.get(k) : '.';
      }
      seen.push(r);
    }
    const P = Object.fromEntries([...names].map(([k, l]) => [l, k])),
      paint = (R, n) => {
        const hi = document.createElement('canvas'),
          q = hi.getContext('2d');
        hi.width = R[0].length;
        hi.height = R.length;
        R.forEach((r, y) => {
          for (let x = 0, e; x < r.length; x = e) {
            for (e = x + 1; r[e] === r[x];) e++;
            if (r[x] !== '.') {
              q.fillStyle = P[r[x]];
              q.fillRect(x, y, e - x, 1);
            }
          }
        });
        const S = {
          width: W / FINE,
          height: H / FINE,
          hi,
          fine: FINE * n,
          neck: max(1, floor((neck - top) / FINE)),
          face: face
            ? [floor((flip ? W - (face[0] - x0) - 40 : face[0] - x0) / FINE), max(0, floor((face[1] - top) / FINE))]
            : [W / FINE / 2 - 10, 0],
          getContext: () => q,
        };
        S.large = large;
        return S;
      },
      sizes = {};
    /** The same picture for showing somebody `k` times as large, with finer steps along its edges. */
    function large(k) {
      return (sizes[k] ||=
        k === 3
          ? paint(finer(seen, 3), 3)
          : k === 2
            ? paint(finer(seen, 2), 2)
            : k === 4
              ? paint(finer(finer(seen, 2), 2), 4)
              : paint(seen, 1));
    }
    return large(1);
  }
}

// The room of a fight, painted once and again whenever the fires change. Everything here counts in the finer dots of the canvas, `FINE` to each dot of
// the screen's own measure, so places from ground.js are doubled before they are used.
import { W, H, hex, canvas } from './draw.js';
import { rng, GW, GH } from './rules.js';
import { OX, OY, rise, spot, survey } from './ground.js';
import { FINE, Model, ramp } from './model.js';
import { skull } from './monsters.js';
import { stepAt } from './cistern.js';
import { numbered, pieceAt, themeOf } from './themes.js';
import { STUFF, fitting, fromBehind } from './fittings.js';
import { GLOWS, NATIVE, NOTICE_AT, hanging } from './hangings.js';
import { noise } from './noise.js';

const { abs, atan2, ceil, cos, floor, hypot, max, min, round, sin, sqrt } = Math,
  WALL = 84,
  BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.47);
/** Each area has its own stone and its own light. */
const LOOK = {
  undercroft: {
    stone: ['6f6876', '665f6e', '766f7c', '625c6c'],
    wall: '6a6374',
    trim: '948a98',
    torch: [0.95, 0.58, 0.28],
    moss: '587848',
  },
  ossuary: { stone: ['7e786a', '746e62', '867f70', '6c665a'], wall: '8c8472', trim: 'b0a68c', torch: [0.62, 0.74, 0.5], moss: '7c8648' },
  foundry: { stone: ['605658', '585054', '685c5e', '524a50'], wall: '704c44', trim: '8a7670', torch: [1.1, 0.5, 0.18], moss: '7c4630' },
  /* the back room in lesson.js: warm brown stone and lamplight */ shop: {
    stone: ['86694c', '7c6046', '8e7052', '745a42'],
    wall: '9a8468',
    trim: '7a5638',
    torch: [1.05, 0.72, 0.4],
    moss: '7a6848',
  },
};
let jogs = null,
  lamps = [],
  known = null,
  F = null,
  L = null;
/** The light at a dot of the screen, worked out once for each. */
function lightOf(x, y) {
  const o = (y * W + x) * 3;
  if (known[o] >= 0) return o;
  let r = 0.4,
    g = 0.42,
    b = 0.6;
  for (const [lx, ly, R, p, q, s] of lamps) {
    const d = hypot(x - lx, (y - ly) * 1.7) / R / 1.6;
    if (d < 1) {
      const k = (1 - d) ** 1.6;
      r += p * k;
      g += q * k;
      b += s * k;
    }
  }
  const m = min(1, 1.5 / max(r, g, b));
  known[o] = r * m;
  known[o + 1] = g * m;
  known[o + 2] = b * m;
  return o;
}
/** Slow changes over stone that has been walked on. */
const worn = (x, y) => {
  const a = floor(x),
    b = floor(y),
    u = x - a,
    v = y - b,
    s = u * u * (3 - 2 * u),
    t = v * v * (3 - 2 * v);
  return (noise(a, b) * (1 - s) + noise(a + 1, b) * s) * (1 - t) + (noise(a, b + 1) * (1 - s) + noise(a + 1, b + 1) * s) * t;
};

class Buf {
  constructor(x, y, w, h) {
    Object.assign(this, { x, y, w, h, d: new ImageData(w, h) });
  }
  px(x, y, c) {
    x = floor(x) - this.x;
    y = floor(y) - this.y;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4,
      D = this.d.data;
    D[i] = c[0];
    D[i + 1] = c[1];
    D[i + 2] = c[2];
    D[i + 3] = 255;
  }
  /** A dot in the light of the room. `m` makes it darker, and then a little bluer, or lighter, and then a little warmer. */
  lit(x, y, c, m = 1) {
    x = floor(x);
    y = floor(y);
    if (x < this.x || y < this.y || x >= this.x + this.w || y >= this.y + this.h || x < 0 || y < 0 || x >= W * FINE || y >= H * FINE)
      return;
    const o = lightOf(x >> 1, y >> 1),
      k = BAYER[(y & 3) * 4 + (x & 3)] * 0.7 + 0.5,
      q = v => floor(v * 11 + k) / 11,
      cool = m < 1 ? (1 - m) * 0.16 : 0,
      warm = m > 1 ? min(0.12, (m - 1) * 0.16) : 0;
    this.px(x, y, [c[0] * q(known[o]) * (m + warm), c[1] * q(known[o + 1]) * (m + warm * 0.5), c[2] * q(known[o + 2]) * (m + cool)]);
  }
  mul(x, y, m) {
    x = floor(x) - this.x;
    y = floor(y) - this.y;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4,
      D = this.d.data;
    D[i] *= m;
    D[i + 1] *= m;
    D[i + 2] *= m + (1 - m) * 0.2;
  }
  /** Puts a small picture made with a Model into the light. */
  stamp(f, x, y) {
    f.c.forEach((c, o) => {
      if (c) this.lit(x + (o % f.w), y + floor(o / f.w), hex(c.slice(1)), 1);
    });
  }
  /** With `line`, a dark line goes round what was painted. */
  done(line = false) {
    const { w, h } = this,
      D = this.d.data;
    if (line) {
      const on = Uint8Array.from({ length: w * h }, (_, o) => (D[o * 4 + 3] ? 1 : 0));
      for (let o = 0; o < on.length; o++) {
        if (on[o]) continue;
        const x = o % w,
          n =
            o + w < on.length && on[o + w]
              ? o + w
              : x + 1 < w && on[o + 1]
                ? o + 1
                : x && on[o - 1]
                  ? o - 1
                  : o >= w && on[o - w]
                    ? o - w
                    : -1;
        if (n < 0) continue;
        for (let k = 0; k < 3; k++) D[o * 4 + k] = [10, 7, 14][k] + D[n * 4 + k] * 0.1;
        D[o * 4 + 3] = 255;
      }
    }
    const hi = canvas(w, h),
      q = hi.getContext('2d');
    q.putImageData(this.d, 0, 0);
    return { width: w / FINE, height: h / FINE, hi, fine: FINE, getContext: () => q };
  }
}

// ---------- walls
/** A dot of a wall: `u` runs away from the corner and `v` up from the floor. */
const wp = (s, u, v) => {
  const k = (jogs?.[s][min(jogs[s].length - 1, max(0, floor(u / 32)))]?.k || 0) * 16;
  return [s === 'r' ? OX * 2 + u - k * 2 : OX * 2 - 1 - u + k * 2, OY * 2 + (u >> 1) + k - v];
};
/** Whether a square of the fight is solid wall. */
const walled = (x, y) => F.props[[x, y]] === 'wall';
/**
 * The two walls at the back of a crooked room step into it. For each square along a wall: `k` is how many squares it stands inside, and `top` how high
 * it is painted. A piece that would hide squares behind it is cut low, like the walls at the front, which are left out.
 */
function stepsOf() {
  if (!Object.values(F.props).includes('wall')) return null;
  const of = (n, at) =>
    Array.from({ length: n }, (_, i) => {
      let k = 0;
      while (k < 9 && walled(...at(i, k))) k++;
      const open = (a, b) => a >= 0 && b >= 0 && !walled(...at(a, b)),
        hides = [1, 2, 3].some(j => open(i - j, k - j) || open(i - j, k - 1 - j));
      return { k, top: hides ? 10 : WALL };
    });
  return { l: of(GH, (y, x) => [x, y]), r: of(GW, (x, y) => [x, y]) };
}
const WAX = ramp('f2e6c0', 'b0986c'),
  BONE = ramp('dccfae', '8c7c62');
function masonry(B, s, n, R) {
  const base = hex(L.wall),
    trim = hex(L.trim),
    moss = hex(L.moss),
    tone = {},
    side = s === 'r' ? 0.95 : 0.76;
  for (let u = 0; u < n * 32; u++)
    for (let v = 0; v < (jogs?.[s][u >> 5].top ?? WALL); v++) {
      const low = v < 14,
        row = floor(v / 14),
        wide = low ? 44 : 32,
        o = u + (low ? 9 : (row % 2) * 16),
        a = o % wide,
        b = v % 14,
        k = row * 99 + floor(o / wide),
        T = (tone[k] ??= [0.8 + R() * 0.26, R(), R()]),
        at = wp(s, u, v);
      let m = T[0];
      if (v >= WALL - 7) {
        const t = v - WALL + 7;
        B.lit(
          ...at,
          trim,
          side * (t === 6 ? 1.45 : t > 3 ? 1.12 : t === 3 ? 0.5 : t === 0 ? 0.4 : 0.85) * (t > 3 && u % 48 === 0 ? 0.6 : 1),
        );
        continue;
      }
      if (b === 0 || a === 0) m = 0.4;
      else if (b === 13 || a === 1) m *= 1.24;
      else if (b === 1 || a === wide - 1) m *= 0.74;
      else {
        m *= 0.93 + worn(u / 6, v / 5) * 0.16;
        const q = noise(u + (s === 'r' ? 900 : 0), v);
        if (q < 0.05) m *= 0.84;
        else if (q > 0.96) m *= 1.12;
        // Some stones have lost a corner.
        if (T[1] < 0.22 && a + b < 7) m = a + b === 6 ? 0.6 : m * 0.8;
        if (T[2] < 0.1 && abs(a - 12 - sin(b * 0.9) * 2 - b * 0.5) < 0.7) m = 0.5;
      }
      m *= (low ? 1.06 : 1) * (v < 5 ? 0.72 + v * 0.05 : 1) * (u < 14 ? 0.74 + u * 0.0185 : 1);
      const grown = v < 22 && worn(u / 9 + (s === 'r' ? 50 : 0), v / 7) > 0.52 + v * 0.016 && noise(u, v * 3) > 0.25;
      B.lit(...at, grown ? moss : base, m * side * (grown ? 1.05 : 1));
    }
}
/** An opening with a round top, and dressed stones round it. */
function arch(B, s, u0, w, h, sill, deep) {
  const mid = u0 + w / 2,
    r = w / 2,
    spring = h - 13,
    c = hex(L.trim),
    side = s === 'r' ? 1 : 0.84,
    rim = 7;
  for (let u = u0 - rim; u < u0 + w + rim; u++)
    for (let v = max(0, sill - 4); v < h + rim + 1; v++) {
      const x = u + 0.5 - mid,
        top = (R, T) => (abs(x) > R ? -1 : spring + T * sqrt(1 - (x / R) ** 2)),
        inside = abs(x) < r && v < top(r, 13) && v >= sill,
        at = wp(s, u, v);
      if (inside) {
        // The near side of the opening catches some light, and the floor inside runs into the dark.
        const jamb = r - abs(x),
          near = x > 0;
        if (near && jamb < 6 && v < spring + 4) B.lit(...at, c, 0.42 - jamb * 0.03);
        else B.px(...at, deep && v < 12 ? [30 - v, 25 - v, 38 - v] : [13, 10, 20]);
        continue;
      }
      if (v < sill) {
        if (sill) B.lit(...at, c, side * (v === sill - 1 ? 1.4 : v === sill - 4 ? 0.5 : 1));
        continue;
      }
      if (v >= top(r + rim, 20)) continue;
      const arc = v > spring,
        t = arc ? atan2(v - spring, x) * (r + 4) : v,
        k = ((t % 11) + 11) % 11,
        edge = abs(x) < r + 1.5 && v < top(r + 1.5, 14.5);
      const key = arc && abs(x) < 5;
      B.lit(...at, c, side * (k < 1 && !key ? 0.48 : edge ? 0.7 : k < 2 && !key ? 1.25 : key ? 1.28 : 0.98 + noise(u, v) * 0.08));
    }
}
function banner(B, s, u) {
  const red = hex('a02c38'),
    gold = hex('dca848'),
    side = s === 'r' ? 1 : 0.84;
  for (let i = -15; i < 16; i++)
    for (let v = 72; v < 75; v++)
      B.lit(...wp(s, u + i, v), hex(abs(i) > 13 ? 'dca848' : '7a5034'), side * (v === 74 ? 1.3 : v === 72 ? 0.6 : 1));
  for (let i = -12; i < 12; i++)
    for (let v = 24; v < 72; v++) {
      const q = abs(i + 0.5),
        end = 24 + q * 0.55 + (floor((i + 12) / 3) % 2) * 1.4;
      if (v < end) continue;
      const fold = 0.84 + 0.24 * sin(i * 0.62 + v * 0.025) - (v > 68 ? 0.15 : 0);
      // A bell, from its loop down to the clapper.
      const y = v - 38,
        W0 = y < 0 ? (y > -3 ? 1.6 : 0) : y < 3 ? 8 : y < 6 ? 6.6 : y < 14 ? 5.2 : y < 17 ? 4.2 : y < 19 ? 2.6 : y < 22 ? 1.2 : 0,
        bell = q < W0,
        hem = q > 10 || v < end + 2;
      B.lit(
        ...wp(s, u + i, v),
        bell || hem ? gold : red,
        side * fold * (bell ? (i < -1 ? 1.25 : i > 2 ? 0.8 : 1.02) : hem ? 1.05 : 1) * (bell && (y === 3 || y === 0) ? 0.7 : 1),
      );
    }
  for (let v = 28; v < 72; v++) for (let i = 12; i < 14; i++) B.mul(...wp(s, u + i, v), 0.62);
}
function candles(B, s, u, v) {
  for (const [i, n] of [
    [-6, 5],
    [-1, 8],
    [5, 4],
  ]) {
    const f = new Model(8, 16);
    f.cap(4, 15 - n, 4, 14, 1.6, 1.8, WAX);
    f.box(3, 15 - n - 5, 2, 3, '#ffb040');
    f.box(3, 15 - n - 3, 2, 1, '#fff4b0');
    const [x, y] = wp(s, u + i, v);
    f.c.forEach((c, o) => {
      if (c)
        B.px(
          x - 4 + (o % 8),
          y - 14 + floor(o / 8),
          hex(c.slice(1)).map((q, k) => q * (o / 8 < 12 - n ? 1 : [0.95, 0.9, 0.8][k])),
        );
    });
  }
}
const head = () => {
  const f = new Model(22, 24);
  skull(f, 10.6, 9.4, BONE, { glow: '#241a26', crack: 1 });
  return f;
};
function chains(B, s, u) {
  const iron = hex('787488');
  for (const d of [-8, 8]) {
    const n = d < 0 ? 28 : 36;
    for (let k = 0; k < n; k++) {
      const ring = k % 6,
        w = ring < 4 ? 2 : 1;
      for (let i = -w; i <= w; i++)
        if (w === 1 ? i === 0 : abs(i) === 2 || ring === 0 || ring === 3) B.lit(...wp(s, u + d + i, 66 - k), iron, i < 0 ? 1.3 : 0.85);
      B.mul(...wp(s, u + d + 3, 65 - k), 0.7);
    }
    for (let a = 0; a < 6.28; a += 0.1)
      for (const r of [4, 5]) B.lit(...wp(s, u + d + cos(a) * r, 61 - n + sin(a) * r), iron, a > 1 && a < 4 ? 1.35 : 0.8);
    for (let i = -3; i <= 3; i++) for (let j = 0; j < 4; j++) B.lit(...wp(s, u + d + i, 66 + j), iron, j === 3 || i === -3 ? 1.3 : 0.8);
  }
}
function wheel(B, s, u, v0 = 46) {
  const c = hex('8a7468');
  for (let i = -20; i <= 20; i++)
    for (let j = -20; j <= 20; j++) {
      const d = hypot(i, j),
        a = atan2(j, i),
        rim = cos(a * 10) > -0.1 ? 19 : 15.6;
      if (d > rim) {
        if (d < rim + 2 && i > 0) B.mul(...wp(s, u + i, v0 + j), 0.6);
        continue;
      }
      if (d > 12 || d < 5 || abs(sin(a * 2)) < 0.2)
        B.lit(
          ...wp(s, u + i, v0 + j),
          c,
          d < 2 ? 0.4 : d > rim - 1.3 ? (j - i > 0 ? 1.4 : 0.55) : d > 12 && d < 13 ? 0.55 : j - i > 0 ? 1.08 : 0.8,
        );
      else B.lit(...wp(s, u + i, v0 + j), c, 0.24);
    }
}
function torch(B, s, u) {
  const [x, y] = wp(s, u, 36),
    f = new Model(16, 24);
  f.poly(
    [
      [5, 9],
      [11, 9],
      [9.4, 21],
      [6.6, 21],
    ],
    ramp('8a5a34', '4a2e20'),
  );
  f.poly(
    [
      [3.4, 5],
      [12.6, 5],
      [11, 10],
      [5, 10],
    ],
    ramp('a8a4b4', '4c4858'),
  );
  f.box(4, 13, 8, 2, '#5c586a');
  f.box(4, 13, 8, 1, '#a09cb0');
  B.stamp(f, x - 7, y - 6);
}

// ---------- the floor
const DIAMOND = [];
for (let j = 0; j < 32; j++) {
  const w = j < 16 ? (j + 1) * 2 : (32 - j) * 2;
  for (let i = -w; i < w; i++)
    DIAMOND.push([i, j, ((i + 0.5) / 32 + (j - 15.5) / 16) / 2 + 0.5, ((j - 15.5) / 16 - (i + 0.5) / 32) / 2 + 0.5]);
}
/**
 * What makes a floor look as if it had heights. A platform is only six dots of the screen high (see ground.js), so most of it has to come from light:
 * a pale border along its edges, stairs with treads, and a shadow on the floor at its foot.
 */
function relief(x, y, h) {
  const at = (X, Y) => F.h[Y]?.[X],
    near = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ],
    up = h === 8 && near.find(([i, j]) => at(x + i, y + j) > 8);
  return (u, v) => {
    let m = 0;
    if (up) {
      const t = (up[0] ? (up[0] > 0 ? u : 1 - u) : up[1] > 0 ? v : 1 - v) * 3,
        k = t - floor(t);
      m = k < 0.16 ? 0.4 : k < 0.28 ? 1.6 : k < 0.42 ? 1.25 : 0.8 + floor(t) * 0.14;
    }
    for (const [p, q] of near) {
      const n = at(x + p, y + q),
        d = p ? (p > 0 ? 1 - u : u) : q > 0 ? 1 - v : v;
      if (n === undefined) continue;
      if (n > h && !up) m = min(m || 1, d < 0.1 ? 0.4 : d < 0.22 ? 0.56 : d < 0.34 ? 0.76 : d < 0.42 ? 0.9 : 1);
      else if (n < h && h > 8 && d > 0.1 && d < 0.15) m = 0.58;
      else if (n < h && h > 8 && d <= 0.1) m = d < 0.035 ? 1.6 : 1.3;
    }
    return m;
  };
}
function tile(B, x, y, h, s) {
  const [a, m] = spot(x, y, h).map(v => v * 2),
    b = m - 16,
    r = rng(x * 3100 + y * 77 + F.seed),
    moss = hex(L.moss);
  const gloss = !!themeOf(F.look)?.gloss;
  let base = hex(L.stone[floor(r() * 4)]);
  if (gloss) base = [27, 25, 35];
  if (h) base = base.map(v => v + (gloss ? h : h > 8 ? 46 : 26));
  // The basin of the cistern has just run dry.
  const wet = F.wet ? stepAt(x, y) : 0;
  if (wet) base = base.map((v, k) => v * ([0.6, 0.78, 0.8][k] - (wet > 1 ? 0.1 : 0)));
  // The far side of a ledge faces away, so a bright rim is all that shows the drop there.
  const rim = (X, Y) => {
      const n = F.h[Y]?.[X] ?? h;
      return n < h ? (h - n > 8 ? 2.1 : 1.65) : 1.24;
    },
    far = [rim(x - 1, y), rim(x, y - 1)],
    cut = floor(r() * 5),
    shape = relief(x, y, h),
    green = r() < (wet ? 0.7 : 0.24) ? 0.6 : 0.9,
    sx = r() * 90,
    tones = [1, 1, 1, 1].map(() => 0.93 + r() * 0.14);
  for (const [i, j, u, v] of DIAMOND) {
    // A square is one slab, two, or four.
    const U = cut === 1 || cut === 3 ? (u * 2) % 1 : u,
      V = cut === 2 || cut === 3 ? (v * 2) % 1 : v,
      gu = cut === 1 || cut === 3 ? 0.06 : 0.032,
      gv = cut === 2 || cut === 3 ? 0.06 : 0.032,
      own = h ? 1 : tones[(U !== u && u >= 0.5 ? 1 : 0) + (V !== v && v >= 0.5 ? 2 : 0)];
    let q;
    if (gloss) {
      // Each square is one slab like dark glass, with a thin pale joint and a light that lies across it.
      const s = (u + v * 0.6 + x * 0.37 + y * 0.21) % 1;
      q =
        u < 0.034 || v < 0.034
          ? h
            ? max(...far) * 1.6
            : 2.2
          : u > 0.966 || v > 0.966
            ? 0.5
            : s > 0.4 && s < 0.5
              ? 1.7
              : s > 0.53 && s < 0.57
                ? 1.4
                : 1;
    } else if (U > 1 - gu || V > 1 - gv) q = 0.5;
    else if (u < 0.034) q = far[0];
    else if (v < 0.034) q = far[1];
    else if (U < gu || V < gv) q = 1.22;
    else if (U > 1 - gu * 2 || V > 1 - gv * 2) q = 0.82;
    else {
      q = own * (0.92 + worn(u * 5 + x * 5, v * 5 + y * 5) * 0.17);
      const n = noise(a + i, b + j);
      if (n < 0.035) q *= 0.8;
      else if (n > 0.97) q *= 1.14;
    }
    const g = shape(u, v);
    if (g && g !== 1) q = g * (0.96 + noise(a + i, j) * 0.07);
    const mossy = !gloss && q > 0.4 && worn(u * 6 + sx, v * 6 + y) > green && noise(i + a, j + b) > 0.3;
    B.lit(a + i, b + j, mossy ? moss : base, mossy ? min(1, q) * 1.05 : q);
    if (wet && worn(u * 2.4 + x * 2.4 + 40, v * 2.4 + y * 2.4) > 0.62) {
      const p = sin(i * 0.3 + x) + cos(j * 0.5 + y * 2);
      B.lit(a + i, b + j, hex(p > 1.5 ? '7ab0b8' : p > 1.2 ? '46707e' : '22384a'), 1.05);
    }
    if (s?.k === 'grease') {
      const p = sin(i * 0.25 + x * 2) + cos(j * 0.45 + y) + worn(i / 5, j / 5) * 0.5;
      if (p > -0.7) B.lit(a + i, b + j, p > 1.35 ? hex('e6ec8c') : p > 1.15 ? hex('b4bc58') : hex(p < -0.5 ? '4a5226' : '6f7a34'), 1.1);
    }
    if (s?.k === 'fire' && worn(i / 4 + 9, j / 3) > 0.3) B.lit(a + i, b + j, hex(noise(i, j) > 0.94 ? 'f0641e' : '342024'));
  }
  if (r() < 0.3 && !gloss) {
    let X = a - 14 + floor(r() * 20),
      Y = b + 9 + floor(r() * 10);
    for (let k = 0; k < 13; k++) {
      B.lit(X, Y, base, 0.45);
      B.lit(X, Y + 1, base, 1.2);
      X += r() < 0.3 ? -1 : 1;
      Y += r() < 0.45 ? 1 : r() < 0.2 ? -1 : 0;
    }
  }
  if (r() < 0.22 && !gloss)
    for (let k = 0; k < 4; k++) {
      const X = a - 16 + r() * 30,
        Y = b + 11 + r() * 10;
      for (const [i, j, q] of [
        [0, 0, 1.4],
        [1, 0, 1.2],
        [0, 1, 0.9],
        [1, 1, 0.7],
        [2, 1, 0.4],
        [1, 2, 0.4],
      ])
        B.lit(X + i, Y + j, base, q);
    }
  // The two sides that can be seen where the floor drops, down into the dark at the edge of the room.
  for (const [f, nx, ny] of [
    ['l', x, y + 1],
    ['r', x + 1, y],
  ]) {
    const z = rise(h) * 2,
      n = nx < GW && ny < GH && !walled(nx, ny) ? rise(F.h[ny][nx]) * 2 : -18;
    for (let d = 0; d < z - n; d++)
      for (let i = 0; i < 32; i++) {
        const along = i + (x * 5 + y * 3) * 2,
          row = floor(d / 8);
        let q = f === 'l' ? 0.34 : 0.5;
        if (d < 2) q = (f === 'l' ? 1.15 : 1.4) * (d ? 0.8 : 1.1);
        else if (d === 2 || d % 8 === 0) q *= 0.5;
        else if ((along + row * 8) % 16 === 0) q *= 0.5;
        else if (d % 8 === 1 || (along + row * 8) % 16 === 1) q *= 1.25;
        if (n < 0 && d > z) q *= max(0.12, 1 - (d - z) / 18);
        B.lit(f === 'l' ? a - 32 + i : a + i, b + 17 + (f === 'l' ? i >> 1 : (31 - i) >> 1) + d, base, q);
      }
  }
}

// ---------- what stands on it
/** A box from (x0, y0) to (x1, y1) on the squares of the floor, `h` dots high. `face` can change the light on its two sides: it is given the side, how far along it a dot lies and how far down. */
function block(B, x0, y0, x1, y1, h, c, z, face = null) {
  const s = (x, y) => [(OX + (x - y) * 16) * 2, (OY + (x + y) * 8) * 2 - z - h],
    A = s(x0, y0),
    R = s(x1, y0),
    C = s(x1, y1),
    Q = s(x0, y1);
  c = hex(c);
  for (let X = ceil(Q[0]); X <= R[0]; X++) {
    const lo = floor(X < C[0] ? Q[1] + (X - Q[0]) / 2 : C[1] - (X - C[0]) / 2),
      hi = ceil(X < A[0] ? Q[1] - (X - Q[0]) / 2 : A[1] + (X - A[0]) / 2),
      left = X < C[0],
      along = left ? (X - Q[0]) / (C[0] - Q[0]) : (X - C[0]) / (R[0] - C[0]);
    for (let Y = hi; Y <= lo; Y++) B.lit(X, Y, c, Y >= lo - 1 ? 1.5 : Y <= hi + 1 ? 1.3 : 1.12 + noise(X, Y) * 0.07);
    for (let k = 1; k <= h; k++)
      B.lit(
        X,
        lo + k,
        c,
        (left ? 0.62 : 0.84) *
          (k <= 1 ? 1.25 : k >= h - 1 ? 0.62 : 1) *
          (face ? face(left, along, k / h, X, k) : 0.95 + noise(X, k) * 0.1) *
          (X === round(C[0]) ? 1.25 : 1),
      );
  }
}
/** A round part of a pillar between two heights over the floor. */
function drum(B, a, b, r, v0, v1, c, f = () => 1) {
  c = hex(c);
  for (let i = -r; i <= r; i++) {
    const e = i / (r + 0.6),
      n = sqrt(1 - e * e),
      l = 0.4 + 0.85 * max(0, -e * 0.62 + n * 0.72);
    for (let v = v0; v < v1; v++) B.lit(a + i, b + round(r * 0.36 * n) - v, c, l * f(i, v, e));
  }
}
/** How many dots of the canvas a thing is high that is as high as a square is wide. */
const TALL = 45;
/** The colour of what a part is made of, at a point of it: a square is 64 wide and high. */
const stuffOf = (tex, stone) => {
  const [c, f, shines] = STUFF[tex],
    col = hex(c || stone);
  return {
    shines,
    at: (B, X, Y, u, v, m) =>
      shines
        ? B.px(
            X,
            Y,
            col.map(q => min(255, q * f(u, v) * min(1.1, 0.5 + m * 0.5))),
          )
        : B.lit(X, Y, col, m * f(u, v)),
  };
};
/** A thing from fittings.js on the square x, y. `z` is how high the floor is there, in dots. */
function fit(B, parts, x, y, z, stone) {
  for (const p of fromBehind(parts)) {
    const S = stuffOf(p.tex, stone),
      z0 = z + round(p.z0 * TALL),
      h = max(1, round(p.z1 * TALL) - round(p.z0 * TALL)),
      // Drums that narrow step by step are one round shape, without an edge at every step.
      on = q => q.k === 'drum' && q !== p && q.x === p.x && q.y === p.y && abs(q.r - p.r) < 0.035,
      smooth = parts.some(q => on(q) && abs(q.z0 - p.z1) < 1e-6),
      stands = parts.some(q => on(q) && abs(q.z1 - p.z0) < 1e-6);
    if (p.k === 'drum') {
      const a = (OX + (x + p.x - y - p.y) * 16) * 2,
        b = (OY + (x + p.x + y + p.y) * 8) * 2 - round(z0),
        r = max(1, p.r * 45),
        R = round(r);
      for (let i = -R; i <= R; i++) {
        const e = i / (R + 0.6),
          n = sqrt(1 - e * e),
          l = 0.42 + 0.85 * max(0, -e * 0.62 + n * 0.72),
          u = (Math.asin(e) / 6.283 + 1) * 64 * max(1, round(p.r * 6.3)),
          low = round(R * 0.45 * n);
        for (let v = 0; v < h; v++)
          S.at(
            B,
            a + i,
            b + low - v,
            u,
            ((v + 0.5) / TALL) * 64,
            l * (v === h - 1 && h > 3 && !smooth ? 1.15 : v === 0 && h > 3 && !stands ? 0.75 : 1),
          );
        for (let j = -low; j <= low; j++)
          S.at(B, a + i, b - h + j, i * 1.4 + 64, j * 2.8 + 64, smooth ? l : j === low || i === -R ? 1.35 : 1.1);
      }
      continue;
    }
    const s = (X, Y) => [(OX + (x + X - y - Y) * 16) * 2, (OY + (x + X + y + Y) * 8) * 2 - round(z0) - h],
      A = s(p.x0, p.y0),
      E = s(p.x1, p.y0),
      C = s(p.x1, p.y1),
      Q = s(p.x0, p.y1);
    for (let X = ceil(Q[0]); X <= E[0]; X++) {
      const lo = floor(X < C[0] ? Q[1] + (X - Q[0]) / 2 : C[1] - (X - C[0]) / 2),
        hi = ceil(X < A[0] ? Q[1] - (X - Q[0]) / 2 : A[1] + (X - A[0]) / 2),
        left = X < C[0],
        u = left ? (X - Q[0]) * 2 : (E[0] - X) * 2;
      for (let Y = hi; Y <= lo; Y++) {
        const i = (X - A[0]) / 32,
          j = (Y - A[1]) / 16;
        S.at(B, X, Y, ((i + j) / 2) * 64, ((j - i) / 2) * 64, Y >= lo - 1 && lo - hi > 5 ? 1.45 : 1.15);
      }
      for (let k = 1; k <= h; k++)
        S.at(
          B,
          X,
          lo + k,
          u,
          ((h - k + 0.5) / TALL) * 64,
          (left ? 0.62 : 0.84) * (k === 1 && h > 3 ? 1.25 : k >= h - 1 && h > 5 ? 0.7 : 1) * (X === round(C[0]) ? 1.2 : 1),
        );
    }
  }
}
/** A picture from hangings.js on a wall, with its middle at `u`. A `large` one grows around the middle of the notice. */
function hang(B, name, s, u, large = 1) {
  const f = hanging(name),
    side = s === 'r' ? 1 : 0.84,
    edge = Math.round((GLOWS.includes(name) ? 27 : 26) * large);
  for (let i = -edge; i < edge; i++)
    for (let v = 0; v < WALL - 7; v++) {
      const q = f((i + 0.5) / 0.84 / large, NOTICE_AT + ((v + 0.5) / 0.84 - NOTICE_AT) / large);
      if (!q) continue;
      const [c, m, deep = 0, shines] = q,
        at = wp(s, u + i, v);
      if (shines)
        B.px(
          ...at,
          hex(c).map(p => p * min(1, m)),
        );
      else B.lit(...at, hex(c), m * side * (deep > 0.16 ? 0.75 : 1));
    }
}
function prop(k, x, y, piece) {
  const h = rise(F.h[y][x]) * 2,
    [a, b] = spot(x, y, F.h[y][x]).map(v => v * 2),
    B = new Buf(a - 72, b - 124, 144, 180),
    end = sort => ({ c: B.done(true), px: B.x / FINE, py: B.y / FINE, sort }),
    hot = F.where === 'foundry';
  if (piece) {
    fit(B, piece, x, y, h, hot ? '80706e' : F.where === 'ossuary' ? 'a09680' : '8a8290');
    return end(k === 'pillar' ? x + y : x + y + 0.6);
  }
  if (k === 'pillar') {
    const c = hot ? '80706e' : F.where === 'ossuary' ? 'a09680' : '8a8290';
    block(B, x + 0.12, y + 0.12, x + 0.88, y + 0.88, 9, c, h);
    drum(B, a, b, 17, 9, 13, c, (i, v) => (v === 12 ? 1.3 : v === 9 ? 0.7 : 1));
    drum(B, a, b, 14, 13, 16, c, (i, v) => (v === 13 ? 0.6 : 1.05));
    drum(B, a, b, 13, 16, 80, c, (i, v) => {
      const joint = (v - 16) % 22,
        flute = abs(((i + 13) % 5) - 2);
      return (
        (hot && v > 42 && v < 50
          ? v === 43 || v === 49
            ? 0.4
            : i % 6 === 0
              ? 1.5
              : 0.62
          : joint === 0
            ? 0.5
            : joint === 1
              ? 1.2
              : flute === 2
                ? 0.68
                : flute === 1
                  ? 1.12
                  : 0.98) *
        (v > 74 ? 0.72 : 1) *
        (0.95 + noise(i + a, v) * 0.1)
      );
    });
    drum(B, a, b, 15, 80, 83, c, (i, v) => (v === 82 ? 1.3 : 1));
    drum(B, a, b, 17, 83, 86, c, (i, v) => (v === 83 ? 0.6 : 1.1));
    block(B, x + 0.08, y + 0.08, x + 0.92, y + 0.92, 10, c, h + 84, (l, t, d) => (d > 0.45 && d < 0.6 ? 0.6 : d >= 0.6 ? 0.86 : 1.05));
    if (!hot) {
      const g = hex(L.moss);
      for (let v = 10; v < 44; v++) {
        const X = a - 9 + sin(v * 0.28) * 3.4;
        B.lit(X, b + 4 - v, g, 1.1);
        B.lit(X + 1, b + 4 - v, g, 0.7);
        if (v % 5 === 0)
          for (const [i, j, m] of [
            [2, 0, 1.3],
            [3, 0, 1],
            [3, 1, 0.8],
            [-1, 1, 1.3],
            [-2, 1, 1.1],
          ])
            B.lit(X + i, b + 4 - v + j, g, m);
      }
    }
    return end(x + y);
  }
  if (k === 'tombx' || k === 'tomby') {
    const w = k === 'tombx' ? 2 : 1,
      d = 3 - w,
      c = F.where === 'ossuary' ? 'a89c84' : '938a88';
    block(B, x + 0.08, y + 0.08, x + w - 0.08, y + d - 0.08, 4, c, h);
    // Panels with a round top are cut into both sides.
    block(B, x + 0.14, y + 0.14, x + w - 0.14, y + d - 0.14, 14, c, h + 4, (left, t, q) => {
      const n = (left ? w : d) * 2,
        p = (t * n) % 1,
        e = min(p, 1 - p),
        arch = 0.28 + (abs(p - 0.5) / 0.34) ** 2 * 0.22;
      return e > 0.15 && q > arch && q < 0.88 ? (e < 0.21 || q < arch + 0.12 ? 0.5 : 0.74) : q > 0.88 ? 0.8 : 1.04;
    });
    block(B, x + 0.03, y + 0.03, x + w - 0.03, y + d - 0.03, 6, c, h + 18, (l, t, q) => (q > 0.5 ? 0.7 : 1.1));
    const p = a + (w - 1 - (d - 1)) * 16,
      q = b + 8 - 24,
      n = w > 1 ? 1 : -1,
      dark = hex('5c5252'),
      pale = hex('d0c6b8');
    // The border and the cross lie on the lid, so they follow its two directions.
    const on = (s, t, col, m = 1) => B.lit(p + s * n * 16 - t * n * 16, q + s * 8 + t * 8, col, m),
      line = (s0, t0, s1, t1) => {
        for (let z = 0; z <= 1; z += 0.012) {
          const S = s0 + (s1 - s0) * z,
            T = t0 + (t1 - t0) * z;
          on(S, T, dark);
          B.lit(p + (S - T) * n * 16, q + (S + T) * 8 + 1, pale, 1.1);
        }
      };
    line(-1.7, -0.7, 1.7, -0.7);
    line(-1.7, 0.7, 1.7, 0.7);
    line(-1.7, -0.7, -1.7, 0.7);
    line(1.7, -0.7, 1.7, 0.7);
    for (const z of [-0.07, 0.07]) {
      line(-1.2, z, 1.1, z);
      line(-0.45 + z, -0.45, -0.45 + z, 0.45);
    }
    return end(x + y + 0.6);
  }
  if (k === 'tomb2') return null;
  if (k === 'barrel') {
    for (let v = 0; v < 29; v++) {
      const w = round(10 + 2.6 * sin((v / 28) * Math.PI));
      for (let i = -w; i <= w; i++) {
        const e = i / (w + 0.5),
          n = sqrt(1 - e * e),
          hoop = (v > 3 && v < 8) || (v > 20 && v < 25),
          l = 0.42 + 0.85 * max(0, -e * 0.6 + n * 0.74),
          Y = b + 5 - v + round(3.8 * n);
        B.lit(
          a + i,
          Y,
          hex(hoop ? 'c83c2c' : '9a6238'),
          l *
            (hoop
              ? v === 4 || v === 21
                ? 0.6
                : v === 7 || v === 24
                  ? 1.35
                  : 1
              : (i + 40) % 5 === 0
                ? 0.58
                : (i + 40) % 5 === 1
                  ? 1.16
                  : 0.95 + noise(i + 7, v >> 2) * 0.1),
        );
        if (hoop && v % 17 === 5 && (i + 40) % 8 === 3) B.lit(a + i, Y, hex('ffd0a0'), l * 1.3);
      }
    }
    for (let i = -11; i < 12; i++)
      for (let j = -5; j < 6; j++) {
        const d = (i / 10.6) ** 2 + (j / 4.4) ** 2,
          o = (i / 8) ** 2 + (j / 2.9) ** 2;
        if (d <= 1)
          B.lit(
            a + i,
            b - 24 + j,
            hex(o < 1 ? '2c2420' : 'b47c48'),
            o < 1 ? (abs(i + 3) < 3 && j === -1 ? 3.4 : 1.1) : j < -2 ? 0.85 : 1.2,
          );
      }
    return end(x + y);
  }
  return { bell: 1, sort: x + y };
}
/** The dark on the floor where something stands. */
function shade(B, k, x, y) {
  const w = k === 'tombx' ? 2 : 1,
    d = k === 'tomby' ? 2 : 1,
    [a, b] = spot(x + (w - 1) / 2, y + (d - 1) / 2, F.h[y][x]).map(v => v * 2),
    rx = k === 'barrel' ? 19 : (40 * (w + d)) / 3 + 3,
    ry = rx / 2;
  for (let i = -rx - 6; i <= rx + 6; i++)
    for (let j = -ry; j <= ry; j++) {
      const e = hypot((i - 4) / rx, (j - 1) / ry);
      if (e < 1) B.mul(a + i, b + j, e > 0.8 ? 0.82 : 0.62);
    }
}

/** The best place for the notice, as { s, u, half }: the side, its middle and half of its width, or undefined if the doors leave no space. */
export function noticeOn(ways, even) {
  for (const half of [62, 52, 42])
    for (const s of ['r', 'l']) {
      const long = (s === 'l' ? GH : GW) * 32,
        L = [];
      for (let u = half + 12; u <= long - half - 12; u += 4)
        if (!ways.some(q => q[0] === s && abs(u - q[1] - 16) < half + 28) && even(s, u)) L.push(u);
      const u = L.sort((a, b) => abs(a - long / 2) - abs(b - long / 2))[0];
      if (u) return { s, u, half };
    }
}
/** The whole room of the fight `fight`, with what stands in it and what lies on its floor. */
export function paintRoom(fight, props, surf) {
  F = fight;
  L = LOOK[F.where] || LOOK.undercroft;
  known = new Float32Array(W * H * 3).fill(-1);
  const theme = themeOf(F.look),
    count = numbered(props);
  jogs = stepsOf();
  const seed = F.seed,
    B = new Buf(0, 0, W * FINE, H * FINE),
    R = rng(seed + 7);
  const ways = (F.ways || [F.door]).map(([x, y]) => (x <= 0 ? ['l', y * 32 - 2] : y <= 0 ? ['r', x * 32 - 2] : null)).filter(Boolean),
    busy = (s, u) => ways.some(q => q[0] === s && abs(u - q[1] - 16) < 44),
    // Nothing hangs across a step of the wall.
    even = (s, u) => {
      if (!jogs) return true;
      const L = [-27, 0, 27].map(d => jogs[s][floor((u + d) / 32)]);
      return L.every(q => q && q.k === L[0].k && q.top === WALL);
    },
    spots = [];
  for (const s of ['l', 'r'])
    for (let u = 36; u < (s === 'l' ? GH : GW) * 32 - 16; u += 54) if (!busy(s, u) && even(s, u)) spots.push([s, u, R()]);
  // The notice is as large as the free part of a wall allows, and takes the place of whatever would hang there.
  const sign = theme?.wall[0] === 'notice' && noticeOn(ways, even);
  if (sign) spots.splice(0, spots.length, ...spots.filter(([s, u]) => s !== sign.s || abs(u - sign.u) > sign.half + 26));
  const pictures = sign ? theme.wall.slice(1) : theme?.wall;
  const torches = spots.filter((p, i) => i % 2 === 0),
    decor = spots.filter((p, i) => i % 2);
  lamps = [[W / 2, 215, 95, 0.4, 0.32, 0.34]];
  for (const [s, u] of torches) {
    const [x, y] = wp(s, u, 40);
    lamps.push([x / 2 + (s === 'r' ? -6 : 6), y / 2 + 26, 78, ...L.torch]);
  }
  if (sign) {
    const [x, y] = wp(sign.s, sign.u, 40);
    lamps.push([x / 2, y / 2 + 16, 80, 0.5, 0.42, 0.32]);
  }
  if (theme)
    decor.forEach(([s, u], i) => {
      if (!GLOWS.includes(pictures[i % pictures.length])) return;
      const [x, y] = wp(s, u, 22);
      lamps.push([x / 2 + (s === 'r' ? -8 : 8), y / 2 + 20, 60, 0.8, 0.34, 0.1]);
    });
  for (const k in surf)
    if (surf[k].k === 'fire') {
      const [x, y] = spot(...k.split(',').map(Number));
      lamps.push([x, y, 34, 0.55, 0.26, 0.08]);
    }
  {
    const [x, y] = spot(F.bell.x, F.bell.y, 16);
    if (props[[F.bell.x, F.bell.y]] !== 'candle' && props[[F.bell.x, F.bell.y]] !== 'lit') lamps.push([x, y, 34, 0.4, 0.15, 0.7]);
  }
  for (const k in props)
    if (props[k] === 'lit') {
      const [x, y] = spot(...k.split(',').map(Number), 16);
      lamps.push([x, y, 58, 0.7, 0.46, 0.16]);
    }
  masonry(B, 'l', GH, R);
  masonry(B, 'r', GW, R);
  for (const [s, u] of ways) arch(B, s, u, 36, 70, 0, true);
  decor.forEach(([s, u, r], i) => {
    const name = pictures?.[i % pictures.length];
    if (name && !NATIVE.includes(name)) hang(B, name, s, u);
    else if (name) (name === 'wheel' ? wheel : chains)(B, s, u);
    else if (r < 0.4) {
      arch(B, s, u - 11, 24, 54, 24, false);
      const [x, y] = wp(s, u + 1, 24);
      if (r < 0.27) B.stamp(head(), x - 11, y - 21);
      else candles(B, s, u + 1, 24);
    } else if (r < 0.75) banner(B, s, u);
    else if (F.where === 'foundry') wheel(B, s, u);
    else chains(B, s, u);
  });
  if (sign) hang(B, 'notice', sign.s, sign.u, sign.half / 25.2);
  for (const [s, u] of torches) torch(B, s, u);
  for (let s = 0; s < GW + GH; s++)
    for (let x = 0; x < GW; x++) {
      const y = s - x;
      if (y >= 0 && y < GH && !walled(x, y)) tile(B, x, y, F.h[y][x], surf[[x, y]]);
    }
  // The small things along the walls are part of the floor, so that everybody stands in front of them.
  for (const [x, y, w, k] of F.small || []) {
    const [a, b] = spot(x, y).map(v => v * 2),
      X = a + (w ? -8 : 8);
    for (let i = -16; i <= 16; i++) for (let j = -7; j <= 7; j++) if (hypot(i / 16, j / 7) < 1) B.mul(X + i, b - 4 + j, 0.68);
    fit(B, fitting('small', k, !!w), x, y, 0, F.where === 'foundry' ? '80706e' : F.where === 'ossuary' ? 'a09680' : '8a8290');
  }
  const P = [];
  for (const k in props) {
    if (props[k] === 'wall') continue;
    const [x, y] = k.split(',').map(Number),
      { sort, n } = count[k] || {},
      piece = theme && sort && fitting(sort, pieceAt(theme, sort, n), props[k] === 'tomby'),
      p = prop(props[k], x, y, piece);
    if (p) {
      P.push({ ...p, x, y, k: props[k] });
      shade(B, props[k], x, y);
    }
  }
  return {
    floor: B.done(),
    props: P,
    torches: torches.map(([s, u]) => wp(s, u, 36).map(v => v / 2)),
    surf,
    seen: survey(F.h, W, H, walled),
    veils: {},
    key: roomKey(props, surf),
  };
}
export const roomKey = (p, s) =>
  Object.keys(p)
    .map(k => (p[k] === 'lit' ? k + '*' : k))
    .join('|') +
  '/' +
  Object.entries(s)
    .map(([k, v]) => k + v.k)
    .join('|');

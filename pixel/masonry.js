// The pictures of walls, floors and wood in the halls, painted once for each area. A square measures 64 by 64, and half of one is the finest step, so there are 128
// points to a square.
import { rng } from './rules.js';
import { WALLS } from './themes.js';
import { STUFF } from './fittings.js';
import { hanging } from './hangings.js';
import { hash } from './noise.js';

/** From this number on, the picture of a wall is one of WALLS in themes.js. */
export const HUNG = 10;
export const TH = 136;
export const rgb = s => [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
/** A picture that is painted once. A point is lit by the hall, or `glow` makes it shine by itself. v counts up from the floor. */
class Paint {
  constructor(h = TH) {
    this.h = h;
    this.H = h * 2;
    this.s = 1;
    this.d = new Float32Array(128 * this.H * 4);
    this.z = null;
    this.at = null;
    this.thick = 0;
  }
  /** Does something to every point that the brush covers: all four of a whole step, or one while `each` goes over the picture. */
  on(u, v, f) {
    const n = this.s * 2;
    u = Math.floor(u * 2);
    v = Math.floor(v * 2);
    if (n > 1) {
      u &= ~1;
      v &= ~1;
    }
    for (let i = u; i < u + n; i++) for (let j = v; j < v + n; j++) if (i >= 0 && j >= 0 && i < 128 && j < this.H) f((i * this.H + j) * 4);
  }
  px(u, v, c, m = 1, kind = 1) {
    const d = this.d;
    this.on(u, v, i => {
      if (this.at !== null) this.sink(i >> 2, this.at, this.thick);
      d[i] = c[0] * m;
      d[i + 1] = c[1] * m;
      d[i + 2] = c[2] * m;
      d[i + 3] = kind;
    });
  }
  /** Puts a point behind the face of the wall, by a part of a square. With `thick` it is a thing that stands free, and what was painted there before is kept as the back. */
  sink(i, z, thick = 0) {
    if (!this.z) {
      this.z = new Float32Array(128 * this.H);
      this.rear = new Float32Array(128 * this.H);
      this.back = new Float32Array(128 * this.H * 4);
    }
    if (thick && !this.rear[i]) for (let k = 0; k < 4; k++) this.back[i * 4 + k] = this.d[i * 4 + k];
    this.z[i] = z;
    this.rear[i] = thick && z + thick;
  }
  /** Everything that `f` paints lies `at` behind the face of the wall. */
  deep(at, f, thick = 0) {
    const was = [this.at, this.thick];
    this.at = at;
    this.thick = thick;
    f();
    [this.at, this.thick] = was;
    return this;
  }
  glow(u, v, c, m = 1) {
    this.px(u, v, c, m, 2);
  }
  mul(u, v, m) {
    this.on(u, v, i => {
      for (let k = 0; k < 3; k++) this.d[i + k] *= m;
    });
  }
  cut(u, v) {
    this.on(u, v, i => {
      this.d[i + 3] = 0;
    });
  }
  /** With the fine brush: over the whole picture, or for whatever `f` paints. */
  small(f) {
    const was = this.s;
    this.s = 0.5;
    f();
    this.s = was;
    return this;
  }
  each(f) {
    return this.small(() => {
      for (let u = 0; u < 64; u += 0.5) for (let v = 0; v < this.h; v += 0.5) f(u, v);
    });
  }
  /** A skull, 11 wide and 12 high, worked out as a round thing and lit from the upper left. Where `at` is set it also stands free, with its middle at that depth. */
  skull(u, v, m = 1, flip) {
    const at = this.at,
      turn = flip ? -0.7 : 0.7;
    this.at = null;
    this.small(() => {
      for (let i = 0; i < 11; i += 0.5)
        for (let j = 0; j < 12; j += 0.5) {
          const x = i + 0.25,
            y = j + 0.25,
            h = holeAt(x, y, turn),
            full = skullAt(x, y, turn),
            z = h ? Math.max(0, full - (h > 1 ? 1.4 : 3)) : full;
          if (z < 0) continue;
          if (at !== null) this.on(u + i, v + j, q => this.sink(q >> 2, Math.max(0, at - z / 64), (z + full) / 64 + 0.004));
          const a = skullAt(x - 0.5, y, turn),
            b = skullAt(x + 0.5, y, turn),
            c = skullAt(x, y - 0.5, turn),
            d = skullAt(x, y + 0.5, turn),
            nx = Math.max(-3, Math.min(3, Math.max(a, 0) - Math.max(b, 0))),
            ny = Math.max(-3, Math.min(3, Math.max(c, 0) - Math.max(d, 0))),
            n = Math.hypot(nx, ny, 1),
            l = Math.max(0, (-0.42 * nx + 0.6 * ny + 0.68) / n),
            tooth = y < 2.5 && y > 0.5 && Math.abs(x - 5.5 - turn) < 2.8 && i % 2 === 0.5;
          this.px(u + i, v + j, h ? HOLE : BONE, h ? 1 : m * (0.3 + 0.82 * l) * (tooth ? 0.5 : 1));
        }
    });
    this.at = at;
  }
  /** Four sizes, so that far walls do not sparkle. */
  done() {
    const out = [],
      pack = (r, g, b, k) =>
        k < 0.5 ? 0 : (((k > 1.5 ? 2 : 1) << 24) | (Math.min(255, b) << 16) | (Math.min(255, g) << 8) | Math.min(255, r)) >>> 0;
    for (let l = 0; l < 4; l++) {
      const s = 1 << l,
        w = 128 >> l,
        h = this.H >> l,
        o = new Uint32Array(w * h);
      for (let u = 0; u < w; u++)
        for (let v = 0; v < h; v++) {
          let r = 0,
            g = 0,
            b = 0,
            k = 0,
            n = 0;
          for (let i = 0; i < s; i++)
            for (let j = 0; j < s; j++) {
              const q = ((u * s + i) * this.H + v * s + j) * 4,
                K = this.d[q + 3];
              k += K;
              if (K) {
                r += this.d[q];
                g += this.d[q + 1];
                b += this.d[q + 2];
                n++;
              }
            }
          n ||= 1;
          o[u * h + v] = pack(r / n, g / n, b / n, k / s / s);
        }
      out.push({ d: o, w, h, k: 128 >> l });
    }
    if (this.z) {
      out.z = this.z;
      out.rear = this.rear;
      out.deep = this.z.reduce((a, b) => Math.max(a, b), 0);
      out.back = Uint32Array.from(this.rear, (_, i) => pack(...this.back.subarray(i * 4, i * 4 + 4)));
    }
    return out;
  }
}
/** The eyes and the nose of a skull that looks a little to one side. */
const holeAt = (x, y, turn) => {
  const a = x - 5.5 - turn;
  return Math.hypot((Math.abs(a) - 2.35) / 1.55, (y - 5.5) / 1.5) < 1 ? 1 : y > 3 && y < 4.6 && Math.abs(a) < (4.8 - y) * 0.55 ? 2 : 0;
};
/** How far the front of a skull stands out at a point, or -1 beside it: the round of the head, the cheeks, and the jaw. */
function skullAt(x, y, turn) {
  const ball = (cx, cy, rx, ry, rz) => {
      const q = 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2;
      return q > 0 ? rz * Math.sqrt(q) : -1;
    },
    f = 5.5 + turn;
  const z = Math.max(ball(5.5, 7.3, 5.5, 4.7, 6), ball(f - turn * 0.3, 4.6, 4.7, 2.3, 5.4), ball(f - turn * 0.2, 1.9, 3.5, 2.4, 5.6));
  return z;
}
export const SHALLOW = 0.15,
  DEEP = 0.26; // how far a niche goes into the wall
const BONE = rgb('d8ccaa'),
  BONED = rgb('9a8c70'),
  HOLE = rgb('1a1420'),
  IRON = rgb('5c5868'),
  RUST = rgb('7c4630'),
  WOOD = rgb('7a5034'),
  GILT = rgb('d0a040');
/** The opening of a cell door, in the points of a picture: half its width, and its height. */
export const JAIL = { half: 21, top: 62 };
const clamped = m => Math.max(0.4, Math.min(1.15, m));
const FLAGS = {
  undercroft: ['6b6470', '655e6c', '716a74', '605a68'],
  ossuary: ['6f6a62', '68645f', '77705f', '625d5a'],
  foundry: ['5d5258', '574c54', '655860', '504750'],
};
const brickOf = { undercroft: '6b6474', ossuary: '857b6a', foundry: '6a4a48' };

/** Courses of stone. Every wall begins with them. */
function bricks(r, base, bw = 32, bh = 14, rough = 0.28) {
  const P = new Paint(),
    tone = {},
    chip = {};
  base = rgb(base);
  return P.each((u, v) => {
    const row = Math.floor(v / bh),
      o = (u + (row % 2) * (bw >> 1)) % 64,
      k = row * 9 + Math.floor(o / bw),
      a = o % bw,
      b = v - row * bh;
    chip[k] ??= r();
    // Every stone is a cushion with worn corners: bright along its upper and left edge, dark along the others, and uneven in between.
    const x = Math.min(a - 1, bw - 0.5 - a),
      y = Math.min(b - 1, bh - 0.5 - b),
      worn = ((chip[k] > 0.6 ? 3 : 1.6) * bh) / 14;
    let m = (tone[k] ??= 0.8 + r() * rough);
    if (x < 0 || y < 0 || x + y < worn) m = b < 0.5 || a < 0.5 ? 0.34 : 0.44;
    else if (bh - 0.5 - b < 1) m *= 1.3;
    else if (a < 2) m *= 1.16;
    else if (b < 2) m *= 0.68;
    else if (bw - 0.5 - a < 1) m *= 0.78;
    else {
      const w = Math.sin(u * 0.31 + k * 2.1) * Math.sin(v * 0.47 + k) * 0.07 + Math.sin(u * 0.9 + v * 0.6 + k) * 0.03,
        q = r();
      m *= 1 + w + (b / bh - 0.5) * 0.1;
      m *= q < 0.035 ? 0.78 : q < 0.07 ? 1.13 : 1;
    }
    P.px(u, v, base, m * (v < 10 ? 0.72 + v * 0.02 : 1));
  });
}
function cracks(P, r, n) {
  P.small(() => {
    for (let k = 0; k < n; k++) {
      let u = r() * 64,
        v = 20 + r() * 90;
      for (let i = 0; i < 60; i++) {
        P.mul(u, v, 0.42);
        if (i < 34) P.mul(u - 0.5, v, 0.62);
        P.mul(u + 0.5, v, 1.2);
        u += r() < 0.36 ? 0.5 : r() < 0.4 ? -0.5 : 0;
        v -= r() < 0.75 ? 0.5 : 0;
        if (i === 26 && r() < 0.6) {
          let a = u,
            b = v;
          for (let j = 0; j < 16; j++) {
            P.mul(a, b, 0.5);
            a += 0.5;
            b -= r() < 0.5 ? 0.5 : 0;
          }
        }
      }
    }
  });
}
function moss(P, r, n, c = rgb('4f6a4a')) {
  P.small(() => {
    for (let k = 0; k < n * 3; k++) {
      const u = r() * 64,
        top = 3 + r() * r() * 34;
      for (let v = 0; v < top; v += 0.5)
        if (r() < 0.66) {
          const t = v / top;
          P.px(u + (r() * 3 - 1.5) * (1 - t * 0.6), v, c, (0.62 + r() * 0.34) * (r() < 0.1 ? 1.4 : 1));
        }
    }
  });
}
/** Water that has run down from the joints for years: dark streaks with a wet edge that catches the light. It has numbers of its own, so that the other stones stay as they are. */
function damp(P, seed, n) {
  const r = rng(seed);
  return P.small(() => {
    for (let k = 0; k < n; k++) {
      let u = r() * 64;
      const top = 50 + r() * 80,
        end = r() * 24,
        w = 1 + r() * 3.5;
      for (let v = top; v > end; v -= 0.5) {
        const t = (top - v) / (top - end),
          half = w * (0.35 + t * 0.65);
        for (let i = -half; i <= half; i += 0.5) P.mul(u + i, v, i > half - 0.6 ? 1.3 : 0.66 + (0.12 * Math.abs(i)) / half);
        if (r() < 0.16) u += r() < 0.5 ? 0.5 : -0.5;
      }
    }
  });
}
/** The back of an opening: stones in the dark, darkest at the top, where the light of a torch does not reach. */
const hollow = (P, u, v, c, up) =>
  P.deep(DEEP, () => P.px(u, v, c, (0.4 - 0.2 * up) * (v % 12 < 1 || (u + (Math.floor(v / 12) % 2) * 9) % 18 < 1 ? 0.6 : 1)));
/** An opening with a round top: dressed stone round it, and a hollow with whatever `fill` puts in the middle of it. */
function niche(P, u0, w, v0, h, trim, fill) {
  const c = rgb(trim),
    mid = u0 + w / 2,
    top = (u, W, H) => {
      const a = (u + 0.5 - mid) / (W / 2);
      return Math.abs(a) > 1 ? -1 : v0 + H - W / 2 + (W / 2) * Math.sqrt(1 - a * a);
    };
  P.each((u, v) => {
    if (v >= v0 && v < top(u, w, h)) hollow(P, u, v, c, (v - v0) / h);
    else if (v >= v0 - 4 && v < Math.max(top(u, w + 9, h + 4.5), v0 > v && u >= u0 - 6 && u < u0 + w + 6 ? v0 : -1)) {
      const k =
        v < v0
          ? 1.12
          : Math.floor(v < v0 + h - w / 2 ? v / 8 : Math.atan2(v - v0 - h + w / 2, Math.abs(u + 0.5 - mid)) / 0.42 + 1) % 2
            ? 0.86
            : 1;
      P.px(u, v, c, v === v0 - 4 ? 0.5 : k);
    }
  });
  if (fill) P.deep(DEEP * 0.5, fill, 0.05);
}
function longBone(P, u, v, n, m = 1) {
  P.small(() => {
    for (let i = 0; i < n; i += 0.5)
      for (let j = -1; j < 4; j += 0.5) {
        const e = Math.min(i, n - 0.5 - i),
          knob = e < 3 && Math.min(Math.hypot(e - 1.4, j - 0.1), Math.hypot(e - 1.4, j - 2.4)) < 1.5;
        if (knob || (j >= 0 && j < 2.5 && e >= 2)) P.px(u + i, v + j, BONE, m * (0.62 + (j + 1) * 0.11 + (j > 2.4 ? 0.1 : 0)));
      }
  });
}
function rivets(P, us, vs, c = IRON) {
  P.small(() => {
    for (const u of us)
      for (const v of vs)
        for (let i = -0.5; i < 2.5; i += 0.5)
          for (let j = -1.5; j < 1.5; j += 0.5) {
            const d = Math.hypot(i - 0.75, j + 0.25);
            if (d < 1.5) P.px(u + i, v + j, c, d > 1.1 ? 0.5 : j - i > -0.6 ? 1.75 : 1.05);
          }
  });
}
const HEAT = ['fff0a0', 'ffb03a', 'f0641e', '8a2a1c'].map(rgb);

function wallsOf(area) {
  const r = rng(area.length * 99 + 5),
    base = brickOf[area],
    L = [],
    plain = () => bricks(r, base, area === 'foundry' ? 21 : 32, area === 'foundry' ? 9 : 14);
  if (area === 'undercroft') {
    let P = plain();
    moss(P, r, 10);
    L.push(damp(P, 61, 3));
    P = plain();
    cracks(P, r, 3);
    moss(P, r, 26);
    L.push(damp(P, 62, 5));
    P = plain();
    cracks(P, r, 1);
    L.push(damp(P, 63, 4));
    P = plain();
    niche(P, 14, 36, 26, 40, '8a8290', () => {
      P.skull(25, 26);
      P.skull(37.5, 26, 0.85, true);
      P.deep(0.07, () => longBone(P, 16, 27, 13, 0.9), 0.04);
    });
    L.push(P);
    P = plain(); // two shelves with the dead on them
    for (const v0 of [12, 46]) {
      P.each((u, v) => {
        if (u > 4 && u < 59 && v >= v0 - 3 && v < v0 + 24) {
          const e = u < 7 || u > 56 || v < v0 || v > v0 + 21;
          if (e) P.px(u, v, rgb('8a8290'), v === v0 - 3 ? 0.5 : 1);
          else hollow(P, u, v, rgb('8a8290'), (v - v0) / 24);
        }
      });
      const f = v0 > 20,
        X = q => (f ? 63 - q : q);
      P.at = DEEP * 0.5;
      P.thick = 0.07;
      P.skull(f ? 44 : 9, v0, 0.9, f);
      for (let k = 0; k < 6; k++) for (let j = 0; j < 7 - (k >> 1); j++) P.px(X(23 + k * 3), v0 + 1 + j, BONE, j > 4 ? 0.85 : 0.55);
      for (let i = 22; i < 54; i++) {
        P.px(X(i), v0, BONE, 0.5);
        P.px(X(i), v0 + 1, BONE, 0.72);
        if (i > 40) P.px(X(i), v0 + 3, BONE, 0.6);
      }
      P.at = null;
      P.thick = 0;
    }
    L.push(P);
    P = plain(); // a red hanging with the bell on it
    P.each((u, v) => {
      const q = Math.abs(u - 31.5);
      if (q < 15 && v > 24 - 9 + q * 0.6 && v < 78) {
        const f = (0.78 + 0.22 * Math.sin(u * 0.75)) * (r() < 0.12 ? 0.92 : 1) * ((u * 2 + v * 2) % 2 ? 1 : 0.95);
        P.px(u, v, rgb(q > 12 || v > 74 ? 'd0a040' : '8a2430'), f);
      }
    });
    P.each((u, v) => {
      const q = Math.abs(u - 31.5),
        y = v - 36;
      if (q < ([2, 2, 2, 0, 10, 10, 9, 8, 7, 7, 7, 7, 7, 6, 6, 5, 4, 1, 2, 2][Math.floor(y) + 4] || 0))
        P.px(u, v, GILT, y === 0 || y === 3 ? 0.6 : u > 26 && u < 27.5 && y > 4 ? 1.6 : u < 30 ? 1.15 : 0.85);
    });
    for (let u = 12; u < 52; u++) for (let v = 78; v < 81; v++) P.px(u, v, WOOD, v === 80 ? 1.2 : 0.7);
    L.push(P);
    P = plain(); // a grave slab let into the wall
    P.each((u, v) => {
      if (u > 15 && u < 48 && v > 14 && v < 74) {
        const e = u < 18 || u > 45 || v < 17 || v > 71;
        P.px(u, v, rgb('7e7884'), e ? 1.2 : 0.86 + r() * 0.1);
      }
    });
    P.each((u, v) => {
      if ((Math.abs(u - 31.5) < 2 && v > 34 && v < 66) || (Math.abs(v - 56) < 2 && Math.abs(u - 31.5) < 9)) P.mul(u, v, 0.5);
    });
    for (const v of [30, 26, 22]) for (let u = 22; u < 42; u++) if (r() < 0.7) P.mul(u, v, 0.6);
    cracks(P, r, 1);
    L.push(P);
  } else if (area === 'ossuary') {
    const heap = skulls => {
      // bones laid in rows, as in a charnel house
      const P = bricks(r, '5a5042', 16, 8);
      P.sink(0, 0.1);
      P.z.fill(0.1);
      for (let v = 0, k = 0; v < TH; k++) {
        P.at = 0.1;
        if (skulls(k)) {
          for (let i = -1; i < 6; i++) P.skull(i * 12 + (k % 2) * 6 - 2, v, 0.72 + r() * 0.3, r() < 0.5);
          v += 12;
        } else {
          for (let i = 0; i < 13; i++) {
            const c = i * 5 + (k % 2) * 2,
              m = 0.6 + r() * 0.35;
            P.small(() => {
              for (let a = 0; a < 5; a += 0.5)
                for (let b = 0; b < 5; b += 0.5) {
                  const d = Math.hypot(a - 2.25, b - 2.25);
                  P.at = d < 0.9 ? 0.07 : 0.035 + d * 0.012;
                  if (d < 2.5)
                    P.px(
                      c + a,
                      v + b,
                      d < 0.9 ? HOLE : d < 1.3 ? BONED : BONE,
                      d < 0.9 ? 1.4 : m * (d > 2.1 ? 0.66 : b > 2.6 ? 1.14 : b < 1.6 ? 0.8 : 1),
                    );
                }
            });
          }
          v += 5;
        }
      }
      P.at = null;
      return P;
    };
    L.push(heap(k => k % 4 === 3));
    L.push(heap(k => k % 3 === 1));
    let P = plain();
    cracks(P, r, 3);
    L.push(P);
    P = plain();
    niche(P, 12, 40, 24, 46, 'a89c84', () => {
      for (const [a, b, m] of [
        [16, 25, 0.9],
        [27, 25, 1],
        [38, 25, 0.8],
        [21, 36, 0.85],
        [33, 36, 0.95],
        [27, 47, 1],
      ])
        P.skull(a, b, m, a > 27);
    });
    L.push(P);
    P = heap(k => k % 4 === 3);
    P.each((u, v) => {
      const q = Math.abs(u - 31.5);
      if ((q < 5 && v > 16 && v < 76) || (Math.abs(v - 56) < 5 && q < 17)) P.deep(0.2, () => P.px(u, v, [40, 32, 38]));
    });
    P.at = 0.12;
    for (const v of [18, 29, 40, 63]) P.skull(26, v, 1.05);
    for (const u of [15, 26, 37]) P.skull(u, 51, 1.05);
    P.at = null;
    L.push(P);
    P = plain();
    for (const u0 of [6, 26, 46])
      for (let v = 0; v < 84; v++)
        for (let i = 0; i < 12; i++) P.px(u0 + i, v, BONE, (0.5 + 0.5 * Math.sin(((i + 1) / 13) * 3.14)) * (v % 12 < 2 ? 0.6 : 0.95));
    for (let u = 0; u < 64; u++) for (let v = 84; v < 90; v++) P.px(u, v, rgb('a89c84'), v === 89 ? 1.2 : v === 84 ? 0.5 : 0.9);
    L.push(P);
    P = plain();
    niche(P, 20, 24, 30, 34, 'a89c84', () => {
      for (const [u, n] of [
        [25, 9],
        [31, 13],
        [37, 7],
      ]) {
        for (let i = 0; i < 3; i++) for (let v = 30; v < 30 + n; v++) P.px(u + i, v, rgb('e8dcc0'), i === 2 ? 0.7 : 1);
        for (const [i, j, h] of [
          [1, 0, 1],
          [1, 1, 0],
          [0, 1, 1],
          [2, 1, 1],
          [1, 2, 0],
          [1, 3, 1],
          [1, 4, 2],
        ])
          P.glow(u + i, 30 + n + j, HEAT[h]);
      }
    });
    L.push(P);
  } else {
    const band = P => {
      for (const v0 of [66, 122])
        P.each((u, v) => {
          if (v >= v0 && v < v0 + 9) P.px(u, v, IRON, v === v0 ? 0.45 : v === v0 + 8 ? 1.3 : 0.85);
        });
      rivets(P, [6, 22, 38, 54], [71, 127]);
      return P;
    };
    const soot = P => {
      for (let k = 0; k < 20; k++) {
        const u = r() * 64,
          a = 40 + r() * 60;
        for (let v = a; v < TH; v++) P.mul(u + r() * 2, v, 0.82);
      }
      return P;
    };
    L.push(band(soot(plain())));
    L.push(soot(plain()));
    const plate = () => {
      const P = new Paint();
      P.each((u, v) => {
        const a = u % 32,
          b = v % 34;
        P.px(u, v, IRON, (a === 0 || b === 0 ? 0.4 : a === 1 || b === 33 ? 1.25 : 0.8 + r() * 0.1) * (v < 8 ? 0.8 : 1));
      });
      rivets(P, [3, 27, 35, 59], [4, 31, 38, 65, 72, 99, 106, 133]);
      for (let k = 0; k < 14; k++) {
        const u = r() * 64,
          t = [31, 65, 99][k % 3];
        for (let v = t; v > t - 8 - r() * 22; v--) if (r() < 0.8) P.px(u, v, RUST, 0.8);
      }
      return P;
    };
    L.push(plate());
    let P = plate(); // pipes
    for (const [u0, w] of [
      [8, 11],
      [25, 7],
      [42, 13],
    ])
      P.each((u, v) => {
        if (u >= u0 && u < u0 + w) {
          const s = Math.sin(((u - u0 + 0.8) / (w + 0.6)) * 3.14);
          P.px(u, v, v % 40 < 6 ? IRON : rgb('7a5444'), (0.35 + 0.85 * s) * (v % 40 === 0 || v % 40 === 5 ? 0.6 : 1));
        } else if (u === u0 + w) P.mul(u, v, 0.5);
      });
    L.push(P);
    P = soot(plain()); // a great wheel
    P.each((u, v) => {
      const x = u - 31.5,
        y = v - 44,
        d = Math.hypot(x, y),
        a = Math.atan2(y, x),
        tooth = Math.cos(a * 12) > 0 ? 29 : 25;
      if (d < tooth && (d > 19 || d < 7 || Math.abs(Math.sin(a * 2.5)) < 0.16 + 1 / d))
        P.px(u, v, d < 3 ? HOLE : IRON, (d > 23 ? 0.8 : 1) * (x - y < 0 ? 1.15 : 0.75));
      else if (d < tooth + 2) P.mul(u, v, 0.5);
    });
    L.push(P);
    P = soot(plain());
    for (const u0 of [14, 34, 50])
      for (let v = 20 + (u0 % 9); v < TH; v++) {
        const q = v % 8,
          w = q < 4 ? 1 : 2;
        for (let i = -w; i <= w; i++) if (q < 4 || Math.abs(i) === 2 || q === 4 || q === 7) P.px(u0 + i, v, IRON, i < 0 ? 1.3 : 0.8);
      }
    L.push(P);
    P = band(plain());
    niche(P, 18, 28, 22, 34, '6a5c60', () => {
      for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) P.px(19 + i * 3 + (j % 2), 22 + j, IRON, 1);
    });
    L.push(P);
    P = band(plain()); // an open furnace
    niche(P, 10, 44, 10, 48, '6a5c60', () => {
      P.at = DEEP * 0.8;
      P.thick = 0;
      P.each((u, v) => {
        const q = Math.abs(u - 31.5);
        if (q < 21 && v >= 12 && v < 12 + 40 * Math.sqrt(1 - (q / 22) ** 2)) {
          const h = (v - 12) / 40 + q / 60 + Math.sin(u * 0.9) * 0.07 + r() * 0.12;
          P.glow(u, v, HEAT[h < 0.22 ? 0 : h < 0.45 ? 1 : h < 0.72 ? 2 : 3], h > 0.85 ? 0.6 : 1);
        }
      });
      P.at = 0.05;
      P.thick = 0.03;
      P.each((u, v) => {
        if (v >= 11 && v < 50 && (u - 14) % 8 < 2 && u > 12 && u < 52) P.px(u, v, [44, 26, 28]);
        if (v > 27 && v < 30 && u > 10 && u < 53) P.px(u, v, [44, 26, 28]);
      });
    });
    L.push(P);
  }
  while (L.length < 8) L.push(L[3]);
  const P = plain();
  P.each((u, v) => {
    const q = Math.abs(u - 31.5) / 31,
      k = v < 62 - 14 * q * q ? 0 : 1;
    if (!k) P.px(u, v, [12, 9, 18]);
    else P.mul(u, v, 0.5);
  });
  L.push(P);
  L.push(toolwall(plain()));
  return L.map(P => P.done());
}
/** The picture of a wall by its number. Those of the rooms are painted when they are first seen, because a level only has a few of them. */
export const wallOf = (T, n) => (T.walls[n] ||= hungWall(T.area, WALLS[n - HUNG]));
function hungWall(area, name) {
  const P = bricks(rng(name.length * 71 + area.length), brickOf[area], area === 'foundry' ? 21 : 32, area === 'foundry' ? 9 : 14),
    f = hanging(name),
    col = {};
  if (!f) return P.done();
  P.each((u, v) => {
    const q = f(u - 31.75, v + 0.25);
    if (!q) return;
    const [c, m, deep, shines] = q,
      ink = () => P.px(u, v, (col[c] ||= rgb(c)), m, shines ? 2 : 1);
    if (deep) P.deep(deep, ink);
    else ink();
  });
  // A cloth throws a shadow on the stones beside it.
  if (name.includes(' ')) P.each((u, v) => f(u - 33.75, v + 1.25) && !f(u - 31.75, v + 0.25) && P.mul(u, v, 0.6));
  return P.done();
}
/** A board on the wall with the tools of a smith on it: hammers, tongs, a saw and a file, each on its peg. */
function toolwall(P) {
  P.each((u, v) => {
    if (u > 3 && u < 60 && v > 40 && v < 84)
      P.px(u, v, WOOD, v < 42 || v > 82 || u < 5 || u > 58 ? 0.5 : v % 14 < 1 ? 0.5 : 0.85 + (Math.floor(v / 14) % 2) * 0.08);
  });
  const bar = (u0, u1, v0, v1, c, m = 1) => {
    P.small(() => {
      for (let u = u0; u < u1; u += 0.5)
        for (let v = v0; v < v1; v += 0.5) P.px(u, v, c, m * (v > v1 - 1 || u < u0 + 0.5 ? 1.35 : v < v0 + 1 ? 0.6 : 1));
    });
  };
  const steel = rgb('9a98a8'),
    haft = rgb('b0804c');
  for (const [u, n] of [
    [9, 0],
    [19, 3],
  ]) {
    bar(u, u + 2, 48 + n, 74, haft);
    bar(u - 3, u + 5, 72, 78, steel);
  }
  for (const u of [29, 33]) bar(u, u + 1.5, 48, 76, steel);
  bar(28, 35.5, 64, 66, steel, 0.8);
  bar(28, 30, 76, 79, steel);
  bar(33.5, 35.5, 76, 79, steel);
  bar(41, 45, 70, 78, haft);
  P.small(() => {
    for (let v = 46; v < 70; v += 0.5)
      for (let u = 41; u < 46 - (70 - v) * 0.08; u += 0.5)
        P.px(u + (u > 45 - (70 - v) * 0.08 && v % 2 < 1 ? 0.5 : 0), v, steel, u < 42 ? 1.3 : 0.9);
  });
  bar(52, 54, 48, 68, steel);
  bar(51, 55, 68, 78, haft);
  return P;
}
const GLOSS = rgb('24222e');
/** Which of the floors is the black one. */
export const BLACK = 9;
/** Floors and ceilings are squares of 64 by 64: four of floor, the way over a platform, then the ceilings, the wet floor and the black one. */
function floorsOf(area) {
  const r = rng(area.length * 31 + 2),
    L = [],
    C = FLAGS[area].map(rgb);
  const slab = (c, split) => {
    const P = new Paint(64);
    P.each((u, v) => {
      const a = split === 1 ? u % 32 : split === 2 ? (v < 32 ? u : (u + 32) % 64) : u,
        b = split ? v % 32 : v,
        w = split === 1 ? 32 : 64,
        h = split ? 32 : 64,
        n = split ? (Math.floor(u / 32) + Math.floor(v / 32) * 2) % 3 : 0,
        x = Math.min(a, w - 0.5 - a),
        y = Math.min(b, h - 0.5 - b),
        q = r();
      P.px(
        u,
        v,
        c,
        (1 - 0.1 * n) *
          (a < 1 || b < 1 || x + y < 2.5
            ? 0.4
            : a < 2 || b < 2
              ? 1.2
              : x < 1 || y < 1
                ? 0.7
                : (1 + Math.sin(u * 0.23 + n * 2) * Math.sin(v * 0.29 + n) * 0.06) * (q < 0.03 ? 0.8 : q < 0.06 ? 1.12 : 1)),
      );
    });
    return P;
  };
  for (let k = 0; k < 4; k++) {
    const P = slab(C[k], [1, 2, 0, 2][k]);
    if (k > 1)
      for (let n = 0; n < 2; n++) {
        let u = r() * 40,
          v = r() * 60;
        P.small(() => {
          for (let i = 0; i < 70; i++) {
            P.mul(u, v, 0.45);
            P.mul(u, v + 0.5, 0.7);
            P.mul(u, v - 0.5, 1.16);
            u += r() < 0.7 ? 0.5 : 0;
            v += r() < 0.5 ? 0.5 : r() < 0.4 ? -0.5 : 0;
          }
        });
      }
    if (area === 'undercroft')
      P.small(() => {
        for (let n = 0; n < 220 * (k % 2); n++) P.px(r() * 64, r() * r() * 30, rgb('4f6a4a'), 0.7 + r() * 0.4);
      });
    if (area === 'ossuary' && k === 1) {
      P.skull(8, 8, 0.8);
      longBone(P, 30, 40, 22, 0.8);
    }
    L.push(P);
  }
  if (area === 'foundry') {
    const P = slab(C[1], 0);
    P.each((u, v) => {
      if (u > 7 && u < 56 && v > 7 && v < 56) {
        const e = u < 11 || u > 52 || v < 11 || v > 52;
        if (e || u % 8 < 3) P.px(u, v, IRON, e ? 1 : 0.9 - 0.2 * (u % 8));
        else P.glow(u, v, HEAT[r() < 0.35 ? 2 : 3], 0.5 + r() * 0.25);
      }
    });
    L.push(P);
  } else L.push(slab(C[0], 0));
  L.push(
    slab(
      C[0].map(v => v + 30),
      1,
    ),
  );
  const top = new Paint(64),
    b = rgb(brickOf[area]);
  top.each((u, v) => {
    const e = Math.min(u, 63 - u, v, 63 - v),
      x = Math.abs(u - 31.5),
      y = Math.abs(v - 31.5),
      rib = Math.abs(x - y) < 3;
    top.px(
      u,
      v,
      b,
      area === 'foundry'
        ? u % 32 < 7
          ? u % 32 === 0
            ? 0.4
            : 1
          : v % 16 === 0
            ? 0.4
            : 0.55
        : rib
          ? 0.95 - (x - y > 1 ? 0.35 : 0)
          : (Math.floor(e / 7) % 2 ? 0.52 : 0.6) * (e % 7 === 0 ? 0.7 : 1),
    );
  });
  L.push(top);
  const high = new Paint(64);
  high.each((u, v) => {
    const beam = u < 14;
    high.px(
      u,
      v,
      beam ? WOOD : b,
      beam
        ? u === 0
          ? 0.4
          : u === 13
            ? 0.35
            : u === 1
              ? 1
              : 0.6 + 0.15 * Math.sin(v * 0.4 + u)
        : v % 16 === 0 || (u + (v >> 4) * 11) % 25 === 0
          ? 0.3
          : 0.5,
    );
  });
  L.push(high);
  // The basin of the cistern: the same stones after three hundred years under water.
  const wet = slab(
    C[2].map((v, k) => v * [0.62, 0.78, 0.74][k]),
    2,
  );
  wet.small(() => {
    for (let n = 0; n < 260; n++) wet.px(r() * 64, r() * 64, rgb('3f5a48'), 0.6 + r() * 0.5);
  });
  L.push(wet);
  // The black floor of a room with `gloss` in themes.js: polished slabs with a thin pale joint, and lights lying in them.
  const black = new Paint(64);
  black.each((u, v) => {
    const e = Math.min(u, v, 63.5 - u, 63.5 - v),
      s = (u + v * 0.6) % 64;
    black.px(
      u,
      v,
      GLOSS,
      e < 0.5 ? 2.6 : e < 1.5 ? 0.5 : s > 20 && s < 25 ? 1.7 : s > 27 && s < 29 ? 1.45 : 1 + Math.sin(u * 0.11) * Math.sin(v * 0.09) * 0.12,
    );
  });
  L.push(black);
  return L.map(P => P.done());
}
/** What is used in every area. */
function goods(area) {
  const r = rng(77),
    stone = area === 'ossuary' ? 'a0957e' : area === 'foundry' ? '7a6a6e' : '847c8a',
    c = rgb(stone),
    T = {},
    make = (n, h, f) => {
      const P = new Paint(h);
      f(P);
      T[n] = P.done();
    };
  make('slab', TH, P =>
    P.each((u, v) => {
      const q = r();
      P.px(u, v, c, u % 32 === 0 ? 0.7 : q < 0.08 ? 0.85 : q < 0.12 ? 1.1 : 1);
    }),
  );
  T.slabtop = (() => {
    const P = new Paint(64);
    P.each((u, v) => {
      const e = Math.min(u, v, 63 - u, 63 - v);
      P.px(u, v, c, e < 2 ? 1.3 : 1.05 + r() * 0.08);
    });
    return P.done();
  })();
  make('stair', TH, P => P.each((u, v) => P.px(u, v, c, v > 9 ? 1.35 : v < 7 ? 0.42 + v * 0.04 : 0.4)));
  make('shaft', TH, P => P.each((u, v) => P.px(u, v, c, (u % 8 < 2 ? 0.6 : u % 8 < 4 ? 0.9 : 1.05) * (v % 48 === 0 ? 0.6 : 1))));
  make('tomb', TH, P =>
    P.each((u, v) => {
      const a = u % 32,
        e = a < 4 || a > 27 || v < 3 || v > 17;
      P.px(u, v, rgb('8a8078'), e ? 1 : a === 4 || v === 17 ? 0.5 : a === 15 || a === 16 || v === 12 ? 0.95 : 0.72);
    }),
  );
  const lid = turn => P =>
    P.each((u, v) => {
      const a = turn ? u : v,
        l = turn ? v : u,
        e = Math.min(u, v, 63 - u, 63 - v),
        q = Math.abs(a - 31.5);
      P.px(u, v, rgb('a89c8c'), e < 2 ? 1.25 : e < 6 ? 0.95 : (q < 3 && l > 10 && l < 54) || (Math.abs(l - 22) < 2 && q < 14) ? 0.5 : 1.02);
    });
  make('lidx', 64, lid(false));
  make('lidy', 64, lid(true));
  make('board', 64, P => P.each((u, v) => P.px(u, v, WOOD, v % 8 < 0.5 ? 0.42 : 0.72 + Math.sin(u * 0.5 + v) * 0.1 + r() * 0.08)));
  // Rows of strokes that look like writing from where the party stands. `v` goes up from the floor.
  const scrawl = (P, u0, u1, rows, step, ink) =>
    P.small(() => {
      for (const v0 of rows)
        for (let u = u0 + r() * 3; u < u1 - 3; u += r() < 0.2 ? 5 : 3) {
          const h = 2.5 + r() * 2,
            lean = r() * 2 - 1;
          for (let k = 0; k <= h; k += 0.5) ink(u + (lean * k) / h, v0 + k);
          if (r() < 0.6) {
            const y = v0 + ((r() * h) | 0);
            for (let k = 0; k < step; k += 0.5) ink(u + k, y);
          }
        }
    });
  make('scratched', TH, P => {
    P.each((u, v) => P.px(u, v, c, 0.8 + r() * 0.1));
    scrawl(P, 0, 64, [12, 18, 24, 30], 2, (u, v) => {
      P.px(u, v, c, 0.3);
      P.px(u + 0.5, v - 0.5, c, 1.35);
    });
  });
  make('chalk', TH, P => {
    P.each((u, v) => P.cut(u, v));
    scrawl(P, 8, 56, [16, 22, 28, 34], 2, (u, v) => {
      P.px(u, v, rgb('f0ece0'), 1.1);
      P.px(u + 0.5, v, rgb('d8d4c8'));
    });
  });
  // The words over the wheel of the cistern, cut into the stone. They go across two pictures, and each letter is five wide and seven high.
  const CUT = {
      K: '10001100101010011000101001001010001',
      E: '11111100001000011110100001000011111',
      P: '11110100011000111110100001000010000',
      I: '11111001000010000100001000010011111',
      T: '11111001000010000100001000010000100',
      F: '11111100001000011110100001000010000',
      U: '10001100011000110001100011000101110',
      L: '10000100001000010000100001000011111',
    },
    LINE = 'KEEP IT FULL';
  for (const half of [0, 1])
    make('carved' + half, TH, P => {
      P.each((u, v) => P.cut(u, v));
      P.small(() => {
        [...LINE].forEach((ch, n) => {
          for (let q = 0; CUT[ch] && q < 35; q++) {
            if (CUT[ch][q] !== '1') continue;
            const u = 64 - (LINE.length * 9 - 1.5) / 2 + n * 9 + (q % 5) * 1.5 - half * 64,
              v = 88 - Math.floor(q / 5) * 1.5;
            for (let i = 0; i < 1.5; i += 0.5) for (let j = 0; j < 1.5; j += 0.5) P.px(u + i, v + j, rgb('ece0d0'), j > 0.5 ? 0.7 : 1.3);
          }
        });
      });
    });
  const OLD = rgb('7e5644');
  // Four pictures of the wheel, a quarter of the way from spoke to spoke apart.
  for (let k = 0; k < 4; k++)
    make('wheel' + k, TH, P =>
      P.each((u, v) => {
        const x = u - 31.75,
          y = v - 39,
          d = Math.hypot(x, y),
          a = Math.atan2(y, x) + (k / 4) * (Math.PI / 3),
          off = Math.abs(a - Math.round(a / (Math.PI / 3)) * (Math.PI / 3)) * d,
          l = 1 + (y - x) * 0.012;
        if (d < 5) P.px(u, v, IRON, d < 2 ? 1.7 : d > 4.2 ? 0.6 : 1.25);
        else if (Math.abs(d - 20) < 2.6)
          P.px(
            u,
            v,
            OLD,
            l * (Math.abs(d - 20) > 2 ? 0.55 : d < 20 ? 0.95 : 1.25) * (hash(Math.floor(u), Math.floor(v), 60) < 0.14 ? 0.72 : 1),
          );
        else if (d < 26 && off < (d > 22 ? 1.9 : 1.5)) P.px(u, v, d > 22 ? IRON : OLD, l * (off > 1 ? 0.6 : 1.1));
        else P.cut(u, v);
      }),
    );
  make('barrel', TH, P =>
    P.each((u, v) => {
      const hoop = v < 4 || (v > 7 && v < 10);
      P.px(u, v, hoop && v < 4 ? rgb('9a3a2c') : rgb('8a5a34'), hoop ? 1.05 : u % 8 === 0 ? 0.55 : 0.85 + (Math.floor(u / 8) % 3) * 0.1);
    }),
  );
  make('lid', 64, P =>
    P.each((u, v) => {
      const d = Math.hypot(u - 31.5, v - 31.5);
      P.px(u, v, rgb(d > 25 ? '9a3a2c' : 'a87444'), d > 25 ? 1 : u % 12 === 0 ? 0.55 : 0.95);
    }),
  );
  make('linen', 64, P => P.each((u, v) => P.px(u, v, rgb('d8d0c4'), 0.92 + r() * 0.1)));
  ['8a4e58', '56688c', '667a5a', '86704a'].forEach((k, i) =>
    make('wool' + i, 64, P => P.each((u, v) => P.px(u, v, rgb(k), (v % 16 < 3 ? 0.74 : 1) + r() * 0.1))),
  );
  // For storerooms and workshops. They come after everything else has taken its chance, so that the older stones stay as they are.
  const late = [
    ['timber', 'a4764a', (u, v) => (u % 16 < 0.5 ? 0.6 : 0.88 + Math.sin(u * 0.7 + v * 0.15) * 0.1)],
    ['crate', '8e6238', (u, v) => (u % 10 < 1 ? 0.42 : 0.8 + (Math.floor(u / 10) % 3) * 0.1 + Math.sin(v * 0.4 + u) * 0.05)],
    ['clay', 'a85a3c', (u, v) => 0.92 + Math.sin(v * 0.8) * 0.08],
    ['glaze', '5c7a80', (u, v) => 0.95 + Math.sin(v * 0.8) * 0.12],
    ['sack', 'a8926a', (u, v) => ((Math.floor(u) + Math.floor(v)) % 2 ? 0.86 : 1.02)],
    ['coal', '34303c', (u, v) => 0.7 + ((Math.floor(u / 3) * 7 + Math.floor(v / 3) * 13) % 5) * 0.16],
    ['bronze', 'b07a38', (u, v) => 0.95 + Math.sin(v * 1.1) * 0.12],
    [
      'brick',
      '7e4c42',
      (u, v) =>
        v % 8 < 1 || (u + (Math.floor(v / 8) % 2) * 8) % 16 < 1
          ? 0.45
          : 0.85 + ((Math.floor(v / 8) * 5 + Math.floor((u + (Math.floor(v / 8) % 2) * 8) / 16) * 3) % 4) * 0.08,
    ],
  ];
  const dust = rng(78);
  for (const [n, c, m] of late) make(n, 64, P => P.each((u, v) => P.px(u, v, rgb(c), m(u, v) + dust() * 0.08)));
  make('iron', TH, P => P.each((u, v) => P.px(u, v, rgb('4c4458'), u % 16 === 0 ? 0.7 : 1 + r() * 0.1)));
  make('hollow', 64, P =>
    P.each((u, v) => {
      const e = Math.min(u, v, 63 - u, 63 - v);
      P.px(u, v, e < 6 ? WOOD : HOLE, 1);
    }),
  );
  const leaf = boss => P =>
    P.each((u, v) => {
      const a = u % 32;
      let col = boss ? rgb('6a2430') : WOOD,
        m =
          u % 11 < 0.5
            ? 0.36
            : u % 11 < 1
              ? 1.15
              : u % 11 > 10
                ? 0.7
                : 0.85 +
                  (Math.floor(u / 11) % 3) * 0.09 +
                  Math.sin(u * 2.6 + Math.sin(v * 0.13 + Math.floor(u / 11) * 2) * 2.2) * 0.1 +
                  (r() < 0.05 ? -0.1 : 0);
      if ((v > 9 && v < 17) || (v > 46 && v < 54)) {
        col = boss ? GILT : IRON;
        m = v === 10 || v === 47 ? 0.5 : v === 16 || v === 53 ? 1.25 : 0.9;
      }
      if (area === 'foundry' && !boss) {
        col = IRON;
        m *= 0.95;
      }
      const d = Math.hypot(u - 32, v - 32);
      if (d < 7 && d > 4) {
        col = GILT;
        m = u < 32 ? 1.1 : 0.8;
      }
      if (a === 0) m *= 0.6;
      P.px(u, v, col, m);
    });
  make('door', TH, P => {
    leaf(false)(P);
    rivets(P, [4, 15, 26, 37, 48, 59], [14, 51], area === 'foundry' ? GILT : IRON);
  });
  make('bossdoor', TH, P => {
    leaf(true)(P);
    for (const u of [15, 48])
      for (let v = 22; v < 40; v++)
        for (let i = -5; i <= 5; i++) if (Math.abs(i) < (v < 25 ? 6 : v < 34 ? 4 : 2)) P.px(u + i, v, GILT, i < 0 ? 1.1 : 0.8);
  });
  const ring = (P, half, spring, top) =>
    P.each((u, v) => {
      const a = (u - 31.5) / half,
        open = Math.abs(a) <= 1 && v < spring + (top - spring) * Math.sqrt(1 - a * a);
      if (open) {
        P.cut(u, v);
        return;
      }
      const an = Math.atan2(Math.max(0, v - spring), u - 31.5),
        joint = v < spring ? v % 13 === 0 : Math.abs((an / 0.3) % 1) < 0.12;
      P.px(u, v, c, joint ? 0.5 : Math.abs(a) < 1.06 ? 1.25 : 1);
    });
  // The furniture of the rooms, painted when it is first seen. What was there before keeps its picture.
  for (const [n, [col, f, shines, holes]] of Object.entries(STUFF))
    if (!T[n])
      Object.defineProperty(T, n, {
        configurable: true,
        get() {
          const P = new Paint();
          P.each((u, v) => {
            const m = f(u, v);
            if (m || !holes) P.px(u, v, col ? rgb(col) : c, m, shines ? 2 : 1);
          });
          const value = Object.assign(P.done(), { holes });
          Object.defineProperty(T, n, { value });
          return value;
        },
      });
  // The cell that somebody is shut in: see jail in walk.js. It is on one level only, so it is painted when it is first seen.
  const once = (n, f) =>
    Object.defineProperty(T, n, {
      configurable: true,
      get() {
        const value = f().done();
        Object.defineProperty(T, n, { value });
        return value;
      },
    });
  const empty = () => new Paint().each(() => {});
  once('jailwall', () => {
    const P = bricks(rng(81), brickOf[area]);
    return P.each((u, v) => {
      const x = Math.abs(u - 31.75) - JAIL.half,
        y = v - JAIL.top,
        e = Math.max(x, y);
      if (e < 0) P.cut(u, v);
      else if (e < 5) P.px(u, v, c, e < 0.5 ? 0.55 : (y > x ? u % 14 : v % 13) < 0.5 ? 0.5 : e < 1.5 ? 1.35 : e > 4 ? 0.6 : 1.08);
    });
  });
  // The door of a strongroom: plates of iron with rivets, a hatch with bars at the height of the eyes, and a large lock.
  once('strongdoor', () => {
    const P = new Paint(),
      wear = rng(84);
    return P.each((u, v) => {
      const hu = Math.abs(u - 31.75),
        hv = Math.abs(v - 37),
        band = [6, 22, 58].find(q => Math.abs(v - q) < 3.5),
        lock = u > 48 && u < 59 && v > 13 && v < 25,
        n = wear() * 0.1;
      if (hu < 13 && hv < 8) {
        const bar = (u - 20) % 6;
        if (bar < 0 || bar >= 2.5) P.cut(u, v);
        else P.px(u, v, IRON, bar < 1 ? 1.7 : bar < 1.5 ? 1.1 : 0.5);
      } else if (hu < 15.5 && hv < 10.5) P.px(u, v, IRON, v > 45 || u < 18 ? 1.8 : 0.6);
      else if (lock) {
        const hole = Math.hypot(u - 53.5, v - 20.5) < 1.6 || (Math.abs(u - 53.5) < 0.8 && v > 15.5 && v < 20.5);
        P.px(u, v, hole ? HOLE : GILT, u < 49.5 || v > 23.5 ? 1.2 : u > 57.5 || v < 14.5 ? 0.5 : 0.9);
      } else if (band !== undefined) {
        const rivet = Math.hypot(((u + 4) % 11) - 5.5, v - band);
        P.px(u, v, IRON, rivet < 1.6 ? (v > band ? 2 : 1.3) : v - band > 2.5 ? 1.5 : v - band < -2.5 ? 0.4 : 1 + n);
      } else if (u < 2 || u > 62) P.px(u, v, IRON, 0.45);
      else P.px(u, v, wear() < 0.05 ? RUST : IRON, 0.72 + n + Math.sin(v * 0.11 + u * 0.05) * 0.05);
    });
  });
  once('grating', () => {
    const P = empty(),
      wear = rng(82);
    return P.each((u, v) => {
      const x = Math.abs(u - 31.75),
        band = [5, 30, 55].find(q => Math.abs(v + 0.25 - q) < 2.5),
        bar = (u - 11.5) % 8,
        hatch = x < 11 && v > 30 && v < 55,
        lock = u > 43 && u < 52 && v > 23 && v < 37;
      if (x > JAIL.half - 0.5 || v > JAIL.top - 0.5) return;
      const rust = wear() < 0.16 ? RUST : IRON;
      if (lock) {
        const hole = Math.hypot(u - 47.5, v - 31) < 1.5 || (Math.abs(u - 47.5) < 0.8 && v > 26 && v < 31);
        P.px(u, v, hole ? HOLE : IRON, u < 44 || v > 36 ? 1.7 : u > 51 || v < 24 ? 0.5 : 1.15);
      } else if (band !== undefined) P.px(u, v, rust, v - band > 1.4 ? 1.75 : v - band < -1.4 ? 0.45 : 1.05);
      else if ((bar < 3 && !hatch) || x > JAIL.half - 2.5) P.px(u, v, rust, bar < 1 ? 1.65 : bar < 2 ? 1.1 : 0.5);
    });
  });
  // Thigh bones wedged across the door from outside. The hatch stays free, or nobody would see who is in there.
  once('jailbones', () => {
    const P = empty();
    for (const [u0, v0, u1, v1] of [
      [3, 54, 60, 58],
      [4, 23, 60, 10],
      [3, 9, 59, 24],
    ]) {
      const n = Math.hypot(u1 - u0, v1 - v0),
        p = (u1 - u0) / n,
        q = (v1 - v0) / n;
      P.each((u, v) => {
        const l = (u - u0) * p + (v - v0) * q,
          s = (v - v0) * p - (u - u0) * q,
          e = Math.min(l, n - l),
          shaft = e > 0 && Math.abs(s) < 2.1,
          knob = Math.hypot(e - 1, Math.abs(s) - 2.3) < 3;
        if (shaft || knob) P.px(u, v, BONE, clamped(0.8 + s * 0.13 + (knob && !shaft ? 0.06 : 0)));
        else if (e > -3 && (Math.abs(s) < 2.8 || Math.hypot(e - 1, Math.abs(s) - 2.3) < 3.7)) P.px(u, v, HOLE);
      });
    }
    return P;
  });
  // Thirty-six days: seven bundles of five, and one more.
  once('tally', () => {
    const P = bricks(rng(83), brickOf[area]),
      scratch = (u, v, h, lean) =>
        P.small(() => {
          for (let k = 0; k < h; k += 0.5) for (const w of [0, 0.5, 1]) P.px(u + w + (lean * k) / h, v + k, rgb('d8d0c0'), w ? 1 : 0.7);
        });
    for (let day = 0; day < 36; day++) {
      const n = Math.floor(day / 5),
        u = 8 + (n % 4) * 13,
        v = n < 4 ? 56 : 42;
      if (day % 5 === 4) for (let k = 0; k < 11; k += 0.5) P.px(u - 1 + k, v + 2 + k * 0.45, rgb('d8d0c0'));
      else scratch(u + (day % 5) * 2.5, v, 8, (day % 3) - 1);
    }
    return P;
  });
  make('arch', TH, P => ring(P, 27, 42, 62));
  make('rib', TH, P => ring(P, 28.5, 50, 74));
  return T;
}
const ready = {};
export const texOf = area => (ready[area] ||= Object.assign(goods(area), { area, walls: wallsOf(area), floors: floorsOf(area) }));

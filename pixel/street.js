// The six buildings of Vessen, and the brushes that everything in the town is painted with. Everything that does not move is painted once and kept. Places are in the
// screen's measure, and half a dot is the finest step. Pictures only: what can be done in a place is in town.js.
import { g, tw, fine } from './draw.js';
import { blend, finer } from './shade.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const dither = (x, y) => BAYER[((y * 2) & 3) * 4 + ((x * 2) & 3)] / 16 - 0.47;
export const noise = (x, y = 0) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const known = new Map(),
  read = c => {
    let v = known.get(c);
    if (!v) {
      if (known.size > 20000) known.clear();
      v = [1, 3, 5, 7].map(i => (i < c.length ? parseInt(c.slice(i, i + 2), 16) : 255));
      known.set(c, v);
    }
    return v;
  };
/** A picture is painted into memory, because most of them are painted dot by dot, and goes onto its canvas when it is finished. `fn` is given the brush, and `q` to change how strongly it paints or to wipe something out. */
export const kept = {};
export function once(k, w, h, fn) {
  if (kept[k]) return kept[k];
  const W2 = w * 2,
    H2 = h * 2,
    I = new ImageData(W2, H2),
    D = I.data,
    half = v => Math.round(v * 2),
    q = {
      globalAlpha: 1,
      clearRect(x, y, a, b) {
        const m = Math.min(W2, half(x + a)),
          n = Math.min(H2, half(y + b));
        for (let j = Math.max(0, half(y)); j < n; j++) for (let i = Math.max(0, half(x)); i < m; i++) D[(j * W2 + i) * 4 + 3] = 0;
      },
    };
  fn((x, y, a, b, col) => {
    const [r, v, u, t] = read(col),
      A = (q.globalAlpha * t) / 255,
      x0 = Math.max(0, half(x)),
      x1 = Math.min(W2, half(x + a)),
      y0 = Math.max(0, half(y)),
      y1 = Math.min(H2, half(y + b));
    for (let j = y0; j < y1; j++)
      for (let i = x0, o = (j * W2 + x0) * 4; i < x1; i++, o += 4) {
        if (A >= 1 || !D[o + 3]) {
          D[o] = r;
          D[o + 1] = v;
          D[o + 2] = u;
          D[o + 3] = A * 255;
        } else {
          D[o] += (r - D[o]) * A;
          D[o + 1] += (v - D[o + 1]) * A;
          D[o + 2] += (u - D[o + 2]) * A;
        }
      }
  }, q);
  const c = (kept[k] = fine(w, h));
  c.getContext('2d').putImageData(I, 0, 0);
  return c;
}
export const INK = '#0f0b18';
/** Whether what is painted from now on is seen by day. Then no window is lit, and no lamp. */
let day = false;
export const byDay = () => day;
const sunlit = new Map();
/** Paints with `fn` by day: every colour as the sun shows it, and brighter for a larger `k`. What is painted in the evening is blue and dark. */
export function daylight(p, k, fn) {
  day = true;
  fn((x, y, w, h, c) => {
    const key = c + k;
    let v = sunlit.get(key);
    if (!v) {
      if (sunlit.size > 30000) sunlit.clear();
      v =
        '#' +
        [1, 3, 5]
          .map((i, n) => {
            const q = 255 * (parseInt(c.slice(i, i + 2), 16) / 255) ** (1 - k) * [1.02, 1.01, 1][n];
            return Math.min(255, Math.round(q)).toString(16).padStart(2, '0');
          })
          .join('') +
        c.slice(7);
      sunlit.set(key, v);
    }
    p(x, y, w, h, v);
  });
  day = false;
}

/** A soft round light. Drawn once for each size and colour, then added to the picture. */
export function glow(x, y, r, col, a) {
  const c = once(`glow${r}${col}`, r * 2, r * 2, p => {
    for (let j = 0; j < r * 2; j += 0.5)
      for (let i = 0; i < r * 2; i += 0.5) {
        const d = Math.hypot(i + 0.5 - r, j + 0.5 - r) / r,
          v = Math.floor((1 - d + dither(i, j) * 0.22) * 6) / 6;
        if (v > 0)
          p(
            i,
            j,
            0.5,
            0.5,
            col +
              Math.round(Math.min(1, v) * 150)
                .toString(16)
                .padStart(2, '0'),
          );
      }
  });
  g.globalAlpha = Math.max(0, Math.min(1, a));
  g.globalCompositeOperation = 'lighter';
  g.drawImage(c, Math.round(x - r), Math.round(y - r));
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}

// ---------- parts of buildings
/** Courses of stone. Out of doors they are as cool as the night. */
let sunset = true;
/** Whether what is painted from now on stands out of doors. */
export const outdoors = v => {
  sunset = v;
};
// ---------- snow. It is the middle of winter in Vessen, for as long as the game lasts.
export const SNOW = '#dce6fa',
  SNOW_LIT = '#f8fbff',
  SNOW_DARK = '#788cc6';
/** Snow lying on a flat edge whose top is at `y`. */
export function cap(p, x, y, w, h = 2) {
  for (let i = 0; i < w; i += 0.5) {
    const e = Math.min(i + 0.5, w - i),
      up = Math.max(0.5, Math.min(1, e * 0.7) * h - (e > 1 ? drift((x + i) / 2.4, y) * 0.9 : 0)),
      side = i / w;
    p(x + i, y - up, 0.5, up + 0.5, side < 0.5 ? SNOW : '#bccbee');
    p(x + i, y - up, 0.5, 0.5, side < 0.6 ? SNOW_LIT : SNOW);
    p(x + i, y, 0.5, 0.5, SNOW_DARK);
    if (drift((x + i) / 1.6, y + 3) > 0.62) p(x + i, y + 0.5, 0.5, 0.5, side < 0.5 ? SNOW : SNOW_DARK);
  }
}
/** Icicles under an edge. */
const icicles = (p, x, y, w) => {
  for (let i = 1; i < w; i++)
    if (noise(x + i, y) > 0.62) {
      const h = 1 + Math.floor(noise(i, y + 1) * 9) / 2;
      p(x + i, y, 1, h * 0.45, '#b8c4ec');
      p(x + i, y, 0.5, h, '#dce6fc');
      p(x + i, y, 1, 0.5, '#f6faff');
    }
};
/** How deep the snow lies at a place, from 0 to 1, without sharp edges. */
export function drift(x, y) {
  const a = Math.floor(x),
    b = Math.floor(y),
    u = x - a,
    v = y - b,
    s = q => q * q * (3 - 2 * q),
    n = (i, j) => noise(a + i, b + j);
  return (n(0, 0) * (1 - s(u)) + n(1, 0) * s(u)) * (1 - s(v)) + (n(0, 1) * (1 - s(u)) + n(1, 1) * s(u)) * s(v);
}

export function stone(p, x, y, w, h, base = '#6a5a74', big = 7) {
  for (let j = 0; j < h; j += 0.5)
    for (let i = 0; i < w; i += 0.5) {
      const row = Math.floor(j / 5),
        o = i + (row % 2) * (big >> 1),
        k = Math.floor(o / big),
        a = o - k * big,
        b = j - row * 5,
        n = noise(k + x, row + y),
        m = noise(k + 5, row + y + 3);
      let c = blend(base, n > 0.5 ? '#a08078' : '#2c2440', Math.abs(n - 0.5) * 0.55);
      if (b < 0.5 || a < 0.5) c = blend(c, INK, 0.52);
      else if (b < 1 || (a < 1 && b < 4)) c = blend(c, '#ffd8a8', 0.2);
      else if (b >= 4.5 || a >= big - 0.5) c = blend(c, INK, 0.24);
      else {
        const q = noise(x + i * 3, y + j * 5);
        c = blend(c, q > 0.5 ? '#ffd8b0' : INK, q > 0.93 || q < 0.07 ? 0.16 : drift((x + i) / 1.6, (y + j) / 1.4) * 0.13);
        if (m < 0.16 && a + b < 2.5) c = blend(c, INK, 0.3);
      }
      p(
        x + i,
        y + j,
        0.5,
        0.5,
        !sunset ? c : blend(c, i < w * 0.16 ? '#9cb0e4' : '#141838', i < w * 0.16 ? 0.16 : Math.max(0, (i / w - 0.55) * 0.4)),
      );
    }
}
function plaster(p, x, y, w, h, base = '#b09a88') {
  for (let j = 0; j < h; j += 0.5)
    for (let i = 0; i < w; i += 0.5) {
      const n = drift((x + i) / 3.4, (y + j) / 2.2),
        g2 = noise((x + i) * 3, (y + j) * 7),
        l = 1 - (i / w) * 0.35 - (j / h) * 0.12 + dither(i, j) * 0.07 + (g2 > 0.94 ? 0.06 : g2 < 0.05 ? -0.08 : 0) - (j < 1.5 ? 0.16 : 0);
      p(x + i, y + j, 0.5, 0.5, blend('#2c2038', blend(base, '#8a6a68', n > 0.6 ? (n - 0.6) * 1.6 : 0), Math.round(l * 14) / 14));
    }
}
export const beam = (p, x, y, w, h) => {
  const flat = w > h,
    L = flat ? w : h,
    T = flat ? h : w;
  for (let t = 0; t < T; t += 0.5)
    for (let l = 0; l < L; l += 0.5) {
      const grain = drift(l / 5 + t * 3, t * 2.3 + x + y),
        knot = noise(Math.floor(l / 9) + x, y) > 0.7 ? Math.hypot(((l % 9) - 4) * 0.8, t - T / 2) : 9;
      let c = blend('#4a2e2c', grain > 0.5 ? '#7a4c3c' : '#2a1a22', Math.abs(grain - 0.5) * 0.9);
      if (t < 0.5) c = '#96604a';
      else if (t < 1) c = '#6e4438';
      else if (t >= T - 0.5) c = '#22141c';
      else if (knot < 1) c = knot < 0.6 ? '#22141c' : '#6a4236';
      p(x + (flat ? l : t), y + (flat ? t : l), 0.5, 0.5, c);
    }
};
/** A roof seen from the front, narrower at the top, with rows of shingles. `sag` bends the ridge. The snow is as bright on one side as on the other. */
function roof(p, x, y, w, h, inset, base = '#7a4048', sag = 1) {
  for (let j = 0; j < h; j += 0.5) {
    const t = j / (h - 1),
      a = x + inset * (1 - t),
      b = x + w - inset * (1 - t);
    for (let i = Math.floor(a * 2) / 2; i < b; i += 0.5) {
      const dip = Math.round(Math.sin(((i - a) / (b - a)) * Math.PI) * sag * (1 - t) * 2) / 2,
        row = Math.floor(j / 3),
        o = i + (row % 2) * 2,
        k = Math.floor(o / 4),
        f = o - k * 4,
        d = j - row * 3,
        n = noise(k + 7, row + x);
      let c = blend(base, n > 0.55 ? '#c07860' : '#2a1c38', Math.abs(n - 0.5) * 0.6);
      // Each shingle has a round lower edge with the shadow of it on the next row.
      const low = 2.6 - ((f - 1.9) / 2) ** 2 * 0.9;
      if (d > low) c = blend(c, INK, 0.55);
      else if (f < 0.5) c = blend(c, INK, 0.35);
      else if (d > low - 0.6) c = blend(c, '#ffc8a0', 0.2);
      else if (d < 0.5) c = blend(c, INK, 0.22);
      const u = (i - x) / w;
      c = blend(c, u < 0.2 ? '#90a8e4' : '#141838', u < 0.2 ? 0.16 : Math.max(0, (u - 0.4) * 0.5));
      // Snow covers the upper part and has slid off the lower one in places.
      const deep = h * (0.64 + 0.4 * drift(i / 9, x + 3)) + drift(i / 1.7, 8) * 1.6,
        at = deep - j;
      if (at > 0) {
        const soft = drift(i / 7, j / 3 + x),
          s = 0.1 + (d > 2.4 ? 0.14 : 0) + (soft > 0.55 ? (soft - 0.55) * 0.5 : 0);
        c = at < 0.6 ? '#4c5e9c' : at < 1.4 ? blend(SNOW_LIT, SNOW_DARK, 0.55 + s * 0.4) : blend(SNOW_LIT, SNOW_DARK, Math.min(1, s));
        if (at > 3 && noise(i * 3, j * 5) > 0.985) c = '#ffffff';
      }
      p(i, y + j + dip, 0.5, 0.5, c);
    }
  }
  // It lies thick along the ridge.
  for (let i = x + inset; i < x + w - inset; i += 0.5) {
    const t = (i - x - inset) / (w - inset * 2),
      dip = Math.sin(t * Math.PI) * sag,
      up = Math.min(1, Math.min(t, 1 - t) * 14) * (1.4 + drift(i / 5, y + 2) * 2);
    p(i, y + dip - up, 0.5, up + 1, SNOW);
    p(i, y + dip - up, 0.5, 0.5, SNOW_LIT);
    p(i, y + dip + 1, 0.5, 0.5, '#bccbee');
  }
  p(x - 1, y + h, w + 2, 2, '#2a1a22');
  p(x - 1, y + h, w * 0.4, 0.5, '#a87058');
  p(x - 1, y + h + 1, w + 2, 0.5, '#4a2e30');
  // What has slid down hangs over the edge here and there, as thick as a pillow.
  for (let i = 0; i < w; i += 0.5) {
    const n = (drift(i / 8, x + 11) - 0.42) * 8;
    if (n < 0.5) continue;
    const up = Math.min(3.5, n);
    p(x + i, y + h + 1 - up, 0.5, up, SNOW);
    p(x + i, y + h + 1 - up, 0.5, 0.5, SNOW_LIT);
    p(x + i, y + h + 1, 0.5, 0.5, SNOW_DARK);
  }
  icicles(p, x, y + h + 2, w);
}
/** A gable: a triangle of wall with two slopes of roof on it. */
function gable(p, x, y, w, h, wall, trim = '#7a4048') {
  for (let j = 0; j < h; j += 0.5) {
    const a = (w / 2) * (j / h);
    for (let i = Math.ceil(-a * 2) / 2; i < a; i += 0.5) p(x + w / 2 + i, y + j, 0.5, 0.5, wall(i / w + 0.5, j));
  }
  for (let j = 0; j <= h; j += 0.5) {
    const a = (w / 2 + 2) * (j / h),
      n = drift(j / 2, x) * 1;
    p(x + w / 2 - a - 1, y + j - 1, 3, 1.5, blend(trim, '#a8b8e8', 0.3));
    p(x + w / 2 + a - 2, y + j - 1, 3, 1.5, blend(trim, INK, 0.35));
    p(x + w / 2 - a + 1.5, y + j, 0.5, 1, INK);
    p(x + w / 2 + a - 2, y + j, 0.5, 1, INK);
    p(x + w / 2 - a - 1, y + j - 1.5 - n, 3, 1 + n, SNOW);
    p(x + w / 2 - a - 1, y + j - 1.5 - n, 3, 0.5, SNOW_LIT);
    p(x + w / 2 + a - 2, y + j - 1.5 - n, 3, 1 + n, SNOW);
    p(x + w / 2 + a - 2, y + j - 1.5 - n, 3, 0.5, SNOW_LIT);
  }
}
/** A window with light behind it, or a dark one. */
function pane(p, x, y, w, h, lit = 1, frame = '#3a2428') {
  if (day) lit = 0;
  p(x - 1, y - 1, w + 2, h + 2, frame);
  p(x - 1, y - 1, w + 2, 0.5, '#6a4638');
  p(x - 1, y - 1, 0.5, h + 2, '#5c3c34');
  p(x - 1.5, y + h + 1, w + 3, 1, '#8a6454');
  p(x - 1.5, y + h + 1, w + 3, 0.5, '#b88a70');
  for (let j = 0; j < h; j += 0.5)
    for (let i = 0; i < w; i += 0.5) {
      const d = Math.hypot((i + 0.25) / w - 0.5, (j + 0.25) / h - 0.65) + dither(i, j) * 0.1,
        shine = (i + j) % 6 < 1;
      let c = lit
        ? blend('#fff4c0', d < 0.42 ? '#ffc858' : '#d87428', Math.min(1, d < 0.42 ? d / 0.42 : 0.35 + (d - 0.42) * 1.6))
        : blend(day ? '#1c2a48' : '#241c3c', day ? '#6c8cc0' : '#4a4468', shine ? 0.9 : Math.max(0, 0.4 - (j / h) * 0.4));
      if (lit && d > 0.3 && shine) c = blend(c, '#fff4d8', 0.28);
      p(x + i, y + j, 0.5, 0.5, c);
    }
  const bars = Math.max(2, Math.round(w / 4));
  for (let k = 1; k < bars; k++) p(x + (w * k) / bars - 0.25, y, 0.5, h, frame);
  if (h > 7) p(x, y + (h >> 1), w, 0.5, frame);
  if (h > 11) {
    p(x, y + (h >> 2), w, 0.5, frame);
    p(x, y + h * 0.75, w, 0.5, frame);
  }
}
/** A door with a round top. */
function door(p, x, y, w, h, col = '#6a3a28') {
  const r = w / 2;
  for (let j = 0; j < h; j += 0.5)
    for (let i = 0; i < w; i += 0.5) {
      const d = Math.hypot(i + 0.25 - r, j + 0.25 - r);
      if (j < r && d > r + 0.2) continue;
      const edge = i < 0.5 || i >= w - 0.5 || (j < r && d > r - 0.6),
        f = i % 3,
        grain = drift(i * 2.2, j / 3);
      p(
        x + i,
        y + j,
        0.5,
        0.5,
        edge
          ? '#1c1018'
          : f < 0.5
            ? blend(col, INK, 0.5)
            : f < 1
              ? blend(col, '#ffb070', 0.26)
              : blend(col, grain > 0.5 ? '#ffb070' : INK, Math.abs(grain - 0.5) * 0.5 + (i > w * 0.7 ? 0.08 : 0)),
      );
    }
  for (const v of [0.35, 0.75]) {
    p(x + 1, y + h * v, w - 3, 1.5, '#2c2834');
    p(x + 1, y + h * v, w - 3, 0.5, '#5c5668');
    for (let i = 2; i < w - 3; i += 3) p(x + i, y + h * v + 0.5, 0.5, 0.5, '#a8a4b8');
  }
  p(x + w - 4, y + h * 0.55, 2, 2.5, '#c08c38');
  p(x + w - 4, y + h * 0.55, 1, 1, '#ffe08a');
  p(x + w - 3.5, y + h * 0.55 + 1, 1, 1, '#4a2e1c');
}
function chimney(p, x, y, w, h) {
  stone(p, x, y, w, h, '#5c4a5c', 4);
  p(x - 1, y, w + 2, 2, '#8a6a6c');
  p(x, y - 1, w, 1, '#1c1424');
  cap(p, x - 1, y, 3);
  cap(p, x + w - 2, y, 3);
}
/** The seats in front of the inn. Nobody has sat there since the snow came, and it lies as thick as a cushion. All of them stand on `y`. */
function bench(p, x, y, w) {
  for (const i of [1, w - 3]) {
    p(x + i, y - 12, 2, 12, '#3a2428');
    p(x + i, y - 12, 0.5, 12, '#7a4c3c');
  }
  beam(p, x, y - 11.5, w, 2);
  beam(p, x, y - 8.5, w, 2);
  p(x, y - 5, w, 5, '#1c1428');
  for (const i of [0.5, w - 2.5]) p(x + i, y - 4, 2, 4, '#5a3a30');
  beam(p, x - 0.5, y - 5, w + 1, 2);
  cap(p, x, y - 11.5, w, 2);
  cap(p, x - 0.5, y - 5, w + 1, 3);
}
function table(p, x, y, w) {
  for (const i of [1.5, w - 3.5]) {
    p(x + i, y - 8, 2, 8, '#4a2e2c');
    p(x + i, y - 8, 0.5, 8, '#8a5c44');
  }
  p(x + 2, y - 4, w - 4, 1, '#3a2428');
  beam(p, x, y - 10, w, 2);
  cap(p, x, y - 10, w, 3);
}
/** A chair beside the table, with its back to the left, or to the right if it is `turned`. */
function chair(p, x, y, turned = false) {
  const at = (i, w) => x + (turned ? 7 - i - w : i);
  p(at(0, 1.5), y - 13, 1.5, 13, '#5a3a30');
  p(at(0, 0.5), y - 13, 0.5, 13, '#8a5c44');
  p(at(5, 1.5), y - 6, 1.5, 6, '#4a2e2c');
  p(at(1, 5), y - 3, 5, 1, '#3a2428');
  beam(p, x, y - 6.5, 7, 1.5);
  cap(p, at(0, 2), y - 13, 2, 1.5);
  cap(p, x, y - 6.5, 7, 2);
}
export function barrel(p, x, y) {
  for (let j = 0; j < 11; j += 0.5) {
    const b = 1.2 * Math.sin(((j + 0.5) / 11.5) * Math.PI);
    for (let i = -Math.round(b * 2) / 2; i < 8 + b - 0.3; i += 0.5) {
      const u = (i + b) / (8 + 2 * b),
        hoop = (j >= 2 && j < 3.5) || (j >= 7.5 && j < 9),
        l = 0.35 + 0.95 * Math.max(0, Math.sin((u * 0.9 + 0.16) * Math.PI) - u * 0.35),
        stave = (i + 20) % 1.5 < 0.5;
      p(
        x + i,
        y + j,
        0.5,
        0.5,
        blend(INK, hoop ? (j % 1.5 < 0.5 ? '#d8deea' : '#8088a0') : stave ? '#6a4030' : '#c08850', Math.min(1, hoop ? l : l * 0.92)),
      );
    }
  }
  p(x, y, 8, 0.5, '#dca468');
  p(x + 0.5, y + 0.5, 7, 0.5, '#5a3428');
}
export function crate(p, x, y, fill) {
  if (fill)
    for (let i = 0; i < 6; i++) {
      const a = x + 1 + i * 2,
        b = y - 1.5 - (i % 2);
      p(a, b, 2, 2.5, blend(fill, INK, 0.25));
      p(a, b, 1.5, 2, fill);
      p(a + 0.5, b, 0.5, 0.5, '#ffe8b8');
      p(a + 1, b - 0.5, 0.5, 0.5, '#4a6a38');
    }
  for (let j = 0; j < 9; j += 0.5)
    for (let i = 0; i < 13; i += 0.5) {
      const d = j % 3,
        n = drift(i / 2, Math.floor(j / 3) * 3 + d + x);
      p(
        x + i,
        y + j,
        0.5,
        0.5,
        d < 0.5 ? '#a87850' : d > 2.4 ? '#2e1a1a' : blend('#6e4834', n > 0.5 ? '#a87850' : '#3a2420', Math.abs(n - 0.5) * 0.8),
      );
    }
  for (const i of [0, 11.5]) {
    p(x + i, y, 1.5, 9, i ? '#4a2e24' : '#8a5c40');
    p(x + i, y, 0.5, 9, i ? '#6a4230' : '#c89060');
    for (const j of [1, 4, 7]) p(x + i + 0.5, y + j, 0.5, 0.5, '#d8c8b8');
  }
  p(x, y + 8.5, 13, 0.5, '#1c1018');
}
/** Bottles standing in the snow-light on a crate, for whoever sells potions. */
export function bottles(p, x, y) {
  crate(p, x, y);
  ['#d84840', '#6ab85a', '#7a68d0', '#d84840'].forEach((c, i) => bottle(p, x + 1 + i * 3, y, 2.5, 4.5, c));
}
/** A glass bottle standing on `y`, with a cork. */
export function bottle(p, x, y, w, h, c) {
  const n = Math.max(1, Math.round(w * 0.8) / 2),
    m = x + (w - n) / 2,
    t = y - h;
  p(m, t - 2, n, 2.5, blend(c, '#e8f0ff', 0.3));
  p(m, t - 3, n, 1, '#c89a68');
  p(m, t - 3, n, 0.5, '#ecd0a0');
  for (let j = 0; j < h; j += 0.5)
    for (let i = j < 0.5 ? 0.5 : 0; i < w - (j < 0.5 ? 0.5 : 0); i += 0.5)
      p(
        x + i,
        t + j,
        0.5,
        0.5,
        j < h * 0.28
          ? blend(c, '#f0f4ff', 0.5)
          : i < 0.5
            ? blend(c, '#ffffff', 0.25)
            : i >= w - 0.5 || j >= h - 0.5
              ? blend(c, INK, 0.45)
              : c,
      );
  p(x + 0.5, t + 1, 0.5, Math.max(1, h * 0.4), '#ffffff');
}
/** How wide the board with the name of a house is, and where its letters begin. A small picture may stand before them. */
export const boardOf = h => {
  const pic = h.pic ? 13 : 0,
    w = tw(h.name) + pic + 9,
    x = Math.round((h.at ?? h.w / 2) - w / 2);
  return { x, w, text: x + 5 + pic };
};
/** The board itself, on the front of the house, without the letters. */
export function nameBoard(p, h) {
  const { x, w } = boardOf(h),
    y = h.board;
  p(x - 1, y - 1, w + 2, 15, INK);
  for (let j = 0; j < 13; j += 0.5)
    for (let i = 0; i < w; i += 0.5) {
      const rim = Math.min(i, w - 0.5 - i, j, 12.5 - j),
        n = drift(i / 5, j * 1.6 + x);
      p(
        x + i,
        y + j,
        0.5,
        0.5,
        rim < 0.5
          ? j < 1 || i < 1
            ? '#dca468'
            : '#54341f'
          : rim < 1
            ? '#8a5c3c'
            : rim < 1.5
              ? j < 2 || i < 2
                ? '#2c1814'
                : '#5c382a'
              : blend('#4a2c22', n > 0.5 ? '#5e3a2c' : '#38201a', Math.abs(n - 0.5) * 1.3),
      );
    }
  for (const i of [x + 1.5, x + w - 2.5]) {
    p(i, y + 6, 1, 1, '#d6dce6');
    p(i + 0.5, y + 6.5, 0.5, 0.5, '#6c7488');
  }
  cap(p, x - 1, y - 1, w + 2, 3);
  if (h.pic)
    finer(SIGNS[h.pic], 2).forEach((r, j) =>
      [...r].forEach((c, i) => {
        if (c !== '.')
          p(
            x + 4 + i / 2,
            y + 2 + j / 2,
            0.5,
            0.5,
            { y: '#ffd860', Y: '#b07828', m: '#d6dce6', M: '#6c7488', r: '#e04848', w: '#fff4d8' }[c],
          );
      }),
    );
}
const SIGNS = {
  bell: ['....yy....', '...yyyY...', '..yyyyyY..', '..ywyyyY..', '..ywyyyY..', '.yyyyyyyY.', '.YYYYYYYY.', '....yY....'],
  anvil: ['..........', 'mmmmmmmm..', '.mmmmmmmm.', '...mmmM...', '....mM....', '...mmMM...', '..mmmMMM..', '..........'],
  flask: ['....YY....', '....mm....', '....mm....', '...mrrm...', '..mrrrrm..', '.mrwrrrrm.', '.mrrrrrrm.', '..mmmmmm..'],
  book: ['..........', '.www..www.', 'wwwwwwwwww', 'wMMwMwMMww', 'wwwwMwwwww', 'wMMwMwMMww', 'wwwwMwwwww', '.rrrrrrrr.'],
};

// ---------- the six buildings, from left to right, and they fill the street. The gap after the school shows the churchyard, and the abbey on its hill. Each is painted on a canvas of its own, so that it can be given a bright edge.
export const BASE = 160;
export const HOUSES = {
  forge: {
    x: 1,
    w: 70,
    h: 78,
    tip: 90,
    name: 'Forge',
    pic: 'anvil',
    at: 28,
    board: 38,
    paint(p) {
      chimney(p, 46, 2, 14, 32);
      stone(p, 4, 40, 62, 38, '#5e5064');
      roof(p, 0, 20, 70, 20, 12, '#5a4a60', 1);
      // the open front, with the hearth inside
      for (let j = 0; j < 27; j += 0.5)
        for (let i = 0; i < 38; i += 0.5) {
          const d = Math.hypot((i - 26) / 24, (j - 17) / 20) + dither(i, j) * 0.18;
          p(9 + i, 51 + j, 0.5, 0.5, d < 0.3 ? '#ffb048' : d < 0.5 ? '#d86428' : d < 0.75 ? '#8a3420' : d < 1.05 ? '#4a1e24' : '#241424');
        }
      beam(p, 7, 48, 42, 4);
      beam(p, 7, 48, 3, 30);
      beam(p, 46, 48, 3, 30);
      stone(p, 28, 66, 17, 12, '#6a4a48', 6);
      p(30, 64, 13, 2, '#fff0a0');
      p(29, 65, 15, 1, '#ff8a28');
      // tools on the wall
      for (const [i, h] of [
        [13, 8],
        [17, 10],
        [21, 7],
      ]) {
        p(i, 55, 1, h, '#8a90a8');
        p(i - 1, 55 + h, 3, 2, '#b8c0d0');
      }
      // the anvil
      p(14, 69, 13, 3, '#8890a8');
      p(12, 69, 3, 1, '#8890a8');
      p(14, 69, 13, 1, '#d6dce6');
      p(17, 72, 7, 2, '#565c74');
      p(15, 74, 11, 4, '#5c3a28');
      p(15, 74, 11, 1, '#8a5c40');
      pane(p, 53, 54, 9, 9, 1);
      cap(p, 52, 64, 11);
      barrel(p, 54, 67);
      cap(p, 54, 67, 8);
    },
  },
  inn: {
    x: 73,
    w: 90,
    h: 104,
    tip: 74,
    name: 'Inn',
    pic: 'bell',
    board: 65,
    paint(p) {
      chimney(p, 10, 4, 10, 26);
      chimney(p, 71, 7, 9, 22);
      roof(p, 0, 16, 90, 32, 15, '#8a4448', 2);
      plaster(p, 3, 48, 84, 24, '#c8a888');
      stone(p, 5, 74, 80, 30, '#7a6474');
      beam(p, 2, 47, 86, 3);
      beam(p, 2, 71, 86, 4);
      for (const x of [2, 9, 23, 64, 78, 85]) beam(p, x, 48, 3, 24);
      // the bay over the door
      plaster(p, 30, 44, 30, 28, '#d8b898');
      gable(p, 27, 23, 36, 22, u => blend('#c8a888', '#3a2840', u * 0.7), '#8a4448');
      beam(p, 29, 44, 32, 3);
      beam(p, 29, 44, 3, 28);
      beam(p, 58, 44, 3, 28);
      beam(p, 44, 28, 2, 16);
      pane(p, 36, 51, 7, 14, 1);
      pane(p, 47, 51, 7, 14, 1);
      pane(p, 14, 54, 7, 11, 1);
      pane(p, 69, 54, 7, 11, 0);
      for (const x of [10, 21, 60, 71]) pane(p, x, 81, 9, 12, 1);
      p(34, 78, 22, 26, '#4a3a48');
      p(34, 78, 22, 1, '#a88478');
      door(p, 37, 81, 16, 23, '#8a3a30');
      p(32, 83, 1, 4, '#ffd860');
      p(31, 82, 3, 1, '#2c2834');
      p(57, 83, 1, 4, '#ffd860');
      p(56, 82, 3, 1, '#2c2834');
      for (const [x, y, w] of [
        [13, 66, 9],
        [68, 66, 9],
        [9, 94, 11],
        [20, 94, 11],
        [59, 94, 11],
        [70, 94, 11],
        [2, 71, 27],
        [61, 71, 27],
        [33, 78, 24],
      ])
        cap(p, x, y, w);
      bench(p, 7, 104, 25);
      chair(p, 58, 104);
      chair(p, 78, 104, true);
      table(p, 65, 104, 13);
    },
  },
  shop: {
    x: 165,
    w: 66,
    h: 74,
    tip: 90,
    name: "Pell's",
    pic: 'flask',
    board: 28,
    paint(p) {
      chimney(p, 44, 1, 8, 18);
      roof(p, 0, 11, 66, 21, 11, '#4a5a68', 1);
      plaster(p, 3, 32, 60, 42, '#b8a890');
      beam(p, 2, 32, 62, 3);
      beam(p, 2, 32, 3, 42);
      beam(p, 61, 32, 3, 42);
      stone(p, 5, 66, 56, 8, '#6a5a6c');
      pane(p, 9, 51, 26, 12, 1);
      door(p, 43, 49, 14, 25, '#3a6a58');
      // what is on the shelf in the window
      for (const [x, c, h] of [
        [11, '#c04848', 5],
        [15, '#5a9a58', 4],
        [19, '#7058b0', 6],
        [24, '#b07830', 4],
        [28, '#58a0c8', 5],
      ])
        p(x, 63 - h, 3, h, blend(c, '#3a1c20', 0.25));
      for (let i = 0; i < 36; i += 0.5) {
        const s = (i >> 2) % 2,
          f = i % 4;
        for (let j = 0; j < 10; j += 0.5)
          p(
            4 + i + j * (i / 36 - 0.5) * 0.5,
            40 + j,
            1,
            0.5,
            blend(
              s ? '#e8dcc0' : '#b83a40',
              f < 0.5 ? '#ffffff' : INK,
              f < 0.5 ? 0.15 : (j > 8 ? 0.3 : j * 0.02 + i / 110) + (f > 3 ? 0.14 : 0),
            ),
          );
      }
      for (let i = 0; i < 36; i += 0.5) {
        const f = (i % 4) - 1.75,
          h = 2.6 * Math.sqrt(Math.max(0.1, 1 - (f / 2.1) ** 2));
        p(2 + i * 1.1, 50, 1, h, blend((i >> 2) % 2 ? '#e8dcc0' : '#b83a40', INK, 0.3));
        p(2 + i * 1.1, 49.5 + h, 1, 0.5, blend('#ffd860', INK, 0.3));
      }
      for (let i = 0; i < 36; i += 0.5) {
        const h = 2 + drift(i / 5, 3) * 3;
        p(4 + i, 39, 0.5, h, i < 12 ? SNOW : '#d2c8e6');
        p(4 + i, 39, 0.5, 0.5, SNOW_LIT);
        p(4 + i, 39 + h, 0.5, 0.5, SNOW_DARK);
      }
      bottles(p, 6, 65);
      crate(p, 21, 65, '#8ab84a');
    },
  },
  school: {
    x: 233,
    w: 62,
    h: 80,
    tip: 76,
    who: 'perpetua',
    name: 'School',
    pic: 'book',
    board: 34,
    paint(p) {
      // a small open turret with the bell that calls the children in
      roof(p, 0, 24, 62, 20, 9, '#4a5478', 0);
      p(25, 12, 12, 13, '#6a4636');
      p(27, 13, 8, 9, '#120c1c');
      p(25, 12, 2, 13, '#a06c50');
      p(35, 12, 2, 13, '#3a2428');
      p(24, 23, 14, 2, '#7a5444');
      p(30, 14, 2, 1, '#e8c880');
      p(29, 15, 4, 4, '#d0983c');
      p(28, 19, 6, 1, '#f0c050');
      p(30, 20, 2, 1, '#6a4a28');
      for (let j = 0; j < 9; j++) {
        p(31 - j, 3 + j, 1 + j * 2, 1, j > 6 ? '#4a5478' : SNOW);
        p(31, 3 + j, 1 + j, 1, j > 6 ? '#2c2c4a' : SNOW);
        p(31 - j, 3 + j, 1, 1, SNOW_LIT);
      }
      p(31, 0, 1, 3, '#f0c050');
      // red brick with pale corners, so that it is unlike every house beside it
      stone(p, 3, 46, 56, 34, '#94483e', 5);
      stone(p, 2, 73, 58, 7, '#7a6a7c', 7);
      for (const x of [2, 56])
        for (let y = 46; y < 73; y += 6) {
          p(x, y, 4, 3, '#c0a8a0');
          p(x + (x < 9 ? 0 : 1), y + 3, 3, 3, '#a08c94');
        }
      for (const x of [9, 44]) {
        p(x - 2, 49, 12, 19, '#c0a8a0');
        pane(p, x, 51, 8, 15, 1);
        p(x, 51, 1, 1, '#c0a8a0');
        p(x + 7, 51, 1, 1, '#c0a8a0');
        cap(p, x - 2, 68, 12);
      }
      // the door stands open, and the light of the room falls out
      p(20, 49, 22, 31, '#c0a8a0');
      p(22, 47, 18, 2, '#c0a8a0');
      cap(p, 21, 47, 20);
      for (let j = 0; j < 29; j += 0.5)
        for (let i = 0; i < 18; i += 0.5) {
          if (j < 3 && (i < 3 - j || i > 14 + j)) continue;
          const d = Math.hypot((i - 9) / 13, (j - 12) / 20) + dither(i, j) * 0.2;
          p(22 + i, 51 + j, 0.5, 0.5, day ? (d < 0.8 ? '#8a5c40' : '#6a4434') : d < 0.45 ? '#ffd070' : d < 0.8 ? '#e09040' : '#a05c34');
        }
      for (const y of [58, 66]) {
        p(23, y, 16, 1, '#6a3c2c');
        for (let i = 0; i < 8; i++)
          p(
            23 + i * 2,
            y - 4 - (i % 3 === 0 ? 1 : 0),
            2,
            4 + (i % 3 === 0 ? 1 : 0),
            ['#8a3a40', '#3a6a58', '#4a4a80', '#a8743c'][(i + y) % 4],
          );
      }
    },
  },
  chapel: {
    x: 345,
    w: 62,
    h: 104,
    tip: 62,
    name: 'Chapel',
    board: 62,
    paint(p) {
      // the bell-cote, then the front
      stone(p, 24, 12, 14, 18, '#7c7088', 5);
      p(28, 17, 6, 10, '#120c1c');
      p(29, 19, 4, 5, '#c08c38');
      p(30, 18, 2, 1, '#f0c050');
      p(29, 23, 4, 1, '#f0d080');
      for (let j = 0; j < 12; j++) p(31 - j * 0.72, j, Math.max(1, j * 1.44), 1, blend('#4a3e60', '#d08068', j % 3 ? 0 : 0.25));
      for (let j = 1; j < 12; j++) {
        p(31 - j * 0.72, j, Math.max(1, j * 1.44), 1, j < 9 || j % 2 ? SNOW : SNOW_DARK);
      }
      p(30, -4 + 4, 2, 1, '#f0c050');
      gable(
        p,
        4,
        28,
        54,
        30,
        (u, j) => blend(noise(Math.floor(u * 10), j >> 2) > 0.5 ? '#86788e' : '#746680', '#2a2040', (j % 5 ? 0 : 0.3) + u * 0.3),
        '#4a4460',
      );
      stone(p, 5, 58, 52, 46, '#7c7088');
      for (const x of [2, 54]) {
        stone(p, x, 64, 6, 40, '#6a5e78', 6);
        p(x, 62, 6, 2, '#a08c98');
        cap(p, x, 62, 6);
      }
      // a round window of coloured glass
      const G = ['#ff8a48', '#58a8f0', '#ffd860', '#c858a8', '#6ad4a0', '#f05858'];
      for (let j = -9; j < 10; j += 0.5)
        for (let i = -9; i < 10; i += 0.5) {
          const d = Math.hypot(i, j);
          if (d > 9.4) continue;
          const a = Math.floor(((Math.atan2(j, i) + Math.PI) / Math.PI) * 4);
          p(
            31 + i,
            48 + j,
            0.5,
            0.5,
            d > 8 ? '#a08c98' : d < 2 ? '#fff4c8' : d > 4.6 && d < 5.6 ? '#2a1c34' : G[(a + (d > 5 ? 2 : 0)) % 6],
          );
        }
      for (const x of [11, 43]) {
        p(x - 1, 77, 10, 22, '#a08c98');
        p(x + 1, 75, 6, 2, '#a08c98');
        for (let j = 0; j < 20; j += 0.5)
          for (let i = 0; i < 8; i += 0.5) {
            if (j < 2 && (i < 2 - j || i > 5 + j)) continue;
            p(
              x + i,
              78 + j,
              0.5,
              0.5,
              i === 3 || (i === 4 && j % 6 === 0) || j % 7 === 6 ? '#2a1c34' : G[(Math.floor(j / 3) + (i > 3 ? 1 : 3)) % 6],
            );
          }
      }
      p(21, 77, 20, 27, '#a08c98');
      p(23, 75, 16, 2, '#a08c98');
      door(p, 23, 78, 16, 26, '#5a3a4c');
      p(30, 83, 2, 9, '#f0c050');
      p(28, 86, 6, 2, '#f0c050');
    },
  },
  gate: {
    x: 408,
    w: 71,
    h: 88,
    tip: 78,
    name: 'Abbey Gate',
    board: 27,
    paint(p, q) {
      for (const x of [2, 50]) {
        stone(p, x, 18, 19, 70, '#6e6078', 7);
        for (let i = 0; i < 4; i++) {
          stone(p, x - 1 + i * 5, 10, 4, 8, '#7a6a82', 6);
          cap(p, x - 1 + i * 5, 11, 4, 3);
        }
        p(x - 1, 17, 21, 2, '#a88878');
        icicles(p, x - 1, 19, 21);
        p(x + 8, 32, 4, 11, '#120c1c');
        p(x + 8, 31, 4, 1, '#a88878');
        p(x - 1, 82, 21, 6, '#564a62');
        cap(p, x - 1, 83, 21);
      }
      stone(p, 21, 26, 29, 62, '#64566e', 7);
      for (let i = 0; i < 4; i++) {
        stone(p, 21 + i * 8, 20, 5, 6, '#7a6a82', 6);
        cap(p, 21 + i * 8, 21, 5, 3);
      }
      // the way through, cut out so that the path behind it can be seen
      for (let j = 0; j < 46; j++)
        for (let i = -13; i < 13; i++)
          if (j > 12 || Math.hypot(i + 0.5, j - 12.5) < 12.5) {
            const rim = Math.abs(i + 0.5) > 10.4 || (j < 13 && Math.hypot(i + 0.5, j - 12.5) > 10);
            if (rim) p(36 + i, 42 + j, 1, 1, j % 5 && (i + j) % 4 ? '#9a8494' : '#6a5a70');
            else q.clearRect(36 + i, 42 + j, 1, 1);
          }
      for (let i = -8; i < 9; i += 4) {
        p(36 + i, 44 + Math.abs(i) * 0.5, 1, 7 - Math.abs(i) * 0.2, '#2c2834');
        p(36 + i, 51 + Math.abs(i) * 0.3, 1, 2, '#8088a0');
      }
      for (const x of [18, 51]) {
        p(x, 58, 3, 2, '#2c2834');
        p(x + 1, 58, 1, 8, '#5c3a28');
      }
    },
  },
};

/** The people whose work is out of doors. Everybody else is found in a building. */
export const PERSONS = {
  odile: { x: 270, y: 197, n: 'Odile Marrick', d: 'The reeve of Vessen. She sent for help, and can say what has happened.' },
  edda: { x: 321, y: 161, n: 'Edda Harrow', d: 'The gravedigger. She has had to fill in the same graves four times.' },
};
export const PLACES = {
  forge: { n: "Bastien's forge", d: 'Weapons and armour to buy or improve, and sometimes a magic ring.' },
  inn: { n: 'The inn', d: 'Hire companions, or sleep for a little gold to have spells and arrows again.' },
  shop: { n: "Pell's shop", d: 'Potions of every kind, and camping gear.' },
  school: { n: 'The schoolhouse', d: 'Miss CJ knows the old stories, and teaches magic.' },
  chapel: { n: 'The chapel', d: 'Brother Anselm heals the wounded, and gives a blessing for the next fight.' },
  gate: { n: 'The abbey gate', d: 'The way up to the abbey, and down into the halls beneath it.' },
  abbey: { n: 'The Abbey of Saint Orrin', d: 'The ringing comes from below it. Use the gate on the right.' },
  board: { n: 'The notice board', d: 'What Vessen has to say. It changes with what happens below.' },
  yard: { n: 'The churchyard', d: 'Vessen buries its dead here. Edda Harrow looks after it.' },
};

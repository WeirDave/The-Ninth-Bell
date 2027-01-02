// The Abbey of Saint Orrin from close by, for the story before the game: the west front with its stained glass, a path up to it, and snow. It is a picture of its
// own and not the one on the hill behind the town. Painted once for each of the two nights it shows: `awake` with candles behind the glass, and dark after that.
import { g, W, rect } from './draw.js';
import { blend } from './shade.js';
import { motion, pulse } from './motion.js';
import { once, noise, drift, dither, glow, byDay } from './street.js';
import { snowfall } from './town.js';

/** How high the picture is. The letter lies over the foot of it. */
const TALL = 248;
/** Where the walls stand on the ground, and the middle of the west front. Everything is painted `DOWN` lower than it is counted, so that the spire has room. */
const FOOT = 130,
  MID = 240,
  DOWN = 13,
  ROSE = { x: MID, y: 67, r: 17 };
/** Places in the finished picture: the bells, the round window, the door, the lanterns, and the ground before the steps. */
const SPOTS = { bells: [173, 46 + DOWN], rose: [MID, 67 + DOWN], door: [MID, 120 + DOWN], ground: FOOT + DOWN };
const RUBY = '#d02c3c',
  BLUE = '#2c62dc',
  GOLDEN = '#f4b838',
  GREEN = '#2ca468',
  SKY = '#58b4ec',
  WINE = '#8c2c98',
  CREAM = '#fff0c0',
  LEAD = '#14101e';
const SNOWY = '#dfe6f8',
  LIT = '#f8faff';
/** The ground in front of the abbey: nearly level at the walls, and lower at both sides. */
const ground = x => FOOT + ((x - MID) / 150) ** 2 * 5 + Math.sin(x / 31) * 1.2;
/** The path: its middle and half its width at the height `y`. It swings out further the nearer it comes. */
function pathAt(y) {
  const k = Math.max(0, (y - FOOT) / 62);
  return { x: MID + Math.sin(k * 8.6) * (26 + 44 * k), r: 3.5 + 13 * k ** 1.1 };
}

/** The dark plains of the moon as they are seen from the north, as [x, y, half the width, half the height]. */
const SEAS = [
  [-4.6, -5.4, 3.9, 3.4],
  [-8.3, 0.4, 3, 4.6],
  [-4.6, 4.9, 3.2, 2.3],
  [-7.8, 5.6, 1.4, 1.3],
  [2.4, -5.2, 2.6, 2.2],
  [5, -1.8, 3, 2.4],
  [8, 1.2, 1.8, 2.5],
  [5.4, 2.8, 1.5, 1.6],
  [9.6, -4.4, 1.3, 1.6],
  [-1.2, -10, 5, 0.8],
];
/** The full moon at a place, `d` from its middle: bright highlands, grey plains, and one young crater with its rays. */
function moon(x, y, d) {
  const u = x + (drift(x / 1.7 + 40, y / 1.7) - 0.5) * 2.2,
    v = y + (drift(x / 1.7, y / 1.7 + 40) - 0.5) * 2.2,
    sea = Math.max(...SEAS.map(([a, b, w, h]) => 1 - Math.hypot((u - a) / w, (v - b) / h))),
    a = Math.hypot(x + 1.4, y - 9.2),
    ray = Math.cos(Math.atan2(y - 9.2, x + 1.4) * 7) > 0.82 && a < 7.5;
  let c = blend('#fff8e2', '#dcd8d4', drift(x / 2.2 + 9, y / 2.2 + 9) * 0.8);
  if (sea > 0) c = blend(c, '#a3a8c0', Math.min(1, sea * 3.2) * 0.8);
  if (ray) c = blend(c, '#fffdf0', 0.5 * (1 - a / 7.5));
  if (a < 1) c = a < 0.5 ? '#c4c4cc' : '#fffdf0';
  return blend(c, '#8f9ac4', Math.max(0, (d - 10.5) / 2.6) * 0.45);
}
/** Hills, and a wood in front of them, with the colours of the hills, the snow on them, two kinds of pines and the snow on those. */
function woods(p, [far, snow, pine, other, bough]) {
  for (let x = 0; x < W; x += 0.5) {
    const a = 108 + Math.sin(x / 47 + 2) * 8 + Math.sin(x / 17) * 2;
    p(x, a, 0.5, 60, far);
    p(x, a, 0.5, 1 + drift(x / 5, 3) * 3, snow);
  }
  for (let i = 0; i < 260; i++) {
    const x = noise(i, 4) * W,
      h = 8 + noise(i, 7) * 15,
      b = 126 + noise(i, 6) * 7;
    for (let j = 0; j < h; j += 0.5) {
      const w = 0.5 + ((j % 2.5) + j) * 0.34;
      p(x - w / 2, b - h + j, w, 0.5, noise(i, 5) > 0.5 ? pine : other);
      if (j % 2.5 < 1 && j > 0.5) p(x, b - h + j, w / 2, 0.5, bough);
    }
  }
}

/** The sky over the abbey, and with `late` over the town, where it is a little later and darker. */
function sky(p, awake, late = 0) {
  const S = awake
    ? ['#0b1030', '#14204c', '#24386c', '#48568c', '#8c7ca0', '#d0a09c']
    : ['#060818', '#0a1028', '#101a3a', '#1a2850', '#2a3a66', '#40507c'];
  for (let y = -DOWN; y < 150; y += 0.5)
    for (let x = 0; x < W; x += 0.5) {
      const v = Math.max(0, Math.min(4.99, Math.round(((y + DOWN) / 155 + dither(x, y) * 0.07) * 30) / 6)),
        i = Math.floor(v);
      p(x, y, 0.5, 0.5, blend(blend(S[i], S[i + 1], v - i), '#080b22', late));
    }
  for (let i = 0; i < 130; i++)
    p(noise(i, 1) * W, noise(i, 2) * 105 - DOWN, i % 9 ? 0.5 : 1, i % 9 ? 0.5 : 1, i % 4 ? '#8c9cd0' : '#fff4dc');
  // the moon and the light around it
  for (let y = -44; y < 44; y += 0.5)
    for (let x = -44; x < 44; x += 0.5) {
      const d = Math.hypot(x + 0.25, y + 0.25);
      if (d < 13.1) p(394 + x, 24 + y, 0.5, 0.5, moon(x + 0.25, y + 0.25, d));
      else if (d < 44) {
        // in steps with a soft edge, and as a veil, so that the sky and its stars are seen through it
        const a = Math.round(Math.max(0, ((1 - d / 44) ** 1.7 + dither(x, y) * 0.05) * 20)) / 20;
        if (a > 0)
          p(
            394 + x,
            24 + y,
            0.5,
            0.5,
            (awake ? '#7c90d4' : '#3c5090') +
              Math.round(a * 200)
                .toString(16)
                .padStart(2, '0'),
          );
      }
    }
  woods(p, awake ? ['#5c6898', '#a8b0d4', '#1c2648', '#263258', '#8494c0'] : ['#222f58', '#485a8c', '#0e1630', '#141e3c', '#34446e']);
}

/** Courses of stone. The moon is at the right, so the light falls from there. */
function masonry(p, x, y, w, h, awake, from = 0.25, slope = null) {
  const wall = awake ? '#525a80' : '#2c365c',
    dark = awake ? '#262c4c' : '#131a34',
    light = awake ? '#98a4c8' : '#5a6a98';
  for (let j = 0; j < h; j += 0.5)
    for (let i = 0; i < w; i += 0.5) {
      if (slope && !slope(i, j)) continue;
      const row = Math.floor(j / 4),
        o = i + x + (row % 2) * 3.5,
        k = Math.floor(o / 7),
        n = noise(k, row + Math.round(y)),
        u = i / w;
      let c = blend(wall, n > 0.5 ? '#6c7296' : '#3a4066', Math.abs(n - 0.5) * (awake ? 0.9 : 0.35));
      if (j % 4 < 0.5 || o % 7 < 0.5) c = blend(c, dark, 0.6);
      else if (j % 4 < 1) c = blend(c, light, 0.22);
      c = blend(c, u < from ? dark : light, u < from ? 0.5 * (1 - u / from) + 0.1 : u > 0.9 ? 0.5 : 0.08);
      if (drift((x + i) / 9, (y + j) / 7) > 0.68) c = blend(c, dark, 0.25);
      p(x + i, y + j, 0.5, 0.5, c);
    }
}
/** Snow on an edge. */
function ledge(p, x, y, w, h = 2) {
  for (let i = 0; i < w; i += 0.5) {
    const up = h * Math.min(1, 0.5 + Math.min(i + 0.5, w - i) * 0.4) - drift((x + i) / 3, y) * 0.9;
    p(x + i, y - up, 0.5, up + 0.5, SNOWY);
    p(x + i, y - up, 0.5, 0.5, LIT);
    p(x + i, y + 0.5, 0.5, 0.5 + drift((x + i) / 1.7, y + 4) * 1.5, '#a4b0d8');
  }
}
/** A moulding that runs along a wall, with snow on it. */
function band(p, x, y, w, awake) {
  p(x, y, w, 2, awake ? '#7c86ac' : '#465482');
  p(x, y + 2, w, 1, awake ? '#1e2442' : '#0e142c');
  ledge(p, x, y, w, 1.5);
}
/** The colour of a piece of glass with light behind it, or without. */
const lamp = (c, n, awake, near) => {
  // By day there is more light outside than behind the glass.
  if (byDay()) return blend(c, '#1c2444', 0.42 - n * 0.14);
  const v = awake
    ? blend(blend(c, '#2a1030', 0.28 - near * 0.28), CREAM, Math.max(0, near * 0.42 + n * 0.24 - 0.14))
    : blend(c, '#10142c', 0.76 - n * 0.12);
  return v;
};
/** How wide a pointed arch is at `j` under its top, for an opening `w` wide. */
const arch = (w, j) => {
  const rise = w * 0.95;
  return j >= rise ? w / 2 : (w / 2) * Math.sqrt(Math.max(0, 1 - ((rise - j) / rise) ** 2)) * (0.86 + 0.14 * (j / rise));
};
/** A tall window: a border of small panes, and inside it somebody in a robe with a halo, in pieces held by lead. */
function lancet(p, x, y, w, h, awake, robe, back) {
  const m = x + w / 2;
  for (let j = -1.5; j < h + 1; j += 0.5) {
    const a = arch(w + 3, j + 1.5);
    p(m - a, y + j, a * 2, 0.5, awake ? '#8c96bc' : '#4a5888');
    p(m - a, y + j, 1, 0.5, awake ? '#343c60' : '#1a2242');
  }
  for (let j = 0; j < h; j += 0.5) {
    const a = arch(w, j);
    for (let i = -a; i < a; i += 0.5) {
      const edge = a - Math.abs(i + 0.25),
        v = (j - h * 0.24) / (h * 0.68),
        head = Math.hypot(i + 0.25, j - h * 0.3),
        body = j > h * 0.37 && j < h * 0.9 && Math.abs(i + 0.25) < w * (0.13 + 0.17 * v);
      let c, lead;
      if (edge < 1.5) {
        c = [RUBY, GOLDEN, BLUE][Math.floor(j / 2.5) % 3];
        lead = j % 2.5 < 0.5 || (edge > 1 && edge <= 1.5);
      } else if (head < w * 0.11) c = '#f8d4a8';
      else if (head < w * 0.25) {
        c = GOLDEN;
        lead = head > w * 0.21;
      } else if (body) {
        c = Math.abs(i + 0.25) < 0.8 ? CREAM : robe;
        lead = (j + Math.abs(i)) % 6 < 0.5;
      } else {
        c = noise(Math.floor((i + 30) / 2.5), Math.floor(j / 3.5)) > 0.62 ? SKY : j > h * 0.9 ? GREEN : back;
        lead = (i + 30) % 2.5 < 0.5 || j % 3.5 < 0.5;
      }
      const n = noise(Math.floor((i + 40) / 1.5), Math.floor(j / 2) + x);
      p(m + i, y + j, 0.5, 0.5, lead ? LEAD : lamp(c, n, awake, 0.75 - Math.abs(i) / w - Math.abs(j - h * 0.45) / h / 2));
    }
  }
  ledge(p, x - 2, y + h + 1, w + 4, 1.5);
}
/** The round window: a star in the middle, twelve petals, and a ring of small lights. */
function rose(p, awake) {
  const { x, y, r } = ROSE;
  for (let j = -r - 4; j < r + 4; j += 0.5)
    for (let i = -r - 4; i < r + 4; i += 0.5) {
      const d = Math.hypot(i + 0.25, j + 0.25) / r,
        a = (Math.atan2(j + 0.25, i + 0.25) / Math.PI / 2 + 1.25) % 1;
      if (d > 1.22) continue;
      let c;
      if (d > 1) {
        const up = (i - j) / r / 2.6;
        c = blend(awake ? '#7a84ac' : '#3c4a78', up > 0 ? '#c8d0ec' : '#1c2240', Math.min(0.7, Math.abs(up)) * (awake ? 1 : 0.7));
        if (d < 1.05 || d > 1.18 || (a * 36) % 1 < 0.1) c = '#1e2442';
      } else {
        const petal = (a * 12 + 0.5) % 1,
          k = Math.floor(a * 12 + 0.5) % 12,
          n = noise(Math.floor(a * 48), Math.floor(d * 9));
        let q, lead;
        if (d < 0.2) {
          q = Math.cos(a * Math.PI * 12) * 0.06 + 0.11 > d ? CREAM : GOLDEN;
          lead = d > 0.17;
        } else if (d < 0.68) {
          // A petal is narrow at the middle and round at its end.
          const u = (d - 0.2) / 0.48,
            wide = 0.46 * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.62) / 0.38) ** 2)),
            off = Math.abs(petal - 0.5);
          if (off < wide) {
            q = off < wide * 0.42 && u > 0.3 ? (k % 2 ? GOLDEN : SKY) : k % 2 ? RUBY : BLUE;
            lead = Math.abs(off - wide * 0.42) < 0.035 && u > 0.3;
          } else {
            q = GREEN;
            lead = off - wide < 0.05;
          }
          lead ||= d > 0.655;
        } else {
          const ring = (a * 24) % 1,
            far = Math.hypot((ring - 0.5) * d * 0.26 * 1.6, d - 0.835);
          q = far < 0.1 ? [GOLDEN, RUBY, CREAM, WINE][Math.floor(a * 24) % 4] : BLUE;
          lead = Math.abs(far - 0.11) < 0.018 || d > 0.97 || ring < 0.06;
        }
        c = lead ? LEAD : lamp(q, n, awake, 0.95 - d * 0.6);
      }
      p(x + i, y + j, 0.5, 0.5, c);
    }
}
/** A steep roof or a spire with snow in the slates: `a` is half its width at the foot. */
function spire(p, x, top, foot, a, awake) {
  for (let j = 0; j < foot - top; j += 0.5) {
    const w = (a * j) / (foot - top);
    for (let i = -w; i < w; i += 0.5) {
      const white = drift(i / 3 + 20, (top + j) / 3) + (i < 0 ? 0 : 0.18) + (j % 3) / 14 > 0.5;
      p(
        x + i,
        top + j,
        0.5,
        0.5,
        white
          ? i > w * 0.1
            ? SNOWY
            : '#9ca8d0'
          : j % 3 < 0.5
            ? '#141a34'
            : i > 0
              ? awake
                ? '#4c5480'
                : '#2c3864'
              : awake
                ? '#2c3458'
                : '#18203e',
      );
    }
  }
  p(x - 0.5, top - 7, 1, 8, '#8c98c0');
  p(x - 2.5, top - 5, 5, 1, '#8c98c0');
  ledge(p, x - 2.5, top - 5, 5, 0.5);
}
/** A buttress in steps, with snow on each of them. */
function buttress(p, x, y, w, awake) {
  const h = FOOT + 4 - y;
  masonry(p, x, y, w, h, awake, 0.4);
  masonry(p, x - 1, y + h * 0.4, w + 2, h * 0.6, awake, 0.4);
  ledge(p, x - 1, y + h * 0.4, w + 2, 1.5);
  spire(p, x + w / 2, y - 12, y, w / 2 + 0.5, awake);
}
function tree(p, x, y, size, seed, dark) {
  const limb = (a, b, len, dir, w, n) => {
    for (let k = 0; k < len; k += 0.5) {
      a += Math.cos(dir) * 0.5;
      b += Math.sin(dir) * 0.5;
      dir += (noise(seed + n * 7, k) - 0.5) * 0.16;
      const t = Math.max(0.5, w * (1 - (k / len) * 0.5));
      p(a - t / 2, b, t, 0.5, dark);
      if (Math.abs(Math.cos(dir)) > 0.4) p(a - t / 2, b - 0.5, t, 0.5, SNOWY);
      else p(a + t / 2 - 0.5, b, 0.5, 0.5, '#6878a4');
    }
    if (len > 5)
      for (const q of [-1, 1, 0.2])
        if (noise(seed + n, q + 3) > 0.12)
          limb(a, b, len * (0.55 + noise(n, q + seed) * 0.2), dir + q * (0.45 + noise(seed, n + q) * 0.35), w * 0.55, n * 3 + q + 2);
  };
  limb(x, y, size, -Math.PI / 2, size / 7, 1);
}

function building(p, awake) {
  // a low wing at the left, with a roof full of snow and two small windows
  masonry(p, 84, 100, 72, 34, awake, 0.1);
  for (let j = 0; j < 17; j += 0.5)
    for (let i = -j * 0.4; i < 72; i += 0.5) {
      const bare = drift(i / 6, j / 3) > 0.74 - j / 90;
      p(
        85 + i,
        84 + j,
        0.5,
        0.5,
        bare ? (j % 2.5 < 0.5 ? '#141a34' : '#343c62') : blend(SNOWY, '#8494c4', drift(i / 9, j / 4) * 0.6 + (awake ? 0.05 : 0.35)),
      );
    }
  for (const x of [98, 116, 134]) lancet(p, x, 109, 6, 14, awake, x === 116 ? RUBY : GREEN, BLUE);
  // what is left of the nave, at the right: high empty windows with the sky behind them
  const wrecked = x => 46 + ((x - 320) / 118) * 62 + drift(x / 7, 3) * 15 + drift(x / 2, 8) * 4;
  for (let x = 318; x < 440; x += 0.5) {
    const top = Math.round(wrecked(x) * 2) / 2,
      at = (x - 326) % 27;
    if (top > FOOT + 3) continue;
    masonry(p, x, top, 0.5, FOOT + 5 - top, awake, 0);
    if (at > 4 && at < 20 && x > 326) {
      const a = Math.abs(at - 12) / 8,
        y = 78 + 16 * (1 - Math.sqrt(Math.max(0, 1 - a * a)));
      for (let j = Math.max(y, top + 3); j < 118; j += 0.5) {
        const bar = Math.abs(at - 12) < 0.75 || (j > 97 && j < 98.5);
        p(
          x,
          j,
          0.5,
          0.5,
          bar ? (awake ? '#6c769c' : '#38466f') : blend(awake ? '#8c7ca0' : '#1e2c56', awake ? '#48568c' : '#101a3a', (118 - j) / 40),
        );
      }
      p(x, 117, 0.5, 1.5, SNOWY);
    }
    p(x, top - 1.5, 0.5, 2, SNOWY);
    p(x, top - 1.5, 0.5, 0.5, LIT);
  }
  // the gable, and the front under it
  masonry(p, 200, 22, 80, 28, awake, 0.1, (i, j) => Math.abs(i - 40) < j * 1.42);
  masonry(p, 198, 49, 84, FOOT + 4 - 49, awake, 0.06);
  for (let j = 0; j < 29; j += 0.5) {
    p(MID - j * 1.42 - 2, 20 + j, 3.5, 2, '#a8b4dc');
    p(MID + j * 1.42 - 1.5, 20 + j, 3.5, 2, LIT);
  }
  p(MID - 0.75, 10, 1.5, 11, '#98a4cc');
  p(MID - 3.5, 13, 7, 1.5, '#98a4cc');
  ledge(p, MID - 3.5, 13, 7, 1);
  for (const x of [-12, 0, 12]) {
    const y = x ? 38 : 31;
    for (let j = 0; j < 8; j += 0.5)
      p(MID + x - arch(4, j), y + j, arch(4, j) * 2, 0.5, byDay() ? '#242c4c' : awake ? '#f4b848' : '#0c1024');
  }
  band(p, 197, 47, 86, awake);
  rose(p, awake);
  band(p, 197, 88, 86, awake);
  lancet(p, 204, 94, 11, 29, awake, RUBY, BLUE);
  lancet(p, 265, 94, 11, 29, awake, BLUE, WINE);
  // the door, in four arches one inside the other
  for (let q = 0; q < 5; q++) {
    const w = 31 - q * 4.5,
      h = 37 - q * 3;
    for (let j = 0; j < h; j += 0.5) {
      const a = arch(w, j);
      p(
        MID - a,
        FOOT + 2 - h + j,
        a * 2,
        0.5,
        q === 4 ? '#3c2014' : q % 2 ? (awake ? '#353c60' : '#182040') : (j * 1.1 + q) % 3 < 0.5 ? '#2a3052' : awake ? '#8c96bc' : '#48568a',
      );
    }
  }
  for (let j = 0; j < 25; j += 0.5) {
    const a = arch(13, j) - 0.5;
    for (let i = -a; i < a; i += 0.5) {
      const y = FOOT - 23 + j;
      p(
        MID + i,
        y,
        0.5,
        0.5,
        Math.abs(i + 0.25) < 0.5
          ? awake
            ? '#ffd880'
            : '#0a0c18'
          : (i + 20) % 2 < 0.5
            ? '#2c170e'
            : j > 7 && j % 8 < 1.5
              ? '#1c1a24'
              : awake
                ? '#7c4826'
                : '#2e2028',
      );
    }
  }
  for (let j = 0; j < 3; j++) {
    p(MID - 15 - j * 2, FOOT + 1 + j * 1.5, 30 + j * 4, 1.5, awake ? '#8490b8' : '#45538a');
    ledge(p, MID - 15 - j * 2, FOOT + 1 + j * 1.5, 30 + j * 4, 0.5);
  }
  // the tower of the eight bells
  masonry(p, 150, 26, 46, FOOT + 6 - 26, awake, 0.3);
  for (const x of [157, 176]) {
    for (let j = -1; j < 27; j += 0.5) {
      const a = arch(13, j + 1),
        b = arch(10, j);
      p(x + 6 - a, 32 + j, a * 2, 0.5, awake ? '#8c96bc' : '#4a5888');
      if (j >= 0) p(x + 6 - b, 32 + j, b * 2, 0.5, awake ? '#1a1834' : '#080a18');
    }
    for (let j = 0; j < 10; j += 0.5) {
      const a = 1.5 + (j / 10) ** 2 * 2.6 + (j > 1 ? 0.5 : 0);
      for (let i = -a; i < a; i += 0.5)
        p(
          x + 6 + i,
          42 + j,
          0.5,
          0.5,
          awake ? blend('#6c4420', '#f8d070', (i + a) / (a * 2)) : blend('#241c20', '#5c5448', (i + a) / (a * 2)),
        );
    }
    p(x + 5.5, 52, 1, 1.5, '#30221c');
    p(x + 1.5, 40.5, 9, 1, '#4a3222');
    for (const y of [55, 57.5]) p(x + 1, y, 10, 1, awake ? '#5c668e' : '#2a3660');
    ledge(p, x - 1, 60, 14, 1.5);
  }
  band(p, 148, 63, 50, awake);
  lancet(p, 167, 72, 12, 36, awake, GOLDEN, BLUE);
  band(p, 148, 114, 50, awake);
  band(p, 147, 24, 52, awake);
  spire(p, 173, -4, 23, 23, awake);
  for (const x of [150, 196]) spire(p, x, 11, 24, 4, awake);
  // the other tower, which has fallen down to half of its height
  const broken = i => 9 + drift(i / 6, 2) * 24 + drift(i / 2, 6) * 5 - i * 0.16;
  for (let i = 0; i < 38; i += 0.5) {
    const top = Math.round((44 + broken(i)) * 2) / 2;
    masonry(p, 284 + i, top, 0.5, FOOT + 6 - top, awake, 0);
    p(284 + i, top - 2, 0.5, 2.5, SNOWY);
    p(284 + i, top - 2, 0.5, 0.5, LIT);
  }
  lancet(p, 297, 80, 12, 32, awake, GREEN, RUBY);
  band(p, 283, 118, 41, awake);
  for (const [x, y] of [
    [145, 74],
    [194, 64],
    [279, 64],
    [319, 84],
  ])
    buttress(p, x, y, 6, awake);
}

/** The posts with the lanterns, one on each side of the door. */
const GATE = [
  [190, 148],
  [290, 148],
];
/** The flames of the lanterns in the finished picture. */
const LANTERNS = GATE.map(([x, y]) => [x, y - 20 + DOWN]);
const graves = [
  [70, 146, 9],
  [98, 153, 10],
  [122, 145, 8],
  [150, 157, 11],
  [172, 151, 8],
  [322, 153, 9],
  [352, 144, 8],
  [374, 156, 12],
  [404, 147, 9],
  [438, 158, 12],
];
/** Everything from the walls to the front. Without the path, nobody has walked there since the snow. */
function foreground(p, awake) {
  for (let x = 0; x < W; x += 0.5) {
    const y0 = Math.round(ground(x) * 2) / 2;
    for (let y = y0; y < TALL; y += 0.5) {
      const deep = y - y0,
        // Long low waves, lit on the side of the moon.
        wave = drift(x / 70 + 3, (y + Math.sin(x / 40) * 4) / (7 + deep / 12)),
        n = wave * 0.62 + drift(x / 16, y / 3) * 0.12 + deep / 420 + dither(x, y) * 0.07;
      let c = blend(
        awake ? '#e4ecfc' : '#8c9ccc',
        awake ? '#6c80b8' : '#2c3c70',
        Math.round(Math.max(0, Math.min(1, n * 1.1 - 0.05)) * 12) / 12,
      );
      if (deep < 1) c = awake ? LIT : '#a8b4dc';
      // what shines through the glass lies on the snow in its colours
      if (awake && deep > 1 && deep < 30) {
        const hit = [
          [MID, 15, '#ffc060', 0.9],
          [209, 8, RUBY, 0.75],
          [271, 8, '#4c80ff', 0.75],
          [173, 9, GOLDEN, 0.7],
          [303, 9, GREEN, 0.65],
        ];
        for (const [a, w, col, s] of hit) {
          const u = Math.abs(x - a - (a - MID) * deep * 0.012) / (w + deep * 0.5);
          if (u < 1) c = blend(c, col, Math.round((1 - u) * (1 - deep / 30) * s * 8 + dither(x, y) * 0.8) / 8);
        }
      }
      const q = pathAt(y),
        d = (x - q.x) / q.r;
      if (y > FOOT + 5 && Math.abs(d) < 1.25) {
        const s = noise(Math.floor((x - q.x) / (2 + deep / 16) + (Math.floor(y / 2) % 2) * 0.5), Math.floor(y / 2)),
          r = Math.abs(d) + drift(x / 4, y / 3) * 0.3;
        if (awake) {
          if (r < 1) c = blend(s > 0.45 ? '#7c7e9c' : '#5c6084', '#c0cae8', s > 0.8 ? 0.8 : drift(x / 5, y / 3) * 0.55);
          else if (r < 1.14) c = d < 0 ? '#8494c4' : LIT;
        } else if (r < 1.05) c = blend(c, '#5c6ca4', 0.3);
      }
      p(x, y, 0.5, 0.5, c);
    }
  }
  for (const [i, [x, y, h]] of graves.entries()) {
    const w = h * 0.72;
    p(x - w / 2 - 5, y - 0.5, w + 5, 1.5, awake ? '#5c70a8' : '#1e2c5a');
    if (i % 3 === 1) {
      p(x - 1, y - h, 2, h, awake ? '#5c668c' : '#2c385e');
      p(x - 3.5, y - h * 0.72, 7, 2, awake ? '#5c668c' : '#2c385e');
      p(x + 0.5, y - h, 0.5, h, '#a4b0d4');
      ledge(p, x - 3.5, y - h * 0.72, 7, 1);
      ledge(p, x - 1, y - h, 2, 1);
    } else {
      for (let j = 0; j < h; j += 0.5) {
        const a = j < w / 2 ? Math.sqrt((w / 2) ** 2 - (w / 2 - j) ** 2) : w / 2;
        p(x - a, y - h + j, a * 2, 0.5, awake ? '#5c668c' : '#2c385e');
        p(x + a - 1, y - h + j, 1, 0.5, awake ? '#a4b0d4' : '#56669a');
        if (j < 2) p(x - a, y - h + j - 1, a * 2, 1, LIT);
      }
      p(x - 1.5, y - h * 0.55, 3, 0.5, '#262c4c');
      p(x - 1.5, y - h * 0.38, 3, 0.5, '#262c4c');
    }
    ledge(p, x - w / 2 - 1, y + 1, w + 2, 2);
  }
  // the posts before the door, each with its lantern
  for (const [x, y] of GATE) {
    masonry(p, x - 3.5, y - 14, 7, 14, awake, 0.45);
    p(x - 5.5, y - 16, 11, 2.5, awake ? '#8490b8' : '#45538a');
    ledge(p, x - 6, y + 1, 12, 3);
    // a lantern on top of it, with snow on its lid
    p(x - 3, y - 24, 6, 8, '#1a1a2c');
    p(x - 2, y - 23, 4, 6, awake ? '#ffc860' : '#2c3458');
    p(x - 1, y - 21.5, 2, 4, awake ? '#fff4c8' : '#2c3458');
    ledge(p, x - 4, y - 24, 8, 2);
    ledge(p, x - 5.5, y - 16, 2.5, 1);
    ledge(p, x + 3, y - 16, 2.5, 1);
  }
  tree(p, 38, 168, 21, 3, awake ? '#1c2038' : '#0c1020');
  tree(p, 452, 172, 23, 8, awake ? '#1c2038' : '#0c1020');
  tree(p, 416, 142, 11, 14, awake ? '#262c48' : '#121830');
}

/** The whole picture, `awake` while the eight bells still ring. */
const abbey = awake =>
  once('abbey' + awake, W, TALL, p0 => {
    const p = (x, y, w, h, c) => p0(x, y + DOWN, w, h, c);
    sky(p, awake);
    building(p, awake);
    foreground(p, awake);
  });

/** A ring of dots, `flat` times as high as it is wide. */
function ring(x, y, r, flat, c, a, odd) {
  for (let i = odd % 2; i < 90; i += 2) {
    const q = (i * Math.PI) / 45;
    rect(x + Math.cos(q) * r, y + Math.sin(q) * r * flat, 1, 1, c, a);
  }
}
/** The abbey as it has always been. Its eight bells ring once, `ms` ago, and the sound goes all the way out and is gone. */
export function drawAwake(t, ms) {
  g.drawImage(abbey(true), 0, 0);
  const f = motion.on ? pulse(t / 300) * 0.06 : 0;
  glow(...SPOTS.rose, 34, '#ffb060', 0.28 + f);
  glow(...SPOTS.door, 24, '#ffa040', 0.35 + f);
  for (const [x, y] of LANTERNS) glow(x, y, 20, '#ffa840', 0.6 + f);
  if (motion.on)
    for (let i = 0; i < 3; i++) {
      const k = (ms - i * 240) / 2600;
      if (k > 0 && k < 1) ring(...SPOTS.bells, 10 + (1 - (1 - k) ** 1.6) * 250, 0.8, '#ffe0a0', (1 - k) * 0.85, i);
    }
  snowfall(t, 0.8, 0.1, TALL);
}
/**
 * The same night without a light and without a path. `ms` is how long ago the ninth bell rang for the first time: the light of it comes up from far down under
 * the snow, and the snow jumps. After that only a faint light stays there.
 */
export function drawSilent(t, ms) {
  g.drawImage(abbey(false), 0, 0);
  const k = motion.on ? Math.max(0, ms) / 3200 : 1,
    swell = k < 1 ? Math.sin(Math.PI * Math.min(1, k * 1.15) ** 0.45) : 0,
    y = SPOTS.ground + 24;
  glow(MID, y, 62, '#8040e0', 0.3 + 0.7 * swell);
  glow(MID, y, 30, '#c080ff', 0.25 + 0.75 * swell);
  if (k < 1) {
    for (let i = 0; i < 3; i++) {
      const q = (ms - i * 260) / 2400;
      // Only as far as the snow reaches: the sound is in the ground.
      if (q > 0 && q < 1) ring(MID, y + q * 12, 10 + q * 200, 0.17, '#9048f0', (1 - q) * 0.9, i);
    }
    // Loose snow is thrown up by the stroke and falls back.
    for (let i = 0; i < 90; i++) {
      const x = MID + (noise(i, 31) - 0.5) * 330,
        d = Math.abs(x - MID) / 165,
        u = (ms - 120 - d * 420) / (420 + noise(i, 32) * 380);
      if (u > 0 && u < 1)
        rect(
          x + (noise(i, 33) - 0.5) * 8 * u,
          SPOTS.ground + 6 + noise(i, 35) * 34 - 4 * u * (1 - u) * (1 - d * 0.7) * (5 + noise(i, 34) * 15),
          1,
          1,
          '#ffffff',
        );
    }
  }
  snowfall(t, 1.5, 0.15, TALL);
}

/** The evening behind the town, with the moon over the chapel. */
export const nightfall = p => sky((x, y, w, h, c) => p(x, y + 16, w, h, c), true, 0.3);
/** A clear winter day behind the town, with the sun still low at the left. */
export function daybreak(p0) {
  const p = (x, y, w, h, c) => p0(x, y + 16, w, h, c),
    SUN = [184, 27],
    S = ['#4c86c8', '#6a9ed8', '#8cb8e4', '#b0d0ec', '#d4e4f0', '#f0ece0'];
  for (let y = -16; y < 150; y += 0.5)
    for (let x = 0; x < W; x += 0.5) {
      const v = Math.max(0, Math.min(4.99, Math.round(((y + 16) / 155 + dither(x, y) * 0.07) * 30) / 6)),
        i = Math.floor(v),
        d = Math.hypot(x - SUN[0], y - SUN[1]),
        near = Math.round(Math.max(0, Math.max(0, 1 - d / 90) ** 2 + dither(x, y) * 0.04) * 16) / 16,
        // white clouds, flat below and round above
        q = drift(x / 46 + 3, y / 13 + 5) * 0.62 + drift(x / 15, y / 6 + 9) * 0.28 + drift(x / 5, y / 3) * 0.1,
        cloud = Math.round(Math.max(0, Math.min(1, (q - 0.55) * 5 + dither(x, y) * 0.15)) * 8) / 8;
      let c = blend(blend(S[i], S[i + 1], v - i), '#fff6d8', near * 0.9);
      if (cloud) c = blend(c, blend('#ffffff', '#c8d4e8', drift(x / 15, y / 6 + 9.5)), cloud * 0.85);
      if (d < 9) c = d < 7.5 ? '#fffdf0' : '#fff2c0';
      p(x, y, 0.5, 0.5, c);
    }
  woods(p, ['#a4b8d8', '#eef4fc', '#35506a', '#456280', '#e8f0fa']);
}
/** The same abbey from far away: painted whole, and then made `k` times as large, with its door at (x, y). */
export function afar(p, x, y, k) {
  const w = W * 2,
    h = (FOOT + 20) * 2,
    D = new Float32Array(w * h * 4);
  building((a, b, c, d, col) => {
    const v = [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16)),
      x0 = Math.max(0, Math.round(a * 2)),
      y0 = Math.max(0, Math.round((b + DOWN) * 2)),
      x1 = Math.min(w, Math.round((a + c) * 2)),
      y1 = Math.min(h, Math.round((b + DOWN + d) * 2));
    for (let j = y0; j < y1; j++)
      for (let i = x0; i < x1; i++) {
        const o = (j * w + i) * 4;
        D[o] = v[0];
        D[o + 1] = v[1];
        D[o + 2] = v[2];
        D[o + 3] = 1;
      }
  }, true);
  const foot = (FOOT + 3 + DOWN) * 2;
  for (let j = -Math.round(foot * k); j < 0; j++)
    for (let i = -Math.round(MID * 2 * k); i < (W - MID) * 2 * k; i++) {
      const q = [0, 0, 0, 0];
      let n = 0;
      for (let b = Math.floor(foot + j / k); b < foot + (j + 1) / k; b++)
        for (let a = Math.floor(MID * 2 + i / k); a < MID * 2 + (i + 1) / k; a++) {
          const o = (b * w + a) * 4;
          n++;
          if (b >= 0 && D[o + 3]) for (let z = 0; z < 4; z++) q[z] += D[o + z];
        }
      if (q[3] < n * 0.5) continue;
      // A little stronger than the average, or so small a picture would be grey.
      const m = q.slice(0, 3).map(v => v / q[3]),
        mean = (m[0] + m[1] + m[2]) / 3;
      p(
        x + i / 2,
        y + j / 2,
        0.5,
        0.5,
        '#' +
          m
            .map(v =>
              Math.max(0, Math.min(255, Math.round((mean + (v - mean) * 1.35) * 1.12)))
                .toString(16)
                .padStart(2, '0'),
            )
            .join(''),
      );
    }
}

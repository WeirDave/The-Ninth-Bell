// Vessen: the view of the town at dusk, and the places in it. Prices and rules are in market.js.
import { motion, pulse } from './motion.js';
import { ABILITIES, ABILITY_NAME, CLASSES, RACES, traitsOf, leaningOf } from './party.js';
import { TALENTS } from './talents.js';
import { CORES, CORE_COST, CHIME, coresOf } from './late.js';
import {
  full,
  handles,
  called,
  kindOf,
  wearyOf,
  mustSleep,
  shortOf,
  sleep,
  choose,
  mayChoose,
  choosersOf,
  tired,
  nightCost,
  litOn,
  wonOn,
  numberOf,
  mayLearn,
} from './saga.js';
import { WEAPONS, weaponOf } from './weapons.js';
import { noticesFor, remark } from './notices.js';
import { whyPrice } from './standing.js';
import { LEVELS, GOALS, hasNews as tells } from './story.js';
import { calls, CALLED } from './lesson.js';
import {
  g,
  W,
  CR,
  DIM,
  GOLD,
  GREEN,
  OR,
  rect,
  text,
  tw,
  mid,
  right,
  signature,
  wrap,
  panel,
  palOf,
  icon,
  flame,
  ui,
  inBox,
  button,
  wideButton,
  fine,
  enlarged,
  short,
  uses,
  headFrom,
  keyed,
  menuButton,
  cursorAt,
  withKey,
} from './draw.js';
import { wish } from './tales.js';
import { slumber } from './music.js';
import { SFX } from './sound.js';
import * as Shop from './market.js';
import { figure, folk, stand, bust, blend, drawParty, raceName, className, briefly } from './talk.js';
import { knownOf, aboutKnown, drawKnown } from './known.js';
import {
  LEFT,
  CELL,
  SPOTS,
  held,
  mark,
  lookAt,
  turn,
  cell,
  picFor,
  shade as shadeOf,
  drawDoll,
  drawBox,
  drawMany,
  count,
  isPlain,
} from './doll.js';
import { leaderOf } from './classes.js';
import {
  dither,
  noise,
  kept,
  once,
  INK,
  glow,
  SNOW,
  cap,
  drift,
  stone,
  beam,
  barrel,
  crate,
  bottles,
  bottle,
  boardOf,
  nameBoard,
  BASE,
  HOUSES,
  PERSONS,
  PLACES,
  SNOW_LIT,
  SNOW_DARK,
  outdoors,
} from './street.js';

// ---------- the view of the town
/** The sign on the hill, laid out like the boards of the houses. */
const SIGN = { x: 298, w: 36, name: 'Abbey', board: 107 };
/** The abbey is drawn as if it stood at 290, and `EAST` moves it over the gap between the school and the chapel. `LOW` moves it down. */
const EAST = 30,
  LOW = 13,
  hill = x => 132 + LOW - 62 * Math.exp(-(((x - 292 - EAST) / 58) ** 2)) - 14 * Math.exp(-(((x - 420) / 60) ** 2));
/** The way from the gate up to the abbey door. It passes behind the chapel, and the right side of the hill is left to it, because the sign stands on the left. */
const PATH = (() => {
  const L = [
      [444, 158],
      [400, 150],
      [362, 141],
      [344, 133],
      [336, 126],
      [342, 118],
      [350, 112],
      [344, 106],
      [330, 102],
      [321, 97],
      [321, 90],
    ],
    out = [];
  for (let i = 0; i < L.length - 1; i++) {
    const [a, b] = L[i],
      [c, d] = L[i + 1],
      n = Math.ceil(Math.hypot(c - a, d - b));
    for (let k = 0; k < n; k++) out.push([a + ((c - a) * k) / n, b + ((d - b) * k) / n]);
  }
  return out;
})();

function paintSky(p) {
  const stops = [
    [0, '#0e0c26'],
    [36, '#1e1844'],
    [66, '#46285e'],
    [92, '#8a3c60'],
    [112, '#cc6650'],
    [134, '#f0a458'],
  ];
  for (let y = 0; y < BASE; y += 0.5)
    for (let x = 0; x < W; x += 0.5) {
      const v = Math.max(0, Math.min(133, Math.round((y - Math.max(0, (x - 90) / 13) + dither(x, y) * 9) / 6) * 6)),
        i = stops.findIndex(s => s[0] >= v),
        b = stops[Math.max(1, i)],
        a = stops[Math.max(1, i) - 1];
      p(x, y, 0.5, 0.5, blend(a[1], b[1], (v - a[0]) / (b[0] - a[0])));
    }
  for (let i = 0; i < 70; i++) {
    const x = noise(i, 1) * W,
      y = noise(i, 2) * 62;
    p(x, y, 1, 1, i % 5 ? '#8a80b8' : '#fff0d8');
  }
  // far hills, and nearer ones
  for (let x = 0; x < W; x += 0.5) {
    const a = 112 + Math.sin(x * 0.021 + 1) * 8 + Math.sin(x * 0.06) * 4 + Math.sin(x * 0.17) * 1.5,
      b = 124 + Math.sin(x * 0.03 + 4) * 6 + Math.sin(x * 0.11) * 2;
    p(x, a, 0.5, BASE - a, '#a8688c');
    p(x, a, 0.5, 1 + drift(x / 4, 5) * 2, '#f0b8a8');
    if (noise(x, 2) > 0.55) p(x, a + 3 + noise(x) * 6, 0.5, 1.5, '#6a3a66');
    // The nearer hills are wooded, so that the white between the trees shows.
    p(x, b, 0.5, BASE - b, '#7a5a90');
    p(x, b, 0.5, 1, '#c89ab0');
  }
  for (let i = 0; i < 230; i++) {
    const x = noise(i, 4) * W,
      b = 125 + Math.sin(x * 0.03 + 4) * 6 + Math.sin(x * 0.11) * 2 + noise(i, 6) * 5,
      h = 4 + noise(i, 7) * 5;
    for (let j = 0; j < h; j += 0.5) {
      const w = 0.5 + ((j % 2) + j) * 0.32;
      p(x - w / 2, b - h + j, w, 0.5, noise(i, 5) > 0.5 ? '#42244a' : '#51305a');
      if (j % 2 < 0.5 && j > 0.5) p(x - w / 2, b - h + j, w * 0.5, 0.5, '#a884b0');
    }
  }
}
/** The stained glass of the round window. */
const GLASS = ['#d83848', '#3c78e8', '#f4b838', '#30a870'];
function paintAbbey(p0) {
  let p = (x, y, w, h, c) => p0(x, y + LOW, w, h, c);
  const ground = x => hill(x) - LOW;
  for (let x = 170; x < W; x += 0.5) {
    const y = Math.round(ground(x) * 2) / 2;
    for (let j = y; j < BASE; j += 0.5) {
      const n = noise(x, j),
        v = Math.max(0, 1 - Math.hypot((x - 290 - EAST) / 60, (j - 76) / 50) + dither(x, j) * 0.2);
      const deep = drift(x / 11, j / 5) * 0.85 + drift(x / 3, j / 1.8) * 0.15,
        west = Math.max(0, Math.min(1, (330 + EAST - x) / 120));
      const c =
        deep > 0.3
          ? blend('#5c5490', blend('#8c80b4', '#c8a4b8', west * 0.8), Math.round(Math.min(1, deep * 1.25 + dither(x, j) * 0.2) * 10) / 10)
          : n > 0.5
            ? '#40345e'
            : '#352b54';
      p(x, j, 0.5, 0.5, n > 0.985 ? '#2a2046' : n < 0.012 && deep > 0.3 ? '#e4d8ee' : blend(c, '#8a58d8', Math.round(v * 9) / 16));
    }
    p(x, y, 0.5, 0.5, x < 292 + EAST ? '#fbd8c8' : '#c4b8e0');
    p(x, y + 0.5, 0.5, 0.5, x < 292 + EAST ? '#e4b4b4' : '#a89ccc');
  }
  // the path from the gate to the abbey door
  for (const [i, [x, y]] of PATH.entries()) {
    const w = 7 - Math.round((i / PATH.length) * 4),
      h = i < PATH.length * 0.7 ? 2 : 1;
    p0(x - w / 2, y + h, w, 1, '#1a1230');
    p0(x - w / 2, y, w, h, noise(i) > 0.4 ? '#5e4858' : '#7c6070');
    if (i % 3 === 0) p0(x - w / 2 - 1, y, 1, 1, '#d8c4d8');
  }
  // The sign says what stands up there. Without it the gate is the only thing with the name of the abbey on it.
  for (const x of [303, 327]) {
    p0(x, 119, 2, 9, '#4a2e2c');
    p0(x, 119, 1, 9, '#7a4c3c');
  }
  nameBoard((x, y, w, h, c) => p0(x + SIGN.x, y, w, h, c), SIGN);
  p = (x, y, w, h, c) => p0(x + EAST, y + LOW, w, h, c);
  const wall = '#4c3e62',
    lit = '#a86a6c',
    shade = '#2a2042',
    y0 = 73;
  /** Masonry far away: courses of small stones between two edges, lighter on the left and darker on the right. */
  const wallAt = (x, y, w, h, a = 0.16, b = 0.74, slope = null) => {
    for (let j = 0; j < h; j += 0.5)
      for (let i = 0; i < w; i += 0.5) {
        if (slope && !slope(i, j)) continue;
        const row = Math.floor(j / 2.5),
          o = i + (row % 2) * 2,
          k = Math.floor(o / 4),
          n = noise(k + x, row + y),
          u = i / w;
        let c = blend(wall, n > 0.5 ? '#7a6484' : '#352a4c', Math.abs(n - 0.5) * 0.8);
        if (j % 2.5 < 0.5 || o % 4 < 0.5) c = blend(c, shade, 0.55);
        else if (j % 2.5 < 1) c = blend(c, lit, 0.16);
        p(x + i, y + j, 0.5, 0.5, blend(c, u < a ? lit : shade, u < a ? 0.72 : u > b ? 0.62 : Math.max(0, (u - 0.3) * 0.5)));
      }
  };
  /** A pointed window without glass, with a pale frame. */
  const hole = (x, y, w, h) => {
    for (let j = -1; j < h; j += 0.5) {
      const t = j < w ? Math.sqrt(Math.max(0, 1 - ((w - j) / (w + 1)) ** 2)) : 1,
        a = (w * t) / 2;
      p(x + w / 2 - a - 0.5, y + j, a * 2 + 1, 0.5, '#8a7090');
      if (j >= 0) p(x + w / 2 - a, y + j, a * 2, 0.5, '#120c1e');
    }
    p(x + w / 2 - 0.25, y + 1, 0.5, h - 1, '#5a4a6c');
    p(x - 1, y + h, w + 2, 0.5, '#d0c0dc');
  };
  /** Slates with snow on them, `lean` further to the left in every row. */
  const slates = (x, y, w, h, lean) => {
    for (let j = 0; j < h; j += 0.5)
      for (let i = 0; i < w; i += 0.5) {
        const deep = 5 + drift(i / 5, 9) * 8 + drift(i / 1.6, 4) - j,
          k = Math.floor((i + (Math.floor(j / 2) % 2) * 1.5) / 3),
          n = noise(k, Math.floor(j / 2)),
          low = j % 2 >= 1.5;
        p(
          x + i - j * lean,
          y + j,
          0.5,
          0.5,
          deep > 0.5
            ? blend(i < 9 ? SNOW_LIT : '#cfc4e4', '#9488bc', (low ? 0.3 : 0) + drift(i / 4, j / 2) * 0.35)
            : deep > 0
              ? '#5c5084'
              : low
                ? '#1e1632'
                : blend('#3c3056', n > 0.5 ? '#5a4870' : '#2a2042', Math.abs(n - 0.5)),
        );
      }
  };
  // the tower with its eight bells
  wallAt(252, 24, 17, y0 - 20, 0.18, 0.7);
  for (const x of [251, 268])
    for (let j = 26; j < y0 + 4; j += 4) {
      p(x, j, 2, 2, x < 260 ? '#c08a80' : '#3a2e54');
      p(x, j, 2, 0.5, x < 260 ? '#e0b0a0' : '#5a4a70');
    }
  for (const y of [24, 40, 56]) {
    p(250.5, y, 20, 2, '#6c5672');
    p(250.5, y, 20, 0.5, '#d8cce4');
    p(250.5, y + 0.5, 7, 0.5, '#d08a78');
    p(250.5, y + 2, 20, 0.5, '#241a38');
  }
  for (const x of [256, 261.5])
    for (const y of [29, 45]) {
      hole(x, y, 3, 8);
      if (y < 40) {
        p(x + 0.5, y + 3, 2, 2, '#a87c3c');
        p(x, y + 5, 3, 0.5, '#d8a850');
        p(x + 0.5, y + 3, 0.5, 2, '#e8c878');
      }
    }
  for (const x of [251, 256, 261, 266]) {
    p(x, 20, 3, 4, x < 256 ? lit : wall);
    p(x, 20, 0.5, 4, '#c89088');
    p(x + 2.5, 20, 0.5, 4, shade);
    p(x, 18.5, 3, 1.5, SNOW);
    p(x, 18.5, 3, 0.5, SNOW_LIT);
  }
  p(260, 6, 1, 14, '#5a4a70');
  p(258, 9, 5, 1, '#5a4a70');
  p(258, 8.5, 5, 0.5, SNOW);
  p(260, 5.5, 1, 0.5, SNOW);
  for (let j = 0; j < 8; j += 0.5) {
    const w = 1 + j * 1.6;
    p(260 - j * 0.8, 12 + j, w, 0.5, '#362a50');
    p(260 - j * 0.8, 12 + j, w * (j < 5 ? 0.75 : 0.6), 0.5, j % 2 < 0.5 ? '#c4b8dc' : j < 5 ? SNOW_LIT : SNOW);
  }
  // the church, whole in the west and broken open in the east
  slates(270, 40, 40, 13, 0.25);
  wallAt(268, 53, 44, y0 - 49, 0, 0.9);
  p(268, 53, 44, 0.5, '#c4b4d4');
  p(268, 53.5, 44, 1, '#6c5672');
  for (let x = 271; x < 312; x += 9) {
    hole(x, 57, 4, 11);
    p(x + 6, 54.5, 2, 21, '#4c3e62');
    p(x + 6, 54.5, 0.5, 21, '#80688a');
    p(x + 7.5, 54.5, 0.5, 21, shade);
    p(x + 5.5, 62, 3, 0.5, '#c4b4d4');
    p(x + 6, 54, 2, 0.5, SNOW);
  }
  [18, 22, 14, 17, 10, 12, 6, 8, 4].forEach((h, i) => {
    const top = q => h + drift((i * 3 + q) / 2.5, 7) - 0.5;
    wallAt(312 + i * 3, y0 - 21, 3, 24, 0, 1.1, (q, j) => 21 + 3 - j <= top(q) + 3);
    for (let q = 0; q < 3; q += 0.5) {
      const y = y0 + 3 - Math.round((top(q) + 3) * 2) / 2;
      p(312 + i * 3 + q, y - 1, 0.5, 1.5, SNOW);
      p(312 + i * 3 + q, y - 1, 0.5, 0.5, SNOW_LIT);
    }
  });
  hole(318, 62, 4, 8);
  // the west front, with its round window and its door
  wallAt(278, 34, 25, 14, 0, 0.8, (i, j) => Math.abs(i - 12.25) < j * 0.85);
  wallAt(278, 48, 24, y0 - 43, 0.13, 0.82);
  for (let j = 0; j < 14; j += 0.5) {
    p(289 - j * 0.88, 33 + j, 2.5, 1.5, SNOW_LIT);
    p(290 + j * 0.88, 33 + j, 2, 1.5, SNOW_DARK);
    p(290 - j * 0.88 + 0.5, 34.5 + j, 1, 0.5, '#241838');
  }
  p(290, 28.5, 1, 5, '#7a6890');
  p(288.5, 30, 4, 1, '#7a6890');
  p(288.5, 29.5, 4, 0.5, SNOW);
  for (let j = -6; j < 6; j += 0.5)
    for (let i = -6; i < 6; i += 0.5) {
      const d = Math.hypot(i + 0.25, j + 0.25),
        a = Math.atan2(j + 0.25, i + 0.25),
        rib = Math.abs((((a / Math.PI) * 4 + 8) % 1) - 0.5) > 0.42;
      if (d < 5.6)
        p(
          290 + i,
          52 + j,
          0.5,
          0.5,
          d > 4.8
            ? '#8a7090'
            : rib || (d > 2.6 && d < 3)
              ? '#2a1c38'
              : d < 1.2
                ? '#ffe8a0'
                : GLASS[(Math.floor((a / Math.PI) * 4 + 8.5) + (d > 3 ? 1 : 0)) % 4],
        );
    }
  for (let j = 0; j < 16; j += 0.5) {
    const a = j < 5 ? 5 * Math.sqrt(Math.max(0, 1 - ((5 - j) / 5) ** 2)) : 5;
    p(290.5 - a - 1, 61.5 + j, a * 2 + 2, 0.5, j % 3 < 0.5 ? '#6a5674' : '#90789a');
    if (j > 0.5) p(290.5 - a, 62 + j, a * 2, 0.5, '#4a3a5c');
    if (j > 1.5) p(290.5 - a * 0.72, 62 + j, a * 1.44, 0.5, '#1a0e30');
  }
  for (const [x, h] of [
    [232, 7],
    [240, 5],
    [330, 6],
    [337, 4],
    [343, 6],
    [224, 5],
  ]) {
    const y = ground(x + EAST);
    p(x, y - h + 1, 3, h, '#6a587c');
    p(x, y - h + 1, 1, h, '#a87078');
    p(x, y - h, 3, 1, SNOW);
  }
  for (const [x, s] of [
    [214, 1],
    [352, 1.2],
    [364, 0.8],
  ])
    tree(p, x, ground(x + EAST) + 2, s, '#1c1430');
}
/** A tree without leaves. */
function tree(p, x, y, s, col) {
  const go = (a, b, ang, len, n) => {
    for (let i = 0; i < len; i += 0.5) {
      const w = Math.max(0.5, n * 0.5 - (0.25 * i) / len);
      p(a + Math.cos(ang) * i, b + Math.sin(ang) * i, w, w, col);
      if (n < 4 && noise(i + a, b) > 0.3) p(a + Math.cos(ang) * i, b + Math.sin(ang) * i - 0.5, 0.5, 0.5, '#c4b8dc');
    }
    if (n)
      for (const d of [-0.5, 0.42, ...(n > 2 ? [] : [-0.05])])
        go(a + Math.cos(ang) * len, b + Math.sin(ang) * len, ang + d + (noise(n, x + d) - 0.5) * 0.4, len * 0.72, n - 1);
  };
  go(x, y, -1.57, 9 * s, 4);
}
/** Small houses between the hills and the street. */
function paintRow(p) {
  for (const [x, w, h, c] of [
    [-8, 26, 30, '#3a2844'],
    [66, 30, 40, '#40294a'],
    [178, 26, 38, '#3c2846'],
    [398, 20, 26, '#34244a'],
  ]) {
    p(x, BASE - h + 10, w, h, c);
    for (let j = 0; j < 12; j++)
      p(
        x - 2 + (12 - j) * 0.8,
        BASE - h + j - 1,
        w + 4 - (12 - j) * 1.6,
        1,
        j < 5 + noise(x, 6) * 4 ? (j < 2 ? '#d8bccc' : j % 3 === 2 ? '#7e74a8' : '#a094c4') : j % 3 === 2 ? '#1e1432' : '#2c1e3c',
      );
    p(x + 5, BASE - h + 15, 4, 5, '#ffb84c');
    p(x + w - 9, BASE - h + 15, 4, 5, x % 4 ? '#ffb84c' : '#1c1430');
    p(x + w - 7, BASE - h - 5, 4, 8, '#2c1e3c');
    p(x + w - 7, BASE - h - 6, 4, 1, '#c4b8dc');
  }
}
const LAMPS = [
    [71, 176],
    [231, 176],
    [407, 178],
  ],
  POOLS = [
    [34, 168, 46, '#ff7a30'],
    [118, 168, 54, '#ffb050'],
    [187, 168, 32, '#ffc060'],
    [264, 168, 34, '#ffc868'],
    [376, 168, 30, '#c090d0'],
    ...LAMPS.map(([x, y]) => [x, y + 6, 32, '#ffc060']),
  ];
function paintStreet(p) {
  for (let y = BASE; y < 228; y += 0.5) {
    const t = (y - BASE) / 68;
    let acc = 0,
      row = 0;
    while (acc + 4 + acc / 13 <= y - BASE) {
      acc += 4 + acc / 13;
      row++;
    }
    const rh = 4 + acc / 13,
      inRow = (y - BASE - acc) / rh,
      sw = 8 + acc / 7;
    for (let x = 0; x < W; x += 0.5) {
      const u = (x + ((row % 2) * sw) / 2) / sw,
        k = Math.floor(u),
        f = u - k,
        n = noise(k, row + 3),
        round = ((f - 0.5) / 0.47) ** 4 + ((inRow - 0.52) / 0.47) ** 4,
        edge = round > 1;
      let c = blend('#4a3e5c', n > 0.5 ? '#7a6474' : '#2c2442', Math.abs(n - 0.5) * 0.9);
      if (edge) c = '#1e1730';
      else {
        const l = (0.52 - inRow) * 0.5 + (0.5 - f) * 0.16;
        c = l > 0 ? blend(c, '#c8a4a4', l * 0.9 + (round > 0.5 && l > 0.1 ? 0.16 : 0)) : blend(c, '#1a1430', -l * 1.1);
        if (noise(x, y) > 0.95) c = blend(c, INK, 0.25);
      }
      // Feet have kept the middle of the street clear. Everywhere else the snow lies as it fell.
      const trod = Math.max(0, 1 - Math.abs(y - 199 - Math.sin(x / 47) * 3) / 13),
        deep =
          drift(x / 17, y / 5) * 0.5 +
          drift(x / 5 + 40, y / 2.5) * 0.22 +
          drift(x / 1.6, y) * 0.08 +
          0.42 -
          trod * 0.5 -
          (edge ? 0 : 0.015);
      if (deep > 0.4) {
        const v = drift(x / 17, y / 5) - drift(x / 17 - 0.16, y / 5 - 0.2);
        c = blend('#5e5688', '#c4b8dc', Math.round(Math.min(1, Math.max(0, (deep - 0.4) * 2.5 + v * 1.4 + dither(x, y) * 0.12)) * 10) / 10);
        if (noise(x * 3, y * 7) > 0.992) c = '#ffffff';
      } else if (deep > 0.37) c = '#3a325c';
      let warm = 0,
        tint = '#ffb050';
      for (const [a, b, r, w] of POOLS) {
        const v = 1 - Math.hypot((x - a) / r, (y - b) / (r * 0.5));
        if (v > warm) {
          warm = v;
          tint = w;
        }
      }
      if (warm > 0) c = blend(c, tint, (Math.round((warm + dither(x, y) * 0.16) * 12) / 12) * (edge ? 0.16 : 0.42));
      else if (t > 0.55) c = blend(c, '#120d20', Math.max(0, Math.min(0.6, (t - 0.55) * 1.1 + dither(x, y) * 0.08)));
      p(x, y, 0.5, 0.5, c);
    }
  }
  // the edge of the houses, with the snow blown up against them, and dead grass
  p(0, BASE, W, 1, '#1a1228');
  p(0, BASE + 1, W, 1, '#5c4c64');
  for (let i = 0; i < 26; i++) {
    const x = noise(i, 9) * W,
      y = BASE + 1 + noise(i, 8) * 3;
    p(x, y - 2, 1, 3, '#7a6a68');
    p(x + 1, y - 1, 1, 2, '#5c4c5c');
    p(x + 2, y - 3, 1, 4, '#94807a');
  }
  for (let x = 0; x < W; x += 0.5) {
    const h = drift(x / 13, 21) * 5 + drift(x / 2, 9) * 0.8;
    if (h > 0.6) {
      p(x, BASE + 2 - h, 0.5, h + 1, '#a89ccc');
      p(x, BASE + 2 - h, 0.5, 1, '#c8bce0');
      p(x, BASE + 2 - h, 0.5, 0.5, '#f0e8f6');
    }
  }
  // where somebody has walked from door to door
  for (const [a, b, c, d] of [
    [36, 166, 90, 192],
    [118, 166, 140, 190],
    [215, 166, 200, 190],
    [264, 166, 256, 190],
    [322, 164, 322, 192],
    [376, 166, 366, 190],
    [444, 166, 444, 212],
    [130, 212, 30, 222],
    [330, 210, 470, 220],
  ]) {
    const n = Math.floor(Math.hypot(c - a, d - b) / 7);
    for (let i = 0; i < n; i++) {
      const x = a + ((c - a) * i) / n,
        y = b + ((d - b) * i) / n + (i % 2) * 2;
      p(x, y, 2, 1, '#4a4272');
      p(x, y + 1, 2, 1, '#cfc4e4');
    }
  }
}
function lampPost(p, x, y) {
  p(x - 2, y + 0.5, 6, 1.5, '#14101e');
  p(x - 1, y - 2, 4, 3, '#2c2638');
  p(x - 1, y - 2, 4, 0.5, '#6a6078');
  p(x, y - 32, 2, 31, '#2c2638');
  p(x, y - 32, 0.5, 31, '#7a6e88');
  for (const b of [27, 12]) {
    p(x - 0.5, y - b, 3, 1.5, '#3c3448');
    p(x - 0.5, y - b, 3, 0.5, '#8a7e98');
  }
  p(x - 3, y - 29, 8, 0.5, '#2c2638');
  p(x - 3, y - 30, 0.5, 1, '#2c2638');
  p(x + 4.5, y - 30, 0.5, 1, '#2c2638');
  for (let j = 0; j < 8; j += 0.5) {
    const w = 5 + j * -0.25 + 2,
      a = x + 1 - w / 2;
    for (let i = 0; i < w; i += 0.5) {
      const d = Math.hypot((i - w / 2) * 1.3, j - 4.5);
      p(
        a + i,
        y - 32.5 - 7.5 + (7.5 - j),
        0.5,
        0.5,
        i < 0.5 || i >= w - 0.5 ? '#1c1628' : d < 1.6 ? '#fffbe0' : d < 2.8 ? '#ffe08a' : '#f0a848',
      );
    }
  }
  p(x - 3, y - 41, 8, 1, '#2c2638');
  p(x - 2, y - 42.5, 6, 1.5, '#1c1628');
  p(x - 0.5, y - 44, 3, 1.5, '#2c2638');
  p(x + 0.5, y - 45, 1, 1, '#c08c38');
  p(x - 2.5, y - 32.5, 7, 1, '#3c3448');
  cap(p, x - 3, y - 42, 8, 2.5);
  cap(p, x - 2, y + 1, 7);
}
function well(p, x, y) {
  p(x - 13, y - 30, 3, 26, '#5a3a30');
  p(x - 13, y - 30, 1, 26, '#8a5c44');
  p(x + 10, y - 30, 3, 26, '#4a2e2c');
  for (let j = 0; j < 9; j++)
    p(x - 6 - j * 1.3, y - 39 + j, 12 + j * 2.6, 1, j < 6 ? (j % 3 === 2 ? '#b0a4cc' : SNOW) : j % 3 === 2 ? '#3a2434' : '#7a4650');
  cap(p, x - 15, y - 10, 5);
  cap(p, x + 9, y - 10, 5);
  p(x - 11, y - 25, 22, 2, '#6a4636');
  p(x - 1, y - 23, 1, 10, '#b89a70');
  p(x - 3, y - 14, 6, 5, '#8a5c40');
  p(x - 3, y - 14, 6, 1, '#b8c0d0');
  for (let j = 0; j < 13; j += 0.5)
    for (let i = -15; i < 15; i += 0.5) {
      const top = j < 5,
        d = Math.hypot(i + 0.5, (j - 2.5) * 5);
      if (top ? d > 15 : j > 9 && Math.hypot(i + 0.5, (j - 8) * 4) > 15.5) continue;
      const k = noise(Math.floor((i + ((j >> 2) % 2) * 3) / 6), j >> 2);
      p(
        x + i,
        y - 11 + j,
        0.5,
        0.5,
        top
          ? d < 11
            ? '#140e22'
            : '#a89098'
          : blend('#7a6878', i < -8 ? '#e09a78' : '#1c1430', i < -8 ? 0.3 : Math.max(0, i / 28) + (j % 4 === 1 ? 0.3 : 0) + k * 0.12),
      );
    }
}
function board(p, x, y) {
  p(x, y - 24, 2, 24, '#4a2e2c');
  p(x + 20, y - 24, 2, 24, '#3a2428');
  p(x - 1, y - 25, 24, 15, '#5a3a30');
  p(x, y - 24, 22, 13, '#8a6044');
  p(x - 2, y - 27, 26, 2, '#7a4650');
  cap(p, x - 2, y - 27, 26, 3);
  for (const [i, j, w, h] of [
    [2, 2, 6, 8],
    [10, 1, 5, 6],
    [16, 3, 4, 7],
    [10, 8, 5, 3],
  ]) {
    p(x + i, y - 24 + j, w, h, '#e8dcc0');
    p(x + i + 1, y - 22 + j, w - 2, 1, '#8a7a70');
    if (h > 5) p(x + i + 1, y - 20 + j, w - 3, 1, '#8a7a70');
  }
}
/** The churchyard beside the chapel: headstones in the snow, behind a low wall. Its iron gate stands open, and Edda Harrow is in the gateway. It fills the gap between two houses, so that no grave lies in the street. */
function churchyard(p) {
  for (let x = 295; x < 346; x += 0.5)
    for (let y = 139 + Math.round(drift(x / 7, 5) * 3); y < BASE; y += 0.5)
      p(x, y, 0.5, 0.5, drift(x / 6, y / 3) > 0.45 ? '#b4a8d0' : drift(x / 6, y / 3) > 0.3 ? '#9488b8' : '#7a6ea4');
  for (const [x, y, k] of [
    [300, 146, 0],
    [311, 143, 1],
    [323, 146, 0],
    [334, 143, 1],
    [305, 153, 1],
    [330, 153, 0],
    [339, 152, 0],
  ]) {
    p(x - 1, y, 9, 2, '#5a5084');
    if (k) {
      p(x + 2, y - 10, 2, 11, '#6c6078');
      p(x, y - 7, 6, 2, '#6c6078');
      p(x + 2, y - 10, 1, 11, '#a88f9c');
      p(x + 2, y - 11, 2, 1, SNOW_LIT);
      p(x, y - 8, 2, 1, SNOW);
      p(x + 4, y - 8, 2, 1, SNOW);
    } else {
      p(x, y - 7, 6, 8, '#6c6078');
      p(x + 1, y - 8, 4, 1, '#a08c98');
      p(x, y - 7, 1, 8, '#a88f9c');
      p(x + 2, y - 5, 2, 1, '#3a304a');
      p(x + 2, y - 3, 3, 1, '#3a304a');
      p(x, y - 9, 6, 2, SNOW_LIT);
    }
  }
  for (const [x, w] of [
    [295, 12],
    [335, 11],
  ]) {
    stone(p, x, 152, w, 9, '#6e6078', 6);
    cap(p, x, 152, w, 3);
  }
  for (const x of [305, 333]) {
    stone(p, x, 147, 4, 14, '#7a6a82', 4);
    cap(p, x - 1, 147, 6, 3);
  }
  // The two halves of the gate are swung inwards, so that each is seen almost from its edge.
  for (const [x, s] of [
    [309, 1],
    [332, -1],
  ]) {
    for (let i = 0; i < 3; i++) p(x + i * 2 * s, 149 - i, 1, 11 - i, '#1c1628');
    for (const y of [151, 156]) p(s > 0 ? x : x - 4, y, 5, 1, '#2c2638');
  }
}

const scene = () =>
  once('scene', W, 228, p => {
    paintSky(p);
    paintAbbey(p);
    paintRow(p);
    paintStreet(p);
    churchyard(p);
    well(p, 383, 206);
    // The lamps stand further back in the street than the notice board, and one of them is right behind it.
    for (const [x, y] of LAMPS) lampPost(p, x, y);
    board(p, 230, 200);
  });
const houseOf = k =>
  once('house' + k, HOUSES[k].w, HOUSES[k].h, (p, q) => {
    HOUSES[k].paint(p, q);
    nameBoard(p, HOUSES[k]);
  });
/** A house with the name on its board. */
function drawHouse(k) {
  const h = HOUSES[k],
    y = BASE - h.h;
  g.drawImage(houseOf(k), h.x, y);
  text(h.x + boardOf(h).text, y + h.board + 3, h.name, '#ffe9b8');
}
/** A bright edge round somebody who stands on (x, y) and is shown twice as large. */
function ring(key, S, x, y, col) {
  const T = shapeOf(key, S, col);
  for (const [a, b] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ])
    enlarged(T, Math.round(x - S.width) + a, y - S.height * 2 + 2 + b, 2);
}
/** The same shape in one colour, for the bright edge around a place. */
function shapeOf(key, S, col) {
  if (kept[key + col]) return kept[key + col];
  const c = (kept[key + col] = fine(S.width, S.height)),
    q = c.getContext('2d');
  q.drawImage(S, 0, 0);
  q.globalCompositeOperation = 'source-in';
  q.fillStyle = col;
  q.fillRect(0, 0, S.width, S.height);
  return c;
}
function edge(key, S, x, y, col, a) {
  g.globalAlpha = a;
  const T = shapeOf(key, S, col);
  for (const [i, j] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ])
    g.drawImage(T, x + i, y + j);
  g.globalAlpha = 1;
}

/** The upper half of one ring of sound, as a line of dots. */
function soundRing(x, y, r, a, odd = 0) {
  for (let i = odd % 2; i < 40; i += 2) {
    const q = Math.PI + (i * Math.PI) / 39;
    rect(x + Math.cos(q) * r, y + Math.sin(q) * r * 0.8, 1, 1, '#c090ff', a);
  }
}
/** Everything in the view that moves behind the houses. */
function backLife(t) {
  for (let i = 0; i < 9; i++) if (Math.sin(t / 700 + i * 2.1) > 0.5) rect(noise(i * 5, 1) * W, noise(i * 5, 2) * 55, 1, 1, '#ffffff');
  // long thin clouds
  for (let i = 0; i < 6; i++) {
    const w = 60 + i * 17,
      x = ((t / (150 + i * 40) + i * 131) % (W + w * 2)) - w,
      y = 26 + i * 13;
    for (let j = 0; j < 3; j++) rect(x + j * 9, y + j * 2, w - j * 16, 2, i > 3 ? '#e08860' : '#7a4470', 0.22);
  }
  const ring = Math.max(0, pulse(t / 1500)),
    beat = 0.35 + 0.4 * ring;
  glow(290 + EAST, 66 + LOW, 58, '#8040e0', beat);
  glow(290 + EAST, 72 + LOW, 20, '#c080ff', beat + 0.2);
  rect(288 + EAST, 64 + LOW, 5, 13, '#c090ff', 0.5 + 0.4 * ring);
  rect(289 + EAST, 66 + LOW, 3, 11, '#f0d8ff', 0.4 + 0.5 * ring);
  for (const [x, y] of [
    [287, 50],
    [290, 49],
    [292, 52],
    [288, 53],
    [290, 52],
  ])
    rect(x + EAST, y + LOW, 2, 2, '#b880ff', 0.4 + 0.5 * ring);
  // rings of sound: the upper half of those from under the hill
  for (let i = 0; i < 3; i++) {
    const k = (t / 3200 + i / 3) % 1;
    soundRing(290 + EAST, 82 + LOW, 14 + k * 70, (1 - k) * 0.45, i);
  }
  // a lantern going up the path
  const k = (t / 40000) % 1,
    q = PATH[Math.floor(k * PATH.length)];
  glow(q[0], q[1] - 2, 7, '#ffb050', 0.6);
  rect(q[0], q[1] - 3, 1, 2, '#fff0a0');
  // crows
  for (let i = 0; i < 4; i++) {
    const x = 510 - ((t / 26 + i * 23 + noise(i) * 30) % 620),
      y = 34 + i * 5 + Math.sin(t / 900 + i) * 4,
      f = Math.floor(t / 130 + i) % 3;
    rect(x, y, 2, 1, '#120c1e');
    rect(x - 2, y - (f ? 1 : -1), 2, 1, '#120c1e');
    rect(x + 2, y - (f ? 1 : -1), 2, 1, '#120c1e');
  }
}
/** Smoke from a chimney. */
function smoke(x, y, t, n = 7) {
  for (let i = 0; i < n; i++) {
    const k = (t / 3600 + i / n) % 1,
      s = 2 + Math.round(k * 5);
    rect(x + k * 16 + Math.sin(k * 7 + i) * 3 - s / 2, y - k * 34, s, s, k < 0.3 ? '#8a7084' : '#6a5878', 0.42 * (1 - k));
  }
}
/**
 * Falling snow. `k` is how much of it there is, and `wind` how far it is blown to the side. The nearest flakes are the largest and the fastest.
 * It is only a picture: nothing in the rules asks about the weather.
 */
export function snowfall(t, k = 1, wind = 0, bottom = 228) {
  for (let i = 0; i < 230 * k; i++) {
    const near = i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : 0,
      fall = [0.011, 0.018, 0.03][near] * (1 + wind * 0.5),
      y = ((t * fall + noise(i, 11) * 900) % (bottom + 6)) - 4;
    const x =
      ((((noise(i, 12) * 900 + Math.sin(t / 1500 + i) * (5 + near * 4) - (y + t * 0.02 * wind) * wind * (0.6 + near * 0.3)) % (W + 20)) +
        W +
        20) %
        (W + 20)) -
      10;
    if (y < bottom) rect(x, y, near === 2 ? 2 : 1, near === 2 ? 2 : 1, near ? '#ffffff' : '#c8c0e4', [0.5, 0.75, 0.85][near]);
  }
}
/** Everything that moves in front of the houses. It snows on every visit: gently, thickly, or with a wind. */
function frontLife(t, S) {
  smoke(88, 59, t);
  smoke(149, 62, t + 900);
  smoke(54, 82, t, 9);
  smoke(213, 86, t + 500);
  const f = 0.7 + 0.15 * pulse(t / 90) + 0.1 * pulse(t / 37);
  glow(35, 150, 30, '#ff7020', f * 0.75);
  glow(118, 146, 40, '#ff9030', 0.35);
  glow(264, 146, 24, '#ffa040', 0.3);
  glow(376, 118, 26, '#8060ff', 0.3);
  for (let i = 0; i < 6; i++) {
    const k = (t / 900 + i / 6 + noise(i)) % 1;
    rect(37 + Math.sin(i * 9) * 8 + k * 6, 146 - k * 22, 1, 1, i % 2 ? '#ffd060' : '#ff8a28', 1 - k);
  }
  for (const [x, y] of LAMPS) glow(x + 1, y - 36, 20, '#ffa840', 0.55 + 0.06 * pulse(t / 160 + x));
  for (const x of [427, 460]) {
    flame(g, x + 1, 133, Math.floor(t / 130 + x) % 2, 3);
    glow(x + 1, 128, 18, '#ff8a28', f * 0.6);
  }
  const kind = (S?.tally?.fights || 0) % 3;
  if (kind === 1) snowfall(t, 1.7, 0.3);
  else if (kind === 2) snowfall(t, 1.3, 1.5);
  else snowfall(t, 0.8, 0);
  for (let i = 0; i < 5; i++) {
    const x = ((t / 70 + i * 150) % (W + 260)) - 200;
    for (let j = 0; j < 3; j++) rect(x + j * 14, 163 + i * 11 + j * 2, 150 - j * 30, 2, '#b0a0d0', kind ? 0.06 : 0.035);
  }
}
/** What F does in the shop: the first button about the thing that is chosen. */
let main = null;
/** What somebody who walks by says: who it is, the words, until when they can be read, and when the next one may speak. `seen` is when the street was last drawn. */
const said = { i: -1, n: 0, s: '', end: 0, next: 0, seen: -1e9 };
/** How long nobody in the street speaks: after the party has come out into it, and from one remark to the next. */
const HUSH = [20000, 50000],
  /** How long a remark stays, for each letter and at the least. */
  READ = [90, 4000];
/** People who go about their evening. They are part of the picture: nobody can point at them. Now and then one of them says something. With `quiet` nobody does, and while the player reads about something else nobody begins. */
function walkers(t, S, quiet) {
  const L = [],
    now = ui.now;
  if (now - said.seen > 1000 || now < said.seen) Object.assign(said, { i: -1, next: now + HUSH[0] });
  said.seen = now;
  // What moves by itself is switched off for some players, and then nobody starts to talk by themselves either.
  if (quiet || !motion.on) said.i = -1;
  if (quiet || !motion.on || ui.tip) said.next = Math.max(said.next, now + READ[1]);
  for (const [i, [who, y, speed, from]] of [
    ['villager', 194, 13, 0],
    ['watchman', 191, 17, 260],
    ['villager', 189, -10, 420],
  ].entries()) {
    const span = W + 60,
      x = (((((t / 1000) * speed + from) % span) + span) % span) - 30,
      step = Math.floor(t / 210) % 2;
    // Only somebody who stays well inside the picture until the words have been read.
    if (now > said.next && x > 110 && x < W - 110) {
      const line = remark(S, who, said.n),
        ms = Math.max(READ[1], line.length * READ[0]);
      Object.assign(said, { i, n: said.n + 1, s: line, end: now + ms, next: now + ms + HUSH[1] });
    }
    L.push({
      y,
      draw: () => {
        shadow(x, y);
        stand(folk(who, speed < 0), x, y - step);
        breath(x, y - 17, from, speed < 0);
        if (who === 'watchman') glow(x + (speed < 0 ? 5 : -5), y - 6, 11, '#ffb050', 0.6);
      },
      late: () => said.i === i && now < said.end && plate(x, y - 40, said.s, false, false),
    });
  }
  return L;
}
/** Breath in the cold air. `i` keeps people from breathing in step. */
function breath(x, y, i, left = false) {
  const k = (ui.now / 2600 + i * 0.37) % 1;
  if (k > 0.45) return;
  const a = k / 0.45,
    d = left ? -1 : 1;
  for (let j = 0; j < 3; j++) rect(x + d * (4 + a * 7 + j * 2), y - a * 4 - (j % 2), 2, 1, '#e8e4f8', 0.5 * (1 - a));
}
const shadow = (x, y, w = 14) => {
  rect(x - w / 2, y - 1, w, 3, INK, 0.42);
  rect(x - w / 2 + 2, y - 2, w - 4, 5, INK, 0.3);
};

/** A name on a plate, in the middle of `x` and always inside the screen. */
function plate(x, y, s, mark, hot) {
  const w = tw(s) + 10;
  x = Math.round(Math.max(2, Math.min(W - w - 2, x - w / 2)));
  panel(x, y, w, 13, hot ? '#ffffff' : mark ? GOLD : '#7a6058', hot ? '#5a2c38' : '#1a1424');
  text(x + 5, y + 3, s, hot ? '#ffffff' : mark ? GOLD : CR);
}
/** An arrow that hops above the place to go to next. */
export function arrow(x, y) {
  const j = Math.round(Math.abs(pulse(ui.now / 240)) * 4);
  y -= j;
  x = Math.round(x);
  for (const [d, c] of [
    [1, INK],
    [0, GOLD],
  ]) {
    rect(x - 2 - d, y - 9 - d, 5 + d * 2, 5 + d, c);
    for (let i = 0; i < 5; i++) rect(x - 4 + i - d, y - 4 + i, 9 - i * 2 + d * 2, 1 + d, c);
  }
}

let place = null,
  picked = null;
/** Who gets bell bronze in their weapon, and which kind, while that page of the forge is open: { id, k }. */
let pouring = null;
/** Who would be let go, while the page at the inn asks whether that is meant. */
let leaving = null;
/** At the inn: whether the list for comparing people is open. */
let comparing = false,
  /** And whether the page with a suggested party is. */
  suggesting = false,
  /** The game (its seed) in which that page was put away or somebody was chosen, so that the cursor does not lead back to it. */
  declined = null;
/** Which place is open: 'inn', 'hire' (the people for hire there), 'forge', 'chapel', 'shop', 'school', 'gate', 'board', or null for the street. */
export const inPlace = () => place;
export function openPlace(k = null) {
  place = k;
  picked = null;
  mark(null);
  Object.assign(shelf, { page: 0, all: false });
  pouring = null;
  leaving = null;
  comparing = false;
  suggesting = false;
  slept = false;
  taught = false;
}

/** Whoever is at the door of a house. Miss CJ can be seen in hers, so that nobody has to guess where to find her. */
function atDoor(k) {
  const h = HOUSES[k];
  if (h.who) stand(folk(h.who), h.x + h.w / 2, BASE - (Math.sin(ui.now / 900) > 0.3 ? 1 : 0));
}

/** The town with nobody to speak to, for the title and the opening. */
export /** The letters of the sign on the hill. The pictures hold no letters, as on the boards of the houses. */
const signText = () => text(SIGN.x + boardOf(SIGN).text, SIGN.board + 3, SIGN.name, '#ffe9b8');
/** The town as a picture behind something else. Its signs are not read out then. */
export function drawFar(...a) {
  const words = ui.words;
  ui.words = null;
  drawView(...a);
  ui.words = words;
}
function drawView(t = ui.now, S = null) {
  g.drawImage(scene(), 0, 0);
  backLife(t);
  signText();
  for (const k in HOUSES) drawHouse(k);
  frontLife(t, S);
}

/** The town, or the place in it that is open. */
export function drawTown(G) {
  const S = G.S;
  if (S.visit !== S.made) {
    openPlace();
    G.act(q => Shop.settle(q));
  }
  if (place) {
    INSIDE[place](G);
    return;
  }
  const t = ui.now,
    next = Shop.advice(S),
    hot = ui.tip?.place;
  g.drawImage(scene(), 0, 0);
  backLife(t);
  signText();
  for (const k in HOUSES) {
    const h = HOUSES[k],
      y = BASE - h.h,
      C = houseOf(k);
    if (hot === k || (hot === 'abbey' && k === 'gate')) edge(k, C, h.x, y, '#ffffff', 1);
    else if (next.place === k) edge(k, C, h.x, y, GOLD, 0.5 + 0.4 * pulse(t / 260));
    drawHouse(k);
    atDoor(k);
  }
  frontLife(t, S);
  // The lantern by the door of the inn burns as soon as one in the abbey does, and it is where the party arrives.
  if (Shop.levelsOpen(S).some(d => litOn(S, d))) {
    rect(101, 144, 3, 24, INK);
    rect(102, 145, 1, 22, '#8a6a40');
    rect(99, 167, 7, 2, INK);
    icon('map_lit', 96, 133);
    glow(102, 140, 34, '#ff9a30', 0.55 + 0.08 * pulse(t / 170));
  }
  // The abbey itself leads to its gate, and the churchyard to Edda. Both come before the houses, which stand in front of them.
  button(280, 29, 88, 100, () => enter(G, 'gate'), { place: 'abbey' });
  button(296, 132, 49, 29, () => speak(G, 'edda'), { place: 'yard' });
  for (const k in HOUSES) {
    const h = HOUSES[k];
    button(h.x, BASE - h.h, h.w, h.h + 3, () => enter(G, k), { place: k });
  }
  // everybody in the street, from the back to the front
  button(
    228,
    171,
    26,
    30,
    () => {
      SFX.tick();
      openPlace('board');
    },
    { place: 'board' },
  );
  if (hot === 'board') {
    rect(227, 172, 28, 1, '#ffffff');
    rect(227, 190, 28, 1, '#ffffff');
    rect(227, 172, 1, 19, '#ffffff');
    rect(254, 172, 1, 19, '#ffffff');
  }
  const ready = wish(S),
    hero = leaderOf(S.party),
    // Whoever is new here sees for a moment which of all these people they are.
    fresh = isNew(S) && arrivedAt(S) < 8000,
    L = walkers(t, S, fresh || isNew(S));
  for (const k in PERSONS) {
    const o = PERSONS[k];
    L.push({ y: o.y, draw: () => person(G, k, o, hot === k, next.place === k) });
  }
  let tag = null;
  S.party.forEach((m, i) => {
    const x = 134 - i * 26,
      y = 207 - (i % 2) * 7;
    const word = ready?.m === m,
      on = word ? hot === 'word' : ui.tip?.mate === m.id;
    if (word) button(x - 13, y - 36, 26, 40, () => hear(G, ready.id), { place: 'word' });
    else
      button(
        x - 13,
        y - 36,
        26,
        40,
        () => {
          SFX.tick();
          G.character(m.id);
        },
        { mate: m.id },
      );
    if (on || (fresh && m === hero && !ui.tip))
      tag = () => plate(x, y + 3, `${m.name}, ${className(m).toLowerCase()}${m === hero ? ' (you)' : ''}`, false, on);
    L.push({
      y,
      draw: () => {
        shadow(x, y);
        if (on) edge(m.id, figure(m), Math.round(x - figure(m).width / 2), y - figure(m).height + 1, '#ffffff', 1);
        stand(figure(m), x, y - (Math.floor(t / 620 + i * 0.7) % 2));
        breath(x, y - figure(m).height + 7, i);
      },
      late: () => word && newsSign(x, y - 34),
    });
  });
  for (const o of L.sort((a, b) => a.y - b.y)) o.draw();
  for (const k in HOUSES) {
    const h = HOUSES[k];
    if (next.place !== k && hasNews(S, KEEPER[k])) newsSign(h.x + h.w / 2, h.tip - 11);
  }
  for (const o of L) o.late?.();
  // People have no board to write on, so a name is shown while they are pointed at, or while the arrow is over them.
  for (const k in PERSONS)
    if (hot === k || next.place === k) plate(PERSONS[k].x, PERSONS[k].y + 3, PERSONS[k].n, next.place === k, hot === k);
  if (HOUSES[next.place]) {
    const h = HOUSES[next.place];
    arrow(h.x + h.w / 2, h.tip);
  }
  header(G, 'The town of Vessen, in the middle of winter', next.t);
  const o = PLACES[hot] || PERSONS[hot];
  // The name lies where that line would be.
  if (tag) tag();
  else if (o) footer(`${o.n}: ${o.d}`);
  else {
    const goal = GOALS(S);
    if (goal !== next.t && Shop.goalPlace(goal) === next.place) footer(goal, '#ffe9a0');
  }
  drawParty(G, { empty: () => hiring(G) });
}
/** Whether nobody has explained anything to this party yet. */
const isNew = S => !S.deepest && !S.flags.odile;
/** How long ago the street of this game was first seen since the game was opened. */
let arrival = { seed: null, at: 0 };
function arrivedAt(S) {
  if (arrival.seed !== S.seed) arrival = { seed: S.seed, at: ui.now };
  return ui.now - arrival.at;
}
function person(G, k, o, hot, mark) {
  shadow(o.x, o.y);
  const S = folk(k, k === 'edda');
  if (hot) edge(k, S, Math.round(o.x - S.width / 2), o.y - S.height + 1, '#ffffff', 1);
  else if (mark) edge(k, S, Math.round(o.x - S.width / 2), o.y - S.height + 1, GOLD, 0.6 + 0.4 * pulse(ui.now / 260));
  stand(S, o.x, o.y - (Math.sin(ui.now / 900 + o.x) > 0.3 ? 1 : 0));
  breath(o.x, o.y - 17, o.x, k === 'edda');
  // Somebody who may have something new to say has a small sign overhead.
  if (mark) arrow(o.x, o.y - 25);
  else if (hasNews(G.S, k)) newsSign(o.x, o.y - 34);
  button(o.x - 24, o.y - 28, 48, 44, () => speak(G, k), { place: k });
}
/** Who is found in each house. */
const KEEPER = { forge: 'bastien', inn: 'innkeeper', shop: 'pell', school: 'perpetua', chapel: 'anselm' };
/** Who may have a sign at all. A new party is led from one person to the next: Odile, for whom the arrow is enough, then Joss, then Pell with his skeleton, and then everybody. */
const mayCall = (S, k) => S.deepest > 0 || (!!S.flags.odile && (S.party.length < 2 ? k === 'innkeeper' : calls(S) ? k === 'pell' : true));
const hasNews = (S, k) => !!k && mayCall(S, k) && tells(S, k);
/** The small sign over somebody who may have something new to say. */
function newsSign(x, y) {
  y += Math.round(pulse(ui.now / 400 + x));
  rect(x - 5, y - 2, 11, 12, INK);
  rect(x - 1, y + 10, 4, 2, INK);
  rect(x - 4, y - 1, 9, 10, '#f0e6d0');
  rect(x, y + 9, 2, 2, '#f0e6d0');
  rect(x, y + 1, 1, 4, '#b83a40');
  rect(x, y + 6, 1, 1, '#b83a40');
}
/** Goes into a place from the street. */
function enter(G, k) {
  SFX.shop();
  openPlace(k);
  if (k === 'forge') G.act(Shop.sawForge);
  // Pell calls whoever comes in, once. After that the sign beside him shows that he still needs help.
  if (k === 'shop' && calls(G.S) && !G.S.heard?.[CALLED]) speak(G, 'pell');
}
/** To the people for hire. The first time Joss explains hiring before they are shown. The page stays open behind the conversation, so leaving it leads there. */
function hiring(G) {
  SFX.tick();
  openPlace('hire');
  if (!G.S.flags.spoke_innkeeper) speak(G, 'innkeeper');
}
function speak(G, k) {
  SFX.tick();
  G.act(S => {
    S.flags['spoke_' + k] = 1 + S.deepest;
  });
  G.talk(k);
}
/** Somebody of the party who has something to say about themselves. */
function hear(G, id) {
  SFX.tick();
  G.talk(id);
}
function header(G, title, line) {
  rect(0, 0, W, 28, '#0a080e', 0.72);
  rect(0, 28, W, 1, '#0a080e', 0.4);
  const end = menuButton(G.menu);
  // A long line moves to the right, so that it never lies under the button, and takes the place of the title if it needs two lines.
  const room = W - end - 10,
    L = wrap(line, room);
  if (L.length < 2) mid(W / 2, 4, title, GOLD);
  L.slice(0, 2).forEach((l, i) =>
    text(L.length < 2 ? Math.max(end + 5, (W - tw(l)) >> 1) : end + 5 + ((room - 14 - tw(l)) >> 1), i || L.length < 2 ? 16 : 4, l, CR),
  );
}
const footer = (s, c = CR) => {
  if (!s) return;
  const l = wrap(s, W - 20)[0];
  rect(0, 216, W, 11, '#0a080e', 0.72);
  mid(W / 2, 218, l, c);
};

// ---------- inside

/** The advice that is too long for the line at the gate, in fewer words. */
const LONG = {
  chapel: 'Not everybody is well. Brother Anselm at the chapel can help.',
  odile: 'Odile Marrick knows what the town is short of.',
};
/** The top of every room: where this is, a line about it, and the way back. */
function top(G, title, line, s = 'Back to town', f = back) {
  rect(0, 0, W, 28, '#0a080e', 0.72);
  wideButton(5, 4, 82, s, f, true, 19);
  cursorAt('away');
  mid(W / 2 + 40, 4, title, GOLD);
  mid(W / 2 + 40, 16, line, CR);
}
/** From the people for hire back to the bar. */
function toBar() {
  SFX.tick();
  openPlace('inn');
}
function back() {
  SFX.tick();
  openPlace();
}
const talkButton = (G, x, y, w, k, s) => {
  wideButton(x, y, w, s, () => speak(G, k), true, 18);
  ui.hot.at(-1).tipKey = { talk: k };
};
/** How much of the left side of the inn belongs to Joss and his counter. The people for hire stand to the right of it. */
const COUNTER = 72,
  /** And how long the same counter is at the bar. */
  BAR = 150;
/** Joss behind his counter, with a brass bell on it. He can be clicked as well as the button. */
function innkeeper(G, wide = COUNTER) {
  const x = 32,
    y = 107,
    S = folk('keeper'),
    hot = ui.tip?.talk === 'innkeeper';
  glow(x, 80, 34, '#ffb050', 0.35);
  if (hot) ring('keeper', S, x, y, '#ffffff');
  stand(S, x, y - (Math.floor(ui.now / 700) % 2), 2);
  g.drawImage(
    once('counter' + wide, wide, 38, p => {
      const w = wide - 4;
      p(1, 6, w, 31, INK);
      p(2, 11, w - 2, 25, '#5a3830');
      for (let i = 2; i < w; i += 11) {
        p(i, 11, 1, 25, '#2a1820');
        p(i + 1, 11, 1, 25, '#7a4c38');
      }
      p(0, 5, w + 2, 7, INK);
      p(1, 6, w, 5, '#8a5844');
      p(1, 6, w, 1, '#c89060');
      p(1, 11, w, 1, '#2a1820');
    }),
    0,
    94,
  );
  const bx = 59,
    by = 99;
  rect(bx - 6, by - 2, 13, 3, INK);
  rect(bx - 5, by - 7, 11, 5, INK);
  rect(bx - 3, by - 9, 7, 2, INK);
  rect(bx - 1, by - 11, 3, 2, INK);
  rect(bx - 5, by - 1, 11, 1, '#96602a');
  rect(bx - 4, by - 6, 9, 4, '#e0a840');
  rect(bx - 2, by - 8, 5, 2, '#e0a840');
  rect(bx, by - 10, 1, 2, '#f0d080');
  rect(bx - 3, by - 6, 2, 3, '#fff0b0');
  rect(bx + 3, by - 6, 2, 4, '#96602a');
  if (hasNews(G.S, 'innkeeper')) newsSign(x, 44);
  button(2, 34, 66, 98, () => speak(G, 'innkeeper'), { talk: 'innkeeper' });
}
/** One thing to do in a room, as a wide button: a picture, what it is, and a line or two about it. `go` marks the one that the advice means, which F presses as well. */
function choice(x, y, pic, n, d, ok, fn, { go = false, tip = {} } = {}) {
  const b = { x, y, w: 226, h: 38 },
    on = ok && inBox(b);
  panel(b.x, b.y, b.w, b.h, on || (ok && go) ? GOLD : ok ? '#a88654' : '#5c4a46', on ? '#7a3040' : ok ? '#5a2430' : '#2a2030');
  if (!ok) g.globalAlpha = 0.45;
  if (typeof pic === 'string') icon(pic, x + 7, y + 11);
  else headFrom(pic, x + 5, y + 9, 20);
  g.globalAlpha = 1;
  text(x + 30, y + 5, go ? keyed(n) : n, ok ? CR : DIM);
  wrap(d, 190)
    .slice(0, 2)
    .forEach((l, i) => text(x + 30, y + 16 + i * 10, l, ok ? '#e0b8a8' : '#948aa2'));
  button(x, y, b.w, b.h, ok ? fn : () => SFX.no(), tip);
  Object.assign(ui.hot.at(-1), { s: n, main: go });
  if (go) main = fn;
}
/** What a night at the inn costs, in words. */
const bedOf = S => (nightCost(S) ? `${nightCost(S)} gold` : 'free');
/** What those of the party who cast choose anew: spells, prayers, or both. */
const castsOf = S => {
  const L = choosersOf(S).flatMap(m => m.cls.split('+'));
  return [L.includes('mage') && 'spells', L.includes('cleric') && 'prayers'].filter(Boolean).join(' and ');
};
/** A row of boards for a floor or a wall. */
const boards = (p, x, y, w, h, base, size = 9) => {
  for (let j = 0; j < h; j += 0.5)
    for (let i = 0; i < w; i += 0.5) {
      const k = Math.floor(j / size),
        d = j - k * size,
        e = (i + k * 47) % 60,
        plank = Math.floor((i + k * 47) / 60),
        n = noise(k + 3, plank),
        grain = drift(i / 9 + k * 7, d * 1.5 + n * 40),
        nail = (e === 2 || e === 58) && (Math.abs(d - size * 0.3) < 0.3 || Math.abs(d - size * 0.75) < 0.3);
      let c = blend(base, n > 0.5 ? '#c89060' : '#1c1024', Math.abs(n - 0.5) * 0.4);
      if (d < 0.5 || e < 0.5) c = blend(base, INK, 0.62);
      else if (d < 1) c = blend(c, '#ffd0a0', 0.16);
      else if (d >= size - 0.5) c = blend(c, INK, 0.22);
      else c = nail ? '#1c1420' : blend(c, grain > 0.5 ? '#e0a878' : INK, Math.abs(grain - 0.5) * 0.42);
      p(x + i, y + j, 0.5, 0.5, c);
    }
};
/** Makes a finished picture darker away from its lights. */
function shade(p, q, w, h, lights, dark = '#0c0818') {
  for (let y = 0; y < h; y += 0.5)
    for (let x = 0; x < w; x += 0.5) {
      let v = 0;
      for (const [a, b, r] of lights) v = Math.max(v, 1 - Math.hypot(x - a, (y - b) * 1.2) / r);
      const k = Math.max(0, 0.72 - v * 0.95 + dither(x, y) * 0.07);
      q.globalAlpha = Math.min(0.8, Math.round(k * 16) / 16);
      if (q.globalAlpha) p(x, y, 0.5, 0.5, dark);
    }
  q.globalAlpha = 1;
}

/** A window with the evening behind it, 22 by 28, with its frame around it. */
function evening(p, x, y) {
  p(x - 2, y - 2, 26, 30, '#3a2428');
  for (let j = 0; j < 26; j += 0.5)
    for (let i = 0; i < 22; i += 0.5)
      p(
        x + i,
        y + j,
        0.5,
        0.5,
        i === 10 || i === 11 || j === 12
          ? '#3a2428'
          : blend('#3a2a64', '#d87858', Math.max(0, Math.min(1, (j - 6) / 26 + dither(i, j) * 0.15))),
      );
  // Snow has settled in the corners of the glass.
  for (let i = 0; i < 22; i++)
    if (i !== 10 && i !== 11)
      for (const [low, n] of [
        [26, 4],
        [12, 2],
      ]) {
        const h = Math.round(1 + drift(i / 4, x) * n);
        p(x + i, y + low - h, 1, h, i % 11 < 4 ? '#c8bce0' : '#a498c8');
      }
  p(x - 3, y + 28, 28, 2, '#a87850');
}
/** The snow outside a window. It stays behind the glass: nothing white may drift through a room, where it looks like snow indoors. */
function outsideOf(t, x, y) {
  for (let i = 0; i < 5; i++) {
    const b = (t * 0.012 + noise(i, x) * 90) % 22,
      a = Math.floor((noise(x, i) * 20 + Math.sin(t / 1300 + i) * 2 + 20) % 20);
    rect(x + a + (a > 9 ? 2 : 0), y + b, 1, 1, '#ffffff', 0.8);
  }
}
const INN_WINDOWS = [146, 186, 384, 424],
  SCHOOL_WINDOWS = [338, 88],
  /** The dark part of the blackboard. */
  BOARD = { x: 192, y: 32, w: 134, h: 46 };

const ROOM = {
  inn: (p, q) => {
    boards(p, 0, 0, W, 86, '#5c3a30', 12);
    for (let x = 0; x < W; x += 0.5)
      for (let y = 64; y < 84; y += 0.5) p(x, y, 0.5, 0.5, x % 12 === 0 ? '#2a1820' : x % 12 === 1 ? '#7a4c38' : '#583630');
    p(0, 63, W, 2, '#8a5844');
    boards(p, 0, 86, W, 142, '#6e4634', 6);
    for (const x of [0, 118, 238, 358, 472]) beam(p, x, 24, 8, 64);
    beam(p, 0, 24, W, 7);
    beam(p, 0, 82, W, 5);
    // the bar with its shelves
    p(10, 61, 100, 2, '#a87850');
    for (let i = 0; i < 20; i++)
      for (const y of [61]) {
        const c = ['#5a9a58', '#c04848', '#7058b0', '#c8a050', '#58a0c8', '#d8d0c0'][Math.floor(noise(i, y) * 6)],
          h = 5 + Math.floor(noise(i, y + 1) * 5);
        bottle(p, 12 + i * 5, y, 3, h, c);
      }
    // the fire
    stone(p, 262, 34, 62, 52, '#6a5664', 9);
    p(256, 46, 74, 4, '#8a5c40');
    p(256, 46, 74, 1, '#c08c58');
    p(275, 56, 36, 30, '#1c0e18');
    for (let i = 0; i < 3; i++) p(279 + i * 4, 82 - i * 2, 24 - i * 4, 2, '#5c3a28');
    for (const [x, h] of [
      [262, 6],
      [270, 8],
      [312, 5],
      [320, 9],
    ]) {
      p(x, 46 - h, 4, h, '#c8b898');
      p(x, 46 - h, 1, h, '#fff0d0');
    }
    // windows with the evening behind them, and a barrel or two
    for (const x of INN_WINDOWS) evening(p, x, 44);
    for (const [x, y] of [
      [128, 78],
      [139, 78],
      [462, 78],
      [348, 78],
    ])
      barrel(p, x, y);
    shade(p, q, W, 228, [
      [293, 74, 230],
      [60, 50, 120],
      [425, 60, 90],
    ]);
  },
  forge: (p, q) => {
    stone(p, 0, 0, W, 92, '#54465a', 13);
    boards(p, 0, 92, W, 136, '#3e323e', 10);
    beam(p, 0, 26, W, 7);
    for (let i = 0; i < 13; i++) {
      const x = 16 + i * 12,
        h = 22 + ((i * 7) % 14);
      p(x, 33, 1, 3, '#2c2834');
      p(x - 1, 36, 3, h - 6, i % 3 ? '#a8b0c4' : '#7a8298');
      p(x - 1, 36, 1, h - 6, '#e0e8f4');
      p(x - 3, 30 + h, 7, 2, '#c09040');
      p(x, 32 + h, 1, 5, '#6a4030');
    }
    stone(p, 196, 34, 90, 60, '#6a4c50', 9);
    p(190, 52, 102, 4, '#8a6460');
    p(190, 52, 102, 1, '#d09a80');
    for (let j = 0; j < 30; j += 0.5)
      for (let i = 0; i < 60; i += 0.5)
        p(
          211 + i,
          62 + j,
          0.5,
          0.5,
          blend('#fff0a0', '#6a1c1c', Math.min(1, Math.hypot((i - 30) / 34, (j - 26) / 26) + dither(i, j) * 0.2)),
        );
    for (let i = 0; i < 5; i++) {
      p(310 + i * 26, 40, 20, 24, '#2a1a22');
      p(312 + i * 26, 42, 16, 18, ['#8a90a8', '#a07040', '#6c7488', '#b04040', '#8a90a8'][i]);
      p(312 + i * 26, 42, 16, 1, '#f0e8e0');
      p(319 + i * 26, 42, 2, 18, '#d6dce6');
      p(314 + i * 26, 60, 12, 2, '#5c5468');
    }
    // the hood of the chimney, and coals along the front of the hearth
    for (let j = 0; j < 14; j++) p(204 - j * 0.9, 38 + j, 74 + j * 1.8, 1, blend('#7a5860', INK, j % 5 === 0 ? 0.4 : 0.08));
    for (let i = 0; i < 28; i++) {
      const h = 2 + Math.floor(noise(i, 5) * 4);
      p(213 + i * 2, 92 - h, 2, h, ['#ff8a28', '#c83a20', '#5a2020', '#ffd060'][Math.floor(noise(i, 6) * 4)]);
    }
    // the workbench under the blades, with tongs and hammers
    p(12, 78, 92, 4, '#a06c44');
    p(12, 78, 92, 1, '#d09a64');
    p(12, 82, 92, 2, '#2a1a22');
    for (const x of [15, 96]) {
      p(x, 84, 5, 20, '#6a4030');
      p(x, 84, 1, 20, '#96603c');
    }
    for (const x of [24, 40]) {
      p(x, 76, 11, 2, '#8a5c40');
      p(x + 8, 73, 5, 5, '#8890a8');
      p(x + 8, 73, 5, 1, '#d6dce6');
    }
    p(60, 77, 16, 1, '#7a8298');
    p(60, 75, 14, 1, '#a8b0c4');
    p(70, 75, 2, 3, '#4a4a5c');
    p(82, 71, 10, 7, '#5a3a2c');
    p(82, 71, 10, 1, '#a87850');
    for (let i = 0; i < 4; i++) p(83 + i * 2, 68 + (i % 2), 1, 3, '#c0c8d8');
    crate(p, 36, 94, '#4a4454');
    crate(p, 54, 94, '#8a6a58');
    // the anvil on its block, with a blade still hot from the fire
    p(122, 92, 26, 12, '#6a4030');
    p(122, 92, 26, 1, '#a06a40');
    for (let i = 0; i < 26; i += 5) p(122 + i, 93, 1, 11, '#472a26');
    p(127, 86, 16, 3, '#4a5068');
    p(123, 89, 24, 3, '#5c647c');
    p(118, 79, 34, 7, '#788098');
    p(112, 80, 6, 4, '#788098');
    p(109, 80, 3, 2, '#788098');
    p(109, 79, 43, 1, '#e0e8f4');
    p(118, 85, 34, 1, '#3a4058');
    p(116, 77, 30, 2, '#ff9a30');
    p(118, 77, 22, 1, '#fff0a0');
    p(146, 77, 8, 2, '#5c3a28');
    // the bellows beside the hearth, and the water that the blades are cooled in
    for (let i = 0; i < 26; i++) {
      const h = 2 + i * 0.55;
      p(288 + i, 84 - h / 2, 1, Math.ceil(h), i % 5 === 4 ? '#4a2424' : '#94503c');
      p(288 + i, 84 - h / 2, 1, 2, '#c08c58');
      p(288 + i, 84 + h / 2 - 1, 1, 2, '#7a4c38');
    }
    p(283, 83, 6, 2, '#a8b0c4');
    p(298, 92, 4, 12, '#5a3428');
    for (const x of [424, 442]) {
      barrel(p, x, 80);
      barrel(p, x, 91);
    }
    p(425, 80, 6, 2, '#58a0c8');
    p(425, 80, 3, 1, '#c0e8ff');
    p(454, 70, 2, 34, '#6a4030');
    p(472, 70, 2, 34, '#6a4030');
    for (let j = -11; j <= 11; j++) {
      const r = Math.sqrt(121 - j * j);
      p(464 - r, 82 + j, r * 2, 1, '#8c8494');
      p(464 - r, 82 + j, 2, 1, '#c4bccc');
    }
    p(462, 80, 4, 4, '#3a2a34');
    shade(p, q, W, 228, [
      [241, 86, 300],
      [420, 66, 130],
      [60, 66, 140],
    ]);
  },
  chapel: (p, q) => {
    stone(p, 0, 0, W, 100, '#6a607c', 15);
    for (let y = 100; y < 228; y += 0.5)
      for (let x = 0; x < W; x += 0.5) {
        const s = 14 + (y - 100) * 0.2,
          k = Math.floor((x - 240) / s) + Math.floor((y - 100) / (4 + (y - 100) * 0.06));
        p(x, y, 0.5, 0.5, k & 1 ? '#5c5270' : '#463c5c');
      }
    const G = ['#ff8a48', '#58a8f0', '#ffd860', '#c858a8', '#6ad4a0', '#f05858'];
    for (const [x, w, h] of [
      [40, 30, 56],
      [118, 30, 56],
      [222, 38, 62],
      [332, 30, 56],
      [410, 30, 56],
    ])
      for (let j = 0; j < h; j += 0.5)
        for (let i = 0; i < w; i += 0.5) {
          const r = w / 2,
            d = j < r ? Math.hypot(i + 0.5 - r, j + 0.5 - r) : Math.abs(i + 0.5 - r);
          if (d > r) continue;
          const lead = i % 7 === 3 || (j + (i > r ? 4 : 0)) % 8 === 0,
            gold = x === 222 && Math.hypot(i + 0.5 - r, j - 26) < 9;
          p(
            x + i,
            32 + j,
            0.5,
            0.5,
            d > r - 2
              ? '#a090b0'
              : gold
                ? Math.hypot(i + 0.5 - r, j - 26) < 5
                  ? '#fff4c8'
                  : '#ffd860'
                : lead
                  ? '#2a1c34'
                  : blend(G[Math.floor(noise(Math.floor(i / 7) + x, Math.floor(j / 8)) * 6)], '#301c48', 0.12 + (j / h) * 0.3),
          );
        }
    p(196, 104, 90, 5, '#d8d0e0');
    p(196, 104, 90, 1, '#ffffff');
    stone(p, 202, 109, 78, 18, '#7c7290', 9);
    p(214, 104, 54, 9, '#c83a4a');
    p(214, 112, 54, 1, '#f0c050');
    for (const x of [204, 276]) {
      p(x, 92, 3, 12, '#f0e8d0');
      p(x - 2, 103, 7, 2, '#c08c38');
    }
    p(239, 88, 4, 16, '#f0c050');
    p(234, 92, 14, 4, '#f0c050');
    p(239, 88, 1, 16, '#fff0b0');
    shade(p, q, W, 228, [
      [241, 90, 230],
      [60, 60, 130],
      [420, 60, 130],
    ]);
  },
  shop: (p, q) => {
    boards(p, 0, 0, W, 228, '#6a4a3a', 13);
    beam(p, 0, 26, W, 6);
    for (const y of [54, 78]) {
      p(150, y, 320, 3, '#a87850');
      p(150, y + 3, 320, 1, '#2a1a22');
    }
    for (let i = 0; i < 38; i++)
      for (const y of [54, 78]) {
        const n = noise(i, y),
          x = 154 + i * 8.3,
          c = ['#c04848', '#5a9a58', '#7058b0', '#c8a050', '#58a0c8', '#c87838'][Math.floor(noise(i, y + 5) * 6)];
        if (n < 0.3) {
          bottle(p, Math.round(x) + 1, y, 4, 8, c);
        } else if (n < 0.55) {
          const X = Math.round(x);
          for (const [o, k] of [
            [0, c],
            [2.5, blend(c, '#c8a050', 0.5)],
          ]) {
            p(X + o / 5, y - 5 + o, 6.5, 2.5, blend(k, INK, 0.3));
            p(X + o / 5, y - 5 + o, 6.5, 0.5, blend(k, '#ffffff', 0.4));
            p(X + o / 5 + 5, y - 4.5 + o, 1.5, 1.5, '#e8dcc0');
          }
        } else if (n < 0.8) {
          const X = Math.round(x);
          for (const [o, w, h, k] of [
            [0, 3, 11, c],
            [3, 3, 9, blend(c, INK, 0.4)],
          ]) {
            p(X + o, y - h, w, h, k);
            p(X + o, y - h, 0.5, h, blend(k, '#ffffff', 0.35));
            p(X + o + w - 0.5, y - h, 0.5, h, blend(k, INK, 0.5));
            for (const t of [1.5, h - 3]) p(X + o, y - h + t, w, 0.5, '#e0c080');
          }
        } else {
          const X = Math.round(x) + 1;
          p(X, y - 4, 5, 4, '#b88a50');
          p(X, y - 4, 4.5, 1.5, '#ecc888');
          p(X + 0.5, y - 5, 4, 1.5, '#d8b070');
          p(X + 1, y - 5, 2, 0.5, '#fff0c8');
          p(X + 4.5, y - 3, 0.5, 3, '#7a5430');
        }
      }
    for (const x of [148, 308, 470]) beam(p, x, 32, 4, 62);
    evening(p, 14, 42);
    // bunches of herbs hung up to dry, and a lamp
    for (const [x, c, d] of [
      [48, '#5a8a48', '#3a6438'],
      [60, '#a878c0', '#5c4478'],
      [72, '#c8a050', '#7a6438'],
      [84, '#5a8a48', '#3a6438'],
      [134, '#c86a58', '#74403c'],
    ]) {
      p(x + 3, 32, 1, 4, '#2c2834');
      p(x + 2, 36, 3, 2, '#d8c090');
      for (let i = 0; i < 12; i += 0.5)
        for (let j = -(i >> 2) - 1; j <= (i >> 2) + 1; j += 0.5) p(x + 3 + j, 38 + i, 0.5, 0.5, noise(x + j, i) > 0.45 ? c : d);
    }
    p(121, 32, 1, 7, '#2c2834');
    p(117, 39, 9, 2, '#8a5c3c');
    p(118, 41, 7, 8, '#ffd870');
    p(119, 42, 3, 5, '#fff8d8');
    p(117, 49, 9, 1, '#8a5c3c');
    // the counter with the scales, and what the potions are made of
    p(4, 81, 60, 4, '#b07c50');
    p(4, 81, 60, 1, '#e0ac74');
    p(4, 85, 60, 10, '#5a3830');
    for (let i = 4; i < 64; i += 10) p(i, 85, 1, 10, '#2a1820');
    p(24, 65, 2, 15, '#e0a840');
    p(20, 79, 10, 2, '#96602a');
    p(13, 66, 24, 1, '#f0d080');
    for (const x of [13, 36]) {
      p(x, 67, 1, 6, '#96602a');
      p(x - 4, 73, 9, 2, '#e0a840');
    }
    p(33, 71, 6, 2, '#5a8a48');
    p(48, 74, 9, 7, '#c8b088');
    p(50, 72, 5, 2, '#a08858');
    p(48, 74, 2, 7, '#e8d8b0');
    bottles(p, 70, 85);
    crate(p, 84, 85, '#8ab84a');
    bottles(p, 77, 75);
    barrel(p, 134, 83);
    shade(p, q, W, 228, [
      [310, 62, 300],
      [121, 50, 150],
      [30, 70, 120],
    ]);
  },
  school: (p, q) => {
    boards(p, 0, 0, W, 90, '#6a5a50', 12);
    beam(p, 0, 22, W, 6);
    boards(p, 0, 88, W, 140, '#6e4e3c', 7);
    for (let x = 0; x < W; x++) p(x, 70, 1, 18, x % 10 === 0 ? '#2a1c24' : x % 10 === 1 ? '#6a5a64' : '#4a4050');
    p(0, 68, W, 2, '#9a7a5c');
    p(0, 86, W, 2, '#2a1a22');
    // the blackboard. What is written on it comes later: see chalk().
    const { x: bx, y: by, w: bw, h: bh } = BOARD;
    p(bx - 3, by - 3, bw + 6, bh + 6, '#a07048');
    p(bx - 3, by - 3, bw + 6, 1, '#d8a068');
    for (let y = 0; y < bh; y += 0.5)
      for (let x = 0; x < bw; x += 0.5) p(bx + x, by + y, 0.5, 0.5, drift(x / 21, y / 9) > 0.62 ? '#2a4238' : '#22382f');
    p(bx + 5, by + bh + 1, 5, 2, '#ffffff');
    p(bx + 13, by + bh + 1, 3, 2, '#f0a0a0');
    p(bx + bw - 21, by + bh, 10, 3, '#c0a890');
    // bookshelves
    for (const x0 of [120, 408]) {
      p(x0, 28, 64, 58, '#3a2428');
      p(x0, 28, 64, 2, '#a87850');
      p(x0, 28, 2, 58, '#8a5c40');
      p(x0 + 62, 28, 2, 58, '#5a3830');
      for (let r = 0; r < 4; r++) {
        const y = 43 + r * 14;
        p(x0 + 2, y, 60, 2, '#8a5c40');
        for (let x = x0 + 3, i = 0; x < x0 + 58; i++) {
          const v = noise(i + x0, r),
            w = 2 + Math.floor(v * 3),
            h = 7 + Math.floor(noise(i, r + x0) * 5),
            c = ['#a04840', '#4a6a90', '#6a8a50', '#c09848', '#75548c', '#8a6a50'][Math.floor(noise(i + 9, r + x0) * 6)];
          if (v > 0.1) {
            p(x, y - h, w, h, c);
            p(x, y - h, 0.5, h, blend(c, '#ffffff', 0.4));
            p(x + w - 0.5, y - h, 0.5, h, blend(c, INK, 0.5));
            p(x, y - h, w, 0.5, blend(c, '#ffffff', 0.25));
            p(x, y - h + 1.5, w, 0.5, '#e0c080');
            p(x, y - 2.5, w, 0.5, '#e0c080');
          }
          x += w + (v > 0.85 ? 3 : 0);
        }
      }
    }
    for (const x of SCHOOL_WINDOWS) evening(p, x, 36);
    // the globe, the desk of the schoolmistress and the benches
    p(384, 78, 8, 2, '#a87840');
    p(387, 72, 2, 8, '#a87840');
    for (let j = -8; j <= 8; j += 0.5)
      for (let i = -8; i <= 8; i += 0.5)
        if (i * i + j * j < 68)
          p(
            388 + i,
            64 + j,
            0.5,
            0.5,
            blend(
              drift((i + 20) / 4, (j + 20) / 4) > 0.52 ? '#7a9a58' : '#4a80a8',
              i + j < -5 ? '#ffffff' : INK,
              i + j < -5 ? 0.25 : Math.max(0, (i + j) / 28),
            ),
          );
    p(218, 92, 76, 4, '#b07c50');
    p(218, 92, 76, 1, '#e0ac74');
    p(222, 96, 68, 18, '#6a4434');
    p(222, 96, 68, 1, '#2a1a22');
    p(226, 88, 14, 4, '#a04840');
    p(228, 85, 12, 3, '#4a6a90');
    p(272, 84, 3, 8, '#f0e8d0');
    p(269, 91, 9, 2, '#c08c38');
    for (const [y, w] of [
      [134, 96],
      [172, 116],
      [206, 136],
    ])
      for (const x of [240 - w - 24, 264]) {
        p(x, y, w, 4, '#a87850');
        p(x, y, w, 1, '#d8a068');
        p(x + 5, y + 4, 4, 14, '#5a3830');
        p(x + w - 9, y + 4, 4, 14, '#5a3830');
        p(x + w / 2, y - 2, 10, 2, '#e8dcc0');
      }
    shade(p, q, W, 228, [
      [273, 66, 260],
      [100, 50, 130],
      [430, 50, 130],
    ]);
  },
};
/** A picture as large as the screen above the row of portraits, painted once, without the light of the sunset. */
export const indoors = (k, fn) =>
    once('room' + k, W, 228, (p, q) => {
      outdoors(false);
      fn(p, q);
      outdoors(true);
    }),
  room = k => indoors(k, ROOM[k]);

/** What moves in each room. */
const LIFE = {
  inn(t) {
    for (const x of INN_WINDOWS) outsideOf(t, x, 44);
    glow(293, 72, 70, '#ff8a30', 0.55 + 0.1 * pulse(t / 110));
    flame(g, 287, 83, Math.floor(t / 120) % 2);
    flame(g, 298, 83, Math.floor(t / 140) % 2 === 0, 2);
    glow(40, 50, 40, '#ffb050', 0.25);
  },
  forge(t) {
    glow(241, 82, 60, '#ff7020', 0.6 + 0.12 * pulse(t / 90));
    glow(130, 78, 22, '#ff8a28', 0.5 + 0.1 * pulse(t / 300));
    for (let i = 0; i < 9; i++) {
      const k = (t / 1100 + i / 9) % 1;
      rect(228 + noise(i) * 26 + Math.sin(k * 6 + i) * 5, 86 - k * 50, 1, 1, i % 2 ? '#ffd060' : '#ff8a28', 1 - k);
    }
  },
  chapel(t) {
    for (const x of [205, 277]) {
      glow(x + 1, 89, 18, '#ffb050', 0.7 + 0.1 * pulse(t / 130 + x));
      rect(x, 88 + (Math.floor(t / 150 + x) % 2), 2, 4, '#ffe98a');
    }
  },
  shop(t) {
    outsideOf(t, 14, 42);
    glow(121, 45, 40, '#ffb050', 0.5 + 0.05 * pulse(t / 170));
  },
  school(t) {
    for (const x of SCHOOL_WINDOWS) outsideOf(t, x, 36);
    glow(273, 83, 34, '#ffb050', 0.6 + 0.08 * pulse(t / 130));
    rect(273, 81 + (Math.floor(t / 150) % 2), 2, 3, '#ffe98a');
  },
};
const drawRoom = k => {
  g.drawImage(room(k), 0, 0);
  LIFE[k](ui.now);
};

/** What Miss CJ has written on the blackboard, by the level that the party reaches next. It helps with what waits there, and gives away nothing about the story. */
const LESSONS = [
  'Skeletons are dry bones. Hammers and maces break them.',
  'A ghoul can paralyse you. An Antidote ends that.',
  'The dead fear a cleric. Turn Undead makes them run.',
  'Trolls heal fast. Only fire or acid stops that.',
  'It is hot down there. Drink Fire Resistance first.',
  'Sleep well, pack potions, and ask for a blessing.',
];
export const lessonOf = S => {
  const d = Math.min(LESSONS.length, (S.deepest || 0) + 1);
  return { n: `A hint for level ${d}`, t: LESSONS[d - 1] };
};
function chalk(S) {
  const { n, t } = lessonOf(S),
    c = BOARD.x + BOARD.w / 2;
  mid(c, BOARD.y + 3, n, '#f0d890', false);
  rect(c - (tw(n) >> 1), BOARD.y + 12, tw(n), 1, '#f0d890', 0.6);
  wrap(t, BOARD.w - 8).forEach((l, i) => mid(c, BOARD.y + 15 + i * 10, l, '#dcead8', false));
}
/** The room that somebody is spoken to in, and for the people in the street, the part of it where they stand, twice as large: its left and its top. */
const AT_HOME = {
    innkeeper: 'inn',
    'past:gift': 'inn',
    bastien: 'forge',
    anselm: 'chapel',
    perpetua: 'school',
    pell: 'shop',
    'lesson:call': 'shop',
    'lesson:won': 'shop',
    'lesson:lost': 'shop',
  },
  OUTSIDE = { odile: [195, 12], edda: [240, 62] };
/** What is behind a conversation in Vessen. False if that person has no place there. */
export function drawBehind(S, id) {
  if (AT_HOME[id]) {
    drawRoom(AT_HOME[id]);
    if (id === 'perpetua') {
      // Her words lie over a part of it, so it is not read out here.
      const words = ui.words;
      ui.words = null;
      chalk(S);
      ui.words = words;
    }
  } else if (OUTSIDE[id]) {
    const [x, y] = OUTSIDE[id];
    g.save();
    g.translate(-x * 2, -y * 2);
    g.scale(2, 2);
    drawFar(ui.now, S);
    g.restore();
  } else return false;
  return true;
}

/** The upper left of a shop: its keeper in a frame, who can be clicked as well as the button, and what can be done beside buying. */
function keeper(G, k, name, line) {
  const x = LEFT.x,
    y = 32,
    S = G.S,
    [spot, X] = { bastien: ['forge', 180], pell: ['shop', 110] }[k],
    last = Shop.lastDeal(S);
  panel(x, y, LEFT.w, 40, '#a88654', '#17121f');
  g.save();
  g.beginPath();
  g.rect(x + 2, y + 2, 54, 36);
  g.clip();
  g.translate(35 - X, -8);
  drawRoom(spot);
  if (ui.tip?.talk === k) ring(k, folk(k), X, 94, '#ffffff');
  stand(folk(k), X, 94 - (Math.floor(ui.now / 600) % 2), 2);
  g.restore();
  if (hasNews(S, k)) newsSign(x + 49, 37);
  rect(x + 56, y + 2, 1, 36, '#a88654');
  button(x + 2, y + 2, 54, 36, () => speak(G, k), { talk: k });
  wideButton(x + 60, y + 3, 84, `Talk to ${name}`, () => speak(G, k), true, 16);
  ui.hot.at(-1).tipKey = { talk: k };
  wideButton(
    x + 147,
    y + 3,
    80,
    last?.by[0] ? `Undo: ${last.by[0] < 0 ? '+' : ''}${-last.by[0]} gold` : 'Undo',
    () => {
      if (!G.act(Shop.undo)) return;
      SFX.tick();
      mark(null);
    },
    Shop.canUndo(S, last),
    16,
  );
  if (last) {
    if (!Shop.canUndo(S, last)) button(x + 147, y + 3, 80, 16);
    ui.hot.at(-1).tipKey = { undo: 1 };
  }
  if (k === 'bastien' && Shop.hasBronze(S)) {
    wideButton(
      x + 60,
      y + 21,
      167,
      'Work with bell bronze',
      () => {
        SFX.tick();
        pouring = {
          id: (S.party.find(m => !m.core) || S.party.find(m => !m.core2) || S.party[0]).id,
          k: 'ember',
        };
      },
      true,
      16,
    );
    ui.hot.at(-1).tipKey = { bronze: 1 };
  } else if (k === 'pell' && Shop.partsOf(S).length) {
    wideButton(
      x + 60,
      y + 21,
      167,
      `Sell trap parts: ${Shop.partsWorth(S)} gold`,
      () => {
        if (G.act(Shop.sellParts)) SFX.coins();
      },
      true,
      16,
    );
    ui.hot.at(-1).tipKey = { parts: 1 };
  } else text(x + 62, y + 26, line, DIM);
}
/** Both shops: the keeper and the goods on the left, one person with their bag on the right, and the box that explains what is marked below the goods. */
function store(G, shop) {
  const S = G.S,
    forge = shop === 'forge',
    m = Shop.member(S, held.who) || S.party[0],
    finds = Shop.findsAt(S, forge),
    // The finds come first at the forge, because there can be more weapons than one page holds.
    all = forge ? [...finds, ...Shop.armsFor(S)] : ['potion', ...Shop.brewsFor(S), 'camp', ...finds],
    itOf = k => (isPlain(k) || finds.includes(k) ? k : Shop.newArm(k)),
    suits = k => isPlain(k) || Shop.suits(itOf(k), m),
    more = all.filter(k => !suits(k)).length,
    goods = all.filter(k => shelf.all || held.many || suits(k)),
    tip = ui.tip;
  held.who = m.id;
  // What was marked can be sold out, or handed on.
  if (held.sel && ((held.sel.good !== undefined && !goods.includes(held.sel.good)) || held.sel.pack >= Shop.packOf(m).length)) mark(null);
  if (forge) g.drawImage(room('forge'), 0, 0);
  else
    g.drawImage(
      indoors('shopwall', (p, q) => {
        boards(p, 0, 0, W, 228, '#5a4034', 13);
        shade(p, q, W, 228, [[90, 70, 260]]);
      }),
      0,
      0,
    );
  rect(0, 28, W, 200, '#0a080e', 0.4);
  top(
    G,
    forge ? "Bastien's forge" : "Pell's shop",
    (!forge && Shop.threeForTwo(S) && 'Special offer: three healing potions for the price of two.') ||
      (!forge && whyPrice(S)) ||
      'Click a picture to see what it is. Only a button buys, sells or equips it.',
  );
  if (forge) keeper(G, 'bastien', 'Bastien', 'Pays half for what is sold.');
  else keeper(G, 'pell', 'Pell', 'Pays half for what is sold.');
  // Ten in a row at the forge, which has many weapons. Pell has fewer things.
  const n = CELL,
    cols = forge ? 10 : 6,
    pages = Math.ceil(goods.length / (cols * 2)) || 1,
    page = Math.min(shelf.page, pages - 1);
  if (!held.many)
    goods.slice(page * cols * 2, (page + 1) * cols * 2).forEach((k, i) => {
      const X = Math.round(LEFT.x + 4 + (i % cols) * (forge ? 22.6 : 37.6) + (forge ? 0 : 6)),
        y = 75 + Math.floor(i / cols) * 30,
        plain = isPlain(k),
        it = itOf(k),
        cost = plain ? Shop.totalOf(S, k) : Shop.askedFor(S, it);
      cell(X, y, n, plain ? k : picFor(it, m), {
        plus: plain ? 0 : it.k ? it.plus : numberOf(it),
        tone: plain ? [] : it.k ? shadeOf(it.plus) : shadeOf(numberOf(it), true),
        on: held.sel?.good === k,
        hot: tip?.good === k,
        no: !suits(k),
      });
      mid(X + n / 2, y + n + 1, plain && !Shop.sells(S, k === 'camp' ? k : 'potion') ? 'None' : cost, cost > S.gold ? '#c07868' : OR);
      button(
        X,
        y,
        n,
        n,
        () => {
          SFX.tick();
          mark({ good: k });
        },
        { good: k },
      );
      cursorAt('start');
    });
  // What is left out, and how to see it.
  const label = (x, w, s, fn, tipKey) => {
    text(x, 136, s, inBox({ x: x - 2, y: 133, w: w + 4, h: 12 }) ? GOLD : OR);
    button(
      x - 2,
      133,
      w + 4,
      12,
      () => {
        SFX.tick();
        fn();
      },
      tipKey,
    );
  };
  if (!held.many) {
    const s = shelf.all ? 'Show less' : `Show all (${more} more)`,
      p = `More (${page + 1} of ${pages})`;
    if (more)
      label(
        LEFT.x + 5,
        tw(s),
        s,
        () => {
          shelf.all = !shelf.all;
          shelf.page = 0;
        },
        { showall: 1 },
      );
    if (pages > 1) label(LEFT.x + LEFT.w - 5 - tw(p), tw(p), p, () => (shelf.page = (page + 1) % pages), { shelf: 1 });
  }
  drawDoll(G, m);
  const last = Shop.lastDeal(S);
  main = held.many
    ? drawMany(G, 75)
    : drawBox(G, m, {
        shop,
        idle:
          tip?.undo && last
            ? { n: 'Undo', d: `This takes back: ${last.t}.`, note: last.by[0] > 0 ? `It needs ${last.by[0]} gold.` : '' }
            : tip?.parts
              ? {
                  n: Shop.partsOf(S).length > 1 ? `Trap parts (${Shop.partsOf(S).length})` : 'Trap parts',
                  d: 'Springs, blades and hooks from traps that were disarmed. They belong to the whole party.',
                  // Every set has its own value, and there may be more of them than there is room for.
                  note:
                    Shop.partsOf(S).length < 13
                      ? `Worth ${Shop.partsOf(S)
                          .map(q => q.n)
                          .join(' + ')} gold.`
                      : '',
                }
              : tip?.showall
                ? shelf.all
                  ? { n: 'Show less', d: `Hides what ${m.name} can't use.` }
                  : { n: 'Show all', d: `Also shows what ${m.name} can't use. Somebody else may want it.` }
                : tip?.bronze
                  ? { n: 'Bell bronze', d: `Bronze from the lower foundry gives a weapon a power of its own, for ${CORE_COST} gold.` }
                  : {
                      n: `For ${m.name}`,
                      d: forge
                        ? `Buy weapons and armour on the left, or choose the weapon or the armour that ${m.name} wears to improve it.${
                            Shop.mayTrade(m) ? ` The ${WEAPONS[weaponOf(m)].n} can be swapped once, for free.` : ''
                          }`
                        : `What you buy here goes into ${m.name}'s bag. To buy for somebody else, use the arrows beside the name.`,
                      note: Shop.packOf(m).some(it => !Shop.suits(it, m)) ? `${m.name} can't use the faded things in the bag.` : '',
                    },
      });
  drawParty(G, { on: m.id, quiet: 1, pick: q => lookAt(q.id) });
  keys = (d, across) => {
    if (held.many) {
      if (across) count(S, d);
      else turn(S, d);
      return;
    }
    if (across) return turn(S, d);
    const s = held.sel,
      key = s && Object.keys(s)[0],
      L = key === 'pack' ? Shop.packOf(m).map((_, i) => i) : key === 'spot' ? SPOTS.map(o => o.i) : goods,
      i = s ? L.indexOf(s[key]) : d > 0 ? -1 : 0;
    const to = (i + d + L.length) % L.length;
    mark({ [key || 'good']: L[to] });
    if (L === goods) shelf.page = Math.floor(to / (cols * 2));
  };
}
/** Which page of a shelf is shown, and whether also what the person who is shown cannot use. */
const shelf = { page: 0, all: false };
/** Moves the choice in a list with the arrow keys. */
let keys = null,
  /** Whether the party has slept, or has had a lesson from Miss CJ, since it came in. */
  slept = false,
  taught = false;
const INSIDE = {
  /** The notice board, close enough to read. */
  board(G) {
    const S = G.S;
    drawFar();
    rect(0, 0, W, 228, '#0a0818', 0.6);
    top(G, 'The notice board', 'News and notices');
    rect(8, 33, 464, 192, '#2c1a18');
    rect(10, 35, 460, 188, '#6a4636');
    for (let y = 58; y < 222; y += 24) rect(10, y, 460, 1, '#4a2e28');
    noticesFor(S).forEach((q, i) => {
      const x = 18 + (i % 2) * 226 + (i === 2 ? 4 : 0),
        y = 41 + (i >> 1) * 90 + (i === 1 ? 3 : 0),
        w = 214,
        h = 84;
      rect(x + 2, y + 3, w, h, '#2c1a18', 0.6);
      rect(x, y, w, h, i % 3 ? '#e0d0aa' : '#eadcba');
      rect(x, y + h - 1, w, 1, '#b8a47c');
      rect(x + w / 2 - 1, y + 2, 3, 3, '#a03038');
      rect(x + w / 2 - 1, y + 2, 1, 1, '#ff9a8a');
      text(x + 7, y + 8, q.n, '#7a2430', false);
      wrap(q.t, w - 14).forEach((l, j) => text(x + 7, y + 21 + j * 10, l, '#2a1810', false));
      signature(x + w - 9, y + h - 7, q.by, '#4a2c20');
    });
    drawParty(G);
  },
  /** The bar, with Joss behind it and the party in front of it, and everything that can be done at the inn. */
  inn(G) {
    const S = G.S,
      t = ui.now,
      weary = tired(S),
      free = Shop.MOST - S.party.length,
      casts = castsOf(S),
      // Which of these the arrow in the street has led here for.
      go = Shop.advice(S).place !== 'inn' ? '' : weary && !Shop.alone(S) ? 'night' : 'hire';
    main = null;
    drawRoom('inn');
    top(
      G,
      'The inn',
      slept
        ? 'You have all slept well, and everybody is rested.'
        : Shop.alone(S)
          ? 'Nobody goes into the abbey alone. You can hire companions here.'
          : weary
            ? 'Some of you are tired. A night here brings back spells and arrows.'
            : 'It is warm in here. What would you like to do?',
    );
    glow(190, 104, 60, '#ffb050', 0.25);
    S.party.forEach((m, i) => {
      const x = 184 + i * 50;
      shadow(x, 126, 26);
      stand(figure(m, true), x, 126 - (Math.floor(t / 620 + i * 0.7) % 2), 2);
    });
    innkeeper(G, BAR);
    panel(5, 130, 470, 88, '#a88654', '#17121f');
    choice(
      11,
      134,
      figure(S.recruits[0] || S.party.at(-1)),
      'Hire somebody',
      free
        ? `There is room for ${['', 'one', 'two', 'three'][free]} more in the party.`
        : 'The party is full, but you can look, or let somebody go.',
      true,
      () => hiring(G),
      { go: go === 'hire' },
    );
    choice(
      243,
      134,
      'sleep',
      `Spend the night: ${bedOf(S)}`,
      !weary
        ? 'Nobody is tired, so there is no need to pay for a bed.'
        : nightCost(S)
          ? '3 gold each. Brings back spells and arrows, but heals nobody.'
          : 'You cannot pay, so Joss asks for nothing. Good night!',
      weary,
      () => {
        if (G.act(sleep) === false) return;
        G.nightfall?.();
        if (!slumber()) SFX.heal();
        slept = true;
      },
      { go: go === 'night', tip: { sleep: 1 } },
    );
    choice(
      11,
      176,
      folk('keeper'),
      'Talk to Joss',
      'The innkeeper. He hears everything that people say in Vessen.',
      true,
      () => speak(G, 'innkeeper'),
      {
        tip: { talk: 'innkeeper' },
      },
    );
    if (casts)
      choice(
        243,
        176,
        'memory',
        `New ${casts}: free`,
        mayChoose(S) ? 'Choose others for the next day.' : 'You choose them after a night here.',
        mayChoose(S),
        () => {
          SFX.tick();
          G.act(choose);
        },
        { tip: { choose: 1 } },
      );
    if (go) arrow(go === 'hire' ? 124 : 356, 134);
    drawParty(G, { empty: () => hiring(G) });
    keys = null;
  },
  hire(G) {
    const S = G.S,
      L = S.recruits,
      t = ui.now;
    if (comparing) {
      compare(G);
      return;
    }
    // Only before the first trip down: later, whoever plays knows whom they want.
    const missing = !S.deepest && Shop.balanced(S).hire.length > 0;
    if (suggesting && missing) {
      suggested(G);
      return;
    }
    suggesting = false;
    drawRoom('inn');
    const all = [...L, ...S.party];
    if (!all.some(m => m.id === picked)) picked = (L.find(m => !Shop.whyHire(S, m.id)) || L[0] || S.party[0]).id;
    const free = Shop.MOST - S.party.length,
      m = all.find(q => q.id === picked),
      mine = S.party.includes(m),
      n = L.length,
      gap = Math.min(78, (W - 4 - COUNTER) / Math.max(1, n)),
      middle = (W - 4 + COUNTER) / 2;
    top(
      G,
      'People for hire',
      ui.tip?.line
        ? 'In a fight, the first in line stands in front and has the first turn.'
        : free
          ? `Choose somebody, then "Hire". There is room for ${['', 'one', 'two', 'three'][free]} more.`
          : 'The party is full. Choose somebody below to let them go.',
      'To the bar',
      toBar,
    );
    if (leaving !== picked) leaving = null;
    L.forEach((q, i) => {
      const x = Math.round(middle + (i - (n - 1) / 2) * gap),
        on = picked === q.id,
        h = ui.tip?.hire === q.id,
        F = figure(q, x > middle);
      if (on) glow(x, 78, 34, '#ffb050', 0.5);
      shadow(x, 98, 26);
      if (on || h) ring('large' + palOf(q.id) + (x > middle), F, x, 98, on ? GOLD : '#ffffff');
      stand(F, x, 98 - (on ? Math.floor(t / 400) % 2 : 0), 2);

      const w = Math.min(Math.floor(gap) - 1, 74);
      panel(x - w / 2, 100, w, 31, on ? GOLD : h ? '#ffffff' : '#5c4a46', on ? '#4a281e' : '#1a1524');
      mid(x, 103, short(q.name, w - 2), on ? CR : OR);
      mid(x, 112, briefly(className(q), w - 2), on ? CR : DIM);
      mid(x, 121, short(leaningOf(q)?.n || '', w - 2), on ? GOLD : '#c8a8d8');
      button(
        x - gap / 2,
        34,
        gap,
        97,
        () => {
          SFX.tick();
          picked = q.id;
          declined = S.seed;
        },
        { hire: q.id },
      );
    });
    if (!n) mid(middle, 80, 'Nobody else is here tonight. New people come after every trip to the abbey.');
    // The words about a spell that is pointed at take the place of this.
    if (missing) {
      if (!ui.tip?.known)
        wideButton(
          138,
          30,
          300,
          'New to this? See a suggested party',
          () => {
            SFX.tick();
            suggesting = true;
          },
          true,
          16,
        );
      // Whoever has nobody yet begins here, and not at a button that hires the first person in the row.
      if (!ui.tip?.known && unsure(S)) cursorAt('start');
    } else if (m.line && !ui.tip?.known) {
      const said = wrap(`"${m.line}"`, 350),
        w = Math.max(...said.map(tw));
      rect(288 - w / 2 - 5, 31, w + 10, said.length * 10 + 3, '#0a080e', 0.72);
      said.forEach((l, i) => mid(288, 33 + i * 10, l, '#e0c8a8'));
    }
    innkeeper(G);
    talkButton(G, 1, 108, 68, 'innkeeper', 'Talk to Joss');
    sheet(G, m, mine, 134);
    drawParty(G, {
      on: mine ? picked : null,
      order: mine,
      pick: q => {
        picked = q.id;
      },
    });
    keys = d => {
      const i = L.findIndex(q => q.id === picked);
      picked = L[(i + d + n) % n]?.id ?? picked;
      declined = S.seed;
    };
  },
  forge(G) {
    if (pouring) bronze(G);
    else store(G, 'forge');
  },
  chapel(G) {
    const S = G.S,
      t = ui.now;
    drawRoom('chapel');
    top(
      G,
      'The chapel',
      S.party.some(m => m.hp < Shop.maxOf(m))
        ? 'Brother Anselm can heal the wounded. Choose who.'
        : Shop.blessCost(S)
          ? 'Nobody is hurt. A blessing would still help in the next fight.'
          : 'Nobody is hurt. Brother Anselm takes no money for a blessing from you.',
    );
    stand(folk('anselm'), 180, 121 - (Math.floor(t / 700) % 2), 2);
    talkButton(G, 300, 104, 96, 'anselm', 'Talk to Anselm');
    if (hasNews(S, 'anselm')) newsSign(180, 60);
    panel(8, 126, 268, 88, '#5c4a6a', '#17121f');
    S.party.forEach((m, i) => {
      const y = 129 + i * 21,
        max = Shop.maxOf(m),
        c = Shop.healCost(m),
        f = m.hp / max;
      bust(m, 13, y + 1, 17);
      const how = `${m.hp} of ${max}`;
      text(38, y + 2, short(m.name, 96 - tw(how)), OR);
      rect(38, y + 13, 100, 3, '#3a2a34');
      rect(38, y + 13, Math.round(100 * f), 3, f < 0.5 ? '#f0c050' : GREEN);
      right(138, y + 2, how, DIM);

      if (c)
        wideButton(
          150,
          y,
          120,
          S.gold < c ? `Needs ${c} gold` : `Heal: ${c} gold`,
          () => {
            if (G.act(q => Shop.heal(q, m.id))) SFX.heal();
          },
          S.gold >= c,
          19,
        );
      else text(158, y + 6, 'Not hurt', DIM);
    });
    const c = Shop.healAllCost(S),
      y = 126,
      poor = `Not enough gold. You have ${S.gold}.`;
    panel(282, y, 190, 88, '#5c4a6a', '#17121f');
    offer(
      G,
      y + 3,
      'cure',
      c ? `Heal everybody: ${c} gold` : 'Heal everybody',
      !c ? 'Nobody needs it now.' : S.gold < c ? poor : 'All hit points, for all.',
      c > 0 && S.gold >= c,
      Shop.healAll,
    );
    offer(
      G,
      y + 31,
      'salve',
      'Bandages: free',
      Shop.canTend(S) ? 'Heals everybody up to half.' : 'Only for the badly hurt.',
      Shop.canTend(S),
      Shop.tend,
    );
    const alms = Shop.blessCost(S);
    offer(
      G,
      y + 59,
      'bless',
      alms ? `Blessing: ${alms} gold` : 'Blessing: free',
      S.next?.blessed ? 'Blessed already.' : S.gold < alms ? poor : '+10% to hit for three rounds.',
      !S.next?.blessed && S.gold >= alms,
      Shop.bless,
    );
    drawParty(G);
  },
  shop(G) {
    store(G, 'shop');
  },
  /** The schoolroom, with Miss CJ in front of her class. */
  school(G) {
    const S = G.S,
      t = ui.now,
      next = Shop.advice(S).place === 'school',
      no = Shop.whyLesson(S),
      x = 156,
      y = 160;
    main = null;
    drawRoom('school');
    chalk(S);
    top(
      G,
      'The schoolhouse',
      taught ? 'In the next fight, every spell can be cast one more time.' : 'There is a hint for you on the blackboard.',
    );
    glow(x, y - 40, 44, '#ffb050', 0.3);
    shadow(x, y, 30);
    if (ui.tip?.talk) ring('perpetua', folk('perpetua'), x, y, '#ffffff');
    stand(folk('perpetua'), x, y - (Math.floor(t / 700) % 2), 2);
    if (hasNews(S, 'perpetua')) newsSign(x, y - 68);
    button(x - 24, y - 92, 48, 94, () => speak(G, 'perpetua'), { talk: 'perpetua' });
    panel(5, 170, 470, 46, '#a88654', '#17121f');
    choice(
      11,
      174,
      folk('perpetua'),
      'Talk to Miss CJ',
      'The schoolmistress. She has read every book in this town.',
      true,
      () => speak(G, 'perpetua'),
      { go: next, tip: { talk: 'perpetua' } },
    );
    choice(
      243,
      174,
      'memory',
      `A lesson in magic: ${Shop.LESSON} gold`,
      no || 'In the next fight, every spell can be cast one more time.',
      !no,
      () => {
        if (!G.act(Shop.lesson)) return;
        SFX.heal();
        taught = true;
      },
      { tip: { lesson: 1 } },
    );
    if (next) arrow(x, y - 94);
    drawParty(G);
    keys = null;
  },
  gate(G) {
    const S = G.S,
      t = ui.now,
      open = Shop.levelsOpen(S);
    g.drawImage(indoors('gate', paintGate), 0, 0);
    const b = 0.5 + 0.4 * pulse(t / 700);
    glow(366, 104, 70, '#8040e0', b * 0.7);
    glow(366, 116, 34, '#c080ff', b * 0.6);
    for (let i = 0; i < 12; i++) {
      const k = (t / 5000 + noise(i)) % 1;
      rect(338 + noise(i, 2) * 56, 150 - k * 70, 1, 1, '#d8b0ff', 0.7 * (1 - k));
    }
    for (const x of [303, 429]) {
      flame(g, x, 104, Math.floor(t / 130 + x) % 2);
      glow(x, 98, 24, '#ff8a28', 0.6);
    }
    S.party.forEach((m, i) => {
      const x = 408 + (i % 2) * 34 - (i > 1 ? 16 : 0),
        y = 196 + (i > 1 ? 18 : 0);
      shadow(x, y, 18);
      stand(figure(m, true), x, y - (Math.floor(t / 600 + i) % 2), 1);
    });
    const goal = GOALS(S),
      next = Shop.advice(S),
      alone = Shop.alone(S),
      sleepy = mustSleep(S),
      shut = alone || sleepy;
    // The advice of the street, without its way to the gate, because the party stands there already.
    const tip = next.t.replace(/,? (then|or) go (to|down through) the abbey gate/, ''),
      // Somebody who has not been below yet is told what is there, step by step, because nothing on this screen means anything to them.
      task =
        open.length === 1 && S.flags.odile && !S.flags.prior
          ? 'Find the stairs to level 2. Defeat Prior Aldous there, and take his key.'
          : goal.replace(/, then go down through the abbey gate/, '').replace(/^Go down through the abbey gate, and find/, 'Find');
    top(
      G,
      'The abbey gate',
      sleepy
        ? 'Spells or prayers are still to be chosen. Spend a night at the inn first.'
        : wearyOf(S).length
          ? 'Some spells or prayers are used up. A night at the inn brings them back.'
          : shortOf(S).length
            ? 'Somebody has little left to shoot or throw. A night at the inn changes that.'
            : alone
              ? 'Nobody goes down alone. Joss Tully at the inn knows people for hire.'
              : next.place !== 'gate' && tip !== task
                ? LONG[next.place] && tw(tip) > 380
                  ? LONG[next.place]
                  : tip
                : open.length > 1
                  ? 'Choose a level on the left, then go down.'
                  : 'Stairs lead down from here to six levels of halls below the abbey.',
    );
    if (!open.includes(picked)) picked = open.at(-1);
    panel(10, 33, 236, 39, '#a88654', '#17121f');
    text(17, 38, 'Your task', GOLD);
    wrap(task, 222).forEach((l, i) => text(17, 49 + i * 10, l));
    const L = LEVELS[picked],
      lit = litOn(S, picked),
      areaOf = d => ['The Undercroft', 'The Ossuary', 'The Foundry'][(d - 1) >> 1];
    // Only levels that can be chosen are listed. Rows for the others looked like empty places for saved games.
    if (open.length > 1) {
      panel(10, 76, 236, 114, '#5c4a46', '#17121f');
      text(17, 80, 'Where to start', GOLD);
      for (const d of open) {
        const y = 90 + (d - 1) * 16,
          on = picked === d,
          h = inBox({ x: 13, y, w: 230, h: 15 }),
          won = wonOn(S, d);
        panel(13, y, 230, 15, on ? GOLD : h ? '#ffffff' : '#5c4a46', on ? '#4a281e' : '#241c30');
        mid(23, y + 4, d, on ? GOLD : OR);
        text(34, y + 4, LEVELS[d].n, on ? '#ffffff' : CR);
        right(222, y + 4, won || areaOf(d), won ? GREEN : DIM);
        if (litOn(S, d)) {
          glow(232, y + 7, 10, '#ff9a30', 0.5);
          icon('map_lit', 225, y);
        }
        button(13, y, 230, 15, () => {
          SFX.tick();
          picked = d;
        });
      }
    } else {
      panel(10, 76, 236, 114, '#5c4a46', '#17121f');
      text(17, 81, 'What is behind the gate', GOLD);
      text(17, 94, `Level 1 of 6: ${L.n}`, OR);
      wrap(L.d, 222).forEach((l, i) => text(17, 105 + i * 10, l));
      wrap('The party can come back up to Vessen at any time, by the stairs that it came down.', 222).forEach((l, i) =>
        text(17, 131 + i * 10, l),
      );
    }
    const n = open.length,
      note = lit
        ? 'The lantern on this level is lit, so the party can start there or at the stairs.'
        : n < 6
          ? `Level ${n + 1} opens here once the party has found the stairs to it on level ${n}.`
          : '';
    if (n < 6)
      wrap(note, 222)
        .slice(0, 2)
        .forEach((l, i) => text(17, (n > 4 ? 171 : 168) + i * 9, l, DIM));
    // The door does the same as the large button.
    if (!shut) {
      const door = { x: 334, y: 72, w: 64, h: 92 };
      if (inBox(door)) glow(366, 118, 52, '#e0b0ff', 0.7);
      button(door.x, door.y, door.w, door.h, () => goDown(G));
      arrow(366, 68);
    }
    if (lit) {
      wideButton(10, 193, 136, keyed('Go to the lantern'), () => goDown(G), !shut, 28);
      wideButton(150, 193, 96, 'Use the stairs', () => goDown(G, true), !shut, 28);
    } else wideButton(10, 193, 236, keyed(`Go down to level ${picked}`), () => goDown(G), !shut, 28);
    drawParty(G);
    keys = d => {
      const i = open.indexOf(picked);
      picked = open[Math.max(0, Math.min(open.length - 1, i + d))];
    };
  },
};
/** Down to the chosen level: to its lantern if that is lit, because it is nearer to whatever is left there, or else by the stairs. */
function goDown(G, stairs = false) {
  if (mustSleep(G.S)) return SFX.no();
  const d = picked,
    lit = !stairs && litOn(G.S, d);
  (lit ? SFX.kindle : SFX.bell)();
  openPlace();
  G.descend(d, lit ? 'lantern' : 'up');
}
/** The bench beside the furnace, where bronze from the lower foundry goes into the weapon of one person. On the left whose, and on the right what it does. */
function bronze(G) {
  const S = G.S,
    m = Shop.member(S, pouring.id) || S.party[0],
    own = coresOf(m),
    open = own.length > 1 ? [] : Object.keys(CORES).filter(c => !own.includes(c)),
    k = open.includes(pouring.k) ? pouring.k : open[0],
    no = Shop.whyTemper(S, m),
    X = 170;
  if (k) pouring.k = k;
  /* the key buys what is shown */ g.drawImage(room('forge'), 0, 0);
  rect(0, 28, W, 200, '#0a080e', 0.45);
  top(G, 'Bell bronze', `Spells carry it as well. Prayers heal ${CHIME} more for each kind.`, 'To the forge', () => {
    SFX.tick();
    pouring = null;
  });
  panel(6, 32, 158, 190, '#5c4a46', '#17121f');
  S.party.forEach((q, i) => {
    const y = 36 + i * 46,
      on = q === m,
      h = inBox({ x: 10, y, w: 150, h: 44 });
    panel(10, y, 150, 44, on || h ? GOLD : '#5c4a46', on ? '#4a281e' : h ? '#2a2234' : '#1a1524');
    bust(q, 14, y + 6, 20);
    text(46, y + 6, short(q.name, 110), on ? CR : OR);
    text(46, y + 17, short(called(q, 'w'), 110), CR);
    text(
      46,
      y + 28,
      q.core2
        ? coresOf(q)
            .map(c => CORES[c].n.split(' ')[0])
            .join(' and ')
        : q.core
          ? CORES[q.core].n
          : 'No bronze yet',
      q.core ? GREEN : DIM,
    );
    button(
      10,
      y,
      150,
      44,
      () => {
        SFX.tick();
        pouring.id = q.id;
      },
      { pour: q.id },
    );
  });
  panel(X, 32, 304, 190, '#a88654', '#17121f');
  Object.keys(CORES).forEach((c, i) => {
    const y = 36 + i * 50,
      had = own.includes(c),
      on = c === k || had,
      off = !on && !open.length,
      h = !had && !off && inBox({ x: X + 4, y, w: 296, h: 48 });
    panel(X + 4, y, 296, 48, on || h ? GOLD : '#5c4a46', on ? '#4a281e' : '#221c2e');
    g.globalAlpha = off ? 0.35 : 1;
    icon('core_' + c, X + 12, y + 11, 2);
    g.globalAlpha = 1;
    text(X + 46, y + 7, CORES[c].n, on ? GOLD : off ? DIM : OR);
    if (had) right(X + 292, y + 7, 'In the weapon', GREEN);
    wrap(CORES[c].d, 246)
      .slice(0, 2)
      .forEach((l, j) => text(X + 46, y + 20 + j * 10, l, off ? '#6c6078' : CR));
    if (!had && !off)
      button(
        X + 4,
        y,
        296,
        48,
        () => {
          SFX.tick();
          pouring.k = c;
        },
        { core: c },
      );
  });
  wideButton(X + 44, 194, 216, no || `Give it to ${short(m.name, 80)}: ${Shop.temperCost(m)} gold`, () => pour(G, m, k), !no);
  drawParty(G);
  keys = d => {
    if (open.length) pouring.k = open[(open.indexOf(k) + d + open.length) % open.length];
  };
}
/** A second press straight after the first would buy the second kind as well, so it does not count. */
let poured = -1e9;
const pour = (G, m, k) => {
  if (ui.now - poured < 800) return;
  if (G.act(q => Shop.temper(q, m.id, k))) {
    SFX.hit();
    poured = ui.now;
  }
};
const fit = (s, w) => {
  if (tw(s) <= w) return s;
  while (tw(s + '...') > w) s = s.slice(0, -1);
  return s.trimEnd() + '...';
};
function offer(G, y, pic, n, d, ok, fn) {
  const b = { x: 285, y, w: 184, h: 26 },
    on = ok && inBox(b);
  panel(b.x, y, b.w, b.h, on ? GOLD : ok ? '#a88654' : '#3c3448', on ? '#7a3040' : ok ? '#5a2430' : '#221c2e');
  g.globalAlpha = ok ? 1 : 0.4;
  icon(pic, b.x + 6, y + 7);
  g.globalAlpha = 1;
  text(b.x + 24, y + 5, n, ok ? CR : DIM);
  text(b.x + 24, y + 15, d, ok ? '#e0b8a8' : '#948aa2');
  if (ok)
    button(b.x, y, b.w, b.h, () => {
      if (G.act(fn)) SFX.heal();
    });
}

/** When somebody was last hired. */
let hiredAt = -1e9;
/** Everything about one person, with the button that hires them or lets them go. */
function sheet(G, m, mine, y) {
  const S = G.S,
    F = full(m),
    way = leaningOf(m),
    R = RACES[m.race],
    A = handles(m);
  panel(8, y, 464, 90, '#a88654', '#17121f');
  glow(36, y + 48, 32, '#ffb050', 0.3);
  stand(figure(m), 33, y + 72, 2);
  text(62, y + 4, m.name, GOLD);
  right(238, y + 4, Shop.isFriend(S, m) ? `Old companion, level ${m.level}` : `Level ${m.level}`, DIM);
  text(62, y + 13, `${raceName(m)} ${className(m)}${way ? ':' : ''}`, CR);
  if (way) text(66 + tw(`${raceName(m)} ${className(m)}:`), y + 13, way.n, '#d8b0ff');
  wrap(way ? way.d : CLASSES[m.cls].role, 176).forEach((l, i) => text(62, y + 23 + i * 9, l, '#e0c8a8'));
  text(62, y + 42, called(m, 'w'), OR);
  right(238, y + 42, A.dmg.split(',')[0] + (WEAPONS[weaponOf(m)].throws ? ' twice' : ''));
  text(
    62,
    y + 51,
    m.talents.length
      ? fit(`Talent: ${m.talents.map(t => TALENTS[t].n).join(', ')}`, 176)
      : mayLearn(m)
        ? `Talents to choose: ${m.points}`
        : 'No talents yet',
    m.talents.length ? '#d8b0ff' : DIM,
  );
  // What somebody's people change about the scores stands beside the scores.
  const gifts = traitsOf(m.race)
    .map(q => q[0])
    .filter(q => !ABILITIES.some(k => q.startsWith(ABILITY_NAME[k])));
  text(62, y + 60, fit(`${raceName(m)}: ${gifts.join(', ') || (m.race === 'human' ? 'good at everything' : 'see the scores')}`, 176), DIM);
  const over = drawKnown(knownOf(m, { casts: mine ? S.next.casts || 0 : 0 }), 62, y + 70, 176);
  if (over) {
    const { n, d, note } = aboutKnown(m, over),
      L = wrap(d, 350);
    panel(108, 31, 362, L.length * 10 + 21, '#a88654', '#17121f');
    text(114, 36, n, GOLD);
    right(464, 36, note, DIM);
    L.forEach((l, i) => text(114, 47 + i * 10, l));
  }
  ABILITIES.forEach((k, i) => {
    const yy = y + 7 + i * 13,
      v = m.ab[k],
      d = R.adj[k];
    text(246, yy, ABILITY_NAME[k], way?.best.includes(k) ? '#d8b0ff' : DIM);
    right(328, yy, v, v >= 15 ? GREEN : v < 8 ? '#ff9a7a' : CR);
    if (d) text(331, yy, `${d > 0 ? '+' : ''}${d}`, d > 0 ? GREEN : '#ff9a7a');
  });
  const ask = mine && leaving === m.id;
  if (ask) {
    wrap(`Let ${m.name} go? ${m.name} will wait here, and comes back for nothing.`, 114)
      .slice(0, 4)
      .forEach((l, i) => text(350, y + 6 + i * 10, l, CR));
  } else
    [
      ['Hit points', mine ? `${m.hp} of ${F.max}` : F.max],
      ['Armour class', F.ac],
      ['Hit number', A.thac0],
      ['Saves', F.sv + '%'],
    ].forEach(([a, b], i) => {
      text(350, y + 6 + i * 10, a, DIM);
      right(464, y + 6 + i * 10, b, CR);
    });
  const no = !mine && Shop.whyHire(S, m.id);
  if (!mine) {
    wideButton(
      346,
      y + 47,
      118,
      no === 'Not enough gold'
        ? `Needs ${Shop.askingOf(S, m)} gold`
        : no || (Shop.askingOf(S, m) ? `Hire: ${Shop.askingOf(S, m)} gold` : 'Hire: no fee'),
      () => {
        if (!G.act(q => Shop.hire(q, m.id))) return;
        SFX.heal();
        hiredAt = ui.now;
      },
      !no,
      19,
    );
    if (!no && !unsure(S)) cursorAt();
  } else if (m === leaderOf(S.party)) mid(405, y + 53, "The party's leader", DIM);
  else if (ask) {
    wideButton(
      346,
      y + 47,
      118,
      'Yes, let go',
      () => {
        leaving = null;
        if (G.act(q => Shop.dismiss(q, m.id))) SFX.tick();
      },
      true,
      19,
    );
    wideButton(
      346,
      y + 68,
      118,
      `Keep ${short(m.name, 80)}`,
      () => {
        SFX.tick();
        leaving = null;
      },
      true,
      17,
    );
    return;
  } else {
    const b = Shop.refundOf(S, m);
    wideButton(
      346,
      y + 47,
      118,
      b ? `Let go: ${b} gold back` : 'Let go',
      () => {
        // The second half of a double click on "Hire", which was in the same place.
        if (ui.now - hiredAt < 600) return;
        if (!b && (m.trod || m.since !== S.visit)) {
          SFX.tick();
          leaving = m.id;
          return;
        }
        if (G.act(q => Shop.dismiss(q, m.id))) (b ? SFX.coins : SFX.tick)();
      },
      true,
      19,
    );
  }
  wideButton(
    346,
    y + 68,
    118,
    'Compare everybody',
    () => {
      SFX.tick();
      comparing = true;
    },
    true,
    17,
  );
}
/** What each job in a party is, for somebody who has never played: its name, and what it is good for. */
const JOB = {
  front: ['Stands in front', 'Hard to kill. Takes the blows, so that the others are safe.'],
  heal: ['Heals', 'Closes wounds and gets the fallen up. Can make the undead run.'],
  sneak: ['Sneaks', 'Finds traps, picks locks, and stabs from behind for double damage.'],
  cast: ['Casts spells', 'Hits many enemies at once from far away, but is easy to hurt.'],
};
function hireSuggested(G) {
  if (!G.act(Shop.hireBalanced)) return;
  SFX.heal();
  hiredAt = ui.now;
  suggesting = false;
}
/** Whether the cursor at the inn begins on the suggested party: until that page was put away, or somebody was chosen. */
const unsure = S => S.party.length === 1 && !S.deepest && declined !== S.seed && Shop.balanced(S).hire.length > 0;
/** The party as it would be with everybody whom Shop.balanced() names, side by side, and one button that hires them. */
function suggested(G) {
  const S = G.S,
    Q = Shop.balanced(S),
    order = Object.keys(JOB),
    all = [...S.party.map(m => ({ m, job: Shop.jobOf(m), mine: true })), ...Q.hire].sort(
      (a, b) => order.indexOf(a.job) - order.indexOf(b.job),
    ),
    w = 113,
    x0 = Math.round((W - all.length * (w + 4) + 4) / 2),
    close = () => {
      SFX.tick();
      suggesting = false;
      declined = S.seed;
    };
  drawRoom('inn');
  rect(0, 28, W, 200, '#0a080e', 0.55);
  top(
    G,
    'A suggested party',
    Q.lacks.length
      ? 'There is not enough gold for everybody. These come first.'
      : Q.helps
        ? `Joss pays ${Q.helps} gold of it himself, because it is your first party.`
        : 'Every job is done by somebody. That is a good way to begin.',
    'To the others',
    close,
  );
  all.forEach(({ m, job, fee, mine }, i) => {
    const x = x0 + i * (w + 4),
      c = x + (w >> 1),
      [n, d] = JOB[job];
    panel(x, 33, w, 160, mine ? GOLD : '#a88654', '#17121f');
    glow(c, 71, 30, '#ffb050', 0.35);
    shadow(c, 92, 26);
    stand(figure(m), c, 92, 2);
    mid(c, 96, short(m.name, w - 10), GOLD);
    mid(c, 106, briefly(`${raceName(m)} ${className(m)}`, w - 8), CR);
    rect(x + 8, 117, w - 16, 1, '#5c4a46');
    text(x + 7, 121, n, OR);
    wrap(d, w - 13).forEach((l, j) => text(x + 7, 131 + j * 10, l));
    mid(c, 180, mine ? (m === leaderOf(S.party) ? 'You' : 'In the party') : fee ? `${fee} gold` : 'No fee', mine ? GOLD : DIM);
  });
  const own = Q.cost - Q.helps;
  wideButton(
    8,
    199,
    230,
    withKey('F', `Hire ${['', 'this one', 'these two', 'these three'][Q.hire.length]}: ${own ? `${own} gold` : 'no fee'}`),
    () => hireSuggested(G),
  );
  cursorAt();
  wideButton(242, 199, 230, 'Choose for myself', close);
  drawParty(G);
  // The arrows go from button to button here.
  keys = null;
}
/** Everybody at the inn and in the party in one list. A click shows that person. */
function compare(G) {
  const S = G.S,
    L = S.recruits,
    all = [...L, ...S.party],
    step = Math.min(17, Math.floor(172 / (all.length + 0.5)));
  g.drawImage(room('inn'), 0, 0);
  rect(0, 28, W, 200, '#0a080e', 0.45);
  top(
    G,
    'Everybody at the inn',
    whyPrice(G.S, true) || 'The best score of those for hire is green. Click somebody to see more.',
    'Back to hiring',
    () => {
      SFX.tick();
      comparing = false;
    },
  );
  panel(4, 32, 472, 192, '#a88654', '#17121f');
  const X = ABILITIES.map((_, i) => 302 + i * 20),
    H = (x, s) => right(x, 37, s, OR);
  text(10, 37, 'Name', OR);
  text(80, 37, 'Class', OR);
  text(152, 37, 'Leaning', OR);
  text(202, 37, 'Weapon', OR);
  ABILITIES.forEach((k, i) => H(X[i], ABILITY_NAME[k].slice(0, 3)));
  H(424, 'HP');
  H(442, 'AC');
  H(471, 'Fee');
  all.forEach((m, i) => {
    const mine = i >= L.length,
      y = 49 + i * step + (mine ? 4 : 0),
      h = inBox({ x: 6, y, w: 468, h: step }),
      on = m.id === picked,
      F = full(m),
      c = mine ? DIM : CR,
      ty = y + ((step - 7) >> 1);
    if (on || h) rect(6, y, 468, step, on ? '#4a281e' : '#2a2234');
    if (mine && i === L.length) rect(10, y - 3, 460, 1, '#5c4a46');
    text(10, ty, short(m.name, 54), mine ? DIM : GOLD);
    right(76, ty, m.level, DIM);
    text(80, ty, briefly(className(m), 71), c);
    text(152, ty, leaningOf(m)?.n || '', mine ? DIM : '#d8b0ff');
    text(202, ty, short(kindOf(m), 84), c);
    ABILITIES.forEach((k, j) => right(X[j], ty, m.ab[k], !mine && m.ab[k] === Math.max(...L.map(q => q.ab[k])) ? GREEN : c));
    right(424, ty, F.max, c);
    right(442, ty, F.ac, c);
    right(471, ty, mine ? '' : Shop.askingOf(S, m) || 'none', !mine && Shop.whyHire(S, m.id) ? '#ff9a7a' : c);
    button(
      6,
      y,
      468,
      step,
      () => {
        SFX.tick();
        picked = m.id;
        comparing = false;
      },
      { row: m.id },
    );
    if (on) cursorAt();
  });
  drawParty(G);
  keys = d => {
    const i = all.findIndex(q => q.id === picked);
    picked = all[(i + d + all.length) % all.length].id;
  };
}

/** The door of the abbey, seen from the end of the path. */
function paintGate(p, q) {
  for (let y = 0; y < 228; y += 0.5)
    for (let x = 0; x < W; x += 0.5)
      p(
        x,
        y,
        0.5,
        0.5,
        blend('#0e0c26', y < 150 ? '#4a2c60' : '#1c1430', Math.max(0, Math.min(1, Math.round((y / 150 + dither(x, y) * 0.16) * 10) / 10))),
      );
  for (let i = 0; i < 50; i++) p(noise(i, 1) * W, noise(i, 2) * 110, 1, 1, '#8a80b8');
  stone(p, 280, 20, 172, 140, '#4c4060', 13);
  for (let j = 0; j < 40; j++) p(366 - j * 2.2, -18 + j, j * 4.4, 1, j % 5 ? '#443858' : '#2c2442');
  for (const x of [272, 440]) {
    stone(p, x, 10, 22, 154, '#5c4e70', 9);
    p(x - 2, 60, 26, 3, '#8a7a98');
    p(x - 2, 110, 26, 3, '#8a7a98');
  }
  for (let k = 5; k >= 0; k--) {
    const r = 32 + k * 5,
      c = ['#1a0e30', '#7a6a88', '#4a3c5c', '#8a7a98', '#4a3c5c', '#a090ac'][k];
    for (let j = 0; j < 122 - 8; j++)
      for (let i = -r; i < r; i++)
        if (j > r - 32 + 32 || Math.hypot(i + 0.5, j - r) < r)
          p(366 + i, 72 - k * 5 + j * (1 + k * 0.02), 1, 2, i < -r * 0.5 ? blend(c, '#c0a0d0', 0.14) : c);
  }
  for (let j = 0; j < 92; j += 0.5)
    for (let i = -32; i < 32; i += 0.5)
      if (j > 32 || Math.hypot(i + 0.5, j - 32) < 32)
        p(
          366 + i,
          72 + j,
          0.5,
          0.5,
          blend('#120822', '#8a4ad0', Math.max(0, Math.round((1 - Math.hypot(i / 34, (j - 78) / 66) + dither(i, j) * 0.2) * 7) / 7)),
        );
  for (const s of [-1, 1])
    for (let j = 0; j < 92; j += 0.5)
      for (let i = 0; i < 15; i += 0.5) {
        const x = s < 0 ? -32 + i : 31 - i;
        if (j > 32 || Math.hypot(x + 0.5, j - 32) < 32)
          p(366 + x, 72 + j, 0.5, 0.5, i === 14 ? '#c090ff' : j % 24 === 8 ? '#2c2834' : i % 5 === 4 ? '#2c1c28' : '#5a3a38');
      }
  for (let i = 0; i < 6; i++) {
    p(366 - 46 - i * 9, 164 + i * 6, 92 + i * 18, 6, blend('#6a5c78', INK, i * 0.09));
    p(366 - 46 - i * 9, 164 + i * 6, 92 + i * 18, 1, '#a090ac');
  }
  for (let y = 200; y < 228; y += 0.5)
    for (let x = 250; x < W; x += 0.5) p(x, y, 0.5, 0.5, noise(x >> 2, y >> 1) > 0.7 ? '#3c3250' : '#2a2140');
  for (const x of [303, 429]) {
    p(x - 4, 104, 9, 2, '#2c2834');
    p(x - 1, 106, 3, 12, '#5c3a28');
  }
  tree(p, 262, 204, 2.4, '#120c1e');
  shade(p, q, W, 228, [[366, 120, 240]]);
}

/** Escape goes back to the street, the arrows move the choice, and F or Enter does what the largest button does. True if the key was used. */
export function townKey(G, e) {
  // In the street the key goes where the arrow points.
  if (!place) {
    const ready = e.code === 'KeyT' && wish(G.S);
    if (ready) {
      if (!e.repeat) hear(G, ready.id);
      return true;
    }
    if (!uses(e)) return false;
    if (e.repeat) return true;
    const k = Shop.advice(G.S).place;
    if (k === 'talents') {
      SFX.tick();
      G.party(true);
    } else if (PERSONS[k]) speak(G, k);
    else if (HOUSES[k]) enter(G, k);
    else {
      SFX.tick();
      openPlace(k);
    }
    return true;
  }
  const wall = place === 'forge' && pouring;
  if (e.key === 'Escape' && leaving) {
    SFX.tick();
    leaving = null;
    return true;
  }
  if (wall && uses(e)) {
    if (!e.repeat) {
      const m = Shop.member(G.S, pouring.id);
      if (m && !Shop.whyTemper(G.S, m)) pour(G, m, pouring.k);
      else SFX.no();
    }
    return true;
  }
  if (e.key === 'Escape') {
    if (!wall && held.sel && ['forge', 'shop'].includes(place)) {
      SFX.tick();
      if (held.giving) held.giving = false;
      else if (held.many) held.many = null;
      else mark(null);
    } else if (wall || comparing || suggesting) {
      SFX.tick();
      if (suggesting) declined = G.S.seed;
      pouring = null;
      comparing = false;
      suggesting = false;
    } else if (place === 'hire') toBar();
    else back();
    return true;
  }
  const step = { '-': -1, '+': 1, '=': 1 }[e.key];
  if (step && !wall && ['forge', 'shop'].includes(place) && count(G.S, step)) return true;
  const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
  if (d && keys && ['hire', 'shop', 'gate', 'forge'].includes(place)) {
    SFX.tick();
    keys(d, e.key === 'ArrowLeft' || e.key === 'ArrowRight');
    return true;
  }
  if (!uses(e)) return false;
  if (e.repeat) return true;
  if (comparing) {
    SFX.tick();
    comparing = false;
    return true;
  }
  if (suggesting) {
    hireSuggested(G);
    return true;
  }
  if (place === 'hire' && unsure(G.S)) {
    SFX.tick();
    suggesting = true;
    return true;
  }
  if (place === 'hire' && G.S.recruits.some(m => m.id === picked && !Shop.whyHire(G.S, m.id))) {
    if (G.act(q => Shop.hire(q, picked))) SFX.heal();
    return true;
  }
  if (['shop', 'forge', 'inn', 'school'].includes(place)) {
    if (!main) return false;
    main();
    return true;
  }
  if (place === 'gate') {
    if (Shop.alone(G.S)) return false;
    goDown(G);
    return true;
  }
  return false;
}

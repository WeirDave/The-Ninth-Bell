// What spells and prayers look like while they are cast. view.js says what happens and where; everything here is only light, and forgets itself when it is over.
import { motion, pulse, tick } from './motion.js';
import { W, dot, fine, flame, g, icon } from './draw.js';

const TAU = Math.PI * 2,
  HOT = ['#ffffff', '#fff0a0', '#ffa62e', '#f0641e', '#8a2a1c'],
  ICE = ['#ffffff', '#d4f4ff', '#8ad0f8', '#4a94d8'],
  VOLT = ['#ffffff', '#c8f0ff', '#6ab4ff', '#3a6ae8'],
  HOLY = ['#ffffff', '#fff4c0', '#ffd860', '#c8862c'],
  GRAVE = ['#ffffff', '#f0d8ff', '#c080ff', '#7a3ad0', '#3a1a70'],
  LIGHTS = ['#ff6a5a', '#ffd84a', '#7ae08a', '#6ac8ff', '#c890ff'];
/** The colour of each spell, by the name of what flies or by its own name. Whatever has none is no magic, such as an arrow. */
export const HUE = {
  ember: '#ff9a3a',
  fireball: '#ffa62e',
  hands: '#ff8a28',
  missile: '#8fb4ff',
  spark: '#8adcff',
  bolt: '#6ab4ff',
  frost: '#a8e0ff',
  ice: '#a8e0ff',
  cone: '#a8e0ff',
  dazzle: '#ff9ae0',
  orb: '#ffe28a',
  acid: '#98dc3c',
  charm: '#ff80b8',
  slow: '#b888ff',
  dust: '#b8a8ff',
  web: '#dfe4ee',
  grease: '#a8b04a',
  command: '#ffe07a',
  hold: '#ffdc78',
  spirit: '#b4d8ff',
  flames: '#ffd860',
  light: '#fff0a0',
  smite: '#ffd860',
};
/** The colours of the sparks that fly off somebody who is struck by it. */
export const BITE = {
  missile: ['#8fb4ff', '#dce8ff', '#ffffff'],
  spark: VOLT,
  zap: VOLT,
  frost: ICE,
  dazzle: LIGHTS,
  orb: HOLY,
  spirit: ['#b4d8ff', '#ffffff', '#ffe9a0'],
  acid: ['#e8ff9a', '#c8f060', '#88cc34', '#3c7a1c'],
};

/** What a spell that flies sounds like as it is let go, and where it strikes. */
export const CALLS = {
  ember: ['jet', 'flare'],
  missile: ['dart', 'sting'],
  spark: ['spark'],
  frost: ['chill', 'freeze'],
  dazzle: ['lights', 'pops'],
  orb: ['hum', 'prism'],
  acid: ['spit', 'steam'],
  charm: ['charm'],
  command: ['order'],
  hold: ['hold'],
  slow: ['slow'],
  dust: ['drowse'],
  web: ['stretch', 'stick'],
  grease: ['slick', 'pour'],
  spirit: ['swing', 'clang'],
  fireball: ['whoosh'],
  flask: ['whoosh', 'crash'],
};
/** What is seen where it strikes. `feet` is for what lies on the floor and not at the height of the chest. */
export const LANDS = {
  ember: { fx: 'lick', feet: 1 },
  missile: { fx: 'sting' },
  spark: { fx: 'static', feet: 1 },
  frost: { fx: 'frost', feet: 1 },
  dazzle: { fx: 'lights' },
  orb: { fx: 'prism' },
  acid: { fx: 'splash' },
  charm: { fx: 'hearts' },
  command: { fx: 'kneel' },
  hold: { fx: 'bind', feet: 1, r: 36 },
  slow: { fx: 'drag', feet: 1, r: 46 },
  dust: { fx: 'slumber', feet: 1, r: 46 },
  web: { fx: 'threads', feet: 1, r: 46 },
  grease: { fx: 'slick', feet: 1, r: 44 },
  spirit: { fx: 'clang' },
  flask: { fx: 'lick', feet: 1 },
};

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  /** Rises within the first `a` of its time and falls within the last `b`. */
  swell = (k, a, b) => clamp(k / a) * clamp((1 - k) / b),
  out = k => 1 - (1 - k) ** 3,
  /** The same number for the same spell and `i` in every frame, so that nothing has to be kept for each spark. */
  luck = (q, i) => {
    const s = Math.sin(i * 127.1 + q.seed * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
/** Whatever is painted by `f` is added to what is there, as light is. */
function lit(f) {
  g.globalCompositeOperation = 'lighter';
  f();
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
}
const discs = new Map();
/** A round picture of the radius `r`, in one colour: all of it, or `soft`, in steps that grow brighter towards the middle. */
function disc(r, c, soft) {
  const k = r + c + (soft ? '~' : '');
  let S = discs.get(k);
  if (S) return S;
  if (discs.size > 400) discs.clear();
  S = fine(r * 2, r * 2);
  const z = S.getContext('2d');
  z.fillStyle = c;
  // The outermost steps are so faint that no edge is seen.
  const steps = soft ? 12 : 1;
  for (let n = steps; n; n--) {
    const R = (r * n) / steps;
    z.globalAlpha = soft ? 0.014 + 0.17 * (1 - n / steps) ** 1.4 : 1;
    for (let j = -R; j < R; j += 0.5) {
      const w = Math.round(Math.sqrt(Math.max(0, R * R - (j + 0.25) ** 2)) * 2) / 2;
      z.fillRect(r - w, Math.round((r + j) * 2) / 2, w * 2, 0.5);
    }
  }
  discs.set(k, S);
  return S;
}
/** A glow of light. `flat` presses it down onto the floor. */
function glow(x, y, r, c, a = 1, flat = 1) {
  if (r < 1 || a <= 0) return;
  const S = disc(Math.ceil(r / 4) * 4, c, true);
  g.globalAlpha = clamp(a);
  g.drawImage(S, x - r, y - r * flat, r * 2, r * 2 * flat);
  g.globalAlpha = 1;
}
/** A cloud with a hard edge. */
function puff(x, y, r, c, a = 1) {
  r = Math.round(r);
  if (r < 1 || a <= 0) return;
  g.globalAlpha = clamp(a);
  g.drawImage(disc(r, c), Math.round((x - r) * 2) / 2, Math.round((y - r) * 2) / 2);
  g.globalAlpha = 1;
}
/** The same in finer steps, for flames that grow thinner towards their ends. */
function puffHalf(x, y, r, c) {
  r = Math.max(0.5, Math.round(r * 2) / 2);
  g.drawImage(disc(r, c), Math.round((x - r) * 2) / 2, Math.round((y - r) * 2) / 2);
}
/** A ring, which lies on the floor unless `flat` says otherwise. `part` is how much of it has been drawn yet. */
function ring(x, y, r, c, a = 1, w = 1, flat = 0.5, part = 1, from = 0) {
  if (r <= 0 || a <= 0) return;
  const n = Math.ceil(r * 5);
  for (let i = 0; i < n * part; i++) {
    const q = from + (i / n) * TAU;
    dot(x + Math.cos(q) * r - w / 2, y + Math.sin(q) * r * flat - w / 4, w, Math.max(0.5, w / 2), c, a);
  }
}
function line(x, y, X, Y, c, a = 1, w = 0.5) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(X - x), Math.abs(Y - y)) * 2));
  for (let i = 0; i <= n; i++) dot(x + ((X - x) * i) / n - w / 2, y + ((Y - y) * i) / n - w / 2, w, w, c, a);
}
/** A circle of signs on the floor, with a star of `n` points in it. */
function sigil(x, y, r, c, a, turn, n = 6, skip = 2) {
  ring(x, y, r, c, a);
  ring(x, y, r * 0.8, c, a * 0.7, 0.5);
  const at = (i, s) => {
    const q = turn + (i / n) * TAU;
    return [x + Math.cos(q) * r * s, y + Math.sin(q) * r * s * 0.5];
  };
  for (let i = 0; i < n; i++) {
    line(...at(i, 0.8), ...at(i + skip, 0.8), c, a * 0.75);
    line(...at(i + 0.5, 0.84), ...at(i + 0.5, 0.98), c, a, 1);
  }
}
/** A small star with four rays. */
function star(x, y, s, c, a = 1) {
  for (let i = -s; i <= s; i += 0.5) {
    const k = a * (1 - Math.abs(i) / (s + 0.5));
    dot(x + i, y, 0.5, 0.5, c, k);
    dot(x, y + i, 0.5, 0.5, c, k);
  }
  dot(x - 0.5, y - 0.5, 1.5, 1.5, '#ffffff', a);
}
/** Half the width of a round foot of the radius `r`, `j` below its middle. */
const foot = (r, j) => r * Math.sqrt(Math.max(0, 1 - ((j * 2) / r) ** 2));
/** Light that falls from above, `w` wide at the floor and narrower at its source. */
function shaft(x, y, w, c, a, top = 0) {
  for (const [s, k] of [
    [1, 0.13],
    [0.66, 0.15],
    [0.3, 0.2],
  ])
    for (let j = top; j < y + (w * s) / 4; j += j < y - 2 ? 2 : 0.5) {
      // Its foot is round, because it stands on a floor that is seen from above.
      const n = j < y ? (w * s * (0.55 + (0.45 * (j - top)) / Math.max(1, y - top))) / 2 : foot((w * s) / 2, j - y);
      dot(x - n, j, n * 2, j < y - 2 ? 2 : 0.5, c, a * k * clamp((j - top) / 40 + 0.15));
    }
}
const SIGNS = {
  heart: ['.oo.oo.', 'o##o##o', 'o#####o', 'o#####o', '.o###o.', '..o#o..', '...o...'],
  plus: ['..o..', '..#..', 'o###o', '..#..', '..o..'],
  up: ['...o...', '..o#o..', '.o#.#o.', 'o#...#o'],
  down: ['o#...#o', '.o#.#o.', '..o#o..', '...o...'],
  moon: ['...ooo..', '.oo##...', '.o##....', 'o###....', 'o###....', '.o##...o', '.oo##ooo', '...ooo..'],
};
/** One of the signs above, in dots of the size `s`. `c` is its edge and `d` its inside. */
function sign(k, x, y, c, d = '#ffffff', a = 1, s = 0.5) {
  const L = SIGNS[k];
  L.forEach((r, j) =>
    [...r].forEach((o, i) => {
      if (o !== '.') dot(x + (i - r.length / 2) * s, y + (j - L.length / 2) * s, s, s, o === 'o' ? c : d, a);
    }),
  );
}
/** Lightning from one place to another. It leaps to a new course every few moments, or keeps to one if nothing may flash. */
function lightning(q, now, x, y, X, Y, { a = 1, w = 1, wild = 5, forks = 2, n: own = 0 } = {}) {
  const d = Math.hypot(X - x, Y - y),
    n = Math.max(3, Math.round(d / 7)),
    s = own * 37 + Math.floor(tick(now) / 48) * 101,
    u = -(Y - y) / (d || 1),
    v = (X - x) / (d || 1),
    P = Array.from({ length: n + 1 }, (_, i) => {
      const k = i / n,
        o = (luck(q, s + i) - 0.5) * 2 * wild * (i && i < n ? 1 : 0);
      return [x + (X - x) * k + u * o, y + (Y - y) * k + v * o];
    });
  const run = (L, m, b) => {
    for (const [c, t, o] of [
      ['#3a6ae8', m * 4, 0.28],
      ['#6ab4ff', m * 2, 0.7],
      ['#ffffff', m, 1],
    ])
      for (let i = 1; i < L.length; i++) line(...L[i - 1], ...L[i], c, b * o, t);
  };
  for (let f = 0; f < forks; f++) {
    const i = 1 + Math.floor(luck(q, s + 50 + f) * (n - 1)),
      A = Math.atan2(Y - y, X - x) + (luck(q, s + 60 + f) - 0.5) * 2.4,
      L = [P[i]];
    for (let j = 1; j < 4; j++) {
      const B = A + (luck(q, s + 70 + f * 5 + j) - 0.5) * 1.5;
      L.push([L[j - 1][0] + Math.cos(B) * 5, L[j - 1][1] + Math.sin(B) * 4]);
    }
    run(L, w * 0.5, a * 0.8);
  }
  run(P, w, a);
}
/** Crystals of ice that stand up from the floor. */
function crystals(q, x, y, a, tall = 1, wide = 10, n = 6) {
  for (let i = 0; i < n; i++) {
    const X = x + (luck(q, i) - 0.5) * 2 * wide,
      Y = y + (luck(q, i + 20) - 0.5) * wide * 0.7,
      h = (6 + luck(q, i + 40) * 9) * tall,
      lean = (X - x) * 0.03;
    for (let j = 0; j < h; j += 0.5) {
      const w = 1.75 * (1 - j / h) + 0.5;
      dot(X + lean * j - w, Y - j, w, 0.5, '#e8faff', a);
      dot(X + lean * j, Y - j, w, 0.5, j < h * 0.4 ? '#4a94d8' : '#8ad0f8', a);
    }
  }
}
/** Sparks that climb round somebody in `arms` lines. */
function helix(q, k, now, { r = 12, h = 34, n = 14, arms = 2, C = HOLY, sig = '' } = {}) {
  for (let m = 0; m < arms; m++)
    for (let i = 0; i < n; i++) {
      const p = out(k) * 1.35 - i * 0.045;
      if (p < 0 || p > 1) continue;
      const w = p * 7 + (m / arms) * TAU,
        a = swell(k, 0.08, 0.35) * (1 - i / n),
        X = q.x + Math.cos(w) * r * (1 - p * 0.35),
        Y = q.y - p * h + Math.sin(w) * r * 0.35;
      if (!i && sig) sign(sig, X, Y, C[2], C[0], a);
      else dot(X, Y, i < 4 ? 1.5 : 1, i < 4 ? 1.5 : 1, C[Math.min(C.length - 1, i >> 2)], a);
    }
}
/** Sparks thrown outwards from a point. They slow down, and `fall` pulls them to the floor. */
function burst(q, k, C, { n = 24, r = 30, up = 0, fall = 0, y = -10, s = 1, from = 0 } = {}) {
  for (let i = 0; i < n; i++) {
    const w = luck(q, i + from) * TAU,
      p = out(k) * r * (0.35 + 0.65 * luck(q, i + from + 100)),
      X = q.x + Math.cos(w) * p,
      Y = q.y + y + Math.sin(w) * p * 0.6 - up * out(k) + fall * k * k;
    dot(X, Y, s, s, C[i % C.length], clamp((1 - k) * 1.8));
  }
}
/** The ball of a fire that bursts: clouds that swell, cool down and rise as smoke. `C` runs from the hottest colour to the coldest. */
function blaze(q, k, C, r) {
  const n = 26;
  for (const pass of [0, 1, 2])
    for (let i = 0; i < n; i++) {
      const w = luck(q, i) * TAU,
        far = Math.sqrt(luck(q, i + 30)),
        late = far * 0.16,
        p = clamp((k - late) / (1 - late));
      if (!p || p >= 1) continue;
      const X = q.x + Math.cos(w) * r * far * out(clamp(p * 1.6)),
        Y = q.y - 6 + Math.sin(w) * r * 0.5 * far * out(clamp(p * 1.6)) - p * p * (14 + 20 * luck(q, i + 60)),
        R = r * (0.17 + 0.17 * luck(q, i + 90)) * (p < 0.25 ? 0.5 + p * 2 : 1 - (p - 0.25) * 0.75),
        // Each cloud is a dark one, a coloured one and a hot one inside each other. The hot ones go out first.
        heat = clamp(p * 1.5 + far * 0.2) * (C.length - 1),
        c = C[Math.min(C.length - 1 - pass, Math.floor(heat) + 2 - pass)];
      if (pass && p > [0, 0.6, 0.4][pass]) continue;
      // What has burned out is thin smoke, which comes apart as it rises.
      if (p > 0.42 + 0.22 * luck(q, i + 7)) puff(X, Y, R * 0.9, q.smoke || '#4a3a40', (1 - p) * 0.95);
      else puff(X + pass * 0.5, Y - pass, R * [1, 0.76, 0.46][pass], c, pass ? 1 : clamp((0.75 - p) * 5));
    }
}
/** Light over the whole room for a moment. It does not come when nothing may flash. */
const blink = (k, c, a) => {
  if (motion.on && k < 0.2) dot(-W, -W, W * 4, W * 4, c, a * (1 - k / 0.2));
};
/** The room grows darker while something very bright is in it. */
const dusk = (k, a) => {
  if (motion.on) dot(-W, -W, W * 4, W * 4, '#06040e', a * swell(k, 0.12, 0.4));
};
const turning = now => tick(now) / 900;
/** How a wall of light looks that stands round somebody. `n` panes of it have come together by `k`. */
function panes(q, k, c) {
  const close = out(clamp(k * 1.8)),
    a = swell(k, 0.15, 0.3);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 6; i++) {
      const w = ((i + (j % 2) / 2) / 6) * TAU,
        front = Math.sin(w) > -0.2,
        r = 13 + (1 - close) * 26,
        X = q.x + Math.cos(w) * r * Math.sin(((j + 0.8) / 4.4) * 3.14),
        Y = q.y - 26 + j * 9 + Math.sin(w) * 4 - (1 - close) * (j - 1.5) * -8,
        hot = clamp(1 - Math.abs(k * 7 - j - 1.5));
      for (let n = -3; n <= 3; n += 0.5) {
        const m = 3.5 - Math.abs(n) * 0.55;
        dot(X - m, Y + n, 0.5, 0.5, '#ffffff', a * (front ? 0.9 : 0.4));
        dot(X + m, Y + n, 0.5, 0.5, c, a * (front ? 0.9 : 0.4));
        dot(X - m, Y + n, m * 2, 0.5, hot > 0 ? '#ffffff' : c, a * (0.14 + hot * 0.5) * (front ? 1 : 0.4));
      }
    }
}

/** The five balls of Coloured Lights, from the edge to the middle of each. */
const BALLS = [
  ['#a81820', '#ff4034', '#ffc0b0'],
  ['#b87800', '#ffd21c', '#fff8c0'],
  ['#107838', '#34d85c', '#d0ffd0'],
  ['#1848b8', '#3c94ff', '#c8e8ff'],
  ['#6a20b0', '#b858ff', '#f0d0ff'],
];
function ball(x, y, [edge, c, hot], r = 2.5) {
  puff(x, y, r + 1, edge);
  puff(x, y, r, c);
  dot(x - r / 2, y - r / 2, 1, 1, hot);
}
/** A firework of straight sparks in one colour, which sink as they go out. */
function firework(x, y, k, [edge, c, hot], r) {
  const far = r * out(k),
    from = r * out(clamp(k * 1.5 - 0.5));
  for (let j = 0; j < 10; j++) {
    const w = (j / 10) * TAU + 0.3,
      m = j % 2 ? 0.7 : 1,
      X = Math.cos(w) * m,
      Y = Math.sin(w) * m,
      fall = k * k * 5;
    line(x + X * from, y + Y * from + fall, x + X * far, y + Y * far + fall, k > 0.7 ? edge : c, 1, 1);
    if (k < 0.85) dot(x + X * far - 1, y + Y * far + fall - 1, 2, 2, k < 0.5 ? hot : c);
  }
}
/** The shining ball: the bright bands on it show that it turns. */
function pearl(x, y, r, turn) {
  puff(x, y, r + 1, '#b8701c');
  for (let j = -r; j <= r; j += 0.5) {
    const w = Math.sqrt(Math.max(0, r * r - j * j));
    dot(x - w, y + j, w * 2, 0.5, '#fff0b0');
    // A band runs from pole to pole, and is wide in the middle and narrow at the sides.
    for (let n = 0; n < 5; n++) {
      const at = turn + (n / 5) * TAU + j * 0.06,
        a = Math.sin(at) * w,
        b = Math.sin(at + 0.55) * w;
      if (Math.cos(at + 0.27) > 0 && b > a) dot(x + a, y + j, b - a, 0.5, '#ffc23c');
    }
    const dark = w * clamp((j / r + 0.5) * 0.5);
    dot(x + w - dark, y + j, dark, 0.5, '#e89a2c');
  }
  puff(x - r * 0.35, y - r * 0.4, r * 0.35, '#ffffff');
}
/** One solid ray that is widest near its foot and ends in a point. */
function ray(x, y, w, r, wide, c, a = 1) {
  if (r < 1 || wide <= 0) return;
  const X = Math.cos(w),
    Y = Math.sin(w),
    P = [
      [0, 0],
      [X * r * 0.2 - Y * wide, Y * r * 0.2 + X * wide],
      [X * r, Y * r],
      [X * r * 0.2 + Y * wide, Y * r * 0.2 - X * wide],
    ],
    top = Math.floor(Math.min(...P.map(p => p[1])) * 2) / 2,
    low = Math.max(...P.map(p => p[1]));
  for (let j = top; j <= low; j += 0.5) {
    const L = [];
    P.forEach(([ax, ay], i) => {
      const [bx, by] = P[(i + 1) % 4];
      if (ay <= j !== by <= j) L.push(ax + ((bx - ax) * (j - ay)) / (by - ay));
    });
    if (L.length > 1) dot(x + Math.min(...L), y + j, Math.max(0.5, Math.round(Math.abs(L[0] - L[1]) * 2) / 2), 0.5, c, a);
  }
}
/** A small wing, which points to the left or to the right. `up` is how far it is raised. */
function wing(x, y, side, up, a) {
  for (let f = 0; f < 3; f++) {
    const n = 9 - f * 2.5;
    for (let i = 0; i < n; i += 0.5) {
      const Y = y + f * 2 - (i * up * (3 - f)) / 3 - Math.sin((i / n) * 3.14) * 1.5,
        h = i > n - 1.5 ? 1 : 2;
      dot(x + side * i, Y, 0.5, h + 0.5, '#c87818', a);
      dot(x + side * i, Y, 0.5, h, i < 2 ? '#ffd860' : '#ffffff', a);
    }
  }
}
/** A leaf or a petal from (x, y) along the angle `w`: `len` long, `fat` at its widest, dark at its edge. */
function leaf(x, y, w, len, fat, c, edge, a = 1) {
  const u = Math.cos(w),
    v = Math.sin(w);
  for (const [t, o] of [
    [edge, 1],
    [c, 0],
  ])
    for (let i = 0; i <= len; i += 0.5) {
      const n = Math.round((fat * Math.sin(Math.PI * (0.12 + (0.86 * i) / len)) ** 0.8 + o) * 2) / 2;
      dot(x + u * i - n / 2, y + v * i - n / 2, n, n, t, a);
    }
}
const HAND = [
  '.....ooo.......',
  '..ooo###oooo...',
  '..o##o##o##o...',
  '..o##o##o##ooo.',
  '..o##o##o##o##o',
  '..o##o##o##o##o',
  '..o##o##o##o##o',
  'ooo##########o.',
  'o##o#########o.',
  'o##o##+++####o.',
  '.o###+++++###o.',
  '..o##+++++##o..',
  '...o##+++##o...',
  '....o#####o....',
  '....o#####o....',
];
/** An open hand of light. `side` is 1 for the one on the right and -1 for its mirror image, and `s` the size of its dots. */
function palm(x, y, side, a, s = 1) {
  HAND.forEach((r, j) =>
    [...r].forEach((o, i) => {
      const c = { o: '#b4641c', '#': '#ffd070', '+': '#fffbe0' }[o];
      if (c) dot(x + side * (i - 7) * s - s / 2, y + (j - 8) * s, s, s, c, a * (j > 13 ? 0.6 : 1));
    }),
  );
}
/** A long feather from (x, y) in the direction (u, v), with its quill in the colour of its edge. */
function feather(x, y, u, v, len, fat, c, edge, a) {
  for (const [t, o] of [
    [edge, 1],
    [c, 0],
  ])
    for (let i = 0; i <= len; i += 1.5) {
      const f = i / len,
        n = Math.round((fat * Math.min(1, 0.45 + f) * Math.sqrt(Math.max(0, 1 - Math.max(0, f - 0.72) / 0.3)) + o) * 2) / 2;
      dot(x + u * i - n / 2, y + v * i - n / 2 + f * f * 3, n, n, t, a);
    }
  for (let i = 0; i < len * 0.75; i += 1.5) dot(x + u * i, y + v * i + (i / len) ** 2 * 3, 0.5, 0.5, edge, a * 0.7);
}
/** A small candle and its flame, which stands still if nothing may flicker. */
function candle(x, y, now, p, a) {
  const h = 5 * p,
    lean = pulse(now / 90) * 0.5;
  dot(x - 1.5, y - h, 3, h + 0.5, '#8a5a3a', a);
  dot(x - 1, y - h, 2, h, '#fff4d8', a);
  if (p < 1) return;
  lit(() => glow(x, y - h - 2, 8, '#ff9a30', a * 0.8));
  dot(x - 1.5 + lean / 2, y - h - 3, 3, 2.5, '#ff9a30', a);
  dot(x - 1 + lean, y - h - 4.5, 2, 3.5, '#ffd860', a);
  dot(x - 0.5, y - h - 2.5, 1, 1.5, '#ffffff', a);
}
const windows = new Map();
/** One of three parts of a round church window that lies on the floor: its heart, its petals or its rim. Painted once for each size. */
function glass(r, part) {
  const key = r * 4 + part;
  if (windows.has(key)) return windows.get(key);
  if (windows.size > 24) windows.clear();
  const S = fine(r * 2, r),
    z = S.getContext('2d'),
    LEAD = '#ffe6a0',
    line = 1.1 / r,
    /** The pane at a distance and an angle from the middle, or the metal that holds it. */
    pane = (d, w) => {
      const near = (n, o) => {
        const i = Math.round((w / TAU) * n - o),
          v = w - ((i + o) / n) * TAU;
        return [d * Math.cos(v), d * Math.sin(v), i];
      };
      if (part === 0) {
        if (d > 0.36) return d < 0.36 + line * 1.4 ? LEAD : '';
        const [x, y] = near(6, 0),
          e = Math.hypot(x - 0.21, y) - 0.1;
        if (d < 0.09) return '#fff0b0';
        return Math.abs(e) < line / 2 ? LEAD : e < 0 ? '#f0b030' : '#283c98';
      }
      if (part === 1) {
        if (d <= 0.36 + line * 1.4 || d > 0.86) return '';
        const [x, y, i] = near(12, 0),
          half = 0.05 + 0.105 * clamp((x - 0.4) / 0.27),
          e = x > 0.67 ? Math.hypot(x - 0.67, y) - 0.155 : Math.abs(y) - half;
        return Math.abs(e) < line / 2 ? LEAD : e < 0 ? (i % 2 ? '#c83048' : '#3464d8') : '';
      }
      if (d > 1 || d <= 0.86) return '';
      if (d > 1 - line * 1.6 || d < 0.86 + line * 1.4) return LEAD;
      const [x, y] = near(24, 0.5);
      return Math.hypot(x - 0.93, y) < 0.045 ? '#f0b030' : '#442a78';
    };
  for (let j = 0.25; j < r; j += 0.5) {
    let was = '',
      at = 0;
    for (let i = 0.25; i <= r * 2 + 0.5; i += 0.5) {
      const x = (i - r) / r,
        y = (j - r / 2) / (r / 2),
        c = pane(Math.hypot(x, y), Math.atan2(y, x));
      if (c === was) continue;
      if (was) {
        z.globalAlpha = was === LEAD ? 0.95 : 0.6;
        z.fillStyle = was;
        z.fillRect(at, j - 0.25, i - 0.25 - at, 0.5);
      }
      was = c;
      at = i - 0.25;
    }
  }
  windows.set(key, S);
  return S;
}
/** Where a breath out of somebody's hands ends, `v` from 0 at one edge of the fan to 1 at the other. `q.L` has the ends of some lines in between. */
function reach(q, v) {
  const i = clamp(v) * (q.L.length - 1),
    n = Math.floor(i),
    A = q.L[n],
    B = q.L[Math.min(n + 1, q.L.length - 1)];
  return [A[0] + (B[0] - A[0]) * (i - n), A[1] + (B[1] - A[1]) * (i - n)];
}
/** Pictures of the squares under a breath, painted once by `f(mark, i)`, and shown from the moment when `front` (in squares) has come that far. */
function squares(q, front, a, f) {
  if (!q.T) return;
  q.pics ||= q.T.map((_, i) => {
    const S = fine(36, 20),
      z = S.getContext('2d');
    f((x, y, c, o = 1, w = 0.5) => {
      z.globalAlpha = o;
      z.fillStyle = c;
      z.fillRect(Math.round((18 + x) * 2) / 2, Math.round((10 + y) * 2) / 2, w, 0.5);
    }, i);
    return S;
  });
  q.T.forEach(([x, y, d], i) => {
    g.globalAlpha = clamp((front - d + 0.6) * 2) * clamp(a);
    if (g.globalAlpha > 0) g.drawImage(q.pics[i], Math.round(x) - 18, Math.round(y) - 10);
  });
  g.globalAlpha = 1;
}
/** A lump of ice with flat sides and a dark edge. There are five shapes. */
const lumps = new Map();
function lump(x, y, r, v, a = 1) {
  r = Math.max(1, Math.round(r * 2) / 2);
  v = Math.floor(v) % 5;
  let S = lumps.get(r * 10 + v);
  if (!S) {
    S = fine(r * 2 + 2, r * 2 + 2);
    const z = S.getContext('2d'),
      n = 5 + (v % 3),
      // How far the side is from the middle in the direction `w`, for a shape with `n` corners.
      side = w => {
        const u = ((((w + v * 1.3) % (TAU / n)) + TAU / n) % (TAU / n)) - TAU / n / 2;
        return (r * Math.cos(Math.PI / n)) / Math.cos(u);
      };
    for (let j = -r; j <= r; j += 0.5)
      for (let i = -r; i <= r; i += 0.5) {
        const w = Math.atan2(j * 1.15, i),
          d = Math.hypot(i, j * 1.15) / side(w);
        if (d > 1) continue;
        const face = Math.floor(((w + v * 1.3) / TAU + 2) * n),
          mid = ((face + 0.5) / n) * TAU - v * 1.3,
          sun = Math.cos(mid + 2.2);
        z.fillStyle =
          d > 1 - 0.6 / r
            ? sun > 0.3
              ? '#c4e8ff'
              : '#1c3f6e'
            : d < 0.45
              ? i + j < 0
                ? '#f4fcff'
                : '#b4e0fa'
              : sun > 0.4
                ? '#ffffff'
                : sun > -0.35
                  ? '#8cc8f0'
                  : '#4a86c0';
        z.fillRect(r + 1 + i, r + 1 + j, 0.5, 0.5);
      }
    lumps.set(r * 10 + v, S);
  }
  g.globalAlpha = clamp(a);
  g.drawImage(S, Math.round((x - r - 1) * 2) / 2, Math.round((y - r - 1) * 2) / 2);
  g.globalAlpha = 1;
}

/** Every effect as [milliseconds, what lies on the floor under everybody, what is in front of them]. `q` has the place, and `k` runs from 0 to 1. */
const KINDS = {
  // ---- what belongs to every spell ----
  /** Somebody gathers strength for a spell of the colour `c`. */
  charge: [
    480,
    (q, k, now) => {
      const a = swell(k, 0.15, 0.5);
      lit(() => glow(q.x, q.y, 24, q.c, a * 0.5, 0.5));
      sigil(q.x, q.y, 12 + 5 * out(k), q.c, a * 0.9, turning(now) + k * 2, q.holy ? 8 : 5, q.holy ? 3 : 2);
    },
    (q, k) => {
      for (let i = 0; i < 12; i++) {
        const p = clamp(k * 2.2 - luck(q, i) * 0.5);
        if (!p || p >= 1) continue;
        const w = luck(q, i + 20) * TAU + p * 2,
          r = 17 * (1 - p);
        dot(q.x + Math.cos(w) * r, q.y - 14 + Math.sin(w) * r * 0.8, 1, 1, i % 3 ? q.c : '#ffffff', p);
      }
      lit(() => glow(q.x, q.y - 14, 11, q.c, swell(k, 0.35, 0.5) * 0.8));
    },
  ],
  /** A plain ring, for what is no spell. */
  ring: [
    700,
    null,
    (q, k) => {
      ring(q.x, q.y, q.r * out(k), q.c, 1 - k, 1.5);
      ring(q.x, q.y, q.r * out(k) * 0.82, q.c, (1 - k) * 0.4, 0.5);
    },
  ],
  // ---- fire ----
  blast: [
    900,
    (q, k) => {
      if (q.big) dusk(k, 0.3);
      lit(() => glow(q.x, q.y, q.r * 1.7, q.C[2], clamp(1.3 - k * 1.5) * 0.9, 0.5));
      if (k < 0.45) ring(q.x, q.y, q.r * 1.35 * out(k / 0.45), q.C[1], 1 - k / 0.45, 2.5);
    },
    (q, k) => {
      blink(k, q.C[1], 0.3);
      lit(() => glow(q.x, q.y - 8, q.r * 1.1, q.C[2], clamp(1 - k * 2.2) * 0.8));
      if (!q.holy) blaze(q, k, q.C, q.r);
      else {
        for (let i = 0; i < 18; i++) {
          const w = (i / 18) * TAU + 0.1,
            a = clamp(1 - k * 1.4),
            r = q.r * 1.25 * out(k) * (i % 2 ? 1 : 0.7);
          lit(() =>
            line(
              q.x + Math.cos(w) * r * 0.25,
              q.y - 8 + Math.sin(w) * r * 0.14,
              q.x + Math.cos(w) * r,
              q.y - 8 + Math.sin(w) * r * 0.55,
              q.C[1 + (i % 2)],
              a * 0.8,
              i % 2 ? 1 : 2,
            ),
          );
        }
        lit(() => shaft(q.x, q.y, q.r * 1.1, q.C[2], swell(k, 0.1, 0.6)));
        for (let i = 0; i < 14; i++)
          star(
            q.x + (luck(q, i) - 0.5) * q.r * 2,
            q.y - 6 + (luck(q, i + 20) - 0.5) * q.r - k * 26,
            2.5,
            q.C[2],
            swell(clamp(k * 1.4 - luck(q, i + 40) * 0.4), 0.2, 0.5),
          );
      }
      burst(q, k, q.C.slice(0, 4), { n: 46, r: q.r * 1.7, up: 16, fall: 34 });
    },
  ],
  /** Fire on one square, for a moment. */
  lick: [
    560,
    (q, k) => lit(() => glow(q.x, q.y, 20, '#ff8a28', swell(k, 0.1, 0.5) * 0.7, 0.5)),
    (q, k, now) => {
      const f = Math.floor(tick(now) / 70 + q.x);
      if (k < 0.85)
        for (const [i, j] of [
          [-9, 1],
          [0, 5],
          [9, 1],
          [0, -3],
          [-5, 4],
          [5, -1],
        ])
          flame(g, q.x + i, q.y + j - k * 3, (f + i) & 1, (k < 0.2 || k > 0.65 ? 3 : 0) + ((f + j) & 1));
      for (let i = 0; i < 6; i++) {
        const p = clamp(k * 1.5 - luck(q, i) * 0.5);
        if (p) dot(q.x + (luck(q, i + 9) - 0.5) * 24, q.y - p * 30, 1, 1, HOT[1 + (i % 3)], 1 - p);
      }
    },
  ],
  /** Tongues of fire that sweep out of somebody's hands, over the squares `T`. */
  breath: [
    1050,
    (q, k) => {
      const front = clamp(k / 0.24) * 3,
        a = clamp((1 - k) / 0.3);
      squares(q, front, a, (mark, i) => {
        // Soot, thick in the middle of a square and ragged at its edge.
        for (let y = -8; y < 8; y += 0.5)
          for (let x = -16; x < 16; x += 0.5) {
            const d = Math.abs(x) / 16 + Math.abs(y) / 8,
              n = luck(q, i * 900 + x * 71 + y * 13);
            if (d < 0.72 + n * 0.28) mark(x, y, d + n * 0.3 > 0.95 ? '#5a2014' : '#12080c', 0.86 - d * 0.2);
          }
        // Cracks that still glow run outwards.
        const [X, Y] = q.T[i],
          to = Math.atan2((Y - q.y) * 2, X - q.x);
        for (let m = 0; m < 5; m++) {
          let w = to + (m - 2) * 0.5,
            x = (luck(q, i * 9 + m) - 0.5) * 14 - Math.cos(to) * 5,
            y = (luck(q, i * 9 + m + 40) - 0.5) * 7 - Math.sin(to) * 2.5;
          for (let j = 0; j < 22; j++) {
            if (j % 5 === 4) w += (luck(q, i * 50 + m * 9 + j) - 0.5) * 2;
            x += Math.cos(w) * 0.5;
            y += Math.sin(w) * 0.25;
            if (Math.abs(x) / 16 + Math.abs(y) / 8 < 0.88) mark(x, y, j < 7 ? '#ffd860' : j < 14 ? '#ff8a28' : '#d8401c', 1, 1);
          }
        }
      });
      const [x, y] = reach(q, 0.5);
      lit(() => glow((q.x + x) / 2, (q.y + y) / 2, 46, '#f0641e', swell(k, 0.12, 0.5) * 0.6, 0.5));
    },
    (q, k, now) => {
      const t = clamp(k / 0.68),
        n = 9,
        hx = q.x,
        hy = q.y - 14;
      if (t < 1) {
        // From the coldest colour, which reaches farthest, to the hottest, which stays close to the hands.
        for (const [c, wide, far] of [
          ['#8a2a1c', 1, 1],
          ['#f0641e', 0.8, 0.93],
          ['#ffa62e', 0.58, 0.8],
          ['#fff0a0', 0.36, 0.6],
          ['#ffffff', 0.2, 0.36],
        ])
          for (let i = 0; i < n; i++) {
            const own = luck(q, i),
              [X, Y] = reach(q, i / (n - 1)),
              // It shoots out, licks to and fro, and at last lets go of the hands.
              tip = out(clamp(t * 2.7 - own * 0.25)) * (1 + 0.16 * own) * (1 + 0.06 * pulse(now / 55 + i * 2)),
              root = clamp((t - 0.5) / 0.5) ** 1.3 * 1.05,
              end = root + (tip - root) * far,
              d = Math.hypot(X - hx, Y - hy) || 1,
              ux = -(Y - hy) / d,
              uy = (X - hx) / d;
            if (end <= root) continue;
            const steps = Math.ceil(((end - root) * d) / 2);
            for (let j = 0; j <= steps; j++) {
              const m = j / steps,
                p = root + (end - root) * m,
                sway = Math.sin(p * 6 - t * 13 + i * 1.7) * 4.5 * p,
                // The ends of the tongues curl upwards.
                lift = p * p * (3 + own * 7) * (0.5 + t * 1.3),
                r = (1.2 + 6.4 * Math.sqrt(p)) * wide * (1 - m ** 2.2) * (root ? clamp(m * 2.2) * (1 - root * 0.75) : 1);
              if (r < 0.5) continue;
              puffHalf(hx + (X - hx) * p + ux * sway, hy + (Y - hy) * p + uy * sway * 0.6 - lift, r, c);
            }
          }
      }
      // Sparks are torn off and rise.
      for (let i = 0; i < 34; i++) {
        const p = clamp((k - 0.08 - luck(q, i) * 0.4) / 0.5);
        if (!p || p >= 1) continue;
        const [X, Y] = reach(q, luck(q, i + 40)),
          m = (0.35 + 0.6 * luck(q, i + 80)) * (0.6 + 0.5 * out(p));
        dot(
          hx + (X - hx) * m + Math.sin(p * 7 + i) * 2,
          hy + (Y - hy) * m - p * (14 + 18 * luck(q, i + 120)),
          i % 3 ? 1 : 1.5,
          i % 3 ? 1 : 1.5,
          HOT[1 + Math.floor(p * 2.9)],
          clamp((1 - p) * 2),
        );
      }
      // Two open hands full of light.
      lit(() => glow(hx, hy, 15, '#ffd860', clamp(1.7 - t * 2.4) * swell(k, 0.03, 0.4)));
    },
  ],
  pillar: [
    1000,
    (q, k, now) => {
      dusk(k, 0.4);
      const a = swell(k, 0.1, 0.35);
      lit(() => glow(q.x, q.y, 74, '#ffa62e', a * 0.9, 0.5));
      sigil(q.x, q.y, 40 * out(clamp(k * 4)), '#fff0a0', a, turning(now), 8, 3);
    },
    (q, k, now) => {
      blink(clamp(k - 0.12) + (k < 0.12 ? 1 : 0), '#fff0a0', 0.3);
      const down = clamp(k / 0.14),
        w = Math.min(1, k * 7) * clamp((1 - k) * 2.4),
        end = q.y * down;
      // The edges of the column waver, and streaks run up through it.
      for (const [r, c, o] of [
        [29, '#f0641e', 0.5],
        [21, '#ffa62e', 0.65],
        [13, '#ffe070', 0.85],
        [6, '#ffffff', 1],
      ])
        for (let j = 0; j < end + (down < 1 ? 0 : (r * w) / 2); j += j < end - 2 ? 2 : 0.5) {
          const wave = (1 + 0.13 * Math.sin(j * 0.11 + tick(now) / 45 + r) + 0.07 * Math.sin(j * 0.31 - tick(now) / 27)) * r * w,
            n = j < end ? wave : foot(r * w, j - end);
          dot(q.x - n, j, n * 2, j < end - 2 ? 2 : 0.5, c, o * clamp(w * 1.4));
        }
      if (down < 1) return;
      for (let i = 0; i < 22; i++) {
        const p = (luck(q, i) + k * (1.5 + luck(q, i + 30))) % 1,
          X = q.x + (luck(q, i + 60) - 0.5) * 46 * w;
        dot(X, q.y * (1 - p), 1, 7, i % 2 ? '#ffffff' : '#fff0a0', w * 0.8);
      }
      for (let i = 0; i < 9; i++) {
        const u = (i / 9) * TAU;
        flame(g, q.x + Math.cos(u) * 33 * w, q.y + 4 + Math.sin(u) * 15 * w, (Math.floor(tick(now) / 80) + i) & 1, w > 0.6 ? i % 2 : 3);
      }
      const h = clamp((k - 0.14) / 0.4);
      ring(q.x, q.y, 70 * out(h), '#fff0a0', 1 - h, 2.5);
      burst(q, clamp((k - 0.14) / 0.86), HOT, { n: 40, r: 60, up: 34, fall: 26 });
    },
  ],
  // ---- lightning ----
  zap: [
    430,
    (q, k) => {
      dusk(k, 0.45);
      lit(() => {
        for (const [x, y] of q.L.slice(1)) glow(x, y + 10, 26, '#58a8ff', clamp(1 - k) * 0.8, 0.5);
      });
    },
    (q, k, now) => {
      blink(k, '#c8e4ff', 0.35);
      const a = k < 0.6 ? 1 : (1 - k) / 0.4;
      for (let i = 1; i < q.L.length; i++) lightning(q, now, ...q.L[i - 1], ...q.L[i], { a, w: 1.5 * a, wild: 5, forks: i % 2, n: i });
      // A second, thinner one winds about the first.
      if (k < 0.7) lightning(q, now, ...q.L[0], ...q.L.at(-1), { a: a * 0.6, w: 0.5, wild: 13, forks: 3, n: 77 });
      const [x, y] = q.L[0];
      lit(() => glow(x, y, 18, '#8adcff', a));
      star(x, y, 7 * a, '#8adcff', a);
    },
  ],
  /** Small sparks that still run over whoever or whatever was struck. */
  static: [
    420,
    (q, k) => lit(() => glow(q.x, q.y, 18, '#58a8ff', (1 - k) * 0.7, 0.5)),
    (q, k, now) => {
      for (let i = 0; i < 3; i++) {
        const w = luck(q, i + Math.floor(tick(now) / 70) * 7) * TAU,
          h = luck(q, i + 30 + Math.floor(tick(now) / 70) * 7) * 20;
        lightning(q, now, q.x, q.y - h, q.x + Math.cos(w) * 12, q.y - h + Math.sin(w) * 8, {
          a: 1 - k,
          w: 0.5,
          wild: 3,
          forks: 0,
          n: i + 5,
        });
      }
      burst(q, k, VOLT, { n: 14, r: 24, fall: 16 });
    },
  ],
  // ---- cold ----
  frost: [
    760,
    (q, k) => {
      const a = swell(k, 0.15, 0.4);
      g.globalAlpha = a * 0.45;
      g.fillStyle = '#c8f0ff';
      g.beginPath();
      g.ellipse(q.x, q.y, 16, 8, 0, 0, 7);
      g.fill();
      g.globalAlpha = 1;
    },
    (q, k) => {
      crystals(q, q.x, q.y, swell(k, 0.1, 0.35), out(clamp(k * 5)) * (q.tall || 1), 10, q.n);
      for (let i = 0; i < 5; i++)
        star(
          q.x + (luck(q, i + 70) - 0.5) * 26,
          q.y - luck(q, i + 80) * 22 - k * 6,
          2,
          '#d4f4ff',
          swell(clamp(k * 1.3 - i * 0.06), 0.2, 0.4),
        );
    },
  ],
  /** An icy wind out of somebody's hands, which freezes the squares `T` as it sweeps over them. */
  gale: [
    1250,
    (q, k) => {
      const far = Math.max(1, ...(q.T || []).map(o => o[2])),
        front = clamp(k / 0.34) * (far + 0.6),
        a = clamp((1 - k) / 0.28);
      squares(q, front, a, (mark, i) => {
        for (let y = -8; y < 8; y += 0.5)
          for (let x = -16; x < 16; x += 0.5) {
            const d = Math.abs(x) / 16 + Math.abs(y) / 8;
            if (d < 0.82 + 0.18 * luck(q, i * 900 + x * 71 + y * 13)) mark(x, y, '#5aa4dc', 0.3 + d * 0.14);
          }
        // Feathers of frost, which lie flat and all grow away from whoever cast it.
        const [X, Y] = q.T[i],
          to = Math.atan2((Y - q.y) * 2, X - q.x),
          draw = (x, y, w, n, c, o) => {
            for (let j = 0; j < n; j += 0.5) {
              const u = x + Math.cos(w) * j,
                v = y + (Math.sin(w) * j) / 2;
              if (Math.abs(u) / 16 + Math.abs(v) / 8 < 0.97) mark(u, v, c, o);
            }
          };
        for (const m of [-1, 0, 1]) {
          const w = to + m * 0.42 + (luck(q, i * 5 + m) - 0.5) * 0.3,
            x = -Math.cos(to) * 10 - Math.sin(to) * m * 5,
            y = (-Math.sin(to) * 10 + Math.cos(to) * m * 5) / 2;
          draw(x, y, w, 21, '#ffffff', 0.95);
          for (let j = 3; j < 20; j += 2.5)
            for (const e of [-0.95, 0.95]) draw(x + Math.cos(w) * j, y + (Math.sin(w) * j) / 2, w + e, (21 - j) * 0.36, '#d4f4ff', 0.8);
        }
      });
      // A few long spikes have been blown over by the wind. They stand behind the figures, so that nobody is hidden.
      const S = (q.T || []).filter((o, i) => o[2] > far * 0.45 && i % 3 === 1).slice(0, 6);
      S.forEach(([x, y, d], i) => {
        const up = out(clamp((front - d) * 0.8)) * clamp((1 - k) / 0.2);
        if (!up) return;
        const w = Math.atan2((y - q.y) * 2, x - q.x);
        for (const [m, size] of [
          [-1, 0.55],
          [1, 0.65],
          [0, 1],
        ]) {
          const h = (21 + 8 * luck(q, i)) * size * up,
            X = x - Math.sin(w) * m * 5,
            Y = y + Math.cos(w) * m * 2.5,
            lx = Math.cos(w + m * 0.3) * 0.62,
            ly = Math.sin(w + m * 0.3) * 0.31 - 0.95;
          for (let j = 0; j < h; j += 0.5) {
            const r = 3.4 * size * (1 - j / h) + 0.25,
              u = X + lx * j,
              v = Y + ly * j;
            dot(u - r, v, r, 1, '#f0fbff', a);
            dot(u, v, r, 1, j < h * 0.35 ? '#3a78b8' : '#7cc0ee', a);
            dot(u + r, v, 0.5, 1, '#1c4a80', a);
          }
        }
      });
    },
    (q, k) => {
      const hx = q.x,
        hy = q.y - 14,
        at = (v, p, high = 0) => {
          const [X, Y] = reach(q, v);
          return [hx + (X - hx) * p, hy + (Y - hy) * p - high * p];
        };
      // Powder snow that billows out, wider and thinner the farther it has come.
      for (let i = 0; i < 46; i++) {
        const p = (k - luck(q, i + 600) * 0.36) / 0.2;
        if (p <= 0 || p >= 1) continue;
        const [x, y] = at(0.04 + 0.92 * luck(q, i + 650), p, 5 + 6 * luck(q, i + 700));
        puff(x, y, 1.5 + 8 * p, i % 3 ? '#8ad0f8' : '#e8f8ff', 0.4 * (1 - p * 0.75));
      }
      // Streaks of wind and driven snow.
      for (let i = 0; i < 120; i++) {
        const p = (k - luck(q, i) * 0.42) / (0.14 + 0.09 * luck(q, i + 100));
        if (p <= 0 || p >= 1.25) continue;
        const v = luck(q, i + 200),
          high = luck(q, i + 300) * 15,
          n = 0.08 + 0.16 * luck(q, i + 400),
          a = clamp((1.25 - p) * 3),
          A = at(v, clamp(p - n), high),
          B = at(v, clamp(p), high);
        if (i % 3) line(...A, ...B, ICE[i % 4 === 3 ? 2 : i % 4], a * 0.85, i % 7 ? 0.5 : 1);
        else {
          const y = Math.sin(p * 9 + i) * 2.5;
          dot(B[0] - 1, B[1] + y - 1, 2, 2, '#ffffff', a);
          dot(B[0] - 1.5, B[1] + y - 0.5, 3, 1, '#d4f4ff', a);
        }
      }
      // Long gusts that end in a curl.
      for (let i = 0; i < 5; i++) {
        const p = clamp((k - 0.05 - i * 0.055) / 0.42);
        if (!p || p >= 1) continue;
        const v = 0.1 + 0.2 * i,
          high = 8 + (i % 2) * 7;
        for (let j = 0; j < 90; j++) {
          const s = p * 1.5 - j * 0.006;
          if (s < 0.08) break;
          let [x, y] = at(v, Math.min(s, 0.86), high);
          if (s > 0.86) {
            const w = Math.min((s - 0.86) * 13, 6),
              r = 6 - w * 0.75;
            x += Math.sin(w) * r * 1.2;
            y += (Math.cos(w) - 1) * r + (6 - r) * -0.4;
          } else y += Math.sin(s * 8 + i * 2) * 3;
          dot(x, y, 1, 1, j < 45 ? '#ffffff' : '#8ad0f8', clamp((1 - p) * 4) * (1 - j / 100));
        }
      }
      // The front itself: a jagged crest that sweeps outwards and leaves the frost behind it.
      const f = k / 0.34;
      if (f < 1.12) {
        const n = 44,
          a = clamp((1.12 - f) * 6);
        for (let i = 0; i <= n; i++) {
          const o = luck(q, i + 500),
            s = Math.min(1, f) * (0.94 + 0.06 * Math.sin(i * 1.3)),
            [x, y] = at(i / n, s),
            [X, Y] = at(i / n, s + 0.05 + 0.05 * o, 2),
            h = (3 + 8 * o) * clamp(f * 2);
          line(x, y, X, Y - h, i % 3 ? '#ffffff' : '#8ad0f8', a, 1);
          line(...at(i / n, Math.max(0, s - 0.09)), x, y, '#d4f4ff', a * 0.7, 1);
        }
      }
      lit(() => glow(hx, hy, 14, '#8ad0f8', swell(clamp(k / 0.6), 0.08, 0.4)));
    },
  ],
  /** A block of ice that falls out of the cloud. `r` is how large it is. */
  hail: [
    230,
    (q, k) => puffFlat(q.x, q.y, 2 + (q.r || 4) * 1.4 * k, '#060a18', 0.55 * k),
    (q, k) => {
      const r = Math.min(q.r || 4, 10),
        p = k * k * 0.6 + k * 0.4,
        X = q.x + (1 - p) * 12,
        Y = q.y - r * 0.6 - (1 - p) * 82;
      for (let i = -1; i <= 1; i++)
        for (let j = 0; j < 12 * p + 3; j++)
          dot(X + i * r * 0.65 + j * 0.3, Y - r * 0.5 - j * 2, 0.5, 2, i ? '#8ad0f8' : '#ffffff', 0.8 * (1 - j / 15));
      lump(X, Y, r, q.seed + k * 3);
    },
  ],
  /** Where it has struck: shards fly, and a piece bounces. */
  splinter: [
    420,
    (q, k) => ring(q.x, q.y, (q.r || 4) * 2.6 * out(k), '#d4f4ff', 1 - k, 1),
    (q, k) => {
      const r = Math.min(q.r || 4, 10);
      for (let i = 0; i < 6; i++) {
        const w = (i / 6) * TAU + luck(q, i),
          far = r * (1.6 + 2 * luck(q, i + 10)),
          at = p => [
            q.x + Math.cos(w) * far * p,
            q.y - 2 + Math.sin(w) * far * p * 0.5 - Math.sin(clamp(p) * Math.PI) * (6 + 9 * luck(q, i + 20)),
          ];
        if (k < 1) line(...at(Math.max(0, k * 1.15 - 0.09)), ...at(k * 1.15), i % 3 ? '#d4f4ff' : '#ffffff', clamp((1 - k) * 3), 1);
      }
      const w = luck(q, 60) * TAU,
        hop = k < 0.6 ? Math.sin((k / 0.6) * Math.PI) * 13 : Math.sin(((k - 0.6) / 0.4) * Math.PI) * 4;
      lump(q.x + Math.cos(w) * r * 2.4 * k, q.y + Math.sin(w) * r * 1.2 * k - r * 0.3 - hop, r * 0.45, q.seed + k * 6, clamp((1 - k) * 5));
    },
  ],
  /** What is left of it: broken lumps, which lie about and melt. */
  rubble: [
    800,
    (q, k) => {
      const r = Math.min(q.r || 4, 10),
        a = clamp((1 - k) / 0.3);
      puffFlat(q.x, q.y + 0.5, r * 1.9, '#0a1228', 0.4 * a);
      for (let i = 0; i < 14; i++) {
        const w = luck(q, i + 30) * TAU,
          d = r * 2.4 * Math.sqrt(luck(q, i + 60));
        dot(q.x + Math.cos(w) * d, q.y + Math.sin(w) * d * 0.5, i % 4 ? 0.5 : 1, 0.5, ICE[i % 3], a);
      }
      for (let i = 0; i < 3; i++) {
        const w = q.seed + i * 2.1;
        lump(q.x + Math.cos(w) * r * 0.85, q.y + Math.sin(w) * r * 0.4 - r * 0.25, r * [0.3, 0.42, 0.64][i], q.seed + i, a);
      }
    },
    null,
  ],
  /** The cloud over an ice storm, and the snow that whirls under it. */
  storm: [
    1250,
    (q, k) => {
      dusk(k, 0.3);
      const a = swell(k, 0.15, 0.3);
      puffFlat(q.x, q.y, q.r, '#14284e', 0.42 * a);
      ring(q.x, q.y, q.r, '#8ad0f8', a * 0.7, 1);
    },
    (q, k) => {
      const a = swell(k, 0.12, 0.3),
        grown = 0.45 + 0.55 * out(clamp(k * 4)),
        Y = q.y - 84;
      // Snow is driven round and round, wider at the top than on the floor.
      for (let i = 0; i < 90; i++) {
        const h = luck(q, i + 160),
          r = q.r * (0.55 + 0.4 * h) * (0.75 + 0.3 * luck(q, i)),
          w = luck(q, i + 80) * TAU + k * 9;
        for (let j = 0; j < (i % 3 ? 5 : 1); j++)
          dot(
            q.x + Math.cos(w - j * 0.035) * r,
            q.y - h * 72 + Math.sin(w - j * 0.035) * r * 0.5,
            i % 3 ? 1 : 1.5,
            i % 3 ? 0.5 : 1.5,
            ICE[i % 3],
            a * 0.9 * (1 - j * 0.18),
          );
      }
      // The cloud turns as well. Its edge is dark and its folds are pale.
      for (const [c, s, up] of [
        ['#1c2742', 1, 0],
        ['#3c5480', 0.8, 1.5],
        ['#7ba0cc', 0.5, 3],
      ])
        for (let i = 0; i < 22; i++) {
          const arm = i % 2,
            u = (i >> 1) / 11,
            w = u * 5.2 + arm * Math.PI + k * 5,
            d = q.r * 0.86 * grown * (0.12 + 0.88 * u);
          puff(q.x + Math.cos(w) * d, Y + Math.sin(w) * d * 0.3 - up, (9.5 - 4.5 * u) * s * grown, c, a);
        }
      for (let m = 0; m < 2; m++)
        for (let i = 0; i < 70; i++) {
          const u = i / 70,
            w = u * 5.2 + m * Math.PI + k * 5 + 0.35,
            d = q.r * 0.86 * grown * (0.1 + 0.9 * u);
          dot(q.x + Math.cos(w) * d, Y - 3 + Math.sin(w) * d * 0.3, 1, 0.5, '#e4f4ff', a * (1 - u * 0.6));
        }
    },
  ],
  // ---- blows of single spells ----
  /** A bolt of force strikes. */
  sting: [
    300,
    null,
    (q, k) => {
      lit(() => glow(q.x, q.y, 14, '#8fb4ff', 1 - k));
      star(q.x, q.y, 6 * (1 - k * 0.5), '#8fb4ff', 1 - k);
      ring(q.x, q.y, 11 * out(k), '#dce8ff', 1 - k, 1, 1);
      burst(q, k, BITE.missile, { n: 10, r: 18, y: 0 });
    },
  ],
  lights: [
    820,
    (q, k) => {
      const i = Math.min(4, Math.floor(k / 0.15));
      lit(() => glow(q.x, q.y + 12, 26, BALLS[i][1], (1 - k) * 0.5, 0.5));
    },
    (q, k) => {
      // The balls go round the head, and pop one after the other.
      for (let i = 0; i < 5; i++) {
        const at = 0.03 + i * 0.15,
          p = (k - at) / 0.36,
          w = i * 2.51 - 2.2 + Math.min(k, at) * 5,
          far = 0.35 + 0.65 * out(clamp(Math.min(k, at) * 5 + 0.2)),
          x = q.x + Math.cos(w) * 17 * far,
          y = q.y - 7 + Math.sin(w) * 12 * far;
        if (p < 0) ball(x, y, BALLS[i]);
        else if (p < 1) firework(x, y, p, BALLS[i], 13);
      }
    },
  ],
  prism: [
    800,
    (q, k) => lit(() => glow(q.x, q.y + 12, 44, '#ffd860', swell(k, 0.2, 0.7), 0.5)),
    (q, k, now) => {
      const p = (k - 0.2) / 0.8;
      if (p < 0) {
        // It swells, and cracks run over it.
        const r = 8 + k * 25;
        pearl(q.x, q.y, r, tick(now) / 130);
        for (let i = 0; i < 6; i++) {
          const w = i * 1.05 + 0.3,
            at = (m, o) => [q.x + Math.cos(w + o) * r * m, q.y + Math.sin(w + o) * r * m],
            far = clamp(k * 7);
          line(...at(0.1, 0), ...at(0.5 * far, 0.35), '#8a4a10', 1, 1);
          line(...at(0.5 * far, 0.35), ...at(far, -0.05), '#8a4a10', 1, 1);
        }
        return;
      }
      blink(p, '#fff4c0', 0.16);
      // The after-image stays when the rays have closed again.
      const ghost = clamp((1 - p) * 2) * 0.4;
      for (let i = 0; i < 8; i++) ray(q.x, q.y, (i / 8) * TAU + 0.2, i % 2 ? 19 : 34, i % 2 ? 2.5 : 3.5, '#ffffff', ghost);
      const thin = clamp(1.25 - p * 2.1),
        far = 0.45 + 0.55 * out(clamp(p * 5));
      for (const [c, m, l] of [
        ['#e89a2c', 1.45, 1],
        ['#ffe27a', 1, 0.94],
        ['#ffffff', 0.5, 0.84],
      ])
        for (let i = 0; i < 8; i++) ray(q.x, q.y, (i / 8) * TAU + 0.2, (i % 2 ? 27 : 46) * far * l, (i % 2 ? 3.5 : 5) * thin * m, c);
      puff(q.x, q.y, 7 * thin, '#ffffff');
      // Pieces of its shell.
      for (let i = 0; i < 14; i++) {
        const w = luck(q, i) * TAU,
          d = 10 + out(p) * (16 + 20 * luck(q, i + 20)),
          s = 1 + 1.5 * luck(q, i + 40);
        dot(q.x + Math.cos(w) * d, q.y + Math.sin(w) * d * 0.7 + p * p * 16, s, s, HOLY[1 + (i % 3)], clamp((1 - p) * 2));
      }
    },
  ],
  splash: [
    950,
    (q, k) => {
      const r = 15 * out(clamp(k * 3)),
        a = clamp((1 - k) * 2);
      puffFlat(q.x, q.y + 11, r, '#3c7a1c', a * 0.8);
      puffFlat(q.x, q.y + 10.5, r * 0.75, '#88cc34', a * 0.8);
      lit(() => glow(q.x, q.y + 11, 26, '#88cc34', a * 0.5, 0.5));
    },
    (q, k) => {
      burst(q, clamp(k * 1.6), ['#e8ff9a', '#c8f060', '#88cc34', '#3c7a1c'], { n: 30, r: 26, y: 0, up: 12, fall: 40, s: 1.5 });
      for (let i = 0; i < 8; i++) {
        const p = clamp(k * 1.8 - luck(q, i) * 0.8);
        if (p > 0 && p < 1) ring(q.x + (luck(q, i + 9) - 0.5) * 22, q.y + 9 - p * 13, 1 + p * 2.2, '#c8f060', 1 - p, 0.5, 1);
      }
    },
  ],
  hearts: [
    1050,
    (q, k) => lit(() => glow(q.x, q.y + 12, 28, '#ff80b8', swell(k, 0.1, 0.5) * 0.8, 0.5)),
    (q, k) => {
      for (let i = 0; i < 9; i++) {
        const p = clamp(k * 1.4 - i * 0.045);
        if (!p || p >= 1) continue;
        const w = p * 5 + (i / 3) * TAU;
        sign(
          'heart',
          q.x + Math.cos(w) * 13 * (1 - p * 0.4),
          q.y + 8 - p * 34 + Math.sin(w) * 4,
          '#c83a80',
          i % 2 ? '#ff80b8' : '#ffd0e8',
          swell(p, 0.1, 0.4),
          i % 3 ? 0.5 : 1,
        );
      }
      if (k < 0.35) sign('heart', q.x, q.y - 4, '#ff80b8', '#ffffff', 1 - k / 0.35, 1 + Math.round(k * 14) / 2);
    },
  ],
  /** A word that nobody can stand up against: it presses down from above. */
  kneel: [
    760,
    (q, k) => {
      ring(q.x, q.y + 12, 26 * out(k), '#ffe07a', 1 - k, 2);
      ring(q.x, q.y + 12, 17 * out(k), '#ffffff', 1 - k);
    },
    (q, k) => {
      lit(() => shaft(q.x, q.y + 12, 26, '#ffd860', swell(k, 0.1, 0.5)));
      for (let i = 0; i < 3; i++) {
        const p = clamp(k * 2 - i * 0.25);
        if (p > 0 && p < 1)
          for (let n = -9; n <= 9; n += 0.5)
            dot(q.x + n, q.y - 34 + out(p) * 36 + (4.5 - Math.abs(n) / 2), 0.5, 2, i % 2 ? '#ffffff' : '#ffe07a', swell(p, 0.15, 0.35));
      }
    },
  ],
  bind: [
    950,
    (q, k, now) => {
      const a = swell(k, 0.1, 0.35);
      lit(() => glow(q.x, q.y, q.r * 1.4, '#ffd860', a * 0.6, 0.5));
      sigil(q.x, q.y, q.r * (1.5 - 0.5 * out(clamp(k * 2))), '#ffdc78', a, turning(now) - k, 6, 2);
    },
    (q, k) => {
      const a = swell(k, 0.1, 0.35),
        up = out(clamp(k * 2.5));
      // Bars of light rise all round, and three rings close about them.
      for (let i = 0; i < 14; i++) {
        const w = (i / 14) * TAU,
          x = q.x + Math.cos(w) * q.r,
          y = q.y + Math.sin(w) * q.r * 0.5;
        for (let j = 0; j < 30 * up; j++)
          dot(x, y - j, 1, 1, j % 6 < 2 ? '#ffffff' : '#ffdc78', a * (1 - j / 34) * (Math.sin(w) < 0 ? 0.5 : 0.9));
      }
      for (let i = 0; i < 3; i++)
        ring(q.x, q.y - 7 - i * 8, q.r * (1.7 - 0.7 * out(clamp(k * 2.4 - i * 0.2))), i % 2 ? '#ffffff' : '#ffdc78', a * 0.8, 1.5);
    },
  ],
  drag: [
    1250,
    (q, k) => {
      // The face of a clock, whose hands come to a stop.
      const a = swell(k, 0.12, 0.35),
        at = (w, r) => [q.x + Math.cos(w) * r, q.y + Math.sin(w) * r * 0.5];
      lit(() => glow(q.x, q.y, q.r * 1.4, '#8a5ae0', a * 0.7, 0.5));
      ring(q.x, q.y, q.r, '#e0ccff', a, 1.5);
      ring(q.x, q.y, q.r * 0.88, '#b888ff', a * 0.8, 0.5);
      for (let i = 0; i < 12; i++)
        line(...at((i / 12) * TAU, q.r * (i % 3 ? 0.78 : 0.68)), ...at((i / 12) * TAU, q.r * 0.86), '#e0ccff', a, i % 3 ? 0.5 : 1.5);
      line(q.x, q.y, ...at(-1.57 + out(k) * 9, q.r * 0.66), '#ffffff', a, 1);
      line(q.x, q.y, ...at(-0.6 + out(k) * 2.4, q.r * 0.42), '#ffffff', a, 1.5);
    },
    (q, k) => {
      for (let i = 0; i < 3; i++) {
        const p = clamp(k * 1.5 - i * 0.22);
        if (p > 0 && p < 1) ring(q.x, q.y - 6, q.r * 1.3 * (1 - out(p) * 0.8), '#b888ff', swell(p, 0.2, 0.5) * 0.8, 1);
      }
      for (let i = 0; i < 26; i++) {
        const w = luck(q, i) * TAU,
          r = q.r * luck(q, i + 30);
        dot(
          q.x + Math.cos(w) * r,
          q.y + Math.sin(w) * r * 0.5 - 24 * luck(q, i + 60) * out(k),
          1,
          1.5,
          i % 2 ? '#e0ccff' : '#b888ff',
          swell(k, 0.15, 0.5),
        );
      }
    },
  ],
  slumber: [
    1500,
    (q, k) => lit(() => glow(q.x, q.y, q.r * 1.5, '#6a5ac8', swell(k, 0.15, 0.45) * 0.8, 0.5)),
    (q, k, now) => {
      const a = swell(k, 0.15, 0.5);
      // Mist rolls out over the floor, and dust sinks through it from a moon.
      for (let i = 0; i < 16; i++) {
        const w = luck(q, i) * TAU,
          r = q.r * (0.3 + 0.75 * luck(q, i + 20)) * out(clamp(k * 2));
        lit(() =>
          glow(
            q.x + Math.cos(w) * r,
            q.y + Math.sin(w) * r * 0.5 - 2,
            14 + 8 * luck(q, i + 40),
            i % 2 ? '#8878d0' : '#b8a8ff',
            a * 0.35,
            0.7,
          ),
        );
      }
      for (let i = 0; i < 34; i++) {
        const p = (luck(q, i + 60) + k * 0.9) % 1,
          X = q.x + (luck(q, i + 100) - 0.5) * q.r * 2 + Math.sin(p * 6 + i) * 3;
        if (i % 5) dot(X, q.y - 38 + p * 42, 1, 1, i % 2 ? '#ffffff' : '#c8b8ff', a * (1 - p * 0.6));
        else star(X, q.y - 38 + p * 42, 2, '#e8e0ff', a);
      }
      const y = q.y - 46 - 4 * out(k);
      lit(() => glow(q.x, y, 18, '#c8b8ff', a * 0.7));
      sign('moon', q.x, y + pulse(now / 400) * 0.5, '#e8e0ff', '#ffffff', a, 1.5);
    },
  ],
  /** Threads that shoot out from the middle, before the web lies there. */
  threads: [
    420,
    null,
    (q, k) => {
      const r = q.r * out(k);
      for (let i = 0; i < 16; i++) {
        const w = (i / 16) * TAU + luck(q, i) * 0.2,
          far = r * (0.75 + 0.35 * luck(q, i + 20));
        line(
          q.x,
          q.y - 3,
          q.x + Math.cos(w) * far,
          q.y + Math.sin(w) * far * 0.5 - Math.sin(k * 3.14) * 9,
          i % 2 ? '#ffffff' : '#b8c0d0',
          1 - k * 0.6,
        );
      }
      star(q.x, q.y - 3, 8 * (1 - k), '#ffffff', 1 - k);
    },
  ],
  slick: [
    620,
    (q, k) => puffFlat(q.x, q.y, q.r * out(clamp(k * 1.6)), '#3a3f22', (1 - k) * 0.7),
    (q, k) => {
      burst(q, k, ['#6f7a34', '#3a3f22', '#a8b04a', '#d8e070'], { n: 34, r: q.r * 1.2, y: -2, up: 14, fall: 34, s: 2 });
      ring(q.x, q.y, q.r * out(k), '#d8e070', (1 - k) * 0.8, 1.5);
    },
  ],
  /** A hammer that rings as it strikes. */
  clang: [
    480,
    null,
    (q, k) => {
      lit(() => glow(q.x, q.y, 18, '#b4d8ff', 1 - k));
      for (let i = 0; i < 3; i++) {
        const p = clamp(k * 1.5 - i * 0.2);
        if (p > 0 && p < 1) ring(q.x, q.y, 22 * out(p), i % 2 ? '#ffe9a0' : '#b4d8ff', 1 - p, 1, 1);
      }
      star(q.x, q.y, 8 * (1 - k), '#ffffff', 1 - k);
      burst(q, k, BITE.spirit, { n: 14, r: 24, y: 0, fall: 14 });
    },
  ],
  /** Something very heavy strikes the floor: a wave runs out from it, and cracks of light stay behind. */
  quake: [
    800,
    (q, k) => {
      const a = clamp((1 - k) * 1.8);
      lit(() => glow(q.x, q.y, q.r * 1.2, '#ffd860', a, 0.5));
      for (let i = 0; i < 2; i++) ring(q.x, q.y, q.r * out(clamp(k * 1.6 - i * 0.18)), i ? '#ffffff' : '#ffe070', (1 - k) * 0.9, 2);
      for (let i = 0; i < 7; i++) {
        let w = (i / 7) * TAU + luck(q, i),
          [x, y] = [q.x, q.y];
        for (let j = 0; j < 4; j++) {
          const n = (q.r / 6) * out(clamp(k * 6)),
            X = x + Math.cos(w) * n,
            Y = y + Math.sin(w) * n * 0.5;
          line(x, y, X, Y, j < 2 ? '#ffffff' : '#ffd860', a, j < 2 ? 1 : 0.5);
          [x, y] = [X, Y];
          w += (luck(q, i * 5 + j) - 0.5) * 1.6;
        }
      }
    },
  ],
  // ---- what is cast on oneself or on a friend ----
  shield: [900, (q, k) => lit(() => glow(q.x, q.y, 30, '#5a9aff', swell(k, 0.15, 0.5) * 0.8, 0.5)), (q, k) => panes(q, k, '#7ab8ff')],
  mirror: [
    800,
    (q, k) => ring(q.x, q.y, 20 * out(k), '#b8d0ff', 1 - k, 1.5),
    (q, k) => {
      // A pane of glass beside the caster breaks, and lets the images out.
      for (let i = 0; i < 22; i++) {
        const s = i % 2 ? 1 : -1,
          p = out(k),
          X = q.x + s * (4 + p * (8 + 20 * luck(q, i))),
          Y = q.y - 30 + luck(q, i + 30) * 30 + p * p * 8,
          h = 2 + 4 * luck(q, i + 60),
          turn = Math.abs(Math.cos(k * 8 + i));
        for (let j = 0; j < h; j += 0.5)
          dot(
            X - turn * (h - j) * 0.3,
            Y + j,
            Math.max(0.5, turn * (h - j) * 0.6),
            0.5,
            j < h / 2 ? '#ffffff' : '#9ab8f0',
            clamp((1 - k) * 1.6),
          );
      }
      for (const s of [-1, 1]) lit(() => glow(q.x + s * 12 * out(k), q.y - 14, 15, '#b8d0ff', (1 - k) * 0.7));
      const y = q.y - 34 + k * 40;
      if (k < 0.8) for (let i = -9; i <= 9; i += 0.5) dot(q.x + i, y - i * 0.5, 0.5, 2, '#ffffff', 0.7);
    },
  ],
  haste: [
    900,
    (q, k) => {
      // A whirl of three open streaks at the feet, and dust that is thrown out from under them. The after-images are in view.js.
      const a = swell(k, 0.08, 0.3);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 40; j++) {
          const w = k * 22 + (i / 3) * TAU - j * 0.04,
            r = 12 + i * 3.5 + j * 0.09,
            s = 2.5 * (1 - j / 40) + 0.5;
          dot(q.x + Math.cos(w) * r, q.y + Math.sin(w) * r * 0.45, s, s / 2 + 0.25, j < 9 ? '#ffffff' : j < 24 ? '#ffc040' : '#e07820', a);
        }
      for (let i = 0; i < 10; i++) {
        const p = clamp(k * 1.7 - luck(q, i) * 0.7),
          s = i % 2 ? 1 : -1;
        if (p > 0 && p < 1)
          puff(q.x + s * (10 + out(p) * 22), q.y + 3 - luck(q, i + 9) * 5 - p * 4, 3 * (1 - p) + 0.6, '#c8a888', (1 - p) * 0.7);
      }
    },
    (q, k) => {
      // The air streams past, against the way they look.
      const s = q.flip ? 1 : -1,
        a = swell(k, 0.08, 0.25);
      for (let i = 0; i < 13; i++) {
        const p = (k * 3.2 + luck(q, i)) % 1,
          n = 12 + 12 * luck(q, i + 20),
          x = q.x - s * 36 + s * p * 72,
          y = q.y - 33 + i * 2.6;
        for (let j = 0; j < n; j++) {
          const X = x - s * j,
            by = Math.abs(X - q.x);
          // None of it covers the face or the body.
          if (by > 8 && by < 38)
            dot(X, y, 1, j < n * 0.5 ? 1 : 0.5, j < n * 0.4 ? '#ffffff' : '#ffd070', a * (1 - j / n) * clamp((38 - by) / 8));
        }
      }
      const up = 0.55 + 0.45 * Math.sin(k * 26);
      for (const m of [-1, 1]) wing(q.x + m * 5, q.y - 4, m, up, clamp(k * 8) * clamp((1 - k) * 5));
    },
  ],
  unseen: [
    950,
    (q, k) => ring(q.x, q.y, 16 * (1 - out(k)) + 2, '#c8e8f0', 1 - k),
    (q, k) => {
      // A line of light climbs from the feet, and what it has passed is only air.
      const y = q.y + 3 - out(clamp(k * 1.25)) * 40;
      if (k < 0.8) {
        ring(q.x, y, 12, '#e8fcff', 1, 1, 0.35);
        lit(() => glow(q.x, y, 15, '#8ac8e0', 0.7, 0.5));
      }
      for (let i = 0; i < 34; i++) {
        const p = clamp(k * 1.5 - (i / 34) * 0.6);
        if (p > 0 && p < 1)
          dot(
            q.x + (luck(q, i) - 0.5) * 20 + Math.sin(p * 5 + i) * 3,
            q.y + 2 - (i / 34) * 36 - p * 12,
            1,
            1,
            i % 3 ? '#c8e8f0' : '#ffffff',
            1 - p,
          );
      }
    },
  ],
  stone: [
    900,
    (q, k) => puffFlat(q.x, q.y + 1, 20 * out(k), '#8a8078', (1 - k) * 0.5),
    (q, k) => {
      // Slabs fly in and close round the body from the feet up.
      for (let i = 0; i < 24; i++) {
        const p = clamp(k * 2.4 - (i / 24) * 0.9),
          w = i * 2.4,
          r = 9 + (1 - out(p)) * 26,
          a = p ? clamp((1 - k) * 3) : 0,
          X = q.x + Math.cos(w) * r,
          Y = q.y + 1 - (i / 24) * 32 + Math.sin(w) * r * 0.3,
          s = 3 + 2.5 * luck(q, i);
        dot(X - s / 2, Y - s / 2, s, s * 0.8, '#5c5650', a);
        dot(X - s / 2, Y - s / 2, s - 0.5, s * 0.8 - 0.5, i % 3 ? '#a09890' : '#b8b0a8', a);
        dot(X - s / 2, Y - s / 2, s - 0.5, 0.5, '#dcd6cc', a);
      }
      if (k > 0.55) burst(q, (k - 0.55) / 0.45, ['#b8b0a8', '#8a8078', '#dcd6cc'], { n: 16, r: 22, fall: 18 });
    },
  ],
  protect: [
    1100,
    (q, k, now) => {
      // The circle is drawn on the floor by a point of light.
      const p = clamp(k * 2),
        a = clamp((1 - k) * 2.5);
      lit(() => glow(q.x, q.y, 34, '#ffd860', swell(k, 0.3, 0.4) * 0.8, 0.5));
      ring(q.x, q.y, 18, '#ffffff', a, 1.5, 0.5, p, -1.57);
      ring(q.x, q.y, 15, '#ffdc78', a, 0.5, 0.5, p, 1.57);
      if (p >= 1) sigil(q.x, q.y, 24 * out((k - 0.5) * 2), '#ffdc78', a * 0.8, turning(now), 8, 3);
      else star(q.x + Math.cos(p * TAU - 1.57) * 18, q.y + Math.sin(p * TAU - 1.57) * 9, 5, '#ffffff');
    },
    (q, k) => {
      const a = clamp((k - 0.35) * 5) * clamp((1 - k) * 2.5);
      for (let i = 0; i < 40; i++) {
        const w = (i / 40) * TAU;
        lit(() => dot(q.x + Math.cos(w) * 18, q.y + Math.sin(w) * 9 - 26, 1, 26, '#ffd860', a * (Math.sin(w) > 0 ? 0.26 : 0.13)));
      }
    },
  ],
  aid: [
    900,
    (q, k) => {
      lit(() => glow(q.x, q.y, 28, '#ff8a60', swell(k, 0.12, 0.5) * 0.9, 0.5));
      ring(q.x, q.y, 18 * out(k), '#ffd0a0', 1 - k, 1.5);
    },
    (q, k, now) => {
      helix(q, k, now, { C: ['#ffffff', '#ffe0c0', '#ffb0a0', '#e06a50'], arms: 3, n: 10 });
      const s = 1 + 0.35 * Math.max(0, Math.sin(k * 12.5));
      lit(() => glow(q.x, q.y - 14, 13 * s, '#ff8a60', swell(k, 0.1, 0.4) * 0.8));
      sign('heart', q.x, q.y - 15, '#e04a48', '#ffd0c0', swell(k, 0.1, 0.35), s > 1.2 ? 1.5 : 1);
    },
  ],
  /** One green cross over the wound, which comes apart into small ones. */
  cure: [
    850,
    (q, k) => {
      lit(() => glow(q.x, q.y, 22, '#5ad06a', swell(k, 0.12, 0.5) * 0.7, 0.5));
      ring(q.x, q.y, 14 * out(k), '#b8ffb0', 1 - k, 1.5);
    },
    (q, k) => {
      const up = out(clamp(k * 3)),
        y = q.y - 6 - up * 9,
        a = clamp((0.72 - k) * 6);
      lit(() => glow(q.x, y, 15, '#5ad06a', swell(k, 0.15, 0.4) * 0.7));
      if (a) {
        // Its arms grow out of the middle.
        const r = 1.5 + 4.5 * up;
        for (const [o, c] of [
          [1, '#1c6a38'],
          [0, '#7af08a'],
          [-1, '#f0ffe8'],
        ]) {
          dot(q.x - r - o, y - 1.5 - o, (r + o) * 2, 3 + o * 2, c, a);
          dot(q.x - 1.5 - o, y - r - o, 3 + o * 2, (r + o) * 2, c, a);
        }
      }
      for (let i = 0; i < 7; i++) {
        const p = clamp((k - 0.4) * 1.9 - i * 0.05),
          w = (i / 7) * TAU + 0.4;
        if (p > 0 && p < 1)
          sign('plus', q.x + Math.cos(w) * 13 * out(p), y + Math.sin(w) * 8 * out(p) - p * 12, '#5ad06a', '#ffffff', clamp((1 - p) * 2));
      }
    },
  ],
  /** Green shoots spring up all round, climb as high as the wounded, and open into white flowers. */
  serious: [
    1200,
    (q, k) => {
      const a = clamp((1 - k) * 3.5);
      lit(() => glow(q.x, q.y, 38, '#6ad060', swell(k, 0.12, 0.4) * 0.8, 0.5));
      // A wreath lies on the floor.
      for (let i = 0; i < 18; i++) {
        const p = out(clamp(k * 5 - (i / 18) * 1.2)),
          w = (i / 18) * TAU - 1.57;
        if (p > 0)
          leaf(
            q.x + Math.cos(w) * 23,
            q.y + Math.sin(w) * 11.5,
            w + (i % 2 ? 0.5 : 1.5),
            7 * p,
            2.5 * p,
            i % 2 ? '#8af08a' : '#4ac060',
            '#1c5a34',
            a,
          );
      }
    },
    (q, k) => {
      const a = clamp((1 - k) * 3.5),
        grown = out(clamp(k * 1.9)) * 1.02,
        n = 60,
        blossoms = [];
      for (let m = 0; m < 2; m++) {
        const at = p => {
          const w = m * Math.PI + p * 6.6 + 0.5;
          return [q.x + Math.cos(w) * (16 - p * 3), q.y + 2 - p * 34 + Math.sin(w) * 5, Math.sin(w)];
        };
        for (let i = 0; i < n && i / n < grown; i++) {
          const [x, y, near] = at(i / n),
            b = near < -0.25 ? 0.3 : 1;
          dot(x - 1, y - 0.5, 2, 2, '#1c5a34', a * b);
          dot(x - 0.5, y - 0.5, 1, 1, i / n > grown - 0.08 ? '#ffffff' : '#a8f890', a * b);
        }
        for (let i = 1; i < 7; i++) {
          const p = i / 7,
            t = clamp((grown - p) * 5),
            [x, y, near] = at(p);
          if (!t || near < -0.25) continue;
          leaf(x, y, x > q.x ? -0.6 : -2.5, 7 * t, 3 * t, '#7ae878', '#1c5a34', a);
          const f = out(clamp((grown - p) * 4 - 0.8));
          if (i % 2 || !f) continue;
          blossoms.push([x, y, f]);
        }
      }
      for (const [x, y, f] of blossoms) {
        for (let j = 0; j < 5; j++) {
          const w = (j / 5) * TAU - 1.57;
          puff(x + Math.cos(w) * 2.5 * f, y + Math.sin(w) * 2.5 * f, 2, '#ffffff', a);
        }
        dot(x - 1, y - 1, 2, 2, '#ffd040', a);
      }
      for (let i = 0; i < 12; i++) {
        const p = clamp((k - 0.3) * 1.6 - luck(q, i) * 0.3);
        if (p > 0 && p < 1)
          dot(
            q.x + (luck(q, i + 20) - 0.5) * 34 + Math.sin(p * 6 + i) * 3,
            q.y - 6 - luck(q, i + 40) * 14 - p * 24,
            1.5,
            1,
            i % 3 ? '#c8ffb0' : '#ffffff',
            swell(p, 0.2, 0.4),
          );
      }
    },
  ],
  /** Two golden hands are laid on somebody. `from` is the place of whoever they belong to, if that is somebody else. */
  lay: [
    1050,
    (q, k) => {
      lit(() => glow(q.x, q.y, 26, '#ffa840', swell(k, 0.3, 0.4) * 0.8, 0.5));
      if (k > 0.38) ring(q.x, q.y, 20 * out((k - 0.38) / 0.62), '#ffdc90', (1 - k) * 1.5, 1.5);
    },
    (q, k) => {
      const come = out(clamp(k * 2.6)),
        a = clamp(k * 10) * clamp((1 - k) * 3.5),
        [X, Y] = q.from || [q.x, q.y + 6];
      for (const m of [-1, 1]) {
        const x = X + m * 9 + (q.x + m * 13 - X - m * 9) * come + (1 - come) * m * 8,
          y = Y - 14 + (q.y - Y) * come - Math.sin(come * Math.PI) * 8;
        if (come < 1)
          for (let i = 1; i < 9; i++) {
            const c = clamp(come - i * 0.05);
            dot(
              X + m * 9 + (q.x + m * 13 - X - m * 9) * c + (1 - c) * m * 8 + (luck(q, i) - 0.5) * 5,
              Y - 14 + (q.y - Y) * c - Math.sin(c * Math.PI) * 8 + (luck(q, i + 9) - 0.5) * 5,
              1.5,
              1.5,
              i % 2 ? '#ffd070' : '#ffffff',
              a * (1 - i / 9),
            );
          }
        lit(() => glow(x, y + 1, 15, '#ff8a20', a * 0.45));
        palm(x, y, m, a);
      }
      // What they give sinks in, and rises again as sparks.
      if (k > 0.38) {
        const p = (k - 0.38) / 0.62;
        lit(() => glow(q.x, q.y - 14, 16, '#ffc050', swell(p, 0.2, 0.6) * 0.8));
        for (let i = 0; i < 12; i++) {
          const t = clamp(p * 1.5 - luck(q, i + 30) * 0.5);
          if (t > 0 && t < 1) dot(q.x + (luck(q, i + 50) - 0.5) * 18, q.y - 8 - t * 28, 1, 2, i % 2 ? '#ffe9a0' : '#ffb040', 1 - t);
        }
      }
    },
  ],
  /** A potion, or a wound that closes by itself. */
  soothe: [
    650,
    null,
    (q, k) => {
      for (let i = 0; i < 9; i++) {
        const p = clamp(k * 1.5 - i * 0.05);
        if (p > 0 && p < 1)
          ring(q.x + (luck(q, i) - 0.5) * 18, q.y - p * 28, 1 + luck(q, i + 9) * 1.5, i % 2 ? '#8af08a' : '#ffffff', 1 - p, 0.5, 1);
      }
      lit(() => glow(q.x, q.y - 12, 14, '#5ad06a', swell(k, 0.2, 0.6) * 0.6));
    },
  ],
  /** Light from above on one of those who are blessed. */
  grace: [
    1500,
    (q, k) => lit(() => glow(q.x, q.y, 24, q.c || '#ffd860', swell(k, 0.2, 0.4) * 0.8, 0.5)),
    (q, k) => {
      const a = swell(k, 0.2, 0.4);
      lit(() => shaft(q.x, q.y + 3, 26, q.c || '#ffd860', a * 0.55));
      for (let i = 0; i < 12; i++) {
        const p = (luck(q, i) + k) % 1,
          X = q.x + (luck(q, i + 20) - 0.5) * 22 + Math.sin(p * 7 + i) * 2;
        if (i % 4) dot(X, q.y - 52 + p * 54, 1, 1, i % 2 ? '#ffffff' : '#ffe9a0', a);
        else star(X, q.y - 52 + p * 54, 2, '#ffe9a0', a);
      }
      const y = q.y - (q.tall || 34) + 2;
      ring(q.x, y, 7, '#fff4c0', a, 1.5, 0.4);
    },
  ],
  /** The wave that goes out from whoever blesses all. */
  hallow: [
    1200,
    (q, k) => {
      const a = swell(k, 0.1, 0.5);
      lit(() => glow(q.x, q.y, q.r, '#ffc850', a * 0.55, 0.5));
      for (let i = 0; i < 3; i++) {
        const p = clamp(k * 1.4 - i * 0.14);
        if (p > 0 && p < 1) ring(q.x, q.y, q.r * out(p), i % 2 ? '#ffffff' : '#ffe9a0', (1 - p) * 0.9, 1.5);
      }
    },
  ],
  /** An enemy that a Prayer weakens: a shadow closes round it, and signs sink to the floor. */
  falter: [
    1100,
    (q, k) => {
      const a = swell(k, 0.2, 0.4);
      puffFlat(q.x, q.y, 18, '#1a1230', a * 0.55);
      ring(q.x, q.y, 26 - 14 * out(k), '#8a6ac8', a, 1.5);
    },
    (q, k) => {
      const h = (q.tall || 34) + 4;
      for (let i = 0; i < 2; i++) {
        const p = clamp(k * 1.5 - i * 0.25);
        if (p > 0 && p < 1) sign('down', q.x, q.y - h * (1 - p * p), '#6a4aa8', '#d8c8ff', swell(p, 0.2, 0.3), 1.5);
      }
    },
  ],
  /** A window of coloured glass, whose light falls on the floor under all who pray. `r` is how far it reaches. */
  rose: [
    1500,
    (q, k) => {
      const a = clamp((1 - k) * 3),
        r = q.r || 60;
      lit(() => glow(q.x, q.y, r * 1.25, '#ffb860', swell(k, 0.25, 0.35) * 0.5, 0.5));
      // It opens from the middle outwards.
      for (let i = 0; i < 3; i++) {
        const p = clamp(k * 9 - i * 0.7);
        if (!p) continue;
        g.globalAlpha = p * a;
        g.drawImage(glass(r, i), Math.round((q.x - r) * 2) / 2, Math.round((q.y - r / 2) * 2) / 2);
        g.globalAlpha = 1;
      }
    },
    (q, k, now) => {
      const a = clamp((1 - k) * 3),
        r = q.r || 60;
      for (let i = 0; i < 12; i++) {
        const p = clamp(k * 8 - 1.2 - (i / 12) * 0.8);
        if (p) candle(q.x + Math.cos((i / 12) * TAU) * r * 0.93, q.y + Math.sin((i / 12) * TAU) * r * 0.465, now + i * 70, p, a);
      }
      for (let i = 0; i < 40; i++) {
        const p = clamp(k * 1.7 - 0.2 - luck(q, i) * 0.7),
          w = luck(q, i + 40) * TAU,
          d = Math.sqrt(luck(q, i + 80)) * r * 0.85;
        if (p > 0 && p < 1)
          dot(
            q.x + Math.cos(w) * d,
            q.y + Math.sin(w) * d * 0.5 - p * 26,
            1,
            1.5,
            ['#ffe9a0', '#ff9a8a', '#a8c8ff'][i % 3],
            swell(p, 0.2, 0.5),
          );
      }
    },
  ],
  /** Great wings of light open behind whoever has asked for a miracle. They are behind everybody, so that nobody is hidden by them. */
  wings: [
    1550,
    (q, k) => {
      const open = out(clamp(k * 2.6)),
        a = clamp(k * 9) * clamp((1 - k) * 3.2),
        X = q.x,
        Y = q.y - 20;
      lit(() => {
        glow(q.x, q.y, 110, '#ffd890', swell(k, 0.2, 0.4) * 0.5, 0.5);
        glow(X, Y - 6, 56, '#ffe9b0', a * 0.5);
      });
      for (const m of [-1, 1])
        // Long feathers lie behind the short ones. The first of each row is the lowest.
        for (const [n, long, from, to, c, edge] of [
          [10, 62, 0.55, -0.95, '#f0c468', '#a8681c'],
          [8, 44, 0.45, -1.0, '#ffdf94', '#c08430'],
          [6, 25, 0.3, -1.1, '#fff2c8', '#d8a048'],
        ])
          for (let i = 0; i < n; i++) {
            const f = i / (n - 1),
              w = -1.45 + (from + (to - from) * f + 1.45) * open,
              len = long * (0.5 + 0.5 * Math.sin(0.5 + f * 1.5)) * (0.35 + 0.65 * open),
              // The feathers sit along the arm of the wing.
              x = X + m * (4 + f * 16 * open),
              y = Y + 4 - f * 15 * open;
            feather(x, y, Math.cos(w) * m, Math.sin(w), len, long > 50 ? 5 : 4.5, c, edge, a);
          }
    },
    (q, k) => {
      const a = clamp(k * 6 - 0.8) * clamp((1 - k) * 3.2),
        y = q.y - (q.tall || 34) - 9;
      ring(q.x, y, 9, '#c8862c', a, 2.5, 0.4);
      ring(q.x, y, 9, '#fffbe0', a, 1.5, 0.4);
    },
  ],
  /** A feather out of those wings sinks onto somebody and heals. */
  plume: [
    1100,
    (q, k) => {
      const p = clamp((k - 0.4) / 0.6);
      if (!p) return;
      lit(() => glow(q.x, q.y, 24, '#ffe0a0', swell(p, 0.2, 0.6) * 0.8, 0.5));
      ring(q.x, q.y, 17 * out(p), '#ffffff', 1 - p, 1.5);
    },
    (q, k) => {
      const p = clamp(k / 0.5),
        sway = Math.sin(p * 8),
        a = clamp(k * 8) * clamp((0.62 - k) * 8);
      if (a) feather(q.x + sway * 6 - 6, q.y - 52 + p * 36 + sway, 0.92, 0.35 + sway * 0.3, 13, 4, '#ffffff', '#c8862c', a);
      if (k > 0.45) burst(q, (k - 0.45) / 0.55, ['#ffffff', '#fff0c0', '#ffd870'], { n: 16, r: 20, up: 12, y: -13, s: 1 });
    },
  ],
  /** The holy sign is held up, and its light drives the dead away. */
  banish: [
    1150,
    (q, k) => {
      dusk(k, 0.4);
      lit(() => glow(q.x, q.y, 108, '#ffd860', swell(k, 0.15, 0.5) * 0.8, 0.5));
      for (let i = 0; i < 4; i++) {
        const p = clamp(k * 1.5 - i * 0.13);
        if (p > 0 && p < 1) ring(q.x, q.y, 100 * out(p), i % 2 ? '#ffffff' : '#ffe070', 1 - p, 2);
      }
    },
    (q, k, now) => {
      const a = swell(k, 0.12, 0.45),
        y = q.y - 42;
      lit(() => {
        glow(q.x, y, 30, '#ffe070', a);
        for (let i = 0; i < 16; i++) {
          const w = (i / 16) * TAU + turning(now) * 0.35,
            r = (i % 2 ? 62 : 40) * out(clamp(k * 2));
          line(
            q.x + Math.cos(w) * 9,
            y + Math.sin(w) * 9,
            q.x + Math.cos(w) * r,
            y + Math.sin(w) * r,
            '#ffd860',
            a * 0.26,
            i % 2 ? 1.5 : 2.5,
          );
        }
      });
      puff(q.x, y, 6, '#fff4c0', a);
      ring(q.x, y, 8, '#ffffff', a, 1.5, 1);
      for (let i = 0; i < 8; i++) {
        const w = (i / 8) * TAU;
        line(q.x + Math.cos(w) * 9, y + Math.sin(w) * 9, q.x + Math.cos(w) * 12, y + Math.sin(w) * 12, '#ffe070', a, 1.5);
      }
    },
  ],
  /** The hammer comes out of the air. */
  forge: [
    900,
    (q, k) => ring(q.x, q.y, 20 * out(k), '#b4d8ff', 1 - k, 1.5),
    (q, k) => {
      const x = q.x + 14,
        y = q.y - 26,
        a = swell(k, 0.25, 0.25);
      lit(() => glow(x, y, 22 * out(clamp(k * 2)), '#8ac0ff', a));
      for (let i = 0; i < 18; i++) {
        const p = clamp(k * 2.4 - luck(q, i) * 0.7),
          w = luck(q, i + 20) * TAU;
        if (p > 0 && p < 1) dot(x + Math.cos(w) * 24 * (1 - p), y + Math.sin(w) * 24 * (1 - p), 1, 1, i % 2 ? '#ffffff' : '#b4d8ff', p);
      }
      g.globalAlpha = a;
      icon('spirit', x - 7, y - 7);
      g.globalAlpha = 1;
      if (k > 0.35) for (let i = 0; i < 2; i++) ring(x, y, (10 + i * 7) * out((k - 0.35) / 0.65), '#ffe9a0', (1 - k) * 1.2, 1, 1);
    },
  ],
  /** Somebody steps out of one place and into another. */
  blink: [
    520,
    (q, k) => ring(q.x, q.y, 18 * (1 - k), '#c8a0ff', 1, 1.5),
    (q, k) => {
      lit(() => glow(q.x, q.y - 14, 22 * (1 - k), '#a060f0', 1 - k));
      for (let i = 0; i < 22; i++) {
        const w = luck(q, i) * TAU + k * 5,
          r = 22 * (1 - k) * (0.4 + luck(q, i + 30));
        dot(q.x + Math.cos(w) * r, q.y - 14 + Math.sin(w) * r, 1, 1.5, i % 3 ? '#c8a0ff' : '#ffffff', 1 - k * 0.5);
      }
    },
  ],
};
function puffFlat(x, y, r, c, a) {
  if (r < 1 || a <= 0) return;
  g.globalAlpha = clamp(a);
  g.drawImage(disc(Math.max(4, Math.ceil(r / 4) * 4), c), x - r, y - r / 2, r * 2, r);
  g.globalAlpha = 1;
}
export const EFFECTS = Object.keys(KINDS);
/** What is prayed for all at once: what is seen at whoever does it, at each of their own side, and at each enemy that it weakens. */
export const FOR_ALL = {
  bless: { from: 'hallow', on: 'grace' },
  prayer: { from: 'rose', foes: 'falter' },
  miracle: { from: 'wings' },
};
/** Fires, ice and the light of the dead for a blast. */
export const BLASTS = { fire: HOT, cold: GRAVE, holy: HOLY };

let L = [],
  count = 0;
export const clear = () => {
  L = [];
};
/** Begins one of the effects above at a place, `o.late` milliseconds from now. */
export function spell(k, x, y, now, o = {}) {
  L.push({ ...o, k, x, y, t: now + (o.late || 0), ms: o.ms || KINDS[k][0], seed: (count = (count + 1) % 997) });
}
/** Paints what lies on the floor, before the figures, or else what is in front of them. */
export function drawSpells(now, floor) {
  for (const q of L) {
    const k = (now - q.t) / q.ms;
    if (k >= 0 && k < 1) KINDS[q.k][floor ? 1 : 2]?.(q, k, now);
  }
  if (!floor) L = L.filter(q => now - q.t < q.ms);
}

// ---------- what flies
/** The tail of something in flight, from the places where it was a moment ago. */
function tail(s, now, ms, f) {
  (s.was ||= []).push({ x: s.x, y: s.y, t: now });
  s.was = s.was.filter(p => now - p.t < ms);
  for (let i = 1; i < s.was.length; i++) {
    const p = s.was[i - 1],
      n = s.was[i],
      m = Math.max(1, Math.ceil(Math.hypot(n.x - p.x, n.y - p.y) / 1.5));
    for (let j = 0; j < m; j++) {
      const t = p.t + ((n.t - p.t) * j) / m;
      f(p.x + ((n.x - p.x) * j) / m, p.y + ((n.y - p.y) * j) / m, 1 - (now - t) / ms, i * 7 + j);
    }
  }
}
const FLY = {
  missile: (s, now) => {
    tail(s, now, 150, (x, y, k) => {
      dot(x - k * 1.75, y - k * 1.75, k * 3.5, k * 3.5, '#5a7ae8', k * 0.6);
      dot(x - 0.5, y - 0.5, 1, 1, '#dce8ff', k);
    });
    lit(() => glow(s.x, s.y, 16, '#8fb4ff', 1));
    for (let i = 0; i < 7; i += 0.5) {
      const w = i < 2 ? i / 2 : (7 - i) / 5;
      dot(s.x - Math.cos(s.a || 0) * i - w, s.y - Math.sin(s.a || 0) * i - w, 0.5 + w * 2, 0.5 + w * 2, i < 3 ? '#ffffff' : '#a8c4ff');
    }
  },
  spark: (s, now) => {
    lightning(s, now, s.from[0], s.from[1], s.x, s.y, { w: 1, wild: 6, forks: 3 });
    lit(() => {
      glow(s.x, s.y, 14, '#8adcff', 1);
      glow(...s.from, 10, '#8adcff', 0.7);
    });
  },
  frost: (s, now) => {
    tail(s, now, 210, (x, y, k, i) => {
      dot(x + Math.sin(i * 2.3) * 4 * (1 - k), y + Math.cos(i * 1.7) * 4 * (1 - k), k > 0.6 ? 1.5 : 1, 1, ICE[i % 3], k);
    });
    lit(() => glow(s.x, s.y, 13, '#6ab8f0', 0.9));
    // A long crystal, light above and dark below.
    const a = s.a || 0;
    for (let i = -6; i <= 6; i += 0.5) {
      const w = (i > 0 ? (6 - i) / 6 : (6 + i) / 6) * 2.5;
      for (let j = -w; j <= w; j += 0.5)
        dot(
          s.x + Math.cos(a) * i - Math.sin(a) * j,
          s.y + Math.sin(a) * i + Math.cos(a) * j,
          0.5,
          0.5,
          j < -w / 3 ? '#ffffff' : j < w / 3 ? '#b8ecff' : '#4a94d8',
        );
    }
  },
  dazzle: (s, now) => {
    // Each ball weaves on a course of its own, and draws a line in its colour behind it.
    const at = (i, t) => [Math.cos(t / 75 + i * 1.257) * 8, Math.sin(t / (55 + i * 6) + i * 2.4) * 9];
    tail(s, now, 150, (x, y, k) =>
      BALLS.forEach((C, i) => {
        const [X, Y] = at(i, now - (1 - k) * 150);
        dot(x + X - k, y + Y - k, k * 2, k * 2, C[k > 0.5 ? 1 : 0], clamp(k * 1.5));
      }),
    );
    BALLS.forEach((C, i) => {
      const [X, Y] = at(i, now);
      ball(s.x + X, s.y + Y, C);
    });
  },
  orb: (s, now) => {
    const r = 5 + 3 * clamp(Math.hypot(s.x - s.from[0], s.y - s.from[1]) / 40);
    tail(s, now, 170, (x, y, k) => puff(x, y, r * k * 0.85, k > 0.6 ? '#ffe27a' : '#e89a2c', k * 0.5));
    lit(() => glow(s.x, s.y, 22, '#ffd860', 0.8));
    pearl(s.x, s.y, r, tick(now) / 130);
  },
  acid: (s, now) => {
    tail(s, now, 260, (x, y, k, i) => {
      if (i % 3 === 0) dot(x + Math.sin(i) * 1.5, y + (1 - k) * (1 - k) * 16, 1, 1.5, i % 2 ? '#c8f060' : '#88cc34', k);
      dot(x - 0.5, y - 0.5, 1, 1, '#88cc34', k * 0.6);
    });
    lit(() => glow(s.x, s.y, 11, '#88cc34', 0.9));
    const a = s.a || 0;
    for (let i = 0; i < 11; i += 0.5) {
      const w = i < 4 ? i * 0.55 : 0.75;
      for (let j = -w; j <= w; j += 0.5)
        dot(
          s.x - Math.cos(a) * i - Math.sin(a) * j,
          s.y - Math.sin(a) * i + Math.cos(a) * j,
          0.5,
          0.5,
          i < 2 ? '#ffffff' : j < 0 ? '#e8ff9a' : '#88cc34',
        );
    }
  },
  charm: (s, now) => {
    tail(s, now, 260, (x, y, k, i) => {
      dot(x, y + Math.sin(i * 0.5) * 3, 1, 1, i % 2 ? '#ff80b8' : '#ffd0e8', k);
      if (i % 9 === 0) sign('heart', x, y - (1 - k) * 8, '#ff80b8', '#ffd0e8', k);
    });
    lit(() => glow(s.x, s.y, 14, '#ff80b8', 0.9));
    sign('heart', s.x, s.y, '#c83a80', '#ffb0d4', 1, pulse(now / 60) > 0 ? 1.5 : 1);
  },
  dust: (s, now) => {
    tail(s, now, 320, (x, y, k, i) => {
      dot(x + Math.sin(i * 1.9) * 5 * (1.2 - k), y + (1 - k) * 9, 1, 1, i % 3 ? '#c8b8ff' : '#ffffff', k);
      if (i % 11 === 0) star(x, y + (1 - k) * 6, 2, '#e8e0ff', k);
    });
    lit(() => glow(s.x, s.y, 15, '#8878d0', 1));
    sign('moon', s.x, s.y, '#e8e0ff', '#ffffff');
  },
  slow: (s, now) => {
    lit(() => glow(s.x, s.y, 16, '#8a5ae0', 1));
    puff(s.x, s.y, 5, '#5a34a0');
    puff(s.x, s.y, 4, '#8a5ae0');
    ring(s.x, s.y, 5, '#e0ccff', 1, 1, 1);
    line(s.x, s.y, s.x + Math.cos(now / 60) * 4, s.y + Math.sin(now / 60) * 4, '#ffffff');
    line(s.x, s.y, s.x + Math.cos(now / 240) * 2.5, s.y + Math.sin(now / 240) * 2.5, '#ffffff');
    tail(s, now, 240, (x, y, k, i) => dot(x + Math.sin(i) * 3, y + Math.cos(i * 1.4) * 3, 1, 1, i % 2 ? '#e0ccff' : '#b888ff', k));
  },
  /** A word is no ball: only waves of sound are seen, which grow as they go. */
  command: (s, now) => {
    const a = s.a || 0,
      d = Math.hypot(s.x - s.from[0], s.y - s.from[1]);
    for (let n = 0; n < 4; n++) {
      const r = d - n * 8;
      if (r < 6) continue;
      for (let i = -0.42; i <= 0.42; i += 0.7 / r)
        dot(
          s.from[0] + Math.cos(a + i) * r,
          s.from[1] + Math.sin(a + i) * r,
          1.5,
          1.5,
          n % 2 ? '#ffffff' : '#ffe07a',
          (1 - n / 4) * (1 - Math.abs(i) * 1.4),
        );
    }
    void now;
  },
  hold: (s, now) => {
    lit(() => glow(s.x, s.y, 15, '#ffd860', 0.9));
    for (let i = 0; i < 3; i++) {
      const w = now / 130 + i * 1.05;
      ring(s.x, s.y, 6, i % 2 ? '#ffffff' : '#ffdc78', 1, 1, Math.max(0.12, Math.abs(Math.cos(w))));
    }
    tail(s, now, 200, (x, y, k, i) => dot(x + Math.sin(i) * 3, y + Math.cos(i) * 3, 1, 1, i % 2 ? '#ffdc78' : '#ffffff', k));
  },
  web: (s, now) => {
    tail(s, now, 220, (x, y, k, i) => {
      dot(x, y, 0.5, 0.5, '#ffffff', k);
      dot(x + Math.sin(i * 0.7) * 4 * (1 - k), y + Math.cos(i * 0.9) * 3, 0.5, 0.5, '#dfe4ee', k * 0.8);
    });
    puff(s.x, s.y, 4, '#b8c0d0');
    puff(s.x - 0.5, s.y - 0.5, 3, '#eef2f8');
    for (let i = 0; i < 5; i++) {
      const w = now / 90 + i * 1.26;
      line(s.x, s.y, s.x + Math.cos(w) * 7, s.y + Math.sin(w) * 7, '#dfe4ee', 0.9);
    }
  },
  grease: (s, now) => {
    tail(s, now, 200, (x, y, k, i) => dot(x + Math.sin(i) * 2, y + (1 - k) * 8, 1.5, 1.5, i % 2 ? '#6f7a34' : '#3a3f22', k));
    const w = 0.7 * pulse(now / 50);
    puff(s.x, s.y, 5 + w, '#2a2e18');
    puff(s.x - 0.5, s.y - 0.5, 4 - w, '#6f7a34');
    puff(s.x - 1.5, s.y - 1.5, 1, '#e8f090');
  },
  spirit: (s, now) => {
    tail(s, now, 160, (x, y, k) => dot(x - k * 3, y - k * 3, k * 6, k * 6, '#8ac0ff', k * 0.22));
    lit(() => glow(s.x, s.y, 17, '#8ac0ff', 1));
    g.save();
    g.translate(s.x, s.y);
    g.rotate(now / 55);
    icon('spirit', -7, -7);
    g.restore();
  },
  ember: (s, now) => comet(s, now, 3.5),
  /** A bottle that turns over in the air, with its wick alight. */
  flask: (s, now) => {
    comet(s, now, 2.5);
    g.save();
    g.translate(s.x, s.y);
    g.rotate(now / 70);
    icon('flameoil', -8, -8);
    g.restore();
  },
  fireball: (s, now) => comet(s, now, 7),
};
/** A ball of fire with a tail of flames that turn to smoke. */
function comet(s, now, r) {
  tail(s, now, r * 34, (x, y, k, i) => {
    const o = (1 - k) * r;
    if (i % 2 === 0)
      puff(
        x + Math.sin(i * 2.1) * o * 0.7,
        y - (1 - k) * 5 + Math.cos(i * 1.3) * o * 0.6,
        r * (0.25 + 0.65 * k),
        k > 0.75 ? HOT[1] : k > 0.5 ? HOT[2] : k > 0.25 ? HOT[3] : HOT[4],
        k * 0.9,
      );
  });
  lit(() => glow(s.x, s.y, r * 4, '#ff8a28', 1));
  const f = Math.floor(tick(now) / 40);
  [HOT[3], HOT[2], HOT[1], HOT[0]].forEach((c, i) =>
    puff(s.x + Math.cos(s.a || 0) * i * 0.4 + ((f + i) % 2) * 0.5, s.y + Math.sin(s.a || 0) * i * 0.4, r * (1 - i * 0.24), c),
  );
}
export const FLIES = Object.keys(FLY);
/** Paints something in flight as { kind, x, y, a, from }, and says whether it is a spell at all. */
export function drawFlying(s, now) {
  if (!FLY[s.kind]) return false;
  s.seed ??= count = (count + 1) % 997;
  FLY[s.kind](s, now);
  return true;
}

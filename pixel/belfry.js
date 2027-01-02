// The picture of the title: the great bell on its beam, and Vessen at night behind it, as in the 3D version. A click on the bell pulls the rope, which rings it.
import { g, W, H, fine, rect, button, ui } from './draw.js';
import { SFX } from './sound.js';
import { motion } from './motion.js';
import { afar } from './abbey.js';
import { ABBEY, FOOT, HOUSES, MOON, SEAS, STARS, glow, hillAt } from './vista.js';

/** From the pull at the rope to the stroke of the clapper, in milliseconds. */
export const PULL = 170;
/** When a ring has died away, and the rope is as it was. */
const RINGS = 9000;
let rung = null,
  /** Whether the stroke of this ring has been heard yet. */
  tolled = false;

/** A 4 by 4 pattern that mixes two colours, as pictures with few colours do it. From 0 to 1. */
const GRID = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16),
  grain = (x, y) => GRID[(y & 3) * 4 + (x & 3)],
  /** The colour of the ramp for a brightness from 0 to 1. */
  tone = (L, v, x, y) => L[Math.max(0, Math.min(L.length - 1, Math.floor(v * (L.length - 1) + grain(x, y))))];
const BRONZE = ['#1a0c12', '#3a1a18', '#5e2c1a', '#8a4420', '#b8642a', '#e08c38', '#ffbc58', '#ffe9a8'],
  COLD = ['#4a4a86', '#8a92d8'],
  OAK = ['#1e1212', '#3a2218', '#573420', '#75492a', '#8f5e36'],
  IRON = ['#16141c', '#2c2a36', '#4a4856', '#706e7e', '#a09eae'],
  INK = '#08060c';

// ---------- the bell, measured from its axle, with y downwards
const AXLE = [398, 42],
  CROWN = 25,
  SIZE = 64,
  LIP = CROWN + 1.45 * SIZE,
  /** How far the mouth is open to somebody who looks up at it. */
  OPEN = 8;
/** The outline: [height above the mouth, radius], both in radii of the mouth. */
const SIDE = [
  [0, 1],
  [0.06, 1],
  [0.16, 0.9],
  [0.27, 0.815],
  [0.4, 0.745],
  [0.6, 0.675],
  [0.8, 0.625],
  [1, 0.59],
  [1.15, 0.55],
  [1.26, 0.49],
  [1.35, 0.41],
  [1.42, 0.29],
  [1.45, 0.12],
];
export function radius(y) {
  const h = (LIP - y) / SIZE;
  if (h < 0 || h > 1.45) return 0;
  const i = Math.max(
      1,
      SIDE.findIndex(q => q[0] >= h),
    ),
    [a, r] = SIDE[i - 1],
    [b, s] = SIDE[i];
  return (r + ((s - r) * (h - a)) / (b - a)) * SIZE;
}
/** Raised bands round the bell, by their height above the mouth. */
const BANDS = [0.12, 0.24, 1.04, 1.1];
/** The number of the bell, cast into its side: IX. */
const carved = (x, y) => {
  if (y < -11 || y > 11) return false;
  if (Math.abs(y) > 9) return (x > -14 && x < -6) || (x > -4 && x < 4) || (x > 7 && x < 15);
  return Math.abs(x + 10) < 1.6 || Math.abs(x - 5.5 - y * 0.62) < 1.6 || Math.abs(x - 5.5 + y * 0.62) < 1.6;
};
/** The ball of the clapper: its height, its radius, and how strongly it lags behind the bell. */
const BALL = [LIP - 2, 6.5, 40],
  /** Where the ball meets the rim, from the middle of the mouth. */
  RIM = 46,
  /** How far the ball is from the middle of the mouth. It hangs down straighter than the bell, which swings round it. */
  lag = a => Math.sin(a) * BALL[2];
/** How far the rope has pulled the clapper aside, `s` milliseconds after the pull began: over to the left rim, and then to and fro until it hangs still. */
export const thrown = s =>
  s <= 0 ? 0 : s < PULL ? -RIM * (s / PULL) ** 2 : -RIM * Math.cos((s - PULL) / 120) * Math.exp((PULL - s) / 600);
/** The place of the ball in the mouth, for a bell that leans by `a`. It never leaves the rim. */
export const ballAt = (a, s) => Math.max(-RIM, Math.min(RIM, lag(a) + thrown(s)));
/** The colour at one place of everything that swings, or nothing. `X` and `Y` are the dots of the screen, for the pattern, and `ball` is the place of the clapper in the mouth. */
export function bellAt(x, y, X, Y, ball = 0) {
  const ax = Math.abs(x);
  // The headstock, held together by two iron bands.
  if (y >= -14 && y < 11 && ax < (y < -9 ? 17 : 26)) {
    const w = y < -9 ? 17 : 26;
    if (ax > w - 1 || y < -13 || y >= 10 || (y < -8 && ax > 16)) return INK;
    if (ax > 18 && ax < 23) return tone(IRON, 0.75 - y * 0.03 - (ax > 21.5 ? 0.3 : 0), X, Y);
    return tone(OAK, 0.72 - (y + 14) * 0.025 + 0.16 * Math.sin(y * 1.9 + Math.sin(x * 0.12) * 2), X, Y);
  }
  // The strap from its ends to the ring, and the ring itself.
  const strap = 11 + (22 - ax) * 0.42;
  if (y >= 11 && ax < 23 && y > strap - 1.5 && y < strap + 3)
    return y < strap - 0.5 || y > strap + 2 ? INK : tone(IRON, 0.8 - ax * 0.01, X, Y);
  const d = Math.hypot(x, (y - 20) * 0.95);
  if (y < CROWN + 1 && y >= 11 && d > 4 && d < 9) return d < 5 || d > 8 ? INK : tone(BRONZE, 0.75 - x * 0.05, X, Y);
  // The side of the bell. Its bands bend upwards in the middle, because it hangs above whoever looks at it.
  let q = y;
  for (let i = 0; i < 3; i++) {
    const r = radius(Math.min(q, LIP)) || 1;
    q = y + OPEN * Math.max(0, (y - CROWN) / (LIP - CROWN)) * Math.sqrt(Math.max(0, 1 - (x / r) ** 2));
  }
  const r = radius(q);
  if (r && ax < r) {
    const n = x / r;
    if (ax > r - 1.2) return n > 0 && q > CROWN + 14 ? COLD[1] : INK;
    let v = 0.2 + 0.62 * Math.max(0, 1 - ((n + 0.34) / 0.78) ** 2) + 0.36 * Math.exp(-(((n + 0.36) / 0.13) ** 2));
    v -= 0.1 * Math.sin((q - CROWN) * 0.05);
    const h = (LIP - q) / SIZE;
    for (const b of BANDS) {
      const e = (h - b) * SIZE;
      if (e > 0 && e < 1.6) v += 0.24;
      else if (e <= 0 && e > -1.4) v -= 0.26;
    }
    // The waist narrows towards the shoulder, which turns it away from the light below, and the lip turns towards it.
    if (h < 0.1) v += 0.1;
    if (h > 1.2) v -= (h - 1.2) * 0.9;
    const cy = q - (CROWN + LIP) / 2 + 2;
    if (carved(x, cy)) v -= 0.3;
    else if (carved(x - 1, cy - 1)) v += 0.2;
    if (n > 0.86) return tone(COLD, (n - 0.86) * 7, X, Y);
    return tone(BRONZE, v, X, Y);
  }
  // Under the lip one looks into the dark of the bell, where the clapper hangs. The near lip hides the top of it.
  const m = (x / SIZE) ** 2 + ((y - LIP) / OPEN) ** 2,
    u = (x - ball) / BALL[1],
    v = (y - BALL[0]) / BALL[1],
    e = Math.hypot(u, v);
  if (m < 0.86 && e < 1) return e > 0.84 ? INK : tone(IRON, 0.95 - 0.75 * Math.hypot(u + 0.35, v + 0.3), X, Y);
  if (m < 1) return m > 0.86 && y > LIP ? BRONZE[3] : tone(BRONZE.slice(0, 3), 0.1 + (x / SIZE) * 0.25 + (y - LIP) * 0.03, X, Y);
  return null;
}
const REACH = 92,
  TOP = 20,
  DEEP = Math.ceil(LIP + OPEN) + 10,
  /** One picture for each hundredth of a radian, without the ball of the clapper, which moves by itself. */
  frames = {};
function bellFrame(a) {
  const k = Math.round(a * 100);
  return (frames[k] ??= (() => {
    const S = fine(REACH * 2, TOP + DEEP),
      q = S.getContext('2d'),
      s = Math.sin(k / 100),
      c = Math.cos(k / 100);
    for (let j = 0; j < TOP + DEEP; j++) {
      let from = 0,
        was = null;
      for (let i = 0; i <= REACH * 2; i++) {
        const x = i - REACH + 0.5,
          y = j - TOP + 0.5,
          now = i < REACH * 2 ? bellAt(x * c + y * s, y * c - x * s, i, j, Infinity) : null;
        if (now === was) continue;
        if (was) {
          q.fillStyle = was;
          q.fillRect(from, j, i - from, 1);
        }
        from = i;
        was = now;
      }
    }
    return S;
  })());
}
/** A place on the bell, on the screen. */
const onScreen = (a, x, y) => [AXLE[0] + x * Math.cos(a) - y * Math.sin(a), AXLE[1] + x * Math.sin(a) + y * Math.cos(a)];
/** The ball of the clapper, over the picture of the bell. The rim covers what is behind it. */
function clapper(lean, ball) {
  const a = Math.round(lean * 100) / 100,
    [s, c] = [Math.sin(a), Math.cos(a)],
    [bx, by] = onScreen(a, ball, BALL[0]).map(Math.round),
    R = Math.ceil(BALL[1]) + 1;
  for (let Y = by - R; Y <= by + R; Y++)
    for (let X = bx - R; X <= bx + R; X++) {
      const [x, y, i, j] = [X + 0.5 - AXLE[0], Y + 0.5 - AXLE[1], X - AXLE[0] + REACH, Y - AXLE[1] + TOP],
        at = [x * c + y * s, y * c - x * s, i, j],
        now = bellAt(...at, ball);
      if (now && now !== bellAt(...at, Infinity)) rect(X, Y, 1, 1, now);
    }
}

// ---------- what stands still
const NIGHT = ['#060a1c', '#0a1230', '#111c48', '#1a2860', '#283a78', '#3a4c8c'],
  HILL = ['#2c3a70', '#44548c', '#6476b0', '#8c9cd0', '#b0bee6'],
  NEAR = '#14162e';
let still = null;
/** The night, the moon, the hill with the abbey, the roofs of Vessen, and the stone and the beam of the tower. */
function backdrop() {
  if (still) return still;
  still = fine(W, H);
  const q = still.getContext('2d'),
    box = (x, y, w, h, c) => {
      q.fillStyle = c;
      q.fillRect(x, y, w, h);
    };
  for (let y = 0; y < FOOT; y++) for (let x = 0; x < W; x++) box(x, y, 1, 1, tone(NIGHT, glow(y), x, y));
  for (const s of STARS) box(s.x, s.y, 1, 1, s.bright ? '#e8e4ff' : '#6a62a0');
  // The moon in its haze.
  const { x: mx, y: my, r, haze } = MOON;
  for (let y = my - haze; y < my + haze; y++)
    for (let x = mx - haze; x < mx + haze; x++) {
      const d = Math.hypot(x + 0.5 - mx, y + 0.5 - my);
      if (d < r) box(x, y, 1, 1, Math.hypot(x - mx - 5, y - my + 4) > r + 1 - grain(x, y) * 4 ? '#b8b4d8' : '#f4f0e4');
      else if (d < haze && (haze - d) / (haze - r) > grain(x, y) * 1.5) box(x, y, 1, 1, '#223268');
    }
  for (const [x, y, w] of SEAS) box(mx + x, my + y, w, 2, '#d0cce0');
  // The hill in the snow, and the abbey on it, as it stands above the town.
  for (let x = 0; x < W; x++) {
    const y = Math.round(hillAt(x));
    for (let j = y; j < FOOT; j++)
      box(x, j, 1, 1, j === y ? '#dfe8fc' : tone(HILL, 0.9 - (j - y) / 46 - 0.16 * Math.sin(x / 23 + j / 7), x, j));
  }
  afar(box, ABBEY.x, ABBEY.y, ABBEY.size);
  // The roofs: broad ones with a ridge, as in the street below. Only the chapel has a point.
  [...HOUSES.filter(h => !h.chapel), ...HOUSES.filter(h => h.chapel)].forEach(({ x, w, top, lit, chapel }, i) => {
    const high = chapel ? 16 : 9 + ((i * 5) % 4),
      slope = j => (chapel ? Math.round((j / high) * (w >> 1)) : Math.round((j / high) * 6)),
      inset = chapel ? w >> 1 : 6,
      foot = top + (chapel ? -3 : 6),
      up = foot - high;
    for (let j = foot; j < FOOT; j++)
      for (let k = x + 1; k < x + w - 1; k++) box(k, j, 1, 1, tone([NEAR, '#232648', '#34365c'], 0.6 - (k - x) / w / 1.6, k, j));
    if (!chapel) {
      const c = i % 2 ? x + 8 : x + w - 12;
      box(c, up - 6, 5, 10, NEAR);
      box(c - 1, up - 7, 7, 2, '#b4bce4');
    }
    for (let j = 0; j < high; j++) {
      const a = x - 1 + inset - slope(j),
        n = w + 2 - 2 * (inset - slope(j));
      for (let k = 0; k < n; k++) {
        if (chapel && k > 2 && k < n - 3) {
          const d = Math.hypot(a + k + 0.5 - x - w / 2, j - 11);
          box(
            a + k,
            up + j,
            1,
            1,
            d < 3.2
              ? ['#e86878', '#6c9cf0', '#f4c860', '#60c090'][
                  (Math.floor((Math.atan2(j - 11, a + k + 0.5 - x - w / 2) / Math.PI) * 2) + 4) % 4
                ]
              : '#34365c',
          );
          continue;
        }
        // The snow has slid off in places near the edge.
        const bare = j > high * 0.55 + 3 * Math.sin((a + k) / 3.1 + i * 2) + 2 * grain(a + k, up + j);
        box(
          a + k,
          up + j,
          1,
          1,
          j === 0
            ? '#dfe4fa'
            : bare
              ? '#1c1732'
              : tone(['#565a94', '#8088c0', '#b4bce4'], 0.95 - (k / n) * 0.75 - (j / high) * 0.2, a + k, up + j),
        );
      }
    }
    box(x - 1, foot, w + 2, 1, '#06040c');
    if (chapel) {
      box(x + inset - 1, up - 8, 2, 9, '#dfe4fa');
      box(x + inset - 3, up - 6, 6, 2, '#dfe4fa');
    }
    if (lit)
      lit.forEach((c, k) => {
        const a = x + (w >> 1) + [-7, 3][k];
        box(a, foot + 4, 4, 5, c);
        box(a, foot + 6, 4, 1, '#3a2428');
      });
  });
  // The opening of the tower: stone on both sides, and the beam across the top.
  for (const [x, w] of [
    [0, 13],
    [W - 6, 6],
  ])
    for (let y = 0; y < H; y++)
      for (let i = 0; i < w; i++) {
        const row = Math.floor(y / 14),
          joint = y % 14 === 0 || (i + (row % 2) * 7) % 13 === 12;
        box(x + i, y, 1, 1, joint ? INK : tone(['#17131f', '#2a2436', '#3e364c', '#564c64'], 0.42 + ((row * 5) % 3) * 0.12, x + i, y));
      }
  box(13, 0, 1, H, INK);
  box(W - 7, 0, 1, H, INK);
  for (let y = 0; y < 26; y++)
    for (let x = 0; x < W; x++) {
      const lit = 0.72 * Math.exp(-(((x - 350) / 190) ** 2)),
        vein = Math.sin(y * 1.35 + Math.sin(x / 31 + y * 0.2) * 1.6) * 0.13;
      box(x, y, 1, 1, y > 23 ? (y === 24 ? OAK[1] : INK) : tone(OAK, 0.12 + lit + vein - y * 0.006, x, y));
    }
  return still;
}
/** The iron on the beam that carries the axle. It lies in front of the headstock. */
function bracket() {
  const [x, y] = AXLE;
  rect(x - 34, 4, 68, 13, INK);
  rect(x - 33, 5, 66, 11, IRON[2]);
  rect(x - 33, 5, 66, 1, IRON[4]);
  rect(x - 33, 15, 66, 1, IRON[1]);
  rect(x - 7, 15, 14, y - 14, INK);
  rect(x - 6, 14, 12, y - 13, IRON[2]);
  rect(x - 6, 15, 1, y - 15, IRON[3]);
  for (const [w, h, c] of [
    [22, 14, INK],
    [14, 22, INK],
    [18, 18, INK],
    [20, 12, IRON[2]],
    [12, 20, IRON[2]],
    [16, 16, IRON[2]],
    [10, 6, INK],
    [6, 10, INK],
    [8, 8, INK],
    [6, 6, IRON[3]],
  ])
    rect(x - w / 2, y - h / 2, w, h, c);
  rect(x - 3, y - 3, 3, 2, IRON[4]);
  for (const i of [-26, -13, 13, 26]) {
    rect(x + i - 2, 8, 5, 5, INK);
    rect(x + i - 1, 9, 3, 3, IRON[3]);
    rect(x + i - 1, 9, 1, 1, IRON[4]);
  }
}
/** How far the hand has the rope, from 0 to 1. It is quickly pulled, and let go when the clapper strikes. */
const hand = s => (s <= 0 ? 0 : s < PULL ? Math.sin(((s / PULL) * Math.PI) / 2) : Math.cos((s - PULL) / 190) * Math.exp((PULL - s) / 420));
/** The rope, tied to the clapper. It comes out over the far lip, so it is drawn after the bell. Its end is held by its own weight, until somebody pulls it down and to the left. */
function rope(a, ball, s) {
  const [from, y] = onScreen(a, ball, BALL[0] + BALL[1] - 2),
    held = hand(s),
    end = AXLE[0] - held * 74,
    // Let go, the rope throws a wave from one end to the other.
    loose = s > PULL ? 9 * Math.min(1, (s - PULL) / 90) * Math.exp((PULL - s) / 380) : 0,
    slid = Math.round(held * 14);
  for (let j = Math.round(y); j < H; j++) {
    const k = (j - y) / (H - y),
      sway = (AXLE[0] - onScreen(a, lag(a), BALL[0])[0]) * 0.7 * k - Math.sin(k * 3) * a * 12,
      x = Math.round(from + (end - from) * k + sway + Math.sin(k * 8 - (s - PULL) / 70) * loose * Math.sin(k * Math.PI)),
      q = j - slid + 100;
    rect(x - 2, j, 5, 1, INK);
    rect(x - 1, j, 3, 1, (q + 1) % 4 < 2 ? '#c08a4c' : '#8a5a30');
    rect(x - 1 + ((q >> 1) % 2), j, 1, 1, '#e8bc78');
  }
}
/** The stroke, seen as rings of dots that run outwards from the bell. */
function waves(t) {
  const y = AXLE[1] + LIP - 12;
  for (let i = 0; i < 3; i++) {
    const r = 40 + (t - i * 170) * 0.42;
    if (r < 60 || r > 330) continue;
    for (let j = 0; j < 90; j++) {
      const w = (j / 90) * Math.PI * 2;
      rect(AXLE[0] + Math.cos(w) * r, y + Math.sin(w) * r * 0.8, 2, 2, i ? '#e08c38' : '#ffe9a8', Math.max(0, 0.75 - r / 440));
    }
  }
}
/** How far the bell has swung to one side, in radians. `since` is when the rope was pulled. The stroke of the clapper throws the bell to the left, the way the clapper came. */
export function leaning(t, since) {
  if (!motion.on) return 0;
  const s = since === null ? 0 : t - since - PULL;
  return Math.sin(t / 760) * 0.08 + (s > 0 ? 0.11 * Math.sin(s / 240) * Math.exp(-s / 2400) : 0);
}
/** The stroke is heard when the clapper meets the rim, or at once where nothing may move. */
function sound() {
  if (tolled) return;
  tolled = true;
  SFX.toll(0.8, 0.4);
}
/** Pulls the rope, which rings the bell. */
export function strike() {
  // One that is pulled again at once is heard all the same.
  if (rung !== null) sound();
  rung = ui.now;
  tolled = false;
  if (!motion.on) sound();
}
/** Whether a key counts as "any key". Those that belong to the browser, or that only change other keys, do not, and neither does the one for the sound. */
export const anyKey = k =>
  !/^(f\d+|shift|control|alt|altgraph|meta|os|capslock|numlock|scrolllock|delete|dead|unidentified|audio.*)$/i.test(k);
/** The picture behind the title. What stands on it, and the buttons below, are in screens.js. */
export function drawBelfry() {
  const t = ui.now;
  if (rung !== null && t - rung > RINGS) rung = null;
  const since = rung === null ? 0 : t - rung,
    a = leaning(t, rung),
    pulled = motion.on ? since : 0,
    ball = ballAt(a, pulled);
  if (rung !== null && since >= PULL) sound();
  g.drawImage(backdrop(), 0, 0);
  for (let i = 0; motion.on && i < 70; i++) {
    const v = 0.009 + (i % 5) * 0.004;
    rect(
      ((i * 97 + Math.sin(t / 1900 + i) * 9 + t * 0.004) % (W - 22)) + 14,
      26 + ((i * 53 + t * v) % (H - 26)),
      i % 9 ? 1 : 2,
      i % 9 ? 1 : 2,
      '#e8e4ff',
      0.35 + (i % 3) * 0.2,
    );
  }
  if (rung !== null && motion.on) waves(since - PULL);
  g.drawImage(bellFrame(a), AXLE[0] - REACH, AXLE[1] - TOP);
  clapper(a, ball);
  rope(a, ball, pulled);
  bracket();
  // The ring of the keys does not go there: nothing depends on it.
  button(AXLE[0] - SIZE, 26, SIZE * 2, FOOT - 26, strike);
  ui.hot.at(-1).toy = true;
}

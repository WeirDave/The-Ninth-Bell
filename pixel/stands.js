// The pictures of what stands in the middle of a room where the goal is not a bell: a tall candle, dark or burning, and an hourglass. See goals.js.
import { blink, pulse } from './motion.js';
import { Model, ramp } from './model.js';

const X = 40,
  IRON = ramp('b4bcc8', '4a5064', '7c8496'),
  WAX = ramp('f6ead0', 'b89a70'),
  GOLD = ramp('ffd870', '9a6420', 'e0a040');
const WOOD = ramp('a06a3c', '5c3820'),
  SAND = ramp('ffe49a', 'c08a3c'),
  PANE = ramp('9cc4d8', '3c5a78'),
  FIRE = ramp('ffe070', 'ff8a20'),
  CORE = ramp('fffbe0', 'ffe070');

/** An iron stand on three feet, with a candle as thick as an arm. */
function candle(f, burning) {
  for (const a of [-11, 11]) f.cap(X, 74, X + a, 82, 1.8, 1.6, IRON, { b: a > 0 ? -0.2 : 0 });
  f.cap(X, 58, X, 82, 2, 2.4, IRON).ell(X, 68, 3.4, 2.4, GOLD);
  f.poly(
    [
      [X - 9, 55],
      [X + 9, 55],
      [X + 6, 60],
      [X - 6, 60],
    ],
    IRON,
    { tilt: 0.2 },
  );
  f.box(X - 4, 36, 9, 20, WAX[2]);
  f.poly(
    [
      [X - 5, 35],
      [X + 5, 35],
      [X + 5, 56],
      [X - 5, 56],
    ],
    WAX,
    { round: 0.8 },
  );
  f.cap(X - 4, 38, X - 4, 45, 1.5, 1.1, WAX, { line: false }).cap(X + 4, 38, X + 4, 42, 1.3, 1, WAX, { line: false });
  f.cap(X, 31, X, 35, 0.8, 0.8, ramp('5a4a4a', '241c24'));
  if (burning) f.ell(X, 23, 5.4, 9.6, FIRE, { line: false }).ell(X, 26, 3, 5.6, CORE, { line: false });
}
/** Two glasses between two boards. The sand is drawn by `drawStand`, because it runs. */
function hourglass(f) {
  for (const s of [-1, 1]) f.cap(X + s * 13, 40, X + s * 13, 78, 1.8, 1.8, WOOD, { b: s > 0 ? -0.2 : 0 });
  f.poly(
    [
      [X - 11, 42],
      [X + 11, 42],
      [X + 9, 51],
      [X + 2, 59],
      [X - 2, 59],
      [X - 9, 51],
    ],
    PANE,
    { round: 0.6 },
  );
  f.poly(
    [
      [X - 2, 59],
      [X + 2, 59],
      [X + 9, 67],
      [X + 11, 76],
      [X - 11, 76],
      [X - 9, 67],
    ],
    PANE,
    { round: 0.6 },
  );
  for (const y of [38, 76]) {
    f.poly(
      [
        [X - 17, y],
        [X + 17, y],
        [X + 17, y + 5],
        [X - 17, y + 5],
      ],
      WOOD,
      { tilt: -0.2 },
    );
    f.box(X - 16, y + 4, 33, 1, GOLD[2]);
  }
  for (const s of [-1, 1]) for (const y of [38, 80]) f.ell(X + s * 13, y, 2.2, 2, GOLD);
}
/** The same with its sand, for the halls: all of it above, or all of it below when the room has been won. */
function filled(f, run) {
  hourglass(f);
  const S = { line: false };
  if (run)
    f.poly(
      [
        [X, 68],
        [X + 8, 74],
        [X + 9, 76],
        [X - 9, 76],
        [X - 8, 74],
      ],
      SAND,
      S,
    );
  else
    f.poly(
      [
        [X - 8.6, 47],
        [X + 8.6, 47],
        [X + 7, 52],
        [X + 1, 59],
        [X - 1, 59],
        [X - 7, 52],
      ],
      SAND,
      S,
    );
}
const KINDS = {
  candle: f => candle(f, false),
  lit: f => candle(f, true),
  glass: hourglass,
  sandy: f => filled(f, false),
  spent: f => filled(f, true),
};
export const isStand = k => !!KINDS[k];
export function stand(k, o = {}) {
  const f = new Model(80, 92);
  KINDS[k](f);
  return f.done(o);
}

/** Rows of a glass, from the middle outwards, as half the width that the sand has there. */
const WIDE = [1, 2, 3, 4, 4, 4];
/**
 * One of them in a fight, with its foot at (x, y). `S` is its picture, `left` the rounds of sand of `all`, and `runs` whether somebody stands beside it. `box` paints a
 * rectangle: x, y, width, height, colour, and how much of it is seen.
 */
export function drawStand(g, S, k, x, y, now, { left = 0, all = 4, runs = false } = {}, box) {
  g.drawImage(S, x - S.width / 2, y - S.height + 7);
  if (k === 'lit') {
    const q = 0.5 + 0.5 * pulse(now / 90 + x);
    g.globalAlpha = 0.13 + 0.06 * q;
    g.fillStyle = '#ffc860';
    g.beginPath();
    g.arc(x, y - 21, 12 + q, 0, 7);
    g.fill();
    g.globalAlpha = 1;
  }
  if (k !== 'glass') return;
  const mid = y - 5,
    n = Math.round((WIDE.length * left) / all);
  for (let i = 0; i < n; i++) box(x - WIDE[i], mid - 1 - i, WIDE[i] * 2, 1, i === n - 1 ? '#ffe49a' : '#d8a048');
  for (let i = 0; i < WIDE.length - n; i++) box(x - 4, mid + 7 - i, 8, 1, '#d8a048');
  if (runs && left) box(x, mid - 1 + blink(now, 60), 1, 8, '#ffe49a');
  for (let i = 0; i < all; i++) {
    box(x - 1 - all * 3 + i * 6, y - 27, 4, 4, '#0c0912');
    box(x - all * 3 + i * 6, y - 26, 2, 2, i < left ? '#ffd860' : '#3a3048');
  }
}

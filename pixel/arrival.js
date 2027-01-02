// The gate of Vessen at nightfall, for the page on which the new character arrives: the road through the snow, the wall of the town with its gate, the roofs behind
// it, and the abbey on its hill. Painted once. Only the torches, the smoke and the snow move.
import { g, W, mid, flame } from './draw.js';
import { blend } from './shade.js';
import { pulse } from './motion.js';
import { once, noise, drift, dither, glow, cap, stone } from './street.js';
import { afar } from './abbey.js';
import { pine, tree, smoke, snowfall } from './town.js';

/** How high the picture is. What is written lies over the foot of it. */
const TALL = 248;
/** Where the wall stands on the ground, and the middle of the gate. */
const FOOT = 130,
  GATE = 330,
  TORCHES = [GATE - 21, GATE + 21];
/** The last light of the day, behind the town, under a sky that is already night. */
const SKY = ['#070a1e', '#0b1230', '#151d46', '#2c2a5a', '#5a3a62', '#a85c58'];
const NIGHT = '#10163a',
  SNOWY = '#8090c4',
  DEEP = '#26336a';
/** The same brush when it is nearly dark. */
const dusk =
  (p, k = 0.45) =>
  (x, y, w, h, c) =>
    p(x, y, w, h, blend(c, NIGHT, k));
/** The road at the height `y`: its middle, and half its width. It is wider the nearer it is. */
export function roadAt(y) {
  const k = Math.max(0, (y - FOOT) / 52);
  return { x: GATE - 138 * Math.min(1, k) ** 1.25 - Math.sin(Math.min(1, k) * Math.PI) * 14 - Math.max(0, k - 1) * 40, r: 11 + 17 * k };
}
const hill = x => 92 - 34 * Math.exp(-(((x - 120) / 92) ** 4)) + Math.sin(x / 23) * 1.5;

function behind(p) {
  for (let y = 0; y < FOOT; y += 0.5)
    for (let x = 0; x < W; x += 0.5) {
      const v = Math.max(0, Math.min(4.99, Math.round((Math.min(1, y / 104) ** 1.15 * 5 + dither(x, y) * 0.35) * 6) / 6)),
        i = Math.floor(v);
      p(x, y, 0.5, 0.5, blend(SKY[i], SKY[i + 1], v - i));
    }
  for (let i = 0; i < 110; i++) {
    const s = i % 9 ? 0.5 : 1;
    p(noise(i, 41) * W, noise(i, 42) * 66, s, s, i % 4 ? '#7c8cc4' : '#fff4dc');
  }
  for (let x = 0; x < W; x += 0.5) {
    const far = 88 + Math.sin(x / 41 + 1) * 5 + Math.sin(x / 15) * 1.5;
    p(x, far, 0.5, FOOT - far, '#2a2c5c');
    p(x, far, 0.5, 1, '#5a5484');
  }
  // the hill with the abbey
  for (let x = 0; x < W; x += 0.5)
    for (let y = Math.round(hill(x) * 2) / 2; y < FOOT; y += 0.5)
      p(x, y, 0.5, 0.5, blend('#5866a0', '#1e2856', Math.min(1, (y - hill(x)) / 46 + drift(x / 12, y / 4) * 0.4 + dither(x, y) * 0.1)));
  afar(dusk(p, 0.3), 120, 60, 0.3);
  for (const [x, h] of [
    [44, 12],
    [56, 16],
    [68, 11],
    [176, 12],
    [188, 17],
    [200, 12],
  ])
    pine(dusk(p, 0.55), x, hill(x) + 6, h);
}
/** The roofs that can be seen over the wall, with somebody at home under most of them. */
const ROOFS = [
  [206, 44, 84, 1],
  [246, 40, 78, 1],
  [368, 50, 76, 1],
  [414, 40, 86, 0],
  [446, 46, 80, 1],
];
function roofs(p) {
  for (const [x, w, y, lit] of ROOFS) {
    p(x + w * 0.66, y - 9, 6, 14, '#2a2444');
    p(x + w * 0.66 + 4, y - 9, 2, 14, '#1c1834');
    cap(dusk(p, 0.4), x + w * 0.66 - 1, y - 9, 8, 2);
    p(x + 3, y + 15, w - 6, 24, '#342c48');
    for (let j = 0; j < 16; j += 0.5) {
      const q = 7 * (1 - j / 16);
      for (let i = q; i < w - q; i += 0.5)
        p(
          x + i,
          y + j,
          0.5,
          0.5,
          blend('#8292c8', '#5464a0', Math.min(1, (j % 3 > 2.4 ? 0.5 : 0.1) + drift((x + i) / 6, (y + j) / 3) * 0.6)),
        );
    }
    p(x - 0.5, y + 15.5, w + 1, 1.5, '#1a1630');
    for (const a of [0.2, 0.62]) {
      p(x + w * a - 1, y + 19, 8, 9, '#1a1630');
      p(x + w * a, y + 20, 6, 7, lit ? '#f4ac48' : '#242850');
      if (lit) p(x + w * a + 1, y + 21.5, 4, 5, '#ffdc88');
      p(x + w * a + 2.75, y + 20, 0.5, 7, '#1a1630');
    }
  }
}
function wall(p) {
  const d = dusk(p, 0.42);
  for (const [x, w] of [
    [186, GATE - 36 - 186],
    [GATE + 36, W - GATE - 36],
  ]) {
    stone(d, x, 106, w, FOOT - 106 + 2, '#66607c', 8);
    for (let i = 0; i + 6 <= w; i += 10) {
      stone(d, x + i, 100, 6, 6, '#70688a', 6);
      cap(dusk(p, 0.3), x + i, 100.5, 6, 2.5);
      cap(dusk(p, 0.3), x + i + 6, 106.5, 4, 1.5);
    }
  }
  // the end of the wall is a low round tower, and the hill goes on outside it
  stone(d, 176, 96, 18, FOOT - 96 + 3, '#6a6484', 7);
  for (let i = 0; i < 3; i++) {
    stone(d, 175 + i * 7, 90, 5, 6, '#70688a', 6);
    cap(dusk(p, 0.3), 175 + i * 7, 90.5, 5, 2.5);
  }
  // the gatehouse: two towers, and the wall with the way through between them
  stone(d, GATE - 20, 64, 40, FOOT - 64, '#6a6080', 7);
  for (let i = 0; i < 4; i++) {
    stone(d, GATE - 19 + i * 11, 58, 6, 6, '#746a8c', 6);
    cap(dusk(p, 0.25), GATE - 19 + i * 11, 58.5, 6, 2.5);
  }
  for (const x of [GATE - 38, GATE + 16]) {
    stone(d, x, 54, 22, FOOT - 54 + 3, '#746a8a', 7);
    d(x - 1, 53, 24, 2, '#a08c94');
    for (let i = 0; i < 4; i++) {
      stone(d, x - 1 + i * 6.5, 46, 4.5, 7, '#7c7294', 6);
      cap(dusk(p, 0.25), x - 1 + i * 6.5, 46.5, 4.5, 3);
    }
    // somebody is on watch behind a narrow window
    const a = x < GATE ? x + 5 : x + 12;
    p(a, 62, 5, 11, '#14101e');
    p(a + 1, 63, 3, 9, '#f4ac48');
    p(a + 1.5, 65, 2, 6, '#ffdc88');
    cap(dusk(p, 0.25), x - 1, FOOT + 2, 24, 3);
  }
  // the way through, with the lights of the town behind it
  for (let j = 0; j < 38; j += 0.5)
    for (let i = -15; i < 15; i += 0.5) {
      const e = j < 15 ? Math.hypot(i + 0.25, j - 15) : Math.abs(i + 0.25);
      if (e >= 15) continue;
      const x = GATE + i,
        y = FOOT - 38 + j;
      if (e > 12.5)
        p(x, y, 0.5, 0.5, blend((Math.floor(j / 3) + (i > 0 ? 1 : 0)) % 2 ? '#8c7c90' : '#6c6078', i < 0 ? '#ffb060' : NIGHT, 0.25));
      else if (j > 32) p(x, y, 0.5, 0.5, blend('#e0a468', '#6a5a8c', Math.min(1, Math.abs(i) / 16 + dither(x, y) * 0.3)));
      else
        p(x, y, 0.5, 0.5, blend('#ffc870', '#3c2444', Math.max(0, Math.min(1, Math.hypot(i / 15, (j - 27) / 24) + dither(x, y) * 0.14))));
    }
  // a house in the street behind it
  p(GATE - 8, FOOT - 23, 13, 17, '#4a3040');
  for (let j = 0; j < 7; j += 0.5) p(GATE - 1.5 - 1 - j * 1.1, FOOT - 29.5 + j, 2 + j * 2.2, 0.5, j < 5 ? '#d8c4cc' : '#8c7898');
  p(GATE - 6, FOOT - 15, 4, 9, '#8c5038');
  p(GATE - 0.5, FOOT - 16, 4, 5, '#ffe49c');
  p(GATE + 1.25, FOOT - 16, 0.5, 5, '#4a3040');
  // the grating that is let down at night is still up
  for (let i = -10; i <= 10; i += 4) {
    const top = FOOT - 23 - Math.sqrt(12.5 ** 2 - i * i);
    p(GATE + i - 0.5, top, 1, FOOT - 26 - top, '#1c1828');
    p(GATE + i, FOOT - 26, 0.5, 1.5, '#1c1828');
  }
  p(GATE - 11.5, FOOT - 29, 23, 1, '#1c1828');
  // the board over it
  p(GATE - 25, 72, 50, 14, '#14101e');
  p(GATE - 24, 73, 48, 12, '#a87848');
  p(GATE - 23, 74, 46, 10, '#3a2430');
  cap(dusk(p, 0.15), GATE - 25, 72.5, 50, 2.5);
  for (const x of TORCHES) {
    p(x - 2, 104, 5, 1.5, '#14101e');
    p(x, 104, 1.5, 8, '#5c3a28');
  }
}
function snow(p) {
  for (let y = FOOT - 8; y < TALL; y += 0.5) {
    const q = roadAt(y),
      deep = y - FOOT;
    for (let x = 0; x < W; x += 0.5) {
      // Outside the wall the ground is not level.
      if (deep < (x < 178 ? Math.sin(x / 26) * 2 - 3 : 0)) continue;
      const n =
        drift(x / 60 + 2, (y + Math.sin(x / 37) * 4) / (6 + deep / 10)) * 0.75 +
        drift(x / 14, y / 3) * 0.15 +
        deep / 260 +
        dither(x, y) * 0.07;
      let c = blend(SNOWY, DEEP, Math.round(Math.max(0, Math.min(1, n)) * 14) / 14);
      // the road: trodden snow, lower than what lies beside it, with a rut for each wheel
      const d = (x - q.x) / q.r,
        e = Math.abs(d) + (drift(x / 5, y / 3) - 0.5) * 0.25;
      if (e < 1) {
        const rut = Math.abs(Math.abs(d) - 0.5) < 0.1 && drift(x / 7, y / 2) > 0.3;
        c = blend(c, rut ? '#161c44' : '#2e3264', rut ? 0.8 : 0.68);
      } else if (e < 1.12) c = blend(c, '#a4b0dc', 0.35);
      // what comes through the gate lies on the road, and what the torches give on both sides of it
      const u = Math.abs(x - GATE + deep * 0.3) / (13 + deep * 0.3);
      if (u < 1 && deep < 34) c = blend(c, '#ffb868', Math.round(Math.min(1, (1 - u) * 2) * (1 - deep / 34) * 0.75 * 9 + dither(x, y)) / 9);
      for (const t of TORCHES) {
        const r = Math.hypot((x - t) / 30, (deep - 3) / 13);
        if (r < 1) c = blend(c, '#ff9848', Math.max(0, Math.round((1 - r) * 0.4 * 9 + dither(x, y)) / 9));
      }
      p(x, y, 0.5, 0.5, c);
    }
  }
}
const picture = () =>
  once('arrival', W, TALL, p => {
    behind(p);
    roofs(p);
    snow(p);
    wall(p);
    const d = dusk(p, 0.5);
    for (const [x, y, h] of [
      [12, 142, 46],
      [38, 136, 32],
      [60, 140, 38],
      [84, 134, 24],
      [452, 152, 40],
      [472, 160, 54],
    ])
      pine(d, x, y, h);
    tree(p, 126, 146, 1.7, '#14142c');
  });

/** The gate of the town as it gets dark, and on the road to it whoever `extra` draws. */
export function drawGateway(t, extra) {
  g.drawImage(picture(), 0, 0);
  smoke(238, 74, t, 6);
  smoke(404, 66, t + 1500, 6);
  const f = 0.75 + 0.15 * pulse(t / 90) + 0.1 * pulse(t / 37);
  glow(GATE, FOOT - 14, 30, '#ffa040', 0.35);
  for (const x of TORCHES) {
    flame(g, x + 1, 104, Math.floor(t / 130 + x) % 2, 3);
    glow(x + 1, 100, 20, '#ff8a28', f * 0.7);
  }
  mid(GATE, 75, 'Vessen', '#ffe9b8');
  extra();
  snowfall(t, 1.2, 0.3, TALL);
}

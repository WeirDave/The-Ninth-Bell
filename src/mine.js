// The Drowned Workings and the Deep Cut: timber, rails and machinery, and everything that has moved in since the miners left.
// It works the way crypt.js does: `dressMine` is scenery added to any finished cave, and `mine` furnishes new ones.
import * as THREE from 'three';
import { mat, box, sph, cyl, cone, torus, rock, loft } from './models.js';
import {
  DRESS,
  CRYPT,
  seeded,
  on,
  pick,
  skull,
  stick,
  candle,
  mound,
  ST,
  WD,
  IR,
  CL,
  BN,
  DK,
  GL,
  CLAY,
  DIRT,
  BONE,
  ROT,
  BOARD,
  RUST,
} from './crypt.js';
const PI = Math.PI,
  LOG = '#3b2b1c',
  PALE = '#56422b',
  ROCKY = ['#4a4744', '#565049', '#3f3d3d', '#5e564b'],
  HIDE = ['#5b4530', '#4c3a2a', '#6a5238', '#3e3226'],
  WET = [0, 0.16, 0, 0],
  SILK = '#8b8b86';
const lamp = (p, x, y, z, i = 9, r = 6, c = '#ffac5c', f = 0.4) => (p.em ||= []).push({ k: 'light', x, y, z, a: [c, i, r, f] });
const flame = (p, x, y, z, s) => (p.em ||= []).push({ k: 'flame', x, y, z, a: s }),
  smoke = (p, x, y, z) => (p.em ||= []).push({ k: 'smoke', x, y, z, a: 1 });
const memo = {},
  geo = (k, f) => (memo[k] ||= f());
/** A six-sided crystal with a pointed end, one unit high. */
const crystal = () =>
  geo('crystal', () =>
    loft(
      [
        [0, 0.8, 0.8],
        [0.2, 1, 1],
        [0.72, 0.86, 0.86],
        [1, 0.02, 0.02],
      ],
      6,
    ),
  );
const log = (A, x0, y0, z0, x1, y1, z1, r, c = LOG) => stick(A, x0, y0, z0, x1, y1, z1, r, c, WD, 7);
const boulder = (A, R, x, y, z, s, c = pick(R, ROCKY)) =>
  A(rock(Math.floor(R(0, 5))), mat(x, y, z, R(0, 6), R(0, 6), 0, s * R(0.9, 1.3), s * R(0.7, 1), s * R(0.9, 1.2)), c, ST);
/** A miner's lantern: a cage of iron with a flame in it. */
function lantern(A, p, x, y, z, i = 10, r = 6.5, lit = 1) {
  A(box(), mat(x, y - 0.02, z, 0, 0, 0, 0.15, 0.03, 0.15), RUST, IR);
  A(cone(6), mat(x, y + 0.28, z, 0, 0, 0, 0.1, 0.1, 0.1), RUST, IR);
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ])
    A(box(), mat(x + a * 0.058, y + 0.11, z + b * 0.058, 0, 0, 0, 0.014, 0.24, 0.014), RUST, IR);
  A(torus(0.12), mat(x, y + 0.36, z, 0, 0, 0, 0.05), RUST, IR);
  if (lit) {
    A(cyl(1, 1, 7), mat(x, y + 0.1, z, 0, 0, 0, 0.042, 0.17, 0.042), '#ffbe6a', GL(3.4));
    lamp(p, x, y + 0.1, z + 0.22, i, r, '#ffa04c', 0.25);
  } else A(cyl(1, 1, 7), mat(x, y + 0.1, z, 0, 0, 0, 0.042, 0.17, 0.042), '#1d1c1a', [0, 0.2, 0, 0]);
}
function pickaxe(A, m) {
  const B = on(A, m);
  B(cyl(1, 1, 6), mat(0, 0.45, 0, 0, 0, 0, 0.018, 0.9, 0.018), PALE, WD);
  B(torus(0.13, 1.7), mat(0, 0.52, 0, 0, 0, 0.72, 0.37, 0.37, 0.3), '#5d5a57', IR);
}
function shovel(A, m) {
  const B = on(A, m);
  B(cyl(1, 1, 6), mat(0, 0.6, 0, 0, 0, 0, 0.018, 1.0, 0.018), PALE, WD);
  B(box(), mat(0, 0.12, 0, 0, 0, 0, 0.2, 0.28, 0.02), '#4f4c49', IR);
  B(box(), mat(0, 1.1, 0, 0, 0, 0, 0.17, 0.035, 0.035), PALE, WD);
}
function web(B, R, s) {
  const n = 8,
    P = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + R(-0.2, 0.2),
      q = s * R(0.8, 1.1);
    P.push([Math.cos(a) * q, Math.sin(a) * q]);
    stick(B, 0, 0, 0, P[i][0], P[i][1], R(-0.03, 0.05), 0.0045, SILK, CL, 3);
  }
  for (let k = 1; k < 6; k++)
    for (let i = 0; i < n; i++) {
      if (R() > 0.88) continue;
      const j = (i + 1) % n,
        q = (k / 6) * R(0.94, 1.04);
      stick(B, P[i][0] * q, P[i][1] * q, 0.01, P[j][0] * q, P[j][1] * q, 0.01, 0.0035, SILK, CL, 3);
    }
}

// ---- the walls. Each stands at the foot of a rock face that looks towards +z --------------------------
Object.assign(DRESS, {
  /** Timber holding back the rock. */
  shore(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 111),
      W = p.w,
      h = W / 2;
    for (let i = 0; i <= W; i++)
      log(A, -h + i, -0.1, 0.14 + R(-0.04, 0.04), -h + i + R(-0.07, 0.07), 2.55, 0.04, R(0.085, 0.115), pick(R, [LOG, ROT, PALE]));
    for (let i = 0; i < 8; i++) {
      if (R() < 0.17) continue;
      const broke = R() < 0.15;
      A(
        box(),
        mat(
          broke ? R(-0.3, 0.3) : R(-0.04, 0.04),
          0.2 + i * 0.305,
          -0.02,
          R(-0.05, 0.05),
          0,
          broke ? R(-0.35, 0.35) : R(-0.02, 0.02),
          broke ? W * 0.55 : W - 0.02,
          0.26,
          0.05,
        ),
        pick(R, [ROT, LOG, '#33261a']),
        WD,
      );
    }
    log(A, -h - 0.1, 2.5, 0.1, h + 0.1, 2.5 + R(-0.05, 0.05), 0.1, 0.12, PALE);
    for (const s of [-1, 1]) log(A, s * (h - 0.1), 1.95, 0.12, s * (h - 0.55), 2.44, 0.12, 0.06, LOG);
    for (let i = 0; i < 4; i++) boulder(A, R, R(-h, h), 0.05, R(0.1, 0.4), R(0.07, 0.16));
    if (R() < 0.3) lantern(A, p, R(-h + 0.3, h - 0.3), 1.62, 0.3, 11, 7);
  },
  /** A seam of the strange ore that brought the founder here. */
  vein(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 113),
      W = p.w,
      a = R(-0.5, 0.5),
      col = p.col || '#5f86b8';
    for (let i = 0; i < 9 * W; i++) {
      const t = R(-0.5, 0.5) * W,
        y = 1.25 + t * a + R(-0.28, 0.28),
        k = R();
      if (k < 0.4)
        A(crystal(), mat(t, y, -0.12, R(0.8, 2), R(-0.6, 0.6), R(-0.8, 0.8), R(0.035, 0.07), R(0.16, 0.4), R(0.035, 0.07)), col, [
          0.35,
          0.2,
          p.glow ?? 0.75,
          0,
        ]);
      else boulder(A, R, t, y, -0.08, R(0.07, 0.17), k < 0.7 ? '#6c5a3e' : '#3a3f4a');
    }
    for (let i = 0; i < 6; i++) boulder(A, R, R(-W / 2, W / 2), 0.06, R(0, 0.35), R(0.06, 0.17));
    if (R() < 0.7) lamp(p, 0, 1.3, 0.5, 5, 4.5, p.lit || '#6fa8ff', 0.12);
  },
  /** A great shoulder of rock, so that the walls are not all of a piece. */
  buttress(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 115),
      c = pick(R, ROCKY);
    for (let i = 0; i < 5; i++)
      A(
        rock(i),
        mat(
          R(-0.2, 0.2),
          0.25 + i * 0.52,
          -0.12 + R(-0.06, 0.06) - i * 0.05,
          R(-0.3, 0.3),
          R(0, 6),
          0,
          0.62 - i * 0.06,
          0.5,
          0.46 - i * 0.03,
        ),
        i % 2 ? c : pick(R, ROCKY),
        ST,
      );
    for (let i = 0; i < 5; i++) boulder(A, R, R(-0.55, 0.55), 0.06, R(0.2, 0.55), R(0.07, 0.2));
  },
  scree(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 117);
    for (let i = 0; i < 11; i++) {
      const q = R();
      boulder(A, R, R(-0.55, 0.55), 0.02 + (1 - q) * 0.12, -0.25 + q * 0.75, 0.3 - q * 0.2);
    }
  },
  /** The river, coming through the wall a little at a time. */
  trickle(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 119);
    for (let i = 0; i < 4; i++) {
      const x = R(-0.32, 0.32);
      A(box(), mat(x, 1.3, -0.02 + R(-0.04, 0.05), -0.04, 0, R(-0.03, 0.03), R(0.03, 0.13), 2.6, 0.02), '#1b2a2c', [0, 0.05, 0, 0]);
    }
    A(mound(1), mat(0, 0, 0.3, 0, R(0, 6), 0, 0.62, 0.012, 0.46), '#0c1516', [0, 0.05, 0, 0]);
    for (let i = 0; i < 6; i++) boulder(A, R, R(-0.5, 0.5), 0.05, R(-0.1, 0.5), R(0.07, 0.2), '#2e3332');
    for (let i = 0; i < 7; i++) {
      const x = R(-0.4, 0.4);
      A(cone(5), mat(x, 0.1, R(-0.05, 0.25), R(-0.5, 0.5), 0, R(-0.6, 0.6), 0.02, 0.3, 0.02), '#26351f', [0, 0.5, 0, 0]);
    }
    p.drip = 1;
  },
  tools(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 121);
    pickaxe(A, mat(-0.2, 0, 0.3, -0.32, R(-0.4, 0.4), R(-0.12, 0.12), 1.15));
    if (R() > 0.3) shovel(A, mat(0.18, 0, 0.32, -0.28, R(-0.3, 0.3), R(-0.1, 0.1), 1.1));
    if (R() > 0.5) pickaxe(A, mat(0.42, 0.03, 0.5, -1.5, R(0, 6), 0));
    for (let i = 0; i < 4; i++) boulder(A, R, R(-0.45, 0.45), 0.05, R(0, 0.5), R(0.05, 0.13));
  },
  /** A lantern on a spike, still burning. Nobody seems to know who fills them. */
  spikelamp(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 123);
    log(A, -0.32, -0.1, 0.1, -0.28, 2.2, 0.06, 0.085, LOG);
    stick(A, -0.3, 1.95, 0.06, 0.02, 1.98, 0.42, 0.02, RUST, IR);
    for (let i = 0; i < 2; i++) A(torus(0.25), mat(0.01, 1.93 - i * 0.05, 0.4, 0, i * 1.57, 0, 0.028), RUST, IR);
    lantern(A, p, 0.01, 1.46, 0.4, 14, 8);
    for (let i = 0; i < 3; i++) boulder(A, R, R(-0.5, 0.1), 0.05, R(0, 0.3), R(0.08, 0.17));
  },
  webwall(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 125);
    web(on(A, mat(0, 1.4, 0.1, -0.16, R(-0.4, 0.4), 0)), R, R(0.75, 1.15));
    web(on(A, mat(R(-0.4, 0.4), 0.8, 0.22, -0.5, R(-0.4, 0.4), 0)), R, R(0.4, 0.7));
  },
  /** Marks cut into the rock by somebody who had been told to count something. */
  tally(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 127);
    A(rock(2), mat(0, 1.2, -0.2, 0.2, 0.4, 0, 0.72, 0.9, 0.3), '#4b4745', ST);
    for (let l = 0; l < 6; l++)
      for (let g = 0; g < 4; g++) {
        const x = -0.44 + g * 0.24,
          y = 1.72 - l * 0.17;
        if (R() < 0.12) continue;
        for (let i = 0; i < 4; i++) A(box(), mat(x + i * 0.034, y, 0.105, 0, 0, R(-0.12, 0.12), 0.009, 0.11, 0.012), '#b9b0a0', DK);
        A(box(), mat(x + 0.05, y, 0.108, 0, 0, 1.15, 0.01, 0.16, 0.012), '#b9b0a0', DK);
      }
  },
  /** One of the miners. He dug here until he died, and it does not seem to have occurred to him to stop. */
  digger(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 129),
      c = pick(R, ['#3f3a32', '#4a3f31', '#35332f']),
      b = pick(R, BONE),
      f = R() > 0.5 ? 1 : -1,
      B = on(A, mat(0, 0, 0.42, 0, PI + f * 0.35, 0));
    for (const s of [-1, 1]) {
      stick(B, s * 0.1, 0.84, 0, s * 0.15, 0.44, s * 0.16 + 0.05, 0.055, c, CL);
      stick(B, s * 0.15, 0.44, s * 0.16 + 0.05, s * 0.16, 0.05, s * 0.2 - 0.04, 0.022, b);
      B(box(), mat(s * 0.16, 0.04, s * 0.2 + 0.03, 0, 0, 0, 0.09, 0.07, 0.24), '#1f1813', CL);
    }
    B(
      loft(
        [
          [0.78, 0.15, 0.11],
          [0.95, 0.15, 0.1, 0, 0.03],
          [1.15, 0.17, 0.11, 0, 0.09],
          [1.33, 0.2, 0.12, 0, 0.13],
          [1.4, 0.08, 0.08, 0, 0.15],
        ],
        11,
      ),
      mat(),
      c,
      CL,
    );
    skull(B, mat(0, 1.4, 0.19, 0.35, 0, R(-0.2, 0.2), 1.05), b);
    B(sph(9, 5), mat(0, 1.53, 0.18, 0.3, 0, 0, 0.13, 0.07, 0.14), '#4b3a26', CL);
    B(cyl(1, 1, 6), mat(0, 1.59, 0.28, 0, 0, 0, 0.02, 0.07, 0.02), '#a89c78', CLAY);
    for (const s of [-1, 1]) {
      stick(B, s * 0.2, 1.31, 0.13, s * 0.21, 1.2, 0.42, 0.04, c, CL);
      stick(B, s * 0.21, 1.2, 0.42, s * 0.06, 1.36 + s * f * 0.1, 0.6, 0.016, b);
    }
    pickaxe(B, mat(0, 1.2, 0.56, 0.35, PI / 2, 0, 1.1));
    for (let i = 0; i < 9; i++) boulder(A, R, R(-0.6, 0.6), 0.05, R(0, 0.6), R(0.06, 0.17));
  },
  crystals(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 131),
      c = p.col || '#7a5cc8';
    for (let i = 0; i < 9; i++) {
      const a = R(-1.2, 1.2),
        s = R(0.4, 1);
      A(
        crystal(),
        mat(Math.sin(a) * 0.2 + R(-0.15, 0.15), -0.05, R(-0.1, 0.15), 0.5 * Math.cos(a) * s, 0, -a * 0.75, 0.12 * s, 1.35 * s, 0.12 * s),
        c,
        [0.1, 0.12, R(0.5, 1.2), 0],
      );
    }
    for (let i = 0; i < 6; i++) boulder(A, R, R(-0.5, 0.5), 0.06, R(0, 0.4), R(0.08, 0.2));
    lamp(p, 0, 0.8, 0.45, 8, 5.5, '#9a78ff', 0.1);
  },
  /** The rails that carried the ore out. `pts` are places on the line, in world coordinates. */
  rails(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 133),
      P = p.pts || [],
      y = (x, z) => p.fy(x, z) - p.fy(p.x, p.z) + 0.085;
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, az] = P[i],
        [bx, bz] = P[i + 1],
        dx = bx - ax,
        dz = bz - az,
        l = Math.hypot(dx, dz) || 1,
        nx = (-dz / l) * 0.3,
        nz = (dx / l) * 0.3,
        a = Math.atan2(dx, dz),
        n = 2;
      if (p.gap?.has(i)) continue;
      for (let k = 0; k < n; k++) {
        if (R() < 0.1) continue;
        const t = (k + 0.5) / n,
          x = ax + dx * t,
          z = az + dz * t;
        A(
          box(),
          mat(x - p.x, y(x, z) - 0.03, z - p.z, R(-0.03, 0.03), a + R(-0.1, 0.1), R(-0.03, 0.03), 0.92, 0.06, 0.13),
          pick(R, [PALE, LOG, '#4a3825']),
          WD,
        );
      }
      for (const s of [-1, 1])
        if (R() > 0.06)
          stick(
            A,
            ax + nx * s - p.x,
            y(ax, az) + 0.03,
            az + nz * s - p.z,
            bx + nx * s - p.x,
            y(bx, bz) + 0.03,
            bz + nz * s - p.z,
            0.03,
            '#84705f',
            [0.75, 0.42, 0, 0],
            4,
          );
    }
  },
  /** A full frame of timber across a gallery. */
  timberset(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 135),
      w = p.half || 1.35;
    for (const s of [-1, 1]) {
      log(A, s * w, -0.15, 0, s * (w - 0.14), 2.5, 0, 0.13, pick(R, [LOG, PALE]));
      log(A, s * (w - 0.1), 1.85, 0, s * (w - 0.62), 2.46, 0, 0.065, LOG);
      A(box(), mat(s * w, 0.06, 0, 0, R(0, 1), 0, 0.4, 0.14, 0.4), pick(R, ROCKY), ST);
    }
    log(A, -w - 0.12, 2.55, 0, w + 0.12, 2.55 + R(-0.07, 0.07), 0, 0.145, PALE);
    for (let i = 0; i < 5; i++)
      A(box(), mat(R(-w, w), 2.72, R(-0.06, 0.06), 0, R(-0.2, 0.2), R(-0.05, 0.05), R(0.5, 1.1), 0.05, 0.19), ROT, WD);
    if (p.lit) {
      const x = R(-0.4, 0.4);
      for (let i = 0; i < 5; i++) A(torus(0.25), mat(x, 2.38 - i * 0.055, 0, 0, (i % 2) * 1.57, 0, 0.03), RUST, IR);
      lantern(A, p, x, 1.74, 0, 15, 8.5);
    }
  },
  puddle(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 137);
    A(mound(Math.floor(R(0, 4))), mat(0, 0.06, 0, 0, R(0, 6), 0, R(0.25, 0.6), 0.012, R(0.2, 0.42)), '#2a221b', [0, 0.1, 0, 0]);
  },
  grit(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 139),
      k = R();
    if (k < 0.6) for (let i = 0; i < 7; i++) boulder(A, R, R(-0.4, 0.4), 0.05, R(-0.4, 0.4), R(0.03, 0.13));
    else if (k < 0.75)
      for (let i = 0; i < 4; i++)
        A(box(), mat(R(-0.2, 0.2), 0.07 + i * 0.02, R(-0.2, 0.2), 0, R(0, 6), 0, R(0.4, 0.8), 0.035, 0.12), pick(R, [ROT, LOG]), WD);
    else if (k < 0.88) {
      const c = pick(R, BONE);
      for (let i = 0; i < 5; i++) {
        const a = R(0, 6.28),
          x = R(-0.3, 0.3),
          z = R(-0.3, 0.3);
        stick(A, x, 0.07, z, x + Math.cos(a) * 0.2, 0.07, z + Math.sin(a) * 0.2, 0.015, c);
      }
    } else {
      A(sph(8, 5), mat(0, 0.1, 0, 0, 0, R(-0.5, 0.5), 0.13, 0.08, 0.14), '#4b3a26', CL);
      A(cyl(1, 1, 5), mat(0.05, 0.13, 0.12, 1, 0, 0, 0.018, 0.08, 0.018), '#a89c78', CLAY);
    }
  },
});

// ---- what stands on the floor -------------------------------------------------------------------------
Object.assign(CRYPT, {
  orecart(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 141),
      tip = p.v % 4 === 0,
      B = on(A, tip ? mat(0.1, 0.34, 0, 0, 0, 1.45) : mat(0, 0.06, 0));
    B(
      loft(
        [
          [0, 0.3, 0.44],
          [0.06, 0.32, 0.46],
          [0.5, 0.42, 0.6],
        ],
        4,
      )
        .clone()
        .rotateY(PI / 4),
      mat(0, 0.3, 0, 0, 0, 0, 1.28, 1, 1.28),
      '#4a4442',
      IR,
    );
    B(box(), mat(0, 0.3, 0, 0, 0, 0, 0.52, 0.08, 1.0), ROT, WD);
    for (const s of [-1, 1])
      for (const z of [-0.3, 0.3]) {
        B(cyl(1, 1, 14), mat(s * 0.3, 0.15, z, 0, 0, PI / 2, 0.15, 0.05, 0.15), '#3a3634', IR);
        B(torus(0.2), mat(s * 0.325, 0.15, z, 0, PI / 2, 0, 0.13), RUST, IR);
      }
    for (const z of [-0.61, 0.61]) B(box(), mat(0, 0.8, z, 0, 0, 0, 0.95, 0.06, 0.06), RUST, IR);
    for (const s of [-1, 1]) B(box(), mat(s * 0.46, 0.8, 0, 0, 0, 0, 0.05, 0.06, 1.25), RUST, IR);
    for (let i = 0; i < (tip ? 8 : 17); i++)
      boulder(
        A,
        R,
        tip ? -0.55 - R(0, 0.7) : R(-0.3, 0.3),
        tip ? 0.08 : 0.84 + R(0, 0.1),
        R(-0.45, 0.45),
        R(0.08, 0.17),
        i % 4 === 0 ? '#5a7fa8' : pick(R, ROCKY),
      );
    if (i4(p)) lantern(A, p, 0.3, tip ? 0.02 : 0.86, 0.5, 8, 5.5);
  },
  /** The pump that kept the river out. Its beam has rocked since before the abbey fell, and now it has stopped. */
  pump(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 143);
    A(box(), mat(0, 0.1, 0, 0, 0, 0, 2.8, 0.2, 1.7), pick(R, ROCKY), ST);
    for (const z of [-0.42, 0.42]) {
      log(A, -0.55, 0.1, z, 0, 2.3, z * 0.5, 0.11, PALE);
      log(A, 0.55, 0.1, z, 0, 2.3, z * 0.5, 0.11, PALE);
      log(A, -0.34, 0.95, z * 0.8, 0.34, 0.95, z * 0.8, 0.07);
    }
    A(cyl(1, 1, 10), mat(0, 2.3, 0, PI / 2, 0, 0, 0.1, 0.8, 0.1), RUST, IR);
    const B = on(A, mat(0, 2.38, 0, 0, 0, -0.2));
    B(box(), mat(0, 0, 0, 0, 0, 0, 3.0, 0.26, 0.22), LOG, WD);
    for (const x of [-1.3, -0.6, 0.6, 1.3]) B(box(), mat(x, 0, 0, 0, 0, 0, 0.1, 0.3, 0.26), RUST, IR);
    A(cyl(1, 1, 8), mat(-1.32, 1.85, 0, 0, 0, 0, 0.03, 1.6, 0.03), '#5a544e', IR);
    A(cyl(1, 1.05, 14), mat(-1.32, 0.68, 0, 0, 0, 0, 0.3, 1.0, 0.3), '#4b4440', IR);
    for (const y of [0.25, 0.7, 1.15]) A(torus(0.12), mat(-1.32, y, 0, PI / 2, 0, 0, 0.31), RUST, IR);
    A(cyl(1, 1, 10), mat(-1.32, 0.45, 0.55, PI / 2, 0, 0, 0.11, 0.6, 0.11), RUST, IR);
    A(mound(2), mat(-1.32, 0.2, 1.0, 0, 0, 0, 0.5, 0.012, 0.3), '#0c1516', WET);
    for (let i = 0; i < 9; i++) A(torus(0.28), mat(1.33, 1.95 - i * 0.1, 0, 0, (i % 2) * 1.57, 0, 0.055), RUST, IR);
    A(box(), mat(1.33, 0.85, 0, 0, 0, 0, 0.5, 0.4, 0.5), '#3c3936', IR);
    lantern(A, p, 0.5, 0.22, 0.72, 13, 7.5);
  },
  /** The shaft, with its windlass. Something at the bottom of it still has hold of the rope. */
  hoist(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 145);
    for (let i = 0; i < 4; i++) {
      const B = on(A, mat(0, 0, 0, 0, (i * PI) / 2, 0));
      B(box(), mat(0, 0.16, 0.92, 0, 0, 0, 2.05, 0.3, 0.22), i % 2 ? LOG : PALE, WD);
    }
    A(box(), mat(0, 0.1, 0, 0, 0, 0, 1.72, 0.06, 1.72), '#020303', DK);
    A(box(), mat(0, 0.135, -0.72, 0, 0, 0, 1.7, 0.01, 0.3), '#0c0d0e', DK);
    for (const s of [-1, 1]) {
      for (const z of [-0.75, 0.75]) log(A, s * 0.98, 0.1, z, s * 0.95, 2.75, z * 0.12, 0.09, PALE);
    }
    A(cyl(1, 1, 10), mat(0, 2.5, 0, 0, 0, PI / 2, 0.13, 2.1, 0.13), LOG, WD);
    for (let i = 0; i < 9; i++) A(torus(0.2), mat(-0.3 + i * 0.075, 2.5, 0, 0, PI / 2, 0, 0.15), '#75664a', CL);
    A(cyl(1, 1, 5), mat(0.04, 1.3, 0.14, 0, 0, 0, 0.022, 2.4, 0.022), '#75664a', CL);
    for (const s of [0, 1, 2]) stick(A, 1.12, 2.5, 0, 1.12, 2.5 + Math.cos(s * 2.09) * 0.45, Math.sin(s * 2.09) * 0.45, 0.03, RUST, IR);
    const B = on(A, mat(0.98, 0.02, 1.3));
    B(
      loft(
        [
          [0, 0.2, 0.2],
          [0.42, 0.27, 0.27],
        ],
        11,
      ),
      mat(),
      ROT,
      WD,
    );
    for (const y of [0.08, 0.34]) B(torus(0.06), mat(0, y, 0, PI / 2, 0, 0, 0.215 + y * 0.13), RUST, IR);
    lantern(A, p, -0.98, 0.32, 0.85, 13, 7.5);
  },
  /** A bunk of rough planks, three beds high. */
  bunk(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 147);
    for (const x of [-0.92, 0.92]) for (const z of [-0.38, 0.38]) log(A, x, 0, z, x + R(-0.02, 0.02), 1.95, z, 0.05);
    for (let j = 0; j < 3; j++) {
      const y = 0.26 + j * 0.62,
        fall = j === 2 && p.v % 3 === 0;
      A(box(), mat(0, fall ? y - 0.2 : y, 0, 0, 0, fall ? 0.24 : R(-0.02, 0.02), 1.84, 0.06, 0.76), ROT, WD);
      if (R() > 0.25 && !fall) {
        A(sph(9, 5), mat(R(-0.15, 0.15), y + 0.06, 0, 0, 0, 0, 0.75, 0.06, 0.32), pick(R, ['#443c2e', '#38352c', '#4d4332']), CL);
        A(sph(7, 5), mat(-0.7, y + 0.1, 0, 0, 0, 0, 0.15, 0.06, 0.22), '#5a5140', CL);
      }
    }
    if (R() > 0.5) {
      A(box(), mat(0.6, 0.1, 0.62, 0, 0.3, 0, 0.22, 0.16, 0.1), '#211913', CL);
      A(box(), mat(0.32, 0.1, 0.66, 0, -0.2, 0, 0.22, 0.16, 0.1), '#211913', CL);
    }
  },
  toolbench(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 149);
    for (const s of [-1, 1]) for (const z of [-0.28, 0.28]) log(A, s * 0.82, 0, z, s * 0.8, 0.8, z, 0.055);
    A(box(), mat(0, 0.84, 0, 0, 0, 0, 1.9, 0.08, 0.8), BOARD, WD);
    pickaxe(A, mat(-0.6, 0.91, 0.1, -1.56, 0.4, 0, 0.8));
    A(box(), mat(0.1, 0.96, -0.1, 0, 0.3, 0, 0.2, 0.16, 0.12), '#55524e', IR);
    A(cyl(1, 1, 6), mat(0.1, 1.08, 0.1, 1.3, 0.3, 0, 0.016, 0.4, 0.016), PALE, WD);
    for (let i = 0; i < 5; i++) boulder(A, R, R(0.3, 0.8), 0.93, R(-0.25, 0.25), R(0.04, 0.09), i % 2 ? '#5a7fa8' : '#6c5a3e');
    A(box(), mat(-0.1, 0.885, 0.2, 0, -0.2, 0, 0.5, 0.008, 0.32), '#a3967a', CL);
    lantern(A, p, 0.72, 0.9, -0.22, 11, 6.5);
  },
  /** Ore that was dug, broken, washed, and then left. */
  orepile(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 151);
    A(mound(2), mat(0, 0, 0, 0, R(0, 6), 0, 0.85, 0.42, 0.7), '#3a3633', DIRT);
    for (let i = 0; i < 38; i++) {
      const a = R(0, 6.28),
        q = Math.sqrt(R());
      boulder(
        A,
        R,
        Math.cos(a) * q * 0.9,
        0.44 * (1 - q * q) + 0.05,
        Math.sin(a) * q * 0.72,
        R(0.07, 0.17),
        i % 6 === 0 ? '#5a7fa8' : i % 5 === 0 ? '#7a6038' : pick(R, ROCKY),
      );
    }
    if (R() > 0.4) shovel(A, mat(0.2, 0.3, 0.1, -0.3, 1, 0.25));
  },
  sluice(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 153);
    for (const x of [-1.2, 0, 1.2]) for (const z of [-0.25, 0.25]) log(A, x, 0, z, x, 0.62 - x * 0.12, z, 0.045);
    const B = on(A, mat(0, 0.66, 0, 0, 0, -0.12));
    B(box(), mat(0, 0, 0, 0, 0, 0, 2.8, 0.05, 0.56), LOG, WD);
    for (const z of [-0.28, 0.28]) B(box(), mat(0, 0.1, z, 0, 0, 0, 2.8, 0.22, 0.05), PALE, WD);
    B(box(), mat(0, 0.08, 0, 0, 0, 0, 2.76, 0.01, 0.5), '#13201f', WET);
    for (let i = 0; i < 6; i++) B(box(), mat(-1.2 + i * 0.45, 0.07, 0, 0, 0, 0, 0.04, 0.07, 0.5), ROT, WD);
    A(mound(1), mat(1.55, 0, 0, 0, 0, 0, 0.42, 0.02, 0.4), '#0c1516', WET);
    for (let i = 0; i < 7; i++) boulder(A, R, 1.3 + R(-0.2, 0.3), 0.06, R(-0.3, 0.3), R(0.05, 0.12), i % 3 ? pick(R, ROCKY) : '#5a7fa8');
  },
  timberpile(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 155);
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 4 - r; i++)
        log(
          A,
          -0.92 + R(-0.06, 0.06),
          0.12 + r * 0.2,
          -0.33 + i * 0.22 + r * 0.11,
          0.92 + R(-0.06, 0.06),
          0.12 + r * 0.2,
          -0.33 + i * 0.22 + r * 0.11,
          0.11,
          pick(R, [LOG, PALE, ROT]),
        );
    for (const x of [-0.6, 0.6]) A(torus(0.03), mat(x, 0.3, 0, 0, PI / 2, 0, 0.42, 0.3, 0.42), '#75664a', CL);
  },
  /** A place in the rock where the miners used to stop and ask for something. */
  minershrine(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 157);
    for (let i = 0; i < 9; i++) boulder(A, R, R(-0.75, 0.75), 0.15, R(-0.35, 0.3), R(0.2, 0.33));
    A(box(), mat(0, 0.52, 0, 0, 0, 0, 1.3, 0.1, 0.6), PALE, WD);
    for (const s of [-1, 1]) A(box(), mat(s * 0.32, 0.95, -0.18, 0, 0, 0, 0.05, 0.8, 0.3), LOG, WD);
    for (const s of [-1, 1]) A(box(), mat(s * 0.2, 1.42, -0.16, 0, 0, s * -0.7, 0.56, 0.05, 0.42), ROT, WD);
    A(box(), mat(0, 0.95, -0.32, 0, 0, 0, 0.62, 0.8, 0.04), ROT, WD);
    A(
      loft(
        [
          [0.57, 0.12, 0.1],
          [0.8, 0.09, 0.08],
          [1.02, 0.11, 0.07],
          [1.08, 0.04, 0.04],
        ],
        9,
      ),
      mat(0, 0, -0.12),
      '#8a8172',
      ST,
    );
    A(sph(8, 6), mat(0, 1.14, -0.11, 0.2, 0, 0, 0.06, 0.07, 0.065), '#8a8172', ST);
    for (let i = 0; i < 9; i++) candle(A, R(-0.55, 0.55), 0.57, R(0.05, 0.24), R(0.04, 0.2), R() > 0.25);
    for (let i = 0; i < 3; i++)
      A(sph(9, 5), mat(-0.7 + i * 0.7, 0.08, 0.62 + R(-0.06, 0.06), 0, R(0, 6), 0.2, 0.14, 0.08, 0.15), '#4b3a26', CL);
    lamp(p, 0, 1.0, 0.4, 13, 7);
  },
  cavecollapse(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 159);
    A(mound(3), mat(-0.5, 0, -0.5, 0, 0.4, 0, 1.3, 1.5, 1.25), '#322d29', DIRT);
    for (let i = 0; i < 46; i++) {
      const x = R(-1.45, 1.45),
        z = R(-1.45, 1.45),
        d = Math.max(0, 1 - Math.hypot(x + 0.7, z + 0.7) / 2.2);
      boulder(A, R, x, d * 1.45 + 0.1, z, R(0.12, 0.36) * (0.6 + d));
    }
    for (let i = 0; i < 4; i++)
      log(A, R(-1.3, 0.4), R(0.2, 0.8), R(-1, 0.2), R(-0.6, 1.4), R(0.2, 1.7), R(-0.2, 1.3), 0.1, pick(R, [LOG, PALE]));
    stick(A, 0.82, 0.1, 0.95, 1.02, 0.55, 0.82, 0.03, BONE[1]);
    for (let i = 0; i < 4; i++) stick(A, 1.02, 0.55, 0.82, 1.03 + i * 0.03, 0.68, 0.78 + i * 0.035, 0.008, BONE[1]);
  },
  // ---- the gnolls ----
  campfire(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 161);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283;
      boulder(A, R, Math.sin(a) * 0.62, 0.08, Math.cos(a) * 0.62, 0.15);
    }
    A(sph(9, 4), mat(0, 0.03, 0, 0, 0, 0, 0.55, 0.06, 0.55), '#120e0b', DIRT);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257;
      log(A, Math.sin(a) * 0.42, 0.08, Math.cos(a) * 0.42, 0, 0.3, 0, 0.05, '#1d1511');
    }
    for (let i = 0; i < 9; i++)
      A(
        rock(i % 5),
        mat(Math.sin(i * 2.4) * 0.26, 0.09, Math.cos(i * 2.4) * 0.26, i, i, 0, 0.08),
        i % 2 ? '#ff6a22' : '#2a1410',
        GL(i % 2 ? 1.8 : 0.2),
      );
    for (const s of [-1, 1]) {
      log(A, s * 0.82, 0, -0.12, s * 0.78, 1.05, 0.04, 0.035);
      log(A, s * 0.82, 0, 0.14, s * 0.78, 1.05, -0.02, 0.035);
    }
    log(A, -0.95, 1.0, 0, 0.95, 1.0, 0, 0.03, PALE);
    A(
      loft(
        [
          [-0.42, 0.05, 0.05],
          [-0.25, 0.15, 0.13],
          [0.1, 0.17, 0.15],
          [0.32, 0.11, 0.1],
          [0.45, 0.04, 0.04],
        ],
        9,
      ),
      mat(0, 0.98, 0, 0, 0, PI / 2),
      '#5a2c1a',
      [0, 0.5, 0, 4],
    );
    for (const s of [-1, 1]) stick(A, s * 0.22, 0.95, 0, s * 0.3, 0.68, 0.08, 0.03, '#4a2416', CL);
    lamp(p, 0, 0.75, 0.25, 24, 10, '#ff8a3a', 0.9);
    flame(p, 0, 0.22, 0, 2.0);
    smoke(p, 0, 1.4, 0);
  },
  hidetent(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 163),
      n = 7,
      H = 1.9,
      P = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + 0.45,
        x = Math.sin(a) * 0.98,
        z = Math.cos(a) * 0.98;
      P.push([x, z]);
      log(A, x, 0, z, -x * 0.16, H + 0.3, -z * 0.16, 0.035, PALE);
    }
    for (let i = 0; i < n; i++) {
      if (i === 6) continue;
      const [ax, az] = P[i],
        [bx, bz] = P[(i + 1) % n],
        g = new THREE.BufferGeometry(),
        r = 4,
        v = [],
        x = [];
      for (let j = 0; j <= r; j++)
        for (let k = 0; k <= 2; k++) {
          const t = j / r,
            s = 1 - t * 0.97,
            sag = Math.sin((k / 2) * PI) * 0.07 * s,
            X = (ax + ((bx - ax) * k) / 2) * s,
            Z = (az + ((bz - az) * k) / 2) * s,
            l = Math.hypot(X, Z) || 1;
          v.push(X - (X / l) * sag, t * H + 0.02, Z - (Z / l) * sag);
        }
      for (let j = 0; j < r; j++)
        for (let k = 0; k < 2; k++) {
          const a = j * 3 + k;
          x.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a, a + 3, a + 1, a + 1, a + 3, a + 4);
        }
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2));
      g.setIndex(x);
      g.computeVertexNormals();
      A(g, mat(), HIDE[(i + p.v) % 4], CL);
    }
    A(sph(9, 4), mat(0, 0.04, 0.1, 0, 0, 0, 0.7, 0.06, 0.6), '#3a2c1e', CL);
    skull(A, mat(0, 1.25, 0.62, -0.2, 0.1, 0, 1.4), BONE[1]);
  },
  /** Set up wherever the pack has decided that it lives. */
  totem(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 165);
    log(A, 0, -0.1, 0, 0.05, 2.5, 0, 0.075, PALE);
    for (let i = 0; i < 4; i++) {
      skull(A, mat(0.03 * i, 0.85 + i * 0.33, 0.07, 0.1, R(-0.3, 0.3), R(-0.2, 0.2), 1.35), pick(R, BONE));
      if (i % 2) for (const s of [-1, 1]) stick(A, 0, 1.0 + i * 0.33, 0, s * 0.4, 1.12 + i * 0.33, 0.05, 0.02, BONE[0]);
    }
    const S = on(A, mat(0.05, 2.45, 0.05));
    S(
      loft(
        [
          [0, 0.1, 0.12],
          [0.12, 0.13, 0.16],
          [0.24, 0.08, 0.12],
        ],
        9,
      ),
      mat(),
      BONE[2],
      BN,
    );
    S(
      loft(
        [
          [0, 0.075, 0.07],
          [0.3, 0.045, 0.04],
        ],
        8,
      ),
      mat(0, 0.06, 0.08, 1.45, 0, 0),
      BONE[2],
      BN,
    );
    for (const s of [-1, 1]) {
      stick(S, s * 0.1, 0.18, 0, s * 0.34, 0.3, 0, 0.03, BONE[0]);
      stick(S, s * 0.34, 0.3, 0, s * 0.4, 0.56, 0.05, 0.018, BONE[0]);
    }
    for (let i = 0; i < 5; i++) {
      const x = -0.28 + i * 0.14;
      stick(A, x, 1.95, 0.04, x + R(-0.04, 0.04), 1.95 - R(0.25, 0.5), 0.1, 0.02, pick(R, ['#6a1d14', '#3c2c1c', '#7a5a2a']), CL);
    }
    stick(A, -0.38, 1.95, 0.04, 0.42, 1.98, 0.04, 0.028, PALE, WD);
    for (let i = 0; i < 5; i++) boulder(A, R, R(-0.3, 0.3), 0.06, R(-0.3, 0.3), R(0.1, 0.2));
  },
  bonecage(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 167);
    for (const y of [0.06, 1.5])
      for (const [a, b, c, d] of [
        [-0.42, -0.42, 0.42, -0.42],
        [0.42, -0.42, 0.42, 0.42],
        [0.42, 0.42, -0.42, 0.42],
        [-0.42, 0.42, -0.42, -0.42],
      ])
        log(A, a, y, b, c, y, d, 0.04);
    for (let i = 0; i < 5; i++)
      for (const [x, z] of [
        [-0.42 + i * 0.21, -0.42],
        [-0.42 + i * 0.21, 0.42],
        [-0.42, -0.42 + i * 0.21],
        [0.42, -0.42 + i * 0.21],
      ])
        stick(A, x, 0.05, z, x, 1.5, z, 0.022, PALE, WD);
    const c = pick(R, BONE);
    skull(A, mat(0.12, 0.5, -0.15, 0.5, 0.5, 0.3, 1.05), c);
    stick(A, 0.05, 0.08, -0.1, 0.1, 0.52, -0.14, 0.025, c);
    for (let i = 0; i < 4; i++) A(torus(0.1, 5), mat(0.07, 0.22 + i * 0.07, -0.11, PI / 2, 0, 2, 0.11, 0.09, 0.1), c, BN);
    for (const s of [-1, 1]) {
      stick(A, s * 0.1, 0.08, -0.05, s * 0.16, 0.34, 0.15, 0.02, c);
      stick(A, s * 0.16, 0.34, 0.15, s * 0.12, 0.05, 0.28, 0.018, c);
    }
  },
  furthrone(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 169);
    for (let i = 0; i < 9; i++) boulder(A, R, R(-0.8, 0.8), 0.16, R(-0.35, 0.3), R(0.24, 0.4));
    A(sph(11, 6), mat(0, 0.5, 0.02, 0, 0, 0, 0.72, 0.16, 0.5), HIDE[2], CL);
    A(sph(11, 6), mat(0, 1.0, -0.34, -0.2, 0, 0, 0.66, 0.62, 0.16), HIDE[1], CL);
    for (const s of [-1, 1]) {
      log(A, s * 0.62, 0.1, -0.36, s * 0.82, 1.9, -0.5, 0.06, PALE);
      skull(A, mat(s * 0.82, 1.86, -0.48, 0, s * -0.2, 0, 1.5), BONE[2]);
      for (let i = 0; i < 4; i++)
        stick(A, s * (0.66 + i * 0.04), 0.7 + i * 0.3, -0.4, s * (1.0 + i * 0.02), 0.95 + i * 0.3, -0.32, 0.025, BONE[i % 3]);
    }
    for (let i = 0; i < 8; i++) A(cone(5), mat(R(-0.6, 0.6), 0.62, 0.35, 1.9, 0, R(-0.6, 0.6), 0.035, 0.22, 0.035), HIDE[i % 4], CL);
    lamp(p, 0, 1.2, 0.6, 5, 5, '#ff9a50', 0.4);
  },
  midden(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 171);
    A(mound(1), mat(0, 0, 0, 0, 0, 0, 0.5, 0.2, 0.45), '#2c241c', DIRT);
    for (let i = 0; i < 26; i++) {
      const a = R(0, 6.28),
        q = R(0, 0.5),
        b = R(0, 6.28),
        L = R(0.1, 0.28),
        y = 0.2 * (1 - q * q * 3) + 0.04;
      stick(
        A,
        Math.cos(a) * q,
        y,
        Math.sin(a) * q,
        Math.cos(a) * q + Math.cos(b) * L,
        y + R(0, 0.08),
        Math.sin(a) * q + Math.sin(b) * L,
        R(0.014, 0.026),
        pick(R, BONE),
      );
    }
    for (let i = 0; i < 3; i++) skull(A, mat(R(-0.3, 0.3), 0.14, R(-0.3, 0.3), R(-0.4, 0.4), R(0, 6), R(-0.5, 0.5), 1.15), pick(R, BONE));
  },
  // ---- the spiders ----
  /** Somebody, wound up for later. */
  cocoon(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 173),
      T = on(A, mat(0, 0, 0, R(-0.12, 0.12), R(0, 6), R(-0.12, 0.12)));
    T(
      loft(
        [
          [0, 0.1, 0.1],
          [0.2, 0.2, 0.18],
          [0.7, 0.25, 0.21],
          [1.15, 0.29, 0.2],
          [1.35, 0.15, 0.14],
          [1.55, 0.13, 0.14],
          [1.68, 0.04, 0.04],
        ],
        11,
      ),
      mat(),
      '#8c887b',
      CL,
    );
    for (let i = 0; i < 15; i++)
      T(
        torus(0.045),
        mat(
          0,
          0.15 + i * 0.1,
          0,
          PI / 2 + R(-0.4, 0.4),
          R(-0.4, 0.4),
          0,
          0.24 - Math.abs(i - 8) * 0.011,
          0.21 - Math.abs(i - 8) * 0.01,
          0.26,
        ),
        SILK,
        CL,
      );
    if (R() > 0.45) {
      skull(T, mat(0, 1.4, 0.06, 0.15, 0, 0.1, 1.0), BONE[1]);
      stick(T, 0.22, 1.0, 0.1, 0.34, 0.8, 0.28, 0.018, BONE[1]);
    }
    for (let i = 0; i < 7; i++) {
      const a = R(0, 6.28);
      stick(A, 0, R(0.6, 1.5), 0, Math.cos(a) * 0.75, 0, Math.sin(a) * 0.75, 0.006, SILK, CL, 3);
    }
  },
  eggs(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 175);
    for (let i = 0; i < 13; i++) {
      const a = R(0, 6.28),
        q = Math.sqrt(R()) * 0.42,
        s = R(0.09, 0.17);
      A(
        sph(9, 7),
        mat(Math.cos(a) * q, s * 0.8 + (q < 0.2 ? 0.14 : 0), Math.sin(a) * q, 0, 0, 0, s, s * 1.2, s),
        '#8f8768',
        [0, 0.28, 0.06, 0],
      );
    }
    web(on(A, mat(0, 0.05, 0, -PI / 2, 0, 0)), R, 0.7);
    lamp(p, 0, 0.7, 0, 1.6, 3, '#d8d090', 0.15);
  },
  floorweb(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 177);
    web(on(A, mat(0, 0.1, 0, -PI / 2, 0, 0)), R, R(0.7, 1.2));
  },
  // ---- the Deep Cut ----
  geode(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 179),
      c = p.v % 3 ? '#7a5cc8' : '#4f7fd0';
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283;
      boulder(A, R, Math.sin(a) * 0.6, 0.12, Math.cos(a) * 0.55, 0.26);
    }
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4,
        q = Math.sqrt(i / 17),
        s = 1.15 - q * 0.6;
      A(
        crystal(),
        mat(
          Math.sin(a) * q * 0.5,
          0,
          Math.cos(a) * q * 0.5,
          Math.cos(a) * q * 0.75,
          0,
          -Math.sin(a) * q * 0.75,
          0.13 * s,
          R(1.1, 1.7) * s,
          0.13 * s,
        ),
        i % 4 ? c : '#c4b4ff',
        [0.1, 0.1, R(0.6, 1.5), 0],
      );
    }
    lamp(p, 0, 1.1, 0.3, 14, 8, p.v % 3 ? '#a080ff' : '#78a8ff', 0.1);
  },
  /** Whatever this was, there was a great deal of it. */
  carcass(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 181),
      c = pick(R, BONE);
    for (let i = 0; i < 11; i++)
      A(sph(7, 5), mat(-1.15 + i * 0.23, 0.3 + Math.sin((i / 10) * PI) * 0.42, 0, 0, 0, 0, 0.09, 0.11, 0.1), c, BN);
    for (let i = 0; i < 7; i++) {
      const x = -0.7 + i * 0.23,
        y = 0.42 + Math.sin(((i + 2) / 10) * PI) * 0.36,
        k = 1 - Math.abs(i - 3) * 0.1;
      for (const s of [-1, 1]) {
        let X = x,
          Y = y,
          Z = 0;
        for (let j = 1; j < 5; j++) {
          const t = j / 4,
            nX = x + t * 0.1,
            nY = y * (1 - t * t) + 0.05,
            nZ = s * Math.sin(t * 2.2) * 0.68 * k;
          if (R() > 0.05) stick(A, X, Y, Z, nX, nY, nZ, 0.034 - j * 0.004, c);
          X = nX;
          Y = nY;
          Z = nZ;
        }
      }
    }
    const H = on(A, mat(1.35, 0.14, 0.1, 0, 1.3, 0.2));
    H(
      loft(
        [
          [-0.2, 0.1, 0.1],
          [0, 0.2, 0.19],
          [0.25, 0.16, 0.12],
          [0.5, 0.09, 0.07],
        ],
        9,
      ),
      mat(0, 0.1, 0, PI / 2, 0, 0),
      c,
      BN,
    );
    for (const s of [-1, 1]) {
      H(sph(6, 4), mat(s * 0.11, 0.17, 0.14, 0, 0, 0, 0.05), '#0a0806', DK);
      stick(H, s * 0.14, 0.2, -0.1, s * 0.42, 0.42, -0.2, 0.04, BONE[0]);
    }
    A(sph(10, 4), mat(0, 0.03, 0, 0, 0, 0, 1.0, 0.03, 0.6), '#2a100b', [0, 0.35, 0, 0]);
    for (let i = 0; i < 7; i++) stick(A, R(-1, 1), 0.05, R(-0.8, 0.8), R(-1, 1), 0.06, R(-0.8, 0.8), 0.02, pick(R, BONE));
  },
  /** The things he keeps, hung up out of the wet. */
  gibbet(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 183);
    log(A, 0, -0.1, 0, 0.06, 2.7, 0, 0.1, PALE);
    log(A, -0.1, 2.6, 0, 0.95, 2.68, 0, 0.075);
    log(A, 0.05, 2.05, 0, 0.55, 2.6, 0, 0.05);
    for (let i = 0; i < 5; i++) A(torus(0.25), mat(0.8, 2.52 - i * 0.06, 0, 0, (i % 2) * 1.57, 0, 0.034), RUST, IR);
    const T = on(A, mat(0.8, 2.18, 0, PI, R(0, 6), 0));
    const c = pick(R, BONE);
    T(
      loft(
        [
          [0.2, 0.12, 0.09],
          [0.5, 0.17, 0.11],
          [0.8, 0.2, 0.12],
          [0.92, 0.08, 0.07],
        ],
        9,
      ),
      mat(),
      '#3c3027',
      CL,
    );
    for (const s of [-1, 1]) {
      stick(T, s * 0.05, 0, 0, s * 0.09, 0.25, 0, 0.05, '#2f261f', CL);
      stick(T, s * 0.19, 0.8, 0, s * 0.26, 1.3, 0.06, 0.03, '#3c3027', CL);
      stick(T, s * 0.26, 1.3, 0.06, s * 0.24, 1.5, 0.1, 0.014, c);
    }
    skull(T, mat(0, 0.92, 0.02, -0.3, 0, 0, 1.05), c);
    A(sph(8, 4), mat(0.8, 0.03, 0, 0, 0, 0, 0.3, 0.02, 0.26), '#2a100b', [0, 0.3, 0, 0]);
  },
  minersrow(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 185);
    for (let i = 0; i < 3; i++) {
      const x = -0.62 + i * 0.62;
      A(box(), mat(x, 0.13, 0, 0, R(-0.04, 0.04), 0, 0.46, 0.22, 1.5), pick(R, ROCKY), ST);
      A(sph(9, 5), mat(x, 0.29, -0.55, 0, 0, 0, 0.14, 0.08, 0.15), '#4b3a26', CL);
      pickaxe(A, mat(x + 0.1, 0.3, 0.5, -1.56, R(-0.2, 0.2), 0, 0.9));
    }
  },
});
const i4 = p => p.v % 5 === 2;

// ---- where everything goes -----------------------------------------------------------------------------
const Z = {
  mine: [
    ['shore', 2, 5],
    ['none', 1, 4],
    ['buttress', 1, 2.6],
    ['scree', 1, 2],
    ['trickle', 1, 1.6],
    ['tools', 1, 0.6],
    ['vein', 2, 1],
    ['spikelamp', 1, 0.75],
  ],
  nest: [
    ['webwall', 1, 6],
    ['scree', 1, 2],
    ['buttress', 1, 2],
  ],
  camp: [
    ['none', 1, 2],
    ['buttress', 1, 3],
    ['shore', 2, 2],
    ['scree', 1, 2],
  ],
  deep: [
    ['none', 1, 4],
    ['buttress', 1, 4],
    ['scree', 1, 2.6],
    ['digger', 1, 1.1],
    ['tally', 1, 0.9],
    ['crystals', 1, 1.5],
    ['vein', 2, 1.5, { col: '#8a6ae0', lit: '#a080ff', glow: 1 }],
    ['shore', 2, 0.8],
    ['spikelamp', 1, 0.3],
  ],
  lair: [
    ['none', 1, 2],
    ['buttress', 1, 4],
    ['crystals', 1, 1.6],
    ['scree', 1, 2],
  ],
};
/** Evens out a gallery that was dug one square at a time into a line that a cart could follow. */
const smoothed = P => {
  let L = P.map(([x, z]) => [x + 0.5, z + 0.5]);
  for (let k = 0; k < 7; k++)
    L = L.map((q, i) =>
      i && i < L.length - 1 ? [(L[i - 1][0] + q[0] * 2 + L[i + 1][0]) / 4, (L[i - 1][1] + q[1] * 2 + L[i + 1][1]) / 4] : q,
    );
  return L.filter((q, i) => i % 2 === 0 || i === L.length - 1);
};
export const lines = m => (m.paths || []).map(smoothed);
export function dressMine(m, deep) {
  const props = [],
    drips = [],
    shut = new Set(),
    solid = (x, z) => m.g(x, z) === 0,
    walk = (x, z) => m.g(x, z) === 1 || m.g(x, z) === 2,
    room = (x, z) => m.rooms.find(o => Math.hypot(x + 0.5 - o.cx, z + 0.5 - o.cz) < o.rad + 1);
  for (const p of m.props)
    if (p.k !== 'support')
      for (const [x, z] of p.cells || [[Math.floor(p.x), Math.floor(p.z)]]) {
        shut.add(x + ',' + z);
        if (p.k === 'stairsUp') for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) shut.add(x + a + ',' + (z + b));
      }
  for (const n of m.npcs || []) shut.add(Math.floor(n.x) + ',' + Math.floor(n.z));
  const busy = (x, z) => shut.has(Math.floor(x) + ',' + Math.floor(z));
  // The line, broken wherever something has since been put down on it, and in the Deep Cut only here and there.
  lines(m).forEach((L, k) => {
    if (deep && k % 3) return;
    const n = 7;
    for (let i = 0; i < L.length - 1; i += n) {
      const pts = L.slice(i, i + n + 1);
      if (pts.length < 2) continue;
      const gap = new Set();
      pts.forEach(([x, z], j) => {
        if (busy(x, z) || !walk(Math.floor(x), Math.floor(z)) || (deep && seeded((x * 2) | 0, (z * 2) | 0, 8)() < 0.25)) {
          gap.add(j);
          gap.add(j - 1);
        }
      });
      props.push({ k: 'rails', x: pts[0][0], z: pts[0][1], rot: 0, pts, gap });
    }
  });
  lines(m).forEach((L, k) => {
    for (let i = 4; i < L.length - 3; i += 6) {
      const [x, z] = L[i],
        [ax, az] = L[i - 1],
        [bx, bz] = L[i + 1],
        a = Math.atan2(bx - ax, bz - az),
        nx = Math.cos(a),
        nz = -Math.sin(a);
      let w = 0;
      for (let q = 0.8; q < 2.6 && !w; q += 0.1)
        if (solid(Math.floor(x + nx * q), Math.floor(z + nz * q)) && solid(Math.floor(x - nx * q), Math.floor(z - nz * q))) w = q;
      if (w && !busy(x, z) && !(deep && (i / 6 + k) % 2 > 0.9))
        props.push({
          k: 'timberset',
          x,
          z,
          rot: a,
          half: Math.max(1.05, w - 0.12),
          lit: seeded((x * 3) | 0, (z * 3) | 0, 4)() < (deep ? 0.3 : 0.6),
        });
    }
  });
  for (const [dx, dz] of [
    [0, 1],
    [1, 0],
  ])
    for (let a = 1; a < (dz ? m.h : m.w) - 1; a++) {
      let run = [];
      const flush = () => {
        let i = 0;
        if (run.length) {
          const [x0, z0] = run[0],
            R = seeded(x0, z0, dx + 5);
          while (i < run.length) {
            const o = room(run[i][0] + dx, run[i][1] + dz),
              z = Z[o?.use] ? o.use : deep ? 'deep' : 'mine',
              L = Z[z].filter(q => q[1] <= run.length - i);
            let t = R(
                0,
                L.reduce((s, q) => s + q[2], 0),
              ),
              q = L[0];
            for (const e of L) {
              t -= e[2];
              if (t <= 0) {
                q = e;
                break;
              }
            }
            if (q[0] !== 'none') {
              const [x, zz] = run[i];
              props.push({
                k: q[0],
                w: q[1],
                x: dz ? x + q[1] / 2 : x + 0.92,
                z: dz ? zz + 0.92 : zz + q[1] / 2,
                rot: dz ? 0 : PI / 2,
                ...q[3],
              });
            }
            i += q[1];
          }
        }
        run = [];
      };
      for (let b = 1; b < (dz ? m.w : m.h) - 1; b++) {
        const x = dz ? b : a,
          z = dz ? a : b;
        if (solid(x, z) && walk(x + dx, z + dz) && solid(x - dx, z - dz) && !shut.has(x + dx + ',' + (z + dz))) run.push([x, z]);
        else flush();
      }
      flush();
    }
  for (let z = 2; z < m.h - 2; z++)
    for (let x = 2; x < m.w - 2; x++) {
      if (!walk(x, z)) continue;
      const R = seeded(x, z, 171),
        dry = m.g(x, z) === 1,
        edge = solid(x, z - 1) || solid(x - 1, z);
      if (R() < (dry ? (deep ? 0.006 : 0.03) : 0.06)) drips.push({ x: x + 0.5, z: z + 0.5, t: R(0, 3) });
      if (!dry || busy(x, z)) continue;
      const k = R();
      if (k < (edge ? 0.16 : 0.035))
        props.push({
          k: 'grit',
          x: x + R(0.3, 0.7),
          z: z + R(0.3, 0.7),
          rot: R(0, 6.28),
        });
      else if (!deep && k > 0.978) props.push({ k: 'puddle', x: x + 0.5, z: z + 0.5, rot: 0 });
    }
  return { skip: new Set(), props, drips };
}

/** Furnishes a new cave. Given the placing tools of `furnish`; a chamber here is round, so its walls have to be looked for. */
export const mine =
  deep =>
  ({ r, m, put, heap, some, more, centre }) => {
    const flat = { block: false },
      faces = (o, w) => {
        const S = [];
        for (let z = o.z; z < o.z + o.h; z++)
          for (let x = o.x; x < o.x + o.w; x++) {
            let n = 1,
              q = 1;
            for (let k = 0; k < w; k++) {
              n &= m.walk(x + k, z) && m.g(x + k, z - 1) === 0;
              q &= m.walk(x, z + k) && m.g(x - 1, z + k) === 0;
            }
            if (n) S.push([x, z, 0]);
            if (q) S.push([x, z, 1]);
          }
        return r.shuffle(S);
      };
    const against = (o, k, w = 1, n = 1, e = {}) => {
      let c = 0;
      for (const [x, z, west] of faces(o, w)) {
        if (c >= n) break;
        if (put(o, k, x, z, west ? 1 : w, west ? w : 1, { rot: west ? PI / 2 : 0, ...e })) c++;
      }
      return c;
    };
    const stand = (o, k, w, d, e) => centre(o, k, w, d, e),
      litter = (o, n) => some(o, 'midden', n, flat);
    const USE = {
      start: o => {
        against(o, 'timberpile', 2);
        against(o, 'toolbench', 2);
        heap(o, ['barrel', 'crate'], 3);
        some(o, 'orecart', 1);
      },
      pumphouse: o => {
        stand(o, 'pump', 3, 2);
        against(o, 'toolbench', 2);
        against(o, 'timberpile', 2);
        heap(o, ['barrel'], 3);
        some(o, 'orecart', 1);
      },
      shaft: o => {
        stand(o, 'hoist', 2, 2);
        more(o, 2, (x, z) => put(o, 'orepile', x, z, 2, 2));
        some(o, 'orecart', 2);
        against(o, 'timberpile', 2);
        heap(o, ['crate'], 3);
      },
      bunks: o => {
        against(o, 'bunk', 2, 4);
        stand(o, 'campfire', 2, 2);
        against(o, 'minershrine', 2);
        heap(o, ['barrel', 'crate'], 4);
      },
      washing: o => {
        more(o, 1, (x, z) => put(o, 'sluice', x, z, 3, 1));
        more(o, 1, (x, z) => put(o, 'sluice', x, z, 3, 1));
        more(o, 2, (x, z) => put(o, 'orepile', x, z, 2, 2));
        some(o, 'bucket', 2);
        some(o, 'orecart', 1);
      },
      nest: o => {
        some(o, 'cocoon', 5);
        some(o, 'eggs', 4);
        more(o, 5, (x, z) => put(o, 'floorweb', x, z, 1, 1, flat));
        litter(o, 2);
      },
      camp: o => {
        stand(o, 'campfire', 2, 2);
        more(o, 2, (x, z) => put(o, 'hidetent', x, z, 2, 2, { rot: r.f(-0.3, 1.2) }));
        some(o, 'totem', 1);
        some(o, 'bonecage', 1);
        litter(o, 2);
        heap(o, ['barrel', 'crate'], 3);
      },
      ore: o => {
        some(o, 'cocoon', 3);
        some(o, 'eggs', 2);
        more(o, 3, (x, z) => put(o, 'floorweb', x, z, 1, 1, flat));
        against(o, 'timberpile', 2);
        some(o, 'orecart', 1);
        some(o, deep ? 'geode' : 'orepile', 1);
      },
      works: o => {
        more(o, 1, (x, z) => put(o, 'cavecollapse', x, z, 3, 3));
        some(o, 'geode', 2);
        some(o, 'orecart', 2);
        against(o, 'toolbench', 2);
        more(o, 1, (x, z) => put(o, 'orepile', x, z, 2, 2));
      },
      crystalhall: o => {
        some(o, 'geode', 6);
        litter(o, 1);
        some(o, 'orecart', 1);
      },
      graves: o => {
        more(o, 3, (x, z) => put(o, 'minersrow', x, z, 2, 2));
        against(o, 'minershrine', 2);
        some(o, 'geode', 1);
      },
      larder: o => {
        some(o, 'gibbet', 3);
        more(o, 1, (x, z) => put(o, 'carcass', x, z, 3, 2));
        litter(o, 3);
        some(o, 'bonecage', 1);
        some(o, 'geode', 1);
      },
      end: o => {
        if (deep) {
          more(o, 2, (x, z) => put(o, 'carcass', x, z, 3, 2));
          some(o, 'gibbet', 3);
          some(o, 'geode', 3);
          litter(o, 5);
          some(o, 'bonecage', 1);
        } else {
          against(o, 'furthrone', 2);
          more(o, 1, (x, z) => put(o, 'campfire', x, z, 2, 2));
          more(o, 1, (x, z) => put(o, 'hidetent', x, z, 2, 2, { rot: 0.6 }));
          some(o, 'totem', 3);
          some(o, 'bonecage', 2);
          litter(o, 3);
        }
      },
      // the hand-made encounters
      paybook: o => {
        against(o, 'timberpile', 2);
        heap(o, ['barrel', 'crate'], 3);
        against(o, 'toolbench', 2);
        some(o, 'orecart', 1);
      },
      parley: o => {
        stand(o, 'campfire', 2, 2);
        more(o, 1, (x, z) => put(o, 'hidetent', x, z, 2, 2, { rot: 0.7 }));
        some(o, 'totem', 2);
        some(o, 'bonecage', 1);
        litter(o, 2);
      },
      glass: o => {
        against(o, 'toolbench', 2);
        more(o, 1, (x, z) => put(o, 'orepile', x, z, 2, 2));
        some(o, 'orecart', 1);
        some(o, 'geode', 4);
      },
      hermit: o => {
        against(o, 'bunk', 2);
        against(o, 'minershrine', 2);
        heap(o, ['barrel'], 2);
        some(o, 'geode', 1);
      },
    };
    return {
      USE,
      first: deep ? r.shuffle(['crystalhall', 'larder', 'works', 'graves']) : ['pumphouse', 'nest', 'shaft', 'bunks', 'washing'],
      alias: deep ? { end: 'lair', larder: 'lair', ore: 'nest' } : { end: 'camp', parley: 'camp', ore: 'nest' },
    };
  };
/** Small signs of life, or of the end of it, in the parts of the cave that are not rooms. */
export function scatterMine(m, r, deep, cells) {
  const kinds = deep
    ? [
        ['geode', 4],
        ['geode', 4],
        ['orecart', 3],
        ['midden', 4],
        ['gibbet', 1.5],
        ['glowcap', 4],
        ['cocoon', 2],
      ]
    : [
        ['orecart', 5],
        ['glowcap', 5],
        ['barrel', 2],
        ['crate', 2],
        ['midden', 2],
        ['cocoon', 2],
        ['orecart', 2],
      ];
  let n = 0;
  for (let t = 0; t < 500 && n < 26; t++) {
    const [x, z] = r.pick(cells),
      k = r.weighted(kinds)[0];
    if (!m.free(x, z) || m.g(x, z) !== 1) continue;
    let open = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) open += m.walk(x + a, z + b) ? 1 : 0;
    if (open < (k === 'glowcap' || k === 'midden' ? 6 : 8)) continue;
    m.take(x, z);
    m.add(k, x, z, { v: r.i(0, 9), rot: r.f(0, 6.28), block: !['glowcap', 'midden'].includes(k) });
    n++;
  }
}

// The Ossuary: where the abbey built with its dead. Bone walls, bone furniture, and the rooms of the monks who kept them.
// It works the way crypt.js does: BONES is scenery added to any finished map, and `ossuary` furnishes new ones.
import * as THREE from 'three';
import { mat, box, sph, cyl, cone, torus, rock, loft } from './models.js';
import {
  DRESS,
  CRYPT,
  NICHE,
  seeded,
  on,
  pick,
  archWall,
  skull,
  stick,
  candle,
  mound,
  shroud,
  SM,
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
  SHROUD,
  ROT,
  BOARD,
  RUST,
} from './crypt.js';
const PI = Math.PI,
  WALL = '#6f6b64',
  DRESSED = '#858076',
  OLD = '#9a8b69',
  ROBE = ['#54483a', '#4b4236', '#5d4f3c'];
/** Pattern 9 draws stacked long bones, seen from the end. */
const ST9 = [0, 0.72, 0, 9],
  GILT = [0.95, 0.42, 0, 0];
const lamp = (p, x, y, z, i = 9, r = 6, c = '#ffac5c') => (p.em ||= []).push({ k: 'light', x, y, z, a: [c, i, r, 0.6] });
/** A skull made from fewer pieces, for walls that need hundreds. */
function sk(A, m, c, mr = BN) {
  const B = on(A, m);
  B(sph(8, 5), mat(0, 0.09, 0, 0, 0, 0, 0.08, 0.085, 0.096), c, mr);
  B(box(), mat(0, 0.03, 0.05, 0, 0, 0, 0.07, 0.05, 0.065), c, mr);
  for (const s of [-1, 1]) B(sph(4, 3), mat(s * 0.031, 0.083, 0.078, 0, 0, 0, 0.023), '#0a0806', DK);
}
const row = (A, R, x0, x1, y, z, gap = 0.175) => {
  const n = Math.max(1, Math.floor((x1 - x0) / gap));
  for (let i = 0; i < n; i++)
    if (R() > 0.06)
      sk(
        A,
        mat(x0 + ((i + 0.5) * (x1 - x0)) / n, y, z + R(-0.012, 0.012), R(-0.08, 0.08), R(-0.22, 0.22), R(-0.08, 0.08), R(0.94, 1.06)),
        pick(R, BONE),
      );
};
const femur = (A, x0, y0, z0, x1, y1, z1, c, r = 0.02) => {
  stick(A, x0, y0, z0, x1, y1, z1, r, c);
  for (const [x, y, z] of [
    [x0, y0, z0],
    [x1, y1, z1],
  ])
    A(sph(6, 4), mat(x, y, z, 0, 0, 0, r * 1.9, r * 1.6, r * 1.9), c, BN);
};
/** Long bones spread like the rays of the sun. */
const fan = (A, R, x, y, z, r0, r1, a0, a1, n) => {
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n,
      q = r1 * (i % 2 ? 1 : 0.84);
    femur(A, x + Math.cos(a) * r0, y + Math.sin(a) * r0, z, x + Math.cos(a) * q, y + Math.sin(a) * q, z, pick(R, BONE), 0.022);
  }
};
/** A dead monk standing in the habit he was buried in. */
function monk(A, R, o = {}) {
  const c = pick(R, ROBE),
    b = pick(R, BONE),
    h = 1.12;
  A(
    loft(
      [
        [0, 0.23, 0.19],
        [0.1, 0.2, 0.17],
        [0.5, 0.165, 0.14],
        [0.86, 0.15, 0.12],
        [1.04, 0.195, 0.125],
        [1.14, 0.13, 0.1],
        [1.2, 0.06, 0.06],
      ],
      12,
    ),
    mat(),
    c,
    CL,
  );
  skull(A, mat(0, h + 0.03, 0.03, 0.42, R(-0.35, 0.35), R(-0.15, 0.15), 1.05), b);
  A(sph(10, 7), mat(0, h + 0.125, -0.025, 0, 0, 0, 0.125, 0.145, 0.115), c, CL);
  for (const s of [-1, 1]) {
    const y = h - 0.12;
    A(cyl(0.8, 1.1, 7), mat(s * 0.15, y - 0.1, 0.09, 1.0, s * -0.5, 0, 0.055, 0.32, 0.055), c, CL);
    A(cyl(1, 1, 7), mat(s * 0.07, y - 0.15, 0.16, 0, 0, PI / 2 + s * 0.3, 0.045, 0.16, 0.045), c, CL);
    for (let i = 0; i < 3; i++) stick(A, s * 0.02, y - 0.15 + i * 0.018, 0.19, s * -0.06, y - 0.12 + i * 0.018, 0.205, 0.006, b);
  }
  A(torus(0.07), mat(0, 0.82, 0, PI / 2, 0, 0, 0.165, 0.135, 0.165), '#8a7a58', CL);
  A(box(), mat(0.05, 0.62, 0.15, 0, 0, 0.05, 0.018, 0.36, 0.012), '#8a7a58', CL);
  for (let i = 0; i < 7; i++) {
    const a = -1.3 + i * 0.43;
    stick(A, Math.sin(a) * 0.155, 0.8, Math.cos(a) * 0.125, Math.sin(a) * 0.215, 0.04, Math.cos(a) * 0.18, 0.017, c, CL);
  }
  if (o.card) A(box(), mat(0, 0.72, 0.16, -0.05, 0, R(-0.1, 0.1), 0.13, 0.09, 0.008), '#a3967a', CL);
}
/** One who died at his prayers, and was left at them. */
function kneeler(A, R) {
  const c = pick(R, ROBE),
    d = '#2a2119',
    b = pick(R, BONE),
    lean = R(-0.06, 0.06),
    B = on(A, mat(0, 0, 0, 0, 0, lean)),
    cord = '#94845e';
  B(
    loft(
      [
        [0, 0.21, 0.37, 0, -0.17],
        [0.07, 0.2, 0.35, 0, -0.16],
        [0.16, 0.185, 0.25, 0, -0.08],
        [0.3, 0.175, 0.165, 0, -0.01],
        [0.47, 0.15, 0.115, 0, 0.02],
        [0.62, 0.175, 0.115, 0, 0.05],
        [0.74, 0.2, 0.11, 0, 0.085],
        [0.8, 0.15, 0.1, 0, 0.1],
        [0.85, 0.07, 0.07, 0, 0.12],
      ],
      14,
    ),
    mat(),
    c,
    CL,
  );
  for (let i = 0; i < 9; i++) {
    const a = 1.2 + i * 0.485;
    stick(
      B,
      Math.sin(a) * 0.145,
      0.46,
      0.02 + Math.cos(a) * 0.11,
      Math.sin(a) * 0.205,
      0.02,
      -0.17 + Math.cos(a) * 0.36,
      0.018,
      i % 3 ? c : d,
      CL,
    );
  }
  B(torus(0.085), mat(0, 0.47, 0.02, PI / 2, 0, 0, 0.152, 0.118, 0.152), cord, CL);
  for (const s of [0, 0.05]) stick(B, 0.13 + s, 0.46, 0.06, 0.19 + s * 0.6, 0.2 - s, 0.04, 0.012, cord, CL);
  for (const s of [-1, 1]) {
    stick(B, s * 0.185, 0.73, 0.09, s * 0.2, 0.5, 0.2, 0.058, c, CL);
    stick(B, s * 0.2, 0.5, 0.2, s * 0.06, 0.62, 0.33, 0.05, c, CL);
    stick(B, s * 0.06, 0.62, 0.33, s * 0.02, 0.72, 0.37, 0.015, b);
    for (let i = 0; i < 3; i++) stick(B, s * 0.02, 0.71, 0.355 + i * 0.012, s * 0.004, 0.8, 0.37 + i * 0.014, 0.007, b);
    for (let i = 0; i < 4; i++) stick(B, s * (0.05 + i * 0.02), 0.05, -0.48, s * (0.06 + i * 0.024), 0.03, -0.6, 0.009, b);
    B(box(), mat(s * 0.09, 0.05, -0.47, 0.2, 0, 0, 0.08, 0.05, 0.1), b, BN);
  }
  const H = on(B, mat(0, 0.8, 0.13, 0.5, R(-0.25, 0.25), 0));
  skull(H, mat(0, 0, 0.035, 0, 0, 0, 1.1), b);
  H(sph(10, 7), mat(0, 0.1, -0.035, 0, 0, 0, 0.118, 0.14, 0.11), c, CL);
  H(torus(0.16), mat(0, 0.1, 0.035, 0, 0, 0, 0.1, 0.125, 0.1), c, CL);
  H(cone(7), mat(0, 0.12, -0.15, -1.9, 0, 0, 0.07, 0.17, 0.07), c, CL);
}

// ---- walls ---------------------------------------------------------------------------
Object.assign(NICHE, {
  monk: (A, C, R) => {
    monk(on(C, mat(0, 0, 0.04, 0, R(-0.2, 0.2), R(-0.05, 0.05), 1.02)), R, { card: 1 });
    if (R() > 0.6) for (let i = 0; i < 3; i++) candle(A, -0.22 + i * 0.2, 0.34, 0, R(0.03, 0.1), R() > 0.5);
  },
  pyramid: (A, C, R) => {
    for (let l = 0; l < 4; l++)
      for (let i = 0; i < 4 - l; i++) sk(C, mat((i - (3 - l) / 2) * 0.165, l * 0.145, 0.12, 0, R(-0.3, 0.3), R(-0.1, 0.1)), pick(R, BONE));
    fan(C, R, 0, 0.62, -0.12, 0.1, 0.5, 0.25, PI - 0.25, 8);
  },
});
Object.assign(DRESS, {
  /** Long bones stacked to the height of a man, with skulls laid in courses, and a shelf of skulls on top. */
  bonewall(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 61),
      W = p.w,
      h = W / 2,
      k = R();
    A(box(), mat(0, 0.1, -0.16, 0, 0, 0, W, 0.2, 0.5), DRESSED, ST);
    A(box(), mat(0, 0.98, -0.2, 0, 0, 0, W, 1.6, 0.44), OLD, ST9);
    A(box(), mat(0, 1.83, -0.14, 0, 0, R(-0.006, 0.006), W, 0.1, 0.52), DRESSED, ST);
    A(box(), mat(0, 2.2, -0.36, 0, 0, 0, W, 0.8, 0.08), '#24211d', SM);
    for (const s of [-1, 1]) A(box(), mat(s * (h - 0.03), 2.2, -0.16, 0, 0, 0, 0.06, 0.8, 0.4), WALL, SM);
    A(box(), mat(0, 2.53, -0.13, 0, 0, 0, W, 0.15, 0.5), DRESSED, ST);
    row(A, R, -h + 0.06, h - 0.06, 1.88, -0.03);
    if (R() > 0.4) row(A, R, -h + 0.15, h - 0.15, 2.02, -0.13);
    if (W < 2 || k < 0.42) {
      row(A, R, -h, h, 0.98, -0.02);
      if (k < 0.2) row(A, R, -h, h, 0.4, -0.02);
    } else if (k < 0.6) {
      for (let i = 0; i < 7; i++) sk(A, mat(0, 0.34 + i * 0.19, -0.01, 0, 0, 0, 1.08), pick(R, BONE));
      for (let i = 0; i < 5; i++) if (i !== 2) sk(A, mat((i - 2) * 0.19, 1.1, -0.01, 0, 0, 0, 1.08), pick(R, BONE));
    } else if (k < 0.8) {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.283;
        sk(A, mat(Math.cos(a) * 0.5, 0.92 + Math.sin(a) * 0.5, -0.01, 0, 0, 0, 1.02), pick(R, BONE));
      }
      sk(A, mat(0, 0.86, 0, 0, 0, 0, 1.5), BONE[2]);
      femur(A, -0.3, 0.72, 0.06, 0.3, 1.16, 0.06, BONE[1], 0.026);
      femur(A, 0.3, 0.72, 0.06, -0.3, 1.16, 0.06, BONE[1], 0.026);
    } else
      for (let i = 0; i < 9; i++) {
        const t = (i - 4) / 4;
        sk(A, mat(t * 0.8, 1.42 - Math.abs(t) * 0.75, -0.01, 0, 0, 0, 1.05), pick(R, BONE));
      }
  },
  /** A barred vault, filled to the ceiling. */
  cage(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 63),
      lit = R() > 0.45;
    A(archWall(2, 2.6, 1.5, 0.28, 0.85, 0.42), mat(0, 0, -0.4), WALL, SM);
    A(box(), mat(0, 1.3, -0.74, 0, 0, 0, 2, 2.6, 0.05), '#14110e', SM);
    A(box(), mat(0, 0.27, 0.02, 0, 0, 0, 1.7, 0.1, 0.2), DRESSED, ST);
    A(box(), mat(0, 2.52, 0.03, 0, 0, 0, 2, 0.16, 0.14), DRESSED, ST);
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) A(box(), mat(s * 0.86, 0.42 + i * 0.31, 0.04, 0, 0, 0, i % 2 ? 0.2 : 0.27, 0.29, 0.12), DRESSED, ST);
    for (let i = 0; i < 13; i++) {
      const a = ((i + 0.5) / 13) * PI;
      A(box(), mat(Math.cos(a) * 0.85, 1.13 + Math.sin(a) * 0.85, 0.04, 0, 0, a, 0.22, 0.195, 0.12), i % 2 ? WALL : DRESSED, ST);
    }
    for (let i = 0; i < 9; i++) {
      const x = -0.64 + i * 0.16,
        H = 0.85 + Math.sqrt(Math.max(0, 0.5625 - x * x));
      if (i === 5 && R() > 0.5) continue;
      A(cyl(1, 1, 5), mat(x, 0.3 + H / 2, -0.06, 0, 0, 0, 0.016, H, 0.016), RUST, IR);
    }
    for (const y of [0.55, 1.1]) A(box(), mat(0, y, -0.06, 0, 0, 0, 1.46, 0.035, 0.025), RUST, IR);
    A(box(), mat(0, 0.6, -0.5, -0.35, 0, 0, 1.6, 0.9, 0.3), '#4a402d', ST9);
    for (let l = 0; l < 6; l++)
      for (let i = 0; i < 8; i++)
        if (R() > 0.1)
          sk(
            A,
            mat(-0.68 + (i + (l % 2) * 0.5) * 0.18, 0.3 + l * 0.15, -0.24 - l * 0.055, R(-0.3, 0.3), R(-0.5, 0.5), R(-0.3, 0.3)),
            pick(R, BONE),
          );
    for (let i = 0; i < 9; i++) femur(A, R(-0.65, 0.65), 0.32 + R(0, 0.5), -0.18, R(-0.65, 0.65), 0.36 + R(0, 0.5), -0.16, pick(R, BONE));
    if (lit) {
      candle(A, 0.35, 1.2, -0.46, 0.12);
      candle(A, 0.42, 1.19, -0.44, 0.06);
      lamp(p, 0.2, 1.45, -0.1, 5, 4);
    }
  },
  /** A column of thigh bones between stone rings. */
  bonepier(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 65);
    A(box(), mat(0, 0.13, 0.08, 0, 0, 0, 0.58, 0.26, 0.42), DRESSED, ST);
    A(cyl(1, 1, 8), mat(0, 1.15, 0.05, 0, 0, 0, 0.21, 1.8, 0.2), OLD, ST9);
    for (const y of [0.62, 1.36])
      for (let i = 0; i < 4; i++) {
        const a = -1.1 + i * 0.73;
        sk(A, mat(Math.sin(a) * 0.17, y, 0.05 + Math.cos(a) * 0.16, 0, a, 0), pick(R, BONE));
      }
    A(box(), mat(0, 2.1, 0.09, 0, 0, 0, 0.54, 0.12, 0.4), DRESSED, ST);
    A(box(), mat(0, 2.38, 0.06, 0, 0, 0, 0.44, 0.44, 0.34), WALL, SM);
    sk(A, mat(0, 2.16, 0.24, 0, 0, 0, 1.25), BONE[2]);
  },
  bonearch(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 67);
    for (const s of [-1, 1]) {
      A(box(), mat(s * 0.87, 0.12, 0, 0, 0, 0, 0.38, 0.24, 0.62), DRESSED, ST);
      A(box(), mat(s * 0.88, 1.02, 0, 0, 0, 0, 0.27, 1.6, 0.46), OLD, ST9);
      A(box(), mat(s * 0.85, 1.88, 0, 0, 0, 0, 0.38, 0.13, 0.6), DRESSED, ST);
    }
    for (let i = 0; i < 11; i++) {
      const a = ((i + 0.5) / 11) * PI,
        x = Math.cos(a) * 0.86,
        y = 1.95 + Math.sin(a) * 0.62;
      A(box(), mat(x, y, 0, 0, 0, a + (a > PI / 2 ? 0.12 : -0.12), 0.25, 0.3, 0.36), i % 2 ? WALL : DRESSED, ST);
      sk(A, mat(Math.cos(a) * 0.85, y - 0.09, 0.2, 0, 0, 0, 1.08), pick(R, BONE));
    }
    sk(A, mat(0, 2.6, 0.1, 0, 0, 0, 1.7), BONE[2]);
    for (const s of [-1, 1]) femur(A, s * 0.08, 2.62, 0.06, s * 0.55, 2.78, 0.06, BONE[1], 0.026);
  },
  /** Thirty-six days, scratched into the stone in fives. */
  daymarks(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 107),
      c = '#d3cab4',
      cut = (x0, y0, x1, y1) => {
        const L = Math.hypot(x1 - x0, y1 - y0);
        A(box(), mat((x0 + x1) / 2, (y0 + y1) / 2, 0.004, 0, 0, Math.atan2(x0 - x1, y1 - y0), 0.014, L, 0.008), c, BN);
      };
    for (let d = 0; d < 36; d++) {
      const g = Math.floor(d / 5),
        k = d % 5,
        x = -0.42 + (g % 4) * 0.225,
        y = 1.62 - Math.floor(g / 4) * 0.29;
      if (k < 4) cut(x + k * 0.042 + R(-0.005, 0.005), y + R(-0.012, 0.012), x + k * 0.042 + R(-0.008, 0.008), y + 0.19 + R(-0.015, 0.015));
      else cut(x - 0.03, y + 0.035, x + 0.156, y + 0.15);
    }
  },
  /** Bones that have slid down from the walls, in the dust. */
  spill(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 69);
    A(mound(Math.floor(R(0, 3))), mat(R(-0.3, 0.3), 0, -0.34, 0, R(0, 6), 0, R(0.3, 0.5), R(0.03, 0.08), R(0.12, 0.24)), '#3a342a', DIRT);
    if (R() < 0.5)
      for (let i = 0; i < 6; i++) {
        const x = R(-0.45, 0.45),
          z = R(-0.42, -0.12),
          a = R(0, 6.28),
          L = R(0.12, 0.3);
        stick(A, x, 0.05, z, x + Math.cos(a) * L, 0.04, z + Math.sin(a) * L * 0.5, 0.018, pick(R, BONE));
      }
    if (R() < 0.4) sk(A, mat(R(-0.35, 0.35), 0.02, R(-0.36, -0.15), R(-0.3, 0.6), R(-1, 1), R(-0.6, 0.6)), pick(R, BONE));
  },
  chips(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 71),
      k = R();
    if (k < 0.7)
      for (let i = 0; i < 6; i++) {
        const a = R(0, 6.28),
          x = R(-0.35, 0.35),
          z = R(-0.35, 0.35),
          L = R(0.05, 0.2);
        stick(A, x, 0.022, z, x + Math.cos(a) * L, 0.022, z + Math.sin(a) * L, R(0.01, 0.018), pick(R, BONE));
      }
    if (k > 0.5) sk(A, mat(R(-0.2, 0.2), 0, R(-0.2, 0.2), 0.2, R(0, 6), R(-0.7, 0.7)), pick(R, BONE));
  },
});

// ---- furniture ------------------------------------------------------------------------
Object.assign(CRYPT, {
  bonepillar(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 73);
    A(box(), mat(0, 0.1, 0, 0, 0, 0, 1.0, 0.2, 1.0), DRESSED, ST);
    A(cyl(1, 1, 8), mat(0, 1.1, 0, 0, 0, 0, 0.33, 1.8, 0.33), OLD, ST9);
    for (const y of [0.55, 1.25]) {
      A(cyl(1, 1, 12), mat(0, y - 0.02, 0, 0, 0, 0, 0.37, 0.05, 0.37), DRESSED, ST);
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * 6.283;
        sk(A, mat(Math.sin(a) * 0.31, y, Math.cos(a) * 0.31, 0, a, 0), pick(R, BONE));
      }
    }
    A(cyl(1.3, 1, 12), mat(0, 2.02, 0, 0, 0, 0, 0.36, 0.16, 0.36), DRESSED, ST);
    A(box(), mat(0, 2.17, 0, 0, 0, 0, 0.98, 0.14, 0.98), DRESSED, ST);
    for (let i = 0; i < 4; i++) sk(A, mat(0, 0, 0, 0, (i * PI) / 2, 0).multiply(mat(0, 2.24, 0.36, 0, 0, 0, 1.35)), pick(R, BONE));
    A(box(), mat(0, 2.42, 0, 0, 0, 0, 0.66, 0.36, 0.66), WALL, SM);
  },
  /** Every bone in the body, they say, and forty candles. */
  chandelier(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 75),
      y = 2.55;
    for (const [r, h, n] of [
      [0.8, y, 12],
      [0.42, y - 0.34, 6],
    ]) {
      A(torus(0.035), mat(0, h, 0, PI / 2, 0, 0, r), RUST, IR);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283,
          x = Math.sin(a) * r,
          z = Math.cos(a) * r;
        sk(A, mat(x, h, z, 0, a, 0, 1.05), pick(R, BONE));
        if (R() > 0.15) candle(A, x, h + 0.17, z, R(0.05, 0.13), R() > 0.2);
        femur(A, x, h - 0.02, z, x * 0.92, h - 0.3, z * 0.92, pick(R, BONE), 0.017);
      }
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283;
      femur(A, 0, y + 0.05, 0, Math.sin(a) * 0.78, y, Math.cos(a) * 0.78, pick(R, BONE), 0.024);
      stick(A, Math.sin(a) * 0.78, y, Math.cos(a) * 0.78, 0, y + 0.75, 0, 0.009, RUST, IR);
    }
    for (let i = 0; i < 12; i++) A(torus(0.3), mat(0, y + 0.8 + i * 0.09, 0, 0, (i % 2) * 1.57, 0, 0.045), RUST, IR);
    for (let i = 0; i < 5; i++) A(sph(6, 4), mat(0, y - 0.45 - i * 0.07, 0, 0, 0, 0, 0.05 - i * 0.006), pick(R, BONE), BN);
    lamp(p, 0, y - 0.5, 0, 24, 9);
  },
  /** Squared stacks, the way the brothers liked them. */
  bonestack(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 77);
    A(box(), mat(0, 0.06, 0, 0, 0, 0, 1.8, 0.12, 1.8), DRESSED, ST);
    A(box(), mat(0, 0.46, 0, 0, 0, 0, 1.6, 0.7, 1.6), OLD, ST9);
    for (let i = 0; i < 4; i++) row(on(A, mat(0, 0, 0, 0, (i * PI) / 2, 0)), R, -0.8, 0.8, 0.8, 0.7);
    A(box(), mat(0, 1.02, 0, 0, 0, 0, 1.12, 0.46, 1.12), OLD, ST9);
    for (let i = 0; i < 4; i++) row(on(A, mat(0, 0, 0, 0, (i * PI) / 2, 0)), R, -0.54, 0.54, 1.24, 0.45);
    for (let i = 0; i < 9; i++)
      sk(A, mat(((i % 3) - 1) * 0.22, 1.24, (Math.floor(i / 3) - 1) * 0.22, 0, R(-0.8, 0.8), 0, 1.1), pick(R, BONE));
    for (let i = 0; i < 4; i++)
      sk(A, mat(((i % 2) - 0.5) * 0.19, 1.4, (Math.floor(i / 2) - 0.5) * 0.19, 0, R(-0.3, 0.9), 0, 1.1), pick(R, BONE));
    sk(A, mat(0, 1.56, 0, 0, 0.7, 0, 1.3), BONE[2]);
  },
  bonepit(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 79);
    for (let i = 0; i < 4; i++) {
      const B = on(A, mat(0, 0, 0, 0, (i * PI) / 2, 0));
      for (let k = 0; k < 4; k++)
        B(box(), mat(-1.02 + k * 0.68, 0.2, 1.3, 0, R(-0.02, 0.02), 0, 0.66, 0.4, 0.3), k % 2 ? WALL : DRESSED, ST);
    }
    A(box(), mat(0, 0.04, 0, 0, 0, 0, 2.4, 0.08, 2.4), '#14110d', DK);
    A(mound(2), mat(0, 0.02, 0, 0, 0, 0, 1.1, 0.38, 1.1), '#3a3224', DIRT);
    for (let i = 0; i < 190; i++) {
      const x = R(-1.12, 1.12),
        z = R(-1.12, 1.12),
        q = Math.hypot(x, z) / 1.5,
        y = 0.12 + 0.36 * (1 - q * q);
      if (i % 3 === 0) sk(A, mat(x, y, z, R(-0.5, 0.5), R(-1.2, 1.9), R(-0.6, 0.6), 1.08), pick(R, BONE));
      else {
        const b = R(0, 6.28),
          L = R(0.14, 0.3);
        stick(
          A,
          x,
          y + 0.02,
          z,
          THREE.MathUtils.clamp(x + Math.cos(b) * L, -1.14, 1.14),
          y + R(0, 0.1),
          THREE.MathUtils.clamp(z + Math.sin(b) * L, -1.14, 1.14),
          R(0.015, 0.024),
          pick(R, BONE),
        );
      }
    }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) candle(A, s * 1.3 + R(-0.06, 0.06), 0.4, -1.3 + i * 0.1, R(0.04, 0.14), R() > 0.3);
    lamp(p, -1.1, 0.95, -1.0, 6, 4.5);
  },
  bonealtar(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 81);
    A(box(), mat(0, 0.07, 0.05, 0, 0, 0, 2.0, 0.14, 1.0), DRESSED, ST);
    A(box(), mat(0, 0.5, -0.02, 0, 0, 0, 1.56, 0.74, 0.6), OLD, ST9);
    row(A, R, -0.78, 0.78, 0.42, 0.24);
    A(box(), mat(0, 0.92, 0, 0, 0, 0, 1.84, 0.11, 0.8), DRESSED, ST);
    A(box(), mat(0, 1.3, -0.32, 0, 0, 0, 1.5, 0.66, 0.12), OLD, ST9);
    fan(A, R, 0, 1.6, -0.26, 0.2, 0.82, -0.05, PI + 0.05, 18);
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * PI;
      sk(A, mat(Math.cos(a) * 0.32, 1.52 + Math.sin(a) * 0.32, -0.2, 0, 0, 0, 0.9), pick(R, BONE));
    }
    sk(A, mat(0, 1.48, -0.18, 0, 0, 0, 1.9), BONE[2]);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i++) candle(A, s * 0.66 + R(-0.14, 0.14), 0.975, R(-0.12, 0.2), R(0.06, 0.28), R() > 0.2, 0.026);
    }
    A(box(), mat(0, 0.985, 0.1, 0, 0, 0, 0.42, 0.02, 0.56), '#3a1614', CL);
    lamp(p, 0, 1.6, 0.4, 14, 7.5);
  },
  bonethrone(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 83);
    A(box(), mat(0, 0.08, 0.02, 0, 0, 0, 1.96, 0.16, 1.0), DRESSED, ST);
    A(box(), mat(0, 0.4, -0.1, 0, 0, 0, 0.8, 0.48, 0.6), OLD, ST9);
    A(box(), mat(0, 0.67, -0.08, 0, 0, 0, 0.78, 0.07, 0.6), '#3a1614', CL);
    A(box(), mat(0, 1.2, -0.38, -0.06, 0, 0, 0.78, 1.1, 0.12), OLD, ST9);
    fan(A, R, 0, 1.6, -0.36, 0.3, 1.0, -0.1, PI + 0.1, 16);
    for (let i = 0; i < 7; i++) {
      const a = (i / 6) * PI;
      sk(A, mat(Math.cos(a) * 0.36, 1.58 + Math.sin(a) * 0.34, -0.3, 0, 0, 0, 1.05), pick(R, BONE));
    }
    sk(A, mat(0, 1.46, -0.3, 0, 0, 0, 1.6), BONE[2]);
    for (const s of [-1, 1]) {
      femur(A, s * 0.44, 0.22, 0.14, s * 0.44, 0.86, 0.14, BONE[1], 0.04);
      femur(A, s * 0.44, 0.88, -0.34, s * 0.44, 0.88, 0.16, BONE[0], 0.045);
      sk(A, mat(s * 0.44, 0.88, 0.18, 0, 0, 0, 1.25), BONE[2]);
      for (let l = 0; l < 3; l++)
        for (let i = 0; i < 3 - l; i++)
          sk(A, mat(s * 0.76 + (i - (2 - l) / 2) * 0.15, 0.16 + l * 0.14, 0.14, 0, R(-0.4, 0.4), 0), pick(R, BONE));
      for (let i = 0; i < 4; i++) candle(A, s * 0.76 + R(-0.12, 0.12), 0.16, 0.38 + R(-0.05, 0.05), R(0.05, 0.22), R() > 0.25, 0.026);
    }
    lamp(p, 0, 1.3, 0.55, 13, 7);
  },
  bonelamp(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 85);
    A(cyl(1, 1.2, 8), mat(0, 0.07, 0, 0, 0, 0, 0.24, 0.14, 0.24), DRESSED, ST);
    for (let i = 0; i < 4; i++) sk(A, mat(0, 0, 0, 0, (i * PI) / 2 + 0.5, 0).multiply(mat(0, 0.12, 0.12, 0, 0, 0, 0.95)), pick(R, BONE));
    for (let i = 0; i < 17; i++)
      A(
        cyl(1, 0.8, 6),
        mat(0, 0.28 + i * 0.068, 0, 0, i * 0.5, 0, 0.046 + (i % 2) * 0.012, 0.05, 0.046 + (i % 2) * 0.012),
        pick(R, BONE),
        BN,
      );
    for (const s of [-1, 1]) {
      femur(A, 0, 1.3, 0, s * 0.28, 1.2, 0, BONE[1], 0.02);
      femur(A, s * 0.28, 1.2, 0, s * 0.34, 1.46, 0, BONE[0], 0.017);
      candle(A, s * 0.34, 1.47, 0, 0.1);
    }
    sk(A, mat(0, 1.42, 0, 0, 0, 0, 1.3), BONE[2]);
    candle(A, 0, 1.64, 0, 0.13);
    lamp(p, 0, 1.75, 0.1, 12, 7);
  },
  /** Where the flesh was boiled off, so that the bones could be kept. */
  cauldron(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 87);
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * 6.283;
      A(rock(i % 5), mat(Math.sin(a) * 0.74, 0.1, Math.cos(a) * 0.74, i, i, 0, 0.17), WALL, ST);
    }
    A(sph(9, 4), mat(0, 0.03, 0, 0, 0, 0, 0.6, 0.07, 0.6), '#15100c', DIRT);
    for (let i = 0; i < 11; i++)
      A(
        rock(i % 5),
        mat(Math.sin(i * 2.4) * 0.34, 0.08, Math.cos(i * 2.4) * 0.34, i, i, 0, 0.08),
        i % 2 ? '#ff6a22' : '#2a1410',
        GL(i % 2 ? 1.6 : 0.2),
      );
    A(
      loft(
        [
          [0.24, 0.2, 0.2],
          [0.3, 0.42, 0.42],
          [0.55, 0.56, 0.56],
          [0.82, 0.52, 0.52],
          [0.92, 0.46, 0.46],
          [0.96, 0.54, 0.54],
          [0.98, 0.5, 0.5],
          [0.9, 0.42, 0.42],
        ],
        16,
        false,
      ),
      mat(),
      '#2b2a2b',
      IR,
    );
    A(cyl(1, 1, 16), mat(0, 0.86, 0, 0, 0, 0, 0.47, 0.01, 0.47), '#2b2114', [0, 0.1, 0, 0]);
    for (let i = 0; i < 6; i++) femur(A, R(-0.3, 0.3), 0.84, R(-0.3, 0.3), R(-0.42, 0.42), R(1.0, 1.25), R(-0.42, 0.42), pick(R, BONE));
    sk(A, mat(-0.1, 0.82, 0.14, -0.5, 0.6, 0.2, 1.1), BONE[2]);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.5;
      stick(A, Math.sin(a) * 0.86, 0, Math.cos(a) * 0.86, Math.sin(a) * 0.04, 2.0, Math.cos(a) * 0.04, 0.028, RUST, IR);
    }
    for (let i = 0; i < 8; i++) A(torus(0.3), mat(0, 1.86 - i * 0.085, 0, 0, (i % 2) * 1.57, 0, 0.04), RUST, IR);
    (p.em ||= []).push({ k: 'light', x: 0, y: 0.5, z: 0.75, a: ['#ff6a24', 12, 6, 1] }, { k: 'smoke', x: 0, y: 1.0, z: 0, a: 1 });
  },
  dryrack(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 89);
    for (const s of [-1, 1]) for (const z of [-0.3, 0.3]) A(box(), mat(s * 0.9, 0.85, z, 0, 0, 0, 0.07, 1.7, 0.07), BOARD, WD);
    for (let j = 0; j < 3; j++) {
      const y = 0.4 + j * 0.55;
      for (const z of [-0.3, 0.3]) A(box(), mat(0, y, z, 0, 0, 0, 1.84, 0.05, 0.05), BOARD, WD);
      for (let i = 0; i < 15; i++)
        if (R() > 0.12) {
          const x = -0.8 + i * 0.114;
          if (j === 2 && i % 3 === 0) sk(A, mat(x, y, R(-0.1, 0.15), 0, R(-0.6, 0.6), 0), pick(R, BONE));
          else femur(A, x, y + 0.04, -0.34, x + R(-0.03, 0.03), y + 0.04, 0.34, pick(R, BONE));
        }
    }
  },
  /** Every bone cleaned, counted and put with its fellows. */
  sorting(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 91);
    for (const s of [-1, 1]) for (const z of [-0.3, 0.3]) A(box(), mat(s * 0.82, 0.4, z, 0, 0, 0, 0.09, 0.8, 0.09), ROT, WD);
    A(box(), mat(0, 0.82, 0, 0, 0, 0, 1.9, 0.07, 0.84), BOARD, WD);
    row(A, R, -0.85, 0.3, 0.855, -0.22);
    for (let i = 0; i < 9; i++) femur(A, -0.8 + i * 0.09, 0.885, 0.02, -0.8 + i * 0.09, 0.885, 0.33, pick(R, BONE));
    for (let i = 0; i < 12; i++) A(sph(5, 4), mat(R(0.1, 0.45), 0.88, R(0.05, 0.32), 0, 0, 0, R(0.02, 0.035)), pick(R, BONE), BN);
    A(box(), mat(0.66, 0.885, 0.1, 0, 0.2, 0, 0.34, 0.05, 0.44), '#a99b78', [0, 0.8, 0.05, 4]);
    for (let i = 0; i < 3; i++) candle(A, 0.62 + i * 0.08, 0.855, -0.25, R(0.05, 0.15));
    lamp(p, 0.6, 1.35, 0.1, 7, 5);
  },
  /** The books in which all of them are written down. */
  desk(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 93);
    for (const s of [-1, 1]) A(box(), mat(s * 0.74, 0.38, -0.05, 0, 0, 0, 0.1, 0.76, 0.6), ROT, WD);
    A(box(), mat(0, 0.79, -0.05, 0, 0, 0, 1.76, 0.07, 0.74), BOARD, WD);
    for (const s of [-1, 1]) A(box(), mat(s * 0.19 - 0.1, 0.86, 0.03, 0.06, 0, s * 0.1, 0.36, 0.035, 0.46), '#b8aa85', [0, 0.8, 0.1, 4]);
    for (let i = 0; i < 7; i++)
      A(box(), mat(-0.1 - 0.19, 0.882, -0.12 + i * 0.045, 0.06, 0, -0.1, 0.24 - (i % 3) * 0.05, 0.003, 0.012), '#2a2018', DK);
    for (let i = 0; i < 4; i++)
      A(
        box(),
        mat(0.58 + R(-0.02, 0.02), 0.86 + i * 0.075, -0.12, 0, R(-0.3, 0.3), 0, 0.3, 0.07, 0.4),
        pick(R, ['#4a2420', '#2c3428', '#3a2e20', '#26303a']),
        CLAY,
      );
    sk(A, mat(-0.66, 0.825, -0.15, 0, 0.4, 0, 1.15), BONE[2]);
    candle(A, -0.66, 1.03, -0.15, 0.12);
    candle(A, 0.3, 0.825, -0.28, 0.2);
    candle(A, 0.22, 0.825, -0.26, 0.09);
    A(cyl(1, 1, 8), mat(0.24, 0.85, 0.15, 0, 0, 0, 0.035, 0.06, 0.035), '#16161a', CLAY);
    stick(A, 0.24, 0.87, 0.15, 0.33, 1.1, 0.1, 0.006, '#b8b0a0', CL);
    A(box(), mat(-0.05, 0.44, 0.42, 0, 0.1, 0, 0.42, 0.06, 0.32), BOARD, WD);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) A(box(), mat(-0.05 + a * 0.16, 0.21, 0.42 + b * 0.11, 0, 0, 0, 0.05, 0.42, 0.05), ROT, WD);
    lamp(p, 0, 1.4, 0.15, 9, 5.5);
  },
  linen(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 95),
      W = 1.84;
    A(box(), mat(0, 0.9, -0.3, 0, 0, 0, W, 1.8, 0.04), '#241a12', WD);
    for (const s of [-1, 1]) A(box(), mat((s * W) / 2, 0.9, -0.06, 0, 0, 0, 0.07, 1.8, 0.52), BOARD, WD);
    for (let j = 0; j < 4; j++) {
      const y = 0.1 + j * 0.5;
      A(box(), mat(0, y, -0.06, 0, 0, 0, W, 0.05, 0.52), BOARD, WD);
      if (j < 3)
        for (let i = 0; i < 4; i++) {
          const n = 2 + Math.floor(R(0, 4));
          for (let k = 0; k < n; k++)
            A(
              box(),
              mat(-0.66 + i * 0.44 + R(-0.015, 0.015), y + 0.06 + k * 0.075, -0.05, 0, R(-0.05, 0.05), 0, 0.38, 0.065, 0.42),
              pick(R, SHROUD),
              CL,
            );
        }
    }
    shroud(on(A, mat(0, 1.62, -0.04, 0, 0, 0, 0.95)), R);
  },
  larder(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 97);
    for (const s of [-1, 1]) A(box(), mat(s * 0.7, 0.36, 0, 0, 0, 0, 0.12, 0.72, 0.56), ROT, WD);
    A(box(), mat(0, 0.76, 0, 0, 0, 0, 1.9, 0.08, 0.86), BOARD, WD);
    A(box(), mat(0, 0.803, 0, 0, 0, 0.0, 0.7, 0.008, 0.9), '#6b6350', CL);
    for (let i = 0; i < 4; i++) {
      const x = -0.68 + i * 0.45;
      A(cyl(1, 0.8, 12), mat(x, 0.815, 0.2, 0, 0, 0, 0.13, 0.02, 0.13), '#6a6560', [0.6, 0.5, 0, 0]);
      for (let k = 0; k < 3; k++) femur(A, x - 0.06, 0.84, 0.16 + k * 0.035, x + 0.07, 0.85, 0.2 + k * 0.03, pick(R, BONE), 0.011);
      A(cyl(1, 0.8, 8), mat(x + 0.16, 0.87, 0.02, 0, 0, 0, 0.04, 0.13, 0.04), '#6a6560', [0.6, 0.5, 0, 0]);
    }
    A(sph(9, 5), mat(0, 0.84, -0.14, 0, 0, 0, 0.3, 0.05, 0.17), '#5a564f', [0.6, 0.5, 0, 0]);
    for (let i = 0; i < 6; i++) femur(A, R(-0.2, 0.2), 0.88, R(-0.24, -0.04), R(-0.2, 0.2), 0.92, R(-0.24, -0.04), pick(R, BONE), 0.014);
    for (let i = 0; i < 3; i++) candle(A, -0.5 + i * 0.5, 0.8, -0.3, R(0.1, 0.22));
    lamp(p, 0, 1.4, 0, 9, 5.5);
  },
  armsrack(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 99);
    for (const s of [-1, 1]) A(box(), mat(s * 0.86, 0.75, -0.2, 0, 0, 0, 0.09, 1.5, 0.1), BOARD, WD);
    for (const y of [0.35, 1.3]) A(box(), mat(0, y, -0.18, 0, 0, 0, 1.8, 0.08, 0.1), BOARD, WD);
    for (let i = 0; i < 7; i++) {
      if (R() < 0.15) continue;
      const x = -0.7 + i * 0.23,
        T = on(A, mat(x, 0, -0.05, -0.09, 0, R(-0.05, 0.05)));
      if (i % 2) {
        T(cyl(1, 1, 5), mat(0, 0.95, 0, 0, 0, 0, 0.016, 1.9, 0.016), BOARD, WD);
        T(cone(4), mat(0, 1.98, 0, 0, 0, 0, 0.035, 0.22, 0.015), '#5c5a56', IR);
      } else {
        T(box(), mat(0, 0.52, 0, 0, 0, 0, 0.05, 0.9, 0.014), '#5c5450', IR);
        T(box(), mat(0, 1.0, 0, 0, 0, 0, 0.22, 0.04, 0.04), RUST, IR);
        T(cyl(1, 1, 6), mat(0, 1.12, 0, 0, 0, 0, 0.018, 0.2, 0.018), ROT, WD);
      }
    }
    for (const s of [-1, 1]) {
      const T = on(A, mat(s * 0.5, 0.4, 0.2, -0.24, 0, R(-0.1, 0.1)));
      T(cyl(1, 1, 16), mat(0, 0, 0, PI / 2, 0, 0, 0.36, 0.05, 0.36), s > 0 ? '#3a2422' : '#26303a', WD);
      T(torus(0.06), mat(0, 0, 0.02, 0, 0, 0, 0.36), RUST, IR);
      T(sph(8, 5), mat(0, 0, 0.03, 0, 0, 0, 0.1, 0.1, 0.07), RUST, IR);
    }
  },
  mourner(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 101);
    kneeler(A, R);
    if (R() > 0.5) {
      candle(A, 0.3, 0, 0.42, R(0.05, 0.12));
      candle(A, 0.38, 0, 0.36, 0.04, R() > 0.5);
    }
  },
  /** Saints, or what was sold to the abbey as saints. */
  relics(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 103);
    A(box(), mat(0, 0.3, -0.08, 0, 0, 0, 1.8, 0.6, 0.7), DRESSED, ST);
    for (const s of [-1, 0, 1]) A(archWall(0.6, 1.2, 0.44, 0.08, 0.6, 0.5), mat(s * 0.6, 0.6, -0.38), WALL, ST);
    A(box(), mat(0, 1.2, -0.42, 0, 0, 0, 1.8, 1.2, 0.04), '#3a1614', CL);
    A(box(), mat(0, 1.84, -0.1, 0, 0, 0, 1.92, 0.1, 0.74), DRESSED, ST);
    for (const s of [-1, 0, 1]) {
      A(box(), mat(s * 0.6, 0.7, -0.12, 0, 0, 0, 0.36, 0.06, 0.36), '#3a1614', CL);
      sk(A, mat(s * 0.6, 0.73, -0.1, 0, R(-0.2, 0.2), 0, 1.5), s ? '#8a6428' : BONE[2], s ? GILT : BN);
      A(torus(0.09), mat(s * 0.6, 1.0, -0.2, 0, 0, 0, 0.15), '#8a6428', GILT);
      candle(A, s * 0.6 + 0.17, 0.68, 0.06, 0.08);
    }
    for (let i = 0; i < 5; i++) A(cone(4), mat((i - 2) * 0.4, 1.98, -0.1, 0, 0.78, 0, 0.06, 0.2, 0.06), '#8a6428', GILT);
    lamp(p, 0, 1.1, 0.4, 9, 5, '#ffc070');
  },
  /** A stone in the floor with somebody under it. */
  ledger(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 105);
    A(box(), mat(0, 0.012, 0, 0, R(-0.02, 0.02), 0, 0.88, 0.05, 1.86), '#8a857a', ST);
    for (const s of [-1, 1]) {
      A(box(), mat(s * 0.36, 0.039, 0, 0, 0, 0, 0.02, 0.006, 1.66), '#1c1915', DK);
      A(box(), mat(0, 0.039, s * 0.83, 0, 0, 0, 0.72, 0.006, 0.02), '#1c1915', DK);
    }
    A(box(), mat(0, 0.039, -0.42, 0, 0, 0, 0.05, 0.006, 0.6), '#1c1915', DK);
    A(box(), mat(0, 0.039, -0.55, 0, 0, 0, 0.34, 0.006, 0.05), '#1c1915', DK);
    for (let i = 0; i < 5; i++) A(box(), mat(R(-0.03, 0.03), 0.039, 0.1 + i * 0.13, 0, 0, 0, R(0.3, 0.55), 0.006, 0.035), '#1c1915', DK);
  },
});

// ---- where everything goes ----------------------------------------------------------------
const Z = {
  hall: [
    ['bonewall', 2, 4],
    ['bonewall', 1, 1],
    ['none', 1, 4],
    ['bonepier', 1, 0.8],
    ['loculi', 2, 1.4, { set: 'bones' }],
    ['alcove', 1, 1.2, { what: 'monk' }],
    ['cage', 2, 0.8],
  ],
  room: [
    ['bonewall', 2, 5],
    ['bonepier', 1, 2],
    ['cage', 2, 1],
    ['alcove', 1, 1.2, { what: 'pyramid' }],
    ['none', 1, 1.5],
  ],
  start: [
    ['bonewall', 2, 4],
    ['bonepier', 1, 2.5],
    ['alcove', 1, 2.5, { what: 'monk' }],
  ],
  chapel: [
    ['bonewall', 2, 7],
    ['bonepier', 1, 2.4],
    ['alcove', 1, 1, { what: 'pyramid' }],
  ],
  boiling: [
    ['none', 1, 6],
    ['drain', 1, 1.5],
    ['cage', 2, 1.2],
    ['pier', 1, 1],
  ],
  brothers: [
    ['alcove', 1, 9, { what: 'monk' }],
    ['bonepier', 1, 1.2],
  ],
  pit: [
    ['bonewall', 2, 6],
    ['cage', 2, 3],
    ['bonepier', 1, 2],
  ],
  records: [
    ['none', 1, 4],
    ['pier', 1, 1.5],
    ['alcove', 1, 1.5, { what: 'pyramid' }],
    ['ashes', 2, 1.5],
  ],
  stacks: [
    ['bonewall', 2, 7],
    ['bonepier', 1, 1.5],
    ['cage', 2, 1.5],
  ],
  tomb: [
    ['alcove', 1, 4, { what: 'saint' }],
    ['bonepier', 1, 2.5],
    ['bonewall', 2, 2],
  ],
  odo: [
    ['none', 1, 5],
    ['loculi', 2, 2, { set: 'fresh' }],
    ['pier', 1, 1],
  ],
  watch: [
    ['none', 1, 4],
    ['pier', 1, 2.5],
    ['bonewall', 2, 2],
  ],
  cell: [
    ['none', 1, 4],
    ['loculi', 2, 3, { set: 'open' }],
    ['pier', 1, 1.5],
  ],
  secret: [
    ['bonewall', 2, 3],
    ['alcove', 1, 3, { what: 'saint' }],
    ['bonepier', 1, 2],
  ],
  vault: [
    ['bonewall', 2, 3],
    ['cage', 2, 2],
    ['bonepier', 1, 2],
  ],
  end: [
    ['bonewall', 2, 8],
    ['bonepier', 1, 3],
    ['cage', 2, 1.5],
  ],
};
export const LOOK = { zones: Z, arch: 'bonearch', drift: 'spill', bits: 'chips', litter: 1.7, dry: 1, stair: { sky: '#120f0c', dark: 1 } };
/** What stands in each room. Given the placing tools of `furnish`. */
export const ossuary = ({ r, m, put, wall, heap, some, pillars, more, tombAt, centre, mid }) => {
  const flat = { block: false },
    litter = (o, n) => some(o, 'bones', n, flat),
    ledgers = (o, n) => more(o, n, (x, z) => put(o, 'ledger', x, z, 1, 2, flat)),
    light = o => centre(o, 'chandelier', 1, 1, flat),
    P = o => pillars(o, 0, 'bonepillar');
  return {
    pillar: 'bonepillar',
    first: ['chapel', 'boiling', 'brothers', 'pit', ...r.shuffle(['records', 'stacks'])],
    USE: {
      start: o => {
        P(o);
        wall(o, 'bonelamp', 1);
        more(o, 1, (x, z) => put(o, 'bonestack', x, z, 2, 2));
        ledgers(o, 2);
        litter(o, 1);
      },
      chapel: o => {
        mid(o, 'bonealtar', 2);
        P(o);
        light(o);
        some(o, 'mourner', 4, { rot: PI - 0.3 });
        ledgers(o, 2);
        wall(o, 'bonelamp', 1, {}, 2);
        litter(o, 1);
      },
      boiling: o => {
        centre(o, 'cauldron', 2, 2);
        wall(o, 'dryrack', 2, {}, 2);
        more(o, 2, (x, z) => put(o, 'sorting', x, z, 2, 1));
        some(o, 'bucket', 2);
        heap(o, ['barrel'], 3);
        some(o, 'skullpile', 1, flat);
        litter(o, 2);
        some(o, 'shrouds', 1, { block: false, rot: 0 });
      },
      brothers: o => {
        P(o);
        light(o);
        for (let k = 0; k < 3; k++) more(o, 1, (x, z) => tombAt(o, x, z));
        some(o, 'mourner', 2, { rot: r.f(0.2, 1.3) });
        wall(o, 'bonelamp', 1);
        ledgers(o, 3);
      },
      pit: o => {
        centre(o, 'bonepit', 3, 3) || centre(o, 'bonestack', 2, 2);
        P(o);
        wall(o, 'bonelamp', 1);
        some(o, 'skullpile', 3, flat);
        litter(o, 4);
        heap(o, ['urn'], 3);
      },
      records: o => {
        wall(o, 'bookshelf', 1, {}, 5);
        more(o, 2, (x, z) => put(o, 'desk', x, z, 2, 1));
        wall(o, 'jars', 2);
        heap(o, ['crate'], 3);
        ledgers(o, 1);
        litter(o, 1);
      },
      stacks: o => {
        for (let k = 0; k < 3; k++) more(o, 1, (x, z) => put(o, 'bonestack', x, z, 2, 2));
        more(o, 1, (x, z) => put(o, 'sorting', x, z, 2, 1));
        wall(o, 'bonelamp', 1);
        some(o, 'skullpile', 3, flat);
        litter(o, 3);
      },
      odo: o => {
        mid(o, 'larder', 2);
        wall(o, 'linen', 2, {}, 3);
        wall(o, 'bonelamp', 1);
        heap(o, ['barrel'], 4);
        if (o.w * o.h > 60) heap(o, ['barrel', 'crate'], 4);
        more(o, 2, (x, z) => put(o, 'shrouds', x, z, 1, 2, { block: false, rot: 0 }));
        some(o, 'bucket', 1);
        more(o, 1, (x, z) => put(o, 'shrouds', x, z, 1, 2, { block: false, rot: 0 }));
        litter(o, 2);
      },
      tomb: o => {
        P(o);
        wall(o, 'bonelamp', 1, {}, 2);
        wall(o, 'statue', 1, {}, 2);
        some(o, 'mourner', 2, { rot: r.f(0.2, 1.3) });
        ledgers(o, 2);
      },
      watch: o => {
        mid(o, 'armsrack', 2);
        wall(o, 'armsrack', 2);
        wall(o, 'brazier', 1, {}, 1);
        some(o, 'brazier', 1);
        heap(o, ['crate', 'barrel'], 3);
        wall(o, 'statue', 1);
        ledgers(o, 1);
      },
      cell: o => {
        more(o, 2, (x, z) => put(o, 'toppled', x, z, 2, 1));
        wall(o, 'coffinlean', 1, {}, 2);
        more(o, 1, (x, z) => put(o, 'coffins', x, z, 2, 1));
        wall(o, 'votive', 1);
        litter(o, 4);
      },
      secret: o => {
        mid(o, 'relics', 2);
        wall(o, 'bonelamp', 1);
        some(o, 'mourner', 2, { rot: r.f(0.2, 1.3) });
        heap(o, ['urn'], 3);
        ledgers(o, 1);
      },
      vault: o => {
        mid(o, 'relics', 2);
        heap(o, ['crate'], 4);
        wall(o, 'bookshelf', 1, {}, 2);
        wall(o, 'bonelamp', 1);
        litter(o, 1);
      },
      end: o => {
        mid(o, 'bonethrone', 2);
        P(o);
        light(o);
        some(o, 'mourner', 3, { rot: r.f(0.2, 1.3) });
        wall(o, 'bonelamp', 1, {}, 2);
        some(o, 'skullpile', 3, flat);
        ledgers(o, 3);
        litter(o, 3);
      },
    },
  };
};

// The Undercroft: burial walls, decay, and what each of its rooms was once used for.
// `dress` only adds scenery to a finished map, so it applies to every save. `furnish` decides what stands in the
// rooms and is part of the layout, so it is used only for levels that have never been entered.
import * as THREE from 'three';
import { mat, box, sph, cyl, cone, torus, rock, loft } from './models.js';
// patterns: 2 wood, 4 cloth, 5 masonry, 8 old wet stone
export const SM = [0, 0.8, 0, 5],
  ST = [0, 0.72, 0, 8],
  WD = [0, 0.85, 0, 2],
  IR = [0.8, 0.62, 0, 0],
  CL = [0, 0.95, 0, 4],
  BN = [0, 0.7, 0, 0],
  DK = [0, 1, 0, 0],
  GL = k => [0, 0.5, k, 0],
  CLAY = [0, 0.7, 0, 0],
  EARTH = [0, 0.95, 0, 0],
  DIRT = [0, 0.92, 0, 8];
export const WALL = '#6b655c',
  DRESSED = '#7d776c',
  BONE = ['#9c8c68', '#8a7a58', '#a89a78'],
  SHROUD = ['#6f6650', '#5f5745', '#7a705a'],
  ROT = '#2e2118',
  BOARD = '#46331f',
  SOIL = '#2a2018',
  RUST = '#4a3428',
  PI = Math.PI;
const gc = {},
  memo = (k, f) => (gc[k] ||= f());
export const seeded = (a, b, c = 0) => {
  let s = (Math.abs((a * 7919 + b * 104729 + c * 1299721) | 0) % 2147483646) + 1;
  for (let i = 0; i < 4; i++) s = (s * 48271) % 2147483647;
  return (lo = 0, hi = 1) => {
    s = (s * 48271) % 2147483647;
    return lo + (s / 2147483647) * (hi - lo);
  };
};
export const on = (A, M) => (g, m, c, mr) => A(g, M.clone().multiply(m), c, mr);
export const pick = (R, l) => l[Math.floor(R(0, l.length - 1e-6))];
/** A slab of wall `w` wide and `H` high with an arched opening cut through it. */
export const archWall = (w, H, ow, oy, oh, d) =>
  memo(`a${[w, H, ow, oy, oh, d]}`, () => {
    const s = new THREE.Shape(),
      h = new THREE.Path(),
      r = ow / 2;
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(w / 2, H);
    s.lineTo(-w / 2, H);
    h.moveTo(-r, oy);
    h.lineTo(-r, oy + oh);
    for (let i = 1; i <= 10; i++) {
      const a = PI - (i / 10) * PI;
      h.lineTo(Math.cos(a) * r, oy + oh + Math.sin(a) * r);
    }
    h.lineTo(r, oy);
    s.holes.push(h);
    return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 });
  });

/** A smooth, lumpy heap. */
export const mound = k =>
  memo('mound' + k, () => {
    const g = new THREE.SphereGeometry(1, 26, 14),
      P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i),
        y = P.getY(i),
        z = P.getZ(i),
        q =
          1 +
          0.13 * Math.sin(x * 4.1 + k * 2) * Math.cos(z * 3.7 + k) +
          0.08 * Math.sin(x * 9 + z * 7 + k * 3) +
          0.05 * Math.sin(y * 13 + z * 11 + k);
      P.setXYZ(i, x * q, y * q, z * q);
    }
    g.computeVertexNormals();
    return g;
  });
// ---- the dead ----------------------------------------------------------------------
export function skull(A, m, c = BONE[0]) {
  const B = on(A, m);
  B(sph(8, 6), mat(0, 0.09, 0, 0, 0, 0, 0.078, 0.083, 0.096), c, BN);
  B(box(), mat(0, 0.032, 0.05, 0, 0, 0, 0.07, 0.05, 0.07), c, BN);
  for (const s of [-1, 1]) B(sph(5, 4), mat(s * 0.031, 0.084, 0.08, 0, 0, 0, 0.021), '#0a0806', DK);
  B(box(), mat(0, 0.058, 0.094, 0, 0, 0, 0.016, 0.026, 0.01), '#0a0806', DK);
}
export const stick = (B, x0, y0, z0, x1, y1, z1, r, c, mr = BN, s = 5) => {
  const d = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0),
    L = d.length() || 0.001;
  B(
    cyl(1, 1, s),
    new THREE.Matrix4().compose(
      new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.multiplyScalar(1 / L)),
      new THREE.Vector3(r, L, r),
    ),
    c,
    mr,
  );
};
/** A skeleton on its back along x, with its head at +x. */
function skeleton(B, R, o = {}) {
  const c = pick(R, BONE);
  skull(B, mat(0.74, 0.0, R(-0.05, 0.05), 0, PI / 2 + R(-0.8, 0.8), R(-0.4, 0.4)), c);
  stick(B, -0.02, 0.05, 0, 0.6, 0.06, 0, 0.022, c);
  for (let i = 0; i < 5; i++)
    B(torus(0.09, PI), mat(0.2 + i * 0.075, 0.03, 0, 0, PI / 2 + R(-0.1, 0.1), 0, 0.12 - Math.abs(i - 2) * 0.012, 0.13, 0.12), c, BN);
  B(sph(7, 5), mat(-0.05, 0.05, 0, 0, 0, 0, 0.07, 0.05, 0.13), c, BN);
  for (const s of [-1, 1]) {
    stick(B, -0.08, 0.05, s * 0.08, -0.45, 0.05, s * R(0.08, 0.15), 0.021, c);
    stick(B, -0.47, 0.05, s * 0.1, -0.82, 0.04, s * R(0.06, 0.16), 0.018, c);
    if (o.hang && s > 0) {
      stick(B, 0.5, 0.07, 0.16, 0.44, 0.05, 0.4, 0.017, c);
      stick(B, 0.44, 0.05, 0.4, 0.42, -0.24, 0.46, 0.015, c);
      for (let i = 0; i < 3; i++) stick(B, 0.4 + i * 0.02, -0.24, 0.46, 0.39 + i * 0.025, -0.34, 0.47, 0.006, c);
    } else {
      stick(B, 0.5, 0.05, s * 0.15, 0.24, 0.05, s * 0.22, 0.017, c);
      stick(B, 0.24, 0.05, s * 0.22, 0.02, 0.08, s * 0.08, 0.015, c);
    }
  }
}
/** A body wound in cloth, along x. */
export function shroud(B, R) {
  const c = pick(R, SHROUD),
    T = on(B, mat(0, 0.13, 0, 0, 0, -PI / 2)),
    g = memo('shroud', () =>
      loft(
        [
          [-0.86, 0.05, 0.06],
          [-0.76, 0.085, 0.09],
          [-0.55, 0.08, 0.09],
          [-0.2, 0.11, 0.12],
          [0.05, 0.135, 0.15],
          [0.36, 0.14, 0.2],
          [0.52, 0.11, 0.15],
          [0.6, 0.075, 0.08],
          [0.7, 0.105, 0.1],
          [0.82, 0.085, 0.075],
          [0.87, 0.03, 0.03],
        ],
        11,
      ),
    );
  T(g, mat(), c, CL);
  for (const [y, a, b] of [
    [-0.6, 0.087, 0.097],
    [-0.2, 0.117, 0.127],
    [0.2, 0.146, 0.183],
    [0.6, 0.083, 0.088],
  ])
    T(cyl(1, 1, 11), mat(0, y, 0, 0, 0, R(-0.12, 0.12), a, 0.028, b), '#3a3022', CL);
  if (R() > 0.55) B(sph(7, 5), mat(R(-0.1, 0.3), 0.16, 0.05, 0, 0, 0, 0.13, 0.1, 0.12), '#2c1a12', CL);
}
export function urn(B, x, y, z, s, R) {
  const c = pick(R, ['#5a4636', '#4b3a30', '#635a4c', '#3f3a36', '#6a4a34']),
    k = Math.floor(R(0, 3));
  const g = memo('urn' + k, () =>
    loft(
      [
        [
          [0, 0.5, 0.5],
          [0.1, 0.45, 0.45],
          [0.55, 1, 1],
          [1.05, 0.95, 0.95],
          [1.45, 0.5, 0.5],
          [1.6, 0.62, 0.62],
        ],
        [
          [0, 0.6, 0.6],
          [0.4, 0.95, 0.95],
          [0.8, 1, 1],
          [1.2, 0.8, 0.8],
          [1.3, 0.62, 0.62],
          [1.5, 0.66, 0.66],
        ],
        [
          [0, 0.45, 0.45],
          [0.3, 0.6, 0.6],
          [0.9, 1, 1],
          [1.25, 0.7, 0.7],
          [1.7, 0.4, 0.4],
          [1.85, 0.55, 0.55],
        ],
      ][k],
      9,
    ),
  );
  const M = mat(x, y, z, 0, R(0, 6), R(-0.05, 0.05), s);
  B(g, M, c, CLAY);
  const h = [1.6, 1.5, 1.85][k];
  if (R() > 0.35) {
    B(cone(8), M.clone().multiply(mat(0, h + 0.14, 0, 0, 0, 0, 0.62, 0.3, 0.62)), c, CLAY);
    B(sph(5, 4), M.clone().multiply(mat(0, h + 0.32, 0, 0, 0, 0, 0.12)), c, CLAY);
  } else B(cyl(1, 1, 8), M.clone().multiply(mat(0, h, 0, 0, 0, 0, 0.5, 0.02, 0.5)), '#070605', DK);
}
function shards(B, R, n = 7, sp = 0.35) {
  const c = pick(R, ['#5a4636', '#4b3a30', '#635a4c']);
  for (let i = 0; i < n; i++)
    B(
      memo('shard', () => new THREE.SphereGeometry(1, 5, 3, 0, 1.5, 0.7, 1)),
      mat(R(-sp, sp), 0.02, R(-sp, sp), R(0, 6), R(0, 6), 0, R(0.07, 0.16)),
      c,
      CLAY,
    );
  B(sph(6, 4), mat(0, 0.0, 0, 0, 0, 0, sp * 0.7, 0.035, sp * 0.6), '#4a4640', EARTH);
}
export function candle(B, x, y, z, h, lit = 1, r = 0.024) {
  B(cyl(1, 1.2, 7), mat(x, y + h / 2, z, 0, 0, 0, r, h, r), '#a89c78', [0, 0.5, lit ? 0.25 : 0, 0]);
  B(sph(6, 4), mat(x, y + 0.008, z, 0, 0, 0, r * 2.3, 0.014, r * 2), '#94896a', [0, 0.5, 0, 0]);
  if (lit) B(cone(5), mat(x, y + h + 0.03, z, 0, 0, 0, 0.01, 0.055, 0.01), '#ffc46a', GL(6));
}
function web(B, R, s = 1) {
  const c = '#5d5d5a',
    n = 6,
    P = [];
  for (let i = 0; i < n; i++) {
    const a = ((i / (n - 1)) * PI) / 2;
    P.push([Math.cos(a), -Math.sin(a)]);
    stick(B, 0, 0, 0, Math.cos(a) * s, -Math.sin(a) * s, 0.03, 0.0035, c, CL, 3);
  }
  for (let k = 1; k < 6; k++)
    for (let i = 0; i < n - 1; i++) {
      if (R() > 0.85) continue;
      const q = ((s * k) / 6) * R(0.92, 1.04);
      stick(B, P[i][0] * q, P[i][1] * q, 0.015, P[i + 1][0] * q, P[i + 1][1] * q - 0.015 * k * s, 0.015, 0.0028, c, CL, 3);
    }
}

// ---- burial walls. Each stands at the foot of a wall that faces +z, and is cut back into the rock -------
const HOLES = [
  [0.3, 0.92],
  [1.05, 1.64],
  [1.77, 2.32],
];
function grave(B, R, y0, y1, kind) {
  const h = y1 - y0,
    C = on(B, mat(0, y0, -0.36));
  if (kind === 'sealed' || kind === 'cracked') {
    const c = pick(R, ['#7a746a', '#6c675e', '#827a6c']);
    if (kind === 'sealed') B(box(), mat(0, (y0 + y1) / 2, -0.06, R(-0.02, 0.02), 0, 0, 1.76, h + 0.02, 0.1), c, ST);
    else {
      B(box(), mat(-0.42, (y0 + y1) / 2 - 0.02, -0.07, 0.04, 0, 0.02, 0.92, h - 0.02, 0.09), c, ST);
      B(box(), mat(0.5, y0 + 0.12, -0.02, -0.5, 0, -0.24, 0.62, 0.3, 0.08), c, ST);
      skull(B, mat(0.45, y0 + 0.16, -0.34, 0, R(-0.6, 0.6), 0), BONE[1]);
    }
    const x = kind === 'sealed' ? 0 : -0.42,
      w = kind === 'sealed' ? 0.55 : 0.3;
    for (let l = 0; l < 3; l++)
      for (let i = 0, X = -w; X < w; i++) {
        const L = R(0.05, 0.16);
        B(box(), mat(x + X + L / 2, y1 - 0.16 - l * 0.12, -0.005, 0, 0, 0, L, 0.035, 0.012), '#17140f', DK);
        X += L + 0.05;
      }
    return;
  }
  if (kind === 'shroud') shroud(on(C, mat(0, 0, 0.04, 0, R() > 0.5 ? PI : 0, 0)), R);
  if (kind === 'bones' || kind === 'hang') skeleton(on(C, mat(0, 0.01, 0.02, 0, 0, 0)), R, { hang: kind === 'hang' });
  if (kind === 'skulls')
    for (let l = 0; l < 3; l++)
      for (let i = 0; i < 9 - l; i++)
        if (R() > 0.07)
          skull(
            C,
            mat(-0.74 + l * 0.09 + i * 0.186, l * 0.155, 0.16 - l * 0.06 + R(-0.02, 0.02), 0, R(-0.35, 0.35), R(-0.1, 0.1), 1.05),
            pick(R, BONE),
          );
  if (kind === 'long')
    for (let i = 0; i < 26; i++) {
      const x = -0.78 + (i % 13) * 0.13;
      C(
        cyl(0.9, 0.9, 6),
        mat(x, 0.06 + Math.floor(i / 13) * 0.12 + R(-0.01, 0.01), 0.05, PI / 2, 0, 0, 0.045, 0.56, 0.045),
        pick(R, BONE),
        BN,
      );
      C(sph(5, 4), mat(x, 0.06 + Math.floor(i / 13) * 0.12, 0.34, 0, 0, 0, 0.055), pick(R, BONE), BN);
    }
  if (kind === 'coffin') {
    C(box(), mat(0, 0.17, 0, 0, R(-0.04, 0.04), 0, 1.66, 0.32, 0.44), ROT, WD);
    C(box(), mat(0, 0.35, 0, 0, R(-0.04, 0.04), 0, 1.72, 0.05, 0.5), BOARD, WD);
  }
  if (kind === 'empty') {
    C(rock(1), mat(R(-0.5, 0.5), 0.02, 0, 0, 0, 0, 0.3, 0.05, 0.2), SOIL, EARTH);
    if (R() > 0.4) web(on(B, mat(-0.85, y1 - 0.02, -0.03)), R, 0.5);
  }
}
const DEAD = {
  mixed: ['sealed', 'sealed', 'shroud', 'shroud', 'bones', 'hang', 'cracked', 'empty', 'coffin', 'skulls'],
  bones: ['skulls', 'skulls', 'long', 'long', 'bones'],
  fresh: ['shroud', 'shroud', 'shroud', 'coffin', 'empty', 'sealed'],
  open: ['empty', 'empty', 'cracked', 'bones', 'hang'],
};
/** Further things that can stand in an alcove, by name: (wall, recess, random, piece). */
export const NICHE = {};
const WALLS = {
  /** Three graves, one above another. */
  loculi(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 3),
      W = 2;
    const B = A;
    let y = 0;
    for (const [a, b] of [...HOLES, [2.6, 2.6]]) {
      B(box(), mat(0, (y + a) / 2, -0.35, 0, 0, 0, W, a - y, 0.78), WALL, SM);
      if (y) B(box(), mat(0, y + 0.035, 0.035, 0, 0, R(-0.008, 0.008), W - 0.1, 0.07, 0.1), DRESSED, ST);
      y = b;
    }
    for (const s of [-1, 1]) {
      B(box(), mat(s * 0.96, 1.3, -0.34, 0, 0, 0, 0.15, 2.6, 0.82), WALL, SM);
      B(box(), mat(s * 0.97, 1.3, 0.05, 0, 0, 0, 0.12, 2.6, 0.1), DRESSED, ST);
    }
    B(box(), mat(0, 1.3, -0.72, 0, 0, 0, W, 2.6, 0.05), '#1a1714', SM);
    B(box(), mat(0, 2.5, 0.03, 0, 0, 0, W, 0.2, 0.16), DRESSED, ST);
    for (const [a, b] of HOLES) grave(B, R, a, b, pick(R, DEAD[p.set || 'mixed']));
    if (R() > 0.6) roots(on(B, mat(R(-0.7, 0.7), 2.55, 0.06)), R);
  },
  /** A wall of small pigeonholes, each with somebody's ashes in it. */
  ashes(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 5),
      W = p.w,
      n = Math.round(W * 2.5),
      cw = (W - 0.2) / n,
      rows = 5,
      rh = 0.43,
      y0 = 0.3;
    A(box(), mat(0, 0.15, -0.35, 0, 0, 0, W, 0.3, 0.8), WALL, SM);
    A(box(), mat(0, 2.525, -0.35, 0, 0, 0, W, 0.15, 0.84), DRESSED, ST);
    A(box(), mat(0, 1.3, -0.5, 0, 0, 0, W, 2.6, 0.05), '#191613', SM);
    for (let i = 0; i <= n; i++)
      A(box(), mat(-W / 2 + 0.1 + i * cw, 1.38, -0.23, 0, 0, 0, i % n ? 0.055 : 0.2, 2.16, 0.54), i % n ? DRESSED : WALL, ST);
    for (let j = 0; j <= rows; j++) A(box(), mat(0, y0 + j * rh, -0.21, 0, 0, 0, W - 0.1, 0.055, 0.56), DRESSED, ST);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < n; i++) {
        const x = -W / 2 + 0.1 + (i + 0.5) * cw,
          y = y0 + j * rh + 0.03,
          k = R();
        if (k < 0.6) urn(A, x, y, -0.2, R(0.095, 0.125), R);
        else if (k < 0.69) skull(A, mat(x, y, -0.17, 0, R(-0.5, 0.5), 0, 1.1), pick(R, BONE));
        else if (k < 0.77) {
          A(box(), mat(x, y + rh / 2 - 0.03, 0.0, 0, 0, 0, cw - 0.05, rh - 0.06, 0.04), '#746d61', ST);
          A(box(), mat(x, y + rh / 2, 0.024, 0, 0, 0, cw * 0.5, 0.03, 0.006), '#15120e', DK);
          A(box(), mat(x, y + rh / 2 - 0.08, 0.024, 0, 0, 0, cw * 0.35, 0.03, 0.006), '#15120e', DK);
        } else if (k < 0.83) {
          candle(A, x, y, -0.1, R(0.04, 0.12), R() > 0.5);
        } else if (k < 0.9) shards(on(A, mat(x, y, -0.18)), R, 4, 0.1);
      }
  },
  /** An arched recess: a saint, a coffin on its end, a man who was walled in, or candles. */
  alcove(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 7),
      k = p.what || pick(R, ['saint', 'saint', 'coffin', 'walled', 'candles']);
    A(archWall(1, 2.6, 0.7, 0.32, 1.45, 0.74), mat(0, 0, -0.72), WALL, SM);
    A(box(), mat(0, 1.3, -0.74, 0, 0, 0, 1, 2.6, 0.05), '#1b1815', SM);
    for (const s of [-1, 1]) {
      A(box(), mat(s * 0.42, 1.04, 0.05, 0, 0, 0, 0.13, 1.46, 0.12), DRESSED, ST);
      A(box(), mat(s * 0.42, 1.8, 0.06, 0, 0, 0, 0.2, 0.1, 0.18), DRESSED, ST);
      for (let i = 0; i < 4; i++) {
        const a = (((i + 0.5) / 4) * PI) / 2;
        A(box(), mat(s * Math.cos(a) * 0.43, 1.82 + Math.sin(a) * 0.43, 0.05, 0, 0, s * a, 0.13, 0.165, 0.12), DRESSED, ST);
      }
    }
    A(box(), mat(0, 0.28, -0.1, 0, 0, 0, 0.94, 0.12, 0.5), DRESSED, ST);
    A(box(), mat(0, 2.5, 0.03, 0, 0, 0, 1, 0.2, 0.16), DRESSED, ST);
    const C = on(A, mat(0, 0.34, -0.36));
    NICHE[k]?.(A, C, R, p);
    if (k === 'saint') {
      const c = '#6f6a60';
      C(cyl(1, 1.1, 10), mat(0, 0.06, 0, 0, 0, 0, 0.24, 0.12, 0.22), c, ST);
      C(
        loft(
          [
            [0.1, 0.19, 0.17],
            [0.5, 0.15, 0.13],
            [0.85, 0.13, 0.11],
            [1.1, 0.17, 0.12],
            [1.22, 0.09, 0.08],
            [1.28, 0.05, 0.05],
          ],
          11,
        ),
        mat(),
        c,
        ST,
      );
      if (R() > 0.35) C(sph(9, 7), mat(0, 1.4, 0.01, 0.15, 0, 0, 0.08, 0.105, 0.09), c, ST);
      C(box(), mat(0, 0.92, 0.13, -0.5, 0, 0, 0.2, 0.07, 0.12), c, ST);
      if (R() > 0.4) for (let i = 0; i < 4; i++) candle(A, -0.24 + i * 0.16, 0.34, -0.02, R(0.03, 0.1), R() > 0.72);
    }
    if (k === 'coffin') {
      const T = on(C, mat(0, 0, -0.12, -0.09, 0, R(-0.05, 0.05)));
      coffin(T, R, 1);
    }
    if (k === 'walled') {
      const T = on(C, mat(0, 0.02, -0.02));
      const c = pick(R, BONE);
      skull(T, mat(0.04, 1.13, 0.04, 0.35, R(-0.5, 0.5), 0.2), c);
      stick(T, 0, 0.55, 0, 0.02, 1.12, 0, 0.024, c);
      for (let i = 0; i < 5; i++) T(torus(0.09, 5.2), mat(0, 0.72 + i * 0.075, 0.02, PI / 2, 0, 2.1, 0.13, 0.1, 0.13), c, BN);
      T(sph(7, 5), mat(0, 0.52, 0, 0, 0, 0, 0.13, 0.07, 0.08), c, BN);
      for (const s of [-1, 1]) {
        stick(T, s * 0.08, 0.5, 0, s * 0.1, 0.26, 0.1, 0.021, c);
        stick(T, s * 0.1, 0.26, 0.1, s * 0.09, 0, 0.02, 0.018, c);
        stick(T, s * 0.16, 1.03, 0, s * 0.24, 1.3, 0.1, 0.017, c);
        stick(T, s * 0.24, 1.3, 0.1, s * 0.22, 1.55, 0.06, 0.015, c);
        for (let i = 0; i < 6; i++) T(torus(0.3), mat(s * 0.22, 1.56 + i * 0.035, 0.05, 0, (i % 2) * 1.57, 0, 0.026), RUST, IR);
      }
      T(box(), mat(0, 0.32, 0.03, 0, 0, 0.1, 0.3, 0.3, 0.16), '#2a231a', CL);
    }
    if (k === 'candles') {
      for (let i = 0; i < 9; i++) candle(A, -0.26 + (i % 5) * 0.13, 0.34, -0.12 - Math.floor(i / 5) * 0.16, R(0.05, 0.24), i % 4 !== 3);
      skull(A, mat(0.02, 0.34, -0.45, 0, 0.2, 0, 1.2));
      (p.em ||= []).push({ k: 'light', x: 0, y: 0.95, z: 0.25, a: ['#ff9a48', 7, 5, 0.7] });
    }
  },
  /** A drain that has been weeping down the wall for a very long time. */
  drain(A, p) {
    A(archWall(1, 2.6, 0.56, 0.42, 0.16, 0.5), mat(0, 0, -0.47), WALL, SM);
    A(box(), mat(0, 1.2, -0.5, 0, 0, 0, 1, 2.4, 0.05), '#050605', DK);
    for (let i = 0; i < 4; i++) A(cyl(1, 1, 6), mat(-0.17 + i * 0.113, 0.64, -0.05, 0, 0, 0, 0.018, 0.6, 0.018), RUST, IR);
    for (const y of [0.5, 0.72]) A(box(), mat(0, y, -0.05, 0, 0, 0, 0.54, 0.03, 0.03), RUST, IR);
    A(box(), mat(0, 0.4, 0.05, 0.2, 0, 0, 0.7, 0.07, 0.24), DRESSED, ST);
    A(
      loft(
        [
          [0, 0.24, 0.02],
          [0.2, 0.2, 0.025],
          [0.41, 0.23, 0.03],
        ],
        10,
      ),
      mat(0, 0, 0.06),
      '#1a2616',
      [0, 0.12, 0, 0],
    );
    A(mound(1), mat(0, 0, 0.35, 0, 0, 0, 0.5, 0.007, 0.38), '#0b0f0a', [0, 0.16, 0, 0]);
    p.drip = 1;
  },
  /** A half-column with the stump of a broken rib. */
  pier(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 9);
    A(box(), mat(0, 0.16, 0.08, 0, 0, 0, 0.56, 0.32, 0.4), DRESSED, ST);
    for (let i = 0; i < 5; i++) A(cyl(1, 1, 9), mat(R(-0.008, 0.008), 0.32 + (i + 0.5) * 0.35, 0.05, 0, i, 0, 0.19, 0.345, 0.17), WALL, ST);
    A(cyl(1.35, 1, 9), mat(0, 2.16, 0.06, 0, 0, 0, 0.2, 0.18, 0.18), DRESSED, ST);
    A(box(), mat(0, 2.34, 0.1, 0, 0, 0, 0.56, 0.18, 0.42), DRESSED, ST);
  },
  roots(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 11);
    for (let i = 0; i < 3; i++) roots(on(A, mat(R(-0.4, 0.4), 2.6, 0.06)), R);
  },
  arch(A, p) {
    for (const s of [-1, 1]) {
      A(box(), mat(s * 0.87, 0.14, 0, 0, 0, 0, 0.36, 0.28, 0.62), DRESSED, ST);
      A(box(), mat(s * 0.88, 1.0, 0, 0, 0, 0, 0.26, 1.8, 0.46), WALL, SM);
      A(box(), mat(s * 0.85, 1.92, 0, 0, 0, 0, 0.36, 0.16, 0.58), DRESSED, ST);
    }
    for (let i = 0; i < 11; i++) {
      const a = ((i + 0.5) / 11) * PI;
      A(
        box(),
        mat(Math.cos(a) * 0.86, 1.98 + Math.sin(a) * 0.62, 0, 0, 0, a + (a > PI / 2 ? 0.12 : -0.12), 0.27, 0.31, 0.44),
        i % 2 ? WALL : DRESSED,
        ST,
      );
    }
  },
  /** The way back up, with the last of the evening at the top of it. */
  stairway(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 19);
    A(archWall(3, 2.6, 1.5, 0.01, 1.2, 0.5), mat(0, 0, -0.48), WALL, SM);
    for (const s of [-1, 1]) {
      A(box(), mat(s * 0.82, 1.3, -1.1, 0, 0, 0, 0.16, 2.6, 1.3), WALL, SM);
      for (let i = 0; i < 4; i++) A(box(), mat(s * 0.87, 0.16 + i * 0.3, 0.06, 0, 0, 0, i % 2 ? 0.2 : 0.3, 0.285, 0.14), DRESSED, ST);
      A(box(), mat(s * 0.87, 1.27, 0.09, 0, 0, 0, 0.34, 0.12, 0.2), DRESSED, ST);
    }
    for (let i = 0; i < 11; i++) {
      const a = ((i + 0.5) / 11) * PI;
      A(box(), mat(Math.cos(a) * 0.87, 1.32 + Math.sin(a) * 0.87, 0.06, 0, 0, a, 0.24, 0.235, 0.14), i % 2 ? WALL : DRESSED, ST);
    }
    A(box(), mat(0, 2.52, 0.04, 0, 0, 0, 3, 0.16, 0.14), DRESSED, ST);
    for (let i = 0; i < 9; i++)
      A(box(), mat(R(-0.01, 0.01), 0.08 + i * 0.085, 0.42 - i * 0.2, 0, R(-0.012, 0.012), 0, 1.5, 0.17 * (i + 1), 0.21), DRESSED, ST);
    A(box(), mat(0, 1.6, -1.72, 0, 0, 0, 1.6, 2.2, 0.04), p.sky || '#40557e', p.dark ? DK : [0, 1, 0.16, 0]);
    roots(on(A, mat(-0.5, 2.1, 0.16)), R);
    roots(on(A, mat(0.9, 2.5, 0.16)), R);
    for (let i = 0; i < 8; i++) A(rock(i % 5), mat(R(-0.7, 0.7), 0.03, R(0.55, 0.9), i, i, 0, R(0.03, 0.09)), WALL, ST);
    if (!p.dark) (p.em ||= []).push({ k: 'light', x: 0, y: 1.9, z: -0.75, a: ['#8fb0ff', 11, 6, 0] });
  },
  web(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 13);
    web(on(A, mat(0.02, 2.5, 0.05, 0, -0.12, 0)), R, R(0.55, 0.95));
    web(on(A, mat(0.05, 2.5, 0.02, 0, -PI / 2 + 0.12, 0)), R, R(0.45, 0.8));
  },
  /** Earth washed down against the walls. */
  drift(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 15);
    for (let i = 0; i < 3; i++)
      A(
        mound(i),
        mat(R(-0.4, 0.4), 0, R(-0.42, -0.15), 0, R(0, 6), 0, R(0.22, 0.5), R(0.05, 0.14), R(0.14, 0.3)),
        pick(R, [SOIL, '#231d16', '#2c261e']),
        DIRT,
      );
    for (let i = 0; i < 4; i++) A(rock(i % 5), mat(R(-0.45, 0.45), 0.03, R(-0.4, 0.3), i, i, 0, R(0.03, 0.08)), WALL, ST);
  },
  bits(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 17),
      k = R();
    if (k < 0.4) {
      for (let i = 0; i < 5; i++) {
        const a = R(0, 6.28),
          x = R(-0.35, 0.35),
          z = R(-0.35, 0.35),
          L = R(0.07, 0.17);
        stick(A, x, 0.025, z, x + Math.cos(a) * L, 0.025, z + Math.sin(a) * L, 0.015, pick(R, BONE));
      }
      if (R() > 0.45) skull(A, mat(R(-0.2, 0.2), 0, R(-0.2, 0.2), 0.2, R(0, 6), R(-0.6, 0.6)), pick(R, BONE));
    } else if (k < 0.6) shards(A, R, 6, 0.3);
    else if (k < 0.75) {
      A(sph(8, 4), mat(0, 0.01, 0, 0, R(0, 6), 0, 0.34, 0.035, 0.2), '#231d16', CL);
      A(sph(7, 4), mat(0.15, 0.02, 0.1, 0, 1, 0, 0.2, 0.05, 0.11), '#2b241b', CL);
    } else
      for (let i = 0; i < 8; i++)
        A(rock(i % 5), mat(R(-0.4, 0.4), 0.02, R(-0.4, 0.4), i, i, 0, R(0.03, 0.11)), pick(R, [WALL, DRESSED, SOIL]), ST);
  },
};
function roots(B, R) {
  for (let i = 0; i < 4; i++) {
    let x = R(-0.15, 0.15),
      y = 0,
      z = 0,
      r = R(0.012, 0.026);
    const n = 3 + Math.floor(R(0, 4));
    for (let k = 0; k < n; k++) {
      const X = x + R(-0.13, 0.13),
        Y = y - R(0.16, 0.32),
        Z = Math.max(0.0, z + R(-0.03, 0.05));
      stick(B, x, y, z, X, Y, Z, r, '#2a1f16', WD);
      if (R() > 0.6) stick(B, X, Y, Z, X + R(-0.18, 0.18), Y - 0.15, Z + 0.02, r * 0.5, '#2a1f16', WD, 4);
      x = X;
      y = Y;
      z = Z;
      r *= 0.78;
    }
  }
}
/** A plain wooden coffin standing on its foot, with its face to +z. */
function coffin(B, R, up) {
  const g = memo('coffin', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.17, 0);
    s.lineTo(0.17, 0);
    s.lineTo(0.29, 1.25);
    s.lineTo(0.18, 1.72);
    s.lineTo(-0.18, 1.72);
    s.lineTo(-0.29, 1.25);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.32, bevelEnabled: false });
  });
  const c = pick(R, [ROT, BOARD, '#3a2a1c']);
  B(g, mat(0, 0, 0), c, WD);
  B(g, mat(0, -0.02, 0.32, 0, 0, 0, 1.06, 1.02, 0.12), c, WD);
  B(box(), mat(0, 1.05, 0.37, 0, 0, 0, 0.05, 0.7, 0.02), '#5a5248', IR);
  B(box(), mat(0, 1.2, 0.37, 0, 0, 0, 0.26, 0.05, 0.02), '#5a5248', IR);
  for (const s of [-1, 1]) for (const y of [0.25, 1.4]) B(sph(4, 3), mat(s * 0.14, y, 0.365, 0, 0, 0, 0.018), '#5a5248', IR);
}

// ---- furniture -----------------------------------------------------------------------
export const CRYPT = {
  /** Free-standing shelves, with the ashes of several families. */
  urnrack(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 21),
      W = 1.84,
      fallen = p.v === 0;
    for (const s of [-1, 0, 1]) for (const z of [-0.2, 0.2]) A(box(), mat((s * W) / 2, 0.9, z, 0, 0, 0, 0.08, 1.8, 0.08), BOARD, WD);
    for (let j = 0; j < 4; j++) {
      const y = 0.16 + j * 0.5,
        sl = j === 2 && fallen ? 0.13 : R(-0.012, 0.012);
      A(box(), mat(0, y, 0, 0, 0, sl, W + 0.06, 0.05, 0.5), BOARD, WD);
      if (j === 3) {
        if (R() > 0.4) skull(A, mat(R(-0.6, 0.6), y + 0.02, 0, 0, R(-0.4, 0.4), 0, 1.15));
      }
      for (let i = 0; i < 6; i++)
        if (R() > (fallen ? 0.5 : 0.13)) {
          const x = -0.75 + i * 0.3;
          urn(A, x + R(-0.03, 0.03), y + 0.03 + x * sl, R(-0.05, 0.05), R(0.1, 0.145), R);
        }
    }
    if (fallen) shards(on(A, mat(0.4, 0, 0.5)), R, 9, 0.4);
    if (R() > 0.4) web(on(A, mat(-W / 2, 1.65, 0.24)), R, 0.45);
  },
  jars(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 23),
      W = 1.8;
    A(box(), mat(0, 0.95, -0.28, 0, 0, 0, W, 1.9, 0.04), '#241a12', WD);
    for (const s of [-1, 1]) A(box(), mat((s * W) / 2, 0.95, -0.1, 0, 0, 0, 0.07, 1.9, 0.38), BOARD, WD);
    for (let j = 0; j < 4; j++) {
      const y = 0.3 + j * 0.45;
      A(box(), mat(0, y, -0.1, 0, 0, 0, W, 0.05, 0.38), BOARD, WD);
      for (let i = 0; i < 9; i++) {
        if (R() < 0.2) continue;
        const x = -0.78 + i * 0.195,
          k = R(),
          h = R(0.14, 0.28);
        if (k < 0.6) {
          const c = pick(R, ['#3a4a34', '#4a3a24', '#57402e', '#2e3a3c']);
          A(cyl(1, 1, 9), mat(x, y + 0.03 + h / 2, -0.08, 0, 0, 0, 0.065, h, 0.065), c, [0, 0.18, 0, 0]);
          A(cyl(1, 1, 9), mat(x, y + 0.04 + h, -0.08, 0, 0, 0, 0.05, 0.04, 0.05), '#8a7a58', CL);
        } else if (k < 0.8)
          A(box(), mat(x, y + 0.03 + h / 2, -0.08, 0, 0, R(-0.15, 0.15), 0.06, h, 0.2), pick(R, ['#4a2420', '#2c3428', '#3a2e20']), CLAY);
        else if (k < 0.9) skull(A, mat(x, y + 0.03, -0.05, 0, R(-0.5, 0.5), 0));
        else candle(A, x, y + 0.03, 0, 0.1, R() > 0.5);
      }
    }
  },
  /** Where the monks washed the dead and wrapped them. */
  slab(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 25),
      c = '#6d685f';
    for (const z of [-0.6, 0.6]) A(box(), mat(0, 0.32, z, 0, 0, 0, 0.62, 0.64, 0.26), c, SM);
    A(box(), mat(0, 0.72, 0, 0, 0, 0, 0.9, 0.16, 1.94), c, ST);
    for (const s of [-1, 1]) A(box(), mat(s * 0.42, 0.82, 0, 0, 0, 0, 0.06, 0.05, 1.94), c, ST);
    A(box(), mat(0, 0.805, 0.1, 0, 0, 0, 0.5, 0.008, 1.5), '#24120c', [0, 0.22, 0, 0]);
    A(sph(10, 4), mat(0.1, 0.0, 1.05, 0, 0, 0, 0.42, 0.012, 0.34), '#1c0e0a', [0, 0.14, 0, 0]);
    const T = on(A, mat(0, 0.81, 0, 0, PI / 2, 0));
    p.v % 3 === 0 ? skeleton(T, R) : shroud(T, R);
    if (p.v % 3 === 1) {
      T(box(), mat(-0.3, 0.14, 0, 0, 0, 0, 0.9, 0.28, 0.52), '#57503f', CL);
    }
    for (let i = 0; i < 3; i++) candle(A, -0.36, 0.81, -0.8 + i * 0.13, R(0.05, 0.16), 1);
    (p.em ||= []).push({ k: 'light', x: -0.2, y: 1.45, z: -0.5, a: ['#ff9f50', 8, 5.5, 0.6] });
  },
  trough(A, p) {
    const c = '#625c53';
    A(box(), mat(0, 0.1, 0, 0, 0, 0, 1.8, 0.2, 0.7), c, ST);
    for (const s of [-1, 1]) {
      A(box(), mat(0, 0.42, s * 0.31, 0, 0, 0, 1.8, 0.46, 0.1), c, ST);
      A(box(), mat(s * 0.85, 0.42, 0, 0, 0, 0, 0.1, 0.46, 0.7), c, ST);
    }
    A(box(), mat(0, 0.53, 0, 0, 0, 0, 1.62, 0.02, 0.54), '#150d0a', [0, 0.04, 0, 0]);
    A(sph(8, 4), mat(0.5, 0.65, 0.3, 0.7, 0, 0, 0.28, 0.04, 0.2), '#5a503c', CL);
  },
  bucket(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 27);
    for (let i = 0; i < 2; i++) {
      const T = on(A, i ? mat(0.24, 0.15, 0.22, 1.45, 0, 0.5) : mat(-0.12, 0, -0.1));
      T(
        loft(
          [
            [0, 0.13, 0.13],
            [0.3, 0.18, 0.18],
          ],
          11,
        ),
        mat(),
        BOARD,
        WD,
      );
      T(cyl(1, 1, 11), mat(0, 0.301, 0, 0, 0, 0, 0.16, 0.004, 0.16), i ? '#070504' : '#1b0d09', [0, i ? 0.9 : 0.06, 0, 0]);
      for (const y of [0.06, 0.24]) T(torus(0.05), mat(0, y, 0, PI / 2, 0, 0, 0.135 + y * 0.17), '#4a4640', IR);
    }
    A(sph(8, 4), mat(0.3, 0.02, -0.2, 0, R(0, 6), 0, 0.24, 0.05, 0.17), '#4d4433', CL);
  },
  coffins(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 29);
    for (let j = 0; j < 3; j++) {
      if (j === 2 && p.v % 2) break;
      for (const s of j === 2 ? [0] : [-1, 1])
        coffin(
          on(
            A,
            mat(-0.88 + R(-0.05, 0.05), 0.02 + j * 0.4 + 0.0, s * 0.27, 0, 0, 0)
              .multiply(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)))
              .multiply(mat(0, 0, 0, 0, 0, 0, 0.86, 1, 1)),
          ),
          R,
        );
    }
  },
  coffinlean(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 31);
    for (let i = 0; i < (p.v % 2 ? 2 : 1); i++)
      coffin(on(A, mat(i * 0.34 - 0.12 + R(-0.04, 0.04), 0, -0.42 + i * 0.3, -0.17 - i * 0.04, R(-0.12, 0.12), R(-0.06, 0.06))), R);
  },
  /** Bones cleared from old graves to make room for new ones. */
  charnel(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 33);
    A(mound(2), mat(0, 0, 0, 0, 0, 0, 1.22, 0.66, 0.78), '#3a3224', DIRT);
    for (let i = 0; i < 170; i++) {
      const a = R(0, 6.28),
        q = Math.sqrt(R()),
        x = Math.cos(a) * q * 1.32,
        z = Math.sin(a) * q * 0.88,
        y = 0.74 * (1 - q * q) + 0.03,
        b = R(0, 6.28),
        L = R(0.12, 0.26);
      stick(A, x, y, z, x + Math.cos(b) * L, y + R(-0.05, 0.1), z + Math.sin(b) * L, R(0.016, 0.026), pick(R, BONE));
    }
    for (let i = 0; i < 44; i++) {
      const a = R(0, 6.28),
        q = Math.sqrt(R()),
        x = Math.cos(a) * q * 1.25,
        z = Math.sin(a) * q * 0.82;
      skull(A, mat(x, 0.74 * (1 - q * q) + 0.02, z, R(-0.4, 0.5), R(-1.2, 1.9), R(-0.5, 0.5), 1.1), pick(R, BONE));
    }
  },
  /** The vault has come down here, and the ground above has come down with it. */
  collapse(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 35);
    A(mound(3), mat(-0.6, 0, -0.6, 0, 0.4, 0, 1.35, 1.65, 1.3), SOIL, DIRT);
    A(mound(1), mat(0.35, 0, 0.3, 0, 1, 0, 1.1, 0.55, 1.1), '#2a241c', DIRT);
    for (let i = 0; i < 52; i++) {
      const x = R(-1.4, 1.4),
        z = R(-1.4, 1.4),
        d = Math.max(0, 1 - Math.hypot(x + 0.8, z + 0.8) / 2.3),
        s = R(0.1, 0.3) * (0.6 + d);
      A(
        i % 3 ? rock(i % 5) : box(),
        mat(x, d * 1.5 + s * 0.3, z, R(0, 3), R(0, 3), R(0, 3), s, s * 0.7, s * 0.85),
        i % 2 ? WALL : DRESSED,
        ST,
      );
    }
    for (let i = 0; i < 3; i++)
      A(
        box(),
        mat(-0.6 + i * 0.6, 1.0 - i * 0.22, -0.3 + i * 0.35, R(0.5, 0.9), R(-0.6, 0.6), R(-0.4, 0.4), 0.17, 0.17, R(1.9, 2.6)),
        ROT,
        WD,
      );
    A(cyl(1, 1, 10), mat(0.8, 0.3, 0.7, PI / 2 - 0.1, 0, 0.9, 0.27, 0.8, 0.27), DRESSED, ST);
    for (let i = 0; i < 5; i++) roots(on(A, mat(R(-1.3, 0.2), R(1.5, 2.2), R(-1.2, 0.1), 0.2, R(0, 6), 0)), R);
  },
  brokenpillar(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 37);
    A(box(), mat(0, 0.11, 0, 0, 0, 0, 0.9, 0.22, 0.9), DRESSED, ST);
    for (let i = 0; i < 2; i++) A(cyl(1, 1, 11), mat(R(-0.02, 0.02), 0.42 + i * 0.42, 0, 0, i, 0, 0.34, 0.41, 0.34), WALL, ST);
    A(rock(1), mat(0, 1.06, 0, 0, 0, 0, 0.33, 0.17, 0.33), WALL, ST);
    for (let i = 0; i < 7; i++)
      A(rock(i % 5), mat(Math.sin(i * 2.4) * 0.44, 0.06, Math.cos(i * 2.4) * 0.44, i, i, 0, R(0.06, 0.16)), WALL, ST);
  },
  /** A squat pillar, with the ribs of the vault springing away from it into the dark. */
  vaultpillar(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 39);
    A(box(), mat(0, 0.1, 0, 0, 0, 0, 1.0, 0.2, 1.0), DRESSED, ST);
    A(box(), mat(0, 0.27, 0, 0, PI / 4, 0, 0.72, 0.16, 0.72), DRESSED, ST);
    A(cyl(1, 1.05, 12), mat(0, 1.05, 0, 0, 0, 0, 0.27, 1.5, 0.27), WALL, SM);
    for (let i = 0; i < 4; i++)
      A(cyl(1, 1, 8), mat(Math.sin((i * PI) / 2) * 0.27, 1.05, Math.cos((i * PI) / 2) * 0.27, 0, 0, 0, 0.09, 1.5, 0.09), DRESSED, ST);
    A(cyl(1.45, 1, 12), mat(0, 1.9, 0, 0, 0, 0, 0.31, 0.22, 0.31), DRESSED, ST);
    A(box(), mat(0, 2.08, 0, 0, 0, 0, 0.98, 0.15, 0.98), DRESSED, ST);
    A(box(), mat(0, 2.38, 0, 0, 0, 0, 0.78, 0.46, 0.78), WALL, SM);
    for (let i = 0; i < 4; i++)
      A(box(), mat(0, 0, 0, 0, (i * PI) / 2, 0).multiply(mat(0, 2.36, 0.4, 0.55, 0, 0, 0.34, 0.5, 0.2)), DRESSED, ST);
    if (R() > 0.5) roots(on(A, mat(0, 2.55, 0.42)), R);
  },
  votive(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 41);
    for (const s of [-1, 1]) {
      A(box(), mat(s * 0.36, 0.4, 0, 0, 0, 0, 0.035, 0.8, 0.3), '#2b2826', IR);
    }
    for (let j = 0; j < 3; j++) {
      A(box(), mat(0, 0.5 + j * 0.15, 0.16 - j * 0.15, 0, 0, 0, 0.78, 0.025, 0.13), '#2b2826', IR);
      for (let i = 0; i < 6; i++) candle(A, -0.31 + i * 0.125, 0.515 + j * 0.15, 0.16 - j * 0.15, R(0.03, 0.16), R() > 0.3);
    }
    A(sph(8, 4), mat(0.1, 0.01, 0.3, 0, 0, 0, 0.25, 0.015, 0.14), '#8c8164', [0, 0.5, 0, 0]);
    (p.em ||= []).push({ k: 'light', x: 0, y: 1.25, z: 0.25, a: ['#ff9a45', 12, 7, 0.7] });
  },
  stoup(A) {
    A(cyl(1, 1.3, 9), mat(0, 0.1, 0, 0, 0, 0, 0.28, 0.2, 0.28), DRESSED, ST);
    A(cyl(1, 1, 9), mat(0, 0.5, 0, 0, 0, 0, 0.14, 0.7, 0.14), WALL, ST);
    A(
      loft(
        [
          [0, 0.14, 0.14],
          [0.14, 0.32, 0.32],
          [0.24, 0.36, 0.36],
          [0.24, 0.28, 0.28],
          [0.16, 0.2, 0.2],
        ],
        14,
        false,
      ),
      mat(0, 0.8, 0),
      DRESSED,
      ST,
    );
    A(cyl(1, 1, 14), mat(0, 1.0, 0, 0, 0, 0, 0.28, 0.01, 0.28), '#0c1110', [0, 0.04, 0, 0]);
  },
  /** People who died faster than graves could be dug for them. */
  shrouds(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 43);
    A(sph(10, 4), mat(0, 0.0, 0, 0, 0, 0, 0.5, 0.015, 0.95), '#45413a', EARTH);
    shroud(on(A, mat(R(-0.05, 0.05), 0.02, 0, 0, PI / 2 + R(-0.12, 0.12), 0)), R);
  },
  spoil(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 45);
    A(mound(4), mat(0, 0, 0, 0, 1, 0, 0.6, 0.48, 0.52), SOIL, DIRT);
    for (let i = 0; i < 14; i++)
      A(rock(i % 5), mat(R(-0.7, 0.7), R(0.02, 0.25), R(-0.6, 0.6), i, i, 0, R(0.05, 0.16)), i % 2 ? '#33281d' : WALL, EARTH);
    const T = on(A, mat(0.15, 0.3, 0.1, 0.25, 0.4, 0.2));
    T(cyl(1, 1, 6), mat(0, 0.6, 0, 0, 0, 0, 0.022, 1.2, 0.022), BOARD, WD);
    T(box(), mat(0, -0.02, 0, 0, 0, 0, 0.22, 0.3, 0.025), '#55534e', IR);
    T(box(), mat(0, 1.2, 0, 0, 0, 0, 0.2, 0.04, 0.04), BOARD, WD);
    stick(A, -0.4, 0.2, 0.3, -0.2, 0.34, 0.5, 0.02, BONE[0]);
  },
  planks(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 47);
    for (let i = 0; i < 9; i++)
      A(
        box(),
        mat(R(-0.05, 0.05), 0.04 + Math.floor(i / 3) * 0.07, -0.26 + (i % 3) * 0.26, 0, R(-0.03, 0.03), 0, 1.8, 0.055, 0.22),
        pick(R, [ROT, BOARD, '#3a2a1c']),
        WD,
      );
    for (let i = 0; i < 6; i++) A(torus(0.12), mat(0.45, 0.27 + i * 0.022, 0, PI / 2, 0, i, 0.19), '#5f5038', CL);
    A(box(), mat(-0.4, 0.28, 0.05, 0, 0.5, 0, 0.34, 0.05, 0.06), '#55534e', IR);
  },
  altar(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 49);
    A(box(), mat(0, 0.08, 0, 0, 0, 0, 2.3, 0.16, 1.15), DRESSED, ST);
    for (const s of [-1, 1]) A(box(), mat(s * 0.62, 0.5, 0, 0, 0, 0, 0.34, 0.7, 0.66), WALL, SM);
    A(box(), mat(0, 0.5, -0.05, 0, 0, 0, 0.95, 0.7, 0.5), '#4c4740', ST);
    A(box(), mat(0, 0.92, 0, 0, 0, 0.012, 1.95, 0.15, 0.9), DRESSED, ST);
    A(box(), mat(0.05, 1.0, 0, 0, 0.06, 0.012, 0.56, 0.016, 0.93), '#3d1a17', CL);
    A(box(), mat(0.02, 0.74, 0.465, 0, 0, 0.03, 0.52, 0.5, 0.012), '#341614', CL);
    A(box(), mat(-0.12, 0.44, 0.468, 0, 0, 0.12, 0.2, 0.2, 0.01), '#341614', CL);
    for (const s of [-1, 1]) {
      A(sph(8, 4), mat(s * 0.72, 1.0, 0.08, 0, 0, 0, 0.17, 0.025, 0.15), '#94896a', [0, 0.5, 0, 0]);
      for (let i = 0; i < 5; i++) candle(A, s * 0.72 + R(-0.12, 0.12), 1.0, R(-0.12, 0.2), R(0.06, 0.3), i < 3, 0.026);
      candle(A, s * 0.72, 0.6, 0.47, R(0.1, 0.3), 0, 0.014);
    }
    A(torus(0.08), mat(0, 1.45, -0.12, 0, 0, 0, 0.17), '#6e552c', [0.9, 0.5, 0, 0]);
    A(cyl(1, 1, 6), mat(0, 1.17, -0.12, 0, 0, 0, 0.02, 0.34, 0.02), '#6e552c', [0.9, 0.5, 0, 0]);
    A(box(), mat(0, 1.02, -0.12, 0, 0, 0, 0.2, 0.04, 0.16), '#6e552c', [0.9, 0.5, 0, 0]);
    skull(A, mat(0.3, 1.0, 0.2, 0, 0.4, 0, 1.1), BONE[1]);
  },
  toppled(A) {
    const B = on(A, mat(0, 0.2, 0.1, -1.45, 0.3, 0));
    B(box(), mat(0, 0.1, 0, 0, 0, 0, 1.6, 0.07, 0.32), BOARD, WD);
    B(box(), mat(0, 0.38, 0.17, 0.1, 0, 0, 1.6, 0.36, 0.05), BOARD, WD);
    for (const s of [-1, 1]) B(box(), mat(s * 0.7, -0.02, 0.03, 0, 0, 0, 0.07, 0.6, 0.36), ROT, WD);
  },
};
/** Urns are never found singly down here. */
export function urnheap(A, p) {
  const R = seeded(p.x * 2, p.z * 2, 53),
    n = 3 + Math.floor(R(0, 2.9));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + R(-0.3, 0.3),
      q = R(0.2, 0.29);
    urn(A, Math.sin(a) * q, 0, Math.cos(a) * q, R(0.13, 0.23), R);
  }
  if (R() > 0.6) shards(A, R, 5, 0.4);
}
const tone = {},
  toned = (c, k) => (tone[c + k] ||= '#' + new THREE.Color(c).lerp(new THREE.Color('#1c1a14'), k).getHexString());
/** Every ordinary piece of carved stone or timber, after a few centuries underground. */
export const aged = f =>
  f &&
  ((A, ...a) =>
    f(
      (g, m, c, mr) => {
        const k = mr?.[3];
        A(
          g,
          m,
          k === 3 ? toned(c, 0.18) : k === 2 ? toned(c, 0.3) : mr && !mr[0] && !mr[2] && mr[1] === 0.75 ? toned(c, 0.3) : c,
          k === 3 ? [mr[0], 0.74, mr[2], 8] : mr,
        );
      },
      ...a,
    ));
/** Masonry round a pair of doors. `w` is half the width of the opening. */
export function doorway(A, w) {
  for (const s of [-1, 1]) {
    A(box(), mat(s * (w + 0.02), 1.3, 0, 0, 0, 0, 0.2, 2.6, 1.08), WALL, SM);
    for (const f of [-1, 1])
      for (let i = 0; i < 6; i++)
        A(box(), mat(s * (w + (i % 2 ? 0.03 : 0.07)), 0.18 + i * 0.35, f * 0.54, 0, 0, 0, i % 2 ? 0.2 : 0.3, 0.335, 0.13), DRESSED, ST);
  }
  A(box(), mat(0, 2.36, 0, 0, 0, 0, w * 2 + 0.1, 0.47, 1.06), WALL, SM);
  A(box(), mat(0, 2.605, 0, 0, 0, 0, w * 2 + 0.3, 0.02, 1.1), '#12110e', SM);
  for (const f of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const t = (i - 4) / 4;
      A(
        box(),
        mat(t * (w - 0.02), 2.3 - Math.abs(t) * 0.05, f * 0.54, 0, 0, -t * 0.3, (w * 2) / 9 - 0.012, i === 4 ? 0.5 : 0.4, 0.14),
        i % 2 ? WALL : DRESSED,
        ST,
      );
    }
}
/** The stone coffins of the Undercroft. They keep the size and moving lid of the ordinary ones. */
export function tomb(A, p, part) {
  const k = (p.v || 0) % 4,
    c = ['#6c665c', '#625d55', '#736b5e', '#5d5a54'][k],
    d = '#7c7568',
    R = seeded(p.x * 2, p.z * 2, 51);
  if (part) {
    A(box(), mat(0, 0.78, 0, 0, 0, 0, 0.98, 0.1, 1.98), d, ST);
    A(box(), mat(0, 0.86, 0, 0, 0, 0, 0.84, 0.07, 1.84), d, ST);
    if (k === 0 || p.scene) {
      A(
        loft(
          [
            [-0.76, 0.1, 0.07],
            [-0.68, 0.13, 0.1],
            [-0.3, 0.15, 0.1],
            [0.15, 0.2, 0.13],
            [0.38, 0.22, 0.13],
            [0.52, 0.08, 0.08],
            [0.56, 0.08, 0.1],
            [0.7, 0.1, 0.11],
            [0.8, 0.04, 0.05],
          ],
          11,
        ),
        mat(0, 0.92, 0, -PI / 2, 0, 0),
        d,
        ST,
      );
      A(box(), mat(0, 0.93, -0.66, 0, 0, 0, 0.44, 0.1, 0.3), d, ST);
      A(box(), mat(0, 1.06, 0.16, 0, 0, 0, 0.05, 0.04, 0.84), c, ST);
      A(box(), mat(0, 1.06, -0.2, 0, 0, 0, 0.24, 0.04, 0.05), c, ST);
      for (const s of [-1, 1])
        A(
          loft(
            [
              [0, 0.05, 0.05],
              [0.3, 0.045, 0.045],
              [0.34, 0.03, 0.03],
            ],
            7,
          ),
          mat(s * 0.2, 0.99, -0.36, PI / 2 - 0.1, s * -0.5, 0),
          d,
          ST,
        );
    } else if (k === 1) {
      A(box(), mat(0, 0.92, 0.1, 0, 0, 0, 0.12, 0.07, 1.4), d, ST);
      A(box(), mat(0, 0.92, -0.3, 0, 0, 0, 0.56, 0.07, 0.12), d, ST);
      A(torus(0.16), mat(0, 0.92, -0.3, PI / 2, 0, 0, 0.2), d, ST);
    } else if (k === 2) for (const s of [-1, 1]) A(box(), mat(s * 0.2, 0.95, 0, 0, 0, s * -0.42, 0.48, 0.07, 1.84), d, ST);
    else {
      for (let i = 0; i < 6; i++) A(box(), mat(R(-0.05, 0.05), 0.9, -0.6 + i * 0.2, 0, 0, 0, R(0.3, 0.55), 0.012, 0.05), '#1a1712', DK);
      skull(A, mat(0.2, 0.89, 0.62, 0, 0.5, 0, 1.1));
      for (let i = 0; i < 4; i++) candle(A, -0.32 + i * 0.09, 0.89, 0.75 - (i % 2) * 0.1, R(0.03, 0.12), i % 2);
    }
    return;
  }
  A(box(), mat(0, 0.06, 0, 0, 0, 0, 1.08, 0.12, 2.06), c, ST);
  A(box(), mat(0, 0.15, 0, 0, 0, 0, 1.0, 0.08, 1.98), d, ST);
  for (const s of [-1, 1]) {
    A(box(), mat(s * 0.39, 0.45, 0, 0, 0, 0, 0.12, 0.56, 1.82), c, ST);
    A(box(), mat(0, 0.45, s * 0.87, 0, 0, 0, 0.82, 0.56, 0.12), c, ST);
    for (let i = 0; i < 5; i++) A(cyl(1, 1, 7), mat(s * 0.455, 0.45, -0.8 + i * 0.4, 0, 0, 0, 0.035, 0.54, 0.035), d, ST);
    for (let i = 0; i < 4; i++) A(sph(7, 5), mat(s * 0.45, 0.47, -0.6 + i * 0.4, 0, 0, 0, 0.025, 0.13, 0.09), d, ST);
  }
  A(box(), mat(0, 0.2, 0, 0, 0, 0, 0.7, 0.05, 1.7), '#0d0a08', DK);
}

// ---- what each wall and floor of a finished map looks like -----------------------------
const NOWALL = new Set([
  'torch',
  'wheel',
  'stairsUp',
  'jars',
  'urnrack',
  'coffinlean',
  'collapse',
  'bookshelf',
  'statue',
  'lantern',
  'linen',
  'armsrack',
  'dryrack',
  'relics',
  'blast',
  'bellaltar',
  'cot',
  'coalheap',
  'bellows',
  'storeshelf',
  'coldforge',
  'bunk',
]);
export const ZONES = {
  // [kind, width, weight, options]
  hall: [
    ['loculi', 2, 5, { set: 'mixed' }],
    ['none', 1, 5],
    ['pier', 1, 1],
    ['alcove', 1, 1],
    ['drain', 1, 0.7],
    ['roots', 1, 0.8],
  ],
  room: [
    ['loculi', 2, 5, { set: 'mixed' }],
    ['pier', 1, 2],
    ['none', 1, 2],
    ['alcove', 1, 1.5],
    ['ashes', 2, 0.8],
  ],
  start: [
    ['alcove', 1, 3, { what: 'saint' }],
    ['loculi', 2, 3, { set: 'mixed' }],
    ['pier', 1, 2.5],
    ['none', 1, 1],
  ],
  chapel: [
    ['alcove', 1, 4],
    ['pier', 1, 3],
    ['none', 1, 2],
    ['ashes', 2, 0.6],
  ],
  columbarium: [
    ['ashes', 2, 9],
    ['pier', 1, 1.6],
  ],
  catacomb: [
    ['loculi', 2, 9, { set: 'mixed' }],
    ['pier', 1, 2],
  ],
  charnel: [
    ['loculi', 2, 9, { set: 'bones' }],
    ['pier', 1, 1.5],
    ['alcove', 1, 1, { what: 'walled' }],
  ],
  embalm: [
    ['none', 1, 5],
    ['drain', 1, 1.6],
    ['loculi', 2, 1.8, { set: 'fresh' }],
    ['pier', 1, 1],
  ],
  storeroom: [
    ['none', 1, 6],
    ['pier', 1, 1],
  ],
  store: [
    ['none', 1, 6],
    ['pier', 1, 1],
    ['loculi', 2, 1, { set: 'open' }],
    ['roots', 1, 1],
  ],
  collapse: [
    ['roots', 1, 4],
    ['none', 1, 2],
    ['loculi', 2, 2, { set: 'open' }],
    ['drain', 1, 0.7],
  ],
  drowned: [
    ['loculi', 2, 4, { set: 'open' }],
    ['drain', 1, 2],
    ['pier', 1, 1.6],
    ['roots', 1, 1.5],
  ],
  graves: [
    ['loculi', 2, 5, { set: 'open' }],
    ['roots', 1, 2],
    ['none', 1, 2],
  ],
  cistern: [
    ['drain', 1, 3],
    ['none', 1, 4],
    ['pier', 1, 2],
  ],
  secret: [
    ['loculi', 2, 6, { set: 'fresh' }],
    ['none', 1, 2],
  ],
  end: [
    ['pier', 1, 3],
    ['alcove', 1, 3, { what: 'saint' }],
    ['loculi', 2, 2.5, { set: 'bones' }],
  ],
};
/** `look` changes what the walls are made of; without one, this is the Undercroft. */
export function dress(m, look = {}) {
  const zones = look.zones || ZONES;
  const cutStairs = p => {
    const x = Math.floor(p.x),
      z = Math.floor(p.z),
      dx = Math.round(Math.sin(p.rot)),
      dz = Math.round(Math.cos(p.rot));
    if (dx + dz !== 1) return;
    const C = [-1, 0, 1].map(k => [x - dx + dz * k, z - dz + dx * k]);
    if (!C.every(([a, b]) => solid(a, b) && solid(a - dx, b - dz) && walk(a + dx, b + dz))) return;
    for (const [a, b] of C) {
      skip.add(`${a},${b},${dx},${dz}`);
      shut.add(a + dx + ',' + (b + dz));
    }
    props.push({ k: 'stairway', x: dx ? x : x + 0.5, z: dz ? z : z + 0.5, rot: dx ? PI / 2 : 0, ...look.stair });
    p.cut = 1;
  };
  const skip = new Set(),
    props = [],
    shut = new Set(),
    solid = (x, z) => m.g(x, z) === 0,
    walk = (x, z) => m.g(x, z) === 1 || m.g(x, z) === 2;
  for (const p of m.props)
    if (NOWALL.has(p.k))
      for (const [x, z] of p.cells || [[Math.floor(p.x), Math.floor(p.z)]]) {
        shut.add(x + ',' + z);
        if (p.k === 'stairsUp')
          for (const [a, b] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ])
            shut.add(x + a + ',' + (z + b));
      }
  for (const p of m.props) if (p.k === 'stairsUp') cutStairs(p);
  const zone = (x, z) => {
    const o = m.rooms[m.rm[m.i(x, z)]];
    if (!o) return 'hall';
    const s = o.type === 'scene' ? m.scenes?.find(q => q.x >= o.x && q.x <= o.x + o.w && q.z >= o.z && q.z <= o.z + o.h)?.id : null;
    const k = o.use || s || o.type;
    return zones[k] ? k : 'room';
  };
  // The days that Sister Isaude has counted, on bare wall above the place where she sits.
  const T = m.tally,
    spot = T ? T.x + ',' + T.z : '';
  if (T) {
    shut.add(spot);
    props.push({ k: 'daymarks', x: T.dx ? T.x : T.x + 0.5, z: T.dz ? T.z : T.z + 0.5, rot: T.dx ? PI / 2 : 0 });
  }
  // Arches across the passages.
  const arches = [];
  for (let z = 3; z < m.h - 3; z++)
    for (let x = 3; x < m.w - 3; x++)
      for (const [dx, dz] of [
        [1, 0],
        [0, 1],
      ]) {
        // (dx, dz) points across the passage
        let ok = true;
        for (let k = -1; k <= 1 && ok; k++) {
          const X = x + dz * k,
            Z = z + dx * k;
          ok = walk(X, Z) && walk(X + dx, Z + dz) && solid(X - dx, Z - dz) && solid(X + dx * 2, Z + dz * 2) && m.rm[m.i(X, Z)] < 0;
        }
        if (!ok || arches.some(a => Math.abs(a[0] - x) + Math.abs(a[1] - z) < 6)) continue;
        arches.push([x, z]);
        props.push({ k: look.arch || 'arch', x: x + (dx ? 1 : 0.5), z: z + (dz ? 1 : 0.5), rot: dz ? PI / 2 : 0 });
        shut.add(x + ',' + z);
        shut.add(x + dx + ',' + (z + dz));
      }
  // Only the walls that face the camera are ever seen from the front, so only those are cut back.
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
            R = seeded(x0, z0, dx + 2);
          while (i < run.length) {
            const Z = zones[zone(run[i][0] + dx, run[i][1] + dz)].filter(q => q[1] <= run.length - i);
            let t = R(
                0,
                Z.reduce((s, q) => s + q[2], 0),
              ),
              q = Z[0];
            for (const e of Z) {
              t -= e[2];
              if (t <= 0) {
                q = e;
                break;
              }
            }
            const cut = !['none', 'pier', 'bonepier', 'roots', ...(look.flat || [])].includes(q[0]);
            if (cut) for (let k = 0; k < q[1]; k++) skip.add(`${run[i + k]},${dx},${dz}`);
            if (q[0] !== 'none') {
              const [x, z] = run[i];
              props.push({ k: q[0], w: q[1], x: dz ? x + q[1] / 2 : x + 1, z: dz ? z + 1 : z + q[1] / 2, rot: dz ? 0 : PI / 2, ...q[3] });
            }
            i += q[1];
          }
        }
        run = [];
      };
      for (let b = 1; b < (dz ? m.w : m.h) - 1; b++) {
        const x = dz ? b : a,
          z = dz ? a : b;
        const good =
          solid(x, z) &&
          walk(x + dx, z + dz) &&
          solid(x + dz, z + dx) &&
          solid(x - dz, z - dx) &&
          solid(x - dx, z - dz) &&
          !shut.has(x + dx + ',' + (z + dz));
        if (good) run.push([x, z]);
        else flush();
      }
      flush();
    }
  // Dirt, webs and whatever has been dropped.
  for (let z = 2; z < m.h - 2; z++)
    for (let x = 2; x < m.w - 2; x++) {
      if (!walk(x, z)) continue;
      const R = seeded(x, z, 71),
        i = m.i(x, z),
        N = solid(x, z - 1),
        W = solid(x - 1, z),
        dry = m.g(x, z) === 1;
      if (x + ',' + z === spot) continue;
      if (N && W && R() < 0.7 && !look.noweb) props.push({ k: 'web', x: x + 0.06, z: z + 0.06, rot: 0 });
      if (!dry || (m.used?.has(i) && m.block[i])) continue;
      if (N && R() < 0.5) props.push({ k: look.drift || 'drift', x: x + 0.5, z: z + 0.5, rot: 0 });
      if (W && R() < 0.5) props.push({ k: look.drift || 'drift', x: x + 0.5, z: z + 0.5, rot: PI / 2 });
      if (!m.block[i] && !shut.has(x + ',' + z) && R() < (N || W ? 0.13 : 0.014) * (look.litter || 1))
        props.push({
          k: look.bits || 'bits',
          x: x + 0.5,
          z: z + 0.5,
          rot: R(0, 6.28),
        });
    }
  // Places where water falls from the roof.
  const drips = [];
  if (!look.dry)
    for (let z = 3; z < m.h - 3; z++)
      for (let x = 3; x < m.w - 3; x++)
        if (walk(x, z) && seeded(x, z, 73)() < (m.g(x, z) === 2 ? 0.1 : 0.022))
          drips.push({ x: x + 0.5, z: z + 0.5, t: seeded(x, z, 74)(0, 3) });
  return { skip, props, drips };
}
export const DRESS = WALLS;

// ---- what stands in the rooms -----------------------------------------------------------
/** Gives every room a purpose, and furnishes it. Nothing it places may cut one part of a room off from another. */
export function furnish(m, r, kit, extra) {
  const out = (x, z) => m.g(x, z) !== 0,
    near = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
  const inside = (o, x, z) => x >= o.x && x < o.x + o.w && z >= o.z && z < o.z + o.h;
  const mouth = (o, x, z) => near.some(([a, b]) => !inside(o, x + a, z + b) && out(x + a, z + b));
  const parts = o => {
    const seen = new Set();
    let n = 0;
    for (let z = o.z; z < o.z + o.h; z++)
      for (let x = o.x; x < o.x + o.w; x++) {
        if (seen.has(m.i(x, z)) || !m.walk(x, z)) continue;
        n++;
        const q = [[x, z]];
        seen.add(m.i(x, z));
        while (q.length) {
          const [a, b] = q.pop();
          for (const [c, d] of near) {
            const X = a + c,
              Z = b + d,
              i = m.i(X, Z);
            if (inside(o, X, Z) && m.walk(X, Z) && !seen.has(i)) {
              seen.add(i);
              q.push([X, Z]);
            }
          }
        }
      }
    return n;
  };
  const put = (o, k, x, z, w = 1, d = 1, e = {}) => {
    const C = [];
    for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) C.push([x + a, z + b]);
    const solid = e.block !== false;
    if (
      !C.every(
        ([a, b]) =>
          inside(o, a, b) &&
          m.free(a, b) &&
          (!solid || (!mouth(o, a, b) && !near.some(([c, q]) => inside(o, a + c, b + q) && mouth(o, a + c, b + q)))),
      )
    )
      return null;
    if (solid) {
      const n = parts(o);
      for (const [a, b] of C) m.block[m.i(a, b)] = 1;
      if (parts(o) > n) {
        for (const [a, b] of C) m.block[m.i(a, b)] = 0;
        return null;
      }
    }
    for (const c of C) m.take(...c);
    const p = m.add(k, x, z, { cells: C, v: r.i(0, 9), ...e, block: solid });
    p.x = x + w / 2;
    p.z = z + d / 2;
    return p;
  };
  const tombAt = (o, x, z) => put(o, 'sarcophagus', x, z, 1, 2, { undead: r.chance(0.25) ? 1 : 0 });
  /** Along the north wall, then the west: where the camera can see it. */
  const wall = (o, k, w, e = {}, n = 1) => {
    const S = [];
    for (let x = o.x; x <= o.x + o.w - w; x++) S.push([x, o.z, 0]);
    for (let z = o.z; z <= o.z + o.h - w; z++) S.push([o.x, z, 1]);
    r.shuffle(S);
    let c = 0;
    for (const [x, z, west] of S) {
      if (c >= n) break;
      if (put(o, k, x, z, west ? 1 : w, west ? w : 1, { rot: west ? PI / 2 : 0, ...e })) c++;
    }
    return c;
  };
  /** Several of the same thing standing together. */
  const heap = (o, kinds, n) => {
    const X = r.i(o.x, o.x + o.w - 2),
      Z = r.i(o.z, o.z + o.h - 2);
    let c = 0;
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
      [2, 0],
      [0, 2],
    ])
      if (c < n && put(o, r.pick(kinds), X + a, Z + b, 1, 1, { rot: r.f(-0.4, 0.4) })) c++;
    return c;
  };
  const some = (o, k, n, e = {}) => {
    for (let t = 0, c = 0; t < n * 6 && c < n; t++)
      if (put(o, k, r.i(o.x, o.x + o.w - 1), r.i(o.z, o.z + o.h - 1), 1, 1, { rot: r.f(0, 6.28), ...e })) c++;
  };
  const pillars = (o, broken = 0, kind = 'vaultpillar') => {
    if (o.w < 9 || o.h < 9) return;
    const P = [
      [o.x + 2, o.z + 2],
      [o.x + o.w - 3, o.z + 2],
      [o.x + 2, o.z + o.h - 3],
      [o.x + o.w - 3, o.z + o.h - 3],
    ];
    if (o.h > 11) P.push([o.x + 2, o.cz], [o.x + o.w - 3, o.cz]);
    for (const [x, z] of P) put(o, r.chance(broken) ? 'brokenpillar' : kind, x, z);
  };
  const rows = (o, dx, dz, w, d, f, max) => {
    let n = 0;
    for (let z = o.z + 1; z + d <= o.z + o.h - 1; z += dz)
      for (let x = o.x + 1; x + w <= o.x + o.w - 1; x += dx) if (n < max && f(x, z)) n++;
    return n;
  };
  const more = (o, n, f) => {
    for (let t = 0; t < 40 && n > 0; t++) if (f(r.i(o.x, o.x + o.w - 1), r.i(o.z, o.z + o.h - 1))) n--;
  };
  /** As near to the middle of the room as it will go. */
  const centre = (o, k, w, d, e) => {
    const C = [];
    for (let z = o.z; z <= o.z + o.h - d; z++)
      for (let x = o.x; x <= o.x + o.w - w; x++) C.push([x, z, Math.hypot(x + w / 2 - o.x - o.w / 2, z + d / 2 - o.z - o.h / 2)]);
    C.sort((a, b) => a[2] - b[2]);
    for (const [x, z] of C) {
      const p = put(o, k, x, z, w, d, e);
      if (p) return p;
    }
    return null;
  };
  /** Against the north or west wall, as near to its middle as it will go. */
  const mid = (o, k, w, e = {}) => {
    const S = [];
    for (let x = o.x; x <= o.x + o.w - w; x++) S.push([x, o.z, 0, Math.abs(x + w / 2 - o.x - o.w / 2)]);
    for (let z = o.z; z <= o.z + o.h - w; z++) S.push([o.x, z, 1, Math.abs(z + w / 2 - o.z - o.h / 2) + 0.2]);
    S.sort((a, b) => a[3] - b[3]);
    for (const [x, z, west] of S) {
      const p = put(o, k, x, z, west ? 1 : w, west ? w : 1, { rot: west ? PI / 2 : 0, ...e });
      if (p) return p;
    }
    return null;
  };
  let USE = {
    catacomb: o => {
      pillars(o);
      rows(o, 3, 4, 1, 2, (x, z) => r.chance(0.88) && tombAt(o, x, z), 9);
      more(o, o.w * o.h > 60 ? 2 : 1, (x, z) => tombAt(o, x, z));
      wall(o, 'votive', 1);
      heap(o, ['urn'], 3);
      some(o, 'skullpile', 2, { block: false });
      some(o, 'bones', 2, { block: false });
    },
    columbarium: o => {
      rows(o, 3, 3, 2, 1, (x, z) => put(o, 'urnrack', x, z, 2, 1), 7);
      more(o, 1, (x, z) => put(o, 'urnrack', x, z, 2, 1));
      heap(o, ['urn'], 4);
      heap(o, ['urn'], 3);
      wall(o, 'votive', 1);
    },
    embalm: o => {
      rows(o, 3, 4, 1, 2, (x, z) => put(o, 'slab', x, z, 1, 2), o.w > 8 ? 3 : 2);
      if (!m.props.some(p => p.k === 'slab')) more(o, 1, (x, z) => put(o, 'slab', x, z, 1, 2));
      wall(o, 'jars', 2, {}, 2);
      wall(o, 'trough', 2);
      some(o, 'bucket', 2);
      heap(o, ['barrel'], 3);
      some(o, 'shrouds', 1, { block: false, rot: 0 });
    },
    store: o => {
      wall(o, 'coffins', 2, {}, 2);
      wall(o, 'coffinlean', 1, {}, 3);
      heap(o, ['crate', 'crate', 'barrel'], 5);
      heap(o, ['barrel'], 4);
      wall(o, 'planks', 2);
      some(o, 'spoil', 1);
      more(o, 1, (x, z) => put(o, 'coffins', x, z, 2, 1));
    },
    charnel: o => {
      for (let z = o.z, done = 0; z <= o.z + o.h - 2 && !done; z++)
        for (let x = o.x; x <= o.x + o.w - 3 && !done; x++) if (put(o, 'charnel', x, z, 3, 2)) done = 1;
      put(o, 'charnel', o.x + o.w - 4, o.z + o.h - 3, 3, 2);
      some(o, 'skullpile', 4, { block: false });
      some(o, 'bones', 5, { block: false });
      wall(o, 'votive', 1);
      heap(o, ['urn'], 3);
      tombAt(o, o.cx, o.cz);
    },
    collapse: o => {
      for (let z = o.z, done = 0; z <= o.z + o.h - 3 && !done; z++)
        for (let x = o.x; x <= o.x + o.w - 3 && !done; x++) if (put(o, 'collapse', x, z, 3, 3)) done = 1;
      pillars(o, 0.7);
      some(o, 'rubble', 7, { block: false });
      some(o, 'brokenpillar', 1);
      tombAt(o, o.cx, o.cz);
      heap(o, ['barrel', 'crate'], 3);
    },
    drowned: o => {
      for (let z = o.z; z < o.z + o.h; z++)
        for (let x = o.x; x < o.x + o.w; x++) {
          const q = Math.hypot((x + 0.5 - o.x - o.w / 2) / o.w, (z + 0.5 - o.z - o.h / 2) / o.h) + Math.sin(x * 1.7 + z * 0.9) * 0.04;
          if (q < 0.43 && m.free(x, z) && !mouth(o, x, z)) m.set(x, z, 2);
        }
      pillars(o, 0.4);
      rows(o, 4, 4, 1, 2, (x, z) => tombAt(o, x, z), 4);
      more(o, 2, (x, z) => tombAt(o, x, z));
      some(o, 'bones', 2, { block: false });
      heap(o, ['urn', 'barrel'], 3);
      wall(o, 'coffinlean', 1);
    },
    start: o => {
      pillars(o);
      wall(o, 'votive', 1);
      some(o, 'stoup', 1);
      wall(o, 'statue', 1, {}, 1);
    },
    end: o => {
      pillars(o);
      wall(o, 'votive', 1, {}, 2);
      tombAt(o, o.x + 1, o.z + o.h - 4);
      tombAt(o, o.x + o.w - 2, o.z + o.h - 4);
      heap(o, ['urn'], 4);
    },
    chapel: o => {
      wall(o, 'votive', 1, {}, 2);
      wall(o, 'statue', 1, {}, 1);
      put(o, 'toppled', o.x + o.w - 2, o.z + o.h - 2, 2, 1);
      some(o, 'bones', 1, { block: false });
    },
    graves: o => {
      wall(o, 'coffinlean', 1, {}, 3);
      some(o, 'spoil', 3);
      wall(o, 'coffins', 2);
      wall(o, 'votive', 1);
    },
    secret: o => {
      for (let x = o.x + 1; x < o.x + o.w - 1; x += 1) if (r.chance(0.75)) put(o, 'shrouds', x, o.z + 1, 1, 2, { block: false });
      wall(o, 'votive', 1);
      heap(o, ['urn'], 3);
    },
    vault: o => {
      wall(o, 'jars', 2);
      wall(o, 'statue', 1, {}, 2);
      heap(o, ['crate'], 4);
      heap(o, ['urn'], 3);
      wall(o, 'votive', 1);
      tombAt(o, o.cx, o.cz);
    },
    choir: o => {
      wall(o, 'votive', 1, {}, 2);
      wall(o, 'statue', 1, {}, 2);
      put(o, 'toppled', o.x + 1, o.z + o.h - 1, 2, 1);
    },
    wick: o => {
      wall(o, 'coffins', 2);
      wall(o, 'coffinlean', 1, {}, 3);
      wall(o, 'votive', 1);
      some(o, 'spoil', 1);
    },
    cistern: () => {},
  };
  const tools = { m, r, put, wall, heap, some, pillars, rows, more, tombAt, centre, mid };
  const spare = m.rooms.filter(o => !o.type).sort((a, b) => b.w * b.h - a.w * a.h);
  let first = ['catacomb', 'columbarium', 'embalm'],
    alias = {};
  if (kit) ({ USE, first, alias = {} } = kit({ ...tools, extra }));
  else if (extra) {
    // A level with only three rooms to spare has the storeroom in every second game, and a larger one always.
    if (spare.length === 3 && r.chance(0.5)) first = ['columbarium', 'storeroom', 'embalm'];
    else first.push('storeroom', ...r.shuffle(['drowned', 'charnel', 'collapse', 'store']));
  } else first.push(...r.shuffle(['drowned', 'charnel', 'collapse', 'store']));
  if (extra) Object.assign(USE, extra(tools));
  spare.forEach((o, i) => {
    o.use = first[i % first.length];
  });
  for (const o of m.rooms) {
    const s = o.type === 'scene' ? m.scenes.find(q => inside(o, Math.floor(q.x), Math.floor(q.z)))?.id : null;
    USE[(o.use ||= s || o.type)]?.(o);
    // A room that everything was too big for still gets something.
    if (extra && !kit && o.use !== 'cistern' && m.props.filter(p => p.k !== 'torch' && inside(o, p.x, p.z)).length < 2) heap(o, ['urn'], 4);
    o.use = alias[o.use] || o.use;
  }
}

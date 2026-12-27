// The Ossuary: where the abbey built with its dead. Bone walls, bone furniture, and the rooms of the monks who kept them.
// It works the way crypt.js does: BONES is scenery added to any finished map, and `ossuary` furnishes new ones.
import * as THREE from 'three';
import { mat, box, sph, cyl, cone, torus, rock, loft } from './models.js';
import { DRESS, CRYPT, NICHE, seeded, on, pick, archWall, skull, stick, candle, mound, shroud, SM, ST, WD, IR, CL, BN, DK, GL, CLAY, DIRT, BONE, SHROUD, ROT, BOARD, RUST } from './crypt.js';
const PI = Math.PI, WALL = '#6f6b64', DRESSED = '#858076', OLD = '#9a8b69', ROBE = ['#54483a', '#4b4236', '#5d4f3c'];
/** Pattern 9 draws stacked long bones, seen from the end. */
const ST9 = [0, .72, 0, 9], GILT = [.95, .42, 0, 0];
const lamp = (p, x, y, z, i = 9, r = 6, c = '#ffac5c') => (p.em ||= []).push({ k: 'light', x, y, z, a: [c, i, r, .6] });
/** A skull made from fewer pieces, for walls that need hundreds. */
function sk(A, m, c, mr = BN) {
  const B = on(A, m); B(sph(8, 5), mat(0, .09, 0, 0, 0, 0, .08, .085, .096), c, mr); B(box(), mat(0, .03, .05, 0, 0, 0, .07, .05, .065), c, mr);
  for (const s of [-1, 1]) B(sph(4, 3), mat(s * .031, .083, .078, 0, 0, 0, .023), '#0a0806', DK);
}
const row = (A, R, x0, x1, y, z, gap = .175) => {
  const n = Math.max(1, Math.floor((x1 - x0) / gap));
  for (let i = 0; i < n; i++) if (R() > .06) sk(A,
      mat(x0 + (i + .5) * (x1 - x0) / n, y, z + R(-.012, .012), R(-.08, .08), R(-.22, .22), R(-.08, .08), R(.94, 1.06)), pick(R, BONE));
};
const femur = (A, x0, y0, z0, x1, y1, z1, c, r = .02) => {
  stick(A, x0, y0, z0, x1, y1, z1, r, c);
  for (const [x, y, z] of [[x0, y0, z0], [x1, y1, z1]]) A(sph(6, 4), mat(x, y, z, 0, 0, 0, r * 1.9, r * 1.6, r * 1.9), c, BN);
};
/** Long bones spread like the rays of the sun. */
const fan = (A, R, x, y, z, r0, r1, a0, a1, n) => {
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * i / n, q = r1 * (i % 2 ? 1 : .84);
    femur(A, x + Math.cos(a) * r0, y + Math.sin(a) * r0, z, x + Math.cos(a) * q, y + Math.sin(a) * q, z, pick(R, BONE), .022);
  }
};
/** A dead monk standing in the habit he was buried in. */
function monk(A, R, o = {}) {
  const c = pick(R, ROBE), b = pick(R, BONE), h = 1.12;
  A(loft([[0, .23, .19], [.1, .2, .17], [.5, .165, .14], [.86, .15, .12], [1.04, .195, .125], [1.14, .13, .1], [1.2, .06, .06]], 12), mat(), c, CL);
  skull(A, mat(0, h + .03, .03, .42, R(-.35, .35), R(-.15, .15), 1.05), b); A(sph(10, 7), mat(0, h + .125, -.025, 0, 0, 0, .125, .145, .115), c, CL);
  for (const s of [-1, 1]) {
    const y = h - .12; A(cyl(.8, 1.1, 7), mat(s * .15, y - .1, .09, 1.0, s * -.5, 0, .055, .32, .055), c, CL);
    A(cyl(1, 1, 7), mat(s * .07, y - .15, .16, 0, 0, PI / 2 + s * .3, .045, .16, .045), c, CL);
    for (let i = 0; i < 3; i++) stick(A, s * .02, y - .15 + i * .018, .19, s * -.06, y - .12 + i * .018, .205, .006, b);
  }
  A(torus(.07), mat(0, .82, 0, PI / 2, 0, 0, .165, .135, .165), '#8a7a58', CL); A(box(), mat(.05, .62, .15, 0, 0, .05, .018, .36, .012), '#8a7a58', CL);
  for (let i = 0; i < 7; i++) {
    const a = -1.3 + i * .43; stick(A, Math.sin(a) * .155, .8, Math.cos(a) * .125, Math.sin(a) * .215, .04, Math.cos(a) * .18, .017, c, CL);
  }
  if (o.card) A(box(), mat(0, .72, .16, -.05, 0, R(-.1, .1), .13, .09, .008), '#a3967a', CL);
}
/** One who died at his prayers, and was left at them. */
function kneeler(A, R) {
  const c = pick(R, ROBE), d = '#2a2119', b = pick(R, BONE), lean = R(-.06, .06), B = on(A, mat(0, 0, 0, 0, 0, lean)), cord = '#94845e';
  B(loft([[0, .21, .37, 0, -.17], [.07, .2, .35, 0, -.16], [.16, .185, .25, 0, -.08], [.3, .175, .165, 0, -.01], [.47, .15, .115, 0, .02], [.62, .175, .115, 0, .05], [.74, .2, .11, 0, .085], [.8, .15, .1, 0, .1], [.85, .07, .07, 0, .12]], 14),
      mat(), c, CL);
  for (let i = 0; i < 9; i++) { const a = 1.2 + i * .485; stick(B, Math.sin(a) * .145, .46, .02 + Math.cos(a) * .11, Math.sin(a) * .205, .02, -.17 + Math.cos(a) * .36, .018, i % 3 ? c : d, CL); }
  B(torus(.085), mat(0, .47, .02, PI / 2, 0, 0, .152, .118, .152), cord, CL); for (const s of [0, .05]) stick(B, .13 + s, .46, .06, .19 + s * .6, .2 - s, .04, .012, cord, CL);
  for (const s of [-1, 1]) {
    stick(B, s * .185, .73, .09, s * .2, .5, .2, .058, c, CL); stick(B, s * .2, .5, .2, s * .06, .62, .33, .05, c, CL);
    stick(B, s * .06, .62, .33, s * .02, .72, .37, .015, b);
    for (let i = 0; i < 3; i++) stick(B, s * .02, .71, .355 + i * .012, s * .004, .8, .37 + i * .014, .007, b);
    for (let i = 0; i < 4; i++) stick(B, s * (.05 + i * .02), .05, -.48, s * (.06 + i * .024), .03, -.6, .009, b);
    B(box(), mat(s * .09, .05, -.47, .2, 0, 0, .08, .05, .1), b, BN);
  }
  const H = on(B, mat(0, .8, .13, .5, R(-.25, .25), 0)); skull(H, mat(0, 0, .035, 0, 0, 0, 1.1), b);
  H(sph(10, 7), mat(0, .1, -.035, 0, 0, 0, .118, .14, .11), c, CL); H(torus(.16), mat(0, .1, .035, 0, 0, 0, .1, .125, .1), c, CL);
  H(cone(7), mat(0, .12, -.15, -1.9, 0, 0, .07, .17, .07), c, CL);
}

// ---- walls ---------------------------------------------------------------------------
Object.assign(NICHE, {
  monk: (A, C, R) => {
    monk(on(C, mat(0, 0, .04, 0, R(-.2, .2), R(-.05, .05), 1.02)), R, { card: 1 });
    if (R() > .6) for (let i = 0; i < 3; i++) candle(A, -.22 + i * .2, .34, 0, R(.03, .1), R() > .5);
  },
  pyramid: (A, C, R) => {
    for (let l = 0; l < 4; l++) for (let i = 0; i < 4 - l; i++) sk(C, mat((i - (3 - l) / 2) * .165, l * .145, .12, 0, R(-.3, .3), R(-.1, .1)), pick(R, BONE));
    fan(C, R, 0, .62, -.12, .1, .5, .25, PI - .25, 8);
  },
});
Object.assign(DRESS, {
  /** Long bones stacked to the height of a man, with skulls laid in courses, and a shelf of skulls on top. */
  bonewall(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 61), W = p.w, h = W / 2, k = R(); A(box(), mat(0, .1, -.16, 0, 0, 0, W, .2, .5), DRESSED, ST); A(box(), mat(0, .98, -.2, 0, 0, 0, W, 1.6, .44), OLD, ST9);
    A(box(), mat(0, 1.83, -.14, 0, 0, R(-.006, .006), W, .1, .52), DRESSED, ST); A(box(), mat(0, 2.2, -.36, 0, 0, 0, W, .8, .08), '#24211d', SM);
    for (const s of [-1, 1]) A(box(), mat(s * (h - .03), 2.2, -.16, 0, 0, 0, .06, .8, .4), WALL, SM);
    A(box(), mat(0, 2.53, -.13, 0, 0, 0, W, .15, .5), DRESSED, ST);
    row(A, R, -h + .06, h - .06, 1.88, -.03); if (R() > .4) row(A, R, -h + .15, h - .15, 2.02, -.13);
    if (W < 2 || k < .42) { row(A, R, -h, h, .98, -.02); if (k < .2) row(A, R, -h, h, .4, -.02); }
    else if (k < .6) {
      for (let i = 0; i < 7; i++) sk(A, mat(0, .34 + i * .19, -.01, 0, 0, 0, 1.08), pick(R, BONE));
      for (let i = 0; i < 5; i++) if (i !== 2) sk(A, mat((i - 2) * .19, 1.1, -.01, 0, 0, 0, 1.08), pick(R, BONE));
    }
    else if (k < .8) {
      for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; sk(A, mat(Math.cos(a) * .5, .92 + Math.sin(a) * .5, -.01, 0, 0, 0, 1.02), pick(R, BONE)); }
      sk(A, mat(0, .86, 0, 0, 0, 0, 1.5), BONE[2]); femur(A, -.3, .72, .06, .3, 1.16, .06, BONE[1], .026);
      femur(A, .3, .72, .06, -.3, 1.16, .06, BONE[1], .026);
    }
    else for (let i = 0; i < 9; i++) { const t = (i - 4) / 4; sk(A, mat(t * .8, 1.42 - Math.abs(t) * .75, -.01, 0, 0, 0, 1.05), pick(R, BONE)); }
  },
  /** A barred vault, filled to the ceiling. */
  cage(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 63), lit = R() > .45; A(archWall(2, 2.6, 1.5, .28, .85, .42), mat(0, 0, -.4), WALL, SM);
    A(box(), mat(0, 1.3, -.74, 0, 0, 0, 2, 2.6, .05), '#14110e', SM); A(box(), mat(0, .27, .02, 0, 0, 0, 1.7, .1, .2), DRESSED, ST);
    A(box(), mat(0, 2.52, .03, 0, 0, 0, 2, .16, .14), DRESSED, ST);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) A(box(), mat(s * .86, .42 + i * .31, .04, 0, 0, 0, i % 2 ? .2 : .27, .29, .12), DRESSED, ST);
    for (let i = 0; i < 13; i++) {
      const a = (i + .5) / 13 * PI; A(box(), mat(Math.cos(a) * .85, 1.13 + Math.sin(a) * .85, .04, 0, 0, a, .22, .195, .12), i % 2 ? WALL : DRESSED, ST);
    }
    for (let i = 0; i < 9; i++) {
      const x = -.64 + i * .16, H = .85 + Math.sqrt(Math.max(0, .5625 - x * x)); if (i === 5 && R() > .5) continue;
      A(cyl(1, 1, 5), mat(x, .3 + H / 2, -.06, 0, 0, 0, .016, H, .016), RUST, IR);
    }
    for (const y of [.55, 1.1]) A(box(), mat(0, y, -.06, 0, 0, 0, 1.46, .035, .025), RUST, IR);
    A(box(), mat(0, .6, -.5, -.35, 0, 0, 1.6, .9, .3), '#4a402d', ST9);
    for (let l = 0; l < 6; l++) for (let i = 0; i < 8; i++) if (R() > .1) sk(A,
        mat(-.68 + (i + (l % 2) * .5) * .18, .3 + l * .15, -.24 - l * .055, R(-.3, .3), R(-.5, .5), R(-.3, .3)), pick(R, BONE));
    for (let i = 0; i < 9; i++) femur(A, R(-.65, .65), .32 + R(0, .5), -.18, R(-.65, .65), .36 + R(0, .5), -.16, pick(R, BONE));
    if (lit) { candle(A, .35, 1.2, -.46, .12); candle(A, .42, 1.19, -.44, .06); lamp(p, .2, 1.45, -.1, 5, 4); }
  },
  /** A column of thigh bones between stone rings. */
  bonepier(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 65); A(box(), mat(0, .13, .08, 0, 0, 0, .58, .26, .42), DRESSED, ST);
    A(cyl(1, 1, 8), mat(0, 1.15, .05, 0, 0, 0, .21, 1.8, .2), OLD, ST9);
    for (const y of [.62, 1.36]) for (let i = 0; i < 4; i++) {
      const a = -1.1 + i * .73; sk(A, mat(Math.sin(a) * .17, y, .05 + Math.cos(a) * .16, 0, a, 0), pick(R, BONE));
    }
    A(box(), mat(0, 2.1, .09, 0, 0, 0, .54, .12, .4), DRESSED, ST); A(box(), mat(0, 2.38, .06, 0, 0, 0, .44, .44, .34), WALL, SM);
    sk(A, mat(0, 2.16, .24, 0, 0, 0, 1.25), BONE[2]);
  },
  bonearch(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 67);
    for (const s of [-1, 1]) {
      A(box(), mat(s * .87, .12, 0, 0, 0, 0, .38, .24, .62), DRESSED, ST); A(box(), mat(s * .88, 1.02, 0, 0, 0, 0, .27, 1.6, .46), OLD, ST9);
      A(box(), mat(s * .85, 1.88, 0, 0, 0, 0, .38, .13, .6), DRESSED, ST);
    }
    for (let i = 0; i < 11; i++) {
      const a = (i + .5) / 11 * PI, x = Math.cos(a) * .86, y = 1.95 + Math.sin(a) * .62;
      A(box(), mat(x, y, 0, 0, 0, a + (a > PI / 2 ? .12 : -.12), .25, .3, .36), i % 2 ? WALL : DRESSED, ST);
      sk(A, mat(Math.cos(a) * .85, y - .09, .2, 0, 0, 0, 1.08), pick(R, BONE));
    }
    sk(A, mat(0, 2.6, .1, 0, 0, 0, 1.7), BONE[2]); for (const s of [-1, 1]) femur(A, s * .08, 2.62, .06, s * .55, 2.78, .06, BONE[1], .026);
  },
  /** Thirty-six days, scratched into the stone in fives. */
  daymarks(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 107), c = '#d3cab4', cut = (x0, y0, x1, y1) => {
      const L = Math.hypot(x1 - x0, y1 - y0); A(box(), mat((x0 + x1) / 2, (y0 + y1) / 2, .004, 0, 0, Math.atan2(x0 - x1, y1 - y0), .014, L, .008), c, BN);
    };
    for (let d = 0; d < 36; d++) {
      const g = Math.floor(d / 5), k = d % 5, x = -.42 + g % 4 * .225, y = 1.62 - Math.floor(g / 4) * .29;
      if (k < 4) cut(x + k * .042 + R(-.005, .005), y + R(-.012, .012), x + k * .042 + R(-.008, .008),
          y + .19 + R(-.015, .015)); else cut(x - .03, y + .035, x + .156, y + .15);
    }
  },
  /** Bones that have slid down from the walls, in the dust. */
  spill(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 69);
    A(mound(Math.floor(R(0, 3))), mat(R(-.3, .3), 0, -.34, 0, R(0, 6), 0, R(.3, .5), R(.03, .08), R(.12, .24)), '#3a342a', DIRT);
    if (R() < .5) for (let i = 0; i < 6; i++) {
      const x = R(-.45, .45), z = R(-.42, -.12), a = R(0, 6.28), L = R(.12, .3);
      stick(A, x, .05, z, x + Math.cos(a) * L, .04, z + Math.sin(a) * L * .5, .018, pick(R, BONE));
    }
    if (R() < .4) sk(A, mat(R(-.35, .35), .02, R(-.36, -.15), R(-.3, .6), R(-1, 1), R(-.6, .6)), pick(R, BONE));
  },
  chips(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 71), k = R();
    if (k < .7) for (let i = 0; i < 6; i++) {
      const a = R(0, 6.28), x = R(-.35, .35), z = R(-.35, .35), L = R(.05, .2);
      stick(A, x, .022, z, x + Math.cos(a) * L, .022, z + Math.sin(a) * L, R(.01, .018), pick(R, BONE));
    }
    if (k > .5) sk(A, mat(R(-.2, .2), 0, R(-.2, .2), .2, R(0, 6), R(-.7, .7)), pick(R, BONE));
  },
});

// ---- furniture ------------------------------------------------------------------------
Object.assign(CRYPT, {
  bonepillar(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 73); A(box(), mat(0, .1, 0, 0, 0, 0, 1.0, .2, 1.0), DRESSED, ST);
    A(cyl(1, 1, 8), mat(0, 1.1, 0, 0, 0, 0, .33, 1.8, .33), OLD, ST9);
    for (const y of [.55, 1.25]) {
      A(cyl(1, 1, 12), mat(0, y - .02, 0, 0, 0, 0, .37, .05, .37), DRESSED, ST);
      for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; sk(A, mat(Math.sin(a) * .31, y, Math.cos(a) * .31, 0, a, 0), pick(R, BONE)); }
    }
    A(cyl(1.3, 1, 12), mat(0, 2.02, 0, 0, 0, 0, .36, .16, .36), DRESSED, ST); A(box(), mat(0, 2.17, 0, 0, 0, 0, .98, .14, .98), DRESSED, ST);
    for (let i = 0; i < 4; i++) sk(A, mat(0, 0, 0, 0, i * PI / 2, 0).multiply(mat(0, 2.24, .36, 0, 0, 0, 1.35)), pick(R, BONE));
    A(box(), mat(0, 2.42, 0, 0, 0, 0, .66, .36, .66), WALL, SM);
  },
  /** Every bone in the body, they say, and forty candles. */
  chandelier(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 75), y = 2.55;
    for (const [r, h, n] of [[.8, y, 12], [.42, y - .34, 6]]) {
      A(torus(.035), mat(0, h, 0, PI / 2, 0, 0, r), RUST, IR);
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.283, x = Math.sin(a) * r, z = Math.cos(a) * r; sk(A, mat(x, h, z, 0, a, 0, 1.05), pick(R, BONE));
        if (R() > .15) candle(A, x, h + .17, z, R(.05, .13), R() > .2); femur(A, x, h - .02, z, x * .92, h - .3, z * .92, pick(R, BONE), .017);
      }
    }
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * 6.283; femur(A, 0, y + .05, 0, Math.sin(a) * .78, y, Math.cos(a) * .78, pick(R, BONE), .024);
      stick(A, Math.sin(a) * .78, y, Math.cos(a) * .78, 0, y + .75, 0, .009, RUST, IR);
    }
    for (let i = 0; i < 12; i++) A(torus(.3), mat(0, y + .8 + i * .09, 0, 0, i % 2 * 1.57, 0, .045), RUST, IR);
    for (let i = 0; i < 5; i++) A(sph(6, 4), mat(0, y - .45 - i * .07, 0, 0, 0, 0, .05 - i * .006), pick(R, BONE), BN); lamp(p, 0, y - .5, 0, 24, 9);
  },
  /** Squared stacks, the way the brothers liked them. */
  bonestack(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 77); A(box(), mat(0, .06, 0, 0, 0, 0, 1.8, .12, 1.8), DRESSED, ST);
    A(box(), mat(0, .46, 0, 0, 0, 0, 1.6, .7, 1.6), OLD, ST9); for (let i = 0; i < 4; i++) row(on(A, mat(0, 0, 0, 0, i * PI / 2, 0)), R, -.8, .8, .8, .7);
    A(box(), mat(0, 1.02, 0, 0, 0, 0, 1.12, .46, 1.12), OLD, ST9);
    for (let i = 0; i < 4; i++) row(on(A, mat(0, 0, 0, 0, i * PI / 2, 0)), R, -.54, .54, 1.24, .45);
    for (let i = 0; i < 9; i++) sk(A, mat((i % 3 - 1) * .22, 1.24, (Math.floor(i / 3) - 1) * .22, 0, R(-.8, .8), 0, 1.1), pick(R, BONE));
    for (let i = 0; i < 4; i++) sk(A, mat((i % 2 - .5) * .19, 1.4, (Math.floor(i / 2) - .5) * .19, 0, R(-.3, .9), 0, 1.1), pick(R, BONE));
    sk(A, mat(0, 1.56, 0, 0, .7, 0, 1.3), BONE[2]);
  },
  bonepit(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 79);
    for (let i = 0; i < 4; i++) {
      const B = on(A, mat(0, 0, 0, 0, i * PI / 2, 0));
      for (let k = 0; k < 4; k++) B(box(), mat(-1.02 + k * .68, .2, 1.3, 0, R(-.02, .02), 0, .66, .4, .3), k % 2 ? WALL : DRESSED, ST);
    }
    A(box(), mat(0, .04, 0, 0, 0, 0, 2.4, .08, 2.4), '#14110d', DK); A(mound(2), mat(0, .02, 0, 0, 0, 0, 1.1, .38, 1.1), '#3a3224', DIRT);
    for (let i = 0; i < 190; i++) {
      const x = R(-1.12, 1.12), z = R(-1.12, 1.12), q = Math.hypot(x, z) / 1.5, y = .12 + .36 * (1 - q * q);
      if (i % 3 === 0) sk(A, mat(x, y, z, R(-.5, .5), R(-1.2, 1.9), R(-.6, .6), 1.08), pick(R, BONE)); else {
        const b = R(0, 6.28), L = R(.14, .3);
        stick(A, x, y + .02, z, THREE.MathUtils.clamp(x + Math.cos(b) * L, -1.14, 1.14), y + R(0, .1), THREE.MathUtils.clamp(z + Math.sin(b) * L, -1.14, 1.14),
            R(.015, .024), pick(R, BONE));
      }
    }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) candle(A, s * 1.3 + R(-.06, .06), .4, -1.3 + i * .1, R(.04, .14), R() > .3);
    lamp(p, -1.1, .95, -1.0, 6, 4.5);
  },
  bonealtar(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 81); A(box(), mat(0, .07, .05, 0, 0, 0, 2.0, .14, 1.0), DRESSED, ST);
    A(box(), mat(0, .5, -.02, 0, 0, 0, 1.56, .74, .6), OLD, ST9); row(A, R, -.78, .78, .42, .24); A(box(), mat(0, .92, 0, 0, 0, 0, 1.84, .11, .8), DRESSED, ST);
    A(box(), mat(0, 1.3, -.32, 0, 0, 0, 1.5, .66, .12), OLD, ST9); fan(A, R, 0, 1.6, -.26, .2, .82, -.05, PI + .05, 18);
    for (let i = 0; i < 9; i++) { const a = i / 8 * PI; sk(A, mat(Math.cos(a) * .32, 1.52 + Math.sin(a) * .32, -.2, 0, 0, 0, .9), pick(R, BONE)); }
    sk(A, mat(0, 1.48, -.18, 0, 0, 0, 1.9), BONE[2]);
    for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) candle(A, s * .66 + R(-.14, .14), .975, R(-.12, .2), R(.06, .28), R() > .2, .026); }
    A(box(), mat(0, .985, .1, 0, 0, 0, .42, .02, .56), '#3a1614', CL); lamp(p, 0, 1.6, .4, 14, 7.5);
  },
  bonethrone(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 83); A(box(), mat(0, .08, .02, 0, 0, 0, 1.96, .16, 1.0), DRESSED, ST);
    A(box(), mat(0, .4, -.1, 0, 0, 0, .8, .48, .6), OLD, ST9); A(box(), mat(0, .67, -.08, 0, 0, 0, .78, .07, .6), '#3a1614', CL);
    A(box(), mat(0, 1.2, -.38, -.06, 0, 0, .78, 1.1, .12), OLD, ST9); fan(A, R, 0, 1.6, -.36, .3, 1.0, -.1, PI + .1, 16);
    for (let i = 0; i < 7; i++) { const a = i / 6 * PI; sk(A, mat(Math.cos(a) * .36, 1.58 + Math.sin(a) * .34, -.3, 0, 0, 0, 1.05), pick(R, BONE)); }
    sk(A, mat(0, 1.46, -.3, 0, 0, 0, 1.6), BONE[2]);
    for (const s of [-1, 1]) {
      femur(A, s * .44, .22, .14, s * .44, .86, .14, BONE[1], .04); femur(A, s * .44, .88, -.34, s * .44, .88, .16, BONE[0], .045);
      sk(A, mat(s * .44, .88, .18, 0, 0, 0, 1.25), BONE[2]);
      for (let l = 0; l < 3; l++) for (let i = 0; i < 3 - l; i++) sk(A, mat(s * .76 + (i - (2 - l) / 2) * .15, .16 + l * .14, .14, 0, R(-.4, .4), 0),
          pick(R, BONE));
      for (let i = 0; i < 4; i++) candle(A, s * .76 + R(-.12, .12), .16, .38 + R(-.05, .05), R(.05, .22), R() > .25, .026);
    }
    lamp(p, 0, 1.3, .55, 13, 7);
  },
  bonelamp(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 85); A(cyl(1, 1.2, 8), mat(0, .07, 0, 0, 0, 0, .24, .14, .24), DRESSED, ST);
    for (let i = 0; i < 4; i++) sk(A, mat(0, 0, 0, 0, i * PI / 2 + .5, 0).multiply(mat(0, .12, .12, 0, 0, 0, .95)), pick(R, BONE));
    for (let i = 0; i < 17; i++) A(cyl(1, .8, 6), mat(0, .28 + i * .068, 0, 0, i * .5, 0, .046 + (i % 2) * .012, .05, .046 + (i % 2) * .012), pick(R, BONE),
        BN);
    for (const s of [-1, 1]) {
      femur(A, 0, 1.3, 0, s * .28, 1.2, 0, BONE[1], .02); femur(A, s * .28, 1.2, 0, s * .34, 1.46, 0, BONE[0], .017); candle(A, s * .34, 1.47, 0, .1);
    }
    sk(A, mat(0, 1.42, 0, 0, 0, 0, 1.3), BONE[2]); candle(A, 0, 1.64, 0, .13); lamp(p, 0, 1.75, .1, 12, 7);
  },
  /** Where the flesh was boiled off, so that the bones could be kept. */
  cauldron(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 87);
    for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283; A(rock(i % 5), mat(Math.sin(a) * .74, .1, Math.cos(a) * .74, i, i, 0, .17), WALL, ST); }
    A(sph(9, 4), mat(0, .03, 0, 0, 0, 0, .6, .07, .6), '#15100c', DIRT);
    for (let i = 0; i < 11; i++) A(rock(i % 5), mat(Math.sin(i * 2.4) * .34, .08, Math.cos(i * 2.4) * .34, i, i, 0, .08), i % 2 ? '#ff6a22' : '#2a1410',
        GL(i % 2 ? 1.6 : .2));
    A(loft([[.24, .2, .2], [.3, .42, .42], [.55, .56, .56], [.82, .52, .52], [.92, .46, .46], [.96, .54, .54], [.98, .5, .5], [.9, .42, .42]], 16, false),
        mat(), '#2b2a2b', IR);
    A(cyl(1, 1, 16), mat(0, .86, 0, 0, 0, 0, .47, .01, .47), '#2b2114', [0, .1, 0, 0]);
    for (let i = 0; i < 6; i++) femur(A, R(-.3, .3), .84, R(-.3, .3), R(-.42, .42), R(1.0, 1.25), R(-.42, .42), pick(R, BONE));
    sk(A, mat(-.1, .82, .14, -.5, .6, .2, 1.1), BONE[2]);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + .5; stick(A, Math.sin(a) * .86, 0, Math.cos(a) * .86, Math.sin(a) * .04, 2.0, Math.cos(a) * .04, .028, RUST, IR);
    }
    for (let i = 0; i < 8; i++) A(torus(.3), mat(0, 1.86 - i * .085, 0, 0, i % 2 * 1.57, 0, .04), RUST, IR);
    (p.em ||= []).push({ k: 'light', x: 0, y: .5, z: .75, a: ['#ff6a24', 12, 6, 1] }, { k: 'smoke', x: 0, y: 1.0, z: 0, a: 1 });
  },
  dryrack(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 89);
    for (const s of [-1, 1]) for (const z of [-.3, .3]) A(box(), mat(s * .9, .85, z, 0, 0, 0, .07, 1.7, .07), BOARD, WD);
    for (let j = 0; j < 3; j++) {
      const y = .4 + j * .55; for (const z of [-.3, .3]) A(box(), mat(0, y, z, 0, 0, 0, 1.84, .05, .05), BOARD, WD);
      for (let i = 0; i < 15; i++) if (R() > .12) {
        const x = -.8 + i * .114;
        if (j === 2 && i % 3 === 0) sk(A, mat(x, y, R(-.1, .15), 0, R(-.6, .6), 0), pick(R, BONE)); else femur(A, x, y + .04, -.34, x + R(-.03, .03), y + .04,
            .34, pick(R, BONE));
      }
    }
  },
  /** Every bone cleaned, counted and put with its fellows. */
  sorting(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 91); for (const s of [-1, 1]) for (const z of [-.3, .3]) A(box(), mat(s * .82, .4, z, 0, 0, 0, .09, .8, .09), ROT, WD);
    A(box(), mat(0, .82, 0, 0, 0, 0, 1.9, .07, .84), BOARD, WD); row(A, R, -.85, .3, .855, -.22);
    for (let i = 0; i < 9; i++) femur(A, -.8 + i * .09, .885, .02, -.8 + i * .09, .885, .33, pick(R, BONE));
    for (let i = 0; i < 12; i++) A(sph(5, 4), mat(R(.1, .45), .88, R(.05, .32), 0, 0, 0, R(.02, .035)), pick(R, BONE), BN);
    A(box(), mat(.66, .885, .1, 0, .2, 0, .34, .05, .44), '#a99b78', [0, .8, .05, 4]);
    for (let i = 0; i < 3; i++) candle(A, .62 + i * .08, .855, -.25, R(.05, .15)); lamp(p, .6, 1.35, .1, 7, 5);
  },
  /** The books in which all of them are written down. */
  desk(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 93); for (const s of [-1, 1]) A(box(), mat(s * .74, .38, -.05, 0, 0, 0, .1, .76, .6), ROT, WD);
    A(box(), mat(0, .79, -.05, 0, 0, 0, 1.76, .07, .74), BOARD, WD);
    for (const s of [-1, 1]) A(box(), mat(s * .19 - .1, .86, .03, .06, 0, s * .1, .36, .035, .46), '#b8aa85', [0, .8, .1, 4]);
    for (let i = 0; i < 7; i++) A(box(), mat(-.1 - .19, .882, -.12 + i * .045, .06, 0, -.1, .24 - (i % 3) * .05, .003, .012), '#2a2018', DK);
    for (let i = 0; i < 4; i++) A(box(), mat(.58 + R(-.02, .02), .86 + i * .075, -.12, 0, R(-.3, .3), 0, .3, .07, .4),
        pick(R, ['#4a2420', '#2c3428', '#3a2e20', '#26303a']), CLAY);
    sk(A, mat(-.66, .825, -.15, 0, .4, 0, 1.15), BONE[2]); candle(A, -.66, 1.03, -.15, .12); candle(A, .3, .825, -.28, .2); candle(A, .22, .825, -.26, .09);
    A(cyl(1, 1, 8), mat(.24, .85, .15, 0, 0, 0, .035, .06, .035), '#16161a', CLAY); stick(A, .24, .87, .15, .33, 1.1, .1, .006, '#b8b0a0', CL);
    A(box(), mat(-.05, .44, .42, 0, .1, 0, .42, .06, .32), BOARD, WD);
    for (const a of [-1, 1]) for (const b of [-1, 1]) A(box(), mat(-.05 + a * .16, .21, .42 + b * .11, 0, 0, 0, .05, .42, .05), ROT, WD);
    lamp(p, 0, 1.4, .15, 9, 5.5);
  },
  linen(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 95), W = 1.84; A(box(), mat(0, .9, -.3, 0, 0, 0, W, 1.8, .04), '#241a12', WD);
    for (const s of [-1, 1]) A(box(), mat(s * W / 2, .9, -.06, 0, 0, 0, .07, 1.8, .52), BOARD, WD);
    for (let j = 0; j < 4; j++) {
      const y = .1 + j * .5; A(box(), mat(0, y, -.06, 0, 0, 0, W, .05, .52), BOARD, WD);
      if (j < 3) for (let i = 0; i < 4; i++) {
        const n = 2 + Math.floor(R(0, 4));
        for (let k = 0; k < n; k++) A(box(), mat(-.66 + i * .44 + R(-.015, .015), y + .06 + k * .075, -.05, 0, R(-.05, .05), 0, .38, .065, .42),
            pick(R, SHROUD), CL);
      }
    }
    shroud(on(A, mat(0, 1.62, -.04, 0, 0, 0, .95)), R);
  },
  larder(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 97); for (const s of [-1, 1]) A(box(), mat(s * .7, .36, 0, 0, 0, 0, .12, .72, .56), ROT, WD);
    A(box(), mat(0, .76, 0, 0, 0, 0, 1.9, .08, .86), BOARD, WD); A(box(), mat(0, .803, 0, 0, 0, .0, .7, .008, .9), '#6b6350', CL);
    for (let i = 0; i < 4; i++) {
      const x = -.68 + i * .45; A(cyl(1, .8, 12), mat(x, .815, .2, 0, 0, 0, .13, .02, .13), '#6a6560', [.6, .5, 0, 0]);
      for (let k = 0; k < 3; k++) femur(A, x - .06, .84, .16 + k * .035, x + .07, .85, .2 + k * .03, pick(R, BONE), .011);
      A(cyl(1, .8, 8), mat(x + .16, .87, .02, 0, 0, 0, .04, .13, .04), '#6a6560', [.6, .5, 0, 0]);
    }
    A(sph(9, 5), mat(0, .84, -.14, 0, 0, 0, .3, .05, .17), '#5a564f', [.6, .5, 0, 0]);
    for (let i = 0; i < 6; i++) femur(A, R(-.2, .2), .88, R(-.24, -.04), R(-.2, .2), .92, R(-.24, -.04), pick(R, BONE), .014);
    for (let i = 0; i < 3; i++) candle(A, -.5 + i * .5, .8, -.3, R(.1, .22)); lamp(p, 0, 1.4, 0, 9, 5.5);
  },
  armsrack(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 99); for (const s of [-1, 1]) A(box(), mat(s * .86, .75, -.2, 0, 0, 0, .09, 1.5, .1), BOARD, WD);
    for (const y of [.35, 1.3]) A(box(), mat(0, y, -.18, 0, 0, 0, 1.8, .08, .1), BOARD, WD);
    for (let i = 0; i < 7; i++) {
      if (R() < .15) continue; const x = -.7 + i * .23, T = on(A, mat(x, 0, -.05, -.09, 0, R(-.05, .05)));
      if (i % 2) { T(cyl(1, 1, 5), mat(0, .95, 0, 0, 0, 0, .016, 1.9, .016), BOARD, WD); T(cone(4), mat(0, 1.98, 0, 0, 0, 0, .035, .22, .015), '#5c5a56', IR);
          } else {
        T(box(), mat(0, .52, 0, 0, 0, 0, .05, .9, .014), '#5c5450', IR); T(box(), mat(0, 1.0, 0, 0, 0, 0, .22, .04, .04), RUST, IR);
        T(cyl(1, 1, 6), mat(0, 1.12, 0, 0, 0, 0, .018, .2, .018), ROT, WD);
      }
    }
    for (const s of [-1, 1]) {
      const T = on(A, mat(s * .5, .4, .2, -.24, 0, R(-.1, .1))); T(cyl(1, 1, 16), mat(0, 0, 0, PI / 2, 0, 0, .36, .05, .36), s > 0 ? '#3a2422' : '#26303a', WD);
      T(torus(.06), mat(0, 0, .02, 0, 0, 0, .36), RUST, IR); T(sph(8, 5), mat(0, 0, .03, 0, 0, 0, .1, .1, .07), RUST, IR);
    }
  },
  mourner(A, p) { const R = seeded(p.x * 2, p.z * 2, 101); kneeler(A, R); if (R() > .5) { candle(A, .3, 0, .42, R(.05, .12)); candle(A, .38, 0, .36, .04, R() > .5); } },
  /** Saints, or what was sold to the abbey as saints. */
  relics(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 103); A(box(), mat(0, .3, -.08, 0, 0, 0, 1.8, .6, .7), DRESSED, ST);
    for (const s of [-1, 0, 1]) A(archWall(.6, 1.2, .44, .08, .6, .5), mat(s * .6, .6, -.38), WALL, ST);
    A(box(), mat(0, 1.2, -.42, 0, 0, 0, 1.8, 1.2, .04), '#3a1614', CL); A(box(), mat(0, 1.84, -.1, 0, 0, 0, 1.92, .1, .74), DRESSED, ST);
    for (const s of [-1, 0, 1]) {
      A(box(), mat(s * .6, .7, -.12, 0, 0, 0, .36, .06, .36), '#3a1614', CL);
      sk(A, mat(s * .6, .73, -.1, 0, R(-.2, .2), 0, 1.5), s ? '#8a6428' : BONE[2], s ? GILT : BN);
      A(torus(.09), mat(s * .6, 1.0, -.2, 0, 0, 0, .15), '#8a6428', GILT); candle(A, s * .6 + .17, .68, .06, .08);
    }
    for (let i = 0; i < 5; i++) A(cone(4), mat((i - 2) * .4, 1.98, -.1, 0, .78, 0, .06, .2, .06), '#8a6428', GILT); lamp(p, 0, 1.1, .4, 9, 5, '#ffc070');
  },
  /** A stone in the floor with somebody under it. */
  ledger(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 105); A(box(), mat(0, .012, 0, 0, R(-.02, .02), 0, .88, .05, 1.86), '#8a857a', ST);
    for (const s of [-1, 1]) {
      A(box(), mat(s * .36, .039, 0, 0, 0, 0, .02, .006, 1.66), '#1c1915', DK); A(box(), mat(0, .039, s * .83, 0, 0, 0, .72, .006, .02), '#1c1915', DK);
    }
    A(box(), mat(0, .039, -.42, 0, 0, 0, .05, .006, .6), '#1c1915', DK); A(box(), mat(0, .039, -.55, 0, 0, 0, .34, .006, .05), '#1c1915', DK);
    for (let i = 0; i < 5; i++) A(box(), mat(R(-.03, .03), .039, .1 + i * .13, 0, 0, 0, R(.3, .55), .006, .035), '#1c1915', DK);
  },
});

// ---- where everything goes ----------------------------------------------------------------
const Z = {
  hall: [['bonewall', 2, 4], ['bonewall', 1, 1], ['none', 1, 4], ['bonepier', 1, .8], ['loculi', 2, 1.4, { set: 'bones' }], ['alcove', 1, 1.2, { what: 'monk' }], ['cage', 2, .8]],
  room: [['bonewall', 2, 5], ['bonepier', 1, 2], ['cage', 2, 1], ['alcove', 1, 1.2, { what: 'pyramid' }], ['none', 1, 1.5]],
  start: [['bonewall', 2, 4], ['bonepier', 1, 2.5], ['alcove', 1, 2.5, { what: 'monk' }]],
  chapel: [['bonewall', 2, 7], ['bonepier', 1, 2.4], ['alcove', 1, 1, { what: 'pyramid' }]],
  boiling: [['none', 1, 6], ['drain', 1, 1.5], ['cage', 2, 1.2], ['pier', 1, 1]],
  brothers: [['alcove', 1, 9, { what: 'monk' }], ['bonepier', 1, 1.2]],
  pit: [['bonewall', 2, 6], ['cage', 2, 3], ['bonepier', 1, 2]],
  records: [['none', 1, 4], ['pier', 1, 1.5], ['alcove', 1, 1.5, { what: 'pyramid' }], ['ashes', 2, 1.5]],
  stacks: [['bonewall', 2, 7], ['bonepier', 1, 1.5], ['cage', 2, 1.5]],
  tomb: [['alcove', 1, 4, { what: 'saint' }], ['bonepier', 1, 2.5], ['bonewall', 2, 2]],
  odo: [['none', 1, 5], ['loculi', 2, 2, { set: 'fresh' }], ['pier', 1, 1]],
  watch: [['none', 1, 4], ['pier', 1, 2.5], ['bonewall', 2, 2]],
  cell: [['none', 1, 4], ['loculi', 2, 3, { set: 'open' }], ['pier', 1, 1.5]],
  secret: [['bonewall', 2, 3], ['alcove', 1, 3, { what: 'saint' }], ['bonepier', 1, 2]],
  vault: [['bonewall', 2, 3], ['cage', 2, 2], ['bonepier', 1, 2]],
  end: [['bonewall', 2, 8], ['bonepier', 1, 3], ['cage', 2, 1.5]],
};
export const LOOK = { zones: Z, arch: 'bonearch', drift: 'spill', bits: 'chips', litter: 1.7, dry: 1, stair: { sky: '#120f0c', dark: 1 } };
/** What stands in each room. Given the placing tools of `furnish`. */
export const ossuary = ({ r, m, put, wall, heap, some, pillars, more, tombAt, centre, mid }) => {
  const flat = { block: false }, litter = (o, n) => some(o, 'bones', n, flat), ledgers = (o, n) => more(o, n, (x, z) => put(o, 'ledger', x, z, 1, 2, flat)),
    light = o => centre(o, 'chandelier', 1, 1, flat), P = o => pillars(o, 0, 'bonepillar');
  return {
    pillar: 'bonepillar', first: ['chapel', 'boiling', 'brothers', 'pit', ...r.shuffle(['records', 'stacks'])],
    USE: {
      start: o => { P(o); wall(o, 'bonelamp', 1); more(o, 1, (x, z) => put(o, 'bonestack', x, z, 2, 2)); ledgers(o, 2); litter(o, 1); },
      chapel: o => { mid(o, 'bonealtar', 2); P(o); light(o); some(o, 'mourner', 4, { rot: PI - .3 }); ledgers(o, 2); wall(o, 'bonelamp', 1, {}, 2); litter(o, 1); },
      boiling: o => {
        centre(o, 'cauldron', 2, 2); wall(o, 'dryrack', 2, {}, 2); more(o, 2, (x, z) => put(o, 'sorting', x, z, 2, 1)); some(o, 'bucket', 2);
        heap(o, ['barrel'], 3); some(o, 'skullpile', 1, flat); litter(o, 2); some(o, 'shrouds', 1, { block: false, rot: 0 });
      },
      brothers: o => { P(o); light(o); for (let k = 0; k < 3; k++) more(o, 1, (x, z) => tombAt(o, x, z)); some(o, 'mourner', 2, { rot: r.f(.2, 1.3) }); wall(o, 'bonelamp', 1); ledgers(o, 3); },
      pit: o => { centre(o, 'bonepit', 3, 3) || centre(o, 'bonestack', 2, 2); P(o); wall(o, 'bonelamp', 1); some(o, 'skullpile', 3, flat); litter(o, 4); heap(o, ['urn'], 3); },
      records: o => { wall(o, 'bookshelf', 1, {}, 5); more(o, 2, (x, z) => put(o, 'desk', x, z, 2, 1)); wall(o, 'jars', 2); heap(o, ['crate'], 3); ledgers(o, 1); litter(o, 1); },
      stacks: o => {
        for (let k = 0; k < 3; k++) more(o, 1, (x, z) => put(o, 'bonestack', x, z, 2, 2)); more(o, 1, (x, z) => put(o, 'sorting', x, z, 2, 1));
        wall(o, 'bonelamp', 1); some(o, 'skullpile', 3, flat); litter(o, 3);
      },
      odo: o => {
        mid(o, 'larder', 2); wall(o, 'linen', 2, {}, 3); wall(o, 'bonelamp', 1); heap(o, ['barrel'], 4); if (o.w * o.h > 60) heap(o, ['barrel', 'crate'], 4);
        more(o, 2, (x, z) => put(o, 'shrouds', x, z, 1, 2, { block: false, rot: 0 })); some(o, 'bucket', 1);
        more(o, 1, (x, z) => put(o, 'shrouds', x, z, 1, 2, { block: false, rot: 0 })); litter(o, 2);
      },
      tomb: o => { P(o); wall(o, 'bonelamp', 1, {}, 2); wall(o, 'statue', 1, {}, 2); some(o, 'mourner', 2, { rot: r.f(.2, 1.3) }); ledgers(o, 2); },
      watch: o => { mid(o, 'armsrack', 2); wall(o, 'armsrack', 2); wall(o, 'brazier', 1, {}, 1); some(o, 'brazier', 1); heap(o, ['crate', 'barrel'], 3); wall(o, 'statue', 1); ledgers(o, 1); },
      cell: o => { more(o, 2, (x, z) => put(o, 'toppled', x, z, 2, 1)); wall(o, 'coffinlean', 1, {}, 2); more(o, 1, (x, z) => put(o, 'coffins', x, z, 2, 1)); wall(o, 'votive', 1); litter(o, 4); },
      secret: o => { mid(o, 'relics', 2); wall(o, 'bonelamp', 1); some(o, 'mourner', 2, { rot: r.f(.2, 1.3) }); heap(o, ['urn'], 3); ledgers(o, 1); },
      vault: o => { mid(o, 'relics', 2); heap(o, ['crate'], 4); wall(o, 'bookshelf', 1, {}, 2); wall(o, 'bonelamp', 1); litter(o, 1); },
      end: o => { mid(o, 'bonethrone', 2); P(o); light(o); some(o, 'mourner', 3, { rot: r.f(.2, 1.3) }); wall(o, 'bonelamp', 1, {}, 2); some(o, 'skullpile', 3, flat); ledgers(o, 3); litter(o, 3); },
    },
  };
};

// The Foundry and the place beneath it: molten bronze, soot, iron, and more bells than anybody could have wanted.
// `FORGE` is scenery added to any finished map, `foundry` furnishes new ones, and `dressBell` builds the last chamber.
import * as THREE from 'three';
import { mat, box, sph, cyl, torus, rock, loft } from './models.js';
import { DRESS, CRYPT, NICHE, seeded, on, pick, archWall, stick, candle, mound, skull, SM, ST, WD, CL, DK, GL, DIRT, BONE, ROT, BOARD, RUST } from './crypt.js';
import { bellShape } from './props.js';
const PI = Math.PI, BRICK = '#3b3233', DRESSED = '#4a4043', SOOT = '#1c1819', IRON = '#35333a', STEEL = '#55535c', BRONZE = '#7a5a30', RED = '#4a1512';
/** Pattern 10 is molten metal: it moves, and it gives off its own light. Pattern 3 is plain stone, 5 is brick. */
const MO = [0, .55, 2.3, 10], BK = [0, .82, 0, 5], IRN = [.75, .5, 0, 0], BZ = [.95, .36, 0, 0], HOT = '#ff7a24';
const lamp = (p, x, y, z, i = 9, r = 6, c = '#ff6a24', f = .3) => (p.em ||= []).push({ k: 'light', x, y, z, a: [c, i, r, f] }),
  smoke = (p, x, y, z) => (p.em ||= []).push({ k: 'smoke', x, y, z, a: 1 }), flame = (p, x, y, z, s) => (p.em ||= []).push({ k: 'flame', x, y, z, a: s });
const chain = (A, x, y0, y1, z, s = .05) => {
  const n = Math.ceil((y1 - y0) / (s * 1.5)); for (let i = 0; i < n; i++) A(torus(.28), mat(x, y0 + (i + .5) * s * 1.5, z, 0, i % 2 * 1.57, 0, s), IRON, IRN);
};
const rivets = (A, x0, x1, y, z, n) => { for (let i = 0; i < n; i++) A(sph(5, 3), mat(x0 + (x1 - x0) * i / (n - 1), y, z, 0, 0, 0, .025), STEEL, IRN); };
const brickArch = (A, w, y, z, r, n = 11) => {
  for (let i = 0; i < n; i++) {
    const a = (i + .5) / n * PI; A(box(), mat(Math.cos(a) * r, y + Math.sin(a) * r, z, 0, 0, a, .24, r * PI / n * 1.02, .14), i % 2 ? BRICK : DRESSED, BK);
  }
};
const coals = (A, R, x, z, w, d, y, n = 20) => {
  for (let i = 0; i < n; i++) A(rock(i % 5), mat(x + R(-w, w), y + R(0, .05), z + R(-d, d), i, i, 0, R(.05, .11)), i % 3 ? '#ff6420' : '#2a1410',
      GL(i % 3 ? R(.9, 2.4) : .1));
};
const gear = (A, x, y, z, r, n, c = IRON) => {
  A(torus(.13), mat(x, y, z, 0, 0, 0, r * .86), c, IRN); A(cyl(1, 1, 14), mat(x, y, z, PI / 2, 0, 0, r * .22, .2, r * .22), STEEL, IRN);
  for (let i = 0; i < 5; i++) A(box(), mat(x, y, z, 0, 0, i / 5 * PI, r * 1.6, r * .11, .07), c, IRN);
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283; A(box(), mat(x + Math.cos(a) * r, y + Math.sin(a) * r, z, 0, 0, a, r * .17, r * 2.4 / n * 1.1, .14), c, IRN);
  }
};

Object.assign(NICHE, {
  bell: (A, C, R) => {
    A(box(), mat(0, 1.86, -.36, 0, 0, 0, .7, .1, .12), BOARD, WD); bellShape(on(C, mat(0, .72, 0)), mat(0, 0, 0, 0, R(0, 6), R(-.08, .08), .27), '#6b5230', BZ);
    if (R() > .5) for (let i = 0; i < 3; i++) candle(A, -.2 + i * .2, .34, -.05, R(.03, .12), R() > .4);
  }
});
Object.assign(DRESS, {
  /** An arched hearth in the wall, with a fire behind it that nobody has to feed. */
  hearth(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 211), W = 2; A(archWall(W, 2.6, 1.3, .34, .62, .6), mat(0, 0, -.58), BRICK, BK);
    A(box(), mat(0, 1.3, -.92, 0, 0, 0, W, 2.6, .05), '#ff5a18', GL(.32));
    for (const s of [-1, 1]) A(box(), mat(s * .78, .9, -.7, 0, 0, 0, .3, 1.8, .4), '#5a2a1a', BK);
    A(box(), mat(0, .28, -.4, 0, 0, 0, 1.5, .16, 1.0), DRESSED, BK); coals(A, R, 0, -.48, .56, .28, .42, 34); brickArch(A, W, .98, .05, .75);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) A(box(), mat(s * .77, .42 + i * .2, .05, 0, 0, 0, i % 2 ? .22 : .3, .185, .14), i % 2 ? BRICK
        : DRESSED, BK);
    for (let i = 0; i < 7; i++) A(box(), mat(-.48 + i * .16, .72, .02, 0, 0, 0, .028, .74, .03), SOOT, IRN);
    A(box(), mat(0, .7, .04, 0, 0, 0, 1.2, .05, .04), SOOT, IRN); A(box(), mat(0, 2.46, .04, 0, 0, 0, W, .22, .2), DRESSED, BK);
    A(box(), mat(0, 1.92, .03, 0, 0, 0, .5, .3, .05), IRON, IRN); lamp(p, 0, .85, .55, 26, 8.5, '#ff5e1c', .7); flame(p, R(-.2, .2), .5, -.35, 1.1);
  },
  /** Bronze running down through the wall, on its way to somewhere below. */
  moltenfall(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 213); A(archWall(1, 2.6, .5, .02, 2.0, .3), mat(0, 0, -.28), BRICK, BK);
    A(box(), mat(0, 1.3, -.42, 0, 0, 0, 1, 2.6, .05), '#200c08', SM);
    A(loft([[0, .2, .05], [.4, .13, .05], [1.2, .15, .05], [2.0, .11, .05], [2.4, .14, .05]], 9), mat(0, .1, -.3), HOT, MO);
    A(box(), mat(0, 2.28, -.12, -.3, 0, 0, .44, .1, .5), IRON, IRN); A(box(), mat(0, .1, .2, 0, 0, 0, .95, .2, .75), DRESSED, BK);
    A(cyl(1, 1, 14), mat(0, .205, .17, 0, 0, 0, .36, .02, .28), HOT, MO);
    for (let i = 0; i < 5; i++) A(rock(i), mat(R(-.4, .4), .22, R(.35, .5), i, i, 0, R(.04, .09)), SOOT, ST); lamp(p, 0, 1.0, .5, 24, 8, '#ff6a20', .25);
  },
  pipes(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 215), W = p.w, h = W / 2;
    for (const [y, r] of [[2.2, .13], [1.86, .09], [.42, .11]]) {
      A(cyl(1, 1, 10), mat(0, y, .13, 0, 0, PI / 2, r, W, r), y > 2 ? BRONZE : IRON, y > 2 ? BZ : IRN);
      for (const x of [-h + .12, 0, h - .12]) A(cyl(1, 1, 10), mat(x, y, .13, 0, 0, PI / 2, r * 1.35, .07, r * 1.35), STEEL, IRN);
    }
    const x = R(-h + .4, h - .4); A(cyl(1, 1, 10), mat(x, 1.14, .13, 0, 0, 0, .08, 1.5, .08), IRON, IRN);
    A(torus(.14), mat(x, 1.2, .3, 0, 0, 0, .15), '#6a2a1c', IRN);
    for (let i = 0; i < 2; i++) A(box(), mat(x, 1.2, .3, 0, 0, i * 1.57, .28, .03, .03), '#6a2a1c', IRN);
    A(cyl(1, 1, 7), mat(x, 1.2, .2, PI / 2, 0, 0, .03, .2, .03), STEEL, IRN); if (R() > .55) smoke(p, x + .2, 1.9, .3);
  },
  ironpier(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 217); A(box(), mat(0, .14, .1, 0, 0, 0, .64, .28, .5), DRESSED, BK);
    A(box(), mat(0, 1.3, .05, 0, 0, 0, .36, 2.3, .3), IRON, IRN); for (const s of [-1, 1]) A(box(), mat(s * .19, 1.3, .16, 0, 0, 0, .08, 2.3, .14), STEEL, IRN);
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) A(sph(5, 3), mat(s * .19, .4 + i * .26, .24, 0, 0, 0, .024), STEEL, IRN);
    A(box(), mat(0, 2.44, .1, 0, 0, 0, .7, .22, .5), IRON, IRN);
    if (R() > .55) {
      stick(A, 0, 1.75, .2, 0, 1.9, .55, .02, RUST, IRN); A(cyl(1.25, .75, 9), mat(0, 1.84, .56, 0, 0, 0, .13, .13, .13), IRON, IRN);
      coals(A, R, 0, .56, .07, .07, 1.9, 8); lamp(p, 0, 2.1, .6, 15, 7.5, '#ff8030', .6); flame(p, 0, 1.92, .56, .9);
    }
  },
  chainwall(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 219); A(cyl(1, 1, 8), mat(0, 2.36, .16, 0, 0, PI / 2, .035, .96, .035), STEEL, IRN);
    for (let i = 0; i < 5; i++) {
      const x = -.38 + i * .19, y = R(.7, 1.6); chain(A, x, y, 2.36, .17, .038);
      if (i % 2) { A(torus(.18, 4.2), mat(x, y - .09, .17, 0, 0, 2.4, .08), STEEL, IRN); } else if (R() > .4) {
        A(cyl(1, .8, 10), mat(x, y - .1, .17, 0, 0, 0, .1, .16, .1), IRON, IRN); stick(A, x, y - .04, .17, x, y + .1, .17, .012, STEEL, IRN);
      }
    }
  },
  gears(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 221); A(box(), mat(0, 1.3, -.3, 0, 0, 0, 2, 2.6, .3), '#201b1d', SM);
    for (const s of [-1, 1]) A(box(), mat(s * .95, 1.3, -.02, 0, 0, 0, .14, 2.6, .36), IRON, IRN); A(box(), mat(0, 2.5, -.02, 0, 0, 0, 2, .2, .36), IRON, IRN);
    gear(A, -.3, 1.42, .0, .62, 18); gear(A, .48, .82, .06, .4, 12, '#4a3a2a'); gear(A, .44, 1.86, -.04, .34, 11, STEEL); rivets(A, -.8, .8, 2.5, .18, 9);
    A(box(), mat(0, .14, 0, 0, 0, 0, 2, .28, .4), DRESSED, BK);
  },
  banner(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 223); A(cyl(1, 1, 7), mat(0, 2.36, .14, 0, 0, PI / 2, .026, .9, .026), RUST, IRN);
    for (let i = 0; i < 6; i++) {
      const x = -.32 + i * .128, L = R(1.25, 1.75);
      A(box(), mat(x, 2.34 - L / 2, .13 + Math.sin(i * 1.9) * .025, R(-.03, .03), Math.sin(i * 2.1) * .3, 0, .135, L, .012), i % 2 ? RED : '#40110f', CL);
    }
    const c = '#a5803a', q = [0, .55, .06, 0];
    A(loft([[-.24, .26, .012], [-.18, .21, .012], [.06, .14, .012], [.18, .1, .012], [.22, .02, .012]], 12), mat(0, 1.62, .18), c, q);
    A(sph(6, 4), mat(0, 1.33, .18, 0, 0, 0, .05, .05, .014), c, q);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; A(box(), mat(Math.cos(a) * .32, 1.6 + Math.sin(a) * .32, .175, 0, 0, a, .07, .018, .012), c, q); }
  },
  /** An iron rib that carries the roof over a passage. */
  forgearch(A, p) {
    for (const s of [-1, 1]) {
      A(box(), mat(s * .87, .16, 0, 0, 0, 0, .38, .32, .62), DRESSED, BK); A(box(), mat(s * .9, 1.1, 0, 0, 0, 0, .2, 1.7, .4), IRON, IRN);
      for (const z of [-1, 1]) A(box(), mat(s * .88, 1.1, z * .19, 0, 0, 0, .28, 1.7, .05), STEEL, IRN);
      for (let i = 0; i < 6; i++) A(sph(5, 3), mat(s * .84, .45 + i * .26, .225, 0, 0, 0, .024), STEEL, IRN);
    }
    for (let i = 0; i < 11; i++) {
      const a = (i + .5) / 11 * PI; A(box(), mat(Math.cos(a) * .88, 1.95 + Math.sin(a) * .64, 0, 0, 0, a + (a > PI / 2 ? .12 : -.12), .2, .3, .4), IRON, IRN);
    }
  },
  soot(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 225);
    for (let i = 0; i < 2; i++) A(mound(i), mat(R(-.35, .35), 0, R(-.42, -.2), 0, R(0, 6), 0, R(.22, .45), R(.04, .1), R(.12, .26)),
        pick(R, ['#161213', '#1f1a1a']), DIRT);
    for (let i = 0; i < 4; i++) A(rock(i), mat(R(-.4, .4), .03, R(-.4, .2), i, i, 0, R(.03, .08)), R() > .85 ? '#ff5a1c' : SOOT, R() > .85 ? GL(.8) : ST);
  },
  clinker(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 227), k = R();
    if (k < .5) for (let i = 0; i < 7; i++) {
      const hot = R() > .82;
      A(rock(i % 5), mat(R(-.35, .35), .03, R(-.35, .35), i, i, 0, R(.03, .09)), hot ? '#ff5a1c' : pick(R, [SOOT, '#2a2426', '#3a2a20']), hot ? GL(1.1) : ST);
    } else if (k < .72) for (let i = 0; i < 6; i++) A(torus(.28), mat(-.2 + i * .075, .02, Math.sin(i) * .06, PI / 2, 0, i % 2 ? .6 : -.4, .045), IRON,
        IRN); else if (k < .86) {
      stick(A, -.3, .03, 0, .3, .03, .12, .018, STEEL, IRN); A(cyl(1, .8, 9), mat(.36, .05, .13, .3, 0, 0, .09, .1, .09), IRON, IRN);
    } else { const M = mat(0, .1, 0, 1.4, R(0, 6), 0, .16); bellShape(A, M, '#5f4a2e', BZ); }
  },
});

Object.assign(CRYPT, {
  /** The great furnace. It is as tall as a house, and it has not gone out for a hundred years. */
  blast(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 231); A(box(), mat(0, .16, 0, 0, 0, 0, 2.94, .32, 1.9), DRESSED, BK);
    A(loft([[0, 1.95, 1.2], [.8, 1.9, 1.16], [1.7, 1.5, .95], [2.7, 1.12, .75]], 4).clone().rotateY(PI / 4), mat(0, .3, -.12, 0, 0, 0, .98, 1, .98), BRICK, BK);
    for (const y of [.95, 1.7, 2.35]) { const q = y < 1.2 ? 1.36 : y < 2 ? 1.12 : .92; A(box(), mat(0, y, -.12, 0, 0, 0, q * 2, .09, q * 1.26), IRON, IRN); }
    brickArch(A, 1, .72, .9, .5, 11); A(cyl(1, 1, 20), mat(0, .72, .82, PI / 2, 0, 0, .42, .12, .42), '#ff5a18', GL(2.6));
    A(box(), mat(0, .42, .82, 0, 0, 0, .84, .5, .12), '#ff5a18', GL(2.2));
    for (let i = 0; i < 5; i++) A(box(), mat(-.32 + i * .16, .64, .92, 0, 0, 0, .035, .95, .035), SOOT, IRN); coals(A, R, 0, 1.12, .55, .12, .34, 16);
    for (const s of [-1, 1]) {
      A(cyl(1, 1, 9), mat(s * 1.1, 1.0, .72, PI / 2, 0, 0, .12, .5, .12), BRONZE, BZ);
      A(cyl(1, 1, 9), mat(s * 1.24, 1.7, .3, 0, 0, 0, .1, 1.8, .1), BRONZE, BZ);
    }
    A(box(), mat(0, 1.42, .72, .2, 0, 0, .7, .46, .06), IRON, IRN); bellShape(A, mat(0, 1.3, .8, .2, 0, 0, .13), BRONZE, BZ);
    lamp(p, 0, .95, 1.45, 42, 11, '#ff5a1a', .7); lamp(p, 0, 2.9, .1, 14, 7, '#ff6a24', .8); flame(p, 0, .55, 1.0, 2.0); flame(p, 0, 2.9, -.1, 2.2);
    smoke(p, 0, 3.0, -.1);
  },
  /** A ladle the size of a cart, hanging from its crane, still full. */
  crucible(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 233);
    for (const s of [-1, 1]) {
      stick(A, s * .92, 0, -.8, s * .86, 2.72, 0, .075, IRON, IRN); stick(A, s * .92, 0, .8, s * .86, 2.72, 0, .075, IRON, IRN);
      stick(A, s * .9, 1.2, -.44, s * .9, 1.2, .44, .04, STEEL, IRN); A(box(), mat(s * .92, .05, 0, 0, 0, 0, .2, .1, 1.8), DRESSED, BK);
    }
    A(box(), mat(0, 2.74, 0, 0, 0, 0, 2.0, .16, .22), IRON, IRN); chain(A, -.42, 1.72, 2.68, 0, .05); chain(A, .42, 1.72, 2.68, 0, .05);
    A(cyl(1, 1, 8), mat(0, 1.62, 0, 0, 0, PI / 2, .045, 1.24, .045), STEEL, IRN);
    A(loft([[0, .3, .3], [.12, .44, .44], [.75, .52, .52], [.86, .55, .55], [.86, .47, .47], [.7, .44, .44]], 18, false), mat(0, .82, 0), IRON, IRN);
    A(loft([[.0, .02, .02], [.01, .31, .31]], 14), mat(0, .81, 0), IRON, IRN); A(torus(.06), mat(0, 1.25, 0, PI / 2, 0, 0, .5), STEEL, IRN);
    A(cyl(1, 1, 18), mat(0, 1.6, 0, 0, 0, 0, .47, .02, .47), HOT, MO); A(box(), mat(0, 1.62, .54, .5, 0, 0, .2, .1, .16), IRON, IRN);
    A(cyl(1, 1, 7), mat(.02, 1.32, .56, 0, 0, 0, .025, .5, .02), HOT, MO); lamp(p, 0, 2.0, .3, 28, 9.5, '#ff7a2a', .2);
    A(mound(1), mat(0, 0, .5, 0, 0, 0, .3, .04, .24), HOT, [0, .5, 1.1, 10]);
  },
  /** Where the bells were poured. The last one is still in the ground. */
  castpit(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 235);
    for (let i = 0; i < 4; i++) {
      const B = on(A, mat(0, 0, 0, 0, i * PI / 2, 0));
      for (let k = 0; k < 4; k++) B(box(), mat(-1.02 + k * .68, .15, 1.33, 0, 0, 0, .66, .3, .3), k % 2 ? BRICK : DRESSED, BK);
    }
    A(box(), mat(0, .05, 0, 0, 0, 0, 2.5, .04, 2.5), '#171214', DIRT); A(cyl(1, 1, 30), mat(0, .08, 0, 0, 0, 0, 1.08, .05, 1.08), '#2c2422', ST);
    A(cyl(1, 1, 30), mat(0, .1, 0, 0, 0, 0, .98, .05, .98), HOT, MO);
    A(loft([[0, .8, .8], [.12, .76, .76], [.3, .63, .63], [.6, .5, .5], [.95, .44, .44], [1.15, .32, .32], [1.22, .05, .05]], 24), mat(0, .1, 0), '#3a2c26',
        ST);
    for (let i = 0; i < 3; i++) A(torus(.02), mat(0, .28 + i * .3, 0, PI / 2, 0, 0, .73 - i * .13), '#ff7a2a', GL(1.3));
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; stick(A, Math.sin(a) * 1.25, .3, Math.cos(a) * 1.25, 0, 1.75, 0, .035, IRON, IRN); }
    A(torus(.2), mat(0, 1.8, 0, 0, .6, 0, .12), STEEL, IRN);
    for (let i = 0; i < 7; i++) stick(A, R(-1.2, 1.2), .34, 1.3, R(-1.2, 1.2), .36, 1.42, .018, STEEL, IRN); lamp(p, 0, .8, 1.0, 26, 9, '#ff6a20', .2);
    lamp(p, -1, .8, -.3, 14, 7, '#ff6a20', .2);
  },
  /** A trough of running bronze let into the floor. */
  channel(A, p) {
    const L = p.len || 1; A(box(), mat(0, .06, 0, 0, 0, 0, .98, .12, L), DRESSED, BK);
    for (const s of [-1, 1]) for (let i = 0; i < L * 2; i++) A(box(), mat(s * .38, .15, -L / 2 + .25 + i * .5, 0, 0, 0, .24, .14, .485), i % 2 ? BRICK
        : DRESSED, BK);
    A(box(), mat(0, .14, 0, 0, 0, 0, .54, .03, L), HOT, MO); lamp(p, 0, .55, 0, 11, 5.5, '#ff6418', .15);
  },
  bellcradle(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 237), big = p.v % 3; for (const z of [-.62, .62]) A(box(), mat(0, .09, z, 0, R(-.03, .03), 0, 1.7, .18, .2), BOARD, WD);
    for (const x of [-.55, .55]) A(box(), mat(x, .24, 0, 0, R(-.03, .03), 0, .18, .14, 1.6), ROT, WD); const s = big ? .78 : .62;
    bellShape(A, mat(0, .31, 0, 0, R(0, 6), 0, s), pick(R, ['#7a5a30', '#6b5230', '#5f5a3a']), [.95, .4, 0, 0]);
    A(cyl(1, 1, 8), mat(0, .31 + s * 1.72, 0, 0, 0, PI / 2, .05, .9, .05), BOARD, WD);
    if (R() > .5) {
      const a = R(0, 6), n = 5;
      for (let i = 0; i < n; i++) A(box(), mat(Math.sin(a) * s * .9 + i * .012, .42 + i * .12, Math.cos(a) * s * .9, 0, a, R(-.5, .5), .02, .15, .03),
          '#0c0908', DK);
    }
  },
  bellows(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 239); for (const x of [-.6, .6]) A(box(), mat(x, .25, 0, 0, 0, 0, .14, .5, .7), BOARD, WD);
    A(loft([[-.8, .06, .06], [-.5, .1, .1], [-.45, .34, .2], [.35, .42, .3], [.72, .32, .22]], 12), mat(.05, .72, 0, 0, 0, -PI / 2), '#4a2f20', CL);
    for (let i = 0; i < 6; i++) A(torus(.06), mat(-.25 + i * .17, .72, 0, 0, PI / 2, 0, .3 + i * .012, .37 + i * .015, .3), '#33211a', CL);
    A(box(), mat(.1, 1.03, 0, 0, 0, .06, 1.3, .06, .62), BOARD, WD); A(box(), mat(.1, .42, 0, 0, 0, 0, 1.3, .06, .62), BOARD, WD);
    A(cyl(.5, 1, 9), mat(-.92, .7, 0, 0, 0, PI / 2, .1, .42, .1), IRON, IRN); stick(A, .7, 1.05, 0, 1.0, 1.6, 0, .035, BOARD, WD);
    A(box(), mat(1.0, 1.62, 0, 0, 0, 0, .06, .06, .5), BOARD, WD);
  },
  coalheap(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 241); A(mound(2), mat(0, 0, 0, 0, 0, 0, .95, .5, .55), '#121012', DIRT);
    for (let i = 0; i < 55; i++) {
      const a = R(0, 6.28), q = Math.sqrt(R());
      A(rock(i % 5), mat(Math.cos(a) * q * 1.0, .52 * (1 - q * q) + .03, Math.sin(a) * q * .58, i, i, 0, R(.06, .14)),
          pick(R, ['#19171a', '#0f0e10', '#242024']), [0, .45, 0, 3]);
    }
    stick(A, .35, .3, .2, .6, 1.3, .5, .02, BOARD, WD); A(box(), mat(.32, .26, .18, .4, .5, .2, .26, .32, .025), STEEL, IRN);
  },
  /** The shape of a bell, turned in wood, so that the founder could see it before it was made. */
  patternbell(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 243), s = R(.34, .46); A(cyl(1, 1.1, 12), mat(0, .16, 0, 0, 0, 0, .44, .32, .44), BOARD, WD);
    bellShape(A, mat(0, .32, 0, 0, R(0, 6), 0, s), pick(R, ['#7a5f3e', '#6a4f34', '#8a7450']), WD);
    for (let i = 0; i < 8; i++) A(torus(.4, 3), mat(R(-.4, .4), .02, R(-.4, .4), PI / 2, 0, R(0, 6), .04), '#9a8258', WD);
  },
  /** Working drawings. The one on top is not of any bell that hangs in a church. */
  drawing(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 245); for (const s of [-1, 1]) for (const z of [-.3, .3]) A(box(), mat(s * .8, .39, z, 0, 0, 0, .08, .78, .08), ROT, WD);
    A(box(), mat(0, .82, 0, 0, 0, 0, 1.86, .06, .86), BOARD, WD);
    for (let i = 0; i < 4; i++) A(box(), mat(R(-.4, .3), .855 + i * .006, R(-.1, .1), 0, R(-.4, .4), 0, R(.5, .8), .004, R(.4, .6)),
        pick(R, ['#b0a27c', '#a3946e', '#bdb08c']), CL);
    const c = '#2a1d14';
    for (let i = 0; i <= 16; i++) {
      const t = i / 16, r = [.24, .22, .18, .155, .145, .13, .09][Math.floor(t * 6)];
      for (const s of [-1, 1]) A(box(), mat(-.05 + s * r, .882, .2 - t * .38, 0, 0, 0, .008, .003, .026), c, DK);
    }
    A(torus(.02), mat(-.05, .884, .06, PI / 2, 0, 0, .1), c, DK);
    for (let i = 0; i < 5; i++) A(cyl(1, 1, 7), mat(.6 + R(-.05, .05), .9 + (i > 2 ? .07 : 0), -.18 + i % 3 * .085, PI / 2 - 1.57, 0, PI / 2, .036, .5, .036),
        '#a3946e', CL);
    for (let i = 0; i < 2; i++) candle(A, -.75 + i * .1, .85, -.24, R(.08, .2)); stick(A, .35, .87, .1, .5, .9, .32, .01, STEEL, IRN);
    stick(A, .5, .9, .32, .62, .87, .08, .01, STEEL, IRN); lamp(p, -.3, 1.35, .1, 8, 5.5, '#ffb060', .5);
  },
  cot(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 247);
    for (const s of [-1, 1]) for (const z of [-.32, .32]) A(box(), mat(s * .88, .2, z, 0, 0, 0, .07, .4, .07), IRON, IRN);
    A(box(), mat(0, .3, 0, 0, 0, 0, 1.84, .06, .7), IRON, IRN); A(sph(10, 5), mat(0, .36, 0, 0, 0, 0, .9, .1, .34), '#3a3230', CL);
    A(sph(8, 5), mat(-.68, .43, 0, 0, 0, 0, .2, .08, .26), '#5a5046', CL); A(box(), mat(.25, .42, 0, 0, 0, 0, 1.2, .05, .72), R() > .5 ? RED : '#2c2a30', CL);
    if (R() > .5) A(box(), mat(.7, .5, 0, 0, .3, 0, .34, .1, .3), '#2c2a30', CL);
  },
  /** The quenching trough. The water has been boiling for so long that it has nearly gone. */
  quench(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 249), W = 2.8; A(box(), mat(0, .08, 0, 0, 0, 0, W, .16, .9), DRESSED, BK);
    for (const s of [-1, 1]) {
      A(box(), mat(0, .42, s * .4, 0, 0, 0, W, .54, .12), DRESSED, BK); A(box(), mat(s * (W / 2 - .06), .42, 0, 0, 0, 0, .12, .54, .9), DRESSED, BK);
    }
    A(box(), mat(0, .56, 0, 0, 0, 0, W - .2, .02, .7), '#141a1c', [0, .06, 0, 0]);
    for (let i = 0; i < 4; i++) {
      const x = -1 + i * .62; stick(A, x, .5, 0, x + R(-.1, .1), 1.2, .32, .02, STEEL, IRN);
      A(box(), mat(x, .58, 0, 0, R(-.3, .3), 0, .1, .08, .4), '#ff5a1c', GL(.7));
    }
    for (const x of [-.8, .1, .9]) smoke(p, x, .7, 0); lamp(p, 0, 1.0, .3, 5, 4.5, '#ff7a3a', .3);
  },
  /** A hook on a long chain, out of the dark. */
  hanghook(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 251), y = R(1.9, 2.3); chain(A, 0, y, 4.6, 0, .055);
    A(torus(.16, 4.4), mat(0, y - .15, 0, 0, R(0, 3), 2.3, .15), STEEL, IRN);
    if (R() > .5) { bellShape(A, mat(0, y - .82, 0, 0, 0, R(-.1, .1), .3), '#5f4a2e', BZ); }
  },
  ingots(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 253);
    for (let l = 0; l < 3; l++) for (let i = 0; i < 3 - l; i++) for (const z of [-.2, .2]) A(box(),
        mat(-.26 + i * .26 + l * .13, .08 + l * .14, z + R(-.02, .02), 0, R(-.05, .05), 0, .22, .13, .36), pick(R, [BRONZE, '#6b5230', '#4f5f78']), BZ);
  },
  /** They pray to it. It answers. */
  bellaltar(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 255); A(box(), mat(0, .1, .02, 0, 0, 0, 1.98, .2, 1.0), DRESSED, BK);
    A(box(), mat(0, .5, -.05, 0, 0, 0, 1.6, .64, .62), BRICK, BK); A(box(), mat(0, .86, -.05, 0, 0, 0, 1.8, .1, .8), IRON, IRN);
    A(box(), mat(0, .62, .29, 0, 0, 0, .6, .5, .02), RED, CL);
    for (const s of [-1, 1]) {
      stick(A, s * .6, .9, -.25, s * .5, 2.5, -.25, .05, IRON, IRN);
      for (let i = 0; i < 5; i++) candle(A, s * .68 + R(-.12, .12), .91, R(-.2, .2), R(.06, .3), R() > .2, .026);
    }
    A(box(), mat(0, 2.5, -.25, 0, 0, 0, 1.3, .12, .14), IRON, IRN); bellShape(A, mat(0, 1.24, -.25, 0, 0, 0, .5), '#8a6732', [1, .3, 0, 0]);
    for (let i = 0; i < 6; i++) skull(A, mat(-.42 + i * .17, .2, .42, 0, R(-.4, .4), 0), pick(R, BONE));
    A(box(), mat(0, .915, .15, 0, 0, 0, .5, .006, .24), '#2a0c08', [0, .1, 0, 0]); lamp(p, 0, 1.5, .5, 18, 8, '#ff9040', .6);
  },
  firepot(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 257); A(cyl(.7, 1, 6), mat(0, .22, 0, 0, 0, 0, .3, .44, .3), DRESSED, BK);
    A(cyl(1.35, .8, 12), mat(0, .6, 0, 0, 0, 0, .3, .32, .3), IRON, IRN); A(torus(.08), mat(0, .76, 0, PI / 2, 0, 0, .4), STEEL, IRN);
    coals(A, R, 0, 0, .22, .22, .72, 18); lamp(p, 0, 1.3, .1, 24, 9.5, '#ff7a2c', .8); flame(p, 0, .8, 0, 1.8);
  },
  /** A pillar of iron, with a fire burning in the heart of it. */
  furnacepillar(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 259); A(box(), mat(0, .12, 0, 0, 0, 0, 1.0, .24, 1.0), DRESSED, BK);
    A(cyl(1, 1.08, 8), mat(0, 1.35, 0, 0, PI / 8, 0, .36, 2.3, .36), IRON, IRN);
    for (const y of [.4, 1.25, 2.1]) {
      A(cyl(1, 1, 8), mat(0, y, 0, 0, PI / 8, 0, .42, .12, .42), STEEL, IRN);
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; A(sph(5, 3), mat(Math.sin(a) * .41, y, Math.cos(a) * .41, 0, 0, 0, .03), STEEL, IRN); }
    }
    for (let i = 0; i < 4; i++) {
      const B = on(A, mat(0, 0, 0, 0, i * PI / 2, 0));
      for (let k = 0; k < 3; k++) B(box(), mat(-.09 + k * .09, .82, .335, 0, 0, 0, .04, .5, .05), '#ff6420', GL(1.7));
    }
    A(box(), mat(0, 2.5, 0, 0, 0, 0, .96, .2, .96), IRON, IRN); lamp(p, .3, .9, .7, 13, 6.5, '#ff6420', .5);
  },
});

// ---- where everything goes -----------------------------------------------------------------------------
const Z = {
  hall: [['none', 1, 5], ['pipes', 2, 2.4], ['ironpier', 1, 1.8], ['moltenfall', 1, .5], ['chainwall', 1, 1], ['gears', 2, .6], ['alcove', 1, .7, { what: 'bell' }]],
  room: [['none', 1, 3], ['pipes', 2, 2.5], ['ironpier', 1, 2], ['hearth', 2, 1.4], ['chainwall', 1, 1.2], ['gears', 2, 1]],
  start: [['ironpier', 1, 2.4], ['hearth', 2, 1.6], ['pipes', 2, 2], ['none', 1, 2]],
  casting: [['hearth', 2, 2.4], ['moltenfall', 1, 1.7], ['ironpier', 1, 2.4], ['chainwall', 1, 1.6], ['none', 1, 1]],
  furnaces: [['hearth', 2, 6], ['ironpier', 1, 2.5], ['pipes', 2, 1]],
  patterns: [['none', 1, 5], ['alcove', 1, 2.4, { what: 'bell' }], ['ironpier', 1, 1.5], ['chainwall', 1, 1]],
  bellstore: [['alcove', 1, 7, { what: 'bell' }], ['ironpier', 1, 2], ['none', 1, 1]],
  quenching: [['pipes', 2, 5], ['ironpier', 1, 2], ['chainwall', 1, 1.4], ['hearth', 2, 1]],
  barracks: [['none', 1, 4], ['banner', 1, 2.5], ['ironpier', 1, 2]],
  chantry: [['banner', 1, 4], ['alcove', 1, 3, { what: 'bell' }], ['ironpier', 1, 2]],
  engine: [['gears', 2, 7], ['pipes', 2, 2], ['ironpier', 1, 1.5]],
  secret: [['none', 1, 2], ['alcove', 1, 3, { what: 'bell' }]], vault: [['none', 1, 2], ['ironpier', 1, 2], ['chainwall', 1, 1]],
  end: [['moltenfall', 1, 3], ['banner', 1, 3], ['ironpier', 1, 2.6], ['hearth', 2, 1.4]],
};
export const FORGE = {
  zones: Z, arch: 'forgearch', drift: 'soot', bits: 'clinker', litter: 1.3, dry: 1, noweb: 1, flat: ['pipes', 'ironpier', 'chainwall', 'banner'],
    stair: { sky: '#1a0c08', dark: 1 }
};
export const foundry = ({ r, m, put, wall, heap, some, pillars, more, centre, mid }) => {
  const flat = { block: false }, P = o => pillars(o, 0, 'furnacepillar'), hooks = (o, n) => some(o, 'hanghook', n, flat);
  return {
    first: ['casting', 'furnaces', 'bellstore', 'quenching', ...r.shuffle(['engine', 'barracks', 'chantry', 'patterns'])],
    USE: {
      start: o => { P(o); wall(o, 'coalheap', 2); heap(o, ['crate', 'barrel'], 3); hooks(o, 1); },
      casting: o => {
        const c = centre(o, 'castpit', 3, 3); more(o, 1, (x, z) => put(o, 'crucible', x, z, 2, 2));
        if (c) for (let z = o.z; z < c.z - 1.6; z++) put(o, 'channel', Math.floor(c.x), z, 1, 1, { rot: 0 }); P(o); wall(o, 'coalheap', 2);
        some(o, 'ingots', 2); hooks(o, 2);
      },
      furnaces: o => { mid(o, 'blast', 3) || centre(o, 'blast', 3, 2); wall(o, 'bellows', 2); wall(o, 'coalheap', 2, {}, 2); some(o, 'ingots', 2); P(o); some(o, 'anvil', 1); hooks(o, 1); },
      bellstore: o => { for (let k = 0; k < 4; k++) more(o, 1, (x, z) => put(o, 'bellcradle', x, z, 2, 2)); some(o, 'firepot', 1); hooks(o, 3); heap(o, ['crate'], 2); },
      quenching: o => {
        more(o, 1, (x, z) => put(o, 'quench', x, z, 3, 1)); more(o, 1, (x, z) => put(o, 'quench', x, z, 3, 1)); some(o, 'anvil', 2); wall(o, 'armsrack', 2);
        some(o, 'firepot', 1); heap(o, ['barrel'], 3); hooks(o, 1);
      },
      engine: o => { P(o); more(o, 1, (x, z) => put(o, 'crucible', x, z, 2, 2)); wall(o, 'bellows', 2, {}, 2); some(o, 'firepot', 1); some(o, 'ingots', 1); hooks(o, 1); },
      barracks: o => { wall(o, 'cot', 2, {}, 4); more(o, 2, (x, z) => put(o, 'cot', x, z, 2, 1)); wall(o, 'armsrack', 2); some(o, 'firepot', 1); heap(o, ['crate', 'barrel'], 3); },
      chantry: o => { mid(o, 'bellaltar', 2); P(o); some(o, 'mourner', 3, { rot: PI - .3 }); some(o, 'firepot', 2); },
      patterns: o => { more(o, 2, (x, z) => put(o, 'drawing', x, z, 2, 1)); some(o, 'patternbell', 4); wall(o, 'planks', 2); wall(o, 'bookshelf', 1, {}, 2); some(o, 'firepot', 1); },
      secret: o => { mid(o, 'bellaltar', 2); some(o, 'ingots', 2); }, vault: o => { wall(o, 'armsrack', 2); some(o, 'ingots', 3); heap(o, ['crate'], 4); some(o, 'firepot', 1); },
      end: o => { P(o); for (const x of [o.x, o.x + o.w - 1]) put(o, 'firepot', x, o.z + o.h - 1); wall(o, 'coalheap', 2); hooks(o, 2); some(o, 'mourner', 2, { rot: PI }); },
      // the hand-made encounters
      apprentice: o => { more(o, 1, (x, z) => put(o, 'drawing', x, z, 2, 1)); some(o, 'patternbell', 2); wall(o, 'cot', 2); some(o, 'firepot', 1); },
      choirloft: o => { more(o, 1, (x, z) => put(o, 'bellcradle', x, z, 2, 2)); some(o, 'firepot', 2); wall(o, 'cot', 2); hooks(o, 1); },
    },
  };
};

// ---- the last chamber -----------------------------------------------------------------------------------
const CX = 26, CZ = 21;
export const BELL_AT = { x: CX - 11.2, z: CZ - 11.2 };
Object.assign(DRESS, {
  /** Letters cut into the floor and filled with bronze that has never set. */
  ringfloor(A) {
    for (const [r, w] of [[4.1, .05], [4.6, .025], [8.6, .06], [9.3, .03], [12.4, .05]]) A(new THREE.RingGeometry(r - w, r + w, 110).rotateX(-PI / 2),
        mat(0, .034, 0), '#ff6a20', [0, .6, 1.5, 10]);
    const R = seeded(3, 7, 9);
    for (const [r, n, s] of [[8.95, 62, .3], [4.35, 34, .2]]) for (let i = 0; i < n; i++) {
      const a = i / n * 6.283, B = on(A, mat(Math.sin(a) * r, .034, Math.cos(a) * r, 0, a, 0, s, 1, s)), k = Math.floor(R(0, 5)),
          g = (x, z, w, d, t = 0) => B(box(), mat(x, 0, z, 0, t, 0, w, .012, d), '#ff6a20', [0, .6, 1.3, 10]);
      g(-.25, 0, .09, .8); if (k !== 1) g(.2, 0, .09, k === 3 ? .4 : .8); if (k % 2) g(0, -.35, .5, .09); if (k > 1) g(0, .05, .5, .08, k === 4 ? .7 : 0);
      if (k === 0) g(0, .35, .5, .09);
    }
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * 6.283; A(box(), mat(Math.sin(a) * 6.6, .03, Math.cos(a) * 6.6, 0, a, 0, .05, .012, 3.6), '#ff6a20', [0, .6, 1.2, 10]);
      A(new THREE.RingGeometry(.4, .47, 30).rotateX(-PI / 2), mat(Math.sin(a) * 10.8, .034, Math.cos(a) * 10.8), '#ff6a20', [0, .6, 1.4, 10]);
    }
  },
  rimstone(A, p) {
    const R = seeded(p.x * 3, p.z * 3, 261), k = R(); A(box(), mat(0, .14, 0, 0, 0, R(-.05, .05), 1.5, .28, .5), '#3a3539', SM);
    if (k > .3) A(box(), mat(R(-.1, .1), .42, 0, 0, R(-.06, .06), R(-.05, .05), R(.7, 1.3), .3, .42), '#443e43', SM);
    if (k > .75) A(box(), mat(0, .95, 0, R(-.05, .05), 0, 0, .4, .9, .36), '#3a3539', SM);
    for (let i = 0; i < 3; i++) A(rock(i), mat(R(-.7, .7), .08, R(-.5, -.2), i, i, 0, R(.08, .18)), '#2f2b2f', ST);
    if (k > .5 && k < .75) for (let i = 0; i < 4; i++) candle(A, R(-.4, .4), .57, R(-.1, .1), R(.05, .2), R() > .4);
  },
  /** The frame that the bell hangs in. No carpenter ever built one like it. */
  bellframe(A) {
    const c = '#2b2a30';
    for (const [x, z] of [[-8.6, 4.4], [4.4, -8.6]]) {
      stick(A, x, -16, z, x * .82, 13, z * .82, .55, c, IRN, 8); stick(A, x * 1.5, -16, z * 1.5 - 2, x * .84, 9, z * .84, .34, c, IRN, 7);
      for (let i = 0; i < 9; i++) {
        const t = i / 9; A(cyl(1, 1, 8), mat(x * (1 - t * .18), -13 + i * 3, z * (1 - t * .18), 0, 0, 0, .72, .28, .72), STEEL, IRN);
      }
    }
    A(box(), mat(-1.7, 12.6, -1.7, 0, PI / 4, 0, 19, 1.0, 1.2), c, IRN); A(box(), mat(-1.7, 10.9, -1.7, 0, PI / 4, 0, 16, .5, .8), c, IRN);
    for (let i = 0; i < 7; i++) { const t = (i - 3) * 2.2; A(box(), mat(-1.7 + t * .7071, 11.8, -1.7 - t * .7071, 0, PI / 4, 0, .3, 1.8, .5), STEEL, IRN); }
  },
  hangchain(A, p) { chain(A, 0, p.y0 ?? 7, p.y1 ?? 12, 0, .16); },
  /** A pour of bronze falling from somewhere far above into the light below. */
  farfall(A, p) { A(loft([[-15, .7, .4], [-8, .5, .3], [0, .42, .26], [10, .36, .22], [16, .4, .24]], 9), mat(), HOT, [0, .55, 1.9, 10]); lamp(p, 1, 1, 1, 30, 14, '#ff6a20', .2); },
  shattered(A, p) {
    const R = seeded(p.x * 3, p.z * 3, 263);
    for (let i = 0; i < 5; i++) A(rock(i), mat(R(-1.4, 1.4), (p.y || 0) + R(-.8, .8), R(-1.4, 1.4), i, i * 2, 0, R(.6, 1.7), R(.4, .9), R(.6, 1.6)),
        pick(R, ['#2a262a', '#342f33', '#1f1c20']), SM);
  },
});
/** Everything around the circle. The floor of it is the same as it always was, so a saved game loses nothing. */
export function dressBell(m) {
  const props = [{ k: 'ringfloor', x: CX, z: CZ, rot: 0 }, { k: 'bellframe', x: BELL_AT.x, z: BELL_AT.z, rot: 0, abyss: 1 }], R = seeded(4, 9, 1);
  for (let i = 0; i < 52; i++) {
    const a = i / 52 * 6.283, x = CX + Math.sin(a) * 13.05, z = CZ + Math.cos(a) * 13.05; if (Math.abs(x - CX) < 3 && z > CZ || R() < .14) continue;
    const back = x < CX - 2 && z < CZ + 9 || z < CZ - 2; if (!back && R() < .6) continue; props.push({ k: 'rimstone', x, z, rot: a + PI });
  }
  for (const [x, z, y] of [[-9, 8, -6], [-6, 22, -9], [4, 30, -7], [12, -7, -8], [30, -9, -10], [46, 4, -9], [-4, -2, -11], [44, 30, -8],
      [14, 38, -9]]) props.push({ k: 'shattered', x, z, y, rot: R(0, 6), abyss: 1 });
  for (const [x, z] of [[1.5, 26], [31, -4.5], [-6, 9]]) props.push({ k: 'farfall', x, z, rot: 0, abyss: 1 });
  for (const [dx, dz] of [[-2.2, 2.2], [2.2, -2.2], [0, 0]]) props.push({ k: 'hangchain', x: BELL_AT.x + dx, z: BELL_AT.z + dz, y0: 7.4, y1: 12, rot: 0, abyss: 1 });
  return { skip: new Set(), props, drips: [] };
}

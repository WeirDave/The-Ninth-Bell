// The Drowned Workings and the Deep Cut: timber, rails and machinery, and everything that has moved in since the miners left.
// It works the way crypt.js does: `dressMine` is scenery added to any finished cave, and `mine` furnishes new ones.
import * as THREE from 'three';
import { mat, box, sph, cyl, cone, torus, rock, loft } from './models.js';
import { DRESS, CRYPT, seeded, on, pick, skull, stick, candle, mound, ST, WD, IR, CL, BN, DK, GL, CLAY, DIRT, BONE, ROT, BOARD, RUST } from './crypt.js';
const PI = Math.PI, LOG = '#3b2b1c', PALE = '#56422b', ROCKY = ['#4a4744', '#565049', '#3f3d3d', '#5e564b'],
  HIDE = ['#5b4530', '#4c3a2a', '#6a5238', '#3e3226'], WET = [0, .16, 0, 0], SILK = '#8b8b86';
const lamp = (p, x, y, z, i = 9, r = 6, c = '#ffac5c', f = .4) => (p.em ||= []).push({ k: 'light', x, y, z, a: [c, i, r, f] });
const flame = (p, x, y, z, s) => (p.em ||= []).push({ k: 'flame', x, y, z, a: s }), smoke = (p, x, y, z) => (p.em ||= []).push({ k: 'smoke', x, y, z, a: 1 });
const memo = {}, geo = (k, f) => memo[k] ||= f();
/** A six-sided crystal with a pointed end, one unit high. */
const crystal = () => geo('crystal', () => loft([[0, .8, .8], [.2, 1, 1], [.72, .86, .86], [1, .02, .02]], 6));
const log = (A, x0, y0, z0, x1, y1, z1, r, c = LOG) => stick(A, x0, y0, z0, x1, y1, z1, r, c, WD, 7);
const boulder = (A, R, x, y, z, s, c = pick(R, ROCKY)) => A(rock(Math.floor(R(0, 5))), mat(x, y, z, R(0, 6), R(0, 6), 0, s * R(.9, 1.3), s * R(.7, 1), s * R(.9, 1.2)), c, ST);
/** A miner's lantern: a cage of iron with a flame in it. */
function lantern(A, p, x, y, z, i = 10, r = 6.5, lit = 1) {
  A(box(), mat(x, y - .02, z, 0, 0, 0, .15, .03, .15), RUST, IR); A(cone(6), mat(x, y + .28, z, 0, 0, 0, .1, .1, .1), RUST, IR);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) A(box(), mat(x + a * .058, y + .11, z + b * .058, 0, 0, 0, .014, .24, .014), RUST, IR);
  A(torus(.12), mat(x, y + .36, z, 0, 0, 0, .05), RUST, IR);
  if (lit) {
    A(cyl(1, 1, 7), mat(x, y + .1, z, 0, 0, 0, .042, .17, .042), '#ffbe6a', GL(3.4)); lamp(p, x, y + .1, z + .22, i, r, '#ffa04c', .25);
  } else A(cyl(1, 1, 7), mat(x, y + .1, z, 0, 0, 0, .042, .17, .042), '#1d1c1a', [0, .2, 0, 0]);
}
function pickaxe(A, m) { const B = on(A, m); B(cyl(1, 1, 6), mat(0, .45, 0, 0, 0, 0, .018, .9, .018), PALE, WD); B(torus(.13, 1.7), mat(0, .52, 0, 0, 0, .72, .37, .37, .3), '#5d5a57', IR); }
function shovel(A, m) {
  const B = on(A, m); B(cyl(1, 1, 6), mat(0, .6, 0, 0, 0, 0, .018, 1.0, .018), PALE, WD); B(box(), mat(0, .12, 0, 0, 0, 0, .2, .28, .02), '#4f4c49', IR);
  B(box(), mat(0, 1.1, 0, 0, 0, 0, .17, .035, .035), PALE, WD);
}
function web(B, R, s) {
  const n = 8, P = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + R(-.2, .2), q = s * R(.8, 1.1); P.push([Math.cos(a) * q, Math.sin(a) * q]);
    stick(B, 0, 0, 0, P[i][0], P[i][1], R(-.03, .05), .0045, SILK, CL, 3);
  }
  for (let k = 1; k < 6; k++) for (let i = 0; i < n; i++) {
    if (R() > .88) continue; const j = (i + 1) % n, q = k / 6 * R(.94, 1.04);
    stick(B, P[i][0] * q, P[i][1] * q, .01, P[j][0] * q, P[j][1] * q, .01, .0035, SILK, CL, 3);
  }
}

// ---- the walls. Each stands at the foot of a rock face that looks towards +z --------------------------
Object.assign(DRESS, {
  /** Timber holding back the rock. */
  shore(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 111), W = p.w, h = W / 2;
    for (let i = 0; i <= W; i++) log(A, -h + i, -.1, .14 + R(-.04, .04), -h + i + R(-.07, .07), 2.55, .04, R(.085, .115), pick(R, [LOG, ROT, PALE]));
    for (let i = 0; i < 8; i++) {
      if (R() < .17) continue; const broke = R() < .15;
      A(box(),
          mat(broke ? R(-.3, .3) : R(-.04, .04), .2 + i * .305, -.02, R(-.05, .05), 0, broke ? R(-.35, .35) : R(-.02, .02), broke ? W * .55 : W - .02, .26, .05),
          pick(R, [ROT, LOG, '#33261a']), WD);
    }
    log(A, -h - .1, 2.5, .1, h + .1, 2.5 + R(-.05, .05), .1, .12, PALE);
    for (const s of [-1, 1]) log(A, s * (h - .1), 1.95, .12, s * (h - .55), 2.44, .12, .06, LOG);
    for (let i = 0; i < 4; i++) boulder(A, R, R(-h, h), .05, R(.1, .4), R(.07, .16)); if (R() < .3) lantern(A, p, R(-h + .3, h - .3), 1.62, .3, 11, 7);
  },
  /** A seam of the strange ore that brought the founder here. */
  vein(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 113), W = p.w, a = R(-.5, .5), col = p.col || '#5f86b8';
    for (let i = 0; i < 9 * W; i++) {
      const t = R(-.5, .5) * W, y = 1.25 + t * a + R(-.28, .28), k = R();
      if (k < .4) A(crystal(), mat(t, y, -.12, R(.8, 2), R(-.6, .6), R(-.8, .8), R(.035, .07), R(.16, .4), R(.035, .07)), col,
          [.35, .2, p.glow ?? .75, 0]); else boulder(A, R, t, y, -.08, R(.07, .17), k < .7 ? '#6c5a3e' : '#3a3f4a');
    }
    for (let i = 0; i < 6; i++) boulder(A, R, R(-W / 2, W / 2), .06, R(0, .35), R(.06, .17));
    if (R() < .7) lamp(p, 0, 1.3, .5, 5, 4.5, p.lit || '#6fa8ff', .12);
  },
  /** A great shoulder of rock, so that the walls are not all of a piece. */
  buttress(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 115), c = pick(R, ROCKY);
    for (let i = 0; i < 5; i++) A(rock(i),
        mat(R(-.2, .2), .25 + i * .52, -.12 + R(-.06, .06) - i * .05, R(-.3, .3), R(0, 6), 0, .62 - i * .06, .5, .46 - i * .03), i % 2 ? c : pick(R, ROCKY),
        ST);
    for (let i = 0; i < 5; i++) boulder(A, R, R(-.55, .55), .06, R(.2, .55), R(.07, .2));
  },
  scree(A, p) { const R = seeded(p.x * 2, p.z * 2, 117); for (let i = 0; i < 11; i++) { const q = R(); boulder(A, R, R(-.55, .55), .02 + (1 - q) * .12, -.25 + q * .75, .3 - q * .2); } },
  /** The river, coming through the wall a little at a time. */
  trickle(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 119);
    for (let i = 0; i < 4; i++) {
      const x = R(-.32, .32); A(box(), mat(x, 1.3, -.02 + R(-.04, .05), -.04, 0, R(-.03, .03), R(.03, .13), 2.6, .02), '#1b2a2c', [0, .05, 0, 0]);
    }
    A(mound(1), mat(0, 0, .3, 0, R(0, 6), 0, .62, .012, .46), '#0c1516', [0, .05, 0, 0]);
    for (let i = 0; i < 6; i++) boulder(A, R, R(-.5, .5), .05, R(-.1, .5), R(.07, .2), '#2e3332');
    for (let i = 0; i < 7; i++) {
      const x = R(-.4, .4); A(cone(5), mat(x, .1, R(-.05, .25), R(-.5, .5), 0, R(-.6, .6), .02, .3, .02), '#26351f', [0, .5, 0, 0]);
    }
    p.drip = 1;
  },
  tools(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 121); pickaxe(A, mat(-.2, 0, .3, -.32, R(-.4, .4), R(-.12, .12), 1.15));
    if (R() > .3) shovel(A, mat(.18, 0, .32, -.28, R(-.3, .3), R(-.1, .1), 1.1)); if (R() > .5) pickaxe(A, mat(.42, .03, .5, -1.5, R(0, 6), 0));
    for (let i = 0; i < 4; i++) boulder(A, R, R(-.45, .45), .05, R(0, .5), R(.05, .13));
  },
  /** A lantern on a spike, still burning. Nobody seems to know who fills them. */
  spikelamp(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 123); log(A, -.32, -.1, .1, -.28, 2.2, .06, .085, LOG); stick(A, -.3, 1.95, .06, .02, 1.98, .42, .02, RUST, IR);
    for (let i = 0; i < 2; i++) A(torus(.25), mat(.01, 1.93 - i * .05, .4, 0, i * 1.57, 0, .028), RUST, IR); lantern(A, p, .01, 1.46, .4, 14, 8);
    for (let i = 0; i < 3; i++) boulder(A, R, R(-.5, .1), .05, R(0, .3), R(.08, .17));
  },
  webwall(A, p) { const R = seeded(p.x * 2, p.z * 2, 125); web(on(A, mat(0, 1.4, .1, -.16, R(-.4, .4), 0)), R, R(.75, 1.15)); web(on(A, mat(R(-.4, .4), .8, .22, -.5, R(-.4, .4), 0)), R, R(.4, .7)); },
  /** Marks cut into the rock by somebody who had been told to count something. */
  tally(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 127); A(rock(2), mat(0, 1.2, -.2, .2, .4, 0, .72, .9, .3), '#4b4745', ST);
    for (let l = 0; l < 6; l++) for (let g = 0; g < 4; g++) {
      const x = -.44 + g * .24, y = 1.72 - l * .17; if (R() < .12) continue;
      for (let i = 0; i < 4; i++) A(box(), mat(x + i * .034, y, .105, 0, 0, R(-.12, .12), .009, .11, .012), '#b9b0a0', DK);
      A(box(), mat(x + .05, y, .108, 0, 0, 1.15, .01, .16, .012), '#b9b0a0', DK);
    }
  },
  /** One of the miners. He dug here until he died, and it does not seem to have occurred to him to stop. */
  digger(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 129), c = pick(R, ['#3f3a32', '#4a3f31', '#35332f']), b = pick(R, BONE), f = R() > .5 ? 1 : -1, B = on(A, mat(0, 0, .42, 0, PI + f * .35, 0));
    for (const s of [-1, 1]) {
      stick(B, s * .1, .84, 0, s * .15, .44, s * .16 + .05, .055, c, CL); stick(B, s * .15, .44, s * .16 + .05, s * .16, .05, s * .2 - .04, .022, b);
      B(box(), mat(s * .16, .04, s * .2 + .03, 0, 0, 0, .09, .07, .24), '#1f1813', CL);
    }
    B(loft([[.78, .15, .11], [.95, .15, .1, 0, .03], [1.15, .17, .11, 0, .09], [1.33, .2, .12, 0, .13], [1.4, .08, .08, 0, .15]], 11), mat(), c, CL);
    skull(B, mat(0, 1.4, .19, .35, 0, R(-.2, .2), 1.05), b); B(sph(9, 5), mat(0, 1.53, .18, .3, 0, 0, .13, .07, .14), '#4b3a26', CL);
    B(cyl(1, 1, 6), mat(0, 1.59, .28, 0, 0, 0, .02, .07, .02), '#a89c78', CLAY);
    for (const s of [-1, 1]) {
      stick(B, s * .2, 1.31, .13, s * .21, 1.2, .42, .04, c, CL); stick(B, s * .21, 1.2, .42, s * .06, 1.36 + s * f * .1, .6, .016, b);
    }
    pickaxe(B, mat(0, 1.2, .56, .35, PI / 2, 0, 1.1)); for (let i = 0; i < 9; i++) boulder(A, R, R(-.6, .6), .05, R(0, .6), R(.06, .17));
  },
  crystals(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 131), c = p.col || '#7a5cc8';
    for (let i = 0; i < 9; i++) {
      const a = R(-1.2, 1.2), s = R(.4, 1);
      A(crystal(), mat(Math.sin(a) * .2 + R(-.15, .15), -.05, R(-.1, .15), .5 * Math.cos(a) * s, 0, -a * .75, .12 * s, 1.35 * s, .12 * s), c,
          [.1, .12, R(.5, 1.2), 0]);
    }
    for (let i = 0; i < 6; i++) boulder(A, R, R(-.5, .5), .06, R(0, .4), R(.08, .2)); lamp(p, 0, .8, .45, 8, 5.5, '#9a78ff', .1);
  },
  /** The rails that carried the ore out. `pts` are places on the line, in world coordinates. */
  rails(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 133), P = p.pts || [], y = (x, z) => p.fy(x, z) - p.fy(p.x, p.z) + .085;
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = -dz / l * .3, nz = dx / l * .3,
          a = Math.atan2(dx, dz), n = 2;
      if (p.gap?.has(i)) continue;
      for (let k = 0; k < n; k++) {
        if (R() < .1) continue; const t = (k + .5) / n, x = ax + dx * t, z = az + dz * t;
        A(box(), mat(x - p.x, y(x, z) - .03, z - p.z, R(-.03, .03), a + R(-.1, .1), R(-.03, .03), .92, .06, .13), pick(R, [PALE, LOG, '#4a3825']), WD);
      }
      for (const s of [-1, 1]) if (R() > .06) stick(A, ax + nx * s - p.x, y(ax, az) + .03, az + nz * s - p.z, bx + nx * s - p.x, y(bx, bz) + .03,
          bz + nz * s - p.z, .03, '#84705f', [.75, .42, 0, 0], 4);
    }
  },
  /** A full frame of timber across a gallery. */
  timberset(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 135), w = p.half || 1.35;
    for (const s of [-1, 1]) {
      log(A, s * w, -.15, 0, s * (w - .14), 2.5, 0, .13, pick(R, [LOG, PALE])); log(A, s * (w - .1), 1.85, 0, s * (w - .62), 2.46, 0, .065, LOG);
      A(box(), mat(s * w, .06, 0, 0, R(0, 1), 0, .4, .14, .4), pick(R, ROCKY), ST);
    }
    log(A, -w - .12, 2.55, 0, w + .12, 2.55 + R(-.07, .07), 0, .145, PALE);
    for (let i = 0; i < 5; i++) A(box(), mat(R(-w, w), 2.72, R(-.06, .06), 0, R(-.2, .2), R(-.05, .05), R(.5, 1.1), .05, .19), ROT, WD);
    if (p.lit) {
      const x = R(-.4, .4); for (let i = 0; i < 5; i++) A(torus(.25), mat(x, 2.38 - i * .055, 0, 0, i % 2 * 1.57, 0, .03), RUST, IR);
      lantern(A, p, x, 1.74, 0, 15, 8.5);
    }
  },
  puddle(A, p) { const R = seeded(p.x * 2, p.z * 2, 137); A(mound(Math.floor(R(0, 4))), mat(0, .06, 0, 0, R(0, 6), 0, R(.25, .6), .012, R(.2, .42)), '#2a221b', [0, .1, 0, 0]); },
  grit(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 139), k = R();
    if (k < .6) for (let i = 0; i < 7; i++) boulder(A, R, R(-.4, .4), .05, R(-.4, .4), R(.03, .13)); else if (k < .75) for (let i = 0; i < 4; i++) A(box(),
        mat(R(-.2, .2), .07 + i * .02, R(-.2, .2), 0, R(0, 6), 0, R(.4, .8), .035, .12), pick(R, [ROT, LOG]), WD); else if (k < .88) {
      const c = pick(R, BONE);
      for (let i = 0; i < 5; i++) {
        const a = R(0, 6.28), x = R(-.3, .3), z = R(-.3, .3); stick(A, x, .07, z, x + Math.cos(a) * .2, .07, z + Math.sin(a) * .2, .015, c);
      }
    } else {
      A(sph(8, 5), mat(0, .1, 0, 0, 0, R(-.5, .5), .13, .08, .14), '#4b3a26', CL);
      A(cyl(1, 1, 5), mat(.05, .13, .12, 1, 0, 0, .018, .08, .018), '#a89c78', CLAY);
    }
  },
});

// ---- what stands on the floor -------------------------------------------------------------------------
Object.assign(CRYPT, {
  orecart(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 141), tip = p.v % 4 === 0, B = on(A, tip ? mat(.1, .34, 0, 0, 0, 1.45) : mat(0, .06, 0));
    B(loft([[0, .3, .44], [.06, .32, .46], [.5, .42, .6]], 4).clone().rotateY(PI / 4), mat(0, .3, 0, 0, 0, 0, 1.28, 1, 1.28), '#4a4442', IR);
    B(box(), mat(0, .3, 0, 0, 0, 0, .52, .08, 1.0), ROT, WD);
    for (const s of [-1, 1]) for (const z of [-.3, .3]) {
      B(cyl(1, 1, 14), mat(s * .3, .15, z, 0, 0, PI / 2, .15, .05, .15), '#3a3634', IR); B(torus(.2), mat(s * .325, .15, z, 0, PI / 2, 0, .13), RUST, IR);
    }
    for (const z of [-.61, .61]) B(box(), mat(0, .8, z, 0, 0, 0, .95, .06, .06), RUST, IR);
    for (const s of [-1, 1]) B(box(), mat(s * .46, .8, 0, 0, 0, 0, .05, .06, 1.25), RUST, IR);
    for (let i = 0; i < (tip ? 8 : 17); i++) boulder(A, R, tip ? -.55 - R(0, .7) : R(-.3, .3), tip ? .08 : .84 + R(0, .1), R(-.45, .45), R(.08, .17),
        i % 4 === 0 ? '#5a7fa8' : pick(R, ROCKY));
    if (i4(p)) lantern(A, p, .3, tip ? .02 : .86, .5, 8, 5.5);
  },
  /** The pump that kept the river out. Its beam has rocked since before the abbey fell, and now it has stopped. */
  pump(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 143); A(box(), mat(0, .1, 0, 0, 0, 0, 2.8, .2, 1.7), pick(R, ROCKY), ST);
    for (const z of [-.42, .42]) {
      log(A, -.55, .1, z, 0, 2.3, z * .5, .11, PALE); log(A, .55, .1, z, 0, 2.3, z * .5, .11, PALE); log(A, -.34, .95, z * .8, .34, .95, z * .8, .07);
    }
    A(cyl(1, 1, 10), mat(0, 2.3, 0, PI / 2, 0, 0, .1, .8, .1), RUST, IR); const B = on(A, mat(0, 2.38, 0, 0, 0, -.2));
    B(box(), mat(0, 0, 0, 0, 0, 0, 3.0, .26, .22), LOG, WD); for (const x of [-1.3, -.6, .6, 1.3]) B(box(), mat(x, 0, 0, 0, 0, 0, .1, .3, .26), RUST, IR);
    A(cyl(1, 1, 8), mat(-1.32, 1.85, 0, 0, 0, 0, .03, 1.6, .03), '#5a544e', IR); A(cyl(1, 1.05, 14), mat(-1.32, .68, 0, 0, 0, 0, .3, 1.0, .3), '#4b4440', IR);
    for (const y of [.25, .7, 1.15]) A(torus(.12), mat(-1.32, y, 0, PI / 2, 0, 0, .31), RUST, IR);
    A(cyl(1, 1, 10), mat(-1.32, .45, .55, PI / 2, 0, 0, .11, .6, .11), RUST, IR); A(mound(2), mat(-1.32, .2, 1.0, 0, 0, 0, .5, .012, .3), '#0c1516', WET);
    for (let i = 0; i < 9; i++) A(torus(.28), mat(1.33, 1.95 - i * .1, 0, 0, i % 2 * 1.57, 0, .055), RUST, IR);
    A(box(), mat(1.33, .85, 0, 0, 0, 0, .5, .4, .5), '#3c3936', IR); lantern(A, p, .5, .22, .72, 13, 7.5);
  },
  /** The shaft, with its windlass. Something at the bottom of it still has hold of the rope. */
  hoist(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 145);
    for (let i = 0; i < 4; i++) { const B = on(A, mat(0, 0, 0, 0, i * PI / 2, 0)); B(box(), mat(0, .16, .92, 0, 0, 0, 2.05, .3, .22), i % 2 ? LOG : PALE, WD); }
    A(box(), mat(0, .1, 0, 0, 0, 0, 1.72, .06, 1.72), '#020303', DK); A(box(), mat(0, .135, -.72, 0, 0, 0, 1.7, .01, .3), '#0c0d0e', DK);
    for (const s of [-1, 1]) { for (const z of [-.75, .75]) log(A, s * .98, .1, z, s * .95, 2.75, z * .12, .09, PALE); }
    A(cyl(1, 1, 10), mat(0, 2.5, 0, 0, 0, PI / 2, .13, 2.1, .13), LOG, WD);
    for (let i = 0; i < 9; i++) A(torus(.2), mat(-.3 + i * .075, 2.5, 0, 0, PI / 2, 0, .15), '#75664a', CL);
    A(cyl(1, 1, 5), mat(.04, 1.3, .14, 0, 0, 0, .022, 2.4, .022), '#75664a', CL);
    for (const s of [0, 1, 2]) stick(A, 1.12, 2.5, 0, 1.12, 2.5 + Math.cos(s * 2.09) * .45, Math.sin(s * 2.09) * .45, .03, RUST, IR);
    const B = on(A, mat(.98, .02, 1.3)); B(loft([[0, .2, .2], [.42, .27, .27]], 11), mat(), ROT, WD);
    for (const y of [.08, .34]) B(torus(.06), mat(0, y, 0, PI / 2, 0, 0, .215 + y * .13), RUST, IR); lantern(A, p, -.98, .32, .85, 13, 7.5);
  },
  /** A bunk of rough planks, three beds high. */
  bunk(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 147); for (const x of [-.92, .92]) for (const z of [-.38, .38]) log(A, x, 0, z, x + R(-.02, .02), 1.95, z, .05);
    for (let j = 0; j < 3; j++) {
      const y = .26 + j * .62, fall = j === 2 && p.v % 3 === 0;
      A(box(), mat(0, fall ? y - .2 : y, 0, 0, 0, fall ? .24 : R(-.02, .02), 1.84, .06, .76), ROT, WD);
      if (R() > .25 && !fall) {
        A(sph(9, 5), mat(R(-.15, .15), y + .06, 0, 0, 0, 0, .75, .06, .32), pick(R, ['#443c2e', '#38352c', '#4d4332']), CL);
        A(sph(7, 5), mat(-.7, y + .1, 0, 0, 0, 0, .15, .06, .22), '#5a5140', CL);
      }
    }
    if (R() > .5) { A(box(), mat(.6, .1, .62, 0, .3, 0, .22, .16, .1), '#211913', CL); A(box(), mat(.32, .1, .66, 0, -.2, 0, .22, .16, .1), '#211913', CL); }
  },
  toolbench(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 149); for (const s of [-1, 1]) for (const z of [-.28, .28]) log(A, s * .82, 0, z, s * .8, .8, z, .055);
    A(box(), mat(0, .84, 0, 0, 0, 0, 1.9, .08, .8), BOARD, WD); pickaxe(A, mat(-.6, .91, .1, -1.56, .4, 0, .8));
    A(box(), mat(.1, .96, -.1, 0, .3, 0, .2, .16, .12), '#55524e', IR); A(cyl(1, 1, 6), mat(.1, 1.08, .1, 1.3, .3, 0, .016, .4, .016), PALE, WD);
    for (let i = 0; i < 5; i++) boulder(A, R, R(.3, .8), .93, R(-.25, .25), R(.04, .09), i % 2 ? '#5a7fa8' : '#6c5a3e');
    A(box(), mat(-.1, .885, .2, 0, -.2, 0, .5, .008, .32), '#a3967a', CL); lantern(A, p, .72, .9, -.22, 11, 6.5);
  },
  /** Ore that was dug, broken, washed, and then left. */
  orepile(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 151); A(mound(2), mat(0, 0, 0, 0, R(0, 6), 0, .85, .42, .7), '#3a3633', DIRT);
    for (let i = 0; i < 38; i++) {
      const a = R(0, 6.28), q = Math.sqrt(R());
      boulder(A, R, Math.cos(a) * q * .9, .44 * (1 - q * q) + .05, Math.sin(a) * q * .72, R(.07, .17), i % 6 === 0 ? '#5a7fa8' : i % 5 === 0 ? '#7a6038'
          : pick(R, ROCKY));
    }
    if (R() > .4) shovel(A, mat(.2, .3, .1, -.3, 1, .25));
  },
  sluice(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 153); for (const x of [-1.2, 0, 1.2]) for (const z of [-.25, .25]) log(A, x, 0, z, x, .62 - x * .12, z, .045);
    const B = on(A, mat(0, .66, 0, 0, 0, -.12)); B(box(), mat(0, 0, 0, 0, 0, 0, 2.8, .05, .56), LOG, WD);
    for (const z of [-.28, .28]) B(box(), mat(0, .1, z, 0, 0, 0, 2.8, .22, .05), PALE, WD); B(box(), mat(0, .08, 0, 0, 0, 0, 2.76, .01, .5), '#13201f', WET);
    for (let i = 0; i < 6; i++) B(box(), mat(-1.2 + i * .45, .07, 0, 0, 0, 0, .04, .07, .5), ROT, WD);
    A(mound(1), mat(1.55, 0, 0, 0, 0, 0, .42, .02, .4), '#0c1516', WET);
    for (let i = 0; i < 7; i++) boulder(A, R, 1.3 + R(-.2, .3), .06, R(-.3, .3), R(.05, .12), i % 3 ? pick(R, ROCKY) : '#5a7fa8');
  },
  timberpile(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 155);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) log(A, -.92 + R(-.06, .06), .12 + r * .2, -.33 + i * .22 + r * .11, .92 + R(-.06, .06),
        .12 + r * .2, -.33 + i * .22 + r * .11, .11, pick(R, [LOG, PALE, ROT]));
    for (const x of [-.6, .6]) A(torus(.03), mat(x, .3, 0, 0, PI / 2, 0, .42, .3, .42), '#75664a', CL);
  },
  /** A place in the rock where the miners used to stop and ask for something. */
  minershrine(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 157); for (let i = 0; i < 9; i++) boulder(A, R, R(-.75, .75), .15, R(-.35, .3), R(.2, .33));
    A(box(), mat(0, .52, 0, 0, 0, 0, 1.3, .1, .6), PALE, WD); for (const s of [-1, 1]) A(box(), mat(s * .32, .95, -.18, 0, 0, 0, .05, .8, .3), LOG, WD);
    for (const s of [-1, 1]) A(box(), mat(s * .2, 1.42, -.16, 0, 0, s * -.7, .56, .05, .42), ROT, WD);
    A(box(), mat(0, .95, -.32, 0, 0, 0, .62, .8, .04), ROT, WD);
    A(loft([[.57, .12, .1], [.8, .09, .08], [1.02, .11, .07], [1.08, .04, .04]], 9), mat(0, 0, -.12), '#8a8172', ST);
    A(sph(8, 6), mat(0, 1.14, -.11, .2, 0, 0, .06, .07, .065), '#8a8172', ST);
    for (let i = 0; i < 9; i++) candle(A, R(-.55, .55), .57, R(.05, .24), R(.04, .2), R() > .25);
    for (let i = 0; i < 3; i++) A(sph(9, 5), mat(-.7 + i * .7, .08, .62 + R(-.06, .06), 0, R(0, 6), .2, .14, .08, .15), '#4b3a26', CL);
    lamp(p, 0, 1.0, .4, 13, 7);
  },
  cavecollapse(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 159); A(mound(3), mat(-.5, 0, -.5, 0, .4, 0, 1.3, 1.5, 1.25), '#322d29', DIRT);
    for (let i = 0; i < 46; i++) {
      const x = R(-1.45, 1.45), z = R(-1.45, 1.45), d = Math.max(0, 1 - Math.hypot(x + .7, z + .7) / 2.2);
      boulder(A, R, x, d * 1.45 + .1, z, R(.12, .36) * (.6 + d));
    }
    for (let i = 0; i < 4; i++) log(A, R(-1.3, .4), R(.2, .8), R(-1, .2), R(-.6, 1.4), R(.2, 1.7), R(-.2, 1.3), .1, pick(R, [LOG, PALE]));
    stick(A, .82, .1, .95, 1.02, .55, .82, .03, BONE[1]);
    for (let i = 0; i < 4; i++) stick(A, 1.02, .55, .82, 1.03 + i * .03, .68, .78 + i * .035, .008, BONE[1]);
  },
  // ---- the gnolls ----
  campfire(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 161);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; boulder(A, R, Math.sin(a) * .62, .08, Math.cos(a) * .62, .15); }
    A(sph(9, 4), mat(0, .03, 0, 0, 0, 0, .55, .06, .55), '#120e0b', DIRT);
    for (let i = 0; i < 5; i++) { const a = i * 1.257; log(A, Math.sin(a) * .42, .08, Math.cos(a) * .42, 0, .3, 0, .05, '#1d1511'); }
    for (let i = 0; i < 9; i++) A(rock(i % 5), mat(Math.sin(i * 2.4) * .26, .09, Math.cos(i * 2.4) * .26, i, i, 0, .08), i % 2 ? '#ff6a22' : '#2a1410',
        GL(i % 2 ? 1.8 : .2));
    for (const s of [-1, 1]) { log(A, s * .82, 0, -.12, s * .78, 1.05, .04, .035); log(A, s * .82, 0, .14, s * .78, 1.05, -.02, .035); }
    log(A, -.95, 1.0, 0, .95, 1.0, 0, .03, PALE);
    A(loft([[-.42, .05, .05], [-.25, .15, .13], [.1, .17, .15], [.32, .11, .1], [.45, .04, .04]], 9), mat(0, .98, 0, 0, 0, PI / 2), '#5a2c1a', [0, .5, 0, 4]);
    for (const s of [-1, 1]) stick(A, s * .22, .95, 0, s * .3, .68, .08, .03, '#4a2416', CL); lamp(p, 0, .75, .25, 24, 10, '#ff8a3a', .9);
    flame(p, 0, .22, 0, 2.0); smoke(p, 0, 1.4, 0);
  },
  hidetent(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 163), n = 7, H = 1.9, P = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283 + .45, x = Math.sin(a) * .98, z = Math.cos(a) * .98; P.push([x, z]); log(A, x, 0, z, -x * .16, H + .3, -z * .16, .035, PALE);
    }
    for (let i = 0; i < n; i++) {
      if (i === 6) continue; const [ax, az] = P[i], [bx, bz] = P[(i + 1) % n], g = new THREE.BufferGeometry(), r = 4, v = [], x = [];
      for (let j = 0; j <= r; j++) for (let k = 0; k <= 2; k++) {
        const t = j / r, s = 1 - t * .97, sag = Math.sin(k / 2 * PI) * .07 * s, X = (ax + (bx - ax) * k / 2) * s, Z = (az + (bz - az) * k / 2) * s,
            l = Math.hypot(X, Z) || 1;
        v.push(X - X / l * sag, t * H + .02, Z - Z / l * sag);
      }
      for (let j = 0; j < r; j++) for (let k = 0; k < 2; k++) {
        const a = j * 3 + k; x.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a, a + 3, a + 1, a + 1, a + 3, a + 4);
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); g.setIndex(x); g.computeVertexNormals();
      A(g, mat(), HIDE[(i + p.v) % 4], CL);
    }
    A(sph(9, 4), mat(0, .04, .1, 0, 0, 0, .7, .06, .6), '#3a2c1e', CL); skull(A, mat(0, 1.25, .62, -.2, .1, 0, 1.4), BONE[1]);
  },
  /** Set up wherever the pack has decided that it lives. */
  totem(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 165); log(A, 0, -.1, 0, .05, 2.5, 0, .075, PALE);
    for (let i = 0; i < 4; i++) {
      skull(A, mat(.03 * i, .85 + i * .33, .07, .1, R(-.3, .3), R(-.2, .2), 1.35), pick(R, BONE));
      if (i % 2) for (const s of [-1, 1]) stick(A, 0, 1.0 + i * .33, 0, s * .4, 1.12 + i * .33, .05, .02, BONE[0]);
    }
    const S = on(A, mat(.05, 2.45, .05)); S(loft([[0, .1, .12], [.12, .13, .16], [.24, .08, .12]], 9), mat(), BONE[2], BN);
    S(loft([[0, .075, .07], [.3, .045, .04]], 8), mat(0, .06, .08, 1.45, 0, 0), BONE[2], BN);
    for (const s of [-1, 1]) { stick(S, s * .1, .18, 0, s * .34, .3, 0, .03, BONE[0]); stick(S, s * .34, .3, 0, s * .4, .56, .05, .018, BONE[0]); }
    for (let i = 0; i < 5; i++) {
      const x = -.28 + i * .14; stick(A, x, 1.95, .04, x + R(-.04, .04), 1.95 - R(.25, .5), .1, .02, pick(R, ['#6a1d14', '#3c2c1c', '#7a5a2a']), CL);
    }
    stick(A, -.38, 1.95, .04, .42, 1.98, .04, .028, PALE, WD); for (let i = 0; i < 5; i++) boulder(A, R, R(-.3, .3), .06, R(-.3, .3), R(.1, .2));
  },
  bonecage(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 167);
    for (const y of [.06, 1.5]) for (const [a, b, c, d] of [[-.42, -.42, .42, -.42], [.42, -.42, .42, .42], [.42, .42, -.42, .42],
        [-.42, .42, -.42, -.42]]) log(A, a, y, b, c, y, d, .04);
    for (let i = 0; i < 5; i++) for (const [x, z] of [[-.42 + i * .21, -.42], [-.42 + i * .21, .42], [-.42, -.42 + i * .21],
        [.42, -.42 + i * .21]]) stick(A, x, .05, z, x, 1.5, z, .022, PALE, WD);
    const c = pick(R, BONE); skull(A, mat(.12, .5, -.15, .5, .5, .3, 1.05), c); stick(A, .05, .08, -.1, .1, .52, -.14, .025, c);
    for (let i = 0; i < 4; i++) A(torus(.1, 5), mat(.07, .22 + i * .07, -.11, PI / 2, 0, 2, .11, .09, .1), c, BN);
    for (const s of [-1, 1]) { stick(A, s * .1, .08, -.05, s * .16, .34, .15, .02, c); stick(A, s * .16, .34, .15, s * .12, .05, .28, .018, c); }
  },
  furthrone(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 169); for (let i = 0; i < 9; i++) boulder(A, R, R(-.8, .8), .16, R(-.35, .3), R(.24, .4));
    A(sph(11, 6), mat(0, .5, .02, 0, 0, 0, .72, .16, .5), HIDE[2], CL); A(sph(11, 6), mat(0, 1.0, -.34, -.2, 0, 0, .66, .62, .16), HIDE[1], CL);
    for (const s of [-1, 1]) {
      log(A, s * .62, .1, -.36, s * .82, 1.9, -.5, .06, PALE); skull(A, mat(s * .82, 1.86, -.48, 0, s * -.2, 0, 1.5), BONE[2]);
      for (let i = 0; i < 4; i++) stick(A, s * (.66 + i * .04), .7 + i * .3, -.4, s * (1.0 + i * .02), .95 + i * .3, -.32, .025, BONE[i % 3]);
    }
    for (let i = 0; i < 8; i++) A(cone(5), mat(R(-.6, .6), .62, .35, 1.9, 0, R(-.6, .6), .035, .22, .035), HIDE[i % 4], CL);
    lamp(p, 0, 1.2, .6, 5, 5, '#ff9a50', .4);
  },
  midden(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 171); A(mound(1), mat(0, 0, 0, 0, 0, 0, .5, .2, .45), '#2c241c', DIRT);
    for (let i = 0; i < 26; i++) {
      const a = R(0, 6.28), q = R(0, .5), b = R(0, 6.28), L = R(.1, .28), y = .2 * (1 - q * q * 3) + .04;
      stick(A, Math.cos(a) * q, y, Math.sin(a) * q, Math.cos(a) * q + Math.cos(b) * L, y + R(0, .08), Math.sin(a) * q + Math.sin(b) * L, R(.014, .026),
          pick(R, BONE));
    }
    for (let i = 0; i < 3; i++) skull(A, mat(R(-.3, .3), .14, R(-.3, .3), R(-.4, .4), R(0, 6), R(-.5, .5), 1.15), pick(R, BONE));
  },
  // ---- the spiders ----
  /** Somebody, wound up for later. */
  cocoon(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 173), T = on(A, mat(0, 0, 0, R(-.12, .12), R(0, 6), R(-.12, .12)));
    T(loft([[0, .1, .1], [.2, .2, .18], [.7, .25, .21], [1.15, .29, .2], [1.35, .15, .14], [1.55, .13, .14], [1.68, .04, .04]], 11), mat(), '#8c887b', CL);
    for (let i = 0; i < 15; i++) T(torus(.045),
        mat(0, .15 + i * .1, 0, PI / 2 + R(-.4, .4), R(-.4, .4), 0, .24 - Math.abs(i - 8) * .011, .21 - Math.abs(i - 8) * .01, .26), SILK, CL);
    if (R() > .45) { skull(T, mat(0, 1.4, .06, .15, 0, .1, 1.0), BONE[1]); stick(T, .22, 1.0, .1, .34, .8, .28, .018, BONE[1]); }
    for (let i = 0; i < 7; i++) { const a = R(0, 6.28); stick(A, 0, R(.6, 1.5), 0, Math.cos(a) * .75, 0, Math.sin(a) * .75, .006, SILK, CL, 3); }
  },
  eggs(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 175);
    for (let i = 0; i < 13; i++) {
      const a = R(0, 6.28), q = Math.sqrt(R()) * .42, s = R(.09, .17);
      A(sph(9, 7), mat(Math.cos(a) * q, s * .8 + (q < .2 ? .14 : 0), Math.sin(a) * q, 0, 0, 0, s, s * 1.2, s), '#8f8768', [0, .28, .06, 0]);
    }
    web(on(A, mat(0, .05, 0, -PI / 2, 0, 0)), R, .7); lamp(p, 0, .7, 0, 1.6, 3, '#d8d090', .15);
  },
  floorweb(A, p) { const R = seeded(p.x * 2, p.z * 2, 177); web(on(A, mat(0, .1, 0, -PI / 2, 0, 0)), R, R(.7, 1.2)); },
  // ---- the Deep Cut ----
  geode(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 179), c = p.v % 3 ? '#7a5cc8' : '#4f7fd0';
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; boulder(A, R, Math.sin(a) * .6, .12, Math.cos(a) * .55, .26); }
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4, q = Math.sqrt(i / 17), s = 1.15 - q * .6;
      A(crystal(), mat(Math.sin(a) * q * .5, 0, Math.cos(a) * q * .5, Math.cos(a) * q * .75, 0, -Math.sin(a) * q * .75, .13 * s, R(1.1, 1.7) * s, .13 * s),
          i % 4 ? c : '#c4b4ff', [.1, .1, R(.6, 1.5), 0]);
    }
    lamp(p, 0, 1.1, .3, 14, 8, p.v % 3 ? '#a080ff' : '#78a8ff', .1);
  },
  /** Whatever this was, there was a great deal of it. */
  carcass(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 181), c = pick(R, BONE);
    for (let i = 0; i < 11; i++) A(sph(7, 5), mat(-1.15 + i * .23, .3 + Math.sin(i / 10 * PI) * .42, 0, 0, 0, 0, .09, .11, .1), c, BN);
    for (let i = 0; i < 7; i++) {
      const x = -.7 + i * .23, y = .42 + Math.sin((i + 2) / 10 * PI) * .36, k = 1 - Math.abs(i - 3) * .1;
      for (const s of [-1, 1]) {
        let X = x, Y = y, Z = 0;
        for (let j = 1; j < 5; j++) {
          const t = j / 4, nX = x + t * .1, nY = y * (1 - t * t) + .05, nZ = s * Math.sin(t * 2.2) * .68 * k;
          if (R() > .05) stick(A, X, Y, Z, nX, nY, nZ, .034 - j * .004, c); X = nX; Y = nY; Z = nZ;
        }
      }
    }
    const H = on(A, mat(1.35, .14, .1, 0, 1.3, .2));
    H(loft([[-.2, .1, .1], [0, .2, .19], [.25, .16, .12], [.5, .09, .07]], 9), mat(0, .1, 0, PI / 2, 0, 0), c, BN);
    for (const s of [-1, 1]) { H(sph(6, 4), mat(s * .11, .17, .14, 0, 0, 0, .05), '#0a0806', DK); stick(H, s * .14, .2, -.1, s * .42, .42, -.2, .04, BONE[0]); }
    A(sph(10, 4), mat(0, .03, 0, 0, 0, 0, 1.0, .03, .6), '#2a100b', [0, .35, 0, 0]);
    for (let i = 0; i < 7; i++) stick(A, R(-1, 1), .05, R(-.8, .8), R(-1, 1), .06, R(-.8, .8), .02, pick(R, BONE));
  },
  /** The things he keeps, hung up out of the wet. */
  gibbet(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 183); log(A, 0, -.1, 0, .06, 2.7, 0, .1, PALE); log(A, -.1, 2.6, 0, .95, 2.68, 0, .075);
    log(A, .05, 2.05, 0, .55, 2.6, 0, .05); for (let i = 0; i < 5; i++) A(torus(.25), mat(.8, 2.52 - i * .06, 0, 0, i % 2 * 1.57, 0, .034), RUST, IR);
    const T = on(A, mat(.8, 2.18, 0, PI, R(0, 6), 0)); const c = pick(R, BONE);
    T(loft([[.2, .12, .09], [.5, .17, .11], [.8, .2, .12], [.92, .08, .07]], 9), mat(), '#3c3027', CL);
    for (const s of [-1, 1]) {
      stick(T, s * .05, 0, 0, s * .09, .25, 0, .05, '#2f261f', CL); stick(T, s * .19, .8, 0, s * .26, 1.3, .06, .03, '#3c3027', CL);
      stick(T, s * .26, 1.3, .06, s * .24, 1.5, .1, .014, c);
    }
    skull(T, mat(0, .92, .02, -.3, 0, 0, 1.05), c); A(sph(8, 4), mat(.8, .03, 0, 0, 0, 0, .3, .02, .26), '#2a100b', [0, .3, 0, 0]);
  },
  minersrow(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 185);
    for (let i = 0; i < 3; i++) {
      const x = -.62 + i * .62; A(box(), mat(x, .13, 0, 0, R(-.04, .04), 0, .46, .22, 1.5), pick(R, ROCKY), ST);
      A(sph(9, 5), mat(x, .29, -.55, 0, 0, 0, .14, .08, .15), '#4b3a26', CL); pickaxe(A, mat(x + .1, .3, .5, -1.56, R(-.2, .2), 0, .9));
    }
  },
});
const i4 = p => p.v % 5 === 2;

// ---- where everything goes -----------------------------------------------------------------------------
const Z = {
  mine: [['shore', 2, 5], ['none', 1, 4], ['buttress', 1, 2.6], ['scree', 1, 2], ['trickle', 1, 1.6], ['tools', 1, .6], ['vein', 2, 1], ['spikelamp', 1, .75]],
  nest: [['webwall', 1, 6], ['scree', 1, 2], ['buttress', 1, 2]],
  camp: [['none', 1, 2], ['buttress', 1, 3], ['shore', 2, 2], ['scree', 1, 2]],
  deep: [['none', 1, 4], ['buttress', 1, 4], ['scree', 1, 2.6], ['digger', 1, 1.1], ['tally', 1, .9], ['crystals', 1, 1.5],
      ['vein', 2, 1.5, { col: '#8a6ae0', lit: '#a080ff', glow: 1 }], ['shore', 2, .8], ['spikelamp', 1, .3]],
  lair: [['none', 1, 2], ['buttress', 1, 4], ['crystals', 1, 1.6], ['scree', 1, 2]],
};
/** Evens out a gallery that was dug one square at a time into a line that a cart could follow. */
const smoothed = P => {
  let L = P.map(([x, z]) => [x + .5, z + .5]);
  for (let k = 0; k < 7; k++) L = L.map((q, i) => i && i < L.length - 1
      ? [(L[i - 1][0] + q[0] * 2 + L[i + 1][0]) / 4, (L[i - 1][1] + q[1] * 2 + L[i + 1][1]) / 4] : q);
  return L.filter((q, i) => i % 2 === 0 || i === L.length - 1);
};
export const lines = m => (m.paths || []).map(smoothed);
export function dressMine(m, deep) {
  const props = [], drips = [], shut = new Set(), solid = (x, z) => m.g(x, z) === 0, walk = (x, z) => m.g(x, z) === 1 || m.g(x, z) === 2,
    room = (x, z) => m.rooms.find(o => Math.hypot(x + .5 - o.cx, z + .5 - o.cz) < o.rad + 1);
  for (const p of m.props) if (p.k !== 'support') for (const [x, z] of p.cells || [[Math.floor(p.x), Math.floor(p.z)]]) {
    shut.add(x + ',' + z); if (p.k === 'stairsUp') for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) shut.add((x + a) + ',' + (z + b));
  }
  for (const n of m.npcs || []) shut.add(Math.floor(n.x) + ',' + Math.floor(n.z)); const busy = (x, z) => shut.has(Math.floor(x) + ',' + Math.floor(z));
  // The line, broken wherever something has since been put down on it, and in the Deep Cut only here and there.
  lines(m).forEach((L, k) => {
    if (deep && k % 3) return; const n = 7;
    for (let i = 0; i < L.length - 1; i += n) {
      const pts = L.slice(i, i + n + 1); if (pts.length < 2) continue; const gap = new Set();
      pts.forEach(([x, z], j) => {
        if (busy(x, z) || !walk(Math.floor(x), Math.floor(z)) || deep && seeded(x * 2 | 0, z * 2 | 0, 8)() < .25) { gap.add(j); gap.add(j - 1); }
      });
      props.push({ k: 'rails', x: pts[0][0], z: pts[0][1], rot: 0, pts, gap });
    }
  });
  lines(m).forEach((L, k) => {
    for (let i = 4; i < L.length - 3; i += 6) {
      const [x, z] = L[i], [ax, az] = L[i - 1], [bx, bz] = L[i + 1], a = Math.atan2(bx - ax, bz - az), nx = Math.cos(a), nz = -Math.sin(a); let w = 0;
      for (let q = .8; q < 2.6 && !w; q += .1) if (solid(Math.floor(x + nx * q), Math.floor(z + nz * q))
          && solid(Math.floor(x - nx * q), Math.floor(z - nz * q))) w = q;
      if (w && !busy(x, z) && !(deep && (i / 6 + k) % 2 > .9)) props.push({
        k: 'timberset', x, z, rot: a, half: Math.max(1.05, w - .12), lit: seeded(x * 3 | 0, z * 3 | 0, 4)() < (deep ? .3 : .6)
      });
    }
  });
  for (const [dx, dz] of [[0, 1], [1, 0]]) for (let a = 1; a < (dz ? m.h : m.w) - 1; a++) {
    let run = [];
    const flush = () => {
      let i = 0;
      if (run.length) {
        const [x0, z0] = run[0], R = seeded(x0, z0, dx + 5);
        while (i < run.length) {
          const o = room(run[i][0] + dx, run[i][1] + dz), z = Z[o?.use] ? o.use : deep ? 'deep' : 'mine', L = Z[z].filter(q => q[1] <= run.length - i);
          let t = R(0, L.reduce((s, q) => s + q[2], 0)), q = L[0]; for (const e of L) { t -= e[2]; if (t <= 0) { q = e; break; } }
          if (q[0] !== 'none') {
            const [x, zz] = run[i];
            props.push({ k: q[0], w: q[1], x: dz ? x + q[1] / 2 : x + .92, z: dz ? zz + .92 : zz + q[1] / 2, rot: dz ? 0 : PI / 2, ...q[3] });
          }
          i += q[1];
        }
      }
      run = [];
    };
      for (let b = 1; b < (dz ? m.w : m.h) - 1; b++) {
        const x = dz ? b : a, z = dz ? a : b;
        if (solid(x, z) && walk(x + dx, z + dz) && solid(x - dx, z - dz) && !shut.has((x + dx) + ',' + (z + dz))) run.push([x, z]); else flush();
      }
      flush();
    }
  for (let z = 2; z < m.h - 2; z++) for (let x = 2; x < m.w - 2; x++) {
    if (!walk(x, z)) continue; const R = seeded(x, z, 171), dry = m.g(x, z) === 1, edge = solid(x, z - 1) || solid(x - 1, z);
    if (R() < (dry ? deep ? .006 : .03 : .06)) drips.push({ x: x + .5, z: z + .5, t: R(0, 3) }); if (!dry || busy(x, z)) continue; const k = R();
    if (k < (edge ? .16 : .035)) props.push({
      k: 'grit', x: x + R(.3, .7), z: z + R(.3, .7), rot: R(0, 6.28)
    }); else if (!deep && k > .978) props.push({ k: 'puddle', x: x + .5, z: z + .5, rot: 0 });
  }
  return { skip: new Set(), props, drips };
}

/** Furnishes a new cave. Given the placing tools of `furnish`; a chamber here is round, so its walls have to be looked for. */
export const mine = deep => ({ r, m, put, heap, some, more, centre }) => {
  const flat = { block: false },
    faces = (o, w) => {
      const S = [];
      for (let z = o.z; z < o.z + o.h; z++) for (let x = o.x; x < o.x + o.w; x++) {
        let n = 1, q = 1; for (let k = 0; k < w; k++) { n &= m.walk(x + k, z) && m.g(x + k, z - 1) === 0; q &= m.walk(x, z + k) && m.g(x - 1, z + k) === 0; }
        if (n) S.push([x, z, 0]); if (q) S.push([x, z, 1]);
      }
      return r.shuffle(S);
    };
  const against = (o, k, w = 1, n = 1, e = {}) => {
    let c = 0;
    for (const [x, z, west] of faces(o, w)) { if (c >= n) break; if (put(o, k, x, z, west ? 1 : w, west ? w : 1, { rot: west ? PI / 2 : 0, ...e })) c++; }
    return c;
  };
  const stand = (o, k, w, d, e) => centre(o, k, w, d, e), litter = (o, n) => some(o, 'midden', n, flat);
  const USE = {
    start: o => { against(o, 'timberpile', 2); against(o, 'toolbench', 2); heap(o, ['barrel', 'crate'], 3); some(o, 'orecart', 1); },
    pumphouse: o => { stand(o, 'pump', 3, 2); against(o, 'toolbench', 2); against(o, 'timberpile', 2); heap(o, ['barrel'], 3); some(o, 'orecart', 1); },
    shaft: o => { stand(o, 'hoist', 2, 2); more(o, 2, (x, z) => put(o, 'orepile', x, z, 2, 2)); some(o, 'orecart', 2); against(o, 'timberpile', 2); heap(o, ['crate'], 3); },
    bunks: o => { against(o, 'bunk', 2, 4); stand(o, 'campfire', 2, 2); against(o, 'minershrine', 2); heap(o, ['barrel', 'crate'], 4); },
    washing: o => {
      more(o, 1, (x, z) => put(o, 'sluice', x, z, 3, 1)); more(o, 1, (x, z) => put(o, 'sluice', x, z, 3, 1));
      more(o, 2, (x, z) => put(o, 'orepile', x, z, 2, 2)); some(o, 'bucket', 2); some(o, 'orecart', 1);
    },
    nest: o => { some(o, 'cocoon', 5); some(o, 'eggs', 4); more(o, 5, (x, z) => put(o, 'floorweb', x, z, 1, 1, flat)); litter(o, 2); },
    camp: o => {
      stand(o, 'campfire', 2, 2); more(o, 2, (x, z) => put(o, 'hidetent', x, z, 2, 2, { rot: r.f(-.3, 1.2) })); some(o, 'totem', 1); some(o, 'bonecage', 1);
      litter(o, 2); heap(o, ['barrel', 'crate'], 3);
    },
    ore: o => {
      some(o, 'cocoon', 3); some(o, 'eggs', 2); more(o, 3, (x, z) => put(o, 'floorweb', x, z, 1, 1, flat)); against(o, 'timberpile', 2); some(o, 'orecart', 1);
      some(o, deep ? 'geode' : 'orepile', 1);
    },
    works: o => {
      more(o, 1, (x, z) => put(o, 'cavecollapse', x, z, 3, 3)); some(o, 'geode', 2); some(o, 'orecart', 2); against(o, 'toolbench', 2);
      more(o, 1, (x, z) => put(o, 'orepile', x, z, 2, 2));
    },
    crystalhall: o => { some(o, 'geode', 6); litter(o, 1); some(o, 'orecart', 1); },
    graves: o => { more(o, 3, (x, z) => put(o, 'minersrow', x, z, 2, 2)); against(o, 'minershrine', 2); some(o, 'geode', 1); },
    larder: o => { some(o, 'gibbet', 3); more(o, 1, (x, z) => put(o, 'carcass', x, z, 3, 2)); litter(o, 3); some(o, 'bonecage', 1); some(o, 'geode', 1); },
    end: o => {
      if (deep) { more(o, 2, (x, z) => put(o, 'carcass', x, z, 3, 2)); some(o, 'gibbet', 3); some(o, 'geode', 3); litter(o, 5); some(o, 'bonecage', 1); } else {
        against(o, 'furthrone', 2); more(o, 1, (x, z) => put(o, 'campfire', x, z, 2, 2)); more(o, 1, (x, z) => put(o, 'hidetent', x, z, 2, 2, { rot: .6 }));
        some(o, 'totem', 3); some(o, 'bonecage', 2); litter(o, 3);
      }
    },
    // the hand-made encounters
    paybook: o => { against(o, 'timberpile', 2); heap(o, ['barrel', 'crate'], 3); against(o, 'toolbench', 2); some(o, 'orecart', 1); },
    parley: o => { stand(o, 'campfire', 2, 2); more(o, 1, (x, z) => put(o, 'hidetent', x, z, 2, 2, { rot: .7 })); some(o, 'totem', 2); some(o, 'bonecage', 1); litter(o, 2); },
    glass: o => { against(o, 'toolbench', 2); more(o, 1, (x, z) => put(o, 'orepile', x, z, 2, 2)); some(o, 'orecart', 1); some(o, 'geode', 4); },
    hermit: o => { against(o, 'bunk', 2); against(o, 'minershrine', 2); heap(o, ['barrel'], 2); some(o, 'geode', 1); },
  };
  return {
    USE, first: deep ? r.shuffle(['crystalhall', 'larder', 'works', 'graves']) : ['pumphouse', 'nest', 'shaft', 'bunks', 'washing'],
      alias: deep ? { end: 'lair', larder: 'lair', ore: 'nest' } : { end: 'camp', parley: 'camp', ore: 'nest' }
  };
};
/** Small signs of life, or of the end of it, in the parts of the cave that are not rooms. */
export function scatterMine(m, r, deep, cells) {
  const kinds = deep ? [['geode', 4], ['geode', 4], ['orecart', 3], ['midden', 4], ['gibbet', 1.5], ['glowcap', 4], ['cocoon', 2]]
      : [['orecart', 5], ['glowcap', 5], ['barrel', 2], ['crate', 2], ['midden', 2], ['cocoon', 2], ['orecart', 2]];
  let n = 0;
  for (let t = 0; t < 500 && n < 26; t++) {
    const [x, z] = r.pick(cells), k = r.weighted(kinds)[0]; if (!m.free(x, z) || m.g(x, z) !== 1) continue; let open = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) open += m.walk(x + a, z + b) ? 1 : 0;
    if (open < (k === 'glowcap' || k === 'midden' ? 6 : 8)) continue; m.take(x, z);
    m.add(k, x, z, { v: r.i(0, 9), rot: r.f(0, 6.28), block: !['glowcap', 'midden'].includes(k) }); n++;
  }
}

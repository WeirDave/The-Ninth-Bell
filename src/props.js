// Scenery and furniture. Each builder writes into a Builder at a given matrix.
import * as THREE from 'three';
import { BUILD } from './town.js';
import { mat, box, sph, cyl, cone, torus, rock, loft, chestParts, weaponParts } from './models.js';
import { FINDPROPS } from './findprops.js';
const ST = [0, .9, 0, 3], WD = [0, .85, 0, 2], IR = [.9, .5, 0, 0], BR = [1, .32, 0, 0], CL = [0, .95, 0, 4], BN = [0, .75, 0, 0], GL = k => [0, .5, k, 0];
const stone = { crypt: '#77716a', ossuary: '#80766a', cave: '#5e5852', deep: '#524b48', foundry: '#3c383c', bell: '#34323c', town: '#7a766f' };
const skull = (A, m) => {
  A(sph(9, 7), m.clone().multiply(mat(0, .09, 0, 0, 0, 0, .08, .085, .098)), '#bfae88', BN);
  A(box(), m.clone().multiply(mat(0, .035, .055, 0, 0, 0, .075, .05, .07)), '#b09f7a', BN);
  for (const s of [-1, 1]) A(sph(6, 5), m.clone().multiply(mat(s * .032, .085, .083, 0, 0, 0, .02)), '#0a0806', BN);
};
export const PROPS = {
  ...BUILD, ...FINDPROPS,
  pillar(A, p, th) {
    const c = stone[th], r = p.big ? .55 : .36, H = p.big ? 5 : 2.75; A(box(), mat(0, .11, 0, 0, 0, 0, r * 2.5, .22, r * 2.5), c, ST);
    A(cyl(1, 1.12, 10), mat(0, .3, 0, 0, 0, 0, r * 1.1, .16, r * 1.1), c, ST);
    for (let i = 0; i < 4; i++) A(cyl(1, 1, 10), mat(0, .38 + (i + .5) * (H - .8) / 4, 0, 0, i * .4, 0, r, (H - .8) / 4 - .015, r), c, ST);
    A(cyl(1.3, 1, 10), mat(0, H - .33, 0, 0, 0, 0, r, .2, r), c, ST); A(box(), mat(0, H - .12, 0, 0, 0, 0, r * 2.6, .24, r * 2.6), c, ST);
  },
  torch(A) {
    A(box(), mat(0, 1.45, -.46, 0, 0, 0, .1, .22, .06), '#3a3a3e', IR); A(cyl(1, 1, 6), mat(0, 1.55, -.34, .55, 0, 0, .014, .3, .014), '#3a3a3e', IR);
    A(cyl(1.2, .8, 8), mat(0, 1.66, -.27, .25, 0, 0, .045, .26, .045), '#4a3220', WD); A(torus(.2), mat(0, 1.7, -.26, 1.8, 0, 0, .055), '#3a3a3e', IR);
    A(sph(7, 5), mat(0, 1.8, -.235, 0, 0, 0, .05), '#ffb060', GL(4));
  },
  brazier(A) {
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094;
      A(cyl(1, 1, 6), mat(Math.sin(a) * .2, .38, Math.cos(a) * .2, Math.cos(a) * -.28, 0, Math.sin(a) * .28, .022, .8, .022), '#35343a', IR);
    }
    A(cyl(1.3, .7, 12), mat(0, .82, 0, 0, 0, 0, .27, .22, .27), '#35343a', IR); A(torus(.09), mat(0, .93, 0, 1.57, 0, 0, .34), '#4b4a50', IR);
    for (let i = 0; i < 9; i++) A(rock(i % 4), mat(Math.sin(i * 2.4) * .17, .92, Math.cos(i * 2.4) * .17, i, i, 0, .075), i % 2 ? '#ff7a2a' : '#3a1a10',
        GL(i % 2 ? 2.5 : .5));
  },
  furnace(A) {
    const c = '#3a3234'; A(box(), mat(0, .95, -.3, 0, 0, 0, 1.1, 1.9, .5), c, ST); A(cyl(1, 1, 14), mat(0, .75, -.07, 1.57, 0, 0, .4, .1, .4), '#241d1f', ST);
    A(cyl(1, 1, 14), mat(0, .75, -.045, 1.57, 0, 0, .32, .1, .32), '#ff6a1c', GL(3));
    for (let i = 0; i < 4; i++) A(box(), mat(-.21 + i * .14, .75, .02, 0, 0, 0, .025, .62, .03), '#1c1a1d', IR);
    A(box(), mat(0, 1.95, -.3, 0, 0, 0, 1.25, .16, .62), c, ST); A(box(), mat(0, .25, .05, 0, 0, 0, .9, .1, .3), '#1c1a1d', IR);
  },
  wheel(A) {
    A(box(), mat(0, 1.05, -.44, 0, 0, 0, .5, .5, .08), '#5a554e', ST); A(cyl(1, 1, 8), mat(0, 1.05, -.34, 1.57, 0, 0, .05, .26, .05), '#46464c', IR);
    A(torus(.1), mat(0, 1.05, -.22, 0, 0, 0, .3), '#8a5a3a', IR);
    for (let i = 0; i < 3; i++) A(box(), mat(0, 1.05, -.22, 0, 0, i * 1.047, .58, .05, .04), '#8a5a3a', IR);
    for (const s of [-1, 1]) A(cyl(1, 1, 8), mat(s * .42, 1.1, -.42, 0, 0, 0, .07, 2.2, .07), '#4a4a4e', IR);
    A(box(), mat(0, 1.75, -.45, 0, 0, 0, .95, .3, .05), '#8b857a', ST);
  },
  candles(A, p) {
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4, r = .06 + i * .032, h = .08 + ((i * 37) % 10) * .018;
      A(cyl(1, 1.15, 7), mat(Math.sin(a) * r, h / 2, Math.cos(a) * r, 0, 0, 0, .024, h, .024), '#cfc3a0', [0, .5, .25, 0]);
      A(cone(5), mat(Math.sin(a) * r, h + .025, Math.cos(a) * r, 0, 0, 0, .009, .05, .009), '#ffcf7a', GL(6));
    }
  },
  bones(A, p) {
    for (let i = 0; i < 7; i++) A(cyl(.8, .8, 5), mat(Math.sin(i * 2.4 + p.v) * .25, .025, Math.cos(i * 1.9) * .25, 1.57, i * 1.3, i, .017, .3, .017),
        '#b3a27c', BN);
    skull(A, mat(.08, 0, .1, .1, p.v, .3)); for (let i = 0; i < 3; i++) A(torus(.12, 2.4), mat(-.15, .04, -.1 + i * .06, .3, 0, .4, .1), '#b3a27c', BN);
  },
  skullpile(A, p) {
    let n = 0;
    for (let l = 0; l < 4; l++) for (let i = 0; i < 7 - l * 2; i++) {
      const a = i / (7 - l * 2) * 6.283 + l, r = .34 - l * .1;
      skull(A, mat(Math.sin(a) * r, l * .13, Math.cos(a) * r, 0, a + ((n++ * 7) % 5 - 2) * .2, 0, 1.05));
    }
  },
  rubble(A, p, th) {
    for (let i = 0; i < 9; i++) {
      const s = .06 + ((i * 31 + p.v * 7) % 10) * .014;
      A(rock(i % 5), mat(Math.sin(i * 2.4) * .06 * i, s * .5, Math.cos(i * 2.4) * .05 * i, i, i * 2, 0, s), stone[th], ST);
    }
  },
  stalagmite(A, p, th) {
    for (let i = 0; i < 4; i++) {
      const h = [1.5, .8, .55, .35][i] * (.7 + p.v * .07), r = .1 + h * .13;
      A(loft([[-.1, r * 1.35, r * 1.3], [h * .2, r, r * .95, .01, 0], [h * .55, r * .52, r * .5, -.02, .02], [h * .85, r * .2, r * .2, 0, 0], [h, .01, .01]], 8),
          mat(Math.sin(i * 2.1) * .24 * i ** .5, 0, Math.cos(i * 2.1) * .24 * i ** .5), stone[th], ST);
    }
  },
  glowcap(A, p) {
    const c = p.v % 2 ? '#3fb6a0' : '#5a8fd8';
    for (let i = 0; i < 6; i++) {
      const h = .1 + ((i * 37 + p.v) % 10) * .025, x = Math.sin(i * 2.4) * .045 * (i + 1), z = Math.cos(i * 2.4) * .045 * (i + 1), r = .04 + h * .28;
      A(cyl(.7, 1, 6), mat(x, h / 2, z, 0, 0, Math.sin(i) * .15, .016, h, .016), '#b8c0b0', [0, .7, .3, 0]);
      A(loft([[0, r, r], [r * .35, r * .82, r * .82], [r * .62, r * .1, r * .1]], 9), mat(x, h - .01, z), c, GL(1.7));
    }
  },
  support(A) {
    for (const s of [-1, 1]) A(box(), mat(s * 1.15, 1.25, 0, 0, 0, s * .06, .18, 2.5, .2), '#4b3622', WD);
    A(box(), mat(0, 2.45, 0, 0, 0, 0, 2.8, .2, .24), '#4b3622', WD);
    for (const s of [-1, 1]) A(box(), mat(s * .85, 2.12, 0, 0, 0, s * .75, .12, .7, .14), '#4b3622', WD);
  },
  cart(A) {
    A(box(), mat(0, .42, 0, 0, 0, 0, .62, .06, 1.0), '#53402b', WD);
    for (const s of [-1, 1]) {
      A(box(), mat(s * .32, .6, 0, 0, 0, s * -.12, .05, .4, 1.0), '#53402b', WD); A(box(), mat(0, .6, s * .5, s * .12, 0, 0, .62, .4, .05), '#53402b', WD);
      for (const z of [-.3, .3]) {
        A(torus(.14), mat(s * .36, .2, z, 0, 1.57, 0, .17), '#4a4a50', IR); A(cyl(1, 1, 8), mat(s * .36, .2, z, 0, 0, 1.57, .04, .06, .04), '#4a4a50', IR);
      }
    }
    for (let i = 0; i < 8; i++) A(rock(i % 5), mat(Math.sin(i * 2) * .17, .72, -.33 + i * .09, i, i, 0, .13), '#59545a', ST);
  },
  statue(A, p, th) {
    const c = '#8a857c'; A(box(), mat(0, .2, 0, 0, 0, 0, .72, .4, .72), stone[th], ST); A(box(), mat(0, .44, 0, 0, 0, 0, .6, .1, .6), stone[th], ST);
    A(loft([[.48, .23, .22], [.9, .19, .17], [1.3, .16, .13], [1.62, .2, .14], [1.78, .1, .09], [1.84, .055, .055]], 12), mat(), c, ST);
    if (p.v % 3) A(loft([[1.8, .06, .06], [1.88, .09, .1, 0, .01], [2.0, .085, .1], [2.08, .03, .04]], 10), mat(), c, ST);
    for (const s of [-1, 1]) A(loft([[1.18, .04, .05, s * .05, .2], [1.38, .05, .06, s * .19, .1], [1.62, .06, .07, s * .2, 0]], 8), mat(), c, ST);
    weaponParts({ add: (g, m, cc, mr) => A(g, m, c, ST) }, 'longsword', mat(0, 1.2, .24, Math.PI, 0, 0));
  },
  bookshelf(A, p) {
    A(box(), mat(0, .95, -.32, 0, 0, 0, .95, 1.9, .06), '#33241a', WD);
    for (const s of [-1, 1]) A(box(), mat(s * .46, .95, -.16, 0, 0, 0, .06, 1.9, .34), '#3e2c1e', WD);
    for (let r = 0; r < 5; r++) {
      A(box(), mat(0, .06 + r * .45, -.16, 0, 0, 0, .92, .05, .34), '#3e2c1e', WD);
      if (r < 4) for (let i = 0; i < 9; i++) {
        const h = .22 + ((i * 7 + r * 3 + p.v) % 7) * .02;
        if ((i * 5 + r + p.v) % 7) A(box(), mat(-.39 + i * .095, .09 + r * .45 + h / 2, -.14, 0, 0, (i + r) % 5 === 0 ? .15 : 0, .075, h, .22),
            ['#5a2520', '#2c3a2c', '#28324a', '#5c4a2c', '#3a2a22'][(i + r * 2) % 5], [0, .7, 0, 0]);
      }
    }
  },
  bench(A) {
    A(box(), mat(0, .42, 0, 0, 0, 0, 1.9, .07, .32), '#3e2c1e', WD); A(box(), mat(0, .7, .17, .1, 0, 0, 1.9, .36, .05), '#3e2c1e', WD);
    for (const s of [-1, 1]) A(box(), mat(s * .82, .3, .03, 0, 0, 0, .07, .6, .36), '#33241a', WD);
  },
  altar(A, p, th) {
    A(box(), mat(0, .08, 0, 0, 0, 0, 2.2, .16, 1.1), stone[th], ST); A(box(), mat(0, .5, 0, 0, 0, 0, 1.6, .74, .7), stone[th], ST);
    A(box(), mat(0, .92, 0, 0, 0, 0, 1.85, .12, .86), '#8f897e', ST); A(box(), mat(0, .99, 0, 0, 0, 0, .5, .015, .9), '#6a2622', CL);
    A(box(), mat(0, .72, .44, 0, 0, 0, .5, .5, .012), '#6a2622', CL);
    for (const s of [-1, 1]) {
      A(cyl(1, 1.4, 8), mat(s * .7, 1.1, 0, 0, 0, 0, .035, .24, .035), '#b48a3c', BR);
      A(cyl(1, 1, 7), mat(s * .7, 1.28, 0, 0, 0, 0, .026, .14, .026), '#d8ccaa', [0, .5, .3, 0]);
      A(cone(5), mat(s * .7, 1.38, 0, 0, 0, 0, .013, .06, .013), '#ffcf7a', GL(6));
    }
    A(torus(.08), mat(0, 1.4, -.1, 0, 0, 0, .17), '#b48a3c', BR); A(cyl(1, 1, 6), mat(0, 1.14, -.1, 0, 0, 0, .02, .32, .02), '#b48a3c', BR);
  },
  lectern(A) {
    A(box(), mat(0, .05, 0, 0, 0, 0, .5, .1, .45), '#33241a', WD); A(box(), mat(0, .55, 0, 0, 0, 0, .1, 1, .1), '#3e2c1e', WD);
    A(box(), mat(0, 1.08, .02, .45, 0, 0, .56, .05, .42), '#3e2c1e', WD);
    for (const s of [-1, 1]) A(box(), mat(s * .11, 1.13, .03, .45, 0, s * .12, .21, .035, .3), '#d6c79c', [0, .8, .14, 4]);
    A(cyl(1, 1, 7), mat(.34, 1.15, -.1, 0, 0, 0, .022, .16, .022), '#d8ccaa', [0, .5, .3, 0]);
    A(cone(5), mat(.34, 1.26, -.1, 0, 0, 0, .012, .055, .012), '#ffcf7a', GL(6));
  },
  mould(A) {
    A(box(), mat(0, .16, 0, 0, 0, 0, .96, .32, .96), '#3a3436', ST); A(cyl(1, 1, 16), mat(0, .325, 0, 0, 0, 0, .36, .02, .36), '#ff7a24', GL(1.8));
    A(torus(.16), mat(0, .33, 0, 1.57, 0, 0, .39), '#4a4446', ST);
  },
  anvil(A) {
    A(cyl(1, 1.1, 10), mat(0, .22, 0, 0, 0, 0, .25, .44, .25), '#4b3622', WD); A(box(), mat(0, .5, 0, 0, 0, 0, .24, .14, .34), '#4a4c52', IR);
    A(box(), mat(0, .64, .02, 0, 0, 0, .2, .15, .58), '#6a6d74', IR); A(cone(8), mat(0, .66, .42, 1.57, 0, 0, .08, .28, .08), '#6a6d74', IR);
  },
  bellsmall(A) { bellShape(A, mat(.0, .02, 0, .35, 0, .5, .42)); },
  chains(A) { for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) A(torus(.25), mat(-.15 + k * .3, .03, -.3 + i * .075, 1.57, 0, i % 2 ? .6 : -.4, .035), '#55565c', IR); },
  graveopen(A) {
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * 6.283; A(rock(i % 5), mat(Math.sin(a) * .42, .04, Math.cos(a) * .72, i, i, 0, .14, .1, .14), '#3d3228', ST);
    }
    A(box(), mat(0, .012, 0, 0, 0, 0, .66, .02, 1.25), '#080605', ST);
  },
  gravestone(A, p) {
    const h = .6 + (p.v % 4) * .1, c = ['#6e6c66', '#7b776c', '#5f6260'][p.v % 3];
    A(box(), mat(0, h / 2, 0, (p.v % 5 - 2) * .05, 0, (p.v % 3 - 1) * .07, .46, h, .11), c, ST);
    if (p.v % 2) A(cyl(1, 1, 14), mat(0, h, 0, 1.57, 0, 0, .23, .11, .23), c, ST); else {
      A(box(), mat(0, h + .12, 0, 0, 0, 0, .1, .4, .09), c, ST); A(box(), mat(0, h + .16, 0, 0, 0, 0, .32, .1, .09), c, ST);
    }
    A(box(), mat(0, .02, .5, 0, 0, 0, .55, .1, .95), '#38301f', ST);
  },
  tree(A, p) {
    const s = p.s || 1, c = '#2c241d', H = 3.4 * s;
    A(loft([[-.1, .3 * s, .28 * s], [.4, .17 * s, .17 * s], [H * .5, .12 * s, .12 * s, .08, .05], [H, .04 * s, .04 * s, .02, .14]], 8), mat(), c, WD);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + p.v, y = H * (.42 + i * .066), L = (1.5 - i * .1) * s;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, .85 + (i % 3) * .12, 'YXZ'));
      const m = new THREE.Matrix4().compose(new THREE.Vector3(.05, y, .06), q, new THREE.Vector3(1, 1, 1));
      A(cyl(.3, 1, 5), m.clone().multiply(mat(0, L / 2, 0, 0, 0, 0, .05 * s, L, .05 * s)), c, WD);
      for (let k = 0; k < 3; k++) A(cyl(.2, 1, 4),
          m.clone().multiply(mat(0, L * (.5 + k * .2), 0, .8 * (k - 1), 0, k % 2 ? .7 : -.7)).multiply(mat(0, L * .2, 0, 0, 0, 0, .02 * s, L * .42, .02 * s)),
          c, WD);
    }
  },
  well(A) {
    for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) {
      const a = (i + r * .5) / 12 * 6.283;
      A(box(), mat(Math.sin(a) * .82, .13 + r * .24, Math.cos(a) * .82, 0, a, 0, .42, .23, .24), (i + r) % 3 ? '#6e6a63' : '#7c776c', ST);
    }
    A(cyl(1, 1, 18), mat(0, .35, 0, 0, 0, 0, .72, .02, .72), '#04070a', [0, .1, 0, 0]);
    for (const s of [-1, 1]) A(box(), mat(s * .85, 1.25, 0, 0, 0, 0, .12, 1.5, .12), '#4b3622', WD);
    A(cyl(1, 1, 8), mat(0, 1.7, 0, 0, 0, 1.57, .06, 1.7, .06), '#4b3622', WD);
    for (const s of [-1, 1]) A(box(), mat(0, 2.15, s * .33, s * .75, 0, 0, 2.1, .06, .85), '#38302a', WD);
  },
  lamppost(A) { A(box(), mat(0, 1.1, 0, 0, 0, 0, .1, 2.2, .1), '#3c2c1e', WD); A(box(), mat(.16, 2.1, 0, 0, 0, 0, .42, .07, .07), '#3c2c1e', WD); lampParts(A, mat(.3, 1.8, 0)); },
  fence(A) {
    for (let i = 0; i < 6; i++) A(box(), mat(-.4 + i * .36, .55, 0, 0, 0, (i % 3 - 1) * .04, .05, 1.1, .05), '#2a2a2e', IR);
    for (const y of [.25, .9]) A(box(), mat(.5, y, 0, 0, 0, 0, 2, .04, .04), '#2a2a2e', IR);
  },
  woodpile(A) { for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) A(cyl(1, 1, 8), mat(-.4 + i * .2 + r * .1, .1 + r * .17, 0, 1.57, 0, 0, .095, .85, .095), '#5a442c', WD); },
  innbed() {}, abbeydoor() {},
};
function lampParts(A, m, c = '#ffc873') {
  const L = (g, mm, cc, mr) => A(g, m.clone().multiply(mm), cc, mr); L(box(), mat(0, 0, 0, 0, 0, 0, .15, .2, .15), c, GL(2.6));
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) L(box(), mat(a * .085, 0, b * .085, 0, 0, 0, .02, .24, .02), '#2a2a2e', IR);
  L(cone(4), mat(0, .17, 0, 0, .785, 0, .15, .12, .15), '#2a2a2e', IR); L(box(), mat(0, -.12, 0, 0, 0, 0, .2, .03, .2), '#2a2a2e', IR);
}
export function bellShape(A, m, c = '#8f6a35', mr = [1, .38, 0, 0]) {
  const P = [[0, 1], [.06, 1], [.1, .955], [.16, .9], [.27, .815], [.4, .745], [.6, .675], [.8, .625], [1, .59], [1.15, .55], [1.26, .49], [1.35, .41],
      [1.42, .29], [1.45, .17]].map(([y, r]) => [y, r, r]);
  A(loft(P, 56, false), m, c, mr);
  A(loft(P.map(([y, a, b]) => [y, a * .93, b * .93]), 56, false).applyMatrix4(mat(0, 0, 0, 0, 0, 0, -1, 1, 1)), m, '#2a1f14', [.8, .6, 0, 0]);
  for (const [y, r] of [[.1, .98], [.22, .87], [1.05, .58]]) A(torus(.03), m.clone().multiply(mat(0, y, 0, 1.57, 0, 0, r)), '#a87f42', mr);
  A(torus(.25), m.clone().multiply(mat(0, 1.58, 0, 0, 0, 0, .16)), c, mr);
}
/** Props that move, open or break get their own mesh; these return named part builders. */
export const DYN = {
  chest(A, p, part) { const b = { add: (g, m, c, mr, bone) => { if (bone === part) A(g, m, c, mr); } }; chestParts(b, 0, 1, p); },
  barrel(A) {
    A(loft([[0, .25, .25], [.2, .31, .31], [.42, .325, .325], [.62, .31, .31], [.84, .25, .25]], 14), mat(), '#5b422a', WD);
    for (const [y, r] of [[.1, .292], [.3, .328], [.55, .328], [.74, .292]]) A(torus(.06), mat(0, y, 0, 1.57, 0, 0, r), '#4a4a4e', IR);
  },
  // Red hoops, a red cross and a wick, so that it cannot be taken for an ordinary barrel.
  oil(A) {
    A(loft([[0, .25, .25], [.2, .31, .31], [.42, .325, .325], [.62, .31, .31], [.84, .25, .25]], 14), mat(), '#3a2016', WD);
    for (const [y, r] of [[.1, .292], [.3, .328], [.55, .328], [.74, .292]]) A(torus(.07), mat(0, y, 0, 1.57, 0, 0, r), '#c8301a', GL(.5));
    for (let i = 0; i < 4; i++) {
      const q = i * 1.5708 + .785;
      for (const s of [-1, 1]) A(box(), mat(Math.sin(q) * .325, .425, Math.cos(q) * .325, 0, q, s * .785, .05, .24, .02), '#ff7a30', GL(.9));
    }
    A(cyl(1, 1, 6), mat(0, .9, 0, .2, 0, 0, .02, .16, .02), '#d8c8a0', GL(.6));
  },
  crate(A) {
    A(box(), mat(0, .33, 0, 0, 0, 0, .62, .62, .62), '#5e4830', WD);
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      A(box(), mat(s * .3, .33, t * .3, 0, 0, 0, .08, .68, .08), '#48351f', WD); A(box(), mat(0, .33 + s * .3, t * .32, 0, 0, 0, .66, .08, .04), '#48351f', WD);
      A(box(), mat(t * .32, .33 + s * .3, 0, 0, 0, 0, .04, .08, .66), '#48351f', WD);
    }
  },
  urn(A) {
    A(loft([[0, .12, .12], [.05, .13, .13], [.25, .23, .23], [.42, .22, .22], [.55, .11, .11], [.6, .1, .1], [.66, .14, .14]], 14, false), mat(), '#7a5b42',
        [0, .6, 0, 3]);
    A(cyl(1, 1, 12), mat(0, .6, 0, 0, 0, 0, .1, .01, .1), '#0a0806', ST); A(torus(.06), mat(0, .36, 0, 1.57, 0, 0, .235), '#3a2a20', ST);
  },
  sarcophagus(A, p, part, th) {
    const c = stone[th];
    if (part) { A(box(), mat(0, .8, 0, 0, 0, 0, .95, .14, 1.95), '#8b857a', ST);
        A(loft([[-.7, .09, .06], [-.4, .16, .1], [.15, .2, .13], [.4, .22, .13], [.55, .07, .08], [.6, .08, .1], [.76, .09, .1], [.82, .03, .04]], 10), mat(0, .88, 0, -1.57, 0, 0), '#8b857a', ST);
        A(box(), mat(0, 1.0, .1, 0, 0, 0, .05, .04, .8), '#8b857a', ST); } else {
      A(box(), mat(0, .07, 0, 0, 0, 0, 1.0, .14, 2.0), c, ST);
      for (const s of [-1, 1]) {
        A(box(), mat(s * .38, .43, 0, 0, 0, 0, .12, .62, 1.8), c, ST); A(box(), mat(0, .43, s * .86, 0, 0, 0, .8, .62, .12), c, ST);
        for (let i = 0; i < 4; i++) A(box(), mat(s * .45, .43, -.63 + i * .42, 0, 0, 0, .04, .4, .26), '#8b857a', ST);
      }
      A(box(), mat(0, .2, 0, 0, 0, 0, .7, .05, 1.7), '#0d0a08', ST);
    }
  },
  reliquary(A, p, part) {
    if (!part) { A(box(), mat(0, .35, 0, 0, 0, 0, .6, .7, .6), '#6b655c', ST); A(box(), mat(0, .73, 0, 0, 0, 0, .72, .08, .72), '#837c70', ST); } else {
      A(box(), mat(0, .84, 0, 0, .3, 0, .26, .05, .34), '#c9b98a', [0, .8, .35, 4]); A(torus(.06), mat(0, .79, 0, 1.57, 0, 0, .27), '#b48a3c', BR);
    }
  },
  ore(A, p, part) {
    if (!part) for (let i = 0; i < 6; i++) A(rock(i % 5), mat(Math.sin(i) * .25, .15, Math.cos(i) * .25, i, i, i, .25), '#4a4650', ST); else for (let i = 0; i < 5; i++) A(rock(i),
        mat(Math.sin(i * 2) * .13, .38 + i * .06, Math.cos(i * 2) * .13, i, i, 0, .13), '#5a7fa8', [.8, .3, .7, 0]);
  },
  lantern(A, p, part) {
    if (!part) {
      A(cyl(1, 1.2, 8), mat(0, .08, 0, 0, 0, 0, .3, .16, .3), '#6b655c', ST); A(cyl(1, 1, 8), mat(0, .75, 0, 0, 0, 0, .11, 1.3, .11), '#6b655c', ST);
      A(cyl(1.3, 1, 8), mat(0, 1.45, 0, 0, 0, 0, .2, .12, .2), '#6b655c', ST);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57 + .785; A(cyl(1, 1, 5), mat(Math.sin(a) * .16, 1.68, Math.cos(a) * .16, 0, 0, 0, .018, .38, .018), '#3c3a3e', IR);
      }
      A(cone(8), mat(0, 2.0, 0, 0, 0, 0, .29, .28, .29), '#57524b', ST);
    } else A(sph(10, 8), mat(0, 1.66, 0, 0, 0, 0, .1, .13, .1), '#8fd0ff', GL(3.2));
  },
  bell(A) {
    bellShape(A, mat(0, 6.1, 0, 0, 0, 0, 2.3), '#75603c', [1, .42, .04, 0]); A(cyl(1, 1, 8), mat(0, 12, 0, 0, 0, 0, .16, 5, .16), '#3a3a40', IR);
    A(cyl(1, 1, 8), mat(0, 7.3, 0, 0, 0, 0, .08, 2.6, .08), '#3a3a40', IR); A(sph(12, 9), mat(0, 6.0, 0, 0, 0, 0, .34, .42, .34), '#5a4a30', [1, .5, 0, 0]);
  },
  door(A, p) {
    A(box(), mat(.48, 1.05, 0, 0, 0, 0, .94, 2.1, .1), '#4a3422', WD);
    for (let i = 0; i < 4; i++) A(box(), mat(.14 + i * .23, 1.05, .052, 0, 0, 0, .012, 2.08, .01), '#1c130c', WD);
    for (const y of [.35, 1.05, 1.75]) for (const s of [-1, 1]) A(box(), mat(.46, y, s * .056, 0, 0, 0, .86, .09, .02), '#46464c', IR);
    for (const s of [-1, 1]) A(torus(.22), mat(.82, 1.0, s * .08, 0, 0, 0, .065), '#6a6a70', IR);
  },
  gate(A) {
    A(box(), mat(0, .02, 0, 0, 0, 0, 3.0, .1, .16), '#8f6a35', BR);
    for (let i = 0; i < 11; i++) A(cyl(1, 1, 6), mat(-1.4 + i * .28, .06, -.85, 1.57, 0, 0, .035, 1.8, .035), '#8f6a35', BR);
    for (const z of [-.2, -.8, -1.4]) A(box(), mat(0, .06, z, 0, 0, 0, 3.0, .07, .08), '#8f6a35', BR);
    A(box(), mat(0, .13, -.8, 0, 0, 0, .3, .1, .4), '#5a4a2a', BR);
  },
};
export { stone };
export function buildInto(b, fn, m, ...a) { fn((g, mm, c, mr) => b.add(g, m.clone().multiply(mm || mat()), c, mr), ...a); }

// Scenery and furniture. Each builder writes into a Builder at a given matrix.
import * as THREE from 'three';
import { BUILD } from './town.js';
import { mat, box, sph, cyl, cone, torus, rock, loft, chestParts, weaponParts } from './models.js';
import { FINDPROPS } from './findprops.js';
import { numeral } from './numeral.js';
const ST = [0, 0.9, 0, 3],
  WD = [0, 0.85, 0, 2],
  IR = [0.9, 0.5, 0, 0],
  BR = [1, 0.32, 0, 0],
  CL = [0, 0.95, 0, 4],
  BN = [0, 0.75, 0, 0],
  GL = k => [0, 0.5, k, 0];
const stone = {
  crypt: '#77716a',
  ossuary: '#80766a',
  cave: '#5e5852',
  deep: '#524b48',
  foundry: '#3c383c',
  bell: '#34323c',
  town: '#7a766f',
};
const skull = (A, m) => {
  A(sph(9, 7), m.clone().multiply(mat(0, 0.09, 0, 0, 0, 0, 0.08, 0.085, 0.098)), '#bfae88', BN);
  A(box(), m.clone().multiply(mat(0, 0.035, 0.055, 0, 0, 0, 0.075, 0.05, 0.07)), '#b09f7a', BN);
  for (const s of [-1, 1]) A(sph(6, 5), m.clone().multiply(mat(s * 0.032, 0.085, 0.083, 0, 0, 0, 0.02)), '#0a0806', BN);
};
export const PROPS = {
  ...BUILD,
  ...FINDPROPS,
  pillar(A, p, th) {
    const c = stone[th],
      r = p.big ? 0.55 : 0.36,
      H = p.big ? 5 : 2.75;
    A(box(), mat(0, 0.11, 0, 0, 0, 0, r * 2.5, 0.22, r * 2.5), c, ST);
    A(cyl(1, 1.12, 10), mat(0, 0.3, 0, 0, 0, 0, r * 1.1, 0.16, r * 1.1), c, ST);
    for (let i = 0; i < 4; i++)
      A(cyl(1, 1, 10), mat(0, 0.38 + ((i + 0.5) * (H - 0.8)) / 4, 0, 0, i * 0.4, 0, r, (H - 0.8) / 4 - 0.015, r), c, ST);
    A(cyl(1.3, 1, 10), mat(0, H - 0.33, 0, 0, 0, 0, r, 0.2, r), c, ST);
    A(box(), mat(0, H - 0.12, 0, 0, 0, 0, r * 2.6, 0.24, r * 2.6), c, ST);
  },
  torch(A) {
    A(box(), mat(0, 1.45, -0.46, 0, 0, 0, 0.1, 0.22, 0.06), '#3a3a3e', IR);
    A(cyl(1, 1, 6), mat(0, 1.55, -0.34, 0.55, 0, 0, 0.014, 0.3, 0.014), '#3a3a3e', IR);
    A(cyl(1.2, 0.8, 8), mat(0, 1.66, -0.27, 0.25, 0, 0, 0.045, 0.26, 0.045), '#4a3220', WD);
    A(torus(0.2), mat(0, 1.7, -0.26, 1.8, 0, 0, 0.055), '#3a3a3e', IR);
    A(sph(7, 5), mat(0, 1.8, -0.235, 0, 0, 0, 0.05), '#ffb060', GL(4));
  },
  brazier(A) {
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094;
      A(
        cyl(1, 1, 6),
        mat(Math.sin(a) * 0.2, 0.38, Math.cos(a) * 0.2, Math.cos(a) * -0.28, 0, Math.sin(a) * 0.28, 0.022, 0.8, 0.022),
        '#35343a',
        IR,
      );
    }
    A(cyl(1.3, 0.7, 12), mat(0, 0.82, 0, 0, 0, 0, 0.27, 0.22, 0.27), '#35343a', IR);
    A(torus(0.09), mat(0, 0.93, 0, 1.57, 0, 0, 0.34), '#4b4a50', IR);
    for (let i = 0; i < 9; i++)
      A(
        rock(i % 4),
        mat(Math.sin(i * 2.4) * 0.17, 0.92, Math.cos(i * 2.4) * 0.17, i, i, 0, 0.075),
        i % 2 ? '#ff7a2a' : '#3a1a10',
        GL(i % 2 ? 2.5 : 0.5),
      );
  },
  furnace(A) {
    const c = '#3a3234';
    A(box(), mat(0, 0.95, -0.3, 0, 0, 0, 1.1, 1.9, 0.5), c, ST);
    A(cyl(1, 1, 14), mat(0, 0.75, -0.07, 1.57, 0, 0, 0.4, 0.1, 0.4), '#241d1f', ST);
    A(cyl(1, 1, 14), mat(0, 0.75, -0.045, 1.57, 0, 0, 0.32, 0.1, 0.32), '#ff6a1c', GL(3));
    for (let i = 0; i < 4; i++) A(box(), mat(-0.21 + i * 0.14, 0.75, 0.02, 0, 0, 0, 0.025, 0.62, 0.03), '#1c1a1d', IR);
    A(box(), mat(0, 1.95, -0.3, 0, 0, 0, 1.25, 0.16, 0.62), c, ST);
    A(box(), mat(0, 0.25, 0.05, 0, 0, 0, 0.9, 0.1, 0.3), '#1c1a1d', IR);
  },
  wheel(A) {
    A(box(), mat(0, 1.05, -0.44, 0, 0, 0, 0.5, 0.5, 0.08), '#5a554e', ST);
    A(cyl(1, 1, 8), mat(0, 1.05, -0.34, 1.57, 0, 0, 0.05, 0.26, 0.05), '#46464c', IR);
    A(torus(0.1), mat(0, 1.05, -0.22, 0, 0, 0, 0.3), '#8a5a3a', IR);
    for (let i = 0; i < 3; i++) A(box(), mat(0, 1.05, -0.22, 0, 0, i * 1.047, 0.58, 0.05, 0.04), '#8a5a3a', IR);
    for (const s of [-1, 1]) A(cyl(1, 1, 8), mat(s * 0.42, 1.1, -0.42, 0, 0, 0, 0.07, 2.2, 0.07), '#4a4a4e', IR);
    A(box(), mat(0, 1.75, -0.45, 0, 0, 0, 0.95, 0.3, 0.05), '#8b857a', ST);
  },
  candles(A, p) {
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        r = 0.06 + i * 0.032,
        h = 0.08 + ((i * 37) % 10) * 0.018;
      A(cyl(1, 1.15, 7), mat(Math.sin(a) * r, h / 2, Math.cos(a) * r, 0, 0, 0, 0.024, h, 0.024), '#cfc3a0', [0, 0.5, 0.25, 0]);
      A(cone(5), mat(Math.sin(a) * r, h + 0.025, Math.cos(a) * r, 0, 0, 0, 0.009, 0.05, 0.009), '#ffcf7a', GL(6));
    }
  },
  bones(A, p) {
    for (let i = 0; i < 7; i++)
      A(
        cyl(0.8, 0.8, 5),
        mat(Math.sin(i * 2.4 + p.v) * 0.25, 0.025, Math.cos(i * 1.9) * 0.25, 1.57, i * 1.3, i, 0.017, 0.3, 0.017),
        '#b3a27c',
        BN,
      );
    skull(A, mat(0.08, 0, 0.1, 0.1, p.v, 0.3));
    for (let i = 0; i < 3; i++) A(torus(0.12, 2.4), mat(-0.15, 0.04, -0.1 + i * 0.06, 0.3, 0, 0.4, 0.1), '#b3a27c', BN);
  },
  skullpile(A, p) {
    let n = 0;
    for (let l = 0; l < 4; l++)
      for (let i = 0; i < 7 - l * 2; i++) {
        const a = (i / (7 - l * 2)) * 6.283 + l,
          r = 0.34 - l * 0.1;
        skull(A, mat(Math.sin(a) * r, l * 0.13, Math.cos(a) * r, 0, a + (((n++ * 7) % 5) - 2) * 0.2, 0, 1.05));
      }
  },
  rubble(A, p, th) {
    for (let i = 0; i < 9; i++) {
      const s = 0.06 + ((i * 31 + p.v * 7) % 10) * 0.014;
      A(rock(i % 5), mat(Math.sin(i * 2.4) * 0.06 * i, s * 0.5, Math.cos(i * 2.4) * 0.05 * i, i, i * 2, 0, s), stone[th], ST);
    }
  },
  stalagmite(A, p, th) {
    for (let i = 0; i < 4; i++) {
      const h = [1.5, 0.8, 0.55, 0.35][i] * (0.7 + p.v * 0.07),
        r = 0.1 + h * 0.13;
      A(
        loft(
          [
            [-0.1, r * 1.35, r * 1.3],
            [h * 0.2, r, r * 0.95, 0.01, 0],
            [h * 0.55, r * 0.52, r * 0.5, -0.02, 0.02],
            [h * 0.85, r * 0.2, r * 0.2, 0, 0],
            [h, 0.01, 0.01],
          ],
          8,
        ),
        mat(Math.sin(i * 2.1) * 0.24 * i ** 0.5, 0, Math.cos(i * 2.1) * 0.24 * i ** 0.5),
        stone[th],
        ST,
      );
    }
  },
  glowcap(A, p) {
    const c = p.v % 2 ? '#3fb6a0' : '#5a8fd8';
    for (let i = 0; i < 6; i++) {
      const h = 0.1 + ((i * 37 + p.v) % 10) * 0.025,
        x = Math.sin(i * 2.4) * 0.045 * (i + 1),
        z = Math.cos(i * 2.4) * 0.045 * (i + 1),
        r = 0.04 + h * 0.28;
      A(cyl(0.7, 1, 6), mat(x, h / 2, z, 0, 0, Math.sin(i) * 0.15, 0.016, h, 0.016), '#b8c0b0', [0, 0.7, 0.3, 0]);
      A(
        loft(
          [
            [0, r, r],
            [r * 0.35, r * 0.82, r * 0.82],
            [r * 0.62, r * 0.1, r * 0.1],
          ],
          9,
        ),
        mat(x, h - 0.01, z),
        c,
        GL(1.7),
      );
    }
  },
  support(A) {
    for (const s of [-1, 1]) A(box(), mat(s * 1.15, 1.25, 0, 0, 0, s * 0.06, 0.18, 2.5, 0.2), '#4b3622', WD);
    A(box(), mat(0, 2.45, 0, 0, 0, 0, 2.8, 0.2, 0.24), '#4b3622', WD);
    for (const s of [-1, 1]) A(box(), mat(s * 0.85, 2.12, 0, 0, 0, s * 0.75, 0.12, 0.7, 0.14), '#4b3622', WD);
  },
  cart(A) {
    A(box(), mat(0, 0.42, 0, 0, 0, 0, 0.62, 0.06, 1.0), '#53402b', WD);
    for (const s of [-1, 1]) {
      A(box(), mat(s * 0.32, 0.6, 0, 0, 0, s * -0.12, 0.05, 0.4, 1.0), '#53402b', WD);
      A(box(), mat(0, 0.6, s * 0.5, s * 0.12, 0, 0, 0.62, 0.4, 0.05), '#53402b', WD);
      for (const z of [-0.3, 0.3]) {
        A(torus(0.14), mat(s * 0.36, 0.2, z, 0, 1.57, 0, 0.17), '#4a4a50', IR);
        A(cyl(1, 1, 8), mat(s * 0.36, 0.2, z, 0, 0, 1.57, 0.04, 0.06, 0.04), '#4a4a50', IR);
      }
    }
    for (let i = 0; i < 8; i++) A(rock(i % 5), mat(Math.sin(i * 2) * 0.17, 0.72, -0.33 + i * 0.09, i, i, 0, 0.13), '#59545a', ST);
  },
  statue(A, p, th) {
    const c = '#8a857c';
    A(box(), mat(0, 0.2, 0, 0, 0, 0, 0.72, 0.4, 0.72), stone[th], ST);
    A(box(), mat(0, 0.44, 0, 0, 0, 0, 0.6, 0.1, 0.6), stone[th], ST);
    A(
      loft(
        [
          [0.48, 0.23, 0.22],
          [0.9, 0.19, 0.17],
          [1.3, 0.16, 0.13],
          [1.62, 0.2, 0.14],
          [1.78, 0.1, 0.09],
          [1.84, 0.055, 0.055],
        ],
        12,
      ),
      mat(),
      c,
      ST,
    );
    if (p.v % 3)
      A(
        loft(
          [
            [1.8, 0.06, 0.06],
            [1.88, 0.09, 0.1, 0, 0.01],
            [2.0, 0.085, 0.1],
            [2.08, 0.03, 0.04],
          ],
          10,
        ),
        mat(),
        c,
        ST,
      );
    for (const s of [-1, 1])
      A(
        loft(
          [
            [1.18, 0.04, 0.05, s * 0.05, 0.2],
            [1.38, 0.05, 0.06, s * 0.19, 0.1],
            [1.62, 0.06, 0.07, s * 0.2, 0],
          ],
          8,
        ),
        mat(),
        c,
        ST,
      );
    weaponParts({ add: (g, m, cc, mr) => A(g, m, c, ST) }, 'longsword', mat(0, 1.2, 0.24, Math.PI, 0, 0));
  },
  bookshelf(A, p) {
    A(box(), mat(0, 0.95, -0.32, 0, 0, 0, 0.95, 1.9, 0.06), '#33241a', WD);
    for (const s of [-1, 1]) A(box(), mat(s * 0.46, 0.95, -0.16, 0, 0, 0, 0.06, 1.9, 0.34), '#3e2c1e', WD);
    for (let r = 0; r < 5; r++) {
      A(box(), mat(0, 0.06 + r * 0.45, -0.16, 0, 0, 0, 0.92, 0.05, 0.34), '#3e2c1e', WD);
      if (r < 4)
        for (let i = 0; i < 9; i++) {
          const h = 0.22 + ((i * 7 + r * 3 + p.v) % 7) * 0.02;
          if ((i * 5 + r + p.v) % 7)
            A(
              box(),
              mat(-0.39 + i * 0.095, 0.09 + r * 0.45 + h / 2, -0.14, 0, 0, (i + r) % 5 === 0 ? 0.15 : 0, 0.075, h, 0.22),
              ['#5a2520', '#2c3a2c', '#28324a', '#5c4a2c', '#3a2a22'][(i + r * 2) % 5],
              [0, 0.7, 0, 0],
            );
        }
    }
  },
  bench(A) {
    A(box(), mat(0, 0.42, 0, 0, 0, 0, 1.9, 0.07, 0.32), '#3e2c1e', WD);
    A(box(), mat(0, 0.7, 0.17, 0.1, 0, 0, 1.9, 0.36, 0.05), '#3e2c1e', WD);
    for (const s of [-1, 1]) A(box(), mat(s * 0.82, 0.3, 0.03, 0, 0, 0, 0.07, 0.6, 0.36), '#33241a', WD);
  },
  altar(A, p, th) {
    A(box(), mat(0, 0.08, 0, 0, 0, 0, 2.2, 0.16, 1.1), stone[th], ST);
    A(box(), mat(0, 0.5, 0, 0, 0, 0, 1.6, 0.74, 0.7), stone[th], ST);
    A(box(), mat(0, 0.92, 0, 0, 0, 0, 1.85, 0.12, 0.86), '#8f897e', ST);
    A(box(), mat(0, 0.99, 0, 0, 0, 0, 0.5, 0.015, 0.9), '#6a2622', CL);
    A(box(), mat(0, 0.72, 0.44, 0, 0, 0, 0.5, 0.5, 0.012), '#6a2622', CL);
    for (const s of [-1, 1]) {
      A(cyl(1, 1.4, 8), mat(s * 0.7, 1.1, 0, 0, 0, 0, 0.035, 0.24, 0.035), '#b48a3c', BR);
      A(cyl(1, 1, 7), mat(s * 0.7, 1.28, 0, 0, 0, 0, 0.026, 0.14, 0.026), '#d8ccaa', [0, 0.5, 0.3, 0]);
      A(cone(5), mat(s * 0.7, 1.38, 0, 0, 0, 0, 0.013, 0.06, 0.013), '#ffcf7a', GL(6));
    }
    A(torus(0.08), mat(0, 1.4, -0.1, 0, 0, 0, 0.17), '#b48a3c', BR);
    A(cyl(1, 1, 6), mat(0, 1.14, -0.1, 0, 0, 0, 0.02, 0.32, 0.02), '#b48a3c', BR);
  },
  lectern(A) {
    A(box(), mat(0, 0.05, 0, 0, 0, 0, 0.5, 0.1, 0.45), '#33241a', WD);
    A(box(), mat(0, 0.55, 0, 0, 0, 0, 0.1, 1, 0.1), '#3e2c1e', WD);
    A(box(), mat(0, 1.08, 0.02, 0.45, 0, 0, 0.56, 0.05, 0.42), '#3e2c1e', WD);
    for (const s of [-1, 1]) A(box(), mat(s * 0.11, 1.13, 0.03, 0.45, 0, s * 0.12, 0.21, 0.035, 0.3), '#d6c79c', [0, 0.8, 0.14, 4]);
    A(cyl(1, 1, 7), mat(0.34, 1.15, -0.1, 0, 0, 0, 0.022, 0.16, 0.022), '#d8ccaa', [0, 0.5, 0.3, 0]);
    A(cone(5), mat(0.34, 1.26, -0.1, 0, 0, 0, 0.012, 0.055, 0.012), '#ffcf7a', GL(6));
  },
  mould(A) {
    A(box(), mat(0, 0.16, 0, 0, 0, 0, 0.96, 0.32, 0.96), '#3a3436', ST);
    A(cyl(1, 1, 16), mat(0, 0.325, 0, 0, 0, 0, 0.36, 0.02, 0.36), '#ff7a24', GL(1.8));
    A(torus(0.16), mat(0, 0.33, 0, 1.57, 0, 0, 0.39), '#4a4446', ST);
  },
  anvil(A) {
    A(cyl(1, 1.1, 10), mat(0, 0.22, 0, 0, 0, 0, 0.25, 0.44, 0.25), '#4b3622', WD);
    A(box(), mat(0, 0.5, 0, 0, 0, 0, 0.24, 0.14, 0.34), '#4a4c52', IR);
    A(box(), mat(0, 0.64, 0.02, 0, 0, 0, 0.2, 0.15, 0.58), '#6a6d74', IR);
    A(cone(8), mat(0, 0.66, 0.42, 1.57, 0, 0, 0.08, 0.28, 0.08), '#6a6d74', IR);
  },
  bellsmall(A) {
    bellShape(A, mat(0.0, 0.02, 0, 0.35, 0, 0.5, 0.42));
  },
  chains(A) {
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 9; i++)
        A(torus(0.25), mat(-0.15 + k * 0.3, 0.03, -0.3 + i * 0.075, 1.57, 0, i % 2 ? 0.6 : -0.4, 0.035), '#55565c', IR);
  },
  graveopen(A) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283;
      A(rock(i % 5), mat(Math.sin(a) * 0.42, 0.04, Math.cos(a) * 0.72, i, i, 0, 0.14, 0.1, 0.14), '#3d3228', ST);
    }
    A(box(), mat(0, 0.012, 0, 0, 0, 0, 0.66, 0.02, 1.25), '#080605', ST);
  },
  gravestone(A, p) {
    const h = 0.6 + (p.v % 4) * 0.1,
      c = ['#6e6c66', '#7b776c', '#5f6260'][p.v % 3];
    A(box(), mat(0, h / 2, 0, ((p.v % 5) - 2) * 0.05, 0, ((p.v % 3) - 1) * 0.07, 0.46, h, 0.11), c, ST);
    if (p.v % 2) A(cyl(1, 1, 14), mat(0, h, 0, 1.57, 0, 0, 0.23, 0.11, 0.23), c, ST);
    else {
      A(box(), mat(0, h + 0.12, 0, 0, 0, 0, 0.1, 0.4, 0.09), c, ST);
      A(box(), mat(0, h + 0.16, 0, 0, 0, 0, 0.32, 0.1, 0.09), c, ST);
    }
    A(box(), mat(0, 0.02, 0.5, 0, 0, 0, 0.55, 0.1, 0.95), '#38301f', ST);
  },
  tree(A, p) {
    const s = p.s || 1,
      c = '#2c241d',
      H = 3.4 * s;
    A(
      loft(
        [
          [-0.1, 0.3 * s, 0.28 * s],
          [0.4, 0.17 * s, 0.17 * s],
          [H * 0.5, 0.12 * s, 0.12 * s, 0.08, 0.05],
          [H, 0.04 * s, 0.04 * s, 0.02, 0.14],
        ],
        8,
      ),
      mat(),
      c,
      WD,
    );
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + p.v,
        y = H * (0.42 + i * 0.066),
        L = (1.5 - i * 0.1) * s;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, 0.85 + (i % 3) * 0.12, 'YXZ'));
      const m = new THREE.Matrix4().compose(new THREE.Vector3(0.05, y, 0.06), q, new THREE.Vector3(1, 1, 1));
      A(cyl(0.3, 1, 5), m.clone().multiply(mat(0, L / 2, 0, 0, 0, 0, 0.05 * s, L, 0.05 * s)), c, WD);
      for (let k = 0; k < 3; k++)
        A(
          cyl(0.2, 1, 4),
          m
            .clone()
            .multiply(mat(0, L * (0.5 + k * 0.2), 0, 0.8 * (k - 1), 0, k % 2 ? 0.7 : -0.7))
            .multiply(mat(0, L * 0.2, 0, 0, 0, 0, 0.02 * s, L * 0.42, 0.02 * s)),
          c,
          WD,
        );
    }
  },
  well(A) {
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 12; i++) {
        const a = ((i + r * 0.5) / 12) * 6.283;
        A(
          box(),
          mat(Math.sin(a) * 0.82, 0.13 + r * 0.24, Math.cos(a) * 0.82, 0, a, 0, 0.42, 0.23, 0.24),
          (i + r) % 3 ? '#6e6a63' : '#7c776c',
          ST,
        );
      }
    A(cyl(1, 1, 18), mat(0, 0.35, 0, 0, 0, 0, 0.72, 0.02, 0.72), '#04070a', [0, 0.1, 0, 0]);
    for (const s of [-1, 1]) A(box(), mat(s * 0.85, 1.25, 0, 0, 0, 0, 0.12, 1.5, 0.12), '#4b3622', WD);
    A(cyl(1, 1, 8), mat(0, 1.7, 0, 0, 0, 1.57, 0.06, 1.7, 0.06), '#4b3622', WD);
    for (const s of [-1, 1]) A(box(), mat(0, 2.15, s * 0.33, s * 0.75, 0, 0, 2.1, 0.06, 0.85), '#38302a', WD);
  },
  lamppost(A) {
    A(box(), mat(0, 1.1, 0, 0, 0, 0, 0.1, 2.2, 0.1), '#3c2c1e', WD);
    A(box(), mat(0.16, 2.1, 0, 0, 0, 0, 0.42, 0.07, 0.07), '#3c2c1e', WD);
    lampParts(A, mat(0.3, 1.8, 0));
  },
  woodpile(A) {
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 5 - r; i++)
        A(cyl(1, 1, 8), mat(-0.4 + i * 0.2 + r * 0.1, 0.1 + r * 0.17, 0, 1.57, 0, 0, 0.095, 0.85, 0.095), '#5a442c', WD);
  },
  innbed() {},
  abbeydoor() {},
};
function lampParts(A, m, c = '#ffc873') {
  const L = (g, mm, cc, mr) => A(g, m.clone().multiply(mm), cc, mr);
  L(box(), mat(0, 0, 0, 0, 0, 0, 0.15, 0.2, 0.15), c, GL(2.6));
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ])
    L(box(), mat(a * 0.085, 0, b * 0.085, 0, 0, 0, 0.02, 0.24, 0.02), '#2a2a2e', IR);
  L(cone(4), mat(0, 0.17, 0, 0, 0.785, 0, 0.15, 0.12, 0.15), '#2a2a2e', IR);
  L(box(), mat(0, -0.12, 0, 0, 0, 0, 0.2, 0.03, 0.2), '#2a2a2e', IR);
}
/** The outline of a bell: [height above the mouth, radius], both in radii of the mouth. */
const SIDE = [
  [0, 1],
  [0.06, 1],
  [0.1, 0.955],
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
  [1.45, 0.17],
];
export function bellShape(A, m, c = '#8f6a35', mr = [1, 0.38, 0, 0], side = SIDE, around = 56) {
  const P = side.map(([y, r]) => [y, r, r]);
  A(loft(P, around, false), m, c, mr);
  A(
    loft(
      P.map(([y, a, b]) => [y, a * 0.93, b * 0.93]),
      around,
      false,
    ).applyMatrix4(mat(0, 0, 0, 0, 0, 0, -1, 1, 1)),
    m,
    '#2a1f14',
    [0.8, 0.6, 0, 0],
  );
  for (const [y, r] of [
    [0.1, 0.98],
    [0.22, 0.87],
    [1.05, 0.58],
  ])
    A(torus(0.03), m.clone().multiply(mat(0, y, 0, 1.57, 0, 0, r)), '#a87f42', mr);
  A(torus(0.25), m.clone().multiply(mat(0, 1.58, 0, 0, 0, 0, 0.16)), c, mr);
}
/** The same outline without corners, for a bell that is seen from near. */
const ROUND = SIDE.slice(1)
  .flatMap(([b, s], i) => {
    const at = k => SIDE[Math.max(0, Math.min(SIDE.length - 1, k))],
      [a, r] = SIDE[i],
      rise = (k, l) => (at(l)[1] - at(k)[1]) / (at(l)[0] - at(k)[0]),
      // The lip has its edge, and everything above it is round.
      u = (i < 2 ? rise(i, i + 1) : rise(i - 1, i + 1)) * (b - a),
      v = (i < 1 ? rise(i, i + 1) : rise(i, i + 2)) * (b - a);
    return [0, 0.25, 0.5, 0.75].map(t => [
      a + (b - a) * t,
      r * (1 + 2 * t) * (1 - t) ** 2 + s * t * t * (3 - 2 * t) + u * t * (1 - t) ** 2 - v * t * t * (1 - t),
    ]);
  })
  .concat([SIDE.at(-1)]);
/** The ninth bell, the only one that has its number on its side. `yaw` is where the number looks. */
export function ninthBell(A, m, c, mr, yaw = 0, fine = 1) {
  bellShape(A, m, c, mr, ROUND, 112);
  A(numeral(ROUND, yaw, fine), m, c, mr);
}
/** Props that move, open or break get their own mesh; these return named part builders. */
export const DYN = {
  chest(A, p, part) {
    const b = {
      add: (g, m, c, mr, bone) => {
        if (bone === part) A(g, m, c, mr);
      },
    };
    chestParts(b, 0, 1, p);
  },
  barrel(A) {
    A(
      loft(
        [
          [0, 0.25, 0.25],
          [0.2, 0.31, 0.31],
          [0.42, 0.325, 0.325],
          [0.62, 0.31, 0.31],
          [0.84, 0.25, 0.25],
        ],
        14,
      ),
      mat(),
      '#5b422a',
      WD,
    );
    for (const [y, r] of [
      [0.1, 0.292],
      [0.3, 0.328],
      [0.55, 0.328],
      [0.74, 0.292],
    ])
      A(torus(0.06), mat(0, y, 0, 1.57, 0, 0, r), '#4a4a4e', IR);
  },
  // Red hoops, a red cross and a wick, so that it cannot be taken for an ordinary barrel.
  oil(A) {
    A(
      loft(
        [
          [0, 0.25, 0.25],
          [0.2, 0.31, 0.31],
          [0.42, 0.325, 0.325],
          [0.62, 0.31, 0.31],
          [0.84, 0.25, 0.25],
        ],
        14,
      ),
      mat(),
      '#3a2016',
      WD,
    );
    for (const [y, r] of [
      [0.1, 0.292],
      [0.3, 0.328],
      [0.55, 0.328],
      [0.74, 0.292],
    ])
      A(torus(0.07), mat(0, y, 0, 1.57, 0, 0, r), '#c8301a', GL(0.5));
    for (let i = 0; i < 4; i++) {
      const q = i * 1.5708 + 0.785;
      for (const s of [-1, 1])
        A(box(), mat(Math.sin(q) * 0.325, 0.425, Math.cos(q) * 0.325, 0, q, s * 0.785, 0.05, 0.24, 0.02), '#ff7a30', GL(0.9));
    }
    A(cyl(1, 1, 6), mat(0, 0.9, 0, 0.2, 0, 0, 0.02, 0.16, 0.02), '#d8c8a0', GL(0.6));
  },
  crate(A) {
    A(box(), mat(0, 0.33, 0, 0, 0, 0, 0.62, 0.62, 0.62), '#5e4830', WD);
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        A(box(), mat(s * 0.3, 0.33, t * 0.3, 0, 0, 0, 0.08, 0.68, 0.08), '#48351f', WD);
        A(box(), mat(0, 0.33 + s * 0.3, t * 0.32, 0, 0, 0, 0.66, 0.08, 0.04), '#48351f', WD);
        A(box(), mat(t * 0.32, 0.33 + s * 0.3, 0, 0, 0, 0, 0.04, 0.08, 0.66), '#48351f', WD);
      }
  },
  urn(A) {
    A(
      loft(
        [
          [0, 0.12, 0.12],
          [0.05, 0.13, 0.13],
          [0.25, 0.23, 0.23],
          [0.42, 0.22, 0.22],
          [0.55, 0.11, 0.11],
          [0.6, 0.1, 0.1],
          [0.66, 0.14, 0.14],
        ],
        14,
        false,
      ),
      mat(),
      '#7a5b42',
      [0, 0.6, 0, 3],
    );
    A(cyl(1, 1, 12), mat(0, 0.6, 0, 0, 0, 0, 0.1, 0.01, 0.1), '#0a0806', ST);
    A(torus(0.06), mat(0, 0.36, 0, 1.57, 0, 0, 0.235), '#3a2a20', ST);
  },
  sarcophagus(A, p, part, th) {
    const c = stone[th];
    if (part) {
      A(box(), mat(0, 0.8, 0, 0, 0, 0, 0.95, 0.14, 1.95), '#8b857a', ST);
      A(
        loft(
          [
            [-0.7, 0.09, 0.06],
            [-0.4, 0.16, 0.1],
            [0.15, 0.2, 0.13],
            [0.4, 0.22, 0.13],
            [0.55, 0.07, 0.08],
            [0.6, 0.08, 0.1],
            [0.76, 0.09, 0.1],
            [0.82, 0.03, 0.04],
          ],
          10,
        ),
        mat(0, 0.88, 0, -1.57, 0, 0),
        '#8b857a',
        ST,
      );
      A(box(), mat(0, 1.0, 0.1, 0, 0, 0, 0.05, 0.04, 0.8), '#8b857a', ST);
    } else {
      A(box(), mat(0, 0.07, 0, 0, 0, 0, 1.0, 0.14, 2.0), c, ST);
      for (const s of [-1, 1]) {
        A(box(), mat(s * 0.38, 0.43, 0, 0, 0, 0, 0.12, 0.62, 1.8), c, ST);
        A(box(), mat(0, 0.43, s * 0.86, 0, 0, 0, 0.8, 0.62, 0.12), c, ST);
        for (let i = 0; i < 4; i++) A(box(), mat(s * 0.45, 0.43, -0.63 + i * 0.42, 0, 0, 0, 0.04, 0.4, 0.26), '#8b857a', ST);
      }
      A(box(), mat(0, 0.2, 0, 0, 0, 0, 0.7, 0.05, 1.7), '#0d0a08', ST);
    }
  },
  reliquary(A, p, part) {
    if (!part) {
      A(box(), mat(0, 0.35, 0, 0, 0, 0, 0.6, 0.7, 0.6), '#6b655c', ST);
      A(box(), mat(0, 0.73, 0, 0, 0, 0, 0.72, 0.08, 0.72), '#837c70', ST);
    } else {
      A(box(), mat(0, 0.84, 0, 0, 0.3, 0, 0.26, 0.05, 0.34), '#c9b98a', [0, 0.8, 0.35, 4]);
      A(torus(0.06), mat(0, 0.79, 0, 1.57, 0, 0, 0.27), '#b48a3c', BR);
    }
  },
  ore(A, p, part) {
    if (!part) for (let i = 0; i < 6; i++) A(rock(i % 5), mat(Math.sin(i) * 0.25, 0.15, Math.cos(i) * 0.25, i, i, i, 0.25), '#4a4650', ST);
    else
      for (let i = 0; i < 5; i++)
        A(rock(i), mat(Math.sin(i * 2) * 0.13, 0.38 + i * 0.06, Math.cos(i * 2) * 0.13, i, i, 0, 0.13), '#5a7fa8', [0.8, 0.3, 0.7, 0]);
  },
  lantern(A, p, part) {
    if (!part) {
      A(cyl(1, 1.2, 8), mat(0, 0.08, 0, 0, 0, 0, 0.3, 0.16, 0.3), '#6b655c', ST);
      A(cyl(1, 1, 8), mat(0, 0.75, 0, 0, 0, 0, 0.11, 1.3, 0.11), '#6b655c', ST);
      A(cyl(1.3, 1, 8), mat(0, 1.45, 0, 0, 0, 0, 0.2, 0.12, 0.2), '#6b655c', ST);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57 + 0.785;
        A(cyl(1, 1, 5), mat(Math.sin(a) * 0.16, 1.68, Math.cos(a) * 0.16, 0, 0, 0, 0.018, 0.38, 0.018), '#3c3a3e', IR);
      }
      A(cone(8), mat(0, 2.0, 0, 0, 0, 0, 0.29, 0.28, 0.29), '#57524b', ST);
    } else A(sph(10, 8), mat(0, 1.66, 0, 0, 0, 0, 0.1, 0.13, 0.1), '#8fd0ff', GL(3.2));
  },
  bell(A) {
    // The camera looks north-west, and so the number looks south-east.
    ninthBell(A, mat(0, 6.1, 0, 0, 0, 0, 2.3), '#75603c', [1, 0.42, 0.04, 0], Math.PI / 4, 0.5);
    A(cyl(1, 1, 8), mat(0, 12, 0, 0, 0, 0, 0.16, 5, 0.16), '#3a3a40', IR);
    A(cyl(1, 1, 8), mat(0, 7.3, 0, 0, 0, 0, 0.08, 2.6, 0.08), '#3a3a40', IR);
    A(sph(12, 9), mat(0, 6.0, 0, 0, 0, 0, 0.34, 0.42, 0.34), '#5a4a30', [1, 0.5, 0, 0]);
  },
  door(A, p) {
    A(box(), mat(0.48, 1.05, 0, 0, 0, 0, 0.94, 2.1, 0.1), '#4a3422', WD);
    for (let i = 0; i < 4; i++) A(box(), mat(0.14 + i * 0.23, 1.05, 0.052, 0, 0, 0, 0.012, 2.08, 0.01), '#1c130c', WD);
    for (const y of [0.35, 1.05, 1.75])
      for (const s of [-1, 1]) A(box(), mat(0.46, y, s * 0.056, 0, 0, 0, 0.86, 0.09, 0.02), '#46464c', IR);
    for (const s of [-1, 1]) A(torus(0.22), mat(0.82, 1.0, s * 0.08, 0, 0, 0, 0.065), '#6a6a70', IR);
  },
  gate(A) {
    A(box(), mat(0, 0.02, 0, 0, 0, 0, 3.0, 0.1, 0.16), '#8f6a35', BR);
    for (let i = 0; i < 11; i++) A(cyl(1, 1, 6), mat(-1.4 + i * 0.28, 0.06, -0.85, 1.57, 0, 0, 0.035, 1.8, 0.035), '#8f6a35', BR);
    for (const z of [-0.2, -0.8, -1.4]) A(box(), mat(0, 0.06, z, 0, 0, 0, 3.0, 0.07, 0.08), '#8f6a35', BR);
    A(box(), mat(0, 0.13, -0.8, 0, 0, 0, 0.3, 0.1, 0.4), '#5a4a2a', BR);
  },
};
export { stone };
export function buildInto(b, fn, m, ...a) {
  fn((g, mm, c, mr) => b.add(g, m.clone().multiply(mm || mat()), c, mr), ...a);
}

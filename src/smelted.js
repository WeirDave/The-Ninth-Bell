// Those of the Foundry who came from the pixel version: the men who work there, living and dead, and what the furnaces have made by themselves.
// Each is a figure of figure.js with whatever makes it itself, except for the two that are only slag and fire. `T` is the same as in risen.js.
import { mat, box, sph, cyl, cone, torus, rock } from './builder.js';
import { tube } from './sculpt.js';
import { METAL } from './figure.js';

const { sin, cos, PI } = Math;
const mWood = [0, 0.78, 0, 8],
  mIron = [0.9, 0.5, 0, 12],
  mBrass = [1, 0.35, 0, 0],
  mCloth = [0, 0.95, 0, 4],
  mSlag = [0, 0.92, 0, 13],
  mFire = [0, 0.5, 1.5, 0],
  mCore = [0, 0.5, 2.6, 0];
const LAVA = '#ff5a12',
  CORE = '#ffb040',
  IRON = '#6a6e76',
  WOOD = '#5a3c22';
/** The bones that things hang from. */
const HIPS = 1,
  CHEST = 3,
  HEAD = 5,
  RIGHT = 8,
  LEFT = 11;
/** Where the hands are, before anybody moves. */
const R = [-0.29, 0.86, 0.06],
  L = [0.29, 0.86, 0.06];
/** A flame that stands on (x, y, z). */
const flame = (b, x, y, z, s, bone) => {
  b.add(sph(8, 6), mat(x, y + s * 0.5, z, 0, 0, 0, s * 0.42, s * 0.7, s * 0.42), '#ff8a2a', mCore, bone);
  b.add(cone(7), mat(x, y + s * 1.35, z, 0, 0, 0, s * 0.3, s * 1.1, s * 0.3), '#ffd070', [0, 0.5, 3.2, 0], bone);
};
/** A chain from point to point, with every second link turned. */
const chain = (b, P, bone, r = 0.026) => {
  for (let i = 0; i < P.length; i++) {
    const [x, y, z] = P[i],
      q = P[i + 1] || P[i - 1];
    b.add(torus(0.3), mat(x, y, z, 0, (i % 2) * 1.57, Math.atan2(q[0] - x, y - q[1]) || 0, r, r * 1.35, r), IRON, mIron, bone);
  }
};
/** Something made of lumps of slag with the fire showing between them. `small` is what climbs out of a larger one. */
function lumps(b, small) {
  const c = '#352c2e',
    lump = (seed, x, y, z, rx, ry, rz, bone) => b.add(rock(seed), mat(x, y, z, seed, seed * 1.7, seed * 0.6, rx, ry, rz), c, mSlag, bone),
    glow = (x, y, z, rx, ry, rz, bone, col = LAVA, m = mFire) => b.add(sph(10, 8), mat(x, y, z, 0, 0, 0, rx, ry, rz), col, m, bone);
  // The fire is a figure of its own inside, and the slag lies over it in pieces.
  glow(0, 1.2, 0, 0.225, 0.27, 0.17, CHEST);
  glow(0, 0.93, 0, 0.19, 0.12, 0.14, HIPS);
  for (const [s, x, y, z, r] of [
    [1, -0.13, 1.36, 0.06, 0.155],
    [2, 0.14, 1.35, 0.05, 0.16],
    [3, -0.15, 1.14, 0.08, 0.13],
    [4, 0.16, 1.12, 0.07, 0.135],
    [5, 0.0, 1.32, -0.11, 0.19],
    [6, 0.0, 1.08, -0.1, 0.17],
    [7, -0.23, 1.2, -0.03, 0.12],
    [8, 0.23, 1.2, -0.03, 0.12],
  ])
    lump(s, x, y, z, r, r * 0.92, r * 0.9, CHEST);
  for (const [s, x, z] of [
    [9, -0.11, 0.05],
    [10, 0.11, 0.05],
    [11, 0, -0.08],
  ])
    lump(s, x, 0.92, z, 0.13, 0.1, 0.12, HIPS);
  for (const s of [-1, 1]) {
    const [up, low, hand] = s < 0 ? [6, 7, RIGHT] : [9, 10, LEFT],
      [thigh, shin, foot] = s < 0 ? [12, 13, 14] : [15, 16, 17];
    glow(s * 0.27, 1.22, 0, 0.07, 0.19, 0.07, up);
    lump(12 + s, s * 0.28, 1.4, 0, 0.155, 0.14, 0.15, up);
    lump(15 + s, s * 0.28, 1.2, 0.01, 0.11, 0.1, 0.11, up);
    glow(s * 0.28, 0.98, 0.02, 0.075, 0.15, 0.075, low);
    lump(18 + s, s * 0.29, 1.03, 0.01, 0.12, 0.085, 0.12, low);
    lump(21 + s, s * 0.29, 0.9, 0.03, 0.125, 0.075, 0.125, low);
    lump(24 + s, s * 0.29, 0.79, 0.05, 0.13, 0.12, 0.13, hand);
    glow(s * 0.11, 0.7, 0, 0.09, 0.2, 0.09, thigh);
    lump(27 + s, s * 0.12, 0.78, 0.01, 0.125, 0.11, 0.125, thigh);
    lump(30 + s, s * 0.12, 0.6, 0.02, 0.115, 0.09, 0.115, thigh);
    glow(s * 0.12, 0.34, 0, 0.08, 0.18, 0.08, shin);
    lump(33 + s, s * 0.12, 0.4, 0.01, 0.12, 0.09, 0.12, shin);
    lump(36 + s, s * 0.12, 0.22, 0.01, 0.125, 0.09, 0.125, shin);
    lump(39 + s, s * 0.13, 0.07, 0.05, 0.13, 0.075, 0.17, foot);
  }
  // The head is a lump as well, with two holes and a mouth.
  const h = small ? 1.35 : 1.1,
    y = 1.6 + 0.05 * h;
  lump(42, 0, y, -0.015, 0.145 * h, 0.13 * h, 0.13 * h, HEAD);
  for (const s of [-1, 1]) glow(s * 0.055 * h, y + 0.025, 0.115 * h, 0.032 * h, 0.022 * h, 0.022, HEAD, CORE, mCore);
  glow(0, y - 0.055 * h, 0.115 * h, 0.07 * h, 0.018 * h, 0.022, HEAD, CORE, mCore);
  if (small)
    for (const [x, z, s] of [
      [0, 0, 0.2],
      [-0.09, 0.02, 0.13],
      [0.09, -0.01, 0.14],
      [0.02, -0.1, 0.12],
    ])
      flame(b, x, y + 0.1, z, s, HEAD);
  else {
    flame(b, -0.24, 1.48, -0.04, 0.09, 6);
    flame(b, 0.26, 1.48, -0.05, 0.07, 9);
  }
}

export const smelted = ({ figure, weapon, paw }) => {
  const kit = { weapon, paw };
  return {
    /** He feeds the furnaces, and throws what is on his shovel. */
    stoker: (b, o) => {
      figure(
        b,
        {
          ...o,
          sex: 'm',
          armor: 'none',
          bulk: 1.28,
          apron: 1,
          cloth: '#4a3a30',
          cloth2: '#2c2420',
          noGear: 1,
          skin: '#96664a',
          hair: '#2a1c16',
          bald: 1,
          beard: 0.7,
          glove: '#3a271a',
          face: { age: 0.9, brow: 1.4, jaw: 1, nose: 1, stubble: 1 },
        },
        kit,
      );
      const [x, y, z] = R;
      b.add(cyl(1, 1, 9), mat(x, y + 0.2, z, 0, 0, 0, 0.02, 1.04, 0.02), WOOD, mWood, RIGHT);
      b.add(box(), mat(x, y - 0.33, z, 0, 0, 0, 0.14, 0.03, 0.03), WOOD, mWood, RIGHT);
      b.add(box(), mat(x, y + 0.86, z, 0, 0, 0, 0.25, 0.32, 0.018), '#4a4c52', mIron, RIGHT);
      for (const q of [-1, 1]) b.add(box(), mat(x + q * 0.125, y + 0.86, z + 0.03, 0, 0, 0, 0.016, 0.32, 0.07), '#4a4c52', mIron, RIGHT);
      for (let i = 0; i < 9; i++)
        b.add(
          rock(i),
          mat(x - 0.07 + (i % 3) * 0.07, y + 0.76 + ((i / 3) | 0) * 0.09, z + 0.045, i, i, 0, 0.047),
          i % 3 === 1 ? '#2a2020' : i % 2 ? LAVA : CORE,
          i % 3 === 1 ? mSlag : mCore,
          RIGHT,
        );
      flame(b, x, y + 0.98, z + 0.04, 0.1, RIGHT);
    },
    /** The water of the lower galleries took him, and has given him back. */
    miner: (b, o) => {
      figure(
        b,
        {
          ...o,
          armor: 'leather',
          cloth: '#3c4850',
          cloth2: '#2c363e',
          noGear: 1,
          claws: 1,
          bald: 1,
          skin: '#5f8a8c',
          eye: '#d8ffff',
          face: { gaunt: 1.1, rot: 1.2, age: 1.2, stubble: 0 },
        },
        kit,
      );
      b.add(sph(18, 10), mat(0, 1.715, -0.005, -0.08, 0, 0, 0.118, 0.1, 0.132), '#a8803a', mBrass, HEAD);
      b.add(cyl(1, 1, 22), mat(0, 1.7, 0, -0.08, 0, 0, 0.155, 0.012, 0.17), '#a8803a', mBrass, HEAD);
      b.add(cyl(1, 1, 12), mat(0, 1.745, 0.13, PI / 2, 0, 0, 0.036, 0.04, 0.036), '#5a4a2c', mBrass, HEAD);
      b.add(sph(10, 8), mat(0, 1.745, 0.152, 0, 0, 0, 0.029), '#ffe8a0', mCore, HEAD);
      // What grows down there hangs from him.
      for (let i = 0; i < 9; i++) {
        const a = i * 0.72 + 0.2,
          y = 1.44 - (i % 3) * 0.05,
          l = 0.2 + ((i * 5) % 4) * 0.07;
        b.add(
          tube(
            Array.from({ length: 6 }, (_, j) => [sin(a) * (0.2 + 0.012 * sin(j * 2 + i)), y - (j / 5) * l, cos(a) * 0.155]),
            t => 0.013 * (1 - t * 0.8),
            5,
          ),
          null,
          i % 2 ? '#3f6a40' : '#2f5438',
          mCloth,
          CHEST,
        );
      }
      const [x, y, z] = R;
      b.add(cyl(1, 1, 8), mat(x, y + 0.18, z, 0, 0, 0, 0.018, 0.92, 0.018), WOOD, mWood, RIGHT);
      b.add(
        tube(
          Array.from({ length: 11 }, (_, i) => {
            const a = (i / 10 - 0.5) * 2;
            return [x, y + 0.62 - a * a * 0.13, z + a * 0.31];
          }),
          t => 0.026 * (1 - Math.abs(2 * t - 1) ** 2.4) + 0.003,
          7,
        ),
        null,
        IRON,
        mIron,
        RIGHT,
      );
    },
    /** A furnace that has been taught to walk. There is somebody inside, or there was. */
    iron: (b, o) => {
      figure(
        b,
        {
          ...o,
          armor: 'plate',
          helm: 'greathelm',
          bulk: 1.62,
          recol: { [METAL.STEEL]: '#6c727c', [METAL.DARK]: '#33363e', [METAL.MAILC]: '#3c4048', [METAL.BRASS]: '#a8803a' },
          cloth: '#24201e',
          cloth2: '#1a1716',
          noGear: 1,
          glove: '#33363e',
          skin: '#0c0a0a',
          eye: '#ffb040',
        },
        kit,
      );
      // The door of the fire is in his chest.
      b.add(box(), mat(0, 1.23, 0.235, -0.04, 0, 0, 0.27, 0.23, 0.05), '#2a2c32', mIron, CHEST);
      b.add(box(), mat(0, 1.225, 0.256, -0.04, 0, 0, 0.21, 0.165, 0.025), LAVA, mCore, CHEST);
      for (let i = -2; i <= 2; i++) b.add(box(), mat(i * 0.045, 1.225, 0.272, -0.04, 0, 0, 0.012, 0.18, 0.014), '#33363e', mIron, CHEST);
      for (const s of [-1, 1])
        for (const q of [-1, 1]) b.add(sph(7, 5), mat(s * 0.118, 1.23 + q * 0.095, 0.262, 0, 0, 0, 0.014), '#a8803a', mBrass, CHEST);
      // And the chimney on his back.
      b.add(cyl(1, 1.1, 12), mat(-0.13, 1.6, -0.2, 0.08, 0, 0.05, 0.06, 0.42, 0.06), '#33363e', mIron, CHEST);
      b.add(torus(0.2), mat(-0.14, 1.8, -0.215, PI / 2, 0, 0, 0.066, 0.066, 0.09), '#a8803a', mBrass, CHEST);
      flame(b, -0.14, 1.79, -0.215, 0.11, CHEST);
      for (const [s, u] of [
        [-1, RIGHT],
        [1, LEFT],
      ]) {
        b.add(box(), mat(s * 0.36, 0.83, 0.04, 0, 0, 0, 0.17, 0.17, 0.18), '#5c626c', mIron, u);
        b.add(box(), mat(s * 0.36, 0.9, 0.04, 0, 0, 0, 0.185, 0.035, 0.195), '#a8803a', mBrass, u);
      }
    },
    /** What was left over from the bell, and did not want to be thrown away. */
    slag: b => lumps(b, 0),
    cinder: b => lumps(b, 1),
    /** He strikes what the others hold. */
    hammerman: (b, o) => {
      figure(
        b,
        {
          ...o,
          sex: 'm',
          armor: 'none',
          bulk: 1.38,
          apron: 1,
          cloth: '#5a4034',
          cloth2: '#33251f',
          noGear: 1,
          skin: '#8e6248',
          hair: '#a8a49c',
          beard: 1.5,
          bald: 1,
          glove: '#3a271a',
          face: { age: 1.4, brow: 1.3, jaw: 0.8, nose: 1.1, stubble: 0 },
        },
        kit,
      );
      // A red cloth is tied round his head.
      b.add(sph(18, 10), mat(0, 1.705, -0.012, -0.12, 0, 0, 0.108, 0.082, 0.122), '#7c2a26', mCloth, HEAD);
      b.add(torus(0.13), mat(0, 1.685, -0.01, PI / 2 - 0.12, 0, 0, 0.108, 0.122, 0.09), '#5e1e1c', mCloth, HEAD);
      for (const q of [-0.03, 0.03]) b.add(box(), mat(q, 1.6, -0.15, 0.25, 0, q * 8, 0.035, 0.15, 0.01), '#7c2a26', mCloth, HEAD);
      const [x, y, z] = R;
      b.add(cyl(1, 1, 9), mat(x, y + 0.24, z, 0, 0, 0, 0.023, 1.12, 0.023), WOOD, mWood, RIGHT);
      b.add(box(), mat(x, y + 0.78, z, 0, 0, 0, 0.17, 0.18, 0.34), '#5c626c', mIron, RIGHT);
      for (const q of [-1, 1]) b.add(box(), mat(x, y + 0.78, z + q * 0.16, 0, 0, 0, 0.19, 0.2, 0.05), '#a8803a', mBrass, RIGHT);
    },
    /** One of those who worked the hoists. He has kept his chain, and lost the rest. */
    chainman: (b, o) => {
      figure(
        b,
        {
          ...o,
          armor: 'leather',
          bulk: 1.14,
          cloth: '#4a4038',
          cloth2: '#2c2420',
          noGear: 1,
          claws: 1,
          bald: 1,
          skin: '#75806a',
          eye: '#ff9a4a',
          face: { gaunt: 1.5, rot: 1.6, age: 1.4, stubble: 0 },
        },
        kit,
      );
      b.add(cyl(0.78, 1, 18), mat(0, 1.735, -0.005, -0.06, 0, 0, 0.115, 0.09, 0.128), '#5a4334', mIron, HEAD);
      b.add(cyl(1, 1, 18), mat(0, 1.695, 0, -0.06, 0, 0, 0.122, 0.02, 0.136), '#3c2c22', mIron, HEAD);
      for (const s of [-1, 1])
        for (const f of [-1, 1])
          chain(
            b,
            Array.from({ length: 9 }, (_, i) => {
              const t = i / 8,
                x = s * (0.17 - 0.32 * t);
              return [x, 1.44 - 0.42 * t, f * (0.185 + 0.025 * sin(t * PI) - 0.06 * Math.abs(x))];
            }),
            CHEST,
          );
      const [x, y, z] = R,
        drop = Array.from({ length: 10 }, (_, i) => [x + sin(i * 0.8) * 0.018, y + 0.05 - i * 0.052, z + 0.03]);
      chain(b, drop, RIGHT, 0.024);
      const e = drop.at(-1);
      b.add(
        tube(
          Array.from({ length: 10 }, (_, i) => {
            const a = (i / 9) * 4.2 - 1.57;
            return [e[0], e[1] - 0.1 + cos(a + 1.57) * 0.075, e[2] + sin(a + 1.57) * 0.075];
          }),
          t => 0.017 * (1 - t * 0.85) + 0.002,
          7,
        ),
        null,
        IRON,
        mIron,
        RIGHT,
      );
      chain(
        b,
        Array.from({ length: 6 }, (_, i) => [L[0] + cos(i) * 0.05, L[1] + 0.02 + sin(i * 1.05) * 0.05, L[2] + 0.02]),
        LEFT,
        0.024,
      );
    },
  };
};

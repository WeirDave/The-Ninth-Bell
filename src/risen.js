// The dead of the Ossuary who came from the pixel version, and the Sexton who wakes them. Each is a figure of figure.js with whatever makes it itself.
// `T` has what models.js uses for its own: the figure, weapons, hands and a skeleton.
import { mat, box, sph, cyl, cone, torus, loft } from './builder.js';
import { tube } from './sculpt.js';
import { skull } from './beast.js';

const { sin, cos, PI } = Math;
const mWax = [0, 0.38, 0, 13],
  mIce = [0, 0.12, 0.25, 0],
  mBone = [0, 0.7, 0, 13],
  mWood = [0, 0.78, 0, 8],
  mCloth = [0, 0.95, 0, 4],
  mIron = [0.9, 0.5, 0, 12],
  mGold = [1, 0.35, 0, 0];
/** The bones that things hang from. */
const HIPS = 1,
  CHEST = 3,
  HEAD = 5,
  RIGHT = 8,
  LEFT = 11;
/** A flame that stands on (x, y, z). */
const flame = (b, x, y, z, s, bone) => {
  b.add(sph(8, 6), mat(x, y + s * 0.5, z, 0, 0, 0, s * 0.42, s * 0.7, s * 0.42), '#ff9a30', [0, 0.5, 2.6, 0], bone);
  b.add(cone(7), mat(x, y + s * 1.35, z, 0, 0, 0, s * 0.3, s * 1.1, s * 0.3), '#ffd070', [0, 0.5, 3.2, 0], bone);
};

export const risen = ({ figure, weapon, paw, skeleton }) => {
  const kit = { weapon, paw };
  return {
    /** One of the choir, in a white surplice over red, with the hymn book open in his hand. */
    chorister: (b, o) => {
      figure(
        b,
        {
          ...o,
          armor: 'robe',
          plain: 1,
          cloth: '#7c776a',
          cloth2: '#6a1f22',
          rope: '#6a1f22',
          noGear: 1,
          skin: '#7d8a70',
          hair: '#5a3c26',
          eye: '#e8f0c0',
          face: { gaunt: 1.3, rot: 0.8, age: 0.4, stubble: 0, jaw: 0.6 },
        },
        kit,
      );
      b.add(torus(0.22), mat(0, 1.42, 0.0, PI / 2, 0, 0, 0.115, 0.11, 0.16), '#7a2428', mCloth, CHEST);
      for (const s of [-1, 1]) {
        const m = mat(0.27 + s * 0.075, 0.9, 0.12, -0.5, 0, s * 0.18, 0.15, 0.2, 0.012);
        b.add(box(), m, '#5a1c20', mCloth, LEFT);
        b.add(box(), m.clone().multiply(mat(0, 0, 0.9, 0, 0, 0, 0.9, 0.92, 1)), '#d8cfb0', mCloth, LEFT);
      }
    },
    /** A brother who froze at his prayers. The ice has never left him. */
    frost: (b, o) => {
      figure(
        b,
        {
          ...o,
          armor: 'robe',
          hood: 1,
          plain: 1,
          cloth: '#4a6a7e',
          cloth2: '#33506a',
          rope: '#c8e4f0',
          noGear: 1,
          claws: 1,
          skin: '#5c7f92',
          eye: '#c8f4ff',
          face: { gaunt: 1.5, rot: 0.5, age: 1.4, stubble: 0 },
        },
        kit,
      );
      for (const [x, y, z, a, l, u] of [
        [-0.2, 1.46, 0, 0.45, 0.24, CHEST],
        [-0.14, 1.48, -0.08, 0.2, 0.3, CHEST],
        [0.2, 1.46, 0, -0.45, 0.26, CHEST],
        [0.13, 1.48, -0.08, -0.15, 0.2, CHEST],
        [0, 1.44, -0.14, 0, 0.27, CHEST],
      ])
        b.add(cone(5), mat(x, y + l / 2, z, z * 3, 0, a, 0.035, l, 0.035), '#cdeaf6', mIce, u);
      for (const [s, u] of [
        [-1, RIGHT],
        [1, LEFT],
      ])
        for (const d of [-0.03, 0.02]) b.add(cone(5), mat(s * 0.27 + d, 0.74, 0.02, PI, 0, 0, 0.016, 0.16, 0.016), '#e0f6ff', mIce, u);
    },
    /** He was dipped like a candle, and he burns like one. */
    tallow: (b, o) => {
      figure(
        b,
        {
          ...o,
          armor: 'robe',
          bulk: 1.16,
          plain: 1,
          cloth: '#8c7a48',
          cloth2: '#7a6636',
          rope: '#b9a468',
          noGear: 1,
          claws: 1,
          bald: 1,
          skin: '#96844e',
          eye: '#ff7a30',
          face: { gaunt: 0.3, rot: 1.8, age: 1.8, stubble: 0, jaw: 0.6 },
        },
        kit,
      );
      const wax = '#a08e58';
      b.add(
        loft(
          [
            [1.6, 0.105, 0.115, 0, 0],
            [1.68, 0.085, 0.09, 0, 0],
            [1.75, 0.05, 0.05, 0, 0],
            [1.8, 0.03, 0.03, 0, 0],
          ],
          12,
        ),
        null,
        wax,
        mWax,
        HEAD,
      );
      flame(b, 0, 1.8, 0, 0.1, HEAD);
      // It runs down him, and hangs in drops where it has set.
      const run = (x, z, y0, l, r, u) => {
        b.add(cyl(1, 1.25, 7), mat(x, y0 - l / 2, z, 0, 0, 0, r, l, r), wax, mWax, u);
        b.add(sph(8, 6), mat(x, y0 - l, z, 0, 0, 0, r * 1.7, r * 2.1, r * 1.7), wax, mWax, u);
      };
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * PI * 2 + 0.3;
        run(cos(a) * 0.1, sin(a) * 0.105, 1.66, 0.07 + 0.05 * ((i * 5) % 4), 0.013, HEAD);
      }
      for (let i = 0; i < 15; i++) {
        const a = (i / 15) * PI * 2;
        run(cos(a) * 0.24, sin(a) * 0.175 + 0.01, 1.38, 0.14 + 0.08 * ((i * 7) % 5), 0.021, CHEST);
      }
      for (const [x, y, h] of [
        [-0.2, 1.43, 0.13],
        [0.21, 1.42, 0.1],
      ]) {
        b.add(cyl(0.9, 1.1, 9), mat(x, y + h / 2, 0, 0, 0, 0, 0.036, h, 0.036), '#b0a070', mWax, CHEST);
        flame(b, x, y + h, 0, 0.055, CHEST);
      }
    },
    /** The living man who digs the graves, and has begun to ring for those inside them. */
    sexton: (b, o) => {
      figure(
        b,
        {
          ...o,
          armor: 'robe',
          plain: 1,
          cloth: '#3f3226',
          cloth2: '#241b14',
          rope: '#8a6a30',
          cloak: '#2a221c',
          fur: '#241d18',
          noGear: 1,
          skin: '#a07a62',
          hair: '#a8a49a',
          beard: 1.7,
          face: { age: 1.6, nose: 1, gaunt: 0.6, brow: 1.1, stubble: 0 },
        },
        kit,
      );
      b.add(cyl(1, 1, 22), mat(0, 1.7, -0.005, -0.08, 0, 0, 0.215, 0.014, 0.225), '#2c211a', mCloth, HEAD);
      b.add(cyl(0.82, 1, 18), mat(0, 1.765, -0.01, -0.08, 0, 0, 0.12, 0.13, 0.13), '#33271e', mCloth, HEAD);
      b.add(cyl(0.98, 1, 18), mat(0, 1.722, -0.008, -0.08, 0, 0, 0.122, 0.03, 0.132), '#7a2420', mCloth, HEAD);
      const H = [0.29, 0.86, 0.06];
      b.add(cyl(1, 1, 8), mat(H[0], H[1] + 0.02, H[2], 0, 0, 0, 0.018, 0.16, 0.018), '#5a3c22', mWood, LEFT);
      b.add(
        loft(
          [
            [H[1] - 0.26, 0.1, 0.1, H[0], H[2]],
            [H[1] - 0.22, 0.078, 0.078, H[0], H[2]],
            [H[1] - 0.12, 0.056, 0.056, H[0], H[2]],
            [H[1] - 0.07, 0.03, 0.03, H[0], H[2]],
          ],
          18,
        ),
        null,
        '#b48a3c',
        mGold,
        LEFT,
      );
      b.add(sph(8, 6), mat(H[0], H[1] - 0.265, H[2], 0, 0, 0, 0.024), '#6a4f24', mGold, LEFT);
      // The spade is on his back.
      b.add(cyl(1, 1, 8), mat(0, 1.05, -0.22, 0, 0, 0.5, 0.017, 1.15, 0.017), '#5a3c22', mWood, CHEST);
      b.add(box(), mat(0.33, 0.45, -0.22, 0, 0, 0.5, 0.19, 0.25, 0.016), '#6a6e76', mIron, CHEST);
      b.add(box(), mat(-0.27, 1.55, -0.22, 0, 0, 0.5, 0.13, 0.03, 0.03), '#5a3c22', mWood, CHEST);
    },
    /** As many of the dead as it took. */
    heap: (b, o) => {
      skeleton(b, { ...o, wpn: null, claws: 1 });
      const c = '#a89a78',
        long = (P, r, u) =>
          b.add(
            tube(P, t => r * (1 + 0.55 * Math.abs(2 * t - 1) ** 5), 7),
            null,
            c,
            mBone,
            u,
          );
      for (const s of [-1, 1]) {
        const arm = s < 0 ? [6, 7] : [9, 10],
          leg = s < 0 ? [12, 13] : [15, 16],
          x = s * 0.235;
        b.add(skull(), mat(s * 0.2, 1.35, 0.0, 0, s * 0.5, -s * 0.2, 1.05), c, mBone, CHEST);
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * PI * 2 + 0.4,
            dx = cos(a) * 0.043,
            dz = sin(a) * 0.043;
          long(
            [
              [x + dx, 1.36, dz],
              [x + s * 0.02 + dx, 1.1, dz],
            ],
            0.021,
            arm[0],
          );
          long(
            [
              [s * 0.26 + dx, 1.08, dz],
              [s * 0.27 + dx, 0.87, dz],
            ],
            0.019,
            arm[1],
          );
          long(
            [
              [s * 0.1 + dx * 1.2, 0.9, dz * 1.2],
              [s * 0.105 + dx * 1.2, 0.54, dz * 1.2],
            ],
            0.026,
            leg[0],
          );
          long(
            [
              [s * 0.11 + dx, 0.49, dz],
              [s * 0.11 + dx, 0.12, dz],
            ],
            0.022,
            leg[1],
          );
        }
      }
      // Ribs from other people, round its own.
      for (let i = 0; i < 6; i++)
        for (const s of [-1, 1])
          long(
            Array.from({ length: 9 }, (_, j) => {
              const a = (j / 8) * PI * 0.86 + 0.12;
              return [s * sin(a) * (0.205 - i * 0.008), 1.36 - i * 0.058 - j * 0.006, -cos(a) * 0.165 + 0.005];
            }),
            0.0135,
            CHEST,
          );
      b.add(skull(), mat(0.02, 0.93, 0.15, 0.1, 0.1, 0.3, 0.92), c, mBone, HIPS);
      b.add(skull(), mat(-0.07, 1.27, 0.17, 0.15, -0.3, -0.4, 0.8), c, mBone, CHEST);
    },
    /** She was the infirmarian. She still puts people together, though not always the same ones. */
    mender: (b, o) => {
      figure(
        b,
        {
          ...o,
          armor: 'robe',
          plain: 1,
          hood: 1,
          cloth: '#6c6454',
          cloth2: '#4a4438',
          rope: '#6a4a30',
          noGear: 1,
          skin: '#857c60',
          eye: '#7af09a',
          face: { gaunt: 1.7, rot: 1.6, age: 1.8, stubble: 0 },
        },
        kit,
      );
      b.add(box(), mat(0, 0.8, 0.185, -0.1, 0, 0, 0.24, 0.42, 0.012), '#8a8270', mCloth, HIPS);
      for (const [x, y, r] of [
        [-0.05, 0.86, 0.035],
        [0.06, 0.72, 0.045],
        [0.0, 0.63, 0.025],
      ])
        b.add(cyl(1, 1, 10), mat(x, y, 0.195 + (0.8 - y) * 0.1, PI / 2 - 0.1, 0, 0, r, 0.004, r * 0.8), '#5a1c1a', mCloth, HIPS);
      // A bundle of what she may need, and in her hand what she needs now.
      for (let i = 0; i < 7; i++) {
        const x = -0.13 + i * 0.043,
          a = (i - 3) * 0.09,
          l = 0.42 + ((i * 5) % 4) * 0.06;
        b.add(cyl(1, 1, 7), mat(x - sin(a) * 0.2, 1.38, -0.21 - (i % 2) * 0.03, 0, 0, a, 0.017, l, 0.017), '#d2c6a2', mBone, CHEST);
        for (const q of [-1, 1])
          b.add(
            sph(7, 5),
            mat(x - sin(a) * (0.2 + (q * l) / 2), 1.38 + (q * l) / 2, -0.21 - (i % 2) * 0.03, 0, 0, 0, 0.028),
            '#d2c6a2',
            mBone,
            CHEST,
          );
      }
      b.add(box(), mat(0, 1.33, -0.235, 0, 0, 0, 0.36, 0.05, 0.07), '#4a3220', mCloth, CHEST);
      b.add(cyl(1, 1, 7), mat(0.29, 0.92, 0.06, 0, 0, 0, 0.02, 0.44, 0.02), '#d2c6a2', mBone, LEFT);
      for (const y of [0.71, 1.13])
        for (const s of [-1, 1]) b.add(sph(8, 6), mat(0.29 + s * 0.018, y, 0.06, 0, 0, 0, 0.028), '#d2c6a2', mBone, LEFT);
    },
    /** A winding sheet that has got up without whoever was in it. */
    shroud: (b, o) => {
      figure(
        b,
        {
          ...o,
          armor: 'robe',
          plain: 1,
          hood: 1,
          torn: 1,
          void: 1,
          claws: 1,
          noGear: 1,
          cloth: '#5e5e74',
          cloth2: '#44445a',
          rope: '#50506a',
          cloak: '#50506a',
          fur: '#50506a',
          skin: '#0a0b14',
          eye: '#8fd0ff',
          face: { gaunt: 1.6, stubble: 0 },
        },
        kit,
      );
    },
  };
};

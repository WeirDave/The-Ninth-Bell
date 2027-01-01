// The librarians of the Quiet Room, who were friars: one with a book that is as heavy as a mace, and one with a lute. `T` is the same as in smelted.js.
import { mat, box, sph, cyl } from './builder.js';

const mWood = [0, 0.6, 0, 8],
  mCloth = [0, 0.95, 0, 4],
  mBrass = [1, 0.35, 0, 0];
const RIGHT = 8,
  R = [-0.29, 0.86, 0.06];
/** The bones that are left of a friar, in his habit. */
const friar = (cloth, cloth2) => ({
  armor: 'robe',
  hood: 1,
  plain: 1,
  cloth,
  cloth2,
  rope: '#b9a468',
  noGear: 1,
  claws: 1,
  bald: 1,
  skin: '#b3a684',
  eye: '#ffd890',
  face: { gaunt: 1.9, rot: 1.2, age: 1.9, stubble: 0 },
});
export const brothers = ({ figure, weapon, paw }) => {
  const kit = { weapon, paw };
  return {
    friar: (b, o) => {
      figure(b, { ...o, ...friar('#4a3626', '#33251a') }, kit);
      const [x, y, z] = [R[0], R[1] + 0.1, R[2]];
      b.add(box(), mat(x, y, z + 0.1, 0, 0, 0, 0.1, 0.4, 0.29), '#c9bd98', mCloth, RIGHT);
      for (const s of [-1, 1]) b.add(box(), mat(x + s * 0.06, y, z + 0.1, 0, 0, 0, 0.018, 0.44, 0.32), '#6a2420', mCloth, RIGHT);
      b.add(box(), mat(x, y, z - 0.06, 0, 0, 0, 0.13, 0.44, 0.02), '#4e1a18', mCloth, RIGHT);
      for (const s of [-1, 1])
        for (const u of [-1, 1])
          b.add(box(), mat(x + s * 0.063, y + u * 0.19, z + 0.23, 0, 0, 0, 0.022, 0.06, 0.06), '#b48a3c', mBrass, RIGHT);
    },
    bard: (b, o) => {
      figure(b, { ...o, ...friar('#34472f', '#243320') }, kit);
      const [x, y, z] = R;
      b.add(cyl(1, 1, 8), mat(x, y + 0.14, z, 0, 0, 0, 0.022, 0.5, 0.03), '#5a3a22', mWood, RIGHT);
      b.add(sph(16, 12), mat(x, y + 0.58, z, 0, 0, 0, 0.09, 0.24, 0.18), '#a06c3a', mWood, RIGHT);
      b.add(cyl(1, 1, 16), mat(x - 0.082, y + 0.55, z, 0, 0, Math.PI / 2, 0.05, 0.02, 0.05), '#1c120c', mWood, RIGHT);
      for (const q of [-0.015, 0, 0.015])
        b.add(box(), mat(x - 0.094, y + 0.36, z + q, 0, 0, 0, 0.003, 0.66, 0.003), '#e0d8c0', mBrass, RIGHT);
      b.add(box(), mat(x, y - 0.13, z, 0, 0, 0.3, 0.05, 0.1, 0.06), '#3e2818', mWood, RIGHT);
    },
  };
};

// What holds the bell of the title to its beam: a headstock of oak that swings with the bell, and two iron plates on the beam that carry its axle.
// Everything is measured from the axle, which runs from front to back through the middle of the headstock.
import { mat, box, cyl } from './builder.js';

const OAK = '#5a402a',
  WOOD = [0, 0.8, 0, 2],
  IRON = '#85828a',
  DARK = '#5c5a62',
  METAL = [1, 0.5, 0, 0];
/** The beam: height of its lower edge above the axle, its own height, and its depth. */
export const BEAM = { up: 0.24, h: 0.44, d: 0.42 };
/** How far the bell hangs below the axle, so that its ring lies under the headstock. */
export const DROP = 0.34;
/** The furthest that the bell swings to either side, in radians. */
export const SWING = 0.11;

const bolt = (A, x, y, z, rx, rz, r = 0.026) => A(cyl(1, 1, 6), mat(x, y, z, rx, 0, rz, r, 0.03, r), DARK, METAL);

/** The part that swings: the headstock, the axle, and the strap through the ring of the bell. */
export function headstock(A) {
  A(box(), mat(0, -0.02, 0, 0, 0, 0, 0.52, 0.17, 0.34), OAK, WOOD);
  A(box(), mat(0, 0.09, 0, 0, 0, 0, 0.36, 0.08, 0.34), OAK, WOOD);
  A(cyl(1, 1, 16), mat(0, 0, 0, Math.PI / 2, 0, 0, 0.042, 0.62, 0.042), IRON, METAL);
  for (const s of [-1, 1]) {
    A(box(), mat(s * 0.27, -0.02, 0, 0, 0, 0, 0.022, 0.17, 0.12), IRON, METAL);
    for (const y of [0.03, -0.05]) bolt(A, s * 0.29, y, 0, 0, Math.PI / 2);
    // From the foot of the side plate inwards to the hole of the ring.
    A(box(), mat(s * 0.168, -0.138, 0, 0, 0, s * 0.316, 0.22, 0.022, 0.12), IRON, METAL);
  }
  A(box(), mat(0, -0.172, 0, 0, 0, 0, 0.13, 0.022, 0.12), IRON, METAL);
}

/** The part that stays still: a plate on the front and on the back of the beam, each with a bearing for the axle. */
export function bearings(A) {
  for (const s of [-1, 1]) {
    const z = s * (BEAM.d / 2 + 0.018),
      out = s * 0.024;
    A(box(), mat(0, BEAM.up + 0.13, z, 0, 0, 0, 0.54, 0.11, 0.036), IRON, METAL);
    A(box(), mat(0, 0.18, z, 0, 0, 0, 0.16, 0.4, 0.036), IRON, METAL);
    A(cyl(1, 1, 24), mat(0, 0, z, Math.PI / 2, 0, 0, 0.115, 0.05, 0.115), IRON, METAL);
    A(cyl(1, 1, 16), mat(0, 0, z + out, Math.PI / 2, 0, 0, 0.066, 0.03, 0.066), DARK, METAL);
    for (const x of [-0.2, 0, 0.2]) bolt(A, x, BEAM.up + 0.13, z + out, Math.PI / 2, 0, 0.032);
  }
}

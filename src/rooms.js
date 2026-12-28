// The rooms that people used and did not die in: the old storeroom under the abbey, and the workshops and the sleeping room of the smiths in the Foundry.
// They are the same as in pixel/outfit.js. Importing this file adds their furniture to the rest, and `rooms` says what stands where.
import * as THREE from 'three';
import { mat, box, sph, cyl, cone, torus, rock, loft } from './models.js';
import { CRYPT, DRESS, seeded, on, pick, WD, IR, CL, CLAY, DK, BOARD, RUST, PI } from './crypt.js';
const TIMBER = '#6a4b2c',
  CRATE = '#5e4830',
  SLAT = '#48351f',
  SACK = '#8a7750',
  LINEN = '#a39a84',
  BRICK = '#5a3a34',
  STEEL = '#6a6d74',
  DARK = '#3a3a40',
  COAL = '#17151a',
  BK = [0, 0.82, 0, 5];
let funnel;
/** A square funnel, one wide at the foot and a third of that at the top, with flat sides. */
const hood = () => {
  if (!funnel) {
    funnel = new THREE.CylinderGeometry(0.7071 / 3, 0.7071, 1, 4, 1, true).rotateY(PI / 4).toNonIndexed();
    funnel.computeVertexNormals();
  }
  return funnel;
};
let cloth;
/** Cloth that falls away from the edge of something: the same funnel, but steeper. */
const drape = () => {
  if (!cloth) {
    cloth = new THREE.CylinderGeometry(0.7071 * 0.6, 0.7071, 1, 4, 1, true).rotateY(PI / 4).toNonIndexed();
    cloth.computeVertexNormals();
  }
  return cloth;
};
const jar = (A, x, y, z, s, c) => {
  A(
    loft(
      [
        [0, 0.05, 0.05],
        [0.05, 0.085, 0.085],
        [0.15, 0.095, 0.095],
        [0.24, 0.055, 0.055],
        [0.27, 0.062, 0.062],
      ],
      11,
    ),
    mat(x, y, z, 0, 0, 0, s),
    c,
    [0, 0.45, 0, 0],
  );
  A(cyl(1, 1, 9), mat(x, y + 0.28 * s, z, 0, 0, 0, 0.066 * s, 0.03 * s, 0.066 * s), LINEN, CL);
};
const sack = (A, R, x, y, z, s = 1) => {
  const B = on(A, mat(x, y, z, R(-0.06, 0.06), R(0, 6.28), R(-0.08, 0.08), s)),
    c = pick(R, [SACK, '#7d6c4a', '#94815a']);
  B(
    loft(
      [
        [0, 0.17, 0.14],
        [0.07, 0.22, 0.18],
        [0.24, 0.21, 0.17],
        [0.36, 0.12, 0.1],
        [0.4, 0.045, 0.045],
        [0.47, 0.1, 0.085],
      ],
      11,
    ),
    mat(),
    c,
    CL,
  );
  B(torus(0.2), mat(0, 0.4, 0, PI / 2, 0, 0, 0.05), '#4a3a22', CL);
};
const chestnut = (A, x, y, z, s, turn = 0) => {
  const B = on(A, mat(x, y, z, 0, turn, 0, s));
  B(box(), mat(0, 0.33, 0, 0, 0, 0, 0.62, 0.62, 0.62), CRATE, WD);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      B(box(), mat(a * 0.3, 0.33, b * 0.3, 0, 0, 0, 0.08, 0.68, 0.08), SLAT, WD);
      B(box(), mat(0, 0.33 + a * 0.3, b * 0.32, 0, 0, 0, 0.66, 0.08, 0.04), SLAT, WD);
      B(box(), mat(b * 0.32, 0.33 + a * 0.3, 0, 0, 0, 0, 0.04, 0.08, 0.66), SLAT, WD);
    }
};
const hammer = (A, M, s = 1) => {
  const B = on(A, M);
  B(cyl(1, 1, 7), mat(0, 0, 0, 0, 0, 0, 0.018 * s, 0.42 * s, 0.018 * s), TIMBER, WD);
  B(box(), mat(0, 0.2 * s, 0, 0, 0, 0, 0.17 * s, 0.075 * s, 0.075 * s), STEEL, IR);
};
const tongs = (A, M) => {
  const B = on(A, M);
  for (const s of [-1, 1]) {
    B(box(), mat(s * 0.035, -0.08, 0, 0, 0, s * 0.1, 0.018, 0.4, 0.018), DARK, IR);
    B(box(), mat(s * 0.03, 0.18, 0, 0, 0, s * -0.12, 0.022, 0.16, 0.022), DARK, IR);
  }
  B(sph(6, 4), mat(0, 0.11, 0, 0, 0, 0, 0.03), STEEL, IR);
};
/** The bench itself: a heavy top on four legs, with a board near the floor. */
const table = A => {
  for (const s of [-1, 1]) for (const z of [-0.27, 0.27]) A(box(), mat(s * 0.84, 0.39, z, 0, 0, 0, 0.11, 0.78, 0.11), SLAT, WD);
  A(box(), mat(0, 0.2, 0, 0, 0, 0, 1.66, 0.04, 0.52), BOARD, WD);
  A(box(), mat(0, 0.82, 0, 0, 0, 0, 1.92, 0.1, 0.78), TIMBER, WD);
};
Object.assign(CRYPT, {
  /** Shelves with four boards, and on every board jars, sacks or boxes. */
  storeshelf(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 301);
    A(box(), mat(0, 1.0, -0.36, 0, 0, 0, 1.86, 2.0, 0.03), '#33251a', WD);
    for (const x of [-0.94, 0, 0.94]) A(box(), mat(x, 1.02, -0.12, 0, 0, 0, 0.07, 2.04, 0.5), SLAT, WD);
    for (let j = 0; j < 4; j++) {
      const y = 0.12 + j * 0.5;
      A(box(), mat(0, y, -0.12, 0, 0, 0, 1.9, 0.05, 0.5), TIMBER, WD);
      for (const m of [-0.47, 0.47]) {
        const k = R(),
          top = y + 0.03;
        if (k < 0.45) {
          for (let i = 0; i < 4; i++)
            if (R() > 0.14)
              jar(A, m - 0.32 + i * 0.21, top, -0.1 + R(-0.05, 0.05), R(0.95, 1.2), pick(R, ['#7a4230', '#86503a', '#6a3a2c', '#46606a']));
        } else if (k < 0.7) for (const i of [-1, 1]) sack(A, R, m + i * 0.21, top, -0.12, 0.8);
        else {
          chestnut(A, m - 0.18, top, -0.12, 0.55);
          jar(A, m + 0.17, top, -0.08, 1.15, '#7a4230');
          if (R() > 0.4) jar(A, m + 0.34, top, -0.16, 1, '#46606a');
        }
      }
    }
  },
  cratestack(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 303);
    chestnut(A, 0, 0, 0, 1.2, R(-0.05, 0.05));
    chestnut(A, R(-0.1, 0.1), 0.81, R(-0.08, 0.04), 0.95, R(-0.3, 0.3));
    if (R() > 0.55) sack(A, R, 0, 1.45, 0, 0.8);
  },
  sacks(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 305);
    sack(A, R, -0.22, 0, -0.14, 1.15);
    sack(A, R, 0.22, 0, -0.1, 1.2);
    sack(A, R, 0.02, 0, 0.24, 1.05);
    if (R() > 0.4) sack(A, R, 0, 0.4, -0.1, 0.95);
  },
  /** A forge that has gone out: brick, black coals, and a hood of iron over them. */
  coldforge(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 307);
    A(box(), mat(0, 0.36, 0, 0, 0, 0, 1.92, 0.72, 0.9), BRICK, BK);
    A(box(), mat(0, 1.3, -0.4, 0, 0, 0, 1.92, 1.2, 0.12), BRICK, BK);
    for (const s of [-1, 1]) A(box(), mat(s * 0.86, 0.84, 0, 0, 0, 0, 0.2, 0.26, 0.9), '#664640', BK);
    A(box(), mat(0, 0.8, 0.39, 0, 0, 0, 1.6, 0.16, 0.12), '#664640', BK);
    A(box(), mat(0, 0.74, 0, 0, 0, 0, 1.54, 0.05, 0.7), COAL, DK);
    for (let i = 0; i < 30; i++)
      A(rock(i % 5), mat(R(-0.68, 0.68), 0.78 + R(0, 0.07), R(-0.28, 0.26), i, i, 0, R(0.05, 0.11)), i % 4 ? COAL : '#4a464a', DK);
    A(box(), mat(0, 1.72, -0.04, 0, 0, 0, 1.94, 0.1, 0.92), STEEL, IR);
    A(hood(), mat(0, 2.02, -0.12, 0, 0, 0, 1.88, 0.52, 0.86), DARK, IR);
    A(box(), mat(0, 2.44, -0.12, 0, 0, 0, 0.64, 0.36, 0.3), DARK, IR);
    tongs(A, mat(0.5, 0.92, 0.3, 1.45, 0.5, 0));
  },
  /** What a smith needs within reach: a vice, a hammer, tongs, a file, and a bell that was never finished. */
  workbench(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 309),
      m = R() > 0.5 ? 1 : -1;
    table(A);
    A(box(), mat(m * 0.62, 0.99, 0.2, 0, 0, 0, 0.2, 0.24, 0.09), DARK, IR);
    A(box(), mat(m * 0.62, 0.96, 0.38, 0, 0, 0, 0.2, 0.3, 0.08), STEEL, IR);
    A(cyl(1, 1, 7), mat(m * 0.62, 0.9, 0.5, PI / 2, 0, 0, 0.02, 0.26, 0.02), STEEL, IR);
    hammer(A, mat(m * 0.16, 0.91, 0.12, PI / 2, 0, m * 0.5));
    tongs(A, mat(-m * 0.2, 0.885, 0.1, PI / 2, 0, R(-0.6, 0.6)));
    A(
      loft(
        [
          [0, 0.15, 0.15],
          [0.05, 0.12, 0.12],
          [0.18, 0.085, 0.085],
          [0.24, 0.03, 0.03],
        ],
        12,
      ),
      mat(-m * 0.64, 0.87, -0.12),
      '#7a5a30',
      [0.95, 0.36, 0, 0],
    );
    for (let i = 0; i < 3; i++)
      A(box(), mat(m * 0.1 + i * 0.03, 0.89 + i * 0.045, -0.24 + i * 0.02, 0, i * 0.05, 0, 0.52, 0.04, 0.09), DARK, IR);
    if (R() > 0.4) A(box(), mat(-0.3, 0.32, 0, 0, 0.2, 0, 0.4, 0.2, 0.3), CRATE, WD);
  },
  /** The same bench under a cloth, with the shape of the tools beneath it. */
  sheetbench(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 311);
    table(A);
    A(box(), mat(0, 0.88, 0, 0, 0, 0, 1.98, 0.04, 0.84), LINEN, CL);
    for (let i = 0; i < 11; i++) {
      const h = R(0.3, 0.46);
      A(box(), mat(-0.9 + i * 0.18, 0.88 - h / 2, 0.42 + (i % 2) * 0.015, 0, 0, 0, 0.185, h, 0.025), i % 2 ? LINEN : '#98907a', CL);
    }
    // Boxes and a vice under the cloth, which hangs down between them.
    for (const [x, w, h, d] of [
      [-0.55 + R(-0.1, 0.1), 0.5, R(0.14, 0.26), 0.44],
      [0.12 + R(-0.1, 0.1), 0.62, R(0.05, 0.1), 0.52],
      [0.66 + R(-0.06, 0.06), 0.3, R(0.2, 0.32), 0.34],
    ]) {
      A(box(), mat(x, 0.9 + h / 2, -0.04, 0, R(-0.12, 0.12), 0, w, h, d), LINEN, CL);
      A(drape(), mat(x, 0.9 + h * 0.36, -0.04, 0, 0, 0, w * 1.7, h * 0.72, d * 1.6), '#98907a', CL);
    }
  },
  /** The water that hot iron went into. It is as still as a floor now. */
  watertrough(A) {
    A(box(), mat(0, 0.08, 0, 0, 0, 0, 1.5, 0.16, 0.7), BOARD, WD);
    for (const s of [-1, 1]) {
      A(box(), mat(0, 0.3, s * 0.32, 0, 0, 0, 1.5, 0.5, 0.07), TIMBER, WD);
      A(box(), mat(s * 0.72, 0.3, 0, 0, 0, 0, 0.07, 0.5, 0.7), TIMBER, WD);
      A(box(), mat(s * 0.45, 0.3, 0, 0, 0, 0, 0.05, 0.53, 0.74), DARK, IR);
    }
    A(box(), mat(0, 0.44, 0, 0, 0, 0, 1.38, 0.01, 0.58), '#0f1719', [0, 0.05, 0, 0]);
  },
  /** A long table with a bench on either side, laid for a meal that nobody came back to. */
  longtable(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 313);
    A(box(), mat(0, 0.78, 0, 0, 0, 0, 2.7, 0.08, 0.8), TIMBER, WD);
    for (const s of [-1, 1]) {
      A(box(), mat(s * 1.05, 0.38, 0, 0, 0, 0, 0.12, 0.74, 0.62), SLAT, WD);
      A(box(), mat(0, 0.44, s * 0.72, 0, 0, 0, 2.5, 0.06, 0.28), TIMBER, WD);
      for (const x of [-1, 1]) A(box(), mat(x * 0.95, 0.21, s * 0.72, 0, 0, 0, 0.1, 0.42, 0.24), SLAT, WD);
      for (let i = 0; i < 4; i++) {
        const x = -0.98 + i * 0.62 + R(-0.05, 0.05);
        A(cyl(1, 1, 14), mat(x, 0.83, s * 0.22, 0, 0, 0, 0.115, 0.018, 0.115), '#5a5c5e', [0.5, 0.5, 0, 0]);
        if (R() > 0.35) {
          A(cyl(1, 0.9, 10), mat(x + 0.2, 0.89, s * 0.24, 0, 0, 0, 0.05, 0.14, 0.05), '#7a4230', CLAY);
          A(cyl(1, 1, 10), mat(x + 0.2, 0.961, s * 0.24, 0, 0, 0, 0.04, 0.003, 0.04), COAL, DK);
        }
      }
    }
    jar(A, 0.05, 0.82, 0, 1.4, '#46606a');
    A(sph(9, 6), mat(-0.45, 0.86, 0.02, 0, 0.4, 0, 0.17, 0.08, 0.1), '#6b5231', CLAY);
  },
});
Object.assign(DRESS, {
  /** A board with the tools of a smith on it, each on its nail: six of them, or three where the wall is narrow. */
  toolrack(A, p) {
    const R = seeded(p.x * 2, p.z * 2, 315),
      W = p.w === 1 ? 0.9 : 1.74,
      n = p.w === 1 ? 3 : 6;
    A(box(), mat(0, 1.62, 0.03, 0, 0, 0, W, 0.86, 0.05), BOARD, WD);
    for (const s of [-1, 1]) A(box(), mat(0, 1.62 + s * 0.43, 0.05, 0, 0, 0, W + 0.08, 0.07, 0.07), TIMBER, WD);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.28,
        M = mat(x, 1.62, 0.1, 0, 0, R(-0.05, 0.05));
      if (i === 2 || i === 5) tongs(A, M);
      else if (i === 4) {
        const B = on(A, M);
        B(box(), mat(0, -0.06, 0, 0, 0, 0, 0.1, 0.42, 0.012), STEEL, IR);
        B(box(), mat(0, 0.2, 0, 0, 0, 0, 0.07, 0.14, 0.03), TIMBER, WD);
      } else hammer(A, M, R(0.9, 1.25));
      A(cone(5), mat(x, 1.95, 0.08, PI / 2, 0, 0, 0.014, 0.08, 0.014), RUST, IR);
    }
  },
});
/** What stands in each of these rooms. Given the placing tools of `furnish` in crypt.js. */
export const rooms = ({ m, r, put, wall, heap, some, more, centre, mid }) => {
  /** No fire burns where nobody works any more. */
  const cold = o => {
    const lit = p => p.k === 'furnace' && p.x >= o.x && p.x < o.x + o.w && p.z >= o.z && p.z < o.z + o.h;
    for (const p of m.props.filter(lit)) {
      const i = m.i(Math.floor(p.x), Math.floor(p.z));
      m.block[i] = 0;
      m.used.delete(i);
    }
    m.props = m.props.filter(p => !lit(p));
  };
  const shop = bench => o => {
    cold(o);
    mid(o, 'coldforge', 2) || centre(o, 'coldforge', 2, 1);
    wall(o, bench, 2, {}, 2);
    centre(o, bench, 2, 1);
    more(o, 1, (x, z) => put(o, 'anvil', x, z));
    more(o, 1, (x, z) => put(o, 'watertrough', x, z, 2, 1));
    wall(o, 'coalheap', 2);
    heap(o, ['crate', 'barrel'], 3);
  };
  return {
    storeroom: o => {
      wall(o, 'storeshelf', 2, {}, 4) || centre(o, 'storeshelf', 2, 1);
      // Shelves in the middle too, with an aisle to walk through.
      let n = 0;
      for (let z = o.z + 2; z < o.z + o.h - 1; z += 3)
        for (let x = o.x + 1; x + 2 < o.x + o.w; x += 3) if (n < 4 && put(o, 'storeshelf', x, z, 2, 1)) n++;
      more(o, 2, (x, z) => put(o, 'cratestack', x, z));
      wall(o, 'sacks', 1, {}, 2);
      heap(o, ['crate', 'crate', 'barrel'], 4);
      heap(o, ['barrel'], 3);
    },
    workshop: shop('workbench'),
    closed: shop('sheetbench'),
    smithrest: o => {
      cold(o);
      centre(o, 'longtable', 3, 2) || centre(o, 'longtable', 2, 3, { rot: PI / 2 });
      wall(o, 'bunk', 2, {}, 4) || centre(o, 'bunk', 2, 1);
      some(o, 'cratestack', 1, { rot: r.f(-0.2, 0.2) });
      heap(o, ['crate', 'barrel'], 3);
    },
  };
};

// How people of two classes are dressed. Every pair has two outfits that nobody else wears, and each shows both trades at a glance. They keep to what the pair
// may wear: cloth with a mage in it, leather with a thief, and mail with a cleric. They are painted by `build` in figures.js, which is the only file that asks for this one.
import {
  beard,
  belt,
  brim,
  cloak,
  collar,
  cross,
  face,
  gown,
  hairBack,
  hairTop,
  hood,
  legs,
  pauldron,
  plait,
  quiver,
  skirt,
  stars,
  strap,
  tresses,
  trunk,
} from './figures.js';
import { rings } from './worn.js';

/** A coat that hangs open from the belt to the shins, so that the legs are seen between its two halves. */
function coat(f, A, R, { wide = 12, end = 6, trim = null, rag = 0 } = {}) {
  const { x, hip, foot } = A,
    y = foot - Math.min(end, A.leg * 0.4);
  for (const s of [-1, 1]) {
    f.poly(
      [
        [x(s * 7.2), hip - 4],
        [x(s * 0.6), hip - 4],
        [x(s * 2.6), y - 3],
        [x(s * 4.4), y + rag],
        [x(s * wide), y - rag],
      ],
      R,
      { folds: 1.2, b: s < 0 ? 0.06 : -0.08 },
    );
    if (trim) f.cap(x(s * 1), hip - 2, x(s * 3.6), y - 2, 0.9, 0.9, trim, { line: false });
  }
}
/** Two straps that cross on the chest, with a buckle. */
function harness(f, A, C) {
  const { x, sh, hip } = A;
  strap(f, A, C);
  f.poly(
    [
      [x(7), sh],
      [x(3.8), sh],
      [x(-7.4), hip - 5],
      [x(-4.6), hip - 4],
    ],
    C.leather,
    { round: 0.5, b: -0.05 },
  );
  f.ell(x(0), sh + 5, 1.9, 1.9, C.gold);
}
/** Rows of iron studs. */
function studs(f, A, C, from, to, wide = 6) {
  for (let y = from, j = 0; y < to; y += 3, j++)
    for (let i = -wide + (j % 2 ? 1.5 : 0); i <= wide; i += 3) {
      f.box(A.x(i), y, 1, 1, C.steel[5]);
      f.box(A.x(i), y + 1, 1, 1, C.leather[1]);
    }
}
/** A strip of cloth down the front, over whatever is under it. */
function surcoat(f, A, R, { wide = 5.4, long = 8 } = {}) {
  const { x, sh, hip } = A;
  long *= A.tuck || 1;
  f.poly(
    [
      [x(-wide + 0.6), sh - 1],
      [x(wide), sh - 1],
      [x(wide), hip + long],
      [x(0.4), hip + long + 2],
      [x(-wide), hip + long],
    ],
    R,
    { round: 0.65, folds: 0 },
  );
}
/** A hauberk of rings, down to the thighs. */
const hauberk = (f, A, C) =>
  rings(f, C.steel, () => {
    trunk(f, A, C.steel, { wide: 9 });
    skirt(f, A, C.steel, { long: 8, wide: 10.4, folds: 3 });
  });
/** A sun with a face of light: the sign of the chapel. */
function sun(f, x, y, R, r = 3) {
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    f.box(x + Math.cos(a) * (r + 1.4) - 0.5, y + Math.sin(a) * (r + 1.4) - 0.5, 1, 1, R[5]);
  }
  f.ell(x, y, r, r, R, { b: 0.1 });
}
/** Skins over both shoulders. */
function pelt(f, A, R) {
  const { x, sh } = A;
  for (const [a, b, r, s] of [
    [8.8, 1.6, 5, -0.1],
    [-9, 1.6, 5.4, 0.06],
    [-4.2, 0, 4.4, 0.06],
    [4.4, 0, 4.4, 0],
    [0, 0.8, 4, 0.04],
  ])
    f.ell(x(a), sh + b, r, 4, R, { b: s, line: Math.abs(a) > 8 });
  for (let i = -11; i < 12; i += 3) f.box(x(i), sh + 3 + (i & 1), 1, 2, R[i % 2 ? 1 : 5]);
}
/** A black mask over the eyes, which still show. */
function domino(f, x, y, C) {
  f.dots(x - 5, y - 3, ['.kkkkkkkkkk.', 'kkwekkkwekkk', 'kkwekkkwekk.', '.kkk...kkk..'], {
    k: C.dark[2],
    w: '#f6f0e4',
    e: '#241a2c',
  });
}
/** Leaves that hang over the shoulders, one over another. */
function leaves(f, A, R) {
  const { x, sh } = A;
  for (const [a, b] of [
    [-10.5, 1],
    [10.5, 1],
    [-7, 1],
    [7, 1],
    [-3.5, 0.5],
    [3.5, 0.5],
    [0, 0.5],
  ])
    f.poly(
      [
        [x(a - 2.8), sh - 1 + b],
        [x(a + 2.8), sh - 1 + b],
        [x(a + 2), sh + 4 + b],
        [x(a), sh + 8 + b],
        [x(a - 2), sh + 4 + b],
      ],
      R,
      { round: 0.8, b: a < 0 ? 0.12 : 0 },
    );
}
function antlers(f, x, y, R) {
  for (const s of [-1, 1]) {
    f.cap(x + s * 4, y - 9, x + s * 8, y - 15, 1.3, 1.1, R);
    f.cap(x + s * 8, y - 15, x + s * 7, y - 22, 1.1, 0.7, R);
    f.cap(x + s * 7.4, y - 14, x + s * 13, y - 18, 1, 0.6, R);
    f.cap(x + s * 7.6, y - 18, x + s * 11, y - 22, 0.9, 0.6, R);
  }
}
/** Hair on the temples and the crown, held by a band. */
function banded(f, x, y, R, band) {
  hairTop(f, x, y, R);
  f.poly(
    [
      [x - 8.6, y - 6],
      [x + 8, y - 6],
      [x + 8, y - 3.8],
      [x - 8.8, y - 3.8],
    ],
    band,
    { b: 0.1 },
  );
}

/**
 * `robe` is for clothes that reach the ground, `covered` for hair that is out of sight, `mail` for arms in rings, and `held` paints what is in the raised other hand.
 */
export const PAIR_BODY = {
  // ---------- fighter and mage: a long open coat or a robe, a harness, and fire in the other hand
  spellsword: {
    fire: 1,
    back(f, A, C) {
      const { x, sh } = A;
      coat(f, A, C.blue, { wide: 13, end: 4 });
      // The collar stands up behind the head.
      for (const s of [-1, 1])
        f.poly(
          [
            [x(s * 2), sh + 1],
            [x(s * 9), sh + 1],
            [x(s * 13), sh - 11],
            [x(s * 8), sh - 9],
          ],
          s < 0 ? C.blue : C.red,
          { round: 0.6, b: s < 0 ? 0.1 : -0.1 },
        );
    },
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.dark, ...o }),
    sleeve: 'blue',
    cuff: 'leather',
    glove: 'leather',
    body(f, A, C) {
      const { x, sh, hip } = A;
      trunk(f, A, C.blue);
      coat(f, A, C.blue, { wide: 11.5, end: 5, trim: C.gold });
      harness(f, A, C);
      f.poly(
        [
          [x(-7.8), hip - 5],
          [x(7.8), hip - 5],
          [x(7.8), hip - 1],
          [x(-7.8), hip - 1],
        ],
        C.red,
      );
      f.cap(x(-4), hip - 2, x(-6), hip + 8, 1.9, 1.5, C.red);
      pauldron(f, A, 1, C.leather, 0);
      f.ell(x(9.4), sh + 0.6, 1.6, 1.6, C.gold);
    },
    hairBack(f, x, y, C, fem) {
      hairBack(f, x, y, C.hair, { long: fem ? 13 : 6 });
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, { ...o, frown: !o.fem });
      if (o.bare) return;
      hairTop(f, x, y, C.hair, { up: 2 });
      f.cap(x + 1, y - 9, x + 8, y - 11, 2.8, 1.4, C.hair, { b: 0.1 });
    },
  },
  warmage: {
    robe: 1,
    covered: 1,
    fire: 1,
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.second, ...o }),
    sleeve: 'second',
    cuff: 'leather',
    glove: 'skin',
    body(f, A, C) {
      const { x, sh, hip } = A;
      gown(f, A, C.second, { wide: 12, trim: C.red });
      trunk(f, A, C.second);
      f.poly(
        [
          [x(-5), sh + 1],
          [x(5.4), sh + 1],
          [x(6), hip - 3],
          [x(-5.6), hip - 3],
        ],
        C.leather,
        { round: 0.8, b: 0.06 },
      );
      for (let y = sh + 3; y < hip - 4; y += 3) f.box(x(-4), y, Math.round(9 * A.w), 1, C.leather[1]);
      belt(f, A, C.leather, C.gold);
      collar(f, A, C.red, 9, 4, { folds: 1.4 });
      pauldron(f, A, 1, C.leather, 0);
      pauldron(f, A, -1, C.leather, 0.06);
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, o);
      if (!o.beard && !o.fem) beard(f, x, y, C.hair, { long: 4, wide: 5.6 });
      if (o.bare) return;
      // A turban in three turns, with a jewel and a feather.
      f.cap(x + 2, y - 11, x + 5, y - 20, 1.9, 0.7, C.white);
      f.ell(x - 0.4, y - 8.6, 8.6, 5.6, C.red);
      f.cap(x - 8, y - 5, x + 7, y - 9.4, 2.7, 2.5, C.red, { b: 0.1 });
      f.cap(x - 7, y - 9.4, x + 8, y - 5.2, 2.6, 2.7, C.red, { b: 0.04 });
      f.ell(x + 1.6, y - 8, 2.2, 2.5, C.gold);
      f.box(x + 1, y - 9, 1, 2, C.glow[5]);
    },
    lady: (f, x, y, A, C) => tresses(f, x, y, C.hair, A.body + 3),
  },

  // ---------- fighter and thief: studded leather, and a face that somebody has hit before
  brigand: {
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.dark, ...o }),
    sleeve: 'skin',
    cuff: 'leather',
    glove: 'leather',
    body(f, A, C) {
      const { x, sh, hip } = A;
      trunk(f, A, C.leather, { wide: 9 });
      skirt(f, A, C.leather, { long: 8, folds: 3, wide: 10 });
      studs(f, A, C, sh + 5, hip - 5);
      belt(f, A, C.dark, C.steel);
      // A shoulder of hard leather with three spikes, and a knife across the chest.
      pauldron(f, A, 1, C.dark, 0.16);
      for (const [a, b] of [
        [6, -3],
        [9.6, -4.4],
        [13, -2],
      ])
        f.poly(
          [
            [x(a) - 1.4, sh + b + 2],
            [x(a + 1), sh + b - 2.6],
            [x(a) + 1.6, sh + b + 2],
          ],
          C.steel,
          { round: 0.6 },
        );
      pauldron(f, A, -1, C.leather, 0.06);
      f.cap(x(-5), sh + 4, x(1), hip - 6, 1.5, 1.1, C.dark);
      f.cap(x(-5), sh + 4, x(-6.4), sh + 1.6, 1, 1, C.gold);
    },
    hairBack(f, x, y, C, fem) {
      if (fem) hairBack(f, x, y, C.hair, { long: 4 });
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, { ...o, frown: !o.fem });
      if (!o.beard && !o.fem) f.dots(x - 4, y + 3, ['h.......h', 'hh.....hh', '.hhhhhhh.', '..hhhhh..'], { h: C.hair[2] });
      // The patch over one eye, and its string.
      f.dots(x - 7, y - 5, ['k...........k', '.kk.......kk.', '..kkkkkkkk...', '..kkkkk......', '..kkkkk......', '...kkk.......'], {
        k: '#16121c',
      });
      if (o.bare) return;
      // Shaved at the sides, with a tail on top.
      f.ell(x - 0.5, y - 6, 7.4, 4, C.hair, { clip: (X, Y) => Y < y - 4.4, b: -0.1 });
      f.cap(x - 1, y - 10, x - 2, y - 14, 1.9, 2.9, C.hair, { b: 0.1 });
      f.cap(x - 3, y - 15, x - 9, y - 11, 2.2, 0.9, C.hair);
      f.box(x - 3, y - 11, 4, 2, C.red[4]);
    },
    over(f, A, C) {
      collar(f, A, C.red, 8.4, 5, { folds: 1.6, b: 0.1 });
      f.cap(A.x(-5), A.sh + 2, A.x(-9), A.sh + 12, 2, 1.4, C.red);
    },
    lady: (f, x, y, A, C) => plait(f, x - 8, y + 1, A.x(-8), A.sh + A.body * 0.6, C.hair, C.red),
  },
  cutthroat: {
    covered: 1,
    back(f, A, C) {
      const { x, sh, foot } = A;
      // Half a cloak, on the side without the weapon.
      f.poly(
        [
          [x(-2), sh - 1],
          [x(-9), sh - 1],
          [x(-17), foot - 7],
          [x(-11), foot - 4],
          [x(-5), foot - 8],
        ],
        C.second,
        { folds: 1.6, b: -0.1 },
      );
    },
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.beard, ...o }),
    sleeve: 'dark',
    cuff: 'leather',
    glove: 'leather',
    body(f, A, C) {
      const { x, sh, hip } = A;
      trunk(f, A, C.leather, { wide: 9 });
      coat(f, A, C.leather, { wide: 10.5, end: 9 });
      studs(f, A, C, sh + 6, hip - 5);
      belt(f, A, C.dark, C.gold);
      // Two knives at the belt.
      for (const a of [4.4, 7]) {
        f.cap(x(a), hip - 1, x(a + 1), hip + 7, 1.3, 0.8, C.dark);
        f.cap(x(a), hip - 1, x(a - 0.4), hip - 4, 0.9, 0.9, C.gold);
      }
      f.poly(
        [
          [x(-12), sh + 7],
          [x(-10), sh - 2],
          [x(3), sh - 2],
          [x(6), sh + 1],
          [x(-4), sh + 9],
        ],
        C.second,
        { folds: 1.3, b: 0.1 },
      );
      f.ell(x(5), sh + 0.6, 2, 2, C.gold);
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, { ...o, frown: !o.fem });
      if (!o.beard && !o.fem) f.dots(x - 3, y + 3, ['.hhh.hhh.', 'h.......h', '...hhh...', '....h....'], { h: C.hair[1] });
      // An old cut across the cheek.
      f.dots(x + 3, y + 1, ['..r', '.r.', 'r..'], { r: C.red[3] });
      if (o.bare) return;
      // A cap of boiled leather with flaps over the ears.
      f.ell(x - 0.3, y - 3, 8.9, 8.4, C.leather, { clip: (X, Y) => Y < y - 3.4 });
      for (const s of [-1, 1])
        f.poly(
          [
            [x + s * 9, y - 4],
            [x + s * 5.8, y - 4],
            [x + s * 6, y + 5],
            [x + s * 8.4, y + 6.4],
          ],
          C.leather,
          { b: s < 0 ? 0 : -0.2 },
        );
      f.poly(
        [
          [x - 9, y - 5.4],
          [x + 8.8, y - 5.4],
          [x + 9, y - 3],
          [x - 9.2, y - 3],
        ],
        C.dark,
      );
      f.cap(x - 0.4, y - 11, x - 0.4, y - 6, 1, 1, C.dark);
      f.poly(
        [
          [x - 1.9, y - 11],
          [x - 0.4, y - 15],
          [x + 1.2, y - 11],
        ],
        C.dark,
      );
    },
    lady: (f, x, y, A, C) => tresses(f, x, y + 2, C.hair, A.body + 1),
  },

  // ---------- fighter and cleric: mail under the colours of the chapel, and a sun
  crusader: {
    covered: 1,
    mail: 1,
    back(f, A, C) {
      cloak(f, A, C.second, { wide: 13, end: 3, b: -0.2 });
    },
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.steel, ...o }),
    sleeve: 'steel',
    glove: 'leather',
    body(f, A, C) {
      hauberk(f, A, C);
      surcoat(f, A, C.white, { long: 9 });
      const { x, sh, hip } = A;
      f.box(x(0.3) - 1, sh + 3, 3, hip - sh + 4, C.second[4]);
      f.box(x(0.3) + 2, sh + 3, 1, hip - sh + 4, C.second[2]);
      f.box(x(-4), sh + 6, Math.round(9 * A.w), 3, C.second[4]);
      f.box(x(-4), sh + 9, Math.round(9 * A.w), 1, C.second[2]);
      belt(f, A, C.leather, C.gold);
    },
    head(f, x, y, C, o) {
      if (!o.bare) rings(f, C.steel, () => hood(f, x, y, C.steel));
      face(f, x, y + 0.6, C, { ...o, wide: 5.7 });
      if (o.bare) return;
      rings(f, C.steel, () =>
        f.poly(
          [
            [x - 7, y - 9],
            [x + 7, y - 9],
            [x + 7.4, y - 5],
            [x - 7, y - 5],
          ],
          C.steel,
        ),
      );
      f.poly(
        [
          [x - 9, y - 6.4],
          [x + 8.4, y - 6.4],
          [x + 8.6, y - 4],
          [x - 9.2, y - 4],
        ],
        C.gold,
      );
      cross(f, { x: d => x + d, sh: y - 10 }, C.gold, 0);
    },
    front(f, A, C) {
      // A long shield that ends in a point, with the sun on it.
      const x = A.x(-12),
        y = A.sh + 13,
        P = k => [
          [x - 7 + k, y - 9 + k],
          [x - 3, y - 12 + k],
          [x + 3, y - 12 + k],
          [x + 7 - k, y - 9 + k],
          [x + 6.4 - k, y + 3],
          [x, y + 15 - k * 1.7],
          [x - 6.4 + k, y + 3],
        ];
      f.poly(P(0), C.gold, { round: 0.7 });
      f.poly(P(1.6), C.second, { round: 0.75, b: 0.06 });
      sun(f, x, y - 2.5, C.gold, 2.6);
    },
    lady: (f, x, y, A, C) => plait(f, x + 7.4, y + 6, A.x(6), A.sh + A.body * 0.7, C.hair, C.gold),
  },
  warpriest: {
    covered: 1,
    mail: 1,
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.red, ...o }),
    sleeve: 'steel',
    cuff: 'leather',
    glove: 'skin',
    body(f, A, C) {
      hauberk(f, A, C);
      const { x, sh, hip } = A,
        end = hip + 11 * (A.tuck || 1);
      // The two ends of a stole, over the mail.
      for (const s of [-1, 1]) {
        f.poly(
          [
            [x(s * 7.4), sh - 1],
            [x(s * 3), sh - 1],
            [x(s * 2), hip],
            [x(s * 2), Math.min(end, A.foot - 4)],
            [x(s * 6), Math.min(end, A.foot - 4)],
            [x(s * 5.8), hip],
          ],
          C.red,
          { round: 0.6, b: s < 0 ? 0.1 : 0 },
        );
        f.box(x(s * 4) - 1.5, Math.min(end, A.foot - 4) - 3, 3, 1, C.gold[4]);
        f.box(x(s * 4) - 0.5, Math.min(end, A.foot - 4) - 4, 1, 3, C.gold[4]);
      }
      belt(f, A, C.leather, C.gold);
      pauldron(f, A, 1, C.steel, -0.1);
      pauldron(f, A, -1, C.steel, 0.06);
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, o);
      if (!o.beard && !o.fem) beard(f, x, y, C.hair, { long: 7 });
      if (o.bare) return;
      // An iron cap with two white wings.
      for (const s of [-1, 1])
        f.poly(
          [
            [x + s * 6.6, y - 5],
            [x + s * 9.4, y - 6],
            [x + s * 15, y - 12],
            [x + s * 14, y - 18],
            [x + s * 10.6, y - 14],
            [x + s * 9, y - 16],
            [x + s * 7, y - 10],
          ],
          C.white,
          { round: 0.5, b: s < 0 ? 0.12 : -0.1 },
        );
      f.ell(x - 0.3, y - 3.4, 8.8, 8.6, C.steel, { clip: (X, Y) => Y < y - 3.6 });
      f.poly(
        [
          [x - 9, y - 5.8],
          [x + 8.6, y - 5.8],
          [x + 8.8, y - 3.2],
          [x - 9.2, y - 3.2],
        ],
        C.gold,
      );
      f.cap(x + 1, y - 4, x + 1.4, y + 0.4, 1.1, 0.9, C.gold);
    },
    held(f, x, y, C) {
      // The sun of the chapel, held up against the dead.
      f.cap(x, y - 1, x, y - 4, 1, 1, C.gold);
      sun(f, x, y - 9, C.gold, 3.8);
      f.ell(x, y - 9, 1.8, 1.8, C.white);
    },
    lady: (f, x, y, A, C) => {
      for (const s of [-1, 1]) plait(f, x + s * 8, y + 2, A.x(s * 7.4), A.sh + A.body * 0.7, C.hair, C.gold, 2.1);
    },
  },

  // ---------- cleric and mage: vestments with stars on them, and light all round
  oracle: {
    robe: 1,
    orb: 1,
    back(f, A, C) {
      // The sun behind the head, as in the windows of the chapel.
      const x = A.x(0) - 0.4,
        y = A.head - 3;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        f.cap(x + Math.cos(a) * 11, y + Math.sin(a) * 11, x + Math.cos(a) * 16, y + Math.sin(a) * 16, 1.5, 0.6, C.gold);
      }
      f.ell(x, y, 13, 13, C.gold, { b: 0.1 });
      f.ell(x, y, 10.6, 10.6, C.blue, { b: -0.2 });
    },
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.blue, ...o }),
    sleeve: 'blue',
    cuff: 'white',
    glove: 'skin',
    body(f, A, C) {
      const { x, sh, hip, foot } = A;
      gown(f, A, C.blue, { wide: 13 });
      trunk(f, A, C.blue);
      // One half is white for the chapel, and the other has the stars of the college.
      f.poly(
        [
          [x(0.6), sh - 1],
          [x(7), sh - 1],
          [x(7), hip - 3],
          [x(13) - 0.4, foot - 1],
          [x(0.6), foot - 1],
        ],
        C.white,
        { folds: 1.2, b: -0.04 },
      );
      for (const [a, b] of [
        [-5, 4],
        [-4, 15],
        [-8, 21],
      ])
        if (sh + b < foot - 4) f.dots(x(a) - 1, sh + b, ['.g.', 'ghg', '.g.'], { g: C.gold[3], h: C.gold[5] });
      f.box(x(0.2), sh, 1, foot - sh - 1, C.gold[4]);
      belt(f, A, C.gold, C.gold);
      collar(f, A, C.gold, 7.4, 3);
    },
    hairBack(f, x, y, C, fem) {
      hairBack(f, x, y, C.hair, { long: fem ? 15 : 9 });
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, { ...o, iris: '#5a2a9a' });
      if (o.bare) return;
      hairTop(f, x, y, C.hair, { parting: 1 });
      f.ell(x + 1.2, y - 5, 1.9, 1.9, C.gold);
    },
  },
  theurge: {
    robe: 1,
    fire: 1,
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.second, ...o }),
    sleeve: 'white',
    cuff: 'second',
    glove: 'skin',
    body(f, A, C) {
      const { x, sh, hip, foot } = A;
      gown(f, A, C.white, { wide: 11.5, hem: C.gold });
      trunk(f, A, C.white);
      // A cope, open in front, with its clasp.
      for (const s of [-1, 1]) {
        f.poly(
          [
            [x(s * 9), sh - 1],
            [x(s * 2), sh - 1],
            [x(s * 4.6), hip],
            [x(s * 6.4), foot - 2],
            [x(s * 15), foot - 2],
            [x(s * 11), hip],
          ],
          C.second,
          { folds: 1.2, b: s < 0 ? 0.08 : -0.06 },
        );
        f.cap(x(s * 2.6), sh, x(s * 6.2), foot - 3, 0.9, 0.9, C.gold, { line: false });
      }
      stars(f, { ...A, hip: sh + 4 }, C.gold);
      f.ell(x(0.4), sh + 1.4, 2.5, 2.3, C.gold);
      f.box(x(0.4) - 0.5, sh + 1, 1, 1, C.glow[5]);
    },
    hairBack(f, x, y, C, fem) {
      hairBack(f, x, y, C.hair, { long: fem ? 15 : 5 });
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, { ...o, old: 1 });
      if (!o.beard && !o.fem) beard(f, x, y, C.hair, { long: 7, wide: 5.4 });
      if (o.covered || o.bare) return;
      // A mitre, with a star where a bishop has a cross.
      f.poly(
        [
          [x - 8, y - 4],
          [x - 8.6, y - 11],
          [x - 0.4, y - 21],
          [x + 7.8, y - 11],
          [x + 7.6, y - 4],
        ],
        C.second,
        { round: 0.8 },
      );
      f.poly(
        [
          [x - 8.6, y - 6.6],
          [x + 8.2, y - 6.6],
          [x + 8.2, y - 3.6],
          [x - 8.6, y - 3.6],
        ],
        C.gold,
      );
      f.dots(x - 3, y - 15, ['...g...', '...g...', '.ghhhg.', 'gghwhgg', '.ghhhg.', '...g...', '...g...'], {
        g: C.gold[4],
        h: C.gold[5],
        w: '#ffffff',
      });
    },
  },

  // ---------- cleric and thief: somebody who buries the dead by night, and somebody who begs for them by day
  gravewarden: {
    covered: 1,
    back(f, A, C) {
      cloak(f, A, C.green, { wide: 13, end: 7, b: -0.16, rag: 2 });
    },
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.dark, ...o }),
    sleeve: 'leather',
    cuff: 'white',
    glove: 'leather',
    body(f, A, C) {
      const { x, sh, hip } = A;
      trunk(f, A, C.leather);
      skirt(f, A, C.leather, { long: 7, folds: 3 });
      surcoat(f, A, C.green, { wide: 4, long: 11 });
      belt(f, A, C.dark, C.gold);
      cross(f, A, C.gold, 7);
      // The keys of the graveyard. Some of them are keys.
      f.ell(x(-5.6), hip + 1, 2, 2, C.gold);
      for (const a of [-7, -5]) f.box(x(a), hip + 2, 1, 5, C.gold[a < -6 ? 3 : 4]);
    },
    head(f, x, y, C, o) {
      if (!o.bare) hood(f, x, y, C.green, { tip: 3, deep: 0.2 });
      face(f, x, y + 0.8, C, { ...o, wide: 5.6 });
      if (o.bare) return;
      // The point of the hood falls over the brow.
      f.poly(
        [
          [x - 7.4, y - 8.4],
          [x + 7.4, y - 8.4],
          [x + 8, y - 2],
          [x + 1.4, y - 2.8],
          [x - 7, y - 2],
        ],
        C.green,
        { round: 0.85, b: 0.04 },
      );
    },
    over(f, A, C) {
      collar(f, A, C.green, 10, 5, { folds: 1.3 });
      f.cap(A.x(-4), A.sh + 1, A.x(1), A.sh + 6, 0.7, 0.7, C.gold, { line: false });
      f.cap(A.x(6), A.sh + 1, A.x(1), A.sh + 6, 0.7, 0.7, C.gold, { line: false });
    },
    held(f, x, y, C) {
      // A lantern.
      f.cap(x, y, x, y + 3, 0.8, 0.8, C.dark);
      f.poly(
        [
          [x - 3.4, y + 5],
          [x, y + 2],
          [x + 3.4, y + 5],
        ],
        C.steel,
      );
      f.box(x - 3, y + 5, 7, 8, '#ffb040');
      f.box(x - 1, y + 7, 3, 5, '#fff4b0');
      for (const a of [-4, -1, 2]) f.box(x + a + (a === 2 ? 1 : 0), y + 5, 1, 8, C.steel[1]);
      f.box(x - 4, y + 12, 8, 2, C.steel[2]);
    },
  },
  almoner: {
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.leather, ...o }),
    sleeve: 'second',
    cuff: 'dark',
    glove: 'skin',
    body(f, A, C) {
      const { x, sh, hip } = A;
      trunk(f, A, C.second);
      coat(f, A, C.second, { wide: 11, end: 8 });
      f.poly(
        [
          [x(-2), sh],
          [x(2.6), sh],
          [x(2.2), hip],
          [x(-1.6), hip],
        ],
        C.dark,
        { round: 0.5 },
      );
      // A rope for a belt, a bag for what is given, and rather more knives than a brother needs.
      f.cap(x(-7), hip - 2.4, x(7), hip - 2.4, 1.3, 1.3, C.beard, { line: false });
      f.cap(x(3), hip - 2, x(4), hip + 8, 1, 0.8, C.beard);
      f.cap(x(7), sh, x(-8), hip + 1, 1.1, 1.1, C.leather);
      f.poly(
        [
          [x(-13), hip - 1],
          [x(-5), hip - 1],
          [x(-4.6), hip + 7],
          [x(-13.4), hip + 7],
        ],
        C.leather,
        { round: 0.7 },
      );
      f.box(x(-12), hip + 2, Math.round(7 * A.w), 1, C.leather[1]);
      f.box(x(-9), hip + 2, 2, 2, C.gold[4]);
      collar(f, A, C.second, 9.6, 5, { b: 0.1 });
      cross(f, A, C.gold, 4);
    },
    hairBack(f, x, y, C, fem) {
      hairBack(f, x, y, C.hair, { long: fem ? 13 : 4 });
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, o);
      if (!o.beard && !o.fem)
        f.dots(x - 5, y + 2, ['h.........h', 'hh.......hh', '.hhhhhhhhh.', '..hhhhhhh..', '....hhh....'], { h: C.hair[2] });
      if (o.bare) return;
      // The flat hat of a pilgrim, turned up in front, with a shell on it.
      f.ell(x - 0.4, y - 7.4, 7, 5, C.leather, { clip: (X, Y) => Y < y - 5 });
      brim(f, x, y - 5, C.leather, { wide: 15, up: 0.06 });
      f.poly(
        [
          [x - 5, y - 4.4],
          [x - 4, y - 10],
          [x + 6, y - 10],
          [x + 7, y - 4.4],
        ],
        C.leather,
        { b: 0.14 },
      );
      f.dots(x - 1, y - 9, ['.www.', 'wswsw', 'wswsw', '.www.', '..w..'], { w: C.white[4], s: C.white[2] });
    },
  },

  // ---------- thief and mage: a mask, and something that glows
  shade: {
    covered: 1,
    orb: 1,
    back(f, A, C) {
      cloak(f, A, C.second, { wide: 14, end: 6, b: -0.1, rag: 3 });
    },
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.dark, boot: C.dark, ...o }),
    sleeve: 'dark',
    cuff: 'second',
    glove: 'dark',
    body(f, A, C) {
      const { x, sh, hip } = A;
      trunk(f, A, C.dark, { b: 0.12 });
      skirt(f, A, C.second, { long: 9, rag: 3, wide: 10 });
      // Signs in silver, from the shoulder to the hip.
      for (let i = 0; i < 4; i++) f.dots(x(4 - i * 3.4) - 1, sh + 3 + i * 2, i % 2 ? ['.g.', 'g.g'] : ['ggg', '.g.'], { g: C.glow[4] });
      f.poly(
        [
          [x(-7.6), hip - 5],
          [x(7.6), hip - 5],
          [x(7.6), hip - 1],
          [x(-7.6), hip - 1],
        ],
        C.second,
        { b: 0.1 },
      );
      f.ell(x(1), hip - 3, 1.9, 1.9, C.glow);
    },
    head(f, x, y, C, o) {
      if (!o.bare) {
        // The hood ends in a long point that hangs down behind.
        f.cap(x - 4, y - 9, x - 13, y - 9, 4, 2.4, C.second, { b: -0.05 });
        f.cap(x - 13, y - 9, x - 16, y, 2.4, 0.9, C.second, { b: -0.1 });
        hood(f, x, y, C.second, { tip: 1, deep: 0.2 });
      }
      face(f, x, y + 0.6, C, { ...o, wide: 5.7, mouth: false });
      // Cloth over the mouth and nose.
      f.poly(
        [
          [x - 6, y + 1.2],
          [x + 1.4, y + 0.4],
          [x + 6.4, y + 1.2],
          [x + 5.4, y + 6.6],
          [x + 1.4, y + 9],
          [x - 4.6, y + 6.6],
        ],
        C.dark,
        { folds: 1.1, b: 0.14 },
      );
      if (!o.bare)
        f.poly(
          [
            [x - 7, y - 8],
            [x + 7.2, y - 8],
            [x + 7.8, y - 3.4],
            [x + 1, y - 4.8],
            [x - 6.8, y - 3],
          ],
          C.second,
          { round: 0.8 },
        );
    },
    over(f, A, C) {
      collar(f, A, C.second, 9.4, 5, { folds: 1.3, b: 0.04 });
      f.ell(A.x(1), A.sh + 3, 1.7, 1.7, C.glow);
    },
  },
  trickster: {
    fire: 1,
    legs(f, A, C, o) {
      legs(f, A, C, { cloth: C.blue, ...o });
    },
    sleeve: 'red',
    cuff: 'white',
    glove: 'skin',
    body(f, A, C) {
      const { x, sh, hip } = A;
      trunk(f, A, C.blue);
      skirt(f, A, C.blue, { long: 7, folds: 2.6, rag: 2.4, wide: 10.4 });
      // Diamonds all over, as players on a market wear them.
      for (let j = 0; j < 5; j++)
        for (let i = -2; i < 3; i++) {
          const X = x(i * 5 + (j % 2 ? 2.5 : 0)),
            Y = sh + 2 + j * 3.6;
          if (Math.abs(i * 5 + (j % 2 ? 2.5 : 0)) < 7 && Y < hip + 3) f.dots(X - 1, Y - 1, ['.r.', 'rrr', 'rrr', '.r.'], { r: C.red[4] });
        }
      belt(f, A, C.dark, C.gold);
      // A ruff.
      for (let i = -6; i <= 6; i += 3) f.ell(x(i), A.sh + 0.4, 2.3, 2.1, C.white, { b: i < 0 ? 0.1 : 0 });
    },
    hairBack(f, x, y, C, fem) {
      hairBack(f, x, y, C.hair, { long: fem ? 12 : 6 });
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, o);
      domino(f, x, y, C);
      if (!o.beard && !o.fem) f.dots(x - 2, y + 3, ['hh...hh', '.hh.hh.', '.......', '..hh...', '..hh...'], { h: C.hair[1] });
      if (o.bare) return;
      // A soft cap in two colours. Its end hangs down with a star on it.
      f.ell(x - 0.4, y - 5.4, 8.6, 6.4, C.blue, { clip: (X, Y) => Y < y - 3.6 });
      f.cap(x - 1, y - 10, x + 8, y - 15, 4.8, 3.4, C.red, { b: 0.06 });
      f.cap(x + 8, y - 15, x + 14, y - 8, 3.2, 1.1, C.red);
      f.poly(
        [
          [x - 9, y - 6],
          [x + 8.4, y - 6],
          [x + 8.6, y - 3.6],
          [x - 9.2, y - 3.6],
        ],
        C.gold,
      );
      f.dots(x + 12, y - 8, ['..g..', 'ghhhg', '.hwh.', 'gh.hg'], { g: C.gold[3], h: C.gold[5], w: '#ffffff' });
    },
  },

  // ---------- ranger and mage: the woods by night
  moonbow: {
    orb: 1,
    back(f, A, C) {
      cloak(f, A, C.blue, { wide: 12, end: 8, b: -0.2 });
      quiver(f, A, C);
    },
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.beard, ...o }),
    sleeve: 'blue',
    cuff: 'leather',
    glove: 'skin',
    body(f, A, C) {
      const { x, hip } = A;
      trunk(f, A, C.blue);
      coat(f, A, C.blue, { wide: 11, end: 8, trim: C.steel });
      strap(f, A, C);
      belt(f, A, C.leather, C.steel);
      leaves(f, A, C.green);
      f.dots(x(-6) - 1, hip + 3, ['.g.', 'ghg', '.g.'], { g: C.steel[3], h: C.steel[5] });
      f.dots(x(6), hip + 5, ['.g.', 'ghg', '.g.'], { g: C.steel[3], h: C.steel[5] });
    },
    hairBack(f, x, y, C, fem) {
      hairBack(f, x, y, C.hair, { long: fem ? 15 : 11 });
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, o);
      if (o.bare) return;
      banded(f, x, y, C.hair, C.leather);
      // A new moon that stands over the brow.
      const X = x + 0.5,
        Y = y - 12;
      f.ell(X, Y, 6, 6, C.gold, { b: 0.3, clip: (a, b) => (a - X - 3.2) ** 2 + (b - Y + 1.4) ** 2 > 25 });
      f.ell(x + 0.5, y - 5, 1.6, 1.6, C.gold);
    },
  },
  owlcaller: {
    robe: 1,
    fire: 1,
    back(f, A, C) {
      quiver(f, A, C);
    },
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.green, ...o }),
    sleeve: 'green',
    cuff: 'leather',
    glove: 'skin',
    body(f, A, C) {
      gown(f, A, C.green, { wide: 11.5, trim: C.leather });
      trunk(f, A, C.green, { folds: 1.2 });
      strap(f, A, C);
      belt(f, A, C.leather, C.gold);
      pelt(f, A, C.beard);
    },
    hairBack(f, x, y, C, fem) {
      hairBack(f, x, y, C.hair, { long: fem ? 14 : 6 });
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, o);
      if (!o.beard && !o.fem) beard(f, x, y, C.hair, { long: 5, wide: 5.6 });
      if (o.bare) return;
      // A tall felt hat without a brim, tied round with a cord, and two feathers in the cord.
      for (const [a, b] of [
        [-7, -17],
        [-11, -13],
      ]) {
        f.cap(x - 5, y - 7, x + a, y + b, 1.9, 0.8, C.white);
        f.box(x + a, y + b, 1, 3, C.dark[2]);
      }
      f.poly(
        [
          [x - 8.6, y - 4],
          [x - 6.4, y - 12],
          [x + 0.6, y - 17],
          [x + 6, y - 11],
          [x + 8.2, y - 4],
        ],
        C.green,
        { round: 0.85, b: 0.06 },
      );
      f.poly(
        [
          [x - 9, y - 6.4],
          [x + 8.4, y - 6.4],
          [x + 8.6, y - 3.4],
          [x - 9.2, y - 3.4],
        ],
        C.leather,
      );
    },
    over(f, A, C) {
      // The owl on the shoulder.
      const x = A.x(12),
        y = A.sh - 7;
      f.ell(x, y + 1, 4.2, 5.8, C.leather, { b: 0.06 });
      f.ell(x, y + 2.4, 2.4, 3.6, C.white, { line: false, b: -0.05 });
      f.ell(x, y - 4.6, 4.1, 3.6, C.leather, { b: 0.1 });
      f.dots(x - 4, y - 9, ['l......l', 'll....ll'], { l: C.leather[3] });
      f.dots(x - 3, y - 6, ['yyy.yyy', 'yky.yky', 'yyyoyyy', '...o...'], { y: '#ffe070', k: '#16121a', o: '#d08030' });
    },
  },

  // ---------- ranger and cleric: mail under skins, and the sun on the chest
  stagwarden: {
    mail: 1,
    back(f, A, C) {
      cloak(f, A, C.green, { wide: 13, end: 4, b: -0.16 });
    },
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.beard, ...o }),
    sleeve: 'steel',
    cuff: 'leather',
    glove: 'skin',
    body(f, A, C) {
      hauberk(f, A, C);
      surcoat(f, A, C.green, { wide: 5.6, long: 8 });
      sun(f, A.x(0.6), A.sh + 7, C.gold, 2.5);
      belt(f, A, C.leather, C.gold);
      collar(f, A, C.green, 9.6, 4, { folds: 1.4, b: 0.08 });
    },
    hairBack(f, x, y, C, fem) {
      hairBack(f, x, y, C.hair, { long: fem ? 14 : 8 });
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, o);
      if (!o.beard && !o.fem) beard(f, x, y, C.hair, { long: 4, wide: 5.6 });
      if (o.bare) return;
      antlers(f, x - 0.4, y + 1, C.beard);
      // The cap that the antlers are tied to.
      f.ell(x - 0.4, y - 3.6, 8.6, 7.4, C.leather, { clip: (X, Y) => Y < y - 3.6 });
      f.poly(
        [
          [x - 9, y - 5.6],
          [x + 8.4, y - 5.6],
          [x + 8.6, y - 3],
          [x - 9.2, y - 3],
        ],
        C.green,
        { b: 0.1 },
      );
      f.ell(x + 1, y - 5, 1.8, 1.8, C.gold);
    },
  },
  wolfpriest: {
    mail: 1,
    back(f, A, C) {
      cloak(f, A, C.beard, { wide: 13, end: 7, b: -0.16, rag: 2.4 });
    },
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.leather, ...o }),
    sleeve: 'steel',
    cuff: 'leather',
    glove: 'skin',
    body(f, A, C) {
      const { x, hip } = A;
      hauberk(f, A, C);
      surcoat(f, A, C.second, { wide: 5, long: 9 });
      cross(f, A, C.gold, 5);
      belt(f, A, C.leather, C.gold);
      // A horn to call the others with.
      f.cap(x(-4), hip, x(-9), hip + 4, 1.1, 1.9, C.white);
      f.cap(x(-9), hip + 4, x(-12), hip + 1, 1.9, 2.6, C.white);
      pelt(f, A, C.beard);
      // Its paws are tied over the chest.
      for (const s of [-1, 1]) f.cap(x(s * 6), A.sh + 2, x(s * 2), A.sh + 7, 2, 1.6, C.beard);
    },
    hairBack(f, x, y, C, fem) {
      hairBack(f, x, y, C.hair, { long: fem ? 13 : 5 });
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, { ...o, frown: !o.fem });
      if (!o.beard && !o.fem) f.dots(x - 4, y + 3, ['h.......h', 'hh.....hh', '.hhhhhhh.', '..hhhhh..'], { h: C.hair[2] });
      if (o.bare) return;
      // The head of a wolf over their own, with its ears up and its nose over the brow.
      const R = C.beard;
      for (const s of [-1, 1]) {
        f.poly(
          [
            [x + s * 8.6, y - 8],
            [x + s * 8, y - 17],
            [x + s * 2.6, y - 11],
          ],
          R,
          { b: s < 0 ? 0.1 : -0.06 },
        );
        f.poly(
          [
            [x + s * 7.4, y - 10],
            [x + s * 7.2, y - 14],
            [x + s * 4.6, y - 11],
          ],
          C.skin,
          { line: false, b: -0.3 },
        );
      }
      f.ell(x - 0.4, y - 5, 9.4, 7.6, R, { clip: (X, Y) => Y < y - 3.6 || X < x - 5.6 || X > x + 6.4 });
      f.poly(
        [
          [x - 3, y - 9],
          [x + 5, y - 9],
          [x + 4, y - 2.6],
          [x - 1.4, y - 2.6],
        ],
        R,
        { round: 0.9, b: 0.14 },
      );
      f.box(x, y - 4, 3, 2, '#1c1620');
      f.dots(x - 5, y - 8, ['kk......kk', '.ky....yk.'], { k: R[0], y: '#ffd050' });
      f.dots(x - 3, y - 3, ['w.......w'], { w: '#ffffff' });
    },
  },
};

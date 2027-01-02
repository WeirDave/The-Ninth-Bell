// What the finds and the smith's work look like on somebody. The pieces go over the way a person is usually dressed (see figures.js), so that the colours of
// the look, the beard of a dwarf and the ears of an elf can still be seen. Everything is measured from the stance, and so it fits every people.
import { ramp } from './model.js';
import { blend } from './shade.js';
import { belt, cloak, collar, hairBack, hairTop, hood, pauldron, plate, quiver, skirt, strap, trunk } from './figures.js';

const { abs, hypot, max, min, round } = Math;
/** The light round a find: the colours of its number on the page about a person, and green for a find without a number. */
export const toneOf = n => (n > 2 ? '#ffb050' : n === 2 ? '#c080ff' : n === 1 ? '#58b8ff' : '#6ad46a');
/** The colours that belong to the finds. Two and a third between them are metal. */
const R = {
  plate: ramp('ffe9a8', '7c4c20', 'd8a84c'),
  mail: ramp('b4d4ea', '24465e', '5488ac'),
  coat: ramp('6e6a9c', '2a2844'),
  lining: ramp('b478d0', '54286c'),
  cloak: ramp('b452c8', '54207a'),
  helm: ramp('a8c0e0', '24344e', '5c789e'),
  hood: ramp('6484ac', '222e50'),
  quarry: ramp('9a94a4', '34303e', '625c6e'),
  greaves: ramp('b0d0f4', '2a4468', '6088b8'),
  breeches: ramp('3e6cc4', '223a78'),
  boots: ramp('e8a848', '8c5020'),
  slippers: ramp('58baa4', '22605c'),
  gold: ramp('ffdc70', '9a6420'),
  gate: ramp('6c4ca8', '2e1c58'),
  silver: ramp('dce6f8', '4c5674', '98a4c0'),
  wing: ramp('ffffff', '9aa8c8'),
  iron: ramp('5c5668', '1c1826'),
  shine: ramp('fff4b0', 'ff9a30'),
  hose: ramp('7a6c90', '443a58'),
  bronze: ramp('e8a868', '5c3020', 'b06a38'),
  soot: ramp('5c566e', '1c1824', '383244'),
  moss: ramp('5cae5e', '1e4630'),
  way: ramp('b080f8', '43217c'),
  crown: ramp('9aa4b6', '2c3244', '5a6478'),
  beads: ramp('f06050', '7a1a28'),
};
/** What the hands are covered with, for the finds that have colours of their own. */
export const glovesOf = W => ({ founder: R.bronze, quiver: R.moss })[W.hands] || R.quarry;
/** Whether somebody wears a find that hangs behind them in place of their own cloak. */
export const cloaked = W => W.armour === 'cloak' || W.armour === 'soot';
const EMBER = ['#ff8a30', '#ffc850'];
/** The two legs: where each begins, where its knee is, and how much darker it is. The same as in `legs`. */
const LEGS = [
  [4.4, 5.6, -0.16],
  [-4.4, -4.9, 0],
];
const ROBES = ['isaude', 'sunstaff', 'corvin', 'orb', 'warmage', 'oracle', 'theurge', 'owlcaller'],
  QUIVERS = ['longbow', 'blades', 'wren', 'moonbow', 'owlcaller'];
/** The colour that somebody of each look is known by. It stays visible under mail and plate. */
const OWN = {
  brannoc: 'red',
  axe: 'red',
  vigil: 'second',
  shield: 'second',
  longbow: 'green',
  blades: 'green',
  isaude: 'habit',
  sunstaff: 'red',
  corvin: 'blue',
  orb: 'blue',
  wren: 'green',
  knives: 'red',
  rapier: 'second',
  spellsword: 'blue',
  warmage: 'second',
  brigand: 'red',
  cutthroat: 'second',
  crusader: 'second',
  warpriest: 'red',
  oracle: 'blue',
  theurge: 'second',
  gravewarden: 'green',
  almoner: 'second',
  shade: 'second',
  trickster: 'blue',
  moonbow: 'blue',
  owlcaller: 'green',
  stagwarden: 'green',
  wolfpriest: 'second',
};

/** Runs `paint` and gives the places of the dots that it changed. With `tone` the line round them shines in that colour. */
function traced(f, paint, tone = null) {
  const was = [...f.c];
  paint();
  const L = [];
  f.c.forEach((c, o) => {
    if (c && c !== was[o]) L.push(o);
  });
  if (tone) for (const o of L) f.halo[o] = [tone, f.c[o]];
  return L;
}
/** Rings of mail on whatever `paint` puts down in the colours `M`. */
export function rings(f, M, paint) {
  for (const o of traced(f, paint)) {
    const i = M.indexOf(f.c[o]),
      x = o % f.w,
      y = (o / f.w) | 0;
    if (i > 1 && y % 2) f.c[o] = M[(x + (y >> 1)) % 2 ? max(1, i - 2) : min(5, i + 1)];
  }
}
const gem = (f, x, y, t) => f.dots(x - 1, y - 1, ['.d.', 'dwd', '.d.'], { d: t, w: blend(t, '#ffffff', 0.75) });

/** How the clothes make room for what is worn on the legs and feet: a robe ends higher, and a skirt is shorter. */
export function roomFor(A, W, robe) {
  if (!W.legs && !W.feet) return A;
  const short = A.leg < 12;
  return {
    ...A,
    tuck: W.legs ? (short ? 0.5 : 0.72) : short ? 0.7 : 1,
    foot: robe ? A.foot - round(W.legs ? A.leg * 0.52 : W.feet !== 'slippers' ? A.leg * 0.42 : min(5, A.leg * 0.4)) : A.foot,
  };
}

export function legwear(f, A, C, W, bare) {
  const { x, hip, foot, leg } = A,
    knee = foot - leg * 0.5,
    shin = foot - knee,
    T = W.tone;
  for (const [a, k, b] of LEGS) {
    const X = x(k) + 0.3,
      slip = W.feet === 'slippers',
      boot = !!W.feet && !slip,
      far = W.feet === 'shortway',
      B = far ? R.way : R.boots;
    if (slip)
      traced(
        f,
        () => {
          f.cap(x(k), knee, X, foot - 3, 2.8, 2.2, bare ? C.skin : R.hose, { b });
          if (bare) f.ell(X + 1.6, foot - 1.4, 4.5, 2.6, C.skin, { b, clip: (i, j) => j < foot });
          f.ell(X + 1.7, foot - 1.2, 4.9, 2.6, R.slippers, { b: b + 0.06, clip: (i, j) => j < foot });
          f.cap(X + 5.4, foot - 1.8, X + 7, foot - 4, 1.3, 0.9, R.slippers, { b, line: false });
          f.box(X + 6, foot - 6, 2, 2, R.gold[4]);
          f.box(X - 2, foot - 4, 4, 1, R.gold[5]);
        },
        T.feet,
      );
    if (W.legs === 'breeches') {
      const end = boot ? knee + 1 : knee + shin * 0.5;
      f.cap(x(a), hip, x(k), knee, 3.9, 3.7, R.breeches, { b });
      f.cap(x(k), knee, X, end, 3.7, 3, R.breeches, { b });
      for (let y = hip + 1; y < end; y++)
        f.box(x(a + (k - a) * min(1, (y - hip) / (knee - hip))) + (b ? 1 : -2), y, 1, 1, R.gold[y % 3 ? 4 : 3]);
      if (!boot)
        f.poly(
          [
            [X - 3.4, end - 0.4],
            [X + 3.4, end - 0.4],
            [X + 3.2, end + 1.6],
            [X - 3.2, end + 1.6],
          ],
          R.gold,
          { round: 0.6, b },
        );
    }
    if (boot)
      traced(
        f,
        () => {
          f.cap(X, knee + 2, X, foot - 4, 3, 2.7, B, { b });
          f.ell(X + 1.8, foot - 1.5, 5, 3.1, B, { b, clip: (i, j) => j < foot });
          f.box(X - 2, foot - 1, 8, 1, B[1]);
          f.poly(
            [
              [X - 4.2, knee],
              [X + 4.2, knee],
              [X + 3.4, knee + 3],
              [X - 3.4, knee + 3],
            ],
            far ? R.silver : B,
            { round: 0.7, b: b + 0.2 },
          );
          // Boots of the Short Way have a star on them in place of a wing.
          if (far) {
            f.dots(X - 1, foot - 6, ['.d.', 'dwd', '.d.'], { d: '#e0c0ff', w: '#ffffff' });
            return;
          }
          // A small wing at the heel. The other one is behind the leg.
          const h = foot - 4;
          if (!b) {
            f.poly(
              [
                [X - 1.6, h + 2],
                [X - 6.6, h - 1],
                [X - 8, h - 5.6],
                [X - 4.6, h - 3.8],
                [X - 1.4, h - 1.6],
              ],
              R.wing,
              { round: 0.4, b: 0.16 },
            );
            f.dots(X - 6, h - 3, ['d...', '.dd.', '...d'], { d: R.wing[2] });
          }
        },
        T.feet,
      );
    if (W.legs === 'greaves')
      traced(
        f,
        () => {
          f.cap(X, knee + 1, X, foot - 4.4, 3.4, 2.7, R.greaves, { b: b + 0.04 });
          f.box(X, knee + 3, 1, max(1, shin - 8), R.greaves[5]);
          f.box(X + 1, knee + 3, 1, max(1, shin - 8), R.greaves[2]);
          f.ell(X, knee, 3.7, 2.9, R.gold, { b: b + 0.06 });
          f.box(X, knee - 1, 1, 2, T.legs);
        },
        T.legs,
      );
  }
}

/** What an arm is dressed in. */
export function sleeves(W, own) {
  const r =
      {
        plate: { sleeve: R.plate, cuff: R.plate },
        chain: { sleeve: R.mail },
        shadow: { sleeve: R.coat, cuff: R.coat },
        casting: { sleeve: R.bronze, cuff: R.bronze },
      }[W.armour] || {},
    Q = glovesOf(W);
  return { ...own, ...r, ...(W.armour === 'plate' ? { glove: R.plate } : {}), ...(W.hands ? { cuff: Q, glove: Q } : {}) };
}
/** The wide cuff of a gauntlet, on the way from the hand to the elbow. */
export function gauntlet(f, W, to, side, r, raised = false) {
  if (!W.hands) return;
  const [x, y] = to,
    d = side > 0 ? [-1, -0.55] : raised ? [1, -0.35] : [-0.1, -1],
    n = hypot(...d),
    at = q => [x + (d[0] / n) * q, y + (d[1] / n) * q];
  traced(
    f,
    () => {
      f.cap(...at(6.4), ...at(4), r + 1.4, r + 0.8, R.gold, { b: 0.05 });
      f.cap(...at(4.8), ...at(1), r + 1.2, r, glovesOf(W));
      if (side < 0) f.ell(x, y, 3.2, 3, glovesOf(W), { b: 0.06 });
    },
    W.tone.hands,
  );
}
/** The fist of a gauntlet round what is held. */
export function ironFist(f, [x, y], W) {
  traced(
    f,
    () => {
      f.ell(x - 0.3, y, 3.5, 3.1, glovesOf(W), { b: 0.1 });
      f.dots(x - 3, y - 1, ['.dhdhd', '......', '.g..g.'], { d: glovesOf(W)[1], h: glovesOf(W)[5], g: R.gold[4] });
    },
    W.tone.hands,
  );
}

/** The Cloak of Protection and the Mantle of Soot hang behind somebody in place of their own. Sparks still glow in the soot. */
export function mantle(f, A, C, spr, W) {
  if (W.armour === 'soot') {
    const wide = ROBES.includes(spr) ? 17 : 15,
      { x, sh, foot } = A;
    cloak(f, A, R.soot, { wide, end: 1, b: -0.06 });
    for (const [i, j] of [
      [-0.86, 0.5],
      [-0.8, 0.76],
      [0.84, 0.6],
      [0.8, 0.86],
      [-0.7, 0.93],
    ])
      f.box(x(wide * i), sh + (foot - sh) * j, 1, 1, EMBER[round(j * 10) % 2]);
    if (QUIVERS.includes(spr)) quiver(f, A, C);
    return;
  }
  const wide = ROBES.includes(spr) ? 16.5 : 14.5,
    { x, foot } = A;
  cloak(f, A, R.cloak, { wide, end: 3, b: -0.1 });
  f.poly(
    [
      [x(-wide + 0.4), foot - 6],
      [x(wide - 0.4), foot - 6],
      [x(wide - 0.2), foot - 4.4],
      [x(-wide + 0.2), foot - 4.4],
    ],
    R.gold,
    { round: 0.7, line: false },
  );
  if (QUIVERS.includes(spr)) quiver(f, A, C);
}
const lapels = (f, A) => {
  const { x, sh, hip } = A,
    end = hip + 9 * (A.tuck || 1);
  for (const s of [-1, 1])
    f.poly(
      [
        [x(s * 8.6), sh - 1],
        [x(s * 1.6), sh - 1],
        [x(s * 1), hip - 2],
        [x(s * 3.4), end],
        [x(s * 11), end],
        [x(s * 7.8), hip - 3],
      ],
      R.coat,
      { round: 0.7, b: s < 0 ? 0.1 : -0.06 },
    );
  return end;
};
const ARMOUR = {
  // The Reeve's Plate: gilded, with a sun on the breast.
  plate(f, A, C, spr) {
    const { x, sh, hip } = A,
      G = { ...C, steel: R.plate },
      O = C[OWN[spr]];
    plate(f, A, G);
    if (!ROBES.includes(spr))
      f.poly(
        [
          [x(-3.4), hip - 3],
          [x(4.4), hip - 3],
          [x(5), hip + 6],
          [x(0.8), hip + 8],
          [x(-3.6), hip + 6],
        ],
        O,
        { round: 0.5 },
      );
    f.dots(x(0.6) - 3, sh + 4, ['...h...', '.h.h.h.', '..hwh..', 'hhwwwhh', '..hwh..', '.h.h.h.', '...h...'], {
      h: R.plate[1],
      w: '#ffffff',
    });
    belt(f, A, C.leather, R.gold);
    collar(f, A, R.plate, 6.6, 4);
    f.box(x(-6), sh - 2, round(12 * A.w), 1, '#fff8d8');
  },
  // The Bellringer's Mail: blue steel rings, with a bell on the breast.
  chain(f, A, C, spr) {
    const { x, sh, hip } = A;
    rings(f, R.mail, () => {
      trunk(f, A, R.mail, { wide: 9 });
      skirt(f, A, R.mail, { long: 7, wide: 10.4 });
    });
    f.poly(
      [
        [x(-4), sh],
        [x(4.8), sh],
        [x(4.8), hip + 5],
        [x(0.6), hip + 8],
        [x(-4), hip + 5],
      ],
      C[OWN[spr]],
      { round: 0.5 },
    );
    if (QUIVERS.includes(spr)) strap(f, A, C);
    belt(f, A, C.leather, R.gold);
    collar(f, A, R.mail, 7.4, 4);
    f.dots(x(0.6) - 3, sh + 2, ['...h...', '..hhg..', '..hgg..', '..hgg..', '.hhggd.', '.gggdd.', '...k...'], {
      h: R.gold[5],
      g: R.gold[4],
      d: R.gold[2],
      k: R.gold[1],
    });
  },
  // Morrow's Own Casting: a breastplate poured in one piece, with the fire still in its cracks.
  casting(f, A, C, spr) {
    const { x, sh, hip } = A;
    plate(f, A, { ...C, steel: R.bronze });
    const G = { a: EMBER[0], b: EMBER[1] };
    f.dots(
      x(-6),
      sh + 3,
      [
        'a...........a',
        '.b.........b.',
        '.a...aba...a.',
        '..ab.b.b.ba..',
        '....ba.ab....',
        '.....a.a.....',
        '....b...b....',
        '...a.....a...',
      ],
      G,
    );
    f.box(x(0.6), hip - 4, 1, 3, EMBER[1]);
    belt(f, A, C.dark, R.bronze);
    if (!ROBES.includes(spr))
      f.poly(
        [
          [x(-3), hip],
          [x(4), hip],
          [x(4.4), hip + 6],
          [x(0.6), hip + 8],
          [x(-3.4), hip + 6],
        ],
        C[OWN[spr]],
        { round: 0.5 },
      );
    collar(f, A, R.bronze, 6.6, 4);
  },
  // The Coat of Nine Pockets, buttoned and with a violet lining.
  shadow(f, A, C, spr) {
    const { x, sh, hip } = A;
    f.poly(
      [
        [x(-3), sh],
        [x(4), sh],
        [x(4), hip + 4],
        [x(-3), hip + 4],
      ],
      R.lining,
      { round: 0.5 },
    );
    const end = lapels(f, A),
      G = R.silver;
    if (QUIVERS.includes(spr)) strap(f, A, C);
    belt(f, A, C.dark, R.silver);
    for (const [a, y] of [
      [-7, sh + 4],
      [3, sh + 4],
      [-7, hip + 0.5],
      [5, hip + 0.5],
    ])
      if (y + 3 < end + 2) f.dots(x(a), y, ['hhhh', 'd..d', 'd.wd', '.dd.'], { h: G[4], d: R.coat[1], w: G[5] });
    f.poly(
      [
        [x(-8), sh - 3.4],
        [x(-2), sh - 1.4],
        [x(-1.4), sh + 4],
        [x(-7.6), sh + 1.4],
      ],
      R.lining,
      { b: 0.1 },
    );
    f.poly(
      [
        [x(8.4), sh - 3.4],
        [x(3), sh - 1.4],
        [x(2.4), sh + 4],
        [x(8), sh + 1.4],
      ],
      R.lining,
      { b: -0.06 },
    );
  },
};
/** What lies on the shoulders goes over the arms. */
const SHOULDERS = {
  plate(f, A) {
    const { x, sh } = A;
    for (const s of [1, -1]) {
      pauldron(f, A, s, R.plate, s < 0 ? 0.08 : -0.08);
      f.box(x(s * 9.2) - 3, sh + 3, 7, 1, R.plate[1]);
      f.box(x(s * 9.2) - 2, sh - 2, 3, 1, '#fff8d8');
    }
  },
  casting(f, A) {
    const { x, sh } = A;
    for (const s of [1, -1]) {
      pauldron(f, A, s, R.bronze, s < 0 ? 0.06 : -0.1);
      f.dots(x(s * 9.2) - 2, sh, ['a..b', '.ba.'], { a: EMBER[0], b: EMBER[1] });
    }
  },
  // A ragged collar over the shoulders, with sparks in it.
  soot(f, A, t) {
    const { x, sh, hip } = A;
    f.poly(
      [
        [x(-10), sh - 2],
        [x(-3), sh - 2],
        [x(-5), sh + 6],
        [x(-7.4), hip],
        [x(-10.4), hip - 3],
        [x(-14), hip + 3],
        [x(-14), sh + 6],
      ],
      R.soot,
      { folds: 1.3, b: 0.1 },
    );
    f.ell(x(9), sh + 2, 4.8, 4.8, R.soot);
    f.ell(x(-9), sh + 1.6, 5, 4.6, R.soot, { b: 0.12 });
    collar(f, A, R.soot, 9.6, 7, { folds: 1.6, b: 0.16 });
    for (const [i, j] of [
      [-10, 2],
      [-6, 5],
      [8, 1],
      [10, 4],
      [-12, 9],
      [4, 3],
    ])
      f.box(x(i), sh + j, 1, 1, EMBER[abs(i) % 4 ? 0 : 1]);
    f.ell(x(1), sh + 1.8, 2.3, 2.3, R.iron);
    gem(f, x(1), sh + 2, t);
  },
  chain(f, A) {
    const { x, sh } = A;
    rings(f, R.mail, () => {
      f.ell(x(8.8), sh + 2, 4.4, 4.4, R.mail, { b: -0.1 });
      f.ell(x(-8.8), sh + 2, 4.6, 4.6, R.mail, { b: 0.06 });
    });
  },
  shadow(f, A) {
    const { x, sh } = A;
    for (const s of [-1, 1]) {
      f.ell(x(s * 9), sh + 1.4, 4.4, 3.8, R.coat, { b: s < 0 ? 0.1 : -0.1 });
      f.box(x(s * 9) - 2, sh, 4, 1, R.silver[3]);
    }
  },
  // Thrown over the shoulders, with a clasp.
  cloak(f, A, t) {
    const { x, sh, hip } = A;
    f.poly(
      [
        [x(-10), sh - 2],
        [x(-4), sh - 2],
        [x(-6.4), sh + 5],
        [x(-9), hip + 1],
        [x(-14.6), hip + 2],
        [x(-14), sh + 6],
      ],
      R.cloak,
      { folds: 1.3, b: 0.06 },
    );
    f.box(x(-14), hip, round(5 * A.w), 1, R.gold[4]);
    f.ell(x(9), sh + 2, 4.8, 4.8, R.cloak, { b: -0.1 });
    f.ell(x(-9), sh + 1.6, 5, 4.6, R.cloak, { b: 0.08 });
    collar(f, A, R.cloak, 9.4, 6, { folds: 1.3, b: 0.1 });
    const n = round(9 * A.w);
    for (let i = -n; i <= n; i++) f.box(x(1) + i, sh + 5.4 - abs(i) * 0.4, 1, 1, i % 3 ? R.gold[4] : R.gold[2]);
    f.ell(x(1), sh + 1.8, 2.5, 2.5, R.gold);
    gem(f, x(1), sh + 2, t);
  },
};
export function armour(f, A, C, W, spr) {
  if (ARMOUR[W.armour]) traced(f, () => ARMOUR[W.armour](f, A, C, spr), W.tone.armour);
}
export function shoulders(f, A, W) {
  if (W.armour) traced(f, () => SHOULDERS[W.armour](f, A, W.tone.armour), W.tone.armour);
  // The smith's work: brighter rims on the shoulders, then along the collar as well, and then a stone.
  const n = W.a,
    { x, sh, hip } = A,
    c = n > 2 ? '#ffd070' : n > 1 ? '#dcb8ff' : '#a8d4ff';
  if (!n) return;
  for (const s of [-1, 1]) {
    const X = x(s * 9.2) - 3;
    f.dots(X, sh - 3, ['..ccc..', '.c...c.', 'c.....c'], { c });
  }
  // A veil hides the shoulders and the collar of some, so the belt shines too.
  if (n > 1) {
    for (let i = -6; i <= 7; i++) f.box(x(i * 0.95), sh + 4 - abs(i - 1) * 0.7, 1, 1, c);
    f.box(x(-6.6), hip - 5, round(13.4 * A.w), 1, c);
  }
  if (n > 2)
    traced(f, () => {
      f.ell(x(1), sh + 5.4, 2.6, 2.6, R.gold);
      gem(f, x(1), sh + 5.6, '#ff9a40');
      f.box(x(1) - 1, hip - 4, 3, 2, '#ff9a40');
    });
  if (n > 3) for (const s of [-1, 1]) gem(f, x(s * 9.2), sh + 1, '#ff9a40');
}
export function amulet(f, A, W, low) {
  if (!W.neck) return;
  const { x, sh } = A,
    y = sh + (low ? 9 : 6);
  // Thirty-one beads in a long loop, with a cross at the end.
  if (W.neck === 'beads') {
    traced(
      f,
      () => {
        for (let i = 1; i < 7; i++)
          for (const s of [-1, 1]) if (!low || i < 3) f.box(x(1) + s * i, y + 1 - i, 1, 1, R.beads[i % 2 ? 5 : 3]);
        f.box(x(1), y + 2, 1, 6, R.gold[5]);
        f.box(x(1) - 2, y + 4, 5, 1, R.gold[4]);
        f.box(x(1), y + 1, 1, 1, W.tone.neck);
      },
      W.tone.neck,
    );
    return;
  }
  if (!low) for (let i = 1; i < 6; i++) for (const s of [-1, 1]) f.box(x(1) + s * i, y - 1 - i, 1, 1, R.gold[i % 2 ? 5 : 3]);
  f.ell(x(1) + 0.4, y + 1, 2.3, 2.4, R.gold);
  gem(f, x(1), y + 1, W.tone.neck);
}

const HATLESS = ['axe', 'blades', 'orb', 'shield', 'sunstaff', 'spellsword', 'brigand', 'oracle'];
/** Something for the head in place of a hat, a hood or a cap. `head` paints the way somebody is usually seen, and leaves the hat away if told so. */
export function headwear(f, x, y, C, W, { spr, beard, head }) {
  const t = W.tone.head;
  if (W.head === 'warden') {
    // An iron helm that covers the cheeks, with a crown of nine points forged to it.
    head({ bare: true, covered: true });
    traced(
      f,
      () => {
        const H = R.crown;
        f.ell(x - 0.3, y - 2.6, 9, 9.4, H, { clip: (X, Y) => Y < y - 3 });
        f.poly(
          [
            [x - 9.4, y - 3],
            [x - 5, y - 3],
            [x - 4.4, y + 3],
            [x - 5.6, y + 8],
            [x - 9, y + 6],
          ],
          H,
          { b: -0.12, round: 0.6 },
        );
        if (!beard)
          f.poly(
            [
              [x + 6.4, y - 2],
              [x + 9, y - 2],
              [x + 8.8, y + 5],
              [x + 6.4, y + 7],
            ],
            H,
            { b: -0.3 },
          );
        f.box(x + 1, y - 3, 2, 4, H[4]);
        for (const [i, h] of [
          [-8, 6],
          [-4, 8],
          [0, 10],
          [4, 8],
          [8, 6],
        ])
          f.poly(
            [
              [x + i - 1.8, y - 5],
              [x + i, y - 5 - h],
              [x + i + 1.8, y - 5],
            ],
            R.gold,
            { round: 0.6 },
          );
        f.poly(
          [
            [x - 9.8, y - 6.6],
            [x + 9.6, y - 6.6],
            [x + 9.8, y - 3],
            [x - 9.8, y - 3],
          ],
          R.gold,
          { round: 0.9 },
        );
        for (const i of [-6, 7]) f.box(x + i, y - 5, 2, 2, R.beads[4]);
        gem(f, x + 1, y - 5, t);
      },
      t,
    );
  } else if (W.head === 'helm') {
    head({ bare: true, covered: true });
    traced(
      f,
      () => {
        const H = R.helm;
        f.ell(x - 0.3, y - 2.6, 9, 9.4, H, { clip: (X, Y) => Y < y - 3 });
        f.poly(
          [
            [x - 9.4, y - 3],
            [x - 5.6, y - 3],
            [x - 5, y + 3],
            [x - 6.4, y + 7.4],
            [x - 9, y + 5.6],
          ],
          H,
          { b: -0.12, round: 0.6 },
        );
        if (!beard)
          f.poly(
            [
              [x + 6.8, y - 2],
              [x + 9, y - 2],
              [x + 8.8, y + 4],
              [x + 6.8, y + 6],
            ],
            H,
            { b: -0.3 },
          );
        // The comb over the top, and the bars of a gate that are raised over the brow.
        f.box(x - 6, y - 8, 12, 2, H[3]);
        f.cap(x - 6.4, y - 8.6, x - 1, y - 12, 1, 1.9, R.gold, { line: false, b: 0.1 });
        f.cap(x - 1, y - 12, x + 4.6, y - 8.8, 1.9, 1, R.gold, { line: false, b: -0.1 });
        f.poly(
          [
            [x - 9.6, y - 6.4],
            [x + 9.4, y - 6.4],
            [x + 9.8, y - 2.8],
            [x - 9.8, y - 2.8],
          ],
          R.gold,
          { round: 0.9 },
        );
        for (let i = -7; i < 9; i += 3) f.box(x + i, y - 5, 1, 2, R.gold[0]);
        f.box(x + 1, y - 3, 1, 4, H[4]);
        f.box(x + 2, y - 3, 1, 4, H[1]);
        gem(f, x + 1, y - 7, t);
      },
      t,
    );
  } else if (W.head === 'hood') {
    traced(f, () => hood(f, x, y, R.hood, { tip: 2 }), t);
    head({ bare: true, covered: true, narrow: true });
    traced(
      f,
      () => {
        f.poly(
          [
            [x - 8, y - 8.4],
            [x + 7.6, y - 8.4],
            [x + 8.4, y - 3.4],
            [x + 1, y - 5.4],
            [x - 7.4, y - 2.6],
          ],
          R.hood,
          { round: 0.8, b: 0.1 },
        );
        const S = R.silver;
        for (let i = -8; i < 9; i++) f.box(x + i, y - 3.6 - (1 - abs(i - 1) / 8) * 2, 1, 1, i % 3 ? S[4] : t);
        for (let j = -2; j < 8; j++) f.box(x - 8 + (j > 4 ? 1 : 0), y + j, 1, 1, j % 3 ? S[3] : t);
        gem(f, x + 1, y - 7, t);
      },
      t,
    );
  } else {
    const bare = !HATLESS.includes(spr);
    head({ covered: bare, bare });
    if (bare) hairTop(f, x, y, spr === 'corvin' ? C.beard : C.hair, { parting: 1 });
    traced(
      f,
      () => {
        const S = R.silver;
        f.poly(
          [
            [x - 8.8, y - 6.4],
            [x + 8.2, y - 6.4],
            [x + 8.2, y - 4],
            [x - 9, y - 4],
          ],
          S,
          { round: 0.95, b: -0.12 },
        );
        for (const [i, h] of [
          [-5, 3],
          [1, 6],
          [6, 3],
        ]) {
          f.box(x + i, y - 6 - h, 1, h, S[4]);
          f.box(x + i + 1, y - 5 - h, 1, h - 1, S[2]);
        }
        f.ell(x + 1.5, y - 6, 2, 2.4, S);
        gem(f, x + 1, y - 6, t);
      },
      t,
    );
  }
}
/** Long hair below a hat that has been taken off. */
export const locks = (f, x, y, C, spr) => {
  if (spr === 'corvin') hairBack(f, x, y, C.beard, { long: 8 });
};
/** The shoulders of the Hood of Listening. */
export function cape(f, A, W) {
  if (W.head !== 'hood') return;
  const { x, sh } = A;
  traced(
    f,
    () => {
      collar(f, A, R.hood, 9.4, 4.6, { folds: 1.3, b: 0.06 });
      for (let i = -8; i < 9; i++) f.box(x(1) + i, sh + 3.6 - abs(i) * 0.32, 1, 1, R.silver[i % 2 ? 4 : 2]);
    },
    W.tone.head,
  );
}

/** Where the other hand is with a find in it, or null for a shield, which hides the arm. */
export const reach = (A, W) => (W.offhand === 'lowgate' ? null : W.offhand === 'parry' ? [A.x(-14), A.sh + 9] : [A.x(-13), A.sh + 5]);
/** What the other hand holds. */
export function offhand(f, A, W, glove) {
  const { x, sh } = A,
    t = W.tone.offhand;
  if (W.offhand === 'lowgate') {
    // An arched gate with its bars down.
    const X = x(-12),
      Y = sh + 13,
      P = k => [
        [X - 8.8 + k, Y - 7],
        [X - 6 + k * 0.7, Y - 11.4 + k],
        [X, Y - 13.4 + k],
        [X + 6 - k * 0.7, Y - 11.4 + k],
        [X + 8.8 - k, Y - 7],
        [X + 8.4 - k, Y + 4],
        [X + 5 - k * 0.6, Y + 9.6 - k * 0.6],
        [X, Y + 13 - k * 1.2],
        [X - 5 + k * 0.6, Y + 9.6 - k * 0.6],
        [X - 8.4 + k, Y + 4],
      ];
    traced(
      f,
      () => {
        f.poly(P(0), R.silver, { round: 0.8 });
        f.poly(P(1.8), R.gate, { round: 0.75, b: 0.08 });
        const p = R.gold;
        for (const i of [-4, 0, 4]) {
          f.box(X + i - 0.5, Y - 9 + abs(i) * 0.5, 1, 14 - abs(i) * 0.5, p[4]);
          f.box(X + i + 0.5, Y - 9 + abs(i) * 0.5, 1, 14 - abs(i) * 0.5, p[1]);
          f.box(X + i - 0.5, Y + 5, 1, 2, p[5]);
        }
        for (const j of [-5, 0]) {
          f.box(X - 6, Y + j, 12, 1, p[4]);
          f.box(X - 6, Y + j + 1, 12, 1, p[1]);
        }
        f.ell(X, Y - 2, 2.9, 2.9, R.silver);
        gem(f, X, Y - 1.6, t);
      },
      t,
    );
    return;
  }
  const [X, Y] = reach(A, W);
  if (W.offhand === 'parry') {
    traced(
      f,
      () => {
        f.cap(X + 0.8, Y + 1.6, X + 1.6, Y + 4, 1.4, 1.6, R.iron);
        f.cap(X - 1.4, Y - 4, X - 5, Y - 15, 1.9, 0.5, R.helm, { b: 0.1 });
        for (let i = 0; i < 10; i++) f.box(X - 2 - i * 0.33, Y - 5 - i, 1, 1, '#ffffff');
        f.cap(X - 5.4, Y - 2.6, X + 3.6, Y - 5, 1.2, 1.2, R.gold);
        f.box(X - 1, Y - 4, 1, 1, t);
      },
      t,
    );
    f.ell(X, Y, 2.6, 2.4, W.hands ? glovesOf(W) : glove);
  } else
    traced(
      f,
      () => {
        const L = Y + 5;
        f.cap(X - 2, Y + 2.4, X - 3, L, 0.6, 0.6, R.gold, { line: false });
        f.cap(X + 1.4, Y + 2.4, X + 2.4, L, 0.6, 0.6, R.gold, { line: false });
        f.poly(
          [
            [X - 1.6, L - 1.6],
            [X + 1, L - 1.6],
            [X + 4.4, L + 1.6],
            [X - 5, L + 1.6],
          ],
          R.gold,
        );
        f.poly(
          [
            [X - 4.4, L + 1.6],
            [X + 3.8, L + 1.6],
            [X + 3.2, L + 9],
            [X - 3.8, L + 9],
          ],
          R.shine,
          { round: 0.7, b: 0.2 },
        );
        f.ell(X - 0.3, L + 5.6, 1.7, 2.6, ramp('ffffff', 'fff0a0'), { line: false, b: 0.5 });
        for (const i of [-4.6, 3.4]) f.cap(X + i, L + 2, X + i * 0.86, L + 8.6, 0.6, 0.6, R.gold, { line: false });
        f.poly(
          [
            [X - 5, L + 8.6],
            [X + 4.4, L + 8.6],
            [X + 4, L + 10.8],
            [X - 4.6, L + 10.8],
          ],
          R.gold,
        );
      },
      '#ffb050',
    );
}
/** A weapon with the light of a find, and with the smith's work: a brighter edge from +2, and sparks on it from +3. */
export function gleam(f, W, paint) {
  const L = traced(f, paint, W.tone.weapon);
  if (W.w < 2) return;
  const own = new Set(L),
    rim = L.filter(o => !own.has(o - 1) || !own.has(o - f.w));
  for (const o of rim) {
    const c = blend(f.c[o], '#ffffff', W.w > 2 ? 0.62 : 0.4);
    if (f.halo[o]) f.halo[o][1] = c;
    f.c[o] = c;
  }
  if (W.w > 2)
    for (const q of [0.12, 0.3, 0.52]) {
      const o = rim[(rim.length * q) | 0],
        s = '#fff4c8';
      for (const d of [0, -1, 1, f.w, -f.w]) if (f.c[o + d]) f.c[o + d] = d ? s : '#ffffff';
    }
}

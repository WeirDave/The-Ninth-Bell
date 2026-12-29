// The four kinds of trap in the halls: what gives each away, and what is said when it goes off. No drawing.

/** `sign` is what a thief sees before touching it, `hit` what it does to somebody who loses n hit points, and `loot` the trap parts that are left of one that was disarmed. */
export const TRAPS = {
  darts: {
    n: 'Darts',
    sign: 'A thin wire runs to a row of small holes in the wall. Darts.',
    hit: (m, n) => `Darts fly out of the wall. ${m} is hit in the shoulder and loses ${n} hit points.`,
    loot: 'the spring and the darts',
  },
  blade: {
    n: 'Blade',
    sign: 'A thin wire runs up to a long slot in the ceiling. A blade.',
    hit: (m, n) => `A blade swings down from the ceiling. It cuts ${m}, who loses ${n} hit points.`,
    loot: 'the spring and the blade',
  },
  stones: {
    n: 'Falling stones',
    sign: 'A thin wire runs up to the ceiling, where the stones are loose.',
    hit: (m, n) => `The ceiling comes down on ${m}, who loses ${n} hit points.`,
    loot: 'the spring and the chain',
  },
  hooks: {
    n: 'Hooks',
    sign: 'A thin wire runs down to a row of slits in the floor. Hooks.',
    hit: (m, n) => `Hooks spring up out of the floor. They tear at the leg of ${m}, who loses ${n} hit points.`,
    loot: 'the spring and the hooks',
  },
};
const KINDS = Object.keys(TRAPS);
/** The kind of a trap follows from where it lies. It is not kept in the saved game, so that traps on levels made by an older version have one too,
 *  and making a level rolls the same numbers as before. */
export function trapKind(S, t) {
  let h = (S.seed ^ Math.imul(S.depth, 0x9e3779b1) ^ Math.imul(t.x, 0x85ebca6b) ^ Math.imul(t.y, 0xc2b2ae35)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return KINDS[((h ^ (h >>> 15)) >>> 0) % KINDS.length];
}
export const hurtBy = (S, t) => t.dmg || 5 + S.depth * 2;

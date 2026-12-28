// The rooms before the stairs down on levels 1, 3 and 5. The other three levels end with a boss. Each of these has a name, a floor and enemies of
// its own, is harder than the rest of its level, and is held like a vault, so there is always a find that somebody in the party can wear.
// Plain data and no drawing.

/**
 * `n` is the name of the room. `told` is what the party sees as it comes in, for the screen before the fight, and has room for two lines there.
 * `pack` is who waits, the most important first. `plan` is the floor, one of PLANS.
 */
export const END_ROOMS = {
  1: {
    n: "The Doorward's Post",
    plan: 'post',
    pack: ['doorward', 'archer', 'skel', 'skel', 'archer', 'skel'],
    told: 'Somebody very large was told to let nobody through to the stairs. That was three hundred years ago, and nobody has told him to stop.',
  },
  3: {
    n: "The Bonesetters' Workshop",
    plan: 'workshop',
    pack: ['heap', 'mender', 'mender', 'guard', 'guard', 'hound', 'hound', 'archer'],
    told: 'Two Bonesetters are at work on something very large. It lies on more than one table. It is nearly finished, and it turns its head.',
  },
  5: {
    n: 'The Lamp Oil Cellar',
    plan: 'cellar',
    pack: ['slag', 'stoker', 'miner', 'cinder', 'stoker', 'miner', 'cinder', 'iron'],
    told: 'Barrels of lamp oil, enough for three hundred years of night shifts. Something made of hot slag is sitting among them, very still. So far.',
  },
};

/** The floors, as the plans in dungeon.js are written. Nothing is scattered over these. Each returns the square of the chest. */
export const PLANS = {
  // A gate of pillars with the chest behind it, or in it if a door is too close, and barrels where somebody may be pushed.
  post(c) {
    for (const x of [3, 7]) for (const y of [1, 4]) c.put(x, y, 'pillar');
    for (const [x, y] of [
      [1, 3],
      [9, 3],
      [1, 7],
      [9, 7],
    ])
      c.put(x, y, 'barrel');
    return c.int(2) ? [5, 1] : [5, 4];
  },
  // Two rows of stone tables.
  workshop(c) {
    for (const x of [1, 4, 8]) for (const y of [2, 7]) c.long(x, y, 1);
    c.put(1, 5, 'pillar');
    c.put(9, 5, 'pillar');
    return [5, 4];
  },
  // Barrels in two rings, far enough apart that one does not always light the next.
  cellar(c) {
    for (const [x, y] of [
      [2, 1],
      [5, 1],
      [8, 1],
      [2, 4],
      [8, 4],
      [2, 7],
      [5, 7],
      [8, 7],
    ])
      c.put(x, y, 'barrel');
    c.put(4, 3, 'pillar');
    c.put(6, 5, 'pillar');
    return [5, 4];
  },
};

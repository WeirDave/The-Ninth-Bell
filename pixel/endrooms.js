// The rooms before the stairs down on levels 1, 3 and 5. The other three levels end with a boss. Each of these has a name, a floor and enemies of
// its own, is harder than the rest of its level, and is held like a vault, so there is always a find that somebody in the party can wear.
// The one on level 4 is not before the stairs, where the abbot is. It takes the place of the vault, and nobody has to go through it.
// Plain data and no drawing.

/**
 * `n` is the name of the room. `told` is what the party sees as it comes in, for the screen before the fight, and has room for two lines there.
 * `pack` is who waits, the most important first. `plan` is the floor, one of PLANS.
 * With `plain`, everybody can see at the door which room it is, and nobody has to read it there.
 */
export const END_ROOMS = {
  1: {
    n: "The Doorward's Post",
    plan: 'post',
    pack: ['doorward', 'archer', 'skel', 'skel', 'archer', 'skel'],
    told: 'A huge dead guard stands in front of the stairs. Three hundred years ago he was ordered to let nobody through, and he still obeys.',
  },
  3: {
    n: "The Bonesetters' Workshop",
    plan: 'workshop',
    pack: ['heap', 'mender', 'mender', 'guard', 'guard', 'hound', 'hound', 'archer'],
    told: 'Two Bonesetters are building a huge monster out of bones. It is nearly finished, and it can already move.',
  },
  // The same enemies as in his cave in the 3D version: see `rally` in src/marks.js.
  4: {
    n: "Old Marrow's Lair",
    plan: 'lair',
    pack: ['marrow', 'gnoll', 'gnoll'],
    told: 'Gnawed bones lie at this door. The biggest troll in the mine sleeps here. His wounds close very fast, and only fire or acid stops that.',
    plain: 1,
  },
  5: {
    n: 'The Lamp Oil Cellar',
    plan: 'cellar',
    pack: ['slag', 'stoker', 'miner', 'cinder', 'stoker', 'miner', 'cinder', 'iron'],
    told: 'The cellar is full of barrels of lamp oil, which explode if they catch fire. A monster made of hot slag is sitting among them.',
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
  // An open cave with a few thick pillars, so that he can be led round them, and two heaps of bones.
  lair(c) {
    for (const x of [3, 7]) for (const y of [3, 6]) c.put(x, y, 'pillar');
    c.long(4, 1, 1);
    c.long(5, 8, 1);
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

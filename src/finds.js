// Where the encounters of the pixel version are found in the 3D version, and what stands there. The words are in pixel/story.js.
// A `prop` is a thing to click. `mon` is a figure to talk to, drawn like that monster, and `more` is what stands around it.
export const FINDS = {
  tam: {
    lv: 'l1',
    mon: 'zombie',
    role: 'Digging a trench',
    more: ['graveopen', 'graveopen'],
    j: 'I met a dead gravedigger, and came away with his ring.',
  },
  poorbox: { lv: 'l1', prop: 'poorbox', j: 'I stopped at the alms box for the poor.' },
  beds: { lv: 'l1', prop: 'smallbeds', j: 'I put thirty-one children to sleep.' },
  ropes: { lv: 'l1', prop: 'bellropes', j: 'I looked into the room of the bell-ringers.' },
  bread: { lv: 'l1', mon: 'monk', role: 'The abbey baker', more: ['bench'], j: 'I met Brother Pim, who is still baking.' },
  porter: { lv: 'l1', mon: 'monk', role: 'Behind his counter', more: ['bookshelf'], j: 'I told the porter that something was lost.' },
  clappers: { lv: 'l2', prop: 'clappers', j: 'I sent the eight bell tongues up to the chapel.' },
  soldiers: { lv: 'l2', prop: 'camp', j: 'I found the camp of the soldiers.' },
  skull: { lv: 'l2', prop: 'skullshelf', j: 'I disturbed Brother Leofric at his counting.' },
  book: { lv: 'l2', prop: 'chainedbook', j: 'I met a book that has to be kept on a chain.' },
  barber: { lv: 'l2', mon: 'monk', role: 'Barber and surgeon', more: ['bench'], j: 'I met the barber of the abbey.' },
  cat: { lv: 'l3', prop: 'cat', j: 'I met the abbey cat.' },
  canary: { lv: 'l3', prop: 'birdcage', j: 'I heard a small dead bird that is still singing.' },
  search: { lv: 'l3', mon: 'zombie', role: 'With a dark lantern', many: 3, j: 'I met seven of the dead with dark lanterns.' },
  dice: { lv: 'l4', mon: 'skeleton', role: 'Playing for no stakes', many: 2, more: ['crate'], j: 'I met two dead men at their dice.' },
  moulds: { lv: 'l5', prop: 'mouldrow', j: 'I read a name in the clay of nine broken moulds.' },
  slag: { lv: 'l5', prop: 'spill', j: 'I came to a stream of molten iron.' },
  scales: { lv: 'l5', prop: 'scales', j: 'I stood at a pair of scales as tall as a door.' },
  prints: { lv: 'l5', prop: 'prints', j: 'I found small wet footprints on a hot floor.' },
  journeyman: {
    lv: 'l5',
    mon: 'zombie',
    role: 'Waiting for his master',
    more: ['anvil'],
    j: 'I met a journeyman who was waiting for his master.',
  },
};
/** How many things there are to read on a level, beyond the three that every level has had from the beginning. */
export const PAGES = { l2: 2, l5: 3 };

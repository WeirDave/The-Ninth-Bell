// The pool of rooms. Each has a name, a purpose, and furniture and walls to go with it. A level takes its rooms from here: see makeLevel in dungeon.js.
// All of it is worked out from the name of a room and nothing is saved, so a level that was made before shows it too. Plain data and no drawing.

import { SHOP } from './lesson.js';

/**
 * `told` says what the room was for, on the screen before the fight. `long` are the things that stand where a plan has a tomb, `tall` stands where it has
 * a pillar, and `wall` are the pictures on its walls: see fittings.js and hangings.js. All of these only change the picture. A thing of either kind
 * covers and blocks exactly like the tomb or the pillar in its place.
 */
const room = (n, told, long, tall, ...wall) => [n, { told, long: long.split(' '), tall: tall.split(' '), wall }];
/** Said on the way in and before the fight. */
export const SILENCE =
  'The library of the monks. Four friars still look after it, and a spell of silence lies on the room. No sound can be heard in it, and nobody can cast spells or say prayers.';
/** `plan` gives a room a floor of its own, see ODD_ROOMS in dungeon.js. In a `silent` room nothing can be heard, and nobody can cast a spell or say a prayer: see `silence` in rules.js. `level` is the only level that has the room, `goal` what has to be done in every fight there, and `pack` its enemies. With `mirror` there is one of them for each of the party: see mirror.js. A room with `gloss` has a black, polished floor. */
const odd = (more, [n, t]) => [n, { ...t, ...more }];

export const POOL = {
  undercroft: {
    crypt: [
      room(
        'Crypt of the Lamplighters',
        'The monks who lit the lamps of the abbey are buried here.',
        'effigy',
        'lamps',
        'candles',
        'flame gold',
      ),
      room("The Mourners' Crypt", 'Families came here to sit beside their dead.', 'coffin pew', 'pillar', 'slab', 'tear black', 'candles'),
      room(
        'Crypt of the Three Priors',
        'Three priors of the abbey are buried here.',
        'effigy',
        'statue pillar',
        'saint',
        'key red',
        'slab',
      ),
      room('The Hall of Urns', 'The ashes of the monks are kept here, in urns.', 'urns', 'urns', 'urns', 'urn blue', 'urns'),
      room("The Novices' Crypt", 'Novices who died young are buried here.', 'coffin', 'twist', 'robes', 'candle white', 'slab'),
      room(
        'The Chapel of Saint Orrin',
        'The monks prayed to the founder of the abbey here.',
        'pew altar',
        'statue',
        'saint',
        'bell red',
        'candles',
      ),
      room(
        'Crypt of the Gardeners',
        'The gardeners of the abbey are buried here, among their tools.',
        'garden coffin',
        'twist',
        'spades',
        'tree green',
      ),
      room('The Choir Room', 'The monks practised their singing here.', 'pew', 'pillar', 'books', 'note blue', 'bell red'),
      room('The Washing Room', 'The dead were washed here before they were buried.', 'tub bier', 'square', 'basin', 'linen'),
      room('Crypt of the Nameless', 'Strangers whose names nobody knew are buried here.', 'coffin', 'square', 'dead', 'slab'),
      room(
        'The Candle Store',
        'The candles of the abbey were made and stored here.',
        'candles crates',
        'lamps',
        'candles',
        'flame gold',
        'jars',
      ),
      room('The Crematorium', 'The monks burned their dead here.', 'pyre bier', 'chimney', 'oven', 'urns', 'flame black'),
      room('The Scroll Room', 'The monks copied and stored their scrolls here.', 'desk', 'scrolls', 'scrolls', 'quill blue', 'books'),
      room("The Bell Ringers' Crypt", 'The ringers of the eight bells are buried here.', 'effigy bells', 'pillar', 'bells', 'bell red'),
      odd(
        { plan: 'crooked' },
        room(
          'The Crooked Room',
          'Hard rock was in the way here, so the walls were built crooked.',
          'coffin crates',
          'square',
          'slab',
          'tools',
          'candles',
        ),
      ),
      odd(
        { silent: true, plan: 'library', level: 1, goal: 'slay', pack: ['friar', 'friar', 'bard', 'bard'] },
        // The first of the pictures is the large one in a fight.
        room('The Quiet Room', SILENCE, 'shelf rolls desk', 'books scrolls', 'notice', 'books', 'scrolls'),
      ),
    ],
    vault: [
      room('The Alms Vault', 'Money for the poor was kept here.', 'coffer', 'square', 'safes', 'cup red'),
      room('The Reliquary', 'The bones of saints were kept here.', 'altar', 'statue', 'skulls', 'saint', 'sun gold'),
      room('The Tithe Room', 'The farmers paid their taxes to the abbey here.', 'desk crates', 'crates', 'safes', 'scales green', 'books'),
      room('The Sealed Vestry', 'The best robes of the priests were kept here.', 'clothes', 'twist', 'robes', 'cup white'),
    ],
    quiet: [
      room('The Prayer Room', 'The monks prayed alone here.', 'pew', 'statue', 'saint', 'candles', 'sun blue'),
      room('The Old Storeroom', '', 'crates', 'crates', 'jars'),
      room('An Empty Crypt', 'These graves were never used.', 'grave', 'square', 'slab'),
    ],
    boss: [room("The Prior's Chapel", '', 'pew altar', 'pillar', 'saint', 'bell red', 'candles')],
    end: [room("The Doorward's Post", '', 'crates', 'square', 'arms', 'shield red', 'arms')],
  },
  ossuary: {
    crypt: [
      room('The Hall of Hands', 'The bones of hands and arms were kept here.', 'bones', 'bones', 'hands', 'hand black'),
      room('The Ribbed Vault', 'The builders lined this room with ribs.', 'bones coffin', 'bones', 'ribs'),
      room('The Choir of Skulls', 'The skulls of the singers were put here, in their old places.', 'pew', 'skulls', 'skulls', 'note black'),
      room('The Sorting Room', 'The monks sorted the bones here, by their kind.', 'boneboard crates', 'square', 'hands', 'skulls', 'jars'),
      room('The Bone Stacks', 'Bones from the full graveyard were stacked here.', 'bones', 'bones skulls', 'hands', 'skulls'),
      room('The Embalming Room', 'The bodies of abbots were embalmed here.', 'bier jars', 'square', 'jars', 'linen'),
      room('The White Gallery', 'Statues of the abbots stand here.', 'effigy', 'statue', 'saint', 'crown white'),
      room('The Room of Names', 'The names of all the dead were written down here.', 'desk', 'books', 'names', 'quill black', 'books'),
      room('The Bone Chapel', 'Everything in this chapel is made of bones.', 'altar pew', 'skulls', 'bonecross', 'skull black'),
      room("The Bone Carvers' Room", 'The monks carved bones into beads and buttons here.', 'boneboard', 'square', 'bonetools', 'hands'),
      room('The Pale Refectory', 'The monks who looked after the bones ate here.', 'table', 'twist', 'cup white', 'jars', 'linen'),
      room('The Counting House', 'The money of the abbey was counted here.', 'desk coffer', 'books', 'safes', 'scales green', 'books'),
      room('The Last Wardrobe', 'The clothes of the dead were kept here.', 'clothes', 'twist', 'robes', 'linen'),
      odd(
        { goal: 'slay', pack: ['copy', 'copy', 'copy', 'copy'], mirror: true, gloss: true },
        room(
          'The Mirror Room',
          'This is the atonement room. The clergy came here to face themselves in the mirrors and atone for their sins. Now undead copies of the party have come out of the glass.',
          'dresser altar',
          'glass',
          'glass',
          'glass',
          'candles',
        ),
      ),
      room('The Room of Teeth', 'The monks collected the teeth of the dead here, in jars.', 'jars', 'urns', 'jars', 'skull red'),
    ],
    vault: [
      room("The Abbot's Treasury", 'The gold of the abbey was kept here.', 'coffer', 'square', 'safes', 'crown gold'),
      room('The Gilded Charnel', 'The bones of rich families were kept here.', 'effigy bones', 'skulls', 'skulls', 'sun gold'),
      room("The Bishop's Rest", 'A bishop is buried here, with his treasure.', 'effigy', 'statue', 'saint', 'crown red'),
      room('The Ivory Vault', 'The finest carvings of the monks were kept here.', 'boneboard coffer', 'bones', 'hands', 'safes'),
    ],
    quiet: [
      room('The Reading Room', 'The monks read here in the evening.', 'desk', 'books', 'books', 'quill blue', 'scrolls'),
      room('The Empty Graves', 'These graves have been dug up.', 'grave', 'square', 'slab', 'names'),
      room('The Still Room', 'The monks made medicine here.', 'jars table', 'twist', 'jars', 'tree green'),
    ],
    boss: [room("The Abbot's Choir", '', 'pew', 'skulls', 'bonecross', 'bell black', 'candles')],
    end: [
      room("The Bonesetters' Workshop", '', 'giant boneboard limb', 'bones', 'hands', 'bonetools', 'skulls'),
      room("Old Marrow's Lair", '', 'bones cart', 'bones', 'ribs', 'tools', 'skulls'),
    ],
  },
  foundry: {
    crypt: [
      room('The Mould Room', 'The clay moulds for the bells were made here.', 'mould', 'girder', 'bells', 'tools'),
      room('The Bellows Hall', 'The bellows blew air into the furnaces from here.', 'bellows', 'chimney', 'pipes', 'furnace'),
      room('The Slag Pit', 'The waste from the furnaces was thrown away here.', 'slag', 'girder', 'furnace', 'chute'),
      room('The Casting Floor', 'Hot bronze was poured into the moulds here.', 'mould ingots', 'chimney', 'furnace', 'chains'),
      room('The Coal Vault', 'The coal for the furnaces was stored here.', 'coal cart', 'square', 'chute', 'tools'),
      room('The Hammer Room', 'The smiths hammered iron here.', 'anvils', 'girder', 'tools', 'hammer red'),
      room('The Quenching Room', 'Hot iron was cooled in water here.', 'tub', 'girder', 'basin', 'tools', 'pipes'),
      room('The Chain Loft', 'The chains for lifting the bells were kept here.', 'chain', 'girder', 'chains', 'wheel'),
      room('The Ash Court', 'The ash from the furnaces was collected here.', 'pyre ash', 'chimney', 'oven', 'chute'),
      room('The Cracked Bells', 'Bells that cracked were left here.', 'cracked', 'bell', 'chains', 'bells'),
      room('The Tuning Room', 'The founders tested the sound of new bells here.', 'bells', 'bell', 'bells', 'note red'),
      room("The Smiths' Chapel", 'The smiths prayed here before every casting.', 'pew altar', 'statue', 'saint', 'hammer red', 'candles'),
      room('The Ore Store', 'The ore from the mines was stored here.', 'cart ore', 'crates', 'chute', 'wheel'),
      room('The Clapper Hall', 'The iron clappers of the bells were made here.', 'clappers anvils', 'girder', 'clappers', 'bell red'),
    ],
    vault: [
      room("The Founder's Strongroom", 'The founder kept his money here.', 'coffer', 'square', 'safes', 'hammer gold'),
      room('The Bronze Store', 'Bars of bronze were kept here.', 'ingots', 'girder', 'bars', 'chains'),
      room('The Pattern Vault', 'The drawings for the bells were kept here.', 'desk mould', 'scrolls', 'scrolls', 'bells'),
      room('The Silver Crucible', 'Silver for the bells was melted here.', 'silver', 'chimney', 'furnace', 'bars'),
    ],
    quiet: [
      room('The Cold Workshop', '', 'anvils', 'girder', 'tools'),
      room("The Smiths' Rest", '', 'table', 'girder', 'tools'),
      room('A Closed Workshop', '', 'anvils', 'girder', 'tools'),
    ],
    boss: [room('The Ninth Bell', '', 'clappers bells', 'girder', 'chains', 'bell black', 'furnace')],
    end: [room('The Lamp Oil Cellar', '', 'crates', 'square', 'jars', 'flame black')],
  },
};
const THEMES = new Map(
  Object.values(POOL)
    .flatMap(q => Object.values(q).flat())
    .map(([n, t]) => [n, t]),
);
// The only room in town: see lesson.js. It is in no pool, so no level can have it.
THEMES.set(...room(SHOP, '', 'jars desk shelf', 'crates books', 'jars', 'tools'));
/** What belongs to a room of this name, or null. */
export const themeOf = name => THEMES.get(name) || null;
export const isSilent = name => !!themeOf(name)?.silent;
/** Every picture that hangs on a wall somewhere. The halls count them from here. */
export const WALLS = [...new Set([...THEMES.values()].flatMap(t => t.wall))];
/** What stands on the square x, y of a room in place of a tomb, 'long', or of a pillar, 'tall'. Neighbours in a room take turns. */
export const pieceAt = (theme, sort, n) => theme[sort][n % theme[sort].length];
/** The number of each tomb or pillar of a floor among its own kind, by its square, counted along the rows. */
export function numbered(props) {
  const N = {},
    by = { long: 0, tall: 0 };
  for (const k of Object.keys(props).sort((a, b) => {
    const [p, q] = a.split(',').map(Number),
      [s, t] = b.split(',').map(Number);
    return q - t || p - s;
  })) {
    const sort = /^tomb[xy]$/.test(props[k]) ? 'long' : props[k] === 'pillar' ? 'tall' : null;
    if (sort) N[k] = { sort, n: by[sort]++ };
  }
  return N;
}

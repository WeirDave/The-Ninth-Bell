// How each class dresses and how each race is built, for characters who have not chosen otherwise.
import { partsOf } from '../pixel/classes.js';
import { wears } from '../pixel/party.js';

/** The cloth, cloak, trim and shield colours of each class. `cloak: null` means that the class wears none until one is bought. */
export const DRESS = {
  fighter: { cloth: '#4a4238', cloak: null, trim: '#6e6350', shield: '#3b2f27' },
  paladin: { cloth: '#b3aa98', cloak: '#22345a', trim: '#a5853f', shield: '#22345a' },
  ranger: { cloth: '#3e4a3a', cloak: '#2b3a26', trim: '#6b6a45', shield: '#33402c' },
  cleric: { cloth: '#5a2a24', cloak: '#3a332b', trim: '#a5853f', shield: '#5a2a24' },
  thief: { cloth: '#26262a', cloak: '#0f1014', trim: '#55565c', shield: '#1d1d20' },
  mage: { cloth: '#24375f', cloak: '#17233e', trim: '#77704f', shield: '#24375f' },
};
/** With two classes, the clothes are those of the half whose armour is worn, and the cloak and the trimming those of the other. */
export const dressOf = cls => {
  const own = wears(cls),
    other = partsOf(cls).find(c => c !== own);
  return other ? { ...DRESS[own], cloak: DRESS[other].cloak, trim: DRESS[other].trim } : DRESS[own];
};
export const HAIR = { elf: '#b8863a', dwarf: '#7a3a1c', gnome: '#a5a09a', halfling: '#7a4a22' };
const dim = (h, k) =>
  '#' +
  [1, 3, 5]
    .map(i =>
      Math.round(parseInt(h.slice(i, i + 2), 16) * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
/** The finished look of a new character, given what the player chose. */
export function lookOf(all, race, sex, L = {}) {
  const D = dressOf(all),
    cls = wears(all),
    cloth = L.cloth || D.cloth,
    own = cloth !== D.cloth;
  let cloak = D.cloak;
  if (own && cloak && (cls === 'mage' || cls === 'ranger')) cloak = dim(cloth, 0.66);
  if (cls === 'paladin' && cloth === '#24375f') cloak = '#4a1f1c';
  return {
    ...L,
    hair: L.hair || (cls === 'mage' && sex === 'm' && race !== 'elf' ? '#a5a09a' : HAIR[race]) || '#3a2618',
    cloth,
    cloak,
    alwaysCloak: cloak ? 1 : 0,
    trim: D.trim,
    shield: cls === 'fighter' && own ? dim(cloth, 0.8) : D.shield,
    beard:
      sex === 'm' && race !== 'elf' && race !== 'halfling'
        ? +(L.beard ?? (race === 'gnome' || race === 'dwarf' || ['mage', 'fighter'].includes(cls)))
        : 0,
  };
}
/** Height, breadth, build and head size [across, up]. A head keeps its own proportions when the body is short. */
export const BUILDS = {
  dwarf: { tall: 0.76, wide: 1.1, bulk: 1.24, headS: [0.98, 1.27] },
  gnome: { tall: 0.6, wide: 0.72, bulk: 0.94, headS: [1.27, 1.42] },
  halfling: { tall: 0.63, wide: 0.76, bulk: 1.12, headS: [1.16, 1.32] },
  elf: { tall: 0.99, wide: 0.93, bulk: 0.9, headS: [1, 1] },
  halfelf: { tall: 0.99, wide: 0.98 },
};

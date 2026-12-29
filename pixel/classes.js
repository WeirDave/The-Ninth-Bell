// Which two classes can go together, and how to ask what somebody is. Everything else about a pair is worked out from its two halves,
// in the file that holds the same thing for one class: party.js, weapons.js, talents.js and art-people.js.
/** Somebody of two classes has both in `cls`, joined by a plus. A mage always comes second, so that the spells are together in the lower row of a fight. */
export const PAIRS = [
  'fighter+mage',
  'fighter+thief',
  'fighter+cleric',
  'cleric+mage',
  'cleric+thief',
  'thief+mage',
  'ranger+mage',
  'ranger+cleric',
];
export const isPair = cls => !!cls?.includes('+');
export const partsOf = cls => (cls ? cls.split('+') : []);
/** Whether somebody is any of these classes, alone or as one of two. */
export const isA = (m, ...L) => partsOf(m.cls).some(c => L.includes(c));
/** The player's own character, wherever they walk in the party. They have had this id in every version. The first in line is only who walks in front. */
export const leaderOf = party => party?.find(m => m.id === 'm1') || party?.[0];
/** Somebody of two classes learns from two trees and shares every lesson between them, so each level takes half as much experience again. */
export const SHARED = 1.5;

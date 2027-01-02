// How the lesson in Pell's back room begins and ends. Nothing that happens in it is written into the party, so hit points, spells, prayers, arrows and
// potions are afterwards what they were before. It gives no experience, and it is no fight in the tally.
import { Fight } from './rules.js';
import { fightersOf, speak } from './saga.js';
import { ROOM, SECOND, SHOP, SMALL, WAYS, toughness } from './lesson.js';

/** The fight, with one skeleton and another that comes in later. The party always moves first, and everybody has at least one potion for it. */
export function battle(S) {
  const F = new Fight({
    seed: S.seed + S.made,
    pack: ['skel'],
    goal: 'slay',
    room: ROOM,
    // Everybody has a potion to try, even if they came without one.
    party: fightersOf(S).map(m => ({ ...m, goods: { potion: 1, ...m.goods } })),
    grow: toughness(S.party.length),
  });
  F.where = 'shop';
  F.look = SHOP;
  F.ways = WAYS;
  F.small = SMALL;
  F.nat = 1;
  F.follows = { ...SECOND };
  return F;
}
/** Afterwards Pell speaks. Whoever has won knows how to walk, to attack and to end a round, so the first real fight only explains what is new in it. */
export function ends(S, F) {
  const won = F.over === 'won';
  S.fight = null;
  delete S.drill;
  if (won) {
    S.flags.drill = 1;
    S.help = { walk: 1, hit: 1, both: 1, round: 1 };
  }
  speak(S, won ? 'lesson:won' : 'lesson:lost');
}

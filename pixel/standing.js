// What Vessen thinks of the party: one number, `S.fame`, that some answers in story.js raise or lower with `fx.fame`, and what comes of it.
//
// The rule, which holds for every answer or for none. Whoever robs, cheats, hurts or disturbs the dead or the living for their own gain, or breaks
// a promise, is thought worse of. Whoever gives something up for them, or takes trouble for them without asking for anything, is thought better of.
//   -1  a small wrong that leaves nobody in need: eating a dinner kept for somebody, looting a camp that nobody will come back to, a lie, a pry
//   -2  theft, or a deceit that takes something from somebody
//   -3  violence against the harmless
//   +1  a kindness: helping the dead to what keeps them from their rest, a prayer for them, a small gift, the truth when a lie is easier
//   +2  saving somebody's life, or giving up a lot
// It counts whether or not the roll for it succeeds, and whether or not somebody gives the party something as thanks.
// What does not count: opening chests, fighting what attacks, taking what is offered or left to nobody, talking a way past a guard, a trick that
// helps somebody, a word that costs nothing (comfort, praise, a promise alone), and errands of the main story. The bosses, the girl at the rope and the stories of
// the companions (tales.js) do not count either way: both ends of those are meant well. The words of an answer have to say what it is, so a theft is
// called one before it is chosen. The test "the rule" in pixel-standing.test.mjs lists every answer that counts, and those that do not.
// A game from an older version has no such number and begins in the middle.
import { isA } from './classes.js';

/** Of the 24 encounters in a game, more than half offer a kindness. So a kind party is trusted after about three levels and one that does a little
 *  of everything late or never. One that steals whatever it can is distrusted from the first level, but can make up for it. */
export const LIKED = 8,
  WARY = -3;
/** 1 if the party is trusted, -1 if it is not, and 0 in between. */
export const standingOf = S => ((S?.fame || 0) >= LIKED ? 1 : (S?.fame || 0) <= WARY ? -1 : 0);

/** What Pell asks for something that costs `n`. What he pays does not change, and is always less than this. */
export const asked = (S, n) => Math.round(n * (1 - 0.1 * standingOf(S)));
/** What somebody at the inn asks for. An old companion comes for nothing, whatever Vessen thinks. Those who have sworn an oath mind a bad name more than others do. */
export function feeFrom(S, m) {
  const k = standingOf(S),
    more = k < 0 ? (isA(m, 'paladin', 'cleric') ? 0.25 : 0.1) : -0.1 * k;
  return more && m.fee ? Math.max(5, 5 * Math.round((m.fee * (1 + more)) / 5)) : m.fee;
}

/** One line for an answer that has changed it. `was` is what S.fame was before. */
export function heardOf(S, was) {
  const a = standingOf({ fame: was }),
    b = standingOf(S),
    up = S.fame > was;
  if (a === b) return up ? 'Vessen will think better of you.' : 'Vessen will think worse of you.';
  return b > 0
    ? 'Vessen trusts you now.'
    : b < 0
      ? 'Vessen does not trust you any more.'
      : up
        ? 'Vessen begins to forgive you.'
        : 'Vessen is not so sure of you any more.';
}
/** Why the prices in the shop or at the inn are not the usual ones, or ''. */
export const whyPrice = (S, inn) =>
  ({
    1: `Vessen trusts the party: ${inn ? 'everybody asks' : 'Pell asks'} 10% less.`,
    '-1': inn ? 'Vessen does not trust the party: everybody asks more.' : 'Vessen does not trust the party: Pell asks 10% more.',
  })[standingOf(S)] || '';
/** For the journal, which the party writes itself. */
export const opinion = S =>
  ['Vessen does not trust us.', 'Vessen has not made up its mind about us.', 'Vessen trusts us.'][standingOf(S) + 1];

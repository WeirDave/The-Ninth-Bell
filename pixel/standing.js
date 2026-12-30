// What Vessen thinks of the party: one number, `S.fame`, that some answers in story.js raise or lower with `fx.fame`, and what comes of it.
// An answer counts if the party gives something up, takes trouble for somebody, or gains by hurting or cheating. It counts whether or not the
// roll for it succeeds. A game from an older version has no such number and begins in the middle.
import { isA } from './classes.js';

export const LIKED = 4,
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

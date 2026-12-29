// Locks as hidden codes: how they are made, what a guess tells, and how good a thief is at each part of the work. Plain data and no drawing.

/** Numbers in the code of each area, the highest one, and how many guesses a lock takes before it jams. */
export const TUMBLERS = { undercroft: 3, ossuary: 4, foundry: 5 },
  TOP = 6,
  TRIES = 7;
/** Chances in percent, by the level of a thief: to notice something hidden with one roll, the skill with locks, and to disarm a trap.
 *  The last is a multiple of 5, because it is rolled on a twenty-sided die. */
export const noticeOf = level => Math.min(90, 35 + 5 * level),
  feelOf = level => Math.min(90, 39 + 6 * level),
  disarmOf = level => Math.min(95, 60 + 5 * level);
/** Rolls that a thief has for each hidden thing. A new level brings as many again. */
export const ROLLS = 3;
/** Guesses that skill adds: one from level 4, two from level 7. They are added with the first guess, so that a lock can be looked at before a level is gained. */
export const bonusOf = skill => (skill >= 80 ? 2 : skill >= 60 ? 1 : 0);

/** A new lock. `r` gives chances from 0 to 1. `trap` is how much its needle hurts, or 0. */
export function makeLock(r, area, depth) {
  const code = Array.from({ length: TUMBLERS[area] || 3 }, () => 1 + Math.floor(r() * TOP));
  return { code, left: TRIES, log: [], trap: r() < 0.35 ? 3 + depth + Math.floor(r() * 4) : 0 };
}

/** What a guess tells. Exact places are counted first, and then every number that is left over matches at most once. */
export function score(code, guess) {
  let right = 0,
    wrongPlace = 0;
  const unused = new Map();
  for (let i = 0; i < code.length; i++) {
    if (code[i] === guess[i]) right++;
    else unused.set(code[i], (unused.get(code[i]) || 0) + 1);
  }
  for (let i = 0; i < code.length; i++) {
    if (code[i] === guess[i] || !unused.get(guess[i])) continue;
    wrongPlace++;
    unused.set(guess[i], unused.get(guess[i]) - 1);
  }
  return { right, wrongPlace };
}

/** One guess. Returns 'open', 'jam' when it was the last one, 'go on', or null if it cannot be made. */
export function tryLock(lock, guess, skill = 0) {
  if (
    lock.left < 1 ||
    !Array.isArray(guess) ||
    guess.length !== lock.code.length ||
    guess.some(n => !Number.isInteger(n) || n < 1 || n > TOP)
  )
    return null;
  if (!lock.log.length) lock.left += bonusOf(skill);
  const feedback = score(lock.code, guess);
  lock.log.push({ guess: [...guess], ...feedback });
  if (feedback.right === lock.code.length) return 'open';
  lock.left--;
  return lock.left ? 'go on' : 'jam';
}

/** The dials start on the last guess. */
export const nextGuess = lock => [...(lock.log.at(-1)?.guess || lock.code.map(() => 1))];

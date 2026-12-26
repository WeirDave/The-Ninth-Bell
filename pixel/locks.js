// Locks as numbers: how they are made, what a try tells, and how good a thief is at each part of the work. Plain data and no drawing.

/** Tumblers in each area, the highest number on one, and how many tries there are before a lock jams. */
export const TUMBLERS = { undercroft: 3, ossuary: 4, foundry: 5 }, TOP = 6, TRIES = 9;
/** Chances in percent, by the level of a thief: to notice something hidden with one roll, to feel whether one number is right, and to disarm a trap.
 *  The last is a multiple of 5, because it is rolled on a twenty-sided die. */
export const noticeOf = level => Math.min(90, 35 + 5 * level), feelOf = level => Math.min(90, 39 + 6 * level), disarmOf = level => Math.min(95, 60 + 5 * level);
/** Rolls that a thief has for each hidden thing. A new level brings as many again. */
export const ROLLS = 3;

/** A new lock. `r` gives chances from 0 to 1. `trap` is how much its needle hurts, or 0. */
export function makeLock(r, area, depth) {
  const code = Array.from({ length: TUMBLERS[area] || 3 }, () => 1 + Math.floor(r() * TOP));
  return { code, left: TRIES, log: [], trap: r() < .35 ? 3 + depth + Math.floor(r() * 4) : 0 };
}
/** What the thief has felt so far: for each tumbler the number that is right, or 0, and the numbers that are wrong. */
export const feltIn = lock => lock.code.map((_, i) => {
  const L = lock.log.filter(q => q.felt[i] !== null); return { right: L.find(q => q.felt[i])?.guess[i] || 0, wrong: [...new Set(L.filter(q => !q.felt[i]).map(q => q.guess[i]))] };
});
/** One try. Returns 'open', 'jam' when it was the last one, 'go on', or null if it cannot be made. Each number that is not felt is left as null. */
export function tryLock(lock, guess, chance, r) {
  if (lock.left < 1 || guess?.length !== lock.code.length || guess.some(n => !(n >= 1 && n <= TOP))) return null;
  const open = guess.every((n, i) => n === lock.code[i]), known = feltIn(lock);
  // What has been felt once stays known, so nothing is rolled for it again.
  const felt = guess.map((n, i) => open || known[i].right === n ? true : known[i].right || known[i].wrong.includes(n) ? false : r() * 100 < chance ? n === lock.code[i] : null);
  lock.log.push({ guess: [...guess], felt }); lock.left--;
  return open ? 'open' : lock.left ? 'go on' : 'jam';
}
/** Numbers for the dials to start on: the right one where it is known, and otherwise the next after the last try that is not known to be wrong. Moving on
 *  matters, because the same numbers again could not open the lock. */
export function nextGuess(lock) {
  const last = lock.log.at(-1)?.guess;
  return feltIn(lock).map(({ right, wrong }, i) => { let n = last ? last[i] % TOP + 1 : 1; if (right) return right; while (wrong.includes(n) && wrong.length < TOP) n = n % TOP + 1; return n; });
}

// Locks of the 3D version, where every try shows for each number whether it is right. The pixel version has rules of its own in pixel/locks.js.

/** Tumblers in each area, the highest number on one, and how many wrong tries a lock takes before it jams. */
export const TUMBLERS = { undercroft: 3, ossuary: 4, foundry: 5 },
  TOP = 6,
  TRIES = 3;

/** A new lock. `r` gives chances from 0 to 1. `trap` is how much its needle hurts, or 0. */
export function makeLock(r, area, depth) {
  const code = Array.from({ length: TUMBLERS[area] || 3 }, () => 1 + Math.floor(r() * TOP));
  return { code, left: TRIES, log: [], trap: r() < 0.35 ? 3 + depth + Math.floor(r() * 4) : 0 };
}
/** What the tries so far have shown: for each tumbler the number that is right, or 0, and the numbers that are wrong. When only one number is left, that is the right one. */
export const feltIn = lock =>
  lock.code.map((c, i) => {
    const wrong = [...new Set(lock.log.map(q => q.guess[i]).filter(n => n !== c))];
    return { right: wrong.length === TOP - 1 || lock.log.some(q => q.guess[i] === c) ? c : 0, wrong };
  });
/** One try, which shows for every number whether it is right. The lock opens as soon as all of them are known. A light hand, `chance` in a hundred, costs the lock no
 *  try. Returns 'open', 'jam' when it was the last one, 'go on', or null if it cannot be made. */
export function tryLock(lock, guess, chance, r) {
  if (lock.left < 1 || guess?.length !== lock.code.length || guess.some(n => !(n >= 1 && n <= TOP))) return null;
  const q = { guess: [...guess] };
  lock.log.push(q);
  if (feltIn(lock).every(f => f.right)) return 'open';
  if (r() * 100 < chance) q.light = 1;
  else lock.left--;
  return lock.left ? 'go on' : 'jam';
}
/** Numbers for the dials to start on: the right one where it is known, and otherwise the next after the last try that is not known to be wrong.
 *  A lock that has jammed keeps those of the last try. */
export function nextGuess(lock) {
  const last = lock.log.at(-1)?.guess;
  if (last && !lock.left) return [...last];
  return feltIn(lock).map(({ right, wrong }, i) => {
    let n = right || last?.[i] || 1;
    while (!right && wrong.includes(n)) n = (n % TOP) + 1;
    return n;
  });
}

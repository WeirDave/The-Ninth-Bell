// Locks as numbers: how they are made, what a try tells, and how good a thief is at each part of the work. Plain data and no drawing.

/** Tumblers in each area, the highest number on one, and how many tries there are before a lock jams. */
export const TUMBLERS = { undercroft: 3, ossuary: 4, foundry: 5 },
  TOP = 6,
  TRIES = 9;
/** Chances in percent, by the level of a thief: to notice something hidden with one roll, to feel whether one number is right, and to disarm a trap.
 *  The last is a multiple of 5, because it is rolled on a twenty-sided die. */
export const noticeOf = level => Math.min(90, 35 + 5 * level),
  feelOf = level => Math.min(90, 39 + 6 * level),
  disarmOf = level => Math.min(95, 60 + 5 * level);
/** Rolls that a thief has for each hidden thing. A new level brings as many again. */
export const ROLLS = 3;

/** A new lock. `r` gives chances from 0 to 1. `trap` is how much its needle hurts, or 0. */
export function makeLock(r, area, depth) {
  const code = Array.from({ length: TUMBLERS[area] || 3 }, () => 1 + Math.floor(r() * TOP));
  return { code, left: TRIES, log: [], trap: r() < 0.35 ? 3 + depth + Math.floor(r() * 4) : 0 };
}
/** What the thief knows so far: for each tumbler the number that is right, or 0, and the numbers that are wrong. When only one number is left, that is the right one. */
export const feltIn = lock =>
  lock.code.map((_, i) => {
    const L = lock.log.filter(q => q.felt[i] !== null);
    const wrong = [...new Set(L.filter(q => !q.felt[i]).map(q => q.guess[i]))],
      rest = Array.from({ length: TOP }, (_, k) => k + 1).filter(n => !wrong.includes(n));
    return { right: L.find(q => q.felt[i])?.guess[i] || (rest.length === 1 ? rest[0] : 0), wrong };
  });
/** One try. Returns 'open', 'jam' when it was the last one, 'go on', or null if it cannot be made. Each number that is not felt is left as null. */
export function tryLock(lock, guess, chance, r) {
  if (lock.left < 1 || guess?.length !== lock.code.length || guess.some(n => !(n >= 1 && n <= TOP))) return null;
  const open = guess.every((n, i) => n === lock.code[i]),
    known = feltIn(lock);
  // What has been felt once stays known, so nothing is rolled for it again.
  const felt = guess.map((n, i) =>
    open || known[i].right === n
      ? true
      : known[i].right || known[i].wrong.includes(n)
        ? false
        : r() * 100 < chance
          ? n === lock.code[i]
          : null,
  );
  lock.log.push({ guess: [...guess], felt });
  lock.left--;
  return open ? 'open' : lock.left ? 'go on' : 'jam';
}
/** Numbers for the dials to start on: the right one where it is known, and otherwise the next after the last try that is not known to be wrong. Moving on
 *  matters, because the same numbers again could not open the lock. A lock that has jammed keeps those of the last try. */
export function nextGuess(lock) {
  const last = lock.log.at(-1)?.guess;
  if (last && !lock.left) return [...last];
  const F = feltIn(lock),
    on = (n, { wrong }) => {
      do n = (n % TOP) + 1;
      while (wrong.includes(n) && wrong.length < TOP);
      return n;
    },
    G = F.map((q, i) => q.right || on(last ? last[i] : 0, q));
  // All dials moving on together can come back to numbers that have been tried. Then they move on one at a time, like a counter.
  const tried = () => lock.log.some(q => String(q.guess) === String(G)),
    open = G.map((_, i) => i).filter(i => !F[i].right),
    from = [...G];
  for (let k = 0; tried() && k < TOP ** open.length; k++)
    for (const i of open) {
      G[i] = on(G[i], F[i]);
      if (G[i] !== from[i]) break;
    }
  return G;
}

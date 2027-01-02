/**
 * The number that a new game or a new character is made from, below 2 ** 29. It comes from the browser's secure source, because code scanning takes
 * an `id` or a colour that begins at Math.random() for a secret. Everything after it is rolled with `rng`. Sounds, sparks and the like need no more than Math.random().
 */
export const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] >>> 3;

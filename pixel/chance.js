const box = new Uint32Array(1);
/**
 * A random number from 0 up to 1, like Math.random(), but from the browser's secure source. Whatever becomes part of a saved game begins here,
 * because code scanning takes an `id` or a colour that comes from Math.random() for a secret. Sounds, sparks and the like need nothing better than that.
 */
export const chance = () => crypto.getRandomValues(box)[0] / 2 ** 32;
/** The number that a new game is made from. */
export const newSeed = () => Math.floor(chance() * 1e9);

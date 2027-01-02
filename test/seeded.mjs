/** Everything random in the game follows `r` from now on, so that a failure can be repeated: Math.random, and the secure source of pixel/chance.js. */
export function seeded(r) {
  Math.random = r;
  crypto.getRandomValues = a => {
    for (let i = 0; i < a.length; i++) a[i] = Math.floor(r() * 2 ** 32);
    return a;
  };
}

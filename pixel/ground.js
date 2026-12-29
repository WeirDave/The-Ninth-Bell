// Where the squares of a fight lie on the screen, and which of them can be seen at each dot. Nothing is painted here, so the tests can measure it.
import { GW, GH } from './rules.js';

export const OX = 232,
  OY = 62;
/**
 * How many dots a square is raised on the screen. The rules count 8 for a step and 16 for a platform. A square is 16 dots deep, so drawing those
 * heights in full would hide the whole square behind every platform, and nobody could be sent there.
 */
export const rise = h => (h * 3) / 8;
/** The middle of a square on the screen. */
export const spot = (x, y, h = 0) => [OX + (x - y) * 16, OY + (x + y) * 8 + 8 - rise(h)];
/** Every dot of a square as [across from the middle, down from the top, half of the width in that row]. */
export const diamond = [];
for (let j = 0; j < 16; j++) {
  const w = j < 8 ? (j + 1) * 2 : (16 - j) * 2;
  for (let i = -w; i < w; i++) diamond.push([i, j, w]);
}

/** What can be seen of a floor with the heights `h`, on a picture of W x H dots. `gone` says which squares are not there. */
export function survey(h, W, H, gone = () => false) {
  const top = new Int16Array(W * H).fill(-1),
    any = new Int16Array(W * H).fill(-1);
  const set = (X, Y, t, a) => {
    if (X >= 0 && Y >= 0 && X < W && Y < H) {
      top[Y * W + X] = t;
      any[Y * W + X] = a;
    }
  };
  // From the back to the front, as the room is painted.
  for (let s = 0; s < GW + GH; s++)
    for (let x = 0; x < GW; x++) {
      const y = s - x;
      if (y < 0 || y >= GH || gone(x, y)) continue;
      const id = y * GW + x,
        [a, m] = spot(x, y, h[y][x]),
        b = m - 8;
      for (const [i, j] of diamond) set(a + i, b + j, id, id);
      for (const [left, nx, ny] of [
        [1, x, y + 1],
        [0, x + 1, y],
      ]) {
        if (nx >= GW || ny >= GH) continue;
        const deep = rise(h[y][x]) - rise(h[ny][nx]);
        for (let d = 0; d < deep; d++)
          for (let i = 0; i < 16; i++) set(left ? a - 16 + i : a + i, b + 9 + (left ? i >> 1 : (15 - i) >> 1) + d, -1, id);
      }
    }
  const read = (L, X, Y) => {
    X = Math.floor(X);
    Y = Math.floor(Y);
    return X < 0 || Y < 0 || X >= W || Y >= H ? -1 : L[Y * W + X];
  };
  return {
    /** Whether this dot belongs to the upper side of the square, and nothing in front of it covers it. */
    shows: (x, y, X, Y) => read(top, X, Y) === y * GW + x,
    /** The square that is seen at a dot. The side of a ledge belongs to the square on top of it. */
    at(X, Y) {
      const n = read(any, X, Y);
      return n < 0 ? null : [n % GW, Math.floor(n / GW)];
    },
  };
}

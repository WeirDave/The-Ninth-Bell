// The number of the ninth bell: a IX that stands out of its side, cast in one piece with it.
import * as THREE from 'three';

/** How far the letters stand out, and the width of the slope around them, in radii of the mouth. */
const UP = 0.042,
  SLOPE = 0.019,
  /** Their height above the mouth, and half of their own height: the upper half of the waist, as in the pixel version. */
  AT = 0.765,
  HALF = 0.2;
const bar = (x, y, cx, cy, a, b) => {
    const u = Math.abs(x - cx) - a,
      v = Math.abs(y - cy) - b;
    return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0);
  },
  /** A union with a soft corner, like the foot of a letter cut by hand. */
  join = (a, b, k = 0.035) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - (h * h * k) / 4;
  };
/** The distance from the edge of the letters, which is less than 0 within them. */
export function ix(x, y) {
  const end = HALF - 0.017,
    Y = Math.max(-end, Math.min(end, y)),
    feet = (c, w) => Math.min(bar(x, y, c, end, w, 0.017), bar(x, y, c, -end, w, 0.017)),
    // A slanted stroke runs as far as the feet and no further.
    slant = (s, w) => Math.max(Math.abs(x - 0.1 - s * Y * 0.6) * 0.857 - w, Math.abs(y) - HALF),
    i = join(bar(x, y, -0.185, 0, 0.033, HALF), feet(-0.185, 0.078)),
    X = Math.min(slant(-1, 0.033), slant(1, 0.02)),
    serif = Math.min(
      bar(x, y, 0.1 - end * 0.6, end, 0.07, 0.017),
      bar(x, y, 0.1 + end * 0.6, end, 0.056, 0.017),
      bar(x, y, 0.1 - end * 0.6, -end, 0.056, 0.017),
      bar(x, y, 0.1 + end * 0.6, -end, 0.07, 0.017),
    );
  return Math.min(i, join(X, serif));
}
/**
 * The letters for a bell with the outline `side`, a list of [height, radius], turned by `yaw` from the front. They lie on the bell like a skin that is
 * lifted where there is a letter. What would be level with the bell is left out.
 */
export function numeral(side, yaw = 0, fine = 1) {
  const W = 0.31,
    H = HALF + 0.03,
    nx = Math.round(200 * fine),
    ny = Math.round(150 * fine),
    p = [],
    tint = [],
    index = [],
    at = new Map();
  const radius = y => {
    const i = Math.max(
        1,
        side.findIndex(q => q[0] >= y),
      ),
      [a, r] = side[i - 1],
      [b, s] = side[i];
    return r + ((s - r) * (y - a)) / (b - a);
  };
  const up = (i, j) => {
      const d = ix((i / nx - 0.5) * 2 * W, (j / ny - 0.5) * 2 * H),
        t = Math.max(0, Math.min(1, 0.5 - d / SLOPE));
      return t * t * (3 - 2 * t);
    },
    L = Array.from({ length: (nx + 1) * (ny + 1) }, (_, k) => up(k % (nx + 1), Math.floor(k / (nx + 1)))),
    point = k => {
      if (at.has(k)) return at.get(k);
      const i = k % (nx + 1),
        y = AT + (Math.floor(k / (nx + 1)) / ny - 0.5) * 2 * H,
        r = radius(y),
        a = yaw + ((i / nx - 0.5) * 2 * W) / r,
        // The bell is a polygon, and its sides lie a little deeper than its corners.
        out = r - 0.004 + L[k] * UP,
        // The face is worn bright, and grime has stayed in the corner at the foot.
        c = 0.32 + 2.3 * L[k] ** 2.5,
        n = p.length / 3;
      p.push(Math.sin(a) * out, y, Math.cos(a) * out);
      tint.push(c, c, c);
      at.set(k, n);
      return n;
    };
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i,
        b = a + 1,
        c = a + nx + 1,
        d = c + 1;
      if (L[a] + L[b] + L[c] + L[d] > 0) index.push(point(a), point(b), point(d), point(a), point(d), point(c));
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('tint', new THREE.Float32BufferAttribute(tint, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

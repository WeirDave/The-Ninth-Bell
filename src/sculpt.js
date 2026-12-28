// Sculpting tools: distance-field shapes for flesh and hands, curved sheets for armour and cloth, and tapered strands for hair.
import * as THREE from 'three';
import { clamp, lerp, hypot3 } from './util.js';

export const smin = (a, b, k) => {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return b + (a - b) * h - k * h * (1 - h);
};
export const smax = (a, b, k) => -smin(-a, -b, k);
/** Distance to an ellipsoid (approximate, which is close enough to sculpt with). */
export const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  x -= cx;
  y -= cy;
  z -= cz;
  const a = hypot3(x / rx, y / ry, z / rz),
    b = hypot3(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return b < 1e-9 ? -Math.min(rx, ry, rz) : (a * (a - 1)) / b;
};
/** Distance to a capsule that tapers from r0 to r1. */
export const cap = (x, y, z, ax, ay, az, bx, by, bz, r0, r1 = r0) => {
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az,
    t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
  return hypot3(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - lerp(r0, r1, t);
};
/** Grid lines: spans of [end, step], so that detail goes only where it is needed. */
export const lines = (from, ...spans) => {
  const o = [from];
  for (const [to, st] of spans) {
    const a = o.at(-1),
      n = Math.max(1, Math.round((to - a) / st));
    for (let i = 1; i <= n; i++) o.push(lerp(a, to, i / n));
  }
  return o;
};
export const grad = (f, x, y, z, e = 0.0012) => {
  const a = f(x + e, y, z) - f(x - e, y, z),
    b = f(x, y + e, z) - f(x, y - e, z),
    c = f(x, y, z + e) - f(x, y, z - e),
    l = hypot3(a, b, c) || 1;
  return [a / l, b / l, c / l];
};
export function geo(p, ix, n, tint) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  if (n) g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  else g.computeVertexNormals();
  if (tint) g.setAttribute('tint', new THREE.Float32BufferAttribute(tint, 3));
  return g;
}
const put = (T, t) => (typeof t === 'number' ? T.push(t, t, t) : T.push(t[0], t[1], t[2]));

/** Turn a distance field into a smooth mesh, shaded darker where the surface folds in on itself. */
export function sculpt(f, X, Y, Z, { tint, ao = 0.014, dark = 0.55 } = {}) {
  const nx = X.length,
    ny = Y.length,
    nz = Z.length,
    V = new Float32Array(nx * ny * nz),
    at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[at(i, j, k)] = f(X[i], Y[j], Z[k]);
  const id = new Int32Array(nx * ny * nz).fill(-1),
    p = [],
    n = [],
    T = [],
    ix = [];
  const E = [
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
      [0, 2],
      [1, 3],
      [4, 6],
      [5, 7],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ],
    v = [];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let m = 0;
        for (let c = 0; c < 8; c++) {
          v[c] = V[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))];
          if (v[c] < 0) m |= 1 << c;
        }
        if (!m || m === 255) continue;
        let x = 0,
          y = 0,
          z = 0,
          c = 0;
        for (const [a, b] of E)
          if (v[a] < 0 !== v[b] < 0) {
            const t = v[a] / (v[a] - v[b]);
            x += lerp(X[i + (a & 1)], X[i + (b & 1)], t);
            y += lerp(Y[j + ((a >> 1) & 1)], Y[j + ((b >> 1) & 1)], t);
            z += lerp(Z[k + (a >> 2)], Z[k + (b >> 2)], t);
            c++;
          }
        x /= c;
        y /= c;
        z /= c;
        let N = grad(f, x, y, z);
        const d = clamp(f(x, y, z), -0.002, 0.002);
        x -= N[0] * d;
        y -= N[1] * d;
        z -= N[2] * d;
        N = grad(f, x, y, z);
        id[at(i, j, k)] = p.length / 3;
        p.push(x, y, z);
        n.push(...N);
        let o = 1;
        for (const q of [ao * 0.4, ao, ao * 2]) o *= lerp(dark, 1, clamp(f(x + N[0] * q, y + N[1] * q, z + N[2] * q) / q, 0, 1));
        const t = tint ? tint(x, y, z, N) : 1;
        put(T, typeof t === 'number' ? t * o : [t[0] * o, t[1] * o, t[2] * o]);
      }
  const quad = (a, b, c, d, fl) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    fl ? ix.push(a, b, c, a, c, d) : ix.push(a, c, b, a, d, c);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const s = V[at(i, j, k)] < 0;
        if (s !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s);
        if (s !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s);
        if (s !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s);
      }
  return geo(p, ix, n, T);
}

/** A curved sheet, fn(u, v) => [x, y, z] with u and v from 0 to 1. `th` gives it thickness; `c` is a point on its inner side. */
export function sheet(nu, nv, fn, { wrap = false, th = 0, tint, c = [0, null, 0], inner = 0.4, both = !wrap } = {}) {
  const S = wrap ? nu : nu + 1,
    P = [],
    p = [],
    n = [],
    T = [],
    ix = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i < S; i++) P.push(fn(i / nu, j / nv));
  const N = P.map(() => [0, 0, 0]),
    F = [];
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * S + i,
        b = j * S + ((i + 1) % S);
      F.push([a, b, b + S], [a, b + S, a + S]);
    }
  for (const [a, b, d] of F) {
    const A = P[a],
      B = P[b],
      D = P[d],
      ux = B[0] - A[0],
      uy = B[1] - A[1],
      uz = B[2] - A[2],
      vx = D[0] - A[0],
      vy = D[1] - A[1],
      vz = D[2] - A[2],
      x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx;
    for (const q of [a, b, d]) {
      N[q][0] += x;
      N[q][1] += y;
      N[q][2] += z;
    }
  }
  let o = 0;
  P.forEach((q, i) => {
    const m = N[i],
      l = Math.hypot(...m) || 1;
    m[0] /= l;
    m[1] /= l;
    m[2] /= l;
    o += m[0] * (q[0] - c[0]) + (c[1] === null ? 0 : m[1] * (q[1] - c[1])) + m[2] * (q[2] - c[2]);
  });
  const s = o < 0 ? -1 : 1;
  const push = (q, m, t) => {
    p.push(...q);
    n.push(...m);
    put(T, t);
  };
  const tn = P.map((q, i) => (tint ? tint((i % S) / nu, Math.floor(i / S) / nv, q) : 1)),
    mul = (t, k) => (typeof t === 'number' ? t * k : t.map(e => e * k));
  P.forEach((q, i) =>
    push(
      q,
      N[i].map(e => e * s),
      tn[i],
    ),
  );
  for (const [a, b, d] of F) s > 0 ? ix.push(a, b, d) : ix.push(a, d, b);
  if (th) {
    const M = P.length,
      I = P.map((q, i) => q.map((e, k) => e - N[i][k] * s * th));
    I.forEach((q, i) =>
      push(
        q,
        N[i].map(e => -e * s),
        mul(tn[i], inner),
      ),
    );
    if (both) for (const [a, b, d] of F) s > 0 ? ix.push(a + M, d + M, b + M) : ix.push(a + M, b + M, d + M);
    const rim = (L, inw) => {
      for (let i = 0; i < L.length - 1; i++) {
        const a = L[i],
          b = L[i + 1],
          k = p.length / 3,
          m = P[a].map((e, q) => e - P[a + inw][q]),
          l = Math.hypot(...m) || 1,
          w = m.map(e => e / l);
        push(P[a], w, tn[a]);
        push(P[b], w, tn[b]);
        push(I[b], w, tn[b]);
        push(I[a], w, tn[a]);
        const A = P[a],
          B = P[b],
          D = I[b],
          ux = B[0] - A[0],
          uy = B[1] - A[1],
          uz = B[2] - A[2],
          vx = D[0] - A[0],
          vy = D[1] - A[1],
          vz = D[2] - A[2];
        (uy * vz - uz * vy) * w[0] + (uz * vx - ux * vz) * w[1] + (ux * vy - uy * vx) * w[2] > 0
          ? ix.push(k, k + 1, k + 2, k, k + 2, k + 3)
          : ix.push(k, k + 2, k + 1, k, k + 3, k + 2);
      }
    };
    const row = j => Array.from({ length: wrap ? S + 1 : S }, (_, i) => j * S + (i % S)),
      col = i => Array.from({ length: nv + 1 }, (_, j) => j * S + i);
    rim(row(0), S);
    rim(row(nv), -S);
    if (!wrap) {
      rim(col(0), 1);
      rim(col(S - 1), -1);
    }
  }
  return geo(p, ix, n, T);
}

/** A tube along points. `r` is a radius or fn(t); `flat` squashes it across, so that it can be a strap or a lock of hair. */
export function tube(pts, r, sides = 6, { closed = false, flat = 1, tint, up } = {}) {
  const L = pts.length,
    p = [],
    n = [],
    T = [],
    ix = [];
  let A = null;
  const R = typeof r === 'function' ? r : () => r;
  for (let i = 0; i < L; i++) {
    const a = pts[closed ? (i + L - 1) % L : Math.max(0, i - 1)],
      b = pts[closed ? (i + 1) % L : Math.min(L - 1, i + 1)],
      d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = Math.hypot(...d) || 1;
    d[0] /= l;
    d[1] /= l;
    d[2] /= l;
    let s = up ? up(pts[i], i / (L - 1)) : A || (Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]);
    const k = s[0] * d[0] + s[1] * d[1] + s[2] * d[2];
    s = [s[0] - d[0] * k, s[1] - d[1] * k, s[2] - d[2] * k];
    const m = Math.hypot(...s) || 1;
    s = s.map(e => e / m);
    A = s;
    const w = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]],
      q = R(i / (L - 1)),
      t = tint ? tint(i / (L - 1)) : 1;
    for (let j = 0; j < sides; j++) {
      const e = (j / sides) * 6.2832,
        c = Math.cos(e),
        z = Math.sin(e);
      p.push(
        pts[i][0] + (s[0] * c * flat + w[0] * z) * q,
        pts[i][1] + (s[1] * c * flat + w[1] * z) * q,
        pts[i][2] + (s[2] * c * flat + w[2] * z) * q,
      );
      const nx = (s[0] * c) / flat + w[0] * z,
        ny = (s[1] * c) / flat + w[1] * z,
        nz = (s[2] * c) / flat + w[2] * z,
        h = Math.hypot(nx, ny, nz) || 1;
      n.push(nx / h, ny / h, nz / h);
      put(T, t);
    }
  }
  const rows = closed ? L : L - 1;
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j,
        b = i * sides + ((j + 1) % sides),
        c = ((i + 1) % L) * sides + j,
        d = ((i + 1) % L) * sides + ((j + 1) % sides);
      ix.push(a, b, d, a, d, c);
    }
  if (!closed)
    for (const e of [0, L - 1]) {
      const c = p.length / 3,
        a = pts[e],
        b = pts[e ? L - 2 : 1],
        m = [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
        l = Math.hypot(...m) || 1;
      p.push(...a);
      n.push(m[0] / l, m[1] / l, m[2] / l);
      put(T, tint ? tint(e ? 1 : 0) : 1);
      for (let j = 0; j < sides; j++) {
        const q = e * sides + j,
          w = e * sides + ((j + 1) % sides);
        e ? ix.push(q, w, c) : ix.push(w, q, c);
      }
    }
  return geo(p, ix, n, T);
}
/** A box with rounded edges, one unit across. `r` is the rounding, from 0 to .5. */
export function rbox(r = 0.2, seg = 5) {
  const g = new THREE.BoxGeometry(1, 1, 1, seg, seg, seg),
    p = g.attributes.position,
    n = g.attributes.normal,
    h = 0.5 - r;
  for (let i = 0; i < p.count; i++) {
    const a = [p.getX(i), p.getY(i), p.getZ(i)].map(e =>
        Math.abs(e) > 0.499 ? e : Math.sign(e) * Math.min(0.5, (Math.abs(e) / (0.5 - 0.5 / seg)) * h),
      ),
      b = a.map(e => clamp(e, -h, h)),
      d = a.map((e, k) => e - b[k]),
      l = Math.hypot(...d) || 1;
    p.setXYZ(i, b[0] + (d[0] / l) * r, b[1] + (d[1] / l) * r, b[2] + (d[2] / l) * r);
    n.setXYZ(i, d[0] / l, d[1] / l, d[2] / l);
  }
  return g;
}
/** Smooth curve through rows of [key, a, b, …], sampled at k. */
export function curve(K, k) {
  let i = 0;
  while (i < K.length - 2 && k > K[i + 1][0]) i++;
  const A = K[i],
    B = K[i + 1],
    h = B[0] - A[0],
    t = clamp((k - A[0]) / h, 0, 1),
    P = K[i - 1] || A,
    N = K[i + 2] || B,
    a = t * t * (3 - 2 * t),
    h1 = t * t * t - 2 * t * t + t,
    h2 = t * t * t - t * t,
    o = [];
  for (let c = 1; c < A.length; c++) {
    const m0 = P === A ? (B[c] - A[c]) / h : (B[c] - P[c]) / (B[0] - P[0]),
      m1 = N === B ? (B[c] - A[c]) / h : (N[c] - A[c]) / (N[0] - A[0]);
    o.push(A[c] + (B[c] - A[c]) * a + h * (h1 * m0 + h2 * m1));
  }
  return o;
}

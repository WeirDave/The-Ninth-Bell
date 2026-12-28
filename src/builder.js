// The tools that every model is made with: placing shapes, gathering them into one geometry, and a few basic shapes.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z),
  C = new THREE.Color(),
  M4 = new THREE.Matrix4(),
  NM = new THREE.Matrix3();
export const mat = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
/** A typed array with room for `need` values, holding what `a` held. */
const grown = (a, need) => {
  if (need <= a.length) return a;
  const b = new a.constructor(Math.max(need, a.length * 2));
  b.set(a);
  return b;
};
/** Gathers many small shapes into one geometry. With `skin`, every vertex also follows the bones it is given. */
export class Builder {
  constructor(skin = false) {
    this.skin = skin;
    this.count = 0;
    this.ni = 0; // vertices and indices so far
    this.p = new Float32Array(1536);
    this.n = new Float32Array(1536);
    this.c = new Float32Array(1536);
    this.m = new Float32Array(2048);
    this.idx = new Uint32Array(3072);
    if (skin) {
      this.si = new Uint16Array(2048);
      this.sw = new Float32Array(2048);
    }
  }
  /** mr = [metal, rough, emissive, pattern]; bone = index or fn(x,y,z) => [i0,i1,w1] or [i0,i1,i2,w1,w2]. */
  add(geo, matrix, col, mr = [0, 0.85, 0, 0], bone = 0) {
    const mm = matrix || M4.identity(),
      e = mm.elements,
      q = NM.getNormalMatrix(mm).elements,
      flip = mm.determinant() < 0;
    C.set(col);
    const N = geo.attributes.position.count,
      P = geo.attributes.position.array,
      R = geo.attributes.normal.array,
      T = geo.attributes.tint?.array,
      base = this.count,
      end = base + N;
    const p = (this.p = grown(this.p, end * 3)),
      n = (this.n = grown(this.n, end * 3)),
      c = (this.c = grown(this.c, end * 3)),
      m = (this.m = grown(this.m, end * 4));
    const cr = C.r,
      cg = C.g,
      cb = C.b,
      m0 = mr[0],
      m1 = mr[1],
      m2 = mr[2] || 0,
      m3 = mr[3] || 0,
      { skin } = this,
      bend = typeof bone === 'function';
    if (skin) {
      this.si = grown(this.si, end * 4);
      this.sw = grown(this.sw, end * 4);
    }
    const { si, sw } = this;
    // The arithmetic is that of Vector3.applyMatrix4, applyMatrix3 and normalize, written out for speed.
    for (let i = 0, a = 0, o = base * 3, u = base * 4; i < N; i++, a += 3, o += 3, u += 4) {
      const X = P[a],
        Y = P[a + 1],
        Z = P[a + 2],
        w = 1 / (e[3] * X + e[7] * Y + e[11] * Z + e[15]);
      const x = (e[0] * X + e[4] * Y + e[8] * Z + e[12]) * w,
        y = (e[1] * X + e[5] * Y + e[9] * Z + e[13]) * w,
        z = (e[2] * X + e[6] * Y + e[10] * Z + e[14]) * w;
      p[o] = x;
      p[o + 1] = y;
      p[o + 2] = z;
      const A = R[a],
        B = R[a + 1],
        D = R[a + 2],
        nx = q[0] * A + q[3] * B + q[6] * D,
        ny = q[1] * A + q[4] * B + q[7] * D,
        nz = q[2] * A + q[5] * B + q[8] * D,
        k = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
      n[o] = nx * k;
      n[o + 1] = ny * k;
      n[o + 2] = nz * k;
      if (T) {
        c[o] = cr * T[a];
        c[o + 1] = cg * T[a + 1];
        c[o + 2] = cb * T[a + 2];
      } else {
        c[o] = cr;
        c[o + 1] = cg;
        c[o + 2] = cb;
      }
      m[u] = m0;
      m[u + 1] = m1;
      m[u + 2] = m2;
      m[u + 3] = m3;
      if (!skin) continue;
      if (!bend) {
        si[u] = bone;
        sw[u] = 1;
        continue;
      }
      const b = bone(x, y, z);
      si[u] = b[0];
      si[u + 1] = b[1];
      if (b.length > 3) {
        si[u + 2] = b[2];
        sw[u] = 1 - b[3] - b[4];
        sw[u + 1] = b[3];
        sw[u + 2] = b[4];
      } else {
        sw[u] = 1 - b[2];
        sw[u + 1] = b[2];
      }
    }
    // A mirrored shape is wound the other way, so that its faces still point outwards.
    const from = geo.index?.array,
      L = from ? from.length : N,
      idx = (this.idx = grown(this.idx, this.ni + L)),
      s1 = flip ? 2 : 1,
      s2 = flip ? 1 : 2;
    for (let i = 0, o = this.ni; i < L; i += 3, o += 3) {
      idx[o] = base + (from ? from[i] : i);
      idx[o + 1] = base + (from ? from[i + s1] : i + s1);
      idx[o + 2] = base + (from ? from[i + s2] : i + s2);
    }
    this.count = end;
    this.ni += L;
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry(),
      put = (k, a, size) => g.setAttribute(k, new THREE.BufferAttribute(a.slice(0, this.count * size), size));
    put('position', this.p, 3);
    put('normal', this.n, 3);
    put('color', this.c, 3);
    put('aMR', this.m, 4);
    if (this.skin) {
      put('skinIndex', this.si, 4);
      put('skinWeight', this.sw, 4);
    }
    const idx = this.idx.subarray(0, this.ni);
    g.setIndex(new THREE.BufferAttribute(this.count > 65535 ? idx.slice() : new Uint16Array(idx), 1));
    return g;
  }
}
// ---- primitive helpers -----------------------------------------------------------
const gc = {};
export const memo = (k, f) => gc[k] || (gc[k] = f());
export const box = () => memo('box', () => new THREE.BoxGeometry(1, 1, 1));
export const sph = (w = 12, h = 9) => memo('s' + w + h, () => new THREE.SphereGeometry(1, w, h));
export const cyl = (rt = 1, rb = 1, s = 10, open = false) =>
  memo(`c${rt},${rb},${s},${open}`, () => new THREE.CylinderGeometry(rt, rb, 1, s, 1, open));
export const cone = (s = 8) => memo('k' + s, () => new THREE.ConeGeometry(1, 1, s));
export const torus = (t = 0.2, a = Math.PI * 2) =>
  memo('t' + t + a, () => new THREE.TorusGeometry(1, t, 6, a > 6.2 && t < 0.05 ? 48 : 18, a));
export const rock = (seed = 0) =>
  memo('r' + seed, () => {
    const g = new THREE.IcosahedronGeometry(1, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        k = 1 + 0.32 * Math.sin(x * 3.1 + seed * 2) * Math.cos(y * 2.7 + seed) + 0.2 * Math.sin(z * 4 + seed * 3);
      p.setXYZ(i, x * k, y * k, z * k);
    }
    g.computeVertexNormals();
    return g;
  });
/** Loft elliptical rings [y, rx, rz, cx, cz] into a closed tube. */
export function loft(rings, seg = 12, cap = true, arc = Math.PI * 2, a0 = 0) {
  const p = [],
    ix = [],
    full = arc > 6.28;
  const S = full ? seg : seg + 1;
  for (const [y, rx, rz, cx = 0, cz = 0] of rings)
    for (let i = 0; i < S; i++) {
      const a = a0 + (i / seg) * arc;
      p.push(cx + Math.sin(a) * rx, y, cz + Math.cos(a) * rz);
    }
  for (let r = 0; r < rings.length - 1; r++)
    for (let i = 0; i < seg; i++) {
      const a = r * S + i,
        b = r * S + ((i + 1) % S),
        c = a + S,
        d = b + S;
      if (rings[r + 1][0] > rings[r][0]) ix.push(a, b, d, a, d, c);
      else ix.push(a, d, b, a, c, d);
    }
  if (cap && full)
    for (const e of [0, rings.length - 1]) {
      const c = p.length / 3,
        R = rings[e];
      p.push(R[3] || 0, R[0], R[4] || 0);
      const up = e > 0 === rings.at(-1)[0] > rings[0][0];
      for (let i = 0; i < seg; i++) {
        const a = e * S + i,
          b = e * S + ((i + 1) % S);
        up ? ix.push(a, b, c) : ix.push(b, a, c);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

// Character and creature models, built in code: one skinned mesh per actor, posed procedurally.
import * as THREE from 'three';
import { propMaterial } from './gfx.js';
import { DRESS, BUILDS } from './looks.js';
import { clamp, lerp, smooth } from './util.js';
import { BASES } from './items.js';
import { figure, METAL } from './figure.js';
import { FACES } from './face.js';
import { ghoul, troll, ogre, gnoll, quad, spider, paw } from './beast.js';
import { tube, sheet } from './sculpt.js';
import { body, armsOf, secondHand, hold, cadence, streak } from './stance.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), C = new THREE.Color(), M4 = new THREE.Matrix4(), NM = new THREE.Matrix3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
export const mat = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
export const PAT = { none: 0, mail: 1, wood: 2, stone: 3, cloth: 4 };
/** A typed array with room for `need` values, holding what `a` held. */
const grown = (a, need) => { if (need <= a.length) return a; const b = new a.constructor(Math.max(need, a.length * 2)); b.set(a); return b; };
/** Gathers many small shapes into one geometry. With `skin`, every vertex also follows the bones it is given. */
export class Builder {
  constructor(skin = false) {
    this.skin = skin; this.count = 0; this.ni = 0; // vertices and indices so far
    this.p = new Float32Array(1536); this.n = new Float32Array(1536); this.c = new Float32Array(1536); this.m = new Float32Array(2048); this.idx = new Uint32Array(3072);
    if (skin) { this.si = new Uint16Array(2048); this.sw = new Float32Array(2048); }
  }
  /** mr = [metal, rough, emissive, pattern]; bone = index or fn(x,y,z) => [i0,i1,w1] or [i0,i1,i2,w1,w2]. */
  add(geo, matrix, col, mr = [0, .85, 0, 0], bone = 0) {
    const mm = matrix || M4.identity(), e = mm.elements, q = NM.getNormalMatrix(mm).elements, flip = mm.determinant() < 0; C.set(col);
    const N = geo.attributes.position.count, P = geo.attributes.position.array, R = geo.attributes.normal.array, T = geo.attributes.tint?.array, base = this.count, end = base + N;
    const p = this.p = grown(this.p, end * 3), n = this.n = grown(this.n, end * 3), c = this.c = grown(this.c, end * 3), m = this.m = grown(this.m, end * 4);
    const cr = C.r, cg = C.g, cb = C.b, m0 = mr[0], m1 = mr[1], m2 = mr[2] || 0, m3 = mr[3] || 0, { skin } = this, bend = typeof bone === 'function';
    if (skin) { this.si = grown(this.si, end * 4); this.sw = grown(this.sw, end * 4); }
    const { si, sw } = this;
    // The arithmetic is that of Vector3.applyMatrix4, applyMatrix3 and normalize, written out for speed.
    for (let i = 0, a = 0, o = base * 3, u = base * 4; i < N; i++, a += 3, o += 3, u += 4) {
      const X = P[a], Y = P[a + 1], Z = P[a + 2], w = 1 / (e[3] * X + e[7] * Y + e[11] * Z + e[15]);
      const x = (e[0] * X + e[4] * Y + e[8] * Z + e[12]) * w, y = (e[1] * X + e[5] * Y + e[9] * Z + e[13]) * w, z = (e[2] * X + e[6] * Y + e[10] * Z + e[14]) * w;
      p[o] = x; p[o + 1] = y; p[o + 2] = z;
      const A = R[a], B = R[a + 1], D = R[a + 2], nx = q[0] * A + q[3] * B + q[6] * D, ny = q[1] * A + q[4] * B + q[7] * D, nz = q[2] * A + q[5] * B + q[8] * D, k = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
      n[o] = nx * k; n[o + 1] = ny * k; n[o + 2] = nz * k;
      if (T) { c[o] = cr * T[a]; c[o + 1] = cg * T[a + 1]; c[o + 2] = cb * T[a + 2]; } else { c[o] = cr; c[o + 1] = cg; c[o + 2] = cb; }
      m[u] = m0; m[u + 1] = m1; m[u + 2] = m2; m[u + 3] = m3;
      if (!skin) continue;
      if (!bend) { si[u] = bone; sw[u] = 1; continue; }
      const b = bone(x, y, z); si[u] = b[0]; si[u + 1] = b[1];
      if (b.length > 3) { si[u + 2] = b[2]; sw[u] = 1 - b[3] - b[4]; sw[u + 1] = b[3]; sw[u + 2] = b[4]; } else { sw[u] = 1 - b[2]; sw[u + 1] = b[2]; }
    }
    // A mirrored shape is wound the other way, so that its faces still point outwards.
    const from = geo.index?.array, L = from ? from.length : N, idx = this.idx = grown(this.idx, this.ni + L), s1 = flip ? 2 : 1, s2 = flip ? 1 : 2;
    for (let i = 0, o = this.ni; i < L; i += 3, o += 3) { idx[o] = base + (from ? from[i] : i); idx[o + 1] = base + (from ? from[i + s1] : i + s1); idx[o + 2] = base + (from ? from[i + s2] : i + s2); }
    this.count = end; this.ni += L; return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry(), put = (k, a, size) => g.setAttribute(k, new THREE.BufferAttribute(a.slice(0, this.count * size), size));
    put('position', this.p, 3); put('normal', this.n, 3); put('color', this.c, 3); put('aMR', this.m, 4); if (this.skin) { put('skinIndex', this.si, 4); put('skinWeight', this.sw, 4); }
    const idx = this.idx.subarray(0, this.ni); g.setIndex(new THREE.BufferAttribute(this.count > 65535 ? idx.slice() : new Uint16Array(idx), 1)); return g;
  }
}
// ---- primitive helpers -----------------------------------------------------------
const gc = {}; const memo = (k, f) => gc[k] || (gc[k] = f());
export const box = () => memo('box', () => new THREE.BoxGeometry(1, 1, 1));
export const sph = (w = 12, h = 9) => memo('s' + w + h, () => new THREE.SphereGeometry(1, w, h));
export const cyl = (rt = 1, rb = 1, s = 10, open = false) => memo(`c${rt},${rb},${s},${open}`, () => new THREE.CylinderGeometry(rt, rb, 1, s, 1, open));
export const cone = (s = 8) => memo('k' + s, () => new THREE.ConeGeometry(1, 1, s));
export const torus = (t = .2, a = Math.PI * 2) => memo('t' + t + a, () => new THREE.TorusGeometry(1, t, 6, a > 6.2 && t < .05 ? 48 : 18, a));
export const rock = (seed = 0) => memo('r' + seed, () => { const g = new THREE.IcosahedronGeometry(1, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .32 * Math.sin(x * 3.1 + seed * 2) * Math.cos(y * 2.7 + seed) + .2 * Math.sin(z * 4 + seed * 3); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; });
/** Loft elliptical rings [y, rx, rz, cx, cz] into a closed tube. */
export function loft(rings, seg = 12, cap = true, arc = Math.PI * 2, a0 = 0) {
  const p = [], ix = [], full = arc > 6.28; const S = full ? seg : seg + 1;
  for (const [y, rx, rz, cx = 0, cz = 0] of rings) for (let i = 0; i < S; i++) { const a = a0 + i / seg * arc; p.push(cx + Math.sin(a) * rx, y, cz + Math.cos(a) * rz); }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < seg; i++) { const a = r * S + i, b = r * S + (i + 1) % S, c = a + S, d = b + S; if (rings[r + 1][0] > rings[r][0]) ix.push(a, b, d, a, d, c); else ix.push(a, d, b, a, c, d); }
  if (cap && full) for (const e of [0, rings.length - 1]) { const c = p.length / 3, R = rings[e]; p.push(R[3] || 0, R[0], R[4] || 0); const up = (e > 0) === (rings.at(-1)[0] > rings[0][0]); for (let i = 0; i < seg; i++) { const a = e * S + i, b = e * S + (i + 1) % S; up ? ix.push(a, b, c) : ix.push(b, a, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const blade = (len, w, th = .012, tip = .16) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w * .82, len - tip); s.lineTo(0, len); s.lineTo(-w * .82, len - tip); const g = new THREE.BufferGeometry(); const y1 = len - tip; const P = [[-w, 0, 0], [0, 0, th], [w, 0, 0], [0, 0, -th], [-w * .82, y1, 0], [0, y1, th * .8], [w * .82, y1, 0], [0, y1, -th * .8], [0, len, 0]]; const F = [[0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7], [4, 5, 8], [5, 6, 8], [6, 7, 8], [7, 4, 8], [0, 3, 2], [0, 2, 1]]; const a = []; for (const f of F) for (const i of f) a.push(...P[i]); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); return g; };
/** An axe head: thick at the socket, spreading to a thin curved edge. It points along +X. */
const axeG = (R, h0, up, dn, bow = .035) => sheet(28, 9, (u, v) => { const a = u * 6.2832, c = Math.cos(a), s = Math.sin(a), k = v ** 1.7, y = s * (s > 0 ? h0 + (up - h0) * k : h0 + (dn - h0) * k), e = v > .8 ? 1 - (v - .8) / .2 * .97 : 1; return [.012 + v * R + (1 - s * s) * bow * v * v, y, Math.sign(c) * Math.abs(c) ** .35 * (.021 - .013 * Math.min(1, v * 1.6)) * e]; }, { wrap: true, c: [R * .5, 0, 0], tint: (u, v) => v > .8 ? 1.35 : v < .16 ? .7 : .95 });
const plateG = (pts, th) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 1 }); return g; };

const STEEL = '#b9bec6', IRON = '#7d8288', DARK = '#3b3d42', WOOD = '#5a3c22', LEATH = '#4a3220', BRASS = '#b48a3c', BRONZE = '#8f6a35', BONE = '#cdbf9d';
const mS = [1, .34, 0, 0], mI = [.9, .5, 0, 0], mW = [0, .8, 0, 2], mL = [0, .7, 0, 0], mB = [1, .3, 0, 0], mBone = [0, .72, 0, 0], mC = [0, .95, 0, 4];

/** Add a weapon with its grip at the origin and its length along local +Y, transformed by `m`. */
export function weaponParts(b, base, m, bone = 0, o = {}) {
  const A = (g, mm, c, mr) => b.add(g, m.clone().multiply(mm), c, mr, bone); const gl = o.glow; const bl = gl ? [.6, .3, 1.6, 0] : mS, bc = gl || (o.fine && !o.plus ? '#959aa2' : o.old ? '#8b8478' : o.plus ? '#cfd8e6' : STEEL), mm = o.old ? [.8, .62, 0, 0] : o.fine && !gl ? [1, .3, 0, 11] : bl;
  const sword = (len, w, grip, guard) => { A(blade(len, w, .014, len * .16), mat(0, grip * .5 + .03), bc, mm); A(box(), mat(0, grip * .5 + .015, 0, 0, 0, 0, guard, .035, .045), o.plus ? BRASS : IRON, mB); A(cyl(1, 1, 7), mat(0, 0, 0, 0, 0, 0, .019, grip, .019), LEATH, mL); A(sph(8, 6), mat(0, -grip * .5 - .02, 0, 0, 0, 0, .034), o.plus ? BRASS : IRON, mB); };
  const haft = (len, off = 0, r = .02) => A(cyl(1, 1, 7), mat(0, off, 0, 0, 0, 0, r, len, r), WOOD, mW);
  switch (base) {
    case 'dagger': case 'dart': sword(base === 'dart' ? .2 : .3, .02, .12, .1); break;
    case 'shortsword': sword(.55, .032, .14, .18); break; case 'longsword': sword(.84, .032, .16, .24); break; case 'broadsword': sword(.78, .045, .16, .2); break;
    case 'scimitar': for (let i = 0; i < 6; i++) A(box(), mat(0, .15 + i * .13, i * i * .009, i * .1, 0, 0, .012, .15, .06 - (i === 5 ? .025 : 0)), bc, mm); A(box(), mat(0, .09, 0, 0, 0, 0, .05, .03, .16), BRASS, mB); A(cyl(1, 1, 7), mat(0, 0, 0, 0, 0, 0, .019, .16, .019), LEATH, mL); break;
    case 'bastard': sword(1.0, .036, .26, .28); break; case 'greatsword': sword(1.25, .044, .34, .36); break;
    case 'handaxe': case 'battleaxe': { const L = base === 'handaxe' ? .55 : .85, s = base === 'handaxe' ? .8 : 1.25; haft(L, L * .32); const g = memo('axe', () => axeG(.155, .038, .115, .15)); A(g, mat(0, L * .72, 0, 0, -Math.PI / 2, 0, s), bc, mm); base === 'battleaxe' ? A(g, mat(0, L * .72, 0, 0, Math.PI / 2, 0, s * .8), bc, mm) : A(box(), mat(0, L * .72, -.035, 0, 0, 0, .03, .045, .05), IRON, mI); A(cyl(1, 1, 10), mat(0, L * .72, 0, 0, 0, 0, .03, .11, .034), IRON, mI); for (let i = 0; i < 7; i++) A(torus(.3), mat(0, -.09 + i * .03, 0, 1.57, 0, .1, .0175), LEATH, mL); break; }
    case 'halberd': { haft(1.9, .35); const g = memo('halb', () => axeG(.17, .06, .13, .2, .02)); A(g, mat(0, 1.08, 0, 0, -Math.PI / 2, 0, 1.2), bc, mm); A(cyl(1, 1, 10), mat(0, 1.1, 0, 0, 0, 0, .027, .24, .03), IRON, mI); A(blade(.38, .03, .014, .3), mat(0, 1.25), bc, mm); A(cone(5), mat(0, 1.08, -.12, -Math.PI / 2, 0, 0, .03, .18, .03), IRON, mI); break; }
    case 'club': A(memo('club', () => tube(Array.from({ length: 18 }, (_, i) => { const t = i / 17; return [Math.sin(t * 5) * .009, -.13 + t * .92, Math.cos(t * 4) * .008]; }), t => (.024 + .055 * t ** 1.4 * (t > .94 ? .8 : 1)) * (1 + .1 * Math.sin(t * 34)), 10, { tint: t => .65 + .35 * Math.sin(t * 23) ** 2 })), mat(), WOOD, mW); if (o.spiked) for (let i = 0; i < 8; i++) A(cone(4), mat(Math.cos(i * 2.4) * .06, .4 + i * .035, Math.sin(i * 2.4) * .06, Math.sin(i * 2.4) * 1.57, 0, -Math.cos(i * 2.4) * 1.57, .012, .07, .012), IRON, mI); break;
    case 'mace': case 'morningstar': haft(.6, .22); A(sph(9, 7), mat(0, .56, 0, 0, 0, 0, base === 'mace' ? .055 : .08), bc, mm); for (let i = 0; i < (base === 'mace' ? 6 : 10); i++) { const a = i / (base === 'mace' ? 6 : 10) * 6.283 * (base === 'mace' ? 1 : 3); base === 'mace' ? A(box(), mat(Math.cos(a) * .065, .56, Math.sin(a) * .065, 0, -a, 0, .07, .17, .014), bc, mm) : A(cone(4), mat(Math.cos(a) * .09, .51 + (i % 3) * .05, Math.sin(a) * .09, Math.sin(a) * 1.57, 0, -Math.cos(a) * 1.57, .014, .07, .014), bc, mm); } break;
    case 'hammer': haft(.62, .22); A(box(), mat(0, .55, .02, 0, 0, 0, .075, .085, .17), bc, mm); A(cone(5), mat(0, .55, -.11, -1.57, 0, 0, .03, .11, .03), bc, mm); break;
    case 'maul': haft(1.5, .35, .03); for (const [z0, L, R] of [[0, .4, .148], [.2, .09, .175], [-.2, .09, .175], [.255, .03, .15], [-.255, .03, .15]]) A(cyl(1, 1, 32), mat(0, 1.1, z0, 1.57, 0, 0, R, L, R), Math.abs(z0) > .23 ? '#4a3420' : BRONZE, [1, .42, 0, 11]); for (const s of [-1, 1]) { A(torus(.045), mat(0, 1.1, s * .146, 0, 0, 0, .152), '#ff4a0c', [0, .5, 1.5, 0]); A(torus(.045), mat(0, 1.1, s * .247, 0, 0, 0, .165), BRASS, mB); A(cyl(1, 1, 12), mat(0, 1.1 + s * .165, 0, 0, 0, 0, .05, .06, .05), IRON, mI); } break;
    case 'flail': haft(.6, .2); for (let i = 0; i < 4; i++) A(torus(.3), mat(0, .52 + i * .035, .02 * i, 0, i % 2 * 1.57, 0, .018), IRON, mI); A(sph(8, 6), mat(0, .7, .08, 0, 0, 0, .065), bc, mm); for (let i = 0; i < 6; i++) A(cone(4), mat(Math.cos(i) * .07, .7, .08 + Math.sin(i) * .07, Math.sin(i) * 1.57, 0, -Math.cos(i) * 1.57, .012, .05, .012), bc, mm); break;
    case 'staff': haft(1.75, .2, .021); if (o.orb) { A(sph(10, 8), mat(0, 1.12, 0, 0, 0, 0, .055), o.orb, [0, .2, 2.2, 0]); for (let i = 0; i < 4; i++) A(torus(.12, 2.2), mat(0, 1.1, 0, 0, i * 1.57, .5, .085), IRON, mI); } else { A(cyl(1, 1, 7), mat(0, 1.05, 0, 0, 0, 0, .027, .08, .027), IRON, mI); A(cyl(1, 1, 7), mat(0, -.62, 0, 0, 0, 0, .027, .08, .027), IRON, mI); } break;
    case 'shortbow': case 'longbow': { const L = base === 'longbow' ? .82 : .58; for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const t0 = i / 6, t1 = (i + 1) / 6, y0 = t0 * L, y1 = t1 * L, z0 = -t0 * t0 * .26, z1 = -t1 * t1 * .26; A(cyl(1, 1, 6), mat(0, s * (y0 + y1) / 2, (z0 + z1) / 2, s * Math.atan2(z1 - z0, y1 - y0), 0, 0, .019 - t0 * .009, Math.hypot(y1 - y0, z1 - z0) * 1.08, .019 - t0 * .009), o.plus ? '#6e4a2a' : WOOD, mW); } A(cyl(1, 1, 4), mat(0, 0, -.26, 0, 0, 0, .003, L * 2, .003), '#d8d0b8', mL); A(cyl(1, 1, 7), mat(0, 0, 0, 0, 0, 0, .024, .13, .024), LEATH, mL); break; }
    case 'sling': A(box(), mat(0, -.08, 0, 0, 0, 0, .02, .26, .006), LEATH, mL); A(sph(6, 5), mat(0, -.22, 0, 0, 0, 0, .03), IRON, mL); break;
  }
}
// ---- humanoids -------------------------------------------------------------------
const HB = { root: 0, hips: 1, spine: 2, chest: 3, neck: 4, head: 5, shR: 6, elR: 7, haR: 8, shL: 9, elL: 10, haL: 11, hiR: 12, knR: 13, foR: 14, hiL: 15, knL: 16, foL: 17, c1: 18, c2: 19, c3: 20, jaw: 21 };
const HP = [[-1, 0, 0, 0], [0, 0, .95, 0], [1, 0, 1.1, 0], [2, 0, 1.28, 0], [3, 0, 1.5, 0], [4, 0, 1.58, .01], [3, -.2, 1.44, 0], [6, -.235, 1.16, 0], [7, -.25, .89, .03], [3, .2, 1.44, 0], [9, .235, 1.16, 0], [10, .25, .89, .03], [1, -.1, .92, 0], [12, -.11, .5, .01], [13, -.11, .09, 0], [1, .1, .92, 0], [15, .11, .5, .01], [16, .11, .09, 0], [3, 0, 1.42, -.13], [18, 0, 1.02, -.18], [19, 0, .62, -.22], [5, 0, 1.6, .03]];
const yb = (a, b, y0, y1) => (x, y) => [a, b, clamp((y - y0) / (y1 - y0), 0, 1)];
const torsoW = (x, y) => y < 1.0 ? [1, 2, 0] : y < 1.18 ? [1, 2, (y - 1) / .18] : y < 1.32 ? [2, 3, (y - 1.18) / .14] : [3, 3, 0];
const armW = (s, h) => (x, y) => y > 1.16 ? [h, s, clamp((y - 1.1) / .14, 0, 1)] : y > 1.1 ? [h, s, clamp((y - 1.1) / .14, 0, 1)] : [h, h, 0];
const legW = (t, k) => (x, y) => [k, t, clamp((y - .44) / .13, 0, 1)];
const skirtW = side => (x, y, z) => { const k = clamp((.95 - y) / .5, 0, .85), l = x < 0 ? 12 : 15; return [1, l, k * clamp(Math.abs(x) * 9, 0, 1)]; };

function quiver(b) { const m = mat(-.08, 1.25, -.19, -.1, 0, .45); b.add(cyl(1, .85, 8), m.clone().multiply(mat(0, 0, 0, 0, 0, 0, .05, .46, .05)), LEATH, mL, 3); for (let i = 0; i < 6; i++) { b.add(cyl(1, 1, 4), m.clone().multiply(mat(Math.cos(i) * .022, .27, Math.sin(i) * .022, 0, 0, 0, .005, .16, .005)), WOOD, mW, 3); b.add(box(), m.clone().multiply(mat(Math.cos(i) * .022, .32, Math.sin(i) * .022, 0, i, 0, .025, .06, .004)), '#c9c2b0', mC, 3); } }

const BUILD = {
  person: (b, o) => figure(b, o, { weapon: weaponParts }),
  skeleton: (b, o) => figure(b, { ...o, bones: 1, old: !o.ember, sex: 'm', armor: o.plate ? 'plate' : o.mail ? 'chain' : 'none', rag: o.wpn === 'shortbow' ? '#33291f' : '#3a2f26', cloth: '#352a24', cloth2: '#1d1713', trim: '#4a3c28', shieldC: '#3a2622', noGear: 1, helm: o.plate ? 'greathelm' : o.helm ? 'helm' : o.cap ? 'cap' : null, recol: o.ember ? { [METAL.STEEL]: '#3d3735', [METAL.DARK]: '#241f1d', [METAL.MAILC]: '#2f2a28', [METAL.BRASS]: '#5a3a20' } : null, wglow: o.ember ? '#c2461a' : null }, { weapon: weaponParts, ember: o.ember }),
  zombie: (b, o) => { const v = o.v || 0, sk = '#6a7259'; figure(b, { ...o, sculpt: 1, seed: v * 17, torn: 1, armor: 'cloth', cloth: v % 2 ? '#4d4436' : '#38352f', cloth2: '#26201a', trim: '#2b241b', skin: sk, bareArms: 1, noGear: 1, claws: 1, boot: '#241b14', hair: v % 3 ? '#2b251f' : '#5a554a', tonsure: v % 3 === 0, bulk: 1.05, eye: '#d8d2a0', face: { gaunt: 1.4, rot: 1.6, age: 1.6, jaw: v % 2 ? -.4 : .8, stubble: 0, nose: -.8 + v % 3 * .7 } }, { weapon: weaponParts, paw }); },
  ghoul: (b, o) => { if (!o.robe) return ghoul(b, o); figure(b, { ...o, armor: 'robe', cloth: '#241818', cloth2: '#15100f', trim: '#5e4c2c', sigil: 1, holy: 1, mantle: 1, mantleC: '#1a1211', cloak: '#1c1312', fur: '#241f1b', noGear: 1, ghoul: 1, claws: 1, skin: '#8a8672', crown: 0 }, { weapon: weaponParts, paw }); },
  shadow: (b, o) => figure(b, { ...o, armor: 'robe', plain: 1, cloth: '#07080c', cloth2: '#050609', skin: '#050609', hood: 1, eye: '#bfe0ff', noGear: 1, void: 1, claws: 1, rope: '#0a0b10', face: { gaunt: 1.6, stubble: 0 } }, { weapon: weaponParts, paw }),
  wight: (b, o) => figure(b, { ...o, armor: 'chain', old: 1, cloth: '#1f232a', cloth2: '#15171b', trim: '#4a4636', skin: '#74828a', hair: '#c8ccd0', long: 1, hairdo: 'loose', tail: 1, eye: '#7fd0ff', cloak: '#171a21', fur: '#23252b', noGear: 1, crown: 1, face: { gaunt: 1.3, rot: .8, age: 1.5, stubble: 0, jaw: -.4, nose: -.6 } }, { weapon: weaponParts }),
  cultist: (b, o) => {
    const kit = { weapon: weaponParts }, orb = o.wpn === 'staff' ? '#ff7a2a' : null;
    if (o.abbot) return figure(b, { ...o, armor: 'robe', hood: 0, cloth: '#4a3a26', cloth2: '#7a5c26', trim: '#94742f', sigil: 1, mantle: 1, mantleC: '#2c1d14', holy: 1, cloak: '#2e1d14', fur: '#1f1a17', rope: '#94742f', hair: '#c9c4ba', tonsure: 1, beard: 1.2, face: { age: 1.4, nose: 1, jaw: -.3, cheek: .8, gaunt: 1, brow: 1.1, iris: [.35, .16, .04] }, noGear: 1, orb }, kit);
    if (o.dead) return figure(b, { ...o, armor: 'robe', cloth: o.col, cloth2: '#1a1511', plain: 1, noGear: 1, skin: '#767a66', eye: '#cfd8b0', face: { gaunt: 1.2, rot: 1, age: 1.3, stubble: 0 } }, kit);
    return figure(b, { ...o, armor: 'robe', hood: 1, cloth: o.col || '#33201e', cloth2: '#16100e', trim: o.col ? '#8a6a30' : '#6a2a1a', sigil: !!o.col, tight: !o.col, noGear: 1, holy: 1, skin: '#8d7464', eye: '#ff9a4a', face: { gaunt: .6, age: .8 }, orb }, kit); },
  gnoll: (b, o) => gnoll(b, o, { weapon: weaponParts, quiver }),
  ogre: (b, o) => ogre(b, o, { weapon: weaponParts }),
  troll,
  founder: (b, o) => { const br = [1, .4, 0, 11]; figure(b, { ...o, armor: 'plate', bulk: 1.42, recol: { [METAL.STEEL]: '#6e4f2a', [METAL.DARK]: '#33251a', [METAL.MAILC]: '#4a3a28', [METAL.BRASS]: '#a87a3a' }, cloth: '#1c1512', cloth2: '#120e0c', skin: '#6a5648', eye: '#ffb060', hair: '#7a7068', beard: 1.8, noGear: 1, glove: '#33251a', face: { age: 1.5, brow: 1.6, jaw: 1.2, nose: 1.2, gaunt: .7, scar: 1, stubble: 0 } }, { weapon: weaponParts }); b.add(loft([[1.05, .27, .25, 0, .02], [1.15, .24, .215, 0, .02], [1.3, .235, .2, 0, .015], [1.44, .19, .16], [1.52, .1, .09]], 18), null, BRONZE, br, 3); b.add(torus(.08), mat(0, 1.07, .02, 1.57, 0, 0, .27, .25, .25), BRASS, mB, 3); const on = ([x, y]) => { const k = clamp((y - 1.05) / .39, 0, 1), rx = lerp(.262, .192, k), rz = lerp(.236, .163, k ** 1.2); return [x, y, .02 * (1 - k) + rz * Math.sqrt(Math.max(.02, 1 - (x / rx) ** 2)) + .0015 + .046 * smooth(clamp((y - 1.225) / .06, 0, 1))]; }; for (const [P, r] of [[[[-.03, 1.44], [-.01, 1.4], [-.035, 1.36], [.012, 1.31], [-.008, 1.27], [.03, 1.22], [.014, 1.17], [.04, 1.1]], .0085], [[[.012, 1.31], [.05, 1.325], [.07, 1.3], [.115, 1.32], [.14, 1.3]], .006], [[[-.035, 1.36], [-.075, 1.345], [-.09, 1.31], [-.14, 1.3]], .0055], [[[.03, 1.22], [.075, 1.205], [.095, 1.225], [.15, 1.2]], .0058], [[[-.008, 1.27], [-.05, 1.24], [-.06, 1.2], [-.11, 1.17], [-.12, 1.13]], .0065], [[[-.06, 1.2], [-.045, 1.16], [-.06, 1.12]], .0045]]) b.add(tube(P.map(on), t => r * (1 - t * .75) * (.8 + .3 * Math.sin(t * 17)), 6, { flat: .5, up: () => [0, 0, 1] }), null, '#ff4a0c', [0, .5, 1.5, 0], 3); b.add(sph(14, 9), mat(.24, 1.5, 0, 0, 0, -.35, .17, .13, .17), BRONZE, br, 9); b.add(loft([[1.36, .15, .15, -.24, 0], [1.44, .115, .115, -.24, 0], [1.56, .075, .075, -.24, 0], [1.6, .02, .02, -.24, 0]], 14), null, BRONZE, br, 6); b.add(loft([[.9, .065, .068, -.25, .02], [1.02, .08, .082, -.243, .01], [1.16, .06, .062, -.236, 0]], 12), null, BRONZE, br, 7); },
};
const HUMAN = new Set(Object.keys(BUILD)), SCULPTED = new Set(['cultist', 'wight', 'founder', 'skeleton', 'shadow', 'gnoll', 'ogre']);

// ---- quadrupeds, spiders, oddities -------------------------------------------------
const QP = o => { const rat = o.style === 'rat', y = rat ? .42 : .52, k = rat ? .8 : 1; return [[-1, 0, 0, 0], [0, 0, .52, 0], [1, 0, .54, .32], [2, 0, rat ? .52 : .64, .48], [3, 0, rat ? .47 : .6, .5], [1, 0, .5, -.48], [5, 0, .4, -.75], ...[[-.11, .3], [.11, .3], [-.11, -.36], [.11, -.36]].flatMap(([x, z], i) => [[1, x, y, z], [7 + i * 2, x, .25 * k, z + (i > 1 ? -.05 : 0)]])]; };
const SPB = () => [[-1, 0, 0, 0], [0, 0, .42, 0], [1, 0, .45, -.12], ...Array.from({ length: 8 }, (_, i) => { const s = i % 2 ? 1 : -1, ang = .85 - (i >> 1) * .56, dx = Math.cos(ang) * s, dz = Math.sin(ang); return [[1, dx * .12, .42, .06 + dz * .12], [3 + i * 2, dx * .42, .74, .06 + dz * .42]]; }).flat()];
/** The rounded end of a chest lid. */
const halfDisc = () => memo('halfDisc', () => new THREE.CylinderGeometry(1, 1, 1, 14, 1, false, 0, Math.PI));
/** An open box with a hollow lid of curved planks. The lid hinges at the back, along y .4, z -.25. */
export function chestParts(b, bodyBone = 0, lidBone = 0, o = {}) {
  const w = '#4b3320', w2 = '#42301f', dark = '#1c130c', T = o.q > 1 ? BRASS : IRON, tm = o.q > 1 ? mB : mI, B = (x, y, z, sx, sy, sz, c = w, m = mW) => b.add(box(), mat(x, y, z, 0, 0, 0, sx, sy, sz), c, m, bodyBone);
  for (const s of [-1, 1]) { B(0, .2, s * .2325, .78, .4, .035); B(s * .3725, .2, 0, .035, .4, .43); B(0, .22, s * .213, .71, .34, .004, dark); B(s * .353, .22, 0, .004, .34, .425, dark); }
  B(0, .045, 0, .71, .03, .43, dark); B(0, .03, .256, .82, .06, .03, T, tm); B(0, .03, -.256, .82, .06, .03, T, tm); for (const s of [-1, 1]) B(s * .396, .03, 0, .03, .06, .54, T, tm);
  for (const x of [-.33, 0, .33]) for (const s of [-1, 1]) B(x, .2, s * .254, .07, .4, .018, T, tm);
  B(0, .325, .268, .1, .12, .02, BRASS, mB); B(0, .32, .28, .02, .045, .01, '#050403', mL);
  const L = (x, r, a, sx, th, wd, c, m) => b.add(box(), mat(x, .4 + Math.sin(a) * r, Math.cos(a) * r, -a, 0, 0, sx, wd, th), c, m, lidBone), n = 8;
  for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI; L(0, .232, a, .78, .03, .101, i % 2 ? w : w2, mW); L(0, .2145, a, .71, .004, .088, dark, mW); for (const x of [-.33, 0, .33]) L(x, .253, a, .07, .014, .106, T, tm); }
  for (const s of [-1, 1]) { b.add(halfDisc(), mat(s * .3725, .4, 0, 0, 0, Math.PI / 2, .235, .035, .235), w, mW, lidBone); b.add(box(), mat(s * .3725, .403, 0, 0, 0, 0, .035, .008, .46), w2, mW, lidBone); }
  b.add(box(), mat(0, .425, .262, 0, 0, 0, .06, .09, .016), BRASS, mB, lidBone);
}
function mimic(b) { chestParts(b, 1, 2); for (let i = 0; i < 9; i++) { b.add(cone(5), mat(-.32 + i * .08, .45, .22, 0, 0, 0, .026, .13, .026), '#e6dcb8', mBone, 1); b.add(cone(5), mat(-.29 + i * .073, .4, .245, Math.PI, 0, 0, .024, .11, .024), '#e6dcb8', mBone, 2); } for (let i = 0; i < 6; i++) b.add(sph(8, 6), mat(Math.sin(i) * .05, .42 - i * .03, .16 + i * .085, 0, 0, 0, .1 - i * .008, .035, .07), '#8a2430', [0, .25, 0, 3], 3); for (const s of [-1, 1]) { b.add(sph(8, 6), mat(s * .18, .5, .1, 0, 0, 0, .05), '#ffce4a', [0, .3, 2.5, 0], 2); for (let i = 0; i < 2; i++) b.add(cone(5), mat(s * .34, .04, -.1 + i * .25, Math.PI, 0, s * .4, .07, .16, .07), '#4b3320', mW, 1); } }
function cube(b) { b.add(box(), mat(0, .02, 0, 0, 0, 0, .01), '#000', mL, 1); for (let i = 0; i < 9; i++) { const x = Math.sin(i * 2.4) * .42, z = Math.cos(i * 3.1) * .42, y = .3 + (i * .37 % 1.1); i % 3 === 0 ? (b.add(sph(9, 7), mat(x, y, z, i, i, 0, .09, .1, .11), BONE, mBone, 1), b.add(box(), mat(x, y - .08, z + .03, i, i, 0, .07, .04, .08), BONE, mBone, 1)) : b.add(cyl(1, 1, 5), mat(x, y, z, i, 0, i * 2, .02, .36, .02), BONE, mBone, 1); } weaponParts(b, 'longsword', mat(.2, .5, .1, .7, 0, .9), 1, { old: 1 }); }

// ---- the rig -------------------------------------------------------------------------
const SHAPES = new Map(), KEEP = 60, gone = g => { if (g.userData.old && g.userData.users <= 0) g.dispose(); };
/** Lets go of a figure's shape. Shapes are kept for the next figure that looks the same; the oldest are freed first. */
export const drop = g => { g.userData.users--; gone(g); };
/** Makes a monster's shape ahead of time. */
export const ready = model => { const R = new Rig(model); drop(R.mesh.geometry); R.mat.dispose(); };
export class Rig {
  constructor(spec) {
    if (SCULPTED.has(spec.kind)) spec = { ...spec, sculpt: 1 };
    this.spec = spec; this.group = new THREE.Group(); this.hum = HUMAN.has(spec.kind); this.t = Math.random() * 10; this.phase = Math.random() * 6; this.cl = [0, 0, 0]; this.lastRot = 0; this.ghost = spec.kind === 'shadow' || spec.ghost;
    this.mat = propMaterial({ transparent: this.ghost, opacity: this.ghost ? .72 : 1 }); this.build(spec);
  }
  build(spec) {
    this.spec = spec; if (this.mesh) { this.group.remove(this.mesh); drop(this.mesh.geometry); this.mesh.skeleton.dispose(); }
    // Figures that look the same share a single shape, which is made only once.
    const key = JSON.stringify({ ...spec, scale: 0, tall: 0, wide: 0 }), had = SHAPES.get(key), b = had ? { add() { return this; } } : new Builder(true); let bp;
    if (this.hum) { if (!had) BUILD[spec.kind](b, spec); bp = spec.sculpt ? [...HP, [10, .24, 1.03, .03]] : HP; } else if (spec.kind === 'quad') { if (!had) quad(b, spec); bp = QP(spec); } else if (spec.kind === 'spider') { if (!had) spider(b, spec); bp = SPB(); } else if (spec.kind === 'mimic') { mimic(b); bp = [[-1, 0, 0, 0], [0, 0, 0, 0], [1, 0, .4, -.25], [1, 0, .4, .1]]; } else { cube(b); bp = [[-1, 0, 0, 0], [0, 0, 0, 0]]; }
    const bones = bp.map(() => new THREE.Bone()); bp.forEach(([p, x, y, z], i) => { if (p < 0) bones[i].position.set(x, y, z); else { bones[i].position.set(x - bp[p][1], y - bp[p][2], z - bp[p][3]); bones[p].add(bones[i]); } });
    this.bones = bones; this.rest = bones.map(q => q.position.clone()); const g = had || b.geometry(); g.userData.users = (g.userData.users || 0) + 1; SHAPES.delete(key); SHAPES.set(key, g); if (SHAPES.size > KEEP) { const [k, o] = SHAPES.entries().next().value; SHAPES.delete(k); o.userData.old = true; gone(o); } const mesh = this.mesh = new THREE.SkinnedMesh(g, this.mat); mesh.add(bones[0]); mesh.bind(new THREE.Skeleton(bones)); mesh.castShadow = !this.ghost; mesh.receiveShadow = true; mesh.frustumCulled = false; this.group.add(mesh);
    const s = spec.scale || 1; mesh.scale.set(s * (spec.wide || 1), s * (spec.tall || 1), s * (spec.wide || 1)); this.height = (this.hum ? 1.85 : spec.kind === 'cube' ? 1.6 : .9) * s * (spec.tall || 1);
    if (spec.kind === 'cube' && !this.jelly) { this.jelly = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.6, 1.5, 6, 6, 6), new THREE.MeshPhysicalMaterial({ color: '#7fa88a', transparent: true, opacity: .34, roughness: .08, metalness: 0, clearcoat: 1, emissive: '#1a3a2a', emissiveIntensity: .35, depthWrite: false })); this.jelly.position.y = .8; this.group.add(this.jelly); }
  }
  /** World position of a hand bone, for spells and arrows. */
  hand(left, out = new THREE.Vector3()) { const b = this.hum ? this.bones[left ? 11 : 8] : this.bones[Math.min(3, this.bones.length - 1)]; return b.getWorldPosition(out); }
  setOpacity(o) { const t = o < .99 || this.ghost; if (this.mat.transparent !== t) { this.mat.transparent = t; this.mat.needsUpdate = true; } this.mat.opacity = o * (this.ghost ? .72 : 1); this.mesh.castShadow = o > .6 && !this.ghost; }
  flash(r, g, b) { this.mat.userData.u.uFlash.value.setRGB(r, g, b); }
  rim(c, k = 1) { this.mat.userData.u.uRim.value.set(c).multiplyScalar(k); }
  /**
   * s: { move 0..n speed, run, act: {k, t 0..1}, dead 0..1, held, hurt, guard, two, bow }
   */
  update(dt, s) {
    // A dead creature lies still: no breathing, and no wagging tail.
    if (!s.held && !s.gone) this.t += dt; const t = this.t, B = this.bones; if (s.move > .05) this.phase += dt * (this.spec.sculpt ? cadence(s.move, this.spec.tall || 1) : this.hum ? 2.2 + s.move * 1.75 : 4 + s.move * 2.2) / Math.sqrt(this.spec.scale || 1);
    if (this.hum) { this.humPose(dt, s, t, B); if (this.spec.sculpt) streak(this, s); } else if (this.spec.kind === 'quad') this.quadPose(s, t, B); else if (this.spec.kind === 'spider') this.spiderPose(s, t, B); else if (this.spec.kind === 'mimic') { const a = s.act ? Math.sin(s.act.t * Math.PI) : 0; B[2].rotation.x = -.35 - Math.sin(t * 5) * .08 - a * .9; B[3].rotation.x = Math.sin(t * 4) * .15; B[3].position.z = this.rest[3].z + a * .3; B[1].position.y = s.move > .05 ? Math.abs(Math.sin(this.phase * 1.4)) * .16 : 0; if (s.dead) { B[2].rotation.x = -1.9; B[1].rotation.x = 0; B[1].position.y = 0; } }
    else if (this.jelly) { const q = Math.sin(t * 2.2) * .03 + (s.act ? Math.sin(s.act.t * Math.PI) * .14 : 0); this.jelly.scale.set(1 + q, 1 - q, 1 + q); if (s.dead) { this.jelly.scale.set(1 + s.dead * .7, Math.max(.05, 1 - s.dead), 1 + s.dead * .7); this.jelly.position.y = .8 * this.jelly.scale.y; B[1].scale.y = Math.max(.12, 1 - s.dead); } }
  }
  humPose(dt, s, t, B) {
    const K = this.spec.kind, beast = K === 'ghoul' || K === 'troll', zom = K === 'zombie'; const mv = clamp(s.move / 1.6, 0, 1), run = clamp((s.move - 2.6) / 2.4, 0, 1), p = this.phase, S = Math.sin(p), Co = Math.cos(p); const br = Math.sin(t * (zom ? 1.1 : 1.7)) * .5 + .5;
    const R = (i, x, y = 0, z = 0) => B[i].rotation.set(x, y, z); const amp = lerp(.48, .85, run) * mv;
    // stance: legs
    const F = this.spec.sculpt && !s.sit && !(s.dead > 0) ? body(this, dt, s, t, B) : null; if (this.spec.sculpt && !F) { B[1].position.x = B[1].position.z = 0; if (B[22]) B[22].quaternion.identity(); }
    if (!F) {
    const crouch = beast ? .5 : s.stealth ? .55 : zom ? .1 : .08 + (s.guard ? .1 : 0);
    let low = 9; const leg = (hi, kn, fo, sg) => { const sw = Math.sin(p + sg) * amp, lift = Math.max(0, Math.cos(p + sg)) * mv; const h = -sw - crouch - lift * lerp(.18, .5, run), k = crouch * 1.7 + lift * lerp(.6, 1.25, run) + mv * .1; R(hi, h, 0, (hi === 12 ? -1 : 1) * (s.guard && !mv ? .1 : .035)); R(kn, k); R(fo, beast ? -(h + k) - .28 : -(h + k) * .75); if (beast) low = Math.min(low, .95 - .03 * Math.cos(.28) - .42 * Math.cos(.28 + h) - .41 * Math.cos(.28 + h + k) - .09); };
    leg(12, 13, 14, 0); leg(15, 16, 17, Math.PI); if (s.guard && !mv && !beast) { B[12].rotation.x += .18; B[15].rotation.x -= .22; B[16].rotation.x += .12; }
    const bob = Math.abs(Co) * .035 * mv * (1 + run); B[1].position.y = this.rest[1].y - crouch * crouch * .42 - .012 * crouch - mv * .02 + bob - br * .004; if (beast) B[1].position.y = this.rest[1].y - low;
    R(1, run * .08 + (beast ? .28 : 0), S * .1 * mv, Co * .03 * mv); R(2, (beast ? .35 : zom ? .16 : .03) + run * .1 + (s.stealth ? .3 : 0) + br * .012, -S * .1 * mv); R(3, (beast ? .22 : zom ? .12 : 0) + br * .018, -S * .1 * mv + (s.guard ? -.12 : 0)); R(4, beast ? -.4 : 0); R(5, (beast ? -.42 : zom ? .15 : 0) - run * .1 - (s.stealth ? .25 : 0), zom ? .3 : Math.sin(t * .37) * .12 * (1 - mv), zom ? .25 : 0); if (B[21]) R(21, zom || beast ? .2 + br * .1 : 0); }
    // arms at rest
    const aS = amp * .75; let rx = S * aS + (s.guard ? -.42 : -.08), re = -.28 - run * .7 - (s.guard ? .55 : 0), rh = s.guard ? -.1 : .25, rz = -.09, lx = -S * aS + (s.guard ? -.35 : -.06), le = -.26 - run * .7 - (s.guard ? .9 : 0), lz = .09, ry = 0, ly = s.guard ? -.3 : 0, lh = 0;
    if (beast) { rx = -.55 + S * aS; lx = -.55 - S * aS; re = le = -.6; rz = -.25; lz = .25; } if (zom) { rx = -1.15 + Math.sin(t) * .06; lx = -.95 + Math.sin(t + 1) * .06; re = le = -.35; }
    if (s.two && !s.act) { rx = -.62; re = -.75; ry = .25; lx = -.72; le = -1.0; ly = -.55; rh = -.25; } if (s.bow && !s.act) { lx = -.35 - S * aS * .3; le = -.35; }
    if (F) { const a = {}; armsOf(this, s, t, B, F, a); ({ rx, re, rh, rz, ry, lx, le, lz, ly, lh } = a); }
    let hy = 0; if (F && this.spec.wpn === 'staff' && !s.act && !F.on && !s.sit) { const k = 1 - clamp(F.G || 0, 0, 1), sw = S * aS * .25; rx = lerp(rx, -.12 + sw, k); re = lerp(re, -.5, k); rz = lerp(rz, -.36, k); ry = lerp(ry, 0, k); hy = -.3 * k; rh = lerp(rh, -1.02 - sw - B[2].rotation.x - B[3].rotation.x, k); lx = lerp(lx, -.06 - S * aS, k); le = lerp(le, -.3, k); ly = lerp(ly, 0, k); } // the staff stands upright beside its owner
    // actions
    if (s.act && !(F && F.on && s.act.k !== 'slam')) {
      const q = s.act.t, k = s.act.k, wind = smooth(clamp(q / .38, 0, 1)), hit = smooth(clamp((q - .38) / .16, 0, 1)), rec = smooth(clamp((q - .66) / .34, 0, 1)); const ph = (rest, w, h) => lerp(lerp(lerp(rest, w, wind), h, hit), rest, rec);
      if (k === 'slash' || k === 'chop') { const v = s.act.v || 0; rx = ph(rx, -2.75, -.75); re = ph(re, -1.05, -.12); rh = ph(rh, -.35, .95); rz = ph(rz, -.35 + v * -.3, .35); ry = ph(0, -.35, .5); B[2].rotation.y += ph(0, .42, -.5); B[3].rotation.y += ph(0, .3, -.4); B[2].rotation.x += ph(0, -.14, .3); B[1].rotation.x += ph(0, -.05, .1); if (s.two) { lx = ph(lx, -2.5, -.85); le = ph(le, -1.2, -.4); ly = ph(ly, -.5, -.5); } B[12].rotation.x += ph(0, .12, .22); B[15].rotation.x += ph(0, -.1, -.4); B[16].rotation.x += ph(0, .1, .35); }
      else if (k === 'swipe') { rx = ph(rx, -1.35, -1.15); ry = ph(0, -1.0, .9); re = ph(re, -.9, -.15); rh = ph(rh, .6, 1.3); rz = ph(rz, -.6, .2); B[2].rotation.y += ph(0, .6, -.65); B[3].rotation.y += ph(0, .3, -.4); if (s.two) { lx = -1.2; le = -.7; ly = ph(ly, .4, -.9); } B[15].rotation.x += ph(0, 0, -.3); B[16].rotation.x += ph(0, 0, .3); }
      else if (k === 'thrust') { rx = ph(rx, .55, -1.45); re = ph(re, -1.9, -.05); rh = ph(rh, 1.2, 1.5); B[2].rotation.y += ph(0, .5, -.45); B[2].rotation.x += ph(0, 0, .28); B[15].rotation.x += ph(0, 0, -.45); B[16].rotation.x += ph(0, 0, .3); }
      else if (k === 'off') { lx = ph(lx, -2.4, -.8); le = ph(le, -1.0, -.15); lh = ph(0, -.3, .9); B[2].rotation.y += ph(0, -.4, .5); B[2].rotation.x += ph(0, -.1, .2); }
      else if (k === 'claw') { const v = s.act.v || 0; if (v % 2) { rx = ph(rx, -2.4, -.7); re = ph(re, -.9, -.25); rz = ph(rz, -.7, .3); B[2].rotation.y += ph(0, .5, -.6); } else { lx = ph(lx, -2.4, -.7); le = ph(le, -.9, -.25); lz = ph(lz, .7, -.3); B[2].rotation.y += ph(0, -.5, .6); } B[2].rotation.x += ph(0, -.15, .4); }
      else if (k === 'shoot') { const dr = smooth(clamp(q / .5, 0, 1)), rl = clamp((q - .55) / .1, 0, 1), rr = smooth(clamp((q - .75) / .25, 0, 1)); B[2].rotation.y += lerp(-.55, 0, rr); lx = lerp(lx, -1.52, dr * (1 - rr)); le = lerp(le, -.03, dr); ly = .55 * (1 - rr); lh = 0; rx = lerp(rx, -1.5, dr * (1 - rr)); ry = lerp(0, .75, 1 - dr * .9); re = lerp(-.6, -2.15, dr * (1 - rl)); rz = -.3; }
      else if (k === 'throw') { rx = ph(rx, -2.9, -1.0); re = ph(re, -1.5, -.05); B[2].rotation.y += ph(0, .5, -.5); B[2].rotation.x += ph(0, -.1, .2); }
      else if (k === 'cast') { const u = smooth(clamp(q / .45, 0, 1)), th = smooth(clamp((q - .55) / .12, 0, 1)), rr = smooth(clamp((q - .75) / .25, 0, 1)), f = 1 - rr; rx = lerp(rx, lerp(-2.2, -1.5, th), u * f); lx = lerp(lx, lerp(-2.2, -1.5, th), u * f); re = lerp(re, lerp(-1.0, -.1, th), u * f); le = lerp(le, lerp(-1.0, -.1, th), u * f); rz = lerp(rz, -.35, u * f); lz = lerp(lz, .35, u * f); ly = 0; B[2].rotation.x += lerp(0, lerp(-.2, .16, th), u * f); B[5].rotation.x += -.15 * u * f; rh = lerp(rh, .8, u * f); }
      else if (k === 'raise') { const u = Math.sin(clamp(q, 0, 1) * Math.PI); rx = lerp(rx, -2.9, u); re = lerp(re, -.15, u); lx = lerp(lx, -1.0, u); rh = lerp(rh, .1, u); B[5].rotation.x -= .3 * u; }
      else if (k === 'slam') { rx = ph(rx, -2.9, -.9); lx = ph(lx, -2.9, -.95); re = ph(re, -.7, -.1); le = ph(le, -.7, -.2); ry = .3; ly = -.35; rh = ph(rh, -.4, 1); B[2].rotation.x += ph(0, -.35, .6); B[1].position.y -= ph(0, -.03, .13); }
      else if (k === 'use') { const u = Math.sin(clamp(q, 0, 1) * Math.PI); rx = lerp(rx, -1.2, u); B[2].rotation.x += .45 * u; }
    }
    if (s.hurt > 0) { const h = s.hurt; B[2].rotation.x -= .3 * h; B[3].rotation.y += .3 * h; B[5].rotation.x -= .25 * h; rx -= .25 * h; lx -= .3 * h; }
    if (s.held) { B[5].rotation.z = .1; }
    R(6, rx, ry, rz); R(7, re); R(8, rh, hy); R(9, lx, ly, lz); R(10, le); R(11, lh);
    if (F && !s.held) { if (s.two && !s.bow) secondHand(this, B, F.on ? 1 : s.act ? 0 : F.G); }
    if (F) hold(this, B, F.G * (s.act && !F.on ? .6 : 1), s.act?.k === 'off' ? Math.sin(s.act.t * Math.PI) : 0);
    if (s.sit) { B[1].position.y = this.rest[1].y * .27 + br * .004; R(12, -1.95, 0, -.22); R(13, 1.75); R(14, .1); R(15, -1.72, 0, .26); R(16, 2.05); R(17, -.2); R(1, 0); R(2, .3 + br * .015, 0); R(3, .1); R(5, .06 + Math.sin(t * .31) * .05, Math.sin(t * .23) * .3); R(6, -.95, 0, -.05); R(7, -.55); R(8, .2); R(9, -1.05, 0, .05); R(10, -.5); R(11, 0); if (this.spec.sculpt) R(8, 1.05); }
    // death and collapse
    const rt = B[0]; if (s.dead > 0) { const q = clamp(s.dead, 0, 1), e = q * q, dir = s.deadDir || 1; rt.rotation.x = -dir * 1.52 * e; rt.position.y = lerp(0, dir > 0 ? .13 : .16, e); if (beast) B[1].rotation.set(0, 0, 0); const f = smooth(q); R(6, lerp(rx, -.3, f), 0, lerp(rz, -1.25, f)); R(9, lerp(lx, .15, f), 0, lerp(lz, .85, f)); R(7, lerp(re, -.7, f)); R(10, lerp(le, -.35, f)); R(12, lerp(0, -.35, f) + Math.sin(q * 3) * .3, 0, -.15); R(13, lerp(.3, .75, f)); R(15, lerp(0, -.05, f), 0, .22); R(16, .15); R(5, .1, .6 * f, .2 * f); if (this.spec.sculpt) R(8, 1.3 * f); B[1].position.y = this.rest[1].y; R(2, .1); R(3, 0); } else { rt.rotation.set(0, 0, 0); rt.position.y = 0; }
    // cloak lag: swing with speed and turning
    if (this.spec.cloak || K === 'wight') { const tr = clamp(s.move * .13, 0, .85) + Math.sin(t * 1.3) * .025 + Math.abs(S) * .06 * mv; this.cl[0] = lerp(this.cl[0], tr * .5, 1 - Math.exp(-7 * dt)); this.cl[1] = lerp(this.cl[1], tr * .7, 1 - Math.exp(-5 * dt)); this.cl[2] = lerp(this.cl[2], tr * .8, 1 - Math.exp(-3.5 * dt)); let dy = this.group.rotation.y - this.lastRot; if (dy > Math.PI) dy -= 6.283; if (dy < -Math.PI) dy += 6.283; this.lastRot = this.group.rotation.y; this.sw = lerp(this.sw || 0, clamp(-dy * 4, -.6, .6), .15); const lg = F ? clamp(F.step, 0, 1) : 0, tws = F ? Math.abs(B[2].rotation.y + B[3].rotation.y) : 0; R(18, this.cl[0] - B[2].rotation.x * (F ? .4 - .4 * Math.min(1, lg + tws) : .4) + lg * .12 + tws * .15, 0, this.sw * .4); R(19, this.cl[1] + Math.sin(p * 2 - 1) * .07 * mv + lg * .16, 0, this.sw * .5); R(20, this.cl[2] + Math.sin(p * 2 - 2) * .1 * mv, 0, this.sw * .5); if (s.sit) { R(18, 0); R(19, .22); R(20, .95); } }
  }
  quadPose(s, t, B) { const p = this.phase, mv = clamp(s.move / 1.5, 0, 1), a = s.act ? Math.sin(s.act.t * Math.PI) : 0, br = s.act?.k === 'cast'; [[7, 0], [9, Math.PI], [11, Math.PI + .5], [13, .5]].forEach(([i, o]) => { B[i].rotation.x = -Math.sin(p + o) * .65 * mv; B[i + 1].rotation.x = Math.max(0, Math.cos(p + o)) * .9 * mv * (i > 10 ? -1 : 1); }); B[1].position.y = this.rest[1].y + Math.abs(Math.sin(p)) * .03 * mv + Math.sin(t * 2.4) * .006; B[1].rotation.x = Math.sin(p) * .05 * mv - a * .2; B[1].position.z = br ? 0 : a * .28; B[2].rotation.x = -.05 + Math.sin(t * 1.3) * .05 - a * .25; B[3].rotation.x = Math.sin(t * .9) * .06 + a * .1; B[4].rotation.x = a * .75 + (s.guard ? .15 : 0); B[5].rotation.set(.1, Math.sin(t * 2) * .25, 0); B[6].rotation.set(.1, Math.sin(t * 2 - .8) * .35, 0); B[0].rotation.z = s.dead ? -1.5 * smooth(clamp(s.dead, 0, 1)) : 0; B[0].position.y = s.dead ? .1 * clamp(s.dead, 0, 1) : 0; }
  spiderPose(s, t, B) { const p = this.phase * 1.3, mv = clamp(s.move, 0, 1), a = s.act ? Math.sin(s.act.t * Math.PI) : 0, D = clamp(s.dead || 0, 0, 1); for (let i = 0; i < 8; i++) { const u = B[3 + i * 2], l = B[4 + i * 2], sd = i % 2 ? 1 : -1, o = ((i >> 1) + (i % 2)) % 2 * Math.PI; u.rotation.set(0, Math.sin(p + o) * .32 * mv * -sd, sd * (Math.max(0, Math.cos(p + o)) * .3 * mv + (i < 2 ? a * .75 : 0) + Math.sin(t * 2 + i) * .02) + D * sd * .9); l.rotation.z = -sd * (D * 2.1 + (i < 2 ? a * .5 : 0)); } B[1].position.y = this.rest[1].y + Math.sin(t * 2) * .012 + a * .08; B[1].rotation.x = -a * .3; B[2].rotation.x = Math.sin(t * 1.6) * .05; B[0].rotation.z = D * Math.PI; B[0].position.y = D * .55; }
}

/** Turn a character sheet into a model spec that shows what they are wearing. */
export function charSpec(ch) {
  const E = ch.equip, L = ch.look || {}, B = i => i ? BASES[i.base] : null; const main = E.main?.base, off = B(E.off), two = B(E.main)?.hands === 2;
  const race = BUILDS[ch.race] || {}, D = DRESS[ch.cls] || DRESS.fighter, own = L.cloak && L.cloak !== '#4a1f1c' ? L.cloak : D.cloak || '#4a1f1c', male = ch.sex === 'm';
  const arm = E.armor ? E.armor.base : ch.cls === 'mage' ? 'robe' : 'cloth'; const rob = E.armor?.key === 'scholar' ? '#1d2a4a' : L.cloth || '#3e4a3a';
  return { kind: 'person', sculpt: 1, garb: ch.cls, barefoot: ch.race === 'halfling' ? 1 : 0, mane: male && (ch.race === 'elf' || ch.cls === 'mage') ? 1 : 0, vary: ch.cls !== 'fighter', face: L.face || FACES[ch.name], hairdo: L.hairdo || (ch.race === 'elf' ? 'mane' : ch.race === 'dwarf' && !male ? 'plaits' : 0) || { Wren: 'braid', Isaude: 'bun' }[ch.name] || { thief: 'braid', cleric: 'bun', mage: 'loose', ranger: 'braid', paladin: 'loose' }[ch.cls], fur: L.fur || (ch.cls === 'fighter' ? '#4a3d31' : 0), cowl: !['fighter', 'paladin'].includes(ch.cls), knives: ch.cls === 'thief', holy: ch.cls === 'cleric' || ch.cls === 'paladin', book: ch.cls === 'mage', mantle: ch.cls === 'mage', race: ch.race, sex: ch.sex, ...race, bulk: (race.bulk || 1) * (ch.cls === 'fighter' ? 1.1 : ch.cls === 'paladin' ? 1.06 : 1), hair: L.hair || '#3a2618', beard: male && (L.beard || ch.race === 'dwarf') ? 1.1 : 0, beardS: !male ? 0 : ch.race === 'dwarf' ? 'dwarf' : !L.beard ? 0 : ch.race === 'gnome' ? 'gnome' : ch.cls === 'mage' ? 'wizard' : 0, armor: arm, cloth: rob, cloth2: L.cloth2 || '#2b231d', trim: L.trim || D.trim, cloak: E.cloak ? (E.cloak.key === 'cloake' ? '#3f4a3c' : E.cloak.key ? '#2a3a55' : own) : L.alwaysCloak && (D.cloak || L.cloak !== '#4a1f1c') ? own : null, helm: E.helm?.base, plus: E.helm?.plus || E.helm?.uniq, glove: E.gloves ? '#5a3a1e' : null,
    wpn: main, grip2: { greatsword: .125, bastard: .1 }[main] || .3, wplus: E.main?.plus, wglow: E.main?.glow, orb: main === 'staff' && ch.cls === 'mage' ? (E.main.uniq ? '#9fb8ff' : '#7a9cff') : null, off: !two && off?.t === 'weapon' ? E.off.base : null, oplus: E.off?.plus, oglow: E.off?.glow, shield: !two && off?.t === 'shield' ? (off.kite ? 'kite' : 'round') : null, splus: E.off?.plus, shieldC: L.shield || D.shield };
}
export function npcSpec(l) { return { kind: 'person', sculpt: 1, vary: 1, face: l.face, hairdo: l.hairdo, cowl: 1, race: 'human', sex: l.sex, armor: l.sex === 'f' ? 'gown' : l.tonsure || l.habit ? 'robe' : 'cloth', cloth: l.robe, cloth2: '#221c17', hair: l.hair, tonsure: l.tonsure, bald: l.bald, child: l.child, kerchief: l.kerchief, plain: 1, seed: l.seed, apron: l.apron, cloak: l.cloak, bulk: l.child ? .86 : l.bulk, beard: l.beard ?? (l.bulk ? 1 : 0), scale: l.child ? .7 : 1, headS: l.child ? 1.2 : 1, ghost: l.ghost, bareArms: l.bulk > 1 ? 1 : 0, noGear: 1 }; }

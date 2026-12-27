// Procedural textures and the two patched PBR materials everything is drawn with.
import * as THREE from 'three';
import { clamp, lerp, smooth, hypot2, hypot3 } from './util.js';

// ---- tileable noise -----------------------------------------------------------
const P = new Uint8Array(512);
{
  let s = 1234567; for (let i = 0; i < 256; i++) P[i] = i;
  for (let i = 255; i > 0; i--) { s = (s * 1103515245 + 12345) & 0x7fffffff; const j = s % (i + 1); [P[i], P[j]] = [P[j], P[i]]; }
  for (let i = 0; i < 256; i++) P[i + 256] = P[i];
}
const H2 = Float64Array.from(P, v => v / 255); // P as fractions
const h2 = (x, y, s = 0) => H2[(P[(x + s * 17) & 255] + y) & 255];
/** Wraps a whole number into 0..per-1. */
const wrap = (v, per) => { const r = (v | 0) % (per | 0); return r < 0 ? r + per : r; };
export function vnoise(x, y, per = 256, s = 0) {
  const X = Math.floor(x), Y = Math.floor(y), fx = smooth(x - X), fy = smooth(y - Y);
  const x0 = wrap(X, per), x1 = wrap(X + 1, per), y0 = wrap(Y, per), y1 = wrap(Y + 1, per);
  return lerp(lerp(h2(x0, y0, s), h2(x1, y0, s), fx), lerp(h2(x0, y1, s), h2(x1, y1, s), fx), fy);
}
export function fbm(x, y, per, oct = 4, s = 0) {
  let a = .5, t = 0, n = 0; for (let i = 0; i < oct; i++) { t += a * vnoise(x, y, per, s + i); n += a; a *= .5; x *= 2; y *= 2; per *= 2; } return t / n;
}
/** Distances to the nearest and second nearest of the scattered points, and a random number for the nearest one. */
function worley(x, y, per, s = 0, jit = .8) {
  const X = Math.floor(x), Y = Math.floor(y); let a = 9, b = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = wrap(X + i, per), cy = wrap(Y + j, per), px = X + i + .5 + (h2(cx, cy, s) - .5) * jit, py = Y + j + .5 + (h2(cx, cy, s + 5) - .5) * jit, d = hypot2(px - x, py - y);
    if (d < a) { b = a; a = d; id = h2(cx, cy, s + 9); } else if (d < b) b = d;
  }
  return [a, b, id];
}

const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
// Each recipe maps tile coordinates (0..1) to [height, [r,g,b] in 0..255, roughness].
function blocks(u, v, cols, rows, mortar, off) {
  const y = v * rows, r = Math.floor(y), x = u * cols + (r % 2) * off, c = Math.floor(x), fx = x - c, fy = y - r; const ar = cols / rows;
  const e = Math.min(Math.min(fx, 1 - fx) / ar * 1, Math.min(fy, 1 - fy));
  return { e: clamp((e - mortar) / .09, 0, 1), id: h2(((c % cols) + cols) % cols, r, 3), id2: h2(((c % cols) + cols) % cols, r, 7) };
}
const RECIPES = {
  flag: (u, v) => {
    const w = .012 * (fbm(u * 8, v * 8, 8, 3) - .5), b = blocks(u + w, v + w, 4, 4, .035, .5), n = fbm(u * 16, v * 16, 16, 5, 2),
        cr = Math.abs(fbm(u * 6, v * 6, 6, 4, 9) - .5);
    const crack = cr < .012 && b.id > .45 ? 0 : 1; const h = b.e * (.75 + b.id * .16) * (.7 + .3 * crack) + n * .2;
    const base = mix3([92, 88, 84], [116, 108, 98], b.id2);
    return [h, mul(mix3([34, 31, 29], mul(base, .62 + n * .62), b.e * (.4 + .6 * crack)), 1), .95 - b.e * .22 * (1 - n)];
  },
  brick: (u, v) => {
    const w = .01 * (fbm(u * 10, v * 10, 10, 3) - .5), b = blocks(u + w, v + w, 4, 8, .06, .5), n = fbm(u * 20, v * 20, 20, 4, 4),
        st = fbm(u * 3, v * 1.0, 3, 3, 8);
    const h = b.e * (.7 + b.id * .28) + n * .25; const base = mix3([96, 90, 84], [124, 112, 98], b.id2);
    return [h, mul(mix3([38, 35, 33], mul(base, .55 + n * .7), b.e), .72 + st * .5), .92];
  },
  cryptwall: (u, v) => {
    const w = .016 * (fbm(u * 9, v * 9, 9, 3) - .5), b = blocks(u + w, v + w * .8, 6, 13, .05, .5), n = fbm(u * 26, v * 26, 26, 4, 4),
        big = fbm(u * 5, v * 5, 5, 4, 8), gone = b.id > .93 ? .25 : 1, chip = smooth(clamp((fbm(u * 14, v * 14, 14, 3, 12) - .34) / .16, 0, 1));
    const h = b.e * gone * (.45 + b.id * .4) * (.35 + .65 * chip) + n * .3; const base = mix3([74, 71, 64], [108, 100, 86], b.id2);
    return [h, mul(mix3([20, 18, 15], mul(base, .45 + n * .85), clamp(b.e * gone * (.45 + .55 * chip), 0, 1)), .5 + big * .85), .9 - big * .2];
  },
  cryptfloor: (u, v) => {
    const w = .022 * (fbm(u * 7, v * 7, 7, 3) - .5), b = blocks(u + w, v - w, 5, 6, .022, .37), n = fbm(u * 22, v * 22, 22, 5, 2),
        cr = Math.abs(fbm(u * 5, v * 5, 5, 5, 9) - .5), crack = b.id > .3 ? smooth(clamp(cr / .022, 0, 1)) : 1,
        worn = smooth(clamp((fbm(u * 6, v * 6, 6, 4, 15) - .36) / .14, 0, 1));
    const e = b.e * worn; const h = e * (.55 + b.id * .32) * (.6 + .4 * crack) + n * .24; const base = mix3([66, 64, 58], [98, 91, 79], b.id2);
    return [h, mix3([31, 28, 23], mul(base, .5 + n * .8), clamp(e * (.35 + .65 * crack), 0, 1)), .92 - e * .25];
  },
  cryptearth: (u, v) => {
    const [a, b, id] = worley(u * 13, v * 13, 13, 2), n = fbm(u * 7, v * 7, 7, 6, 3), k = clamp((b - a) * 2.4, 0, 1), big = id > .7 ? 1 : .12;
    return [k * .4 * big + n * .8, mul(mix3([44, 35, 27], [86, 78, 66], id * k * big), .4 + n * .9), .85];
  },
  osswall: (u, v) => {
    const w = .012 * (fbm(u * 8, v * 8, 8, 3) - .5), b = blocks(u + w, v + w, 5, 10, .035, .5), n = fbm(u * 24, v * 24, 24, 5, 14),
        big = fbm(u * 4, v * 4, 4, 4, 18), chip = smooth(clamp((fbm(u * 12, v * 12, 12, 3, 22) - .32) / .15, 0, 1));
    const h = b.e * (.55 + b.id * .3) * (.45 + .55 * chip) + n * .3; const base = mix3([86, 83, 78], [118, 112, 101], b.id2);
    return [h, mul(mix3([30, 27, 23], mul(base, .45 + n * .85), clamp(b.e * (.4 + .6 * chip), 0, 1)), .45 + big * .95), .95];
  },
  ossfloor: (u, v) => {
    const w = .012 * (fbm(u * 6, v * 6, 6, 3) - .5), b = blocks(u + w, v + w, 3, 5, .018, .43), n = fbm(u * 24, v * 24, 24, 5, 6),
        cr = Math.abs(fbm(u * 4, v * 4, 4, 5, 19) - .5), crack = b.id > .4 ? smooth(clamp(cr / .016, 0, 1)) : 1,
        dust = smooth(clamp((fbm(u * 5, v * 5, 5, 4, 25) - .42) / .2, 0, 1));
    const h = b.e * (.6 + b.id * .22) * (.6 + .4 * crack) + n * .2; const base = mix3([80, 77, 72], [112, 106, 95], b.id2);
    return [h * (1 - dust * .45), mix3(mix3([28, 25, 21], mul(base, .5 + n * .75), clamp(b.e * (.3 + .7 * crack), 0, 1)), [74, 68, 57], dust * .5), .95];
  },
  ossknuckle: (u, v) => {
    const [a, b, id] = worley(u * 26, v * 26, 26, 5, .5), n = fbm(u * 6, v * 6, 6, 5, 8), k = clamp((b - a) * 2.6, 0, 1),
        up = smooth(clamp((n - .3) / .25, 0, 1));
    return [Math.sqrt(k) * (.55 + id * .4) * (.35 + .65 * up), mix3([32, 27, 21], mul(mix3([92, 82, 62], [140, 126, 98], id), .5 + n * .7), k * (.3 + .7 * up)),
        .85];
  },
  bonewall: (u, v) => {
    const [a, b, id] = worley(u * 9, v * 9, 9, 3, .55); const n = fbm(u * 24, v * 24, 24, 3, 6); let h = clamp(1 - a * 1.7, 0, 1) ** .6;
    const c = mix3([128, 112, 86], [170, 154, 122], id); const k = clamp((b - a) * 3.2, 0, 1);
    return [h * k + n * .1, mul(mix3([26, 21, 17], c, k * (.35 + h * .7)), .6 + n * .5), .85];
  },
  cave: (u, v) => {
    const n = fbm(u * 5, v * 5, 5, 6, 1), r = 1 - Math.abs(fbm(u * 7, v * 7, 7, 5, 5) * 2 - 1), h = n * .6 + r * .6;
    const c = mix3([58, 54, 54], [112, 100, 90], n); return [h * 1.3, mul(c, .5 + r * .62), .93 - r * .12];
  },
  gravel: (u, v) => {
    const [a, b, id] = worley(u * 14, v * 14, 14, 2), n = fbm(u * 8, v * 8, 8, 5, 3), k = clamp((b - a) * 2.4, 0, 1); const big = id > .55 ? 1 : .25;
    return [k * .45 * big + n * .7, mul(mix3([62, 54, 47], [106, 98, 90], id * k * big), .55 + n * .7), .95];
  },
  basalt: (u, v) => {
    const [a, b, id] = worley(u * 5, v * 5, 5, 4, .5), n = fbm(u * 16, v * 16, 16, 5, 7), k = clamp((b - a) * 7, 0, 1);
    return [k * (.7 + id * .3) + n * .14, mul(mix3([12, 11, 12], [66, 62, 68], k), .55 + n * .6 + id * .2), .55 + n * .35];
  },
  basaltwall: (u, v) => {
    const b = blocks(u, v, 3, 5, .03, .5), n = fbm(u * 18, v * 18, 18, 5, 3);
    return [b.e * (.7 + b.id * .3) + n * .2, mul(mix3([14, 12, 13], [74, 68, 72], b.e), .5 + n * .7 + b.id2 * .15), .6 + n * .3];
  },
  minewall: (u, v) => {
    const w = fbm(u * 4, v * 4, 4, 4, 11), st = fbm(u * 3 + w * .6, v * 9 + w * 1.2, 256, 4, 3), r = 1 - Math.abs(fbm(u * 8, v * 8, 8, 5, 5) * 2 - 1),
        n = fbm(u * 26, v * 26, 26, 4, 9), [a, b] = worley(u * 6, v * 9, 256, 6, .9), k = smooth(clamp((b - a) * 3.4, 0, 1)),
        pick = smooth(clamp((vnoise(u * 70, v * 22, 256, 14) - .72) / .14, 0, 1)) * (w > .5 ? 1 : 0);
    const h = st * .6 + r * .5 * (.75 + .25 * k) + n * .25 - pick * .2; const c = mix3([66, 62, 58], [104, 94, 82], st);
    return [h, mul(mix3(c, [96, 72, 50], smooth(clamp((w - .56) / .12, 0, 1)) * .5), (.3 + r * .55 + n * .35) * (.84 + .16 * k)), .95 - r * .15];
  },
  deepwall: (u, v) => {
    const [a, b, id] = worley(u * 7, v * 3, 256, 4, .6), n = fbm(u * 20, v * 20, 20, 5, 7), r = 1 - Math.abs(fbm(u * 6, v * 6, 6, 5, 5) * 2 - 1),
        k = clamp((b - a) * 5, 0, 1);
    return [k * (.5 + id * .5) + n * .22, mul(mix3([15, 13, 18], mix3([54, 50, 60], [76, 68, 74], id), k), .45 + n * .6 + r * .3), .6 + n * .3];
  },
  minefloor: (u, v) => {
    const n = fbm(u * 7, v * 7, 7, 6, 3), f = fbm(u * 34, v * 34, 34, 4, 8), [a, b, id] = worley(u * 17, v * 17, 17, 2, .9),
        [a2, b2, i2] = worley(u * 36, v * 36, 36, 9, .9), q = fbm(u * 6, v * 6, 6, 4, 31), S = id > .86 && q > .45
        ? smooth(clamp((.3 + id * .1 - a) / .16, 0, 1)) : 0, s = i2 > .8 && q > .4 ? smooth(clamp((.3 - a2) / .16, 0, 1)) : 0;
    const mud = mul(mix3([52, 43, 34], [78, 67, 54], n), .5 + f * .75);
    return [n * .5 + f * .2 + S * .42 * (1 - a) + s * .2,
        mix3(mix3(mud, mul([84, 76, 66], .3 + i2 * .4 + f * .5), s * .75), mul([82, 76, 70], .25 + id * .35 + f * .6), S * .9), .95 - S * .2];
  },
  minemud: (u, v) => {
    const n = fbm(u * 5, v * 5, 5, 6, 13), f = fbm(u * 30, v * 30, 30, 4, 18), rut = 1 - Math.abs(fbm(u * 9, v * 9, 9, 3, 21) * 2 - 1);
    return [n * .7 + f * .18 - rut * .12, mul(mix3([44, 38, 31], [70, 62, 52], n), .45 + f * .8), .78 - rut * .2];
  },
  forgewall: (u, v) => {
    const w = .01 * (fbm(u * 9, v * 9, 9, 3) - .5), b = blocks(u + w, v + w, 7, 15, .06, .5), n = fbm(u * 28, v * 28, 28, 4, 4),
        big = fbm(u * 4, v * 4, 4, 4, 8), chip = smooth(clamp((fbm(u * 15, v * 15, 15, 3, 12) - .33) / .15, 0, 1));
    const base = mix3([58, 48, 48], [88, 66, 58], b.id2);
    return [b.e * (.5 + b.id * .35) * (.4 + .6 * chip) + n * .25, mul(mix3([15, 12, 12], mul(base, .4 + n * .85), b.e * (.4 + .6 * chip)), .35 + big * .95),
        .82 - big * .2];
  },
  forgefloor: (u, v) => {
    const w = .014 * (fbm(u * 7, v * 7, 7, 3) - .5), b = blocks(u + w, v - w, 4, 4, .02, .5), n = fbm(u * 24, v * 24, 24, 5, 2),
        cr = Math.abs(fbm(u * 5, v * 5, 5, 5, 9) - .5), crack = b.id > .4 ? smooth(clamp(cr / .018, 0, 1)) : 1,
        ash = smooth(clamp((fbm(u * 5, v * 5, 5, 4, 25) - .46) / .18, 0, 1));
    return [b.e * (.6 + b.id * .25) * (.55 + .45 * crack) + n * .2,
        mix3(mul(mix3([16, 14, 15], mix3([58, 52, 54], [82, 72, 68], b.id2), b.e * (.3 + .7 * crack)), .5 + n * .8), [44, 40, 40], ash * .55),
        .85 - b.e * .25 + ash * .1];
  },
  forgeplate: (u, v) => {
    const X = u * 4, Y = v * 4, x = X - Math.floor(X), y = Y - Math.floor(Y), e = Math.min(x, 1 - x, y, 1 - y), n = fbm(u * 20, v * 20, 20, 5, 6),
        rx = Math.min(x, 1 - x) - .09, ry = Math.min(y, 1 - y) - .09, rv = smooth(clamp((.035 - Math.hypot(rx, ry)) / .015, 0, 1)),
        t = (Math.floor(u * 48) + Math.floor(v * 48)) % 2, tx = (u * 48) % 1 - .5, ty = (v * 48) % 1 - .5,
        bar = smooth(clamp((.17 - Math.abs(t ? tx : ty)) / .1, 0, 1)) * smooth(clamp((.46 - Math.abs(t ? ty : tx)) / .1, 0, 1)),
        k = smooth(clamp(e / .025, 0, 1)), rust = smooth(clamp((fbm(u * 6, v * 6, 6, 5, 16) - .48) / .14, 0, 1));
    return [k * .5 + bar * .14 * k + rv * .3 + n * .1, mul(mix3([12, 11, 12], mix3([56, 55, 60], [84, 54, 38], rust), k), .5 + n * .55 + bar * .22 + rv * .3),
        .5 + rust * .35 + n * .1];
  },
  bellfloor: (u, v) => {
    const w = .02 * (fbm(u * 5, v * 5, 5, 3) - .5), b = blocks(u + w, v + w, 3, 3, .012, .5), n = fbm(u * 20, v * 20, 20, 5, 7),
        cr = Math.abs(fbm(u * 4, v * 4, 4, 6, 19) - .5), crack = smooth(clamp(cr / .016, 0, 1));
    return [b.e * (.7 + b.id * .2) * (.5 + .5 * crack) + n * .18,
        mul(mix3([13, 11, 13], mix3([54, 50, 58], [76, 69, 74], b.id2), b.e * (.35 + .65 * crack)), .5 + n * .8), .5 + n * .35];
  },
  grass: (u, v) => {
    const n = fbm(u * 6, v * 6, 6, 5, 2), g = fbm(u * 70, v * 34, 2048, 2, 4), f = fbm(u * 40, v * 60, 2048, 2, 1);
    const c = mix3([48, 56, 32], [84, 86, 48], n); return [g * .7 + f * .5, mul(c, .4 + g * .75 + f * .25), 1];
  },
  cobble: (u, v) => {
    const [a, b, id] = worley(u * 10, v * 10, 10, 6, .6), n = fbm(u * 20, v * 20, 20, 4, 3), k = clamp((b - a) * 3, 0, 1);
    return [Math.sqrt(k) * (.8 + id * .25) + n * .12, mul(mix3([44, 39, 33], mix3([88, 84, 82], [120, 110, 98], id), k), .55 + n * .65), .9 - k * .3];
  },
};
const texCache = {};
/** Build (once) the albedo+roughness and normal+height textures for a recipe. */
export function tex(name, size = 512, bump = 3) {
  if (texCache[name]) return texCache[name];
  const f = RECIPES[name], N = size, H = new Float32Array(N * N), A = new Uint8Array(N * N * 4), B = new Uint8Array(N * N * 4);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const [h, c, r] = f(x / N, y / N); H[i] = h; A[i * 4] = clamp(c[0], 0, 255); A[i * 4 + 1] = clamp(c[1], 0, 255); A[i * 4 + 2] = clamp(c[2], 0, 255);
    A[i * 4 + 3] = clamp(r * 255, 0, 255);
  }
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const l = H[y * N + (x + N - 1) % N], r = H[y * N + (x + 1) % N], d = H[((y + N - 1) % N) * N + x], u = H[((y + 1) % N) * N + x];
    const nx = (l - r) * bump, ny = (d - u) * bump, q = 1 / hypot3(nx, ny, 1); B[i * 4] = (nx * q * .5 + .5) * 255; B[i * 4 + 1] = (ny * q * .5 + .5) * 255;
    B[i * 4 + 2] = (q * .5 + .5) * 255; B[i * 4 + 3] = clamp(H[i], 0, 1) * 255;
  }
  const mk = (d, srgb) => {
    const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true; return t;
  };
  return (texCache[name] = { map: mk(A, true), normal: mk(B, false) });
}

/** The random numbers of `n3` in the shaders. A texel holds those of the four corners of its square, so that one look gets them all. */
export function noiseCorners(N = 256) {
  const R = new Uint8Array(N * N), A = new Uint8Array(N * N * 4), at = (x, y) => R[(y % N) * N + x % N]; let s = 20011;
  for (let i = 0; i < N * N; i++) { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; R[i] = t ^ t >>> 14; }
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++) { A[i++] = at(x, y); A[i++] = at(x + 1, y); A[i++] = at(x, y + 1); A[i++] = at(x + 1, y + 1); }
  const t = new THREE.DataTexture(A, N, N, THREE.RGBAFormat); t.needsUpdate = true; return t;
}

// ---- shared uniforms ------------------------------------------------------------
export const U = {
  uNoise: { value: noiseCorners() },
  uVis: { value: null }, uMap: { value: new THREE.Vector2(1, 1) }, uFocus: { value: new THREE.Vector3() }, uTime: { value: 0 }, uCutR: { value: 4.2 },
    uSeenDim: { value: .2 }, uMoss: { value: 1 }, uGrid: { value: 1 }
};
// Every `n3` is copied into the shader wherever it is used, dozens of times. Working out its random numbers there made some browsers on Windows take half a minute over
// the shaders, so they come from a texture. The blending stays here, because that of the graphics card is too coarse for the relief made from it.
const NOISE = `float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
uniform highp sampler2D uNoise;
vec4 n4c(ivec3 i){return texelFetch(uNoise,(i.xy+i.z*ivec2(37,17))&255,0);}
float n3(vec3 p){vec3 f=fract(p);ivec3 i=ivec3(floor(p));f=f*f*(3.-2.*f);vec4 c=mix(n4c(i),n4c(i+ivec3(0,0,1)),f.z);vec2 e=mix(c.xz,c.yw,f.x);return mix(e.x,e.y,f.y);}`;
const VPARS = `varying vec3 vWPos;`;
const WPOS = `#include <project_vertex>
vec4 wp_=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp_=instanceMatrix*wp_;
#endif
vWPos=(modelMatrix*wp_).xyz;`;
const FPARS = `varying vec3 vWPos;uniform sampler2D uVis;uniform vec2 uMap;uniform vec3 uFocus;uniform float uTime,uCutR,uSeenDim,uMoss;${NOISE}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
// Walls between the camera and the hero dissolve; fog of war dims what is remembered and hides what is not.
const CUT = `{vec3 toC=normalize(cameraPosition-uFocus);vec3 q=vWPos-uFocus;float t=dot(q,toC);float rd=length(q-toC*t);
float k=smoothstep(uCutR,uCutR*(uCutR>5.?.82:.55),rd)*smoothstep(.35,1.3,t)*(uCutR>5.?smoothstep(1.,1.25,vWPos.y):smoothstep(.22,.5,vWPos.y))*smoothstep(-.1,.7,dot(vWPos.xz-uFocus.xz,normalize(cameraPosition.xz-uFocus.xz)));if(k>ign(gl_FragCoord.xy)*.98+.01)discard;}`;
const VIS = `{vec2 vv=texture2D(uVis,vWPos.xz/uMap).rg;float seen=smoothstep(.15,.75,vv.r),know=smoothstep(.1,.8,vv.g);vec3 g=vec3(dot(gl_FragColor.rgb,vec3(.3,.59,.11)))*vec3(.62,.74,1.);
gl_FragColor.rgb=mix(mix(vec3(0.),g*uSeenDim+gl_FragColor.rgb*uSeenDim*.6,know),gl_FragColor.rgb,seen);}`;
// Pale lines along the edges of the floor squares. One square is one unit wide.
const GRID = `{vec2 ge=abs(fract(vWPos.xz+.5)-.5),gw=fwidth(vWPos.xz),gk=1.-smoothstep(vec2(.014),vec2(.014)+gw*1.3,ge);gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*1.35+vec3(.05,.043,.032),max(gk.x,gk.y)*uGrid);}`;
const attach = s => { for (const k of ['uVis', 'uMap', 'uFocus', 'uTime', 'uCutR', 'uSeenDim', 'uMoss', 'uNoise']) s.uniforms[k] = U[k]; };

/** Tiled world surfaces. `a`/`b` are recipe names blended by the vertex attribute aMix plus noise. */
// Snow on the ground lies deep beside the roads (vMix 0) and is trodden thin on them. On scenery it lies on whatever faces the sky: roofs, walls, crates. It has to come after the colour of the scenery, which would darken it.
const SNOWFALL = `{float sn=n3(vWPos*.8+5.)*.55+n3(vWPos*3.1)*.3+n3(vWPos*14.)*.15;float lie=mix(smoothstep(.2,.36,sn),smoothstep(.55,.72,sn+(.45-ha)*.5)*.7,gSm);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.47,.55)*(.72+.4*sn),lie);gR=mix(gR,.85,lie);gPud*=1.-lie;}`;
const SNOWCAP = `{vec3 up=normalize(cross(dFdx(vWPos),dFdy(vWPos))+1e-9);float lie=smoothstep(.42,.66,abs(up.y)+(n3(vWPos*2.3)-.5)*.35+(nn-.5)*.2)*(1.-step(.05,vMR.z));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.47,.55)*(.75+.35*nn),lie*.92);}`;
export function worldMaterial(a, b, { cut = false, tint = '#ffffff', wet = 0, dank = 0, grid = false, snow = false } = {}) {
  const T_ = n => /^(crypt[wf]|oss[wf]|mine|deep|forge|bellf)/.test(n) ? tex(n, 1024, 6) : tex(n), A = T_(a), B = T_(b || a);
  const m = new THREE.MeshStandardMaterial({
    map: A.map, normalMap: A.normal, color: tint, roughness: 1, metalness: 0, vertexColors: true, normalScale: new THREE.Vector2(1.1, 1.1)
  });
  m.onBeforeCompile = s => {
    attach(s); s.uniforms.uGrid = U.uGrid; s.uniforms.mapB = { value: B.map }; s.uniforms.nrmB = { value: B.normal }; s.uniforms.uWet = { value: wet }; s.uniforms.uDank = { value: dank };
    s.vertexShader = s.vertexShader.replace('#include <common>',
        `#include <common>\n${VPARS}attribute float aMix;varying float vMix;`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvMix=aMix;').replace('#include <project_vertex>', WPOS);
    s.fragmentShader = s.fragmentShader.replace('#include <common>',
        `#include <common>\n${FPARS}varying float vMix;uniform sampler2D mapB,nrmB;uniform float uWet,uDank,uGrid;float gSm;float gR;float gPud;`)
      .replace('#include <map_fragment>', `${cut ? CUT : ''}
vec4 tA=texture2D(map,vMapUv),tB=texture2D(mapB,vMapUv);float ha=texture2D(normalMap,vMapUv).a;
gSm=smoothstep(.35,.65,vMix+(n3(vWPos*1.7)-.5)*.7+(ha-.5)*-.35);vec4 tt=mix(tA,tB,gSm);gR=tt.a;
float big=n3(vWPos*.35+7.)*.5+n3(vWPos*1.1)*.3+.6;diffuseColor.rgb*=tt.rgb*big;
gPud=uWet*smoothstep(.52,.7,n3(vWPos*vec3(.5,0.,.5)+3.))*smoothstep(.75,.35,ha);diffuseColor.rgb*=1.-gPud*.45;gR=mix(gR,.12,gPud);
if(uDank>0.){vec3 wn=normalize(cross(dFdx(vWPos),dFdy(vWPos))+1e-9);float fl=smoothstep(.5,.8,abs(wn.y)),y=vWPos.y;float n1=n3(vWPos*.7+11.),n2=n3(vWPos*3.3),n4=n3(vWPos*13.);
float run=n3(vec3(vWPos.x*4.5,y*.28,vWPos.z*4.5))*.75+n3(vWPos*vec3(15.,.6,15.))*.25;float seep=(1.-fl)*smoothstep(.5,.68,run+(n1-.5)*.25)*min(1.,uDank*2.2);diffuseColor.rgb*=1.-seep*.62;gR=mix(gR,.2,seep*.8);
float salt=(1.-fl)*smoothstep(.7,.8,n3(vWPos*vec3(2.1,1.2,2.1)+31.)+(n4-.5)*.22);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.2,.17)*(.4+n4),salt*.45);
float slime=smoothstep(.62,.82,n1*.8+(n2-.5)*.35+(1.-fl)*(1.-smoothstep(0.,1.1,y))*.34+.12)*uDank;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.028,.010)*(.45+n4*1.3),slime*.82);gR=mix(gR,.34,slime*.7);
float mud=fl*smoothstep(.5,.78,n3(vWPos*.6+3.)*.55+n2*.22+(1.-vColor.r)*1.3+(.5-ha)*.3)*mix(.45,1.,uDank);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.019,.0175,.012)*(.45+n4*1.1),mud*.82*(1.-gPud));gR=mix(gR,.6,mud*(1.-gPud));}
${snow ? SNOWFALL : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gR,.05,1.);')
      .replace('#include <normal_fragment_maps>',
          THREE.ShaderChunk.normal_fragment_maps.replace(/texture2D\( normalMap, vNormalMapUv \)/g, 'mix(mix(texture2D(normalMap,vNormalMapUv),texture2D(nrmB,vNormalMapUv),gSm),vec4(.5,.5,1.,1.),gPud*.9)'))
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\n${grid ? GRID : ''}${VIS}`);
  };
  m.customProgramCacheKey = () => 'world' + cut + grid + snow; return m;
}
/** Vertex-coloured material for actors, items and props. aMR = metal, roughness, emission, pattern. */
export function propMaterial({ cut = false, transparent = false, opacity = 1, vis = true, ghost = false, snow = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, transparent, opacity, depthWrite: !ghost });
  m.userData.u = { uFlash: { value: new THREE.Color(0, 0, 0) }, uRim: { value: new THREE.Color(0, 0, 0) }, uTint: { value: new THREE.Color(1, 1, 1) } };
  m.onBeforeCompile = s => {
    attach(s); Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>',
        `#include <common>\n${VPARS}attribute vec4 aMR;varying vec4 vMR;varying vec3 vBind;`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvMR=aMR;vBind=position;').replace('#include <project_vertex>', WPOS);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${FPARS}varying vec4 vMR;varying vec3 vBind;uniform vec3 uFlash,uRim,uTint;`)
      .replace('#include <map_fragment>', `${cut ? CUT : ''}
float pt=vMR.w,nn=n3(vBind*22.)*.6+n3(vBind*61.)*.4;float dt=.72+nn*.56,bh=0.,mo=0.,ex=0.;
vec3 fN=normalize(cross(dFdx(vBind),dFdy(vBind))+1e-9);float fl=max(length(fN.xz),.001);vec2 fuv=abs(fN.y)>.85?vBind.xz:vec2(dot(vBind.xz,vec2(-fN.z,fN.x)/fl),vBind.y/fl);
if(pt>.5&&pt<1.5){vec2 c=vec2(atan(vBind.x,vBind.z)*16.,vBind.y*46.);c.x+=mod(floor(c.y),2.)*.5;vec2 f=fract(c)-.5;dt=.35+smoothstep(.5,.2,length(f))*1.1;}
else if(pt>1.5&&pt<2.5){dt=.6+.7*n3(vBind*vec3(34.,4.,34.));dt*=.85+.25*nn;}
else if(pt>2.5&&pt<3.5){dt=.55+.5*n3(vBind*5.)+.4*nn;}
else if(pt>3.5&&pt<4.5){dt=.78+.3*n3(vBind*vec3(9.,2.,9.))+.12*sin(vBind.y*240.)*sin((vBind.x+vBind.z)*240.);}
if(pt>4.5&&pt<5.5){vec2 c=fuv/vec2(.6,.31);float rw=floor(c.y);c.x+=.5*mod(rw,2.)+h31(vec3(rw,3.,1.))*.35;vec2 f=fract(c);float id=h31(vec3(floor(c.x),rw,1.));float e=min(min(f.x,1.-f.x)*1.94,min(f.y,1.-f.y));float k=smoothstep(.02,.13,e+(nn-.5)*.09);bh=k*(.7+id*.3)+nn*.3;dt=mix(.26,.52+id*.5+nn*.4,k)*(.62+.55*n3(vBind*vec3(1.9,.3,1.9)));dt*=mix(.5,1.,smoothstep(0.,1.3,vBind.y+n3(vBind*1.4)*.8));mo=smoothstep(.62,.8,n3(vBind*.85+2.)+(1.-smoothstep(0.,1.6,vBind.y))*.22+(nn-.5)*.2)*.75;}
else if(pt>5.5&&pt<6.5){vec2 c=fuv/vec2(.27,.24);float rw=floor(c.y);c.x+=.5*mod(rw,2.)+h31(vec3(rw,5.,2.))*.4;vec2 f=fract(c);float id=h31(vec3(floor(c.x),rw,7.));float g=smoothstep(.0,.09,min(f.x,1.-f.x));bh=(1.-f.y)*g*(.8+id*.5)+nn*.15;dt=(.5+id*.75+nn*.25)*mix(.35,1.,g)*mix(1.,.32,smoothstep(.74+id*.14,1.,f.y));if(id>.975)dt*=.2;mo=smoothstep(.58,.8,n3(vBind*.7+9.)+(nn-.5)*.3)*.7;}
else if(pt>10.5){float fd=clamp(1.6-length(fwidth(vBind))*(pt>14.5&&pt<15.9?190.:300.),0.,1.),kd=floor(pt+.05);
if(kd<11.5){float br=n3(vBind*vec3(150.,22.,150.)),sc=smoothstep(.035,.0,abs(n3(vBind*vec3(46.,9.,38.)+7.)-.5))*step(.5,n3(vBind*19.+3.))*.6,gr=n3(vBind*10.+4.);dt=mix(.86,.72+.3*br,fd)*(.62+.55*gr)*(.8+.35*nn)+sc*.22*fd;bh=(gr*2.2+nn*.4)*.8;ex=0.;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.07,.035),smoothstep(.6,.82,n3(vBind*13.+11.))*.45);}
else if(kd<12.5){float a=n3(vBind*130.),b=n3(vBind*38.);dt=(.6+.45*n3(vBind*9.)+.3*nn)*mix(1.,.8+.3*a,fd);bh=(a*.5+b*.8)*fd;}
else if(kd<13.5){dt=.93+.12*n3(vBind*48.);bh=n3(vBind*330.)*.18*fd;}
else if(kd<14.5){float a=n3(vBind*vec3(260.,20.,170.)),b=n3(vBind*vec3(90.,9.,70.));dt=.5+.45*a*fd+.225*(1.-fd)+.5*b;bh=a*.7*fd;}
else if(kd<15.5){float ar=step(.2,fract(pt+.05));vec2 o=vec2(vBind.x-sign(vBind.x)*.24*ar,vBind.z);vec2 c=vec2(atan(o.x,o.y)*mix(7.6,2.55,ar),vBind.y*50.);c.x+=mod(floor(c.y),2.)*.5;vec2 f=fract(c)-.5;float d=length(f*vec2(1.,.92)),q=smoothstep(.2,.02,abs(d-.36));bh=q*1.6*fd;dt=mix(.56,.2+q*1.1,fd)*(.7+.6*n3(vBind*14.));}
else{float w=sin(vBind.y*1300.)*sin((vBind.x+vBind.z)*1300.);dt=(.68+.42*n3(vBind*7.)+.2*nn)*(1.+.04*w*fd);bh=(w*.1+n3(vBind*160.)*.4)*fd;}}
else if(pt>9.5){float s=n3(vec3(vBind.x*2.6,vBind.y*1.7+uTime*.45,vBind.z*2.6+uTime*.12))*.62+n3(vBind*7.+vec3(uTime*.1,uTime*.7,0.))*.38;float cr=smoothstep(.42,.62,s);dt=mix(1.25,.16,cr)*(.8+.4*nn);}
else if(pt>8.5){vec2 c=fuv/vec2(.145,.098);float rw=floor(c.y);c.x+=.5*mod(rw,2.)+h31(vec3(rw,3.,1.))*.3;vec2 f=fract(c)-.5;float id=h31(vec3(floor(c.x),rw,1.)),an=(id-.5)*1.5;vec2 q=vec2(f.x*1.48,f.y);q=vec2(q.x*cos(an)-q.y*sin(an),q.x*sin(an)+q.y*cos(an));float d=min(length(q-vec2(.23,0.)),length(q+vec2(.23,0.)));float k=smoothstep(.5,.3,d);if(id>.965)k*=.12;bh=k*sqrt(max(0.,1.-d*d*3.6))*.95+nn*.1;dt=mix(.07,.5+id*.5+nn*.22,k)*mix(.62,1.,smoothstep(0.,.13,abs(q.x)));dt*=(.55+.7*n3(vBind*1.3))*mix(.42,1.,smoothstep(0.,1.3,vBind.y+nn*.4));}
else if(pt>7.5){float s=n3(vBind*2.3+2.)*.6+n3(vBind*7.)*.4;float cr=abs(n3(vBind*2.6+5.)-.5);dt=(.34+.8*s+.24*nn)*mix(.4,1.,smoothstep(0.,.022,cr));bh=nn*.4+s*.7+smoothstep(0.,.03,cr)*.4;dt*=mix(.45,1.,smoothstep(0.,.8,vBind.y+s*.5));mo=smoothstep(.57,.76,n3(vBind*1.5+8.)+(nn-.5)*.25)*.72;}
else if(pt>6.5){float s=n3(vBind*1.1)*.6+n3(vBind*vec3(3.,.5,3.))*.4;dt=.62+.5*s+.16*nn;dt*=mix(.45,1.,smoothstep(.3,1.6,vBind.y+n3(vBind*2.)*.9));ex=smoothstep(.71,.74,n3(vBind*.8+4.)+nn*.08);vec2 c=fuv/vec2(.3,.12);c.x+=.5*mod(floor(c.y),2.);vec2 f=fract(c);float k=smoothstep(.05,.16,min(f.x*2.,min((1.-f.x)*2.,min(f.y,1.-f.y))));bh=mix(1.+nn*.12,k*.6,ex);}
diffuseColor.rgb*=dt*uTint;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.055,.035)*(.5+nn),ex);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.034,.011)*(.5+nn*1.2),mo*uMoss);`)
      .replace('#include <color_fragment>', `#include <color_fragment>
${snow ? SNOWCAP : ''}`)
      .replace('#include <normal_fragment_maps>',
          `{vec3 sX=dFdx(-vViewPosition),sY=dFdy(-vViewPosition),R1=cross(sY,normal),R2=cross(normal,sX);float de=dot(sX,R1);vec3 g=sign(de)*(dFdx(bh)*R1+dFdy(bh)*R2);if(vMR.w>4.5)normal=normalize(abs(de)*normal-(vMR.w>10.5?.0022:.03)*g+1e-9);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vMR.y*(.82+nn*.36),.06,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMR.x;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vMR.z;')
      .replace('#include <opaque_fragment>',
          `float rimF=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.2);outgoingLight+=uRim*(rimF*1.4+.05)+uFlash;\n{vec3 nl=outgoingLight-totalEmissiveRadiance;float pk=max(nl.r,max(nl.g,nl.b));nl*=pk>.55?(.55+(1.-exp(-(pk-.55)*.7))*.75)/pk:1.;outgoingLight=totalEmissiveRadiance+nl;}\n#include <opaque_fragment>\n${vis ? VIS : ''}`);
  };
  m.customProgramCacheKey = () => 'prop' + cut + vis + snow; return m;
}
export function waterMaterial(col = '#0b1c22', opacity = .8, rough = .08, ripple = 2.4, glare = 99) {
  const m = new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: 0, transparent: true, opacity });
  m.onBeforeCompile = s => {
    attach(s); s.uniforms.uRip = { value: new THREE.Vector2(ripple, glare) };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VPARS}`).replace('#include <project_vertex>', WPOS);
    s.fragmentShader = s.fragmentShader.replace('#include <common>',
        `#include <common>\n${FPARS}\nuniform vec2 uRip;float wv(vec2 p){return n3(vec3(p*1.3+uTime*.12,uTime*.35))+.5*n3(vec3(p*3.1-uTime*.2,uTime*.5));}`)
        .replace('#include <normal_fragment_maps>',
            `vec2 p_=vWPos.xz;float w0=wv(p_),wx=wv(p_+vec2(.05,0.)),wz=wv(p_+vec2(0.,.05));vec3 nw=normalize(vec3((w0-wx)*uRip.x,1.,(w0-wz)*uRip.x));normal=normalize((viewMatrix*vec4(nw,0.)).xyz);`).replace('#include <opaque_fragment>', `#include <opaque_fragment>\ngl_FragColor.rgb=uRip.y*(1.-exp(-gl_FragColor.rgb/uRip.y));\n${VIS}`);
      };
  m.customProgramCacheKey = () => 'water'; return m;
}
/** A tiny gradient room, blurred, so metal has something to reflect. */
export function makeEnv(renderer) {
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 24, 16), c = new Float32Array(g.attributes.position.count * 3), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 10, x = p.getX(i) / 10; const w = Math.max(0, x * .7 + y * .4) ** 3 * 5, k = .1 + Math.max(0, y) * .55; c[i * 3] = k * .75 + w * 1.5;
    c[i * 3 + 1] = k * .85 + w * .85; c[i * 3 + 2] = k * 1.1 + w * .4;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, .05).texture; pm.dispose(); return t;
}

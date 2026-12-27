// Vessen: its street plan, and the kit of parts that its buildings are made from.
// The camera looks north-west, so anything worth seeing has its front to the south or the east.
import * as THREE from 'three';
import { mat, box, sph, cyl, cone, torus, rock, loft, weaponParts } from './models.js';
// patterns: 2 wood, 4 cloth, 5 masonry, 6 shingles, 7 plaster
const SM = [0, .92, 0, 5], RF = [0, .88, 0, 6], PL = [0, .96, 0, 7], WD = [0, .85, 0, 2], IR = [.9, .5, 0, 0], CL = [0, .95, 0, 4], ST = [0, .92, 0, 3],
  GL = k => [0, .5, k, 0], DK = [0, 1, 0, 0], BR = [1, .36, 0, 0], BN = [0, .75, 0, 0];
const TIMBER = '#2b1f17', OAK = '#46321f', STONE = '#77726a', PALE = '#8d877c', LIT = '#ff8d33', PI = Math.PI;
const gc = {}, memo = (k, f) => gc[k] ||= f();
const seeded = p => {
  let s = (p.x * 7919 + p.z * 104729 | 0) % 2147483647;
  return (a = 0, b = 1) => { s = (s * 48271) % 2147483647; if (s < 0) s += 2147483647; return a + (s / 2147483647) * (b - a); };
};
/** A pointed arch, standing on the ground, `h` high to where it springs. */
const ogive = (w, h, d = .1) => memo(`o${w},${h},${d}`, () => {
  const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h);
  for (let i = 1; i <= 7; i++) { const a = i / 7 * PI / 3; s.lineTo(-r + Math.cos(a) * w, h + Math.sin(a) * w); }
  for (let i = 6; i >= 0; i--) { const a = i / 7 * PI / 3; s.lineTo(r - Math.cos(a) * w, h + Math.sin(a) * w); }
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
});
/** One leaf of a pointed door, hinged at x = 0. */
const leaf = (w, h) => memo(`l${w},${h}`, () => {
  const s = new THREE.Shape(), r = w / 2; s.moveTo(0, 0); s.lineTo(r, 0);
  for (let i = 0; i <= 8; i++) { const u = i / 8 * r; s.lineTo(r - u, h + Math.sqrt(Math.max(0, w * w - (u + r) ** 2))); }
  return new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: false });
});
/** The two slopes of a gabled roof with its ridge along x, sagging with age. */
const slopes = (L, span, rise, sag, hole = 0) => {
  const p = [], ix = [], n = 14, m = 6;
  for (const s of [-1, 1]) {
    const b = p.length / 3;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const u = i / n, t = j / m, dip = sag * Math.sin(u * PI) * (1 - t * .6) + Math.sin(i * 2.3 + j * 1.7 + s) * .018;
      p.push((u - .5) * L, rise * (1 - t) - dip - Math.sin(t * PI) * .07 * rise * .5, s * t * span / 2);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      if (hole && s > 0 && Math.hypot(i / n - .62, (j / m - .35) * .7) < hole * (.8 + .4 * ((i * 7 + j * 3) % 5) / 5)) continue;
      const a = b + i * (m + 1) + j, c = a + m + 1; if (s > 0) ix.push(a, a + 1, c, a + 1, c + 1, c); else ix.push(a, c, a + 1, a + 1, c, c + 1);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
};
const tri = (w, h) => memo(`t${w},${h}`, () => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-w / 2, 0, 0, w / 2, 0, 0, 0, h, 0], 3));
  g.computeVertexNormals(); return g;
});
const on = (A, M) => (g, m, c, mr) => A(g, M.clone().multiply(m), c, mr);
const beam = (B, x0, y0, x1, y1, w = .15, z = 0, d = .12, c = TIMBER) => B(box(),
    mat((x0 + x1) / 2, (y0 + y1) / 2, z, 0, 0, Math.atan2(y1 - y0, x1 - x0), Math.hypot(x1 - x0, y1 - y0) + w * .6, w, d), c, WD);

// ---- parts, each facing +z --------------------------------------------------------
function pane(B, x, y, w, h, o = {}) { // a leaded window
  const lit = o.lit, T = (X, Y, a, b, z = .07, c = TIMBER) => B(box(), mat(x + X, y + Y, z, 0, 0, 0, a, b, .12), c, WD);
  B(box(), mat(x, y, .02, 0, 0, 0, w, h, .05), lit ? LIT : '#0c0e13', lit ? GL(.5 + (lit % 1) * .75) : [0, .15, 0, 0]);
  for (let i = 1; i < Math.round(w / .26); i++) B(box(), mat(x - w / 2 + i * w / Math.round(w / .26), y, .055, 0, 0, 0, .018, h, .02), '#1a1613', IR);
  for (let i = 1; i < Math.round(h / .26); i++) B(box(), mat(x, y - h / 2 + i * h / Math.round(h / .26), .055, 0, 0, 0, w, .018, .02), '#1a1613', IR);
  T(0, h / 2 + .05, w + .24, .12); T(0, -h / 2 - .05, w + .3, .1, .12); for (const s of [-1, 1]) T(s * (w / 2 + .05), 0, .1, h + .1); if (w > 1) T(0, 0, .08, h);
  if (o.shut) for (const s of [-1, 1]) B(box(),
      mat(x + s * (w * .75 + .13), y - (o.shut > 1 && s > 0 ? .06 : 0), .06, 0, 0, o.shut > 1 && s > 0 ? -.16 : 0, w * .48, h + .08, .05), o.col || '#3c4a44',
      WD);
  if (o.nailed) for (let i = 0; i < 3; i++) B(box(), mat(x, y + (i - 1) * h * .33, .15, 0, 0, [.12, -.2, .07][i], w + .42, .17, .05), '#5b4a36', WD);
}
function door(B, x, o = {}) {
  B = on(B, mat(0, 0, .09)); const w = o.w || 1.05, h = o.h || 2.05; B(box(), mat(x, h / 2, .03, 0, 0, 0, w, h, .1), o.col || '#38271a', WD);
  for (let i = 1; i < 5; i++) B(box(), mat(x - w / 2 + i * w / 5, h / 2, .085, 0, 0, 0, .016, h, .01), '#120c08', DK);
  for (const y of [.4, h - .45]) B(box(), mat(x - .05, y, .095, 0, 0, 0, w * .86, .075, .02), '#26262a', IR);
  B(torus(.2), mat(x + w * .33, h * .5, .12, 0, 0, 0, .06), '#55565c', IR);
  for (const s of [-1, 1]) B(box(), mat(x + s * (w / 2 + .1), h / 2 + .03, .08, 0, 0, 0, .2, h + .1, .22), o.stone ? PALE : TIMBER, o.stone ? ST : WD);
  B(box(), mat(x, h + .14, .1, 0, 0, 0, w + .5, .24, .26), o.stone ? PALE : TIMBER, o.stone ? ST : WD);
  B(box(), mat(x, .07, .4, 0, 0, 0, w + .5, .14, .75), STONE, ST);
  if (o.nailed) for (let i = 0; i < 4; i++) B(box(), mat(x, .45 + i * .5, .17, 0, 0, [.1, -.14, .18, -.07][i], w + .75, .19, .06), '#5b4a36', WD);
  // the marks that people have started to chalk on their doors, one for each night
  if (o.marks) for (let i = 0; i < o.marks; i++) B(box(), mat(x - .28 + (i % 5) * .1, 1.55 - Math.floor(i / 5) * .24, .088, 0, 0, i % 5 === 4 ? .9 : .05, .018, .17, .006), '#b9b4a4', DK);
}
function lamp(B, x, y, z = .5, em) {
  B(box(), mat(x, y + .26, z / 2, 0, 0, 0, .05, .05, z), '#1d1d20', IR); B(box(), mat(x, y, z, 0, 0, 0, .15, .22, .15), '#ffc06a', GL(3));
  for (const a of [-1, 1]) for (const b of [-1, 1]) B(box(), mat(x + a * .085, y, z + b * .085, 0, 0, 0, .022, .27, .022), '#1d1d20', IR);
  B(cone(4), mat(x, y + .18, z, 0, .785, 0, .16, .13, .16), '#1d1d20', IR); em?.('light', x, y - .1, z + .25, ['#ff9c48', 13, 8, .25]);
}
function sign(B, x, y, kind) {
  B(box(), mat(x, y + .55, .7, 0, 0, 0, .07, .07, 1.4), '#1d1d20', IR); B(box(), mat(x, y + .28, .38, .75, 0, 0, .04, .04, .72), '#1d1d20', IR);
  for (const z of [.5, 1.15]) B(box(), mat(x, y + .44, z, 0, 0, 0, .02, .2, .02), '#1d1d20', IR);
  const P = (g, m, c, mr) => { for (const s of [-1, 1]) B(g, mat(x + s * .05, y, .82, 0, s * PI / 2, 0).multiply(m), c, mr); };
  B(box(), mat(x, y, .82, 0, 0, 0, .06, .72, .92), '#4a2f1b', WD); for (const s of [-1, 1]) B(box(), mat(x, y + s * .36, .82, 0, 0, 0, .1, .06, 1), TIMBER, WD);
  if (kind === 'bell') {
    P(loft([[-.22, .25, .02], [-.16, .2, .02], [.05, .14, .02], [.17, .1, .02], [.21, .03, .02]], 14), mat(), '#c79a4a', BR);
    P(sph(6, 5), mat(0, -.25, 0, 0, 0, 0, .045, .045, .02), '#c79a4a', BR);
  }
  if (kind === 'anvil') {
    P(box(), mat(0, .1, 0, 0, 0, 0, .48, .12, .03), '#a7adb6', BR); P(box(), mat(0, -.04, 0, 0, 0, 0, .18, .18, .03), '#a7adb6', BR);
    P(box(), mat(0, -.17, 0, 0, 0, 0, .34, .08, .03), '#a7adb6', BR);
  }
  if (kind === 'book') { for (const s of [-1, 1]) P(box(), mat(s * .14, 0, 0, 0, 0, s * .12, .27, .32, .03), '#d5c79f', CL); P(box(), mat(0, 0, 0, 0, 0, 0, .03, .36, .05), '#7a2a22', CL); }
}
const chimney = (B, x, z, h, em, w = .75) => {
  B(box(), mat(x, h / 2, z, 0, .03, .012, w, h, w), '#6d655c', SM); B(box(), mat(x, h + .02, z, 0, .03, 0, w + .2, .16, w + .2), '#5b554e', ST);
  for (const s of [-1, 1]) B(cyl(.8, 1, 8), mat(x + s * w * .22, h + .3, z, 0, 0, s * .05, .12, .45, .12), '#7a4a34', ST); em?.('smoke', x, h + .55, z);
};
/** Timber framing on one wall of a storey, from y0 to y1. */
function frame(B, r, len, y0, y1, dense = 1) {
  const n = Math.max(2, Math.round(len / 1.25 * dense)), h = y1 - y0;
  for (const y of [y0 + .08, y1 - .08]) beam(B, -len / 2, y + r(-.02, .02), len / 2, y + r(-.02, .02), .19, .04);
  for (let i = 0; i <= n; i++) { const x = -len / 2 + i * len / n; beam(B, x + r(-.03, .03), y0, x + r(-.05, .05), y1, i && i < n ? .14 : .2, .04); }
  for (const s of [-1, 1]) { const a = s * len / 2, b = s * (len / 2 - len / n); beam(B, a, y1 - .1, b, y0 + .1, .12, .035); }
  return { n, x: i => -len / 2 + (i + .5) * len / n, w: len / n };
}

/** A general building. The front faces +z before it is turned to face the street. */
function block(A, p, o) {
  const r = seeded(p), turned = p.face === 'e' || p.face === 'w', W = (turned ? p.d : p.w) - (o.in ?? .5), D = (turned ? p.w : p.d) - (o.in ?? .5),
    rot = { s: 0, e: PI / 2, n: PI, w: -PI / 2 }[p.face || 's'], Rm = mat(0, 0, 0, 0, rot, 0);
  // Old houses lean. The whole frame is sheared a little away from the upright.
  const lean = o.lean ?? r(-.02, .02), sh = new THREE.Matrix4().set(1, lean, 0, 0, 0, 1, 0, 0, 0, lean * .5, 1, 0, 0, 0, 0, 1),
      B = on(A, Rm.clone().multiply(sh));
  p.em = [];
  const em = (k, x, y, z, a) => { const v = new THREE.Vector3(x, y, z).applyMatrix4(sh).applyMatrix4(Rm); p.em.push({ k, x: v.x, y: v.y, z: v.z, a }); };
  const H1 = o.h1 || 2.55, H2 = o.h2 || 0, j = H2 ? (o.jet ?? .28) : 0, top = H1 + H2, wall = o.stone ? [o.stoneC || STONE, SM] : [o.plaster || '#8c8069', PL], W2 = W + j * 2, D2 = D + j * 2;
  B(box(), mat(0, .24, 0, 0, 0, 0, W + .22, .6, D + .22), '#5e5a53', SM); B(box(), mat(0, H1 / 2, 0, 0, 0, 0, W, H1, D), ...(o.base ? [STONE, SM] : wall));
  const side = (k, up) => on(B, mat(0, 0, 0, 0, [0, PI / 2, PI, -PI / 2][k], 0).multiply(mat(0, 0, (k % 2 ? (up ? W2 : W) : (up ? D2 : D)) / 2))),
    len = (k, up) => k % 2 ? (up ? D2 : D) : (up ? W2 : W), slot = [];
  for (let k = 0; k < 4; k++) if (!o.stone && !o.base) frame(side(k), r, len(k), .5, H1 - .02);
  if (H2) {
    B(box(), mat(0, H1 + H2 / 2, 0, 0, 0, 0, W2, H2, D2), ...(o.stone ? wall : [o.plaster || '#8c8069', PL]));
    for (let k = 0; k < 4; k++) {
      const F = side(k, 1), L = len(k, 1); if (!o.stone) slot[k] = frame(F, r, L, H1, top, 1.05);
      for (let x = -L / 2 + .2; x < L / 2; x += .55) F(box(), mat(x, H1 - .08, -.1, 0, 0, 0, .15, .17, .5), OAK, WD);
    }
  }
  // roof: the ridge runs along x, or along z when the gable faces the street
  const gf = o.gable === 'front', L = (gf ? D2 : W2) + .7, span = (gf ? W2 : D2) + .9, rise = span * (o.pitch || .62),
      Rr = mat(0, top - .16, 0, 0, gf ? PI / 2 : 0, 0), C = on(B, Rr);
  C(slopes(L, span, rise, o.sag ?? .22, o.hole || 0), mat(), o.roof || '#3d3835', RF);
  for (const s of [-1, 1]) {
    const g = span - .9, gh = rise * g / span, G = on(C, mat(s * (L / 2 - .37), .16, 0, 0, s * PI / 2, 0));
    G(tri(g, gh), mat(0, 0, 0), ...(o.stone ? wall : [o.plaster || '#8c8069', PL]));
    if (!o.stone) {
      beam(G, -g / 2, .06, g / 2, .06, .2, .05); beam(G, 0, 0, 0, gh * .95, .15, .05); beam(G, -g * .27, gh * .43, g * .27, gh * .43, .14, .05);
      beam(G, -g * .27, .1, -g * .1, gh * .43, .11, .05); beam(G, g * .27, .1, g * .1, gh * .43, .11, .05);
    }
    if (gh > 2) pane(G, o.stone ? 0 : -.0, gh * .24 + .1, .5, .6, { lit: o.dark ? 0 : r() > .4 ? r(.1, .9) : 0, nailed: o.dark });
      for (const q of [-1, 1]) C(box(),
          mat(s * L / 2, rise / 2 - .02, q * span / 4, q * Math.atan2(rise, span / 2), 0, 0, .09, .24, Math.hypot(rise, span / 2) + .15), TIMBER, WD);
      C(box(), mat(0, .02, s * span / 2, 0, 0, 0, L, .1, .09), TIMBER, WD);
    }
  C(box(), mat(0, rise - (o.sag ?? .22) * .55, 0, 0, 0, 0, L * .98, .13, .26), '#2f2b29', ST);
  if (o.hole) for (let i = 0; i < 5; i++) {
    const t = .08 + i * .05;
    for (const s of [1]) beam(on(C, mat((.62 + (i - 2) * .075 - .5) * L, 0, 0, 0, PI / 2, 0)), 0, rise * .98 - .15, -s * span * .48, .05, .1, 0, .09,
        '#1d1511');
  }
  return { B, r, W, D, W2, D2, H1, H2, top, rise, span, side, slot, em, j };
}
/** Fills the walls of an ordinary house with windows, a door and the things people leave outside. */
function dwell(K, o = {}) {
  const { r, side, slot, em, B, W, D, H1, H2 } = K, dk = o.dark, w = () => dk ? 0 : r() > .35 ? r(.05, .95) : 0, sh = () => o.shut
      ?? (r() > .5 ? 1 + (r() > .7) : 0), col = o.col || ['#3a4a46', '#4c2c24', '#3b3f52', '#54452c'][r(0, 4) | 0];
  const dx = o.door ?? (r() > .5 ? W * .22 : -W * .22);
  door(side(0), dx, { col: ['#3b281a', '#2d3a34', '#4a241c'][r(0, 3) | 0], nailed: dk, marks: r(6, 19) | 0 });
  for (let k = 0; k < 4; k++) {
    const F = side(k), L = k % 2 ? D : W;
    for (const s of L > 3.4 ? [-1, 1] : [0]) {
      const x = s * L * .26; if (k === 0 && Math.abs(x - dx) < 1.3) continue; pane(F, x, 1.42, .8, .85, { lit: w(), shut: sh(), nailed: dk || r() > .75, col });
    }
    if (H2) {
      const q = slot[k], U = side(k, 1);
      if (q) for (let i = 1; i < q.n - 1; i += 2) pane(U, q.x(i), H1 + H2 * .55, Math.min(.62, q.w * .6), .85,
          { lit: w(), nailed: dk && r() > .4 }); else for (const s of [-1, 1]) pane(U, s * L * .25, H1 + H2 * .55, .55, .9, { lit: w() });
    }
  }
  if (!dk) em('light', dx, 1.6, D / 2 + .8, ['#ff9a45', 7, 6, 0]); if (o.lamp) lamp(side(0), dx + .95, 2.1, .4, em);
  chimney(B, (r() > .5 ? 1 : -1) * W * .3, -D * .16, K.top + K.rise * .92, dk ? null : em, .7); clutter(side(1), r, D / 2); clutter(side(0), r, W / 2, dx);
}
function clutter(F, r, half, dx = 99) {
  for (const s of [-1, 1]) {
    const x = s * (half - .5); if (Math.abs(x - dx) < 1) continue; const k = r(0, 5) | 0; if (k === 0) barrel(F, x, .5);
    if (k === 1) for (let i = 0; i < 9; i++) F(cyl(1, 1, 7),
        mat(x - .3 + (i % 3) * .2 + (i > 5 ? .1 : 0), .1 + Math.floor(i / 3) * .17, .42, 1.57, 0, 0, .095, .7, .095), OAK, WD);
    if (k === 2) { F(box(), mat(x, .3, .42, 0, .2, 0, .55, .55, .5), '#5a4630', WD); F(box(), mat(x, .3, .42, 0, .2, .7, .7, .07, .53), TIMBER, WD); }
    if (k === 3) {
      beam(on(F, mat(x, 0, .3, -.18, 0, 0)), -.06, 0, .06, 1.9, .05, 0, .05, OAK); F(box(), mat(x + .06, .16, .32, -.18, 0, 0, .26, .34, .03), '#55565c', IR);
    }
  }
}
function barrel(F, x, z, s = 1) {
  F(loft([[0, .25, .25], [.2, .31, .31], [.42, .325, .325], [.62, .31, .31], [.84, .25, .25]], 12), mat(x, 0, z, 0, 0, 0, s), '#5b422a', WD);
  for (const [y, q] of [[.12, .295], [.32, .33], [.56, .33], [.74, .29]]) F(torus(.06), mat(x, y * s, z, 1.57, 0, 0, q * s), '#3a3a3e', IR);
}
const crenels = (B, x0, x1, y, z, d = .5, c = STONE) => { for (let x = x0 + .3; x < x1; x += 1.05) B(box(), mat(x, y + .32, z, 0, 0, 0, .6, .64, d), c, SM); };

export const BUILD = {
  house(A, p) {
    const o = {
      h1: 2.45, h2: p.st === 2 ? 2.3 : 0, gable: p.gable, plaster: ['#8c8069', '#7b6c56', '#84786a', '#746b5e'][p.v % 4],
        roof: ['#3d3835', '#463630', '#343a38'][p.v % 3], base: p.v % 2, pitch: p.st === 2 ? .66 : .72, dark: p.dark, hole: p.dark && p.v > 4 ? .17 : 0,
        sag: p.dark ? .42 : .24, lean: p.dark ? .045 : undefined
    };
    dwell(block(A, p, o), { dark: p.dark, lamp: p.lamp });
  },
  /** The Eighth Bell: the largest house in Vessen, and the only one with every lamp lit. */
  inn(A, p) {
    const K = block(A, p, { h1: 2.9, h2: 2.6, base: 1, plaster: '#94866a', roof: '#4a3630', pitch: .62, jet: .35, lean: .008, sag: .3 }),
      { B, side, em, W, D, W2, D2, H1, r } = K, F = side(0), U = side(0, 1);
    door(F, 0, { w: 1.5, h: 2.25, col: '#4a2418' }); for (const x of [-W * .41, -W * .27, W * .27, W * .41]) pane(F, x, 1.55, 1.1, 1.15, { lit: .8 });
    em('light', -W * .28, 1.7, D / 2 + 1.2, ['#ff9440', 6, 8, 0]); em('light', W * .28, 1.7, D / 2 + 1.2, ['#ff9440', 6, 8, 0]); lamp(F, -1.35, 2.35, .45, em);
    lamp(F, 1.35, 2.35, .45);
    for (const k of [0, 1, 2, 3]) {
      const q = K.slot[k];
      for (let i = 0; i < q.n; i++) if (i % 2 && !(k === 0 && Math.abs(q.x(i)) < 2.1)) pane(side(k, 1), q.x(i), H1 + 1.4, .72, 1.05,
          { lit: r() > .3 ? r(.2, .9) : 0, shut: 0 });
    }
    for (const s of [-1, 1]) pane(side(1), s * D * .25, 1.55, 1, 1.1, { lit: .7 });
    // a jettied bay over the door, with a gable of its own
    U(box(), mat(0, H1 + 1.75, .5, 0, 0, 0, 3.5, 3.5, 1.1), '#94866a', PL); const G = on(U, mat(0, 0, 1.05)); frame(G, r, 3.5, H1, H1 + 3.5, 1.3);
    pane(G, 0, H1 + 1.45, 1.5, 1.35, { lit: .95 }); G(tri(3.5, 2.5), mat(0, H1 + 3.5, 0), '#94866a', PL); beam(G, 0, H1 + 3.5, 0, H1 + 5.9, .15, .05);
    beam(G, -.95, H1 + 4.6, .95, H1 + 4.6, .14, .05);
    for (const s of [-1, 1]) {
      beam(G, s * 1.7, H1 + 3.55, s * .5, H1 + 4.6, .12, .05); U(box(), mat(s * 1.45, H1 - .28, .5, .75, 0, 0, .17, .17, 1.25), OAK, WD);
    }
    const C = on(U, mat(0, H1 + 3.36, -.75, 0, PI / 2, 0)); C(slopes(4.1, 4.4, 3.05, .1), mat(), '#4a3630', RF);
    for (const q of [-1, 1]) C(box(), mat(-2.05, 1.5, q * 1.1, q * Math.atan2(3.05, 2.2), 0, 0, .1, .26, 3.85), TIMBER, WD);
    em('light', 0, H1 + 1.2, D / 2 + 2, ['#ffa24c', 8, 7, 0]);
    sign(F, 2.35, 3.0 - .35, 'bell'); chimney(B, -W * .36, -D * .1, K.top + K.rise * 1.02, em, 1); chimney(B, W * .38, -D * .2, K.top + K.rise * .9, em, .85);
    for (const x of [W * .44, W * .44 - .7]) barrel(F, x, .55); barrel(F, W * .44 - .35, .6, .7);
    for (const x of [-W * .3]) {
      F(box(), mat(x, .74, 1.15, 0, .05, 0, 1.6, .08, .75), OAK, WD);
      for (const s of [-1, 1]) { F(box(), mat(x + s * .6, .37, 1.15, 0, .05, 0, .1, .74, .6), TIMBER, WD); }
      F(box(), mat(x, .42, 1.78, 0, .05, 0, 1.5, .07, .28), OAK, WD);
      for (const s of [-1, 1]) F(box(), mat(x + s * .55, .2, 1.78, 0, 0, 0, .08, .4, .24), TIMBER, WD);
      for (const [a, b] of [[-.4, 1.05], [.3, 1.25]]) { F(cyl(1, .9, 9), mat(x + a, .87, b, 0, 0, 0, .06, .16, .06), '#6b5238', WD); }
    }
  },
  forge(A, p) {
    const K = block(A, p, { h1: 3.3, stone: 1, stoneC: '#5d5751', roof: '#33302f', pitch: .58, sag: .14, lean: 0 }), { B, side, em, W, D, r } = K, F = side(0);
    chimney(B, 0, D * .12, K.top + K.rise + 1.6, em, 1.35);
    // the working half: an open front, a hearth and a roof on posts
    F(box(), mat(0, 1.25, .02, 0, 0, 0, 3.6, 2.5, .08), '#0b0807', DK); F(box(), mat(0, 2.6, .1, 0, 0, 0, 4.2, .3, .35), TIMBER, WD);
    for (const s of [-1, 1]) F(box(), mat(s * 1.95, 1.3, .1, 0, 0, 0, .28, 2.6, .35), TIMBER, WD); const R = on(F, mat(0, 3.1, 1.0, .2, 0, 0));
    R(box(), mat(0, 0, 0, 0, 0, 0, W + .5, .1, 2.15), '#33302f', RF);
    for (let i = 0; i < 6; i++) R(box(), mat(-W / 2 + i * W / 5, -.12, 0, 0, 0, 0, .13, .15, 2.1), TIMBER, WD);
    for (const x of [-W / 2, 0, W / 2]) { if (x) F(box(), mat(x, 1.4, 1.95, 0, 0, 0, .2, 2.8, .2), TIMBER, WD); } F(box(), mat(0, 2.76, 1.95, 0, 0, 0, W + .3, .2, .2), TIMBER, WD);
    F(box(), mat(-1.0, .5, .62, 0, 0, 0, 1.7, 1, 1.1), '#5a504a', SM); F(box(), mat(-1.0, 1.01, .64, 0, 0, 0, 1.25, .06, .75), '#ff6a1c', GL(2.6));
    for (let i = 0; i < 9; i++) F(rock(i % 5), mat(-1.4 + (i % 5) * .2, 1.06, .45 + (i % 3) * .18, i, i, 0, .1), i % 2 ? '#ff8a34' : '#2a1410',
        GL(i % 2 ? 3 : .4));
    F(box(), mat(-1.0, 1.95, .5, 0, 0, 0, 1.9, .55, .9), '#5a504a', SM); em('flame', -1.0, 1.08, .65, 1.5); em('light', -.9, 1.5, 1.5, ['#ff6a24', 30, 10, 1]);
    em('light', .8, 1.3, 2.8, ['#ff7a34', 10, 7, .8]);
    F(loft([[0, .34, .22], [.5, .4, .3], [1, .1, .08]], 10), mat(-2.05, .75, .75, 0, 0, -1.35), '#4a3020', CL); // bellows
    F(cyl(1, 1.1, 10), mat(.75, .24, 1.7, 0, 0, 0, .3, .48, .3), OAK, WD); F(box(), mat(.75, .56, 1.7, 0, 0, 0, .3, .16, .22), '#4a4c52', IR);
    F(box(), mat(.75, .72, 1.7, 0, 0, 0, .66, .17, .24), '#70737a', IR); F(cone(8), mat(1.2, .73, 1.7, 0, 0, -1.57, .09, .32, .09), '#70737a', IR);
    F(box(), mat(.62, .825, 1.7, 0, .2, 0, .5, .03, .05), '#ff7a2a', GL(2.4)); F(box(), mat(1.9, .3, 1.15, 0, .1, 0, 1.1, .6, .55), OAK, WD);
    F(box(), mat(1.9, .56, 1.15, 0, .1, 0, .98, .05, .43), '#101a20', [0, .08, 0, 0]);
    ['longsword', 'battleaxe', 'mace', 'halberd', 'shortsword'].forEach((k, i) => weaponParts({ add: (g, m, c, mr) => side(1)(g, m, c, mr) }, k,
        mat(-D * .32 + i * D * .16, k === 'halberd' ? 1.0 : 1.75, .12, 0, 0, PI + (i % 2 ? .06 : -.05), 1.05)));
    side(1)(box(), mat(0, 1.82, .06, 0, 0, 0, D * .84, .12, .1), TIMBER, WD); sign(F, W / 2 - .2, 2.2, 'anvil');
    for (let i = 0; i < 7; i++) F(torus(.18, 4.4), mat(-W / 2 + .35 + i * .001, 1.2 + (i % 4) * .28, .1 + Math.floor(i / 4) * .06, 0, 0, 2.5, .085), '#4c4e54',
        IR);
    barrel(F, W / 2 - .35, 2.3, .85);
  },
  school(A, p) {
    const K = block(A, p, {
      h1: 2.7, h2: 2.7, base: 1, gable: 'front', plaster: '#7f7868', roof: '#2f3a3e', pitch: .85, lean: -.018
    }), { B, side, em, W, D, H1, r } = K, F = side(0), U = side(0, 1);
    door(F, -W * .2, { col: '#26364a', marks: 11 }); pane(F, W * .22, 1.6, 1.5, 1.3, { lit: .6 }); em('light', W * .2, 1.8, D / 2 + 1, ['#ffa850', 11, 7, 0]);
    for (const x of [-W * .24, 0, W * .24]) pane(U, x, H1 + 1.4, .7, 1.5, { lit: .5 });
    for (const k of [1, 3]) for (const s of [-1, 1]) {
      pane(side(k), s * D * .25, 1.5, .8, 1, { lit: s > 0 ? .4 : 0 }); pane(side(k, 1), s * D * .24, H1 + 1.4, .7, 1.1, { lit: s > 0 ? .6 : 0 });
    }
    sign(F, W * .02, 2.35, 'book');
    // a round stair turret on the corner, where she keeps her telescope
    const x = W / 2 - .1, z = D / 2 - .25, T = on(B, mat(x, 0, z)); T(cyl(1, 1.06, 18), mat(0, 3.9, 0, 0, 0, 0, 1.12, 7.8, 1.12), '#6f6a62', SM);
    T(cyl(1.12, 1, 18), mat(0, 7.75, 0, 0, 0, 0, 1.15, .4, 1.15), PALE, ST);
    T(loft([[0, 1.55, 1.55], [.5, 1.2, 1.2], [1.6, .75, .75], [3.3, .06, .06]], 18), mat(0, 7.9, 0), '#2f3a3e', RF);
    T(cyl(1, 1, 6), mat(0, 11.4, 0, 0, 0, 0, .025, .7, .025), '#8a6a34', BR); T(sph(8, 6), mat(0, 11.75, 0, 0, 0, 0, .09), '#c79a4a', BR);
    for (const [a, y] of [[.5, 2.2], [-.3, 4.1], [.9, 6.2], [1.7, 5]]) pane(on(T, mat(0, 0, 0, 0, a, 0).multiply(mat(0, 0, 1.12))), 0, y, .36, .8,
        { lit: y > 6 ? .95 : .35 });
    chimney(B, -W * .3, -D * .25, K.top + K.rise * .75, em, .7);
    const V = on(T, mat(.6, 6.35, 1.2, -.7, .5, 0)); V(cyl(1, .7, 10), mat(0, .35, 0, 0, 0, 0, .1, .9, .1), '#a87f42', BR);
  },
  /** The infirmary, with the little chapel built against its end. */
  infirmary(A, p) {
    const K = block(A, p, { h1: 3, stone: 1, stoneC: '#827c70', roof: '#403a36', pitch: .7, lean: 0, sag: .16 }), { B, side, em, W, D, r } = K, F = side(0);
    door(F, -W * .3, { stone: 1, col: '#4a3a24' }); pane(F, 0 - W * .02, 1.6, .8, 1.1, { lit: .7 }); lamp(F, -W * .3 + .95, 2.35, .4, em);
    chimney(B, -W * .38, -D * .1, K.top + K.rise, em, .75);
    const x = W * .27, C = on(F, mat(x, 0, .02)), cw = 2.7; C(box(), mat(0, 2.6, -.4, 0, 0, 0, cw, 5.2, 2.2), '#8a8478', SM);
    C(tri(cw, 2.3), mat(0, 5.2, .7), '#8a8478', SM); const Rf = on(C, mat(0, 5.05, -.75, 0, PI / 2, 0)); Rf(slopes(3.1, 3.3, 2.7, .05), mat(), '#403a36', RF);
    C(ogive(1.15, 1.7, .08), mat(0, 1.35, .7), '#241a14', DK);
    const GC = ['#c03a20', '#2f56b0', '#2f56b0', '#d09030', '#2f7a48', '#6a2a80'];
    for (let q = 0; q < 17; q++) for (let k = -3; k <= 3; k++) {
      const X = (k + (q % 2) * .5) * .17, Y = .1 + q * .155, lim = Y < 1.7 ? .5 : Math.sqrt(Math.max(0, 1.15 * 1.15 - (Y - 1.7) ** 2)) - .575 - .06;
      if (Math.abs(X) > lim) continue;
      C(box(), mat(X, 1.35 + Y, .8, 0, 0, .785, .128, .128, .03), Math.abs(X) > lim - .16 ? GC[1] : Math.abs(X) < .09 && q % 4 < 2 ? GC[3]
          : Math.hypot(X, Y - 1.75) < .36 ? GC[0] : q % 5 === 0 ? GC[4] : '#1d3468', GL(.8));
    }
    for (const [a, b, c, d] of [[-.58, 1.35, -.58, 3.1], [.58, 1.35, .58, 3.1], [0, 1.35, 0, 4.0]]) beam(C, a, b, c, d, .07, .82, .06, '#3a3631');
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
      const a = (i + .5) / 7 * PI / 3;
      C(box(), mat(s * (-.575 + Math.cos(a) * 1.22), 3.05 + Math.sin(a) * 1.22, .8, 0, 0, s * (a + PI / 2), .2, .17, .16), PALE, ST);
    }
    em('light', x, 2.4, D / 2 + 1.7, ['#d8a0a0', 9, 7, 0]);
    C(box(), mat(0, 7.7, .55, 0, 0, 0, .9, 1, .4), '#8a8478', SM); C(cone(4), mat(0, 8.55, .55, 0, .785, 0, .75, .8, .75), '#403a36', RF);
    C(box(), mat(0, 7.75, .77, 0, 0, 0, .42, .6, .03), '#0a0a0d', DK);
    C(loft([[0, .16, .16], [.05, .14, .14], [.2, .1, .1], [.28, .03, .03]], 10), mat(0, 7.65, .72), '#a87f42', BR);
    C(box(), mat(0, 9.3, .55, 0, 0, 0, .07, .8, .07), '#a87f42', BR); C(box(), mat(0, 9.4, .55, 0, 0, 0, .42, .07, .07), '#a87f42', BR);
    // a line of boiled bandages, drying
    const q = side(1); q(cyl(1, 1, 5), mat(0, 2.2, .55, 1.57, 0, 1.57, .012, D * .9, .012), '#8a7a5a', CL);
    for (let i = 0; i < 8; i++) q(box(), mat(-D * .38 + i * D * .11, 1.95 - (i % 3) * .08, .55, 0, 0, (i % 3 - 1) * .05, .16, .5 + (i % 3) * .16, .015),
        i % 4 === 1 ? '#8a5a4c' : '#b9b09a', CL);
    for (const s of [-1, 1]) q(box(), mat(s * D * .45, 1.1, .55, 0, 0, 0, .09, 2.25, .09), TIMBER, WD);
    F(box(), mat(-W * .02, .42, .75, 0, 0, 0, 1.7, .07, .6), '#b3aa94', CL);
    for (const s of [-1, 1]) F(box(), mat(-W * .02, .4, .75 + s * .32, 0, 0, 0, 2.2, .06, .06), OAK, WD);
    for (const s of [-1, 1]) F(box(), mat(-W * .02 + s * .75, .2, .75, 0, 0, 0, .07, .4, .6), TIMBER, WD);
  },
  mill(A, p) {
    const K = block(A, p, {
      h1: 3.1, h2: 2.4, base: 1, stoneC: '#6a655d', plaster: '#6f5f48', roof: '#3a3a34', pitch: .7, sag: .3, dark: 1, lean: .012
    }), { side, em, W, D, H1 } = K, F = side(0);
    door(F, -W * .1, { w: 1.4, nailed: 1 });
    for (const k of [0, 1, 2, 3]) { const q = K.slot[k]; for (let i = 1; i < q.n; i += 2) pane(side(k, 1), q.x(i), H1 + 1.3, .6, .8, {}); } const E = side(1);
    E(box(), mat(0, 1.9, .5, 0, 0, 0, .5, .5, 1), OAK, WD);
    for (let i = 0; i < 3; i++) F(loft([[0, .28, .22], [.25, .32, .26], [.5, .26, .2], [.62, .1, .1]], 9),
        mat(W * .3 + (i === 2 ? .25 : i * .5), i === 2 ? .5 : 0, .5, 0, i, 0), '#8a7a5a', CL);
  },
  /** All that is left of the house where the fire was not put out in time. */
  ruin(A, p) {
    const r = seeded(p), W = p.w - .5, D = p.d - .5, C = '#17120f';
    for (let i = 0; i < 26; i++) {
      const k = i % 4, t = (Math.floor(i / 4) + .5) / 7 - .5, h = Math.max(.3, 1.6 + Math.sin(i * 2.3) * 1.3);
      A(box(), k % 2 ? mat((k === 1 ? 1 : -1) * W / 2, h / 2, t * D, 0, 0, 0, .4, h, D / 7 + .02)
          : mat(t * W, h / 2, (k ? 1 : -1) * D / 2, 0, 0, 0, W / 7 + .02, h, .4), '#4a443e', SM);
    }
    for (const [x, z, h, a] of [[-1, -1, 3.6, .06], [1, -1, 2.9, -.1], [1, 1, 2.2, .14],
        [-1, 1, 3.2, -.05]]) A(box(), mat(x * W * .46, h / 2, z * D * .44, a, 0, a, .2, h, .2), C, WD);
    for (let i = 0; i < 8; i++) A(box(), mat(r(-W * .35, W * .35), r(.2, 1), r(-D * .3, D * .3), r(-.6, .6), r(0, 3), r(-.7, .7), .16, .16, r(1.6, 3.6)), C,
        WD);
    for (let i = 0; i < 26; i++) A(rock(i % 5), mat(r(-W * .42, W * .42), .1, r(-D * .4, D * .4), i, i, 0, r(.12, .34)), i % 3 ? '#26201c' : '#4a443e', ST);
    A(box(), mat(-W * .2, 2.4, -D * .3, 0, 0, .02, 1.1, 4.8, .9), '#4a443e', SM); p.em = [{ k: 'smoke', x: 0, y: .5, z: 0 }];
  },
  abbey(A, p) {
    const c = '#625e59', d = '#4d4a47', B = A, r = seeded(p); p.em = []; const em = (k, x, y, z, a) => p.em.push({ k, x, y, z, a });
    const lancet = (x, y, z, w, h, lit) => {
      B(ogive(w, h, .06), mat(x, y, z), lit ? '#7fa6d8' : '#07090d', lit ? GL(lit) : [0, .12, 0, 0]);
      for (const s of [-1, 1]) {
        B(box(), mat(x + s * (w / 2 + .1), y + h / 2, z + .1, 0, 0, 0, .2, h, .28), PALE, ST);
        for (let i = 0; i < 6; i++) {
          const a = (i + .5) / 6 * PI / 3;
          B(box(), mat(x + s * (-w / 2 + Math.cos(a) * (w + .1)), y + h + Math.sin(a) * (w + .1), z + .1, 0, 0, s * (a + PI / 2), w * .21, .2, .28), PALE, ST);
        }
      }
      B(box(), mat(x, y + (h + w * .8) / 2, z + .08, 0, 0, 0, .07, h + w * .8, .1), '#2a2825', ST);
      for (let i = 1; i < h / .55; i++) B(box(), mat(x, y + i * .55, z + .07, 0, 0, 0, w, .035, .05), '#2a2825', IR);
      B(box(), mat(x, y - .1, z + .15, 0, 0, 0, w + .6, .2, .4), PALE, ST);
    };
    const pinnacle = (x, y, z, s = 1) => {
      B(box(), mat(x, y + .5 * s, z, 0, 0, 0, .5 * s, s, .5 * s), d, SM); B(cone(4), mat(x, y + 1.85 * s, z, 0, .785, 0, .42 * s, 1.8 * s, .42 * s), d, ST);
      for (let i = 0; i < 3; i++) for (const [a, b] of [[1, 1], [-1, 1], [1, -1]]) B(sph(5, 4),
          mat(x + a * (.26 - i * .07) * s, y + (1.25 + i * .5) * s, z + b * (.26 - i * .07) * s, 0, 0, 0, .075 * s), d, ST);
    };
    // the body of the church, standing to its full height on the west and broken open on the east
    B(box(), mat(-7.2, 4.4, -4, 0, 0, 0, 8.4, 8.8, 8), c, SM); B(box(), mat(-6.4, .5, -3.9, 0, 0, 0, 11, 1, 8.5), d, SM); const R = on(B, mat(-7.0, 8.65, -4));
    R(slopes(9.4, 9, 5.2, .25), mat(), '#2c2b2f', RF); for (const x of [-9.9, -7.3, -4.9]) lancet(x + .1, 2.1, .02, 1.05, 3.6, x === -7.3 ? .22 : 0);
    for (const x of [-11, -8.5, -6, 6, 8.9, 12, 15]) {
      const h = x < 0 ? 7.4 : [5.8, 4.4, 5, 2.6][[6, 8.9, 12, 15].indexOf(x)]; B(box(), mat(x, h * .28, .85, 0, 0, 0, .8, h * .56, 1.7), d, SM);
      B(box(), mat(x, h * .7, .5, 0, 0, 0, .7, h * .6, 1), d, SM); B(box(), mat(x, h * .57, 1.3, .7, 0, 0, .82, .2, 1.1), PALE, ST);
      if (h > 5) pinnacle(x, h, .5, .8);
    }
    B(box(), mat(10.2, .5, -3.9, 0, 0, 0, 11.6, 1, 8.5), d, SM); const E = [6.6, 7.4, 6.1, 6.8, 5.2, 5.9, 3.6, 4.4, 2.4, 3.1, 1.4];
    E.forEach((h, i) => { B(box(), mat(5 + i, h / 2, -.4, 0, 0, 0, 1.02, h, .8), c, SM); B(rock(i % 5), mat(5 + i, h, -.4, i, i, 0, .45, .3, .42), c, ST); });
    for (const [x, h] of [[7.4, 2.9], [10.4, 2.2], [13.4, .6]]) lancet(x, 1.6, .04, 1.05, h, 0);
    // bare rafters and the far wall, seen through the gap
    [7.5, 6.6, 7.9, 5.6, 6.4, 4.2, 5, 3.2].forEach((h, i) => B(box(), mat(5.4 + i * 1.3, h / 2, -7.8, 0, 0, 0, 1.32, h, .8), '#46433f', SM));
    for (let i = 0; i < 6; i++) {
      B(box(), mat(5.4 + i * 1.5, 7.6 - i * .5, -4.2 - (i % 2), .85 - i * .05, 0, .08 * (i % 3 - 1), .2, .24, 6.6 - i * .7), '#231a14', WD);
    }
    for (let i = 0; i < 34; i++) {
      const x = r(5.5, 15.5), z = r(.4, 2.6); B(rock(i % 5), mat(x, .12, z, i, i * 2, 0, r(.12, .5), r(.1, .36), r(.12, .45)), i % 2 ? c : d, ST);
    }
    // the west front
    B(box(), mat(0, 5.1, -3.6, 0, 0, 0, 9, 10.2, 8.4), c, SM); B(tri(9, 5.4), mat(0, 10.2, .6), c, SM);
    on(B, mat(0, 10.05, -3.5, 0, PI / 2, 0))(slopes(8.4, 9.8, 5.9, .1), mat(), '#2c2b2f', RF);
    for (const s of [-1, 1]) {
      B(box(), mat(s * 2.4, 13.05, .75, 0, 0, s * -.875, 7.2, .34, .5), PALE, ST); B(box(), mat(s * 4.6, 5.6, .7, 0, 0, 0, 1.3, 11.2, 1.7), d, SM);
      B(box(), mat(s * 4.6, 2.2, 1.3, 0, 0, 0, 1.6, 4.4, 1.6), d, SM); B(box(), mat(s * 4.6, 4.5, 1.6, .6, 0, 0, 1.62, .2, 1.3), PALE, ST);
      pinnacle(s * 4.6, 11.2, .8, 1.5);
    }
    B(box(), mat(0, 6.1, .72, 0, 0, 0, 8, .3, .5), PALE, ST); pinnacle(0, 15.2, .6, .8);
    // the rose window
    const Y = 8.3, rr = 1.75; B(cyl(1, 1, 40), mat(0, Y, .62, 1.57, 0, 0, rr, .06, rr), '#6f97cc', GL(.55));
    B(torus(.1), mat(0, Y, .75, 0, 0, 0, rr + .1), PALE, ST); B(torus(.06), mat(0, Y, .72, 0, 0, 0, rr * .46), '#2f2c29', ST);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * 6.283; B(box(), mat(Math.sin(a) * rr * .72, Y + Math.cos(a) * rr * .72, .7, 0, 0, -a, .07, rr * .56, .12), '#2f2c29', ST);
      B(torus(.11), mat(Math.sin(a + .262) * rr * .76, Y + Math.cos(a + .262) * rr * .76, .7, 0, 0, 0, rr * .17), '#2f2c29', ST);
    }
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * 6.283; B(box(), mat(Math.sin(a) * rr * .24, Y + Math.cos(a) * rr * .24, .7, 0, 0, -a, .055, rr * .44, .1), '#2f2c29', ST);
    }
    B(sph(10, 8), mat(0, Y, .7, 0, 0, 0, .15), PALE, ST); em('light', 0, 6.8, 3.2, ['#7fa8e8', 9, 10, .12]);
    // the door, set back inside five arches, with cold light behind it
    for (let k = 0; k < 5; k++) {
      const w = 2.3 + k * .42, z = .62 + k * .19;
      for (const s of [-1, 1]) {
        B(cyl(1, 1, 9), mat(s * (w / 2 + .1), 1.45, z, 0, 0, 0, .12, 2.9, .12), k % 2 ? c : PALE, ST);
        B(box(), mat(s * (w / 2 + .1), 2.98, z, 0, 0, 0, .34, .22, .3), PALE, ST); B(box(), mat(s * (w / 2 + .1), .14, z, 0, 0, 0, .34, .28, .3), PALE, ST);
        for (let i = 0; i < 9; i++) {
          const a = (i + .5) / 9 * PI / 3;
          B(box(), mat(s * (-w / 2 + Math.cos(a) * (w + .1)), 3.08 + Math.sin(a) * (w + .1), z, 0, 0, s * (a + PI / 2), w * .13, .24, .24), k % 2 ? c : PALE,
              ST);
        }
      }
    }
    B(ogive(2.3, 3.05, .03), mat(0, 0, .6), '#5f8fd0', GL(.5));
    const dr = (s, a) => {
      const D_ = on(B, mat(s * 1.15, 0, .7, 0, s * a, 0)); D_(leaf(2.3, 3.05), mat(0, 0, -.06, 0, 0, 0, -s, 1, 1), '#2c1e15', WD);
      for (let i = 1; i < 5; i++) D_(box(), mat(-s * i * .23, 1.75, .066, 0, 0, 0, .02, 3.4, .01), '#0d0907', DK);
      for (const y of [.55, 1.6, 2.7]) {
        D_(box(), mat(-s * .55, y, .08, 0, 0, 0, 1.05, .13, .05), '#26262a', IR);
        for (let i = 0; i < 4; i++) D_(sph(5, 4), mat(-s * (.18 + i * .25), y, .115, 0, 0, 0, .035), '#4a4a50', IR);
      }
      D_(torus(.15), mat(-s * .92, 1.55, .13, 0, 0, 0, .14), '#5a5a60', IR);
    };
    dr(-1, .04); dr(1, .62); em('light', .2, 1.7, 2.1, ['#6fa0ff', 9, 8, .2]);
    for (let i = 0; i < 5; i++) B(box(), mat(0, .1 + i * .001 + (4 - i) * .0, 1.6 + i * .001, 0, 0, 0, .001), c, ST);
    for (let i = 0; i < 4; i++) B(box(), mat(0, .06 + i * .1, 3.1 - i * .42, 0, 0, 0, 6 - i * .5, .13, .9), i % 2 ? '#6e6a63' : '#767169', ST);
    // saints in their niches, one of them without a head
    for (const s of [-1, 1]) {
      const x = s * 3.05; B(ogive(.95, 1.6, .05), mat(x, 1.9, .62), '#23211f', ST); B(box(), mat(x, 1.8, .85, 0, 0, 0, 1.1, .2, .6), PALE, ST);
      B(loft([[0, .25, .2], [.6, .2, .16], [1.05, .23, .15], [1.28, .1, .09], [1.33, .05, .05]], 11), mat(x, 1.9, .9), PALE, ST);
      if (s < 0) B(sph(10, 8), mat(x, 3.36, .92, 0, 0, 0, .13, .16, .14), PALE, ST); B(box(), mat(x, 2.75, 1.08, .3, 0, 0, .3, .1, .1), PALE, ST);
      B(cone(6), mat(x, 4.45, .8, 0, 0, 0, .55, .7, .4), d, ST);
    }
    // the bell tower
    const T = on(B, mat(-13.4, 0, -2.6)); T(box(), mat(0, 9, 0, 0, 0, 0, 5, 18, 5), c, SM); T(box(), mat(0, 1, 0, 0, 0, 0, 5.6, 2, 5.6), d, SM);
    for (const y of [6.4, 12, 17.9]) T(box(), mat(0, y, 0, 0, 0, 0, 5.4, .32, 5.4), PALE, ST);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      T(box(), mat(a * 2.5, 9, b * 2.5, 0, 0, 0, 1, 18, 1), d, SM);
      if (!(a > 0 && b > 0)) on(T, mat())(cone(4), mat(a * 2.4, 20.2, b * 2.4, 0, .785, 0, .8, 3.4, .8), d,
          ST); else T(rock(2), mat(a * 2.4, 18.3, b * 2.4, 0, 0, 0, .7), d, ST);
    }
    T(cone(4), mat(0, 21.2, 0, 0, .785, 0, 3.2, 6.4, 3.2), '#2c2b2f', RF);
    for (const [ry, z] of [[0, 2.52], [PI / 2, 2.52]]) {
      const Q = on(T, mat(0, 0, 0, 0, ry, 0));
      for (const x of [-1, 1]) {
        Q(ogive(1.15, 2.7, .06), mat(x, 13, z), '#040507', DK);
        for (let i = 0; i < 6; i++) Q(box(), mat(x, 13.3 + i * .42, z + .08, .6, 0, 0, 1.1, .05, .3), '#2b241e', WD);
      }
      Q(ogive(.8, 1.7, .06), mat(0, 8, z), '#040507', DK); Q(cyl(1, 1, 24), mat(0, 4.7, z + .05, 1.57, 0, 0, .8, .1, .8), '#b0a88f', ST);
      Q(torus(.08), mat(0, 4.7, z + .12, 0, 0, 0, .82), '#8a6a34', BR);
      for (let i = 0; i < 12; i++) Q(box(), mat(Math.sin(i * .5236) * .64, 4.7 + Math.cos(i * .5236) * .64, z + .12, 0, 0, -i * .5236, .045, .16, .02),
          '#17130f', DK);
      beam(Q, 0, 4.7, .2, 5.2, .05, z + .13, .02, '#17130f'); beam(Q, 0, 4.7, -.35, 4.95, .06, z + .13, .02, '#17130f');
    }
  },
  gatehouse(A, p) {
    p.em = [];
    for (const s of [-1, 1]) {
      const T = on(A, mat(s * 3.3, 0, 0)); T(box(), mat(0, 3.2, 0, 0, 0, 0, 2.8, 6.4, 2.8), '#6a655e', SM);
      T(box(), mat(0, 6.5, 0, 0, 0, 0, 3.2, .35, 3.2), PALE, ST);
      for (let k = 0; k < 4; k++) crenels(on(T, mat(0, 0, 0, 0, k * PI / 2, 0)), -1.6, 1.6, 6.65, 1.4, .35, '#6a655e');
      T(box(), mat(0, 3.7, 1.42, 0, 0, 0, .16, 1.3, .05), '#050506', DK); T(box(), mat(-1.42, 3.7, 0, 0, 0, 0, .05, 1.3, .16), '#050506', DK);
      T(box(), mat(0, 3.7, -1.42, 0, 0, 0, .16, 1.3, .05), '#050506', DK);
      p.em.push({ k: 'flame', x: s * 1.75, y: 2.25, z: -1.55, a: 1 }, { k: 'light', x: s * 1.6, y: 2.4, z: -2, a: ['#ff8f3c', 16, 9, 1] });
      A(cyl(1.2, .8, 8), mat(s * 1.75, 2.05, -1.52, -.25, 0, 0, .05, .4, .05), OAK, WD);
    }
    A(box(), mat(0, 4.6, 0, 0, 0, 0, 4, 1.9, 2.2), '#6a655e', SM); crenels(A, -1.9, 1.9, 5.55, -.95, .35, '#6a655e');
    crenels(A, -1.9, 1.9, 5.55, .95, .35, '#6a655e');
    for (let i = 0; i < 9; i++) A(cyl(1, 1, 6), mat(-1.7 + i * .425, 1.85, -.3, 0, 0, 0, .045, 3.7, .045), '#2a2a2e', IR);
    for (let i = 0; i < 7; i++) A(box(), mat(0, .4 + i * .52, -.3, 0, 0, 0, 3.8, .07, .05), '#2a2a2e', IR);
    A(box(), mat(0, 1.9, .5, 0, 0, 0, 3.8, 3.8, .2), '#2c1e15', WD);
  },
  townwall(A, p) {
    const n = p.len, v = p.v % 5; A(box(), mat(0, 1.6, 0, 0, 0, 0, n, 3.2, 1.1), '#625d56', SM); A(box(), mat(0, 3.25, 0, 0, 0, 0, n, .2, 1.35), PALE, ST);
    crenels(A, -n / 2, n / 2, 3.3, .42, .35, '#625d56'); A(box(), mat(v - 2, .7, -.6, 0, 0, 0, .6, 1.4, .5), '#55504a', SM);
  },
  yardwall(A, p) {
    const n = p.len; A(box(), mat(0, .42, 0, 0, 0, 0, n, .84, .42), '#605c55', SM); A(box(), mat(0, .87, 0, 0, 0, 0, n, .12, .54), PALE, ST);
    for (let i = 0; i < n * 3; i++) A(cone(4), mat(-n / 2 + .17 + i / 3, 1.36 + (i % 7 === 3 ? -.12 : 0), 0, 0, 0, (i % 5 - 2) * .03, .035, .9, .035),
        '#1f1f23', IR);
    A(box(), mat(0, 1.45, 0, 0, 0, 0, n, .035, .035), '#1f1f23', IR);
  },
  lychgate(A, p) {
    for (const x of [-1.75, 1.75]) {
      A(box(), mat(x, .35, 0, 0, 0, 0, .6, .7, 2.5), STONE, SM);
      for (const z of [-1, 1]) {
        A(box(), mat(x, 1.6, z, 0, 0, 0, .22, 2, .22), TIMBER, WD); A(box(), mat(x * .8, 2.25, z, 0, 0, Math.sign(x) * .8, .9, .13, .13), TIMBER, WD);
      }
    }
    for (const z of [-1, 1]) A(box(), mat(0, 2.6, z, 0, 0, 0, 4.2, .22, .22), TIMBER, WD);
    on(A, mat(0, 2.5, 0))(slopes(4.8, 3.6, 1.9, .16), mat(), '#3a3632', RF); p.em = [{ k: 'light', x: 0, y: 2.0, z: 0, a: ['#ff9c48', 11, 7, .3] }];
    A(box(), mat(0, 2.1, 0, 0, 0, 0, .15, .22, .15), '#ffc06a', GL(3)); A(cone(4), mat(0, 2.28, 0, 0, .785, 0, .16, .13, .16), '#1d1d20', IR);
    A(box(), mat(0, 2.45, 0, 0, 0, 0, .02, .3, .02), '#1d1d20', IR);
  },
  mausoleum(A, p) {
    A(box(), mat(0, .15, 0, 0, 0, 0, 3, .3, 3), PALE, ST); A(box(), mat(0, 1.4, -.15, 0, 0, 0, 2.5, 2.3, 2.4), '#6d6962', SM);
    on(A, mat(0, 2.5, -.1, 0, PI / 2, 0))(slopes(2.9, 3, 1.2, .02), mat(), '#5d5953', ST); A(tri(2.8, 1.1), mat(0, 2.5, 1.2), PALE, ST);
    for (const s of [-1, 1]) {
      A(cyl(.9, 1, 12), mat(s * 1.0, 1.35, 1.2, 0, 0, 0, .17, 2.2, .17), PALE, ST); A(box(), mat(s * 1.0, 2.45, 1.2, 0, 0, 0, .48, .16, .48), PALE, ST);
    }
    A(ogive(1.05, 1.25, .05), mat(0, .3, 1.06), '#050506', DK);
    for (const s of [-1, 1]) on(A, mat(s * .52, .3, 1.1, 0, s * (s > 0 ? 1.0 : .1), 0))(box(), mat(-s * .26, .85, 0, 0, 0, 0, .5, 1.7, .07), '#3a4640', IR);
    A(sph(9, 7), mat(0, 2.85, 1.26, 0, 0, 0, .15, .17, .1), '#a49a82', BN);
  },
  stall(A, p) {
    const c = ['#6a2a22', '#3a4a3a', '#7a6230', '#33425a'][p.v % 4];
    for (const x of [-1, 1]) for (const z of [-.55, .55]) A(box(), mat(x * 1.05, z > 0 ? 1 : 1.18, z, 0, 0, 0, .09, z > 0 ? 2 : 2.36, .09), TIMBER, WD);
    for (let i = 0; i < 7; i++) A(box(), mat(-1.05 + i * .35, 2.17, .08, .22, 0, 0, .35, .035, 1.75), i % 2 ? c : '#a89c80', CL);
    for (let i = 0; i < 7; i++) A(box(), mat(-1.05 + i * .35, 1.86, .94, 0, 0, 0, .33, .24 + (i % 3) * .07, .02), i % 2 ? c : '#a89c80', CL);
    A(box(), mat(0, .8, .1, 0, 0, 0, 2.2, .08, 1), OAK, WD); A(box(), mat(0, .4, .5, 0, 0, 0, 2.1, .75, .05), '#4a3826', WD);
    for (let i = 0; i < 3; i++) {
      const x = -.7 + i * .7; A(box(), mat(x, .95, .15, 0, .1 * i, 0, .56, .24, .6), '#5a4630', WD);
      if ((p.v + i) % 3) for (let k = 0; k < 9; k++) A(sph(7, 5), mat(x - .17 + (k % 3) * .17, 1.08, -.03 + Math.floor(k / 3) * .17, 0, 0, 0, .085),
          ['#8a3a22', '#7a6a2a', '#4a5a2a'][(p.v + i) % 3], ST);
    }
  },
  board(A, p) {
    for (const s of [-1, 1]) A(box(), mat(s * .75, 1.05, 0, 0, 0, 0, .12, 2.1, .12), TIMBER, WD); A(box(), mat(0, 1.35, 0, 0, 0, 0, 1.5, 1.1, .07), OAK, WD);
    on(A, mat(0, 2.0, 0))(slopes(1.9, .8, .35, .02), mat(), '#3a3632', RF);
    for (let i = 0; i < 7; i++) A(box(), mat(-.55 + (i % 4) * .36, 1.62 - Math.floor(i / 4) * .5, .05, 0, 0, (i * 7 % 5 - 2) * .06, .27, .36, .01), i % 3
        ? '#b8aa86' : '#a08e68', CL);
  },
  barricade(A, p) {
    const n = p.len || 3;
    for (let i = 0; i < n * 2.2; i++) {
      const x = -n / 2 + .25 + i * .455; A(cyl(.1, 1, 6), mat(x, .75, .25 + (i % 2) * .15, .75, (i % 3 - 1) * .2, 0, .085, 2.1, .085), OAK, WD);
    }
    A(cyl(1, 1, 7), mat(0, .55, 0, 0, 0, 1.57, .1, n, .1), TIMBER, WD);
    for (let i = 0; i < n; i++) {
      const x = -n / 2 + .5 + i; A(box(), mat(x, .35 + (i % 2) * .1, -.45, .1 * i, .3 * i, .12, .85, .7, .6), '#56432f', WD); if (i % 2) barrel(A, x, -.9, .9);
    }
  },
  chair(A) {
    const c = '#4b3522'; A(box(), mat(0, .45, 0, 0, 0, 0, .5, .06, .48), c, WD);
    for (const a of [-1, 1]) for (const b of [-1, 1]) A(box(), mat(a * .21, b < 0 ? .55 : .23, b * .2, 0, 0, 0, .05, b < 0 ? 1.1 : .46, .05), c, WD);
    for (const y of [.72, .95]) A(box(), mat(0, y, -.21, 0, 0, 0, .44, .12, .03), c, WD);
  },
  pyre(A, p) {
    for (let l = 0; l < 4; l++) for (let i = 0; i < 5; i++) A(cyl(1, 1, 7), l % 2 ? mat(-.8 + i * .4, .12 + l * .2, 0, 1.57, 0, 0, .1, 2 - l * .12, .1)
        : mat(0, .12 + l * .2, -.8 + i * .4, 0, 0, 1.57, .1, 2 - l * .12, .1), (i + l) % 3 ? '#17120f' : '#2a1c14', WD);
    for (let i = 0; i < 16; i++) A(rock(i % 5), mat(Math.sin(i * 2.4) * (.2 + i * .045), .78, Math.cos(i * 2.4) * (.2 + i * .045), i, i, 0, .11), i % 3
        ? '#ff5a18' : '#1a0e0a', GL(i % 3 ? 1.8 : .2));
    for (let i = 0; i < 5; i++) A(cyl(.8, .8, 5), mat(Math.sin(i * 2) * .5, .9, Math.cos(i * 1.7) * .5, 1.4, i * 1.3, 0, .025, .42, .025), '#8a7d62', BN);
    p.em = [{ k: 'flame', x: 0, y: .85, z: 0, a: 2.6 }, ...[0, 1, 2, 3, 4].map(i => ({
      k: 'flame', x: Math.sin(i * 1.257) * .5, y: .8, z: Math.cos(i * 1.257) * .5, a: 1.7
    })), { k: 'smoke', x: 0, y: 1.6, z: 0 }, { k: 'light', x: 0, y: 1.5, z: 0, a: ['#ff7a2a', 26, 11, 1] }];
  },
  bank(A, p) { const n = p.len; A(box(), mat(0, -.18, 0, 0, 0, 0, .5, .62, n), '#5a564f', SM); A(box(), mat(0, .16, 0, 0, 0, 0, .62, .13, n), PALE, ST); },
  bridge(A, p) {
    const L = p.len;
    for (const s of [-1, 1]) {
      A(box(), mat(0, .12, s * 1.85, 0, 0, 0, L, .9, .45), '#645f57', SM); A(box(), mat(0, .75, s * 1.85, 0, 0, 0, L, .5, .36), '#645f57', SM);
      A(box(), mat(0, 1.04, s * 1.85, 0, 0, 0, L + .2, .13, .52), PALE, ST);
      for (const x of [-L / 2, L / 2]) {
        A(box(), mat(x, .7, s * 1.85, 0, 0, 0, .7, 1.6, .7), '#645f57', SM); A(cone(4), mat(x, 1.75, s * 1.85, 0, .785, 0, .55, .5, .55), PALE, ST);
      }
      A(ogive(2.2, .001, .02), mat(0, -.35, s * 2.09 - (s < 0 ? .02 : 0), 0, 0, 0, 1, .32, 1), '#050608', DK);
    }
  },
  /** Where the river comes in under the wall. A child drowned here. People still leave things. */
  rivergate(A, p) {
    const L = p.len; A(box(), mat(0, 3.1, 0, 0, 0, 0, L, 2, 1.6), '#5c5750', SM); crenels(A, -L / 2, L / 2, 4.1, .6, .35, '#5c5750');
    for (const s of [-1, 1]) {
      A(box(), mat(s * L / 2, 2.4, 0, 0, 0, 0, 1.3, 5, 2.2), '#5c5750', SM); A(cone(4), mat(s * L / 2, 5.6, 0, 0, .785, 0, 1.1, 1.4, 1.1), '#34312f', RF);
    }
    for (let i = 0; i < L * 2.4; i++) A(cyl(1, 1, 6), mat(-L / 2 + .5 + i * .415, .9, .3, 0, 0, 0, .05, 2.6, .05), '#2a2624', IR);
    for (const y of [.5, 1.4]) A(box(), mat(0, y, .3, 0, 0, 0, L, .08, .06), '#2a2624', IR);
  },
  shrine(A, p) {
    A(box(), mat(0, .3, 0, 0, 0, 0, .9, .6, .7), STONE, SM); A(box(), mat(0, 1.15, -.18, 0, 0, 0, .8, 1.2, .3), STONE, SM);
    A(tri(1.1, .55), mat(0, 1.75, 0), PALE, ST); A(ogive(.44, .45, .03), mat(0, .72, -.02), '#1b1a19', ST);
    A(loft([[0, .1, .08], [.22, .07, .06], [.33, .03, .03]], 9), mat(0, .72, .06), PALE, ST); A(sph(7, 6), mat(0, 1.1, .06, 0, 0, 0, .055), PALE, ST);
    for (let i = 0; i < 6; i++) {
      const x = -.33 + i * .13; A(cyl(1, 1.1, 6), mat(x, .66, .2 + (i % 2) * .07, 0, 0, 0, .025, .1 + (i % 3) * .04, .025), '#cfc3a0', [0, .5, .3, 0]);
      A(cone(5), mat(x, .75 + (i % 3) * .02, .2 + (i % 2) * .07, 0, 0, 0, .01, .05, .01), '#ffcf7a', GL(6));
    }
    for (const x of [-.1, .08]) A(loft([[0, .04, .08], [.05, .038, .07], [.1, .03, .035, 0, -.03]], 8), mat(x, 0, .6), '#5a3a28', CL);
    p.em = [{ k: 'light', x: 0, y: 1.1, z: .5, a: ['#ffb060', 7, 5, .5] }];
  },
  /** Rank grass, dead stalks and dock, wherever nobody has the heart to weed. */
  weeds(A, p) {
    const r = seeded(p);
    for (let i = 0; i < 9; i++) {
      const h = r(.14, .5), a = r(0, 6.28);
      A(cone(3), mat(r(-.38, .38), h / 2, r(-.38, .38), Math.sin(a) * .3, a, Math.cos(a) * .3, .035, h, .035),
          ['#3c4524', '#4a4a28', '#5a4a2c', '#2f3a22'][i % 4], CL);
    }
    if (p.v > 7) for (let i = 0; i < 3; i++) A(rock(i), mat(r(-.4, .4), .04, r(-.4, .4), i, i, 0, r(.06, .15)), '#4c4842', ST);
  },
  spade(A) {
    on(A, mat(0, 0, 0, .12, 0, .1))(cyl(1, 1, 6), mat(0, .75, 0, 0, 0, 0, .022, 1.2, .022), OAK, WD);
    on(A, mat(0, 0, 0, .12, 0, .1))(box(), mat(0, .12, 0, 0, 0, 0, .22, .3, .025), '#66686e', IR);
    on(A, mat(0, 0, 0, .12, 0, .1))(box(), mat(0, 1.35, 0, 0, 0, 0, .2, .04, .04), OAK, WD);
    for (let i = 0; i < 12; i++) A(rock(i % 5), mat(.7 + Math.sin(i * 2.4) * .3, .1 + (i < 5 ? .12 : 0), Math.cos(i * 2.4) * .45, i, i, 0, .2), '#33291f', ST);
  },
};

export function layout(Map2, RNG, C) {
  const { ROCK, FLOOR, WATER } = C, S = 76, X = 36, m = new Map2(S, S), r = new RNG(77); m.id = 'town'; m.c.fill(FLOOR);
  for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) {
    const e = Math.min(x, z, S - 1 - z); if (e < 4 + Math.sin(x * .6) + Math.sin(z * .7) || x > 70) m.set(x, z, ROCK);
    if (x > 64 && x < 70) m.set(x, z, z > 35 && z < 40 ? FLOOR : WATER); if (z > 66) m.set(x, z, ROCK);
      const w = x < X ? 42.5 + Math.sin(x * .3) * .6 : 38 + Math.sin(x * .25) * .4;
      const road = (Math.abs(x - X + .5 - Math.sin(z * .16) * .6) < 2.1 && z > 13 && z < 63) || (Math.abs(z - w) < 1.9 && x > 5)
          || Math.hypot(x - X, z - 38) < 8.2 || (z > 13 && z < 18 && Math.abs(x - X) < 5) || (z > 33 && z < 37 && x > 42)
          || (z > 33 && z < 42 && x > 22 && x < 30);
      m.ft[m.i(x, z)] = road ? 1 : 0;
    }
  for (let z = 0; z < S; z++) for (let x = 65; x < 70; x++) if (m.g(x, z) === WATER) m.block[m.i(x, z)] = 1;
  const put = (k, x, z, w, d, o = {}) => {
    const c = []; for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) c.push([x + a, z + b]);
    const p = m.add(k, x, z, { cells: c, block: true, w, d, v: r.i(0, 9), ...o }); p.x = x + w / 2; p.z = z + d / 2; return p;
  };
  const A = put('abbey', 20, 4, 32, 9); A.x = X; A.z = 12.6; m.add('abbeydoor', X, 14, { block: false }); m.props.at(-1).x = X; m.exit = [X, 16];
  // the churchyard
  for (const [a, b] of [[22, 33], [39, 50]]) { put('yardwall', a, 24, b - a, 1, { len: b - a }); }
  for (const x of [21, 50]) { const p = put('yardwall', x, 14, 1, 10, { len: 10, rot: PI / 2 }); p.x = x + .5; }
  { const p = m.add('lychgate', X, 24, { cells: [[33, 23], [33, 24], [33, 25], [38, 23], [38, 24], [38, 25]], block: true }); p.x = X; p.z = 24.5; }
  put('mausoleum', 45, 16, 3, 3);
  for (const z of [17, 19, 21, 23]) for (let x = 23; x < 49; x += 2) {
    if (Math.abs(x - X + .5) < 4 || (x > 42 && z < 21) || r.chance(.12)) continue; if (z > 22 && r.chance(.5)) continue;
    if (r.chance(.16)) m.add('graveopen', x, z, { block: false }); else m.add('gravestone', x, z, { rot: r.f(-.13, .13), v: r.i(0, 9), block: true });
  }
  m.add('spade', 32, 22, { block: false, rot: .4 });
  // shops, all with their fronts where they can be seen
  put('school', 22, 27, 6, 6, { face: 'e' }); put('forge', 17, 34, 6, 6, { face: 'e' }); put('inn', 44, 27, 12, 7, { face: 's' });
  put('infirmary', 57, 27, 7, 6, { face: 's' }); put('mill', 57, 43, 6, 6, { face: 's' });
  for (const c of [[23, 35], [23, 36], [23, 37], [23, 38], [24, 35], [24, 36], [23, 34]]) m.block[m.i(...c)] = 1;
  put('house', 9, 35, 5, 5, { face: 's', st: 2, dark: 1, v: 6 }); put('ruin', 9, 47, 6, 5); put('house', 18, 47, 6, 5, { face: 'e', v: 1, gable: 'front' });
  put('house', 27, 48, 5, 5, { face: 'e', st: 2, v: 4, lamp: 1, gable: 'front' }); put('house', 25, 56, 6, 6, { face: 'e', st: 2, v: 3 });
  put('house', 41, 47, 6, 5, { face: 's', st: 2, v: 2 }); put('house', 50, 44, 5, 5, { face: 's', v: 5, dark: 1 });
  put('house', 42, 56, 6, 5, { face: 's', st: 2, v: 7, dark: 1 }); put('house', 51, 54, 6, 5, { face: 's', v: 0, gable: 'front' });
  put('house', 9, 26, 6, 5, { face: 's', v: 8, gable: 'front' }); put('house', 14, 56, 6, 5, { face: 'e', v: 9, dark: 1, st: 2 });
  // walls, water and the ways out, all of them shut
  put('gatehouse', 31, 63, 10, 3);
  for (let x = 4; x < 64; x += 5) if (x + 5 <= 31 || x >= 41) put('townwall', x, 64, Math.min(5, 31 - x > 0 ? 31 - x : 5), 1,
      { len: Math.min(5, 31 - x > 0 ? 31 - x : 5) });
  { const p = put('bank', 64, 13, 1, 23, { len: 23, block: false }); p.x = 64.9; const q = put('bank', 64, 40, 1, 24, { len: 24, block: false }); q.x = 64.9; }
  {
    const p = put('bridge', 64, 36, 6, 4, { len: 6.2, block: false }); p.x = 67.4;
    for (let x = 64; x < 70; x++) { m.block[m.i(x, 35)] = m.block[m.i(x, 40)] = 1; } const b = put('barricade', 67, 36, 1, 4, { len: 3.4, rot: PI / 2 });
    b.x = 67.6;
  }
  { const p = put('barricade', 7, 40, 1, 5, { len: 5, rot: PI / 2 }); p.x = 7.8; } { const p = put('rivergate', 64, 13, 6, 1, { len: 6 }); p.x = 67.5; }
  m.add('shrine', 62, 21, { block: true, rot: PI / 2 });
  m.add('well', X, 38, { cells: [[35, 37], [36, 37], [35, 38], [36, 38]] }); m.props.at(-1).x = X; m.props.at(-1).z = 38; m.add('lantern', 41, 33);
  put('stall', 40, 43, 2, 1); put('stall', 29, 45, 2, 1); put('stall', 43, 40, 2, 1); m.add('board', 40, 29, { block: true, rot: .3 });
  put('pyre', 35, 57, 2, 2); m.add('chair', 45, 35, { block: true, rot: .5 });
  for (const [x, z] of [[33, 28], [39, 26], [30, 34], [42, 36], [32, 46], [39, 53], [33, 60], [24, 44], [16, 41], [57, 36], [62, 41], [33, 18],
      [39, 18]]) if (m.walk(x, z)) m.add('lamppost', x, z, { block: true });
  for (const [x, z, k] of [[26, 40, 'barrel'], [26, 41, 'crate'], [43, 43, 'crate'], [43, 44, 'barrel'], [55, 36, 'crate'], [30, 25, 'cart'], [24, 53, 'cart'],
      [49, 41, 'cart'], [39, 60, 'crate'], [39, 61, 'barrel'], [32, 61, 'barrel'], [15, 44, 'woodpile'], [56, 50, 'crate'], [58, 19, 'cart'],
      [55, 26, 'woodpile'], [14, 21, 'woodpile']]) if (m.walk(x, z)) m.add(k, x, z, { rot: r.f(0, 6.28), v: r.i(0, 9), static: 1, block: true });
  m.add('innbed', 50, 34, { block: false }); m.props.at(-1).x = 50; m.props.at(-1).z = 34;
  for (let z = 1; z < S - 1; z++) for (let x = 1; x < S - 1; x++) if (!m.c[m.i(x, z)] && !m.block[m.i(x, z)] && z > 2 && r.chance(.2)) m.add('tree', x, z,
      { v: r.i(0, 9), rot: r.f(0, 6.28), s: r.f(.9, 1.6) });
  for (const [x, z] of [[24, 22], [48, 23], [18, 30], [33, 54], [58, 22], [55, 21], [60, 52], [47, 53], [22, 54], [15, 32], [52, 50], [61, 57], [10, 59],
      [59, 15], [55, 17], [61, 18], [53, 23], [12, 20], [16, 24], [9, 22],
      [19, 17]]) if (m.walk(x, z)) m.add('tree', x, z, { v: r.i(2, 7), rot: r.f(0, 6), s: r.f(.9, 1.3) });
  // the west wall, and the gate that the Carrow road came in by
  { const g = put('gatehouse', 4, 37, 3, 10, { rot: -PI / 2 }); g.x = 5.2; g.z = 42.5; }
  for (const [a, n] of [[14, 5], [19, 5], [24, 5], [29, 4], [33, 4], [48, 5], [53, 5], [58, 6]]) {
    const p = put('townwall', 4, a, 1, n, { len: n, rot: -PI / 2 }); p.x = 4.6;
  }
  for (let i = 0, n = 0; i < 4000 && n < 330; i++) {
    const x = r.i(6, 63), z = r.i(14, 62), q = m.i(x, z); if (m.c[q] !== FLOOR || m.block[q] || m.ft[q]) continue;
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => m.block[m.i(x + a, z + b)]); if (!edge && r.chance(.72)) continue;
    m.add('weeds', x, z, { v: r.i(0, 9), block: false }); n++;
  }
  m.rooms = [{ x: 0, z: 0, w: S, h: S, cx: X, cz: 38, id: 0, type: 'start' }]; m.start = [36, 44];
  m.npcs = [{ id: 'odile', x: 38.6, z: 37 }, { id: 'edda', x: 31.4, z: 26 }, { id: 'bastien', x: 26.4, z: 37.6 }, { id: 'anselm', x: 59.4, z: 34.4 },
      { id: 'perpetua', x: 30, z: 30.6 }, { id: 'brannoc', x: 46.3, z: 35.7 }, { id: 'joss', x: 52.4, z: 35.2, rot: .4 }, { id: 'wren', x: 33, z: 51.4 },
      { id: 'isaude', x: 61.4, z: 35, if: 'isaudeTown' }, { id: 'corvin', x: 30, z: 33, if: 'corvinTown' }, { id: 'jem', x: 33, z: 41, if: 'jem' },
      { id: 'hob', x: 38.5, z: 61.6, rot: 2.6 }, { id: 'dorrit', x: 34.2, z: 59.6, rot: 1 }, { id: 'nan', x: 61.2, z: 23.2, rot: 2.4 },
      { id: 'pell', x: 45.6, z: 42.4 }];
  return m;
}

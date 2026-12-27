// Sculpted heads: skull, features, eyes, hair and beards. Head space: the chin is at y 0, the crown near .24, and the face looks along +z.
import { clamp, lerp, smooth, hypot3 } from './util.js';
import { smin, smax, ell, cap, lines, grad, sculpt, sheet, tube, geo } from './sculpt.js';

export const rng = s => () => { s = Math.imul(s ^ s >>> 15, 1 | s); s = s + Math.imul(s ^ s >>> 7, 61 | s) ^ s; return ((s ^ s >>> 14) >>> 0) / 4294967296; };
const g = (v, s) => Math.exp(-(v / s) * (v / s)), memo = new Map();
const keep = (k, f) => { if (!memo.has(k)) { if (memo.size > 140) memo.delete(memo.keys().next().value); memo.set(k, f()); } return memo.get(k); };
/** Faces that belong to particular companions. */
export const FACES = {
  Wren: { nose: -1.2, cheek: .6, eye: .4, iris: [.05, .11, .05] }, Isaude: { jaw: -1.1, nose: -.6, brow: -1, age: .25, lips: .7, iris: [.12, .06, .03] },
    Corvin: { jaw: -.4, nose: .9, cheek: .5, stubble: .35, brow: 0, iris: [.05, .08, .14] },
    Brannoc: { age: 1.1, scar: 1, broken: 1, brow: .9, jaw: .55, nose: .5, cheek: .4, stubble: .3 }
};
/** The numbers behind a face. Companions can override any of them with `look.face`. */
export function faceOf(o) {
  const f = o.sex === 'f' || !!o.child,
    R = {
      elf: { jaw: -1, cheek: 1.6, nose: -.7, brow: -.5, neck: -.5, slant: .34, eye: .25 }, halfelf: { jaw: -.4, cheek: .8, nose: -.3, slant: .16 },
        dwarf: { jaw: 1.5, brow: 1.5, nose: 2.6, neck: 1.6, cheek: 1, age: .5 },
        gnome: { nose: 3, brow: .3, cheek: 1.4, jaw: -.7, age: .5, slant: -.12, eye: .5 }, halfling: { cheek: 2.2, jaw: -.2, nose: .7, eye: .5, puff: 1 }
    }[o.race] || {};
  const q = rng(o.seed || 7), n = k => o.vary ? (q() * 2 - 1) * k : 0, V = { jaw: n(.6), nose: n(.6), cheek: n(.35), brow: n(.45), lips: n(.4) };
  const B = {
    f, boy: !!o.boy, jaw: f ? -1.5 : .25, brow: f ? -1.4 : .35, nose: f ? -1.9 : .15, cheek: f ? .3 : .15, lips: f ? 1.5 : 0, neck: f ? -1.1 : .35, ear: 0,
      slant: 0, puff: 0, eye: f ? .5 : 0, age: f ? 0 : .3, scar: 0, stubble: f ? 0 : .6, broken: 0,
      ...Object.fromEntries(Object.entries(R).map(([k, v]) => [k, v * (f && k !== 'slant' && k !== 'puff' ? .62 : 1)])),
  };
  if (o.race === 'elf') { B.stubble = 0; B.age = 0; } if (o.race === 'halfelf') B.stubble *= .5; if (o.race === 'halfling') { B.stubble = 0; B.age *= .4; }
  for (const k in V) B[k] += V[k];
  if (o.vary) {
    B.iris = [[.085, .07, .05], [.05, .08, .13], [.06, .1, .05], [.12, .065, .03]][q() * 4 | 0];
    if (!f) B.stubble = ['elf', 'halfling'].includes(o.race) ? 0 : q() * .7;
  }
  const st = parseInt((o.hair || '#3a2618').slice(1, 3), 16) > 0x90 ? .35 : 1.25; if (o.beard) B.stubble = st;
  return { ...B, ...o.face, ...(o.beard ? { stubble: st } : {}) };
}
const EYE = [.0308, .1175, .0665];
function field(F) {
  const j = F.jaw, br = F.brow, no = F.nose, er = F.ear, nk = F.neck, ag = F.age, er2 = 1 + er * .1;
  return (X, y, z) => {
    const sl = F.f ? clamp((.125 - y) / .1, 0, 1) * clamp((y + .03) / .03, 0, 1) : 0, x = Math.abs(X) * (1 + sl * sl * .16 + (F.f ? .035 : 0));
    let d = ell(x, y, z, 0, .152, -.02, .0745, .087, .093); d = smin(d, ell(x, y, z, 0, .16, .024, .061, .06, .056), .03);
    if (z > -.075 && y > -.05 && y < .2) {
      d = smin(d, ell(x, y, z, 0, .086, .02, .0585 + j * .003, .08, .06), .03);
      d = smin(d, cap(x, y, z, .0485 + j * .0055, .048 - j * .002, -.004, .017 + j * .005, .014, .054, .0165, .0165), .026);
      d = smin(d, ell(x, y, z, .036 + j * .001, .064, .036, .021 + j * .001, .03, .029), .02);
      d = smin(d, ell(x, y, z, 0, .0135, .0655 + j * .002, .02 + j * .006, .0155, .0155), .014);
      d = smin(d, ell(x, y, z, .0435, .0925, .05, .016, .011, .015 + F.cheek * .003), .028);
      d = smin(d, cap(x, y, z, .008, .1335, .0835 + br * .002, .046, .1375, .0625, .0085 + br * .002, .0075), .013);
      if (F.puff) d = smin(d, ell(x, y, z, .038, .073, .047, .02, .021, .021), .02);
      if (F.gaunt) { d = smax(d, -ell(x, y, z, .068, .07, .042, .022, .025, .028), .014); d = smax(d, -ell(x, y, z, .031, .117, .099, .02, .015, .021), .008); }
      if (z > .02) {
        d = smax(d, -ell(x, y, z, .0305, .1165, .094, .0205, .0125, .0185), .012); 
        d = smin(d, cap(x, y, z, 0, .127, .082, 0, .086, .1035 + no * .003, .0062 + no * .0008, .0082 + no * .001), .0105);
        if (F.broken) d = smin(d, ell(X, y, z, .003, .109, .097, .006, .0075, .005), .005);
        d = smin(d, ell(x, y, z, 0, .0825 - no * .001, .1045 + no * .003, .0098 + no * .0012, .0088, .0098), .006);
        d = smin(d, ell(x, y, z, .0118 + no * .0012, .0798, .0925, .0068 + no * .0008, .0072, .0095), .005);
        d = smax(d, -ell(x, y, z, .006, .0738, .0995, .0034, .003, .0052), .003);
        d = smin(d, ell(x, y, z, 0, .054, .066, .0275, .0235, .022), .02); const lp = .0036 + F.lips * .0016;
        d = smin(d, ell(x, y, z, 0, .0585 - x * .1, .0868 - x * x * 14, .0215, lp, .0062), .0035);
        d = smin(d, ell(x, y, z, 0, .0475 + x * .06, .0852 - x * x * 14, .018, lp + .0013, .0066), .004);
        d = smax(d, -ell(x, y, z, 0, .0533 + (F.f ? x * x * 2 : -x * x * 2), .0945 - x * x * 12, .0225, .0011, .0085), .0022);
        if (ag > 0) {
          d = smax(d, -cap(x, y, z, .0165, .0815, .0945, .0305, .054, .0795, .0014 * ag + .0004), .008);
          d = smax(d, -cap(x, y, z, .0135, .1035, .089, .034, .0985, .078, .001 * ag), .006);
          if (ag > .5) {
            for (const q of [.166, .179]) d = smax(d, -cap(x, y, z, 0, q, .0835 - (q - .166) * .35, .032, q + .003, .073 - (q - .166) * .35, .0007 * ag), .005);
            d = smax(d, -cap(x, y, z, .0045, .138, .094, .006, .152, .091, .0008 * ag), .004);
          }
        }
        // eyelids: a shell round the eyeball with a slit cut in it
          const ex = EYE[0], ey = EYE[1], ez = EYE[2], op = .0034 + F.eye * .005 - ag * .0004; let L = hypot3(x - ex, y - ey, z - ez) - .0139;
          L = smax(L, -ell(x, y, z, ex, ey - .0011 + (x - ex) * (.1 + F.slant), ez + .013, .0116, op, .012), .0014); d = smin(d, L, .0045);
          d = smax(d, -(hypot3(x - ex, y - ey, z - ez) - .0122), .0008);
        }
      if (x > .055 && z < .035) { // ears
          const s = er * .032, ty = (y - .108) / (1 + er * .75),
              q = ell(x + (er ? -Math.max(0, y - .115) * er * .32 : 0), ty * er2 + .108, z, .0765, .108 + s * .1, -.012 - Math.max(0, y - .12) * er * .5, .0075, .031, .0185 - er * .002);
          d = smin(d, smax(q, -ell(x, y, z, .086, .112 + s * .3, -.006, .0075, .0185 + s * .4, .0095), .004), .005);
        }
    }
    if (y < .11) {
      const w = nk * .005; let n = cap(x, y, z, 0, .04, -.03, 0, -.16, -.034, .05 + w, .0565 + w);
      n = smin(n, cap(x, y, z, .053, .055, -.028, .012, -.105, .017, .0085 + w * .5, .0095), .016);
      if (!F.f) n = smin(n, ell(x, y, z, 0, -.024, .0215, .008, .011, .0085), .008);
      n = smin(n, cap(x, y, z, .02, -.01, -.06, .075, -.14, -.045, .02 + w, .03 + w), .03); d = smin(d, n, .013);
    }
    return d;
  };
}
/** Colour variation on the skin: warmer cheeks, nose and ears, darker sockets, lips, stubble and scars. */
const paint = F => (x0, y, z) => {
  const x = Math.abs(x0), fr = clamp((z - .02) / .04, 0, 1); let r = 1, G = 1, b = 1; const mix = (t, R, Q, B) => { r *= lerp(1, R, t); G *= lerp(1, Q, t); b *= lerp(1, B, t); };
  mix(g(x - .04, .017) * g(y - .083, .017) * fr * .4, 1.06, .85, .82); mix(g(x, .012) * g(y - .083, .013) * fr * .6, 1.08, .8, .76); mix(clamp((x - .073) / .008, 0, 1) * .5, 1.04, .8, .76);
  mix(g(x - .031, .02) * g(y - .115, .0125) * fr * .4, .8, .7, .7);
  const lip = g((y - .0532 - (y > .053 ? -x * .08 : x * .05)) / (.0075 + F.lips * .001),
      1) ** 1.6 * clamp(1 - (x / .0225) ** 4, 0, 1) * clamp((z - .076 + x * x * 12) / .004, 0, 1);
  mix(lip * .9, F.f ? .82 : .84, F.f ? .42 : .56, F.f ? .42 : .54); if (F.f) mix(g(x - .0308, .016) * g(y - .127, .006) * fr * .45, .62, .5, .48);
  mix(g(x, .02) * g(y - .0533, .0014) * clamp((z - .07) / .01, 0, 1), .4, .32, .32);
  if (F.stubble) {
    const jaw = clamp((.082 - y - Math.max(0, .032 - x) * .35 + x * .22) / .02, 0, 1) * clamp((y + .012) / .02, 0, 1) * clamp((z + .012) / .02, 0, 1) * (1 - lip),
        n = .75 + .25 * Math.sin(x0 * 900) * Math.sin(y * 800 + z * 500);
    mix(jaw * F.stubble * n, .66, .66, .7);
  }
  if (F.rot) {
    const n = Math.sin(x0 * 61 + y * 40) * Math.sin(y * 73 - z * 50) + Math.sin(x0 * 130 + z * 90) * .4; mix(clamp(n - .25, 0, 1) * F.rot, .55, .5, .42);
    mix(g(x - .031, .02) * g(y - .115, .016) * fr * .8, .35, .28, .28);
  }
  if (F.scar) {
    const t = clamp((.158 - y) / .085, 0, 1), dx = x0 * F.scar - (.026 + t * .017),
        h = g(dx, .0034) * (y < .16 && y > .07 && Math.abs(y - EYE[1]) > .007 ? 1 : 0) * fr;
    mix(h, 1.18, .74, .7);
  }
  if (y < -.01) mix(clamp(-y / .08, 0, .5), .82, .78, .76); return [r, G, b];
};
const headGeo = F => keep('h' + JSON.stringify(F),
    () => sculpt(field(F), lines(-.13, [-.1, .012], [-.052, .009], [-.044, .004], [-.0175, .0025], [.0175, .0038], [.044, .0025], [.052, .004], [.1, .009], [.13, .013]), lines(-.15, [.036, .0105], [.104, .0036], [.131, .0025], [.148, .004], [.255, .013]), lines(-.13, [.03, .013], [.056, .0065], [.086, .0028], [.12, .004]), { tint: paint(F) }));

/** Lay a lock of hair along the skull, stepping in the direction flow(p) gives and staying `lift` above the skin. */
function lock(f, p, flow, len, lift, steps) {
  const P = [p.slice()]; let q = p.slice();
  for (let i = 1; i <= steps; i++) {
    const d = flow(q, i / steps), l = Math.hypot(...d) || 1; q = q.map((e, k) => e + d[k] / l * len / steps); const h = lift(i / steps), v = f(...q);
    if (v < h || v > h + .004) { const N = grad(f, ...q, .003); q = q.map((e, k) => e + N[k] * (h - v)); } P.push(q.slice());
  }
  return P;
}
const onto = (f, p) => { let q = p.slice(); for (let i = 0; i < 5; i++) { const N = grad(f, ...q, .003), v = f(...q); q = q.map((e, k) => e - N[k] * v); } return q; };

/** Real hair is greyer and darker than the colour that names it. */
const dull = h => {
  const c = [1, 3, 5].map(i => parseInt(h.length < 7 ? '88' : h.slice(i, i + 2), 16)), m = (c[0] + c[1] + c[2]) / 3;
  return h.length < 7 ? h : '#' + c.map(e => Math.round((e * .68 + m * .32) * .88).toString(16).padStart(2, '0')).join('');
};
/** Add the whole head. H(geometry, colour, material, matrix?, bone?) places things in head space. */
export function head(H, o) {
  const F = faceOf(o), f = field(F), skin = o.skin, hair = dull(o.hair || '#3a2618'), mSk = [0, .56, 0, 13], mH = [0, .46, 0, 14], r = rng(o.seed || 7);
  H(headGeo(F), skin, mSk, 'neck');
  for (const s of [-1, 1]) {
    const e = keep('eye' + s + (F.iris || ''), () => {
      const p = [], n = [], T = [], ix = [], U = 12, V = 9, irs = F.iris || [.085, .07, .05];
      for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
        const a = j / V, t = a * a * 1.9, u = i / U * 6.2832, x = Math.sin(t) * Math.cos(u), y = Math.sin(t) * Math.sin(u), z = Math.cos(t), R = .0121;
        p.push(s * EYE[0] + x * R, EYE[1] + y * R, EYE[2] + z * R); n.push(x, y, z);
        const c = t < .22 ? [.01, .01, .012] : t < .56 ? irs.map(q => q * (t < .48 ? 1.1 : .3))
            : [.42, .385, .35].map(q => q * clamp(1.2 - t * .45 - Math.max(0, y) * 1.1, .2, 1));
        T.push(...c);
      }
      for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i; ix.push(a, a + U + 1, a + U + 2, a, a + U + 2, a + 1); }
      return geo(p, ix, n, T);
    });
    H(e, o.eye || '#ffffff', o.eye ? [0, .3, 3.5, 0] : [0, .12, 0, 0]);
  }
  for (const s of [-1, 1]) for (const lo of [0, 1]) H(keep('lash' + s + lo + F.eye + F.slant, () => tube(Array.from({ length: 9 }, (_, i) => {
    const u = (i / 8 - .5) * 2, op = .0034 + F.eye * .005, x = u * .0112,
        y = EYE[1] - .0011 + x * (.1 + F.slant) + (lo ? -1 : 1) * (op + .0004) * Math.sqrt(Math.max(0, 1 - u * u * .92)), dx = x, dy = y - EYE[1];
    return [s * (EYE[0] + x), y, EYE[2] + Math.sqrt(Math.max(0, .0146 ** 2 - dx * dx - dy * dy))];
  }), t => (lo ? .0004 : F.f ? .0014 : .001) * (.4 + Math.sin(t * Math.PI) * .6), 4)), '#150d0a', [0, .8, 0, 0]);
  // eyebrows: short hairs that follow the ridge
  H(keep('brow' + JSON.stringify([F, o.race]), () => merge([-1, 1].flatMap(s => Array.from({ length: 13 }, (_, i) => {
    const t = i / 12, x = lerp(.0095, .049, t), y = .1375 + Math.sin(t * 2.3) * .0055 - t * .004 - Math.min(1, F.brow) * .001 + F.slant * t * .03,
        p = onto(f, [s * x, y, .09 - t * .03]), q = onto(f, [s * (x + .009), y + (t < .3 ? .0035 : -.0005), .088 - t * .032]), N = grad(f, ...p);
    const big = o.race === 'dwarf' ? 1.5 : o.race === 'gnome' ? 1.7 : 1; if (big > 1 && !F.f) for (let k = 0; k < 3; k++) q[k] += N[k] * .006 * (big - .6);
    return tube([p, p.map((e, k) => (e + q[k]) / 2 + N[k] * .0016), q], u => (F.f ? .0019 : .003 * big) * (1 - u * .75) * (1 - t * .35), 4);
  })))), hair, mH);
  for (const s of [-1, 1]) if (o.ears) H(keep('point' + o.race + s, () => earGeo(s, o.race)), skin, mSk);
  if (o.hairOn && o.race === 'halfling') H(keep('curls' + JSON.stringify([F, o.seed]), () => curlGeo(f, F, r)), hair, mH);
  else if (o.hairOn) H(keep('hair' + JSON.stringify([F, o.style, o.seed]), () => hairGeo(f, F, o.style, r)), hair, mH);
  if (o.tail) {
    const T = { bun: bunGeo, braid: braidGeo, loose: looseGeo, mane: maneGeo, plaits: plaitsGeo }[o.hairdo] || tailGeo;
    H(keep('tail' + o.hairdo + o.seed + o.race, () => T(r, f)), hair, mH, ['braid', 'loose', 'mane', 'plaits'].includes(o.hairdo) ? 'nape' : 5);
  }
  if (o.beard) beardGeo(H, f, F, o, hair, mH, rng(o.seed + 31));
}
function hairGeo(f, F, style, r) {
  const out = [], long = style === 'long', up = F.f && !F.boy, line = (x, z) => (up ? .176 : .183) - Math.abs(x) * (up ? .25 : .1);
  // a dark cap under the locks, so that no scalp shows through
  const capF = (x, y, z) => {
    if (style === 'tonsure' && y > .178) return .02 + (y - .178);
    const e = f(x, y, z) - .0055, ax = Math.abs(x), edge = z > .02 ? line(x, z) - .004 - Math.max(0, .05 - z) * .5 - clamp((ax - .052) / .02, 0, 1) * .035
        : z > -.03 ? lerp(.118, .143, (z + .03) / .05) : .052 + (z + .03) * -.2;
    return smax(e, edge - y + (ax > .064 && y < .1 ? .03 : 0) + (ax > .066 && z > -.042 && z < .03 && y < .147 ? .08 : 0), .003);
  };
  out.push(sculpt(capF, lines(-.092, [.092, .0125]), lines(.03, [.262, .0125]), lines(-.128, [.1, .0125]), { ao: .01, tint: () => .42 }));
  const flow = up
      ? p => { if (p[2] > .02 && p[1] < .215) return [p[0] * .9, .05, -.075]; const k = [0 - p[0], .118 - p[1], -.118 - p[2]]; return p[2] > -.03 ? [p[0] * .5 + Math.sign(p[0]) * .02, p[1] > .2 ? .002 : -.03, -.09] : k; }
      : p => {
    if (p[2] > .035 && p[1] < .228) return [p[0] * .5 + .03, .085, -.06]; const top = clamp((p[1] - .17) / .04, 0, 1);
    return [p[0] * lerp(.1, .5, top), lerp(-.075, -.012, top) - (p[2] < -.05 ? .09 : 0), lerp(-.05, -.1, top)];
  };
  const roots = []; for (let i = 0; i < 17; i++) { const x = (i / 16 - .5) * .122; roots.push([x, line(x) + .001, .095, 1]); } // hairline
  for (let row = 0; row < 5; row++) for (let i = 0; i < 9; i++) roots.push([(i / 8 - .5) * .13 + (r() - .5) * .012, .235, .045 - row * .03 + (r() - .5) * .01, 0]); // crown
  for (const s of [-1, 1]) for (let row = 0; row < 4; row++) for (let i = 0; i < 7; i++) roots.push([s * .09, .205 - row * .021 + (r() - .5) * .008, .04 - i * .021 - row * .004, 0]); // sides
  // temples
  if (!up) for (const s of [-1, 1]) for (let row = 0; row < 4; row++) for (let i = 0; i < 3; i++) roots.push([s * .085, .22 - row * .017 + (r() - .5) * .006,
      .066 - i * .017 - row * .003, 0]);
  for (let row = 0; row < 4; row++) for (let i = 0; i < 8; i++) roots.push([(i / 7 - .5) * .12, .19 - row * .032, -.13, 0]); // back
  for (const [x, y, z, front] of roots) {
    if (style === 'tonsure' && (y > .186 || front)) continue; if (style === 'hat' && (y > .19 || front)) continue; const p = onto(f, [x, y, z]);
    if (capF(...p) > .002 && !front) continue;
    const n = up ? .1 + r() * .04 : front ? .075 + r() * .025 : .05 + r() * .025 + (long ? .03 : 0), wave = (r() - .5) * .03, lift = up ? .0028 : front ? .013
        : .0065;
    const P = lock(f, p, (q, t) => {
      const d = flow(q, t); return [d[0] + wave * Math.sin(t * 3 + x * 40), d[1], d[2]];
    }, n, t => .003 + Math.sin(Math.min(1, t * 1.25) * 2.6) * lift + r() * .001, 5);
    const w = (up ? .0088 : .0072) * (.8 + r() * .45), sh = .72 + r() * .55;
    out.push(tube(P, t => w * (t < .15 ? .55 + t * 3 : 1) * (1 - Math.pow(t, up ? 5 : 2.4) * .9), 5, {
      flat: .42, up: q => grad(f, ...q, .004), tint: t => sh * lerp(.7, 1.08, t)
    }));
  }
  if (up && style !== 'tonsure') for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { // strands that frame the face, from the parting down past the cheek
    const a = i / 8, x0 = .004 + a * .034, p = onto(f, [s * x0, .222 - a * .012, .07 - a * .04]), L = .15 + a * .035 + r() * .02, w = .0095 * (.8 + r() * .4),
        sh = .7 + r() * .5, P = [];
    for (let k = 0; k < 10; k++) {
      const t = k / 9, y = p[1] - t * t * L - t * .012, th = lerp(.12, 1.18 + a * .42, Math.min(1, t * 2.1) ** .7),
          R = .079 + Math.sin(Math.min(1, t * 1.5) * 2.4) * .009 + a * .003, q = [s * Math.sin(th) * R, y, -.006 + Math.cos(th) * R * 1.13], v = f(...q);
      const hi = k < 5 ? .0075 : 1;
      if (v < .004 || v > hi) { const N = grad(f, ...q, .003), h = v < .004 ? .004 : hi; for (let c = 0; c < 3; c++) q[c] += N[c] * (h - v); }
      P.push(k ? q : p);
    }
    out.push(tube(P, t => w * (t < .1 ? .6 : 1) * (1 - t ** 3 * .92), 5, { flat: .45, up: q => [q[0], .02, q[2]], tint: t => sh * lerp(.78, 1.08, t) })); }
  return merge(out);
}
/** The pointed part of an ear: a blade that sweeps out, up and back, hollowed on the outer side. */
function earGeo(s, race) {
  const [L, W, up, back, out] = {
    elf: [.088, .0165, .6, .72, .42], halfelf: [.046, .0165, .72, .55, .38], gnome: [.056, .024, .5, .45, .8], halfling: [.036, .0175, .8, .35, .6]
  }[race],
    n = Math.hypot(up, back, out), D = [out / n, up / n, -back / n], A = [.0725, .112, -.012];
  const at = (u, v) => {
    const t = v, a = (u - .5) * 2, w = W * (1 - t) ** .62 * (1 + Math.sin(t * 3.1) * .22) + .0006, bend = t * t * L * .22;
    return [s * (A[0] + D[0] * L * t - Math.cos(a * 1.5) * .0045 * (1 - t) + bend * .2),
        A[1] + D[1] * L * t + bend * .5 + a * w * (race === 'gnome' ? .85 : .8), A[2] + D[2] * L * t + a * w * -.35 + Math.abs(a) * .001];
  };
  return sheet(8, 12, at, {
    th: .0042, both: true, inner: .8, c: [0, .1, 0],
      tint: (u, v) => {
        const e = Math.abs(u - .5) * 2, q = lerp(.62, 1.02, smooth(clamp((e - .35) / .5, 0, 1))), k = lerp(q, 1, v); return [k * 1.04, k * .92, k * .89];
      }
  });
}
/** Short curls that cover the whole head. */
function curlGeo(f, F, r) {
  const out = [], cov = (x, y, z) => { const ax = Math.abs(x), lo = z > .02 ? .176 - ax * .3 : z > -.03 ? (ax > .06 ? .138 : .13) : .058; return y > lo; };
  out.push(sculpt((x, y, z) => {
    const lo = z > .02 ? .174 - Math.abs(x) * .3 : z > -.03 ? .136 : .055; return smax(f(x, y, z) - .009, lo - y, .004);
  }, lines(-.092, [.092, .0125]), lines(.03, [.262, .0125]), lines(-.128, [.1, .0125]), { ao: .01, tint: () => .42 }));
  for (let i = 0; i < 260; i++) {
    const h = 1 - i / 260 * 1.55, a = i * 2.39996, R = Math.sqrt(Math.max(0, 1 - h * h)),
        p = onto(f, [Math.sin(a) * R * .085, .152 + h * .095, -.018 + Math.cos(a) * R * .1]);
    if (!cov(...p)) continue;
    const N = grad(f, ...p, .003), T0 = Math.abs(N[1]) > .8 ? [1, 0, 0] : [-N[2], 0, N[0]], l = Math.hypot(...T0), T = T0.map(e => e / l),
        B = [N[1] * T[2] - N[2] * T[1], N[2] * T[0] - N[0] * T[2], N[0] * T[1] - N[1] * T[0]], q = r() * 6.28, d = r() > .5 ? 1 : -1, c = .0135 + r() * .006,
        tw = 3.4 + r() * 2.2, sh = .7 + r() * .55;
    out.push(tube(Array.from({ length: 9 }, (_, k) => {
      const t = k / 8, A = q + d * t * tw, w = c * (1 - t * .5);
      return p.map((e, j) => e + T[j] * Math.cos(A) * w + B[j] * Math.sin(A) * w + N[j] * (.007 + Math.sin(t * 2.6) * .011));
    }), t => .0066 * (t < .1 ? .6 : 1) * (1 - t ** 3 * .85), 4, { tint: t => sh * lerp(.72, 1.12, t) }));
  }
  return merge(out);
}
/** Long, straight hair that falls behind the ears to the shoulder blades. */
function maneGeo(r, f) {
  const out = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 17; i++) {
    const a = Math.PI + (i / 16 - .5) * (2.75 - j * .25), s = Math.sin(a), c = Math.cos(a), p = onto(f, [s * .09, .2 - j * .035, c * .1 - .01]),
        L = .37 + r() * .05 - Math.abs(i - 8) * .009, w = (r() - .5) * .012;
    out.push(tube(Array.from({ length: 10 }, (_, k) => {
      const t = k / 9, o = .006 + j * .003 + Math.sin(Math.min(1, t * 1.6) * 2) * .012 + smooth(clamp((t - .35) / .4, 0, 1)) * .03;
      return [p[0] + s * o * .8 + w * t, p[1] - t * L, p[2] + c * o - t * .03];
    }), t => .0115 * (t < .08 ? .6 : 1) * (1 - t ** 5 * .85), 5, { flat: .45, up: () => [s, 0, c], tint: t => (.74 + r() * .35) * lerp(.85, 1.05, t) }));
  }
  return merge(out);
}
/** Two heavy plaits that hang down in front of the shoulders. */
function plaitsGeo(r) {
  const out = [];
  for (const s of [-1, 1]) {
    const mid = t => [s * (.078 + Math.sin(Math.min(1, t * 1.6) * 1.57) * .018), .1 - t * .3, .0 + Math.sin(Math.min(1, t * 1.7) * 1.57) * .098];
    for (let k = 0; k < 3; k++) out.push(tube(Array.from({ length: 24 }, (_, i) => {
      const t = i / 23, a = t * 17 + k * 2.094, w = .0105 * (1 - t * .3), m = mid(t); return [m[0] + Math.sin(a) * w, m[1], m[2] + Math.sin(a * 2) * w * .6];
    }), t => .0112 * (1 - t * .3), 6, { tint: t => .72 + .4 * Math.sin(t * 17 + k * 2.1) ** 2 }));
    const e = mid(1); out.push(tube([[e[0], e[1] + .004, e[2]], [e[0], e[1] - .016, e[2]]], .013, 7, { tint: () => .25 }));
    for (let i = 0; i < 5; i++) out.push(tube([[e[0], e[1] - .012, e[2]], [e[0] + (i - 2) * .005, e[1] - .055, e[2]]], t => .006 * (1 - t * .9), 4));
  }
  return merge(out);
}
/** Hair pinned up in a coil at the back of the head. */
function bunGeo(r) {
  const out = [];
  for (let k = 0; k < 3; k++) out.push(tube(Array.from({ length: 16 }, (_, i) => {
    const a = i / 16 * 6.283, R = .03 - k * .0095; return [Math.sin(a) * R, .135 + Math.cos(a) * R, -.118 - k * .0125 + Math.sin(a * 5 + k) * .0015];
  }), .0135, 7, { closed: true, tint: t => .75 + .35 * Math.sin(t * 40 + k * 2) ** 2 }));
  return merge(out);
}
/** One thick plait that hangs down the back. */
function braidGeo(r) {
  const out = [], n = 24;
  for (let k = 0; k < 3; k++) out.push(tube(Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1), a = t * 19 + k * 2.094, w = .0125 * (1 - t * .45);
    return [Math.sin(a) * w, .125 - t * .34, -.115 - Math.sin(Math.min(1, t * 1.7) * 1.6) * .045 + Math.sin(a * 2) * w * .55];
  }), t => .0118 * (1 - t * .45), 6, { tint: t => .72 + .4 * Math.sin(t * 19 + k * 2.1) ** 2 }));
  out.push(tube([[0, -.21, -.16], [0, -.225, -.16]], .0105, 7, { tint: () => .25 }));
  for (let i = 0; i < 5; i++) out.push(tube([[0, -.22, -.16], [(i - 2) * .003, -.245, -.16], [(i - 2) * .005, -.275 - r() * .01, -.157]],
      t => .005 * (1 - t * .9), 4));
  return merge(out);
}
/** Loose hair to the shoulders. */
function looseGeo(r, f) {
  const out = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 15; i++) {
    const a = Math.PI + (i / 14 - .5) * (3.6 - j * .3), s = Math.sin(a), c = Math.cos(a), y0 = .185 - j * .03, p = onto(f, [s * .09, y0, c * .1 - .01]),
        L = .2 + r() * .05 - Math.abs(i - 7) * .004, w = (r() - .5) * .02;
    out.push(tube(Array.from({ length: 8 }, (_, k) => {
      const t = k / 7, o = .006 + j * .003 + Math.sin(t * 2.6) * .016 + t * .012;
      return [p[0] + s * o + w * t + Math.sin(t * 7 + i) * .003, p[1] - t * L, p[2] + c * o - t * .012];
    }), t => .0115 * (t < .1 ? .6 : 1) * (1 - t ** 4 * .85), 5, { flat: .5, up: () => [s, 0, c], tint: t => (.7 + r() * .45) * lerp(.85, 1.05, t) }));
  }
  return merge(out);
}
function tailGeo(r) {
  const out = [tube([[-.013, .118, -.118], [0, .121, -.122], [.013, .118, -.118]], .012, 7, { tint: () => .55 })];
  for (let i = 0; i < 13; i++) {
    const a = i / 13 * 6.28, q = i ? .011 : 0, sw = (r() - .5) * .02;
    out.push(tube([0, .16, .36, .6, .82, 1].map(t => [Math.cos(a) * q * (1 + Math.sin(t * 3) * .9) + sw * t, .118 - t * (.19 + (i % 4) * .012) + Math.sin(a) * q * (1 - t), -.118 - Math.sin(Math.min(1, t * 1.9) * 1.6) * .034 + t * .012 + Math.sin(a) * q]),
        t => .0095 * (1 - t ** 3 * .9), 5, { tint: t => (.75 + r() * .4) * lerp(1, .85, t) }));
  }
  return merge(out);
}
function beardGeo(H, f, F, o, hair, mH, r) {
  if (o.beardS) return longBeard(H, f, o, hair, mH, r); const L = o.beard; H(keep('beard' + JSON.stringify([F, L, o.seed]), () => { const out = [];
    for (let row = 0; row < 5; row++) for (let i = 0; i < 17; i++) {
      const a = (i / 16 - .5) * 2.5, t = row / 4, y = lerp(.062, .004, t) + Math.abs(a) * lerp(.024, .022, t),
          p = onto(f, [Math.sin(a) * .075, y, .02 + Math.cos(a) * .075]);
      if (Math.abs(p[0]) < .021 && p[1] > .036) continue;
      const n = (.028 + .032 * L * (.35 + t)) * (1 - Math.abs(a) * .28) * (.85 + r() * .3),
          P = lock(f, p, (q, u) => [-q[0] * .35 * L + (r() - .5) * .02, -.1, lerp(.055, -.012, u) * (L > 1.5 ? .8 : 1)], n, u => .004 + Math.sin(u * 2.4) * .0075, L > 1.5 ? 6 : 4),
          w = .0088 * (.85 + r() * .4), sh = .68 + r() * .6;
      out.push(tube(P, u => w * (1 - Math.pow(u, 2.2) * .9), 5, { flat: .55, up: () => [0, 0, 1], tint: u => sh * lerp(.68, 1.1, u) }));
    }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
      const x = .003 + i * .0055, p = onto(f, [s * x, .0675 - i * .0004, .1]);
      out.push(tube(lock(f, p, (q, u) => [s * (.05 + u * .02), -.028 - u * .075, -.02], .028 + i * .002 + L * .004, u => .0045 + Math.sin(u * 2.6) * .003, 4),
          u => .0058 * (1 - u ** 2.5 * .85), 5, {
        flat: .7, up: () => [0, 0, 1], tint: u => (.75 + r() * .4) * lerp(.8, 1.1, u)
      }));
    }
    return merge(out); }), hair, mH);
  if (L > 1.5) for (const s of [-1, 0, 1]) {
    const P = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [s * (.022 - t * .006), .002 - t * .15, .08 + Math.sin(t * 2.2) * .022]; });
    H(tube(P, t => (.0125 + Math.abs(Math.sin(t * 14)) * .0045) * (1 - t * .35), 7), hair, mH); H(tube([P[6], P[7]], .0125, 8), '#b48a3c', [1, .34, 0, 0]);
  }
}
/** Beards that hang on the chest. 'wizard' is long and narrow, 'dwarf' is broad with plaits, and 'gnome' is short and pointed. */
function longBeard(H, f, o, hair, mH, r) {
  const [LN, WD, rows, cols] = { wizard: [.27, .5, 7, 23], dwarf: [.25, 1.15, 7, 25], gnome: [.105, .32, 7, 19] }[o.beardS], dw = o.beardS === 'dwarf';
  H(keep('lbeard' + JSON.stringify([o.beardS, o.seed, o.race, o.sex]), () => { const out = [];
    for (let row = 0; row < rows; row++) for (let i = 0; i < cols; i++) {
      const q = i / (cols - 1) - .5, a = q * (o.beardS === 'gnome' ? 1.9 : 2.7), t = row / (rows - 1), y = lerp(.066, -.002, t) + Math.abs(a) * .026,
          p = onto(f, [Math.sin(a) * .078, y, .02 + Math.cos(a) * .078]);
      if (Math.abs(p[0]) < .021 && p[1] > .036) continue;
      const L = LN * (1 - Math.abs(q) * (dw ? .85 : 1.35)) * (.55 + t * .5) * (.88 + r() * .2), X = p[0] * WD * (dw ? 1.35 : 1), w = .0088 * (.85 + r() * .45),
          sh = .66 + r() * .55, wv = r() * 6, z1 = .1 - Math.abs(q) * .055 + (1 - t) * .013 + r() * .008;
      if (L < .02) continue;
        out.push(tube(Array.from({ length: 7 }, (_, k) => {
          const u = k / 6, e = smooth(Math.min(1, u * 1.9)), W = Math.sin(u * 6 + wv) * .0035 * u; const Y = p[1] - u ** 1.15 * L;
          let c = [lerp(p[0], X * (1 - u * u * (dw ? .3 : .62)), e) + W, Y, lerp(p[2] + .004, z1, e) - (dw ? 0 : u * u * .012)];
          const near = smooth(clamp((Y + .02) / .03, 0, 1));
          if (near > 0) {
            const h = .003 + Math.min(1, u * 3) * (.007 + r() * .003);
            for (let n = 0; n < 2; n++) { const N = grad(f, ...c, .003), d = (h - f(...c)) * near; c = c.map((v, j) => v + N[j] * d); }
          }
          return c;
        }), u => w * (u < .1 ? .75 : 1.2) * (1 - u ** 2.6 * .9), 4, { flat: .55, up: () => [0, 0, 1], tint: u => sh * lerp(.7, 1.08, u) }));
      }
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
      const x = .002 + i * .0045, p = onto(f, [s * x, .0675 - i * .0004, .1]), L = o.beardS === 'gnome' ? .04 : .085 + i * .004;
      out.push(tube(Array.from({ length: 7 }, (_, k) => {
        const u = k / 6;
        return [p[0] + s * Math.sin(u * 1.5) * (o.beardS === 'gnome' ? .036 : .028), p[1] - (o.beardS === 'gnome' ? u * .006 - u * u * .014 : u ** 1.3 * L),
            p[2] + .006 + Math.sin(u * 2.6) * .009 + (dw ? u * .004 : 0)];
      }), u => .0066 * (1 - u ** 2.5 * .88), 5, { flat: .7, up: () => [0, 0, 1], tint: u => (.78 + r() * .35) * lerp(.8, 1.12, u) }));
    }
    return merge(out); }), hair, mH);
  if (dw) for (const s of [-1, 1]) {
    const m = t => [s * (.05 - t * .012), -.005 - t * .235, .112 + Math.sin(t * 2.4) * .013];
    for (let k = 0; k < 3; k++) H(keep('bplait' + s + k, () => tube(Array.from({ length: 20 }, (_, i) => {
      const t = i / 19, a = t * 15 + k * 2.094, c = m(t), w = .009; return [c[0] + Math.sin(a) * w, c[1], c[2] + Math.sin(a * 2) * w * .55];
    }), .0095, 6, { tint: t => .78 + .4 * Math.sin(t * 15 + k * 2.1) ** 2 })), hair, mH);
    for (const t of [.42, .93]) H(tube([m(t - .035), m(t + .035)], .0175, 10), '#b48a3c', [1, .34, 0, 0]);
  }
}
/** Join tinted geometries into one. */
export function merge(L) {
  let c = 0; const p = [], n = [], t = [], ix = [];
  for (const q of L) {
    const a = q.attributes, k = a.position.count; for (const e of a.position.array) p.push(e); for (const e of a.normal.array) n.push(e);
    if (a.tint) for (const e of a.tint.array) t.push(e); else for (let i = 0; i < k * 3; i++) t.push(1); for (const e of q.index.array) ix.push(e + c); c += k;
  }
  return geo(p, ix, n, t);
}

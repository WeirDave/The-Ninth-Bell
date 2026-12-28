// Sculpted heads: skull, features, eyes, hair and beards. Head space: the chin is at y 0, the crown near .24, and the face looks along +z.
import { clamp, lerp, smooth, hypot3 } from './util.js';
import { smin, smax, ell, cap, lines, grad, sculpt, sheet, tube, geo } from './sculpt.js';

export const rng = s => () => {
  s = Math.imul(s ^ (s >>> 15), 1 | s);
  s = (s + Math.imul(s ^ (s >>> 7), 61 | s)) ^ s;
  return ((s ^ (s >>> 14)) >>> 0) / 4294967296;
};
const g = (v, s) => Math.exp(-(v / s) * (v / s)),
  memo = new Map();
const keep = (k, f) => {
  if (!memo.has(k)) {
    if (memo.size > 140) memo.delete(memo.keys().next().value);
    memo.set(k, f());
  }
  return memo.get(k);
};
/** Faces that belong to particular companions. */
export const FACES = {
  Wren: { nose: -1.2, cheek: 0.6, eye: 0.4, iris: [0.05, 0.11, 0.05] },
  Isaude: { jaw: -1.1, nose: -0.6, brow: -1, age: 0.25, lips: 0.7, iris: [0.12, 0.06, 0.03] },
  Corvin: { jaw: -0.4, nose: 0.9, cheek: 0.5, stubble: 0.35, brow: 0, iris: [0.05, 0.08, 0.14] },
  Brannoc: { age: 1.1, scar: 1, broken: 1, brow: 0.9, jaw: 0.55, nose: 0.5, cheek: 0.4, stubble: 0.3 },
};
/** The numbers behind a face. Companions can override any of them with `look.face`. */
export function faceOf(o) {
  const f = o.sex === 'f' || !!o.child,
    R =
      {
        elf: { jaw: -1, cheek: 1.6, nose: -0.7, brow: -0.5, neck: -0.5, slant: 0.34, eye: 0.25 },
        halfelf: { jaw: -0.4, cheek: 0.8, nose: -0.3, slant: 0.16 },
        dwarf: { jaw: 1.5, brow: 1.5, nose: 2.6, neck: 1.6, cheek: 1, age: 0.5 },
        gnome: { nose: 3, brow: 0.3, cheek: 1.4, jaw: -0.7, age: 0.5, slant: -0.12, eye: 0.5 },
        halfling: { cheek: 2.2, jaw: -0.2, nose: 0.7, eye: 0.5, puff: 1 },
      }[o.race] || {};
  const q = rng(o.seed || 7),
    n = k => (o.vary ? (q() * 2 - 1) * k : 0),
    V = { jaw: n(0.6), nose: n(0.6), cheek: n(0.35), brow: n(0.45), lips: n(0.4) };
  const B = {
    f,
    boy: !!o.boy,
    jaw: f ? -1.5 : 0.25,
    brow: f ? -1.4 : 0.35,
    nose: f ? -1.9 : 0.15,
    cheek: f ? 0.3 : 0.15,
    lips: f ? 1.5 : 0,
    neck: f ? -1.1 : 0.35,
    ear: 0,
    slant: 0,
    puff: 0,
    eye: f ? 0.5 : 0,
    age: f ? 0 : 0.3,
    scar: 0,
    stubble: f ? 0 : 0.6,
    broken: 0,
    ...Object.fromEntries(Object.entries(R).map(([k, v]) => [k, v * (f && k !== 'slant' && k !== 'puff' ? 0.62 : 1)])),
  };
  if (o.race === 'elf') {
    B.stubble = 0;
    B.age = 0;
  }
  if (o.race === 'halfelf') B.stubble *= 0.5;
  if (o.race === 'halfling') {
    B.stubble = 0;
    B.age *= 0.4;
  }
  for (const k in V) B[k] += V[k];
  if (o.vary) {
    B.iris = [
      [0.085, 0.07, 0.05],
      [0.05, 0.08, 0.13],
      [0.06, 0.1, 0.05],
      [0.12, 0.065, 0.03],
    ][(q() * 4) | 0];
    if (!f) B.stubble = ['elf', 'halfling'].includes(o.race) ? 0 : q() * 0.7;
  }
  const st = parseInt((o.hair || '#3a2618').slice(1, 3), 16) > 0x90 ? 0.35 : 1.25;
  if (o.beard) B.stubble = st;
  return { ...B, ...o.face, ...(o.beard ? { stubble: st } : {}) };
}
const EYE = [0.0308, 0.1175, 0.0665];
function field(F) {
  const j = F.jaw,
    br = F.brow,
    no = F.nose,
    er = F.ear,
    nk = F.neck,
    ag = F.age,
    er2 = 1 + er * 0.1;
  return (X, y, z) => {
    const sl = F.f ? clamp((0.125 - y) / 0.1, 0, 1) * clamp((y + 0.03) / 0.03, 0, 1) : 0,
      x = Math.abs(X) * (1 + sl * sl * 0.16 + (F.f ? 0.035 : 0));
    let d = ell(x, y, z, 0, 0.152, -0.02, 0.0745, 0.087, 0.093);
    d = smin(d, ell(x, y, z, 0, 0.16, 0.024, 0.061, 0.06, 0.056), 0.03);
    if (z > -0.075 && y > -0.05 && y < 0.2) {
      d = smin(d, ell(x, y, z, 0, 0.086, 0.02, 0.0585 + j * 0.003, 0.08, 0.06), 0.03);
      d = smin(d, cap(x, y, z, 0.0485 + j * 0.0055, 0.048 - j * 0.002, -0.004, 0.017 + j * 0.005, 0.014, 0.054, 0.0165, 0.0165), 0.026);
      d = smin(d, ell(x, y, z, 0.036 + j * 0.001, 0.064, 0.036, 0.021 + j * 0.001, 0.03, 0.029), 0.02);
      d = smin(d, ell(x, y, z, 0, 0.0135, 0.0655 + j * 0.002, 0.02 + j * 0.006, 0.0155, 0.0155), 0.014);
      d = smin(d, ell(x, y, z, 0.0435, 0.0925, 0.05, 0.016, 0.011, 0.015 + F.cheek * 0.003), 0.028);
      d = smin(d, cap(x, y, z, 0.008, 0.1335, 0.0835 + br * 0.002, 0.046, 0.1375, 0.0625, 0.0085 + br * 0.002, 0.0075), 0.013);
      if (F.puff) d = smin(d, ell(x, y, z, 0.038, 0.073, 0.047, 0.02, 0.021, 0.021), 0.02);
      if (F.gaunt) {
        d = smax(d, -ell(x, y, z, 0.068, 0.07, 0.042, 0.022, 0.025, 0.028), 0.014);
        d = smax(d, -ell(x, y, z, 0.031, 0.117, 0.099, 0.02, 0.015, 0.021), 0.008);
      }
      if (z > 0.02) {
        d = smax(d, -ell(x, y, z, 0.0305, 0.1165, 0.094, 0.0205, 0.0125, 0.0185), 0.012);
        d = smin(d, cap(x, y, z, 0, 0.127, 0.082, 0, 0.086, 0.1035 + no * 0.003, 0.0062 + no * 0.0008, 0.0082 + no * 0.001), 0.0105);
        if (F.broken) d = smin(d, ell(X, y, z, 0.003, 0.109, 0.097, 0.006, 0.0075, 0.005), 0.005);
        d = smin(d, ell(x, y, z, 0, 0.0825 - no * 0.001, 0.1045 + no * 0.003, 0.0098 + no * 0.0012, 0.0088, 0.0098), 0.006);
        d = smin(d, ell(x, y, z, 0.0118 + no * 0.0012, 0.0798, 0.0925, 0.0068 + no * 0.0008, 0.0072, 0.0095), 0.005);
        d = smax(d, -ell(x, y, z, 0.006, 0.0738, 0.0995, 0.0034, 0.003, 0.0052), 0.003);
        d = smin(d, ell(x, y, z, 0, 0.054, 0.066, 0.0275, 0.0235, 0.022), 0.02);
        const lp = 0.0036 + F.lips * 0.0016;
        d = smin(d, ell(x, y, z, 0, 0.0585 - x * 0.1, 0.0868 - x * x * 14, 0.0215, lp, 0.0062), 0.0035);
        d = smin(d, ell(x, y, z, 0, 0.0475 + x * 0.06, 0.0852 - x * x * 14, 0.018, lp + 0.0013, 0.0066), 0.004);
        d = smax(d, -ell(x, y, z, 0, 0.0533 + (F.f ? x * x * 2 : -x * x * 2), 0.0945 - x * x * 12, 0.0225, 0.0011, 0.0085), 0.0022);
        if (ag > 0) {
          d = smax(d, -cap(x, y, z, 0.0165, 0.0815, 0.0945, 0.0305, 0.054, 0.0795, 0.0014 * ag + 0.0004), 0.008);
          d = smax(d, -cap(x, y, z, 0.0135, 0.1035, 0.089, 0.034, 0.0985, 0.078, 0.001 * ag), 0.006);
          if (ag > 0.5) {
            for (const q of [0.166, 0.179])
              d = smax(
                d,
                -cap(x, y, z, 0, q, 0.0835 - (q - 0.166) * 0.35, 0.032, q + 0.003, 0.073 - (q - 0.166) * 0.35, 0.0007 * ag),
                0.005,
              );
            d = smax(d, -cap(x, y, z, 0.0045, 0.138, 0.094, 0.006, 0.152, 0.091, 0.0008 * ag), 0.004);
          }
        }
        // eyelids: a shell round the eyeball with a slit cut in it
        const ex = EYE[0],
          ey = EYE[1],
          ez = EYE[2],
          op = 0.0034 + F.eye * 0.005 - ag * 0.0004;
        let L = hypot3(x - ex, y - ey, z - ez) - 0.0139;
        L = smax(L, -ell(x, y, z, ex, ey - 0.0011 + (x - ex) * (0.1 + F.slant), ez + 0.013, 0.0116, op, 0.012), 0.0014);
        d = smin(d, L, 0.0045);
        d = smax(d, -(hypot3(x - ex, y - ey, z - ez) - 0.0122), 0.0008);
      }
      if (x > 0.055 && z < 0.035) {
        // ears
        const s = er * 0.032,
          ty = (y - 0.108) / (1 + er * 0.75),
          q = ell(
            x + (er ? -Math.max(0, y - 0.115) * er * 0.32 : 0),
            ty * er2 + 0.108,
            z,
            0.0765,
            0.108 + s * 0.1,
            -0.012 - Math.max(0, y - 0.12) * er * 0.5,
            0.0075,
            0.031,
            0.0185 - er * 0.002,
          );
        d = smin(d, smax(q, -ell(x, y, z, 0.086, 0.112 + s * 0.3, -0.006, 0.0075, 0.0185 + s * 0.4, 0.0095), 0.004), 0.005);
      }
    }
    if (y < 0.11) {
      const w = nk * 0.005;
      let n = cap(x, y, z, 0, 0.04, -0.03, 0, -0.16, -0.034, 0.05 + w, 0.0565 + w);
      n = smin(n, cap(x, y, z, 0.053, 0.055, -0.028, 0.012, -0.105, 0.017, 0.0085 + w * 0.5, 0.0095), 0.016);
      if (!F.f) n = smin(n, ell(x, y, z, 0, -0.024, 0.0215, 0.008, 0.011, 0.0085), 0.008);
      n = smin(n, cap(x, y, z, 0.02, -0.01, -0.06, 0.075, -0.14, -0.045, 0.02 + w, 0.03 + w), 0.03);
      d = smin(d, n, 0.013);
    }
    return d;
  };
}
/** Colour variation on the skin: warmer cheeks, nose and ears, darker sockets, lips, stubble and scars. */
const paint = F => (x0, y, z) => {
  const x = Math.abs(x0),
    fr = clamp((z - 0.02) / 0.04, 0, 1);
  let r = 1,
    G = 1,
    b = 1;
  const mix = (t, R, Q, B) => {
    r *= lerp(1, R, t);
    G *= lerp(1, Q, t);
    b *= lerp(1, B, t);
  };
  mix(g(x - 0.04, 0.017) * g(y - 0.083, 0.017) * fr * 0.4, 1.06, 0.85, 0.82);
  mix(g(x, 0.012) * g(y - 0.083, 0.013) * fr * 0.6, 1.08, 0.8, 0.76);
  mix(clamp((x - 0.073) / 0.008, 0, 1) * 0.5, 1.04, 0.8, 0.76);
  mix(g(x - 0.031, 0.02) * g(y - 0.115, 0.0125) * fr * 0.4, 0.8, 0.7, 0.7);
  const lip =
    g((y - 0.0532 - (y > 0.053 ? -x * 0.08 : x * 0.05)) / (0.0075 + F.lips * 0.001), 1) ** 1.6 *
    clamp(1 - (x / 0.0225) ** 4, 0, 1) *
    clamp((z - 0.076 + x * x * 12) / 0.004, 0, 1);
  mix(lip * 0.9, F.f ? 0.82 : 0.84, F.f ? 0.42 : 0.56, F.f ? 0.42 : 0.54);
  if (F.f) mix(g(x - 0.0308, 0.016) * g(y - 0.127, 0.006) * fr * 0.45, 0.62, 0.5, 0.48);
  mix(g(x, 0.02) * g(y - 0.0533, 0.0014) * clamp((z - 0.07) / 0.01, 0, 1), 0.4, 0.32, 0.32);
  if (F.stubble) {
    const jaw =
        clamp((0.082 - y - Math.max(0, 0.032 - x) * 0.35 + x * 0.22) / 0.02, 0, 1) *
        clamp((y + 0.012) / 0.02, 0, 1) *
        clamp((z + 0.012) / 0.02, 0, 1) *
        (1 - lip),
      n = 0.75 + 0.25 * Math.sin(x0 * 900) * Math.sin(y * 800 + z * 500);
    mix(jaw * F.stubble * n, 0.66, 0.66, 0.7);
  }
  if (F.rot) {
    const n = Math.sin(x0 * 61 + y * 40) * Math.sin(y * 73 - z * 50) + Math.sin(x0 * 130 + z * 90) * 0.4;
    mix(clamp(n - 0.25, 0, 1) * F.rot, 0.55, 0.5, 0.42);
    mix(g(x - 0.031, 0.02) * g(y - 0.115, 0.016) * fr * 0.8, 0.35, 0.28, 0.28);
  }
  if (F.scar) {
    const t = clamp((0.158 - y) / 0.085, 0, 1),
      dx = x0 * F.scar - (0.026 + t * 0.017),
      h = g(dx, 0.0034) * (y < 0.16 && y > 0.07 && Math.abs(y - EYE[1]) > 0.007 ? 1 : 0) * fr;
    mix(h, 1.18, 0.74, 0.7);
  }
  if (y < -0.01) mix(clamp(-y / 0.08, 0, 0.5), 0.82, 0.78, 0.76);
  return [r, G, b];
};
const headGeo = F =>
  keep('h' + JSON.stringify(F), () =>
    sculpt(
      field(F),
      lines(
        -0.13,
        [-0.1, 0.012],
        [-0.052, 0.009],
        [-0.044, 0.004],
        [-0.0175, 0.0025],
        [0.0175, 0.0038],
        [0.044, 0.0025],
        [0.052, 0.004],
        [0.1, 0.009],
        [0.13, 0.013],
      ),
      lines(-0.15, [0.036, 0.0105], [0.104, 0.0036], [0.131, 0.0025], [0.148, 0.004], [0.255, 0.013]),
      lines(-0.13, [0.03, 0.013], [0.056, 0.0065], [0.086, 0.0028], [0.12, 0.004]),
      { tint: paint(F) },
    ),
  );

/** Lay a lock of hair along the skull, stepping in the direction flow(p) gives and staying `lift` above the skin. */
function lock(f, p, flow, len, lift, steps) {
  const P = [p.slice()];
  let q = p.slice();
  for (let i = 1; i <= steps; i++) {
    const d = flow(q, i / steps),
      l = Math.hypot(...d) || 1;
    q = q.map((e, k) => e + ((d[k] / l) * len) / steps);
    const h = lift(i / steps),
      v = f(...q);
    if (v < h || v > h + 0.004) {
      const N = grad(f, ...q, 0.003);
      q = q.map((e, k) => e + N[k] * (h - v));
    }
    P.push(q.slice());
  }
  return P;
}
const onto = (f, p) => {
  let q = p.slice();
  for (let i = 0; i < 5; i++) {
    const N = grad(f, ...q, 0.003),
      v = f(...q);
    q = q.map((e, k) => e - N[k] * v);
  }
  return q;
};

/** Real hair is greyer and darker than the colour that names it. */
const dull = h => {
  const c = [1, 3, 5].map(i => parseInt(h.length < 7 ? '88' : h.slice(i, i + 2), 16)),
    m = (c[0] + c[1] + c[2]) / 3;
  return h.length < 7
    ? h
    : '#' +
        c
          .map(e =>
            Math.round((e * 0.68 + m * 0.32) * 0.88)
              .toString(16)
              .padStart(2, '0'),
          )
          .join('');
};
/** Add the whole head. H(geometry, colour, material, matrix?, bone?) places things in head space. */
export function head(H, o) {
  const F = faceOf(o),
    f = field(F),
    skin = o.skin,
    hair = dull(o.hair || '#3a2618'),
    mSk = [0, 0.56, 0, 13],
    mH = [0, 0.46, 0, 14],
    r = rng(o.seed || 7);
  H(headGeo(F), skin, mSk, 'neck');
  for (const s of [-1, 1]) {
    const e = keep('eye' + s + (F.iris || ''), () => {
      const p = [],
        n = [],
        T = [],
        ix = [],
        U = 12,
        V = 9,
        irs = F.iris || [0.085, 0.07, 0.05];
      for (let j = 0; j <= V; j++)
        for (let i = 0; i <= U; i++) {
          const a = j / V,
            t = a * a * 1.9,
            u = (i / U) * 6.2832,
            x = Math.sin(t) * Math.cos(u),
            y = Math.sin(t) * Math.sin(u),
            z = Math.cos(t),
            R = 0.0121;
          p.push(s * EYE[0] + x * R, EYE[1] + y * R, EYE[2] + z * R);
          n.push(x, y, z);
          const c =
            t < 0.22
              ? [0.01, 0.01, 0.012]
              : t < 0.56
                ? irs.map(q => q * (t < 0.48 ? 1.1 : 0.3))
                : [0.42, 0.385, 0.35].map(q => q * clamp(1.2 - t * 0.45 - Math.max(0, y) * 1.1, 0.2, 1));
          T.push(...c);
        }
      for (let j = 0; j < V; j++)
        for (let i = 0; i < U; i++) {
          const a = j * (U + 1) + i;
          ix.push(a, a + U + 1, a + U + 2, a, a + U + 2, a + 1);
        }
      return geo(p, ix, n, T);
    });
    H(e, o.eye || '#ffffff', o.eye ? [0, 0.3, 3.5, 0] : [0, 0.12, 0, 0]);
  }
  for (const s of [-1, 1])
    for (const lo of [0, 1])
      H(
        keep('lash' + s + lo + F.eye + F.slant, () =>
          tube(
            Array.from({ length: 9 }, (_, i) => {
              const u = (i / 8 - 0.5) * 2,
                op = 0.0034 + F.eye * 0.005,
                x = u * 0.0112,
                y = EYE[1] - 0.0011 + x * (0.1 + F.slant) + (lo ? -1 : 1) * (op + 0.0004) * Math.sqrt(Math.max(0, 1 - u * u * 0.92)),
                dx = x,
                dy = y - EYE[1];
              return [s * (EYE[0] + x), y, EYE[2] + Math.sqrt(Math.max(0, 0.0146 ** 2 - dx * dx - dy * dy))];
            }),
            t => (lo ? 0.0004 : F.f ? 0.0014 : 0.001) * (0.4 + Math.sin(t * Math.PI) * 0.6),
            4,
          ),
        ),
        '#150d0a',
        [0, 0.8, 0, 0],
      );
  // eyebrows: short hairs that follow the ridge
  H(
    keep('brow' + JSON.stringify([F, o.race]), () =>
      merge(
        [-1, 1].flatMap(s =>
          Array.from({ length: 13 }, (_, i) => {
            const t = i / 12,
              x = lerp(0.0095, 0.049, t),
              y = 0.1375 + Math.sin(t * 2.3) * 0.0055 - t * 0.004 - Math.min(1, F.brow) * 0.001 + F.slant * t * 0.03,
              p = onto(f, [s * x, y, 0.09 - t * 0.03]),
              q = onto(f, [s * (x + 0.009), y + (t < 0.3 ? 0.0035 : -0.0005), 0.088 - t * 0.032]),
              N = grad(f, ...p);
            const big = o.race === 'dwarf' ? 1.5 : o.race === 'gnome' ? 1.7 : 1;
            if (big > 1 && !F.f) for (let k = 0; k < 3; k++) q[k] += N[k] * 0.006 * (big - 0.6);
            return tube(
              [p, p.map((e, k) => (e + q[k]) / 2 + N[k] * 0.0016), q],
              u => (F.f ? 0.0019 : 0.003 * big) * (1 - u * 0.75) * (1 - t * 0.35),
              4,
            );
          }),
        ),
      ),
    ),
    hair,
    mH,
  );
  for (const s of [-1, 1])
    if (o.ears)
      H(
        keep('point' + o.race + s, () => earGeo(s, o.race)),
        skin,
        mSk,
      );
  if (o.hairOn && o.race === 'halfling')
    H(
      keep('curls' + JSON.stringify([F, o.seed]), () => curlGeo(f, F, r)),
      hair,
      mH,
    );
  else if (o.hairOn)
    H(
      keep('hair' + JSON.stringify([F, o.style, o.seed]), () => hairGeo(f, F, o.style, r)),
      hair,
      mH,
    );
  if (o.tail) {
    const T = { bun: bunGeo, braid: braidGeo, loose: looseGeo, mane: maneGeo, plaits: plaitsGeo }[o.hairdo] || tailGeo;
    H(
      keep('tail' + o.hairdo + o.seed + o.race, () => T(r, f)),
      hair,
      mH,
      ['braid', 'loose', 'mane', 'plaits'].includes(o.hairdo) ? 'nape' : 5,
    );
  }
  if (o.beard) beardGeo(H, f, F, o, hair, mH, rng(o.seed + 31));
}
function hairGeo(f, F, style, r) {
  const out = [],
    long = style === 'long',
    up = F.f && !F.boy,
    line = (x, z) => (up ? 0.176 : 0.183) - Math.abs(x) * (up ? 0.25 : 0.1);
  // a dark cap under the locks, so that no scalp shows through
  const capF = (x, y, z) => {
    if (style === 'tonsure' && y > 0.178) return 0.02 + (y - 0.178);
    const e = f(x, y, z) - 0.0055,
      ax = Math.abs(x),
      edge =
        z > 0.02
          ? line(x, z) - 0.004 - Math.max(0, 0.05 - z) * 0.5 - clamp((ax - 0.052) / 0.02, 0, 1) * 0.035
          : z > -0.03
            ? lerp(0.118, 0.143, (z + 0.03) / 0.05)
            : 0.052 + (z + 0.03) * -0.2;
    return smax(e, edge - y + (ax > 0.064 && y < 0.1 ? 0.03 : 0) + (ax > 0.066 && z > -0.042 && z < 0.03 && y < 0.147 ? 0.08 : 0), 0.003);
  };
  out.push(
    sculpt(capF, lines(-0.092, [0.092, 0.0125]), lines(0.03, [0.262, 0.0125]), lines(-0.128, [0.1, 0.0125]), {
      ao: 0.01,
      tint: () => 0.42,
    }),
  );
  const flow = up
    ? p => {
        if (p[2] > 0.02 && p[1] < 0.215) return [p[0] * 0.9, 0.05, -0.075];
        const k = [0 - p[0], 0.118 - p[1], -0.118 - p[2]];
        return p[2] > -0.03 ? [p[0] * 0.5 + Math.sign(p[0]) * 0.02, p[1] > 0.2 ? 0.002 : -0.03, -0.09] : k;
      }
    : p => {
        if (p[2] > 0.035 && p[1] < 0.228) return [p[0] * 0.5 + 0.03, 0.085, -0.06];
        const top = clamp((p[1] - 0.17) / 0.04, 0, 1);
        return [p[0] * lerp(0.1, 0.5, top), lerp(-0.075, -0.012, top) - (p[2] < -0.05 ? 0.09 : 0), lerp(-0.05, -0.1, top)];
      };
  const roots = [];
  for (let i = 0; i < 17; i++) {
    const x = (i / 16 - 0.5) * 0.122;
    roots.push([x, line(x) + 0.001, 0.095, 1]);
  } // hairline
  for (let row = 0; row < 5; row++)
    for (let i = 0; i < 9; i++) roots.push([(i / 8 - 0.5) * 0.13 + (r() - 0.5) * 0.012, 0.235, 0.045 - row * 0.03 + (r() - 0.5) * 0.01, 0]); // crown
  for (const s of [-1, 1])
    for (let row = 0; row < 4; row++)
      for (let i = 0; i < 7; i++) roots.push([s * 0.09, 0.205 - row * 0.021 + (r() - 0.5) * 0.008, 0.04 - i * 0.021 - row * 0.004, 0]); // sides
  // temples
  if (!up)
    for (const s of [-1, 1])
      for (let row = 0; row < 4; row++)
        for (let i = 0; i < 3; i++) roots.push([s * 0.085, 0.22 - row * 0.017 + (r() - 0.5) * 0.006, 0.066 - i * 0.017 - row * 0.003, 0]);
  for (let row = 0; row < 4; row++) for (let i = 0; i < 8; i++) roots.push([(i / 7 - 0.5) * 0.12, 0.19 - row * 0.032, -0.13, 0]); // back
  for (const [x, y, z, front] of roots) {
    if (style === 'tonsure' && (y > 0.186 || front)) continue;
    if (style === 'hat' && (y > 0.19 || front)) continue;
    const p = onto(f, [x, y, z]);
    if (capF(...p) > 0.002 && !front) continue;
    const n = up ? 0.1 + r() * 0.04 : front ? 0.075 + r() * 0.025 : 0.05 + r() * 0.025 + (long ? 0.03 : 0),
      wave = (r() - 0.5) * 0.03,
      lift = up ? 0.0028 : front ? 0.013 : 0.0065;
    const P = lock(
      f,
      p,
      (q, t) => {
        const d = flow(q, t);
        return [d[0] + wave * Math.sin(t * 3 + x * 40), d[1], d[2]];
      },
      n,
      t => 0.003 + Math.sin(Math.min(1, t * 1.25) * 2.6) * lift + r() * 0.001,
      5,
    );
    const w = (up ? 0.0088 : 0.0072) * (0.8 + r() * 0.45),
      sh = 0.72 + r() * 0.55;
    out.push(
      tube(P, t => w * (t < 0.15 ? 0.55 + t * 3 : 1) * (1 - Math.pow(t, up ? 5 : 2.4) * 0.9), 5, {
        flat: 0.42,
        up: q => grad(f, ...q, 0.004),
        tint: t => sh * lerp(0.7, 1.08, t),
      }),
    );
  }
  if (up && style !== 'tonsure')
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++) {
        // strands that frame the face, from the parting down past the cheek
        const a = i / 8,
          x0 = 0.004 + a * 0.034,
          p = onto(f, [s * x0, 0.222 - a * 0.012, 0.07 - a * 0.04]),
          L = 0.15 + a * 0.035 + r() * 0.02,
          w = 0.0095 * (0.8 + r() * 0.4),
          sh = 0.7 + r() * 0.5,
          P = [];
        for (let k = 0; k < 10; k++) {
          const t = k / 9,
            y = p[1] - t * t * L - t * 0.012,
            th = lerp(0.12, 1.18 + a * 0.42, Math.min(1, t * 2.1) ** 0.7),
            R = 0.079 + Math.sin(Math.min(1, t * 1.5) * 2.4) * 0.009 + a * 0.003,
            q = [s * Math.sin(th) * R, y, -0.006 + Math.cos(th) * R * 1.13],
            v = f(...q);
          const hi = k < 5 ? 0.0075 : 1;
          if (v < 0.004 || v > hi) {
            const N = grad(f, ...q, 0.003),
              h = v < 0.004 ? 0.004 : hi;
            for (let c = 0; c < 3; c++) q[c] += N[c] * (h - v);
          }
          P.push(k ? q : p);
        }
        out.push(
          tube(P, t => w * (t < 0.1 ? 0.6 : 1) * (1 - t ** 3 * 0.92), 5, {
            flat: 0.45,
            up: q => [q[0], 0.02, q[2]],
            tint: t => sh * lerp(0.78, 1.08, t),
          }),
        );
      }
  return merge(out);
}
/** The pointed part of an ear: a blade that sweeps out, up and back, hollowed on the outer side. */
function earGeo(s, race) {
  const [L, W, up, back, out] = {
      elf: [0.088, 0.0165, 0.6, 0.72, 0.42],
      halfelf: [0.046, 0.0165, 0.72, 0.55, 0.38],
      gnome: [0.056, 0.024, 0.5, 0.45, 0.8],
      halfling: [0.036, 0.0175, 0.8, 0.35, 0.6],
    }[race],
    n = Math.hypot(up, back, out),
    D = [out / n, up / n, -back / n],
    A = [0.0725, 0.112, -0.012];
  const at = (u, v) => {
    const t = v,
      a = (u - 0.5) * 2,
      w = W * (1 - t) ** 0.62 * (1 + Math.sin(t * 3.1) * 0.22) + 0.0006,
      bend = t * t * L * 0.22;
    return [
      s * (A[0] + D[0] * L * t - Math.cos(a * 1.5) * 0.0045 * (1 - t) + bend * 0.2),
      A[1] + D[1] * L * t + bend * 0.5 + a * w * (race === 'gnome' ? 0.85 : 0.8),
      A[2] + D[2] * L * t + a * w * -0.35 + Math.abs(a) * 0.001,
    ];
  };
  return sheet(8, 12, at, {
    th: 0.0042,
    both: true,
    inner: 0.8,
    c: [0, 0.1, 0],
    tint: (u, v) => {
      const e = Math.abs(u - 0.5) * 2,
        q = lerp(0.62, 1.02, smooth(clamp((e - 0.35) / 0.5, 0, 1))),
        k = lerp(q, 1, v);
      return [k * 1.04, k * 0.92, k * 0.89];
    },
  });
}
/** Short curls that cover the whole head. */
function curlGeo(f, F, r) {
  const out = [],
    cov = (x, y, z) => {
      const ax = Math.abs(x),
        lo = z > 0.02 ? 0.176 - ax * 0.3 : z > -0.03 ? (ax > 0.06 ? 0.138 : 0.13) : 0.058;
      return y > lo;
    };
  out.push(
    sculpt(
      (x, y, z) => {
        const lo = z > 0.02 ? 0.174 - Math.abs(x) * 0.3 : z > -0.03 ? 0.136 : 0.055;
        return smax(f(x, y, z) - 0.009, lo - y, 0.004);
      },
      lines(-0.092, [0.092, 0.0125]),
      lines(0.03, [0.262, 0.0125]),
      lines(-0.128, [0.1, 0.0125]),
      { ao: 0.01, tint: () => 0.42 },
    ),
  );
  for (let i = 0; i < 260; i++) {
    const h = 1 - (i / 260) * 1.55,
      a = i * 2.39996,
      R = Math.sqrt(Math.max(0, 1 - h * h)),
      p = onto(f, [Math.sin(a) * R * 0.085, 0.152 + h * 0.095, -0.018 + Math.cos(a) * R * 0.1]);
    if (!cov(...p)) continue;
    const N = grad(f, ...p, 0.003),
      T0 = Math.abs(N[1]) > 0.8 ? [1, 0, 0] : [-N[2], 0, N[0]],
      l = Math.hypot(...T0),
      T = T0.map(e => e / l),
      B = [N[1] * T[2] - N[2] * T[1], N[2] * T[0] - N[0] * T[2], N[0] * T[1] - N[1] * T[0]],
      q = r() * 6.28,
      d = r() > 0.5 ? 1 : -1,
      c = 0.0135 + r() * 0.006,
      tw = 3.4 + r() * 2.2,
      sh = 0.7 + r() * 0.55;
    out.push(
      tube(
        Array.from({ length: 9 }, (_, k) => {
          const t = k / 8,
            A = q + d * t * tw,
            w = c * (1 - t * 0.5);
          return p.map((e, j) => e + T[j] * Math.cos(A) * w + B[j] * Math.sin(A) * w + N[j] * (0.007 + Math.sin(t * 2.6) * 0.011));
        }),
        t => 0.0066 * (t < 0.1 ? 0.6 : 1) * (1 - t ** 3 * 0.85),
        4,
        { tint: t => sh * lerp(0.72, 1.12, t) },
      ),
    );
  }
  return merge(out);
}
/** Long, straight hair that falls behind the ears to the shoulder blades. */
function maneGeo(r, f) {
  const out = [];
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 17; i++) {
      const a = Math.PI + (i / 16 - 0.5) * (2.75 - j * 0.25),
        s = Math.sin(a),
        c = Math.cos(a),
        p = onto(f, [s * 0.09, 0.2 - j * 0.035, c * 0.1 - 0.01]),
        L = 0.37 + r() * 0.05 - Math.abs(i - 8) * 0.009,
        w = (r() - 0.5) * 0.012;
      out.push(
        tube(
          Array.from({ length: 10 }, (_, k) => {
            const t = k / 9,
              o = 0.006 + j * 0.003 + Math.sin(Math.min(1, t * 1.6) * 2) * 0.012 + smooth(clamp((t - 0.35) / 0.4, 0, 1)) * 0.03;
            return [p[0] + s * o * 0.8 + w * t, p[1] - t * L, p[2] + c * o - t * 0.03];
          }),
          t => 0.0115 * (t < 0.08 ? 0.6 : 1) * (1 - t ** 5 * 0.85),
          5,
          { flat: 0.45, up: () => [s, 0, c], tint: t => (0.74 + r() * 0.35) * lerp(0.85, 1.05, t) },
        ),
      );
    }
  return merge(out);
}
/** Two heavy plaits that hang down in front of the shoulders. */
function plaitsGeo(r) {
  const out = [];
  for (const s of [-1, 1]) {
    const mid = t => [
      s * (0.078 + Math.sin(Math.min(1, t * 1.6) * 1.57) * 0.018),
      0.1 - t * 0.3,
      0.0 + Math.sin(Math.min(1, t * 1.7) * 1.57) * 0.098,
    ];
    for (let k = 0; k < 3; k++)
      out.push(
        tube(
          Array.from({ length: 24 }, (_, i) => {
            const t = i / 23,
              a = t * 17 + k * 2.094,
              w = 0.0105 * (1 - t * 0.3),
              m = mid(t);
            return [m[0] + Math.sin(a) * w, m[1], m[2] + Math.sin(a * 2) * w * 0.6];
          }),
          t => 0.0112 * (1 - t * 0.3),
          6,
          { tint: t => 0.72 + 0.4 * Math.sin(t * 17 + k * 2.1) ** 2 },
        ),
      );
    const e = mid(1);
    out.push(
      tube(
        [
          [e[0], e[1] + 0.004, e[2]],
          [e[0], e[1] - 0.016, e[2]],
        ],
        0.013,
        7,
        { tint: () => 0.25 },
      ),
    );
    for (let i = 0; i < 5; i++)
      out.push(
        tube(
          [
            [e[0], e[1] - 0.012, e[2]],
            [e[0] + (i - 2) * 0.005, e[1] - 0.055, e[2]],
          ],
          t => 0.006 * (1 - t * 0.9),
          4,
        ),
      );
  }
  return merge(out);
}
/** Hair pinned up in a coil at the back of the head. */
function bunGeo(r) {
  const out = [];
  for (let k = 0; k < 3; k++)
    out.push(
      tube(
        Array.from({ length: 16 }, (_, i) => {
          const a = (i / 16) * 6.283,
            R = 0.03 - k * 0.0095;
          return [Math.sin(a) * R, 0.135 + Math.cos(a) * R, -0.118 - k * 0.0125 + Math.sin(a * 5 + k) * 0.0015];
        }),
        0.0135,
        7,
        { closed: true, tint: t => 0.75 + 0.35 * Math.sin(t * 40 + k * 2) ** 2 },
      ),
    );
  return merge(out);
}
/** One thick plait that hangs down the back. */
function braidGeo(r) {
  const out = [],
    n = 24;
  for (let k = 0; k < 3; k++)
    out.push(
      tube(
        Array.from({ length: n }, (_, i) => {
          const t = i / (n - 1),
            a = t * 19 + k * 2.094,
            w = 0.0125 * (1 - t * 0.45);
          return [Math.sin(a) * w, 0.125 - t * 0.34, -0.115 - Math.sin(Math.min(1, t * 1.7) * 1.6) * 0.045 + Math.sin(a * 2) * w * 0.55];
        }),
        t => 0.0118 * (1 - t * 0.45),
        6,
        { tint: t => 0.72 + 0.4 * Math.sin(t * 19 + k * 2.1) ** 2 },
      ),
    );
  out.push(
    tube(
      [
        [0, -0.21, -0.16],
        [0, -0.225, -0.16],
      ],
      0.0105,
      7,
      { tint: () => 0.25 },
    ),
  );
  for (let i = 0; i < 5; i++)
    out.push(
      tube(
        [
          [0, -0.22, -0.16],
          [(i - 2) * 0.003, -0.245, -0.16],
          [(i - 2) * 0.005, -0.275 - r() * 0.01, -0.157],
        ],
        t => 0.005 * (1 - t * 0.9),
        4,
      ),
    );
  return merge(out);
}
/** Loose hair to the shoulders. */
function looseGeo(r, f) {
  const out = [];
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 15; i++) {
      const a = Math.PI + (i / 14 - 0.5) * (3.6 - j * 0.3),
        s = Math.sin(a),
        c = Math.cos(a),
        y0 = 0.185 - j * 0.03,
        p = onto(f, [s * 0.09, y0, c * 0.1 - 0.01]),
        L = 0.2 + r() * 0.05 - Math.abs(i - 7) * 0.004,
        w = (r() - 0.5) * 0.02;
      out.push(
        tube(
          Array.from({ length: 8 }, (_, k) => {
            const t = k / 7,
              o = 0.006 + j * 0.003 + Math.sin(t * 2.6) * 0.016 + t * 0.012;
            return [p[0] + s * o + w * t + Math.sin(t * 7 + i) * 0.003, p[1] - t * L, p[2] + c * o - t * 0.012];
          }),
          t => 0.0115 * (t < 0.1 ? 0.6 : 1) * (1 - t ** 4 * 0.85),
          5,
          { flat: 0.5, up: () => [s, 0, c], tint: t => (0.7 + r() * 0.45) * lerp(0.85, 1.05, t) },
        ),
      );
    }
  return merge(out);
}
function tailGeo(r) {
  const out = [
    tube(
      [
        [-0.013, 0.118, -0.118],
        [0, 0.121, -0.122],
        [0.013, 0.118, -0.118],
      ],
      0.012,
      7,
      { tint: () => 0.55 },
    ),
  ];
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * 6.28,
      q = i ? 0.011 : 0,
      sw = (r() - 0.5) * 0.02;
    out.push(
      tube(
        [0, 0.16, 0.36, 0.6, 0.82, 1].map(t => [
          Math.cos(a) * q * (1 + Math.sin(t * 3) * 0.9) + sw * t,
          0.118 - t * (0.19 + (i % 4) * 0.012) + Math.sin(a) * q * (1 - t),
          -0.118 - Math.sin(Math.min(1, t * 1.9) * 1.6) * 0.034 + t * 0.012 + Math.sin(a) * q,
        ]),
        t => 0.0095 * (1 - t ** 3 * 0.9),
        5,
        { tint: t => (0.75 + r() * 0.4) * lerp(1, 0.85, t) },
      ),
    );
  }
  return merge(out);
}
function beardGeo(H, f, F, o, hair, mH, r) {
  if (o.beardS) return longBeard(H, f, o, hair, mH, r);
  const L = o.beard;
  H(
    keep('beard' + JSON.stringify([F, L, o.seed]), () => {
      const out = [];
      for (let row = 0; row < 5; row++)
        for (let i = 0; i < 17; i++) {
          const a = (i / 16 - 0.5) * 2.5,
            t = row / 4,
            y = lerp(0.062, 0.004, t) + Math.abs(a) * lerp(0.024, 0.022, t),
            p = onto(f, [Math.sin(a) * 0.075, y, 0.02 + Math.cos(a) * 0.075]);
          if (Math.abs(p[0]) < 0.021 && p[1] > 0.036) continue;
          const n = (0.028 + 0.032 * L * (0.35 + t)) * (1 - Math.abs(a) * 0.28) * (0.85 + r() * 0.3),
            P = lock(
              f,
              p,
              (q, u) => [-q[0] * 0.35 * L + (r() - 0.5) * 0.02, -0.1, lerp(0.055, -0.012, u) * (L > 1.5 ? 0.8 : 1)],
              n,
              u => 0.004 + Math.sin(u * 2.4) * 0.0075,
              L > 1.5 ? 6 : 4,
            ),
            w = 0.0088 * (0.85 + r() * 0.4),
            sh = 0.68 + r() * 0.6;
          out.push(
            tube(P, u => w * (1 - Math.pow(u, 2.2) * 0.9), 5, { flat: 0.55, up: () => [0, 0, 1], tint: u => sh * lerp(0.68, 1.1, u) }),
          );
        }
      for (const s of [-1, 1])
        for (let i = 0; i < 5; i++) {
          const x = 0.003 + i * 0.0055,
            p = onto(f, [s * x, 0.0675 - i * 0.0004, 0.1]);
          out.push(
            tube(
              lock(
                f,
                p,
                (q, u) => [s * (0.05 + u * 0.02), -0.028 - u * 0.075, -0.02],
                0.028 + i * 0.002 + L * 0.004,
                u => 0.0045 + Math.sin(u * 2.6) * 0.003,
                4,
              ),
              u => 0.0058 * (1 - u ** 2.5 * 0.85),
              5,
              {
                flat: 0.7,
                up: () => [0, 0, 1],
                tint: u => (0.75 + r() * 0.4) * lerp(0.8, 1.1, u),
              },
            ),
          );
        }
      return merge(out);
    }),
    hair,
    mH,
  );
  if (L > 1.5)
    for (const s of [-1, 0, 1]) {
      const P = Array.from({ length: 9 }, (_, i) => {
        const t = i / 8;
        return [s * (0.022 - t * 0.006), 0.002 - t * 0.15, 0.08 + Math.sin(t * 2.2) * 0.022];
      });
      H(
        tube(P, t => (0.0125 + Math.abs(Math.sin(t * 14)) * 0.0045) * (1 - t * 0.35), 7),
        hair,
        mH,
      );
      H(tube([P[6], P[7]], 0.0125, 8), '#b48a3c', [1, 0.34, 0, 0]);
    }
}
/** Beards that hang on the chest. 'wizard' is long and narrow, 'dwarf' is broad with plaits, and 'gnome' is short and pointed. */
function longBeard(H, f, o, hair, mH, r) {
  const [LN, WD, rows, cols] = { wizard: [0.27, 0.5, 7, 23], dwarf: [0.25, 1.15, 7, 25], gnome: [0.105, 0.32, 7, 19] }[o.beardS],
    dw = o.beardS === 'dwarf';
  H(
    keep('lbeard' + JSON.stringify([o.beardS, o.seed, o.race, o.sex]), () => {
      const out = [];
      for (let row = 0; row < rows; row++)
        for (let i = 0; i < cols; i++) {
          const q = i / (cols - 1) - 0.5,
            a = q * (o.beardS === 'gnome' ? 1.9 : 2.7),
            t = row / (rows - 1),
            y = lerp(0.066, -0.002, t) + Math.abs(a) * 0.026,
            p = onto(f, [Math.sin(a) * 0.078, y, 0.02 + Math.cos(a) * 0.078]);
          if (Math.abs(p[0]) < 0.021 && p[1] > 0.036) continue;
          const L = LN * (1 - Math.abs(q) * (dw ? 0.85 : 1.35)) * (0.55 + t * 0.5) * (0.88 + r() * 0.2),
            X = p[0] * WD * (dw ? 1.35 : 1),
            w = 0.0088 * (0.85 + r() * 0.45),
            sh = 0.66 + r() * 0.55,
            wv = r() * 6,
            z1 = 0.1 - Math.abs(q) * 0.055 + (1 - t) * 0.013 + r() * 0.008;
          if (L < 0.02) continue;
          out.push(
            tube(
              Array.from({ length: 7 }, (_, k) => {
                const u = k / 6,
                  e = smooth(Math.min(1, u * 1.9)),
                  W = Math.sin(u * 6 + wv) * 0.0035 * u;
                const Y = p[1] - u ** 1.15 * L;
                let c = [lerp(p[0], X * (1 - u * u * (dw ? 0.3 : 0.62)), e) + W, Y, lerp(p[2] + 0.004, z1, e) - (dw ? 0 : u * u * 0.012)];
                const near = smooth(clamp((Y + 0.02) / 0.03, 0, 1));
                if (near > 0) {
                  const h = 0.003 + Math.min(1, u * 3) * (0.007 + r() * 0.003);
                  for (let n = 0; n < 2; n++) {
                    const N = grad(f, ...c, 0.003),
                      d = (h - f(...c)) * near;
                    c = c.map((v, j) => v + N[j] * d);
                  }
                }
                return c;
              }),
              u => w * (u < 0.1 ? 0.75 : 1.2) * (1 - u ** 2.6 * 0.9),
              4,
              { flat: 0.55, up: () => [0, 0, 1], tint: u => sh * lerp(0.7, 1.08, u) },
            ),
          );
        }
      for (const s of [-1, 1])
        for (let i = 0; i < 7; i++) {
          const x = 0.002 + i * 0.0045,
            p = onto(f, [s * x, 0.0675 - i * 0.0004, 0.1]),
            L = o.beardS === 'gnome' ? 0.04 : 0.085 + i * 0.004;
          out.push(
            tube(
              Array.from({ length: 7 }, (_, k) => {
                const u = k / 6;
                return [
                  p[0] + s * Math.sin(u * 1.5) * (o.beardS === 'gnome' ? 0.036 : 0.028),
                  p[1] - (o.beardS === 'gnome' ? u * 0.006 - u * u * 0.014 : u ** 1.3 * L),
                  p[2] + 0.006 + Math.sin(u * 2.6) * 0.009 + (dw ? u * 0.004 : 0),
                ];
              }),
              u => 0.0066 * (1 - u ** 2.5 * 0.88),
              5,
              { flat: 0.7, up: () => [0, 0, 1], tint: u => (0.78 + r() * 0.35) * lerp(0.8, 1.12, u) },
            ),
          );
        }
      return merge(out);
    }),
    hair,
    mH,
  );
  if (dw)
    for (const s of [-1, 1]) {
      const m = t => [s * (0.05 - t * 0.012), -0.005 - t * 0.235, 0.112 + Math.sin(t * 2.4) * 0.013];
      for (let k = 0; k < 3; k++)
        H(
          keep('bplait' + s + k, () =>
            tube(
              Array.from({ length: 20 }, (_, i) => {
                const t = i / 19,
                  a = t * 15 + k * 2.094,
                  c = m(t),
                  w = 0.009;
                return [c[0] + Math.sin(a) * w, c[1], c[2] + Math.sin(a * 2) * w * 0.55];
              }),
              0.0095,
              6,
              { tint: t => 0.78 + 0.4 * Math.sin(t * 15 + k * 2.1) ** 2 },
            ),
          ),
          hair,
          mH,
        );
      for (const t of [0.42, 0.93]) H(tube([m(t - 0.035), m(t + 0.035)], 0.0175, 10), '#b48a3c', [1, 0.34, 0, 0]);
    }
}
/** Join tinted geometries into one. */
export function merge(L) {
  let c = 0;
  const p = [],
    n = [],
    t = [],
    ix = [];
  for (const q of L) {
    const a = q.attributes,
      k = a.position.count;
    for (const e of a.position.array) p.push(e);
    for (const e of a.normal.array) n.push(e);
    if (a.tint) for (const e of a.tint.array) t.push(e);
    else for (let i = 0; i < k * 3; i++) t.push(1);
    for (const e of q.index.array) ix.push(e + c);
    c += k;
  }
  return geo(p, ix, n, t);
}

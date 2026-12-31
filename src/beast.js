// Sculpted monsters: bones, and living bodies of muscle, fat, fur and claw. All of them are built for the skeletons in models.js.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './util.js';
import { smin, smax, cap, ell, lines, grad, sculpt, sheet, tube, rbox } from './sculpt.js';
import { mat } from './builder.js';
import { head, merge, rng } from './face.js';

const PI = Math.PI,
  TAU = PI * 2,
  memo = new Map(),
  once = (k, f) => {
    if (!memo.has(k)) memo.set(k, f());
    return memo.get(k);
  };
const g = (v, s) => Math.exp(-(v / s) * (v / s)),
  SIDE = [
    [-1, 6, 7, 8, 12, 13, 14],
    [1, 9, 10, 11, 15, 16, 17],
  ];
const mBone = [0, 0.7, 0, 13],
  mSkin = [0, 0.62, 0, 13],
  mFur = [0, 0.85, 0, 14],
  mL = [0, 0.62, 0, 12],
  mW = [0, 0.92, 0, 17],
  mClaw = [0, 0.35, 0, 0];
const HM = mat(0, 1.58, 0.01);

/** A living shape made of parts. Each part is [bone, 'c' | 'e', numbers…]: a tapered capsule or an ellipsoid. Vertices follow the nearest two bones. */
function flesh(b, key, parts, box, col, mr, { k = 0.035, res = 0.0135, bump, tint, ao = 0.03, dark = 0.42, blend = 0.055, cut } = {}) {
  const d1 = (p, x, y, z) =>
    p[1] === 'c' ? cap(x, y, z, p[2], p[3], p[4], p[5], p[6], p[7], p[8], p[9]) : ell(x, y, z, p[2], p[3], p[4], p[5], p[6], p[7]);
  // Arms are kept clear of the hips, so that the skin does not web between them.
  const arm = i => i >= 6 && i <= 11 && !key.startsWith('quad'),
    arms = parts.filter(p => arm(p[0])),
    trunk = parts.filter(p => !arm(p[0])),
    sum = (L, x, y, z) => {
      let d = 9;
      for (const p of L) {
        const e = d1(p, x, y, z);
        d = d > 8 ? e : e < d + k ? smin(d, e, k) : d;
      }
      return d;
    };
  const f = (x, y, z) => {
    let d = sum(trunk, x, y, z);
    if (arms.length && Math.abs(x) > 0.06) {
      const e = sum(arms, x, y, z),
        q = smooth(clamp((y - 1.19) / 0.1, 0, 1));
      d = q >= 1 ? smin(d, e, k) : lerp(Math.min(e, smax(d, 0.032 - e, 0.01)), smin(d, e, k), q);
    }
    if (cut && d < 0.1) d = cut(d, x, y, z);
    return bump && d < 0.05 ? d + bump(x, y, z) : d;
  };
  const G = once(key, () => {
    const L = (a, z) => lines(a, [z, res]);
    return sculpt(f, L(box[0], box[1]), L(box[2], box[3]), L(box[4], box[5]), { ao, dark, tint });
  });
  const w = (x, y, z) => {
    let a = 9,
      A = 0,
      c = 9,
      C = 0;
    const L = y >= 1.22 || !arms.length ? parts : Math.abs(x) > 0.06 && sum(arms, x, y, z) < 0.02 ? arms : trunk;
    for (const p of L) {
      const e = d1(p, x, y, z);
      if (p[0] === A && e < a) a = e;
      else if (p[0] !== A && e < a) {
        c = a;
        C = A;
        a = e;
        A = p[0];
      } else if (p[0] !== A && e < c) {
        c = e;
        C = p[0];
      }
    }
    return c > 8 || (y < 1.22 && arm(A) !== arm(C)) ? [A, A, 0] : [A, C, 0.5 * (1 - clamp((c - a) / blend, 0, 1))];
  };
  b.add(G, null, col, mr, w);
  return f;
}
/** A smooth line of `n` points through the given ones. */
const curve = (P, n = 14) =>
  new THREE.CatmullRomCurve3(
    P.map(p => new THREE.Vector3(...p)),
    false,
    'centripetal',
  )
    .getPoints(n - 1)
    .map(p => [p.x, p.y, p.z]);
const mirror = L =>
  L.flatMap(p =>
    [-1, 1].map(s => {
      const q = p.slice();
      q[0] = Array.isArray(p[0]) ? p[0][s < 0 ? 0 : 1] : p[0];
      q[2] *= s;
      if (p[1] === 'c') q[5] *= s;
      return q;
    }),
  );
const claw = (P, r) => tube(P.length > 2 ? curve(P, 6) : P, t => r * (1 - t * 0.93), 6, { tint: t => lerp(0.7, 1.25, t) });
/** Short hairs lying on a surface: from n points chosen by `at`, each running along `dir`. */
const fur = (f, n, at, dir, len, w, r, lift = 0.5) => {
  const L = [];
  for (let i = 0; i < n; i++) {
    let p = at(r, i);
    for (let j = 0; j < 4; j++) {
      const N = grad(f, ...p, 0.004),
        v = f(...p);
      p = p.map((e, c) => e - N[c] * v);
    }
    if (Math.abs(f(...p)) > 0.012) continue;
    const N = grad(f, ...p, 0.004),
      d = dir(p),
      l = len * (0.65 + r() * 0.7),
      sh = 0.6 + r() * 0.6,
      m = c => p.map((e, q) => e + (d[q] + N[q] * lift + (r() - 0.5) * 0.25) * l * c);
    L.push(
      tube([p, m(0.5), m(1).map((e, q) => e + (q === 1 ? -l * 0.12 : 0))], t => w * (1 - t * 0.9), 3, {
        tint: t => sh * lerp(0.6, 1.15, t),
      }),
    );
  }
  return merge(L);
};

// ---- bones ----
export const skull = () =>
  once('skull', () => {
    const f = (X, y, z) => {
      const x = Math.abs(X);
      let d = ell(x, y, z, 0, 0.158, -0.02, 0.071, 0.076, 0.09);
      d = smin(d, ell(x, y, z, 0, 0.14, 0.03, 0.056, 0.05, 0.045), 0.025);
      d = smin(d, ell(x, y, z, 0, 0.075, 0.045, 0.032, 0.035, 0.035), 0.025);
      d = smin(d, cap(x, y, z, 0.046, 0.1, 0.05, 0.067, 0.1, -0.005, 0.0085, 0.006), 0.012);
      d = smin(d, cap(x, y, z, 0.008, 0.138, 0.08, 0.046, 0.139, 0.062, 0.0085, 0.008), 0.012);
      d = smin(d, cap(x, y, z, 0, 0.125, 0.08, 0, 0.105, 0.094, 0.006, 0.005), 0.008);
      d = smax(d, -ell(x, y, z, 0.029, 0.1175, 0.083, 0.0195, 0.0165, 0.032), 0.006);
      d = smax(
        d,
        -smin(ell(x, y, z, 0.0065, 0.083, 0.088, 0.006, 0.012, 0.02), ell(x, y, z, 0, 0.092, 0.09, 0.005, 0.011, 0.018), 0.004),
        0.004,
      );
      d = smax(d, -ell(x, y, z, 0.062, 0.068, 0.02, 0.018, 0.026, 0.034), 0.012);
      d = smax(d, -ell(x, y, z, 0.067, 0.135, 0.028, 0.009, 0.025, 0.022), 0.012);
      return d + Math.sin(x * 70 + y * 40) * Math.sin(z * 60) * 0.0008;
    };
    return sculpt(f, lines(-0.082, [0.082, 0.0052]), lines(0.032, [0.245, 0.0052]), lines(-0.12, [0.02, 0.0075], [0.105, 0.0045]), {
      ao: 0.014,
      dark: 0.3,
      tint: (x, y, z) => 0.85 + 0.15 * Math.sin(x * 50 + y * 30) * Math.sin(z * 45 + y * 20),
    });
  });
const jaw = () =>
  once('jaw', () => {
    const f = (X, y, z) => {
      const x = Math.abs(X);
      let d = cap(x, y, z, 0.047, 0.022, 0.016, 0.057, 0.088, 0.0, 0.0105, 0.009);
      d = smin(d, cap(x, y, z, 0.048, 0.022, 0.016, 0.016, 0.006, 0.066, 0.009, 0.0095), 0.01);
      return smin(d, ell(x, y, z, 0, 0.006, 0.068, 0.018, 0.011, 0.009), 0.01);
    };
    return sculpt(f, lines(-0.075, [0.075, 0.0052]), lines(-0.012, [0.102, 0.0052]), lines(-0.02, [0.085, 0.0052]), {
      ao: 0.01,
      dark: 0.4,
    });
  });
/** The bare skeleton of a man. `H` places things on the head. */
export function bones(b, H, o) {
  const c = o.ember ? '#54453a' : '#94866a',
    add = (q, bone = 0, m = null, col = c, mr = mBone) => b.add(q, m, col, mr, bone),
    long = (P, r, bone, k = 1.75) => {
      add(
        tube(curve(P, 15), t => r * (1 + (k - 1) * 0.72 * (g(t, 0.1) + g(t - 1, 0.1)) - 0.12 * Math.sin(t * PI)), 8, {
          tint: t => 0.55 + 0.45 * Math.sin(t * PI) ** 0.5,
        }),
        bone,
      );
      for (const p of [P[0], P[P.length - 1]])
        for (const s of [-1, 1])
          add(
            once('knob', () => new THREE.SphereGeometry(1, 9, 7)),
            bone,
            mat(p[0] + s * r * k * 0.42, p[1], p[2], 0, 0, 0, r * k * 0.72, r * k * 0.8, r * k * 0.95),
          );
    };
  // spine, ribs and breastbone
  for (let i = 0; i < 19; i++) {
    const y = 0.985 + i * 0.034,
      z = -0.045 + Math.sin((i / 15) * 3.1) * -0.018 + (i < 4 ? 0.02 - i * 0.004 : 0),
      n = y < 1.12 ? 2 : y < 1.51 ? 3 : 4,
      R = lerp(0.031, 0.02, Math.min(1, i / 15));
    add(
      once('vert', () => {
        const f = (x, y, z) => {
          let d = smax(Math.hypot(x, z * 1.15) - 0.8 + Math.cos(y * 3) * -0.12, Math.abs(y) - 0.62, 0.2);
          d = smin(d, cap(x, y, z, 0, 0, -0.6, 0, -0.45, -1.9, 0.26, 0.14), 0.2);
          return smin(d, cap(Math.abs(x), y, z, 0.5, 0, -0.5, 1.5, 0.1, -0.9, 0.22, 0.14), 0.2);
        };
        return sculpt(f, lines(-1.8, [1.8, 0.27]), lines(-1, [0.9, 0.25]), lines(-2.3, [1.1, 0.27]), { ao: 0.3, dark: 0.35 });
      }),
      n,
      mat(0, y, z, 0, 0, 0, R, 0.0255, R),
    );
  }
  for (let i = 0; i < 9; i++)
    for (const s of [-1, 1]) {
      const y0 = 1.445 - i * 0.037,
        k = Math.sin(((i + 1.6) / 10.5) * PI),
        rx = 0.072 + k * 0.076,
        rz = 0.06 + k * 0.058,
        end = i < 6 ? 0.24 : 0.55 + (i - 6) * 0.5,
        dr = 0.045 + i * 0.006,
        P = Array.from({ length: 13 }, (_, j) => {
          const t = j / 12,
            a = lerp(PI - 0.16, end, t);
          return [
            s * Math.sin(a) * rx,
            y0 - Math.sin(t * 1.9) * dr + (t > 0.75 && i < 7 ? (t - 0.75) * 0.1 : 0),
            Math.cos(a) * rz + (a > 1.6 ? -0.006 : 0.012),
          ];
        });
      add(
        tube(P, t => 0.0078 * (1 - t * 0.25), 6, {
          flat: 0.62,
          up: p => [p[0], 0, p[2]],
          tint: t => 0.55 + 0.45 * Math.sin(Math.min(1, t + 0.15) * PI * 0.8),
        }),
        3,
      );
    }
  add(
    sheet(
      4,
      10,
      (u, v) => {
        const w = lerp(0.011, 0.019, v) + g(v - 0.92, 0.1) * 0.009;
        return [(u - 0.5) * 2 * w, lerp(1.2, 1.435, v), 0.13 - (v - 0.45) ** 2 * 0.1 - Math.abs(u - 0.5) * 0.008];
      },
      { th: 0.01 },
    ),
    3,
  );
  for (const s of [-1, 1]) {
    add(
      tube(
        [
          [s * 0.018, 1.44, 0.092],
          [s * 0.07, 1.462, 0.09],
          [s * 0.13, 1.468, 0.05],
          [s * 0.185, 1.468, 0.005],
        ],
        t => 0.0088 * (1 + g(t, 0.1) * 0.6 + g(t - 1, 0.12) * 0.7),
        7,
      ),
      3,
    );
    add(
      sheet(
        6,
        7,
        (u, v) => {
          const w = lerp(0.008, 0.062, v ** 0.7);
          return [
            s * (0.075 + (u - 0.1) * w * 1.15 + (1 - v) * 0.015),
            lerp(1.29, 1.45, v),
            -0.098 + u * 0.022 * v - Math.sin(v * 3) * 0.006,
          ];
        },
        { th: 0.007 },
      ),
      3,
    );
  }
  // hips
  add(
    once('pelvis', () => {
      const f = (X, y, z) => {
        const x = Math.abs(X);
        let d = ell(x, y, z, 0.078, 0.985, -0.012, 0.062, 0.062, 0.042);
        d = smax(d, -ell(x, y, z, 0.05, 1.005, 0.03, 0.052, 0.062, 0.04), 0.014);
        d = smin(d, ell(x, y, z, 0, 0.965, -0.06, 0.036, 0.055, 0.02), 0.02);
        d = smin(d, cap(x, y, z, 0.088, 0.925, 0.008, 0.012, 0.905, 0.05, 0.02, 0.0125), 0.018);
        return smin(d, cap(x, y, z, 0.07, 0.915, -0.01, 0.05, 0.865, 0.005, 0.017, 0.014), 0.016);
      };
      return sculpt(f, lines(-0.155, [0.155, 0.0088]), lines(0.835, [1.06, 0.0088]), lines(-0.095, [0.075, 0.0088]), {
        ao: 0.02,
        dark: 0.35,
      });
    }),
    1,
  );
  for (const [s, S, E, HA, HI, KN, FO] of SIDE) {
    long(
      [
        [s * 0.198, 1.44, 0],
        [s * 0.214, 1.33, 0.004],
        [s * 0.228, 1.22, 0],
        [s * 0.235, 1.165, 0],
      ],
      0.0135,
      S,
      1.9,
    );
    long(
      [
        [s * 0.226, 1.15, 0.004],
        [s * 0.238, 1.03, 0.018],
        [s * 0.24, 0.92, 0.026],
      ],
      0.0085,
      E,
      1.7,
    );
    long(
      [
        [s * 0.246, 1.165, -0.01],
        [s * 0.256, 1.03, -0.002],
        [s * 0.262, 0.92, 0.022],
      ],
      0.0085,
      E,
      1.7,
    );
    long(
      [
        [s * 0.088, 0.925, 0],
        [s * 0.118, 0.9, 0],
        [s * 0.114, 0.72, 0.014],
        [s * 0.11, 0.525, 0.008],
      ],
      0.0175,
      HI,
      1.85,
    );
    long(
      [
        [s * 0.108, 0.492, 0.008],
        [s * 0.11, 0.3, 0.004],
        [s * 0.11, 0.082, -0.008],
      ],
      0.0155,
      KN,
      1.7,
    );
    long(
      [
        [s * 0.133, 0.47, -0.006],
        [s * 0.137, 0.28, -0.012],
        [s * 0.132, 0.085, -0.014],
      ],
      0.0065,
      KN,
      1.6,
    );
    add(rbox(0.45, 4), KN, mat(s * 0.11, 0.512, 0.036, 0, 0, 0, 0.034, 0.038, 0.02));
    const full = s < 0 ? o.wpn && !o.wpn.endsWith('bow') : 1;
    add(rbox(0.4, 4), HA, mat(s * 0.25, 0.905, 0.022, 0, 0, 0, 0.026, 0.032, 0.05));
    for (let i = 0; i < 4; i++) {
      const z = 0.068 - i * 0.019,
        K = full
          ? [
              [0.254, 0.895],
              [0.271, 0.862],
              [0.264, 0.84],
              [0.243, 0.838],
              [0.23, 0.85],
            ]
          : [
              [0.254, 0.895],
              [0.262, 0.855],
              [0.257, 0.82],
              [0.246, 0.795],
              [0.235, 0.782],
            ];
      for (let j = 0; j < 4; j++)
        add(
          tube(
            [
              [s * K[j][0], K[j][1], lerp(0.045, z, Math.min(1, j * 0.6 + 0.4))],
              [s * K[j + 1][0], K[j + 1][1], z],
            ],
            t => 0.0052 * (1 + g(t, 0.2) * 0.35 + g(t - 1, 0.2) * 0.35),
            5,
          ),
          HA,
        );
    }
    add(
      tube(
        [
          [s * 0.245, 0.9, 0.055],
          [s * 0.23, 0.872, 0.078],
          [s * 0.222, 0.85, 0.072],
        ],
        0.0055,
        5,
      ),
      HA,
    );
    add(rbox(0.4, 4), FO, mat(s * 0.111, 0.042, -0.03, 0.2, 0, 0, 0.036, 0.052, 0.064));
    for (let i = 0; i < 5; i++) {
      const x = s * (0.111 + (i - 2) * 0.0125),
        L = 0.135 - Math.abs(i - 1) * 0.012;
      add(
        tube(
          [
            [lerp(s * 0.111, x, 0.5), 0.05, 0.01],
            [x, 0.034, 0.06],
            [x + s * (i - 2) * 0.003, 0.014, 0.1],
            [x + s * (i - 2) * 0.004, 0.009, L],
          ],
          t => 0.0072 * (1 + g(t - 0.62, 0.08) * 0.4) * (1 - t * 0.25),
          5,
        ),
        FO,
      );
    }
  }
  // skull
  H(skull(), c, mBone);
  H(jaw(), c, mBone, 21);
  for (const lo of [0, 1])
    for (let i = 0; i < 10; i++) {
      const a = (i - 4.5) * 0.2,
        x = Math.sin(a) * 0.027,
        z = 0.05 + Math.cos(a) * (lo ? 0.024 : 0.029),
        q = rbox(0.35, 2);
      q.applyMatrix4(mat(x, lo ? 0.021 : 0.043, z, 0, a, 0, 0.0056, 0.0135 - Math.abs(a) * 0.003, 0.005));
      H(q, '#c2b48f', [0, 0.4, 0, 0], lo ? 21 : 5);
    }
  for (const s of [-1, 1])
    H(
      once('spark', () => new THREE.SphereGeometry(1, 8, 6)),
      o.eye || (o.ember ? '#ff6a1a' : '#9fd8ff'),
      [0, 0.4, 6, 0],
      5,
      mat(s * 0.029, 0.117, 0.07, 0, 0, 0, 0.0062),
    );
}

// ---- hands and feet with claws ----
export function paw(b, s, bone, col, mr, { size = 1, n = 4, nail = '#1d1711', len = 0.05, long = 1, fist = false } = {}) {
  const wrist = (x, y) => [bone, bone - 1, clamp((y - 0.9) / 0.07, 0, 1)]; // the wrist stays with the forearm
  if (fist) {
    const G = once('fist', () => {
      const f = (x, y, z) => {
        let d = ell(x, y, z, 0.014, 0.045, 0, 0.02, 0.034, 0.043);
        d = smin(d, cap(x, y, z, 0, 0.07, -0.01, 0, 0.125, -0.02, 0.025, 0.019), 0.025);
        for (let i = 0; i < 4; i++) {
          const Z = lerp(0.034, -0.034, i / 3);
          let e = cap(x, y, z, 0.026, 0.022, Z, 0.03, -0.02, Z, 0.0125, 0.0125);
          e = smin(e, cap(x, y, z, 0.03, -0.02, Z, -0.004, -0.038, Z, 0.0125, 0.0115), 0.005);
          e = smin(e, cap(x, y, z, -0.004, -0.038, Z, -0.031, -0.012, Z, 0.0115, 0.009), 0.005);
          d = smin(d, e, 0.006);
        }
        let t = cap(x, y, z, 0.0, 0.052, 0.03, -0.03, 0.03, 0.044, 0.015, 0.013);
        t = smin(t, cap(x, y, z, -0.03, 0.03, 0.044, -0.037, -0.002, 0.03, 0.013, 0.009), 0.005);
        return smin(d, t, 0.008);
      };
      return sculpt(f, lines(-0.053, [0.052, 0.0066]), lines(-0.058, [0.152, 0.0074]), lines(-0.055, [0.066, 0.0066]), {
        ao: 0.012,
        dark: 0.35,
      });
    });
    b.add(G, mat(s * 0.25, 0.875, 0.035, 0, 0, 0, s * size, size, size), col, mr, wrist);
    return;
  }
  const G = once(`paw${n}${long}`, () => {
    const f = (x, y, z) => {
      let d = ell(x, y, z, 0.012, 0.02, 0, 0.021, 0.05, 0.043);
      d = smin(d, cap(x, y, z, 0, 0.07, -0.01, 0, 0.125, -0.02, 0.025, 0.019), 0.025);
      for (let i = 0; i < n; i++) {
        const Z = lerp(0.036, -0.034, i / (n - 1)),
          q = 1 - Math.abs(i / (n - 1) - 0.4) * 0.22;
        let e = cap(x, y, z, 0.016, -0.012, Z, 0.02, -0.06 * long * q, Z * 1.12, 0.0135, 0.0115);
        e = smin(e, cap(x, y, z, 0.02, -0.06 * long * q, Z * 1.12, 0.002, -0.105 * long * q, Z * 1.2, 0.012, 0.008), 0.006);
        d = smin(d, e, 0.009);
      }
      let t = cap(x, y, z, 0, 0.035, 0.03, -0.02, -0.005, 0.058, 0.0155, 0.012);
      t = smin(t, cap(x, y, z, -0.02, -0.005, 0.058, -0.026, -0.045, 0.056, 0.0115, 0.0075), 0.005);
      return smin(d, t, 0.01);
    };
    return sculpt(f, lines(-0.045, [0.045, 0.0072]), lines(-0.125 * long, [0.152, 0.0082]), lines(-0.065, [0.075, 0.0072]), {
      ao: 0.012,
      dark: 0.4,
    });
  });
  const M = mat(s * 0.25, 0.875, 0.035, 0, 0, 0, s * size, size, size);
  b.add(G, M, col, mr, wrist);
  if (!nail) return;
  for (let i = 0; i < n; i++) {
    const Z = lerp(0.036, -0.034, i / (n - 1)) * 1.2,
      q = 1 - Math.abs(i / (n - 1) - 0.4) * 0.22,
      y = -0.1 * long * q;
    b.add(
      claw(
        [
          [0.004, y, Z],
          [-0.004, y - len * 0.55, Z * 1.05],
          [-0.02, y - len, Z * 1.06],
        ],
        0.0078,
      ),
      M,
      nail,
      mClaw,
      bone,
    );
  }
  b.add(
    claw(
      [
        [-0.026, -0.04, 0.056],
        [-0.034, -0.065, 0.054],
        [-0.046, -0.08, 0.05],
      ],
      0.007,
    ),
    M,
    nail,
    mClaw,
    bone,
  );
}
const footParts = (q = 1) => [
  [[14, 17], 'c', 0.11, 0.075, -0.02, 0.112, 0.05, 0.06, 0.038 * q, 0.034 * q],
  ...[-1, 0, 1].map(i => [[14, 17], 'c', 0.112 + i * 0.02 * q, 0.04, 0.06, 0.114 + i * 0.027 * q, 0.022, 0.125, 0.02 * q, 0.015 * q]),
  [[14, 17], 'e', 0.11, 0.035, -0.045, 0.03 * q, 0.034, 0.032 * q],
];
const toeClaws = (b, q, c) => {
  for (const [s, , , , , , FO] of SIDE)
    for (const i of [-1, 0, 1])
      b.add(
        claw(
          [
            [s * (0.114 + i * 0.027 * q), 0.026, 0.132],
            [s * (0.115 + i * 0.029 * q), 0.022, 0.155],
            [s * (0.116 + i * 0.03 * q), 0.006, 0.172],
          ],
          0.009 * q,
        ),
        null,
        c,
        mClaw,
        FO,
      );
};
/** The muscles of an upright creature. `a` thickens the arms, `l` the legs, `w` the shoulders, `t` the trunk. */
const body = ({ a = 1, l = 1, w = 1, t = 1, belly = 0, hump = 0 }) => [
  [1, 'e', 0, 0.94, -0.005, 0.135 * t, 0.1, 0.105 * t],
  [2, 'e', 0, 1.09, 0.004 + belly * 0.045, 0.118 * t + belly * 0.07, 0.13 + belly * 0.03, 0.092 * t + belly * 0.1],
  [3, 'e', 0, 1.29, 0, 0.148 * t * w, 0.15, 0.108 * t],
  [3, 'c', 0, 1.42, -0.02 - hump * 0.05, 0, 1.52, -0.015 + hump * 0.01, 0.07 * t, 0.06 * t],
  [4, 'c', 0, 1.5, -0.012, 0, 1.6, 0.005, 0.058 * t, 0.052 * t],
  ...(hump ? [[3, 'e', 0, 1.4, -0.075, 0.13 * w, 0.085 * hump, 0.07]] : []),
  ...mirror([
    [3, 'e', 0.068 * t, 1.335, 0.062 * t, 0.07 * t, 0.055, 0.042 * t],
    [3, 'c', 0.03, 1.5, -0.035, 0.15 * w, 1.455, -0.02, 0.04 * t, 0.04 * t],
    [3, 'e', 0.085 * w, 1.25, -0.055, 0.062 * t, 0.11, 0.045 * t],
    [[6, 9], 'e', 0.198 * w, 1.425, 0, 0.064 * a, 0.07 * a, 0.066 * a],
    [[6, 9], 'c', 0.205 * w, 1.42, 0, 0.235, 1.17, 0, 0.046 * a, 0.037 * a],
    [[6, 9], 'e', 0.216 * w, 1.31, 0.018 * a, 0.042 * a, 0.075, 0.04 * a],
    [[6, 9], 'e', 0.224 * w, 1.32, -0.022 * a, 0.037 * a, 0.08, 0.036 * a],
    [[7, 10], 'c', 0.235, 1.16, 0, 0.25, 0.93, 0.024, 0.038 * a, 0.026 * a],
    [[7, 10], 'e', 0.241, 1.09, 0.008, 0.044 * a, 0.07, 0.042 * a],
    [[12, 15], 'c', 0.095, 0.9, 0, 0.11, 0.52, 0.006, 0.08 * l, 0.05 * l],
    [[12, 15], 'e', 0.105, 0.76, 0.028 * l, 0.06 * l, 0.13, 0.05 * l],
    [[12, 15], 'e', 0.09, 0.88, -0.05, 0.07 * l, 0.075, 0.06 * l],
    [[13, 16], 'c', 0.11, 0.5, 0.008, 0.11, 0.12, -0.012, 0.048 * l, 0.031 * l],
    [[13, 16], 'e', 0.112, 0.36, -0.035 * l, 0.043 * l, 0.095, 0.04 * l],
    [[13, 16], 'e', 0.11, 0.505, 0.03, 0.036 * l, 0.04, 0.03 * l],
  ]),
];
const HU = [-0.36, 0.36, -0.005, 1.6, -0.26, 0.27];
/** A ragged cloth or hide round the hips. */
function loin(b, col, { len = 0.55, t = 1, ws = 1, m = mW, fr = 1, belt = '#2a1d13' } = {}) {
  const S = (x, y) => [1, x < 0 ? 12 : 15, clamp((0.98 - y) / 0.28, 0, 0.95) * clamp(Math.abs(x) * 8, 0, 1)];
  b.add(
    sheet(
      40,
      10,
      (u, v) => {
        const a = u * TAU,
          k = 1 - v,
          L = len - 0.06 * fr * Math.abs(Math.sin(a * 6.3 + 1)) - 0.05 * fr * Math.abs(Math.sin(a * 2.3)),
          y = lerp(L, 0.985, v),
          R = lerp(ws, 1, smooth(Math.min(1, k * 3))) + k * 0.28 + Math.sin(a * 7) * 0.04 * k;
        return [
          Math.sin(a) * (0.152 * t * R + 0.034 * Math.sin((Math.min(1, k * 3) * PI) / 2)),
          y,
          Math.cos(a) * (0.124 * t * R * (1 + k * 0.12) + 0.022 * Math.sin((Math.min(1, k * 2) * PI) / 2)),
        ];
      },
      { wrap: true, th: 0.006, both: true, tint: (u, v) => (0.78 + 0.25 * Math.sin(u * TAU * 7)) * lerp(0.65, 1, clamp(v * 3, 0, 1)) },
    ),
    null,
    col,
    m,
    S,
  );
  b.add(
    tube(
      Array.from({ length: 30 }, (_, i) => {
        const a = (i / 30) * TAU;
        return [Math.sin(a) * 0.158 * t * ws, 0.975 + Math.sin(a * 2) * 0.008, Math.cos(a) * 0.13 * t * ws];
      }),
      0.017,
      6,
      { closed: true, flat: 0.5, up: p => [p[0], 0, p[2]] },
    ),
    null,
    belt,
    mL,
    1,
  );
}
const strap = (b, col, t, w = 0.022, s = 1) =>
  b.add(
    tube(
      Array.from({ length: 26 }, (_, i) => {
        const a = (i / 26) * TAU;
        return [Math.sin(a) * 0.168 * t, 1.25 - Math.sin(a) * 0.2 * s, Math.cos(a) * 0.135 * t - 0.002];
      }),
      w,
      6,
      { closed: true, flat: 0.3, up: p => [p[0], 0, p[2] * 1.3] },
    ),
    null,
    col,
    mL,
    (x, y) => (y > 1.2 ? [3, 3, 0] : [2, 3, clamp((y - 1.05) / 0.15, 0, 1)]),
  );
const onHead = (b, s = 1, m = null) => {
  const M = HM.clone().multiply(mat(0, m ? m[0] : 0, m ? m[1] : 0, 0, 0, 0, s)),
    nw = (x, y) => (y > 1.55 ? [4, 5, clamp((y - 1.55) / 0.05, 0, 1)] : [3, 4, clamp((y - 1.46) / 0.07, 0, 1)]);
  return (q, c, mr, bone, mm) => b.add(q, mm ? M.clone().multiply(mm) : M, c, mr, bone === 'neck' || bone === 'nape' ? nw : bone || 5);
};

export function ghoul(b, o) {
  const skin = '#6d6c5a',
    H = onHead(b, 1.04);
  flesh(b, 'ghoul', [...body({ a: 0.74, l: 0.72, w: 0.95, t: 0.82, hump: 0.7 }), ...mirror(footParts(0.9))], HU, skin, mSkin, {
    k: 0.022,
    bump: (x, y, z) =>
      (y > 1.12 && y < 1.4 && z > -0.02
        ? Math.sin(y * 165 + Math.abs(x) * 26) * 0.0042 * clamp(Math.abs(x) * 14, 0, 1) * clamp((0.165 - Math.abs(x)) * 40, 0, 1)
        : 0) +
      (z < -0.05 && Math.abs(x) < 0.03 && y > 0.95 ? Math.sin(y * 150) * 0.006 : 0) +
      Math.sin(x * 90 + y * 60) * 0.0008,
    tint: (x, y, z) => {
      const n = Math.sin(x * 23 + y * 17) * Math.sin(y * 31 - z * 27);
      const q = 1 - clamp(n - 0.3, 0, 1) * 0.5,
        d = clamp((1.0 - y) * 0.35, 0, 0.3);
      return [q * (1 - d), q * (1 - d) * 0.97, q * (1 - d) * 0.9];
    },
  });
  ghoulHead(H, skin);
  for (const [s, , , HA] of SIDE) paw(b, s, HA, skin, mSkin, { size: 1.08, len: 0.085, long: 1.25 });
  toeClaws(b, 0.9, '#1d1711');
  loin(b, '#33291f', { len: 0.62, t: 1, ws: 0.8, fr: 1.4 });
}
export function ghoulHead(H, skin) {
  head(H, {
    skin,
    seed: 77,
    sex: 'm',
    eye: '#ffd34a',
    face: { gaunt: 1.6, rot: 1, ear: 1.15, brow: 1.4, jaw: 0.4, nose: -1.8, age: 1.6, stubble: 0, neck: -0.6 },
  });
  H(
    tube(
      Array.from({ length: 11 }, (_, i) => {
        const a = (i / 10 - 0.5) * 1.9;
        return [Math.sin(a) * 0.036, 0.05 + Math.cos(a) * -0.006 + Math.abs(a) * 0.012, 0.044 + Math.cos(a) * 0.047];
      }),
      t => 0.0098 * Math.sin(clamp(t, 0.04, 0.96) * PI) ** 0.5,
      6,
    ),
    '#1c0a08',
    [0, 0.3, 0, 0],
  );
  for (const lo of [0, 1])
    for (let i = 0; i < 8; i++) {
      const a = (i - 3.5) * 0.21,
        x = Math.sin(a) * 0.036,
        z = 0.0475 + Math.cos(a) * 0.047,
        y = 0.047 + Math.abs(a) * 0.011,
        L = (i === 1 || i === 6 ? 0.021 : 0.0125) * (lo ? 1 : -1);
      H(
        claw(
          [
            [x, y - L * 0.55, z],
            [x, y - L * 0.05, z + 0.004],
            [x * 0.98, y + L * 0.5, z + 0.003],
          ],
          0.0034,
        ),
        '#cfc199',
        [0, 0.35, 0, 0],
      );
    }
}

export function troll(b, o) {
  const skin = '#48533c',
    r = rng(5),
    H = onHead(b, 1.05),
    f = flesh(
      b,
      'troll',
      [
        ...body({ a: 1.02, l: 0.92, w: 1.12, t: 0.98, hump: 1.4 }),
        ...mirror([[[7, 10], 'e', 0.238, 1.16, -0.03, 0.04, 0.045, 0.035], ...footParts(1.15)]),
      ],
      HU,
      skin,
      mSkin,
      {
        k: 0.026,
        bump: (x, y, z) => {
          const n = Math.sin(x * 47 + y * 31) * Math.sin(y * 53 - z * 41) * Math.sin(z * 37 + x * 29);
          return -Math.max(0, n - 0.22) * 0.02 + (z < -0.05 && Math.abs(x) < 0.04 && y > 1 ? Math.sin(y * 105) * 0.008 : 0);
        },
        tint: (x, y, z) => {
          const n = Math.sin(x * 47 + y * 31) * Math.sin(y * 53 - z * 41) * Math.sin(z * 37 + x * 29),
            q = 1 + Math.max(0, n - 0.22) * 1.1 - clamp(z * 2, -0.2, 0.15);
          return [q * (z > 0.04 ? 1.15 : 0.95), q, q * 0.85];
        },
      },
    );
  H(
    once('trollhead', () => {
      const h = (X, y, z) => {
        const x = Math.abs(X);
        let d = ell(x, y, z, 0, 0.15, -0.02, 0.068, 0.078, 0.088);
        d = smin(d, ell(x, y, z, 0, 0.065, 0.035, 0.052, 0.062, 0.05), 0.03);
        d = smin(d, cap(x, y, z, 0.052, 0.06, 0, 0.02, 0.012, 0.075, 0.022, 0.021), 0.025);
        d = smin(d, cap(x, y, z, 0, 0.138, 0.072, 0.05, 0.146, 0.058, 0.019, 0.016), 0.016);
        d = smax(d, -ell(x, y, z, 0.031, 0.114, 0.09, 0.019, 0.014, 0.022), 0.01);
        let n = cap(x, y, z, 0, 0.125, 0.08, 0, 0.085, 0.145, 0.012, 0.019);
        n = smin(n, cap(x, y, z, 0, 0.085, 0.145, 0, 0.045, 0.165, 0.0185, 0.011), 0.01);
        n = smin(n, ell(x, y, z, 0.015, 0.088, 0.115, 0.011, 0.011, 0.016), 0.01);
        d = smin(d, n, 0.013);
        d = smin(d, cap(x, y, z, 0.045, 0.092, 0.055, 0.055, 0.085, 0.03, 0.014, 0.012), 0.018);
        d = smax(d, -ell(x, y, z, 0, 0.037 + x * 0.12, 0.095, 0.043, 0.0085, 0.03), 0.005);
        const er = cap(x, y, z, 0.068, 0.11, -0.01, 0.135, 0.17, -0.045, 0.017, 0.004);
        d = smin(d, smax(er, -cap(x, y, z, 0.078, 0.118, -0.002, 0.125, 0.16, -0.03, 0.008, 0.002), 0.004), 0.01);
        d = smin(d, cap(x, y, z, 0, 0.04, -0.03, 0, -0.13, -0.03, 0.055, 0.062), 0.03);
        return d - Math.max(0, Math.sin(x * 90 + y * 70) * Math.sin(z * 80) - 0.3) * 0.004;
      };
      return sculpt(
        h,
        lines(-0.145, [0.145, 0.0062]),
        lines(-0.11, [0.02, 0.011], [0.245, 0.0058]),
        lines(-0.12, [0.02, 0.011], [0.182, 0.0058]),
        {
          ao: 0.016,
          dark: 0.35,
          tint: (x, y, z) => (z > 0.09 && y < 0.11 ? [1.15, 0.95, 0.85] : 1),
        },
      );
    }),
    skin,
    mSkin,
    'neck',
  );
  const eye = once('tspark', () => new THREE.SphereGeometry(1, 8, 6));
  for (const s of [-1, 1]) {
    H(eye, '#ff5a2a', [0, 0.3, 4.5, 0], 5, mat(s * 0.031, 0.113, 0.071, 0, 0, 0, 0.0088));
    H(
      claw(
        [
          [s * 0.027, 0.03, 0.092],
          [s * 0.032, 0.055, 0.102],
          [s * 0.03, 0.08, 0.1],
        ],
        0.0072,
      ),
      '#c2b48c',
      mClaw,
    );
    H(
      claw(
        [
          [s * 0.012, 0.028, 0.098],
          [s * 0.013, 0.044, 0.104],
        ],
        0.005,
      ),
      '#c2b48c',
      mClaw,
    );
  }
  H(
    once('trollhair', () => {
      const L = [];
      for (let i = 0; i < 60; i++) {
        const a = PI + (r() - 0.5) * 3.4,
          y = 0.12 + r() * 0.11,
          k = Math.sqrt(Math.max(0.05, 1 - ((y - 0.15) / 0.085) ** 2)),
          p = [Math.sin(a) * 0.068 * k, y, -0.02 + Math.cos(a) * 0.088 * k],
          l = 0.12 + r() * 0.13;
        L.push(
          tube(
            [
              p,
              [p[0] * 1.35, y + 0.012, p[2] * 1.3 - 0.01],
              [p[0] * 1.5 + (r() - 0.5) * 0.03, y - l * 0.5, p[2] * 1.5 - 0.02],
              [p[0] * 1.5 + (r() - 0.5) * 0.05, y - l, p[2] * 1.45 - 0.015],
            ],
            t => 0.0085 * (1 - t * 0.85),
            5,
            { flat: 0.6, tint: t => 0.6 + r() * 0.5 },
          ),
        );
      }
      return merge(L);
    }),
    '#1a2016',
    mFur,
  );
  b.add(
    once('trollmane', () =>
      fur(
        f,
        110,
        (q, i) => [(q() - 0.5) * 0.16, 1.0 + q() * 0.5, -0.16],
        () => [0, -0.75, -0.45],
        0.1,
        0.0075,
        r,
      ),
    ),
    null,
    '#1a2016',
    mFur,
    (x, y) => (y > 1.2 ? [3, 3, 0] : [2, 3, clamp((y - 1.05) / 0.15, 0, 1)]),
  );
  for (const [s, , , HA] of SIDE) paw(b, s, HA, skin, mSkin, { size: 1.5, len: 0.085, long: 1.25, nail: '#16120d' });
  toeClaws(b, 1.25, '#16120d');
  loin(b, '#2b2118', { len: 0.56, t: 1.12, ws: 0.84, fr: 1.6, m: mFur });
}
export function ogre(b, o, kit) {
  const skin = '#6e6447',
    H = onHead(b, 1.12);
  flesh(
    b,
    'ogre',
    [...body({ a: 1.5, l: 1.28, w: 1.28, t: 1.38, belly: 1, hump: 0.8 }), ...mirror(footParts(1.3))],
    [-0.42, 0.42, -0.005, 1.6, -0.28, 0.36],
    skin,
    mSkin,
    {
      k: 0.04,
      res: 0.0145,
      bump: (x, y, z) => Math.sin(x * 60 + y * 40) * Math.sin(y * 50 + z * 60) * 0.0012 + (z > 0.1 && g(y - 1.09, 0.02) * -0.004),
      cut: (d, x, y, z) => smax(d, -Math.hypot(x, y - 1.06, z - 0.245) + 0.012, 0.012),
      tint: (x, y, z) => {
        const n = Math.sin(x * 19 + y * 13) * Math.sin(y * 23 - z * 21),
          q = 1 - clamp(n - 0.35, 0, 1) * 0.35;
        return z > 0.1 && y > 1 && y < 1.25 ? [q * 1.1, q * 1.03, q] : q;
      },
    },
  );
  H(
    once('ogrehead', () => {
      const h = (X, y, z) => {
        const x = Math.abs(X);
        let d = ell(x, y, z, 0, 0.142, -0.02, 0.07, 0.068, 0.088);
        d = smin(d, ell(x, y, z, 0, 0.058, 0.028, 0.068, 0.054, 0.06), 0.03);
        d = smin(d, cap(x, y, z, 0.034, 0.028, 0.066, 0, 0.02, 0.088, 0.028, 0.027), 0.02);
        d = smin(d, cap(x, y, z, 0, 0.129, 0.076, 0.055, 0.141, 0.054, 0.024, 0.018), 0.014);
        d = smin(d, ell(x, y, z, 0.051, 0.088, 0.052, 0.024, 0.02, 0.028), 0.015);
        d = smax(d, -ell(x, y, z, 0.032, 0.114, 0.092, 0.0165, 0.011, 0.022), 0.008);
        let n = cap(x, y, z, 0, 0.126, 0.08, 0, 0.1, 0.102, 0.013, 0.018);
        n = smin(n, ell(x, y, z, 0.018, 0.084, 0.1, 0.0145, 0.0125, 0.017), 0.01);
        n = smax(n, -ell(x, y, z, 0.013, 0.075, 0.113, 0.006, 0.007, 0.008), 0.003);
        d = smin(d, n, 0.01);
        d = smax(d, -ell(x, y, z, 0, 0.05 - x * 0.14, 0.1, 0.05, 0.0065, 0.034), 0.005);
        d = smin(d, cap(x, y, z, 0, 0.036, 0.11, 0.034, 0.035, 0.09, 0.011, 0.009), 0.009);
        d = smin(d, cap(x, y, z, 0.068, 0.11, -0.01, 0.102, 0.132, -0.034, 0.017, 0.008), 0.01);
        d = smin(d, cap(x, y, z, 0, 0.04, -0.03, 0, -0.1, -0.03, 0.078, 0.083), 0.035);
        return d + Math.sin(y * 210) * 0.0012 * clamp((y - 0.145) * 60, 0, 1) * clamp(z * 20, 0, 1);
      };
      return sculpt(
        h,
        lines(-0.14, [0.14, 0.0062]),
        lines(-0.2, [0.01, 0.011], [0.225, 0.0058]),
        lines(-0.14, [0.02, 0.011], [0.148, 0.0056]),
        {
          ao: 0.016,
          dark: 0.3,
          tint: (x, y, z) => (z > 0.09 && y > 0.06 && y < 0.11 ? [1.2, 0.85, 0.75] : y < 0.05 && y > 0.02 && z > 0.07 ? [1, 0.78, 0.7] : 1),
        },
      );
    }),
    skin,
    mSkin,
    'neck',
  );
  const eg = once('tspark', () => new THREE.SphereGeometry(1, 8, 6));
  for (const s of [-1, 1]) {
    H(eg, '#a8701c', [0, 0.25, 0.35, 0], 5, mat(s * 0.032, 0.112, 0.071, 0, 0, 0, 0.0098));
    H(eg, '#0a0705', [0, 0.2, 0, 0], 5, mat(s * 0.0315, 0.1125, 0.0785, 0, 0, 0, 0.0036));
    H(
      tube(
        curve(
          [
            [s * 0.012, 0.117, 0.084],
            [s * 0.03, 0.1215, 0.0835],
            [s * 0.05, 0.118, 0.072],
          ],
          8,
        ),
        0.0078,
        6,
      ),
      skin,
      mSkin,
    );
    H(
      claw(
        [
          [s * 0.026, 0.036, 0.1],
          [s * 0.032, 0.058, 0.115],
          [s * 0.029, 0.084, 0.11],
        ],
        0.0088,
      ),
      '#c4b78c',
      mClaw,
    );
  }
  {
    const r = rng(12),
      L = [];
    for (let q = 0; q < 26; q++) {
      const a = r() * TAU,
        l = 0.1 + r() * 0.07,
        x = Math.sin(a) * 0.016,
        z = -0.05 + Math.cos(a) * 0.016;
      L.push(
        tube(
          curve(
            [
              [x, 0.195, z],
              [x * 1.2, 0.245, z - 0.015],
              [x * 3, 0.235, z - 0.06 - r() * 0.02],
              [x * 4, 0.235 - l, z - 0.085],
            ],
            8,
          ),
          t => 0.0068 * (1 - t * 0.85),
          4,
          { tint: () => 0.6 + r() * 0.6 },
        ),
      );
    }
    H(merge(L), '#1d150e', mFur);
    H(
      tube(
        Array.from({ length: 12 }, (_, q) => {
          const a = (q / 12) * TAU;
          return [Math.sin(a) * 0.023, 0.222, -0.05 + Math.cos(a) * 0.023];
        }),
        0.007,
        5,
        { closed: true },
      ),
      '#4a2a18',
      mL,
    );
  }
  for (const [s, , , HA] of SIDE) paw(b, s, HA, skin, mSkin, { size: 1.35, nail: '#4a3c2a', len: 0.022, long: 0.85, fist: s < 0 });
  loin(b, '#46321f', { len: 0.56, t: 1.5, m: mFur, fr: 1.2 });
  toeClaws(b, 1.35, '#4a3c2a');
  strap(b, '#2f2015', 1.5, 0.034);
  const K = once('skullsmall', skull);
  for (let i = 0; i < 3; i++) {
    const a = -0.5 + i * 0.42,
      y = 1.25 - Math.sin(a) * 0.2;
    b.add(K, mat(Math.sin(a) * 0.255, y - 0.09, Math.cos(a) * 0.235, 0.1, a, 0.1, 0.55), '#b0a284', mBone, y > 1.2 ? 3 : 2);
  }
  for (const [s, S] of SIDE)
    if (s > 0) {
      b.add(
        sheet(
          16,
          8,
          (u, v) => {
            const p = (u - 0.5) * 2.4,
              t = lerp(-0.5, 1.1, v),
              q = 0.125 + (v > 0.85 ? 0.008 : 0);
            return [s * (0.215 + Math.sin(t) * Math.cos(p) * q), 1.44 + Math.cos(t) * Math.cos(p) * q * 0.95, Math.sin(p) * q * 1.1];
          },
          { th: 0.008, c: [s * 0.2, 1.4, 0] },
        ),
        null,
        '#3a2819',
        mL,
        S,
      );
      for (let i = 0; i < 5; i++) {
        const p = (i - 2) * 0.42,
          t = 0.45,
          q = 0.13;
        b.add(
          claw(
            [
              [s * (0.215 + Math.sin(t) * Math.cos(p) * q), 1.44 + Math.cos(t) * Math.cos(p) * q * 0.95, Math.sin(p) * q],
              [s * (0.215 + Math.sin(t) * Math.cos(p) * 0.2), 1.44 + Math.cos(t) * Math.cos(p) * 0.2, Math.sin(p) * 0.17],
            ],
            0.016,
          ),
          null,
          '#9c8f72',
          mBone,
          S,
        );
      }
    }
  for (const [s, , E] of SIDE)
    b.add(
      sheet(
        16,
        5,
        (u, v) => {
          const a = u * TAU,
            y = lerp(0.96, 1.06, v);
          return [
            s * lerp(0.249, 0.242, v) + Math.sin(a) * lerp(0.053, 0.068, v),
            y,
            lerp(0.02, 0.01, v) + Math.cos(a) * lerp(0.053, 0.066, v),
          ];
        },
        { wrap: true, th: 0.006, c: [s * 0.245, null, 0.01] },
      ),
      null,
      '#33241a',
      mL,
      E,
    );
  kit.weapon(b, 'club', mat(-0.25, 0.875, 0.04, PI / 2), 8, { spiked: 1 });
}
export function gnoll(b, o, kit) {
  const col = '#5e4a32',
    r = rng(9),
    H = onHead(b, 1.06, [-0.055, 0.05]),
    chief = o.helm,
    f = flesh(b, 'gnoll', [...body({ a: 1.02, l: 0.92, w: 1.08, t: 1.02, hump: 1 }), ...mirror(footParts(1.05))], HU, col, mFur, {
      k: 0.028,
      bump: (x, y, z) => Math.sin(x * 120 + y * 45) * Math.sin(y * 70 + z * 120) * 0.0018,
      tint: (x, y, z) => {
        const n = Math.sin(x * 34 + y * 11) * Math.sin(y * 29 + z * 31),
          sp = n > 0.42 && z < 0.08 ? 0.42 : 1,
          q = z > 0.06 && y > 1 ? 1.25 : 1,
          lo = y < 0.3 || (Math.abs(x) > 0.2 && y < 1.05) ? 0.6 : 1;
        return sp * q * lo;
      },
    });
  const hf = (X, y, z) => {
    const x = Math.abs(X);
    let d = ell(x, y, z, 0, 0.145, -0.012, 0.07, 0.075, 0.086);
    d = smin(d, cap(x, y, z, 0, 0.115, 0.05, 0, 0.078, 0.165, 0.046, 0.029), 0.03);
    d = smin(d, ell(x, y, z, 0, 0.083, 0.185, 0.024, 0.02, 0.02), 0.012);
    d = smin(d, cap(x, y, z, 0.034, 0.15, 0.055, 0.05, 0.15, 0.02, 0.016, 0.014), 0.015);
    d = smax(d, -ell(x, y, z, 0.037, 0.133, 0.08, 0.012, 0.009, 0.016), 0.006);
    d = smin(d, cap(x, y, z, 0.04, 0.08, 0.02, 0.03, 0.07, 0.09, 0.024, 0.016), 0.02);
    const e = ell(x, y, z, 0.072, 0.245, -0.03, 0.026, 0.05, 0.012);
    d = smin(d, smax(e, -ell(x, y, z, 0.074, 0.25, -0.018, 0.018, 0.038, 0.009), 0.004), 0.012);
    d = smin(d, cap(x, y, z, 0, 0.06, -0.045, 0, -0.12, -0.06, 0.072, 0.09), 0.04);
    return d;
  };
  H(
    once('gnollhead', () =>
      sculpt(hf, lines(-0.105, [0.105, 0.0068]), lines(-0.1, [0.03, 0.012], [0.3, 0.0066]), lines(-0.13, [0.03, 0.011], [0.21, 0.0066]), {
        ao: 0.016,
        dark: 0.38,
        tint: (x, y, z) =>
          z > 0.1 ? lerp(1, 0.38, clamp((z - 0.1) / 0.07, 0, 1)) : Math.sin(x * 60) * Math.sin(y * 50 + z * 30) > 0.5 ? 0.55 : 1.05,
      }),
    ),
    col,
    mFur,
    'neck',
  );
  H(
    once('gnolljaw', () =>
      sculpt(
        (X, y, z) => {
          const x = Math.abs(X);
          let d = cap(x, y, z, 0.034, 0.05, 0.03, 0.012, 0.03, 0.15, 0.016, 0.013);
          return smin(d, ell(x, y, z, 0, 0.032, 0.11, 0.016, 0.012, 0.045), 0.015);
        },
        lines(-0.06, [0.06, 0.0068]),
        lines(0.008, [0.075, 0.0062]),
        lines(0, [0.175, 0.0072]),
      ),
    ),
    '#45341f',
    mFur,
    21,
  );
  H(rbox(0.45, 5), '#0f0b09', [0, 0.25, 0, 0], 5, mat(0, 0.092, 0.2, 0, 0, 0, 0.034, 0.024, 0.022));
  H(
    tube(
      [
        [0, 0.05, 0.05],
        [0, 0.048, 0.1],
        [0, 0.044, 0.15],
      ],
      0.017,
      6,
      { flat: 0.4, up: () => [0, 1, 0] },
    ),
    '#6a2a28',
    [0, 0.3, 0, 0],
    21,
  );
  for (const s of [-1, 1]) {
    H(
      once('tspark', () => new THREE.SphereGeometry(1, 8, 6)),
      '#ffb42a',
      [0, 0.3, 3.5, 0],
      5,
      mat(s * 0.038, 0.134, 0.068, 0, 0, 0, 0.0085),
    );
    H(
      claw(
        [
          [s * 0.02, 0.068, 0.165],
          [s * 0.021, 0.045, 0.172],
          [s * 0.019, 0.03, 0.166],
        ],
        0.0062,
      ),
      '#d6caa4',
      mClaw,
    );
    H(
      claw(
        [
          [s * 0.013, 0.036, 0.145],
          [s * 0.016, 0.054, 0.152],
          [s * 0.016, 0.066, 0.15],
        ],
        0.0055,
      ),
      '#d6caa4',
      mClaw,
      21,
    );
    for (let i = 0; i < 5; i++) {
      H(
        claw(
          [
            [s * (0.025 + i * 0.003), 0.067, 0.145 - i * 0.016],
            [s * (0.026 + i * 0.003), 0.052, 0.147 - i * 0.016],
          ],
          0.0042,
        ),
        '#d6caa4',
        mClaw,
      );
      H(
        claw(
          [
            [s * (0.02 + i * 0.0035), 0.04, 0.13 - i * 0.015],
            [s * (0.021 + i * 0.0035), 0.053, 0.132 - i * 0.015],
          ],
          0.0038,
        ),
        '#d6caa4',
        mClaw,
        21,
      );
    }
  }
  H(
    once('gnollruff', () =>
      fur(
        hf,
        260,
        q => {
          const a = PI + (q() - 0.5) * 4.4;
          return [Math.sin(a) * 0.08, lerp(-0.09, 0.12, q()), -0.04 + Math.cos(a) * 0.08];
        },
        () => [0, -1, -0.25],
        0.062,
        0.0062,
        r,
        0.35,
      ),
    ),
    '#4a3823',
    mFur,
    'neck',
  );
  H(
    once('gnollmane', () => {
      const L = [];
      for (let i = 0; i < 46; i++) {
        const t = r(),
          x = (r() - 0.5) * 0.05,
          y = lerp(0.21, 0.02, t),
          z = lerp(0.02, -0.1, Math.min(1, t * 1.8));
        L.push(
          tube(
            [
              [x, y, z],
              [x * 1.4, y + 0.035 * (1 - t), z - 0.04],
              [x * 1.8 + (r() - 0.5) * 0.02, y + 0.01 - t * 0.04, z - 0.085 - r() * 0.03],
            ],
            q => 0.0085 * (1 - q * 0.9),
            4,
            { tint: () => 0.6 + r() * 0.6 },
          ),
        );
      }
      return merge(L);
    }),
    '#241a11',
    mFur,
  );
  b.add(
    once('gnollfur', () =>
      fur(
        f,
        420,
        (q, i) => {
          const a = i % 4 ? PI + (q() - 0.5) * 2.3 : q() * TAU;
          return i % 4
            ? [Math.sin(a) * 0.17, 1 + q() * 0.5, Math.cos(a) * 0.13]
            : [(q() < 0.5 ? -1 : 1) * (0.225 + Math.sin(a) * 0.05), 0.98 + q() * 0.46, Math.cos(a) * 0.05];
        },
        () => [0, -1, -0.15],
        0.055,
        0.0062,
        r,
        0.28,
      ),
    ),
    null,
    '#4a3823',
    mFur,
    (x, y) =>
      Math.abs(x) > 0.185 && y < 1.44
        ? [x < 0 ? 7 : 10, x < 0 ? 6 : 9, clamp((y - 1.1) / 0.12, 0, 1)]
        : y > 1.2
          ? [3, 3, 0]
          : [2, 3, clamp((y - 1.05) / 0.15, 0, 1)],
  );
  b.add(
    once('gnollspine', () =>
      fur(
        f,
        90,
        q => [(q() - 0.5) * 0.05, 1.05 + q() * 0.46, -0.19],
        () => [0, -0.3, -0.9],
        0.1,
        0.0095,
        r,
      ),
    ),
    null,
    '#241a11',
    mFur,
    (x, y) => (y > 1.2 ? [3, 3, 0] : [2, 3, clamp((y - 1.05) / 0.15, 0, 1)]),
  );
  for (const [s, , E, HA] of SIDE) {
    paw(b, s, HA, '#45341f', mFur, {
      size: 1.12,
      len: 0.035,
      long: 0.95,
      fist: s < 0 ? !o.wpn.endsWith('bow') : chief || o.wpn.endsWith('bow'),
    });
    b.add(
      sheet(
        16,
        5,
        (u, v) => {
          const a = u * TAU,
            y = lerp(0.95, 1.06, v),
            R = lerp(0.036, 0.052, v);
          return [s * lerp(0.249, 0.242, v) + Math.sin(a) * R, y, lerp(0.022, 0.01, v) + Math.cos(a) * R];
        },
        { wrap: true, th: 0.005, c: [s * 0.245, null, 0.01] },
      ),
      null,
      chief ? '#5a5146' : '#33241a',
      chief ? [0.8, 0.55, 0, 11] : mL,
      E,
    );
  }
  toeClaws(b, 1.05, '#1a140e');
  loin(b, chief ? '#4a1f18' : '#3a2a1b', { len: 0.54, t: 1.08, m: chief ? mW : mL, fr: 1.2 });
  strap(b, '#2b1d13', 1.05);
  if (chief) strap(b, '#2b1d13', 1.06, 0.022, -1);
  for (const [s, S] of SIDE)
    if (chief || s < 0)
      for (let i = 0; i < (chief ? 3 : 2); i++)
        b.add(
          sheet(
            14,
            5,
            (u, v) => {
              const p = (u - 0.5) * 2.2,
                t = lerp(-0.4 + i * 0.5, 0.3 + i * 0.5, v),
                q = 0.096 - i * 0.003;
              return [s * (0.208 + Math.sin(t) * Math.cos(p) * q), 1.435 + Math.cos(t) * Math.cos(p) * q * 0.92, Math.sin(p) * q];
            },
            { th: 0.006, c: [s * 0.19, 1.4, 0], tint: (u, v) => lerp(0.7, 1.05, v) },
          ),
          null,
          chief ? '#5a5146' : '#3a2718',
          chief ? [0.8, 0.55, 0, 11] : mL,
          S,
        );
  if (chief) {
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.24;
      b.add(
        claw(
          [
            [Math.sin(a) * 0.13, 1.42 - Math.cos(a) * 0.04, 0.075 + Math.cos(a) * 0.05],
            [Math.sin(a) * 0.135, 1.36 - Math.cos(a) * 0.04, 0.09 + Math.cos(a) * 0.05],
          ],
          0.009,
        ),
        null,
        '#c9bc92',
        mClaw,
        3,
      );
    }
    H(
      tube(
        Array.from({ length: 22 }, (_, i) => {
          const a = (i / 22) * TAU;
          return [Math.sin(a) * 0.073, 0.185 + Math.cos(a) * 0.012, -0.012 + Math.cos(a) * 0.088];
        }),
        0.011,
        6,
        { closed: true, flat: 0.5 },
      ),
      '#6a5a34',
      [0.85, 0.5, 0, 11],
    );
  }
  const bow = o.wpn.endsWith('bow');
  kit.weapon(b, o.wpn, mat(bow ? 0.25 : -0.25, 0.875, 0.04, PI / 2), bow ? 11 : 8, { old: 1 });
  if (bow) kit.quiver(b);
}

// ---- four legs ----
export function quad(b, o) {
  const rat = o.style === 'rat',
    grave = o.style === 'grave', // the same hound, with nothing burning in it and its ribs outside
    r = rng(rat ? 3 : 4),
    h = rat ? 0.5 : 0.66,
    col = rat ? '#3d3229' : grave ? '#4a4652' : '#221614',
    m = rat ? mFur : [0, 0.66, 0, 13],
    leg = (x, z, u, hind) => {
      const L = rat ? 0.8 : 1,
        y0 = rat ? 0.4 : 0.52,
        kz = z + (hind ? -0.05 : 0),
        T = hind ? (rat ? 0.085 : 0.078) : 0.055;
      if (hind)
        return [
          [u, 'e', x * (rat ? 1 : 0.85), y0 - 0.02, z + 0.02, T * 0.8, T * 1.4, T * 1.25],
          [u, 'c', x, y0 - 0.05, z + 0.03, x, 0.27 * L, z + 0.05, T * 0.75, 0.036],
          [u + 1, 'c', x, 0.27 * L, z + 0.05, x, 0.155 * L, z - 0.055, 0.034, 0.019],
          [u + 1, 'c', x, 0.155 * L, z - 0.055, x, 0.045, z - 0.005, 0.02, 0.0165],
          [u + 1, 'c', x, 0.035, z, x, 0.022, z + 0.07, 0.024, 0.02],
        ];
      return [
        [u, 'e', x * (rat ? 1 : 0.85), y0 - 0.02, z + (hind ? 0.02 : 0), T * 0.8, T * 1.35, T * 1.2],
        [u, 'c', x, y0 - 0.04, z + (hind ? 0.03 : 0), x, 0.25 * L, kz, T * 0.72, 0.03],
        [u + 1, 'c', x, 0.25 * L, kz, x, 0.06, z + 0.005, 0.029, 0.018],
        [u + 1, 'c', x, 0.035, z, x, 0.022, z + 0.07, 0.024, 0.02],
      ];
    };
  const parts = rat
    ? [
        [1, 'e', 0, 0.37, -0.2, 0.168, 0.18, 0.26],
        [1, 'e', 0, 0.375, 0.06, 0.14, 0.165, 0.24],
        [2, 'c', 0, 0.44, 0.2, 0, 0.49, 0.46, 0.11, 0.085],
        [5, 'c', 0, 0.42, -0.42, 0, 0.42, -0.52, 0.07, 0.03],
      ]
    : [
        [1, 'e', 0, 0.6, 0.16, 0.125, 0.165, 0.2],
        [1, 'c', 0, 0.58, 0.1, 0, 0.57, -0.3, 0.11, 0.088],
        [1, 'e', 0, 0.55, -0.34, 0.1, 0.115, 0.13],
        [2, 'c', 0, 0.62, 0.26, 0, 0.69, 0.46, 0.1, 0.075],
        [5, 'c', 0, 0.57, -0.42, 0, 0.53, -0.5, 0.04, 0.028],
      ];
  const all = [
      ...parts,
      ...[
        [-0.11, 0.3],
        [0.11, 0.3],
        [-0.11, -0.36],
        [0.11, -0.36],
      ].flatMap(([x, z], i) => leg(x, z, 7 + i * 2, i > 1)),
    ],
    rib = (x, y, z) =>
      !rat && z > -0.15 && z < 0.22 && y > 0.47 && y < 0.66 ? Math.sin(z * 95) * 0.0045 * clamp(Math.abs(x) * 12, 0, 1) : 0;
  const f = flesh(b, 'quad' + o.style, all, [-0.2, 0.2, -0.005, rat ? 0.62 : 0.8, -0.58, 0.56], col, m, {
    k: 0.03,
    res: 0.0125,
    bump: (x, y, z) => rib(x, y, z) + Math.sin(x * 90 + z * 70) * Math.sin(y * 80) * 0.001,
    tint: (x, y, z) => (rat ? 0.8 + 0.35 * clamp((y - 0.3) * 3, 0, 1) + (y < 0.09 ? 0.5 : 0) : 1 + (y > 0.6 ? -0.2 : 0)),
  });
  const hz = 0.56,
    H = (q, c, mr, bone = 3, mm = mat()) => b.add(q, mat(0, h, hz).multiply(mm), c, mr, bone);
  if (rat) {
    H(
      once('rathead', () =>
        sculpt(
          (X, y, z) => {
            const x = Math.abs(X);
            let d = ell(x, y, z, 0, 0, -0.02, 0.078, 0.075, 0.1);
            d = smin(d, cap(x, y, z, 0, -0.004, 0.05, 0, -0.026, 0.205, 0.056, 0.02), 0.035);
            d = smin(d, ell(x, y, z, 0.022, -0.03, 0.175, 0.017, 0.015, 0.022), 0.012);
            d = smax(d, -ell(x, y, z, 0.05, 0.024, 0.082, 0.013, 0.012, 0.016), 0.006);
            const e = ell(x, y, z, 0.066, 0.082, -0.05, 0.037, 0.043, 0.011);
            return smin(d, smax(e, -ell(x, y, z, 0.068, 0.084, -0.038, 0.029, 0.034, 0.01), 0.004), 0.01);
          },
          lines(-0.112, [0.112, 0.0076]),
          lines(-0.09, [0.135, 0.0076]),
          lines(-0.13, [0.235, 0.0082]),
          { ao: 0.016, dark: 0.4, tint: (x, y, z) => (z > 0.185 ? [2.2, 1.5, 1.4] : y > 0.055 && Math.abs(x) > 0.04 ? [2, 1.4, 1.25] : 1) },
        ),
      ),
      col,
      mFur,
    );
    H(
      tube(
        [
          [0, -0.055, 0.02],
          [0, -0.062, 0.09],
          [0, -0.052, 0.15],
        ],
        t => 0.03 * (1 - t * 0.6),
        7,
        { flat: 0.5, up: () => [0, 1, 0] },
      ),
      '#4a3a30',
      mFur,
      4,
    );
    for (const s of [-1, 1]) {
      H(
        once('tspark', () => new THREE.SphereGeometry(1, 8, 6)),
        '#a02018',
        [0, 0.1, 0.6, 0],
        3,
        mat(s * 0.05, 0.024, 0.072, 0, 0, 0, 0.0105),
      );
      H(
        tube(
          [
            [s * 0.006, -0.036, 0.19],
            [s * 0.006, -0.062, 0.196],
            [s * 0.005, -0.075, 0.186],
          ],
          0.0052,
          4,
        ),
        '#cfae62',
        mClaw,
      );
      for (let i = 0; i < 6; i++)
        H(
          tube(
            [
              [s * 0.025, -0.026 + i * 0.003, 0.18],
              [s * (0.07 + i * 0.003), -0.03 + (i - 2.5) * 0.012, 0.19 - i * 0.004],
              [s * (0.115 + i * 0.004), -0.045 + (i - 2.5) * 0.024, 0.175 - i * 0.008],
            ],
            t => 0.0014 * (1 - t * 0.7),
            3,
          ),
          '#8a8070',
          mClaw,
        );
    }
    b.add(
      once('rattail', () =>
        tube(
          Array.from({ length: 16 }, (_, i) => {
            const t = i / 15;
            return [Math.sin(t * 5) * 0.03 * t, lerp(0.42, 0.06, smooth(Math.min(1, t * 1.5))), -0.48 - t * 0.52];
          }),
          t => 0.024 * (1 - t * 0.82) * (1 + Math.abs(Math.sin(t * 70)) * 0.08),
          7,
        ),
      ),
      null,
      '#8a6458',
      [0, 0.5, 0, 13],
      (x, y, z) => [5, 6, clamp((-0.62 - z) / 0.16, 0, 1)],
    );
    b.add(
      once('ratfur', () =>
        fur(
          f,
          900,
          q => {
            const a = (q() - 0.5) * 3.6,
              z = lerp(-0.42, 0.4, q());
            return [Math.sin(a) * 0.15, 0.42 + Math.cos(a) * 0.15, z];
          },
          () => [0, -0.12, -1],
          0.058,
          0.0062,
          r,
          0.3,
        ),
      ),
      null,
      '#4b3e33',
      mFur,
      (x, y, z) => [1, 2, clamp((z - 0.2) / 0.2, 0, 1)],
    );
    for (const [x, z, u] of [
      [-0.11, 0.3, 8],
      [0.11, 0.3, 10],
      [-0.11, -0.36, 12],
      [0.11, -0.36, 14],
    ])
      for (let i = 0; i < 3; i++)
        b.add(
          claw(
            [
              [x + (i - 1) * 0.017, 0.018, z + 0.078],
              [x + (i - 1) * 0.02, 0.004, z + 0.105],
            ],
            0.0065,
          ),
          null,
          '#a08a70',
          mClaw,
          u,
        );
  } else {
    H(
      once('houndhead', () =>
        sculpt(
          (X, y, z) => {
            const x = Math.abs(X);
            let d = ell(x, y, z, 0, 0.015, -0.02, 0.076, 0.075, 0.098);
            d = smin(d, cap(x, y, z, 0, -0.004, 0.06, 0, -0.022, 0.225, 0.05, 0.034), 0.025);
            d = smin(d, ell(x, y, z, 0, -0.012, 0.24, 0.026, 0.022, 0.022), 0.012);
            d = smin(d, ell(x, y, z, 0.05, -0.028, 0.015, 0.032, 0.038, 0.045), 0.02);
            d = smin(d, cap(x, y, z, 0.018, 0.043, 0.075, 0.052, 0.05, 0.04, 0.015, 0.013), 0.012);
            d = smax(d, -ell(x, y, z, 0.04, 0.025, 0.087, 0.014, 0.0095, 0.018), 0.006);
            const e = cap(x, y, z, 0.052, 0.07, -0.035, 0.078, 0.165, -0.085, 0.024, 0.005);
            return (
              smin(d, smax(e, -cap(x, y, z, 0.056, 0.08, -0.02, 0.08, 0.15, -0.066, 0.013, 0.003), 0.004), 0.012) -
              Math.max(0, Math.sin(z * 120 + y * 30) - 0.4) * (z > 0.1 && y > -0.02 ? 0.003 : 0)
            );
          },
          lines(-0.105, [0.105, 0.0076]),
          lines(-0.075, [0.18, 0.0076]),
          lines(-0.13, [0.27, 0.0082]),
          { ao: 0.016, dark: 0.35 },
        ),
      ),
      grave ? '#c4b694' : col,
      m,
    );
    H(
      once('houndjaw', () =>
        sculpt(
          (X, y, z) => {
            const x = Math.abs(X);
            return smin(
              cap(x, y, z, 0.042, -0.055, 0, 0.02, -0.066, 0.19, 0.017, 0.014),
              ell(x, y, z, 0, -0.066, 0.16, 0.02, 0.012, 0.05),
              0.015,
            );
          },
          lines(-0.07, [0.07, 0.0076]),
          lines(-0.095, [-0.03, 0.0068]),
          lines(-0.03, [0.22, 0.0088]),
        ),
      ),
      grave ? '#c4b694' : col,
      m,
      4,
    );
    H(
      tube(
        [
          [0, -0.048, 0.03],
          [0, -0.05, 0.12],
          [0, -0.048, 0.19],
        ],
        0.026,
        6,
        { flat: 0.3, up: () => [0, 1, 0] },
      ),
      grave ? '#1a1218' : '#ff5a14',
      grave ? mClaw : [0, 0.5, 1.8, 0],
      4,
    );
    for (const s of [-1, 1]) {
      H(
        once('tspark', () => new THREE.SphereGeometry(1, 8, 6)),
        grave ? '#8fe0ff' : '#ff8a1a',
        [0, 0.3, grave ? 3 : 7, 0],
        3,
        mat(s * 0.041, 0.025, 0.075, 0, 0, 0, 0.0095),
      );
      H(
        claw(
          [
            [s * 0.024, -0.03, 0.222],
            [s * 0.026, -0.062, 0.23],
            [s * 0.023, -0.08, 0.222],
          ],
          0.0078,
        ),
        '#d6caa4',
        mClaw,
      );
      H(
        claw(
          [
            [s * 0.02, -0.058, 0.195],
            [s * 0.023, -0.035, 0.205],
            [s * 0.023, -0.018, 0.202],
          ],
          0.0068,
        ),
        '#d6caa4',
        mClaw,
        4,
      );
      for (let i = 0; i < 6; i++) {
        H(
          claw(
            [
              [s * (0.029 + i * 0.003), -0.034, 0.2 - i * 0.019],
              [s * (0.03 + i * 0.003), -0.054, 0.202 - i * 0.019],
            ],
            0.0052,
          ),
          '#d6caa4',
          mClaw,
        );
        H(
          claw(
            [
              [s * (0.024 + i * 0.003), -0.056, 0.18 - i * 0.018],
              [s * (0.025 + i * 0.003), -0.038, 0.182 - i * 0.018],
            ],
            0.0046,
          ),
          '#d6caa4',
          mClaw,
          4,
        );
      }
    }
    // embers glow in the cracks along its ribs, and flames run down its back
    for (const s of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const z = 0.2 - i * 0.066,
          P = Array.from({ length: 6 }, (_, j) => {
            const t = j / 5;
            let p = [s * 0.13, lerp(0.5, 0.66, t), z + Math.sin(t * 5 + i) * 0.008];
            for (let q = 0; q < 4; q++) {
              const N = grad(f, ...p, 0.004),
                v = f(...p);
              p = p.map((e, c) => e - N[c] * v);
            }
            return p;
          });
        b.add(
          tube(P, t => (grave ? 0.0125 : 0.0055) * Math.sin(clamp(t, 0.08, 0.92) * PI), 5),
          null,
          grave ? '#c4b694' : '#ff4a10',
          grave ? mBone : [0, 0.6, 1.3, 0],
          1,
        );
      }
    for (let i = 0; i < (grave ? 0 : 44); i++) {
      const t = i / 43,
        z = lerp(0.44, -0.44, t),
        y = z > 0.2 ? lerp(0.74, 0.8, (z - 0.2) / 0.24) - 0.015 : lerp(0.66, 0.74, clamp((z + 0.4) / 0.5, 0, 1)),
        x = (r() - 0.5) * 0.035,
        l = 0.05 + r() * 0.085,
        w = (r() - 0.5) * 0.05;
      b.add(
        tube(
          curve(
            [
              [x, y - 0.025, z],
              [x + w * 0.5, y + l * 0.3, z - l * 0.1],
              [x - w * 0.4, y + l * 0.7, z - l * 0.55],
              [x + w, y + l * 0.95, z - l * 1.35],
            ],
            8,
          ),
          q => 0.02 * Math.sin((Math.min(1, q * 3 + 0.35) * PI) / 2) * (1 - q) ** 0.8 + 0.0006,
          5,
          { tint: q => [1.1, lerp(1.5, 0.45, q), lerp(1.6, 0.2, q)] },
        ),
        null,
        '#ff4a10',
        [0, 0.6, 0.85, 0],
        z > 0.24 ? 2 : 1,
      );
    }
    b.add(
      once('houndtail', () =>
        tube(
          Array.from({ length: 10 }, (_, i) => {
            const t = i / 9;
            return [0, 0.535 - Math.sin(t * 2.2) * 0.12, -0.48 - t * 0.36];
          }),
          t => 0.026 * (1 - t * 0.75),
          7,
        ),
      ),
      null,
      col,
      m,
      (x, y, z) => [5, 6, clamp((-0.6 - z) / 0.14, 0, 1)],
    );
    if (!grave)
      b.add(
        tube(
          curve(
            [
              [0, 0.44, -0.81],
              [0, 0.455, -0.87],
              [0.012, 0.5, -0.92],
              [0, 0.56, -0.95],
            ],
            9,
          ),
          t => 0.026 * Math.sin((Math.min(1, t * 3 + 0.3) * PI) / 2) * (1 - t) + 0.0006,
          6,
        ),
        null,
        '#ff4a10',
        [0, 0.6, 1, 0],
        6,
      );
    for (const [x, z, u] of [
      [-0.11, 0.3, 8],
      [0.11, 0.3, 10],
      [-0.11, -0.36, 12],
      [0.11, -0.36, 14],
    ])
      for (let i = 0; i < 3; i++)
        b.add(
          claw(
            [
              [x + (i - 1) * 0.018, 0.022, z + 0.08],
              [x + (i - 1) * 0.021, 0.016, z + 0.1],
              [x + (i - 1) * 0.022, 0.002, z + 0.115],
            ],
            0.0082,
          ),
          null,
          '#0e0b09',
          mClaw,
          u,
        );
  }
}
export function spider(b) {
  const c = '#1a1512',
    c2 = '#33251a',
    m = [0, 0.42, 0, 13],
    r = rng(8),
    S = once('spiderbody', () => {
      const ab = (x, y, z) =>
          smin(ell(x, y, z, 0, 0.5, -0.42, 0.25, 0.235, 0.31), ell(x, y, z, 0, 0.45, -0.7, 0.055, 0.05, 0.06), 0.05) +
          Math.sin(z * 34) * 0.003,
        ce = (x, y, z) => {
          let d = ell(x, y, z, 0, 0.425, 0.06, 0.165, 0.1, 0.19);
          d = smin(d, ell(x, y, z, 0, 0.45, 0.21, 0.1, 0.085, 0.1), 0.05);
          d = smax(d, -cap(x, y, z, 0, 0.54, 0.06, 0, 0.54, -0.05, 0.016, 0.01), 0.02);
          const a = Math.atan2(x, z - 0.05);
          return d + Math.cos(a * 8) * 0.004;
        };
      return {
        ab,
        A: sculpt(ab, lines(-0.27, [0.27, 0.017]), lines(0.25, [0.75, 0.017]), lines(-0.78, [-0.09, 0.017]), {
          ao: 0.03,
          dark: 0.4,
          tint: (x, y, z) => {
            const w = g(Math.abs(x) - 0.05 - Math.abs(Math.sin(z * 17)) * 0.05, 0.02) * clamp((y - 0.58) / 0.05, 0, 1);
            return [1 + w * 5.5, 1 + w * 0.5, 1 + w * 0.3];
          },
        }),
        C: sculpt(ce, lines(-0.18, [0.18, 0.014]), lines(0.31, [0.56, 0.012]), lines(-0.15, [0.32, 0.014]), { ao: 0.025, dark: 0.4 }),
      };
    });
  b.add(S.A, null, c, m, 2);
  b.add(S.C, null, c2, m, 1);
  b.add(
    once('spiderfur', () =>
      fur(
        S.ab,
        460,
        q => {
          const a = q() * TAU,
            t = q() * PI;
          return [Math.sin(t) * Math.cos(a) * 0.25, 0.5 + Math.sin(t) * Math.sin(a) * 0.235, -0.42 + Math.cos(t) * 0.31];
        },
        () => [0, 0.1, -0.8],
        0.055,
        0.0036,
        r,
        0.75,
      ),
    ),
    null,
    '#4a3826',
    mFur,
    2,
  );
  const E = once('tspark', () => new THREE.SphereGeometry(1, 8, 6));
  for (let i = 0; i < 8; i++) {
    const s = i % 2 ? 1 : -1,
      k = i >> 1,
      R = [0.02, 0.014, 0.012, 0.01][k];
    b.add(
      E,
      mat(s * [0.024, 0.055, 0.034, 0.072][k], [0.472, 0.482, 0.512, 0.505][k], [0.303, 0.28, 0.265, 0.235][k], 0, 0, 0, R),
      '#a01408',
      [0, 0.08, 1.4, 0],
      1,
    );
  }
  for (const s of [-1, 1]) {
    b.add(
      tube(
        [
          [s * 0.035, 0.43, 0.29],
          [s * 0.045, 0.4, 0.335],
          [s * 0.042, 0.345, 0.345],
        ],
        t => 0.03 * (1 - t * 0.3),
        8,
      ),
      null,
      c,
      m,
      1,
    );
    b.add(
      claw(
        [
          [s * 0.042, 0.35, 0.345],
          [s * 0.036, 0.29, 0.355],
          [s * 0.018, 0.245, 0.33],
        ],
        0.0145,
      ),
      null,
      '#090706',
      [0, 0.15, 0, 0],
      1,
    );
    b.add(
      tube(
        [
          [s * 0.085, 0.42, 0.26],
          [s * 0.13, 0.44, 0.35],
          [s * 0.115, 0.33, 0.42],
          [s * 0.1, 0.3, 0.42],
        ],
        t => 0.018 * (1 - t * 0.45),
        7,
      ),
      null,
      c2,
      m,
      1,
    );
  }
  for (let i = 0; i < 8; i++) {
    const s = i % 2 ? 1 : -1,
      a = i >> 1,
      ang = 0.85 - a * 0.56,
      u = 3 + i * 2,
      dx = Math.cos(ang) * s,
      dz = Math.sin(ang),
      P = (q, y) => [dx * q, y, 0.06 + dz * q];
    b.add(
      tube(
        curve([P(0.1, 0.41), P(0.18, 0.5), P(0.3, 0.66), P(0.42, 0.74)], 10),
        t => 0.032 * (1 - 0.25 * Math.sin(t * PI)) * (1 - t * 0.15),
        8,
        { tint: t => 0.8 + g(t - 1, 0.1) * 0.6 },
      ),
      null,
      c,
      m,
      u,
    );
    b.add(
      tube(
        curve([P(0.42, 0.74), P(0.5, 0.7), P(0.65, 0.53), P(0.76, 0.33), P(0.84, 0.15), P(0.94, 0.005)], 20),
        t => 0.026 * (1 - t * 0.78) * (1 + g(t - 0.55, 0.05) * 0.25),
        8,
        { tint: t => (Math.sin(t * 19) > 0.2 ? 1.5 : 0.8) },
      ),
      null,
      c2,
      m,
      u + 1,
    );
    const H = [];
    for (let j = 0; j < 22; j++) {
      const t = r(),
        q = lerp(0.44, 0.84, t),
        y = q < 0.78 ? lerp(0.72, 0.34, (q - 0.44) / 0.34) : lerp(0.34, 0.2, (q - 0.78) / 0.06),
        p = P(q, y),
        n = [r() - 0.5, r() * 0.8 + 0.1, r() - 0.5],
        l = 0.045;
      H.push(tube([p, p.map((e, c) => e + n[c] * l)], w => 0.0028 * (1 - w * 0.8), 3));
    }
    b.add(merge(H), null, '#4a3826', mFur, u + 1);
  }
}

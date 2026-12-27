// Sculpted monsters: bones, and living bodies of muscle, fat, fur and claw. All of them are built for the skeletons in models.js.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './util.js';
import { smin, smax, cap, ell, lines, grad, sculpt, sheet, tube, rbox } from './sculpt.js';
import { mat } from './builder.js';
import { head, merge, rng } from './face.js';

const PI = Math.PI, TAU = PI * 2, memo = new Map(), once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
const g = (v, s) => Math.exp(-(v / s) * (v / s)), SIDE = [[-1, 6, 7, 8, 12, 13, 14], [1, 9, 10, 11, 15, 16, 17]];
const mBone = [0, .7, 0, 13], mSkin = [0, .62, 0, 13], mFur = [0, .85, 0, 14], mL = [0, .62, 0, 12], mW = [0, .92, 0, 17], mClaw = [0, .35, 0, 0];
const HM = mat(0, 1.58, .01);

/** A living shape made of parts. Each part is [bone, 'c' | 'e', numbers…]: a tapered capsule or an ellipsoid. Vertices follow the nearest two bones. */
function flesh(b, key, parts, box, col, mr, { k = .035, res = .0135, bump, tint, ao = .03, dark = .42, blend = .055, cut } = {}) {
  const d1 = (p, x, y, z) => p[1] === 'c' ? cap(x, y, z, p[2], p[3], p[4], p[5], p[6], p[7], p[8], p[9]) : ell(x, y, z, p[2], p[3], p[4], p[5], p[6], p[7]);
  // Arms are kept clear of the hips, so that the skin does not web between them.
  const arm = i => i >= 6 && i <= 11 && !key.startsWith('quad'), arms = parts.filter(p => arm(p[0])), trunk = parts.filter(p => !arm(p[0])),
    sum = (L, x, y, z) => { let d = 9; for (const p of L) { const e = d1(p, x, y, z); d = d > 8 ? e : e < d + k ? smin(d, e, k) : d; } return d; };
  const f = (x, y, z) => {
    let d = sum(trunk, x, y, z);
    if (arms.length && Math.abs(x) > .06) {
      const e = sum(arms, x, y, z), q = smooth(clamp((y - 1.19) / .1, 0, 1));
      d = q >= 1 ? smin(d, e, k) : lerp(Math.min(e, smax(d, .032 - e, .01)), smin(d, e, k), q);
    }
    if (cut && d < .1) d = cut(d, x, y, z); return bump && d < .05 ? d + bump(x, y, z) : d;
  };
  const G = once(key, () => { const L = (a, z) => lines(a, [z, res]); return sculpt(f, L(box[0], box[1]), L(box[2], box[3]), L(box[4], box[5]), { ao, dark, tint }); });
  const w = (x, y, z) => {
    let a = 9, A = 0, c = 9, C = 0; const L = y >= 1.22 || !arms.length ? parts : Math.abs(x) > .06 && sum(arms, x, y, z) < .02 ? arms : trunk;
    for (const p of L) {
      const e = d1(p, x, y, z);
      if (p[0] === A && e < a) a = e; else if (p[0] !== A && e < a) { c = a; C = A; a = e; A = p[0]; } else if (p[0] !== A && e < c) { c = e; C = p[0]; }
    }
    return c > 8 || (y < 1.22 && arm(A) !== arm(C)) ? [A, A, 0] : [A, C, .5 * (1 - clamp((c - a) / blend, 0, 1))];
  };
  b.add(G, null, col, mr, w); return f;
}
/** A smooth line of `n` points through the given ones. */
const curve = (P, n = 14) => new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p)), false, 'centripetal').getPoints(n - 1).map(p => [p.x, p.y, p.z]);
const mirror = L => L.flatMap(p => [-1, 1].map(s => { const q = p.slice(); q[0] = Array.isArray(p[0]) ? p[0][s < 0 ? 0 : 1] : p[0]; q[2] *= s; if (p[1] === 'c') q[5] *= s; return q; }));
const claw = (P, r) => tube(P.length > 2 ? curve(P, 6) : P, t => r * (1 - t * .93), 6, { tint: t => lerp(.7, 1.25, t) });
/** Short hairs lying on a surface: from n points chosen by `at`, each running along `dir`. */
const fur = (f, n, at, dir, len, w, r, lift = .5) => {
  const L = [];
  for (let i = 0; i < n; i++) {
    let p = at(r, i); for (let j = 0; j < 4; j++) { const N = grad(f, ...p, .004), v = f(...p); p = p.map((e, c) => e - N[c] * v); }
    if (Math.abs(f(...p)) > .012) continue;
    const N = grad(f, ...p, .004), d = dir(p), l = len * (.65 + r() * .7), sh = .6 + r() * .6,
        m = c => p.map((e, q) => e + (d[q] + N[q] * lift + (r() - .5) * .25) * l * c);
    L.push(tube([p, m(.5), m(1).map((e, q) => e + (q === 1 ? -l * .12 : 0))], t => w * (1 - t * .9), 3, { tint: t => sh * lerp(.6, 1.15, t) }));
  }
  return merge(L);
};

// ---- bones ----
const skull = () => once('skull', () => {
  const f = (X, y, z) => {
    const x = Math.abs(X); let d = ell(x, y, z, 0, .158, -.02, .071, .076, .09); d = smin(d, ell(x, y, z, 0, .14, .03, .056, .05, .045), .025);
    d = smin(d, ell(x, y, z, 0, .075, .045, .032, .035, .035), .025); d = smin(d, cap(x, y, z, .046, .1, .05, .067, .1, -.005, .0085, .006), .012);
    d = smin(d, cap(x, y, z, .008, .138, .08, .046, .139, .062, .0085, .008), .012); d = smin(d, cap(x, y, z, 0, .125, .08, 0, .105, .094, .006, .005), .008);
    d = smax(d, -ell(x, y, z, .029, .1175, .083, .0195, .0165, .032), .006);
    d = smax(d, -smin(ell(x, y, z, .0065, .083, .088, .006, .012, .02), ell(x, y, z, 0, .092, .09, .005, .011, .018), .004), .004);
    d = smax(d, -ell(x, y, z, .062, .068, .02, .018, .026, .034), .012); d = smax(d, -ell(x, y, z, .067, .135, .028, .009, .025, .022), .012);
    return d + Math.sin(x * 70 + y * 40) * Math.sin(z * 60) * .0008;
  };
  return sculpt(f, lines(-.082, [.082, .0052]), lines(.032, [.245, .0052]), lines(-.12, [.02, .0075], [.105, .0045]), {
    ao: .014, dark: .3, tint: (x, y, z) => .85 + .15 * Math.sin(x * 50 + y * 30) * Math.sin(z * 45 + y * 20)
  });
});
const jaw = () => once('jaw', () => {
  const f = (X, y, z) => {
    const x = Math.abs(X); let d = cap(x, y, z, .047, .022, .016, .057, .088, .0, .0105, .009);
    d = smin(d, cap(x, y, z, .048, .022, .016, .016, .006, .066, .009, .0095), .01); return smin(d, ell(x, y, z, 0, .006, .068, .018, .011, .009), .01);
  };
  return sculpt(f, lines(-.075, [.075, .0052]), lines(-.012, [.102, .0052]), lines(-.02, [.085, .0052]), { ao: .01, dark: .4 });
});
/** The bare skeleton of a man. `H` places things on the head. */
export function bones(b, H, o) {
  const c = o.ember ? '#54453a' : '#94866a', add = (q, bone = 0, m = null, col = c, mr = mBone) => b.add(q, m, col, mr, bone),
    long = (P, r, bone, k = 1.75) => {
      add(tube(curve(P, 15), t => r * (1 + (k - 1) * .72 * (g(t, .1) + g(t - 1, .1)) - .12 * Math.sin(t * PI)), 8, { tint: t => .55 + .45 * Math.sin(t * PI) ** .5 }),
          bone);
      for (const p of [P[0], P[P.length - 1]]) for (const s of [-1, 1]) add(once('knob', () => new THREE.SphereGeometry(1, 9, 7)), bone,
          mat(p[0] + s * r * k * .42, p[1], p[2], 0, 0, 0, r * k * .72, r * k * .8, r * k * .95));
    };
  // spine, ribs and breastbone
  for (let i = 0; i < 19; i++) {
    const y = .985 + i * .034, z = -.045 + Math.sin(i / 15 * 3.1) * -.018 + (i < 4 ? .02 - i * .004 : 0), n = y < 1.12 ? 2 : y < 1.51 ? 3 : 4,
        R = lerp(.031, .02, Math.min(1, i / 15));
    add(once('vert', () => {
      const f = (x, y, z) => {
        let d = smax(Math.hypot(x, z * 1.15) - .8 + Math.cos(y * 3) * -.12, Math.abs(y) - .62, .2);
        d = smin(d, cap(x, y, z, 0, 0, -.6, 0, -.45, -1.9, .26, .14), .2); return smin(d, cap(Math.abs(x), y, z, .5, 0, -.5, 1.5, .1, -.9, .22, .14), .2);
      };
      return sculpt(f, lines(-1.8, [1.8, .27]), lines(-1, [.9, .25]), lines(-2.3, [1.1, .27]), { ao: .3, dark: .35 });
    }), n, mat(0, y, z, 0, 0, 0, R, .0255, R));
  }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
    const y0 = 1.445 - i * .037, k = Math.sin((i + 1.6) / 10.5 * PI), rx = .072 + k * .076, rz = .06 + k * .058, end = i < 6 ? .24 : .55 + (i - 6) * .5,
        dr = .045 + i * .006, P = Array.from({ length: 13 }, (_, j) => {
      const t = j / 12, a = lerp(PI - .16, end, t);
      return [s * Math.sin(a) * rx, y0 - Math.sin(t * 1.9) * dr + (t > .75 && i < 7 ? (t - .75) * .1 : 0), Math.cos(a) * rz + (a > 1.6 ? -.006 : .012)];
    });
    add(tube(P, t => .0078 * (1 - t * .25), 6, { flat: .62, up: p => [p[0], 0, p[2]], tint: t => .55 + .45 * Math.sin(Math.min(1, t + .15) * PI * .8) }), 3);
  }
  add(sheet(4, 10, (u, v) => {
    const w = lerp(.011, .019, v) + g(v - .92, .1) * .009; return [(u - .5) * 2 * w, lerp(1.2, 1.435, v), .13 - (v - .45) ** 2 * .1 - Math.abs(u - .5) * .008];
  }, { th: .01 }), 3);
  for (const s of [-1, 1]) {
    add(tube([[s * .018, 1.44, .092], [s * .07, 1.462, .09], [s * .13, 1.468, .05], [s * .185, 1.468, .005]], t => .0088 * (1 + g(t, .1) * .6 + g(t - 1, .12) * .7), 7),
        3);
    add(sheet(6, 7, (u, v) => {
      const w = lerp(.008, .062, v ** .7);
      return [s * (.075 + (u - .1) * w * 1.15 + (1 - v) * .015), lerp(1.29, 1.45, v), -.098 + u * .022 * v - Math.sin(v * 3) * .006];
    }, { th: .007 }), 3);
  }
  // hips
  add(once('pelvis', () => {
    const f = (X, y, z) => {
      const x = Math.abs(X); let d = ell(x, y, z, .078, .985, -.012, .062, .062, .042); d = smax(d, -ell(x, y, z, .05, 1.005, .03, .052, .062, .04), .014);
      d = smin(d, ell(x, y, z, 0, .965, -.06, .036, .055, .02), .02); d = smin(d, cap(x, y, z, .088, .925, .008, .012, .905, .05, .02, .0125), .018);
      return smin(d, cap(x, y, z, .07, .915, -.01, .05, .865, .005, .017, .014), .016);
    };
    return sculpt(f, lines(-.155, [.155, .0088]), lines(.835, [1.06, .0088]), lines(-.095, [.075, .0088]), { ao: .02, dark: .35 });
  }), 1);
  for (const [s, S, E, HA, HI, KN, FO] of SIDE) {
    long([[s * .198, 1.44, 0], [s * .214, 1.33, .004], [s * .228, 1.22, 0], [s * .235, 1.165, 0]], .0135, S, 1.9);
    long([[s * .226, 1.15, .004], [s * .238, 1.03, .018], [s * .24, .92, .026]], .0085, E, 1.7);
    long([[s * .246, 1.165, -.01], [s * .256, 1.03, -.002], [s * .262, .92, .022]], .0085, E, 1.7);
    long([[s * .088, .925, 0], [s * .118, .9, 0], [s * .114, .72, .014], [s * .11, .525, .008]], .0175, HI, 1.85);
    long([[s * .108, .492, .008], [s * .11, .3, .004], [s * .11, .082, -.008]], .0155, KN, 1.7);
    long([[s * .133, .47, -.006], [s * .137, .28, -.012], [s * .132, .085, -.014]], .0065, KN, 1.6);
    add(rbox(.45, 4), KN, mat(s * .11, .512, .036, 0, 0, 0, .034, .038, .02));
    const full = s < 0 ? o.wpn && !o.wpn.endsWith('bow') : 1; add(rbox(.4, 4), HA, mat(s * .25, .905, .022, 0, 0, 0, .026, .032, .05));
    for (let i = 0; i < 4; i++) {
      const z = .068 - i * .019, K = full ? [[.254, .895], [.271, .862], [.264, .84], [.243, .838], [.23, .85]]
          : [[.254, .895], [.262, .855], [.257, .82], [.246, .795], [.235, .782]];
      for (let j = 0; j < 4; j++) add(tube([[s * K[j][0], K[j][1], lerp(.045, z, Math.min(1, j * .6 + .4))], [s * K[j + 1][0], K[j + 1][1], z]], t => .0052 * (1 + g(t, .2) * .35 + g(t - 1, .2) * .35), 5),
          HA);
    }
    add(tube([[s * .245, .9, .055], [s * .23, .872, .078], [s * .222, .85, .072]], .0055, 5), HA);
    add(rbox(.4, 4), FO, mat(s * .111, .042, -.03, .2, 0, 0, .036, .052, .064));
    for (let i = 0; i < 5; i++) {
      const x = s * (.111 + (i - 2) * .0125), L = .135 - Math.abs(i - 1) * .012;
      add(tube([[lerp(s * .111, x, .5), .05, .01], [x, .034, .06], [x + s * (i - 2) * .003, .014, .1], [x + s * (i - 2) * .004, .009, L]], t => .0072 * (1 + g(t - .62, .08) * .4) * (1 - t * .25), 5),
          FO);
    }
  }
  // skull
  H(skull(), c, mBone); H(jaw(), c, mBone, 21); const T = [];
  for (const lo of [0, 1]) for (let i = 0; i < 10; i++) {
    const a = (i - 4.5) * .2, x = Math.sin(a) * .027, z = .05 + Math.cos(a) * (lo ? .024 : .029), q = rbox(.35, 2);
    q.applyMatrix4(mat(x, lo ? .021 : .043, z, 0, a, 0, .0056, .0135 - Math.abs(a) * .003, .005)); H(q, '#c2b48f', [0, .4, 0, 0], lo ? 21 : 5);
  }
  for (const s of [-1, 1]) H(once('spark', () => new THREE.SphereGeometry(1, 8, 6)), o.eye || (o.ember ? '#ff6a1a' : '#9fd8ff'), [0, .4, 6, 0], 5, mat(s * .029, .117, .07, 0, 0, 0, .0062));
}

// ---- hands and feet with claws ----
export function paw(b, s, bone, col, mr, { size = 1, n = 4, nail = '#1d1711', len = .05, long = 1, fist = false } = {}) {
  const wrist = (x, y) => [bone, bone - 1, clamp((y - .9) / .07, 0, 1)]; // the wrist stays with the forearm
  if (fist) {
    const G = once('fist', () => {
      const f = (x, y, z) => {
        let d = ell(x, y, z, .014, .045, 0, .02, .034, .043); d = smin(d, cap(x, y, z, 0, .07, -.01, 0, .125, -.02, .025, .019), .025);
        for (let i = 0; i < 4; i++) {
          const Z = lerp(.034, -.034, i / 3); let e = cap(x, y, z, .026, .022, Z, .03, -.02, Z, .0125, .0125);
          e = smin(e, cap(x, y, z, .03, -.02, Z, -.004, -.038, Z, .0125, .0115), .005);
          e = smin(e, cap(x, y, z, -.004, -.038, Z, -.031, -.012, Z, .0115, .009), .005); d = smin(d, e, .006);
        }
        let t = cap(x, y, z, .0, .052, .03, -.03, .03, .044, .015, .013); t = smin(t, cap(x, y, z, -.03, .03, .044, -.037, -.002, .03, .013, .009), .005);
        return smin(d, t, .008);
      };
      return sculpt(f, lines(-.053, [.052, .0066]), lines(-.058, [.152, .0074]), lines(-.055, [.066, .0066]), { ao: .012, dark: .35 });
    });
    b.add(G, mat(s * .25, .875, .035, 0, 0, 0, s * size, size, size), col, mr, wrist); return;
  }
  const G = once(`paw${n}${long}`, () => {
    const f = (x, y, z) => {
      let d = ell(x, y, z, .012, .02, 0, .021, .05, .043); d = smin(d, cap(x, y, z, 0, .07, -.01, 0, .125, -.02, .025, .019), .025);
      for (let i = 0; i < n; i++) {
        const Z = lerp(.036, -.034, i / (n - 1)), q = 1 - Math.abs(i / (n - 1) - .4) * .22;
        let e = cap(x, y, z, .016, -.012, Z, .02, -.06 * long * q, Z * 1.12, .0135, .0115);
        e = smin(e, cap(x, y, z, .02, -.06 * long * q, Z * 1.12, .002, -.105 * long * q, Z * 1.2, .012, .008), .006); d = smin(d, e, .009);
      }
      let t = cap(x, y, z, 0, .035, .03, -.02, -.005, .058, .0155, .012); t = smin(t, cap(x, y, z, -.02, -.005, .058, -.026, -.045, .056, .0115, .0075), .005);
      return smin(d, t, .01);
    };
    return sculpt(f, lines(-.045, [.045, .0072]), lines(-.125 * long, [.152, .0082]), lines(-.065, [.075, .0072]), { ao: .012, dark: .4 });
  });
  const M = mat(s * .25, .875, .035, 0, 0, 0, s * size, size, size); b.add(G, M, col, mr, wrist); if (!nail) return;
  for (let i = 0; i < n; i++) {
    const Z = lerp(.036, -.034, i / (n - 1)) * 1.2, q = 1 - Math.abs(i / (n - 1) - .4) * .22, y = -.1 * long * q;
    b.add(claw([[.004, y, Z], [-.004, y - len * .55, Z * 1.05], [-.02, y - len, Z * 1.06]], .0078), M, nail, mClaw, bone);
  }
  b.add(claw([[-.026, -.04, .056], [-.034, -.065, .054], [-.046, -.08, .05]], .007), M, nail, mClaw, bone);
}
const footParts = (q = 1) => [[[14, 17], 'c', .11, .075, -.02, .112, .05, .06, .038 * q, .034 * q],
    ...[-1, 0, 1].map(i => [[14, 17], 'c', .112 + i * .02 * q, .04, .06, .114 + i * .027 * q, .022, .125, .02 * q, .015 * q]),
    [[14, 17], 'e', .11, .035, -.045, .03 * q, .034, .032 * q]];
const toeClaws = (b, q, c) => {
  for (const [s, , , , , , FO] of SIDE) for (const i of [-1, 0, 1]) b.add(claw([[s * (.114 + i * .027 * q), .026, .132], [s * (.115 + i * .029 * q), .022, .155], [s * (.116 + i * .03 * q), .006, .172]], .009 * q),
      null, c, mClaw, FO);
};
/** The muscles of an upright creature. `a` thickens the arms, `l` the legs, `w` the shoulders, `t` the trunk. */
const body = ({ a = 1, l = 1, w = 1, t = 1, belly = 0, hump = 0 }) => [
  [1, 'e', 0, .94, -.005, .135 * t, .1, .105 * t], [2, 'e', 0, 1.09, .004 + belly * .045, .118 * t + belly * .07, .13 + belly * .03, .092 * t + belly * .1],
    [3, 'e', 0, 1.29, 0, .148 * t * w, .15, .108 * t], [3, 'c', 0, 1.42, -.02 - hump * .05, 0, 1.52, -.015 + hump * .01, .07 * t, .06 * t],
    [4, 'c', 0, 1.5, -.012, 0, 1.6, .005, .058 * t, .052 * t], ...(hump ? [[3, 'e', 0, 1.4, -.075, .13 * w, .085 * hump, .07]] : []),
  ...mirror([[3, 'e', .068 * t, 1.335, .062 * t, .07 * t, .055, .042 * t], [3, 'c', .03, 1.5, -.035, .15 * w, 1.455, -.02, .04 * t, .04 * t], [3, 'e', .085 * w, 1.25, -.055, .062 * t, .11, .045 * t],
    [[6, 9], 'e', .198 * w, 1.425, 0, .064 * a, .07 * a, .066 * a], [[6, 9], 'c', .205 * w, 1.42, 0, .235, 1.17, 0, .046 * a, .037 * a],
      [[6, 9], 'e', .216 * w, 1.31, .018 * a, .042 * a, .075, .04 * a], [[6, 9], 'e', .224 * w, 1.32, -.022 * a, .037 * a, .08, .036 * a],
    [[7, 10], 'c', .235, 1.16, 0, .25, .93, .024, .038 * a, .026 * a], [[7, 10], 'e', .241, 1.09, .008, .044 * a, .07, .042 * a],
    [[12, 15], 'c', .095, .9, 0, .11, .52, .006, .08 * l, .05 * l], [[12, 15], 'e', .105, .76, .028 * l, .06 * l, .13, .05 * l], [[12, 15], 'e', .09, .88, -.05, .07 * l, .075, .06 * l], [[13, 16], 'c', .11, .5, .008, .11, .12, -.012, .048 * l, .031 * l], [[13, 16], 'e', .112, .36, -.035 * l, .043 * l, .095, .04 * l], [[13, 16], 'e', .11, .505, .03, .036 * l, .04, .03 * l]])];
const HU = [-.36, .36, -.005, 1.6, -.26, .27];
/** A ragged cloth or hide round the hips. */
function loin(b, col, { len = .55, t = 1, ws = 1, m = mW, fr = 1, belt = '#2a1d13' } = {}) {
  const S = (x, y) => [1, x < 0 ? 12 : 15, clamp((.98 - y) / .28, 0, .95) * clamp(Math.abs(x) * 8, 0, 1)];
  b.add(sheet(40, 10, (u, v) => {
    const a = u * TAU, k = 1 - v, L = len - .06 * fr * Math.abs(Math.sin(a * 6.3 + 1)) - .05 * fr * Math.abs(Math.sin(a * 2.3)), y = lerp(L, .985, v),
        R = lerp(ws, 1, smooth(Math.min(1, k * 3))) + k * .28 + Math.sin(a * 7) * .04 * k;
    return [Math.sin(a) * (.152 * t * R + .034 * Math.sin(Math.min(1, k * 3) * PI / 2)), y,
        Math.cos(a) * (.124 * t * R * (1 + k * .12) + .022 * Math.sin(Math.min(1, k * 2) * PI / 2))];
  }, { wrap: true, th: .006, both: true, tint: (u, v) => (.78 + .25 * Math.sin(u * TAU * 7)) * lerp(.65, 1, clamp(v * 3, 0, 1)) }), null, col, m, S);
  b.add(tube(Array.from({ length: 30 }, (_, i) => {
    const a = i / 30 * TAU; return [Math.sin(a) * .158 * t * ws, .975 + Math.sin(a * 2) * .008, Math.cos(a) * .13 * t * ws];
  }), .017, 6, { closed: true, flat: .5, up: p => [p[0], 0, p[2]] }), null, belt, mL, 1);
}
const strap = (b, col, t, w = .022, s = 1) => b.add(tube(Array.from({ length: 26 }, (_, i) => {
  const a = i / 26 * TAU; return [Math.sin(a) * .168 * t, 1.25 - Math.sin(a) * .2 * s, Math.cos(a) * .135 * t - .002];
}), w, 6, { closed: true, flat: .3, up: p => [p[0], 0, p[2] * 1.3] }), null, col, mL, (x, y) => y > 1.2 ? [3, 3, 0] : [2, 3, clamp((y - 1.05) / .15, 0, 1)]);
const onHead = (b, s = 1, m = null) => {
  const M = HM.clone().multiply(mat(0, m ? m[0] : 0, m ? m[1] : 0, 0, 0, 0, s)), nw = (x, y) => y > 1.55 ? [4, 5, clamp((y - 1.55) / .05, 0, 1)]
      : [3, 4, clamp((y - 1.46) / .07, 0, 1)];
  return (q, c, mr, bone, mm) => b.add(q, mm ? M.clone().multiply(mm) : M, c, mr, bone === 'neck' || bone === 'nape' ? nw : bone || 5);
};

export function ghoul(b, o) {
  const skin = '#6d6c5a', H = onHead(b, 1.04);
  flesh(b, 'ghoul', [...body({ a: .74, l: .72, w: .95, t: .82, hump: .7 }), ...mirror(footParts(.9))], HU, skin, mSkin, {
    k: .022,
      bump: (x, y, z) => (y > 1.12 && y < 1.4 && z > -.02
          ? Math.sin(y * 165 + Math.abs(x) * 26) * .0042 * clamp(Math.abs(x) * 14, 0, 1) * clamp((.165 - Math.abs(x)) * 40, 0, 1)
          : 0) + (z < -.05 && Math.abs(x) < .03 && y > .95 ? Math.sin(y * 150) * .006 : 0) + Math.sin(x * 90 + y * 60) * .0008,
      tint: (x, y, z) => {
        const n = Math.sin(x * 23 + y * 17) * Math.sin(y * 31 - z * 27); const q = 1 - clamp(n - .3, 0, 1) * .5, d = clamp((1.0 - y) * .35, 0, .3);
        return [q * (1 - d), q * (1 - d) * .97, q * (1 - d) * .9];
      }
  });
  ghoulHead(H, skin); for (const [s, , , HA] of SIDE) paw(b, s, HA, skin, mSkin, { size: 1.08, len: .085, long: 1.25 }); toeClaws(b, .9, '#1d1711');
  loin(b, '#33291f', { len: .62, t: 1, ws: .8, fr: 1.4 });
}
export function ghoulHead(H, skin) {
  head(H, {
    skin, seed: 77, sex: 'm', eye: '#ffd34a', face: { gaunt: 1.6, rot: 1, ear: 1.15, brow: 1.4, jaw: .4, nose: -1.8, age: 1.6, stubble: 0, neck: -.6 }
  });
  H(tube(Array.from({ length: 11 }, (_, i) => {
    const a = (i / 10 - .5) * 1.9; return [Math.sin(a) * .036, .05 + Math.cos(a) * -.006 + Math.abs(a) * .012, .044 + Math.cos(a) * .047];
  }), t => .0098 * Math.sin(clamp(t, .04, .96) * PI) ** .5, 6), '#1c0a08', [0, .3, 0, 0]);
  for (const lo of [0, 1]) for (let i = 0; i < 8; i++) {
    const a = (i - 3.5) * .21, x = Math.sin(a) * .036, z = .0475 + Math.cos(a) * .047, y = .047 + Math.abs(a) * .011,
        L = (i === 1 || i === 6 ? .021 : .0125) * (lo ? 1 : -1);
    H(claw([[x, y - L * .55, z], [x, y - L * .05, z + .004], [x * .98, y + L * .5, z + .003]], .0034), '#cfc199', [0, .35, 0, 0]);
  }
}

export function troll(b, o) {
  const skin = '#48533c', r = rng(5), H = onHead(b, 1.05),
    f = flesh(b, 'troll',
        [...body({ a: 1.02, l: .92, w: 1.12, t: .98, hump: 1.4 }), ...mirror([[[7, 10], 'e', .238, 1.16, -.03, .04, .045, .035], ...footParts(1.15)])], HU,
        skin, mSkin, {
      k: .026,
        bump: (x, y, z) => {
          const n = Math.sin(x * 47 + y * 31) * Math.sin(y * 53 - z * 41) * Math.sin(z * 37 + x * 29);
          return -Math.max(0, n - .22) * .02 + (z < -.05 && Math.abs(x) < .04 && y > 1 ? Math.sin(y * 105) * .008 : 0);
        },
        tint: (x, y, z) => {
          const n = Math.sin(x * 47 + y * 31) * Math.sin(y * 53 - z * 41) * Math.sin(z * 37 + x * 29),
              q = 1 + Math.max(0, n - .22) * 1.1 - clamp(z * 2, -.2, .15);
          return [q * (z > .04 ? 1.15 : .95), q, q * .85];
        }
    });
  H(once('trollhead', () => {
    const h = (X, y, z) => {
      const x = Math.abs(X); let d = ell(x, y, z, 0, .15, -.02, .068, .078, .088); d = smin(d, ell(x, y, z, 0, .065, .035, .052, .062, .05), .03);
      d = smin(d, cap(x, y, z, .052, .06, 0, .02, .012, .075, .022, .021), .025); d = smin(d, cap(x, y, z, 0, .138, .072, .05, .146, .058, .019, .016), .016);
      d = smax(d, -ell(x, y, z, .031, .114, .09, .019, .014, .022), .01); let n = cap(x, y, z, 0, .125, .08, 0, .085, .145, .012, .019);
      n = smin(n, cap(x, y, z, 0, .085, .145, 0, .045, .165, .0185, .011), .01); n = smin(n, ell(x, y, z, .015, .088, .115, .011, .011, .016), .01);
      d = smin(d, n, .013); d = smin(d, cap(x, y, z, .045, .092, .055, .055, .085, .03, .014, .012), .018);
      d = smax(d, -ell(x, y, z, 0, .037 + x * .12, .095, .043, .0085, .03), .005); const er = cap(x, y, z, .068, .11, -.01, .135, .17, -.045, .017, .004);
      d = smin(d, smax(er, -cap(x, y, z, .078, .118, -.002, .125, .16, -.03, .008, .002), .004), .01);
      d = smin(d, cap(x, y, z, 0, .04, -.03, 0, -.13, -.03, .055, .062), .03); return d - Math.max(0, Math.sin(x * 90 + y * 70) * Math.sin(z * 80) - .3) * .004;
    };
    return sculpt(h, lines(-.145, [.145, .0062]), lines(-.11, [.02, .011], [.245, .0058]), lines(-.12, [.02, .011], [.182, .0058]), {
      ao: .016, dark: .35, tint: (x, y, z) => z > .09 && y < .11 ? [1.15, .95, .85] : 1
    });
  }), skin, mSkin, 'neck');
  const eye = once('tspark', () => new THREE.SphereGeometry(1, 8, 6));
  for (const s of [-1, 1]) {
    H(eye, '#ff5a2a', [0, .3, 4.5, 0], 5, mat(s * .031, .113, .071, 0, 0, 0, .0088));
    H(claw([[s * .027, .03, .092], [s * .032, .055, .102], [s * .03, .08, .1]], .0072), '#c2b48c', mClaw);
    H(claw([[s * .012, .028, .098], [s * .013, .044, .104]], .005), '#c2b48c', mClaw);
  }
  H(once('trollhair', () => {
    const L = [];
    for (let i = 0; i < 60; i++) {
      const a = PI + (r() - .5) * 3.4, y = .12 + r() * .11, k = Math.sqrt(Math.max(.05, 1 - ((y - .15) / .085) ** 2)),
          p = [Math.sin(a) * .068 * k, y, -.02 + Math.cos(a) * .088 * k], l = .12 + r() * .13;
      L.push(tube([p, [p[0] * 1.35, y + .012, p[2] * 1.3 - .01], [p[0] * 1.5 + (r() - .5) * .03, y - l * .5, p[2] * 1.5 - .02], [p[0] * 1.5 + (r() - .5) * .05, y - l, p[2] * 1.45 - .015]],
          t => .0085 * (1 - t * .85), 5, { flat: .6, tint: t => .6 + r() * .5 }));
    }
    return merge(L);
  }), '#1a2016', mFur);
  b.add(once('trollmane', () => fur(f, 110, (q, i) => [(q() - .5) * .16, 1.0 + q() * .5, -.16], () => [0, -.75, -.45], .1, .0075, r)), null, '#1a2016', mFur,
      (x, y) => y > 1.2 ? [3, 3, 0] : [2, 3, clamp((y - 1.05) / .15, 0, 1)]);
  for (const [s, , , HA] of SIDE) paw(b, s, HA, skin, mSkin, { size: 1.5, len: .085, long: 1.25, nail: '#16120d' }); toeClaws(b, 1.25, '#16120d');
  loin(b, '#2b2118', { len: .56, t: 1.12, ws: .84, fr: 1.6, m: mFur });
}
export function ogre(b, o, kit) {
  const skin = '#6e6447', H = onHead(b, 1.12);
  flesh(b, 'ogre', [...body({ a: 1.5, l: 1.28, w: 1.28, t: 1.38, belly: 1, hump: .8 }), ...mirror(footParts(1.3))], [-.42, .42, -.005, 1.6, -.28, .36], skin,
      mSkin, {
    k: .04, res: .0145, bump: (x, y, z) => Math.sin(x * 60 + y * 40) * Math.sin(y * 50 + z * 60) * .0012 + (z > .1 && g(y - 1.09, .02) * -.004),
      cut: (d, x, y, z) => smax(d, -Math.hypot(x, (y - 1.06), (z - .245)) + .012, .012),
      tint: (x, y, z) => {
        const n = Math.sin(x * 19 + y * 13) * Math.sin(y * 23 - z * 21), q = 1 - clamp(n - .35, 0, 1) * .35;
        return z > .1 && y > 1 && y < 1.25 ? [q * 1.1, q * 1.03, q] : q;
      }
  });
  H(once('ogrehead', () => {
    const h = (X, y, z) => {
      const x = Math.abs(X); let d = ell(x, y, z, 0, .142, -.02, .07, .068, .088); d = smin(d, ell(x, y, z, 0, .058, .028, .068, .054, .06), .03);
      d = smin(d, cap(x, y, z, .034, .028, .066, 0, .02, .088, .028, .027), .02); d = smin(d, cap(x, y, z, 0, .129, .076, .055, .141, .054, .024, .018), .014);
      d = smin(d, ell(x, y, z, .051, .088, .052, .024, .02, .028), .015); d = smax(d, -ell(x, y, z, .032, .114, .092, .0165, .011, .022), .008);
      let n = cap(x, y, z, 0, .126, .08, 0, .1, .102, .013, .018); n = smin(n, ell(x, y, z, .018, .084, .1, .0145, .0125, .017), .01);
      n = smax(n, -ell(x, y, z, .013, .075, .113, .006, .007, .008), .003); d = smin(d, n, .01);
      d = smax(d, -ell(x, y, z, 0, .05 - x * .14, .1, .05, .0065, .034), .005); d = smin(d, cap(x, y, z, 0, .036, .11, .034, .035, .09, .011, .009), .009);
      d = smin(d, cap(x, y, z, .068, .11, -.01, .102, .132, -.034, .017, .008), .01); d = smin(d, cap(x, y, z, 0, .04, -.03, 0, -.1, -.03, .078, .083), .035);
      return d + Math.sin(y * 210) * .0012 * clamp((y - .145) * 60, 0, 1) * clamp(z * 20, 0, 1);
    };
    return sculpt(h, lines(-.14, [.14, .0062]), lines(-.2, [.01, .011], [.225, .0058]), lines(-.14, [.02, .011], [.148, .0056]), {
      ao: .016, dark: .3, tint: (x, y, z) => z > .09 && y > .06 && y < .11 ? [1.2, .85, .75] : y < .05 && y > .02 && z > .07 ? [1, .78, .7] : 1
    });
  }), skin, mSkin, 'neck');
  const eg = once('tspark', () => new THREE.SphereGeometry(1, 8, 6));
  for (const s of [-1, 1]) {
    H(eg, '#a8701c', [0, .25, .35, 0], 5, mat(s * .032, .112, .071, 0, 0, 0, .0098));
    H(eg, '#0a0705', [0, .2, 0, 0], 5, mat(s * .0315, .1125, .0785, 0, 0, 0, .0036));
    H(tube(curve([[s * .012, .117, .084], [s * .03, .1215, .0835], [s * .05, .118, .072]], 8), .0078, 6), skin, mSkin);
    H(claw([[s * .026, .036, .1], [s * .032, .058, .115], [s * .029, .084, .11]], .0088), '#c4b78c', mClaw);
  }
  {
    const r = rng(12), L = [];
    for (let q = 0; q < 26; q++) {
      const a = r() * TAU, l = .1 + r() * .07, x = Math.sin(a) * .016, z = -.05 + Math.cos(a) * .016;
      L.push(tube(curve([[x, .195, z], [x * 1.2, .245, z - .015], [x * 3, .235, z - .06 - r() * .02], [x * 4, .235 - l, z - .085]], 8),
          t => .0068 * (1 - t * .85), 4, { tint: () => .6 + r() * .6 }));
    }
    H(merge(L), '#1d150e', mFur);
    H(tube(Array.from({ length: 12 }, (_, q) => {
      const a = q / 12 * TAU; return [Math.sin(a) * .023, .222, -.05 + Math.cos(a) * .023];
    }), .007, 5, { closed: true }), '#4a2a18', mL);
  }
  for (const [s, , , HA] of SIDE) paw(b, s, HA, skin, mSkin, { size: 1.35, nail: '#4a3c2a', len: .022, long: .85, fist: s < 0 });
  loin(b, '#46321f', { len: .56, t: 1.5, m: mFur, fr: 1.2 }); toeClaws(b, 1.35, '#4a3c2a');
  strap(b, '#2f2015', 1.5, .034); const K = once('skullsmall', skull);
  for (let i = 0; i < 3; i++) {
    const a = -.5 + i * .42, y = 1.25 - Math.sin(a) * .2;
    b.add(K, mat(Math.sin(a) * .255, y - .09, Math.cos(a) * .235, .1, a, .1, .55), '#b0a284', mBone, y > 1.2 ? 3 : 2);
  }
  for (const [s, S] of SIDE) if (s > 0) {
    b.add(sheet(16, 8, (u, v) => {
      const p = (u - .5) * 2.4, t = lerp(-.5, 1.1, v), q = .125 + (v > .85 ? .008 : 0);
      return [s * (.215 + Math.sin(t) * Math.cos(p) * q), 1.44 + Math.cos(t) * Math.cos(p) * q * .95, Math.sin(p) * q * 1.1];
    }, { th: .008, c: [s * .2, 1.4, 0] }), null, '#3a2819', mL, S);
    for (let i = 0; i < 5; i++) {
      const p = (i - 2) * .42, t = .45, q = .13;
      b.add(claw([[s * (.215 + Math.sin(t) * Math.cos(p) * q), 1.44 + Math.cos(t) * Math.cos(p) * q * .95, Math.sin(p) * q], [s * (.215 + Math.sin(t) * Math.cos(p) * .2), 1.44 + Math.cos(t) * Math.cos(p) * .2, Math.sin(p) * .17]], .016),
          null, '#9c8f72', mBone, S);
    }
  }
  for (const [s, , E] of SIDE) b.add(sheet(16, 5, (u, v) => {
    const a = u * TAU, y = lerp(.96, 1.06, v);
    return [s * lerp(.249, .242, v) + Math.sin(a) * lerp(.053, .068, v), y, lerp(.02, .01, v) + Math.cos(a) * lerp(.053, .066, v)];
  }, { wrap: true, th: .006, c: [s * .245, null, .01] }), null, '#33241a', mL, E);
  kit.weapon(b, 'club', mat(-.25, .875, .04, PI / 2), 8, { spiked: 1 });
}
export function gnoll(b, o, kit) {
  const col = '#5e4a32', r = rng(9), H = onHead(b, 1.06, [-.055, .05]), chief = o.helm,
    f = flesh(b, 'gnoll', [...body({ a: 1.02, l: .92, w: 1.08, t: 1.02, hump: 1 }), ...mirror(footParts(1.05))], HU, col, mFur, {
      k: .028, bump: (x, y, z) => Math.sin(x * 120 + y * 45) * Math.sin(y * 70 + z * 120) * .0018,
        tint: (x, y, z) => {
          const n = Math.sin(x * 34 + y * 11) * Math.sin(y * 29 + z * 31), sp = n > .42 && z < .08 ? .42 : 1, q = z > .06 && y > 1 ? 1.25 : 1, lo = y < .3
              || (Math.abs(x) > .2 && y < 1.05) ? .6 : 1;
          return sp * q * lo;
        }
    });
  const hf = (X, y, z) => {
    const x = Math.abs(X); let d = ell(x, y, z, 0, .145, -.012, .07, .075, .086); d = smin(d, cap(x, y, z, 0, .115, .05, 0, .078, .165, .046, .029), .03);
    d = smin(d, ell(x, y, z, 0, .083, .185, .024, .02, .02), .012); d = smin(d, cap(x, y, z, .034, .15, .055, .05, .15, .02, .016, .014), .015);
    d = smax(d, -ell(x, y, z, .037, .133, .08, .012, .009, .016), .006); d = smin(d, cap(x, y, z, .04, .08, .02, .03, .07, .09, .024, .016), .02);
    const e = ell(x, y, z, .072, .245, -.03, .026, .05, .012); d = smin(d, smax(e, -ell(x, y, z, .074, .25, -.018, .018, .038, .009), .004), .012);
    d = smin(d, cap(x, y, z, 0, .06, -.045, 0, -.12, -.06, .072, .09), .04); return d;
  };
  H(once('gnollhead', () => sculpt(hf, lines(-.105, [.105, .0068]), lines(-.1, [.03, .012], [.3, .0066]), lines(-.13, [.03, .011], [.21, .0066]), {
    ao: .016, dark: .38, tint: (x, y, z) => z > .1 ? lerp(1, .38, clamp((z - .1) / .07, 0, 1)) : Math.sin(x * 60) * Math.sin(y * 50 + z * 30) > .5 ? .55 : 1.05
  })), col, mFur, 'neck');
  H(once('gnolljaw', () => sculpt((X, y, z) => {
    const x = Math.abs(X); let d = cap(x, y, z, .034, .05, .03, .012, .03, .15, .016, .013); return smin(d, ell(x, y, z, 0, .032, .11, .016, .012, .045), .015);
  }, lines(-.06, [.06, .0068]), lines(.008, [.075, .0062]), lines(0, [.175, .0072]))), '#45341f', mFur, 21);
  H(rbox(.45, 5), '#0f0b09', [0, .25, 0, 0], 5, mat(0, .092, .2, 0, 0, 0, .034, .024, .022));
  H(tube([[0, .05, .05], [0, .048, .1], [0, .044, .15]], .017, 6, { flat: .4, up: () => [0, 1, 0] }), '#6a2a28', [0, .3, 0, 0], 21);
  for (const s of [-1, 1]) {
    H(once('tspark', () => new THREE.SphereGeometry(1, 8, 6)), '#ffb42a', [0, .3, 3.5, 0], 5, mat(s * .038, .134, .068, 0, 0, 0, .0085));
    H(claw([[s * .02, .068, .165], [s * .021, .045, .172], [s * .019, .03, .166]], .0062), '#d6caa4', mClaw);
    H(claw([[s * .013, .036, .145], [s * .016, .054, .152], [s * .016, .066, .15]], .0055), '#d6caa4', mClaw, 21);
    for (let i = 0; i < 5; i++) {
      H(claw([[s * (.025 + i * .003), .067, .145 - i * .016], [s * (.026 + i * .003), .052, .147 - i * .016]], .0042), '#d6caa4', mClaw);
      H(claw([[s * (.02 + i * .0035), .04, .13 - i * .015], [s * (.021 + i * .0035), .053, .132 - i * .015]], .0038), '#d6caa4', mClaw, 21);
    }
  }
  H(once('gnollruff', () => fur(hf, 260, q => {
    const a = PI + (q() - .5) * 4.4; return [Math.sin(a) * .08, lerp(-.09, .12, q()), -.04 + Math.cos(a) * .08];
  }, () => [0, -1, -.25], .062, .0062, r, .35)), '#4a3823', mFur, 'neck');
  H(once('gnollmane', () => {
    const L = [];
    for (let i = 0; i < 46; i++) {
      const t = r(), x = (r() - .5) * .05, y = lerp(.21, .02, t), z = lerp(.02, -.1, Math.min(1, t * 1.8));
      L.push(tube([[x, y, z], [x * 1.4, y + .035 * (1 - t), z - .04], [x * 1.8 + (r() - .5) * .02, y + .01 - t * .04, z - .085 - r() * .03]],
          q => .0085 * (1 - q * .9), 4, { tint: () => .6 + r() * .6 }));
    }
    return merge(L);
  }), '#241a11', mFur);
  b.add(once('gnollfur', () => fur(f, 420, (q, i) => {
    const a = i % 4 ? PI + (q() - .5) * 2.3 : q() * TAU;
    return i % 4 ? [Math.sin(a) * .17, 1 + q() * .5, Math.cos(a) * .13]
        : [(q() < .5 ? -1 : 1) * (.225 + Math.sin(a) * .05), .98 + q() * .46, Math.cos(a) * .05];
  }, () => [0, -1, -.15], .055, .0062, r, .28)), null, '#4a3823', mFur,
    (x, y) => Math.abs(x) > .185 && y < 1.44 ? [x < 0 ? 7 : 10, x < 0 ? 6 : 9, clamp((y - 1.1) / .12, 0, 1)] : y > 1.2 ? [3, 3, 0]
        : [2, 3, clamp((y - 1.05) / .15, 0, 1)]);
  b.add(once('gnollspine', () => fur(f, 90, q => [(q() - .5) * .05, 1.05 + q() * .46, -.19], () => [0, -.3, -.9], .1, .0095, r)), null, '#241a11', mFur,
      (x, y) => y > 1.2 ? [3, 3, 0] : [2, 3, clamp((y - 1.05) / .15, 0, 1)]);
  for (const [s, , E, HA] of SIDE) {
    paw(b, s, HA, '#45341f', mFur, { size: 1.12, len: .035, long: .95, fist: s < 0 ? !o.wpn.endsWith('bow') : chief || o.wpn.endsWith('bow') });
    b.add(sheet(16, 5, (u, v) => {
      const a = u * TAU, y = lerp(.95, 1.06, v), R = lerp(.036, .052, v);
      return [s * lerp(.249, .242, v) + Math.sin(a) * R, y, lerp(.022, .01, v) + Math.cos(a) * R];
    }, { wrap: true, th: .005, c: [s * .245, null, .01] }), null, chief ? '#5a5146' : '#33241a', chief ? [.8, .55, 0, 11] : mL, E);
  }
  toeClaws(b, 1.05, '#1a140e'); loin(b, chief ? '#4a1f18' : '#3a2a1b', { len: .54, t: 1.08, m: chief ? mW : mL, fr: 1.2 }); strap(b, '#2b1d13', 1.05);
  if (chief) strap(b, '#2b1d13', 1.06, .022, -1);
  for (const [s, S] of SIDE) if (chief || s < 0) for (let i = 0; i < (chief ? 3 : 2); i++) b.add(sheet(14, 5, (u, v) => {
    const p = (u - .5) * 2.2, t = lerp(-.4 + i * .5, .3 + i * .5, v), q = .096 - i * .003;
    return [s * (.208 + Math.sin(t) * Math.cos(p) * q), 1.435 + Math.cos(t) * Math.cos(p) * q * .92, Math.sin(p) * q];
  }, { th: .006, c: [s * .19, 1.4, 0], tint: (u, v) => lerp(.7, 1.05, v) }), null, chief ? '#5a5146' : '#3a2718', chief ? [.8, .55, 0, 11] : mL, S);
  if (chief) {
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * .24;
      b.add(claw([[Math.sin(a) * .13, 1.42 - Math.cos(a) * .04, .075 + Math.cos(a) * .05], [Math.sin(a) * .135, 1.36 - Math.cos(a) * .04, .09 + Math.cos(a) * .05]], .009),
          null, '#c9bc92', mClaw, 3);
    }
    H(tube(Array.from({ length: 22 }, (_, i) => {
      const a = i / 22 * TAU; return [Math.sin(a) * .073, .185 + Math.cos(a) * .012, -.012 + Math.cos(a) * .088];
    }), .011, 6, { closed: true, flat: .5 }), '#6a5a34', [.85, .5, 0, 11]);
  }
  const bow = o.wpn.endsWith('bow'); kit.weapon(b, o.wpn, mat(bow ? .25 : -.25, .875, .04, PI / 2), bow ? 11 : 8, { old: 1 }); if (bow) kit.quiver(b);
}

// ---- four legs ----
export function quad(b, o) {
  const rat = o.style === 'rat', r = rng(rat ? 3 : 4), h = rat ? .5 : .66, col = rat ? '#3d3229' : '#221614', m = rat ? mFur : [0, .66, 0, 13],
    leg = (x, z, u, hind) => {
      const s = Math.sign(x), L = rat ? .8 : 1, y0 = rat ? .4 : .52, kz = z + (hind ? -.05 : 0), T = hind ? (rat ? .085 : .078) : .055;
      if (hind) return [[u, 'e', x * (rat ? 1 : .85), y0 - .02, z + .02, T * .8, T * 1.4, T * 1.25],
          [u, 'c', x, y0 - .05, z + .03, x, .27 * L, z + .05, T * .75, .036], [u + 1, 'c', x, .27 * L, z + .05, x, .155 * L, z - .055, .034, .019],
          [u + 1, 'c', x, .155 * L, z - .055, x, .045, z - .005, .02, .0165], [u + 1, 'c', x, .035, z, x, .022, z + .07, .024, .02]];
      return [[u, 'e', x * (rat ? 1 : .85), y0 - .02, z + (hind ? .02 : 0), T * .8, T * 1.35, T * 1.2],
          [u, 'c', x, y0 - .04, z + (hind ? .03 : 0), x, .25 * L, kz, T * .72, .03], [u + 1, 'c', x, .25 * L, kz, x, .06, z + .005, .029, .018],
          [u + 1, 'c', x, .035, z, x, .022, z + .07, .024, .02]];
    };
  const parts = rat
      ? [[1, 'e', 0, .37, -.2, .168, .18, .26], [1, 'e', 0, .375, .06, .14, .165, .24], [2, 'c', 0, .44, .2, 0, .49, .46, .11, .085], [5, 'c', 0, .42, -.42, 0, .42, -.52, .07, .03]]
      : [[1, 'e', 0, .6, .16, .125, .165, .2], [1, 'c', 0, .58, .1, 0, .57, -.3, .11, .088], [1, 'e', 0, .55, -.34, .1, .115, .13], [2, 'c', 0, .62, .26, 0, .69, .46, .1, .075], [5, 'c', 0, .57, -.42, 0, .53, -.5, .04, .028]];
  const all = [...parts, ...[[-.11, .3], [.11, .3], [-.11, -.36], [.11, -.36]].flatMap(([x, z], i) => leg(x, z, 7 + i * 2, i > 1))],
    rib = (x, y, z) => !rat && z > -.15 && z < .22 && y > .47 && y < .66 ? Math.sin(z * 95) * .0045 * clamp(Math.abs(x) * 12, 0, 1) : 0;
  const f = flesh(b, 'quad' + o.style, all, [-.2, .2, -.005, rat ? .62 : .8, -.58, .56], col, m, {
    k: .03, res: .0125, bump: (x, y, z) => rib(x, y, z) + Math.sin(x * 90 + z * 70) * Math.sin(y * 80) * .001,
      tint: (x, y, z) => rat ? .8 + .35 * clamp((y - .3) * 3, 0, 1) + (y < .09 ? .5 : 0) : 1 + (y > .6 ? -.2 : 0)
  });
  const hz = .56, H = (q, c, mr, bone = 3, mm = mat()) => b.add(q, mat(0, h, hz).multiply(mm), c, mr, bone);
  if (rat) {
    H(once('rathead', () => sculpt((X, y, z) => {
      const x = Math.abs(X); let d = ell(x, y, z, 0, 0, -.02, .078, .075, .1); d = smin(d, cap(x, y, z, 0, -.004, .05, 0, -.026, .205, .056, .02), .035);
      d = smin(d, ell(x, y, z, .022, -.03, .175, .017, .015, .022), .012); d = smax(d, -ell(x, y, z, .05, .024, .082, .013, .012, .016), .006);
      const e = ell(x, y, z, .066, .082, -.05, .037, .043, .011); return smin(d, smax(e, -ell(x, y, z, .068, .084, -.038, .029, .034, .01), .004), .01);
    }, lines(-.112, [.112, .0076]), lines(-.09, [.135, .0076]), lines(-.13, [.235, .0082]),
      { ao: .016, dark: .4, tint: (x, y, z) => z > .185 ? [2.2, 1.5, 1.4] : y > .055 && Math.abs(x) > .04 ? [2, 1.4, 1.25] : 1 })), col, mFur);
    H(tube([[0, -.055, .02], [0, -.062, .09], [0, -.052, .15]], t => .03 * (1 - t * .6), 7, { flat: .5, up: () => [0, 1, 0] }), '#4a3a30', mFur, 4);
    for (const s of [-1, 1]) {
      H(once('tspark', () => new THREE.SphereGeometry(1, 8, 6)), '#a02018', [0, .1, .6, 0], 3, mat(s * .05, .024, .072, 0, 0, 0, .0105));
      H(tube([[s * .006, -.036, .19], [s * .006, -.062, .196], [s * .005, -.075, .186]], .0052, 4), '#cfae62', mClaw);
      for (let i = 0; i < 6; i++) H(tube([[s * .025, -.026 + i * .003, .18], [s * (.07 + i * .003), -.03 + (i - 2.5) * .012, .19 - i * .004], [s * (.115 + i * .004), -.045 + (i - 2.5) * .024, .175 - i * .008]], t => .0014 * (1 - t * .7), 3),
          '#8a8070', mClaw);
    }
    b.add(once('rattail', () => tube(Array.from({ length: 16 }, (_, i) => {
      const t = i / 15; return [Math.sin(t * 5) * .03 * t, lerp(.42, .06, smooth(Math.min(1, t * 1.5))), -.48 - t * .52];
    }), t => .024 * (1 - t * .82) * (1 + Math.abs(Math.sin(t * 70)) * .08), 7)), null, '#8a6458', [0, .5, 0, 13],
      (x, y, z) => [5, 6, clamp((-.62 - z) / .16, 0, 1)]);
    b.add(once('ratfur', () => fur(f, 900, q => {
      const a = (q() - .5) * 3.6, z = lerp(-.42, .4, q()); return [Math.sin(a) * .15, .42 + Math.cos(a) * .15, z];
    }, () => [0, -.12, -1], .058, .0062, r, .3)), null, '#4b3e33', mFur, (x, y, z) => [1, 2, clamp((z - .2) / .2, 0, 1)]);
    for (const [x, z, u] of [[-.11, .3, 8], [.11, .3, 10], [-.11, -.36, 12], [.11, -.36, 14]]) for (let i = 0; i < 3; i++) b.add(claw([[x + (i - 1) * .017, .018, z + .078], [x + (i - 1) * .02, .004, z + .105]], .0065),
        null, '#a08a70', mClaw, u);
  } else {
    H(once('houndhead', () => sculpt((X, y, z) => {
      const x = Math.abs(X); let d = ell(x, y, z, 0, .015, -.02, .076, .075, .098); d = smin(d, cap(x, y, z, 0, -.004, .06, 0, -.022, .225, .05, .034), .025);
      d = smin(d, ell(x, y, z, 0, -.012, .24, .026, .022, .022), .012); d = smin(d, ell(x, y, z, .05, -.028, .015, .032, .038, .045), .02);
      d = smin(d, cap(x, y, z, .018, .043, .075, .052, .05, .04, .015, .013), .012); d = smax(d, -ell(x, y, z, .04, .025, .087, .014, .0095, .018), .006);
      const e = cap(x, y, z, .052, .07, -.035, .078, .165, -.085, .024, .005);
      return smin(d, smax(e, -cap(x, y, z, .056, .08, -.02, .08, .15, -.066, .013, .003), .004),
          .012) - Math.max(0, Math.sin(z * 120 + y * 30) - .4) * (z > .1 && y > -.02 ? .003 : 0);
    }, lines(-.105, [.105, .0076]), lines(-.075, [.18, .0076]), lines(-.13, [.27, .0082]), { ao: .016, dark: .35 })), col, m);
    H(once('houndjaw', () => sculpt((X, y, z) => {
      const x = Math.abs(X); return smin(cap(x, y, z, .042, -.055, 0, .02, -.066, .19, .017, .014), ell(x, y, z, 0, -.066, .16, .02, .012, .05), .015);
    }, lines(-.07, [.07, .0076]), lines(-.095, [-.03, .0068]), lines(-.03, [.22, .0088]))), col, m, 4);
    H(tube([[0, -.048, .03], [0, -.05, .12], [0, -.048, .19]], .026, 6, { flat: .3, up: () => [0, 1, 0] }), '#ff5a14', [0, .5, 1.8, 0], 4);
    for (const s of [-1, 1]) {
      H(once('tspark', () => new THREE.SphereGeometry(1, 8, 6)), '#ff8a1a', [0, .3, 7, 0], 3, mat(s * .041, .025, .075, 0, 0, 0, .0095));
      H(claw([[s * .024, -.03, .222], [s * .026, -.062, .23], [s * .023, -.08, .222]], .0078), '#d6caa4', mClaw);
      H(claw([[s * .02, -.058, .195], [s * .023, -.035, .205], [s * .023, -.018, .202]], .0068), '#d6caa4', mClaw, 4);
      for (let i = 0; i < 6; i++) {
        H(claw([[s * (.029 + i * .003), -.034, .2 - i * .019], [s * (.03 + i * .003), -.054, .202 - i * .019]], .0052), '#d6caa4', mClaw);
        H(claw([[s * (.024 + i * .003), -.056, .18 - i * .018], [s * (.025 + i * .003), -.038, .182 - i * .018]], .0046), '#d6caa4', mClaw, 4);
      }
    }
    // embers glow in the cracks along its ribs, and flames run down its back
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
      const z = .2 - i * .066, P = Array.from({ length: 6 }, (_, j) => {
        const t = j / 5; let p = [s * .13, lerp(.5, .66, t), z + Math.sin(t * 5 + i) * .008];
        for (let q = 0; q < 4; q++) { const N = grad(f, ...p, .004), v = f(...p); p = p.map((e, c) => e - N[c] * v); } return p;
      });
      b.add(tube(P, t => .0055 * Math.sin(clamp(t, .08, .92) * PI), 5), null, '#ff4a10', [0, .6, 1.3, 0], 1);
    }
    for (let i = 0; i < 44; i++) {
      const t = i / 43, z = lerp(.44, -.44, t), y = z > .2 ? lerp(.74, .8, (z - .2) / .24) - .015 : lerp(.66, .74, clamp((z + .4) / .5, 0, 1)),
          x = (r() - .5) * .035, l = .05 + r() * .085, w = (r() - .5) * .05;
      b.add(tube(curve([[x, y - .025, z], [x + w * .5, y + l * .3, z - l * .1], [x - w * .4, y + l * .7, z - l * .55], [x + w, y + l * .95, z - l * 1.35]], 8), q => .02 * Math.sin(Math.min(1, q * 3 + .35) * PI / 2) * (1 - q) ** .8 + .0006, 5, { tint: q => [1.1, lerp(1.5, .45, q), lerp(1.6, .2, q)] }),
          null, '#ff4a10', [0, .6, .85, 0], z > .24 ? 2 : 1);
    }
    b.add(once('houndtail', () => tube(Array.from({ length: 10 }, (_, i) => {
      const t = i / 9; return [0, .535 - Math.sin(t * 2.2) * .12, -.48 - t * .36];
    }), t => .026 * (1 - t * .75), 7)), null, col, m, (x, y, z) => [5, 6, clamp((-.6 - z) / .14, 0, 1)]);
    b.add(tube(curve([[0, .44, -.81], [0, .455, -.87], [.012, .5, -.92], [0, .56, -.95]], 9), t => .026 * Math.sin(Math.min(1, t * 3 + .3) * PI / 2) * (1 - t) + .0006, 6),
        null, '#ff4a10', [0, .6, 1, 0], 6);
    for (const [x, z, u] of [[-.11, .3, 8], [.11, .3, 10], [-.11, -.36, 12], [.11, -.36, 14]]) for (let i = 0; i < 3; i++) b.add(claw([[x + (i - 1) * .018, .022, z + .08], [x + (i - 1) * .021, .016, z + .1], [x + (i - 1) * .022, .002, z + .115]], .0082),
        null, '#0e0b09', mClaw, u);
  }
}
export function spider(b) {
  const c = '#1a1512', c2 = '#33251a', m = [0, .42, 0, 13], r = rng(8),
    S = once('spiderbody', () => {
      const ab = (x, y, z) => smin(ell(x, y, z, 0, .5, -.42, .25, .235, .31), ell(x, y, z, 0, .45, -.7, .055, .05, .06), .05) + Math.sin(z * 34) * .003,
          ce = (x, y, z) => {
        let d = ell(x, y, z, 0, .425, .06, .165, .1, .19); d = smin(d, ell(x, y, z, 0, .45, .21, .1, .085, .1), .05);
        d = smax(d, -cap(x, y, z, 0, .54, .06, 0, .54, -.05, .016, .01), .02); const a = Math.atan2(x, z - .05); return d + Math.cos(a * 8) * .004;
      };
      return {
        ab,
          A: sculpt(ab, lines(-.27, [.27, .017]), lines(.25, [.75, .017]), lines(-.78, [-.09, .017]), {
            ao: .03, dark: .4,
              tint: (x, y, z) => {
                const w = g(Math.abs(x) - .05 - Math.abs(Math.sin(z * 17)) * .05, .02) * clamp((y - .58) / .05, 0, 1);
                return [1 + w * 5.5, 1 + w * .5, 1 + w * .3];
              }
          }),
          C: sculpt(ce, lines(-.18, [.18, .014]), lines(.31, [.56, .012]), lines(-.15, [.32, .014]), { ao: .025, dark: .4 })
      };
    });
  b.add(S.A, null, c, m, 2); b.add(S.C, null, c2, m, 1);
  b.add(once('spiderfur', () => fur(S.ab, 460, q => {
    const a = q() * TAU, t = q() * PI; return [Math.sin(t) * Math.cos(a) * .25, .5 + Math.sin(t) * Math.sin(a) * .235, -.42 + Math.cos(t) * .31];
  }, () => [0, .1, -.8], .055, .0036, r, .75)), null, '#4a3826', mFur, 2);
  const E = once('tspark', () => new THREE.SphereGeometry(1, 8, 6));
  for (let i = 0; i < 8; i++) {
    const s = i % 2 ? 1 : -1, k = i >> 1, R = [.02, .014, .012, .01][k];
    b.add(E, mat(s * [.024, .055, .034, .072][k], [.472, .482, .512, .505][k], [.303, .28, .265, .235][k], 0, 0, 0, R), '#a01408', [0, .08, 1.4, 0], 1);
  }
  for (const s of [-1, 1]) {
    b.add(tube([[s * .035, .43, .29], [s * .045, .4, .335], [s * .042, .345, .345]], t => .03 * (1 - t * .3), 8), null, c, m, 1);
    b.add(claw([[s * .042, .35, .345], [s * .036, .29, .355], [s * .018, .245, .33]], .0145), null, '#090706', [0, .15, 0, 0], 1);
    b.add(tube([[s * .085, .42, .26], [s * .13, .44, .35], [s * .115, .33, .42], [s * .1, .3, .42]], t => .018 * (1 - t * .45), 7), null, c2, m, 1);
  }
  for (let i = 0; i < 8; i++) {
    const s = i % 2 ? 1 : -1, a = i >> 1, ang = .85 - a * .56, u = 3 + i * 2, dx = Math.cos(ang) * s, dz = Math.sin(ang),
        P = (q, y) => [dx * q, y, .06 + dz * q];
    b.add(tube(curve([P(.1, .41), P(.18, .5), P(.3, .66), P(.42, .74)], 10), t => .032 * (1 - .25 * Math.sin(t * PI)) * (1 - t * .15), 8, { tint: t => .8 + g(t - 1, .1) * .6 }),
        null, c, m, u);
    b.add(tube(curve([P(.42, .74), P(.5, .7), P(.65, .53), P(.76, .33), P(.84, .15), P(.94, .005)], 20), t => .026 * (1 - t * .78) * (1 + g(t - .55, .05) * .25), 8, { tint: t => (Math.sin(t * 19) > .2 ? 1.5 : .8) }),
        null, c2, m, u + 1);
      const H = [];
      for (let j = 0; j < 22; j++) {
        const t = r(), q = lerp(.44, .84, t), y = q < .78 ? lerp(.72, .34, (q - .44) / .34) : lerp(.34, .2, (q - .78) / .06), p = P(q, y),
            n = [(r() - .5), r() * .8 + .1, (r() - .5)], l = .045;
        H.push(tube([p, p.map((e, c) => e + n[c] * l)], w => .0028 * (1 - w * .8), 3));
      }
      b.add(merge(H), null, '#4a3826', mFur, u + 1);
    }
}

// Sculpted people: a full body with layered clothes, armour, gear and a cloak, built for the skeleton in models.js.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './util.js';
import { smin, smax, cap, ell, lines, sculpt, sheet, tube, rbox, curve } from './sculpt.js';
import { mat } from './builder.js';
import { head, merge, rng } from './face.js';
import { bones, ghoulHead } from './beast.js';

const PI = Math.PI,
  TAU = PI * 2,
  memo = new Map(),
  once = (k, f) => {
    if (!memo.has(k)) memo.set(k, f());
    return memo.get(k);
  };
const STEEL = '#8d929a',
  DARK = '#5a5e66',
  IRON = '#4c4e54',
  BRASS = '#8c6c3a',
  LEATH = '#3d2a1e',
  DLEA = '#271b14',
  MAILC = '#82868c';
const mS = [1, 0.4, 0, 11],
  mI = [0.95, 0.52, 0, 11],
  mB = [1, 0.36, 0, 11],
  mL = [0, 0.6, 0, 12],
  mW = [0, 0.92, 0, 17],
  mM = [0.9, 0.44, 0, 15],
  mMs = [0.9, 0.44, 0, 15.3],
  mWood = [0, 0.78, 0, 2],
  mFur = [0, 0.9, 0, 14];
const SKIN = { human: '#ad8265', elf: '#c6a88e', halfelf: '#bd9a7f', dwarf: '#a86c4e', gnome: '#8c6145', halfling: '#ba8767' };
const g = (v, s) => Math.exp(-(v / s) * (v / s)),
  pw = (v, e) => Math.sign(v) * Math.abs(v) ** e;

// ---- body shapes and how they follow the bones ----
const MALE = [
  [0.84, 0.152, 0.118, -0.006],
  [0.95, 0.16, 0.122, -0.004],
  [1.04, 0.146, 0.11, 0.003],
  [1.1, 0.143, 0.109, 0.005],
  [1.2, 0.161, 0.121, 0.007],
  [1.3, 0.184, 0.134, 0.008],
  [1.37, 0.19, 0.131, 0.003],
  [1.43, 0.176, 0.112, -0.006],
  [1.48, 0.13, 0.086, -0.014],
  [1.515, 0.083, 0.07, -0.017],
  [1.56, 0.068, 0.064, -0.016],
];
const FEM = [
  [0.84, 0.158, 0.12, -0.008],
  [0.95, 0.164, 0.123, -0.006],
  [1.04, 0.138, 0.104, 0.002],
  [1.1, 0.13, 0.1, 0.004],
  [1.2, 0.146, 0.114, 0.01],
  [1.3, 0.166, 0.134, 0.016],
  [1.37, 0.172, 0.127, 0.008],
  [1.43, 0.162, 0.106, -0.005],
  [1.48, 0.12, 0.08, -0.014],
  [1.515, 0.075, 0.064, -0.017],
  [1.56, 0.06, 0.058, -0.016],
];
const ARM = [
  [0.905, 0.03, 0.031, 0.249, 0.024],
  [1.0, 0.039, 0.041, 0.244, 0.015],
  [1.08, 0.046, 0.049, 0.24, 0.006],
  [1.15, 0.045, 0.049, 0.236, 0],
  [1.22, 0.052, 0.056, 0.231, -0.002],
  [1.32, 0.063, 0.068, 0.221, -0.004],
  [1.4, 0.069, 0.077, 0.208, -0.006],
  [1.455, 0.06, 0.07, 0.192, -0.006],
  [1.488, 0.036, 0.046, 0.172, -0.006],
  [1.5, 0.008, 0.01, 0.158, -0.006],
];
const LEG = [
  [0.08, 0.036, 0.042, 0.111, -0.008],
  [0.2, 0.042, 0.047, 0.11, -0.012],
  [0.33, 0.056, 0.063, 0.11, -0.02],
  [0.42, 0.054, 0.059, 0.11, -0.006],
  [0.5, 0.055, 0.061, 0.11, 0.006],
  [0.6, 0.065, 0.072, 0.108, 0.008],
  [0.75, 0.08, 0.09, 0.103, 0.003],
  [0.88, 0.09, 0.102, 0.094, -0.002],
  [0.97, 0.086, 0.1, 0.08, -0.004],
];
const armW = (S, E) => (x, y) => [E, S, clamp((y - 1.1) / 0.13, 0, 1)],
  robeW = (x, y) => {
    const s = clamp(Math.abs(x) * 9, 0, 1),
      w = clamp((0.96 - y) / 0.4, 0, 0.93) * s,
      q = clamp((0.5 - y) / 0.35, 0, 1) * 0.42 * s;
    return [1, x < 0 ? 12 : 15, x < 0 ? 13 : 16, w - q, q];
  },
  legW = (H, K) => (x, y) => [K, H, clamp((y - 0.44) / 0.13, 0, 1)];
const torsoW = (x, y) => (y < 1.0 ? [1, 2, 0] : y < 1.16 ? [1, 2, (y - 1) / 0.16] : y < 1.3 ? [2, 3, (y - 1.16) / 0.14] : [3, 3, 0]);
const skirtW = (x, y) => [1, x < 0 ? 12 : 15, clamp((0.96 - y) / 0.42, 0, 0.82) * clamp(Math.abs(x) * 9, 0, 1)];
const SIDE = [
  [-1, 6, 7, 8, 12, 13, 14],
  [1, 9, 10, 11, 15, 16, 17],
];

const fist = () =>
  once('fist', () => {
    // the right way round for the left hand; mirrored for the right. x is outward, and a grip runs along z.
    const f = (x, y, z) => {
      let d = ell(x, y, z, 0.019, 0.03, -0.002, 0.0165, 0.04, 0.039);
      d = smin(d, cap(x, y, z, 0, 0.055, -0.012, -0.002, 0.1, -0.018, 0.0245, 0.026), 0.02);
      let q = 1;
      for (let i = 0; i < 4; i++) {
        const Z = 0.0315 - i * 0.0205,
          r = [0.0105, 0.0112, 0.0106, 0.0092][i],
          k = [0, -0.003, -0.001, 0.003][i];
        let e = cap(x, y, z, 0.025, 0.006 + k, Z, 0.019, -0.022 + k, Z, r);
        e = Math.min(e, cap(x, y, z, 0.019, -0.022 + k, Z, -0.008, -0.0305 + k, Z, r * 0.97));
        e = Math.min(e, cap(x, y, z, -0.008, -0.0305 + k, Z, -0.0255, -0.012, Z, r * 0.9));
        q = smin(q, e, 0.0022);
      }
      d = smin(d, q, 0.008);
      let t = cap(x, y, z, 0.006, 0.04, 0.022, -0.018, 0.03, 0.04, 0.0145, 0.0115);
      t = smin(t, cap(x, y, z, -0.018, 0.03, 0.04, -0.03, 0.004, 0.034, 0.0112, 0.0095), 0.004);
      return smin(d, t, 0.006);
    };
    return sculpt(f, lines(-0.05, [0.05, 0.0062]), lines(-0.052, [0.11, 0.0075]), lines(-0.055, [0.064, 0.0062]), {
      ao: 0.009,
      dark: 0.45,
    });
  });

/** A hand that holds nothing, with the fingers loosely curled. */
const palm = () =>
  once('palm', () => {
    const f = (x, y, z) => {
      let d = ell(x, y, z, 0.019, 0.03, -0.002, 0.0155, 0.04, 0.037);
      d = smin(d, cap(x, y, z, 0, 0.055, -0.012, -0.002, 0.1, -0.018, 0.023, 0.025), 0.02);
      let q = 1;
      for (let i = 0; i < 4; i++) {
        const Z = 0.03 - i * 0.0195,
          r = [0.0095, 0.01, 0.0096, 0.0082][i],
          L = [0.9, 1, 0.95, 0.78][i],
          c = 0.004 * i;
        let e = cap(x, y, z, 0.022, 0.004, Z, 0.021 - c * 0.5, -0.026 * L, Z, r);
        e = smin(e, cap(x, y, z, 0.021 - c * 0.5, -0.026 * L, Z, 0.01 - c, -0.052 * L, Z * 0.96, r * 0.95, r * 0.85), 0.003);
        e = smin(e, cap(x, y, z, 0.01 - c, -0.052 * L, Z * 0.96, -0.006 - c, -0.068 * L, Z * 0.93, r * 0.85, r * 0.7), 0.003);
        q = smin(q, e, 0.002);
      }
      d = smin(d, q, 0.008);
      let t = cap(x, y, z, 0.006, 0.045, 0.022, 0, 0.022, 0.046, 0.0135, 0.0108);
      t = smin(t, cap(x, y, z, 0, 0.022, 0.046, -0.004, -0.008, 0.052, 0.0105, 0.008), 0.004);
      return smin(d, t, 0.007);
    };
    return sculpt(f, lines(-0.035, [0.05, 0.0062]), lines(-0.085, [0.11, 0.0078]), lines(-0.055, [0.068, 0.0062]), {
      ao: 0.009,
      dark: 0.5,
    });
  });
/** A deep hood, worn up. Head space. */
const hoodUp = () =>
  once('hood', () => {
    const out = (x, y, z) => {
        let d = ell(x, y, z, 0, 0.135, -0.012, 0.108, 0.138, 0.132);
        d = smin(d, cap(x, y, z, 0, 0.2, -0.06, 0, 0.15, -0.175, 0.06, 0.022), 0.05);
        d = smin(d, ell(x, y, z, 0, -0.055, -0.012, 0.185, 0.075, 0.15), 0.07);
        const a = Math.atan2(x, z);
        return d + Math.sin(a * 9 + y * 22) * 0.0028 + Math.sin(y * 48 + Math.abs(x) * 30) * 0.0016;
      },
      f = (x, y, z) => {
        let d = out(x, y, z);
        d = smax(d, -(d + 0.021), 0.003);
        d = smax(d, -ell(x, y, z, 0, 0.098, 0.19, 0.0735, 0.122, 0.16), 0.008);
        return smax(d, -0.115 - y, 0.004);
      };
    return sculpt(f, lines(-0.2, [-0.1, 0.012], [0.1, 0.0098], [0.2, 0.012]), lines(-0.13, [0.3, 0.0098]), lines(-0.23, [0.17, 0.0098]), {
      ao: 0.02,
      dark: 0.45,
      tint: (x, y, z, N) => {
        const inw = N[0] * x + N[1] * (y - 0.1) + N[2] * (z + 0.01) < 0;
        return inw ? 0.22 : 0.85 + Math.sin(Math.atan2(x, z) * 9 + y * 22) * -0.14;
      },
    });
  });
/** The same hood lying in folds round the neck. Body space. */
const hoodDown = () =>
  once('cowl', () => {
    const f = (x, y, z) => {
      const a = Math.atan2(x, z + 0.015),
        bk = clamp(-Math.cos(a) * 0.7 + 0.3, 0, 1),
        R = Math.hypot(x / 1.22, z + 0.015),
        y0 = 1.478 + bk * 0.012 - (Math.cos(a) > 0.5 ? (Math.cos(a) - 0.5) * 0.06 : 0);
      let d = Math.hypot(R - 0.108, (y - y0) * 0.85) - (0.026 + bk * 0.016 + Math.sin(a * 5 + y * 60) * 0.0035);
      d = smin(d, Math.hypot(R - 0.125, (y - y0 + 0.035) * 0.8) - (0.021 + Math.sin(a * 4 + 2) * 0.004), 0.012);
      d = smin(d, ell(x, y, z, 0, 1.425, -0.158, 0.115, 0.07, 0.04), 0.05);
      d = smin(d, cap(x, y, z, 0, 1.4, -0.17, 0, 1.3, -0.2, 0.042, 0.016), 0.05);
      return d + Math.sin(a * 11 + y * 70) * 0.0016;
    };
    return sculpt(f, lines(-0.2, [0.2, 0.0105]), lines(1.26, [1.56, 0.0098]), lines(-0.25, [0.17, 0.0105]), { ao: 0.016, dark: 0.4 });
  });

/** Build one sculpted person. `kit` lends the weapon builder from models.js. */
const GARB = {
  thief: {
    [LEATH]: '#141519',
    [DLEA]: '#0b0c0f',
    '#5a3b25': '#15161b',
    '#33241b': '#14151a',
    '#3d2a1d': '#121113',
    '#37281d': '#201f22',
    '#2b1f17': '#121113',
    '#2b1d15': '#121113',
    '#36271d': '#19181a',
    '#4a3222': '#19181a',
    '#523722': '#1b1a1d',
    '#5e4029': '#232226',
    '#4d4436': '#17181d',
    '#3f372c': '#121317',
    [BRASS]: '#6f7278',
    '#b59a6c': '#6a6b70',
  },
  ranger: { '#5a3b25': '#4a3220', '#33241b': '#3f2b1b', '#37281d': '#4a3423', '#2b1f17': '#3a291b' },
  paladin: { '#40362e': '#8f897f', [STEEL]: '#a6acb6', '#74787f': '#a0a6b0', [MAILC]: '#9298a2' },
};
const shade = (h, k) =>
  '#' +
  [1, 3, 5]
    .map(i =>
      Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * k))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
export const METAL = { STEEL, DARK, IRON, BRASS, MAILC };
export function figure(b, o, kit) {
  const fem = o.sex === 'f',
    w = o.bulk || 1,
    arm = o.armor || 'cloth',
    seed = (o.hair || 'x').split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7) + (fem ? 99 : 0) + (o.seed || 0),
    r = rng(seed);
  if (o.old || o.recol) {
    const B = b,
      R = o.recol || {
        [STEEL]: '#5f564a',
        [DARK]: '#39322a',
        [MAILC]: '#575045',
        [IRON]: '#3a342c',
        '#9ba0a8': '#7a7264',
        '#6a6d73': '#4a4338',
        '#6d7077': '#4a4338',
        [BRASS]: '#5e4c2c',
      };
    b = { add: (q, m, c, mr, bone) => B.add(q, m, R[c] ?? c, o.old && mr[0] > 0.5 && !mr[2] ? [0.72, 0.62, 0, mr[3]] : mr, bone) };
  }
  if (GARB[o.garb]) {
    const B = b,
      R = GARB[o.garb],
      sh = o.garb === 'thief' ? [0, 0.4, 0, 12] : mL;
    b = { add: (q, m, c, mr, bone) => B.add(q, m, R[c] ?? c, mr === mL ? sh : mr, bone) };
  }
  const add = (q, c, mr, bone = 0, m = null) => b.add(q, m, c, mr, bone);
  const PROF = fem ? FEM : MALE,
    tw = 1 + (w - 1) * 0.75,
    ar = (fem ? 0.86 : 1.03) * (1 + (w - 1) * 0.9),
    lg = (fem ? 0.97 : 1) * (1 + (w - 1) * 0.55),
    sx = fem ? -0.012 : (w - 1) * 0.1;
  const plate = arm === 'plate' || arm === 'fieldplate',
    field = arm === 'fieldplate',
    knight = o.garb === 'paladin' && ['scale', 'chain', 'ring', 'splint'].includes(arm),
    iron = plate || knight,
    metalArms = iron || arm === 'splint',
    gilt = field || knight,
    tabard = ['paladin', 'cleric'].includes(o.garb) && (iron || ['scale', 'chain', 'ring', 'splint'].includes(arm)),
    mail = arm === 'chain' || arm === 'ring';
  const cloth = o.cloth || '#3e4a3a',
    cloth2 = o.cloth2 || '#2b231d',
    trim = o.trim || (arm === 'chain' || arm === 'cloth' ? '#75654a' : BRASS);
  /** A point on the torso at angle a (0 is the front), height y, and `off` above the skin. */
  const tor = (a, y, off = 0) => {
    const [rx, rz, cz] = curve(PROF, y);
    return [pw(Math.sin(a), 0.9) * (rx * tw + off), y, pw(Math.cos(a), 0.93) * (rz * tw + off) + cz];
  };
  const limb = (K, s, k, a, y, off = 0) => {
    const [rx, rz, cx, cz] = curve(K, y);
    return [s * (cx + (K === ARM ? sx : 0)) + Math.sin(a) * (rx * k + off), y, cz + Math.cos(a) * (rz * k + off)];
  };
  const armP = (s, a, y, off) => limb(ARM, s, ar, a, y, off),
    legP = (s, a, y, off) => limb(LEG, s, lg, a, y, off);
  const ring = (fn, y0, y1, nu, nv, oo) => sheet(nu, nv, (u, v) => fn(u * TAU, lerp(y0, y1, v), u, v), { wrap: true, ...oo });
  const stud = (p, c = BRASS, bone = 3, R = 0.0055) =>
    add(
      once('stud', () => new THREE.SphereGeometry(1, 6, 4)),
      c,
      mB,
      bone,
      mat(...p, 0, 0, 0, R),
    );
  const roll = (P, R, c, mr, bone, closed) => add(tube(P, R, 6, { closed }), c, mr, bone);

  // ---- clothes under the armour ----
  const quilt = a => Math.abs(Math.sin(a * 11)),
    padded = !['cloth', 'robe', 'gown'].includes(arm),
    under = padded ? (o.garb === 'ranger' ? cloth : '#4d4436') : cloth,
    skin = o.skin || SKIN[o.race] || SKIN.human,
    mSkin = [0, 0.56, 0, 13],
    bare = !o.glove && (o.noGear || arm === 'robe'),
    two = ['greatsword', 'bastard', 'halberd', 'staff', 'maul', 'longbow', 'shortbow', ...LATER].includes(o.wpn);
  let SK = (a, y, e) => {
    const k = (0.985 - y) / 0.345,
      p = tor(a, 0.94, 0.012 + e),
      fl = 1 + k * (0.24 + 0.05 * Math.sin(a * 6 + 1));
    return [p[0] * fl, y, p[2] * fl * lerp(1, 1.14, k)];
  };
  if (!o.bones) {
    add(
      ring(
        (a, y) => tor(a, y, 0.004 + (padded ? quilt(a) * 0.004 : Math.sin(a * 5 + y * 26) * 0.0022 + g(y - 1.06, 0.05) * 0.006)),
        0.9,
        1.545,
        44,
        16,
        {
          tint: (u, v) =>
            (padded ? 0.55 + quilt(u * TAU) * 0.5 : 0.85 + 0.2 * Math.sin(u * TAU * 5 + v * 16)) * lerp(1, 0.7, g(v - 0.97, 0.1)),
        },
      ),
      under,
      mW,
      torsoW,
    );
    add(
      ring(
        (a, y, u, v) => {
          const p = tor(a, 1.53, 0.013 - v * 0.004);
          return [p[0], 1.512 + v * 0.036 - Math.cos(a) * 0.014, p[2] + Math.cos(a) * 0.004];
        },
        0,
        1,
        24,
        3,
        { th: 0.006, both: true },
      ),
      padded ? '#3f372c' : cloth2,
      mW,
      3,
    );
  }
  for (const [s, S, E, HA, HI, KN, FO] of SIDE) {
    const aw = armW(S, E),
      lw = legW(HI, KN),
      c = [s * 0.23, null, 0],
      cl = [s * 0.108, null, 0];
    if (o.bones) {
      if (plate) {
        boots(s, KN, FO);
        hands(s, E, HA);
      }
      continue;
    }
    const fo = (a, y) =>
      0.004 + g(y - 1.13, 0.07) * Math.abs(Math.sin(y * 105 + Math.cos(a) * 1.4)) * 0.0055 + Math.sin(a * 3 + y * 30) * 0.0018;
    const top = o.bareArms ? 1.33 : 1.499;
    add(
      ring((a, y) => armP(s, a, y, fo(a, y)), 0.925, top, 16, 26, {
        c,
        tint: (u, v) =>
          (0.72 +
            g(lerp(0.925, 1.499, v) - 1.13, 0.07) *
              (Math.abs(Math.sin(lerp(0.925, 1.499, v) * 105 + Math.cos(u * TAU) * 1.4)) - 0.6) *
              0.5 +
            0.2) *
          lerp(0.75, 1, clamp(1 - s * -Math.sin(u * TAU) * -1, 0, 1)),
      }),
      o.bareArms ? skin : under,
      o.bareArms ? mSkin : mW,
      aw,
    );
    if (o.bareArms) {
      add(
        ring((a, y) => armP(s, a, y, 0.009 + Math.sin(a * 4 + y * 40) * 0.003), 1.235, 1.499, 16, 8, {
          c,
          th: 0.005,
          tint: (u, v) => 0.8 + 0.2 * Math.sin(u * 19 + v * 9),
        }),
        cloth,
        mW,
        aw,
      );
      add(
        ring((a, y) => armP(s, a, y, 0.017 + Math.sin(a * 3) * 0.002), 1.228, 1.258, 16, 2, { c, th: 0.006 }),
        cloth,
        mW,
        aw,
      );
    }
    if (o.void) {
      hands(s, E, HA);
      continue;
    }
    const lf = (a, y) =>
      0.003 +
      g(y - 0.49, 0.07) * Math.abs(Math.sin(y * 88 + Math.sin(a) * 1.6)) * 0.006 +
      Math.sin(a * 4 + y * 22) * 0.0022 +
      g(y - 0.42, 0.03) * 0.006;
    if (arm !== 'robe' && arm !== 'gown')
      add(
        ring((a, y) => legP(s, a, y, lf(a, y)), 0.2, 0.955, 18, 26, {
          c: cl,
          tint: (u, v) => 0.82 + Math.sin(u * TAU * 4 + v * 16) * 0.12 - clamp(-s * Math.sin(u * TAU), 0, 1) * 0.25,
        }),
        cloth2,
        mW,
        lw,
      );
    boots(s, KN, FO);
    hands(s, E, HA);
  }
  function boots(s, KN, FO) {
    if (o.barefoot && !iron) return bareFoot(s, KN, FO);
    const c = [s * 0.11, null, 0],
      bc = o.boot || '#2b1f17',
      F = [
        [-0.066, 0.0005, 0.05],
        [-0.058, 0.028, 0.078],
        [-0.03, 0.037, 0.108],
        [0.01, 0.04, 0.114],
        [0.05, 0.0435, 0.086],
        [0.1, 0.0485, 0.062],
        [0.14, 0.0435, 0.052],
        [0.163, 0.032, 0.041],
        [0.172, 0.021, 0.032],
        [0.176, 0.0005, 0.016],
      ],
      sho = (u, v, e = 0) => {
        const z = lerp(-0.066, 0.176, v),
          [hw, h] = curve(F, z),
          a = u * TAU;
        return [
          s * (0.111 + (z - 0.02) * 0.13) + pw(Math.sin(a), 0.85) * (hw + e) * lg,
          0.008 + (h + e) * clamp((Math.cos(a) + 0.42) / 1.42, 0, 1) ** 0.62,
          z + (v > 0.99 ? e : 0),
        ];
      };
    add(
      sheet(
        16,
        18,
        (u, v) => {
          const p = sho(u, v);
          if (p[1] > 0.05) p[1] += Math.sin(p[2] * 210) * 0.0016 * g(p[2] - 0.07, 0.04);
          return p;
        },
        { wrap: true, c: [s * 0.111, 0.03, 0.05], tint: (u, v) => 0.8 + g(v - 0.56, 0.1) * -0.12 + v * 0.2 },
      ),
      bc,
      mL,
      FO,
    );
    add(
      sheet(
        16,
        10,
        (u, v) => {
          const z = lerp(-0.07, 0.181, v),
            [hw] = curve(F, clamp(z, -0.066, 0.176)),
            a = u * TAU;
          return [
            s * (0.111 + (z - 0.02) * 0.13) + Math.sin(a) * (v < 0.01 || v > 0.99 ? 0 : hw + 0.004) * lg,
            Math.cos(a) > 0 ? 0.015 : 0,
            z,
          ];
        },
        { wrap: true, c: [s * 0.111, 0.007, 0.05] },
      ),
      '#15100c',
      mL,
      FO,
    );
    if (iron) {
      // greaves, knee plates and shoes of overlapping steel
      add(
        ring((a, y, u) => legP(s, a, y, 0.009 + g(Math.sin(a / 2), 0.12) * 0.007 + g(y - 0.1, 0.03) * 0.006), 0.095, 0.43, 20, 14, {
          c,
          th: 0.004,
          tint: (u, v) => 0.85 + 0.15 * Math.sin(v * 3),
        }),
        STEEL,
        mS,
        KN,
      );
      for (const y of [0.16, 0.33]) {
        add(
          ring((a, y2) => legP(s, a, y2, 0.0135), y - 0.009, y + 0.009, 16, 1, { c, th: 0.004 }),
          DLEA,
          mL,
          KN,
        );
        add(rbox(0.25, 3), BRASS, mB, KN, mat(s * 0.168, y, -0.012, 0, PI / 2, 0, 0.02, 0.024, 0.008));
      }
      for (let i = 0; i < 6; i++)
        add(
          sheet(10, 2, (u, v) => sho((u - 0.5) * 0.62 + 1, 0.3 + i * 0.115 + v * 0.14, 0.006 + (1 - v) * 0.004), {
            c: [s * 0.111, 0.02, 0.05],
            th: 0.003,
          }),
          i % 2 ? DARK : STEEL,
          mS,
          FO,
        );
      knee(s, KN, gilt ? trim : null);
    } else if (arm === 'robe' || arm === 'gown')
      add(
        ring((a, y) => legP(s, a, y, 0.007), 0.07, 0.27, 14, 6, { c, tint: (u, v) => 1 - v * 0.4 }),
        bc,
        mL,
        KN,
      ); // a robe hides the rest
    else {
      add(
        ring(
          (a, y) =>
            legP(
              s,
              a,
              y,
              0.009 +
                Math.abs(Math.sin(y * 62 + Math.cos(a) * 0.9)) * 0.0045 * g(y - 0.15, 0.08) +
                smooth(clamp((y - 0.3) / 0.12, 0, 1)) * 0.006,
            ),
          0.07,
          0.4,
          16,
          18,
          {
            c,
            th: 0.004,
            tint: (u, v) => 0.78 + Math.abs(Math.sin(lerp(0.07, 0.4, v) * 62 + Math.cos(u * TAU) * 0.9)) * 0.3,
          },
        ),
        bc,
        mL,
        KN,
      );
      add(
        ring((a, y) => legP(s, a, y, 0.019 + (y - 0.35) * 0.11 + Math.sin(a * 3) * 0.002), 0.345, 0.425, 16, 4, {
          c,
          th: 0.006,
          tint: (u, v) => (v < 0.1 ? 0.6 : 1.08),
        }),
        '#37281d',
        mL,
        KN,
      );
      for (const y of [0.13, 0.25]) {
        add(
          ring((a, y2) => legP(s, a, y2, 0.0155), y - 0.009, y + 0.009, 16, 1, { c, th: 0.005 }),
          DLEA,
          mL,
          KN,
        );
        add(buckle(), BRASS, mB, KN, mat(s * 0.166, y, -0.01, 0, (s * PI) / 2, 0, 0.85));
      }
      if (arm === 'splint' || arm === 'scale') {
        add(
          sheet(
            10,
            10,
            (u, v) => {
              const a = (u - 0.5) * 2.7,
                y = lerp(0.13, 0.41, v);
              return legP(s, a, y, 0.021 + g(a, 0.16) * 0.006);
            },
            { c, th: 0.004, tint: u => (arm === 'splint' && Math.abs(Math.sin(u * 14)) < 0.25 ? 0.3 : 1) },
          ),
          arm === 'splint' ? STEEL : '#36271d',
          arm === 'splint' ? mS : mL,
          KN,
        );
        if (arm === 'splint') knee(s, KN, null);
      }
    }
  }
  /** Halflings go barefoot, and their feet are broad and hairy. */
  function bareFoot(s, KN, FO) {
    const c = [s * 0.11, null, 0],
      F = [
        [-0.066, 0.0005, 0.03],
        [-0.056, 0.03, 0.06],
        [-0.03, 0.037, 0.088],
        [0.01, 0.042, 0.082],
        [0.05, 0.05, 0.064],
        [0.1, 0.06, 0.047],
        [0.145, 0.058, 0.036],
        [0.172, 0.046, 0.026],
        [0.186, 0.0005, 0.01],
      ],
      at = (u, v) => {
        const z = lerp(-0.066, 0.186, v),
          [hw, h] = curve(F, z),
          a = u * TAU,
          toe = clamp((z - 0.13) / 0.03, 0, 1) * Math.abs(Math.sin(Math.sin(a) * 7.5)) * 0.007;
        return [
          s * (0.111 + (z - 0.02) * 0.13) + pw(Math.sin(a), 0.85) * hw * lg,
          0.004 + h * clamp((Math.cos(a) + 0.42) / 1.42, 0, 1) ** 0.62 + toe * (Math.cos(a) > 0 ? 1 : 0),
          z + toe * 0.8,
        ];
      };
    add(
      sheet(26, 22, at, {
        wrap: true,
        c: [s * 0.111, 0.03, 0.05],
        tint: (u, v) => (v > 0.8 && Math.abs(Math.sin(Math.sin(u * TAU) * 7.5)) < 0.25 ? 0.55 : 0.92),
      }),
      skin,
      mSkin,
      FO,
    );
    add(
      ring((a, y) => legP(s, a, y, 0.006), 0.055, 0.36, 16, 10, { c }),
      skin,
      mSkin,
      KN,
    );
    if (arm !== 'robe' && arm !== 'gown')
      for (const y of [0.335, 0.352])
        add(
          ring((a, y2) => legP(s, a, y2, 0.017 + Math.sin(a * 4 + y * 90) * 0.002), y - 0.012, y + 0.012, 18, 2, {
            c,
            th: 0.006,
            both: true,
          }),
          cloth2,
          mW,
          KN,
        );
    const T = [];
    for (let i = 0; i < 46; i++) {
      const v = 0.22 + r() * 0.5,
        u = (r() - 0.5) * 0.34,
        p = at(u < 0 ? u + 1 : u, v),
        l = 0.014 + r() * 0.014,
        d = [(r() - 0.5) * 0.8 + (p[0] - s * 0.115) * 12, 0.55, 0.75 + r() * 0.4];
      T.push(
        tube(
          [
            p,
            [p[0] + d[0] * l * 0.5, p[1] + d[1] * l * 0.6, p[2] + d[2] * l * 0.5],
            [p[0] + d[0] * l, p[1] + d[1] * l * 0.5, p[2] + d[2] * l],
          ],
          t => 0.0036 * (1 - t * 0.85),
          4,
        ),
      );
    }
    add(merge(T), shade((o.hair || '#3a2618').slice(0, 7), 0.75), mFur, FO);
  }
  function knee(s, KN, tr, lea) {
    const c = [s * 0.11, 0.49, -0.02],
      col = lea ? '#36271d' : STEEL,
      m = lea ? mL : mS;
    add(
      sheet(
        12,
        8,
        (u, v) => {
          const a = (u - 0.5) * 3,
            e = (v - 0.5) * 2.1,
            R = 0.079 * lg;
          return [
            s * 0.11 + Math.sin(a) * Math.cos(e) * R,
            0.493 + Math.sin(e) * R * 1.02,
            0.002 + Math.cos(a) * Math.cos(e) * R * 1.06 + g(a, 0.2) * 0.007,
          ];
        },
        { c, th: 0.004 },
      ),
      col,
      m,
      KN,
    );
    if (!lea) {
      add(
        sheet(
          8,
          3,
          (u, v) => {
            const a = (u - 0.5) * PI * 1.15,
              R = 0.018 + v * 0.032;
            return [s * (0.11 + 0.07 * lg + v * 0.008), 0.493 + Math.sin(a) * R, -0.012 - Math.cos(a) * R * 0.95];
          },
          { c, th: 0.003 },
        ),
        tr || STEEL,
        tr ? mB : mS,
        KN,
      );
      stud([s * (0.11 + 0.076 * lg), 0.493, -0.008], BRASS, KN, 0.008);
    }
  }
  function hands(s, E, HA) {
    if (o.claws) {
      kit.paw(b, s, HA, skin, mSkin, { size: 1.05, len: 0.07, long: 1.2 });
      return;
    }
    const c = [s * 0.245, null, 0.01],
      gl = o.glove || (iron ? '#565a61' : bare ? skin : '#3d2a1d'),
      M = mat(s * (0.25 + sx), 0.875, 0.04, 0, 0, 0, s * ar, ar, ar),
      full = s < 0 ? o.wpn && !drawn(o.wpn) : o.off || o.shield || two;
    add(full ? fist() : palm(), gl, iron ? mI : bare ? mSkin : mL, HA, M);
    if (bare) {
      if (arm !== 'robe')
        add(
          ring((a, y) => armP(s, a, y, 0.008 + Math.sin(a * 5) * 0.001), 0.935, 0.965, 14, 2, { c, th: 0.004 }),
          o.bareArms ? LEATH : cloth2,
          o.bareArms ? mL : mW,
          E,
        );
      return;
    }
    if (iron) {
      add(
        sheet(
          8,
          5,
          (u, v) => {
            const a = lerp(-0.95, 1.0, v),
              z = (u - 0.5) * 0.088;
            return [s * (0.25 + sx + 0.017 + Math.cos(a) * 0.024), 0.905 + Math.sin(a) * 0.038 - 0.006, 0.037 + z];
          },
          { c: [s * 0.24, 0.9, 0.037], th: 0.003 },
        ),
        STEEL,
        mS,
        HA,
      );
      for (let i = 0; i < 4; i++) stud([s * (0.283 + sx), 0.878, 0.0705 - i * 0.0205], gilt ? BRASS : STEEL, HA, 0.0105);
    }
    // forearm
    if (metalArms) {
      const splint = arm === 'splint';
      add(
        ring(
          (a, y) => armP(s, a, y, 0.009 + g(y - 0.94, 0.028) * 0.014 + g(Math.sin((a + s * -1.4) / 2), 0.1) * 0.003),
          0.93,
          1.085,
          18,
          12,
          {
            c,
            th: 0.004,
            tint: u => (splint && Math.abs(Math.sin(u * PI * 9)) < 0.22 ? 0.25 : 1),
          },
        ),
        STEEL,
        mS,
        E,
      );
      roll(
        Array.from({ length: 18 }, (_, i) => armP(s, (i / 18) * TAU, 0.931, 0.021)),
        0.0038,
        gilt ? trim : DARK,
        gilt ? mB : mI,
        E,
        true,
      );
      elbow(s, E);
    } else {
      add(
        ring((a, y) => armP(s, a, y, 0.009 + Math.sin(y * 70) * 0.0012 + g(y - 0.935, 0.02) * 0.006), 0.925, 1.075, 16, 10, {
          c,
          th: 0.005,
          tint: (u, v) => (v < 0.08 || v > 0.94 ? 0.6 : 1),
        }),
        o.glove || LEATH,
        mL,
        E,
      );
      for (const y of [0.955, 1.0, 1.045]) {
        add(
          ring((a, y2) => armP(s, a, y2, 0.0135), y - 0.0065, y + 0.0065, 14, 1, { c, th: 0.004 }),
          DLEA,
          mL,
          E,
        );
        add(buckle(), BRASS, mB, E, mat(...armP(s, s * 1.25, y, 0.017), 0, s * 1.25, 0, 0.55));
      }
      if (arm !== 'cloth' && arm !== 'leather')
        add(
          sheet(6, 8, (u, v) => armP(s, s * 1.57 + (u - 0.5) * 1.5, lerp(0.945, 1.062, v), 0.0185 + g(u - 0.5, 0.15) * 0.003), {
            c,
            th: 0.003,
          }),
          STEEL,
          mS,
          E,
        );
    }
  }
  function elbow(s, E) {
    const x = s * (0.237 + sx),
      c = [x, 1.15, 0.01];
    add(
      sheet(
        12,
        7,
        (u, v) => {
          const a = PI + (u - 0.5) * 3.6,
            e = (v - 0.5) * 2,
            R = 0.06 * ar;
          return [x + Math.sin(a) * Math.cos(e) * R, 1.143 + Math.sin(e) * R, 0.002 + Math.cos(a) * Math.cos(e) * R * 1.08];
        },
        { c, th: 0.004 },
      ),
      STEEL,
      mS,
      E,
    );
    add(
      sheet(
        8,
        3,
        (u, v) => {
          const a = (u - 0.5) * PI * 1.2,
            R = 0.015 + v * 0.034;
          return [x + s * (0.061 * ar + v * 0.006), 1.143 + Math.sin(a) * R, 0.012 + Math.cos(a) * R];
        },
        { c, th: 0.003 },
      ),
      gilt ? trim : STEEL,
      gilt ? mB : mS,
      E,
    );
    stud([x + s * 0.068 * ar, 1.143, 0.012], BRASS, E, 0.007);
  }

  // ---- armour on the body ----
  const lames = (s, S, R, spans, col, m, tr, trm, flat = 1) => {
    const cx = s * (0.196 + sx + (tw - 1) * 0.1),
      cy = 1.437,
      c = [cx - s * 0.02, cy - 0.03, -0.006];
    spans.forEach(([t0, t1], i) => {
      const Q = R - i * 0.0035,
        pt = (u, v, e = 0) => {
          const p = (u - 0.5) * 2.15,
            t = lerp(t0, t1, v),
            q = Q + e + (v > 0.8 ? (v - 0.8) * 0.03 : 0);
          return [
            cx + s * Math.sin(t) * Math.cos(p) * q,
            cy + Math.cos(t) * Math.cos(p) * q * 0.9 * flat,
            -0.006 + Math.sin(p) * (q + 0.004) * 1.02,
          ];
        };
      const bone = i || spans.length < 2 ? S : S;
      add(
        sheet(16, 6, (u, v) => pt(u, v), { c, th: 0.0045, tint: (u, v) => lerp(0.68, 1.06, smooth(clamp(v * 2.2, 0, 1))) }),
        col,
        m,
        bone,
      );
      roll(
        Array.from({ length: 17 }, (_, k) => pt(k / 16, 1, 0.001)),
        0.0036,
        tr,
        trm,
        bone,
      );
      if (i) for (const k of [0.2, 0.8]) stud(pt(k, 0.55, 0.002), BRASS, bone, 0.0055);
    });
  };
  const shoulder = (s, S, R, spans, col) =>
    knight || (o.garb === 'fighter' && s < 0)
      ? lames(s, S, R + 0.006, spans, STEEL, mS, knight ? trim : DARK, knight ? mB : mI)
      : lames(s, S, R, spans, col, mL, IRON, mI);
  const cuisses = () => {
    for (const [s, , , , HI] of SIDE)
      add(
        sheet(
          16,
          12,
          (u, v) => legP(s, (u - 0.5) * 3.7 + s * 0.35, lerp(0.555, 0.8, v), 0.012 + g((u - 0.5) * 3.7 + s * 0.35, 0.14) * 0.006),
          { c: [s * 0.105, null, 0], th: 0.004 },
        ),
        STEEL,
        mS,
        HI,
      );
  };
  const cuirass = (col, m, front, tr, trm) => {
    // breast and back plates, cut for the neck and the arms
    for (const bk of [0, 1]) {
      const at = (u, v) => {
        const a = (u - 0.5) * 3.0,
          top = 1.478 - g(a, 0.52) * (bk ? 0.012 : 0.044) - smooth(clamp((Math.abs(a) - 0.72) / 0.5, 0, 1)) * 0.125,
          y = lerp(1.075 - g(a, 0.6) * (bk ? 0 : 0.012), top, v),
          k = g(y - 1.3, 0.115),
          off =
            0.017 +
            (bk
              ? k * 0.012
              : k * (fem ? 0.024 : 0.03) * Math.cos(a) ** 2 +
                g(a, 0.1) * 0.008 * smooth(clamp((1.44 - y) / 0.1, 0, 1)) -
                g(y - 1.09, 0.03) * 0.003) +
            (front?.(a, y, bk) || 0);
        return tor(a + bk * PI, y, off);
      };
      const bw = (x, y) => (y > 1.2 ? [3, 3, 0] : [2, 3, clamp((y - 1.08) / 0.12, 0, 1)]);
      add(sheet(28, 16, at, { th: 0.005, tint: (u, v) => 0.93 - g(v, 0.08) * 0.25 }), col, m, bw);
      const E = (f, n) =>
        Array.from({ length: n + 1 }, (_, i) => {
          const p = f(i / n),
            q = at(0.5, 0.5);
          return [p[0] * 1.004, p[1], p[2] + Math.sign(q[2]) * 0.001];
        });
      roll(
        E(t => at(t, 1), 34),
        0.0052,
        tr,
        trm,
        3,
      );
      roll(
        E(t => at(t, 0), 30),
        0.0042,
        tr,
        trm,
        bw,
      );
    }
    for (const s of [-1, 1]) {
      add(
        sheet(
          3,
          10,
          (u, v) => {
            const a = lerp(0.62, 2.52, v),
              y = 1.462 + Math.sin(v * PI) * 0.024;
            return tor(s * a, y, 0.024 + (u - 0.5) * -0.0).map((e, i) => (i === 0 ? e + s * (u - 0.5) * -0.034 : e));
          },
          { th: 0.005, c: [0, 1.3, 0] },
        ),
        DLEA,
        mL,
        3,
      );
      add(buckle(), BRASS, mB, 3, mat(...tor(s * 0.72, 1.45, 0.034), -0.35, s * 0.4, 0, 0.9));
    }
  };
  const lowerSkirt = (L, col, m, off, dag, tint) =>
    add(
      ring(
        (a, y, u, v) => {
          const p = tor(a, 0.94, off),
            k = 1 - v,
            fl = 1 + k * (0.24 + 0.05 * Math.sin(a * 6 + 1)),
            y1 = lerp(L + dag(a), 0.985, v),
            sp = g(Math.abs(a - PI) - PI, 0.09) * k * 0.012;
          return [p[0] * fl, y1, p[2] * fl * lerp(1, 1.14, k) - sp];
        },
        0,
        1,
        48,
        10,
        { th: 0.004, tint, both: true },
      ),
      col,
      m,
      skirtW,
    );
  const mailShirt = (L, c, m, ms) => {
    add(
      ring((a, y) => tor(a, y, 0.014 + g(y - 1.05, 0.05) * 0.008 + Math.sin(a * 6 + y * 18) * 0.0015), 0.97, 1.5, 44, 20, {
        th: 0.003,
        tint: (u, v) => lerp(1, 0.72, g(v - 0.15, 0.1)),
      }),
      c,
      m,
      torsoW,
    );
    lowerSkirt(
      L,
      c,
      m,
      0.02,
      a => Math.abs((((a * 7) / PI) % 1) - 0.5) * 0.035,
      (u, v) => 0.8 + 0.25 * Math.sin(u * TAU * 6 + 1),
    );
    for (const [s, S, E] of SIDE)
      add(
        ring((a, y) => armP(s, a, y, 0.013 + clamp((1.2 - y) * 0.12, 0, 0.014) + Math.sin(a * 4) * 0.0015), 1.105, 1.496, 18, 14, {
          c: [s * 0.23, null, 0],
          th: 0.003,
        }),
        c,
        ms,
        armW(S, E),
      );
  };
  const straps = (n, L, col, m, bossC) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU,
        hw = (PI / n) * 0.9;
      add(
        sheet(
          3,
          6,
          (u, v) => {
            const q = a + (u - 0.5) * 2 * hw,
              k = 1 - v,
              p = tor(q, 0.94, 0.017 + (i % 2) * 0.005),
              fl = 1 + k * 0.2;
            return [p[0] * fl, lerp(L - g(u - 0.5, 0.3) * 0.02, 0.985, v), p[2] * fl * lerp(1, 1.12, k)];
          },
          { th: 0.005, tint: (u, v) => (i % 2 ? 0.88 : 1.05) * lerp(1.08, 0.8, v) },
        ),
        col,
        m,
        skirtW,
      );
      if (bossC)
        for (const v of [0.1, 0.45, 0.75]) {
          const k = 1 - v,
            p = tor(a, 0.94, 0.023 + (i % 2) * 0.005),
            fl = 1 + k * 0.2;
          stud([p[0] * fl, lerp(L - 0.012, 0.985, v), p[2] * fl * lerp(1, 1.12, k)], bossC, skirtW, 0.0062);
        }
    }
  };

  if (plate) {
    for (const [s, S, E, , HI] of SIDE) {
      const c = [s * 0.23, null, 0];
      add(
        ring((a, y) => armP(s, a, y, 0.008), 1.1, 1.49, 16, 12, { c }),
        MAILC,
        mMs,
        armW(S, E),
      );
      add(
        ring((a, y) => armP(s, a, y, 0.012 + g(y - 1.21, 0.02) * 0.004), 1.195, 1.36, 16, 8, { c, th: 0.004 }),
        STEEL,
        mS,
        S,
      );
      lames(
        s,
        S,
        field ? 0.104 : 0.097,
        field
          ? [
              [-0.5, 0.62],
              [0.52, 1.02],
              [0.94, 1.42],
              [1.34, 1.84],
            ]
          : [
              [-0.4, 0.66],
              [0.56, 1.08],
              [1.0, 1.52],
            ],
        STEEL,
        mS,
        field ? trim : DARK,
        field ? mB : mI,
      );
      if (field) {
        const cx = s * (0.2 + sx);
        add(
          sheet(
            12,
            4,
            (u, v) => {
              const p = (u - 0.5) * 2.3,
                q = 0.098;
              return [
                cx + s * (Math.sin(-0.42) * Math.cos(p) * q + v * 0.012 - 0.004),
                1.44 + Math.cos(-0.42) * Math.cos(p) * q * 0.88 + v * 0.038 * Math.cos(p),
                -0.006 + Math.sin(p) * q,
              ];
            },
            { c: [cx + s * 0.3, 1.46, 0], th: 0.004 },
          ),
          STEEL,
          mS,
          S,
        );
      }
      // thigh plate and tasset
      add(
        sheet(
          16,
          12,
          (u, v) => {
            const a = (u - 0.5) * 3.7 + s * 0.35,
              y = lerp(0.555, 0.8, v);
            return legP(s, a, y, 0.012 + g(a, 0.14) * 0.006);
          },
          { c: [s * 0.105, null, 0], th: 0.004 },
        ),
        STEEL,
        mS,
        HI,
      );
      for (let i = 0; i < 4; i++) {
        const at = (u, v) => {
          const a = s * 0.5 + (u - 0.5) * 1.32,
            y = lerp(0.905 - i * 0.054, 0.965 - i * 0.054, v),
            k = 1 + (0.965 - y) * 1.0,
            p = tor(a, 0.94, 0.032 + v * -0.004);
          return [p[0] * k, y - g(u - 0.5, 0.4) * 0.008, p[2] * k * 1.02];
        };
        add(sheet(12, 3, at, { th: 0.004, tint: (u, v) => lerp(1.05, 0.7, v) }), STEEL, mS, skirtW);
        roll(
          Array.from({ length: 13 }, (_, k) => at(k / 12, 0)),
          0.0032,
          field ? trim : DARK,
          field ? mB : mI,
          skirtW,
        );
      }
    }
    lowerSkirt(
      0.68,
      MAILC,
      mM,
      0.012,
      a => Math.abs((((a * 7) / PI) % 1) - 0.5) * 0.03,
      () => 0.8,
    );
    for (let i = 0; i < 3; i++)
      add(
        ring((a, y) => tor(a, y, 0.021 + i * 0.005 + (1.09 - y) * 0.03), 1.045 - i * 0.042, 1.1 - i * 0.042, 40, 3, {
          th: 0.004,
          tint: (u, v) => lerp(1.05, 0.66, v),
        }),
        STEEL,
        mS,
        i > 1 ? 1 : torsoW,
      );
    cuirass(
      STEEL,
      mS,
      field
        ? (a, y, bk) =>
            bk
              ? 0
              : Math.max(0, Math.cos(a * 11)) *
                0.005 *
                smooth(clamp((y - 1.2) / 0.16, 0, 1)) *
                smooth(clamp((1.4 - Math.abs(a)) / 0.3, 0, 1))
        : null,
      field ? trim : DARK,
      field ? mB : mI,
    );
    for (const [y, e, h] of [
      [1.475, 0.03, 0.03],
      [1.497, 0.02, 0.034],
      [1.522, 0.014, 0.04],
    ])
      add(
        ring(
          (a, y2, u, v) => {
            const p = tor(a, Math.min(1.53, y + v * 0.012), e * (1 - v * 0.3));
            return [p[0], y + v * h - Math.cos(a) * 0.014, p[2]];
          },
          0,
          1,
          26,
          3,
          { th: 0.004 },
        ),
        STEEL,
        mS,
        3,
      );
  } else if (arm === 'scale') {
    add(
      ring((a, y) => tor(a, y, 0.012), 0.97, 1.47, 36, 12, {}),
      DLEA,
      mL,
      torsoW,
    );
    lowerSkirt(
      0.655,
      DLEA,
      mL,
      0.012,
      () => 0,
      () => 0.8,
    );
    const S0 = (() => {
        const P = [
            [-0.5, 0.5, -0.1],
            [0.5, 0.5, -0.1],
            [0.52, -0.15, 0],
            [0.3, -0.42, 0.02],
            [0, -0.6, 0.03],
            [-0.3, -0.42, 0.02],
            [-0.52, -0.15, 0],
            [0, 0, 0.16],
          ],
          ix = [];
        for (let i = 0; i < 7; i++) ix.push(7, (i + 1) % 7, i);
        return [P, ix];
      })(),
      W = [];
    const scale = (p, n, u, sz, t, bone) => {
      const l = Math.hypot(...n),
        N = n.map(e => e / l),
        U = [N[1] * u[2] - N[2] * u[1], N[2] * u[0] - N[0] * u[2], N[0] * u[1] - N[1] * u[0]],
        q = [];
      for (const [x, y, z] of S0[0]) q.push(...p.map((e, i) => e + (-U[i] * x + u[i] * y + N[i] * (z + 0.1 - y * 0.28)) * sz));
      const G = new THREE.BufferGeometry();
      G.setAttribute('position', new THREE.Float32BufferAttribute(q, 3));
      G.setIndex(S0[1].flatMap((_, i) => (i % 3 ? [] : [S0[1][i], S0[1][i + 1], S0[1][i + 2]])));
      G.computeVertexNormals();
      G.setAttribute(
        'tint',
        new THREE.Float32BufferAttribute(
          S0[0].flatMap((v, i) => {
            const k = t * (i === 7 ? 1.25 : i < 2 ? 0.35 : 0.85);
            return [k, k, k];
          }),
          3,
        ),
      );
      (W[bone] ||= []).push(G);
    };
    for (let j = 0; j < 13; j++)
      for (let i = 0; i < 27; i++) {
        const y = 1.455 - j * 0.0355,
          a = ((i + (j % 2) * 0.5) / 27) * TAU,
          p = tor(a, y, 0.0165),
          n = [Math.sin(a), y > 1.4 ? 0.55 : 0, Math.cos(a) * 1.2],
          sh = y > 1.4 ? 0.9 : 1;
        if (Math.abs(Math.sin(a)) > 0.86 && y > 1.36) continue;
        scale(p, n, y > 1.4 ? [-Math.sin(a) * 0.4, 0.85, -Math.cos(a) * 0.4] : [0, 1, 0], 0.046 * sh, 0.8 + r() * 0.4, 0);
      }
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < 28; i++) {
        const v = 1 - (j + 0.3) / 9,
          k = 1 - v,
          a = ((i + (j % 2) * 0.5) / 28) * TAU,
          p = tor(a, 0.94, 0.017),
          fl = 1 + k * 0.25;
        scale(
          [p[0] * fl, lerp(0.665, 0.985, v), p[2] * fl * lerp(1, 1.14, k)],
          [Math.sin(a), 0.15, Math.cos(a) * 1.2],
          [Math.sin(a) * -0.2, 1, Math.cos(a) * -0.2],
          0.05,
          0.75 + r() * 0.4,
          1,
        );
      }
    SIDE.forEach(([s], q) => {
      for (let j = 0; j < 7; j++)
        for (let i = 0; i < 12; i++) {
          const y = 1.4 - j * 0.034,
            a = ((i + (j % 2) * 0.5) / 12) * TAU,
            p = armP(s, a, y, 0.013);
          scale(p, [Math.sin(a), 0, Math.cos(a)], [0, 1, 0], 0.044, 0.75 + r() * 0.4, 2 + q);
        }
    });
    const sc = '#74787f',
      ms = [1, 0.42, 0, 11];
    add(merge(W[0]), sc, ms, torsoW);
    add(merge(W[1]), sc, ms, skirtW);
    SIDE.forEach(([s, S, E], q) => {
      add(
        ring((a, y) => armP(s, a, y, 0.009), 1.17, 1.49, 14, 8, { c: [s * 0.23, null, 0], th: 0.003 }),
        DLEA,
        mL,
        armW(S, E),
      );
      add(merge(W[2 + q]), sc, ms, armW(S, E));
      shoulder(
        s,
        S,
        0.098,
        [
          [-0.35, 0.7],
          [0.58, 1.12],
          [1.02, 1.5],
        ],
        '#36271d',
      );
    });
    if (knight) cuisses();
    add(
      ring(
        (a, y, u, v) => {
          const p = tor(a, 1.475 + v * 0.03, 0.032 - v * 0.01);
          return [p[0], 1.462 + v * 0.05 - Math.cos(a) * 0.02, p[2]];
        },
        0,
        1,
        26,
        4,
        { th: 0.006 },
      ),
      '#36271d',
      mL,
      3,
    );
    harness();
  } else if (mail) {
    if (arm === 'chain') {
      mailShirt(0.62, MAILC, mM, mMs);
      for (const [s, S] of SIDE)
        shoulder(
          s,
          S,
          knight ? 0.1 : 0.094,
          knight
            ? [
                [-0.4, 0.66],
                [0.56, 1.08],
                [1.0, 1.52],
              ]
            : [
                [-0.3, 0.72],
                [0.6, 1.16],
              ],
          '#4a3021',
        );
      if (!tabard) surcoat();
      if (knight) cuisses();
    } else {
      add(
        ring((a, y) => tor(a, y, 0.014 + g(y - 1.05, 0.05) * 0.006), 0.97, 1.5, 40, 16, { th: 0.004 }),
        '#4a3222',
        mL,
        torsoW,
      );
      straps(12, 0.66, '#4a3222', mL, null);
      const T = once('ringlet', () => new THREE.TorusGeometry(1, 0.24, 4, 9));
      for (let j = 0; j < 11; j++)
        for (let i = 0; i < 24; i++) {
          const y = 1.03 + j * 0.038,
            a = ((i + (j % 2) * 0.5) / 24) * TAU;
          if (Math.abs(Math.sin(a)) > 0.86 && y > 1.36) continue;
          add(T, STEEL, [1, 0.4, 0, 0], torsoW, mat(...tor(a, y, 0.0165), 0, Math.atan2(Math.sin(a), Math.cos(a) * 1.3), 0, 0.0145));
        }
      for (const [s, S] of SIDE)
        shoulder(
          s,
          S,
          0.096,
          [
            [-0.35, 0.7],
            [0.58, 1.12],
            [1.02, 1.5],
          ],
          '#4a3222',
        );
      if (knight) cuisses();
      harness();
    }
    add(
      ring(
        (a, y, u, v) => {
          const p = tor(a, 1.5, 0.012);
          return [p[0], 1.49 + v * 0.055 - Math.cos(a) * 0.014, p[2]];
        },
        0,
        1,
        26,
        4,
        { th: 0.005 },
      ),
      MAILC,
      mM,
      3,
    );
  } else if (arm === 'leather' || arm === 'studded' || arm === 'splint') {
    const st = arm === 'studded',
      col = st ? '#33241b' : arm === 'splint' ? '#3f2a1d' : '#5a3b25';
    cuirass(
      col,
      mL,
      (a, y, bk) => (bk ? 0 : g(Math.abs(a) - 0.42, 0.3) * g(y - 1.345, 0.06) * 0.008) - g(Math.abs(Math.abs(a) - 0.62), 0.02) * 0.004,
      DLEA,
      mL,
    );
    add(
      ring((a, y) => tor(a, y, 0.015), 0.97, 1.1, 34, 4, { th: 0.004 }),
      col,
      mL,
      torsoW,
    );
    straps(arm === 'splint' ? 12 : 14, 0.665, col, mL, st || arm === 'splint' ? '#8d9097' : null);
    for (const [s, S] of SIDE)
      lames(
        s,
        S,
        0.099,
        [
          [-0.4, 0.68],
          [0.57, 1.1],
          [1.02, 1.55],
        ],
        arm === 'splint' ? STEEL : col,
        arm === 'splint' ? mS : mL,
        arm === 'splint' ? DARK : DLEA,
        arm === 'splint' ? mI : mL,
      );
    if (st)
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 22; i++) {
          const y = 1.1 + j * 0.042,
            a = ((i + (j % 2) * 0.5) / 22) * TAU;
          if (Math.abs(Math.sin(a)) > 0.8 && y > 1.33) continue;
          const f = Math.cos(a) > 0;
          stud(tor(a, y, 0.02 + g(y - 1.3, 0.115) * (f ? 0.03 : 0.012) * Math.cos(a) ** 2), '#8d9097', 3, 0.0078);
        }
    if (arm === 'splint')
      for (const bk of [0, 1])
        for (let i = 0; i < 9; i++) {
          const a = (i - 4) * 0.27 + bk * PI,
            top = 1.42 - g(i - 4, 1.6) * 0.02 - Math.max(0, Math.abs(i - 4) - 2) * 0.045;
          add(
            sheet(
              3,
              10,
              (u, v) => {
                const y = lerp(1.1, top, v),
                  q = a + (u - 0.5) * 0.215,
                  k = g(y - 1.3, 0.115);
                return tor(q, y, 0.026 + (bk ? k * 0.012 : k * 0.03 * Math.cos(q) ** 2) + g(u - 0.5, 0.3) * 0.003);
              },
              { th: 0.004 },
            ),
            STEEL,
            mS,
            3,
          );
          for (const y of [1.115, top - 0.014])
            stud(tor(a, y, 0.032 + (bk ? g(y - 1.3, 0.115) * 0.012 : g(y - 1.3, 0.115) * 0.03 * Math.cos(a) ** 2)), BRASS, 3, 0.0055);
        }
    else if (!st) {
      for (let i = 0; i < 6; i++) {
        if (o.garb === 'ranger') break;
        const y = 1.17 + i * 0.034,
          z = tor(0, y, 0.03 + g(y - 1.3, 0.115) * 0.03)[2];
        for (const s of [-1, 1])
          roll(
            [
              [-0.016 * s, y - 0.011, z],
              [0, y, z + 0.004],
              [0.016 * s, y + 0.011, z],
            ],
            0.0026,
            '#b59a6c',
            mL,
            3,
          );
      }
      harness();
    }
    if (o.garb === 'ranger') {
      lowerSkirt(
        0.575,
        cloth,
        mW,
        0.008,
        a => Math.abs(Math.sin(a * 4)) * 0.012,
        (u, v) => 0.8 + 0.25 * Math.sin(u * TAU * 6 + 1),
      );
      if (st) {
        /* laced at the chest */ for (let i = 0; i < 4; i++) {
          const y = 1.3 + i * 0.034,
            z = tor(0, y, 0.034 + g(y - 1.3, 0.115) * 0.03)[2];
          for (const s of [-1, 1])
            roll(
              [
                [-0.016 * s, y - 0.011, z],
                [0, y, z + 0.004],
                [0.016 * s, y + 0.011, z],
              ],
              0.0026,
              '#b59a6c',
              mL,
              3,
            );
        }
      }
    }
  } else if (arm === 'robe' || arm === 'gown') longSkirt();
  else if (arm === 'none') {
    if (o.rag)
      lowerSkirt(
        0.6,
        o.rag,
        mW,
        -0.004,
        a => Math.abs(Math.sin(a * 5.3)) * 0.09,
        (u, v) => 0.75 + 0.3 * Math.sin(u * TAU * 6 + 1),
      );
  } else {
    // a plain tunic
    lowerSkirt(
      0.64,
      cloth,
      mW,
      0.012,
      a => (o.torn ? Math.abs(Math.sin(a * 5.3 + seed)) * 0.1 : Math.sin(a * 5) * 0.006),
      (u, v) => 0.82 + 0.25 * Math.sin(u * TAU * 6 + 1),
    );
    roll(
      Array.from({ length: 7 }, (_, i) => {
        const y = 1.5 - i * 0.02;
        return tor(0, y, 0.012);
      }),
      0.003,
      cloth2,
      mW,
      3,
    );
    if (o.torn)
      for (const [a0, y0, R] of [
        [0.35, 1.24, 0.1],
        [-0.5, 1.1, 0.07],
        [0.15, 1.4, 0.06],
      ])
        add(
          sheet(
            18,
            5,
            (u, v) => {
              const q = u * TAU,
                k = v * R * (1 + 0.35 * Math.sin(q * 3 + a0 * 9) + 0.2 * Math.sin(q * 5)) * (Math.sin(q) < 0 ? 1.5 : 1);
              return tor(a0 + Math.cos(q) * k * 6, y0 + Math.sin(q) * k, 0.0145 - v * 0.002);
            },
            { wrap: true, c: [0, null, -0.4], tint: (u, v) => lerp(0.45, 1.1, v) },
          ),
          '#2c0f0a',
          [0, 0.6, 0, 13],
          torsoW,
        );
    else
      add(
        ring(
          (a, y, u, v) => {
            const p = tor(a, 0.94, 0.017),
              fl = 1.24 + 0.05 * Math.sin(a * 6 + 1);
            return [p[0] * fl, 0.64 + v * 0.022 + Math.sin(a * 5) * 0.006, p[2] * fl * 1.14];
          },
          0,
          1,
          56,
          1,
          { th: 0.004 },
        ),
        trim,
        mW,
        skirtW,
      );
  }
  /** Everything that hangs to the floor: robes with wide sleeves, and gowns with a fitted bodice. */
  function longSkirt() {
    const gown = arm === 'gown',
      hem = 0.075,
      H0 = 0.99 - hem,
      fl = gown ? 0.85 : 0.62,
      band = o.trim || cloth2;
    SK = (a, y, e) => {
      const k = clamp((0.99 - y) / H0, 0, 1.02),
        p = tor(a, 0.94, 0.016),
        f = (Math.sin(a * 8 + 1.3) * 0.6 + Math.sin(a * 13 + y * 2) * 0.4) * 0.02 * k ** 0.7,
        R = 1 + (gown ? k ** 0.75 : k) * fl;
      return [p[0] * R + Math.sin(a) * (f + e), y, p[2] * R * lerp(1, 1.2, k) + Math.cos(a) * (f + e) - k * 0.015];
    };
    const at = (u, v, e = 0) => {
        const a = u * TAU,
          y = lerp(hem + (o.torn ? Math.abs(Math.sin(a * 5.3 + 1) * Math.sin(a * 2.1)) * 0.2 : 0), 0.99, v);
        return SK(a, y + Math.sin(a * 5) * 0.008 * (1 - v), e);
      },
      sh = (u, v) => {
        const a = u * TAU;
        return (
          (0.82 + (Math.sin(a * 8 + 1.3) * 0.6 + Math.sin(a * 13 + 1) * 0.4) * 0.3 * (1 - v) ** 0.5) * lerp(0.72, 1, clamp(v * 5, 0, 1))
        );
      };
    add(sheet(84, 22, at, { wrap: true, th: 0.004, both: true, tint: sh }), cloth, mW, robeW);
    add(
      sheet(84, 2, (u, v) => at(u, 0.012 + v * (gown ? 0.02 : 0.042), 0.0035), { wrap: true, tint: sh }),
      band,
      mW,
      robeW,
    );
    if (gown) {
      // laced bodice, and a linen shift at the neck and cuffs
      const bc = cloth2;
      add(
        ring(
          (a, y) => {
            const p = tor(a, y, 0.013);
            return p;
          },
          0.985,
          1.335,
          44,
          12,
          {
            th: 0.005,
            tint: (u, v) => 0.9 + 0.12 * Math.cos(u * TAU * 8),
          },
        ),
        bc,
        mW,
        torsoW,
      );
      add(
        ring(
          (a, y, u, v) => {
            const p = tor(a, 1.335, 0.015);
            return [p[0], 1.33 + v * 0.012, p[2]];
          },
          0,
          1,
          40,
          1,
          { th: 0.005 },
        ),
        '#a99c84',
        mW,
        3,
      );
      for (const s of [-1, 1])
        add(
          sheet(
            3,
            8,
            (u, v) => {
              const t = v * PI,
                q = tor(s * 0.75, 1.335, 0.014),
                w = tor(s * 2.4, 1.335, 0.014),
                y = 1.335 + Math.sin(t) * 0.15,
                x = lerp(q[0], w[0], v) - s * Math.sin(t) * 0.035 + s * (u - 0.5) * 0.042,
                z = lerp(q[2], w[2], v);
              return [x, y, z];
            },
            { th: 0.005, c: [0, 1.3, 0] },
          ),
          bc,
          mW,
          3,
        );
      for (let i = 0; i < 7; i++) {
        const y = 1.04 + i * 0.042,
          z = tor(0, y, 0.021)[2];
        for (const s of [-1, 1])
          roll(
            [
              [-0.017 * s, y - 0.015, z],
              [0, y, z + 0.003],
              [0.017 * s, y + 0.015, z],
            ],
            0.0024,
            '#c2b28c',
            mL,
            y > 1.2 ? 3 : 2,
          );
      }
    } else {
      for (const [s, S, E] of SIDE) {
        const c = [s * 0.24, null, 0],
          q = o.tight ? 0.35 : 1,
          sl = (a, y, e = 0) => {
            const k = smooth(clamp((1.24 - y) / 0.3, 0, 1)) * q,
              p = armP(
                s,
                a,
                y,
                0.011 +
                  k * (o.garb === 'mage' ? 0.034 + 0.078 * Math.max(0, -Math.cos(a)) : 0.028 + 0.034 * Math.max(0, -Math.cos(a))) +
                  Math.sin(a * 5 + y * 14) * 0.0035 +
                  e,
              );
            return p;
          };
        add(
          ring((a, y) => sl(a, y), 0.915, 1.497, 24, 20, {
            c,
            th: 0.004,
            both: true,
            tint: (u, v) => 0.82 + 0.22 * Math.sin(u * TAU * 5 + lerp(0.915, 1.497, v) * 14),
          }),
          cloth,
          mW,
          armW(S, E),
        );
        add(
          ring((a, y) => sl(a, y, 0.003), 0.915, 0.95, 24, 2, { c }),
          band,
          mW,
          E,
        );
      }
      if (!o.plain)
        for (const s of [-1, 1]) {
          const w = (u, y) => s * (0.05 + (u - 0.5) * 0.17);
          add(
            sheet(
              4,
              26,
              (u, v) => {
                const y = lerp(0.13, o.mantle ? 1.385 : 1.47, v),
                  a = w(u, y) + s * 0.12;
                return y > 0.985 ? tor(a, y, 0.019) : SK(a * lerp(1, 0.8, (0.985 - y) / 0.9), y, 0.008);
              },
              { th: 0.003, tint: (u, v) => 0.9 + 0.1 * Math.sin(v * 50) },
            ),
            band,
            mW,
            (x, y) => (y < 0.97 ? robeW(x, y) : torsoW(x, y)),
          );
        }
      if (o.sigil)
        for (let i = 0; i < 5; i++)
          for (const s of [-1, 1]) {
            const y = 1.38 - i * 0.19,
              a = s * 0.17,
              p = y > 0.985 ? tor(a, y, 0.0245) : SK(a * 0.85, y, 0.0125);
            stud(p, BRASS, y > 0.985 ? 3 : robeW, 0.0085);
          }
    }
  }
  /** Joins the sleeves of soft clothes to the body, so that the shoulders slope as cloth does. */
  function yoke() {
    const w = (x, y) => [3, x < 0 ? 6 : 9, smooth(clamp((Math.abs(x) - 0.11) / 0.1, 0, 1)) * 0.9];
    add(
      sheet(
        44,
        10,
        (u, v) => {
          const a = u * TAU,
            S = Math.abs(Math.sin(a)),
            k = v ** 0.8,
            x =
              Math.sin(a) *
              lerp(0.066, lerp(0.17, 0.234 + sx + 0.069 * ar, S ** 1.2), k) *
              (1 - smooth(clamp((v - 0.8) / 0.2, 0, 1)) * 0.1 * S),
            z = -0.012 + Math.cos(a) * lerp(0.066, lerp(0.138, 0.125 * ar, S ** 2), k),
            y = 1.524 - lerp(v * 0.135, 0.14 * v ** 2.4, S * S);
          return [x, y, z];
        },
        { wrap: true, th: 0.003, tint: (u, v) => 0.9 + 0.1 * Math.sin(u * TAU * 6) * v },
      ),
      o.bareArms || arm !== 'gown' ? cloth : cloth,
      mW,
      w,
    );
  }
  function mantle() {
    const wz = o.garb === 'mage' ? 0.014 : 0,
      at = (u, v, e = 0) => {
        const a = u * TAU,
          k = smooth(clamp(v * 1.3, 0, 1)),
          f = Math.sin(a * 9 + 1) * 0.006 * v;
        return [
          Math.sin(a) * (lerp(0.082, 0.262 * tw + sx, k ** (wz ? 0.72 : 1)) + wz * k + f + e),
          1.525 - v * 0.165 - Math.max(0, Math.cos(a)) * v * 0.055 - Math.max(0, -Math.cos(a)) * v * 0.03,
          -0.012 + Math.cos(a) * (lerp(0.08, 0.176, k) + wz * k + f + e),
        ];
      },
      w = (x, y) => [3, x < 0 ? 6 : 9, clamp((Math.abs(x) - 0.13) / 0.1, 0, 0.65)];
    add(
      sheet(48, 9, (u, v) => at(u, v), {
        wrap: true,
        th: 0.005,
        both: true,
        tint: (u, v) => 0.85 + 0.18 * Math.sin(u * TAU * 9 + 1) * v,
      }),
      o.mantleC || (o.garb === 'mage' ? shade(cloth, 0.72) : cloth2),
      mW,
      w,
    );
    add(
      sheet(48, 1, (u, v) => at(u, 0.9 + v * 0.1, 0.003), { wrap: true }),
      o.trim || BRASS,
      mW,
      w,
    );
  }
  function apron() {
    const lea = o.sex === 'm',
      c = lea ? '#4a3323' : '#8d8069',
      m = lea ? mL : mW,
      lo = arm === 'gown' ? 0.3 : 0.52;
    add(
      sheet(
        20,
        16,
        (u, v) => {
          const y = lerp(lo, 0.99, v),
            a = (u - 0.5) * 2 * lerp(0.82, 0.95, v);
          return SK(a, y, 0.012 + (1 - v) * 0.006);
        },
        { th: 0.004, tint: (u, v) => 0.85 + 0.15 * Math.sin(u * 17 + v * 5) },
      ),
      c,
      m,
      arm === 'gown' ? robeW : skirtW,
    );
    add(
      sheet(
        10,
        8,
        (u, v) => {
          const y = lerp(0.985, 1.33, v),
            a = (u - 0.5) * 2 * lerp(0.95, 0.5, v);
          return tor(a, y, 0.024);
        },
        { th: 0.004 },
      ),
      c,
      m,
      torsoW,
    );
    for (const s of [-1, 1])
      roll(
        Array.from({ length: 9 }, (_, i) => {
          const t = i / 8,
            a = s * lerp(0.48, 1.9, t);
          return tor(a * (t > 0.5 ? 1.15 : 1), 1.325 + Math.sin(t * PI) * 0.17, 0.034);
        }),
        0.006,
        c,
        m,
        3,
      );
  }
  function pendant() {
    const z = y => tor(0, y, plate ? 0.062 : arm === 'chain' ? 0.05 : 0.043 + g(y - 1.3, 0.115) * 0.02)[2];
    for (const s of [-1, 1])
      roll(
        [
          [s * 0.062, 1.49, 0.062],
          [s * 0.05, 1.43, z(1.42) - 0.012],
          [s * 0.025, 1.35, z(1.35)],
          [0, 1.31, z(1.31)],
        ],
        0.0028,
        BRASS,
        mB,
        3,
      );
    const Z = z(1.28);
    add(
      sheet(
        18,
        3,
        (u, v) => {
          const a = u * TAU,
            R = 0.003 + v * 0.031;
          return [Math.sin(a) * R, 1.277 + Math.cos(a) * R, Z + 0.004 - v * 0.003];
        },
        { wrap: true, th: 0.005, c: [0, 1.277, 0] },
      ),
      BRASS,
      mB,
      3,
    );
    add(
      tube(
        Array.from({ length: 18 }, (_, i) => [Math.sin((i / 18) * TAU) * 0.033, 1.277 + Math.cos((i / 18) * TAU) * 0.033, Z + 0.001]),
        0.0042,
        6,
        { closed: true },
      ),
      '#b08a48',
      mB,
      3,
    );
    add(
      sheet(
        6,
        6,
        (u, v) => {
          const w = v < 0.15 ? 0.016 : lerp(0.0125, 0.005, smooth(clamp((v - 0.15) / 0.8, 0, 1)));
          return [(u - 0.5) * 2 * w, 1.262 + v * 0.032, Z + 0.0075];
        },
        { th: 0.003, c: [0, 1.277, 0] },
      ),
      '#e0c078',
      mB,
      3,
    );
  }
  function surcoat(lo = 0.56, up = 0) {
    // a cloth coat over the mail, open at the sides
    const chest = (y, a) => up + ((iron && !knight) || arm === 'splint' ? g(y - 1.3, 0.115) * 0.03 * Math.cos(a) ** 2 : 0);
    for (const bk of [0, 1]) {
      const at = (u, v) => {
        const y = lerp(lo, 1.485, v),
          hw = y > 1.02 ? lerp(0.98, 0.62, smooth(clamp((y - 1.02) / 0.44, 0, 1))) : lerp(0.98, 0.8, clamp((1.02 - y) / 0.4, 0, 1)),
          a = (u - 0.5) * 2 * hw;
        if (y > 0.985) {
          const p = tor(
            a + bk * PI,
            y - g(a, 0.32) * (bk ? 0.004 : 0.05) * clamp((y - 1.36) / 0.12, 0, 1),
            0.023 + chest(y, a) + g(y - 1.06, 0.05) * 0.01 + Math.sin(a * 9 + y * 13) * 0.002,
          );
          return p;
        }
        const k = (0.985 - y) / 0.36,
          p = tor(a + bk * PI, 0.94, 0.031 + up * 1.6),
          tuck = bk && o.cloak,
          fl = 1 + k * (tuck ? 0.1 : plate ? 0.5 : 0.27);
        return [
          p[0] * fl,
          y + Math.sin(a * 6) * 0.005 * k,
          p[2] * fl * lerp(1, tuck ? 0.92 : 1.16, k) + Math.sin(a * 8 + 1) * 0.008 * k * (bk ? -1 : 1),
        ];
      };
      add(
        sheet(16, 20, at, {
          th: 0.004,
          tint: (u, v) => (0.86 + 0.16 * Math.sin((u - 0.5) * 16 + v * 9)) * (v < 0.06 ? lerp(0.55, 1, v / 0.06) : 1),
        }),
        cloth,
        mW,
        (x, y) => (y < 0.97 ? skirtW(x, y) : torsoW(x, y)),
      );
      for (const e of [0, 1])
        roll(
          Array.from({ length: 24 }, (_, i) => at(e, i / 23)),
          0.0042,
          trim,
          mW,
          (x, y) => (y < 0.97 ? skirtW(x, y) : torsoW(x, y)),
        );
      if (!bk) {
        bellBadge(at, lo);
        if (o.garb === 'cleric')
          for (const s of [-1, 1]) {
            const w = (u, v, e) => {
              const p = at(0.5 + s * lerp(0.13, 0.2, clamp((v - 0.75) / 0.25, 0, 1)) + (u - 0.5) * 0.085, lerp(0.09, 0.985, v));
              return [p[0], p[1], p[2] + e];
            };
            add(
              sheet(2, 20, (u, v) => w(u, v, 0.006), { th: 0.003, tint: (u, v) => 0.88 + 0.12 * Math.sin(v * 40) }),
              '#a89a7c',
              mW,
              (x, y) => (y < 0.97 ? skirtW(x, y) : torsoW(x, y)),
            );
            for (const v of [0.02, 0.07])
              add(
                sheet(3, 1, (u, q) => w(u, v + q * 0.02, 0.0075), { th: 0.002 }),
                trim,
                mB,
                skirtW,
              );
          }
      }
    }
  }
  function bellBadge(at, lo = 0.56) {
    const B = t => (t < 0.12 ? 0.034 : t < 0.2 ? 0.031 : lerp(0.026, 0.012, smooth(clamp((t - 0.2) / 0.75, 0, 1)))),
      P = (x, y, e) => {
        const p = at(0.5 + x * 2.6, (y - lo) / (1.485 - lo));
        return [p[0], p[1], p[2] + e];
      };
    add(
      sheet(8, 10, (u, v) => P((u - 0.5) * 2 * B(v), 1.255 + v * 0.085, 0.004), { c: [0, 1.29, 0], th: 0.002 }),
      o.trim || '#b9a26c',
      mW,
      3,
    );
    roll(
      [P(-0.009, 1.341, 0.005), P(-0.006, 1.353, 0.005), P(0.006, 1.353, 0.005), P(0.009, 1.341, 0.005)],
      0.003,
      o.trim || '#b9a26c',
      mW,
      3,
    );
    stud(P(0, 1.246, 0.005), o.trim || '#b9a26c', 3, 0.0075);
  }
  function harness() {
    if (o.garb === 'ranger' || tabard) return;
    const s0 = o.shield ? 1 : -1,
      P = Array.from({ length: 26 }, (_, i) => {
        const t = (i / 25) * TAU,
          a = t,
          y = 1.235 - Math.sin(a + 0.0) * 0.2 * s0 * (Math.cos(a) > 0 ? 1 : 1);
        return tor(a, clamp(y, 1.04, 1.44), 0.038 + g(y - 1.3, 0.115) * 0.004);
      });
    add(tube(P, 0.0165, 6, { closed: true, flat: 0.22, up: p => [p[0], 0, p[2] * 1.4] }), LEATH, mL, (x, y) => torsoW(x, y));
    const q = P[0];
    add(
      tube(
        Array.from({ length: 14 }, (_, i) => [
          q[0] + Math.sin((i / 14) * TAU) * 0.021,
          q[1] + Math.cos((i / 14) * TAU) * 0.021,
          q[2] + 0.008,
        ]),
        0.0045,
        6,
        { closed: true },
      ),
      BRASS,
      mB,
      3,
    );
  }

  if (tabard) surcoat(o.garb === 'cleric' ? 0.42 : 0.5, arm === 'chain' ? 0 : arm === 'scale' ? 0.021 : plate ? 0.026 : 0.012);
  if (o.garb === 'fighter' && !plate && arm !== 'chain' && arm !== 'robe') sash();
  /** A length of cloth wound round the waist under the belt, with one end hanging at the hip. */
  function sash() {
    const e = arm === 'scale' ? 0.024 : 0.02;
    add(
      ring((a, y) => tor(a, y, e + Math.sin(a * 3 + y * 95) * 0.0035), 0.955, 1.055, 44, 8, {
        th: 0.005,
        tint: (u, v) => 0.8 + 0.22 * Math.sin(u * TAU * 3 + v * 9.5),
      }),
      cloth,
      mW,
      1,
    );
    add(
      sheet(
        5,
        12,
        (u, v) => {
          const y = lerp(0.52, 0.99, v),
            k = (0.99 - y) / 0.35,
            p = tor(-0.62 + (u - 0.5) * 0.34 * lerp(1.25, 0.7, v), 0.94, 0.034),
            fl = 1 + k * 0.27;
          return [p[0] * fl, y + (u - 0.5) * 0.04 * (1 - v), p[2] * fl * lerp(1, 1.12, k) + Math.sin(u * 7) * 0.005];
        },
        { th: 0.004, tint: (u, v) => (0.82 + 0.2 * Math.sin(u * 9)) * lerp(0.75, 1, v) },
      ),
      cloth,
      mW,
      skirtW,
    );
  }

  // ---- belts, pouch and scabbard ----
  if (o.mantle && arm === 'robe') mantle();
  else if (!padded && arm !== 'none' && !o.bones) yoke();
  if (o.apron) apron();
  if (o.holy && arm !== 'chain' && !tabard) pendant();
  const bo =
    tabard && arm !== 'chain'
      ? plate
        ? 0.068
        : 0.058
      : o.garb === 'fighter' && !plate && arm !== 'chain'
        ? 0.036
        : plate
          ? 0.038
          : arm === 'chain'
            ? 0.041
            : arm === 'cloth'
              ? 0.018
              : arm === 'robe' || arm === 'gown'
                ? 0.026
                : 0.03;
  if (arm === 'robe') rope();
  else if (arm !== 'gown' && arm !== 'none') {
    add(
      ring((a, y) => tor(a, y, bo), 0.966, 1.004, 40, 2, { th: 0.007, tint: (u, v) => (v > 0.3 && v < 0.7 ? 1.1 : 0.75) }),
      LEATH,
      mL,
      1,
    );
    const p = tor(0, 0.985, bo + 0.007);
    add(buckle(), BRASS, mB, 1, mat(...p, 0, 0, 0, 1.55));
    add(
      sheet(
        2,
        6,
        (u, v) => {
          const y = lerp(0.86, 0.975, v);
          return [0.028 + (u - 0.5) * 0.024 + (1 - v) * 0.006, y, p[2] - 0.002 + (1 - v) * 0.014];
        },
        { th: 0.005 },
      ),
      LEATH,
      mL,
      skirtW,
    );
  }
  const isSword = ['longsword', 'broadsword', 'shortsword', 'scimitar'].includes(o.wpn),
    hip = (a, y, e) => tor(a, y, bo + e);
  function rope() {
    const c = o.rope || (o.garb === 'mage' ? '#5c5240' : '#8a7752'),
      m = [0, 0.85, 0, 14];
    for (const d of [0, 0.017])
      add(
        tube(
          Array.from({ length: 40 }, (_, i) => tor((i / 40) * TAU, 0.985 + d + Math.sin(i) * 0.001, bo)),
          0.0085,
          6,
          {
            closed: true,
            tint: t => 0.75 + 0.3 * Math.sin(t * 250) ** 2,
          },
        ),
        c,
        m,
        1,
      );
    for (const [x, L] of [
      [0.045, 0.36],
      [0.068, 0.29],
    ]) {
      const z = y => SK(x * 5, y, 0.014)[2];
      add(
        tube(
          Array.from({ length: 9 }, (_, i) => {
            const y = 0.99 - (i / 8) * L;
            return [x + Math.sin(i) * 0.003, y, y > 0.98 ? tor(0.3, 0.985, bo + 0.006)[2] : z(y)];
          }),
          t => (t > 0.9 ? 0.013 : 0.0072),
          6,
          { tint: t => 0.75 + 0.3 * Math.sin(t * 60) ** 2 },
        ),
        c,
        m,
        robeW,
      );
    }
  }
  function tome() {
    const p = hip(1.2, 0.9, 0.05),
      M = mat(p[0] + 0.012, p[1] - 0.035, p[2], 0.08, 1.2, 0.06);
    add(rbox(0.12, 3), '#4a1f1a', mL, 1, M.clone().multiply(mat(0, 0, 0, 0, 0, 0, 0.125, 0.165, 0.045)));
    add(rbox(0.1, 3), '#b9a985', mW, 1, M.clone().multiply(mat(0.004, 0, 0, 0, 0, 0, 0.125, 0.152, 0.034)));
    for (const y of [-0.06, 0.06])
      for (const x of [-0.045, 0.045])
        add(
          once('stud', () => new THREE.SphereGeometry(1, 6, 4)),
          BRASS,
          mB,
          1,
          M.clone().multiply(mat(x, y, 0.022, 0, 0, 0, 0.008)),
        );
    add(
      tube(
        [
          [-0.015, 0.08, 0],
          [-0.012, 0.14, -0.02],
          [0.012, 0.14, -0.02],
          [0.015, 0.08, 0],
        ],
        0.006,
        5,
      ),
      LEATH,
      mL,
      1,
      M,
    );
    const q = hip(-1.25, 0.92, 0.045);
    add(
      sheet(
        12,
        8,
        (u, v) => {
          const a = u * TAU;
          return [Math.sin(a) * 0.024, (v - 0.5) * 0.24, Math.cos(a) * 0.024];
        },
        { wrap: true },
      ),
      '#5a3d26',
      mL,
      1,
      mat(q[0], q[1] - 0.05, q[2], 0.25, 0, 0.12),
    );
    for (const y of [-0.115, 0.115])
      add(rbox(0.3, 3), BRASS, mB, 1, mat(q[0], q[1] - 0.05, q[2], 0.25, 0, 0.12).multiply(mat(0, y, 0, 0, 0, 0, 0.056, 0.022, 0.056)));
    for (let i = 0; i < 2; i++) {
      const e = hip(-0.62 + i * 0.3, 0.94, 0.035);
      add(rbox(0.45, 5), i ? '#5a1c2c' : '#1f4a4a', [0, 0.12, 0.25, 0], 1, mat(e[0], e[1], e[2], 0, 0, 0, 0.032, 0.048, 0.032));
      add(rbox(0.3, 3), '#8a7250', mWood, 1, mat(e[0], e[1] + 0.03, e[2], 0, 0, 0, 0.014, 0.022, 0.014));
    }
  }
  if (o.book) tome();
  else if (!o.noGear) {
    const p = hip(-1.05, 0.945, 0.022);
    add(rbox(0.25, 5), '#523722', mL, 1, mat(p[0], p[1] - 0.012, p[2], 0, -1.0, 0, 0.085, 0.09, 0.046));
    add(rbox(0.3, 4), '#5e4029', mL, 1, mat(p[0] - 0.004, p[1] + 0.014, p[2] + 0.005, 0.12, -1.0, 0, 0.09, 0.05, 0.05));
    stud([p[0] - 0.024, p[1] - 0.004, p[2] + 0.024], BRASS, 1, 0.007);
  }
  if (isSword) {
    const L = {
        longsword: 0.82,
        broadsword: 0.78,
        shortsword: 0.55,
        scimitar: 0.8,
      }[o.wpn],
      q = hip(1.42, 0.95, 0.03),
      M = mat(q[0] + 0.012, q[1] + 0.015, q[2] + 0.03, 0.72, 0, 0.1);
    add(
      ring((a, y) => tor(a, y - Math.sin(a) * 0.034 - 0.012, bo + 0.006), 0.955, 0.981, 40, 1, { th: 0.006 }),
      DLEA,
      mL,
      1,
    );
    const sc = (h, e) => (u, v) => {
      const a = u * TAU,
        y = -h[0] - v * (h[1] - h[0]),
        t = -y / L,
        k = (1 - t * 0.32) * (t > 0.97 ? 0.6 : 1);
      return [Math.sin(a) * (0.0125 + e), y, Math.cos(a) * (0.031 * k + e)];
    };
    add(sheet(10, 10, sc([0, L], 0), { wrap: true, c: [0, null, 0] }), '#2b1d15', mL, 1, M);
    add(sheet(10, 3, sc([-0.004, 0.05], 0.003), { wrap: true, th: 0.004 }), o.wplus ? BRASS : IRON, o.wplus ? mB : mI, 1, M);
    add(sheet(10, 4, sc([L - 0.1, L + 0.012], 0.0025), { wrap: true, th: 0.004 }), o.wplus ? BRASS : IRON, o.wplus ? mB : mI, 1, M);
    add(sheet(10, 1, sc([0.2, 0.222], 0.003), { wrap: true, th: 0.003 }), BRASS, mB, 1, M);
  } else if (!o.noGear && !o.book) {
    const p = hip(1.25, 0.94, 0.016),
      M = mat(p[0], p[1], p[2], 0.12, 1.2, 0);
    add(
      sheet(
        8,
        6,
        (u, v) => {
          const a = u * TAU,
            y = -v * 0.2,
            k = 1 - v * 0.65;
          return [Math.sin(a) * 0.017 * k, y, Math.cos(a) * 0.008];
        },
        { wrap: true },
      ),
      '#2b1d15',
      mL,
      1,
      M,
    );
    add(rbox(0.3, 3), '#5a4028', mWood, 1, M.clone().multiply(mat(0, 0.045, 0, 0, 0, 0, 0.021, 0.09, 0.019)));
    add(rbox(0.3, 3), IRON, mI, 1, M.clone().multiply(mat(0, 0.003, 0, 0, 0, 0, 0.055, 0.012, 0.018)));
  }

  // ---- head and helmet ----
  const HS = [].concat(o.headS || 1),
    hs = HS[0] * (fem ? 0.97 : 1),
    HM = mat(0, 1.58, 0.01).multiply(mat(0, 0, 0, 0, 0, 0, hs, HS.at(-1) * (fem ? 0.97 : 1), hs)),
    hat = o.garb === 'mage' && !o.helm && !o.bare,
    neckW = (x, y, z) =>
      y > 1.55 ? [4, 5, clamp((y - 1.545 + Math.max(0, z) * 0.55) / 0.05, 0, 1)] : [3, 4, clamp((y - 1.46) / 0.07, 0, 1)];
  const H = (q, c, mr, bone, m) =>
    b.add(
      q,
      m ? HM.clone().multiply(m) : HM,
      c,
      mr,
      bone === 'neck' ? neckW : bone === 'nape' ? (x, y) => [3, 5, clamp((y - 1.42) / 0.2, 0, 1)] : bone || 5,
    );
  if (o.void) {
    const S = new THREE.SphereGeometry(1, 12, 9);
    H(S, '#010102', [0, 1, 0, 0], 5, mat(0, 0.11, -0.01, 0, 0, 0, 0.066, 0.1, 0.07));
    for (const s of [-1, 1]) H(S, o.eye, [0, 0.4, 5, 0], 5, mat(s * 0.026, 0.118, 0.062, 0, 0, s * 0.35, 0.0105, 0.0055, 0.006));
  } else if (o.bones) bones(b, H, o);
  else if (o.ghoul) ghoulHead(H, skin);
  else
    head(H, {
      ...o,
      skin,
      seed: (Math.abs(seed) % 9973) + 1,
      hairOn: !o.helm && !o.bald && !o.hood && !o.kerchief,
      boy: o.child && !fem,
      ears: ['elf', 'halfelf', 'gnome', 'halfling'].includes(o.race) && (!o.helm || o.helm === 'cap'),
      tail: (fem || o.mane) && !o.kerchief && !o.hood && !(o.helm && o.hairdo === 'bun'),
      style: hat ? 'hat' : o.tonsure ? 'tonsure' : o.long ? 'long' : 0,
    });
  if (o.kerchief)
    H(
      once('scarf', () => {
        const f = (x, y, z) => {
          let d = ell(x, y, z, 0, 0.152, -0.018, 0.086, 0.099, 0.108);
          d = smin(d, ell(x, y, z, 0, 0.075, -0.085, 0.055, 0.05, 0.035), 0.04);
          d += Math.sin(x * 60 + y * 30) * 0.0012;
          d = smax(d, -(d + 0.024), 0.003);
          d = smax(d, z - 0.012 - (y - 0.1) * 0.85, 0.006);
          d = smax(d, 0.042 - y + Math.max(0, z) * 0.4, 0.006);
          return smin(
            d,
            smin(
              cap(x, y, z, -0.012, 0.062, -0.125, -0.03, 0.01, -0.13, 0.014, 0.007),
              cap(x, y, z, 0.012, 0.062, -0.125, 0.026, 0, -0.128, 0.014, 0.006),
              0.01,
            ),
            0.01,
          );
        };
        return sculpt(f, lines(-0.11, [0.11, 0.0085]), lines(-0.03, [0.27, 0.0085]), lines(-0.16, [0.12, 0.0085]));
      }),
      o.kerchief,
      mW,
    );
  if (o.hood) H(hoodUp(), cloth, mW, (x, y) => [3, 5, clamp((y - 1.5) / 0.08, 0, 1)]);
  if (o.helm) helmet();
  if (hat) wizardHat();
  /** A tall felt hat with a broad brim. Years of weather have bent the point backwards. */
  function wizardHat() {
    const c = shade(cloth, 0.64),
      n = 30,
      C = [[0, 0.178, -0.012]],
      A = [],
      tilt = t => -0.1 + t * 0.35 + smooth(clamp((t - 0.42) / 0.45, 0, 1)) * 1.05;
    for (let i = 0; i <= n; i++) {
      const p = tilt(i / n);
      A.push(p);
      const q = C[i];
      C.push([q[0] + Math.sin(i * 0.3) * 0.0009, q[1] + (Math.cos(p) * 0.4) / n, q[2] - (Math.sin(p) * 0.4) / n]);
    }
    const rad = t =>
        (1 - t) ** 0.86 * (1 + 0.1 * Math.sin(t * 27 + 0.6) * smooth(clamp((t - 0.16) / 0.2, 0, 1))) + 0.02 * (1 - t) + 0.035 * t,
      P = (a, t, e = 0) => {
        const i = Math.min(n, Math.round(t * n)),
          p = A[i],
          q = C[i],
          R = rad(t) * (1 + 0.03 * Math.sin(a * 3 + t * 11)),
          x = 0.101 * R + e,
          z = 0.12 * R + e;
        return [q[0] + Math.sin(a) * x, q[1] + Math.sin(p) * Math.cos(a) * z, q[2] + Math.cos(p) * Math.cos(a) * z];
      };
    H(
      sheet(40, n, (u, v) => P(u * TAU, v), {
        wrap: true,
        th: 0.004,
        tint: (u, v) => 0.84 + 0.2 * Math.sin(v * 27 + 0.6 + Math.sin(u * TAU) * 0.8),
      }),
      c,
      mW,
    );
    const brim = (u, v) => {
      const a = u * TAU,
        p = P(a, 0, -0.003),
        k = v * (0.122 + 0.012 * Math.sin(a * 2 + 1)),
        s = Math.sin(a),
        q = Math.cos(a);
      return [
        p[0] + s * k,
        p[1] - 0.004 + Math.sin(v * 2.2) * 0.008 - v * v * (0.03 + 0.02 * s * s) + Math.sin(a * 3 + 0.8) * 0.012 * v * v,
        p[2] + q * k,
      ];
    };
    H(
      sheet(56, 8, brim, {
        wrap: true,
        th: 0.006,
        both: true,
        c: [0, -9, 0],
        inner: 0.55,
        tint: (u, v) => 0.82 + 0.16 * v + 0.05 * Math.sin(u * 40),
      }),
      c,
      mW,
    );
    H(
      tube(
        Array.from({ length: 56 }, (_, i) => brim(i / 56, 1)),
        0.0052,
        6,
        { closed: true },
      ),
      shade(cloth, 0.55),
      mW,
    );
    H(
      sheet(
        40,
        3,
        (u, v) => {
          const p = P(u * TAU, v * 0.075, 0.003);
          return p;
        },
        { wrap: true, th: 0.003 },
      ),
      LEATH,
      mL,
    );
    const q = P(0.5, 0.04, 0.007);
    H(buckle(), BRASS, mB, 5, mat(q[0], q[1], q[2], -0.1, 0.5, 0, 1.15));
  }
  function helmet() {
    const lea = o.helm === 'cap',
      great = o.helm === 'greathelm',
      col = lea ? '#4f3522' : STEEL,
      m = lea ? mL : mS,
      tr = o.plus || great ? BRASS : DARK,
      tm = o.plus || great ? mB : mI;
    const dome = (a, t, e = 0) => {
      const q = (t * PI) / 2,
        k = Math.cos(q) ** 0.82;
      return [Math.sin(a) * (0.0885 + e) * k, 0.148 + Math.sin(q) * (0.118 + e), -0.009 + Math.cos(a) * (0.107 + e) * k];
    };
    if (!great) {
      H(
        sheet(
          32,
          12,
          (u, v) => dome(u * TAU, v, lea ? g(Math.sin(u * TAU * 2), 0.1) * 0.002 : g(Math.sin(u * TAU), 0.13) * 0.005 * Math.min(1, v * 4)),
          {
            wrap: true,
            th: 0.005,
            c: [0, 0.12, 0],
            tint: (u, v) => 0.9 + v * 0.1,
          },
        ),
        col,
        m,
      );
      H(
        sheet(
          32,
          2,
          (u, v) => {
            const a = u * TAU,
              p = dome(a, 0, 0.0045);
            return [p[0], 0.136 + v * 0.026 + g(Math.sin(a / 2), 0.3) * 0.006, p[2]];
          },
          { wrap: true, th: 0.005 },
        ),
        lea ? DLEA : tr,
        lea ? mL : tm,
      );
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU + 0.22,
          p = dome(a, 0, 0.009);
        H(
          once('stud', () => new THREE.SphereGeometry(1, 6, 4)),
          lea ? BRASS : STEEL,
          mB,
          5,
          mat(p[0], 0.149 + g(Math.sin(a / 2), 0.3) * 0.006, p[2], 0, 0, 0, 0.005),
        );
      }
      if (lea)
        for (const s of [-1, 1])
          H(
            sheet(
              6,
              6,
              (u, v) => {
                const a = s * lerp(1.05, 2.0, u),
                  p = dome(a, 0, 0.002),
                  k = 1 - v;
                return [p[0] * (1 - k * 0.1), 0.142 - k * (0.085 - Math.abs(u - 0.5) * 0.05), p[2]];
              },
              { th: 0.005 },
            ),
            '#3f2a1b',
            mL,
          );
      else {
        // nose guard, cheek plates and a curtain of mail
        H(
          sheet(
            4,
            8,
            (u, v) => {
              const y = lerp(0.074, 0.16, v),
                x = (u - 0.5) * lerp(0.026, 0.02, v);
              return [x, y, 0.107 + (1 - v) * 0.0135 - Math.abs(x) * 0.35];
            },
            { th: 0.005 },
          ),
          tr,
          tm,
        );
        for (const s of [-1, 1]) {
          H(
            sheet(
              8,
              9,
              (u, v) => {
                const y = lerp(0.018, 0.142, v),
                  a = s * lerp(1.0 - g(y - 0.1, 0.024) * -0.32 - (y < 0.07 ? (0.07 - y) * 4.2 : 0), 1.85, u),
                  k = 1 - (1 - v) * 0.14;
                return [Math.sin(a) * 0.0925 * k, y, -0.006 + Math.cos(a) * 0.106 * k];
              },
              { th: 0.004 },
            ),
            STEEL,
            mS,
          );
        }
        b.add(
          sheet(
            30,
            12,
            (u, v) => {
              const a = lerp(0.62, TAU - 0.62, u),
                y = 1.73 - (1 - v) * 0.29,
                k = clamp((1.6 - y) / 0.15, 0, 1),
                w1 = lerp(0.093, 0.155, smooth(k)) * hs,
                d = lerp(0.106, 0.135, smooth(k)) * hs;
              return [
                Math.sin(a) * w1 * (1 + Math.sin(a * 9) * 0.03 * k),
                y + (a < 1.2 || a > TAU - 1.2 ? 0.0 : 0),
                0.004 - k * 0.018 + Math.cos(a) * d,
              ];
            },
            { th: 0.003, tint: (u, v) => 0.75 + 0.3 * Math.sin(u * TAU * 8) ** 2 },
          ),
          null,
          MAILC,
          mM,
          (x, y) => (y > 1.6 ? [5, 5, 0] : [3, 5, clamp((y - 1.46) / 0.14, 0, 1)]),
        );
      }
    } else {
      const K = [
          [-0.052, 0.088, 0.112, 0.004],
          [0.03, 0.094, 0.12, 0.004],
          [0.12, 0.096, 0.118, 0],
          [0.2, 0.088, 0.106, -0.006],
          [0.245, 0.062, 0.076, -0.01],
          [0.268, 0.012, 0.014, -0.01],
        ],
        P = (a, y, e = 0) => {
          const [rx, rz, cz] = curve(K, y),
            kl = g(Math.sin(a / 2), 0.11) * (y < 0.2 ? 1 : 0);
          return [Math.sin(a) * (rx + e), y, cz + Math.cos(a) * (rz + e) + kl * 0.013];
        };
      H(
        sheet(
          36,
          18,
          (u, v) => {
            const y = lerp(-0.052, 0.268, v),
              a = u * TAU;
            return P(a, y - (v < 0.02 ? g(Math.sin(a / 2), 0.5) * 0.018 : 0));
          },
          { wrap: true, th: 0.005, c: [0, 0.1, 0], tint: (u, v) => 0.82 + 0.22 * Math.sin(v * 3) },
        ),
        STEEL,
        mS,
      );
      for (const s of [-1, 1]) {
        const S = Array.from({ length: 9 }, (_, i) => P(s * lerp(0.13, 0.8, i / 8), 0.1195, 0.0015));
        H(
          tube(S, t => 0.0062 * Math.sin(clamp(t * 0.9 + 0.08, 0, 1) * PI) ** 0.4, 6, { flat: 0.9, up: () => [0, 1, 0] }),
          '#030303',
          [0, 1, 0, 0],
        );
        for (const d of [-0.0092, 0.0092])
          H(
            tube(
              S.map(p => [p[0] * 1.012, p[1] + d, p[2] + 0.002]),
              0.0036,
              6,
            ),
            tr,
            tm,
          );
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < 4; i++)
            H(
              once('hole', () => new THREE.SphereGeometry(1, 6, 4)),
              '#030303',
              [0, 1, 0, 0],
              5,
              mat(...P(s * (0.24 + i * 0.125), 0.072 - j * 0.02, 0.0004), 0, 0, 0, 0.0038),
            );
      }
      H(
        tube(
          Array.from({ length: 12 }, (_, i) => P(0, lerp(-0.045, 0.205, i / 11), 0.002)),
          0.0085,
          6,
          { flat: 0.5, up: () => [0, 0, 1] },
        ),
        tr,
        tm,
      );
      H(
        tube(
          Array.from({ length: 36 }, (_, i) => P((i / 36) * TAU, 0.205, 0.002)),
          0.0058,
          6,
          { closed: true },
        ),
        tr,
        tm,
      );
      H(
        tube(
          Array.from({ length: 36 }, (_, i) => {
            const a = (i / 36) * TAU;
            return P(a, -0.05 - g(Math.sin(a / 2), 0.5) * 0.018 + 0.0001);
          }),
          0.0055,
          6,
          { closed: true },
        ),
        tr,
        tm,
      );
    }
  }

  // ---- cloak with a fur mantle ----
  if (o.cloak) cloak();
  else if (o.fur && o.garb === 'fighter' && padded && !plate && arm !== 'chain') furs();
  function cloak() {
    const at = (u, v) => {
      const q = (u - 0.5) * 2,
        a = q * lerp(1.72, 1.28, smooth(v)),
        rag = v > 0.97 ? Math.abs(Math.sin(u * 47)) * 0.03 + Math.abs(Math.sin(u * 19 + 1)) * 0.03 : 0,
        y = 1.512 - v * 1.3 + rag - Math.abs(q) ** 3 * 0.035 * (1 - v),
        sh = lerp(0.0, 1, smooth(clamp(v / 0.13, 0, 1))),
        rx = lerp(0.12, 0.262 * tw + sx, sh) * (1 + v * 0.3),
        rz = lerp(0.1, 0.165, sh) + v * 0.1,
        f = Math.sin(q * 15 + Math.sin(v * 3) * 0.6) * 0.021 * smooth(clamp(v * 1.7 - 0.1, 0, 1));
      return [Math.sin(a) * (rx + f), y, -0.012 - Math.cos(a) * (rz + f) - v * 0.035];
    };
    const cw = (x, y) =>
      y > 1.36
        ? [3, 18, clamp((1.44 - y) / 0.08, 0, 1)]
        : y > 0.95
          ? [18, 19, clamp((1.3 - y) / 0.3, 0, 1)]
          : [19, 20, clamp((0.92 - y) / 0.3, 0, 1)];
    add(
      sheet(46, 18, at, {
        th: 0.005,
        c: [0, null, 0.1],
        inner: 0.5,
        tint: (u, v) =>
          (0.72 + 0.34 * Math.sin((u - 0.5) * 30 + Math.sin(v * 3) * 0.6 + 0.9)) * lerp(1, 0.6, smooth(clamp((v - 0.8) / 0.2, 0, 1))),
      }),
      o.cloak,
      mW,
      cw,
    );
    if (o.cowl) {
      if (!o.hood && !(o.mantle && arm === 'robe')) add(hoodDown(), o.cloak, mW, 3, mat(0, 0, 0, 0, 0, 0, 1 + (tw - 1) * 0.5, 1, 1));
      return;
    }
    furs();
  }
  function furs() {
    const F = [];
    for (let j = 4; j >= 0; j--)
      for (let i = 0; i < 34; i++) {
        const a = PI + ((i + (j % 2) * 0.5) / 33 - 0.5) * 3.9,
          k = j / 4,
          rx = lerp(0.095, 0.222 * tw + sx, k),
          rz = lerp(0.085, 0.142, k),
          y = 1.53 - k * 0.068 + Math.cos(a) * -0.004,
          p = [Math.sin(a) * rx, y, -0.012 + Math.cos(a) * rz],
          l = 0.055 + r() * 0.03,
          sw = (r() - 0.5) * 0.03,
          sh = 0.65 + r() * 0.6;
        F.push(
          tube(
            [
              p,
              [p[0] + Math.sin(a) * l * 0.42 + sw * 0.4, y - 0.004, p[2] + Math.cos(a) * l * 0.42],
              [p[0] + Math.sin(a) * l * 0.55 + sw, y - l * 0.85, p[2] + Math.cos(a) * l * 0.55],
            ],
            t => 0.019 * (1 - t ** 1.6 * 0.95),
            5,
            {
              flat: 0.5,
              up: () => [Math.sin(a), 0.6, Math.cos(a)],
              tint: t => sh * lerp(0.55, 1.2, t),
            },
          ),
        );
      }
    add(merge(F), o.fur || '#40362e', mFur, 3);
    const q = tor(0, 1.43, 0.056);
    for (const s of [-1, 1]) {
      const e = [s * 0.092, 1.462, tor(s * 0.75, 1.45, 0.06)[2]];
      add(
        sheet(
          8,
          2,
          (u, v) => {
            const a = u * TAU;
            return [e[0] + Math.sin(a) * 0.021 * (1 - v * 0.4), e[1] + Math.cos(a) * 0.021 * (1 - v * 0.4), e[2] + v * 0.006];
          },
          { wrap: true, th: 0.004, c: [e[0], e[1], e[2] - 0.1] },
        ),
        BRASS,
        mB,
        3,
      );
    }
    roll(
      Array.from({ length: 9 }, (_, i) => {
        const t = i / 8 - 0.5;
        return [t * 0.175, 1.462 - (0.25 - t * t) * 0.1, q[2] - 0.002 - t * t * 0.06];
      }),
      0.0042,
      BRASS,
      mB,
      3,
    );
  }

  // ---- what they carry ----
  const W = { plus: o.wplus, glow: o.wglow, fine: 1 };
  if (o.wpn) {
    const bow = drawn(o.wpn);
    if (bow) {
      kit.weapon(b, o.wpn, mat(0.25 + sx, 0.875, 0.045, PI / 2), 11, W);
      if (o.garb !== 'ranger') quiver();
    } else if (o.wpn === 'staff') staff();
    else if (o.wpn === 'mace') mace();
    else if (SW[o.wpn]) sword(o.wpn, mat(-0.25 - sx, 0.875, 0.04, PI / 2), 8, W);
    else kit.weapon(b, o.wpn, mat(-0.25 - sx, 0.875, 0.04, PI / 2), 8, W);
  }
  if (o.off)
    SW[o.off]
      ? sword(o.off, mat(0.25 + sx, 0.875, 0.04, PI / 2), 11, { plus: o.oplus, glow: o.oglow })
      : kit.weapon(b, o.off, mat(0.25 + sx, 0.875, 0.04, PI / 2), 11, { plus: o.oplus, glow: o.oglow });
  if (o.circlet) {
    const ringAt = (a, up = 0) => [Math.sin(a) * 0.0905, 0.17 + up + Math.cos(a) * 0.01, -0.012 + Math.cos(a) * 0.108];
    H(
      tube(
        Array.from({ length: 30 }, (_, i) => ringAt((i / 30) * TAU)),
        0.0055,
        6,
        { closed: true, flat: 0.6 },
      ),
      '#d8c070',
      mB,
    );
    const q = ringAt(0, 0.002);
    H(
      once('gemdrop', () => new THREE.SphereGeometry(1, 8, 6)),
      '#8ab0ff',
      [0.1, 0.1, 0.6, 0],
      5,
      mat(q[0], q[1], q[2] + 0.004, 0, 0, 0, 0.011, 0.014, 0.007),
    );
  }
  if (o.crown) {
    for (let i = 0; i < 1; i++)
      H(
        tube(
          Array.from({ length: 30 }, (_, i) => {
            const a = (i / 30) * TAU;
            return [Math.sin(a) * 0.0905, 0.178 + Math.cos(a) * 0.012, -0.012 + Math.cos(a) * 0.108];
          }),
          0.0095,
          6,
          { closed: true, flat: 0.5 },
        ),
        '#8a7a50',
        [0.85, 0.5, 0, 11],
      );
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU,
        h = i % 2 ? 0.035 : 0.062,
        p = [Math.sin(a) * 0.0905, 0.18 + Math.cos(a) * 0.012, -0.012 + Math.cos(a) * 0.108];
      H(
        tube([p, [p[0] * 1.07, p[1] + h * 0.6, p[2] * 1.05], [p[0] * 1.04, p[1] + h, p[2] * 1.03]], t => 0.0088 * (1 - t * 0.85), 5),
        '#8a7a50',
        [0.85, 0.5, 0, 11],
      );
    }
  }
  if (o.garb === 'ranger') {
    quiver();
    if (o.cloak) leaf();
  }
  if (o.shield) shield();
  if (o.knives) knives();
  function leaf() {
    const z = tor(0, 1.44, 0.07)[2];
    for (const s of [-1, 1])
      add(
        sheet(
          4,
          8,
          (u, v) => {
            const w = Math.sin(v * PI) ** 0.8 * 0.017 * u;
            return [s * w + Math.sin(v * 3) * 0.003, 1.405 + v * 0.066, z + 0.004 - u * 0.005];
          },
          { th: 0.003, c: [0, 1.43, 0] },
        ),
        '#8f9a86',
        mB,
        3,
      );
  }
  function knives() {
    const e = arm === 'cloth' || arm === 'robe' ? 0.02 : 0.046;
    for (let i = 0; i < 4; i++) {
      const a = -0.62 + i * 0.3,
        y = 1.36 - i * 0.055,
        p = tor(a, y, e + (e > 0.03 ? g(y - 1.3, 0.115) * 0.02 : 0)),
        M = mat(...p, 0.1, a, -0.5);
      add(
        sheet(
          6,
          4,
          (u, v) => {
            const q = u * TAU,
              k = 1 - v * 0.5;
            return [Math.sin(q) * 0.0125 * k, -v * 0.085, Math.cos(q) * 0.006];
          },
          { wrap: true },
        ),
        DLEA,
        mL,
        3,
        M,
      );
      add(rbox(0.3, 3), IRON, mI, 3, M.clone().multiply(mat(0, 0.003, 0, 0, 0, 0, 0.032, 0.008, 0.013)));
      add(rbox(0.35, 3), '#4a3020', mL, 3, M.clone().multiply(mat(0, 0.03, 0, 0, 0, 0, 0.0135, 0.05, 0.0125)));
    }
  }
  function staff() {
    const M = mat(-0.25 - sx, 0.875, 0.04, PI / 2),
      D = (x, c, mr) => b.add(x, M, c, mr, 8),
      kn = t => 0.0185 + Math.sin(t * 31) * 0.0022 + g(t - 0.93, 0.05) * 0.006,
      P = Array.from({ length: 26 }, (_, i) => {
        const t = i / 25;
        return [Math.sin(t * 9) * 0.007, lerp(-0.9, 1.04, t), Math.cos(t * 7) * 0.006];
      });
    D(tube(P, kn, 8, { tint: t => 0.7 + 0.35 * Math.sin(t * 60) ** 2 }), '#4a3322', mWood);
    D(
      tube(
        [
          [0, -0.92, 0.004],
          [0, -0.84, 0.005],
        ],
        0.025,
        8,
      ),
      IRON,
      mI,
    );
    for (const y of [0.86, 0.98])
      D(
        tube(
          Array.from({ length: 14 }, (_, i) => [Math.sin((i / 14) * TAU) * 0.022, y, Math.cos((i / 14) * TAU) * 0.022]),
          0.005,
          5,
          { closed: true },
        ),
        BRASS,
        mB,
      );
    D(
      sheet(
        10,
        14,
        (u, v) => {
          const a = u * TAU,
            R = 0.0205 + Math.abs(Math.sin(v * 24 + u * 3)) * 0.002;
          return [Math.sin(a) * R, lerp(-0.09, 0.1, v), Math.cos(a) * R];
        },
        { wrap: true },
      ),
      LEATH,
      mL,
    );
    if (o.orb) {
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2 + 0.4,
          c = Math.cos(a),
          s = Math.sin(a);
        D(
          tube(
            Array.from({ length: 9 }, (_, k) => {
              const t = k / 8,
                R = 0.014 + Math.sin(t * PI * 0.92) * 0.058;
              return [c * R, 1.01 + t * 0.2, s * R];
            }),
            t => 0.0125 * (1 - t * 0.8),
            6,
          ),
          '#4a3322',
          mWood,
        );
      }
      const q = [],
        ix = [];
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU,
            R = [0.004, 0.033, 0.03, 0.003][j],
            y = [1.035, 1.085, 1.135, 1.185][j];
          q.push(Math.cos(a) * R, y, Math.sin(a) * R);
        }
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 6; i++) {
          const a = j * 6 + i,
            d = j * 6 + ((i + 1) % 6);
          ix.push(a, a + 6, d, d, a + 6, d + 6);
        }
      const G = new THREE.BufferGeometry();
      G.setAttribute('position', new THREE.Float32BufferAttribute(q, 3));
      G.setIndex(ix);
      const N = G.toNonIndexed();
      N.computeVertexNormals();
      D(N, o.orb, [0, 0.15, 2.4, 0]);
    } else
      D(
        tube(
          [
            [0, 1.0, 0],
            [0, 1.07, 0],
          ],
          0.027,
          8,
        ),
        IRON,
        mI,
      );
  }
  function mace() {
    const M = mat(-0.25 - sx, 0.875, 0.04, PI / 2),
      D = (x, c, mr, m) => b.add(x, m ? M.clone().multiply(m) : M, c, mr, 8),
      c = o.wglow || (o.wplus ? '#b9c6d8' : STEEL),
      m = o.wglow ? [0.6, 0.3, 1.4, 0] : mS;
    D(
      tube(
        [
          [0, -0.1, 0],
          [0, 0.2, 0],
          [0, 0.5, 0],
        ],
        0.0125,
        8,
      ),
      IRON,
      mI,
    );
    D(
      sheet(
        10,
        14,
        (u, v) => {
          const a = u * TAU,
            R = 0.0165 + Math.abs(Math.sin(v * 24 + u * 3)) * 0.0018;
          return [Math.sin(a) * R, lerp(-0.09, 0.1, v), Math.cos(a) * R];
        },
        { wrap: true },
      ),
      LEATH,
      mL,
    );
    for (const y of [-0.1, 0.112]) D(rbox(0.4, 4), o.wplus ? BRASS : IRON, mI, mat(0, y, 0, 0, 0, 0, 0.046, 0.022, 0.046));
    D(rbox(0.45, 5), c, m, mat(0, 0.53, 0, 0, 0, 0, 0.06, 0.15, 0.06));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      D(
        sheet(
          1,
          8,
          (u, v) => {
            const R = 0.02 + u * (0.018 + Math.sin(Math.min(1, v * 1.15) * PI * 0.93) * 0.03);
            return [Math.cos(a) * R, 0.455 + v * 0.15, Math.sin(a) * R];
          },
          { th: 0.009, c: [Math.cos(a + 1) * 0.1, 0.53, Math.sin(a + 1) * 0.1] },
        ),
        c,
        m,
      );
    }
    D(rbox(0.45, 4), c, m, mat(0, 0.625, 0, 0, 0, 0, 0.03, 0.045, 0.03));
  }
  function sword(k, M, bone, q) {
    const [L, hw, grip, gd] = SW[k],
      bl = q.glow || (q.plus ? '#b9c6d8' : '#9ba0a8'),
      mr = q.glow ? [0.6, 0.3, 1.6, 0] : [1, 0.27, 0, 11],
      y0 = grip * 0.5 + 0.022,
      tr = q.plus ? BRASS : '#6a6d73',
      tm = q.plus ? mB : mS,
      D = (x, m) => b.add(x, M, m[0], m[1], bone);
    const X = [-1, -0.42, -0.2, 0, 0.2, 0.42, 1],
      Z = [0, 0.0062, 0.0052, 0.0036, 0.0052, 0.0062, 0];
    for (const s of [-1, 1])
      D(
        sheet(
          6,
          14,
          (u, v) => {
            const i = Math.round(u * 6),
              t = v,
              tip = clamp((1 - t) / 0.13, 0, 1),
              k2 = (1 - t * 0.22) * (t > 0.87 ? Math.sin((tip * PI) / 2) ** 0.8 : 1),
              fu = t < 0.7 ? 1 : 0;
            return [X[i] * hw * k2, y0 + t * L, s * (fu ? Z[i] : 0.0062 * (1 - Math.abs(X[i]))) * (1 - t * 0.35)];
          },
          { c: [0, null, -s] },
        ),
        [bl, mr],
      );
    D(
      tube(
        Array.from({ length: 11 }, (_, i) => {
          const t = (i / 10) * 2 - 1;
          return [t * gd * 0.5, y0 - 0.004 + t * t * (k === 'broadsword' ? 0 : 0.02), 0];
        }),
        t => 0.0095 + Math.abs(t * 2 - 1) ** 3 * 0.0055,
        8,
      ),
      [tr, tm],
    );
    D(rbox(0.3, 3).applyMatrix4(mat(0, y0 - 0.002, 0, 0, 0, 0, 0.04, 0.026, 0.03)), [tr, tm]);
    D(
      sheet(
        10,
        22,
        (u, v) => {
          const a = u * TAU,
            y = lerp(-grip * 0.5, y0 - 0.01, v),
            rr = 0.0145 + Math.sin(v * PI) * 0.003 + Math.abs(Math.sin(v * 30 + u * 3.14)) * 0.0016;
          return [Math.sin(a) * rr, y, Math.cos(a) * rr];
        },
        { wrap: true },
      ),
      ['#3a2519', mL],
    );
    D(
      sheet(
        14,
        6,
        (u, v) => {
          const a = u * TAU,
            e = (v - 0.5) * PI,
            rr = 0.029 * Math.cos(e) ** 0.55;
          return [Math.sin(a) * rr, -grip * 0.5 - 0.024 + Math.cos(a) * rr, Math.sin(e) * 0.0135];
        },
        { wrap: true, c: [0, -grip * 0.5 - 0.024, 0] },
      ),
      [tr, tm],
    );
  }
  function shield() {
    const M = mat(0.31 + sx * 0.5, 1.03, 0.03, 0, PI / 2, 0),
      kite = o.shield === 'kite' || o.shield === 1,
      D = (x, c, mr, m) => b.add(x, m ? M.clone().multiply(m) : M, c, mr, 22),
      col = o.shieldC || '#5a2a24',
      tr = o.splus ? BRASS : '#6d7077',
      tm = o.splus ? mB : mS;
    const wd = y =>
        kite ? (y > 0.1 ? 0.245 - g(y - 0.37, 0.1) * 0.02 : 0.245 * Math.sqrt(Math.max(0, 1 - ((0.1 - y) / 0.57) ** 2.1))) : 0,
      bow = (x, y) => 0.052 - x * x * 1.05 - y * y * 0.12,
      top = x => 0.335 - Math.abs(x) ** 1.6 * 0.22;
    const at = kite
      ? (u, v, e = 0) => {
          const y0 = lerp(-0.465, 0.34, v),
            x = (u - 0.5) * 2 * wd(y0),
            y = Math.min(y0, lerp(y0, top(x), smooth(clamp((v - 0.6) / 0.4, 0, 1))));
          return [x, y, bow(x, y) + e];
        }
      : (u, v, e = 0) => {
          const a = u * TAU,
            R = v * 0.29;
          return [Math.sin(a) * R, Math.cos(a) * R, 0.055 - R * R * 0.75 + e];
        };
    const pl = p => {
      const q = p[0] / 0.064 + 50,
        f = q % 1;
      return (0.8 + 0.3 * (Math.sin(Math.floor(q) * 37.7) * 0.5 + 0.5)) * (f < 0.12 ? 0.45 : 1);
    };
    if (kite)
      D(
        sheet(26, 16, at, {
          th: 0.014,
          c: [0, null, -1],
          tint: (u, v, p) => pl(p) * (g(Math.abs(p[0]) + Math.abs(p[1]) * 0.2 - 0.24, 0.05) * -0.3 + 1),
          inner: 0.8,
        }),
        col,
        mWood,
      );
    else
      D(
        sheet(36, 9, (u, v) => at(u, 0.02 + v * 0.98), {
          wrap: true,
          th: 0.014,
          both: true,
          c: [0, 0, -1],
          tint: (u, v, p) => pl(p),
          inner: 0.8,
        }),
        col,
        mWood,
      );
    const edge = kite
      ? [
          ...Array.from({ length: 24 }, (_, i) => at(0, i / 23)),
          ...Array.from({ length: 13 }, (_, i) => at((i + 1) / 14, 1)),
          ...Array.from({ length: 24 }, (_, i) => at(1, 1 - i / 23)),
        ]
      : Array.from({ length: 40 }, (_, i) => at(i / 40, 1));
    D(
      tube(
        edge.map(p => [p[0], p[1], p[2] - 0.006]),
        0.0128,
        7,
        { closed: true },
      ),
      tr,
      tm,
    );
    for (let i = 0; i < edge.length; i += 4)
      D(
        once('stud', () => new THREE.SphereGeometry(1, 6, 4)),
        BRASS,
        mB,
        mat(
          edge[i][0] * 0.93,
          edge[i][1] * 0.945,
          bow(edge[i][0] * 0.93, edge[i][1] * 0.945) * (kite ? 1 : 0.0) + (kite ? 0.002 : at(0, 0.94)[2] + 0.002),
          0,
          0,
          0,
          0.0075,
        ),
      );
    if (kite) {
      const Z = (x, y, e) => [x, y, bow(x, y) + e];
      const bell = t => (t < 0.1 ? 0.098 : t < 0.17 ? 0.09 : lerp(0.076, 0.034, smooth(clamp((t - 0.17) / 0.8, 0, 1)))),
        pc = o.splus || o.garb === 'paladin' ? BRASS : '#b3a27c',
        pm = o.splus || o.garb === 'paladin' ? mB : [0, 0.75, 0, 2];
      if (o.garb === 'fighter' && !o.splus) plainFace(Z);
      else {
        D(
          sheet(10, 14, (u, v) => Z((u - 0.5) * 2 * bell(v), -0.105 + v * 0.235, 0.0035), { th: 0.003, c: [0, 0, -1] }),
          pc,
          pm,
        );
        D(
          tube(
            [
              [-0.024, 0.127],
              [-0.017, 0.165],
              [0.017, 0.165],
              [0.024, 0.127],
            ].map(p => Z(...p, 0.004)),
            0.0085,
            6,
          ),
          pc,
          pm,
        );
        D(
          once('boss', () => new THREE.SphereGeometry(1, 12, 8)),
          pc,
          pm,
          mat(0, -0.128, bow(0, -0.128) + 0.003, 0, 0, 0, 0.021, 0.021, 0.009),
        );
        D(
          sheet(4, 1, (u, v) => Z((u - 0.5) * 0.176, -0.068 + v * 0.009, 0.0075), { c: [0, 0, -1] }),
          col,
          mWood,
        );
      }
    } else {
      D(
        sheet(
          20,
          8,
          (u, v) => {
            const a = u * TAU,
              e = (v * PI) / 2;
            return [Math.sin(a) * Math.cos(e) * 0.078, Math.cos(a) * Math.cos(e) * 0.078, 0.05 + Math.sin(e) * 0.052];
          },
          { wrap: true, c: [0, 0, 0] },
        ),
        tr,
        tm,
      );
      D(
        tube(
          Array.from({ length: 24 }, (_, i) => [Math.sin((i / 24) * TAU) * 0.086, Math.cos((i / 24) * TAU) * 0.086, 0.052]),
          0.009,
          6,
          { closed: true },
        ),
        tr,
        tm,
      );
    }
    /** A soldier's shield carries no badge: only iron bands, rivets and a boss. */
    function plainFace(Z) {
      const band = P => {
        D(tube(P, 0.0155, 6, { flat: 0.3, up: () => [0, 0, 1] }), IRON, mI);
        for (let i = 1; i < P.length - 1; i += 3)
          D(
            once('stud', () => new THREE.SphereGeometry(1, 6, 4)),
            STEEL,
            mB,
            mat(P[i][0], P[i][1], P[i][2] + 0.004, 0, 0, 0, 0.0075),
          );
      };
      band(Array.from({ length: 16 }, (_, i) => Z(0, lerp(-0.43, 0.32, i / 15), 0.003)));
      band(Array.from({ length: 14 }, (_, i) => Z(lerp(-0.232, 0.232, i / 13), 0.09, 0.004)));
      D(
        sheet(
          20,
          8,
          (u, v) => {
            const a = u * TAU,
              e = (v * PI) / 2;
            return [Math.sin(a) * Math.cos(e) * 0.062, 0.09 + Math.cos(a) * Math.cos(e) * 0.062, 0.05 + Math.sin(e) * 0.044];
          },
          { wrap: true, c: [0, 0.09, 0] },
        ),
        STEEL,
        mS,
      );
    }
    for (const y of [0.06, -0.05])
      D(
        tube(
          [
            [-0.05, y, 0.022],
            [-0.03, y, -0.03],
            [0.02, y, -0.034],
            [0.05, y, 0.022],
          ],
          0.012,
          6,
          { flat: 0.3 },
        ),
        DLEA,
        mL,
      );
  }
  function quiver() {
    const M = mat(-0.09, 1.27, -0.2 - (plate ? 0.02 : 0) - (o.cloak ? 0.055 : 0), -0.08, 0, 0.42),
      D = (x, c, mr, m) => b.add(x, m ? M.clone().multiply(m) : M, c, mr, 3);
    D(
      sheet(
        14,
        10,
        (u, v) => {
          const a = u * TAU,
            R = lerp(0.036, 0.052, v);
          return [Math.sin(a) * R, lerp(-0.24, 0.22, v), Math.cos(a) * R * 0.8];
        },
        { wrap: true, th: 0.005 },
      ),
      LEATH,
      mL,
    );
    for (const y of [-0.2, 0, 0.2])
      D(
        tube(
          Array.from({ length: 14 }, (_, i) => [
            Math.sin((i / 14) * TAU) * lerp(0.038, 0.053, (y + 0.24) / 0.46),
            y,
            Math.cos((i / 14) * TAU) * lerp(0.031, 0.043, (y + 0.24) / 0.46),
          ]),
          0.005,
          5,
          { closed: true },
        ),
        DLEA,
        mL,
      );
    for (let i = 0; i < 9; i++) {
      const x = Math.cos(i * 2.4) * 0.011 * Math.sqrt(i),
        z = Math.sin(i * 2.4) * 0.009 * Math.sqrt(i);
      D(
        tube(
          [
            [x, 0, z],
            [x * 1.3, 0.33, z * 1.3],
          ],
          0.0035,
          5,
        ),
        '#6e5232',
        mWood,
      );
      for (let k = 0; k < 3; k++)
        D(
          sheet(
            1,
            2,
            (u, v) => {
              const a = k * 2.09 + i,
                R = 0.003 + u * 0.013 * (1 - v * 0.5);
              return [x * 1.25 + Math.cos(a) * R, 0.25 + v * 0.07 + u * 0.012, z * 1.25 + Math.sin(a) * R];
            },
            { th: 0.0008 },
          ),
          i % 3 ? '#b7ad98' : '#7a2a22',
          mW,
        );
    }
    add(
      tube(
        Array.from({ length: 24 }, (_, i) => {
          const a = (i / 24) * TAU;
          return tor(a, clamp(1.27 + Math.sin(a) * 0.17, 1.05, 1.44), 0.04);
        }),
        0.014,
        6,
        { closed: true, flat: 0.25, up: p => [p[0], 0, p[2] * 1.4] },
      ),
      LEATH,
      mL,
      3,
    );
  }
}
/** Whether a weapon is held in the left hand, to draw or to load it with the other one. */
const drawn = k => k.endsWith('bow') || k === 'composite',
  LATER = ['pike', 'lucerne', 'bo', 'composite', 'crossbow', 'handbow', 'staffsling'];
const SW = {
  dagger: [0.3, 0.023, 0.12, 0.1],
  dart: [0.2, 0.018, 0.11, 0.07],
  longsword: [0.84, 0.029, 0.17, 0.23],
  broadsword: [0.78, 0.04, 0.17, 0.2],
  shortsword: [0.55, 0.029, 0.14, 0.16],
  bastard: [1.0, 0.032, 0.27, 0.27],
  greatsword: [1.24, 0.038, 0.36, 0.34],
};
const buckle = () =>
  once('buckle', () =>
    merge([
      tube(
        [
          [-0.012, -0.014, 0],
          [0.012, -0.014, 0],
          [0.015, -0.01, 0],
          [0.015, 0.01, 0],
          [0.012, 0.014, 0],
          [-0.012, 0.014, 0],
          [-0.015, 0.01, 0],
          [-0.015, -0.01, 0],
        ],
        0.0034,
        6,
        { closed: true },
      ),
      tube(
        [
          [-0.014, 0, 0.001],
          [0.016, 0, 0.004],
        ],
        0.0022,
        5,
      ),
    ]),
  );

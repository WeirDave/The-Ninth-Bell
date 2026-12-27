// Sculpted people: a full body with layered clothes, armour, gear and a cloak, built for the skeleton in models.js.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './util.js';
import { smin, smax, cap, ell, lines, sculpt, sheet, tube, rbox, curve } from './sculpt.js';
import { mat } from './builder.js';
import { head, merge, rng } from './face.js';
import { bones, ghoulHead } from './beast.js';

const PI = Math.PI, TAU = PI * 2, memo = new Map(), once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
const STEEL = '#8d929a', DARK = '#5a5e66', IRON = '#4c4e54', BRASS = '#8c6c3a', LEATH = '#3d2a1e', DLEA = '#271b14', MAILC = '#82868c';
const mS = [1, .4, 0, 11], mI = [.95, .52, 0, 11], mB = [1, .36, 0, 11], mL = [0, .6, 0, 12], mW = [0, .92, 0, 17], mM = [.9, .44, 0, 15],
  mMs = [.9, .44, 0, 15.3], mWood = [0, .78, 0, 2], mFur = [0, .9, 0, 14];
const SKIN = { human: '#ad8265', elf: '#c6a88e', halfelf: '#bd9a7f', dwarf: '#a86c4e', gnome: '#8c6145', halfling: '#ba8767' };
const g = (v, s) => Math.exp(-(v / s) * (v / s)), pw = (v, e) => Math.sign(v) * Math.abs(v) ** e;

// ---- body shapes and how they follow the bones ----
const MALE = [[.84, .152, .118, -.006], [.95, .16, .122, -.004], [1.04, .146, .11, .003], [1.1, .143, .109, .005], [1.2, .161, .121, .007],
    [1.3, .184, .134, .008], [1.37, .19, .131, .003], [1.43, .176, .112, -.006], [1.48, .13, .086, -.014], [1.515, .083, .07, -.017],
    [1.56, .068, .064, -.016]];
const FEM = [[.84, .158, .12, -.008], [.95, .164, .123, -.006], [1.04, .138, .104, .002], [1.1, .13, .1, .004], [1.2, .146, .114, .01], [1.3, .166, .134, .016],
    [1.37, .172, .127, .008], [1.43, .162, .106, -.005], [1.48, .12, .08, -.014], [1.515, .075, .064, -.017], [1.56, .06, .058, -.016]];
const ARM = [[.905, .03, .031, .249, .024], [1.0, .039, .041, .244, .015], [1.08, .046, .049, .24, .006], [1.15, .045, .049, .236, 0],
    [1.22, .052, .056, .231, -.002], [1.32, .063, .068, .221, -.004], [1.4, .069, .077, .208, -.006], [1.455, .06, .07, .192, -.006],
    [1.488, .036, .046, .172, -.006], [1.5, .008, .01, .158, -.006]];
const LEG = [[.08, .036, .042, .111, -.008], [.2, .042, .047, .11, -.012], [.33, .056, .063, .11, -.02], [.42, .054, .059, .11, -.006],
    [.5, .055, .061, .11, .006], [.6, .065, .072, .108, .008], [.75, .08, .09, .103, .003], [.88, .09, .102, .094, -.002], [.97, .086, .1, .08, -.004]];
const armW = (S, E) => (x, y) => [E, S, clamp((y - 1.1) / .13, 0, 1)],
  robeW = (x, y) => {
    const s = clamp(Math.abs(x) * 9, 0, 1), w = clamp((.96 - y) / .4, 0, .93) * s, q = clamp((.5 - y) / .35, 0, 1) * .42 * s;
    return [1, x < 0 ? 12 : 15, x < 0 ? 13 : 16, w - q, q];
  },
  legW = (H, K) => (x, y) => [K, H, clamp((y - .44) / .13, 0, 1)];
const torsoW = (x, y) => y < 1.0 ? [1, 2, 0] : y < 1.16 ? [1, 2, (y - 1) / .16] : y < 1.3 ? [2, 3, (y - 1.16) / .14] : [3, 3, 0];
const skirtW = (x, y) => [1, x < 0 ? 12 : 15, clamp((.96 - y) / .42, 0, .82) * clamp(Math.abs(x) * 9, 0, 1)];
const SIDE = [[-1, 6, 7, 8, 12, 13, 14], [1, 9, 10, 11, 15, 16, 17]];

const fist = () => once('fist', () => { // the right way round for the left hand; mirrored for the right. x is outward, and a grip runs along z.
  const f = (x, y, z) => {
    let d = ell(x, y, z, .019, .03, -.002, .0165, .04, .039); d = smin(d, cap(x, y, z, 0, .055, -.012, -.002, .1, -.018, .0245, .026), .02); let q = 1;
    for (let i = 0; i < 4; i++) {
      const Z = .0315 - i * .0205, r = [.0105, .0112, .0106, .0092][i], k = [0, -.003, -.001, .003][i];
      let e = cap(x, y, z, .025, .006 + k, Z, .019, -.022 + k, Z, r); e = Math.min(e, cap(x, y, z, .019, -.022 + k, Z, -.008, -.0305 + k, Z, r * .97));
      e = Math.min(e, cap(x, y, z, -.008, -.0305 + k, Z, -.0255, -.012, Z, r * .9)); q = smin(q, e, .0022);
    }
    d = smin(d, q, .008); let t = cap(x, y, z, .006, .04, .022, -.018, .03, .04, .0145, .0115);
    t = smin(t, cap(x, y, z, -.018, .03, .04, -.03, .004, .034, .0112, .0095), .004); return smin(d, t, .006);
  };
  return sculpt(f, lines(-.05, [.05, .0062]), lines(-.052, [.11, .0075]), lines(-.055, [.064, .0062]), { ao: .009, dark: .45 }); });

/** A hand that holds nothing, with the fingers loosely curled. */
const palm = () => once('palm',
    () => { const f = (x, y, z) => { let d = ell(x, y, z, .019, .03, -.002, .0155, .04, .037); d = smin(d, cap(x, y, z, 0, .055, -.012, -.002, .1, -.018, .023, .025), .02); let q = 1; for (let i = 0; i < 4; i++) { const Z = .03 - i * .0195, r = [.0095, .01, .0096, .0082][i], L = [.9, 1, .95, .78][i], c = .004 * i; let e = cap(x, y, z, .022, .004, Z, .021 - c * .5, -.026 * L, Z, r); e = smin(e, cap(x, y, z, .021 - c * .5, -.026 * L, Z, .01 - c, -.052 * L, Z * .96, r * .95, r * .85), .003); e = smin(e, cap(x, y, z, .01 - c, -.052 * L, Z * .96, -.006 - c, -.068 * L, Z * .93, r * .85, r * .7), .003); q = smin(q, e, .002); } d = smin(d, q, .008); let t = cap(x, y, z, .006, .045, .022, 0, .022, .046, .0135, .0108); t = smin(t, cap(x, y, z, 0, .022, .046, -.004, -.008, .052, .0105, .008), .004); return smin(d, t, .007); };
  return sculpt(f, lines(-.035, [.05, .0062]), lines(-.085, [.11, .0078]), lines(-.055, [.068, .0062]), { ao: .009, dark: .5 }); });
/** A deep hood, worn up. Head space. */
const hoodUp = () => once('hood', () => {
  const out = (x, y, z) => {
    let d = ell(x, y, z, 0, .135, -.012, .108, .138, .132); d = smin(d, cap(x, y, z, 0, .2, -.06, 0, .15, -.175, .06, .022), .05);
    d = smin(d, ell(x, y, z, 0, -.055, -.012, .185, .075, .15), .07); const a = Math.atan2(x, z);
    return d + Math.sin(a * 9 + y * 22) * .0028 + Math.sin(y * 48 + Math.abs(x) * 30) * .0016;
  },
    f = (x, y, z) => {
      let d = out(x, y, z); d = smax(d, -(d + .021), .003); d = smax(d, -ell(x, y, z, 0, .098, .19, .0735, .122, .16), .008); return smax(d, -.115 - y, .004);
    };
  return sculpt(f, lines(-.2, [-.1, .012], [.1, .0098], [.2, .012]), lines(-.13, [.3, .0098]), lines(-.23, [.17, .0098]), {
    ao: .02, dark: .45,
      tint: (x, y, z, N) => {
        const e = f(x + N[0] * .02, y + N[1] * .02, z + N[2] * .02), inw = (N[0] * x + N[1] * (y - .1) + N[2] * (z + .01)) < 0;
        return inw ? .22 : .85 + Math.sin(Math.atan2(x, z) * 9 + y * 22) * -.14;
      }
  });
});
/** The same hood lying in folds round the neck. Body space. */
const hoodDown = () => once('cowl', () => {
  const f = (x, y, z) => {
    const a = Math.atan2(x, z + .015), bk = clamp(-Math.cos(a) * .7 + .3, 0, 1), R = Math.hypot(x / 1.22, z + .015),
        y0 = 1.478 + bk * .012 - (Math.cos(a) > .5 ? (Math.cos(a) - .5) * .06 : 0);
    let d = Math.hypot(R - .108, (y - y0) * .85) - (.026 + bk * .016 + Math.sin(a * 5 + y * 60) * .0035);
    d = smin(d, Math.hypot(R - .125, (y - y0 + .035) * .8) - (.021 + Math.sin(a * 4 + 2) * .004), .012);
    d = smin(d, ell(x, y, z, 0, 1.425, -.158, .115, .07, .04), .05); d = smin(d, cap(x, y, z, 0, 1.4, -.17, 0, 1.3, -.2, .042, .016), .05);
    return d + Math.sin(a * 11 + y * 70) * .0016;
  };
  return sculpt(f, lines(-.2, [.2, .0105]), lines(1.26, [1.56, .0098]), lines(-.25, [.17, .0105]), { ao: .016, dark: .4 });
});

/** Build one sculpted person. `kit` lends the weapon builder from models.js. */
const GARB = {
  thief: {
    [LEATH]: '#141519', [DLEA]: '#0b0c0f', '#5a3b25': '#15161b', '#33241b': '#14151a', '#3d2a1d': '#121113', '#37281d': '#201f22', '#2b1f17': '#121113',
      '#2b1d15': '#121113', '#36271d': '#19181a', '#4a3222': '#19181a', '#523722': '#1b1a1d', '#5e4029': '#232226', '#4d4436': '#17181d', '#3f372c': '#121317',
      [BRASS]: '#6f7278', '#b59a6c': '#6a6b70'
  },
  ranger: { '#5a3b25': '#4a3220', '#33241b': '#3f2b1b', '#37281d': '#4a3423', '#2b1f17': '#3a291b' },
  paladin: { '#40362e': '#8f897f', [STEEL]: '#a6acb6', '#74787f': '#a0a6b0', [MAILC]: '#9298a2' },
};
const shade = (h, k) => '#' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('');
export const METAL = { STEEL, DARK, IRON, BRASS, MAILC };
export function figure(b, o, kit) {
  const fem = o.sex === 'f', w = o.bulk || 1, arm = o.armor || 'cloth',
    seed = (o.hair || 'x').split('').reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) + (fem ? 99 : 0) + (o.seed || 0), r = rng(seed);
  if (o.old || o.recol) {
    const B = b, R = o.recol || {
      [STEEL]: '#5f564a', [DARK]: '#39322a', [MAILC]: '#575045', [IRON]: '#3a342c', '#9ba0a8': '#7a7264', '#6a6d73': '#4a4338', '#6d7077': '#4a4338',
        [BRASS]: '#5e4c2c'
    };
    b = { add: (q, m, c, mr, bone) => B.add(q, m, R[c] ?? c, o.old && mr[0] > .5 && !mr[2] ? [.72, .62, 0, mr[3]] : mr, bone) };
  }
  if (GARB[o.garb]) { const B = b, R = GARB[o.garb], sh = o.garb === 'thief' ? [0, .4, 0, 12] : mL; b = { add: (q, m, c, mr, bone) => B.add(q, m, R[c] ?? c, mr === mL ? sh : mr, bone) }; }
  const add = (q, c, mr, bone = 0, m = null) => b.add(q, m, c, mr, bone);
  const PROF = fem ? FEM : MALE, tw = 1 + (w - 1) * .75, ar = (fem ? .86 : 1.03) * (1 + (w - 1) * .9), lg = (fem ? .97 : 1) * (1 + (w - 1) * .55), sx = fem ? -.012 : (w - 1) * .1;
  const plate = arm === 'plate' || arm === 'fieldplate', field = arm === 'fieldplate',
    knight = o.garb === 'paladin' && ['scale', 'chain', 'ring', 'splint'].includes(arm), iron = plate || knight, metalArms = iron || arm === 'splint',
    gilt = field || knight, tabard = ['paladin', 'cleric'].includes(o.garb) && (iron || ['scale', 'chain', 'ring', 'splint'].includes(arm)),
    mail = arm === 'chain' || arm === 'ring';
  const cloth = o.cloth || '#3e4a3a', cloth2 = o.cloth2 || '#2b231d', trim = o.trim || (arm === 'chain' || arm === 'cloth' ? '#75654a' : BRASS);
  /** A point on the torso at angle a (0 is the front), height y, and `off` above the skin. */
  const tor = (a, y, off = 0) => { const [rx, rz, cz] = curve(PROF, y); return [pw(Math.sin(a), .9) * (rx * tw + off), y, pw(Math.cos(a), .93) * (rz * tw + off) + cz]; };
  const limb = (K, s, k, a, y, off = 0) => { const [rx, rz, cx, cz] = curve(K, y); return [s * (cx + (K === ARM ? sx : 0)) + Math.sin(a) * (rx * k + off), y, cz + Math.cos(a) * (rz * k + off)]; };
  const armP = (s, a, y, off) => limb(ARM, s, ar, a, y, off), legP = (s, a, y, off) => limb(LEG, s, lg, a, y, off);
  const ring = (fn, y0, y1, nu, nv, oo) => sheet(nu, nv, (u, v) => fn(u * TAU, lerp(y0, y1, v), u, v), { wrap: true, ...oo });
  const stud = (p, c = BRASS, bone = 3, R = .0055) => add(once('stud', () => new THREE.SphereGeometry(1, 6, 4)), c, mB, bone, mat(...p, 0, 0, 0, R));
  const roll = (P, R, c, mr, bone, closed) => add(tube(P, R, 6, { closed }), c, mr, bone);

  // ---- clothes under the armour ----
  const quilt = a => Math.abs(Math.sin(a * 11)), padded = !['cloth', 'robe', 'gown'].includes(arm),
    under = padded ? o.garb === 'ranger' ? cloth : '#4d4436' : cloth, skin = o.skin || SKIN[o.race] || SKIN.human, mSkin = [0, .56, 0, 13],
    bare = !o.glove && (o.noGear || arm === 'robe'), two = ['greatsword', 'bastard', 'halberd', 'staff', 'maul', 'longbow', 'shortbow'].includes(o.wpn);
  let SK = (a, y, e) => { const k = (.985 - y) / .345, p = tor(a, .94, .012 + e), fl = 1 + k * (.24 + .05 * Math.sin(a * 6 + 1)); return [p[0] * fl, y, p[2] * fl * lerp(1, 1.14, k)]; };
  if (!o.bones) {
    add(ring((a, y) => tor(a, y, .004 + (padded ? quilt(a) * .004 : Math.sin(a * 5 + y * 26) * .0022 + g(y - 1.06, .05) * .006)), .9, 1.545, 44, 16, {
      tint: (u, v) => (padded ? .55 + quilt(u * TAU) * .5 : .85 + .2 * Math.sin(u * TAU * 5 + v * 16)) * lerp(1, .7, g(v - .97, .1))
    }), under, mW, torsoW);
    add(ring((a, y, u, v) => {
      const p = tor(a, 1.53, .013 - v * .004); return [p[0], 1.512 + v * .036 - Math.cos(a) * .014, p[2] + Math.cos(a) * .004];
    }, 0, 1, 24, 3, { th: .006, both: true }), padded ? '#3f372c' : cloth2, mW, 3);
  }
  for (const [s, S, E, HA, HI, KN, FO] of SIDE) {
    const aw = armW(S, E), lw = legW(HI, KN), c = [s * .23, null, 0], cl = [s * .108, null, 0]; if (o.bones) { if (plate) { boots(s, KN, FO); hands(s, E, HA); } continue; }
    const fo = (a, y) => .004 + g(y - 1.13, .07) * Math.abs(Math.sin(y * 105 + Math.cos(a) * 1.4)) * .0055 + Math.sin(a * 3 + y * 30) * .0018;
    const top = o.bareArms ? 1.33 : 1.499;
    add(ring((a, y) => armP(s, a, y, fo(a, y)), .925, top, 16, 26, {
      c,
        tint: (u, v) => (.72 + g(lerp(.925, 1.499, v) - 1.13, .07) * (Math.abs(Math.sin(lerp(.925, 1.499, v) * 105 + Math.cos(u * TAU) * 1.4)) - .6) * .5 + .2) * lerp(.75, 1, clamp(1 - s * -Math.sin(u * TAU) * -1, 0, 1))
    }), o.bareArms ? skin : under, o.bareArms ? mSkin : mW, aw);
    if (o.bareArms) {
      add(ring((a, y) => armP(s, a, y, .009 + Math.sin(a * 4 + y * 40) * .003), 1.235, 1.499, 16, 8, {
        c, th: .005, tint: (u, v) => .8 + .2 * Math.sin(u * 19 + v * 9)
      }), cloth, mW, aw);
      add(ring((a, y) => armP(s, a, y, .017 + Math.sin(a * 3) * .002), 1.228, 1.258, 16, 2, { c, th: .006 }), cloth, mW, aw);
    }
    if (o.void) { hands(s, E, HA); continue; }
    const lf = (a, y) => .003 + g(y - .49, .07) * Math.abs(Math.sin(y * 88 + Math.sin(a) * 1.6)) * .006 + Math.sin(a * 4 + y * 22) * .0022 + g(y - .42, .03) * .006;
    if (arm !== 'robe' && arm !== 'gown') add(ring((a, y) => legP(s, a, y, lf(a, y)), .2, .955, 18, 26, {
      c: cl, tint: (u, v) => .82 + Math.sin(u * TAU * 4 + v * 16) * .12 - clamp(-s * Math.sin(u * TAU), 0, 1) * .25
    }), cloth2, mW, lw);
    boots(s, KN, FO); hands(s, E, HA);
  }
  function boots(s, KN, FO) {
    if (o.barefoot && !iron) return bareFoot(s, KN, FO);
    const c = [s * .11, null, 0], bc = o.boot || '#2b1f17',
      F = [[-.066, .0005, .05], [-.058, .028, .078], [-.03, .037, .108], [.01, .04, .114], [.05, .0435, .086], [.1, .0485, .062], [.14, .0435, .052],
          [.163, .032, .041], [.172, .021, .032], [.176, .0005, .016]],
      sho = (u, v, e = 0) => {
        const z = lerp(-.066, .176, v), [hw, h] = curve(F, z), a = u * TAU;
        return [s * (.111 + (z - .02) * .13) + pw(Math.sin(a), .85) * (hw + e) * lg, .008 + (h + e) * clamp((Math.cos(a) + .42) / 1.42, 0, 1) ** .62,
            z + (v > .99 ? e : 0)];
      };
    add(sheet(16, 18, (u, v) => {
      const p = sho(u, v); if (p[1] > .05) p[1] += Math.sin(p[2] * 210) * .0016 * g(p[2] - .07, .04); return p;
    }, { wrap: true, c: [s * .111, .03, .05], tint: (u, v) => .8 + g(v - .56, .1) * -.12 + v * .2 }), bc, mL, FO);
    add(sheet(16, 10, (u, v) => {
      const z = lerp(-.07, .181, v), [hw] = curve(F, clamp(z, -.066, .176)), a = u * TAU;
      return [s * (.111 + (z - .02) * .13) + Math.sin(a) * (v < .01 || v > .99 ? 0 : hw + .004) * lg, Math.cos(a) > 0 ? .015 : 0, z];
    }, { wrap: true, c: [s * .111, .007, .05] }), '#15100c', mL, FO);
    if (iron) { // greaves, knee plates and shoes of overlapping steel
      add(ring((a, y, u) => legP(s, a, y, .009 + g(Math.sin(a / 2), .12) * .007 + g(y - .1, .03) * .006), .095, .43, 20, 14, { c, th: .004, tint: (u, v) => .85 + .15 * Math.sin(v * 3) }),
          STEEL, mS, KN);
      for (const y of [.16, .33]) {
        add(ring((a, y2) => legP(s, a, y2, .0135), y - .009, y + .009, 16, 1, { c, th: .004 }), DLEA, mL, KN);
        add(rbox(.25, 3), BRASS, mB, KN, mat(s * .168, y, -.012, 0, PI / 2, 0, .02, .024, .008));
      }
      for (let i = 0; i < 6; i++) add(sheet(10, 2, (u, v) => sho((u - .5) * .62 + 1, .3 + i * .115 + v * .14, .006 + (1 - v) * .004), { c: [s * .111, .02, .05], th: .003 }),
          i % 2 ? DARK : STEEL, mS, FO);
      knee(s, KN, gilt ? trim : null);
    } else if (arm === 'robe' || arm === 'gown') add(ring((a, y) => legP(s, a, y, .007), .07, .27, 14, 6, { c, tint: (u, v) => 1 - v * .4 }), bc, mL, KN); // a robe hides the rest
    else {
      add(ring((a, y) => legP(s, a, y, .009 + Math.abs(Math.sin(y * 62 + Math.cos(a) * .9)) * .0045 * g(y - .15, .08) + smooth(clamp((y - .3) / .12, 0, 1)) * .006),
          .07, .4, 16, 18, {
        c, th: .004, tint: (u, v) => .78 + Math.abs(Math.sin(lerp(.07, .4, v) * 62 + Math.cos(u * TAU) * .9)) * .3
      }), bc, mL, KN);
      add(ring((a, y) => legP(s, a, y, .019 + (y - .35) * .11 + Math.sin(a * 3) * .002), .345, .425, 16, 4, { c, th: .006, tint: (u, v) => v < .1 ? .6 : 1.08 }), '#37281d', mL, KN);
      for (const y of [.13, .25]) {
        add(ring((a, y2) => legP(s, a, y2, .0155), y - .009, y + .009, 16, 1, { c, th: .005 }), DLEA, mL, KN);
        add(buckle(), BRASS, mB, KN, mat(s * .166, y, -.01, 0, s * PI / 2, 0, .85));
      }
      if (arm === 'splint' || arm === 'scale') {
        add(sheet(10, 10, (u, v) => {
          const a = (u - .5) * 2.7, y = lerp(.13, .41, v); return legP(s, a, y, .021 + g(a, .16) * .006);
        }, { c, th: .004, tint: u => arm === 'splint' && Math.abs(Math.sin(u * 14)) < .25 ? .3 : 1 }), arm === 'splint' ? STEEL : '#36271d',
          arm === 'splint' ? mS : mL, KN);
        if (arm === 'splint') knee(s, KN, null);
      }
    }
  }
  /** Halflings go barefoot, and their feet are broad and hairy. */
  function bareFoot(s, KN, FO) {
    const c = [s * .11, null, 0],
      F = [[-.066, .0005, .03], [-.056, .03, .06], [-.03, .037, .088], [.01, .042, .082], [.05, .05, .064], [.1, .06, .047], [.145, .058, .036],
          [.172, .046, .026], [.186, .0005, .01]],
      at = (u, v) => {
        const z = lerp(-.066, .186, v), [hw, h] = curve(F, z), a = u * TAU, toe = clamp((z - .13) / .03, 0, 1) * Math.abs(Math.sin(Math.sin(a) * 7.5)) * .007;
        return [s * (.111 + (z - .02) * .13) + pw(Math.sin(a), .85) * hw * lg,
            .004 + h * clamp((Math.cos(a) + .42) / 1.42, 0, 1) ** .62 + toe * (Math.cos(a) > 0 ? 1 : 0), z + toe * .8];
      };
    add(sheet(26, 22, at, {
      wrap: true, c: [s * .111, .03, .05], tint: (u, v) => (v > .8 && Math.abs(Math.sin(Math.sin(u * TAU) * 7.5)) < .25 ? .55 : .92)
    }), skin, mSkin, FO);
    add(ring((a, y) => legP(s, a, y, .006), .055, .36, 16, 10, { c }), skin, mSkin, KN);
    if (arm !== 'robe' && arm !== 'gown') for (const y of [.335, .352]) add(ring((a, y2) => legP(s, a, y2, .017 + Math.sin(a * 4 + y * 90) * .002), y - .012, y + .012, 18, 2, { c, th: .006, both: true }),
        cloth2, mW, KN);
    const T = [];
    for (let i = 0; i < 46; i++) {
      const v = .22 + r() * .5, u = (r() - .5) * .34, p = at(u < 0 ? u + 1 : u, v), l = .014 + r() * .014,
          d = [(r() - .5) * .8 + (p[0] - s * .115) * 12, .55, .75 + r() * .4];
      T.push(tube([p, [p[0] + d[0] * l * .5, p[1] + d[1] * l * .6, p[2] + d[2] * l * .5], [p[0] + d[0] * l, p[1] + d[1] * l * .5, p[2] + d[2] * l]],
          t => .0036 * (1 - t * .85), 4));
    }
    add(merge(T), shade((o.hair || '#3a2618').slice(0, 7), .75), mFur, FO);
  }
  function knee(s, KN, tr, lea) {
    const c = [s * .11, .49, -.02], col = lea ? '#36271d' : STEEL, m = lea ? mL : mS;
    add(sheet(12, 8, (u, v) => {
      const a = (u - .5) * 3, e = (v - .5) * 2.1, R = .079 * lg;
      return [s * .11 + Math.sin(a) * Math.cos(e) * R, .493 + Math.sin(e) * R * 1.02, .002 + Math.cos(a) * Math.cos(e) * R * 1.06 + g(a, .2) * .007];
    }, { c, th: .004 }), col, m, KN);
    if (!lea) {
      add(sheet(8, 3, (u, v) => {
        const a = (u - .5) * PI * 1.15, R = .018 + v * .032; return [s * (.11 + .07 * lg + v * .008), .493 + Math.sin(a) * R, -.012 - Math.cos(a) * R * .95];
      }, { c, th: .003 }), tr || STEEL, tr ? mB : mS, KN);
      stud([s * (.11 + .076 * lg), .493, -.008], BRASS, KN, .008);
    }
  }
  function hands(s, E, HA) {
    if (o.claws) { kit.paw(b, s, HA, skin, mSkin, { size: 1.05, len: .07, long: 1.2 }); return; }
    const c = [s * .245, null, .01], gl = o.glove || (iron ? '#565a61' : bare ? skin : '#3d2a1d'), M = mat(s * (.25 + sx), .875, .04, 0, 0, 0, s * ar, ar, ar),
        full = s < 0 ? o.wpn && !o.wpn.endsWith('bow') : o.off || o.shield || two;
    add(full ? fist() : palm(), gl, iron ? mI : bare ? mSkin : mL, HA, M);
    if (bare) {
      if (arm !== 'robe') add(ring((a, y) => armP(s, a, y, .008 + Math.sin(a * 5) * .001), .935, .965, 14, 2, { c, th: .004 }), o.bareArms ? LEATH : cloth2,
          o.bareArms ? mL : mW, E);
      return;
    }
    if (iron) {
      add(sheet(8, 5, (u, v) => {
        const a = lerp(-.95, 1.0, v), z = (u - .5) * .088; return [s * (.25 + sx + .017 + Math.cos(a) * .024), .905 + Math.sin(a) * .038 - .006, .037 + z];
      }, { c: [s * .24, .9, .037], th: .003 }), STEEL, mS, HA);
      for (let i = 0; i < 4; i++) stud([s * (.283 + sx), .878, .0705 - i * .0205], gilt ? BRASS : STEEL, HA, .0105);
    }
    // forearm
    if (metalArms) {
      const splint = arm === 'splint';
      add(ring((a, y) => armP(s, a, y, .009 + g(y - .94, .028) * .014 + g(Math.sin((a + s * -1.4) / 2), .1) * .003), .93, 1.085, 18, 12, {
        c, th: .004, tint: u => splint && Math.abs(Math.sin(u * PI * 9)) < .22 ? .25 : 1
      }), STEEL, mS, E);
      roll(Array.from({ length: 18 }, (_, i) => armP(s, i / 18 * TAU, .931, .021)), .0038, gilt ? trim : DARK, gilt ? mB : mI, E, true); elbow(s, E);
    }
    else {
      add(ring((a, y) => armP(s, a, y, .009 + Math.sin(y * 70) * .0012 + g(y - .935, .02) * .006), .925, 1.075, 16, 10, { c, th: .005, tint: (u, v) => v < .08 || v > .94 ? .6 : 1 }),
          o.glove || LEATH, mL, E);
      for (const y of [.955, 1.0, 1.045]) {
        add(ring((a, y2) => armP(s, a, y2, .0135), y - .0065, y + .0065, 14, 1, { c, th: .004 }), DLEA, mL, E);
        add(buckle(), BRASS, mB, E, mat(...armP(s, s * 1.25, y, .017), 0, s * 1.25, 0, .55));
      }
      if (arm !== 'cloth' && arm !== 'leather') add(sheet(6, 8, (u, v) => armP(s, s * 1.57 + (u - .5) * 1.5, lerp(.945, 1.062, v), .0185 + g(u - .5, .15) * .003), { c, th: .003 }),
          STEEL, mS, E);
    }
  }
  function elbow(s, E) {
    const x = s * (.237 + sx), c = [x, 1.15, .01];
    add(sheet(12, 7, (u, v) => {
      const a = PI + (u - .5) * 3.6, e = (v - .5) * 2, R = .06 * ar;
      return [x + Math.sin(a) * Math.cos(e) * R, 1.143 + Math.sin(e) * R, .002 + Math.cos(a) * Math.cos(e) * R * 1.08];
    }, { c, th: .004 }), STEEL, mS, E);
    add(sheet(8, 3, (u, v) => {
      const a = (u - .5) * PI * 1.2, R = .015 + v * .034; return [x + s * (.061 * ar + v * .006), 1.143 + Math.sin(a) * R, .012 + Math.cos(a) * R];
    }, { c, th: .003 }), gilt ? trim : STEEL, gilt ? mB : mS, E);
    stud([x + s * .068 * ar, 1.143, .012], BRASS, E, .007);
  }

  // ---- armour on the body ----
  const lames = (s, S, R, spans, col, m, tr, trm, flat = 1) => {
    const cx = s * (.196 + sx + (tw - 1) * .1), cy = 1.437, c = [cx - s * .02, cy - .03, -.006];
    spans.forEach(([t0, t1], i) => {
      const Q = R - i * .0035, pt = (u, v, e = 0) => {
        const p = (u - .5) * 2.15, t = lerp(t0, t1, v), q = Q + e + (v > .8 ? (v - .8) * .03 : 0);
        return [cx + s * Math.sin(t) * Math.cos(p) * q, cy + Math.cos(t) * Math.cos(p) * q * .9 * flat, -.006 + Math.sin(p) * (q + .004) * 1.02];
      };
      const bone = i || spans.length < 2 ? S : S;
      add(sheet(16, 6, (u, v) => pt(u, v), { c, th: .0045, tint: (u, v) => lerp(.68, 1.06, smooth(clamp(v * 2.2, 0, 1))) }), col, m, bone);
      roll(Array.from({ length: 17 }, (_, k) => pt(k / 16, 1, .001)), .0036, tr, trm, bone);
      if (i) for (const k of [.2, .8]) stud(pt(k, .55, .002), BRASS, bone, .0055);
    });
  };
  const shoulder = (s, S, R, spans, col) => knight || (o.garb === 'fighter' && s < 0)
      ? lames(s, S, R + .006, spans, STEEL, mS, knight ? trim : DARK, knight ? mB : mI) : lames(s, S, R, spans, col, mL, IRON, mI);
  const cuisses = () => {
    for (const [s, , , , HI] of SIDE) add(sheet(16, 12, (u, v) => legP(s, (u - .5) * 3.7 + s * .35, lerp(.555, .8, v), .012 + g((u - .5) * 3.7 + s * .35, .14) * .006), { c: [s * .105, null, 0], th: .004 }),
        STEEL, mS, HI);
  };
  const cuirass = (col, m, front, tr, trm) => { // breast and back plates, cut for the neck and the arms
    for (const bk of [0, 1]) {
      const at = (u, v) => {
        const a = (u - .5) * 3.0, top = 1.478 - g(a, .52) * (bk ? .012 : .044) - smooth(clamp((Math.abs(a) - .72) / .5, 0, 1)) * .125,
            y = lerp(1.075 - g(a, .6) * (bk ? 0 : .012), top, v), k = g(y - 1.3, .115),
            off = .017 + (bk ? k * .012 : k * (fem ? .024 : .03) * Math.cos(a) ** 2 + g(a, .1) * .008 * smooth(clamp((1.44 - y) / .1, 0, 1)) - g(y - 1.09, .03) * .003) + (front?.(a, y, bk) || 0);
        return tor(a + bk * PI, y, off);
      };
        const bw = (x, y) => y > 1.2 ? [3, 3, 0] : [2, 3, clamp((y - 1.08) / .12, 0, 1)];
        add(sheet(28, 16, at, { th: .005, tint: (u, v) => .93 - g(v, .08) * .25 }), col, m, bw);
        const E = (f, n) => Array.from({ length: n + 1 }, (_, i) => {
          const p = f(i / n), q = at(.5, .5); return [p[0] * 1.004, p[1], p[2] + Math.sign(q[2]) * .001];
        });
        roll(E(t => at(t, 1), 34), .0052, tr, trm, 3); roll(E(t => at(t, 0), 30), .0042, tr, trm, bw);
      }
    for (const s of [-1, 1]) {
      add(sheet(3, 10, (u, v) => {
        const a = lerp(.62, 2.52, v), y = 1.462 + Math.sin(v * PI) * .024;
        return tor(s * a, y, .024 + (u - .5) * -.0).map((e, i) => i === 0 ? e + s * (u - .5) * -.034 : e);
      }, { th: .005, c: [0, 1.3, 0] }), DLEA, mL, 3);
      add(buckle(), BRASS, mB, 3, mat(...tor(s * .72, 1.45, .034), -.35, s * .4, 0, .9));
    }
  };
  const lowerSkirt = (L, col, m, off, dag, tint) => add(ring((a, y, u, v) => {
    const p = tor(a, .94, off), k = (1 - v), fl = 1 + k * (.24 + .05 * Math.sin(a * 6 + 1)), y1 = lerp(L + dag(a), .985, v),
        sp = g(Math.abs(a - PI) - PI, .09) * k * .012;
    return [p[0] * fl, y1, p[2] * fl * lerp(1, 1.14, k) - sp];
  }, 0, 1, 48, 10, { th: .004, tint, both: true }), col, m, skirtW);
  const mailShirt = (L, c, m, ms) => {
    add(ring((a, y) => tor(a, y, .014 + g(y - 1.05, .05) * .008 + Math.sin(a * 6 + y * 18) * .0015), .97, 1.5, 44, 20, { th: .003, tint: (u, v) => lerp(1, .72, g(v - .15, .1)) }),
        c, m, torsoW);
    lowerSkirt(L, c, m, .02, a => Math.abs((a * 7 / PI) % 1 - .5) * .035, (u, v) => .8 + .25 * Math.sin(u * TAU * 6 + 1));
    for (const [s, S, E] of SIDE) add(ring((a, y) => armP(s, a, y, .013 + clamp((1.2 - y) * .12, 0, .014) + Math.sin(a * 4) * .0015), 1.105, 1.496, 18, 14, { c: [s * .23, null, 0], th: .003 }),
        c, ms, armW(S, E));
  };
  const straps = (n, L, col, m, bossC) => {
    for (let i = 0; i < n; i++) {
      const a = (i + .5) / n * TAU, hw = PI / n * .9;
      add(sheet(3, 6, (u, v) => {
        const q = a + (u - .5) * 2 * hw, k = 1 - v, p = tor(q, .94, .017 + (i % 2) * .005), fl = 1 + k * .2;
        return [p[0] * fl, lerp(L - g(u - .5, .3) * .02, .985, v), p[2] * fl * lerp(1, 1.12, k)];
      }, { th: .005, tint: (u, v) => (i % 2 ? .88 : 1.05) * lerp(1.08, .8, v) }), col, m, skirtW);
      if (bossC) for (const v of [.1, .45, .75]) {
        const k = 1 - v, p = tor(a, .94, .023 + (i % 2) * .005), fl = 1 + k * .2;
        stud([p[0] * fl, lerp(L - .012, .985, v), p[2] * fl * lerp(1, 1.12, k)], bossC, skirtW, .0062);
      }
    }
  };

  if (plate) {
    for (const [s, S, E, HA, HI, KN] of SIDE) {
      const c = [s * .23, null, 0]; add(ring((a, y) => armP(s, a, y, .008), 1.1, 1.49, 16, 12, { c }), MAILC, mMs, armW(S, E));
      add(ring((a, y) => armP(s, a, y, .012 + g(y - 1.21, .02) * .004), 1.195, 1.36, 16, 8, { c, th: .004 }), STEEL, mS, S);
      lames(s, S, field ? .104 : .097, field ? [[-.5, .62], [.52, 1.02], [.94, 1.42], [1.34, 1.84]] : [[-.4, .66], [.56, 1.08], [1.0, 1.52]], STEEL, mS, field ? trim : DARK, field ? mB : mI);
      if (field) {
        const cx = s * (.2 + sx);
        add(sheet(12, 4, (u, v) => {
          const p = (u - .5) * 2.3, q = .098;
          return [cx + s * (Math.sin(-.42) * Math.cos(p) * q + v * .012 - .004), 1.44 + Math.cos(-.42) * Math.cos(p) * q * .88 + v * .038 * Math.cos(p),
              -.006 + Math.sin(p) * q];
        }, { c: [cx + s * .3, 1.46, 0], th: .004 }), STEEL, mS, S);
      }
      // thigh plate and tasset
      add(sheet(16, 12, (u, v) => { const a = (u - .5) * 3.7 + s * .35, y = lerp(.555, .8, v); return legP(s, a, y, .012 + g(a, .14) * .006); }, { c: [s * .105, null, 0], th: .004 }), STEEL, mS, HI);
      for (let i = 0; i < 4; i++) {
        const at = (u, v) => {
          const a = s * .5 + (u - .5) * 1.32, y = lerp(.905 - i * .054, .965 - i * .054, v), k = 1 + (.965 - y) * 1.0, p = tor(a, .94, .032 + v * -.004);
          return [p[0] * k, y - g(u - .5, .4) * .008, p[2] * k * 1.02];
        };
        add(sheet(12, 3, at, { th: .004, tint: (u, v) => lerp(1.05, .7, v) }), STEEL, mS, skirtW);
        roll(Array.from({ length: 13 }, (_, k) => at(k / 12, 0)), .0032, field ? trim : DARK, field ? mB : mI, skirtW);
      }
    }
    lowerSkirt(.68, MAILC, mM, .012, a => Math.abs((a * 7 / PI) % 1 - .5) * .03, () => .8);
    for (let i = 0; i < 3; i++) add(ring((a, y) => tor(a, y, .021 + i * .005 + (1.09 - y) * .03), 1.045 - i * .042, 1.1 - i * .042, 40, 3, { th: .004, tint: (u, v) => lerp(1.05, .66, v) }),
        STEEL, mS, i > 1 ? 1 : torsoW);
    cuirass(STEEL, mS, field ? (a, y, bk) => bk ? 0
        : Math.max(0, Math.cos(a * 11)) * .005 * smooth(clamp((y - 1.2) / .16, 0, 1)) * smooth(clamp((1.4 - Math.abs(a)) / .3, 0, 1)) : null, field ? trim
        : DARK, field ? mB : mI);
    for (const [y, e, h] of [[1.475, .03, .03], [1.497, .02, .034], [1.522, .014, .04]]) add(ring((a, y2, u, v) => {
      const p = tor(a, Math.min(1.53, y + v * .012), e * (1 - v * .3)); return [p[0], y + v * h - Math.cos(a) * .014, p[2]];
    }, 0, 1, 26, 3, { th: .004 }), STEEL, mS, 3);
  } else if (arm === 'scale') {
    add(ring((a, y) => tor(a, y, .012), .97, 1.47, 36, 12, {}), DLEA, mL, torsoW); lowerSkirt(.655, DLEA, mL, .012, () => 0, () => .8);
    const S0 = (() => {
      const P = [[-.5, .5, -.1], [.5, .5, -.1], [.52, -.15, 0], [.3, -.42, .02], [0, -.6, .03], [-.3, -.42, .02], [-.52, -.15, 0], [0, 0, .16]], ix = [];
      for (let i = 0; i < 7; i++) ix.push(7, (i + 1) % 7, i); return [P, ix];
    })(),
      W = [];
    const scale = (p, n, u, sz, t, bone) => {
      const l = Math.hypot(...n), N = n.map(e => e / l), U = [N[1] * u[2] - N[2] * u[1], N[2] * u[0] - N[0] * u[2], N[0] * u[1] - N[1] * u[0]], q = [];
      for (const [x, y, z] of S0[0]) q.push(...p.map((e, i) => e + (-U[i] * x + u[i] * y + N[i] * (z + .1 - y * .28)) * sz));
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(q, 3));
      G.setIndex(S0[1].flatMap((_, i) => i % 3 ? [] : [S0[1][i], S0[1][i + 1], S0[1][i + 2]])); G.computeVertexNormals();
      G.setAttribute('tint', new THREE.Float32BufferAttribute(S0[0].flatMap((v, i) => {
        const k = t * (i === 7 ? 1.25 : i < 2 ? .35 : .85); return [k, k, k];
      }), 3));
      (W[bone] ||= []).push(G);
    };
    for (let j = 0; j < 13; j++) for (let i = 0; i < 27; i++) {
      const y = 1.455 - j * .0355, a = (i + j % 2 * .5) / 27 * TAU, p = tor(a, y, .0165), n = [Math.sin(a), y > 1.4 ? .55 : 0, Math.cos(a) * 1.2], sh = y > 1.4
          ? .9 : 1;
      if (Math.abs(Math.sin(a)) > .86 && y > 1.36) continue;
      scale(p, n, y > 1.4 ? [-Math.sin(a) * .4, .85, -Math.cos(a) * .4] : [0, 1, 0], .046 * sh, .8 + r() * .4, 0);
    }
    for (let j = 0; j < 9; j++) for (let i = 0; i < 28; i++) {
      const v = 1 - (j + .3) / 9, k = 1 - v, a = (i + j % 2 * .5) / 28 * TAU, p = tor(a, .94, .017), fl = 1 + k * .25;
      scale([p[0] * fl, lerp(.665, .985, v), p[2] * fl * lerp(1, 1.14, k)], [Math.sin(a), .15, Math.cos(a) * 1.2], [Math.sin(a) * -.2, 1, Math.cos(a) * -.2],
          .05, .75 + r() * .4, 1);
    }
    SIDE.forEach(([s], q) => {
      for (let j = 0; j < 7; j++) for (let i = 0; i < 12; i++) {
        const y = 1.4 - j * .034, a = (i + j % 2 * .5) / 12 * TAU, p = armP(s, a, y, .013);
        scale(p, [Math.sin(a), 0, Math.cos(a)], [0, 1, 0], .044, .75 + r() * .4, 2 + q);
      }
    });
    const sc = '#74787f', ms = [1, .42, 0, 11]; add(merge(W[0]), sc, ms, torsoW); add(merge(W[1]), sc, ms, skirtW);
    SIDE.forEach(([s, S, E], q) => {
      add(ring((a, y) => armP(s, a, y, .009), 1.17, 1.49, 14, 8, { c: [s * .23, null, 0], th: .003 }), DLEA, mL, armW(S, E));
      add(merge(W[2 + q]), sc, ms, armW(S, E)); shoulder(s, S, .098, [[-.35, .7], [.58, 1.12], [1.02, 1.5]], '#36271d');
    });
    if (knight) cuisses();
    add(ring((a, y, u, v) => { const p = tor(a, 1.475 + v * .03, .032 - v * .01); return [p[0], 1.462 + v * .05 - Math.cos(a) * .02, p[2]]; }, 0, 1, 26, 4, { th: .006 }), '#36271d', mL, 3); harness();
  } else if (mail) {
    if (arm === 'chain') {
      mailShirt(.62, MAILC, mM, mMs);
      for (const [s, S] of SIDE) shoulder(s, S, knight ? .1 : .094, knight ? [[-.4, .66], [.56, 1.08], [1.0, 1.52]] : [[-.3, .72], [.6, 1.16]], '#4a3021');
      if (!tabard) surcoat(); if (knight) cuisses();
    }
    else {
      add(ring((a, y) => tor(a, y, .014 + g(y - 1.05, .05) * .006), .97, 1.5, 40, 16, { th: .004 }), '#4a3222', mL, torsoW);
      straps(12, .66, '#4a3222', mL, null); const T = once('ringlet', () => new THREE.TorusGeometry(1, .24, 4, 9));
      for (let j = 0; j < 11; j++) for (let i = 0; i < 24; i++) {
        const y = 1.03 + j * .038, a = (i + j % 2 * .5) / 24 * TAU; if (Math.abs(Math.sin(a)) > .86 && y > 1.36) continue;
        add(T, STEEL, [1, .4, 0, 0], torsoW, mat(...tor(a, y, .0165), 0, Math.atan2(Math.sin(a), Math.cos(a) * 1.3), 0, .0145));
      }
      for (const [s, S] of SIDE) shoulder(s, S, .096, [[-.35, .7], [.58, 1.12], [1.02, 1.5]], '#4a3222'); if (knight) cuisses(); harness();
    }
    add(ring((a, y, u, v) => { const p = tor(a, 1.5, .012); return [p[0], 1.49 + v * .055 - Math.cos(a) * .014, p[2]]; }, 0, 1, 26, 4, { th: .005 }), MAILC, mM, 3);
  } else if (arm === 'leather' || arm === 'studded' || arm === 'splint') {
    const st = arm === 'studded', col = st ? '#33241b' : arm === 'splint' ? '#3f2a1d' : '#5a3b25';
    cuirass(col, mL, (a, y, bk) => (bk ? 0 : g(Math.abs(a) - .42, .3) * g(y - 1.345, .06) * .008) - g(Math.abs(Math.abs(a) - .62), .02) * .004, DLEA, mL);
    add(ring((a, y) => tor(a, y, .015), .97, 1.1, 34, 4, { th: .004 }), col, mL, torsoW); straps(arm === 'splint' ? 12 : 14, .665, col, mL, st || arm === 'splint' ? '#8d9097' : null);
    for (const [s, S] of SIDE) lames(s, S, .099, [[-.4, .68], [.57, 1.1], [1.02, 1.55]], arm === 'splint' ? STEEL : col, arm === 'splint' ? mS : mL,
        arm === 'splint' ? DARK : DLEA, arm === 'splint' ? mI : mL);
    if (st) for (let j = 0; j < 8; j++) for (let i = 0; i < 22; i++) {
      const y = 1.1 + j * .042, a = (i + j % 2 * .5) / 22 * TAU; if (Math.abs(Math.sin(a)) > .8 && y > 1.33) continue; const f = Math.cos(a) > 0;
      stud(tor(a, y, .02 + g(y - 1.3, .115) * (f ? .03 : .012) * Math.cos(a) ** 2), '#8d9097', 3, .0078);
    }
    if (arm === 'splint') for (const bk of [0, 1]) for (let i = 0; i < 9; i++) {
      const a = (i - 4) * .27 + bk * PI, top = 1.42 - g(i - 4, 1.6) * .02 - Math.max(0, Math.abs(i - 4) - 2) * .045;
      add(sheet(3, 10, (u, v) => {
        const y = lerp(1.1, top, v), q = a + (u - .5) * .215, k = g(y - 1.3, .115);
        return tor(q, y, .026 + (bk ? k * .012 : k * .03 * Math.cos(q) ** 2) + g(u - .5, .3) * .003);
      }, { th: .004 }), STEEL, mS, 3);
      for (const y of [1.115, top - .014]) stud(tor(a, y, .032 + (bk ? g(y - 1.3, .115) * .012 : g(y - 1.3, .115) * .03 * Math.cos(a) ** 2)), BRASS, 3, .0055);
    }
    else if (!st) {
      for (let i = 0; i < 6; i++) {
        if (o.garb === 'ranger') break; const y = 1.17 + i * .034, z = tor(0, y, .03 + g(y - 1.3, .115) * .03)[2];
        for (const s of [-1, 1]) roll([[-.016 * s, y - .011, z], [0, y, z + .004], [.016 * s, y + .011, z]], .0026, '#b59a6c', mL, 3);
      }
      harness();
    }
    if (o.garb === 'ranger') {
      lowerSkirt(.575, cloth, mW, .008, a => Math.abs(Math.sin(a * 4)) * .012, (u, v) => .8 + .25 * Math.sin(u * TAU * 6 + 1));
      if (st) {
        /* laced at the chest */ for (let i = 0; i < 4; i++) {
          const y = 1.3 + i * .034, z = tor(0, y, .034 + g(y - 1.3, .115) * .03)[2];
          for (const s of [-1, 1]) roll([[-.016 * s, y - .011, z], [0, y, z + .004], [.016 * s, y + .011, z]], .0026, '#b59a6c', mL, 3);
        }
      }
    }
  } else if (arm === 'robe' || arm === 'gown') longSkirt();
  else if (arm === 'none') { if (o.rag) lowerSkirt(.6, o.rag, mW, -.004, a => Math.abs(Math.sin(a * 5.3)) * .09, (u, v) => .75 + .3 * Math.sin(u * TAU * 6 + 1)); }
  else { // a plain tunic
    lowerSkirt(.64, cloth, mW, .012, a => o.torn ? Math.abs(Math.sin(a * 5.3 + seed)) * .1 : Math.sin(a * 5) * .006,
        (u, v) => .82 + .25 * Math.sin(u * TAU * 6 + 1));
    roll(Array.from({ length: 7 }, (_, i) => { const y = 1.5 - i * .02; return tor(0, y, .012); }), .003, cloth2, mW, 3);
    if (o.torn) for (const [a0, y0, R] of [[.35, 1.24, .1], [-.5, 1.1, .07], [.15, 1.4, .06]]) add(sheet(18, 5, (u, v) => {
      const q = u * TAU, k = v * R * (1 + .35 * Math.sin(q * 3 + a0 * 9) + .2 * Math.sin(q * 5)) * (Math.sin(q) < 0 ? 1.5 : 1);
      return tor(a0 + Math.cos(q) * k * 6, y0 + Math.sin(q) * k, .0145 - v * .002);
    }, { wrap: true, c: [0, null, -.4], tint: (u, v) => lerp(.45, 1.1, v) }), '#2c0f0a', [0, .6, 0, 13],
      torsoW); else add(ring((a, y, u, v) => {
        const p = tor(a, .94, .017), fl = 1.24 + .05 * Math.sin(a * 6 + 1); return [p[0] * fl, .64 + v * .022 + Math.sin(a * 5) * .006, p[2] * fl * 1.14];
      }, 0, 1, 56, 1, { th: .004 }), trim, mW, skirtW);
  }
  /** Everything that hangs to the floor: robes with wide sleeves, and gowns with a fitted bodice. */
  function longSkirt() {
    const gown = arm === 'gown', hem = .075, H0 = .99 - hem, fl = gown ? .85 : .62, band = o.trim || cloth2;
    SK = (a, y, e) => {
      const k = clamp((.99 - y) / H0, 0, 1.02), p = tor(a, .94, .016), f = (Math.sin(a * 8 + 1.3) * .6 + Math.sin(a * 13 + y * 2) * .4) * .02 * k ** .7,
          R = 1 + (gown ? k ** .75 : k) * fl;
      return [p[0] * R + Math.sin(a) * (f + e), y, p[2] * R * lerp(1, 1.2, k) + Math.cos(a) * (f + e) - k * .015];
    };
    const at = (u, v, e = 0) => {
      const a = u * TAU, y = lerp(hem + (o.torn ? Math.abs(Math.sin(a * 5.3 + 1) * Math.sin(a * 2.1)) * .2 : 0), .99, v);
      return SK(a, y + Math.sin(a * 5) * .008 * (1 - v), e);
    },
      sh = (u, v) => {
        const a = u * TAU; return (.82 + (Math.sin(a * 8 + 1.3) * .6 + Math.sin(a * 13 + 1) * .4) * .3 * (1 - v) ** .5) * lerp(.72, 1, clamp(v * 5, 0, 1));
      };
    add(sheet(84, 22, at, { wrap: true, th: .004, both: true, tint: sh }), cloth, mW, robeW);
    add(sheet(84, 2, (u, v) => at(u, .012 + v * (gown ? .02 : .042), .0035), { wrap: true, tint: sh }), band, mW, robeW);
    if (gown) { // laced bodice, and a linen shift at the neck and cuffs
      const bc = o.bodice || cloth2;
      add(ring((a, y) => { const p = tor(a, y, .013); return p; }, .985, 1.335, 44, 12, {
        th: .005, tint: (u, v) => .9 + .12 * Math.cos(u * TAU * 8)
      }), bc, mW, torsoW);
      add(ring((a, y, u, v) => { const p = tor(a, 1.335, .015); return [p[0], 1.33 + v * .012, p[2]]; }, 0, 1, 40, 1, { th: .005 }), '#a99c84', mW, 3);
      for (const s of [-1, 1]) add(sheet(3, 8, (u, v) => {
        const t = v * PI, q = tor(s * .75, 1.335, .014), w = tor(s * 2.4, 1.335, .014), y = 1.335 + Math.sin(t) * .15,
            x = lerp(q[0], w[0], v) - s * Math.sin(t) * .035 + s * (u - .5) * .042, z = lerp(q[2], w[2], v);
        return [x, y, z];
      }, { th: .005, c: [0, 1.3, 0] }), bc, mW, 3);
      for (let i = 0; i < 7; i++) {
        const y = 1.04 + i * .042, z = tor(0, y, .021)[2];
        for (const s of [-1, 1]) roll([[-.017 * s, y - .015, z], [0, y, z + .003], [.017 * s, y + .015, z]], .0024, '#c2b28c', mL, y > 1.2 ? 3 : 2);
      }
    } else {
      for (const [s, S, E] of SIDE) {
        const c = [s * .24, null, 0], q = o.tight ? .35 : 1, sl = (a, y, e = 0) => {
          const k = smooth(clamp((1.24 - y) / .3, 0, 1)) * q,
              p = armP(s, a, y, .011 + k * (o.garb === 'mage' ? .034 + .078 * Math.max(0, -Math.cos(a)) : .028 + .034 * Math.max(0, -Math.cos(a))) + Math.sin(a * 5 + y * 14) * .0035 + e);
          return p;
        };
        add(ring((a, y) => sl(a, y), .915, 1.497, 24, 20, {
          c, th: .004, both: true, tint: (u, v) => .82 + .22 * Math.sin(u * TAU * 5 + lerp(.915, 1.497, v) * 14)
        }), cloth, mW, armW(S, E));
        add(ring((a, y) => sl(a, y, .003), .915, .95, 24, 2, { c }), band, mW, E);
      }
      if (!o.plain) for (const s of [-1, 1]) {
        const w = (u, y) => s * (.05 + (u - .5) * .17);
        add(sheet(4, 26, (u, v) => {
          const y = lerp(.13, o.mantle ? 1.385 : 1.47, v), a = w(u, y) + s * .12;
          return y > .985 ? tor(a, y, .019) : SK(a * lerp(1, .8, (.985 - y) / .9), y, .008);
        }, { th: .003, tint: (u, v) => .9 + .1 * Math.sin(v * 50) }), band, mW, (x, y) => y < .97 ? robeW(x, y) : torsoW(x, y));
      }
      if (o.sigil) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
        const y = 1.38 - i * .19, a = s * .17, p = y > .985 ? tor(a, y, .0245) : SK(a * .85, y, .0125); stud(p, BRASS, y > .985 ? 3 : robeW, .0085);
      }
    }
  }
  /** Joins the sleeves of soft clothes to the body, so that the shoulders slope as cloth does. */
  function yoke() {
    const w = (x, y) => [3, x < 0 ? 6 : 9, smooth(clamp((Math.abs(x) - .11) / .1, 0, 1)) * .9];
    add(sheet(44, 10, (u, v) => {
      const a = u * TAU, S = Math.abs(Math.sin(a)), k = v ** .8,
          x = Math.sin(a) * lerp(.066, lerp(.17, .234 + sx + .069 * ar, S ** 1.2), k) * (1 - smooth(clamp((v - .8) / .2, 0, 1)) * .1 * S),
          z = -.012 + Math.cos(a) * lerp(.066, lerp(.138, .125 * ar, S ** 2), k), y = 1.524 - lerp(v * .135, .14 * v ** 2.4, S * S);
      return [x, y, z];
    }, { wrap: true, th: .003, tint: (u, v) => .9 + .1 * Math.sin(u * TAU * 6) * v }), o.bareArms || arm !== 'gown' ? cloth : cloth, mW, w);
  }
  function mantle() {
    const wz = o.garb === 'mage' ? .014 : 0, at = (u, v, e = 0) => {
      const a = u * TAU, k = smooth(clamp(v * 1.3, 0, 1)), f = Math.sin(a * 9 + 1) * .006 * v;
      return [Math.sin(a) * (lerp(.082, .262 * tw + sx, k ** (wz ? .72 : 1)) + wz * k + f + e),
          1.525 - v * .165 - Math.max(0, Math.cos(a)) * v * .055 - Math.max(0, -Math.cos(a)) * v * .03,
          -.012 + Math.cos(a) * (lerp(.08, .176, k) + wz * k + f + e)];
    }, w = (x, y) => [3, x < 0 ? 6 : 9, clamp((Math.abs(x) - .13) / .1, 0, .65)];
    add(sheet(48, 9, (u, v) => at(u, v), {
      wrap: true, th: .005, both: true, tint: (u, v) => .85 + .18 * Math.sin(u * TAU * 9 + 1) * v
    }), o.mantleC || (o.garb === 'mage' ? shade(cloth, .72) : cloth2), mW, w);
    add(sheet(48, 1, (u, v) => at(u, .9 + v * .1, .003), { wrap: true }), o.trim || BRASS, mW, w);
  }
  function apron() {
    const lea = o.sex === 'm', c = lea ? '#4a3323' : '#8d8069', m = lea ? mL : mW, lo = arm === 'gown' ? .3 : .52;
    add(sheet(20, 16, (u, v) => {
      const y = lerp(lo, .99, v), a = (u - .5) * 2 * lerp(.82, .95, v); return SK(a, y, .012 + (1 - v) * .006);
    }, { th: .004, tint: (u, v) => .85 + .15 * Math.sin(u * 17 + v * 5) }), c, m, arm === 'gown' ? robeW : skirtW);
    add(sheet(10, 8, (u, v) => { const y = lerp(.985, 1.33, v), a = (u - .5) * 2 * lerp(.95, .5, v); return tor(a, y, .024); }, { th: .004 }), c, m, torsoW);
    for (const s of [-1, 1]) roll(Array.from({ length: 9 }, (_, i) => {
      const t = i / 8, a = s * lerp(.48, 1.9, t); return tor(a * (t > .5 ? 1.15 : 1), 1.325 + Math.sin(t * PI) * .17, .034);
    }), .006, c, m, 3);
  }
  function pendant() {
    const z = y => tor(0, y, plate ? .062 : arm === 'chain' ? .05 : .043 + g(y - 1.3, .115) * .02)[2];
    for (const s of [-1, 1]) roll([[s * .062, 1.49, .062], [s * .05, 1.43, z(1.42) - .012], [s * .025, 1.35, z(1.35)], [0, 1.31, z(1.31)]], .0028, BRASS, mB,
        3);
    const Z = z(1.28);
    add(sheet(18, 3, (u, v) => {
      const a = u * TAU, R = .003 + v * .031; return [Math.sin(a) * R, 1.277 + Math.cos(a) * R, Z + .004 - v * .003];
    }, { wrap: true, th: .005, c: [0, 1.277, 0] }), BRASS, mB, 3);
    add(tube(Array.from({ length: 18 }, (_, i) => [Math.sin(i / 18 * TAU) * .033, 1.277 + Math.cos(i / 18 * TAU) * .033, Z + .001]), .0042, 6, { closed: true }),
        '#b08a48', mB, 3);
    add(sheet(6, 6, (u, v) => {
      const w = v < .15 ? .016 : lerp(.0125, .005, smooth(clamp((v - .15) / .8, 0, 1))); return [(u - .5) * 2 * w, 1.262 + v * .032, Z + .0075];
    }, { th: .003, c: [0, 1.277, 0] }), '#e0c078', mB, 3);
  }
  function surcoat(lo = .56, up = 0) { // a cloth coat over the mail, open at the sides
    const chest = (y, a) => up + (iron && !knight || arm === 'splint' ? g(y - 1.3, .115) * .03 * Math.cos(a) ** 2 : 0);
    for (const bk of [0, 1]) {
      const at = (u, v) => {
        const y = lerp(lo, 1.485, v), hw = y > 1.02 ? lerp(.98, .62, smooth(clamp((y - 1.02) / .44, 0, 1))) : lerp(.98, .8, clamp((1.02 - y) / .4, 0, 1)),
            a = (u - .5) * 2 * hw;
        if (y > .985) {
          const p = tor(a + bk * PI, y - g(a, .32) * (bk ? .004 : .05) * clamp((y - 1.36) / .12, 0, 1),
              .023 + chest(y, a) + g(y - 1.06, .05) * .01 + Math.sin(a * 9 + y * 13) * .002);
          return p;
        }
        const k = (.985 - y) / .36, p = tor(a + bk * PI, .94, .031 + up * 1.6), tuck = bk && o.cloak, fl = 1 + k * (tuck ? .1 : plate ? .5 : .27);
        return [p[0] * fl, y + Math.sin(a * 6) * .005 * k, p[2] * fl * lerp(1, tuck ? .92 : 1.16, k) + Math.sin(a * 8 + 1) * .008 * k * (bk ? -1 : 1)];
      };
        add(sheet(16, 20, at, {
          th: .004, tint: (u, v) => (.86 + .16 * Math.sin((u - .5) * 16 + v * 9)) * (v < .06 ? lerp(.55, 1, v / .06) : 1)
        }), cloth, mW, (x, y) => y < .97 ? skirtW(x, y) : torsoW(x, y));
        for (const e of [0, 1]) roll(Array.from({ length: 24 }, (_, i) => at(e, i / 23)), .0042, trim, mW, (x, y) => y < .97 ? skirtW(x, y) : torsoW(x, y));
        if (!bk) {
          bellBadge(at, lo);
          if (o.garb === 'cleric') for (const s of [-1, 1]) {
            const w = (u, v, e) => {
              const p = at(.5 + s * lerp(.13, .2, clamp((v - .75) / .25, 0, 1)) + (u - .5) * .085, lerp(.09, .985, v)); return [p[0], p[1], p[2] + e];
            };
            add(sheet(2, 20, (u, v) => w(u, v, .006), { th: .003, tint: (u, v) => .88 + .12 * Math.sin(v * 40) }), '#a89a7c', mW, (x, y) => y < .97
                ? skirtW(x, y) : torsoW(x, y));
            for (const v of [.02, .07]) add(sheet(3, 1, (u, q) => w(u, v + q * .02, .0075), { th: .002 }), trim, mB, skirtW);
          }
        }
        }
      }
  function bellBadge(at, lo = .56) {
    const B = t => t < .12 ? .034 : t < .2 ? .031 : lerp(.026, .012, smooth(clamp((t - .2) / .75, 0, 1))), P = (x, y, e) => {
      const p = at(.5 + x * 2.6, (y - lo) / (1.485 - lo)); return [p[0], p[1], p[2] + e];
    };
    add(sheet(8, 10, (u, v) => P((u - .5) * 2 * B(v), 1.255 + v * .085, .004), { c: [0, 1.29, 0], th: .002 }), o.trim || '#b9a26c', mW, 3);
    roll([P(-.009, 1.341, .005), P(-.006, 1.353, .005), P(.006, 1.353, .005), P(.009, 1.341, .005)], .003, o.trim || '#b9a26c', mW, 3);
    stud(P(0, 1.246, .005), o.trim || '#b9a26c', 3, .0075);
  }
  function harness() {
    if (o.garb === 'ranger' || tabard) return;
    const s0 = o.shield ? 1 : -1, P = Array.from({ length: 26 }, (_, i) => {
      const t = i / 25 * TAU, a = t, y = 1.235 - Math.sin(a + .0) * .2 * s0 * (Math.cos(a) > 0 ? 1 : 1);
      return tor(a, clamp(y, 1.04, 1.44), .038 + g(y - 1.3, .115) * .004);
    });
    add(tube(P, .0165, 6, { closed: true, flat: .22, up: p => [p[0], 0, p[2] * 1.4] }), LEATH, mL, (x, y) => torsoW(x, y)); const q = P[0];
    add(tube(Array.from({ length: 14 }, (_, i) => [q[0] + Math.sin(i / 14 * TAU) * .021, q[1] + Math.cos(i / 14 * TAU) * .021, q[2] + .008]), .0045, 6, { closed: true }),
        BRASS, mB, 3);
  }

  if (tabard) surcoat(o.garb === 'cleric' ? .42 : .5, arm === 'chain' ? 0 : arm === 'scale' ? .021 : plate ? .026 : .012);
  if (o.garb === 'fighter' && !plate && arm !== 'chain' && arm !== 'robe') sash();
  /** A length of cloth wound round the waist under the belt, with one end hanging at the hip. */
  function sash() {
    const e = arm === 'scale' ? .024 : .02;
    add(ring((a, y) => tor(a, y, e + Math.sin(a * 3 + y * 95) * .0035), .955, 1.055, 44, 8, {
      th: .005, tint: (u, v) => .8 + .22 * Math.sin(u * TAU * 3 + v * 9.5)
    }), cloth, mW, 1);
    add(sheet(5, 12, (u, v) => {
      const y = lerp(.52, .99, v), k = (.99 - y) / .35, p = tor(-.62 + (u - .5) * .34 * lerp(1.25, .7, v), .94, .034), fl = 1 + k * .27;
      return [p[0] * fl, y + (u - .5) * .04 * (1 - v), p[2] * fl * lerp(1, 1.12, k) + Math.sin(u * 7) * .005];
    }, { th: .004, tint: (u, v) => (.82 + .2 * Math.sin(u * 9)) * lerp(.75, 1, v) }), cloth, mW, skirtW);
  }

  // ---- belts, pouch and scabbard ----
  if (o.mantle && arm === 'robe') mantle(); else if (!padded && arm !== 'none' && !o.bones) yoke(); if (o.apron) apron(); if (o.holy && arm !== 'chain' && !tabard) pendant();
  const bo = tabard && arm !== 'chain' ? (plate ? .068 : .058) : o.garb === 'fighter' && !plate && arm !== 'chain' ? .036 : plate ? .038 : arm === 'chain'
      ? .041 : arm === 'cloth' ? .018 : arm === 'robe' || arm === 'gown' ? .026 : .03;
  if (arm === 'robe') rope(); else if (arm !== 'gown' && arm !== 'none') {
    add(ring((a, y) => tor(a, y, bo), .966, 1.004, 40, 2, { th: .007, tint: (u, v) => v > .3 && v < .7 ? 1.1 : .75 }), LEATH, mL, 1);
    const p = tor(0, .985, bo + .007); add(buckle(), BRASS, mB, 1, mat(...p, 0, 0, 0, 1.55));
    add(sheet(2, 6, (u, v) => {
      const y = lerp(.86, .975, v); return [.028 + (u - .5) * .024 + (1 - v) * .006, y, p[2] - .002 + (1 - v) * .014];
    }, { th: .005 }), LEATH, mL, skirtW);
  }
  const isSword = ['longsword', 'broadsword', 'shortsword', 'scimitar'].includes(o.wpn), hip = (a, y, e) => tor(a, y, bo + e);
  function rope() {
    const c = o.rope || (o.garb === 'mage' ? '#5c5240' : '#8a7752'), m = [0, .85, 0, 14];
    for (const d of [0, .017]) add(tube(Array.from({ length: 40 }, (_, i) => tor(i / 40 * TAU, .985 + d + Math.sin(i) * .001, bo)), .0085, 6, {
      closed: true, tint: t => .75 + .3 * Math.sin(t * 250) ** 2
    }), c, m, 1);
    for (const [x, L] of [[.045, .36], [.068, .29]]) {
      const z = y => SK(x * 5, y, .014)[2];
      add(tube(Array.from({ length: 9 }, (_, i) => {
        const y = .99 - i / 8 * L; return [x + Math.sin(i) * .003, y, y > .98 ? tor(.3, .985, bo + .006)[2] : z(y)];
      }), t => t > .9 ? .013 : .0072, 6, { tint: t => .75 + .3 * Math.sin(t * 60) ** 2 }), c, m, robeW);
    }
  }
  function tome() {
    const p = hip(1.2, .9, .05), M = mat(p[0] + .012, p[1] - .035, p[2], .08, 1.2, .06);
    add(rbox(.12, 3), '#4a1f1a', mL, 1, M.clone().multiply(mat(0, 0, 0, 0, 0, 0, .125, .165, .045)));
    add(rbox(.1, 3), '#b9a985', mW, 1, M.clone().multiply(mat(.004, 0, 0, 0, 0, 0, .125, .152, .034)));
    for (const y of [-.06, .06]) for (const x of [-.045, .045]) add(once('stud', () => new THREE.SphereGeometry(1, 6, 4)), BRASS, mB, 1,
        M.clone().multiply(mat(x, y, .022, 0, 0, 0, .008)));
    add(tube([[-.015, .08, 0], [-.012, .14, -.02], [.012, .14, -.02], [.015, .08, 0]], .006, 5), LEATH, mL, 1, M); const q = hip(-1.25, .92, .045);
    add(sheet(12, 8, (u, v) => {
      const a = u * TAU; return [Math.sin(a) * .024, (v - .5) * .24, Math.cos(a) * .024];
    }, { wrap: true }), '#5a3d26', mL, 1, mat(q[0], q[1] - .05, q[2], .25, 0, .12));
    for (const y of [-.115, .115]) add(rbox(.3, 3), BRASS, mB, 1, mat(q[0], q[1] - .05, q[2], .25, 0, .12).multiply(mat(0, y, 0, 0, 0, 0, .056, .022, .056)));
    for (let i = 0; i < 2; i++) {
      const e = hip(-.62 + i * .3, .94, .035);
      add(rbox(.45, 5), i ? '#5a1c2c' : '#1f4a4a', [0, .12, .25, 0], 1, mat(e[0], e[1], e[2], 0, 0, 0, .032, .048, .032));
      add(rbox(.3, 3), '#8a7250', mWood, 1, mat(e[0], e[1] + .03, e[2], 0, 0, 0, .014, .022, .014));
    }
  }
  if (o.book) tome(); else if (!o.noGear) {
    const p = hip(-1.05, .945, .022); add(rbox(.25, 5), '#523722', mL, 1, mat(p[0], p[1] - .012, p[2], 0, -1.0, 0, .085, .09, .046));
    add(rbox(.3, 4), '#5e4029', mL, 1, mat(p[0] - .004, p[1] + .014, p[2] + .005, .12, -1.0, 0, .09, .05, .05));
    stud([p[0] - .024, p[1] - .004, p[2] + .024], BRASS, 1, .007);
  }
  if (isSword) {
    const L = {
      longsword: .82, broadsword: .78, shortsword: .55, scimitar: .8
    }[o.wpn], q = hip(1.42, .95, .03), M = mat(q[0] + .012, q[1] + .015, q[2] + .03, .72, 0, .1);
    add(ring((a, y) => tor(a, y - Math.sin(a) * .034 - .012, bo + .006), .955, .981, 40, 1, { th: .006 }), DLEA, mL, 1);
    const sc = (h, e) => (u, v) => {
      const a = u * TAU, y = -h[0] - v * (h[1] - h[0]), t = -y / L, k = (1 - t * .32) * (t > .97 ? .6 : 1);
      return [Math.sin(a) * (.0125 + e), y, Math.cos(a) * (.031 * k + e)];
    };
    add(sheet(10, 10, sc([0, L], 0), { wrap: true, c: [0, null, 0] }), '#2b1d15', mL, 1, M);
    add(sheet(10, 3, sc([-.004, .05], .003), { wrap: true, th: .004 }), o.wplus ? BRASS : IRON, o.wplus ? mB : mI, 1, M);
    add(sheet(10, 4, sc([L - .1, L + .012], .0025), { wrap: true, th: .004 }), o.wplus ? BRASS : IRON, o.wplus ? mB : mI, 1, M);
    add(sheet(10, 1, sc([.2, .222], .003), { wrap: true, th: .003 }), BRASS, mB, 1, M);
  }
  else if (!o.noGear && !o.book) {
    const p = hip(1.25, .94, .016), M = mat(p[0], p[1], p[2], .12, 1.2, 0);
    add(sheet(8, 6, (u, v) => {
      const a = u * TAU, y = -v * .2, k = 1 - v * .65; return [Math.sin(a) * .017 * k, y, Math.cos(a) * .008];
    }, { wrap: true }), '#2b1d15', mL, 1, M);
    add(rbox(.3, 3), '#5a4028', mWood, 1, M.clone().multiply(mat(0, .045, 0, 0, 0, 0, .021, .09, .019)));
    add(rbox(.3, 3), IRON, mI, 1, M.clone().multiply(mat(0, .003, 0, 0, 0, 0, .055, .012, .018)));
  }

  // ---- head and helmet ----
  const HS = [].concat(o.headS || 1), hs = HS[0] * (fem ? .97 : 1), HM = mat(0, 1.58, .01).multiply(mat(0, 0, 0, 0, 0, 0, hs, HS.at(-1) * (fem ? .97 : 1), hs)),
    hat = o.garb === 'mage' && !o.helm,
    neckW = (x, y, z) => y > 1.55 ? [4, 5, clamp((y - 1.545 + Math.max(0, z) * .55) / .05, 0, 1)] : [3, 4, clamp((y - 1.46) / .07, 0, 1)];
  const H = (q, c, mr, bone, m) => b.add(q, m ? HM.clone().multiply(m) : HM, c, mr, bone === 'neck' ? neckW : bone === 'nape' ? (x, y) => [3, 5, clamp((y - 1.42) / .2, 0, 1)] : bone || 5);
  if (o.void) {
    const S = new THREE.SphereGeometry(1, 12, 9); H(S, '#010102', [0, 1, 0, 0], 5, mat(0, .11, -.01, 0, 0, 0, .066, .1, .07));
    for (const s of [-1, 1]) H(S, o.eye, [0, .4, 5, 0], 5, mat(s * .026, .118, .062, 0, 0, s * .35, .0105, .0055, .006));
  }
  else if (o.bones) bones(b, H, o); else if (o.ghoul) ghoulHead(H, skin); else head(H, {
    ...o, skin, seed: Math.abs(seed) % 9973 + 1, hairOn: !o.helm && !o.bald && !o.hood && !o.kerchief, boy: o.child && !fem,
      ears: ['elf', 'halfelf', 'gnome', 'halfling'].includes(o.race) && (!o.helm || o.helm === 'cap'),
      tail: (fem || o.mane) && !o.kerchief && !o.hood && !(o.helm && o.hairdo === 'bun'), style: hat ? 'hat' : o.tonsure ? 'tonsure' : o.long ? 'long' : 0
  });
  if (o.kerchief) H(once('scarf', () => {
    const f = (x, y, z) => {
      let d = ell(x, y, z, 0, .152, -.018, .086, .099, .108); d = smin(d, ell(x, y, z, 0, .075, -.085, .055, .05, .035), .04);
      d += Math.sin(x * 60 + y * 30) * .0012; d = smax(d, -(d + .024), .003); d = smax(d, z - .012 - (y - .1) * .85, .006);
      d = smax(d, .042 - y + Math.max(0, z) * .4, .006);
      return smin(d, smin(cap(x, y, z, -.012, .062, -.125, -.03, .01, -.13, .014, .007), cap(x, y, z, .012, .062, -.125, .026, 0, -.128, .014, .006), .01),
          .01);
    };
    return sculpt(f, lines(-.11, [.11, .0085]), lines(-.03, [.27, .0085]), lines(-.16, [.12, .0085]));
  }), o.kerchief, mW);
  if (o.hood) H(hoodUp(), o.hoodC || cloth, mW, (x, y) => [3, 5, clamp((y - 1.5) / .08, 0, 1)]);
  if (o.helm) helmet(); if (hat) wizardHat();
  /** A tall felt hat with a broad brim. Years of weather have bent the point backwards. */
  function wizardHat() {
    const c = shade(cloth, .64), n = 30, C = [[0, .178, -.012]], A = [], tilt = t => -.1 + t * .35 + smooth(clamp((t - .42) / .45, 0, 1)) * 1.05;
    for (let i = 0; i <= n; i++) {
      const p = tilt(i / n); A.push(p); const q = C[i]; C.push([q[0] + Math.sin(i * .3) * .0009, q[1] + Math.cos(p) * .4 / n, q[2] - Math.sin(p) * .4 / n]);
    }
    const rad = t => (1 - t) ** .86 * (1 + .1 * Math.sin(t * 27 + .6) * smooth(clamp((t - .16) / .2, 0, 1))) + .02 * (1 - t) + .035 * t,
      P = (a, t, e = 0) => {
        const i = Math.min(n, Math.round(t * n)), p = A[i], q = C[i], R = rad(t) * (1 + .03 * Math.sin(a * 3 + t * 11)), x = .101 * R + e, z = .12 * R + e;
        return [q[0] + Math.sin(a) * x, q[1] + Math.sin(p) * Math.cos(a) * z, q[2] + Math.cos(p) * Math.cos(a) * z];
      };
    H(sheet(40, n, (u, v) => P(u * TAU, v), { wrap: true, th: .004, tint: (u, v) => .84 + .2 * Math.sin(v * 27 + .6 + Math.sin(u * TAU) * .8) }), c, mW);
    const brim = (u, v) => {
      const a = u * TAU, p = P(a, 0, -.003), k = v * (.122 + .012 * Math.sin(a * 2 + 1)), s = Math.sin(a), q = Math.cos(a);
      return [p[0] + s * k, p[1] - .004 + Math.sin(v * 2.2) * .008 - v * v * (.03 + .02 * s * s) + Math.sin(a * 3 + .8) * .012 * v * v, p[2] + q * k];
    };
    H(sheet(56, 8, brim, { wrap: true, th: .006, both: true, c: [0, -9, 0], inner: .55, tint: (u, v) => .82 + .16 * v + .05 * Math.sin(u * 40) }), c, mW);
    H(tube(Array.from({ length: 56 }, (_, i) => brim(i / 56, 1)), .0052, 6, { closed: true }), shade(cloth, .55), mW);
    H(sheet(40, 3, (u, v) => { const p = P(u * TAU, v * .075, .003); return p; }, { wrap: true, th: .003 }), LEATH, mL); const q = P(.5, .04, .007);
    H(buckle(), BRASS, mB, 5, mat(q[0], q[1], q[2], -.1, .5, 0, 1.15));
  }
  function helmet() {
    const lea = o.helm === 'cap', great = o.helm === 'greathelm', col = lea ? '#4f3522' : STEEL, m = lea ? mL : mS, tr = o.plus || great ? BRASS : DARK, tm = o.plus || great ? mB : mI;
    const dome = (a, t, e = 0) => { const q = t * PI / 2, k = Math.cos(q) ** .82; return [Math.sin(a) * (.0885 + e) * k, .148 + Math.sin(q) * (.118 + e), -.009 + Math.cos(a) * (.107 + e) * k]; };
    if (!great) {
      H(sheet(32, 12, (u, v) => dome(u * TAU, v, lea ? g(Math.sin(u * TAU * 2), .1) * .002 : g(Math.sin(u * TAU), .13) * .005 * Math.min(1, v * 4)), {
        wrap: true, th: .005, c: [0, .12, 0], tint: (u, v) => .9 + v * .1
      }), col, m);
      H(sheet(32, 2, (u, v) => {
        const a = u * TAU, p = dome(a, 0, .0045); return [p[0], .136 + v * .026 + g(Math.sin(a / 2), .3) * .006, p[2]];
      }, { wrap: true, th: .005 }), lea ? DLEA : tr, lea ? mL : tm);
      for (let i = 0; i < 14; i++) {
        const a = i / 14 * TAU + .22, p = dome(a, 0, .009);
        H(once('stud', () => new THREE.SphereGeometry(1, 6, 4)), lea ? BRASS : STEEL, mB, 5,
            mat(p[0], .149 + g(Math.sin(a / 2), .3) * .006, p[2], 0, 0, 0, .005));
      }
      if (lea) for (const s of [-1, 1]) H(sheet(6, 6, (u, v) => {
        const a = s * lerp(1.05, 2.0, u), p = dome(a, 0, .002), k = 1 - v; return [p[0] * (1 - k * .1), .142 - k * (.085 - Math.abs(u - .5) * .05), p[2]];
      }, { th: .005 }), '#3f2a1b', mL);
      else { // nose guard, cheek plates and a curtain of mail
        H(sheet(4, 8, (u, v) => {
          const y = lerp(.074, .16, v), x = (u - .5) * lerp(.026, .02, v); return [x, y, .107 + (1 - v) * .0135 - Math.abs(x) * .35];
        }, { th: .005 }), tr, tm);
        for (const s of [-1, 1]) {
          H(sheet(8, 9, (u, v) => {
            const y = lerp(.018, .142, v), a = s * lerp(1.0 - g(y - .1, .024) * -.32 - (y < .07 ? (.07 - y) * 4.2 : 0), 1.85, u), k = 1 - (1 - v) * .14;
            return [Math.sin(a) * .0925 * k, y, -.006 + Math.cos(a) * .106 * k];
          }, { th: .004 }), STEEL, mS);
        }
          b.add(sheet(30, 12, (u, v) => {
            const a = lerp(.62, TAU - .62, u), y = 1.73 - (1 - v) * .29, k = clamp((1.6 - y) / .15, 0, 1), w1 = lerp(.093, .155, smooth(k)) * hs,
                d = lerp(.106, .135, smooth(k)) * hs;
            return [Math.sin(a) * w1 * (1 + Math.sin(a * 9) * .03 * k), y + (a < 1.2 || a > TAU - 1.2 ? .0 : 0), .004 - k * .018 + Math.cos(a) * d];
          }, { th: .003, tint: (u, v) => .75 + .3 * Math.sin(u * TAU * 8) ** 2 }), null, MAILC, mM,
            (x, y) => y > 1.6 ? [5, 5, 0] : [3, 5, clamp((y - 1.46) / .14, 0, 1)]);
        }
    } else {
      const K = [[-.052, .088, .112, .004], [.03, .094, .12, .004], [.12, .096, .118, 0], [.2, .088, .106, -.006], [.245, .062, .076, -.01],
          [.268, .012, .014, -.01]],
        P = (a, y, e = 0) => {
          const [rx, rz, cz] = curve(K, y), kl = g(Math.sin(a / 2), .11) * (y < .2 ? 1 : 0);
          return [Math.sin(a) * (rx + e), y, cz + Math.cos(a) * (rz + e) + kl * .013];
        };
      H(sheet(36, 18, (u, v) => {
        const y = lerp(-.052, .268, v), a = u * TAU; return P(a, y - (v < .02 ? g(Math.sin(a / 2), .5) * .018 : 0));
      }, { wrap: true, th: .005, c: [0, .1, 0], tint: (u, v) => .82 + .22 * Math.sin(v * 3) }), STEEL, mS);
      for (const s of [-1, 1]) {
        const S = Array.from({ length: 9 }, (_, i) => P(s * lerp(.13, .8, i / 8), .1195, .0015));
        H(tube(S, t => .0062 * Math.sin(clamp(t * .9 + .08, 0, 1) * PI) ** .4, 6, { flat: .9, up: () => [0, 1, 0] }), '#030303', [0, 1, 0, 0]);
        for (const d of [-.0092, .0092]) H(tube(S.map(p => [p[0] * 1.012, p[1] + d, p[2] + .002]), .0036, 6), tr, tm);
        for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) H(once('hole', () => new THREE.SphereGeometry(1, 6, 4)), '#030303', [0, 1, 0, 0], 5,
            mat(...P(s * (.24 + i * .125), .072 - j * .02, .0004), 0, 0, 0, .0038));
      }
      H(tube(Array.from({ length: 12 }, (_, i) => P(0, lerp(-.045, .205, i / 11), .002)), .0085, 6, { flat: .5, up: () => [0, 0, 1] }), tr, tm);
      H(tube(Array.from({ length: 36 }, (_, i) => P(i / 36 * TAU, .205, .002)), .0058, 6, { closed: true }), tr, tm);
      H(tube(Array.from({ length: 36 }, (_, i) => {
        const a = i / 36 * TAU; return P(a, -.05 - g(Math.sin(a / 2), .5) * .018 + .0001);
      }), .0055, 6, { closed: true }), tr, tm);
    }
  }

  // ---- cloak with a fur mantle ----
  if (o.cloak) cloak(); else if (o.fur && o.garb === 'fighter' && padded && !plate && arm !== 'chain') furs();
  function cloak() {
    const at = (u, v) => {
      const q = (u - .5) * 2, a = q * lerp(1.72, 1.28, smooth(v)), rag = v > .97 ? Math.abs(Math.sin(u * 47)) * .03 + Math.abs(Math.sin(u * 19 + 1)) * .03 : 0,
          y = 1.512 - v * 1.3 + rag - Math.abs(q) ** 3 * .035 * (1 - v), sh = lerp(.0, 1, smooth(clamp(v / .13, 0, 1))),
          rx = lerp(.12, .262 * tw + sx, sh) * (1 + v * .3), rz = lerp(.1, .165, sh) + v * .1,
          f = Math.sin(q * 15 + Math.sin(v * 3) * .6) * .021 * smooth(clamp(v * 1.7 - .1, 0, 1));
      return [Math.sin(a) * (rx + f), y, -.012 - Math.cos(a) * (rz + f) - v * .035];
    };
    const cw = (x, y) => y > 1.36 ? [3, 18, clamp((1.44 - y) / .08, 0, 1)] : y > .95 ? [18, 19, clamp((1.3 - y) / .3, 0, 1)]
        : [19, 20, clamp((.92 - y) / .3, 0, 1)];
    add(sheet(46, 18, at, {
      th: .005, c: [0, null, .1], inner: .5,
        tint: (u, v) => (.72 + .34 * Math.sin((u - .5) * 30 + Math.sin(v * 3) * .6 + .9)) * lerp(1, .6, smooth(clamp((v - .8) / .2, 0, 1)))
    }), o.cloak, mW, cw);
    if (o.cowl) { if (!o.hood && !(o.mantle && arm === 'robe')) add(hoodDown(), o.cloak, mW, 3, mat(0, 0, 0, 0, 0, 0, 1 + (tw - 1) * .5, 1, 1)); return; }
    furs();
  }
  function furs() {
    const F = [];
    for (let j = 4; j >= 0; j--) for (let i = 0; i < 34; i++) {
      const a = PI + ((i + j % 2 * .5) / 33 - .5) * 3.9, k = j / 4, rx = lerp(.095, .222 * tw + sx, k), rz = lerp(.085, .142, k),
          y = 1.53 - k * .068 + Math.cos(a) * -.004, p = [Math.sin(a) * rx, y, -.012 + Math.cos(a) * rz], l = .055 + r() * .03, sw = (r() - .5) * .03,
          sh = .65 + r() * .6;
      F.push(tube([p, [p[0] + Math.sin(a) * l * .42 + sw * .4, y - .004, p[2] + Math.cos(a) * l * .42], [p[0] + Math.sin(a) * l * .55 + sw, y - l * .85, p[2] + Math.cos(a) * l * .55]],
          t => .019 * (1 - t ** 1.6 * .95), 5, {
        flat: .5, up: () => [Math.sin(a), .6, Math.cos(a)], tint: t => sh * lerp(.55, 1.2, t)
      }));
    }
    add(merge(F), o.fur || '#40362e', mFur, 3);
    const q = tor(0, 1.43, .056);
    for (const s of [-1, 1]) {
      const e = [s * .092, 1.462, tor(s * .75, 1.45, .06)[2]];
      add(sheet(8, 2, (u, v) => {
        const a = u * TAU; return [e[0] + Math.sin(a) * .021 * (1 - v * .4), e[1] + Math.cos(a) * .021 * (1 - v * .4), e[2] + v * .006];
      }, { wrap: true, th: .004, c: [e[0], e[1], e[2] - .1] }), BRASS, mB, 3);
    }
    roll(Array.from({ length: 9 }, (_, i) => {
      const t = i / 8 - .5; return [t * .175, 1.462 - (.25 - t * t) * .1, q[2] - .002 - t * t * .06];
    }), .0042, BRASS, mB, 3);
  }

  // ---- what they carry ----
  const W = { plus: o.wplus, glow: o.wglow, fine: 1 };
  if (o.wpn) {
    const bow = o.wpn.endsWith('bow');
    if (bow) {
      kit.weapon(b, o.wpn, mat(.25 + sx, .875, .045, PI / 2), 11, W); if (o.garb !== 'ranger') quiver();
    } else if (o.wpn === 'staff') staff(); else if (o.wpn === 'mace') mace(); else if (SW[o.wpn]) sword(o.wpn, mat(-.25 - sx, .875, .04, PI / 2), 8, W); else kit.weapon(b, o.wpn, mat(-.25 - sx, .875, .04, PI / 2), 8, W);
  }
  if (o.off) SW[o.off] ? sword(o.off, mat(.25 + sx, .875, .04, PI / 2), 11, { plus: o.oplus, glow: o.oglow })
      : kit.weapon(b, o.off, mat(.25 + sx, .875, .04, PI / 2), 11, { plus: o.oplus, glow: o.oglow });
  if (o.crown) {
    for (let i = 0; i < 1; i++) H(tube(Array.from({ length: 30 }, (_, i) => {
      const a = i / 30 * TAU; return [Math.sin(a) * .0905, .178 + Math.cos(a) * .012, -.012 + Math.cos(a) * .108];
    }), .0095, 6, { closed: true, flat: .5 }), '#8a7a50', [.85, .5, 0, 11]);
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * TAU, h = i % 2 ? .035 : .062, p = [Math.sin(a) * .0905, .18 + Math.cos(a) * .012, -.012 + Math.cos(a) * .108];
      H(tube([p, [p[0] * 1.07, p[1] + h * .6, p[2] * 1.05], [p[0] * 1.04, p[1] + h, p[2] * 1.03]], t => .0088 * (1 - t * .85), 5), '#8a7a50', [.85, .5, 0, 11]);
    }
  }
  if (o.garb === 'ranger') { quiver(); if (o.cloak) leaf(); } if (o.shield) shield(); if (o.knives) knives();
  function leaf() {
    const z = tor(0, 1.44, .07)[2];
    for (const s of [-1, 1]) add(sheet(4, 8, (u, v) => {
      const w = Math.sin(v * PI) ** .8 * .017 * u; return [s * w + Math.sin(v * 3) * .003, 1.405 + v * .066, z + .004 - u * .005];
    }, { th: .003, c: [0, 1.43, 0] }), '#8f9a86', mB, 3);
  }
  function knives() {
    const e = arm === 'cloth' || arm === 'robe' ? .02 : .046;
    for (let i = 0; i < 4; i++) {
      const a = -.62 + i * .3, y = 1.36 - i * .055, p = tor(a, y, e + (e > .03 ? g(y - 1.3, .115) * .02 : 0)), M = mat(...p, .1, a, -.5);
      add(sheet(6, 4, (u, v) => {
        const q = u * TAU, k = 1 - v * .5; return [Math.sin(q) * .0125 * k, -v * .085, Math.cos(q) * .006];
      }, { wrap: true }), DLEA, mL, 3, M);
      add(rbox(.3, 3), IRON, mI, 3, M.clone().multiply(mat(0, .003, 0, 0, 0, 0, .032, .008, .013)));
      add(rbox(.35, 3), '#4a3020', mL, 3, M.clone().multiply(mat(0, .03, 0, 0, 0, 0, .0135, .05, .0125)));
    }
  }
  function staff() {
    const M = mat(-.25 - sx, .875, .04, PI / 2), D = (x, c, mr) => b.add(x, M, c, mr, 8), kn = t => .0185 + Math.sin(t * 31) * .0022 + g(t - .93, .05) * .006,
        P = Array.from({ length: 26 }, (_, i) => {
      const t = i / 25; return [Math.sin(t * 9) * .007, lerp(-.9, 1.04, t), Math.cos(t * 7) * .006];
    });
    D(tube(P, kn, 8, { tint: t => .7 + .35 * Math.sin(t * 60) ** 2 }), '#4a3322', mWood); D(tube([[0, -.92, .004], [0, -.84, .005]], .025, 8), IRON, mI);
    for (const y of [.86, .98]) D(tube(Array.from({ length: 14 }, (_, i) => [Math.sin(i / 14 * TAU) * .022, y, Math.cos(i / 14 * TAU) * .022]), .005, 5, { closed: true }),
        BRASS, mB);
    D(sheet(10, 14, (u, v) => {
      const a = u * TAU, R = .0205 + Math.abs(Math.sin(v * 24 + u * 3)) * .002; return [Math.sin(a) * R, lerp(-.09, .1, v), Math.cos(a) * R];
    }, { wrap: true }), LEATH, mL);
    if (o.orb) {
      for (let i = 0; i < 4; i++) {
        const a = i * PI / 2 + .4, c = Math.cos(a), s = Math.sin(a);
        D(tube(Array.from({ length: 9 }, (_, k) => {
          const t = k / 8, R = .014 + Math.sin(t * PI * .92) * .058; return [c * R, 1.01 + t * .2, s * R];
        }), t => .0125 * (1 - t * .8), 6), '#4a3322', mWood);
      }
      const q = [], ix = [];
      for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {
        const a = i / 6 * TAU, R = [.004, .033, .03, .003][j], y = [1.035, 1.085, 1.135, 1.185][j]; q.push(Math.cos(a) * R, y, Math.sin(a) * R);
      }
      for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const a = j * 6 + i, d = j * 6 + (i + 1) % 6; ix.push(a, a + 6, d, d, a + 6, d + 6); }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); G.setIndex(ix); const N = G.toNonIndexed();
      N.computeVertexNormals(); D(N, o.orb, [0, .15, 2.4, 0]);
    }
    else D(tube([[0, 1.0, 0], [0, 1.07, 0]], .027, 8), IRON, mI); }
  function mace() {
    const M = mat(-.25 - sx, .875, .04, PI / 2), D = (x, c, mr, m) => b.add(x, m ? M.clone().multiply(m) : M, c, mr, 8), c = o.wglow
        || (o.wplus ? '#b9c6d8' : STEEL), m = o.wglow ? [.6, .3, 1.4, 0] : mS;
    D(tube([[0, -.1, 0], [0, .2, 0], [0, .5, 0]], .0125, 8), IRON, mI);
    D(sheet(10, 14, (u, v) => {
      const a = u * TAU, R = .0165 + Math.abs(Math.sin(v * 24 + u * 3)) * .0018; return [Math.sin(a) * R, lerp(-.09, .1, v), Math.cos(a) * R];
    }, { wrap: true }), LEATH, mL);
    for (const y of [-.1, .112]) D(rbox(.4, 4), o.wplus ? BRASS : IRON, mI, mat(0, y, 0, 0, 0, 0, .046, .022, .046));
    D(rbox(.45, 5), c, m, mat(0, .53, 0, 0, 0, 0, .06, .15, .06));
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * TAU;
      D(sheet(1, 8, (u, v) => {
        const R = .02 + u * (.018 + Math.sin(Math.min(1, v * 1.15) * PI * .93) * .03); return [Math.cos(a) * R, .455 + v * .15, Math.sin(a) * R];
      }, { th: .009, c: [Math.cos(a + 1) * .1, .53, Math.sin(a + 1) * .1] }), c, m);
    }
    D(rbox(.45, 4), c, m, mat(0, .625, 0, 0, 0, 0, .03, .045, .03));
  }
  function sword(k, M, bone, q) {
    const [L, hw, grip, gd] = SW[k], bl = q.glow || (q.plus ? '#b9c6d8' : '#9ba0a8'), mr = q.glow ? [.6, .3, 1.6, 0] : [1, .27, 0, 11], y0 = grip * .5 + .022,
      tr = q.plus ? BRASS : '#6a6d73', tm = q.plus ? mB : mS, D = (x, m) => b.add(x, M, m[0], m[1], bone);
    const X = [-1, -.42, -.2, 0, .2, .42, 1], Z = [0, .0062, .0052, .0036, .0052, .0062, 0];
    for (const s of [-1, 1]) D(sheet(6, 14, (u, v) => {
      const i = Math.round(u * 6), t = v, tip = clamp((1 - t) / .13, 0, 1), k2 = (1 - t * .22) * (t > .87 ? Math.sin(tip * PI / 2) ** .8 : 1), fu = t < .7 ? 1
          : 0;
      return [X[i] * hw * k2, y0 + t * L, s * (fu ? Z[i] : .0062 * (1 - Math.abs(X[i]))) * (1 - t * .35)];
    }, { c: [0, null, -s] }), [bl, mr]);
    D(tube(Array.from({ length: 11 }, (_, i) => {
      const t = i / 10 * 2 - 1; return [t * gd * .5, y0 - .004 + t * t * (k === 'broadsword' ? 0 : .02), 0];
    }), t => .0095 + Math.abs(t * 2 - 1) ** 3 * .0055, 8), [tr, tm]);
    D(rbox(.3, 3).applyMatrix4(mat(0, y0 - .002, 0, 0, 0, 0, .04, .026, .03)), [tr, tm]);
    D(sheet(10, 22, (u, v) => {
      const a = u * TAU, y = lerp(-grip * .5, y0 - .01, v), rr = .0145 + Math.sin(v * PI) * .003 + Math.abs(Math.sin(v * 30 + u * 3.14)) * .0016;
      return [Math.sin(a) * rr, y, Math.cos(a) * rr];
    }, { wrap: true }), ['#3a2519', mL]);
    D(sheet(14, 6, (u, v) => {
      const a = u * TAU, e = (v - .5) * PI, rr = .029 * Math.cos(e) ** .55;
      return [Math.sin(a) * rr, -grip * .5 - .024 + Math.cos(a) * rr, Math.sin(e) * .0135];
    }, { wrap: true, c: [0, -grip * .5 - .024, 0] }), [tr, tm]);
  }
  function shield() {
    const M = mat(.31 + sx * .5, 1.03, .03, 0, PI / 2, 0), kite = o.shield === 'kite' || o.shield === 1,
      D = (x, c, mr, m) => b.add(x, m ? M.clone().multiply(m) : M, c, mr, 22), col = o.shieldC || '#5a2a24', tr = o.splus ? BRASS : '#6d7077',
      tm = o.splus ? mB : mS;
    const wd = y => kite ? y > .1 ? .245 - g(y - .37, .1) * .02 : .245 * Math.sqrt(Math.max(0, 1 - ((.1 - y) / .57) ** 2.1)) : 0,
      bow = (x, y) => .052 - x * x * 1.05 - y * y * .12, top = x => .335 - Math.abs(x) ** 1.6 * .22;
    const at = kite ? (u, v, e = 0) => {
      const y0 = lerp(-.465, .34, v), x = (u - .5) * 2 * wd(y0), y = Math.min(y0, lerp(y0, top(x), smooth(clamp((v - .6) / .4, 0, 1))));
      return [x, y, bow(x, y) + e];
    } : (u, v, e = 0) => { const a = u * TAU, R = v * .29; return [Math.sin(a) * R, Math.cos(a) * R, .055 - R * R * .75 + e]; };
    const pl = p => { const q = p[0] / .064 + 50, f = q % 1; return (.8 + .3 * (Math.sin(Math.floor(q) * 37.7) * .5 + .5)) * (f < .12 ? .45 : 1); };
    if (kite) D(sheet(26, 16, at, {
      th: .014, c: [0, null, -1], tint: (u, v, p) => pl(p) * (g(Math.abs(p[0]) + Math.abs(p[1]) * .2 - .24, .05) * -.3 + 1), inner: .8
    }), col,
      mWood); else D(sheet(36, 9, (u, v) => at(u, .02 + v * .98), {
        wrap: true, th: .014, both: true, c: [0, 0, -1], tint: (u, v, p) => pl(p), inner: .8
      }), col, mWood);
    const edge = kite
        ? [...Array.from({ length: 24 }, (_, i) => at(0, i / 23)), ...Array.from({ length: 13 }, (_, i) => at((i + 1) / 14, 1)), ...Array.from({ length: 24 }, (_, i) => at(1, 1 - i / 23))]
        : Array.from({ length: 40 }, (_, i) => at(i / 40, 1));
    D(tube(edge.map(p => [p[0], p[1], p[2] - .006]), .0128, 7, { closed: true }), tr, tm);
    for (let i = 0; i < edge.length; i += 4) D(once('stud', () => new THREE.SphereGeometry(1, 6, 4)), BRASS, mB,
        mat(edge[i][0] * .93, edge[i][1] * .945, bow(edge[i][0] * .93, edge[i][1] * .945) * (kite ? 1 : .0) + (kite ? .002 : at(0, .94)[2] + .002), 0, 0, 0, .0075));
    if (kite) {
      const Z = (x, y, e) => [x, y, bow(x, y) + e];
      const bell = t => t < .1 ? .098 : t < .17 ? .09 : lerp(.076, .034, smooth(clamp((t - .17) / .8, 0, 1))), pc = o.splus || o.garb === 'paladin' ? BRASS
          : '#b3a27c', pm = o.splus || o.garb === 'paladin' ? mB : [0, .75, 0, 2];
      if (o.garb === 'fighter' && !o.splus) plainFace(Z); else {
        D(sheet(10, 14, (u, v) => Z((u - .5) * 2 * bell(v), -.105 + v * .235, .0035), { th: .003, c: [0, 0, -1] }), pc, pm);
        D(tube([[-.024, .127], [-.017, .165], [.017, .165], [.024, .127]].map(p => Z(...p, .004)), .0085, 6), pc, pm);
        D(once('boss', () => new THREE.SphereGeometry(1, 12, 8)), pc, pm, mat(0, -.128, bow(0, -.128) + .003, 0, 0, 0, .021, .021, .009));
        D(sheet(4, 1, (u, v) => Z((u - .5) * .176, -.068 + v * .009, .0075), { c: [0, 0, -1] }), col, mWood);
      }
    }
    else {
      D(sheet(20, 8, (u, v) => {
        const a = u * TAU, e = v * PI / 2; return [Math.sin(a) * Math.cos(e) * .078, Math.cos(a) * Math.cos(e) * .078, .05 + Math.sin(e) * .052];
      }, { wrap: true, c: [0, 0, 0] }), tr, tm);
      D(tube(Array.from({ length: 24 }, (_, i) => [Math.sin(i / 24 * TAU) * .086, Math.cos(i / 24 * TAU) * .086, .052]), .009, 6, { closed: true }), tr, tm);
    }
    /** A soldier's shield carries no badge: only iron bands, rivets and a boss. */
    function plainFace(Z) {
      const band = P => {
        D(tube(P, .0155, 6, { flat: .3, up: () => [0, 0, 1] }), IRON, mI);
        for (let i = 1; i < P.length - 1; i += 3) D(once('stud', () => new THREE.SphereGeometry(1, 6, 4)), STEEL, mB,
            mat(P[i][0], P[i][1], P[i][2] + .004, 0, 0, 0, .0075));
      };
      band(Array.from({ length: 16 }, (_, i) => Z(0, lerp(-.43, .32, i / 15), .003)));
      band(Array.from({ length: 14 }, (_, i) => Z(lerp(-.232, .232, i / 13), .09, .004)));
      D(sheet(20, 8, (u, v) => {
        const a = u * TAU, e = v * PI / 2; return [Math.sin(a) * Math.cos(e) * .062, .09 + Math.cos(a) * Math.cos(e) * .062, .05 + Math.sin(e) * .044];
      }, { wrap: true, c: [0, .09, 0] }), STEEL, mS);
    }
    for (const y of [.06, -.05]) D(tube([[-.05, y, .022], [-.03, y, -.03], [.02, y, -.034], [.05, y, .022]], .012, 6, { flat: .3 }), DLEA, mL);
  }
  function quiver() {
    const M = mat(-.09, 1.27, -.2 - (plate ? .02 : 0) - (o.cloak ? .055 : 0), -.08, 0, .42),
        D = (x, c, mr, m) => b.add(x, m ? M.clone().multiply(m) : M, c, mr, 3);
    D(sheet(14, 10, (u, v) => {
      const a = u * TAU, R = lerp(.036, .052, v); return [Math.sin(a) * R, lerp(-.24, .22, v), Math.cos(a) * R * .8];
    }, { wrap: true, th: .005 }), LEATH, mL);
    for (const y of [-.2, 0, .2]) D(tube(Array.from({ length: 14 }, (_, i) => [Math.sin(i / 14 * TAU) * lerp(.038, .053, (y + .24) / .46), y, Math.cos(i / 14 * TAU) * lerp(.031, .043, (y + .24) / .46)]), .005, 5, { closed: true }),
        DLEA, mL);
    for (let i = 0; i < 9; i++) {
      const x = Math.cos(i * 2.4) * .011 * Math.sqrt(i), z = Math.sin(i * 2.4) * .009 * Math.sqrt(i);
      D(tube([[x, 0, z], [x * 1.3, .33, z * 1.3]], .0035, 5), '#6e5232', mWood);
      for (let k = 0; k < 3; k++) D(sheet(1, 2, (u, v) => {
        const a = k * 2.09 + i, R = .003 + u * .013 * (1 - v * .5); return [x * 1.25 + Math.cos(a) * R, .25 + v * .07 + u * .012, z * 1.25 + Math.sin(a) * R];
      }, { th: .0008 }), i % 3 ? '#b7ad98' : '#7a2a22', mW);
    }
    add(tube(Array.from({ length: 24 }, (_, i) => {
      const a = i / 24 * TAU; return tor(a, clamp(1.27 + Math.sin(a) * .17, 1.05, 1.44), .04);
    }), .014, 6, { closed: true, flat: .25, up: p => [p[0], 0, p[2] * 1.4] }), LEATH, mL, 3);
  }
}
const SW = {
  dagger: [.3, .023, .12, .1], dart: [.2, .018, .11, .07], longsword: [.84, .029, .17, .23], broadsword: [.78, .04, .17, .2], shortsword: [.55, .029, .14, .16],
    bastard: [1.0, .032, .27, .27], greatsword: [1.24, .038, .36, .34]
};
const buckle = () => once('buckle',
    () => merge([tube([[-.012, -.014, 0], [.012, -.014, 0], [.015, -.01, 0], [.015, .01, 0], [.012, .014, 0], [-.012, .014, 0], [-.015, .01, 0], [-.015, -.01, 0]], .0034, 6, { closed: true }), tube([[-.014, 0, .001], [.016, 0, .004]], .0022, 5)]));

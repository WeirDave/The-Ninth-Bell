// How a trained fighter stands, walks and strikes. The feet are planted on the ground, and both hands hold a long weapon.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './util.js';

const L1 = .42, L2 = .41, TAU = Math.PI * 2, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const v1 = V(), v2 = V(), v3 = V(), v4 = V(), q1 = Q(), q2 = Q(), q3 = Q(), e1 = new THREE.Euler(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
const ease = q => q < .5 ? 4 * q * q * q : 1 - (2 - 2 * q) ** 3 / 2;
/** Wind up slowly, whip through the target, carry on past it and then recover. The blow lands at about .46. */
const CUT = [.36, .46, .55],
  stroke = q => {
    const w = smooth(clamp(q / .3, 0, 1)), c = clamp((q - CUT[0]) / (CUT[1] - CUT[0]), 0, 1), f = 1 - (1 - clamp((q - CUT[1]) / (CUT[2] - CUT[1]), 0, 1)) ** 2,
        r = smooth(clamp((q - .68) / .32, 0, 1)), drag = clamp((q - .28) / .08, 0, 1) * .06;
    return (rest, wind, hit, past) => lerp(lerp(lerp(lerp(rest, wind + (wind - rest) * drag, w), hit, c * c), past, f), rest, r);
  };
const blow = q => {
  const w = 1 - (1 - clamp(q / .32, 0, 1)) ** 3, h = ease(clamp((q - .385) / .14, 0, 1)), r = smooth(clamp((q - .64) / .36, 0, 1));
  return (rest, wind, hit) => lerp(lerp(lerp(rest, wind * (1 + clamp((q - .3) / .085, 0, 1) * .04), w), hit, h), rest, r);
};

/** Steps per second (as an angle) that keep the feet from sliding at this speed. */
export const cadence = (move, tall) => { const m = move / tall, run = clamp((m - 2.4) / 2.2, 0, 1), st = lerp(.62, .42, run); return Math.max(3.4 + 2 * m, m * TAU * st / .84); };

/** One leg: put the ankle at (x, y, z) in body space, and bend the knee to suit. */
function plant(B, hip, knee, foot, x, y, z, pitch, turn) {
  const s = hip === 12 ? -1 : 1, P = B[1].position, hx = P.x + s * .1, hy = P.y - .03, dx = x - hx, dy = y + .09 - hy, dz = z - P.z,
    d = Math.min(.8285, Math.hypot(dx, dy, dz)), h = Math.hypot(dy, dz);
  const k = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)),
    a = -Math.atan2(dz, -dy) - Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), side = Math.atan2(dx, h);
  B[hip].rotation.set(a - B[1].rotation.x, turn - B[1].rotation.y, side - B[1].rotation.z); B[knee].rotation.set(k, 0, 0); B[foot].rotation.set(pitch - a - k, 0, -side);
}
/** Hips, legs and spine. Returns the numbers that the arms need. */
export function body(rig, dt, s, t, B) {
  const tall = rig.spec.tall || 1, m = s.move / tall, mv = smooth(clamp(m / 1.2, 0, 1)), run = clamp((m - 2.4) / 2.2, 0, 1), k = 1 - Math.exp(-9 * dt),
    P = B[1].position, R = (i, x, y = 0, z = 0) => B[i].rotation.set(x, y, z);
  const G = rig.gd = lerp(rig.gd ?? (s.guard ? 1 : 0), s.guard || s.act ? 1 : 0, k), g = G * (1 - mv * .75), ph = rig.phase / TAU, br = Math.sin(t * 1.7),
    wt = Math.sin(t * .42) * (1 - G) * (1 - mv), st = lerp(.62, .42, run), rate = cadence(s.move, tall), D = clamp(m * TAU / rate * st, 0, .88);
  const A = s.act, q = A ? A.t : 0, on = A && ['slash', 'chop', 'swipe', 'thrust', 'off', 'slam'].includes(A.k), b = on ? blow(q) : null,
    step = on ? (A.k === 'off' || A.k === 'slam' ? b(0, -.35, 1) : stroke(q)(0, -1, .75, 1.15) * 1.15) * (1 - mv) : 0, sway = Math.sin(rig.phase - .5),
    low = s.stealth ? .2 : 0;
  P.x = rig.rest[1].x + wt * .03 - sway * .024 * mv * (1 - run * .5); P.z = Math.max(0, step) * .19 + Math.min(0, step) * .1 - g * .01;
  P.y = rig.rest[1].y - .012 - Math.abs(wt) * .006 - g * (.062 + br * .005) - low - mv * (.035 + run * .03) - Math.cos(rig.phase * 2) * .02 * mv * (1 - 2.4 * run) - Math.max(0, step) * .085 - Math.max(0, -step) * .025;
  const lean = mv * .05 + run * .13 + g * .06 + low * .9, yaw = -.34 * g;
  R(1, lean * .5, Math.sin(rig.phase + 1.57) * -.1 * mv + yaw * .4, wt * -.035 + sway * .035 * mv);
  const L = (hip, kn, ft, off, x, z0) => {
    const s2 = hip === 12 ? -1 : 1, u = ((ph + off) % 1 + 1) % 1; let z, y = 0, pt = 0;
    if (u < st) { const c = u / st; z = lerp(.5, -.5, c) * D + .03; pt = c < .16 ? lerp(-.24, 0, c / .16) : c > .7 ? lerp(0, .5, (c - .7) / .3) : 0; y = pt > 0
        ? pt * .1 : 0; } else {
      const c = (u - st) / (1 - st), e = smooth(c); z = lerp(-.5, .5, e) * D + .03; y = lerp(.05, 0, c) + Math.sin(c * Math.PI) ** 1.3 * lerp(.075, .24, run);
      pt = lerp(.55, -.24, smooth(clamp(c * 1.25, 0, 1))) + Math.sin(c * Math.PI) * .25 * run;
    }
    plant(B, hip, kn, ft, lerp(x, s2 * lerp(.085, .06, run), mv),
        y * mv + (1 - mv) * (hip === 12 ? Math.max(0, step) * .05 : on ? Math.sin(clamp((q - .3) / .17, 0, 1) * Math.PI) * .1 : 0), lerp(z0, z, mv),
        pt * mv + (hip === 12 ? Math.max(0, step) * .5 : 0) * (1 - mv), lerp(s2 * .2, s2 * .05, mv) * lerp(1, 1.5, g));
  };
  L(12, 13, 14, 0, lerp(-.15, -.19, G), lerp(-.03, -.2, G)); L(15, 16, 17, .5, lerp(.125, .15, G), lerp(.04, .21, G) + Math.max(0, step) * .27);
  const tw = Math.sin(rig.phase + 1.57) * .15 * mv; R(2, lean * .55 + br * .006, tw * .6 + yaw * .35, wt * .03 - sway * .03 * mv);
  R(3, br * .014 - g * .02, tw + yaw * .35, wt * .025); R(4, 0, 0, 0);
  R(5, -lean * .75 + g * .06, -tw * 1.2 - yaw * 1.02 + Math.sin(t * .37) * .22 * (1 - mv) * (1 - G), wt * -.02);
  return { G, g, mv, run, b, c: on ? stroke(q) : null, on, lean, step };
}
/** Where the arms rest and how they strike. `a` holds the joint angles, which are changed in place. */
export function armsOf(rig, s, t, B, F, a) {
  const { G, mv, run, b, c, on } = F, sw = Math.sin(rig.phase) * (.3 + run * .45) * mv, br = Math.sin(t * 1.7) * .02, sh = rig.spec.shield, one = !s.two && !s.bow;
  // at ease, and on the march
  a.rx = sw - .06 + br; a.re = -.3 - run * .85; a.rh = rig.spec.wpn ? 1.05 + run * .3 : .2; a.rz = -.13; a.ry = 0; a.lx = -sw * (sh ? .5 : 1) - .04 + br;
  a.le = -.3 - run * (sh ? .5 : .85); a.lz = .13; a.ly = 0; a.lh = 0;
  if (s.two && !s.bow) { a.rx = -.5 + sw * .25; a.re = -2.0; a.rh = .12; a.rz = -.16; a.ry = .1; } // the blade lies on the shoulder
  if (s.bow) { a.lx = -.4 - sw * .3; a.le = -.4; }
  // on guard
  const j = (k, v) => { a[k] = lerp(a[k], v, G); };
  if (one) {
    j('rx', .28 + br - run * .2); j('re', -1.72 + br * 2); j('rh', .22); j('rz', -.42); j('ry', -.1);
    if (sh) { j('lx', -.52 + br); j('le', -1.32); j('lz', .16); j('ly', -.82); } else { j('lx', -.62); j('le', -1.35); j('lz', .3); j('ly', -.35); }
  } else if (s.two) { j('rx', -.5 + br); j('re', -1.0 + br); j('rh', .22); j('rz', -.05); j('ry', .42); }
  if (!on) return;
  const A = s.act, v = A.v || 0, tw = (y, x = 0, z = 0) => {
    B[2].rotation.y += y; B[3].rotation.y += y * .8; B[5].rotation.y -= y * 1.5; B[2].rotation.x += x; B[5].rotation.x -= x * .6; B[3].rotation.z += z;
  };
  if (A.k === 'thrust') {
    a.rx = c(a.rx, .85, -1.4, -1.45); a.re = c(a.re, -2.2, -.1, -.03); a.rh = c(a.rh, 1.3, 1.45, 1.45); a.rz = c(a.rz, -.25, .1, .14); a.ry = c(a.ry, 0, 0, 0);
    tw(c(0, -.55, .4, .62), c(0, -.08, .2, .3));
  }
  else if (A.k === 'swipe' || (A.k === 'slash' && v % 3 === 1)) {
    a.rx = c(a.rx, -1.3, -1.35, -1.05); a.rz = c(a.rz, -1.7, -.25, 1.0); a.re = c(a.re, -1.45, -.2, -.35); a.rh = c(a.rh, .1, 1.35, 1.4);
    a.ry = c(a.ry, -.3, 0, .2); tw(c(0, -.75, .12, .78), c(0, -.1, .14, .24), c(0, .08, 0, -.08));
  }
  else if (A.k === 'slash' && v % 3 === 2) {
    a.rx = c(a.rx, -1.65, -1.35, -.95); a.rz = c(a.rz, .95, .1, -1.2); a.re = c(a.re, -1.9, -.25, -.12); a.rh = c(a.rh, .4, 1.35, 1.3);
    a.ry = c(a.ry, .5, .1, -.2); tw(c(0, .62, .05, -.6), c(0, .05, .14, .18), c(0, -.1, 0, .1));
  }
  else if (A.k === 'slash' || A.k === 'chop') {
    a.rx = c(a.rx, -2.75, -1.35, -.28); a.rz = c(a.rz, -.6, -.08, .75); a.re = c(a.re, -1.75, -.2, -.25); a.rh = c(a.rh, -.5, 1.35, 1.15);
    a.ry = c(a.ry, -.2, 0, .15); tw(c(0, -.62, .1, .62), c(0, -.26, .22, .46), c(0, .14, 0, -.16));
  }
  else if (A.k === 'off') {
    a.lx = b(a.lx, sh ? -.35 : -2.3, sh ? -1.25 : -.75); a.le = b(a.le, sh ? -2.0 : -1.2, sh ? -.5 : -.15); a.lz = b(a.lz, .3, .1);
    a.ly = b(a.ly, -.4, sh ? -.75 : .1); a.lh = b(a.lh, -.3, .9); tw(b(0, .35, -.5), b(0, -.08, .18));
  }
}
const lx = (i, B, out) => out.compose(B[i].position, B[i].quaternion, B[i].scale);
/** The left hand takes hold of a two-handed weapon, wherever the right hand has carried it. */
export function secondHand(rig, B, w) {
  if (w <= 0) return; const full = rig.rest[10].length() + rig.rest[11].length() - .012;
  // If the hilt is beyond the left hand, the right arm brings it closer.
  for (let n = 0; n < 5; n++) {
    m1.identity(); for (const i of [6, 7, 8]) m1.multiply(lx(i, B, m2)); m1.decompose(v1, q1, v2);
    v3.set(.006, 0, -rig.spec.grip2 || -.12).applyQuaternion(q1).add(v1); const S = rig.rest[9], R = rig.rest[6], ex = v3.distanceTo(S) - full;
    if (ex <= 0) break; v4.copy(S).sub(v3).normalize().multiplyScalar(ex * 1.25).add(v3); v3.sub(R).normalize(); v4.sub(R).normalize();
    q2.setFromUnitVectors(v3, v4); B[6].quaternion.premultiply(q2.slerp(q3.identity(), 1 - w));
  }
  m1.identity(); for (const i of [6, 7, 8]) m1.multiply(lx(i, B, m2)); m1.decompose(v1, q1, v2);
  const T = v1.add(v3.set(.006, .0, -rig.spec.grip2 || -.12).applyQuaternion(q1)), S = rig.rest[9], u = v2.copy(rig.rest[10]), f = v4.copy(rig.rest[11]),
      A = u.length(), C = f.length();
  u.normalize(); f.normalize();
  const d = v3.copy(T).sub(S), l = clamp(d.length(), .12, A + C - .004); d.normalize();
  const c = (A * A + l * l - C * C) / (2 * l), h = Math.sqrt(Math.max(0, A * A - c * c)), pole = new THREE.Vector3(.75, -1, -.1);
  pole.addScaledVector(d, -pole.dot(d)).normalize(); const E = d.clone().multiplyScalar(c).addScaledVector(pole, h);
  q2.setFromUnitVectors(u, E.clone().normalize());
  const H = d.multiplyScalar(l).sub(E).applyQuaternion(q3.copy(q2).invert()).normalize(), qe = Q().setFromUnitVectors(f, H),
      qh = q2.clone().multiply(qe).invert().multiply(q1);
  B[9].quaternion.slerp(q2, w); B[10].quaternion.slerp(qe, w); B[11].quaternion.slerp(qh, w);
}
/** The shield hangs from the forearm on the march, and is held upright in front of the body on guard. */
export function hold(rig, B, w, bash) {
  const S = B[22]; if (!S) return; q1.identity(); for (const i of [1, 2, 3, 9, 10]) q1.multiply(B[i].quaternion);
  q2.setFromEuler(e1.set(-.1 - bash * .1, -.84 - bash * .3 + (B[1].rotation.y + B[2].rotation.y + B[3].rotation.y) * .85, 0, 'YXZ'));
  S.quaternion.identity().slerp(q1.invert().multiply(q2), w);
}

/** The bright streak that a blade leaves behind it. It is worked out afresh from the stroke itself, so it is a clean arc at any frame rate. */
const N = 30, AGE = .085,
  LEN = {
    longsword: .95, broadsword: .9, shortsword: .66, scimitar: .95, bastard: 1.15, greatsword: 1.42, handaxe: .5, battleaxe: .78, halberd: 1.6, mace: .62,
      morningstar: .64, hammer: .62, flail: .8, staff: 1.1, dagger: .38
  };
export function streak(rig, s) {
  const A = s.act, q = A?.t ?? 0, on = A && !(s.dead > 0) && ['slash', 'chop', 'swipe'].includes(A.k) && LEN[rig.spec.wpn] && q > CUT[0] + .02
      && q < CUT[2] + AGE;
  let T = rig.trail; if (!on) { if (T) T.visible = false; return; }
  if (!T) {
    const g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
    for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix);
    T = rig.trail = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false
    }));
    T.frustumCulled = false; T.renderOrder = 6; rig.group.add(T);
  }
  T.visible = true;
  const P = T.geometry.attributes.position, C = T.geometry.attributes.color, B = rig.bones, end = Math.min(q, CUT[2]), L = LEN[rig.spec.wpn], sw = rig.sw,
      k = rig.mesh.scale, glow = rig.spec.wglow ? new THREE.Color(rig.spec.wglow) : null;
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), t = lerp(Math.min(end, Math.max(CUT[0], q - AGE)), end, u); rig.humPose(0, { ...s, act: { ...A, t } }, rig.t, B); m1.identity();
    for (const j of [0, 1, 2, 3, 6, 7, 8]) m1.multiply(lx(j, B, m2)); const f = clamp(1 - (q - t) / AGE, 0, 1) ** 2 * .11;
    for (const [e, d, c] of [[0, L * lerp(.97, .62, u), 0], [1, L, 1]]) {
      v1.set(0, -.015, .01 + d).applyMatrix4(m1); P.setXYZ(i * 2 + e, v1.x * k.x, v1.y * k.y, v1.z * k.z);
      glow ? C.setXYZ(i * 2 + e, glow.r * f * c * 1.6, glow.g * f * c * 1.6, glow.b * f * c * 1.6) : C.setXYZ(i * 2 + e, f * c * .85, f * c * .92, f * c);
    }
  }
  P.needsUpdate = C.needsUpdate = true; rig.sw = sw; rig.humPose(0, s, rig.t, B);
}

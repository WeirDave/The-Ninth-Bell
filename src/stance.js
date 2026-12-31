// How a trained fighter stands, walks and strikes. The feet are planted on the ground, and both hands hold a long weapon.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './util.js';

const L1 = 0.42,
  L2 = 0.41,
  TAU = Math.PI * 2,
  V = () => new THREE.Vector3(),
  Q = () => new THREE.Quaternion();
const v1 = V(),
  v2 = V(),
  v3 = V(),
  v4 = V(),
  q1 = Q(),
  q2 = Q(),
  q3 = Q(),
  e1 = new THREE.Euler(),
  m1 = new THREE.Matrix4(),
  m2 = new THREE.Matrix4();
const ease = q => (q < 0.5 ? 4 * q * q * q : 1 - (2 - 2 * q) ** 3 / 2);
/** Wind up slowly, whip through the target, carry on past it and then recover. The blow lands at about .46. */
const CUT = [0.36, 0.46, 0.55],
  stroke = q => {
    const w = smooth(clamp(q / 0.3, 0, 1)),
      c = clamp((q - CUT[0]) / (CUT[1] - CUT[0]), 0, 1),
      f = 1 - (1 - clamp((q - CUT[1]) / (CUT[2] - CUT[1]), 0, 1)) ** 2,
      r = smooth(clamp((q - 0.68) / 0.32, 0, 1)),
      drag = clamp((q - 0.28) / 0.08, 0, 1) * 0.06;
    return (rest, wind, hit, past) => lerp(lerp(lerp(lerp(rest, wind + (wind - rest) * drag, w), hit, c * c), past, f), rest, r);
  };
const blow = q => {
  const w = 1 - (1 - clamp(q / 0.32, 0, 1)) ** 3,
    h = ease(clamp((q - 0.385) / 0.14, 0, 1)),
    r = smooth(clamp((q - 0.64) / 0.36, 0, 1));
  return (rest, wind, hit) => lerp(lerp(lerp(rest, wind * (1 + clamp((q - 0.3) / 0.085, 0, 1) * 0.04), w), hit, h), rest, r);
};

/** Steps per second (as an angle) that keep the feet from sliding at this speed. */
export const cadence = (move, tall) => {
  const m = move / tall,
    run = clamp((m - 2.4) / 2.2, 0, 1),
    st = lerp(0.62, 0.42, run);
  return Math.max(3.4 + 2 * m, (m * TAU * st) / 0.84);
};

/** One leg: put the ankle at (x, y, z) in body space, and bend the knee to suit. */
function plant(B, hip, knee, foot, x, y, z, pitch, turn) {
  const s = hip === 12 ? -1 : 1,
    P = B[1].position,
    hx = P.x + s * 0.1,
    hy = P.y - 0.03,
    dx = x - hx,
    dy = y + 0.09 - hy,
    dz = z - P.z,
    d = Math.min(0.8285, Math.hypot(dx, dy, dz)),
    h = Math.hypot(dy, dz);
  const k = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)),
    a = -Math.atan2(dz, -dy) - Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)),
    side = Math.atan2(dx, h);
  B[hip].rotation.set(a - B[1].rotation.x, turn - B[1].rotation.y, side - B[1].rotation.z);
  B[knee].rotation.set(k, 0, 0);
  B[foot].rotation.set(pitch - a - k, 0, -side);
}
/** Hips, legs and spine. Returns the numbers that the arms need. */
export function body(rig, dt, s, t, B) {
  const tall = rig.spec.tall || 1,
    m = s.move / tall,
    mv = smooth(clamp(m / 1.2, 0, 1)),
    run = clamp((m - 2.4) / 2.2, 0, 1),
    k = 1 - Math.exp(-9 * dt),
    P = B[1].position,
    R = (i, x, y = 0, z = 0) => B[i].rotation.set(x, y, z);
  const G = (rig.gd = lerp(rig.gd ?? (s.guard ? 1 : 0), s.guard || s.act ? 1 : 0, k)),
    g = G * (1 - mv * 0.75),
    ph = rig.phase / TAU,
    br = Math.sin(t * 1.7),
    wt = Math.sin(t * 0.42) * (1 - G) * (1 - mv),
    st = lerp(0.62, 0.42, run),
    rate = cadence(s.move, tall),
    D = clamp(((m * TAU) / rate) * st, 0, 0.88);
  const A = s.act,
    q = A ? A.t : 0,
    on = A && ['slash', 'chop', 'swipe', 'thrust', 'off', 'slam'].includes(A.k),
    b = on ? blow(q) : null,
    step = on ? (A.k === 'off' || A.k === 'slam' ? b(0, -0.35, 1) : stroke(q)(0, -1, 0.75, 1.15) * 1.15) * (1 - mv) : 0,
    sway = Math.sin(rig.phase - 0.5),
    low = s.stealth ? 0.2 : 0;
  P.x = rig.rest[1].x + wt * 0.03 - sway * 0.024 * mv * (1 - run * 0.5);
  P.z = Math.max(0, step) * 0.19 + Math.min(0, step) * 0.1 - g * 0.01;
  P.y =
    rig.rest[1].y -
    0.012 -
    Math.abs(wt) * 0.006 -
    g * (0.062 + br * 0.005) -
    low -
    mv * (0.035 + run * 0.03) -
    Math.cos(rig.phase * 2) * 0.02 * mv * (1 - 2.4 * run) -
    Math.max(0, step) * 0.085 -
    Math.max(0, -step) * 0.025;
  const lean = mv * 0.05 + run * 0.13 + g * 0.06 + low * 0.9,
    yaw = -0.34 * g;
  R(1, lean * 0.5, Math.sin(rig.phase + 1.57) * -0.1 * mv + yaw * 0.4, wt * -0.035 + sway * 0.035 * mv);
  const L = (hip, kn, ft, off, x, z0) => {
    const s2 = hip === 12 ? -1 : 1,
      u = (((ph + off) % 1) + 1) % 1;
    let z, y, pt;
    if (u < st) {
      const c = u / st;
      z = lerp(0.5, -0.5, c) * D + 0.03;
      pt = c < 0.16 ? lerp(-0.24, 0, c / 0.16) : c > 0.7 ? lerp(0, 0.5, (c - 0.7) / 0.3) : 0;
      y = pt > 0 ? pt * 0.1 : 0;
    } else {
      const c = (u - st) / (1 - st),
        e = smooth(c);
      z = lerp(-0.5, 0.5, e) * D + 0.03;
      y = lerp(0.05, 0, c) + Math.sin(c * Math.PI) ** 1.3 * lerp(0.075, 0.24, run);
      pt = lerp(0.55, -0.24, smooth(clamp(c * 1.25, 0, 1))) + Math.sin(c * Math.PI) * 0.25 * run;
    }
    plant(
      B,
      hip,
      kn,
      ft,
      lerp(x, s2 * lerp(0.085, 0.06, run), mv),
      y * mv + (1 - mv) * (hip === 12 ? Math.max(0, step) * 0.05 : on ? Math.sin(clamp((q - 0.3) / 0.17, 0, 1) * Math.PI) * 0.1 : 0),
      lerp(z0, z, mv),
      pt * mv + (hip === 12 ? Math.max(0, step) * 0.5 : 0) * (1 - mv),
      lerp(s2 * 0.2, s2 * 0.05, mv) * lerp(1, 1.5, g),
    );
  };
  L(12, 13, 14, 0, lerp(-0.15, -0.19, G), lerp(-0.03, -0.2, G));
  L(15, 16, 17, 0.5, lerp(0.125, 0.15, G), lerp(0.04, 0.21, G) + Math.max(0, step) * 0.27);
  const tw = Math.sin(rig.phase + 1.57) * 0.15 * mv;
  R(2, lean * 0.55 + br * 0.006, tw * 0.6 + yaw * 0.35, wt * 0.03 - sway * 0.03 * mv);
  R(3, br * 0.014 - g * 0.02, tw + yaw * 0.35, wt * 0.025);
  R(4, 0, 0, 0);
  R(5, -lean * 0.75 + g * 0.06, -tw * 1.2 - yaw * 1.02 + Math.sin(t * 0.37) * 0.22 * (1 - mv) * (1 - G), wt * -0.02);
  return { G, g, mv, run, b, c: on ? stroke(q) : null, on, lean, step };
}
/** Where the arms rest and how they strike. `a` holds the joint angles, which are changed in place. */
export function armsOf(rig, s, t, B, F, a) {
  const { G, mv, run, b, c, on } = F,
    sw = Math.sin(rig.phase) * (0.3 + run * 0.45) * mv,
    br = Math.sin(t * 1.7) * 0.02,
    sh = rig.spec.shield,
    one = !s.two && !s.bow;
  // at ease, and on the march
  a.rx = sw - 0.06 + br;
  a.re = -0.3 - run * 0.85;
  a.rh = rig.spec.wpn ? 1.05 + run * 0.3 : 0.2;
  a.rz = -0.13;
  a.ry = 0;
  a.lx = -sw * (sh ? 0.5 : 1) - 0.04 + br;
  a.le = -0.3 - run * (sh ? 0.5 : 0.85);
  a.lz = 0.13;
  a.ly = 0;
  a.lh = 0;
  if (s.two && !s.bow) {
    a.rx = -0.5 + sw * 0.25;
    a.re = -2.0;
    a.rh = 0.12;
    a.rz = -0.16;
    a.ry = 0.1;
  } // the blade lies on the shoulder
  if (s.bow) {
    a.lx = -0.4 - sw * 0.3;
    a.le = -0.4;
  }
  // on guard
  const j = (k, v) => {
    a[k] = lerp(a[k], v, G);
  };
  if (one) {
    j('rx', 0.28 + br - run * 0.2);
    j('re', -1.72 + br * 2);
    j('rh', 0.22);
    j('rz', -0.42);
    j('ry', -0.1);
    if (sh) {
      j('lx', -0.52 + br);
      j('le', -1.32);
      j('lz', 0.16);
      j('ly', -0.82);
    } else {
      j('lx', -0.62);
      j('le', -1.35);
      j('lz', 0.3);
      j('ly', -0.35);
    }
  } else if (s.two) {
    j('rx', -0.5 + br);
    j('re', -1.0 + br);
    j('rh', 0.22);
    j('rz', -0.05);
    j('ry', 0.42);
  }
  if (!on) return;
  const A = s.act,
    v = A.v || 0,
    tw = (y, x = 0, z = 0) => {
      B[2].rotation.y += y;
      B[3].rotation.y += y * 0.8;
      B[5].rotation.y -= y * 1.5;
      B[2].rotation.x += x;
      B[5].rotation.x -= x * 0.6;
      B[3].rotation.z += z;
    };
  if (A.k === 'thrust') {
    a.rx = c(a.rx, 0.85, -1.4, -1.45);
    a.re = c(a.re, -2.2, -0.1, -0.03);
    a.rh = c(a.rh, 1.3, 1.45, 1.45);
    a.rz = c(a.rz, -0.25, 0.1, 0.14);
    a.ry = c(a.ry, 0, 0, 0);
    tw(c(0, -0.55, 0.4, 0.62), c(0, -0.08, 0.2, 0.3));
  } else if (A.k === 'swipe' || (A.k === 'slash' && v % 3 === 1)) {
    a.rx = c(a.rx, -1.3, -1.35, -1.05);
    a.rz = c(a.rz, -1.7, -0.25, 1.0);
    a.re = c(a.re, -1.45, -0.2, -0.35);
    a.rh = c(a.rh, 0.1, 1.35, 1.4);
    a.ry = c(a.ry, -0.3, 0, 0.2);
    tw(c(0, -0.75, 0.12, 0.78), c(0, -0.1, 0.14, 0.24), c(0, 0.08, 0, -0.08));
  } else if (A.k === 'slash' && v % 3 === 2) {
    a.rx = c(a.rx, -1.65, -1.35, -0.95);
    a.rz = c(a.rz, 0.95, 0.1, -1.2);
    a.re = c(a.re, -1.9, -0.25, -0.12);
    a.rh = c(a.rh, 0.4, 1.35, 1.3);
    a.ry = c(a.ry, 0.5, 0.1, -0.2);
    tw(c(0, 0.62, 0.05, -0.6), c(0, 0.05, 0.14, 0.18), c(0, -0.1, 0, 0.1));
  } else if (A.k === 'slash' || A.k === 'chop') {
    a.rx = c(a.rx, -2.75, -1.35, -0.28);
    a.rz = c(a.rz, -0.6, -0.08, 0.75);
    a.re = c(a.re, -1.75, -0.2, -0.25);
    a.rh = c(a.rh, -0.5, 1.35, 1.15);
    a.ry = c(a.ry, -0.2, 0, 0.15);
    tw(c(0, -0.62, 0.1, 0.62), c(0, -0.26, 0.22, 0.46), c(0, 0.14, 0, -0.16));
  } else if (A.k === 'off') {
    a.lx = b(a.lx, sh ? -0.35 : -2.3, sh ? -1.25 : -0.75);
    a.le = b(a.le, sh ? -2.0 : -1.2, sh ? -0.5 : -0.15);
    a.lz = b(a.lz, 0.3, 0.1);
    a.ly = b(a.ly, -0.4, sh ? -0.75 : 0.1);
    a.lh = b(a.lh, -0.3, 0.9);
    tw(b(0, 0.35, -0.5), b(0, -0.08, 0.18));
  }
}
const lx = (i, B, out) => out.compose(B[i].position, B[i].quaternion, B[i].scale);
/** The left hand takes hold of a two-handed weapon, wherever the right hand has carried it. */
export function secondHand(rig, B, w) {
  if (w <= 0) return;
  const full = rig.rest[10].length() + rig.rest[11].length() - 0.012;
  // If the hilt is beyond the left hand, the right arm brings it closer.
  for (let n = 0; n < 5; n++) {
    m1.identity();
    for (const i of [6, 7, 8]) m1.multiply(lx(i, B, m2));
    m1.decompose(v1, q1, v2);
    v3.set(0.006, 0, -rig.spec.grip2 || -0.12)
      .applyQuaternion(q1)
      .add(v1);
    const S = rig.rest[9],
      R = rig.rest[6],
      ex = v3.distanceTo(S) - full;
    if (ex <= 0) break;
    v4.copy(S)
      .sub(v3)
      .normalize()
      .multiplyScalar(ex * 1.25)
      .add(v3);
    v3.sub(R).normalize();
    v4.sub(R).normalize();
    q2.setFromUnitVectors(v3, v4);
    B[6].quaternion.premultiply(q2.slerp(q3.identity(), 1 - w));
  }
  m1.identity();
  for (const i of [6, 7, 8]) m1.multiply(lx(i, B, m2));
  m1.decompose(v1, q1, v2);
  const T = v1.add(v3.set(0.006, 0.0, -rig.spec.grip2 || -0.12).applyQuaternion(q1)),
    S = rig.rest[9],
    u = v2.copy(rig.rest[10]),
    f = v4.copy(rig.rest[11]),
    A = u.length(),
    C = f.length();
  u.normalize();
  f.normalize();
  const d = v3.copy(T).sub(S),
    l = clamp(d.length(), 0.12, A + C - 0.004);
  d.normalize();
  const c = (A * A + l * l - C * C) / (2 * l),
    h = Math.sqrt(Math.max(0, A * A - c * c)),
    pole = new THREE.Vector3(0.75, -1, -0.1);
  pole.addScaledVector(d, -pole.dot(d)).normalize();
  const E = d.clone().multiplyScalar(c).addScaledVector(pole, h);
  q2.setFromUnitVectors(u, E.clone().normalize());
  const H = d.multiplyScalar(l).sub(E).applyQuaternion(q3.copy(q2).invert()).normalize(),
    qe = Q().setFromUnitVectors(f, H),
    qh = q2.clone().multiply(qe).invert().multiply(q1);
  B[9].quaternion.slerp(q2, w);
  B[10].quaternion.slerp(qe, w);
  B[11].quaternion.slerp(qh, w);
}
/** The shield hangs from the forearm on the march, and is held upright in front of the body on guard. */
export function hold(rig, B, w, bash) {
  const S = B[22];
  if (!S) return;
  q1.identity();
  for (const i of [1, 2, 3, 9, 10]) q1.multiply(B[i].quaternion);
  q2.setFromEuler(e1.set(-0.1 - bash * 0.1, -0.84 - bash * 0.3 + (B[1].rotation.y + B[2].rotation.y + B[3].rotation.y) * 0.85, 0, 'YXZ'));
  S.quaternion.identity().slerp(q1.invert().multiply(q2), w);
}

/** The bright streak that a blade leaves behind it. It is worked out afresh from the stroke itself, so it is a clean arc at any frame rate. */
const N = 30,
  AGE = 0.085,
  LEN = {
    longsword: 0.95,
    broadsword: 0.9,
    shortsword: 0.66,
    scimitar: 0.95,
    bastard: 1.15,
    greatsword: 1.42,
    handaxe: 0.5,
    battleaxe: 0.78,
    halberd: 1.6,
    mace: 0.62,
    morningstar: 0.64,
    hammer: 0.62,
    flail: 0.8,
    staff: 1.1,
    dagger: 0.38,
    stiletto: 0.4,
    spear: 1.3,
    trident: 1.3,
    pike: 1.9,
    lucerne: 1.6,
    bo: 1.1,
    whip: 1.2,
  };
export function streak(rig, s) {
  const A = s.act,
    q = A?.t ?? 0,
    on = A && !(s.dead > 0) && ['slash', 'chop', 'swipe'].includes(A.k) && LEN[rig.spec.wpn] && q > CUT[0] + 0.02 && q < CUT[2] + AGE;
  let T = rig.trail;
  if (!on) {
    if (T) T.visible = false;
    return;
  }
  if (!T) {
    const g = new THREE.BufferGeometry(),
      ix = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
    for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(ix);
    T = rig.trail = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      }),
    );
    T.frustumCulled = false;
    T.renderOrder = 6;
    rig.group.add(T);
  }
  T.visible = true;
  const P = T.geometry.attributes.position,
    C = T.geometry.attributes.color,
    B = rig.bones,
    end = Math.min(q, CUT[2]),
    L = LEN[rig.spec.wpn],
    sw = rig.sw,
    k = rig.mesh.scale,
    glow = rig.spec.wglow ? new THREE.Color(rig.spec.wglow) : null;
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1),
      t = lerp(Math.min(end, Math.max(CUT[0], q - AGE)), end, u);
    rig.humPose(0, { ...s, act: { ...A, t } }, rig.t, B);
    m1.identity();
    for (const j of [0, 1, 2, 3, 6, 7, 8]) m1.multiply(lx(j, B, m2));
    const f = clamp(1 - (q - t) / AGE, 0, 1) ** 2 * 0.11;
    for (const [e, d, c] of [
      [0, L * lerp(0.97, 0.62, u), 0],
      [1, L, 1],
    ]) {
      v1.set(0, -0.015, 0.01 + d).applyMatrix4(m1);
      P.setXYZ(i * 2 + e, v1.x * k.x, v1.y * k.y, v1.z * k.z);
      glow
        ? C.setXYZ(i * 2 + e, glow.r * f * c * 1.6, glow.g * f * c * 1.6, glow.b * f * c * 1.6)
        : C.setXYZ(i * 2 + e, f * c * 0.85, f * c * 0.92, f * c);
    }
  }
  P.needsUpdate = C.needsUpdate = true;
  rig.sw = sw;
  rig.humPose(0, s, rig.t, B);
}

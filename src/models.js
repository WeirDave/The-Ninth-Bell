// Character and creature models, built in code: one skinned mesh per actor, posed procedurally.
import * as THREE from 'three';
import { propMaterial } from './gfx.js';
import { BUILDS, GUISE, dressOf } from './looks.js';
import { isA } from '../pixel/classes.js';
import { wears } from '../pixel/party.js';
import { clamp, lerp, smooth } from './util.js';
import { BASES } from './items.js';
import { figure, METAL } from './figure.js';
import { FACES } from './face.js';
import { ghoul, troll, ogre, gnoll, quad, spider, paw } from './beast.js';
import { tube, sheet } from './sculpt.js';
import { risen } from './risen.js';
import { smelted } from './smelted.js';
import { brothers } from './brothers.js';
import { Builder, mat, memo, box, sph, cyl, cone, torus, loft } from './builder.js';
export * from './builder.js';
import { body, armsOf, secondHand, hold, cadence, streak } from './stance.js';

const blade = (len, w, th = 0.012, tip = 0.16) => {
  const s = new THREE.Shape();
  s.moveTo(-w, 0);
  s.lineTo(w, 0);
  s.lineTo(w * 0.82, len - tip);
  s.lineTo(0, len);
  s.lineTo(-w * 0.82, len - tip);
  const g = new THREE.BufferGeometry();
  const y1 = len - tip;
  const P = [
    [-w, 0, 0],
    [0, 0, th],
    [w, 0, 0],
    [0, 0, -th],
    [-w * 0.82, y1, 0],
    [0, y1, th * 0.8],
    [w * 0.82, y1, 0],
    [0, y1, -th * 0.8],
    [0, len, 0],
  ];
  const F = [
    [0, 1, 5],
    [0, 5, 4],
    [1, 2, 6],
    [1, 6, 5],
    [2, 3, 7],
    [2, 7, 6],
    [3, 0, 4],
    [3, 4, 7],
    [4, 5, 8],
    [5, 6, 8],
    [6, 7, 8],
    [7, 4, 8],
    [0, 3, 2],
    [0, 2, 1],
  ];
  const a = [];
  for (const f of F) for (const i of f) a.push(...P[i]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
  g.computeVertexNormals();
  return g;
};
/** An axe head: thick at the socket, spreading to a thin curved edge. It points along +X. */
const axeG = (R, h0, up, dn, bow = 0.035) =>
  sheet(
    28,
    9,
    (u, v) => {
      const a = u * 6.2832,
        c = Math.cos(a),
        s = Math.sin(a),
        k = v ** 1.7,
        y = s * (s > 0 ? h0 + (up - h0) * k : h0 + (dn - h0) * k),
        e = v > 0.8 ? 1 - ((v - 0.8) / 0.2) * 0.97 : 1;
      return [
        0.012 + v * R + (1 - s * s) * bow * v * v,
        y,
        Math.sign(c) * Math.abs(c) ** 0.35 * (0.021 - 0.013 * Math.min(1, v * 1.6)) * e,
      ];
    },
    { wrap: true, c: [R * 0.5, 0, 0], tint: (u, v) => (v > 0.8 ? 1.35 : v < 0.16 ? 0.7 : 0.95) },
  );

const STEEL = '#b9bec6',
  IRON = '#7d8288',
  WOOD = '#5a3c22',
  LEATH = '#4a3220',
  BRASS = '#b48a3c',
  BRONZE = '#8f6a35',
  BONE = '#cdbf9d';
const mS = [1, 0.34, 0, 0],
  mI = [0.9, 0.5, 0, 0],
  mW = [0, 0.8, 0, 2],
  mL = [0, 0.7, 0, 0],
  mB = [1, 0.3, 0, 0],
  mBone = [0, 0.72, 0, 0],
  mC = [0, 0.95, 0, 4];

/** Add a weapon with its grip at the origin and its length along local +Y, transformed by `m`. */
export function weaponParts(b, base, m, bone = 0, o = {}) {
  const A = (g, mm, c, mr) => b.add(g, m.clone().multiply(mm), c, mr, bone);
  const gl = o.glow;
  const bl = gl ? [0.6, 0.3, 1.6, 0] : mS,
    bc = gl || (o.fine && !o.plus ? '#959aa2' : o.old ? '#8b8478' : o.plus ? '#cfd8e6' : STEEL),
    mm = o.old ? [0.8, 0.62, 0, 0] : o.fine && !gl ? [1, 0.3, 0, 11] : bl;
  const sword = (len, w, grip, guard) => {
    A(blade(len, w, 0.014, len * 0.16), mat(0, grip * 0.5 + 0.03), bc, mm);
    A(box(), mat(0, grip * 0.5 + 0.015, 0, 0, 0, 0, guard, 0.035, 0.045), o.plus ? BRASS : IRON, mB);
    A(cyl(1, 1, 7), mat(0, 0, 0, 0, 0, 0, 0.019, grip, 0.019), LEATH, mL);
    A(sph(8, 6), mat(0, -grip * 0.5 - 0.02, 0, 0, 0, 0, 0.034), o.plus ? BRASS : IRON, mB);
  };
  const haft = (len, off = 0, r = 0.02) => A(cyl(1, 1, 7), mat(0, off, 0, 0, 0, 0, r, len, r), WOOD, mW);
  switch (base) {
    case 'dagger':
    case 'dart':
      sword(base === 'dart' ? 0.2 : 0.3, 0.02, 0.12, 0.1);
      break;
    case 'shortsword':
      sword(0.55, 0.032, 0.14, 0.18);
      break;
    case 'longsword':
      sword(0.84, 0.032, 0.16, 0.24);
      break;
    case 'broadsword':
      sword(0.78, 0.045, 0.16, 0.2);
      break;
    case 'scimitar':
      for (let i = 0; i < 6; i++)
        A(box(), mat(0, 0.15 + i * 0.13, i * i * 0.009, i * 0.1, 0, 0, 0.012, 0.15, 0.06 - (i === 5 ? 0.025 : 0)), bc, mm);
      A(box(), mat(0, 0.09, 0, 0, 0, 0, 0.05, 0.03, 0.16), BRASS, mB);
      A(cyl(1, 1, 7), mat(0, 0, 0, 0, 0, 0, 0.019, 0.16, 0.019), LEATH, mL);
      break;
    case 'bastard':
      sword(1.0, 0.036, 0.26, 0.28);
      break;
    case 'greatsword':
      sword(1.25, 0.044, 0.34, 0.36);
      break;
    case 'handaxe':
    case 'battleaxe': {
      const L = base === 'handaxe' ? 0.55 : 0.85,
        s = base === 'handaxe' ? 0.8 : 1.25;
      haft(L, L * 0.32);
      const g = memo('axe', () => axeG(0.155, 0.038, 0.115, 0.15));
      A(g, mat(0, L * 0.72, 0, 0, -Math.PI / 2, 0, s), bc, mm);
      base === 'battleaxe'
        ? A(g, mat(0, L * 0.72, 0, 0, Math.PI / 2, 0, s * 0.8), bc, mm)
        : A(box(), mat(0, L * 0.72, -0.035, 0, 0, 0, 0.03, 0.045, 0.05), IRON, mI);
      A(cyl(1, 1, 10), mat(0, L * 0.72, 0, 0, 0, 0, 0.03, 0.11, 0.034), IRON, mI);
      for (let i = 0; i < 7; i++) A(torus(0.3), mat(0, -0.09 + i * 0.03, 0, 1.57, 0, 0.1, 0.0175), LEATH, mL);
      break;
    }
    case 'halberd': {
      haft(1.9, 0.35);
      const g = memo('halb', () => axeG(0.17, 0.06, 0.13, 0.2, 0.02));
      A(g, mat(0, 1.08, 0, 0, -Math.PI / 2, 0, 1.2), bc, mm);
      A(cyl(1, 1, 10), mat(0, 1.1, 0, 0, 0, 0, 0.027, 0.24, 0.03), IRON, mI);
      A(blade(0.38, 0.03, 0.014, 0.3), mat(0, 1.25), bc, mm);
      A(cone(5), mat(0, 1.08, -0.12, -Math.PI / 2, 0, 0, 0.03, 0.18, 0.03), IRON, mI);
      break;
    }
    case 'club':
      A(
        memo('club', () =>
          tube(
            Array.from({ length: 18 }, (_, i) => {
              const t = i / 17;
              return [Math.sin(t * 5) * 0.009, -0.13 + t * 0.92, Math.cos(t * 4) * 0.008];
            }),
            t => (0.024 + 0.055 * t ** 1.4 * (t > 0.94 ? 0.8 : 1)) * (1 + 0.1 * Math.sin(t * 34)),
            10,
            { tint: t => 0.65 + 0.35 * Math.sin(t * 23) ** 2 },
          ),
        ),
        mat(),
        WOOD,
        mW,
      );
      if (o.spiked)
        for (let i = 0; i < 8; i++)
          A(
            cone(4),
            mat(
              Math.cos(i * 2.4) * 0.06,
              0.4 + i * 0.035,
              Math.sin(i * 2.4) * 0.06,
              Math.sin(i * 2.4) * 1.57,
              0,
              -Math.cos(i * 2.4) * 1.57,
              0.012,
              0.07,
              0.012,
            ),
            IRON,
            mI,
          );
      break;
    case 'mace':
    case 'morningstar':
      haft(0.6, 0.22);
      A(sph(9, 7), mat(0, 0.56, 0, 0, 0, 0, base === 'mace' ? 0.055 : 0.08), bc, mm);
      for (let i = 0; i < (base === 'mace' ? 6 : 10); i++) {
        const a = (i / (base === 'mace' ? 6 : 10)) * 6.283 * (base === 'mace' ? 1 : 3);
        base === 'mace'
          ? A(box(), mat(Math.cos(a) * 0.065, 0.56, Math.sin(a) * 0.065, 0, -a, 0, 0.07, 0.17, 0.014), bc, mm)
          : A(
              cone(4),
              mat(
                Math.cos(a) * 0.09,
                0.51 + (i % 3) * 0.05,
                Math.sin(a) * 0.09,
                Math.sin(a) * 1.57,
                0,
                -Math.cos(a) * 1.57,
                0.014,
                0.07,
                0.014,
              ),
              bc,
              mm,
            );
      }
      break;
    case 'hammer':
      haft(0.62, 0.22);
      A(box(), mat(0, 0.55, 0.02, 0, 0, 0, 0.075, 0.085, 0.17), bc, mm);
      A(cone(5), mat(0, 0.55, -0.11, -1.57, 0, 0, 0.03, 0.11, 0.03), bc, mm);
      break;
    case 'maul':
      haft(1.5, 0.35, 0.03);
      for (const [z0, L, R] of [
        [0, 0.4, 0.148],
        [0.2, 0.09, 0.175],
        [-0.2, 0.09, 0.175],
        [0.255, 0.03, 0.15],
        [-0.255, 0.03, 0.15],
      ])
        A(cyl(1, 1, 32), mat(0, 1.1, z0, 1.57, 0, 0, R, L, R), Math.abs(z0) > 0.23 ? '#4a3420' : BRONZE, [1, 0.42, 0, 11]);
      for (const s of [-1, 1]) {
        A(torus(0.045), mat(0, 1.1, s * 0.146, 0, 0, 0, 0.152), '#ff4a0c', [0, 0.5, 1.5, 0]);
        A(torus(0.045), mat(0, 1.1, s * 0.247, 0, 0, 0, 0.165), BRASS, mB);
        A(cyl(1, 1, 12), mat(0, 1.1 + s * 0.165, 0, 0, 0, 0, 0.05, 0.06, 0.05), IRON, mI);
      }
      break;
    case 'flail':
      haft(0.6, 0.2);
      for (let i = 0; i < 4; i++) A(torus(0.3), mat(0, 0.52 + i * 0.035, 0.02 * i, 0, (i % 2) * 1.57, 0, 0.018), IRON, mI);
      A(sph(8, 6), mat(0, 0.7, 0.08, 0, 0, 0, 0.065), bc, mm);
      for (let i = 0; i < 6; i++)
        A(
          cone(4),
          mat(Math.cos(i) * 0.07, 0.7, 0.08 + Math.sin(i) * 0.07, Math.sin(i) * 1.57, 0, -Math.cos(i) * 1.57, 0.012, 0.05, 0.012),
          bc,
          mm,
        );
      break;
    case 'staff':
      haft(1.75, 0.2, 0.021);
      if (o.orb) {
        A(sph(10, 8), mat(0, 1.12, 0, 0, 0, 0, 0.055), o.orb, [0, 0.2, 2.2, 0]);
        for (let i = 0; i < 4; i++) A(torus(0.12, 2.2), mat(0, 1.1, 0, 0, i * 1.57, 0.5, 0.085), IRON, mI);
      } else {
        A(cyl(1, 1, 7), mat(0, 1.05, 0, 0, 0, 0, 0.027, 0.08, 0.027), IRON, mI);
        A(cyl(1, 1, 7), mat(0, -0.62, 0, 0, 0, 0, 0.027, 0.08, 0.027), IRON, mI);
      }
      break;
    case 'shortbow':
    case 'composite':
    case 'longbow': {
      const L = base === 'longbow' ? 0.82 : base === 'composite' ? 0.66 : 0.58,
        horn = base === 'composite';
      for (const s of [1, -1])
        for (let i = 0; i < 6; i++) {
          const t0 = i / 6,
            t1 = (i + 1) / 6,
            y0 = t0 * L,
            y1 = t1 * L,
            z0 = -t0 * t0 * 0.26,
            z1 = -t1 * t1 * 0.26;
          A(
            cyl(1, 1, 6),
            mat(
              0,
              (s * (y0 + y1)) / 2,
              (z0 + z1) / 2,
              s * Math.atan2(z1 - z0, y1 - y0),
              0,
              0,
              0.019 - t0 * 0.009,
              Math.hypot(y1 - y0, z1 - z0) * 1.08,
              0.019 - t0 * 0.009,
            ),
            horn && i > 3 ? BONE : horn ? '#3a2418' : o.plus ? '#6e4a2a' : WOOD,
            mW,
          );
        }
      // The tips of this one bend forward again.
      if (horn) for (const s of [1, -1]) A(cyl(1, 1, 6), mat(0, s * (L + 0.04), -0.23, s * 0.65, 0, 0, 0.011, 0.13, 0.011), BONE, mBone);
      A(cyl(1, 1, 4), mat(0, 0, -0.26, 0, 0, 0, 0.003, L * 2, 0.003), '#d8d0b8', mL);
      A(cyl(1, 1, 7), mat(0, 0, 0, 0, 0, 0, 0.024, 0.13, 0.024), LEATH, mL);
      break;
    }
    case 'spear':
      haft(1.75, 0.3);
      A(cyl(1, 1, 10), mat(0, 1.19, 0, 0, 0, 0, 0.026, 0.14, 0.026), IRON, mI);
      A(blade(0.34, 0.042, 0.014, 0.24), mat(0, 1.24), bc, mm);
      break;
    case 'trident':
      haft(1.7, 0.27);
      A(cyl(1, 1, 10), mat(0, 1.12, 0, 0, 0, 0, 0.026, 0.12, 0.026), IRON, mI);
      A(box(), mat(0, 1.19, 0, 0, 0, 0, 0.27, 0.03, 0.03), bc, mm);
      for (const x of [-0.12, 0, 0.12]) {
        A(cyl(1, 1, 7), mat(x, 1.32, 0, 0, 0, 0, 0.012, 0.25 + (x ? 0 : 0.06), 0.012), bc, mm);
        A(cone(5), mat(x, 1.48 + (x ? 0 : 0.03), 0, 0, 0, 0, 0.027, 0.11, 0.02), bc, mm);
      }
      break;
    case 'pike':
      haft(2.5, 0.6, 0.019);
      A(cyl(1, 1, 10), mat(0, 1.8, 0, 0, 0, 0, 0.024, 0.34, 0.024), IRON, mI);
      A(blade(0.26, 0.026, 0.016, 0.2), mat(0, 1.94), bc, mm);
      break;
    case 'lucerne':
      haft(1.9, 0.35);
      A(cyl(1, 1, 10), mat(0, 1.12, 0, 0, 0, 0, 0.027, 0.26, 0.03), IRON, mI);
      A(box(), mat(0, 1.14, 0.09, 0, 0, 0, 0.055, 0.06, 0.13), bc, mm);
      // Four short claws in front, a beak behind and a spike on top.
      for (const x of [-0.022, 0.022])
        for (const y of [-0.024, 0.024]) A(cone(4), mat(x, 1.14 + y, 0.19, 1.57, 0, 0, 0.018, 0.09, 0.018), bc, mm);
      A(cone(5), mat(0, 1.14, -0.13, -1.75, 0, 0, 0.032, 0.22, 0.022), bc, mm);
      A(cone(5), mat(0, 1.42, 0, 0, 0, 0, 0.024, 0.36, 0.024), bc, mm);
      break;
    case 'bo':
      haft(1.7, 0.2, 0.016);
      for (const y of [-0.05, 0.45]) A(cyl(1, 1, 8), mat(0, y, 0, 0, 0, 0, 0.0195, 0.18, 0.0195), LEATH, mL);
      break;
    case 'whip':
      A(cyl(1, 1, 8), mat(0, 0.02, 0, 0, 0, 0, 0.018, 0.26, 0.018), LEATH, mL);
      A(sph(8, 6), mat(0, -0.12, 0, 0, 0, 0, 0.026), o.plus ? BRASS : IRON, mB);
      // The lash hangs in loops from the hand.
      A(
        memo('lash', () =>
          tube(
            Array.from({ length: 64 }, (_, i) => {
              const t = i / 63,
                a = t * 15,
                r = 0.05 + 0.11 * Math.min(1, t * 3);
              return [0.012 * Math.sin(a * 0.5), 0.15 + r * (1 - Math.cos(a)) + t * 0.05, 0.16 * t + r * Math.sin(a)];
            }),
            t => 0.013 * (1 - t * 0.75),
            6,
          ),
        ),
        mat(),
        gl || '#6b4629',
        gl ? bl : mL,
      );
      break;
    case 'stiletto':
      A(cone(4), mat(0, 0.24, 0, 0, 0.785, 0, 0.0135, 0.36, 0.0135), bc, mm);
      A(cyl(1, 1, 6), mat(0, 0.065, 0, 0, 0, 1.57, 0.009, 0.1, 0.009), o.plus ? BRASS : IRON, mB);
      A(cyl(1, 1, 7), mat(0, 0, 0, 0, 0, 0, 0.014, 0.12, 0.014), '#241c1a', mL);
      A(sph(8, 6), mat(0, -0.075, 0, 0, 0, 0, 0.02), o.plus ? BRASS : IRON, mB);
      break;
    case 'knives':
      for (const [x, r] of [
        [0, 0],
        [0.035, -0.3],
        [-0.035, 0.3],
      ]) {
        A(blade(0.19, 0.024, 0.008, 0.11), mat(x, 0.05, 0, 0, 0, r), bc, mm);
        A(box(), mat(x * 0.7, -0.01, 0, 0, 0, r, 0.022, 0.13, 0.012), IRON, mI);
      }
      break;
    case 'knife':
      A(blade(0.2, 0.026, 0.008, 0.12), mat(0, 0.03), bc, mm);
      A(box(), mat(0, -0.03, 0, 0, 0, 0, 0.022, 0.13, 0.012), IRON, mI);
      break;
    case 'javelins':
    case 'javelin':
      haft(1.25, 0.05, 0.0125);
      A(cone(5), mat(0, 0.76, 0, 0, 0, 0, 0.024, 0.2, 0.024), bc, mm);
      A(cyl(1, 1, 8), mat(0, 0.03, 0, 0, 0, 0, 0.0165, 0.17, 0.0165), LEATH, mL);
      break;
    case 'blowgun':
      A(cyl(1, 1, 10), mat(0, 0.42, 0, 0, 0, 0, 0.016, 1.15, 0.016), '#9a7a44', mW);
      for (const y of [0.08, 0.4, 0.72]) A(cyl(1, 1, 10), mat(0, y, 0, 0, 0, 0, 0.0185, 0.05, 0.0185), LEATH, mL);
      A(cyl(0.7, 1, 10), mat(0, -0.17, 0, 0, 0, 0, 0.026, 0.05, 0.026), BONE, mBone);
      break;
    case 'staffsling':
      haft(1.5, 0.3, 0.019);
      // The two cords and the pouch at the end of the staff, with a stone in it.
      for (const s of [-1, 1]) A(cyl(1, 1, 5), mat(s * 0.026, 0.9, 0.055, 0.22, 0, s * 0.14, 0.005, 0.34, 0.005), LEATH, mL);
      A(sph(10, 7), mat(0, 0.72, 0.09, 0, 0, 0, 0.062, 0.045, 0.055), LEATH, mL);
      A(sph(8, 6), mat(0, 0.75, 0.09, 0, 0, 0, 0.045), gl || '#8a8580', gl ? bl : mL);
      break;
    case 'crossbow':
    case 'handbow': {
      // Held by the stock, which lies along Z and points to the front.
      const S = base === 'crossbow' ? 1 : 0.58,
        w = 0.36 * S;
      A(box(), mat(0, 0, 0.08 * S, 0, 0, 0, 0.05 * S, 0.06 * S, 0.7 * S), o.plus ? '#6e4a2a' : WOOD, mW);
      A(box(), mat(0, -0.035 * S, -0.26 * S, 0.25, 0, 0, 0.05 * S, 0.09 * S, 0.2 * S), o.plus ? '#6e4a2a' : WOOD, mW);
      for (const s of [-1, 1]) {
        A(box(), mat(s * w * 0.5, 0.02, 0.38 * S, 0, s * 0.3, 0, w * 1.06, 0.035 * S, 0.028 * S), bc, mm);
        A(box(), mat(s * w * 0.5, 0.036 * S, 0.17 * S, 0, -s * 0.24, 0, w * 1.03, 0.006, 0.006), '#d8d0b8', mL);
      }
      A(torus(0.16), mat(0, 0, 0.47 * S, 0, 0, 0, 0.05 * S), IRON, mI);
      A(box(), mat(0, -0.07 * S, -0.04 * S, 0.35, 0, 0, 0.012, 0.09 * S, 0.016), IRON, mI);
      A(cyl(1, 1, 5), mat(0, 0.042 * S, 0.27 * S, 1.57, 0, 0, 0.008, 0.36 * S, 0.008), '#c9c2b0', mW);
      A(cone(4), mat(0, 0.042 * S, 0.48 * S, 1.57, 0, 0, 0.015, 0.06, 0.015), IRON, mI);
      break;
    }
    case 'sling':
      A(box(), mat(0, -0.08, 0, 0, 0, 0, 0.02, 0.26, 0.006), LEATH, mL);
      A(sph(6, 5), mat(0, -0.22, 0, 0, 0, 0, 0.03), IRON, mL);
      break;
  }
}
// ---- humanoids -------------------------------------------------------------------
const HP = [
  [-1, 0, 0, 0],
  [0, 0, 0.95, 0],
  [1, 0, 1.1, 0],
  [2, 0, 1.28, 0],
  [3, 0, 1.5, 0],
  [4, 0, 1.58, 0.01],
  [3, -0.2, 1.44, 0],
  [6, -0.235, 1.16, 0],
  [7, -0.25, 0.89, 0.03],
  [3, 0.2, 1.44, 0],
  [9, 0.235, 1.16, 0],
  [10, 0.25, 0.89, 0.03],
  [1, -0.1, 0.92, 0],
  [12, -0.11, 0.5, 0.01],
  [13, -0.11, 0.09, 0],
  [1, 0.1, 0.92, 0],
  [15, 0.11, 0.5, 0.01],
  [16, 0.11, 0.09, 0],
  [3, 0, 1.42, -0.13],
  [18, 0, 1.02, -0.18],
  [19, 0, 0.62, -0.22],
  [5, 0, 1.6, 0.03],
];

function quiver(b) {
  const m = mat(-0.08, 1.25, -0.19, -0.1, 0, 0.45);
  b.add(cyl(1, 0.85, 8), m.clone().multiply(mat(0, 0, 0, 0, 0, 0, 0.05, 0.46, 0.05)), LEATH, mL, 3);
  for (let i = 0; i < 6; i++) {
    b.add(cyl(1, 1, 4), m.clone().multiply(mat(Math.cos(i) * 0.022, 0.27, Math.sin(i) * 0.022, 0, 0, 0, 0.005, 0.16, 0.005)), WOOD, mW, 3);
    b.add(box(), m.clone().multiply(mat(Math.cos(i) * 0.022, 0.32, Math.sin(i) * 0.022, 0, i, 0, 0.025, 0.06, 0.004)), '#c9c2b0', mC, 3);
  }
}

const BUILD = {
  person: (b, o) => figure(b, o, { weapon: weaponParts }),
  skeleton: (b, o) =>
    figure(
      b,
      {
        ...o,
        bones: 1,
        old: !o.ember,
        sex: 'm',
        armor: o.plate ? 'plate' : o.mail ? 'chain' : 'none',
        rag: o.wpn === 'shortbow' ? '#33291f' : '#3a2f26',
        cloth: '#352a24',
        cloth2: '#1d1713',
        trim: '#4a3c28',
        shieldC: '#3a2622',
        noGear: 1,
        helm: o.plate ? 'greathelm' : o.helm ? 'helm' : o.cap ? 'cap' : null,
        recol: o.ember ? { [METAL.STEEL]: '#3d3735', [METAL.DARK]: '#241f1d', [METAL.MAILC]: '#2f2a28', [METAL.BRASS]: '#5a3a20' } : null,
        wglow: o.ember ? '#c2461a' : null,
      },
      { weapon: weaponParts, ember: o.ember },
    ),
  zombie: (b, o) => {
    const v = o.v || 0,
      sk = '#6a7259';
    figure(
      b,
      {
        ...o,
        sculpt: 1,
        seed: v * 17,
        torn: 1,
        armor: 'cloth',
        cloth: v % 2 ? '#4d4436' : '#38352f',
        cloth2: '#26201a',
        trim: '#2b241b',
        skin: sk,
        bareArms: 1,
        noGear: 1,
        claws: 1,
        boot: '#241b14',
        hair: v % 3 ? '#2b251f' : '#5a554a',
        tonsure: v % 3 === 0,
        bulk: 1.05,
        eye: '#d8d2a0',
        face: { gaunt: 1.4, rot: 1.6, age: 1.6, jaw: v % 2 ? -0.4 : 0.8, stubble: 0, nose: -0.8 + (v % 3) * 0.7 },
      },
      { weapon: weaponParts, paw },
    );
  },
  ghoul: (b, o) => {
    if (!o.robe) return ghoul(b, o);
    figure(
      b,
      {
        ...o,
        armor: 'robe',
        cloth: '#241818',
        cloth2: '#15100f',
        trim: '#5e4c2c',
        sigil: 1,
        holy: 1,
        mantle: 1,
        mantleC: '#1a1211',
        cloak: '#1c1312',
        fur: '#241f1b',
        noGear: 1,
        ghoul: 1,
        claws: 1,
        skin: '#8a8672',
        crown: 0,
      },
      { weapon: weaponParts, paw },
    );
  },
  shadow: (b, o) =>
    figure(
      b,
      {
        ...o,
        armor: 'robe',
        plain: 1,
        cloth: '#07080c',
        cloth2: '#050609',
        skin: '#050609',
        hood: 1,
        eye: '#bfe0ff',
        noGear: 1,
        void: 1,
        claws: 1,
        rope: '#0a0b10',
        face: { gaunt: 1.6, stubble: 0 },
      },
      { weapon: weaponParts, paw },
    ),
  wight: (b, o) =>
    figure(
      b,
      {
        ...o,
        armor: 'chain',
        old: 1,
        cloth: '#1f232a',
        cloth2: '#15171b',
        trim: '#4a4636',
        skin: '#74828a',
        hair: '#c8ccd0',
        long: 1,
        hairdo: 'loose',
        tail: 1,
        eye: '#7fd0ff',
        cloak: '#171a21',
        fur: '#23252b',
        noGear: 1,
        crown: 1,
        face: { gaunt: 1.3, rot: 0.8, age: 1.5, stubble: 0, jaw: -0.4, nose: -0.6 },
      },
      { weapon: weaponParts },
    ),
  cultist: (b, o) => {
    const kit = { weapon: weaponParts },
      orb = o.wpn === 'staff' ? '#ff7a2a' : null;
    if (o.abbot)
      return figure(
        b,
        {
          ...o,
          armor: 'robe',
          hood: 0,
          cloth: '#4a3a26',
          cloth2: '#7a5c26',
          trim: '#94742f',
          sigil: 1,
          mantle: 1,
          mantleC: '#2c1d14',
          holy: 1,
          cloak: '#2e1d14',
          fur: '#1f1a17',
          rope: '#94742f',
          hair: '#c9c4ba',
          tonsure: 1,
          beard: 1.2,
          face: { age: 1.4, nose: 1, jaw: -0.3, cheek: 0.8, gaunt: 1, brow: 1.1, iris: [0.35, 0.16, 0.04] },
          noGear: 1,
          orb,
        },
        kit,
      );
    if (o.dead)
      return figure(
        b,
        {
          ...o,
          armor: 'robe',
          cloth: o.col,
          cloth2: '#1a1511',
          plain: 1,
          noGear: 1,
          skin: '#767a66',
          eye: '#cfd8b0',
          face: { gaunt: 1.2, rot: 1, age: 1.3, stubble: 0 },
        },
        kit,
      );
    return figure(
      b,
      {
        ...o,
        armor: 'robe',
        hood: 1,
        cloth: o.col || '#33201e',
        cloth2: '#16100e',
        trim: o.col ? '#8a6a30' : '#6a2a1a',
        sigil: !!o.col,
        tight: !o.col,
        noGear: 1,
        holy: 1,
        skin: '#8d7464',
        eye: '#ff9a4a',
        face: { gaunt: 0.6, age: 0.8 },
        orb,
      },
      kit,
    );
  },
  /** One of the bearers, with the cloth of a bier hung between two poles on his back. */
  pall: (b, o) => {
    figure(
      b,
      {
        ...o,
        armor: 'robe',
        plain: 1,
        cloth: '#1d1a20',
        cloth2: '#100e13',
        rope: '#8a6a30',
        noGear: 1,
        claws: 1,
        skin: '#7a7a68',
        eye: '#ffb070',
        tonsure: 1,
        hair: '#5a544a',
        face: { gaunt: 1.5, rot: 1.2, age: 1.6, stubble: 0 },
      },
      { weapon: weaponParts, paw },
    );
    const wood = [0, 0.78, 0, 8],
      W = 0.62;
    for (const s of [1, -1]) {
      b.add(cyl(1, 0.9, 8), mat(s * W, 1.08, -0.24, 0, 0, 0, 0.022, 2.16, 0.022), '#4a3220', wood, 3);
      b.add(sph(10, 8), mat(s * W, 2.18, -0.24, 0, 0, 0, 0.04), '#a8803a', [1, 0.4, 0, 0], 3);
    }
    b.add(cyl(1, 1, 8).rotateZ(Math.PI / 2), mat(0, 2.08, -0.24, 0, 0, 0, W * 2, 0.018, 0.018), '#4a3220', wood, 3);
    const hung = (y0, y1, x0, x1, off, c, frayed) =>
      b.add(
        sheet(
          40,
          22,
          (u, v) => {
            const x = lerp(x0, x1, u),
              low = frayed ? y1 + 0.07 * Math.abs(Math.sin(u * 23)) + 0.05 * Math.sin(u * 9) : y1;
            const y = lerp(y0, low, v),
              k = (2.09 - y) / 1.75; // how far down it hangs, so that the gold lies on the black
            return [x, y, -0.24 + off + Math.sin(x * 21) * 0.035 * k + Math.sin(x * 9 + k * 3) * 0.05 * k - 0.12 * k * k];
          },
          { th: 0.008 },
        ),
        null,
        c,
        mW,
        3,
      );
    hung(2.09, 0.34, -W, W, 0, '#141218', 1);
    hung(2.0, 1.94, -W, W, 0.024, '#94742f', 0);
    hung(2.09, 0.5, -0.045, 0.045, -0.02, '#94742f', 0);
    hung(1.62, 1.53, -0.24, 0.24, -0.022, '#94742f', 0);
  },
  /** A porter twice as broad as anybody, with the bar of the gate, a leather apron and the keys. */
  doorward: (b, o) => {
    figure(
      b,
      {
        ...o,
        wpn: null,
        armor: 'robe',
        bulk: 1.38,
        hood: 1,
        plain: 1,
        cloth: '#4a3c30',
        cloth2: '#231b16',
        rope: '#a89a80',
        noGear: 1,
        claws: 1,
        skin: '#7f8270',
        eye: '#ff9a4a',
        face: { gaunt: 1.4, rot: 1.3, age: 1.5, stubble: 0, jaw: 1 },
      },
      { weapon: weaponParts, paw },
    );
    const iron = [0.9, 0.5, 0, 12],
      H = [0.29, 0.86, 0.06];
    b.add(box(), mat(H[0], H[1] + 0.12, H[2], 0, 0, 0, 0.085, 1.62, 0.075), '#5a4028', [0, 0.8, 0, 8], 11);
    for (const y of [-0.6, 0.02, 0.36, 0.82]) b.add(box(), mat(H[0], H[1] + y, H[2], 0, 0, 0, 0.1, 0.06, 0.09), '#4a4a50', iron, 11);
    b.add(torus(0.12), mat(-0.13, 0.9, 0.29, 0, 0, 0, 0.055), '#a8803a', [1, 0.4, 0, 0], 1);
    for (const [a, l] of [
      [-0.03, 0.12],
      [0, 0.16],
      [0.035, 0.11],
    ]) {
      b.add(cyl(1, 1, 6), mat(-0.13 + a, 0.85 - l / 2, 0.3, 0, 0, a * 3, 0.007, l, 0.007), '#6a6a70', iron, 1);
      b.add(box(), mat(-0.13 + a * 1.2 + 0.012, 0.86 - l, 0.3, 0, 0, 0, 0.028, 0.02, 0.008), '#6a6a70', iron, 1);
    }
  },
  gnoll: (b, o) => gnoll(b, o, { weapon: weaponParts, quiver }),
  ogre: (b, o) => ogre(b, o, { weapon: weaponParts }),
  troll,
  founder: (b, o) => {
    const br = [1, 0.4, 0, 11];
    figure(
      b,
      {
        ...o,
        armor: 'plate',
        bulk: 1.42,
        recol: { [METAL.STEEL]: '#6e4f2a', [METAL.DARK]: '#33251a', [METAL.MAILC]: '#4a3a28', [METAL.BRASS]: '#a87a3a' },
        cloth: '#1c1512',
        cloth2: '#120e0c',
        skin: '#6a5648',
        eye: '#ffb060',
        hair: '#7a7068',
        beard: 1.8,
        noGear: 1,
        glove: '#33251a',
        face: { age: 1.5, brow: 1.6, jaw: 1.2, nose: 1.2, gaunt: 0.7, scar: 1, stubble: 0 },
      },
      { weapon: weaponParts },
    );
    b.add(
      loft(
        [
          [1.05, 0.27, 0.25, 0, 0.02],
          [1.15, 0.24, 0.215, 0, 0.02],
          [1.3, 0.235, 0.2, 0, 0.015],
          [1.44, 0.19, 0.16],
          [1.52, 0.1, 0.09],
        ],
        18,
      ),
      null,
      BRONZE,
      br,
      3,
    );
    b.add(torus(0.08), mat(0, 1.07, 0.02, 1.57, 0, 0, 0.27, 0.25, 0.25), BRASS, mB, 3);
    const on = ([x, y]) => {
      const k = clamp((y - 1.05) / 0.39, 0, 1),
        rx = lerp(0.262, 0.192, k),
        rz = lerp(0.236, 0.163, k ** 1.2);
      return [
        x,
        y,
        0.02 * (1 - k) + rz * Math.sqrt(Math.max(0.02, 1 - (x / rx) ** 2)) + 0.0015 + 0.046 * smooth(clamp((y - 1.225) / 0.06, 0, 1)),
      ];
    };
    for (const [P, r] of [
      [
        [
          [-0.03, 1.44],
          [-0.01, 1.4],
          [-0.035, 1.36],
          [0.012, 1.31],
          [-0.008, 1.27],
          [0.03, 1.22],
          [0.014, 1.17],
          [0.04, 1.1],
        ],
        0.0085,
      ],
      [
        [
          [0.012, 1.31],
          [0.05, 1.325],
          [0.07, 1.3],
          [0.115, 1.32],
          [0.14, 1.3],
        ],
        0.006,
      ],
      [
        [
          [-0.035, 1.36],
          [-0.075, 1.345],
          [-0.09, 1.31],
          [-0.14, 1.3],
        ],
        0.0055,
      ],
      [
        [
          [0.03, 1.22],
          [0.075, 1.205],
          [0.095, 1.225],
          [0.15, 1.2],
        ],
        0.0058,
      ],
      [
        [
          [-0.008, 1.27],
          [-0.05, 1.24],
          [-0.06, 1.2],
          [-0.11, 1.17],
          [-0.12, 1.13],
        ],
        0.0065,
      ],
      [
        [
          [-0.06, 1.2],
          [-0.045, 1.16],
          [-0.06, 1.12],
        ],
        0.0045,
      ],
    ])
      b.add(
        tube(P.map(on), t => r * (1 - t * 0.75) * (0.8 + 0.3 * Math.sin(t * 17)), 6, { flat: 0.5, up: () => [0, 0, 1] }),
        null,
        '#ff4a0c',
        [0, 0.5, 1.5, 0],
        3,
      );
    b.add(sph(14, 9), mat(0.24, 1.5, 0, 0, 0, -0.35, 0.17, 0.13, 0.17), BRONZE, br, 9);
    b.add(
      loft(
        [
          [1.36, 0.15, 0.15, -0.24, 0],
          [1.44, 0.115, 0.115, -0.24, 0],
          [1.56, 0.075, 0.075, -0.24, 0],
          [1.6, 0.02, 0.02, -0.24, 0],
        ],
        14,
      ),
      null,
      BRONZE,
      br,
      6,
    );
    b.add(
      loft(
        [
          [0.9, 0.065, 0.068, -0.25, 0.02],
          [1.02, 0.08, 0.082, -0.243, 0.01],
          [1.16, 0.06, 0.062, -0.236, 0],
        ],
        12,
      ),
      null,
      BRONZE,
      br,
      7,
    );
  },
};
const RISEN = {
  ...risen({ figure, weapon: weaponParts, paw, skeleton: BUILD.skeleton }),
  ...smelted({ figure, weapon: weaponParts, paw }),
  ...brothers({ figure, weapon: weaponParts, paw }),
};
Object.assign(BUILD, RISEN);
const HUMAN = new Set(Object.keys(BUILD)),
  SCULPTED = new Set(['cultist', 'wight', 'founder', 'skeleton', 'shadow', 'gnoll', 'ogre', 'pall', 'doorward', ...Object.keys(RISEN)]);

// ---- quadrupeds, spiders, oddities -------------------------------------------------
const QP = o => {
  const rat = o.style === 'rat',
    y = rat ? 0.42 : 0.52,
    k = rat ? 0.8 : 1;
  return [
    [-1, 0, 0, 0],
    [0, 0, 0.52, 0],
    [1, 0, 0.54, 0.32],
    [2, 0, rat ? 0.52 : 0.64, 0.48],
    [3, 0, rat ? 0.47 : 0.6, 0.5],
    [1, 0, 0.5, -0.48],
    [5, 0, 0.4, -0.75],
    ...[
      [-0.11, 0.3],
      [0.11, 0.3],
      [-0.11, -0.36],
      [0.11, -0.36],
    ].flatMap(([x, z], i) => [
      [1, x, y, z],
      [7 + i * 2, x, 0.25 * k, z + (i > 1 ? -0.05 : 0)],
    ]),
  ];
};
const SPB = () => [
  [-1, 0, 0, 0],
  [0, 0, 0.42, 0],
  [1, 0, 0.45, -0.12],
  ...Array.from({ length: 8 }, (_, i) => {
    const s = i % 2 ? 1 : -1,
      ang = 0.85 - (i >> 1) * 0.56,
      dx = Math.cos(ang) * s,
      dz = Math.sin(ang);
    return [
      [1, dx * 0.12, 0.42, 0.06 + dz * 0.12],
      [3 + i * 2, dx * 0.42, 0.74, 0.06 + dz * 0.42],
    ];
  }).flat(),
];
/** The rounded end of a chest lid. */
const halfDisc = () => memo('halfDisc', () => new THREE.CylinderGeometry(1, 1, 1, 14, 1, false, 0, Math.PI));
/** An open box with a hollow lid of curved planks. The lid hinges at the back, along y .4, z -.25. */
export function chestParts(b, bodyBone = 0, lidBone = 0, o = {}) {
  const w = '#4b3320',
    w2 = '#42301f',
    dark = '#1c130c',
    T = o.q > 1 ? BRASS : IRON,
    tm = o.q > 1 ? mB : mI,
    B = (x, y, z, sx, sy, sz, c = w, m = mW) => b.add(box(), mat(x, y, z, 0, 0, 0, sx, sy, sz), c, m, bodyBone);
  for (const s of [-1, 1]) {
    B(0, 0.2, s * 0.2325, 0.78, 0.4, 0.035);
    B(s * 0.3725, 0.2, 0, 0.035, 0.4, 0.43);
    B(0, 0.22, s * 0.213, 0.71, 0.34, 0.004, dark);
    B(s * 0.353, 0.22, 0, 0.004, 0.34, 0.425, dark);
  }
  B(0, 0.045, 0, 0.71, 0.03, 0.43, dark);
  B(0, 0.03, 0.256, 0.82, 0.06, 0.03, T, tm);
  B(0, 0.03, -0.256, 0.82, 0.06, 0.03, T, tm);
  for (const s of [-1, 1]) B(s * 0.396, 0.03, 0, 0.03, 0.06, 0.54, T, tm);
  for (const x of [-0.33, 0, 0.33]) for (const s of [-1, 1]) B(x, 0.2, s * 0.254, 0.07, 0.4, 0.018, T, tm);
  B(0, 0.325, 0.268, 0.1, 0.12, 0.02, BRASS, mB);
  B(0, 0.32, 0.28, 0.02, 0.045, 0.01, '#050403', mL);
  const L = (x, r, a, sx, th, wd, c, m) =>
      b.add(box(), mat(x, 0.4 + Math.sin(a) * r, Math.cos(a) * r, -a, 0, 0, sx, wd, th), c, m, lidBone),
    n = 8;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI;
    L(0, 0.232, a, 0.78, 0.03, 0.101, i % 2 ? w : w2, mW);
    L(0, 0.2145, a, 0.71, 0.004, 0.088, dark, mW);
    for (const x of [-0.33, 0, 0.33]) L(x, 0.253, a, 0.07, 0.014, 0.106, T, tm);
  }
  for (const s of [-1, 1]) {
    b.add(halfDisc(), mat(s * 0.3725, 0.4, 0, 0, 0, Math.PI / 2, 0.235, 0.035, 0.235), w, mW, lidBone);
    b.add(box(), mat(s * 0.3725, 0.403, 0, 0, 0, 0, 0.035, 0.008, 0.46), w2, mW, lidBone);
  }
  b.add(box(), mat(0, 0.425, 0.262, 0, 0, 0, 0.06, 0.09, 0.016), BRASS, mB, lidBone);
}
function mimic(b) {
  chestParts(b, 1, 2);
  for (let i = 0; i < 9; i++) {
    b.add(cone(5), mat(-0.32 + i * 0.08, 0.45, 0.22, 0, 0, 0, 0.026, 0.13, 0.026), '#e6dcb8', mBone, 1);
    b.add(cone(5), mat(-0.29 + i * 0.073, 0.4, 0.245, Math.PI, 0, 0, 0.024, 0.11, 0.024), '#e6dcb8', mBone, 2);
  }
  for (let i = 0; i < 6; i++)
    b.add(
      sph(8, 6),
      mat(Math.sin(i) * 0.05, 0.42 - i * 0.03, 0.16 + i * 0.085, 0, 0, 0, 0.1 - i * 0.008, 0.035, 0.07),
      '#8a2430',
      [0, 0.25, 0, 3],
      3,
    );
  for (const s of [-1, 1]) {
    b.add(sph(8, 6), mat(s * 0.18, 0.5, 0.1, 0, 0, 0, 0.05), '#ffce4a', [0, 0.3, 2.5, 0], 2);
    for (let i = 0; i < 2; i++)
      b.add(cone(5), mat(s * 0.34, 0.04, -0.1 + i * 0.25, Math.PI, 0, s * 0.4, 0.07, 0.16, 0.07), '#4b3320', mW, 1);
  }
}
function cube(b) {
  b.add(box(), mat(0, 0.02, 0, 0, 0, 0, 0.01), '#000', mL, 1);
  for (let i = 0; i < 9; i++) {
    const x = Math.sin(i * 2.4) * 0.42,
      z = Math.cos(i * 3.1) * 0.42,
      y = 0.3 + ((i * 0.37) % 1.1);
    i % 3 === 0
      ? (b.add(sph(9, 7), mat(x, y, z, i, i, 0, 0.09, 0.1, 0.11), BONE, mBone, 1),
        b.add(box(), mat(x, y - 0.08, z + 0.03, i, i, 0, 0.07, 0.04, 0.08), BONE, mBone, 1))
      : b.add(cyl(1, 1, 5), mat(x, y, z, i, 0, i * 2, 0.02, 0.36, 0.02), BONE, mBone, 1);
  }
  weaponParts(b, 'longsword', mat(0.2, 0.5, 0.1, 0.7, 0, 0.9), 1, { old: 1 });
}

// ---- the rig -------------------------------------------------------------------------
/** Shapes are remembered for the next figure that looks the same; the oldest are forgotten first. */
const SHAPES = new Map(),
  KEEP = 60;
/** Lets go of a figure's shape and skeleton. A shape that no figure uses any more leaves graphics memory, and goes back when it is next drawn. */
const release = ({ geometry: g, skeleton }) => {
  if (--g.userData.users <= 0) g.dispose();
  skeleton.dispose();
};
/** Makes a monster's shape ahead of time. */
export const ready = model => {
  new Rig(model).dispose();
};
let kept = null; // see dispose
export class Rig {
  constructor(spec) {
    if (SCULPTED.has(spec.kind)) spec = { ...spec, sculpt: 1 };
    this.spec = spec;
    this.group = new THREE.Group();
    this.hum = HUMAN.has(spec.kind);
    this.t = Math.random() * 10;
    this.phase = Math.random() * 6;
    this.cl = [0, 0, 0];
    this.lastRot = 0;
    this.ghost = spec.kind === 'shadow' || spec.ghost;
    this.mat = propMaterial({ transparent: this.ghost, opacity: this.ghost ? 0.72 : 1 });
    this.build(spec);
  }
  build(spec) {
    this.spec = spec;
    const was = this.held && this.mesh;
    if (this.mesh) this.group.remove(this.mesh);
    // Figures that look the same share a single shape, which is made only once.
    const key = JSON.stringify({ ...spec, scale: 0, tall: 0, wide: 0 }),
      had = SHAPES.get(key),
      b = had
        ? {
            add() {
              return this;
            },
          }
        : new Builder(true);
    let bp;
    if (this.hum) {
      if (!had) BUILD[spec.kind](b, spec);
      bp = spec.sculpt ? [...HP, [10, 0.24, 1.03, 0.03]] : HP;
    } else if (spec.kind === 'quad') {
      if (!had) quad(b, spec);
      bp = QP(spec);
    } else if (spec.kind === 'spider') {
      if (!had) spider(b, spec);
      bp = SPB();
    } else if (spec.kind === 'mimic') {
      mimic(b);
      bp = [
        [-1, 0, 0, 0],
        [0, 0, 0, 0],
        [1, 0, 0.4, -0.25],
        [1, 0, 0.4, 0.1],
      ];
    } else {
      cube(b);
      bp = [
        [-1, 0, 0, 0],
        [0, 0, 0, 0],
      ];
    }
    const bones = bp.map(() => new THREE.Bone());
    bp.forEach(([p, x, y, z], i) => {
      if (p < 0) bones[i].position.set(x, y, z);
      else {
        bones[i].position.set(x - bp[p][1], y - bp[p][2], z - bp[p][3]);
        bones[p].add(bones[i]);
      }
    });
    this.bones = bones;
    this.rest = bones.map(q => q.position.clone());
    const g = had || b.geometry();
    g.userData.users = (g.userData.users || 0) + 1;
    SHAPES.delete(key);
    SHAPES.set(key, g);
    if (SHAPES.size > KEEP) SHAPES.delete(SHAPES.keys().next().value);
    this.held = true;
    if (was) release(was); // only now, in case it is the same shape again
    const mesh = (this.mesh = new THREE.SkinnedMesh(g, this.mat));
    mesh.add(bones[0]);
    mesh.bind(new THREE.Skeleton(bones));
    mesh.castShadow = !this.ghost;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.group.add(mesh);
    const s = spec.scale || 1;
    mesh.scale.set(s * (spec.wide || 1), s * (spec.tall || 1), s * (spec.wide || 1));
    this.height = (this.hum ? 1.85 : spec.kind === 'cube' ? 1.6 : 0.9) * s * (spec.tall || 1);
    if (spec.kind === 'cube' && !this.jelly) {
      this.jelly = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 1.6, 1.5, 6, 6, 6),
        new THREE.MeshPhysicalMaterial({
          color: spec.clear ? '#a8dcd4' : '#7fa88a',
          transparent: true,
          opacity: 0.34,
          roughness: 0.08,
          metalness: 0,
          clearcoat: 1,
          emissive: spec.clear ? '#1c4a50' : '#1a3a2a',
          emissiveIntensity: 0.35,
          depthWrite: false,
        }),
      );
      this.jelly.position.y = 0.8;
      this.group.add(this.jelly);
    }
  }
  /** Uses a material that belongs to somebody else, and that outlives this figure. */
  lend(m) {
    this.mat.dispose();
    this.mat = this.mesh.material = m;
    this.lent = true;
  }
  /** Releases everything this figure has in graphics memory. It may be called more than once. */
  dispose() {
    if (!this.held) return;
    this.held = false;
    const drawn = this.mesh.skeleton.boneTexture;
    release(this.mesh);
    for (const o of [this.jelly, this.trail])
      if (o) {
        o.geometry.dispose();
        o.material.dispose();
      }
    // Shaders are thrown away with the last material that uses them. One material is kept, so that they are still there when a whole game is closed and another is loaded.
    if (this.lent) return;
    if (drawn && !this.ghost) {
      kept?.dispose();
      kept = this.mat;
    } else this.mat.dispose();
  }
  /** World position of a hand bone, for spells and arrows. */
  hand(left, out = new THREE.Vector3()) {
    const b = this.hum ? this.bones[left ? 11 : 8] : this.bones[Math.min(3, this.bones.length - 1)];
    return b.getWorldPosition(out);
  }
  setOpacity(o) {
    const t = o < 0.99 || this.ghost;
    if (this.mat.transparent !== t) {
      this.mat.transparent = t;
      this.mat.needsUpdate = true;
    }
    this.mat.opacity = o * (this.ghost ? 0.72 : 1);
    this.mesh.castShadow = o > 0.6 && !this.ghost;
  }
  flash(r, g, b) {
    this.mat.userData.u.uFlash.value.setRGB(r, g, b);
  }
  rim(c, k = 1) {
    this.mat.userData.u.uRim.value.set(c).multiplyScalar(k);
  }
  /**
   * s: { move 0..n speed, run, act: {k, t 0..1}, dead 0..1, held, hurt, guard, two, bow }
   */
  update(dt, s) {
    // A dead creature lies still: no breathing, and no wagging tail.
    if (!s.held && !s.gone) this.t += dt;
    const t = this.t,
      B = this.bones;
    if (s.move > 0.05)
      this.phase +=
        (dt * (this.spec.sculpt ? cadence(s.move, this.spec.tall || 1) : this.hum ? 2.2 + s.move * 1.75 : 4 + s.move * 2.2)) /
        Math.sqrt(this.spec.scale || 1);
    if (this.hum) {
      this.humPose(dt, s, t, B);
      if (this.spec.sculpt) streak(this, s);
    } else if (this.spec.kind === 'quad') this.quadPose(s, t, B);
    else if (this.spec.kind === 'spider') this.spiderPose(s, t, B);
    else if (this.spec.kind === 'mimic') {
      const a = s.act ? Math.sin(s.act.t * Math.PI) : 0;
      B[2].rotation.x = -0.35 - Math.sin(t * 5) * 0.08 - a * 0.9;
      B[3].rotation.x = Math.sin(t * 4) * 0.15;
      B[3].position.z = this.rest[3].z + a * 0.3;
      B[1].position.y = s.move > 0.05 ? Math.abs(Math.sin(this.phase * 1.4)) * 0.16 : 0;
      if (s.dead) {
        B[2].rotation.x = -1.9;
        B[1].rotation.x = 0;
        B[1].position.y = 0;
      }
    } else if (this.jelly) {
      const q = Math.sin(t * 2.2) * 0.03 + (s.act ? Math.sin(s.act.t * Math.PI) * 0.14 : 0);
      this.jelly.scale.set(1 + q, 1 - q, 1 + q);
      if (s.dead) {
        this.jelly.scale.set(1 + s.dead * 0.7, Math.max(0.05, 1 - s.dead), 1 + s.dead * 0.7);
        this.jelly.position.y = 0.8 * this.jelly.scale.y;
        B[1].scale.y = Math.max(0.12, 1 - s.dead);
      }
    }
  }
  humPose(dt, s, t, B) {
    const K = this.spec.kind,
      beast = K === 'ghoul' || K === 'troll',
      zom = K === 'zombie';
    const mv = clamp(s.move / 1.6, 0, 1),
      run = clamp((s.move - 2.6) / 2.4, 0, 1),
      p = this.phase,
      S = Math.sin(p),
      Co = Math.cos(p);
    const br = Math.sin(t * (zom ? 1.1 : 1.7)) * 0.5 + 0.5;
    const R = (i, x, y = 0, z = 0) => B[i].rotation.set(x, y, z);
    const amp = lerp(0.48, 0.85, run) * mv;
    // stance: legs
    const F = this.spec.sculpt && !s.sit && !(s.dead > 0) ? body(this, dt, s, t, B) : null;
    if (this.spec.sculpt && !F) {
      B[1].position.x = B[1].position.z = 0;
      if (B[22]) B[22].quaternion.identity();
    }
    if (!F) {
      const crouch = beast ? 0.5 : s.stealth ? 0.55 : zom ? 0.1 : 0.08 + (s.guard ? 0.1 : 0);
      let low = 9;
      const leg = (hi, kn, fo, sg) => {
        const sw = Math.sin(p + sg) * amp,
          lift = Math.max(0, Math.cos(p + sg)) * mv;
        const h = -sw - crouch - lift * lerp(0.18, 0.5, run),
          k = crouch * 1.7 + lift * lerp(0.6, 1.25, run) + mv * 0.1;
        R(hi, h, 0, (hi === 12 ? -1 : 1) * (s.guard && !mv ? 0.1 : 0.035));
        R(kn, k);
        R(fo, beast ? -(h + k) - 0.28 : -(h + k) * 0.75);
        if (beast) low = Math.min(low, 0.95 - 0.03 * Math.cos(0.28) - 0.42 * Math.cos(0.28 + h) - 0.41 * Math.cos(0.28 + h + k) - 0.09);
      };
      leg(12, 13, 14, 0);
      leg(15, 16, 17, Math.PI);
      if (s.guard && !mv && !beast) {
        B[12].rotation.x += 0.18;
        B[15].rotation.x -= 0.22;
        B[16].rotation.x += 0.12;
      }
      const bob = Math.abs(Co) * 0.035 * mv * (1 + run);
      B[1].position.y = this.rest[1].y - crouch * crouch * 0.42 - 0.012 * crouch - mv * 0.02 + bob - br * 0.004;
      if (beast) B[1].position.y = this.rest[1].y - low;
      R(1, run * 0.08 + (beast ? 0.28 : 0), S * 0.1 * mv, Co * 0.03 * mv);
      R(2, (beast ? 0.35 : zom ? 0.16 : 0.03) + run * 0.1 + (s.stealth ? 0.3 : 0) + br * 0.012, -S * 0.1 * mv);
      R(3, (beast ? 0.22 : zom ? 0.12 : 0) + br * 0.018, -S * 0.1 * mv + (s.guard ? -0.12 : 0));
      R(4, beast ? -0.4 : 0);
      R(
        5,
        (beast ? -0.42 : zom ? 0.15 : 0) - run * 0.1 - (s.stealth ? 0.25 : 0),
        zom ? 0.3 : Math.sin(t * 0.37) * 0.12 * (1 - mv),
        zom ? 0.25 : 0,
      );
      if (B[21]) R(21, zom || beast ? 0.2 + br * 0.1 : 0);
    }
    // arms at rest
    const aS = amp * 0.75;
    let rx = S * aS + (s.guard ? -0.42 : -0.08),
      re = -0.28 - run * 0.7 - (s.guard ? 0.55 : 0),
      rh = s.guard ? -0.1 : 0.25,
      rz = -0.09,
      lx = -S * aS + (s.guard ? -0.35 : -0.06),
      le = -0.26 - run * 0.7 - (s.guard ? 0.9 : 0),
      lz = 0.09,
      ry = 0,
      ly = s.guard ? -0.3 : 0,
      lh = 0;
    if (beast) {
      rx = -0.55 + S * aS;
      lx = -0.55 - S * aS;
      re = le = -0.6;
      rz = -0.25;
      lz = 0.25;
    }
    if (zom) {
      rx = -1.15 + Math.sin(t) * 0.06;
      lx = -0.95 + Math.sin(t + 1) * 0.06;
      re = le = -0.35;
    }
    if (s.two && !s.act) {
      rx = -0.62;
      re = -0.75;
      ry = 0.25;
      lx = -0.72;
      le = -1.0;
      ly = -0.55;
      rh = -0.25;
    }
    if (s.bow && !s.act) {
      lx = -0.35 - S * aS * 0.3;
      le = -0.35;
    }
    if (F) {
      const a = {};
      armsOf(this, s, t, B, F, a);
      ({ rx, re, rh, rz, ry, lx, le, lz, ly, lh } = a);
    }
    // the staff stands upright beside its owner
    let hy = 0;
    if (F && this.spec.wpn === 'staff' && !s.act && !F.on && !s.sit) {
      const k = 1 - clamp(F.G || 0, 0, 1),
        sw = S * aS * 0.25;
      rx = lerp(rx, -0.12 + sw, k);
      re = lerp(re, -0.5, k);
      rz = lerp(rz, -0.36, k);
      ry = lerp(ry, 0, k);
      hy = -0.3 * k;
      rh = lerp(rh, -1.02 - sw - B[2].rotation.x - B[3].rotation.x, k);
      lx = lerp(lx, -0.06 - S * aS, k);
      le = lerp(le, -0.3, k);
      ly = lerp(ly, 0, k);
    }
    // actions
    if (s.act && !(F && F.on && s.act.k !== 'slam')) {
      const q = s.act.t,
        k = s.act.k,
        wind = smooth(clamp(q / 0.38, 0, 1)),
        hit = smooth(clamp((q - 0.38) / 0.16, 0, 1)),
        rec = smooth(clamp((q - 0.66) / 0.34, 0, 1));
      const ph = (rest, w, h) => lerp(lerp(lerp(rest, w, wind), h, hit), rest, rec);
      if (k === 'slash' || k === 'chop') {
        const v = s.act.v || 0;
        rx = ph(rx, -2.75, -0.75);
        re = ph(re, -1.05, -0.12);
        rh = ph(rh, -0.35, 0.95);
        rz = ph(rz, -0.35 + v * -0.3, 0.35);
        ry = ph(0, -0.35, 0.5);
        B[2].rotation.y += ph(0, 0.42, -0.5);
        B[3].rotation.y += ph(0, 0.3, -0.4);
        B[2].rotation.x += ph(0, -0.14, 0.3);
        B[1].rotation.x += ph(0, -0.05, 0.1);
        if (s.two) {
          lx = ph(lx, -2.5, -0.85);
          le = ph(le, -1.2, -0.4);
          ly = ph(ly, -0.5, -0.5);
        }
        B[12].rotation.x += ph(0, 0.12, 0.22);
        B[15].rotation.x += ph(0, -0.1, -0.4);
        B[16].rotation.x += ph(0, 0.1, 0.35);
      } else if (k === 'swipe') {
        rx = ph(rx, -1.35, -1.15);
        ry = ph(0, -1.0, 0.9);
        re = ph(re, -0.9, -0.15);
        rh = ph(rh, 0.6, 1.3);
        rz = ph(rz, -0.6, 0.2);
        B[2].rotation.y += ph(0, 0.6, -0.65);
        B[3].rotation.y += ph(0, 0.3, -0.4);
        if (s.two) {
          lx = -1.2;
          le = -0.7;
          ly = ph(ly, 0.4, -0.9);
        }
        B[15].rotation.x += ph(0, 0, -0.3);
        B[16].rotation.x += ph(0, 0, 0.3);
      } else if (k === 'thrust') {
        rx = ph(rx, 0.55, -1.45);
        re = ph(re, -1.9, -0.05);
        rh = ph(rh, 1.2, 1.5);
        B[2].rotation.y += ph(0, 0.5, -0.45);
        B[2].rotation.x += ph(0, 0, 0.28);
        B[15].rotation.x += ph(0, 0, -0.45);
        B[16].rotation.x += ph(0, 0, 0.3);
      } else if (k === 'off') {
        lx = ph(lx, -2.4, -0.8);
        le = ph(le, -1.0, -0.15);
        lh = ph(0, -0.3, 0.9);
        B[2].rotation.y += ph(0, -0.4, 0.5);
        B[2].rotation.x += ph(0, -0.1, 0.2);
      } else if (k === 'claw') {
        const v = s.act.v || 0;
        if (v % 2) {
          rx = ph(rx, -2.4, -0.7);
          re = ph(re, -0.9, -0.25);
          rz = ph(rz, -0.7, 0.3);
          B[2].rotation.y += ph(0, 0.5, -0.6);
        } else {
          lx = ph(lx, -2.4, -0.7);
          le = ph(le, -0.9, -0.25);
          lz = ph(lz, 0.7, -0.3);
          B[2].rotation.y += ph(0, -0.5, 0.6);
        }
        B[2].rotation.x += ph(0, -0.15, 0.4);
      } else if (k === 'shoot') {
        const dr = smooth(clamp(q / 0.5, 0, 1)),
          rl = clamp((q - 0.55) / 0.1, 0, 1),
          rr = smooth(clamp((q - 0.75) / 0.25, 0, 1));
        B[2].rotation.y += lerp(-0.55, 0, rr);
        lx = lerp(lx, -1.52, dr * (1 - rr));
        le = lerp(le, -0.03, dr);
        ly = 0.55 * (1 - rr);
        lh = 0;
        rx = lerp(rx, -1.5, dr * (1 - rr));
        ry = lerp(0, 0.75, 1 - dr * 0.9);
        re = lerp(-0.6, -2.15, dr * (1 - rl));
        rz = -0.3;
      } else if (k === 'throw') {
        rx = ph(rx, -2.9, -1.0);
        re = ph(re, -1.5, -0.05);
        B[2].rotation.y += ph(0, 0.5, -0.5);
        B[2].rotation.x += ph(0, -0.1, 0.2);
      } else if (k === 'cast') {
        const u = smooth(clamp(q / 0.45, 0, 1)),
          th = smooth(clamp((q - 0.55) / 0.12, 0, 1)),
          rr = smooth(clamp((q - 0.75) / 0.25, 0, 1)),
          f = 1 - rr;
        rx = lerp(rx, lerp(-2.2, -1.5, th), u * f);
        lx = lerp(lx, lerp(-2.2, -1.5, th), u * f);
        re = lerp(re, lerp(-1.0, -0.1, th), u * f);
        le = lerp(le, lerp(-1.0, -0.1, th), u * f);
        rz = lerp(rz, -0.35, u * f);
        lz = lerp(lz, 0.35, u * f);
        ly = 0;
        B[2].rotation.x += lerp(0, lerp(-0.2, 0.16, th), u * f);
        B[5].rotation.x += -0.15 * u * f;
        rh = lerp(rh, 0.8, u * f);
      } else if (k === 'raise') {
        const u = Math.sin(clamp(q, 0, 1) * Math.PI);
        rx = lerp(rx, -2.9, u);
        re = lerp(re, -0.15, u);
        lx = lerp(lx, -1.0, u);
        rh = lerp(rh, 0.1, u);
        B[5].rotation.x -= 0.3 * u;
      } else if (k === 'slam') {
        rx = ph(rx, -2.9, -0.9);
        lx = ph(lx, -2.9, -0.95);
        re = ph(re, -0.7, -0.1);
        le = ph(le, -0.7, -0.2);
        ry = 0.3;
        ly = -0.35;
        rh = ph(rh, -0.4, 1);
        B[2].rotation.x += ph(0, -0.35, 0.6);
        B[1].position.y -= ph(0, -0.03, 0.13);
      } else if (k === 'use') {
        const u = Math.sin(clamp(q, 0, 1) * Math.PI);
        rx = lerp(rx, -1.2, u);
        B[2].rotation.x += 0.45 * u;
      }
    }
    if (s.hurt > 0) {
      const h = s.hurt;
      B[2].rotation.x -= 0.3 * h;
      B[3].rotation.y += 0.3 * h;
      B[5].rotation.x -= 0.25 * h;
      rx -= 0.25 * h;
      lx -= 0.3 * h;
    }
    if (s.held) {
      B[5].rotation.z = 0.1;
    }
    R(6, rx, ry, rz);
    R(7, re);
    R(8, rh, hy);
    R(9, lx, ly, lz);
    R(10, le);
    R(11, lh);
    if (F && !s.held) {
      if (s.two && !s.bow) secondHand(this, B, F.on ? 1 : s.act ? 0 : F.G);
    }
    if (F) hold(this, B, F.G * (s.act && !F.on ? 0.6 : 1), s.act?.k === 'off' ? Math.sin(s.act.t * Math.PI) : 0);
    if (s.sit) {
      B[1].position.y = this.rest[1].y * 0.27 + br * 0.004;
      R(12, -1.95, 0, -0.22);
      R(13, 1.75);
      R(14, 0.1);
      R(15, -1.72, 0, 0.26);
      R(16, 2.05);
      R(17, -0.2);
      R(1, 0);
      R(2, 0.3 + br * 0.015, 0);
      R(3, 0.1);
      R(5, 0.06 + Math.sin(t * 0.31) * 0.05, Math.sin(t * 0.23) * 0.3);
      R(6, -0.95, 0, -0.05);
      R(7, -0.55);
      R(8, 0.2);
      R(9, -1.05, 0, 0.05);
      R(10, -0.5);
      R(11, 0);
      if (this.spec.sculpt) R(8, 1.05);
      if (s.sit === 2) {
        R(2, -0.04 + br * 0.015);
        R(3, 0.04);
        R(6, -0.28, 0.2, -0.07);
        R(7, -1.2, 0, -0.2);
        R(8, 0.27, 1.39, 0.45);
        R(9, -0.54, 0.02, -0.2);
        R(10, -1.15, 0, -0.31);
        R(11, -0.02, -0.02, -0.02);
      }
    }
    // death and collapse
    const rt = B[0];
    if (s.dead > 0) {
      const q = clamp(s.dead, 0, 1),
        e = q * q,
        dir = s.deadDir || 1;
      rt.rotation.x = -dir * 1.52 * e;
      rt.position.y = lerp(0, dir > 0 ? 0.13 : 0.16, e);
      if (beast) B[1].rotation.set(0, 0, 0);
      const f = smooth(q);
      R(6, lerp(rx, -0.3, f), 0, lerp(rz, -1.25, f));
      R(9, lerp(lx, 0.15, f), 0, lerp(lz, 0.85, f));
      R(7, lerp(re, -0.7, f));
      R(10, lerp(le, -0.35, f));
      R(12, lerp(0, -0.35, f) + Math.sin(q * 3) * 0.3, 0, -0.15);
      R(13, lerp(0.3, 0.75, f));
      R(15, lerp(0, -0.05, f), 0, 0.22);
      R(16, 0.15);
      R(5, 0.1, 0.6 * f, 0.2 * f);
      if (this.spec.sculpt) R(8, 1.3 * f);
      B[1].position.y = this.rest[1].y;
      R(2, 0.1);
      R(3, 0);
    } else {
      rt.rotation.set(0, 0, 0);
      rt.position.y = 0;
    }
    // cloak lag: swing with speed and turning
    if (this.spec.cloak || K === 'wight') {
      const tr = clamp(s.move * 0.13, 0, 0.85) + Math.sin(t * 1.3) * 0.025 + Math.abs(S) * 0.06 * mv;
      this.cl[0] = lerp(this.cl[0], tr * 0.5, 1 - Math.exp(-7 * dt));
      this.cl[1] = lerp(this.cl[1], tr * 0.7, 1 - Math.exp(-5 * dt));
      this.cl[2] = lerp(this.cl[2], tr * 0.8, 1 - Math.exp(-3.5 * dt));
      let dy = this.group.rotation.y - this.lastRot;
      if (dy > Math.PI) dy -= 6.283;
      if (dy < -Math.PI) dy += 6.283;
      this.lastRot = this.group.rotation.y;
      this.sw = lerp(this.sw || 0, clamp(-dy * 4, -0.6, 0.6), 0.15);
      const lg = F ? clamp(F.step, 0, 1) : 0,
        tws = F ? Math.abs(B[2].rotation.y + B[3].rotation.y) : 0;
      R(18, this.cl[0] - B[2].rotation.x * (F ? 0.4 - 0.4 * Math.min(1, lg + tws) : 0.4) + lg * 0.12 + tws * 0.15, 0, this.sw * 0.4);
      R(19, this.cl[1] + Math.sin(p * 2 - 1) * 0.07 * mv + lg * 0.16, 0, this.sw * 0.5);
      R(20, this.cl[2] + Math.sin(p * 2 - 2) * 0.1 * mv, 0, this.sw * 0.5);
      if (s.sit) {
        R(18, 0);
        R(19, 0.22);
        R(20, 0.95);
        if (s.sit === 2) {
          R(19, 0.02);
          R(20, 0);
        }
      }
    }
  }
  quadPose(s, t, B) {
    const p = this.phase,
      mv = clamp(s.move / 1.5, 0, 1),
      a = s.act ? Math.sin(s.act.t * Math.PI) : 0,
      br = s.act?.k === 'cast';
    [
      [7, 0],
      [9, Math.PI],
      [11, Math.PI + 0.5],
      [13, 0.5],
    ].forEach(([i, o]) => {
      B[i].rotation.x = -Math.sin(p + o) * 0.65 * mv;
      B[i + 1].rotation.x = Math.max(0, Math.cos(p + o)) * 0.9 * mv * (i > 10 ? -1 : 1);
    });
    B[1].position.y = this.rest[1].y + Math.abs(Math.sin(p)) * 0.03 * mv + Math.sin(t * 2.4) * 0.006;
    B[1].rotation.x = Math.sin(p) * 0.05 * mv - a * 0.2;
    B[1].position.z = br ? 0 : a * 0.28;
    B[2].rotation.x = -0.05 + Math.sin(t * 1.3) * 0.05 - a * 0.25;
    B[3].rotation.x = Math.sin(t * 0.9) * 0.06 + a * 0.1;
    B[4].rotation.x = a * 0.75 + (s.guard ? 0.15 : 0);
    B[5].rotation.set(0.1, Math.sin(t * 2) * 0.25, 0);
    B[6].rotation.set(0.1, Math.sin(t * 2 - 0.8) * 0.35, 0);
    B[0].rotation.z = s.dead ? -1.5 * smooth(clamp(s.dead, 0, 1)) : 0;
    B[0].position.y = s.dead ? 0.1 * clamp(s.dead, 0, 1) : 0;
  }
  spiderPose(s, t, B) {
    const p = this.phase * 1.3,
      mv = clamp(s.move, 0, 1),
      a = s.act ? Math.sin(s.act.t * Math.PI) : 0,
      D = clamp(s.dead || 0, 0, 1);
    for (let i = 0; i < 8; i++) {
      const u = B[3 + i * 2],
        l = B[4 + i * 2],
        sd = i % 2 ? 1 : -1,
        o = (((i >> 1) + (i % 2)) % 2) * Math.PI;
      u.rotation.set(
        0,
        Math.sin(p + o) * 0.32 * mv * -sd,
        sd * (Math.max(0, Math.cos(p + o)) * 0.3 * mv + (i < 2 ? a * 0.75 : 0) + Math.sin(t * 2 + i) * 0.02) + D * sd * 0.9,
      );
      l.rotation.z = -sd * (D * 2.1 + (i < 2 ? a * 0.5 : 0));
    }
    B[1].position.y = this.rest[1].y + Math.sin(t * 2) * 0.012 + a * 0.08;
    B[1].rotation.x = -a * 0.3;
    B[2].rotation.x = Math.sin(t * 1.6) * 0.05;
    B[0].rotation.z = D * Math.PI;
    B[0].position.y = D * 0.55;
  }
}

/** Turn a character sheet into a model spec that shows what they are wearing. */
export function charSpec(ch) {
  const E = ch.equip,
    L = ch.look || {},
    B = i => (i ? BASES[i.base] : null);
  const main = E.main?.base,
    off = B(E.off),
    // By the numbers of the pixel version, some of these leave a hand free, and `putOn` has seen to it.
    two = B(E.main)?.hands === 2 && !ch.measured;
  const race = BUILDS[ch.race] || {},
    // Somebody of two classes wears the armour of the lighter half, carries the things of both, and has a guise of their own.
    guise = (!E.helm && GUISE[ch.cls]) || {},
    cls = wears(ch.cls),
    D = dressOf(ch.cls),
    own = L.cloak && L.cloak !== '#4a1f1c' ? L.cloak : D.cloak || '#4a1f1c',
    male = ch.sex === 'm';
  const arm = E.armor ? E.armor.base : cls === 'mage' ? 'robe' : 'cloth';
  const rob = E.armor?.key === 'scholar' ? '#1d2a4a' : L.cloth || '#3e4a3a';
  return {
    kind: 'person',
    sculpt: 1,
    garb: cls,
    barefoot: ch.race === 'halfling' ? 1 : 0,
    mane: male && (ch.race === 'elf' || cls === 'mage') ? 1 : 0,
    vary: cls !== 'fighter',
    face: L.face || FACES[ch.name],
    hairdo:
      L.hairdo ||
      (ch.race === 'elf' ? 'mane' : ch.race === 'dwarf' && !male ? 'plaits' : 0) ||
      { Wren: 'braid', Isaude: 'bun' }[ch.name] ||
      { thief: 'braid', cleric: 'bun', mage: 'loose', ranger: 'braid', paladin: 'loose' }[cls],
    fur: L.fur || (cls === 'fighter' ? '#4a3d31' : 0),
    cowl: !['fighter', 'paladin'].includes(cls),
    knives: isA(ch, 'thief'),
    holy: isA(ch, 'cleric', 'paladin'),
    book: isA(ch, 'mage'),
    mantle: cls === 'mage',
    race: ch.race,
    sex: ch.sex,
    ...race,
    bulk: (race.bulk || 1) * (cls === 'fighter' ? 1.1 : cls === 'paladin' ? 1.06 : 1),
    hair: L.hair || '#3a2618',
    beard: male && (L.beard || ch.race === 'dwarf') ? 1.1 : 0,
    beardS: !male ? 0 : ch.race === 'dwarf' ? 'dwarf' : !L.beard ? 0 : ch.race === 'gnome' ? 'gnome' : cls === 'mage' ? 'wizard' : 0,
    armor: arm,
    cloth: rob,
    cloth2: L.cloth2 || '#2b231d',
    trim: L.trim || D.trim,
    cloak: E.cloak
      ? E.cloak.key === 'cloake'
        ? '#3f4a3c'
        : E.cloak.key
          ? '#2a3a55'
          : own
      : L.alwaysCloak && (D.cloak || L.cloak !== '#4a1f1c')
        ? own
        : null,
    // A hood is part of the clothes, and a circlet sits on the hair.
    helm: B(E.helm)?.soft ? undefined : E.helm?.base,
    ...(E.helm?.base === 'hood' && { hood: 1 }),
    ...(E.helm?.base === 'circlet' && { circlet: 1 }),
    ...guise,
    plus: E.helm?.plus || E.helm?.uniq,
    glove: E.gloves ? '#5a3a1e' : null,
    wpn: main,
    grip2: { greatsword: 0.125, bastard: 0.1 }[main] || 0.3,
    wplus: E.main?.plus,
    wglow: E.main?.glow,
    orb: main === 'staff' && isA(ch, 'mage') ? (E.main.uniq ? '#9fb8ff' : '#7a9cff') : null,
    off: off?.knife ? 'dagger' : !two && off?.t === 'weapon' ? E.off.base : null,
    oplus: E.off?.plus,
    oglow: E.off?.glow,
    shield: !two && off?.t === 'shield' && !off.knife ? (off.kite ? 'kite' : 'round') : null,
    splus: E.off?.plus,
    shieldC: L.shield || D.shield,
  };
}
export function npcSpec(l) {
  return {
    kind: 'person',
    sculpt: 1,
    vary: 1,
    face: l.face,
    hairdo: l.hairdo,
    cowl: 1,
    race: 'human',
    sex: l.sex,
    armor: l.sex === 'f' ? 'gown' : l.tonsure || l.habit ? 'robe' : 'cloth',
    cloth: l.robe,
    cloth2: '#221c17',
    hair: l.hair,
    tonsure: l.tonsure,
    bald: l.bald,
    child: l.child,
    kerchief: l.kerchief,
    plain: 1,
    seed: l.seed,
    apron: l.apron,
    cloak: l.cloak,
    bulk: l.child ? 0.86 : l.bulk,
    beard: l.beard ?? (l.bulk ? 1 : 0),
    scale: l.child ? 0.7 : 1,
    headS: l.child ? 1.2 : 1,
    ghost: l.ghost,
    bareArms: l.bulk > 1 ? 1 : 0,
    noGear: 1,
  };
}

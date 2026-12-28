// What hangs in the air of each level: ground mist, dust, soot, steam and the shimmer of heat. It is only for the eye, and no rule reads it.
import * as THREE from 'three';
import { ROCK, WATER, VOID } from './dungeon.js';
import { BELL_AT } from './forge.js';
import { U, fbm } from './gfx.js';
import { clamp, damp, smooth } from './util.js';

/**
 * a: how much of the floor the thickest part may hide, at the Light setting. h: height in metres. gap: 0 is an even veil, 1 is a few separate pockets.
 * edge, water, bell: extra thickness along the walls, over water, and around the great bell. flow: drift in metres a second.
 */
export const MIST = {
  crypt: { c: '#8fa8a6', a: 0.52, h: 0.5, gap: 0.5, edge: 0.3, water: 0.2, flow: 0.1 },
  ossuary: { c: '#b3a17f', a: 0.13, h: 1, gap: 0.3, edge: 0.1, water: 0, flow: 0.04, motes: 14 },
  cave: { c: '#86a8b0', a: 0.62, h: 0.7, gap: 0.34, edge: 0.1, water: 0.5, flow: 0.14 },
  deep: { c: '#8e8ab8', a: 0.6, h: 0.34, gap: 0.68, edge: 0.12, water: 0.3, flow: 0.05 },
  foundry: { c: '#57453d', a: 0.3, h: 1.1, gap: 0.45, edge: 0.15, water: 0, flow: 0.22, heat: 1, steam: 1 },
  bell: { c: '#98a4c8', a: 0.6, h: 0.8, gap: 0.3, edge: 0, water: 0, bell: 0.5, flow: 0.06 },
};
export const AMOUNT = { off: 0, light: 1, heavy: 1.75 };
/** However thick the setting, a monster or a coin on the floor still has to show through. */
export const MOST = 0.68;
/** Fewer sheets at the High graphics setting. The whole stack hides the same amount either way. */
export const sheets = gfx => (gfx === 'ultra' ? 5 : 3);
export const amount = opt => AMOUNT[opt.mist] ?? AMOUNT.light;
/** How much one sheet hides, so that `n` of them together hide `total`. */
export const perSheet = (total, n) => 1 - (1 - Math.min(MOST, total)) ** (1 / n);

const LIGHTS = 16,
  PARTS = 16,
  HEAT = 6;
/** The points of the sheet: position, and for each one [density, nearness to a wall, share of water, or nearness to the great bell where there is one]. The sheet runs half a metre into the walls, so that it has no visible edge. */
export function mistSheet(m, bell = 0) {
  const W = m.w * 2 + 1,
    at = new Map(),
    pos = [],
    den = [],
    idx = [];
  const near = (x, z) => {
    let d = 1e9;
    for (let a = -2; a <= 2; a++)
      for (let b = -2; b <= 2; b++) {
        const c = m.g(x + a, z + b);
        if (c !== VOID && c !== ROCK) d = Math.min(d, Math.hypot(a, b));
      }
    return clamp(1 - d / 3, 0, 1);
  };
  const cell = (x, z) => {
    if (!m.in(x, z)) return 0;
    const c = m.g(x, z);
    if (c === ROCK) return 0;
    if (c !== VOID) return 1;
    return bell ? Math.max(near(x, z), smooth(clamp((9 - Math.hypot(x + 0.5 - BELL_AT.x, z + 0.5 - BELL_AT.z)) / 6, 0, 1))) : 0;
  };
  const K = new Float32Array(m.w * m.h);
  for (let z = 0; z < m.h; z++) for (let x = 0; x < m.w; x++) K[m.i(x, z)] = cell(x, z);
  const k = (x, z) => (m.in(x, z) ? K[m.i(x, z)] : 0);
  const point = (i, j) => {
    const key = j * W + i;
    let p = at.get(key);
    if (p !== undefined) return p;
    p = pos.length / 3;
    at.set(key, p);
    const x = i / 2,
      z = j / 2,
      cx = i % 2 ? [Math.floor(x)] : [x - 1, x],
      cz = j % 2 ? [Math.floor(z)] : [z - 1, z];
    let d = 0,
      w = 0,
      r = 0;
    for (const a of cx)
      for (const b of cz) {
        d = Math.max(d, k(a, b));
        w += (m.g(a, b) === WATER) / (cx.length * cz.length);
      }
    for (const [a, b] of [
      [-0.7, 0],
      [0.7, 0],
      [0, -0.7],
      [0, 0.7],
    ])
      r += (m.g(Math.floor(x + a), Math.floor(z + b)) === ROCK) / 2;
    if (bell) w = smooth(clamp((15 - Math.hypot(x - BELL_AT.x, z - BELL_AT.z)) / 9, 0, 1));
    pos.push(x, 0, z);
    den.push(d, Math.min(1, r), w);
    return p;
  };
  for (let z = 0; z < m.h; z++)
    for (let x = 0; x < m.w; x++) {
      let any = k(x, z);
      for (let a = -1; a <= 1 && !any; a++) for (let b = -1; b <= 1; b++) any = Math.max(any, k(x + a, z + b));
      if (!any) continue;
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 2; i++) {
          const X = x * 2 + i,
            Z = z * 2 + j,
            a = point(X, Z),
            b = point(X + 1, Z),
            c = point(X, Z + 1),
            d = point(X + 1, Z + 1);
          idx.push(a, c, b, b, c, d);
        }
    }
  return { pos, den, idx };
}

// Plain noise stays close to the middle, which looks like a pane of dirty glass. Stretched, it makes banks with clear floor between them.
const bank = v => clamp((v - 0.5) * 2.3 + 0.5, 0, 1) * 255;
let noise;
const noiseTex = () => {
  if (noise) return noise;
  const n = 128,
    D = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      D[i] = bank(fbm((x / n) * 4, (y / n) * 4, 4, 4, 11));
      D[i + 1] = bank(fbm((x / n) * 6, (y / n) * 6, 6, 3, 23));
      D[i + 3] = 255;
    }
  noise = new THREE.DataTexture(D, n, n);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.magFilter = THREE.LinearFilter;
  noise.minFilter = THREE.LinearMipmapLinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;
  return noise;
};
const vecs = (n, V) => Array.from({ length: n }, () => new V());
// Light is worked out at the points of the sheet and not at every pixel. With sixteen lights and several sheets, anything else is far too slow.
const VERT = `attribute vec3 den;attribute float ly;uniform float uH,uTime;uniform vec4 uMix;uniform vec4 uL[${LIGHTS}];uniform vec3 uC[${LIGHTS}],uP[${PARTS}],uAmb;varying vec3 vL,vD;varying vec2 vW;varying float vY,vK;
void main(){vec3 p=position;p.y=.08-den.z*uMix.w+uH*ly+sin(p.x*.8+p.z*.6+uTime*.3)*.03*ly;vW=p.xz;vD=den;vY=ly;vL=uAmb;
for(int i=0;i<${LIGHTS};i++){vec3 q=uL[i].xyz-p;float d=length(q),r=max(uL[i].w,.01),w=clamp(1.-pow(d/r,4.),0.,1.);vL+=uC[i]*w*w/pow(max(d,.7),1.75);}
vK=1.;for(int i=0;i<${PARTS};i++)if(uP[i].z>0.)vK*=mix(.12,1.,smoothstep(uP[i].z*.3,uP[i].z,length(uP[i].xy-p.xz)));
gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const FRAG = `varying vec3 vL,vD;varying vec2 vW;varying float vY,vK;uniform sampler2D uVis,uN;uniform vec2 uMap;uniform vec3 uCol;uniform vec4 uMix;uniform float uA,uFlow,uTime;
void main(){float see=smoothstep(.15,.75,texture2D(uVis,vW/uMap).r)*vD.x*vK;if(see<.01)discard;float t=uTime*uFlow;
float n=texture2D(uN,vec2(vW.x+t+vY*.9,vW.y-t*.4)/15.).r*.62+texture2D(uN,vec2(vW.x-t*.7,vW.y+t*.9+vY*1.3)/8.).g*.38;
float d=smoothstep(uMix.x*.6+.06,uMix.x*.6+.5,n+vD.y*uMix.y+vD.z*uMix.z-vY*.16);float a=uA*d*see*(1.-vY*.45);if(a<.002)discard;
vec3 c=uCol*vL;c=.42*(1.-exp(-c/.42));a+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.004;gl_FragColor=vec4(c,a);}`;

export class Mist {
  constructor() {
    this.u = {
      uTime: U.uTime,
      uVis: U.uVis,
      uMap: U.uMap,
      uN: { value: noiseTex() },
      uCol: { value: new THREE.Color() },
      uAmb: { value: new THREE.Color() },
      uMix: { value: new THREE.Vector4() },
      uA: { value: 0 },
      uH: { value: 0.5 },
      uFlow: { value: 0.1 },
      uL: { value: vecs(LIGHTS, THREE.Vector4) },
      uC: { value: vecs(LIGHTS, THREE.Color) },
      uP: { value: vecs(PARTS, THREE.Vector3) },
    };
    this.mat = new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.heat = vecs(HEAT, THREE.Vector4);
    this.v = new THREE.Vector3();
    this.wake = new Map();
    this.mesh = null;
    this.T = null;
  }
  /** Lays the mist over a level that has just been built. The level disposes of it. */
  enter(world) {
    const T = (this.T = MIST[world.themeId] || null);
    this.world = world;
    this.mesh = null;
    this.wake.clear();
    this.vents = [];
    for (const h of this.heat) h.set(0, 0, 1, 0);
    if (!T) return;
    const S = mistSheet(world.map, T.bell),
      g = new THREE.InstancedBufferGeometry(),
      n = sheets('ultra');
    g.setAttribute('position', new THREE.Float32BufferAttribute(S.pos, 3));
    g.setAttribute('den', new THREE.Float32BufferAttribute(S.den, 3));
    g.setIndex(S.idx);
    g.setAttribute('ly', (this.ly = new THREE.InstancedBufferAttribute(new Float32Array(n), 1)));
    this.n = 0;
    // Drawn after the water, and before the outlines, warnings and spells on the floor, which must never be hidden.
    const o = (this.mesh = new THREE.Mesh(g, this.mat));
    o.frustumCulled = false;
    o.renderOrder = 0.5;
    o.visible = false;
    world.group.add(o);
    world.disposables.push(g);
    this.u.uCol.value.set(T.c);
    this.u.uMix.value.set(T.gap, T.edge, T.bell || T.water, T.bell ? 0 : 0.14);
    this.u.uH.value = T.h;
    this.u.uFlow.value = T.flow;
    this.u.uAmb.value.set(world.T.hemi[0]).multiplyScalar(world.T.hemi[2] * 1.7);
    if (T.steam) {
      for (const p of world.map.props)
        if (p.k === 'quench')
          for (const s of [-0.8, 0, 0.8])
            this.vents.push({
              x: p.x + Math.cos(p.rot || 0) * s,
              y: 0.75,
              z: p.z - Math.sin(p.rot || 0) * s,
              t: 0,
              soft: 1,
            });
      world.extra
        .filter(p => p.k === 'pipes')
        .forEach((p, i) => {
          if (i % 3 === 0)
            this.vents.push({
              x: p.x + Math.sin(p.rot || 0) * 0.3,
              y: 0.5,
              z: p.z + Math.cos(p.rot || 0) * 0.3,
              dx: Math.sin(p.rot || 0),
              dz: Math.cos(p.rot || 0),
              t: i % 7,
              on: 0,
            });
        });
    }
  }
  update(dt, g, live = dt) {
    const T = this.T,
      k = amount(g.opt);
    if (!T || !this.mesh) return;
    this.mesh.visible = k > 0;
    if (!k) {
      for (const h of this.heat) h.w = 0;
      return;
    }
    const n = sheets(g.opt.gfx);
    if (n !== this.n) {
      this.n = n;
      for (let i = 0; i < n; i++) this.ly.array[i] = i / (n - 1);
      this.ly.needsUpdate = true;
      this.mesh.geometry.instanceCount = n;
    }
    this.u.uA.value = perSheet(T.a * k, n);
    [g.torch, ...g.pool, ...g.fpool].forEach((l, i) => {
      const p = l.position;
      this.u.uL.value[i].set(p.x, p.y, p.z, l.distance);
      this.u.uC.value[i].copy(l.color).multiplyScalar(l.intensity * 0.16);
    });
    this.part(dt, g);
    if (live) this.air(live, g, T, k);
    if (T.heat) this.shimmer(g, k);
  }
  /** The mist opens around people, closes slowly behind them, and stays thin over anything on the floor that the player needs to see. */
  part(dt, g) {
    const P = [],
      f = g.focus,
      sees = o => this.world.sees(o.x, o.z),
      d = o => Math.hypot(o.x - f.x, o.z - f.z);
    for (const a of g.party) {
      let w = this.wake.get(a);
      if (!w || Math.hypot(w.x - a.x, w.z - a.z) > 5) this.wake.set(a, (w = { x: a.x, z: a.z }));
      w.x = damp(w.x, a.x, 1.1, dt);
      w.z = damp(w.z, a.z, 1.1, dt);
      P.push([a.x, a.z, 1.25], [w.x, w.z, 1]);
    }
    const L = [
      ...g.traps.filter(t => t.seen && !t.done).map(t => [t.x, t.z, 1]),
      ...g.items.map(i => [i.x, i.z, 0.8]),
      ...g.foes.filter(q => !q.dead).map(q => [q.x, q.z, 1.1]),
    ]
      .map(q => ({ x: q[0], z: q[1], q }))
      .filter(o => d(o) < 14 && sees(o))
      .sort((a, b) => d(a) - d(b));
    for (const o of L) P.push(o.q);
    this.u.uP.value.forEach((v, i) => (P[i] ? v.set(...P[i]) : v.set(0, 0, 0)));
  }
  air(dt, g, T, k) {
    const f = g.focus,
      R = (a, b) => a + Math.random() * (b - a),
      S = g.fx.S,
      near = o => Math.abs(o.x - f.x) < 13 && Math.abs(o.z - f.z) < 13 && this.world.sees(o.x, o.z);
    if (T.motes)
      for (let n = dt * T.motes * k + Math.random(); n >= 1; n--) {
        const a = R(0, 6.28),
          r = R(1, 9);
        g.fx.A.add({
          x: f.x + Math.cos(a) * r,
          y: R(0.2, 2.2),
          z: f.z + Math.sin(a) * r,
          vx: R(-0.05, 0.05),
          vy: R(-0.05, 0.02),
          vz: R(-0.05, 0.05),
          c0: DUST,
          c1: DUST2,
          g: 0,
          drag: 0,
          a: 1,
          fade: 1,
          s0: 0.03,
          s1: 0.024,
          life: R(4, 7),
          sw: 0.08,
          in: 4,
        });
      }
    for (const v of this.vents) {
      if (!near(v)) continue;
      if (v.soft) {
        for (let n = dt * 2.2 * k + Math.random(); n >= 1; n--)
          S.add({
            x: v.x + R(-0.3, 0.3),
            y: v.y,
            z: v.z + R(-0.2, 0.2),
            vx: R(-0.08, 0.08),
            vy: R(0.35, 0.6),
            vz: R(-0.08, 0.08),
            c0: STEAM,
            c1: STEAM2,
            g: 0,
            drag: 0,
            fade: 1,
            s0: 0.35,
            s1: R(1.1, 1.7),
            life: R(2, 3.2),
            a: 0.16,
            in: 5,
            sw: 0.1,
          });
        continue;
      }
      v.t -= dt;
      if (v.t <= 0) {
        v.on = !v.on;
        v.t = v.on ? R(0.5, 1.3) : R(5, 14);
      }
      if (v.on)
        for (let n = dt * 26 + Math.random(); n >= 1; n--)
          S.add({
            x: v.x,
            y: v.y,
            z: v.z,
            vx: v.dx * R(1.2, 2),
            vy: R(0.1, 0.5),
            vz: v.dz * R(1.2, 2),
            c0: STEAM,
            c1: STEAM2,
            g: 0,
            drag: 1.6,
            fade: 1,
            s0: 0.12,
            s1: R(0.7, 1.1),
            life: R(0.8, 1.5),
            a: 0.2 * Math.min(1.3, k),
            in: 9,
            sw: 0.1,
          });
    }
  }
  /** Finds the nearest fires on the screen, for the last drawing pass to bend the picture above them. */
  shimmer(g, k) {
    const f = g.focus,
      F = this.world.flames
        .filter(o => o.s >= 1 && this.world.sees(o.x, o.z))
        .map(o => ({ o, d: Math.hypot(o.x - f.x, o.z - f.z) }))
        .filter(o => o.d < 13)
        .sort((a, b) => a.d - b.d);
    this.heat.forEach((h, i) => {
      const s = !g.still && F[i];
      if (!s) {
        h.w = 0;
        return;
      }
      this.v.set(s.o.x, s.o.y + 0.75, s.o.z).project(g.cam);
      h.set(this.v.x * 0.5 + 0.5, this.v.y * 0.5 + 0.5, 0.1, Math.min(1.5, k) * clamp((13 - s.d) / 3, 0, 1));
    });
  }
}
const DUST = new THREE.Color('#c8ac80').multiplyScalar(0.4),
  DUST2 = new THREE.Color('#7a664c').multiplyScalar(0.15),
  STEAM = new THREE.Color('#8d8782'),
  STEAM2 = new THREE.Color('#4b4644');

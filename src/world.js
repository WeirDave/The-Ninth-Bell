// Turns a generated level into geometry, and answers spatial questions: sight, walking, paths.
import * as THREE from 'three';
import { ROCK, WATER, VOID, DOOR } from './dungeon.js';
import { worldMaterial, propMaterial, waterMaterial, vnoise, fbm, U } from './gfx.js';
import { Builder, mat } from './models.js';
import { PROPS, DYN, buildInto } from './props.js';
import { BUILD } from './town.js';
import { dress, DRESS, CRYPT, tomb, urnheap, aged as age, doorway } from './crypt.js';
import { LOOK } from './ossuary.js';
import { dressMine } from './mine.js';
import { FORGE, dressBell, BELL_AT } from './forge.js';
import { clamp, lerp, smooth } from './util.js';
import { LEVELS } from './data.js';

export const THEME = {
  town: {
    floor: ['grass', 'cobble'],
    wall: ['cave', 'cave'],
    H: 1,
    hemi: ['#5a6c96', '#22201c', 0.85],
    moon: ['#9db4e8', 1.9],
    hero: ['#ffb873', 14, 9],
    bg: '#0a0d16',
    fog: [40, 88],
    wet: 0.3,
    bloom: 0.5,
    dust: 'snow',
    snow: true,
  },
  crypt: {
    floor: ['cryptfloor', 'cryptearth'],
    wall: ['cryptwall', 'cryptwall'],
    H: 2.6,
    hemi: ['#3c4e54', '#14140f', 0.3],
    hero: ['#ffa866', 19, 10.5],
    torch: '#ff8434',
    bg: '#000',
    bloom: 0.5,
    dust: 'dank',
    wet: 0.85,
    dank: 1,
    old: 1,
    sat: 0.8,
  },
  ossuary: {
    floor: ['ossfloor', 'ossknuckle'],
    wall: ['osswall', 'osswall'],
    H: 2.6,
    hemi: ['#5f7088', '#1b1a1a', 0.46],
    hero: ['#ffd0a4', 17, 10.5],
    torch: '#ff9a48',
    bg: '#000',
    bloom: 0.5,
    dust: 'dust',
    wet: 0.12,
    dank: 0.22,
    old: 1,
    moss: 0.12,
    sat: 0.78,
  },
  cave: {
    floor: ['minefloor', 'minemud'],
    wall: ['minewall', 'minewall'],
    H: 2.9,
    hemi: ['#3d5a62', '#10151a', 0.42],
    hero: ['#ffb070', 21, 11.5],
    torch: '#ff9544',
    bg: '#000',
    bloom: 0.55,
    dust: 'damp',
    wet: 0.9,
    dank: 0.85,
    wetWall: 0.7,
    organic: 1,
    old: 1,
    moss: 0.5,
    sat: 0.86,
  },
  deep: {
    floor: ['minefloor', 'basalt'],
    wall: ['minewall', 'deepwall'],
    H: 3.0,
    hemi: ['#443f6c', '#120d14', 0.44],
    hero: ['#ffa866', 19, 11],
    torch: '#ff8a3a',
    bg: '#000',
    bloom: 0.62,
    dust: 'dust',
    wet: 0.3,
    dank: 0.12,
    organic: 1,
    old: 1,
    moss: 0,
    sat: 0.9,
  },
  foundry: {
    floor: ['forgefloor', 'forgeplate'],
    wall: ['forgewall', 'forgewall'],
    H: 2.6,
    hemi: ['#4c3436', '#2c0e06', 0.42],
    hero: ['#ffa462', 18, 11],
    torch: '#ff6a24',
    bg: '#000',
    bloom: 0.68,
    dust: 'ember',
    wet: 0,
    old: 1,
    moss: 0,
    sat: 0.92,
  },
  bell: {
    floor: ['bellfloor', 'basalt'],
    wall: ['basaltwall', 'basaltwall'],
    H: 2,
    moss: 0,
    hemi: ['#4a5480', '#40160a', 0.8],
    hero: ['#ffb070', 26, 14],
    torch: '#ff7a30',
    bg: '#020206',
    bloom: 0.75,
    dust: 'ember',
    wet: 0.2,
  },
};
class Surf {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.c = [];
    this.m = [];
    this.i = [];
  }
  v(x, y, z, nx, ny, nz, u, v, c, m) {
    this.p.push(x, y, z);
    this.n.push(nx, ny, nz);
    this.u.push(u, v);
    this.c.push(c, c, c);
    this.m.push(m);
    return this.p.length / 3 - 1;
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aMix', new THREE.Float32BufferAttribute(this.m, 1));
    g.setIndex(this.i);
    return g;
  }
}
const TALL = new Set(['bell', 'pillar', 'support', 'house', 'tree', 'statue', 'bookshelf', 'stalagmite', 'furnace', 'lamppost']);
for (const k in BUILD) if (!['bank', 'chair', 'spade'].includes(k)) TALL.add(k);
for (const k of [
  'urnrack',
  'jars',
  'storeshelf',
  'cratestack',
  'coldforge',
  'coffinlean',
  'collapse',
  'vaultpillar',
  'bonepillar',
  'chandelier',
  'bonelamp',
  'bonestack',
  'cauldron',
  'linen',
  'armsrack',
  'dryrack',
  'bonethrone',
  'relics',
])
  TALL.add(k);
for (const k of [
  'pump',
  'hoist',
  'bunk',
  'cavecollapse',
  'hidetent',
  'totem',
  'bonecage',
  'furthrone',
  'cocoon',
  'geode',
  'carcass',
  'gibbet',
  'minershrine',
  'blast',
  'crucible',
  'castpit',
  'bellcradle',
  'hanghook',
  'bellaltar',
  'furnacepillar',
])
  TALL.add(k);
const DRESSERS = {
  ossuary: m => dress(m, LOOK),
  cave: m => dressMine(m, 0),
  deep: m => dressMine(m, 1),
  foundry: m => dress(m, FORGE),
  bell: dressBell,
};
/** Things of which any two look alike, and what else the look depends on. */
const SAME = { barrel: () => '', oil: () => '', crate: () => '', chest: p => p.q > 1 };
const DYNK = new Set(['chest', 'barrel', 'oil', 'crate', 'urn', 'sarcophagus', 'reliquary', 'ore', 'lantern', 'bell']);
const matCache = {};
const cached = (k, f) => matCache[k] || (matCache[k] = f());
/** The material of a Pile. The one of ordinary scenery, except that the place of a piece in the world comes from the pile. */
const pileMaterial = (cut, snow) =>
  cached(`pile${cut}${snow}`, () => {
    const m = propMaterial({ cut, snow }),
      was = m.onBeforeCompile;
    if (cut) m.side = THREE.DoubleSide;
    m.onBeforeCompile = s => {
      was(s);
      s.vertexShader = s.vertexShader.replace('vWPos=(modelMatrix*wp_)', 'wp_=batchingMatrix*wp_;\n$&');
    };
    return m;
  });
const points = g => g.attributes.position.count,
  shown = o => {
    for (; o; o = o.parent) if (!o.visible) return false;
    return true;
  };
/**
 * Many pieces of scenery that are drawn in one go. Each is still left out by itself when it is out of view, and pieces of the same shape share it.
 * A piece with a `host` follows that object: moving, turning or hiding the host does the same to the piece.
 */
class Pile extends THREE.BatchedMesh {
  constructor(pieces, material) {
    const ids = new Map();
    let v = 0,
      n = 0;
    for (const { g } of pieces)
      if (!ids.has(g)) {
        ids.set(g, 0);
        v += points(g);
        n += g.index.count;
      }
    super(pieces.length, v, n, material);
    for (const g of ids.keys()) ids.set(g, this.addGeometry(g));
    this.hosted = [];
    for (const { g, host } of pieces) {
      const id = this.addInstance(ids.get(g));
      if (host) this.hosted.push({ id, host, at: new THREE.Matrix4() });
    }
    this.castShadow = this.receiveShadow = true;
    this.frustumCulled = false;
  }
  /** Every picture begins with this, after the hosts have been placed, because the pile is the last thing in the level. */
  updateMatrixWorld(force) {
    super.updateMatrixWorld(force);
    for (const { id, host, at } of this.hosted) {
      this.setVisibleAt(id, shown(host));
      if (!at.equals(host.matrixWorld)) this.setMatrixAt(id, at.copy(host.matrixWorld));
    }
  }
}

/** In the Undercroft, every piece of carved stone is stained, cracked and damp. */
const aged = (f, th) => (f && THEME[th]?.old ? age(f) : f);
const DETOUR = 12,
  BODY = 0.64;
export class World {
  constructor(map, scene) {
    this.map = map;
    this.scene = scene;
    this.T = THEME[LEVELS[map.id].theme];
    this.themeId = LEVELS[map.id].theme;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.lights = [];
    this.flames = [];
    this.smokes = [];
    this.dyn = [];
    this.doors = [];
    this.outdoor = map.id === 'town' || map.id === 'l6';
    this.disposables = [];
    this.vis = new Float32Array(map.w * map.h);
    this.now = new Uint8Array(map.w * map.h);
    this.known = new Uint8Array(map.w * map.h);
    this.visData = new Uint8Array(map.w * map.h * 4);
    this.visTex = new THREE.DataTexture(this.visData, map.w, map.h, THREE.RGBAFormat);
    this.visTex.magFilter = this.visTex.minFilter = THREE.LinearFilter;
    U.uVis.value = this.visTex;
    U.uMap.value.set(map.w, map.h);
    U.uSeenDim.value = this.outdoor ? 1 : 0.2;
    if (this.outdoor) {
      this.now.fill(1);
      this.known.fill(1);
      this.vis.fill(1);
      this.visData.fill(255);
    }
    this.visTex.needsUpdate = true;
    this.drips = [];
    this.extra = [];
    this.recess = new Set();
    U.uMoss.value = this.T.moss ?? 1;
    if (this.T.old || this.themeId === 'bell') {
      const d = (DRESSERS[this.themeId] || dress)(map);
      this.drips = d.drips;
      this.extra = d.props;
      this.recess = d.skip;
    }
    this.pieces = new Map();
    this.shapes = new Map();
    this.surfaces();
    this.props();
    this.makeDoors();
    this.pile();
  }
  /** Scenery that is drawn together with the rest of its kind. */
  piece(g, host, cut = false, snow = false) {
    if (!points(g)) return;
    const m = pileMaterial(cut, snow);
    if (!this.pieces.has(m)) this.pieces.set(m, []);
    this.pieces.get(m).push({ g, host });
  }
  /** A shape that several pieces of this level have in common. */
  shape(key, make) {
    if (!this.shapes.has(key)) this.shapes.set(key, make());
    return this.shapes.get(key);
  }
  pile() {
    this.piles = [...this.pieces].map(([m, L]) => new Pile(L, m));
    for (const p of this.piles) {
      this.group.add(p);
      this.disposables.push(p);
    }
    this.pieces = this.shapes = null;
  }
  open(x, z) {
    const c = this.map.g(x, z);
    return c !== ROCK && c !== VOID;
  }
  surfaces() {
    const m = this.map,
      T = this.T,
      W = m.w + 1,
      S = new Surf(),
      org = T.organic,
      H = T.H;
    const noF = new Set();
    for (const p of m.props) if (p.k === 'stairsDown') for (const [a, b] of p.cells) noF.add(m.i(a, b));
    const ao = new Float32Array(W * (m.h + 1)),
      wd = new Float32Array(W * (m.h + 1)),
      mx = new Float32Array(W * (m.h + 1));
    for (let z = 0; z <= m.h; z++)
      for (let x = 0; x <= m.w; x++) {
        let r = 0,
          w = 0,
          k = 0;
        for (const [a, b] of [
          [-1, -1],
          [0, -1],
          [-1, 0],
          [0, 0],
        ]) {
          const c = m.g(x + a, z + b);
          r += c === ROCK;
          w += c === WATER;
          k += m.in(x + a, z + b) ? m.ft[m.i(x + a, z + b)] : 0;
        }
        const i = z * W + x;
        ao[i] = m.id === 'town' ? 1 : 1 - r * 0.2;
        wd[i] = w / 4;
        mx[i] = m.id === 'town' ? k / 4 : clamp(fbm(x * 0.13 + 5, z * 0.13, 256, 3, 2) * 1.9 - 0.62 + r * 0.06, 0, 1);
      }
    const bil = (A, x, z) => {
      const X = Math.min(m.w - 1, Math.floor(x)),
        Z = Math.min(m.h - 1, Math.floor(z)),
        fx = x - X,
        fz = z - Z;
      return lerp(lerp(A[Z * W + X], A[Z * W + X + 1], fx), lerp(A[(Z + 1) * W + X], A[(Z + 1) * W + X + 1], fx), fz);
    };
    this.floorY = (x, z) => -bil(wd, clamp(x, 0, m.w - 0.01), clamp(z, 0, m.h - 0.01)) * 0.3;
    const hy = (x, z) =>
      -bil(wd, x, z) * 0.42 +
      (org ? (vnoise(x * 0.9, z * 0.9, 256, 3) - 0.5) * 0.14 : m.id === 'town' ? (vnoise(x * 0.5, z * 0.5, 256, 3) - 0.5) * 0.12 : 0);
    const near = (x, z, R) => {
      for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) if (this.open(x + a, z + b)) return true;
      return false;
    };
    let anyWater = false;
    const N = 2;
    for (let z = 0; z < m.h; z++)
      for (let x = 0; x < m.w; x++) {
        const c = m.g(x, z);
        if (c === VOID || noF.has(m.i(x, z)) || (c === ROCK && !near(x, z, 1) && m.id !== 'town')) continue;
        if (c === WATER) anyWater = true;
        const base = S.p.length / 3;
        for (let j = 0; j <= N; j++)
          for (let i = 0; i <= N; i++) {
            const X = x + i / N,
              Z = z + j / N,
              y = hy(X, Z),
              e = 0.25,
              nx = hy(clamp(X - e, 0, m.w), Z) - hy(clamp(X + e, 0, m.w), Z),
              nz = hy(X, clamp(Z - e, 0, m.h)) - hy(X, clamp(Z + e, 0, m.h)),
              l = 1 / Math.hypot(nx, 0.5, nz);
            S.v(X, y, Z, nx * l, 0.5 * l, nz * l, X / 4, -Z / 4, bil(ao, X, Z), bil(mx, X, Z));
          }
        for (let j = 0; j < N; j++)
          for (let i = 0; i < N; i++) {
            const a = base + j * (N + 1) + i,
              b = a + 1,
              d = a + N + 1,
              e = d + 1;
            S.i.push(a, d, b, b, d, e);
          }
      }
    const fm = cached('f' + this.themeId, () =>
      worldMaterial(T.floor[0], T.floor[1], {
        grid: m.id !== 'town',
        wet: T.wet || 0,
        dank: T.dank,
        snow: T.snow,
        tint: m.id === 'town' ? '#c8c4bc' : '#ffffff',
      }),
    );
    this.addMesh(S.geo(), fm, false, true);
    // walls
    const w = new Surf(),
      sm = new Map();
    if (m.id !== 'town') {
      const dsp = (x, y, z) => {
        if (!org) return [x, y, z];
        let gx = 0,
          gz = 0;
        const s = (a, b) => (this.open(Math.floor(a), Math.floor(b)) ? 0 : 1);
        for (const [a, b] of [
          [-0.5, -0.5],
          [0.5, -0.5],
          [-0.5, 0.5],
          [0.5, 0.5],
        ]) {
          const q = s(x + a, z + b);
          gx += Math.sign(a) * q;
          gz += Math.sign(b) * q;
        }
        const k = 0.11,
          n3 = (1 - Math.abs(vnoise(x * 2.7 + y * 1.3, z * 2.7 - y * 1.1, 256, 7) * 2 - 1)) * 0.3 - 0.15,
          n1 = vnoise(x * 1.1 + y * 0.7, z * 1.1 + 20, 256, 5) - 0.5,
          n2 = vnoise(x * 1.1 + 40, z * 1.1 + y * 0.8, 256, 6) - 0.5,
          lean = (y / H) * 0.1;
        return [
          x + gx * (k + lean) + n1 * 0.5 + n3,
          y + (y > 0.1 && y < H ? (n1 + n2) * 0.2 : y >= H ? n1 * 0.7 : 0),
          z + gz * (k + lean) + n2 * 0.5 + n3,
        ];
      };
      const mxw = (x, z) => (T.wall[0] === T.wall[1] ? 0 : clamp(fbm(x * 0.1 + 30, z * 0.1, 256, 3, 4) * 2.2 - 0.7, 0, 1));
      const vert = (x, y, z, n, u, v, c) => {
        const [X, Y, Z] = dsp(x, y, z);
        const i = w.v(X, Y, Z, ...n, u, v, c, mxw(x, z));
        if (org) {
          const k = `${Math.round(x * 4)},${Math.round(y * 9)},${Math.round(z * 4)}`;
          (sm.get(k) || sm.set(k, []).get(k)).push(i);
        }
        return i;
      };
      const prof = org
        ? [0, 0.15, 0.32, 0.5, 0.68, 0.85, 1].map(t => [0, t * H - (t ? 0 : 0.3)])
        : [
            [0.07, -0.05],
            [0.07, 0.2],
            [0, 0.27],
            [0, H - 0.34],
            [0.07, H - 0.27],
            [0.07, H],
          ];
      const face = (x, z, dx, dz) => {
        const tx = -dz,
          tz = dx,
          sx = x + 0.5 + dx * 0.5,
          sz = z + 0.5 + dz * 0.5;
        const nb = s => {
          const a = x + tx * s,
            b = z + tz * s;
          return m.g(a, b) !== ROCK && m.g(a + dx, b + dz) !== ROCK ? 1 : m.g(a + dx, b + dz) === ROCK ? -1 : 0;
        };
        const e0 = nb(-1),
          e1 = nb(1),
          n = org ? 3 : 1;
        for (let q = 0; q < prof.length - 1; q++) {
          const [o0, y0] = prof[q],
            [o1, y1] = prof[q + 1],
            sl = o0 - o1,
            nl = Math.hypot(y1 - y0, sl),
            ny = sl / nl,
            nh = (y1 - y0) / nl;
          const at = (t, o, y) => {
            const L = t - 0.5 + (t === 0 ? -o * (e0 > 0 ? 1 : 0) : t === 1 ? o * (e1 > 0 ? 1 : 0) : 0);
            const X = sx + tx * L + dx * o,
              Z = sz + tz * L + dz * o,
              c = lerp(0.5, 1, smooth(clamp(y / 1.1, 0, 1))) * (y > H - 0.1 ? 0.8 : 1);
            return vert(X, y, Z, [dx * nh, ny, dz * nh], (Math.abs(dx) ? Z : X) / 4, y / 4, c);
          };
          for (let i = 0; i < n; i++) {
            const a = at(i / n, o0, y0),
              b = at((i + 1) / n, o0, y0),
              c = at((i + 1) / n, o1, y1),
              d = at(i / n, o1, y1);
            w.i.push(a, c, b, a, d, c);
          }
        }
      };
      for (let z = 0; z < m.h; z++)
        for (let x = 0; x < m.w; x++) {
          if (m.g(x, z) !== ROCK) continue;
          let any = 0;
          for (const [a, b] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ])
            if (m.g(x + a, z + b) !== ROCK && m.g(x + a, z + b) !== VOID && m.in(x + a, z + b)) {
              if (!this.recess.has(`${x},${z},${a},${b}`)) face(x, z, a, b);
              any = 1;
            }
          if (any || near(x, z, 2)) {
            const o = org ? 0 : 0.07,
              ed = (a, b) => (m.g(x + a, z + b) !== ROCK && !org ? o : 0);
            const x0 = x - ed(-1, 0),
              x1 = x + 1 + ed(1, 0),
              z0 = z - ed(0, -1),
              z1 = z + 1 + ed(0, 1);
            const a = vert(x0, H, z0, [0, 1, 0], x0 / 4, z0 / 4, 0.17),
              b = vert(x1, H, z0, [0, 1, 0], x1 / 4, z0 / 4, 0.17),
              c = vert(x1, H, z1, [0, 1, 0], x1 / 4, z1 / 4, 0.17),
              d = vert(x0, H, z1, [0, 1, 0], x0 / 4, z1 / 4, 0.17);
            w.i.push(a, d, b, b, d, c);
          }
        }
      if (org) {
        const nn = new Float32Array(w.n.length);
        const A = new THREE.Vector3(),
          B = new THREE.Vector3(),
          D = new THREE.Vector3();
        for (let i = 0; i < w.i.length; i += 3) {
          const [a, b, c] = [w.i[i], w.i[i + 1], w.i[i + 2]];
          A.fromArray(w.p, a * 3);
          B.fromArray(w.p, b * 3).sub(A);
          D.fromArray(w.p, c * 3).sub(A);
          B.cross(D);
          for (const q of [a, b, c]) {
            nn[q * 3] += B.x;
            nn[q * 3 + 1] += B.y;
            nn[q * 3 + 2] += B.z;
          }
        }
        for (const l of sm.values()) {
          let x = 0,
            y = 0,
            z = 0;
          for (const i of l) {
            x += nn[i * 3];
            y += nn[i * 3 + 1];
            z += nn[i * 3 + 2];
          }
          const q = 1 / (Math.hypot(x, y, z) || 1);
          for (const i of l) {
            w.n[i * 3] = x * q;
            w.n[i * 3 + 1] = y * q;
            w.n[i * 3 + 2] = z * q;
          }
        }
      }
      if (m.id === 'l6')
        for (let z = 0; z < m.h; z++)
          for (let x = 0; x < m.w; x++)
            if (this.open(x, z) && !noF.has(m.i(x, z)))
              for (const [dx, dz] of [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
              ])
                if (m.g(x + dx, z + dz) === VOID) {
                  const tx = -dz,
                    tz = dx,
                    sx = x + 0.5 + dx * 0.5,
                    sz = z + 0.5 + dz * 0.5;
                  for (let q = 0; q < 3; q++) {
                    const y0 = -q * 1.6,
                      y1 = y0 - 1.6,
                      f = (t, y) =>
                        w.v(
                          sx + tx * t + dx * (q % 2 ? 0.1 : 0),
                          y,
                          sz + tz * t + dz * (q % 2 ? 0.1 : 0),
                          dx,
                          0,
                          dz,
                          (Math.abs(dx) ? sz + tz * t : sx + tx * t) / 4,
                          y / 4,
                          0.9 + y * 0.16,
                          0,
                        );
                    const a = f(-0.5, y1),
                      b = f(0.5, y1),
                      c = f(0.5, y0),
                      d = f(-0.5, y0);
                    w.i.push(a, c, b, a, d, c);
                  }
                }
      this.wallMat = cached('w' + this.themeId, () =>
        worldMaterial(T.wall[0], T.wall[1], {
          cut: true,
          dank: T.dank,
          snow: T.snow,
          wet: T.wetWall ?? (org ? 0.3 : 0),
        }),
      );
      this.wallMat.side = THREE.DoubleSide;
      this.wallMat.shadowSide = THREE.DoubleSide;
      this.addMesh(w.geo(), this.wallMat, true, true);
    }
    if (anyWater) {
      const g = new THREE.PlaneGeometry(m.w, m.h);
      g.rotateX(-Math.PI / 2);
      g.translate(m.w / 2, -0.13, m.h / 2);
      this.addMesh(
        g,
        T.dank
          ? cached('foul', () => waterMaterial('#0a1410', 0.84, 0.26, 1.1, 0.17))
          : T.snow
            ? cached('ice', () => waterMaterial('#6f8596', 0.94, 0.32, 0.25, 0.6, 0))
            : cached('water', () => waterMaterial()),
        false,
        true,
      );
    }
    if (m.id === 'l6') {
      const g = new THREE.PlaneGeometry(160, 160);
      g.rotateX(-Math.PI / 2);
      g.translate(26, -13, 21);
      const mt = new THREE.ShaderMaterial({
        uniforms: { t: U.uTime },
        vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 p;uniform float t;float h(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec2 q=p*.16;float a=n(q+t*.03)+.5*n(q*2.3-t*.05)+.25*n(q*5.+t*.08);float v=1.-abs(a-.87)*3.2;v=pow(max(v,0.),4.);float d=smoothstep(62.,8.,length(p-vec2(26.,21.)));gl_FragColor=vec4((vec3(1.,.27,.05)*v*1.1+vec3(.09,.02,.01)*a)*d,1.);}`,
      });
      this.addMesh(g, mt);
    }
  }
  addMesh(g, m, cast = false, rec = false) {
    const o = new THREE.Mesh(g, m);
    o.castShadow = cast;
    o.receiveShadow = rec;
    this.group.add(o);
    this.disposables.push(g);
    return o;
  }
  props() {
    // Scenery is merged in blocks, so that only the blocks in view (or near the torch) have to be drawn.
    const blocks = new Map(),
      at = (p, k) => {
        const key = `${k}${Math.floor(p.x / 14)},${Math.floor(p.z / 14)}`;
        let b = blocks.get(key);
        if (!b) blocks.set(key, (b = new Builder()));
        return b;
      };
    const W = this,
      th = this.themeId,
      T = this.T;
    const L = (x, y, z, c, i, r, f = 1, p = null) => {
      const l = { x, y, z, c: new THREE.Color(c), i, r, f, on: 1, s: Math.random() * 9, p };
      this.lights.push(l);
      return l;
    };
    this.pm = T.snow ? cached('propsnow', () => propMaterial({ snow: true })) : cached('prop', () => propMaterial());
    for (const p of this.map.props) {
      p.v ??= 0;
      const M = mat(p.x, this.floorY(p.x, p.z), p.z, 0, p.rot || 0, 0),
        sn = Math.sin(p.rot || 0),
        cs = Math.cos(p.rot || 0);
      if (p.k === 'stairsUp') {
        if (p.cut) continue;
        if (this.map.id !== 'l6') this.stairsUp(at(p, 'h'), p);
        else this.stairsUp(at(p, 'h'), { ...p, rot: Math.PI });
        if (this.themeId !== 'crypt') L(p.x, 1.8, p.z, '#ffb070', 3, 4, 0);
        else L(p.x, 1.8, p.z, '#9fc0ff', 5, 5, 0);
        continue;
      }
      if (p.k === 'stairsDown') {
        this.stairsDown(at(p, 'l'), p);
        const d = this.dynAdd(p, 'gate');
        d.obj.position.y += 0.02;
        d.obj.visible = !!p.locked;
        d.gate = 1;
        L(p.x, -0.6, p.z - 1, '#ff7a3a', 9, 5, 0.4);
        continue;
      }
      if (DYNK.has(p.k) && !p.static) {
        this.dynAdd(p);
        if (p.k === 'lantern') {
          const d = this.dyn.at(-1);
          d.light = L(p.x, 1.8, p.z, '#7fc0ff', 14, 8, 0.15);
          d.light.on = 0;
        }
        if (p.k === 'bell') this.hang(this.dyn.at(-1));
        if (p.k === 'ore') this.dyn.at(-1).light = L(p.x, 0.9, p.z, '#6fa8ff', 7, 5, 0.3);
        if (p.k === 'reliquary') this.dyn.at(-1).light = L(p.x, 1.4, p.z, '#ffe2a0', 6, 4, 0.1);
        continue;
      }
      const f = aged(CRYPT[p.k] || PROPS[p.k] || DYN[p.k], th);
      if (f) buildInto(at(p, TALL.has(p.k) ? 'h' : 'l'), f, M, p, p.k === 'chest' ? 0 : th, th);
      if (p.k === 'torch') {
        const x = p.x - sn * 0.24,
          z = p.z - cs * 0.24;
        L(x + sn * 0.25, 1.95, z + cs * 0.25, T.torch || '#ff9040', 17, 8.5);
        this.flames.push({ x, y: 1.82, z, s: T.dank ? 1.35 : 0.8 });
      }
      if (p.k === 'brazier') {
        L(p.x, 1.45, p.z, T.torch || '#ff9040', 20, 9.5);
        this.flames.push({ x: p.x, y: 0.98, z: p.z, s: 1.5 });
      }
      if (p.k === 'furnace') {
        L(p.x + sn * 0.4, 0.9, p.z + cs * 0.4, '#ff5a1a', 22, 8, 0.5);
        this.flames.push({ x: p.x + sn * 0.05, y: 0.55, z: p.z + cs * 0.05, s: 1 });
      }
      if (p.k === 'mould') L(p.x, 0.6, p.z, '#ff6a20', 8, 5, 0.3);
      if (p.k === 'candles') L(p.x, 0.6, p.z, '#ffb060', 5, 5);
      if (p.k === 'lectern') L(p.x + 0.3, 1.6, p.z, '#ffb868', 4, 4);
      if (p.k === 'altar') L(p.x, 1.9, p.z + 0.3, '#ffd090', 9, 6);
      if (p.k === 'glowcap') L(p.x, 0.6, p.z, p.v % 2 ? '#3fd0b0' : '#5a90ff', 5, 5, 0.1);
      if (p.k === 'lamppost') L(p.x + 0.3, 1.75, p.z, '#ffb45a', 15, 8, 0.1);
      if (p.k === 'mill') this.wheel(p);
      lit(p, M);
    }
    for (const p of this.extra) {
      p.fy = this.floorY;
      const M = mat(p.x, p.abyss ? 0 : this.floorY(p.x, p.z), p.z, 0, p.rot || 0, 0);
      buildInto(at(p, 'h'), DRESS[p.k], M, p);
      lit(p, M);
    }
    function lit(p, M) {
      const V = new THREE.Vector3();
      for (const e of p.em || []) {
        V.set(e.x, e.y, e.z).applyMatrix4(M);
        if (e.k === 'light') L(V.x, V.y, V.z, ...e.a);
        if (e.k === 'flame') W.flames.push({ x: V.x, y: V.y, z: V.z, s: e.a });
        if (e.k === 'smoke') W.smokes.push({ x: V.x, y: V.y, z: V.z });
      }
    }
    for (const [k, b] of blocks) if (b.count) this.piece(b.geometry(), null, k[0] === 'h', !!T.snow);
  }
  /** The Ninth Bell: five times the size of anything in a church, hung beyond the edge of the floor. */
  hang(d) {
    const s = 2.3,
      v = (this.bell = new THREE.Group()),
      c = Math.SQRT1_2;
    v.position.set(BELL_AT.x, 8.2, BELL_AT.z);
    this.group.add(v);
    v.add(d.obj);
    d.obj.scale.setScalar(s);
    d.obj.position.set(0, -9.9 * s, 0);
    this.sway = { a: 0.012, t: 0, axis: new THREE.Vector3(c, 0, -c) };
    this.lights.push({ x: BELL_AT.x + 5, y: 1, z: BELL_AT.z + 5, c: new THREE.Color('#ff8a3a'), i: 60, r: 16, f: 0.2, on: 1, s: 1 });
  }
  /** Lights a small fire at a camp, and returns something that puts it out. */
  pitch(x, z) {
    const p = { x, z },
      b = new Builder(),
      M = mat(x, this.floorY(x, z), z, 0, 0.6, 0),
      n = [this.lights.length, this.flames.length, this.smokes.length];
    buildInto(b, CRYPT.campfire, M, p);
    const g = b.geometry(),
      o = this.addMesh(g, this.pm, true, true),
      V = new THREE.Vector3(),
      mine = [];
    for (const e of p.em || []) {
      V.set(e.x, e.y, e.z).applyMatrix4(M);
      const q =
          e.k === 'light'
            ? {
                x: V.x,
                y: V.y,
                z: V.z,
                c: new THREE.Color(e.a[0]),
                i: e.a[1] * 1.6,
                r: e.a[2],
                f: e.a[3],
                on: 1,
                s: 1,
                p: null,
              }
            : { x: V.x, y: V.y, z: V.z, s: e.a },
        L = { light: this.lights, flame: this.flames, smoke: this.smokes }[e.k];
      L.push(q);
      mine.push([L, q]);
    }
    return () => {
      this.group.remove(o);
      for (const [L, q] of mine) {
        const i = L.indexOf(q);
        if (i >= 0) L.splice(i, 1);
      }
    };
  }
  /** Sets the great bell swinging. */
  toll(k) {
    if (this.sway) this.sway.a = Math.max(this.sway.a, k);
  }
  /** The mill wheel, held fast by the frozen river. It never turns, so the ice on it is part of the same shape. */
  wheel(p) {
    const b = new Builder(),
      W = [0, 0.85, 0, 2],
      c = '#3a2a1c',
      R = 1.9;
    for (const x of [-0.4, 0.4]) {
      b.add(new THREE.TorusGeometry(R, 0.08, 5, 28), mat(x, 0, 0, 0, Math.PI / 2, 0), c, W);
      for (let i = 0; i < 8; i++) b.add(new THREE.BoxGeometry(0.09, R * 2, 0.12), mat(x, 0, 0, (i / 8) * Math.PI, 0, 0), c, W);
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283;
      b.add(new THREE.BoxGeometry(0.85, 0.5, 0.06), mat(0, Math.cos(a) * R, Math.sin(a) * R, a, 0, 0), '#4a3826', W);
    }
    b.add(new THREE.CylinderGeometry(0.16, 0.16, 3.4, 10), mat(-0.9, 0, 0, 0, 0, Math.PI / 2), c, W);
    const ICE = [0, 0.22, 0, 0],
      pale = '#a9c4d6';
    // the ice has pushed up in a low, uneven collar where the wheel goes into it
    for (const [x, z, w, l, h] of [
      [0, -1.1, 0.72, 0.5, 0.2],
      [0.12, -0.45, 0.66, 0.6, 0.13],
      [-0.1, 0.35, 0.7, 0.65, 0.15],
      [0.05, 1.15, 0.75, 0.48, 0.22],
    ])
      b.add(new THREE.IcosahedronGeometry(1, 2), mat(x, -1.48, z, 0, z, 0, w, h, l), pale, ICE);
    // icicles under the paddles, the rims and the axle; near the river there is no room for them
    const icicle = (x, y, z, l) => b.add(new THREE.ConeGeometry(0.045, l, 6), mat(x, y - l / 2, z, Math.PI, 0, 0), pale, ICE);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283,
        y = Math.cos(a) * R - Math.abs(Math.cos(a)) * 0.25,
        z = Math.sin(a) * R;
      if (y < -0.9) continue;
      for (let j = 0; j < 5; j++) icicle(-0.36 + j * 0.18, y + 0.03, z, 0.16 + ((i * 7 + j * 5) % 6) * 0.06);
    }
    for (let j = 0; j < 7; j++) icicle(-1.5 + j * 0.3, -0.13, 0, 0.18 + ((j * 5) % 7) * 0.05);
    const g = b.geometry(),
      o = new THREE.Mesh(g, this.pm);
    o.name = 'millwheel';
    o.position.set(p.x + p.w / 2 + 2.6, 1.35, p.z);
    o.castShadow = o.receiveShadow = true;
    this.group.add(o);
    this.disposables.push(g);
  }
  stairsUp(b, p) {
    const M = mat(p.x, 0, p.z, 0, p.rot, 0),
      c = '#6d675f',
      S = [0, 0.9, 0, 3];
    const A = (m, cc = c, mr = S) => b.add(new THREE.BoxGeometry(1, 1, 1), M.clone().multiply(m), cc, mr);
    for (let i = 0; i < 4; i++) A(mat(0, 0.11 + i * 0.2, 0.12 - i * 0.22, 0, 0, 0, 1.5, 0.22 + i * 0.02, 0.3));
    A(
      mat(0, 1.6, -0.5, 0, 0, 0, 1.3, 1.9, 0.04),
      ...(this.themeId === 'ossuary' ? ['#1a130c', [0, 1, 0, 0]] : ['#8fa8d8', [0, 1, 0.32, 0]]),
    );
    for (const s of [-1, 1]) A(mat(s * 0.78, 1.2, -0.38, 0, 0, 0, 0.28, 2.4, 0.4));
    A(mat(0, 2.42, -0.38, 0, 0, 0, 1.9, 0.3, 0.44));
  }
  stairsDown(b, p) {
    const M = mat(p.x, 0, p.z, 0, 0, 0),
      c = '#6d675f',
      S = [0, 0.9, 0, this.T.old ? 8 : 3];
    const A = (m, cc = c, mr = S) => b.add(new THREE.BoxGeometry(1, 1, 1), M.clone().multiply(m), cc, mr);
    for (let i = 0; i < 6; i++) A(mat(0, -0.22 - i * 0.3, 0.36 - i * 0.33, 0, 0, 0, 2.9, 0.32, 0.36));
    for (const s of [-1, 1]) {
      A(mat(s * 1.5, -0.75, -0.5, 0, 0, 0, 0.1, 1.7, 2.1));
      A(mat(s * 1.5, 0.1, -0.5, 0, 0, 0, 0.24, 0.34, 2.2));
    }
    A(mat(0, 0.1, -1.52, 0, 0, 0, 3.2, 0.34, 0.22));
    A(mat(0, -1.2, -1.5, 0, 0, 0, 3, 2.4, 0.06), '#1a0f0a');
  }
  dynAdd(p, kind = p.k) {
    const obj = new THREE.Group();
    obj.position.set(p.x, this.floorY(p.x, p.z), p.z);
    obj.rotation.y = p.rot || 0;
    const parts = [];
    // The lantern and the bell stay ordinary meshes. There is a lantern on every level, so the shaders for things that lie on the floor are always ready.
    const alone = kind === 'lantern' || kind === 'bell',
      same = SAME[kind]?.(p);
    for (const k of ['chest', 'sarcophagus', 'reliquary', 'ore', 'lantern'].includes(kind) ? [0, 1] : [0]) {
      const make = () => {
        const b = new Builder();
        buildInto(b, (this.T.old && { sarcophagus: tomb, urn: urnheap }[kind]) || aged(DYN[kind], this.themeId), mat(), p, k, this.themeId);
        const g = b.geometry();
        if (kind === 'chest' && k) g.translate(0, -0.4, 0.25);
        return g;
      };
      const g = same === undefined ? make() : this.shape(kind + k + same, make),
        me = alone
          ? new THREE.Mesh(
              g,
              cached('prop', () => propMaterial()),
            )
          : new THREE.Object3D();
      if (kind === 'chest' && k) me.position.set(0, 0.4, -0.25);
      obj.add(me);
      parts.push(me);
      if (alone) {
        me.castShadow = me.receiveShadow = true;
        this.disposables.push(g);
      } else this.piece(g, me);
    }
    this.group.add(obj);
    const d = { p, obj, parts, kind, t: 0, state: 0 };
    if (kind === 'lantern') parts[1].visible = false;
    this.dyn.push(d);
    return d;
  }
  makeDoors() {
    for (const d of this.map.doors) {
      const g = new THREE.Group();
      g.position.set(d.x, 0, d.z);
      g.rotation.y = d.horiz ? 0 : Math.PI / 2;
      const leaves = [],
        wide = d.cells.length / 2;
      for (const s of [-1, 1]) {
        const me = new THREE.Object3D();
        me.position.set(s * 0.96 * wide, 0, 0);
        g.add(me);
        leaves.push(me);
        this.piece(
          this.shape('leaf' + s, () => {
            const b = new Builder();
            buildInto(b, aged(DYN.door, this.themeId), mat(0, 0, 0, 0, s < 0 ? 0 : Math.PI, 0), d);
            return b.geometry();
          }),
          me,
          true,
        );
      }
      this.piece(
        this.shape('frame' + wide, () => {
          const fb = new Builder(),
            S = [0, 0.9, 0, 3],
            c = '#6d675f';
          const A = m => fb.add(new THREE.BoxGeometry(1, 1, 1), m, c, S);
          if (this.T.old) buildInto(fb, doorway, mat(), wide);
          else {
            for (const s of [-1, 1]) A(mat(s * 1.0 * wide, 1.15, 0, 0, 0, 0, 0.16, 2.3, 1.12));
            A(mat(0, 2.3, 0, 0, 0, 0, 2.2 * wide, 0.32, 1.12));
          }
          return fb.geometry();
        }),
        g,
        true,
      );
      this.group.add(g);
      const o = { d, g, leaves, open: 0, isOpen: false, hidden: !!d.secret, locked: !!d.locked, x: d.x, z: d.z };
      if (d.secret) {
        const s = new Surf(),
          H = this.T.H;
        for (const [cx, cz] of d.cells)
          for (const [dx, dz] of d.horiz
            ? [
                [0, 1],
                [0, -1],
              ]
            : [
                [1, 0],
                [-1, 0],
              ]) {
            const tx = -dz,
              tz = dx,
              X = cx + 0.5 + dx * 0.53,
              Z = cz + 0.5 + dz * 0.53;
            const v = (t, y) =>
              s.v(
                X + tx * t,
                y,
                Z + tz * t,
                dx,
                0,
                dz,
                (Math.abs(dx) ? Z + tz * t : X + tx * t) / 4,
                y / 4,
                lerp(0.5, 1, clamp(y, 0, 1)),
                0,
              );
            const a = v(-0.5, 0),
              b = v(0.5, 0),
              c = v(0.5, H),
              e = v(-0.5, H);
            s.i.push(a, c, b, a, e, c);
          }
        for (const [cx, cz] of d.cells) {
          const v = (x, z) => s.v(cx + x, H, cz + z, 0, 1, 0, x, z, 0.17, 0);
          const a = v(0, 0),
            b = v(1, 0),
            c = v(1, 1),
            e = v(0, 1);
          s.i.push(a, e, b, b, e, c);
        }
        o.false = this.addMesh(s.geo(), this.wallMat, true, true);
        g.visible = false;
      }
      this.doors.push(o);
    }
    this.doorAt = new Map();
    for (const o of this.doors) for (const [x, z] of o.d.cells) this.doorAt.set(this.map.i(x, z), o);
  }
  reveal(o) {
    if (!o.hidden) return;
    o.hidden = false;
    o.g.visible = true;
    if (o.false) o.false.visible = false;
  }
  // ---- queries ----
  blocksSight(x, z) {
    const m = this.map;
    if (!m.in(x, z)) return true;
    const c = m.c[m.i(x, z)];
    if (c === ROCK) return m.id !== 'town';
    if (c === DOOR) {
      const d = this.doorAt.get(m.i(x, z));
      return d && !d.isOpen;
    }
    return false;
  }
  blocked(x, z) {
    const m = this.map;
    if (!m.in(x, z)) return true;
    const i = m.i(x, z),
      c = m.c[i];
    if (c === ROCK || c === VOID || m.block[i]) return true;
    if (c === DOOR) {
      const d = this.doorAt.get(i);
      return !!(d && !d.isOpen);
    }
    return false;
  }
  walkable(x, z, r = 0.28) {
    return (
      !this.blocked(Math.floor(x - r), Math.floor(z - r)) &&
      !this.blocked(Math.floor(x + r), Math.floor(z - r)) &&
      !this.blocked(Math.floor(x - r), Math.floor(z + r)) &&
      !this.blocked(Math.floor(x + r), Math.floor(z + r))
    );
  }
  ray(x0, z0, x1, z1, test) {
    const d = Math.hypot(x1 - x0, z1 - z0),
      n = Math.ceil(d * 5);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      if (test(Math.floor(lerp(x0, x1, t)), Math.floor(lerp(z0, z1, t)))) return false;
    }
    return true;
  }
  los(a, b) {
    return this.ray(a.x, a.z, b.x, b.z, (x, z) => this.blocksSight(x, z));
  }
  clear(x0, z0, x1, z1, r = 0.28) {
    const dx = x1 - x0,
      dz = z1 - z0,
      l = Math.hypot(dx, dz) || 1,
      px = (-dz / l) * r,
      pz = (dx / l) * r,
      t = (x, z) => this.blocked(x, z);
    return (
      this.ray(x0 + px, z0 + pz, x1 + px, z1 + pz, t) && this.ray(x0 - px, z0 - pz, x1 - px, z1 - pz, t) && this.ray(x0, z0, x1, z1, t)
    );
  }
  /** Whether a straight walk would step on a marked trap. */
  onTrap(x0, z0, x1, z1) {
    const dx = x1 - x0,
      dz = z1 - z0,
      q = dx * dx + dz * dz || 1;
    return !!this.shun?.some(t => {
      if (t.done) return false;
      const k = clamp(((t.x - x0) * dx + (t.z - z0) * dz) / q, 0, 1);
      return Math.hypot(x0 + dx * k - t.x, z0 + dz * k - t.z) < 0.62;
    });
  }
  /** Whether a straight walk would run into a bystander. They cannot be pushed aside, so a walker would stop dead. Setting off from beside one, or ending beside one, is allowed. */
  bumps(x0, z0, x1, z1) {
    const dx = x1 - x0,
      dz = z1 - z0,
      q = dx * dx + dz * dz || 1;
    return !!this.folk?.().some(n => {
      const k = clamp(((n.x - x0) * dx + (n.z - z0) * dz) / q, 0, 1);
      return (
        Math.hypot(x0 + dx * k - n.x, z0 + dz * k - n.z) <
        Math.min(BODY, Math.hypot(x0 - n.x, z0 - n.z) - 0.02, Math.hypot(x1 - n.x, z1 - n.z) - 0.02)
      );
    });
  }
  /** Whether somebody can walk straight there without stepping on a marked trap or running into a bystander. */
  direct(x0, z0, x1, z1) {
    return this.clear(x0, z0, x1, z1) && !this.onTrap(x0, z0, x1, z1) && !this.bumps(x0, z0, x1, z1);
  }
  /** A point to walk through so that a short step does not clip the corner of a marked trap, or a bystander. */
  skirt(a, b) {
    if (!this.onTrap(a.x, a.z, b.x, b.z) && !this.bumps(a.x, a.z, b.x, b.z)) return null;
    let r = null,
      s = 1e9;
    for (const t of [...(this.shun || []), ...(this.folk?.() || [])])
      if (!t.done)
        for (let i = 0; i < 16; i++) {
          const x = t.x + Math.cos(i * 0.3927) * 0.85,
            z = t.z + Math.sin(i * 0.3927) * 0.85,
            l = Math.hypot(x - a.x, z - a.z) + Math.hypot(b.x - x, b.z - z);
          if (l < s && l < 4 && this.direct(a.x, a.z, x, z) && this.direct(x, z, b.x, b.z)) {
            s = l;
            r = { x, z };
          }
        }
    return r;
  }
  /** A* on cells with string pulling. Goes round marked traps and bystanders unless that is more than DETOUR cells longer. `doors` lets the walker plan through closed, unlocked doors. */
  path(a, b, doors = true, max = 5000) {
    const m = this.map,
      W = m.w,
      sx = Math.floor(a.x),
      sz = Math.floor(a.z);
    let tx = Math.floor(b.x),
      tz = Math.floor(b.z);
    const bl = (x, z) => {
      if (!m.in(x, z)) return true;
      const i = m.i(x, z);
      if (m.c[i] === DOOR) {
        const d = this.doorAt.get(i);
        return !(d.isOpen || (doors && !d.hidden && !d.locked));
      }
      return this.blocked(x, z);
    };
    if (bl(tx, tz)) {
      let best = null,
        bd = 1e9;
      for (let R = 1; R < 5 && !best; R++)
        for (let dz = -R; dz <= R; dz++)
          for (let dx = -R; dx <= R; dx++)
            if (!bl(tx + dx, tz + dz)) {
              const d = Math.hypot(tx + dx + 0.5 - b.x, tz + dz + 0.5 - b.z) + 0.25 * Math.hypot(tx + dx - sx, tz + dz - sz) * 0.1;
              if (d < bd) {
                bd = d;
                best = [tx + dx, tz + dz];
              }
            }
      if (!best) return null;
      [tx, tz] = best;
    }
    const shun = new Set();
    for (const q of this.shun || []) if (!q.done) shun.add(m.i(Math.floor(q.x), Math.floor(q.z)));
    for (const n of this.folk?.() || [])
      for (let i = -1; i < 2; i++)
        for (let j = -1; j < 2; j++) {
          const x = Math.floor(n.x) + i,
            z = Math.floor(n.z) + j;
          if (m.in(x, z) && Math.hypot(x + 0.5 - n.x, z + 0.5 - n.z) < BODY) shun.add(m.i(x, z));
        }
    const G = this._g || (this._g = new Float32Array(m.w * m.h)),
      F = this._f || (this._f = new Int32Array(m.w * m.h));
    G.fill(1e9);
    F.fill(-1);
    const s = m.i(sx, sz),
      t = m.i(tx, tz);
    if (s === t) return [{ x: clamp(b.x, tx + 0.3, tx + 0.7), z: clamp(b.z, tz + 0.3, tz + 0.7) }];
    const hp = [[0, s]];
    G[s] = 0;
    const h = i => {
      const dx = Math.abs((i % W) - tx),
        dz = Math.abs(((i / W) | 0) - tz);
      return Math.max(dx, dz) + 0.414 * Math.min(dx, dz);
    };
    const push = q => {
        hp.push(q);
        let i = hp.length - 1;
        while (i) {
          const p = (i - 1) >> 1;
          if (hp[p][0] <= hp[i][0]) break;
          [hp[p], hp[i]] = [hp[i], hp[p]];
          i = p;
        }
      },
      pop = () => {
        const r = hp[0],
          l = hp.pop();
        if (hp.length) {
          hp[0] = l;
          let i = 0;
          for (;;) {
            let c = i * 2 + 1;
            if (c >= hp.length) break;
            if (c + 1 < hp.length && hp[c + 1][0] < hp[c][0]) c++;
            if (hp[i][0] <= hp[c][0]) break;
            [hp[c], hp[i]] = [hp[i], hp[c]];
            i = c;
          }
        }
        return r;
      };
    let n = 0,
      near = s,
      nd = h(s);
    while (hp.length && n++ < max) {
      const [, c] = pop();
      if (c === t) {
        near = t;
        break;
      }
      const x = c % W,
        z = (c / W) | 0,
        hc = h(c);
      if (hc < nd) {
        nd = hc;
        near = c;
      }
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dz) continue;
          if (bl(x + dx, z + dz) || (dx && dz && (bl(x + dx, z) || bl(x, z + dz)))) continue;
          const j = c + dz * W + dx,
            g = G[c] + (dx && dz ? 1.414 : 1) + (shun.has(j) ? DETOUR : 0);
          if (g < G[j] - 1e-4) {
            G[j] = g;
            F[j] = c;
            push([g + h(j), j]);
          }
        }
    }
    if (near === s) return null;
    const P = [];
    for (let c = near; c !== s && c >= 0; c = F[c]) P.push({ x: (c % W) + 0.5, z: ((c / W) | 0) + 0.5 });
    P.reverse();
    if (near === t && !bl(Math.floor(b.x), Math.floor(b.z)) && this.walkable(b.x, b.z)) P[P.length - 1] = { x: b.x, z: b.z };
    const out = [];
    let cur = a,
      i = 0;
    while (i < P.length) {
      let k = i;
      for (let j = Math.min(P.length - 1, i + 14); j > i; j--)
        if (this.direct(cur.x, cur.z, P[j].x, P[j].z)) {
          k = j;
          break;
        }
      const w = this.skirt(cur, P[k]);
      if (w) out.push(w);
      out.push(P[k]);
      cur = P[k];
      i = k + 1;
    }
    return out;
  }
  /** Recompute what the party can see. Returns true if a new cell was discovered. */
  fov(eyes, R = 13) {
    if (this.outdoor) return false;
    const m = this.map;
    this.now.fill(0);
    let nw = false;
    for (const e of eyes)
      for (let a = 0; a < 420; a++) {
        const an = (a / 420) * 6.2832,
          dx = Math.cos(an) * 0.45,
          dz = Math.sin(an) * 0.45;
        let x = e.x,
          z = e.z;
        for (let k = 0; k < R / 0.45; k++) {
          const X = Math.floor(x),
            Z = Math.floor(z);
          if (!m.in(X, Z)) break;
          const i = m.i(X, Z);
          this.now[i] = 1;
          if (!this.known[i]) {
            this.known[i] = 1;
            nw = true;
          }
          if (k && this.blocksSight(X, Z)) break;
          x += dx;
          z += dz;
        }
      }
    return nw;
  }
  sees(x, z) {
    const m = this.map,
      X = Math.floor(x),
      Z = Math.floor(z);
    return m.in(X, Z) && this.now[m.i(X, Z)] > 0;
  }
  update(dt) {
    if (!this.outdoor) {
      const k = 1 - Math.exp(-9 * dt),
        D = this.visData;
      for (let i = 0; i < this.vis.length; i++) {
        const t = this.now[i];
        const v = this.vis[i];
        if (v !== t) {
          this.vis[i] = Math.abs(t - v) < 0.01 ? t : v + (t - v) * k;
        }
        D[i * 4] = this.vis[i] * 255;
        const g = D[i * 4 + 1],
          gt = this.known[i] * 255;
        if (g !== gt) D[i * 4 + 1] = Math.min(255, g + dt * 700);
      }
      this.visTex.needsUpdate = true;
    }
    for (const o of this.doors) {
      const t = o.isOpen ? 1 : 0;
      if (o.open !== t) {
        o.open = clamp(o.open + Math.sign(t - o.open) * dt * 1.45, 0, 1);
        const e = smooth(o.open) * 1.75;
        o.leaves[0].rotation.y = -e * (o.dir || 1);
        o.leaves[1].rotation.y = e * (o.dir || 1);
      }
    }
    if (this.bell) {
      const w = this.sway;
      w.t += dt;
      w.a += (0.012 - w.a) * (1 - Math.exp(-dt * 0.35));
      this.bell.quaternion.setFromAxisAngle(w.axis, Math.sin(w.t * 1.5) * w.a);
    }
    for (const d of this.dyn)
      if (d.anim) {
        d.t = Math.min(1, d.t + dt * 1.8);
        d.anim(smooth(d.t), d);
        if (d.t >= 1) d.anim = null;
      }
  }
  /** Whatever else has been put into the level, such as bells and traps, goes with it. */
  dispose() {
    this.scene.remove(this.group);
    for (const g of this.disposables) g.dispose();
    this.group.traverse(o => o.geometry?.dispose());
    this.visTex.dispose();
  }
}

// Level generation. Returns plain data (cells, props, spawns); world.js turns it into geometry.
import { RNG } from './util.js';
import { LEVELS } from './data.js';
import { layout } from './town.js';
import { furnish } from './crypt.js';
import { ossuary } from './ossuary.js';
import { mine, scatterMine, lines } from './mine.js';
import { foundry } from './forge.js';
import { rooms as lived } from './rooms.js';
import './oddrooms.js';
import { FINDS, LATE_PAGES, PAGES } from './finds.js';
import { FOES, themesFor, isWild } from '../pixel/foes.js';
import { HERE } from './measure.js';
export const ROCK = 0,
  FLOOR = 1,
  WATER = 2,
  VOID = 3,
  DOOR = 4;

class Map2 {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.c = new Uint8Array(w * h);
    this.block = new Uint8Array(w * h);
    this.ft = new Uint8Array(w * h);
    this.rm = new Int16Array(w * h).fill(-1);
    this.props = [];
    this.spawns = [];
    this.rooms = [];
    this.doors = [];
    this.traps = [];
  }
  i(x, z) {
    return z * this.w + x;
  }
  in(x, z) {
    return x >= 0 && z >= 0 && x < this.w && z < this.h;
  }
  g(x, z) {
    return this.in(x, z) ? this.c[z * this.w + x] : 0;
  }
  walk(x, z) {
    if (!this.in(x, z)) return false;
    const i = z * this.w + x;
    return (this.c[i] === 1 || this.c[i] === 2 || this.c[i] === 4) && !this.block[i];
  }
  set(x, z, v) {
    if (this.in(x, z)) this.c[z * this.w + x] = v;
  }
  add(k, x, z, o = {}) {
    const p = { k, x: x + 0.5, z: z + 0.5, rot: 0, ...o };
    if (o.block !== undefined ? o.block : BLOCKS.has(k))
      for (const [a, b] of p.cells || [[x, z]]) if (this.in(a, b)) this.block[this.i(a, b)] = 1;
    p.i = this.props.length;
    this.props.push(p);
    return p;
  }
  free(x, z) {
    return this.walk(x, z) && this.g(x, z) !== DOOR && !this.used?.has(this.i(x, z));
  }
  take(x, z) {
    (this.used ||= new Set()).add(this.i(x, z));
  }
}
const BLOCKS = new Set([
  'pillar',
  'brazier',
  'sarcophagus',
  'chest',
  'barrel',
  'oil',
  'urn',
  'lectern',
  'lantern',
  'altar',
  'bookshelf',
  'table',
  'crate',
  'stalagmite',
  'timber',
  'cart',
  'furnace',
  'anvil',
  'statue',
  'stairsDown',
  'well',
  'tree',
  'gravestone',
  'mould',
  'wardstone',
]);

export function bfs(m, sx, sz, doors = true) {
  const D = new Int32Array(m.w * m.h).fill(-1),
    q = [m.i(sx, sz)];
  D[q[0]] = 0;
  for (let h = 0; h < q.length; h++) {
    const i = q[h],
      x = i % m.w,
      z = (i / m.w) | 0;
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + a,
        nz = z + b;
      if (!m.walk(nx, nz)) continue;
      const j = m.i(nx, nz);
      if (D[j] < 0 && (doors || m.c[j] !== DOOR)) {
        D[j] = D[i] + 1;
        q.push(j);
      }
    }
  }
  return D;
}
const nearFree = (m, x, z, R = 8) => {
  let b = null,
    bd = 1e9;
  for (let dz = -R; dz <= R; dz++)
    for (let dx = -R; dx <= R; dx++) {
      const d = dx * dx + dz * dz;
      if (d < bd && m.free(x + dx, z + dz)) {
        bd = d;
        b = [x + dx, z + dz];
      }
    }
  return b;
};

/** How many of a group come at once. There are about twice as many fights on a level as in the pixel version, and they are smaller. */
const COME = [0, 3, 4, 3, 3, 3];
/** How often a group in the mines is one of the living, who came for the ore and the dark and not for the bell. */
const LIVING = 0.6;
/** The rooms with rules of their own, by the level they are on: the name that themes.js has for it, what stands there, how much of it, and who waits. */
const ODD = {
  1: ['The Quiet Room', 'bookshelf', 6, { hush: 1, pack: ['friar', 'friar', 'bard', 'bard'] }],
  2: ['The Mirror Room', 'mirror', 4, { pack: ['copy', 'copy', 'copy', 'copy'] }],
};
/** Who goes about together on this level: some of a group of the pixel version, with the first of it always among them. */
export function band(r, depth) {
  // There is only one Pack-Mother here, and she has a cave of her own. The Foundry is a single level, with everybody who is met on either of its two in
  // the pixel version.
  const all = themesFor(depth === 5 ? 6 : depth).filter(T => !T.includes('gnollchief')),
    wild = depth > 2 && depth < 5 && r.next() < LIVING,
    T = r.pick(all.filter(T => isWild(T[0]) === wild)),
    [first, ...rest] = T,
    n = T.every(k => k === first || FOES[k].range) && FOES[first].swarm ? T.length : COME[depth];
  return [first, ...r.shuffle(rest).slice(0, n - 1)].map(k => HERE[k] || k);
}

/** `v` 1 is the layout used by saves from before the hand-made encounters, 2 from before the Undercroft was furnished, 3 from before the Ossuary was, 4 from before the mines and the Foundry were, 5 from before there was lamp oil, 6 from before the smaller encounters in finds.js, 7 from before the rooms of rooms.js, 8 from before the groups of the pixel version, 9 from before they came to the mines, 10 from before they came to the Foundry, 11 from before the rooms of oddrooms.js, and 12 from before the last encounters of finds.js. `drained` empties the cistern. */
export function generate(id, seed, diff = {}, v = 13, drained = false) {
  const L = LEVELS[id];
  if (id === 'town') return layout(Map2, RNG, { ROCK, FLOOR, WATER });
  // Try seeds until the level validates: stairs, set pieces and spawns all reachable. With the porter on the first level only about one in nine does, and
  // sixty tries were now and then too few.
  for (let k = 0; k < 1000; k++) {
    const r = new RNG(seed + k * 7919);
    const m = L.gen === 'rooms' ? rooms(L, r) : L.gen === 'cave' ? cave(L, r) : bell(L);
    if (m && finish(m, L, r, diff, v)) {
      m.id = id;
      if (v > 5) oil(m, new RNG(seed + 40503));
      seat(m);
      if (v > 6) finds(m, id, new RNG(seed + 61211), v);
      if (drained)
        for (const [x, z] of m.pool || []) {
          m.set(x, z, FLOOR);
          if (!m.props.some(p => p.deep && Math.floor(p.x) === x && Math.floor(p.z) === z)) m.block[m.i(x, z)] = 0;
        }
      makeWay(m);
      return m;
    }
  }
  throw new Error('Level generation failed: ' + id);
}

/** Nobody can walk through somebody who stands and waits. Whoever would shut off a part of the level steps aside. No dice are rolled here, so everything else in a saved layout stays as it was. */
function makeWay(m) {
  const cell = n => m.i(Math.floor(n.x), Math.floor(n.z)),
    /** How much floor can be reached if these cells are taken. Somebody at a dead end only shuts off a cell or two, which does no harm. */
    reach = taken => {
      const was = taken.map(i => m.block[i]);
      for (const i of taken) m.block[i] = 1;
      const n = bfs(m, ...m.start).reduce((k, d) => k + (d >= 0), 0);
      taken.forEach((i, k) => (m.block[i] = was[k]));
      return n;
    },
    most = reach([]),
    shut = L => most - reach(L) - new Set(L).size;
  const stand = [];
  for (const n of m.npcs) {
    const X = Math.floor(n.x),
      Z = Math.floor(n.z),
      was = shut(stand);
    if (shut([...stand, cell(n)]) - was > 5) {
      const D = bfs(m, ...m.start),
        busy = new Set([...m.npcs, ...m.spawns].map(cell)),
        L = [];
      for (let a = -4; a <= 4; a++)
        for (let b = -4; b <= 4; b++) {
          const x = X + a,
            z = Z + b;
          if (
            m.free(x, z) &&
            m.g(x, z) === FLOOR &&
            !busy.has(m.i(x, z)) &&
            D[m.i(x, z)] >= 0 &&
            !RING.some(([c, d]) => m.g(x + c, z + d) === DOOR)
          )
            L.push([x, z, Math.hypot(a, b)]);
        }
      const to = L.sort((a, b) => a[2] - b[2]).find(([x, z]) => shut([...stand, m.i(x, z)]) <= was);
      if (to) {
        m.take(to[0], to[1]);
        Object.assign(n, { x: to[0] + 0.5, z: to[1] + 0.5 });
      }
    }
    stand.push(cell(n));
  }
}

/** Whether something may stand here. The floor around it has to stay in one piece, so that it never cuts anything off. */
const RING = [
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
];
const fits = (m, x, z) => {
  if (!m.free(x, z) || m.g(x, z) !== FLOOR || RING.some(([a, b]) => m.g(x + a, z + b) === DOOR)) return false;
  const o = RING.map(([a, b]) => m.walk(x + a, z + b));
  if (o.every(Boolean)) return true;
  let n = 0;
  for (let i = 0; i < 8; i++)
    if (o[i] && !o[(i + 7) % 8]) {
      let side = 0;
      for (let k = 0; k < 8 && o[(i + k) % 8]; k++) if ((i + k) % 2 === 0) side = 1;
      n += side;
    }
  return n === 1;
};

/** Barrels of lamp oil, put down close to where enemies wait. They have dice of their own and come last, so that the rest of a level is the same as it was without them. */
function oil(m, r) {
  const seen = new Set(),
    packs = r.shuffle(m.spawns.filter(s => s.pack && !seen.has(s.pack) && seen.add(s.pack)));
  let n = 0;
  for (const s of packs) {
    if (n > 7) break;
    const L = [],
      X = Math.floor(s.x),
      Z = Math.floor(s.z);
    for (let a = -4; a <= 4; a++)
      for (let b = -4; b <= 4; b++) {
        const x = X + a,
          z = Z + b,
          D = Math.hypot(a, b);
        if (
          D > 1.4 &&
          D < 3.6 &&
          m.rooms[m.rm[m.i(x, z)]]?.type !== 'scene' &&
          !m.npcs.some(q => Math.hypot(q.x - x - 0.5, q.z - z - 0.5) < 3) &&
          !m.spawns.some(q => Math.hypot(q.x - x - 0.5, q.z - z - 0.5) < 1) &&
          fits(m, x, z)
        )
          L.push([x, z]);
      }
    if (!L.length) continue;
    const [x, z] = r.pick(L);
    m.take(x, z);
    m.add('oil', x, z, { rot: r.f(0, 6.28) });
    n++;
  }
}

/** The encounters of finds.js, each in open floor of its own, away from the stairs, the big scenes and one another. Like the oil they come last and have their own dice. The dead gravedigger is one of them now, and nobody has to fight him. */
function finds(m, id, r, v) {
  const D = bfs(m, ...m.start),
    far = (L, x, z, d) => L.every(q => Math.hypot(q.x - x - 0.5, q.z - z - 0.5) > d),
    put = [];
  m.spawns = m.spawns.filter(s => s.unique !== 'tam');
  const cells = r.shuffle(
    [...D.keys()]
      .filter(i => D[i] > 8 && m.c[i] === FLOOR && !['scene', 'cell', 'end', 'start'].includes(m.rooms[m.rm[i]]?.type))
      .map(i => [i % m.w, (i / m.w) | 0]),
  );
  for (const [k, F] of Object.entries(FINDS)) {
    if (F.lv !== id || F.v > v) continue;
    const clear = (x, z) => RING.every(([a, b]) => m.walk(x + a, z + b)) && m.walk(x, z);
    // Some levels are fuller than others, so it asks for less room each time it finds none.
    for (const [apart, foes, wide] of [
      [10, 4, 1],
      [7, 3, 1],
      [5, 2.5, 1],
      [4, 2, 1],
      [3, 1.5, 0],
    ]) {
      const c = cells.find(
        ([x, z]) =>
          fits(m, x, z) &&
          (!wide || clear(x, z)) &&
          far(put, x, z, apart) &&
          far(m.npcs, x, z, 3) &&
          far(m.spawns, x, z, foes) &&
          far(m.traps, x, z, 2) &&
          far(
            m.props.filter(p => !['torch', 'support'].includes(p.k)),
            x,
            z,
            1.6,
          ),
      );
      if (!c) continue;
      const [x, z] = c;
      m.take(x, z);
      put.push({ id: k, x: x + 0.5, z: z + 0.5 });
      if (F.prop) m.add(F.prop, x, z, { find: k, block: F.prop !== 'prints', v: 0 });
      else {
        const at = [
          [0, 0],
          [1, 0],
          [0, 1],
          [-1, 0],
          [1, 1],
          [0, -1],
        ]
          .slice(0, F.many || 1)
          .filter(([a, b]) => m.walk(x + a, z + b));
        for (const [a, b] of at) {
          m.take(x + a, z + b);
          m.npcs.push({ id: 'x_' + k, x: x + a + 0.5, z: z + b + 0.5, mon: F.mon, rot: 0.75 });
        }
        (F.more || []).forEach((p, i) => {
          const [a, b] = [
            [-1, -1],
            [1, -1],
          ][i];
          if (m.free(x + a, z + b) && (p === 'graveopen' || fits(m, x + a, z + b))) {
            m.take(x + a, z + b);
            m.add(p, x + a, z + b, { block: p !== 'graveopen', v: 1, set: 1 });
          }
        });
      }
      break;
    }
  }
  for (let k = 0; k < (PAGES[id] || 0) + (v > 12 ? LATE_PAGES[id] || 0 : 0); k++) {
    const c = cells.find(
      ([x, z]) =>
        fits(m, x, z) &&
        far(put, x, z, 4) &&
        far(m.npcs, x, z, 3) &&
        far(m.traps, x, z, 2) &&
        far(
          m.props.filter(p => p.lore !== undefined),
          x,
          z,
          9,
        ),
    );
    if (c) {
      m.take(...c);
      m.add('lectern', ...c, { lore: 3 + k });
    }
  }
  if (id === 'l6') {
    const c = nearFree(m, 30, 13);
    if (c) {
      m.take(...c);
      m.add('chalk', ...c, { lore: 0, block: false });
    }
  }
  m.finds = put;
}

/** Sister Isaude sits against a wall that the camera can see, with her tally scratched into it. No dice are rolled here, so every saved layout stays as it was. She is moved after the oil is placed, because the oil keeps its distance from where she first stood. */
function seat(m) {
  const n = m.npcs.find(q => q.id === 'isaude'),
    o = n && m.rooms.find(q => q.type === 'cell');
  if (!o) return;
  const D = bfs(m, ...m.start),
    cell = q => [Math.floor(q.x), Math.floor(q.z)].join(),
    bones = (x, z) => m.props.find(p => p.k === 'bones' && Math.floor(p.x) === x && Math.floor(p.z) === z),
    busy = new Set(
      [...m.spawns, ...m.traps, ...m.props.filter(p => p.k !== 'bones')].flatMap(q => (q.cells ? q.cells.map(c => c.join()) : [cell(q)])),
    );
  let b = null,
    bd = 1e9;
  const rock = (x, z) => m.g(x, z) === ROCK;
  // beside a doorway or among the bones only if there is nowhere better
  for (const [dx, dz, n] of [
    [0, 1, o.w],
    [1, 0, o.h],
  ])
    for (let k = 0; k < n; k++) {
      const x = o.x + dz * k,
        z = o.z + dx * k,
        a = x - dx,
        c = z - dz;
      if (!rock(a, c) || busy.has(x + ',' + z) || !(D[m.i(x, z)] >= 0) || !(D[m.i(x + dx, z + dz)] >= 0)) continue;
      const d = Math.hypot(x - o.cx, z - o.cz) + (rock(a + dz, c + dx) && rock(a - dz, c - dx) ? 0 : 50) + (bones(x, z) ? 100 : 0);
      if (d < bd) {
        bd = d;
        b = { x, z, dx, dz };
      }
    }
  if (!b) return;
  m.tally = b;
  const p = bones(b.x, b.z);
  if (p) {
    p.x += b.dx * 0.8;
    p.z += b.dz * 0.8;
  }
  Object.assign(n, { x: b.x + 0.5 - b.dx * 0.16, z: b.z + 0.5 - b.dz * 0.16, rot: Math.atan2(b.dx, b.dz), sit: 2 });
}

function rooms(L, r) {
  const S = L.size,
    m = new Map2(S, S),
    R = m.rooms;
  for (let t = 0; t < 500 && R.length < L.rooms; t++) {
    const big = R.length < 3,
      w = r.i(big ? 10 : 6, big ? 14 : 11),
      h = r.i(big ? 10 : 6, big ? 14 : 11),
      x = r.i(3, S - w - 4),
      z = r.i(3, S - h - 4);
    if (R.some(o => x < o.x + o.w + 4 && x + w + 4 > o.x && z < o.z + o.h + 4 && z + h + 4 > o.z)) continue;
    R.push({ x, z, w, h, cx: x + (w >> 1), cz: z + (h >> 1), id: R.length, deg: 0, links: [] });
  }
  if (R.length < L.rooms - 2) return null;
  const inRoom = (x, z) => R.find(o => x >= o.x && x < o.x + o.w && z >= o.z && z < o.z + o.h);
  // Corridors avoid clipping other rooms where possible: prefer whichever elbow crosses fewer.
  const edges = [];
  const con = new Set([0]);
  while (con.size < R.length) {
    let b = null;
    for (const a of con)
      for (const o of R)
        if (!con.has(o.id)) {
          const d = Math.abs(R[a].cx - o.cx) + Math.abs(R[a].cz - o.cz);
          if (!b || d < b[2]) b = [a, o.id, d];
        }
    con.add(b[1]);
    edges.push([b[0], b[1]]);
  }
  for (let k = 0; k < 3; k++) {
    const a = r.i(0, R.length - 1),
      c = R.filter(o => o.id !== a && !edges.some(e => (e[0] === a && e[1] === o.id) || (e[1] === a && e[0] === o.id))).sort(
        (p, q) => Math.abs(p.cx - R[a].cx) + Math.abs(p.cz - R[a].cz) - Math.abs(q.cx - R[a].cx) - Math.abs(q.cz - R[a].cz),
      )[0];
    if (c) edges.push([a, c.id]);
  }
  for (const o of R)
    for (let z = o.z; z < o.z + o.h; z++)
      for (let x = o.x; x < o.x + o.w; x++) {
        m.set(x, z, FLOOR);
        m.rm[m.i(x, z)] = o.id;
      }
  for (const [a, b] of edges) {
    const A = R[a],
      B = R[b];
    let best = null;
    for (const hv of [0, 1]) {
      const p = [];
      let x = A.cx,
        z = A.cz;
      const go = (tx, tz) => {
        while (x !== tx || z !== tz) {
          x += Math.sign(tx - x);
          z += Math.sign(tz - z) * (x === tx ? 1 : 0);
          p.push([x, z]);
        }
      };
      if (hv) {
        go(B.cx, A.cz);
        go(B.cx, B.cz);
      } else {
        while (z !== B.cz) {
          z += Math.sign(B.cz - z);
          p.push([x, z]);
        }
        go(B.cx, B.cz);
      }
      const c = p.filter(([x, z]) => {
        const q = inRoom(x, z);
        return q && q !== A && q !== B;
      }).length;
      if (!best || c < best.c) best = { p, c };
    }
    for (const [x, z] of best.p)
      for (let dz = 0; dz < 2; dz++) for (let dx = 0; dx < 2; dx++) if (m.g(x + dx, z + dz) === ROCK) m.set(x + dx, z + dz, FLOOR);
  }
  // Doorways: runs of open cells on a room's outer ring, exactly two wide with wall either side.
  for (const o of R) {
    const sides = [
      [o.x, o.z - 1, 1, 0, o.w],
      [o.x, o.z + o.h, 1, 0, o.w],
      [o.x - 1, o.z, 0, 1, o.h],
      [o.x + o.w, o.z, 0, 1, o.h],
    ];
    sides.forEach(([sx, sz, dx, dz, n], side) => {
      for (let i = -1, run = 0; i <= n; i++) {
        const open = i < n && i >= 0 && m.g(sx + dx * i, sz + dz * i) === FLOOR;
        if (open) run++;
        else {
          if (run) {
            const s = i - run,
              cells = [];
            for (let k = s; k < i; k++) cells.push([sx + dx * k, sz + dz * k]);
            const ends = [
              [sx + dx * (s - 1), sz + dz * (s - 1)],
              [sx + dx * i, sz + dz * i],
            ];
            o.deg++;
            if (run === 2 && ends.every(([a, b]) => m.g(a, b) === ROCK))
              m.doors.push({
                cells,
                side,
                horiz: dx === 1,
                room: o.id,
                x: (cells[0][0] + cells[1][0]) / 2 + 0.5,
                z: (cells[0][1] + cells[1][1]) / 2 + 0.5,
              });
            else if (run > 2) o.wide = 1;
          }
          run = 0;
        }
      }
    });
  }
  // Start and exit at opposite ends.
  const st = R.reduce((a, b) => (b.cx + b.cz * 1.2 > a.cx + a.cz * 1.2 ? b : a));
  const D = bfs(m, st.cx, st.cz);
  const byD = R.filter(o => o !== st).sort((a, b) => D[m.i(b.cx, b.cz)] - D[m.i(a.cx, a.cz)]);
  if (byD.some(o => D[m.i(o.cx, o.cz)] < 0)) return null;
  m.start = [st.cx, st.cz];
  st.type = 'start';
  m.st = st;
  const end = byD.find(o => o.w >= 8 && o.h >= 8);
  if (!end) return null;
  end.type = 'end';
  m.end = end;
  m.byD = byD;
  // Doors, hidden rooms, locked rooms.
  for (const o of R) {
    const ds = m.doors.filter(d => d.room === o.id);
    if (o.type || !(ds.length === 1 && o.deg === 1)) continue;
    if (!m.secret && r.chance(0.8)) {
      o.type = 'secret';
      ds[0].secret = 1;
      m.secret = o;
    } else if (!m.vault) {
      o.type = 'vault';
      ds[0].locked = 1;
      m.vault = o;
    }
  }
  m.doors = m.doors.filter(d => d.secret || d.locked || d.room === end.id || r.chance(0.6));
  for (const d of m.doors)
    for (const [x, z] of d.cells) {
      m.set(x, z, DOOR);
      m.take(x, z);
    }
  return m;
}

function cave(L, r) {
  const S = L.size,
    m = new Map2(S, S);
  let a = new Uint8Array(S * S);
  for (let z = 0; z < S; z++)
    for (let x = 0; x < S; x++) a[z * S + x] = x < 4 || z < 4 || x > S - 5 || z > S - 5 ? 0 : r.chance(0.545) ? 1 : 0;
  const cnt = (x, z) => {
    let n = 0;
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++)
        if (dx || dz) {
          const X = x + dx,
            Z = z + dz;
          n += X >= 0 && Z >= 0 && X < S && Z < S ? a[Z * S + X] : 0;
        }
    return n;
  };
  for (let k = 0; k < 6; k++) {
    const b = new Uint8Array(S * S);
    for (let z = 3; z < S - 3; z++)
      for (let x = 3; x < S - 3; x++) {
        const n = cnt(x, z);
        b[z * S + x] = n > 4 || (n === 4 && a[z * S + x]) ? 1 : 0;
      }
    a = b;
  }
  m.c.set(a);
  // Carve chambers for set pieces and join every region with mine galleries.
  const spots = [];
  for (let t = 0; t < 300 && spots.length < 9; t++) {
    const x = r.i(10, S - 11),
      z = r.i(10, S - 11);
    if (spots.every(p => Math.hypot(p.cx - x, p.cz - z) > 15)) {
      const rad = spots.length < 2 ? 6 : r.i(4, 5);
      spots.push({ cx: x, cz: z, rad, x: x - rad, z: z - rad, w: rad * 2, h: rad * 2, id: spots.length });
      for (let dz = -rad; dz <= rad; dz++)
        for (let dx = -rad; dx <= rad; dx++) if (Math.hypot(dx, dz) < rad - 0.3 + r.f(-0.6, 0.6)) m.set(x + dx, z + dz, FLOOR);
    }
  }
  if (spots.length < 6) return null;
  m.rooms = spots;
  for (let k = 1; k < spots.length; k++) {
    const B = spots
      .slice(0, k)
      .sort((p, q) => Math.hypot(p.cx - spots[k].cx, p.cz - spots[k].cz) - Math.hypot(q.cx - spots[k].cx, q.cz - spots[k].cz))[0];
    let x = spots[k].cx,
      z = spots[k].cz;
    m.gal ||= [];
    let n = 0;
    const P = [[x, z]];
    (m.paths ||= []).push(P);
    while (x !== B.cx || z !== B.cz) {
      if (r.chance(0.5) ? x !== B.cx : z === B.cz) x += Math.sign(B.cx - x);
      else z += Math.sign(B.cz - z);
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++)
          if (Math.abs(dx) + Math.abs(dz) < 2 || r.chance(0.4)) {
            if (m.g(x + dx, z + dz) === ROCK) m.set(x + dx, z + dz, FLOOR);
          }
      P.push([x, z]);
      if (++n % 7 === 0) m.gal.push([x, z]);
    }
  }
  const st = spots.reduce((p, q) => (q.cx + q.cz > p.cx + p.cz ? q : p));
  const D = bfs(m, st.cx, st.cz);
  for (let i = 0; i < m.c.length; i++) if (m.c[i] && D[i] < 0) m.c[i] = 0;
  // Trim single-cell wall slivers that read as noise.
  for (let z = 2; z < S - 2; z++)
    for (let x = 2; x < S - 2; x++) if (!m.g(x, z) && m.g(x - 1, z) && m.g(x + 1, z) && m.g(x, z - 1) && m.g(x, z + 1)) m.set(x, z, FLOOR);
  const byD = spots.filter(o => o !== st).sort((p, q) => D[m.i(q.cx, q.cz)] - D[m.i(p.cx, p.cz)]);
  m.start = [st.cx, st.cz];
  st.type = 'start';
  m.st = st;
  m.end = byD.find(o => o.rad >= 5) || byD[0];
  m.end.type = 'end';
  m.byD = byD;
  if (L.water) {
    const cx = r.f(100),
      cz = r.f(100);
    for (let z = 0; z < S; z++)
      for (let x = 0; x < S; x++)
        if (
          m.g(x, z) === FLOOR &&
          Math.hypot(x - st.cx, z - st.cz) > 7 &&
          Math.hypot(x - m.end.cx, z - m.end.cz) > 6 &&
          Math.sin((x + cx) * 0.21) + Math.sin((z + cz) * 0.24) + Math.sin((x + z) * 0.13) > 0.95
        )
          m.set(x, z, WATER);
  }
  return m;
}

function bell(L) {
  const S = L.size,
    m = new Map2(S, S),
    cx = 26,
    cz = 21;
  m.c.fill(VOID);
  for (let z = 0; z < S; z++)
    for (let x = 0; x < S; x++) {
      const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
      if (d < 13.6) m.set(x, z, FLOOR);
      if (x < 2 || z < 2 || x > S - 3 || z > S - 3) m.set(x, z, VOID);
    }
  for (let z = 33; z < 47; z++) for (let x = cx - 2; x < cx + 2; x++) m.set(x, z, FLOOR);
  for (let z = 42; z < 49; z++) for (let x = cx - 5; x < cx + 5; x++) m.set(x, z, FLOOR);
  m.rooms = [
    { cx, cz: 45, x: cx - 5, z: 42, w: 10, h: 7, id: 0, type: 'start' },
    { cx, cz, x: cx - 13, z: cz - 13, w: 26, h: 26, id: 1, type: 'end' },
  ];
  m.start = [cx, 45];
  m.st = m.rooms[0];
  m.end = m.rooms[1];
  m.byD = [m.end];
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * 6.283 + 0.314;
    m.add('pillar', Math.floor(cx + Math.cos(a) * 11.2), Math.floor(cz + Math.sin(a) * 11.2), { big: 1 });
    if (k % 2 === 0) m.add('brazier', Math.floor(cx + Math.cos(a + 0.314) * 11.6), Math.floor(cz + Math.sin(a + 0.314) * 11.6));
  }
  m.add('brazier', cx - 4, 43);
  m.add('brazier', cx + 3, 43);
  m.add('bell', cx, cz - 3, { block: false });
  m.add('lantern', cx + 3, 47, { rot: 0 });
  m.npcs = [
    { id: 'founder', x: cx, z: cz - 4 },
    { id: 'ysolde', x: cx, z: cz - 6.5 },
  ];
  return m;
}

function wallSpots(m, o) {
  // wall cells facing into room o, with inward normal
  const s = [];
  for (let z = o.z - 1; z <= o.z + o.h; z++)
    for (let x = o.x - 1; x <= o.x + o.w; x++)
      if (m.g(x, z) === ROCK)
        for (const [dx, dz] of [
          [0, 1],
          [1, 0],
          [0, -1],
          [-1, 0],
        ])
          if (
            m.g(x + dx, z + dz) === FLOOR &&
            m.g(x + dx * 2, z + dz * 2) === FLOOR &&
            m.g(x + dz, z + dx) === ROCK &&
            m.g(x - dz, z - dx) === ROCK
          ) {
            s.push({ x, z, dx, dz });
            break;
          }
  return s;
}
/** Rooms for the hand-made encounters. Returns false if this layout has no space for one. */
function encounters(m, L, r, pop, deco, own) {
  m.scenes = [];
  const people = (o, id, P) =>
    P.every(([a, b, mon]) => {
      const f = nearFree(m, o.cx + a, o.cz + b, 3);
      if (!f) return false;
      m.take(...f);
      m.npcs.push({ id, x: f[0], z: f[1], mon, rot: 0.75 });
      return true;
    });
  const coffin = (o, id) => {
    const x = o.cx,
      z = o.cz - 1;
    if (
      ![
        [x, z],
        [x, z + 1],
      ].every(c => m.free(...c))
    )
      return false;
    m.take(x, z);
    m.take(x, z + 1);
    m.add('sarcophagus', x, z, {
      cells: [
        [x, z],
        [x, z + 1],
      ],
      scene: id,
      v: 1,
    });
    m.props.at(-1).z += 0.5;
    return true;
  };
  const corners = (o, k) => {
    if (own) return;
    for (const [x, z] of [
      [o.x, o.z],
      [o.x + o.w - 1, o.z],
      [o.x, o.z + o.h - 1],
      [o.x + o.w - 1, o.z + o.h - 1],
    ])
      deco(k, x, z, { v: r.i(0, 9), rot: 0 });
  };
  const wide = q => q.w >= 8 && q.h >= 8;
  for (const id of [...(L.scenes || []), ...((own && L.deep) || [])]) {
    const o = id === 'cistern' ? pop(wide) : pop();
    if (!o) return false;
    o.type = 'scene';
    if (own && o.rad)
      for (let z = Math.floor(o.cz - o.rad - 2); z <= o.cz + o.rad + 2; z++)
        for (let x = Math.floor(o.cx - o.rad - 2); x <= o.cx + o.rad + 2; x++) if (m.in(x, z) && m.g(x, z) === WATER) m.set(x, z, FLOOR);
    m.scenes.push({ id, x: o.cx + 0.5, z: o.cz + 0.5 });
    if (id === 'choir') {
      if (
        !people(o, id, [
          [-1, 1, 'monk'],
          [1, 1, 'monk'],
          [-2, -1, 'monk'],
          [0, -1, 'monk'],
          [2, -1, 'monk'],
        ])
      )
        return false;
      corners(o, 'candles');
    }
    if (id === 'wick') {
      if (
        !coffin(o, id) ||
        !people(o, id, [
          [-1, 0, 'zombie'],
          [1, 0, 'zombie'],
        ])
      )
        return false;
      corners(o, 'urn');
    }
    if (id === 'odo') {
      if (!people(o, id, [[0, 0, 'ghoul']])) return false;
      deco('bench', o.cx, o.cz - 1);
      corners(o, 'barrel');
    }
    if (id === 'tomb') {
      if (!coffin(o, id)) return false;
      corners(o, 'statue');
      for (const s of [-1, 1]) deco('candles', o.cx + s, o.cz + 1);
    }
    if (id === 'watch') {
      if (
        !people(o, id, [
          [-1, 0, 'skelguard'],
          [1, 0, 'skelguard'],
          [-3, 0, 'skelarcher'],
          [2, 1, 'skelguard'],
        ])
      )
        return false;
      corners(o, 'brazier');
    }
    if (
      id === 'paybook' &&
      !people(o, id, [
        [0, -1, 'zombie'],
        [0, 1, 'zombie'],
        [-1, 2, 'zombie'],
        [-1, 3, 'zombie'],
      ])
    )
      return false;
    if (id === 'paybook') (m.add('crate', o.cx, o.cz, { block: true }), m.take(o.cx, o.cz));
    if (
      id === 'parley' &&
      !people(o, id, [
        [-1, 0, 'gnoll'],
        [1, -1, 'gnoll'],
        [0, 1, 'gnoll'],
      ])
    )
      return false;
    if (id === 'hermit' && !people(o, id, [[0, 0]])) return false;
    if (id === 'glass' && !people(o, id, [[0, 0, 'shadow']])) return false;
    if (id === 'apprentice' && !people(o, id, [[0, 0, 'cultist']])) return false;
    if (
      id === 'choirloft' &&
      !people(
        o,
        id,
        [-4, -3, -2, -1, 0, 1, 2, 3, 4].map(k => [(k * 0.8) | 0, k % 2 ? 1 : 0]),
      )
    )
      return false;
    if (id === 'cistern') {
      const s = wallSpots(m, o).filter(q => q.dz === 1 || q.dx === 1);
      if (!s.length) return false;
      const q = r.pick(s),
        x = q.x + q.dx,
        z = q.z + q.dz;
      m.add('wheel', x, z, { rot: Math.atan2(q.dx, q.dz), block: false });
      m.take(x, z);
      m.scenes.at(-1).x = x + 0.5;
      m.scenes.at(-1).z = z + 0.5;
      m.pool = [];
      for (let b = o.z + 1; b < o.z + o.h - 1; b++)
        for (let a = o.x + 1; a < o.x + o.w - 1; a++) {
          if (!m.free(a, b)) return false;
          m.pool.push([a, b]);
        }
      m.add('chest', o.cx, o.cz, { q: 2, locked: 0, trap: 0, deep: 1 });
      for (const [a, b] of m.pool) {
        m.take(a, b);
        m.set(a, b, WATER);
        m.block[m.i(a, b)] = 1;
      }
    }
  }
  return true;
}
function finish(m, L, r, diff, v) {
  const [sx, sz] = m.start,
    own = (v > 2 && L.theme === 'crypt') || (v > 3 && L.theme === 'ossuary') || (v > 4 && L.depth > 2 && L.gen !== 'bell'),
    deep = L.theme === 'deep',
    T = L.theme,
    isCave = L.gen === 'cave',
    lore = L.gen === 'bell' ? 0 : 1;
  m.npcs ||= [];
  const deco = (k, x, z, o) => {
    if (!m.free(x, z)) return null;
    m.take(x, z);
    return m.add(k, x, z, o);
  };
  // Stairs. The way up sits against the start; the party arrives beside it.
  if (L.gen === 'bell') {
    m.add('stairsUp', sx, sz + 2, { block: false });
    for (let k = -1; k <= 1; k++) for (let j = 0; j < 2; j++) m.take(sx + k, sz + 2 + j);
  } else {
    const s = wallSpots(m, m.st);
    const pick = s.length ? r.pick(s.filter(q => q.dz === 1).length ? s.filter(q => q.dz === 1) : s) : null;
    if (!pick) return false;
    const ux = pick.x + pick.dx,
      uz = pick.z + pick.dz;
    m.add('stairsUp', ux, uz, { rot: Math.atan2(pick.dx, pick.dz), block: false });
    m.take(ux, uz);
    m.start = [ux + pick.dx * 2, uz + pick.dz * 2];
    if (!m.free(...m.start)) {
      const f = nearFree(m, ...m.start);
      if (!f) return false;
      m.start = f;
    }
  }
  const [px, pz] = m.start;
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) m.take(px + dx, pz + dz);
  if (L.gen !== 'bell') {
    const f = nearFree(m, px + 3, pz + 1);
    if (!f) return false;
    deco('lantern', ...f);
  }
  if (L.down) {
    const e = m.end,
      f = isCave ? [e.cx, e.cz - 2] : [e.cx, e.z + 1];
    if (![-1, 0, 1].every(q => m.walk(f[0] + q, f[1]) && m.walk(f[0] + q, f[1] - 1) && m.walk(f[0] + q, f[1] + 1))) return false;
    m.add('stairsDown', f[0], f[1], {
      cells: [-1, 0, 1].flatMap(q => [
        [f[0] + q, f[1]],
        [f[0] + q, f[1] - 1],
      ]),
      locked: L.locked || null,
    });
    for (let dx = -2; dx <= 2; dx++) for (let dz = -1; dz < 3; dz++) m.take(f[0] + dx, f[1] + dz);
    m.exit = [f[0], f[1] + 1];
  }
  const mids = m.byD.filter(o => !o.type),
    pop = f => {
      const i = mids.findIndex(f || (() => true));
      return i < 0 ? null : mids.splice(i, 1)[0];
    };
  const chest = (o, q, ex = {}) => {
    for (let t = 0; t < 40; t++) {
      const x = r.i(o.x + 1, o.x + o.w - 2),
        z = r.i(o.z + 1, o.z + o.h - 2);
      if (
        m.free(x, z) &&
        [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].every(([a, b]) => m.free(x + a, z + b))
      )
        return deco('chest', x, z, {
          q,
          rot: 0,
          locked: r.chance(0.3) ? r.i(10, 30) + L.depth * 5 : 0,
          trap: r.chance(0.22 + L.depth * 0.03) ? 1 : 0,
          ...ex,
        });
    }
    return null;
  };
  // Set pieces
  for (const s of L.set) {
    if (s === 'tam') {
      const o = pop();
      const f = nearFree(m, o.cx, o.cz);
      if (!f) return false;
      m.spawns.push({ m: 'zombie', x: f[0], z: f[1], unique: 'tam', name: 'Tam Harrow', drop: 'ringq', hp: 22, idle: 1 });
      for (let k = 0; k < 6; k++) deco('graveopen', o.x + 1 + (k % 3) * 2, o.z + 1 + (k > 2 ? 3 : 0));
      o.type = 'graves';
    }
    if (s === 'chapel') {
      const o = pop(q => q.w >= 8) || pop();
      if (!o) return false;
      o.type = 'chapel';
      deco('altar', o.cx, o.z + 1, { shrine: 1 });
      for (let k = 0; k < 3; k++) {
        deco('bench', o.cx - 2, o.z + 3 + k * 2);
        deco('bench', o.cx + 2, o.z + 3 + k * 2);
      }
      chest(o, 1);
    }
    if (s === 'cell') {
      const o = pop(q => q.w * q.h < 90) || pop();
      const f = nearFree(m, o.cx, o.cz);
      if (!f) return false;
      o.type = 'cell';
      m.npcs.push({ id: 'isaude', x: f[0], z: f[1] });
      m.take(...f);
      deco('candles', o.x + 1, o.z + 1);
      m.spawns.push({ m: 'ghoul', x: o.x + 1, z: o.cz }, { m: 'ghoul', x: o.x + o.w - 2, z: o.cz });
    }
    if (s === 'prior') {
      const o = m.end;
      m.spawns.push(
        { m: 'prior', x: o.cx, z: o.cz, drop: 'aldouskey', boss: 1 },
        { m: 'ghoul', x: o.x + 1, z: o.z + o.h - 2 },
        { m: 'ghoul', x: o.x + o.w - 2, z: o.z + o.h - 2 },
      );
    }
    if (s === 'belliron') {
      const o = pop();
      if (!o) return false;
      const f = nearFree(m, o.cx, o.cz);
      deco('ore', f[0], f[1], { block: true, give: 'belliron' });
      o.type = 'ore';
      for (const [a, b] of [
        [-3, 0],
        [3, 1],
      ]) {
        const g = nearFree(m, o.cx + a, o.cz + b);
        g && m.spawns.push({ m: 'spider', x: g[0], z: g[1] });
      }
      const w = nearFree(m, m.start[0] - 6, m.start[1] - 4, 6);
      if (!w) return false;
      m.npcs.push({ id: 'corvin', x: w[0], z: w[1] });
      m.take(...w);
    }
    if (s === 'packmother') {
      const o = m.end;
      m.spawns.push(
        {
          m: 'gnollchief',
          x: o.cx,
          z: o.cz + 2,
          name: 'Pack-Mother Yeth',
        },
        { m: 'gnoll', x: o.cx - 2, z: o.cz + 1 },
        { m: 'gnoll', x: o.cx + 2, z: o.cz + 1 },
        { m: 'gnollbow', x: o.cx, z: o.cz + 3 },
      );
      chest(o, 1);
    }
    if (s === 'marrow') {
      const o = m.end;
      m.spawns.push({ m: 'grummoch', x: o.cx, z: o.cz + 1, boss: 1 });
      chest(o, 2, { locked: 0, trap: 0 });
      for (let k = 0; k < 8; k++) deco('bones', r.i(o.x + 1, o.x + o.w - 2), r.i(o.z + 1, o.z + o.h - 2));
    }
    if (s === 'corvane') {
      const o = m.end;
      m.npcs.push({ id: 'corvane', x: o.cx, z: o.z + 3 });
      m.spawns.push(
        { m: 'cultist', x: o.cx - 3, z: o.cz, hold: 1 },
        { m: 'cultist', x: o.cx + 3, z: o.cz, hold: 1 },
        { m: 'ringer', x: o.cx - 2, z: o.cz + 2, hold: 1 },
      );
    }
  }
  // The porter who still keeps the stairs, as in the pixel version, and a chest that he guards.
  if (v > 8 && diff.tough !== undefined && L.depth === 1) {
    const o = m.end;
    for (const [k, a, b] of [
      ['doorward', 0, 0],
      ['skeleton', -2, 1],
      ['skeleton', 2, 1],
      ['skelarcher', 0, 2],
    ]) {
      const f = nearFree(m, o.cx + a, o.cz + b, 4);
      if (!f) return false;
      m.spawns.push({ m: k, x: f[0], z: f[1] });
      m.take(...f);
    }
    chest(o, 1, { locked: 0, trap: 0 });
  }
  if (v > 1 && !encounters(m, L, r, pop, deco, own)) return false;
  // The girl's belongings, one each on the first, third and fifth levels, and books everywhere.
  const letter = { 1: 'letter1', 3: 'letter2', 5: 'letter3' }[L.depth];
  if (letter) {
    const o = m.secret && L.depth === 1 ? mids[0] || m.secret : mids[0] || m.end;
    let p = null;
    for (let t = 0; t < 60 && !p; t++)
      p = deco('reliquary', r.i(o.x + 1, o.x + o.w - 2), r.i(o.z + 1, o.z + o.h - 2), { block: true, give: letter });
    if (!p) return false;
  }
  if (m.secret) {
    chest(m.secret, 2);
    chest(m.secret, 1);
  }
  if (m.vault) {
    chest(m.vault, 1);
    chest(m.vault, 1);
  }
  // Dress the rooms.
  if (own && isCave)
    for (const P of lines(m))
      for (const [x, z] of P) {
        const a = Math.floor(x),
          b = Math.floor(z);
        if (m.free(a, b) && !m.rooms.some(o => Math.hypot(o.cx - a, o.cz - b) < o.rad)) m.take(a, b);
      }
  for (const o of m.rooms) {
    if (L.gen === 'bell') break;
    if (!isCave) {
      const ws = r.shuffle(wallSpots(m, o));
      const used = [];
      const n = own ? Math.max(1, Math.round((o.w + o.h) / 9)) : Math.max(2, Math.round((o.w + o.h) / 7));
      if (own) ws.sort((a, b) => b.dx + b.dz - (a.dx + a.dz));
      for (const s of ws) {
        if (used.length >= n) break;
        if (used.every(u => Math.abs(u.x - s.x) + Math.abs(u.z - s.z) > 4)) {
          used.push(s);
          m.add(T === 'foundry' && r.chance(0.3) ? 'furnace' : 'torch', s.x + s.dx, s.z + s.dz, {
            rot: Math.atan2(s.dx, s.dz),
            block: false,
          });
          m.take(s.x + s.dx, s.z + s.dz);
        }
      }
      if (own) continue;
      if (o.w >= 9 && o.h >= 9 && o.type !== 'chapel' && o.type !== 'scene')
        for (const [x, z] of [
          [o.x + 2, o.z + 2],
          [o.x + o.w - 3, o.z + 2],
          [o.x + 2, o.z + o.h - 3],
          [o.x + o.w - 3, o.z + o.h - 3],
        ])
          deco('pillar', x, z);
      const area = o.w * o.h,
        kinds = {
          crypt: ['sarcophagus', 'sarcophagus', 'urn', 'barrel', 'candles', 'statue', 'rubble'],
          ossuary: ['bones', 'bones', 'skullpile', 'sarcophagus', 'urn', 'candles', 'bookshelf'],
          foundry: ['mould', 'crate', 'anvil', 'brazier', 'chains', 'barrel', 'rubble', 'bellsmall'],
        }[T];
      if (!['start', 'cell', 'graves', 'scene'].includes(o.type))
        for (let k = 0; k < area / 13; k++) {
          const kd = r.pick(kinds),
            wall = kd !== 'sarcophagus' && kd !== 'mould';
          let x, z;
          if (wall && r.chance(0.75)) {
            const e = r.i(0, 3);
            x = e === 0 ? o.x : e === 1 ? o.x + o.w - 1 : r.i(o.x, o.x + o.w - 1);
            z = e === 2 ? o.z : e === 3 ? o.z + o.h - 1 : r.i(o.z, o.z + o.h - 1);
          } else {
            x = r.i(o.x + 1, o.x + o.w - 2);
            z = r.i(o.z + 1, o.z + o.h - 2);
          }
          const c =
            kd === 'sarcophagus'
              ? [
                  [x, z],
                  [x, z + 1],
                ]
              : [[x, z]];
          if (
            c.every(
              ([a, b]) =>
                m.free(a, b) &&
                ![
                  [1, 0],
                  [-1, 0],
                  [0, 1],
                  [0, -1],
                ].some(([p, q]) => m.g(a + p, b + q) === DOOR),
            )
          ) {
            c.forEach(([a, b]) => m.take(a, b));
            m.add(kd, x, z, {
              cells: c,
              rot: kd === 'bookshelf' || kd === 'sarcophagus' ? 0 : r.f(0, 6.28),
              v: r.i(0, 9),
              undead: kd === 'sarcophagus' && r.chance(0.25) ? 1 : 0,
            });
            if (kd === 'sarcophagus') m.props.at(-1).z += 0.5;
          }
        }
    } else if (!own) {
      const f = nearFree(m, o.cx + r.i(-3, 3), o.cz + r.i(-3, 3));
      if (f) deco(o.type === 'start' || r.chance(0.55) ? 'brazier' : 'glowcap', ...f, { v: r.i(0, 9) });
      for (let k = 0; k < 6; k++)
        deco(
          r.pick(['stalagmite', 'rubble', 'barrel', 'crate', 'bones', 'glowcap', 'stalagmite']),
          r.i(o.x, o.x + o.w),
          r.i(o.z, o.z + o.h),
          { rot: r.f(0, 6.28), v: r.i(0, 9) },
        );
    }
  }
  if (own) furnish(m, r, { ossuary, cave: mine(0), deep: mine(1), foundry }[L.theme], v > 7 && lived);
  if (isCave) {
    for (const [x, z] of m.gal || []) if (r.chance(0.6) && !own) m.add('support', x, z, { block: false, rot: r.chance(0.5) ? 0 : 1.5708 });
    for (let k = 0; k < (own ? 80 : 130); k++) {
      const x = r.i(4, m.w - 5),
        z = r.i(4, m.h - 5);
      if (m.free(x, z) && m.g(x, z) === FLOOR) {
        let n = 0;
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) n += m.g(x + a, z + b) === ROCK;
        if (n >= 3 || r.chance(0.12))
          deco(
            r.pick(
              own
                ? ['stalagmite', 'stalagmite', 'rubble', 'glowcap']
                : ['stalagmite', 'stalagmite', 'rubble', 'glowcap', 'glowcap', 'bones', 'crate'],
            ),
            x,
            z,
            { rot: r.f(0, 6.28), v: r.i(0, 9) },
          );
      }
    }
  }
  if (own && isCave) {
    const D = bfs(m, ...m.start),
      cells = [];
    for (let i = 0; i < D.length; i++)
      if (
        D[i] > 6 &&
        m.c[i] === FLOOR &&
        !m.used.has(i) &&
        !m.rooms.some(o => Math.hypot(o.cx - (i % m.w), o.cz - ((i / m.w) | 0)) < o.rad)
      )
        cells.push([i % m.w, (i / m.w) | 0]);
    if (cells.length) scatterMine(m, r, deep, cells);
  }
  if (lore) {
    const mid = m.byD.filter(o => o !== m.end && o.type !== 'scene');
    (L.depth ? [0, 1, 2] : []).forEach(k => {
      const o = mid[(k * 3 + 1) % mid.length];
      for (let t = 0; t < 30; t++) if (deco('lectern', r.i(o.x + 1, o.x + o.w - 2), r.i(o.z + 1, o.z + o.h - 2), { lore: k })) break;
    });
    for (let k = 0; k < 6; k++)
      chest(
        r.pick(m.rooms.filter(o => o.type !== 'start' && o.type !== 'scene')),
        0,
        k === 5 && L.depth > 1 ? { mimic: 1, locked: 0, trap: 0 } : {},
      );
  }
  if (v > 11 && diff.tough !== undefined && ODD[L.depth]) {
    const [name, prop, n, more] = ODD[L.depth],
      o = m.rooms.filter(o => !o.type && o.w > 5 && o.h > 5).sort((a, b) => b.w * b.h - a.w * a.h)[0];
    if (!o) return false;
    m.odd = { x: o.x, z: o.z, w: o.w, h: o.h, n: name, ...more };
    o.type = 'odd';
    const open = (x, z) => m.free(x, z) && ![-1, 0, 1].some(a => [-1, 0, 1].some(b => m.g(x + a, z + b) === DOOR));
    const at =
      prop === 'bookshelf'
        ? wallSpots(m, o)
            .filter(s => s.dz === 1 || s.dx === 1)
            .map(s => [s.x + s.dx, s.z + s.dz, Math.atan2(s.dx, s.dz)])
        : Array.from({ length: 40 }, () => [r.i(o.x + 1, o.x + o.w - 2), r.i(o.z + 1, o.z + o.h - 2), 0]);
    let k = 0;
    for (const [x, z, rot] of r.shuffle(at))
      if (
        k < n &&
        open(x, z) &&
        !m.props.some(p => p.k === prop && Math.abs(p.x - x - 0.5) + Math.abs(p.z - z - 0.5) < (prop === 'mirror' ? 3 : 1))
      ) {
        m.add(prop, x, z, { rot, v: r.i(0, 9) });
        m.take(x, z);
        k++;
      }
    if (k < 2) return false;
  }
  // Validate: every NPC, interactive prop and the exit must be reachable from the start.
  const D = bfs(m, ...m.start);
  const reach = (x, z) => {
    const X = Math.floor(x),
      Z = Math.floor(z);
    for (let a = -2; a <= 2; a++)
      for (let b = -2; b <= 2; b++) if (Math.abs(a) + Math.abs(b) <= 2 && m.in(X + a, Z + b) && D[m.i(X + a, Z + b)] >= 0) return true;
    return false;
  };
  if (m.exit && D[m.i(...m.exit)] < 0) return false;
  if (
    !m.npcs.every(n => reach(n.x, n.z)) ||
    !m.props
      .filter(
        p =>
          ['chest', 'reliquary', 'lectern', 'lantern', 'ore', 'altar', 'wheel', 'sarcophagus'].includes(p.k) &&
          !p.deep &&
          (p.k !== 'sarcophagus' || p.scene || own),
      )
      .every(p => reach(p.x, p.z))
  )
    return false;
  if (
    own &&
    !m.props.every(
      p =>
        p.deep ||
        !['chest', 'reliquary', 'lectern', 'sarcophagus'].includes(p.k) ||
        (p.cells || [[Math.floor(p.x), Math.floor(p.z)]]).some(([x, z]) =>
          [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].some(([a, b]) => D[m.i(x + a, z + b)] >= 0),
        ),
    )
  )
    return false;
  if (own && !isCave)
    for (const o of m.rooms)
      for (let z = o.z; z < o.z + o.h; z++) for (let x = o.x; x < o.x + o.w; x++) if (m.walk(x, z) && D[m.i(x, z)] < 0) return false;
  // Wandering packs, kept away from the arrival point.
  const cells = [];
  for (let i = 0; i < D.length; i++)
    if (D[i] > 15 && m.c[i] !== DOOR && !m.used.has(i) && m.rooms[m.rm[i]]?.type !== 'scene') cells.push(i);
  let n = 0;
  const want = Math.round((L.count || 0) * (diff.more || 1));
  const centres = [];
  for (let t = 0; t < 900 && n < want; t++) {
    const c = r.pick(cells),
      x = c % m.w,
      z = (c / m.w) | 0;
    if (centres.some(q => Math.hypot(q[0] - x, q[1] - z) < 6)) continue;
    const rm = m.rm[c];
    if (rm >= 0 && ['cell', 'graves', 'end', 'odd'].includes(m.rooms[rm].type)) continue;
    if (isCave && Math.hypot(x - m.end.cx, z - m.end.cz) < 10) continue;
    centres.push([x, z]);
    const mixed = v > [8, 8, 8, 9, 9, 10][L.depth] && diff.tough !== undefined && COME[L.depth];
    const k = mixed ? null : r.weighted(L.table)[0],
      group = mixed ? band(r, L.depth) : Array(r.i(...L.packs[k])).fill(k);
    for (const k of group) {
      const f = nearFree(m, x + r.i(-2, 2), z + r.i(-2, 2), 3);
      if (f && D[m.i(...f)] > 0) {
        m.spawns.push({ m: k, x: f[0], z: f[1], pack: centres.length });
        m.take(...f);
        n++;
      }
    }
  }
  if (m.odd) {
    const { x, z, w, h, pack } = m.odd;
    for (const [i, k] of pack.entries()) {
      const f = nearFree(m, x + ((w * (1 + (i % 2) * 2)) >> 2), z + ((h * (1 + (i >> 1) * 2)) >> 2), 4);
      if (!f || !(D[m.i(...f)] > 0)) return false;
      m.spawns.push({ m: k, x: f[0], z: f[1], pack: 'odd', odd: 1, ...(k === 'copy' && { copy: i }) });
      m.take(...f);
    }
  }
  // Traps, in passages and in front of things worth having.
  for (let t = 0, k = 0; t < 400 && k < 4 + L.depth * 2 && L.depth < 6; t++) {
    const c = r.pick(cells),
      x = c % m.w,
      z = (c / m.w) | 0;
    if (m.free(x, z) && m.c[c] === FLOOR && !m.traps.some(q => Math.hypot(q.x - x, q.z - z) < 7)) {
      m.take(x, z);
      m.traps.push({
        x: x + 0.5,
        z: z + 0.5,
        type: r.pick(L.depth < 3 ? ['dart', 'spear', 'gas'] : ['dart', 'spear', 'gas', 'fire']),
        i: k++,
      });
    }
  }
  for (const s of m.spawns) {
    const f = m.walk(Math.floor(s.x), Math.floor(s.z)) ? [Math.floor(s.x), Math.floor(s.z)] : nearFree(m, Math.floor(s.x), Math.floor(s.z));
    if (!f) return false;
    s.x = f[0] + 0.5;
    s.z = f[1] + 0.5;
  }
  if (m.spawns.some(s => D[m.i(Math.floor(s.x), Math.floor(s.z))] < 0 && (s.unique || s.boss))) return false;
  m.spawns = m.spawns.filter(s => D[m.i(Math.floor(s.x), Math.floor(s.z))] >= 0);
  for (const s of m.npcs) {
    s.x += 0.5;
    s.z += 0.5;
  }
  return true;
}

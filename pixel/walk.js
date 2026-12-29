// Walking through the halls: a small first-person picture drawn point by point, and the party moving through it.
// The first half (dress, moving, seeing, the map) needs no screen. draw.js does touch the document when it is imported,
// so a test has to put a stand-in document in place before it loads this file.
import { g, W, canvas, clamp, rect, mid, panel, sprite, flame, tw, touch, ui, dot, fine, CR, GOLD, keyed } from './draw.js';
import { FINE, Model, ramp } from './model.js';
import { drawMap } from './map.js';
import { rng, GEAR, GW, GH, picOf } from './rules.js';
import { PAL, FLAME, FIRE } from './art.js';
import { finer } from './shade.js';
import { NOTES } from './story.js';
import { BEHIND, DEPTH, BODY, TIMES, endOf, facesOf, heapOf, liftAt, stateAt } from './chest.js';
import { emblem } from './icons.js';
import { airOn, drawMist, mist } from './mist.js';
import { motion, pulse, tick } from './motion.js';
import { OMENS } from './omens.js';
import { outfit, build } from './outfit.js';
import { WALLS, numbered, pieceAt, themeOf } from './themes.js';
import { STUFF, fitting } from './fittings.js';
import { GLOWS, OLD, hanging } from './hangings.js';
import { lives, townsman } from './townsfolk.js';
import { COATS, SHAPES, nobody, seen as vermin, stir } from './vermin.js';
import { tell } from './voice.js';
import { BLOCK, SURFACE, STEPS, isCistern, stepAt } from './cistern.js';

export const VW = W,
  VH = 227;
const FOC = 300,
  NEAR = 0.04,
  FAR = 24,
  EYE = 0.62,
  STEP = 0.24,
  RADIUS = 0.22,
  HALLTOP = 1.25,
  ROOMTOP = 2.1,
  DOORTOP = 1.05;
const TAU = Math.PI * 2,
  LT = 4; // LT: points of light along one side of a square
const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const hash = (x, y, n = 0) => {
  let t = (Math.imul(x + 71, 374761393) + Math.imul(y + 13, 668265263) + Math.imul(n + 5, 1274126177)) | 0;
  t = Math.imul(t ^ (t >>> 13), 1274126177);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
};

// ---------- what a level looks like, worked out from its plain data

/** Colours of each area: the light that is everywhere, the light of its torches. */
const MOOD = {
  undercroft: { amb: [0.24, 0.25, 0.43], lamp: [0.98, 0.58, 0.27], dusk: [0.5, 0.55, 0.9] },
  ossuary: { amb: [0.29, 0.37, 0.41], lamp: [0.95, 0.68, 0.34], dusk: [0.98, 0.58, 0.27] },
  foundry: { amb: [0.38, 0.28, 0.31], lamp: [1.15, 0.5, 0.17], dusk: [0.6, 0.8, 0.75] },
};
const VIOLET = [0.5, 0.2, 0.95],
  COLD = [0.25, 0.75, 0.7];
export const hasBell = room => !room.cleared && Object.values(room.floor?.props || {}).includes('bell');

/** The squares of a room where its enemies stand until somebody comes in. The fight may bring its own (see enterWalk). */
export function standing(room) {
  const F = room.floor,
    open = [],
    L = [];
  const away = (x, y) => Math.min(...room.doors.map(d => Math.hypot(d.x - room.x - x, d.y - room.y - y)), 99);
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++) if (!F.props[[x, y]]) open.push([x, y, hash(x, y, room.x * 7 + room.y), away(x, y)]);
  open.sort((a, b) => (b[3] > 4.5) - (a[3] > 4.5) || a[2] - b[2]);
  for (const k of room.pack || []) {
    const i = k === 'archer' ? open.findIndex(([x, y, , d]) => F.h[y][x] === 16 && d > 3) : -1,
      p = open.splice(Math.max(0, i), 1)[0];
    if (p) L.push([p[0], p[1]]);
  }
  return L;
}

/** Everything about a level that does not change while it is walked. */
export function dress(level) {
  const w = level.w,
    h = level.h,
    n = w * h,
    C = level.cells,
    at = (x, y) => C[y]?.[x] ?? '#',
    mood = MOOD[level.area] || MOOD.undercroft;
  const D = {
    level,
    w,
    h,
    mood,
    wall: new Uint8Array(n),
    block: new Uint8Array(n),
    mask: new Uint8Array(n).fill(15),
    floor: new Float32Array(n),
    ceil: new Float32Array(n),
    roomAt: new Int16Array(n).fill(-1),
    doorAt: new Int16Array(n).fill(-1),
    face: new Uint8Array(n * 4),
    ground: new Uint8Array(n),
    lamps: [],
    solids: [],
    chests: [],
    boards: [],
    kids: [],
    frames: [],
    doors: [],
    shapes: {},
    outfits: {},
    spots: [],
    torches: [],
    deep: new Uint8Array(n),
    pools: [],
    bones: [],
    rev: level.rev || 0,
    count: (level.things || []).length,
  };
  const id = (x, y) => y * w + x;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = at(x, y),
        i = id(x, y);
      D.wall[i] = D.block[i] = c === '#' ? 1 : 0;
      D.ceil[i] = c === 'r' ? ROOMTOP : c === '+' ? DOORTOP : HALLTOP;
      D.ground[i] = Math.floor(hash(x, y, 3) * 4);
      if (c === '.' && level.area === 'foundry' && hash(x, y, 4) < 0.05) {
        D.ground[i] = 4;
        D.lamps.push({ x: x + 0.5, y: y + 0.5, R: 2.6, kind: 'grate', ph: x * 3 });
      }
    }
  const hang = (x, y, into, more) => {
    const v = !into[0],
      i = id(x, y);
    D.doorAt[i] = D.doors.length;
    D.doors.push({ x, y, v, into, open: 0, ...more });
    D.lamps.push({ x: x + 0.5, y: y + 0.5, R: 3.4, door: D.doors.length - 1, kind: 'door', ph: 0 });
    for (const s of [0.02, 0.98])
      D.frames.push(
        v ? { ax: x, ay: y + s, bx: x + 1, by: y + s, tex: 'arch', i } : { ax: x + s, ay: y, bx: x + s, by: y + 1, tex: 'arch', i },
      );
  };
  // A hidden door is a door from the moment it has been found. It belongs to no room, and stays shut as long as it is locked.
  for (const t of level.things || [])
    if (t.k === 'secret' && t.found) hang(t.x, t.y, [t.x - t.out[0], t.y - t.out[1]], { room: -1, boss: false, thing: t });
  level.rooms.forEach((R, r) => {
    const own = outfit(level, R);
    if (own) D.outfits[r] = own;
    for (let y = 0; y < GH; y++)
      for (let x = 0; x < GW; x++) {
        const i = id(R.x + x, R.y + y);
        D.roomAt[i] = r;
        D.floor[i] = (((own || R.floor)?.h[y][x] || 0) / 8) * STEP;
        if (D.floor[i]) D.ground[i] = 5;
      }
    for (const d of R.doors) {
      if (D.doorAt[id(d.x, d.y)] >= 0) continue;
      hang(d.x, d.y, { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] }[d.side], { room: r, boss: R.kind === 'boss' || !!R.end });
    }
    if (isCistern(R)) flood(D, R, r);
    if (own) equip(D, R, own);
    else furnish(D, R, r);
  });
  place(D);
  torches(D);
  faces(D);
  return D;
}
const solid = (D, x, y, o) => {
  D.solids.push({ ...o, i: Math.floor(y) * D.w + Math.floor(x) });
};
const box = (D, x0, y0, x1, y1, z0, z1, tex, top = 'slab', more) =>
  solid(D, (x0 + x1) / 2, (y0 + y1) / 2, { k: 'box', x0, y0, x1, y1, z0, z1, tex, top, ...more });
const drum = (D, x, y, r, z0, z1, tex, top = 'slab') => solid(D, x, y, { k: 'drum', x, y, r, z0, z1, tex, top });
/** Somebody walking bumps into this. */
const shape = (D, x, y, s) => (D.shapes[y * D.w + x] ||= []).push(s);

/** The basin of the cistern, with what lies at the bottom of it, and the water. `z` is how high that stands, or null once it has run out. */
function flood(D, R, r) {
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++) {
      const s = stepAt(x, y),
        i = (R.y + y) * D.w + R.x + x;
      if (!s) continue;
      D.floor[i] = STEPS[s];
      D.ground[i] = 8;
      if (R.floor.props[[x, y]]) continue;
      for (let k = 0; k < 3; k++)
        if (hash(x, y, 70 + k) < 0.55)
          D.bones.push({
            x: R.x + x + 0.15 + hash(x, y, 73 + k) * 0.7,
            y: R.y + y + 0.15 + hash(x, y, 76 + k) * 0.7,
            z: STEPS[s],
            k: Math.floor(hash(x, y, 79 + k) * 4),
            i,
          });
    }
  const P = { R, r, z: R.flooded ? SURFACE : null, since: null, heed: 0, x0: R.x + 2, y0: R.y + 2, x1: R.x + GW - 2, y1: R.y + GH - 2 };
  D.pools.push(P);
  soak(D, P);
}
/** Marks the squares where the water is too deep to walk into. */
function soak(D, P) {
  for (let y = P.y0; y < P.y1; y++)
    for (let x = P.x0; x < P.x1; x++) D.deep[y * D.w + x] = P.z !== null && P.z - D.floor[y * D.w + x] > 0.12 ? 1 : 0;
}
/** How long the water takes to run out, and how long the party stands and watches it by itself, in milliseconds. */
const EBB = 6500,
  GAPE = 1900;
/** Where the wheel has been turned the water goes down before the eyes of the party. Whoever comes back later, or has just fought for it, finds it gone. */
function ebb(hooks) {
  for (const P of D.pools) {
    if (P.z === null || P.R.flooded) continue;
    if (P.since === null && P.R.pack?.length === 0 && D.roomAt[cellOf(D, me.x, me.y)] === P.r) {
      P.since = clock;
      hooks?.drain?.();
    }
    const k = P.since === null ? 1 : (clock - P.since) / EBB;
    P.z = k < 1 ? SURFACE + (STEPS[2] - SURFACE) * k : null;
    soak(D, P);
  }
}
const ebbing = () => D.pools.find(P => P.since !== null && P.z !== null);
/** Stands the things of a storeroom, a workshop or a place to sleep in a room. */
function equip(D, R, own) {
  for (const t of own.list) {
    const X = R.x + t.x,
      Y = R.y + t.y,
      [dx, dy] = t.d[0] || t.d[1] ? t.d : [0, -1],
      at = (a, d) => [X + 0.5 + dx * (0.5 - d) - dy * a, Y + 0.5 + dy * (0.5 - d) + dx * a],
      span = (a0, a1, d0, d1) => {
        const [p, q] = at(a0, d0),
          [s, u] = at(a1, d1);
        return { x0: Math.min(p, s), y0: Math.min(q, u), x1: Math.max(p, s), y1: Math.max(q, u) };
      },
      i = Y * D.w + X;
    const hit = build(
      t,
      (a0, a1, d0, d1, z0, z1, tex, top) => D.solids.push({ k: 'box', ...span(a0, a1, d0, d1), z0, z1, tex, top, i }),
      (a, d, r, z0, z1, tex, top) => {
        const [x, y] = at(a, d);
        D.solids.push({ k: 'drum', x, y, r, z0, z1, tex, top, i });
      },
    );
    shape(D, X, Y, span(...hit));
  }
}
function furnish(D, R, r) {
  const P = R.floor?.props || {},
    theme = themeOf(R.name),
    count = numbered(P);
  let lamp = null;
  for (const k in P) {
    const [a, b] = k.split(',').map(Number),
      X = R.x + a,
      Y = R.y + b,
      x = X + 0.5,
      y = Y + 0.5,
      z = D.floor[Y * D.w + X] + (isCistern(R) ? BLOCK : 0),
      p = P[k];
    if (p === 'wall') continue;
    const { sort, n } = count[k] || {},
      piece = theme && sort && fitting(sort, pieceAt(theme, sort, n), p === 'tomby');
    if (piece) {
      for (const q of piece)
        if (q.k === 'drum') drum(D, X + q.x, Y + q.y, q.r, z + q.z0, z + q.z1, q.tex, q.tex);
        else box(D, X + q.x0, Y + q.y0, X + q.x1, Y + q.y1, z + q.z0, z + q.z1, q.tex, q.tex);
      // Whoever walks bumps into the same squares as with a pillar or a tomb.
      if (sort === 'tall') shape(D, X, Y, { x, y, r: 0.4 });
      else {
        const w = p === 'tombx' ? 2 : 1,
          d = 3 - w,
          all = { x0: X + 0.05, y0: Y + 0.05, x1: X + w - 0.05, y1: Y + d - 0.05 };
        shape(D, X, Y, all);
        shape(D, X + w - 1, Y + d - 1, all);
      }
    } else if (p === 'pillar') {
      box(D, x - 0.37, y - 0.37, x + 0.37, y + 0.37, z, z + 0.13, 'slab');
      drum(D, x, y, 0.3, z + 0.13, z + 0.2, 'slab');
      drum(D, x, y, 0.24, z + 0.2, ROOMTOP - 0.28, 'shaft');
      drum(D, x, y, 0.31, ROOMTOP - 0.28, ROOMTOP - 0.2, 'slab');
      box(D, x - 0.4, y - 0.4, x + 0.4, y + 0.4, ROOMTOP - 0.2, ROOMTOP, 'slab');
      shape(D, X, Y, { x, y, r: 0.37 });
    } else if (p === 'tombx' || p === 'tomby') {
      const w = p === 'tombx' ? 2 : 1,
        d = 3 - w,
        i = { x: X, y: Y };
      box(D, X + 0.06, Y + 0.06, X + w - 0.06, Y + d - 0.06, z, z + 0.07, 'slab');
      box(D, X + 0.13, Y + 0.13, X + w - 0.13, Y + d - 0.13, z + 0.07, z + 0.4, 'tomb');
      box(D, X + 0.05, Y + 0.05, X + w - 0.05, Y + d - 0.05, z + 0.4, z + 0.5, 'slab', w > 1 ? 'lidx' : 'lidy');
      for (const s of [
        [i.x, i.y],
        [i.x + w - 1, i.y + d - 1],
      ])
        shape(D, s[0], s[1], { x0: X + 0.05, y0: Y + 0.05, x1: X + w - 0.05, y1: Y + d - 0.05 });
    } else if (p === 'barrel') {
      drum(D, x, y, 0.24, z, z + 0.13, 'barrel', 'lid');
      drum(D, x, y, 0.275, z + 0.13, z + 0.45, 'barrel', 'lid');
      drum(D, x, y, 0.24, z + 0.45, z + 0.58, 'barrel', 'lid');
      shape(D, X, Y, { x, y, r: 0.28 });
    } else if (p === 'bell') {
      box(D, x - 0.42, y - 0.42, x + 0.42, y + 0.42, z, z + 0.12, 'slab');
      for (const s of [-1, 1]) box(D, x + s * 0.36 - 0.05, y - 0.06, x + s * 0.36 + 0.05, y + 0.06, z + 0.12, z + 0.98, 'iron', 'iron');
      box(D, x - 0.46, y - 0.08, x + 0.46, y + 0.08, z + 0.98, z + 1.08, 'iron', 'iron');
      D.boards.push({ k: 'bell', x, y, z: z + 0.4, room: r, i: Y * D.w + X });
      lamp = { x, y, R: 9, kind: 'bell', room: r, ph: 0 };
      shape(D, X, Y, { x, y, r: 0.42 });
    } else if (p === 'candle' || p === 'glass') {
      // A fight does not change the room in the halls, so whether they burn is told by whether the room has been won.
      box(D, x - 0.3, y - 0.3, x + 0.3, y + 0.3, z, z + 0.1, 'slab');
      D.boards.push({ k: p, x, y, z: z + 0.1, room: r, i: Y * D.w + X });
      D.lamps.push({ x, y, R: 5, kind: p, room: r, ph: X + Y });
      shape(D, X, Y, { x, y, r: 0.32 });
    } else if (p.startsWith('bed')) {
      // Small beds, one or two to a square, with the head to the north or to the south: 'bedn' and 'beds' are one, 'bedsn' and 'bedss' are two.
      const s = p.endsWith('n') ? -1 : 1,
        two = p.length > 4,
        from = t => y + s * t,
        wide = (X0, X1, a, b, z0, z1, tex, top) =>
          box(D, X0, Math.min(from(a), from(b)), X1, Math.max(from(a), from(b)), z + z0, z + z1, tex, top);
      for (const m of two ? [-0.24, 0.24] : [0]) {
        const c = x + m,
          n = D.kids.length,
          wool = 'wool' + ((n * 3 + (n >> 2)) % 4);
        wide(c - 0.2, c + 0.2, -0.44, 0.4, 0.04, 0.17, 'board', 'board');
        wide(c - 0.2, c + 0.2, 0.4, 0.45, 0, 0.54, 'board', 'board');
        wide(c - 0.2, c + 0.2, -0.47, -0.43, 0, 0.2, 'board', 'board');
        wide(c - 0.17, c + 0.17, 0.15, 0.39, 0.17, 0.27, 'linen', 'linen');
        wide(c - 0.185, c + 0.185, -0.42, 0.13, 0.17, 0.27, wool, wool);
        wide(c - 0.185, c + 0.185, 0.07, 0.14, 0.17, 0.285, 'linen', 'linen');
        D.kids.push({ x: c, y: from(0.24), z: z + 0.25, i: Y * D.w + X, n });
      }
      shape(D, X, Y, { x0: x - (two ? 0.44 : 0.2), y0: y - 0.47, x1: x + (two ? 0.44 : 0.2), y1: y + 0.47 });
    } else if (p === 'chest') {
      // It looks towards the nearest door, where the party comes from, or towards the wheel that lets the water out.
      const looks = isCistern(R) ? (D.level.things || []).filter(t => t.event === 'cistern') : R.doors;
      const d = looks.map(d => [d.x + 0.5 - x, d.y + 0.5 - y]).sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0] || [0, 1],
        wide = Math.abs(d[0]) > Math.abs(d[1]);
      if (isCistern(R)) box(D, x - 0.38, y - 0.38, x + 0.38, y + 0.38, z - BLOCK, z, 'slab');
      crate(D, x, y, z, wide ? Math.sign(d[0]) : 0, wide ? 0 : Math.sign(d[1]) || 1, { room: r });
      shape(D, X, Y, { x, y, r: 0.32 });
    }
  }
  if (lamp) D.lamps.push(lamp);
}
/** A chest whose front looks along (dx, dy). `own` says whose it is: a thing in the halls, or a room. One that was open before the party came stays open. */
function crate(D, x, y, z, dx, dy, own) {
  const C = { x, y, z, dx, dy, ...own, i: Math.floor(y) * D.w + Math.floor(x), since: null };
  if (isOpen(D, C)) C.since = -1e9;
  D.chests.push(C);
  D.lamps.push({ x: x + dx * 0.12, y: y + dy * 0.12, R: 2.4, kind: 'chest', ph: 0, chest: C });
}
/** What lies in a chest. The chest of a vault has nothing of its own until its guards have fallen. */
const holds = (D, C) => C.thing || D.level.things?.find(t => t.k === 'chest' && t.room && t.room === D.level.rooms[C.room]?.id);
/** What came out of a chest, as { gold, potions, find, pic }. */
const gotOf = (D, C) => {
  const t = holds(D, C);
  return t ? t.got || { gold: t.gold ?? 20, potions: t.potions || 0, find: t.find } : { gold: 0, potions: 0 };
};
const isOpen = (D, C) => {
  const t = holds(D, C);
  return t ? !!t.used : !!D.level.rooms[C.room]?.cleared;
};

/** Things to find stand at the side of a hall, so that nobody is shut in by them. Stairs are cut into the wall. */
function place(D) {
  const { w, h, level } = D,
    wall = (x, y) => x < 0 || y < 0 || x >= w || y >= h || D.wall[y * w + x];
  const taken = new Set();
  for (const t of level.things || []) {
    const near = DIRS.filter(([a, b]) => wall(t.x + a, t.y + b)),
      inside = near.filter(([a, b]) => t.x + a >= 0 && t.y + b >= 0 && t.x + a < w && t.y + b < h);
    const i = t.y * w + t.x,
      cx = t.x + 0.5,
      cy = t.y + 0.5;
    let [a, b] = near[Math.floor(hash(t.x, t.y, 9) * near.length)] || [0, 0];
    // At the end of a hall a thing stands against the far wall and looks at whoever comes. Only a wire has to run between the two side walls.
    if (near.length === 3) {
      const [p, q] = DIRS.find(d => !near.includes(d));
      [a, b] = t.k === 'trap' ? [q, p] : [-p, -q];
    }
    const S = { t, x: cx, y: cy, i, dx: a, dy: b };
    // The chest of a vault is part of its room already.
    if (t.room || t.k === 'secret') {
      D.spots.push({ ...S, dx: 0, dy: 0, out: t.out ? t.out[1] * w + t.out[0] : i });
      continue;
    }
    if (t.k === 'up' || t.k === 'down') {
      // A wall with nothing behind it looks best, but any wall will do: `mask` lets nobody see through from the other side.
      const deep = inside.filter(([p, q]) => !taken.has((t.y + q) * w + t.x + p)).sort((p, q) => backed(q, t) - backed(p, t))[0];
      if (deep) {
        [a, b] = deep;
        Object.assign(S, { dx: a, dy: b });
        const X = t.x + a,
          Y = t.y + b,
          j = Y * w + X,
          up = t.k === 'up';
        taken.add(j);
        D.wall[j] = 0;
        D.mask[j] = a > 0 ? 1 : a < 0 ? 2 : b > 0 ? 4 : 8;
        D.ceil[j] = up ? ROOMTOP : HALLTOP;
        D.floor[j] = up ? 0 : -0.6;
        S.deep = j;
        for (let k = 0; k < 6; k++) {
          const p = k / 6,
            q = (k + 1) / 6,
            [x0, x1] = a > 0 ? [X + p, X + q] : a < 0 ? [X + 1 - q, X + 1 - p] : [X, X + 1];
          const [y0, y1] = b > 0 ? [Y + p, Y + q] : b < 0 ? [Y + 1 - q, Y + 1 - p] : [Y, Y + 1],
            z = up ? 0.17 * (k + 1) : -0.09 * (k + 1);
          box(D, x0, y0, x1, y1, z - 0.17, z, 'stair', 'slab', { i: j });
        }
        D.frames.push(
          a
            ? { ax: X + (a > 0 ? -0.01 : 1.01), ay: Y, bx: X + (a > 0 ? -0.01 : 1.01), by: Y + 1, tex: 'arch', i }
            : { ax: X, ay: Y + (b > 0 ? -0.01 : 1.01), bx: X + 1, by: Y + (b > 0 ? -0.01 : 1.01), tex: 'arch', i },
        );
        D.lamps.push({ x: X + 0.5 + a * 0.3, y: Y + 0.5 + b * 0.3, R: 4.2, kind: up ? 'up' : 'down', ph: 0 });
      } else {
        const up = t.k === 'up';
        if (up) for (let k = 0; k < 6; k++) box(D, cx - 0.3, cy - 0.3 + k * 0.1, cx + 0.3, cy - 0.2 + k * 0.1, 0, 0.2 * (k + 1), 'slab');
        else {
          box(D, cx - 0.32, cy - 0.32, cx + 0.32, cy + 0.32, 0, 0.05, 'slab', 'hollow');
        }
        shape(D, t.x, t.y, { x: cx, y: cy, r: 0.3 });
        D.lamps.push({ x: cx, y: cy, R: 3, kind: up ? 'up' : 'down', ph: 0 });
      }
    } else if (t.k === 'chest' || t.k === 'event' || t.k === 'lantern') {
      const far = t.k === 'chest' ? 0.5 - DEPTH - BEHIND : 0.34;
      S.x = cx + a * far;
      S.y = cy + b * far;
      shape(D, t.x, t.y, { x: S.x, y: S.y, r: t.k === 'chest' ? 0.13 : 0.11 });
      if (t.k === 'chest') crate(D, S.x, S.y, D.floor[i], a ? -a : 0, a ? 0 : -b || 1, { thing: t });
      if (t.k === 'lantern') {
        D.lamps.push({ x: S.x - a * 0.2, y: S.y - b * 0.2, R: 7.5, kind: 'lantern', ph: 2, own: t, spot: S });
        S.since = t.lit ? -1e9 : null;
        drum(D, S.x, S.y, 0.15, 0, 0.07, 'slab');
        drum(D, S.x, S.y, 0.075, 0.07, 0.36, 'slab');
        drum(D, S.x, S.y, 0.13, 0.36, 0.41, 'slab');
      }
      if (t.event === 'cistern' && isCistern(roomOver(level, t))) turnable(D, S);
      if (t.k === 'event') {
        D.lamps.push({ x: S.x - a * 0.15, y: S.y - b * 0.15, R: 3.6, kind: 'event', ph: 4, own: t });
        if (OMENS[t.event]?.table !== false) {
          const p = a ? 0.1 : 0.22,
            q = a ? 0.22 : 0.1;
          box(D, S.x - p, S.y - q, S.x + p, S.y + q, 0, 0.26, 'tomb');
          box(D, S.x - p - 0.03, S.y - q - 0.03, S.x + p + 0.03, S.y + q + 0.03, 0.26, 0.31, 'slab');
        }
      }
    } else if (t.k === 'note') writing(D, S, wall);
    // The wire runs from wall to wall, and at a bend from the inner corner to the outer one, so that nobody can walk round it.
    if (t.k === 'trap') {
      const [p, q] = near.length === 2 && near[0][0] !== -near[1][0] ? [near[0][0] + near[1][0], near[0][1] + near[1][1]] : [a, b || +!a],
        n = Math.hypot(p, q);
      S.wire = [p / n, q / n, n / 2];
    }
    D.spots.push(S);
  }
  /** How many sides of the wall square next to a thing touch nothing but wall. */
  function backed([a, b], t) {
    return DIRS.filter(([p, q]) => wall(t.x + a + p, t.y + b + q)).length;
  }
}

const roomOver = (level, t) => level.rooms.find(R => t.x >= R.x && t.y >= R.y && t.x < R.x + GW && t.y < R.y + GH);
/** The wheel of the cistern on its wall, and the three words that are carved over it. */
function turnable(D, S) {
  const { dx, dy, i } = S,
    cx = S.t.x + 0.5,
    cy = S.t.y + 0.5;
  S.on = 'wheel';
  // From left to right, as the party sees the wall.
  const frame = (from, to, off, tex, more) =>
    D.frames.push({
      ax: cx + dx * off - dy * from,
      ay: cy + dy * off + dx * from,
      bx: cx + dx * off - dy * to,
      by: cy + dy * off + dx * to,
      tex,
      i,
      ...more,
    });
  frame(-1, 0, 0.49, 'carved0', { top: ROOMTOP });
  frame(0, 1, 0.49, 'carved1', { top: ROOMTOP });
  frame(-0.5, 0.5, 0.41, 'wheel', { spin: 1 });
  const p = dx ? 0.05 : 0.045,
    q = dx ? 0.045 : 0.05,
    x = cx + dx * 0.45,
    y = cy + dy * 0.45;
  box(D, x - p, y - q, x + p, y + q, 0.57, 0.66, 'iron', 'iron');
}

/**
 * What there is to read stands at the height of the eyes. Lying on the floor, it would be below the picture from the place where it can be read.
 * A paper lies on a table with a candle. Words that somebody left on a pillar or a wall are on one.
 */
function writing(D, S, wall) {
  const { t, i } = S;
  let { dx: a, dy: b } = S,
    far = 0.34;
  S.on = NOTES[t.note]?.on || 'table';
  if (S.on === 'wall' && !a && !b) S.on = 'table';
  // Where four halls meet there is no wall to stand at, but there is a corner. The middle has to stay free.
  if (!a && !b) {
    [a, b] = [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ].find(([p, q]) => wall(t.x + p, t.y + q)) || [0, 0];
    far = 0.32;
  }
  S.x = t.x + 0.5 + a * far;
  S.y = t.y + 0.5 + b * far;
  D.lamps.push({ x: S.x - a * 0.15, y: S.y - b * 0.15, R: 3.2, kind: 'note', ph: 6, own: t });
  if (S.on === 'wall') {
    S.x = t.x + 0.5 + a * 0.45;
    S.y = t.y + 0.5 + b * 0.45;
    const X = t.x + 0.5 + a * 0.485,
      Y = t.y + 0.5 + b * 0.485,
      p = a ? 0 : 0.5,
      q = a ? 0.5 : 0;
    D.frames.push({ ax: X - p, ay: Y - q, bx: X + p, by: Y + q, tex: 'chalk', i });
    return;
  }
  if (a || b) shape(D, t.x, t.y, { x: S.x, y: S.y, r: 0.11 });
  if (S.on === 'pillar') {
    drum(D, S.x, S.y, 0.16, 0, 0.06, 'slab');
    drum(D, S.x, S.y, 0.13, 0.06, 0.6, 'scratched');
    return;
  }
  const p = a && b ? 0.13 : a ? 0.11 : 0.2,
    q = a && b ? 0.13 : a ? 0.2 : 0.11;
  S.side = p < q ? [0, 1] : [1, 0];
  for (const m of [-1, 1])
    for (const n of [-1, 1]) {
      const x = S.x + m * (p - 0.025),
        y = S.y + n * (q - 0.025);
      box(D, x - 0.02, y - 0.02, x + 0.02, y + 0.02, 0, 0.38, 'board', 'board');
    }
  box(D, S.x - p, S.y - q, S.x + p, S.y + q, 0.38, 0.42, 'board', 'board');
}

/** Torches in the halls stand far enough apart for the dark to lie between them. */
function torches(D) {
  const { w, h, level } = D,
    put = (x, y, dx, dy, kind = 'torch') => {
      if (D.wall[y * w + x]) return;
      const X = x + 0.5 + dx * 0.42,
        Y = y + 0.5 + dy * 0.42;
      D.torches.push({ x: X, y: Y, i: y * w + x, dx, dy, ph: hash(x, y, 8) * 9 });
      D.lamps.push({ x: X - dx * 0.12, y: Y - dy * 0.12, R: kind === 'room' ? 5.6 : 4.8, kind: 'torch', ph: hash(x, y, 8) * 9 });
    };
  level.rooms.forEach(R => {
    const clear = (x, y) => !R.doors.some(d => Math.hypot(d.x - x, d.y - y) < 1.6);
    for (const a of [1, 4, 8]) {
      if (clear(R.x + a, R.y - 1)) put(R.x + a, R.y, 0, -1, 'room');
      if (clear(R.x - 1, R.y + a)) put(R.x, R.y + a, -1, 0, 'room');
    }
    for (const a of [2, 7]) {
      if (clear(R.x + a, R.y + GH)) put(R.x + a, R.y + GH - 1, 0, 1, 'room');
      if (clear(R.x + GW, R.y + a)) put(R.x + GW - 1, R.y + a, 1, 0, 'room');
    }
  });
  // Nothing hangs on a hidden door, or finding it would move every torch.
  const L = [],
    busy = new Set((level.things || []).map(t => t.x + ',' + t.y)),
    sham = (D.sham = new Set((level.things || []).filter(t => t.k === 'secret').map(t => t.y * w + t.x)));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (level.cells[y][x] === '.' && !busy.has(x + ',' + y))
        for (const [k, [a, b]] of DIRS.entries()) {
          if (x + a >= 0 && y + b >= 0 && x + a < w && y + b < h && D.wall[(y + b) * w + x + a] && !sham.has((y + b) * w + x + a))
            L.push([hash(x, y, 20 + k), x, y, a, b]);
        }
  const hung = [];
  L.sort((p, q) => p[0] - q[0]);
  for (const [, x, y, a, b] of L)
    if (!hung.some(([p, q]) => Math.hypot(p - x, q - y) < 5.2)) {
      hung.push([x, y]);
      put(x, y, a, b);
    }
  // Ribs of stone across long, narrow halls.
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      if (level.cells[y][x] !== '.') continue;
      const O = DIRS.map(([a, b]) => level.cells[y + b][x + a] === '#');
      if (O[2] && O[3] && !O[1] && x % 3 === 0 && level.cells[y][x - 1] === '.')
        D.frames.push({ ax: x, ay: y, bx: x, by: y + 1, tex: 'rib', i: y * w + x });
      if (O[0] && O[1] && !O[3] && y % 3 === 0 && level.cells[y - 1][x] === '.')
        D.frames.push({ ax: x, ay: y, bx: x + 1, by: y, tex: 'rib', i: y * w + x });
    }
}

/** From this number on, the picture of a wall is one of WALLS in themes.js. */
const HUNG = 10;
/** Which picture each side of each wall shows. 0 to 2 are plain, 3 to 6 have something in them, 7 glows. */
function faces(D) {
  const { w, h, level } = D,
    lit = new Set(
      D.torches.map(
        t => Math.floor(t.y + t.dy * 0.5) * w + Math.floor(t.x + t.dx * 0.5) + '/' + DIRS.findIndex(d => d[0] === t.dx && d[1] === t.dy),
      ),
    );
  // Behind something to read the wall is plain: chalk does not hold on a hole, and a paper is hard to see in front of bones.
  for (const S of D.spots)
    if (S.on && (S.dx || S.dy))
      for (const n of S.on === 'wheel' ? [-1, 0, 1] : [0])
        lit.add((S.t.y + S.dy + S.dx * n) * w + S.t.x + S.dx - S.dy * n + '/' + DIRS.findIndex(d => d[0] === S.dx && d[1] === S.dy));
  const glow = [],
    hung = new Set(),
    shown = {},
    themes = level.rooms.map(R => themeOf(R.name));
  for (const r in D.outfits)
    for (const [x, y, d] of D.outfits[r].tools) hung.add([level.rooms[r].x + x, level.rooms[r].y + y, ...d].join());
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (D.wall[y * w + x])
        for (let k = 0; k < 4; k++) {
          const a = x - DIRS[k][0],
            b = y - DIRS[k][1],
            i = (y * w + x) * 4 + k,
            q = hash(x, y, 40 + k);
          if (a < 0 || b < 0 || a >= w || b >= h || D.wall[b * w + a]) continue;
          const c = level.cells[b][a],
            bare = lit.has(y * w + x + '/' + k) || c === '+' || c === '#' || D.sham.has(y * w + x);
          D.face[i] = q < 0.5 ? 0 : q < 0.8 ? 1 : 2;
          if (bare) continue;
          // No bones, hangings or burning furnaces where people stored things, worked or slept.
          if (D.outfits[D.roomAt[b * w + a]]) {
            if (hung.has([x, y, ...DIRS[k]].join())) D.face[i] = 9;
            continue;
          }
          const p = hash(x, y, 50 + k),
            own = themes[D.roomAt[b * w + a]];
          if (own) {
            // Each wall begins with another picture, and they take turns along it. Now and then the stone is left bare.
            const r = D.roomAt[b * w + a],
              n = (shown[r] = (shown[r] ?? -1) + 1);
            if (p < 0.25 && n >= own.wall.length) continue;
            const name = own.wall[n % own.wall.length],
              hot = GLOWS.includes(name);
            // More than three fires would make a room as bright as day.
            if (hot && glow.filter(q => q[2] === r).length > 2) continue;
            D.face[i] = OLD[level.area]?.[name] ?? HUNG + WALLS.indexOf(name);
            if (hot) {
              glow.push([x, y, r]);
              D.lamps.push({ x: a + 0.5 + DIRS[k][0] * 0.36, y: b + 0.5 + DIRS[k][1] * 0.36, R: 4.4, kind: 'furnace', ph: p * 40 });
            }
            continue;
          }
          if (level.area === 'foundry' && p < 0.2 && !glow.some(([s, t]) => Math.hypot(s - x, t - y) < 4.5)) {
            glow.push([x, y]);
            D.face[i] = 7;
            D.lamps.push({ x: a + 0.5 + DIRS[k][0] * 0.36, y: b + 0.5 + DIRS[k][1] * 0.36, R: 4.4, kind: 'furnace', ph: p * 40 });
          } else if (p > (c === 'r' ? 0.6 : 0.74)) D.face[i] = 3 + Math.floor(hash(x, y, 60 + k) * 4);
        }
  // Behind a stair going down there is only the dark.
  for (const S of D.spots)
    if (S.deep !== undefined && S.t.k === 'down') {
      const x = (S.deep % w) + S.dx,
        y = Math.floor(S.deep / w) + S.dy;
      if (x >= 0 && y >= 0 && x < w && y < h) D.face[(y * w + x) * 4 + DIRS.findIndex(d => d[0] === S.dx && d[1] === S.dy)] = 8;
    }
}

// ---------- walking

let D = null,
  me = { x: 1.5, y: 1.5, a: 0, z: 0, vx: 0, vy: 0, va: 0, bob: 0, tilt: 0, gaze: 0, up: 0, vu: 0, lean: 0 },
  watch = null,
  clock = 0,
  held = {},
  wantUse = false,
  path = null,
  stuck = 0;
let near = null,
  inRoom = -1,
  field = null,
  fieldKey = '',
  lastLook = -1,
  showMap = false,
  foot = 0,
  touching = {},
  lairs = new Map(),
  lairsOf = standing,
  thief = false,
  kindles = false,
  square = -1;

/** A party that was saved where shelves stand now is put on the nearest free square. */
function makeWay() {
  const c = cellOf(D, me.x, me.y),
    own = D.outfits[D.roomAt[c]];
  if (!own) return;
  const R = D.level.rooms[D.roomAt[c]],
    away = ([x, y]) => Math.hypot(R.x + x + 0.5 - me.x, R.y + y + 0.5 - me.y);
  if (!own.props[[Math.floor(me.x) - R.x, Math.floor(me.y) - R.y]]) return;
  const L = [];
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (!own.props[[x, y]]) L.push([x, y]);
  const [x, y] = L.sort((p, q) => away(p) - away(q))[0];
  me.x = R.x + x + 0.5;
  me.y = R.y + y + 0.5;
}
/**
 * Starts walking in a level. `pos` is a place given by walkPos earlier, or nothing for the start of the level.
 * `o.lairs(room, door)` may give the squares where the enemies of a room stand when the party comes by that door, as [[x, y], ...] in the
 * order of its pack. It must give the same answer every time, and should be what the fight will use. `o.thief` says whether somebody can work on a trap.
 */
export function enterWalk(level, pos, o = {}) {
  if (D?.level !== level) {
    mist.tired = false;
    slow = seenFrames = 0;
  }
  if (D?.level !== level || D.count !== (level.things || []).length || D.rev !== (level.rev || 0)) D = dress(level);
  thief = !!o.thief;
  kindles = !!o.kindles;
  square = -1;
  const p = pos || level.start;
  Object.assign(me, { x: p.x, y: p.y, a: p.a || 0, vx: 0, vy: 0, va: 0, bob: 0, tilt: 0, gaze: 0, up: 0, vu: 0, lean: 0 });
  watch = null;
  // Whole numbers mean a square, and people stand in the middle of squares.
  if (Number.isInteger(me.x) && Number.isInteger(me.y)) {
    me.x += 0.5;
    me.y += 0.5;
  }
  makeWay();
  me.z = groundAt(D, me.x, me.y);
  inRoom = D.roomAt[cellOf(D, me.x, me.y)] ?? -1;
  field = null;
  lastLook = -1;
  near = null;
  lairsOf = o.lairs || standing;
  lairs = new Map();
  nobody();
  if (!D.pools.some(P => P.r === inRoom && !P.R.pack?.length)) ebb();
  for (const s of D.spots) {
    const q = Math.hypot(s.x - me.x, s.y - me.y);
    touching[s.t.id] = s.wire ? reached(s, q) : q < 1;
  }
  walkStop();
  level.seen ||= {};
  look();
}
/** Lets go of every key, as when another screen covers this one. */
export function walkStop() {
  aim = null;
  held = {};
  wantUse = false;
  path = null;
  drag = null;
  pads.clear();
  Object.assign(me, { vx: 0, vy: 0, va: 0 });
}
/** The room that the party stands in, or undefined in the halls. */
export const roomNow = () => D?.level.rooms[inRoom];
/** Whether the party is looking into a chest. */
export const peering = () => !!watch;
export const walkPos = () => ({ x: Math.round(me.x * 100) / 100, y: Math.round(me.y * 100) / 100, a: Math.round(me.a * 1000) / 1000 });
/** The place in the hall outside a door, looking away from it, for a party that is turned back, or with `facing` towards it. */
export function outside(level, door, facing) {
  const [a, b] = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }[door.side];
  return { x: door.x + a + 0.5, y: door.y + b + 0.5, a: facing ? Math.atan2(-b, -a) : Math.atan2(b, a) };
}
const cellOf = (D, x, y) => Math.floor(y) * D.w + Math.floor(x),
  groundAt = (D, x, y) => D.floor[cellOf(D, x, y)] || 0;

/** What a step is heard on, for `SFX.step`. The basin of the cistern stays wet after the water has run out. */
export const underfoot = (D, x, y) => ({ 4: 'grate', 8: 'wet' })[D.ground[cellOf(D, x, y)]] || 'stone';
/** A jump: how fast it leaves the ground, and what pulls it back. It rises about .3, which keeps the eyes below the top of a doorway. */
const LEAP = 2.5,
  FALL = 10;
/** How far the party is off the ground. */
export const walkUp = () => me.up;

/** Moves a round body of the party's size and slides it along whatever is in the way. Returns the new place. */
export function slide(D, x, y, dx, dy) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.08));
  for (let s = 0; s < n; s++) {
    const foot = groundAt(D, x, y);
    x += dx / n;
    y += dy / n;
    for (let turn = 0; turn < 2; turn++) {
      const cx = Math.floor(x),
        cy = Math.floor(y),
        L = [];
      for (let j = cy - 1; j <= cy + 1; j++)
        for (let i = cx - 1; i <= cx + 1; i++) {
          const c = j * D.w + i,
            door = D.doors[D.doorAt[c]];
          if (
            i < 0 ||
            j < 0 ||
            i >= D.w ||
            j >= D.h ||
            D.block[c] ||
            D.deep[c] ||
            D.floor[c] > foot + STEP * 1.3 ||
            (door && door.open < 0.6)
          )
            L.push({ x0: i, y0: j, x1: i + 1, y1: j + 1 });
          else if (D.shapes[c]) L.push(...D.shapes[c]);
        }
      // The nearest first: the flat side of a wall settles the matter before the edge of the next square can catch.
      const gap = q => (q.r ? Math.hypot(x - q.x, y - q.y) - q.r : Math.hypot(x - clamp(x, q.x0, q.x1), y - clamp(y, q.y0, q.y1)));
      L.sort((a, b) => gap(a) - gap(b));
      for (const q of L) {
        const px = q.r ? q.x : clamp(x, q.x0, q.x1),
          py = q.r ? q.y : clamp(y, q.y0, q.y1),
          r = RADIUS + (q.r || 0),
          d = Math.hypot(x - px, y - py);
        if (d < r && d > 1e-6) {
          x = px + ((x - px) / d) * r;
          y = py + ((y - py) / d) * r;
        }
      }
    }
  }
  return [x, y];
}

/** Whether a door is locked. */
const shut = d => !!d?.thing && !d.thing.used;
/** The room with enemies behind a door that the party has not opened yet, or undefined. From inside the room its doors open by themselves, or nobody could get out. */
const guarded = d =>
  D.level.rooms.find((R, i) => i !== inRoom && R.pack?.length && !R.cleared && R.doors.some(e => e.x === d.x && e.y === d.y));
/** The way from square to square, or null. Doors count as open, since they open for whoever walks up to them. */
export function route(D, x, y, X, Y) {
  const s = Math.floor(y) * D.w + Math.floor(x),
    e = Math.floor(Y) * D.w + Math.floor(X),
    from = new Map([[s, -1]]),
    q = [s];
  // Small things at the side of a square can be passed. One in the middle has to be walked round, unless it is where the party is going.
  const free = c =>
    !D.block[c] &&
    !D.deep[c] &&
    !shut(D.doors[D.doorAt[c]]) &&
    !(D.shapes[c] || []).some(p => !p.r || p.r > 0.2 || (c !== e && Math.hypot((p.x % 1) - 0.5, (p.y % 1) - 0.5) < 0.2));
  for (let k = 0; k < q.length && !from.has(e); k++)
    for (const [a, b] of DIRS) {
      const c = q[k],
        i = (c % D.w) + a,
        j = Math.floor(c / D.w) + b,
        n = j * D.w + i;
      if (i < 0 || j < 0 || i >= D.w || j >= D.h || from.has(n) || !free(n) || D.floor[n] > D.floor[c] + STEP * 1.3) continue;
      from.set(n, c);
      q.push(n);
    }
  if (!from.has(e)) return null;
  const L = [];
  for (let c = e; c !== s; c = from.get(c)) L.unshift([(c % D.w) + 0.5, Math.floor(c / D.w) + 0.5]);
  return L;
}

/** Steps from every square to the nearest bell that still rings. */
function bells() {
  const key = D.level.rooms.map(r => +!!r.cleared).join('');
  if (field && key === fieldKey) return field;
  fieldKey = key;
  field = new Float32Array(D.w * D.h).fill(1e9);
  const q = [];
  for (const R of D.level.rooms)
    if (hasBell(R))
      for (const k in R.floor.props)
        if (R.floor.props[k] === 'bell') {
          const [a, b] = k.split(',').map(Number),
            c = (R.y + b) * D.w + R.x + a;
          field[c] = 0;
          q.push(c);
        }
  for (let k = 0; k < q.length; k++)
    for (const [a, b] of DIRS) {
      const x = (q[k] % D.w) + a,
        y = Math.floor(q[k] / D.w) + b,
        n = y * D.w + x;
      if (x >= 0 && y >= 0 && x < D.w && y < D.h && !D.block[n] && field[n] > 1e8) {
        field[n] = field[q[k]] + 1;
        q.push(n);
      }
    }
  return field;
}
/** How near the bell is on foot, from 0 (far away, or silent) to 1. */
export const bellNear = () => {
  if (!D) return 0;
  const d = bells()[cellOf(D, me.x, me.y)];
  return d > 1e8 ? 0 : clamp(1 - d / 44, 0, 1) ** 1.4;
};
/** Which side the way to the bell lies on: -1 left, 0 ahead or behind, 1 right. */
export function bellSide() {
  if (!D) return 0;
  const F = bells();
  let c = cellOf(D, me.x, me.y);
  if (F[c] > 1e8) return 0;
  for (let k = 0; k < 4; k++)
    for (const [a, b] of DIRS) {
      const n = c + b * D.w + a;
      if (F[n] < F[c]) {
        c = n;
        break;
      }
    }
  const x = (c % D.w) + 0.5 - me.x,
    y = Math.floor(c / D.w) + 0.5 - me.y,
    d = Math.hypot(x, y) || 1;
  return (Math.cos(me.a) * y - Math.sin(me.a) * x) / d;
}

/** The last level of the abbey, where the ninth bell hangs. */
const LAST = 6;
/** The way to the bell from where the party stands, through the halls, as [x, y, how near]. */
function toBell() {
  const F = bells();
  let c = cellOf(D, me.x, me.y);
  for (let k = 0; k < 4; k++)
    for (const [a, b] of DIRS) {
      const n = c + b * D.w + a;
      if (F[n] < F[c]) {
        c = n;
        break;
      }
    }
  const x = (c % D.w) + 0.5 - me.x,
    y = Math.floor(c / D.w) + 0.5 - me.y,
    d = Math.hypot(x, y) || 1;
  return [x / d, y / d, bellNear()];
}

/** Marks what can be seen from here on the map. Walls are not kept, because the map can work them out. */
function look() {
  const S = D.level.seen,
    x = Math.floor(me.x),
    y = Math.floor(me.y),
    mark = (i, j) => {
      if ((D.level.cells[j]?.[i] ?? '#') !== '#') S[i + ',' + j] = 1;
    };
  for (let j = -1; j < 2; j++)
    for (let i = -1; i < 2; i++) if (D.roomAt[(y + j) * D.w + x + i] === D.roomAt[y * D.w + x]) mark(x + i, y + j);
  for (let k = -24; k <= 24; k++) {
    const a = me.a + k * 0.03,
      dx = Math.cos(a) * 0.24,
      dy = Math.sin(a) * 0.24;
    let px = me.x,
      py = me.y;
    // Sixteen squares ahead. A chest at the end of a long hall is plain to see from there, and further off the lines of sight stand too far apart.
    for (let s = 0; s < 67; s++) {
      px += dx;
      py += dy;
      const c = cellOf(D, px, py);
      if (px < 0 || py < 0 || px >= D.w || py >= D.h || D.block[c]) break;
      mark(Math.floor(px), Math.floor(py));
      const o = D.doors[D.doorAt[c]];
      if (o && o.open < 0.5) break;
    }
  }
}

const WORDS = {
  up: 'Go up the stairs',
  down: 'Go down the stairs',
  chest: 'Open the chest',
  event: 'Look closer',
  lantern: 'Look at the lantern',
  trap: 'Look at the trap',
  secret: 'Look at the lock',
};
/** What a thing does by itself when somebody comes near. Anything else waits for F. */
const REACH = { note: 0.55, event: 0.72, trap: 0.75 };
/** Whether the party is at a thing, `q` away from it. A trap goes off at its wire and not before, and not under somebody who is in the air. */
const reached = (S, q) => q < REACH[S.t.k] && (!S.wire || (!me.up && Math.abs((me.y - S.y) * S.wire[0] - (me.x - S.x) * S.wire[1]) < WIRE));
const WIRE = 0.15;
/** How many squares ahead a thief looks for a wire, how far from a hidden door the wall is felt along, and how close the party has to be to a wire that nobody has found to see it. */
const AHEAD = 4,
  BESIDE = 1,
  FAINT = 3.4;
/** Hidden things within reach of the thief's eyes, along the halls and not through walls or doors. A wire underfoot is too close to be told about. */
function ahead() {
  const at = new Map([[cellOf(D, me.x, me.y), 0]]);
  for (const [c, n] of at)
    if (n < AHEAD)
      for (const [a, b] of DIRS) {
        const k = c + b * D.w + a;
        if (!at.has(k) && !D.block[k] && D.doorAt[k] < 0) at.set(k, n + 1);
      }
  return D.spots
    .filter(
      S =>
        S.t.hidden &&
        !S.t.found &&
        !S.t.used &&
        at.get(S.out ?? S.i) <= (S.t.k === 'secret' ? BESIDE : AHEAD) &&
        !(S.wire && Math.hypot(S.x - me.x, S.y - me.y) < 0.9),
    )
    .map(S => S.t);
}

/** `dt` is in milliseconds. `hooks`: room(room, door), thing(thing, byHand), and if wanted stop(room, door), which is told when the party stands before the closed door of a
 *  room with enemies and without which such a door opens like any other, step(floor), door(door), drip(), toll(near, side), and search(things), which is
 *  asked once on every new square with something hidden ahead, and returns whether it was found. */
export function updateWalk(dt, hooks = {}) {
  if (!D) return;
  const s = Math.min(dt, 60) / 1000,
    was = clock;
  clock += s * 1000;
  const H = held,
    P = Object.fromEntries([...pads.values()].map(k => [k, 1]));
  let f = (H.f || P.f ? 1 : 0) - (H.b || P.b ? 1 : 0),
    r = (H.r ? 1 : 0) - (H.l ? 1 : 0),
    t = (H.tr || P.tr ? 1 : 0) - (H.tl || P.tl ? 1 : 0),
    pace = H.run ? 4.5 : 2.7;
  lids(hooks);
  // Nobody walks off before the lid is up. After that the first step ends the look into the chest.
  if (watch && clock - watch.since < TIMES.lid[1]) f = r = t = 0;
  else if (watch && (f || r || t || path || drag || clock - watch.since > endOf(gotOf(D, watch)))) watch = null;
  if (f || r || t) path = null;
  ebb(hooks);
  if (f || r || t || path || drag) for (const P of D.pools) P.heed = 1;
  if (path) [f, t] = follow();
  const m = Math.hypot(f, r) || 1,
    ca = Math.cos(me.a),
    sa = Math.sin(me.a),
    k = 1 - Math.exp(-s * 11);
  me.vx += (((ca * f - sa * r) / m) * pace * (f < 0 ? 0.75 : 1) - me.vx) * k;
  me.vy += (((sa * f + ca * r) / m) * pace * (f < 0 ? 0.75 : 1) - me.vy) * k;
  me.va += (t * (H.run ? 3.4 : 2.7) - me.va) * (1 - Math.exp(-s * 16));
  me.a = (((me.a + me.va * s) % TAU) + TAU) % TAU;
  if (f || r) me.tilt *= Math.exp(-s * 3);
  const by = attend(s),
    [x, y] = slide(D, me.x, me.y, me.vx * s + by[0], me.vy * s + by[1]),
    gone = Math.hypot(x - me.x, y - me.y);
  if (path) {
    stuck = gone < s * 0.4 && f ? stuck + s : 0;
    if (stuck > 0.7) path = null;
  }
  me.x = x;
  me.y = y;
  me.z += (groundAt(D, x, y) - me.z) * (1 - Math.exp(-s * 12));
  if (me.up > 0 || me.vu > 0) {
    me.vu -= FALL * s;
    me.up += me.vu * s;
    if (me.up <= 0) {
      me.up = me.vu = 0;
      foot = 0;
      hooks.step?.(underfoot(D, x, y));
    }
  } else {
    me.bob += gone;
    foot += gone;
  }
  me.sway = (me.sway || 0) + ((gone > s * 0.5 && motion.on ? 1 : 0) - (me.sway || 0)) * (1 - Math.exp(-s * 8));
  if (foot > 0.78) {
    foot = 0;
    hooks.step?.(underfoot(D, x, y));
  }
  let stop = null;
  for (const d of D.doors) {
    const a = d.x + 0.5 - x,
      b = d.y + 0.5 - y,
      q = Math.hypot(a, b),
      ahead = (a * ca + b * sa) / (q || 1),
      before = d.want,
      R = hooks.stop && guarded(d);
    // Close to the leaf, in front of it and turned to it: whoever walks past along the wall is not stopped.
    if (R) {
      const n = a * d.into[0] + b * d.into[1],
        side = Math.abs(a * d.into[1] - b * d.into[0]);
      if (Math.abs(n) < 0.8 && side < 0.55 && (ca * d.into[0] + sa * d.into[1]) * Math.sign(n) > 0.5)
        stop = [R, R.doors.find(e => e.x === d.x && e.y === d.y)];
    }
    d.want = !shut(d) && !R && (q < 0.95 || (q < 1.7 && ahead > 0.6) || (before && q < 2.2));
    if (d.want && !before) hooks.door?.(d);
    d.open = clamp(d.open + (d.want ? s * 2.4 : -s * 1.6), 0, 1);
  }
  if (stop) {
    walkStop();
    hooks.stop(...stop);
    return;
  }
  if (clock - lastLook > 90) {
    lastLook = clock;
    look();
  }
  // A room with somebody in it: the fight starts as the party steps over the threshold.
  const c = D.roomAt[cellOf(D, x, y)] ?? -1;
  if (c !== inRoom) {
    inRoom = c;
    const R = D.level.rooms[c];
    if (R) {
      for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) D.level.seen[R.x + i + ',' + (R.y + j)] = 1;
      if (R.pack?.length && !R.cleared) {
        const door = [...R.doors].sort((p, q) => Math.hypot(p.x + 0.5 - x, p.y + 0.5 - y) - Math.hypot(q.x + 0.5 - x, q.y + 0.5 - y))[0];
        walkStop();
        hooks.room?.(R, door);
        return;
      }
    }
  }
  const now = cellOf(D, x, y);
  if (now !== square && !me.up) {
    square = now;
    const L = hooks.search ? ahead() : [];
    if (L.length && hooks.search(L)) {
      walkStop();
      return;
    }
  }
  near = null;
  let best = 1.35;
  for (const S of D.spots) {
    const T = S.t,
      q = Math.hypot(S.x - x, S.y - y);
    if (T.used && T.k !== 'up' && T.k !== 'down') continue;
    if (S.wire ? !reached(S, q) : q > 1.1) touching[T.id] = false;
    const o = D.roomAt[S.i] === c || c < 0;
    if (REACH[T.k] && reached(S, q) && !touching[T.id] && o && !(path && T.found)) {
      touching[T.id] = true;
      walkStop();
      hooks.thing?.(T);
      return;
    }
    if ((!T.hidden || (T.found && (T.k !== 'trap' || thief))) && q < (T.room ? 1.6 : best) && o) {
      const a = ((S.x + S.dx * 0.4 - x) * ca + (S.y + S.dy * 0.4 - y) * sa) / (q || 1);
      if (a > 0.25 || q < 0.5) {
        best = q;
        near = S;
      }
    }
  }
  // The way to something can end with the back to it.
  if (f || r || t) aim = path ? aim : null;
  if (wantUse && !path && aim && near !== aim && Math.hypot(aim.x - x, aim.y - y) < 1.6) {
    const off = Math.atan2(aim.y - y, aim.x - x) - me.a,
      n = Math.atan2(Math.sin(off), Math.cos(off));
    if (Math.abs(n) > 0.15) {
      me.a = (((me.a + clamp(n, -6 * s, 6 * s)) % TAU) + TAU) % TAU;
      return;
    }
  }
  if (wantUse && !path) {
    wantUse = false;
    aim = null;
    if (near) {
      const T = near.t;
      touching[T.id] = true;
      walkStop();
      hooks.thing?.(T, true);
      lids(hooks);
      return;
    }
  }
  if (clock % TOLL < was % TOLL && bellNear() > 0) hooks.toll?.(bellNear(), bellSide());
  haunt(s, hooks);
}
/** Chests that have been opened since the last look begin to open. If the party stands at one, it watches. */
function lids(hooks) {
  for (const C of D.chests) {
    if (C.since === null) {
      if (!isOpen(D, C)) continue;
      C.since = clock;
      const q = Math.hypot(C.x - me.x, C.y - me.y);
      if (q < 6) hooks.lid?.();
      if (q < 2) watch = C;
    }
    const got = gotOf(D, C),
      rung = (C.rung ||= {});
    for (const [k, at, is] of [
      ['gold', TIMES.loot, got.gold],
      ['potion', TIMES.potion, got.potions],
      ['find', TIMES.find, got.find],
    ])
      if (is && !rung[k] && clock - C.since > at[0]) {
        rung[k] = 1;
        if (watch === C) hooks.loot?.(k);
      }
  }
}
/** Whether the party is looking at what comes out of a chest. What it was is said afterwards. */
export const lidMoving = () => !!watch && clock - watch.since < endOf(gotOf(D, watch));
/** One moment of standing at a chest that opens: the party steps in front of it, turns to it and looks down into it. Returns the step. */
function attend(s) {
  const C = watch,
    k = 1 - Math.exp(-s * 6);
  // Where a chest stands on a block, whoever looks into it steps up to it.
  me.lean += ((C ? Math.max(0, C.z - me.z) : 0) - me.lean) * k;
  if (!C) {
    const P = ebbing();
    // Whoever has turned the wheel looks round to see what it does.
    if (P && !P.heed && clock - P.since < GAPE) {
      const off = Math.atan2((P.y0 + P.y1) / 2 - me.y, (P.x0 + P.x1) / 2 - me.x) - me.a;
      me.a = (((me.a + Math.atan2(Math.sin(off), Math.cos(off)) * (1 - Math.exp(-s * 4))) % TAU) + TAU) % TAU;
      me.gaze += (-26 - me.gaze) * k;
    } else me.gaze *= Math.exp(-s * (P ? 1.5 : 5));
    return [0, 0];
  }
  // Across a narrow hall there is no room to stand back, so the party stands a little to the side.
  const tight = !!D.block[cellOf(D, C.x + C.dx * 0.95, C.y + C.dy * 0.95)],
    p = tight ? 0.5 : 0.85,
    side = (me.x - C.x) * C.dy - (me.y - C.y) * C.dx < 0 ? -1 : 1,
    q = tight ? side * 0.5 : 0;
  // Nobody looks into a chest from behind. Whoever has opened it from there walks round it.
  const from = Math.atan2(me.y - C.y, me.x - C.x),
    turn = Math.atan2(C.dy, C.dx) - from,
    left = Math.atan2(Math.sin(turn), Math.cos(turn)),
    round = !tight && C.room !== undefined && Math.abs(left) > 0.7,
    way = from + Math.sign(left) * 0.6;
  const X = (round ? C.x + Math.cos(way) * p : C.x + C.dx * p + C.dy * q) - me.x,
    Y = (round ? C.y + Math.sin(way) * p : C.y + C.dy * p - C.dx * q) - me.y,
    n = Math.hypot(X, Y) || 1,
    step = Math.min(n * k, 2.2 * s);
  const off = Math.atan2(C.y - me.y, C.x - me.x) - me.a;
  me.a = (((me.a + Math.atan2(Math.sin(off), Math.cos(off)) * (round ? 1 - Math.exp(-s * 14) : k)) % TAU) + TAU) % TAU;
  me.tilt *= 1 - k;
  const down = ((me.z + me.lean + EYE - C.z - BODY - 0.06) / Math.max(0.45, Math.hypot(C.x - me.x, C.y - me.y))) * FOC;
  me.gaze += (clamp(4 - down, -190, 0) - me.gaze) * k;
  return [(X / n) * step, (Y / n) * step];
}
/** One moment of walking towards the place that was tapped. */
function follow() {
  if (Math.hypot(path[0][0] - me.x, path[0][1] - me.y) < (path.length > 1 ? 0.3 : 0.12)) {
    path.shift();
    if (!path.length) {
      path = null;
      return [0, 0];
    }
  }
  // Somebody who is sent along by a click steps over every wire that has been found, and is seen to jump.
  if (
    !me.up &&
    D.spots.some(
      S =>
        S.wire &&
        S.t.found &&
        !S.t.used &&
        Math.hypot(S.x - me.x, S.y - me.y) < 0.6 &&
        (S.x - me.x) * Math.cos(me.a) + (S.y - me.y) * Math.sin(me.a) > 0.2,
    )
  )
    me.vu = LEAP;
  const [X, Y] = path[0],
    off = Math.atan2(Math.sin(Math.atan2(Y - me.y, X - me.x) - me.a), Math.cos(Math.atan2(Y - me.y, X - me.x) - me.a));
  return [Math.abs(off) < 0.5 ? 1 : Math.abs(off) < 1 ? 0.3 : 0, clamp(off * 3, -1, 1)];
}

const KEYS = {
  KeyW: 'f',
  ArrowUp: 'f',
  KeyS: 'b',
  ArrowDown: 'b',
  KeyA: 'tl',
  KeyD: 'tr',
  ArrowLeft: 'tl',
  ArrowRight: 'tr',
  KeyQ: 'l',
  KeyE: 'r',
  ShiftLeft: 'run',
  ShiftRight: 'run',
  KeyF: 'use',
  Enter: 'use',
  Space: 'jump',
  KeyM: 'map',
  Tab: 'map',
};
const jump = () => {
  if (!me.up) me.vu = LEAP;
};
/** A key goes down or up. Returns whether it means anything here. */
export function walkKey(e, down = true) {
  // With the map open, Escape closes it instead of opening the menu.
  if (D && showMap && down && e.code === 'Escape') {
    showMap = false;
    return true;
  }
  const k = KEYS[e.code];
  if (!D || !k) return false;
  if (k === 'use') {
    if (down && !e.repeat) wantUse = true;
  } else if (k === 'jump') {
    if (down && !e.repeat) jump();
  } else if (k === 'map') {
    if (down && !e.repeat) showMap = !showMap;
  } else held[k] = down;
  return true;
}
let drag = null,
  aim = null;
/** The button that each finger holds, by the number of the finger, so that one thumb can walk while the other turns, looks round or jumps. */
const pads = new Map();
/** How far a pointer may slip and still mean a place to walk to. */
const SLIPS = touch ? 8 : 4;
const PADS = { f: [44, 145], b: [44, 186], tl: [4, 165], tr: [84, 165], jump: [W - 44, 166] },
  PAD = 37,
  inside = (x, y, b) => x >= b[0] && y >= b[1] && x < b[0] + b[2] && y < b[1] + b[3];
const padAt = (x, y) => Object.keys(PADS).find(k => inside(x, y, [...PADS[k], PAD, PAD])),
  MINI = [W - 66, 19, 61, 61],
  PROMPT = [W / 2 - 80, 196, 160, 22];
/** What the button over the row of the party says about a thing. */
export const promptOf = t =>
  t.k === 'up' && D.level.depth === 1
    ? 'Go up to the town'
    : t.lit
      ? 'Go home by the lantern'
      : t.k === 'lantern' && kindles
        ? 'Light the lantern'
        : t.k === 'note'
          ? 'Read: ' + (NOTES[t.note]?.n || 'A Paper')
          : t.k === 'secret' && !t.lock
            ? 'Open the door'
            : WORDS[t.k] || 'Look closer';
/** `type` is down, move or up, and x and y are points of the picture. Dragging looks round, a tap walks there or uses what is tapped. `id` tells fingers apart. */
export function walkPointer(type, x, y, id = 0) {
  if (!D) return false;
  type = type.replace('pointer', '');
  if (type === 'down') {
    if (y >= VH) return false;
    // The map closes as soon as it is pressed: a slow click or one that slips would otherwise turn the party behind it.
    if (showMap) {
      showMap = false;
      drag = null;
      pads.clear();
      return true;
    }
    const pad = touch && padAt(x, y);
    if (pad) {
      pads.set(id, pad);
      if (pad === 'jump') jump();
    } else if (!drag) drag = { id, x, y, px: x, py: y, far: 0, t: clock };
    return true;
  }
  if (type === 'move') {
    if (pads.has(id)) {
      pads.set(id, padAt(x, y) || pads.get(id));
      return true;
    }
    if (drag?.id !== id) return false;
    drag.far = Math.max(drag.far, Math.hypot(x - drag.x, y - drag.y));
    if (drag.far > SLIPS) {
      path = null;
      me.a = (((me.a + (x - drag.px) * 0.0065) % TAU) + TAU) % TAU;
      me.tilt = clamp(me.tilt - (y - drag.py) * 0.5, -46, 46);
    }
    drag.px = x;
    drag.py = y;
    return true;
  }
  if (pads.delete(id)) return true;
  if (drag?.id !== id) return false;
  const d = drag;
  drag = null;
  if (type !== 'up' || d.far > SLIPS || clock - d.t > 700) return true;
  if (inside(x, y, MINI)) {
    showMap = true;
    return true;
  }
  if (near && inside(x, y, PROMPT)) {
    wantUse = true;
    return true;
  }
  const p = pointAt(x, y),
    S = D.spots.find(
      q =>
        (q.t.k !== 'secret' || (q.t.found && !q.t.used)) &&
        (Math.hypot(q.x - p[0], q.y - p[1]) < 0.6 || (q.wire && q.t.found && !q.t.used && q.i === cellOf(D, ...p))),
    );
  if (S && S === near) {
    wantUse = true;
    return true;
  }
  const wire = S?.wire && S.t.found && !S.t.used,
    L =
      S && (S.t.room || (!S.dx && !S.dy && S.t.k === 'chest'))
        ? beside(S)
        : route(D, me.x, me.y, ...(S ? (S.t.out || [S.t.x, S.t.y]).map(v => v + 0.5) : p));
  // Nobody walks onto a wire on purpose.
  if (L && wire) L.pop();
  if (L) {
    if (L.length) path = L;
    stuck = 0;
    aim = S || null;
    wantUse = wire ? thief : !!S && S.t.k !== 'trap' && !REACH[S.t.k];
  }
  return true;
}
/** The shortest way to a square next to something that stands in the middle of its own. */
const beside = S =>
  DIRS.map(([a, b]) => (D.block[S.i + b * D.w + a] ? null : route(D, me.x, me.y, S.x + a, S.y + b)))
    .filter(Boolean)
    .sort((a, b) => a.length - b.length)[0] || null;

// ---------- the map

/** What the map shows: only squares that somebody has seen, and what was found on them. */
export function mapOf(level) {
  const L = [];
  for (const k in level.seen || {}) {
    const [x, y] = k.split(',').map(Number),
      c = level.cells[y]?.[x];
    if (!c || c === '#') continue;
    const R = c === 'r' && level.rooms.find(r => x >= r.x && y >= r.y && x < r.x + GW && y < r.y + GH);
    L.push({ x, y, k: c === '+' ? 'door' : R ? (!R.pack?.length || R.cleared ? 'safe' : 'risk') : 'hall' });
  }
  // What has been opened, read or used stays, so that the map still says what was found where.
  const T = (level.things || []).filter(t => level.seen?.[t.x + ',' + t.y] && !(t.hidden && !t.found && !t.used));
  const M = level.rooms.filter(r => {
    let n = 0;
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) n += level.seen?.[r.x + x + ',' + (r.y + y)] ? 1 : 0;
    return n > 6;
  });
  return { cells: L, things: T, rooms: M };
}

// ---------- pictures of walls, floors and wood. A square measures 64 by 64, and half of one is the finest step, so there are 128 points to a square.
const TH = 136;
const rgb = s => [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
/** A picture that is painted once. A point is lit by the hall, or `glow` makes it shine by itself. v counts up from the floor. */
class Paint {
  constructor(h = TH) {
    this.h = h;
    this.H = h * 2;
    this.s = 1;
    this.d = new Float32Array(128 * this.H * 4);
    this.z = null;
    this.at = null;
    this.thick = 0;
  }
  /** Does something to every point that the brush covers: all four of a whole step, or one while `each` goes over the picture. */
  on(u, v, f) {
    const n = this.s * 2;
    u = Math.floor(u * 2);
    v = Math.floor(v * 2);
    if (n > 1) {
      u &= ~1;
      v &= ~1;
    }
    for (let i = u; i < u + n; i++) for (let j = v; j < v + n; j++) if (i >= 0 && j >= 0 && i < 128 && j < this.H) f((i * this.H + j) * 4);
  }
  px(u, v, c, m = 1, kind = 1) {
    const d = this.d;
    this.on(u, v, i => {
      if (this.at !== null) this.sink(i >> 2, this.at, this.thick);
      d[i] = c[0] * m;
      d[i + 1] = c[1] * m;
      d[i + 2] = c[2] * m;
      d[i + 3] = kind;
    });
  }
  /** Puts a point behind the face of the wall, by a part of a square. With `thick` it is a thing that stands free, and what was painted there before is kept as the back. */
  sink(i, z, thick = 0) {
    if (!this.z) {
      this.z = new Float32Array(128 * this.H);
      this.rear = new Float32Array(128 * this.H);
      this.back = new Float32Array(128 * this.H * 4);
    }
    if (thick && !this.rear[i]) for (let k = 0; k < 4; k++) this.back[i * 4 + k] = this.d[i * 4 + k];
    this.z[i] = z;
    this.rear[i] = thick && z + thick;
  }
  /** Everything that `f` paints lies `at` behind the face of the wall. */
  deep(at, f, thick = 0) {
    const was = [this.at, this.thick];
    this.at = at;
    this.thick = thick;
    f();
    [this.at, this.thick] = was;
    return this;
  }
  glow(u, v, c, m = 1) {
    this.px(u, v, c, m, 2);
  }
  mul(u, v, m) {
    this.on(u, v, i => {
      for (let k = 0; k < 3; k++) this.d[i + k] *= m;
    });
  }
  cut(u, v) {
    this.on(u, v, i => {
      this.d[i + 3] = 0;
    });
  }
  /** With the fine brush: over the whole picture, or for whatever `f` paints. */
  small(f) {
    const was = this.s;
    this.s = 0.5;
    f();
    this.s = was;
    return this;
  }
  each(f) {
    return this.small(() => {
      for (let u = 0; u < 64; u += 0.5) for (let v = 0; v < this.h; v += 0.5) f(u, v);
    });
  }
  /** A skull, 11 wide and 12 high, worked out as a round thing and lit from the upper left. Where `at` is set it also stands free, with its middle at that depth. */
  skull(u, v, m = 1, flip) {
    const at = this.at,
      turn = flip ? -0.7 : 0.7;
    this.at = null;
    this.small(() => {
      for (let i = 0; i < 11; i += 0.5)
        for (let j = 0; j < 12; j += 0.5) {
          const x = i + 0.25,
            y = j + 0.25,
            h = holeAt(x, y, turn),
            full = skullAt(x, y, turn),
            z = h ? Math.max(0, full - (h > 1 ? 1.4 : 3)) : full;
          if (z < 0) continue;
          if (at !== null) this.on(u + i, v + j, q => this.sink(q >> 2, Math.max(0, at - z / 64), (z + full) / 64 + 0.004));
          const a = skullAt(x - 0.5, y, turn),
            b = skullAt(x + 0.5, y, turn),
            c = skullAt(x, y - 0.5, turn),
            d = skullAt(x, y + 0.5, turn),
            nx = Math.max(-3, Math.min(3, Math.max(a, 0) - Math.max(b, 0))),
            ny = Math.max(-3, Math.min(3, Math.max(c, 0) - Math.max(d, 0))),
            n = Math.hypot(nx, ny, 1),
            l = Math.max(0, (-0.42 * nx + 0.6 * ny + 0.68) / n),
            tooth = y < 2.5 && y > 0.5 && Math.abs(x - 5.5 - turn) < 2.8 && i % 2 === 0.5;
          this.px(u + i, v + j, h ? HOLE : BONE, h ? 1 : m * (0.3 + 0.82 * l) * (tooth ? 0.5 : 1));
        }
    });
    this.at = at;
  }
  /** Four sizes, so that far walls do not sparkle. */
  done() {
    const out = [],
      pack = (r, g, b, k) =>
        k < 0.5 ? 0 : (((k > 1.5 ? 2 : 1) << 24) | (Math.min(255, b) << 16) | (Math.min(255, g) << 8) | Math.min(255, r)) >>> 0;
    for (let l = 0; l < 4; l++) {
      const s = 1 << l,
        w = 128 >> l,
        h = this.H >> l,
        o = new Uint32Array(w * h);
      for (let u = 0; u < w; u++)
        for (let v = 0; v < h; v++) {
          let r = 0,
            g = 0,
            b = 0,
            k = 0,
            n = 0;
          for (let i = 0; i < s; i++)
            for (let j = 0; j < s; j++) {
              const q = ((u * s + i) * this.H + v * s + j) * 4,
                K = this.d[q + 3];
              k += K;
              if (K) {
                r += this.d[q];
                g += this.d[q + 1];
                b += this.d[q + 2];
                n++;
              }
            }
          n ||= 1;
          o[u * h + v] = pack(r / n, g / n, b / n, k / s / s);
        }
      out.push({ d: o, w, h, k: 128 >> l });
    }
    if (this.z) {
      out.z = this.z;
      out.rear = this.rear;
      out.deep = this.z.reduce((a, b) => Math.max(a, b), 0);
      out.back = Uint32Array.from(this.rear, (_, i) => pack(...this.back.subarray(i * 4, i * 4 + 4)));
    }
    return out;
  }
}
/** The eyes and the nose of a skull that looks a little to one side. */
const holeAt = (x, y, turn) => {
  const a = x - 5.5 - turn;
  return Math.hypot((Math.abs(a) - 2.35) / 1.55, (y - 5.5) / 1.5) < 1 ? 1 : y > 3 && y < 4.6 && Math.abs(a) < (4.8 - y) * 0.55 ? 2 : 0;
};
/** How far the front of a skull stands out at a point, or -1 beside it: the round of the head, the cheeks, and the jaw. */
function skullAt(x, y, turn) {
  const ball = (cx, cy, rx, ry, rz) => {
      const q = 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2;
      return q > 0 ? rz * Math.sqrt(q) : -1;
    },
    f = 5.5 + turn;
  const z = Math.max(ball(5.5, 7.3, 5.5, 4.7, 6), ball(f - turn * 0.3, 4.6, 4.7, 2.3, 5.4), ball(f - turn * 0.2, 1.9, 3.5, 2.4, 5.6));
  return z;
}
const SHALLOW = 0.15,
  DEEP = 0.26; // how far a niche goes into the wall
const BONE = rgb('d8ccaa'),
  BONED = rgb('9a8c70'),
  HOLE = rgb('1a1420'),
  IRON = rgb('5c5868'),
  RUST = rgb('7c4630'),
  WOOD = rgb('7a5034'),
  GILT = rgb('d0a040');
const FLAGS = {
  undercroft: ['6b6470', '655e6c', '716a74', '605a68'],
  ossuary: ['6f6a62', '68645f', '77705f', '625d5a'],
  foundry: ['5d5258', '574c54', '655860', '504750'],
};
const brickOf = { undercroft: '6b6474', ossuary: '857b6a', foundry: '6a4a48' };

/** Courses of stone. Every wall begins with them. */
function bricks(r, base, bw = 32, bh = 14, rough = 0.28) {
  const P = new Paint(),
    tone = {},
    chip = {};
  base = rgb(base);
  return P.each((u, v) => {
    const row = Math.floor(v / bh),
      o = (u + (row % 2) * (bw >> 1)) % 64,
      k = row * 9 + Math.floor(o / bw),
      a = o % bw,
      b = v - row * bh;
    chip[k] ??= r();
    // Every stone is a cushion with worn corners: bright along its upper and left edge, dark along the others, and uneven in between.
    const x = Math.min(a - 1, bw - 0.5 - a),
      y = Math.min(b - 1, bh - 0.5 - b),
      worn = ((chip[k] > 0.6 ? 3 : 1.6) * bh) / 14;
    let m = (tone[k] ??= 0.8 + r() * rough);
    if (x < 0 || y < 0 || x + y < worn) m = b < 0.5 || a < 0.5 ? 0.34 : 0.44;
    else if (bh - 0.5 - b < 1) m *= 1.3;
    else if (a < 2) m *= 1.16;
    else if (b < 2) m *= 0.68;
    else if (bw - 0.5 - a < 1) m *= 0.78;
    else {
      const w = Math.sin(u * 0.31 + k * 2.1) * Math.sin(v * 0.47 + k) * 0.07 + Math.sin(u * 0.9 + v * 0.6 + k) * 0.03,
        q = r();
      m *= 1 + w + (b / bh - 0.5) * 0.1;
      m *= q < 0.035 ? 0.78 : q < 0.07 ? 1.13 : 1;
    }
    P.px(u, v, base, m * (v < 10 ? 0.72 + v * 0.02 : 1));
  });
}
function cracks(P, r, n) {
  P.small(() => {
    for (let k = 0; k < n; k++) {
      let u = r() * 64,
        v = 20 + r() * 90;
      for (let i = 0; i < 60; i++) {
        P.mul(u, v, 0.42);
        if (i < 34) P.mul(u - 0.5, v, 0.62);
        P.mul(u + 0.5, v, 1.2);
        u += r() < 0.36 ? 0.5 : r() < 0.4 ? -0.5 : 0;
        v -= r() < 0.75 ? 0.5 : 0;
        if (i === 26 && r() < 0.6) {
          let a = u,
            b = v;
          for (let j = 0; j < 16; j++) {
            P.mul(a, b, 0.5);
            a += 0.5;
            b -= r() < 0.5 ? 0.5 : 0;
          }
        }
      }
    }
  });
}
function moss(P, r, n, c = rgb('4f6a4a')) {
  P.small(() => {
    for (let k = 0; k < n * 3; k++) {
      const u = r() * 64,
        top = 3 + r() * r() * 34;
      for (let v = 0; v < top; v += 0.5)
        if (r() < 0.66) {
          const t = v / top;
          P.px(u + (r() * 3 - 1.5) * (1 - t * 0.6), v, c, (0.62 + r() * 0.34) * (r() < 0.1 ? 1.4 : 1));
        }
    }
  });
}
/** Water that has run down from the joints for years: dark streaks with a wet edge that catches the light. It has numbers of its own, so that the other stones stay as they are. */
function damp(P, seed, n) {
  const r = rng(seed);
  return P.small(() => {
    for (let k = 0; k < n; k++) {
      let u = r() * 64;
      const top = 50 + r() * 80,
        end = r() * 24,
        w = 1 + r() * 3.5;
      for (let v = top; v > end; v -= 0.5) {
        const t = (top - v) / (top - end),
          half = w * (0.35 + t * 0.65);
        for (let i = -half; i <= half; i += 0.5) P.mul(u + i, v, i > half - 0.6 ? 1.3 : 0.66 + (0.12 * Math.abs(i)) / half);
        if (r() < 0.16) u += r() < 0.5 ? 0.5 : -0.5;
      }
    }
  });
}
/** The back of an opening: stones in the dark, darkest at the top, where the light of a torch does not reach. */
const hollow = (P, u, v, c, up) =>
  P.deep(DEEP, () => P.px(u, v, c, (0.4 - 0.2 * up) * (v % 12 < 1 || (u + (Math.floor(v / 12) % 2) * 9) % 18 < 1 ? 0.6 : 1)));
/** An opening with a round top: dressed stone round it, and a hollow with whatever `fill` puts in the middle of it. */
function niche(P, u0, w, v0, h, trim, fill) {
  const c = rgb(trim),
    mid = u0 + w / 2,
    top = (u, W, H) => {
      const a = (u + 0.5 - mid) / (W / 2);
      return Math.abs(a) > 1 ? -1 : v0 + H - W / 2 + (W / 2) * Math.sqrt(1 - a * a);
    };
  P.each((u, v) => {
    if (v >= v0 && v < top(u, w, h)) hollow(P, u, v, c, (v - v0) / h);
    else if (v >= v0 - 4 && v < Math.max(top(u, w + 9, h + 4.5), v0 > v && u >= u0 - 6 && u < u0 + w + 6 ? v0 : -1)) {
      const k =
        v < v0
          ? 1.12
          : Math.floor(v < v0 + h - w / 2 ? v / 8 : Math.atan2(v - v0 - h + w / 2, Math.abs(u + 0.5 - mid)) / 0.42 + 1) % 2
            ? 0.86
            : 1;
      P.px(u, v, c, v === v0 - 4 ? 0.5 : k);
    }
  });
  if (fill) P.deep(DEEP * 0.5, fill, 0.05);
}
function longBone(P, u, v, n, m = 1) {
  P.small(() => {
    for (let i = 0; i < n; i += 0.5)
      for (let j = -1; j < 4; j += 0.5) {
        const e = Math.min(i, n - 0.5 - i),
          knob = e < 3 && Math.min(Math.hypot(e - 1.4, j - 0.1), Math.hypot(e - 1.4, j - 2.4)) < 1.5;
        if (knob || (j >= 0 && j < 2.5 && e >= 2)) P.px(u + i, v + j, BONE, m * (0.62 + (j + 1) * 0.11 + (j > 2.4 ? 0.1 : 0)));
      }
  });
}
function rivets(P, us, vs, c = IRON) {
  P.small(() => {
    for (const u of us)
      for (const v of vs)
        for (let i = -0.5; i < 2.5; i += 0.5)
          for (let j = -1.5; j < 1.5; j += 0.5) {
            const d = Math.hypot(i - 0.75, j + 0.25);
            if (d < 1.5) P.px(u + i, v + j, c, d > 1.1 ? 0.5 : j - i > -0.6 ? 1.75 : 1.05);
          }
  });
}
const HEAT = ['fff0a0', 'ffb03a', 'f0641e', '8a2a1c'].map(rgb);

function wallsOf(area) {
  const r = rng(area.length * 99 + 5),
    base = brickOf[area],
    L = [],
    plain = () => bricks(r, base, area === 'foundry' ? 21 : 32, area === 'foundry' ? 9 : 14);
  if (area === 'undercroft') {
    let P = plain();
    moss(P, r, 10);
    L.push(damp(P, 61, 3));
    P = plain();
    cracks(P, r, 3);
    moss(P, r, 26);
    L.push(damp(P, 62, 5));
    P = plain();
    cracks(P, r, 1);
    L.push(damp(P, 63, 4));
    P = plain();
    niche(P, 14, 36, 26, 40, '8a8290', () => {
      P.skull(25, 26);
      P.skull(37.5, 26, 0.85, true);
      P.deep(0.07, () => longBone(P, 16, 27, 13, 0.9), 0.04);
    });
    L.push(P);
    P = plain(); // two shelves with the dead on them
    for (const v0 of [12, 46]) {
      P.each((u, v) => {
        if (u > 4 && u < 59 && v >= v0 - 3 && v < v0 + 24) {
          const e = u < 7 || u > 56 || v < v0 || v > v0 + 21;
          if (e) P.px(u, v, rgb('8a8290'), v === v0 - 3 ? 0.5 : 1);
          else hollow(P, u, v, rgb('8a8290'), (v - v0) / 24);
        }
      });
      const f = v0 > 20,
        X = q => (f ? 63 - q : q);
      P.at = DEEP * 0.5;
      P.thick = 0.07;
      P.skull(f ? 44 : 9, v0, 0.9, f);
      for (let k = 0; k < 6; k++) for (let j = 0; j < 7 - (k >> 1); j++) P.px(X(23 + k * 3), v0 + 1 + j, BONE, j > 4 ? 0.85 : 0.55);
      for (let i = 22; i < 54; i++) {
        P.px(X(i), v0, BONE, 0.5);
        P.px(X(i), v0 + 1, BONE, 0.72);
        if (i > 40) P.px(X(i), v0 + 3, BONE, 0.6);
      }
      P.at = null;
      P.thick = 0;
    }
    L.push(P);
    P = plain(); // a red hanging with the bell on it
    P.each((u, v) => {
      const q = Math.abs(u - 31.5);
      if (q < 15 && v > 24 - 9 + q * 0.6 && v < 78) {
        const f = (0.78 + 0.22 * Math.sin(u * 0.75)) * (r() < 0.12 ? 0.92 : 1) * ((u * 2 + v * 2) % 2 ? 1 : 0.95);
        P.px(u, v, rgb(q > 12 || v > 74 ? 'd0a040' : '8a2430'), f);
      }
    });
    P.each((u, v) => {
      const q = Math.abs(u - 31.5),
        y = v - 36;
      if (q < ([2, 2, 2, 0, 10, 10, 9, 8, 7, 7, 7, 7, 7, 6, 6, 5, 4, 1, 2, 2][Math.floor(y) + 4] || 0))
        P.px(u, v, GILT, y === 0 || y === 3 ? 0.6 : u > 26 && u < 27.5 && y > 4 ? 1.6 : u < 30 ? 1.15 : 0.85);
    });
    for (let u = 12; u < 52; u++) for (let v = 78; v < 81; v++) P.px(u, v, WOOD, v === 80 ? 1.2 : 0.7);
    L.push(P);
    P = plain(); // a grave slab let into the wall
    P.each((u, v) => {
      if (u > 15 && u < 48 && v > 14 && v < 74) {
        const e = u < 18 || u > 45 || v < 17 || v > 71;
        P.px(u, v, rgb('7e7884'), e ? 1.2 : 0.86 + r() * 0.1);
      }
    });
    P.each((u, v) => {
      if ((Math.abs(u - 31.5) < 2 && v > 34 && v < 66) || (Math.abs(v - 56) < 2 && Math.abs(u - 31.5) < 9)) P.mul(u, v, 0.5);
    });
    for (const v of [30, 26, 22]) for (let u = 22; u < 42; u++) if (r() < 0.7) P.mul(u, v, 0.6);
    cracks(P, r, 1);
    L.push(P);
  } else if (area === 'ossuary') {
    const heap = skulls => {
      // bones laid in rows, as in a charnel house
      const P = bricks(r, '5a5042', 16, 8);
      P.sink(0, 0.1);
      P.z.fill(0.1);
      for (let v = 0, k = 0; v < TH; k++) {
        P.at = 0.1;
        if (skulls(k)) {
          for (let i = -1; i < 6; i++) P.skull(i * 12 + (k % 2) * 6 - 2, v, 0.72 + r() * 0.3, r() < 0.5);
          v += 12;
        } else {
          for (let i = 0; i < 13; i++) {
            const c = i * 5 + (k % 2) * 2,
              m = 0.6 + r() * 0.35;
            P.small(() => {
              for (let a = 0; a < 5; a += 0.5)
                for (let b = 0; b < 5; b += 0.5) {
                  const d = Math.hypot(a - 2.25, b - 2.25);
                  P.at = d < 0.9 ? 0.07 : 0.035 + d * 0.012;
                  if (d < 2.5)
                    P.px(
                      c + a,
                      v + b,
                      d < 0.9 ? HOLE : d < 1.3 ? BONED : BONE,
                      d < 0.9 ? 1.4 : m * (d > 2.1 ? 0.66 : b > 2.6 ? 1.14 : b < 1.6 ? 0.8 : 1),
                    );
                }
            });
          }
          v += 5;
        }
      }
      P.at = null;
      return P;
    };
    L.push(heap(k => k % 4 === 3));
    L.push(heap(k => k % 3 === 1));
    let P = plain();
    cracks(P, r, 3);
    L.push(P);
    P = plain();
    niche(P, 12, 40, 24, 46, 'a89c84', () => {
      for (const [a, b, m] of [
        [16, 25, 0.9],
        [27, 25, 1],
        [38, 25, 0.8],
        [21, 36, 0.85],
        [33, 36, 0.95],
        [27, 47, 1],
      ])
        P.skull(a, b, m, a > 27);
    });
    L.push(P);
    P = heap(k => k % 4 === 3);
    P.each((u, v) => {
      const q = Math.abs(u - 31.5);
      if ((q < 5 && v > 16 && v < 76) || (Math.abs(v - 56) < 5 && q < 17)) P.deep(0.2, () => P.px(u, v, [40, 32, 38]));
    });
    P.at = 0.12;
    for (const v of [18, 29, 40, 63]) P.skull(26, v, 1.05);
    for (const u of [15, 26, 37]) P.skull(u, 51, 1.05);
    P.at = null;
    L.push(P);
    P = plain();
    for (const u0 of [6, 26, 46])
      for (let v = 0; v < 84; v++)
        for (let i = 0; i < 12; i++) P.px(u0 + i, v, BONE, (0.5 + 0.5 * Math.sin(((i + 1) / 13) * 3.14)) * (v % 12 < 2 ? 0.6 : 0.95));
    for (let u = 0; u < 64; u++) for (let v = 84; v < 90; v++) P.px(u, v, rgb('a89c84'), v === 89 ? 1.2 : v === 84 ? 0.5 : 0.9);
    L.push(P);
    P = plain();
    niche(P, 20, 24, 30, 34, 'a89c84', () => {
      for (const [u, n] of [
        [25, 9],
        [31, 13],
        [37, 7],
      ]) {
        for (let i = 0; i < 3; i++) for (let v = 30; v < 30 + n; v++) P.px(u + i, v, rgb('e8dcc0'), i === 2 ? 0.7 : 1);
        for (const [i, j, h] of [
          [1, 0, 1],
          [1, 1, 0],
          [0, 1, 1],
          [2, 1, 1],
          [1, 2, 0],
          [1, 3, 1],
          [1, 4, 2],
        ])
          P.glow(u + i, 30 + n + j, HEAT[h]);
      }
    });
    L.push(P);
  } else {
    const band = P => {
      for (const v0 of [66, 122])
        P.each((u, v) => {
          if (v >= v0 && v < v0 + 9) P.px(u, v, IRON, v === v0 ? 0.45 : v === v0 + 8 ? 1.3 : 0.85);
        });
      rivets(P, [6, 22, 38, 54], [71, 127]);
      return P;
    };
    const soot = P => {
      for (let k = 0; k < 20; k++) {
        const u = r() * 64,
          a = 40 + r() * 60;
        for (let v = a; v < TH; v++) P.mul(u + r() * 2, v, 0.82);
      }
      return P;
    };
    L.push(band(soot(plain())));
    L.push(soot(plain()));
    const plate = () => {
      const P = new Paint();
      P.each((u, v) => {
        const a = u % 32,
          b = v % 34;
        P.px(u, v, IRON, (a === 0 || b === 0 ? 0.4 : a === 1 || b === 33 ? 1.25 : 0.8 + r() * 0.1) * (v < 8 ? 0.8 : 1));
      });
      rivets(P, [3, 27, 35, 59], [4, 31, 38, 65, 72, 99, 106, 133]);
      for (let k = 0; k < 14; k++) {
        const u = r() * 64,
          t = [31, 65, 99][k % 3];
        for (let v = t; v > t - 8 - r() * 22; v--) if (r() < 0.8) P.px(u, v, RUST, 0.8);
      }
      return P;
    };
    L.push(plate());
    let P = plate(); // pipes
    for (const [u0, w] of [
      [8, 11],
      [25, 7],
      [42, 13],
    ])
      P.each((u, v) => {
        if (u >= u0 && u < u0 + w) {
          const s = Math.sin(((u - u0 + 0.8) / (w + 0.6)) * 3.14);
          P.px(u, v, v % 40 < 6 ? IRON : rgb('7a5444'), (0.35 + 0.85 * s) * (v % 40 === 0 || v % 40 === 5 ? 0.6 : 1));
        } else if (u === u0 + w) P.mul(u, v, 0.5);
      });
    L.push(P);
    P = soot(plain()); // a great wheel
    P.each((u, v) => {
      const x = u - 31.5,
        y = v - 44,
        d = Math.hypot(x, y),
        a = Math.atan2(y, x),
        tooth = Math.cos(a * 12) > 0 ? 29 : 25;
      if (d < tooth && (d > 19 || d < 7 || Math.abs(Math.sin(a * 2.5)) < 0.16 + 1 / d))
        P.px(u, v, d < 3 ? HOLE : IRON, (d > 23 ? 0.8 : 1) * (x - y < 0 ? 1.15 : 0.75));
      else if (d < tooth + 2) P.mul(u, v, 0.5);
    });
    L.push(P);
    P = soot(plain());
    for (const u0 of [14, 34, 50])
      for (let v = 20 + (u0 % 9); v < TH; v++) {
        const q = v % 8,
          w = q < 4 ? 1 : 2;
        for (let i = -w; i <= w; i++) if (q < 4 || Math.abs(i) === 2 || q === 4 || q === 7) P.px(u0 + i, v, IRON, i < 0 ? 1.3 : 0.8);
      }
    L.push(P);
    P = band(plain());
    niche(P, 18, 28, 22, 34, '6a5c60', () => {
      for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) P.px(19 + i * 3 + (j % 2), 22 + j, IRON, 1);
    });
    L.push(P);
    P = band(plain()); // an open furnace
    niche(P, 10, 44, 10, 48, '6a5c60', () => {
      P.at = DEEP * 0.8;
      P.thick = 0;
      P.each((u, v) => {
        const q = Math.abs(u - 31.5);
        if (q < 21 && v >= 12 && v < 12 + 40 * Math.sqrt(1 - (q / 22) ** 2)) {
          const h = (v - 12) / 40 + q / 60 + Math.sin(u * 0.9) * 0.07 + r() * 0.12;
          P.glow(u, v, HEAT[h < 0.22 ? 0 : h < 0.45 ? 1 : h < 0.72 ? 2 : 3], h > 0.85 ? 0.6 : 1);
        }
      });
      P.at = 0.05;
      P.thick = 0.03;
      P.each((u, v) => {
        if (v >= 11 && v < 50 && (u - 14) % 8 < 2 && u > 12 && u < 52) P.px(u, v, [44, 26, 28]);
        if (v > 27 && v < 30 && u > 10 && u < 53) P.px(u, v, [44, 26, 28]);
      });
    });
    L.push(P);
  }
  while (L.length < 8) L.push(L[3]);
  const P = plain();
  P.each((u, v) => {
    const q = Math.abs(u - 31.5) / 31,
      k = v < 62 - 14 * q * q ? 0 : 1;
    if (!k) P.px(u, v, [12, 9, 18]);
    else P.mul(u, v, 0.5);
  });
  L.push(P);
  L.push(toolwall(plain()));
  return L.map(P => P.done());
}
/** The picture of a wall by its number. Those of the rooms are painted when they are first seen, because a level only has a few of them. */
const wallOf = (T, n) => (T.walls[n] ||= hungWall(T.area, WALLS[n - HUNG]));
function hungWall(area, name) {
  const P = bricks(rng(name.length * 71 + area.length), brickOf[area], area === 'foundry' ? 21 : 32, area === 'foundry' ? 9 : 14),
    f = hanging(name),
    col = {};
  if (!f) return P.done();
  P.each((u, v) => {
    const q = f(u - 31.75, v + 0.25);
    if (!q) return;
    const [c, m, deep, shines] = q,
      ink = () => P.px(u, v, (col[c] ||= rgb(c)), m, shines ? 2 : 1);
    if (deep) P.deep(deep, ink);
    else ink();
  });
  // A cloth throws a shadow on the stones beside it.
  if (name.includes(' ')) P.each((u, v) => f(u - 33.75, v + 1.25) && !f(u - 31.75, v + 0.25) && P.mul(u, v, 0.6));
  return P.done();
}
/** A board on the wall with the tools of a smith on it: hammers, tongs, a saw and a file, each on its peg. */
function toolwall(P) {
  P.each((u, v) => {
    if (u > 3 && u < 60 && v > 40 && v < 84)
      P.px(u, v, WOOD, v < 42 || v > 82 || u < 5 || u > 58 ? 0.5 : v % 14 < 1 ? 0.5 : 0.85 + (Math.floor(v / 14) % 2) * 0.08);
  });
  const bar = (u0, u1, v0, v1, c, m = 1) => {
    P.small(() => {
      for (let u = u0; u < u1; u += 0.5)
        for (let v = v0; v < v1; v += 0.5) P.px(u, v, c, m * (v > v1 - 1 || u < u0 + 0.5 ? 1.35 : v < v0 + 1 ? 0.6 : 1));
    });
  };
  const steel = rgb('9a98a8'),
    haft = rgb('b0804c');
  for (const [u, n] of [
    [9, 0],
    [19, 3],
  ]) {
    bar(u, u + 2, 48 + n, 74, haft);
    bar(u - 3, u + 5, 72, 78, steel);
  }
  for (const u of [29, 33]) bar(u, u + 1.5, 48, 76, steel);
  bar(28, 35.5, 64, 66, steel, 0.8);
  bar(28, 30, 76, 79, steel);
  bar(33.5, 35.5, 76, 79, steel);
  bar(41, 45, 70, 78, haft);
  P.small(() => {
    for (let v = 46; v < 70; v += 0.5)
      for (let u = 41; u < 46 - (70 - v) * 0.08; u += 0.5)
        P.px(u + (u > 45 - (70 - v) * 0.08 && v % 2 < 1 ? 0.5 : 0), v, steel, u < 42 ? 1.3 : 0.9);
  });
  bar(52, 54, 48, 68, steel);
  bar(51, 55, 68, 78, haft);
  return P;
}
/** Floors and ceilings are squares of 64 by 64: four of floor, the way over a platform, then the ceilings. */
function floorsOf(area) {
  const r = rng(area.length * 31 + 2),
    L = [],
    C = FLAGS[area].map(rgb);
  const slab = (c, split) => {
    const P = new Paint(64);
    P.each((u, v) => {
      const a = split === 1 ? u % 32 : split === 2 ? (v < 32 ? u : (u + 32) % 64) : u,
        b = split ? v % 32 : v,
        w = split === 1 ? 32 : 64,
        h = split ? 32 : 64,
        n = split ? (Math.floor(u / 32) + Math.floor(v / 32) * 2) % 3 : 0,
        x = Math.min(a, w - 0.5 - a),
        y = Math.min(b, h - 0.5 - b),
        q = r();
      P.px(
        u,
        v,
        c,
        (1 - 0.1 * n) *
          (a < 1 || b < 1 || x + y < 2.5
            ? 0.4
            : a < 2 || b < 2
              ? 1.2
              : x < 1 || y < 1
                ? 0.7
                : (1 + Math.sin(u * 0.23 + n * 2) * Math.sin(v * 0.29 + n) * 0.06) * (q < 0.03 ? 0.8 : q < 0.06 ? 1.12 : 1)),
      );
    });
    return P;
  };
  for (let k = 0; k < 4; k++) {
    const P = slab(C[k], [1, 2, 0, 2][k]);
    if (k > 1)
      for (let n = 0; n < 2; n++) {
        let u = r() * 40,
          v = r() * 60;
        P.small(() => {
          for (let i = 0; i < 70; i++) {
            P.mul(u, v, 0.45);
            P.mul(u, v + 0.5, 0.7);
            P.mul(u, v - 0.5, 1.16);
            u += r() < 0.7 ? 0.5 : 0;
            v += r() < 0.5 ? 0.5 : r() < 0.4 ? -0.5 : 0;
          }
        });
      }
    if (area === 'undercroft')
      P.small(() => {
        for (let n = 0; n < 220 * (k % 2); n++) P.px(r() * 64, r() * r() * 30, rgb('4f6a4a'), 0.7 + r() * 0.4);
      });
    if (area === 'ossuary' && k === 1) {
      P.skull(8, 8, 0.8);
      longBone(P, 30, 40, 22, 0.8);
    }
    L.push(P);
  }
  if (area === 'foundry') {
    const P = slab(C[1], 0);
    P.each((u, v) => {
      if (u > 7 && u < 56 && v > 7 && v < 56) {
        const e = u < 11 || u > 52 || v < 11 || v > 52;
        if (e || u % 8 < 3) P.px(u, v, IRON, e ? 1 : 0.9 - 0.2 * (u % 8));
        else P.glow(u, v, HEAT[r() < 0.35 ? 2 : 3], 0.5 + r() * 0.25);
      }
    });
    L.push(P);
  } else L.push(slab(C[0], 0));
  L.push(
    slab(
      C[0].map(v => v + 30),
      1,
    ),
  );
  const top = new Paint(64),
    b = rgb(brickOf[area]);
  top.each((u, v) => {
    const e = Math.min(u, 63 - u, v, 63 - v),
      x = Math.abs(u - 31.5),
      y = Math.abs(v - 31.5),
      rib = Math.abs(x - y) < 3;
    top.px(
      u,
      v,
      b,
      area === 'foundry'
        ? u % 32 < 7
          ? u % 32 === 0
            ? 0.4
            : 1
          : v % 16 === 0
            ? 0.4
            : 0.55
        : rib
          ? 0.95 - (x - y > 1 ? 0.35 : 0)
          : (Math.floor(e / 7) % 2 ? 0.52 : 0.6) * (e % 7 === 0 ? 0.7 : 1),
    );
  });
  L.push(top);
  const high = new Paint(64);
  high.each((u, v) => {
    const beam = u < 14;
    high.px(
      u,
      v,
      beam ? WOOD : b,
      beam
        ? u === 0
          ? 0.4
          : u === 13
            ? 0.35
            : u === 1
              ? 1
              : 0.6 + 0.15 * Math.sin(v * 0.4 + u)
        : v % 16 === 0 || (u + (v >> 4) * 11) % 25 === 0
          ? 0.3
          : 0.5,
    );
  });
  L.push(high);
  // The basin of the cistern: the same stones after three hundred years under water.
  const wet = slab(
    C[2].map((v, k) => v * [0.62, 0.78, 0.74][k]),
    2,
  );
  wet.small(() => {
    for (let n = 0; n < 260; n++) wet.px(r() * 64, r() * 64, rgb('3f5a48'), 0.6 + r() * 0.5);
  });
  L.push(wet);
  return L.map(P => P.done());
}
/** What is used in every area. */
function goods(area) {
  const r = rng(77),
    stone = area === 'ossuary' ? 'a0957e' : area === 'foundry' ? '7a6a6e' : '847c8a',
    c = rgb(stone),
    T = {},
    make = (n, h, f) => {
      const P = new Paint(h);
      f(P);
      T[n] = P.done();
    };
  make('slab', TH, P =>
    P.each((u, v) => {
      const q = r();
      P.px(u, v, c, u % 32 === 0 ? 0.7 : q < 0.08 ? 0.85 : q < 0.12 ? 1.1 : 1);
    }),
  );
  T.slabtop = (() => {
    const P = new Paint(64);
    P.each((u, v) => {
      const e = Math.min(u, v, 63 - u, 63 - v);
      P.px(u, v, c, e < 2 ? 1.3 : 1.05 + r() * 0.08);
    });
    return P.done();
  })();
  make('stair', TH, P => P.each((u, v) => P.px(u, v, c, v > 9 ? 1.35 : v < 7 ? 0.42 + v * 0.04 : 0.4)));
  make('shaft', TH, P => P.each((u, v) => P.px(u, v, c, (u % 8 < 2 ? 0.6 : u % 8 < 4 ? 0.9 : 1.05) * (v % 48 === 0 ? 0.6 : 1))));
  make('tomb', TH, P =>
    P.each((u, v) => {
      const a = u % 32,
        e = a < 4 || a > 27 || v < 3 || v > 17;
      P.px(u, v, rgb('8a8078'), e ? 1 : a === 4 || v === 17 ? 0.5 : a === 15 || a === 16 || v === 12 ? 0.95 : 0.72);
    }),
  );
  const lid = turn => P =>
    P.each((u, v) => {
      const a = turn ? u : v,
        l = turn ? v : u,
        e = Math.min(u, v, 63 - u, 63 - v),
        q = Math.abs(a - 31.5);
      P.px(u, v, rgb('a89c8c'), e < 2 ? 1.25 : e < 6 ? 0.95 : (q < 3 && l > 10 && l < 54) || (Math.abs(l - 22) < 2 && q < 14) ? 0.5 : 1.02);
    });
  make('lidx', 64, lid(false));
  make('lidy', 64, lid(true));
  make('board', 64, P => P.each((u, v) => P.px(u, v, WOOD, v % 8 < 0.5 ? 0.42 : 0.72 + Math.sin(u * 0.5 + v) * 0.1 + r() * 0.08)));
  // Rows of strokes that look like writing from where the party stands. `v` goes up from the floor.
  const scrawl = (P, u0, u1, rows, step, ink) =>
    P.small(() => {
      for (const v0 of rows)
        for (let u = u0 + r() * 3; u < u1 - 3; u += r() < 0.2 ? 5 : 3) {
          const h = 2.5 + r() * 2,
            lean = r() * 2 - 1;
          for (let k = 0; k <= h; k += 0.5) ink(u + (lean * k) / h, v0 + k);
          if (r() < 0.6) {
            const y = v0 + ((r() * h) | 0);
            for (let k = 0; k < step; k += 0.5) ink(u + k, y);
          }
        }
    });
  make('scratched', TH, P => {
    P.each((u, v) => P.px(u, v, c, 0.8 + r() * 0.1));
    scrawl(P, 0, 64, [12, 18, 24, 30], 2, (u, v) => {
      P.px(u, v, c, 0.3);
      P.px(u + 0.5, v - 0.5, c, 1.35);
    });
  });
  make('chalk', TH, P => {
    P.each((u, v) => P.cut(u, v));
    scrawl(P, 8, 56, [16, 22, 28, 34], 2, (u, v) => {
      P.px(u, v, rgb('f0ece0'), 1.1);
      P.px(u + 0.5, v, rgb('d8d4c8'));
    });
  });
  // The words over the wheel of the cistern, cut into the stone. They go across two pictures, and each letter is five wide and seven high.
  const CUT = {
      K: '10001100101010011000101001001010001',
      E: '11111100001000011110100001000011111',
      P: '11110100011000111110100001000010000',
      I: '11111001000010000100001000010011111',
      T: '11111001000010000100001000010000100',
      F: '11111100001000011110100001000010000',
      U: '10001100011000110001100011000101110',
      L: '10000100001000010000100001000011111',
    },
    LINE = 'KEEP IT FULL';
  for (const half of [0, 1])
    make('carved' + half, TH, P => {
      P.each((u, v) => P.cut(u, v));
      P.small(() => {
        [...LINE].forEach((ch, n) => {
          for (let q = 0; CUT[ch] && q < 35; q++) {
            if (CUT[ch][q] !== '1') continue;
            const u = 64 - (LINE.length * 9 - 1.5) / 2 + n * 9 + (q % 5) * 1.5 - half * 64,
              v = 88 - Math.floor(q / 5) * 1.5;
            for (let i = 0; i < 1.5; i += 0.5) for (let j = 0; j < 1.5; j += 0.5) P.px(u + i, v + j, rgb('ece0d0'), j > 0.5 ? 0.7 : 1.3);
          }
        });
      });
    });
  const OLD = rgb('7e5644');
  // Four pictures of the wheel, a quarter of the way from spoke to spoke apart.
  for (let k = 0; k < 4; k++)
    make('wheel' + k, TH, P =>
      P.each((u, v) => {
        const x = u - 31.75,
          y = v - 39,
          d = Math.hypot(x, y),
          a = Math.atan2(y, x) + (k / 4) * (Math.PI / 3),
          off = Math.abs(a - Math.round(a / (Math.PI / 3)) * (Math.PI / 3)) * d,
          l = 1 + (y - x) * 0.012;
        if (d < 5) P.px(u, v, IRON, d < 2 ? 1.7 : d > 4.2 ? 0.6 : 1.25);
        else if (Math.abs(d - 20) < 2.6)
          P.px(
            u,
            v,
            OLD,
            l * (Math.abs(d - 20) > 2 ? 0.55 : d < 20 ? 0.95 : 1.25) * (hash(Math.floor(u), Math.floor(v), 60) < 0.14 ? 0.72 : 1),
          );
        else if (d < 26 && off < (d > 22 ? 1.9 : 1.5)) P.px(u, v, d > 22 ? IRON : OLD, l * (off > 1 ? 0.6 : 1.1));
        else P.cut(u, v);
      }),
    );
  make('barrel', TH, P =>
    P.each((u, v) => {
      const hoop = v < 4 || (v > 7 && v < 10);
      P.px(u, v, hoop && v < 4 ? rgb('9a3a2c') : rgb('8a5a34'), hoop ? 1.05 : u % 8 === 0 ? 0.55 : 0.85 + (Math.floor(u / 8) % 3) * 0.1);
    }),
  );
  make('lid', 64, P =>
    P.each((u, v) => {
      const d = Math.hypot(u - 31.5, v - 31.5);
      P.px(u, v, rgb(d > 25 ? '9a3a2c' : 'a87444'), d > 25 ? 1 : u % 12 === 0 ? 0.55 : 0.95);
    }),
  );
  make('linen', 64, P => P.each((u, v) => P.px(u, v, rgb('d8d0c4'), 0.92 + r() * 0.1)));
  ['8a4e58', '56688c', '667a5a', '86704a'].forEach((k, i) =>
    make('wool' + i, 64, P => P.each((u, v) => P.px(u, v, rgb(k), (v % 16 < 3 ? 0.74 : 1) + r() * 0.1))),
  );
  // For storerooms and workshops. They come after everything else has taken its chance, so that the older stones stay as they are.
  const late = [
    ['timber', 'a4764a', (u, v) => (u % 16 < 0.5 ? 0.6 : 0.88 + Math.sin(u * 0.7 + v * 0.15) * 0.1)],
    ['crate', '8e6238', (u, v) => (u % 10 < 1 ? 0.42 : 0.8 + (Math.floor(u / 10) % 3) * 0.1 + Math.sin(v * 0.4 + u) * 0.05)],
    ['clay', 'a85a3c', (u, v) => 0.92 + Math.sin(v * 0.8) * 0.08],
    ['glaze', '5c7a80', (u, v) => 0.95 + Math.sin(v * 0.8) * 0.12],
    ['sack', 'a8926a', (u, v) => ((Math.floor(u) + Math.floor(v)) % 2 ? 0.86 : 1.02)],
    ['coal', '34303c', (u, v) => 0.7 + ((Math.floor(u / 3) * 7 + Math.floor(v / 3) * 13) % 5) * 0.16],
    ['bronze', 'b07a38', (u, v) => 0.95 + Math.sin(v * 1.1) * 0.12],
    [
      'brick',
      '7e4c42',
      (u, v) =>
        v % 8 < 1 || (u + (Math.floor(v / 8) % 2) * 8) % 16 < 1
          ? 0.45
          : 0.85 + ((Math.floor(v / 8) * 5 + Math.floor((u + (Math.floor(v / 8) % 2) * 8) / 16) * 3) % 4) * 0.08,
    ],
  ];
  const dust = rng(78);
  for (const [n, c, m] of late) make(n, 64, P => P.each((u, v) => P.px(u, v, rgb(c), m(u, v) + dust() * 0.08)));
  make('iron', TH, P => P.each((u, v) => P.px(u, v, rgb('4c4458'), u % 16 === 0 ? 0.7 : 1 + r() * 0.1)));
  make('hollow', 64, P =>
    P.each((u, v) => {
      const e = Math.min(u, v, 63 - u, 63 - v);
      P.px(u, v, e < 6 ? WOOD : HOLE, 1);
    }),
  );
  const leaf = boss => P =>
    P.each((u, v) => {
      const a = u % 32;
      let col = boss ? rgb('6a2430') : WOOD,
        m =
          u % 11 < 0.5
            ? 0.36
            : u % 11 < 1
              ? 1.15
              : u % 11 > 10
                ? 0.7
                : 0.85 +
                  (Math.floor(u / 11) % 3) * 0.09 +
                  Math.sin(u * 2.6 + Math.sin(v * 0.13 + Math.floor(u / 11) * 2) * 2.2) * 0.1 +
                  (r() < 0.05 ? -0.1 : 0);
      if ((v > 9 && v < 17) || (v > 46 && v < 54)) {
        col = boss ? GILT : IRON;
        m = v === 10 || v === 47 ? 0.5 : v === 16 || v === 53 ? 1.25 : 0.9;
      }
      if (area === 'foundry' && !boss) {
        col = IRON;
        m *= 0.95;
      }
      const d = Math.hypot(u - 32, v - 32);
      if (d < 7 && d > 4) {
        col = GILT;
        m = u < 32 ? 1.1 : 0.8;
      }
      if (a === 0) m *= 0.6;
      P.px(u, v, col, m);
    });
  make('door', TH, P => {
    leaf(false)(P);
    rivets(P, [4, 15, 26, 37, 48, 59], [14, 51], area === 'foundry' ? GILT : IRON);
  });
  make('bossdoor', TH, P => {
    leaf(true)(P);
    for (const u of [15, 48])
      for (let v = 22; v < 40; v++)
        for (let i = -5; i <= 5; i++) if (Math.abs(i) < (v < 25 ? 6 : v < 34 ? 4 : 2)) P.px(u + i, v, GILT, i < 0 ? 1.1 : 0.8);
  });
  const ring = (P, half, spring, top) =>
    P.each((u, v) => {
      const a = (u - 31.5) / half,
        open = Math.abs(a) <= 1 && v < spring + (top - spring) * Math.sqrt(1 - a * a);
      if (open) {
        P.cut(u, v);
        return;
      }
      const an = Math.atan2(Math.max(0, v - spring), u - 31.5),
        joint = v < spring ? v % 13 === 0 : Math.abs((an / 0.3) % 1) < 0.12;
      P.px(u, v, c, joint ? 0.5 : Math.abs(a) < 1.06 ? 1.25 : 1);
    });
  // The furniture of the rooms, painted when it is first seen. What was there before keeps its picture.
  for (const [n, [col, f, shines]] of Object.entries(STUFF))
    if (!T[n])
      Object.defineProperty(T, n, {
        configurable: true,
        get() {
          const P = new Paint();
          P.each((u, v) => P.px(u, v, col ? rgb(col) : c, f(u, v), shines ? 2 : 1));
          const value = P.done();
          Object.defineProperty(T, n, { value });
          return value;
        },
      });
  make('arch', TH, P => ring(P, 27, 42, 62));
  make('rib', TH, P => ring(P, 28.5, 50, 74));
  return T;
}
const ready = {};
const texOf = area => (ready[area] ||= Object.assign(goods(area), { area, walls: wallsOf(area), floors: floorsOf(area) }));

// ---------- billboards
const flat = (L, map, glow = '') => {
  L = finer(L, 2);
  const h = L.length,
    w = Math.max(...L.map(r => r.length)),
    d = new Uint32Array(w * h);
  L.forEach((r, j) =>
    [...r].forEach((ch, i) => {
      const c = map[ch];
      if (c) {
        const [a, b, q] = rgb(c);
        d[j * w + i] = (((glow.includes(ch) ? 2 : 1) << 24) | (q << 16) | (b << 8) | a) >>> 0;
      }
    }),
  );
  return { w, h, d, size: 0.5 };
};
const FIRES = [0, 1, 2, 3].map(k => {
  const L = FLAME.slice(k % 3 === 1 ? 1 : 0).map(r => (k & 1 ? [...r].reverse().join('') : r));
  return flat(k === 3 ? L.map((r, j) => (j < 3 ? '.' + r.slice(0, -1) : r)) : L, FIRE, 'yYw');
});
/** A tall lantern of bronze and glass, as { w, h, d }: dark and green with age, and then four pictures of it burning. */
const LANTERNS = [0, 1, 2, 3, 4].map(k => {
  const L = [
    '.......y.......',
    '......y.Y......',
    '......y.Y......',
    '.......Y.......',
    '......yyY......',
    '.....yyyYY.....',
    '....yyyyYYY....',
    '...yyyyyYYYY...',
    '.yyyyyyyYYYYYY.',
    '..YYYYYYYYYYY..',
    ...Array(10).fill('..y.........Y..'),
    '.yyyyyyyYYYYYY.',
    '..YYYYYYYYYYY..',
  ];
  for (let j = 0; j < 10; j++)
    L[10 + j] = [...L[10 + j]]
      .map((c, i) => {
        if (i < 3 || i > 11) return c;
        const u = j / 9,
          lean = Math.sin(k * 1.57 + u * 2) * (1 - u) * 1.3,
          d = Math.abs(i - 7 - lean) / (0.5 + 2.9 * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.8)));
        if (!k) return i === 7 && j > 6 ? 'x' : i - 3 === 8 - j || i - 3 === 9 - j ? 'g' : 'G';
        return u > 0.97 ? 'x' : d < 0.45 && u > 0.3 ? 'w' : d < 0.85 ? 'F' : d < 1.25 ? 'f' : (i + j) % 2 ? 'g' : 'G';
      })
      .join('');
  return flat(
    L,
    k
      ? { y: 'f0c060', Y: 'a8702c', G: 'b8641c', g: 'c87828', f: 'ffa038', F: 'ffe07a', w: 'fffbe8', x: '3a2418' }
      : { y: '8c9070', Y: '565c44', G: '222c38', g: '4a5c68', x: '1a1420' },
    'GgfFw',
  );
});
const PAPER = flat(['..wwwwww.', '.wTTTTw..', '.wwwwww..', 'wTTTww...', 'wwwwww...'], PAL);
/** The same paper before anybody has read it, propped up so that it is seen from far off. */
const PAGE = flat(
  [
    '.wwwwwww.',
    'wwwwwwwww',
    'wTTTTwwww',
    'wwwwwwwww',
    'wTTTTTTTw',
    'wwwwwwwww',
    'wTTTTTTww',
    'wwwwwwwww',
    'wTTTTTTTw',
    'wwwwwwwww',
    'wwwwwTTww',
    'ottttttto',
  ],
  PAL,
);
const STICK = flat(['MMMM', 'llLL', '.lL.', '.lL.', '.lL.', '.MM.', '..MM'], PAL),
  CANDLE = flat(['.F.', '.f.', '.w.', '.wt', '.wt', '.wt'], PAL, 'Ff'),
  STUB = flat(['.x.', '.wt', '.wt'], PAL),
  // A child in bed, with three colours of hair: awake, and asleep.
  CHILD = [
    ['uwxuuwxu', 'uwwuuwwu'],
    ['uuuuuuuu', 'ueeuueeu'],
  ].map(E =>
    ['54403a', '7a5a34', '2e2830'].map(h =>
      flat(['..hhhh..', '.hhhhhh.', 'hhhhhhhh', 'huuuuuuh', ...E, 'uuuuuuuu', '.uuUUuu.', '..uuuu..'], {
        h,
        u: 'b4c0a4',
        U: '7c8870',
        e: '5a644e',
        w: 'fbfae8',
        x: '1a1420',
      }),
    ),
  ),
  // What the water of the cistern has left of others.
  LIMBS = [
    ['.bb.....', 'bBbbbbb.', '.BbBBBbb', '......bB'],
    ['..bbb..', '.bbbbb.', '.bxbxb.', '.bbbbb.', '..bBb..'],
    ['b..b..b.', 'bb.bb.bb', '.bb.bb.b', '.BBBBBBB'],
    ['.....bb', 'bb..bbB', 'bBbbB..', '.B.....'],
  ].map(L => flat(L, { b: 'e6e0cc', B: 'a89c88', x: '1a1420' })),
  GAZE = flat(['e....e', 'e....e'], { e: 'ff5030' }, 'e'),
  foes = {};
const tiny = {};
/** A picture of the small animal of this area. */
function smallOf({ k, n, flip }) {
  const area = COATS[D.level.area] ? D.level.area : 'undercroft',
    { map, glow } = COATS[area];
  return (tiny[[area, k, n, flip]] ||= flat(
    SHAPES[k][n].map(r => (flip ? [...r].reverse().join('') : r)),
    map,
    glow,
  ));
}
/** An enemy, or a bell on its beam, as points. Eyes that glow are the only thing in an enemy that shines, so they are seen before the rest. */
const SHINES = [0x3c6aff, 0xffe88a, 0xff80c0];
function foeOf(kind, flip) {
  const key = kind + flip;
  if (foes[key]) return foes[key];
  let c;
  try {
    c = lives(kind) ? townsman(kind, { ...PAL }, { flip }) : sprite(kind, '', flip);
  } catch {
    c = sprite('skel', '', flip);
  }
  const { width: w, height: h } = c.hi,
    d = new Uint32Array(c.getContext('2d').getImageData(0, 0, w, h).data.buffer.slice(0));
  for (let i = 0; i < d.length; i++)
    d[i] = d[i] >>> 24 ? (d[i] & 0xffffff) | ((kind === 'chime' || SHINES.includes(d[i] & 0xffffff) ? 2 : 1) << 24) : 0;
  return (foes[key] = { w, h, d, size: 1 / c.fine });
}

// ---------- the picture
/** How many points of the picture lie on one dot of the screen's measure: two, or one on a computer that is too slow for that (see `drawWalk`). */
let plain = false,
  detail = FINE,
  PW = VW * detail,
  PH = VH * detail,
  PF = FOC * detail;
let img = null,
  out = null,
  zb = null,
  LW = 0,
  LH = 0,
  LR,
  LG,
  LB,
  vis = null,
  visNow = 0,
  hor = PH / 2,
  ex = 0,
  ey = 0,
  ez = EYE,
  ca = 1,
  sa = 0,
  SR = 0,
  SG = 0,
  SB = 0;
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => 0.12 + (v / 16) * 0.8),
  FT = 8,
  FN = FAR * FT + 2,
  fogL = new Float32Array(FN),
  fogR = new Float32Array(FN),
  fogG = new Float32Array(FN),
  fogB = new Float32Array(FN);
const pay = Float32Array.from(BAY);
/** One point: a colour, the light on it in steps, as the fight has it, and a trace of night blue. */
function lit(c, r, g, b, q) {
  let R = c & 255,
    G = (c >> 8) & 255,
    B = (c >> 16) & 255;
  if (c >>> 24 === 2) return (0xff000000 | c) >>> 0;
  R = 7 + ((R * ((r * 14 + q) | 0) * 19) >> 8);
  G = 6 + ((G * ((g * 14 + q) | 0) * 19) >> 8);
  B = 11 + ((B * ((b * 14 + q) | 0) * 19) >> 8);
  return (0xff000000 | ((B > 255 ? 255 : B) << 16) | ((G > 255 ? 255 : G) << 8) | (R > 255 ? 255 : R)) >>> 0;
}
/** The light at a place, smoothed between the points of the map of light. */
function lightAt(x, y) {
  const a = Math.max(0, x * LT - 0.5),
    b = Math.max(0, y * LT - 0.5),
    i = a | 0,
    j = b | 0,
    p = a - i,
    q = b - j,
    k = j * LW + i,
    A = (1 - p) * (1 - q),
    B = p * (1 - q),
    C = (1 - p) * q,
    E = p * q;
  SR = LR[k] * A + LR[k + 1] * B + LR[k + LW] * C + LR[k + LW + 1] * E;
  SG = LG[k] * A + LG[k + 1] * B + LG[k + LW] * C + LG[k + LW + 1] * E;
  SB = LB[k] * A + LB[k + 1] * B + LB[k + LW] * C + LB[k + LW + 1] * E;
}
/** Where the light of a lamp reaches, worked out the first time the party comes near. */
function reachOf(L) {
  const x0 = Math.max(0, Math.floor((L.x - L.R) * LT)),
    y0 = Math.max(0, Math.floor((L.y - L.R) * LT)),
    x1 = Math.min(D.w * LT, Math.ceil((L.x + L.R) * LT)),
    y1 = Math.min(D.h * LT, Math.ceil((L.y + L.R) * LT)),
    w = x1 - x0,
    d = new Float32Array(w * (y1 - y0)),
    own = cellOf(D, L.x, L.y);
  for (let j = y0; j < y1; j++)
    for (let i = x0; i < x1; i++) {
      const X = (i + 0.5) / LT,
        Y = (j + 0.5) / LT,
        q = Math.hypot(X - L.x, Y - L.y);
      if (q >= L.R) continue;
      const n = Math.ceil(q / 0.15);
      let ok = 1;
      for (let k = 1; k < n && ok; k++) {
        const c = cellOf(D, L.x + ((X - L.x) * k) / n, L.y + ((Y - L.y) * k) / n);
        if ((D.wall[c] || (D.doorAt[c] >= 0 && c !== own)) && q * (1 - k / n) > 0.36) ok = 0;
      }
      if (ok) d[(j - y0) * w + i - x0] = (1 - q / L.R) ** 1.7;
    }
  L.at = { x0, y0, w, h: y1 - y0, d };
}
/** How bright a lit lantern is: it flares up when it is lit, and then burns steadily. `since` is null until then. */
function kindled(S) {
  S.since ??= clock;
  const t = (clock - S.since) / 1000;
  return t > 2.4 ? 1 : t < 0.5 ? t * 3.2 : 1.6 - ((t - 0.5) / 1.9) * 0.6;
}
const flick = p => 0.9 + 0.08 * pulse(clock * 0.009 + p) + 0.07 * pulse(clock * 0.023 + p * 3.1),
  throb = () => 0.72 + 0.28 * pulse(clock / 620);
function colourOf(L) {
  const M = D.mood,
    f = flick(L.ph),
    k = (c, m) => [c[0] * m, c[1] * m, c[2] * m];
  switch (L.kind) {
    case 'torch':
      return k(M.lamp, f * 0.95);
    case 'bell':
      return D.level.rooms[L.room].cleared ? null : k(VIOLET, 1.1 * throb());
    case 'candle':
      return D.level.rooms[L.room].cleared ? k(M.lamp, f * 0.8) : null;
    case 'glass':
      return D.level.rooms[L.room].cleared ? null : k([0.7, 0.56, 0.3], 0.8);
    case 'door': {
      const d = D.doors[L.door],
        b = d.room >= 0 && hasBell(D.level.rooms[d.room]) ? 0.45 * throb() : 0;
      return d.open || b
        ? [M.lamp[0] * d.open * 0.36 + VIOLET[0] * b, M.lamp[1] * d.open * 0.36 + VIOLET[1] * b, M.lamp[2] * d.open * 0.36 + VIOLET[2] * b]
        : null;
    }
    case 'up':
      return k(M.dusk, 0.8);
    case 'down':
      return k(COLD, 0.6);
    case 'furnace':
      return k([1.3, 0.5, 0.14], f);
    case 'grate':
      return k([0.9, 0.32, 0.1], f);
    case 'lantern':
      return L.own.lit ? k([1.15, 0.82, 0.36], (0.94 + f * 0.06) * 1.25 * kindled(L.spot)) : null;
    case 'event':
      return L.own.used ? null : k([0.7, 0.48, 0.7], f * 0.6);
    case 'note':
      return L.own.used ? null : k([0.95, 0.7, 0.4], f * 0.6);
    case 'chest': {
      const v = holds(D, L.chest) ? stateAt(L.chest.since === null ? null : clock - L.chest.since).glow : 0;
      return v ? k([1.1, 0.8, 0.3], v) : null;
    }
    default:
      return null;
  }
}
function shine() {
  LR.fill(0);
  LG.fill(0);
  LB.fill(0);
  for (const L of D.lamps) {
    if (Math.hypot(L.x - ex, L.y - ey) > FAR + 1) continue;
    const c = colourOf(L);
    if (!c) continue;
    if (!L.at) reachOf(L);
    const { x0, y0, w, h, d } = L.at,
      [r, g, b] = c;
    for (let j = 0; j < h; j++) {
      let o = (y0 + j) * LW + x0,
        i = j * w;
      for (let k = 0; k < w; k++, o++, i++) {
        const v = d[i];
        if (v) {
          LR[o] += r * v;
          LG[o] += g * v;
          LB[o] += b * v;
        }
      }
    }
  }
  // Where many lamps meet the light stops growing but keeps its colour, as in the fight.
  const lo = Math.max(0, Math.floor((ey - FAR) * LT)) * LW,
    hi = Math.min(LH, Math.ceil((ey + FAR) * LT)) * LW;
  for (let o = lo; o < hi; o++) {
    const m = Math.max(LR[o], LG[o], LB[o]);
    if (m > 0.55) {
      const k = (0.55 + (m - 0.55) * 0.3) / m;
      LR[o] *= k;
      LG[o] *= k;
      LB[o] *= k;
    }
  }
  const [a, b, c] = D.mood.amb,
    f = flick(3);
  for (let i = 0; i < FN; i++) {
    const t = i / FT,
      dark = Math.exp(-t / 6.5),
      hand = (f * 0.6) / (1 + t * t * 0.26);
    fogL[i] = Math.exp(-t / 17);
    fogR[i] = a * dark + hand;
    fogG[i] = b * dark + hand * 0.74;
    fogB[i] = c * dark + hand * 0.46;
  }
}
const mipFor = t => (t > 11 ? 2 : t > 5.5 ? 1 : 0) + (detail === 1);

/** An upright strip of wall in column c between two heights. The first and last rows are cut to what is still open. */
function strip(c, t, lo, hi, u, tex, y0, y1, dim) {
  const T = tex[mipFor(t)],
    a = Math.max(y0, Math.ceil(hor - ((hi - ez) * PF) / t - 0.5)),
    b = Math.min(y1, Math.ceil(hor - ((lo - ez) * PF) / t - 0.5));
  if (a >= b) return;
  const k = Math.min(FN - 1, (t * FT) | 0),
    r = (SR * fogL[k] + fogR[k]) * dim,
    G = (SG * fogL[k] + fogG[k]) * dim,
    B = (SB * fogL[k] + fogB[k]) * dim,
    col = Math.min(T.w - 1, (u * T.w) | 0) * T.h,
    d = T.d,
    top = T.h - 1;
  const dv = (t / PF) * T.k;
  let v = (ez + ((hor - a - 0.5) * t) / PF) * T.k + (T.k << 1),
    o = a * PW + c;
  const wrap = T.k << 1;
  for (let y = a; y < b; y++, o += PW, v -= dv) {
    let q = (v | 0) - wrap;
    if (q < 0) q += wrap;
    else if (q > top) q = top;
    out[o] = lit(d[col + q], r, G, B, pay[((y & 3) << 2) | (c & 3)]);
    zb[o] = t;
  }
}
/** Like strip, for a wall with hollows in it: each point is followed into the wall until it meets something, so niches and what lies in them shift as the party walks by.
 *  `along` and `away` say how far the ray goes along the wall and from the eye for each square that it goes in. */
function hollows(c, t, lo, hi, u, tex, y0, y1, dim, along, away) {
  const T = tex[mipFor(t)],
    a = Math.max(y0, Math.ceil(hor - ((hi - ez) * PF) / t - 0.5)),
    b = Math.min(y1, Math.ceil(hor - ((lo - ez) * PF) / t - 0.5));
  if (a >= b) return;
  const k = Math.min(FN - 1, (t * FT) | 0),
    r = (SR * fogL[k] + fogR[k]) * dim,
    G = (SG * fogL[k] + fogG[k]) * dim,
    B = (SB * fogL[k] + fogB[k]) * dim,
    H = TH * 2,
    Z = tex.z,
    rear = tex.rear,
    deep = tex.deep,
    less = mipFor(t),
    d = T.d,
    U = Math.min(127.99, u * 128),
    dv = (t / PF) * 128,
    du = along * 128,
    most = Math.abs(du),
    rate = deep < SHALLOW ? 0.4 : 0.7;
  let v = (ez + ((hor - a - 0.5) * t) / PF) * 128,
    o = a * PW + c;
  for (let y = a; y < b; y++, o += PW, v -= dv) {
    const V = v < 0 ? v + 256 : v >= H ? H - 0.01 : v;
    let i = U | 0,
      j = V | 0,
      m = 1,
      behind = false;
    if (Z[i * H + j] > 0) {
      // Steps of a point or two of the picture, so that nothing thin is stepped over. Far away the points are larger, and rows of bones need fewer.
      const w = ((hor - y - 0.5) / PF) * away * 128,
        n = Math.max(3, Math.ceil(Math.max(most, w < 0 ? -w : w) * deep * rate) >> less),
        e = deep / n,
        eu = du * e,
        ew = w * e;
      for (let q = 1, s = e, X = U + eu, Y = V + ew; q <= n; q++, s += e, X += eu, Y += ew) {
        // Past the edge of the square the picture goes on from its other side, so that rows of bones meet without a gap.
        const I = Math.floor(X) & 127,
          J = Y < 0 ? 0 : Y > H - 1 ? H - 1 : Y | 0,
          p = I * H + J,
          z = Z[p];
        i = I;
        j = J;
        if (z > s + 1e-6) continue;
        const r = rear[p];
        if (r && s - e > r) {
          behind = true;
          continue;
        }
        behind = false;
        // It met a front that faces the party, or the flank of something: the sill below is bright, the sides and the arch are dark.
        if (z < s - e - 0.02) m = z > 0 ? 0.7 : (w < 0 && Z[p + 3] > 0 ? 1.05 : 0.55) * (1 - (0.5 * s) / DEEP);
        break;
      }
    }
    out[o] = lit(behind ? tex.back[i * H + j] : d[(i >> less) * T.h + (j >> less)], r * m, G * m, B * m, pay[((y & 3) << 2) | (c & 3)]);
    zb[o] = t;
  }
}
function level(c, rx, ry, z, tex, y0, y1) {
  const h = (ez - z) * PF,
    X = c & 3;
  let o = y0 * PW + c;
  for (let y = y0; y < y1; y++, o += PW) {
    const t = h / (y + 0.5 - hor),
      x = ex + rx * t,
      yy = ey + ry * t,
      T = tex[(t > 7 ? 2 : t > 3.6 ? 1 : 0) + (detail === 1)],
      k = (t * FT) | 0,
      q = pay[((y & 3) << 2) | X],
      f = fogL[k],
      u = ((x - Math.floor(x)) * T.w) | 0,
      v = ((yy - Math.floor(yy)) * T.h) | 0;
    const i = ((yy * LT + q - 0.5) | 0) * LW + ((x * LT + pay[((y & 3) << 2) | ((X + 2) & 3)] - 0.5) | 0);
    out[o] = lit(T.d[u * T.h + v], LR[i] * f + fogR[k], LG[i] * f + fogG[k], LB[i] * f + fogB[k], q);
    zb[o] = t;
  }
}
/** Walls, floors and ceilings: one ray for each column, from square to square, so that floors may lie at different heights. */
function halls(T) {
  const { w, h, wall, mask, floor, ceil, roomAt, ground, face } = D;
  for (let c = 0; c < PW; c++) {
    const s = (c + 0.5 - PW / 2) / PF,
      rx = ca - sa * s,
      ry = sa + ca * s,
      sx = rx < 0 ? -1 : 1,
      sy = ry < 0 ? -1 : 1,
      tx = Math.abs(1 / rx),
      ty = Math.abs(1 / ry);
    let mx = Math.floor(ex),
      my = Math.floor(ey),
      nx = (rx < 0 ? ex - mx : mx + 1 - ex) * tx,
      ny = (ry < 0 ? ey - my : my + 1 - ey) * ty,
      y0 = 0,
      y1 = PH;
    for (let turn = 0; turn < 64; turn++) {
      const i = my * w + mx,
        f = floor[i],
        q = ceil[i],
        side = nx < ny,
        t = Math.max(NEAR, side ? nx : ny),
        R = roomAt[i];
      vis[i] = visNow;
      if (t >= FAR) {
        for (let y = y0, o = y0 * PW + c; y < y1; y++, o += PW) {
          out[o] = 0xff0b0607;
          zb[o] = FAR;
        }
        break;
      }
      const a = Math.min(y1, Math.max(y0, Math.ceil(hor + ((ez - f) * PF) / t - 0.5)));
      if (a < y1) {
        level(c, rx, ry, f, T.floors[ground[i]], a, y1);
        y1 = a;
      }
      const b = Math.max(y0, Math.min(y1, Math.ceil(hor - ((q - ez) * PF) / t - 0.5)));
      if (b > y0) {
        level(c, rx, ry, q, T.floors[R >= 0 ? 7 : 6], y0, b);
        y0 = b;
      }
      const px = side ? mx + sx : mx,
        py = side ? my : my + sy,
        j = py * w + px,
        k = side ? (sx > 0 ? 0 : 1) : sy > 0 ? 2 : 3,
        off = px < 0 || py < 0 || px >= w || py >= h;
      if (y0 >= y1) break;
      const hx = ex + rx * t,
        hy = ey + ry * t,
        m = side ? hy : hx;
      let u = m - Math.floor(m);
      if (k === 1 || k === 2) u = 1 - u;
      const dim = side ? 1 : 0.86;
      const shut = off || wall[j] || !(mask[j] & (1 << k)) || !(mask[i] & (1 << (k ^ 1)));
      if (shut || floor[j] > f || ceil[j] < q) lightAt(hx - (side ? sx * 0.13 : 0), hy - (side ? 0 : sy * 0.13));
      if (shut) {
        const tex = wallOf(T, off || !wall[j] ? 0 : face[j * 4 + k]);
        if (tex.z && !(plain && tex.deep < SHALLOW))
          hollows(c, t, f, q, u, tex, y0, y1, dim, (side ? ry * tx : rx * ty) * (k === 1 || k === 2 ? -1 : 1), side ? tx : ty);
        else strip(c, t, f, q, u, tex, y0, y1, dim);
        break;
      }
      if (floor[j] > f) {
        const n = Math.min(y1, Math.max(y0, Math.ceil(hor + ((ez - floor[j]) * PF) / t - 0.5)));
        strip(c, t, f, floor[j], u, T.slab, n, y1, dim);
        y1 = n;
      }
      if (ceil[j] < q) {
        const n = Math.max(y0, Math.min(y1, Math.ceil(hor - ((ceil[j] - ez) * PF) / t - 0.5)));
        strip(c, t, ceil[j], q, u, T.walls[0], y0, n, dim);
        y0 = n;
      }
      if (y0 >= y1) break;
      if (side) {
        nx += tx;
        mx += sx;
      } else {
        ny += ty;
        my += sy;
      }
    }
  }
}
const depthOf = (x, y) => (x - ex) * ca + (y - ey) * sa,
  sideOf = (x, y) => (y - ey) * ca - (x - ex) * sa;
/** Upright pictures that are not part of the grid: arches, ribs, the leaves of doors. */
function sheet(F, tex, z1, u0 = 0, u1 = 1) {
  const az = depthOf(F.ax, F.ay),
    bz = depthOf(F.bx, F.by),
    ax = sideOf(F.ax, F.ay),
    bx = sideOf(F.bx, F.by);
  if (Math.max(az, bz) < NEAR || Math.min(az, bz) > 18) return;
  const at = (x, z) => PW / 2 + (x / z) * PF;
  let lo = 0,
    hi = PW - 1;
  if (az > 0.1 && bz > 0.1) {
    lo = Math.max(0, Math.floor(Math.min(at(ax, az), at(bx, bz))));
    hi = Math.min(PW - 1, Math.ceil(Math.max(at(ax, az), at(bx, bz))));
  }
  const mx = (F.ax + F.bx) / 2,
    my = (F.ay + F.by) / 2,
    d = Math.hypot(ex - mx, ey - my) || 1;
  for (let c = lo; c <= hi; c++) {
    const s = (c + 0.5 - PW / 2) / PF,
      k = (s * az - ax) / (bx - ax - s * (bz - az));
    if (!(k >= 0 && k <= 1)) continue;
    const t = az + (bz - az) * k;
    if (t < NEAR || t > FAR) continue;
    const X = F.ax + (F.bx - F.ax) * k,
      Y = F.ay + (F.by - F.ay) * k;
    lightAt(X + ((ex - mx) / d) * 0.15, Y + ((ey - my) / d) * 0.15);
    over(c, t, 0, z1, u0 + (u1 - u0) * k, tex, 1, 0);
  }
}
/** Like strip, but something nearer may already be there, and holes show what is behind. */
function over(c, t, lo, hi, u, tex, dim, base) {
  const T = tex[mipFor(t)],
    a = Math.max(0, Math.ceil(hor - ((hi - ez) * PF) / t - 0.5)),
    b = Math.min(PH, Math.ceil(hor - ((lo - ez) * PF) / t - 0.5));
  if (a >= b) return;
  const k = Math.min(FN - 1, (t * FT) | 0),
    r = (SR * fogL[k] + fogR[k]) * dim,
    G = (SG * fogL[k] + fogG[k]) * dim,
    B = (SB * fogL[k] + fogB[k]) * dim,
    col = Math.min(T.w - 1, (u * T.w) | 0) * T.h,
    dv = (t / PF) * T.k,
    d = T.d;
  let v = (ez - base + ((hor - a - 0.5) * t) / PF) * T.k,
    o = a * PW + c;
  for (let y = a; y < b; y++, o += PW, v -= dv)
    if (t < zb[o]) {
      const q = d[col + (v <= 0 ? 0 : v >= T.h ? T.h - 1 : v | 0)];
      if (q >>> 24) {
        out[o] = lit(q, r, G, B, pay[((y & 3) << 2) | (c & 3)]);
        zb[o] = t;
      }
    }
}
/** A box or a drum standing in the room, with its sides and its top or underside. */
function block(S, T) {
  const drumlike = S.k === 'drum',
    cx = drumlike ? S.x : (S.x0 + S.x1) / 2,
    cy = drumlike ? S.y : (S.y0 + S.y1) / 2,
    rad = drumlike ? S.r : Math.hypot(S.x1 - S.x0, S.y1 - S.y0) / 2,
    z = depthOf(cx, cy);
  if (z < -rad || z > 17) return;
  const x = sideOf(cx, cy);
  if (Math.abs(x) - rad * 1.7 > z * 0.82 + 0.2) return;
  let lo = 0,
    hi = PW - 1;
  if (z - rad > 0.15) {
    const m = (x / z) * PF + PW / 2,
      e = (rad * PF) / (z - rad) + 2;
    lo = Math.max(0, Math.floor(m - e - ((Math.abs(x) * rad) / z / (z - rad)) * PF));
    hi = Math.min(PW - 1, Math.ceil(m + e + ((Math.abs(x) * rad) / z / (z - rad)) * PF));
  }
  const tex = T[S.tex],
    cap = T[S.top === 'slab' ? 'slabtop' : S.top === 'iron' ? 'slabtop' : S.top];
  lightAt(
    cx + ((ex - cx) / (Math.hypot(ex - cx, ey - cy) || 1)) * (rad + 0.1),
    cy + ((ey - cy) / (Math.hypot(ex - cx, ey - cy) || 1)) * (rad + 0.1),
  );
  const r0 = SR,
    g0 = SG,
    b0 = SB,
    up = ez > S.z1,
    under = ez < S.z0;
  for (let c = lo; c <= hi; c++) {
    const s = (c + 0.5 - PW / 2) / PF,
      rx = ca - sa * s,
      ry = sa + ca * s;
    let t0, t1, u, dim;
    if (drumlike) {
      const A = rx * rx + ry * ry,
        B = (ex - S.x) * rx + (ey - S.y) * ry,
        C = (ex - S.x) ** 2 + (ey - S.y) ** 2 - S.r * S.r,
        q = B * B - A * C;
      if (q <= 0) continue;
      const e = Math.sqrt(q);
      t0 = (-B - e) / A;
      t1 = (-B + e) / A;
      const n = Math.atan2(ey + ry * t0 - S.y, ex + rx * t0 - S.x),
        across = Math.sqrt(q / (S.r * S.r * A));
      u = (n / TAU + 1) * Math.max(1, Math.round(S.r * TAU));
      u -= Math.floor(u);
      const left = rx * (ey - S.y) - ry * (ex - S.x) > 0 ? -1 : 1;
      dim = 0.42 + 0.62 * across + left * 0.16 * (1 - across);
    } else {
      const a = (S.x0 - ex) / rx,
        b = (S.x1 - ex) / rx,
        p = (S.y0 - ey) / ry,
        q = (S.y1 - ey) / ry,
        ax = Math.min(a, b),
        ay = Math.min(p, q);
      t0 = Math.max(ax, ay);
      t1 = Math.min(Math.max(a, b), Math.max(p, q));
      if (t0 >= t1) continue;
      const m = ax > ay ? ey + ry * t0 - S.y0 : ex + rx * t0 - S.x0;
      u = m - Math.floor(m);
      dim = ax > ay ? 1 : 0.8;
    }
    if (t1 < NEAR) continue;
    SR = r0;
    SG = g0;
    SB = b0;
    if (t0 > NEAR) over(c, t0, S.z0, S.z1, u, tex, dim, S.z0);
    if (up || under) {
      const Z = up ? S.z1 : S.z0,
        h = (ez - Z) * PF,
        near = Math.max(t0, NEAR),
        p = Math.ceil(hor + h / (up ? t1 : near) - 0.5),
        q = Math.ceil(hor + h / (up ? near : t1) - 0.5),
        P = cap[mipFor(t0)],
        w = drumlike ? S.r * 2 : S.x1 - S.x0,
        d = drumlike ? S.r * 2 : S.y1 - S.y0,
        X0 = drumlike ? S.x - S.r : S.x0,
        Y0 = drumlike ? S.y - S.r : S.y0;
      for (let y = Math.max(0, p), o = y * PW + c; y < Math.min(PH, q); y++, o += PW) {
        const t = h / (y + 0.5 - hor);
        if (t >= zb[o] || t <= 0) continue;
        const k = Math.min(FN - 1, (t * FT) | 0),
          U = clamp((((ex + rx * t - X0) / w) * P.w) | 0, 0, P.w - 1),
          V = clamp((((ey + ry * t - Y0) / d) * P.h) | 0, 0, P.h - 1),
          m = under ? 0.5 : 1.1;
        out[o] = lit(
          P.d[U * P.h + V],
          (r0 * fogL[k] + fogR[k]) * m,
          (g0 * fogL[k] + fogG[k]) * m,
          (b0 * fogL[k] + fogB[k]) * m,
          pay[((y & 3) << 2) | (c & 3)],
        );
        zb[o] = t;
      }
    }
  }
}
/** A chest, face by face, and the gold that rises out of it. */
function chest(C) {
  const z = depthOf(C.x, C.y);
  if (z < -0.5 || z > 17 || Math.abs(sideOf(C.x, C.y)) > z * 0.82 + 0.9) return;
  const q = Math.hypot(ex - C.x, ey - C.y) || 1,
    age = C.since === null ? null : clock - C.since,
    S = stateAt(age),
    got = gotOf(D, C);
  lightAt(C.x + ((ex - C.x) / q) * 0.25, C.y + ((ey - C.y) / q) * 0.25);
  const light = [SR, SG, SB];
  for (const F of facesOf(S, heapOf(got.gold))) facet(F, C, light);
  if (age === null || age > endOf(got)) return;
  loose(C, S, got, age);
  if (!got.gold) return;
  const [from, to] = TIMES.loot,
    N = 16;
  // The coins fly one after the other to the hands of the party, just below the picture.
  for (let i = 0; i < N; i++) {
    const k = (age - from - (i / N) * (to - from - 420)) / 420;
    if (i > got.gold || k <= 0 || k >= 1) continue;
    const s = (hash(i, 1) - 0.5) * 0.4,
      m = k * k * (3 - 2 * k),
      hx = ex + ca * 0.3,
      hy = ey + sa * 0.3;
    const x = C.x + C.dy * s,
      y = C.y - C.dx * s;
    board(
      COINS[Math.floor(clock / 60 + i) % 4],
      x + (hx - x) * m,
      y + (hy - y) * m,
      C.z + 0.16 + (ez - 0.32 - C.z - 0.16) * m + Math.sin(Math.PI * k) * 0.16,
      0.007,
      { bright: 1.5, bias: 0.02 },
    );
  }
  if (S.glow > 0.5)
    for (let i = 0; i < 5; i++) {
      const k = (clock / 700 + hash(i, 2)) % 1,
        n = Math.floor(clock / 700 + hash(i, 2)),
        s = (hash(i, n) - 0.5) * 0.44,
        d = (hash(i, n, 7) - 0.5) * 0.16;
      if (k < 0.4) speck(C.x + C.dy * s + C.dx * d, C.y - C.dx * s + C.dy * d, C.z + 0.17, 0xffd0ffff, 2);
    }
  halo(C.x, C.y, C.z + 0.26, 0.5, [1, 0.75, 0.25], 0.55 * S.glow);
}
/** Potions and a find stand in the gold until they are lifted out: the same pictures as in the shop and on the page of whoever wears them. */
function loose(C, S, got, age) {
  const bed = 0.03 + 0.115 * S.gold * heapOf(got.gold),
    hx = ex + ca * 0.3,
    hy = ey + sa * 0.3,
    put = (kind, key, s, d, size, high) => {
      const L = liftAt(age, kind);
      if (!L) return null;
      const P = thingOf(key),
        x0 = C.x + C.dy * s + C.dx * d,
        y0 = C.y - C.dx * s + C.dy * d,
        z0 = C.z + bed - size * 0.12,
        w = 1 - L.out;
      const x = x0 * w + hx * L.out,
        y = y0 * w + hy * L.out,
        z = (z0 + (C.z + high - z0) * L.up) * w + (ez - 0.45) * L.out;
      board(P, x, y, z, size / (P.h * P.size), { bright: 1.5, bias: 0.02 });
      return { x, y, z: z + size / 2, up: L.up * w };
    };
  // Beside a find the bottles make room for it.
  const n = Math.min(3, got.potions);
  for (let i = 0; i < n; i++)
    put('potion', 'potion', got.find ? [-0.19, 0.19, -0.1][i] : (i - (n - 1) / 2) * 0.15, got.find ? 0.02 : 0, 0.15, 0.25);
  if (!got.find) return;
  const at = put('find', got.pic || picOf(got.find), 0, -0.02, 0.23, 0.22);
  if (!at) return;
  const c = Object.values(GEAR[got.find].pal)[0] || 'ffd860';
  halo(
    at.x,
    at.y,
    at.z,
    0.34,
    rgb(c).map(v => v / 255),
    0.2 + 0.3 * at.up,
  );
}
const things = {};
/** A picture from the buttons and the character page, as points. */
function thingOf(key) {
  if (things[key]) return things[key];
  const { width: w, height: h } = emblem(key).hi,
    c = emblem(key),
    d = new Uint32Array(c.getContext('2d').getImageData(0, 0, w, h).data.buffer.slice(0));
  for (let i = 0; i < d.length; i++) d[i] = d[i] >>> 24 ? (d[i] & 0xffffff) | (1 << 24) : 0;
  return (things[key] = { w, h, d, size: 1 / c.fine });
}
const COINS = [
  ['.yyy.', 'ywYYo', 'yYyYo', 'yYYYo', '.ooo.'],
  ['.yy.', 'ywYo', 'yYYo', 'yYYo', '.oo.'],
  ['yo', 'wo', 'yo', 'yo', 'yo'],
  ['.yy.', 'yYwo', 'yYYo', 'yYYo', '.oo.'],
].map(L => flat(L, { y: 'ffe07a', w: 'fffbe0', Y: 'e8b040', o: 'a06820' }));
/** One flat face of a chest, cut off where it would reach behind the eyes. Its picture and depth are worked out point by point from the plane it lies in. */
function facet(F, C, light) {
  const { dx, dy } = C,
    turn = ([s, d, z]) => {
      const x = dy * s + dx * d,
        y = dy * d - dx * s;
      return [y * ca - x * sa, x * ca + y * sa, z];
    },
    mx = sideOf(C.x, C.y),
    mz = depthOf(C.x, C.y),
    mh = C.z - ez,
    at = p => {
      const q = turn(p);
      return [q[0] + mx, q[1] + mz, q[2] + mh];
    };
  const O = at(F.o),
    U = turn(F.u),
    V = turn(F.v),
    n = turn(F.n),
    nl = Math.hypot(...n),
    dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    facing = -dot3(n, O),
    tex = facing > 0 ? F.tex : F.back;
  if (!tex || Math.abs(facing) < 1e-9) return;
  const P = F.p.map(at),
    L = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i],
      b = P[(i + 1) % P.length];
    if (a[1] >= NEAR) L.push(a);
    if (a[1] >= NEAR !== b[1] >= NEAR) {
      const k = (NEAR - a[1]) / (b[1] - a[1]);
      L.push([a[0] + (b[0] - a[0]) * k, NEAR, a[2] + (b[2] - a[2]) * k]);
    }
  }
  if (L.length < 3) return;
  const E = L.map(([x, t, z]) => [PW / 2 + (x / t) * PF, hor - (z / t) * PF]),
    NO = dot3(n, O),
    uu = dot3(U, U),
    vv = dot3(V, V),
    T = tex[mz > 5 ? 2 : mz > 2.5 / (3 - detail) ? 1 : 0],
    from = F.from || 0,
    share = F.share || 1;
  // The party carries the light, so a face is brightest when it looks at the party.
  const dim = 0.5 + (0.5 * Math.abs(facing)) / nl / (Math.hypot(...O) || 1) + (0.16 * n[2]) / nl,
    w = F.warm || 0,
    k = Math.min(FN - 1, (Math.max(0, mz) * FT) | 0),
    r = (light[0] * fogL[k] + fogR[k]) * dim + w * 0.5,
    G = (light[1] * fogL[k] + fogG[k]) * dim + w * 0.36,
    B = (light[2] * fogL[k] + fogB[k]) * dim + w * 0.12;
  const y0 = Math.max(0, Math.ceil(Math.min(...E.map(p => p[1])) - 0.5)),
    y1 = Math.min(PH, Math.ceil(Math.max(...E.map(p => p[1])) - 0.5));
  for (let y = y0; y < y1; y++) {
    let a = 1e9,
      b = -1e9;
    const Y = y + 0.5;
    for (let i = 0; i < E.length; i++) {
      const p = E[i],
        q = E[(i + 1) % E.length];
      if (p[1] <= Y === q[1] <= Y) continue;
      const x = p[0] + ((q[0] - p[0]) * (Y - p[1])) / (q[1] - p[1]);
      if (x < a) a = x;
      if (x > b) b = x;
    }
    const h = (hor - Y) / PF,
      c1 = Math.min(PW, Math.ceil(b - 0.5));
    for (let c = Math.max(0, Math.ceil(a - 0.5)), o = y * PW + c; c < c1; c++, o++) {
      const s = (c + 0.5 - PW / 2) / PF,
        t = NO / (n[0] * s + n[1] + n[2] * h);
      if (!(t > 0) || t >= zb[o]) continue;
      const px = s * t - O[0],
        py = t - O[1],
        pz = h * t - O[2],
        u = clamp((px * U[0] + py * U[1] + pz * U[2]) / uu, 0, 0.9999),
        v = clamp(from + ((px * V[0] + py * V[1] + pz * V[2]) / vv) * share, 0, 0.9999);
      out[o] = lit(T.d[((v * T.h) | 0) * T.w + ((u * T.w) | 0)], r, G, B, pay[((y & 3) << 2) | (c & 3)]);
      zb[o] = t;
    }
  }
}
/** The burning lantern as a picture for a screen, with the point at its middle. */
export function lanternOn(x, y, size, on = true) {
  const P = LANTERNS[on ? 1 + (Math.floor(ui.now / 170) % 4) : 0];
  size /= 2;
  for (let j = 0; j < P.h; j++)
    for (let i = 0; i < P.w; i++) {
      const c = P.d[j * P.w + i];
      if (c)
        dot(
          Math.round(x - (P.w * size) / 2) + i * size,
          Math.round(y - (P.h * size) / 2) + j * size,
          size,
          size,
          '#' +
            ((c >>> 0) & 255).toString(16).padStart(2, 0) +
            ((c >>> 8) & 255).toString(16).padStart(2, 0) +
            ((c >>> 16) & 255).toString(16).padStart(2, 0),
        );
    }
}
/** A flat picture that always faces the party. `px` is the size of one of its points. */
function board(P, x, y, z, px, o = {}) {
  px *= P.size || 1;
  const t = depthOf(x, y);
  if (t < 0.15 || t > 20) return;
  const k = PF / t,
    w = P.w * px * k,
    h = P.h * px * k,
    m = PW / 2 + sideOf(x, y) * k,
    x0 = m - w / 2,
    y1 = hor - (z - ez) * k,
    y0 = y1 - h;
  if (x0 > PW || x0 + w < 0) return;
  lightAt(x, y);
  // Enemies in a dark room can still be made out from the door.
  if (o.least) {
    SR = Math.max(SR, o.least);
    SG = Math.max(SG, o.least);
    SB = Math.max(SB, o.least);
  }
  const f = Math.min(FN - 1, (t * FT) | 0),
    b = o.bright || 1,
    r = (SR * fogL[f] + fogR[f]) * b,
    G = (SG * fogL[f] + fogG[f]) * b,
    B = (SB * fogL[f] + fogB[f]) * b,
    near = t - (o.bias ?? 0.12),
    s = P.w / w,
    d = P.d,
    dark = o.fade ?? 1;
  for (let c = Math.max(0, Math.ceil(x0 - 0.5)); c < Math.min(PW, x0 + w - 0.5); c++) {
    const u = ((c + 0.5 - x0) * s) | 0;
    for (let Y = Math.max(0, Math.ceil(y0 - 0.5)); Y < Math.min(PH, y1 - 0.5); Y++) {
      const q = Y * PW + c;
      if (near >= zb[q]) continue;
      const e = d[(((Y + 0.5 - y0) * s) | 0) * P.w + u],
        n = pay[((Y & 3) << 2) | (c & 3)];
      if (!e || (dark < 1 && n > dark)) continue;
      out[q] = lit(e, r, G, B, n);
      zb[q] = t;
    }
  }
}
/** How the surface of water rises and falls, as a pattern that repeats without a seam. */
const WAVES = Float32Array.from({ length: 128 * 128 }, (_, i) => {
  const x = ((i & 127) / 128) * TAU,
    y = ((i >> 7) / 128) * TAU;
  return (Math.sin(x * 3 + Math.sin(y * 2) * 1.6) + Math.sin(y * 5 + Math.sin(x * 2) * 1.2) + Math.sin(x * 4 - y * 3)) / 3;
});
/** The black water of the cistern. It hides what is in it the more the further down that lies, and shows the walls upside down. It is drawn over everything else in the room. */
function water(P) {
  let open = false;
  for (let y = P.y0; y < P.y1 && !open; y++) for (let x = P.x0; x < P.x1 && !open; x++) open = vis[y * D.w + x] === visNow;
  const up = ez - P.z;
  if (!open || up <= 0) return;
  // How far away the wall behind each column is, looking straight ahead.
  const row = clamp(Math.round(hor), 0, PH - 1) * PW,
    now = tick(clock),
    s1 = (now * 0.0045) | 0,
    s2 = (now * 0.0031) | 0,
    pull = ebbing() === P ? 1 : 0,
    mx = (P.x0 + P.x1) / 2,
    my = (P.y0 + P.y1) / 2,
    first = Math.max(0, Math.ceil(hor + 0.5));
  // From the bottom of the picture upwards, so that what is mirrored has not been painted over yet.
  for (let y = PH - 1; y >= first; y--) {
    const t = (up * PF) / (y + 0.5 - hor);
    if (t > FAR) break;
    const k = Math.min(FN - 1, (t * FT) | 0),
      flatly = 1 - Math.min(1, up / t),
      mirror = 0.16 + 0.62 * flatly * flatly;
    for (let c = 0, o = y * PW; c < PW; c++, o++) {
      const s = (c + 0.5 - PW / 2) / PF,
        X = ex + (ca - sa * s) * t,
        Y = ey + (sa + ca * s) * t;
      if (X < P.x0 || Y < P.y0 || X >= P.x1 || Y >= P.y1 || t >= zb[o]) continue;
      const u = (X * 26) | 0,
        v = (Y * 26) | 0;
      let n = WAVES[(((v + s1) & 127) << 7) | ((u + s2) & 127)] + WAVES[(((v * 2 - s2) & 127) << 7) | ((u * 2 - s1) & 127)];
      if (pull) n += Math.sin(Math.hypot(X - mx, Y - my) * 11 + Math.atan2(Y - my, X - mx) * 2 + now / 170) * 0.9;
      const p = pay[((y & 3) << 2) | (c & 3)],
        c2 = clamp((c + (n * 5 * detail) / (1 + t)) | 0, 0, PW - 1),
        far = zb[row + c2];
      // What stands at the far wall as high over the water as the line of sight goes under it.
      let m = 0;
      if (far > t && far < FAR) {
        const q = (hor + ((ez - P.z - (up * (far - t)) / t) * PF) / far + n * 2.4 * detail) | 0;
        if (q >= 0 && q < y) m = out[q * PW + c2];
      }
      const under = 1 - Math.exp(-(zb[o] - t + 0.02) * 7),
        a = out[o],
        i = ((Y * LT) | 0) * LW + ((X * LT) | 0),
        glint = n > 1.12 ? 0.5 : 0,
        dark = fogL[k];
      let R = (a & 255) * 0.75 * (1 - under) + (9 + LR[i] * 14 * dark) * under,
        G = ((a >> 8) & 255) * 0.85 * (1 - under) + (17 + LG[i] * 26 * dark) * under,
        B = ((a >> 16) & 255) * 0.9 * (1 - under) + (27 + LB[i] * 40 * dark) * under;
      R += ((m & 255) * 0.85 - R) * mirror + LR[i] * 90 * glint * dark;
      G += (((m >> 8) & 255) * 0.9 - G) * mirror + LG[i] * 100 * glint * dark;
      B += (((m >> 16) & 255) - B) * mirror + LB[i] * 120 * glint * dark;
      // In steps, like everything else.
      const step = q => Math.min(255, ((q / 9 + p) | 0) * 9);
      out[o] = (0xff000000 | (step(B) << 16) | (step(G) << 8) | step(R)) >>> 0;
      zb[o] = t;
    }
  }
  // Now and then two small green lights look up out of it.
  if (P.R.flooded) {
    const n = Math.floor(clock / 9000),
      w = (clock % 9000) / 1000;
    if (w > 3 && w < 6.4 && !(w > 4.6 && w < 4.75)) {
      const x = P.x0 + 1.2 + hash(n, 1, 90) * (P.x1 - P.x0 - 2.4) + w * 0.06,
        y = P.y0 + 1 + hash(n, 2, 90) * (P.y1 - P.y0 - 2),
        z = P.z + 0.012;
      for (const q of [-0.05, 0.05]) speck(x - sa * q, y + ca * q, z, 0xff90ffc8, depthOf(x, y) < 4 ? 2 : 1);
    }
  }
}
/** Light in the air round a flame. It is added to what is already there, a little less at each step outwards. */
function halo(x, y, z, size, tint, power) {
  const t = depthOf(x, y);
  if (t < 0.2 || t > 18) return;
  const k = PF / t;
  bloom(PW / 2 + sideOf(x, y) * k, hor - (z - ez) * k, Math.min(85 * detail, size * k), tint, power * Math.exp(-t / 14), t - 0.5);
}
function bloom(m, n, R, [r, g, b], power, t) {
  const a = Math.max(0, Math.floor(m - R)),
    e = Math.min(PW, m + R),
    i = Math.max(0, Math.floor(n - R)),
    j = Math.min(PH, n + R),
    p = power * 255;
  for (let Y = i; Y < j; Y++)
    for (let X = a; X < e; X++) {
      const d = ((X - m) ** 2 + (Y - n) ** 2) / (R * R),
        o = Y * PW + X;
      if (d >= 1 || t > zb[o]) continue;
      const v = ((((1 - d) * (1 - d) * 7 + pay[((Y & 3) << 2) | (X & 3)]) | 0) / 7) * p;
      if (v < 1) continue;
      const c = out[o];
      out[o] =
        (0xff000000 |
          (Math.min(255, ((c >> 16) & 255) + b * v) << 16) |
          (Math.min(255, ((c >> 8) & 255) + g * v) << 8) |
          Math.min(255, (c & 255) + r * v)) >>>
        0;
    }
}
function speck(x, y, z, c, size = 1, thin = 1) {
  size *= detail;
  const t = depthOf(x, y);
  if (t < 0.2 || t > 14) return;
  const X = (PW / 2 + (sideOf(x, y) * PF) / t) | 0,
    Y = (hor - ((z - ez) * PF) / t) | 0;
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++)
      if (X + i >= 0 && Y + j >= 0 && X + i < PW && Y + j < PH) {
        const o = (Y + j) * PW + X + i;
        if (t < zb[o]) out[o] = thin < 1 ? mixed(out[o], c, thin) : c;
      }
}

// ---------- small life: dust, drops from the ceiling, sparks, and eyes that are gone when somebody comes nearer
const dust = [],
  drops = [];
let eyes = null,
  nextEyes = 5,
  nextDrop = 2;
function haunt(s, hooks) {
  stir(s, D.level, me);
  if (dust.length < 70) dust.push({ x: 0, y: 0, z: 0, t: 0 });
  for (const p of dust) {
    p.t -= s;
    if (p.t <= 0) {
      const a = me.a + (Math.random() - 0.5) * 1.7,
        d = 0.5 + Math.random() * 5;
      Object.assign(p, {
        x: me.x + Math.cos(a) * d,
        y: me.y + Math.sin(a) * d,
        z: 0.1 + Math.random(),
        t: 3 + Math.random() * 5,
        v: Math.random() * TAU,
      });
    }
    p.v += s * 0.7;
    p.x += Math.cos(p.v) * s * 0.05;
    p.y += Math.sin(p.v * 1.3) * s * 0.05;
    p.z += (D.level.area === 'foundry' ? 0.12 : -0.02) * s;
  }
  if ((nextDrop -= s) < 0) {
    nextDrop = 7 + Math.random() * 14;
    const a = me.a + (Math.random() - 0.5),
      d = 1.2 + Math.random() * 3,
      x = me.x + Math.cos(a) * d,
      y = me.y + Math.sin(a) * d,
      c = cellOf(D, x, y);
    if (x > 0 && y > 0 && !D.wall[c] && D.level.area !== 'foundry')
      drops.push({ x, y, z: D.ceil[c], v: 0, floor: D.deep[c] ? SURFACE : D.floor[c], hooks });
  }
  for (const p of [...drops]) {
    p.v += 7 * s;
    p.z -= p.v * s;
    if (p.z <= p.floor && !p.hit) {
      p.hit = clock;
      hooks.drip?.();
    }
    if (p.hit && clock - p.hit > 260) drops.splice(drops.indexOf(p), 1);
  }
  if (eyes) {
    eyes.t -= s;
    if (eyes.t < 0 || Math.hypot(eyes.x - me.x, eyes.y - me.y) < 3.6) eyes = null;
  } else if ((nextEyes -= s) < 0) {
    nextEyes = 1;
    const a = me.a + (Math.random() - 0.5) * 0.8,
      d = 5 + Math.random() * 5;
    for (let q = 0.3; q < d; q += 0.2) if (D.wall[cellOf(D, me.x + Math.cos(a) * q, me.y + Math.sin(a) * q)]) return;
    const x = me.x + Math.cos(a) * d,
      y = me.y + Math.sin(a) * d,
      c = cellOf(D, x, y);
    if (D.level.cells[Math.floor(y)]?.[Math.floor(x)] !== '.' || D.torches.some(t => Math.hypot(t.x - x, t.y - y) < 2.6)) return;
    void c;
    eyes = { x, y, t: 2 + Math.random() * 3 };
    nextEyes = 9 + Math.random() * 16;
  }
}

/** Enemies may wait elsewhere for each door, but nobody moves while a door is open to see it. */
function lairOf(R, n) {
  let L = lairs.get(n);
  if (L && D.doors.some(d => d.room === n && d.open)) return L.at;
  const gap = d => Math.hypot(d.x + 0.5 - me.x, d.y + 0.5 - me.y),
    door = R.doors.reduce((a, b) => (gap(b) < gap(a) ? b : a), R.doors[0]);
  if (L?.door !== door) lairs.set(n, (L = { door, at: lairsOf(R, door) || standing(R) }));
  return L.at;
}
const mixed = (a, b, k) => {
  let c = 0xff000000;
  for (const s of [0, 8, 16]) c |= Math.round(((a >>> s) & 255) * (1 - k) + ((b >>> s) & 255) * k) << s;
  return c >>> 0;
};
/** A thin wire just above the floor. Until a thief has found it, it can only be made out from close by. After that it is bright from far away, and a
 *  glint runs along it. */
function wire(S) {
  const [a, b, n] = S.wire,
    N = 160,
    shine = (clock / 1400) % 1.6,
    far = Math.hypot(S.x - ex, S.y - ey),
    thin = S.t.found ? 1 : clamp((FAINT - far) / 1.6, 0, 1) * 0.5;
  if (!thin) return;
  for (let i = 0; i <= N; i++) {
    const k = i / N,
      m = (k * 2 - 1) * (n - 0.02),
      x = S.x + a * m,
      y = S.y + b * m;
    lightAt(x, y);
    const v = Math.min(1, (S.t.found ? 0.55 : 0.3) + SR * 0.5 + Math.max(0, 1 - Math.abs(k - shine) * 9) * 0.5);
    speck(
      x,
      y,
      0.13,
      (S.t.found
        ? 0xff000000 | ((110 * v) << 16) | ((205 * v) << 8) | (255 * v)
        : 0xff000000 | ((200 * v) << 16) | ((205 * v) << 8) | (215 * v)) >>> 0,
      i < 3 || i > N - 3 || (S.t.found && far < 5) ? 2 : 1,
      thin,
    );
  }
}
/** What stands for an event in the halls: those it is about, or the thing itself. */
function omen(S, u) {
  const O = OMENS[S.t.event];
  if (!O || (u && O.goes)) return;
  const side = q => [S.x + (S.dx ? 0 : q), S.y + (S.dx ? q : 0)],
    z = O.table === false ? 0 : 0.31;
  (O.who || []).forEach((k, i, L) => {
    const q = (i - (L.length - 1) / 2) * (O.wide || 0.3),
      [x, y] = side(q);
    board(foeOf(k, i % 2 > 0), x, y, D.floor[S.i] - 0.03, 0.03, { bias: 0.3 + i * 0.01, bright: 1.2, least: 0.4 });
  });
  if (O.art) {
    const [x, y] = side(0);
    board(
      (PICTURED[S.t.event] ||= flat(O.art, { ...PAL, ...O.pal }, O.glow || '')),
      x - S.dx * 0.1,
      y - S.dy * 0.1,
      D.floor[S.i] + z + (O.up || 0),
      O.size || 0.03,
      { bias: 0.34, bright: 1.25, least: 0.4 },
    );
  }
}
const PICTURED = {};
function people() {
  const now = clock,
    seen = i => vis[i] === visNow;
  for (const t of D.torches)
    if (seen(t.i)) {
      const k = Math.floor(tick(now) / 110 + t.ph * 3) % 4;
      board(STICK, t.x + t.dx * 0.03, t.y + t.dy * 0.03, 0.52, 0.026, { bias: 0.06 });
      board(FIRES[k], t.x, t.y, 0.68, 0.026, { bias: 0.06 });
    }
  for (const b of D.boards)
    if (seen(b.i)) {
      if (b.k !== 'bell') {
        const won = D.level.rooms[b.room].cleared;
        board(foeOf(b.k === 'candle' ? (won ? 'lit' : 'candle') : won ? 'spent' : 'sandy', false), b.x, b.y, b.z - 0.02, 0.036, {
          bias: 0.2,
          bright: 1.2,
          least: 0.4,
        });
        continue;
      }
      const dead = D.level.rooms[b.room].cleared,
        sway = dead ? 0 : Math.sin(now / 620) * 0.025;
      board(foeOf(dead ? 'dullbell' : 'chime', false), b.x - sa * sway, b.y + ca * sway, b.z - 0.02, 0.046, { bias: 0.2, bright: 1.2 });
    }
  // The children of the choir school lie awake until somebody has said good night.
  const asleep = D.kids.length && D.level.things.some(t => t.event === 'beds' && t.used);
  for (const q of D.kids)
    if (seen(q.i)) board(CHILD[asleep ? 1 : 0][q.n % 3], q.x, q.y, q.z, 0.025, { bias: 0.03, bright: 1.12, least: 0.5 });
  for (const q of D.bones) if (seen(q.i)) board(LIMBS[q.k], q.x, q.y, q.z, 0.02, { bias: 0.03, least: 0.25 });
  for (const S of D.spots) {
    if (!seen(S.i)) continue;
    const u = S.t.used;
    if (S.t.k === 'lantern') {
      board(LANTERNS[S.t.lit ? 1 + (Math.floor(tick(now) / 170) % 4) : 0], S.x, S.y, 0.41, 0.034, {
        bias: 0.16,
        bright: S.t.lit ? 0.62 : 1.15,
      });
      // A dark one catches the light of the torch now and then, so that it is noticed.
      if (!S.t.lit) {
        const n = (now / 2600) % 1;
        if (n < 0.1) speck(S.x - S.dx * 0.16 + sa * 0.1, S.y - S.dy * 0.16 - ca * 0.1, 1.0 - n, 0xfff0ffe0, 2);
      }
    }
    if (S.t.k === 'event') omen(S, u);
    if (S.t.k === 'event' && !OMENS[S.t.event])
      for (const q of [-0.14, 0, 0.14]) {
        const a = S.dx ? 0 : q,
          b = S.dx ? q : 0;
        board(u ? STUB : CANDLE, S.x + a, S.y + b, 0.31, q ? 0.022 : 0.028, { bias: 0.1, bright: 0.75 });
      }
    if (S.on === 'table') {
      const [p, q] = S.side,
        m = -0.055,
        n = 0.13;
      board(u ? PAPER : PAGE, S.x + p * m, S.y + q * m, 0.42, u ? 0.02 : 0.022, { bias: 0.08, bright: u ? 1 : 1.4 });
      board(u ? STUB : CANDLE, S.x + p * n, S.y + q * n, 0.42, 0.02, { bias: 0.08, bright: 0.75 });
    }
  }
  D.level.rooms.forEach((R, n) => {
    if (!R.pack?.length || R.cleared) return;
    const L = lairOf(R, n);
    R.pack.forEach((kind, i) => {
      const p = L[i];
      if (!p) return;
      const x = R.x + p[0] + 0.5,
        y = R.y + p[1] + 0.5,
        c = cellOf(D, x, y);
      if (!seen(c)) return;
      const P = foeOf(kind, hash(i, n, 3) < 0.5);
      board(P, x, y, D.floor[c] - 0.03, 0.033, { bias: 0.3, bright: 1.25, least: 0.42 });
    });
  });
  const v = vermin(me.a),
    at = v && cellOf(D, v.x, v.y);
  if (v && seen(at))
    board(smallOf(v), v.x, v.y, D.floor[at] - 0.01, 0.019, {
      bias: 0.05,
      bright: D.level.area === 'undercroft' ? 0.85 : 1.15,
      least: 0.16,
      fade: v.fade,
    });
  if (eyes && eyes.t % 1.7 > 0.14) board(GAZE, eyes.x, eyes.y, 0.52, 0.022);
}
function air() {
  for (const t of D.torches) if (vis[t.i] === visNow) halo(t.x, t.y, 0.8, 0.75, D.mood.lamp, 0.3 * flick(t.ph));
  for (const L of D.lamps)
    if (vis[cellOf(D, L.x, L.y)] === visNow) {
      const c = L.kind === 'bell' && colourOf(L);
      if (c) halo(L.x, L.y, (D.floor[cellOf(D, L.x, L.y)] || 0) + 0.65, 1.5, VIOLET, 0.5 * throb());
      if (L.kind === 'lantern' && L.own.lit) {
        const S = L.spot,
          b = kindled(S);
        halo(S.x, S.y, 0.74, 1.3 * b, [1, 0.55, 0.16], 0.3 * b);
        // Sparks of light climb round it.
        for (let i = 0; i < 16; i++) {
          const t = (clock / 3600 + i / 16) % 1,
            m = i * 2.4 + clock / 1300,
            r = 0.2 + 0.1 * Math.sin(i * 5);
          speck(S.x + Math.cos(m) * r, S.y + Math.sin(m) * r, 0.2 + t * 0.95, t < 0.75 ? 0xff9ae8ff : 0xff40a0e0, 1);
        }
      }
      if (L.kind === 'event' && !L.own.used) halo(L.x, L.y, 0.45, 0.4, [0.9, 0.7, 0.6], 0.3);
      if (L.kind === 'down') halo(L.x, L.y, -0.15, 0.9, COLD, 0.3 + 0.05 * Math.sin(clock / 900));
      if (L.kind === 'furnace') halo(L.x, L.y, 0.5, 0.9, [1, 0.4, 0.1], 0.32 * flick(L.ph));
    }
  const hot = D.level.area === 'foundry';
  for (const p of dust) {
    const c = cellOf(D, p.x, p.y);
    if (p.x < 0 || p.y < 0 || vis[c] !== visNow) continue;
    lightAt(p.x, p.y);
    const v = Math.min(1, SR * 0.8 + 0.16) * Math.min(1, p.t);
    if (v < 0.12) continue;
    speck(
      p.x,
      p.y,
      p.z,
      hot
        ? (0xff000000 | ((40 * v) << 16) | ((120 * v) << 8) | (255 * v)) >>> 0
        : (0xff000000 | ((130 * v) << 16) | ((165 * v) << 8) | (190 * v)) >>> 0,
    );
  }
  for (const p of drops)
    if (!p.hit) {
      speck(p.x, p.y, p.z, 0xffd8b890);
      speck(p.x, p.y, p.z + 0.03, 0xffa08060);
    } else {
      const k = (clock - p.hit) / 260;
      for (const q of [-1, 1])
        speck(p.x - sa * q * k * 0.09, p.y + ca * q * k * 0.09, p.floor + 0.02 + Math.sin(k * 3.1) * 0.05, 0xffd8b890);
    }
}

/** Where the party's own torch is on the screen. It swings with the steps. */
const handAt = () => {
  const s = me.sway || 0;
  return [
    340 + Math.round(Math.sin(me.bob * 3.7) * 5 * s - me.va * 3),
    VH - 46 + Math.round(Math.abs(Math.cos(me.bob * 3.7)) * 5 * s + Math.max(0, me.vu) * 3 + Math.sin(clock / 900)),
  ];
};
/** The mist, dust or soot of this level. A wire is drawn after it, so that nothing hides one. */
function misty() {
  if (!airOn()) return;
  const last = D.level.depth === LAST && bellNear() > 0,
    faint = [];
  for (const S of D.spots)
    if (S.wire && !S.t.found && !S.t.used) {
      const how = clamp((FAINT - Math.hypot(S.x - ex, S.y - ey)) / 1.6, 0, 1);
      if (how) faint.push([S.x, S.y, how]);
    }
  drawMist({
    D,
    out,
    zb,
    PW,
    PH,
    PF,
    detail,
    hor,
    ex,
    ey,
    ez,
    ca,
    sa,
    LR,
    LG,
    LB,
    LW,
    LH,
    LT,
    fogL,
    fogR,
    fogG,
    fogB,
    FT,
    pay,
    clock,
    faint,
    bell: last ? toBell() : null,
    seen: L => vis[cellOf(D, L.x, L.y)] === visNow,
  });
}
/** Draws the halls into the picture, without anything written over them. Exported to measure what it costs. */
export function paint() {
  if (!D) return;
  if (!img) {
    img = new ImageData(PW, PH);
    out = new Uint32Array(img.data.buffer);
    zb = new Float32Array(PW * PH);
  }
  if (LW !== D.w * LT + 3 || LH !== D.h * LT + 3 || vis?.length !== D.w * D.h) {
    LW = D.w * LT + 3;
    LH = D.h * LT + 3;
    [LR, LG, LB] = [0, 0, 0].map(() => new Float32Array(LW * LH));
    vis = new Uint32Array(D.w * D.h);
    visNow = 0;
  }
  const T = texOf(MOOD[D.level.area] ? D.level.area : 'undercroft'),
    sway = me.sway || 0;
  ex = me.x;
  ey = me.y;
  ca = Math.cos(me.a);
  sa = Math.sin(me.a);
  ez = me.z + me.up + me.lean + EYE + Math.sin(me.bob * 7.4) * 0.018 * sway;
  hor = PH / 2 + (me.tilt + me.gaze - 4) * detail;
  visNow++;
  shine();
  halls(T);
  const seen = i => vis[i] === visNow;
  for (const F of D.frames)
    if (seen(F.i) || seen(F.i - 1) || seen(F.i - D.w))
      sheet(
        F,
        T[F.spin ? 'wheel' + (ebbing() ? Math.floor(clock / 130) % 4 : 0) : F.tex],
        F.top || (F.tex === 'arch' ? DOORTOP + 0.02 : HALLTOP),
      );
  for (const d of D.doors)
    if (seen(d.y * D.w + d.x)) {
      // Two leaves turn inwards on the middle of the doorway.
      const a = Math.min(1, d.open * d.open * (3 - 2 * d.open)) * 1.5,
        c = Math.cos(a) * 0.5,
        s = Math.sin(a) * 0.5,
        [ix, iy] = d.into,
        x = d.x,
        y = d.y,
        tex = d.boss ? T.bossdoor : T.door;
      const L = d.v
        ? [
            [x, y + 0.5, x + c, y + 0.5 + iy * s],
            [x + 1, y + 0.5, x + 1 - c, y + 0.5 + iy * s],
          ]
        : [
            [x + 0.5, y, x + 0.5 + ix * s, y + c],
            [x + 0.5, y + 1, x + 0.5 + ix * s, y + 1 - c],
          ];
      sheet({ ax: L[0][0], ay: L[0][1], bx: L[0][2], by: L[0][3] }, tex, DOORTOP, 0, 0.5);
      sheet({ ax: L[1][0], ay: L[1][1], bx: L[1][2], by: L[1][3] }, tex, DOORTOP, 1, 0.5);
    }
  for (const S of D.solids) {
    if (!seen(S.i)) continue;
    block(S, T);
  }
  for (const C of D.chests) if (seen(C.i)) chest(C);
  people();
  for (const P of D.pools) if (P.z !== null) water(P);
  misty();
  for (const S of D.spots) if (S.wire && !S.t.used && seen(S.i)) wire(S);
  air();
  const [x, y] = handAt();
  bloom((x + 20) * detail, (y - 10) * detail, 64 * detail, [1, 0.55, 0.22], 0.3 * flick(7), 0);
  return img;
}
/** What was painted at a point of the picture, as a place in the level. */
function pointAt(x, y) {
  x = clamp(x | 0, 0, VW - 1);
  y = clamp(y | 0, 0, VH - 1);
  const t = Math.max(0.1, (zb ? zb[(y * PW + x) * detail] : 2) - 0.2),
    s = (x + 0.5 - VW / 2) / FOC;
  return [me.x + (Math.cos(me.a) - Math.sin(me.a) * s) * t, me.y + (Math.sin(me.a) + Math.cos(me.a) * s) * t];
}

// ---------- everything written over the picture
/** Where the metal cup of the torch is in its picture, in fine dots: its left and right edge. The fire stands in the middle of it. */
export const CUP = [23, 56];
/** The pictures of the fire go round in this many steps, and reach this many fine dots below the rim, where the cup hides them. */
const LICKS = 6,
  SUNK = 6;
/** The fire in the cup, as rows of letters of `FIRE` that are as wide as the cup. It never gets wider than the cup, and moves only further up. Exported for its test. */
export function fireOf(k) {
  const a = (k / LICKS) * Math.PI * 2,
    w = CUP[1] - CUP[0],
    h = 58,
    // Each tongue: where it stands, half its width, its height, and how far its tip leans.
    tongues = [
      [0, 11.5, 50 + 3 * Math.sin(a), 4 * Math.sin(a + 1)],
      [-6.5, 6.5, 33 + 5 * Math.sin(a + 2.4), -5 + 2 * Math.cos(a)],
      [7, 6.2, 37 + 5 * Math.sin(a + 4.4), 5 + 2 * Math.sin(a + 2)],
    ],
    // How much of a tongue each colour fills, from the outside in.
    heat = [
      ['y', 1, 1],
      ['Y', 0.74, 0.76],
      ['w', 0.44, 0.5],
    ];
  return Array.from({ length: h }, (_, j) =>
    Array.from({ length: w }, (_, i) => {
      const x = i + 0.5 - w / 2,
        y = h - j - 0.5;
      let c = '.';
      for (const [l, wide, high] of heat)
        for (const [at, half, tall, lean] of tongues) {
          const t = y / (tall * high);
          if (t >= 1) continue;
          const r = t < 0.3 ? 0.84 + 0.16 * Math.sin((t / 0.3) * 1.571) : Math.cos(((t - 0.3) / 0.7) * 1.571) ** 1.15,
            mid = at * (l === 'y' ? 1 : 0.8) + lean * t * t + 1.6 * t * Math.sin(t * 5 - a);
          if (Math.abs(x - mid) < half * wide * r) c = l;
        }
      return c;
    }).join(''),
  );
}
const licks = [];
const fireAt = k =>
  (licks[k] ||= (() => {
    const R = fireOf(k),
      S = fine(R[0].length / FINE, R.length / FINE),
      q = S.getContext('2d');
    R.forEach((r, j) =>
      [...r].forEach((c, i) => {
        if (c === '.') return;
        q.fillStyle = '#' + FIRE[c];
        q.fillRect(i / FINE, j / FINE, 1 / FINE, 1 / FINE);
      }),
    );
    return S;
  })());
/** The hand with the torch, seen from behind it: 48 wide and 58 high, with the sleeve going out of the picture. Exported for its test. */
export function handOf() {
  const f = new Model(96, 116),
    skin = ramp('e0ac82', 'a8704f'),
    wood = ramp('9a6a40', '54331f'),
    iron = ramp('8088a0', '3a3f52', 'd6dce6'),
    hide = ramp('86583a', '4a2c22'),
    cuff = ramp('b8845a', '6a4028'),
    [l, r] = CUP;
  f.cap(39, 18, 43, 112, 6.6, 7, wood);
  for (const [y, x] of [
    [78, 39],
    [96, 41],
  ])
    f.dots(x, y, ['d', 'd', 'd.', '.d', '.d'], { d: wood[1] });
  f.poly(
    [
      [l + 2, 2],
      [r - 2, 2],
      [r - 7, 19],
      [l + 7, 19],
    ],
    iron,
    { round: 0.9 },
  );
  f.poly(
    [
      [l, 0],
      [r, 0],
      [r - 1, 6],
      [l + 1, 6],
    ],
    iron,
    { round: 0.9, b: 0.12 },
  );
  f.cap(31, 20, 48, 20, 2.4, 2.4, ramp('b89a70', '6a4e34'));
  // The sleeve and the wrist lie on one line, from the heel of the hand to the lower right corner.
  f.cap(58, 62, 72, 80, 12.5, 10.5, skin, { b: -0.08 });
  f.poly(
    [
      [56, 84],
      [78, 67],
      [96, 88],
      [96, 116],
      [76, 116],
    ],
    hide,
    { round: 0.8 },
  );
  // It is a right hand: the palm is on the right of the handle, and the fingers go round behind it and come back from the left.
  f.ell(55, 54, 14, 19, skin, { b: -0.1 });
  // From the little finger up, so that each one lies on the one below. They bend at the left, and their tips are tucked in under the thumb.
  for (const [x, y, X, Y, k] of [
    [29, 68, 46, 70, 4.9],
    [26.5, 58.5, 48, 61, 5.6],
    [25.5, 48, 49, 51, 5.9],
    [27.5, 37.5, 49, 41, 5.7],
  ]) {
    f.cap(x, y, X, Y, k, k - 0.7, skin);
    f.dots(x - 1, y - 3, ['sss', '.ss'], { s: skin[5] });
  }
  // The thumb closes the grip: the ball of it fills the palm, and from its joint it lies slanting across the first two fingers.
  f.ell(60, 60, 10.5, 14, skin, { b: 0.02 });
  f.cap(61, 55, 57, 43, 8.6, 6.4, skin, { line: false });
  f.cap(57, 43, 34.5, 36, 6.4, 4.9, skin, { b: 0.05 });
  f.cap(60, 53, 57, 43.4, 7, 5.6, skin, { b: 0.03, line: false });
  f.cap(34.8, 34.8, 32.6, 34.2, 2.7, 2.4, ramp('f0c8a4', 'c08a66'), { line: false, b: 0.1 });
  f.dots(52, 38, ['s..', '.s.', '.s.'], { s: skin[2] });
  f.poly(
    [
      [53, 82],
      [77, 63],
      [83, 71],
      [59, 91],
    ],
    cuff,
    { round: 0.8, b: 0.1 },
  );
  for (let i = 0; i < 6; i++) f.box(60 + i * 3.8, 86 - i * 3.1, 1, 2, hide[1]);
  return f.done();
}
let hand = null,
  corner = null,
  chart = null,
  chartKey = '';
const SHADES = { hall: '#6a6078', door: '#c89a48', safe: '#4a5674', risk: '#7a3040' };
function drawChart(M) {
  const L = D.level,
    key = [Object.keys(L.seen).length, L.rooms.map(r => +!!r.cleared).join('')].join('/');
  if (chart && chartKey === key && chart.level === L) return;
  chartKey = key;
  chart = canvas(L.w * 3, L.h * 3);
  chart.level = L;
  const q = chart.getContext('2d');
  q.fillStyle = '#0c0912';
  for (const c of M.cells) q.fillRect(c.x * 3 - 1, c.y * 3 - 1, 5, 5);
  for (const c of M.cells) {
    q.fillStyle = SHADES[c.k];
    q.fillRect(c.x * 3, c.y * 3, 3, 3);
  }
}
const arrow = (x, y, s, c = GOLD) => {
  const a = me.a,
    L = [
      [1.2, 0],
      [-1, -0.8],
      [-0.5, 0],
      [-1, 0.8],
    ].map(([p, q]) => [x + (Math.cos(a) * p - Math.sin(a) * q) * s, y + (Math.sin(a) * p + Math.cos(a) * q) * s]);
  g.beginPath();
  L.forEach(([p, q], i) => (i ? g.lineTo(p, q) : g.moveTo(p, q)));
  g.closePath();
  g.fillStyle = c;
  g.fill();
};
const PINS = { up: '#f6f2e6', down: '#58b8ff', chest: '#ffd860', note: '#f6f2e6', event: '#c090ff', lantern: '#a08c70', trap: '#ff5a4a' };
function small(M) {
  const [x, y, w] = MINI,
    cx = x + (w >> 1),
    cy = y + (w >> 1);
  panel(x, y, w, w, '#5c4a46', '#0d0a14');
  g.save();
  g.beginPath();
  g.rect(x + 2, y + 2, w - 4, w - 4);
  g.clip();
  const X = Math.round(cx - me.x * 3),
    Y = Math.round(cy - me.y * 3);
  g.drawImage(chart, X, Y);
  // The small map has room only for what is still of use.
  for (const t of M.things)
    if (t.k !== 'secret' && (!t.used || t.k === 'up' || t.k === 'down'))
      rect(X + t.x * 3, Y + t.y * 3, 3, 3, t.lit ? '#ff9a30' : PINS[t.k] || CR);
  arrow(cx, cy, 3);
  g.restore();
}
/** The whole screen above the row of the party. */
/** Whether the large map is open: nothing else should be written over it. */
export const mapShown = () => showMap;
export const openMap = () => {
  showMap = true;
};
/** The button for it, right below the small map. */
export const MAPBUTTON = [MINI[0], MINI[1] + MINI[3] + 1, MINI[2]];
let screen = null,
  slow = 0,
  seenFrames = 0;
/** A picture with all its points takes four times as long as one with a point for each dot of the screen. Where that is too long to walk smoothly, the rows of bones become flat first, as they take the longest, then the mist goes, and then there are fewer points for the rest of the visit. */
export function pace(ms) {
  // The first pictures also paint the walls, which happens only once. One picture that takes very long says nothing about the computer, so it counts for no more than 30.
  if (detail === 1 || ++seenFrames < 12) return;
  slow = slow * 0.95 + Math.min(ms, 30) * 0.05;
  // The mist costs only a few milliseconds, so it stays until the walk is clearly not smooth. With the same limit as the rest it was gone after a few seconds on a computer that was busy with something else.
  const air = plain && airOn();
  if (seenFrames <= (air ? 150 : 60) || slow <= (air ? 20 : 15)) return;
  if (!plain) plain = true;
  else if (air) mist.tired = true;
  else {
    sharpness(1);
    return;
  }
  slow = seenFrames = 0;
}
export function sharpness(n) {
  plain = false;
  detail = n;
  PW = VW * n;
  PH = VH * n;
  PF = FOC * n;
  img = null;
  slow = seenFrames = 0;
}
/** What a screen reader has been told of last: the thing in front of the party. */
let named;
export function drawWalk() {
  if (!D) return;
  const from = performance.now();
  paint();
  if (screen?.width !== PW) screen = canvas(PW, PH);
  screen.getContext('2d').putImageData(img, 0, 0);
  g.drawImage(screen, 0, 0, VW, VH);
  pace(performance.now() - from);
  if (!corner) {
    corner = fine(VW, VH);
    const q = corner.getContext('2d');
    q.fillStyle = '#060409';
    for (let j = 0; j < VH * 2; j++)
      for (let i = 0; i < VW * 2; i++) {
        const d = Math.hypot((i / 2 - VW / 2) / 290, (j / 2 - VH / 2) / 165);
        if ((d - 0.8) * 1.5 > pay[((j & 3) << 2) | (i & 3)]) q.fillRect(i / 2, j / 2, 0.5, 0.5);
      }
  }
  g.drawImage(corner, 0, 0);
  toll();
  hand ||= handOf();
  const [hx, hy] = handAt();
  g.save();
  g.beginPath();
  g.rect(0, 0, VW, VH);
  g.clip();
  g.translate(hx, hy);
  const fire = fireAt(Math.floor(clock / 100) % LICKS);
  g.drawImage(fire, CUP[0] / FINE, SUNK / FINE - fire.height);
  g.drawImage(hand, 0, 0);
  g.restore();
  const M = mapOf(D.level);
  drawChart(M);
  if (showMap) {
    drawMap(D.level, M, me, arrow);
    return;
  }
  small(M);
  if (named !== near?.t) {
    named = near?.t;
    if (near) tell(promptOf(near.t) + '.');
  }
  if (near) {
    const b = keyed(promptOf(near.t)),
      w = tw(b) + 20;
    PROMPT[2] = Math.max(160, w);
    PROMPT[0] = W / 2 - PROMPT[2] / 2;
    const on = inside(ui.ptr.x, ui.ptr.y, PROMPT);
    panel(Math.round(W / 2 - w / 2), PROMPT[1], w, 21, on ? GOLD : '#a88654', on ? '#7a3040' : '#1a1524');
    mid(W / 2, PROMPT[1] + 7, b, CR);
  }
  if (touch)
    for (const k in PADS) {
      const [x, y] = PADS[k],
        on = [...pads.values()].includes(k);
      g.globalAlpha = on ? 0.95 : 0.6;
      panel(x, y, PAD, PAD, on ? GOLD : '#a88654', '#1a1524');
      g.fillStyle = CR;
      const c = x + 18,
        d = y + 18;
      for (let i = 0; i < 9; i++) {
        g.globalAlpha = 1;
        if (k === 'f') g.fillRect(c - i, d - 4 + i, i * 2 + 1, 1);
        if (k === 'b') g.fillRect(c - i, d + 4 - i, i * 2 + 1, 1);
        if (k === 'tl') g.fillRect(c - 4 + i, d - i, 1, i * 2 + 1);
        if (k === 'tr') g.fillRect(c + 4 - i, d - i, 1, i * 2 + 1);
        if (k === 'jump') {
          g.fillRect(c - i, d - 8 + i, i * 2 + 1, 1);
          if (i > 4) g.fillRect(c - 8, d - 1 + i, 17, 1);
        }
      }
    }
}
/** Each time the bell tolls it is felt: a violet light swells at the edge of the picture on the side where the way to it lies. */
const TOLL = 24000,
  GLOW = 3000;
let edge = null;
function toll() {
  const n = bellNear();
  if (!n) return;
  const t = (clock % TOLL) / GLOW;
  if (t > 1) return;
  const k = Math.sin(t * Math.PI) * (0.12 + 0.4 * n),
    s = bellSide();
  if (!edge) {
    edge = fine(110, VH);
    const q = edge.getContext('2d');
    q.fillStyle = '#a060f0';
    for (let y = 0; y < VH; y++)
      for (let x = 0; x < 110; x++)
        if ((1 - x / 110) ** 2 * (1 - ((y - VH / 2) / VH) ** 2 * 2) > pay[((y & 3) << 2) | (x & 3)] * 0.9) q.fillRect(x, y, 1, 1);
  }
  g.globalAlpha = k * clamp(0.35 - s * 0.8, 0, 1);
  g.drawImage(edge, 0, 0);
  g.globalAlpha = k * clamp(0.35 + s * 0.8, 0, 1);
  g.save();
  g.translate(VW, 0);
  g.scale(-1, 1);
  g.drawImage(edge, 0, 0);
  g.restore();
  g.globalAlpha = 1;
}

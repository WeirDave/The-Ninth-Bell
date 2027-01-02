// The halls under the abbey: the plan of each level, the floor of each room, and who waits where. Plain data and no drawing.
import * as Foes from './foes.js';
import { GW, GH, GEAR, RAISED, rng } from './rules.js';
import { makeLock } from './locks.js';
import { STAND, NEED, deckOf } from './goals.js';
import { END_ROOMS, PLANS as END_PLANS } from './endrooms.js';
import * as Cistern from './cistern.js';
import { POOL, themeOf } from './themes.js';

const N4 = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ],
  N8 = [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
const inRoom = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH,
  far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const intOf = r => n => Math.floor(r() * n);
const shuffle = (r, list) => {
  const L = [...list];
  for (let i = L.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [L[i], L[j]] = [L[j], L[i]];
  }
  return L;
};

export const DEPTHS = 6;
export const areaOf = depth => (depth < 3 ? 'undercroft' : depth < 5 ? 'ossuary' : 'foundry');
const isBoss = depth => depth % 2 === 0;
const LEVEL_NAME = [
  'The Upper Undercroft',
  'The Lower Undercroft',
  'The Bone Walks',
  "The Abbot's Ossuary",
  'The Slag Halls',
  'The Great Foundry',
];
// ---- rooms -------------------------------------------------------------------------------------------------------

/** The square just inside a door, in room coordinates. The doors of a finished level carry it as `at`, because their own x and y belong to the level. */
const doorstep = d => d.at || [Math.max(0, Math.min(GW - 1, d.x)), Math.max(0, Math.min(GH - 1, d.y))];
/** A door of a level's room as `layRoom` and `place` want it: in the room's own coordinates, just outside of its floor. */
export const doorIn = (room, door) => ({ x: door.x - room.x, y: door.y - room.y, side: door.side });

/**
 * Each room plan stands the large things in a room, and raises its floor where RAISED allows it. It is drawn once, facing one way, and mirrored by chance.
 * `c.up` raises squares, `c.put` stands something on a free square (never in a doorway), `c.long` lays a tomb. It returns the square of the bell.
 */
const ROOMS = {
  corner(c) {
    const w = 3 + c.int(2);
    c.up(0, 0, w - 1, 2, 16);
    c.up(w, c.int(3), 0, 0, 8);
    c.up(c.int(w), 3, 0, 0, 8);
    return [w >> 1, 1];
  },
  dais(c) {
    const x = 3 + c.int(2),
      y = 3,
      X = x + 2 + c.int(2),
      Y = y + 2 + c.int(2);
    c.up(x, y, X, Y, 16);
    const mx = x + 1 + c.int(X - x - 1),
      my = y + 1 + c.int(Y - y - 1);
    shuffle(c.r, [
      [mx, y - 1],
      [mx, Y + 1],
      [x - 1, my],
      [X + 1, my],
    ])
      .slice(0, 2 + c.int(3))
      .forEach(p => c.up(...p, 0, 0, 8));
    return [(x + X) >> 1, (y + Y) >> 1];
  },
  nave(c) {
    c.up(3, 0, 7, 1, 16);
    c.up(4, 2, 6, 2, 8);
    const gap = 2 + c.int(2);
    for (let y = 3; y < GH - 1; y += gap) {
      c.put(2, y, 'pillar');
      c.put(8, y, 'pillar');
    }
    if (c.int(2))
      for (const y of [5, 7]) {
        c.long(4, y, 1);
        c.put(6, y, 'barrel');
      }
    return [5, 0];
  },
  tombs(c) {
    c.up(0, 3, 1, 6, 16);
    c.up(2, 4, 2, 5, 8);
    const shift = c.int(2);
    for (const y of [1, 3, 6, 8]) for (const x of [4 + shift, 7 + shift]) if (c.r() < 0.85) c.long(x, y, 1);
    return [0, 4 + c.int(2)];
  },
  sunken(c) {
    c.up(0, 0, 10, 0, 8);
    c.up(0, 9, 10, 9, 8);
    c.up(0, 0, 0, 9, 8);
    c.up(10, 0, 10, 9, 8);
    for (const p of [
      [5, 0],
      [5, 9],
    ])
      c.up(...p, p[0] + 1, p[1], 0);
    for (const p of [
      [0, 5],
      [10, 5],
    ])
      c.up(...p, p[0], p[1] + 1, 0);
    c.up(0, 0, 2, 2, 16);
    if (c.int(2)) c.up(9, 8, 10, 9, 16);
    for (const [x, y] of [
      [3, 7],
      [8, 2],
      [8, 7],
    ])
      c.put(x, y, 'pillar');
    return [1, 1];
  },
  barricade(c) {
    c.up(0, 3, 2, 6, 16);
    c.up(3, 4 + c.int(2), 0, 0, 8);
    c.up(c.int(3), 7, 0, 0, 8);
    for (const x of [5, 8]) {
      const a = c.int(9),
        b = (a + 4 + c.int(3)) % 10;
      for (let y = 0; y < GH; y++) if (![a, a + 1, b, b + 1].includes(y)) c.put(x, y, c.r() < 0.7 ? 'barrel' : 'pillar');
    }
    return [1, 4 + c.int(2)];
  },
  gallery(c) {
    if (c.int(2)) {
      c.up(0, 0, 1, 9, 16);
      for (const y of [1 + c.int(2), 7 + c.int(2)]) c.up(2, y, 0, 0, 8);
      const x = 4 + c.int(2);
      for (const y of [1, 4, 7]) c.put(x, y, 'pillar');
      return [0, 4 + c.int(2)];
    }
    c.up(0, 0, 10, 1, 16);
    c.up(1 + c.int(2), 2, 0, 0, 8);
    c.up(8 + c.int(2), 2, 0, 0, 8);
    if (c.int(2)) c.up(5, 2, 0, 0, 8);
    const y = 4 + c.int(2);
    for (const x of [2, 5, 8]) c.put(x, y, 'pillar');
    return [4 + c.int(3), 0];
  },
  twins(c) {
    c.up(0, 0, 2, 2, 16);
    c.up(8, 7, 10, 9, 16);
    for (const p of [
      [3, c.int(3)],
      [c.int(3), 3],
      [7, 7 + c.int(3)],
      [8 + c.int(3), 6],
    ])
      c.up(...p, 0, 0, 8);
    c.put(5, 4 + c.int(2), 'pillar');
    return [1, 1];
  },
  terraces(c) {
    let a = 2,
      b = 4;
    for (let x = 0; x < GW; x++) {
      if (x % 2 === 0) {
        a = Math.max(1, Math.min(2, a + c.int(3) - 1));
        b = Math.max(a + 1, Math.min(4, b + c.int(3) - 1));
      }
      c.up(x, 0, x, b, 8);
      c.up(x, 0, x, a, 16);
    }
    for (const x of [2, 8]) c.put(x, 6 + c.int(2), 'pillar');
    return [3 + c.int(5), 0];
  },
  causeway(c) {
    c.up(5, 0, 5, 9, 8);
    c.up(0, 4, 10, 4, 8);
    c.up(4, 3, 6, 5, 16);
    for (const [x, y] of [
      [2, 2],
      [8, 2],
      [2, 7],
      [8, 7],
    ])
      if (c.r() < 0.8) c.put(x, y, c.r() < 0.6 ? 'pillar' : 'barrel');
    return [5, 4];
  },
  bridge(c) {
    const gap = 2 + c.int(2);
    c.up(0, 4, 10, 5, 16);
    c.up(gap, 4, gap + 1, 5, 0);
    for (const y of [3, 6]) {
      c.up(c.int(gap), y, 0, 0, 8);
      c.up(gap + 3 + c.int(3), y, 0, 0, 8);
    }
    c.up(9, c.int(2) ? 3 : 6, 0, 0, 8);
    return [7, 4 + c.int(2)];
  },
  bays(c) {
    c.up(4, 0, 6, 1, 16);
    c.up(5, 2, 0, 0, 8);
    for (const x of [3, 7]) {
      c.put(x, 0, 'pillar');
      c.put(x, 1, 'pillar');
      c.put(x, 9, 'pillar');
      c.long(x, 7, 0);
    }
    c.long(0, 4, 1);
    c.long(9, 4, 1);
    return [5, 0];
  },
  altar(c) {
    c.up(3, 2, 7, 7, 8);
    c.up(4, 3, 6, 6, 16);
    for (const [x, y] of [
      [1, 1],
      [9, 1],
      [1, 8],
      [9, 8],
      [1, 4],
      [9, 5],
    ])
      c.put(x, y, 'pillar');
    return [5, 4 + c.int(2)];
  },
  slope(c) {
    const n = 3 + c.int(2);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (x + y <= n + 2) c.up(x, y, 0, 0, x + y <= n ? 16 : 8);
    for (const [x, y] of [
      [8, 1],
      [6, 4],
      [3, 7],
    ])
      c.put(x, y, 'pillar');
    return [1, 1];
  },
  balconies(c) {
    if (c.int(2)) {
      for (const [y, s] of [
        [0, 2],
        [8, 7],
      ]) {
        c.up(1, y, 9, y + 1, 16);
        c.up(2 + c.int(2), s, 0, 0, 8);
        c.up(7 + c.int(2), s, 0, 0, 8);
      }
      c.long(3, 4 + c.int(2), 1);
      c.long(6, 4 + c.int(2), 1);
      return [4 + c.int(3), 0];
    }
    c.up(0, 1, 1, 8, 16);
    c.up(9, 1, 10, 8, 16);
    for (const p of [
      [2, 2 + c.int(2)],
      [2, 6 + c.int(2)],
      [8, 2 + c.int(2)],
      [8, 6 + c.int(2)],
    ])
      c.up(...p, 0, 0, 8);
    c.long(5, 2 + c.int(2), 0);
    c.long(5, 6, 0);
    return [0, 4 + c.int(2)];
  },
  towers(c) {
    for (const [x, y] of [
      [1, 1],
      [8, 2 + c.int(2)],
      [4 + c.int(2), 7],
    ]) {
      c.up(x, y, x + 1, y + 1, 16);
      const [i, j] = N4[c.int(4)];
      c.up(i > 0 ? x + 2 : i < 0 ? x - 1 : x + c.int(2), j > 0 ? y + 2 : j < 0 ? y - 1 : y + c.int(2), 0, 0, 8);
    }
    c.put(4 + c.int(2), 3 + c.int(2), 'pillar');
    return [1, 1];
  },
};
/** Plans that only a room with that purpose has: see `plan` in themes.js. */
const ODD_ROOMS = {
  // Rows of shelves with an aisle down the middle, and a few high bookcases at their ends. No barrels: nobody stores oil among books.
  library(c) {
    for (const y of [2, 5, 8]) for (const x of [1, 3, 6, 8]) if (c.r() < 0.8) c.long(x, y, 1);
    shuffle(c.r, [
      [0, 2],
      [10, 2],
      [0, 5],
      [10, 5],
      [0, 8],
      [10, 8],
    ])
      .slice(0, 4)
      .forEach(p => c.put(...p, 'pillar'));
    return [5, 4];
  },
  // Solid wall fills the corners, more of it in two that lie across from each other. Each row is no longer than the one before it, so nobody can stand behind it.
  crooked(c) {
    const lie = c.int(2),
      big = [
        [4 + c.int(2), 3, 1],
        [3 + c.int(2), 2, 1],
      ],
      small = [[2, 1], [1 + c.int(2)]];
    [
      [0, 0, big[0]],
      [1, 1, big[1]],
      [1, 0, small[lie]],
      [0, 1, small[1 - lie]],
    ].forEach(([right, low, rows]) => {
      let most = GW;
      rows.forEach((n, j) => {
        let k = 0;
        while (k < Math.min(n, most) && c.fill(right ? GW - 1 - k : k, low ? GH - 1 - j : j)) k++;
        most = k;
      });
    });
    return [4 + c.int(3), 4 + c.int(2)];
  },
};
export const ROOM_PLANS = Object.keys(ROOMS);
/** A boss needs space to be walked round in, and so does the party. */
const BOSS_ROOMS = ['dais', 'nave', 'terraces', 'causeway', 'altar', 'bridge', 'sunken'];
/** How many pillars, tombs and barrels each area has, as [fewest, most]. */
const GOODS = {
  undercroft: [
    [2, 3],
    [2, 3],
    [2, 3],
  ],
  ossuary: [
    [2, 4],
    [3, 4],
    [0, 2],
  ],
  foundry: [
    [2, 3],
    [2, 3],
    [4, 6],
  ],
};

/** Which squares of a floor cannot be stood on. */
const solidOf = floor => {
  const L = new Uint8Array(GW * GH);
  for (const k in floor.props) {
    const [x, y] = k.split(',');
    L[y * GW + +x] = 1;
  }
  return L;
};
/** Steps from a square to every other square of the floor, as a list by y * GW + x, with -1 where nobody can walk to. */
function steps(floor, [x, y], solid = solidOf(floor)) {
  const D = new Int16Array(GW * GH).fill(-1),
    todo = [[x, y]];
  D[y * GW + x] = 0;
  for (const [a, b] of todo)
    for (const [i, j] of N4) {
      const X = a + i,
        Y = b + j,
        k = Y * GW + X;
      if (!inRoom(X, Y) || solid[k] || D[k] >= 0 || Math.abs(floor.h[Y][X] - floor.h[b][a]) > 8) continue;
      D[k] = D[b * GW + a] + 1;
      todo.push([X, Y]);
    }
  return D;
}
const walked = D => {
  const L = [];
  D.forEach((n, i) => {
    if (n >= 0) L.push([i % GW, Math.floor(i / GW)]);
  });
  return L;
};

/** Puts up the other candles, far from each other and from the doors, so that nobody can guard them all from one place. */
function spread(r, props, doors, free) {
  const at = () =>
      Object.keys(props)
        .filter(k => props[k] === 'candle')
        .map(k => k.split(',').map(Number)),
    steps = doors.map(doorstep);
  for (let n = 1; n < NEED.candles; n++) {
    const L = at(),
      S = [];
    for (let y = 0; y < GH; y++)
      for (let x = 0; x < GW; x++)
        if (free(x, y) && steps.every(d => far(d, [x, y]) >= 3)) S.push([Math.min(5.5, ...L.map(p => far(p, [x, y]))) + r(), x, y]);
    const best = S.sort((a, b) => b[0] - a[0])[0];
    if (best) props[[best[1], best[2]]] = 'candle';
  }
}
function sketch(r, plan, { area, goal, doors }) {
  const int = intOf(r),
    fx = int(2),
    fy = int(2),
    X = x => (fx ? GW - 1 - x : x),
    Y = y => (fy ? GH - 1 - y : y);
  const h = Array.from({ length: GH }, () => Array(GW).fill(0)),
    props = {},
    kept = new Set();
  for (const d of doors) {
    const [x, y] = doorstep(d),
      i = Math.sign(x - d.x),
      j = Math.sign(y - d.y);
    for (const [a, b] of [
      [0, 0],
      [i, j],
      [2 * i, 2 * j],
      [j, i],
      [-j, -i],
    ])
      kept.add([x + a, y + b].join());
  }
  const free = (x, y) => inRoom(x, y) && !props[[x, y]] && !kept.has([x, y].join());
  const long = (x, y, flat) => {
    const X2 = x + (flat ? 1 : 0),
      Y2 = y + (flat ? 0 : 1);
    if (!free(x, y) || !free(X2, Y2) || h[y][x] || h[Y2][X2]) return false;
    props[[x, y]] = flat ? 'tombx' : 'tomby';
    props[[X2, Y2]] = 'tomb2';
    return true;
  };
  const c = {
    r,
    int,
    up(x0, y0, x1, y1, v) {
      if (!RAISED) return;
      for (let y = y0; y <= Math.max(y0, y1); y++) for (let x = x0; x <= Math.max(x0, x1); x++) if (inRoom(x, y)) h[Y(y)][X(x)] = v;
    },
    put(x, y, k) {
      x = X(x);
      y = Y(y);
      if (free(x, y) && !h[y][x]) props[[x, y]] = k;
    },
    /** Solid wall in place of a square. It says whether there is any now. */
    fill(x, y) {
      x = X(x);
      y = Y(y);
      if (free(x, y)) props[[x, y]] = 'wall';
      return props[[x, y]] === 'wall';
    },
    long(x, y, flat) {
      long(fx && flat ? X(x + 1) : X(x), fy && !flat ? Y(y + 1) : Y(y), flat);
    },
  };
  const own = END_PLANS[plan];
  let bell = (own || ODD_ROOMS[plan] || ROOMS[plan])(c);
  bell = { x: X(bell[0]), y: Y(bell[1]) };
  // A ledge that runs past a door has a gap in it there.
  for (const d of doors) {
    const [x, y] = doorstep(d);
    if (h[y][x] === 8) h[y][x] = 0;
  }
  if (goal) props[[bell.x, bell.y]] = STAND[goal];
  if (goal === 'candles') spread(r, props, doors, free);
  const [P, T, B] = GOODS[area].map(([a, b]) => (own || plan === 'library' ? 0 : a + int(b - a + 1))),
    count = f => Object.values(props).filter(f).length;
  const stone = p => p && p !== 'barrel' && !Object.values(STAND).includes(p),
    step = (x, y) => N4.some(([a, b]) => h[y + b]?.[x + a] === 8);
  const roomy = (x, y) => free(x, y) && !h[y][x] && !step(x, y) && !N8.some(([a, b]) => stone(props[[x + a, y + b]]));
  const scatter = (n, f) => {
    for (let t = 0; n > 0 && t < 120; t++) if (f(int(GW), int(GH))) n--;
  };
  scatter(P - count(k => k === 'pillar'), (x, y) => roomy(x, y) && (props[[x, y]] = 'pillar'));
  scatter(T - count(k => k === 'tombx' || k === 'tomby'), (x, y) => {
    const flat = int(2);
    return roomy(x, y) && roomy(x + flat, y + 1 - flat) && long(x, y, flat);
  });
  scatter(B - count(k => k === 'barrel'), (x, y) => free(x, y) && !h[y][x] && !step(x, y) && (props[[x, y]] = 'barrel'));
  return { h, props, bell: goal ? bell : null, plan };
}

/** Whether a floor can be used: nobody shut in, the bell within reach, and space for both sides at every door. */
function sound(floor, doors) {
  const { h, props, bell } = floor;
  if (
    doors.some(d => {
      const [x, y] = doorstep(d);
      return h[y][x] || props[[x, y]];
    })
  )
    return false;
  const solid = solidOf(floor),
    open = [];
  solid.forEach((n, i) => {
    if (!n) open.push([i % GW, Math.floor(i / GW)]);
  });
  if (open.length < (floor.plan === 'crooked' ? 64 : 78)) return false;
  if (walked(steps(floor, open[0], solid)).length !== open.length) return false;
  if (
    bell &&
    !N8.some(
      ([a, b]) => inRoom(bell.x + a, bell.y + b) && h[bell.y + b][bell.x + a] >= (RAISED ? 8 : 0) && !props[[bell.x + a, bell.y + b]],
    )
  )
    return false;
  const C = Object.keys(props)
    .filter(k => props[k] === 'candle')
    .map(k => k.split(',').map(Number));
  if (
    C.length &&
    (C.length < NEED.candles ||
      C.some((p, i) => C.some((q, j) => j > i && far(p, q) < 4)) ||
      C.some(([x, y]) => N8.filter(([a, b]) => inRoom(x + a, y + b) && !props[[x + a, y + b]]).length < 3))
  )
    return false;
  // On a flat floor nothing else keeps the bell away from the doors.
  if (
    RAISED
      ? (bell && h[bell.y][bell.x] !== 16) || open.filter(([x, y]) => h[y][x] === 16).length < 3
      : bell && doors.some(d => far(doorstep(d), [bell.x, bell.y]) < 3)
  )
    return false;
  return doors.every(d => {
    const S = spots(floor, d);
    return S.home.length === 4 && S.rise.length && S.lairs.length >= 12;
  });
}

/** Where people can stand when the party comes in by `door`. */
function spots(floor, door, gap = 5) {
  const at = doorstep(door),
    D = steps(floor, at),
    all = walked(D),
    n = p => D[p[1] * GW + p[0]],
    high = ([x, y]) => floor.h[y][x],
    home = [];
  const near = all
    .filter(p => high(p) < 16 && n(p) < 6)
    .sort((a, b) => n(a) + high(a) / 5 + far(a, at) / 10 - (n(b) + high(b) / 5 + far(b, at) / 10));
  for (const p of near) if (home.length < 4 && home.every(q => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])) > 1)) home.push(p);
  const away = all.filter(p => home.every(q => far(p, q) >= gap));
  // The fight draws its dark doorway in one of the two walls at the back, so the risen have to come from there.
  const rise = away.filter(p => !high(p) && ((p[0] === 0 && p[1] > 0 && p[1] < GH - 1) || (p[1] === 0 && p[0] > 0 && p[0] < GW - 1)));
  return { home, rise, lairs: away };
}

/**
 * The floor of one room. `doors` are in room coordinates (see `doorIn`). `goal` is null for a room without a fight. `avoid` names plans that the
 * level has already used, and `only` the one that this room has to have.
 */
export function layRoom(r, { area = 'undercroft', goal = 'seal', doors = [], avoid = [], only } = {}) {
  const names = only ? [only, ...ROOM_PLANS] : shuffle(r, goal === 'prior' ? BOSS_ROOMS : ROOM_PLANS);
  const order = [...names.filter(n => !avoid.includes(n)), ...names.filter(n => avoid.includes(n))];
  for (let round = 0; round < 6; round++)
    for (const plan of order)
      for (let i = 0; i < 24; i++) {
        const f = sketch(r, plan, { area, goal, doors });
        if (sound(f, doors)) return f;
      }
  throw new Error('No floor fits these doors: ' + JSON.stringify(doors));
}

/**
 * Events that have a room of their own: its name, its floor, and where in it the party comes upon them. All others stand at the end of a hall, where
 * there is only space for one small thing. `doors` are in room coordinates, and `avoid` are squares that have to stay free.
 */
const HOMES = {
  beds: { n: 'The Choir School', floor: (doors, avoid) => dormitory(doors, avoid), at: (floor, doors, avoid) => midst(floor, avoid) },
  cistern: { n: Cistern.NAME, floor: Cistern.basin, at: (floor, doors) => Cistern.wheelAt(doors.map(doorstep)), more: { flooded: true } },
};
/**
 * The dormitory of the choir school. Two small beds go on one square, so 31 take fifteen squares and a half. They stand in four rows with the head to the
 * nearer wall, and leave the middle, both sides and every doorway free. `avoid` lists more squares that have to stay free.
 */
function dormitory(doors, avoid = []) {
  const props = {},
    kept = new Set(avoid.map(String));
  for (const d of doors) {
    const [x, y] = doorstep(d),
      i = Math.sign(x - d.x),
      j = Math.sign(y - d.y);
    for (const [a, b] of [
      [0, 0],
      [i, j],
      [2 * i, 2 * j],
      [j, i],
      [-j, -i],
    ])
      kept.add([x + a, y + b].join());
  }
  let left = 31;
  for (const x of [2, 8, 3, 7, 1, 9, 4, 6])
    for (const y of [0, 3, 6, 9])
      if (left && !kept.has([x, y].join())) {
        props[[x, y]] = (left > 1 ? 'beds' : 'bed') + (y < 5 ? 'n' : 's');
        left -= Math.min(2, left);
      }
  return { h: Array.from({ length: GH }, () => Array(GW).fill(0)), props, bell: null, plan: 'dormitory' };
}
/** Where the party comes upon the event of a room: the free square nearest to the middle. */
const midst = (floor, avoid = []) => {
  let best = null;
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++)
      if (!floor.props[[x, y]] && !avoid.some(p => p[0] === x && p[1] === y) && (!best || far([x, y], [5, 4]) < far(best, [5, 4])))
        best = [x, y];
  return best;
};
/** Makes the squares of a room that its floor calls wall solid in the level, with '#', or opens them again, with 'r'. */
function wallIn(cells, R, c) {
  for (const k in R.floor.props)
    if (R.floor.props[k] === 'wall') {
      const [x, y] = k.split(',').map(Number),
        row = cells[R.y + y];
      cells[R.y + y] = row.slice(0, R.x + x) + c + row.slice(R.x + x + 1);
    }
}
/**
 * Gives the children of the choir school their room in a level that was made when they were one bed at the end of a hall. It takes the place of a quiet
 * room, or else of an ordinary one, at best one that nobody has fought in. `busy` is the id of a room that must stay as it is, and `pos` where the party stands.
 */
export function houseBeds(level, busy, pos) {
  const T = level.things || [],
    t = T.find(q => q.event === 'beds');
  if (!t || t.used || roomAt(level, t.x, t.y)) return;
  const rank = R => (R.kind === 'quiet' ? 0 : R.cleared || R.tries?.length ? 2 : 1);
  const R = level.rooms
    .filter(q => ['quiet', 'crypt'].includes(q.kind) && q.id !== busy && !T.some(o => o.room === q.id))
    .sort((a, b) => rank(a) - rank(b))[0];
  if (!R) return;
  const inside = [...T, ...(pos ? [{ x: Math.floor(pos.x), y: Math.floor(pos.y) }] : [])]
    .filter(q => roomAt(level, q.x, q.y) === R)
    .map(q => [q.x - R.x, q.y - R.y]);
  const floor = dormitory(
      R.doors.map(d => doorIn(R, d)),
      inside,
    ),
    [x, y] = midst(floor, inside);
  wallIn(level.cells, R, 'r');
  Object.assign(R, { kind: 'quiet', name: HOMES.beds.n, floor, pack: [], goal: null, find: null, cleared: true });
  delete R.tries;
  delete R.worn;
  Object.assign(t, { x: R.x + x, y: R.y + y });
}
/**
 * The same for the cistern, which was only a wheel at the end of a hall. It takes the place of an empty quiet room, or else of a room that has been
 * won, or else of an ordinary one. Whatever lies where the water will stand is put beside it. Returns whether the event has moved.
 */
export function houseCistern(level, busy, pos) {
  const T = level.things || [],
    t = T.find(q => q.event === 'cistern');
  if (!t || t.used || roomAt(level, t.x, t.y)) return false;
  const within = R => T.filter(q => roomAt(level, q.x, q.y) === R),
    rank = R => (R.kind === 'quiet' ? 0 : R.cleared ? 1 : 2) + (within(R).length ? 3 : 0);
  const R = level.rooms
    .filter(
      q =>
        ['quiet', 'crypt'].includes(q.kind) &&
        q.id !== busy &&
        q.name !== HOMES.beds.n &&
        !(pos && roomAt(level, pos.x, pos.y) === q) &&
        !T.some(o => o.room === q.id) &&
        !within(q).some(o => o.k === 'event' && !o.used),
    )
    .sort((a, b) => rank(a) - rank(b))[0];
  if (!R) return false;
  const floor = Cistern.basin(),
    [x, y] = HOMES.cistern.at(
      floor,
      R.doors.map(d => doorIn(R, d)),
    ),
    taken = [[x, y], ...R.doors.map(doorstep)];
  for (const q of within(R)) {
    if (!Cistern.stepAt(q.x - R.x, q.y - R.y) && !taken.some(p => far(p, [q.x - R.x, q.y - R.y]) < 1.5)) {
      taken.push([q.x - R.x, q.y - R.y]);
      continue;
    }
    const edge = [];
    for (let j = 0; j < GH; j++)
      for (let i = 0; i < GW; i++)
        if ((!i || !j || i === GW - 1 || j === GH - 1) && taken.every(p => far(p, [i, j]) >= 2)) edge.push([i, j]);
    const p = edge.sort((a, b) => far(a, [q.x - R.x, q.y - R.y]) - far(b, [q.x - R.x, q.y - R.y]))[0];
    if (!p) continue;
    taken.push(p);
    Object.assign(q, { x: R.x + p[0], y: R.y + p[1] });
  }
  wallIn(level.cells, R, 'r');
  Object.assign(R, { kind: 'quiet', name: HOMES.cistern.n, floor, pack: [], goal: null, find: null, cleared: true, flooded: true });
  delete R.tries;
  delete R.worn;
  Object.assign(t, { x: R.x + x, y: R.y + y });
  T.push(Cistern.chestIn(R));
  return true;
}

/**
 * Who stands where when the party comes in by `door`, which is one of the room's own doors, or a place in room coordinates.
 * `doors` may name all doors of the room, so that the risen come through a real one if they can.
 */
export function place(floor, door, pack, r, doors = []) {
  let S = spots(floor, door);
  for (let gap = 4.5; gap > 2 && (S.lairs.length <= pack.length || !S.rise.length); gap -= 0.5) S = spots(floor, door, gap);
  const at = doorstep(door),
    real = S.rise.filter(p => doors.some(d => String(doorstep(d)) === String(p)));
  const remote = S.rise.sort((a, b) => far(b, at) - far(a, at)).slice(0, 4);
  const rise = shuffle(r, real.length ? real : remote)[0];
  const mix = shuffle(
      r,
      S.lairs.filter(p => String(p) !== String(rise)),
    ),
    take = i => mix.splice(i < 0 ? 0 : i, 1)[0],
    high = p => floor.h[p[1]][p[0]] === 16;
  const lairs = Array(pack.length),
    who = k => Foes.FOES?.[k] || {};
  const turn = pack.map((k, i) => i).sort((a, b) => (who(pack[b]).boss || 0) - (who(pack[a]).boss || 0));
  for (const i of turn) {
    const foe = who(pack[i]);
    if ((foe.boss || foe.post) && floor.bell) {
      const by = p => far(p, [floor.bell.x, floor.bell.y]);
      lairs[i] = take(mix.indexOf([...mix].sort((a, b) => by(a) - by(b))[0]));
    } else lairs[i] = take(mix.findIndex(p => high(p) === !!(foe.range || pack[i] === 'archer')));
  }
  return { home: S.home, lairs, door: rise };
}

// ---- plans of a level ----------------------------------------------------------------------------------------------

/** Thrown when a plan has run out of space. The level is then started again. */
class Stuck extends Error {}
const SIZE = 120;

/**
 * Digs halls and rooms out of solid rock. Halls belong to zones. Halls of different zones never touch, so the only way from one zone to the next is
 * through a room.
 * That is what makes it impossible to reach the stairs without a fight, however the halls happen to run.
 */
class Dig {
  constructor(r) {
    this.r = r;
    this.int = intOf(r);
    this.flip = r() < 0.5;
    [this.w, this.h] = this.flip ? [GH, GW] : [GW, GH];
    this.hall = new Int8Array(SIZE * SIZE).fill(-1);
    this.shut = new Uint8Array(SIZE * SIZE);
    this.by = new Uint16Array(SIZE * SIZE);
    this.rooms = [];
    this.marks = [];
    this.last = null;
    this.entry = null;
  }
  i(x, y) {
    return y * SIZE + x;
  }
  zone(x, y) {
    return this.hall[this.i(x, y)];
  }
  /** Whether zone `z` may be dug here. */
  can(x, y, z) {
    return x > 2 && y > 2 && x < SIZE - 3 && y < SIZE - 3 && !this.shut[this.i(x, y)] && !(this.by[this.i(x, y)] & ~(1 << z));
  }
  dig(x, y, z) {
    if (!this.can(x, y, z)) throw new Stuck();
    this.hall[this.i(x, y)] = z;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) this.by[this.i(x + i, y + j)] |= 1 << z;
  }
  stroke(z, points, wide = 1) {
    for (let n = 1; n < points.length; n++) {
      const [x0, y0] = points[n - 1],
        [x1, y1] = points[n],
        dx = Math.sign(x1 - x0),
        dy = Math.sign(y1 - y0);
      const len = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let i = 0; i <= len; i++) for (let k = 0; k < wide; k++) this.dig(x0 + dx * i + (dy ? k : 0), y0 + dy * i + (dx ? k : 0), z);
    }
  }
  cells(z) {
    const L = [];
    for (let i = 0; i < this.hall.length; i++)
      if (this.hall[i] >= 0 && (z === undefined || this.hall[i] === z)) L.push([i % SIZE, Math.floor(i / SIZE)]);
    return L;
  }
  fits(x, y) {
    if (x < 5 || y < 5 || x + this.w > SIZE - 5 || y + this.h > SIZE - 5) return false;
    if (this.rooms.some(R => x <= R.x + this.w && R.x <= x + this.w && y <= R.y + this.h && R.y <= y + this.h)) return false;
    for (let j = -1; j <= this.h; j++) for (let i = -1; i <= this.w; i++) if (this.zone(x + i, y + j) >= 0) return false;
    return true;
  }
  room(x, y) {
    x = Math.round(x);
    y = Math.round(y);
    if (!this.fits(x, y)) throw new Stuck();
    for (let j = -1; j <= this.h; j++) for (let i = -1; i <= this.w; i++) this.shut[this.i(x + i, y + j)] = 1;
    const R = { n: this.rooms.length, x, y, doors: [] };
    this.rooms.push(R);
    return R;
  }
  /** A room with its middle about here. */
  about(cx, cy, spread = 2) {
    for (let t = 0; t < 40; t++) {
      const x = Math.round(cx - this.w / 2 + (this.r() * 2 - 1) * spread),
        y = Math.round(cy - this.h / 2 + (this.r() * 2 - 1) * spread);
      if (this.fits(x, y)) return this.room(x, y);
    }
    throw new Stuck();
  }
  /** Places for a door: the wall square, the hall square outside it, and what it costs to choose it. */
  gaps(R, z, side) {
    const L = [],
      add = (x, y, d, len, k) => {
        const [dx, dy] = N4[d],
          X = x + dx,
          Y = y + dy;
        if ((side !== undefined && side !== d) || !this.can(X, Y, z) || R.doors.some(q => Math.abs(q.x - x) + Math.abs(q.y - y) < 5))
          return;
        L.push({ x, y, d, X, Y, cost: Math.round(Math.abs(k - (len - 1) / 2)) + (R.doors.some(q => q.d === d) ? 14 : 0) + this.int(7) });
      };
    for (let i = 1; i < this.w - 1; i++) {
      add(R.x + i, R.y - 1, 3, this.w, i);
      add(R.x + i, R.y + this.h, 1, this.w, i);
    }
    for (let j = 1; j < this.h - 1; j++) {
      add(R.x - 1, R.y + j, 2, this.h, j);
      add(R.x + this.w, R.y + j, 0, this.h, j);
    }
    return L;
  }
  /** Digs the best way from one of `from` to a square that `done` accepts, liking straight halls that keep their distance from others. */
  way(from, z, done) {
    const best = new Map(),
      heap = [],
      push = n => {
        let i = heap.push(n) - 1;
        while (i) {
          const p = (i - 1) >> 1;
          if (heap[p].c <= heap[i].c) break;
          [heap[p], heap[i]] = [heap[i], heap[p]];
          i = p;
        }
      };
    const pop = () => {
      const top = heap[0],
        end = heap.pop();
      if (heap.length) {
        heap[0] = end;
        for (let i = 0; ;) {
          let m = i;
          for (const k of [2 * i + 1, 2 * i + 2]) if (k < heap.length && heap[k].c < heap[m].c) m = k;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]];
          i = m;
        }
      }
      return top;
    };
    for (const f of from) push({ c: f.cost * 2, x: f.X, y: f.Y, d: f.d, from: null, gap: f });
    while (heap.length) {
      const n = pop(),
        key = this.i(n.x, n.y) * 4 + n.d;
      if (best.has(key)) continue;
      best.set(key, 1);
      const end = done(n.x, n.y);
      if (end) {
        const path = [];
        for (let q = n; q; q = q.from) path.unshift([q.x, q.y]);
        for (const [x, y] of path) this.dig(x, y, z);
        return { gap: n.gap, path, end };
      }
      if (n.c > 260) break;
      for (let d = 0; d < 4; d++) {
        if ((d + 2) % 4 === n.d) continue;
        const x = n.x + N4[d][0],
          y = n.y + N4[d][1];
        if (!this.can(x, y, z)) continue;
        const beside = this.zone(x, y) < 0 && this.by[this.i(x, y)] ? 5 : 0;
        push({ c: n.c + 2 + beside + (d === n.d ? 0 : 7), x, y, d, from: n, gap: n.gap });
      }
    }
    throw new Stuck();
  }
  door(R, gap, z) {
    R.doors.push({ x: gap.x, y: gap.y, d: gap.d, z, X: gap.X, Y: gap.Y });
  }
  /** Opens a door in a room and joins it to the halls of a zone that has some already. */
  join(R, z, side) {
    const W = this.way(this.gaps(R, z, side), z, (x, y) => this.zone(x, y) === z);
    this.door(R, W.gap, z);
    return W;
  }
  /** Joins two rooms by a hall of their own. */
  link(A, B, z) {
    const T = this.gaps(B, z),
      W = this.way(this.gaps(A, z), z, (x, y) => T.find(t => t.X === x && t.Y === y));
    this.door(A, W.gap, z);
    this.door(B, W.end, z);
    return W;
  }
  /** The next room after `A`, beyond a hall of zone `z`, on one of the sides in `dirs`. */
  onward(A, z, dirs = [0, 1, 2, 3]) {
    for (const d of shuffle(this.r, dirs))
      for (let t = 0; t < 12; t++) {
        const [dx, dy] = N4[d],
          gap = 3 + this.int(5),
          slip = this.int(15) - 7,
          x = A.x + dx * (this.w + gap) + (dx ? 0 : slip);
        const y = A.y + dy * (this.h + gap) + (dy ? 0 : slip);
        if (!this.fits(x, y)) continue;
        const B = this.room(x, y);
        this.link(A, B, z);
        return B;
      }
    throw new Stuck();
  }
  /** One more room somewhere beside the halls of a zone. */
  extra(z) {
    const L = this.cells(z);
    for (let t = 0; t < 60 && L.length; t++) {
      const [x, y] = L[this.int(L.length)],
        d = this.int(4),
        [dx, dy] = N4[d],
        gap = 2 + this.int(4);
      const X = Math.round(dx ? x + (dx > 0 ? gap : -gap - this.w + 1) : x - this.int(this.w));
      const Y = Math.round(dy ? y + (dy > 0 ? gap : -gap - this.h + 1) : y - this.int(this.h));
      if (!this.fits(X, Y)) continue;
      const R = this.room(X, Y);
      this.join(R, z);
      return R;
    }
    throw new Stuck();
  }
  /** Steps through halls of one zone from a square, or from several. */
  walk(starts, z) {
    const D = new Map(starts.map(([x, y]) => [this.i(x, y), 0])),
      todo = [...starts];
    for (const [x, y] of todo)
      for (const [a, b] of N4) {
        const k = this.i(x + a, y + b);
        if (this.hall[k] === z && !D.has(k)) {
          D.set(k, D.get(this.i(x, y)) + 1);
          todo.push([x + a, y + b]);
        }
      }
    return D;
  }
  /** A short cut between two parts of a zone that are close together but a long walk apart. */
  loop(z) {
    const L = shuffle(this.r, this.cells(z)).slice(0, 80);
    for (const [x, y] of L)
      for (let d = 0; d < 4; d++) {
        const [dx, dy] = N4[d],
          path = [];
        let X = x + dx,
          Y = y + dy;
        while (
          path.length < 15 &&
          this.zone(X, Y) < 0 &&
          this.can(X, Y, z) &&
          this.zone(X + dy, Y + dx) < 0 &&
          this.zone(X - dy, Y - dx) < 0
        ) {
          path.push([X, Y]);
          X += dx;
          Y += dy;
        }
        if (path.length < 3 || this.zone(X, Y) !== z || (this.walk([[x, y]], z).get(this.i(X, Y)) ?? 0) < path.length + 18) continue;
        for (const p of path) this.dig(...p, z);
        return true;
      }
    return false;
  }
  /** Whether a square can be dug as the next one of a passage that leads nowhere else. `prev` is where it comes from. */
  lone(x, y, z, [px, py]) {
    if (this.zone(x, y) >= 0 || !this.can(x, y, z)) return false;
    const dx = x - px,
      dy = y - py;
    for (const [a, b] of [
      [dx, dy],
      [dy, dx],
      [-dy, -dx],
      [dx + dy, dy + dx],
      [dx - dy, dy - dx],
    ])
      if (this.zone(x + a, y + b) >= 0) return false;
    return true;
  }
  /** A way for a dead end of `len` squares off zone `z`, perhaps round a corner, or null. Nothing is dug yet. */
  spur(z, len, from = this.cells(z)) {
    for (let t = 0; t < 150 && from.length; t++) {
      const at = from[this.int(from.length)],
        first = this.int(4);
      let d = first,
        p = at;
      const path = [],
        bend = len > 3 && this.int(2) ? 2 + this.int(len - 3) : 99;
      if (this.nearDoor(...at, 1)) continue;
      while (path.length < len) {
        if (path.length === bend) d = (d + (this.int(2) ? 1 : 3)) % 4;
        const q = [p[0] + N4[d][0], p[1] + N4[d][1]];
        if (!this.lone(...q, z, p)) break;
        path.push(q);
        p = q;
      }
      if (path.length === len) return { at, path };
    }
    return null;
  }
  /** How many squares lie open before somebody who comes out of the end of `path`, once it has been dug. */
  open(path) {
    const [x, y] = path.at(-2),
      [p, q] = path.at(-1),
      way = new Set(path.map(String));
    const free = n => [x + (x - p) * n, y + (y - q) * n];
    let n = 0;
    while (n < VISTA && (way.has(free(n + 1).join()) || this.zone(...free(n + 1)) >= 0)) n++;
    return n;
  }
  nearDoor(x, y, n) {
    return this.rooms.some(R => R.doors.some(q => Math.abs(q.X - x) + Math.abs(q.Y - y) <= n));
  }
  mark(k, x, y, o = {}) {
    this.marks.push({ k, x, y, ...o });
  }
  taken(x, y, n = 1) {
    return this.marks.some(m => Math.abs(m.x - x) + Math.abs(m.y - y) <= n);
  }
  /** A dead end with something at the end of it. */
  nook(z, len, k) {
    const S = this.spur(z, len) || this.spur(z, 1);
    if (!S || this.taken(...S.path[0], 2)) return false;
    for (const p of S.path) this.dig(...p, z);
    this.mark(k, ...S.path.at(-1));
    return true;
  }
  /** A small open place where halls meet or bend. */
  widen(z) {
    for (let t = 0; t < 30; t++) {
      const L = this.cells(z),
        [x, y] = L[this.int(L.length)],
        all = [[0, 0], ...N8].map(([i, j]) => [x + i, y + j]);
      if (all.every(p => this.can(...p, z))) {
        for (const p of all) this.dig(...p, z);
        return;
      }
    }
  }
}

const C = SIZE / 2;
/** The plans. Each one digs its halls and rooms, leaves the way in to zone 0, and names the last room before the stairs. */
const PLANS = {
  // A hall runs all the way round one room in the middle.
  ring(b) {
    const w = b.w + 5 + b.int(5),
      h = b.h + 5 + b.int(5),
      x = C - (w >> 1),
      y = C - (h >> 1);
    b.stroke(0, [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
      [x, y],
    ]);
    const M = b.about(x + w / 2 + 0.5, y + h / 2 + 0.5, 1);
    b.join(M, 0);
    if (b.int(3)) b.join(M, 0);
    const out = d => {
        const [dx, dy] = N4[d];
        return b.about(C + dx * (w / 2 + b.w / 2 + 4) + dy * (b.int(13) - 6), C + dy * (h / 2 + b.h / 2 + 4) + dx * (b.int(13) - 6), 1);
      },
      [p, q, s] = shuffle(b.r, [0, 1, 2, 3]);
    const G = out(p);
    b.join(G, 0);
    const H = out(q);
    b.join(H, 0);
    b.last = b.onward(G, 1, [p, q]);
    if (b.int(2)) b.join(H, 1);
    else if (b.int(2)) b.join(out(s), 0);
  },
  // Everything meets in one open place, held up by piers.
  hub(b) {
    const s = 3 + b.int(2);
    for (let y = -s; y <= s; y++)
      for (let x = -s; x <= s; x++) {
        const i = Math.abs(x),
          j = Math.abs(y);
        if (!(i === 2 && j === 2) && i + j < s * 2 - 1) b.dig(C + x, C + y, 0);
      }
    const D = shuffle(b.r, [0, 1, 2, 3]),
      arm = (d, len) => {
        const [dx, dy] = N4[d],
          slip = b.int(9) - 4;
        const R = b.about(C + dx * (s + len + b.w / 2) + dy * slip, C + dy * (s + len + b.h / 2) + dx * slip, 1);
        b.join(R, 0);
        return R;
      };
    const G = arm(D[0], 4 + b.int(5)),
      H = arm(D[1], 4 + b.int(5));
    arm(D[2], 4 + b.int(7));
    const [dx, dy] = N4[D[3]];
    b.stroke(0, [
      [C + dx * s, C + dy * s],
      [C + dx * (s + 9), C + dy * (s + 9)],
    ]);
    b.entry = [C + dx * (s + 9), C + dy * (s + 9)];
    b.last = b.onward(G, 1, [D[0], D[1]]);
    if (b.int(2)) b.join(H, 1);
    else b.extra(0);
  },
  // One long, wide gallery with rooms on both sides, and a narrow way behind them.
  gallery(b) {
    const len = 3 * (b.w + 3) + b.int(6),
      x = C - (len >> 1);
    b.stroke(
      0,
      [
        [x, C],
        [x + len, C],
      ],
      2,
    );
    const up = [],
      n = 3;
    for (let i = 0; i < n; i++) {
      const R = b.about(x + ((i + 0.5) * len) / n, C - b.h / 2 - 2 - b.int(3), 0.8);
      b.join(R, 0, 1);
      up.push(R);
    }
    for (const i of shuffle(b.r, [0, 1, 2]).slice(0, 1 + b.int(2)))
      b.join(b.about(x + ((i + 0.5) * len) / n, C + b.h / 2 + 4 + b.int(3), 1.5), 0, 3);
    const G = b.int(2) ? 0 : 2,
      L = b.about(x + ((G ? 0.7 + b.r() : 1.3 + b.r()) * len) / n, C - b.h * 1.5 - 9, 2);
    b.link(up[G], L, 1);
    b.last = L;
    if (b.int(2)) b.join(up[1], 1);
    b.entry = null;
  },
  // Two long halls cross. The rooms stand in the corners and open on both.
  crossroads(b) {
    const a = b.w + 4 + b.int(5),
      c = b.h + 4 + b.int(5);
    b.stroke(
      0,
      [
        [C - a, C],
        [C + a, C],
      ],
      1 + b.int(2),
    );
    b.stroke(
      0,
      [
        [C, C - c],
        [C, C + c],
      ],
      1 + b.int(2),
    );
    const Q = shuffle(b.r, [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ])
      .slice(0, 3 + b.int(2))
      .map(([i, j]) => {
        const R = b.about(C + i * (b.w / 2 + 4) + 0.5, C + j * (b.h / 2 + 4) + 0.5, 1.5);
        b.join(R, 0, i > 0 ? 2 : 0);
        if (b.r() < 0.65) b.join(R, 0, j > 0 ? 3 : 1);
        return R;
      });
    const d = b.int(4),
      [dx, dy] = N4[d],
      G = b.about(C + dx * (a + b.w / 2 + 3), C + dy * (c + b.h / 2 + 3), 1);
    b.join(G, 0, (d + 2) % 4);
    b.last = b.onward(G, 1, [d, (d + 1) % 4, (d + 3) % 4]);
    if (!b.int(3)) b.join(Q[0], 1);
    b.entry = [C - dx * a, C - dy * c];
  },
  // Twice there are two ways on, each through a room of its own.
  choices(b) {
    const gap = b.h + 6 + b.int(4),
      y0 = C - gap / 2,
      y1 = C + gap / 2,
      step = b.w + 8 + b.int(3),
      x = C - step * 1.2;
    b.stroke(
      0,
      [
        [(x - step / 2) | 0, y0 | 0],
        [(x - step / 2) | 0, y1 | 0],
      ],
      1 + b.int(2),
    );
    const A = b.about(x + 2, y0, 1),
      B = b.about(x + 2, y1, 1);
    b.join(A, 0);
    b.join(B, 0);
    const m = Math.round(x + step / 2 + 2);
    b.stroke(1, [
      [m, y0 | 0],
      [m, y1 | 0],
    ]);
    b.join(A, 1);
    b.join(B, 1);
    const D = b.about(x + step + 4, y0, 1),
      E = b.about(x + step + 4, y1, 1);
    b.join(D, 1);
    b.join(E, 1);
    b.last = b.onward(D, 2, [0]);
    b.join(E, 2);
  },
  // Room after room, with passages that branch off between them.
  procession(b) {
    let d = b.int(4),
      R = b.room(C - 5, C - 5);
    const [dx, dy] = N4[d],
      X = C - dx * (b.w / 2 + 8),
      Y = C - dy * (b.h / 2 + 8);
    b.stroke(
      0,
      [
        [X, Y],
        [X - dx * 8, Y - dy * 8],
      ].map(p => p.map(Math.round)),
    );
    b.join(R, 0);
    const turn = b.int(2) ? 1 : 3;
    for (let z = 1; z < 4; z++) {
      R = b.onward(R, z, [d, (d + turn) % 4]);
      if (b.int(2)) d = (d + turn) % 4;
    }
    b.last = R;
    b.extra(b.int(3));
    if (b.int(2)) b.extra(1 + b.int(2));
  },
  // Two long halls side by side with rungs between them, and rooms between the rungs.
  ladder(b) {
    const n = 2 + b.int(2),
      step = b.w + 5,
      len = n * step,
      x = C - (len >> 1),
      y = C - ((b.h + 5) >> 1),
      Y = y + b.h + 5 + b.int(3);
    b.stroke(0, [
      [x, y],
      [x + len, y],
    ]);
    b.stroke(
      0,
      [
        [x, Y],
        [x + len, Y],
      ],
      1 + b.int(2),
    );
    for (let i = 0; i <= n; i++)
      b.stroke(0, [
        [x + i * step, y],
        [x + i * step, Y],
      ]);
    for (let i = 0; i < n; i++) {
      const R = b.about(x + (i + 0.5) * step + 0.5, (y + Y) / 2 + 0.5, 1);
      const s = b.int(2);
      b.join(R, 0, s ? 1 : 3);
      if (b.int(2)) b.join(R, 0, s ? 3 : 1);
    }
    const up = b.int(2) ? 3 : 1,
      G = b.about(x + (b.int(2) ? 0.3 : 0.7) * len, up === 3 ? y - b.h / 2 - 3 : Y + b.h / 2 + 5, 2);
    b.join(G, 0, (up + 2) % 4);
    b.last = b.onward(G, 1, [up, 0, 2]);
    if (b.int(2)) b.join(b.about(x + len / 2, up === 1 ? y - b.h / 2 - 4 : Y + b.h / 2 + 5, 8), 0);
  },
  // The hall winds to and fro. Rooms in the bends are the short way.
  serpent(b) {
    const w = 2 * (b.w + 4) + b.int(4),
      p = b.h + 5,
      x = C - (w >> 1),
      y = C - p;
    b.stroke(0, [
      [x, y],
      [x + w, y],
      [x + w, y + p],
      [x, y + p],
      [x, y + 2 * p],
      [x + w, y + 2 * p],
    ]);
    b.entry = [x, y];
    const A = b.about(x + w * 0.28, y + p / 2 + 0.5, 1),
      B = b.about(x + w * 0.72, y + p * 1.5 + 0.5, 1);
    for (const R of [A, B]) {
      b.join(R, 0, 3);
      b.join(R, 0, 1);
    }
    if (b.int(2)) b.join(b.about(x + w * 0.75, y + p / 2 + 0.5, 1), 0, b.int(2) ? 3 : 1);
    if (b.int(2)) b.join(b.about(x + w * 0.25, y + p * 1.5 + 0.5, 1), 0, b.int(2) ? 3 : 1);
    const G = b.about(x + w + b.w / 2 + 3, y + 2 * p, 3);
    b.join(G, 0);
    b.last = b.onward(G, 1, [1, 3, 0]);
  },
  // An open court with a walk round it, and rooms on its sides.
  cloister(b) {
    const w = 11 + 2 * b.int(3),
      h = 9 + 2 * b.int(3),
      x = C - (w >> 1),
      y = C - (h >> 1),
      solid = b.int(2);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const rim = Math.min(i, j, w - 1 - i, h - 1 - j),
          pier = rim === 2 ? (i + j) % 2 === 0 : solid ? rim > 2 : rim === 4 && (i + j) % 2 === 0;
        if (!pier) b.dig(x + i, y + j, 0);
      }
    const D = shuffle(b.r, [0, 1, 2, 3]),
      at = d => {
        const [dx, dy] = N4[d],
          slip = b.int(7) - 3,
          R = b.about(C + dx * (w / 2 + b.w / 2 + 2) + dy * slip, C + dy * (h / 2 + b.h / 2 + 2) + dx * slip, 1);
        b.join(R, 0, (d + 2) % 4);
        return R;
      };
    const G = at(D[0]),
      H = at(D[1]);
    at(D[2]);
    b.last = b.onward(G, 1, [D[0], D[1]]);
    if (b.int(3)) b.join(H, 1);
    else b.extra(1);
  },
  // Two halves, each with a loop of its own. Two rooms join them.
  halves(b) {
    const w = 9 + b.int(5),
      h = b.h * 2 + 5 + b.int(5),
      gap = b.w + 5,
      y = C - (h >> 1);
    const box = (z, x) =>
        b.stroke(z, [
          [x, y],
          [x + w, y],
          [x + w, y + h],
          [x, y + h],
          [x, y],
        ]),
      x0 = C - (gap >> 1) - w,
      x1 = x0 + w + gap;
    box(0, x0);
    box(1, x1);
    for (const j of [0.24, 0.76]) {
      const R = b.about(C + 0.5, y + h * j, 1);
      b.join(R, 0, 2);
      b.join(R, 1, 0);
    }
    const s = b.int(2) ? 1 : 3;
    const A = b.about(x0 + (b.int(2) ? 0 : w), s === 1 ? y + h + b.h / 2 + 4 : y - b.h / 2 - 3, 2);
    b.join(A, 0);
    const L = b.about(x1 + w + b.w / 2 + 3, y + h * b.r(), 2);
    b.join(L, 1);
    b.last = L;
    if (b.int(2)) b.extra(b.int(2));
  },
  // No plan at all: rooms where the rock allowed them, and halls dug from one to the next.
  warren(b) {
    const L = [],
      W = b.w * 4 + 6,
      H = b.h * 3 + 14;
    for (let t = 0; L.length < 6 && t < 500; t++) {
      const x = (C - W / 2 + b.r() * (W - b.w)) | 0,
        y = (C - H / 2 + b.r() * (H - b.h)) | 0;
      if (L.every(R => Math.abs(R.x - x) > b.w + 3 || Math.abs(R.y - y) > b.h + 3) && b.fits(x, y)) L.push(b.room(x, y));
    }
    if (L.length < 6) throw new Stuck();
    L.sort((p, q) => p.x - q.x);
    b.link(L[0], L[1], 0);
    b.join(L[2], 0);
    b.link(L[1], L[3], 1);
    b.join(L[2], 1);
    b.join(L[4], 1);
    b.join(L[5], 1);
    b.last = L[5];
    if (b.int(2)) b.join(L[0], 0);
  },
};
export const LEVEL_PLANS = Object.keys(PLANS);

/** Things to be found on each level, so that the whole game uses about as many as the story has. */
const EVENTS_AT = [4, 4, 4, 4, 4, 4],
  NOTES_AT = [3, 3, 4, 3, 3, 3];
/**
 * What a level gets out of a list that lasts for the whole game: the list is shuffled once for each seed and dealt from the first level down, so
 * nothing comes up twice.
 * `list` is an object by id whose values may name the `area` they belong to. An array is taken to hold only what is still free, so this level simply
 * takes its share of it.
 */
export function deal(list, seed, depth, counts) {
  const all = Array.isArray(list)
    ? list.map(id => (typeof id === 'string' ? { id } : id))
    : Object.entries(list || {}).map(([id, v]) => ({ id, area: v?.area }));
  const left = shuffle(rng(mixed(seed, Array.isArray(list) ? 60 + depth : 60)), all);
  let mine = [];
  for (let d = Array.isArray(list) ? depth : 1; d <= depth; d++) {
    const fit = left.filter(q => !q.area || q.area === areaOf(d)); // What belongs here goes first, as it cannot come up anywhere else.
    fit.sort((a, b) => (b.area ? 1 : 0) - (a.area ? 1 : 0));
    mine = fit.slice(0, counts[d - 1]);
    for (const q of mine) left.splice(left.indexOf(q), 1);
  }
  return mine.map(q => q.id);
}

/** Digs one level: the plan, then the dead ends and what lies in them. */
function carve(r, plan, depth, want, tales) {
  const b = new Dig(r),
    int = b.int;
  PLANS[plan](b);
  const L = b.last,
    end = Math.max(...L.doors.map(d => d.z)) + 1,
    inner = () => int(end);
  for (let t = 0; b.rooms.length < want && t < 3; t++) b.extra(inner());
  if (b.rooms.length > (isBoss(depth) ? 6 : 7) || b.rooms.length < 5) throw new Stuck();
  if (L.doors.some(d => d.z !== end - 1)) throw new Stuck();
  // It comes on top of the others, so that a level does not lose a fight to it.
  for (const id of tales) if (HOMES[id]) b.extra(inner()).home = id;
  if (depth < DEPTHS) {
    // The stairs lie behind the last room.
    const g = shuffle(r, b.gaps(L, end)).sort((p, q) => p.cost - q.cost);
    let done = false;
    for (const gap of g) {
      const path = [[gap.X, gap.Y]],
        len = 3 + int(5),
        bend = 1 + int(4);
      let d = gap.d;
      while (path.length < len) {
        if (path.length === bend && int(2)) d = (d + (int(2) ? 1 : 3)) % 4;
        const p = path.at(-1),
          q = [p[0] + N4[d][0], p[1] + N4[d][1]];
        if (!b.lone(...q, end, p)) break;
        path.push(q);
      }
      if (path.length < 3) continue;
      for (const p of path) b.dig(...p, end);
      b.door(L, gap, end);
      b.mark('down', ...path.at(-1));
      done = true;
      break;
    }
    if (!done) throw new Stuck();
  }
  for (let z = 0; z < end; z++) if (int(3)) b.loop(z);
  for (let i = 0; i < 2 + int(3); i++) b.widen(inner());
  // The way in is a dead end as well, a good walk from the rooms that lead on.
  const leads = b.rooms.filter(R => R.doors.some(d => d.z !== 0)),
    gates = leads.flatMap(R => R.doors.filter(d => d.z === 0).map(d => [d.X, d.Y]));
  const D = b.walk(gates, 0);
  let S = null,
    from = b.entry && b.cells(0).filter(p => far(p, b.entry) < 4);
  for (let i = 0; i < 14; i++) {
    const s = b.spur(0, 4 + int(3), from?.length && i < 4 ? from : undefined);
    if (!s) continue;
    s.v = (D.get(b.i(...s.at)) || 0) + (from && i < 4 ? 12 : 0) + r() * 8 + (b.open(s.path) < VISTA ? 0 : 40);
    if (!S || s.v > S.v) S = s;
  }
  if (!S) throw new Stuck();
  for (const p of S.path) b.dig(...p, 0);
  b.mark('up', ...S.path.at(-1), { next: S.path.at(-2) });
  if (depth < DEPTHS && int(2)) b.nook(end, 1, 'chest');
  let chests = 2 + int(2);
  for (let t = 0; chests && t < 20; t++) if (b.nook(inner(), 3 + int(5), 'chest')) chests--;
  if (chests > 1) throw new Stuck();
  // Every level has one lantern, because the way home and back depends on it.
  let lantern = false;
  for (let t = 0; !lantern && t < 20; t++) lantern = b.nook(inner(), 1 + int(3), 'lantern');
  if (!lantern) throw new Stuck();
  return { b, end };
}

/** Every hall square that leads to nothing is filled in again, or the player would walk down it for nothing. */
function prune(b) {
  for (let more = true; more;) {
    more = false;
    for (const [x, y] of b.cells()) {
      if (b.taken(x, y, 0) || b.nearDoor(x, y, 0) || N4.filter(([i, j]) => b.zone(x + i, y + j) >= 0).length > 1) continue;
      b.hall[b.i(x, y)] = -1;
      more = true;
    }
  }
}

/**
 * Digs one or two small chambers beside the halls, each behind a door that nobody can see. The door is still rock when the level is made, and nothing
 * but treasure lies behind it, so a party that never finds it misses nothing it needs. Each chamber is a zone of its own, which keeps every other hall
 * away from it. `r` are dice of their own, so that the rest of the level does not depend on where a chamber finds room.
 */
function conceal(b, r) {
  const int = intOf(r),
    halls = b.cells(),
    xs = [...halls.map(p => p[0]), ...b.rooms.flatMap(R => [R.x, R.x + b.w - 1])],
    ys = [...halls.map(p => p[1]), ...b.rooms.flatMap(R => [R.y, R.y + b.h - 1])];
  // Inside the rock that the level has anyway, or it could grow too large to be saved.
  const x0 = Math.min(...xs),
    x1 = Math.max(...xs),
    y0 = Math.min(...ys),
    y1 = Math.max(...ys);
  for (let left = 1 + int(2), z = 15, t = 0; left && t < 600; t++) {
    const [x, y] = halls[int(halls.length)],
      [dx, dy] = N4[int(4)],
      X = x + dx,
      Y = y + dy,
      wide = 2 + int(2),
      deep = 2 + int(2),
      slip = int(wide),
      room = [];
    for (let i = 0; i < wide; i++) for (let j = 1; j <= deep; j++) room.push([X + dx * j + dy * (i - slip), Y + dy * j + dx * (i - slip)]);
    if (
      b.taken(x, y, 1) ||
      b.nearDoor(x, y, 1) ||
      b.shut[b.i(X, Y)] ||
      [
        [X, Y],
        [X + dy, Y + dx],
        [X - dy, Y - dx],
      ].some(p => b.zone(...p) >= 0)
    )
      continue;
    if (!room.every(p => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1 && b.can(...p, z))) continue;
    for (const p of room) b.dig(...p, z);
    b.mark('secret', X, Y, { next: [x, y] });
    b.mark('hoard', ...room[deep * int(wide) + deep - 1]);
    z--;
    left--;
  }
}

/** The level as rows of text, turned and mirrored by chance, with only as much rock round it as it needs. */
function frame(b) {
  const int = b.int,
    all = b.cells(),
    xs = [...all.map(p => p[0]), ...b.rooms.flatMap(R => [R.x - 1, R.x + b.w])];
  const ys = [...all.map(p => p[1]), ...b.rooms.flatMap(R => [R.y - 1, R.y + b.h])];
  const x0 = Math.min(...xs) - 1,
    x1 = Math.max(...xs) + 1,
    y0 = Math.min(...ys) - 1,
    y1 = Math.max(...ys) + 1,
    fx = int(2),
    fy = int(2);
  const w = b.flip ? y1 - y0 + 1 : x1 - x0 + 1,
    h = b.flip ? x1 - x0 + 1 : y1 - y0 + 1;
  const to = (x, y) => {
      let p = [x - x0, y - y0];
      if (b.flip) p.reverse();
      return [fx ? w - 1 - p[0] : p[0], fy ? h - 1 - p[1] : p[1]];
    },
    C2 = Array.from({ length: h }, () => Array(w).fill('#')),
    set = (x, y, c) => {
      const [X, Y] = to(x, y);
      C2[Y][X] = c;
    };
  for (const [x, y] of all) set(x, y, '.');
  const rooms = b.rooms.map(R => {
    for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) set(R.x + i, R.y + j, 'r');
    const [ax, ay] = to(R.x, R.y),
      [bx, by] = to(R.x + b.w - 1, R.y + b.h - 1),
      x = Math.min(ax, bx),
      y = Math.min(ay, by);
    const doors = R.doors.map(d => {
      set(d.x, d.y, '+');
      const [X, Y] = to(d.x, d.y);
      return { x: X, y: Y, side: X < x ? 'w' : X >= x + GW ? 'e' : Y < y ? 'n' : 's', z: d.z };
    });
    return { x, y, doors, home: R.home };
  });
  return {
    cells: C2.map(L => L.join('')),
    w,
    h,
    rooms,
    marks: b.marks.map(m => {
      const [x, y] = to(m.x, m.y);
      return { ...m, x, y, next: m.next && to(...m.next) };
    }),
  };
}

const mixed = (seed, depth) => {
  let s = Math.imul((seed ^ (seed >>> 15)) + depth * 0x9e3779b1, 0x85ebca6b);
  s ^= s >>> 13;
  s = Math.imul(s, 0xc2b2ae35);
  return (s ^ (s >>> 16)) >>> 0;
};
/** Which plan each level has. All six are different in one game. */
export const planOf = (seed, depth) => shuffle(rng(mixed(seed, 77)), LEVEL_PLANS)[depth - 1];

/**
 * One level, the same every time for the same seed and depth.
 * Options: `events` and `notes` (see `deal`), `finds` (GEAR ids), `pack` (a list, or a function like `packFor`), `name`, and `r` in place of the
 * level's own dice.
 */
export function makeLevel(
  seed,
  depth,
  {
    r = rng(mixed(seed, depth)),
    events = [],
    notes = [],
    finds = Object.keys(GEAR),
    pack = Foes.packFor,
    name = LEVEL_NAME[depth - 1],
  } = {},
) {
  const int = intOf(r),
    area = areaOf(depth),
    boss = isBoss(depth),
    want = 5 + int(boss ? 2 : 3);
  let plan = planOf(seed, depth),
    dug = null;
  for (let t = 0; !dug; t++) {
    if (t === 400) plan = LEVEL_PLANS[int(LEVEL_PLANS.length)];
    if (t > 3000) throw new Error('No level could be dug for ' + seed + '/' + depth);
    try {
      const tales = deal(events, seed, depth, EVENTS_AT),
        { b, end } = carve(r, plan, depth, want, tales),
        papers = deal(notes, seed, depth, NOTES_AT);
      furnish(b, end, depth, tales, papers);
      prune(b);
      conceal(b, rng(mixed(seed, 200 + depth)));
      dug = { ...frame(b), last: b.last.n, end, tales };
      if (Math.max(dug.w, dug.h) > 72) dug = null;
      // A level that begins in front of a wall is dug again. After many tries any will do.
      const up = dug?.marks.find(m => m.k === 'up');
      if (up && t < 300 && viewOf(dug.cells, ...up.next, [up.next[0] - up.x, up.next[1] - up.y]) < VISTA) dug = null;
    } catch (e) {
      if (!(e instanceof Stuck)) throw e;
    }
  }
  const { cells, w, h, last } = dug,
    used = [];
  const rooms = dug.rooms.map((R, i) => ({
    id: 'r' + (i + 1),
    x: R.x,
    y: R.y,
    kind: R.home ? 'quiet' : 'crypt',
    home: R.home,
    zones: new Set(R.doors.map(d => d.z)),
    doors: R.doors.map(({ x, y, side }) => ({ x, y, side, at: doorstep({ x: x - R.x, y: y - R.y }) })),
  }));
  // Rooms that nobody has to go through are the ones worth guarding, or the ones that are quiet.
  const aside = shuffle(
    r,
    rooms.filter((R, i) => i !== last && !R.home && R.zones.size === 1),
  );
  const others = shuffle(
    r,
    rooms.filter((R, i) => i !== last && !R.home && R.zones.size > 1),
  );
  const finale = END_ROOMS[depth];
  rooms[last].kind = boss ? 'boss' : 'vault';
  if (aside.length > 1 && r() < 0.5) aside.pop().kind = 'quiet';
  const vault = [...aside, ...others][0];
  if (vault) vault.kind = 'vault';
  // Two levels share one shuffled list, and the second begins further down in it. A room that only one level may have is moved towards the front there, or it would come up half as often as the others.
  const named = deck => {
    const L = shuffle(rng(mixed(seed, 50 + deck.length)), deck);
    for (const n of deck.filter(q => themeOf(q)?.level)) {
      const i = L.indexOf(n);
      L.splice(i, 1);
      if (themeOf(n).level === depth) L.splice(i >> 1, 0, n);
    }
    return L;
  };
  const N = Object.fromEntries(Object.entries(POOL[area]).map(([k, L]) => [k, named(L.map(q => q[0]))])),
    second = boss ? { crypt: 7, vault: 2, quiet: 1 } : {};
  const taken = { ...second };
  // The first fight of a new game is no place to find out that there are rooms where no spell works. That room changes places with another.
  if (depth === 1) {
    const near = nearest(cells, rooms, dug.marks.find(m => m.k === 'up').next),
      no = near?.kind === 'crypt' ? rooms.filter(R => R.kind === 'crypt' && !R.home).indexOf(near) : -1;
    const L = N.crypt;
    if (themeOf(L[no])?.silent) [L[no], L[no ? 0 : 1]] = [L[no ? 0 : 1], L[no]];
  }
  const prizes = deal(Object.fromEntries(finds.map(k => [k, {}])), seed, depth, [2, 1, 2, 1, 2, 1]);
  const chance = rng(mixed(seed, 400 + depth)),
    cards = [],
    drawn = _ => cards.pop(); // one number is still taken from the old dice, so that everything else in a level stays where it was
  const met = [],
    floors = rooms.map((R, i) => {
      const { id, x, y, kind, doors, home } = R,
        // Where a boss holds the last room, the room with a name of its own is the vault.
        own = R === (boss ? vault : rooms[last]) ? finale : null;
      if (home)
        return {
          id,
          x,
          y,
          kind,
          name: HOMES[home].n,
          doors,
          floor: HOMES[home].floor(doors.map(d => doorIn(R, d))),
          pack: [],
          goal: null,
          find: null,
          cleared: true,
          ...HOMES[home].more,
        };
      const drew =
        kind === 'quiet'
          ? null
          : kind === 'boss'
            ? 'prior'
            : kind === 'vault'
              ? 'slay'
              : drawn(r()) || (cards.push(...shuffle(chance, deckOf(depth))), cards.pop());
      const n = own ? 0 : (taken[kind] = (taken[kind] || 0) + 1),
        name = own ? own.n : N[kind][(n - 1) % N[kind].length],
        goal = (drew && themeOf(name)?.goal) || drew,
        floor = layRoom(r, { area, goal, doors: doors.map(d => doorIn(R, d)), avoid: used, only: own?.plan || themeOf(name)?.plan });
      used.push(floor.plan);
      const foes =
        own && pack === Foes.packFor
          ? [...own.pack]
          : pack === Foes.packFor && goal && themeOf(name)?.pack
            ? [...themeOf(name).pack]
            : goal
              ? [...(typeof pack === 'function' ? pack(r, depth, kind, met) : pack || [])].slice(0, 11)
              : [];
      // Dice of their own, so that everything else in a level stays where it was.
      const kit = kind === 'boss' && pack === Foes.packFor && rng(mixed(seed, 700 + depth))() < 0.5 ? 1 : 0;
      if (kit) foes.splice(0, 11, ...Foes.bossPack(depth, kit));
      const find = (kind === 'vault' && prizes.pop()) || null;
      return {
        id,
        x,
        y,
        kind,
        name,
        doors,
        floor,
        pack: foes,
        goal,
        find,
        cleared: !goal,
        ...(own && { end: depth }),
        ...(kit && { kit }),
      };
    });
  // What is wall in a room is wall in the level too, for the halls and the map.
  for (const R of floors) wallIn(cells, R, '#');
  const things = [],
    add = (k, x, y, o = {}) => things.push({ id: 't' + (things.length + 1), k, x, y, used: false, ...o });
  const gold = () => 12 + depth * 6 + int(16),
    chest = () => ({ gold: gold(), potions: r() < 0.4 ? 1 : 0 });
  let start = null;
  for (const m of dug.marks.filter(q => !['secret', 'hoard'].includes(q.k))) {
    if (m.k === 'up') {
      const [nx, ny] = m.next;
      start = { x: nx, y: ny, a: outlook(cells, nx, ny, m) };
    }
    const more = {
      chest,
      event: () => ({ event: m.id }),
      note: () => ({ note: m.id }),
      trap: () => ({ hidden: true, dmg: 3 + depth + int(4) }),
    }[m.k];
    add(m.k, m.x, m.y, more?.());
  }
  rooms.forEach((R, i) => {
    if (R.home) {
      const [x, y] = HOMES[R.home].at(
        floors[i].floor,
        R.doors.map(d => doorIn(R, d)),
      );
      add('event', R.x + x, R.y + y, { event: R.home });
      if (R.home === 'cistern') things.push(Cistern.chestIn(R));
    }
  });
  // A quiet room has a chest in the middle of it, unless an event has it.
  for (const R of floors.filter((q, i) => q.kind === 'quiet' && !rooms[i].home)) {
    const D = steps(R.floor, doorstep(doorIn(R, R.doors[0])));
    const L = shuffle(
      r,
      walked(D).filter(([x, y]) => {
        return !R.floor.h[y][x] && x > 1 && y > 1 && x < GW - 2 && y < GH - 2 && R.doors.every(d => far(d.at, [x, y]) > 2.5);
      }),
    );
    if (L[0]) add('chest', R.x + L[0][0], R.y + L[0][1], chest());
  }
  const q = rng(mixed(seed, 300 + depth));
  let door = null;
  for (const m of dug.marks) {
    if (m.k === 'secret') {
      add('secret', m.x, m.y, { hidden: true, out: m.next, ...(q() < 0.4 ? { lock: makeLock(q, area, depth) } : {}) });
      door = things.at(-1).id;
    }
    if (m.k === 'hoard')
      add('chest', m.x, m.y, { behind: door, gold: 20 + depth * 8 + Math.floor(q() * 20), potions: 1, lock: makeLock(q, area, depth) });
  }
  return { depth, area, name, plan, w, h, cells, start, rooms: floors, things, seen: {} };
}

/** The room with enemies whose door is the first that a party comes to from a place in the halls. */
function nearest(cells, rooms, at) {
  const Q = [at],
    seen = new Set([Q[0].join()]);
  for (const [x, y] of Q) {
    const R = rooms.find(q => q.doors.some(d => d.x === x && d.y === y));
    if (R && (R.home || R.kind === 'quiet')) continue;
    if (R) return R;
    for (const [a, b] of [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ]) {
      const k = [x + a, y + b].join();
      if ((cells[y + b]?.[x + a] ?? '#') === '#' || seen.has(k)) continue;
      seen.add(k);
      Q.push([x + a, y + b]);
    }
  }
  return null;
}

/** How many squares of hall the party has to see before it when it comes down the stairs of a new level. */
const VISTA = 4;
/** How many squares lie open from a place in one direction, up to eight. A door ends the view. */
function viewOf(cells, x, y, [a, b]) {
  let n = 0;
  while (n < 8 && !'# +'.includes(cells[y + b * (n + 1)]?.[x + a * (n + 1)] ?? '#')) n++;
  return n;
}
/** Where the party looks when it arrives: down the longest hall, and not at a wall. */
function outlook(cells, x, y, m) {
  const D = [
      [x - m.x, y - m.y],
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ].filter(([a, b]) => x + a !== m.x || y + b !== m.y),
    run = d => viewOf(cells, x, y, d);
  // Straight on wins unless it is shut.
  const d = run(D[0]) > 1 ? D[0] : D.reduce((p, q) => (run(q) > run(p) ? q : p));
  return Math.atan2(d[1], d[0]);
}
/**
 * Where a party stands that comes to a thing in the halls by a lantern or from below: beside it, looking down the longest hall. If there is nothing
 * to see from there, it stands at the first corner that has a view, at most four steps on. It never crosses a door or the wire of a trap.
 */
export function arrival(level, t) {
  const at = (x, y) => level.cells[y]?.[x] || '#',
    busy = (x, y) => level.things.some(q => q.x === x && q.y === y);
  const seen = new Set([t.x + ',' + t.y]),
    Q = [[t.x, t.y, 0]];
  let best = null;
  for (const [x, y, n] of Q) {
    if (n)
      for (const d of N4) {
        if (x + d[0] === t.x && y + d[1] === t.y) continue;
        const v = Math.min(5, viewOf(level.cells, x, y, d)) - n * 0.1;
        if (!best || v > best.v) best = { v, n, x, y, d };
      }
    if (n === 4 || (n && best.v > 3)) continue;
    for (const [a, b] of N4) {
      const X = x + a,
        Y = y + b,
        k = X + ',' + Y;
      if (seen.has(k) || !'.r'.includes(at(X, Y)) || busy(X, Y)) continue;
      seen.add(k);
      Q.push([X, Y, n + 1]);
    }
  }
  if (!best) return { x: t.x + 0.5, y: t.y + 0.5, a: 0 };
  return { x: best.x + 0.5, y: best.y + 0.5, a: Math.atan2(best.d[1], best.d[0]) };
}

/** Puts events, notes and traps into the halls. */
function furnish(b, end, depth, tales, papers) {
  const int = b.int;
  for (const id of tales.filter(k => !HOMES[k])) {
    let ok = false;
    for (let t = 0; !ok && t < 12; t++) ok = b.nook(int(end), 1 + int(3), 'event');
    if (!ok) throw new Stuck();
    b.marks.at(-1).id = id;
  }
  const floor = (n, test) => {
      const L = shuffle(
        b.r,
        b.cells().filter(([x, y]) => b.zone(x, y) < end && !b.taken(x, y, n) && !b.nearDoor(x, y, 2) && test(x, y)),
      );
      return L[0];
    },
    open = (x, y) => N4.filter(([i, j]) => b.zone(x + i, y + j) >= 0).length;
  for (const id of papers) {
    if (!(int(2) && b.nook(int(end), 1 + int(2), 'note'))) {
      const p = floor(4, (x, y) => open(x, y) > 1);
      if (!p) throw new Stuck();
      b.mark('note', ...p);
    }
    b.marks.at(-1).id = id;
  }
  const up = b.marks.find(m => m.k === 'up');
  for (let i = 0; i < Math.min(4, 1 + int(2) + (depth >> 1)); i++) {
    const p = floor(3, (x, y) => open(x, y) === 2 && far([x, y], [up.x, up.y]) > 7);
    if (p) b.mark('trap', ...p);
  }
}

// ---- helpers for whoever walks or draws ------------------------------------------------------------------------------

/**
 * Puts a lantern into a level that was made before there were any. It takes the place of the campfire. A level without one gets it in the halls
 * that can be reached without a fight, by a wall and away from the stairs. Whether it is lit is kept as `lit`, and `used` stays false.
 */
export function addLantern(level) {
  const T = level.things || [],
    old = T.filter(t => t.k === 'camp');
  for (const t of old) Object.assign(t, { k: 'lantern', used: false });
  if (!level.start || T.some(t => t.k === 'lantern')) return;
  const at = (x, y) => level.cells[y]?.[x] || '#',
    s = [Math.floor(level.start.x), Math.floor(level.start.y), 0],
    seen = new Set([s[0] + ',' + s[1]]),
    Q = [s];
  for (const [x, y, n] of Q)
    for (const [i, j] of N4) {
      const k = x + i + ',' + (y + j);
      if (at(x + i, y + j) === '.' && !seen.has(k)) {
        seen.add(k);
        Q.push([x + i, y + j, n + 1]);
      }
    }
  const free = Q.filter(
    ([x, y]) =>
      N4.some(([i, j]) => at(x + i, y + j) === '#') &&
      !N4.some(([i, j]) => at(x + i, y + j) === '+') &&
      T.every(t => far([t.x, t.y], [x, y]) > 1.5),
  );
  const p = free.find(q => q[2] >= 8) || free.at(-1);
  if (p) T.push({ id: 'lantern', k: 'lantern', x: p[0], y: p[1], used: false });
}

/** How wide and how deep a strongroom is. */
export const STRONG = { wide: 3, deep: 2 };
/** Where the torches of a room hang on its walls (see walk.js), as places along the wall. A strongroom door does not go there. */
const TORCHED = { n: [1, 4, 8], w: [1, 4, 8], s: [2, 7], e: [2, 7] };
/**
 * Where a strongroom can be dug into the rock beside a room: its door, the square in front of it, and the squares behind it, or null.
 * All of it has to lie in rock that touches no hall and no other room, or there would be a second way in.
 */
function strongBeside(level, R, pos, least = 2.5) {
  const rock = (x, y) => level.cells[y]?.[x] === '#',
    D = steps(R.floor, doorstep(doorIn(R, R.doors[0]))),
    L = [];
  for (const [side, dx, dy] of [
    ['n', 0, -1],
    ['s', 0, 1],
    ['w', -1, 0],
    ['e', 1, 0],
  ])
    for (let n = 1; n < (dx ? GH : GW) - 1; n++) {
      if (TORCHED[side].includes(n)) continue;
      const a = dx ? (dx < 0 ? 0 : GW - 1) : n,
        b = dy ? (dy < 0 ? 0 : GH - 1) : n,
        x = R.x + a,
        y = R.y + b;
      if (R.floor.h[b][a] || R.floor.props[[a, b]] || level.things.some(t => far([t.x, t.y], [x, y]) < 2)) continue;
      if (pos && far([pos.x, pos.y], [x + 0.5, y + 0.5]) < 3) continue;
      const gap = Math.min(...R.doors.map(d => far(d.at, [a, b])));
      if (gap < least || !walked(D).some(p => p[0] === a && p[1] === b)) continue;
      const at = (off, s) => [x + dx * off + dy * s, y + dy * off + dx * s],
        half = STRONG.wide >> 1,
        inner = [];
      let ok = true;
      for (let s = -half - 1; s <= half + 1; s++) for (let off = 1; off <= STRONG.deep + 2; off++) ok &&= rock(...at(off, s));
      if (!ok) continue;
      for (let s = -half; s <= half; s++) for (let off = 2; off <= STRONG.deep + 1; off++) inner.push(at(off, s));
      // Nothing should stand between the door and the room, or hide it from whoever comes in.
      const clear = [1, 2, 3].findIndex(k => R.floor.props[[a - dx * k, b - dy * k]]);
      L.push({ v: Math.min(gap, 5) + (clear < 0 ? 9 : clear * 3), x, y, door: at(1, 0), inner });
    }
  return L.sort((p, q) => q.v - p.v)[0] || null;
}
/** Digs it, and puts the event `t` in front of its door. The door is on the map like any other, and shut until the event is over. */
function digStrong(level, t, S) {
  const set = ([x, y], c) => (level.cells[y] = level.cells[y].slice(0, x) + c + level.cells[y].slice(x + 1));
  set(S.door, '+');
  for (const p of S.inner) set(p, '.');
  Object.assign(t, { x: S.x, y: S.y, strong: S.door });
  level.rev = (level.rev || 0) + 1;
}

/**
 * Puts the place that somebody's own story leads to, or with 'past' the pack of a party from an earlier game, into a level, unless it is there. With `room` it is behind the guards of an ordinary room, which gets that name, or
 * else in the halls that can be reached without a fight, at best at the end of one. With `strong` a strongroom is dug beside that room, and the
 * place is before its door. In a game that was saved when it was only a thing on the floor, it moves there. `pos` is where the party stands, because it would be odd to find it right there.
 */
export function addTale(level, id, room, pos, strong) {
  const T = level.things,
    event = id + ':place',
    at = (x, y) => level.cells[y]?.[x] || '#';
  const old = T.find(t => t.event === event);
  if (old && strong && !old.used && !old.strong) {
    const R = roomAt(level, old.x, old.y),
      S = R && (strongBeside(level, R, pos) || strongBeside(level, R, null, 1));
    if (S) digStrong(level, old, S);
    else if (R) {
      // No rock beside it: the place goes to another room, and this one is an ordinary room again.
      R.name = 'A Bare Room';
      T.splice(T.indexOf(old), 1);
    }
  }
  if (T.some(t => t.event === event)) return;
  const put = (x, y) => T.push({ id: event, k: 'event', event, x, y, used: false }),
    free = ([x, y]) => T.every(t => far([t.x, t.y], [x, y]) > 1.5) && !(pos && far([pos.x, pos.y], [x, y]) < 5);
  if (room) {
    const rooms = level.rooms.filter(
      R =>
        !(
          R.kind !== 'crypt' ||
          R.cleared ||
          R.tries?.length ||
          R.worn ||
          R.home ||
          // A room with enemies of its own, such as the Mirror Room, is known by its name.
          themeOf(R.name)?.pack ||
          T.some(t => t.room === R.id || roomAt(level, t.x, t.y) === R)
        ),
    );
    // A level may have a room of that name anyway, and should not get a second one.
    rooms.sort((p, q) => (q.name === room) - (p.name === room));
    if (strong)
      for (const R of rooms) {
        const S = strongBeside(level, R, pos);
        if (!S) continue;
        R.name = room;
        put(S.x, S.y);
        digStrong(level, T.at(-1), S);
        return;
      }
    for (const R of rooms) {
      const D = steps(R.floor, doorstep(doorIn(R, R.doors[0]))),
        L = walked(D).filter(([x, y]) => !R.floor.h[y][x] && !R.floor.props[[x, y]] && x > 0 && y > 0 && x < GW - 1 && y < GH - 1);
      const gap = p => Math.min(...R.doors.map(d => far(d.at, p)));
      L.sort((a, b) => gap(b) - gap(a));
      if (L[0] && gap(L[0]) > 2) {
        R.name = room;
        put(R.x + L[0][0], R.y + L[0][1]);
        return;
      }
    }
  }
  const s = [Math.floor(level.start.x), Math.floor(level.start.y), 0],
    seen = new Set([s[0] + ',' + s[1]]),
    Q = [s];
  for (const [x, y, n] of Q)
    for (const [i, j] of N4) {
      const k = x + i + ',' + (y + j);
      if (at(x + i, y + j) === '.' && !seen.has(k)) {
        seen.add(k);
        Q.push([x + i, y + j, n + 1]);
      }
    }
  const walls = ([x, y]) => N4.filter(([i, j]) => at(x + i, y + j) === '#').length,
    doors = ([x, y]) => N4.some(([i, j]) => at(x + i, y + j) === '+');
  const L = Q.filter(p => p[2] > 3 && walls(p) && !doors(p)),
    ways = L.filter(free),
    p = ways.filter(q => walls(q) === 3).at(-1) || ways[Math.floor(ways.length * 0.7)] || L.at(-1) || Q.at(-1);
  put(p[0], p[1]);
}

export const cellAt = (level, x, y) => level.cells[Math.floor(y)]?.[Math.floor(x)] || '#';
export const roomAt = (level, x, y) => level.rooms.find(R => x >= R.x && y >= R.y && x < R.x + GW && y < R.y + GH) || null;
/** The room that a door square belongs to, and the door. */
export const doorAt = (level, x, y) => {
  for (const room of level.rooms) {
    const door = room.doors.find(d => d.x === Math.floor(x) && d.y === Math.floor(y));
    if (door) return { room, door };
  }
  return null;
};
/** A level as text, for people: rock is left blank, `P` pillar, `T` tomb, `o` barrel, `B` bell, `C` chest, `i` candle, `H` hourglass, `-` low step, `=` platform. */
export function mapOf(level) {
  const M = level.cells.map(L => [...L].map(c => (c === '#' ? ' ' : c)));
  const LOOK = { wall: '#', pillar: 'P', tombx: 'T', tomby: 'T', tomb2: 'T', barrel: 'o', bell: 'B', chest: 'C', candle: 'i', glass: 'H' };
  for (let y = 0; y < level.h; y++)
    for (let x = 0; x < level.w; x++) {
      if (level.cells[y][x] === '#' && N8.some(([a, b]) => cellAt(level, x + a, y + b) !== '#')) M[y][x] = '#';
    }
  for (const R of level.rooms)
    for (let y = 0; y < GH; y++)
      for (let x = 0; x < GW; x++) {
        M[R.y + y][R.x + x] = LOOK[R.floor.props[[x, y]]] || { 0: ' ', 8: '-', 16: '=' }[R.floor.h[y][x]];
      }
  for (const R of level.rooms) M[R.y + (R.floor.props['1,1'] ? 2 : 1)][R.x + 1] = R.id.slice(1);
  for (const t of level.things)
    M[t.y][t.x] = { up: '<', down: '>', chest: '$', note: '?', event: '!', lantern: '*', trap: '^', secret: '%' }[t.k];
  M[level.start.y][level.start.x] = '@';
  return M.map(L => L.join('')).join('\n');
}

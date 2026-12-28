// Rooms whose name says what they were used for: a storeroom, the workshops and the place where the smiths slept. What stands in them is worked out
// from the name whenever a level is drawn and is never saved, so that a level somebody has already walked in shows it as well.
import { GW, GH } from './rules.js';

const USE = {
  'The Old Storeroom': 'store',
  'The Cold Workshop': 'work',
  'A Closed Workshop': 'closed',
  "The Smiths' Rest": 'rest',
};
/** Which squares along each wall have a torch over them. Whatever stands there has to be low. */
const TORCHED = { n: [1, 4, 8], w: [1, 4, 8], s: [2, 7], e: [2, 7] };
const WALLS = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
const mix = (a, b, c) => {
  let h = Math.imul(a + 11, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(c + 3, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/**
 * What stands in a room, or null if its name promises nothing. `props` has the kind of thing on every square that is taken, as the map shows it, and
 * `list` has the same as [{ x, y, k, d }], where `d` points to the wall or the side that a thing has its back to. `tools` are the walls with tools on them.
 */
export function outfit(level, R) {
  const use = R.kind === 'quiet' && USE[R.name];
  if (!use) return null;
  const things = (level.things || [])
      .map(t => ({ ...t, x: t.x - R.x, y: t.y - R.y }))
      .filter(t => t.x >= 0 && t.y >= 0 && t.x < GW && t.y < GH),
    steps = R.doors.map(d => d.at || [Math.max(0, Math.min(GW - 1, d.x - R.x)), Math.max(0, Math.min(GH - 1, d.y - R.y))]);
  const kept = new Set(),
    keep = (x, y) => kept.add(x + ',' + y),
    chance = (x, y, n) => mix(R.x + x, R.y + y, n),
    props = {},
    list = [],
    tools = [];
  R.doors.forEach((d, i) => {
    const [x, y] = steps[i],
      a = Math.sign(x + R.x - d.x),
      b = Math.sign(y + R.y - d.y);
    for (const [p, q] of [
      [0, 0],
      [a, b],
      [2 * a, 2 * b],
      [b, a],
      [-b, -a],
    ])
      keep(x + p, y + q);
  });
  for (const t of things) {
    keep(t.x, t.y);
    // A chest in the middle of a room looks to the south. Other things are looked at from all sides.
    keep(t.x, t.y + 1);
    if (t.k !== 'chest' || use !== 'store') for (const [a, b] of Object.values(WALLS)) keep(t.x + a, t.y + b);
  }
  /** Everything that is not taken can still be reached. */
  const open = () => {
    const S = steps[0] || [5, 5],
      seen = new Set([S.join()]),
      q = [S];
    for (const [x, y] of q)
      for (const [a, b] of Object.values(WALLS)) {
        const X = x + a,
          Y = y + b,
          k = X + ',' + Y;
        if (X < 0 || Y < 0 || X >= GW || Y >= GH || props[k] || seen.has(k)) continue;
        seen.add(k);
        q.push([X, Y]);
      }
    return seen.size + Object.keys(props).length === GW * GH;
  };
  const free = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH && !kept.has(x + ',' + y) && !props[[x, y]];
  const put = (x, y, k, d = [0, 0], more) => {
    if (!free(x, y)) return false;
    props[[x, y]] = k;
    if (!open()) {
      delete props[[x, y]];
      return false;
    }
    list.push({ x, y, k, d, n: chance(x, y, 5), ...more });
    return true;
  };
  const edge = [];
  for (const s of 'nswe')
    for (let i = 0; i < (s === 'n' || s === 's' ? GW : GH); i++) {
      const [x, y] = { n: [i, 0], s: [i, GH - 1], w: [0, i], e: [GW - 1, i] }[s],
        corner = (x === 0 || x === GW - 1) && (y === 0 || y === GH - 1);
      if (!corner || s === 'n' || s === 's') edge.push({ x, y, s, d: WALLS[s], corner, low: TORCHED[s].includes(i) });
    }
  if (use === 'store') {
    for (const t of things)
      if (t.k === 'chest')
        for (const [a, b] of [
          [0, -1],
          [-1, 0],
          [1, 0],
        ])
          put(t.x + a, t.y + b, b ? 'crates' : 'crate', [0, -1]);
    for (const e of edge) put(e.x, e.y, e.corner ? 'barrel' : e.low ? (chance(e.x, e.y, 1) < 0.5 ? 'sacks' : 'crate') : 'shelf', e.d);
    // Two rows of shelves with an aisle between them, back to back with what is stacked behind.
    for (const y of [3, 6])
      for (const x of [2, 3, 4, 6, 7, 8]) put(x, y, chance(x, y, 2) < 0.7 ? 'shelf' : 'crates', y < 5 ? [0, 1] : [0, -1]);
  } else if (use === 'rest') {
    // The table stands as near to the middle as doors and a chest let it. It is three squares long, with a bench on either side.
    const places = [4, 5, 3, 6, 2, 7].flatMap(y => [4, 3, 5, 2, 6].map(x => [x, y]));
    const [x, y] = places.find(([x, y]) => [0, 1, 2].every(i => free(x + i, y))) || [];
    if (x) for (const i of [0, 1, 2]) put(x + i, y, 'table', [0, 0], { i });
    let n = 0;
    for (const e of edge) {
      if (e.corner) put(e.x, e.y, 'barrel', e.d);
      else if (e.low) put(e.x, e.y, 'crate', e.d);
      else if (n++ % 3 < 2) put(e.x, e.y, 'bunk', e.d);
    }
  } else {
    // The hearth takes two squares of a wall without a torch over them. The anvil stands before it.
    const spots = edge.filter(e => !e.low && !e.corner && free(e.x, e.y));
    const pairs = spots.flatMap(e =>
      spots
        .filter(f => f.s === e.s && Math.abs(f.x - e.x) + Math.abs(f.y - e.y) === 1 && f.x + f.y > e.x + e.y)
        .map(f => [e, f])
        .filter(() => free(e.x - 2 * e.d[0], e.y - 2 * e.d[1])),
    );
    pairs.sort((p, q) => chance(p[0].x, p[0].y, 3) - chance(q[0].x, q[0].y, 3));
    const [e, f] = pairs[0] || [];
    // Seen from the room, left and right change places on two of the walls.
    const left = e && 'ne'.includes(e.s) ? 0 : 1;
    if (e && put(e.x, e.y, 'hearth', e.d, { i: left })) {
      put(f.x, f.y, 'hearth', f.d, { i: 1 - left });
      put(e.x - 2 * e.d[0], e.y - 2 * e.d[1], 'anvil', e.d);
      put(f.x - 2 * f.d[0], f.y - 2 * f.d[1], 'trough', f.d);
      const along = [f.x - e.x, f.y - e.y];
      put(f.x + along[0], f.y + along[1], 'coal', f.d);
    }
    let n = 0;
    for (const q of edge) {
      if (q.corner) put(q.x, q.y, 'barrel', q.d);
      else if (q.low) {
        if (chance(q.x, q.y, 1) < 0.45) put(q.x, q.y, 'crate', q.d);
      } else if (n++ % 4 < 3 && put(q.x, q.y, use === 'closed' ? 'sheeted' : 'bench', q.d)) tools.push([q.x + q.d[0], q.y + q.d[1], q.d]);
    }
    for (const x of [4, 5, 6]) put(x, 5, use === 'closed' ? 'sheeted' : 'bench', [0, 1]);
  }
  return { h: Array.from({ length: GH }, () => Array(GW).fill(0)), props, list, tools, use };
}

/**
 * The parts of a thing. `box(a0, a1, d0, d1, z0, z1, tex, top)` builds one from the wall outwards, with `a` along the wall from -0.5 to 0.5 and `d` the
 * distance from the wall. `drum(a, d, r, z0, z1, tex, top)` does the same for round ones. Returns what somebody walking bumps into, as [a0, a1, d0, d1].
 */
export function build({ k, n, i = 0 }, box, drum) {
  const pick = (m, L) => L[Math.floor(((n * 997 * (m + 1)) % 1) * L.length)];
  const crate = (a, d, s, z, h = s * 1.7) => {
    box(a - s + 0.02, a + s - 0.02, d - s + 0.02, d + s - 0.02, z, z + h - 0.012, 'crate', 'crate');
    for (const [p, q] of [
      [0, 0.05],
      [h - 0.05, h],
    ]) {
      box(a - s, a + s, d - s, d - s + 0.045, z + p, z + q, 'timber', 'timber');
      box(a - s, a + s, d + s - 0.045, d + s, z + p, z + q, 'timber', 'timber');
      box(a - s, a - s + 0.045, d - s, d + s, z + p, z + q, 'timber', 'timber');
      box(a + s - 0.045, a + s, d - s, d + s, z + p, z + q, 'timber', 'timber');
    }
    for (const p of [-1, 1])
      for (const q of [-1, 1]) {
        const A = a + p * (s - 0.0225),
          D = d + q * (s - 0.0225);
        box(A - 0.0225, A + 0.0225, D - 0.0225, D + 0.0225, z + 0.05, z + h - 0.05, 'timber', 'timber');
      }
  };
  const jar = (a, d, z, s = 1, tex = 'clay') => {
    drum(a, d, 0.045 * s, z, z + 0.03 * s, tex, tex);
    drum(a, d, 0.062 * s, z + 0.03 * s, z + 0.11 * s, tex, tex);
    drum(a, d, 0.036 * s, z + 0.11 * s, z + 0.15 * s, tex, tex);
    drum(a, d, 0.046 * s, z + 0.15 * s, z + 0.17 * s, 'linen', 'linen');
  };
  const sack = (a, d, z, s = 1) => {
    drum(a, d, 0.13 * s, z, z + 0.05 * s, 'sack', 'sack');
    drum(a, d, 0.155 * s, z + 0.05 * s, z + 0.2 * s, 'sack', 'sack');
    drum(a, d, 0.11 * s, z + 0.2 * s, z + 0.26 * s, 'sack', 'sack');
    drum(a, d, 0.04 * s, z + 0.26 * s, z + 0.29 * s, 'timber', 'timber');
    drum(a, d, 0.07 * s, z + 0.29 * s, z + 0.32 * s, 'sack', 'sack');
  };
  const cask = (a, d) => {
    drum(a, d, 0.24, 0, 0.13, 'barrel', 'lid');
    drum(a, d, 0.275, 0.13, 0.45, 'barrel', 'lid');
    drum(a, d, 0.24, 0.45, 0.58, 'barrel', 'lid');
  };
  const legs = (a0, a1, d0, d1, h, w = 0.05) => {
    for (const a of [a0, a1 - w]) for (const d of [d0, d1 - w]) box(a, a + w, d, d + w, 0, h, 'timber', 'timber');
  };
  switch (k) {
    case 'shelf': {
      for (const a of [-0.49, 0.45]) box(a, a + 0.04, 0.02, 0.34, 0, 1.3, 'timber', 'timber');
      box(-0.45, 0.45, 0.02, 0.04, 0.06, 1.3, 'board', 'board');
      for (const [j, z] of [0.06, 0.38, 0.7, 1.02].entries()) {
        box(-0.45, 0.45, 0.02, 0.34, z, z + 0.03, 'timber', 'timber');
        const what = pick(j, ['jars', 'jars', 'box', 'sacks', 'mixed']);
        if (what === 'jars')
          for (const a of [-0.34, -0.17, 0, 0.17, 0.34]) (a * 100 + j * 7 + n * 50) % 5 > 0.7 && jar(a, 0.2, z + 0.03, 1.15);
        else if (what === 'box') {
          box(-0.4, -0.06, 0.07, 0.31, z + 0.03, z + 0.21, 'crate', 'crate');
          jar(0.12, 0.2, z + 0.03, 1.3, 'glaze');
          jar(0.31, 0.19, z + 0.03, 1.1);
        } else if (what === 'sacks') for (const a of [-0.28, 0.02, 0.3]) sack(a, 0.19, z + 0.03, 0.78);
        else {
          sack(-0.3, 0.19, z + 0.03, 0.8);
          box(0, 0.38, 0.08, 0.3, z + 0.03, z + 0.15, 'crate', 'crate');
        }
      }
      return [-0.5, 0.5, 0, 0.36];
    }
    case 'crate':
      crate(0, 0.42, 0.26 + n * 0.05, 0, 0.44);
      return [-0.32, 0.32, 0.1, 0.74];
    case 'crates':
      crate(-0.02, 0.45, 0.4, 0, 0.56);
      crate(n < 0.5 ? -0.12 : 0.1, 0.42, 0.27, 0.56, 0.44);
      if (n > 0.6) sack(-0.27, 0.5, 0.56, 0.8);
      return [-0.42, 0.42, 0.04, 0.86];
    case 'sacks':
      sack(-0.24, 0.3, 0, 1.25);
      sack(0.17, 0.27, 0, 1.35);
      sack(-0.04, 0.6, 0, 1.15);
      return [-0.44, 0.4, 0.05, 0.78];
    case 'barrel':
      cask(0, 0.42);
      return [-0.28, 0.28, 0.14, 0.7];
    case 'bench':
    case 'sheeted':
      legs(-0.47, 0.47, 0.05, 0.53, 0.4, 0.07);
      box(-0.47, 0.47, 0.08, 0.5, 0.1, 0.13, 'board', 'board');
      box(-0.5, 0.5, 0.02, 0.56, 0.4, 0.47, 'timber', 'timber');
      if (k === 'sheeted') {
        // A cloth over everything, with the shape of the tools under it.
        box(-0.49, 0.49, 0.03, 0.58, 0.47, 0.5, 'linen', 'linen');
        box(-0.49, 0.49, 0.56, 0.585, 0.17 + n * 0.06, 0.5, 'linen', 'linen');
        box(-0.34 + n * 0.2, 0.02 + n * 0.2, 0.12, 0.42, 0.5, 0.6 + n * 0.08, 'linen', 'linen');
      } else if (n < 0.4) {
        // A vice, and a hammer lying beside it.
        box(0.2, 0.34, 0.38, 0.44, 0.47, 0.6, 'iron', 'iron');
        box(0.2, 0.34, 0.5, 0.56, 0.42, 0.6, 'iron', 'iron');
        box(0.255, 0.285, 0.44, 0.66, 0.51, 0.54, 'iron', 'iron');
        box(-0.36, -0.06, 0.28, 0.31, 0.47, 0.5, 'timber', 'timber');
        box(-0.09, -0.02, 0.21, 0.38, 0.47, 0.54, 'iron', 'iron');
      } else if (n < 0.7) {
        // Tongs, a small bell and a pot of nails.
        box(-0.38, -0.02, 0.36, 0.38, 0.47, 0.485, 'iron', 'iron');
        box(-0.36, -0.02, 0.42, 0.44, 0.47, 0.485, 'iron', 'iron');
        drum(0.2, 0.28, 0.11, 0.47, 0.5, 'bronze', 'bronze');
        drum(0.2, 0.28, 0.085, 0.5, 0.6, 'bronze', 'bronze');
        drum(0.2, 0.28, 0.05, 0.6, 0.64, 'bronze', 'bronze');
      } else {
        for (const [q, z] of [
          [0, 0.47],
          [0.05, 0.51],
          [0, 0.55],
        ])
          box(-0.36 + q, 0.12 + q, 0.12 + q, 0.2 + q, z, z + 0.035, 'iron', 'iron');
        jar(0.3, 0.25, 0.47, 1.1);
      }
      return [-0.5, 0.5, 0, 0.58];
    case 'hearth': {
      // Two squares make one hearth: a raised bed of dead coals between walls of brick, under a hood that goes up into the ceiling.
      const out = i ? [0.32, 0.5] : [-0.5, -0.32],
        [l, r] = i ? [-0.5, 0.32] : [-0.32, 0.5];
      box(-0.5, 0.5, 0, 0.8, 0, 0.36, 'brick', 'brick');
      box(...out, 0, 0.8, 0.36, 0.52, 'brick', 'brick');
      box(l, r, 0.68, 0.8, 0.36, 0.44, 'brick', 'brick');
      box(l, r, 0.04, 0.68, 0.36, 0.4, 'coal', 'coal');
      for (const [a, d, s] of [
        [-0.18, 0.3, 0.1],
        [0.12, 0.24, 0.13],
        [0.05, 0.5, 0.09],
      ])
        drum(a, d, s, 0.4, 0.4 + s * 0.55, 'coal', 'coal');
      box(-0.5, 0.5, 0, 0.04, 0.4, 1.15, 'brick', 'brick');
      const s = i ? 1 : -1,
        inner = (t, d, z0, z1) => box(Math.min(-s * 0.5, s * t), Math.max(-s * 0.5, s * t), 0, d, z0, z1, 'iron', 'iron');
      inner(0.46, 0.72, 1.15, 1.23);
      inner(0.36, 0.6, 1.23, 1.4);
      inner(0.22, 0.48, 1.4, 1.6);
      inner(0.06, 0.36, 1.6, 2.1);
      return [-0.5, 0.5, 0, 0.8];
    }
    case 'anvil':
      drum(0, 0.5, 0.21, 0, 0.27, 'board', 'timber');
      box(-0.13, 0.13, 0.41, 0.59, 0.27, 0.32, 'iron', 'iron');
      box(-0.07, 0.07, 0.45, 0.55, 0.32, 0.39, 'iron', 'iron');
      box(-0.2, 0.16, 0.41, 0.59, 0.39, 0.48, 'iron', 'iron');
      box(0.16, 0.25, 0.44, 0.56, 0.41, 0.48, 'iron', 'iron');
      box(0.25, 0.32, 0.47, 0.53, 0.43, 0.48, 'iron', 'iron');
      return [-0.24, 0.32, 0.29, 0.71];
    case 'trough':
      box(-0.36, 0.36, 0.3, 0.7, 0, 0.26, 'board', 'board');
      for (const d of [0.3, 0.65]) box(-0.36, 0.36, d, d + 0.05, 0.26, 0.33, 'timber', 'timber');
      for (const a of [-0.36, 0.31]) box(a, a + 0.05, 0.35, 0.65, 0.26, 0.33, 'timber', 'timber');
      return [-0.36, 0.36, 0.3, 0.7];
    case 'coal':
      drum(0, 0.4, 0.38, 0, 0.09, 'coal', 'coal');
      drum(0.02, 0.38, 0.29, 0.09, 0.18, 'coal', 'coal');
      drum(-0.03, 0.36, 0.18, 0.18, 0.27, 'coal', 'coal');
      return [-0.36, 0.36, 0.04, 0.76];
    case 'bunk': {
      const wool = 'wool' + Math.floor(n * 4);
      for (const a of [-0.29, 0.24]) for (const d of [0.02, 0.9]) box(a, a + 0.05, d, d + 0.05, 0, 0.98, 'timber', 'timber');
      for (const z of [0.12, 0.6]) {
        box(-0.27, 0.27, 0.04, 0.93, z, z + 0.07, 'board', 'board');
        box(-0.24, 0.24, 0.08, 0.27, z + 0.07, z + 0.15, 'linen', 'linen');
        box(-0.255, 0.255, 0.28, 0.9, z + 0.07, z + 0.14, wool, wool);
      }
      for (const z of [0.28, 0.44]) box(-0.24, 0.24, 0.91, 0.94, z, z + 0.03, 'timber', 'timber');
      return [-0.3, 0.3, 0, 0.96];
    }
    case 'table': {
      box(-0.5, 0.5, 0.26, 0.74, 0.36, 0.41, 'timber', 'timber');
      if (i !== 1) box(i ? 0.34 : -0.42, i ? 0.42 : -0.34, 0.32, 0.68, 0, 0.36, 'board', 'board');
      for (const d of [0.02, 0.84]) {
        box(-0.5, 0.5, d, d + 0.14, 0.19, 0.23, 'timber', 'timber');
        if (i !== 1) box(i ? 0.32 : -0.38, i ? 0.38 : -0.32, d + 0.02, d + 0.12, 0, 0.19, 'board', 'board');
      }
      for (const [a, d] of [
        [-0.28, 0.36],
        [0.2, 0.62],
      ]) {
        drum(a, d, 0.04, 0.41, 0.49, 'clay', 'coal');
        drum(a + 0.17, d + 0.01, 0.075, 0.41, 0.425, 'glaze', 'glaze');
      }
      if (i === 1) jar(0, 0.5, 0.41, 1.4);
      return [-0.5, 0.5, 0.02, 0.98];
    }
  }
}

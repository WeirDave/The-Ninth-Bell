// The shapes of the dice, without any drawing: how each solid is made, how its faces are numbered, and how it lies. Both versions of the game draw their dice from this.
const { min, hypot, sin, cos, abs, max, PI } = Math,
  PHI = (1 + 5 ** 0.5) / 2;

const scale = (a, k) => a.map(v => v * k),
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  unit = a => scale(a, 1 / hypot(...a));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  minus = (a, b) => a.map((v, i) => v - b[i]);
const CORNERS = [-1, 1]
  .flatMap(a =>
    [-PHI, PHI].flatMap(b => [
      [0, a, b],
      [a, b, 0],
      [b, 0, a],
    ]),
  )
  .map(unit);
/** Each face is three corners, and the direction it looks in. Faces that lie opposite each other add up to 21, as on any such die. */
export const FACES = (() => {
  const L = [],
    edge = min(...CORNERS.slice(1).map(c => hypot(...minus(c, CORNERS[0])))) + 0.01,
    near = (a, b) => hypot(...minus(CORNERS[a], CORNERS[b])) < edge;
  for (let a = 0; a < 12; a++)
    for (let b = a + 1; b < 12; b++)
      for (let c = b + 1; c < 12; c++)
        if (near(a, b) && near(b, c) && near(a, c)) {
          const at = [CORNERS[a], CORNERS[b], CORNERS[c]];
          L.push({ at, look: unit(at.reduce((s, v) => s.map((q, i) => q + v[i]))), n: 0 });
        }
  let n = 0;
  const ORDER = [1, 18, 7, 12, 5, 19, 8, 15, 4, 10];
  for (const f of L)
    if (!f.n) {
      f.n = ORDER[n++];
      L.find(q => dot(q.look, f.look) < -0.99).n = 21 - f.n;
    }
  return L;
})();
/** A solid from its faces, each a ring of corners. `order` numbers them, and `up` names the corner, or the edge, that points up when a face lies in front. */
const solid = (rings, order, edgeUp = false) =>
  rings.map((P, i) => {
    const at = P.map(c => c.slice()),
      mean = at.reduce((s, v) => s.map((q, j) => q + v[j] / at.length), [0, 0, 0]);
    return { at, look: unit(mean), n: order[i], top: minus(edgeUp ? at[0].map((v, j) => (v + at[1][j]) / 2) : at[0], mean) };
  });
/** The other dice of the classic rules, by how many sides they have. A pair of classes can have a hit die that is no solid, and has none here. */
export const SOLIDS = (() => {
  const T = [
      [1, 1, 1],
      [1, -1, -1],
      [-1, 1, -1],
      [-1, -1, 1],
    ].map(unit),
    X = [
      [1, 0, 0],
      [0, 1, 0],
      [-1, 0, 0],
      [0, -1, 0],
    ],
    Z = [
      [0, 0, 1],
      [0, 0, -1],
    ];
  const C = (a, b, c) => unit([a, b, c]),
    side = f =>
      [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1],
      ].map(([a, b]) => f(a, b));
  // The ten-sided die: a zigzag round the middle and a point at either end. This height of the zigzag makes its faces flat.
  const z = (1 - cos(PI / 5)) / (1 + cos(PI / 5)),
    R = i => [cos((i * PI) / 5) * 0.95, sin((i * PI) / 5) * 0.95, i % 2 ? z : -z],
    ten = [0, 1, 2, 3, 4];
  // The twelve-sided die has a face where the one with twenty has a corner, and a corner where that one has a face.
  const twelve = CORNERS.map(c => {
    const near = FACES.filter(f => f.at.includes(c)).map(f => f.look),
      u = unit(minus(near[0], scale(c, dot(near[0], c)))),
      v = cross(c, u),
      turn = p => Math.atan2(dot(p, v), dot(p, u));
    return { at: near.sort((a, b) => turn(a) - turn(b)), look: c, n: 0 };
  });
  let k = 0;
  for (const f of twelve)
    if (!f.n) {
      f.n = [5, 10, 9, 11, 7, 12][k++];
      twelve.find(q => dot(q.look, f.look) < -0.99).n = 13 - f.n;
    }
  return {
    4: solid(
      [
        [T[0], T[1], T[2]],
        [T[0], T[3], T[1]],
        [T[0], T[2], T[3]],
        [T[1], T[3], T[2]],
      ],
      [4, 3, 2, 1],
    ),
    6: solid(
      [
        side((a, b) => C(a, b, 1)),
        side((a, b) => C(-a, b, -1)),
        side((a, b) => C(1, b, -a)),
        side((a, b) => C(-1, b, a)),
        side((a, b) => C(a, 1, -b)),
        side((a, b) => C(a, -1, b)),
      ],
      [6, 1, 5, 2, 4, 3],
      true,
    ),
    8: solid(
      Z.flatMap(e => X.map((p, i) => [e, p, X[(i + 1) % 4]])),
      [8, 2, 5, 3, 4, 6, 1, 7],
    ),
    10: solid(
      [
        ...ten.map(i => [[0, 0, 1], R(2 * i - 1), R(2 * i), R(2 * i + 1)]),
        ...ten.map(i => [[0, 0, -1], R(2 * i), R(2 * i + 1), R(2 * i + 2)]),
      ],
      [10, 7, 2, 5, 8, 6, 3, 1, 4, 9],
    ),
    12: twelve,
    20: FACES,
  };
})();
/** The three directions of a die that lies with face `n` in front and one of its corners pointing up. */
function resting(n, sides) {
  const f = SOLIDS[sides].find(q => q.n === n),
    t = f.top || f.at[0],
    up = unit(minus(t, scale(f.look, dot(t, f.look))));
  return [cross(up, f.look), up, f.look];
}
/** Turns a point round `axis`, which has a length of 1. */
const turned = (p, axis, a) => {
  const c = cos(a),
    s = sin(a),
    k = dot(axis, p) * (1 - c),
    q = cross(axis, p);
  return p.map((v, i) => v * c + q[i] * s + axis[i] * k);
};

/** Where the spots of each number lie on a face, in thirds of it from the middle. */
export const SPOTS = {
  1: [[0, 0]],
  2: [
    [-1, 1],
    [1, -1],
  ],
  3: [
    [-1, 1],
    [0, 0],
    [1, -1],
  ],
  4: [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ],
  5: [
    [-1, 1],
    [1, 1],
    [0, 0],
    [-1, -1],
    [1, -1],
  ],
  6: [
    [-1, 1],
    [-1, 0],
    [-1, -1],
    [1, 1],
    [1, 0],
    [1, -1],
  ],
};
/** How steeply a six-sided die is looked down on, and how far it lies turned to one side, in radians. The number on top is on the largest and brightest face. */
const STEEP = 0.88,
  ASKEW = 0.5;
/** How a die lies at rest, by its sides: how far its front leans back, how far it is turned away, and how far it is rolled over, in radians. The front stays the face that looks most at whoever reads it. */
const LIES = { 4: [0.2, 0.88, 0.07], 8: [0.3, 0.26, 0.12], 10: [0.26, 0.24, 0.12], 12: [0.2, 0.22, 0.12], 20: [0.14, 0.13, 0.12] };
/** A square with round corners, in halves of its edge from the middle: `k` is its size, and `q` how round it is. */
const rounded = (k, q) =>
  [0, 1, 2, 3].flatMap(i =>
    [0, 1, 2, 3].map(j => {
      const a = ((i + j / 3) * PI) / 2,
        way = v => (v ? 1 : -1);
      return [(way(i === 0 || i === 3) * (1 - q) + cos(a) * q) * k, (way(i < 2) * (1 - q) + sin(a) * q) * k];
    }),
  );
const BODY = rounded(1, 0.26),
  PLATE = rounded(0.93, 0.24),
  SPOT = Array.from({ length: 12 }, (_, i) => [cos((i * PI) / 6), sin((i * PI) / 6)]);
/** The outline round a cloud of points. */
function hull(P) {
  const L = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    half = Q => {
      const R = [];
      for (const p of Q) {
        while (R.length > 1) {
          const [a, b] = R.slice(-2);
          if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
          R.pop();
        }
        R.push(p);
      }
      return R.slice(0, -1);
    };
  return [...half(L), ...half(L.reverse())];
}
const LIGHT = unit([-0.5, 0.75, 0.8]),
  LAMP = unit([-0.4, 1, 0.35]);
/** Moves each edge of a face inwards by the same distance, however sharp its corners are. */
export const inset = (P, gap) =>
  P.map((p, i) => {
    const Q = [P.at(i - 1), P[(i + 1) % P.length]].map(q => {
        const d = hypot(q[0] - p[0], q[1] - p[1]) || 1;
        return [(q[0] - p[0]) / d, (q[1] - p[1]) / d];
      }),
      s = max(0.25, abs(Q[0][0] * Q[1][1] - Q[0][1] * Q[1][0]));
    return [p[0] + ((Q[0][0] + Q[1][0]) * gap) / s, p[1] + ((Q[0][1] + Q[1][1]) * gap) / s];
  });
/** Whether a number on the side of a die has a line below it. A 6 and a 9 have one where both are on the same die, because sides are read from every direction. */
export const lined = (n, sides) => sides > 8 && (n === 6 || n === 9);
/**
 * What is seen of a die with `n` in front, or on top of one with six sides, for a radius of 1 and with y going up. `left` is how much of its tumbling is still to come, from
 * 1 to 0. `body` is its outline. Every face has its number `n`, the direction it looks in, its corners `P`, its middle `m`, the directions `u` and `v` that are right and up
 * for whoever reads its number, and how much light falls on it. `back` are the faces on the far side, for a die that can be seen through. A face of a six-sided die has its round `plate` and its `spots` instead, which are asked for by their size.
 */
export function lying(n, sides, left = 0) {
  const M = resting(n, sides),
    axis = unit([0.55, 1, 0.25]),
    tumble = p => (left ? turned(p, axis, -left * 15) : p),
    basis = p => M.map(m => dot(p, m));
  if (sides === 6) {
    // It lies on a table and is looked down on.
    const [side, front, up] = M,
      S = sin(STEEP),
      C = cos(STEEP),
      T = [side, up, scale(front, -1)],
      at = p =>
        tumble(
          turned(
            T.map(m => dot(p, m)),
            [0, 1, 0],
            ASKEW,
          ),
        ),
      flat = p => [p[0], p[1] * C - p[2] * S];
    const faces = SOLIDS[6]
      .map(f => {
        const A = f.at.map(at),
          half = (a, b) => minus(A[a], A[b]).map(v => v / 2),
          look = at(f.look),
          m = scale(look, 3 ** -0.5),
          u = half(1, 0),
          v = half(1, 2),
          on = ([a, b]) => flat(m.map((q, i) => q + u[i] * a + v[i] * b));
        return {
          n: f.n,
          look: [look[0], look[1] * C - look[2] * S, look[1] * S + look[2] * C],
          lit: max(0, dot(look, LAMP)),
          plate: PLATE.map(on),
          round: BODY.map(on),
          spots: SPOTS[f.n].map(
            ([a, b]) =>
              k =>
                SPOT.map(([p, q]) => on([a * 0.52 + p * k, b * 0.52 + q * k])),
          ),
        };
      })
      .filter(f => f.look[2] > 0.02);
    return { faces, body: hull(faces.flatMap(f => f.round)) };
  }
  const [lean, turn, tip] = LIES[sides],
    at = p => tumble(turned(turned(turned(basis(p), [0, 1, 0], turn), [1, 0, 0], -lean), [0, 0, 1], tip));
  const all = SOLIDS[sides].map(f => {
      const mean = f.at.reduce((s, p) => s.map((v, i) => v + p[i] / f.at.length), [0, 0, 0]),
        up = f.top || minus(f.at[0], mean),
        v = unit(minus(up, scale(f.look, dot(up, f.look)))),
        look = at(f.look);
      return { n: f.n, look, lit: dot(look, LIGHT), P: f.at.map(at), m: at(mean), u: at(cross(v, f.look)), v: at(v) };
    }),
    faces = all.filter(f => f.look[2] > 0.02);
  return { faces, back: all.filter(f => f.look[2] <= 0.02), body: hull(faces.flatMap(f => f.P)) };
}

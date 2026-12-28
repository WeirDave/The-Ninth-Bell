import test from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../src/dungeon.js';
import { LEVELS } from '../src/data.js';
import { outlines, draught, extent, signs, iso, SIGNS, PLACES, board, waymarks, apart } from '../src/map.js';
/** A canvas that only checks what it is given: every number has to be one, and whatever is saved has to be restored. */
function pen() {
  const o = { n: 0, depth: 0 };
  return new Proxy(o, {
    get: (t, k) =>
      k in t
        ? t[k]
        : k === 'save'
          ? () => t.depth++
          : k === 'restore'
            ? () => t.depth--
            : (...a) => {
                t.n++;
                for (const v of a) assert.ok(typeof v !== 'number' || Number.isFinite(v), `${String(k)} was given ${v}`);
              },
    set: (t, k, v) => {
      if (k === 'lineWidth') assert.ok(v > 0);
      t[k] = v;
      return true;
    },
  });
}
const world = (id, known = 1) => {
  const map = generate(id, 5),
    doors = map.doors.map(d => ({ d, x: d.x, z: d.z, hidden: !!d.secret, locked: !!d.locked, isOpen: false })),
    doorAt = new Map();
  for (const o of doors) for (const [x, z] of o.d.cells) doorAt.set(map.i(x, z), o);
  return {
    map,
    doors,
    doorAt,
    themeId: LEVELS[id].theme,
    outdoor: id === 'town' || id === 'l6',
    known: new Uint8Array(map.w * map.h).fill(known),
    sees: () => true,
  };
};
const game = (W, o = {}) => {
  const lead = { x: 1.5, z: 1.5, rot: 0, ch: { cls: 'fighter' } };
  return { world: W, levelId: W.map.id, lead, party: [lead], uses: [], npcs: [], foes: [], thralls: [], flag: () => 0, ...o };
};

test('an outline goes once round every area and every hole', () => {
  const at = R => (x, z) => R[z]?.[x] === '#',
    run = R => outlines(at(R), 0, 0, 6, 6);
  assert.equal(run(['##', '##']).length, 1);
  assert.equal(run(['##', '##'])[0].length, 8);
  assert.equal(run(['###', '# #', '###']).length, 2);
  assert.equal(run(['# ', ' #']).length, 2);
  for (const L of [run(['###', '# #', '####']), outlines(() => true, 0, 0, 6, 6)])
    for (const l of L)
      l.forEach((e, i) => {
        const n = l[(i + 1) % l.length];
        assert.deepEqual([e.x + e.dx, e.z + e.dz], [n.x, n.z]);
      });
});
for (const id of Object.keys(LEVELS))
  test(`the map of ${LEVELS[id].n} can be drawn, unseen, half seen and complete`, () => {
    for (const seen of [0, 0.5, 1]) {
      const W = world(id, 1),
        q = pen();
      if (id !== 'town') W.known.fill(0, Math.floor(W.known.length * seen));
      draught(q, W, 12, [-10, -10, W.map.w + 10, W.map.h + 10]);
      assert.equal(q.depth, 0);
      const e = extent(W);
      assert.ok(e.every(Number.isFinite) && e[2] > e[0] && e[3] > e[1]);
    }
  });
test('everybody in Vessen, and every named building, lies on the sheet', () => {
  const W = world('town'),
    [a, b, c, d] = extent(W),
    on = (x, z) => {
      const [X, Y] = iso(x, z);
      return X > a && X < c && Y > b && Y < d;
    };
  for (const n of W.map.npcs) assert.ok(on(n.x, n.z), n.id);
  for (const k in PLACES) {
    const p = W.map.props.find(q => q.k === k);
    assert.ok(p, k);
    assert.ok(on(p.x, p.z), k);
  }
});
test('a hidden door is neither drawn nor marked until it is found', () => {
  let id, W;
  for (const i of ['l1', 'l2', 'l5']) {
    W = world(i);
    if (W.doors.some(o => o.hidden)) {
      id = i;
      break;
    }
  }
  assert.ok(id);
  const o = W.doors.find(q => q.hidden),
    here = () => signs(game(W)).some(s => s.x === o.x && s.z === o.z);
  assert.ok(!here());
  o.hidden = false;
  assert.ok(here());
});
test('nothing is marked in a part of the level that has not been seen', () => {
  const W = world('l1', 0);
  assert.deepEqual(
    signs(game(W, { uses: [{ x: 5, z: 5, label: 'Chest' }], npcs: [{ x: 5, z: 5, name: 'A' }] })).map(s => s.k),
    ['lead'],
  );
});
test('every sign has a name for the key, and says where stairs lead', () => {
  const W = world('l2'),
    use = (label, i) => ({ x: 5 + i, z: 5, label }),
    L = signs(
      game(W, {
        uses: [
          'Stairs up: x',
          'Stairs down: x',
          'Bronze door',
          'Pilgrim lantern (click to travel)',
          'Pilgrim lantern (click to light)',
          'Chest (locked)',
          'Empty chest',
          'Trap (click to disarm)',
          'Read',
          'Altar',
          'Barrel',
        ].map(use),
        foes: [
          { x: 3, z: 3 },
          { x: 3, z: 4, boss: true },
        ],
        thralls: [{ x: 3, z: 3 }],
      }),
    );
  for (const s of L) assert.ok(SIGNS[s.k], s.k);
  const by = k => L.filter(s => s.k === k);
  assert.equal(by('up')[0].n, LEVELS.l1.n);
  assert.equal(by('down')[0].n, LEVELS.l3.n);
  assert.equal(by('down')[1].n, 'Bronze door');
  for (const k of ['lit', 'lantern', 'chest', 'empty', 'trap', 'read', 'altar', 'enemy', 'boss', 'thrall', 'lead'])
    assert.equal(by(k).length, 1, k);
});
test('every named building in Vessen has a board in front of it, and the ones out of the picture have a signpost that points to them', () => {
  const W = world('town'),
    P = W.map.props.filter(p => PLACES[p.k]),
    w = 1600,
    h = 900,
    from = { x: 36.5, z: 44.5 },
    mini = { left: 1360, right: 1600, top: 0, bottom: 270 };
  assert.deepEqual(P.map(p => p.k).sort(), Object.keys(PLACES).sort());
  const boards = P.map(p => {
      const b = board(p);
      assert.ok([b.x, b.y, b.z].every(Number.isFinite), p.k);
      const [X, Y] = iso(b.x - from.x, b.z - from.z, b.y);
      return { p, b, s: { x: w / 2 + X * 60, y: h / 2 + Y * 60 } };
    }),
    L = waymarks(boards, from, w, h, [mini]),
    at = k => L.find(o => o.p.k === k);
  for (const k of ['inn', 'forge', 'school', 'infirmary', 'abbey']) assert.ok(at(k), k);
  for (const o of L) {
    assert.ok(o.x > 0 && o.x < w && o.y > 0 && o.y <= h, o.p.k);
    assert.ok(!(o.x + PLACES[o.p.k].length * 5 + 20 > mini.left && o.y - 40 < mini.bottom), `${o.p.k} is under the small map`);
  }
  const far = L.filter(o => o.turn !== undefined);
  assert.ok(far.length);
  for (const a of far)
    for (const b of L)
      assert.ok(
        a === b || Math.abs(a.x - b.x) >= (PLACES[a.p.k].length + PLACES[b.p.k].length) * 5 + 40 || Math.abs(a.y - b.y) >= 40,
        `${a.p.k} covers ${b.p.k}`,
      );
  assert.ok(Math.abs(at('inn').turn) < 60, 'the inn is to the right of the green');
});
test('no name board lies on another, at three sizes of the window, from everywhere in Vessen', () => {
  const W = world('town'),
    P = W.map.props.filter(p => PLACES[p.k]);
  let far = 0,
    seen = 0;
  for (const [w, h] of [
    [812, 375],
    [1024, 768],
    [1280, 720],
  ])
    for (const text of [1, 1.25])
      for (let z = 8; z < 62; z += 3)
        for (let x = 8; x < 62; x += 3) {
          const from = { x, z },
            s = h / 15,
            boards = P.map(p => {
              const b = board(p),
                [X, Y] = iso(b.x - x, b.z - z, b.y);
              return { p, b, s: { x: w / 2 + X * s, y: h / 2 + Y * s } };
            }),
            mini = { left: w - 226, right: w, top: 0, bottom: 260 },
            bar = { left: w / 2 - 380, right: w / 2 + 380, top: h - 110, bottom: h },
            L = waymarks(boards, from, w, h, [mini, bar], text);
          seen += L.length;
          far += L.filter(o => o.turn !== undefined).length;
          const half = o => (PLACES[o.p.k].length * 5.5 + 24) * text;
          for (const a of L) {
            assert.ok(a.x - half(a) >= 0 && a.x + half(a) <= w && a.y <= h && a.y >= 40 * text);
            for (const b of L)
              assert.ok(
                a === b || Math.abs(a.x - b.x) >= half(a) + half(b) || Math.abs(a.y - b.y) >= 40 * text,
                `${a.p.k} covers ${b.p.k} at ${w} by ${h}, from ${x}, ${z}`,
              );
          }
        }
  assert.ok(far > 1000 && seen > far);
});
test('names that would lie on each other move apart, and those that are fixed stay', () => {
  const L = apart([
    { x: 100, y: 100, w: 120, h: 40, fixed: true },
    { x: 110, y: 95, w: 80, h: 25 },
    { x: 90, y: 105, w: 80, h: 25 },
    { x: 400, y: 100, w: 80, h: 25 },
  ]);
  assert.equal(L[0].y, 100);
  assert.equal(L[3].y, 100);
  for (const a of L)
    for (const b of L) assert.ok(a === b || Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || a.y <= b.y - b.h || b.y <= a.y - a.h);
});

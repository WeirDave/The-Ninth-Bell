// The air in the halls. The same stand-in for a document as in pixel-walk.test.mjs: it draws nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
const pen = () =>
  new Proxy(
    {},
    {
      get: (o, k) => (k in o ? o[k] : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {}),
      set: (o, k, v) => {
        o[k] = v;
        return true;
      },
    },
  );
const sheet = () => {
    const q = pen();
    return { width: 1, height: 1, style: {}, getContext: () => q };
  },
  kept = {};
globalThis.document = { getElementById: sheet, createElement: sheet };
globalThis.matchMedia = () => ({ matches: false });
globalThis.ImageData = class {
  constructor(w, h) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }
};
globalThis.localStorage = {
  getItem: k => kept[k] ?? null,
  setItem: (k, v) => {
    kept[k] = v;
  },
};
const K = await import('../pixel/walk.js'),
  { mist, amountOf, AMOUNTS } = await import('../pixel/mist.js'),
  { makeLevel } = await import('../pixel/dungeon.js');

/** A long hall with one thing in it, seen by a party that stands at x. */
const AIR = [
  ['undercroft', 1],
  ['ossuary', 3],
  ['foundry', 5],
  ['foundry', 6],
];
function hall(area, depth, things = []) {
  const C = Array.from({ length: 14 }, () => '#'.repeat(24));
  C[12] = '#' + '.'.repeat(22) + '#';
  for (let y = 1; y < 11; y++) C[y] = '####' + 'r'.repeat(11) + '#'.repeat(9);
  C[11] = '########+###############';
  const h = Array.from({ length: 10 }, () => Array(11).fill(0));
  return {
    depth,
    area,
    name: 'A hall',
    w: 24,
    h: 14,
    cells: C,
    start: { x: 2, y: 12, a: 0 },
    seen: {},
    things,
    rooms: [
      {
        id: 'r',
        x: 4,
        y: 1,
        kind: 'crypt',
        name: 'A room',
        doors: [{ x: 8, y: 11, side: 's' }],
        floor: { h, props: { '5,3': 'bell' } },
        pack: [],
        goal: 'seal',
        find: null,
        cleared: false,
      },
    ],
  };
}
const thing = (k, x, o = {}) => ({ id: k, k, x, y: 12, used: false, ...o });
const look = (L, at, amount) => {
  mist.amount = amount;
  mist.tired = false;
  K.enterWalk(L, at);
  return Uint32Array.from(new Uint32Array(K.paint().data.buffer));
};
const light = c => (c & 255) * 0.3 + ((c >>> 8) & 255) * 0.59 + ((c >>> 16) & 255) * 0.11,
  changed = (a, b) => a.reduce((n, v, i) => n + (v !== b[i]), 0);
const last = async f => {
  try {
    await f();
  } finally {
    mist.amount = 1;
    mist.tired = false;
  }
};

test('mist is painted in every area, more of it with "Heavy" and none with "Off"', () =>
  last(() => {
    const at = { x: 3.5, y: 12.5, a: 0 },
      off = [];
    for (const [area, d] of AIR) {
      const [a, b, c] = [0, 1, 2].map(n => look(hall(area, d), at, n)),
        far = q => q.reduce((n, v, i) => n + Math.abs(light(v) - light(a[i])), 0);
      off.push(b);
      assert.ok(changed(a, b) > a.length * 0.03, `${area} ${d}: ${changed(a, b) / a.length}`);
      assert.ok(far(c) > far(b) * 1.1, `${area} ${d}: heavy is thicker, ${far(b)} ${far(c)}`);
      assert.equal(changed(a, look(hall(area, d), at, 0)), 0, 'without it the picture stays as it was');
    }
    assert.ok(changed(off[2], off[3]) > off[2].length * 0.05, 'the last level has an air of its own');
  }));

test('the mist also hangs above the eyes, in corridors and in rooms, and is thickest near the floor', () =>
  last(() => {
    // The share of the points in some rows of the picture that the mist changes clearly.
    const part = (a, b, from, to) => {
      const w = K.VW * 2;
      let n = 0;
      for (let i = from * w; i < to * w; i++) if (Math.abs(light(a[i]) - light(b[i])) > 3) n++;
      return n / (to - from) / w;
    };
    for (const [area, d] of AIR.filter(q => q[0] !== 'ossuary'))
      for (const at of [
        { x: 3.5, y: 12.5, a: 0 },
        { x: 6.5, y: 9.5, a: -1.2 },
      ]) {
        const L = hall(area, d),
          a = look(L, at, 0),
          b = look(L, at, 1),
          up = part(a, b, 0, 180),
          low = part(a, b, 270, 450);
        if (process.env.SHOW) console.log(area, d, at.y, up.toFixed(2), low.toFixed(2));
        assert.ok(up > 0.12, `${area} ${d}, y ${at.y}: ${up.toFixed(2)} of the upper third`);
        if (area === 'undercroft') assert.ok(low > up, `${low.toFixed(2)} below, ${up.toFixed(2)} above`);
      }
  }));

test('the mist moves, but slowly', () =>
  last(() => {
    const L = hall('undercroft', 1),
      at = { x: 3.5, y: 12.5, a: 0 };
    const diff = n => {
      look(L, at, 0);
      const a0 = look(L, at, 0),
        a = look(L, at, 1);
      for (let i = 0; i < n; i++) K.updateWalk(50);
      const p = K.walkPos(),
        b0 = look(L, p, 0),
        b = look(L, p, 1);
      return a.reduce((s, v, i) => s + Math.abs(light(v) - light(a0[i]) - light(b[i]) + light(b0[i])), 0) / a.length;
    };
    const soon = diff(1),
      later = diff(120);
    assert.ok(later > soon * 1.5, `${soon} ${later}`);
  }));

test('a wire, a note, a chest, a lantern and stairs stand out from heavy mist nearly as well as without any', () =>
  last(() => {
    const things = [
      thing('trap', 6, { hidden: true, found: true }),
      thing('note', 6, { note: 'roll' }),
      thing('chest', 6),
      thing('lantern', 6),
      thing('down', 6),
    ];
    // The points of a thing are those that change when it is taken away. How far they are from what is there without it is its contrast, and the mist may take only a part of that.
    for (const [area, d] of AIR)
      for (const t of things)
        for (const x of [2.5, 4.2]) {
          const L = hall(area, d, [t]),
            bare = hall(area, d),
            at = { x, y: 12.5, a: 0 },
            a = look(L, at, 0),
            b = look(bare, at, 0),
            P = [];
          a.forEach((v, i) => {
            if (Math.abs(light(v) - light(b[i])) > 30) P.push(i);
          });
          assert.ok(P.length > 60, `${t.k} is in view: ${P.length}`);
          const sum = q => P.reduce((n, i) => n + Math.abs(light(q[0][i]) - light(q[1][i])), 0);
          const lost = sum([a, look(L, at, 2)]) / sum([a, b]);
          if (process.env.SHOW) console.log(area, d, t.k, x, lost.toFixed(2));
          assert.ok(lost < 0.3, `${area} ${d}, ${t.k} from ${6 - x}: ${lost.toFixed(2)} lost`);
        }
  }));

test('a found wire is brighter than the mist right above and below it', () =>
  last(() => {
    for (const [area, d] of AIR)
      for (const n of [1, 2]) {
        const L = hall(area, d, [thing('trap', 6, { hidden: true, found: true })]),
          at = { x: 4, y: 12.5, a: 0 },
          a = look(L, at, n),
          w = K.VW * 2;
        let good = 0,
          all = 0;
        for (let c = w / 2 - 80; c < w / 2 + 80; c++) {
          let best = 0,
            row = 0;
          for (let y = 230; y < 400; y++) {
            const v = a[y * w + c],
              warm = (v & 255) - ((v >>> 16) & 255);
            if (warm > best) {
              best = warm;
              row = y;
            }
          }
          all++;
          if (light(a[row * w + c]) > light(a[(row - 6) * w + c]) * 1.35 && light(a[row * w + c]) > light(a[(row + 6) * w + c]) * 1.35)
            good++;
        }
        assert.ok(good > all * 0.85, `${area} ${d}, ${AMOUNTS[n]}: ${good} of ${all}`);
      }
  }));

test('no clear patch in the mist gives away a wire that nobody has found', () =>
  last(() => {
    for (const n of [1, 2]) {
      const at = { x: 3.5, y: 12.5, a: 0 },
        a = look(hall('undercroft', 1), at, n),
        b = look(hall('undercroft', 1, [thing('trap', 10, { hidden: true })]), at, n);
      assert.equal(changed(a, b), 0, AMOUNTS[n]);
    }
  }));

test('every kind of level can be painted with every amount, from everywhere, looking up and down, and with fewer points', () =>
  last(() => {
    for (let d = 1; d <= 6; d++) {
      const L = makeLevel(300 + d, d),
        at = [...L.things.slice(0, 4).map(t => [t.x + 0.5, t.y + 0.5]), ...L.rooms.slice(0, 2).map(R => [R.x + 5.5, R.y + 5.5])];
      for (const n of [1, 2]) {
        mist.amount = n;
        at.forEach(([x, y], i) => {
          K.enterWalk(L, { x, y, a: i * 1.3 });
          for (const tilt of [0, 90, -180]) {
            K.walkPointer('down', 100, 100);
            K.walkPointer('move', 100, 100 + tilt);
            K.walkStop();
            assert.ok(new Uint32Array(K.paint().data.buffer).every(v => v >>> 24 === 255));
          }
        });
      }
    }
    try {
      K.sharpness(1);
      K.paint();
    } finally {
      K.sharpness(2);
    }
  }));

test('on a slow computer the mist goes after the bones have become flat, and the picture keeps all its points', () =>
  last(() => {
    try {
      K.sharpness(2);
      mist.amount = 1;
      mist.tired = false;
      const all = K.paint().data.length;
      for (let i = 0; i < 220; i++) K.pace(40);
      assert.ok(mist.tired);
      assert.equal(K.paint().data.length, all);
      for (let i = 0; i < 200; i++) K.pace(40);
      assert.equal(K.paint().data.length, all / 4);
    } finally {
      K.sharpness(2);
    }
  }));

test('a computer that is only busy for a moment keeps its mist, and one that was too slow tries again on the next level', () =>
  last(() => {
    try {
      mist.amount = 1;
      K.enterWalk(hall('undercroft', 1));
      K.sharpness(2);
      for (let i = 0; i < 400; i++) K.pace(i % 40 ? 15 : 300);
      assert.ok(!mist.tired, 'a stutter now and then');
      for (let i = 0; i < 300 && !mist.tired; i++) K.pace(40);
      assert.ok(mist.tired);
      K.enterWalk(hall('undercroft', 1));
      assert.ok(!mist.tired);
    } finally {
      K.sharpness(2);
    }
  }));

test('the setting that version 4.15.0 saved as on or off is kept', () => {
  assert.deepEqual([true, false, undefined, 0, 1, 2, 7].map(amountOf), [1, 0, 1, 0, 1, 2, 1]);
});

test('"Mist in the halls" is Light at first, is kept, and no row of the settings lies on another or on "Done"', async () =>
  last(async () => {
    const { drawTitle, settings, opt } = await import('../pixel/screens.js'),
      { ui } = await import('../pixel/draw.js'),
      G = { S: null, R: null, resume() {}, create() {}, erase() {} };
    assert.equal(AMOUNTS[opt.mist], 'Light');
    settings(true);
    const draw = () => {
      ui.now = (ui.now || 0) + 100;
      ui.hot = [];
      drawTitle(G);
      return ui.hot.filter(b => b.w === 228);
    };
    for (const want of ['Heavy', 'Off', 'Light']) {
      mist.tired = true;
      draw()[10].fn();
      assert.equal(AMOUNTS[mist.amount], want);
      assert.equal(JSON.parse(kept['ninthbell.pixel.opt']).mist, mist.amount);
      assert.ok(!mist.tired, 'a choice counts again on a slow computer');
    }
    for (const [S, R] of [
      [null, null],
      [{ stage: 'walk', party: [] }, null],
      [null, { stage: 'map' }],
      [{ stage: 'walk', party: [], grim: true }, { stage: 'map' }],
    ]) {
      G.S = S;
      G.R = R;
      const rows = draw(),
        done = ui.hot.find(b => b.w === 110);
      assert.equal(rows.length, 12);
      assert.ok(
        rows.every(r => r.y >= 30),
        'below the heading',
      );
      rows.forEach((a, i) =>
        rows.slice(i + 1).forEach((b, j) => assert.ok(b.y >= a.y + a.h || b.x >= a.x + a.w, `rows ${i + 1} and ${i + j + 2}`)),
      );
      assert.ok(
        rows.every(r => r.y + r.h <= (R ? 210 : 228) && r.x + r.w <= 480),
        'the old run and the line about what was deleted fit below',
      );
      assert.ok(done.y >= 226 + 9 && done.y + done.h <= 270);
    }
    settings(false);
  }));

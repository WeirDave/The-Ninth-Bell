// The pictures of people: how they are lit, the townsfolk, and the large faces in conversations.
import test from 'node:test';
import assert from 'node:assert/strict';

/** A page with canvases that remember what was painted on them. */
const sheet = () => {
  const dots = new Map(),
    q = {
      fillStyle: '',
      setTransform() {},
      scale() {},
      fillRect(x, y, w, h) {
        if (h === 1) for (let i = 0; i < w; i++) dots.set(x + i + ',' + y, q.fillStyle);
      },
      drawImage(c) {
        q.last = c;
      },
    };
  return { width: 1, height: 1, style: {}, dots, getContext: () => q };
};
const main = sheet();
globalThis.document = { getElementById: () => main, createElement: sheet };
globalThis.matchMedia = () => ({ matches: false });
const { lit, picture, finer } = await import('../pixel/shade.js'),
  { FOLK, folk, portrait, hasFace } = await import('../pixel/talk.js'),
  { PAL } = await import('../pixel/art.js'),
  { ICON, emblem } = await import('../pixel/icons.js'),
  { person, LOOKS } = await import('../pixel/art-people.js'),
  { CHOICE, RARE, usual } = await import('../pixel/weapons.js'),
  { RACES } = await import('../pixel/party.js'),
  { FOES } = await import('../pixel/foes.js'),
  { sprite, palOf } = await import('../pixel/draw.js'),
  { scenery, hasScene } = await import('../pixel/scenes.js'),
  { EVENTS } = await import('../pixel/story.js');

test('a patch of one colour is lighter towards the upper left than towards the lower right, and eyes stay as they are', () => {
  const { out } = lit(['rrrr', 'rxrr', 'rrrr', 'rrrr'], { r: '808080', x: '1a1420' }),
    at = (i, j) => out.find(q => q[0] === i && q[1] === j)?.[2],
    v = c => parseInt(c.slice(3, 5), 16);
  assert.ok(v(at(0, 0)) > v(at(2, 2)) && v(at(2, 2)) > v(at(3, 3)), 'light, middle and shade');
  assert.equal(at(1, 1), '#1a1420');
  assert.ok(at(-1, 0) && at(4, 3) && !at(-1, -1), 'the outline goes round, but not over the corners');
  assert.ok(lit(['rr'], { r: '808080' }, 'white').out.filter(q => q[2] === '#ffffff').length === 2);
});

test('a picture that is turned round is the same picture', () => {
  const R = ['rg.', 'rrg'],
    P = { r: 'c83a3a', g: '4f9a54' },
    a = picture(R, P),
    b = picture(R, P, { flip: true });
  assert.equal(a.dots.size, b.dots.size);
  for (const [k, c] of a.dots) {
    const [x, y] = k.split(',');
    assert.equal(b.dots.get(a.width - 1 - x + ',' + y), c);
  }
});

test('somebody who is shown larger is drawn with finer edges, a thin outline and the same eyes', () => {
  const R = ['.rr.', 'rrrr', 'rxrx', 'rrrr'];
  for (const k of [2, 3]) {
    const F = finer(R, k);
    assert.equal(F.length, 4 * k);
    assert.ok(F.every(r => r.length === 4 * k));
    assert.equal(F.join('').split('x').length - 1, 2 * k * k, 'the eyes stay square');
    assert.equal(F[0][k], '.', 'the corner is cut');
    assert.equal(F[0][2 * k - 1], 'r');
    assert.equal(F[k - 1][k - 1], 'r', 'the step at the shoulder is filled');
    assert.equal(F[0][0], '.');
    const c = picture(R, { r: 'c83a3a', x: '1a1420' }).large(k);
    assert.equal(c.width, 4 * k + 2);
    assert.equal(c.height, 4 * k + 2);
  }
  const c = picture(R, { r: 'c83a3a', x: '1a1420' });
  assert.equal(c.large(1), c);
  assert.equal(c.large(3), c.large(3), 'it is painted once');
});

/** What is wrong with the picture of a figure: too small, too large, hanging in the air, or painted in something that is not a colour. */
const sound = (S, what, wide = 40, high = 44) => {
  assert.equal(S.hi.width, S.width * 2, what);
  assert.equal(S.hi.height, S.height * 2, what);
  assert.ok(S.width <= wide && S.height <= high && S.height >= 14, `${what} is ${S.width} x ${S.height}`);
  assert.ok(S.hi.dots.size > 500, `${what} is nearly empty`);
  assert.ok(new Set(S.hi.dots.values()).size > 12, `${what} is flat`);
  for (const c of S.hi.dots.values()) assert.match(c, /^#[0-9a-f]{6}$/, what);
  assert.ok(
    [...S.hi.dots.keys()].some(k => k.endsWith(',' + (S.hi.height - 1))),
    `${what} does not stand on the ground`,
  );
  const [x, y] = S.face;
  let n = 0;
  for (let j = y * 2; j < y * 2 + 28; j++) for (let i = x * 2; i < x * 2 + 40; i++) if (S.hi.dots.has(i + ',' + j)) n++;
  assert.ok(n > 300, `the small picture of ${what} is nearly empty`);
};
const look = S => [...S.hi.dots].join();

test('everybody who lives in Vessen and everything that is fought has a picture of its own, on its feet, with a face for the small pictures', () => {
  const seen = new Set();
  for (const id in FOLK) {
    const S = folk(id);
    sound(S, id);
    seen.add(look(S));
  }
  assert.equal(seen.size, Object.keys(FOLK).length);
  for (const k in FOES) {
    const S = sprite(k, palOf(k));
    sound(S, k, 44, 50);
    seen.add(look(S));
  }
  assert.equal(seen.size, Object.keys(FOLK).length + Object.keys(FOES).length);
});

test('every look has a picture for every people, no two are alike, and small people are smaller', () => {
  for (const cls in LOOKS) {
    const seen = new Set(),
      races = Object.keys(RACES);
    LOOKS[cls].forEach((l, i) => {
      const H = {};
      for (const race of races) {
        const S = person({ cls, look: i, race });
        sound(S, `${cls} ${l.name} ${race}`);
        seen.add(look(S));
        H[race] = S.height;
      }
      assert.ok(H.elf >= H.human && H.human > H.dwarf && H.dwarf >= H.halfling, `${l.name}: ${JSON.stringify(H)}`);
    });
    assert.equal(seen.size, LOOKS[cls].length * races.length, cls);
  }
});

test('every weapon can be seen in the hand of everybody who may carry it', () => {
  for (const cls in LOOKS)
    LOOKS[cls].forEach((l, i) => {
      const all = [...new Set([...CHOICE[cls], ...RARE[cls]])],
        seen = new Set(
          all.map(wep => {
            const S = person({ cls, look: i, wep });
            sound(S, `${l.name} with ${wep}`);
            return look(S);
          }),
        );
      assert.equal(seen.size, all.length, `${cls} ${l.name}`);
      assert.equal(look(person({ cls, look: i })), look(person({ cls, look: i, wep: usual(cls) })));
    });
});

test('somebody who turns round stays in the same place, and is shown larger without another outline', () => {
  const who = { cls: 'fighter' },
    a = person(who),
    b = person(who, { flip: true });
  assert.equal(a.width, b.width);
  for (const [k, c] of a.hi.dots) {
    const [x, y] = k.split(',');
    assert.equal(b.hi.dots.get(a.hi.width - 1 - x + ',' + y), c);
  }
  for (const k of [2, 3, 4]) {
    const L = a.large(k);
    assert.deepEqual([L.width, L.height, L.hi.width], [a.width, a.height, a.hi.width * k]);
    assert.equal(a.large(k), L, 'it is painted once');
  }
  assert.equal(new Set(person(who, { mode: 'white' }).hi.dots.values()).size, 2);
});

test('every face is painted to its edges in proper colours, at the size it is shown, and no two are alike', () => {
  const seen = new Set(),
    ids = [
      'odile',
      'bastien',
      'anselm',
      'perpetua',
      'edda',
      'keeper',
      'pell',
      'tam',
      'isaude',
      'aldous',
      'corvane',
      'halvard',
      'odo',
      'tobin',
      'ysolde',
    ];
  for (const id of [...ids, 'nobody']) {
    portrait(id, 24, 26, 2);
    const c = main.getContext().last;
    assert.equal(c.width, 80);
    assert.equal(c.height, 96);
    assert.equal(c.dots.size, 80 * 96, id);
    for (const col of c.dots.values()) assert.match(col, /^#[0-9a-f]{6}$/, id);
    seen.add([...c.dots.values()].join());
    assert.equal(hasFace(id), id !== 'nobody');
  }
  assert.equal(seen.size, ids.length + 1);
});

test('whatever the party comes across has a face or a picture of its own, painted to its edges in proper colours, and no two are alike', () => {
  const seen = new Set(),
    own = Object.keys(EVENTS).filter(id => !hasFace(EVENTS[id].who));
  assert.ok(own.length > 15);
  for (const id of own) {
    assert.ok(hasScene(id), `${id} would show an empty doorway`);
    scenery(id, 24, 26);
    const c = main.getContext().last;
    assert.equal(c.width, 80);
    assert.equal(c.height, 96);
    assert.equal(c.dots.size, 80 * 96, id);
    for (const col of c.dots.values()) assert.match(col, /^#[0-9a-f]{6}$/, id);
    // A letter without a colour comes out bright pink.
    assert.ok(
      ![...c.dots.values()].some(q => {
        const [r, v, b] = [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16));
        return r > 140 && b > 120 && v < 60;
      }),
      `${id} has a letter without a colour`,
    );
    seen.add([...c.dots.values()].join());
  }
  assert.equal(seen.size, own.length);
  for (const id of Object.keys(EVENTS)) if (!own.includes(id)) assert.ok(!hasScene(id), `${id} would hide a face`);
});

test('every button picture fits its button, has light and shade, and gets finer when it is shown larger', () => {
  const luma = c => [1, 3, 5].reduce((n, i, j) => n + parseInt(c.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][j], 0),
    seen = new Map();
  // What is painted, as the colour of every dot. The canvas of the tests keeps what `fillRect` was given.
  const dots = S => {
    const q = S.getContext(),
      D = {};
    for (const [k, c] of S.hi.dots || q.dots) D[k] = c;
    return D;
  };
  for (const k of Object.keys(ICON)) {
    const S = emblem(k),
      [w, h] = k === 'move' ? [16, 18] : [13, 13];
    assert.deepEqual([S.width, S.height, S.hi.width, S.hi.height], [w, h, w * 2, h * 2], k);
    assert.equal(emblem(k), S, 'it is painted once');
    const big = emblem(k, false, 3);
    assert.deepEqual([big.width, big.height, big.hi.width], [w, h, w * 6], k);
    const line = emblem(k, true);
    assert.deepEqual([line.width, line.height], [w + 2, h + 2], k);
    const C = Object.values(dots(S));
    assert.ok(
      C.every(c => /^#[0-9a-f]{6}$/.test(c)),
      k,
    );
    assert.ok(new Set(C).size >= 4, `${k} is flat`);
    assert.ok(C.length > w * h * 4 * 0.1, `${k} is nearly empty`);
    // Buttons are dark, so enough of a picture has to be light.
    assert.ok(C.filter(c => luma(c) > 75).length >= 40, `${k} is lost on a dark button`);
    const own = JSON.stringify(dots(S));
    if (!['vault', 'map_chest', 'worn_carried', 'map_lit'].includes(k)) assert.ok(!seen.has(own), `${k} looks like ${seen.get(own)}`);
    seen.set(own, k);
  }
  assert.throws(() => emblem('nothing'), /no picture of nothing/);
  // The number of steps is written over the lower right of "Move".
  const at = c => c.split(',').map(Number);
  for (const k of Object.keys(dots(emblem('move')))) {
    const [x, y] = at(k);
    assert.ok(x < 16 || y < 22, `nothing under the number, but ${k}`);
  }
});

test('on the large map an opened chest is told from a closed one by its large dark inside', () => {
  const dark = k => [...emblem(k, true).hi.dots.values()].filter(c => [1, 3, 5].every(i => parseInt(c.slice(i, i + 2), 16) < 32)).length;
  assert.ok(dark('map_opened') > dark('map_chest') + 100, `${dark('map_opened')} and ${dark('map_chest')}`);
});

test('a fine picture is measured in steps of the screen, and painted with twice as many dots', async () => {
  const { g, fine } = await import('../pixel/draw.js'),
    c = fine(100, 60),
    S = person({ cls: 'mage' });
  assert.deepEqual([c.width, c.height, c.hi.width, c.hi.height], [100, 60, 200, 120]);
  g.drawImage(S, 5, 6);
  assert.equal(main.getContext().last, S.hi, 'the canvas itself reaches the screen');
});

test('the thumb of the hand with the torch lies across the handle, over the fingers', async () => {
  const { handOf } = await import('../pixel/walk.js'),
    { ramp } = await import('../pixel/model.js'),
    S = handOf(),
    NAIL = ramp('f0c8a4', 'c08a66');
  assert.equal(S.width, 48);
  assert.equal(S.height, 58);
  const nail = [...S.hi.dots].filter(([, c]) => NAIL.slice(1).includes(c)).map(([k]) => k.split(',').map(Number));
  assert.ok(nail.length > 10, 'the thumb has a nail');
  // The handle is between 32 and 48 here, and the first two fingers between 29 and 50 from the top.
  assert.ok(
    nail.every(([x, y]) => x < 38 && y > 29 && y < 50),
    'the tip has come round to the far side of the handle',
  );
});

test('the fire of the torch in the hand stands in the middle of its cup and is never wider than the cup', async () => {
  const { fireOf, handOf, CUP } = await import('../pixel/walk.js'),
    rim = [...handOf().hi.dots.keys()].map(k => k.split(',').map(Number)).filter(([, y]) => y === 2);
  // The line round the cup is one dot further out on each side.
  assert.deepEqual([Math.min(...rim.map(q => q[0])), Math.max(...rim.map(q => q[0])) + 1], [CUP[0] - 1, CUP[1] + 1]);
  for (let k = 0; k < 6; k++) {
    const R = fireOf(k);
    for (const r of R) {
      assert.equal(r.length, CUP[1] - CUP[0]);
      assert.ok(r[0] === '.' && r.at(-1) === '.', `step ${k} stays within the rim`);
    }
    // Six rows are below the rim. Right above it the fire has to fill the cup evenly.
    const low = R.at(-7),
      left = low.search(/[^.]/),
      right = low.length - 1 - low.search(/[^.]\.*$/);
    assert.ok(Math.abs(left - right) <= 2 && left < 6, `step ${k}: ${left} dots free on the left, ${right} on the right`);
  }
  assert.notDeepEqual(fireOf(0), fireOf(3), 'it moves');
});
test('the hammer of Smite is larger than a person, is raised, and lies on the enemy when it lands', async () => {
  const { hammer, raised, LANDS, GONE } = await import('../pixel/smite.js');
  let deep = 0,
    long = 0;
  for (let v = -30; v <= 30; v++) if (hammer(58, v)) deep++;
  for (let u = -10; u <= 80; u++) if (hammer(u, 0)) long++;
  assert.ok(deep >= 38 && long >= 60, `${long} by ${deep}`);
  assert.ok(raised(200) > 1.4);
  assert.ok(raised(LANDS - 40) < raised(200));
  assert.equal(raised(LANDS), 0);
  assert.ok(GONE > LANDS);
});

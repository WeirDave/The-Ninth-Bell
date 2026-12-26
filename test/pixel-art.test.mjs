// The pictures of people: how they are lit, the townsfolk, and the large faces in conversations.
import test from 'node:test';
import assert from 'node:assert/strict';

/** A page with canvases that remember what was painted on them. */
const sheet = () => {
  const dots = new Map(), q = { fillStyle: '', fillRect(x, y, w, h) { if (w === 1 && h === 1) dots.set(x + ',' + y, q.fillStyle); }, drawImage(c) { q.last = c; } };
  return { width: 1, height: 1, style: {}, dots, getContext: () => q };
};
const main = sheet();
globalThis.document = { getElementById: () => main, createElement: sheet }; globalThis.matchMedia = () => ({ matches: false });
const { lit, picture, finer } = await import('../pixel/shade.js'), { FOLK, folk, portrait, hasFace } = await import('../pixel/talk.js'), { PAL, SPR, ICON } = await import('../pixel/art.js'), { PEOPLE } = await import('../pixel/art-people.js'), { HANDS } = await import('../pixel/art-weapons.js'), { scenery, hasScene } = await import('../pixel/scenes.js'), { EVENTS } = await import('../pixel/story.js');

test('a patch of one colour is lighter towards the upper left than towards the lower right, and eyes stay as they are', () => {
  const { out } = lit(['rrrr', 'rxrr', 'rrrr', 'rrrr'], { r: '808080', x: '1a1420' }), at = (i, j) => out.find(q => q[0] === i && q[1] === j)?.[2], v = c => parseInt(c.slice(3, 5), 16);
  assert.ok(v(at(0, 0)) > v(at(2, 2)) && v(at(2, 2)) > v(at(3, 3)), 'light, middle and shade'); assert.equal(at(1, 1), '#1a1420');
  assert.ok(at(-1, 0) && at(4, 3) && !at(-1, -1), 'the outline goes round, but not over the corners');
  assert.ok(lit(['rr'], { r: '808080' }, 'white').out.filter(q => q[2] === '#ffffff').length === 2);
});

test('a picture that is turned round is the same picture', () => {
  const R = ['rg.', 'rrg'], P = { r: 'c83a3a', g: '4f9a54' }, a = picture(R, P), b = picture(R, P, { flip: true });
  assert.equal(a.dots.size, b.dots.size); for (const [k, c] of a.dots) { const [x, y] = k.split(','); assert.equal(b.dots.get(a.width - 1 - x + ',' + y), c); }
});

test('somebody who is shown larger is drawn with finer edges, a thin outline and the same eyes', () => {
  const R = ['.rr.', 'rrrr', 'rxrx', 'rrrr'];
  for (const k of [2, 3]) {
    const F = finer(R, k); assert.equal(F.length, 4 * k); assert.ok(F.every(r => r.length === 4 * k)); assert.equal(F.join('').split('x').length - 1, 2 * k * k, 'the eyes stay square');
    assert.equal(F[0][k], '.', 'the corner is cut'); assert.equal(F[0][2 * k - 1], 'r'); assert.equal(F[k - 1][k - 1], 'r', 'the step at the shoulder is filled'); assert.equal(F[0][0], '.');
    const c = picture(R, { r: 'c83a3a', x: '1a1420' }).large(k); assert.equal(c.width, 4 * k + 2); assert.equal(c.height, 4 * k + 2);
  }
  const c = picture(R, { r: 'c83a3a', x: '1a1420' }); assert.equal(c.large(1), c); assert.equal(c.large(3), c.large(3), 'it is painted once');
});

test('everybody who lives in Vessen has a picture with even rows, eyes, and a colour for every letter', () => {
  for (const [id, F] of Object.entries(FOLK)) {
    const R = F.s.split('\n').filter(Boolean); assert.ok(R.every(r => r.length === R[0].length), `${id} has uneven rows`); assert.ok(R.some(r => r.includes('x')), id);
    assert.ok(R.length >= 18 && R.length <= 25 && R[0].length <= 18, `${id} is ${R[0].length} x ${R.length}`);
    for (const c of R.join('')) assert.ok(c === '.' || F.p[c] || PAL[c], `${id} uses ${c}, which has no colour`);
    assert.ok(folk(id).dots.size > 150, id);
  }
});

test('every face is painted to its edges in proper colours, at the size it is shown, and no two are alike', () => {
  const seen = new Set(), ids = ['odile', 'bastien', 'anselm', 'perpetua', 'edda', 'keeper', 'pell', 'tam', 'isaude', 'aldous', 'corvane', 'halvard', 'odo', 'tobin', 'ysolde'];
  for (const id of [...ids, 'nobody']) {
    portrait(id, 24, 26, 2); const c = main.getContext().last; assert.equal(c.width, 80); assert.equal(c.height, 96); assert.equal(c.dots.size, 80 * 96, id);
    for (const col of c.dots.values()) assert.match(col, /^#[0-9a-f]{6}$/, id); seen.add([...c.dots.values()].join()); assert.equal(hasFace(id), id !== 'nobody');
  }
  assert.equal(seen.size, ids.length + 1);
});

test('whatever the party comes across has a face or a picture of its own, painted to its edges in proper colours, and no two are alike', () => {
  const seen = new Set(), own = Object.keys(EVENTS).filter(id => !hasFace(EVENTS[id].who)); assert.ok(own.length > 15);
  for (const id of own) {
    assert.ok(hasScene(id), `${id} would show an empty doorway`); scenery(id, 24, 26); const c = main.getContext().last;
    assert.equal(c.width, 80); assert.equal(c.height, 96); assert.equal(c.dots.size, 80 * 96, id); for (const col of c.dots.values()) assert.match(col, /^#[0-9a-f]{6}$/, id);
    // A letter without a colour comes out bright pink.
    assert.ok(![...c.dots.values()].some(q => { const [r, v, b] = [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16)); return r > 140 && b > 120 && v < 60; }), `${id} has a letter without a colour`); seen.add([...c.dots.values()].join());
  }
  assert.equal(seen.size, own.length); for (const id of Object.keys(EVENTS)) if (!own.includes(id)) assert.ok(!hasScene(id), `${id} would hide a face`);
});

test('whatever somebody carries is in a hand, and nothing is left behind of what they put down', () => {
  for (const [k, { cut, at: [x, y] }] of Object.entries(HANDS)) {
    const R = (PEOPLE[k] || SPR[k]).split('\n').slice(1), near = [-1, 0, 1].flatMap(j => [-1, 0, 1].map(i => R[y + j]?.[x + i]));
    assert.ok(near.some(c => c === 's' || c === 'S'), `${k}: no hand at ${x},${y}`);
    // Beyond the hand there is nothing but the weapon, so all of that has to be named in `cut`.
    R.forEach((r, j) => [...r].forEach((c, i) => { if (i <= x || 'sS.'.includes(c) || k === 'corvin' || k === 'orb') return; assert.ok(cut.some(([a, b, t, u, L]) => i >= a && i <= b && j >= t && j <= u && L.includes(c)), `${k}: ${c} is left at ${i},${j}`); }));
  }
});

test('every button picture is thirteen squares across and down, and grease is a dark drop with a pale outline', () => {
  for (const [k, s] of Object.entries(ICON)) { const R = s.split('/'), [w, h] = k === 'move' ? [16, 18] : [13, 13]; assert.equal(R.length, h, k); assert.ok(R.every(r => r.length === w), k); assert.ok([...s].every(c => './'.includes(c) || PAL[c]), k); }
  // The number of steps is written over the lower right of "Move".
  for (const r of ICON.move.split('/').slice(11)) assert.match(r.slice(8), /^\.*$/, 'nothing under the number');
  const R = ICON.grease.split('/'); assert.ok(ICON.grease.split('x').length > 30, 'black oil'); for (const r of R) assert.match(r, /^\.*n(.*n)?\.*$/, 'the outline is closed on both sides');
});

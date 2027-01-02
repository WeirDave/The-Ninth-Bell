// The shape builder and the fast length functions are written out by hand for speed. These tests hold them to the plain versions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './sim/load.mjs';
const { THREE, Builder, mat, hypot2, hypot3, itemIcon, abbeyCat, bellShape, ninthBell, ix, Vista, headstock, bearings, BEAM, DROP, SWING } =
  await load({ shapes: true });

test('the fast lengths agree with Math.hypot', () => {
  const r = () => (Math.random() - 0.5) * 10 ** (Math.random() * 8 - 6),
    near = (a, b) => assert.ok(Math.abs(a - b) <= b * 4e-16, `${a} is not ${b}`);
  for (let i = 0; i < 20000; i++) {
    const a = r(),
      b = r(),
      c = r();
    near(hypot3(a, b, c), Math.hypot(a, b, c));
    near(hypot2(a, b), Math.hypot(a, b));
  }
  assert.equal(hypot3(0, 0, 0), 0);
  assert.equal(hypot2(0, 0), 0);
  assert.equal(hypot3(0, -3, 4), 5);
});
test('shapes are placed, turned, tinted and joined exactly as three.js would do it', () => {
  const box = new THREE.BoxGeometry(1, 2, 3),
    tinted = new THREE.IcosahedronGeometry(1, 1),
    n = tinted.attributes.position.count; // the second has no index
  tinted.setAttribute(
    'tint',
    new THREE.Float32BufferAttribute(
      Array.from({ length: n * 3 }, (_, i) => (i % 7) / 7),
      3,
    ),
  );
  const parts = [
    [box, mat(1, 2, 3, 0.4, 0.5, 0.6, 2, 1, 0.5), '#804020'],
    [tinted, mat(0, 1, 0, 1, 0, 0, -1, 1, 1), '#336699'],
    [box, null, '#ffffff'],
  ]; // the middle one is mirrored
  const b = new Builder(),
    P = [],
    N = [],
    C = [],
    I = [];
  for (const [g, m, c] of parts) b.add(g, m, c, [1, 0.5]);
  for (const [g, m, c] of parts) {
    const M = m || new THREE.Matrix4(),
      Q = new THREE.Matrix3().getNormalMatrix(M),
      col = new THREE.Color(c),
      base = P.length / 3,
      { position: p, normal: q, tint: t } = g.attributes,
      v = new THREE.Vector3(),
      flip = M.determinant() < 0;
    for (let i = 0; i < p.count; i++) {
      P.push(...v.fromBufferAttribute(p, i).applyMatrix4(M));
      N.push(...v.fromBufferAttribute(q, i).applyMatrix3(Q).normalize());
      C.push(col.r * (t ? t.getX(i) : 1), col.g * (t ? t.getY(i) : 1), col.b * (t ? t.getZ(i) : 1));
    }
    const ix = g.index ? [...g.index.array] : Array.from({ length: p.count }, (_, i) => i);
    for (let i = 0; i < ix.length; i += 3) I.push(base + ix[i], base + ix[i + (flip ? 2 : 1)], base + ix[i + (flip ? 1 : 2)]);
  }
  const g = b.geometry();
  assert.deepEqual(g.attributes.position.array, new Float32Array(P));
  assert.deepEqual(g.attributes.normal.array, new Float32Array(N));
  assert.deepEqual(g.attributes.color.array, new Float32Array(C));
  assert.deepEqual([...g.index.array], I);
  assert.deepEqual([...g.attributes.aMR.array.slice(0, 4)], [1, 0.5, 0, 0]);
  assert.ok(!g.attributes.skinIndex);
});
test('a skinned shape keeps the bones of every vertex', () => {
  const box = new THREE.BoxGeometry(1, 1, 1),
    b = new Builder(true)
      .add(box, null, '#fff', undefined, 4)
      .add(box, null, '#fff', undefined, () => [1, 2, 0.25])
      .add(box, null, '#fff', undefined, () => [1, 2, 3, 0.25, 0.5]);
  const { skinIndex: i, skinWeight: w } = b.geometry().attributes,
    at = (a, k) => [...a.array.slice(k * 96, k * 96 + 4)];
  assert.deepEqual(
    [at(i, 0), at(w, 0)],
    [
      [4, 0, 0, 0],
      [1, 0, 0, 0],
    ],
  );
  assert.deepEqual(
    [at(i, 1), at(w, 1)],
    [
      [1, 2, 0, 0],
      [0.75, 0.25, 0, 0],
    ],
  );
  assert.deepEqual(
    [at(i, 2), at(w, 2)],
    [
      [1, 2, 3, 0],
      [0.25, 0.25, 0.5, 0],
    ],
  );
});
test('a large shape switches to wide indices', () => {
  const g = new THREE.BoxGeometry(1, 1, 1),
    b = new Builder();
  while (b.count + 24 <= 65535) b.add(g, null, '#fff');
  assert.ok(b.geometry().index.array instanceof Uint16Array);
  b.add(g, null, '#fff');
  const ix = b.geometry().index.array;
  assert.ok(ix instanceof Uint32Array);
  assert.equal(Math.max(...ix.slice(-36)), b.count - 1);
});
test('the pictures of items keep one shader between them, so a shop with new things in it opens at once', () => {
  const G = THREE.WebGLRenderer.prototype,
    was = G.render,
    used = [];
  let released = 0;
  G.setClearColor = () => {};
  G.render = function (scene) {
    scene.traverse(o => {
      if (!o.isMesh) return;
      used.push(o.material);
      o.material.addEventListener('dispose', () => released++);
    });
    this.domElement.toDataURL = () => `picture ${used.length}`;
  };
  try {
    const L = ['dagger', 'plate', 'shield'].map(base => itemIcon({ base }));
    assert.deepEqual(L, ['picture 1', 'picture 2', 'picture 3']);
    assert.equal(itemIcon({ base: 'plate' }), 'picture 2', 'a picture is made once');
    assert.equal(new Set(used).size, 1);
    assert.equal(released, 0);
  } finally {
    G.render = was;
    delete G.setClearColor;
  }
});
test('the abbey cat is one body from its ears to the end of its tail, and stands on the floor', () => {
  const parts = [];
  abbeyCat((g, m) => parts.push([g, m]));
  const [g, m] = parts[0],
    ix = g.index.array,
    up = Array.from({ length: g.attributes.position.count }, (_, i) => i),
    root = i => {
      while (up[i] !== i) i = up[i] = up[up[i]];
      return i;
    };
  for (let i = 0; i < ix.length; i += 3) {
    up[root(ix[i])] = root(ix[i + 1]);
    up[root(ix[i])] = root(ix[i + 2]);
  }
  assert.equal(new Set(up.map((_, i) => root(i))).size, 1);
  // Every edge has a face on both sides, so there is no hole where the grid ended too early.
  const E = new Map();
  for (let i = 0; i < ix.length; i++) {
    const a = ix[i],
      b = ix[i - (i % 3) + ((i + 1) % 3)],
      k = Math.min(a, b) + ',' + Math.max(a, b);
    E.set(k, (E.get(k) || 0) + 1);
  }
  assert.ok([...E.values()].every(n => n % 2 === 0));
  g.computeBoundingBox();
  const box = g.boundingBox.clone().applyMatrix4(m);
  assert.ok(Math.abs(box.min.y) < 0.02, `its feet are at ${box.min.y}`);
  assert.ok(box.max.y > 0.55 && box.max.y < 0.75, `it is ${box.max.y} high`);
});
test('the bell of the title hangs from its beam, and swings clear of it', () => {
  const bounds = f => {
      const b = new Builder();
      f((g, m, c, mr) => b.add(g, m, c, mr));
      const g = b.geometry();
      g.computeBoundingBox();
      return g;
    },
    bell = bounds(A => ninthBell(A, mat(0, -1.5 - DROP, 0, 0, Math.PI / 2))),
    stock = bounds(headstock),
    held = bounds(bearings).boundingBox;
  assert.ok(bell.boundingBox.max.y > stock.boundingBox.min.y, 'the ring of the bell reaches the strap');
  assert.ok(held.max.y > BEAM.up && held.max.y < BEAM.up + BEAM.h, 'the plates are on the beam');
  assert.ok(held.min.y < 0, 'and reach down to the axle');
  assert.ok(stock.boundingBox.max.z > held.max.z && stock.boundingBox.min.z < held.min.z, 'the axle goes through both plates');
  for (const g of [bell, stock])
    for (const a of [-SWING, SWING]) {
      const q = g.clone().applyMatrix4(mat(0, 0, 0, 0, 0, a));
      q.computeBoundingBox();
      assert.ok(q.boundingBox.max.y < BEAM.up, 'nothing that swings touches the beam');
    }
});
test('the ninth bell has IX on its side, raised from it and following its curve, and other bells have no number', () => {
  const L = [],
    plain = [];
  ninthBell((g, m, c, mr) => L.push([g, m, c, mr]), mat(), '#7a5a30', [1, 0.4, 0, 0], 0.5);
  bellShape(g => plain.push(g), mat());
  assert.equal(L.length, plain.length + 1);
  const P = L.at(-1)[0].attributes.position,
    ray = new THREE.Raycaster(),
    side = new THREE.Mesh(L[0][0]);
  let up = 0;
  for (let i = 0; i < P.count; i += 97) {
    const [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)],
      r = Math.hypot(x, z);
    assert.ok(y > 0.5 && y < 1, `a letter is ${y} high on the bell`);
    assert.ok(Math.abs(Math.atan2(x, z) - 0.5) < 0.6, 'it looks where it should');
    ray.set(new THREE.Vector3((x / r) * 3, y, (z / r) * 3), new THREE.Vector3(-x / r, 0, -z / r));
    const over = r - (3 - ray.intersectObject(side)[0].distance);
    assert.ok(over > -0.006 && over < 0.05, `it stands ${over} out of the bell`);
    if (over > 0.035) up++;
  }
  assert.ok(up > 20);
  // An I is a stroke with feet at both ends, and an X is open at the top, at the bottom and at the sides.
  const on = (x, y) => ix(x, y) < 0;
  assert.ok(on(-0.185, 0) && on(-0.12, 0.185) && on(-0.12, -0.185) && !on(-0.12, 0));
  assert.ok(on(0.1, 0) && !on(0.1, 0.15) && !on(0.1, -0.15) && !on(0.2, 0) && !on(0, 0));
});
test('the night behind the title is put together, and its changes to the shader of the game all find their place', () => {
  const v = new Vista(null),
    seen = new Set();
  v.scene.traverse(o => {
    if (!o.isMesh || seen.has(o.material)) return;
    seen.add(o.material);
    const { vertexShader, fragmentShader } = THREE.ShaderLib.physical;
    // It throws if there is no such place.
    if (o.material.isMeshStandardMaterial) o.material.onBeforeCompile({ uniforms: {}, vertexShader, fragmentShader });
  });
  assert.equal(seen.size, 2, 'one material for all that stands there, and one for the sky');
  let calls = 0;
  v.scene.traverse(o => (calls += o.isMesh ? 1 : 0));
  assert.ok(calls < 20, `it is drawn in ${calls} pieces`);
  assert.equal(v.group.children.length, 2, 'and only two pieces are drawn again for every frame');
});

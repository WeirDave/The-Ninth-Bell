// The shape builder and the fast length functions are written out by hand for speed. These tests hold them to the plain versions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './sim/load.mjs';
const { THREE, Builder, mat, hypot2, hypot3, itemIcon } = await load({ shapes: true });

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

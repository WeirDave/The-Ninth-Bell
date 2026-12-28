// What the graphics card is given in the 3D version: how many separate drawings a level takes, and whether everything is released again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI } from './sim/load.mjs';
const M = await load({ shapes: true }),
  { THREE, R } = M;
const setup = () => {
  const g = new M.Game(fakeUI());
  g.lights = () => {};
  g.seed = 5;
  g.start(
    R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls: 'mage',
      sex: 'f',
      align: 'Lawful Good',
      spec: null,
      ab: { str: 15, dex: 13, con: 14, int: 17, wis: 13, cha: 12 },
      exStr: 50,
      look: { hair: '#222222', cloth: '#333333', cloak: '#444444' },
    }),
    'standard',
  );
  return g;
};
const shown = o => {
  for (; o; o = o.parent) if (!o.visible) return false;
  return true;
};
/** The cameras of one picture: the player's own, and the six that look out from the torch to find the shadows. */
function views(x, z) {
  const main = new THREE.PerspectiveCamera(31, 16 / 9, 0.5, 130);
  main.position.set(x + 8, 14, z + 8);
  main.lookAt(x, 0.6, z);
  const L = [main];
  for (const [a, b, c, u] of [
    [1, 0, 0, 1],
    [-1, 0, 0, 1],
    [0, 0, 1, 1],
    [0, 0, -1, 1],
    [0, 1, 0, 0],
    [0, -1, 0, 0],
  ]) {
    const s = new THREE.PerspectiveCamera(90, 1, 0.12, 14);
    s.position.set(x, 2.3, z);
    s.up.set(0, u, 1 - u);
    s.lookAt(x + a, 2.3 + b, z + c);
    L.push(s);
  }
  return L.map((c, i) => {
    c.updateMatrixWorld();
    return {
      shadow: i > 0,
      f: new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)),
    };
  });
}
/** Drawings of the scenery for one picture: as it is now, and as it would be with every piece drawn by itself. */
function drawings(W, x, z) {
  let now = 0,
    single = 0;
  const m = new THREE.Matrix4(),
    s = new THREE.Sphere();
  for (const { shadow, f } of views(x, z))
    W.group.traverse(o => {
      if (!o.isMesh || !shown(o) || (shadow && !o.castShadow)) return;
      if (!o.isBatchedMesh) {
        const n = !o.frustumCulled || f.intersectsObject(o);
        now += n;
        single += n;
        return;
      }
      let n = 0;
      for (let i = 0; i < o.instanceCount; i++)
        if (o.getVisibleAt(i)) {
          o.getMatrixAt(i, m);
          n += f.intersectsSphere(o.getBoundingSphereAt(o.getGeometryIdAt(i), s).applyMatrix4(m));
        }
      now += n > 0;
      single += n;
    });
  return { now, single };
}

test('the Foundry takes at least 40% fewer drawings than with every piece by itself, from wherever it is seen', () => {
  const g = setup();
  g.enter('l5');
  const W = g.world,
    m = W.map,
    L = [];
  g.scene.updateMatrixWorld();
  for (const r of m.rooms) {
    const x = r.x + r.w / 2,
      z = r.z + r.h / 2;
    if (Number.isFinite(x + z)) L.push(drawings(W, x, z));
  }
  assert.ok(L.length > 5);
  const sum = k => L.reduce((a, q) => a + q[k], 0);
  console.log('Foundry, drawings per picture:', L.map(q => `${q.single} to ${q.now}`).join(', '));
  assert.ok(sum('now') <= sum('single') * 0.6, `${sum('now')} of ${sum('single')}`);
  for (const q of L) assert.ok(q.now <= q.single);
  let meshes = 0;
  const mats = new Set();
  W.group.traverse(o => {
    if (o.isMesh) {
      meshes++;
      mats.add(o.material);
    }
  });
  console.log('Foundry, scenery:', meshes, 'meshes,', mats.size, 'materials');
  assert.ok(meshes < 25 && mats.size < 12, `${meshes} meshes, ${mats.size} materials`);
});
test('the shader of a pile puts each piece in its own place', () => {
  const W = setup();
  W.enter('l5');
  for (const p of W.world.piles) {
    const s = {
      uniforms: {},
      vertexShader: THREE.ShaderLib.physical.vertexShader,
      fragmentShader: THREE.ShaderLib.physical.fragmentShader,
    };
    p.material.onBeforeCompile(s);
    assert.match(s.vertexShader, /wp_=batchingMatrix\*wp_;\s*vWPos=\(modelMatrix\*wp_\)/);
  }
});
test('one piece can be broken, opened or revealed without touching the others', () => {
  const g = setup();
  do {
    g.enter('town');
    delete g.levels.l1;
    g.seed++;
    g.enter('l1');
  } while (!g.world.doors.some(o => o.hidden));
  const W = g.world,
    at = new THREE.Matrix4(),
    look = () => {
      g.scene.updateMatrixWorld();
      return W.piles
        .map(p =>
          p.hosted.map(q => {
            p.getMatrixAt(q.id, at);
            return [q.host, p.getVisibleAt(q.id), at.toArray().join()];
          }),
        )
        .flat();
    };
  const changed = f => {
      const a = look();
      f();
      const b = look();
      return a.filter((q, i) => q[1] !== b[i][1] || q[2] !== b[i][2]).map(q => q[0]);
    },
    D = k => W.dyn.find(d => d.kind === k);
  for (const [host, visible, m] of look()) {
    assert.equal(visible, shown(host));
    assert.deepEqual(m.split(',').map(Number), [...new Float32Array(host.matrixWorld.elements)]);
  }
  const urn = W.dyn.find(d => ['urn', 'barrel', 'crate'].includes(d.kind));
  assert.deepEqual(
    changed(() => g.smash(urn)),
    urn.parts,
  );
  assert.equal(urn.obj.visible, false);
  const lid = g.uses.find(u => u.d?.kind === 'sarcophagus' && !u.p.undead && !u.p.scene);
  assert.deepEqual(
    changed(() => {
      lid.act(lid);
      for (let i = 0; i < 40; i++) W.update(0.05);
    }),
    [lid.d.parts[1]],
  );
  const chest = D('chest');
  assert.deepEqual(
    changed(() => {
      chest.parts[1].rotation.x = -1.75;
    }),
    [chest.parts[1]],
  );
  const door = W.doors.find(o => !o.hidden && !o.isOpen);
  assert.deepEqual(
    changed(() => {
      door.isOpen = true;
      for (let i = 0; i < 40; i++) W.update(0.05);
    }),
    door.leaves,
  );
  const gate = W.dyn.find(d => d.gate);
  gate.obj.visible = true;
  look();
  assert.deepEqual(
    changed(() => {
      gate.obj.visible = false;
    }),
    gate.parts,
  );
  const secret = W.doors.find(o => o.hidden);
  assert.ok(secret);
  assert.deepEqual(new Set(changed(() => W.reveal(secret))), new Set([secret.g, ...secret.leaves]));
});

/** Plays the part of the graphics card: remembers all that has been drawn and has not been released since. */
function card() {
  const held = new Map(),
    keep = (o, bytes) => {
      if (!o || held.has(o)) return;
      held.set(o, bytes);
      const off = () => {
        held.delete(o);
        o.removeEventListener('dispose', off);
      };
      o.addEventListener('dispose', off);
    };
  const size = g => Object.values(g.attributes).reduce((a, q) => a + q.array.byteLength, g.index?.array.byteLength || 0),
    tex = t => keep(t, t?.image?.data?.byteLength || 0);
  return {
    draw(scene) {
      scene.updateMatrixWorld();
      scene.traverse(o => {
        if (!o.isMesh) return;
        keep(o.geometry, size(o.geometry));
        keep(o.material, 0);
        if (o.isBatchedMesh) {
          tex(o._matricesTexture);
          tex(o._indirectTexture);
        }
        if (o.isSkinnedMesh) {
          if (!o.skeleton.boneTexture) o.skeleton.computeBoneTexture();
          tex(o.skeleton.boneTexture);
        }
      });
    },
    count() {
      const n = { bytes: 0, shapes: 0, materials: 0, textures: 0 };
      for (const [o, b] of held) {
        n.bytes += b;
        n[o.isMaterial ? 'materials' : o.isTexture ? 'textures' : 'shapes']++;
      }
      return n;
    },
    has: o => held.has(o),
  };
}
test('ten round trips between levels leave nothing behind in graphics memory', () => {
  const g = setup(),
    c = card(),
    trip = () => {
      for (const l of ['l5', 'l1', 'town']) {
        g.enter(l);
        c.draw(g.scene);
      }
    };
  for (let i = 0; i < 3; i++) trip();
  const a = c.count();
  for (let i = 0; i < 10; i++) trip();
  const b = c.count();
  console.log('before', JSON.stringify(a), 'after ten more trips', JSON.stringify(b));
  for (const k in a) assert.ok(b[k] <= a[k] * 1.05, `${k}: ${a[k]} before, ${b[k]} after`);
});
test('a figure releases all that is its own, once, and nothing that another still uses', () => {
  const g = setup(),
    c = card(),
    h = g.hero,
    foe = m => g.spawnFoe({ m, x: h.x + 2, z: h.z });
  const a = foe('skelguard'),
    b = foe('skelguard'),
    q = foe('cube');
  assert.equal(a.rig.mesh.geometry, b.rig.mesh.geometry);
  c.draw(g.scene);
  const own = r => [r.mesh.skeleton.boneTexture, ...(r.jelly ? [r.jelly.geometry, r.jelly.material] : [])],
    A = own(a.rig),
    Q = own(q.rig),
    n = a.rig.mesh.geometry.userData.users;
  assert.equal(Q.length, 3);
  a.dispose();
  a.dispose();
  q.dispose();
  for (const o of [...A, ...Q]) assert.ok(!c.has(o));
  assert.equal(b.rig.mesh.geometry.userData.users, n - 1);
  for (const o of [b.rig.mesh.geometry, b.rig.mat, ...own(b.rig)]) assert.ok(c.has(o));
});
test('mirror images release their own materials, and leave the figure as it is', () => {
  const g = setup(),
    c = card(),
    h = g.hero;
  h.buff('mirror', 90, { n: 3 });
  g.poseActor(h, 0.05);
  c.draw(g.scene);
  const L = h.img.map(m => m.children[0].material);
  assert.equal(L.length, 3);
  for (const m of L) assert.ok(c.has(m));
  h.buffs.mirror.n = 1;
  g.poseActor(h, 0.05);
  assert.deepEqual(
    L.map(m => c.has(m)),
    [true, false, false],
  );
  h.rebuild();
  g.poseActor(h, 0.05);
  assert.equal(h.img.length, 1);
  assert.equal(h.img[0].children[0].skeleton, h.rig.mesh.skeleton);
  h.unbuff('mirror');
  g.poseActor(h, 0.05);
  assert.equal(h.img, null);
  assert.ok(!c.has(L[0]));
  c.draw(g.scene);
  assert.ok(c.has(h.rig.mat) && c.has(h.rig.mesh.geometry));
});
test('a figure with a borrowed material gives everything back but the material', () => {
  const g = setup(),
    c = card(),
    r = g.spawnFoe({ m: 'ogre', x: 5, z: 5 }).rig,
    own = r.mat,
    m = own.clone();
  c.draw(g.scene);
  r.lend(m);
  assert.ok(!c.has(own));
  c.draw(g.scene);
  const {
    geometry,
    skeleton: { boneTexture },
  } = r.mesh;
  r.dispose();
  assert.ok(!c.has(geometry) && !c.has(boneTexture));
  assert.ok(c.has(m));
});
test('spells use the same materials again, and never one that is still in use', () => {
  const g = setup();
  g.enter('l1');
  const F = g.fx,
    h = g.hero,
    seen = new Set(),
    look = () => {
      const L = [];
      for (const t of F.temp)
        t.obj.traverse(o => {
          if (o.isMesh && !o.isInstancedMesh) L.push(o.material);
        });
      assert.equal(new Set(L).size, L.length);
      for (const m of L) seen.add(m);
      return L.length;
    };
  const cast = () => {
      F.sigil(h.x, h.z, 1, '#6fa8ff');
      F.sigil(h.x, h.z, 3, '#ffe9b0', 1, 1);
      F.fan(h.x, h.z, 0, 3, 0.5, '#ffffff');
      F.fireball(h.x, 1, h.z, 2);
      F.bolt(new THREE.Vector3(h.x, 1, h.z), new THREE.Vector3(h.x + 5, 1, h.z));
      F.webZone(h.x, h.z, 2, 1);
      F.grease(h.x, h.z, 2, 1);
      F.embers(h.x, h.z, 1, '#ff8a30', 1);
      const n = look();
      F.update(0.1, 0.1, { flames: [], T: {}, sees: () => false }, { x: 0, z: 0 });
      return n;
    },
    end = () => {
      for (let i = 0; i < 40; i++) F.update(0.1, 0.1, { flames: [], T: {}, sees: () => false }, { x: 0, z: 0 });
      assert.equal(F.temp.length, 0);
    };
  F.clear();
  cast();
  end();
  const n = cast(),
    first = seen.size;
  assert.ok(n > 12);
  for (let i = 0; i < 10; i++) {
    if (i % 2) end();
    else F.clear();
    cast();
  }
  assert.equal(seen.size, first);
  F.clear();
  const a = F.sigil(0, 0, 1, '#ff0000', 1, 2),
    u = a.obj.material.uniforms;
  assert.equal(u.k.value, 2);
  assert.equal(u.t.value, 0);
  assert.ok(u.c.value.r > 1 && u.c.value.b === 0);
  const w = F.webZone(0, 0, 2, 1),
    f = w.obj.children[0].material;
  assert.equal(w.obj.material.uniforms.t, f.uniforms.t);
  assert.equal(f.uniforms.reach.value.length, 64);
});

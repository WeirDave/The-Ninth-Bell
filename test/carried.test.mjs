// The pictures and the shapes of everything that comes from the pixel version: each has one, and it is sound.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './sim/load.mjs';
import { GEAR } from '../pixel/rules.js';
import { PAIRS } from '../pixel/classes.js';
import { lookOf } from '../src/looks.js';
const { THREE, itemIcon, charSpec, Rig, I, PX } = await load({ shapes: true });
const NEW = Object.keys(I.BASES).filter(b => I.BASES[b].rare),
  sound = (g, why) => {
    assert.ok(g.attributes.position.count > 20, why + ' is empty');
    for (const k of ['position', 'normal', 'color']) assert.ok(g.attributes[k].array.every(Number.isFinite), `${why}: ${k}`);
  };

test('every find and every new weapon has a picture, and those with a name of their own do not share one by mistake', () => {
  const G = THREE.WebGLRenderer.prototype,
    was = G.render;
  let n = 0;
  G.setClearColor = () => {};
  G.render = function (scene) {
    scene.traverse(o => o.isMesh && sound(o.geometry, 'a picture'));
    n++;
    this.domElement.toDataURL = () => `picture ${n}`;
  };
  try {
    for (const k in GEAR) assert.match(itemIcon(PX.itemOf(k)), /^picture/, k);
    for (const b of NEW) assert.match(itemIcon(I.mk(b)), /^picture/, b);
    assert.notEqual(itemIcon(PX.itemOf('cloak')), itemIcon(PX.itemOf('soot')));
    assert.equal(itemIcon(PX.itemOf('sword+1')), itemIcon(PX.itemOf('sword+2')));
  } finally {
    G.render = was;
    delete G.setClearColor;
  }
});
test('everything can be held or worn', () => {
  const who = equip => new Rig(charSpec({ name: 'Ada', cls: 'ranger', race: 'human', sex: 'f', look: {}, equip })),
    size = r => r.mesh.geometry.index.count;
  const bare = size(who({}));
  for (const b of NEW) {
    const r = who({ main: I.mk(b) });
    sound(r.mesh.geometry, b);
    assert.ok(size(r) > bare, `${b} cannot be seen`);
  }
  for (const k of ['hood', 'circlet', 'helm', 'parry', 'lowgate', 'greaves', 'lantern', 'soot']) {
    const i = PX.itemOf(k);
    sound(who({ main: I.mk('spear'), [I.BASES[i.base].slot]: i }).mesh.geometry, k);
  }
  assert.ok(size(who({ off: PX.itemOf('parry') })) > bare, 'the knife in the left hand');
});

test('no pair of classes looks like another, or like one of its halves', () => {
  const plain = cls => {
    const look = lookOf(cls, 'human', 'f', {}),
      q = charSpec({ name: 'Ada', cls, race: 'human', sex: 'f', look, equip: {} });
    return JSON.stringify(['garb', 'cloth', 'cloak', 'hood', 'circlet', 'kerchief', 'bare'].map(k => q[k] ?? null));
  };
  const all = [...['fighter', 'paladin', 'ranger', 'cleric', 'thief', 'mage'], ...PAIRS];
  assert.equal(new Set(all.map(plain)).size, all.length);
  // What is worn on the head takes the place of the guise.
  const q = charSpec({ name: 'Ada', cls: 'thief+mage', race: 'elf', sex: 'f', look: {}, equip: { helm: I.mk('circlet') } });
  assert.ok(q.circlet && !q.hood && !q.bare);
});

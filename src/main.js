// Entry point: title and character-creation scenes, options, and the animation loop.
import * as THREE from 'three';
import { UI } from './ui.js';
import { Game } from './game.js';
import { Builder, Rig, charSpec, mat, box, cyl } from './models.js';
import { bellShape } from './props.js';
import { propMaterial, U } from './gfx.js';
import { initAudio, setVol, music } from './audio.js';
import { BASES, mk } from './items.js';
const ui = new UI(), g = new Game(ui); if (location.hostname === 'localhost') window.G = g;
g.opt.auto = { fight: false, hurt: false, done: false, danger: false }; g.opt.autoV = 2;
try {
  const o = JSON.parse(localStorage.getItem('ninthbell.opt'));
  if (o) { setVol(o.vol || {}); delete o.vol; delete o.quality; if (o.autoV !== 2) delete o.auto; Object.assign(g.opt, o); }
} catch { /* defaults */ }
g.setQuality(g.opt.gfx); g.ui.applyOpt(); g.ui.speaker();
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => initAudio(), { capture: true }); music('title');

// ---- title: the bell, slowly turning over in the dark ----
const T = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(30, 1, .1, 60), t: 0, on: true }; T.scene.environment = g.scene.environment;
T.scene.environmentIntensity = .32; T.scene.background = new THREE.Color('#050407'); T.scene.fog = new THREE.Fog('#050407', 9, 22);
{
  const b = new Builder(); bellShape((ge, m, c, mr) => b.add(ge, m, c, mr), mat(0, -1.5, 0), '#7a5a30', [1, .4, 0, 0]);
  T.bell = new THREE.Mesh(b.geometry(), propMaterial({ vis: false })); T.bell.castShadow = T.bell.receiveShadow = true; T.piv = new THREE.Group();
  T.piv.position.set(1.75, 1.35, 0); T.piv.add(T.bell); const r = new Builder();
  r.add(cyl(1, 1, 8), mat(0, -3.0, 0, 0, 0, 0, .025, 3.6, .025), '#8a7a5a', [0, .9, 0, 2]);
  r.add(cyl(1, 1, 12), mat(0, -1.55, 0, 0, 0, 0, .15, .3, .15), '#4a3a24', [1, .5, 0, 0]); T.rope = new THREE.Mesh(r.geometry(), T.bell.material);
  T.piv.add(T.rope); const w = new Builder(); w.add(box(), mat(1.75, 1.75, 0, 0, 0, 0, 7, .32, .42), '#3a2a1c', [0, .85, 0, 2]);
  T.beam = new THREE.Mesh(w.geometry(), T.bell.material); T.beam.castShadow = true;
  const k = new THREE.SpotLight('#ffab62', 130, 18, .55, .7, 1.7); k.position.set(-2.6, 2.6, 4.2); k.target.position.set(1.7, -.3, 0); k.castShadow = true;
  k.shadow.mapSize.set(1024, 1024); k.shadow.normalBias = .03; const c = new THREE.PointLight('#5f86d8', 26, 14); c.position.set(4.6, 1.2, -2.6);
  const e = new THREE.PointLight('#ff5a1a', 9, 7); e.position.set(1.4, -2.6, .8); T.scene.add(T.piv, T.beam, k, k.target, c, e);
    const n = 260, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = (Math.random() - .5) * 9; const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(p, 3));
    T.dust = new THREE.Points(dg, new THREE.PointsMaterial({
      color: '#ffb878', size: .017, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    T.scene.add(T.dust);
  }
T.stand = new THREE.Group();
{
  const b = new Builder(); b.add(cyl(1, 1.08, 40), mat(0, -.1, 0, 0, 0, 0, .95, .2, .95), '#6d675f', [0, .9, 0, 3]);
  const m = new THREE.Mesh(b.geometry(), T.bell.material); m.receiveShadow = true; T.stand.add(m); T.stand.position.set(1.65, -1.2, 1.2);
  T.stand.visible = false; T.scene.add(T.stand);
}
const pass = g.comp.passes[0]; pass.scene = T.scene; pass.camera = T.cam; g.bloom.strength = .5;
ui.preview = ch => {
  const E = {
    fighter: {
      sword: ['longsword', 'shield'], axe: ['battleaxe', 'shield'], blunt: ['mace', 'shield'], great: ['greatsword'], bow: ['longbow']
    }[ch.spec] || ['longsword', 'shield'],
      paladin: ['longsword', 'shield'], ranger: ['longbow'], cleric: ['mace', 'shield'], thief: ['shortsword'], mage: ['staff']
  }[ch.cls];
  ch.equip = {
    main: mk(E[0]), off: E[1] ? mk(E[1]) : null,
      armor: mk({ fighter: 'scale', paladin: 'scale', ranger: 'studded', cleric: 'scale', thief: 'leather', mage: 'robe' }[ch.cls])
  };
  const sp = charSpec(ch); if (T.rig) T.stand.remove(T.rig.group); T.rig = new Rig(sp); T.rig.mat = T.rig.mesh.material = propMaterial({ vis: false });
  T.stand.add(T.rig.group); T.ps = { guard: false, two: BASES[E[0]].hands === 2 && !BASES[E[0]].range, bow: BASES[E[0]].grp === 'bow' };
};
ui.endTitle = () => { T.on = false; pass.scene = g.scene; pass.camera = g.cam; };
ui.open('title'); ui.lookForNews(); const boot = document.getElementById('boot'), shown = () => requestAnimationFrame(() => setTimeout(() => { boot.hidden = true; }));
g.warm(T.scene, T.cam).finally(shown);
let last = performance.now(); function loop(n) {
  requestAnimationFrame(loop); const dt = Math.min(.05, (n - last) / 1000); last = n;
  if (T.on) {
    T.t += dt; U.uTime.value += dt; g.fx.update(0, dt, { flames: [], T: {}, sees: () => false }, { x: 0, z: 0 }); const cr = ui.panel === 'create';
    T.stand.visible = cr; T.piv.visible = T.beam.visible = !cr; const sw = Math.sin(T.t * .7) * .11; T.piv.rotation.z = sw;
    T.piv.rotation.y = .3 + Math.sin(T.t * .13) * .3; T.rope.rotation.z = -sw * 1.5;
    if (T.rig && cr) { T.rig.group.rotation.y = -.25 + Math.sin(T.t * .5) * .5; T.rig.update(dt, { move: 0, act: null, ...T.ps }); }
    T.dust.rotation.y = T.t * .014; T.dust.position.y = Math.sin(T.t * .1) * .3; T.cam.aspect = innerWidth / innerHeight;
    T.cam.position.set(cr ? 0 : Math.sin(T.t * .09) * .3, cr ? .1 : -.35, cr ? 7.2 : 8.2); T.cam.lookAt(0, cr ? -.25 : -.35, 0); T.cam.updateProjectionMatrix();
    g.grade.uniforms.t.value = T.t % 10; if (!g.held) g.comp.render(); return;
  }
  if (!g.held) { g.tick(dt); g.render(); }
}
requestAnimationFrame(loop);

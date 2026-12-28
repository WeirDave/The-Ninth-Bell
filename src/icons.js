// Small offscreen renders of real models, used for item icons and portraits.
import * as THREE from 'three';
import { Builder, Rig, charSpec, mat, weaponParts, loft, box, sph, cyl, torus } from './models.js';
import { propMaterial, makeEnv } from './gfx.js';
import { BASES, POTIONS } from './items.js';
import { MONSTERS } from './data.js';
let R, env; const cache = new Map();
function rr() {
  if (!R) {
    R = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); R.toneMapping = THREE.ACESFilmicToneMapping;
    R.toneMappingExposure = 1.25; env = makeEnv(R);
    // Without this one the pictures that are not made yet would stay empty. The next one asks for a new one.
    R.domElement.addEventListener?.('webglcontextlost', () => { R = null; });
  }
  return R;
}
function shot(obj, cam, w, h, warm = 1) {
  const r = rr(), s = new THREE.Scene(); s.environment = env; s.environmentIntensity = .75; s.add(obj);
  const k = new THREE.DirectionalLight('#ffd9a8', 3.2 * warm); k.position.set(-2, 3, 4); const b = new THREE.DirectionalLight('#7f9fd8', 2.2);
  b.position.set(3, 2, -3); s.add(k, b, new THREE.AmbientLight('#8a90a8', .5)); r.setSize(w, h, false); r.setClearColor(0, 0); r.render(s, cam);
  return r.domElement.toDataURL();
}
function itemParts(b, it) {
  const B = BASES[it.base], gold = '#c89a44', G = [1, .25, 0, 0], L = [0, .65, 0, 0], T = B.t;
  if (T === 'weapon') {
    if (it.base === 'dart') for (const a of [-.25, 0, .25]) weaponParts(b, 'dart', mat(a * .5, 0, 0, 0, 0, a), 0, { plus: it.plus, glow: it.glow }); else weaponParts(b,
        it.base, mat(0, 0, 0, 0, B.range ? Math.PI / 2 : it.base.includes('axe') || it.base === 'halberd' ? Math.PI / 2 : .25, 0), 0,
        { plus: it.plus, glow: it.glow });
  }
  else if (T === 'potion') {
    const c = POTIONS[it.sub].color;
    b.add(loft([[0, .2, .2], [.1, .3, .3], [.3, .28, .28], [.42, .11, .11], [.6, .095, .095], [.63, .13, .13]], 20), mat(), c, [0, .1, .45, 0]);
    b.add(cyl(1, 1, 10), mat(0, .68, 0, 0, 0, 0, .085, .13, .085), '#7a5530', [0, .9, 0, 0]);
  }
  else if (T === 'scroll' || ['letter'].includes(it.look)) {
    b.add(cyl(1, 1, 16), mat(0, 0, 0, 0, 0, .8, .12, .9, .12), '#cbb888', [0, .85, 0, 4]);
    b.add(cyl(1, 1, 16), mat(0, 0, 0, 0, 0, .8, .128, .13, .128), '#7a2620', [0, .6, 0, 0]);
  }
  else if (T === 'armor') {
    const c = B.robe ? (it.key ? '#28386a' : '#4a4238') : B.metal ? '#aab0ba' : it.base === 'studded' ? '#3a2a20' : '#6b4629', m = B.robe ? [0, .95, 0, 4]
        : [B.metal ? 1 : 0, B.metal ? .36 : .6, 0, ['chain', 'ring', 'scale'].includes(it.base) ? 1 : 0];
    b.add(loft([[B.robe ? -.55 : -.32, .28, .2], [0, .21, .15], [.2, .25, .17], [.4, .26, .16], [.52, .14, .11], [.56, .09, .09]], 20, false), mat(), c, m);
    for (const s of [-1, 1]) b.add(B.robe ? loft([[-.3, .1, .1, s * .38], [.42, .075, .08, s * .25], [.48, .03, .04, s * .2]], 12) : sph(14, 9), B.robe ? mat()
        : mat(s * .29, .42, 0, 0, 0, s * -.4, .13, .085, .14), c, m);
    if (B.ac <= 3) b.add(box(), mat(0, .2, .17, 0, 0, 0, .02, .4, .03), gold, G);
  }
  else if (T === 'shield') {
    const pts = B.kite;
    b.add(loft(pts ? [[-.5, .01, .02], [-.2, .24, .05], [.15, .33, .06], [.36, .31, .05], [.4, .28, .02]] : [[-.32, .05, .03], [-.2, .26, .05], [0, .34, .07], [.2, .26, .05], [.32, .05, .03]], 24),
        mat(), it.plus ? '#2f4668' : '#6a332a', [.15, .5, 0, 2]);
    b.add(sph(12, 8), mat(0, .03, .07, 0, 0, 0, .08, .08, .06), it.plus ? gold : '#b0b4bc', G);
  }
  else if (T === 'helm') {
    b.add(loft([[-.1, .26, .3], [.1, .27, .31], [.28, .2, .24], [.38, .05, .06]], 20, false), mat(), B.metal ? '#aab0ba' : '#5b3d26', B.metal ? [1, .33, 0, 0]
        : L);
    if (B.metal) b.add(box(), mat(0, -.08, .31, 0, 0, 0, .05, .3, .03), '#aab0ba', [1, .33, 0, 0]);
    if (it.base === 'greathelm') {
      b.add(loft([[-.42, .22, .26], [-.1, .27, .31]], 20, false), mat(), '#aab0ba', [1, .33, 0, 0]);
      b.add(box(), mat(0, .03, .305, 0, 0, 0, .36, .035, .05), '#050505', L);
    }
  }
  else if (T === 'ring' || it.look === 'ring') {
    b.add(torus(.13), mat(0, 0, 0, .5, .4, 0, .3), it.look ? '#d8b04a' : '#c8a860', G);
    if (!it.look) b.add(sph(6, 4), mat(0, .3, .1, 0, 0, 0, .11), {
      firering: '#ff6a2a', freering: '#e8e8d8', wizring: '#7a8aff', regen: '#4aa85a'
    }[it.key] || '#6ab0d8', [.1, .08, .6, 0]);
  }
  else if (T === 'amulet') {
    b.add(torus(.04), mat(0, .16, 0, 0, 0, 0, .3), gold, G);
    b.add(sph(10, 7), mat(0, -.22, 0, 0, 0, 0, .13, .17, .08), { saintbone: '#d8caa4', wispearl: '#dfe6f0' }[it.key] || '#8a2a3a', [.1, .15, .3, 0]);
  }
  else if (T === 'cloak') {
    b.add(loft([[-.5, .4, .16], [0, .3, .13], [.36, .17, .11], [.44, .08, .08]], 20, false, 5.4, .45), mat(), it.key === 'cloake' ? '#55654c' : '#33507a',
        [0, .95, 0, 4]);
    b.add(sph(8, 6), mat(0, .38, .12, 0, 0, 0, .05), gold, G);
  }
  else if (T === 'gloves') for (const s of [-1, 1]) {
    b.add(loft([[-.4, .13, .12, s * .2], [-.1, .09, .08, s * .2], [.08, .11, .06, s * .2], [.25, .1, .05, s * .2], [.3, .06, .03, s * .2]], 12), mat(),
        '#6b4629', L);
    b.add(cyl(1, 1, 7), mat(s * .08, .08, .04, 0, 0, s * .6, .03, .2, .03), '#6b4629', L);
  }
  else if (T === 'boots') for (const s of [-1, 1]) {
    b.add(loft([[-.3, .1, .11, s * .17], [.1, .1, .11, s * .17], [.38, .13, .14, s * .17]], 12), mat(0, 0, 0, 0, -.5, 0), '#5b3d26', L);
    b.add(sph(10, 7), mat(s * .17, -.3, .1, 0, -.5, 0, .1, .08, .22), '#5b3d26', L);
  }
  else if (T === 'belt') { b.add(loft([[-.07, .4, .2], [.07, .4, .2]], 26, false), mat(0, 0, 0, .5, 0, 0), '#6b4629', L); b.add(box(), mat(0, -.09, .19, .5, 0, 0, .2, .19, .04), gold, G); }
  else if (T === 'gem') b.add(sph(6, 4), mat(0, 0, 0, .3, .3, .2, .3), {
    Garnet: '#a02038', Jet: '#1a1a20', Amber: '#d88a2a', Moonstone: '#b8c8e0', Bloodstone: '#2c5a3c'
  }[it.name] || '#7a6a70', [.1, .06, .25, 0]);
  else if (it.look === 'key') {
    b.add(torus(.18), mat(0, .28, 0, 0, 0, 0, .15), '#4a4a52', [.9, .4, 0, 0]);
    b.add(cyl(1, 1, 8), mat(0, -.1, 0, 0, 0, 0, .035, .6, .035), '#4a4a52', [.9, .4, 0, 0]);
    for (const y of [-.36, -.25]) b.add(box(), mat(.09, y, 0, 0, 0, 0, .15, .06, .04), '#4a4a52', [.9, .4, 0, 0]);
  }
  else if (it.look === 'book') { b.add(box(), mat(0, 0, 0, .2, -.5, 0, .5, .66, .14), '#5a2a22', L); b.add(box(), mat(.02, 0, 0, .2, -.5, 0, .49, .61, .1), '#d8c89a', L); }
  else if (it.look === 'spoon') {
    b.add(cyl(1, 1.3, 8), mat(0, -.12, 0, 0, 0, -.6, .03, .62, .03), '#c4c8d0', [.9, .35, 0, 0]);
    b.add(sph(12, 8), mat(.24, .24, 0, 0, 0, -.6, .12, .17, .045), '#c4c8d0', [.9, .35, 0, 0]);
  }
  else if (it.look === 'shoe') {
    b.add(loft([[-.1, .11, .12], [.15, .13, .14]], 14, false), mat(0, 0, -.1, 0, -.9, 0), '#7a5538', L);
    b.add(sph(12, 8), mat(.08, -.13, .05, 0, .7, 0, .13, .1, .28), '#7a5538', L);
  }
  else b.add(new THREE.IcosahedronGeometry(1, 0), mat(0, 0, 0, .4, .4, 0, .3, .2, .24), '#6a86ac', [.9, .3, .35, 0]);
}
export function itemIcon(it) {
  const key = [it.base, it.plus > 0, it.key, it.sub, it.look, it.glow, it.name === undefined ? '' : BASES[it.base].t === 'gem' ? it.name : ''].join('|'); if (cache.has(key)) return cache.get(key);
  const b = new Builder(); itemParts(b, it); const g = b.geometry(), m = propMaterial({ vis: false }), o = new THREE.Mesh(g, m); g.computeBoundingBox();
  const c = g.boundingBox.getCenter(new THREE.Vector3()), s = g.boundingBox.getSize(new THREE.Vector3()), T = BASES[it.base].t; o.position.sub(c);
  const h = new THREE.Group(); h.add(o); if (T === 'weapon' && it.base !== 'sling') h.rotation.z = -.75; else h.rotation.y = -.35;
  const e = Math.max(s.x, s.y, T === 'weapon' ? 0 : .3) * .5 * (T === 'weapon' ? .86 : 1.18); const cam = new THREE.OrthographicCamera(-e, e, e, -e, -10, 10);
  cam.position.set(0, .6, 3); cam.lookAt(0, 0, 0); const u = shot(h, cam, 96, 96); g.dispose(); m.dispose(); cache.set(key, u); return u;
}
let PM = null;
/** A small picture of a creature, for the order of a turn-based fight. */
export function foeFace(mk) {
  const key = 'F' + mk; if (cache.has(key)) return cache.get(key); const M = MONSTERS[mk].model, r = new Rig(M.kind === 'zombie' ? { ...M, v: 1 } : M);
  r.mat.dispose(); r.mat = r.mesh.material = PM ||= propMaterial({ vis: false }); r.update(.016, { move: 0, act: null, guard: true }); r.group.rotation.y = .45;
  r.group.updateMatrixWorld(true);
  const H = r.height, low = ['quad', 'spider', 'cube', 'mimic'].includes(M.kind), cam = new THREE.PerspectiveCamera(20, 1, .1, 60), y = H * (low ? .42 : .79),
      D = H * (low ? 4.4 : 1.35);
  cam.position.set(0, y + H * (low ? .5 : .05), D); cam.lookAt(0, y, 0); const u = shot(r.group, cam, 112, 112, 2); r.mesh.geometry.dispose();
  cache.set(key, u); return u;
}
export function portrait(ch, full = false) {
  const spec = charSpec(ch), key = 'P' + full + JSON.stringify(spec); if (cache.has(key)) return cache.get(key);
  const r = new Rig(spec); r.mat.dispose(); r.mat = r.mesh.material = PM ||= propMaterial({ vis: false });
  r.update(.016, {
    move: 0, act: null, guard: full, two: BASES[ch.equip.main?.base]?.hands === 2 && !BASES[ch.equip.main.base].range,
      bow: BASES[ch.equip.main?.base]?.grp === 'bow'
  });
  r.group.rotation.y = full ? .35 : .3; r.group.updateMatrixWorld(true); const H = r.height; let cam;
  if (full) { cam = new THREE.PerspectiveCamera(24, .66, .1, 30); cam.position.set(0, H * .62, H * 2.9); cam.lookAt(0, H * .5, 0); } else {
    cam = new THREE.PerspectiveCamera(20, 1, .1, 20); const y = (1.58 + .1 * ([].concat(spec.headS || 1).at(-1))) * (spec.tall || 1);
    cam.position.set(0, y + .06, 1.45); cam.lookAt(0, y - .03, 0);
  }
  const u = shot(r.group, cam, full ? 330 : 144, full ? 500 : 144, 1.1); r.mesh.geometry.dispose(); cache.set(key, u);
  if (cache.size > 220) cache.delete(cache.keys().next().value); return u;
}

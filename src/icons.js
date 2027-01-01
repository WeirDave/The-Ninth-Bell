// Small offscreen renders of real models, used for item icons and portraits.
import * as THREE from 'three';
import { Builder, Rig, charSpec, mat, weaponParts, loft, box, sph, cyl, torus } from './models.js';
import { propMaterial, makeEnv } from './gfx.js';
import { BASES, POTIONS } from './items.js';
import { MONSTERS } from './data.js';
let R, env;
const cache = new Map();
function rr() {
  if (!R) {
    R = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    R.toneMapping = THREE.ACESFilmicToneMapping;
    R.toneMappingExposure = 1.25;
    env = makeEnv(R);
    // Without this one the pictures that are not made yet would stay empty. The next one asks for a new one.
    R.domElement.addEventListener?.('webglcontextlost', () => {
      R = null;
    });
  }
  return R;
}
function shot(obj, cam, w, h, warm = 1) {
  const r = rr(),
    s = new THREE.Scene();
  s.environment = env;
  s.environmentIntensity = 0.75;
  s.add(obj);
  const k = new THREE.DirectionalLight('#ffd9a8', 3.2 * warm);
  k.position.set(-2, 3, 4);
  const b = new THREE.DirectionalLight('#7f9fd8', 2.2);
  b.position.set(3, 2, -3);
  s.add(k, b, new THREE.AmbientLight('#8a90a8', 0.5));
  r.setSize(w, h, false);
  r.setClearColor(0, 0);
  r.render(s, cam);
  return r.domElement.toDataURL();
}
function itemParts(b, it) {
  const B = BASES[it.base],
    gold = '#c89a44',
    G = [1, 0.25, 0, 0],
    L = [0, 0.65, 0, 0],
    T = B.t;
  if (T === 'weapon') {
    if (it.base === 'dart')
      for (const a of [-0.25, 0, 0.25]) weaponParts(b, 'dart', mat(a * 0.5, 0, 0, 0, 0, a), 0, { plus: it.plus, glow: it.glow });
    else
      weaponParts(
        b,
        it.base,
        // A crossbow is seen from above, and what is thrown or has its points side by side from the front.
        B.grp === 'crossbow'
          ? mat(0, 0, 0, -Math.PI / 2, 0, 0)
          : mat(
              0,
              0,
              0,
              0,
              B.grp === 'thrown'
                ? 0.25
                : B.range || it.base.includes('axe') || ['halberd', 'lucerne', 'whip'].includes(it.base)
                  ? Math.PI / 2
                  : 0.25,
              0,
            ),
        0,
        { plus: it.plus, glow: it.glow },
      );
  } else if (T === 'potion') {
    const c = POTIONS[it.sub].color;
    b.add(
      loft(
        [
          [0, 0.2, 0.2],
          [0.1, 0.3, 0.3],
          [0.3, 0.28, 0.28],
          [0.42, 0.11, 0.11],
          [0.6, 0.095, 0.095],
          [0.63, 0.13, 0.13],
        ],
        20,
      ),
      mat(),
      c,
      [0, 0.1, 0.45, 0],
    );
    b.add(cyl(1, 1, 10), mat(0, 0.68, 0, 0, 0, 0, 0.085, 0.13, 0.085), '#7a5530', [0, 0.9, 0, 0]);
    if (POTIONS[it.sub].shield)
      b.add(
        loft(
          [
            [0.01, 0.01, 0.02],
            [0.12, 0.11, 0.03],
            [0.22, 0.155, 0.03],
            [0.36, 0.155, 0.03],
            [0.37, 0.14, 0.02],
          ],
          16,
        ),
        mat(0.13, 0, 0.29, 0, 0.42),
        POTIONS[it.sub].shield,
        [0, 0.5, 0, 0],
      );
  } else if (T === 'scroll' || ['letter'].includes(it.look)) {
    b.add(cyl(1, 1, 16), mat(0, 0, 0, 0, 0, 0.8, 0.12, 0.9, 0.12), '#cbb888', [0, 0.85, 0, 4]);
    b.add(cyl(1, 1, 16), mat(0, 0, 0, 0, 0, 0.8, 0.128, 0.13, 0.128), '#7a2620', [0, 0.6, 0, 0]);
  } else if (T === 'armor') {
    const c = B.robe ? (it.key ? '#28386a' : '#4a4238') : B.metal ? '#aab0ba' : it.base === 'studded' ? '#3a2a20' : '#6b4629',
      m = B.robe ? [0, 0.95, 0, 4] : [B.metal ? 1 : 0, B.metal ? 0.36 : 0.6, 0, ['chain', 'ring', 'scale'].includes(it.base) ? 1 : 0];
    b.add(
      loft(
        [
          [B.robe ? -0.55 : -0.32, 0.28, 0.2],
          [0, 0.21, 0.15],
          [0.2, 0.25, 0.17],
          [0.4, 0.26, 0.16],
          [0.52, 0.14, 0.11],
          [0.56, 0.09, 0.09],
        ],
        20,
        false,
      ),
      mat(),
      c,
      m,
    );
    for (const s of [-1, 1])
      b.add(
        B.robe
          ? loft(
              [
                [-0.3, 0.1, 0.1, s * 0.38],
                [0.42, 0.075, 0.08, s * 0.25],
                [0.48, 0.03, 0.04, s * 0.2],
              ],
              12,
            )
          : sph(14, 9),
        B.robe ? mat() : mat(s * 0.29, 0.42, 0, 0, 0, s * -0.4, 0.13, 0.085, 0.14),
        c,
        m,
      );
    if (B.ac <= 3) b.add(box(), mat(0, 0.2, 0.17, 0, 0, 0, 0.02, 0.4, 0.03), gold, G);
  } else if (B.knife) weaponParts(b, 'dagger', mat(0, 0, 0, 0, 0.25, -0.75), 0, { plus: 1 });
  else if (T === 'lantern') {
    const I = ['#5a5248', [0.9, 0.45, 0, 0]];
    b.add(cyl(1, 1, 12), mat(0, -0.3, 0, 0, 0, 0, 0.22, 0.07, 0.22), ...I);
    b.add(cyl(0.45, 1, 12), mat(0, 0.27, 0, 0, 0, 0, 0.22, 0.14, 0.22), ...I);
    for (let i = 0; i < 4; i++)
      b.add(box(), mat(Math.cos(i * 1.57 + 0.6) * 0.18, 0, Math.sin(i * 1.57 + 0.6) * 0.18, 0, 0, 0, 0.03, 0.55, 0.03), ...I);
    b.add(sph(12, 8), mat(0, -0.03, 0, 0, 0, 0, 0.12, 0.19, 0.12), '#ffc870', [0, 0.3, 1.8, 0]);
    b.add(torus(0.12), mat(0, 0.42, 0, 0, 0, 0, 0.1), ...I);
  } else if (T === 'legs')
    for (const s of [-1, 1]) {
      const c = B.metal ? '#aab0ba' : '#5b4a34',
        q = B.metal ? [1, 0.33, 0, 0] : [0, 0.9, 0, 4];
      b.add(
        loft(
          B.metal
            ? [
                [-0.42, 0.1, 0.11, s * 0.17],
                [-0.1, 0.13, 0.14, s * 0.17],
                [0.22, 0.115, 0.13, s * 0.17],
                [0.4, 0.15, 0.16, s * 0.17],
              ]
            : [
                [-0.5, 0.09, 0.1, s * 0.16],
                [0, 0.12, 0.13, s * 0.14],
                [0.34, 0.15, 0.15, s * 0.11],
                [0.5, 0.15, 0.15, s * 0.1],
              ],
          14,
        ),
        mat(),
        c,
        q,
      );
      if (B.metal) b.add(sph(10, 7), mat(s * 0.17, 0.36, 0.1, 0, 0, 0, 0.1, 0.1, 0.08), gold, G);
    }
  else if (T === 'shield') {
    const pts = B.kite;
    b.add(
      loft(
        pts
          ? [
              [-0.5, 0.01, 0.02],
              [-0.2, 0.24, 0.05],
              [0.15, 0.33, 0.06],
              [0.36, 0.31, 0.05],
              [0.4, 0.28, 0.02],
            ]
          : [
              [-0.32, 0.05, 0.03],
              [-0.2, 0.26, 0.05],
              [0, 0.34, 0.07],
              [0.2, 0.26, 0.05],
              [0.32, 0.05, 0.03],
            ],
        24,
      ),
      mat(),
      it.plus ? '#2f4668' : '#6a332a',
      [0.15, 0.5, 0, 2],
    );
    b.add(sph(12, 8), mat(0, 0.03, 0.07, 0, 0, 0, 0.08, 0.08, 0.06), it.plus ? gold : '#b0b4bc', G);
  } else if (it.base === 'circlet') {
    b.add(torus(0.05), mat(0, 0, 0, 1.25, 0, 0, 0.36), gold, G);
    b.add(sph(8, 6), mat(0, -0.06, 0.36, 0, 0, 0, 0.07, 0.1, 0.05), '#8ab0ff', [0.1, 0.1, 0.6, 0]);
  } else if (it.base === 'hood') {
    b.add(
      loft(
        [
          [-0.42, 0.42, 0.26],
          [-0.2, 0.25, 0.22],
          [0.1, 0.27, 0.29],
          [0.32, 0.17, 0.2, 0, -0.06],
          [0.44, 0.03, 0.04, 0, -0.16],
        ],
        20,
        false,
      ),
      mat(),
      '#38442c',
      [0, 0.95, 0, 4],
    );
    b.add(sph(14, 10), mat(0, 0.02, 0.13, 0, 0, 0, 0.18, 0.22, 0.18), '#0c0a0a', L);
  } else if (T === 'helm') {
    b.add(
      loft(
        [
          [-0.1, 0.26, 0.3],
          [0.1, 0.27, 0.31],
          [0.28, 0.2, 0.24],
          [0.38, 0.05, 0.06],
        ],
        20,
        false,
      ),
      mat(),
      B.metal ? '#aab0ba' : '#5b3d26',
      B.metal ? [1, 0.33, 0, 0] : L,
    );
    if (B.metal) b.add(box(), mat(0, -0.08, 0.31, 0, 0, 0, 0.05, 0.3, 0.03), '#aab0ba', [1, 0.33, 0, 0]);
    if (it.base === 'greathelm') {
      b.add(
        loft(
          [
            [-0.42, 0.22, 0.26],
            [-0.1, 0.27, 0.31],
          ],
          20,
          false,
        ),
        mat(),
        '#aab0ba',
        [1, 0.33, 0, 0],
      );
      b.add(box(), mat(0, 0.03, 0.305, 0, 0, 0, 0.36, 0.035, 0.05), '#050505', L);
    }
  } else if (T === 'ring' || it.look === 'ring') {
    b.add(torus(0.13), mat(0, 0, 0, 0.5, 0.4, 0, 0.3), it.look ? '#d8b04a' : '#c8a860', G);
    if (!it.look)
      b.add(
        sph(6, 4),
        mat(0, 0.3, 0.1, 0, 0, 0, 0.11),
        {
          firering: '#ff6a2a',
          freering: '#e8e8d8',
          wizring: '#7a8aff',
          regen: '#4aa85a',
          ring: '#4aa85a',
          steady: '#e8b040',
          voices: '#c080ff',
        }[it.key || it.pix] || '#6ab0d8',
        [0.1, 0.08, 0.6, 0],
      );
  } else if (T === 'amulet') {
    b.add(torus(0.04), mat(0, 0.16, 0, 0, 0, 0, 0.3), gold, G);
    b.add(
      sph(10, 7),
      mat(0, -0.22, 0, 0, 0, 0, 0.13, 0.17, 0.08),
      { saintbone: '#d8caa4', wispearl: '#dfe6f0', pilgrim: '#6ad4a0', beads: '#e04a42' }[it.key || it.pix] || '#8a2a3a',
      [0.1, 0.15, 0.3, 0],
    );
  } else if (T === 'cloak') {
    b.add(
      loft(
        [
          [-0.5, 0.4, 0.16],
          [0, 0.3, 0.13],
          [0.36, 0.17, 0.11],
          [0.44, 0.08, 0.08],
        ],
        20,
        false,
        5.4,
        0.45,
      ),
      mat(),
      { cloake: '#55654c', cloak: '#46265a', soot: '#3a3444' }[it.key || it.pix] || '#33507a',
      [0, 0.95, 0, 4],
    );
    b.add(sph(8, 6), mat(0, 0.38, 0.12, 0, 0, 0, 0.05), gold, G);
  } else if (T === 'gloves')
    for (const s of [-1, 1]) {
      b.add(
        loft(
          [
            [-0.4, 0.13, 0.12, s * 0.2],
            [-0.1, 0.09, 0.08, s * 0.2],
            [0.08, 0.11, 0.06, s * 0.2],
            [0.25, 0.1, 0.05, s * 0.2],
            [0.3, 0.06, 0.03, s * 0.2],
          ],
          12,
        ),
        mat(),
        '#6b4629',
        L,
      );
      b.add(cyl(1, 1, 7), mat(s * 0.08, 0.08, 0.04, 0, 0, s * 0.6, 0.03, 0.2, 0.03), '#6b4629', L);
    }
  else if (T === 'boots')
    for (const s of [-1, 1]) {
      b.add(
        loft(
          [
            [-0.3, 0.1, 0.11, s * 0.17],
            [0.1, 0.1, 0.11, s * 0.17],
            [0.38, 0.13, 0.14, s * 0.17],
          ],
          12,
        ),
        mat(0, 0, 0, 0, -0.5, 0),
        '#5b3d26',
        L,
      );
      b.add(sph(10, 7), mat(s * 0.17, -0.3, 0.1, 0, -0.5, 0, 0.1, 0.08, 0.22), '#5b3d26', L);
    }
  else if (T === 'belt') {
    b.add(
      loft(
        [
          [-0.07, 0.4, 0.2],
          [0.07, 0.4, 0.2],
        ],
        26,
        false,
      ),
      mat(0, 0, 0, 0.5, 0, 0),
      '#6b4629',
      L,
    );
    b.add(box(), mat(0, -0.09, 0.19, 0.5, 0, 0, 0.2, 0.19, 0.04), gold, G);
  } else if (T === 'gem')
    b.add(
      sph(6, 4),
      mat(0, 0, 0, 0.3, 0.3, 0.2, 0.3),
      {
        Garnet: '#a02038',
        Jet: '#1a1a20',
        Amber: '#d88a2a',
        Moonstone: '#b8c8e0',
        Bloodstone: '#2c5a3c',
      }[it.name] || '#7a6a70',
      [0.1, 0.06, 0.25, 0],
    );
  else if (it.look === 'key') {
    b.add(torus(0.18), mat(0, 0.28, 0, 0, 0, 0, 0.15), '#4a4a52', [0.9, 0.4, 0, 0]);
    b.add(cyl(1, 1, 8), mat(0, -0.1, 0, 0, 0, 0, 0.035, 0.6, 0.035), '#4a4a52', [0.9, 0.4, 0, 0]);
    for (const y of [-0.36, -0.25]) b.add(box(), mat(0.09, y, 0, 0, 0, 0, 0.15, 0.06, 0.04), '#4a4a52', [0.9, 0.4, 0, 0]);
  } else if (it.look === 'book') {
    b.add(box(), mat(0, 0, 0, 0.2, -0.5, 0, 0.5, 0.66, 0.14), '#5a2a22', L);
    b.add(box(), mat(0.02, 0, 0, 0.2, -0.5, 0, 0.49, 0.61, 0.1), '#d8c89a', L);
  } else if (it.look === 'spoon') {
    b.add(cyl(1, 1.3, 8), mat(0, -0.12, 0, 0, 0, -0.6, 0.03, 0.62, 0.03), '#c4c8d0', [0.9, 0.35, 0, 0]);
    b.add(sph(12, 8), mat(0.24, 0.24, 0, 0, 0, -0.6, 0.12, 0.17, 0.045), '#c4c8d0', [0.9, 0.35, 0, 0]);
  } else if (it.look === 'shoe') {
    b.add(
      loft(
        [
          [-0.1, 0.11, 0.12],
          [0.15, 0.13, 0.14],
        ],
        14,
        false,
      ),
      mat(0, 0, -0.1, 0, -0.9, 0),
      '#7a5538',
      L,
    );
    b.add(sph(12, 8), mat(0.08, -0.13, 0.05, 0, 0.7, 0, 0.13, 0.1, 0.28), '#7a5538', L);
  } else b.add(new THREE.IcosahedronGeometry(1, 0), mat(0, 0, 0, 0.4, 0.4, 0, 0.3, 0.2, 0.24), '#6a86ac', [0.9, 0.3, 0.35, 0]);
}
let IM = null;
/** The pictures of items share one material, which is never released. three.js drops a shader with its last material, and every new picture would then wait for the same shader again. */
const itemMat = () => (IM ||= propMaterial({ vis: false }));
export function itemIcon(it) {
  const key = [
    it.base,
    it.plus > 0,
    it.key,
    it.pix && it.uniq && it.pix,
    it.sub,
    it.look,
    it.glow,
    it.name === undefined ? '' : BASES[it.base].t === 'gem' ? it.name : '',
  ].join('|');
  if (cache.has(key)) return cache.get(key);
  const b = new Builder();
  itemParts(b, it);
  const g = b.geometry(),
    o = new THREE.Mesh(g, itemMat());
  g.computeBoundingBox();
  const c = g.boundingBox.getCenter(new THREE.Vector3()),
    s = g.boundingBox.getSize(new THREE.Vector3()),
    T = BASES[it.base].t;
  o.position.sub(c);
  const h = new THREE.Group();
  h.add(o);
  if (T === 'weapon' && it.base !== 'sling') h.rotation.z = -0.75;
  else h.rotation.y = -0.35;
  // Of a long pole only the upper half is shown, because its head is what tells it from the others.
  const pole = ['spear', 'trident', 'pike', 'lucerne'].includes(it.base),
    wide = { whip: 1.3, knives: 1.25, crossbow: 1.3, handbow: 1.5 }[it.base] || 1,
    e = Math.max(s.x, s.y, T === 'weapon' ? 0 : 0.3) * 0.5 * (T === 'weapon' ? 0.86 * wide * (pole ? 0.5 : 1) : 1.18);
  if (pole) o.position.y -= s.y * 0.24;
  const cam = new THREE.OrthographicCamera(-e, e, e, -e, -10, 10);
  cam.position.set(0, 0.6, 3);
  cam.lookAt(0, 0, 0);
  const u = shot(h, cam, 96, 96);
  g.dispose();
  cache.set(key, u);
  return u;
}
let PM = null;
const plain = () => (PM ||= propMaterial({ vis: false }));
/** A small picture of a creature, for the order of a turn-based fight. */
export function foeFace(mk) {
  const key = 'F' + mk;
  if (cache.has(key)) return cache.get(key);
  const M = MONSTERS[mk].model,
    r = new Rig(M.kind === 'zombie' ? { ...M, v: 1 } : M);
  r.lend(plain());
  r.update(0.016, { move: 0, act: null, guard: true });
  r.group.rotation.y = 0.45;
  r.group.updateMatrixWorld(true);
  const H = r.height,
    low = ['quad', 'spider', 'cube', 'mimic'].includes(M.kind),
    cam = new THREE.PerspectiveCamera(20, 1, 0.1, 60),
    y = H * (low ? 0.42 : 0.79),
    D = H * (low ? 4.4 : 1.35);
  cam.position.set(0, y + H * (low ? 0.5 : 0.05), D);
  cam.lookAt(0, y, 0);
  const u = shot(r.group, cam, 112, 112, 2);
  r.dispose();
  cache.set(key, u);
  return u;
}
export function portrait(ch, full = false) {
  const spec = charSpec(ch),
    key = 'P' + full + JSON.stringify(spec);
  if (cache.has(key)) return cache.get(key);
  const r = new Rig(spec);
  r.lend(plain());
  r.update(0.016, {
    move: 0,
    act: null,
    guard: full,
    two: BASES[ch.equip.main?.base]?.hands === 2 && !BASES[ch.equip.main.base].range,
    bow: ['bow', 'crossbow'].includes(BASES[ch.equip.main?.base]?.grp),
  });
  r.group.rotation.y = full ? 0.35 : 0.3;
  r.group.updateMatrixWorld(true);
  const H = r.height;
  let cam;
  if (full) {
    cam = new THREE.PerspectiveCamera(24, 0.66, 0.1, 30);
    cam.position.set(0, H * 0.62, H * 2.9);
    cam.lookAt(0, H * 0.5, 0);
  } else {
    cam = new THREE.PerspectiveCamera(20, 1, 0.1, 20);
    const y = (1.58 + 0.1 * [].concat(spec.headS || 1).at(-1)) * (spec.tall || 1);
    cam.position.set(0, y + 0.06, 1.45);
    cam.lookAt(0, y - 0.03, 0);
  }
  const u = shot(r.group, cam, full ? 330 : 144, full ? 500 : 144, 1.1);
  r.dispose();
  cache.set(key, u);
  if (cache.size > 220) cache.delete(cache.keys().next().value);
  return u;
}

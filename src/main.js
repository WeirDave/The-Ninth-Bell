// Entry point: title and character-creation scenes, options, and the animation loop.
import { Pace, suits, timing } from './graphics.js';
import * as THREE from 'three';
import { UI } from './ui.js';
import { Game } from './game.js';
import { Builder, Rig, charSpec, mat, box, cyl } from './models.js';
import { ninthBell } from './props.js';
import { headstock, bearings, BEAM, DROP, SWING } from './hanger.js';
import { propMaterial, U } from './gfx.js';
import { onWish } from './motion.js';
import { S as sounds, initAudio, setVol, music } from './audio.js';
import { Vista } from './vista.js';
import { BASES, mk } from './items.js';
import { canUse } from './rules.js';
import { suggest, suitOf } from './classes.js';
import { DEEP, backupName, outcome, save } from '../pixel/keep.js';
import { report } from '../pixel/report.js';
import { rescue, rescued, watcher } from '../pixel/rescue.js';
import { startFresh } from '../pixel/fresh.js';
import { folder, wakeFolder } from '../pixel/folder.js';
import { waiting } from '../pixel/journey.js';
import { VERSION_NOW } from '../pixel/versions.js';
import { readPace } from '../pixel/pace.js';
import * as Log from './playlog.js';
const ui = new UI(),
  g = new Game(ui);
if (location.hostname === 'localhost') window.G = g;
g.opt.auto = { fight: false, hurt: false, done: false, danger: false };
g.opt.autoV = 2;
let chosen = false;
try {
  const o = JSON.parse(localStorage.getItem('ninthbell.opt'));
  if (o) {
    setVol(o.vol || {});
    delete o.vol;
    delete o.quality;
    if (o.autoV !== 2) delete o.auto;
    chosen = !!o.gfx;
    Object.assign(g.opt, o);
    g.opt.speed = readPace(g.opt.speed);
  }
} catch {
  /* defaults */
}
g.setQuality(chosen ? g.opt.gfx : 'high');
g.ui.applyOpt();
onWish(() => ui.applyOpt());
g.ui.speaker();
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => initAudio(), { capture: true });
music('title');

// ---- title: the bell, slowly swinging from its beam above Vessen at night, as in the pixel version ----
/** How high the snow of the title is, before it begins again. */
const SNOWFALL = 10;
const T = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(30, 1, 0.1, 60), t: 0, on: true, rung: -99 };
/** Where the bell hangs, across the picture, in halves of its height from the middle at the depth of the bell. */
const BELL_AT = 1.44;
T.scene.environment = g.scene.environment;
T.scene.environmentIntensity = 0.32;
T.dark = new THREE.Color('#050407');
T.scene.background = T.dark;
T.vista = new Vista(g.renderer);
T.scene.add(T.vista.group);
/** The view behind the bell, as large as the window. */
const view = t => T.vista.at(innerWidth * devicePixelRatio, innerHeight * devicePixelRatio, t);
/** What moves aside with the bell, so that it hangs at the right in a window of any shape. */
T.hang = new THREE.Group();
T.scene.fog = new THREE.Fog('#050407', 9, 22);
{
  const b = new Builder(),
    into = q => (ge, m, c, mr) => q.add(ge, m, c, mr);
  // A quarter turn, so that the strap of the headstock goes through the ring from side to side. The number looks towards the camera, which is to the left of it.
  ninthBell(into(b), mat(0, -1.5 - DROP, 0, 0, Math.PI / 2), '#7a5a30', [1, 0.4, 0, 0], -Math.PI / 2 - 0.16);
  headstock(into(b));
  T.bell = new THREE.Mesh(b.geometry(), propMaterial({ vis: false }));
  T.bell.castShadow = T.bell.receiveShadow = true;
  T.piv = new THREE.Group();
  T.piv.position.set(1.75, 1.2, 0);
  T.piv.add(T.bell);
  const r = new Builder();
  r.add(cyl(1, 1, 8), mat(0, -3.0 - DROP, 0, 0, 0, 0, 0.025, 3.6, 0.025), '#8a7a5a', [0, 0.9, 0, 2]);
  r.add(cyl(1, 1, 12), mat(0, -1.55 - DROP, 0, 0, 0, 0, 0.15, 0.3, 0.15), '#4a3a24', [1, 0.5, 0, 0]);
  T.rope = new THREE.Mesh(r.geometry(), T.bell.material);
  T.piv.add(T.rope);
  const w = new Builder();
  // The grain of the wood runs upwards, and so the beam is made standing and then laid down.
  w.add(box(), mat(-(BEAM.up + BEAM.h / 2), 0, 0, 0, 0, 0, BEAM.h, 24, BEAM.d), '#3a2a1c', [0, 0.85, 0, 2]);
  const i = new Builder();
  bearings(into(i));
  T.beam = new THREE.Group();
  T.beam.add(new THREE.Mesh(w.geometry(), T.bell.material), new THREE.Mesh(i.geometry(), T.bell.material));
  T.beam.children[0].rotation.z = -Math.PI / 2;
  for (const m of T.beam.children) m.castShadow = m.receiveShadow = true;
  T.beam.position.copy(T.piv.position);
  const k = new THREE.SpotLight('#ffc592', 125, 18, 0.55, 0.7, 1.7);
  k.position.set(-2.6, 2.6, 4.2);
  k.target.position.set(1.7, -0.3, 0);
  k.castShadow = true;
  k.shadow.mapSize.set(1024, 1024);
  k.shadow.normalBias = 0.03;
  // The moon stands behind the bell and draws its edge.
  const c = new THREE.PointLight('#86a6ee', 34, 14);
  c.position.set(4.4, 1.4, -2.4);
  const e = new THREE.PointLight('#ff8a48', 6, 7);
  e.position.set(1.4, -2.6, 0.8);
  T.hang.add(T.piv, T.beam, k, k.target, c, e);
  T.scene.add(T.hang);
  const n = 260,
    p = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) p[i] = (Math.random() - 0.5) * 9;
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(p, 3));
  T.dust = new THREE.Points(
    dg,
    new THREE.PointsMaterial({
      color: '#ffb878',
      size: 0.017,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  T.scene.add(T.dust);
  // Snow, which falls without an end: the same flakes twice, one lot above the other.
  const f = new Float32Array(n * 6);
  for (let i = 0; i < n * 3; i++) f[i + n * 3] = (f[i] = (Math.random() - 0.5) * SNOWFALL) + (i % 3 === 1 ? SNOWFALL : 0);
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(f, 3));
  T.snow = new THREE.Points(
    sg,
    new THREE.PointsMaterial({ color: '#dcd8f4', size: 0.034, transparent: true, opacity: 0.7, depthWrite: false }),
  );
  // A point is a square by itself, and on a large screen that shows.
  T.snow.material.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_particle_fragment>',
      'diffuseColor.a*=smoothstep(.5,.1,length(gl_PointCoord-.5));',
    );
  };
  T.snow.frustumCulled = false;
  T.scene.add(T.snow);
}
T.stand = new THREE.Group();
{
  const b = new Builder();
  b.add(cyl(1, 1.08, 40), mat(0, -0.1, 0, 0, 0, 0, 0.95, 0.2, 0.95), '#6d675f', [0, 0.9, 0, 3]);
  const m = new THREE.Mesh(b.geometry(), T.bell.material);
  m.receiveShadow = true;
  T.stand.add(m);
  T.stand.position.set(1.65, -1.2, 1.2);
  T.stand.visible = false;
  T.scene.add(T.stand);
}
const pass = g.comp.passes[0];
pass.scene = T.scene;
pass.camera = T.cam;
g.bloom.strength = 0.5;
ui.preview = ch => {
  const w = suggest(ch).main;
  // Two classes show the weapon that is suggested to them.
  const E = {
    fighter: {
      sword: ['longsword', 'shield'],
      axe: ['battleaxe', 'shield'],
      blunt: ['mace', 'shield'],
      great: ['greatsword'],
      bow: ['longbow'],
    }[ch.spec] || ['longsword', 'shield'],
    paladin: ['longsword', 'shield'],
    ranger: ['longbow'],
    cleric: ['mace', 'shield'],
    thief: ['shortsword'],
    mage: ['staff'],
  }[ch.cls] || [w, canUse(ch, mk('shield')) && BASES[w].hands === 1 && !BASES[w].range && 'shield'];
  ch.equip = {
    main: mk(E[0]),
    off: E[1] ? mk(E[1]) : null,
    armor: mk(suitOf(ch.cls)[0]),
  };
  const sp = charSpec(ch),
    was = T.rig;
  T.rig = new Rig(sp);
  T.rig.lend((T.skin ||= propMaterial({ vis: false })));
  if (was) {
    T.stand.remove(was.group);
    was.dispose();
  } // after the new one is made, in case it has the same shape
  T.stand.add(T.rig.group);
  T.ps = { guard: false, two: BASES[E[0]].hands === 2 && !BASES[E[0]].range, bow: BASES[E[0]].grp === 'bow' };
};
/** A click on the bell of the title rings it. */
ui.ringBell = (x, y) => {
  const p = T.bell.getWorldPosition(new THREE.Vector3()).project(T.cam);
  if (Math.abs(((x / innerWidth) * 2 - 1 - p.x) * (innerWidth / innerHeight)) > 0.55 || y < innerHeight * 0.1 || y > innerHeight * 0.75)
    return;
  T.rung = T.t;
  sounds.toll(0.8);
};
ui.endTitle = () => {
  T.on = false;
  T.vista.free();
  pass.scene = g.scene;
  pass.camera = g.cam;
};
ui.startTitle = () => {
  T.on = true;
  pass.scene = T.scene;
  pass.camera = T.cam;
  g.bloom.strength = 0.5;
  g.grade.uniforms.sat.value = 1;
  g.grade.uniforms.hurt.value = 0;
  music('title');
};

// ---- when the game itself fails ----
/** Set for the page that is loaded next: it goes straight on from the autosave. */
const GO_ON = 'ninthbell.goOn',
  next = v => {
    try {
      const was = sessionStorage.getItem(GO_ON);
      if (v) sessionStorage.setItem(GO_ON, '1');
      else sessionStorage.removeItem(GO_ON);
      return !!was;
    } catch {
      return false;
    }
  };
/** The ways out. The page is always loaded anew, because nothing of what is there can be trusted. */
const waysOut = error => [
  ...(Game.peek(Game.name())
    ? [
        [
          'Load the last autosave',
          () => {
            next(true);
            location.reload();
          },
        ],
      ]
    : []),
  [
    'Reload the game',
    () => {
      location.reload();
    },
  ],
  ...(Game.names().some(Game.raw)
    ? [['Save to a file', async () => outcome(await save(backupName(Game.peek(Game.name())?.name), Game.toFile()))]]
    : []),
  ['Report a problem', () => report(DEEP, () => Game.toFile(), error)],
];
// A game that has failed saves nothing more, or it could spoil the autosave.
ui.crash = error => {
  if (
    !rescue({
      error,
      version: `3D ${VERSION_NOW}`,
      says: 'The game has run into an error and cannot go on by itself. The saved games are still there.',
      L: waysOut(error),
    })
  )
    return;
  g.failed = true;
  g.playing = false;
};
const watch = watcher(ui.crash);
watch.listen();
Log.listen();
g.onLost = () => {
  const saved = g.playing && !g.inFight && g.save();
  g.failed = true;
  g.playing = false;
  const error = 'The browser has lost the graphics (webglcontextlost).';
  rescue({
    title: 'The graphics have stopped',
    error,
    version: `3D ${VERSION_NOW}`,
    L: waysOut(error),
    says: `This can happen when the computer has slept or its graphics driver was restarted. ${saved ? 'The game was saved just now.' : 'The saved games are still there.'} Loading the page again brings the picture back.`,
  });
};
// Some browsers keep the saves of two files on disk apart. Then only the address says that a party was on the way.
const guest = waiting(),
  sent = location.hash === '#party';
if (sent) history.replaceState(null, '', location.href.replace(/#.*$/, ''));
if (sent && guest?.from !== 'pixel')
  ui.trouble = 'The party did not arrive. Save it to a file in the pixel version, and load it here under "Load game"';
folder.told = () => {
  if (!['title', 'folder', 'saves'].includes(ui.panel) || ui.sure) return;
  ui.trouble = ui.said;
  ui.draw();
};
wakeFolder();
ui.open('title');
if (guest?.from === 'pixel') {
  ui.guest = guest;
  ui.open('guests');
}
ui.lookForNews();
startFresh({
  // Not in a fight, which the autosave leaves out, and not over a conversation or a panel.
  ready: () => g.playing && !g.inFight && !g.intro && !g.over && !g.failed && !ui.modal(),
  save: () => {
    if (!g.trySave()) return false;
    next(true);
    return true;
  },
  reload: () => location.reload(),
  told: () => ui.tellNews(),
});
const boot = document.getElementById('boot'),
  shown = () =>
    requestAnimationFrame(() =>
      setTimeout(() => {
        boot.hidden = true;
      }),
    );
/** On a computer that has no setting yet, the title is drawn a few times to see how fast that goes. Reading a point of the picture waits until it is finished. */
function firstChoice() {
  if (chosen) return;
  const gl = g.renderer.getContext(),
    px = new Uint8Array(4);
  try {
    g.setQuality(
      suits(
        timing(() => {
          g.comp.render();
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        }),
      ),
    );
    ui.saveOpt();
  } catch (e) {
    console.error(e);
  }
}
g.warm(T.scene, T.cam)
  .then(() => g.warm(T.vista.scene, T.vista.cam))
  .then(() => view(0))
  .then(firstChoice)
  .finally(() => {
    shown();
    if (next(false) && Game.peek(Game.name())) {
      ui.closeAll(true);
      ui.loading(Game.name());
    }
  });
const pace = new Pace();
let last = performance.now();
function loop(n) {
  if (rescued()) return;
  requestAnimationFrame(loop);
  if (!pace.due(n, g.opt.fps)) return;
  // The error goes on to the browser, which writes it down.
  try {
    draw(n);
    watch.fine();
  } catch (e) {
    watch.failed(e);
    throw e;
  }
}
function draw(n) {
  const dt = Math.min(0.05, (n - last) / 1000);
  Log.look(n - last, g, ui);
  last = n;
  if (T.on) {
    T.t += dt;
    U.uTime.value += dt;
    g.fx.update(0, dt, { flames: [], T: {}, sees: () => false }, { x: 0, z: 0 });
    const cr = ui.panel === 'create';
    T.stand.visible = cr;
    T.piv.visible = T.beam.visible = T.snow.visible = !cr;
    T.dust.visible = cr;
    T.vista.group.visible = !cr;
    const calm = g.still,
      since = T.t - T.rung,
      sw = calm ? 0 : Math.sin(T.t * 0.7) * SWING * 0.6 + 0.1 * Math.sin(since * 2.4) * Math.exp(-since / 2.4),
      tt = calm ? 0 : T.t;
    if (!cr) view(tt);
    T.piv.rotation.z = sw;
    T.rope.rotation.z = -sw * 1.5;
    if (T.rig && cr) {
      T.rig.group.rotation.y = -0.25 + Math.sin(tt * 0.5) * 0.5;
      T.rig.update(dt, { move: 0, act: null, ...T.ps });
    }
    T.dust.rotation.y = tt * 0.014;
    T.dust.position.y = Math.sin(tt * 0.1) * 0.3;
    T.snow.position.set(Math.sin(tt * 0.3) * 0.2, -((tt * 0.35) % SNOWFALL), 0);
    // The middle of the bell is at the same place across the picture as in the pixel version.
    T.hang.position.x = cr ? 0 : BELL_AT * Math.min(innerWidth / innerHeight, 2.2) - T.piv.position.x;
    T.cam.aspect = innerWidth / innerHeight;
    T.cam.position.set(cr ? 0 : Math.sin(tt * 0.09) * 0.3, cr ? 0.1 : -0.35, cr ? 7.2 : 8.2);
    T.cam.lookAt(0, cr ? -0.25 : -0.35, 0);
    T.cam.updateProjectionMatrix();
    g.grade.uniforms.t.value = T.t % 10;
    if (!g.held) g.comp.render();
    return;
  }
  if (!g.held) {
    g.tick(dt);
    g.render();
  }
}
requestAnimationFrame(loop);

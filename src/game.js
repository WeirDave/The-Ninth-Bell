// Game state, levels, input, interaction, treasure, saving and the frame loop.
import { ByKey } from './bykey.js';
import { actionOf } from './keys.js';
import { QUALITY, quality } from './graphics.js';
import { still } from './motion.js';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { rnd, roll, d, d20, clamp, damp, dist, lerp, smooth, renderScale } from './util.js';
import { makeEnv, U } from './gfx.js';
import { generate } from './dungeon.js';
import { World } from './world.js';
import { FX } from './fx.js';
import { Mist } from './mist.js';
import { DEEP, holdOn, pack, plain, unpack } from '../pixel/keep.js';
import { flushFolder, folder, mirror, newerThan, readFolder, settled } from '../pixel/folder.js';
import { isA, isPair, partsOf } from '../pixel/classes.js';
import { outfit, suggest, suitOf, addPoints, LEVEL_POINTS } from './classes.js';
import { Actor, Combat, skillsOf } from './combat.js';
import { LEVELS, SPELLS, cantsFor, DIFF, START_SPELLS, MONSTERS, ORDER } from './data.js';
import { mk, named, potion, scroll, displayName, refreshText } from './items.js';
import {
  makeCharacter,
  levelUp,
  canLevel,
  xpNext,
  primeBonus,
  canUse,
  spellChoices,
  castersOf,
  slotsOf,
  SV,
  CLASSES,
  propSum,
} from './rules.js';
import { Casting } from './casting.js';
import { Goods } from './goods.js';
import { Doorway } from './doorway.js';
import { Deeds } from './deeds.js';
import { Marks } from './marks.js';
import { Oddrooms } from './oddrooms.js';
import { Measure, STRENGTH, adopt } from './measure.js';
import { Orders } from './orders.js';
import { Battle } from './battle.js';
import { NPCS, QUESTS, LORE, BANTER, tipsOf } from './story.js';
import { Saga, pagesOf, after, findId } from './saga.js';
import { EVENTS } from '../pixel/story.js';
import { PARTY, read } from '../pixel/journey.js';
import { Inn, MOST } from './inn.js';
import { Drill } from './drill.js';
import { Bells } from './bells.js';
import { Scenes, SCENES } from './scenes.js';
import { Tactics } from './tactics.js';
import { Turns, WAITS } from './turns.js';
import { Champions } from './champions.js';
import { Renown } from './renown.js';
import { Learned } from './learned.js';
import { Speech } from './speech.js';
import { freshLevel, standing, taken } from './journey.js';
import { Camp, epilogue } from './camp.js';
import { TALENTS, whyNot, mayReturn, has } from './talents.js';
import { Feats } from './feats.js';
import { S, lullaby, music, setDanger } from './audio.js';
import { Builder, mat, box, npcSpec, ready } from './models.js';

// Lower in town, so that the fronts of the buildings can be seen.
const CAM0 = new THREE.Vector3(1, 1.72, 1).normalize(),
  CAMT = new THREE.Vector3(1, 1.12, 1).normalize(),
  CAMB = new THREE.Vector3(1, 1.02, 1).normalize();
const QXP = { main: { 2: 1000, 3: 2000, 4: 3000, 5: 6000, 6: 8000, 7: 12000 } };
/** What Sister Isaude wears while she is shut in the cell. */
const CAPTIVE = {
  armor: 'robe',
  cloth: '#4a4138',
  cloth2: '#2b2622',
  trim: '#2b2622',
  cloak: '#26211e',
  hood: 1,
  torn: 1,
  shield: null,
};
export const COMPANIONS = {
  brannoc: () => {
    const c = makeCharacter({
      name: 'Brannoc',
      race: 'human',
      cls: 'fighter',
      sex: 'm',
      align: 'Lawful Neutral',
      spec: 'sword',
      exStr: 41,
      ab: { str: 18, dex: 12, con: 16, int: 10, wis: 11, cha: 9 },
      look: { hair: '#6b6762', beard: 1, cloth: '#3a3f4a', cloak: '#2c3440', shield: '#2c3c52', alwaysCloak: 0 },
    });
    c.equip = { main: mk('longsword'), off: mk('shield'), armor: mk('chain'), helm: mk('helm') };
    return c;
  },
  wren: () => {
    const c = makeCharacter({
      name: 'Wren',
      race: 'halfelf',
      cls: 'thief',
      sex: 'f',
      align: 'Chaotic Good',
      ab: { str: 13, dex: 18, con: 13, int: 14, wis: 9, cha: 13 },
      look: { hair: '#5a2f1c', cloth: '#26262a', cloak: '#0f1014', alwaysCloak: 1 },
    });
    c.equip = { main: mk('shortsword'), armor: mk('leather') };
    c.alt = { main: mk('shortbow') };
    return c;
  },
  isaude: () => {
    const c = makeCharacter({
      name: 'Isaude',
      race: 'human',
      cls: 'cleric',
      sex: 'f',
      align: 'Lawful Good',
      ab: { str: 14, dex: 10, con: 15, int: 12, wis: 17, cha: 14 },
      look: { hair: '#2e2119', cloth: '#6a6252', cloak: '#5a5244', alwaysCloak: 1, shield: '#6a6252' },
    });
    c.equip = { main: mk('mace'), off: mk('buckler'), armor: mk('chain') };
    return c;
  },
  corvin: () => {
    const c = makeCharacter({
      name: 'Corvin',
      race: 'human',
      cls: 'mage',
      sex: 'm',
      align: 'Neutral Good',
      ab: { str: 9, dex: 16, con: 14, int: 17, wis: 10, cha: 12 },
      look: { hair: '#7a4a22', cloth: '#3a2f52', cloth2: '#221c30', trim: '#8a7a4a', cloak: '#2a2238', alwaysCloak: 1 },
    });
    c.equip = { main: mk('dart'), armor: mk('robe') };
    c.known = [...START_SPELLS.mage];
    return c;
  },
};
const LEARN = [
  'magicMissile',
  'sleep',
  'mirrorImage',
  'web',
  'acidArrow',
  'fireball',
  'haste',
  'lightningBolt',
  'stoneskin',
  'iceStorm',
  'coneOfCold',
  'slow',
  'chromaticOrb',
  'charmPerson',
  'grease',
  'burningHands',
  'shield',
  'invisibility',
  'chillTouch',
];
// A fight is over once no enemy has been in sight for this many seconds. Any that are still hunting for the party are `lost` until they are seen again.
const QUIET = 5;
/** In front of Brother Anselm's infirmary in Vessen. */
export const BEDSIDE = { x: 57.9, z: 33.8 };
/** The middle of each leaf of an open door, where it stands beside the way through. */
export const leavesAt = o =>
  [-1, 1].map(s => {
    const wide = o.d.cells.length / 2,
      [a, b] = [s * 1.05 * wide, 0.47 * wide * (o.dir || 1)];
    return o.d.horiz ? { x: o.x + a, z: o.z + b } : { x: o.x + b, z: o.z - a };
  });
const PREP = {
  mage: [
    'magicMissile',
    'sleep',
    'magicMissile',
    'burningHands',
    'shield',
    'chromaticOrb',
    'charmPerson',
    'grease',
    'chillTouch',
    'web',
    'mirrorImage',
    'acidArrow',
    'fireball',
    'haste',
    'fireball',
    'lightningBolt',
    'iceStorm',
    'stoneskin',
    'coneOfCold',
  ],
  cleric: [
    'cureLight',
    'bless',
    'cureLight',
    'command',
    'cureLight',
    'holdPerson',
    'spiritualHammer',
    'aid',
    'prayer',
    'prayer',
    'cureSerious',
    'cureSerious',
    'flameStrike',
    'cureCritical',
  ],
};

/** Which window the saves belong to. */
const OWNER = 'ninthbell.window';
/** Where a game is saved, with the names on the screen. */
export const SLOTS = [
  ['auto', 'Autosave'],
  ['1', 'Save 1'],
  ['2', 'Save 2'],
  ['3', 'Save 3'],
  ['before', 'Earlier autosave'],
];
/** Three games side by side, each with all of these. The pixel version has the same: see pixel/slots.js. */
export const GAMES = [1, 2, 3];
const CHOSEN = 'ninthbell.slot';
/** Those that the game fills by itself: the autosave, and the one of the game before, which a new game has taken the place of. */
export const OWN = ['auto', 'before'];
/** Whether a saved game has everything without which it cannot be shown in the list or begun. */
const is = q => !!q && typeof q === 'object' && !Array.isArray(q),
  fine = p => is(p) && is(p.ch) && !!CLASSES[p.ch.cls] && typeof p.ch.name === 'string' && is(p.ch.equip);
const readable = s =>
  is(s) &&
  s.v === 1 &&
  Array.isArray(s.party) &&
  s.party.length > 0 &&
  s.party.every(fine) &&
  !!CLASSES[s.cls] &&
  typeof s.name === 'string' &&
  !!LEVELS[s.levelId] &&
  is(s.pos) &&
  Number.isFinite(s.pos.x) &&
  Number.isFinite(s.pos.z) &&
  ['levels', 'flags', 'quests', 'companions', 'stats', 'hints'].every(k => is(s[k])) &&
  Array.isArray(s.pack) &&
  Array.isArray(s.found) &&
  Number.isFinite(s.gold);
export class Game {
  constructor(ui) {
    Object.assign(this, {
      ui,
      flags: {},
      quests: {},
      pack: [],
      goldN: 0,
      party: [],
      foes: [],
      thralls: [],
      npcs: [],
      items: [],
      zones: [],
      live: [],
      levels: {},
      companions: {},
      found: new Set(),
      tasks: [],
      savedT: 0,
      time: 0,
      paused: false,
      playing: false,
      hold: false,
      keys: {},
      mouse: { x: 0, y: 0, down: false },
      zoom: 17.5,
      hover: null,
      stats: { kills: 0, start: 0 },
      slow: 0,
      hints: {},
      sel: null,
      lore: {},
      fight: null,
      tally: {},
      aim: null,
      pan: null,
      turns: null,
      mode: 'free',
      resumedT: -99,
      diffId: 'ordinary',
      opt: { gfx: 'ultra', labels: true, speed: 1, text: 1, shake: 1, auto: { fight: true, hurt: true, done: true, danger: true } },
    });
    ui.g = this;
    this.initGL();
    this.initInput();
  }
  get diff() {
    return STRENGTH[this.diffId] || DIFF[this.diffId];
  }
  get hero() {
    return this.party[0];
  }
  /** Whoever the player is commanding: the selected character, or the next one still standing. */
  get lead() {
    const s = this.sel;
    return s && s.up && this.party.includes(s) ? s : this.hero?.up ? this.hero : this.party.find(p => p.up) || this.hero;
  }
  get bar() {
    const a = this.lead;
    return a ? (a.ch.bar ||= this.makeBar(a)) : [];
  }
  get ready() {
    const a = this.lead;
    if (!a) return null;
    const b = this.bar;
    return b.find(o => o.id === a.ch.pick) || b[0] || null;
  }
  set ready(o) {
    if (this.lead) this.lead.ch.pick = o?.id;
  }
  get modal() {
    return this.ui.modal();
  }
  // ---- rendering ----
  initGL() {
    const c = document.getElementById('view');
    let r;
    try {
      r = this.renderer = new THREE.WebGLRenderer({ canvas: c, antialias: false, powerPreference: 'high-performance' });
    } catch (e) {
      this.ui.no3D();
      throw e;
    }
    // The driver was restarted, or the computer slept. Nothing that was in the graphics memory is left. main.js says how to go on.
    c.addEventListener?.('webglcontextlost', e => {
      e.preventDefault();
      this.onLost?.();
    });
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.15;
    r.info.autoReset = true;
    this.scene = new THREE.Scene();
    this.scene.environment = makeEnv(r);
    this.scene.environmentIntensity = 0.3;
    this.cam = new THREE.PerspectiveCamera(31, 1, 0.5, 130);
    this.focus = new THREE.Vector3();
    this.hemi = new THREE.HemisphereLight('#fff', '#000', 0.5);
    this.moon = new THREE.DirectionalLight('#9db4e8', 0);
    this.moon.shadow.mapSize.set(4096, 4096);
    Object.assign(this.moon.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 90 });
    this.moon.shadow.bias = -0.0006;
    this.moon.shadow.normalBias = 0.05;
    this.torch = new THREE.PointLight('#ffb070', 30, 14, 1.7);
    this.torch.castShadow = true;
    this.torch.shadow.mapSize.set(1024, 1024);
    this.torch.shadow.bias = -0.003;
    this.torch.shadow.normalBias = 0.045;
    this.torch.shadow.camera.near = 0.12;
    this.torch.shadow.radius = 3;
    this.scene.add(this.hemi, this.moon, this.moon.target, this.torch);
    this.selRing = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.46, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: '#d3a662',
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      }),
    );
    this.selRing.visible = false;
    this.scene.add(this.selRing);
    this.pool = Array.from({ length: 12 }, () => {
      const l = new THREE.PointLight('#fff', 0, 9, 1.8);
      this.scene.add(l);
      return l;
    });
    this.fpool = Array.from({ length: 3 }, () => {
      const l = new THREE.PointLight('#fff', 0, 9, 1.8);
      this.scene.add(l);
      return l;
    });
    this.fx = new FX(this.scene, document.getElementById('texts'), this.cam);
    this.mist = new Mist();
    // The stencil is for the outlines in battle.js. Resolving it makes every frame eight times slower, and nothing reads the result.
    const rt = new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType,
      samples: 4,
      stencilBuffer: true,
      resolveDepthBuffer: false,
      resolveStencilBuffer: false,
    });
    this.comp = new EffectComposer(r, rt);
    this.comp.addPass(new RenderPass(this.scene, this.cam));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.55, 0.55, 0.95);
    this.comp.addPass(this.bloom);
    this.comp.addPass(new OutputPass());
    this.grade = new ShaderPass({
      uniforms: {
        tDiffuse: { value: null },
        t: { value: 0 },
        vig: { value: 1 },
        hurt: { value: 0 },
        sat: { value: 1 },
        heat: { value: this.mist.heat },
        ht: { value: 0 },
        asp: { value: 1 },
      },
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float t,vig,hurt,sat,ht,asp;uniform vec4 heat[6];float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453);}void main(){float hz=0.;for(int i=0;i<6;i++)if(heat[i].w>0.){vec2 q=(u-heat[i].xy)*vec2(asp,.62)/heat[i].z;hz+=heat[i].w*exp(-dot(q,q)*2.2);}vec2 b=min(hz,1.5)*vec2(sin(u.y*190.-ht*7.+sin(u.x*90.+ht*2.)*1.4),sin(u.y*120.-ht*9.+u.x*70.)*.5)*vec2(.0013/asp*1.8,.0013);vec3 c=texture2D(tDiffuse,u+b).rgb;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c=mix(c,c*c*(3.-2.*c),.22);c+=(vec3(.012,.016,.028))*(1.-l);vec2 q=(u-.5)*vec2(1.05,1.);float v=smoothstep(.95,.3,length(q)*vig);c*=mix(.42,1.,v);c=mix(c,vec3(.32,.02,.01),hurt*(1.-v*.85)*.8);c+=(h(u*vec2(1920.,1080.))-.5)*.022;gl_FragColor=vec4(c,1.);}`,
    });
    this.comp.addPass(this.grade);
    addEventListener('resize', () => {
      this.resize();
      if (this.ui.panel === 'shop') this.ui.dirty = true;
    });
    this.resize();
  }
  resize() {
    const W = Math.max(1, innerWidth),
      H = Math.max(1, innerHeight),
      pr = renderScale(this.opt.gfx, devicePixelRatio, W, H);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(W, H);
    this.comp.setPixelRatio(pr);
    this.comp.setSize(W, H);
    this.cam.aspect = W / H;
    this.cam.updateProjectionMatrix();
    const p = (H * pr) / (2 * Math.tan((this.cam.fov * Math.PI) / 360));
    this.fx.A.mesh.material.uniforms.px.value = p;
    this.fx.S.mesh.material.uniforms.px.value = p;
  }
  setQuality(q) {
    const Q = QUALITY[(this.opt.gfx = quality(q))],
      T = this.torch,
      S = [
        [T, Q.map],
        [this.moon, Q.moon],
      ];
    T.castShadow = Q.map > 0;
    this.bloom.enabled = Q.glow;
    for (const [l, n] of S)
      if (n) {
        l.shadow.mapSize.setScalar(n);
        l.shadow.map?.dispose();
        l.shadow.map = null;
      }
    this.pool.forEach((l, i) => {
      l.visible = i < Q.lamps;
      if (!l.visible) l.intensity = 0;
    });
    for (const t of [this.comp.renderTarget1, this.comp.renderTarget2])
      if (t && t.samples !== Q.edges) {
        t.samples = Q.edges;
        t.dispose();
      }
    this.resize();
  }
  /** Whether the player, or the operating system, wants as little motion as possible. */
  get still() {
    return still(this.opt);
  }
  /** The first sight of Vessen: the abbey over the rooftops, then down to the hero. Any key or click ends it. */
  /** The first sight of the bell: past the metal, and then down to the people who have come to stop it. */
  descend(dt) {
    if (!this.modal) this.vista -= dt;
    const t = clamp(1 - this.vista / 9, 0, 1),
      k = 1 - smooth(clamp((t - 0.42) / 0.58, 0, 1)),
      c = this.cam,
      B = this.world.bell?.position || { x: 15, z: 10 },
      a = (this._va ||= new THREE.Vector3()),
      b = (this._vb ||= new THREE.Vector3()),
      f = this.scene.fog,
      T = this.world.T.fog,
      q = 1.02 + t * 0.4;
    c.position.lerp(a.set(B.x + Math.cos(q) * 15, 3.2 + t * 3, B.z + Math.sin(q) * 15), k);
    c.lookAt(b.set(lerp(this.focus.x, B.x, k), lerp(0.6, 4.6, k), lerp(this.focus.z, B.z, k)));
    c.fov = lerp(31, 48, k);
    c.updateProjectionMatrix();
    if (f) {
      f.near = lerp(T[0], 30, k);
      f.far = lerp(T[1], 80, k);
    }
    if (this.vista <= 0) this.endArrive();
  }
  arrive(dt) {
    if (this.levelId === 'l6') return this.descend(dt);
    if (this.finale) this.vista = Math.max(6.4, this.vista - (this.still ? 0 : dt * 0.03));
    else if (!this.modal) this.vista -= dt;
    const N = 9,
      t = clamp(1 - this.vista / N, 0, 1),
      k = 1 - smooth(clamp((t - 0.3) / 0.7, 0, 1)),
      c = this.cam,
      a = (this._va ||= new THREE.Vector3()),
      b = (this._vb ||= new THREE.Vector3()),
      f = this.scene.fog,
      T = this.world.T.fog;
    c.position.lerp(a.set(62 - t * 5, 30 - t * 2, 66 - t * 5), k);
    c.lookAt(b.set(lerp(this.focus.x, 32, k), lerp(2.7, 3, k), lerp(this.focus.z, 24, k)));
    c.fov = lerp(31, 42, k);
    c.updateProjectionMatrix();
    if (f) {
      f.near = lerp(T[0], 62, k);
      f.far = lerp(T[1], 150, k);
    }
    U.uCutR.value = k > 0.02 ? 0.01 : 6.4;
    if (this.vista <= 0) this.endArrive();
  }
  endArrive() {
    this.vista = 0;
    this.cam.fov = 31;
    this.cam.updateProjectionMatrix();
    const T = this.world?.T.fog,
      f = this.scene.fog;
    if (f && T) {
      f.near = T[0];
      f.far = T[1];
    }
    this.ui.vista?.(false);
  }
  lights(dt) {
    const f = this.focus,
      w = this.world,
      T = w.T,
      t = this.time;
    const h = this.lead;
    const calm = this.still,
      fl = calm ? 1 : 1 + Math.sin(t * 9) * 0.025 + Math.sin(t * 23.7) * 0.025;
    this.torch.color.set(T.hero[0]);
    const hat = h.rig?.spec.garb === 'mage' && !h.rig.spec.helm;
    /* the light must clear a wizard's hat */ this.torch.intensity = T.hero[1] * fl * (hat ? 1.45 : 1) * (h.buffs.stealth ? 0.45 : 1);
    this.torch.distance = T.hero[2];
    this.torch.position.set(
      damp(this.torch.position.x, h.x + 0.3, 14, dt),
      hat ? 3.05 : 2.32,
      damp(this.torch.position.z, h.z + 0.05, 14, dt),
    );
    const L = w.lights,
      R0 = this.levelId === 'town' ? 25 : 17;
    for (const l of L) l.q = l.on ? Math.hypot(l.x - f.x, l.z - f.z) - l.r * 0.4 : 99;
    const s = L.filter(l => l.q < R0).sort((a, b) => a.q - b.q),
      N = this.pool.filter(p => p.visible).length,
      cut = s[N] ? s[N].q : R0;
    this.pool.forEach((p, i) => {
      const l = i < N ? s[i] : null;
      if (!l) {
        p.intensity = 0;
        return;
      }
      p.position.set(l.x, l.y, l.z);
      p.color.copy(l.c);
      p.distance = l.r;
      const fk =
        l.f && !calm ? 1 + l.f * (Math.sin(t * 11 + l.s) * 0.06 + Math.sin(t * 27 + l.s * 3) * 0.05 + Math.sin(t * 4.3 + l.s) * 0.05) : 1;
      p.intensity = l.i * fk * clamp((cut - l.q) / 2.5, 0, 1);
    });
    const F = this.fx.flash.sort((a, b) => b.i * b.l - a.i * a.l);
    this.fpool.forEach((p, i) => {
      const l = F[i];
      if (!l) {
        p.intensity = 0;
        return;
      }
      p.position.set(l.x, l.y, l.z);
      p.color.copy(l.c);
      p.distance = l.r;
      p.intensity = l.i * Math.min(1, l.l / (l.life * 0.8));
    });
    if (this.moon.intensity) {
      this.moon.position.set(f.x - 9, 24, f.z + 15);
      this.moon.target.position.set(f.x, 0, f.z);
    }
  }
  // ---- input ----
  initInput() {
    const c = this.renderer.domElement;
    const M = this.mouse;
    addEventListener('mousemove', e => {
      if (this.space?.grab) {
        this.drag(e);
        return;
      }
      if (M.x !== e.clientX || M.y !== e.clientY) this.keyMark = null;
      M.x = e.clientX;
      M.y = e.clientY;
      M.over = e.target === c;
    });
    /* while Space is held, the button takes hold of the ground, even where an item's name lies over it */
    addEventListener(
      'mousedown',
      e => {
        const s = this.space;
        if (!s?.down || e.button !== 0 || this.modal || !(e.target === c || e.target.closest?.('#labels'))) return;
        e.stopPropagation();
        e.preventDefault();
        M.x = e.clientX;
        M.y = e.clientY;
        M.down = false;
        s.grab = s.used = true;
        this.ui.grab(2);
      },
      { capture: true },
    );
    c.addEventListener('mousedown', e => {
      if (!this.playing) return;
      if (this.intro) return this.endIntro();
      if (this.vista > 0 && !this.modal) {
        this.endArrive();
        return;
      }
      if (this.away && (!this.inFight || this.turns)) return this.back();
      M.x = e.clientX;
      M.y = e.clientY;
      if (this.modal) {
        if (e.button === 0) this.ui.closeAll();
        return;
      }
      if (e.button === 0) {
        M.down = true;
        this.pick();
        this.click(e.shiftKey);
      }
      if (e.button === 2) {
        if (this.turns && this.aim) {
          this.aim = null;
          this.ui.dirty = true;
          return;
        }
        this.pick();
        this.useReady();
        M.rdown = true;
      }
    });
    addEventListener('mouseup', e => {
      if (e.button === 0) {
        M.down = false;
        if (this.space?.grab) {
          this.space.grab = false;
          this.letGo();
        }
      }
      if (e.button === 2) M.rdown = false;
    });
    addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('blur', () => {
      M.down = M.rdown = false;
      this.keys = {};
      this.space = null;
      this.ui.grab(0);
      if (this.playing && this.world && !this.paused && !this.modal && !this.over) {
        this.setPause(true, 'Paused while you were away');
        this.away = true;
      }
      if (this.playing && !this.inFight) this.save(); /* another window may be about to go on from the autosave */
      flushFolder();
    });
    addEventListener('focus', () => {
      if (!this.playing) readFolder();
      this.back();
      this.mine();
    });
    addEventListener('pagehide', () => {
      if (this.playing && !this.inFight) this.save();
      flushFolder();
    });
    /* The other window that stops this one: see `mine`. */
    addEventListener('storage', () => this.mine());
    addEventListener('pageshow', () => this.mine());
    c.addEventListener(
      'wheel',
      e => {
        if (this.playing && this.ui.scrollLog(e)) return;
        if (this.fight && !this.fight.scrolled) {
          this.fight.scrolled = 1;
          this.zoom = clamp(this.zc || this.zoom, 9.5, 25);
        }
        this.zoom = clamp(this.zoom + Math.sign(e.deltaY) * 1.3, 9.5, 25);
      },
      { passive: true },
    );
    addEventListener('keydown', e => {
      const k = e.key.toLowerCase(),
        act = actionOf(this.opt, k);
      if (['f3', 'f5', 'f7'].includes(k) || (act && /^f\d+$/.test(k)) || (k === 'r' && (e.ctrlKey || e.metaKey))) e.preventDefault();
      if (!this.playing) {
        if (k === 'escape' && !e.repeat && this.ui.back()) e.preventDefault();
        return;
      }
      if (this.intro) {
        this.endIntro();
        e.preventDefault();
        return;
      }
      if (this.vista > 0 && !this.modal) {
        this.endArrive();
        if (act !== 'save') {
          e.preventDefault();
          return;
        }
      }
      const u = this.ui;
      if (/INPUT|TEXTAREA/.test(e.target.tagName) && act !== 'save' && k !== 'escape') return;
      if (u.steers(e, act)) return;
      this.keys[k] = true;
      if (e.repeat) return;
      /* In a panel, Tab goes to the next button and Space presses it. The map is the exception, because Tab opens and closes it. */ const own =
        u.modal() && u.panel !== 'map';
      if (e.key === 'Alt' || (!own && (e.key === 'Tab' || k === ' ' || act))) if (!(e.ctrlKey || e.metaKey)) e.preventDefault();
      if (e.ctrlKey || e.metaKey) return;
      if (own && e.key === 'Tab') return;
      const num = +act?.at(-1);
      if (act?.startsWith('hero')) {
        e.preventDefault();
        if (!u.lock() && this.select(this.party[num - 1]) && u.panel) u.draw();
        return;
      }
      if (k === 'escape' && this.aim) {
        this.aim = null;
        u.dirty = true;
        return;
      }
      if (k === 'escape' && u.panel === 'inv' && u.sure) {
        u.sure = null;
        u.draw();
        return;
      }
      if (k === 'escape') return u.parent() ? u.open(u.parent()) : u.modal() ? u.closeAll() : u.open('menu');
      if (u.lock()) return;
      if (act === 'save') {
        if (this.trySave()) this.toast('Saved');
        return;
      }
      if (act === 'pause') {
        if (u.modal()) return;
        this.space = {
          down: true,
          grab: this.space?.grab,
          used: this.space?.grab,
          t: performance.now(),
          paused: this.paused,
          cur: this.turns?.cur,
        };
        if (!this.space.grab) u.grab(1);
        return;
      }
      if (['inv', 'spells', 'talent', 'journal', 'map'].includes(act)) return u.toggle(act);
      if (u.modal()) return;
      if (act?.startsWith('slot')) return this.slotByKey(num - 1);
      if (act === 'foe' || act === 'thing') return this.markNext(act, e.shiftKey);
      if (act === 'act') return this.actOnMark();
      if (act === 'collect') return this.collect();
      if (act === 'quaff') return this.quaff();
      if (act === 'defend') return this.defend();
      if (act === 'auto') return this.handOver();
      if (act === 'swap') return this.swap(this.lead);
      if (act === 'style') return this.nextMethod(this.lead);
      if (act === 'rest') return this.rest();
      if (act === 'hold') {
        this.hold = !this.hold;
        this.toast(this.hold ? 'Your companions will wait here' : 'Your companions will follow you');
        u.dirty = true;
      }
      if (act === 'labels') {
        this.opt.labels = !this.opt.labels;
        this.toast(this.opt.labels ? 'Item names are shown' : 'Item names are hidden');
      }
    });
    addEventListener('keyup', e => {
      this.keys[e.key.toLowerCase()] = false;
      if (e.key === 'Alt') e.preventDefault();
      if (this.space?.down && actionOf(this.opt, e.key.toLowerCase()) === 'pause') {
        e.preventDefault();
        this.tapSpace();
      }
    });
  }
  /** Space acts when it is let go, because holding it is for moving the view. It does nothing if the view was moved, if it was held for long, or if the game has moved on since. */
  tapSpace() {
    const s = this.space,
      u = this.ui;
    s.down = false;
    this.letGo();
    if (
      s.used ||
      performance.now() - s.t > 500 ||
      !this.playing ||
      u.lock() ||
      u.modal() ||
      s.paused !== this.paused ||
      s.cur !== this.turns?.cur
    )
      return;
    if (this.turns && !this.paused) this.endTurn();
    else this.setPause(!this.paused);
  }
  letGo() {
    const s = this.space;
    this.ui.grab(s?.grab ? 2 : s?.down ? 1 : 0);
    if (s && !s.grab && !s.down) this.space = null;
  }
  /** Moves the view so that the ground under the pointer stays under it. */
  drag(e) {
    const M = this.mouse,
      a = this.ground();
    M.x = e.clientX;
    M.y = e.clientY;
    const b = this.ground();
    if (this.modal || this.intro || this.vista > 0) return;
    const P = (this.pan ||= { x: 0, z: 0 });
    for (const k of ['x', 'z']) {
      const v = clamp(P[k] + a[k] - b[k], -14, 14);
      this.focus[k] += v - P[k];
      P[k] = v;
    }
  }
  /** Returning to the window ends the pause that leaving it began, except in the middle of a fight. */
  back() {
    if (this.away && this.paused && (!this.inFight || this.turns)) this.setPause(false);
  }
  /** Changes how fights are played. Nothing else about the game depends on it. */
  setMode(m) {
    if (this.inFight) {
      this.warn('Finish the fight first');
      return false;
    }
    this.mode = m;
    this.ui.dirty = true;
    return true;
  }
  setPause(p, why = '', more = '') {
    if (this.paused && !p) {
      this.resumedT = this.time;
      this.tally = {};
    }
    this.paused = p;
    this.away = false;
    this.aim = null;
    this.ui.pause(p, why, more, p && this.fight ? this.recap() : '');
    this.ui.dirty = true;
  }
  ground() {
    const v = new THREE.Vector3((this.mouse.x / innerWidth) * 2 - 1, -(this.mouse.y / innerHeight) * 2 + 1, 0.5)
        .unproject(this.cam)
        .sub(this.cam.position)
        .normalize(),
      t = -this.cam.position.y / v.y;
    return { x: this.cam.position.x + v.x * t, z: this.cam.position.z + v.z * t };
  }
  proj(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(this.cam);
    return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight };
  }
  pick() {
    if (this.keyMark) {
      if (this.markStands(this.keyMark)) return (this.hover = this.keyMark);
      this.keyMark = null;
    }
    if (this.ui.over?.foe && !this.ui.over.dead) return (this.hover = this.ui.over);
    const m = this.mouse,
      W = this.world;
    let b = null,
      bs = 1e9;
    const ppu = innerHeight / (2 * Math.tan((this.cam.fov * Math.PI) / 360) * (this.zc || this.zoom));
    const test = (o, x, y0, y1, z, r, bias = 0) => {
      const a = this.proj(x, y0, z),
        c = this.proj(x, y1, z),
        dx = c.x - a.x,
        dy = c.y - a.y,
        t = clamp(((m.x - a.x) * dx + (m.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1),
        D = Math.hypot(a.x + dx * t - m.x, a.y + dy * t - m.y) / ppu;
      if (D < r && D / r + bias < bs) {
        bs = D / r + bias;
        b = o;
      }
    };
    for (const f of this.foes)
      if (!f.dead && f.op > 0.3 && W.sees(f.x, f.z)) test(f, f.x, 0.1, f.rig.height, f.z, Math.max(0.45, f.r * 1.25), -0.25);
    for (const n of this.npcs) if (n.op > 0.3) test(n, n.x, 0.1, n.rig.height, n.z, 0.5);
    for (const p of this.party) if (p !== this.lead && !p.dead) test(p, p.x, 0.1, p.down ? 0.4 : 1.7, p.z, 0.4, 0.5);
    for (const i of this.items) if (W.sees(i.x, i.z)) test(i, i.x, 0, 0.25, i.z, 0.4, 0.1);
    for (const u of this.uses) {
      if (u.gone?.() || !W.known[W.map.i(Math.floor(u.x), Math.floor(u.z))]) continue;
      // The way through an open door is free. Only its leaves can be clicked.
      if (u.door?.isOpen) for (const q of leavesAt(u.door)) test(u, q.x, 0, u.h, q.z, 0.35, 0.2);
      else test(u, u.x, 0, u.h || 0.8, u.z, u.r || 0.55, 0.2);
    }
    this.hover = b;
    return b;
  }
  click(shift) {
    const h = this.lead;
    let t = this.hover;
    if (!h.up) return;
    if (this.turns && !this.paused && this.mover !== h && !(t?.side === 'party')) {
      this.warn(this.notYet(h));
      return;
    }
    const aim = (this.paused || this.turns) && this.aim;
    if (aim === 'use') {
      this.aim = null;
      this.useReady();
      return;
    }
    if (aim === 'attack' && !t?.foe) {
      this.warn('Click an enemy to attack it');
      return;
    }
    if (aim === 'move') t = null;
    if (aim) {
      this.aim = null;
      this.ui.dirty = true;
    }
    if (t && !t.foe) this.mouse.down = false;
    if (shift && !t?.foe && !this.paused) {
      const g = this.ground();
      h.rotT = Math.atan2(g.x - h.x, g.z - h.z);
      h.path = null;
      h.order = null;
      return;
    }
    S.click();
    const use = (range, act, verb) => this.give(h, { k: 'use', o: { x: t.x, z: t.z, range, act, verb } });
    if (t?.foe) {
      this.give(h, { k: 'attack', t, shift: shift && !this.paused });
      if (!h.queue?.length) h.target = t;
    } else if (t?.npc) use(1.7, () => this.talk(t), `Talk to ${t.name}`);
    else if (t?.side === 'party') {
      if (t.down) use(1.4, () => this.tend(t, h), `Help ${t.name}`);
      else this.select(t);
    } else if (t?.item || t?.gold) use(1.15, () => this.take(t), 'Pick up');
    else if (t) this.give(h, { k: 'use', o: t });
    else {
      this.orderMove(this.ground());
      this.fx.ring(h.dest?.x ?? h.x, h.dest?.z ?? h.z, 0.32, '#c8a860', 0.35);
    }
  }
  orderMove(p) {
    const h = this.lead;
    if (this.adding && h.order) {
      this.give(h, { k: 'move', p0: p });
      return;
    }
    this.give(h, { k: 'move', p0: p });
    h.dest = p;
    if (this.world.direct(h.x, h.z, p.x, p.z) && this.world.walkable(p.x, p.z)) h.path = [p];
    else if (this.goto(h, p)) h.order.p0 = h.dest = h.path.at(-1);
  }
  // ---- hotbar ----
  barSpells(a) {
    const c = a.ch;
    return [...this.cantrips(a), ...new Set([...partsOf(c.cls).flatMap(k => PREP[k] || []), ...Object.keys(c.ready || {})])].filter(
      id => !SPELLS[id].lvl || (c.known?.includes(id) && c.ready?.[id] > 0),
    );
  }
  /** The cantrips that a character knows at the moment. */
  cantrips(a) {
    return this.hushed(a) ? [] : a.ch.cant || cantsFor(a.ch.cls) || [];
  }
  /** How many more times a spell can be cast before resting. Cantrips never run out. */
  casts(a, id) {
    if (this.hushed(a)) return 0;
    return SPELLS[id].lvl ? a.ch.ready?.[id] || 0 : this.cantrips(a).includes(id) ? Infinity : 0;
  }
  useSlot(i) {
    const s = this.bar[i];
    if (!s) return;
    this.ready = s;
    this.ui.dirty = true;
    if (this.turns ? this.needsTarget(s) : this.paused && this.needsTarget(s) && !this.hover?.rig) {
      this.aim = 'use';
      return;
    }
    this.useReady();
  }
  /** Whether a spell or skill has to be pointed at somebody or something. */
  needsTarget(s) {
    return s.t === 'spell' ? SPELLS[s.id].target !== 'self' : ['knock', 'blink', 'pin', 'volley', 'smite', 'light'].includes(s.id);
  }
  /** Tells the selected character to use the chosen spell or skill at the pointer. `rep` is the right button held down. */
  useReady(rep) {
    const s = this.ready,
      h = this.lead;
    if (!s || !h.up || (rep && (h.act || s.t === 'skill'))) return;
    const g = this.ground(),
      t = this.hover?.rig ? this.hover : null,
      at = { target: t, x: t ? t.x : g.x, z: t ? t.z : g.z, use: this.hover };
    if (s.t === 'spell') {
      if (rep && !this.casts(h, s.id)) return;
      this.orderSpell(h, s.id, at);
    } else this.orderSkill(h, s.id, at);
    this.ui.dirty = true;
  }
  swap(a) {
    if (!a?.up) return;
    const E = a.ch.equip,
      A = (a.ch.alt ||= {});
    [E.main, A.main] = [A.main, E.main];
    [E.off, A.off] = [A.off, E.off];
    a.rebuild();
    S.pick();
    a.cd = Math.max(a.cd, 0.3);
    this.ui.dirty = true;
    if (a === this.lead) this.toast(E.main ? displayName(E.main) : 'Bare hands');
  }
  // ---- new game, levels ----
  /** The town with nobody in it to command, behind the story that is told before a new game. Nothing of it is kept, and nothing is saved. */
  prologue() {
    this.reset();
    this.mode = 'turns';
    this.diffId = 'ordinary';
    this.seed = (Math.random() * 1e9) | 0;
    this.goldN = 0;
    this.quests = { main: 0, tam: 0, isaude: 0, iron: 0, ysolde: 0 };
    this.flags = { lit: { town: 1 }, seenVessen: 1 };
    this.stats = { kills: 0, start: 0 };
    const h = new Actor(this, 'party', {
      ch: makeCharacter({ name: 'Nobody', race: 'human', cls: 'thief', ab: { str: 12, dex: 12, con: 12, int: 12, wis: 12, cha: 12 } }),
      x: 0,
      z: 0,
    });
    Object.assign(h, { dead: true, deadT: 1, sink: 9, op: 0 });
    this.party = [h];
    this.hush = true;
    try {
      this.enter('town');
    } finally {
      this.hush = false;
    }
    this.finale = 1;
    this.vista = 9;
  }
  start(ch, diffId, mode = 'free') {
    if (this.into) {
      Game.choose(this.into);
      this.into = null;
      // What is left there belongs to the game that has made room.
      if (Game.setAside()) Game.dropSaves();
    } else Game.setAside();
    this.reset();
    this.mode = mode;
    this.diffId = diffId;
    ch.maxHP = this.diff.maxHP;
    if (this.px) adopt(ch);
    this.seed = (Math.random() * 1e9) | 0;
    this.goldN = 10;
    this.quests = { main: 0, tam: 0, isaude: 0, iron: 0, ysolde: 0 };
    this.flags = { lit: { town: 1 } };
    this.stats = { kills: 0, start: Date.now() };
    const c = ch.cls;
    const kits = {
      fighter: () => {
        ch.equip = {
          main: mk({ sword: 'longsword', axe: 'battleaxe', blunt: 'mace', great: 'greatsword', bow: 'longbow' }[ch.spec]),
          armor: mk('scale'),
          helm: mk('helm'),
        };
        if (!['great', 'bow'].includes(ch.spec)) ch.equip.off = mk('shield');
        if (ch.spec === 'bow') ch.alt = { main: mk('longsword'), off: mk('shield') };
        else ch.alt = { main: mk('shortbow') };
      },
      paladin: () => {
        ch.equip = { main: mk('longsword'), off: mk('shield'), armor: mk('scale'), helm: mk('helm') };
      },
      ranger: () => {
        ch.equip = { main: mk('longsword'), off: mk('shortsword'), armor: mk('studded') };
        ch.alt = { main: mk('longbow') };
      },
      cleric: () => {
        ch.equip = { main: mk('mace'), off: mk('shield'), armor: mk('scale') };
      },
      thief: () => {
        ch.equip = { main: mk('shortsword'), armor: mk('leather') };
        ch.alt = { main: mk('shortbow') };
      },
      mage: () => {
        ch.equip = { main: mk('dart'), armor: mk('robe') };
        ch.alt = { main: mk('staff') };
      },
    };
    if (isPair(c)) {
      const o = outfit(ch, suggest(ch)),
        [armor, helm] = suitOf(c);
      ch.equip = { ...o.one, armor: mk(armor), ...(helm && { helm: mk(helm) }) };
      ch.alt = { ...o.two };
    } else kits[c]();
    for (const s of [ch.equip, ch.alt])
      for (const k in s)
        if (s[k] && !canUse(ch, s[k]))
          s[k] =
            k === 'main'
              ? mk(
                  ch.race === 'halfling' || ch.race === 'gnome'
                    ? s[k].base === 'battleaxe'
                      ? 'handaxe'
                      : s[k].base === 'longbow'
                        ? 'shortbow'
                        : 'longsword'
                    : 'shortsword',
                )
              : null;
    if (ch.kit) {
      const o = outfit(ch, ch.kit);
      ch.equip = { ...ch.equip, main: o.one.main, off: o.one.off || null };
      ch.alt = { main: o.two.main || null, off: o.two.off || null };
      delete ch.kit;
    } else if (this.px && c === 'ranger') delete ch.equip.off; // it would never strike
    if (cantsFor(c)) ch.cant ||= cantsFor(c);
    if (isA(ch, 'mage') && !ch.known.length) ch.known = [...START_SPELLS.mage];
    this.learnPrayers(ch);
    this.pack = [...(isA(ch, 'mage') ? [potion('heal', 1)] : []), scroll('recall', SPELLS)];
    const h = new Actor(this, 'party', { ch, x: 0, z: 0 });
    this.party = [h];
    this.fullPrep(h);
    this.enter('town');
    this.play();
  }
  /** A mage who was offered nothing but cantrips on gaining a level may still choose a spell for each of those levels. Spells copied from scrolls are not counted against it. */
  oweSpells(a) {
    const c = a.ch;
    if (!isA(c, 'mage')) return;
    c.known = c.known.filter(k => SPELLS[k]?.lvl);
    const book = c.known.filter(k => SPELLS[k].cls === 'mage').length;
    c.owe = Math.max(0, START_SPELLS.mage.length + c.level - 1 + (c.copied || 0) - book);
  }
  /** Puts the cantrips on the bar of a character saved before there were any. Spells that are not memorised make way for them. */
  addCantrips(a) {
    const c = a.ch,
      B = c.bar,
      L = cantsFor(c.cls);
    if (!L) return;
    const first = !c.cant;
    c.cant ||= [...L];
    if (!B || (isA(c, 'mage') ? c.cantrips : !first)) return;
    c.cantrips = 1;
    for (const id of [...c.cant].reverse()) {
      if (B.some(b => b.id === id)) continue;
      if (B.length > 8) {
        const k = B.findLastIndex(b => b.t === 'spell' && SPELLS[b.id].lvl && !(c.ready?.[b.id] > 0));
        if (k < 0) continue;
        B.splice(k, 1);
      }
      B.unshift({ t: 'spell', id });
    }
  }
  clericList(max) {
    return Object.keys(SPELLS).filter(k => SPELLS[k].cls === 'cleric' && SPELLS[k].lvl <= max);
  }
  /** A cleric, or half a cleric, knows every prayer. What half a mage has in the book stays there. */
  learnPrayers(ch) {
    if (isA(ch, 'cleric'))
      ch.known = [
        ...(isPair(ch.cls) ? ch.known.filter(k => SPELLS[k]?.cls === 'mage') : []),
        ...this.clericList(9).filter(k => !isPair(ch.cls) || SPELLS[k].lvl),
      ];
  }
  /** What somebody memorises if nobody chooses for them. Prayers and spells have their slots apart: see `slotsOf`. */
  autoMemo(ch, st) {
    const m = {};
    for (const kind of castersOf(ch.cls))
      slotsOf(st, kind).forEach((n, i) => {
        const own = s => SPELLS[s].lvl === i + 1 && SPELLS[s].cls === kind,
          c = PREP[kind].filter(s => own(s) && ch.known.includes(s)),
          all = c.length ? c : ch.known.filter(own);
        for (let k = 0; k < n && all.length; k++) {
          const s = all[k % all.length];
          m[s] = (m[s] || 0) + 1;
        }
      });
    return m;
  }
  /** Keeps the spells the player chose, as far as there are slots for them, and fills whatever is left over. */
  fillMemo(c, st) {
    const auto = this.autoMemo(c, st),
      m = {};
    for (const kind of castersOf(c.cls))
      slotsOf(st, kind).forEach((n, i) => {
        const at = s => SPELLS[s].lvl === i + 1 && SPELLS[s].cls === kind;
        let left = n;
        for (const s of Object.keys(c.memo).filter(at)) {
          const k = c.known.includes(s) ? Math.min(left, c.memo[s]) : 0;
          if (k > 0) {
            m[s] = k;
            left -= k;
          }
        }
        for (const s of Object.keys(auto).filter(at))
          while (left > 0 && (m[s] || 0) < auto[s]) {
            m[s] = (m[s] || 0) + 1;
            left--;
          }
      });
    return m;
  }
  fullPrep(a) {
    const c = a.ch;
    if (!a.st.slots.length) {
      c.ready = {};
      return;
    }
    c.memo = a === this.hero || c.own ? this.fillMemo(c, a.st) : this.autoMemo(c, a.st);
    c.ready = { ...c.memo };
    // Some finds let everything that is memorised be cast once more.
    for (const k in c.ready) if (c.ready[k] > 0) c.ready[k] += propSum(c, SPELLS[k].cls === 'mage' ? 'all' : 'pray');
    this.growBar(a);
  }
  /** Lets a mage from an older save replace the four spells that every mage used to begin with. The new ones are memorised at the next rest. */
  rebook(a, L) {
    const c = a.ch,
      out = START_SPELLS.mage.filter(k => !L.includes(k));
    c.known = [...L, ...c.known.filter(k => !START_SPELLS.mage.includes(k) && !L.includes(k))];
    for (const k of out) {
      delete c.memo[k];
      delete c.ready[k];
      if (c.bar) c.bar = c.bar.filter(b => b.id !== k);
    }
    c.memo = this.fillMemo(c, a.st);
    c.chosen = 1;
    this.ui.dirty = true;
  }
  play() {
    this.me = Game.claim();
    this.playing = true;
    this.savedT = this.time;
    this.setPause(false);
    this.ui.hud(true);
  }
  reset() {
    for (const a of [...this.party, ...this.foes, ...(this.thralls || []), ...this.npcs]) a.dispose();
    this.world?.dispose();
    this.world = null;
    this.fx.clear();
    this.clearItems();
    // What was still waiting to be shown belongs to the game that is left.
    this.ui.hints = [];
    Object.assign(this, {
      tasks: [],
      party: [],
      foes: [],
      thralls: [],
      npcs: [],
      items: [],
      zones: [],
      uses: [],
      levels: {},
      companions: {},
      found: new Set(),
      pack: [],
      hints: {},
      hold: false,
      inFight: false,
      levelId: null,
      shops: {},
      slow: 0,
      sel: null,
      wantPause: false,
      calmT: 0,
      lore: {},
      fight: null,
      tally: {},
      aim: null,
      turns: null,
      danger: [],
      keyMark: null,
      struck: null,
      doorBy: null,
      intro: null,
      camping: null,
      drill: null,
      finale: 0,
      journey: null,
      kept: null,
    });
    this.ui.boss(null);
    setDanger(0);
  }
  clearItems() {
    for (const i of this.items) {
      this.scene.remove(i.mesh);
      i.mesh.geometry.dispose();
    }
  }
  /** Does something after `t` seconds of game time. Anything still waiting when the level is saved or left happens at once, so that nothing is lost. */
  later(t, fn) {
    this.tasks.push({ at: this.time + t, fn });
  }
  runTasks(all) {
    if (!this.tasks.length) return;
    const go = this.tasks.filter(q => all || q.at <= this.time);
    this.tasks = this.tasks.filter(q => !go.includes(q));
    for (const q of go) q.fn();
  }
  capture() {
    if (!this.world) return;
    this.runTasks(true);
    const W = this.world,
      L = this.levels[this.levelId];
    L.foes = [...this.foes, ...this.thralls]
      .filter(f => !f.dead)
      .map(f => ({
        m: f.mk,
        th: f.side === 'ally' ? f.by : undefined,
        x: +f.x.toFixed(1),
        z: +f.z.toFixed(1),
        hp: f.hp,
        maxhp: f.maxhp,
        name: f.name,
        drop: f.drop,
        unique: f.unique,
        pack: f.pack,
        hold: f.hold,
        ward: f.ward,
        idle: f.idle,
        phase: f.phase || 0,
        called: f.called,
        risen: f.risen,
        loot2: f.loot2,
        hx: f.hx,
        hz: f.hz,
        champ: f.champ,
        paid: f.paid,
        copy: f.copy,
      }));
    L.items = this.items.map(i => ({ item: i.item, gold: i.gold, x: i.x, z: i.z }));
    L.doors = W.doors.map(o => (o.isOpen ? 1 : 0) | (o.hidden ? 2 : 0) | (o.locked ? 4 : 0));
    L.traps = this.traps.map(t => (t.seen ? 1 : 0) | (t.done ? 2 : 0));
    let s = '';
    if (!W.outdoor)
      for (let i = 0; i < W.known.length; i += 6) {
        let b = 0;
        for (let k = 0; k < 6; k++) b |= (W.known[i + k] || 0) << k;
        s += String.fromCharCode(48 + b);
      }
    L.known = s;
  }
  enter(id, at = 'start') {
    this.stopTurns();
    if (id !== 'town' && this.levelId === 'town') this.flags.trips = (this.flags.trips || 0) + 1;
    if (this.world) {
      this.capture();
      for (const f of [...this.foes, ...this.thralls]) f.dispose();
      for (const n of this.npcs) n.dispose();
      this.clearItems();
      this.world.dispose();
      this.fx.clear();
    }
    this.foes = [];
    this.thralls = [];
    this.npcs = [];
    this.items = [];
    this.zones = [];
    this.danger = [];
    this.hover = null;
    this.inFight = false;
    this.fight = null;
    this.struck = this.doorBy = this.atDoor = this.atLock = this.ambush = null;
    setDanger(0);
    this.ui.boss(null);
    this.ui.before();
    this.levelId = id;
    const D = LEVELS[id];
    const L = (this.levels[id] ||= freshLevel(this.seed, id));
    if (id === 'town' && !(L.v >= 3)) {
      if (L.known || at.x !== undefined) at = 'start';
      Object.assign(L, { v: 3, props: {}, known: null });
    }
    const m = generate(id, L.seed, this.diff, L.v || 1, !!L.drained),
      W = (this.world = new World(m, this.scene)),
      T = W.T;
    W.folk = () => this.npcs.filter(n => !n.dead && !n.down);
    this.mist.enter(W);
    this.scene.background = new THREE.Color(T.bg);
    this.scene.fog = T.fog ? new THREE.Fog(T.bg, T.fog[0], T.fog[1]) : null;
    this.hemi.color.set(T.hemi[0]);
    this.hemi.groundColor.set(T.hemi[1]);
    this.hemi.intensity = T.hemi[2] * 1.6;
    this.moon.intensity = T.moon ? T.moon[1] : 0;
    this.moon.castShadow = !!T.moon;
    this.bloom.strength = T.bloom;
    this.grade.uniforms.sat.value = T.sat || (id === 'town' ? 0.88 : 0.94);
    this.traps = m.traps.map((t, i) => ({ ...t, seen: L.traps ? !!(L.traps[i] & 1) : false, done: L.traps ? !!(L.traps[i] & 2) : false }));
    if (L.doors)
      W.doors.forEach((o, i) => {
        const f = L.doors[i];
        if (!(f & 2)) W.reveal(o);
        o.locked = !!(f & 4);
        if (f & 1) {
          o.isOpen = true;
        }
      });
    if (L.known) for (let i = 0; i < W.known.length; i++) if (((L.known.charCodeAt((i / 6) | 0) - 48) >> (i % 6)) & 1) W.known[i] = 1;
    const first = !L.foes;
    // What a party that has travelled has done in the pixel version is done here as well.
    if (first && this.journey) {
      m.spawns = standing(this, id, m.spawns);
      taken(this, m.props, L);
    }
    for (const s of L.foes || (L.v > 5 ? this.muster(id, m.spawns) : m.spawns)) this.spawnFoe(first ? { ...s, m: this.fair(s.m) } : s);
    this.reflect();
    for (const i of L.items || []) this.dropAt(i.item, i.x, i.z, i.gold, true);
    this.setupUses();
    for (const n of m.npcs) {
      if (this.party.some(p => p.cid === n.id)) continue;
      const c = NPCS[n.id].companion;
      if (this.companions[n.id]?.dead || (n.id.startsWith('x_') && this.settled(n.id.slice(2)))) continue;
      if (n.id === 'corvane' && this.flag('corvaneFought')) continue;
      if (n.id === 'founder' && this.flag('founderFought')) continue;
      if (n.id === 'ysolde' && this.flag('ended')) continue;
      if (SCENES[n.id] && this.deed(n.id) && !['deal', 'ready', 'left'].includes(this.deed(n.id))) continue;
      if (!c && n.if && !this.flag(n.if)) continue;
      if (c) {
        if (id === 'town' ? n.if && !this.flag(n.if) : this.flag(n.id + 'In') || this.flag(n.id + 'Town')) continue;
      }
      this.addNpc(n);
    }
    for (const p of this.party) if (p.ch.tale) this.layTale(p);
    this.setupBells(first, m.spawns);
    // Makes the shapes of monsters that may appear later, so that nothing pauses in the middle of a fight.
    if (id !== 'town') {
      const may = new Set(['skelguard', 'shadow', 'cultist', 'ringer']);
      for (const f of this.foes) if (f.M.summon) may.add(f.M.summon);
      for (const n of m.npcs)
        for (const k of [SCENES[n.id]?.foes, MONSTERS[n.id]?.summon, MONSTERS[n.id] && n.id]) if (MONSTERS[k]) may.add(k);
      for (const k of may) ready(MONSTERS[k].model);
    }
    const h = this.hero;
    let p = { x: m.start[0] + 0.5, z: m.start[1] + 0.5 };
    if (at === 'end' && m.exit) p = { x: m.exit[0] + 0.5, z: m.exit[1] + 1.5 };
    else if (at === 'lantern') {
      const l = m.props.find(q => q.k === 'lantern');
      p = { x: l.x, z: l.z };
    } else if (at.x !== undefined) p = at;
    const f0 = this.freeNear(p.x, p.z) || p;
    h.x = f0.x;
    h.z = f0.z;
    for (const a of this.party) {
      a.path = a.order = a.act = a.target = a.pend = null;
      a.holdT = 0;
      if (a !== h) {
        Object.assign(a, this.freeNear(h.x + rnd.f(-1.3, 1.3), h.z + rnd.f(-1.3, 1.3)) || this.freeNear(h.x, h.z) || { x: h.x, z: h.z });
      }
      a.rig.group.position.set(a.x, 0, a.z);
    }
    this.focus.set(h.x, 0, h.z);
    this.torch.position.set(h.x, 2.3, h.z);
    W.fov(this.party.filter(a => a.up));
    this.fovT = 0;
    this.fx.warm(h.x, h.z);
    if (this.vista > 0) this.endArrive();
    if (id === 'town' && !this.flag('seenVessen')) {
      this.set('seenVessen', 1);
      if (!this.still) {
        this.vista = 9;
        this.ui.vista?.(true);
      }
    }
    if (id === 'town' && this.q('main') < 1)
      this.hint(
        'walk',
        'Click the ground to walk, and a person to talk to them. Begin with Odile Marrick, who is standing by the well. What to do next is always written at the left.',
      );
    if (id === 'l6' && !this.flag('seenBell')) {
      this.set('seenBell', 1);
      if (!this.still) {
        this.vista = 9;
        this.ui.vista?.(true);
      }
      this.world.toll?.(0.22);
      S.toll(0.8);
    }
    this.markers();
    if (first) {
      if (id !== 'town')
        this.hint(
          'below',
          'Click the floor to walk, and a door to open it. Hold Alt to name everything nearby that you can use. The map at the upper right fills in as you go.',
        );
      this.rumour();
    }
    music(D.music);
    if (!this.hush) this.ui.banner(D.n, D.sub);
    this.ui.mapDirty = true;
    if (id === 'l2' && this.q('main') < 2) this.quest('main', 2);
    if (id === 'l4' && this.q('main') < 4) this.quest('main', 4);
    if (id === 'l5' && this.q('main') < 5) this.quest('main', 5);
    if (id === 'l6' && this.q('main') < 6) this.quest('main', 6);
    if (first && id !== 'town') {
      setTimeout(() => this.levelId === id && this.banter(id), 4200);
      setTimeout(() => this.levelId === id && S.toll(0.22 + D.depth * 0.1), 9000);
    }
    if (this.playing && this.hero.up) this.save();
    this.ui.dirty = true;
  }
  addNpc(n) {
    const D = NPCS[n.id],
      nm = typeof D.n === 'function' ? D.n(this) : D.n;
    let spec;
    if (D.companion) {
      const c = this.companions[n.id]?.ch || COMPANIONS[n.id]();
      const a = new Actor(this, 'npc', { x: n.x, z: n.z, name: nm, npc: n.id, spec: { ...this.specOf(c), ...(n.sit ? CAPTIVE : 0) } });
      a.rot = n.rot ?? 0.6;
      a.sit = n.sit;
      this.npcs.push(a);
      return a;
    }
    if (n.id === 'corvane' || n.id === 'founder') spec = { ...MONSTERS[n.id].model };
    else if (n.id === 'glass') spec = { ...this.specOf(this.hero.ch), ghost: 1 };
    else if (n.mon) spec = { ...MONSTERS[n.mon].model, robe: n.id === 'odo' };
    else spec = npcSpec(D.looks ? D.looks[this.npcs.filter(q => q.npc === n.id).length % D.looks.length] : D.look);
    const a = new Actor(this, 'npc', { x: n.x, z: n.z, name: D.fig || nm, npc: n.id, spec });
    a.mon = n.mon;
    if (n.id === 'choirloft') {
      a.sit = 1;
      a.rot = rnd.f(0.2, 1.4);
    }
    a.rot = n.id === 'corvane' ? 3 : (n.rot ?? 0.75);
    this.npcs.push(a);
    return a;
  }
  specOf(c) {
    const a = new Actor(this, 'npc', { ch: c, x: 0, z: 0 });
    const s = a.rig.spec;
    a.dispose();
    return s;
  }
  spawnFoe(s) {
    const a = new Actor(this, 'foe', s);
    this.foes.push(a);
    if (s.risen) a.risen = s.risen;
    if (s.paid) a.paid = s.paid;
    if (s.th) this.befriend(a, s.th);
    else if (a.boss && s.alert) this.ui.boss(a);
    return a;
  }
  freeNear(x, z) {
    const W = this.world;
    if (W.walkable(x, z) && !this.crowd(x, z)) return { x, z };
    for (let r = 1; r < 7; r++)
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * 6.283 + r,
          X = x + Math.cos(a) * r * 0.7,
          Z = z + Math.sin(a) * r * 0.7;
        if (W.walkable(X, Z) && !this.crowd(X, Z) && W.ray(x, z, X, Z, (p, q) => W.blocksSight(p, q))) return { x: X, z: Z };
      }
    return null;
  }
  crowd(x, z) {
    return [...this.party, ...this.foes, ...this.npcs].some(a => !a.dead && Math.hypot(a.x - x, a.z - z) < 0.55);
  }
  // ---- interactive scenery ----
  setupUses() {
    const W = this.world,
      L = this.levels[this.levelId],
      g = this,
      U_ = (this.uses = []);
    const st = i => L.props[i];
    for (const d_ of W.dyn) {
      const p = d_.p,
        i = p.i;
      // Copied with their getters, so that a name goes on changing with the thing.
      const add = o => U_.push(Object.defineProperties({ x: p.x, z: p.z, d: d_, p }, Object.getOwnPropertyDescriptors(o)));
      const lid = q => {
        if (d_.kind === 'chest') d_.parts[1].rotation.x = -1.75 * q;
        if (d_.kind === 'sarcophagus') {
          d_.parts[1].position.x = 0.62 * q;
          d_.parts[1].position.y = -0.16 * q;
          d_.parts[1].rotation.z = -0.38 * q;
        }
      };
      switch (d_.kind) {
        case 'chest': {
          if (p.deep && !g.drained()) break;
          if (p.mimic && !st(i)) {
            add({
              label: 'Chest',
              act: () => {
                L.props[i] = 1;
                d_.obj.visible = false;
                W.map.block[W.map.i(Math.floor(p.x), Math.floor(p.z))] = 0;
                const m = g.spawnFoe({ m: 'mimic', x: p.x, z: p.z, alert: true, rot: p.rot });
                m.op = 1;
                m.loot2 = 1;
                S.roar();
                g.log('The chest opens by itself, and it is full of teeth', 'warn');
                g.fx.dust(p.x, 0.3, p.z, 12);
              },
              gone: () => L.props[i],
            });
            break;
          }
          if (p.mimic) {
            d_.obj.visible = false;
            W.map.block[W.map.i(Math.floor(p.x), Math.floor(p.z))] = 0;
            break;
          }
          if (st(i) === 1) lid(1);
          const open = () => {
            if (p.trap && !p.safe) {
              p.safe = 1;
              const th = g.thief();
              if (th && d(100) <= th.st.skills.ft) {
                g.log(`${th.name} finds a poisoned needle in the lock and removes it`, 'good');
                g.gainXP(60 * LEVELS[g.levelId].depth);
              } else g.spring(rnd.pick(['dart', 'gas', 'fire']), p.x, p.z + 0.8, g.lead);
            }
            L.props[i] = 1;
            S.unlock();
            d_.anim = lid;
            d_.t = 0;
            g.lead.act || g.begin(g.lead, 'use', 0.7, 0.5);
            g.later(0.35, () => g.chestLoot(p));
          };
          add({
            get label() {
              return st(i) === 1
                ? 'Empty chest'
                : (p.q > 1 ? 'Ironbound coffer' : 'Chest') + (p.locked && L.props[i] !== 2 ? ' (locked)' : '');
            },
            act: () => {
              if (st(i) === 1) return;
              if (p.locked && st(i) !== 2) {
                g.workLock('p' + i, { pen: p.locked, needle: p.trap }, broken => {
                  L.props[i] = 2;
                  // The needle in the lock is all that such a chest was protected by.
                  p.safe = 1;
                  p.broken = broken;
                  open();
                });
                return;
              }
              open();
            },
          });
          break;
        }
        case 'oil':
          if (st(i)) {
            g.breakProp(d_, true);
            break;
          }
          add({
            label: 'Lamp oil: set it alight',
            verb: 'Set light to the oil',
            far: 1,
            range: 7,
            act: (u, a) => g.ignite(a || g.lead, d_),
            gone: () => st(i),
          });
          break;
        case 'barrel':
        case 'crate':
        case 'urn':
          if (st(i)) {
            g.breakProp(d_, true);
            break;
          }
          add({
            label: { barrel: 'Barrel', crate: 'Crate', urn: 'Urn' }[d_.kind],
            small: 1,
            range: 1.4,
            act: (u, a = g.lead) => {
              if (a.act || !g.mayAct(a, 1)) return;
              g.begin(a, 'swipe', 0.5, 0.45, () => g.smash(d_));
            },
            gone: () => st(i),
          });
          break;
        case 'sarcophagus':
          if (p.scene) {
            d_.lid = lid;
            if (st(i)) lid(1);
            add({
              scene: p.scene,
              get label() {
                return p.scene === 'tomb' ? "The first abbot's tomb" : 'Coffin (someone is knocking)';
              },
              range: 1.9,
              r: 0.8,
              act: () => g.visit(p.scene),
              gone: () => !!g.deed(p.scene) && g.deed(p.scene) !== 'open',
            });
            break;
          }
          if (st(i)) lid(1);
          add({
            label: 'Sarcophagus',
            range: 1.9,
            r: 0.8,
            act: () => {
              L.props[i] = 1;
              S.stone();
              d_.anim = lid;
              d_.t = 0;
              g.begin(g.lead, 'use', 0.9, 0.5);
              g.clearLids();
              g.later(0.5, () => {
                g.fx.dust(p.x, 0.8, p.z, 14);
                if (p.undead) {
                  const f = g.freeNear(p.x + 1.2, p.z);
                  if (f) {
                    const m = g.spawnFoe({
                      m: LEVELS[g.levelId].depth > 1 ? rnd.pick(['skelguard', 'ghoul']) : 'skeleton',
                      ...f,
                      alert: true,
                    });
                    m.op = 0;
                    g.log('Something inside the coffin sits up', 'warn');
                  }
                } else if (rnd.chance(0.55)) g.scatter(p.x, p.z, 0, rnd.chance(0.4) ? 1 : 0, 1);
                else g.log('There is nothing inside but dust. Nobody has read the name on the lid for a very long time', 'dim');
              });
            },
            gone: () => st(i),
          });
          break;
        case 'reliquary':
        case 'ore':
          if (st(i)) {
            d_.parts[1].visible = false;
            if (d_.light) d_.light.on = 0;
            break;
          }
          add({
            label: d_.kind === 'ore' ? 'Humming ore' : 'Reliquary',
            act: () => {
              L.props[i] = 1;
              d_.parts[1].visible = false;
              if (d_.light) d_.light.on = 0;
              S.magic();
              g.addItem(named(p.give));
              g.onQuestItem(p.give);
            },
            gone: () => st(i),
          });
          break;
        case 'lantern': {
          const lit = () => g.flag('lit')?.[g.levelId];
          const on = () => {
            d_.parts[1].visible = true;
            d_.light.on = 1;
          };
          if (lit()) on();
          add({
            get label() {
              return lit() ? 'Pilgrim lantern (click to travel)' : 'Pilgrim lantern (click to light)';
            },
            h: 1.8,
            range: 1.7,
            act: () => {
              if (!lit()) {
                g.flags.lit = { ...g.flags.lit, [g.levelId]: 1 };
                on();
                S.magic();
                g.fx.aura(p.x, p.z, '#8fd0ff', 40);
                g.toast('The lantern is lit', 'You can now travel between any lanterns that you have lit');
                g.save();
              } else g.ui.open('travel');
            },
          });
          break;
        }
        case 'gate':
          if (st('gate')) d_.obj.visible = false;
          break;
      }
    }
    for (const p of W.map.props) {
      if (p.k === 'stairsUp')
        U_.push({
          x: p.x,
          z: p.z,
          h: 2,
          r: 0.8,
          range: 1.7,
          label: `Stairs up: ${LEVELS[LEVELS[this.levelId].up].n}`,
          act: () => this.travel(LEVELS[this.levelId].up, 'end'),
        });
      if (p.k === 'stairsDown')
        U_.push({
          x: p.x,
          z: p.z + 0.3,
          h: 0.3,
          r: 1.2,
          range: 2.1,
          get label() {
            return p.locked && !L.props.gate ? 'Bronze door' : `Stairs down: ${LEVELS[LEVELS[g.levelId].down].n}`;
          },
          act: () => {
            if (p.locked && !L.props.gate) {
              if (!this.hasItem(p.locked)) {
                S.lock();
                this.warn('This bronze door is older than the abbey, and it will not open without its key');
                return;
              }
              L.props.gate = 1;
              W.dyn.find(q => q.gate).obj.visible = false;
              S.door('gate');
              this.takeQuest(p.locked);
              this.log("The Prior's key turns in the lock, and the bronze door swings open", 'good');
              return;
            }
            if (this.bossFight()) {
              this.warn('You cannot go down while that creature is still alive');
              return;
            }
            this.travel(LEVELS[this.levelId].down);
          },
        });
      if (p.k === 'abbeydoor')
        U_.push({
          x: 36,
          z: 13.8,
          h: 3,
          r: 1.2,
          range: 2.6,
          label: 'Abbey door (down to the Undercroft)',
          act: () => {
            if (this.q('main') < 1) {
              this.warn('You should speak to the reeve first. She is standing by the well');
              return;
            }
            this.travel('l1');
          },
        });
      if (p.k === 'innbed')
        U_.push({
          x: p.x,
          z: p.z + 0.2,
          h: 2.2,
          r: 0.7,
          range: 1.8,
          label: 'The Eighth Bell (hire help, or rest until morning)',
          act: () => this.ui.open('inn'),
        });
      if (p.find)
        U_.push({
          x: p.x,
          z: p.z,
          h: 1,
          r: 0.9,
          range: 1.9,
          label: EVENTS[p.find].n,
          act: () => this.ui.dialog(findId(p.find), 'start'),
          gone: () => this.settled(p.find),
        });
      if (p.k === 'wheel')
        U_.push({ x: p.x, z: p.z, h: 1.3, scene: 'cistern', label: 'Iron wheel', range: 1.6, act: () => this.visit('cistern') });
      if (p.lore !== undefined)
        U_.push({
          x: p.x,
          z: p.z,
          h: p.k === 'lectern' ? 1.2 : 0.4,
          label: 'Read',
          act: () => {
            const l = LORE[this.levelId]?.[p.lore];
            if (!l) return;
            S.page();
            this.ui.read(l[0], l[1]);
            this.set(`read_${this.levelId}_${p.lore}`, 1);
            if (!L.props['r' + p.i]) {
              L.props['r' + p.i] = 1;
              this.gainXP(50 * LEVELS[this.levelId].depth);
            }
          },
        });
      if (p.k === 'altar')
        U_.push({
          x: p.x,
          z: p.z,
          h: 1.3,
          r: 0.9,
          range: 2,
          get label() {
            return L.props.altar ? 'Altar' : 'Altar (click to pray)';
          },
          act: () => {
            if (L.props.altar) {
              this.log('You have already prayed here, and praying again does nothing', 'dim');
              return;
            }
            L.props.altar = 1;
            S.heal();
            for (const a of this.party)
              if (!a.dead) {
                this.heal(a, a.maxhp);
                a.buff('bless', 180);
              }
            this.log('Somebody has kept these candles burning. The party is healed and blessed', 'good');
          },
        });
    }
    W.doors.forEach(o =>
      U_.push({
        x: o.x,
        z: o.z,
        h: 2,
        r: 0.75,
        range: 1.9,
        door: o,
        get label() {
          return o.isOpen ? 'Door (click to close)' : o.locked ? 'Locked door' : 'Door';
        },
        gone: () => o.hidden,
        act: () => {
          if (o.locked) {
            this.workLock('d' + W.doors.indexOf(o), { door: 1, pen: 15 + LEVELS[this.levelId].depth * 5, needle: null }, broken => {
              o.locked = false;
              if (!broken) {
                if (!this.stopAt(o, this.lead)) this.openDoor(o, this.lead);
                return;
              }
              const B = this.behind(o, this.lead);
              this.openDoor(o, this.lead);
              for (const f of B?.L || []) this.alertPack(f);
            });
            return;
          }
          if (o.isOpen) {
            if ([...this.party, ...this.foes].some(a => !a.dead && Math.hypot(a.x - o.x, a.z - o.z) < 1.3)) {
              this.warn('Something is blocking the door');
              return;
            }
            o.isOpen = false;
            S.door('shut');
            this.fovT = 0;
          } else if (!this.stopAt(o, this.lead)) this.openDoor(o, this.lead);
        },
      }),
    );
    this.traps.forEach(t => {
      t.mesh = null;
      if (t.seen && !t.done) this.showTrap(t);
      U_.push({
        x: t.x,
        z: t.z,
        h: 0.1,
        r: 0.5,
        range: 1.5,
        label: 'Trap (click to disarm)',
        gone: () => !t.seen || t.done,
        act: () => this.disarm(t),
      });
    });
  }
  breakProp(D, quiet) {
    D.obj.visible = false;
    const W = this.world,
      i = W.map.i(Math.floor(D.p.x), Math.floor(D.p.z));
    W.map.block[i] = 0;
    if (!quiet) {
      S.smash();
      this.fx.spray(16, {
        smoke: 1,
        x: D.p.x,
        y: 0.4,
        z: D.p.z,
        v: 2,
        dy: 1.4,
        c: D.kind === 'urn' ? '#7a5b42' : '#5b422a',
        c1: '#2a1d12',
        b1: 1,
        s: 0.13,
        s1: 0.1,
        g: 8,
        life: 0.7,
        fade: 0.3,
      });
      this.fx.dust(D.p.x, 0.2, D.p.z, 6);
    }
  }
  smash(D) {
    const L = this.levels[this.levelId];
    if (L.props[D.p.i]) return;
    L.props[D.p.i] = 1;
    this.breakProp(D);
    if (rnd.chance(0.3)) this.dropAt(null, D.p.x, D.p.z, rnd.i(2, 9) * Math.max(1, LEVELS[this.levelId].depth));
    else if (rnd.chance(0.13)) this.dropAt(potion('heal'), D.p.x, D.p.z);
  }
  smashNear(x, z, r) {
    for (const D of this.world.dyn) if (['barrel', 'crate', 'urn'].includes(D.kind) && Math.hypot(D.p.x - x, D.p.z - z) < r) this.smash(D);
  }
  openDoor(o, who) {
    if (o.isOpen) return;
    const dv = o.d.horiz ? who.z - o.z : who.x - o.x;
    o.dir = dv > 0 ? 1 : -1;
    o.isOpen = true;
    this.doorBy = { a: who, t: this.time };
    S.door();
    this.fovT = 0;
  }
  thief() {
    return (
      this.picker || this.party.filter(p => p.up && isA(p.ch, 'thief') && dist(p, this.lead) < 12).sort((a, b) => b.st.lv - a.st.lv)[0]
    );
  }
  showTrap(t) {
    const b = new Builder();
    b.add(box(), mat(0, 0.012, 0, 0, 0, 0, 0.82, 0.02, 0.82), '#5a3a34', [0, 0.9, 0, 3]);
    for (const s of [-1, 1]) {
      b.add(box(), mat(s * 0.4, 0.03, 0, 0, 0, 0, 0.03, 0.02, 0.84), '#ff4a20', [0, 0.6, 1.2, 0]);
      b.add(box(), mat(0, 0.03, s * 0.4, 0, 0, 0, 0.84, 0.02, 0.03), '#ff4a20', [0, 0.6, 1.2, 0]);
    }
    t.mesh = new THREE.Mesh(b.geometry(), this.fx.pmat);
    t.mesh.position.set(t.x, 0, t.z);
    // Where a wall or a pillar is in the way, the outline shows through it.
    const o = new THREE.Mesh(
      new THREE.RingGeometry(0.53, 0.6, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2),
      (this.trapLine ||= new THREE.MeshBasicMaterial({
        color: '#ff6a3a',
        transparent: true,
        opacity: 0.75,
        fog: false,
        depthWrite: false,
        depthFunc: THREE.GreaterDepth,
        side: THREE.DoubleSide,
      })),
    );
    o.position.y = 0.05;
    o.renderOrder = 5;
    t.mesh.add(o);
    this.world.group.add(t.mesh);
    // Anybody already on the way across it goes round instead.
    (this.world.shun ||= []).push(t);
    for (const p of this.party) {
      let q = p;
      if (
        p.path?.some(k => {
          const x = this.world.onTrap(q.x, q.z, k.x, k.z);
          q = k;
          return x;
        })
      )
        this.goto(p, p.path.at(-1), p.near);
    }
  }
  disarm(t) {
    const th = this.thief();
    if (!th) {
      this.warn('Nobody in the party knows how to disarm a trap. You can step around it safely, now that you know where it is');
      return;
    }
    if (t.tried?.[th.name] >= th.st.lv) {
      this.warn(`${th.name} has already failed to disarm this trap, and can try again after gaining a level`);
      return;
    }
    const p = Math.min(95, th.st.skills.ft + 25),
      r = d(100);
    S.lock();
    if (r <= p) {
      this.log(`${th.name} disarms the trap|rolled ${r} on d100, needed ${p} or less`, 'good');
      this.gainXP(60 * LEVELS[this.levelId].depth);
    } else if (r <= 95) {
      (t.tried ||= {})[th.name] = th.st.lv;
      this.log(`${th.name} cannot disarm the trap|rolled ${r} on d100, needed ${p} or less`, 'warn');
      return;
    } else {
      this.log(
        `${th.name} sets off the trap by mistake|rolled ${r} on d100, needed ${Math.min(95, p)} or less. A roll of 96 or more sets it off`,
        'bad',
      );
      this.spring(t.type, t.x, t.z, th);
    }
    t.done = true;
    if (t.mesh) t.mesh.visible = false;
  }
  spring(type, x, z, who) {
    const D = LEVELS[this.levelId].depth,
      F = this.fx;
    S.trap();
    this.toast('It was a trap!');
    const near = r => this.party.filter(p => p.up && Math.hypot(p.x - x, p.z - z) < r);
    /** Half for whoever saves, and nothing at all with Evasion. */
    const hurt = (p, n, saved, o) => {
      if (!saved || !has(p.ch, 'evasion')) this.damage(p, Math.ceil(n * (saved ? 0.5 : 1)), o);
    };
    if (type === 'dart') {
      for (let i = 0; i < 3; i++)
        F.shoot({
          k: 'dart',
          from: new THREE.Vector3(x + rnd.f(-3, 3), 1.6, z - 3),
          target: who,
          speed: 17,
          hit: () => {
            if (rnd.chance(0.6)) this.damage(who, d(4) + (D > 1 ? 1 : 0));
          },
        });
    } else if (type === 'spear') {
      F.spray(12, { x, y: 0.1, z, v: 0.5, dy: 5, c: '#b0b4bc', s: 0.06, life: 0.3 });
      S.clang();
      for (const p of near(0.9)) hurt(p, roll('1d8') * (0.8 + D * 0.25), this.svt(p, SV.DEATH, 0, 'the spears'));
    } else if (type === 'gas') {
      F.spray(40, { smoke: 1, x, y: 0.5, z, v: 1.6, c: '#5a7a3a', c1: '#2f4420', b1: 1, s: 0.7, s1: 1.8, life: 2.2, a: 0.4, drag: 1.5 });
      for (const p of near(2.2)) if (!this.svt(p, SV.DEATH, 0, 'gas')) p.buff('poison', 7, { dps: 0.6 + D * 0.5, acc: 0 });
    } else {
      S.boom();
      F.explode(x, z, 2);
      for (const p of near(2.1)) hurt(p, roll(`${D}d6`), this.svt(p, SV.BREATH, 0, 'fire'), { type: 'fire' });
      this.kindle(x, z, 2);
    }
  }
  senses(dt) {
    this.snT = (this.snT || 0) - dt;
    if (this.snT > 0) return;
    this.snT = 0.2;
    this.bellTick();
    this.oddTick();
    const W = this.world;
    for (const t of this.traps) {
      if (t.done) continue;
      for (const p of this.party) {
        if (!p.up) continue;
        const D = Math.hypot(p.x - t.x, p.z - t.z);
        if (!t.seen && D < 3.6 && !(t.by ||= {})[p.id] && W.los(p, t)) {
          t.by[p.id] = 1;
          const c = isA(p.ch, 'thief') ? p.st.skills.ft + 30 : p.ch.race === 'dwarf' ? 45 : 12;
          if (d(100) <= c) {
            t.seen = true;
            this.showTrap(t);
            S.lock();
            this.log(`${p.name} spots a trap`, 'warn');
            this.spot(p, 'There is a trap here');
            this.hint('trap', 'Click a marked trap to have a thief disarm it. Once a trap is marked, nobody will step on it by accident.');
            if (p === this.lead && p.order?.k === 'move') {
              p.path = null;
              p.order = null;
            }
          }
        }
        if (D < 0.55 && !t.seen) {
          t.done = true;
          if (t.mesh) t.mesh.visible = false;
          this.spring(t.type, t.x, t.z, p);
          break;
        }
      }
    }
    for (const o of W.doors)
      if (o.hidden)
        for (const p of this.party)
          if (p.up && Math.hypot(p.x - o.x, p.z - o.z) < 3.4 && this.time > ((o.by ||= {})[p.id] || 0)) {
            o.by[p.id] = this.time + 14;
            const c = { elf: 40, dwarf: 35, halfelf: 28 }[p.ch.race] || (isA(p.ch, 'thief') ? 30 : 17);
            if (d(100) <= c) {
              W.reveal(o);
              S.stone();
              this.log(`${p.name} finds a hidden door`, 'good');
              this.spot(p, 'There is a hidden door here');
              this.gainXP(100 * LEVELS[this.levelId].depth);
              this.fx.dust(o.x, 1, o.z, 10);
              break;
            }
          }
    for (const i of [...this.items]) if (i.gold && Math.hypot(i.x - this.lead.x, i.z - this.lead.z) < 1.5 && this.lead.up) this.take(i);
  }
  gold(n) {
    this.goldN += n;
    if (n > 0) {
      S.gold(n);
      if (!this.px) this.gainXP(n);
    }
    this.ui.dirty = true;
  }
  refreshAll() {
    for (const a of this.party) a.rebuild();
    this.ui.dirty = true;
  }
  // ---- progress ----
  gainXP(n) {
    n = this.award(n);
    if (!(n > 0)) return 0;
    for (const a of this.party) {
      if (a.dead) continue;
      a.ch.xp += Math.round(n * primeBonus(a.ch));
      if (a !== this.hero) while (canLevel(a.ch)) this.levelCompanion(a);
    }
    if (this.hero && canLevel(this.hero.ch) && !this.lvNote) {
      this.lvNote = 1;
      S.level();
      this.toast('You have gained a level', 'Click the "Level up" button beside your portrait');
      this.fx.aura(this.hero.x, this.hero.z, '#ffe2a0', 60, 0.7);
    }
    this.ui.dirty = true;
  }
  /** Learns a talent, and puts any skill that comes with it on the bar. */
  learnTalent(a, id) {
    const c = a.ch;
    if (!TALENTS[id] || whyNot(c, id)) return false;
    (c.talents ||= []).push(id);
    (c.fresh ||= []).push(id);
    a.refresh();
    const ab = TALENTS[id].ab,
      B = (c.bar ||= this.makeBar(a));
    if (ab && !B.some(b => b.id === ab)) {
      if (B.length > 8) B.pop();
      B.splice(Math.min(B.length, 2), 0, { t: 'skill', id: ab });
    }
    this.reslot(a);
    this.log(`${a.name} has learned ${TALENTS[id].n}`, 'xp');
    this.ui.dirty = true;
    return true;
  }
  /** Gives a talent back that was learned since the last fight. */
  returnTalent(a, id) {
    const c = a.ch,
      was = a.maxhp;
    if (!mayReturn(c, id)) return false;
    c.talents = c.talents.filter(t => t !== id);
    c.fresh = c.fresh.filter(t => t !== id);
    const hp = a.hp;
    a.refresh();
    // The hit points go as they came, or learning it again would heal.
    if (hp > 0 && a.maxhp < was) a.hp = Math.max(1, hp - (was - a.maxhp));
    if (TALENTS[id].ab) c.bar = c.bar?.filter(b => b.id !== TALENTS[id].ab);
    this.reslot(a);
    this.ui.dirty = true;
    return true;
  }
  /** After the number of spells has changed. What is new can be cast at once, and what has been cast stays used up. */
  reslot(a) {
    const c = a.ch;
    if (!a.st.slots.length || !c.memo) return;
    const was = c.memo,
      left = c.ready || {},
      m = (c.memo = this.fillMemo(c, a.st)),
      sum = (o, L) => L.reduce((n, k) => n + (o[k] || 0), 0);
    c.ready = {};
    for (const [kind, lvl] of castersOf(c.cls).flatMap(k => a.st.slots.map((_, i) => [k, i + 1]))) {
      const L = [...new Set([...Object.keys(m), ...Object.keys(was)])].filter(k => SPELLS[k].lvl === lvl && SPELLS[k].cls === kind),
        r = Object.fromEntries(L.map(k => [k, Math.min(left[k] || 0, m[k] || 0)]));
      let n = clamp(sum(left, L) + sum(m, L) - sum(was, L), 0, sum(m, L)) - sum(r, L);
      // The spells that are new come first.
      for (const k of [...L].sort((p, q) => (m[q] || 0) - (was[q] || 0) - (m[p] || 0) + (was[p] || 0)))
        for (; n > 0 && r[k] < (m[k] || 0); n--) r[k]++;
      for (const k of L) for (; n < 0 && r[k] > 0; n++) r[k]--;
      Object.assign(c.ready, r);
    }
    this.growBar(a);
  }
  levelCompanion(a) {
    const c = a.ch;
    levelUp(c);
    if (c.pts) c.pts = addPoints(c.pts, LEVEL_POINTS);
    a.refresh();
    if (isA(c, 'mage')) {
      const top = slotsOf(a.st, 'mage').length,
        k = LEARN.find(s => !c.known.includes(s) && SPELLS[s].lvl === top) || LEARN.find(s => !c.known.includes(s) && SPELLS[s].lvl <= top);
      if (k) c.known.push(k);
    }
    this.learnPrayers(c);
    if (a.st.slots.length) {
      const o = c.ready || {},
        m = c.own ? (c.memo = this.fillMemo(c, a.st)) : this.autoMemo(c, a.st);
      c.ready = { ...m };
      for (const k in o) c.ready[k] = Math.max(c.ready[k] || 0, o[k]);
    }
    this.growBar(a);
    this.log(`${a.name} is now level ${c.level}`, 'xp');
    if (this.party.includes(a)) this.ponder();
  }
  levelHero() {
    const a = this.hero,
      c = a.ch,
      B = (c.bar ||= this.makeBar(a)),
      o = { ...a.st, hp: a.maxhp };
    const r = levelUp(c);
    if (c.pts) c.pts = addPoints(c.pts, LEVEL_POINTS);
    a.refresh();
    this.learnPrayers(c);
    if (a.st.slots.length) {
      const m = this.fillMemo(c, a.st),
        was = { ...c.ready };
      // The places that are new are filled already. A spell that is chosen now may take one of them.
      this.spare = Object.fromEntries(Object.entries(m).map(([k, n]) => [k, n - (c.memo[k] || 0)]));
      c.memo = m;
      for (const k in m) c.ready[k] = Math.max(was[k] || 0, m[k]);
      for (const k in m) if (B.length < 9 && !B.some(b => b.id === k) && !c.off?.includes(k)) B.push({ t: 'spell', id: k });
    }
    for (const id of skillsOf(c))
      if (!B.some(b => b.id === id) && !c.off?.includes(id)) B.splice(Math.min(B.length, 2), 0, { t: 'skill', id });
    B.length = Math.min(9, B.length);
    this.lvNote = 0;
    this.ponder();
    S.dice();
    this.ui.dirty = true;
    return { r, o, n: a.st };
  }
  /** Opens the conversation of an encounter that is a thing and not a person. */
  visit(id) {
    this.ui.dialog(id, id === 'tomb' && this.deed('tomb') === 'open' ? 'choose' : 'start');
  }
  onKill(t) {
    this.drillKill();
    this.sceneKill(t);
    if (['prior', 'corvane', 'founder'].includes(t.mk) && t.boss) this.soon(t.mk + '_after');
    if (t.unique === 'tam') {
      this.log('Tam Harrow lays down his spade, and is still', 'dim');
      if (this.q('tam') === 0) this.quest('tam', 1);
    }
    if (t.mk === 'grummoch') this.set('marrowDead', 1);
    if (t.mk === 'corvane') {
      this.set('corvaneDead', 1);
      this.quest('main', 6);
      this.quietAll();
      for (const f of this.foes) if (f.mk === 'cultist' && !f.dead) f.fear = 20;
    }
    if (t.mk === 'founder') {
      this.set('founderDead', 1);
      this.quest('main', 7);
      for (const f of this.foes)
        if (!f.dead) {
          f.hp = 0;
          f.dead = true;
          this.fx.bone(f.x, 0.8, f.z);
        }
      this.inFight = false;
      setTimeout(() => this.toast('The Bellfounder has fallen', 'Somebody is still holding the bell rope'), 2500);
    }
  }
  bossFight() {
    return this.foes.some(f => f.boss && !f.dead && f.alert);
  }
  endFight() {
    const won = this.fight?.dead.length > 0;
    this.stopTurns();
    this.closeFight();
    for (const p of this.party) p.unbuff('beads');
    for (const p of this.party) p.deeds = {}; // Also if it was over with the first blow, before it was one.
    this.inFight = false;
    this.wantPause = false;
    this.calmT = this.time;
    setDanger(0);
    if (this.px && this.party.some(q => q.up)) this.breathe(won);
    for (const p of this.party)
      if (p.down && !p.dead) {
        if (this.party.some(q => q.up)) {
          p.down = false;
          p.hp = Math.max(1, Math.ceil(p.maxhp * (this.diff.maxHP ? 0.25 : 0.05)));
          p.deadT = 0;
          this.log(`${p.name} gets back up`, 'good');
        }
      }
  }
  tend(t, by = this.lead) {
    if (!t.down || !this.mayAct(by, 1)) return;
    this.begin(by, 'use', 1, 0.7, () => {
      if (t.dead) return;
      t.down = false;
      t.hp = 1;
      t.deadT = 0;
      this.log(`${t.name} is back on their feet`, 'good');
    });
  }
  gameOver() {
    if (this.over) return;
    if (this.drill) return this.endDrill(false);
    this.over = true;
    if (this.paused) this.setPause(false);
    setTimeout(() => {
      if (!this.over) return;
      this.ui.closeAll();
      this.ui.open('death');
    }, 1800);
  }
  carried() {
    const h = this.hero,
      H = h.ch;
    this.over = false;
    const lose = (H.conLost || 0) < 2 && !this.safe && H.ab.con > 6;
    if (lose) {
      H.ab.con--;
      H.conLost = (H.conLost || 0) + 1;
    }
    this.goldN = Math.floor(this.goldN / 2);
    this.flags.streak = 0;
    for (const p of this.party) {
      p.dead = p.down = false;
      p.deadT = 0;
      p.buffs = {};
      p.refresh();
      p.hp = p.maxhp;
    }
    this.foes = this.foes.filter(f => {
      if (f.called || f.risen) f.dispose();
      return !f.called && !f.risen;
    });
    for (const f of this.foes) {
      f.x = f.hx;
      f.z = f.hz;
    }
    const pots = this.pack.filter(i => i.base === 'potion' && (i.sub === 'heal' || i.sub === 'xheal')).reduce((s, i) => s + i.qty, 0);
    this.ui.closeAll(true);
    this.playing = true;
    this.enter('town', BEDSIDE);
    this.select(this.hero);
    if (pots < 4) {
      this.potion('heal', 4 - pots);
      this.log('Brother Anselm has left some healing potions beside your bed', 'good');
    }
    this.log(
      `You wake in the infirmary. Half of your gold has been spent on healing oils${lose ? ', and you have lost 1 point of Constitution' : ''}`,
      'warn',
    );
    if (this.tired()) this.log('The spells that were used are still gone. Rest at the inn to get them back', 'warn');
  }
  /** Outside the town, resting begins with a camp. `now` goes straight to sleep. */
  rest(now) {
    if (!this.hero.up || this.drill) return;
    const W = this.world,
      D = LEVELS[this.levelId].depth;
    if (
      this.inFight ||
      this.foes.some(f => !f.dead && f.alert && dist(f, this.hero) < 16) ||
      this.foes.some(f => !f.dead && W.sees(f.x, f.z) && dist(f, this.hero) < 11)
    ) {
      this.warn('You cannot rest while there are enemies nearby');
      return;
    }
    if (this.levelId === 'l6' && !this.flag('founderDead')) {
      this.warn('Nobody could possibly sleep in this place');
      return;
    }
    if (D && !now) return this.camp();
    this.night();
  }
  /** In the Ossuary, a party with no means of harming a shadow meets ghouls instead. */
  fair(m) {
    const t = { M: { magicOnly: 1 } };
    return m === 'shadow' &&
      !this.px &&
      this.levelId === 'l2' &&
      !this.party.some(p => isA(p.ch, 'mage', 'cleric') || this.canHurt(p, t) || (p.ch.alt?.main && this.canHurt(p, t, p.ch.alt.main)))
      ? 'ghoul'
      : m;
  }
  /** Eight hours pass, unless something finds the camp. */
  night() {
    const W = this.world,
      D = LEVELS[this.levelId].depth,
      amb = D && !(this.levelId === 'l2' && this.deed('watch') === 'hold') && rnd.chance((this.diffId === 'grim' ? 0.2 : 0.08) + D * 0.035);
    this.ui.fade(D ? 'Eight hours pass' : 'Morning comes at last', () => {
      this.strikeCamp();
      this.flags.streak = 0;
      // Whoever is woken by enemies hears the bell, and so does a player without music.
      if (amb || !lullaby()) S.toll(D ? 0.35 : 0.15);
      for (const f of this.thralls) f.hp = f.maxhp;
      for (const a of this.party) {
        if (a.dead) continue;
        a.hp = amb ? Math.min(a.maxhp, a.hp + Math.ceil(a.maxhp * 0.5)) : 999;
        if (a.ch.drained) {
          let k = 0;
          for (let i = 0; i < a.ch.drained; i++) if (a.saveT(SV.DEATH) <= d20() + 3) k++;
          a.ch.drained -= k;
          if (k) this.log(`${a.name} recovers ${k} drained level${k > 1 ? 's' : ''}`, 'good');
        }
        a.buffs = {};
        a.down = false;
        a.ch.abilUsed = {};
        a.refresh();
        a.hp = Math.min(a.hp, a.maxhp);
        if (amb && a.st.slots.length) {
          for (const k in a.ch.memo) if (rnd.chance(0.6)) a.ch.ready[k] = a.ch.memo[k];
        } else this.fullPrep(a);
      }
      if (amb) {
        this.log('Something has found your camp', 'bad');
        const T = LEVELS[this.levelId].table;
        let n = 0;
        const k = this.fair(rnd.weighted(T)[0]),
          q = Math.max(1, rnd.i(...LEVELS[this.levelId].packs[k]));
        for (let t = 0; t < 40 && n < q; t++) {
          const an = rnd.f(0, 6.28),
            f = this.freeNear(this.hero.x + Math.cos(an) * 6, this.hero.z + Math.sin(an) * 6);
          if (f && W.path(f, this.hero) && dist(f, this.hero) > 3) {
            this.spawnFoe({ m: k, ...f, alert: true });
            n++;
          }
        }
        this.toast('Your rest is interrupted');
      } else {
        this.log('The party has rested, and all spells have been memorised again', 'good');
        this.save();
      }
      this.ui.dirty = true;
    });
  }
  /** Whether spells are still to be chosen before the party leaves the town. Opens the page where that is done. Whoever has their spells chosen by the game is left out. */
  unchosen() {
    const h = this.hero;
    if (!h.dead && h.ch.owe > 0 && spellChoices(SPELLS, h.ch.known, slotsOf(h.st, 'mage').length).length) {
      this.ui.open('spell');
      this.warn(`${h.name} has to choose a new spell first`);
      return true;
    }
    const a = this.party.find(
      p =>
        !p.dead &&
        (p === h || p.ch.own) &&
        castersOf(p.ch.cls).some(kind =>
          slotsOf(p.st, kind).some((n, i) => {
            const L = p.ch.known.filter(k => SPELLS[k]?.lvl === i + 1 && SPELLS[k].cls === kind);
            return L.length && L.reduce((s, k) => s + (p.ch.memo?.[k] || 0), 0) < n;
          }),
        ),
    );
    if (!a) return false;
    this.ui.who = this.party.indexOf(a);
    this.ui.open('spells');
    this.warn(`${a.name} has to choose more spells to memorise first`);
    return true;
  }
  /** Returns true if the party sets out. */
  travel(id, at = 'start') {
    if (this.inFight && this.foes.some(f => !f.dead && f.alert && dist(f, this.hero) < 7)) {
      this.warn('You cannot leave while enemies are chasing you');
      return;
    }
    if (this.alone() && ORDER.indexOf(id) > ORDER.indexOf(this.levelId)) {
      this.warn(
        this.levelId === 'town'
          ? 'Nobody goes down alone. Joss Tully at the inn knows people for hire'
          : 'Nobody goes further down alone. There are people for hire at the inn in Vessen',
      );
      return;
    }
    if (this.drill) {
      this.warn('Finish the fight first');
      return;
    }
    if (this.levelId === 'town' && id !== 'town' && this.unchosen()) return;
    this.ui.closeAll();
    this.ui.fade(LEVELS[id].n, () => this.enter(id, at), rnd.pick(tipsOf(this.px)));
    return true;
  }
  // ---- story API used by dialogue ----
  flag(k) {
    return this.flags[k];
  }
  set(k, v) {
    this.flags[k] = v;
  }
  q(id) {
    return this.quests[id] || 0;
  }
  quest(id, s) {
    if ((this.quests[id] || 0) >= s) return;
    this.quests[id] = s;
    S.quest();
    this.toast(QUESTS[id].n, s === 1 ? 'There is a new entry in your journal' : 'Your journal has been updated');
    this.gainXP(QXP[id]?.[s] || 0);
    this.ui.dirty = true;
    this.markers();
  }
  party_xp(n) {
    this.gainXP(n);
    this.log(`The party gains ${this.award(n)} experience`, 'xp');
  }
  potion(k, n = 1) {
    this.addItem(potion(k, n));
  }
  named(k) {
    this.found.add(k);
    this.addItem(named(k));
  }
  inParty(id) {
    return this.party.some(p => p.cid === id && !p.dead);
  }
  join(id) {
    if (this.party.length >= MOST) return false;
    const n = this.npcs.find(q => q.npc === id);
    const s = this.companions[id];
    const ch = s?.ch || COMPANIONS[id]();
    ch.maxHP = this.diff.maxHP;
    const a = new Actor(this, 'party', { ch, cid: id, x: n ? n.x : this.hero.x, z: n ? n.z : this.hero.z, hp: undefined });
    const tl = s?.lv || Math.max(1, this.hero.ch.level - (s ? 1 : 0));
    while (ch.level < tl) {
      ch.xp = Math.max(ch.xp, xpNext(ch));
      this.levelCompanion(a);
    }
    this.learnPrayers(ch);
    a.refresh();
    a.hp = a.maxhp;
    this.fullPrep(a);
    this.companions[id] = { ch };
    this.party.push(a);
    this.ponder();
    if (n) {
      n.dispose();
      this.npcs.splice(this.npcs.indexOf(n), 1);
    }
    S.quest();
    this.toast(`${ch.name} has joined you`, 'Click their portrait to give them orders, or double-click it to change their equipment');
    this.ui.dirty = true;
    return true;
  }
  dismiss(a) {
    const id = a.cid;
    this.companions[id] = { ch: a.ch, dead: a.dead };
    this.party.splice(this.party.indexOf(a), 1);
    a.dispose();
    this.set(id + 'Town', 1);
    this.set(id + 'In', 1);
    if (!a.dead) this.toTown(id);
    this.toast(
      a.dead ? `${a.name} is carried back to Vessen` : a.ch.hired ? `${a.name} goes back to the inn` : `${a.name} returns to Vessen`,
      a.dead ? 'Brother Anselm may be able to help' : '',
    );
    this.ui.dirty = true;
  }
  toTown(id) {
    if (!this.companions[id]?.ch.hired && this.levelId === 'town' && !this.npcs.some(n => n.npc === id))
      this.addNpc(generate('town', 1).npcs.find(q => q.id === id));
  }
  sendHome(id) {
    const n = this.npcs.find(q => q.npc === id);
    if (n && this.levelId !== 'town')
      setTimeout(() => {
        n.dispose();
        this.npcs = this.npcs.filter(q => q !== n);
        this.fx.dust(n.x, 0.5, n.z, 8);
      }, 600);
  }
  templeHeal() {
    for (const a of this.party)
      if (!a.dead) {
        a.ch.drained = 0;
        a.buffs = {};
        a.refresh();
        a.hp = a.maxhp;
      }
    S.heal();
    this.ui.dirty = true;
  }
  deadCompanion() {
    return this.party.find(p => p.dead) || Object.values(this.companions).find(c => c.dead);
  }
  /** What the oils cost: half for a party that left half of its pay for seed, once Odile has paid for the first time. */
  oils() {
    return this.flag('kind') && this.flags.px?.paid1 ? 150 : 300;
  }
  raise() {
    if (this.goldN < this.oils() || !this.deadCompanion()) return false;
    this.goldN -= this.oils();
    const p = this.party.find(q => q.dead);
    if (!p) {
      const [id, c] = Object.entries(this.companions).find(q => q[1].dead);
      c.dead = false;
      c.ch.ab.con = Math.max(3, c.ch.ab.con - 1);
      this.toTown(id);
    } else {
      p.dead = p.down = false;
      p.deadT = 0;
      p.ch.ab.con = Math.max(3, p.ch.ab.con - 1);
      p.refresh();
      p.hp = p.maxhp;
      const f = this.freeNear(this.hero.x + 1, this.hero.z);
      f && Object.assign(p, f);
    }
    S.heal();
    return true;
  }
  hostile(id) {
    const n = this.npcs.find(q => q.npc === id);
    if (!n) return;
    this.set(id + 'Fought', 1);
    const f = this.spawnFoe({ m: id, x: n.x, z: n.z, alert: true, rot: n.rot, boss: 1 });
    f.op = 1;
    if (this.flag(id + 'Shaken')) {
      f.hp = Math.round(f.maxhp * (id === 'founder' ? 0.7 : 0.75));
    }
    f.target = this.hero;
    n.dispose();
    this.npcs.splice(this.npcs.indexOf(n), 1);
    this.introduce(f);
    this.rally(f);
    for (const q of this.foes)
      if (q.hold) {
        q.hold = 0;
        q.alert = true;
      }
    S.roar();
    if (id === 'founder') {
      S.toll(1);
      this.fx.shake = 0.8;
      f.spec = 5;
    }
  }
  end(kind) {
    this.set('ending', kind);
    this.set('ended', 1);
    this.quest('main', 8);
    this.gainXP(5000);
    S.toll(kind === 'rope' ? 1 : 0.6);
    const L = [...pagesOf(this, kind), ...after(this, kind), ...epilogue(this, kind)];
    this.hush = true;
    this.enter('town');
    this.hush = false;
    this.playing = false;
    this.vista = 9;
    this.finale = 1;
    this.ui.ending(L, () => {
      this.finale = 0;
      this.endArrive();
      this.playing = true;
      this.save();
    });
  }
  talk(n) {
    if (['corvane', 'founder'].includes(n.npc) && this.tooFew()) return;
    if (n.sit !== 2) n.rotT = Math.atan2(this.lead.x - n.x, this.lead.z - n.z);
    if (n.npc === 'ysolde' && !this.flag('founderDead')) {
      this.log('She does not look away from the bell', 'dim');
      return;
    }
    const D = NPCS[n.npc];
    if (this.deed(n.npc) === 'ready') return this.ui.dialog(n.npc, 'orders');
    this.ui.dialog(n.npc, D.entry ? D.entry(this) : 'start');
  }
  markers() {
    this.gossip();
    for (const n of this.npcs)
      n.mark =
        {
          odile:
            this.q('main') === 0 ||
            (this.flag('ended') && !this.flag('paid')) ||
            this.earned().length > 0 ||
            (!this.flag('ended') &&
              ((this.q('main') >= 3 && !this.flags.px?.paid1) || (this.flag('corvaneDead') && !this.flags.px?.paid2))),
          joss: this.q('main') < 2 && this.party.length === 1,
          edda: this.q('tam') === 0 || this.q('tam') === 2,
          bastien: this.q('iron') === 0 || this.q('iron') === 2,
          anselm: this.q('isaude') === 0 || this.q('isaude') === 2,
          perpetua: this.q('ysolde') === 0 || this.q('ysolde') === 2 || (this.q('ysolde') === 1 && this.hasItem('letter1')),
          isaude: this.levelId !== 'town',
          corvin: this.levelId !== 'town',
          pell:
            this.practice() ||
            (this.q('pell') === 1 && !!this.flag('corvaneDead')) ||
            (this.q('pell') === 0 && !!this.flag('read_l5_1') && !this.flag('ended')),
          brannoc: !this.flag('brannocIn'),
          wren: !this.flag('wrenIn'),
          corvane: 1,
          founder: 1,
          jem: (this.deed('wick') === 'sent' && !this.flag('ended')) || (this.deed('wick') === 'rest' && !this.flag('jemGift')),
          choir: 1,
          wick: 1,
          odo: !this.deed('odo'),
          watch: 1,
          ysolde: !!this.flag('founderDead'),
        }[n.npc] ||
        n.npc.startsWith('x_') ||
        n.npc.endsWith(':place');
  }
  // ---- messages ----
  log(s, c = '') {
    this.ui.log(s, c);
  }
  toast(a, b) {
    this.ui.toast(a, b);
  }
  warn(s) {
    S.deny();
    this.ui.warn(s);
  }
  /** A hint is shown once. Its words are kept, so that "How to play" can show it again. A save from before that has only a 1 there, and learns the words when the hint comes up again. */
  hint(k, s, now = false) {
    if (this.drill) return; // Pell explains everything there.
    const was = this.hints[k];
    if (was) {
      if (was === 1) this.hints[k] = s;
      return;
    }
    this.hints[k] = s;
    this.ui.hint(s, now);
  }
  /** A character sees or hears something: a mark over their head, and a notice in the middle of the screen. */
  spot(a, text, quote = '') {
    a.speech = { s: '!', mark: 1, t: 9 };
    if (this.inFight) this.toast(text);
    else this.ui.notice(a, text, quote);
  }
  say(a, s) {
    if (s && a) {
      a.speech = { s, t: Math.max(7, 3 + s.length * 0.07) };
      this.log(`${a.name}: “${s}”`, 'say');
    }
  }
  banter(k) {
    const c = this.party.filter(p => p.cid && p.up && BANTER[p.cid]?.[k]);
    if (!c.length) return;
    if (k === 'low') {
      if (this.time < (this.lowT || 0)) return;
      this.lowT = this.time + 45;
    }
    const a = rnd.pick(c);
    this.say(a, BANTER[a.cid][k]);
  }
  // ---- saving ----
  /** Which of the three games is played now, or goes on with "Continue". */
  static get at() {
    return (Game.now ||= (() => {
      let n = 0;
      try {
        n = +localStorage.getItem(CHOSEN);
      } catch {
        /* no saves at all */
      }
      return GAMES.includes(n) ? n : 1;
    })());
  }
  static choose(n) {
    Game.now = n;
    try {
      localStorage.setItem(CHOSEN, String(n));
    } catch {
      /* full or refused */
    }
  }
  /** What a save is called in the browser and in a file. Those of the first game have the names that the only one had before. */
  static name(k = 'auto', n = Game.at) {
    return (n > 1 ? n + '.' : '') + k;
  }
  /** The names of all saves of all three games, or of one. */
  static names(n) {
    return (n ? [n] : GAMES).flatMap(n => SLOTS.map(([k]) => Game.name(k, n)));
  }
  /** Which game a name belongs to, and which of its saves it is. */
  static partOf(name) {
    const [, n, k] = /^(?:(\d)\.)?(\w+)$/.exec(name);
    return [+n || 1, k];
  }
  /** What the player reads for it. */
  static label(name) {
    const [n, k] = Game.partOf(name);
    return `${SLOTS.find(q => q[0] === k)[1]} of Game ${n}`;
  }
  static vacant(n) {
    return !Game.names(n).some(Game.raw);
  }
  /** The game that a new one gets: the first empty one, or null if the player has to choose. */
  static fresh() {
    return Game.vacant(Game.at) ? Game.at : GAMES.find(Game.vacant) || null;
  }
  /** If the game chosen now has no autosave, "Continue" goes on with the newest one there is. */
  static pickAnother() {
    if (Game.raw(Game.name())) return;
    const [q] = GAMES.map(n => ({ n, s: Game.peek(Game.name('auto', n)) }))
      .filter(q => q.s)
      .sort((a, b) => b.s.when - a.s.when);
    if (q) Game.choose(q.n);
  }
  /** Which of the three a saved game belongs to: where it is played already, or `n` if that has no other game, or an empty one. */
  static placeFor(s, n = Game.at) {
    const auto = n => Game.peek(Game.name('auto', n)),
      here = Game.raw(Game.name('auto', n));
    if (!here || auto(n)?.seed === s.seed) return n;
    return GAMES.find(m => auto(m)?.seed === s.seed) || GAMES.find(Game.vacant) || n;
  }
  /** Deletes the saves that the player made. */
  static dropSaves(n = Game.at) {
    for (const k of ['1', '2', '3']) localStorage.removeItem('ninthbell.' + Game.name(k, n));
  }
  /** Deletes a game with all of its saves. */
  static erase(n) {
    for (const k of Game.names(n)) localStorage.removeItem('ninthbell.' + k);
    // Only then: the game that is being played keeps its place, also if it has no autosave.
    if (n === Game.at) Game.pickAnother();
  }
  /** The saves belong to the window in which a game was last begun or loaded. It writes a name of its own beside them, and returns it. */
  static claim() {
    const me = [...crypto.getRandomValues(new Uint32Array(2))].join('-'); // Not Math.random, which gives the tests the same dungeons every time.
    try {
      localStorage.removeItem(OWNER);
      localStorage.setItem(OWNER, me);
    } catch {
      /* full or refused: then nobody owns them, and no window is stopped */
    }
    return me;
  }
  /** Whether this window may still save. If the game has gone on in another one, this one stops for good, so that it cannot save over it. */
  mine() {
    if (!this.me) return true;
    let who = null;
    try {
      who = localStorage.getItem(OWNER);
    } catch {
      /* no saves at all */
    }
    if (!this.elsewhere && (who === null || who === this.me)) return true;
    this.playing = false;
    if (!this.elsewhere) {
      this.elsewhere = true;
      this.ui.closeAll(true);
      this.ui.open('elsewhere');
    }
    return false;
  }
  /** A save the player asked for, which says so if it cannot be done. */
  trySave(slot) {
    if (!this.mine()) return false;
    if (!this.hero?.up || this.over) {
      this.warn(`The game cannot be saved while ${this.hero.name} is down`);
      return false;
    }
    if (this.drill) {
      this.warn('The game was saved before the practice fight, and nothing in the fight is kept');
      return false;
    }
    // The autosave goes along, so that both are always of the same game.
    return this.save() && (!slot || this.save(slot));
  }
  /** The whole game as it is saved. */
  record() {
    this.capture();
    const P = a => ({ cid: a.cid, ch: a.ch, hp: a.hp, dead: a.dead });
    return {
      v: 1,
      when: Date.now(),
      name: this.hero.name,
      cls: this.hero.ch.cls,
      level: this.hero.ch.level,
      place: LEVELS[this.levelId].n,
      party: this.party.map(P),
      companions: this.companions,
      flags: this.flags,
      quests: this.quests,
      levels: this.levels,
      pack: this.pack,
      gold: this.goldN,
      levelId: this.levelId,
      pos: { x: this.hero.x, z: this.hero.z },
      seed: this.seed,
      diffId: this.diffId,
      found: [...this.found],
      stats: this.stats,
      hints: this.hints,
      shops: this.shops,
      time: this.time,
      lore: this.lore,
      mode: this.mode,
      ...(this.journey && { journey: this.journey, kept: this.kept }),
    };
  }
  save(slot = 'auto') {
    // Nothing of the practice fight is kept. The game was saved before it.
    if (this.failed || !this.mine() || !this.hero?.up || this.over || !this.world || this.drill || this.unfolding) return false;
    const s = this.record();
    try {
      const t = JSON.stringify(s);
      localStorage.setItem('ninthbell.' + Game.name(slot), t);
      Game.alsoThere(slot, s, t);
      holdOn();
      if (slot === 'auto') this.savedT = this.time;
      return true;
    } catch (e) {
      this.warn('The game could not be saved');
      return false;
    }
  }
  /** Every saved game as the text of a file, and what is in such a text: { games } by name, { guest } for a party that travels, or { why } if it is of no use. */
  static toFile(only = Game.names()) {
    return pack(DEEP, Object.fromEntries(only.map(k => [k, Game.raw(k)]).filter(q => q[1])));
  }
  static fromFile(text) {
    const P = unpack(PARTY, text).saves;
    if (P) {
      const guest = read(P.party);
      return guest ? { guest } : { why: 'The party in this file cannot be read.' };
    }
    const { saves, why } = unpack(DEEP, text),
      games = {};
    if (why) return { why };
    for (const k of Game.names())
      try {
        const raw = JSON.parse(saves[k]),
          s = plain(raw);
        // The explored part of a map is written in signs from 0 to o, two of which `plain` takes out. Nothing shows this text on a page.
        for (const id in s?.levels) {
          const t = raw.levels[id]?.known;
          if (typeof t === 'string' && [...t].every(c => c >= '0' && c <= 'o')) s.levels[id].known = t;
        }
        if (readable(s)) games[k] = s;
      } catch {
        /* this slot is empty or broken */
      }
    return Object.keys(games).length ? { games } : { why: 'The saved games in this file cannot be read.' };
  }
  /** Puts them where they were. What the file does not have stays as it is. */
  static restore(games) {
    holdOn();
    Game.claim();
    try {
      for (const k in games) localStorage.setItem('ninthbell.' + k, JSON.stringify(games[k]));
      return true;
    } catch {
      return false;
    }
  }
  /** The same save as a file in the save folder, if there is one: see pixel/folder.js. */
  static alsoThere(part, s, text) {
    if (folder.how !== 'off')
      mirror({ kind: DEEP, seed: s.seed, part, name: s.name, level: s.level, place: s.place, when: s.when, saves: { auto: text } });
  }
  /** The saves of this version that lie in it. */
  static folderFiles() {
    return folder.files.filter(q => q.kind === DEEP);
  }
  /** The game chosen now as it went on somewhere else that shares the folder, if it did. */
  static newer() {
    const s = Game.peek(Game.name());
    return s && newerThan(DEEP, s.seed, s.when);
  }
  /** A save from the folder becomes the autosave of the game it belongs to. Returns whether it is saved. */
  static loadFile(f) {
    const s = Game.fromFile(f.text).games?.auto;
    if (!s || !Game.settleIn(s)) return false;
    settled(f);
    return true;
  }
  /** A single game from outside becomes the autosave of game `n`. The one that was there is kept as the earlier one. Returns whether it is saved. */
  static settleIn(s, n = Game.placeFor(s)) {
    if (!readable(s) || !Game.setAside(n)) return false;
    if (!Game.restore({ [Game.name('auto', n)]: s })) return false;
    Game.choose(n);
    return true;
  }
  /** Where the newest saved game is that a party left for the pixel version, as its name and that game. If there is none, the autosave that the party gets, and null. */
  static homeOf(r) {
    const L = Game.names()
      .map(k => [k, Game.peek(k)])
      .filter(([, s]) => s && s.journey === r.journey);
    return L.sort((a, b) => b[1].when - a[1].when)[0] || [Game.name('auto', Game.fresh() || Game.at), null];
  }
  /** What is saved under a name, as it is, or null. */
  static raw(slot) {
    try {
      return localStorage.getItem('ninthbell.' + slot) || null;
    } catch {
      return null;
    }
  }
  /** The saved game in a slot, or null if there is none or it cannot be read. */
  static peek(slot) {
    try {
      const s = JSON.parse(Game.raw(slot));
      return readable(s) ? s : null;
    } catch {
      return null;
    }
  }
  /** Whether something lies in a slot that cannot be read. */
  static broken(slot) {
    return !!Game.raw(slot) && !Game.peek(slot);
  }
  /** Keeps the autosave when another is about to take its place. Returns whether nothing is lost now. */
  static setAside(n = Game.at) {
    const t = Game.raw(Game.name('auto', n));
    if (t)
      try {
        localStorage.setItem('ninthbell.' + Game.name('before', n), t);
      } catch {
        return false; /* full */
      }
    return true;
  }
  /** After a save has been loaded: it becomes the autosave of the game it belongs to, and what was there is kept as the earlier one. A different game that lay among the saves of this one gets an empty place, so that both go on side by side. */
  takeOver(name, text, n) {
    const [from, k] = Game.partOf(name);
    Game.choose(n);
    if (k === 'auto') return;
    if (!Game.setAside(n)) {
      // The autosave stays as it is until there is room, and the next one says so.
      this.warn('The browser has no room to keep the autosave from before. Save the games to a file');
      return;
    }
    try {
      localStorage.setItem('ninthbell.' + Game.name('auto', n), text);
      if (k === 'before' && from !== n) localStorage.removeItem('ninthbell.' + name);
    } catch {
      /* full: the next autosave says so */
    }
  }
  /** Loads the game that is saved under a name. Returns false if that cannot be done. One that cannot be read leaves the game that is being played alone, and one that fails on the way leaves none. What is saved stays as it is. */
  load(slot = Game.name()) {
    const s = Game.peek(slot);
    if (!s) return false;
    const text = Game.raw(slot),
      n = Game.partOf(slot)[1] === 'auto' ? Game.partOf(slot)[0] : Game.placeFor(s, Game.partOf(slot)[0]);
    try {
      this.unfolding = true;
      this.unfold(s);
      this.takeOver(slot, text, n);
      this.unfolding = false;
      return true;
    } catch (e) {
      this.unfolding = false;
      console.error(e);
      this.playing = false;
      try {
        this.reset();
      } catch (q) {
        console.error(q);
        Object.assign(this, { world: null, party: [], foes: [], thralls: [], npcs: [], items: [] });
      }
      return false;
    }
  }
  unfold(s) {
    refreshText(s, SPELLS);
    this.ui.closeAll(true);
    this.over = false;
    this.playing = false;
    this.reset();
    Object.assign(this, {
      flags: s.flags,
      quests: s.quests,
      levels: s.levels,
      companions: s.companions,
      pack: s.pack,
      goldN: s.gold,
      seed: s.seed,
      diffId: s.diffId,
      found: new Set(s.found),
      stats: s.stats,
      hints: s.hints,
      shops: s.shops || {},
      time: s.time || 0,
      lore: s.lore || {},
      mode: s.mode || 'turns',
      journey: typeof s.journey === 'string' ? s.journey : null,
      kept: is(s.kept) ? s.kept : null,
    });
    this.party = s.party.map(p => {
      const a = new Actor(this, 'party', {
        ch: p.ch,
        cid: p.cid,
        x: 0,
        z: 0,
        hp: p.dead ? p.hp : Number.isFinite(p.hp) ? Math.max(1, p.hp) : 1,
      });
      if (p.dead) {
        a.dead = true;
        a.deadT = 1;
      }
      if (p.cid) this.companions[p.cid] = { ch: p.ch };
      return a;
    });
    if (s.bar) this.hero.ch.bar ||= s.bar;
    for (const a of this.party) {
      this.addCantrips(a);
      this.addTrade(a);
      if (a.ch.bar && !a.ch.off)
        a.ch.off = [...skillsOf(a.ch), ...Object.keys(a.ch.memo || {})].filter(k => !a.ch.bar.some(b => b.id === k));
    }
    this.oweSpells(this.hero);
    if ((this.hasItem('letter2') || this.hasItem('letter3')) && this.q('ysolde') < 2) this.quests.ysolde = 2;
    this.enter(s.levelId, s.pos);
    this.play();
    this.ponder();
    this.markers();
    return true;
  }
  // ---- frame ----
  tick(rdt) {
    rdt = Math.min(rdt, 0.05);
    const stop = !this.playing || this.paused || this.modal || !!this.intro;
    if (this.intro) this.introTick(rdt);
    this.campTick();
    if (this.playing) this.speakUp();
    let dt = stop ? 0 : rdt;
    this.rdt = rdt;
    if (this.inFight) dt *= this.opt.speed || 1;
    if (this.slow > 0) {
      this.slow -= rdt;
      dt *= 0.3;
    }
    if (!this.world) return;
    // A fast fight is worked out in steps no longer than usual, or somebody could walk or shoot past what is in the way. What opens or pauses in one step holds back the next.
    for (let n = Math.ceil(dt / 0.05 - 1e-9), i = 0; i < n; i++) {
      if (i && (!this.playing || this.paused || this.modal || this.intro)) break;
      this.sim(dt / n);
    }
    const W = this.world,
      h = this.lead;
    U.uTime.value += rdt;
    for (const a of [...this.party, ...this.npcs, ...this.foes, ...this.thralls]) {
      if (a.dead && a.deadT >= 1 && a.foe && !a.boss) {
        if (a.sink === undefined && (a.corpse = (a.corpse || 0) + dt) > 40) a.sink = 0;
      }
      this.poseActor(a, this.intro?.a === a || this.camping ? rdt : stop && a !== h ? 0 : dt || (stop ? 0 : rdt));
      if (a.speech) {
        a.speech.t -= rdt;
        if (a.speech.t <= 0) a.speech = null;
      }
    }
    if (this.foes.some(f => f.sink > 1)) {
      for (const f of this.foes) if (f.sink > 1) f.dispose();
      this.foes = this.foes.filter(f => !(f.sink > 1));
    }
    for (const i of this.items) {
      i.mesh.visible = W.sees(i.x, i.z);
      if (i.glow && i.mesh.visible && Math.random() < rdt * 9)
        this.fx.A.add({
          x: i.x + rnd.f(-0.15, 0.15),
          y: 0.05,
          z: i.z + rnd.f(-0.15, 0.15),
          vx: 0,
          vy: rnd.f(0.4, 0.9),
          vz: 0,
          c0: new THREE.Color(i.glow).multiplyScalar(1.4),
          c1: new THREE.Color(i.glow).multiplyScalar(0.2),
          s0: 0.06,
          s1: 0.01,
          life: 1.1,
        });
    }
    W.update(rdt);
    if (dt) this.fx.wards([...this.party, ...this.foes, ...this.thralls], dt, W);
    this.fx.update(this.camping ? rdt : dt, rdt, W, this.focus);
    const wide = this.frame(h, rdt),
      town = this.levelId === 'town',
      eye = town ? 2.7 : 0.6,
      z = (this.zc = damp(
        this.zc || wide,
        wide * (town ? 1.3 : this.levelId === 'l6' ? 1.25 : 1),
        this.still ? 1e3 : this.fight ? 4 : 8,
        rdt,
      )),
      sk = this.still ? 0 : this.fx.shake * (this.opt.shake ?? 1),
      q = this.time * 40;
    const CAM = (this.camV ||= CAM0.clone());
    CAM.copy(town ? CAMT : CAM0);
    if (this.levelId === 'l6') CAM.copy(CAMB);
    U.uCutR.value = town ? 6.4 : 4.2;
    U.uGrid.value = this.opt.grid ?? 1;
    this.cam.position.set(
      this.focus.x + CAM.x * z + Math.sin(q) * sk * 0.25,
      eye + CAM.y * z + Math.sin(q * 1.3) * sk * 0.25,
      this.focus.z + CAM.z * z,
    );
    this.cam.lookAt(this.focus.x + Math.sin(q * 1.1) * sk * 0.1, eye, this.focus.z);
    if (this.vista > 0) this.arrive(rdt);
    this.cam.updateMatrixWorld();
    U.uFocus.value.set(h.x, 0.9, h.z);
    this.lights(rdt);
    this.mist.update(rdt, this, this.camping ? rdt : dt);
    {
      const u = this.grade.uniforms;
      u.heat.value = this.mist.heat;
      u.ht.value = U.uTime.value % 628;
      u.asp.value = this.cam.aspect;
    }
    this.rings();
    this.lootRings();
    this.outlines();
    this.selRing.visible = (this.party.length > 1 || !!this.fight) && h.up;
    this.selRing.position.set(h.x, W.floorY(h.x, h.z) + 0.03, h.z);
    if (!this.modal && this.playing) this.pick();
    this.grade.uniforms.t.value = (U.uTime.value * 7) % 10;
    const low = h.hp / h.maxhp;
    this.grade.uniforms.hurt.value = damp(
      this.grade.uniforms.hurt.value,
      h.down ? 1 : low < 0.3 ? 0.55 + (this.still ? 0 : Math.sin(this.time * 4) * 0.12) : 0,
      5,
      rdt,
    );
    this.ui.frame(rdt);
  }
  sim(dt) {
    this.time += dt;
    this.drillTick(dt);
    this.runTasks();
    this.live = [...this.party, ...this.foes, ...this.thralls, ...this.npcs].filter(a => !a.dead && !a.down);
    for (const p of this.party) for (const k of WAITS) if (p[k] > 0) p[k] -= this.slowly(dt);
    if (this.turns) {
      this.turnTick(dt);
      this.watchFight(dt);
      return;
    }
    // Nobody strikes before the first round of the practice fight, or it would be half over before the first line of the lesson.
    if (this.mode === 'turns' && this.drilling()) {
      this.watchFight(dt);
      return;
    }
    for (const a of [...this.party, ...this.foes, ...this.thralls]) if (!a.dead) this.tickActor(a, dt);
    this.partyTick(dt);
    for (const f of [...this.thralls]) if (!f.dead) this.aiThrall(f, dt);
    const h = this.lead;
    for (const f of this.foes)
      if (
        !f.dead &&
        (f.alert || Math.abs(f.x - this.hero.x) + Math.abs(f.z - this.hero.z) < 30 || Math.abs(f.x - h.x) + Math.abs(f.z - h.z) < 30)
      )
        this.aiFoe(f, dt);
    for (const a of this.live) this.move(a, dt);
    this.separate(dt);
    this.tickZones(dt);
    this.senses(dt);
    this.watchFight(dt);
  }
  /** What the party can see, whether there is still a fight, and everything else that is checked a few times a second. */
  watchFight(dt) {
    const h = this.lead;
    this.fovT = (this.fovT || 0) - dt;
    if (this.fovT <= 0) {
      this.fovT = 0.11;
      if (this.world.fov(this.party.filter(a => a.up))) this.ui.mapDirty = true;
      for (const f of this.foes) if (f.lost && this.world.sees(f.x, f.z)) f.lost = 0;
      const near = this.foes.filter(
        f => !f.dead && f.alert && !f.lost && !(f.fear > 0) && (f.boss || this.party.some(p => !p.dead && dist(f, p) < 14)),
      );
      if (!this.inFight || near.some(f => f.boss) || this.threat()) {
        this.seenT = this.time;
        if (this.turns) this.turns.seen = this.turns.n;
      }
      const T = this.turns,
        quiet = this.inFight && !this.drill && (T ? T.n - T.seen > 1 : this.time - this.seenT > QUIET);
      if (quiet) for (const f of near) f.lost = 1;
      // A skeleton that is turned in the practice fight does not end it. It comes back soon.
      const fight = (near.length > 0 && !quiet) || (this.inFight && this.drilling());
      if (fight !== this.inFight) {
        if (fight) {
          this.inFight = true;
          this.openFight();
          this.wantPause = this.time > (this.calmT || 0) + 4 || !this.calmT;
          setDanger(this.bossFight() ? 1 : 0.75);
        } else this.endFight();
      }
      if (!fight && h.up && !this.ui.modal()) {
        const q = this.items.find(i => i.item?.quest && dist(i, h) < 2.4 && this.world.sees(i.x, i.z));
        if (q) this.take(q);
      }
      if (!fight && this.party.some(p => p.down && !p.dead) && this.party.some(p => p.up)) {
        if ((this.upT = (this.upT || 0) + 1) > 14) {
          this.upT = 0;
          this.endFight();
        }
      } else this.upT = 0;
      if ((this.mkT = (this.mkT || 0) + 1) % 8 === 0) this.markers();
      this.wall();
      this.watch();
      this.notice();
      if (!this.inFight && this.time - this.savedT > 180) {
        this.savedT = this.time;
        this.save();
      }
    }
  }
  render() {
    if (this.world && !this.held) this.comp.render();
  }
  /**
   * Prepares the shaders of a scene before it is first drawn, and counts them on the loading screen. Drawing it at once would stop the page until all of them are ready.
   * `more` is other work that belongs to the first picture. Each piece of it counts as one.
   */
  async warm(scene = this.scene, cam = this.cam, more = []) {
    const r = this.renderer,
      m = scene === this.scene && this.hero?.rig.mat,
      known = (this.warmed ||= new WeakSet()),
      gl = r.getContext();
    this.held = true;
    // A browser that cannot say which are ready answers nothing until it has finished all that it was given. It is given them one by one, or the bar would stand still and then jump.
    const single = !gl.getExtension('KHR_parallel_shader_compile'),
      late = new Set(),
      link = p => {
        if (late.delete(p)) gl.linkProgram(p);
      };
    // The shaders depend on what is drawn into, so this has to be what the first pass draws into.
    const start = o => {
      r.setRenderTarget(this.comp.readBuffer);
      if (single)
        gl.linkProgram = p => {
          late.add(p);
        };
      try {
        r.compile(o, cam, scene);
      } finally {
        delete gl.linkProgram;
        r.setRenderTarget(null);
      }
    };
    try {
      start(scene);
      // People fade in and out of sight, and see-through people have a shader of their own, the same one for everybody.
      if (m) {
        const v = m.transparent,
          see = t => {
            m.transparent = t;
            m.needsUpdate = true;
          };
        see(!v);
        start(this.hero.rig.group);
        see(v);
      }
      let left = (r.info.programs || []).filter(p => !known.has(p)),
        n = 0,
        seen = performance.now();
      const all = left.length + more.length;
      // The page gets a turn in between, so that the bar moves.
      const step = async () => {
        this.ui.progress?.(++n, all);
        if (performance.now() - seen > 30) {
          await breath();
          seen = performance.now();
        }
      };
      this.ui.progress?.(0, all);
      if (all) await breath();
      while (left.length) {
        const done = single ? [left[0]] : left.filter(p => p.isReady());
        if (!done.length) {
          await new Promise(f => setTimeout(f, 15));
          continue;
        }
        left = left.filter(p => !done.includes(p));
        for (const p of done) {
          link(p.program);
          p.getUniforms();
          known.add(p);
          await step();
        }
      }
      for (const f of more) {
        f();
        await step();
      }
    } finally {
      for (const p of [...late]) link(p);
      this.held = false;
    }
  }
}
/** Lets the page show what has changed. */
const breath = () => new Promise(f => requestAnimationFrame(() => setTimeout(f)));
const PARTS = [
  Doorway,
  Deeds,
  Marks,
  Oddrooms,
  Combat,
  Feats,
  Casting,
  Goods,
  Turns,
  Orders,
  Scenes,
  Battle,
  Tactics,
  Camp,
  Champions,
  Renown,
  Learned,
  Speech,
  Saga,
  Inn,
  Drill,
  Bells,
  Measure,
  ByKey,
];
for (const M of PARTS) Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(M));

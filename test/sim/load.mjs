// Builds the game for Node with a fake DOM and a virtual clock.
import esbuild from 'esbuild';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { pathToFileURL, fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)),
  noop = () => {};
export const clock = {
  t: 0,
  q: [],
  run(dt) {
    this.t += dt * 1000;
    for (let n = 0; n < 500; n++) {
      const i = this.q.findIndex(e => e.at <= this.t);
      if (i < 0) return;
      const e = this.q.splice(i, 1)[0];
      e.f(...e.a);
    }
  },
};
// Levels are generated at random, and a few leave no room for what a test sets up. A release waits for the tests, so
// under the test runner every run plays the same levels. SEED=7 npm test tries others. Simulated campaigns stay random.
function sameDice() {
  let s = +(process.env.SEED || 1) >>> 0;
  Math.random = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Sculpting every face, tree and texture took nine tenths of the time of these tests, and hardly any of them looks at the
// result. The code that asks for the shapes still runs in full. A test that examines a finished model loads { shapes: true }.
const ROUGH = {
  'builder.js': 'Builder.prototype.add = function () { return this; };',
  'sculpt.js': 'sculpt = sheet = tube = () => new THREE.BoxGeometry(1, 1, 1);',
  'world.js': 'Surf.prototype.v = () => 0;',
  'gfx.js': '{ const full = tex; tex = name => full(name, 8); }',
};
const rough = {
  name: 'rough',
  setup(b) {
    b.onLoad({ filter: /[\\/]src[\\/](builder|sculpt|world|gfx)\.js$/ }, a => ({
      contents: fs.readFileSync(a.path, 'utf8') + '\n' + ROUGH[path.basename(a.path)],
      loader: 'js',
    }));
  },
};
export async function load({ shapes = false, entry = 'entry.js', plugins = [] } = {}) {
  if (process.env.NODE_TEST_CONTEXT) sameDice();
  const out = path.join(os.tmpdir(), `ninthbell-sim-${process.pid}.mjs`);
  await esbuild.build({
    entryPoints: [path.join(here, entry)],
    bundle: true,
    format: 'esm',
    outfile: out,
    logLevel: 'error',
    sourcemap: 'inline',
    plugins: [
      ...plugins,
      ...(shapes ? [] : [rough]),
      {
        name: 'shim',
        setup(b) {
          b.onResolve({ filter: /^three$/ }, a => ({
            path: a.importer.endsWith('shim-three.js')
              ? path.join(here, '../../node_modules/three/build/three.module.js')
              : path.join(here, 'shim-three.js'),
          }));
          b.onResolve({ filter: /^real-three$/ }, () => ({ path: path.join(here, '../../node_modules/three/build/three.module.js') }));
          b.onResolve({ filter: /examples\/jsm/ }, () => ({ path: path.join(here, 'shim-pass.js') }));
        },
      },
    ],
  });
  const el = () => ({
    style: {},
    classList: { add: noop, remove: noop, toggle: noop },
    appendChild: noop,
    append: noop,
    remove: noop,
    addEventListener: noop,
    set textContent(v) {},
    getContext: () => null,
  });
  const store = {};
  Object.assign(globalThis, {
    window: globalThis,
    innerWidth: 1600,
    innerHeight: 900,
    devicePixelRatio: 1,
    addEventListener: noop,
    document: { getElementById: el, createElement: el },
    localStorage: {
      getItem: k => store[k] ?? null,
      setItem: (k, v) => {
        store[k] = v;
      },
      removeItem: k => {
        delete store[k];
      },
    },
  });
  // The game seeds its dice from the clock as well, so the clock stands still while the game loads.
  const now = Date.now;
  if (process.env.NODE_TEST_CONTEXT) Date.now = () => 0;
  const m = await import(pathToFileURL(out).href);
  Date.now = now;
  fs.unlinkSync(out);
  globalThis.setTimeout = (f, ms = 0, ...a) => {
    clock.q.push({ at: clock.t + ms, f, a });
    return 0;
  };
  globalThis.clearTimeout = noop;
  return m;
}
/** A UI that records what it is told and never blocks. */
export function fakeUI() {
  const h = {
    logs: [],
    errors: [],
    modal: () => false,
    fade: (t, f) => f(),
    endFade: noop,
    dialog: noop,
    log(s, c) {
      this.logs.push(s);
      this.onlog?.(s, c);
    },
    open(p) {
      this.last = p;
      // Nobody is there to choose, so the party simply opens the door.
      if (p === 'door') this.g.goIn();
    },
    ending(k, d) {
      this.ended = 1;
      d();
    },
    identify(f) {
      const i = this.g.pack.find(i => !i.known);
      if (i) f(i);
    },
  };
  return new Proxy(h, {
    get: (o, k) => (k in o ? o[k] : noop),
    set: (o, k, v) => {
      o[k] = v;
      return true;
    },
  });
}

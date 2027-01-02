// The whole pixel game without a browser: a stand-in for the page, the clock, the pointer and the keys. `import` it before anything from pixel/.
const on = {},
  listen = (t, f) => {
    (on[t] ||= []).push(f);
  };
let next = null,
  t = 1000;
/** The time that really goes by, for a test that measures how long something takes. */
export const realNow = performance.now.bind(performance);
// The page has one clock, as in a browser. With the real one, a game that took more than a second to load began a frame late, and every picture after it was another one.
performance.now = () => t;
/** `paint(name, args, pen)` hears of everything that is painted on the screen itself. */
export const spy = { paint: null };
const sheet = main => {
  const pen = new Proxy(
    {},
    {
      get: (o, k) =>
        k in o
          ? o[k]
          : k === 'getImageData' || k === 'createImageData'
            ? (...a) => ({ data: new Uint8ClampedArray(a.at(-2) * a.at(-1) * 4) })
            : (...a) => {
                if (main) spy.paint?.(k, a, o);
                return { addColorStop() {} };
              },
      set: (o, k, v) => {
        o[k] = v;
        return true;
      },
    },
  );
  return {
    width: 480,
    height: 270,
    style: {},
    getContext: () => pen,
    addEventListener: main ? listen : () => {},
    setPointerCapture() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 480, height: 270 }),
  };
};
/** What lies in the browser, what was asked in a window of the browser, what has been said to a screen reader, and whether the system asks for less motion. */
export const saved = {},
  asked = { answer: '' },
  spoken = [],
  system = { still: false, touch: false };
const main = sheet(true),
  region = {
    append(q) {
      spoken.push(q.textContent);
    },
    children: [],
  };
Object.assign(globalThis, {
  document: {
    getElementById: id => (id === 'say' ? region : main),
    createElement: k => (k === 'canvas' ? sheet(false) : { style: {}, click() {}, remove() {} }),
    addEventListener: listen,
    hidden: false,
  },
  matchMedia: q => ({ matches: /reduced-motion/.test(q) ? system.still : system.touch }),
  addEventListener: listen,
  prompt: () => asked.answer,
  requestAnimationFrame: f => {
    next = f;
  },
  innerWidth: 960,
  innerHeight: 540,
  devicePixelRatio: 1,
  window: globalThis,
  ImageData: class {
    constructor(w, h) {
      this.data = new Uint8ClampedArray(w * h * 4);
      this.width = w;
      this.height = h;
    }
  },
  localStorage: {
    getItem: k => saved[k] ?? null,
    setItem: (k, v) => {
      saved[k] = v;
    },
    removeItem: k => {
      delete saved[k];
    },
  },
});
let D = null;
/** Starts the game, on its title. */
export async function begin() {
  D = await import('../pixel/draw.js');
  await import('../pixel/view.js');
  await frame(2);
  return globalThis.bell;
}
/** Lets time go by. The words of the last picture are in `words()`. */
export async function frame(n = 1, ms = 50) {
  for (let i = 0; i < n; i++) {
    const f = next;
    D.ui.words = [];
    f((t += ms));
    await new Promise(r => setImmediate(r));
  }
}
export const words = () => D.ui.words.map(q => q.s),
  see = s => words().some(q => (s instanceof RegExp ? s.test(q) : q.includes(s)));
const CODES = { ' ': 'Space', Enter: 'Enter', Escape: 'Escape', Tab: 'Tab' };
/** Presses a key and lets it go. `more` can give its place on the keyboard as `code`, or `shiftKey`. */
export async function key(k, more = {}) {
  const e = {
    key: k,
    code: more.code || CODES[k] || (/^[a-z]$/i.test(k) ? 'Key' + k.toUpperCase() : /^\d$/.test(k) ? 'Digit' + k : k),
    repeat: false,
    preventDefault() {},
    ...more,
  };
  for (const f of on.keydown) f(e);
  await frame();
  for (const f of on.keyup) f(e);
  await frame();
}
const point = (type, x, y, pointerType = 'mouse') => {
  for (const f of on[type]) f({ type, clientX: x, clientY: y, pointerType, isPrimary: true, button: 0, pointerId: 1, preventDefault() {} });
};
/** A finger that comes down and is lifted again. */
export async function tap(x, y) {
  point('pointerdown', x, y, 'touch');
  await frame();
  point('pointerup', x, y, 'touch');
  await frame(2);
}
export async function hover(x, y) {
  point('pointermove', x, y);
  await frame();
}
export async function click(x, y) {
  await hover(x, y);
  point('pointerdown', x, y);
  point('pointerup', x, y);
  await frame(2);
}
/** The button with these words on it, or the topmost one with this tip. */
export const button = s =>
  typeof s === 'function'
    ? D.ui.hot.findLast(s)
    : D.ui.hot.findLast(
        b =>
          b.fn &&
          D.ui.words.some(
            q => q.s.includes(s) && q.x >= b.x - 1 && q.y >= b.y - 1 && q.x + q.w <= b.x + b.w + 1 && q.y < b.y + b.h && b.w < 470,
          ),
      );
/** A button by what it does and its key, as in "(T)alents", where the two are written apart. */
export const named = s => D.ui.hot.findLast(b => b.s === s);
export async function push(s) {
  const b = button(s) || named(s);
  if (!b) throw new Error(`There is no button "${s}" among: ${words().join(' | ')}`);
  await click(b.x + 4, b.y + 4);
}
/** The page is hidden behind another one, or seen again. */
export function tabbed(hidden) {
  document.hidden = hidden;
  for (const f of on.visibilitychange) f();
}
/** Waits until the dice of a new character lie still. */
export async function settle() {
  while (!button('Roll again')) await frame();
  await frame(12);
}
/** Plays until nobody moves any more. */
export async function rest() {
  await frame(2);
  for (let i = 0; i < 900 && globalThis.bell.busy; i++) {
    await frame();
    if (i % 40 === 39) await key('Enter');
  }
  await frame(2);
}
/** Goes on with this game, as if it had been the saved one. */
export async function playOn(S) {
  const B = globalThis.bell;
  B.game.start(S.party[0]);
  B.game.act(q => {
    for (const k in q) delete q[k];
    Object.assign(q, S);
  });
  B.game.resume();
  await frame(2);
  return B.S;
}
/** Leads through every kind of screen and calls `visit(name)` on each. */
export async function tour(visit) {
  const B = globalThis.bell,
    Saga = await import('../pixel/saga.js'),
    Skills = await import('../pixel/skills.js'),
    Town = await import('../pixel/town.js'),
    Growth = await import('../pixel/growth.js'),
    { opt, tree, settings, beside } = await import('../pixel/screens.js'),
    { journal } = await import('../pixel/journal.js'),
    { sheet } = await import('../pixel/character.js'),
    { game } = await import('./sim/games.mjs');
  void beside;
  const at = async s => {
      await frame(3);
      await visit(s);
    },
    four = ['fighter', 'thief', 'cleric', 'mage'];
  await at('title');
  await push('How to play');
  for (const s of ['The game', 'The halls', 'Fights', 'The dice', 'Magic', 'Vessen', 'Keys']) {
    await push(s);
    await at(`How to play, ${s}`);
  }
  await key('Escape');
  await push('Settings');
  await at('settings');
  await push('Backup');
  await at('backup');
  await key('Escape');
  await key('Escape');
  await push('Help');
  await at('help');
  await push('About');
  await at('about');
  await key('Escape');
  await key('Escape');
  settings(false);
  B.game.create();
  await at('opening');
  while (!button('Choose for me')) await key('Enter');
  await at('dice rolling');
  await settle();
  await at('new character');
  for (const s of ['Paladin', 'Elf', 'Gnome', 'Multi-class', 'Fighter/Mage', 'Strength', 'Dexterity', 'Single class']) {
    await push(s);
    await settle();
    await at(s);
  }
  await push('Choose for me');
  await settle();
  await push('Begin');
  await at('game setup');
  await push('Start');
  await at('arrival');
  const S = game(1, four, 100);
  S.flags.spoke_innkeeper = 9;
  for (const m of S.party) m.points = 1;
  await playOn(S);
  await at('street');
  for (const k of ['inn', 'hire', 'school', 'shop', 'forge', 'chapel', 'gate', 'board']) {
    Town.openPlace(k);
    await at(k);
    for (let i = 0; i < 2; i++) {
      await key('ArrowRight');
      await at(`${k}, another choice`);
    }
  }
  B.S.gold = 900;
  Town.openPlace('shop');
  await at('shop with gold');
  Town.openPlace('forge');
  await at('forge with gold');
  Town.openPlace('hire');
  await key('ArrowRight');
  await at('inn with gold');
  Town.openPlace();
  Growth.openGrowth(B.S);
  await at('talents');
  for (const m of B.S.party) {
    Growth.openGrowth(B.S, m.id);
    await at('talents of ' + m.name);
  }
  tree(false);
  B.game.character('m1');
  await at('character');
  sheet.id = null;
  B.game.journal();
  await at('journal');
  journal.open = false;
  for (const id of ['odile', 'anselm', 'innkeeper']) {
    B.game.talk(id);
    await at('talk ' + id);
    B.S.talk = null;
    B.S.stage = 'town';
  }
  Saga.descend(B.S, 1);
  Object.assign(B.S, { talk: null, says: '', stage: 'walk' });
  B.game.halls();
  await at('halls');
  await key('Tab');
  await at('map');
  await key('Tab');
  B.game.menu();
  await at('menu');
  for (const s of ['How to play', 'Settings', 'Help']) {
    await push(s);
    await at(s);
    await key('Escape');
    B.game.menu();
    await frame();
  }
  await key('Escape');
  B.S.stage = 'camp';
  await at('camp');
  B.S.stage = 'spells';
  await at('spells');
  B.S.stage = 'walk';
  const room = B.S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id;
  Skills.stopAt(B.S, room, 0);
  await at('door');
  const dice = opt.dice;
  opt.dice = false;
  await key('1');
  await at('door, tried');
  opt.dice = dice;
  B.S.stage = 'walk';
  Saga.meetRoom(B.S, room, 0);
  B.S.talk = null;
  B.S.stage = 'prep';
  await at('before a fight');
  B.game.fight();
  await rest();
  await frame(50);
  await at('fight');
  for (const k of '23456') {
    await key(k);
    await at('fight, action ' + k);
    await key('Escape');
    if (!button('Menu')) await key('Escape');
  }
  await key('l');
  await at('log');
  await key('Escape');
  await key('Escape');
  await at('menu in a fight');
  await push('Give up the fight');
  await at('give up');
  await key('y');
  await frame(20);
  await at('lost');
  B.game.act(Saga.lose);
  await at('lost again');
  B.S.grim = true;
  await at('lost for good');
  B.S.grim = false;
  B.game.act(Saga.again);
  B.S.offers = [
    { k: 'gold', n: 40 },
    { k: 'potion', n: 2 },
  ];
  B.S.stage = 'reward';
  await at('reward');
  B.game.toTitle();
  await at('title with a game');
  await push('Settings');
  await at('settings with a game');
  await key('Escape');
  await push('Load game');
  await at('load');
  await push('Delete this game');
  await at('delete');
  await key('Escape');
  await key('Escape');
  B.game.resume();
  B.game.menu();
  await frame();
  await push('Save');
  await at('save');
  await key('Escape');
  await key('Escape');
  B.game.toTitle();
  settings(false);
}

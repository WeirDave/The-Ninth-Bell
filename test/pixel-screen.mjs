// The whole pixel game without a browser: a stand-in for the page, the clock, the pointer and the keys. `import` it before anything from pixel/.
const on = {}, listen = (t, f) => { (on[t] ||= []).push(f); }; let next = null, t = 1000;
/** `paint(name, args, pen)` hears of everything that is painted on the screen itself. */
export const spy = { paint: null };
const sheet = main => {
  const pen = new Proxy({}, {
    get: (o, k) => k in o ? o[k] : k === 'getImageData' || k === 'createImageData' ? (...a) => ({ data: new Uint8ClampedArray(a.at(-2) * a.at(-1) * 4) }) : (...a) => { if (main) spy.paint?.(k, a, o); return { addColorStop() {} }; },
    set: (o, k, v) => { o[k] = v; return true; },
  });
  return { width: 480, height: 270, style: {}, getContext: () => pen, addEventListener: main ? listen : () => {}, setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 480, height: 270 }) };
};
/** What lies in the browser, what was asked in a window of the browser, what has been said to a screen reader, and whether the system asks for less motion. */
export const saved = {}, asked = { answer: '' }, spoken = [], system = { still: false, touch: false };
const main = sheet(true), region = { append(q) { spoken.push(q.textContent); }, children: [] };
Object.assign(globalThis, {
  document: { getElementById: id => id === 'say' ? region : main, createElement: k => k === 'canvas' ? sheet(false) : { style: {}, click() {}, remove() {} }, addEventListener: listen, hidden: false },
  matchMedia: q => ({ matches: /reduced-motion/.test(q) ? system.still : system.touch }), addEventListener: listen, prompt: () => asked.answer, requestAnimationFrame: f => { next = f; }, innerWidth: 960, innerHeight: 540, devicePixelRatio: 1, window: globalThis,
  ImageData: class { constructor(w, h) { this.data = new Uint8ClampedArray(w * h * 4); this.width = w; this.height = h; } },
  localStorage: { getItem: k => saved[k] ?? null, setItem: (k, v) => { saved[k] = v; }, removeItem: k => { delete saved[k]; } },
});
let D = null;
/** Starts the game. */
export async function begin() { D = await import('../pixel/draw.js'); await import('../pixel/view.js'); await frame(2); return globalThis.bell; }
/** Lets time go by. The words of the last picture are in `words()`. */
export async function frame(n = 1, ms = 50) { for (let i = 0; i < n; i++) { const f = next; D.ui.words = []; f(t += ms); await new Promise(r => setImmediate(r)); } }
export const words = () => D.ui.words.map(q => q.s), see = s => words().some(q => s instanceof RegExp ? s.test(q) : q.includes(s));
const CODES = { ' ': 'Space', Enter: 'Enter', Escape: 'Escape', Tab: 'Tab' };
/** Presses a key and lets it go. `more` can give its place on the keyboard as `code`, or `shiftKey`. */
export async function key(k, more = {}) {
  const e = { key: k, code: more.code || CODES[k] || (/^[a-z]$/i.test(k) ? 'Key' + k.toUpperCase() : /^\d$/.test(k) ? 'Digit' + k : k), repeat: false, preventDefault() {}, ...more };
  for (const f of on.keydown) f(e); await frame(); for (const f of on.keyup) f(e); await frame();
}
const point = (type, x, y) => { for (const f of on[type]) f({ type, clientX: x, clientY: y, pointerType: 'mouse', button: 0, pointerId: 1, preventDefault() {} }); };
export async function hover(x, y) { point('pointermove', x, y); await frame(); }
export async function click(x, y) { await hover(x, y); point('pointerdown', x, y); point('pointerup', x, y); await frame(2); }
/** The button with these words on it, or the topmost one with this tip. */
export const button = s => typeof s === 'function' ? D.ui.hot.findLast(s) : D.ui.hot.findLast(b => b.fn && D.ui.words.some(q => q.s.includes(s) && q.x >= b.x - 1 && q.y >= b.y - 1 && q.x + q.w <= b.x + b.w + 1 && q.y < b.y + b.h && b.w < 470));
export async function push(s) { const b = button(s); if (!b) throw new Error(`There is no button "${s}" among: ${words().join(' | ')}`); await click(b.x + 4, b.y + 4); }
/** Plays until nobody moves any more. */
export async function rest() { await frame(2); for (let i = 0; i < 900 && globalThis.bell.busy; i++) { await frame(); if (i % 40 === 39) await key('Enter'); } await frame(2); }
/** Goes on with this game, as if it had been the saved one. */
export async function playOn(S) { const B = globalThis.bell; B.game.start(S.party[0]); B.game.act(q => { for (const k in q) delete q[k]; Object.assign(q, S); }); B.game.resume(); await frame(2); return B.S; }

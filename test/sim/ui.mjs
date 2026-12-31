// The real panels on the page of dom.mjs, with the real game behind them. Only the pictures are missing.
import { load, clock } from './load.mjs';
import { page } from './dom.mjs';
const pictures = {
  name: 'pictures',
  setup(b) {
    b.onLoad({ filter: /[\\/]src[\\/]icons\.js$/ }, () => ({
      contents: 'export const itemIcon = i => (globalThis.pictured?.push(i.base), "i"), portrait = () => "p", foeFace = () => "f";',
      loader: 'js',
    }));
  },
};
const M = await load({ entry: 'ui-entry.js', plugins: [pictures] }),
  quiet = () => {};
/** A new page with the title on it. `opt` are settings, and `g` is the game. */
export function open(opt = {}) {
  localStorage.removeItem?.('ninthbell.opt');
  for (const k of M.Game.names()) localStorage.removeItem('ninthbell.' + k);
  M.Game.choose(1);
  const doc = page(),
    win = {};
  globalThis.addEventListener = (k, f) => {
    (win[k] ||= []).push(f);
  };
  const ui = new M.UI(),
    g = new M.Game(ui);
  g.lights = quiet;
  g.warm = async () => {};
  g.comp = { render: quiet, setPixelRatio: quiet, setSize: quiet };
  Object.assign(g.opt, opt);
  ui.applyOpt();
  ui.speaker();
  ui.open('title');
  const $ = s => doc.querySelector(s),
    $$ = s => doc.querySelectorAll(s);
  /** Presses a key where the focus is, with what the browser itself does for Tab, Enter and Space. */
  const key = (k, o = {}) => {
    const at = doc.activeElement;
    const e = at.dispatch('keydown', { key: k, ...o });
    if (!e.stopped) for (const f of win.keydown || []) f(e);
    if (!e.defaultPrevented) {
      if (k === 'Tab') {
        const L = $$('button,input,select,[tabindex]').filter(q => q.tabIndex >= 0 && !q.disabled && shown(q)),
          i = L.indexOf(at);
        (L[i + (o.shiftKey ? -1 : 1)] || L.at(o.shiftKey ? -1 : 0))?.focus();
      }
      if ((k === 'Enter' || k === ' ') && at.localName === 'button' && at.isConnected) at.click();
    }
    const up = at.isConnected ? at.dispatch('keyup', { key: k, ...o }) : { key: k, target: doc.body, preventDefault: quiet };
    for (const f of win.keyup || []) f(up);
    return e;
  };
  const shown = e => {
    for (let q = e; q?.localName; q = q.parentNode) if (q.hidden) return false;
    const p = e.closest('#modal');
    return !p || p.classList.contains('on');
  };
  const named = e => e.getAttribute('aria-label') || e.textContent.trim() || e.closest('label')?.textContent.trim() || '',
    btn = t => $$('button').find(b => shown(b) && (t instanceof RegExp ? t.test(named(b)) : named(b) === t));
  /** Lets time pass, with everything that waits for it. */
  const run = async (s, step = 0.05) => {
    for (let t = 0; t < s; t += step) {
      if (g.playing) g.tick(step);
      clock.run(step);
      await null;
      await null;
      await null;
    }
  };
  return { M, ui, g, doc, win, $, $$, key, btn, named, shown, run };
}
export { M, clock };

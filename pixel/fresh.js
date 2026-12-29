// The notice during a game on the web page that a newer version is out, with a button that saves the game and loads the page again. It is ordinary HTML that lies over the picture. Both versions use this.
import { check, newer, web } from './versions.js';

/** How often the page is asked, how soon again when somebody comes back to the tab, and how long "Later" lasts, in milliseconds. */
const EVERY = 5 * 6e4,
  SOON = 6e4,
  LATER = 30 * 6e4;
const LOOK = `.fresh{position:fixed;z-index:90;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px 10px;padding:8px 12px;background:#14101af5;border:2px solid #a88654;color:#e8dfcf;font:16px/1.35 system-ui,sans-serif;text-align:center;touch-action:manipulation}
.fresh button{font:600 15px system-ui,sans-serif;color:#fff4dc;background:#5d2436;border:1px solid #a88654;padding:6px 12px;cursor:pointer}.fresh button+button{background:#2a2333}.fresh button:hover,.fresh button:focus-visible{background:#7c3149;outline:2px solid #ffd860}`;

/**
 * Looks for a newer version as long as the page is open.
 * `ready`: whether the notice may be shown now, which is only where the game can be saved. `save` saves it and returns whether that worked.
 * `reload` loads the page again, and `told` hears of every answer.
 */
export function startFresh({ ready, save, reload, told }) {
  if (!web()) return;
  const D = document;
  let asked = Date.now(),
    quiet = 0,
    box = null;
  const ask = async () => {
    asked = Date.now();
    await check(true);
    told?.();
  };
  const hide = () => {
    box?.remove();
    box = null;
  };
  const show = v => {
    const make = (t, s) => {
        const e = D.createElement(t);
        if (s) e.textContent = s;
        return e;
      },
      word = make('span', `Version ${v} is out. The game is saved before it reloads.`),
      now = make('button', 'Reload now'),
      later = make('button', 'Later');
    box = make('div');
    box.className = 'fresh';
    box.setAttribute('role', 'status');
    now.type = later.type = 'button';
    now.onclick = () => {
      if (save()) reload();
      else word.textContent = 'The game could not be saved, so the page was not reloaded.';
    };
    later.onclick = () => {
      quiet = Date.now() + LATER;
      hide();
      D.querySelector('canvas')?.focus?.();
    };
    // The game listens to the whole page, and would take a key or a click on the notice for its own.
    for (const k of ['keydown', 'keyup', 'mousedown', 'pointerdown']) box.addEventListener(k, e => e.stopPropagation());
    box.append(make('style', LOOK), word, now, later);
    D.body.append(box);
  };
  setInterval(() => {
    if (Date.now() - asked >= EVERY) ask();
    const v = newer()[0]?.v,
      may = !!v && Date.now() >= quiet && ready();
    if (may && !box) show(v);
    else if (!may && box) hide();
  }, 1000)?.unref?.(); // A test must not wait for it.
  D.addEventListener?.('visibilitychange', () => {
    if (!D.hidden && Date.now() - asked >= SOON) ask();
  });
}

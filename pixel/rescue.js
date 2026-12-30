// What is shown when the game itself has failed. It is made of ordinary HTML and needs nothing from the game, because nothing of that can be trusted any more. Both versions use this.

/** How many frames in a row have to fail. One that fails alone goes by unseen, and the next is drawn as usual. */
const FRAMES = 15;
/** A slow computer takes long for that many. There it is enough that nothing but failures came for so many milliseconds, and at least this many of them. */
const LONG = 1000,
  FEW = 3;
/** How many errors outside of the picture, such as one behind a button, and within how many milliseconds. A single one may come from an extension of the browser. */
const OTHERS = 3,
  WITHIN = 30000;

const LOOK = `.rescue{position:fixed;inset:0;z-index:99;display:grid;place-items:center;overflow:auto;padding:16px;box-sizing:border-box;background:#0d0a14;color:#e8dfcf;font:17px/1.5 system-ui,sans-serif;touch-action:auto;user-select:text;-webkit-user-select:text}
.rescue>div{max-width:620px;width:100%}.rescue h1{font:600 28px/1.2 system-ui,sans-serif;color:#ffd860;margin:0 0 10px}.rescue p{all:unset;display:block;margin:0 0 14px}
.rescue button{font:600 16px system-ui,sans-serif;color:#fff4dc;background:#5d2436;border:2px solid #a88654;padding:10px 16px;margin:0 8px 10px 0;cursor:pointer}.rescue button:hover,.rescue button:focus-visible{background:#7c3149;outline:2px solid #ffd860}
.rescue textarea{display:block;width:100%;height:110px;box-sizing:border-box;margin-top:6px;background:#1c1626;color:#cbbfd6;border:1px solid #5c4a66;font:13px/1.4 ui-monospace,monospace;resize:vertical}`;

/** What somebody can send with a report: the version, the browser and the error, and nothing about the player. */
const details = (e, version = '') =>
  [`The Ninth Bell ${version}`.trim(), globalThis.navigator?.userAgent || '', e?.stack || String(e?.message || e)]
    .filter(Boolean)
    .join('\n')
    .slice(0, 4000);

let up = null;
/** Whether the screen is shown. */
export const rescued = () => !!up;
export function closeRescue() {
  up?.remove();
  up = null;
}
/** Shows the screen. `L` are the ways out, as [name, what it does]; what a button returns, if anything, is said below the buttons, also when it comes later. Returns whether it is shown. */
export function rescue({ title = 'Something went wrong', says, error, version, L }) {
  if (up) return true;
  const D = globalThis.document;
  if (!D?.body?.append) return false;
  const make = (t, s) => {
      const e = D.createElement(t);
      if (s) e.textContent = s;
      return e;
    },
    box = make('div'),
    page = make('div'),
    word = make('p'),
    text = make('textarea');
  box.className = 'rescue';
  box.setAttribute('role', 'alertdialog');
  box.setAttribute('aria-label', title);
  word.setAttribute('role', 'status');
  text.value = details(error, version);
  text.readOnly = true;
  text.setAttribute('aria-label', 'Details of the error');
  const B = L.map(([n, f]) => {
    const b = make('button', n);
    b.type = 'button';
    const tell = s => {
        if (typeof s === 'string') word.textContent = s;
      },
      fails = e => {
        console.error(e);
        tell('That did not work.');
      };
    b.onclick = () => {
      try {
        const s = f();
        if (s?.then) s.then(tell, fails);
        else tell(s);
      } catch (e) {
        fails(e);
      }
    };
    return b;
  });
  page.append(make('style', LOOK), make('h1', title), make('p', says), ...B, word, make('p', 'For a report, copy these details:'), text);
  box.append(page);
  D.body.append(box);
  up = box;
  B[0]?.focus?.();
  return true;
}

/** Counts what goes wrong, and calls `show(error)` once it is too much. */
export function watcher(show) {
  let row = 0,
    since = 0,
    L = [];
  const seen = new WeakSet(),
    known = e => {
      if (!e || typeof e !== 'object') return false;
      if (seen.has(e)) return true;
      seen.add(e);
      return false;
    };
  const other = e => {
    if (!e || known(e)) return;
    const t = Date.now();
    L = [...L.filter(q => t - q < WITHIN), t];
    if (L.length >= OTHERS) {
      L = [];
      show(e);
    }
  };
  return {
    /** A frame was drawn. */ fine() {
      row = 0;
    },
    /** A frame has failed. */ failed(e) {
      known(e);
      const t = Date.now();
      if (!row++) since = t;
      if (row >= FRAMES || (row >= FEW && t - since >= LONG)) {
        row = 0;
        show(e);
      }
    },
    /** Hears of every error that nobody has caught. Those of a frame arrive here as well, and are not counted twice. */
    listen(on = globalThis) {
      on.addEventListener?.('error', e => other(e.error));
      on.addEventListener?.('unhandledrejection', e => other(e.reason));
    },
  };
}

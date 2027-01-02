// The dev tools: a strip over the game, behind a password, that leads to test visits (see visit.js). It is made of ordinary page elements and is not
// part of the picture, so that it can lie over every screen. The password only keeps it out of the way of players. It protects nothing, because
// everything here is in a public file.
import { places, visitTo } from './visit.js';
import { newSeed } from './chance.js';
import * as Log from './playlog.js';
import { fileName, outcome, save as saveFile, unpack, PIXEL } from './keep.js';
import { VERSION_NOW } from './versions.js';

const ON = 'ninthbell.dev',
  AT = 'ninthbell.dev.at',
  SMALL = 'ninthbell.dev.small',
  SMALL_AT = 'ninthbell.dev.small.at';
/** The same salted hash as in the other tools, so that one password opens all of them. */
export const KDF = {
  salt: 'e2be6ffe91425b7350c19e9f2e49b211',
  iterations: 600000,
  hash: '757434e4aa00c05c3a012e071c231d52a4c55712629aeb047b96e6b6588fc33a',
};
export async function hashOf(word, { salt, iterations } = KDF) {
  const S = globalThis.crypto.subtle,
    key = await S.importKey('raw', new TextEncoder().encode(word), 'PBKDF2', false, ['deriveBits']),
    bits = await S.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: Uint8Array.from(salt.match(/../g), h => parseInt(h, 16)), iterations },
      key,
      256,
    );
  return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, '0')).join('');
}

const read = k => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const keep = (k, v) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    /* a private window: it lasts until the page is closed */
  }
};
let on = read(ON) === '1',
  G = null,
  bar = null,
  small = read(SMALL) === '1',
  box = null,
  spoil = false,
  last = null;
export const devOn = () => on;

const STYLE = `
.dev{position:fixed;z-index:5;box-sizing:border-box;font:13px/1.4 system-ui,sans-serif;color:#efe6d6;background:#17131f;border:1px solid #a88654;border-radius:6px;touch-action:auto}
.dev button,.dev input{font:inherit;color:inherit}
.dev button{background:#2a2236;border:1px solid #5c4a66;border-radius:4px;padding:4px 9px;cursor:pointer}
.dev button:hover:not(:disabled){background:#43345a}
.dev button:disabled{opacity:.45;cursor:default}
.dev :focus-visible{outline:2px solid #ffd860;outline-offset:1px}
.dev-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:5px 8px;max-width:calc(100vw - 8px)}
.dev-bar .dev-name{cursor:move;color:#ffd860;font-weight:bold;touch-action:none;user-select:none;-webkit-user-select:none}
.dev-small{padding:0;opacity:.8}
.dev-small>:not(.dev-name):not(.dev-news){display:none}
.dev-small .dev-name{min-width:40px;min-height:40px;border:0;background:none;font-size:20px}
.dev-small .dev-news{padding-right:8px}
.dev-box{left:50%;top:50%;transform:translate(-50%,-50%);width:min(460px,calc(100vw - 16px));max-height:calc(100vh - 90px);max-height:calc(100dvh - 90px);display:flex;flex-direction:column;gap:9px;padding:14px}
.dev-box h2{font-size:15px;margin:0;color:#ffd860}
.dev-box h3{font-size:13px;margin:10px 0 4px;color:#d8b98a}
.dev-list{overflow:auto;min-height:0}
.dev-list button{display:flex;justify-content:space-between;gap:12px;width:100%;text-align:left;margin:0 0 4px}
.dev-list button span+span{opacity:.75;white-space:nowrap}
.dev-row{display:flex;gap:8px;justify-content:flex-end}
.dev-box input[type=password]{background:#0d0a14;border:1px solid #5c4a66;border-radius:4px;padding:6px 8px;user-select:text;-webkit-user-select:text}
.dev-say{color:#ffb0a0;min-height:1.4em}`;

const make = (tag, o = {}, ...kids) => {
  const q = Object.assign(document.createElement(tag), o);
  q.append(...kids);
  return q;
};
/** What happens in here must not reach the game, which listens to the whole window. */
function own(q) {
  for (const k of ['keydown', 'keyup', 'pointerdown', 'pointermove', 'wheel', 'contextmenu'])
    q.addEventListener(k, e => e.stopPropagation());
  q.addEventListener('keydown', e => {
    if (e.key === 'Escape') shut();
  });
  document.body.append(q);
  return q;
}
/** The keys go to the game again. */
const toGame = () => document.getElementById('game')?.focus();
function shut() {
  box?.remove();
  box = null;
  toGame();
}
function open(name, ...kids) {
  shut();
  G.still();
  style();
  box = own(make('div', { className: 'dev dev-box' }, make('h2', { textContent: name }), ...kids));
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', name);
  return box;
}
let styled = false;
function style() {
  if (!styled) document.head.append(make('style', { textContent: STYLE }));
  styled = true;
}
const button = (textContent, onclick, more) => make('button', { type: 'button', textContent, onclick, ...more });

/** "Dev tools" under "About": asks for the password, or closes the tools again. */
export function devTools() {
  if (!G) return;
  if (on) {
    leave();
    return;
  }
  const word = make('input', { type: 'password', autocomplete: 'off' }),
    says = make('div', { className: 'dev-say' }),
    go = button('Open', () => tried());
  word.setAttribute('aria-label', 'Password');
  says.setAttribute('role', 'status');
  async function tried() {
    if (go.disabled) return;
    go.disabled = true;
    says.textContent = 'One moment.';
    let ok = false,
      why = 'That is not the password.';
    try {
      ok = (await hashOf(word.value)) === KDF.hash;
    } catch {
      why = 'This browser cannot check the password on this page.';
    }
    go.disabled = false;
    if (!word.isConnected) return;
    if (!ok) {
      says.textContent = why;
      word.select();
      return;
    }
    on = true;
    keep(ON, '1');
    shut();
    show();
  }
  word.addEventListener('keydown', e => {
    if (e.key === 'Enter') tried();
  });
  open(
    'Dev tools',
    make('label', { textContent: 'Password' }),
    word,
    says,
    make('div', { className: 'dev-row' }, button('Cancel', shut), go),
  );
  word.focus();
}
function leave() {
  if (G.visiting && !G.endVisit()) {
    tell('Not while somebody moves.');
    return;
  }
  Log.record(false);
  on = false;
  spoil = false;
  last = null;
  small = false;
  for (const k of [ON, AT, SMALL, SMALL_AT]) keep(k, null);
  shut();
  bar?.remove();
  bar = null;
}

/** Goes to one of the places, from the real game, however often. */
function go(p) {
  let S;
  try {
    S = visitTo(G.real, p, newSeed());
  } catch (e) {
    console.error(e);
    tell('This place could not be made.');
    return;
  }
  const why = G.visit(S);
  if (why) {
    tell(why);
    return;
  }
  last = p;
  shut();
  refresh();
}
function choose() {
  const list = make('div', { className: 'dev-list' }),
    tick = make('input', { type: 'checkbox', checked: spoil });
  const fill = () => {
    const L = places(G.real, G.others, G.met).filter(p => spoil || p.met),
      groups = [
        ['Encounters', 'event'],
        ['Rooms', 'room'],
        ['Notes', 'note'],
        ['Levels', 'level'],
      ];
    list.replaceChildren(
      ...groups.flatMap(([name, k]) => {
        const Q = L.filter(p => p.k === k);
        return Q.length
          ? [
              make('h3', { textContent: name }),
              ...Q.map(p =>
                make(
                  'button',
                  { type: 'button', onclick: () => go(p) },
                  make('span', { textContent: p.n }),
                  make('span', { textContent: `Level ${p.d}${p.met ? '' : ', not met yet'}` }),
                ),
              ),
            ]
          : [];
      }),
    );
    if (!L.length)
      list.append(make('div', { textContent: 'Nothing has been met yet. What the party comes across in the abbey is listed here.' }));
  };
  tick.addEventListener('change', () => {
    spoil = tick.checked;
    fill();
  });
  fill();
  open(
    'Rooms and encounters',
    make('div', { textContent: 'A visit is a copy of the game with a rested party. Nothing in it is saved.' }),
    list,
    make('label', {}, tick, ' Also show what has not been met yet (spoilers)'),
    make('div', { className: 'dev-row' }, button('Close', shut)),
  );
  (list.querySelector('button') || tick).focus();
}

/** The log of what is played: its switch, and what can be done with what was recorded. */
async function logs() {
  const says = make('div', { className: 'dev-say' }),
    tick = make('input', { type: 'checkbox', checked: Log.recording() }),
    count = async () => {
      const n = (await Log.entries()).length;
      says.textContent = n ? `${n} entries so far.` : 'Nothing has been recorded yet.';
      save.disabled = wipe.disabled = !n;
    },
    save = button('Save to a file', async () => {
      const L = await Log.entries();
      let saves = {};
      try {
        saves = unpack(PIXEL, G.toFile()).saves || {};
      } catch (e) {
        console.error(e); // The log is needed most when something is wrong with the game.
      }
      const how = await saveFile(fileName('play log'), Log.fileOf(L, VERSION_NOW, saves));
      says.textContent = how === 'none' ? outcome(how) : `${outcome(how)} It holds ${L.length} entries.`;
    }),
    wipe = button('Delete the log', async () => {
      await Log.wipe();
      await count();
    });
  says.setAttribute('role', 'status');
  tick.addEventListener('change', () => {
    Log.record(tick.checked, VERSION_NOW, G.options);
    refresh();
  });
  open(
    'Play log',
    make('div', {
      textContent:
        'Records what is clicked and pressed, which pages and rooms are open, how fights and rolls go, the browser, slow pictures and errors. The file also holds the saved games, to look at a problem in the same place. It stays in this browser and is sent nowhere.',
    }),
    make('label', {}, tick, ' Record while playing'),
    says,
    make('div', { className: 'dev-row' }, wipe, save, button('Close', shut)),
  );
  tick.focus();
  await count();
}

let says = null,
  name = null,
  log = null,
  again = null,
  home = null,
  timer = 0;
/** Says something in the strip for a moment. */
function tell(s) {
  if (!says) return;
  shut();
  says.textContent = s;
  says.className = 'dev-news'; // It is read even while the strip is small.
  clearTimeout(timer);
  timer = setTimeout(refresh, 3500);
}
/** The strip says what is going on. view.js calls it as well, because a visit can also end in the game. */
export function refresh() {
  if (!bar) return;
  clearTimeout(timer);
  const v = G.visiting;
  again.disabled = home.disabled = !v;
  log.textContent = Log.recording() ? '● Log' : 'Log';
  says.textContent = v && last ? `Test visit: ${last.n}. Nothing is saved.` : '';
  says.className = '';
  bar.classList.toggle('dev-small', small);
  name.textContent = small ? (Log.recording() ? '⚙ ●' : '⚙') : '⚙ DEV';
  name.title = small ? 'Click to open the dev tools, drag to move' : 'Click to make this small, drag to move';
  name.setAttribute('aria-label', 'Dev tools');
  name.setAttribute('aria-expanded', String(!small));
}
/** Where the strip was dragged to, or else the middle of the upper edge, where a small one would cover the names of the pages. Small and large, it has a place of its own, because the large one covers much of a phone. */
function place() {
  const at = read(small ? SMALL_AT : AT);
  if (at) put(...at.split(',').map(Number));
  else if (small) {
    // Beside the picture, if the window is wider than that, and else to the right of the names.
    const edge = document.getElementById('game').getBoundingClientRect().left,
      w = bar.getBoundingClientRect().width;
    if (edge >= w + 8) put((edge - w) / 2, 60);
    else put(innerWidth * 0.7, 4);
  } else {
    // At the left edge first, where it is as wide as it can be.
    bar.style.left = '4px';
    put((innerWidth - bar.getBoundingClientRect().width) / 2, 4);
  }
}
/** Only the wheel is left of the strip, or all of it is there again. */
function fold(v) {
  small = v;
  keep(SMALL, small ? '1' : null);
  refresh();
  place();
  toGame();
}
/** The strip is dragged by its name, which also makes it small when it is only clicked. It stays inside the window. */
function put(x, y) {
  const r = bar.getBoundingClientRect(),
    X = Math.max(4, Math.min(innerWidth - r.width - 4, x)),
    Y = Math.max(4, Math.min(innerHeight - r.height - 4, y));
  bar.style.left = X + 'px';
  bar.style.top = Y + 'px';
  return [X, Y];
}
function show() {
  if (bar) return;
  style();
  name = button('', e => {
    if (!moved || !e.detail) fold(!small); // Without a pointer it comes from a key.
    moved = false;
  });
  name.className = 'dev-name';
  says = make('span');
  says.setAttribute('role', 'status');
  again = button('Start again', () => last && go(last), { title: 'The same visit from the beginning' });
  home = button('Back to my game', () => (G.endVisit() ? toGame() : tell('Not while somebody moves.')), {
    title: 'Ends the visit. The game is as it was.',
  });
  log = button('Log', logs, { title: 'Records what is played, to be read later' });
  bar = own(
    make(
      'div',
      { className: 'dev dev-bar' },
      name,
      button('Rooms', choose, { title: 'Go to a room or an encounter' }),
      ...(Log.online() ? [log] : []),
      again,
      home,
      button('Hide', () => fold(true), { title: 'Leaves only the wheel, which opens this again' }),
      button('Exit', leave, { title: 'Closes the dev tools' }),
      says,
    ),
  );
  refresh();
  place();
  let from = null,
    moved = false;
  name.addEventListener('pointerdown', e => {
    const r = bar.getBoundingClientRect();
    from = [e.clientX - r.left, e.clientY - r.top, e.clientX, e.clientY];
    moved = false;
    name.setPointerCapture(e.pointerId);
  });
  name.addEventListener('pointermove', e => {
    if (!from) return;
    // A thumb is never quite still.
    if (!moved && Math.hypot(e.clientX - from[2], e.clientY - from[3]) < 8) return;
    moved = true;
    keep(small ? SMALL_AT : AT, put(e.clientX - from[0], e.clientY - from[1]).join());
  });
  for (const k of ['pointerup', 'pointercancel'])
    name.addEventListener(k, () => {
      from = null;
    });
}
export function startDev(game) {
  G = game;
  addEventListener('resize', () => {
    if (bar) place();
  });
  if (on) show();
}

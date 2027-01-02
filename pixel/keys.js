// Which key does what. Everything in the game asks for the usual key, such as F. A key that has been changed is turned into the usual one before anybody
// hears of it, and the words on the screen name the key that is really pressed. The page that changes them is in keypage.js.

/** What can be changed: the usual key by its place on the keyboard, and what it is for. */
export const USES = [
  ['KeyF', 'Use, go on'],
  ['KeyW', 'Walk ahead. Fight: move'],
  ['KeyS', 'Walk back. Fight: move'],
  ['KeyA', 'Turn left. Fight: move'],
  ['KeyD', 'Turn right. Fight: move'],
  ['KeyQ', 'Step to the left'],
  ['KeyE', 'Step to the right'],
  ['ShiftLeft', 'Run'],
  ['Space', 'Jump. Fight: end the turn'],
  ['KeyM', 'Map'],
  ['Tab', 'Next one'],
  ['KeyP', 'Drink. Fight: hand it over'],
  ['KeyH', 'Heal with a spell'],
  ['KeyR', 'Set up camp'],
  ['KeyT', 'Talents'],
  ['KeyC', 'About a person'],
  ['KeyB', 'Spells of the party'],
  ['KeyJ', 'Journal'],
  ['KeyG', 'Fight: defend'],
  ['KeyZ', 'Fight: take back a step'],
  ['KeyL', 'Fight: what has happened'],
  ['KeyN', 'Fight: suggest a move'],
  ['Delete', 'Sound on or off'],
];
const STORE = 'ninthbell.pixel.keys',
  SIGNS = {
    Semicolon: ';',
    Quote: "'",
    Comma: ',',
    Period: '.',
    Slash: '/',
    Backslash: '\\',
    IntlBackslash: '<',
    BracketLeft: '[',
    BracketRight: ']',
    Backquote: '`',
  },
  NAMES = { Space: 'Space', Tab: 'Tab', ShiftLeft: 'Shift', Delete: 'Del' };
/** The numbers, the arrows, Enter and Esc always stay what they are, so that there is a way back from any choice. */
const free = c => /^Key[A-Z]$/.test(c) || c in SIGNS || c in NAMES,
  usual = c => NAMES[c] || SIGNS[c] || c.slice(3);
/** The changes: for the place of a usual key, the place of the one that is pressed for it now, and what is written on that one. */
let moved = {},
  back = {};
const index = () => {
  back = Object.fromEntries(Object.entries(moved).map(([to, q]) => [q.code, to]));
};
/** Only a whole exchange is of use: every key once on both sides. */
function sound(q) {
  if (!q || typeof q !== 'object' || Array.isArray(q)) return {};
  const L = Object.entries(q);
  if (!L.every(([c, v]) => free(c) && v && free(v.code) && typeof v.label === 'string' && v.label && v.label.length < 6)) return {};
  return L.map(([c]) => c)
    .sort()
    .join() ===
    L.map(([, v]) => v.code)
      .sort()
      .join()
    ? Object.fromEntries(L.map(([c, v]) => [c, { code: v.code, label: v.label }]))
    : {};
}
try {
  moved = sound(JSON.parse(localStorage.getItem(STORE)));
} catch {
  /* the usual ones */
}
index();
const keep = () => {
  index();
  try {
    if (changed()) localStorage.setItem(STORE, JSON.stringify(moved));
    else localStorage.removeItem(STORE);
  } catch {
    /* private window */
  }
};

export const changed = () => Object.keys(moved).length > 0;
export function asUsual() {
  moved = {};
  keep();
}
const at = c => moved[c] || { code: c, label: usual(c) };
/** What is written on the key for something. */
export const labelOf = c => at(c).label;
/** The same for the letter that the game knows it by, or 'Space', 'Tab', 'Shift' and 'Delete'. Numbers and signs stay as they are. */
export const cap = k => {
  const c = /^[a-z]$/i.test(k) ? 'Key' + k.toUpperCase() : k === 'Shift' ? 'ShiftLeft' : k;
  return free(c) ? labelOf(c) : k;
};
/** Gives the pressed key to the use of a usual one. Whatever that key did before is done by the one that has become free. Returns whether it can be used. */
export function assign(c, e) {
  const code = e.code === 'ShiftRight' ? 'ShiftLeft' : e.code;
  if (!free(code)) return false;
  const old = at(c),
    other = back[code] || code;
  if (other === c) return true;
  const label = NAMES[code] || (e.key?.length === 1 && e.key !== ' ' ? e.key.toUpperCase() : usual(code));
  moved[c] = { code, label };
  moved[other] = old;
  for (const k in moved) if (moved[k].code === k) delete moved[k];
  keep();
  return true;
}
/** The event as the game is to hear it. One that has not been changed is passed on as it is. */
export function translate(e) {
  // Both Shift keys are one here, as in `assign`.
  const c = back[e.code === 'ShiftRight' ? 'ShiftLeft' : e.code];
  if (!c) return e;
  return {
    key: c === 'Space' ? ' ' : c === 'ShiftLeft' ? 'Shift' : c === 'Tab' || c === 'Delete' ? c : usual(c).toLowerCase(),
    code: c,
    repeat: e.repeat,
    shiftKey: e.shiftKey,
    ctrlKey: e.ctrlKey,
    altKey: e.altKey,
    metaKey: e.metaKey,
    preventDefault: () => e.preventDefault(),
  };
}

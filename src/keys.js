// Which key does what. A player can change every key in this table under "Settings", "Keys". Only what differs from it is kept with the settings.

/** The keys by group: what the game calls the action, what the player reads, and the keys that do it. The first of them is the one that is shown. */
export const GROUPS = [
  [
    'Moving and looking',
    [
      ['up', 'Walk up', ['w', 'arrowup']],
      ['down', 'Walk down', ['s', 'arrowdown']],
      ['left', 'Walk left', ['a', 'arrowleft']],
      ['right', 'Walk right', ['d', 'arrowright']],
      ['labels', 'Show or hide item names', ['l']],
    ],
  ],
  [
    'Fighting',
    [
      ['pause', 'End the turn, or pause and carry on', [' ']],
      ['foe', 'Mark the next enemy', ['t']],
      ['thing', 'Mark the next person or object', ['y']],
      ['act', 'Act on what is marked', ['enter']],
      ['defend', 'Defend, in a turn-based fight', ['f']],
      ['auto', 'Decide for me, in a turn-based fight', ['n']],
      ['quaff', 'Drink a healing potion', ['q']],
      ['swap', 'Change to the weapon in reserve', ['x']],
      ['style', 'Change the attack style', ['z']],
    ],
  ],
  ['Skills and spells', Array.from({ length: 9 }, (_, i) => [`slot${i + 1}`, `Number ${i + 1} on the bar`, [`${i + 1}`]])],
  [
    'The party',
    [
      ...Array.from({ length: 4 }, (_, i) => [`hero${i + 1}`, `Command character ${i + 1}`, [`f${i + 1}`]]),
      ['hold', 'Tell your companions to wait or follow', ['g']],
      ['collect', 'Pick up everything nearby', ['e']],
      ['rest', 'Make camp', ['r']],
    ],
  ],
  [
    'Panels',
    [
      ['inv', 'Inventory', ['i', 'c']],
      ['spells', 'Spells and skills', ['b', 'k']],
      ['talent', 'Talents', ['u']],
      ['map', 'Map', ['m', 'tab']],
      ['journal', 'Journal', ['j']],
      ['save', 'Quick save', ['f5']],
      ['hud', 'Go to the buttons around the picture', ['f6']],
    ],
  ],
];
export const ACTIONS = Object.fromEntries(GROUPS.flatMap(([, L]) => L.map(([id, n, k]) => [id, { n, k }])));
/** Keys that keep their meaning: Escape goes back, Alt shows names, Shift and the others change what another key does, and the browser keeps F11 and F12. */
const FIXED = new Set([
  'escape',
  'alt',
  'shift',
  'control',
  'meta',
  'altgraph',
  'capslock',
  'numlock',
  'scrolllock',
  'contextmenu',
  'dead',
  'process',
  'unidentified',
  'f11',
  'f12',
]);
export const mayUse = k => typeof k === 'string' && k.length > 0 && k.length < 20 && !FIXED.has(k);
/** The keys of an action. Anything in the settings that is no list of keys counts as nothing. */
export function keysOf(opt, id) {
  const L = opt?.keys?.[id],
    ok = Array.isArray(L) ? L.filter(mayUse) : [];
  return ok.length ? ok : ACTIONS[id]?.k || [];
}
/** What a key does, or nothing. A key that was chosen comes before one that nobody has changed. */
export function actionOf(opt, key) {
  const ids = Object.keys(ACTIONS),
    own = ids.filter(id => opt?.keys?.[id]);
  return own.find(id => keysOf(opt, id).includes(key)) || ids.find(id => !own.includes(id) && keysOf(opt, id).includes(key));
}
const NAMES = {
  ' ': 'Space',
  arrowup: '↑',
  arrowdown: '↓',
  arrowleft: '←',
  arrowright: '→',
  enter: 'Enter',
  tab: 'Tab',
  backspace: 'Backspace',
  delete: 'Delete',
  insert: 'Insert',
  home: 'Home',
  end: 'End',
  pageup: 'Page Up',
  pagedown: 'Page Down',
};
/** What is printed on a key. */
export const keyName = k => (k === undefined ? '' : NAMES[k] || k[0].toUpperCase() + k.slice(1));
/**
 * Gives an action one key, in place of those that it had. If another action has that key, it gets the first of the old ones in exchange, so that nothing
 * is left without a key. Returns that other action, or nothing.
 */
export function setKey(opt, id, key) {
  if (!mayUse(key) || !ACTIONS[id]) return undefined;
  const was = keysOf(opt, id),
    other = Object.keys(ACTIONS).find(q => q !== id && keysOf(opt, q).includes(key)),
    K = { ...opt.keys };
  K[id] = [key];
  if (other) {
    const rest = keysOf(opt, other).filter(k => k !== key);
    K[other] = rest.length ? rest : [was[0]];
  }
  opt.keys = K;
  return other;
}

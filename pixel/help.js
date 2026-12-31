// The help in the first fight: one line at a time, about what can be done at this moment, which goes away once it has been done. And the page
// "How to fight", which says all of it and can be opened from the menu at any time.
import { ABIL } from './rules.js';
import {
  g,
  W,
  DIM,
  GOLD,
  OR,
  rect,
  text,
  tw,
  mid,
  wrap,
  panel,
  icon,
  inBox,
  button,
  wideButton,
  cursorAt,
  wash,
  touch,
  big,
} from './draw.js';
import { SFX } from './sound.js';
import { cap } from './keys.js';
import { K, large, zoomed } from './large.js';
import { opt, keepOpt } from './screens.js';
import { lessonFor, taughtBy } from './lesson.js';

/** Whether this game shows the help: in the lesson in Pell's shop, in the first fight that is won in this browser, or once more if somebody asks for it. */
export const helping = S => !!S && opt.help && !!(S.drill || S.help?.again || (!S.tally.fights && !opt.helped));
/** Switches it for the game that is being played, and for later ones. */
export function helpOn(S, on) {
  opt.help = on;
  keepOpt();
  if (S.drill) return;
  if (on) S.help = { again: 1 };
  else delete S.help;
}
/** Something has been done, so its line need not come again. */
export function learnt(S, what) {
  if (helping(S)) (S.drill || (S.help ||= {}))[what] = 1;
}
/** The first victory ends the help. */
export function graduate(S) {
  if (S?.help) delete S.help;
  if (!opt.helped) {
    opt.helped = true;
    keepOpt();
  }
}

const tap = () => (touch ? 'Tap' : 'Click');
/** What to say about each goal. One that is missing here is left to the words at the upper right, which know every goal. */
const GOALS = {
  seal: (F, keys, task) =>
    `The bell calls more of the dead. ${keys ? 'Choose it and press Enter' : task ? `${tap()} it to strike it` : `Walk up to it and ${tap().toLowerCase()} it`}. ${F.seal > 1 ? `${F.seal} strokes break its seal.` : 'One more stroke breaks its seal.'}`,
  slay: () => 'Defeat every enemy in this room. Two of you on opposite sides of one hit it more often.',
  candles: (F, keys) =>
    `Stand beside a candle and ${keys ? 'choose it' : `${tap().toLowerCase()} it`} to light it. When all three burn, the fight is won.`,
  glass: () => 'Somebody has to stand beside the hourglass when the round ends, or its sand does not run.',
  // For whoever stands beside it already. Walking on would stop the sand.
  stay: () => 'A good place to stay: the sand runs if somebody stands beside the hourglass as the round ends.',
  prior: () => 'While their master stands, his bell calls more of them. When he falls, it is silent.',
};
const OTHER = () => 'What has to be done in this room stands at the upper right.';

/** What an action that has been chosen is meant for, by the kind of target it has. */
const MEANT = {
  enemy: 'an enemy',
  burn: 'an enemy',
  ally: 'an ally',
  friend: 'an ally',
  other: 'an ally',
  kick: 'a barrel beside you',
  seal: 'the bell',
  wick: 'a candle',
};
/** The line while an action is chosen. No square to walk to is marked then. */
function chosen(ab, keys) {
  const { n, t } = ABIL[ab];
  if (t === 'self') return `${touch ? 'Tap it again' : 'Press its key again'} to use ${n}.${touch ? '' : ' Esc puts it away.'}`;
  const at = (MEANT[t] || 'a square') + (MEANT[t] === 'an ally' && !keys ? ' or a portrait' : '');
  return keys
    ? `${n}: choose ${at} with the arrows, and press Enter. Esc puts it away.`
    : `${n}: ${tap().toLowerCase()} ${at}. Choose it again to put it away.`;
}
/**
 * The line for this moment, as { k, t, at }, or null. `done` holds what has been done, `near` the enemy that `u` could attack now or null, and
 * `task` the square of a bell or a candle that `u` could see to now, or null. `keys` is true while somebody plays with the keyboard, and `key` is
 * the one for the attack. `ab` is the action that is chosen, and `room` says whether there is a square to walk to. `at` is what an arrow points to: an enemy, the square of a bell or a candle, or 'end'.
 */
export function lineFor(F, u, { done = {}, near = null, task = null, keys = false, key = '1', ab = null, room = true } = {}) {
  // Its place is taken while the floor is marked to burst, and that is more urgent.
  if (!u || F.over || F.side !== 'hero' || F.doom) return null;
  const walks = room && !u.down && u.left >= 1 && !u.stuck && !u.held;
  if (!F.waiting.length)
    return done.round ? null : { k: 'round', t: 'Everybody has had a turn. "End round" lets the enemies move.', at: 'end' };
  if (ab) return done.walk && done.hit ? null : { k: 'chosen', t: chosen(ab, keys) };
  if (!done.walk && walks) {
    return {
      k: 'walk',
      t: keys
        ? `Choose a blue square with ${['W', 'A', 'S', 'D'].map(cap).join(' ')}, and press ${cap('F')} to walk there.`
        : touch
          ? 'Tap a blue square, and tap it again to walk there.'
          : 'Click a blue square to walk there.',
    };
  }
  if (!done.hit && !u.acted) {
    if (near)
      return {
        k: 'hit',
        t: keys
          ? `Press ${key}, choose an enemy with the arrows, and press Enter. The number is the chance to hit.`
          : touch
            ? 'Tap an enemy to see the chance to hit. Tap it again to attack.'
            : 'Click an enemy to attack it. The number over it is the chance to hit.',
        at: near,
      };
    // Nobody is sent past a bell that can be struck, or away from the hourglass.
    if (task) return { k: 'goal', t: GOALS[F.goal](F, keys, task), at: task };
    if (F.goal === 'glass' && F.seal && Math.max(Math.abs(u.x - F.bell.x), Math.abs(u.y - F.bell.y)) < 2)
      return { k: 'goal', t: GOALS.stay() };
    return {
      k: 'far',
      t: `No enemy is within reach. ${walks ? 'Walk closer, or press' : 'Press'} "End turn"${F.waiting.length > 1 ? ' for the next in the party' : ''}.`,
    };
  }
  if (!done.both) return { k: 'both', t: 'Everybody can walk (the blue dot) and act (the gold dot) once in a turn, in either order.' };
  if (F.goal === 'seal' && !F.seal) return null;
  if (!done.goal) return { k: 'goal', t: (GOALS[F.goal] || OTHER)(F, keys, task), at: task || (F.goal === 'seal' ? F.bell : null) };
  return null;
}
/** The line for this moment in the game `S`: the lesson has lines of its own, and for the rest see `lineFor`. */
export function lineIn(S, F, u, o) {
  if (!S.drill) return lineFor(F, u, { ...o, done: S.help });
  if (o.ab && u && F.waiting.length && !F.over && F.side === 'hero') return { k: 'chosen', t: chosen(o.ab, o.keys) };
  return lessonFor(F, u, { ...o, done: S.drill, touch, cap });
}
/** The actions of the lesson teach something as well, and a line that only tells something has been read once somebody has acted. */
export function acted(S, ab, shown) {
  if (!S.drill || !ab) return;
  learnt(S, taughtBy(ab));
  if (shown && !['walk', 'hit', 'round'].includes(shown)) learnt(S, shown);
}
/** What the end of a turn or of a round has taught. A line that only tells something has been read by then. */
export function turnEnds(S, F, shown) {
  if (!F.waiting.length) learnt(S, 'round');
  if (S.drill) {
    if (F.waiting.length) learnt(S, 'end');
    if (shown && !['walk', 'hit', 'round'].includes(shown)) learnt(S, shown);
    return;
  }
  if (shown === 'both') learnt(S, 'both');
  if (shown === 'goal' && F.goal !== 'seal' && !F.waiting.length) learnt(S, 'goal');
}

/** Room for the words of the line, and for the button beside them. */
const WIDE = 248,
  HIDE = 50,
  LEFT = 93,
  TOP = 26;
/** Where the line stands: right below the enemies at the top, between "Log" and the goal, so that little of the room is behind it. It is in the way of nobody: only "Hide help" takes a click, and everything else goes through to the room. */
export function lineBox(t, down = 0) {
  // In large text it is wider than the place between "Log" and the goal, so it stands below both.
  if (large.on) {
    const L = wrap(t, 190),
      w = (Math.max(...L.map(tw)) + HIDE + 22) * K;
    return { L, x: Math.round((W - w) / 2), y: 42 + down, w, h: (L.length * 10 + 9) * K };
  }
  const L = wrap(t, WIDE),
    w = Math.max(...L.map(tw)) + HIDE + 22,
    // The widest ones stand a little to the right of the middle, clear of "Log".
    x = Math.max(LEFT, Math.round((W - w) / 2));
  return { L, x, y: TOP + down, w, h: L.length * 10 + 9 };
}
export function drawLine(line, hide, down) {
  const q = lineBox(line.t, down);
  if (large.on) zoomed(q.x, q.y, () => linePanel({ ...q, w: q.w / K, h: q.h / K }, hide));
  else linePanel(q, hide);
}
function linePanel({ L, x, y, w, h }, hide) {
  const b = { x: x + w - HIDE - 5, y, w: HIDE + 5, h },
    on = inBox(b);
  g.save();
  panel(x, y, w, h, '#a88654', '#1a1524');
  L.forEach((l, i) => text(x + 9, y + 5 + i * 10, l, '#ffe9a0'));
  rect(b.x, y + 4, 1, h - 8, '#5c4a46');
  mid(b.x + b.w / 2, y + (h >> 1) - 3, 'Hide help', on ? GOLD : DIM);
  g.restore();
  button(b.x, b.y, b.w, b.h, hide, { hide: 1 });
}

// ---------- the page
const PARTS = [
  ['move', 'Walk', () => `${touch ? 'Tap' : 'Click'} a blue square. "Take back" undoes a step that nothing came of.`],
  [
    'sword',
    'Act',
    () => `One action in each turn, before or after walking. ${touch ? 'Tap' : 'Click'} an enemy, or choose from the row at the bottom.`,
  ],
  ['ready', 'End the turn', () => 'The next in the party follows. When all are done, "End round" lets the enemies move.'],
  [
    'seal',
    'The goal',
    () => 'It stands at the upper right. A bell with a seal is struck three times, and calls more of the dead until then.',
  ],
  [
    'bash',
    'Look first',
    () => `${touch ? 'Tap' : 'Point at'} an enemy to read about it. Red squares: it can walk there. The pale line: it can strike that far.`,
  ],
  ['defend', 'Stay safe', () => 'Pillars, furniture and barrels give cover from arrows. "Defend" helps whoever has nothing better to do.'],
];
const KEYS = [
  ['1 to 9', 'Choose an action'],
  ['Arrows', 'Person or target'],
  ['W A S D', 'Choose a square'],
  ['F', 'Do it'],
  ['F1-F4', 'Choose a person'],
  ['Z', 'Take back a step'],
  ['V', 'Attack side'],
  ['Home', 'Menu'],
  ['Space', 'End turn, hold: faster'],
];
export function drawHowTo(G, close) {
  wash();
  big(W / 2, 8, 'How to fight', '#ffd860', 2);
  PARTS.forEach(([k, n, t], i) => {
    const x = 10 + (i % 2) * 232,
      y = 32 + (i >> 1) * 49;
    panel(x, y, 228, 46, '#5c4a46');
    icon(ABIL[k] || k === 'move' ? k : 'event', x + 6, y + 6);
    text(x + 26, y + 5, n, OR);
    wrap(t(), 196)
      .slice(0, 3)
      .forEach((l, j) => text(x + 26, y + 15 + j * 10, l));
  });
  if (!touch)
    KEYS.forEach(([k, s], i) => {
      const x = 14 + (i % 3) * 152,
        y = 182 + Math.floor(i / 3) * 12;
      text(x, y, k.split(' ').map(cap).join(' '), GOLD);
      text(x + 40, y, s, DIM);
    });
  const S = G.S,
    on = helping(S);
  if (S)
    wideButton(10, 238, 180, `Help during a fight: ${on ? 'On' : 'Off'}`, () => {
      SFX.tick();
      helpOn(S, !on);
    });
  wideButton(W - 120, 238, 110, 'Done', close);
  cursorAt('start');
}

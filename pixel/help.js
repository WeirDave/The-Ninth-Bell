// The help in the first fight: one line at a time, about what can be done at this moment, which goes away once it has been done. And the pages
// "How to play", which say all of it and more, and can be opened from the title and from the menu at any time.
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
  inBox,
  button,
  wideButton,
  cursorAt,
  wash,
  touch,
  big,
  ui,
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

// ---------- the pages
const at = (a, b) => (touch ? a : b),
  /** A key as it is set now, or nothing where there are none. */
  by = (k, s = '') => (touch ? '' : `${s}${cap(k)}`);
/** Each page: its name, and what is on it as [heading, text]. */
const PAGES = [
  [
    'The game',
    () => [
      [
        'What it is',
        'You lead a party of up to four. You make one of them yourself, and hire the others at the inn. Go down below the abbey and fight the dead, then come back to town to heal, rest and buy better things.',
      ],
      [
        'Where to go',
        `The text at the top of the town screen tells you what to do next. An exclamation mark above a building or a person means that they have something new to say. Your journal${touch ? '' : ` (press ${cap('J')})`} lists what you have to do and every note you have found.`,
      ],
      [
        'Who does what',
        'A fighter stands in front, a cleric heals, a thief finds traps and hidden doors, and a mage hurts many enemies at once. The inn can suggest a party.',
      ],
      [
        'Practice',
        "Once you have hired somebody, go to Pell's shop. The fight there explains itself step by step, and you can't lose anything in it.",
      ],
      ['Saving', 'The game saves itself after every action. "Save" in the menu also keeps up to three saves of your own.'],
    ],
  ],
  [
    'The halls',
    () => [
      [
        'Walk',
        at(
          'Use the stick at the lower left to walk and turn. Drag a finger anywhere else to look round.',
          `Walk and turn with ${['W', 'A', 'S', 'D'].map(cap).join(' ')} or the arrows, or click where you want to go. Drag with the mouse to look round.`,
        ),
      ],
      [
        'Look at things',
        at('Tap what is in front of the party.', `${cap('F')} uses whatever is in front of the party: a door, a chest, a note.`),
      ],
      [
        'Traps',
        `Thin wires just above the floor are traps. Jump over them${at(' with the button at the lower right', ` with ${cap('Space')}`)}, or let a thief disarm them.`,
      ],
      [
        'Doors',
        'The party stops at a closed door if there may be enemies behind it. One person can listen for free, and everybody can try one thing to make the fight easier. Then open it, or step back.',
      ],
      [
        'The map',
        `${at('Tap the small map', `${cap('M')} opens the map`)}${at(' to open it. A tap', '. A click')} on a place walks there, if the way has been explored.`,
      ],
      [
        'The way home',
        'Every level has an old bronze lantern. Ask Pell in his shop how to light it. A lit lantern takes you straight to Vessen and back.',
      ],
    ],
  ],
  [
    'Fights',
    () => [
      ['Walk', `${at('Tap', 'Click')} a blue square to walk there. "Take back" undoes the step, unless something came of it.`],
      [
        'Act',
        `One action in a turn, before or after walking. ${at('Tap', 'Click')} an enemy to attack it, or choose from the row at the bottom.`,
      ],
      ['End the turn', '"End turn" goes on to your next person. When everybody is done, "End round" lets the enemies move.'],
      [
        'The goal',
        'The upper right of the screen says how to win. In many rooms a bell calls more of the dead, until you have struck it three times.',
      ],
      [
        'Look first',
        `${at('Tap', 'Point at')} an enemy to read about it. Red squares show where it can walk, the pale line how far it strikes.`,
      ],
      ['Stay safe', 'Pillars, furniture and barrels give cover from arrows. "Defend" makes somebody harder to hit.'],
      ['Not sure?', `"Suggest"${by('N', ', or ')}${touch ? '' : ','} says what the person whose turn it is could do, and why.`],
    ],
  ],
  [
    'The dice',
    () => [
      [
        'To hit',
        'The game rolls a twenty-sided die for every attack, and shows the chance before you decide. If the die shows 20, the hit does double damage.',
      ],
      ['Armour class', 'How hard somebody is to hit. A lower number is better.'],
      ['Two sides', 'Two of you on opposite sides of an enemy hit it 10% more often, and a thief\'s "Backstab" then does double damage.'],
      [
        'Checks',
        'What somebody tries at a door or in a conversation needs a roll as well. A high score in the right ability, such as Charisma, helps.',
      ],
      [
        'Your name',
        'Rob, cheat or hurt anybody, living or dead, and Vessen thinks worse of you, whether or not the roll succeeds. Help them, or give something up, and it thinks better of you. Prices follow.',
      ],
      ['Saving throws', 'A roll to escape the worst of a spell, an explosion or a paralysing touch.'],
    ],
  ],
  [
    'Magic',
    () => [
      ['Cantrips', 'The small spells of a mage, such as "Firefinger". They never run out.'],
      [
        'Spells',
        'The strong magic of a mage. Each can only be cast so often before the next rest. "Fireball" and burning webs hurt your friends too, so look who stands in them.',
      ],
      [
        'Prayers',
        'The magic of a cleric. Prayers run out too, and come back with a rest. "Cure Wounds" heals from five squares away, and "Turn Undead" makes the dead run.',
      ],
      [
        'Resting',
        `A night at the inn brings back spells, prayers and arrows, but heals nobody. A camp in the halls${touch ? '' : ` (press ${cap('R')})`} does both, but uses up camping gear.`,
      ],
    ],
  ],
  [
    'Vessen',
    () => [
      ['Inn', 'Hire companions, and sleep to get spells and prayers back.'],
      ['Forge', 'Buy and improve weapons and armour. Before the first trip, everybody can exchange their weapon for free.'],
      ["Pell's", 'Buy potions and camping gear, and sell what you find. Before the first trip, every third healing potion is free.'],
      ['Chapel', 'Have wounds healed. A night at the inn does not do that.'],
      ['School', 'Ask about the old stories.'],
      ['Abbey Gate', 'The way down. It opens for two people or more.'],
      [
        'Growing',
        'Winning fights gives you experience, and enough of it a new level. Every level gives a talent point, which you spend under "Talents".',
      ],
      [
        'Falling',
        'Somebody without hit points falls. A potion or "Cure Wounds" gets them up again. If everybody falls, you can try the fight again, unless you chose otherwise in "Game setup".',
      ],
    ],
  ],
];
const KEYS = [
  [
    'In the halls',
    [
      ['W A S D', 'Walk and turn'],
      ['F', 'Use'],
      ['Space', 'Jump'],
      ['M', 'Map'],
      ['P', 'Potion'],
      ['H', 'Healing'],
      ['R', 'Camp'],
    ],
  ],
  [
    'In a fight',
    [
      ['1 to 9', 'Choose an action'],
      ['Arrows', 'Person or target'],
      ['W A S D', 'Choose a square'],
      ['F', 'Do it'],
      ['F1-F4', 'Choose a person'],
      ['G', 'Defend'],
      ['V', 'Attack side'],
      ['Z', 'Take back a step'],
      ['N', 'Suggest a move'],
      ['Space', 'End turn, hold: faster'],
    ],
  ],
  [
    'Anywhere',
    [
      ['J', 'Journal'],
      ['C', 'Person'],
      ['B', 'Spells left'],
      ['T', 'Talents'],
      ['Home', 'Menu'],
      ['Esc', 'Back'],
    ],
  ],
];
let shown = false,
  page = 0;
/** Whether the pages are open. Called without a value, it only says so. During a fight they begin with the one about fights. */
export const howTo = (v, fight = false) => {
  const was = shown;
  if (v !== undefined && v !== was) {
    shown = v;
    page = fight ? PAGES.findIndex(q => q[0] === 'Fights') : 0;
    SFX.tick();
  }
  return was;
};
const TABS = () => [...PAGES.map(q => q[0]), ...(touch ? [] : ['Keys'])];
export function drawHowTo(G, close) {
  wash();
  big(W / 2, 8, 'How to play', '#ffd860', 2);
  TABS().forEach((s, i) => {
    const b = { x: 10, y: 34 + i * 24, w: 84, h: 21 },
      on = i === page,
      over = inBox(b);
    panel(b.x, b.y, b.w, b.h, over ? '#ffffff' : on ? GOLD : '#5c4a46', on ? '#5a2430' : over ? '#2a1e30' : '#1a1524');
    text(b.x + 7, b.y + 7, s, on ? GOLD : OR);
    button(b.x, b.y, b.w, b.h, () => {
      if (i !== page) SFX.tick();
      page = i;
    });
    ui.hot.at(-1).s = s;
    if (on) cursorAt('start');
  });
  if (PAGES[page]) {
    let y = 36;
    for (const [n, t] of PAGES[page][1]()) {
      const L = wrap(t, 282);
      text(104, y, n, OR);
      L.forEach((l, j) => text(184, y + j * 10, l));
      y += L.length * 10 + 6;
    }
  } else
    KEYS.forEach(([n, L], i) => {
      const x = [104, 226, 370][i];
      text(x, 36, n, GOLD);
      L.forEach(([k, s], j) => {
        text(x, 51 + j * 14, k.split(' ').map(cap).join(' '), OR);
        text(x + [46, 42, 34][i], 51 + j * 14, s);
      });
    });
  const S = G.S,
    on = helping(S);
  if (S && PAGES[page]?.[0] === 'Fights')
    wideButton(104, 238, 180, `Help during a fight: ${on ? 'On' : 'Off'}`, () => {
      SFX.tick();
      helpOn(S, !on);
    });
  wideButton(W - 120, 238, 110, 'Done', close);
}

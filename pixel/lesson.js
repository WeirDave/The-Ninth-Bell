// The first fight, as a lesson: before the party goes down for the first time, a skeleton walks into the back room of Pell's shop. Here are the
// conversations about it in the format of story.js, the room, and the line for each step of the fight. How it begins and ends is in practice.js.
//
// `S.drill` is there as long as this fight goes on, and holds what has been learned in it. `S.flags.drill` says that it is over and done with.
import { ABIL, GW, GH, basicOf, nameOf } from './rules.js';

/** Whether Pell still asks for help. A party that is only one person is not sent into a fight, and whoever has been below has had a real one. */
export const calls = S => !S.depth && !S.deepest && !S.flags?.drill && S.party.length > 1;

const AGAIN = 'We will come back later.';
export const LESSON = {
  call: {
    nodes: {
      a: {
        t: `"Please help me!" says Pell. "A skeleton has come up from the abbey and walked into the back room of my shop. It is slow and alone, so it is a good enemy to learn on. Bastien the smith is standing by with his hammer, so nobody can die in there. I will tell you at every step what you can do, and why."`,
        o: [
          { n: 'We will fight it. Tell us what to do.', to: null, fx: { drill: 1 } },
          {
            n: 'We know how to fight. Bastien can deal with this one.',
            ok: {
              say: `"Then I will ask Bastien," says Pell. The smith goes into the back room with his hammer. A minute later he comes out again, and the skeleton is destroyed.`,
              fx: { flag: 'drill' },
            },
          },
          { n: 'First we would like to talk about something else.', to: 'pell' },
          { n: AGAIN, to: null, later: 1 },
        ],
      },
    },
  },
  won: {
    nodes: {
      a: {
        t: `"Both of them are destroyed!" says Pell. "Thank you. My shop is safe again." He gives the party one of his healing potions. "The fights in the abbey work in the same way, but there are more enemies, and nobody stands by to help. Read at the upper right what has to be done in each room."`,
        o: [
          {
            n: 'Thank you, Pell.',
            ok: {
              say: `"Come back when you need more of them," says Pell. "Now let me sweep up these bones."`,
              fx: { potion: 1 },
            },
          },
        ],
      },
    },
  },
  lost: {
    nodes: {
      a: {
        t: `Bastien comes in with his hammer, and he and Pell drive the skeleton out into the yard. Nobody is badly hurt, and nothing has been used up. "It is still in the yard," says Pell. "Do you want to try again, or shall Bastien deal with it?"`,
        o: [
          { n: 'We will try again.', to: null, fx: { drill: 1 } },
          {
            n: 'Bastien can deal with it.',
            ok: {
              say: `Bastien goes out into the yard with his hammer, and destroys the skeleton. "It is done," says Pell. "Be careful in the abbey."`,
              fx: { flag: 'drill' },
            },
          },
          { n: AGAIN, to: null, later: 1 },
        ],
      },
    },
  },
};
for (const k in LESSON) {
  const T = LESSON[k];
  Object.assign(T, { id: 'lesson:' + k, n: 'Pell', role: 'Shopkeeper', who: 'pell', start: 'a' });
  for (const q in T.nodes) T.nodes[q].at = `${T.id}/${q}`;
}

/** What the saved game remembers once the party has heard Pell call: see `heardAs` in story.js. */
export const CALLED = 'lesson:call/a:0';

/** The name of the room, from which themes.js knows what stands in it. */
export const SHOP = "Pell's Back Room";
/** The door to the front of the shop is on the left, and the one to the yard is at the top. */
const YARD = [8, 0];
export const ROOM = {
  h: Array.from({ length: GH }, () => Array(GW).fill(0)),
  props: {
    '2,1': 'tombx',
    '3,1': 'tomb2',
    '3,4': 'tombx',
    '4,4': 'tomb2',
    '9,6': 'tomby',
    '9,7': 'tomb2',
    '6,1': 'pillar',
    '5,8': 'pillar',
    '10,3': 'lit',
  },
  bell: { x: 10, y: 3 },
  home: [
    [0, 5],
    [0, 8],
    [1, 6],
    [1, 7],
  ],
  lairs: [[7, 5]],
  door: YARD,
};
export const WAYS = [
    [-1, 7],
    [YARD[0], -1],
  ],
  SMALL = [
    [4, 0, 0, 'crate'],
    [0, 2, 1, 'sack'],
    [10, 0, 0, 'sack'],
  ];
/** How much tougher than usual the skeletons are, for a party of so many. Ordinary ones fall before anybody has had time to read. */
export const toughness = n => 1 + 0.5 * (n - 1);
/** Who comes in later, and in which round at the latest. By then everybody has walked and struck once or twice. */
export const SECOND = { kind: 'skel', round: 3 };

/** What some actions teach. The others have no line of their own. */
const TAUGHT = { cure: 'heal', serious: 'heal', lay: 'heal', potion: 'heal' };
export const taughtBy = ab => TAUGHT[ab] || (ABIL[ab]?.can ? 'cantrip' : ab);

const near = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
/** What each class does well, by the action that it is about: whether it would help now, and the words. */
const CLASS = {
  turn: {
    fits: (F, u) => F.foes.some(f => f.undead && Math.hypot(f.x - u.x, f.y - u.y) <= 4.3),
    t: () => 'Skeletons are undead: "Turn Undead" may make them flee for two rounds, and not attack.',
  },
  challenge: {
    fits: (F, u) => F.up.length > 1 && F.foes.some(f => near(f, u) <= 5),
    t: u => `"Challenge" makes enemies go for ${u.name}, and hit less often. That protects the others.`,
  },
  dagger: {
    fits: (F, u) => F.up.length > 1 && F.foes.some(f => near(f, u) <= 3),
    t: () => '"Backstab" does double damage if somebody of the party is on the other side of the enemy.',
  },
  mark: {
    fits: F => F.foes.length > 0,
    t: () => `"Hunter's Mark" costs no action. Everybody hits the marked enemy more often, and harder.`,
  },
  cantrip: {
    fits: F => F.foes.length > 0,
    t: (u, ab) => `"${nameOf(u, ab)}" is a cantrip: a small spell that never runs out. Other spells do, until a rest.`,
  },
};
/** The line about the class of `u`, if there is one that is new and would help now. */
function classLine(F, u, done) {
  for (const k in CLASS) {
    const ab = u.bar.find(a => (k === 'cantrip' ? ABIL[a].can : a === k));
    if (ab && !done[k] && !F.blocked(u, ab) && CLASS[k].fits(F, u)) return { k, t: CLASS[k].t(u, ab), at: { ab } };
  }
  return null;
}
/** Whoever has lost as many hit points as a prayer gives back, and how `u` could heal them. A potion also reaches somebody on the next square. */
function healLine(F, u) {
  const L = F.heroes.filter(h => h.down || h.max - h.hp >= 8).sort((a, b) => a.hp / a.max - b.hp / b.max);
  for (const h of L) {
    const ab = ['cure', 'serious', 'lay', 'potion'].find(a => u.bar.includes(a) && !F.blocked(u, a) && F.forecast(u, a, h.x, h.y).ok);
    if (ab)
      return {
        k: 'heal',
        t: `${h.name} has ${h.down ? 'fallen' : `lost ${h.max - h.hp} hit points. At 0 anybody falls`}. ${ab === 'potion' ? 'A potion' : `"${nameOf(u, ab)}"`} heals this${h.down ? `, and ${h.name} gets up again` : ''}.`,
        at: { ab },
      };
  }
  return null;
}
/**
 * The line for this moment in the lesson, as in `lineFor` of help.js. Every line says what can be done and why. One that cannot be followed now is left
 * out, and may come later. `at` can also be { ab }, the button of an action. `cap` writes a key the way it is written on the keyboard.
 */
export function lessonFor(F, u, { done = {}, near: foe = null, keys = false, key = '1', room = true, touch = false, cap = k => k } = {}) {
  if (!u || F.over || F.side !== 'hero') return null;
  if (!F.waiting.length)
    return done.round
      ? null
      : { k: 'round', t: 'Everybody has had a turn. "End round" lets the enemies move, and then all of you have a turn again.', at: 'end' };
  if (u.down || u.passed) return null;
  const tap = touch ? 'Tap' : 'Click',
    walks = room && u.left >= 1 && !u.stuck && !u.held;
  if (!done.walk && walks)
    return {
      k: 'walk',
      t: `${
        keys
          ? `Choose a blue square with ${['W', 'A', 'S', 'D'].map(cap).join(' ')}, and press ${cap('F')} to walk there.`
          : touch
            ? 'Tap a blue square, and tap it again to walk there.'
            : 'Click a blue square to walk there.'
      } Swords only reach one square.`,
    };
  if (u.acted)
    return done.both ? null : { k: 'both', t: 'Everybody can walk (the blue dot) and act (the gold dot) once in a turn, in either order.' };
  const heal = !done.heal && healLine(F, u);
  if (heal) return heal;
  if (foe && !done.hit)
    return {
      k: 'hit',
      t: keys
        ? `Press ${key}, choose the enemy with the arrows, and press Enter. The number is the chance to hit it.`
        : touch
          ? 'Tap the skeleton to see the chance to hit. Tap it again to attack.'
          : 'Click the skeleton to walk up to it and attack. The number over it is the chance to hit.',
      at: foe,
    };
  if (!done.both && done.hit)
    return { k: 'both', t: 'Everybody can walk (the blue dot) and act (the gold dot) once in a turn, in either order.' };
  if (!done.suggest) return { k: 'suggest', t: 'Not sure what to do? "Suggest" shows a good move for whoever has the turn, and says why.' };
  if (!done.second && F.foes.length > 1)
    return {
      k: 'second',
      t: 'A second skeleton is here. Attack the same one together: the sooner it falls, the less it hits.',
      at: [...F.foes].sort((a, b) => a.hp - b.hp)[0],
    };
  const own = classLine(F, u, done);
  if (own) return own;
  if (foe && !done.sides && ABIL[basicOf(u)]?.melee && F.up.length > 1)
    return {
      k: 'sides',
      t: 'Attack from two sides: two of you on opposite sides of an enemy hit it 10% more often.',
      at: foe,
    };
  if (foe && !done.odds)
    return {
      k: 'odds',
      t: `${keys ? `Press ${key} and choose an enemy` : touch ? 'Tap an enemy once' : 'Point at an enemy'}: the box at the right says what changes the chance to hit.`,
      at: foe,
    };
  if (!done.defend && !foe && !F.blocked(u, 'defend'))
    return {
      k: 'defend',
      t: `No enemy is in reach. With "Defend", enemies hit ${u.name} 20% less often until the next turn.`,
      at: { ab: 'defend' },
    };
  if (!done.cover)
    return {
      k: 'cover',
      t: 'Later, some enemies shoot. Crates and shelves are cover: arrows hit less often behind them.',
    };
  if (!foe && !done.end)
    return {
      k: 'end',
      t: `${tap} "End turn" if ${u.name} has nothing left to do.${F.waiting.length > 1 ? ' Then the next in the party has a turn.' : ''}`,
      at: 'end',
    };
  return null;
}

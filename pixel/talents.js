// The talent trees. This file holds the words and the shape; what a talent does is in rules.js, wherever `knows` or `party` is asked for it.
import { PAIRS, partsOf } from './classes.js';
import { MASTERY, MASTERIES, MASTER_LEVEL, isMastery } from './mastery.js';
/** Three rows for each person. The last row costs two points, and only one of its two can be learned. */
export const TREE = {
  mage: [
    ['kindle', 'memory'],
    ['sculpt', 'bolts', 'extend'],
    ['inferno', 'twin'],
  ],
  fighter: [
    ['wall', 'cleave'],
    ['tough', 'ram', 'unbroken'],
    ['riposte', 'whirl'],
  ],
  thief: [
    ['dusk', 'steady'],
    ['triple', 'fleet', 'pin'],
    ['deathblow', 'volley'],
  ],
  cleric: [
    ['balm', 'scour'],
    ['circle', 'ward', 'smite'],
    ['miracle', 'light'],
  ],
  paladin: [
    ['wall', 'grace'],
    ['tough', 'unbroken', 'smite'],
    ['riposte', 'light'],
  ],
  ranger: [
    ['steady', 'blades'],
    ['pin', 'fleet', 'ambush'],
    ['volley', 'hunt'],
  ],
};
// Somebody of two classes has both trees. Everything that asks about one talent looks in the tree it belongs to: see treeOf.
for (const c of PAIRS) {
  const [a, b] = partsOf(c);
  TREE[c] = TREE[a].map((r, i) => [...r, ...TREE[b][i]]);
}
/** The four people of the runs in versions 2.0 and 2.1, and the class whose tree each of them has. */
export const CLASS = { corvin: 'mage', brannoc: 'fighter', wren: 'thief', isaude: 'cleric' };
/** `ab` is an action that it adds to the bar, `hp` adds hit points, `more` adds uses, and `says` replaces the words of an action that it changes. `icon` borrows the picture of the action it improves, `kind` says what that is, and `for` lists the spells that it works with. */
export const TALENTS = {
  kindle: {
    n: 'Leaping Cantrip',
    icon: 'ember',
    kind: 'Improves every cantrip',
    d: 'Whichever cantrip is ready also leaps to another enemy within two squares, for 1d6+2.',
    for: ['ember', 'spark', 'rime', 'dazzle'],
    says: {
      ember: '{dmg}, and it leaps to another enemy close by. It lights what burns.',
      spark: '{dmg}, and it leaps to another enemy close by. It hits more often than Firefinger.',
      rime: '{dmg}, and it leaps to another enemy close by. The first is slowed.',
      dazzle: '{dmg}, and it leaps to another enemy close by. The first hits 20% less often.',
    },
  },
  memory: { n: 'A Good Memory', d: '{name} can keep one more spell ready.' },
  sculpt: {
    n: 'Sculpt Spell',
    icon: 'fireball',
    kind: 'Improves spells for an area',
    d: 'Every spell that does harm in an area passes over friends without hurting them.',
    for: ['hands', 'bolt', 'fireball', 'ice', 'cone'],
    says: {
      hands: 'A fan of fire, two squares long. {blast} to every enemy in it. Friends are spared.',
      ice: '{blast} to every enemy in a wide circle. Nobody can resist. Friends are spared.',
      cone: '{blast} to every enemy in a cone five squares long. It slows them. Friends are spared.',
      fireball: '{blast} damage to every enemy in a wide circle. Friends are spared.',
      bolt: '{blast} damage to every enemy in a straight line. Friends are spared.',
    },
  },
  bolts: {
    n: 'Stronger Spells',
    icon: 'missile',
    kind: 'Improves spells that do harm',
    d: 'Every spell that does harm rolls one more die. Magic Missile sends out two more bolts instead.',
    for: ['missile', 'hands', 'orb', 'bolt', 'fireball', 'acid', 'ice', 'cone'],
    says: { missile: 'Bolts of 1d4+1 each, and two more of them. None misses. Any left over fly on.' },
  },
  extend: {
    n: 'Extend Spell',
    icon: 'web',
    kind: 'Improves spells that last',
    d: 'Every spell that lasts for some rounds lasts twice as long.',
    for: ['sleep', 'grease', 'web', 'charm', 'slow', 'orb'],
    says: {
      charm: 'A living enemy may fight for you for six rounds. Not the undead.',
      slow: 'Six rounds: enemies in the area walk half as far, and hit 20% less often.',
      orb: 'Throw it for {dmg}. An enemy that is hit may be blinded for four rounds.',
      sleep: 'Living enemies in the area fall asleep for twice as long. The undead do not.',
      grease: 'A slick floor that trips anyone who crosses it. Lasts twice as long. It burns.',
      web: 'Sticky strands hold anyone inside. Lasts twice as long. It burns.',
    },
  },
  inferno: { n: 'Master of Fire', d: 'While {name} is standing, burning floor does not hurt the party, and hurts enemies twice as much.' },
  twin: { n: 'Quicken Spell', d: 'The first spell of every fight takes no action.' },

  wall: { n: 'Bodyguard', d: 'Enemies hit anybody beside {name} 10% less often.' },
  cleave: {
    n: 'Cleave',
    d: 'When a blow fells an enemy, it strikes the next one within reach.',
    says: { sword: '{dmg} to an enemy {where}. If it falls, strike another at once.' },
  },
  tough: { n: 'Toughness', hp: 12, d: '{name} has 12 more hit points.' },
  ram: {
    n: 'Bull Rush',
    icon: 'bash',
    d: 'Shield Bash, or Shove without a shield, knocks an enemy back four squares. Another enemy in the way is hurt as well.',
    says: { bash: 'Knock an enemy back four squares: into fire, a wall, or its friends.' },
  },
  riposte: { n: 'Riposte', d: 'Once a round, when an enemy strikes at {name} and misses, {name} strikes back.' },
  unbroken: { n: 'Unbroken', d: 'The first blow in every fight that would bring {name} down does no damage.' },
  whirl: { n: 'Whirlwind', ab: 'whirl', d: 'A new action: strike every enemy within reach. Ready again after three rounds.' },

  dusk: {
    n: 'Hide in Shadows',
    icon: 'hide',
    d: 'The dark is enough for {name} to hide in. No cover is needed.',
    says: { hide: 'Takes no action. Vanish anywhere until you attack or use something.' },
  },
  steady: { n: 'Steady Hand', icon: 'bow', d: 'Half cover is no help against shots, and full cover helps less.' },
  triple: {
    n: 'Improved Backstab',
    icon: 'dagger',
    d: 'From hiding, or if the enemy is flanked, a Backstab does triple damage instead of double.',
  },
  fleet: { n: 'Hit and Run', d: 'After an attack, {name} can move three squares more.' },
  pin: {
    n: 'Crippling Shot',
    ab: 'pin',
    d: 'A new action: a shot or a throw at the legs, so that the enemy cannot walk until it recovers. Ready again after three rounds.',
  },
  deathblow: { n: 'Deathblow', d: 'Once a round, when a Backstab fells an enemy, {name} can act again.' },
  volley: { n: 'Volley', ab: 'volley', d: 'A new action: shoot or throw at every enemy in an area. Ready again after four rounds.' },

  balm: {
    n: 'Healing Hands',
    icon: 'cure',
    kind: 'Improves prayers that heal',
    more: { cure: 1, serious: 1 },
    d: 'Every prayer that heals wounds heals 4 more, and can be used one more time.',
    for: ['cure', 'serious'],
    says: {
      cure: 'Heal an ally for 1d8+9. It also gets a fallen ally back up.',
      serious: 'Heal an ally for 3d8+12. It also gets a fallen ally back up.',
    },
  },
  scour: {
    n: 'Scouring Light',
    icon: 'turn',
    d: 'Turn Undead also burns every undead within four squares for 2d6.',
    says: { turn: 'Undead within four squares burn for 2d6, and may flee for two rounds.' },
  },
  circle: {
    n: 'Shared Mercy',
    icon: 'serious',
    kind: 'Improves prayers that heal',
    d: 'Every prayer that heals wounds also heals everybody beside that person, for half as much.',
    for: ['cure', 'serious'],
  },
  ward: {
    n: 'Warding Prayer',
    icon: 'bless',
    kind: 'Improves Bless and Prayer',
    d: 'Bless and Prayer last two rounds longer. While either lasts, enemies hit the party 10% less often.',
    for: ['bless', 'prayer'],
    says: {
      bless: 'Five rounds: +10% to hit, and enemies hit the party 10% less often.',
      prayer: 'Five rounds: the party hits 10% more often. Enemies hit 20% less, and resist 10% less.',
    },
  },
  smite: {
    n: 'Smite',
    ab: 'smite',
    d: 'A new spell: a great hammer of light strikes an enemy up to six squares away for 3d6+4. Ready again after three rounds.',
  },
  miracle: {
    n: 'Miracle',
    ab: 'miracle',
    d: 'A new action, once before a rest: the whole party heals 15 hit points, and the fallen get up.',
  },
  light: { n: 'Pillar of Light', ab: 'light', d: 'A new action, once before a rest: 5d6 to every enemy in an area. Friends are spared.' },

  grace: {
    n: 'Healing Grace',
    icon: 'lay',
    more: { lay: 1 },
    d: 'Lay on Hands heals 6 more, and can be used one more time.',
    says: { lay: 'Heal yourself or somebody beside you for 2d6+12. It gets the fallen up.' },
  },
  blades: {
    n: 'Two Blades',
    icon: 'blade',
    d: 'After a blow up close, the other hand strikes as well, if it is free.',
    says: { blade: '{dmg} {where}. Up close, the other hand strikes as well.' },
  },
  ambush: { n: 'First Blood', d: 'The first attack in every fight cannot miss, and does double damage.' },
  hunt: { n: 'The Hunt', d: 'Once a round, when a marked enemy falls to {name}, {name} can act again.' },
  ...MASTERIES,
};
/** Everything that somebody of a class can ever learn: the tree, and the masteries of the last level. */
export const choicesOf = cls => [...TREE[cls].flat(), ...(MASTERY[cls] || [])];
export const whose = id => Object.keys(CLASS).find(k => TREE[CLASS[k]].some(r => r.includes(id)));
const treeOf = (id, cls) => TREE[partsOf(cls || CLASS[whose(id)]).find(c => TREE[c].some(r => r.includes(id)))];
export const cost = (id, cls) => (!isMastery(id) && treeOf(id, cls)[2].includes(id) ? 2 : 1);
/** What leads to a talent. Any one of these is enough, and none are needed in the first row. */
export function before(id, cls) {
  if (isMastery(id)) return [];
  const T = treeOf(id, cls),
    r = T.findIndex(q => q.includes(id)),
    i = T[r].indexOf(id);
  return !r ? [] : r === 1 ? T[0].filter((_, j) => i === 1 || j === i >> 1) : [T[1][i], T[1][i + 1]];
}
/** Why a talent cannot be learned with these already known, or ''. Only a mastery asks for the `level`. */
export function bar(id, known, points, cls, level = 0) {
  if (isMastery(id))
    return known.includes(id)
      ? 'Learned'
      : known.some(isMastery)
        ? 'Only one of these two'
        : level < MASTER_LEVEL
          ? `Opens at level ${MASTER_LEVEL}`
          : points < 1
            ? 'Not enough points'
            : '';
  const T = treeOf(id, cls),
    B = before(id, cls);
  if (known.includes(id)) return 'Learned';
  if (T[2].includes(id) && T[2].some(q => known.includes(q))) return 'Only one of these two';
  if (B.length && !B.some(q => known.includes(q))) return `Needs ${B.map(q => TALENTS[q].n).join(' or ')}`;
  return points < cost(id, cls) ? 'Not enough points' : '';
}
/** Talents that are gone, and what stands in their place. */
const REPLACED = { veil: 'extend', poison: 'triple' };
/** Brings what somebody has learned up to date after loading. A replaced talent counts as just learned, so that it can be exchanged for another. */
export function renew(talents, fresh = []) {
  const swap = L => L.map(t => REPLACED[t] || t).filter(t => TALENTS[t]);
  return { talents: swap(talents), fresh: [...new Set(swap([...fresh, ...talents.filter(t => REPLACED[t])]))] };
}
/** Before version 4.22.1 Riposte cost one point and Unbroken two. Whoever has them keeps both. Unbroken gives a point back, and Riposte cannot be taken back, because that would return more than was paid. */
export const exchanged = q => ({
  points: q.points + (q.talents.includes('unbroken') ? 1 : 0),
  fresh: q.fresh.filter(t => t !== 'riposte'),
});
/** Whether something else that has been learned rests on this talent alone. Only then it cannot be taken back. */
export const holds = (id, known, cls) =>
  known.some(q => {
    const B = before(q, cls);
    return B.includes(id) && !B.some(b => b !== id && known.includes(b));
  });
/** Words with the name of whoever they are about. */
export const named = (d, name) => d.replaceAll('{name}', name);

// The talent trees. This file holds the words and the shape; what a talent does is in rules.js, wherever `knows` or `party` is asked for it.
import { PAIRS, partsOf } from './classes.js';
/** Three rows for each person. The last row costs two points, and only one of its two can be learned. */
export const TREE = {
  mage: [['kindle', 'memory'], ['sculpt', 'bolts', 'veil'], ['inferno', 'twin']],
  fighter: [['wall', 'cleave'], ['tough', 'ram', 'riposte'], ['unbroken', 'whirl']],
  thief: [['dusk', 'steady'], ['poison', 'fleet', 'pin'], ['deathblow', 'volley']],
  cleric: [['balm', 'scour'], ['circle', 'ward', 'smite'], ['miracle', 'light']],
  paladin: [['wall', 'grace'], ['tough', 'riposte', 'smite'], ['unbroken', 'light']],
  ranger: [['steady', 'blades'], ['fleet', 'pin', 'ambush'], ['volley', 'hunt']],
};
// Somebody of two classes has both trees. Everything that asks about one talent looks in the tree it belongs to: see treeOf.
for (const c of PAIRS) { const [a, b] = partsOf(c); TREE[c] = TREE[a].map((r, i) => [...r, ...TREE[b][i]]); }
/** The four people of the runs in versions 2.0 and 2.1, and the class whose tree each of them has. */
export const CLASS = { corvin: 'mage', brannoc: 'fighter', wren: 'thief', isaude: 'cleric' };
/** `ab` is an action that it adds to the bar, `hp` adds hit points, `more` adds uses, and `says` replaces the words of an action that it changes. `icon` borrows the picture of the action it improves. */
export const TALENTS = {
  kindle: { n: 'Leaping Flame', icon: 'ember', d: 'Firefinger leaps to another enemy within two squares for 1d6+2.', says: { ember: '{dmg}, and it leaps to another enemy close by. It lights what burns.' } },
  memory: { n: 'A Good Memory', d: '{name} can take one more spell into every fight.' },
  sculpt: { n: 'Careful Fire', icon: 'fireball', d: 'Fireball and Lightning Bolt pass over friends without harming them.', says: { fireball: '5d6 to every enemy in a wide burst. Friends are spared.', bolt: '5d6 to every enemy in a straight line. Friends are spared.' } },
  bolts: { n: 'Five Bolts', icon: 'missile', d: 'Magic Missile sends out five bolts instead of three.', says: { missile: 'Five bolts of 1d4+1 each. They never miss. Any left over fly on to the nearest enemy.' } },
  veil: { n: 'False Images', icon: 'mirror', d: 'Every fight begins with two false images. Each one takes a hit instead.' },
  inferno: { n: 'Master of Fire', d: 'Burning floor does not hurt the party, and hurts enemies twice as much.' },
  twin: { n: 'The First Word', d: 'The first spell of every fight takes no action and is not used up.' },

  wall: { n: 'Shield Wall', d: 'Enemies hit anybody beside {name} 10% less often.' },
  cleave: { n: 'Cleave', d: 'When a blow fells an enemy, it strikes the next one within reach.', says: { sword: '{dmg} to an enemy {where}. If it falls, strike another at once.' } },
  tough: { n: 'Old Soldier', hp: 12, d: '{name} has 12 more hit points.' },
  ram: { n: 'Battering Ram', icon: 'bash', d: 'Shield Bash knocks an enemy back four squares, and anybody it is thrown against is hurt as well.', says: { bash: 'Knock an enemy back four squares: into fire, a wall, or its friends.' } },
  riposte: { n: 'Riposte', d: 'Once a round, when an enemy strikes at {name} and misses, {name} strikes back.' },
  unbroken: { n: 'Unbroken', d: 'The first time in every fight that {name} would fall, {name} stays standing with 12 hit points.' },
  whirl: { n: 'Whirlwind', ab: 'whirl', d: 'A new action: strike every enemy within reach. Ready again after three rounds.' },

  dusk: { n: 'One with the Dark', icon: 'hide', d: '{name} can hide anywhere, even out in the open.', says: { hide: 'Vanish anywhere. Enemies pick somebody else until the next attack.' } },
  steady: { n: 'Steady Hand', icon: 'bow', d: 'Half cover is no help against shots, and full cover helps less.' },
  poison: { n: 'Nightshade', d: 'Backstab poisons. The enemy loses 4 hit points at the start of each of its next three turns.' },
  fleet: { n: 'Hit and Run', d: 'After an attack, {name} can move three squares more.' },
  pin: { n: 'Pinning Shot', ab: 'pin', d: 'A new action: a shot or a throw that also pins the enemy to the floor. Ready again after three rounds.' },
  deathblow: { n: 'Deathblow', d: 'Once a round, when a Backstab fells an enemy, {name} can act again.' },
  volley: { n: 'Rain of Arrows', ab: 'volley', d: 'A new action: shoot or throw at every enemy in an area. Ready again after four rounds.' },

  balm: { n: 'Healing Hands', icon: 'cure', more: { cure: 1 }, d: 'Cure Wounds heals 4 more, and can be cast one more time in every fight.', says: { cure: 'Heal an ally for 1d8+9. It also gets a fallen ally back up.' } },
  scour: { n: 'Scouring Light', icon: 'turn', d: 'Turn Undead also burns every undead within reach for 2d6.', says: { turn: 'Undead within four squares burn for 2d6, and may flee for two rounds.' } },
  circle: { n: 'Shared Mercy', d: 'Cure Wounds also heals everybody beside whoever it is cast on, for half as much.' },
  ward: { n: 'Warding Prayer', icon: 'bless', d: 'Bless lasts two rounds longer, and enemies hit whoever is blessed 10% less often.', says: { bless: 'Five rounds: +10% to hit, and enemies hit the party 10% less often.' } },
  smite: { n: 'Smite', ab: 'smite', d: 'A new action: a heavy blow for 3d6+4. Ready again after three rounds.' },
  miracle: { n: 'Miracle', ab: 'miracle', d: 'A new action, once in every fight: the whole party heals 15 hit points, and the fallen get up.' },
  light: { n: 'Pillar of Light', ab: 'light', d: 'A new action, once in every fight: 5d6 to every enemy in an area. Friends are spared.' },

  grace: { n: 'Healing Grace', icon: 'lay', more: { lay: 1 }, d: 'Lay on Hands heals 6 more, and can be used one more time in every fight.', says: { lay: 'Heal yourself or somebody beside you for 2d6+12. It gets the fallen up.' } },
  blades: { n: 'Two Blades', icon: 'blade', d: 'After every blow up close, the Hunting Blade strikes as well.', says: { blade: '{dmg} {where}. Up close, the Hunting Blade follows.' } },
  ambush: { n: 'First Blood', d: 'The first attack in every fight cannot miss, and does double damage.' },
  hunt: { n: 'The Hunt', d: 'Once a round, when a marked enemy falls to {name}, {name} can act again.' },
};
export const whose = id => Object.keys(CLASS).find(k => TREE[CLASS[k]].some(r => r.includes(id)));
const treeOf = (id, cls) => TREE[partsOf(cls || CLASS[whose(id)]).find(c => TREE[c].some(r => r.includes(id)))];
export const cost = (id, cls) => treeOf(id, cls)[2].includes(id) ? 2 : 1;
/** What leads to a talent. Any one of these is enough, and none are needed in the first row. */
export function before(id, cls) {
  const T = treeOf(id, cls), r = T.findIndex(q => q.includes(id)), i = T[r].indexOf(id);
  return !r ? [] : r === 1 ? T[0].filter((_, j) => i === 1 || j === (i >> 1)) : [T[1][i], T[1][i + 1]];
}
/** Why a talent cannot be learned with these already known, or ''. */
export function bar(id, known, points, cls) {
  const T = treeOf(id, cls), B = before(id, cls); if (known.includes(id)) return 'Learned';
  if (T[2].includes(id) && T[2].some(q => known.includes(q))) return 'Only one of these two';
  if (B.length && !B.some(q => known.includes(q))) return `Needs ${B.map(q => TALENTS[q].n).join(' or ')}`;
  return points < cost(id, cls) ? 'Not enough points' : '';
}
/** Words with the name of whoever they are about. */
export const named = (d, name) => d.replaceAll('{name}', name);

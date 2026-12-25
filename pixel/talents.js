// The talent trees. This file holds the words and the shape; what a talent does is in rules.js, wherever `knows` or `party` is asked for it.
/** Three rows for each person. The last row costs two points, and only one of its two can be learned. */
export const TREE = {
  corvin: [['kindle', 'memory'], ['sculpt', 'bolts', 'veil'], ['inferno', 'twin']],
  brannoc: [['wall', 'cleave'], ['tough', 'ram', 'riposte'], ['unbroken', 'whirl']],
  wren: [['dusk', 'steady'], ['poison', 'fleet', 'pin'], ['deathblow', 'volley']],
  isaude: [['balm', 'scour'], ['circle', 'ward', 'smite'], ['miracle', 'light']],
};
/** `ab` is an action that it adds to the bar, `hp` adds hit points, `more` adds uses, and `says` replaces the words of an action that it changes. `icon` borrows the picture of the action it improves. */
export const TALENTS = {
  kindle: { n: 'Leaping Flame', icon: 'ember', d: 'When Firefinger hits, the flame leaps to another enemy within two squares for 1d6+2.', says: { ember: '1d6+2, and it leaps to another enemy close by. It lights what burns.' } },
  memory: { n: 'A Good Memory', d: 'Corvin can take five spells into every fight instead of four.' },
  sculpt: { n: 'Careful Fire', icon: 'fireball', d: 'Fireball and Lightning Bolt pass over friends without harming them.', says: { fireball: '5d6 to every enemy in a wide burst. Friends are spared.', bolt: '5d6 to every enemy in a straight line. Friends are spared.' } },
  bolts: { n: 'Five Bolts', icon: 'missile', d: 'Magic Missile sends out five bolts instead of three.', says: { missile: 'Five bolts of 1d4+1 each. They never miss.' } },
  veil: { n: 'False Corvins', icon: 'mirror', d: 'Every fight begins with two false Corvins. Each one takes a hit instead.' },
  inferno: { n: 'Master of Fire', d: 'Burning floor does not hurt the party, and hurts enemies twice as much.' },
  twin: { n: 'The First Word', d: 'The first spell of every fight takes no action and is not used up.' },

  wall: { n: 'Shield Wall', d: 'Enemies hit anybody beside Brannoc 10% less often.' },
  cleave: { n: 'Cleave', d: 'When the Long Sword fells an enemy, Brannoc strikes another within reach at once. It can go on and on.', says: { sword: '1d8+4 to an enemy beside you. If it falls, strike another at once.' } },
  tough: { n: 'Old Soldier', hp: 12, d: 'Brannoc has 12 more hit points.' },
  ram: { n: 'Battering Ram', icon: 'bash', d: 'Shield Bash knocks an enemy back four squares, and anybody it is thrown against is hurt as well.', says: { bash: 'Knock an enemy back four squares: into fire, a wall, or its friends.' } },
  riposte: { n: 'Riposte', d: 'Once a round, when an enemy strikes at Brannoc and misses, Brannoc strikes back.' },
  unbroken: { n: 'Unbroken', d: 'The first time in every fight that Brannoc would fall, Brannoc stays standing with 12 hit points.' },
  whirl: { n: 'Whirlwind', ab: 'whirl', d: 'A new action: strike every enemy within reach. Ready again after three rounds.' },

  dusk: { n: 'One with the Dark', icon: 'hide', d: 'Wren can hide anywhere, even out in the open.', says: { hide: 'Vanish, wherever Wren is. Enemies cannot pick Wren until the next attack.' } },
  steady: { n: 'Steady Hand', icon: 'bow', d: 'Half cover no longer helps enemies against arrows, and full cover helps them less.' },
  poison: { n: 'Nightshade', d: 'Backstab poisons. The enemy loses 4 hit points at the start of each of its next three turns.' },
  fleet: { n: 'Hit and Run', d: 'After an attack, Wren can move three squares more.' },
  pin: { n: 'Pinning Shot', ab: 'pin', d: 'A new action: an arrow that also pins the enemy to the floor. Ready again after three rounds.' },
  deathblow: { n: 'Deathblow', d: 'Once a round, when a Backstab fells an enemy, Wren can act again.' },
  volley: { n: 'Rain of Arrows', ab: 'volley', d: 'A new action: shoot at every enemy in an area. Ready again after four rounds.' },

  balm: { n: 'Healing Hands', icon: 'cure', more: { cure: 1 }, d: 'Cure Wounds heals 4 more, and can be cast one more time in every fight.', says: { cure: 'Heal an ally for 1d8+9. It also gets a fallen ally back up.' } },
  scour: { n: 'Scouring Light', icon: 'turn', d: 'Turn Undead also burns every undead within reach for 2d6.', says: { turn: 'Undead within four squares burn for 2d6, and may flee for two rounds.' } },
  circle: { n: 'Shared Mercy', d: 'Cure Wounds also heals everybody beside whoever it is cast on, for half as much.' },
  ward: { n: 'Warding Prayer', icon: 'bless', d: 'Bless lasts two rounds longer, and enemies hit whoever is blessed 10% less often.', says: { bless: 'Five rounds: +10% to hit, and enemies hit the party 10% less often.' } },
  smite: { n: 'Smite', ab: 'smite', d: 'A new action: a heavy blow for 3d6+4. Ready again after three rounds.' },
  miracle: { n: 'Miracle', ab: 'miracle', d: 'A new action, once in every fight: the whole party heals 15 hit points, and the fallen get up.' },
  light: { n: 'Pillar of Light', ab: 'light', d: 'A new action, once in every fight: 5d6 to every enemy in an area. Friends are spared.' },
};
export const whose = id => Object.keys(TREE).find(k => TREE[k].some(r => r.includes(id)));
export const cost = id => TREE[whose(id)][2].includes(id) ? 2 : 1;
/** What leads to a talent. Any one of these is enough, and none are needed in the first row. */
export function before(id) { const T = TREE[whose(id)], r = T.findIndex(q => q.includes(id)), i = T[r].indexOf(id); return !r ? [] : r === 1 ? T[0].filter((_, j) => i === 1 || j === (i >> 1)) : [T[1][i], T[1][i + 1]]; }
/** Why a talent cannot be learned with these already known, or ''. */
export function bar(id, known, points) { const T = TREE[whose(id)], B = before(id); if (known.includes(id)) return 'Learned'; if (T[2].includes(id) && T[2].some(q => known.includes(q))) return 'Only one of these two'; if (B.length && !B.some(q => known.includes(q))) return `Needs ${B.map(q => TALENTS[q].n).join(' or ')}`; return points < cost(id) ? 'Not enough points' : ''; }

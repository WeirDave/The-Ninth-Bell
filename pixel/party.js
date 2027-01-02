// Who can go down under the abbey: ability scores, peoples, classes, levels, and the strangers who can be hired.
// Plain data and no drawing. Chance always comes from `r`, a function that returns 0 to 1.
import { LOOKS, sexOf } from './art-people.js';
import { TALENTS } from './talents.js';
import { DEFAULT_SPELLS, opensAt } from './rules.js';
import { PAIRS, SHARED, partsOf, isPair, isA, leaderOf } from './classes.js';
import { WEAPONS, usual, weaponOf } from './weapons.js';

export const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
export const ABILITY_NAME = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
/** What a score is good for, in a few words. */
export const ABILITY_USE = {
  str: 'Blows up close',
  dex: 'Bows, and dodging',
  con: 'Hit points',
  int: "A mage's spells",
  wis: 'Saves and healing',
  cha: 'Cheaper help',
};

/** `gift` is what a race is known for, in two words, and `play` says who should choose it. `adj` changes the rolled scores. The rest is what every one of them has: hit points, saves, armour class and to hit. */
export const RACES = {
  human: {
    gift: 'Any one class',
    play: 'A good choice for every class, and the only one for a paladin. The extra hit points help everybody.',
    name: 'Human',
    many: 'humans',
    adj: {},
    hp: 4,
    classes: ['fighter', 'paladin', 'ranger', 'cleric', 'thief', 'mage'],
    blurb:
      "Farmers, soldiers and beggars from the valley around Vessen. They take up any trade, and only a human can swear a paladin's oath. Nobody stays on their feet longer.",
  },
  elf: {
    gift: 'Sure aim',
    play: 'Makes a fine ranger, thief or mage. Put somebody sturdier in front, and let the elf pick the targets.',
    name: 'Elf',
    many: 'elves',
    adj: { dex: 1, con: -1 },
    hit: 1,
    classes: ['fighter', 'ranger', 'cleric', 'thief', 'mage'],
    blurb:
      "Long-lived people of the deep woods, with a hunter's eye. They hit more often than anybody, but they are slender. A ghoul's touch cannot paralyse them.",
  },
  halfelf: {
    gift: 'No weakness',
    play: 'Good for every class but the paladin. A safe choice when the dice are good already and need no help.',
    name: 'Half-elf',
    many: 'half-elves',
    adj: {},
    hp: 2,
    sv: 5,
    classes: ['fighter', 'ranger', 'cleric', 'thief', 'mage'],
    blurb:
      'Raised between two peoples, and at home with both. Tougher than an elf and more alert than a human. They have no great gift and no weakness.',
  },
  dwarf: {
    gift: 'Hard to kill',
    play: 'Makes a fighter who will not fall over, or a cleric who can stand in the front row.',
    name: 'Dwarf',
    many: 'dwarves',
    adj: { con: 1, cha: -1 },
    hp: 2,
    sv: 5,
    classes: ['fighter', 'cleric', 'thief'],
    blurb:
      'Miners and smiths from under the hills, at ease in the dark. They are hard to kill and harder to stop, but too blunt to hire help cheaply. They leave magic to others.',
  },
  gnome: {
    gift: 'Sharp mind',
    play: 'Makes the best mage of all, because no other race adds to Intelligence. Also the hardest to put a spell on.',
    name: 'Gnome',
    many: 'gnomes',
    adj: { int: 1, wis: -1 },
    sv: 10,
    classes: ['fighter', 'cleric', 'thief', 'mage'],
    blurb:
      'Tinkers and scholars who want to know how everything works. Sharp minds make fine mages, and they shrug off much that stops others. Prayer comes less easily to them.',
  },
  halfling: {
    gift: 'Hard to hit',
    play: 'Makes the best thief. As a fighter or a cleric, a halfling trades strong blows for not being hit.',
    name: 'Halfling',
    many: 'halflings',
    adj: { dex: 1, str: -1 },
    ac: 1,
    classes: ['fighter', 'cleric', 'thief'],
    blurb:
      'Quiet country people who would rather be at supper. Small, nimble and hard to hit, they are born thieves. Their blows are light, and they do not trust magic.',
  },
};

// Which pairs each people may have. The classic rules give humans none, and dwarves and halflings only the ones without magic.
const TWO = {
  elf: ['fighter+mage', 'fighter+thief', 'thief+mage', 'ranger+mage'],
  halfelf: PAIRS.filter(c => c !== 'cleric+thief'),
  dwarf: ['fighter+cleric', 'fighter+thief'],
  gnome: PAIRS.filter(c => !c.includes('ranger')),
  halfling: ['fighter+thief'],
};
for (const k in TWO) RACES[k].classes.push(...TWO[k]);

/** What a race is better and worse at, in words, straight from its numbers. The second value is false for a weakness. */
export function traitsOf(race) {
  const R = RACES[race],
    sign = n => (n > 0 ? '+' : '') + n;
  return [
    ...ABILITIES.filter(k => R.adj[k])
      .sort((a, b) => R.adj[b] - R.adj[a])
      .map(k => [`${ABILITY_NAME[k]} ${sign(R.adj[k])}`, R.adj[k] > 0]),
    ...(R.hp ? [[`${sign(R.hp)} hit points`, true]] : []),
    ...(R.hit ? [[`${sign(R.hit * 5)}% to hit`, true]] : []),
    ...(R.sv ? [[`${sign(R.sv)}% saves`, true]] : []),
    ...(R.ac ? [[`Hit ${R.ac * 5}% less often`, true]] : []),
  ];
}

/** `role` and `about` are for whoever is choosing a class, and `blurb` is the short form for the inn. `hp` is before the first hit die, so a human fighter with ordinary scores begins with 30 + 10 + 4. `step` is how many levels make the hit number better by one. */
export const CLASSES = {
  fighter: {
    role: 'Front line',
    about:
      'The wall that everybody stands behind. Fighters wear the heaviest armour, have the most hit points, and can make enemies attack nobody else. The easiest to begin with.',
    name: 'Fighter',
    prime: ['str'],
    min: { str: 9 },
    hd: 10,
    hp: 30,
    ac: 2,
    thac0: 16,
    sv: 55,
    mv: 5,
    step: 2,
    blurb: 'Stands in front, in plate. Hits hard, knocks enemies into fire, and draws them away from the others.',
  },
  paladin: {
    role: 'Holy knight',
    about:
      "A knight with an oath, in armour as heavy as a fighter's. Holds the front line, and once before each rest heals somebody with a touch, even somebody who has fallen.",
    name: 'Paladin',
    prime: ['str', 'cha'],
    min: { str: 12, con: 9, wis: 13, cha: 17 },
    hd: 10,
    hp: 27,
    ac: 2,
    thac0: 16,
    sv: 60,
    mv: 5,
    step: 2,
    blurb: 'A holy knight in plate, who can hold a line and heal with a touch. Few people ever qualify.',
  },
  ranger: {
    role: 'Hunter',
    about:
      'A hunter who is as good with a bow as with a blade, and quick on foot. Marks one enemy at a time, and then the whole party hits it more often and harder.',
    name: 'Ranger',
    prime: ['str', 'dex', 'wis'],
    min: { str: 13, dex: 13, con: 14, wis: 14 },
    hd: 10,
    hp: 28,
    ac: 4,
    thac0: 16,
    sv: 55,
    mv: 6,
    step: 2,
    blurb: 'A hunter who marks one enemy, so that everybody hits it harder. Few people ever qualify.',
  },
  cleric: {
    role: 'Healer',
    about:
      'A priest in chain mail who keeps everybody else alive. Heals wounds, gets the fallen back up, and drives off the undead. Most of what waits under the abbey is undead.',
    name: 'Cleric',
    prime: ['wis'],
    min: { wis: 9 },
    hd: 8,
    hp: 20,
    ac: 4,
    thac0: 17,
    sv: 60,
    mv: 5,
    step: 3,
    blurb: 'A priest in chain mail. Heals the wounded, gets the fallen back up, and makes the undead run.',
  },
  thief: {
    role: 'Sneak attacks',
    about:
      'A shadow with a bow and two knives. Easily hurt out in the open, and deadly from hiding or with a friend on the other side: a Backstab then does double damage.',
    name: 'Thief',
    prime: ['dex'],
    min: { dex: 9 },
    hd: 6,
    hp: 22,
    ac: 5,
    thac0: 16,
    sv: 55,
    mv: 6,
    step: 3,
    blurb: 'Quick, with a bow and knives. Hides beside cover, and does double damage from hiding.',
  },
  mage: {
    role: 'Spells',
    about:
      'The weakest body and the strongest magic. Burns, traps and blasts whole groups of enemies, but has to stand well back. Chooses four spells and a cantrip at each rest.',
    name: 'Mage',
    prime: ['int'],
    min: { int: 9 },
    hd: 4,
    hp: 13,
    ac: 6,
    thac0: 18,
    sv: 50,
    mv: 5,
    step: 4,
    spells: DEFAULT_SPELLS,
    blurb: 'Frail, but nobody is more dangerous. Sets webs alight, and fills whole rooms with fire.',
  },
};
export const CORE = ['fighter', 'cleric', 'thief', 'mage'],
  SINGLE = Object.keys(CLASSES);
/** Two classes at once. The words are here, and the numbers follow from the halves. */
const PAIR_WORDS = {
  'fighter+mage': {
    role: 'Sword and spell',
    about:
      "Fights in the front row in a robe, with a sword in one hand and fire in the other. Does two jobs, but has nothing like a fighter's armour.",
    blurb: 'A fighter in a robe. Strikes hard, stands in front, and knows a few spells.',
  },
  'fighter+thief': {
    role: 'Dirty fighter',
    about:
      'Holds a line when it must be held, and stabs from behind when it need not be. Every blow from hiding does double damage, with any weapon.',
    blurb: 'Fights in leather. Knocks enemies down in front, and stabs them from behind.',
  },
  'fighter+cleric': {
    role: 'Battle priest',
    about:
      'Stands in front with a mace, challenges the dead, and heals whoever they hurt. The steadiest pair of all, in chain mail and without an edged blade.',
    blurb: 'Holds the front line in chain mail, and heals whoever stands beside it.',
  },
  'cleric+mage': {
    role: 'All magic',
    about:
      "Every prayer of a cleric and a few of a mage's spells. Nobody can do more things in a fight, and few are easier to hurt, so stand well back.",
    blurb: 'Heals, blesses and throws fire, all from the back row and in a robe.',
  },
  'cleric+thief': {
    role: 'Quiet healer',
    about:
      'Heals friends, hides, and comes out behind an enemy with a club. The dead run from the front of this one, and never see the back.',
    blurb: 'Closes wounds, then steps into the dark and opens some.',
  },
  'thief+mage': {
    role: 'Unseen caster',
    about: 'Hides, stabs and sets things on fire. Quick on foot and hard to find, which helps, because a robe and a few hit points do not.',
    blurb: 'Quick and sly. Shoots and stabs from hiding, and knows a few spells.',
  },
  'ranger+mage': {
    role: 'Spell hunter',
    about:
      'Marks an enemy for everybody, then shoots it, or burns it. As good a shot as any ranger, but in a light robe. Very few people ever qualify.',
    blurb: 'Marks one enemy, and hunts it with a bow and a few spells.',
  },
  'ranger+cleric': {
    role: 'Holy hunter',
    about:
      'Marks one enemy for the whole party and keeps that party on its feet. At home in the front row or behind it. Very few people ever qualify.',
    blurb: 'Marks an enemy so that everybody hits it harder, and heals them afterwards.',
  },
};
/** Whose armour somebody of two classes wears: the lighter of the two, because a mage cannot cast and a thief cannot hide in more. */
export const wears = cls => partsOf(cls).reduce((a, b) => (CLASSES[b].ac >= CLASSES[a].ac ? b : a));
/** What somebody has on top of the mean of two classes if one of them is a mage, who is also a level or two behind. Without it, they fell in half of all fights on the lower levels. */
const ROBE = 6;
for (const id of PAIRS) {
  const [a, b] = partsOf(id).map(c => CLASSES[c]),
    mean = k => (a[k] + b[k]) / 2,
    min = { ...a.min };
  for (const k in b.min) min[k] = Math.max(min[k] || 0, b.min[k]);
  CLASSES[id] = {
    ...PAIR_WORDS[id],
    name: `${a.name}/${b.name}`,
    prime: [...new Set([...a.prime, ...b.prime])],
    min,
    hd: mean('hd'),
    hp: Math.floor(mean('hp')) + (b.spells ? ROBE : 0),
    ac: CLASSES[wears(id)].ac,
    thac0: Math.min(a.thac0, b.thac0),
    step: Math.min(a.step, b.step),
    sv: Math.max(a.sv, b.sv),
    mv: Math.max(a.mv, b.mv),
    ...(b.spells ? { spells: ['missile', 'fireball'] } : {}),
  };
}
/** How many spells somebody takes into a fight. Half a mage has half as many. */
export const slots = m => (isA(m, 'mage') ? (isPair(m.cls) ? 2 : 4) + (m.talents.includes('memory') ? 1 : 0) : 0);

/** How many prayers a cleric chooses, alone or as one of two classes. Turn Undead comes on top. */
export const praying = m => (isA(m, 'cleric') ? 3 : 0);
/** What every cleric had before there was a choice: Cure Wounds twice, and Bless. */
const DEFAULT_PRAYERS = ['cure', 'cure', 'bless'];
/** Gives somebody the cantrip and the prayers that they begin with, if they have none written down. */
export function chooses(m) {
  if (isA(m, 'mage')) m.cantrip ??= 'ember';
  if (isA(m, 'cleric')) m.prayers ??= [...DEFAULT_PRAYERS];
  return m;
}

export const NAMES = {
  human: [
    'Rowan',
    'Maren',
    'Osric',
    'Tilda',
    'Garrick',
    'Linnet',
    'Hale',
    'Brisa',
    'Edric',
    'Wenna',
    'Sable',
    'Jory',
    'Agnes',
    'Dunstan',
    'Merrin',
    'Piers',
    'Hester',
    'Wystan',
    'Edith',
    'Godwin',
    'Rohese',
    'Tobias',
    'Avice',
    'Conrad',
    'Sunniva',
    'Ranulf',
    'Gisela',
    'Warin',
    'Petra',
    'Hamond',
    'Cecily',
    'Emeric',
  ],
  elf: [
    'Aelis',
    'Sorrel',
    'Thalien',
    'Ilvane',
    'Caelan',
    'Lirien',
    'Faelan',
    'Nuala',
    'Elowen',
    'Sylvar',
    'Miriel',
    'Tamsin',
    'Elaria',
    'Aerion',
    'Saelis',
    'Vaelin',
    'Amarisse',
    'Taeron',
    'Vaelora',
    'Ithen',
    'Nimue',
    'Eldrin',
    'Eirlys',
    'Maelor',
    'Ilyana',
    'Aurelin',
    'Sylria',
    'Erolan',
    'Faelwen',
    'Galinor',
    'Orielle',
    'Celorin',
  ],
  halfelf: [
    'Kestrel',
    'Arden',
    'Lyra',
    'Devin',
    'Talis',
    'Ember',
    'Soren',
    'Mirela',
    'Rhys',
    'Maeve',
    'Corra',
    'Teague',
    'Isolde',
    'Tristan',
    'Brenna',
    'Gareth',
    'Selene',
    'Lorcan',
    'Wynne',
    'Alden',
    'Tessaly',
    'Evander',
    'Aveline',
    'Bastian',
    'Rosalind',
    'Callum',
    'Seren',
    'Merrick',
    'Bronwyn',
    'Ronan',
    'Orla',
    'Ivor',
  ],
  dwarf: [
    'Boran',
    'Hilda',
    'Dagna',
    'Gunnar',
    'Brokk',
    'Gerda',
    'Ulfgar',
    'Magna',
    'Orsik',
    'Runa',
    'Torvin',
    'Helga',
    'Sigrun',
    'Durgan',
    'Thyra',
    'Odrik',
    'Astrid',
    'Grimmar',
    'Ingra',
    'Kettil',
    'Bergit',
    'Rurik',
    'Ragna',
    'Borgar',
    'Solveig',
    'Hrolf',
    'Brynja',
    'Sindri',
    'Yrsa',
    'Skarde',
    'Torunn',
    'Bjarni',
  ],
  gnome: [
    'Fizzle',
    'Nim',
    'Pocket',
    'Bramble',
    'Tock',
    'Wimble',
    'Quill',
    'Dabble',
    'Sprocket',
    'Minnow',
    'Ludo',
    'Pip',
    'Tibby',
    'Cogwin',
    'Dimity',
    'Cogsley',
    'Bobbin',
    'Bodger',
    'Thimble',
    'Fipps',
    'Pepper',
    'Bodkin',
    'Tuppence',
    'Fidget',
    'Tilly',
    'Fenwick',
    'Mopsy',
    'Nackle',
    'Pernilla',
    'Wendel',
    'Trixie',
    'Tobbin',
  ],
  halfling: [
    'Poppy',
    'Milo',
    'Bertram',
    'Clover',
    'Tansy',
    'Finch',
    'Rosie',
    'Burdock',
    'Juniper',
    'Barley',
    'Nettle',
    'Dill',
    'Primrose',
    'Perrin',
    'Daisy',
    'Tuck',
    'Bryony',
    'Cob',
    'Lavender',
    'Rufus',
    'Petunia',
    'Toby',
    'Hazel',
    'Osbert',
    'Peony',
    'Hobson',
    'Willa',
    'Wilfred',
    'Merrily',
    'Barnaby',
    'Fennel',
    'Dobbin',
  ],
};

/** The names of women. All the others belong to men, and every people has as many of the one as of the other. */
const HERS = new Set(
  (
    'Maren Tilda Linnet Brisa Wenna Sable Agnes Merrin Aelis Lirien Nuala Elowen Miriel Tamsin Kestrel Lyra Ember Mirela Maeve Corra ' +
    'Hilda Dagna Gerda Magna Runa Helga Nim Pocket Bramble Dabble Minnow Pip Poppy Clover Tansy Rosie Juniper Nettle ' +
    'Hester Edith Rohese Avice Sunniva Gisela Petra Cecily Elaria Saelis Amarisse Vaelora Nimue Eirlys Ilyana Sylria Faelwen Orielle Isolde ' +
    'Brenna Selene Wynne Tessaly Aveline Rosalind Seren Bronwyn Orla Sigrun Thyra Astrid Ingra Bergit Ragna Solveig Brynja Yrsa Torunn ' +
    'Tibby Dimity Bobbin Thimble Pepper Tuppence Tilly Mopsy Pernilla Trixie Primrose Daisy Bryony Lavender Petunia Hazel Peony Willa Merrily ' +
    'Fennel'
  ).split(' '),
);
/** Whether a name from the lists is that of a woman, 'f', or of a man, 'm'. These are the values of the 3D version as well. */
export const sexOfName = name => (HERS.has(name) ? 'f' : 'm');

// What strangers say for themselves at the inn.
const SAYS = {
  fighter: [
    'I have defended bridges and gates. I can do the same in a crypt.',
    'Tell me who to stand in front of, and I will stand there.',
    'I take the blows, so that my friends get home alive.',
    'I know nothing about bells, but I can hold a door against anybody.',
    'I have fought in nineteen battles, and I am still alive.',
    'I cannot sleep with that bell ringing. I want to help to stop it.',
    'I am not afraid of the dead. I have fought worse than them.',
  ],
  paladin: [
    'I swore to fight evil wherever I find it. There is plenty of it here.',
    'The dead have a right to their rest. I want to give it back to them.',
    'I keep only what I need to live. The rest of my pay goes to the chapel.',
    'I do not lie or steal, and I never leave a friend behind.',
  ],
  ranger: [
    'I have followed the tracks of the dead. They all lead to that abbey.',
    'Show me an enemy, and I will hit it. I seldom miss.',
    'The bell has driven all the animals out of this valley. I want to stop it.',
    'I have lived in the woods for years. I can find my way anywhere.',
  ],
  cleric: [
    'I can heal your wounds, and the dead are afraid of my prayers.',
    'I buried some of those people myself. I want them to rest again.',
    'If you fall, I will get you up. I expect the same from you.',
    'A bell should call people to prayer. That one wakes the dead.',
    'I have bandages with me, and I know how to use them.',
    'Take me with you. I will do my best to keep all of you alive.',
  ],
  thief: [
    'I am a thief, but I do not steal from the people I work with.',
    'I have not yet met a lock that I could not open.',
    'I am good at hiding. The enemy will not see me coming.',
    'I had to leave the city. Some people there wanted to kill me.',
    'You attack them from the front, and I will come from behind.',
    'I always know the quickest way out. That has saved my life before.',
    'They say that the monks hid gold down there. I would like to find it.',
    'I do not fight face to face. I hide, and I strike from behind.',
  ],
  mage: [
    'When I throw fire, stay behind me, or you will be burned as well.',
    'The college sent me away, because my spell burned the building down.',
    'I know a great many spells. Tell me which of them you need.',
    'There is magic in the sound of that bell. I want to know how it works.',
    'The dead are dry, and they burn well. I can set them on fire.',
    'I am not strong, and I wear no armour. Please protect me.',
  ],
};

/** Somebody of two classes speaks for both at once: half of a pair would say things that are not true of the other half. */
export const PAIR_SAYS = {
  'fighter+mage': [
    "I've got a sword in one hand and a fire in the other. Pick one.",
    'The college wanted scholars. The army wanted soldiers. I left both.',
    "I stand in front, but I'm wearing a robe. Don't dawdle behind me.",
    'I burn them first. Whatever is left gets the sword.',
  ],
  'fighter+thief': [
    "I'll hold the door, or I'll go round behind them. You choose.",
    "I don't fight fair, and I've never lost to anybody who does.",
    'I was a soldier by day. At night I was worse.',
    "My last fair fight was years ago. I didn't care for it.",
  ],
  'fighter+cleric': [
    "I'll stand in front of you, and I'll patch you up afterwards.",
    'I pray first. Then I hit them with a mace.',
    'The dead are afraid of my prayers. The mace is for the rest.',
    "I've buried soldiers, and I've been one. Burying is harder.",
  ],
  'cleric+mage': [
    'I learned to pray, and then I learned to burn things. Both help.',
    "I can heal you and throw fire. I can't do it with somebody on me.",
    'The chapel has one half of the answer, and the college the other.',
    "That bell is a prayer or a spell. I'd know which if I got closer.",
  ],
  'cleric+thief': [
    "I bury the dead at night. You'd be surprised what I find.",
    "I'll close your wounds, and I can open most doors.",
    "I pray for the people I rob. It's the least I can do.",
    "You won't see me until you're hurt. Then I'll be right there.",
  ],
  'thief+mage': [
    "If you can't find me, good. Neither can they.",
    'Locks, pockets, fireballs. I like things that open suddenly.',
    "I stole my first spellbook. It was the best thing I've ever taken.",
    "I've got a robe and no armour, so I make sure nobody sees me.",
  ],
  'ranger+mage': [
    "I hunt by moonlight, and I don't always need an arrow.",
    'The woods taught me to shoot, and an old owl taught me the rest.',
    "I'll mark one for you. If you miss it, I'll burn it.",
    "There's magic in the forest too. It has better manners.",
  ],
  'ranger+cleric': [
    "I'll find them, you hit them, and I'll heal whoever is left.",
    'My chapel has no roof. It has trees, and nobody steals the candles.',
    'I track the dead so that I can lay them to rest.',
    "I've set the legs of wolves. Yours will be easier.",
  ],
};
/** How much a score moves the number that is needed on the die in a check: one for every two points above or below the average of 10. */
export const checkMod = score => Math.trunc((score - 10) / 2);
const mod = x => (x >= 18 ? 3 : x === 17 ? 2 : x >= 15 ? 1 : x >= 8 ? 0 : x >= 6 ? -1 : -2);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (r, L) => L[Math.floor(r() * L.length)];
const die = (r, n) => 1 + Math.floor(r() * n);
const total = q => q.reduce((a, b) => a + b, 0) - Math.min(...q);
const signed = n => (n > 0 ? '+' : '') + n;

/** The scores with what somebody's people add or take away. */
export function adjusted(race, ab) {
  return Object.fromEntries(ABILITIES.map(k => [k, clamp(ab[k] + (RACES[race].adj[k] || 0), 3, 19)]));
}
/** What a score changes, in two or three words, or '' for an ordinary one. */
export function effectOf(k, score) {
  const b = mod(score);
  if (!b) return '';
  return {
    str: `${signed(b)} damage`,
    dex: `${signed(b)} armour`,
    con: `${signed(3 * b)} hit points`,
    int: b < 0 ? '' : `Spells ${signed(Math.min(2, b))}`,
    wis: `${signed(5 * b)}% saves`,
    cha: b < 0 ? `Fees +${-7 * b}%` : `Fees -${7 * b}%`,
  }[k];
}

/** Four dice for each score, of which the lowest does not count. `dice` keeps all four, so that they can be shown. */
export function rollAbilities(r) {
  const dice = Object.fromEntries(ABILITIES.map(k => [k, [die(r, 6), die(r, 6), die(r, 6), die(r, 6)]]));
  return { dice, ab: Object.fromEntries(ABILITIES.map(k => [k, total(dice[k])])) };
}
/** What stands in the way of a class: the scores that are too low, as [score, needed]. `ab` is before anybody's people change it. */
export function lacks(cls, race, ab) {
  const A = adjusted(race, ab);
  return Object.entries(CLASSES[cls].min).filter(([k, v]) => A[k] < v);
}
export const qualifies = (cls, race, ab) => RACES[race].classes.includes(cls) && !lacks(cls, race, ab).length;

/** Where the hit points of new levels come from, in words: `dice` is what was rolled on the hit dice with `hd` sides. */
export function whyHits(dice, hd, con) {
  const n = dice.length,
    half = dice.reduce((t, d) => t + (d >> 1), 0),
    tough = con >= 17;
  return `${n > 2 ? `${dice.reduce((a, b) => a + b, 0)} on ${n} hit dice` : `${dice.join(' and ')} on the d${hd}`}: half is ${half}, +${n} ${tough ? '' : 'for the '}level${n > 1 ? 's' : ''}${tough ? `, +${n} Constitution` : ''}`;
}
/** How well scores suit a class. Only for comparing. */
const suit = (cls, ab) => CLASSES[cls].prime.reduce((n, k) => n + ab[k], 0) / CLASSES[cls].prime.length + ab.con * 0.3 + ab.dex * 0.15;
/** Whether every class that somebody has gets a main score of at least `n`. */
const good = (cls, ab, n = 14) => partsOf(cls).every(c => CLASSES[c].prime.some(k => ab[k] >= n));
/** Rolls until somebody could be this class and would be good at it. Gives the same as rollAbilities. */
export function rollFor(cls, race, r) {
  let best = null,
    found = 0;
  for (let i = 0; i < 6000 && found < 3; i++) {
    const q = rollAbilities(r),
      A = adjusted(race, q.ab);
    if (lacks(cls, race, q.ab).length || ABILITIES.reduce((n, k) => n + q.ab[k], 0) < 70 || !good(cls, A)) continue;
    found++;
    if (!best || suit(cls, A) > suit(cls, adjusted(race, best.ab))) best = q;
  }
  if (best) return best;
  // A run of dice that never gives it, which only a broken `r` does: raise what is too low.
  const q = rollAbilities(r);
  for (const [k, v] of Object.entries(CLASSES[cls].min)) {
    const need = v - (RACES[race].adj[k] || 0);
    if (q.ab[k] < need) {
      const a = Math.ceil(need / 3),
        b = Math.ceil((need - a) / 2);
      q.dice[k] = [a, b, need - a - b, 1];
      q.ab[k] = need;
    }
  }
  return q;
}

/** `ab` is what was rolled, before the changes that somebody's people make. */
export function makeMember({ id = 'm1', name, cls, race, look = 0, sex, hair, cloth, ab, wep = usual(cls) }) {
  const m = {
    id,
    name,
    cls,
    race,
    look,
    sex: sexOf({ cls, race, look, sex }),
    ...(hair && { hair }),
    ...(cloth && { cloth }),
    wep,
    ab: adjusted(race, ab),
    level: 1,
    xp: 0,
    rolls: [CLASSES[cls].hd],
    hp: 0,
    talents: [],
    fresh: [],
    points: 1,
    raise: 0,
    raised: [],
    plus: { w: 0, a: 0 },
    finds: [],
    spells: [...(CLASSES[cls].spells || [])],
  };
  chooses(m);
  m.hp = stats(m).max;
  return m;
}

/** The score that somebody's weapon needs. Thieves and rangers fight with whichever is better, and so does everybody with a light weapon or one that is shot or thrown. */
const armOf = m => {
  const W = WEAPONS[weaponOf(m)];
  return m.cls === 'mage'
    ? mod(m.ab.int)
    : isA(m, 'thief', 'ranger') || W.light || W.range
      ? Math.max(mod(m.ab.str), mod(m.ab.dex))
      : mod(m.ab.str);
};
/**
 * Everything a fight needs to know, from class, people, scores, level and the talents that add hit points. Finds and the smith's work come on top.
 * `arc` is what Firefinger and the other cantrips have instead of `hit` and `dmg` in the hand of somebody with two classes, because it needs Intelligence and the weapon does not.
 * `hit` is in steps of 5%, `pow` makes spells harder to resist, and `heal` is added to everything that heals.
 */
export function stats(m) {
  const C = CLASSES[m.cls],
    R = RACES[m.race],
    up = m.level - 1,
    con = mod(m.ab.con),
    arm = armOf(m);
  // A later hit die counts half, or the party would outgrow everything that hits it.
  const grown = m.rolls.slice(1).reduce((n, q) => n + 1 + (q >> 1) + (con > 1 ? 1 : 0), 0);
  const learned = m.talents.reduce((n, t) => n + (TALENTS[t]?.hp || 0), 0);
  return {
    max: Math.max(6, C.hp + 3 * con + (R.hp || 0) + m.rolls[0] + grown + learned),
    ac: C.ac - mod(m.ab.dex) - (R.ac || 0),
    thac0: C.thac0 - Math.floor(up / C.step),
    sv: clamp(C.sv + 5 * mod(m.ab.wis) + (R.sv || 0) + 5 * Math.floor(up / 3), 30, 85),
    mv: C.mv,
    hit: Math.ceil(arm / 2) + (R.hit || 0),
    dmg: arm,
    pow: clamp(mod(m.ab.int), 0, 2),
    ...(isPair(m.cls) && isA(m, 'mage') ? { arc: { hit: Math.ceil(mod(m.ab.int) / 2) + (R.hit || 0), plus: mod(m.ab.int) } } : {}),
    heal: isA(m, 'cleric', 'paladin') ? Math.max(0, mod(m.ab.wis)) : 0,
  };
}

/** What each level needs, at about 100 for an ordinary fight. */
export const XP = [0, 100, 500, 900, 1400, 2000, 2800, 4000];
export const TOP_LEVEL = XP.length;
/** What the quickest of these people adds to the die for who moves first. */
export const quickest = party => Math.max(...party.map(m => mod(m.ab.dex)));
/** The experience at which somebody of a class has a level. */
export const xpFor = (cls, level) => (level > TOP_LEVEL ? null : XP[level - 1] * (isPair(cls) ? SHARED : 1));
export const nextXp = m => xpFor(m.cls, m.level + 1);
/** Every so many levels somebody may raise one ability score by one, as in the classic rules, but not past the best that dice can give. */
export const RAISE_EVERY = 4,
  RAISE_TO = 18;
/** How many ability points somebody has been given by a level. */
export const raisesBy = level => Math.floor(level / RAISE_EVERY);
/** What a score that was changed to `to` would do for somebody, as short phrases. Compared through `stats`, so that it can never say something that a fight does not do. */
export function gains(m, k, to = m.ab[k] + 1) {
  const a = stats(m),
    n = { ...m, ab: { ...m.ab, [k]: to } },
    b = stats(n),
    d = q => (b[q] || 0) - (a[q] || 0),
    out = [],
    add = (v, s) => {
      if (v) out.push(s);
    };
  add(d('max'), `${signed(d('max'))} hit points`);
  add(d('hit'), `${signed(5 * d('hit'))}% to hit`);
  add(d('dmg'), `${signed(d('dmg'))} damage`);
  if (a.arc && b.arc.plus !== a.arc.plus) out.push(`${signed(b.arc.plus - a.arc.plus)} cantrip damage`);
  add(d('ac'), `${-5 * d('ac')}% harder to hit`);
  add(d('sv'), `${signed(d('sv'))}% saves`);
  add(d('pow'), `foes resist ${5 * d('pow')}% less`);
  add(d('heal'), `${signed(d('heal'))} to all healing`);
  if (k === 'cha' && mod(to) !== mod(m.ab.cha)) out.push(`${7 * (mod(to) - mod(m.ab.cha))}% off hiring fees`);
  const c = checkMod(to) - checkMod(m.ab[k]);
  add(c, `${signed(c)} to checks`);
  return out;
}
/** The next score that changes anything for somebody, as { to, gains }, or null if none does. */
export function nextGain(m, k) {
  for (let to = m.ab[k] + 1; to <= RAISE_TO; to++) {
    const L = gains(m, k, to);
    if (L.length) return { to, gains: L };
  }
  return null;
}
function levelUp(m, r) {
  const hd = CLASSES[m.cls].hd,
    was = stats(m).max;
  m.level++;
  m.points++;
  if (m.level % RAISE_EVERY === 0) m.raise = (m.raise || 0) + 1;
  m.rolls.push(Math.max(Math.ceil(hd / 2), die(r, hd)));
  m.hp += stats(m).max - was;
}
/** Adds experience and returns how many levels were gained. Without `r`, every hit die is an average one. */
export function grant(m, xp, r = () => 0.5) {
  const was = m.level;
  m.xp += Math.max(0, Math.round(xp));
  while (m.level < TOP_LEVEL && m.xp >= nextXp(m)) levelUp(m, r);
  return m.level - was;
}

/** A name of somebody of a people, and of a woman or a man if `sex` says so. */
export function nameFor(race, r, taken = [], sex = null) {
  const all = NAMES[race].filter(n => !sex || sexOfName(n) === sex),
    free = all.filter(n => !taken.includes(n));
  return pick(r, free.length ? free : all);
}
/** A race that can be this class. About half of all people in Vessen are human. */
function raceFor(cls, r) {
  const L = Object.keys(RACES).filter(k => RACES[k].classes.includes(cls));
  return L.includes('human') && r() < 0.45 ? 'human' : pick(r, L);
}
/** A whole character for somebody who does not want to choose. Two of three have one of the four basic classes. The third is a paladin, a ranger or multi-class. */
export function anybody(r) {
  const cls = pick(r, r() < 2 / 3 ? CORE : r() < 0.5 ? ['paladin', 'ranger'] : PAIRS),
    race = raceFor(cls, r),
    look = Math.floor(r() * LOOKS[cls].length),
    name = nameFor(race, r);
  return { cls, race, look, name, sex: sexOfName(name), ...rollFor(cls, race, r) };
}
/** What clerics for hire pray for, the best first: those who heal, and those who fight. */
const HEALING = ['serious', 'serious', 'cure', 'cure', 'spirit', 'bless'],
  FIGHTING = ['spirit', 'serious', 'cure', 'bless', 'protect'];

/**
 * What somebody is best at, so that a cleric who heals can be told from one who fights. It is real: their two highest scores are `best` as far as the class
 * allows, they carry one of `wep`, a mage has learned `spells`, or `later` once Ice Storm is open, and whoever is past the first level has learned the talent `tal`.
 * A cleric brings the first of `prayers` that are open at their level. One that stands there twice is brought twice.
 */
export const LEANINGS = {
  fighter: {
    guard: {
      n: 'Defender',
      best: ['con', 'str'],
      wep: ['sword', 'mace', 'flail'],
      tal: 'wall',
      d: 'Takes a beating, and keeps enemies away from the others.',
    },
    heavy: {
      n: 'Bruiser',
      best: ['str', 'con'],
      wep: ['great', 'axe', 'halberd'],
      tal: 'cleave',
      d: 'Strikes the hardest blows in the party.',
    },
    quick: { n: 'Duellist', best: ['dex', 'str'], wep: ['short'], tal: 'wall', d: 'Hard to hit, and seldom misses.' },
  },
  cleric: {
    healer: {
      n: 'Healer',
      best: ['wis', 'con'],
      wep: ['mace', 'staff'],
      tal: 'balm',
      prayers: HEALING,
      d: 'High Wisdom makes every healing prayer stronger.',
    },
    warrior: {
      n: 'Warrior',
      best: ['str', 'con'],
      wep: ['hammer', 'flail'],
      tal: 'scour',
      prayers: FIGHTING,
      d: 'Fights in the front row, and heals less.',
    },
  },
  thief: {
    archer: { n: 'Archer', best: ['dex', 'wis'], wep: ['bow'], tal: 'steady', d: 'Shoots from far away, and stabs only what comes close.' },
    stabber: {
      n: 'Backstab',
      best: ['dex', 'con'],
      wep: ['short', 'sword', 'broad'],
      tal: 'dusk',
      d: 'Hides, and stabs from behind for double damage.',
    },
    thrower: { n: 'Thrower', best: ['dex', 'str'], wep: ['knives'], tal: 'dusk', d: 'Hides, and throws knives for double damage.' },
  },
  mage: {
    fire: {
      n: 'Fire mage',
      best: ['int', 'dex'],
      wep: ['darts', 'sling'],
      tal: 'kindle',
      spells: ['missile', 'fireball', 'bolt', 'grease'],
      later: ['ice', 'fireball', 'missile', 'bolt'],
      d: 'Has learned the spells that do the most damage.',
    },
    binder: {
      n: 'Binder',
      best: ['int', 'con'],
      wep: ['staff'],
      tal: 'memory',
      spells: ['web', 'grease', 'missile', 'fireball', 'sleep'],
      later: ['ice', 'slow', 'missile', 'fireball', 'web'],
      d: 'Holds enemies back with spells, and then burns them.',
    },
  },
  ranger: {
    archer: {
      n: 'Archer',
      best: ['dex', 'con'],
      wep: ['bow', 'longbow'],
      tal: 'steady',
      d: 'Shoots from far away, whatever is in between.',
    },
    blades: {
      n: 'Brawler',
      best: ['str', 'con'],
      wep: ['sword', 'axe', 'broad'],
      tal: 'blades',
      d: 'Fights up close with a weapon in each hand.',
    },
  },
  paladin: {
    guard: {
      n: 'Defender',
      best: ['con', 'str'],
      wep: ['sword', 'mace'],
      tal: 'wall',
      d: 'Takes a beating, and keeps enemies away from the others.',
    },
    healer: { n: 'Healer', best: ['wis', 'con'], wep: ['sword', 'staff'], tal: 'grace', d: 'Lays on hands for more than others can.' },
  },
};
Object.assign(LEANINGS, {
  'fighter+mage': {
    sword: {
      n: 'Warrior',
      best: ['str', 'int'],
      wep: ['sword', 'broad'],
      tal: 'wall',
      spells: ['mirror', 'fireball', 'missile'],
      d: 'Fights in front, behind a few false images.',
    },
    fire: {
      n: 'Fire mage',
      best: ['int', 'str'],
      wep: ['spear', 'bow'],
      tal: 'kindle',
      spells: ['fireball', 'acid', 'missile', 'bolt'],
      later: ['fireball', 'ice', 'missile'],
      d: 'Burns them first, and strikes at what is left.',
    },
  },
  'fighter+thief': {
    duel: { n: 'Duellist', best: ['dex', 'str'], wep: ['short'], tal: 'cleave', d: 'Hard to hit, and never short of somebody to stab.' },
    lurker: { n: 'Lurker', best: ['str', 'dex'], wep: ['sword', 'broad'], tal: 'dusk', d: 'Hides anywhere, and strikes hard from behind.' },
  },
  'fighter+cleric': {
    guard: {
      n: 'Defender',
      best: ['con', 'str'],
      wep: ['mace', 'flail'],
      tal: 'wall',
      prayers: FIGHTING,
      d: 'Takes the blows, and closes the wounds later.',
    },
    healer: {
      n: 'Healer',
      best: ['wis', 'str'],
      wep: ['mace', 'hammer'],
      tal: 'balm',
      prayers: HEALING,
      d: 'High Wisdom makes every healing prayer stronger.',
    },
  },
  'cleric+mage': {
    healer: {
      n: 'Healer',
      best: ['wis', 'int'],
      wep: ['mace', 'staff'],
      tal: 'balm',
      spells: ['web', 'fireball', 'missile'],
      later: ['ice', 'web', 'haste'],
      prayers: HEALING,
      d: 'Heals, and holds enemies back with spells.',
    },
    fire: {
      n: 'Fire mage',
      best: ['int', 'wis'],
      wep: ['sling'],
      tal: 'kindle',
      spells: ['fireball', 'acid', 'missile', 'bolt'],
      later: ['fireball', 'ice', 'missile'],
      prayers: FIGHTING,
      d: 'Burns them first, and prays for them later.',
    },
  },
  'cleric+thief': {
    healer: {
      n: 'Healer',
      best: ['wis', 'dex'],
      wep: ['sling', 'staff'],
      tal: 'balm',
      prayers: HEALING,
      d: 'High Wisdom makes every healing prayer stronger.',
    },
    stabber: {
      n: 'Backstab',
      best: ['dex', 'wis'],
      wep: ['club', 'mace'],
      tal: 'dusk',
      prayers: FIGHTING,
      d: 'Hides, and strikes from behind for double damage.',
    },
  },
  'thief+mage': {
    fire: {
      n: 'Fire mage',
      best: ['int', 'dex'],
      wep: ['bow', 'darts'],
      tal: 'kindle',
      spells: ['fireball', 'acid', 'missile', 'bolt'],
      later: ['fireball', 'ice', 'missile'],
      d: 'Has learned the spells that do the most damage.',
    },
    stabber: {
      n: 'Backstab',
      best: ['dex', 'int'],
      wep: ['short', 'broad'],
      tal: 'dusk',
      spells: ['mirror', 'fireball', 'missile'],
      d: 'Hides, and stabs from behind for double damage.',
    },
  },
  'ranger+mage': {
    archer: {
      n: 'Archer',
      best: ['dex', 'int'],
      wep: ['bow', 'longbow'],
      tal: 'steady',
      spells: ['fireball', 'acid', 'missile', 'bolt'],
      later: ['fireball', 'ice', 'missile'],
      d: 'Shoots from far away, whatever is in between.',
    },
    blades: {
      n: 'Brawler',
      best: ['str', 'int'],
      wep: ['sword', 'axe'],
      tal: 'blades',
      spells: ['mirror', 'fireball', 'missile'],
      d: 'Fights up close with a weapon in each hand.',
    },
  },
  'ranger+cleric': {
    healer: {
      n: 'Healer',
      best: ['wis', 'dex'],
      wep: ['sling', 'mace'],
      tal: 'balm',
      prayers: HEALING,
      d: 'High Wisdom makes every healing prayer stronger.',
    },
    blades: {
      n: 'Brawler',
      best: ['str', 'con'],
      wep: ['hammer', 'flail'],
      tal: 'blades',
      prayers: FIGHTING,
      d: 'Fights up close with a weapon in each hand.',
    },
  },
});
export const leaningOf = m => LEANINGS[m.cls][m.lean] || null;
/** The leaning of somebody who was made before there were any, from what they have learned and then from their scores. */
export function guessLeaning(m) {
  const L = LEANINGS[m.cls],
    worth = k =>
      (m.talents.includes(L[k].tal) ? 100 : 0) + (L[k].wep.includes(weaponOf(m)) ? 1 : 0) + 2 * m.ab[L[k].best[0]] + m.ab[L[k].best[1]];
  return Object.keys(L).reduce((a, b) => (worth(b) > worth(a) ? b : a));
}
/** Three rolls, of which the one with the highest total counts. */
function bestOfThree(r) {
  const sum = q => ABILITIES.reduce((n, k) => n + q[k], 0);
  return [0, 1, 2].map(() => rollAbilities(r).ab).reduce((a, b) => (sum(b) > sum(a) ? b : a));
}
/** How much scores lean towards a class: its main scores, and a little Constitution, against the average of all six. */
function leans(cls, ab) {
  const p = CLASSES[cls].prime,
    mean = ABILITIES.reduce((n, k) => n + ab[k], 0) / 6;
  return p.reduce((n, k) => n + ab[k], 0) / p.length - mean + (ab.con - mean) * 0.15;
}
/** What somebody with these scores, before their people change them, could be and would be good at. */
const callings = (race, ab) => {
  const A = adjusted(race, ab);
  return Object.keys(CLASSES).filter(c => qualifies(c, race, ab) && good(c, A));
};
/** How somebody goes about their work: what suits their scores best among the `free` ways, unless they have no gift for any of those. */
function leaningFor(cls, ab, free) {
  const L = LEANINGS[cls],
    worth = k => 2 * ab[L[k].best[0]] + ab[L[k].best[1]],
    most = K => K.reduce((a, b) => (worth(b) > worth(a) ? b : a)),
    gifted = free.filter(k => ab[L[k].best[0]] >= 13);
  return most(gifted.length ? gifted : Object.keys(L));
}
/** Moves the best of what was rolled to the scores that matter most, as far as somebody can still have their class and is good at it. */
function arrange(cls, race, ab, best) {
  let q = { ...ab };
  best.forEach((k, i) => {
    for (const j of ABILITIES.filter(a => !best.slice(0, i + 1).includes(a) && q[a] > q[k]).sort((a, b) => q[b] - q[a])) {
      const t = { ...q, [k]: q[j], [j]: q[k] };
      if (qualifies(cls, race, t) && good(cls, adjusted(race, t))) {
        q = t;
        break;
      }
    }
  });
  return q;
}
/**
 * The people who look for work, as { cls, race, lean, ab }: both versions of the game ask here. Their dice are thrown first, and decide what they are.
 * The first four are a fighter, a cleric, a thief and a mage, because a party needs all of them: each is the person whom it suits best. The others are
 * what their scores make of them: somebody of two classes if both main scores are high, a paladin or ranger if they are good enough for it, or else
 * what suits them best. Then their best scores go where their work needs them, because a party of people with a high score in the wrong place loses
 * noticeably more fights.
 * People of one class lean different ways for as long as there are ways left that suit them.
 */
export function crowd(r, n = 8) {
  const folk = [];
  for (let i = 0; i < n * 60 && folk.length < n; i++) {
    const race = r() < 0.45 ? 'human' : pick(r, Object.keys(RACES)),
      ab = bestOfThree(r),
      may = callings(race, ab);
    if (may.length) folk.push({ race, ab, may, A: adjusted(race, ab) });
  }
  let best = null;
  const seat = (i, had, sum) => {
    if (i === CORE.length) {
      if (!best || sum > best.sum) best = { sum, had };
      return;
    }
    folk.forEach((p, j) => {
      if (!had.includes(j) && p.may.includes(CORE[i])) seat(i + 1, [...had, j], sum + leans(CORE[i], p.A));
    });
  };
  if (folk.length === n) seat(0, [], 0);
  if (!best) {
    // Nobody for one of the four, which is rare. Dice that never give it at all, which only a broken `r` throws, are not asked for ever.
    if (folk.length === n) return crowd(r, n);
    return Array.from({ length: n }, (_, i) => {
      const cls = CORE[i % CORE.length],
        race = raceFor(cls, r);
      return { cls, race, lean: Object.keys(LEANINGS[cls])[0], ab: rollFor(cls, race, r).ab };
    });
  }
  const four = best.had.map((j, i) => ({ ...folk[j], cls: CORE[i] })),
    rest = folk
      .filter((_, j) => !best.had.includes(j))
      .map(p => {
        const L = [
          p.may.filter(c => PAIRS.includes(c) && good(c, p.A, 15)),
          p.may.filter(c => c === 'paladin' || c === 'ranger'),
          p.may.filter(c => CORE.includes(c)),
          p.may,
        ].find(q => q.length);
        return { ...p, cls: L.reduce((a, b) => (leans(b, p.A) > leans(a, p.A) ? b : a)) };
      });
  const out = [];
  for (const { cls, race, ab, A } of [
    ...four
      .map(p => [r(), p])
      .sort((a, b) => a[0] - b[0])
      .map(q => q[1]),
    ...rest,
  ]) {
    const taken = out.filter(m => m.cls === cls).map(m => m.lean),
      lean = leaningFor(
        cls,
        A,
        Object.keys(LEANINGS[cls]).filter(k => !taken.includes(k)),
      );
    out.push({ cls, race, lean, ab: arrange(cls, race, ab, [...new Set([...LEANINGS[cls][lean].best, ...CLASSES[cls].prime])]) });
  }
  return out;
}
/** What a stranger asks for. A leader with a good Charisma pays less. */
export function feeOf(m, leader = null) {
  const worth = CLASSES[m.cls].prime.reduce((n, k) => n + mod(m.ab[k]), 0) / CLASSES[m.cls].prime.length + mod(m.ab.con) / 2;
  const base = (25 + 20 * m.level) * (1 + 0.08 * worth) * (CORE.includes(m.cls) ? 1 : 1.25);
  return Math.max(10, 5 * Math.round((base * (1 - 0.07 * mod(leader?.ab.cha ?? 10))) / 5));
}
/**
 * Strangers at the inn: a crowd() with names, trades and fees.
 * There are always both women and men among them, and never more than two of three are the same. Nobody shares a name or a line, and people of one class look different for as long as there are looks left.
 */
export function recruits(r, { party = [], depth = 0, n = 6 } = {}) {
  const lead = leaderOf(party) || null,
    out = [];
  // Counted in experience, so that somebody of two classes, who is a level or two behind on the same road, does not make it look shorter.
  const level = party.length
    ? Math.round(party.reduce((s, m) => s + Math.max(m.level, XP.filter(x => x <= m.xp).length), 0) / party.length)
    : Math.max(1, depth);
  for (const { cls, race, lean, ab } of crowd(r, n)) {
    const all = [...party, ...out],
      same = all.filter(m => m.cls === cls);
    const looks = LOOKS[cls].map((_, i) => i).filter(i => !same.some(m => m.look === i));
    const says = PAIR_SAYS[cls] || SAYS[cls],
      lines = says.filter(l => !out.some(m => m.line === l)),
      old = all.map(m => m.id);
    let id = 'r' + Math.floor(r() * 1e9).toString(36);
    while (old.includes(id)) id += 'x';
    const way = LEANINGS[cls][lean];
    const many = ['f', 'm'].find(s => out.filter(m => m.sex === s).length >= Math.ceil((n * 2) / 3)),
      name = nameFor(
        race,
        r,
        all.map(q => q.name),
        many && (many === 'f' ? 'm' : 'f'),
      );
    const m = makeMember({
      id,
      cls,
      race,
      name,
      sex: sexOfName(name),
      look: looks.length ? pick(r, looks) : Math.floor(r() * LOOKS[cls].length),
      ab,
      wep: pick(r, way.wep),
    });
    m.lean = lean;
    const at = clamp(level - (r() < 0.3 ? 1 : 0), 1, TOP_LEVEL);
    grant(m, XP[at - 1], r);
    // At the first level the talent is left to the player, as it is for everybody in a new party.
    if (m.level > 1) {
      m.talents.push(way.tal);
      m.fresh.push(way.tal);
      m.points--;
      m.hp += TALENTS[way.tal].hp || 0;
    }
    if (way.spells)
      m.spells = (way.later?.every(k => opensAt(k) <= m.level) ? way.later : way.spells.filter(k => opensAt(k) <= m.level)).slice(
        0,
        slots(m),
      );
    if (way.prayers) m.prayers = way.prayers.filter(k => opensAt(k) <= m.level).slice(0, praying(m));
    m.fee = feeOf(m, lead);
    m.line = pick(r, lines.length ? lines : says);
    out.push(m);
  }
  return out;
}

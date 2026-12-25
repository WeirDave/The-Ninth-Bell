// Who can go down under the abbey: ability scores, peoples, classes, levels, and the strangers who can be hired.
// Plain data and no drawing. Chance always comes from `r`, a function that returns 0 to 1.
import { LOOKS } from './art-people.js';
import { TALENTS } from './talents.js';
import { DEFAULT_SPELLS } from './rules.js';
import { WEAPONS, usual, weaponOf } from './weapons.js';

export const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
export const ABILITY_NAME = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
/** What a score is good for, in a few words. */
export const ABILITY_USE = {
  str: 'Blows up close', dex: 'Bows, and dodging', con: 'Hit points', int: "A mage's spells", wis: 'Saves and healing', cha: 'Cheaper help',
};

/** `gift` is what a race is known for, in two words, and `play` says who should choose it. `adj` changes the rolled scores. The rest is what every one of them has: hit points, saves, armour class and to hit. */
export const RACES = {
  human: {
    gift: 'Any class', play: "A good choice for every class, and the only one for a paladin. The extra hit points help everybody.",
    name: 'Human', many: 'humans', adj: {}, hp: 4, classes: ['fighter', 'paladin', 'ranger', 'cleric', 'thief', 'mage'],
    blurb: "Farmers, soldiers and beggars from the valley around Vessen. They take up any trade, and only a human can swear a paladin's oath. Nobody stays on their feet longer.",
  },
  elf: {
    gift: 'Sure aim', play: "Makes a fine ranger, thief or mage. Put somebody sturdier in front, and let the elf pick the targets.",
    name: 'Elf', many: 'elves', adj: { dex: 1, con: -1 }, hit: 1, classes: ['fighter', 'ranger', 'cleric', 'thief', 'mage'],
    blurb: "Long-lived people of the deep woods, with a hunter's eye. They hit more often than anybody, but they are slender. A ghoul's touch cannot paralyse them.",
  },
  halfelf: {
    gift: 'No weakness', play: "Good for every class but the paladin. A safe choice when the dice are good already and need no help.",
    name: 'Half-elf', many: 'half-elves', adj: {}, hp: 2, sv: 5, classes: ['fighter', 'ranger', 'cleric', 'thief', 'mage'],
    blurb: "Raised between two peoples, and at home with both. Tougher than an elf and more alert than a human. They have no great gift and no weakness.",
  },
  dwarf: {
    gift: 'Hard to kill', play: "Makes a fighter who will not fall over, or a cleric who can stand in the front row.",
    name: 'Dwarf', many: 'dwarves', adj: { con: 1, cha: -1 }, hp: 2, sv: 5, classes: ['fighter', 'cleric', 'thief'],
    blurb: "Miners and smiths from under the hills, at ease in the dark. They are hard to kill and harder to stop, but too blunt to hire help cheaply. They leave magic to others.",
  },
  gnome: {
    gift: 'Sharp mind', play: "Makes the best mage of all, because no other race adds to Intelligence. Also the hardest to put a spell on.",
    name: 'Gnome', many: 'gnomes', adj: { int: 1, wis: -1 }, sv: 10, classes: ['fighter', 'cleric', 'thief', 'mage'],
    blurb: "Tinkers and scholars who want to know how everything works. Sharp minds make fine mages, and they shrug off much that stops others. Prayer comes less easily to them.",
  },
  halfling: {
    gift: 'Hard to hit', play: "Makes the best thief. As a fighter or a cleric, a halfling trades strong blows for not being hit.",
    name: 'Halfling', many: 'halflings', adj: { dex: 1, str: -1 }, ac: 1, classes: ['fighter', 'cleric', 'thief'],
    blurb: "Quiet country people who would rather be at supper. Small, nimble and hard to hit, they are born thieves. Their blows are light, and they do not trust magic.",
  },
};

/** What a race is better and worse at, in words, straight from its numbers. The second value is false for a weakness. */
export function traitsOf(race) {
  const R = RACES[race], sign = n => (n > 0 ? '+' : '') + n;
  return [
    ...ABILITIES.filter(k => R.adj[k]).sort((a, b) => R.adj[b] - R.adj[a]).map(k => [`${ABILITY_NAME[k]} ${sign(R.adj[k])}`, R.adj[k] > 0]),
    ...(R.hp ? [[`${sign(R.hp)} hit points`, true]] : []), ...(R.hit ? [[`${sign(R.hit * 5)}% to hit`, true]] : []),
    ...(R.sv ? [[`${sign(R.sv)}% saves`, true]] : []), ...(R.ac ? [[`Hit ${R.ac * 5}% less often`, true]] : []),
  ];
}

/** `role` and `about` are for whoever is choosing a class, and `blurb` is the short form for the inn. `hp` is before the first hit die, so a human fighter with ordinary scores begins with 30 + 10 + 4. `step` is how many levels make THAC0 better by one. */
export const CLASSES = {
  fighter: {
    role: 'Front line', about: "The wall that everybody stands behind. Fighters wear the heaviest armour, have the most hit points, and can make enemies attack nobody else. The easiest to begin with.",
    name: 'Fighter', prime: ['str'], min: { str: 9 }, hd: 10, hp: 30, ac: 2, thac0: 16, sv: 55, mv: 5, step: 2,
    blurb: 'Stands in front, in plate. Hits hard, knocks enemies into fire, and draws them away from the others.',
  },
  paladin: {
    role: 'Holy knight', about: "A knight with an oath, in armour as heavy as a fighter's. Holds the front line, and once in every fight heals somebody with a touch, even somebody who has fallen.",
    name: 'Paladin', prime: ['str', 'cha'], min: { str: 12, con: 9, wis: 13, cha: 17 }, hd: 10, hp: 27, ac: 2, thac0: 16, sv: 60, mv: 5, step: 2,
    blurb: 'A holy knight in plate, who can hold a line and heal with a touch. Few people ever qualify.',
  },
  ranger: {
    role: 'Hunter', about: "A hunter who is as good with a bow as with a blade, and quick on foot. Marks one enemy at a time, and then the whole party hits it more often and harder.",
    name: 'Ranger', prime: ['str', 'dex', 'wis'], min: { str: 13, dex: 13, con: 14, wis: 14 }, hd: 10, hp: 24, ac: 4, thac0: 16, sv: 55, mv: 6, step: 2,
    blurb: 'A hunter who marks one enemy, so that everybody hits it harder. Few people ever qualify.',
  },
  cleric: {
    role: 'Healer', about: "A priest in chain mail who keeps everybody else alive. Heals wounds, gets the fallen back up, and drives off the undead. Most of what waits under the abbey is undead.",
    name: 'Cleric', prime: ['wis'], min: { wis: 9 }, hd: 8, hp: 20, ac: 4, thac0: 17, sv: 60, mv: 5, step: 3,
    blurb: 'A priest in chain mail. Heals the wounded, gets the fallen back up, and makes the undead run.',
  },
  thief: {
    role: 'Sneak attacks', about: "A shadow with a bow and two knives. Easily hurt out in the open, and deadly from hiding or with a friend on the other side: a Backstab then does double damage.",
    name: 'Thief', prime: ['dex'], min: { dex: 9 }, hd: 6, hp: 18, ac: 5, thac0: 16, sv: 55, mv: 6, step: 3,
    blurb: 'Quick, with a bow and knives. Hides beside cover, and does double damage from hiding.',
  },
  mage: {
    role: 'Spells', about: "The weakest body and the strongest magic. A mage burns, traps and blasts whole groups of enemies, but has to stand well back. Takes four of eight spells into a fight.",
    name: 'Mage', prime: ['int'], min: { int: 9 }, hd: 4, hp: 13, ac: 6, thac0: 18, sv: 50, mv: 5, step: 4, spells: DEFAULT_SPELLS,
    blurb: 'Frail, but nobody is more dangerous. Sets webs alight, and fills whole rooms with fire.',
  },
};
export const CORE = ['fighter', 'cleric', 'thief', 'mage'];

export const NAMES = {
  human: ['Rowan', 'Maren', 'Osric', 'Tilda', 'Garrick', 'Linnet', 'Hale', 'Brisa', 'Edric', 'Wilmot', 'Sable', 'Jory', 'Agnes', 'Dunstan', 'Merrin', 'Piers'],
  elf: ['Aelis', 'Sorrel', 'Thalien', 'Ilvane', 'Caerys', 'Lirien', 'Faelan', 'Nuala', 'Elowen', 'Sylvar', 'Miriel', 'Tamsin'],
  halfelf: ['Kestrel', 'Arden', 'Lyra', 'Devin', 'Talis', 'Ember', 'Soren', 'Mirela', 'Rhys', 'Maeve', 'Corra', 'Teague'],
  dwarf: ['Boran', 'Hilda', 'Dagna', 'Gunnar', 'Brokk', 'Gerda', 'Ulfgar', 'Magna', 'Orsik', 'Runa', 'Torvin', 'Helga'],
  gnome: ['Fizzle', 'Nim', 'Pocket', 'Bramble', 'Tock', 'Wimble', 'Quill', 'Dabble', 'Sprocket', 'Minnow', 'Ludo', 'Pip'],
  halfling: ['Poppy', 'Milo', 'Bertram', 'Clover', 'Tansy', 'Finch', 'Rosie', 'Burdock', 'Juniper', 'Barley', 'Nettle', 'Dill'],
};

// What strangers say for themselves at the inn.
const SAYS = {
  fighter: [
    'I have held a bridge, two gates and a grudge. A crypt will do.', 'Tell me who to stand in front of, and I will stand there.',
    'My helmet has a dent for every friend who got home.', 'I do not understand bells. I understand doors, and who comes through them.',
    'Nineteen battles, and I walked away from all of them.', 'I sleep badly with that ringing. Better to go and stop it.',
    'The dead do not frighten me. It is stairs I do not like.',
  ],
  paladin: [
    'I swore to go where the light does not. It seems that is here.', 'The dead were promised rest. I mean to see that they get it.',
    'Pay me only what my horse eats. The rest goes to the chapel.', 'I will not lie, steal or run. Plan around that.',
  ],
  ranger: [
    'Forty nights of tracks lead out of that abbey. I followed them back.', 'Point at one of them, and it is as good as down.',
    'Even the winter birds have left this valley. I would like them back.', 'I would rather sleep outdoors, but I will make an exception.',
  ],
  cleric: [
    'I can close wounds and open doors. The second is mostly shouting.', 'I have buried some of those people. They ought to have stayed.',
    'If you fall, I will get you up. I expect the same from you.', 'A bell calls people to prayer. That one is calling something else.',
    'I have bandages, a hymn book and a clear conscience.', 'Bring me along, and nobody has to die down there twice.',
  ],
  thief: [
    'I do not steal from friends. Shall we be friends?', 'Every lock wants to be open. I only listen.',
    'If you cannot see me, it is going well.', 'I left the city for my health. Several people were threatening it.',
    'You walk in at the front. I will meet you on the other side.', 'I counted the exits when I came in. There are five.',
    'Monks bury gold. I have heard it from several monks.', 'I have one rule: never be where they are looking.',
  ],
  mage: [
    'Stand behind me when I say so. Everybody remembers the first time.', 'I was asked to leave the college. The college has been rebuilt since.',
    'I know eight spells and one good joke. The spells are better.', 'That sound is not only a sound. I should like to see what makes it.',
    'If it is dead and dry, it burns. I have made notes.', 'Please do not touch the books, the bottles or the hat.',
  ],
};

const mod = x => x >= 18 ? 3 : x === 17 ? 2 : x >= 15 ? 1 : x >= 8 ? 0 : x >= 6 ? -1 : -2;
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
    str: `${signed(b)} damage`, dex: `${signed(b)} armour`, con: `${signed(3 * b)} hit points`, int: b < 0 ? '' : `Spells ${signed(Math.min(2, b))}`,
    wis: `${signed(5 * b)}% saves`, cha: b < 0 ? `Fees +${-7 * b}%` : `Fees -${7 * b}%`,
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

/** How well scores suit a class. Only for comparing. */
const suit = (cls, ab) => CLASSES[cls].prime.reduce((n, k) => n + ab[k], 0) / CLASSES[cls].prime.length + ab.con * .3 + ab.dex * .15;
/** The classes that these scores suit, best first. A paladin or a ranger comes first, because the chance is so rare. */
export function suits(race, ab) {
  const A = adjusted(race, ab), rare = c => CORE.includes(c) ? 0 : 20;
  return Object.keys(CLASSES).filter(c => qualifies(c, race, ab)).sort((a, b) => suit(b, A) + rare(b) - suit(a, A) - rare(a));
}

/** Rolls until somebody could be this class and would be good at it. Gives the same as rollAbilities. */
export function rollFor(cls, race, r) {
  let best = null, found = 0;
  for (let i = 0; i < 6000 && found < 3; i++) {
    const q = rollAbilities(r), A = adjusted(race, q.ab);
    if (lacks(cls, race, q.ab).length || ABILITIES.reduce((n, k) => n + q.ab[k], 0) < 70 || !CLASSES[cls].prime.some(k => A[k] >= 14)) continue;
    found++;
    if (!best || suit(cls, A) > suit(cls, adjusted(race, best.ab))) best = q;
  }
  if (best) return best;
  // A run of dice that never gives it, which only a broken `r` does: raise what is too low.
  const q = rollAbilities(r);
  for (const [k, v] of Object.entries(CLASSES[cls].min)) {
    const need = v - (RACES[race].adj[k] || 0);
    if (q.ab[k] < need) { const a = Math.ceil(need / 3), b = Math.ceil((need - a) / 2); q.dice[k] = [a, b, need - a - b, 1]; q.ab[k] = need; }
  }
  return q;
}

/** `ab` is what was rolled, before the changes that somebody's people make. */
export function makeMember({ id = 'm1', name, cls, race, look = 0, ab, wep = usual(cls) }) {
  const m = {
    id, name, cls, race, look, wep, ab: adjusted(race, ab), level: 1, xp: 0, rolls: [CLASSES[cls].hd], hp: 0, talents: [], fresh: [], points: 1,
    plus: { w: 0, a: 0 }, finds: [], spells: [...(CLASSES[cls].spells || [])],
  };
  m.hp = stats(m).max;
  return m;
}

/** The score that somebody's weapon needs. Thieves and rangers fight with whichever is better, and so does everybody with a light weapon or one that is shot or thrown. */
const armOf = m => { const W = WEAPONS[weaponOf(m)]; return m.cls === 'mage' ? mod(m.ab.int) : ['thief', 'ranger'].includes(m.cls) || W.light || W.range ? Math.max(mod(m.ab.str), mod(m.ab.dex)) : mod(m.ab.str); };
/**
 * Everything a fight needs to know, from class, people, scores, level and the talents that add hit points. Finds and the smith's work come on top.
 * `hit` is in steps of 5%, `pow` makes spells harder to resist, and `heal` is added to everything that heals.
 */
export function stats(m) {
  const C = CLASSES[m.cls], R = RACES[m.race], up = m.level - 1, con = mod(m.ab.con), arm = armOf(m);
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
    heal: ['cleric', 'paladin'].includes(m.cls) ? Math.max(0, mod(m.ab.wis)) : 0,
  };
}

/** What each level needs, at about 100 for an ordinary fight. */
export const XP = [0, 200, 500, 900, 1400, 2000, 2700, 3500];
export const TOP_LEVEL = XP.length;
export const nextXp = m => XP[m.level] ?? null;
function levelUp(m, r) {
  const hd = CLASSES[m.cls].hd, was = stats(m).max;
  m.level++; m.points++;
  m.rolls.push(Math.max(hd / 2, die(r, hd)));
  // Somebody who has fallen gains the level, but does not get up because of it.
  if (m.hp > 0) m.hp += stats(m).max - was;
}
/** Adds experience and returns how many levels were gained. Without `r`, every hit die is an average one. */
export function grant(m, xp, r = () => .5) {
  const was = m.level;
  m.xp += Math.max(0, Math.round(xp));
  while (m.level < TOP_LEVEL && m.xp >= XP[m.level]) levelUp(m, r);
  return m.level - was;
}

export function nameFor(race, r, taken = []) {
  const free = NAMES[race].filter(n => !taken.includes(n));
  return pick(r, free.length ? free : NAMES[race]);
}
/** A race that can be this class. About half of all people in Vessen are human. */
export function raceFor(cls, r) {
  const L = Object.keys(RACES).filter(k => RACES[k].classes.includes(cls));
  return r() < .45 ? 'human' : pick(r, L);
}
/** A whole character for somebody who does not want to choose. */
export function anybody(r) {
  const cls = r() < .25 ? pick(r, ['paladin', 'ranger']) : pick(r, CORE), race = raceFor(cls, r);
  return { cls, race, look: Math.floor(r() * LOOKS[cls].length), name: nameFor(race, r), ...rollFor(cls, race, r) };
}

/**
 * What somebody is best at, so that a cleric who heals can be told from one who fights. It is real: their two highest scores are `best` as far as the class
 * allows, they carry one of `wep`, a mage has learned `spells`, and whoever is past the first level has learned the talent `tal`.
 */
export const LEANINGS = {
  fighter: {
    guard: { n: 'Defender', best: ['con', 'str'], wep: ['sword', 'mace', 'flail'], tal: 'wall', d: 'Takes a beating, and keeps enemies away from the others.' },
    heavy: { n: 'Bruiser', best: ['str', 'con'], wep: ['great', 'axe', 'halberd'], tal: 'cleave', d: 'Strikes the hardest blows in the party.' },
    quick: { n: 'Duellist', best: ['dex', 'str'], wep: ['short'], tal: 'wall', d: 'Hard to hit, and seldom misses.' },
  },
  cleric: {
    healer: { n: 'Healer', best: ['wis', 'con'], wep: ['mace', 'staff'], tal: 'balm', d: 'High Wisdom makes every healing prayer stronger.' },
    warrior: { n: 'Warrior', best: ['str', 'con'], wep: ['hammer', 'flail'], tal: 'scour', d: 'Fights in the front row, and heals less.' },
  },
  thief: {
    archer: { n: 'Archer', best: ['dex', 'wis'], wep: ['bow'], tal: 'steady', d: 'Shoots from far away, and stabs only what comes close.' },
    stabber: { n: 'Backstab', best: ['dex', 'con'], wep: ['short', 'sword', 'broad'], tal: 'dusk', d: 'Hides, and stabs from behind for double damage.' },
    thrower: { n: 'Thrower', best: ['dex', 'str'], wep: ['knives'], tal: 'dusk', d: 'Hides, and throws knives for double damage.' },
  },
  mage: {
    fire: { n: 'Fire mage', best: ['int', 'dex'], wep: ['darts', 'sling'], tal: 'kindle', spells: ['missile', 'fireball', 'bolt', 'grease'], d: 'Has learned the spells that do the most damage.' },
    binder: { n: 'Binder', best: ['int', 'con'], wep: ['staff'], tal: 'memory', spells: ['web', 'sleep', 'grease', 'missile', 'haste'], d: 'Has learned the spells that hold enemies back.' },
  },
  ranger: {
    archer: { n: 'Archer', best: ['dex', 'con'], wep: ['bow', 'longbow'], tal: 'steady', d: 'Shoots from far away, whatever is in between.' },
    blades: { n: 'Brawler', best: ['str', 'con'], wep: ['sword', 'axe', 'broad'], tal: 'blades', d: 'Fights up close with a weapon in each hand.' },
  },
  paladin: {
    guard: { n: 'Defender', best: ['con', 'str'], wep: ['sword', 'mace'], tal: 'wall', d: 'Takes a beating, and keeps enemies away from the others.' },
    healer: { n: 'Healer', best: ['wis', 'con'], wep: ['sword', 'staff'], tal: 'grace', d: 'Lays on hands for more than others can.' },
  },
};
export const leaningOf = m => LEANINGS[m.cls][m.lean] || null;
/** The leaning of somebody who was made before there were any, from what they have learned and then from their scores. */
export function guessLeaning(m) {
  const L = LEANINGS[m.cls], worth = k => (m.talents.includes(L[k].tal) ? 100 : 0) + (L[k].wep.includes(weaponOf(m)) ? 1 : 0) + 2 * m.ab[L[k].best[0]] + m.ab[L[k].best[1]];
  return Object.keys(L).reduce((a, b) => worth(b) > worth(a) ? b : a);
}
/** Moves the best of what was rolled to the scores that matter most, as far as somebody can still have their class. */
export function arrange(cls, race, ab, best) {
  let q = { ...ab };
  best.forEach((k, i) => {
    for (const j of ABILITIES.filter(a => !best.slice(0, i + 1).includes(a) && q[a] > q[k]).sort((a, b) => q[b] - q[a])) {
      const t = { ...q, [k]: q[j], [j]: q[k] }; if (qualifies(cls, race, t)) { q = t; break; }
    }
  });
  return q;
}

/** What a stranger asks for. A leader with a good Charisma pays less. */
export function feeOf(m, leader = null) {
  const worth = CLASSES[m.cls].prime.reduce((n, k) => n + mod(m.ab[k]), 0) / CLASSES[m.cls].prime.length + mod(m.ab.con) / 2;
  const base = (25 + 20 * m.level) * (1 + .08 * worth) * (CORE.includes(m.cls) ? 1 : 1.25);
  return Math.max(10, 5 * Math.round(base * (1 - .07 * mod(leader?.ab.cha ?? 10)) / 5));
}
/**
 * Strangers at the inn. There is somebody of each ordinary class, then two more of the leader's own, so that four thieves can go down together.
 * People of one class lean different ways for as long as there are ways left. Nobody shares a name or a line, and people of one class look different for as long as there are looks left.
 */
export function recruits(r, { party = [], depth = 0, n = 6 } = {}) {
  const lead = party[0] || null, out = [], order = CORE.map(c => [r(), c]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
  if (lead) order.push(lead.cls, lead.cls);
  // One of the two rarer classes comes as well, whenever there is room for a seventh.
  if (order.length < n) order.push(pick(r, ['paladin', 'ranger'].filter(c => c !== lead?.cls)));
  while (order.length < n) order.push(r() < .4 ? pick(r, ['paladin', 'ranger']) : pick(r, CORE));
  const level = party.length ? Math.round(party.reduce((s, m) => s + m.level, 0) / party.length) : Math.max(1, depth);
  for (const cls of order.slice(0, n)) {
    const all = [...party, ...out], same = all.filter(m => m.cls === cls), race = raceFor(cls, r);
    const looks = LOOKS[cls].map((_, i) => i).filter(i => !same.some(m => m.look === i));
    const lines = SAYS[cls].filter(l => !out.some(m => m.line === l)), old = all.map(m => m.id);
    let id = 'r' + Math.floor(r() * 1e9).toString(36); while (old.includes(id)) id += 'x';
    const ways = Object.keys(LEANINGS[cls]), other = ways.filter(k => !same.some(m => m.lean === k)), lean = pick(r, other.length ? other : ways), way = LEANINGS[cls][lean];
    const m = makeMember({
      id, cls, race, name: nameFor(race, r, all.map(q => q.name)), look: looks.length ? pick(r, looks) : Math.floor(r() * LOOKS[cls].length),
      ab: arrange(cls, race, rollFor(cls, race, r).ab, way.best), wep: pick(r, way.wep),
    });
    m.lean = lean;
    const at = clamp(level - (r() < .3 ? 1 : 0), 1, TOP_LEVEL);
    grant(m, XP[at - 1], r);
    // At the first level the talent is left to the player, as it is for everybody in a new party.
    if (m.level > 1) { m.talents.push(way.tal); m.fresh.push(way.tal); m.points--; m.hp += TALENTS[way.tal].hp || 0; }
    if (way.spells) m.spells = way.spells.slice(0, m.talents.includes('memory') ? 5 : 4);
    m.fee = feeOf(m, lead); m.line = pick(r, lines.length ? lines : SAYS[cls]);
    out.push(m);
  }
  return out;
}

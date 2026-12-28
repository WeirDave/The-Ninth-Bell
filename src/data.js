// Monsters, spells and the shape of the campaign's levels.
const M = (n, hd, ac, thac0, at, xp, mv, model, o = {}) => ({ n, hd, ac, thac0, at, xp, mv, model, ai: 'melee', sight: 10, size: 'M', morale: 12, ...o });
// `apr` counts attacks per round; `at` cycles through damage dice; hits report `verb`.
export const MONSTERS = {
  rat: M('Giant Rat', '1d4', 7, 20, ['1d3'], 15, 3.6, { kind: 'quad', style: 'rat', scale: .62 }, { verb: 'bites', size: 'S', snd: 'rat', r: .3, morale: 7 }),
  skeleton: M('Skeleton', '1d8', 7, 19, ['1d6'], 65, 3.6, { kind: 'skeleton', wpn: 'shortsword' }, { rank: 1, verb: 'cuts', bony: 1, snd: 'bone' }),
  skelarcher: M('Skeleton Bowman', '1d8', 7, 19, ['1d6'], 75, 3.4, { kind: 'skeleton', wpn: 'shortbow', cap: 1 }, {
    rank: 1, verb: 'shoots', bony: 1, ai: 'archer', range: 9, proj: 'arrow', snd: 'bone'
  }),
  skelguard: M('Abbey Guard', '3d8', 4, 17, ['1d8+1'], 175, 3.5, { kind: 'skeleton', wpn: 'longsword', shield: 1, mail: 1, helm: 1, scale: 1.08 }, { rank: 2, verb: 'cuts', bony: 1, snd: 'bone' }),
  zombie: M('Zombie', '2d8', 8, 19, ['1d8'], 65, 2.1, { kind: 'zombie' }, { rank: 2, verb: 'strikes', snd: 'zombie' }),
  monk: M('Dead Monk', '2d8', 8, 19, ['1d6'], 65, 2.6, { kind: 'cultist', hood: 1, col: '#3d352a', dead: 1 }, { rank: 2, verb: 'strikes', snd: 'zombie' }),
  ghoul: M('Ghoul', '2d8', 6, 19, ['1d3', '1d3', '1d6'], 175, 4.1, { kind: 'ghoul' }, { rank: 3, warm: 1, apr: 3, verb: 'claws', paralyse: 1, snd: 'ghoul' }),
  shadow: M('Shadow', '3d8+3', 7, 17, ['1d4+1'], 420, 4.2, { kind: 'shadow' }, { rank: 4, verb: 'touches', magicOnly: 1, strdrain: 1, snd: 'wraith', cold: 1 }),
  wight: M('Wight', '4d8+3', 5, 15, ['1d4'], 1400, 4.0, { kind: 'wight', wpn: 'bastard' }, { rank: 5, verb: 'strikes', magicOnly: 1, silver: 1, drain: 1, snd: 'wraith', cold: 1 }),
  spiderling: M('Large Spider', '1d8+1', 8, 19, [1], 175, 4.2, { kind: 'spider', scale: .55 }, { verb: 'bites', poison: { dmg: 6, bonus: 2 }, size: 'S', snd: 'spider', r: .35, morale: 9 }),
  spider: M('Giant Spider', '4d8+4', 4, 15, ['1d8'], 650, 4.0, { kind: 'spider', scale: 1.15 }, { verb: 'bites', poison: { dmg: 16, bonus: 0 }, size: 'L', web: 1, snd: 'spider', r: .6, morale: 13 }),
  gnoll: M('Gnoll', '2d8', 5, 19, ['2d4'], 35, 3.8, { kind: 'gnoll', wpn: 'battleaxe', scale: 1.14 }, { size: 'L', person: 1, verb: 'hacks', snd: 'gnoll', morale: 11 }),
  gnollbow: M('Gnoll Hunter', '2d8', 6, 19, ['1d8'], 35, 3.8, { kind: 'gnoll', wpn: 'longbow', scale: 1.1 }, {
    size: 'L', person: 1, verb: 'shoots', ai: 'archer', range: 10, proj: 'arrow', snd: 'gnoll', morale: 11
  }),
  gnollchief: M('Gnoll Pack-Mother', 85, 3, 15, ['2d4+3'], 400, 4.0, { kind: 'gnoll', wpn: 'halberd', scale: 1.3, helm: 1 }, { verb: 'hacks', snd: 'gnoll', size: 'L', morale: 15 }),
  ogre: M('Ogre', '4d8+1', 5, 17, ['1d10+2'], 270, 3.4, { kind: 'ogre', wpn: 'club', scale: 1.55 }, { verb: 'clubs', size: 'L', snd: 'ogre', r: .6, morale: 11 }),
  troll: M('Troll', '6d8+6', 4, 13, ['1d4+4', '1d4+4', '1d8+4'], 1400, 4.0, { kind: 'troll', scale: 1.5 }, { apr: 3, verb: 'rends', size: 'L', regen: 1.76, snd: 'troll', r: .6, morale: 16 }),
  cube: M('Gelatinous Cube', '4d8', 8, 17, ['2d4'], 650, 1.6, { kind: 'cube' }, { verb: 'engulfs', paralyse: 1, size: 'L', snd: 'cube', r: .8, sight: 6, coldSlow: 1, shockImm: 1, mindless: 1 }),
  mimic: M('Mimic', '7d8', 7, 13, ['3d4'], 975, 2.4, { kind: 'mimic' }, { verb: 'bites', size: 'L', snd: 'troll', r: .6 }),
  cultist: M('Bell-Sworn', '2d8+2', 6, 18, ['1d6+1'], 120, 3.9, { kind: 'cultist', wpn: 'mace' }, { verb: 'strikes', snd: 'human', human: 1, morale: 12 }),
  ringer: M('Ringer of the Ninth', '4d8', 7, 18, ['1d4+1'], 420, 3.7, { kind: 'cultist', wpn: 'staff', hood: 1, col: '#4a1f1a' }, {
    ai: 'caster', range: 9, spells: ['mm3', 'hold', 'causewounds'], verb: 'strikes', snd: 'human', human: 1, morale: 14
  }),
  hound: M('Hell Hound', '5d8', 4, 15, ['1d10'], 650, 4.8, { kind: 'quad', style: 'hound', scale: 1.05 }, { verb: 'bites', breath: 5, fireImm: 1, snd: 'hound', r: .45, morale: 13 }),
  revenant: M('Foundry Revenant', '6d8+3', 2, 13, ['1d8+4'], 1200, 3.7, {
    kind: 'skeleton', wpn: 'greatsword', mail: 1, plate: 1, helm: 1, scale: 1.18, ember: 1
  }, { rank: 7, verb: 'cleaves', bony: 1, magicOnly: 0, fireImm: 1, snd: 'bone' }),
  // Named foes
  prior: M('Prior Aldous', 170, 4, 15, ['1d6+1', '1d6+1', '1d8+1'], 1800, 4.3, { kind: 'ghoul', robe: 1, scale: 1.28 }, {
    rank: 6, warm: 1, apr: 1.6, verb: 'claws', paralyse: 1, boss: 1, summon: 'ghoul', snd: 'ghoul', title: 'Forty-first Prior of Saint Orrin'
  }),
  grummoch: M('Old Marrow', 330, 3, 12, ['1d8+2', '1d8+2', '2d6+2'], 4000, 4.2, { kind: 'troll', scale: 1.95 }, {
    apr: 1.5, verb: 'rends', size: 'L', regen: 3, boss: 1, r: .8, snd: 'troll', title: 'The Thing in the Deep Cut'
  }),
  corvane: M('Abbot Corvane', 620, 3, 13, ['1d8+2'], 6000, 3.8, { kind: 'cultist', wpn: 'staff', hood: 1, abbot: 1, scale: 1.12 }, {
    ai: 'caster', range: 10, boss: 1, spells: ['mm5', 'fireball', 'hold', 'causewounds'], summon: 'wight', human: 1, snd: 'human', verb: 'strikes',
      title: 'Abbot of Saint Orrin'
  }),
  founder: M('Halvard Morrow', 950, 0, 10, ['1d12+4', '1d10+4'], 15000, 3.6, { kind: 'founder', wpn: 'maul', scale: 1.6 }, {
    rank: 9, apr: 1.2, verb: 'crushes', magicOnly: 1, boss: 1, size: 'L', toll: 1, summon: 'revenant', r: .8, snd: 'founder', title: 'The Bellfounder'
  }),
};

const S = (n, lvl, cls, target, range, desc, o = {}) => ({ n, lvl, cls, target, range, desc, ct: .55, ...o });
export const SPELLS = {
  // Cantrips have level 0. They are never memorised or used up, and in a free-flowing fight, casting one does not take the place of an attack.
  // Mage cantrips are named after those in the Wizard's Spell Compendium. The ids are older than the names, and stay because saves use them.
  spark: S('Spark', 0, 'mage', 'enemy', 11,
      'A crackle of lightning leaps at one enemy for 1d4 damage. You make an attack roll with a +4 bonus. It does another 1d4 damage at level 5, and again at level 9. The caster keeps casting it until the enemy is dead.',
      { ct: 0, col: '#a9d4ff', cool: 1, again: 1 }),
  dazzle: S('Coloured Lights', 0, 'mage', 'enemy', 11,
      'Bright colours burst in front of one enemy. Unless it makes a successful save, the enemy attacks at −4 to hit for three rounds.',
      { ct: 0, col: '#fff0b8', cool: 4 }),
  ember: S('Firefinger', 0, 'mage', 'enemy', 6,
      'A jet of flame from your fingertip burns one enemy for 1d6 fire damage. You make an attack roll with a +2 bonus. It does another 1d6 damage at level 5, and again at level 9. The caster keeps casting it until the enemy is dead.',
      { ct: 0, col: '#ff9a3c', cool: 1, again: 1 }),
  rime: S('Chill', 0, 'mage', 'enemy', 11,
      'Frost bites one enemy for 1d3 cold damage. Unless it makes a successful save, it also moves and attacks at half speed for two rounds. Leaders are not slowed.',
      { ct: 0, col: '#8fe0ff', cool: 3 }),
  shove: S('Distract', 0, 'mage', 'enemy', 9,
      'Something seems to move at the edge of its sight, and one enemy looks away. Unless it makes a successful save, it stops what it is doing and does nothing for most of a round. Leaders are not fooled.',
      { ct: 0, col: '#b9a8ff', cool: 5 }),
  glimmer: S('Haze', 0, 'mage', 'self', 0,
      'The air around you shimmers, and makes you harder to see clearly. Your armour class is 2 points better for three rounds.',
      { ct: 0, col: '#c8b8ff', cool: 5 }),
  holyLight: S('Holy Light', 0, 'cleric', 'enemy', 11,
      'A ray of light strikes one enemy for 1d4 damage, or 1d6 if it is undead. You make an attack roll with a +4 bonus. It does as much damage again at level 5, and again at level 9. The caster keeps casting it until the enemy is dead.',
      { ct: 0, col: '#ffe9b0', cool: 1, again: 1 }),
  mend: S('Orison of Healing', 0, 'cleric', 'ally', 7,
      'Heals 1d4 hit points, but only until the person has half of their full hit points. It cannot help somebody who has fallen.',
      { ct: 0, col: '#ffe9b0', cool: 4 }),
  knell: S('Knell', 0, 'cleric', 'enemy', 10,
      'A bell tolls in the mind of one enemy. Unless it makes a successful save, it takes 1d4 damage, or 1d8 if it is already wounded. It does as much damage again at level 5, and again at level 9. The caster keeps casting it until the enemy is dead.',
      { ct: 0, col: '#c9b6e8', cool: 2, again: 1 }),
  guidance: S('Orison of Courage', 0, 'cleric', 'ally', 9, 'One person gains +2 to hit for three rounds.', { ct: 0, col: '#ffd890', cool: 5 }),
  shelter: S('Shelter', 0, 'cleric', 'ally', 9, 'The armour class of one person is 2 points better for three rounds.', { ct: 0, col: '#d8e4ff', cool: 5 }),
  magicMissile: S('Magic Missile', 1, 'mage', 'enemy', 13,
      'Fires bolts of force that never miss, each doing 1d4+1 damage. You gain another bolt every two levels. There is no saving throw.',
      { ct: .3, col: '#8fb4ff' }),
  sleep: S('Sleep', 1, 'mage', 'ground', 12,
      'Puts living creatures to sleep, up to a total of 2d4 hit dice. It does not affect creatures of 4+3 hit dice or more. There is no saving throw, but the undead are immune.',
      { ct: .3, col: '#c7b8ff', rad: 3 }),
  burningHands: S('Burning Hands', 1, 'mage', 'dir', 4, 'Burns everything in front of you for 1d3 damage, plus 2 per level. A successful save halves the damage.', { ct: .3, col: '#ff8a3a' }),
  shield: S('Shield', 1, 'mage', 'self', 0,
      'Protects you with a disc of force for five minutes. Your armour class becomes 4, or 3 against arrows and other missiles, unless it is already better. You gain +1 on saving throws, and magic missiles cannot harm you.',
      { ct: .3, col: '#9fc8ff' }),
  chromaticOrb: S('Chromatic Orb', 1, 'mage', 'enemy', 14,
      'Hurls a coloured orb that must hit its target. You gain +3 to hit at short range, +2 at medium range and +1 at long range. The colour depends on your level, and so does the damage: 1d4 at level 1, 1d6 at level 2, 1d8 at level 3, 1d10 at level 4, 1d12 at level 5 and 2d8 at level 7. A target that fails its save is also dazzled, weakened, burned, blinded, choked or paralysed, in that order.',
      { ct: .3, col: '#f4f0ff' }),
  charmPerson: S('Charm Person', 1, 'mage', 'enemy', 13,
      'Makes one person or humanlike creature your friend, unless it makes a successful save. It leaves the enemy side, follows you, and fights for the party for as long as you stay on this level. A creature that the party has just hurt adds the damage to its saving throw, so cast this before anybody strikes it. You can charm only one creature at a time. It does not affect the undead, animals or leaders.',
      { ct: .3, col: '#ff9ad0' }),
  grease: S('Grease', 1, 'mage', 'ground', 9,
      'Covers the floor with slippery grease for three rounds, plus one more for each level. Enemies who stand in it must make a successful save or fall down. A creature that has fallen is easier to hit and cannot fight back. Your companions know where to step.',
      { ct: .3, col: '#d8b860', rad: 2.1 }),
  chillTouch: S('Chill Touch', 1, 'mage', 'self', 0,
      'Your hand glows with a deathly cold for three rounds, plus one more for each level. Once a round it reaches for an enemy beside you, and you make an attack roll. The undead must make a successful save or run away. Living creatures that fail their save take 1d4 damage and become weaker, which makes them worse at hitting.',
      { ct: .3, col: '#8fe0ff' }),
  mirrorImage: S('Mirror Image', 2, 'mage', 'self', 0,
      'Creates 1d4 false images of you, plus one more for every three levels. A hit against you destroys one of the images instead.', { col: '#cfd8ff' }),
  web: S('Web', 2, 'mage', 'ground', 11, 'Fills an area with sticky webs. Creatures that fail their save are stuck fast, and those that succeed are slowed.', { col: '#e6e6e6', rad: 2.8 }),
  acidArrow: S('Acid Arrow', 2, 'mage', 'enemy', 14,
      'Does 2d4 acid damage, and the same again each round while the acid burns. It lasts for one more round for every three levels.', { col: '#a7e04a' }),
  invisibility: S('Invisibility', 2, 'mage', 'self', 0, 'Makes you invisible until you attack or cast a spell. Your first attack is made at +4 to hit.', { col: '#bcd8e0' }),
  fireball: S('Fireball', 3, 'mage', 'ground', 15,
      'Explodes in a wide burst for 1d6 damage per level. A successful save halves the damage. Your companions know when to stand back, and are not harmed.',
      { ct: .6, col: '#ff7a22', rad: 3.4 }),
  lightningBolt: S('Lightning Bolt', 3, 'mage', 'dir', 13, 'Strikes everything in a straight line for 1d6 damage per level. A successful save halves the damage.', { ct: .6, col: '#a9c8ff' }),
  haste: S('Haste', 3, 'mage', 'self', 0, 'For thirty seconds, the whole party moves faster and attacks twice as often.', { col: '#ffe08a' }),
  slow: S('Slow', 3, 'mage', 'ground', 12,
      'Enemies in the area move and attack at half speed. They suffer −4 to hit, and their armour class is 4 points worse. A successful save, made at −4, avoids the effect.',
      { col: '#8a9ab8', rad: 4 }),
  iceStorm: S('Ice Storm', 4, 'mage', 'ground', 14, 'Falling ice does 3d10 damage to everything in the area. There is no saving throw.', { ct: .7, col: '#bfe6ff', rad: 3.8 }),
  stoneskin: S('Stoneskin', 4, 'mage', 'self', 0,
      'Turns your skin to stone. The next 1d4 attacks against you do no damage, plus one more for every two levels. Attacks that miss are counted too.',
      { col: '#b8a890' }),
  coneOfCold: S('Cone of Cold', 5, 'mage', 'dir', 8, 'Freezes everything in a cone for 1d4+1 damage per level. A successful save halves the damage.', { ct: .7, col: '#aee4ff' }),
  cureLight: S('Cure Light Wounds', 1, 'cleric', 'ally', 9, 'Heals 1d8 hit points, and brings a fallen companion back to their feet.', { col: '#ffe9b0' }),
  bless: S('Bless', 1, 'cleric', 'self', 0, 'For one minute, the party gains +1 to hit.', { col: '#ffe9b0' }),
  protectionEvil: S('Protection from Evil', 1, 'cleric', 'ally', 9, 'For one minute, enemies attack one ally at −2 to hit, and that ally gains +2 on saving throws.', { col: '#fff3d0' }),
  command: S('Command: Kneel', 1, 'cleric', 'enemy', 10,
      'Orders one living creature to kneel, which leaves it helpless for one round. Creatures of 6 or more hit dice may attempt a save.',
      { ct: .2, col: '#ffe9b0' }),
  holdPerson: S('Hold Person', 2, 'cleric', 'ground', 11,
      'Freezes 1d4 people or humanlike creatures, unless they make a successful save. The save is harder when there are only one or two of them. Attacks against a held creature always hit.',
      { col: '#ffd98a', rad: 3 }),
  spiritualHammer: S('Spiritual Hammer', 2, 'cleric', 'enemy', 11,
      'Summons a hammer of force that strikes once each round, for three rounds plus one more for each level. It does 1d4+1 damage. It also has a magical bonus of +1 to hit and damage, which becomes +2 at level 7.',
      { col: '#ffe3a0' }),
  aid: S('Aid', 2, 'cleric', 'ally', 9,
      'Gives one ally +1 to hit, +1 on saving throws and 1d8 extra hit points for two minutes. The bonus to hit does not add to the one from Bless.',
      { col: '#ffe9b0' }),
  prayer: S('Prayer', 3, 'cleric', 'self', 0, 'The party gains +1 to hit, to damage and on saving throws, while nearby enemies suffer a −1 penalty.', { col: '#ffe9b0' }),
  cureDisease: S('Dispel Affliction', 3, 'cleric', 'ally', 9, 'Cures poison, paralysis and weakness, and restores levels that have been drained.', { col: '#d8ffcf' }),
  cureSerious: S('Cure Serious Wounds', 4, 'cleric', 'ally', 9, 'Heals 2d8+1 hit points.', { col: '#ffe9b0' }),
  freeAction: S('Free Action', 4, 'cleric', 'ally', 9, 'For five minutes, the target cannot be held, caught in a web or paralysed.', { col: '#d8ffcf' }),
  flameStrike: S('Flame Strike', 5, 'cleric', 'ground', 13, 'Calls down a column of fire that does 6d8 damage. A successful save halves the damage.', { ct: .7, col: '#ffb050', rad: 1.9 }),
  cureCritical: S('Cure Critical Wounds', 5, 'cleric', 'ally', 9, 'Heals 3d8+3 hit points.', { col: '#ffe9b0' }),
};
/** A mage or a cleric knows two cantrips at a time, and can exchange them outside a fight. These are the ones suggested at first. */
export const CANTS = { mage: ['spark', 'dazzle'], cleric: ['holyLight', 'mend'] };
export const START_SPELLS = { mage: ['magicMissile', 'sleep', 'burningHands', 'shield'] };
export const CANTRIPS = Object.keys(SPELLS).filter(k => SPELLS[k].lvl === 0);

export const LEVELS = {
  town: { n: 'Vessen', sub: 'The town green, a little after dusk', theme: 'town', depth: 0, music: 'town' },
  l1: {
    n: 'The Undercroft', sub: 'Beneath the Abbey of Saint Orrin', theme: 'crypt', depth: 1, gen: 'rooms', size: 62, rooms: 13, up: 'town', down: 'l2',
      count: 34, music: 'crypt', table: [['skeleton', 8], ['zombie', 6], ['rat', 7], ['skelarcher', 3]],
      packs: { rat: [3, 5], skeleton: [1, 3], zombie: [1, 2], skelarcher: [1, 1] }, set: ['tam', 'chapel'], scenes: ['cistern', 'choir', 'wick']
  },
  l2: {
    n: 'The Ossuary', sub: 'Where the abbey kept its dead', theme: 'ossuary', depth: 2, gen: 'rooms', size: 66, rooms: 14, up: 'l1', down: 'l3', count: 32,
      music: 'bone', table: [['skeleton', 5], ['ghoul', 5], ['skelarcher', 4], ['skelguard', 4], ['zombie', 3], ['shadow', .5]],
      packs: { ghoul: [1, 3], skeleton: [2, 4], skelguard: [1, 2], shadow: [1, 1], zombie: [2, 3], skelarcher: [1, 2] }, set: ['cell', 'prior'],
      scenes: ['odo', 'tomb', 'watch'], locked: 'aldouskey'
  },
  l3: {
    n: 'The Drowned Workings', sub: "The Bellfounder's mine, beneath the river", theme: 'cave', depth: 3, gen: 'cave', size: 68, up: 'l2', down: 'l4',
      count: 54, water: 1, music: 'cave', table: [['gnoll', 7], ['gnollbow', 4], ['spiderling', 6], ['spider', 2], ['ogre', 2.5], ['cube', 1]],
      packs: { gnoll: [2, 4], gnollbow: [1, 2], spiderling: [3, 4], spider: [1, 1], ogre: [1, 1], cube: [1, 1] }, set: ['belliron', 'packmother'],
      deep: ['paybook', 'parley']
  },
  l4: {
    n: 'The Deep Cut', sub: 'Where the miners kept digging long after the ore ran out', theme: 'deep', depth: 4, gen: 'cave', size: 68, up: 'l3', down: 'l5',
      count: 50, music: 'cave', table: [['ogre', 6], ['troll', 3], ['spider', 4], ['gnoll', 3], ['wight', 2], ['shadow', 3]],
      packs: { ogre: [1, 2], troll: [1, 1], spider: [1, 2], gnoll: [3, 5], wight: [1, 1], shadow: [1, 3] }, set: ['marrow'], deep: ['hermit', 'glass']
  },
  l5: {
    n: 'The Foundry', sub: 'Where the furnaces are burning again', theme: 'foundry', depth: 5, gen: 'rooms', size: 68, rooms: 14, up: 'l4', down: 'l6',
      count: 56, music: 'foundry', table: [['cultist', 7], ['ringer', 4], ['hound', 4], ['wight', 4], ['revenant', 3]],
      packs: { cultist: [2, 4], ringer: [1, 1], hound: [2, 2], wight: [1, 2], revenant: [1, 1] }, set: ['corvane'], deep: ['apprentice', 'choirloft']
  },
  l6: { n: 'The Ninth Bell', sub: 'Beneath everything else', theme: 'bell', depth: 6, gen: 'bell', size: 52, up: 'l5', count: 0, music: 'bell', set: [] },
};
export const ORDER = ['town', 'l1', 'l2', 'l3', 'l4', 'l5', 'l6'];
export const DIFF = {
  merciful: {
    n: 'Merciful', d: 'You gain full hit points at every level, and enemies do less damage. Anyone who falls in battle will always recover afterwards.',
      dmg: .65, hp: .85, maxHP: true, xp: 1.15
  },
  standard: { n: 'By the Book', d: 'You roll for hit points, but never get less than half. Anyone who falls in battle will bleed, and dies at −10 hit points.', dmg: 1, hp: 1, maxHP: false, xp: 1 },
  grim: { n: 'Grim', d: 'There are more enemies, they hit harder, and there are fewer safe places to rest.', dmg: 1.3, hp: 1.25, maxHP: false, xp: 1, more: 1.25 },
};

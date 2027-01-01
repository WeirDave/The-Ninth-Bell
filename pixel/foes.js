// Who waits below, what each of them can do, and which of them wait together. Plain data and pure functions.
//
// Every enemy asks one question. The packs are built round pairs whose questions pull in different directions:
// one makes the party spread out while the other makes it stand together, or one must be killed first and the other
// stands in the way.
//
// Traits: bones (blunt weapons break them), undead and turn (the chance to flee from Turn Undead), para (its touch paralyses), swings (blows in a turn),
// fireproof, burst (harm to everybody within 1.5 squares when it dies), mend (heals itself each turn unless burned; less than 1 is a share of its hit points),
// sear (for how many of its turns a burn keeps it from doing so, if more than one),
// leap (crosses up to 5 squares over people and heights), call (brings another through the door every third round),
// drain (heals by the harm it does), shove (a hit pushes one square), sing (friends within 4 hit 5% x n more often),
// shot (what it shoots), ignites (lights what burns under whoever it hits), slow (a hit halves the next move),
// split (two of these where it falls), boss, doom (how it marks the floor), nerve (runs away when two six-sided dice show more than this, once half of
// a pack has fallen. Without it nothing frightens them: most of the dead have forgotten how), swarm (hits 5% x n more often for each other
// enemy beside its target, two at most), pall (others beside it are hit 5% x n less often), knit (heals the worst hurt of the others within
// 4 squares by n at the start of its turn, but no boss), thin (what is shot or thrown does half damage), fells (a hit may knock down),
// haul (a hit pulls n squares towards it), post (waits beside the chest that it guards), engulf (strikes everybody who stands beside it, each with a
// roll of its own), fangs (n harm at the start of each of the next three turns, unless saved), webs (a hit may hold somebody where they stand),
// saps (whoever it hits hits less often until the end of the fight), rally (others of its pack within 4 hit 5% x n more often, but none of the dead),
// breath (fire for n in front of it every third round, or half with a saving throw), lurk (looks like a chest, and stays where it is until somebody
// comes within 3 squares or hurts it).
export const FOES = {
  // The Undercroft
  skel: { name: 'Skeleton', bones: 1, hp: 9, ac: 7, thac0: 17, mv: 4, sv: 30, dmg: [1, 6, 2], undead: 1, turn: 85 },
  archer: {
    name: 'Skeleton Bowman',
    bones: 1,
    hp: 8,
    ac: 7,
    thac0: 17,
    mv: 4,
    sv: 30,
    dmg: [1, 6, 1],
    range: 9,
    undead: 1,
    turn: 85,
    shot: 'arrow',
  },
  guard: { name: 'Abbey Guard', bones: 1, hp: 24, ac: 3, thac0: 15, mv: 4, sv: 45, dmg: [1, 8, 3], undead: 1, turn: 45 },
  ghoul: { name: 'Ghoul', hp: 17, ac: 6, thac0: 16, mv: 6, sv: 40, dmg: [1, 6, 2], undead: 1, turn: 60, para: 1, nerve: 8 },
  sworn: { name: 'Bell-Sworn', hp: 14, ac: 6, thac0: 16, mv: 5, sv: 35, dmg: [1, 6, 2], nerve: 6 },
  rat: { name: 'Grave Rat', hp: 7, ac: 6, thac0: 17, mv: 7, sv: 25, dmg: [1, 4, 0], swarm: 2, nerve: 5 },
  pall: { name: 'Pallbearer', hp: 26, ac: 6, thac0: 16, mv: 4, sv: 40, dmg: [1, 8, 1], undead: 1, turn: 50, pall: 3 },
  doorward: {
    name: 'Doorward',
    hp: 34,
    ac: 5,
    thac0: 15,
    mv: 3,
    sv: 45,
    dmg: [1, 8, 2],
    undead: 1,
    turn: 25,
    shove: 1,
    post: 1,
    nerve: 10,
  },
  zombie: { name: 'Zombie', hp: 20, ac: 8, thac0: 17, mv: 3, sv: 30, dmg: [1, 8, 1], undead: 1, turn: 80 },
  monk: { name: 'Dead Monk', hp: 16, ac: 8, thac0: 17, mv: 4, sv: 35, dmg: [1, 6, 1], undead: 1, turn: 70, slow: 1 },
  // Somebody of the party, undead. All of its numbers come from mirror.js when a fight begins, and these only stand in for them.
  copy: { name: 'Undead Copy', hp: 26, ac: 5, thac0: 16, mv: 5, sv: 45, dmg: [1, 8, 2], undead: 1, turn: 35 },
  // The four librarians, only in the library with a spell of silence on it. The bard could sing and the cleric could heal, if anybody could hear them.
  friar: {
    name: 'Friar Librarian',
    bones: 1,
    hp: 20,
    ac: 6,
    thac0: 16,
    mv: 4,
    sv: 45,
    dmg: [1, 8, 1],
    undead: 1,
    turn: 55,
    fells: 1,
    knit: 5,
  },
  bard: { name: 'Friar Bard', bones: 1, hp: 14, ac: 7, thac0: 16, mv: 6, sv: 45, dmg: [1, 6, 1], undead: 1, turn: 60, shove: 1, sing: 3 },
  /* only in the Old Cistern: see cistern.js */ jelly: {
    name: 'Clear Jelly',
    hp: 104,
    ac: 8,
    thac0: 11,
    mv: 4,
    sv: 45,
    dmg: [2, 6, 2],
    engulf: 1,
    slow: 1,
    thin: 1,
  },
  // The Ossuary
  hound: { name: 'Grave Hound', hp: 12, ac: 6, thac0: 16, mv: 7, sv: 40, dmg: [1, 6, 1], undead: 1, turn: 65, leap: 1, nerve: 7 },
  chorister: { name: 'Pale Chorister', hp: 12, ac: 7, thac0: 18, mv: 4, sv: 45, dmg: [1, 4, 1], undead: 1, turn: 60, sing: 3, nerve: 6 },
  frost: {
    name: 'Frozen Brother',
    hp: 15,
    ac: 6,
    thac0: 16,
    mv: 4,
    sv: 45,
    dmg: [1, 6, 2],
    range: 7,
    undead: 1,
    turn: 55,
    shot: 'frost',
    slow: 1,
  },
  tallow: { name: 'Tallow Man', hp: 24, ac: 7, thac0: 16, mv: 4, sv: 40, dmg: [1, 8, 2], undead: 1, turn: 45, mend: 7 },
  sexton: { name: 'Sexton', hp: 16, ac: 6, thac0: 17, mv: 5, sv: 45, dmg: [1, 6, 1], call: 'skel', nerve: 7 },
  wight: { name: 'Barrow Wight', hp: 26, ac: 4, thac0: 14, mv: 5, sv: 50, dmg: [1, 8, 3], undead: 1, turn: 30, drain: 1, nerve: 10 },
  heap: { name: 'Bone Giant', bones: 1, hp: 36, ac: 6, thac0: 15, mv: 4, sv: 40, dmg: [1, 10, 3], undead: 1, turn: 30, split: 'skel' },
  mender: { name: 'Bonesetter', hp: 14, ac: 7, thac0: 18, mv: 5, sv: 45, dmg: [1, 4, 1], undead: 1, turn: 55, knit: 7, nerve: 7 },
  shroud: { name: 'Shroud', hp: 23, ac: 5, thac0: 15, mv: 6, sv: 45, dmg: [1, 8, 2], undead: 1, turn: 45, thin: 1 },
  shadow: { name: 'Shadow', hp: 18, ac: 6, thac0: 16, mv: 6, sv: 45, dmg: [1, 6, 1], undead: 1, turn: 50, saps: 1 },
  // Those who came up from the mines. They are alive, and have nothing to do with the dead.
  spiderling: { name: 'Large Spider', hp: 8, ac: 7, thac0: 17, mv: 6, sv: 30, dmg: [1, 4, 0], fangs: 2, nerve: 6 },
  spider: { name: 'Giant Spider', hp: 28, ac: 5, thac0: 15, mv: 6, sv: 45, dmg: [1, 8, 2], fangs: 4, webs: 1, nerve: 8 },
  gnoll: { name: 'Gnoll', hp: 17, ac: 5, thac0: 16, mv: 5, sv: 35, dmg: [1, 8, 1], nerve: 7 },
  gnollbow: { name: 'Gnoll Hunter', hp: 14, ac: 6, thac0: 16, mv: 5, sv: 35, dmg: [1, 8, 0], range: 9, shot: 'arrow', nerve: 7 },
  gnollchief: { name: 'Gnoll Pack-Mother', hp: 62, ac: 4, thac0: 15, mv: 5, sv: 50, dmg: [1, 10, 3], rally: 2, nerve: 10 },
  ogre: { name: 'Ogre', hp: 32, ac: 5, thac0: 15, mv: 4, sv: 40, dmg: [1, 10, 3], fells: 1, nerve: 8 },
  troll: { name: 'Troll', hp: 36, ac: 4, thac0: 14, mv: 5, sv: 50, dmg: [1, 6, 3], swings: 2, mend: 8, nerve: 10 },
  cube: { name: 'Gelatinous Cube', hp: 34, ac: 8, thac0: 16, mv: 2, sv: 45, dmg: [1, 8, 2], para: 1 },
  marrow: { name: 'Old Marrow', hp: 160, ac: 4, thac0: 13, mv: 5, sv: 60, dmg: [1, 10, 4], swings: 2, mend: 0.12, sear: 3, fells: 1 },
  // The Foundry
  cinder: { name: 'Cinder', hp: 8, ac: 6, thac0: 17, mv: 7, sv: 40, dmg: [1, 4, 1], fireproof: 1, burst: 8, ignites: 1 },
  stoker: { name: 'Stoker', hp: 22, ac: 5, thac0: 15, mv: 4, sv: 45, dmg: [1, 8, 2], range: 6, shot: 'ember', ignites: 1, nerve: 7 },
  miner: { name: 'Drowned Miner', hp: 26, ac: 6, thac0: 15, mv: 4, sv: 45, dmg: [1, 8, 3], undead: 1, turn: 40, slow: 1, nerve: 9 },
  iron: { name: 'Iron Man', hp: 40, ac: 1, thac0: 13, mv: 3, sv: 55, dmg: [1, 10, 4], undead: 1, turn: 15, fireproof: 1, shove: 1 },
  slag: { name: 'Slag Hulk', hp: 34, ac: 4, thac0: 15, mv: 3, sv: 50, dmg: [1, 10, 2], fireproof: 1, split: 'cinder' },
  hammerman: { name: 'Hammerman', hp: 34, ac: 4, thac0: 14, mv: 4, sv: 50, dmg: [1, 10, 4], fells: 1, nerve: 8 },
  chainman: {
    name: 'Chainman',
    hp: 30,
    ac: 4,
    thac0: 14,
    mv: 4,
    sv: 50,
    dmg: [1, 8, 4],
    range: 6,
    undead: 1,
    turn: 35,
    shot: 'chain',
    haul: 2,
  },
  ringer: {
    name: 'Ringer of the Ninth',
    hp: 18,
    ac: 7,
    thac0: 17,
    mv: 5,
    sv: 50,
    dmg: [1, 4, 2],
    range: 7,
    shot: 'hold',
    para: 1,
    rally: 2,
    nerve: 8,
  },
  hellhound: { name: 'Hell Hound', hp: 24, ac: 4, thac0: 15, mv: 7, sv: 45, dmg: [1, 8, 2], fireproof: 1, breath: 7, nerve: 8 },
  revenant: {
    name: 'Foundry Revenant',
    bones: 1,
    hp: 40,
    ac: 2,
    thac0: 13,
    mv: 4,
    sv: 55,
    dmg: [1, 10, 4],
    undead: 1,
    turn: 20,
    fireproof: 1,
    ignites: 1,
  },
  mimic: { name: 'Mimic', hp: 36, ac: 6, thac0: 15, mv: 3, sv: 45, dmg: [2, 6, 2], slow: 1, lurk: 1 },
  // The three who rang the bell. All count as undead, or a single Sleep would settle the fight.
  prior: {
    name: 'Prior Aldous',
    hp: 105,
    ac: 5,
    thac0: 15,
    mv: 5,
    sv: 60,
    dmg: [1, 8, 2],
    undead: 1,
    turn: 0,
    swings: 2,
    boss: 1,
    doom: 'burst',
  },
  corvane: {
    name: 'Abbot Corvane',
    hp: 160,
    ac: 4,
    thac0: 13,
    mv: 4,
    sv: 65,
    dmg: [1, 10, 5],
    range: 8,
    undead: 1,
    turn: 0,
    boss: 1,
    shot: 'frost',
    call: 'skel',
    doom: 'line',
  },
  halvard: {
    name: 'Halvard Morrow',
    hp: 210,
    ac: 2,
    thac0: 13,
    mv: 4,
    sv: 70,
    dmg: [1, 8, 4],
    undead: 1,
    turn: 0,
    swings: 2,
    boss: 1,
    fireproof: 1,
    shove: 1,
    call: 'cinder',
    doom: 'ring',
  },
};

/** What each is worth when a pack is put together. A skeleton is 2. */
export const COST = {
  skel: 2,
  archer: 2,
  sworn: 3,
  ghoul: 4,
  guard: 4,
  rat: 2,
  pall: 5,
  doorward: 8,
  zombie: 3,
  monk: 3,
  friar: 5,
  bard: 4,
  copy: 7,
  jelly: 12,
  hound: 3,
  chorister: 3,
  frost: 4,
  tallow: 6,
  sexton: 4,
  wight: 7,
  heap: 8,
  mender: 4,
  shroud: 5,
  shadow: 5,
  spiderling: 2,
  spider: 7,
  gnoll: 4,
  gnollbow: 4,
  gnollchief: 11,
  ogre: 7,
  troll: 9,
  cube: 6,
  cinder: 4,
  stoker: 5,
  miner: 5,
  iron: 8,
  slag: 10,
  hammerman: 6,
  chainman: 6,
  ringer: 6,
  hellhound: 7,
  revenant: 9,
  mimic: 6,
  marrow: 25,
  prior: 18,
  corvane: 24,
  halvard: 30,
};

/** Advice for the screen before a fight: two lines of 416 pixels at most. */
export const ABOUT = {
  skel: 'Weak alone. Dangerous in numbers.',
  archer: 'Shoots from a distance, and dies easily up close.',
  guard: 'Well armoured. Push it, burn it, or use spells it must save against.',
  ghoul: 'Fast, and its touch paralyses.',
  sworn: 'Alive, so Sleep works on it, and Turn Undead does not.',
  rat: 'Bites harder to dodge the more of them stand round somebody. Alive, so Sleep works on it. Keep your back to a wall.',
  pall: 'Its great black cloth hides whoever stands beside it, and they are hit 15% less often. Fell it first, or push it away.',
  doorward: 'It lets nobody pass, and every hit pushes back whoever it finds. It is slow: shoot it, or keep a wall behind you.',
  zombie: 'Slow and easy to hit, but it takes a lot of killing. Shoot it on its way, and do not let several of them reach the same person.',
  monk: 'It clings to whoever it hits, and halves their next move. Help whoever it holds before faster enemies arrive.',
  friar: 'A cleric who kept the books. A blow with its heavy book can knock anybody down. The silence stops its healing prayers.',
  copy: 'Somebody of the party, but undead: the same weapon, armour, spells and prayers.',
  bard: 'A librarian who sang to the monks. It is quick, and its lute pushes back whoever it hits. The silence stops its song.',
  jelly:
    'It strikes everybody who stands beside it, and slows them. Arrows do half damage. Let the best armour stand there alone, and use spells.',
  hound: 'It leaps over the front line at whoever is weakest. Leave it no free square beside them.',
  chorister: 'Hardly fights, but its song guides the blows of everyone within four squares. Silence it first.',
  frost: 'Its frost halves the next move of whoever it hits. Break its line of sight, or reach it quickly.',
  tallow: 'Its wax closes every wound at the start of its turn, unless it has been burned since the last.',
  sexton: 'Every third round its handbell brings another skeleton through the door. It is alive: Sleep stops the ringing.',
  wight: 'Every wound it deals heals it. Kill it from afar, or let it meet only the best armour.',
  heap: 'Slow to fall, and when it does, two skeletons get up from the pieces. Fell it far from the weak.',
  mender: 'Puts the worst hurt of the others together again, every turn, from up to four squares away. Reach it early.',
  shroud: 'Arrows and stones go half through it and do half damage. Blades, fire and spells do not.',
  shadow:
    'Its touch takes strength away: whoever it hits strikes 10% less often until the fight ends. Kill it before it reaches your fighters.',
  spiderling: 'Its bite poisons for three turns. Alone it is nothing, but they never come alone. Alive, so Sleep works on it.',
  spider: 'Its poison hurts for three turns, and its silk can hold somebody where they stand. Fight it with two at least.',
  gnoll: 'Hits hard, and dies like anybody else. It is alive: Sleep works, and Turn Undead does not.',
  gnollbow: 'Shoots from a distance. It is alive: Sleep works. Behind a pillar it cannot see you.',
  gnollchief: 'She leads the pack: every gnoll within four squares of her hits 10% more often. Draw them away from her, or fell her first.',
  ogre: 'A blow from its club can knock anybody down. It is alive: Sleep works. Let the best armour meet it.',
  troll: 'Strikes twice a turn, and its wounds close at the start of each, unless fire or acid has touched them since the last.',
  cube: 'Its touch paralyses, and it is hard to see until it is close. It is very slow: walk away, and shoot it.',
  cinder: 'Fire cannot hurt it, and it bursts when it dies. Shoot it while it stands among its friends.',
  stoker: 'Its embers set the floor alight under whoever they hit. Keep away from oil, grease and webs. It is alive: Sleep works.',
  miner: 'Its cold grip halves the next move of whoever it hits. Do not be held where something is about to burst.',
  iron: 'Armour and fire are nothing to it, and its blows push. It is slow: keep away from it.',
  slag: 'Fireproof. When it breaks, two Cinders climb out of it. Break it from a distance.',
  hammerman: 'A blow from it can knock anybody down, and the next one finds them more easily. It is alive: Sleep works.',
  chainman:
    'Its hook pulls whoever it hits two squares closer, out of the back row and through any fire. Fight it up close, or from far away.',
  ringer:
    'His spell can hold somebody still, and his handbell drives on the living beside him: they hit 10% more often. Reach him early, or use Sleep.',
  hellhound: 'Every third round it breathes fire at whoever is in front of it. Do not stand close together. It is alive: Sleep works.',
  revenant:
    'A knight in burning armour. It sets the floor alight under whoever it hits. Fire does nothing to it, and maces break its bones.',
  mimic: 'It looks like a chest until somebody is close. It is slow, and it clings to whoever it hits. Leave it for the end, or shoot it.',
  marrow:
    'He strikes twice a turn and knocks people down. His wounds close very fast. Fire or acid stops that for three turns, so keep burning him.',
  prior:
    'Strikes twice a turn, and marks a piece of floor that bursts a turn later. Do not stand there. At half strength he fights in another way.',
  corvane:
    'His frost slows, his bell calls the dead, and the line he marks bursts a turn later. Do not queue up. At half strength he fights in another way.',
  halvard:
    'Two blows a turn, and each one pushes. The ring he marks bursts a turn later: stand close to him, or far away. At half strength he fights in another way.',
};
/** What changes about a boss at half of his strength: `s` is said across the screen, `set` replaces his traits, and with `away` he vanishes to the far side of the room. */
export const ROUSED = {
  prior: { s: 'The Prior throws down his mace: he marks two places now', set: { swings: 1 } },
  corvane: { s: 'The Abbot lets his handbell fall, and marks a cross now', set: { call: '' }, away: 1 },
  halvard: { s: 'Halvard rings from within: now the ring, now the middle', set: {} },
};

/** How the same three mark the floor in the other half of all abbeys, with the advice about it and what is said at half of their strength. */
export const OTHER = {
  prior: {
    doom: 'cross',
    s: 'The Prior throws down his mace: he marks two crosses now',
    d: 'Strikes twice a turn, and marks a cross on the floor that bursts a turn later. Step out of both its arms. At half strength he fights in another way.',
  },
  corvane: {
    doom: 'steps',
    s: 'The Abbot lets his handbell fall, and marks more of the floor now',
    d: 'His frost slows, his bell calls the dead, and he marks the floor under three people. Keep moving, and apart. At half strength he fights in another way.',
  },
  halvard: {
    doom: 'front',
    s: 'Halvard swings right round: now before him, now behind him',
    d: 'Two blows a turn, and each one pushes. The floor that he marks in front of him bursts a turn later: get behind him. At half strength he fights in another way.',
  },
};
/** What is said about an enemy that marks the floor in this way, or in no way. */
export const aboutOf = (kind, doom) => (doom && OTHER[kind]?.doom === doom ? OTHER[kind].d : ABOUT[kind] || '');

export const areaOf = depth => (depth < 3 ? 'undercroft' : depth < 5 ? 'ossuary' : 'foundry');
/** Who rises beside the bell when it tolls. */
export const RISEN = { undercroft: 'skel', ossuary: 'skel', foundry: 'cinder' };

/** The first and the last level where each is met, and how many of it one pack may hold. */
const WHERE = {
  skel: [1, 4, 4],
  archer: [1, 4, 3],
  sworn: [1, 6, 3],
  ghoul: [1, 3, 3],
  guard: [1, 5, 2],
  rat: [1, 3, 4],
  pall: [2, 5, 1],
  zombie: [1, 4, 3],
  monk: [1, 4, 2],
  hound: [3, 4, 3],
  chorister: [3, 4, 1],
  frost: [3, 4, 2],
  tallow: [3, 4, 2],
  sexton: [3, 4, 1],
  wight: [4, 4, 2],
  heap: [4, 4, 1],
  mender: [3, 4, 1],
  shroud: [3, 5, 2],
  shadow: [3, 4, 2],
  spiderling: [3, 4, 4],
  spider: [3, 4, 2],
  gnoll: [3, 4, 4],
  gnollbow: [3, 4, 2],
  gnollchief: [3, 4, 1],
  ogre: [3, 4, 2],
  troll: [4, 4, 1],
  cube: [3, 4, 1],
  cinder: [5, 6, 4],
  stoker: [5, 6, 2],
  miner: [5, 6, 3],
  iron: [5, 6, 1],
  slag: [6, 6, 1],
  hammerman: [5, 6, 2],
  chainman: [5, 6, 2],
  ringer: [5, 6, 1],
  hellhound: [5, 6, 2],
  revenant: [5, 6, 2],
  mimic: [5, 6, 1],
  // Nobody meets him by chance: he only comes with the group that he leads.
  marrow: [4, 4, 0],
};
/** Those from the mines keep to themselves: none of the dead goes about with them. */
const WILD = ['spiderling', 'spider', 'gnoll', 'gnollbow', 'gnollchief', 'ogre', 'troll', 'marrow'];
export const isWild = k => WILD.includes(k);
/** Those who belong together. Every pack starts from one of these, and the rest of its strength is filled at random. */
export const THEMES = {
  undercroft: [
    ['guard', 'archer', 'archer'], // a slow shield to get past
    ['skel', 'skel', 'skel', 'archer'], // numbers
    ['ghoul', 'ghoul', 'skel'], // quick ones that paralyse whoever is caught
    ['sworn', 'sworn', 'archer'], // half of them sleep
    ['guard', 'ghoul', 'skel'],
    ['rat', 'rat', 'rat', 'archer'], // whoever is surrounded is in trouble
    ['pall', 'archer', 'archer', 'skel'], // the bowmen stand behind the cloth
    ['zombie', 'zombie', 'archer'], // time to shoot them, if nobody shot back
    ['monk', 'monk', 'ghoul'], // held fast for the one that paralyses
  ],
  ossuary: [
    ['chorister', 'hound', 'hound', 'skel'], // the singer is far off, and the hounds are already here
    ['tallow', 'tallow', 'frost'], // fire is needed in two places, and the frost keeps the party from getting there
    ['sexton', 'guard', 'archer', 'archer'], // hurry, against those who hold best
    ['chorister', 'wight', 'skel', 'skel'],
    ['wight', 'frost', 'hound'], // stand together against the hound and the frost and the wight feast
    ['heap', 'chorister', 'archer'],
    ['heap', 'sexton', 'hound'], // more and more of them
    ['mender', 'guard', 'guard', 'archer'], // two shields that do not wear out
    ['shroud', 'shroud', 'chorister', 'skel'], // nothing for a bow to do
    ['mender', 'tallow', 'tallow'],
    ['shadow', 'shadow', 'frost'], // too weak to hit, and too slow to get away
    ['cube', 'skel', 'skel', 'archer'], // it needs time, and they give it time
    ['gnoll', 'gnoll', 'gnoll', 'gnollbow'], // the living, who break and run
    ['gnollchief', 'gnoll', 'gnollbow'], // she first, or everybody but her
    ['spider', 'spiderling', 'spiderling'], // poison in several people at once
    ['ogre', 'gnollbow', 'gnollbow'], // no time to walk round it
    ['ogre', 'gnoll', 'gnoll'],
    ['troll', 'ogre'], // one needs fire, and the other needs room
    ['troll', 'spider', 'spiderling'],
    ['marrow', 'gnoll', 'gnoll'], // one great beast, and those who bring him his meat
  ],
  foundry: [
    ['cinder', 'cinder', 'miner', 'miner'], // held fast beside something that bursts
    ['iron', 'stoker', 'cinder'], // pushed out of cover and into the fire
    ['stoker', 'stoker', 'sworn', 'sworn'], // the living: a feast for Sleep
    ['slag', 'miner', 'stoker'],
    ['iron', 'miner', 'miner'], // held, then hammered
    ['slag', 'iron', 'cinder'],
    ['chainman', 'hammerman', 'hammerman'], // pulled out of the row, and then knocked down
    ['chainman', 'chainman', 'cinder', 'cinder'], // pulled in among those that burst
    ['ringer', 'sworn', 'sworn', 'sworn'], // him first, or Sleep for all of them
    ['ringer', 'hammerman', 'stoker'],
    ['hellhound', 'hellhound', 'cinder'], // no two of the party close together
    ['hellhound', 'revenant'], // the armour that holds one is the armour that the other burns
    ['revenant', 'stoker', 'stoker'], // the floor burns wherever anybody stands
    ['mimic', 'chainman', 'chainman'], // pulled towards the thing that nobody wanted to go near
  ],
};
/** Two groups for each, worth the same. The abbey decides which of them waits, and the second one comes with the marks in OTHER. */
const BOSSES = {
  undercroft: [
    ['prior', 'ghoul', 'skel', 'skel', 'archer'],
    ['prior', 'guard', 'sworn', 'sworn'],
  ],
  ossuary: [
    ['corvane', 'wight', 'chorister', 'tallow', 'hound'],
    ['corvane', 'heap', 'mender', 'frost', 'hound'],
  ],
  foundry: [
    ['halvard', 'iron', 'stoker', 'cinder', 'cinder'],
    ['halvard', 'hammerman', 'chainman', 'miner', 'cinder'],
  ],
};
export const bossPack = (depth, kit = 0) => [...BOSSES[areaOf(depth)][kit]];
/** The strength of an ordinary room on each level. */
export const BUDGET = [0, 10, 18, 28, 34, 38, 41];
export const worth = pack => pack.reduce((n, k) => n + COST[k], 0);

/** The groups that can wait on a level, whatever they are worth. */
export const themesFor = depth => THEMES[areaOf(depth)].filter(T => T.every(k => depth >= WHERE[k][0] && depth <= WHERE[k][1]));

/** Who waits in a room. `met` keeps the groups that this level has had, so that each comes once before any comes again. `kind` is crypt, vault (a little stronger, as it guards a find) or boss. */
export function packFor(r, depth, kind = 'crypt', met = []) {
  const D = Math.max(1, Math.min(6, Math.floor(depth) || 1)),
    area = areaOf(D),
    pick = L => L[Math.floor(r() * L.length)];
  if (kind === 'boss') return bossPack(D);
  const top = BUDGET[D] + (kind === 'vault' ? 3 : 0) + Math.floor(r() * 3) - 1,
    here = k => D >= WHERE[k][0] && D <= WHERE[k][1];
  const fit = THEMES[area].filter(T => T.every(here) && worth(T) <= top),
    fresh = fit.filter(T => !met.includes(T));
  if (!fresh.length) met.length = 0;
  const theme = pick(fresh.length ? fresh : fit);
  met.push(theme);
  const pack = [...theme],
    cast = Object.keys(WHERE).filter(k => here(k) && isWild(k) === isWild(theme[0]));
  const shots = () => pack.filter(k => FOES[k].range).length,
    spare = () => top - worth(pack);
  while (pack.length < 10) {
    // With four who shoot, the rest of a fight is only a walk from pillar to pillar.
    const L = cast.filter(k => COST[k] <= spare() && pack.filter(q => q === k).length < WHERE[k][2] && !(FOES[k].range && shots() > 2));
    if (!L.length) break;
    // The last places go to stronger ones, or ten skeletons would be all there is.
    const strong = L.filter(k => COST[k] >= spare() / (10 - pack.length));
    pack.push(pick(strong.length ? strong : L));
  }
  return pack;
}

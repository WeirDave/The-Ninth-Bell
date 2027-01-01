// What the party can tell about a creature by looking at it, and what it learns by fighting it.
// `see` is the name used until somebody recognises the creature. Creatures without one are known to everybody.
import { MONSTERS } from './data.js';
import { countAs } from './measure.js';

export const LORE = {
  rat: { d: 'A rat as long as your arm. It is easy to kill, but it never comes alone.' },
  skeleton: { d: 'Dry bones held together by whatever raised them. It fights without fear and without skill.' },
  skelarcher: { d: 'A skeleton that still remembers how to draw a bow. Its bones are as brittle as any other.' },
  skelguard: { d: "One of the abbey's soldiers, still in mail and still at its post." },
  zombie: { d: 'A walking corpse. It is slow and stupid, and it takes a great deal of killing.' },
  monk: { see: 'Robed Corpse', d: 'A brother of Saint Orrin who was buried in his habit and has climbed out in it.' },
  pall: {
    see: 'Cloth on Two Poles',
    pl: 'Cloths on Poles',
    d: 'One of those who carried the dead to their graves. The great black cloth hides whoever stands beside it.',
  },
  doorward: { see: 'Huge Hooded Corpse', d: 'A porter of the abbey with the bar of a door for a club. He was told to let nobody through.' },
  ghoul: { see: 'Clawed Corpse', d: 'A thing that was once a person and now eats them. It moves far faster than the other dead.' },
  shadow: {
    see: 'Living Darkness',
    pl: 'Living Darknesses',
    d: 'A patch of dark with a will of its own. It is hungry for warmth and strength.',
  },
  wight: { see: 'Cold-Eyed Corpse', d: 'A dead warrior who has kept both his cunning and his hatred of the living.' },
  spiderling: { d: 'A spider the size of a dog. Its bite carries a weak venom.' },
  spider: { d: 'A spider the size of a pony. It can throw webs as well as spin them.' },
  gnoll: { d: 'A tall, hyena-headed raider. It hits hard, and it likes to fight in a pack.' },
  gnollbow: { d: 'A gnoll with a longbow, which prefers to stay out of reach.' },
  gnollchief: { d: 'The mother of the pack. She is bigger than her sons, and much harder to kill.' },
  ogre: { d: 'Nine feet of muscle and bad temper. One blow from its club can fell a novice.' },
  troll: { see: 'Huge Green Brute', d: 'A tall, rubbery horror whose wounds close while you watch.' },
  cube: { see: 'Shimmering Shape', d: 'A block of clear jelly that fills the passage. There are bones floating inside it.' },
  gravehound: {
    see: 'Hound of Bones',
    pl: 'Hounds of Bones',
    d: 'The dog of some dead lord, buried at his feet. It leaps over whoever stands in front.',
  },
  chorister: { see: 'Singing Corpse', d: 'One of the choir. He hardly fights, but the others strike in time with his song.' },
  frost: { see: 'Ice-Covered Corpse', d: 'A brother who froze to death in the lower chapel. He throws the cold that killed him.' },
  tallow: { see: 'Burning Wax Figure', d: 'A dead man dipped in tallow like a candle. The wax runs into every wound and closes it.' },
  sexton: {
    see: 'Man with a Handbell',
    pl: 'Men with Handbells',
    d: 'He is alive. He digs the graves here, and rings for whoever is in them.',
  },
  heap: {
    see: 'Giant of Bones',
    pl: 'Giants of Bones',
    d: 'Many skeletons that hold on to each other. When it falls, some of them let go and get up.',
  },
  mender: {
    see: 'Corpse with a Bundle of Bones',
    pl: 'Corpses with Bundles of Bones',
    d: 'She looked after the sick of the abbey. Now she looks after the dead, and she is good at it.',
  },
  shroud: { see: 'Empty Winding Sheet', d: 'A burial cloth that moves by itself. Most arrows go straight through it.' },
  mimic: { d: 'It looked exactly like a chest until it opened its mouth.' },
  cultist: { see: 'Armed Stranger', d: 'One of the people who have sworn themselves to the ninth bell.' },
  ringer: {
    see: 'Hooded Stranger',
    pl: 'Hooded Strangers',
    known: 'Ringers of the Ninth',
    d: 'A priest of the ninth bell, who fights with spells from a distance.',
  },
  jelly: {
    see: 'Block of Clear Water',
    pl: 'Blocks of Clear Water',
    d: 'It lived at the bottom of the cistern, where there was nothing to eat but what fell in.',
  },
  friar: {
    see: 'Dead Man with a Book',
    pl: 'Dead Men with Books',
    d: 'He was a cleric, and he kept the library. The book is the heaviest that they had.',
  },
  bard: {
    see: 'Dead Man with a Lute',
    pl: 'Dead Men with Lutes',
    d: 'He sang to the monks while they read. In this room, nobody can hear him.',
  },
  copy: { d: 'One of you, out of the mirrors. It knows everything that you know, and it has been dead for a long time.' },
  cinder: {
    see: 'Walking Ember',
    d: 'A lump of slag with a fire in it. It wants to be put out, and it does not mind who stands beside it then.',
  },
  stoker: {
    see: 'Man with a Shovel of Coals',
    pl: 'Men with Shovels of Coals',
    d: 'He is alive. He feeds the furnaces, and throws what is left over.',
  },
  miner: { see: 'Dripping Corpse', d: 'One of those who broke through into the lake. The cold of it is still in his hands.' },
  iron: { see: 'Walking Furnace', d: 'Armour with a fire where the man should be. Somebody still shovels coal into it.' },
  slag: {
    see: 'Heap of Glowing Slag',
    pl: 'Heaps of Glowing Slag',
    d: 'All that was left over from the bell. It breaks into smaller ones that are just as hot.',
  },
  hammerman: {
    see: 'Giant with a Sledgehammer',
    pl: 'Giants with Sledgehammers',
    d: 'He is alive. He has struck iron all his life, and people are softer.',
  },
  chainman: {
    see: 'Corpse with a Chain',
    pl: 'Corpses with Chains',
    d: 'He worked the hoists. His hook brings whoever it catches closer to him.',
  },
  hound: { see: 'Smouldering Hound', d: 'A black hound with embers behind its teeth.' },
  revenant: { see: 'Burning Knight', d: 'A dead knight in plate armour. The fire of the Foundry still burns inside it.' },
  prior: { d: 'The forty-first Prior of Saint Orrin. He has been dead for a long time, and he is still hungry.' },
  grummoch: { d: 'The miners would not dig past this point, and Old Marrow is the reason.' },
  corvane: {
    d: 'The Abbot of Saint Orrin, who went down to look for the ninth bell. He is a priest and a sorcerer, and he will not fight alone.',
  },
  founder: { d: 'The man who cast the bell. He is as tall as a doorway, and he carries the hammer that made it.' },
};

/** Special traits. Each is discovered when somebody sees it happen, or when the creature is recognised. */
export const TRAITS = {
  bony: 'Blunt weapons work best. Blades and arrows do half damage.',
  magicOnly: 'Ordinary weapons cannot hurt it. Magic weapons and spells can.',
  silver: 'Silver weapons can hurt it.',
  paralyse: 'Its touch can paralyse.',
  poison: 'Its bite is poisonous.',
  strdrain: 'Its touch drains Strength.',
  drain: 'Its touch drains levels.',
  web: 'It throws webs.',
  breath: 'It breathes fire.',
  spells: 'It casts spells.',
  regen: 'Its wounds close by themselves, except those made by fire or acid.',
  fireImm: 'Fire does not harm it.',
  coldImm: 'Cold does not harm it.',
  shockImm: 'Lightning does not harm it.',
  coldSlow: 'Cold can slow it down.',
  swarm: 'It hits more often for each other enemy beside the same person.',
  pall: 'Enemies beside it are hit 15% less often.',
  shove: 'Its blows push people back.',
  slow: 'It clings to whoever it hits, and slows them down.',
  sing: 'Its song helps every enemy within four squares to hit.',
  mend: 'Its wounds close every round, unless fire or acid has touched it. Burn it again and again.',
  knit: 'It heals the worst hurt of the enemies near it every round.',
  call: 'It rings for another skeleton every third round.',
  split: 'Two smaller enemies get up from its remains.',
  burst: 'It bursts when it dies, and burns everybody close by.',
  ignites: 'Its attacks set people on fire.',
  fells: 'Its blows can knock people down.',
  engulf: 'It strikes everybody who stands close to it.',
  haul: 'It pulls whoever it hits towards it.',
  thin: 'Arrows and stones do half damage to it.',
  rank: 'It is undead. Clerics and paladins can turn it, and sleep spells do nothing.',
};
/** What these mean by the rules of the pixel version, where they differ. */
const TRAITS_PX = { bony: 'Maces, slings and other heavy weapons break its bones, and do more damage.', drain: 'Its touch heals it.' };
export const traitText = (k, px) => (px && TRAITS_PX[k]) || TRAITS[k];
export const traitsOf = (mk, px) => {
  const M = px ? countAs(mk, MONSTERS[mk]) : MONSTERS[mk];
  return Object.keys(TRAITS).filter(k => M[k] || (k === 'coldImm' && M.rank && !M.warm));
};

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const count = n => WORDS[n] || String(n),
  cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const list = L => (L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' and ' + L.at(-1));
/** An item's name as it reads in the middle of a sentence: "a Broad Sword", "a pair of Boots", "the Staff of the Grey Reader". */
export function itemName(it, name, weapon) {
  if (it.qty > 1) return `${it.qty} × ${name}`;
  if (/^(A|An|The) /.test(name)) return name[0].toLowerCase() + name.slice(1);
  if (it.uniq && it.known && weapon) return / of |^(Sexton)'s/.test(name) ? 'the ' + name : name;
  if (/^(Drover|Pilgrim|Sexton|Reeve)'s /.test(name)) return 'the ' + name;
  if (/^(\S+ )?\S+'s /.test(name)) return name;
  if (/\b(Boots|Gloves|Gauntlets)\b/.test(name)) return 'a pair of ' + name;
  if (/\b(Mail|Armour|Field Plate)\b/.test(name)) return 'a suit of ' + name;
  if (/\b(Darts|Iron)\b/.test(name)) return 'some ' + name;
  return an(name);
}
export const an = s => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s;
export const plural = (n, mk) => {
  const l = LORE[mk];
  if (l?.pl && n === l.see) return l.pl;
  if (l?.known && n === MONSTERS[mk].n) return l.known;
  return /sworn$/i.test(n)
    ? n
    : / Man$|[^eu]man$/.test(n)
      ? n.slice(0, -2) + 'en'
      : /y$/.test(n)
        ? n.slice(0, -1) + 'ies'
        : /s$/.test(n)
          ? n + 'es'
          : n + 's';
};
/** The range of a dice expression such as 2d8+3. */
export const range = s => {
  const m = /(\d+)d(\d+)([+-]\d+)?/.exec(s);
  if (!m) return String(s);
  const p = +(m[3] || 0),
    a = +m[1] + p,
    b = m[1] * m[2] + p;
  return a === b ? String(a) : `${a} to ${b}`;
};

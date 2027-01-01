// What the tooltips say. They are written for somebody who has never played the tabletop game: what a thing does, how to use it, and when it helps.
import { ROUND } from './combat.js';
import { has, knows } from './talents.js';
const RX = /(\d+)d(\d+)([+−-]\d+)?/,
  span = (n, s, b = 0) => `${n + b} to ${n * s + b}`,
  secs = r => `${Math.round(r * ROUND)} seconds`;
/** Turn-based fights are counted in rounds, and free-flowing ones in seconds. */
const NUM = { eight: 8, ten: 10, thirty: 30 };
export const inRounds = s =>
  s
    .replace(/a little under two seconds of fighting/g, 'one turn for everybody in the fight')
    .replace(/\b(\d+(?:\.\d+)?|eight|ten|thirty) seconds\b/g, (m, n) => {
      const r = Math.max(1, Math.round((NUM[n] || +n) / ROUND));
      return `${r} round${r > 1 ? 's' : ''}`;
    })
    .replace(/\b(a few|several) seconds\b/g, '$1 rounds');
/** Adds the range of results to every kind of dice, the first time that it is mentioned: "1d4" becomes "1d4 (1 to 4)". */
export const dice = s => {
  const seen = new Set();
  return s.replace(new RegExp(RX, 'g'), (m, n, k, b) => {
    if (seen.has(m)) return m;
    seen.add(m);
    return `${m} (${span(+n, +k, b ? +b.replace('−', '-') : 0)})`;
  });
};
/** Game distances in feet, to the nearest five. */
export const feet = r => `${Math.round((r * 6) / 5) * 5} feet`;

/** For each spell: what it does in one breath, and when it is worth casting. */
export const SPELL = {
  spark: [
    'Zaps one enemy with a small bolt of lightning, again and again.',
    'This is your basic attack. It costs nothing, so use it whenever you have nothing better to do.',
  ],
  dazzle: [
    'Dazzles one enemy with coloured light, so that it misses more often.',
    'Use it on the most dangerous enemy that is attacking your party. It costs nothing.',
  ],
  ember: [
    'Burns one enemy with a jet of flame, again and again.',
    'It hurts more than Spark, but you must stand closer and it misses more often. It is the best cantrip against trolls.',
  ],
  rime: [
    'Hurts one enemy a little with frost, and may slow it down.',
    'Use it on a strong enemy that is coming towards you. It costs nothing.',
  ],
  shove: [
    'Makes one enemy look away, so that it loses a moment.',
    'Use it when something has reached a mage or a wounded friend, or to stop an enemy that is casting a spell. It costs nothing.',
  ],
  glimmer: ['Makes you a little harder to hit for a few seconds.', 'Cast it whenever an enemy is attacking the mage. It costs nothing.'],
  holyLight: [
    'Strikes one enemy with a ray of light, again and again.',
    'Use it when your cleric is not close enough to use a weapon. It hurts the undead most.',
  ],
  mend: [
    'Heals one wounded person a little, up to half of their hit points.',
    'Use it between fights, so that you can keep your real healing spells. It costs nothing.',
  ],
  knell: [
    'Hurts one enemy with the sound of a bell, again and again.',
    'It is slower than Holy Light, but armour is no help against it. Use it on an enemy that is already wounded.',
  ],
  guidance: ['Helps one person to hit for a few seconds.', 'Cast it on your best fighter when an enemy is hard to hit. It costs nothing.'],
  shelter: [
    'Makes one person a little harder to hit for a few seconds.',
    'Cast it on whoever is being attacked the most. It costs nothing.',
  ],
  magicMissile: ['Hurts one enemy. It never misses.', 'It is good for finishing off a wounded enemy, or for anything that is hard to hit.'],
  sleep: [
    'Puts a group of weak living enemies to sleep, so that you can hit them without fail.',
    'It can end a fight with rats, spiders or gnolls at once. Do not waste it on the undead.',
  ],
  burningHands: [
    'Burns every enemy standing close in front of you.',
    'Use it when several enemies are right in front of the caster. It is also good against trolls, which cannot heal from fire.',
  ],
  shield: [
    'Makes you much harder to hit.',
    'Cast it before a hard fight, or when enemies reach you. It makes a mage as hard to hit as a knight in splint mail.',
  ],
  chromaticOrb: [
    'Throws a coloured orb that hurts one enemy, and may also leave it in trouble.',
    'It gets much better as you gain levels. Stand close, because it is easier to hit from there.',
  ],
  charmPerson: [
    'Turns one enemy into a friend who fights beside you.',
    'Cast it at the start of a fight, before anybody hurts the target. It works on gnolls, cultists and other people.',
  ],
  grease: [
    'Makes the floor slippery, so that enemies fall over.',
    'Cast it in a doorway or under a crowd that is coming towards you, and strike them while they are down.',
  ],
  chillTouch: [
    'Makes the undead beside you run away, and hurts and weakens the living.',
    'Cast it when skeletons, zombies or ghouls have reached the caster.',
  ],
  mirrorImage: [
    'Surrounds you with false copies, and enemies strike those instead of you.',
    'Cast it when enemies are attacking the caster. It is one of the best ways for a mage to stay alive.',
  ],
  web: ['Traps a group of enemies in sticky webs.', 'It holds a crowd in place while your party shoots them or picks them off one by one.'],
  acidArrow: [
    'Hits one enemy with acid that goes on burning.',
    'Use it on a strong enemy with many hit points. It also stops a troll from healing.',
  ],
  invisibility: [
    'Nobody can see you until you attack or cast a spell.',
    'Use it to escape, to look ahead, or to be sure of your first blow.',
  ],
  fireball: ['A great explosion that burns everything in the area.', 'Nothing is better against a crowd. Your own people are not harmed.'],
  lightningBolt: [
    'A bolt of lightning that goes through everything in a straight line.',
    'Line up as many enemies as you can. It works well down a corridor.',
  ],
  haste: ['The whole party moves faster and attacks twice as often.', 'Cast it at the beginning of a boss fight.'],
  slow: ['Makes a group of enemies slow and clumsy, and easier to hit.', 'Use it on a group of strong enemies that will not die quickly.'],
  iceStorm: [
    'Heavy ice falls on everything in the area.',
    'There is no way to avoid the damage, so it is very reliable against a strong group.',
  ],
  stoneskin: ['The next few attacks against you do nothing at all.', 'Cast it before you meet a boss.'],
  coneOfCold: [
    'Freezes everything in a wide area in front of you.',
    'It is the strongest spell a mage can cast here. Most of the undead do not feel the cold.',
  ],
  cureLight: ['Heals one person a little, and gets a fallen companion back up.', 'Keep one ready for the moment when somebody falls.'],
  bless: ['The whole party hits more often for a minute.', 'Cast it at the start of any fight that looks difficult.'],
  protectionEvil: ['Makes one person harder to hit, and better at resisting magic.', 'Cast it on whoever is standing in front.'],
  command: [
    'Forces one living enemy to its knees for a moment.',
    'Use it to stop a dangerous enemy before it can act. It almost never fails against weaker creatures.',
  ],
  holdPerson: [
    'Freezes a few people where they stand, and every blow against them hits.',
    'Use it on cultists and gnolls. It does nothing to the undead or to animals.',
  ],
  spiritualHammer: [
    'A magic hammer keeps striking one enemy by itself.',
    'It counts as magic, so it can hurt creatures that ordinary weapons cannot.',
  ],
  aid: ['Gives one person extra hit points, and helps them to hit.', 'Cast it on your best fighter before a hard fight.'],
  prayer: [
    'Helps the whole party a little at everything, and hinders the enemies nearby.',
    'It works together with Bless, so cast both for a boss.',
  ],
  cureDisease: ['Takes away poison, paralysis, weakness and drained levels.', 'Use it when a companion is poisoned or cannot move.'],
  cureSerious: ['Heals one person, and gets a fallen companion back up.', 'It heals about twice as much as Cure Wounds.'],
  freeAction: [
    'Nothing can hold one person in place for five minutes.',
    'Cast it before you fight ghouls, spiders or anybody who casts Hold Person.',
  ],
  flameStrike: [
    'A column of fire falls from above and burns everything beneath it.',
    'It does a great deal of damage in a small area, so use it on a boss or a tight group.',
  ],
  cureCritical: ['Heals one person a great deal, and gets a fallen companion back up.', 'Save it for a fighter who is close to falling.'],
};
/** What a spell does for a caster of this level, in ordinary numbers. Null if there is nothing useful to add. */
export function now(k, lv, ch) {
  const m = (has(ch, 'mercy') ? lv : 0) + (knows(ch, 'balm') ? 4 : 0),
    more = knows(ch, 'bolts') ? 1 : 0,
    py = has(ch, 'pyre') ? Math.min(10, lv) : 0,
    c = Math.min(10, lv),
    n = Math.min(5, 1 + Math.floor((lv - 1) / 2)) + 2 * more,
    O = [
      ['white', 4, 'attacks badly, resists magic badly and is easier to hit for a moment'],
      ['red', 6, 'becomes a little weaker for a moment'],
      ['orange', 8, 'burns, because the damage is fire'],
      ['yellow', 10, `is blinded for ${secs(lv)}`],
      ['green', 12, 'chokes for a few seconds, and so may any others beside it'],
      ['green', 12, 'chokes for a few seconds, and so may any others beside it'],
      ['blue', 16, 'is paralysed for ten seconds'],
    ][Math.min(lv, 7) - 1];
  switch (k) {
    case 'spark':
      return `${span(lv >= 9 ? 3 : lv >= 5 ? 2 : 1, 4)} damage`;
    case 'ember':
      return `${span(lv >= 9 ? 3 : lv >= 5 ? 2 : 1, 6)} damage`;
    case 'holyLight': {
      const q = lv >= 9 ? 3 : lv >= 5 ? 2 : 1;
      return `${span(q, 4)} damage, or ${span(q, 6)} to the undead`;
    }
    case 'knell': {
      const q = lv >= 9 ? 3 : lv >= 5 ? 2 : 1;
      return `${span(q, 4)} damage, or ${span(q, 8)} to a wounded enemy`;
    }
    case 'rime':
      return `1 to 3 damage, and slows for about ${secs(2)}`;
    case 'mend':
      return 'heals 1 to 4 hit points';
    case 'glimmer':
    case 'guidance':
    case 'shelter':
      return `lasts about ${secs(3)}`;
    case 'dazzle':
      return `lasts about ${secs(3)}`;
    case 'magicMissile':
      return `${n === 1 ? 'one bolt' : `${n} bolts`}, for ${span(n, 4, n)} damage in all`;
    case 'burningHands':
      return `${span(1 + more, 3, 2 * c + py)} damage`;
    case 'chromaticOrb':
      return `a${O[0] === 'orange' ? 'n' : ''} ${O[0]} orb, for ${(lv >= 7 ? 2 : 1) + more} to ${O[1] + (more ? (lv >= 7 ? 8 : O[1]) : 0)} damage. The target ${O[2]}`;
    case 'grease':
    case 'chillTouch':
      return `lasts about ${secs((3 + lv) * (knows(ch, 'extend') ? 2 : 1))}`;
    case 'mirrorImage':
      return `${1 + Math.floor(lv / 3)} to ${Math.min(8, 4 + Math.floor(lv / 3))} images`;
    case 'acidArrow':
      return `${2 + more} to ${8 + 4 * more} damage at once${lv >= 3 ? `, and 2 to 8 more in each of the next ${Math.floor(lv / 3) === 1 ? 'round' : `${Math.floor(lv / 3)} rounds`}` : ''}`;
    case 'fireball':
      return `${span(c + more, 6, py)} damage`;
    case 'lightningBolt':
      return `${span(c + more, 6)} damage`;
    case 'iceStorm':
      return `${span(3 + more, 10)} damage`;
    case 'stoneskin':
      return `stops ${1 + Math.floor(lv / 2)} to ${4 + Math.floor(lv / 2)} attacks`;
    case 'coneOfCold':
      return `${span(c + more, 4, c + more)} damage`;
    case 'cureLight':
      return `heals ${span(1, 8, m)} hit points`;
    case 'cureSerious':
      return `heals ${span(2, 8, 1 + m)} hit points`;
    case 'cureCritical':
      return `heals ${span(3, 8, 3 + m)} hit points`;
    case 'spiritualHammer':
      return `strikes for about ${secs(3 + lv)}`;
    case 'aid':
      return '1 to 8 extra hit points';
    case 'flameStrike':
      return '6 to 48 damage';
    default:
      return null;
  }
}
/** How to aim something. `key` is its number on the bar, if it has one. */
export function how(target, key) {
  const K = key ? `press ${key}` : 'press its number',
    R = 'right-click';
  return {
    enemy: `Point at an enemy and ${K}, or click the icon and then ${R} the enemy.`,
    ground: `Point at the place you want and ${K}, or click the icon and then ${R} the floor.`,
    ally: `Point at one of your own people and ${K}, or click the icon and then ${R} the person.`,
    dir: `Point in the direction you want and ${K}, or click the icon and then ${R} that way.`,
    self: `${K[0].toUpperCase() + K.slice(1)}, or click the icon and then ${R} anywhere.`,
    none: `${K[0].toUpperCase() + K.slice(1)}, or click the icon.`,
  }[target];
}
/** For each skill: what it does, when it helps, and how it is aimed. */
export const SKILL = {
  stealth: [
    'Hides you, so that enemies do not notice you.',
    'Creep up on an enemy and strike from behind. That first blow is far stronger than an ordinary one.',
    'none',
  ],
  silent: [
    'Makes you harder to hear, so that you can get closer to enemies who have not noticed you.',
    'Use it before you walk up to an enemy, or past one.',
    'none',
  ],
  locks: [
    'Picks the lock of a door or a chest.',
    'Use it when something nearby is locked. The lock opens once every dial shows the right number. It can also be broken open, which costs half of the gold and all potions in a chest.',
    'none',
  ],
  traps: ['Disarms a trap that has been found, or looks for hidden ones.', 'Use it before you cross a room that you do not trust.', 'none'],
  track: [
    'Tells you how many enemies are near, and which way to look for the nearest.',
    'Use it when you arrive somewhere new, or cannot find the last enemy.',
    'none',
  ],
  turn: [
    'Holy power makes the undead around you run away, or destroys them.',
    'Use it as soon as skeletons, zombies or ghouls come close. It costs nothing, and you can do it again after a short wait.',
    'none',
  ],
  layhands: ['Heals whoever in the party is hurt the most.', 'It works once, and comes back when you rest.', 'none'],
  knock: [
    'A hard blow that may throw one enemy to the floor.',
    'Use it on a dangerous enemy. While it is down it cannot attack, and it is easier to hit.',
    'enemy',
  ],
  sweep: ['Strikes every enemy around you at once.', 'Use it when two or more enemies are beside you.', 'none'],
  challenge: [
    'Every enemy nearby attacks you instead of your friends.',
    'Use it when enemies are going for your mage or your cleric.',
    'none',
  ],
  smoke: [
    'Hides you in a puff of smoke, even in the middle of a fight.',
    'Use it to escape, or to get another strike from hiding.',
    'none',
  ],
  sanctuary: [
    'Makes a holy circle in which your people are harder to hit and slowly heal.',
    'Use it where your fighters are standing, and keep them inside it.',
    'none',
  ],
  blink: ['Takes you at once to another place that you can see.', 'Use it to get away from enemies who have reached you.', 'ground'],
  pin: ['Wounds one enemy in the legs, so that it cannot walk.', 'Use it on a strong enemy that has not reached your people yet.', 'enemy'],
  volley: ['Shoots or throws at every enemy in a circle.', 'Use it when enemies stand close together.', 'ground'],
  smite: ['A heavy blow against one enemy beside you.', 'Use it on the strongest enemy within reach.', 'enemy'],
  miracle: [
    'Heals the whole party, and gets the fallen back up.',
    'Save it for a fight that is going badly. It works once, and comes back when you rest.',
    'none',
  ],
  light: [
    'Holy light burns every enemy in a circle.',
    'Use it on a boss or a tight group. It works once, and comes back when you rest.',
    'ground',
  ],
  surge: [
    'Lets you move and act twice in one turn.',
    'Use it at the start of your turn, when there is more to do than one action allows.',
    'none',
  ],
};

/** Words that need explaining. Only those that appear in a tooltip are shown beneath it. */
const WORDS = [
  [/saving throw|\bsaves?\b/i, 'Saving throw', 'a roll of a twenty-sided die to escape harm, or to suffer less of it.'],
  [/armour class|\bAC\b/i, 'Armour class', 'how hard somebody is to hit. Lower is better.'],
  [/hit dice/i, 'Hit dice', 'how strong a creature is. A skeleton has 1, a gnoll has 2 and a troll has 6.'],
  [
    /[+−-]\d+ (points? )?to hit|penalty[^.]*to hit|attack roll/i,
    'To hit',
    'the roll that decides whether an attack lands. Each +1 is 5 more chances in 100.',
  ],
  [/\brounds?\b/i, 'Round', 'a little under two seconds of fighting.'],
  [/hit number/i, 'Hit number', 'how good somebody is at hitting. Lower is better.'],
  [/backstab/i, 'Backstab', 'a blow struck by a thief who is hidden.'],
  [/critical/i, 'Critical hit', 'an attack that rolls a 20. It does extra damage.'],
];
export const words = (s, max = 3) => {
  const t = s.replace(/<[^>]*>/g, ' '),
    L = WORDS.filter(([r]) => r.test(t)).slice(0, max);
  return L.length ? `<p class="wd">${L.map(([, n, d]) => `<b>${n}:</b> ${d}`).join('<br>')}</p>` : '';
};

/** Lasting effects on your own people. */
export const EFFECT = {
  held: ['Held', 'Cannot move or act, and is easy to hit.'],
  web: ['Webbed', 'Stuck in a web, and cannot move.'],
  poison: ['Poisoned', 'Loses hit points until it wears off. An Antidote cures it.'],
  ablaze: ['On fire', 'Loses hit points for a round.'],
  weak: ['Weakened', 'Has lost some Strength, and so hits less often and less hard.'],
  slow: ['Slowed', 'Moves and attacks at about half speed.'],
  bless: ['Blessed', 'Hits a little more often.'],
  cover: ['Sheltered', 'Is a little harder to hit for a moment.'],
  defend: ['Defending', 'Is much harder to hit until their next turn begins.'],
  guided: ['Courage', 'Hits more often for a moment.'],
  prayer: ['Prayer', 'Hits more often, does more damage and resists magic better.'],
  aid: ['Aid', 'Has extra hit points, and hits a little more often.'],
  haste: ['Hasted', 'Moves faster and attacks twice as often.'],
  fleet: ['On the move', 'Walks faster for a moment.'],
  shield: ['Shield', 'Is much harder to hit.'],
  mirror: ['Mirror image', 'Enemies strike false images instead.'],
  stone: ['Stoneskin', 'The next few attacks do no damage.'],
  stealth: ['Hidden', 'Enemies do not notice this person until they attack or are found.'],
  quiet: ['Moving silently', 'Is harder to hear, but walks a little more slowly.'],
  invis: ['Invisible', 'Cannot be seen until they attack or cast a spell.'],
  giant: ['Great strength', 'Hits much more often, and much harder.'],
  beads: ['Under the beads', 'Is harder to hit until the end of the fight.'],
  protection: ['Protected', 'Is harder to hit, and resists magic better.'],
  fireres: ['Fire resistance', 'Takes half damage from fire.'],
  oiled: ['Burning weapon', 'Every hit burns as well, and a burned wound does not close.'],
  freeact: ['Unbound', 'Cannot be held, webbed or paralysed.'],
  challenge: ['Challenge', 'Enemies attack this person first, but find them harder to hit.'],
  holy: ['Holy ground', 'Is harder to hit, and heals slowly.'],
  wall: ['Behind a shield', "A friend's shield makes this person harder to hit."],
  stun: ['Stunned', 'Cannot do anything for a moment.'],
  prone: ['Knocked down', 'Must get up before doing anything, and is easy to hit.'],
  lame: ['Held back', 'Walks at half speed for a round.'],
  chill: ['Chill Touch', 'Reaches out to touch an enemy beside them once a round.'],
};
/** Lasting effects on enemies. */
export const PLIGHT = {
  sleep: ['Asleep', 'It cannot act, and every attack hits it. The first wound wakes it.'],
  held: ['Held', 'It cannot act, and every attack hits it.'],
  web: ['Stuck in a web', 'It cannot move or attack, and it is easier to hit.'],
  prone: ['Knocked down', 'It cannot act until it gets up, and it is easier to hit.'],
  stun: ['Stunned', 'It cannot act for a moment, and it is easier to hit.'],
  orb: ['', 'The orb has left it in trouble, and it fights badly and is easier to hit.'],
  dazzle: ['Dazzled', 'It cannot see well, so it misses more often.'],
  slow: ['Slowed', 'It moves and attacks at about half speed.'],
  scald: ['Scalded', 'Holy water burns it for a few rounds.'],
  lame: ['Held back', 'It walks at half speed for a round.'],
  pinned: ['Cannot walk', 'It can still attack whoever is within its reach.'],
  chilled: ['Chilled', 'The cold has made it worse at hitting.'],
  acid: ['Burning with acid', 'It goes on losing hit points.'],
  poison: ['Poisoned', 'It goes on losing hit points.'],
  wound: ['Bleeding', 'It goes on losing hit points.'],
  hammer: ['Ringing Hammer', 'A magic hammer keeps striking it.'],
  curse: ['Hindered by Prayer', 'It is a little worse at everything.'],
  haste: ['Hasted', 'It moves faster and attacks twice as often.'],
};

const SV =
  'This is a saving throw. To escape this kind of harm, you must roll this number or higher on a twenty-sided die, so a lower number is better.';
/** The numbers on the character sheet and on the level-up page. */
export const STAT = {
  Lore: 'It is how much this character knows about magical items. Anything unidentified is recognised as soon as somebody in the party has enough lore for it. Mages and thieves gain 3 with each level, and everybody else gains 1. Intelligence and Wisdom of 15 or more add to it.',
  Strength: 'How hard you hit, and how often, with swords, axes and other weapons held in the hand.',
  Dexterity: 'How quick you are. It makes you harder to hit, and better with bows and thrown weapons.',
  Constitution: 'How tough you are. It gives you more hit points at every level.',
  Intelligence: 'How learned you are. It helps a mage to copy spells into the spellbook, and helps to recognise strange creatures.',
  Wisdom: 'How strong your will is. It gives a cleric more spells, and helps everybody to resist magic.',
  Charisma: 'How well you deal with people. It helps in some conversations, and gets you better prices in town.',
  'Armour class':
    'How hard you are to hit. Lower is better: 10 means no armour at all, and 0 is as good as the finest plate. Armour, shields and Dexterity all help.',
  'Hit number':
    "How good you are at hitting. Lower is better. Take away the enemy's armour class, and the answer is what you must roll on a twenty-sided die.",
  'Base hit number': 'How good you are at hitting, before any bonuses. Lower is better. It improves as you gain levels.',
  'Hit points': 'How much damage you can take. At 0 you fall, and your companions must win the fight or help you up.',
  'Average hit': 'How much damage one successful attack usually does.',
  'Damage a round': 'How much damage all of your attacks would do in one round, if every one of them hit.',
  'Attacks a round': 'How often you attack. A round is a little under two seconds, and 3/2 means three attacks in every two rounds.',
  Paralysis: SV + " It is used against a ghoul's claws and a spider's bite.",
  Wands: SV + ' It is used against magic from rods and wands.',
  'Turning to stone': SV + ' It is used against webs, among other things.',
  Blasts: SV + ' It is used against fire, explosions and heavy blows that sweep the floor.',
  Spells: SV + ' It is used against most magic.',
  'Open locks': 'The chance in 100 that you can open a locked door or chest.',
  'Find and remove traps': 'The chance in 100 that you can find a trap, and that you can make it safe.',
  'Move silently': 'How well you avoid being heard. The higher it is, the closer you can come to an enemy that has not noticed you.',
  'Hide in shadows': 'The chance in 100 that you can hide when nobody is watching.',
  Experience: 'You gain this by winning fights, finding gold and finishing what people ask of you.',
  'Next level': 'You gain a level when your experience reaches this number.',
  'Spells by level':
    'How many spells you can memorise at once. The first number is for level 1 spells, the next for level 2, and so on. All of them come back when you rest.',
};
/** The numbers that mean something else by the rules of the pixel version. */
const STAT_PX = {
  'Armour class':
    'How hard you are to hit. Lower is better. It comes from your class, your Dexterity, and whatever magic or work of the smith is in what you wear.',
  Constitution: 'How tough you are. It gives you more hit points.',
  Experience: 'You gain this by winning fights, exploring and finishing what people ask of you.',
};
export const statOf = (n, px) => (px && STAT_PX[n]) || STAT[n];

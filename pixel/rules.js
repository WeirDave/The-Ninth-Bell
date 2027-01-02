// Rules of a fight. Nothing here draws or waits: every change is written to `events`, which view.js plays back.
// A Fight holds only plain data, so that it can be saved in the middle and loaded again (see toJSON and Fight.from).
import { FOES, ROUSED, OTHER, isWild } from './foes.js';
import { TALENTS, TREE } from './talents.js';
import { WEAPONS, armed, skill, kitOf, halvesOf, CHOICE } from './weapons.js';
import { isA, isPair, partsOf } from './classes.js';
import { MAGIC, MAGIC_TEXT, BEASTS } from './magic.js';
import { NEED, STAND, LAST_TOLL } from './goals.js';
import * as Feats from './feats.js';
import * as Mirror from './mirror.js';
import { LATE_GEAR } from './late.js';
import { ROLLED } from './treasure.js';
import { BREWS } from './brews.js';
import { BOTTLES, allOf, goodsIn, has, put } from './goods.js';
export const GW = 11,
  GH = 10;
/** What a healing potion costs in both kinds of game, and what it heals: how many dice, their sides, and what is added. */
export const POTION = 25,
  POTION_HEALS = [2, 4, 6];
/** The name of the action that hands a bottle of this kind to somebody, who keeps it. */
export const handing = k => 'give_' + k;
/** `free` marks what takes no action, so that it can also be done after one. */
export const ABIL = {
  // Brannoc
  sword: { n: 'Long Sword', t: 'enemy', melee: 1, d: 'Strike an enemy beside you for {dmg}.' },
  bash: { n: 'Shield Bash', t: 'enemy', melee: 1, cd: 2, d: 'Knock an enemy back two squares: into fire, or against a wall.' },
  challenge: { n: 'Challenge', t: 'self', cd: 3, d: 'Enemies within five squares must go for {name}. They also hit less often.' },
  // Wren
  bow: { n: 'Short Bow', t: 'enemy', range: 9, d: 'Shoot for {dmg}. Cover makes the shot harder, height makes it easier.' },
  dagger: { n: 'Backstab', t: 'enemy', melee: 1, d: 'Stab for {dmg}. {times} from hiding, or if the enemy is flanked.' },
  hide: {
    n: 'Hide',
    t: 'self',
    free: 1,
    cd: 3,
    d: 'Takes no action. Vanish beside cover until you act or are seen.',
  },
  // Isaude
  mace: { n: 'Mace', t: 'enemy', melee: 1, d: 'Strike an enemy beside you for {dmg}. {more}' },
  cure: {
    n: 'Cure Wounds',
    t: 'ally',
    range: 5,
    uses: 2,
    each: 1,
    pr: 1,
    d: 'Heal an ally for 1d8+5. It also gets a fallen ally back up.',
  },
  bless: { n: 'Bless', t: 'self', uses: 1, pr: 1, d: 'The whole party gains +10% to hit for three rounds.' },
  turn: { n: 'Turn Undead', t: 'self', uses: 1, d: 'Undead within four squares may flee for two rounds.' },
  // Corvin
  ember: {
    n: 'Firefinger',
    t: 'burn',
    range: 6,
    can: 1,
    shot: 'ember',
    d: 'A jet of flame for {dmg}. Lights grease, webs and oil barrels.',
  },
  missile: {
    n: 'Magic Missile',
    t: 'enemy',
    range: 10,
    uses: 2,
    sp: 1,
    d: 'Bolts of 1d4+1 each that never miss. Any left over fly on to the nearest enemy.',
  },
  sleep: { n: 'Sleep', t: 'tile', range: 8, rad: 1.5, uses: 2, sp: 1, d: 'Living enemies in the area fall asleep. The undead do not.' },
  grease: { n: 'Grease', t: 'tile', range: 8, rad: 1.5, uses: 2, sp: 1, d: 'A slick floor that trips anyone who crosses it. It burns.' },
  web: { n: 'Web', t: 'tile', range: 8, rad: 1.5, uses: 1, sp: 1, d: 'Sticky strands hold anyone inside. Good for doorways. It burns.' },
  mirror: { n: 'Mirror Image', t: 'self', uses: 1, sp: 1, d: 'Three false images. Each one takes a hit instead.' },
  haste: {
    n: 'Haste',
    t: 'other',
    range: 8,
    uses: 1,
    sp: 1,
    d: 'One ally gets a whole extra turn, right now and again in the next round.',
  },
  bolt: {
    n: 'Lightning Bolt',
    t: 'line',
    range: 10,
    uses: 1,
    sp: 1,
    d: '{blast} damage to everybody in a straight line, your own people too.',
  },
  fireball: {
    n: 'Fireball',
    t: 'tile',
    range: 9,
    rad: 2.3,
    uses: 1,
    sp: 1,
    d: '{blast} damage to everybody in a wide circle, your own people too.',
  },
  ...MAGIC,
  // Paladin and ranger
  lay: { n: 'Lay on Hands', t: 'ally', range: 1.5, uses: 1, d: 'Heal yourself or somebody beside you for 2d6+6. It gets the fallen up.' },
  blade: { n: 'Hunting Blade', t: 'enemy', melee: 1, d: 'Strike an enemy beside you for {dmg}.' },
  mark: {
    n: "Hunter's Mark",
    t: 'enemy',
    range: 10,
    free: 1,
    cd: 3,
    d: 'Takes no action. The party has +10% to hit that enemy, and +2 damage.',
  },
  // Learned
  whirl: { n: 'Whirlwind', t: 'self', melee: 1, cd: 3, d: 'Strike every enemy beside you for {dmg}.' },
  pin: { n: 'Crippling Shot', t: 'enemy', range: 9, cd: 3, d: 'A shot or a throw for {dmg}. The enemy cannot walk for a while.' },
  volley: { n: 'Volley', t: 'tile', range: 9, rad: 1.5, cd: 4, d: 'Shoot or throw at every enemy in the area for {dmg}.' },
  smite: { n: 'Smite', t: 'enemy', range: 6, cd: 3, shot: 'smite', d: 'A great hammer of light comes down on an enemy for {dmg}.' },
  miracle: { n: 'Miracle', t: 'self', uses: 1, d: 'The whole party heals 15 hit points. The fallen get up.' },
  light: { n: 'Pillar of Light', t: 'tile', range: 8, rad: 1.5, uses: 1, d: '5d6 to every enemy in the area. Friends are spared.' },
  ...Feats.FEATS,
  // Everybody
  potion: {
    n: 'Healing Potion',
    t: 'ally',
    range: 1.5,
    d:
      'Heal yourself or someone beside you for ' +
      POTION_HEALS[0] +
      'd' +
      POTION_HEALS[1] +
      '+' +
      POTION_HEALS[2] +
      '. It gets the fallen up.',
  },
  ...BREWS,
  ...Object.fromEntries(
    BOTTLES.map(k => {
      const n = k === 'potion' ? 'Healing Potion' : BREWS[k].n;
      return [
        handing(k),
        {
          n: `Hand over ${/^[AEIOU]/.test(n) ? 'an' : 'a'} ${n}`,
          brief: 'Hand over',
          t: 'other',
          range: 1.5,
          free: 1,
          give: k,
          what: (k !== 'potion' && BREWS[k].brief) || n,
          d: 'Takes no action, once in a turn. Somebody beside you gets it and keeps it.',
        },
      ];
    }),
  ),
  ready: { n: 'Ready', t: 'self', d: 'Wait, and attack the first enemy that moves into reach.' },
  defend: { n: 'Defend', t: 'self', d: 'Raise your guard: enemies hit you 20% less often until your next turn. Also after moving.' },
  kick: { n: 'Kick the Barrel', t: 'kick', d: 'Roll a barrel away in a straight line. It bursts against whatever is in its way.' },
  seal: {
    n: 'Break the Seal',
    t: 'seal',
    d: 'Strike the bell. Three strikes break the seal: those who rose from it fall, and no more will rise.',
  },
  wick: { n: 'Light the Candle', t: 'wick', d: 'When all three burn, the fight is won. Fire lights them from afar.' },
};
// The weapons that people can choose. Each is an action with the name of the weapon, and the four above are among them.
for (const k of [...Object.keys(WEAPONS), 'knife']) {
  const W = armed(k);
  ABIL[k] ||= W.near
    ? { n: W.n, t: 'enemy', melee: 1, d: 'Strike an enemy {where} for {dmg}. {more}' }
    : {
        n: W.n,
        t: 'enemy',
        range: W.range,
        ...(W.cd ? { cd: W.cd } : {}),
        d: `${W.verb || (W.shot ? 'Throw' : 'Shoot')} for {dmg}. {more}`,
      };
}
const book = q => Object.keys(ABIL).filter(k => ABIL[k][q]);
export const SPELLBOOK = book('sp'),
  CANTRIPS = book('can'),
  PRAYERBOOK = book('pr');
/** The holy deeds that a cleric or a paladin learns, and Turn Undead, are prayers too. Lay on Hands is a touch, and needs no words. */
const HOLY = ['turn', 'smite', 'miracle', 'light'];
/** What has to be said aloud, and cannot be done in silence: 'spells', 'prayers', or ''. */
export const aloud = k => (ABIL[k]?.sp || ABIL[k]?.can ? 'spells' : ABIL[k]?.pr || HOLY.includes(k) ? 'prayers' : '');
/** The level at which somebody can first choose a spell or a prayer. */
export const opensAt = k => ABIL[k].lvl || 1;
/** What somebody can choose from now. */
export const openTo = (book, level) => book.filter(k => opensAt(k) <= level);
/** How often a spell can be cast when it has been chosen as often as it is in `L`. `extra` comes once, however often that is. */
export const castsOf = (L, k, extra = 0) => (ABIL[k].each ?? ABIL[k].uses) * Math.max(1, L.filter(q => q === k).length) + extra;
/** How often somebody can use a spell or a prayer between two rests: as often as it was chosen, and more with some finds and talents. `chosen` holds the spells and the prayers together. */
export const usesOf = (k, chosen, finds, tal) =>
  (ABIL[k].sp || ABIL[k].pr
    ? castsOf(
        chosen,
        k,
        finds.reduce((n, f) => n + (GEAR[f][ABIL[k].sp ? 'all' : 'pray'] || 0), 0),
      )
    : ABIL[k].uses) + [...finds.map(f => GEAR[f]), ...tal.map(t => TALENTS[t])].reduce((n, g) => n + (g.more?.[k] || 0), 0);
/** What a healing prayer gives back, as [dice, sides, more], in a fight and in the halls. Whatever improves one of the two prayers improves the other, or the later one would be the weaker for a cleric who has learned to heal. Lay on Hands has a talent of its own. */
export const cureOf = (k, plus, pray, tal) => {
  if (k === 'lay') return [2, 6, 6 + (tal?.includes('grace') ? 6 : 0) + (pray || 0)];
  const [n, s, p] = k === 'serious' ? [3, 8, 8] : [1, 8, 5];
  return [n, s, p + (plus || 0) + (pray || 0) + (tal?.includes('balm') ? 4 : 0)];
};
export const DEFAULT_SPELLS = ['missile', 'grease', 'web', 'fireball'];
/** What a click on an enemy does. While a crossbow is being loaded, or when there is nothing left to shoot, that is the weapon beside it. A mage under a spell of silence, who has no cantrip, uses the weapon too. */
export const basicOf = u => {
  const at = u.mute && aloud(u.bar?.[0]) ? 1 : 0,
    b = u.bar?.[at],
    n = u.bar?.[at + 1];
  return u.arms && (u.cd?.[b] || shotsOf(u, b) === 0) && (armed(n) || n === 'dagger') ? n : b;
};
/** What each class can do in a fight before it has learned anything. A mage's spells come after these. */
export const KIT = Object.fromEntries(Object.keys(CHOICE).map(c => [c, kitOf(c)]));
export { FOES };
/** The weapon that an action is done with, or undefined. Whoever has no `arms`, such as an enemy, has none. */
const weaponIn = (u, ab) =>
  u.arms && (ab === 'dagger' || ab === 'whirl' ? armed(u.arms.near) : ab === 'pin' || ab === 'volley' ? armed(u.arms.far) : armed(ab));
/** How many shots or throws are left for an action, or undefined if it needs none. A fight saved before version 3.40.0 does not count them. */
export const shotsOf = (u, ab) => (u.shots !== undefined && !Feats.endless(u) && weaponIn(u, ab)?.range ? u.shots : undefined);
/** The action that a weapon beside the first one strikes with. The daggers of a thief who leads with a bow have none by their own name. */
const strikeWith = k => (ABIL[k] ? k : 'dagger');
const isNear = ab => !!armed(ab)?.near;
export const reachOf = (u, ab) => (ab === 'whirl' ? 1 : weaponIn(u, ab)?.reach || 1);
export const rangeOf = (u, ab) => weaponIn(u, ab)?.range || ABIL[ab].range;
/** Whether an attack goes by Intelligence, also in the hand of somebody whose weapon does not: see `arc` in party.js. */
const byMind = ab => !!ABIL[ab]?.can || ab === 'orb';
/** Whether a Potion of Great Strength is in this blow. */
const mighty = (a, ab) => !!a.mighty && (ABIL[ab]?.melee || ab === 'whirl');
/** Harm of an action as [dice, sides, more]. `light` is a second dart, which nothing improves. */
export function diceOf(a, ab, t = null, light = false) {
  const b = light ? 0 : (byMind(ab) && a.arc ? a.arc.plus : a.plus || 0) + (t?.marked ? 2 : 0),
    W = weaponIn(a, ab);
  if (W) {
    // A crossbow is loaded with something smaller for shots that are not its own.
    const [n, s] = W.cd && ab !== a.arms.lead ? [1, 8] : W.dice,
      k = ab === 'dagger' || ab === 'whirl' ? a.arms.near : ab === 'pin' || ab === 'volley' ? a.arms.far : ab;
    return [
      n,
      s,
      (light ? 0 : skill(a.cls, a.arms, k)) + (W.dmg || 0) + (t?.bones ? W.bones || 0 : 0) + b + (mighty(a, ab) && !light ? 5 : 0),
    ];
  }
  return {
    sword: [1, 8, 4 + b],
    bash: [1, 4, 2 + b],
    bow: [1, 8, 2 + b],
    dagger: [1, 6, 3 + b],
    mace: [1, 8, 2 + b],
    ember: [1, 6, 2 + b],
    spark: [1, 4, 2 + b],
    rime: [1, 4, 1 + b],
    dazzle: [1, 4, b],
    orb: [...harmOf(a, 'orb'), 0],
    spirit: [1, 6, 2 + b],
    whirl: [1, 8, 4 + b],
    pin: [1, 8, 2 + b],
    volley: [1, 8, 2 + b],
    smite: [3, 6, 4 + b],
    blade: [1, 8, 3 + b],
  }[ab];
}
export const written = ([n, s, p]) => `${n}d${s}${p > 0 ? '+' + p : p < 0 ? p : ''}`;
/** The name of an action. Without a shield, a Shield Bash is only a shove. */
export const nameOf = (u, ab) =>
  ab === 'bash' && u.arms && (isA(u, 'mage', 'thief') || armed(u.arms.lead).both || armed(u.arms.lead).range) ? 'Shove' : ABIL[ab].n;
/** What a barrel is for, and which of these people could light it, the first by preference. Without this, it looks like something that is only in the way. */
export const aboutBarrel = L => {
  const u = L.find(h => !h.down && h.bar.includes('ember'));
  return `A kick rolls it away from whoever kicks it, until it bursts and leaves oil. Fire makes it explode.${u ? ` ${u.name} can light it with ${nameOf(u, 'ember')}.` : ''}`;
};
/** How many times its damage a Backstab does from hiding or against somebody who is flanked. */
const backstab = u => 2 + (u.triple ? 1 : 0) + (u.tal?.includes('triple') ? 1 : 0);
/** What somebody hidden can do without being seen, besides walking. An attack ends the hiding in `strike`, after it has counted for the blow. Everything else ends it at once: with nobody in sight the enemies stand still, and whoever could drink, cast or light candles unseen would do so in safety. */
const QUIET = ['hide', 'mark', 'ready', 'defend', 'dagger', 'pin', 'volley', 'bash', 'whirl', 'smite'];
/** The words for an action, as whoever is using it has learned it, with the harm that it does in their hands. */
export function about(u, ab) {
  const own = (u.tal || [])
      .filter(t => t !== 'blades' || !armed(ab)?.both)
      .map(t => TALENTS[t].says)
      .filter(Boolean),
    W = weaponIn(u, ab),
    D = ABIL[ab].d.includes('{dmg}') || own.length ? diceOf(u, ab) : null;
  // What a talent says about the Long Sword or the Hunting Blade is true for every weapon that strikes.
  const d = own.map(q => q[ab] || (isNear(ab) && (q.sword || q.blade))).find(Boolean) || ABIL[ab].d;
  const more = W?.s ? W.s.replace('{less}', () => written(diceOf(u, ab, null, true))) : '';
  return d
    .replaceAll('{name}', u.name)
    .replaceAll('{blast}', harmOf(u, ab).join('d'))
    .replaceAll('{where}', reachOf(u, ab) > 2 ? 'within 3 squares' : reachOf(u, ab) > 1 ? 'within two squares' : 'beside you')
    .replaceAll('{more}', more)
    .replaceAll('{times}', ['Double', 'Triple', 'Four times'][backstab(u) - 2])
    .replaceAll('{dmg}', D ? written(D) : '')
    .trim();
}
/** What each spell does, for the screens where there is time to read: written for somebody who has never played, so every die is also given as a range. Three lines of 416 pixels at most. */
const SPELL_TEXT = {
  ...MAGIC_TEXT,
  missile: u =>
    `${['Three', 'Four', 'Five', 'Six', 'Seven'][boltsOf(u) - 3]} glowing darts fly at one enemy and never miss. Each does 2 to 5 damage (1d4+1). If the enemy falls, the darts that are left hit the nearest one.`,
  sleep: (u, has) =>
    `Every living enemy in an area three squares wide falls asleep for ${has('extend') ? 6 : 3} turns. Attacks on a sleeper always hit, but damage wakes it. The undead, such as skeletons and ghouls, never sleep.`,
  grease: (u, has) =>
    `Makes the floor slippery for ${has('extend') ? 10 : 5} rounds, three squares wide. Whoever steps on it may fall, and is then slower and easier to hit. Your own people can slip too. Fire sets it alight.`,
  web: (u, has) =>
    `Sticky webs fill an area three squares wide for ${has('extend') ? 10 : 5} rounds. Everybody in it, your own people too, is stuck and easier to hit until they break free. Good for blocking a doorway. Fire sets it alight.`,
  mirror: u => `Three copies of ${u.name} appear. When an enemy would hit ${u.name}, one copy vanishes instead, and no damage is done.`,
  haste: u => `One companion can move and act a second time in this round, and again in the next. ${u.name} cannot cast it on themselves.`,
  bolt: (u, has) =>
    `Lightning flies up to 10 squares in a straight line. ${burnt(has, harmOf(u, 'bolt')[0])} It also lights grease and webs, and makes oil barrels explode.`,
  fireball: (u, has) =>
    `An explosion five squares wide, up to 9 squares away. ${burnt(has, harmOf(u, 'fireball')[0])} It also lights grease and webs, and makes oil barrels explode.`,
};
const burnt = (has, n) =>
  has('sculpt')
    ? `Every enemy it touches takes ${n} to ${n * 6} damage (${n}d6), or half of that if they resist. Your own people are not harmed.`
    : `Everybody it touches, your own people too, takes ${n} to ${n * 6} damage (${n}d6), or half of that if they resist.`;
/** Spells grow with the level of whoever casts them. A fight saved before version 4.20.0 has no level in it, and keeps the numbers of that time. */
export const blastDice = u => [5, 4, 4, 4, 5, 5, 6, 7, 7][u.lv || 0] || 7,
  boltsOf = u => 3 + (u.lv >= 4 ? 1 : 0) + (u.lv >= 7 ? 1 : 0) + (u.tal?.includes('bolts') ? 2 : 0);
/** The dice of a spell that does harm, as [number, sides]. Whoever has Stronger Spells rolls one more. */
export const harmOf = (u, k) => {
  const [n, s] = { orb: [3, 6], acid: [2, 6] }[k] || ABIL[k].dice || [blastDice(u), 6];
  return [n + (ABIL[k].sp && u.tal?.includes('bolts') ? 1 : 0), s];
};
export const explain = (u, k) => SPELL_TEXT[k](u, t => !!u.tal?.includes(t));
const PACKS = [
  ['skel', 'skel', 'skel', 'archer', 'guard', 'ghoul'],
  ['skel', 'skel', 'archer', 'sworn', 'sworn', 'guard'],
  ['ghoul', 'ghoul', 'archer', 'archer', 'sworn', 'sworn'],
  ['skel', 'skel', 'skel', 'skel', 'archer', 'archer', 'sworn'],
  ['sworn', 'sworn', 'sworn', 'archer', 'guard', 'skel'],
];
/** Finds. One with a `slot` is worked into whatever weapon its owner carries, so its name must not say what shape it has. `pal` recolours their picture so that it can be seen. */
export const GEAR = {
  sword2: {
    n: 'The Old Guard +2',
    cls: ['fighter', 'paladin'],
    d: '+10% to hit and +2 damage.',
    hit: 2,
    dmg: 2,
    pal: { c: '58c8f8', w: 'f6ffff' },
    slot: 'arm',
    arm: 'sword',
  },
  cinder: {
    n: 'Cinderlight +1',
    cls: ['fighter', 'paladin'],
    d: '+5% to hit, +1 damage and 1d6 fire. It lights what burns.',
    hit: 1,
    dmg: 1,
    fire: 1,
    price: 170,
    pal: { c: 'ff8a28', w: 'fff0a0' },
    slot: 'arm',
    arm: 'broad',
  },
  plate: {
    n: "The Reeve's Plate +2",
    cls: ['fighter', 'paladin', 'cleric'],
    d: 'Enemies hit 10% less often.',
    ac: 2,
    pal: { m: 'ffe9a8', n: 'd8a84c', M: '8a5a28' },
  },
  hedge: {
    n: 'Hedge Watch +2',
    cls: ['thief', 'ranger'],
    d: '+10% to hit and +2 damage with every attack.',
    hit: 2,
    dmg: 2,
    pal: { m: '9cf07a' },
    slot: 'arm',
    arm: 'bow',
  },
  widow: {
    n: "The Widow's Answer +2",
    cls: ['thief'],
    d: '+5% to hit. Backstab triples instead of doubling.',
    hit: 1,
    triple: 1,
    pal: { m: 'f07ad8' },
    slot: 'arm',
    arm: 'dirk',
  },
  boots: {
    n: 'Boots of Striding',
    cls: ['thief', 'ranger', 'mage'],
    d: 'Moves two squares further.',
    mv: 2,
    pal: { l: 'e0a040', L: 'c07828' },
    at: 'feet',
  },
  vespers: {
    n: 'Vespers +2',
    cls: ['cleric'],
    d: '+10% to hit, +2 damage, and Turn Undead twice.',
    hit: 2,
    dmg: 2,
    more: { turn: 1 },
    pal: { n: 'ffd860', m: 'fff4c0', M: 'c08830' },
    slot: 'arm',
    arm: 'mace',
  },
  pilgrim: {
    n: "Pilgrim's Rest",
    cls: ['cleric', 'paladin', 'ranger'],
    d: 'Heals 3 hit points every round.',
    regen: 3,
    pal: { y: '6ad4a0', Y: '2f8a68' },
    at: 'neck',
  },
  reader: {
    n: 'The Grey Reader',
    cls: ['mage'],
    d: 'Every spell can be cast one more time.',
    all: 1,
    price: 180,
    pal: { l: 'b8d0ff' },
    slot: 'arm',
    arm: 'staff',
  },
  cloak: {
    n: 'Cloak of Protection +2',
    cls: ['mage', 'thief', 'ranger'],
    d: 'Enemies hit 10% less often.',
    ac: 2,
    pic: 'find_cloak',
    pal: { b: 'a848b8', B: '5c2478' },
  },
  oath: {
    n: 'The Second Oath +1',
    cls: ['paladin'],
    d: '+5% to hit, +1 damage, and Lay on Hands one more time.',
    hit: 1,
    dmg: 1,
    more: { lay: 1 },
    pal: { c: 'fff0a0', w: 'ffffff' },
    slot: 'arm',
    arm: 'sword',
  },
  gravemark: {
    n: 'Gravemark +3',
    cls: ['fighter', 'paladin'],
    d: '+15% to hit and +3 damage.',
    hit: 3,
    dmg: 3,
    pal: { c: 'c080ff', w: 'f0e0ff' },
    slot: 'arm',
    arm: 'bastard',
  },
  rain: {
    n: 'First Rain +2',
    cls: ['ranger'],
    d: '+10% to hit and +2 damage with every attack.',
    hit: 2,
    dmg: 2,
    pal: { l: '6ad4e8' },
    slot: 'arm',
    arm: 'longbow',
  },
  needle: {
    n: 'The Last Candle +2',
    cls: ['thief'],
    d: '+10% to hit, +2 damage and 1d6 fire. Lights what burns.',
    hit: 2,
    dmg: 2,
    fire: 1,
    pal: { m: 'ff9a4a' },
    slot: 'arm',
    arm: 'short',
  },
  bellhammer: {
    n: "The Sexton's Due +3",
    cls: ['cleric'],
    d: '+15% to hit and +3 damage.',
    hit: 3,
    dmg: 3,
    pal: { n: '9ad0ff', m: 'e8f8ff' },
    slot: 'arm',
    arm: 'hammer',
  },
  ashstaff: {
    n: 'Cold Ash +2',
    cls: ['mage'],
    d: '+10% to hit, +2 damage, and spells are 10% harder to resist.',
    hit: 2,
    dmg: 2,
    pow: 2,
    pal: { l: 'e87a3a' },
    slot: 'arm',
    arm: 'staff',
  },
  shadow: {
    n: 'Coat of Nine Pockets +2',
    cls: ['thief', 'ranger'],
    d: 'Enemies hit 10% less often.',
    ac: 2,
    pic: 'find_coat',
    pal: { l: '4a4a6a', L: '2c2c44' },
  },
  chain: {
    n: "The Bellringer's Mail +2",
    cls: ['cleric', 'fighter', 'paladin', 'ranger'],
    d: 'Enemies hit 10% less often.',
    ac: 2,
    pic: 'find_mail',
    pal: { M: '3a6a8a' },
  },
  slippers: {
    n: 'Quiet Slippers',
    cls: ['mage', 'cleric', 'thief'],
    d: 'Moves one square further, and enemies hit 5% less often.',
    mv: 1,
    ac: 1,
    pic: 'find_slippers',
    pal: {},
    at: 'feet',
  },
  ring: {
    n: 'Ring of the Drowned',
    cls: ['fighter', 'paladin', 'ranger', 'cleric', 'thief', 'mage'],
    d: 'Heals 2 hit points every round.',
    regen: 2,
    pal: {},
    at: 'ring',
  },
  gauntlets: {
    n: 'Gauntlets of the Quarry',
    cls: ['fighter', 'paladin', 'cleric'],
    d: '+3 damage with every blow.',
    dmg: 3,
    pal: {},
    at: 'hands',
  },
  lantern: {
    n: 'Lantern of Small Hours',
    cls: ['mage', 'cleric'],
    d: 'Every spell and prayer can be used one more time.',
    all: 1,
    pray: 1,
    more: { turn: 1 },
    pal: {},
    at: 'offhand',
    pic: 'worn_carried',
  },
  helm: {
    n: "The Gatekeeper's Helm +1",
    cls: ['fighter', 'paladin', 'cleric'],
    d: 'Enemies hit 5% less often.',
    ac: 1,
    pal: {},
    at: 'head',
  },
  hood: {
    n: 'Hood of Listening',
    cls: ['thief', 'ranger'],
    d: '+5% to hit with every attack.',
    hit: 1,
    pic: 'find_hood',
    pal: {},
    at: 'head',
  },
  circlet: {
    n: 'Circlet of the Choir',
    cls: ['mage'],
    d: 'Spells are 10% harder to resist.',
    pow: 2,
    price: 75,
    pic: 'find_circlet',
    pal: {},
    at: 'head',
  },
  greaves: {
    n: 'Greaves of the Bridge +1',
    cls: ['fighter', 'paladin', 'cleric'],
    d: 'Enemies hit 5% less often.',
    ac: 1,
    pal: {},
    at: 'legs',
  },
  breeches: {
    n: "The Courier's Breeches",
    cls: ['thief', 'ranger', 'mage'],
    d: 'Moves one square further.',
    mv: 1,
    pic: 'find_breeches',
    pal: {},
    at: 'legs',
  },
  // `hand` needs a hand that the weapon leaves free.
  lowgate: {
    n: 'Shield of the Low Gate +2',
    cls: ['fighter', 'paladin', 'cleric'],
    d: 'Enemies hit 10% less often. Needs a weapon for one hand.',
    ac: 2,
    hand: 1,
    pal: {},
    at: 'offhand',
  },
  parry: {
    n: 'The Left-Hand Knife +1',
    cls: ['thief', 'ranger'],
    d: 'Turns blows aside: enemies hit 5% less often. Needs a weapon for one hand.',
    ac: 1,
    hand: 1,
    pal: {},
    at: 'offhand',
    pic: 'dirk',
  },
  steady: {
    n: 'Ring of the Steady Hand',
    cls: ['fighter', 'paladin', 'ranger', 'cleric', 'thief', 'mage'],
    d: '+5% to hit with every attack.',
    hit: 1,
    pal: {},
    at: 'ring',
  },
  warding: {
    n: 'Ring of the Ninth Hour +1',
    cls: ['fighter', 'paladin', 'ranger', 'cleric', 'thief', 'mage'],
    d: 'Enemies hit 5% less often.',
    ac: 1,
    pal: {},
    at: 'ring',
  },
  ...LATE_GEAR,
  ...ROLLED,
};
/** The number in the name of a find, or 0. */
export const numberOf = k => +(GEAR[k].n.match(/\+(\d)$/)?.[1] || 0);
/** What a find is, for somebody who has only its name to go by. Slippers turn blows aside a little, but nobody would call them armour. */
export const sortOf = k => {
  const p = placeOf(k);
  if (p === 'weapon') return `Magic ${WEAPONS[GEAR[k].arm].n}`;
  if (p === 'offhand') return { parry: 'Magic knife', lantern: 'Magic lantern' }[k] || 'Magic shield';
  return {
    head: 'Magic headgear',
    armour: 'Magic armour',
    hands: 'Magic gloves',
    legs: 'Magic leggings',
    feet: 'Magic shoes',
    ring: 'Magic ring',
    neck: 'Magic necklace',
  }[p];
};
/** Where a find is worn. `roomIn` is how many somebody can have in a place: a ring on each hand, and one of everything else. */
export const PLACES = ['head', 'armour', 'hands', 'legs', 'feet', 'weapon', 'offhand', 'ring', 'neck'],
  roomIn = p => (p === 'ring' ? 2 : 1),
  placeOf = k => (GEAR[k].slot ? 'weapon' : GEAR[k].at || 'armour');
/** The picture of a find, by its name in icons.js. */
export const picOf = k => {
  const p = placeOf(k);
  return GEAR[k].pic || (p === 'weapon' ? GEAR[k].arm : p === 'offhand' ? 'wall' : 'worn_' + p);
};
/** The picture of what somebody wears on their body when it is no find, by its name. */
export const suitOf = n => (/robe/i.test(n) ? 'worn_robe' : /leather/i.test(n) ? 'worn_leather' : 'worn_armour');
/** `grow` multiplies the hit points: more on deep levels, fewer against a small party. */
export const foeHp = (k, depth, grow = 1) => Math.max(1, Math.round((FOES[k].hp + 2 + depth) * grow));
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const inside = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH;
const N8 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

/**
 * Whether rooms have platforms and steps. They are switched off because they made fights harder to read. The rules, the drawing and the walk still
 * understand heights, so `true` brings them back to every room that is made from then on.
 */
export const RAISED = false;
/** Takes the heights out of something saved before version 3.39.0: the floor of a room, or a fight. */
export const flatten = o => {
  if (!RAISED && o?.h) o.h = o.h.map(r => r.map(() => 0));
};

/** What an attack with this chance needs on a twenty-sided die. Every bonus is a step of 5%, so nothing is lost by it. */
export const needOf = p => 21 - Math.round(p / 5);

/**
 * The five saving throws of the classic rules. `sv` is the average of somebody, and a class is better at some of them and worse at others, by this many in a hundred.
 * Enemies have the same chance for all five. Of two classes, the better one counts.
 */
export const SAVES = {
  death: { n: 'Paralysis', d: 'the touch of a ghoul' },
  rod: { n: 'Wands', d: 'rays of frost' },
  stone: { n: 'Turning to stone', d: 'a cold grip that stiffens' },
  breath: { n: 'Blasts', d: 'explosions and slippery floors' },
  spell: { n: 'Spells', d: 'Fireball, Lightning Bolt and other magic' },
};
const KNACK = {
  fighter: { death: 10, rod: 0, stone: 5, breath: -5, spell: -5 },
  cleric: { death: 15, rod: 0, stone: 5, breath: -10, spell: -5 },
  thief: { death: 5, rod: 0, stone: 10, breath: 0, spell: -5 },
  mage: { death: -5, rod: 10, stone: 0, breath: -10, spell: 5 },
};
KNACK.paladin = KNACK.ranger = KNACK.fighter;
/** The chance in a hundred of somebody with the average `sv` to save against one kind of danger. */
export const saveOf = (sv, cls, kind) => (cls ? Math.max(5, Math.min(95, sv + Math.max(...partsOf(cls).map(c => KNACK[c][kind])))) : sv);

/** Whether a thing reaches up to the ceiling: a pillar, or the wall of a crooked room. */
/** What enemies cannot do in silence: a song, putting others together again, and calling more of the dead. See the traits in foes.js. */
const UNHEARD = { sing: 0, knit: 0, call: '', rally: 0 };
/** What `hurl` does. */
const HURLED = ['hands', 'cone', 'ice', 'flames', 'acid', 'fireball', 'bolt', 'web', 'grease'];
const tallAt = p => p === 'pillar' || p === 'wall';
export class Fight {
  /** `goal` is what has to be done here: see goals.js. `party`, `blessed` and `casts` are for `enter`. `potions` and `brews` are for the first of the party, where nobody has any `goods`. */
  constructor(o = {}) {
    const { seed = 1, depth = 0, pack = null, goal = 'seal', room = null, risen = 'skel', grow = 1, fierce = 0, edge = null, kit = 0 } = o;
    this.fierce = fierce ? 1 : 0;
    if (edge) this.edge = edge;
    if (kit) this.kit = kit;
    Object.assign(this, {
      seed,
      s: seed >>> 0,
      depth,
      goal,
      events: [],
      units: [],
      surf: {},
      round: 1,
      over: null,
      seal: NEED[goal] || 3,
      toll: goal === 'slay' ? 0 : 2,
      doom: null,
      next: 1,
      side: 'hero',
    });
    this.pack = [...(pack || PACKS[Math.floor(this.r() * PACKS.length)])];
    if (!pack) for (let i = 0; i < depth; i++) this.pack.push(['skel', 'sworn', 'archer', 'ghoul', 'guard'][Math.floor(this.r() * 5)]);
    this.pack = this.pack.slice(0, 11);
    this.risen = risen;
    this.grow = grow;
    if (room) {
      Object.assign(
        this,
        structuredClone({ h: room.h, props: room.props, bell: room.bell, home: room.home, lairs: room.lairs, door: room.door }),
      );
      this.pack.length = Math.min(this.pack.length, this.lairs.length);
    } else for (let k = 0; k < 400; k++) if (this.lay()) break;
    this.enter(o);
    this.hand(o.potions, o.brews);
    this.pack.forEach((k, i) => {
      const [x, y] = this.lairs[i];
      this.foe(k, x, y, i);
    });
  }
  /** Gives the first of the party what belonged to all of them in older fights. */
  hand(potion, brews) {
    const G = goodsIn({ ...brews, potion }, BOTTLES),
      u = this.heroes.find(h => h.kind === 'm1') || this.heroes[0];
    if (u && Object.keys(G).length && !this.heroes.some(h => h.goods)) u.goods = G;
  }
  /** How many healing potions everybody has together, and how many of the other kinds. */
  get potions() {
    return allOf(this.heroes).potion || 0;
  }
  get brews() {
    const G = allOf(this.heroes);
    delete G.potion;
    return G;
  }
  /** Puts the party where it comes in. `blessed` begins the fight with Bless, and `casts` gives everybody that many more of each spell. */
  enter({ party, blessed = 0, casts = 0 }) {
    party.forEach((m, i) => {
      // The places are counted from the door. Whoever is first in line has gone in first, and stands furthest into the room.
      const [x, y] = this.home[party.length - 1 - i],
        u = this.put(m.kind, 'hero', x, y, {
          ...structuredClone(m),
          blessed: blessed ? (party.some(q => q.tal.includes('ward')) ? 5 : 3) : 0,
        });
      this.arm(u, casts);
      Feats.ready(u);
    });
  }
  /** Fills the bar of somebody from a party: `kit`, spells, what has been learned, and what everybody has. What was `spent` since the last rest is missing, and `casts` comes on top for this fight only. `had` is what the fight began with, so that saga.js can tell what it took. */
  arm(u, casts) {
    const own = [...new Set(u.spells)],
      G = u.finds.map(g => GEAR[g]),
      T = u.tal.map(t => TALENTS[t]),
      sum = k => G.reduce((n, g) => n + (g[k] || 0), 0);
    Object.assign(u, { fire: sum('fire'), triple: sum('triple'), regen: sum('regen'), uses: {}, cd: {} });
    if (isPair(u.cls)) {
      // Two rows: the first class with what it has learned, and then the second with the spells and what everybody has. `top` is how many are in the first.
      const [A, B] = halvesOf(u.cls, u.arms.lead, u),
        learned = c =>
          u.tal
            .filter(t => TREE[c].flat().includes(t))
            .map(t => TALENTS[t].ab)
            .filter(Boolean),
        [a, b] = partsOf(u.cls);
      const top = [...A, ...learned(a)],
        low = [...B, ...own, ...learned(b), ...Feats.actsOf(u.finds), 'potion', 'ready', 'defend'];
      // A row holds eight. Whatever is too much for the second goes to the end of the first.
      while (low.length > 8) top.push(low.shift());
      u.top = top.length;
      u.bar = [...top, ...low];
    } else u.bar = [...u.kit, ...own, ...T.map(t => t.ab).filter(Boolean), ...Feats.actsOf(u.finds), 'potion', 'ready', 'defend'];
    for (const a of u.bar)
      if (ABIL[a].uses)
        u.uses[a] =
          Math.max(0, usesOf(a, [...u.spells, ...(u.prayers || [])], u.finds, u.tal) - (u.spent?.[a] || 0)) + (ABIL[a].sp ? casts : 0);
    u.had = { ...u.uses };
    this.fresh(u);
  }
  /** A saved fight, as it was. */
  static from(o) {
    const { potions, brews, ...rest } = o,
      F = Object.assign(Object.create(Fight.prototype), structuredClone(rest), { events: [] });
    // Before version 4.143.0 nobody had bottles of their own.
    F.hand(potions, brews);
    // Before version 4.15.0 nobody could defend themselves.
    for (const u of F.units) if (u.side === 'hero' && !u.bar.includes('defend')) u.bar.push('defend');
    return F;
  }
  toJSON() {
    return { ...this, events: undefined };
  }
  put(kind, side, x, y, o) {
    const u = { id: this.next++, kind, side, x, y, dead: false, down: false, ...o };
    this.units.push(u);
    return u;
  }
  /** `edge` is what the setting "Enemies" adds: see danger.js. A fight saved before version 4.32.0 has none. */
  foe(kind, x, y, i = 0) {
    const F = FOES[kind],
      E = (F.boss ? this.edge?.boss : this.edge) || {},
      hp = foeHp(kind, this.depth, this.grow * (E.hp || 1)),
      [n, s, p] = F.dmg;
    if (kind === 'copy') {
      // One for each of the party.
      const L = this.heroes,
        h = L[i % L.length],
        full = Mirror.copyHp(h.max, this.grow);
      const u = this.put(kind, 'foe', x, y, { ...F, ...Mirror.copyOf(h), hp: full, max: full, left: 0 });
      Object.assign(u, Mirror.wielding(u, u.way));
      return u;
    }
    return this.put(kind, 'foe', x, y, {
      ...F,
      ...(this.hush && UNHEARD),
      ...(this.kit && OTHER[kind] && { doom: OTHER[kind].doom }),
      dmg: [n, s, p + (E.dmg || 0)],
      hp,
      max: hp,
      ...(F.mend < 1 && { mend: Math.round(F.mend * hp) }),
      hit: 1 + (this.fierce ? this.depth : Math.floor(this.depth / 2)) + (E.hit || 0),
      left: 0,
    });
  }
  /** A spell of silence lies on the room: neither side can say a spell or a prayer, and no song or handbell of an enemy is heard. Whatever was cast before the fight stays. */
  silence() {
    this.hush = 1;
    for (const u of this.units) Object.assign(u, u.side === 'hero' ? { mute: 1 } : UNHEARD);
    return this;
  }
  knows(u, t) {
    return !!u.tal?.includes(t);
  }
  /** Whether fire obeys the party, which takes somebody who is still standing. */
  get tamed() {
    return this.up.some(u => this.knows(u, 'inferno'));
  }
  /** Whether anybody has learned it, standing or not. */
  party(t) {
    return this.units.some(u => u.tal?.includes(t));
  }
  fresh(u) {
    u.left = u.mv;
    u.acted = false;
    u.passed = false;
    u.only = '';
    if (u.handed) u.handed = 0;
    if (u.numb) u.numb = 0;
  }
  // ---- dice ----
  r() {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    const s = this.s;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** The chance that `t` saves against something `by` does. A better staff makes that harder, and so does a Prayer for every enemy. */
  save(t, by, kind = 'spell') {
    return Math.max(5, saveOf(t.sv, t.cls, kind) - 5 * (by?.pow || 0) - (t.side === 'foe' && this.prayed ? 10 : 0));
  }
  /**
   * Everybody in `L` rolls a saving throw at the same time. Returns the set of those who saved. `chance` is asked for each of them. The dice go to the screen as one
   * event, because one after the other would hold up every Fireball. A success is a high number, and the same series of chance saves as before there was a die.
   */
  saves(L, kind, chance = q => this.save(q, null, kind)) {
    const R = L.map(q => {
      const need = needOf(chance(q)),
        n = this.d20();
      return { t: q.id, n, need, ok: n >= need };
    });
    if (R.length) this.emit('saves', { kind, L: R });
    return new Set(R.filter(q => q.ok).map(q => q.t));
  }
  int(n) {
    return Math.floor(this.r() * n);
  }
  roll(n, s, b = 0) {
    let t = b;
    for (let i = 0; i < n; i++) t += 1 + this.int(s);
    return t;
  }
  pct(p) {
    return this.r() * 100 < p;
  }
  /** The die of an attack. High is good, and the same series of numbers hits and misses as before it was a die, so that fights from older games go on as they would have. */
  d20() {
    return 20 - this.int(20);
  }
  /**
   * Who moves first: a six-sided die for each side. The quickest of the party adds what Dexterity gives, and a tie goes to the party. Enemies who win move once before the
   * first round. With `sure` nobody rolls, because the enemies were taken by surprise.
   */
  begin(quick = 0, sure = false, late = false) {
    this.band = this.foes.length;
    const set = sure || late,
      we = set ? 0 : 1 + this.int(6),
      they = set ? 0 : 1 + this.int(6),
      first = sure || (!late && we + quick >= they);
    this.emit('first', { we, they, quick, first, sure: set });
    if (first) return this;
    this.side = 'foe';
    this.emit('turn', { t: null });
    for (const f of [...this.foes]) {
      if (this.over) return this;
      if (!f.dead) this.foeTurn(f);
    }
    if (this.over) return this;
    this.side = 'hero';
    for (const u of this.up) {
      if (u.held) {
        u.left = 0;
        u.acted = true;
      }
      if (u.prone || u.chill) {
        if (!u.prone) u.numb = Math.floor(u.left / 2);
        u.prone = u.chill = 0;
        u.left = Math.ceil(u.left / 2);
      }
    }
    this.emit('turn', { t: null });
    this.emit('banner', { s: 'Your turn', c: 'good' });
    return this;
  }
  // ---- the room ----
  /** One attempt at a room. Returns false if somebody would be shut in. */
  lay() {
    const pick = a => a[this.int(a.length)],
      W = 3 + this.int(2),
      v = this.int(3),
      D = (this.dais = v === 0 ? [GW - W, 0, GW - 1, 2] : v === 1 ? [0, 0, W - 1, 2] : [0, GH - W, 2, GH - 1]);
    this.h = Array.from({ length: GH }, (_, y) =>
      Array.from({ length: GW }, (_, x) => (x >= D[0] && x <= D[2] && RAISED && y >= D[1] && y <= D[3] ? 16 : 0)),
    );
    this.props = {};
    this.surf = {};
    const cx = [D[0] - 1, D[2] + 1].filter(x => x >= 0 && x < GW),
      cy = [D[1] - 1, D[3] + 1].filter(y => y >= 0 && y < GH),
      steps = [
        [pick(cx), D[1] + this.int(D[3] - D[1] + 1)],
        [D[0] + this.int(D[2] - D[0] + 1), pick(cy)],
      ];
    if (RAISED) for (const [x, y] of steps) this.h[y][x] = 8;
    const corner = v === 0 ? [0, GH - 1] : v === 1 ? [GW - 1, GH - 1] : [GW - 1, 0],
      used = new Set(RAISED ? steps.map(String) : []),
      near = (x, y) => Math.hypot(x - corner[0], y - corner[1]);
    // The bell stands in the middle of the platform, or where it would be.
    const bell = (this.bell = { x: (D[0] + D[2]) >> 1, y: (D[1] + D[3]) >> 1 });
    this.props[[bell.x, bell.y]] = STAND[this.goal];
    const doors = [];
    for (let y = 1; y < GH - 1; y++) if (!this.h[y][0] && near(0, y) > 4) doors.push([0, y]);
    for (let x = 1; x < GW - 1; x++) if (!this.h[0][x] && near(x, 0) > 4) doors.push([x, 0]);
    if (!doors.length) return false;
    this.door = pick(doors);
    used.add(String(this.door));
    const free = (x, y, pad) =>
      inside(x, y) &&
      !this.h[y][x] &&
      !this.props[[x, y]] &&
      !used.has([x, y].join()) &&
      near(x, y) > 1.6 &&
      (!pad || !N8.some(([a, b]) => this.props[[x + a, y + b]] && !['bell', 'chest'].includes(this.props[[x + a, y + b]])));
    const scatter = (n, f) => {
      for (let t = 0; n && t < 200; t++) if (f(this.int(GW), this.int(GH))) n--;
    };
    scatter(2 + this.int(2), (x, y) => free(x, y, 1) && (this.props[[x, y]] = 'pillar'));
    scatter(2 + this.int(2), (x, y) => {
      const [a, b] = this.int(2) ? [1, 0] : [0, 1];
      if (!free(x, y, 1) || !free(x + a, y + b, 1)) return false;
      this.props[[x, y]] = a ? 'tombx' : 'tomby';
      this.props[[x + a, y + b]] = 'tomb2';
      return true;
    });
    scatter(2 + this.int(2), (x, y) => near(x, y) > 3 && free(x, y) && (this.props[[x, y]] = 'barrel'));
    const open = [];
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (!this.props[[x, y]]) open.push([x, y]);
    const seen = new Set([open[0].join()]),
      q = [open[0]];
    while (q.length) {
      const [x, y] = q.pop();
      for (const [a, b] of N8.slice(0, 4)) {
        const k = [x + a, y + b];
        if (inside(...k) && !this.props[k] && !seen.has(k.join()) && Math.abs(this.h[k[1]][k[0]] - this.h[y][x]) <= 8) {
          seen.add(k.join());
          q.push(k);
        }
      }
    }
    if (seen.size !== open.length) return false;
    this.home = [];
    for (const p of open.filter(([x, y]) => !this.h[y][x]).sort((a, b) => near(...a) - near(...b)))
      if (this.home.length < 4 && this.home.every(q => cheb({ x: p[0], y: p[1] }, { x: q[0], y: q[1] }) > 1)) this.home.push(p);
    if (this.home.length < 4) return false;
    const homes = this.home.map(String);
    if (this.home.some(p => near(...p) > 4.5)) return false;
    // Bowmen take the high ground, if there is any. The rest wait across the middle of the room.
    const lairs = open.filter(([x, y]) => near(x, y) > 5.2 && !homes.includes([x, y].join()) && [x, y].join() !== this.door.join()),
      mix = lairs
        .map(p => [this.r(), p])
        .sort((a, b) => a[0] - b[0])
        .map(p => p[1]);
    if (mix.length < this.pack.length) return false;
    this.lairs = this.pack.map(k => {
      const i = k === 'archer' ? mix.findIndex(([x, y]) => this.h[y][x] === 16) : mix.findIndex(([x, y]) => this.h[y][x] < 16);
      return mix.splice(i < 0 ? 0 : i, 1)[0];
    });
    return true;
  }
  high(u) {
    return this.h[u.y][u.x];
  }
  at(x, y) {
    return this.units.find(u => u.x === x && u.y === y && !u.dead);
  }
  unit(id) {
    return this.units.find(u => u.id === id);
  }
  get heroes() {
    return this.units.filter(u => u.side === 'hero');
  }
  get up() {
    return this.heroes.filter(u => !u.down);
  }
  get foes() {
    return this.units.filter(u => u.side === 'foe' && !u.dead);
  }
  between(a, b) {
    const n = Math.ceil(far(a, b) * 4),
      out = [];
    let last = '';
    for (let i = 1; i < n; i++) {
      const x = Math.round(a.x + ((b.x - a.x) * i) / n),
        y = Math.round(a.y + ((b.y - a.y) * i) / n),
        k = x + ',' + y;
      if (k !== last && !(x === a.x && y === a.y) && !(x === b.x && y === b.y)) out.push([x, y]);
      last = k;
    }
    return out;
  }
  /** Whoever stands beside a pillar can lean round it, so only pillars further along the line block sight. */
  sees(a, b) {
    return !this.between(a, b).some(([x, y]) => tallAt(this.props[[x, y]]) && cheb({ x, y }, a) > 1 && cheb({ x, y }, b) > 1);
  }
  /** Cover of someone at `t` against `a`: 0, 1 for half and 2 for full. */
  cover(t, a) {
    if (cheb(t, a) <= 1) return 0;
    const dx = a.x - t.x,
      dy = a.y - t.y,
      L = [];
    if (Math.abs(dx) * 2 > Math.abs(dy)) L.push([Math.sign(dx), 0]);
    if (Math.abs(dy) * 2 > Math.abs(dx)) L.push([0, Math.sign(dy)]);
    const above = this.h[a.y][a.x] - this.h[t.y][t.x] >= 16;
    let c = 0;
    for (const [i, j] of L) {
      const p = this.props[[t.x + i, t.y + j]];
      if (tallAt(p)) c = 2;
      else if (p && !above) c = Math.max(c, 1);
    }
    return c;
  }
  shelter(x, y) {
    return Math.max(
      0,
      ...N8.slice(0, 4).map(([a, b]) => {
        const p = this.props[[x + a, y + b]];
        return p === 'pillar' ? 2 : p && p !== 'wall' ? 1 : 0;
      }),
    );
  }
  // ---- walking ----
  reach(u, budget = u.left, ghost = false) {
    if (u.leap && !ghost && budget > 0) {
      const D = {};
      for (const [x, y] of this.area(u, 5.3))
        if (!this.props[[x, y]] && (!this.at(x, y) || this.at(x, y) === u)) D[[x, y]] = far(u, { x, y });
      return { D, prev: {}, ok: (x, y) => D[[x, y]] !== undefined, path: (x, y) => (x === u.x && y === u.y ? [] : [[x, y]]) };
    }
    const D = { [[u.x, u.y]]: 0 },
      prev = {},
      todo = [[0, u.x, u.y]];
    while (todo.length) {
      let m = 0;
      for (let i = 1; i < todo.length; i++) if (todo[i][0] < todo[m][0]) m = i;
      const [d, x, y] = todo.splice(m, 1)[0];
      if (d > D[[x, y]]) continue;
      for (const [a, b] of N8) {
        const X = x + a,
          Y = y + b;
        if (!this.canStep(x, y, X, Y)) continue;
        const o = this.at(X, Y);
        if (o && !o.down && o.side !== u.side && !ghost) continue;
        const s = this.surf[[X, Y]],
          c = d + (a && b ? 1.5 : 1) + (s ? 2 : 0) + (o && ghost ? 2 : 0);
        if (c > budget + 1e-6 || c >= (D[[X, Y]] ?? 1e9)) continue;
        D[[X, Y]] = c;
        prev[[X, Y]] = [x, y];
        todo.push([c, X, Y]);
      }
    }
    return {
      D,
      prev,
      ok: (x, y) => D[[x, y]] !== undefined && (!this.at(x, y) || (x === u.x && y === u.y)),
      path: (x, y) => {
        const p = [];
        let c = [x, y];
        while (c && !(c[0] === u.x && c[1] === u.y)) {
          p.unshift(c);
          c = prev[c];
        }
        return p;
      },
    };
  }
  canStep(x, y, X, Y) {
    return (
      inside(X, Y) &&
      !this.props[[X, Y]] &&
      Math.abs(this.h[Y][X] - this.h[y][x]) <= 8 &&
      (x === X ||
        y === Y ||
        (!this.props[[x, Y]] &&
          !this.props[[X, y]] &&
          Math.abs(this.h[Y][x] - this.h[y][x]) <= 8 &&
          Math.abs(this.h[y][X] - this.h[y][x]) <= 8))
    );
  }
  /** The kinds of potion that somebody carries besides those that only heal. */
  carried(u) {
    return Object.keys(BREWS).filter(k => has(u, k));
  }
  // ---- record of what happened ----
  emit(e, o = {}) {
    this.events.push({ e, ...o, snap: this.snap() });
  }
  snap() {
    return {
      surf: structuredClone(this.surf),
      doom: this.doom && this.doom.tiles,
      props: { ...this.props },
      seal: this.seal,
      round: this.round,
      toll: this.toll,
      units: this.units.map(u => ({
        id: u.id,
        kind: u.kind,
        side: u.side,
        ...(u.like && { like: u.like }),
        ...(u.lurk && { lurk: 1 }),
        x: u.x,
        y: u.y,
        hp: u.hp,
        max: u.max,
        dead: u.dead,
        down: u.down,
        images: u.images || 0,
        tags: this.tags(u),
      })),
    };
  }
  tags(u) {
    return [
      u.asleep && 'Asleep',
      u.held && (u.still || 'Paralysed'),
      u.kneel && 'Kneeling',
      u.charmed && 'Charmed',
      u.stuck && 'Stuck',
      u.blind && 'Blinded',
      u.slowed && 'Slow',
      u.chill && (u.side === 'foe' ? 'Chilled' : 'Slowed'),
      u.dazed && 'Dazzled',
      u.acid && 'Acid',
      u.venom && 'Poisoned',
      u.weak && 'Weakened',
      u.holy && 'Scalded',
      u.marked && 'Marked',
      u.prone && 'Knocked down',
      u.broken && !u.charmed && 'Running away',
      u.turned && 'Fleeing',
      u.hidden && (u.hidden === 2 ? 'Invisible' : 'Hidden'),
      u.ready && 'Ready',
      u.guard && 'Defending',
      u.challenge && 'Challenging',
      u.blessed && 'Blessed',
      u.side === 'hero' && this.prayed && 'Prayer',
      u.safe && 'Protected',
      u.disc && 'Shielded',
      u.stone && 'Stoneskin',
      u.aided && 'Aided',
      u.mighty && 'Great Strength',
      u.cooled && 'Resists fire',
      u.proof && 'Antidote',
      u.hammer && 'Hammer',
      u.images && 'Mirror Image',
      (u.quick || u.extra) && 'Acts twice',
    ].filter(Boolean);
  }
  take() {
    const L = this.events;
    this.events = [];
    return L;
  }
  // ---- odds ----
  helpless(t) {
    return !!(t.asleep || t.held);
  }
  flanked(a, t) {
    return (
      cheb(a, t) === 1 &&
      this.units.some(
        o =>
          o !== a &&
          o.side === a.side &&
          !o.dead &&
          !o.down &&
          !o.charmed &&
          !this.helpless(o) &&
          cheb(o, t) === 1 &&
          (o.x - t.x) * (a.x - t.x) + (o.y - t.y) * (a.y - t.y) < 0,
      )
    );
  }
  odds(a, t, ab, o = {}) {
    const N = [],
      add = (n, s) => {
        if (n) N.push([s, n]);
        return n;
      },
      from = o.from || a,
      me = { ...a, x: from.x, y: from.y, side: a.side },
      reachy = ABIL[ab]?.melee || (a.side === 'foe' && !a.range),
      W = a.side === 'hero' && weaponIn(a, ab);
    if (this.helpless(t)) return { p: 100, notes: [['Helpless', 0]], flank: true };
    let p =
      (21 -
        (a.thac0 -
          (t.ac - (t.challenge ? 3 : 0)) -
          (byMind(ab) && a.arc ? a.arc.hit : a.hit || 0) -
          (W?.hit || 0) -
          (ABIL[ab]?.aim || 0) -
          (a.aided ? 1 : 0))) *
      5;
    const flank =
      reachy &&
      this.units.some(
        q =>
          q.id !== a.id &&
          q.side === a.side &&
          !q.dead &&
          !q.down &&
          !q.charmed &&
          !this.helpless(q) &&
          cheb(q, t) === 1 &&
          (q.x - t.x) * (me.x - t.x) + (q.y - t.y) * (me.y - t.y) < 0,
      );
    if (!reachy) {
      const c = Math.max(0, this.cover(t, me) - (this.knows(a, 'steady') ? 1 : 0));
      p += add(c === 2 ? -35 : c ? -20 : 0, c === 2 ? 'Full cover' : 'Half cover');
    }
    if (W?.plated && t.ac <= 4) p += add(W.plated * 5, 'Heavy armour');
    if (W?.crowded && this.foes.some(f => !this.helpless(f) && cheb(f, me) <= 1)) p += add(W.crowded * 5, 'Enemy too close');
    const dh = this.h[me.y][me.x] - this.h[t.y][t.x];
    p += add(dh >= 8 ? 10 : dh <= -8 ? -10 : 0, dh > 0 ? 'High ground' : 'Below them');
    p += add(flank ? 10 : 0, 'Flanked');
    p += add(t.prone || t.stuck ? 20 : 0, t.prone ? 'Knocked down' : 'Stuck');
    p += add(a.blessed ? 10 : 0, 'Blessed');
    p += add(mighty(a, ab) ? 10 : 0, 'Great Strength');
    p += add(a.hidden ? 20 : 0, 'Unseen');
    p += add(t.marked ? 10 : 0, 'Marked');
    p += add(this.prayed ? (a.side === 'hero' ? 10 : -10) : 0, 'Prayer');
    p += add(a.weak ? -10 : 0, 'Weakened');
    if (a.side === 'foe') {
      p += add(a.blind ? -40 : 0, 'Blinded') + add(a.slowed ? -20 : 0, 'Slow') + add(a.dazed ? -20 : 0, 'Dazzled');
      const n = Math.max(
        0,
        ...this.foes.filter(f => f !== a && f.id !== a.id && f.sing && !this.helpless(f) && far(f, a) <= 4.3).map(f => f.sing),
      );
      p += add(5 * n, 'Song');
      p += add(
        5 *
          Math.max(
            0,
            ...this.foes
              .filter(f => f !== a && f.id !== a.id && !a.undead && f.rally && !this.helpless(f) && far(f, a) <= 4.3)
              .map(f => f.rally),
          ),
        isWild(a.kind) ? 'Pack' : 'Handbell',
      );
      if (a.swarm)
        p += add(
          5 * a.swarm * Math.min(2, this.foes.filter(f => f.id !== a.id && !this.helpless(f) && !f.charmed && cheb(f, t) <= 1).length),
          'Swarm',
        );
    }
    if (this.knows(a, 'ambush') && !a.first) return { p: 100, notes: [['First Blood', 0]], flank };
    p += add(o.react ? -10 : 0, 'Reaction');
    p += add(t.safe ? -20 : 0, 'Protected') + add(t.disc ? (reachy ? -10 : -40) : 0, 'Shield');
    if (t.side === 'foe')
      p += add(
        -5 *
          Math.max(
            0,
            ...this.foes.filter(f => f.id !== t.id && f.pall && !this.helpless(f) && !f.charmed && cheb(f, t) <= 1).map(f => f.pall),
          ),
        'Behind a pall',
      );
    if (t.side === 'hero') {
      p += add(t.guard ? -20 : 0, 'Defending');
      p += add((t.blessed || (this.prayed && t.side === 'hero')) && this.party('ward') ? -10 : 0, 'Warded');
      p += add(this.up.some(h => h !== t && h.id !== t.id && this.knows(h, 'wall') && !h.held && cheb(h, t) <= 1) ? -10 : 0, 'Bodyguard');
    }
    return { p: Math.max(5, Math.min(95, p)), notes: N, flank };
  }
  dice(a, ab, t, light) {
    return a.side === 'foe' ? a.dmg : diceOf(a, ab, t, light);
  }
  /** What is shot or thrown with a weapon goes half through some of the dead. Spells and prayers do not. */
  blunted(a, ab, t) {
    return !!t.thin && a.side === 'hero' && !ABIL[ab]?.melee && !!weaponIn(a, ab);
  }
  stab(a, t, flank, ab = 'dagger') {
    if (ab !== 'dagger') return (this.knows(a, 'ambush') && !a.first) || (ab === 'knives' && isA(a, 'thief') && a.hidden) ? 2 : 1;
    return a.hidden || flank || this.helpless(t) ? backstab(a) : 1;
  }
  area(c, rad) {
    const L = [];
    for (let y = 0; y < GH; y++)
      for (let x = 0; x < GW; x++) if (Math.hypot(x - c.x, y - c.y) <= rad && !tallAt(this.props[[x, y]])) L.push([x, y]);
    return L;
  }
  ray(a, c) {
    const n = Math.max(Math.abs(c.x - a.x), Math.abs(c.y - a.y)),
      L = [];
    if (!n) return L;
    for (let i = 1; i <= ABIL.bolt.range; i++) {
      const x = Math.round(a.x + ((c.x - a.x) * i) / n),
        y = Math.round(a.y + ((c.y - a.y) * i) / n);
      if (!inside(x, y) || tallAt(this.props[[x, y]])) break;
      L.push([x, y]);
    }
    return L;
  }
  /** The squares of a cone that spreads out from `a` towards `c`: `len` squares far, and `half` its angle to either side. It does not go round pillars. */
  fan(a, c, [len, half]) {
    if (a.x === c.x && a.y === c.y) return [];
    const at = Math.atan2(c.y - a.y, c.x - a.x);
    return this.area(a, len).filter(([x, y]) => {
      if (x === a.x && y === a.y) return false;
      const d = Math.abs(Math.atan2(y - a.y, x - a.x) - at);
      return Math.min(d, Math.PI * 2 - d) <= half + 1e-6 && this.sees(a, { x, y });
    });
  }
  /** Why a spell or a prayer cannot work on an enemy, or ''. */
  immune(A, t) {
    return A.living && t.undead
      ? 'Not on the undead'
      : A.people && BEASTS.includes(t.kind)
        ? 'Not a person'
        : A.common && t.boss
          ? 'It obeys nobody'
          : '';
  }
  /** Whether Quicken Spell makes this spell take no action, so that it can also be cast after one. */
  quickened(u, A) {
    return !!A?.sp && this.knows(u, 'twin') && !u.twin;
  }
  /** Why an ability cannot be used at all just now, or ''. */
  blocked(u, ab) {
    const A = ABIL[ab];
    return u.down
      ? 'Down'
      : u.held
        ? u.still || 'Paralysed'
        : u.acted && !A?.free && !this.quickened(u, A)
          ? 'Already acted'
          : this.hush && aloud(ab)
            ? `Silence: no ${aloud(ab)}`
            : Feats.narrowed(u, ab, A || {})
              ? Feats.narrowed(u, ab, A)
              : u.uses?.[ab] === 0
                ? 'Used up'
                : shotsOf(u, ab) === 0
                  ? `No ${weaponIn(u, ab).ammo} left`
                  : ab === 'potion' && !has(u, ab)
                    ? 'Carries no potions'
                    : (A?.brew && !has(u, ab)) || (A?.give && !has(u, A.give))
                      ? 'None left'
                      : A?.give && u.handed
                        ? 'Once in a turn'
                        : u.cd?.[ab]
                          ? `Ready in ${u.cd[ab]} round${u.cd[ab] > 1 ? 's' : ''}`
                          : ab === 'hide' && !this.knows(u, 'dusk') && !this.shelter(u.x, u.y)
                            ? 'Must be beside cover'
                            : A
                              ? ''
                              : 'Unknown';
  }
  /** What using `ab` on a square would do. `from` asks the same question from another square. */
  forecast(u, ab, x, y, from) {
    const F = this.foresee(u, ab, x, y, from),
      t = this.at(x, y),
      me = from || u;
    // Whoever stands beside something that bursts is hurt by their own blow, and has to know it before.
    if (
      F.ok &&
      t?.burst &&
      t.side !== u.side &&
      F.hits.some(h => h.id === t.id && h.hi >= t.hp) &&
      (far(t, me) <= 1.5 || this.heroes.some(h => h !== u && !h.down && far(t, h) <= 1.5))
    )
      F.notes = [[`Bursts: ${t.burst} to all near`, ''], ...F.notes];
    return F;
  }
  foresee(u, ab, x, y, from) {
    const A = ABIL[ab],
      me = from ? { ...u, ...from } : u,
      c = { x, y },
      F = { ok: false, why: '', tiles: [], hits: [], notes: [] },
      no = s => {
        F.why = s;
        return F;
      };
    const b = this.blocked(u, ab);
    if (b) return no(b);
    const t = this.at(x, y),
      swing = (q, k = 1) => {
        const [n, s, p] = this.dice(u, ab, q),
          half = this.blunted(u, ab, q) ? 0.5 : 1;
        return { id: q.id, lo: Math.ceil((n + p) * k * half), hi: Math.ceil((n * s + p) * k * half), ally: q.side === u.side };
      };
    const burst = (L, [n, s] = harmOf(u, ab)) => {
      F.tiles = L;
      for (const [i, j] of L) {
        const q = this.at(i, j);
        if (q && !q.down && !this.spared(u, q, A))
          F.hits.push({
            id: q.id,
            p: A.sure ? 100 : 100 - this.save(q, u, A.save),
            lo: n,
            hi: n * s,
            avg: Math.floor((n * (s + 1)) / 2),
            ally: q.side === u.side,
          });
      }
    };
    if (A.t === 'self') {
      F.ok = true;
      if (ab === 'turn') for (const f of this.foes) if (f.undead && far(f, me) <= 4.3) F.hits.push({ id: f.id, p: f.turn });
      if (ab === 'turn') F.tiles = this.area(me, 4.3);
      if (ab === 'challenge') F.tiles = this.area(me, 5.3);
      if (ab === 'whirl') {
        F.tiles = this.area(me, 1.5);
        // Only the first of these blows comes from hiding.
        for (const f of this.reachable(me))
          F.hits.push({ ...swing(f), p: this.odds(F.hits.length ? { ...u, hidden: 0 } : u, f, ab, { from: me }).p });
        if (!F.hits.length) {
          F.ok = false;
          F.why = 'Nobody within reach';
        }
      }
      if (ab === 'miracle' && this.heroes.every(h => h.hp >= h.max)) {
        F.ok = false;
        F.why = 'Nobody is hurt';
      }
      return F;
    }
    if (A.t === 'cone') {
      const L = this.fan(me, c, A.cone);
      if (!L.length) return no('Pick a direction');
      burst(L);
      F.ok = true;
      return F;
    }
    if (A.t === 'seal') {
      if (this.props[[x, y]] !== 'bell') return no('');
      if (this.goal !== 'seal') return no('The Prior holds it');
      if (!this.seal) return no('The seal is broken');
      if (cheb(me, c) > 1 || Math.abs(this.h[me.y][me.x] - this.h[y][x]) > 8) return no('Stand beside it');
      F.ok = true;
      return F;
    }
    if (A.t === 'wick') {
      if (this.props[[x, y]] !== 'candle') return no(this.props[[x, y]] === 'lit' ? 'It burns already' : 'Pick a candle');
      if (cheb(me, c) > 1) return no('Stand beside it');
      F.ok = true;
      return F;
    }
    if (A.t === 'kick') {
      if (this.props[[x, y]] !== 'barrel') return no('Pick a barrel');
      if (cheb(me, c) > 1 || Math.abs(this.h[me.y][me.x] - this.h[y][x]) > 8) return no('Stand beside it');
      const K = this.rolling(u, me, c);
      if (!K) return no('No space to roll');
      Object.assign(F, { ok: true, roll: K.path, struck: K.struck?.id, fiery: K.fire, tiles: K.tiles });
      for (const [i, j] of K.tiles) {
        const q = this.at(i, j);
        if (!q || q.down || q === u) continue;
        const ally = q.side === u.side;
        F.hits.push(
          K.fire
            ? { id: q.id, p: 100 - this.save(q, null, 'breath'), lo: 3, hi: 18, avg: 10, ally }
            : q === K.struck
              ? { id: q.id, p: 100, lo: 3, hi: 8, ally }
              : { id: q.id, p: 100 - this.save(q, null, 'breath'), ally },
        );
      }
      F.hits.sort((a, b) => (b.id === F.struck) - (a.id === F.struck));
      return F;
    }
    if (A.melee) {
      if (!t || t.side === u.side) return no('Pick an enemy');
      if (!this.within(me, t, reachOf(u, ab))) return no('Too far away');
      const o = this.odds(u, t, ab, { from: me }),
        k = this.stab(u, t, o.flank, ab);
      F.ok = true;
      F.notes = o.notes;
      F.hits.push({ ...swing(t, k), p: o.p, k });
      return F;
    }
    if (far(me, c) > rangeOf(u, ab) + 0.3) return no(A.give ? 'Not beside you' : 'Out of range');
    if (!this.sees(me, c)) return no('Cannot see it');
    if (A.t === 'spot') {
      if (this.props[[x, y]] || t) return no('Pick a free square');
      F.ok = true;
      F.tiles = [[x, y]];
      return F;
    }
    if (A.t === 'enemy' || A.t === 'burn') {
      if (A.t === 'burn' && this.props[[x, y]] === 'candle') {
        F.ok = true;
        F.tiles = [[x, y]];
        return F;
      }
      if (A.t === 'burn' && (!t || t.side === u.side)) {
        const s = this.surf[c.x + ',' + c.y];
        if (this.props[[x, y]] === 'barrel') {
          F.ok = true;
          F.tiles = this.area(c, 1.5);
          for (const [i, j] of F.tiles) {
            const q = this.at(i, j);
            if (q && !q.down)
              F.hits.push({ id: q.id, p: 100 - this.save(q, null, 'breath'), lo: 3, hi: 18, avg: 10, ally: q.side === u.side });
          }
          return F;
        }
        if (s && s.k !== 'fire') {
          F.ok = true;
          F.tiles = this.spread([[x, y]]);
          for (const [i, j] of F.tiles) {
            const q = this.at(i, j);
            const k = this.tamed ? 2 : 1;
            if (q && !q.down && !(k > 1 && q.side === 'hero'))
              F.hits.push({ id: q.id, p: 100, lo: 2 * k, hi: 12 * k, ally: q.side === u.side });
          }
          return F;
        }
        return no('Nothing to burn');
      }
      if (!t || t.side === u.side) return no('Pick an enemy');
      F.ok = true;
      if (ab === 'mark') {
        F.hits.push({ id: t.id, good: 1 });
        return F;
      }
      if (ab === 'missile') {
        const n = boltsOf(u);
        F.hits.push({ id: t.id, p: 100, lo: 2 * n, hi: 5 * n });
        return F;
      }
      if (ab === 'acid') {
        F.hits.push({ id: t.id, p: 100, lo: harmOf(u, ab)[0], hi: 6 * harmOf(u, ab)[0], later: 21 });
        F.notes = [['Then 2d6, three times', 0]];
        return F;
      }
      if (A.save && ab !== 'orb') {
        const s = this.immune(A, t);
        if (s) {
          F.ok = false;
          return no(s);
        }
        F.hits.push({ id: t.id, p: 100 - this.save(t, u, A.save) });
        return F;
      }
      const o = this.odds(u, t, ab, { from: me });
      const k = this.stab(u, t, false, ab === 'dagger' ? '' : ab);
      F.notes = o.notes;
      F.hits.push({ ...swing(t, k), p: o.p, k });
      if (weaponIn(u, ab)?.throws && shotsOf(u, ab) !== 1) {
        F.notes = [...o.notes, ['Thrown twice', 0]];
        F.hits[0].times = 2;
      }
      if (this.blunted(u, ab, t)) F.notes = [...F.notes, ['Half damage', 0]];
      return F;
    }
    if (A.t === 'ally' || A.t === 'other') {
      if (!t || t.side !== u.side) return no('Pick an ally');
      if (A.t === 'other' && (t === u || t.down)) return no('Pick someone else');
      if (A.give && t.held) return no('Paralysed');
      if (ab !== 'haste' && !A.give && t.hp >= t.max) return no('Not hurt');
      F.ok = true;
      F.heal = ab !== 'haste' && !A.give;
      F.hits.push({ id: t.id, good: 1 });
      return F;
    }
    if (A.t === 'friend') {
      if (!t || t.side !== u.side) return no('Pick an ally or yourself');
      if (t.down) return no('Not on the fallen');
      if (t[A.gives]) return no('Has it already');
      F.ok = true;
      F.hits.push({ id: t.id, good: 1 });
      return F;
    }
    if (A.t === 'line') {
      const L = this.ray(me, c);
      if (!L.length) return no('Pick a direction');
      burst(L);
      F.ok = true;
      return F;
    }
    if (A.t === 'tile') {
      if (tallAt(this.props[[x, y]])) return no('Blocked');
      if (ab === 'volley' || ab === 'light') {
        F.tiles = this.area(c, A.rad);
        for (const p of F.tiles) {
          const q = this.at(...p);
          if (q && q.side !== u.side)
            F.hits.push(
              ab === 'light'
                ? { id: q.id, p: 100 - this.save(q, u), lo: 5, hi: 30, avg: 17 }
                : { ...swing(q), p: this.odds(F.hits.length ? { ...u, hidden: 0 } : u, q, ab, { from: me }).p },
            );
        }
        if (!F.hits.length) return no('No enemies there');
      } else if (ab === 'flameoil') {
        // A barrel that it breaks on goes up, and that is all that matters there.
        const cask = this.props[[x, y]] === 'barrel',
          [n, s] = cask ? [3, 6] : A.fire,
          [m, q] = A.splash,
          aim = t && !t.down ? this.aim(u, t) : null;
        F.tiles = this.area(c, cask ? 1.5 : A.rad);
        if (aim) {
          F.hits.push({ id: t.id, p: aim.p, lo: n, hi: n * s, ally: t.side === u.side });
          F.notes = aim.notes;
        }
        for (const p of F.tiles) {
          const o = this.at(...p);
          if (o && o !== t && !o.down)
            F.hits.push(
              cask
                ? { id: o.id, p: 100 - this.save(o, null, 'breath'), lo: n, hi: n * s, avg: 10, ally: o.side === u.side }
                : { id: o.id, p: 100, lo: m, hi: m * q, ally: o.side === u.side },
            );
        }
      } else if (A.only) {
        F.tiles = this.area(c, A.rad);
        let s = '';
        for (const p of F.tiles) {
          const q = this.at(...p);
          if (!q || q.side === u.side) continue;
          const w = this.immune(A, q);
          if (w) s = w;
          else F.hits.push({ id: q.id, p: 100 - this.save(q, u, A.save) });
        }
        if (!F.hits.length) return no(s || 'No enemies there');
      } else if (A.rad > 2 || A.dice) burst(this.area(c, A.rad));
      else {
        F.tiles = this.area(c, A.rad);
        for (const [i, j] of F.tiles) {
          const q = this.at(i, j);
          if (q && !q.down && (ab !== 'sleep' || (q.side === 'foe' && !q.undead)))
            F.hits.push({
              id: q.id,
              p: ab === 'web' ? 100 : ab === 'sleep' ? 100 : 100 - this.save(q, null, 'breath'),
              ally: q.side === u.side,
            });
        }
      }
      F.ok = true;
      return F;
    }
    return no('?');
  }
  /**
   * Where a barrel at `c` goes when `u` kicks it from `me`, or null if it cannot move at all. It rolls on over drops but not up a step. `struck` is whoever stops it,
   * and `tiles` is what the oil covers: the square where it bursts and the four beside it, but nothing higher up. A burning square on the way sets it off there.
   */
  rolling(u, me, c) {
    const dx = c.x - me.x,
      dy = c.y - me.y,
      path = [[c.x, c.y]];
    let [x, y] = path[0],
      struck = null;
    if (!dx && !dy) return null;
    for (;;) {
      const X = x + dx,
        Y = y + dy;
      if (!inside(X, Y) || this.props[[X, Y]] || this.h[Y][X] > this.h[y][x]) break;
      const q = this.at(X, Y);
      if (q && q !== u) {
        struck = q;
        break;
      }
      x = X;
      y = Y;
      path.push([x, y]);
      if (this.surf[[x, y]]?.k === 'fire') return { path, struck: null, fire: true, tiles: this.area({ x, y }, 1.5) };
    }
    if (path.length < 2 && !struck) return null;
    const o = struck || { x, y };
    return {
      path,
      struck,
      fire: false,
      tiles: this.area(o, 1).filter(([i, j]) => (!this.props[[i, j]] || (i === c.x && j === c.y)) && this.h[j][i] <= this.h[o.y][o.x]),
    };
  }
  /** Lays grease or a web, and lights it if there is fire beside it. */
  soak(L, k, t = 5) {
    for (const p of L) if (!this.props[p] && this.surf[p]?.k !== 'fire') this.surf[p] = { k, t };
    this.emit('surf');
    for (const p of L) {
      const q = this.at(...p);
      if (q && !q.down) this.touch(q);
    }
    if (L.some(([i, j]) => N8.some(([a, b]) => this.surf[[i + a, j + b]]?.k === 'fire'))) this.ignite(L);
  }
  // ---- harm ----
  hurt(t, n, kind = 'hit', by = null) {
    if (t.dead || t.down || this.over === 'won') return;
    if (kind === 'fire') {
      if (t.fireproof) {
        this.emit('txt', { t: t.id, s: 'Fireproof', c: 'dim' });
        return;
      }
      t.burned = t.sear || 1;
    }
    if (t.cooled && kind === 'fire') n = Math.ceil(n / 2);
    if (t.stone) n = Math.max(1, n - 4);
    n = Feats.softened(this, t, n, kind);
    if (n >= t.hp && !t.saved && this.knows(t, 'unbroken')) {
      t.saved = 1;
      this.emit('txt', { t: t.id, s: 'Unbroken!', c: 'good', hear: 'unbroken' });
      return;
    }
    this.calm = this.round;
    t.hp = Math.max(0, t.hp - n);
    t.asleep = 0;
    this.emit('dmg', { t: t.id, n, kind, ...(by ? { by: by.id } : {}) });
    if (t.hp > 0) return;
    for (const k of [
      'asleep',
      'held',
      'stuck',
      'prone',
      'turned',
      'hidden',
      'ready',
      'guard',
      'broken',
      'challenge',
      'images',
      'extra',
      'holy',
      'chill',
      'hasted',
      'still',
      'kneel',
      'charmed',
      'blind',
      'slowed',
      'dazed',
      'acid',
      'venom',
      'weak',
      'hammer',
      'safe',
      'disc',
      'stone',
      'mighty',
      'cooled',
      'proof',
    ])
      t[k] = 0;
    if (t.side === 'hero') {
      t.down = true;
      this.emit('die', { t: t.id });
      if (Feats.fallen(this, t)) return;
      if (!this.up.length) this.over = 'lost';
    } else {
      t.dead = true;
      if (t.boss) {
        this.seal = 0;
        this.doom = null;
      }
      this.emit('die', { t: t.id });
      this.remains(t);
      if (t.boss) this.rest(this.foes.filter(f => f.risen));
      if (!this.foes.length) this.follow();
      if (this.settled) this.win();
      else if (!this.over && t.boss) this.emit('banner', { s: 'The bell is silent. Finish those who are left.', c: 'good' });
    }
  }
  /** The next enemy comes in by the door, where a fight has one that is late: `follows` is { kind, round }. Only the lesson in Pell's shop does, see lesson.js. */
  follow() {
    if (!this.follows || this.over) return;
    const { kind } = this.follows,
      [x, y] = this.door,
      free = this.area({ x, y }, 3).filter(p => !this.props[p] && !this.at(...p));
    this.follows = null;
    const f = this.foe(kind, ...free.sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0]);
    this.emit('rise', { t: f.id, late: 1 });
    this.emit('banner', { s: `Another ${f.name} comes in`, c: 'bad' });
  }
  /** Whether nothing is left to do here. An empty room is always won: striking a bell three times with nobody there to mind was only a wait. */
  get settled() {
    return !this.foes.length && !this.follows;
  }
  win() {
    if (this.over) return;
    if (this.goal === 'seal' && this.seal) {
      this.seal = 0;
      this.emit('banner', { s: 'Nobody is left. The seal breaks by itself.', c: 'good' });
    }
    this.over = 'won';
    this.emit('won');
  }
  /** These have no reason to fight any more. The dead lie down, and the living run away, which does not count as fallen. */
  rest(L) {
    L = L.filter(f => !f.dead);
    if (!L.length) return;
    for (const f of L) {
      f.dead = true;
      if (f.nerve && !f.undead) f.fled = 1;
    }
    this.emit('rest', { L: L.map(f => f.id), gone: L.filter(f => f.fled).map(f => f.id) });
  }
  /** What can be done with the thing on a square, besides kicking it: 'seal', 'wick' or ''. */
  taskAt(x, y) {
    const p = this.props[[x, y]];
    return !(this.seal > 0) ? '' : p === 'bell' && this.goal === 'seal' ? 'seal' : p === 'candle' ? 'wick' : '';
  }
  /** One more candle burns. With the last one the fight is won. */
  kindle(x, y, u = null) {
    if (this.over || this.props[[x, y]] !== 'candle') return;
    this.props[[x, y]] = 'lit';
    this.seal--;
    this.emit('wick', { ...(u ? { u: u.id } : {}), x, y, to: [x, y] });
    if (!this.seal) {
      this.rest(this.foes);
      this.win();
    }
  }
  /** Whoever of the party stands beside something. */
  beside(x, y) {
    return this.up.find(h => cheb(h, { x, y }) <= 1);
  }
  /** One enemy each round goes to a candle that nobody stands beside, and blows it out instead of striking. Whoever is challenged has no eyes for candles. No candle goes out twice, or somebody who fights alone would light them for ever. */
  snuff(f) {
    if (
      this.goal !== 'candles' ||
      this.snuffed === this.round ||
      f.boss ||
      f.turned ||
      f.broken ||
      f.charmed ||
      this.up.some(h => h.challenge && far(h, f) <= 5.3)
    )
      return false;
    const L = Object.keys(this.props)
      .filter(k => this.props[k] === 'lit' && !this.spent?.includes(k))
      .map(k => k.split(',').map(Number))
      .filter(p => !this.beside(...p));
    if (!L.length) return false;
    const R = f.left > 0 ? this.reach(f) : null,
      near = p => cheb(f, { x: p[0], y: p[1] }) <= 1;
    let go = L.find(near),
      way = [],
      best = 1e9;
    if (!go && R)
      for (const p of L)
        for (const [a, b] of N8) {
          const X = p[0] + a,
            Y = p[1] + b,
            d = R.D[[X, Y]];
          if (d < best && R.ok(X, Y) && !this.surf[[X, Y]]) {
            best = d;
            go = p;
            way = R.path(X, Y);
          }
        }
    if (!go) return false;
    if (way.length && (!this.walk(f, way) || f.dead || this.over)) return true;
    this.snuffed = this.round;
    (this.spent ||= []).push(go.join());
    this.props[go] = 'candle';
    this.seal++;
    this.emit('snuff', { u: f.id, x: go[0], y: go[1], to: go });
    return true;
  }
  /** What some enemies leave behind when they fall. */
  remains(t) {
    if (t.split && !t.boss)
      for (const [a, b] of N8.filter(([a, b]) => this.canStep(t.x, t.y, t.x + a, t.y + b) && !this.at(t.x + a, t.y + b)).slice(0, 2))
        this.emit('rise', { t: this.foe(t.split, t.x + a, t.y + b).id });
    if (t.burst) {
      const L = this.area(t, 1.5);
      this.emit('boom', { x: t.x, y: t.y, rad: 1.6 });
      for (const p of L) {
        const q = this.at(...p);
        if (q && q !== t && !q.down) this.hurt(q, t.burst, 'fire');
      }
      this.ignite(L);
    }
  }
  strike(a, t, ab, o = {}) {
    // Every shot is counted here, also those of a Volley and of somebody who was ready.
    if (a.side === 'hero' && shotsOf(a, ab) !== undefined) {
      if (!a.shots) return false;
      a.shots--;
    }
    const veiled = a.hidden,
      O = this.odds(a, t, ab, o),
      melee = a.side === 'foe' ? !a.range : ABIL[ab].melee,
      W = a.side === 'hero' && weaponIn(a, ab);
    let k = a.side === 'foe' ? (Mirror.sneaks(a) && (O.flank || this.helpless(t)) ? backstab(a) : 1) : this.stab(a, t, O.flank, ab);
    // A Backstab, or a knife thrown from hiding. It has a sound of its own.
    const sneak = k > 1 && (a.side === 'foe' || ab === 'dagger' || (ab === 'knives' && veiled));
    const die = this.d20(),
      need = needOf(O.p);
    let hit = die >= need;
    if (hit && W?.keen && k < 2 && this.pct(W.keen)) k = 2;
    if (hit && this.nat && die === 20 && O.p < 100) k++;
    const fake = hit && t.images > 0;
    a.hidden = 0;
    if (a.side === 'hero') a.first = 1;
    if (fake) {
      t.images--;
      hit = false;
    }
    // Only for the ear: what struck, whether it is one more of many at once, and whether a shield or armour is what stopped it. That is a blow that missed by no more than 20%.
    const heard = {
      with: a.side === 'foe' ? a.way || a.kind : ab === 'whirl' ? a.arms?.near : ab === 'pin' || ab === 'volley' ? a.arms?.far : ab,
      ...(hit && sneak && { sneak: 1 }),
      ...(o.next && { next: 1 }),
      ...(melee && !hit && !fake && need - die <= 4 && t.ac <= 5 && { stopped: 1 }),
    };
    this.emit(melee ? 'melee' : 'shot', {
      ...heard,
      u: a.id,
      t: t.id,
      to: [t.x, t.y],
      hit,
      kind: a.side === 'foe' ? a.shot || 'arrow' : ABIL[ab].shot || W?.shot || 'arrow',
      k,
      roll: O.p < 100 ? { n: die, need } : null,
    });
    if (!hit) {
      this.emit('txt', { t: t.id, s: fake ? 'Only an image' : 'Miss', c: 'dim' });
      if (a.side === 'foe' && melee && this.knows(t, 'riposte') && t.struck !== this.round && !t.held && !this.over) {
        t.struck = this.round;
        this.emit('txt', { t: t.id, s: 'Riposte!', c: 'good', hear: 'riposte' });
        this.strike(t, a, strikeWith(t.arms?.near || 'sword'), { react: 1 });
      }
      if (a.side === 'hero') Feats.struck(this, a, t, 0, { hidden: veiled });
      return false;
    }
    const [n, s, p] = this.dice(a, ab, t, o.light),
      was = t.hp,
      dealt = Math.ceil(this.roll(n, s, p) * k * (this.blunted(a, ab, t) ? 0.5 : 1));
    this.hurt(t, dealt, k > 1 ? 'crit' : 'hit', a);
    if (a.side === 'foe' && !this.over) {
      t.beset = this.round;
      if (a.drain && was > t.hp) this.mend(a, was - t.hp);
      if (a.slow && !t.down && !t.proof && !this.saves([t], a.range ? 'rod' : 'stone').size) {
        t.chill = 1;
        this.emit('txt', { t: t.id, s: 'Slowed', c: 'bad' });
      }
      if (a.fangs && t.side === 'hero' && !t.down && !t.proof && !t.venom && !this.saves([t], 'death').size) {
        t.venom = 3;
        t.sting = a.fangs;
        this.emit('txt', { t: t.id, s: 'Poisoned', c: 'bad' });
      }
      if (a.webs && !t.down && !t.stuck && !this.saves([t], 'stone').size) {
        t.stuck = 1;
        this.emit('txt', { t: t.id, s: 'Held!', c: 'bad' });
      }
      if (a.saps && !t.down && !t.proof && !t.weak) {
        t.weak = 1;
        this.emit('txt', { t: t.id, s: 'Weakened', c: 'bad' });
      }
      if (a.ignites) {
        this.ignite([[t.x, t.y]]);
        for (const [i, j] of N8.slice(0, 4)) this.explode(t.x + i, t.y + j);
        this.surf[[t.x, t.y]] = { k: 'fire', t: 2 };
        this.emit('flare', { tiles: [[t.x, t.y]] });
      }
      if (a.shove && !t.down) this.push(a, t, 1);
      if (a.haul && !t.down) this.pull(a, t, a.haul);
      if (a.fells && !t.down && !t.prone && !this.saves([t], 'stone').size) {
        t.prone = 1;
        this.emit('txt', { t: t.id, s: 'Knocked down!', c: 'bad' });
      }
    }
    if (W && !t.dead && !this.over) {
      if (W.fells && this.pct(W.fells) && !t.prone) {
        t.prone = 1;
        this.emit('txt', { t: t.id, s: 'Knocked down!', c: 'good' });
      }
      if (W.snares && !t.stuck && this.pct(W.snares)) {
        t.stuck = 1;
        this.emit('txt', { t: t.id, s: 'Held!', c: 'good' });
      }
      if (W.holy && t.undead && !t.holy) {
        t.holy = 3;
        this.emit('txt', { t: t.id, s: 'Holy water!', c: 'good' });
      }
      if (W.slows && !t.chill) {
        t.chill = 1;
        this.emit('txt', { t: t.id, s: 'Slowed', c: 'good' });
      }
    }
    // The fire is in the weapon: a shot or a throw has it if it comes from the weapon that burns, and a cantrip never does.
    if (a.fire && (melee ? ab !== 'smite' : W && W === armed(a.arms.lead))) {
      if (!t.dead) this.hurt(t, this.roll(1, 6), 'fire');
      this.ignite([[t.x, t.y]]);
    }
    if (ab === 'ember') {
      this.ignite([[t.x, t.y]]);
    }
    if (ABIL[ab]?.can || ab === 'ember')
      if (this.knows(a, 'kindle')) {
        const o = this.foes.filter(f => f !== t && far(f, t) <= 2.3).sort((p, q) => far(p, t) - far(q, t))[0];
        if (o && !this.over) {
          this.emit('shot', { u: t.id, t: o.id, to: [o.x, o.y], hit: 1, kind: ABIL[ab].shot || 'ember', leap: 1 });
          this.hurt(o, this.roll(1, 6, 2), { ember: 'fire', rime: 'cold' }[ab] || 'hit');
        }
      }
    if (ab === 'rime' && !t.dead && !t.chill) {
      t.chill = 1;
      this.emit('txt', { t: t.id, s: 'Slowed', c: 'good' });
    }
    if (ab === 'dazzle' && !t.dead) {
      t.dazed = 1;
      this.emit('txt', { t: t.id, s: 'Dazzled', c: 'good' });
    }
    if (ab === 'orb' && !t.dead) {
      if (this.saves([t], ABIL.orb.save, () => this.save(t, a, ABIL.orb.save)).size) this.emit('txt', { t: t.id, s: 'Resists', c: 'dim' });
      else {
        t.blind = this.knows(a, 'extend') ? 4 : 2;
        this.emit('txt', { t: t.id, s: 'Blinded!', c: 'good' });
      }
    }
    if (ab === 'pin' && !t.dead) {
      t.stuck = 1;
      this.emit('txt', { t: t.id, s: 'Crippled!', c: 'good' });
    }
    if (a.side === 'hero')
      Feats.struck(this, a, t, dealt, {
        hit: 1,
        melee,
        arm: !!W,
        spark: !!ABIL[ab].can,
        hidden: veiled,
        react: o.react,
        light: o.light,
        many: ab === 'whirl' || ab === 'volley',
      });
    else if (melee) Feats.burned(this, a, t);
    if (a.para && !t.down && t.race !== 'elf' && !t.proof && !t.held && !this.over && !this.saves([t], 'death').size) {
      t.held = 1;
      t.ready = 0;
      this.emit('txt', { t: t.id, s: 'Paralysed!', c: 'bad' });
    }
    return true;
  }
  /** Every square that would burn if fire touched these. */
  spread(L) {
    const out = [],
      seen = new Set(),
      q = [...L];
    while (q.length) {
      const [x, y] = q.pop(),
        k = x + ',' + y,
        s = this.surf[k];
      if (seen.has(k) || !s || s.k === 'fire') continue;
      seen.add(k);
      out.push([x, y]);
      for (const [a, b] of N8) q.push([x + a, y + b]);
    }
    return out;
  }
  ignite(L) {
    const burn = this.spread(L);
    for (const p of burn) this.surf[p] = { k: 'fire', t: 3 };
    if (burn.length) {
      this.emit('flare', { tiles: burn });
      for (const [x, y] of burn) {
        const q = this.at(x, y);
        if (q && !q.down) {
          q.stuck = 0;
          this.scorch(q, this.roll(2, 6));
        }
      }
    }
    for (const [x, y] of L) this.kindle(x, y);
    for (const [x, y] of [...L, ...burn]) if (this.props[[x, y]] === 'barrel') this.explode(x, y);
    for (const [x, y] of burn) for (const [a, b] of N8.slice(0, 4)) if (this.props[[x + a, y + b]] === 'barrel') this.explode(x + a, y + b);
  }
  /** Whether a weapon held at `me` reaches `t`. A pole goes over people and tombs, but not through a pillar. */
  within(me, t, reach = 1) {
    const n = cheb(me, t);
    return (
      n <= reach && Math.abs(this.h[me.y][me.x] - this.h[t.y][t.x]) <= 8 && (n < 2 || !this.between(me, t).some(p => tallAt(this.props[p])))
    );
  }
  /** Every enemy within reach of a weapon held at `me`, the closest first. */
  reachable(me, reach = 1) {
    const L = this.foes.filter(f => this.within(me, f, reach));
    return reach > 1 ? L.sort((a, b) => cheb(a, me) - cheb(b, me)) : L;
  }
  /** Harm from a burning square. */
  scorch(u, n) {
    if (this.tamed) {
      if (u.side === 'hero') return;
      n *= 2;
    }
    this.hurt(u, n, 'fire');
  }
  /** `fx` is the prayer that did it, for the picture and the sound, and `by` whoever said it. `hear` is another sound, or 'none'. */
  mend(t, n, fx = '', by = null, hear = '') {
    n = Math.min(t.max - t.hp, n);
    if (n <= 0) return;
    t.hp += n;
    if (t.down) {
      t.down = false;
      t.left = 0;
      t.acted = true;
    }
    this.emit('heal', { t: t.id, n, ...(fx && { fx }), ...(by && { u: by.id }), ...(hear && { hear }) });
  }
  explode(x, y) {
    if (this.props[[x, y]] !== 'barrel') return;
    delete this.props[[x, y]];
    const L = this.area({ x, y }, 1.5);
    for (const p of L) if (!this.props[p]) this.surf[p] = { k: 'fire', t: 2 };
    this.emit('boom', { x, y, rad: 1.6 });
    const near = L.map(p => this.at(...p)).filter(q => q && !q.down),
      safe = this.saves(near, 'breath');
    for (const q of near) this.hurt(q, Math.floor(this.roll(3, 6) * (safe.has(q.id) ? 0.5 : 1)), 'fire');
    for (const [i, j] of L)
      if (this.props[[i, j]] === 'barrel') this.explode(i, j);
      else this.kindle(i, j);
  }
  /** Bolts strike `t` until it falls, and any left over fly on to the enemy nearest to it that `u` can still reach. With nobody else to strike, they all go to `t`. */
  missiles(u, t) {
    const L = Array.from({ length: boltsOf(u) }, () => this.roll(1, 4, 1));
    for (let i = 0; i < L.length && t && !this.over;) {
      const from = t,
        next = () =>
          (u.side === 'foe' ? this.up : this.foes)
            .filter(f => f !== from && far(u, f) <= rangeOf(u, 'missile') + 0.3 && this.sees(u, f))
            .sort((p, q) => far(p, from) - far(q, from))[0];
      let end = i,
        n = 0;
      const on = t.split || next(); // what splits as it falls leaves somebody to strike
      while (end < L.length && (!on || n < t.hp)) n += L[end++];
      for (; i < end; i++) this.emit('shot', { u: u.id, t: t.id, to: [t.x, t.y], hit: 1, kind: 'missile', n: i, quick: i < end - 1 });
      this.hurt(t, n);
      t = next();
    }
  }
  /** Whether a spell passes over a friend. It takes the talent for that, and prayers do not know it. */
  spared(by, q, A) {
    return q.side === by.side && !A.pr && this.knows(by, 'sculpt');
  }
  blast(L, by, A = {}, kind = 'fire') {
    const [m, d] = A.dice || [blastDice(by || {}), 6],
      n = m + (A.sp && this.knows(by, 'bolts') ? 1 : 0),
      near = L.map(p => this.at(...p)).filter(q => q && !q.down && !this.spared(by, q, A)),
      safe = A.sure ? new Set() : this.saves(near, A.save || 'spell', q => this.save(q, by, A.save));
    for (const q of near) {
      const s = safe.has(q.id),
        h = this.roll(n, d),
        holy = A.holy && q.fireproof;
      if (s) this.emit('txt', { t: q.id, s: 'Half', c: 'dim' });
      this.hurt(q, h >> ((s ? 1 : 0) + (holy ? 1 : 0)), holy ? 'hit' : kind, by);
      if (A.t === 'cone' && kind === 'cold' && !q.dead && !q.down) q.chill = 1;
    }
  }
  // ---- what a square does to whoever enters it ----
  touch(u) {
    const s = this.surf[[u.x, u.y]];
    if (!s || u.down || u.dead) return false;
    if (s.k === 'fire') {
      this.scorch(u, this.roll(1, 6));
      return u.dead || u.down;
    }
    if (s.k === 'web') {
      if (u.stuck) return true;
      u.stuck = 1;
      this.emit('txt', { t: u.id, s: 'Stuck!', c: 'bad' });
      return true;
    }
    if (this.saves([u], 'breath').size) return false;
    u.prone = 1;
    this.emit('txt', { t: u.id, s: 'Slips!', c: 'bad' });
    return true;
  }
  walk(u, path) {
    let leg = [];
    const flush = () => {
      if (leg.length) this.emit('move', { u: u.id, path: leg });
      leg = [];
    };
    for (const [x, y] of path) {
      const s = this.surf[[x, y]];
      u.left -= (x !== u.x && y !== u.y ? 1.5 : 1) + (s ? 2 : 0);
      if (!leg.length) leg.push([u.x, u.y]);
      u.x = x;
      u.y = y;
      leg.push([x, y]);
      if (s && !this.units.some(o => o !== u && !o.dead && o.x === x && o.y === y)) {
        /* nobody can be stopped on a square that a friend is standing on */ flush();
        if (this.touch(u)) {
          u.left = 0;
          return false;
        }
      }
      if (this.over) return false;
      if (u.side === 'foe' && !u.charmed) {
        for (const h of this.up)
          if (h.hidden === 1 && cheb(h, u) <= 1) {
            flush();
            h.hidden = 0;
            this.emit('txt', { t: h.id, s: 'Seen!', c: 'bad' });
          }
        for (const h of this.up)
          if (h.ready && this.inReach(h, u)) {
            flush();
            h.ready = 0;
            this.emit('txt', { t: h.id, s: 'Now!', c: 'good' });
            const b = basicOf(h);
            this.strike(h, u, b, { react: 1 });
            if (ABIL[b].cd && !Feats.endless(h)) h.cd[b] = ABIL[b].cd;
            if (u.dead) return false;
          }
        Feats.guarded(
          this,
          u,
          (h, k) => this.within(h, u, reachOf(h, k)),
          flush,
          (h, k) => this.strike(h, u, strikeWith(k), { react: 1 }),
        );
        if (u.dead || this.over) return false;
      }
    }
    flush();
    return true;
  }
  inReach(h, t) {
    const b = basicOf(h);
    return ABIL[b].melee ? this.within(h, t, reachOf(h, b)) : far(h, t) <= rangeOf(h, b) + 0.3 && this.sees(h, t);
  }
  // ---- orders from the player ----
  move(u, x, y) {
    if (this.side !== 'hero' || this.over || u.down || u.held || u.stuck) return false;
    const R = this.reach(u);
    if (!R.ok(x, y) || (x === u.x && y === u.y)) return false;
    u.passed = false;
    this.walk(u, R.path(x, y));
    u.left = Math.max(0, u.left);
    return true;
  }
  /** The best square from which `u` can strike `t` this turn. */
  approach(u, t, ab) {
    return this.approaches(u, t, ab)[0] || null;
  }
  /** Every square from which `u` can strike `t` this turn, the best one first. */
  approaches(u, t, ab) {
    if (u.stuck) return [];
    const R = this.reach(u),
      L = [];
    for (const k of Object.keys(R.D)) {
      const [x, y] = k.split(',').map(Number);
      if (!R.ok(x, y)) continue;
      const F = this.forecast(u, ab, t.x, t.y, { x, y });
      if (!F.ok) continue;
      const s =
        (ab === 'kick'
          ? F.hits.reduce((n, h) => n + (h.lo ? 60 : h.p * 0.4) * (h.ally ? -2 : 1), 0)
          : (F.hits[0]?.p || 0) * (F.hits[0]?.k || 1)) -
        R.D[k] * 1.5 -
        (this.surf[k] ? 60 : 0);
      L.push({ x, y, F, s });
    }
    return L.sort((a, b) => b.s - a.s).map(q => ({ ...q, path: R.path(q.x, q.y) }));
  }
  /** The chance to hit somebody with a thrown flask. It takes a sure hand and no skill with weapons, and armour hardly helps against fire. */
  aim(u, t) {
    const N = [],
      add = (n, s) => {
        if (n) N.push([s, n]);
        return n;
      };
    if (this.helpless(t)) return { p: 100, notes: [['Helpless', 0]] };
    const p =
      60 +
      add(5 * Math.trunc(((u.dex ?? 10) - 10) / 2), 'Dexterity') +
      add(isA(u, 'thief', 'ranger', 'mage') ? 10 : 0, 'Sure hand') +
      add(t.ac <= 4 ? -5 : 0, 'Heavy armour') +
      add(t.prone || t.stuck ? 20 : 0, t.prone ? 'Knocked down' : 'Stuck') +
      add(u.blessed ? 10 : 0, 'Blessed') +
      add(u.weak ? -10 : 0, 'Weakened');
    return { p: Math.max(5, Math.min(95, p)), notes: N.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])) };
  }
  /** Throws burning oil. A miss breaks on one of the squares around, and burns whoever is there. */
  toss(u, x, y) {
    const { fire, splash, rad } = BREWS.flameoil,
      q = this.at(x, y),
      p = q && !q.down ? this.aim(u, q).p : 100,
      die = p < 100 ? this.d20() : 20,
      need = needOf(p),
      hit = p === 100 || die >= need;
    let to = [x, y];
    if (!hit) {
      const L = N8.map(([a, b]) => [x + a, y + b]).filter(([a, b]) => inside(a, b) && !tallAt(this.props[[a, b]]));
      to = L[this.int(L.length)] || to;
    }
    this.emit('shot', { u: u.id, to, hit: 1, kind: 'flask', roll: p < 100 ? { n: die, need } : null });
    if (!hit) this.emit('txt', { t: q.id, s: 'Miss', c: 'dim' });
    this.emit('flare', { tiles: [to] });
    const near = this.area({ x: to[0], y: to[1] }, rad)
        .map(s => this.at(...s))
        .filter(o => o && !o.down && !o.dead),
      at = this.at(...to);
    if (at && !at.down) this.hurt(at, this.roll(...fire), 'fire');
    for (const o of near) if (o !== at && !o.down && !o.dead) this.hurt(o, this.roll(...splash), 'fire');
    this.ignite([to]);
  }
  /** A spell that is thrown at a square, or at `t`, by either side. `tiles` are the squares that it covers. */
  hurl(u, ab, x, y, tiles, t) {
    const A = ABIL[ab];
    if (ab === 'hands' || ab === 'cone') {
      const cold = ab === 'cone';
      this.emit('cone', { u: u.id, to: [x, y], tiles: tiles, cold });
      this.blast(tiles, u, A, cold ? 'cold' : 'fire');
      if (!cold) this.ignite(tiles);
    } else if (ab === 'ice') {
      for (const p of tiles) if (this.surf[p]?.k === 'fire') delete this.surf[p];
      this.emit('hail', { u: u.id, x, y, rad: A.rad, tiles: tiles });
      this.blast(tiles, u, A, 'cold');
    } else if (ab === 'flames') {
      this.emit('pillar', { u: u.id, x, y, rad: 1.4 });
      this.blast(tiles, u, A);
      this.ignite(tiles);
    } else if (ab === 'acid') {
      this.emit('shot', { u: u.id, t: t.id, to: [x, y], hit: 1, kind: 'acid' });
      t.acid = 3;
      this.hurt(t, this.roll(...harmOf(u, ab)), 'acid');
    } else if (ab === 'fireball') {
      this.emit('shot', { u: u.id, to: [x, y], hit: 1, kind: 'fireball' });
      this.emit('boom', { x, y, rad: A.rad, hear: 'fireball' });
      this.blast(tiles, u, A);
      this.ignite(tiles);
    } else if (ab === 'bolt') {
      this.emit('zap', { u: u.id, tiles: tiles });
      this.blast(tiles, u, A);
      this.ignite(tiles);
    } else if (ab === 'grease' || ab === 'web') {
      this.emit('shot', { u: u.id, to: [x, y], hit: 1, kind: ab });
      this.soak(tiles, ab, this.knows(u, 'extend') ? 10 : 5);
    }
  }
  use(u, ab, x = u.x, y = u.y) {
    if (this.side !== 'hero' || this.over) return false;
    const F = this.forecast(u, ab, x, y);
    if (!F.ok) return false;
    u.passed = false;
    const A = ABIL[ab],
      t = this.at(x, y),
      say = (q, s, c = 'good') => this.emit('txt', { t: q.id, s, c });
    const free = this.quickened(u, A),
      acted = u.acted,
      hurt = this.heroes.map(h => h.hp),
      gone = this.units.filter(q => q.side === 'foe' && q.dead).length,
      was = u.core && A.sp ? Object.fromEntries(this.foes.map(f => [f.id, f.hp])) : {};
    if (free) u.twin = 1;
    const kept = u.uses[ab] > 0 && Feats.kept(this, u, A);
    if (u.uses[ab] && !kept) u.uses[ab]--;
    u.thanked = 0;
    if (A.cd && !(Feats.endless(u) && armed(ab))) u.cd[ab] = A.cd;
    if (!A.free) u.acted = true;
    const own = !!armed(ab);
    if (A.brew || ab === 'potion') put(u, ab, -1);
    if (A.give) {
      put(u, A.give, -1);
      put(t, A.give, 1);
      u.handed = 1;
      this.emit('aura', { t: t.id, c: 'd8b070', hear: 'glass' });
      say(t, `+1 ${A.what}`);
    }
    if (!own && !byMind(ab) && !QUIET.includes(ab) && !Feats.FEATS[ab]) u.hidden = 0;
    if (own || ['dagger', 'pin', 'smite', 'spark', 'rime', 'dazzle', 'orb'].includes(ab)) {
      this.strike(u, t, ab);
      if (armed(ab)?.throws && !t.dead && !this.over) this.strike(u, t, ab, { light: 1 });
      // A cleric's vows forbid an edge in the other hand as well.
      if (this.knows(u, 'blades') && isNear(ab) && !armed(ab).both && !t.dead && !this.over && this.within(u, t))
        this.strike(u, t, isA(u, 'cleric') ? 'club' : 'blade', { light: 1 });
      if ((isNear(ab) || (ab === 'dagger' && u.arms)) && this.knows(u, 'cleave'))
        for (let last = t; last.dead && !this.over;) {
          last = this.reachable(u, reachOf(u, ab))[0];
          if (!last) break;
          say(u, 'Cleave!');
          this.strike(u, last, ab);
        }
      if (ab === 'dagger' && t.dead && this.knows(u, 'deathblow') && u.chain !== this.round && !this.over) {
        u.chain = this.round;
        u.acted = false;
        say(u, 'Again!');
      }
    } else if (Feats.FEATS[ab]) Feats.deed(this, u, ab, x, y);
    else if (ab === 'whirl' || ab === 'volley') {
      if (ab === 'whirl') this.emit('hear', { s: 'whirl' });
      for (const h of F.hits) {
        const f = this.unit(h.id);
        if (!f.dead && !this.over) this.strike(u, f, ab, { next: h !== F.hits[0] });
      }
    } else if (ab === 'miracle') {
      this.emit('aura', { u: u.id, t: u.id, c: 'ffe9a0', wide: 1, fx: 'miracle', s: 'miracle' });
      for (const h of this.heroes) this.mend(h, 15, 'cure');
    } else if (ab === 'light') {
      this.emit('boom', { u: u.id, x, y, rad: A.rad, holy: 1 });
      const safe = this.saves(
        F.hits.map(h => this.unit(h.id)),
        'spell',
        q => this.save(q, u),
      );
      for (const h of F.hits) {
        const f = this.unit(h.id),
          s = safe.has(f.id),
          n = this.roll(5, 6);
        if (s) say(f, 'Half', 'dim');
        this.hurt(f, s ? n >> 1 : n);
      }
    } else if (ab === 'ember') {
      if (t && t.side === 'foe') this.strike(u, t, ab);
      else {
        this.emit('shot', { u: u.id, to: [x, y], hit: 1, kind: 'ember' });
        u.hidden = 0;
        if (this.props[[x, y]] === 'barrel') this.explode(x, y);
        else if (this.props[[x, y]] === 'candle') this.kindle(x, y, u);
        else this.ignite([[x, y]]);
      }
    } else if (ab === 'mark') {
      for (const f of this.foes) f.marked = 0;
      t.marked = 1;
      this.emit('aura', { t: t.id, c: 'ff7a5a' });
      say(t, 'Marked');
    } else if (ab === 'bash') {
      if (this.strike(u, t, ab) && !t.dead) this.push(u, t);
    } else if (ab === 'challenge') {
      u.challenge = 1;
      this.emit('aura', { t: u.id, c: 'f0c050', hear: 'challenge' });
      say(u, 'Face me!');
    } else if (ab === 'hide') {
      u.hidden ||= 1;
      this.emit('aura', { t: u.id, c: '6c6480', hear: 'hide' });
      say(u, 'Hidden');
    } else if (ab === 'lay') this.mend(t, this.roll(...cureOf(ab, 0, u.pray, u.tal)), 'lay', u, 'lay');
    else if (ab === 'cure' || ab === 'serious' || ab === 'potion') {
      const n = ab === 'potion' ? this.roll(...POTION_HEALS) : this.roll(...cureOf(ab, u.plus, u.pray, u.tal));
      this.mend(t, n, ab === 'potion' ? '' : ab, u);
      if (ab !== 'potion' && this.knows(u, 'circle'))
        for (const h of this.heroes) if (h !== t && cheb(h, t) <= 1) this.mend(h, n >> 1, 'cure');
    } else if (ab === 'xheal') this.mend(t, this.roll(...A.heals), '', u);
    else if (ab === 'giant') {
      t.mighty = 1;
      this.emit('aura', { u: u.id, t: t.id, c: 'ffb0a0', fx: 'aid', s: 'glass' });
      say(t, 'Great Strength');
    } else if (ab === 'invis') {
      t.hidden = 2;
      this.emit('aura', { u: u.id, t: t.id, c: 'c8e8f0', fx: 'unseen', s: 'unseen' });
      say(t, 'Invisible');
    } else if (ab === 'fireward') {
      t.cooled = 1;
      this.emit('aura', { u: u.id, t: t.id, c: 'ffb060', fx: 'protect', s: 'glass' });
      say(t, 'Resists fire');
    } else if (ab === 'flameoil') {
      this.toss(u, x, y);
    } else if (ab === 'antidote') {
      t.proof = 1;
      t.chill = t.venom = t.weak = 0;
      // Whoever could not move has the whole turn after all, and whoever was slowed walks as far as ever.
      if (t.held) {
        t.held = 0;
        t.still = '';
        this.fresh(t);
      } else t.left += t.numb || 0;
      t.numb = 0;
      this.emit('aura', { u: u.id, t: t.id, c: '8af08a', s: 'glass' });
      say(t, 'Antidote');
    } else if (ab === 'bless') {
      for (const h of this.up) h.blessed = this.knows(u, 'ward') ? 5 : 3;
      this.emit('aura', { u: u.id, t: u.id, c: 'ffe9a0', wide: 1, fx: 'bless', s: 'bless' });
      for (const h of this.up) say(h, 'Blessed');
    } else if (HURLED.includes(ab)) this.hurl(u, ab, x, y, F.tiles, t);
    else if (['charm', 'command', 'slow', 'hold'].includes(ab)) {
      this.emit('shot', { u: u.id, ...(t ? { t: t.id } : {}), to: [x, y], hit: 1, kind: ab });
      const safe = this.saves(
        F.hits.map(h => this.unit(h.id)),
        A.save,
        q => this.save(q, u, A.save),
      );
      for (const h of F.hits) {
        const f = this.unit(h.id);
        if (safe.has(f.id)) {
          say(f, 'Resists', 'dim');
          continue;
        }
        if (ab === 'charm') {
          f.charmed = this.knows(u, 'extend') ? 6 : 3;
          say(f, 'Charmed!');
        } else if (ab === 'slow') {
          f.slowed = this.knows(u, 'extend') ? 6 : 3;
          say(f, 'Slow!');
        } else if (ab === 'hold') {
          f.held = 2;
          say(f, 'Held!');
        } else {
          f.kneel = f.prone = 1;
          f.asleep = 0;
          say(f, 'Kneels!');
        }
      }
    } else if (ab === 'shield') {
      u.disc = 1;
      this.emit('aura', { u: u.id, t: u.id, c: '7ab8ff', fx: 'shield', s: 'shield' });
      say(u, 'Shield');
    } else if (ab === 'protect') {
      t.safe = 1;
      this.emit('aura', { u: u.id, t: t.id, c: 'fff0b0', fx: 'protect', s: 'circle' });
      say(t, 'Protected');
    } else if (ab === 'unseen') {
      t.hidden = 2;
      this.emit('aura', { u: u.id, t: t.id, c: 'c8e8f0', fx: 'unseen', s: 'unseen' });
      say(t, 'Invisible');
    } else if (ab === 'stone') {
      t.stone = 1;
      this.emit('aura', { u: u.id, t: t.id, c: 'b8b0a8', fx: 'stone', s: 'stone' });
      say(t, 'Stoneskin');
    } else if (ab === 'aid') {
      t.aided = 1;
      t.max += 12;
      t.hp += 12;
      this.emit('aura', { u: u.id, t: t.id, c: 'ffb0a0', fx: 'aid', s: 'aid' });
      say(t, '+12 hit points');
    } else if (ab === 'prayer') {
      this.prayed = this.knows(u, 'ward') ? 5 : 3;
      this.emit('aura', { u: u.id, t: u.id, c: 'fff6c8', wide: 1, fx: 'prayer', s: 'prayer' });
      for (const h of this.up) say(h, 'Prayer');
    } else if (ab === 'spirit') {
      u.hammer = 4;
      this.emit('aura', { u: u.id, t: u.id, c: 'a8d8ff', fx: 'forge', s: 'forge' });
      say(u, 'Hammer');
    } else if (ab === 'turn') {
      this.emit('aura', { u: u.id, t: u.id, c: 'fff6c8', wide: 1, fx: 'banish', s: 'banish' });
      for (const h of F.hits) {
        const f = this.unit(h.id);
        if (this.pct(h.p)) {
          f.turned = 2;
          f.asleep = 0;
          say(f, 'Flees!');
        } else say(f, 'Resists', 'dim');
        if (this.knows(u, 'scour')) this.hurt(f, this.roll(2, 6));
      }
    } else if (ab === 'missile') {
      this.missiles(u, t);
    } else if (ab === 'mirror') {
      u.images = 3;
      this.emit('aura', { u: u.id, t: u.id, c: 'b8d0ff', fx: 'mirror', s: 'mirror' });
      say(u, 'Three images');
    } else if (ab === 'haste' || ab === 'speed') {
      this.emit('aura', { u: u.id, t: t.id, c: 'ffe08a', fx: 'haste', s: 'haste' });
      say(t, 'Hasted!');
      if (t.acted) {
        this.fresh(t);
        if (t.held) t.held = 0;
      } else {
        t.extra = 1;
        t.passed = false;
      }
      // A Potion of Speed lasts longer than the spell.
      t.quick = Math.max(t.quick || 0, ab === 'speed' ? 2 : 1);
    } else if (ab === 'sleep') {
      this.emit('shot', { u: u.id, to: [x, y], hit: 1, kind: 'dust' });
      for (const h of F.hits) {
        const f = this.unit(h.id);
        f.asleep = this.knows(u, 'extend') ? 6 : 3;
        say(f, 'Asleep');
      }
    } else if (ab === 'kick') {
      const [i, j] = F.roll.at(-1),
        s = F.struck && this.unit(F.struck);
      this.emit('melee', { u: u.id, to: [x, y], hit: 1 });
      delete this.props[[x, y]];
      this.emit('roll', { path: F.roll, into: s ? [s.x, s.y] : null });
      if (F.fiery) {
        this.props[[i, j]] = 'barrel';
        this.explode(i, j);
      } else {
        this.emit('crash', { x: s ? s.x : i, y: s ? s.y : j });
        if (s) this.hurt(s, this.roll(1, 6, 2));
        if (!this.over) this.soak(F.tiles, 'grease');
      }
    } else if (ab === 'ready') {
      u.ready = 1;
      // The picture only follows what is emitted. Without this the crossed swords were missing until something else happened.
      this.emit('aura', { t: u.id, c: 'f0c050', hear: 'ready' });
    } else if (ab === 'defend') {
      u.guard = 1;
      this.emit('aura', { t: u.id, c: '9fd0ff', hear: 'defend' });
    } else if (ab === 'wick') this.kindle(x, y, u);
    else if (ab === 'seal') {
      this.seal--;
      this.emit('seal', { u: u.id });
      if (!this.seal) this.rest(this.foes.filter(f => f.risen));
      if (this.settled) this.win();
      else if (!this.seal) this.emit('banner', { s: 'No more will rise. Finish those who are left.', c: 'good' });
    }
    if (
      this.knows(u, 'hunt') &&
      u.acted &&
      !u.down &&
      u.chain !== this.round &&
      ab !== 'mark' &&
      this.units.some(f => f.dead && f.marked === 1) &&
      !this.over
    ) {
      u.chain = this.round;
      u.acted = false;
      say(u, 'The Hunt!');
    }
    for (const f of this.units) if (f.dead && f.marked) f.marked = 2;
    Feats.rung(this, u, A, was);
    Feats.done(this, u, ab, A, t, { dead: gone, free, kept, healed: this.heroes.filter((h, i) => h.hp > hurt[i]) });
    if (free && !u.down) {
      // An action that was spent before the spell stays spent.
      if (!acted) u.acted = false;
      say(u, 'Quicken Spell');
    }
    if (this.knows(u, 'fleet') && (own || ['dagger', 'pin', 'volley'].includes(ab)) && !u.stuck) {
      u.left = Math.min(u.mv, u.left + 3);
      // The turn stays with them after the attack, and this says why.
      if (u.acted && !u.down && !this.over) say(u, 'Hit and Run');
    }
    if (u.acted && u.extra && !u.down) {
      u.extra = 0;
      this.fresh(u);
    }
    return true;
  }
  push(a, t, far = this.knows(a, 'ram') ? 4 : 2) {
    const dx = Math.sign(t.x - a.x),
      dy = Math.sign(t.y - a.y),
      path = [[t.x, t.y]];
    let slam = 0,
      fell = 0,
      into = null;
    for (let i = 0; i < far; i++) {
      const X = t.x + dx,
        Y = t.y + dy;
      if (inside(X, Y) && this.knows(a, 'ram')) into = this.at(X, Y);
      if (!inside(X, Y) || this.props[[X, Y]] || this.at(X, Y) || this.h[Y][X] - this.high(t) > 8) {
        slam = 1;
        break;
      }
      fell += Math.max(0, this.high(t) - this.h[Y][X] - 8);
      t.x = X;
      t.y = Y;
      t.stuck = 0;
      path.push([X, Y]);
      const s = this.surf[[X, Y]];
      if (s && s.k !== 'fire') break;
    }
    if (path.length > 1) this.emit('push', { t: t.id, path });
    if (fell) {
      this.emit('txt', { t: t.id, s: 'Falls!', c: 'bad' });
      t.prone = 1;
      this.hurt(t, this.roll(1, 6, 2));
    }
    if (slam && !t.dead) {
      this.emit('txt', { t: t.id, s: 'Slammed', c: 'bad' });
      this.hurt(t, this.roll(1, 6));
      if (into?.side === 'foe') this.hurt(into, this.roll(1, 6, 2));
    }
    if (!t.dead && path.length > 1) this.touch(t);
  }
  /** Drags somebody closer, until they are beside whoever pulls or something is in the way. What burns or sticks on the floor catches them. */
  pull(a, t, n) {
    const path = [[t.x, t.y]];
    for (let i = 0; i < n && cheb(a, t) > 1; i++) {
      const X = t.x + Math.sign(a.x - t.x),
        Y = t.y + Math.sign(a.y - t.y);
      if (this.at(X, Y) || !this.canStep(t.x, t.y, X, Y)) break;
      t.x = X;
      t.y = Y;
      t.stuck = 0;
      path.push([X, Y]);
      const s = this.surf[[X, Y]];
      if (s && s.k !== 'fire') break;
    }
    if (path.length > 1) {
      this.emit('push', { t: t.id, path });
      this.emit('txt', { t: t.id, s: 'Pulled!', c: 'bad' });
      this.touch(t);
    }
  }
  /** Everybody who still has something to do before the enemies move. */
  get waiting() {
    return this.up.filter(h => !h.acted && !h.held && !h.passed);
  }
  /** Ends the turn of one person. The enemies move when nobody else is waiting, or with `hold` not before endTurn is called. */
  pass(u, hold = false) {
    if (this.side !== 'hero' || this.over || u.side !== 'hero') return false;
    u.passed = true;
    if (!hold && !this.waiting.length) this.endTurn();
    return true;
  }
  // ---- the enemy's turn ----
  endTurn() {
    if (this.side !== 'hero' || this.over) return;
    this.side = 'foe';
    this.emit('turn', { t: null });
    for (const h of this.heroes) {
      h.held = 0;
      if (h.still) h.still = '';
      h.extra = 0;
    }
    this.hammers();
    if (this.over) return;
    this.falter();
    if (this.foes.length) this.emit('banner', { s: this.foes.every(f => f.undead) ? 'The dead move' : 'The enemies move', c: 'bad' });
    for (const f of [...this.foes]) {
      if (this.over) return;
      if (!f.dead) this.foeTurn(f);
    }
    if (this.over) return;
    this.newRound();
  }
  /**
   * Once in a fight, when half of them have fallen, two six-sided dice are rolled for the nerve of the rest. Whoever has less of it than was rolled runs for a door.
   * Somebody charmed has not fallen, and does not run either: they do not remember whose side they were on.
   * `meek` is set by saga.js for rooms whose enemies have nothing to guard, so older fights never ask.
   */
  falter() {
    if (!this.meek || this.shaken || !this.band || this.units.filter(u => u.side === 'foe' && u.dead).length * 2 < this.band) return;
    const F = this.foes.filter(f => !f.charmed),
      L = F.filter(f => !f.boss && f.nerve);
    if (!L.length && F.length < this.foes.length) return;
    this.shaken = 1;
    if (!L.length) return;
    const a = 1 + this.int(6),
      b = 1 + this.int(6),
      run = L.filter(f => a + b > f.nerve);
    for (const f of run) {
      f.broken = 1;
      f.turned = 0;
    }
    const who = [];
    for (const f of F) {
      const nerve = f.boss ? 0 : f.nerve || 0,
        o = who.find(q => q.name === f.name && q.nerve === nerve);
      if (o) o.of++;
      else who.push({ name: f.name, nerve, of: 1, run: !!f.broken });
    }
    this.emit('nerve', { a, b, run: run.length, stay: F.length - run.length, who });
  }
  /** The squares beside the doors of the room, where somebody can get out. */
  get exits() {
    return (this.ways || [this.door]).map(([x, y]) => [Math.max(0, Math.min(GW - 1, x)), Math.max(0, Math.min(GH - 1, y))]);
  }
  /** Fire in front of `f`, towards `t`. A saving throw halves it. It needs two rounds for another breath. */
  breathe(f, t) {
    f.breathless = this.round + 3;
    const [a, b] = [t.x - f.x, t.y - f.y],
      L = this.area(f, 2.9).filter(([x, y]) => {
        const [c, d] = [x - f.x, y - f.y];
        return (c || d) && (a * c + b * d) / (Math.hypot(a, b) * Math.hypot(c, d)) > 0.7 && this.sees(f, { x, y });
      }),
      near = L.map(p => this.at(...p)).filter(q => q && !q.down),
      safe = this.saves(near, 'breath');
    this.emit('txt', { t: f.id, s: 'Breathes fire!', c: 'bad' });
    this.emit('flare', { tiles: L });
    for (const q of near) if (!this.over) this.hurt(q, Math.ceil(f.breath * (safe.has(q.id) ? 0.5 : 1)), 'fire', f);
    this.ignite(L);
  }
  /** Somebody who has lost their nerve runs for the closest door and is gone. Returns false if there is no way out, and then they fight on. */
  runaway(f) {
    const out = ([x, y]) => cheb(f, { x, y }) <= 1,
      gone = () => {
        f.dead = true;
        f.fled = 1;
        this.emit('gone', { t: f.id });
        if (this.settled) this.win();
        return true;
      };
    if (this.exits.some(out)) return gone();
    if (f.left < 1) return true;
    const G = this.reach(f, 60),
      R = this.reach(f);
    let go = null,
      best = 1e9;
    for (const [x, y] of this.exits)
      for (const [a, b] of [[0, 0], ...N8]) {
        const k = [x + a, y + b],
          d = G.D[k];
        if (d !== undefined && G.ok(...k) && d < best) {
          best = d;
          go = k;
        }
      }
    if (!go) return false;
    const path = G.path(...go);
    let n = 0;
    path.forEach(([x, y], i) => {
      if (R.ok(x, y)) n = i + 1;
    });
    if (!n) return false;
    if (this.walk(f, R.path(...path[n - 1])) && !f.dead && this.exits.some(out)) return gone();
    return true;
  }
  /** A Ringing Hammer strikes by itself. It takes nothing from whoever called it: not their hiding place, and not their first attack. */
  hammers() {
    for (const h of this.up) {
      if (!h.hammer) continue;
      h.hammer--;
      const t = this.foes
        .filter(f => !f.charmed && far(h, f) <= ABIL.spirit.range + 0.3 && this.sees(h, f))
        .sort((a, b) => far(h, a) - far(h, b))[0];
      if (!t) continue;
      const { hidden, first } = h;
      h.hidden = 0;
      h.first = 1;
      this.strike(h, t, 'spirit');
      h.first = first;
      if (!h.down) h.hidden = hidden;
      if (this.over) return;
    }
  }
  /**
   * A boss marks the floor on one turn, and it bursts at the start of his next: round somebody, in a line, or in a ring that is safe close by. `more` holds
   * the middles of further bursts. Returns whether he has marked it now.
   */
  doomTurn(f) {
    if (this.hush) return false;
    if (this.doom) {
      const { x, y, tiles, more = [] } = this.doom,
        n = this.edge?.boss.doom || 3;
      this.doom = null;
      for (const p of [{ x, y }, ...more]) this.emit('boom', { u: f.id, ...p, rad: 1.8, cold: 1 });
      for (const p of tiles) {
        const q = this.at(...p);
        if (q && q.side === 'hero' && !q.down) this.hurt(q, this.roll(n, 6), 'hit', f);
      }
      return false;
    }
    const prey = this.up,
      D = prey
        .map(h => [prey.filter(o => cheb(o, h) <= 1).length + this.r() * 0.5, h])
        .sort((a, b) => b[0] - a[0])
        .map(q => q[1]),
      c = D[0];
    if (!c) return false;
    const [L, at, more = []] = this.markOf(f, c, D),
      seen = new Set();
    this.doom = {
      x: at.x,
      y: at.y,
      ...(more.length ? { more } : {}),
      tiles: L.filter(p => inside(...p) && !this.props[p] && !seen.has(p.join()) && seen.add(p.join())),
    };
    this.emit('doom', { u: f.id });
    this.emit('txt', { t: f.id, s: 'The floor will burst!', c: 'bad' });
    return true;
  }
  /** Which squares a boss marks, as [squares, the middle, further middles]. `D` holds everybody, whoever has the most friends beside them first. */
  markOf(f, c, D) {
    const kind = f.doom || 'burst',
      wide = L =>
        L.flatMap(([x, y]) => [
          [x, y],
          [x + 1, y],
          [x, y + 1],
        ]);
    if (kind === 'line')
      return [
        [
          ...wide(this.ray(f, c)),
          ...(f.roused
            ? [
                ...this.ray(c, { x: c.x - (c.y - f.y), y: c.y + (c.x - f.x) }),
                ...this.ray(c, { x: c.x + (c.y - f.y), y: c.y - (c.x - f.x) }),
              ]
            : []),
        ],
        c,
      ];
    if (kind === 'cross') {
      const arms = p =>
          [-3, -2, -1, 0, 1, 2, 3].flatMap(i => [
            [p.x + i, p.y],
            [p.x, p.y + i],
          ]),
        o = f.roused && D.find(h => cheb(h, c) > 2);
      return [[...arms(c), ...(o ? arms(o) : [])], c, o ? [{ x: o.x, y: o.y }] : []];
    }
    if (kind === 'steps') {
      const L = D.slice(0, 3),
        under = h => (f.roused ? this.area(h, 1.5) : this.area(h, 1));
      return [L.flatMap(under), c, L.slice(1).map(h => ({ x: h.x, y: h.y }))];
    }
    if (kind === 'front') {
      // Towards whoever is closest, or the marks could reach nobody at all.
      const t = [...D].sort((a, b) => far(a, f) - far(b, f))[0];
      f.inward = f.roused && !f.inward;
      const s = f.inward ? -1 : 1;
      return [this.area(f, 4.3).filter(([x, y]) => ((x - f.x) * (t.x - f.x) + (y - f.y) * (t.y - f.y)) * s > 0), f];
    }
    if (kind === 'ring') {
      f.inward = f.roused && !f.inward;
      return [f.inward ? this.area(f, 2.5) : this.area(f, 3.7).filter(([x, y]) => far(f, { x, y }) > 1.6), f];
    }
    const o = f.roused && D.find(h => cheb(h, c) > 2);
    return [[...this.area(c, 1.5), ...(o ? this.area(o, 1.5) : [])], c, o ? [{ x: o.x, y: o.y }] : []];
  }
  /** At half of his strength a boss fights in another way: see ROUSED in foes.js. Only in fights that have an `edge`, so that older ones end as they began. Returns whether he has vanished. */
  rouse(f) {
    if (!this.edge || f.roused || f.hp * 2 > f.max || this.helpless(f)) return false;
    f.roused = 1;
    Object.assign(f, ROUSED[f.kind]?.set);
    this.emit('rouse', { u: f.id, t: f.id, s: (OTHER[f.kind]?.doom === f.doom ? OTHER : ROUSED)[f.kind]?.s || '' });
    if (!ROUSED[f.kind]?.away) return false;
    const L = [];
    for (let y = 0; y < GH; y++)
      for (let x = 0; x < GW; x++)
        if (!this.props[[x, y]] && !this.at(x, y) && !this.surf[[x, y]])
          L.push([Math.min(...this.up.map(h => far(h, { x, y }))) + this.r() * 0.5, x, y]);
    const to = L.sort((a, b) => b[0] - a[0])[0];
    if (!to) return false;
    const from = [f.x, f.y];
    f.stuck = 0;
    f.x = to[1];
    f.y = to[2];
    this.emit('vanish', { u: f.id, t: f.id, from, to: [f.x, f.y] });
    return true;
  }
  foeTurn(f) {
    this.emit('turn', { t: f.id });
    let still = false;
    if (f.boss) {
      const gone = this.rouse(f);
      still = (this.doomTurn(f) && ['ring', 'front'].includes(f.doom)) || gone;
      if (this.over) return;
    }
    if (f.mend && !f.burned && !f.acid) this.mend(f, f.mend);
    f.burned = Math.max(0, (f.burned || 0) - 1);
    if (f.knit && !this.helpless(f) && !f.charmed && !f.broken && !f.turned) {
      const o = this.foes
        .filter(q => q !== f && !q.boss && !q.charmed && q.hp < q.max && far(q, f) <= 4.3)
        .sort((p, q) => q.max - q.hp - (p.max - p.hp))[0];
      if (o) this.mend(o, f.knit);
    }
    if (f.call && this.round <= LAST_TOLL && !this.helpless(f) && this.round % 3 === 0 && this.foes.length < 11 && !this.at(...this.door))
      this.emit('rise', { t: this.foe(f.call, ...this.door).id });
    if (this.surf[[f.x, f.y]]?.k === 'fire') {
      this.scorch(f, this.roll(1, 6));
      if (f.dead) return;
    }
    if (f.holy) {
      f.holy--;
      this.hurt(f, 4);
      if (f.dead) return;
    }
    if (f.acid) {
      f.acid--;
      this.hurt(f, this.roll(2, 6), 'acid');
      if (f.dead) return;
    }
    if (f.held) {
      f.held--;
      return;
    }
    if (f.kneel) {
      f.kneel = f.prone = 0;
      this.emit('txt', { t: f.id, s: 'Gets up', c: 'dim' });
      return;
    }
    if (f.asleep) {
      f.asleep--;
      return;
    }
    f.left = f.mv * (f.hasted ? 2 : 1);
    if (f.like) Mirror.choose(this, f);
    if (f.chill) {
      f.chill = 0;
      f.left /= 2;
    }
    if (f.prone) {
      f.prone = 0;
      f.left /= 2;
    }
    if (f.slowed) f.left /= 2;
    if (still) f.left = 0; // or the ring would not be round him any more, and the Abbot would walk back at once
    if (f.stuck) {
      if (this.pct(50)) {
        f.stuck = 0;
        delete this.surf[[f.x, f.y]];
        this.emit('txt', { t: f.id, s: 'Breaks free', c: 'dim' });
      } else {
        this.emit('txt', { t: f.id, s: 'Stuck', c: 'dim' });
        f.left = 0;
      }
    }
    if (f.broken && !f.charmed && this.runaway(f)) return;
    if (this.snuff(f)) return;
    const prey = f.charmed ? this.foes.filter(o => o !== f && !o.charmed) : this.up.filter(h => !h.hidden);
    if (f.turned) {
      f.turned--;
      const R = this.reach(f);
      let b = null,
        bd = -1;
      for (const k in R.D) {
        const [x, y] = k.split(',').map(Number),
          d = Math.min(...this.up.map(h => far(h, { x, y })));
        if (R.ok(x, y) && d > bd && !this.surf[k]) {
          bd = d;
          b = [x, y];
        }
      }
      if (b) this.walk(f, R.path(...b));
      return;
    }
    if (!prey.length) return;
    if (f.lurk) {
      if (f.hp === f.max && !prey.some(h => cheb(h, f) <= 3)) return;
      f.lurk = 0;
      this.emit('txt', { t: f.id, s: 'That is no chest!', c: 'bad' });
    }
    const swings = f.slowed ? 1 : (f.swings || 1) * (f.hasted ? 2 : 1),
      dared = prey.filter(h => h.challenge && far(h, f) <= 5.3),
      aims = dared.length ? dared : prey,
      R = f.left ? this.reach(f) : { D: { [[f.x, f.y]]: 0 }, ok: () => true, path: () => [] },
      avg = (f.dmg[0] * (f.dmg[1] + 1)) / 2 + f.dmg[2];
    let best = null,
      bs = -1e9;
    for (const k in R.D) {
      const [x, y] = k.split(',').map(Number);
      if (!R.ok(x, y)) continue;
      const p = { x, y };
      for (const t of aims) {
        if (f.range ? far(p, t) > f.range || !this.sees(p, t) : cheb(p, t) > 1 || Math.abs(this.h[y][x] - this.high(t)) > 8) continue;
        const o = this.odds(f, t, null, { from: p });
        let s =
          (o.p / 100) * Math.min(avg, t.hp) +
          (avg >= t.hp ? 3 : 0) +
          (t.beset === this.round ? this.edge?.keen || 0 : 0) -
          R.D[k] * 0.05 -
          (this.surf[k] ? 5 : 0) -
          (t.held && f.para ? 2 : 0) +
          (f.engulf ? 3 * (aims.filter(h => cheb(h, p) <= 1).length - 1) : 0) +
          this.r() * 0.8;
        if (f.range) s += this.shelter(x, y) * 0.5 + (this.h[y][x] ? 0.8 : 0) - (this.up.some(h => cheb(h, p) <= 1) ? 2 : 0);
        if (s > bs) {
          bs = s;
          best = { x, y, t };
        }
      }
    }
    if (f.hasted) f.hasted--;
    // What a copy of somebody can cast from where it stands, if that is better than its weapon.
    const deed = f.like && !f.charmed && Mirror.plan(this, f, aims);
    if (deed && deed.v > (best ? bs : 0)) return Mirror.cast(this, f, deed);
    if (best) {
      if (f.like) Mirror.shotWith(f);
      const there = this.walk(f, R.path(best.x, best.y));
      if (there && f.breath && !best.t.down && this.round >= (f.breathless || 0)) return this.breathe(f, best.t);
      if (there && !best.t.down)
        for (let i = 0; i < swings && !f.dead && !best.t.down && !best.t.dead && !this.over && (f.range || this.within(f, best.t)); i++)
          this.strike(f, best.t, null);
      // One that is large and soft reaches all round itself.
      if (f.engulf && !f.charmed)
        for (const h of this.up) if (h !== best.t && !h.hidden && !f.dead && !this.over && this.within(f, h)) this.strike(f, h, null);
      return;
    }
    // Nobody can be reached, so close in along the shortest way. Nobody can stand where somebody has fallen, so whoever made for that square stood still for good.
    const G = this.reach(f, 60, true);
    let go = null,
      gd = 1e9;
    for (const t of aims)
      for (const [a, b] of N8) {
        const d = G.D[[t.x + a, t.y + b]] + (this.at(t.x + a, t.y + b)?.down ? 99 : 0);
        if (d < gd) {
          gd = d;
          go = [t.x + a, t.y + b];
        }
      }
    if (!go || !f.left) return;
    const path = G.path(...go);
    let n = 0;
    path.forEach(([x, y], i) => {
      if (R.ok(x, y) && !this.surf[[x, y]]) n = i + 1;
    });
    if (n) {
      const [x, y] = path[n - 1];
      this.walk(f, R.path(x, y));
    }
  }
  /** Whether the bell still calls the dead. */
  get rings() {
    return this.goal !== 'slay' && this.seal > 0 && this.round <= LAST_TOLL;
  }
  /** Whether somebody stands beside the hourglass, so that its sand runs. */
  get kept() {
    return this.goal === 'glass' && !!this.beside(this.bell.x, this.bell.y);
  }
  /** A free square for somebody who rises: beside the bell, or as near to it as there is space when people stand all round it. */
  grave() {
    const free = [];
    let near = 1e9;
    for (let y = 0; y < GH; y++)
      for (let x = 0; x < GW; x++) {
        const d = cheb({ x, y }, this.bell);
        if (d > near || this.props[[x, y]] || this.at(x, y)) continue;
        if (d < near) {
          near = d;
          free.length = 0;
        }
        free.push([x, y]);
      }
    return free.length ? free[this.int(free.length)] : null;
  }
  /**
   * Somebody who is shut in behind tables, pillars and the fallen can neither reach an enemy nor be reached, and such a fight would never end.
   * When nobody has been hurt for three rounds, the enemies drag one of the fallen out of the way. `calm` is the round of the last wound.
   */
  drag() {
    this.calm ??= this.round;
    if (this.round - this.calm < 3 || !this.foes.length) return;
    for (const h of this.up) {
      const R = this.reach(h, 60),
        out = Object.keys(R.D).some(k => {
          const [x, y] = k.split(',').map(Number);
          return R.ok(x, y) && this.foes.some(f => cheb(f, { x, y }) <= 1);
        });
      const t = this.heroes.find(q => q.down && cheb(q, h) <= 1);
      if (out || !t) continue;
      let to = null;
      for (let y = 0; y < GH; y++)
        for (let x = 0; x < GW; x++) {
          if (this.props[[x, y]] || this.surf[[x, y]] || this.at(x, y)) continue;
          const d = far(t, { x, y });
          if (!to || d < to[0]) to = [d, x, y];
        }
      if (!to) continue;
      const path = [
        [t.x, t.y],
        [to[1], to[2]],
      ];
      t.x = to[1];
      t.y = to[2];
      this.emit('push', { t: t.id, path });
      this.emit('txt', { t: t.id, s: 'Dragged away', c: 'bad' });
      return;
    }
  }
  newRound() {
    this.emit('turn', { t: null });
    this.round++;
    for (const k in this.surf) if (--this.surf[k].t <= 0) delete this.surf[k];
    this.emit('surf');
    this.drag();
    if (this.kept && this.seal > 0) {
      this.seal--;
      this.emit('sand', { u: this.beside(this.bell.x, this.bell.y).id });
      if (!this.seal) {
        this.rest(this.foes);
        this.win();
        return;
      }
    }
    if (this.rings && --this.toll <= 0) {
      this.toll = 2;
      this.emit('toll');
      const p = this.foes.length < 11 && this.grave();
      if (p) {
        const f = this.foe(this.risen || 'skel', ...p);
        f.risen = 1;
        this.emit('rise', { t: f.id });
        if (this.surf[p]) this.touch(f);
      }
    }
    if (this.follows && this.round >= this.follows.round) this.follow();
    // Also on those who fell while the enemies moved, or The Hunt would answer to a mark of an earlier round.
    for (const f of this.units) f.marked = 0;
    for (const f of this.foes) {
      for (const k of ['charmed', 'blind', 'slowed', 'dazed', 'blessed']) if (f[k]) f[k]--;
    }
    if (this.prayed) this.prayed--;
    this.side = 'hero';
    for (const u of this.up) {
      this.fresh(u);
      if (u.quick) {
        u.quick--;
        u.extra = 1;
      }
      if (u.chill) {
        u.chill = 0;
        u.numb = Math.floor(u.left / 2);
        u.left = Math.ceil(u.left / 2);
      }
      u.challenge = u.ready = u.guard = 0;
      for (const k in u.cd) if (u.cd[k]) u.cd[k]--;
      if (u.blessed) u.blessed--;
      if (u.regen && u.hp < u.max) {
        const n = Math.min(u.regen, u.max - u.hp);
        u.hp += n;
        this.emit('heal', { t: u.id, n });
      }
      if (this.surf[[u.x, u.y]]?.k === 'fire') this.scorch(u, this.roll(1, 6));
      if (u.acid && !u.down) {
        u.acid--;
        this.hurt(u, this.roll(2, 6), 'acid');
      }
      if (u.venom && !u.down) {
        u.venom--;
        this.hurt(u, u.sting, 'venom');
      }
      if (u.down) continue;
      if (u.prone) {
        u.prone = 0;
        u.left = Math.ceil(u.left / 2);
      }
      if (u.stuck) {
        if (this.pct(60)) {
          u.stuck = 0;
          delete this.surf[[u.x, u.y]];
          this.emit('txt', { t: u.id, s: 'Breaks free', c: 'good' });
        } else u.left = 0;
      }
      if (u.held) {
        u.left = 0;
        u.acted = true;
      }
    }
    if (!this.over) this.emit('banner', { s: 'Your turn', c: 'good' });
  }
}

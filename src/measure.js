// The numbers of a fight by the rules of the pixel version: people, enemies, how strong the enemies are, and experience.
// A game follows them when its difficulty is one of `STRENGTH`, as every new one does. One that was begun with a difficulty of `DIFF` in data.js keeps
// the older rules until it ends.
import { FOES } from '../pixel/foes.js';
import { needOf } from '../pixel/rules.js';
import { STRENGTHS, GENTLE, ORDINARY, STRONGER, edgeOf } from '../pixel/danger.js';
import { WEAPONS, mayUse } from '../pixel/weapons.js';
import { TOP_LEVEL, xpFor } from '../pixel/party.js';
import { isA, isPair } from '../pixel/classes.js';
import { sheet, ROUND } from './sheet.js';
import { knows } from './talents.js';

const named = (k, tough) => {
  const q = STRENGTHS.find(s => s.k === tough);
  return [k, { n: q.n, d: q.d, tough, dmg: 1, hp: 1, xp: 1, maxHP: false }];
};
/** What takes the place of `DIFF` in data.js. Nobody dies for good in any of them. */
export const STRENGTH = Object.fromEntries([named('gentle', GENTLE), named('ordinary', ORDINARY), named('stronger', STRONGER)]);

// ---- people ----
/** Which weapon of the pixel version each one here is. */
export const SAME = {
  dagger: 'dirk',
  shortsword: 'short',
  longsword: 'sword',
  broadsword: 'broad',
  scimitar: 'scimitar',
  bastard: 'bastard',
  greatsword: 'great',
  halberd: 'halberd',
  handaxe: 'axe',
  battleaxe: 'axe',
  club: 'club',
  mace: 'mace',
  hammer: 'hammer',
  morningstar: 'morning',
  flail: 'flail',
  staff: 'staff',
  shortbow: 'bow',
  longbow: 'longbow',
  sling: 'sling',
  dart: 'darts',
  ...Object.fromEntries(
    [
      'spear',
      'trident',
      'pike',
      'lucerne',
      'bo',
      'whip',
      'stiletto',
      'composite',
      'crossbow',
      'handbow',
      'knives',
      'javelins',
      'blowgun',
      'staffsling',
    ].map(k => [k, k]),
  ),
};
/** Whether a weapon of the pixel version leaves no hand for a shield. */
export const handsFull = k => !!(WEAPONS[k]?.both || WEAPONS[k]?.range);
/** Makes somebody from the older rules one of these. Levels end sooner here, and experience is counted on another scale. */
export function adopt(ch) {
  if (ch.measured) return ch;
  ch.measured = 1;
  ch.level = Math.min(TOP_LEVEL, ch.level);
  ch.rolls = ch.rolls.slice(0, ch.level);
  ch.xp = xpFor(ch.cls, ch.level);
  ch.drained = 0;
  return ch;
}
export const nextAt = ch => xpFor(ch.cls, ch.level + 1) ?? Infinity;
/** What somebody wears counts for its bonus. What kind of armour it is only shows. */
const WORN = ['armor', 'off', 'helm'];
/**
 * The numbers of `ch`, in the form of `derive` in rules.js. `was` is what the older rules say, and `bare` the same without spells and talents:
 * the difference is what those are worth, until spells and talents have numbers of their own. `sum` adds up a property of everything worn.
 */
export function measured(ch, was, bare, sum, base, buffs) {
  const E = ch.equip,
    k = SAME[E.main?.base],
    plus = E.main?.plus || 0,
    off = E.off && base(E.off).t === 'shield' && !handsFull(k) ? E.off : null;
  const P = sheet({
    cls: ch.cls,
    race: ch.race,
    ab: was.ab,
    level: ch.level,
    rolls: ch.rolls,
    talents: [],
    finds: [],
    plus: { w: plus, a: 0 },
    wep: k && mayUse(ch.cls, k) ? k : undefined,
  });
  const W = P.main,
    w = E.main ? was.w : null,
    more = q => was[q] - bare[q],
    armour = WORN.reduce((n, s) => n + ((s === 'off' ? off : E[s])?.plus || 0), 0) + sum('ac');
  // Magical Shield sets an armour class in the older rules. Here it is worth as much as in the pixel version.
  const spells = buffs.shield ? -2 : more('ac');
  const arm = w
    ? {
        ...w,
        ...WEAPONS[W.k],
        n: w.n,
        d: W.d,
        dl: W.d,
        range: W.range,
        reach: W.reach - 1,
        rof: 0,
        hands: w.range || handsFull(k) ? w.hands : 1,
      }
    : { ...was.w, reach: 0 };
  const ac = P.ac - armour + spells;
  return {
    ...was,
    lv: P.lv,
    ac,
    acShot: buffs.shield ? ac - 6 : ac,
    thac0: P.thac0,
    offhand: knows(ch, 'blades') && was.offhand?.item === E.main ? was.offhand : null,
    spec: false,
    helm: false,
    mind: 0,
    poison: 0,
    // Bare hands are for somebody who has lost everything.
    hit: (w ? W.hit : P.mind.hit) + sum('hit') + more('hit'),
    dmg: (w ? W.dmg : 0) + sum('dmg') + more('dmg'),
    // With two classes, the cantrips go by Intelligence and the weapon does not.
    ...(isPair(ch.cls) && isA(ch, 'mage') && { arc: P.mind.hit + sum('hit') + more('hit') }),
    w: arm,
    again: w && W.again ? W.again.dmg - W.dmg : 0,
    // Spells of a mage are harder to resist with a better weapon. One with a name of its own says what it does.
    pow: sum('pow') + (isA(ch, 'mage') && !E.main?.uniq ? plus : 0),
    apr: ((W.again && w ? 2 : 1) / (sum('endless') ? 1 : W.wait)) * (buffs.haste ? 2 : 1) * (buffs.slow ? 0.5 : 1) + (was.quick ? 0.5 : 0),
    maxhp: P.maxhp + sum('hp') + more('maxhp'),
    saves: P.saves.map((n, i) => Math.max(2, n - sum('save') + was.saves[i] - bare.saves[i])),
    speed: (1 + sum('speed')) * (buffs.haste ? 1.35 : 1) * (buffs.slow ? 0.55 : 1),
    pace: (P.speed + sum('speed')) * (buffs.haste ? 1.35 : 1) * (buffs.slow ? 0.55 : 1),
  };
}

// ---- enemies ----
/** The names here of enemies that have another one in the pixel version. */
export const HERE = {
  skel: 'skeleton',
  archer: 'skelarcher',
  guard: 'skelguard',
  sworn: 'cultist',
  hound: 'gravehound',
  hellhound: 'hound',
  marrow: 'grummoch',
};
const dice = ([n, s, p]) => `${n}d${s}${p ? '+' + p : ''}`;
/** What foes.js says that an enemy does, and combat.js here knows how to do. */
const DOES = [
  'swarm',
  'pall',
  'shove',
  'slow',
  'sing',
  'mend',
  'sear',
  'knit',
  'thin',
  'burst',
  'ignites',
  'fells',
  'haul',
  'breath',
  'engulf',
];
const from = (k, o = {}) => {
  const F = FOES[k];
  const own = Object.fromEntries(DOES.filter(q => F[q]).map(q => [q, F[q]]));
  // Whoever it calls, or falls apart into, has a name of its own here.
  for (const q of ['call', 'split']) if (F[q]) own[q] = HERE[F[q]] || F[q];
  return { hp: F.hp, ac: F.ac, thac0: F.thac0, sv: F.sv, at: [dice(F.dmg)], apr: F.swings || 1, squares: F.mv, ...own, ...o };
};
/** The numbers of every creature of `MONSTERS`. All of them are in the pixel version as well. */
export const NUMBERS = {
  rat: from('rat'),
  skeleton: from('skel'),
  skelarcher: from('archer'),
  skelguard: from('guard'),
  ghoul: from('ghoul'),
  cultist: from('sworn'),
  // Iron harms a wight here as it does there, and what it drains is hit points.
  wight: from('wight', { magicOnly: 0, silver: 0 }),
  // The three who mark the floor: see marks.js. What they do by the older rules they do not do here. Each is worth as much
  // experience as he was together with everybody whom he called.
  prior: from('prior', { xp: 1800 + 4 * 175, summon: 0, paralyse: 0 }),
  corvane: from('corvane', { xp: 6000 + 9 * 1400, summon: 0, spells: 0, slow: 1, ai: 'archer', range: 8, proj: 'frost', trail: '#9fdcff' }),
  founder: from('halvard', { xp: 15000 + 6 * 1200, summon: 0, toll: 0, magicOnly: 0, fireImm: 1 }),
  zombie: from('zombie'),
  monk: from('monk'),
  pall: from('pall'),
  doorward: from('doorward'),
  gravehound: from('hound'),
  chorister: from('chorister'),
  frost: from('frost'),
  tallow: from('tallow'),
  sexton: from('sexton'),
  heap: from('heap'),
  mender: from('mender'),
  shroud: from('shroud'),
  shadow: from('shadow', { magicOnly: 0 }),
  spiderling: from('spiderling', { poison: { dmg: 6, bonus: 0 } }),
  spider: from('spider', { poison: { dmg: 12, bonus: 0 } }),
  gnoll: from('gnoll'),
  gnollbow: from('gnollbow'),
  gnollchief: from('gnollchief'),
  // It knocks people down when it charges, and not with every blow.
  ogre: from('ogre', { fells: 0 }),
  // Its wounds close all the time here, and not at the start of its turn.
  troll: from('troll', { mend: 0 }),
  cube: from('cube'),
  jelly: from('jelly'),
  friar: from('friar'),
  bard: from('bard'),
  // What a copy has is taken from the person it shows: see oddrooms.js.
  copy: from('copy'),
  mimic: from('mimic'),
  ringer: from('ringer'),
  hound: from('hellhound'),
  revenant: from('revenant'),
  cinder: from('cinder'),
  stoker: from('stoker'),
  miner: from('miner'),
  iron: from('iron'),
  slag: from('slag'),
  hammerman: from('hammerman'),
  chainman: from('chainman'),
  // Its wounds close all the time as well, and it knocks people down with both fists.
  grummoch: from('marrow', { regen: 0 }),
};
/** A creature of the older rules with these numbers. `hd` stays, because Sleep and turning go by it. */
export const countAs = (k, M) => ({ ...M, ...NUMBERS[k], mv: NUMBERS[k].squares / ROUND });
export const foeSave = M => needOf(M.sv);

/** Mixed into Game. */
export const Measure = {
  /** Whether this game follows the rules of the pixel version. */
  get px() {
    return !!STRENGTH[this.diffId];
  },
  /** Whether nobody can die for good. */
  get safe() {
    return this.px || this.diff.maxHP;
  },
  /** For how many the enemies are made. Nobody has it easier alone. */
  headcount() {
    const n = this.party.filter(p => !p.dead).length;
    return n < 2 ? 4 : Math.min(4, n);
  },
  /** What this level and the difficulty add to an enemy. */
  toughness(f) {
    // A copy is as strong as the person, and neither the level nor the difficulty adds anything.
    if (f.mk === 'copy') return { hit: this.vet(), dmg: 0, hp: 1, more: 0 };
    const D = Math.max(1, this.depthNow()),
      n = this.headcount(),
      Q = edgeOf(this.diff.tough, D, n),
      E = f.boss ? Q.boss : Q,
      part = n => Math.round(n * EASE);
    // The same sum as `growOf` in pixel/saga.js.
    const grow = (1 + (this.diff.tough === STRONGER ? 0.15 * Math.max(0, D - 1) : 0.09 * Math.max(0, D - 2))) * (0.55 + 0.15 * (n - 1));
    return { hit: 1 + (D >> 1) + part(E.hit), dmg: part(E.dmg), hp: grow * (1 + (E.hp - 1) * EASE), more: 2 + D };
  },
  /** The hit points of an enemy at the start of a fight. */
  heartiness(f) {
    const T = this.toughness(f);
    return Math.max(1, Math.round((f.M.hp + T.more) * T.hp));
  },
  /** How far down the party is, or has been when it is in town. */
  depthNow() {
    return +this.levelId?.[1] || Math.max(0, ...Object.keys(this.levels || {}).map(k => +k[1] || 0));
  },
  /** What an amount of experience of the older rules is worth here. */
  award(n) {
    if (!this.px) return Math.round(n);
    const d = Math.max(1, this.depthNow()),
      v = this.levels?.['l' + d]?.v,
      share = (v < BORN[d] && FORMER[d]) || SHARE[d - 1];
    return Math.max(n > 0 ? 1 : 0, Math.round(n * share));
  },
  /** After a fight, whoever has fallen gets up with some of their hit points. The others catch their breath, unless the party only ran away. */
  breathe(won) {
    for (const p of this.party)
      if (!p.dead) {
        if (p.down) {
          p.down = false;
          p.deadT = 0;
          p.hp = Math.ceil(p.maxhp * 0.3);
          this.log(`${p.name} gets back up`, 'good');
        } else if (won) p.hp = Math.min(p.maxhp, p.hp + Math.ceil(p.maxhp * RESPITE));
      }
  },
};
/**
 * How much counts of what the difficulty adds for three or four people. A floor here holds about twice as many fights as one of the pixel version,
 * with less time to think in each of them. test/sim/table.mjs shows what a change does.
 */
export const EASE = 0.25;
/** The part of their hit points that people get back after a fight. */
export const RESPITE = 0.2;
/** How much of the older experience counts on each level, so that a party has the level that it has at the same point of the pixel version. */
const SHARE = [0.04, 0.042, 0.0408, 0.0205, 0.0161, 0.0506];
/** The same for levels from before the groups of the pixel version came to them, and the layout that brought those. */
const FORMER = { 1: 0.072, 3: 0.05, 4: 0.017, 5: 0.0161 },
  BORN = { 1: 9, 3: 10, 4: 10, 5: 11 };

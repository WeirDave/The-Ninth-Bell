// The rules engine: ability tables, hit numbers, saves, turning, thief skills.
// Pure logic with no rendering, so test/ can run it under node.
import { d, d20, clamp, rnd } from './util.js';
import { has, knows, TALENTS } from './talents.js';
import { BASES } from './items.js';
import { measured, nextAt, handsFull, SAME } from './measure.js';
import { mayUse } from '../pixel/weapons.js';
import { suits } from './pixfinds.js';
import { RACES as PEOPLES, CLASSES as TRADES, xpFor, wears } from '../pixel/party.js';
import { PAIRS, SHARED, partsOf, isPair, isA } from '../pixel/classes.js';

export const ABIL = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
export const ABIL_NAME = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
export const SAVE_NAME = ['Paralysis', 'Wands', 'Turning to stone', 'Blasts', 'Spells'];
export const SV = { DEATH: 0, ROD: 1, PETRI: 2, BREATH: 3, SPELL: 4 };

export const RACES = {
  human: {
    name: 'Human',
    adj: {},
    classes: ['fighter', 'paladin', 'ranger', 'cleric', 'thief', 'mage'],
    blurb:
      'Humans can belong to any class. The human families of this valley have been buried in the abbey grounds for generations, and now all of their ancestors are awake.',
  },
  elf: {
    name: 'Elf',
    adj: { dex: 1, con: -1 },
    classes: ['fighter', 'ranger', 'cleric', 'thief', 'mage'],
    blurb:
      'Elves gain +1 to hit with swords and bows, and often notice secret doors as they pass. They have a 90% resistance to sleep and charm spells, and the touch of a ghoul cannot paralyse them.',
  },
  halfelf: {
    name: 'Half-elf',
    adj: {},
    classes: ['fighter', 'ranger', 'cleric', 'thief', 'mage'],
    blurb: 'Half-elves have a 30% resistance to sleep and charm spells, and they sometimes notice secret doors as they pass.',
  },
  dwarf: {
    name: 'Dwarf',
    adj: { con: 1, cha: -1 },
    classes: ['fighter', 'cleric', 'thief'],
    blurb:
      'A dwarf with a high Constitution is better at resisting poison and spells. Dwarves know stonework, and are good at finding traps and hidden doors. Ogres and trolls suffer −4 to hit them.',
  },
  gnome: {
    name: 'Gnome',
    adj: { int: 1, wis: -1 },
    classes: ['fighter', 'cleric', 'thief', 'mage'],
    blurb:
      'A gnome with a high Constitution is better at resisting spells. Gnomes are good with locks and machinery, and gnolls, ogres and trolls suffer −4 to hit them.',
  },
  halfling: {
    name: 'Halfling',
    adj: { dex: 1, str: -1 },
    classes: ['fighter', 'cleric', 'thief'],
    blurb:
      'Halflings gain +1 to hit with slings and thrown weapons, and they move very quietly. A halfling with a high Constitution is better at resisting poison and spells.',
  },
};
export const CLASSES = {
  fighter: {
    name: 'Fighter',
    group: 'warrior',
    hd: 10,
    prime: ['str'],
    min: { str: 9 },
    xp: [0, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 250000, 500000],
    blurb:
      'Fighters have the best hit number and can wear the heaviest armour. They are the only class that can specialise in a weapon, which gives them +1 to hit, +2 damage and three attacks every two rounds. A fighter who specialises in bows gains +2 to hit at close range instead.',
  },
  paladin: {
    name: 'Paladin',
    group: 'warrior',
    hd: 10,
    prime: ['str', 'cha'],
    min: { str: 12, con: 9, wis: 13, cha: 17 },
    xp: [0, 2250, 4500, 9000, 18000, 36000, 75000, 150000, 300000, 600000],
    blurb:
      'Paladins gain +2 on every saving throw, and they can heal by laying on hands. Evil creatures suffer −1 to hit when they are near a paladin. From third level, a paladin can also turn the undead.',
  },
  ranger: {
    name: 'Ranger',
    group: 'warrior',
    hd: 10,
    prime: ['str', 'dex', 'wis'],
    min: { str: 13, dex: 13, con: 14, wis: 14 },
    xp: [0, 2250, 4500, 9000, 18000, 36000, 75000, 150000, 300000, 600000],
    blurb:
      'Rangers in light armour can fight with two weapons without any penalty. Each ranger has a sworn enemy, and gains +4 to hit it. Rangers can also track nearby enemies, which appear on the map.',
  },
  cleric: {
    name: 'Cleric',
    group: 'priest',
    hd: 8,
    prime: ['wis'],
    min: { wis: 9 },
    xp: [0, 1500, 3000, 6000, 13000, 27500, 55000, 110000, 225000, 450000],
    blurb:
      'A cleric is a priest who goes into battle. Clerics can heal the wounded, turn the undead and wear any armour, but they may only use blunt weapons. A cleric with a high Wisdom receives extra spells.',
  },
  thief: {
    name: 'Thief',
    group: 'rogue',
    hd: 6,
    prime: ['dex'],
    min: { dex: 9 },
    xp: [0, 1250, 2500, 5000, 10000, 20000, 40000, 70000, 110000, 160000],
    blurb:
      'Thieves can open locks, remove traps and hide in shadows. A backstab from hiding gains +4 to hit and does at least double damage.',
  },
  mage: {
    name: 'Mage',
    group: 'wizard',
    hd: 4,
    prime: ['int'],
    min: { int: 9 },
    xp: [0, 2500, 5000, 10000, 20000, 40000, 60000, 90000, 135000, 250000],
    blurb:
      'Mages wear no armour and have very few hit points, but in time they will command the most powerful magic of all. Every mage here is a specialist, with one extra spell of each level. They can also throw three darts in a round.',
  },
};
/** The six classes that stand alone, in the order of the list. */
export const SINGLE = Object.keys(CLASSES);
for (const k in RACES) RACES[k].classes.push(...PEOPLES[k].classes.filter(isPair));
// Two classes at once. The words and who may have them are the pixel version's, and everything else follows from the two halves.
for (const id of PAIRS) {
  const [a, b] = partsOf(id).map(c => CLASSES[c]);
  CLASSES[id] = {
    name: TRADES[id].name,
    hd: (a.hd + b.hd) / 2,
    prime: TRADES[id].prime,
    min: TRADES[id].min,
    xp: a.xp.map((n, i) => Math.max(n, b.xp[i]) * SHARED),
    blurb: TRADES[id].about,
  };
}
/** The groups of somebody's class or classes. Hit numbers and saving throws go by the best of them. */
const groupsOf = cls => partsOf(cls).map(c => CLASSES[c].group);
/** Whether somebody belongs to one of these groups, with either half: 'warrior', 'priest', 'rogue' or 'wizard'. */
export const inGroup = (ch, ...L) => groupsOf(ch.cls).some(g => L.includes(g));
/** The classes of somebody that cast spells from memory. Each has cantrips, slots and a list of its own, and every spell says in `cls` which of them it belongs to. */
export const castersOf = cls => partsOf(cls).filter(c => c === 'mage' || c === 'cleric');
/** The spells of each level that one half can memorise. `st.slots` is enough for one caster. Somebody with two has them apart in `st.split`, and `st.slots` is the sum. */
export const slotsOf = (st, kind) => st.split?.[kind] || st.slots;
export const ALIGN = ['Lawful Good', 'Neutral Good', 'Chaotic Good', 'Lawful Neutral', 'True Neutral', 'Chaotic Neutral'];
export const SPECS = { sword: 'Swords', axe: 'Axes', blunt: 'Maces and hammers', great: 'Two-handed weapons', bow: 'Bows' };

/** What somebody can specialise in. A cleric's vows hold for the other half as well. */
export const specsFor = (cls, race) =>
  Object.keys(SPECS).filter(k => !(k === 'great' && ['halfling', 'gnome'].includes(race)) && !(isA({ cls }, 'cleric') && k !== 'blunt'));

// ---- ability tables ------------------------------------------------------
export function strRow(s, ex = 0) {
  // [hit, dmg, open doors, bend bars]
  if (s <= 3) return [-3, -1, 2, 0];
  if (s <= 5) return [-2, -1, 3, 0];
  if (s <= 7) return [-1, 0, 4, 0];
  if (s <= 9) return [0, 0, 5, 1];
  if (s <= 11) return [0, 0, 6, 2];
  if (s <= 13) return [0, 0, 7, 4];
  if (s <= 15) return [0, 0, 8, 7];
  if (s === 16) return [0, 1, 9, 10];
  if (s === 17) return [1, 1, 10, 13];
  if (s === 18) {
    if (!ex) return [1, 2, 11, 16];
    if (ex <= 50) return [1, 3, 12, 20];
    if (ex <= 75) return [2, 3, 13, 25];
    if (ex <= 90) return [2, 4, 14, 30];
    if (ex <= 99) return [2, 5, 15, 35];
    return [3, 6, 16, 40];
  }
  if (s === 19) return [3, 7, 16, 50];
  if (s === 20) return [3, 8, 17, 60];
  if (s === 21) return [4, 9, 17, 70];
  return [4, 10, 18, 80];
}
const dexMissile = x => (x <= 3 ? -3 : x === 4 ? -2 : x === 5 ? -1 : x < 16 ? 0 : x === 16 ? 1 : x < 19 ? 2 : 3);
const dexAC = x => (x <= 3 ? 4 : x === 4 ? 3 : x === 5 ? 2 : x === 6 ? 1 : x < 15 ? 0 : x === 15 ? -1 : x === 16 ? -2 : x === 17 ? -3 : -4);
const conHP = (x, warrior) => (x <= 3 ? -2 : x <= 6 ? -1 : x < 15 ? 0 : x === 15 ? 1 : x === 16 ? 2 : warrior ? Math.min(x, 19) - 14 : 2);
const wisSave = x => (x <= 3 ? -3 : x === 4 ? -2 : x <= 7 ? -1 : x < 15 ? 0 : Math.min(4, x - 14));
export const learnPct = x => ({ 9: 35, 10: 40, 11: 45, 12: 50, 13: 55, 14: 60, 15: 65, 16: 70, 17: 75, 18: 85 })[x] ?? (x > 18 ? 95 : 0);
export const reaction = x => (x <= 3 ? -5 : x <= 5 ? -3 : x <= 7 ? -1 : x < 13 ? 0 : [1, 2, 3, 5, 6, 7][Math.min(18, x) - 13]);
const wisBonus = x => {
  const b = [0, 0, 0, 0, 0];
  if (x >= 13) b[0]++;
  if (x >= 14) b[0]++;
  if (x >= 15) b[1]++;
  if (x >= 16) b[1]++;
  if (x >= 17) b[2]++;
  if (x >= 18) b[3]++;
  return b;
};

// ---- class tables ----------------------------------------------------------
export function thac0(group, lv) {
  return {
    warrior: 21 - lv,
    priest: 20 - 2 * Math.floor((lv - 1) / 3),
    rogue: 20 - Math.floor((lv - 1) / 2),
    wizard: 20 - Math.floor((lv - 1) / 3),
  }[group];
}
const SAVES = {
  warrior: [
    [2, 14, 16, 15, 17, 17],
    [4, 13, 15, 14, 16, 16],
    [6, 11, 13, 12, 13, 14],
    [8, 10, 12, 11, 12, 13],
    [10, 8, 10, 9, 9, 11],
    [99, 7, 9, 8, 8, 10],
  ],
  priest: [
    [3, 10, 14, 13, 16, 15],
    [6, 9, 13, 12, 15, 14],
    [9, 7, 11, 10, 13, 12],
    [99, 6, 10, 9, 12, 11],
  ],
  rogue: [
    [4, 13, 14, 12, 16, 15],
    [8, 12, 12, 11, 15, 13],
    [99, 11, 10, 10, 14, 11],
  ],
  wizard: [
    [5, 14, 11, 13, 15, 12],
    [10, 13, 9, 11, 13, 10],
    [99, 11, 7, 9, 11, 8],
  ],
};
const baseSaves = (cls, lv) =>
  groupsOf(cls)
    .map(g => SAVES[g].find(r => lv <= r[0]).slice(1))
    .reduce((a, b) => a.map((n, i) => Math.min(n, b[i])));
const MSLOT = [[1], [2], [2, 1], [3, 2], [4, 2, 1], [4, 2, 2], [4, 3, 2, 1], [4, 3, 3, 2], [4, 3, 3, 2, 1], [4, 4, 3, 2, 2]];
const CSLOT = [[1], [2], [2, 1], [3, 2], [3, 3, 1], [3, 3, 2], [3, 3, 2, 1], [3, 3, 3, 2], [4, 4, 3, 2, 1], [4, 4, 3, 3, 2]];
/** The spells a mage can add to the book on gaining a level, highest first. Every mage knows the cantrips already. */
export const spellChoices = (S, known, max) =>
  Object.keys(S)
    .filter(k => S[k].cls === 'mage' && S[k].lvl > 0 && S[k].lvl <= max && !known.includes(k))
    .sort((a, b) => S[b].lvl - S[a].lvl);
/** The level at which a mage next gains a higher level of spells. */
export const nextSpells = lv => {
  const n = MSLOT[Math.min(10, lv) - 1].length,
    i = MSLOT.findIndex(s => s.length > n);
  return i < 0 ? null : { at: i + 1, lvl: n + 1 };
};
export function spellSlots(cls, lv, ab, bonus = 0, half = false) {
  // Half a mage has half as many, but always one of every level that a mage could cast.
  if (cls === 'mage' && half) return MSLOT[Math.min(10, lv) - 1].map(n => Math.ceil((n + 1) / 2) + bonus);
  if (cls === 'mage') return MSLOT[Math.min(10, lv) - 1].map(n => n + 1 + bonus);
  if (cls === 'cleric') {
    const wb = wisBonus(ab.wis);
    return CSLOT[Math.min(10, lv) - 1].map((n, i) => n + (wb[i] || 0) + bonus);
  }
  return [];
}
// Turning: rows step down one place per undead rank, columns one per level.
const TURN = [20, 19, 16, 13, 10, 7, 4, 'T', 'T', 'D'];
export function turnTarget(lv, rank) {
  const i = 5 - rank + (lv - 1);
  return i < 0 ? null : TURN[Math.min(i, 9)];
}

function attacksPerRound(cls, lv, spec) {
  if (!inGroup({ cls }, 'warrior')) return 1;
  if (spec) return lv >= 7 ? 2 : 1.5;
  return lv >= 7 ? 1.5 : 1;
}
export const backstabMult = lv => (lv <= 4 ? 2 : lv <= 8 ? 3 : lv <= 12 ? 4 : 5);

const RSK = {
  dwarf: { ol: 10, ft: 15 },
  elf: { ol: -5, ms: 5, hs: 10, dn: 5 },
  gnome: { ol: 5, ft: 10, ms: 5, hs: 5, dn: 10 },
  halfelf: { hs: 5 },
  halfling: { ol: 5, ft: 5, ms: 10, hs: 15, dn: 5 },
};
// Dexterity: open locks, find and remove traps, move silently, hide in shadows.
const THIEF_DEX = {
  9: [-10, -10, -20, -10],
  10: [-5, -10, -15, -5],
  11: [0, -5, -10, 0],
  12: [0, 0, -5, 0],
  16: [5, 0, 0, 0],
  17: [10, 0, 5, 5],
  18: [15, 5, 10, 10],
  19: [20, 10, 15, 15],
};
export function thiefSkills(ch, ab, armorAC) {
  const lv = ch.level,
    r = RSK[ch.race] || {},
    dx = ab.dex;
  const [ol, ft, ms, hs] = THIEF_DEX[clamp(dx, 9, 19)] || [0, 0, 0, 0],
    k = lv - 1;
  const [am, as, al] = armorAC <= 7 ? [-20, -20, -10] : armorAC === 8 ? [0, 0, 0] : [10, 5, 0]; // studded leather, leather, no armour
  const c = v => clamp(Math.round(v), 5, 95),
    P = ch.pts || { ol: 18 + k * 8, ft: 18 + k * 8, ms: 12 + k * 7, hs: 12 + k * 7 };
  // 60 points at first level and 30 more at each level after it. The player shares them out, except in older saves.
  return {
    ol: c(10 + P.ol + (r.ol || 0) + ol + al),
    ft: c(5 + P.ft + (r.ft || 0) + ft + al),
    ms: c(10 + P.ms + (r.ms || 0) + ms + am),
    hs: c(5 + P.hs + (r.hs || 0) + hs + as),
    dn: c(15 + (r.dn || 0) + al),
  };
}

// ---- characters ------------------------------------------------------------
export function rollAbilities(r = rnd) {
  const o = {};
  for (const a of ABIL) {
    const x = [r.i(1, 6), r.i(1, 6), r.i(1, 6), r.i(1, 6)].sort((p, q) => q - p);
    o[a] = x[0] + x[1] + x[2];
  }
  return o;
}
export function qualifies(cls, race, ab) {
  if (!RACES[race].classes.includes(cls)) return false;
  return Object.entries(CLASSES[cls].min).every(([a, v]) => ab[a] + (RACES[race].adj[a] || 0) >= v);
}
// Roll until the character qualifies, the way everyone actually did it.
export function rollFor(cls, race, r = rnd) {
  let best = null;
  for (let i = 0; i < 4000; i++) {
    const ab = rollAbilities(r);
    const tot = ABIL.reduce((s, a) => s + ab[a], 0);
    if (tot < 70) continue;
    if (qualifies(cls, race, ab)) {
      // Each half of a pair needs a good score of its own.
      if (partsOf(cls).every(c => CLASSES[c].prime.some(p => ab[p] >= 14))) return ab;
      best = ab;
    }
  }
  if (best) return best;
  const ab = rollAbilities(r);
  for (const [a, v] of Object.entries(CLASSES[cls].min)) ab[a] = Math.max(ab[a], v - (RACES[race].adj[a] || 0));
  return ab;
}
export function makeCharacter({
  name,
  race,
  cls,
  sex = 'f',
  align = 'Neutral Good',
  ab,
  exStr,
  spec = null,
  look = {},
  level = 1,
  maxHP = false,
}) {
  const a = { ...ab };
  for (const [k, v] of Object.entries(RACES[race].adj)) a[k] = clamp(a[k] + v, 3, 19);
  const warrior = inGroup({ cls }, 'warrior'),
    specs = specsFor(cls, race);
  const ch = {
    name,
    race,
    cls,
    sex,
    align,
    ab: a,
    exStr: warrior && a.str === 18 && race !== 'halfling' ? exStr || d(100) : 0,
    spec: cls === 'fighter' ? spec || 'sword' : isA({ cls }, 'fighter') ? (specs.includes(spec) ? spec : specs[0]) : null,
    look,
    level: 1,
    xp: 0,
    rolls: [CLASSES[cls].hd],
    drained: 0,
    maxHP,
    equip: {},
    alt: {},
    known: [],
    memo: {},
    used: {},
    abilUsed: {},
  };
  while (ch.level < level) {
    ch.xp = CLASSES[cls].xp[ch.level];
    levelUp(ch);
  }
  return ch;
}
export const xpNext = ch => (ch.measured ? nextAt(ch) : (CLASSES[ch.cls].xp[ch.level] ?? Infinity));
/** The experience with which somebody has reached their level. */
export const xpAt = ch => (ch.measured ? xpFor(ch.cls, ch.level) : CLASSES[ch.cls].xp[ch.level - 1]) || 0;
export const canLevel = ch => ch.level < 10 && ch.xp >= xpNext(ch);
/** Levels that still roll a hit die. After that, hit points rise by a fixed amount with no Constitution bonus. */
const HIT_DICE = { warrior: 9, priest: 9, rogue: 10, wizard: 10 };
const diceOf = cls => Math.min(...groupsOf(cls).map(g => HIT_DICE[g]));
export function levelUp(ch) {
  const hd = CLASSES[ch.cls].hd;
  ch.level++;
  const r = ch.level > diceOf(ch.cls) ? (CLASSES[ch.cls].group === 'warrior' ? 3 : 2) : ch.maxHP ? hd : Math.max(Math.ceil(hd / 2), d(hd)); // never below half a die
  ch.rolls.push(r);
  return r;
}
export const primeBonus = ch => (!ch.measured && CLASSES[ch.cls].prime.every(p => ch.ab[p] >= 16) ? 1.1 : 1);

/** What everything that somebody wears adds up to in one property. */
export function propSum(ch, key) {
  let t = 0;
  for (const it of Object.values(ch.equip)) if (it && it.props && it.props[key]) t += it.props[key];
  return t;
}
function abilities(ch, buffs = {}) {
  const a = { ...ch.ab };
  let ex = ch.exStr;
  for (const it of Object.values(ch.equip)) if (it?.props) for (const k of ABIL) if (it.props[k]) a[k] += it.props[k];
  for (const it of Object.values(ch.equip))
    if (it?.props?.setStr && it.props.setStr > a.str) {
      a.str = it.props.setStr;
      ex = it.props.setEx || 0;
    } else if (it?.props?.setStr === 18 && a.str === 18) ex = Math.max(ex, it.props.setEx || 0);
  if (buffs.giant) {
    a.str = Math.max(a.str, 21);
    ex = 0;
  }
  if (buffs.weak) {
    a.str = Math.max(3, a.str - buffs.weak.n);
    if (a.str < 18) ex = 0;
  }
  if (a.str !== 18) ex = 0;
  return { ab: a, ex };
}
/** Everything combat and the character sheet need, computed from scratch. */
export function derive(ch, buffs = {}) {
  const was = older(ch, buffs);
  if (!ch.measured) return was;
  const quick = has(ch, 'quick');
  return measured(
    ch,
    { ...was, quick },
    older({ ...ch, tal: [], talents: [] }),
    k => propSum(ch, k),
    i => BASES[i.base],
    buffs,
  );
}
/** The same by the older rules, which every game still has. See measure.js for the others. */
function older(ch, buffs = {}) {
  const T = k => has(ch, k);
  const { ab, ex } = abilities(ch, buffs),
    E = ch.equip;
  const lv = Math.max(1, ch.level - (ch.drained || 0));
  const [sh, sd, open, bars] = strRow(ab.str, ex);
  const arm = E.armor ? BASES[E.armor.base] : null,
    armorAC = arm ? arm.ac : 10;
  let ac = armorAC - (E.armor?.plus || 0) + dexAC(ab.dex) - propSum(ch, 'ac');
  const off = E.off ? BASES[E.off.base] : null,
    main = E.main ? BASES[E.main.base] : null;
  if (off?.t === 'shield' && !(main?.hands === 2)) ac -= off.ac + (E.off.plus || 0);
  if (E.helm) ac -= E.helm.plus || 0;
  if (ch.style === 'shield' && off?.t === 'shield' && main?.hands !== 2) ac--;
  if (ch.style === 'single' && main && main.hands === 1 && !main.range && !off) ac -= 2;
  if (buffs.shield) ac = Math.min(ac, 4 + dexAC(ab.dex));
  if (buffs.blur) ac -= 2;
  if (T('ward')) ac = Math.min(ac, 6 + dexAC(ab.dex) - propSum(ch, 'ac'));
  if (T('shieldwall') && off?.t === 'shield') ac--;
  if (buffs.bless?.ac) ac--;
  if (buffs.wall) ac--;
  if (buffs.challenge) ac -= 3;
  if (buffs.holy) ac -= 3;
  if (buffs.cover) ac -= 2;
  if (buffs.defend) ac -= 4;
  if (buffs.slow?.full) ac += 4;
  if (buffs.prone || buffs.held) ac += 4;
  const w = main || { n: 'Fists', d: '1d2', dl: '1d2', sf: 1, type: 'B', hands: 1, grp: 'fist', range: 0 };
  const plus = E.main?.plus || 0;
  const spec = ch.spec && w.grp === ch.spec;
  const second = off?.t === 'weapon' ? E.off : null,
    own = (i, k) => i?.props?.[k] || 0;
  // What a weapon adds by itself counts for the hand that holds it. Everything else counts for both.
  let hit = plus + propSum(ch, 'hit') - own(second, 'hit'),
    dmg = plus + propSum(ch, 'dmg') - own(second, 'dmg');
  if (w.range) {
    hit += dexMissile(ab.dex);
    if (w.thrown) dmg += sd;
  } else {
    hit += sh;
    dmg += sd;
  }
  if (spec && !w.range) {
    hit += 1;
    dmg += 2;
  } // a bow specialist's bonus depends on the range, so strike() adds it
  if (ch.race === 'elf' && (w.grp === 'sword' || w.grp === 'bow')) hit++;
  if (ch.race === 'halfling' && (w.thrown || w.grp === 'sling')) hit++;
  if (buffs.guided) hit += 2;
  if (buffs.bless || buffs.aid) hit++;
  if (buffs.prayer) {
    hit++;
    dmg++;
  }
  if (buffs.curse) hit--;
  if (ch.bond) hit++;
  if (T('heavy') && !w.range) dmg += 2;
  if (T('aim') && w.range) {
    hit++;
    dmg += 2;
  }
  if (T('warpriest')) {
    hit += 2;
    dmg += 2;
  }
  if (knows(ch, 'steady') && w.range) hit += 2;
  let apr = (w.load && propSum(ch, 'endless') ? 1 : w.rof) || attacksPerRound(ch.cls, ch.level, spec);
  if (ch.style === 'great' && w.hands === 2 && !w.range) dmg++;
  if (ch.style === 'missile' && w.range) hit++;
  if (T('quick')) apr += 0.5;
  // With Two Blades, a hand that is free strikes with whatever is at the belt. It is as good as the first.
  let offhand = knows(ch, 'blades') && !E.off && main && !w.range && w.hands === 1 ? { base: w, item: E.main, hit, dmg } : null;
  if (off?.t === 'weapon' && !w.range && w.hands === 1) {
    const light = armorAC >= 7,
      free = isA(ch, 'ranger') && light,
      two = ch.style === 'two' ? 2 : 0,
      adj = Math.max(0, dexMissile(ab.dex));
    // The same as for the first hand, but for what belongs to each of the weapons.
    const swordArm = i => ch.race === 'elf' && i.grp === 'sword',
      trained = i => ch.spec && i.grp === ch.spec,
      swap = (k, n) => (E.off.plus || 0) + own(E.off, k) - plus - own(E.main, k) + ((trained(off) ? 1 : 0) - (spec ? 1 : 0)) * n;
    offhand = {
      base: off,
      item: E.off,
      hit: hit + swap('hit', 1) + (swordArm(off) ? 1 : 0) - (swordArm(w) ? 1 : 0) + (free ? (two ? 1 : 0) : Math.min(0, -4 + two + adj)),
      dmg: dmg + swap('dmg', 2),
    };
    if (!free) hit += Math.min(0, -2 + two + adj);
  }
  if (buffs.haste) apr *= 2;
  if (buffs.slow) apr /= 2;
  let hp = 0;
  const cb = conHP(ab.con, inGroup(ch, 'warrior')),
    dice = diceOf(ch.cls);
  for (let i = 0; i < lv; i++) hp += Math.max(1, ch.rolls[i] + (i < dice ? cb : 0));
  hp +=
    (T('tough') ? 2 : T('ward') ? 1 : 0) * lv +
    (knows(ch, 'tough') ? TALENTS.tough.hp : 0) +
    propSum(ch, 'hp') +
    (buffs.aid ? buffs.aid.n : 0);
  const sb =
    propSum(ch, 'save') +
    (ch.cls === 'paladin' ? 2 : 0) +
    (buffs.prayer ? 1 : 0) +
    (buffs.protection ? 2 : 0) +
    (buffs.aid ? 1 : 0) +
    (buffs.shield ? 1 : 0);
  const conb = ['dwarf', 'halfling', 'gnome'].includes(ch.race) ? Math.floor(ab.con / 3.5) : 0;
  const saves = baseSaves(ch.cls, lv).map((s, i) =>
    Math.max(2, s - sb - (i === 1 || i === 4 ? conb : 0) + (i === 3 ? Math.min(0, dexAC(ab.dex)) : 0)),
  );
  const slow = arm?.slow || 0,
    arts = castersOf(ch.cls);
  /** The spells of each level that one half can memorise. A talent counts for the half that it belongs to. */
  const slots = c =>
    spellSlots(c, lv, ab, propSum(ch, 'slots'), isPair(ch.cls)).map(
      (n, i) => n + (i < 3 ? (T(c === 'mage' ? 'memory' : 'devotion') ? 1 : 0) + (c === 'mage' && knows(ch, 'memory') ? 1 : 0) : 0),
    );
  const split = arts.length > 1 ? Object.fromEntries(arts.map(c => [c, slots(c)])) : null;
  return {
    ab,
    ex,
    lv,
    ac,
    armorAC,
    thac0: Math.min(...groupsOf(ch.cls).map(g => thac0(g, lv))),
    hit,
    dmg,
    apr,
    w,
    weaponItem: E.main || null,
    offhand,
    maxhp: Math.max(1, Math.round(hp)),
    saves,
    open,
    bars,
    spec,
    acShot: buffs.shield ? Math.min(ac, 3 + dexAC(ab.dex)) : ac,
    mind: wisSave(ab.wis),
    poison: ch.race === 'gnome' ? 0 : conb, // extra bonuses against spells that attack the mind, and against poison
    slots: split ? split.mage.map((n, i) => n + split.cleric[i]) : arts.length ? slots(arts[0]) : [],
    ...(split && { split }),
    speed: (1 + propSum(ch, 'speed')) * (1 - slow) * (buffs.haste ? 1.35 : 1) * (buffs.slow ? 0.55 : 1),
    skills: isA(ch, 'thief')
      ? (s => {
          if (T('deft')) for (const k of ['ol', 'ft', 'hs']) s[k] = Math.min(95, s[k] + 15);
          return s;
        })(thiefSkills(ch, ab, armorAC))
      : null,
    helm: !!E.helm && !BASES[E.helm.base].soft,
    regen: propSum(ch, 'regen'),
    mend: propSum(ch, 'mend'),
    pow: propSum(ch, 'pow'),
    fire: propSum(ch, 'fireRes'),
    free: propSum(ch, 'free') > 0,
  };
}
/** One attack roll. Descending AC; natural 1 always misses and natural 20 always hits. */
export function attackRoll(th, bonus, ac, r = rnd) {
  const n = d20(r),
    need = th - ac - bonus;
  return { n, bonus, need, hit: n === 20 || (n !== 1 && n >= need), crit: n === 20, fumble: n === 1 };
}
export function save(target, bonus = 0, r = rnd) {
  const n = d20(r);
  return { n, ok: n === 20 || (n !== 1 && n + bonus >= target), target: target - bonus };
}

/** Whether a weapon leaves no hand for anything else. The pixel version has its own answer, and people with its numbers go by that. */
export const needsBoth = (ch, base) => (ch.measured && SAME[base] ? handsFull(SAME[base]) : BASES[base]?.hands === 2);
/** What a character would be wearing after putting something on, and what would have to come off. */
export function putOn(ch, it, slot) {
  const B = BASES[it.base],
    E = { ...ch.equip },
    back = [];
  let s = slot || B.slot;
  if (B.t === 'ring') s = slot || (E.ring1 && !E.ring2 ? 'ring2' : 'ring1');
  if (s === 'off' && B.t === 'weapon' && (B.hands === 2 || B.range || !inGroup(ch, 'warrior', 'rogue'))) s = 'main';
  if (E[s]) back.push(E[s]);
  if (s === 'main' && needsBoth(ch, it.base) && E.off) {
    back.push(E.off);
    E.off = null;
  }
  if (s === 'off' && E.main && needsBoth(ch, E.main.base)) {
    back.push(E.main);
    E.main = null;
  }
  E[s] = it;
  return { E, back };
}
export function canUse(ch, it) {
  const b = BASES[it.base];
  if (!b) return true;
  // What comes from the pixel version keeps its rules, and so do the weapons that were only there, and everything in the hands of people with its numbers.
  const px = suits(it, ch);
  if (px !== null) return px;
  if (b.rare || (ch.measured && b.t === 'weapon' && SAME[it.base]))
    return mayUse(ch.cls, SAME[it.base]) && !(!ch.measured && b.big && ['halfling', 'gnome'].includes(ch.race));
  if (it.only && !isA(ch, ...it.only)) return false;
  // Either half may bring a weapon, but a cleric's vows hold for the other half as well. Armour is that of the half with the lighter one.
  if (isPair(ch.cls)) {
    if (b.t === 'weapon')
      return partsOf(isA(ch, 'cleric') ? 'cleric' : ch.cls).some(cls => canUse({ race: ch.race, cls }, { base: it.base }));
    if (b.t === 'armor') return canUse({ race: ch.race, cls: wears(ch.cls) }, { base: it.base });
    return partsOf(ch.cls).every(cls => canUse({ race: ch.race, cls }, { base: it.base }));
  }
  const c = ch.cls,
    g = CLASSES[c].group;
  if (b.t === 'weapon') {
    if (g === 'warrior') return !(['halfling', 'gnome'].includes(ch.race) && b.big);
    if (c === 'cleric') return b.type === 'B' && b.grp !== 'staffmage';
    if (c === 'mage') return ['dagger', 'staff', 'dart', 'sling'].includes(b.sub || b.grp);
    if (c === 'thief')
      return (
        (b.hands === 1 && ['sword', 'dagger', 'dart', 'sling', 'club'].includes(b.sub || b.grp) && !b.big && it.base !== 'scimitar') ||
        b.sub === 'shortbow' ||
        b.grp === 'staff'
      );
  }
  if (b.t === 'armor') {
    if (b.robe) return c === 'mage';
    if (c === 'mage') return false;
    if (c === 'thief') return b.ac >= 7 && !b.metal;
    return true;
  }
  if (b.t === 'shield') return g === 'warrior' || c === 'cleric';
  if (b.t === 'helm') return !(b.metal && (c === 'mage' || c === 'thief'));
  return true;
}

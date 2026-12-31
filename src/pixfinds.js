// What people carry in the pixel version, as things of this one, and the other way round. The names and the numbers are those of GEAR in
// pixel/rules.js. What a find does beside its numbers is said here in words that are true in this version.
import { GEAR, numberOf } from '../pixel/rules.js';
import { WEAPONS, mayUse } from '../pixel/weapons.js';
import { TOP } from '../pixel/treasure.js';
import { isA } from '../pixel/classes.js';
import { wears } from '../pixel/party.js';
import { SAME } from './measure.js';
import { BASES, mk } from './items.js';

/** How much faster somebody is for each square further that they walk in a turn of the pixel version. */
const SQUARE = 0.125;
/** Nobody counts squares here, so these say it in other words. */
const FAR = 'Whoever wears them walks about a quarter further in the same time.',
  FARTHER = 'Whoever wears them walks a little further in the same time.';
/**
 * The finds with a name of their own. `b` is what they are made from, `p` what they do besides the numbers in GEAR, `d` the words where those of the
 * pixel version would not be true here, and `v` what they are worth. The colour of the light round a weapon is `glow`.
 */
const NAMED = {
  sword2: { v: 3400 },
  cinder: { d: '+5% to hit, +1 damage and 1d6 fire damage.', glow: '#ff7a2a', v: 5200 },
  plate: { b: 'plate', v: 5800 },
  hedge: { v: 3600 },
  widow: { d: '+5% to hit. A Backstab multiplies the damage one extra time.', v: 3600 },
  boots: { b: 'boots', d: FAR, v: 3800 },
  vespers: { p: { turn: 2 }, d: '+10% to hit and +2 damage. Its bearer turns the undead like a cleric two levels higher.', v: 4200 },
  pilgrim: { b: 'amulet', d: 'In a fight, it heals 3 hit points every round.', v: 5400 },
  reader: { d: 'After every rest, each spell that a mage has memorised can be cast one more time.', v: 6000 },
  cloak: { b: 'cloak', v: 4800 },
  oath: { d: '+5% to hit, +1 damage, and Lay on Hands works one more time between rests.', v: 3800 },
  gravemark: { v: 7000 },
  rain: { v: 4300 },
  needle: { d: '+10% to hit, +2 damage and 1d6 fire damage.', glow: '#ff9a4a', v: 6000 },
  bellhammer: { v: 7000 },
  ashstaff: { v: 5600 },
  shadow: { b: 'leather', v: 3600 },
  chain: { b: 'chain', v: 3900 },
  slippers: { b: 'boots', d: `${FARTHER} Enemies hit 5% less often.`, v: 3400 },
  ring: { b: 'ringj', d: 'In a fight, it heals 2 hit points every round.', v: 4200 },
  gauntlets: { b: 'gloves', v: 5000 },
  lantern: {
    b: 'lantern',
    p: { turn: 2 },
    d: 'It hangs from the belt. After every rest, each memorised spell and prayer can be used one more time. A cleric also turns the undead like one of two levels higher.',
    v: 7500,
  },
  helm: { b: 'helm', v: 2400 },
  hood: { b: 'hood', v: 2000 },
  circlet: { b: 'circlet', v: 2600 },
  greaves: { b: 'greaves', v: 2200 },
  breeches: { b: 'leggings', d: FARTHER, v: 1800 },
  lowgate: { b: 'shield', v: 3600 },
  parry: { b: 'offknife', v: 2200 },
  steady: { b: 'ringj', v: 2000 },
  warding: { b: 'ringj', v: 2200 },
  // The finds of the last two levels.
  shortway: { b: 'boots', p: { free: 1 }, d: `${FAR} Nothing can hold, web or paralyse them.`, v: 7000 },
  casting: { b: 'plate', p: { burns: 1 }, v: 9000 },
  soot: { b: 'cloak', p: { soot: 1 }, v: 9500 },
  founder: {
    b: 'gloves',
    p: { shoves: 1 },
    d: '+3 damage with every blow. The first blow that hits in every round pushes the enemy back.',
    v: 8000,
  },
  tenth: { p: { rings: 1 }, d: '+10% to hit and +2 damage. Every blow also rings through all enemies beside the first, for 1d6.', v: 8500 },
  longshadow: { p: { shade: 1 }, v: 9500 },
  beads: { b: 'amulet', p: { beads: 1 }, v: 7000 },
  voices: { b: 'ringj', p: { voices: 1 }, v: 7000 },
  warden: {
    b: 'helm',
    p: { warden: 1 },
    d: 'Enemies hit 5% less often. Whenever a companion falls, the wearer moves faster and attacks twice as often for two rounds.',
    v: 7000,
  },
  quiver: { b: 'gloves', p: { endless: 1 }, d: '+2 damage. A crossbow is ready in every round.', v: 6500 },
};
/** What the armour that is rolled is made from. */
const SUIT = { plate: 'plate', mail: 'chain', studded: 'studded', leather: 'leather', robe: 'robe', shield: 'shield' };
/** The weapon here that is one of the pixel version. There are two axes here, and that one is the heavy one. */
const baseOf = k => (k === 'axe' ? 'battleaxe' : Object.keys(SAME).find(b => SAME[b] === k));

/** Which of the numbers in GEAR are a property here with the same meaning, whatever the find is. */
const LIKE = { regen: 'mend', all: 'all', pray: 'pray', pow: 'pow', triple: 'backstab' };
/** A find of the pixel version as a thing of this one. `pix` says which it is. */
export function itemOf(key) {
  const G = Object.hasOwn(GEAR, key) && GEAR[key];
  if (!G) return null;
  const N = NAMED[key],
    base = N?.b || (G.arm ? baseOf(G.arm) : SUIT[key.split('+')[0]]),
    t = BASES[base].t,
    // The number of a weapon is for hitting and for damage. On armour it is what counts for the armour class, and everything else has it as a property.
    plus = t === 'weapon' ? (G.hit === G.dmg && G.hit) || 0 : ['armor', 'shield', 'helm'].includes(t) ? G.ac || 0 : 0,
    p = {};
  for (const k in LIKE) if (G[k]) p[LIKE[k]] = G[k];
  if (G.mv) p.speed = G.mv * SQUARE;
  if (G.fire) p.fire = '1d6';
  if (G.more?.lay) p.lay = G.more.lay;
  if (t !== 'weapon' || !plus) for (const k of ['hit', 'dmg']) if (G[k]) p[k] = G[k];
  if (G.ac && (t === 'weapon' || !plus)) p.ac = G.ac;
  const glow = N?.glow || (G.fire && '#ff7a2a');
  return mk(base, {
    pix: key,
    plus,
    name: G.n,
    props: { ...p, ...N?.p },
    value: N?.v || BASES[base].price + plus * plus * 700 + 300 + (G.fire ? 1400 : 0) + (G.arm && G.ac ? 1000 : 0) + (G.mv ? 800 : 0),
    desc: N?.d || (G.mv ? G.d.replace('Moves one square further', 'Its bearer walks a little further in the same time') : G.d),
    ...(N && { uniq: true }),
    ...(glow && { glow }),
  });
}
/**
 * An ordinary weapon of the pixel version, with what the smith there has done to it. `own` keeps it apart from one that was found with the same
 * number. Nobody counts arrows here, so `shot` only waits for the way back.
 */
export function armOf({ k, plus = 0, shot }) {
  const base = baseOf(WEAPONS[k] ? k : 'sword'),
    n = Math.max(0, Math.min(TOP, plus | 0));
  return mk(base, {
    plus: n,
    ...(n && { name: `${BASES[base].n} +${n}`, value: BASES[base].price + n * n * 700 + 300 }),
    own: 1,
    ...(shot && { shot }),
  });
}

/** What the things with a name of this version are in the other one, where the two have the same story or do nearly the same. */
const KIN = {
  cinder: 'cinder',
  widow: 'widow',
  vespers: 'vespers',
  shortwatch: 'hedge',
  ash: 'reader',
  founderplate: 'plate',
  pilgrim: 'pilgrim',
  speedb: 'boots',
  elvenb: 'slippers',
  ogre: 'gauntlets',
  regen: 'ring',
  prot1: 'warding',
  prot2: 'warding',
  cloakp: 'cloak',
  cloake: 'cloak',
  crownhelm: 'helm',
};
/** Which armour that is rolled is most like a kind of this version, and which one each class wears there. */
const MADE = { robe: 'robe', leather: 'leather', studded: 'studded', ring: 'mail', scale: 'mail', chain: 'mail' },
  WORN = { fighter: 'plate', paladin: 'plate', ranger: 'studded', cleric: 'mail', thief: 'leather', mage: 'robe' };
const step = n => Math.max(1, Math.min(TOP, n));
/**
 * What a thing is in the pixel version: a key of GEAR, or { k, plus } for an ordinary weapon, or null if there is nothing like it.
 * Armour there is made for one class or another, so `cls` can say who wears it. Without it, the kind of armour decides.
 */
export function keyOf(it, cls) {
  if (!it || !BASES[it.base] || it.known === false) return null;
  if (it.pix && Object.hasOwn(GEAR, it.pix)) return grown(it);
  if (KIN[it.key]) return KIN[it.key];
  const B = BASES[it.base],
    p = it.props || {},
    n = it.plus || 0;
  if (B.t === 'weapon') {
    const k = SAME[it.base];
    if (it.own) return { k, plus: Math.min(TOP, n), ...(it.shot && { shot: it.shot }) };
    const power = p.fire ? '-flame' : p.ac ? '-ward' : p.speed ? '-swift' : '',
      more = Math.max(p.hit || 0, p.dmg || 0) >> 1;
    return n || power || more ? `${k}+${step(n + more)}${power}` : { k, plus: 0 };
  }
  const ac = n || (it.base === 'robe' && p.ac ? p.ac - 1 : 0);
  if (ac < 1) return null;
  if (B.t === 'armor') return `${(cls && WORN[wears(cls)]) || MADE[it.base] || 'plate'}+${step(ac)}`;
  if (B.t === 'shield') return `shield+${step(ac)}`;
  return B.t === 'helm' ? 'helm' : null;
}
/** The key of a find with the number that it has now. Only what was rolled can have been improved. */
const grown = i => (GEAR[i.pix].rolled && i.plus > numberOf(i.pix) ? i.pix.replace(/\+\d/, `+${step(i.plus)}`) : i.pix);
/** After the smith, or luck, has improved something: a find from the pixel version becomes the next one there. */
export function raised(i) {
  if (!i.pix || !GEAR[i.pix]) return;
  i.pix = grown(i);
  const { name, desc } = itemOf(i.pix);
  Object.assign(i, { name, desc });
}
/** Whether somebody can use a find of the pixel version, by its rules: the same as `fits` in pixel/saga.js, except that a full hand is no reason, because putting something on empties it. Null for everything else. */
export function suits(it, ch) {
  const G = it.pix && Object.hasOwn(GEAR, it.pix) && GEAR[it.pix];
  if (!G) return null;
  if (G.arm) return isA(ch, ...G.cls) && mayUse(ch.cls, G.arm);
  return G.ac ? G.cls.includes(wears(ch.cls)) : isA(ch, ...G.cls);
}

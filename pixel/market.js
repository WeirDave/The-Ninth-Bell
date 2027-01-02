// Everything that costs or pays something in Vessen, and what an answer in a conversation does. No drawing, so all of it can be tested.
import { GEAR, POTION, rng, placeOf } from './rules.js';
import { CHOICE, RARE, WEAPONS, mayUse, usual, weaponOf } from './weapons.js';
import { isA, isPair, leaderOf } from './classes.js';
import { checkMod } from './party.js';
import { LATE_FROM, CORES, CORE_COST, SECOND_COST, coresOf } from './late.js';
import { ruled } from './extra-rules.js';
import { BREWS } from './brews.js';
import { gain, goodsIn, has, put, share, tally } from './goods.js';
import { asked, feeFrom, heardOf } from './standing.js';
import {
  dice,
  maxOf,
  member,
  called,
  apply,
  fits,
  wear,
  letGo,
  packOf,
  treasure,
  putDown,
  mayImprove,
  improve,
  stepOf,
  at,
  topOf,
  forget,
  wearyOf,
  shortOf,
  mayLearn,
  canRaise,
  alone,
} from './saga.js';
export { alone };
import { TALK, say, GOALS, arrive, talkOf, noNews } from './story.js';
import { calls } from './lesson.js';

export { maxOf, member, called, fits, topOf, packOf };
/** The most people who can go down together. */
export const MOST = 4;
export { POTION };
export const BLESSING = 30;
const FOUR = ['one', 'two', 'three', 'four'];

const pay = (S, n) => {
  S.gold -= n;
};

/** How many people sit at the inn at most, unless more old companions than that are waiting there. Two are always new. */
const SEATS = 9;
/** Makes the town ready after the party has come back up: new things in the shop, and every old companion at the inn in front of the strangers.
 *  The people at the inn are new whenever `S.made` has changed, so that number also tells one visit from the next. */
export function settle(S, r = () => dice(S)) {
  if (S.visit === S.made) return false;
  S.visit = S.made;
  S.friends = (S.friends || []).filter(m => !S.party.some(q => q.id === m.id));
  const n = S.friends.length,
    others = S.recruits.filter(m => !S.friends.some(q => q.id === m.id));
  S.recruits = [...S.friends, ...others.slice(0, Math.max(2, SEATS - n))];
  forget(S);
  S.stock = stockFor(S, r);
  return true;
}

// ---------- the inn

/** What somebody asks for now. Joss pays the cheapest of them himself if nobody could go down otherwise, so that a party without gold is never stuck. */
export function askingOf(S, m) {
  if (!alone(S) || S.recruits.some(q => feeFrom(S, q) <= S.gold)) return feeFrom(S, m);
  return m === S.recruits.reduce((a, b) => (b.fee < a.fee ? b : a)) ? 0 : feeFrom(S, m);
}
/** Why somebody cannot be hired, or '' if nothing is in the way. */
export function whyHire(S, id) {
  const m = S.recruits.find(q => q.id === id);
  if (!m) return 'Not here any more';
  if (S.party.length >= MOST) return 'The party is full';
  return S.gold < askingOf(S, m) ? 'Not enough gold' : '';
}
export function hire(S, id) {
  if (whyHire(S, id)) return false;
  const i = S.recruits.findIndex(q => q.id === id),
    fee = askingOf(S, S.recruits[i]),
    [m] = S.recruits.splice(i, 1);
  pay(S, fee);
  m.paid = fee;
  m.asks = m.fee;
  m.since = S.visit;
  delete m.fee;
  S.friends = (S.friends || []).filter(q => q.id !== id);
  S.party.push(m);
  return true;
}
/** The most that Joss pays towards a first party. It covers the dearest one that a new game can meet, but not one for whom the gold has been spent on something else. */
const JOSS = 40;
/** What a balanced party needs, in the order in which it is missed most, and which classes do it. Rangers and paladins stand in front as well as a fighter. */
const JOBS = [
  ['front', ['fighter', 'paladin', 'ranger']],
  ['heal', ['cleric']],
  ['cast', ['mage']],
  ['sneak', ['thief']],
];
/** The job that somebody does in a party. Of two classes, the one that is named first above. */
export const jobOf = m => JOBS.find(([, L]) => isA(m, ...L))[0];
/**
 * Whom to hire for a balanced party, as { hire: [{ job, m, fee }], cost, helps, lacks }. Nobody in the party is replaced. `lacks` are the jobs that stay open, for want of a place,
 * of people or of gold. Before the first trip down Joss pays what is missing, as `helps`, because the gold of a new game does not always reach for three.
 */
export function balanced(S) {
  const well = fill(S, () => 0),
    cheap = well.lacks.length ? fill(S, (a, b) => feeFrom(S, a) - feeFrom(S, b)) : well;
  return cheap.lacks.length < well.lacks.length ? cheap : well;
}
/** One person for every job that nobody does. Of those who can do it, the first who waits there suits it best, and `cheap` can put others before them. */
function fill(S, cheap) {
  const hire = [],
    lacks = [],
    most = S.gold + (S.deepest ? 0 : JOSS),
    does = (m, L) => isA(m, ...L);
  let cost = 0;
  for (const [job, L] of JOBS) {
    if ([...S.party, ...hire.map(q => q.m)].some(m => does(m, L))) continue;
    const [m] = S.recruits
        .filter(q => does(q, L) && !hire.some(h => h.m === q))
        // Somebody of one class is easier to play than somebody of two, and an ordinary class than a rare one.
        .sort((a, b) => isPair(a.cls) - isPair(b.cls) || L.indexOf(a.cls) - L.indexOf(b.cls) || cheap(a, b)),
      fee = m ? feeFrom(S, m) : 0;
    if (!m || S.party.length + hire.length >= MOST || cost + fee > most) lacks.push(job);
    else {
      hire.push({ job, m, fee });
      cost += fee;
    }
  }
  return { hire, cost, helps: Math.max(0, cost - S.gold), lacks };
}
/** Hires all of them, and puts whoever fights in front at the head of the line if nobody else is made for that place. */
export function hireBalanced(S) {
  const { hire: L, helps } = balanced(S);
  if (!L.length) return false;
  S.gold += helps;
  let gift = helps;
  for (const { m, fee } of L) {
    const own = Math.max(0, fee - gift);
    gift -= fee - own;
    S.recruits.splice(S.recruits.indexOf(m), 1);
    pay(S, fee);
    // Only what the party paid comes back, or letting somebody go again would earn gold.
    Object.assign(m, { paid: own, asks: m.fee, since: S.visit });
    delete m.fee;
    S.friends = (S.friends || []).filter(q => q.id !== m.id);
    S.party.push(m);
  }
  const front = m => isA(m, ...JOBS[0][1]);
  if (!front(S.party[0])) {
    const i = S.party.findIndex(front);
    if (i > 0) S.party.unshift(...S.party.splice(i, 1));
  }
  return true;
}
/** Whether somebody can change places with the one before them in line (`d` is -1) or the one after (1). A fight has its own order from its beginning. */
export function mayMove(S, id, d) {
  const i = S.party.findIndex(m => m.id === id);
  return S.stage !== 'fight' && i >= 0 && !!S.party[i + d];
}
export function move(S, id, d) {
  if (!mayMove(S, id, d)) return false;
  const i = S.party.findIndex(m => m.id === id),
    [m] = S.party.splice(i, 1);
  S.party.splice(i + d, 0, m);
  return true;
}
/** The whole fee comes back until the party has been down to the abbey, so that a wrong click costs nothing. */
export const refundOf = (S, m) => (m.since === S.visit ? m.paid || 0 : 0);
/** Whoever has been below with the party waits at the inn from then on, for nothing, until the game ends. */
export const isFriend = (S, m) => (S.friends || []).some(q => q.id === m.id);
export function dismiss(S, id) {
  const i = S.party.findIndex(m => m.id === id);
  if (i < 0 || S.party[i] === leaderOf(S.party)) return false;
  const back = refundOf(S, S.party[i]),
    fresh = S.party[i].since === S.visit && !S.party[i].trod,
    [m] = S.party.splice(i, 1);
  const armed = at(m, 'weapon');
  // What they wore and carried stays with the party, in the bag of the first.
  packOf(S.party[0]).push(...m.finds, ...packOf(m));
  for (const k in m.goods) put(S.party[0], k, m.goods[k]);
  delete m.goods;
  if (armed) Object.assign(m, { wep: usual(m.cls), shot: 0 });
  delete m.low;
  m.finds = [];
  delete m.pack;
  S.gold += back;
  m.fee = fresh ? (m.asks ?? (m.paid || 0)) : 0;
  delete m.asks;
  delete m.paid;
  delete m.since;
  if (fresh) {
    S.recruits.push(m);
    return true;
  }
  S.friends = [...(S.friends || []).filter(q => q.id !== m.id), m];
  S.recruits.unshift(m);
  return true;
}

// ---------- the chapel

export const healCost = m => Math.ceil((maxOf(m) - m.hp) / 3);
export const healAllCost = S => S.party.reduce((n, m) => n + healCost(m), 0);
export function heal(S, id) {
  const m = member(S, id),
    c = m && healCost(m);
  if (!c || S.gold < c) return false;
  pay(S, c);
  m.hp = maxOf(m);
  return true;
}
export function healAll(S) {
  const c = healAllCost(S);
  if (!c || S.gold < c) return false;
  pay(S, c);
  for (const m of S.party) m.hp = maxOf(m);
  return true;
}
/** Bandages cost nothing, so a party without gold is never stuck in town. They only help up to half. */
export const canTend = S => S.party.some(m => m.hp < Math.ceil(maxOf(m) / 2));
export function tend(S) {
  if (!canTend(S)) return false;
  for (const m of S.party) m.hp = Math.max(m.hp, Math.ceil(maxOf(m) / 2));
  return true;
}
/** What a blessing costs: nothing for a party that has left half of its pay for seed. Odile tells Brother Anselm of it when she pays for the first time. */
export const blessCost = S => (S.flags?.kind && S.flags.paid1 ? 0 : BLESSING);
export function bless(S) {
  S.next ||= {};
  if (S.next.blessed || S.gold < blessCost(S)) return false;
  pay(S, blessCost(S));
  S.next.blessed = 1;
  return true;
}

// ---------- the shop

export function priceOf(id) {
  const q = GEAR[id];
  return (
    q.price ||
    50 +
      25 * ((q.hit || 0) + (q.dmg || 0) + (q.ac || 0)) +
      30 * (q.fire || 0) +
      40 * (q.triple || 0) +
      20 * (q.mv || 0) +
      20 * (q.regen || 0) +
      60 * (q.all || 0) +
      (q.more ? 30 : 0)
  );
}

/** Three finds for sale from the same table as in the abbey. Somebody in the party can use at least two of them. Bastien has the weapons and the armour among them, and Pell the rest: see `findsAt`. */
function stockFor(S, r) {
  const L = [];
  while (L.length < 3) {
    const id = treasure(S, S.deepest || 1, L, r);
    if (L.length > 1 || S.party.some(m => fits(id, m))) L.push(id);
  }
  return L;
}

// ---------- what people wear and carry. An item is the key of a find, or { k, plus, shot } for a weapon that is not one: see packOf in saga.js.

const isArm = it => !!it?.k;
export const newArm = k => ({ k, plus: newPlus(k), shot: 0 });
export const nameOf = it => (isArm(it) ? WEAPONS[it.k].n + (it.plus ? ` +${it.plus}` : '') : GEAR[it].n);
export const placeFor = it => (isArm(it) ? 'weapon' : placeOf(it));
export const costOf = it => (isArm(it) ? WEAPONS[it.k].cost || PLAIN : priceOf(it));
/** Whether Bastien sells it: weapons, and everything that is worn as armour, from the helm to the boots. Rings, what hangs round the neck and the lantern are nothing for a smith. */
const smiths = it => isArm(it) || (it !== 'lantern' && !['ring', 'neck'].includes(placeOf(it)));
/** The finds that are for sale now, at the forge or in Pell's shop. */
export const findsAt = (S, forge) => (S.stock || []).filter(k => smiths(k) === forge);
/** What has to be paid for it now. Bastien asks everybody the same, and Pell looks at who is buying. */
export const askedFor = (S, it) => (smiths(it) ? costOf(it) : asked(S, priceOf(it)));
/** Half of the price, and half of what improvements cost. The first one of a rarer weapon was part of its price. */
export function worthOf(it) {
  let n = costOf(it);
  if (isArm(it)) for (let i = newPlus(it.k); i < it.plus; i++) n += stepCost(i);
  return Math.floor(n / 2);
}
/** Why somebody cannot equip something, or ''. Everybody can carry everything. */
export const whyWear = (it, m) =>
  isArm(it)
    ? mayUse(m.cls, it.k)
      ? ''
      : 'Cannot use it'
    : m.finds.includes(it)
      ? 'Wears one already'
      : fits(it, m)
        ? ''
        : GEAR[it].hand && isA(m, ...GEAR[it].cls)
          ? 'No hand is free'
          : 'Cannot use it';
/** Whether this is a thing for somebody at all, also while they have one already or both hands are full. */
export const suits = (it, m) => whyWear(it, m) !== 'Cannot use it';
/** Puts something on that is not in a bag any more. What was there goes into the bag of the same person. */
function don(it, m) {
  if (!isArm(it)) return wear(it, m);
  packOf(m).push(putDown(m));
  Object.assign(m, { wep: it.k, shot: it.shot || 0, plus: { ...m.plus, w: it.plus } });
  letGo(m);
}
/** How somebody would be with an item on, for comparing. Changes nothing. */
export function withOn(it, m) {
  const q = { ...m, plus: { ...m.plus }, finds: [...m.finds], pack: [] };
  don(it, q);
  return q;
}
/** What would go into the bag to make room for an item. */
export const putOff = (it, m) => withOn(it, m).pack;
export function equip(S, id, i) {
  const m = member(S, id),
    it = m && packOf(m)[i];
  if (!it || whyWear(it, m)) return false;
  return deal(S, `${m.name} equips ${nameOf(it)}`, () => {
    m.pack.splice(i, 1);
    don(it, m);
  });
}
export function takeOff(S, id, k) {
  const m = member(S, id);
  // A weapon is only ever changed for another one.
  if (!m?.finds.includes(k) || GEAR[k].arm) return false;
  return deal(S, `${m.name} takes off ${nameOf(k)}`, () => {
    m.finds = m.finds.filter(q => q !== k);
    packOf(m).push(k);
  });
}
/** From one bag into another. */
export function handOver(S, id, i, to) {
  const a = member(S, id),
    b = member(S, to),
    it = a && packOf(a)[i];
  if (!it || !b || a === b) return false;
  return deal(S, `${a.name} gives ${nameOf(it)} to ${b.name}`, () => {
    a.pack.splice(i, 1);
    packOf(b).push(it);
  });
}
export function sell(S, id, i) {
  const m = member(S, id),
    it = m && packOf(m)[i];
  if (!it) return false;
  return deal(S, `the sale of ${nameOf(it)}`, () => {
    m.pack.splice(i, 1);
    S.gold += worthOf(it);
  });
}

// Everything that is done with things in town can be taken back in turn, until the party goes down. Each step keeps what everybody had before it.
const KEPT = ['wep', 'plus', 'traded', 'core', 'core2', 'shot', 'low', 'finds', 'pack', 'goods'],
  COUNTED = ['gold', 'potions', 'camps'],
  STEPS = 30,
  copy = q => JSON.parse(JSON.stringify(q));
const thingsOf = (S, ids) =>
  copy({
    stock: S.stock || [],
    parts: partsOf(S),
    party: (ids ? ids.map(id => member(S, id)).filter(Boolean) : S.party).map(m => ({
      id: m.id,
      ...Object.fromEntries(KEPT.map(k => [k, k === 'pack' ? packOf(m) : m[k]])),
    })),
  });
/** A short word for how things are, without the quivers, which a night at the inn fills. */
function markOf(q) {
  let h = 5381;
  for (const c of JSON.stringify(q, (k, v) => (k === 'shot' ? undefined : v))) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
  return h;
}
function deal(S, t, fn) {
  share(S);
  if (S.stage !== 'town') {
    fn();
    return true;
  }
  const was = thingsOf(S),
    had = COUNTED.map(k => S[k] || 0),
    old = lastDeal(S) ? S.deals : [];
  fn();
  S.deals = [...old, { t, was, by: COUNTED.map((k, i) => (S[k] || 0) - had[i]), mark: markOf(thingsOf(S)) }].slice(-STEPS);
  return true;
}
/** The last thing that was done, if nothing else has changed what people have since then. */
export function lastDeal(S) {
  const q = S.deals?.at(-1);
  return q &&
    markOf(
      thingsOf(
        S,
        q.was.party.map(m => m.id),
      ),
    ) === q.mark
    ? q
    : undefined;
}
/** Whether there is still enough of what would have to be given back. */
export const canUndo = (S, q = lastDeal(S)) => !!q && COUNTED.every((k, i) => (S[k] || 0) - q.by[i] >= 0);
export function undo(S) {
  const q = lastDeal(S);
  if (!canUndo(S, q)) return false;
  S.deals.pop();
  COUNTED.forEach((k, i) => {
    if (q.by[i]) S[k] = (S[k] || 0) - q.by[i];
  });
  const was = copy(q.was);
  S.stock = was.stock;
  if (was.parts.length) S.parts = was.parts;
  else delete S.parts;
  for (const { id, ...o } of was.party) {
    const m = member(S, id);
    for (const k of KEPT)
      if (o[k] === undefined) delete m[k];
      else m[k] = o[k];
  }
  tally(S);
  return true;
}

/** Buys a find for somebody's bag. */
export function buy(S, id, to) {
  const i = (S.stock || []).indexOf(id),
    m = member(S, to);
  if (i < 0 || !m || S.gold < askedFor(S, id)) return false;
  return deal(S, nameOf(id), () => {
    pay(S, askedFor(S, id));
    S.stock.splice(i, 1);
    packOf(m).push(id);
  });
}
/** An added rule can keep potions or camping gear out of the shop. */
export const sells = (S, k) => !ruled(S, k);
export const potionCost = S => asked(S, POTION);
/** Until the party goes down for the first time, every third healing potion of one purchase costs nothing. */
export const threeForTwo = S => !S.deepest && sells(S, 'potion');
/** What one piece costs of what Pell always has: 'potion', 'camp', or one of the other potions. */
const eachOf = (S, k) => (k === 'potion' ? potionCost(S) : k === 'camp' ? campCost(S) : brewCost(S, k));
/** How many of `n` cost nothing. */
export const freeOf = (S, k, n) => (k === 'potion' && threeForTwo(S) ? Math.floor(n / 3) : 0);
/** What `n` of them cost in one purchase. */
export const totalOf = (S, k, n = 1) => eachOf(S, k) * (n - freeOf(S, k, n));
const many = n => Number.isInteger(n) && n > 0;
/** Pays for `n` of something that lies in stacks, and puts them into the bag of somebody. */
function stack(S, id, k, n, t) {
  const m = member(S, id);
  if (!m || !many(n) || S.gold < totalOf(S, k, n)) return false;
  return deal(S, t, () => {
    pay(S, totalOf(S, k, n));
    gain(S, k, n, m);
  });
}
/** What a kind of goods is called in the bag of somebody who has `n` of it. */
export const goodName = (k, n = 1) =>
  k === 'camp'
    ? n > 1
      ? `${n} sets of camping gear`
      : 'camping gear'
    : n > 1
      ? k === 'potion'
        ? `${n} healing potions`
        : `${n} ${BREWS[k].many || BREWS[k].n.replace(/^(Potion|Antidote)/, '$1s')}`
      : k === 'potion'
        ? 'a healing potion'
        : BREWS[k].n;
/** Buys `n` healing potions for the bag of `id`. */
export const buyPotion = (S, id, n = 1) => sells(S, 'potion') && stack(S, id, 'potion', n, goodName('potion', n));
/** What Pell pays for one. It is half of what he asks strangers, and for camping gear half of its lowest price, or keeping it for a while would be a trade. */
export const goodWorth = k => Math.floor((k === 'potion' ? POTION : k === 'camp' ? CAMP : BREWS[k].price) / 2);
export function sellGood(S, id, k, n = 1) {
  const m = member(S, id);
  if (!many(n) || has(m, k) < n) return false;
  return deal(S, `the sale of ${goodName(k, n)}`, () => {
    put(m, k, -n);
    tally(S);
    S.gold += goodWorth(k) * n;
  });
}
/** From one bag into another. In town it can be taken back like everything else. */
export function giveGood(S, id, k, to, n = 1) {
  const a = member(S, id),
    b = member(S, to);
  if (!b || a === b || !many(n) || has(a, k) < n) return false;
  return deal(S, `${a.name} gives ${goodName(k, n)} to ${b.name}`, () => {
    put(a, k, -n);
    put(b, k, n);
  });
}

/** The other potions that Pell has. An added rule keeps them out of the shop together with the first. */
export const brewsFor = S => Object.keys(BREWS).filter(k => (S.deepest || 0) >= (BREWS[k].from || 0));
export const brewCost = (S, k) => asked(S, BREWS[k].price);
export const buyBrew = (S, id, k, n = 1) => brewsFor(S).includes(k) && sells(S, 'potion') && stack(S, id, k, n, goodName(k, n));

/** Camping gear costs more with every new level reached, or it would be nothing to a party that comes back from the Foundry. */
const CAMP = 75;
export const campCost = S => asked(S, CAMP + 20 * (S.deepest || 0));
export const buyCamp = (S, id, n = 1) => sells(S, 'camp') && stack(S, id, 'camp', n, goodName('camp', n));

/** The parts of disarmed traps, as { k, n }: the kind of trap, and what Pell pays. They belong to the whole party and are good for nothing else, so he takes them all at once. */
export const partsOf = S => S.parts || [];
export const partsWorth = S => partsOf(S).reduce((a, q) => a + q.n, 0);
export function sellParts(S) {
  if (!partsOf(S).length) return false;
  return deal(S, 'the sale of the trap parts', () => {
    S.gold += partsWorth(S);
    delete S.parts;
  });
}

// ---------- the forge

/** What the next improvement costs for something that has `n` already. */
const stepCost = n => 40 + 30 * n;
export const forgeCost = (m, slot) => stepCost(stepOf(m, slot));
export function forge(S, id, slot) {
  const m = member(S, id);
  if (!m || !mayImprove(m, slot) || stepOf(m, slot) >= topOf(S) || S.gold < forgeCost(m, slot)) return false;
  return deal(S, `the improvement for ${m.name}`, () => {
    pay(S, forgeCost(m, slot));
    improve(m, slot);
  });
}
/** Bastien can work bronze from the lower foundry into a weapon, once the party has been there. See CORES in late.js. */
export const hasBronze = S => (S.deepest || 0) >= LATE_FROM;
/** What the next kind of bronze costs somebody. */
export const temperCost = m => (m.core ? SECOND_COST : CORE_COST);
/** Why somebody cannot have it done, or ''. */
export const whyTemper = (S, m) =>
  !m || !hasBronze(S) ? 'Not now' : coresOf(m).length > 1 ? 'Done for good' : S.gold < temperCost(m) ? `Needs ${temperCost(m)} gold` : '';
export function temper(S, id, k) {
  const m = member(S, id);
  if (!CORES[k] || whyTemper(S, m) || m.core === k) return false;
  return deal(S, `the bronze for ${m.name}`, () => {
    pay(S, temperCost(m));
    m[m.core ? 'core2' : 'core'] = k;
  });
}
export const betterBy = (m, slot) =>
  slot === 'a'
    ? 'Enemies hit 5% less often.'
    : isPair(m.cls) && isA(m, 'mage')
      ? `+5% to hit, +1 damage${isA(m, 'cleric') ? ', +1 healing' : ''}, and spells are 5% harder to resist.`
      : isA(m, 'mage')
        ? '+1 damage, and spells are 5% harder to resist.'
        : isA(m, 'cleric')
          ? '+5% to hit, +1 damage and +1 healing.'
          : '+5% to hit and +1 damage.';

/** Bastien exchanges what somebody arrived with for another ordinary weapon, for nothing, because they have come to save the town: once for each person, and only before their first trip down. He keeps the old one, so it must not have been improved for gold. */
export const mayTrade = m => !m.trod && !m.traded && !m.plus.w && !at(m, 'weapon');
export function trade(S, id, k) {
  const m = member(S, id);
  if (!m || !mayTrade(m) || !CHOICE[m.cls].includes(k) || k === weaponOf(m)) return false;
  return deal(S, `the exchange for ${m.name}`, () => {
    m.traded = 1;
    Object.assign(m, { wep: k, shot: 0 });
    letGo(m);
  });
}
/** How far a weapon is improved when somebody gets it from Bastien. A rarer one comes improved once, or a common weapon would be the better buy. */
const newPlus = k => (WEAPONS[k].cost ? 1 : 0);
export const choiceOf = m => CHOICE[m.cls];
/** The rarer weapons that Bastien has on this visit. There are other ones after every trip, and always at least two that each kind of person can use. */
export function rarities(S) {
  const r = rng(S.seed * 31 + (S.visit || 0) * 7919 + 5),
    L = Object.keys(WEAPONS)
      .filter(k => WEAPONS[k].cost)
      .map(k => [r(), k])
      .sort((a, b) => a[0] - b[0])
      .map(q => q[1]),
    out = [];
  for (const [c, n] of [
    ['cleric', 2],
    ['mage', 2],
    ['thief', 3],
    ['fighter', 5],
  ])
    for (const k of L.filter(q => RARE[c].includes(q)))
      if (!out.includes(k) && out.filter(q => RARE[c].includes(q)).length < n) out.push(k);
  return out.sort((a, b) => L.indexOf(a) - L.indexOf(b));
}
/** What an ordinary weapon costs once somebody has had the free exchange, or has been below. */
export const PLAIN = 50;
/** The weapons without magic at the forge on this visit: every ordinary one, and the rarer ones that Bastien has now. */
export const armsFor = S => [...Object.keys(WEAPONS).filter(k => !WEAPONS[k].cost), ...rarities(S)];
/** Buys weapons of one kind for several people at once. `counts` says how many go into the bag of each, by id. */
export function buyArms(S, k, counts) {
  const L = Object.entries(counts).filter(q => q[1]),
    n = L.reduce((a, q) => a + q[1], 0);
  if (!L.length || !L.every(([id, i]) => member(S, id) && many(i)) || !armsFor(S).includes(k)) return false;
  const c = n * costOf(newArm(k));
  if (S.gold < c) return false;
  return deal(S, nameOf(newArm(k)) + (n > 1 ? ` (${n})` : ''), () => {
    pay(S, c);
    for (const [id, i] of L) for (let j = 0; j < i; j++) packOf(member(S, id)).push(newArm(k));
  });
}
/** Buys a weapon for somebody's bag. */
export const buyWeapon = (S, id, k, n = 1) => buyArms(S, k, { [id]: n });

// ---------- the gate, and what to do next

/** The levels that the party can go to: every one it has reached, and always the first. */
export const levelsOpen = S => Array.from({ length: Math.max(1, S.deepest || 0) }, (_, i) => i + 1);

/** What the party can pay for at the reeve's, and the gold from which the advice speaks of it: a night, potions and camping gear come first. */
const GIFTS = ['giftdoors', 'giftgrain', 'giftschool'],
  SPARE = 600;
/** Who the story sends the party to, by the name that it uses, and the place in town where each of them is. */
const PEOPLE = { odile: 'odile', 'miss cj': 'school', edda: 'edda' };
/** The place that a sentence from GOALS() in story.js sends the party to: where the person is that it names, or else the inn or the gate. */
export const goalPlace = t =>
  PEOPLE[Object.keys(PEOPLE).find(k => t.toLowerCase().includes(k))] || (/ at the inn/.test(t) ? 'inn' : 'gate');
/** Remembers that the party has been to the forge since it came back up. `S.made` tells one visit to the town from the next. */
export function sawForge(S) {
  S.smith = S.made;
}
/** One sentence that says what would be sensible now, and the place it speaks of. */
export function advice(S) {
  const room = MOST - S.party.length,
    cheap = S.recruits.some(m => askingOf(S, m) <= S.gold);
  // A wound comes before any errand, or a ring for Edda would hide that somebody can hardly stand.
  const hurt = n => S.party.some(m => m.hp < maxOf(m) * n);
  if (hurt(0.5)) return { place: 'chapel', t: 'Somebody is badly hurt. Brother Anselm at the chapel can help.' };
  const goal = GOALS({ ...S, depth: 0 }),
    at = goalPlace(goal);
  if (Object.values(PEOPLE).includes(at)) return { place: at, t: goal };
  if (alone(S)) return { place: 'inn', t: 'Hire some help at the inn, then go to the abbey gate.' };
  if (wearyOf(S).length || shortOf(S).length)
    return { place: 'inn', t: 'Spells, prayers or arrows are used up. Sleep at the inn to get them back.' };

  if (room > 0 && cheap) {
    return { place: 'inn', t: `There is room for ${FOUR[room - 1]} more. Hire at the inn, or go to the abbey gate.` };
  }
  if (calls(S)) return { place: 'shop', t: 'Pell needs help: a skeleton is in his shop. It is a good fight to learn on.' };
  const p = S.party.find(mayLearn);
  if (p) return { place: 'talents', t: `${p.name} can learn a talent. Choose "Talents" below, then go to the abbey gate.` };
  const r = S.party.find(canRaise);
  if (r) return { place: 'talents', t: `${r.name} can raise an ability score. Choose "Talents" below, then go to the abbey gate.` };
  // Without the gold for it the chapel can do nothing more, and the advice would never change.
  if (hurt(0.8) && S.gold >= healAllCost(S))
    return { place: 'chapel', t: 'Not everybody is well. Brother Anselm at the chapel can heal the rest of the wounds.' };
  // There is nearly always gold for one more improvement, so the forge is only named until the party has been there on this visit.
  const smith = S.smith !== S.made;
  if (
    smith &&
    S.deepest &&
    S.party.some(m => ['w', 'a'].some(s => mayImprove(m, s) && stepOf(m, s) < topOf(S) && S.gold >= forgeCost(m, s)))
  ) {
    return { place: 'forge', t: 'There is gold to spend. Bastien can improve weapons and armour, or go to the abbey gate.' };
  }
  if (smith && S.party.some(m => !whyTemper(S, m)))
    return { place: 'forge', t: 'There is gold to spend. Bastien can work bell bronze into a weapon, or go to the abbey gate.' };
  if (S.gold >= SPARE && S.flags?.corvane && GIFTS.some(k => !S.flags[k]))
    return { place: 'odile', t: 'There is more gold than the party needs. Odile Marrick knows what the town is short of.' };
  if (!S.deepest && S.party.some(mayTrade))
    return { place: 'gate', t: 'Everybody is ready. Go to the abbey gate, or see Bastien first about another weapon.' };
  return { place: 'gate', t: 'Everybody is ready. Go to the abbey gate.' };
}

// ---------- conversations and events. `talk` is the data from story.js, and S.talk remembers where in it the party is.

export function openTalk(S, talk, id = talk.id) {
  S.talk = { ...S.talk, id };
  S.talk = { ...S.talk, ...arrive(S, { ...talk, id }, talk.start, true), id, gains: [] };
  return true;
}

const some = (n, one, more = one) => `${n > 0 ? '+' : '-'}${Math.abs(n)} ${Math.abs(n) === 1 ? one : more}`;
/** Does what an answer leads to, and returns short words for each thing that changed. */
function effect(S, fx, who) {
  if (!fx) return [];
  const gold = S.gold,
    fame = S.fame || 0,
    potions = S.potions,
    hp = S.party.map(m => m.hp),
    said = apply(S, fx, who),
    out = fx.xp ? [`+${fx.xp} experience`] : [];
  const points = n => some(n, 'hit point', 'hit points');
  if (fx.gold && S.gold !== gold) out.push(some(S.gold - gold, 'gold'));
  if (S.potions !== potions) out.push(some(S.potions - potions, 'healing potion', 'healing potions'));
  if (fx.all && S.party.some((m, i) => m.hp !== hp[i])) out.push(`Everybody: ${points(fx.all)}`);
  const i = S.party.indexOf(who);
  if (fx.hp && who.hp !== hp[i]) out.push(`${who.name}: ${points(who.hp - hp[i])}`);
  if (fx.blessed) out.push('The next fight begins with Bless.');
  if (fx.casts) out.push('Every spell can be cast one more time in the next fight.');
  if (fx.dread) out.push('The next fight will be harder.');
  if ((S.fame || 0) !== fame) said.push(heardOf(S, fame));
  return [...out, ...said];
}
/** The lines below the words of a result. Everything that the party gets is listed, also where the words have told it, and what belongs to everybody
 *  shares one line. A loss or a remark is left out if the words have told it. A sum that differs from theirs is kept, for example when somebody
 *  could not lose as much. */
export function sumUp(gains, words) {
  const all = gains.filter(g => /^\+\d/.test(g)),
    healed = gains.filter(g => /: \+\d/.test(g)),
    rest = gains.filter(g => !all.includes(g) && !healed.includes(g));
  return [...(all.length ? [all.join(', ')] : []), ...healed, ...untold(rest, words)];
}
function untold(gains, words) {
  const w = words.toLowerCase(),
    said = {
      gold: n => new RegExp(`\\b${n} gold\\b`),
      'healing potion': n => (n > 1 ? /two healing potions/ : /healing potion\b/),
      'hit point': (n, all) => new RegExp(`${all ? 'everybody[^.]*' : ''}loses ${n} hit points?\\b`),
    };
  return gains.filter(g => {
    const m = /^(?:(.+): )?-(\d+) (gold|healing potion|hit point)s?$/.exec(g);
    if (!m) return !w.includes(g.toLowerCase().replace(/\.$/, ''));
    return !said[m[3]](+m[2], m[1] === 'Everybody').test(w);
  });
}
/** What a natural 20 brings, as a list of words. Everything that is rolled on the large die uses this. */
export const natural20 = (S, who) => effect(S, { xp: 100, ...(S.next.blessed ? { potion: 1 } : { blessed: 1 }) }, who);

/** The lesson of Miss CJ, which can also be had without asking for it in the conversation with her. What it costs and does is written there. */
const taught = () => TALK.perpetua.nodes.a.o.find(o => o.ok?.fx?.flag === 'lesson').ok.fx;
export const LESSON = -taught().gold;
/** Why there is no lesson now, or null. */
export const whyLesson = S =>
  !S.party.some(m => isA(m, 'mage'))
    ? 'Only for a party with a mage in it.'
    : S.flags.lesson
      ? 'You have had one. The next one is after your next fight.'
      : S.gold < LESSON
        ? `Not enough gold. You have ${S.gold}.`
        : null;
export function lesson(S) {
  if (whyLesson(S)) return false;
  effect(S, taught(), leaderOf(S.party));
  return true;
}

/** What has to be rolled for an answer by `who`, and `base`, which is what the die and `mod` have to come to together. A better score in what is checked makes it less, but a 1 always fails and a 20 always succeeds. */
export function needFor(o, who) {
  const score = who.ab?.[o.check] ?? 10,
    mod = o.check ? checkMod(score) : 0,
    base = 21 - o.p / 5;
  return { need: Math.max(2, Math.min(20, base - mod)), ...(o.check && { check: o.check, score, mod, base }) };
}
/** Gives an answer. `q` is one of what optionsOf() in story.js returns: the answer itself is `q.o`, and `q.who` is the one who acts.
 *  A chance is one roll of a twenty-sided die, kept as `S.talk.roll`. It is settled and saved before anybody sees the die, so leaving the game does not roll again.
 *  A natural 20 always brings something on top of what the answer itself gives. It is listed by itself in `roll.bonus`, because the words of the
 *  story name their own sums. Bless does not count twice, so whoever has it already gets a potion. */
export function answer(S, q, r = () => dice(S)) {
  if (!S.talk || S.talk.said !== null || !q.live) return false;
  const { o } = q,
    who = q.who || leaderOf(S.party),
    roll = o.p === undefined ? null : { n: 20 - Math.floor(r() * 20), ...needFor(o, who) },
    ok = !roll || roll.n >= roll.need,
    end = ok ? o.ok : o.bad;
  const gains = [...effect(S, o.fx, who), ...effect(S, end?.fx, who)];
  if (roll?.n === 20) roll.bonus = natural20(S, who);
  // What somebody says about how it went is the end of it. Otherwise the answer leads on, or out.
  Object.assign(S.talk, { ok, roll, who: who.id, gains, to: end ? null : (o.to ?? null), later: end?.later || o.later || 0 });
  if (end?.say || (gains.length && !S.talk.to)) {
    S.talk.said = end?.say ? say(end.say, S, o) : '';
    return true;
  }
  return goOn(S);
}
/** After a result has been read: on to the next words, or out of the conversation. `S.left` tells saga.js what was left, and whether it can be met again. */
export function goOn(S) {
  if (!S.talk) return false;
  if (S.talk.to) {
    const T = talkOf(S.talk.id),
      other = !T?.nodes[S.talk.to] && talkOf(S.talk.to);
    // An answer can also lead to another conversation.
    if (other) return openTalk(S, other);
    Object.assign(S.talk, arrive(S, T, S.talk.to));
    return true;
  }
  S.left = { thing: S.talk.thing ?? null, later: S.talk.later || 0 };
  noNews(S, S.talk.id);
  S.talk = null;
  return true;
}

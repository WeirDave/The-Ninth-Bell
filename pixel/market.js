// Everything that costs or pays something in Vessen, and what an answer in a conversation does. No drawing, so all of it can be tested.
import { GEAR, POTION, rng, placeOf } from './rules.js';
import { CHOICE, RARE, WEAPONS, weaponOf } from './weapons.js';
import { isA, isPair, leaderOf } from './classes.js';
import { checkMod } from './party.js';
import { LATE_FROM, CORES, CORE_COST, SECOND_COST, coresOf } from './late.js';
import { ruled } from './extra-rules.js';
import {
  dice,
  maxOf,
  member,
  called,
  apply,
  fits,
  wear,
  letGo,
  topOf,
  forget,
  wearyOf,
  shortOf,
  mayLearn,
  canRaise,
  early,
  alone,
} from './saga.js';
export { alone };
import { say, GOALS, arrive, talkOf, noNews } from './story.js';

export { maxOf, member, called, fits, topOf };
/** The most people who can go down together. */
export const MOST = 4;
export { POTION };
export const BLESSING = 30;
const FOUR = ['one', 'two', 'three', 'four'];

export const isDead = m => m.hp <= 0;
export const living = S => S.party.filter(m => !isDead(m));
const pick = (r, L) => L[Math.floor(r() * L.length)];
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
  if (!alone(S) || S.recruits.some(q => q.fee <= S.gold)) return m.fee;
  return m === S.recruits.reduce((a, b) => (b.fee < a.fee ? b : a)) ? 0 : m.fee;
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
  m.since = S.visit;
  delete m.fee;
  S.friends = (S.friends || []).filter(q => q.id !== id);
  S.party.push(m);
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
export const refundOf = (S, m) => (m.since === S.visit && !isDead(m) ? m.paid || 0 : 0);
/** Whoever has been below with the party waits at the inn from then on, for nothing, until the game ends. */
export const isFriend = (S, m) => (S.friends || []).some(q => q.id === m.id);
export function dismiss(S, id) {
  const i = S.party.findIndex(m => m.id === id);
  if (i < 0 || S.party[i] === leaderOf(S.party)) return false;
  const back = refundOf(S, S.party[i]),
    fresh = S.party[i].since === S.visit && !S.party[i].trod,
    [m] = S.party.splice(i, 1);
  S.bag.push(...m.finds);
  m.finds = [];
  S.gold += back;
  if (isDead(m)) return true;

  m.fee = fresh ? m.paid || 0 : 0;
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

export const healCost = m => (isDead(m) ? 0 : Math.ceil((maxOf(m) - m.hp) / 3));
export const healAllCost = S => S.party.reduce((n, m) => n + healCost(m), 0);
export const raiseCost = m => 40 + 40 * m.level;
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
  for (const m of living(S)) m.hp = maxOf(m);
  return true;
}
/** Bandages cost nothing, so a party without gold is never stuck in town. They only help up to half. */
export const canTend = S => living(S).some(m => m.hp < Math.ceil(maxOf(m) / 2));
export function tend(S) {
  if (!canTend(S)) return false;
  for (const m of living(S)) m.hp = Math.max(m.hp, Math.ceil(maxOf(m) / 2));
  return true;
}
export function raise(S, id) {
  const m = member(S, id);
  if (!m || !isDead(m) || S.gold < raiseCost(m)) return false;
  pay(S, raiseCost(m));
  m.hp = Math.ceil(maxOf(m) / 2);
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
export const worthOf = id => Math.floor(priceOf(id) / 2);

/** Three finds for sale, at least two of which somebody in the party can use and does not have. */
function stockFor(S, r) {
  const all = Object.keys(GEAR).filter(id => !GEAR[id].late || !early(S, id)),
    use = all.filter(id => S.party.some(m => fits(id, m) && !m.finds.includes(id))),
    L = [];
  while (L.length < 3) {
    const from = (L.length < 2 ? use : all).filter(id => !L.includes(id));
    const next = pick(r, from.length ? from : all.filter(id => !L.includes(id)));
    if (!next) break;
    L.push(next);
  }
  return L;
}

/** Why somebody cannot be given a find, or ''. */
export function whyGive(id, m) {
  if (!fits(id, m)) return 'Cannot use it';
  if (m.finds.includes(id)) return 'Has one already';
  return isDead(m) ? 'Dead' : '';
}
/** Buys a find from the shop for one person, who puts it on at once. */
export function buy(S, id, to) {
  const m = member(S, to),
    i = (S.stock || []).indexOf(id);
  if (!m || i < 0 || whyGive(id, m) || S.gold < priceOf(id)) return false;
  pay(S, priceOf(id));
  S.stock.splice(i, 1);
  wear(S, id, m);
  return true;
}
/** An added rule can keep potions or camping gear out of the shop. */
export const sells = (S, k) => !ruled(S, k);
export function buyPotion(S) {
  if (S.gold < POTION || !sells(S, 'potion')) return false;
  pay(S, POTION);
  S.potions++;
  return true;
}

/** Camping gear costs more with every new level reached, or it would be nothing to a party that comes back from the Foundry. */
export const campCost = S => 75 + 20 * (S.deepest || 0);
export function buyCamp(S) {
  const c = campCost(S);
  if (S.gold < c || !sells(S, 'camp')) return false;
  pay(S, c);
  S.camps = (S.camps || 0) + 1;
  return true;
}

/** Takes a find out of the bag, or from whoever has it. */
function lift(S, id, from) {
  const L = from ? member(S, from)?.finds : S.bag,
    i = L ? L.indexOf(id) : -1;
  if (i < 0) return false;
  L.splice(i, 1);
  return true;
}
/** Hands a find to somebody. `from` is a member's id, or null for the bag. */
export function give(S, id, to, from = null, swap = null) {
  const m = member(S, to);
  if (!m || to === from || whyGive(id, m) || !lift(S, id, from)) return false;
  wear(S, id, m, swap);
  return true;
}
export function takeOff(S, id, from) {
  if (!lift(S, id, from)) return false;
  S.bag.push(id);
  return true;
}
export function sell(S, id, from = null) {
  if (!lift(S, id, from)) return false;
  S.gold += worthOf(id);
  S.sold = id;
  return true;
}
/** Pell gives back the last thing that was sold, for what was paid, until the party goes down again. */
export function buyBack(S) {
  const id = S.sold;
  if (!id || S.gold < worthOf(id)) return false;
  pay(S, worthOf(id));
  S.bag.push(id);
  delete S.sold;
  return true;
}
/** Every find the party has, as { id, from }. */
export const ownedBy = S => [...S.bag.map(id => ({ id, from: null })), ...S.party.flatMap(m => m.finds.map(id => ({ id, from: m.id })))];

/** The parts of disarmed traps, as { k, n }: the kind of trap, and what Pell pays. They are good for nothing else, so he takes them all at once. */
export const partsOf = S => S.parts || [];
export const partsWorth = S => partsOf(S).reduce((a, q) => a + q.n, 0);
export function sellParts(S) {
  if (!partsOf(S).length) return false;
  S.gold += partsWorth(S);
  delete S.parts;
  return true;
}

// ---------- the forge

/** Runs a purchase at the forge, and writes down how that person was before it, so that it can be taken back until the party goes down. */
function atForge(S, m, paid, fn) {
  const was = { wep: m.wep, plus: { ...m.plus }, traded: m.traded, core: m.core, core2: m.core2, shot: m.shot },
    bag = S.bag.length,
    n = called(m, 'w');
  pay(S, paid);
  fn();
  (S.forged ||= []).push({ id: m.id, paid, was, n, off: S.bag.slice(bag) });
  return true;
}
/** The last purchase at the forge that can be taken back, or undefined. Somebody who has left took the smith's work along. */
export const lastForged = S => S.forged?.findLast(q => member(S, q.id));
/** Bastien takes back the last thing he did, and gives all of the gold back. */
export function unforge(S) {
  const q = lastForged(S);
  if (!q) return false;
  const m = member(S, q.id);
  S.forged.splice(S.forged.indexOf(q), 1);
  S.gold += q.paid;
  for (const [k, v] of Object.entries(q.was))
    if (v === undefined) delete m[k];
    else m[k] = v;
  letGo(S, m);
  // What the hand had to put down for the other weapon goes back into it, unless it was sold or something else is there now.
  for (const k of q.off)
    if (S.bag.includes(k) && !whyGive(k, m) && !m.finds.some(f => placeOf(f) === placeOf(k))) {
      lift(S, k, null);
      m.finds.push(k);
    }
  return true;
}

export const forgeCost = (m, slot) => 40 + 30 * (m.plus[slot] || 0);
export function forge(S, id, slot) {
  const m = member(S, id);
  if (!m || (m.plus[slot] || 0) >= topOf(S) || S.gold < forgeCost(m, slot)) return false;
  return atForge(S, m, forgeCost(m, slot), () => {
    m.plus[slot] = (m.plus[slot] || 0) + 1;
  });
}
/** Bastien can work bronze from the lower foundry into a weapon, once the party has been there. See CORES in late.js. */
export const hasBronze = S => (S.deepest || 0) >= LATE_FROM;
/** What the next kind of bronze costs somebody. */
export const temperCost = m => (m.core ? SECOND_COST : CORE_COST);
/** Why somebody cannot have it done, or ''. */
export const whyTemper = (S, m) =>
  !m || isDead(m) || !hasBronze(S)
    ? 'Not now'
    : coresOf(m).length > 1
      ? 'Done for good'
      : S.gold < temperCost(m)
        ? `Needs ${temperCost(m)} gold`
        : '';
export function temper(S, id, k) {
  const m = member(S, id);
  if (!CORES[k] || whyTemper(S, m) || m.core === k) return false;
  return atForge(S, m, temperCost(m), () => {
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

/** Bastien exchanges what somebody arrived with for another ordinary weapon, for nothing, because they have come to save the town: once for each person, and only before their first trip down. */
export const mayTrade = m => !m.trod && !m.traded && !isDead(m);
export function trade(S, id, k) {
  const m = member(S, id);
  if (!m || !mayTrade(m) || !CHOICE[m.cls].includes(k) || k === weaponOf(m)) return false;
  // The smith's work goes over to the new weapon.
  return atForge(S, m, 0, () => {
    m.wep = k;
    m.traded = 1;
    m.shot = 0;
    letGo(S, m);
  });
}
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
export const raritiesFor = (S, m) => {
  const own = weaponOf(m);
  return rarities(S).filter(k => RARE[m.cls].includes(k) && k !== own);
};
/** What an ordinary weapon costs once somebody has had the free exchange, or has been below. */
export const PLAIN = 50;
/** What it costs to give somebody the weapon `k` now. */
export const weaponCost = (m, k) => WEAPONS[k].cost || (mayTrade(m) ? 0 : PLAIN);
/** Sells somebody another weapon in place of the one they have, on any visit: any ordinary one, or a rarer one that Bastien has now. The smith's work goes over to it, and a rarer one comes with one improvement more, or a common weapon would be the better buy. */
export function buyWeapon(S, id, k) {
  const m = member(S, id);
  if (!m || isDead(m) || k === weaponOf(m)) return false;
  const rare = raritiesFor(S, m).includes(k);
  if ((!rare && !CHOICE[m.cls].includes(k)) || S.gold < weaponCost(m, k)) return false;
  return atForge(S, m, weaponCost(m, k), () => {
    m.wep = k;
    m.shot = 0;
    if (rare) m.plus.w = Math.max(m.plus.w || 0, Math.min(topOf(S), (m.plus.w || 0) + 1));
    letGo(S, m);
  });
}

// ---------- the gate, and what to do next

/** The levels that the party can go to: every one it has reached, and always the first. */
export const levelsOpen = S => Array.from({ length: Math.max(1, S.deepest || 0) }, (_, i) => i + 1);

/** What the party can pay for at the reeve's, and the gold from which the advice speaks of it: a night, potions and camping gear come first. */
const GIFTS = ['giftdoors', 'giftgrain', 'giftschool'],
  SPARE = 600;
const list = L => (L.length < 3 ? L.join(' and ') : L.slice(0, -1).join(', ') + ' and ' + L.at(-1));
/** Who the story sends the party to, by the name that it uses, and the place in town where each of them is. */
const PEOPLE = { odile: 'odile', 'miss cj': 'school', edda: 'edda' };
/** The place that a sentence from GOALS() in story.js sends the party to: where the person is that it names, or else the inn or the gate. */
export const goalPlace = t =>
  PEOPLE[Object.keys(PEOPLE).find(k => t.toLowerCase().includes(k))] || (/ at the inn/.test(t) ? 'inn' : 'gate');
/** One sentence that says what would be sensible now, and the place it speaks of. */
export function advice(S) {
  const dead = S.party.filter(isDead),
    room = MOST - S.party.length,
    cheap = S.recruits.some(m => askingOf(S, m) <= S.gold);
  if (dead.length) {
    const can = dead.some(m => S.gold >= raiseCost(m)),
      who = list(dead.map(m => m.name)),
      is = dead.length > 1 ? 'are' : 'is';
    if (can) return { place: 'chapel', t: `${who} ${is} dead. Brother Anselm at the chapel can call the dead back.` };
    if (room && cheap) return { place: 'inn', t: `${who} ${is} dead, and there is too little gold. Hire somebody at the inn.` };
    if (!can && who.length) {
      const rest = dead.filter(m => m !== leaderOf(S.party));
      return rest.length && !room
        ? {
            place: 'inn',
            t: `${list(rest.map(m => m.name))} ${rest.length > 1 ? 'are' : 'is'} dead. Let them go at the inn, or go on without them.`,
          }
        : alone(S)
          ? { place: 'inn', t: `${who} ${is} dead. Let them go at the inn, and hire somebody else.` }
          : { place: 'gate', t: `${who} ${is} dead, and there is too little gold. Go on without them.` };
    }
  }
  // A wound comes before any errand, or a ring for Edda would hide that somebody can hardly stand.
  const hurt = n => living(S).some(m => m.hp < maxOf(m) * n);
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
  const p = living(S).find(mayLearn);
  if (p) return { place: 'talents', t: `${p.name} can learn a talent. Choose "Talents" below, then go to the abbey gate.` };
  const r = living(S).find(canRaise);
  if (r) return { place: 'talents', t: `${r.name} can raise an ability score. Choose "Talents" below, then go to the abbey gate.` };
  // Without the gold for it the chapel can do nothing more, and the advice would never change.
  if (hurt(0.8) && S.gold >= healAllCost(S))
    return { place: 'chapel', t: 'Not everybody is well. Brother Anselm at the chapel can heal the rest of the wounds.' };
  if (S.deepest && living(S).some(m => ['w', 'a'].some(s => m.plus[s] < topOf(S) && S.gold >= forgeCost(m, s)))) {
    return { place: 'forge', t: 'There is gold to spend. Bastien can improve weapons and armour.' };
  }
  if (living(S).some(m => !whyTemper(S, m)))
    return { place: 'forge', t: 'There is gold to spend. Bastien can work bell bronze into a weapon.' };
  if (S.gold >= SPARE && S.flags?.corvane && GIFTS.some(k => !S.flags[k]))
    return { place: 'odile', t: 'There is more gold than the party needs. Odile Marrick knows what the town is short of.' };
  if (!S.deepest && living(S).some(mayTrade))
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
    potions = S.potions,
    hp = S.party.map(m => m.hp),
    said = apply(S, fx, who),
    out = [];
  const points = n => some(n, 'hit point', 'hit points');
  if (fx.gold && S.gold !== gold) out.push(some(S.gold - gold, 'gold'));
  if (S.potions !== potions) out.push(some(S.potions - potions, 'potion', 'potions'));
  if (fx.all && S.party.some((m, i) => m.hp !== hp[i])) out.push(`Everybody: ${points(fx.all)}`);
  const i = S.party.indexOf(who);
  if (fx.hp && who.hp !== hp[i]) out.push(`${who.name}: ${points(who.hp - hp[i])}`);
  if (fx.blessed) out.push('The next fight begins with Bless.');
  if (fx.casts) out.push('Every spell can be cast one more time in the next fight.');
  if (fx.dread) out.push('The next fight will be harder.');
  if (fx.xp) out.push(`+${fx.xp} experience`);
  return [...out, ...said];
}
/** What the words of the story have not told already. A sum that differs from theirs is kept, for example when somebody could not lose as much. */
export function untold(gains, words) {
  const w = words.toLowerCase(),
    said = {
      gold: n => new RegExp(`\\b${n} gold\\b`),
      potion: n => (n > 1 ? /two healing potions/ : /healing potion\b/),
      'hit point': (n, sign, all) => new RegExp(`${all ? 'everybody[^.]*' : ''}${sign === '+' ? 'heals' : 'loses'} ${n} hit points?\\b`),
    };
  return gains.filter(g => {
    const m = /^(?:(.+): )?([+-])(\d+) (gold|potion|hit point)s?$/.exec(g);
    if (!m) return !w.includes(g.toLowerCase().replace(/\.$/, ''));
    return !said[m[4]](+m[3], m[2], m[1] === 'Everybody').test(w);
  });
}
/** What a natural 20 brings, as a list of words. Everything that is rolled on the large die uses this. */
export const natural20 = (S, who) => effect(S, { xp: 100, ...(S.next.blessed ? { potion: 1 } : { blessed: 1 }) }, who);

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
    Object.assign(S.talk, arrive(S, talkOf(S.talk.id), S.talk.to));
    return true;
  }
  S.left = { thing: S.talk.thing ?? null, later: S.talk.later || 0 };
  noNews(S, S.talk.id);
  S.talk = null;
  return true;
}

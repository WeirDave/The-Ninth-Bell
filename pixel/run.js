// A run: the map, what happens at each stop, and what the party carries. Plain data and no drawing, so all of it can be saved and tested.
import { GEAR, POTION, DEFAULT_SPELLS, Fight, flatten } from './rules.js';
import { TALENTS, TREE, CLASS, whose, cost, holds, bar, renew, exchanged } from './talents.js';
export const WHO = ['corvin', 'brannoc', 'wren', 'isaude'],
  NAME = { corvin: 'Corvin', brannoc: 'Brannoc', wren: 'Wren', isaude: 'Isaude' },
  MAXHP = { corvin: 20, brannoc: 44, wren: 27, isaude: 31 };
const OLD_GEAR = Object.keys(GEAR).filter(k => GEAR[k].who); // what the four of a run can find
export const ARMS = { corvin: 'Staff', brannoc: 'Long Sword', wren: 'Bow and Daggers', isaude: 'Mace' },
  WORN = { corvin: 'Robe', brannoc: 'Plate Mail', wren: 'Leather Armour', isaude: 'Chain Mail' };
export const LAST = 8,
  LANES = 4,
  TOP = 3; // The boss waits on layer LAST. TOP is as far as the smith can improve one thing.
export const STOPS = {
  fight: { n: 'Crypt', d: 'Break the seal of the bell, and leave nobody standing. Choose one of three rewards.' },
  vault: { n: 'Guarded Vault', d: 'A hard fight. Everybody guarding it must fall.' },
  camp: { n: 'Camp', d: 'A dry corner. Rest, or get ready for what comes next.' },
  smith: { n: 'Smith', d: 'Improve weapons and armour for gold.' },
  event: { n: 'Something in the Dark', d: 'It could go either way.' },
  boss: { n: 'Prior Aldous', d: 'The end of the Undercroft. He must fall, and then whoever is left.' },
};
/** What each step is called, and what is found on arriving at the choice before it. */
export const STEPS = [
  ['The Abbey Door', 'The door stands open. Far below, the bell is ringing.'],
  ['The Broken Stair', 'The first of the dead are beaten. There are more of them further down.'],
  ['The Hall of Urns', 'Somebody has lit candles here. The dead know that the party is coming.'],
  ['The Locked Rooms', 'The monks kept their treasures here, and dead guards still protect them.'],
  ['The Quiet Cells', 'It is quieter here, but the bell can still be heard.'],
  ['The Reliquary', 'The names of the priors are cut into the wall. The last of them is Aldous.'],
  ['The Drowned Passage', 'The bell can be felt through the floor now.'],
  ['The Last Chapel', 'This is the last place to get ready. Prior Aldous is close.'],
  ['The Ninth Bell', 'Prior Aldous stands beside the bell. He has been waiting.'],
];
/** The step that is being chosen now, counted from 0. */
export const step = R => (R.at ? R.map[R.at].l + 1 : 0);
/** The run's own dice. They are saved with it, so loading a save does not roll again. */
export const dice = R => {
  R.s = (R.s + 0x6d2b79f5) >>> 0;
  const s = R.s;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (R, L) => L[Math.floor(dice(R) * L.length)],
  COST = { skel: 2, archer: 2, sworn: 3, ghoul: 4, guard: 4 };
function band(R, budget, l) {
  const L = [],
    n = k => L.filter(q => q === k).length;
  while (budget >= 2 && L.length < 10) {
    const k = pick(
      R,
      Object.keys(COST).filter(q => COST[q] <= budget && n(q) < { skel: 4, archer: 3, sworn: 3, ghoul: 3, guard: l ? 2 : 1 }[q]),
    );
    if (!k) break;
    L.push(k);
    budget -= COST[k];
  }
  return L;
}
const ODDS = [
    { fight: 1 },
    { fight: 6, event: 4 },
    { fight: 5, event: 3, smith: 2 },
    { vault: 4, fight: 4, event: 2 },
    { camp: 5, smith: 3, event: 2 },
    { vault: 4, fight: 4, event: 2 },
    { fight: 5, event: 3, smith: 2 },
    { camp: 7, smith: 3 },
  ],
  SURE = { 3: 'vault', 4: 'camp', 5: 'vault', 7: 'camp' };

export function chart(R) {
  const N = {},
    at = (l, lane) => (N[l + '-' + lane] ||= { id: l + '-' + lane, l, lane, to: [] }),
    link = (a, b) => {
      if (!a.to.includes(b.id)) a.to.push(b.id);
    };
  for (let w = 0; w < 8; w++) {
    let lane = w < LANES ? w : Math.floor(dice(R) * LANES);
    let a = at(0, lane);
    for (let l = 1; l < LAST; l++) {
      let to = Math.max(0, Math.min(LANES - 1, lane + Math.floor(dice(R) * 3) - 1));
      if (to !== lane && N[l - 1 + '-' + to]?.to.includes(l + '-' + lane)) to = lane;
      const b = at(l, to);
      link(a, b);
      a = b;
      lane = to;
    }
    link(a, at(LAST, 1.5));
  }
  // More forks: a stop with one way on gets a second one wherever that crosses no other path.
  for (const n of Object.values(N))
    if (n.l < LAST - 1 && n.to.length === 1 && dice(R) < 0.8)
      for (const d of dice(R) < 0.5 ? [1, -1] : [-1, 1]) {
        const m = N[n.l + 1 + '-' + (n.lane + d)];
        if (
          !m ||
          n.to.includes(m.id) ||
          Object.values(N).some(q => q.l === n.l && q !== n && q.to.some(t => (N[t].lane - m.lane) * (q.lane - n.lane) < 0))
        )
          continue;
        link(n, m);
        break;
      }
  for (let l = 0; l < LAST; l++) {
    const L = Object.values(N).filter(n => n.l === l);
    for (const n of L) {
      const O = Object.entries(ODDS[l]);
      let q = dice(R) * O.reduce((s, [, v]) => s + v, 0);
      n.k = O.find(([, v]) => (q -= v) <= 0)?.[0] || O[0][0];
    }
    if (SURE[l] && !L.some(n => n.k === SURE[l])) pick(R, L).k = SURE[l];
  }
  // When a stop leads to only one kind of place, one of those places changes, so that there is something to choose.
  for (const n of Object.values(N))
    if (n.l < LAST - 1 && n.to.length > 1) {
      const T = n.to.map(i => N[i]);
      if (T[0].l > 0 && T.every(t => t.k === T[0].k)) {
        const o = Object.keys(ODDS[T[0].l]).filter(k => k !== T[0].k);
        if (o.length) T.at(-1).k = pick(R, o);
      }
    }
  for (let l = 0; l < LAST; l++) {
    const L = Object.values(N).filter(n => n.l === l);
    if (SURE[l] && !L.some(n => n.k === SURE[l])) pick(R, L).k = SURE[l];
  }
  // No way round has fewer than three fights before the Prior, or a party could arrive there with nothing.
  const fights = n => (n.k === 'fight' || n.k === 'vault' ? 1 : 0),
    fewest = n => {
      const T = n.to.map(i => fewest(N[i])).sort((a, b) => a.c - b.c);
      return { c: fights(n) + (T[0]?.c || 0), way: [n, ...(T[0]?.way || [])] };
    };
  for (;;) {
    const w = Object.values(N)
      .filter(n => !n.l)
      .map(fewest)
      .sort((a, b) => a.c - b.c)[0];
    if (w.c >= 3) break;
    pick(
      R,
      w.way.filter(n => !fights(n) && ODDS[n.l]?.fight),
    ).k = 'fight';
  }
  N[LAST + '-1.5'].k = 'boss';
  const finds = [...OLD_GEAR],
    deck = Object.keys(TALES);
  for (const n of Object.values(N).sort((a, b) => a.l - b.l)) {
    n.seed = Math.floor(dice(R) * 1e9);
    n.depth = Math.floor(n.l / 3);
    if (n.k === 'fight') n.pack = band(R, 13 + n.l * 2.4, n.l);
    if (n.k === 'vault') {
      n.pack = band(R, 15 + n.l * 2.4, n.l);
      n.find = finds.length ? finds.splice(Math.floor(dice(R) * finds.length), 1)[0] : null;
    }
    if (n.k === 'boss') n.pack = ['prior', 'ghoul', 'skel', 'skel', 'archer'];
    if (n.k === 'event') n.tale = deck.length ? deck.splice(Math.floor(dice(R) * deck.length), 1)[0] : pick(R, Object.keys(TALES));
  }
  return N;
}
export function newRun(seed, grim = false) {
  const R = {
    v: 1,
    trees: 1,
    seed,
    s: seed >>> 0,
    grim,
    stage: 'map',
    at: null,
    been: [],
    gold: 40,
    potions: 1,
    hp: { ...MAXHP },
    gear: [],
    plus: {},
    spells: [...DEFAULT_SPELLS],
    talents: [],
    fresh: [],
    points: 0,
    next: {},
    offers: [],
    tale: null,
    fight: null,
    tally: { fights: 0, foes: 0, rounds: 0, fell: 0 },
  };
  R.map = chart(R);
  return R;
}
/** Hit points with everything that has been learned. */
export const maxOf = (R, k) => MAXHP[k] + R.talents.reduce((n, t) => n + ((whose(t) === k && TALENTS[t].hp) || 0), 0);
/** How many spells Corvin takes into a fight. */
export const slots = R => (R.talents.includes('memory') ? 5 : 4);
/** Talent points for winning here. The Prior gives none, as nothing comes after him. */
export const points = k => (k === 'vault' ? 3 : 2);
export const why = (R, id) => bar(id, R.talents, R.points);
export function learn(R, id) {
  if (why(R, id)) return false;
  R.points -= cost(id);
  R.talents.push(id);
  R.fresh.push(id);
  R.hp[whose(id)] += TALENTS[id].hp || 0;
  return true;
}
/** Something learned since the last fight that was won can be taken back, unless another talent rests on it. */
export function unlearn(R, id) {
  if (!R.fresh.includes(id)) return false;
  const L = R.talents.filter(t => t !== id);
  if (holds(id, R.talents)) return false;
  R.talents = L;
  R.fresh = R.fresh.filter(t => t !== id);
  R.points += cost(id);
  const k = whose(id);
  R.hp[k] = Math.max(1, Math.min(maxOf(R, k), R.hp[k] - (TALENTS[id].hp || 0)));
  R.spells = R.spells.slice(0, slots(R));
  return true;
}
/** Whether anything at all can be learned now. */
export const canLearn = R => Object.values(CLASS).some(c => TREE[c].flat().some(id => !why(R, id)));
/** The stops that can be walked to now. */
export const ways = R =>
  R.at
    ? R.map[R.at].to
    : Object.values(R.map)
        .filter(n => n.l === 0)
        .map(n => n.id);
export const here = R => R.map[R.at];
export function go(R, id) {
  if (R.stage !== 'map' || !ways(R).includes(id)) return false;
  R.at = id;
  R.been.push(id);
  const k = here(R).k;
  R.stage = k === 'fight' || k === 'vault' || k === 'boss' ? 'prep' : k;
  if (k === 'event') R.tale = { id: here(R).tale, said: null };
  return true;
}
const onward = R => {
  R.stage = 'map';
  R.offers = [];
  R.tale = null;
};
const mend = (R, k, n) => {
  R.hp[k] = Math.max(1, Math.min(maxOf(R, k), R.hp[k] + n));
};
/** The fight at this stop. Whatever was prepared for it is used up once it is won, not before. */
export const battle = R => {
  const n = here(R);
  return new Fight({
    seed: n.seed,
    depth: n.depth + (R.next.dread ? 1 : 0),
    pack: n.pack,
    goal: { fight: 'seal', vault: 'slay', boss: 'prior' }[n.k],
    spells: R.spells,
    gear: R.gear,
    plus: R.plus,
    hp: R.hp,
    potions: R.potions,
    blessed: R.next.blessed,
    casts: R.next.casts || 0,
    talents: R.talents,
  });
};
/** Everything that still has room to be improved, as [who, 'w' or 'a']. */
export const room = R => WHO.flatMap(k => ['w', 'a'].filter(s => (R.plus[k]?.[s] || 0) < TOP).map(s => [k, s]));
export const improve = (R, who, s) => {
  (R.plus[who] ||= {})[s] = (R.plus[who][s] || 0) + 1;
};
export const owned = (R, k) => R.gear.includes(k) || (GEAR[k].slot && R.gear.some(g => GEAR[g].slot && GEAR[g].who === GEAR[k].who));
/** What a weapon or a suit of armour is called now, with everything counted: a +2 find that the smith has improved once is a +3. */
export function called(R, who, s) {
  const G = R.gear.map(g => GEAR[g]).filter(g => g.who === who),
    f = s === 'w' ? G.find(g => g.slot) : G.find(g => g.ac),
    base = f ? f.n.replace(/ \+\d$/, '') : s === 'w' ? ARMS[who] : WORN[who],
    n = (R.plus[who]?.[s] || 0) + (f ? +(f.n.match(/\+(\d)$/)?.[1] || 0) : 0);
  return base + (n ? ' +' + n : '');
}

export function won(R, F) {
  const n = here(R);
  for (const h of F.heroes) {
    R.hp[h.kind] = h.down ? Math.ceil(h.max * 0.3) : h.hp;
    if (h.down) R.tally.fell++;
    else mend(R, h.kind, Math.ceil(h.max * 0.2));
  }
  R.potions = F.potions;
  R.next = {};
  R.fresh = [];
  R.fight = null;
  R.tally.fights++;
  R.tally.rounds += F.round;
  R.tally.foes += F.units.filter(u => u.side === 'foe' && u.dead).length;
  if (n.k === 'boss') {
    R.stage = 'done';
    return;
  }
  const pay = (n.k === 'vault' ? 45 : 30) + n.l * 3;
  R.gold += pay;
  R.paid = pay;
  R.points += points(n.k);
  R.stage = 'reward';
  if (n.k === 'vault') {
    const L = OLD_GEAR.filter(k => !owned(R, k) && k !== n.find),
      first = n.find && !owned(R, n.find) ? n.find : null,
      M = L.filter(k => !first || GEAR[k].who !== GEAR[first].who),
      A = [first, pick(R, M.length ? M : L)];
    if (!first)
      A[0] = pick(
        R,
        L.filter(k => k !== A[1]),
      );
    R.offers = A.filter(Boolean).map(id => ({ k: 'find', id }));
    if (R.offers.length) return;
  }
  const W = room(R),
    o = [];
  if (W.length) {
    const [who, slot] = pick(R, W);
    o.push({ k: 'plus', who, slot });
  }
  o.push({ k: 'potion', n: 2 });
  const hurt = WHO.reduce((s, k) => s + maxOf(R, k) - R.hp[k], 0);
  o.push(hurt > 35 && dice(R) < 0.6 ? { k: 'salve' } : { k: 'gold', n: 45 });
  R.offers = o;
}
export function take(R, i) {
  const o = R.offers[i];
  if (R.stage !== 'reward' || !o) return false;
  if (o.k === 'find') R.gear.push(o.id);
  else if (o.k === 'plus') improve(R, o.who, o.slot);
  else if (o.k === 'potion') R.potions += o.n;
  else if (o.k === 'gold') R.gold += o.n;
  else for (const k of WHO) mend(R, k, Math.ceil(maxOf(R, k) * 0.35));
  onward(R);
  return true;
}
export const lose = R => {
  R.fight = null;
  R.stage = 'lost';
};
/** Only a run that is not grim can go back to just before the fight. */
export const again = R => {
  if (R.stage !== 'lost' || R.grim) return false;
  R.stage = 'prep';
  return true;
};

export const CAMP = {
  rest: {
    n: 'Rest',
    d: 'Everybody heals half of their hit points.',
    f: R => {
      for (const k of WHO) mend(R, k, Math.ceil(maxOf(R, k) / 2));
    },
  },
  pray: {
    n: 'Pray',
    d: 'Everybody heals a little, and the next fight begins with Bless.',
    f: R => {
      for (const k of WHO) mend(R, k, Math.ceil(maxOf(R, k) * 0.15));
      R.next.blessed = 1;
    },
  },
  study: {
    n: 'Study',
    d: 'Corvin can cast every spell one more time in the next fight.',
    f: R => {
      R.next.casts = (R.next.casts || 0) + 1;
    },
  },
};
export function camp(R, k) {
  if (R.stage !== 'camp' || !CAMP[k]) return false;
  CAMP[k].f(R);
  onward(R);
  return true;
}
export const price = (R, who, s) => 40 + 30 * (R.plus[who]?.[s] || 0);
export { POTION };
export function forge(R, who, s) {
  if (R.stage !== 'smith' || (R.plus[who]?.[s] || 0) >= TOP || R.gold < price(R, who, s)) return false;
  R.gold -= price(R, who, s);
  improve(R, who, s);
  return true;
}
export function buy(R) {
  if (R.stage !== 'smith' || R.gold < POTION) return false;
  R.gold -= POTION;
  R.potions++;
  return true;
}
export const leave = R => {
  if (R.stage === 'smith' || (R.stage === 'event' && R.tale?.said)) {
    onward(R);
    return true;
  }
  return false;
};

/** Things met on the way. `p` is the chance that it goes well, `no` says why an option cannot be taken. */
const all = (R, n) => {
    for (const k of WHO) mend(R, k, n);
  },
  better = (R, s) => {
    const W = room(R).filter(q => !s || q[1] === s);
    if (!W.length) {
      R.gold += 40;
      return '40 gold';
    }
    const [who, slot] = pick(R, W);
    improve(R, who, slot);
    return called(R, who, slot);
  };
export const TALES = {
  box: {
    n: 'A Strongbox',
    d: 'An iron box is chained to the wall. It has a good lock, and a small hole beside it. That may be a trap.',
    o: [
      {
        n: 'Wren picks the lock',
        p: 65,
        y: R => {
          R.gold += 65;
          return 'It opens without a sound. There are 65 gold pieces inside.';
        },
        x: R => {
          mend(R, 'wren', -8);
          return 'A needle comes out of the hole. Wren loses 8 hit points, and the lock holds.';
        },
      },
      {
        n: 'Brannoc breaks it open',
        y: R => {
          R.gold += 30;
          return 'It takes six blows. Half of the coins roll away down a drain. 30 gold pieces are left.';
        },
      },
      { n: 'Leave it alone', y: () => 'The party leaves the box alone and goes on.' },
    ],
  },
  monk: {
    n: 'A Monk at Prayer',
    d: 'A dead monk kneels in the dust with his back to the party. He has been dead for a long time, but he still says his prayers.',
    o: [
      {
        n: 'Isaude kneels beside him',
        p: 70,
        y: R => {
          R.next.blessed = 1;
          return 'They finish the prayer together. He thanks her, and then he is at rest. The next fight begins with Bless.';
        },
        x: R => {
          all(R, -4);
          return 'He turns round and screams. Everybody loses 4 hit points.';
        },
      },
      {
        n: 'Search the room quietly',
        y: R => {
          R.potions++;
          return 'He does not look up. There is a healing potion behind the altar.';
        },
      },
    ],
  },
  stair: {
    n: 'A Drowned Stair',
    d: 'The steps go down into black water. Something made of metal shines at the bottom.',
    o: [
      {
        n: 'Brannoc dives for it',
        p: 60,
        y: R => `Brannoc comes up with good steel. The party now has: ${better(R, 'a')}.`,
        x: R => {
          mend(R, 'brannoc', -12);
          return 'It was the eye of a monster, and it bites him. Brannoc loses 12 hit points before he gets out of the water.';
        },
      },
      { n: 'Go round by the ledge', y: () => 'It takes longer, but nobody gets wet and nobody is hurt.' },
    ],
  },
  books: {
    n: 'A Shelf of Wet Books',
    d: 'Most of the books have rotted. A few near the top are still dry. One of them is warm, so there must be magic in it.',
    o: [
      {
        n: 'Corvin reads the warm one',
        p: 65,
        y: R => {
          R.next.casts = (R.next.casts || 0) + 1;
          return 'It is a good book of spells. Every spell can be cast one more time in the next fight.';
        },
        x: R => {
          mend(R, 'corvin', -7);
          return 'The book is cursed, and it burns his hands. Corvin loses 7 hit points and closes it again.';
        },
      },
      {
        n: 'Burn them and get warm',
        y: R => {
          all(R, 5);
          return 'The books make a good fire, and everybody gets warm. Everybody heals 5 hit points.';
        },
      },
    ],
  },
  grate: {
    n: 'A Hand Through the Grate',
    d: 'A hand reaches through a grate in the wall. Somebody is locked in there, and still alive. "Please," says a voice. "Give me something to drink."',
    o: [
      {
        n: 'Give a healing potion',
        no: R => (R.potions ? '' : 'No potions'),
        y: R => {
          R.potions--;
          return `The prisoner drinks it, and gives the party something in return. The party now has: ${better(R, 'w')}.`;
        },
      },
      {
        n: 'Bend the bars',
        p: 45,
        y: R => {
          R.gold += 50;
          return 'A thin woman climbs out. She gives the party 50 gold pieces to thank them, and runs for the stairs.';
        },
        x: R => {
          R.next.dread = 1;
          return 'The bars do not move, but they make a loud noise, and the dead have heard it. The next fight will be harder.';
        },
      },
      { n: 'Walk on', y: () => 'The party goes on, and leaves the prisoner behind the wall.' },
    ],
  },
  candles: {
    n: 'Nine Candles',
    d: 'Eight candles are burning on an altar, and the ninth has never been lit. Beside them is a dish for gifts of money.',
    o: [
      {
        n: 'Put 35 gold in the dish',
        no: R => (R.gold >= 35 ? '' : 'Not enough gold'),
        y: R => {
          R.gold -= 35;
          for (const k of WHO) R.hp[k] = maxOf(R, k);
          return 'The saint accepts the gift. Everybody is healed completely.';
        },
      },
      {
        n: 'Light the ninth candle',
        p: 50,
        y: R => `A hidden drawer opens in the altar, and there is a gift in it. The party now has: ${better(R)}.`,
        x: R => {
          R.next.dread = 1;
          return 'All nine candles go out, and the dead grow stronger. The next fight will be harder.';
        },
      },
      { n: 'Leave the dark alone', y: () => 'The party does not touch the candles, and goes on.' },
    ],
  },
  tomb: {
    n: 'An Open Tomb',
    d: 'Somebody has pushed the lid aside from within. The tomb is empty, except for a sword.',
    o: [
      {
        n: 'Take what is there',
        p: 55,
        y: R => {
          R.gold += 25;
          return `The dead owner does not come back. The party gains 25 gold, and now has: ${better(R, 'w')}.`;
        },
        x: R => {
          all(R, -5);
          return 'The dead owner comes back and attacks the party. Everybody loses 5 hit points before it is beaten.';
        },
      },
      {
        n: 'Close the lid',
        y: R => {
          all(R, 4);
          return 'The party closes the tomb out of respect for the dead. Everybody heals 4 hit points.';
        },
      },
    ],
  },
};
/** Settles one choice. Returns false if it cannot be made. */
export function choose(R, i) {
  const o = R.stage === 'event' && !R.tale.said && TALES[R.tale.id].o[i];
  if (!o || o.no?.(R)) return false;
  const ok = o.p === undefined || dice(R) * 100 < o.p;
  R.tale.said = (ok ? o.y : o.x)(R);
  R.tale.ok = ok;
  return true;
}

/** A run read back from a save, or null if it cannot be used. Anything a later version adds must get its default here. */
export function load(text) {
  try {
    const R = JSON.parse(text);
    if (!R || R.v !== 1 || !R.map || !R.hp) return null;
    R.next ||= {};
    R.offers ||= [];
    R.tally ||= { fights: 0, foes: 0, rounds: 0, fell: 0 };
    R.gear = R.gear.filter(k => GEAR[k]);
    if (!R.talents) {
      /* begun before version 2.1.0 */ R.talents = [];
      R.fresh = [];
      R.points = 2 * R.tally.fights + (R.stage === 'done' ? -2 : 0);
    }
    Object.assign(R, renew(R.talents, R.fresh));
    if (!R.trees) Object.assign(R, exchanged(R), { trees: 1 });
    for (const u of R.fight?.units || []) if (u.tal) u.tal = renew(u.tal).talents;
    flatten(R.fight);
    if (R.stage === 'fight' && !R.fight) R.stage = 'prep';
    return R;
  } catch {
    return null;
  }
}

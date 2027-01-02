// The story of the pixel version, told in the 3D version. The words are read from pixel/story.js, so there is one story and not two that drift
// apart. This file turns its conversations into the form that story.js and scenes.js use, answers its questions about what the party has done,
// and pays out what its answers promise.
import {
  TALK,
  BOSS,
  EVENTS,
  ENDINGS as PAGES,
  AFTER,
  NOTES,
  INTRO as OPENING,
  ARRIVAL,
  WELCOME,
  welcomeOf,
  check,
  say,
  actor,
  barred,
} from '../pixel/story.js';
import { TALES, WAIT } from '../pixel/tales.js';
import { isA, partsOf } from '../pixel/classes.js';
import { rnd, dist } from './util.js';
import { LEVELS, SPELLS } from './data.js';
import { BASES, enchant, genItem, isMagic, named, displayName } from './items.js';
import { FINDS } from './finds.js';
import { raised } from './pixfinds.js';

/** Where the two versions are not built alike: the Foundry lies below a mine here. */
export const ELSEWHERE = [
  ['He is in the Ossuary, on the fourth level.', 'He is in the Foundry, on the fifth level.'],
  ['I need the key to the Ossuary stairs.', 'I need the key to the bronze door.'],
  ['the key to the lower stairs', 'the key to the bronze door'],
  ['Take the key to the Ossuary.', 'Take the key to the bronze door.'],
  ["she'll be on the third level, where the cells are", "she'll be in the Ossuary, where the cells are"],
  ['Go down to the Foundry.', 'Go down to the ninth bell.'],
  // Old Nan Tully keeps the custom here, and she is still alive.
  [
    "I stopped doing it when Gran died. I think I'd better start again.",
    "I stopped doing it when Gran died, and her sister Nan has done it alone ever since. I think I'd better go and help her.",
  ],
  // Tobin Orr is older here, and he swore himself to the bell.
  [
    "My nephew Tobin. He's fourteen. He went down on the third night to see how the furnace smoke could come up through solid rock. It was a good question, and I told him so. That's why he went.",
    "My nephew Tobin. He's eighteen. He heard that they were giving away red robes down there, and something to believe in. I told him that anything they give away for nothing is worth exactly that. It was true, and I wish I hadn't said it.",
  ],
  // Joss stands outside his inn here.
  ['Come in, and shut the door before the snow gets in! Welcome', 'Welcome'],
  // Burning oil is rubbed on a weapon here, and the chapel sells it.
  [
    'throw burning oil at it. Pell sells it in his shop.',
    'rub burning oil on a weapon before you fight it. Brother Anselm sells it at the chapel.',
  ],
  ["I'll pick up a few flasks from Pell.", "I'll pick up a few flasks from Brother Anselm."],
  [
    '"Somebody always misses. And give them to whoever throws best: a thief, a ranger or a mage."',
    '"One flask only does for one weapon, and it burns out after a while. Keep it for whoever hits most often."',
  ],
  // Pell keeps a stall on the green here, and sells apples.
  ['She lived upstairs. On the third night', 'She lived in the room next to mine. On the third night'],
  [
    '"Brother Anselm makes potions, and people kneel to him," she used to say. "You make potions, and people ask you for change."',
    '"Brother Anselm mends people, and they kneel to him," she used to say. "You sell turnips, and they ask you for change."',
  ],
  [
    'She turns every jar until the label faces the front, which I always forget.',
    'She turns every apple until its best side faces the front, which I always forget.',
  ],
  [
    'Afterwards she turns every jar until the label faces the front, and she looks',
    'Afterwards she turns every apple until its best side faces the front, and she looks',
  ],
  ['He moves the jars further back on the shelf.', 'He moves the apples further back on the stall.'],
  ['and he turns the jars to the front himself.', 'and he turns the apples to the front himself.'],
  [
    "Pell's mother is at rest, and nobody comes at night to straighten the jars in his shop. He does it himself now, every evening. Then he says good night to her, and puts a lamp in the window all the same.",
    "Pell's mother is at rest, and nobody comes at night to straighten the apples on his stall. He does it himself now, every evening. Then he says good night to her, and leaves a lamp on the counter all the same.",
  ],
];
export const here = t => ELSEWHERE.reduce((s, [a, b]) => s.replace(a, b), t);

/** What the party has done, in the words of the pixel version. Whatever this version records in its own way is worked out from that. */
export const DONE = {
  odile: g => g.q('main') >= 1,
  prior: g => g.q('main') >= 3,
  corvane: g => g.flag('corvaneDead') || g.q('main') >= 6,
  founder: g => g.flag('founderDead') || g.q('main') >= 7,
  marrow: g => g.flag('marrowDead'),
  edda: g => g.q('tam') >= 1,
  tam: g => g.q('tam') >= 2,
  ringback: g => g.q('tam') >= 3,
  lamp: g => g.flag('px')?.lamp,
  isaude: g => g.q('isaude') >= 2,
  isaudetold: g => g.q('isaude') >= 3,
  shoe: g => g.hasItem('letter1'),
  name: g => g.flag('name') || g.hasItem('letter2') || g.hasItem('letter3') || g.q('ysolde') >= 3,
  written: g => g.q('ysolde') >= 3,
  tobin: g => ['home', 'slain'].includes(g.deed('apprentice')),
  wat: g => g.flag('priorName') || g.flag('read_l2_1'),
  list: g => g.flag('read_l5_1'),
  kind: g => g.flag('kind'),
};
/** What else happens here when the story notes something down. */
const THEN = {
  odile: g => g.quest('main', 1),
  kind: g => {
    g.set('kind', 1);
    g.party_xp(100);
  },
  edda: g => g.quest('tam', 1),
  lamp: g => g.quest('isaude', 1),
  name: g => {
    g.set('name', 1);
    g.quest('ysolde', 2);
  },
  written: g => {
    g.set('name', 1);
    g.quest('ysolde', 3);
    g.party_xp(4000);
    g.gift(isA(g.hero.ch, 'mage') ? 'wizring' : 'prot2', 'freering', 'wispearl', 'cloake');
  },
  tam: g => {
    if (!g.hasItem('ringq')) {
      g.quest('tam', 1);
      g.addItem(named('ringq'));
      g.onQuestItem('ringq');
    }
  },
  clappers: g => g.quest('clappers', 1),
  clapperstold: g => g.quest('clappers', 2),
  beds: g => g.quest('beds', 1),
  bedstold: g => g.quest('beds', 2),
  soldiers: g => g.quest('soldiers', 1),
  toldsoldiers: g => g.quest('soldiers', 2),
  // Each gives one thing that has a name here, so there is no other gift on top of it.
  // The same things lie about as treasure. Whoever has found the first of a list is given the next, and never a second of the same.
  ringback: g => {
    g.takeQuest('ringq');
    g.quest('tam', 3);
    g.gift('stout', 'speedb', 'dexg', 'health');
    g.party_xp(900);
  },
  isaudetold: g => {
    g.quest('isaude', 3);
    g.gift('saintbone', 'health', 'wispearl', 'prot2');
    g.party_xp(1500);
  },
  knew: g => {
    g.set('founderShaken', 1);
    g.party_xp(3000);
  },
  paid1: g => g.party_xp(500),
  paid2: g => g.party_xp(1000),
  mrspell: g => g.quest('pell', 1),
  childtold: g => g.quest('pell', 2),
  end_home: g => g.end('home'),
  end_eight: g => g.end('eight'),
  end_break: g => g.end('break'),
  end_rope: g => g.end('rope'),
};

/** The game as the conditions of the pixel version see it. */
export const view = (g, talk) => ({
  party: g.party.map(p => ({ name: p.name, cls: p.ch.cls, hp: p.up ? p.hp : 0, ab: p.st.ab, tale: p.ch.tale, is: p })),
  gold: g.goldN,
  fame: g.px ? g.fame() : 0,
  deepest: g.deepest(),
  talk,
  potions: g.pack.filter(i => i.base === 'potion' && i.sub === 'heal').reduce((n, i) => n + i.qty, 0),
  flags: new Proxy({}, { get: (_, k) => typeof k === 'string' && !!(Object.hasOwn(DONE, k) ? DONE[k](g) : g.flags.px?.[k]) }),
});

const key = k => (k === 'a' ? 'start' : k);
/** The first text of a list that fits, as an entry of that list. */
const fit = (t, V) => (typeof t === 'string' ? { t } : t.find(q => check(q.if, V)) || { t: '' });

/**
 * One conversation of the pixel version as { again, back, remind, d }.
 *   first   texts of this version that come before the greetings, as [condition, text, what is said while an answer to it is waiting]
 *   drop    parts that this version tells in its own way: they go, and so do the answers that lead there
 *   skip    greetings to leave out, by the flag that they wait for
 *   top     answers of this version that come first, and more, the ones that come before the way out
 *   late    parts that can still be begun after the end of the story
 *   when    further conditions for an answer, by the part it leads to, and on, what else happens in a part
 *   shut    what every way out does besides, with the words for it if it is not the way out of the pixel version
 *   settle  called when a thing in the halls is over and done with
 */
export function tell(T, { first = [], drop = [], skip = [], top = [], more = [], late = [], when = {}, on = {}, shut, settle, own } = {}) {
  const d = {},
    id = T.id,
    seen = g => view(g, { id }),
    told = (t, V, o) => here(say(t, V, o));
  const greet = (T.nodes.a.t, typeof T.nodes.a.t === 'string' ? T.nodes.a.t : T.nodes.a.t.filter(q => !skip.includes(q.if?.flag)));
  const early = g => first.find(([c]) => c(g)),
    over = g => !!g.flag('ended');
  /** The greeting which is being said now, if it waits for an answer. Nothing else of the story is offered beside that answer. */
  const reply = (g, V) => {
    if (early(g) || g.greeted === false) return null;
    const q = fit(greet, V),
      to = q.re || q.only;
    return to && !drop.includes(to) && (!when[to] || when[to](g)) && (!over(g) || late.includes(to)) ? q : null;
  };
  for (const [k, N] of Object.entries(T.nodes)) {
    if (drop.includes(k)) continue;
    const K = key(k),
      text = k === 'a' ? greet : N.t,
      o = [];
    N.o.forEach((q, i) => {
      if (drop.includes(q.to)) return;
      const spoken = /\{/.test(q.n) ? g => told(q.n, seen(g), q) : here(q.n),
        last = q.to === null && !q.ok,
        x = {};
      x.if = g => {
        const V = seen(g);
        if (q.re) return !early(g) && g.greeted !== false && fit(text, V).re === q.re && check(q.if, V);
        const asks = k === 'a' && reply(g, V);
        if (asks && (asks.re || asks.only !== q.to)) return false;
        return (
          (own || k !== 'a' || (last && !q.fx) || !over(g) || late.includes(q.to)) &&
          (!when[q.to] || when[q.to](g)) &&
          check(q.if, V) &&
          (!q.need?.flag || V.flags[q.need.flag])
        );
      };
      if (q.need?.cls || q.need?.gold || q.need?.potion) x.bar = g => barred(q, seen(g));
      const yes = `${K}_${i}y`,
        no = `${K}_${i}n`,
        end = (say_, fx) => ({
          pure: 1,
          t: g => told(say_, seen(g), q),
          do: g => {
            g.pay(fx, actor(q, seen(g))?.is, id);
            settle?.(g);
          },
          o: [[shut?.n || 'Go on.', null, shut ? { do: shut.do } : {}]],
        });
      if (q.p) {
        x.chk = [q.check, Math.round(q.p / 5) - 13, q.need?.cls];
        x.fail = no;
        d[no] = end(q.bad.say, q.bad.fx);
      }
      if (q.ok) d[yes] = end(q.ok.say, q.ok.fx);
      const fx = q.fx,
        done = last && !q.later;
      if (fx || (done && (shut || settle)))
        x.do = g => {
          if (fx) g.pay(fx, actor(q, seen(g))?.is, id);
          if (done) {
            settle?.(g);
            shut?.do(g);
          }
        };
      o.push([spoken, q.ok ? yes : q.to === null ? null : key(q.to), x]);
    });
    if (k === 'a') {
      o.splice(-1, 0, ...more);
      o.unshift(...top);
    }
    d[K] = {
      pure: 1,
      do: on[k],
      t: g => {
        const V = seen(g),
          e = k === 'a' && early(g);
        return e ? (typeof e[1] === 'function' ? e[1](g) : e[1]) : told(fit(text, V).t, V);
      },
      o,
    };
  }
  return {
    again: T.again,
    back: T.back?.length ? T.back : undefined,
    liked: T.liked?.map(here),
    wary: T.wary?.map(here),
    /** `read` tells whether a part has been read. A greeting that has been answered needs no reminder. */
    remind: (g, read) => {
      const V = seen(g),
        e = early(g),
        q = !e && fit(greet, V);
      return e ? e[2] : q?.b && !(q.re && read?.(q.re)) && told(q.b, V);
    },
    d,
  };
}
/** A conversation with somebody who already has parts of their own here: those stay unless the pixel version tells them. */
export const with_ = (T, o, d) => {
  const C = tell(T, o);
  return { ...C, d: { ...d, ...C.d } };
};
export { TALK, BOSS, EVENTS, NOTES, TALES };

/** What is said before a new game begins, and on the way in. */
export { OPENING, ARRIVAL };
/** For a party that went down before it came to her, and has promised her nothing yet. */
export const unmet = [
  g => g.deepest() > 0 && g.q('main') < 1,
  g => here(welcomeOf(view(g)).t),
  'There you are. So, how much do you already know?',
];
/** Odile pays what her letter promised, once. */
export const welcome = g => {
  if (!g.flags.px?.[WELCOME.flag]) g.pay(WELCOME);
};

/** The last pages, and what became of the people of Vessen. epilogue() in camp.js speaks of everybody else. */
export function pagesOf(g, kind) {
  const V = view(g);
  return PAGES[kind].pages.map(t => here(say(fit(t, V).t, V)));
}
const ELSE = ['isaude', 'jem', 'tobin'];
export function after(g, kind) {
  const V = view(g),
    f = V.flags;
  V.flags = new Proxy(f, { get: (t, k) => (k.startsWith?.('end_') ? k === 'end_' + kind : t[k]) });
  return [
    ...AFTER.filter(a => !ELSE.includes(a.if.flag) && check(a.if, V)).map(a => here(say(a.t, V))),
    ...V.party.filter(m => m.hp > 0 && m.tale?.end).map(m => TALES[m.tale.id].after[m.tale.end].replaceAll('{own}', m.name)),
  ];
}

// ---- what lies in the halls ----
export const findId = id => 'x_' + id;
const found = id => g => g.settleFind(id);
/** Everything in FINDS as somebody to talk to. */
export const HALLS = Object.fromEntries(
  Object.keys(FINDS).map(id => [
    findId(id),
    {
      n: EVENTS[id].n,
      role: FINDS[id].role || (g => LEVELS[g.levelId].n),
      ...tell(EVENTS[id], { settle: found(id), own: 1 }),
    },
  ]),
);

/** The stories of the people who were hired at the inn: told beside the fire, settled in the halls, and talked over beside the fire once more. */
// Who stands where each story leads: one of the dead, or somebody alive with a look of their own.
const STANDS = {
  reed: 'skelguard',
  fenn: 'monk',
  aumery: 'skelguard',
  bracken: 'zombie',
  boards: 'zombie',
  crane: 'zombie',
  ember: 'skeleton',
  quill: 'skeleton',
};
const ALIVE = {
  wil: { robe: '#4a4230', hair: '#8a5a34', sex: 'm', face: { jaw: -0.8 } },
  marit: { robe: '#3a4454', hair: '#b9b2a6', sex: 'f', cloak: '#2a2c36', hairdo: 'braid', face: { age: 1.2 } },
  dunn: { robe: '#3a332c', hair: '#4a4038', sex: 'm', beard: 0.4, face: { nose: 0.8 } },
  kit: { robe: '#2c3440', hair: '#6a4a30', sex: 'f', hairdo: 'loose', face: { jaw: -0.6 } },
};
const owner = (g, id) => g.party.find(p => p.ch.tale?.id === id);
export const LIVES = Object.fromEntries(
  Object.entries(TALES).flatMap(([id, T]) =>
    ['tell', 'place', 'last'].map(k => [
      `${id}:${k}`,
      {
        n: k === 'place' ? T.n : g => owner(g, id)?.name || T.n,
        role: g => LEVELS[g.levelId].n,
        look: ALIVE[id],
        ...tell(T[k], { own: 1, ...(k === 'place' ? {} : { shut: { n: 'Go back to the fire.', do: g => g.fireside() } }) }),
      },
    ]),
  ),
);

/** One sentence: what to do now. */
export function goalOf(g) {
  const V = view(g),
    f = V.flags,
    at = LEVELS[g.levelId].depth;
  if (g.flag('ended'))
    return g.flag('paid')
      ? 'The ninth bell is silent, and the story of Vessen is told.'
      : 'Go to Odile Marrick by the well, and tell her that it is over.';
  if (!at) {
    if (!f.odile) return 'Speak to Odile Marrick, the reeve who sent for help. She is standing by the well.';
    if (!V.deepest && g.alone()) return 'Hire some help at the inn, then go down through the abbey door.';
    if (g.drill) return 'Destroy the skeletons behind the stall.';
    if (g.practice()) return 'Help Pell Garrow, who is calling from his stall between the well and the inn. It is a fight to learn on.';
    if (f.tam && !f.ringback) return "Give Tam's wedding ring to Edda Harrow, the gravedigger.";
    if (f.corvane && !f.paid2) return 'Tell Odile Marrick who is ringing the bell.';
    if (f.prior && !f.corvane && !f.paid1) return 'Tell Odile Marrick that Prior Aldous has fallen, and be paid.';
    if (f.shoe && !f.name && f.corvane) return 'Show the little shoe to Miss CJ. She can find out whose it was.';
    if (f.founder)
      return f.name
        ? 'Go back down to the ninth bell, to the girl at the rope.'
        : "Find out the girl's name, or go back to the ninth bell and decide without it.";
    if (g.alone()) return 'Hire some help at the inn, then go down through the abbey door.';
    if (g.tired()) return 'Spells or prayers are used up. Rest at the inn to get them back.';
    const free = V.deepest ? 0 : g.roomFor();
    if (free)
      return `${free > 1 ? 'Two more people' : 'One more person'} can come with you. Look who is for hire at the inn, or go through the abbey door.`;
  }
  // What to do there is the last choice of the game, and the party has not made it yet.
  if (f.founder)
    return at === 6
      ? 'Go to the girl at the rope. What becomes of the bell is for the party to decide.'
      : f.name
        ? 'Go down to the ninth bell, to the girl at the rope.'
        : "Find out the girl's name, then go to her at the rope beside the ninth bell.";
  if (f.corvane)
    return f.name
      ? 'Stop Halvard Morrow, below the Foundry, before he casts the tenth bell.'
      : 'Stop Halvard Morrow, below the Foundry, and look for the name of his daughter.';
  if (at === 5) return 'Find Abbot Corvane, and ask him why the ninth bell rings.';
  if (f.prior)
    return at === 4
      ? g.flag('marrowDead')
        ? 'Take the stairs down to the Foundry, and find Abbot Corvane.'
        : 'Find the way down to the Foundry. Something very large lives in front of it.'
      : at === 3
        ? 'Find the stairs down to the Deep Cut. Abbot Corvane is in the Foundry below it.'
        : 'Go through the bronze door under the Ossuary, and down through the old mine to Abbot Corvane.';
  return at === 2
    ? 'Find Prior Aldous, and take the key of the bronze door from him.'
    : at === 1
      ? 'Find the stairs down to the Ossuary. Prior Aldous has the key of the bronze door.'
      : 'Go through the abbey door, and take the key from Prior Aldous in the Ossuary.';
}

const lifts = i =>
  i && !(i.pix && i.uniq) && ['weapon', 'armor', 'shield'].includes(BASES[i.base].t) && i.base !== 'robe' && (i.plus || 0) < 3;
/** Mixed into Game. */
export const Saga = {
  /** Pays out what an answer promises. `a` is the one who acted. */
  pay(fx, a, talk) {
    if (!fx) return;
    const D = Math.max(1, LEVELS[this.levelId].depth || this.deepest());
    a ||= this.hero;
    if (fx.gold > 0) this.gold(fx.gold);
    else if (fx.gold) {
      this.goldN = Math.max(0, this.goldN + fx.gold);
      this.ui.dirty = true;
    }
    if (fx.potion > 0) this.potion('heal', fx.potion);
    if (fx.all) for (const p of this.party) if (!p.dead) this.mend(p, fx.all);
    if (fx.hp) this.mend(a, fx.hp);
    for (const k of ['blessed', 'casts', 'dread'])
      if (fx[k]) this.flags.next = { ...this.flags.next, [k]: (this.flags.next?.[k] || 0) + fx[k] };
    if (fx.better) this.sharpen(fx.better, D);
    if (fx.find && !['ringback', 'isaudetold'].includes(fx.flag)) this.treasure(D);
    if (fx.xp) this.party_xp(fx.xp * 5 * D);
    if (fx.tale) this.taleStep(talk, fx.tale);
    // `kind` counts by itself: see renown.js.
    if (this.px && fx.fame && fx.flag !== 'kind' && !this.flags.px?.[fx.flag] && !this.flags.px?.[fx.mark]) this.townHears(fx.fame);
    if (fx.flag === 'ringback') this.set('tamHeard', 1);
    if (fx.mark && this.px) this.flags.px = { ...this.flags.px, [fx.mark]: 1 };
    if (fx.flag) this.note_(fx.flag);
  },
  note_(k) {
    if (this.flags.px?.[k]) return;
    this.flags.px = { ...this.flags.px, [k]: 1 };
    THEN[k]?.(this);
    this.ui.dirty = true;
    this.markers();
  },
  mend(p, n) {
    if (n < 0) this.scathe(p, -n);
    else this.heal(p, n);
  },
  /** One piece that somebody is using becomes better by one. */
  sharpen(kind, D) {
    const L = this.party
      .filter(p => !p.dead)
      .flatMap(p => ['main', 'off', 'armor'].map(s => [p, p.ch.equip[s]]))
      .filter(([, i]) => lifts(i) && (kind === 'any' || (BASES[i.base].t === 'weapon') === (kind === 'w')));
    if (!L.length) return this.gold(40 * D);
    const [p, i] = rnd.pick(L),
      n = (i.plus || 0) + 1;
    if (i.uniq || i.pix || Object.keys(i.props || {}).length) {
      i.plus = n;
      i.name = i.name.replace(/ \+\d$/, '') + ` +${n}`;
      i.value += 700;
    } else enchant(i, n);
    raised(i);
    i.known = true;
    this.refreshAll();
    this.log(`${p.name} now has: ${displayName(i)}`, 'loot');
  },
  /** One magical thing that is worth keeping. */
  treasure(D) {
    let i = null;
    for (let n = 0; n < 60 && !(i && isMagic(i)); n++) i = genItem(D, 2, SPELLS, this.found);
    i.known = true;
    if (!this.addItem(i)) this.dropAt(i, this.lead.x, this.lead.z);
  },
  /** A fight begins, and whatever the party has brought upon itself comes due. */
  comesDue() {
    const N = this.flags.next;
    if (!N) return;
    this.flags.next = null;
    const up = this.party.filter(p => p.up);
    if (N.blessed) {
      for (const p of up) p.buff('bless', 120);
      this.log('Somebody has blessed the party, and this fight begins with it', 'good');
    }
    if (N.casts) {
      const L = up.filter(p => Object.keys(p.ch.memo || {}).length);
      for (const p of L) for (const k in p.ch.memo) if (p.ch.memo[k] > 0) p.ch.ready[k] = (p.ch.ready[k] || 0) + N.casts;
      if (L.length) this.log('Every memorised spell can be cast one more time', 'good');
    }
    if (N.dread) {
      for (const f of this.foes)
        if (f.alert && !f.dead && !f.boss) {
          f.maxhp = Math.round(f.maxhp * 1.25);
          f.hp = Math.round(f.hp * 1.25);
        }
      this.log('These enemies knew that you were coming, and they are harder to kill', 'bad');
    }
    this.ui.dirty = true;
  },
  // ---- before and after a boss ----
  /** Something to be said as soon as nothing else is on the screen. It is kept in the save until it has been. */
  soon(id) {
    this.flags.soon = [...(this.flags.soon || []).filter(k => k !== id), id];
    if (id.endsWith('_after')) this.flags.fellOn = { ...this.flags.fellOn, [id]: this.levelId };
  },
  /** The words before a fight can be spoken in it. The words afterwards wait until it is over, and until the party is where the boss fell: it may have been carried home. */
  speakUp() {
    const L = this.flags.soon;
    if (!L?.length || this.modal || this.intro || this.over || this.vista > 0 || !this.hero.up) return;
    const id = L.find(k => k.endsWith('_before') || (!this.inFight && (this.flags.fellOn?.[k] || this.levelId) === this.levelId));
    if (!id) return;
    this.flags.soon = L.filter(k => k !== id);
    if (id.endsWith('_before') && !this.foes.some(f => !f.dead && id === f.mk + '_before')) return;
    this.ui.dialog(id, 'start');
  },
  // ---- the halls ----
  settled(id) {
    return !!this.flags.finds?.[id];
  },
  settleFind(id) {
    if (this.settled(id)) return;
    this.flags.finds = { ...this.flags.finds, [id]: 1 };
    const L = this.npcs.filter(n => n.npc === findId(id));
    for (const n of L) {
      this.fx.dust(n.x, 0.4, n.z, 8);
      n.dispose();
    }
    this.npcs = this.npcs.filter(n => !L.includes(n));
    this.ui.dirty = true;
    this.markers();
  },
  /** Whoever was hired and has been through a few fights begins to talk about themselves. Nobody tells a story that has been told in this game. */
  confide(a) {
    if (!a.ch.hired || a.ch.tale || (a.ch.fights || 0) < WAIT) return;
    const used = this.flags.tales || [],
      parts = partsOf(a.ch.cls),
      left = c => Object.keys(TALES).filter(id => TALES[id].cls === c && !used.includes(id)),
      // Somebody of two classes has more to choose from, and leaves a story for each of those who have only the one class.
      needed = c => this.party.filter(p => p !== a && p.ch.hired && !p.ch.tale && p.ch.cls === c).length,
      spare = parts.length > 1 ? parts.filter(c => left(c).length > needed(c)) : parts,
      from = spare.length ? spare : parts,
      L = Object.keys(TALES).filter(id => from.some(c => left(c).includes(id)));
    if (!L.length) return;
    const id = L[this.seed % L.length];
    this.flags.tales = [...used, id];
    a.ch.tale = { id, at: 0 };
  },
  /** The conversation that somebody who was hired would like to have beside the fire. */
  wish(a) {
    const T = a.ch.tale;
    return a.up && T && (T.at === 0 ? 'tell' : T.at === 2 ? 'last' : null);
  },
  taleStep(talk, how) {
    const id = talk.split(':')[0],
      a = owner(this, id),
      T = a?.ch.tale;
    if (!T) return;
    if (how === 'go') {
      T.at = 1;
      T.lv = 'l' + Math.min(5, Math.max(1, LEVELS[this.levelId].depth || this.deepest()) + 1);
      this.log(`${TALES[id].where} should be somewhere in ${LEVELS[T.lv].n.replace(/^The /, 'the ')}`, 'good');
      if (T.lv === this.levelId) this.layTale(a);
    } else if (how === 'done') {
      T.at = 3;
      const c = a.ch,
        k = Object.entries(c.ab)
          .filter(([, v]) => v < 18)
          .sort((p, q) => q[1] - p[1])[0]?.[0];
      if (k) {
        c.ab[k]++;
        a.refresh();
        this.log(`${a.name} is surer now, and one ability score has risen to ${c.ab[k]}`, 'good');
      }
    } else {
      T.at = 2;
      T.end = how;
      for (const n of this.npcs.filter(n => n.npc === id + ':place')) {
        this.fx.dust(n.x, 0.4, n.z, 8);
        n.dispose();
      }
      this.npcs = this.npcs.filter(n => n.npc !== id + ':place');
      this.markers();
    }
  },
  /** Puts what a story is about on the level where it belongs, always in the same place. */
  layTale(a) {
    const T = a.ch.tale;
    if (T?.at !== 1 || T.lv !== this.levelId || this.npcs.some(n => n.npc === T.id + ':place')) return;
    const m = this.world.map;
    if (!T.xz) {
      const R = m.rooms.filter(
        o => !['start', 'end', 'scene', 'cell'].includes(o.type) && dist({ x: o.cx, z: o.cz }, { x: m.start[0], z: m.start[1] }) > 14,
      );
      for (const o of rnd.shuffle([...R])) {
        const p = this.freeNear(o.cx + 0.5, o.cz + 0.5);
        if (p && this.world.path({ x: m.start[0] + 0.5, z: m.start[1] + 0.5 }, p)) {
          T.xz = [p.x, p.z];
          break;
        }
      }
    }
    if (T.xz) this.addNpc({ id: T.id + ':place', x: T.xz[0], z: T.xz[1], mon: STANDS[T.id] });
  },
};

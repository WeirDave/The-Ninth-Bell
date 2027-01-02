// The screens of a game outside the fight, and what passes between them: the opening, the halls, getting ready, rewards, camp, talents and the end.
import { pulse } from './motion.js';
import { ABIL, SPELLBOOK, PRAYERBOOK, usesOf, aloud, explain, GEAR, FOES, picOf } from './rules.js';
import * as Saga from './saga.js';
import { CLASSES, ABILITY_NAME } from './party.js';
import { isA, isPair, leaderOf } from './classes.js';
import { wish } from './tales.js';
import { FELL, mayLeave } from './past.js';
import { NOTES, ENDINGS, GOALS, talkOf, endingOf, endingPages, remark } from './story.js';
import { aboutOf, OTHER } from './foes.js';
import { taskOf, LESSON } from './goals.js';
import { harder, strength } from './danger.js';
import { themeOf, isSilent, SILENCE } from './themes.js';
import { END_ROOMS } from './endrooms.js';
import {
  drawWalk,
  roomNow,
  peering,
  lanternOn,
  mapShown,
  openMap,
  MAPBUTTON,
  updateWalk,
  walkKey,
  walkPos,
  walkStop,
  outside,
  lidMoving,
} from './walk.js';
import { CROSS, SHEET } from './map.js';
import { drawTown, townKey, drawBehind } from './town.js';
import { glow } from './street.js';
import { betterBy, worthOf, whyWear, withOn, placeFor } from './market.js';
import * as Thief from './thief.js';
import * as Skills from './skills.js';
import { SKILLS, ajar, heard, kindsIn, knowsFoes, knowsRoom, outlook, triesOf, stillUp } from './approach.js';
import { drawListening } from './listening.js';
import { drawResult } from './die.js';
import { KINDS } from './loot.js';
import { BREWS, brewsIn, countOf } from './brews.js';
import { drawFound, drawLock, foundKey, spotted } from './found.js';
import {
  drawTalk,
  talkKey,
  drawParty as people,
  bust,
  isRolling,
  beforeRoll,
  showRoll,
  endRoll,
  drawRolling,
  hearLevel,
  isLevel,
} from './talk.js';
import { bigger, coins } from './bar.js';
import { drawCreate, createKey } from './create.js';
import { drawOpening, openingKey, telling, drawArrival, arrivalKey } from './opening.js';
import {
  g,
  W,
  CR,
  DIM,
  GOLD,
  RED,
  GREEN,
  OR,
  rect,
  text,
  tw,
  mid,
  right,
  wrap,
  panel,
  sprite,
  icon,
  enlarged,
  headOf,
  palOf,
  shapeOf,
  ui,
  inBox,
  button,
  wideButton,
  big,
  wash,
  touch,
  short,
  uses,
  keyed,
  withKey,
  digit,
  menuButton,
  cursorAt,
} from './draw.js';
import { cap } from './keys.js';
import { SFX } from './sound.js';
import { slumber } from './music.js';
import { tell } from './voice.js';
import { K, LH, large, zoomed } from './large.js';
import { drawBigNote, turnBig } from './bigtalk.js';
import { PAGES } from './magic.js';
import { tree, cards, chosen, choose, forWhom, spellCards, spellHint, opt, keepOpt, toughOf } from './screens.js';
import { at, changes } from './doll.js';
import { sheet, drawCharacter } from './character.js';
import { journal, drawJournal } from './journal.js';
import { drawGrowth, growthKey, openGrowth, person as grower, drawRise, riseKey, rising } from './growth.js';

let page = 0,
  toast = null,
  whose = null,
  counted = null,
  /** How long the party has walked since the last message, and when the halls were last drawn and last come back to. */
  strolled = 0,
  drawn = 0,
  back = 0;
/** How long the party walks before somebody makes a remark, and how long nobody speaks up after a conversation, a fight or any other screen. */
const REMARK = 100000,
  CALM = 20000;
const menu = G => menuButton(() => G.menu());
const head = (G, s, sub) => {
  mid(W / 2, 10, s, GOLD);
  if (sub) mid(W / 2, 22, sub, DIM);
  menu(G);
};

/** The row at the bottom: everybody, what the party has, and the ways to its pages. On the page with the talents a portrait shows the talents of that person. */
function party(G, supplies) {
  if (whose !== bigger.id && Saga.member(G.S, bigger.id)) whose = bigger.id;
  people(G, {
    supplies,
    on: tree.open ? grower(G.S).id : undefined,
    pick: tree.open
      ? m => {
          bigger.id = m.id;
          openGrowth(G.S, m.id);
        }
      : undefined,
    quiet: tree.open,
    plain: rising(G.S) || (G.S.stage === 'reward' && G.S.rises?.length > 0),
    page: tree.open ? 'talents' : undefined,
    close: () => tree(false),
  });
}

// ---------- the halls
/** Until when the words about an open chest can be read before a new level takes the screen. */
let reading = 0;
/** Whether the screen of a new level is due. A chest is looked into first, and what was in it is read. */
const riseNow = S => rising(S) && !(S.stage === 'walk' && (lidMoving() || S.opened || S.says || ui.now < reading));
/** Whether the box with what came out of a chest is up. The words about it stay in the game until it is closed, so a saved game shows it again. */
export const unpacking = S => S?.stage === 'walk' && !!S.opened && !lidMoving() && !mapShown();
/** The box that is up, since when, and which part of its words is shown. */
let box = { T: null, from: 0, part: 0, last: true };
/** A key that was meant for the walk or the lock must not close the box before anybody has seen it. */
const GLANCE = 400;
/** What came out of a chest, with a picture of a find and what it does. It stays until somebody closes it. */
function drawUnpacked(G) {
  const S = G.S,
    T = S.opened;
  if (box.T !== T) {
    box = { T, from: ui.now, part: 0, last: true };
    toast = null;
    walkStop();
    if (isLevel(S.says)) hearLevel(S);
  }
  drawWalk(true);
  menu(G);
  party(G, {});
  const huge = large.on,
    // Without a find there is room to say what a potion does that nobody may have had before.
    brew = !T.find && Object.keys(brewsIn(T.brews))[0],
    it = T.find ? GEAR[T.find] : brew && { n: BREWS[brew].n, d: BREWS[brew].says },
    size = huge ? 2 : 4,
    w = huge ? 276 : 350,
    x = Math.round(W / 2 - w / 2),
    pic = it ? 13 * size + 8 : 0,
    about = it ? wrap(it.d, w - pic - 24) : [],
    top = it ? Math.max(pic + 4, 28 + about.length * 10) : 0,
    all = wrap(S.says, w - 24),
    // As many lines as there is room for between the top of the screen and the party.
    room = Math.floor(((huge ? LH - 14 : 196) - 40 - top) / 11),
    parts = Math.ceil(all.length / room),
    L = all.slice(box.part * room, (box.part + 1) * room),
    h = 40 + top + L.length * 11;
  box.last = box.part >= parts - 1;
  const draw = y => {
    panel(x, y, w, h, '#ffd860', '#17121f');
    if (it) {
      panel(x + 8, y + 8, pic - 4, pic - 4, '#a88654', '#0a080e');
      icon(brew || T.pic || picOf(T.find), x + 10, y + 10, size);
      text(x + pic + 14, y + 9, it.n, GOLD);
      text(x + pic + 14, y + 20, brew ? 'Potion' : Saga.kindWord(T.find), DIM);
      about.forEach((l, i) => text(x + pic + 14, y + 31 + i * 10, l, GREEN));
    }
    L.forEach((l, i) => mid(W / 2, y + 9 + top + i * 11, l, '#ffe9a0'));
    wideButton(W / 2 - 50, y + h - 25, 100, keyed(box.last ? 'Continue' : 'More'), () => unpacked(G), true, 18);
  };
  if (huge) zoomed(W / 2, 20, () => draw(20));
  else draw(Math.round(118 - h / 2));
}
/** Turns to the rest of the words, or closes the box. */
function unpacked(G) {
  SFX.tick();
  if (!box.last) {
    box.part++;
    return;
  }
  G.act(q => {
    delete q.opened;
    q.says = '';
    q.pos = walkPos();
  });
  strolled = 0;
}
const say = s => {
  if (s) tell(s);
  if (s) toast = { L: wrap(s, 330).slice(0, 6), s, t: ui.now };
};
function walkOn(G, dt) {
  const S = G.S,
    enter = (r, door) => {
      const i = Math.max(
        0,
        r.doors.findIndex(d => d === door || (d.x === door?.x && d.y === door?.y)),
      );
      G.act(q => {
        q.pos = walkPos();
        Saga.meetRoom(q, r.id, i);
      });
      callIn(S);
    };
  S.tough = toughOf(S);
  if (tree.open || sheet.id || riseNow(S)) return;
  updateWalk(dt * 1000, {
    stop: (r, door) => {
      if (turned(G, r, door)) return;
      // A door that has been broken in or oiled leads straight inside.
      if (Skills.ajar(r)) {
        enter(r, door);
        return;
      }
      SFX.knock();
      G.act(q => {
        q.pos = walkPos();
        return Skills.stopAt(q, r.id, r.doors.indexOf(door));
      });
    },
    room: (r, door) => {
      if (!turned(G, r, door)) enter(r, door);
    },
    thing: (t, byHand) => {
      const was = S.depth,
        dark = !t.lit,
        { gold } = S,
        bottles = countOf(S);
      if (S.opened || (t.used && !['up', 'down'].includes(t.k))) return;
      if (t.k === 'down' && S.depth === Saga.DEEPEST) return;
      if (
        G.act(q => {
          q.pos = walkPos();
          return Saga.meet(q, t.id, byHand);
        }) === false
      )
        return;
      if (t.k !== 'trap' || !S.talk?.hurt)
        (t.lit && dark
          ? SFX.kindle
          : S.stage === 'note'
            ? SFX.page
            : S.depth !== was
              ? SFX.stairs
              : S.stage !== 'walk'
                ? SFX.tick
                : t.k === 'chest'
                  ? () => {}
                  : t.k === 'loot'
                    ? SFX[KINDS[t.what].sfx]
                    : SFX.tick)();
      if (t.k === 'loot') {
        if (S.gold > gold) SFX.coins();
        if (countOf(S) > bottles) SFX.glass();
      }
      if (S.stage === 'walk' && S.depth !== was) G.halls();
    },
    search: L => {
      const ids = Thief.seeks(S, L).map(t => t.id);
      if (!ids.length) return false;
      G.act(q => {
        q.pos = walkPos();
        return Thief.search(q, ids);
      });
      if (S.stage === 'walk') return false;
      SFX.notice();
      spotted(G);
      return true;
    },
    step: floor => SFX.step(floor),
    drip: () => SFX.drip(),
    lid: () => SFX.lid(),
    drain: () => SFX.drain(),
    loot: k => ({ gold: SFX.coins, potion: SFX.glass, find: SFX.heal })[k](),
    door: d => SFX.door(d.boss),
    toll: (near, side) => SFX.toll(near, side),
  });
}
/** Somebody alone who comes to the door of a boss is back outside, and is told why. */
function turned(G, r, door) {
  if (!G.act(q => Saga.turnBack(q, r, outside(q.levels[q.depth], door || r.doors[0])))) return false;
  SFX.no();
  G.halls();
  return true;
}
let asked = null;
export const unasked = () => {
  asked = null;
};
/** Somebody who has something to say about themselves is heard, in the halls or in the street. */
function hear(G) {
  const w = wish(G.S);
  if (!w) return false;
  SFX.tick();
  walkStop();
  G.act(q => {
    if (q.depth) q.pos = walkPos();
    return Saga.speak(q, w.id);
  });
  return true;
}
/** Says what to do on this level, after the words of the arrival and after how to walk. Nobody has to read two things at once. */
function aim(S) {
  if (!S.aims || toast || S.says || mapShown() || lidMoving() || learning(S)) return;
  say(`Next: ${GOALS(S)}`);
  delete S.aims;
  strolled = 0;
}
/** Where a message stands. While the party looks at something it is at the top, and has to fit between the buttons on the left and the map. */
export function sayBox(lines, up) {
  const L = up ? wrap(lines.join(' '), 272) : lines,
    w = Math.max(...L.map(tw)) + 24,
    h = L.length * 11 + 9;
  return { L, w, h, x: up ? 260 : W / 2, y: up ? 18 + h / 2 : touch ? 120 : 176 /* above the buttons for walking */ };
}
/** The room that has been told to a screen reader. */
let entered = '';
/** Messages in large text: above the buttons for walking, or below the name of the room while the party looks at something. */
function sayLarge(T, up) {
  const L = T.flatMap(s => wrap(s, up ? 160 : 264)),
    w = Math.max(...L.map(tw)) + 18,
    h = L.length * 10 + 8,
    x = up ? 260 : W / 2,
    y = up ? 18 : (touch ? 142 : 194) - h * K;
  zoomed(x, y, () => {
    rect(x - w / 2, y, w, h, '#0a080e', 0.85);
    L.forEach((l, i) => mid(x, y + 5 + i * 10, l, '#ffe9a0'));
  });
}
function drawHalls(G) {
  const S = G.S,
    ready = wish(S);
  if (unpacking(S)) {
    drawUnpacked(G);
    return;
  }
  drawWalk();
  // Only time in the halls counts. A clock that also ran during a conversation would be overdue at the end of it, and the remark would follow at once.
  if (ui.now - drawn > 500) back = ui.now;
  else strolled += ui.now - drawn;
  drawn = ui.now;
  aim(S);
  const free = !toast && !S.says && !lidMoving() && !mapShown() && ui.now - back > CALM;
  if (ready && asked !== ready.id && free) {
    asked = ready.id;
    say(`${ready.m.name}: ${ready.m.tale.at ? 'I have been thinking about what happened.' : 'Can I have a word, when there is a moment?'}`);
    strolled = 0;
  }
  if (S.says && !S.opened && !lidMoving()) {
    if (isLevel(S.says)) hearLevel(S);
    if (rising(S)) reading = ui.now + 1500 + S.says.length * 45;
    say(S.says);
    S.says = '';
    strolled = 0;
  } else if (free && strolled > REMARK) {
    strolled = 0;
    const m = S.party[Math.floor(Math.random() * S.party.length)];
    say(`${m.name}: ${remark(Math.random, m, m.hp < Saga.maxOf(m) * 0.35 ? 'low' : 'hall', S.levels[S.depth].area, S)}`);
  }
  menu(G);
  const T = roomNow()?.name || S.levels[S.depth].name;
  if (T !== entered) {
    entered = T;
    tell(T + '.');
  }
  rect(W / 2 - tw(T) / 2 - 5, 2, tw(T) + 10, 11, '#0a080e', 0.6);
  mid(W / 2, 4, T, GOLD);
  if (mapShown()) mid((SHEET.x + CROSS.x) / 2, 16, GOALS(S), '#ffe9a0');
  if (toast && !mapShown()) {
    const k = (ui.now - toast.t) / (2600 + toast.L.join('').length * 45);
    if (k < 1 && large.on) sayLarge([toast.s], peering());
    else if (k < 1) {
      const { L, w, h, x, y } = sayBox(toast.L, peering());
      g.globalAlpha = k > 0.9 ? (1 - k) * 10 : 1;
      const a = g.globalAlpha;
      rect(x - w / 2, y - h / 2, w, h, '#0a080e', 0.82 * a);
      g.globalAlpha = a;
      L.forEach((l, i) => mid(x, y + 5 - h / 2 + i * 11, l, '#ffe9a0'));
      g.globalAlpha = 1;
    } else toast = null;
  }
  if (!mapShown()) {
    // Whatever can be done for the party on the way, one below the other.
    const cure = Saga.worst(S) && Saga.nextCure(S, walkPos() || S.pos);
    let y = 38;
    coins(4, 19, S.gold);
    const add = (s, f) => {
      wideButton(4, y, 100, s, f, true, 17);
      y += 19;
    };
    const [mx, my, mw] = MAPBUTTON;
    wideButton(mx, my, mw, withKey('M', 'Map'), openMap, true, 14);
    if (ready && !S.opened) add(withKey('T', `Talk to ${short(ready.m.name, touch ? 62 : 54)}`), () => hear(G));
    if (cure && !S.opened) add(withKey('H', `${ABIL[cure.k].brief || ABIL[cure.k].n}: ${cure.left}`), () => soothe(G, Saga.tend));
    hints(S);
  }
  party(G, {
    potion: !mapShown() && !S.opened && Saga.worst(S) && Saga.healing(S) > 0 && (() => soothe(G, Saga.drink)),
    camp: !mapShown() && !S.opened && S.camps > 0 && (() => pitch(G)),
  });
}
/** Heals whoever needs it most, without leaving the halls. */
function soothe(G, f) {
  if (
    G.act(q => {
      q.pos = walkPos();
      return f(q);
    }) === false
  ) {
    SFX.no();
    return;
  }
  (f === Saga.drink ? SFX.glass : SFX.heal)();
}
/** How to walk, until the party has done it for a while. A game that has been down before does not need it. */
let strode = 0,
  last = null;
const learning = S => S.depth === 1 && !S.tally.fights && strode <= 7;
function hints(S) {
  if (!learning(S) || toast) return;
  const p = walkPos();
  if (last) strode += Math.min(1, Math.hypot(p.x - last.x, p.y - last.y));
  last = p;
  const L = touch
      ? ['Tap where the party should go, or use the stick. Drag to look round.', 'Tap the small map to see all of it.']
      : [
          `${['W', 'A', 'S', 'D'].map(cap).join(' ')} or the arrows: walk and turn. ${cap('Shift')}: run. ${cap('Space')}: jump.`,
          `Or click where to go. Drag to look round. ${cap('M')}: map.`,
        ],
    w = Math.max(...L.map(tw)) + 20;
  if (large.on) {
    sayLarge(L);
    return;
  }
  const y = touch ? 106 : 163;
  rect(W / 2 - w / 2, y, w, 29, '#0a080e', 0.8);
  L.forEach((l, i) => mid(W / 2, y + 5 + i * 11, l, CR));
}
/** The place where the party stands is kept, or it would stand by the stairs after the rest. */
function pitch(G) {
  SFX.tick();
  walkStop();
  G.act(q => {
    q.pos = walkPos();
    return Saga.pitch(q);
  });
}

// ---------- getting ready, and the spells after a rest
/** Everybody who knows spells or prayers, and the one whose own are shown. */
function mages(G, M = Saga.choosersOf(G.S)) {
  const S = G.S,
    m = M.find(q => q.id === whose) || M[0];
  return { S, m, M };
}
/** Shows the spells of somebody, and them larger in the row at the bottom. The two go together: `party` turns the list to whoever is larger there. */
const showMage = id => (whose = bigger.id = id);
const told = (m, k) => [ABIL[k].n, explain({ tal: m.talents, name: m.name, lv: m.level }, k)];
/** What the list before a fight shows. A long name beside a long "Next:" is left to the words that say what the list holds. */
function headed(M, m) {
  const [s, p] = [Saga.slots(m), Saga.praying(m)],
    what = s && p ? 'Spells and prayers' : s ? 'Spells' : 'Prayers',
    room = M.length > 1 ? 204 - tw(`Next: ${short(M[(M.indexOf(m) + 1) % M.length].name, 72)}`) : 220;
  return [`${what} of ${m.name}`, `${m.name}: ${what.toLowerCase()}`, what].find(t => tw(t) <= room) || what;
}
/** Turns to the next of them, if there is more than one. */
function nextMage(M, m, x, y) {
  if (M.length < 2) return;
  const i = M.indexOf(m) + 1,
    q = M[i % M.length],
    s = `Next: ${short(q.name, 72)}`,
    w = tw(s) + 12;
  wideButton(
    x + 110 - w,
    y,
    w,
    s,
    () => {
      showMage(q.id);
      SFX.tick();
    },
    true,
    14,
  );
}
/** The box that explains whatever is pointed at. Without a title there is room for five lines, and `more` follows the text in grey. */
function explained(y, h, [title, s, more], c, hint) {
  panel(8, y, 464, h, '#5c4a46');
  if (!title) {
    const L = wrap(s, 448);
    [...L, ...(more ? wrap(more, 448) : [])].slice(0, 5).forEach((l, i) => text(16, y + 6 + i * 10, l, i < L.length ? CR : DIM));
    return;
  }
  text(16, y + 7, title, c);
  if (hint) right(464, y + 7, hint, DIM);
  wrap(s, 448)
    .slice(0, 4)
    .forEach((l, i) => text(16, y + 20 + i * 10, l));
}
const roomFor = m => {
  const [a, b] = Saga.openFor(m);
  return [a && (a > 1 ? 'more spells' : 'one more spell'), b && (b > 1 ? 'more prayers' : 'one more prayer')].filter(Boolean).join(' and ');
};
const stateOf = L => L.map(m => m.id + Saga.openFor(m)).join();
let warned = '',
  leaf = 'harm',
  /** Who has had their turn to choose since the party woke up in Vessen, by id. */
  hadTurn = [];
/** The pages for somebody: those of a mage, of a cleric, or of both. */
const leavesOf = m => Object.keys(PAGES).filter(k => isA(m, PAGES[k].of)),
  leafOf = m => {
    const L = leavesOf(m);
    return L.includes(leaf) ? leaf : L.find(k => k !== 'cantrip');
  };
/** Turns the page, also with the arrow keys. */
function turnLeaf(m, d) {
  const L = leavesOf(m);
  leaf = L[(L.indexOf(leafOf(m)) + d + L.length) % L.length];
  SFX.tick();
}
/** In Vessen everybody who casts gets their turn, one after another: whoever comes next, or undefined. */
const afterThem = S => (S.depth ? undefined : Saga.choosersOf(S).find(m => !hadTurn.includes(m.id)));
/** Goes on once everybody has chosen. Until then, a click names whoever is short and shows their spells. */
function rise(G) {
  const after = afterThem(G.S);
  if (after) {
    SFX.tick();
    showMage(after.id);
    return;
  }
  const L = Saga.lackingOf(G.S);
  if (L.length) {
    warned = stateOf(L);
    showMage(L[0].id);
    const [a] = Saga.openFor(L[0]);
    leaf = a ? 'harm' : 'heal';
    SFX.no();
    return;
  }
  warned = '';
  hadTurn = [];
  SFX.tick();
  G.act(Saga.wake);
  if (G.S.stage === 'walk') G.halls();
}
function drawSpells(G) {
  if (!G.S.depth) {
    if (!hadTurn.length) showMage(Saga.choosersOf(G.S)[0].id);
    const { m } = mages(G);
    if (!hadTurn.includes(m.id)) hadTurn.push(m.id);
  }
  const { S, m, M } = mages(G),
    max = Saga.slots(m),
    holy = Saga.praying(m),
    L = Saga.lackingOf(S),
    few = L.length && warned === stateOf(L),
    tip = ui.tip,
    pick = tip?.spell || tip?.less || tip?.cantrip,
    at = leafOf(m),
    P = PAGES[at],
    pr = P.of === 'cleric',
    key = pr ? 'prayers' : 'spells',
    most = pr ? holy : max;
  wash();
  const { first } = S;
  head(
    G,
    first ? 'Before the first step' : S.anew ? 'New spells' : S.depth ? 'In camp' : 'A night at the inn',
    first
      ? 'Good ones are chosen already, so you can just press "Done". Or choose others now.'
      : S.anew
        ? 'Nothing has been used since the last rest. Spells and prayers can be chosen again.'
        : 'The party has rested. Spells and prayers can be chosen again.',
  );
  mid(
    W / 2,
    31,
    first
      ? 'After this, they are chosen when the party rests, at the inn or in a camp.'
      : S.anew
        ? 'This costs nothing, and no time.'
        : 'All of them are ready again. Whatever is used in a fight is then gone until the next rest.',
    DIM,
  );
  const word = n => ['no', 'one', 'two', 'three', 'four', 'five'][n],
    full = m[key].length >= most;
  text(
    24,
    47,
    short(
      max && holy
        ? `${max} spells and ${holy} prayers for ${m.name}`
        : `Choose ${word(max || holy)} ${max ? 'spells' : 'prayers'} for ${m.name}`,
      232,
    ),
  );
  nextMage(M, m, 258, 43);
  if (at !== 'cantrip') right(W - 24, 47, `${m[key].length} of ${most} chosen`, full ? GREEN : OR);
  // One page for each kind, with the number that has been chosen from it.
  const T = leavesOf(m),
    w = Math.floor(432 / T.length);
  T.forEach((k, i) => {
    const q = PAGES[k],
      x = 24 + i * w,
      on = k === at,
      n = k === 'cantrip' ? 0 : (q.of === 'cleric' ? m.prayers : m.spells).filter(z => q.L.includes(z)).length,
      h = inBox({ x, y: 59, w: w - 3, h: 15 }),
      s = T.length > 5 && q.of === 'cleric' ? q.n.split(' ')[0] : q.n;
    panel(x, 59, w - 3, 15, on ? GOLD : h ? '#a88654' : '#3c3448', on ? '#5a2430' : h ? '#2a2036' : '#14101d');
    mid(x + (w - 3) / 2, 63, s + (n ? `  ${n}` : ''), on ? CR : n ? OR : DIM);
    button(
      x,
      59,
      w - 3,
      15,
      () => {
        if (!on) {
          leaf = k;
          SFX.tick();
        }
      },
      { leaf: k },
    );
  });
  if (at === 'cantrip')
    P.L.forEach((k, i) => {
      const x = 24 + i * 109,
        on = m.cantrip === k,
        h = inBox({ x, y: 78, w: 105, h: 27 });
      panel(x, 78, 105, 27, on ? GOLD : h ? '#a88654' : '#5c4a46', on ? '#3a2430' : '#1a1524');
      icon(k, x + 6, 85);
      text(x + 24, 84, ABIL[k].n, on ? CR : DIM);
      text(x + 24, 94, on ? 'Ready' : 'Unlimited', on ? OR : DIM);
      button(
        x,
        78,
        105,
        27,
        () => {
          if (
            m.cantrip !== k &&
            G.act(() => {
              m.cantrip = k;
            })
          )
            SFX.tick();
        },
        { cantrip: k },
      );
    });
  else
    spellCards(G, {
      own: () => m,
      key,
      max: most,
      book: P.L,
      top: 78,
      level: m.level,
      what: pr ? 'use' : 'cast',
      casts: k => usesOf(k, m[key], m.finds, m.talents) + (pr ? 0 : S.next.casts || 0),
    });
  const t = pick
    ? told(m, pick)
    : few
      ? [
          L.length > 1
            ? `${L.slice(0, -1)
                .map(q => q.name)
                .join(', ')} and ${L.at(-1).name} still have to choose.`
            : `${L[0].name} has to take ${roomFor(L[0])}.`,
          'Choose above. The party goes on once everybody has chosen.',
        ]
      : [
          P.n,
          `${P.d}${at === 'cantrip' ? '' : ` The same ${pr ? 'prayer' : 'spell'} can be taken more than once.`} ${touch ? 'Tap' : 'Point at'} one to read about it.${pr ? ' Turn Undead is always there as well.' : ''}`,
        ];
  explained(
    138,
    61,
    t,
    pick || few ? OR : CR,
    tip?.cantrip
      ? m.cantrip === pick
        ? 'Ready now'
        : `${touch ? 'Tap' : 'Click'} to have it ready`
      : pick && spellHint(tip, m[key], most),
  );
  const then = afterThem(S);
  wideButton(
    W / 2 - (then ? 62 : 55),
    202,
    then ? 124 : 110,
    keyed(then ? `Next: ${short(then.name, 72)}` : 'Done'),
    () => rise(G),
    true,
    22,
  );
  party(G);
}
/** What everybody has used up or is short of, or only who, if the whole list does not fit in two lines. */
function spentBy(L, low) {
  const all = L.map(
    m =>
      `${m.name}: ${[
        ...Saga.castsLeft(m)
          .filter(q => q.left < q.n)
          .map(q => ABIL[q.k].n + (q.left ? ` (${q.left} left)` : '')),
        ...(low.includes(m) ? [Saga.stockOf(m)].map(q => `${q.ammo} (${q.left || 'none'} left)`) : []),
      ].join(', ')}.`,
  ).join(' ');
  return wrap(all, 416).length < 3
    ? all
    : `${low.length ? 'Spells, prayers or shots' : 'Spells or prayers'} of ${L.slice(0, -1)
        .map(m => m.name)
        .join(', ')}${L.length > 1 ? ' and ' : ''}${L.at(-1).name}. The page about each of them says how much is left.`;
}
/** Who is in the room, on the left. More kinds than have room for their names are shown as pictures alone. */
function drawFoes(pack, tip, S = null) {
  if (S) return drawCopies(S, pack.length, tip);
  const n = Object.fromEntries(kindsIn(pack)),
    K = Object.keys(n),
    named = K.length < 7,
    cols = named ? 2 : 5,
    w = named ? 104 : 40;
  panel(8, 34, 224, 99, '#5c4a46');
  text(16, 40, 'Waiting inside');
  K.forEach((k, i) => {
    const x = 14 + (i % cols) * (w + (named ? 4 : 3)),
      y = 51 + Math.floor(i / cols) * 27,
      many = n[k] > 1 ? `x${n[k]}` : '';
    panel(x, y, w, 25, tip?.kind === k ? '#ffffff' : RED, '#2c263a');
    headOf(k, x + 1, y + 3, '', 19);
    if (named) {
      const L = wrap(`${FOES[k].name} ${many}`.trim(), w - 30).slice(0, 2);
      L.forEach((l, j) => text(x + 23, y + (L.length > 1 ? 4 : 9) + j * 10, l));
    } else if (many) text(x + 24, y + 9, many);
    button(x, y, w, 25, null, { kind: k });
  });
}
/** In place of the enemies, when nobody has found out who they are. */
function drawUnknown(S, r) {
  panel(8, 34, 224, 99, '#5c4a46');
  text(16, 40, 'Waiting inside');
  big(120, 60, '?', DIM, 3);
  mid(120, 98, 'Nobody knows who is inside.');
  if (!ajar(r) && !triesOf(r).some(t => t.k === 'listen')) mid(120, 110, 'Step back to listen at the door.', DIM);
}
/** In the Mirror Room the enemies are the party itself. `n` is how many are still up: a prayer at the door lays the weakest to rest first. */
function drawCopies(S, n, tip) {
  const all = Array.from({ length: Math.max(n, S.party.length) }, (_, i) => S.party[i % S.party.length]),
    gone = all
      .map((m, i) => [Saga.maxOf(m), i])
      .sort((a, b) => a[0] - b[0])
      .slice(0, all.length - n)
      .map(q => q[1]);
  panel(8, 34, 224, 99, '#5c4a46');
  text(16, 40, 'Waiting inside');
  all
    .filter((_, i) => !gone.includes(i))
    .forEach((m, i) => {
      const x = 14 + (i % 2) * 108,
        y = 51 + (i >> 1) * 27,
        k = shapeOf({ like: m.id, kind: m.id });
      panel(x, y, 104, 25, tip?.kind === 'copy' && tip.of === m.id ? '#ffffff' : RED, '#2c263a');
      headOf(k, x + 1, y + 3, palOf(k), 19);
      text(x + 23, y + 4, 'Undead');
      text(x + 23, y + 14, short(m.name, 78));
      button(x, y, 104, 25, null, { kind: 'copy', of: m.id });
    });
}
/** The spells that are ready, on the right. They can only be read here, because they are chosen after a rest. */
function drawReady(S, M, m, tip) {
  panel(236, 34, 236, 99, '#5c4a46');
  text(244, 40, headed(M, m));
  nextMage(M, m, 358, 36);
  const at = i => [242 + (i % 2) * 114, 51 + (i >> 1) * 27],
    left = Saga.castsLeft(m),
    more = roomFor(m),
    Q = m.prayers || [],
    K = [
      ...SPELLBOOK.filter(k => m.spells.includes(k)),
      ...PRAYERBOOK.filter(k => Q.includes(k)),
      ...(Saga.praying(m) ? ['turn'] : []),
      ...(Saga.slots(m) ? [m.cantrip] : []),
    ].slice(0, more ? 5 : 6);
  K.forEach((k, i) => {
    const [x, y] = at(i),
      can = ABIL[k].can,
      n = can ? 1 : (left.find(q => q.k === k)?.left || 0) + (ABIL[k].sp ? S.next.casts || 0 : 0),
      word = ABIL[k].sp ? 'cast' : 'use';
    panel(x, y, 110, 25, tip?.known === k ? '#ffffff' : n ? GOLD : '#5c4a46', n ? '#3a2430' : '#1a1524');
    icon(k, x + 6, y + 6);
    text(x + 24, y + 4, (tw(ABIL[k].n) > 84 && ABIL[k].brief) || ABIL[k].n, n ? CR : DIM);
    text(x + 24, y + 14, can ? 'Unlimited' : n ? `${n} ${word}${n > 1 ? 's' : ''} left` : 'Used up', n ? OR : '#948aa2');
    button(x, y, 110, 25, null, { known: k });
  });
  if (more) {
    const [x, y] = at(K.length);
    panel(x, y, 110, 25, '#4a4050', '#15111d');
    text(x + 8, y + 4, 'Room for', DIM);
    text(x + 8, y + 14, more.includes(' and ') ? 'more' : more, DIM);
  }
}
/** Without a mage or a cleric, the people take the place of the spells. */
function drawPeople(S) {
  panel(236, 34, 236, 99, '#5c4a46');
  text(244, 40, 'Your party');
  S.party.forEach((q, i) => {
    const x = 242 + (i % 2) * 114,
      y = 51 + (i >> 1) * 40;
    panel(x, y, 110, 38, '#5c4a46');
    bust(q, x + 3, y + 8, 20);
    text(x + 26, y + 4, short(q.name, 80), OR);
    text(x + 26, y + 15, `Level ${q.level}`, DIM);
    text(x + 26, y + 26, short(Saga.called(q, 'w'), 80));
  });
}
function drawPrep(G) {
  const { S, m, M } = mages(G),
    r = Saga.roomOf(S),
    tip = ui.tip;
  wash();
  // Everything here is what the party found out at the door. What nobody found out is seen when the fight begins.
  const read = knowsRoom(r);
  if (!read) head(G, 'Behind the door', 'Nobody knows what kind of room this is.');
  else head(G, r.name, taskOf(r.goal, FOES[r.pack.find(k => FOES[k].boss)]?.name));
  // What the room holds is not told here: nobody has been inside yet.
  if (knowsFoes(r)) drawFoes(stillUp(r), tip, themeOf(r.name)?.mirror && S);
  else drawUnknown(S, r);
  if (m) drawReady(S, M, m, tip);
  else drawPeople(S);
  const F = tip?.kind && FOES[tip.kind],
    twin = tip?.of && S.party.find(q => q.id === tip.of),
    pick = tip?.known,
    low = Saga.shortOf(S),
    tired = S.party.filter(q => low.includes(q) || Saga.wearyOf(S).includes(q)),
    own = read && END_ROOMS[r.end],
    about = read && (own?.told || themeOf(r.name)?.told),
    hush = read && isSilent(r.name),
    foes = knowsFoes(r),
    more = [foes && 'an enemy', m && (Saga.slots(m) ? 'a spell' : 'a prayer')].filter(Boolean).join(' or '),
    hint = more && `${touch ? 'Tap' : 'Point at'} ${more} to read about it.`,
    t = pick
      ? told(m, pick)
      : F
        ? [
            twin
              ? `Undead ${twin.name}: ${Saga.copyHpIn(S, twin)} hit points`
              : `${F.name}: ${F.undead ? 'undead' : 'living'}, ${Saga.foeHpIn(S, tip.kind)} hit points`,
            aboutOf(tip.kind, r.kit && OTHER[tip.kind]?.doom),
          ]
        : (hush && inSilence(S, r, low)) ||
          (read && lesson(S, r)) ||
          (about || triesOf(r).length || S.tally.fights
            ? ['', [about, outlook(r)].filter(Boolean).join(' ') || 'Ready?', tired.length ? spentBy(tired, low) : hint]
            : [
                'Everybody can move and take one action each turn, one after another.',
                `Stand beside pillars, furniture and barrels for cover. Barrels explode. ${hint}`.trim(),
              ]);
  explained(
    137,
    60,
    t,
    pick || F || hush ? OR : CR,
    pick && hush && aloud(pick)
      ? 'Cannot be used in this room'
      : pick && pick !== 'turn' && `${ABIL[pick].can ? 'Cantrips' : ABIL[pick].pr ? 'Prayers' : 'Spells'} are changed after a rest`,
  );
  wideButton(W / 2 - 124, 202, 120, withKey('Esc', 'Step back'), () => retreat(G), true, 22);
  wideButton(W / 2 + 4, 202, 120, keyed('Begin the fight'), () => engage(G), true, 22);
  party(G);
}
/** Before a fight in a room with a spell of silence on it. This comes before everything else, because half of the party may have to fight in another way. */
const inSilence = (S, r, low) => [
  'No spells and no prayers in this room',
  [
    SILENCE,
    'This goes for the enemies too. Weapons, potions and Lay on Hands work.',
    lesson(S, r)?.[0] || '',
    triesOf(r).length ? outlook(r) : '',
    low.length ? `Few shots left: ${low.map(m => m.name).join(', ')}.` : '',
  ]
    .filter(Boolean)
    .join(' '),
];
function retreat(G) {
  const S = G.S;
  SFX.tick();
  G.act(q => Saga.stepBack(q, outside(S.levels[S.depth], Saga.roomOf(S).doors[S.enc.door], true)));
  G.halls();
}
function engage(G) {
  const S = G.S,
    k = 'goal:' + Saga.roomOf(S).goal;
  if (knowsRoom(Saga.roomOf(S)) && lesson(S, Saga.roomOf(S))) S.told.push(k);
  SFX.meet();
  G.fight();
}
/** What a new goal is about, until the party has begun one like it. */
const lesson = (S, r) => !S.told.includes('goal:' + r.goal) && LESSON[r.goal];

// ---------- what can be tried at the door
/** Back to the halls outside the door, which stays closed. The party still faces it: across a narrow hall there is only a wall to look at. */
function leaveDoor(G) {
  const S = G.S,
    d = Saga.roomOf(S).doors[S.enc.door];
  SFX.tick();
  G.act(q => Skills.leaveDoor(q, outside(S.levels[S.depth], d, true)));
  G.halls();
}
/** The party is in the room: a call to arms before a fight, or something heavy when a boss speaks first. */
const callIn = S => (S.stage === 'prep' ? SFX.muster : SFX.meet)();
/** The door opens like any other, and the party is in the room. */
function goIn(G) {
  G.act(Skills.goIn);
  callIn(G.S);
}
/** From a result back to the list, or into the room if nobody in there wants to fight any more. */
function leaveResult(G) {
  const S = G.S,
    r = Saga.roomOf(S),
    free = S.talk?.free;
  SFX.tick();
  G.act(q => {
    if (free) q.pos = inside(q, r);
    return Skills.leaveResult(q);
  });
  if (S.stage === 'walk') {
    G.halls();
    if (Saga.canLearn(S)) tree(true);
    return;
  }
  if (S.stage !== 'skills') callIn(S);
}
function trySkill(G, o) {
  if (!o || o.why) {
    SFX.no();
    return;
  }
  const was = beforeRoll(G);
  if (G.act(q => Skills.attempt(q, o.k)) === false) return;
  if (G.S.talk.roll) showRoll(G, was);
  else SFX.no();
}
/** Who is behind the door, in one line or two. The first of two stands beside the button of the menu, and is short enough to stay clear of it. */
function insideLines(known) {
  const s = `Inside: ${known}`;
  if (tw(s) <= 380) return [s];
  const [first] = wrap(s, 340);
  return [first, s.slice(first.length).trim()];
}
function drawSkills(G) {
  if (isRolling(G)) {
    drawRolling(G, drawSkills);
    return;
  }
  const S = G.S,
    T = S.talk,
    who = T.said && Saga.member(S, T.who),
    known = heard(Saga.roomOf(S)),
    K = insideLines(known);
  wash();
  if (T.said && triesOf(Saga.roomOf(S)).at(-1)?.k === 'listen') {
    menu(G);
    const y = drawListening(S, who),
      next = T.roll ? drawResult(T.roll, y) : y + 6;
    if (T.gains.length) mid(W / 2, next, wrap(T.gains.join('. ').replaceAll('..', '.'), 460)[0], GOLD);
    wideButton(W / 2 - 55, 202, 110, keyed('Continue'), () => leaveResult(G), true, 22);
    party(G);
    return;
  }
  // Many kinds of enemies need both lines.
  const read = knowsRoom(Saga.roomOf(S)) ? Saga.roomOf(S).name : 'At the door';
  if (T.said || !known)
    head(G, T.said ? 'At the door' : read, T.said ? '' : 'The door is closed. Nobody in the party knows who is behind it.');
  else head(G, ...(K.length > 1 ? K : [read, K[0]]));
  if (T.said) {
    const s = sprite(who.id, palOf(who.id));
    enlarged(s, W / 2 - s.width, 88 - s.height * 2, 2);
    panel(70, 91, 340, 72, T.ok ? '#6a9a58' : '#a04848', '#17121f');
    // What it means for the fight comes first and in plain words, and the story after it.
    const Q = SKILLS[triesOf(Saga.roomOf(S)).at(-1)?.k],
      plain = Q ? wrap(T.plain || Q[T.ok ? 'won' : 'lost'], 316) : [],
      L = [...plain, ...wrap(T.said, 316)];
    L.forEach((l, i) =>
      text(82, Math.round(91 + (72 - L.length * 11) / 2) + 2 + i * 11, l, i >= plain.length ? DIM : T.ok ? '#d8f0c8' : '#ffc0b0'),
    );
    const next = T.roll ? drawResult(T.roll, 165) : 178;
    if (T.gains.length) mid(W / 2, next, wrap(T.gains.join('. ').replaceAll('..', '.'), 460)[0], GOLD);
    wideButton(W / 2 - 55, 202, 110, keyed('Continue'), () => leaveResult(G), true, 22);
    party(G);
    return;
  }
  // First what can be done while the door is still closed, one below the other, and then the ways to open it, side by side.
  const O = Skills.optionsAt(S),
    first = O.filter(o => !o.opens),
    ways = [
      ...O.filter(o => o.opens).map(o => ({
        n: `${short(o.who.name, 134 - tw(` ${o.opens}`) - (touch ? 0 : 12))} ${o.opens}`,
        sub: `${ABILITY_NAME[o.check]} check`,
        d: o.d,
        key: O.indexOf(o) + 1,
        skill: o.k,
        f: () => trySkill(G, o),
      })),
      {
        n: withKey('F', 'Simply open it'),
        sub: 'No check',
        d: 'The party goes in, and the dice say who moves first.',
        skill: 'open',
        f: () => goIn(G),
      },
    ],
    h = first.length > 5 ? 20 : 22;
  text(24, 35, 'Before the door opens: one attempt for each', OR);
  first.forEach((o, i) => {
    const y = 45 + i * h,
      on = !o.why && inBox({ x: 24, y, w: 432, h: h - 1 }),
      t = h > 20 ? 1 : 0;
    panel(24, y, 432, h - 1, on ? GOLD : o.why ? '#4a4050' : '#a88654', o.why ? '#1c1826' : on ? '#7a3040' : '#5a2430');
    text(31, y + 6 + t, touch ? '' : i + 1, o.why ? '#948aa2' : OR);
    bust(o.who, 41, y + 2, 16);
    text(66, y + 1 + t, o.n, o.why ? DIM : CR);
    right(448, y + 1 + t, o.why || `${ABILITY_NAME[o.check]} check`, o.why === 'It worked' ? '#8ac07a' : o.why ? '#c07868' : OR);
    text(66, y + 10 + t, o.d, o.why ? DIM : '#d0c4c8');
    button(24, y, 432, h - 1, () => trySkill(G, o), { skill: o.k });
  });
  // In the first few rooms the word "check" is explained, if there is room for it.
  if (S.tally.fights < 3 && first.length < 6)
    text(24, 47 + first.length * h, 'A check is a roll of a twenty-sided die. A high ability score helps.', DIM);
  text(24, 168, 'Open the door: the party goes in, and nothing more can be tried', OR);
  const w = (432 - (ways.length - 1) * 6) / ways.length,
    over = ways.find(q => q.skill === ui.tip?.skill);
  ways.forEach((q, i) => {
    const x = 24 + i * (w + 6),
      on = inBox({ x, y: 178, w, h: 24 });
    panel(x, 178, w, 24, on ? GOLD : '#a88654', on ? '#7a3040' : '#5a2430');
    mid(x + w / 2, 182, touch || !q.key ? q.n : `${q.key}  ${q.n}`, CR);
    mid(x + w / 2, 192, q.sub, OR);
    button(x, 178, w, 24, q.f, { skill: q.skill });
    if (q.skill === 'open') cursorAt();
  });
  wideButton(24, 206, 104, withKey('Esc', 'Step back'), () => leaveDoor(G), true, 18);
  wrap(over ? over.d : ways.length > 1 ? 'Breaking in or sneaking in surprises them. If it fails, they move first.' : ways[0].d, 318)
    .slice(0, 2)
    .forEach((l, i, L) => text(138, (L.length > 1 ? 206 : 211) + i * 10, l, DIM));
  party(G);
}
/** The number keys choose, Escape steps back, and F opens the door, or goes on after a result. */
function skillKey(G, e) {
  const go = uses(e);
  if (isRolling(G)) {
    if (!go && !(digit(e) > 0) && e.key !== ' ') return false;
    if (!e.repeat) endRoll(G);
    return true;
  }
  if (go || e.key === 'Escape') {
    if (!e.repeat) {
      if (G.S.talk.said) leaveResult(G);
      else if (go) goIn(G);
      else leaveDoor(G);
    }
    return true;
  }
  const o = !G.S.talk.said && Skills.optionsAt(G.S)[digit(e) - 1];
  if (!o) return false;
  if (!e.repeat) trySkill(G, o);
  return true;
}

// ---------- after a fight
const BETTER = (m, s) => (s === 'w' && m.cls === 'mage' ? '+1 with cantrips, and spells are 5% harder to resist.' : betterBy(m, s));
/** Where everybody went who was in the room, so that the numbers add up: who lay down at the door, who fell, and who ran away. */
export function tally(r, Q) {
  const all = r.pack.length,
    n = Q.slain ?? all,
    L = [Q.rest && `${Q.rest} laid to rest by the prayer`, n && `${n} killed`, Q.fled && `${Q.fled} ran away`].filter(Boolean);
  return `${all} ${all > 1 ? 'enemies were' : 'enemy was'} waiting here${Q.rose ? `, and ${Q.rose} more rose` : ''}: ${L.join(', ').replace(/, ([^,]*)$/, ' and $1')}.`;
}
/** The finds that a new level has been heard with. */
let praised = null;
function drawReward(G) {
  const S = G.S,
    r = Saga.roomOf(S),
    Q = S.haul || {};
  if (praised !== S.offers) {
    praised = S.offers;
    if (S.rose?.length) hearLevel(S);
  }
  wash();
  head(G, 'This room is clear', tally(r, Q));
  mid(
    W / 2,
    33,
    `${S.paid ? `${S.paid} gold pieces` : 'No gold'}${S.gain ? `, and ${S.gain} experience for everybody` : ''}.${Q.healed > 0 ? ` A short rest: +${Q.healed} hit point${Q.healed > 1 ? 's' : ''}.` : ''}`,
    DIM,
  );
  // The room for new levels is always kept free, so that the cards stand in the same place after every fight.
  const L = wrap((S.rose || []).join(' '), 460).slice(0, 2);
  L.forEach((l, i) => mid(W / 2, (L.length > 1 ? 44 : 48) + i * 10, l, GOLD));
  mid(
    W / 2,
    65,
    `${Q.where ? Q.where + ' ' : ''}${Q.all ? 'The party can keep all of it.' : S.offers.length > 1 ? `Choose one, and leave the rest.${touch ? '' : ` Keys 1 to ${S.offers.length}.`}` : ''}`,
  );
  const pick = chosen(S.offers);
  cards(
    S.offers.map((o, i) => {
      const m = o.who && Saga.member(S, o.who),
        f = Q.all ? null : () => choose(S.offers, i),
        on = !Q.all && pick === i;
      if (o.k === 'find') {
        const F = GEAR[o.id];
        return {
          t: F.n,
          sub: !o.idle
            ? forWhom(o, m.name, S.offers.length)
            : S.offers.length > 2
              ? `Only to sell: ${worthOf(o.id)} gold`
              : `Nobody can use it. Pell pays ${worthOf(o.id)} gold.`,
          d: F.d,
          stats: o.idle || whyWear(o.id, m) ? [] : changes(m, withOn(o.id, m), placeFor(o.id) === 'weapon'),
          icon: picOf(o.id),
          glow: '#' + (Object.values(F.pal)[0] || 'ffd860'),
          f,
          on,
        };
      }
      if (o.k === 'plus')
        return {
          t: Saga.called(Saga.improved(m, o.slot), o.slot),
          sub: forWhom(o, m.name, S.offers.length),
          d: BETTER(m, o.slot),
          stats: changes(m, Saga.improved(m, o.slot), o.slot === 'w'),
          icon: at(m, { place: o.slot === 'w' ? 'weapon' : 'armour', nth: 0 }).pic,
          glow: '#58c8f8',
          f,
          on,
        };
      if (o.k === 'brew') return { t: BREWS[o.id].n, d: BREWS[o.id].says, icon: o.id, glow: BREWS[o.id].hue, f, on };
      return o.k === 'potion'
        ? {
            t: o.n > 1 ? `${o.n} Healing Potions` : 'Healing Potion',
            d:
              o.n > 1
                ? 'They go into one bag. Whoever has them can drink one, or give it to somebody beside them.'
                : 'It goes into one bag. Whoever has it can drink it, or give it to somebody beside them.',
            icon: 'potion',
            glow: '#c83a3a',
            f,
            on,
          }
        : o.k === 'gold'
          ? { t: `${o.n} more gold`, d: 'For the smith, the inn, or whatever else Vessen sells.', icon: 'gold', f, on }
          : { t: "The Monks' Salve", d: 'Everybody heals about a third of their hit points now.', icon: 'salve', glow: '#6ad46a', f, on };
    }),
    75,
    128,
  );
  if (Q.all) wideButton(W / 2 - 55, 206, 110, keyed('Take it all'), () => collect(G, 0), true, 20);
  else wideButton(W / 2 - 55, 206, 110, keyed('Take it'), () => collect(G, pick), pick >= 0, 20);
  party(G);
}
function collect(G, i) {
  const S = G.S,
    r = Saga.roomOf(S);
  SFX.heal();
  G.act(q => {
    q.pos = inside(q, r);
    return Saga.take(q, i);
  });
  if (S.stage === 'walk') {
    G.halls();
    if (Saga.canGrow(S) && !Saga.riseOf(S)) openGrowth(S);
  }
}
/** Back in the halls the party stands in the room that it has just won. */
function inside(S, r) {
  const D = { n: [0, 1], s: [0, -1], e: [-1, 0], w: [1, 0] },
    d = r.doors[S.enc?.door ?? 0] || r.doors[0],
    [a, b] = D[d.side];
  return { x: d.x + a + 0.5, y: d.y + b + 0.5, a: Math.atan2(b, a) };
}
const tryAgain = G => {
    SFX.bell();
    G.act(Saga.again);
  },
  beCarried = G => {
    SFX.tick();
    G.act(Saga.carried);
  };
/** Since when the defeat has been on the screen. A key that was still meant for the fight must not answer it. */
let fell = { S: null, t: 0 };
/** After a second lost fight the setting "Enemies" is offered here as well. */
const offersEase = S => !S.grim && S.losses > 1,
  ease = G => {
    SFX.tick();
    opt.tough = harder(toughOf(G.S));
    keepOpt();
    G.act(q => {
      q.tough = opt.tough;
    });
  };
function lostKey(G, e) {
  const S = G.S,
    k = e.key.toLowerCase(),
    f = uses(e)
      ? S.grim
        ? () => G.forget()
        : () => tryAgain(G)
      : k === 'h' && !S.grim
        ? () => beCarried(G)
        : k === 'e' && offersEase(S)
          ? () => ease(G)
          : null;
  if (!f) return false;
  if (!e.repeat && fell.S === S && ui.now - fell.t > 700) f();
  return true;
}
function drawLost(G) {
  if (fell.S !== G.S) fell = { S: G.S, t: ui.now };
  const S = G.S,
    r = Saga.roomOf(S);
  wash();
  big(W / 2, 50, S.gaveUp ? 'The fight is lost' : 'Everybody is down', '#ff7a6a', 3);
  mid(W / 2, 86, `${S.levels[S.depth].name}${r?.name ? ': ' + r.name : ''}`, DIM);
  if (S.grim) {
    if (counted !== S) {
      counted = S;
      G.record(FELL);
    }
    mid(W / 2, 118, 'The bell goes on ringing. This is where it ends.');
    if (opt.past) mid(W / 2, 130, 'But whoever comes next may find what the party has left here.', DIM);
    wideButton(W / 2 - 62, 148, 124, keyed('Back to the title'), () => G.forget());
    return;
  }
  mid(W / 2, 112, 'The bell goes on ringing. But it does not have to end like this.');
  wideButton(W / 2 - 146, 138, 142, keyed('Try the fight again'), () => tryAgain(G));
  wideButton(W / 2 + 4, 138, 142, withKey('H', 'Be carried to Vessen'), () => beCarried(G));
  mid(W / 2, 174, 'Trying again starts the same fight, with everything as it was before.', DIM);
  wrap(
    `Being carried home costs ${S.gold > 1 ? `${S.gold - (S.gold >> 1)} gold` : 'nothing this time'}, and Brother Anselm heals everybody. The enemies here stay wounded.`,
    440,
  ).forEach((l, i) => mid(W / 2, 190 + i * 11, l, DIM));
  if (offersEase(S)) {
    const q = strength(toughOf(S));
    wideButton(W / 2 - 100, 218, 200, withKey('E', `Enemies: ${q.n}`), () => ease(G), true, 20);
    mid(W / 2, 244, `${q.d} "Settings" has the same choice.`, DIM);
  }
}
/** The page of the ending on which nothing is left but the numbers. Before it, a hero with finds chooses what to leave behind. */
const lastOf = S => endingPages(S).length + (mayLeave(S).length ? 1 : 0);
let kept = null;
function drawLeave(G) {
  const S = G.S,
    L = mayLeave(S),
    h = leaderOf(S.party),
    q = sprite(h.id, palOf(h.id));
  mid(W / 2, 54, `What does ${h.name} leave behind for whoever comes next?`, CR);
  mid(
    W / 2,
    66,
    opt.past
      ? 'In the next game it will be waiting at the inn, once the party has been down far enough.'
      : 'The setting "Items from earlier games" is "Off", so the next game will not have it.',
    DIM,
  );
  enlarged(q, 60 - q.width, 188 - q.height * 2, 2);
  L.forEach((k, i) => {
    const x = 104 + (i % 2) * 182,
      y = 80 + (i >> 1) * 22,
      on = kept === k,
      b = { x, y, w: 178, h: 21 },
      over = inBox(b);
    panel(x, y, b.w, b.h, on ? GOLD : over ? '#a88654' : '#5c4a46', on ? '#3a2430' : '#1a1524');
    icon(picOf(k), x + 5, y + 4);
    text(x + 24, y + 7, GEAR[k].n, on ? CR : OR);
    button(
      x,
      y,
      b.w,
      b.h,
      () => {
        kept = k;
        G.leaveBehind(k);
        SFX.heal();
      },
      { leave: k },
    );
  });
  const tip = ui.tip?.leave || kept;
  if (tip) mid(W / 2, 194, GEAR[tip].d, '#ffe9a0');
}
function drawDone(G) {
  const S = G.S,
    L = endingPages(S),
    n = lastOf(S),
    last = () => page >= n;
  if (counted !== S) {
    counted = S;
    page = S.shown === endingOf(S) ? n : 0;
    kept = G.record(endingOf(S)).keep;
    if (!S.counted) {
      G.act(q => {
        q.counted = 1;
      });
      if (!G.visiting) opt.done++;
      keepOpt();
    }
  }
  wash();
  big(W / 2, 20, ENDINGS[endingOf(S)].n, '#ffd860', 3);
  const go = () => {
    for (let i = 0; i <= n; i++) rect(W / 2 - n * 5 + i * 10, 208, 4, 4, i === page ? GOLD : '#4a4058');
    wideButton(W / 2 - 55, 222, 110, keyed('Continue'), () => {
      SFX.tick();
      page++;
    });
  };
  if (!last() && page >= L.length) {
    drawLeave(G);
    go();
    return;
  }
  if (!last()) {
    wrap(L[page], 380).forEach((l, i) => mid(W / 2, 76 + i * 13, l));
    go();
    return;
  }
  // Whoever comes back to a game that is over does not have to read the whole ending again.
  if (S.shown !== endingOf(S))
    G.act(q => {
      q.shown = endingOf(q);
    });
  S.party.forEach((m, i) => {
    const x = W / 2 + (i - (S.party.length - 1) / 2) * 104,
      q = sprite(m.id, palOf(m.id));
    enlarged(q, Math.round(x - q.width * 1.5), 150 - q.height * 3, 3);
    mid(x, 156, m.name, OR);
    mid(x, 167, `${CLASSES[m.cls].name}${isPair(m.cls) ? '' : ', level'} ${m.level}`, DIM);
  });
  mid(W / 2, 190, `Fights won: ${S.tally.fights}   Enemies destroyed: ${S.tally.foes}   Times somebody fell: ${S.tally.fell}`, DIM);
  mid(W / 2, 204, 'Every new game has a different abbey under it, and there is more than one way to end it.', DIM);
  const undo = Saga.canUndo(S);
  wideButton(undo ? 253 : W / 2 - 55, 222, 110, 'Back to the title', () => {
    page = 0;
    counted = null;
    if (undo) G.toTitle();
    else G.forget();
  });
  if (undo) {
    wideButton(117, 222, 128, 'Go back to the rope', () => {
      SFX.bell();
      counted = null;
      page = 0;
      G.act(Saga.toRope);
    });
    mid(W / 2, 249, 'The last choice can be made again there. "Earlier games" keeps every ending.', DIM);
  }
}
const onward = G => {
  SFX.tick();
  G.act(q => (q.stage === 'camp' ? Saga.strike(q) : Saga.byLantern(q, false)));
  G.halls();
};
const rest = G => {
  if (G.act(Saga.camp) === false) return;
  G.nightfall?.();
  if (!slumber()) SFX.heal();
  if (G.S.stage === 'walk') G.halls();
};
const homeward = G => {
  SFX.kindle();
  G.act(q => Saga.byLantern(q, true));
};
function drawCamp(G) {
  const S = G.S,
    y = 92;
  wash();
  head(
    G,
    'Set up camp here?',
    S.camps > 1
      ? `The party has ${S.camps} sets of camping gear. One of them is used up.`
      : 'The party has one set of camping gear, and this uses it up.',
  );
  glow(W / 2, y, 60 + 3 * pulse(ui.now / 90), '#ff8a28', 0.5);
  icon('camp', W / 2 - 26, y - 30, 4);
  mid(W / 2, 132, 'Everybody is healed. Mages choose their spells, and clerics their prayers.');
  mid(W / 2, 144, 'Every spell, prayer and arrow is ready again.');
  mid(W / 2, 158, 'A lantern or the stairs lead to the inn, where a night costs far less.', DIM);
  wideButton(W / 2 - 124, 176, 120, keyed('Set up camp'), () => rest(G));
  wideButton(W / 2 + 4, 176, 120, 'Walk on', () => onward(G));
  party(G);
}
function drawLantern(G) {
  wash();
  head(G, 'The lantern is lit', G.S.levels[G.S.depth].name);
  const y = 92,
    f = pulse(ui.now / 160);
  glow(W / 2, y + 4, 96 + 3 * f, '#ff9a30', 0.5);
  glow(W / 2, y + 6, 44, '#ffe9a0', 0.45);
  lanternOn(W / 2, y, 4);
  mid(W / 2, 146, 'Its light leads to Vessen, to the door of the inn.');
  mid(W / 2, 159, 'The abbey gate leads back to this lantern, as often as the party likes.', DIM);
  wideButton(W / 2 - 124, 178, 120, keyed('Go to Vessen'), () => homeward(G));
  wideButton(W / 2 + 4, 178, 120, 'Stay here', () => onward(G));
  party(G);
}
function putAway(G) {
  SFX.tick();
  G.act(q => {
    q.talk = null;
    q.stage = 'walk';
  });
  G.halls();
}
/** The note that has been told to a screen reader. */
let read = null;
function drawNote(G) {
  const S = G.S,
    N = NOTES[S.talk.note];
  if (read !== S.talk) {
    read = S.talk;
    tell(`${N.n}. ${N.t}`);
  }
  wash();
  if (large.on) {
    drawBigNote(`note ${S.talk.note}`, N.n, N.t, () => putAway(G));
    party(G);
    return;
  }
  panel(90, 24, 300, 176, '#a8895a', '#2a2218');
  rect(94, 28, 292, 168, '#d8c69a');
  rect(94, 28, 292, 3, '#e8d8b0');
  rect(94, 192, 292, 4, '#b8a272');
  g.globalAlpha = 1;
  const w = tw(N.n);
  text(240 - (w >> 1), 40, N.n, '#5c2430', false);
  rect(240 - (w >> 1), 51, w, 1, '#8a5a50');
  wrap(N.t, 262)
    .slice(0, 11)
    .forEach((l, i) => text(109, 62 + i * 11, l, '#33241c', false));
  mid(W / 2, 183, 'The journal keeps a copy.', '#644a32', false);
  wideButton(W / 2 - 50, 203, 100, keyed('Put it away'), () => putAway(G), true, 21);
  party(G);
}

const ALL = {
  intro: drawArrival,
  town: drawTown,
  walk: drawHalls,
  prep: drawPrep,
  skills: drawSkills,
  spells: drawSpells,
  reward: drawReward,
  lost: drawLost,
  done: drawDone,
  camp: drawCamp,
  lantern: drawLantern,
  note: drawNote,
  found: drawFound,
  lock: drawLock,
  talk: G =>
    G.S.talk
      ? drawTalk(G, { ...talkOf(G.S.talk.id), id: G.S.talk.id }, () => !G.S.depth && drawBehind(G.S, G.S.talk.id))
      : G.go(G.S.depth ? 'walk' : 'town'),
};
export function drawSaga(G, dt) {
  if (G.S?.stage !== 'lost') fell.S = null;
  if (G.making) {
    (telling() ? drawOpening : drawCreate)(G);
    return;
  }
  const S = G.S;
  if (journal.open) {
    drawJournal(G);
    return;
  }
  if (sheet.id) {
    if (Saga.member(S, sheet.id)) {
      drawCharacter(G);
      return;
    }
    sheet.id = null;
  }
  if (tree.open && !['lost', 'done', 'intro'].includes(S.stage)) {
    drawGrowth(G);
    party(G);
    return;
  }
  if (riseNow(S)) {
    drawRise(G);
    party(G);
    return;
  }
  if (S.stage === 'walk') {
    walkOn(G, dt);
    if (G.S?.stage !== 'walk') return drawSaga(G, 0);
  }
  ALL[S.stage](G);
}
/** Keys outside a fight. Returns true if one was used. */
export function sagaKey(G, e) {
  if (G.making) return (telling() ? openingKey : createKey)(e);
  if (!G.S) return false;
  const S = G.S;
  if (S.stage === 'intro') return arrivalKey(G, e);
  if (sheet.id) return false;
  if (tree.open) return growthKey(G, e);
  if (riseNow(S)) return riseKey(G, e);
  if (S.stage === 'town') return !!townKey(G, e);
  if (S.stage === 'note' && (uses(e) || e.key === 'Escape')) {
    if (!e.repeat && !(uses(e) && large.on && turnBig())) putAway(G);
    return true;
  }
  if (S.stage === 'spells' && { ArrowLeft: 1, ArrowRight: 1 }[e.key]) {
    turnLeaf(mages(G).m, e.key === 'ArrowLeft' ? -1 : 1);
    return true;
  }
  if (S.stage === 'spells' && uses(e)) {
    if (!e.repeat) rise(G);
    return true;
  }
  if (S.stage === 'skills') return skillKey(G, e);
  if (S.stage === 'prep') {
    if (uses(e)) {
      if (!e.repeat) engage(G);
      return true;
    }
    if (e.key === 'Escape') {
      retreat(G);
      return true;
    }
  }
  if (S.stage === 'reward') {
    const all = S.haul?.all,
      i = digit(e) - 1,
      at = all ? 0 : chosen(S.offers);
    if (uses(e) && S.offers[at]) {
      if (!e.repeat) collect(G, at);
      return true;
    }
    if (!all && S.offers[i]) {
      if (!e.repeat) choose(S.offers, i);
      return true;
    }
  }
  if (S.stage === 'found' || S.stage === 'lock') return foundKey(G, e);
  // The last page is left out, because its button ends the game.
  if (S.stage === 'done' && uses(e) && page < lastOf(S)) {
    if (!e.repeat) {
      SFX.tick();
      page++;
    }
    return true;
  }
  if (S.stage === 'done' && e.key === 'Escape' && page > 0) {
    if (!e.repeat) {
      SFX.tick();
      page--;
    }
    return true;
  }
  if (S.stage === 'lost') return lostKey(G, e);
  if (S.stage === 'camp') {
    if (uses(e)) {
      if (!e.repeat) rest(G);
      return true;
    }
    if (e.key === 'Escape') {
      onward(G);
      return true;
    }
  }
  if (S.stage === 'lantern') {
    if (uses(e)) {
      if (!e.repeat) homeward(G);
      return true;
    }
    if (e.key === 'Escape') {
      onward(G);
      return true;
    }
  }
  if (unpacking(S)) {
    if (!uses(e) && e.key !== 'Escape') return !!e.code && /^(Key[WASDQETRPHM]|Arrow|Space|Shift)/.test(e.code);
    if (!e.repeat && ui.now - box.from > GLANCE) unpacked(G);
    return true;
  }
  // Until the box is up, nothing else may take the place of its words.
  if (S.stage === 'walk' && S.opened && ['KeyT', 'KeyR', 'KeyP', 'KeyH'].includes(e.code)) return true;
  if (S.stage === 'walk' && !mapShown() && e.code === 'KeyT' && wish(S)) {
    if (!e.repeat) hear(G);
    return true;
  }
  if (S.stage === 'walk' && !mapShown() && e.code === 'KeyR' && S.camps > 0) {
    if (!e.repeat) pitch(G);
    return true;
  }
  if (S.stage === 'walk' && !mapShown() && ['KeyP', 'KeyH'].includes(e.code)) {
    if (!e.repeat) soothe(G, e.code === 'KeyP' ? Saga.drink : Saga.tend);
    return true;
  }
  return S.stage === 'walk' ? walkKey(e) : S.stage === 'talk' && !!S.talk && talkKey(G, { ...talkOf(S.talk.id), id: S.talk.id }, e);
}

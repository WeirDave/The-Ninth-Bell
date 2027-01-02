// Conversations and events, the faces of the people in them, and the row at the bottom that shows the party.
import { PAL, PAL_FOES } from './art.js';
import { RACES, CLASSES, ABILITY_NAME } from './party.js';
import { optionsOf, textOf } from './story.js';
import {
  g,
  W,
  H,
  CR,
  DIM,
  GOLD,
  OR,
  rect,
  text,
  tw,
  mid,
  right,
  wrap,
  panel,
  enlarged,
  ui,
  inBox,
  button,
  wideButton,
  wash,
  touch,
  dress,
  dressed,
  headFrom,
  palOf,
  sprite,
  short,
  uses,
  keyed,
  digit,
  cursorAt,
} from './draw.js';
import { cap } from './keys.js';
import { usual } from './weapons.js';
import { TALL, WIDE, Y, bigger, face, ground, nobody, person, placeOf, plate, purse, supply, way } from './bar.js';
import { SFX } from './sound.js';
import { tell } from './voice.js';
import { large, LW } from './large.js';
import { asked, drawBigTalk, turnBig } from './bigtalk.js';
import { blink, pulse } from './motion.js';
import { opt } from './screens.js';
import { blend } from './shade.js';
import { townsman } from './townsfolk.js';
import { glow } from './street.js';
import { portrait, faceOf, hasFace } from './faces.js';
import { scenery, hasScene, behindBars, strongroom } from './scenes.js';
import { OMENS } from './omens.js';
import { taleIn, ownerOf, named, wish } from './tales.js';
import { drawRoll, drawResult, resultOf, haveSeen, TUMBLE, KNOCKS } from './die.js';
import { openTalk, answer, goOn, sumUp, maxOf, mayMove, move } from './market.js';
import { calls } from './lesson.js';
import { goneOf, shortOf, stockOf, pointsOf, hasBetter, healing } from './saga.js';
import { BREWS } from './brews.js';

// ---------- small people

export { blend, portrait, hasFace };
const made = {};
/** The picture of a member of the party, or of somebody for hire, with what they carry. */
export function figure(m, flip = false) {
  if (!dressed(m)) dress(m);
  return sprite(m.id, palOf(m.id), flip);
}
/** Draws a picture standing on (x, y), `k` times its size. */
export function stand(S, x, y, k = 1, dark = 0) {
  g.globalAlpha = 1 - dark;
  enlarged(S, Math.round(x - (S.width * k) / 2), Math.round(y - S.height * k + k), k);
  g.globalAlpha = 1;
}
/** Head and shoulders, cut from the picture. */
export const bust = (m, x, y, rows = 16) => headFrom(figure(m), x, y, rows);

export const FOLK = {
  // The reeve: grey hair in a knot, a shawl, a chain of office and a staff.
  odile: {
    p: { H: 'c4c0c8', h: '827e90', C: '4c6a60', D: '2a4042', E: '748862', F: '4c5e44', W: 'e8e0cc', Y: 'f0c050', y: 'f0c050' },
  },
  // The smith: bare arms, a leather apron and a hammer.
  bastien: {
    p: { H: '4a3634', h: '261c22', A: 'a4683c', B: '6e3f28', C: '82483e', D: '54303a', l: '5c3a28', L: '4a2c22' },
  },
  // The sexton: a tonsure, a brown habit with the cowl down, a rope belt, and his hands in his sleeves.
  anselm: {
    p: { H: 'd0c8bc', h: '948a80', C: '94704a', D: '5e4232', E: '84623f', F: '604433', W: 'e8dcc0', Y: 'f0c050' },
  },
  // White hair in a knot, gold spectacles, and an open book.
  perpetua: {
    p: { H: 'f4f0ea', h: 'bcb4c0', C: '5a70a8', D: '304070', E: '5a74b0', F: '3a4c82', W: 'f4ecdc', y: 'e8b848' },
  },
  // The gravedigger: a red braid over the shoulder, rolled sleeves, and a spade with earth on it.
  edda: {
    p: { H: 'cc7440', h: '86442a', A: 'b8a684', B: '84745e', C: '7a5c48', D: '4c3a44', W: 'e0d4b8', Y: '4a3830' },
  },
  // The innkeeper: bald, a great red beard, a red waistcoat, a white apron and a mug with foam on it.
  keeper: {
    p: { H: 'd8803c', h: '964a26', A: 'f0e8d6', B: 'bcb0a2', W: 'e0d0b0', r: 'b04438', R: '742a32', y: 'd89838', Y: '96602a' },
  },
  // The shopkeeper: a straw hat, a green apron and a basket of potions.
  pell: {
    p: { H: 'a08050', h: '6a5238', A: '68a050', B: '40703c', W: 'd8caa8', t: 'a49478', y: 'f0cc78', Y: 'b88c40', r: 'd84838', R: '902c30' },
  },
  villager: {
    p: { C: '8a7898', D: '544664', E: '7c6a7c', F: '524660', W: 'd0c4b0', t: '988c84', r: 'b06c58', R: '744248' },
  },
  watchman: {
    p: { C: '6478a0', D: '3a4870', Y: '6a4a34' },
  },
};
/** A small picture of somebody who lives in Vessen. */
export const folk = (id, flip = false) => (made['folk' + id + flip] ||= townsman(id, { ...PAL, ...FOLK[id].p }, { flip }));

// ---------- the party in the row at the bottom

const nameOf = (T, k) => T[k]?.name || T[k]?.n || (typeof T[k] === 'string' ? T[k] : k[0].toUpperCase() + k.slice(1));
export const raceName = m => nameOf(RACES, m.race),
  className = m => nameOf(CLASSES, m.cls);
const FEW = { Fighter: 'Fgt', Paladin: 'Pal', Ranger: 'Rgr', Cleric: 'Clr', Thief: 'Thf', Mage: 'Mag' };
/** The name of a class in a narrow place. Two classes are both shortened, so that neither is lost. */
export const briefly = (s, w) =>
  tw(s) <= w || !s.includes('/')
    ? short(s, w)
    : s
        .split('/')
        .map(q => FEW[q] || q.slice(0, 3))
        .join('/');
export const whoIs = m => `Level ${m.level} ${raceName(m)} ${className(m)}`;

/** What will be different in the next fight, or is running low for `m`, who is shown. */
const comingOf = (S, m) => [
  S.next?.blessed && 'Bless is ready',
  S.next?.casts && 'Spells +1 each',
  S.next?.dread && 'A harder fight',
  shortOf(S).includes(m) && `Low on ${stockOf(m).ammo}`,
  goneOf(S) && `Out of ${goneOf(S)}`,
];
/** Where the windows of the row stand behind the portraits. */
const ONE = 177,
  HAS = [300, 327],
  WAYS = { bag: [355, 61], spells: [355, 61, true], talents: [417, 61], journal: [417, 61, true] };
/** Whether "Talents" may ask for attention with its gold frame: never while somebody speaks, and in a new game only once everything that comes first is done:
 *  Odile, company, and the lesson in Pell's shop. It is the order of `advice` in market.js. */
const mayGlow = S =>
  ['town', 'walk'].includes(S.stage) && (S.deepest > 0 || S.depth > 0 || (!!S.flags.odile && S.party.length > 1 && !calls(S)));
/** Everybody in the party, one of them larger, what the party has, and the ways to its pages. The first click on a portrait chooses that person, and the next one
 *  opens the page about them. `o.on` is who is chosen instead, and `o.pick` is called with whoever is clicked. `o.empty` is called for a free place, and
 *  `o.button` = { n, f } takes the place of "Talents". `o.plain` leaves "Talents" out of use, where a new level is told and its own screen leads there.
 *  `o.order` puts the buttons for the order of the party in the place of the larger person, on pages that show that person anyway.
 *  `o.page` is 'bag', 'spells' or 'talents' where that page is open: its button looks pressed, and calls `o.close`. The others change the page.
 *  `o.quiet` leaves out the words over a portrait that is pointed at. `o.supplies` = { potion, camp } has what can be used on the way, or null where it cannot. */
export function drawParty(G, o = {}) {
  const S = G.S,
    who = S.party.find(m => m.id === (o.on || bigger.id)) || S.party[0],
    hpOf = m => G.hpOf?.(m) ?? m.hp;
  ground();
  for (let i = 0; i < 4; i++) {
    const m = S.party[i],
      { x, y, w, h } = placeOf(i);
    if (!m) {
      nobody(i, o.empty);
      continue;
    }
    face(i, figure(m), m.name, hpOf(m), maxOf(m), {
      on: m === who,
      live: 1,
      points: pointsOf(m),
      // Something in the bag would be better than what is worn.
      better: hasBetter(m),
    });
    const f = () => {
      SFX.tick();
      if (o.pick) o.pick(m);
      else if (m === who) G.character(m.id);
      else bigger.id = m.id;
    };
    button(x, y, w, h, f, { member: m.id });
  }
  // None of this is for later while a fight is on. There is room for one line, so they take turns with the experience.
  const N = S.stage === 'fight' ? [] : comingOf(S, who).filter(Boolean),
    turn = N.length ? Math.floor(ui.now / 2500) % (N.length + 1) : 0;
  if (o.order && S.stage !== 'fight' && S.party.length > 1) orderOf(G, who);
  else {
    person(
      ONE,
      Y,
      figure(who),
      who,
      briefly(className(who), 50),
      hpOf(who),
      maxOf(who),
      who.wep || usual(who.cls),
      turn < N.length ? N[turn] : '',
    );
    button(ONE, Y, WIDE, TALL, () => {
      SFX.tick();
      G.character(who.id);
    });
  }
  const Q = o.supplies;
  if (Q) {
    supply(HAS[0], 26, 'potion', healing(S), cap('P'), Q.potion);
    supply(HAS[1], 27, 'camp', S.camps, cap('R'), Q.camp);
  } else purse(HAS[0], 54, S.gold, S.potions);
  const p = S.party.reduce((n, m) => n + pointsOf(m), 0),
    B = o.button || {
      n: 'Talents',
      // While a companion waits to talk, T leads there instead.
      key: wish(S) && !o.page ? '' : cap('T'),
      f:
        (o.page === 'talents' && o.close) ||
        (!o.plain &&
          (() => {
            SFX.tick();
            G.party(true, o.page ? who.id : null);
          })),
    },
    at = (k, ...a) => {
      const [x, w, lower = false] = WAYS[k];
      way(x, w, lower, ...a);
    };
  at(
    'bag',
    'bag',
    'Bag',
    cap('C'),
    (o.page === 'bag' && o.close) ||
      (() => {
        SFX.tick();
        G.character(who.id);
      }),
    false,
    o.page === 'bag',
  );
  at(
    'spells',
    'spells',
    'Spells',
    cap('B'),
    (o.page === 'spells' && o.close) ||
      (G.spells &&
        S.stage !== 'fight' &&
        (() => {
          SFX.tick();
          G.spells(who.id);
        })),
    false,
    o.page === 'spells',
  );
  at(
    'talents',
    o.button ? null : 'star',
    B.n,
    B.key,
    B.f,
    p > 0 && !o.button && !o.plain && !o.page && mayGlow(S) && blink(ui.now, 350),
    o.page === 'talents',
  );
  at('journal', 'book', 'Journal', cap('J'), G.journal && ['town', 'walk'].includes(S.stage) && (() => G.journal()));
  const tip = !o.quiet && !ui.typed && ui.tip,
    over = tip && S.party.find(m => m.id === tip.member),
    say = (x, a, b) => {
      const w = Math.max(tw(a), tw(b)) + 14;
      plate(x, 201, w, 26);
      text(x + 7, 205, a, OR);
      text(x + 7, 215, b);
    };
  if (over)
    say(
      placeOf(S.party.indexOf(over)).x,
      `${over.name}: ${whoIs(over)}`,
      `${CLASSES[over.cls].role}. ${touch ? 'Tap' : 'Click'} ${o.pick ? 'to choose' : over === who ? 'to see everything' : 'to choose, and again to see everything'}.`,
    );
  else if (Q && tip?.supply === 'potion') {
    const use = Q?.potion ? 'For whoever needs it most.' : healing(S) ? 'Nobody is hurt.' : 'There is none left.',
      more = Object.keys(S.brews || {}).map(k => `${BREWS[k].brief || BREWS[k].n.replace('Potion of ', '')} ${S.brews[k]}`);
    if (more.length) {
      // It grows upwards, because the portraits are below it.
      const L = wrap(`Also carried: ${more.join(', ')}.`, 196),
        up = L.length * 10;
      plate(HAS[0] - 60, 201 - up, 210, 26 + up);
      text(HAS[0] - 53, 205 - up, 'Healing potion', OR);
      [use, ...L].forEach((l, i) => text(HAS[0] - 53, 215 - up + i * 10, l));
    } else say(HAS[0] - 60, 'Healing potion', use);
  } else if (Q && tip?.supply === 'camp')
    say(HAS[0] - 60, 'Set up camp', Q?.camp ? 'The party rests here, once.' : 'There is nothing to camp with.');
}

/** The window beside the portraits that moves somebody one place further left or right among them. The first in line is at the left. */
function orderOf(G, m) {
  plate(ONE, Y, WIDE, TALL);
  mid(ONE + WIDE / 2, Y + 4, 'Change party order', GOLD);
  mid(ONE + WIDE / 2, Y + 20, short(m.name, WIDE - 62), CR);
  [-1, 1].forEach(d => {
    const live = mayMove(G.S, m.id, d);
    wideButton(
      d < 0 ? ONE + 4 : ONE + WIDE - 30,
      Y + 14,
      26,
      d < 0 ? '<' : '>',
      () => {
        if (G.act(q => move(q, m.id, d))) SFX.tick();
      },
      live,
      18,
    );
    if (live) {
      ui.hot.at(-1).tipKey = { line: d };
      cursorAt('away');
    }
  });
}

// ---------- the conversation itself

let shown = '',
  since = 0,
  full = 0,
  pressed = -1e9;
/** F gives the only answer there is, but not to somebody who is still hurrying through the words: then it waits for a moment without the key, as with several answers. */
const HASTE = 450;
/** When each word of these lines is heard, in milliseconds, at the pace of somebody speaking. `end` is when the last one is over. */
export function speech(lines) {
  let t = 0;
  // Each word with the space after it. Not split with a lookbehind, which keeps the whole game from starting in Safari before 16.4.
  const L = lines.map(l =>
    (l.match(/[^ ]* |[^ ]+$/g) || ['']).map(w => {
      const at = t;
      t += (w.trim().length + 1) * 60 + (/[.?!]["')]*\s*$/.test(w) ? 350 : /[,;:]["')]*\s*$/.test(w) ? 150 : 0);
      return [w, at];
    }),
  );
  return { L, end: t };
}
/** Milliseconds between one answer and the next, when they follow spoken words. */
const NEXT = 400;
/** The picture beside the words of somebody's own story: the one who tells it, or what the two of them have come to. It has the same frame as the faces. */
function drawTale(id, m, x = 24, y = 26, over = false) {
  const t = ui.now,
    O = OMENS[id],
    floor = y + 82;
  panel(x - 2, y - 2, 84, 100, '#a88654', '#0a080e');
  g.save();
  g.beginPath();
  g.rect(x, y, 80, 96);
  g.clip();
  if (O?.strong) {
    strongroom(x, y);
    stand((made[id] ||= townsman(O.who[0], { ...PAL })), x + 51, y + 82, 2);
    if (!over) strongroom(x, y, true);
    if (m) {
      rect(x + 5, floor + 9, 22, 3, '#000000', 0.35);
      stand(figure(m), x + 16, floor + 12, 1.5);
    }
    g.restore();
    return;
  }
  rect(x, y, 80, 96, '#1a1426');
  for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) rect(x + j * 18 - (i % 2) * 9, y + i * 12, 17, 11, '#211a30');
  rect(x, y + 70, 80, 26, '#2c2438');
  rect(x, y + 70, 80, 1, '#443a54');
  glow(x + 40, y + 52, 52, '#ff9a40', 0.34 + 0.05 * pulse(t / 210));
  if (!O) {
    if (m) {
      rect(x + 18, floor + 6, 44, 4, '#000000', 0.35);
      stand(figure(m), x + 40, floor + 9, 3.5);
    }
    g.restore();
    return;
  }
  if (m) {
    rect(x + 5, floor + 9, 22, 3, '#000000', 0.35);
    stand(figure(m), x + 16, floor + 12, 1.5);
  }
  const who = O.who || [],
    a = O.art,
    k = !a ? 0 : O.held ? 2 : Math.max(1, Math.floor(Math.min((who.length ? 14 : 54) / a[0].length, 60 / a.length))),
    c = x + (m ? 54 : 40);
  const people = () =>
    who.forEach((f, i) => {
      const q = c + (i - (who.length - 1) / 2) * 30;
      rect(q - 11, floor - 1, 22, 3, '#000000', 0.35);
      stand(sprite(f, '', i % 2 > 0), q, floor, 2);
    });
  if (!O.held) people();
  if (a) {
    const C = { ...PAL, ...PAL_FOES, ...O.pal },
      w = a[0].length * k,
      X = Math.round(c - w / 2),
      Y = floor - a.length * k - (O.held ? 18 : 0);
    if (!O.held) rect(X, floor - 1, w, 3, '#000000', 0.35);
    a.forEach((r, j) =>
      [...r].forEach((q, i) => {
        if (C[q]) rect(X + i * k, Y + j * k, k, k, C[q]);
      }),
    );
    if (O.glow) glow(c, floor - 24, 40, '#ffb050', 0.4 + 0.1 * pulse(t / 130));
  }
  if (O.held) people(); // Their hands lie over it.
  g.restore();
}
const BOX = { x: 118, y: 24, w: 346, h: 108 };
/** One conversation or event. `talk` is its data from story.js; where the party has got to is in the saved game.
 *  `behind` draws the place where it happens, and returns false if there is none. The box is then only as high as its words need, so that the place can be seen. */
export function drawTalk(G, talk, behind = () => false) {
  if (rolling && !isRolling(G)) rolling = null;
  if (rolling) {
    drawRolling(G, q => drawTalk(q, talk, behind));
    return;
  }
  const S = G.S,
    placed = behind();
  if (placed) {
    rect(0, 0, W, 227, '#0a080e', ['odile', 'edda'].includes(talk.who) ? 0.42 : 0.12);
    rect(0, 0, W, 20, '#0a080e', 0.72);
  } else wash();
  if (S.talk?.id !== talk.id || !S.talk.node) openTalk(S, talk);
  const T = S.talk,
    node = talk.nodes[T.node],
    said = T.said !== null,
    words = said ? T.said || 'So it is settled.' : textOf(node, S),
    key = [talk.id, T.node, said].join();
  const own = taleIn(talk.id),
    m = ownerOf(S, own);
  if (!large.on) mid(W / 2, 8, named(talk.n, m), GOLD);
  const picture = (x, y) => {
    if (own || talk.id === 'past:place') drawTale(talk.id, m, x, y, said);
    else if (hasScene(talk.id)) scenery(talk.id, x, y);
    else {
      portrait(talk.who, x, y, 2);
      if (OMENS[talk.id]?.jail) behindBars(x, y, !!S.flags[talk.id]);
    }
  };
  if (large.on) {
    drawLarge(G, talk, { key, words, title: named(talk.n, m), picture });
    return;
  }
  picture(24, 26);
  const face = faceOf(talk.who),
    who = said && S.party.find(m => m.id === T.who);
  if (face && talk.role) {
    if (placed) rect(64 - (tw(talk.role) >> 1) - 4, 126, tw(talk.role) + 8, 11, '#0a080e', 0.8);
    mid(64, 128, talk.role, DIM);
  }
  const L = wrap(words, BOX.w - 24).slice(0, 8),
    told = said ? sumUp(T.gains, words) : T.gains,
    gains = Math.min(said ? 3 : 1, told.length),
    top = placed ? BOX.y + BOX.h - Math.min(BOX.h, Math.max(40, L.length * 11 + 18 + gains * 11)) : BOX.y;
  panel(BOX.x, top, BOX.w, BOX.y + BOX.h - top, said ? (T.ok ? '#6a9a58' : '#a04848') : '#5c4a6a', '#17121f');
  const heard = speech(L),
    age = opt.spoken ? ui.now - since : Infinity,
    done = age >= heard.end,
    O = said ? [] : optionsOf(node, S),
    col = said ? (T.ok ? '#d8f0c8' : '#ffc0b0') : CR;
  if (shown !== key) {
    shown = key;
    since = ui.now;
    voice(talk, T, m, words, told, O);
  }
  full = opt.spoken ? heard.end + Math.max(0, O.length - 1) * NEXT : 0;
  heard.L.forEach((l, i) => {
    const s = l
      .filter(q => q[1] <= age)
      .map(q => q[0])
      .join('');
    if (s) text(BOX.x + 12, top + 10 + i * 11, s, col);
  });
  // A click anywhere shows the rest. The answers that are there already lie over it.
  if (age < full)
    button(0, 0, W, 227, () => {
      since = -1e9;
    });
  if (!done) {
    drawParty(G);
    return;
  }
  if (said) {
    told
      .slice(0, 3)
      .forEach((s, i) => text(BOX.x + 12, BOX.y + 94 - (gains - 1 - i) * 11, s, /-\d/.test(s) || /harder/.test(s) ? '#ff9a7a' : '#ffe9a0'));
    if (who && T.roll) stand(figure(who), W / 2 - 86, 176, 1);
    if (T.roll) drawResult(T.roll, 182);
    wideButton(W / 2 - 60, 152, 120, keyed('Continue'), () => {
      SFX.tick();
      leave(G, goOn);
    });
  } else {
    if (T.gains.length) mid(BOX.x + BOX.w / 2, BOX.y + 95, T.gains.join(', '), '#ffe9a0');
    const begins = startOf(O);
    O.forEach((o, i) => {
      if (age < heard.end + i * NEXT) return;
      const y = 138 + i * 22,
        no = o.why,
        on = o.live && inBox({ x: 24, y, w: 440, h: 20 }),
        N = o.o.need || {},
        act = (N.cls || o.o.check) && o.live;
      panel(24, y, 440, 20, on ? GOLD : no ? '#4a4050' : '#a88654', no ? '#1c1826' : on ? '#4a281e' : '#2a2030');
      text(34, y + 7, touch ? '' : i + 1, no ? '#948aa2' : OR);
      if (act) bust(o.who, 44, y + 2, 16);
      text(act ? 68 : 48, y + 7, o.n, no || o.asked ? DIM : CR);
      // Whoever would act is shown, and what is checked. How likely it is to go well is never told. A price is, because it is paid in any case.
      const note = noteOn(o);
      right(456, y + 7, note, no ? '#c07868' : DIM);
      button(24, y, 440, 20, () => {
        if (no) {
          SFX.no();
          return;
        }
        pickAnswer(G, o);
      });
      if (i === begins) cursorAt('start');
    });
    if (!O.length) wideButton(W / 2 - 60, 152, 120, keyed('Continue'), () => leave(G, goOn));
  }
  drawParty(G);
}
/** The same for a screen reader, all at once. */
function voice(talk, T, m, words, told, O) {
  const said = T.said !== null;
  tell(
    [
      !said && T.node === talk.start && named(talk.n, m),
      said && T.roll && (T.ok ? 'It works.' : 'It fails.'),
      words,
      ...told,
      ...O.map((o, i) => `${i + 1}: ${o.n}${o.why ? `, ${o.why}` : ''}`),
    ]
      .filter(Boolean)
      .map(s => (/[.?!"]$/.test(s) ? s : s + '.'))
      .join(' '),
  );
}
/** What stands beside an answer: why it cannot be given, what it costs, or which score is checked. */
const noteOn = o => {
  const N = o.o.need || {};
  return (
    o.why ||
    [
      N.gold && `Costs ${N.gold} gold`,
      N.potion && `Takes ${N.potion > 1 ? N.potion + ' potions' : 'a potion'}`,
      o.o.check && `${ABILITY_NAME[o.o.check]} check`,
      o.asked && 'Asked before',
    ]
      .filter(Boolean)
      .join(', ')
  );
};
/**
 * The answer that the cursor begins on: the first one. Once that has been asked before, it is the first that is new and asks for nothing, or else the one that
 * leads away, or "yes" would go round in the same questions for ever.
 */
const startOf = O =>
  O[0]?.asked
    ? Math.max(
        0,
        O.findIndex(o => !noteOn(o)),
      )
    : 0;
/** The same conversation in large text. Everything is there at once, on as many pages as it takes. */
function drawLarge(G, talk, { key, words, title, picture }) {
  const S = G.S,
    T = S.talk,
    said = T.said !== null,
    told = said ? sumUp(T.gains, words) : T.gains,
    O = said ? [] : optionsOf(talk.nodes[T.node], S),
    col = said ? (T.ok ? '#d8f0c8' : '#ffc0b0') : CR;
  full = 0;
  if (shown !== key) {
    shown = key;
    since = ui.now;
    voice(talk, T, ownerOf(S, taleIn(talk.id)), words, told, O);
  }
  const lines = [
    ...wrap(words, LW - 74).map(s => [s, col]),
    ...told.flatMap(t => wrap(t, LW - 74).map(s => [s, /-\d/.test(t) || /harder/.test(t) ? '#ff9a7a' : '#ffe9a0'])),
    ...(said && T.roll ? resultOf(T.roll).flatMap(t => wrap(t, LW - 74).map(s => [s, DIM])) : []),
  ];
  drawBigTalk(key, {
    title,
    lines,
    picture: () => picture(2, 2),
    frame: said ? (T.ok ? '#6a9a58' : '#a04848') : '#5c4a6a',
    next: said
      ? () => {
          SFX.tick();
          leave(G, goOn);
        }
      : O.length
        ? null
        : () => leave(G, goOn),
    answers: O.map((o, i) => {
      const who = o.live && ((o.o.need || {}).cls || o.o.check) && o.who?.name,
        note = noteOn(o);
      return {
        t: `${o.n}${note || who ? ` (${[who, note].filter(Boolean).join(': ')})` : ''}`,
        live: !o.why,
        dim: o.asked,
        start: i === startOf(O),
        f: () => {
          if (o.why) {
            SFX.no();
            return;
          }
          pickAnswer(G, o);
        },
      };
    }),
  });
  drawParty(G);
}
function pickAnswer(G, o) {
  const before = beforeRoll(G, o.o.p !== undefined);
  leave(G, S => answer(S, o));
  showRoll(G, before);
}
/** Whether words tell of a new level. */
export const isLevel = s => /\breach(es)? level \d/.test(s || '');
let levelled = null;
/** The sound of a new level, where it is first told. The screen about it then stays quiet: see drawRise. */
export function hearLevel(S) {
  levelled = S?.rises?.map(q => q.id + q.to.level).join() || null;
  SFX.level();
}
/** Whether the new level `key` has been heard already. */
export const wasHeard = key => !!levelled?.split(',').includes(key);
/** The sound of how it went. A trap that goes off has its own. */
function sayHow(G) {
  const T = G.S?.talk;
  if (T?.hurt) return;
  // Nobody has to fight any more, or somebody has reached a new level: that is heard at once, and not only on the next screen.
  if (T?.gains?.some(isLevel) || T?.roll?.bonus?.some(isLevel) || isLevel(T?.said)) hearLevel(G.S);
  else if (T?.free) SFX.won();
  else if (T && T.said !== null) (!T.ok ? SFX.die : T.found ? SFX.disarm : SFX.heal)();
  else SFX.tick();
}

/** The die that is on its way. By then the answer has been settled and saved, so until it lies still the game is drawn as it was before: otherwise
 *  the gold and the hit points at the bottom would give the end away. */
let rolling = null;
/** How loud each strike on the table is. */
const LOUD = [1, 0.95, 0.88, 0.75, 0.5, 0.55, 0.35, 0.4, 0.2, 0.22];
export const isRolling = G => !!rolling && G.S?.talk?.roll === rolling.roll;
/** The game as it is now, if a die is going to be shown, for `showRoll` to draw behind it. */
export const beforeRoll = (G, rolls = true) => (opt.dice && rolls ? JSON.parse(JSON.stringify(G.S)) : null);
/** After something has been settled: starts the die if there is one, or says at once how it went. */
export function showRoll(G, before) {
  const T = G.S?.talk;
  if (before && T?.roll) {
    rolling = { roll: T.roll, before, from: ui.now, heard: 0 };
    return;
  }
  sayHow(G);
}
/** Goes on from a die. One that is still tumbling comes to rest first, because nobody could have read it. */
export function endRoll(G) {
  if (ui.now - rolling.from < TUMBLE) {
    rolling.from = ui.now - TUMBLE;
    rolling.heard = Math.max(rolling.heard, KNOCKS.length);
    rolling.cut = true;
    return;
  }
  haveSeen(rolling.roll);
  rolling = null;
  sayHow(G);
}
/** `draw` draws the screen that the die is rolled on, for the game it is given. */
export function drawRolling(G, draw) {
  const { roll, before, from } = rolling,
    t = ui.now - from,
    R = rolling,
    was = Object.create(G, { S: { value: before } }),
    T = G.S.talk,
    m = before.party.find(q => q.id === T.who);
  while (R.heard < KNOCKS.length && t >= KNOCKS[R.heard]) SFX.clack(LOUD[R.heard++]);
  if (R.heard === KNOCKS.length && t >= TUMBLE) {
    R.heard++;
    if (roll.n === 20) SFX.bell();
    else SFX.clack(R.cut ? 0.7 : 0.12);
  }
  rolling = null;
  draw(was);
  rolling = R;
  ui.hot = [];
  button(0, 0, W, H, () => endRoll(G));
  drawRoll(
    roll,
    m.name,
    t,
    (x, y) => {
      const F = figure(m);
      enlarged(F, Math.round(x - F.width), y - F.height * 2 + 2, 2);
    },
    () => endRoll(G),
  );
}
/** The next conversation is said from its beginning, also if it is the same one again. */
export const unheard = () => {
  shown = '';
};
/** Does something that may end the conversation, and then goes back to where the party was. */
function leave(G, fn) {
  G.act(S => fn(S));
  if (G.S.talk) return;
  unheard();
  G.go(G.S.depth ? 'walk' : 'town');
  // The party has said yes to the lesson in Pell's back room.
  if (G.S.drill) G.fight();
}
/** The number keys choose an answer, and F or Enter goes on. Returns true if the key was used. */
export function talkKey(G, talk, e) {
  const S = G.S,
    T = S.talk;
  if (!T) return false;
  const go = uses(e);
  if (go && e.repeat) return true;
  const soon = go && (ui.now - pressed < HASTE || ui.now - since < HASTE / 2);
  if (go) pressed = ui.now;
  if (isRolling(G)) {
    if (!go && !(digit(e) > 0) && e.key !== ' ') return false;
    if (!e.repeat) endRoll(G);
    return true;
  }
  if (go && large.on && turnBig()) return true;
  if (large.on && !go && !asked() && digit(e) > 0) return true;
  if (go && ui.now - since < full) {
    since = -1e9;
    return true;
  }
  const out = e.key === 'Escape';
  if (T.said !== null) {
    if (go || out) leave(G, goOn);
    return go || out;
  }
  // Esc says goodbye where there is a way to do so, and otherwise leads to the menu as it does everywhere.
  const O = optionsOf(talk.nodes[T.node], S);
  if (soon && O.length === 1) return true;
  const o = out ? O.find(q => q.live && q.o.to === null && q.o.later) : O[digit(e) - 1] || (go && O.length === 1 ? O[0] : null);
  if (!o) return false;
  if (!o.live) SFX.no();
  else pickAnswer(G, o);
  return true;
}

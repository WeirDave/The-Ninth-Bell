// How people grow: the screen after somebody has gained a level, and the page with everybody's talents and ability scores.
import { blink, pulse } from './motion.js';
import { ABIL, SPELLBOOK, PRAYERBOOK, opensAt, boltsOf, blastDice } from './rules.js';
import * as Saga from './saga.js';
import { TREE, TALENTS, named, cost, before } from './talents.js';
import { MASTERY, MASTER_LEVEL, isMastery } from './mastery.js';
import {
  ABILITIES,
  ABILITY_NAME,
  ABILITY_USE,
  CLASSES,
  RAISE_EVERY,
  RAISE_TO,
  TOP_LEVEL,
  xpFor,
  nextGain,
  effectOf,
  whyHits,
} from './party.js';
import { armed } from './weapons.js';
import { isA, isPair, partsOf } from './classes.js';
import {
  W,
  CR,
  DIM,
  GOLD,
  GREEN,
  OR,
  rect,
  text,
  tw,
  mid,
  right,
  wrap,
  panel,
  icon,
  headOf,
  palOf,
  ui,
  inBox,
  button,
  wideButton,
  withKey,
  big,
  wash,
  short,
  uses,
  keyed,
  menuButton,
} from './draw.js';
import { figure, stand, wasHeard } from './talk.js';
import { drawDie } from './die.js';
import { SOLIDS } from './solids.js';
import { tree } from './screens.js';
import { noticeOf, disarmOf, feelOf, bonusOf } from './locks.js';
import { SFX } from './sound.js';

const { min, max, floor, round, sin, cos, PI } = Math,
  WARN = '#ff9a7a',
  plural = (n, s) => `${n} ${s}${n === 1 ? '' : 's'}`;

// ---------- the page with the talents and the scores
/** Whose tree is open, which part of it (a class, or 'scores'), and the talent or the score that was chosen last. */
const at = { id: null, tab: null, pick: null };
/** Somebody who has not learned anything yet has only the first choices to look at. The rest of the tree has no use before that. */
const beginner = m => !m.talents.length;
const busy = Saga.mayLearn;
/** Why a point cannot be spent yet, or '': at the sixth level only the last row may be left, and it costs two. */
const saved = m =>
  !busy(m) && m.points === 1 && !TREE[m.cls][2].some(t => m.talents.includes(t))
    ? `The talents left cost 2. The next point: level ${m.level + 1}`
    : '';
/** Opens the page at somebody who has something to choose, or at `id`. */
export function openGrowth(S, id = null) {
  const m = Saga.member(S, id) || S.party.find(q => busy(q) || Saga.canRaise(q)) || S.party[0];
  show(m);
  tree(true);
}
function show(m, tab = null) {
  at.id = m.id;
  at.tab = tab || (Saga.canRaise(m) && !busy(m) ? 'scores' : partsOf(m.cls)[0]);
  at.pick = null;
}
/** The person on the page. The page may have been opened by the T key, or its person may have left. */
export function person(S) {
  let m = Saga.member(S, at.id);
  if (!m) {
    m = S.party.find(q => busy(q) || Saga.canRaise(q)) || S.party[0];
    show(m);
  }
  if (at.tab !== 'scores' && !partsOf(m.cls).includes(at.tab)) show(m);
  return m;
}
/** Rows of a tree as they are shown: all three with the masteries below them, or only the first for a beginner. */
const rowsFor = m => (beginner(m) ? [TREE[at.tab][0]] : MASTERY[m.cls] ? [...TREE[at.tab], MASTERY[m.cls]] : TREE[at.tab]);
/** What is chosen, or the first thing that could be. */
function chosen(m) {
  const L = at.tab === 'scores' ? ABILITIES : rowsFor(m).flat();
  if (L.includes(at.pick)) return at.pick;
  return at.tab === 'scores' ? [...CLASSES[m.cls].prime, ...L].find(k => m.ab[k] < RAISE_TO) || L[0] : L.find(t => !Saga.why(m, t)) || L[0];
}
/** Whether a point can go into this score now. A score that already had one can have another: somebody may hold two. */
const mayRaise = (m, k) => m.raise > 0 && m.ab[k] < RAISE_TO;
const takeBack = (G, m, k) => ['Take the point back', () => G.act(q => Saga.lower(q, m.id, k)) && SFX.tick()];
/** What the button on the right does, as [words, what it does], or [why not]. */
function deed(G, m, k) {
  const S = G.S;
  if (at.tab === 'scores') {
    if (mayRaise(m, k)) return [`Raise to ${m.ab[k] + 1}`, () => G.act(q => Saga.raise(q, m.id, k)) && SFX.heal()];
    if (m.raised?.includes(k)) return takeBack(G, m, k);
    if (m.ab[k] >= RAISE_TO) return [`${RAISE_TO} is the highest`];
    const next = nextAt(m);
    return [next ? `Next point at level ${next}` : 'No more points'];
  }
  if (m.talents.includes(k))
    return m.fresh.includes(k) ? ['Take it back', () => G.act(q => Saga.unlearn(q, m.id, k)) && SFX.tick()] : ['Learned'];
  const no = Saga.why(m, k);
  return no
    ? [no]
    : [
        `Learn it for ${plural(cost(k, m.cls), 'point')}`,
        () => {
          if (G.act(q => Saga.learn(q, m.id, k)) && S) SFX.heal();
        },
      ];
}
/** The next level that gives an ability point, or 0. */
const nextAt = m => {
  const n = (floor(m.level / RAISE_EVERY) + 1) * RAISE_EVERY;
  return n <= TOP_LEVEL ? n : 0;
};
/** A click chooses, and a click on what is already chosen does it. Taking something back needs the button, or a third click would undo the second. */
const press = (G, m, k) => () => {
  const [, f] = deed(G, m, k),
    same = at.pick === k,
    back = at.tab === 'scores' ? !mayRaise(m, k) : m.fresh.includes(k);
  at.pick = k;
  if (same && f && !back) f();
  else SFX.tick();
};

/** A small gold shield with a number on it, for points that wait to be spent. */
function badge(x, y, n) {
  const s = '+' + n,
    w = tw(s) + 6;
  if (blink(ui.now, 420)) rect(x - w - 1, y - 1, w + 2, 11, '#fff4c0', 0.5);
  rect(x - w, y, w, 9, GOLD);
  text(x - w + 3, y + 1, s, '#3a2410', false);
}
/** The people of the party across the top. */
function people(G, m0) {
  const S = G.S;
  S.party.forEach((m, i) => {
    const x = 5 + i * 118,
      y = 16,
      on = m.id === m0.id,
      hot = inBox({ x, y, w: 116, h: 27 }),
      prev = xpFor(m.cls, m.level),
      next = xpFor(m.cls, m.level + 1),
      k = next ? max(0, min(1, (m.xp - prev) / (next - prev))) : 1,
      n = Saga.pointsOf(m);
    panel(x, y, 116, 27, on ? GOLD : hot ? '#a88654' : '#4a4058', on ? '#3a2438' : hot ? '#262034' : '#17121f');
    headOf(m.id, x + 3, y + 5, palOf(m.id), 16, 0);
    text(x + 27, y + 5, short(m.name, n ? 62 : 84), on ? GOLD : CR);
    text(x + 27, y + 14, short(`${CLASSES[m.cls].name} ${m.level}`, 85), DIM);
    rect(x + 4, y + 23, 108, 2, '#0a080e');
    rect(x + 4, y + 23, round(108 * k), 2, '#7a6ad0');
    if (n) badge(x + 112, y + 4, n);
    button(
      x,
      y,
      116,
      27,
      () => {
        if (!on) {
          show(m);
          SFX.tick();
        }
      },
      { who: m.id },
    );
  });
}
function tabs(m) {
  const L = [...partsOf(m.cls).map(c => [c, isPair(m.cls) ? CLASSES[c].name : 'Talents']), ['scores', 'Ability scores']];
  let x = 5;
  for (const [k, n] of L) {
    const more = k === 'scores' ? m.raise || 0 : 0,
      w = tw(n) + 14 + (more ? 16 : 0),
      on = at.tab === k,
      b = { x, y: 46, w, h: 13 };
    rect(x, 46, w, 13, on ? '#a88654' : '#3c3448');
    rect(x + 1, 47, w - 2, 12, on ? '#3a2438' : inBox(b) ? '#2c2238' : '#17121f');
    text(x + 7, 49, n, on ? GOLD : inBox(b) ? CR : '#8fb4ff');
    if (more) badge(x + w - 4, 48, more);
    button(
      x,
      46,
      w,
      13,
      () => {
        if (!on) {
          at.tab = k;
          at.pick = null;
          SFX.tick();
        }
      },
      { who: m.id, tree: k },
    );
    x += w + 3;
  }
  rect(5, 59, 469, 1, '#a88654');
  const next = xpFor(m.cls, m.level + 1);
  right(473, 49, next ? `${next - m.xp} experience to level ${m.level + 1}` : 'The highest level', DIM);
}

/** A tree with masteries has a fourth row, and its cards are lower. `step` is how far a line goes down before it turns. */
const THREE = { w: 94, h: 45, row: [64, 121, 178], step: 6 },
  FOUR = { w: 94, h: 35, row: [63, 103, 143, 185], step: 2 },
  COL = { 2: [48, 164], 3: [8, 106, 204] };
/** Lines from a talent to those that follow from it: down, across, and down again. */
function wire(C, [a, b], [c, d], col) {
  const x0 = a + C.w / 2,
    y0 = b + C.h,
    x1 = c + C.w / 2,
    y = y0 + C.step;
  rect(x0, y0, 2, C.step, col);
  rect(min(x0, x1), y, Math.abs(x1 - x0) + 2, 2, col);
  rect(x1, y + 1, 2, d - y - 1, col);
}
function drawTalents(G, m, k) {
  const T = rowsFor(m),
    CARD = T.length > 3 ? FOUR : THREE,
    ROW = CARD.row,
    low = CARD === FOUR,
    on = t => m.talents.includes(t),
    P = {};
  T.forEach((r, j) =>
    r.forEach((t, i) => {
      P[t] = [COL[r.length][i], ROW[j]];
    }),
  );
  // Learned ways are drawn last, so that a grey one never crosses them.
  const L = T.flat()
    .flatMap(t => before(t, m.cls).map(q => [q, t, on(q) && on(t) ? 2 : on(q) ? 1 : 0]))
    .sort((a, b) => a[2] - b[2]);
  for (const [q, t, v] of L) wire(CARD, P[q], P[t], ['#3a3248', '#8a74b0', GOLD][v]);
  for (const t of T.flat()) {
    const [x, y] = P[t],
      got = on(t),
      no = Saga.why(m, t),
      can = !no,
      c = cost(t, m.cls),
      hot = inBox({ x, y, w: CARD.w, h: CARD.h });
    if (can) rect(x - 2, y - 2, CARD.w + 4, CARD.h + 4, GOLD, 0.16 + 0.12 * pulse(ui.now / 300));
    if (t === k) rect(x - 1, y - 1, CARD.w + 2, CARD.h + 2, '#ffffff');
    panel(x, y, CARD.w, CARD.h, hot ? '#ffffff' : got ? GOLD : can ? '#c8a0ff' : '#3c3448', got ? '#4a2c18' : can ? '#2e2444' : '#16121e');
    picture(t, x + 4, y + 4, got || can);
    const [X, Y, gap] = low ? [x + 33, y + 24, 9] : [x + 6, y + 35, 10],
      far = isMastery(t) && m.level < MASTER_LEVEL,
      or = T.slice(2).find(r => r.includes(t));
    wrap(TALENTS[t].n, CARD.w - 36)
      .slice(0, 2)
      .forEach((l, i) => text(x + 33, y + (low ? 4 : 6) + i * gap, l, got ? GOLD : can ? CR : '#8a7e90'));
    if (!low) rect(x + 4, y + 32, CARD.w - 8, 1, got ? '#7a5228' : '#2c263a');
    text(
      X,
      Y,
      got
        ? low && m.fresh.includes(t)
          ? 'New'
          : 'Learned'
        : no && or?.some(on)
          ? 'Closed'
          : far
            ? `Level ${MASTER_LEVEL}`
            : plural(c, 'point'),
      got ? GREEN : can ? GOLD : '#948aa2',
    );
    if (got && !low && m.fresh.includes(t)) right(x + CARD.w - 6, Y, 'new', GREEN);
    button(x, y, CARD.w, CARD.h, press(G, m, t), { talent: { id: m.id, t } });
  }
  for (const y of ROW.slice(2)) mid(153, y + (CARD.h >> 1) - 3, 'or', DIM);
  if (low) {
    rect(8, 180, 290, 1, '#4a4058');
    text(3, 199, 'Mastery', m.level < MASTER_LEVEL ? '#948aa2' : OR);
  }
}
/** The picture of a talent, twice its size. One that improves an action has the picture of that action, with a green cross. */
function picture(t, x, y, live = true) {
  const T = TALENTS[t];
  icon(T.icon || t, x, y, 2);
  if (T.icon) {
    rect(x + 18, y - 1, 8, 8, '#14101d');
    rect(x + 21, y, 2, 6, GREEN);
    rect(x + 19, y + 2, 6, 2, GREEN);
  }
  if (!live) rect(x, y, 26, 26, '#16121e', 0.6);
}
/** The first two talents, with room for everything they do. */
function drawFirst(G, m, k) {
  mid(153, 65, `What does ${short(m.name, 90)} learn first?`, CR);
  TREE[at.tab][0].forEach((t, i) => {
    const x = 8 + i * 147,
      y = 78,
      w = 143,
      h = 128,
      no = Saga.why(m, t),
      hot = inBox({ x, y, w, h });
    if (!no) rect(x - 2, y - 2, w + 4, h + 4, GOLD, 0.16 + 0.12 * pulse(ui.now / 300));
    if (t === k) rect(x - 1, y - 1, w + 2, h + 2, '#ffffff');
    panel(x, y, w, h, hot ? '#ffffff' : no ? '#3c3448' : '#c8a0ff', hot ? '#3a2438' : '#221c2e');
    picture(t, x + 58, y + 10, !no);
    mid(x + w / 2, y + 44, TALENTS[t].n, no ? DIM : GOLD);
    wrap(named(TALENTS[t].d, m.name), w - 16)
      .slice(0, 6)
      .forEach((l, j) => mid(x + w / 2, y + 58 + j * 11, l, no ? DIM : CR));
    button(x, y, w, h, press(G, m, t), { talent: { id: m.id, t } });
  });
  mid(153, 212, 'The rest of the talents can be seen after this.', DIM);
}

/** What a talent is, before its description is read. */
function kindOf(t) {
  const T = TALENTS[t],
    i = T.icon;
  return T.ab
    ? 'A new action in fights'
    : T.kind
      ? T.kind
      : i && ABIL[i] && !armed(i)?.near && !armed(i)?.range && i !== 'blade'
        ? `Improves ${ABIL[i].n}`
        : i
          ? 'Improves attacks'
          : 'Works by itself';
}
/** The panel on the right: everything about what is chosen or pointed at, and the button that does it. */
function detail(G, m, k) {
  const X = 308,
    Y = 64,
    w = 166;
  panel(X, Y, w, 159, '#a88654', '#1a1524');
  const put = (y, L, c) => {
    L.forEach((l, i) => text(X + 9, y + i * 10, l, c));
    return y + L.length * 10;
  };
  let y;
  if (at.tab === 'scores') {
    const now = effectOf(k, m.ab[k]),
      next = nextGain(m, k);
    text(X + 9, Y + 9, ABILITY_NAME[k], OR);
    right(X + w - 9, Y + 9, m.ab[k], GOLD);
    y = put(Y + 22, wrap(`${ABILITY_USE[k]}, and ${ABILITY_NAME[k]} checks with the die.`, w - 18), DIM);
    if (now) y = put(y + 5, wrap(`Now: ${now}.`, w - 18), CR);
    next
      ? put(
          y + 5,
          wrap(`${next.to === m.ab[k] + 1 ? 'One more point' : `At ${next.to}`}: ${next.gains.join(', ')}.`, w - 18).slice(0, 4),
          GREEN,
        )
      : put(y + 5, wrap('Nothing more to gain here.', w - 18), DIM);
    // The large button raises it once more, so taking back needs one of its own.
    if (mayRaise(m, k) && m.raised?.includes(k)) wideButton(X + 6, Y + 110, w - 12, ...takeBack(G, m, k), true, 20);
    else put(Y + 111, wrap(`Everybody gets an ability point at levels ${RAISE_EVERY} and ${RAISE_EVERY * 2}.`, w - 18), DIM);
  } else {
    const T = TALENTS[k],
      no = Saga.why(m, k),
      c = cost(k, m.cls);
    put(Y + 9, [T.n], OR);
    put(Y + 20, [kindOf(k)], DIM);
    y = put(Y + 36, wrap(named(T.d, m.name), w - 18).slice(0, 6), CR);
    // Which of the spells that are chosen now it would work with.
    if (T.for) {
      const L = [m.cantrip, ...m.spells, ...(m.prayers || [])].filter((q, i, A) => T.for.includes(q) && A.indexOf(q) === i),
        room = Math.floor((Y + 109 - y - 3) / 10);
      put(
        y + 3,
        wrap(
          L.length ? `Chosen now: ${L.map(q => ABIL[q].n).join(', ')}.` : 'None of the spells chosen now is one of these.',
          w - 18,
        ).slice(0, room),
        L.length ? GREEN : DIM,
      );
    }
    if (m.talents.includes(k))
      put(Y + 111, m.fresh.includes(k) ? wrap('It can be taken back until the next fight is won.', w - 18) : [''], DIM);
    else
      put(
        Y + 111,
        wrap(
          c > 1
            ? `Costs ${c} points. ${TALENTS[TREE[at.tab][2].find(t => t !== k)].n} then closes.`
            : isMastery(k)
              ? 'Costs 1 point. Only one of the two can be learned.'
              : no
                ? `Costs ${plural(c, 'point')}.`
                : '',
          w - 18,
        ).slice(0, 2),
        DIM,
      );
  }
  const [s, f] = deed(G, m, k);
  if (f) wideButton(X + 6, Y + 133, w - 12, / back$/.test(s) ? s : keyed(s), f, true, 20);
  else
    wrap(s, w - 18)
      .slice(0, 2)
      .forEach((l, i, L) => mid(X + w / 2, Y + (L.length > 1 ? 134 : 139) + i * 10, l, s === 'Learned' ? GREEN : WARN));
}
/** The six scores, each with what it does now and what the next point would do. */
function drawScores(G, m, k) {
  ABILITIES.forEach((q, i) => {
    const y = 64 + i * 27,
      b = { x: 5, y, w: 299, h: 25 },
      hot = inBox(b),
      up = mayRaise(m, q),
      mine = m.raised?.filter(o => o === q).length,
      next = nextGain(m, q),
      soon = next?.to === m.ab[q] + 1,
      now = effectOf(q, m.ab[q]);
    panel(5, y, 299, 25, q === k ? '#ffffff' : hot || up ? '#a88654' : '#3c3448', q === k ? '#3a2438' : '#1c1728');
    text(13, y + 5, ABILITY_NAME[q], CLASSES[m.cls].prime.includes(q) ? OR : CR);
    text(13, y + 14, CLASSES[m.cls].prime.includes(q) ? 'Main score' : '', DIM);
    big(112, y + 6, String(m.ab[q]), mine ? '#6ad46a' : '#ffd860', 2);
    if (mine) text(127, y + 5, '+' + mine, GREEN);
    text(142, y + 5, now ? now[0].toUpperCase() + now.slice(1) : 'No effect in fights', now ? CR : DIM);
    if (next) text(142, y + 14, `At ${next.to}: ${next.gains[0]}`, soon && up ? GREEN : DIM);
    if (up) {
      rect(281, y + 5, 16, 15, GOLD);
      rect(282, y + 6, 14, 13, '#5a2430');
      rect(288, y + 9, 2, 7, GOLD);
      rect(286, y + 11, 7, 2, GOLD);
    }
    button(5, y, 299, 25, press(G, m, q), { score: q, who: m.id });
  });
}
/** What the panel is about, and what the key does: whatever is pointed at, or else what was chosen. After an arrow key the pointer has to move before it counts again. */
let still = null;
function meant(m) {
  const { x, y } = ui.ptr || {},
    tip = still && still[0] === x && still[1] === y ? null : ui.tip;
  if (tip) still = null;
  // After a key has turned the page, the pointer still belongs to what lay there before, which the next person may not even have.
  const t = at.tab === 'scores' ? tip?.score : tip?.talent?.t;
  return t && (at.tab === 'scores' || rowsFor(m).flat().includes(t)) ? t : chosen(m);
}
/** Everybody's talents and scores, one person at a time. */
export function drawGrowth(G) {
  const S = G.S,
    m = person(S),
    k = meant(m);
  wash();
  menuButton(() => G.menu());
  const p = busy(m) ? m.points : 0,
    r = Saga.canRaise(m) ? m.raise : 0,
    L = [p && plural(p, 'talent point'), r && plural(r, 'ability point')].filter(Boolean);
  wideButton(W - 84, 3, 58, withKey('Esc', 'Back'), () => tree(false), true, 14);
  // Without anything to spend there is nothing else to press here, so the cursor of the keys begins on it.
  if (!S.party.some(Saga.pointsOf)) Object.assign(ui.hot.at(-1), { start: true, away: false });
  const says = L.length ? `${m.name} has ${L.join(' and ')} to spend` : saved(m) ? `${m.name}: ${saved(m)}.` : 'Talents and ability scores';
  // The longest one moves a little to the left, out of the way of "Back".
  mid(min(W / 2, W - 90 - tw(says) / 2), 5, says, GOLD);
  people(G, m);
  tabs(m);
  if (at.tab === 'scores') drawScores(G, m, k);
  else if (beginner(m)) drawFirst(G, m, k);
  else drawTalents(G, m, k);
  detail(G, m, k);
}
/** The key pressed a second time goes on to what can still be chosen, first here and then for the next person. Only the button takes something back. */
function onward(S, m, k) {
  if (at.tab === 'scores' && mayRaise(m, k)) return false;
  const i = S.party.indexOf(m),
    q = [...S.party.slice(i), ...S.party.slice(0, i)].find(Saga.pointsOf);
  if (q) {
    show(q);
    SFX.tick();
    // With nothing left to choose, the key means "Back", where the cursor is as well.
  } else tree(false);
  return true;
}
/** Arrows choose, Page Up and Page Down turn to another person, and F or Enter learns, and then goes on. True if the key was used. */
export function growthKey(G, e) {
  const S = G.S,
    m = person(S),
    k = meant(m),
    step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (['PageDown', 'PageUp'].includes(e.key)) {
    const i = S.party.indexOf(m);
    show(S.party[(i + (e.key === 'PageUp' ? S.party.length - 1 : 1)) % S.party.length]);
    SFX.tick();
    return true;
  }
  if (uses(e)) {
    if (e.repeat) return true;
    const scores = at.tab === 'scores',
      own = scores ? m.raised?.includes(k) : m.talents.includes(k);
    at.pick = k;
    if (own && onward(S, m, k)) return true;
    const [, f] = deed(G, m, k);
    if (f) f();
    else if (!onward(S, m, k)) SFX.no();
    return true;
  }
  if (!step) return false;
  still = [ui.ptr?.x, ui.ptr?.y];
  const R = at.tab === 'scores' ? ABILITIES.map(q => [q]) : rowsFor(m),
    j = R.findIndex(r => r.includes(k)),
    i = R[j].indexOf(k),
    row = R[max(0, min(R.length - 1, j + step[1]))];
  // Two talents stand between three, so going down from the last of a row must not lead past the end of the next.
  at.pick = row[max(0, min(row.length - 1, step[1] ? i : i + step[0]))];
  SFX.tick();
  return true;
}

// ---------- a new level
let began = null,
  whom = null,
  heard = 0;
const ROLL = 900,
  STEP = 220;
/** Every level that comes `step` levels after the one before it, as words: "level 5", or "levels 3, 5 and 7". */
const levelsOf = step => {
    const L = Array.from({ length: floor((TOP_LEVEL - 1) / step) }, (_, i) => 1 + (i + 1) * step);
    return L.length > 1 ? `levels ${L.slice(0, -1).join(', ')} and ${L.at(-1)}` : `level ${L[0]}`;
  },
  signed = n => (n > 0 ? '+' : '') + n;
/** The first later level at which `f` gives something else than now, as words, or ''. */
function later(level, f, u = '') {
  for (let l = level + 1; l <= TOP_LEVEL; l++) if (f(l) !== f(level)) return `${f(l)}${u} at level ${l}`;
  return '';
}
/**
 * Everything that a level changed, as rows: `n` is its name, `a` and `b` the values before and now, `u` their unit, and `d` where the change comes from.
 * A row without a change says in `next` when there will be one. `s` stands in place of numbers. Rows with `get` are about points: `get` is 1 if they can be spent now.
 */
export function brought(m, q) {
  const { from, to } = q,
    C = CLASSES[m.cls],
    levels = to.level - from.level,
    dice = m.rolls.slice(from.level, to.level),
    at = l => Saga.full({ ...m, level: l, rolls: m.rolls }),
    // What finds and the weapon add stays the same, so only the difference counts.
    aim = l => to.thac0 + at(l).thac0 - at(to.level).thac0,
    L = [
      {
        n: 'Hit points',
        a: from.max,
        b: to.max,
        dice,
        d: whyHits(dice, C.hd, m.ab.con),
      },
      {
        n: 'Hit number',
        a: from.thac0,
        b: to.thac0,
        d: `${C.name}: -1 (better) at ${levelsOf(C.step)}`,
        next: later(to.level, aim),
      },
      { n: 'Saves', a: from.sv, b: to.sv, u: '%', d: `Everybody: +5% at ${levelsOf(3)}`, next: later(to.level, l => at(l).sv, '%') },
    ];
  const grows = (n, f, u) => f(from.level) !== f(to.level) && L.push({ n, a: f(from.level), b: f(to.level), u });
  if (isA(m, 'thief')) {
    grows('Find traps and doors', noticeOf, '%');
    grows('Disarm traps', disarmOf, '%');
    grows('Extra guesses at locks', l => bonusOf(feelOf(l)));
  }
  if (m.spells.includes('missile')) grows('Magic Missile, bolts', l => boltsOf({ lv: l, tal: m.talents }));
  for (const k of ['fireball', 'bolt']) if (m.spells.includes(k)) grows(`${ABIL[k].n} damage`, l => blastDice({ lv: l }), 'd6');
  // The new ones are chosen after the next rest, on the same page as the others.
  for (const [c, book, one] of [
    ['mage', SPELLBOOK, 'spell'],
    ['cleric', PRAYERBOOK, 'prayer'],
  ]) {
    if (!isA(m, c)) continue;
    const K = book.filter(k => opensAt(k) > from.level && opensAt(k) <= to.level),
      then = min(...book.map(opensAt).filter(l => l > to.level)),
      all = K.map(k => ABIL[k].n).join(', ');
    if (K.length) L.push({ n: `New ${one}${K.length > 1 ? 's' : ''}`, s: tw(all) <= 200 ? all : `${K.length}, to be chosen after a rest` });
    else if (then <= TOP_LEVEL) L.push({ n: `New ${one}s`, next: `at level ${then}` });
  }
  if (m.points)
    L.push({
      n: plural(m.points, 'talent point'),
      s: !busy(m) ? 'Not enough yet' : MASTERY[m.cls] && to.level >= MASTER_LEVEL ? 'A mastery is open now' : 'Learn a talent',
      d: saved(m) && `${saved(m)}.`,
      get: +busy(m),
    });
  if (Saga.canRaise(m)) L.push({ n: plural(m.raise, 'ability point'), s: 'Raise a score by 1', get: 1 });
  else L.push({ n: 'No ability point', s: nextAt(m) ? `The next one comes at level ${nextAt(m)}` : '', get: 0 });
  return L;
}
function next(G) {
  began = null;
  G.act(Saga.seen);
}
/** Straight to the choices, with the person who has them. What they gained counts as seen. */
function choose(G) {
  const m = Saga.member(G.S, Saga.riseOf(G.S).id);
  next(G);
  openGrowth(G.S, m.id);
}
const waits = m => busy(m) || Saga.canRaise(m);
const TOP = 28,
  TALL = 172;
/** The rows of `brought` as a table. If there are too many, those without a change go first, and then the words about where a change comes from. */
function drawRows(L, t) {
  const x = 176,
    e = 462,
    now = 372,
    was = 324,
    same = o => o.get === undefined && !o.s && o.a === o.b,
    tall = L => L.reduce((n, o) => n + (o.d && !same(o) ? 22 : 12), 30);
  let R = L.map(o => ({ ...o }));
  if (tall(R) > TALL) R = R.filter(o => !same(o));
  for (const o of R.toReversed()) if (tall(R) > TALL && o.get === undefined) delete o.d;
  // What is left of the height goes between the rows.
  const air = min(4, floor((TALL - tall(R)) / R.length));
  right(was, TOP + 8, 'Before', DIM);
  right(now, TOP + 8, 'Now', DIM);
  let y = TOP + 20,
    points = false;
  R.forEach((o, i) => {
    if (o.get !== undefined && !points) {
      points = true;
      rect(x, y + 1, e - x, 1, '#4a3c50');
      y += 7;
    }
    const still = same(o),
      Y = y,
      from = i ? ROLL + (i - 1) * STEP : 0;
    y += (o.d && !still ? 22 : 12) + air;
    if (t < from) return;
    if (i >= heard && i) {
      heard = i + 1;
      SFX.tick();
    }
    text(x, Y, o.n, o.get ? GOLD : still || o.get === 0 ? DIM : CR);
    if (!i && t < ROLL) return;
    const u = o.u || '';
    if (o.a !== undefined) {
      right(was, Y, o.a + u, DIM);
      right(now, Y, o.b + u, still ? DIM : GREEN);
    }
    if (still) right(e, Y, o.next || '', DIM);
    else if (o.s !== undefined) right(e, Y, o.s, o.get ? CR : o.get === 0 ? DIM : GREEN);
    else right(e, Y, signed(o.b - o.a) + u, GREEN);
    if (o.d && !still) text(x + 8, Y + 10, o.d, DIM);
  });
}
/** One person's new level. The hit die rolls first, and what the level brought is written beside it line by line. */
export function drawRise(G) {
  const S = G.S,
    q = Saga.riseOf(S),
    m = Saga.member(S, q.id),
    key = q.id + q.to.level;
  if (began === null || whom !== key) {
    began = ui.now;
    whom = key;
    heard = 0;
    if (wasHeard(key)) SFX.tick();
    else SFX.level();
    if (SOLIDS[CLASSES[m.cls].hd]) SFX.tumble(0.8, ROLL / 1000);
  }
  const t = ui.now - began,
    X = 83,
    C = CLASSES[m.cls],
    L = brought(m, q),
    hd = C.hd,
    die = SOLIDS[hd] ? hd : 0,
    roll = L[0].dice.at(-1);
  wash();
  big(W / 2, 6, `${m.name} reaches level ${q.to.level}`, GOLD, 2);
  panel(8, TOP, 150, TALL, '#a88654', '#1c1a3c');
  // Slow beams of light behind the one who has gained the level.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * PI + t / 9000;
    for (let r = 20; r < 68; r += 2) {
      const w = round(r * 0.14);
      rect(X + cos(a) * r - w / 2, TOP + 90 + sin(a) * r - w / 2, w, w, '#ffd860', 0.15 * (1 - r / 68));
    }
  }
  // Mirrored, as on the page about somebody: see doll.js.
  const F = figure(m, true);
  stand(F, X, TOP + 144, F.width * 4 > 116 ? 3 : 4);
  for (let i = 0; i < 14; i++) {
    const k = (t / 1700 + i / 14) % 1;
    rect(X + sin(i * 9.7) * 52, TOP + 146 - k * 110, 2, 2, i % 2 ? '#ffd860' : '#fff4c0', 1 - k);
  }
  mid(X, TOP + 154, `${C.name} ${q.to.level}`, CR);
  if (die) drawDie(X + 50, TOP + 26, die === 6 ? 22 : 20, roll, max(0, 1 - t / ROLL) ** 2, '#8a3444', die);
  const others = S.rises.filter(o => o !== q && Saga.member(S, o.id)).length;
  panel(166, TOP, 306, TALL, '#a88654', '#1c1a3c');
  drawRows(L, t);
  const y = 205,
    live = t > 250;
  if (waits(m)) {
    wideButton(166, y, 168, keyed('Choose now'), () => choose(G), live, 20);
    wideButton(
      342,
      y,
      130,
      others ? 'Later, next person' : 'Later',
      () => {
        SFX.tick();
        next(G);
      },
      live,
      20,
    );
  } else
    wideButton(
      166,
      y,
      306,
      keyed(others ? 'Next person' : 'Continue'),
      () => {
        SFX.tick();
        next(G);
      },
      live,
      20,
    );
}
export function riseKey(G, e) {
  if (!uses(e) && e.key !== 'Escape' && e.key !== ' ') return false;
  if (e.repeat || began === null || ui.now - began < 250) return true;
  const m = Saga.member(G.S, Saga.riseOf(G.S).id);
  if (uses(e) && waits(m)) choose(G);
  else {
    SFX.tick();
    next(G);
  }
  return true;
}
/** Whether somebody's new level is waiting to be shown. It waits for the end of a conversation, and for the choice of a find. */
export const rising = S => !!S && !tree.open && (S.stage === 'walk' || S.stage === 'town') && !!Saga.riseOf(S);

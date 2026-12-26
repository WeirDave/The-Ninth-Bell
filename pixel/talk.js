// Conversations and events, the faces of the people in them, and the row at the bottom that shows the party.
import { SPR, PAL } from './art.js';
import { RACES, CLASSES, ABILITY_NAME } from './party.js';
import { optionsOf, textOf } from './story.js';
import { g, W, H, CR, DIM, GOLD, GREEN, OR, rect, text, tw, mid, right, wrap, panel, icon, enlarged, ui, inBox, button, wideButton, tray, wash, canvas, touch, dress, palOf, sprite, short, uses, keyed } from './draw.js';
import { SFX } from './sound.js';
import { opt } from './screens.js';
import { blend, picture } from './shade.js';
import { portrait, faceOf, hasFace } from './faces.js';
import { scenery, hasScene } from './scenes.js';
import { drawRoll, drawResult, lasts, TUMBLE, KNOCKS } from './die.js';
import { openTalk, answer, goOn, maxOf, isDead } from './market.js';
import { magesOf, wearyOf, shortOf, stockOf } from './saga.js';

// ---------- small people

export { blend, portrait, hasFace };
const made = {};
/** The picture of a member of the party, or of somebody for hire, with what they carry. */
export function figure(m, flip = false) {
  if (!SPR[m.id]) dress(m);
  return sprite(m.id, palOf(m.id), flip);
}
/** Draws a picture standing on (x, y), `k` times its size. */
export function stand(S, x, y, k = 1, dark = 0) {
  g.globalAlpha = 1 - dark;
  enlarged(S, Math.round(x - S.width * k / 2), Math.round(y - S.height * k + k), k);
  g.globalAlpha = 1;
}
/** Head and shoulders, cut from the picture. */
export function bust(m, x, y, rows = 16) {
  const S = figure(m);
  g.drawImage(S, 0, 0, Math.min(20, S.width), rows, x, y, Math.min(20, S.width), rows);
}

export const FOLK = {
  // The reeve: grey hair in a knot, a shawl, a chain of office and a staff.
  odile: {
    s: `
......HHh.......
......Hhh.......
.....HHHhh...yy.
....HHHHHhh..yY.
....HHsssSh...l.
....hsxsxSh...l.
.....ssssS....l.
......ssS.....l.
....CCWWWDD...l.
...CCCCYCDDD..l.
..ECCCYYYDDFF.l.
..EECCCYDDFFFsl.
..EE.EEEEF.FSsl.
..sE.EEEEF....l.
..sS.YYYYy....l.
....EEEEFFF...l.
....EEFEEFF...l.
...EEEFEEFFF..l.
...EEEFEEFFF..l.
..EEEFEEEEFFF.l.
..EEEFEEEEFFF.l.
..CCCCCCCDDDD.l.
.....LL..LL.....`,
    p: { H: 'c4c0c8', h: '827e90', C: '4c6a60', D: '2a4042', E: '748862', F: '4c5e44', W: 'e8e0cc', Y: 'f0c050', y: 'f0c050' },
  },
  // The smith: bare arms, a leather apron and a hammer.
  bastien: {
    s: `
......HHHhh.......
.....HHHHhhh......
.....HsssSSh......
.....sxsxsSh......
.....HssshHh......
.....HHHHHhh......
......HHHhh.......
...CCCAHHADDD.....
..CCCCAAAADDDD....
..ssC.AAAAB.Dss...
.sssS.AAAAB.SssS..
.ssS.AAAAAAB.SssS.
.ssS.AAAAAAB..SsS.
.sS..llyyllL.nnmmm
.sss.AAAAAAB.nnmmm
..sS.AAAAAAB..sl..
.....AAAAAAB..Sl..
.....AABAAAB...l..
.....AABAAAB......
.....CC..DD.......
.....kk..kk.......
.....LL..LL.......
....LLL..LLL......`,
    p: { H: '4a3634', h: '261c22', A: 'a4683c', B: '6e3f28', C: '82483e', D: '54303a', l: '5c3a28', L: '4a2c22' },
  },
  // The sexton: a tonsure, a brown habit with the cowl down, a rope belt, and his hands in his sleeves.
  anselm: {
    s: `
......ssss......
.....sssssS.....
....HHsssShh....
....HsxsxSh.....
.....ssssS......
.....sssSS......
....CCsSSDD.....
...CCCCCDDDD....
..CCCDDDDDDDD...
..CCCCDDDFDDD...
.CCCEEEYEEFDDD..
.CCEEEEYEFFFDD..
.CCEEsssssFFDD..
..CCCsSSSSDDD...
....WWWWWWW.....
....EEEEWFF.....
....EEFEWFF.....
...EEEFEWFFF....
...EEEFEEFFF....
...EEEFEEFFF....
..EEEEFEEFFFF...
..DDDDDDDDDDD...
.....LL..LL.....`,
    p: { H: 'd0c8bc', h: '948a80', C: '94704a', D: '5e4232', E: '84623f', F: '604433', W: 'e8dcc0', Y: 'f0c050' },
  },
  // White hair in a knot, gold spectacles, and an open book.
  perpetua: {
    s: `
......HHh.......
......Hhh.......
.....HHHHh......
....HHHHHhh.....
....HsssSSh.....
....HsssssSh....
....yxsxsyS.....
.....ysysS......
.....ssssS......
....CCWWWDD.....
...CCCWWWDDD....
..CCEEEWEFFDD...
..CEEEEEEFFFD...
..CErrrrrrrRD...
..ssWWWtWWWss...
..sSWTWtWTWSS...
...SWWWtWWWS....
....rrrrrrR.....
....EEFEEFF.....
...EEEFEEFFF....
...EEEFEEFFF....
..EEEFEEEEFFF...
..WWWWWWWWWWt...
.....LL..LL.....`,
    p: { H: 'f4f0ea', h: 'bcb4c0', C: '5a70a8', D: '304070', E: '5a74b0', F: '3a4c82', W: 'f4ecdc', y: 'e8b848' },
  },
  // The gravedigger: a red braid over the shoulder, rolled sleeves, and a spade with earth on it.
  edda: {
    s: `
.....HHHhh......
....HHHHHhh.....
....HHsssSh..ll.
....HsxsxSh..l..
....HssssSh..l..
....HHssSh...l..
.....HWsW....l..
...CCHWWWDD..l..
..CCHHCCCDDD.l..
..CC.HHCCDDDsl..
..CCAAHAABDSsl..
..ss.AAAAB.S.l..
..sS.AAAAB...l..
..sS.YYYYY...l..
..sS.AAAAB...l..
....CAAAABD..l..
....CAABABD..l..
...CCAABABDDnnn.
...CCAABABDDnmm.
...CCCCCDDDDnmm.
.....LL.LL..nmM.
....LLL.LLL..M..`,
    p: { H: 'cc7440', h: '86442a', A: 'b8a684', B: '84745e', C: '7a5c48', D: '4c3a44', W: 'e0d4b8', Y: '4a3830' },
  },
  // The innkeeper: bald, a great red beard, a red waistcoat, a white apron and a mug with foam on it.
  keeper: {
    s: `
......ssss......
.....sssssS.....
....HsssssSh....
....HsxsxsSh....
....HssssSSh....
....HHHssHhh....
.....HHHHhh.....
...WWHHHHhWW....
..WWrHHHhhrWW...
.WWWrrHHhrRWWW..
.WW.rrrHrrR.WW..
.ss.rrrrrrR.ss..
.sS.AAAAAAB.sS..
.sSwwwAAAAB.sS..
.ssywwyAAAB.ss..
..syyyyAAAB.....
...yyYyAAAB.....
....YYAAAAB.....
....AAAAAAB.....
.....kk..kk.....
.....kk..kk.....
.....LL..LL.....
....LLL..LLL....`,
    p: { H: 'd8803c', h: '964a26', A: 'f0e8d6', B: 'bcb0a2', W: 'e0d0b0', r: 'b04438', R: '742a32', y: 'd89838', Y: '96602a' },
  },
  // The shopkeeper: a straw hat, a green apron and a basket of potions.
  pell: {
    s: `
......yyyY......
.....yyyyyY.....
.....rrrrrR.....
...yyyyyyyyYY...
.....HsssSS.....
.....sxsxsS.....
.....ssssSS.....
......sssS......
....WWWWWtt.....
...WWAWWWAtt....
..WWWAWWWBttt...
..WW.AAAAB.tt...
..ss.AAAABWssW..
..sS.AAAABrsSrW.
..sS.llllLrRrRr.
..ss.AAAABlLlLl.
.....AAAABLlLlL.
.....AABAB.LlL..
.....AABAB......
.....kk.kk......
.....kk.kk......
.....LL.LL......
....LLL.LLL.....`,
    p: { H: 'a08050', h: '6a5238', A: '68a050', B: '40703c', W: 'd8caa8', t: 'a49478', y: 'f0cc78', Y: 'b88c40', r: 'd84838', R: '902c30' },
  },
  villager: {
    s: `
......rrRR......
.....rrrrRR.....
.....rsssSR.....
.....rxsxSR.....
.....rsssSR.....
......rrRR......
....CCrrRDD.....
...CCEWWWFDD....
...CCEEWFFDD....
...CC.EEFFDD....
...ss.EEFF.ss...
...sS.WWWt.sS...
.....EEEEFF.....
.....EFEEFF.....
....EEFEEFFF....
....EEFEEFFF....
....EEFEEEFF....
...WWWWWWWttt...
.....L...L......`,
    p: { C: '8a7898', D: '544664', E: '7c6a7c', F: '524660', W: 'd0c4b0', t: '988c84', r: 'b06c58', R: '744248' },
  },
  watchman: {
    s: `
......nmmM....m.
.....nmmmmM..mmn
....nnmmmmMM..n.
.....sxsxsS...l.
.....sssssS...l.
.....hhhhhS...l.
....CChhhDDD..l.
...CCCCyCDDDD.l.
...CCCyyyDDDDsl.
...CC.CyDD.DDsl.
...ss.CCDD...Sl.
...sS.CCDD....l.
...yy.YYyY....l.
..yFFyCCDDD...l.
..yFFyCCDDD...l.
...yy.CCDDD...l.
......kk.kk...l.
......kk.kk...l.
......LL.LL...l.
.....LLL.LLL..l.`,
    p: { C: '6478a0', D: '3a4870', Y: '6a4a34' },
  },
};
/** A small picture of somebody who lives in Vessen. */
export const folk = (id, flip = false) => made['folk' + id + flip] ||= picture(FOLK[id].s.split('\n').filter(Boolean), { ...PAL, ...FOLK[id].p }, { flip });

// ---------- the party in the row at the bottom

const nameOf = (T, k) => T[k]?.name || T[k]?.n || (typeof T[k] === 'string' ? T[k] : k[0].toUpperCase() + k.slice(1));
export const raceName = m => nameOf(RACES, m.race), className = m => nameOf(CLASSES, m.cls);
export const whoIs = m => `Level ${m.level} ${raceName(m)} ${className(m)}`;

/** Everybody in the party, the gold, the potions and the talents. `o.pick` is called with a member that is clicked,
 *  `o.empty` with a free place, and `o.button` = { n, f } takes the place of "Talents". Without `o.pick` a click opens the page about that person,
 *  and `o.opens` says that `o.pick` does so too. `o.quiet` leaves out the words over a portrait that is pointed at. */
export function drawParty(G, o = {}) {
  const S = G.S; tray();
  for (let i = 0; i < 4; i++) {
    const x = 5 + i * 63, m = S.party[i], w = 61;
    if (!m) { panel(x, 232, w, 35, '#322a3c', '#14101d'); mid(x + w / 2, 246, 'Nobody', '#5a5066'); if (o.empty) button(x, 232, w, 35, o.empty); continue; }
    const max = maxOf(m), hp = G.hpOf?.(m) ?? m.hp, out = isDead(m), c = out ? '#ff7a6a' : hp / max < .5 ? '#f0c050' : GREEN, h = inBox({ x, y: 232, w, h: 35 });
    panel(x, 232, w, 35, o.on === m.id ? GOLD : h ? '#a88654' : '#5c4a46', o.on === m.id ? '#262034' : '#1a1524');
    g.globalAlpha = out ? .35 : 1; bust(m, x + 3, 234, 15); g.globalAlpha = 1;
    const both = `${hp}/${max}`; text(x + 25, 235, out ? 'Dead' : tw(both) > 33 ? hp : both, c);
    rect(x + 25, 244, 24, 2, '#3a2a34'); rect(x + 25, 244, Math.round(24 * Math.max(0, hp) / max), 2, c);
    mid(x + w / 2, 249, short(m.name, w - 6), o.on === m.id || h ? CR : OR); mid(x + w / 2, 257, short(className(m), w - 6), DIM);
    if (m.points > 0 || m.raise > 0) { rect(x + 53, 243, 1, 5, GOLD); rect(x + 51, 245, 5, 1, GOLD); }
    button(x, 232, w, 35, () => { SFX.tick(); (o.pick || (q => G.character(q.id)))(m); }, { member: m.id });
  }
  const over = !o.quiet && S.party.find(m => m.id === ui.tip?.member);
  if (over) {
    const a = `${over.name}: ${whoIs(over)}`, b = `${CLASSES[over.cls].role}. ${touch ? 'Tap' : 'Click'} ${o.pick && !o.opens ? 'to choose' : 'to see everything'}.`, w = Math.max(tw(a), tw(b)) + 14, x = 5 + S.party.indexOf(over) * 63;
    panel(x, 202, w, 26, '#a88654'); text(x + 7, 206, a, OR); text(x + 7, 216, b);
  }
  icon('gold', 262, 235); text(279, 238, S.gold); icon('potion', 262, 251); text(279, 254, S.potions);
  const p = S.party.reduce((n, m) => n + (m.points || 0) + (m.raise || 0), 0);
  if (p && !o.button && Math.floor(ui.now / 350) % 2) rect(315, 231, 72, 25, GOLD);
  const B = o.button || { n: 'Talents', f: () => { SFX.tick(); G.party(true); } };
  wideButton(316, 232, 70, B.n, B.f);
  mid(351, 258, p ? `${p} point${p > 1 ? 's' : ''}` : 'No points', p ? GOLD : DIM);
  const N = [S.next?.blessed && 'Bless next fight', S.next?.casts && 'Spells +1 next', S.next?.dread && 'A harder fight', S.stage !== 'fight' && shortOf(S).length && `Low on ${stockOf(shortOf(S)[0]).ammo}`, S.stage !== 'fight' && wearyOf(S).length && (magesOf(S).length ? 'Spells used up' : 'Prayers used up')].filter(Boolean).slice(-3);
  N.forEach((n, i) => text(393, 234 + i * 11, n, n[0] === 'A' ? '#ff9a7a' : '#ffe9a0'));
}

// ---------- the conversation itself

let shown = '', since = 0, full = 0;
/** When each word of these lines is heard, in milliseconds, at the pace of somebody speaking. `end` is when the last one is over. */
export function speech(lines) {
  let t = 0;
  const L = lines.map(l => l.split(/(?<= )/).map(w => {
    const at = t; t += (w.trim().length + 1) * 60 + (/[.?!]["')]*\s*$/.test(w) ? 350 : /[,;:]["')]*\s*$/.test(w) ? 150 : 0); return [w, at];
  }));
  return { L, end: t };
}
/** Milliseconds between one answer and the next, when they follow spoken words. */
const NEXT = 400;
const BOX = { x: 118, y: 24, w: 346, h: 108 };
/** One conversation or event. `talk` is its data from story.js; where the party has got to is in the saved game.
 *  `behind` draws the place where it happens, and returns false if there is none. The box is then only as high as its words need, so that the place can be seen. */
export function drawTalk(G, talk, behind = () => false) {
  if (rolling && !isRolling(G)) rolling = null;
  if (rolling) { drawRolling(G, q => drawTalk(q, talk, behind)); return; }
  const S = G.S, placed = behind(); if (placed) { rect(0, 0, W, 227, '#0a080e', .12); rect(0, 0, W, 20, '#0a080e', .72); } else wash();
  if (S.talk?.id !== talk.id || !S.talk.node) openTalk(S, talk);
  const T = S.talk, node = talk.nodes[T.node], said = T.said !== null, words = said ? T.said || 'So it is settled.' : textOf(node, S),
    key = [talk.id, T.node, said].join();
  if (shown !== key) { shown = key; since = ui.now; }
  mid(W / 2, 8, talk.n, GOLD);
  if (hasScene(talk.id)) scenery(talk.id, 24, 26); else portrait(talk.who, 24, 26, 2);
  const face = faceOf(talk.who), who = said && S.party.find(m => m.id === T.who);
  if (face && talk.role) { if (placed) rect(64 - (tw(talk.role) >> 1) - 4, 126, tw(talk.role) + 8, 11, '#0a080e', .8); mid(64, 128, talk.role, DIM); }
  const L = wrap(words, BOX.w - 24).slice(0, 8), gains = Math.min(said ? 3 : 1, T.gains.length),
    top = placed ? BOX.y + BOX.h - Math.min(BOX.h, Math.max(40, L.length * 11 + 18 + gains * 11)) : BOX.y;
  panel(BOX.x, top, BOX.w, BOX.y + BOX.h - top, said ? T.ok ? '#6a9a58' : '#a04848' : '#5c4a6a', '#17121f');
  const heard = speech(L), age = opt.spoken ? ui.now - since : Infinity, done = age >= heard.end,
    O = said ? [] : optionsOf(node, S), col = said ? T.ok ? '#d8f0c8' : '#ffc0b0' : CR;
  full = opt.spoken ? heard.end + Math.max(0, O.length - 1) * NEXT : 0;
  heard.L.forEach((l, i) => { const s = l.filter(q => q[1] <= age).map(q => q[0]).join(''); if (s) text(BOX.x + 12, top + 10 + i * 11, s, col); });
  // A click anywhere shows the rest. The answers that are there already lie over it.
  if (age < full) button(0, 0, W, 227, () => { since = -1e9; });
  if (!done) { drawParty(G); return; }
  if (said) {
    T.gains.slice(0, 3).forEach((s, i) => text(BOX.x + 12, BOX.y + 94 - (Math.min(3, T.gains.length) - 1 - i) * 11, s, s.includes('-') ||
      /harder/.test(s) ? '#ff9a7a' : '#ffe9a0'));
    if (who && T.ok !== undefined) stand(figure(who), W / 2 - 86, 176, 1);
    if (T.roll) drawResult(T.roll, 182);
    wideButton(W / 2 - 60, 152, 120, keyed('Go on'), () => { SFX.tick(); leave(G, goOn); });
  } else {
    if (T.gains.length) mid(BOX.x + BOX.w / 2, BOX.y + 95, T.gains.join(', '), '#ffe9a0');
    O.forEach((o, i) => {
      if (age < heard.end + i * NEXT) return;
      const y = 138 + i * 22, no = o.why, on = o.live && inBox({ x: 24, y, w: 440, h: 20 }), N = o.o.need || {}, act = (N.cls || o.o.check) && o.live;
      panel(24, y, 440, 20, on ? GOLD : no ? '#4a4050' : '#a88654', no ? '#1c1826' : on ? '#4a281e' : '#2a2030');
      text(34, y + 7, touch ? '' : i + 1, no ? '#5a5066' : OR); if (act) bust(o.who, 44, y + 2, 16);
      text(act ? 68 : 48, y + 7, o.n, no || o.asked ? DIM : CR);
      // Whoever would act is shown, and what is checked. How likely it is to go well is never told. A price is, because it is paid in any case.
      const note = no || [N.gold && `Costs ${N.gold} gold`, N.potion && `Takes ${N.potion > 1 ? N.potion + ' potions' : 'a potion'}`, o.o.check && `${ABILITY_NAME[o.o.check]} check`,
        o.asked && 'Asked before'].filter(Boolean).join(', ');
      right(456, y + 7, note, no ? '#c07868' : DIM);
      button(24, y, 440, 20, () => { if (no) { SFX.no(); return; } pickAnswer(G, o); });
    });
    if (!O.length) wideButton(W / 2 - 60, 152, 120, keyed('Go on'), () => leave(G, goOn));
  }
  drawParty(G);
}
function pickAnswer(G, o) {
  const before = beforeRoll(G, o.o.p !== undefined); leave(G, S => answer(S, o)); showRoll(G, before);
}
/** The sound of how it went. */
function sayHow(G) { const T = G.S?.talk; if (T && T.said !== null) (T.ok ? SFX.heal : SFX.die)(); else SFX.tick(); }

/** The die that is on its way. By then the answer has been settled and saved, so until it lies still the game is drawn as it was before: otherwise
 *  the gold and the hit points at the bottom would give the end away. */
let rolling = null;
export const isRolling = G => !!rolling && G.S?.talk?.roll === rolling.roll;
/** The game as it is now, if a die is going to be shown, for `showRoll` to draw behind it. */
export const beforeRoll = (G, rolls = true) => opt.dice && rolls ? JSON.parse(JSON.stringify(G.S)) : null;
/** After something has been settled: starts the die if there is one, or says at once how it went. */
export function showRoll(G, before) {
  const T = G.S?.talk; if (before && T?.roll) { rolling = { roll: T.roll, before, from: ui.now, heard: 0 }; SFX.tick(); return; }
  sayHow(G);
}
export function endRoll(G) { rolling = null; sayHow(G); }
/** `draw` draws the screen that the die is rolled on, for the game it is given. */
export function drawRolling(G, draw) {
  const { roll, before, from } = rolling, t = ui.now - from, R = rolling, was = Object.create(G, { S: { value: before } }), T = G.S.talk, m = before.party.find(q => q.id === T.who);
  if (t >= lasts(roll)) { endRoll(G); draw(G); return; }
  while (R.heard < KNOCKS.length && t >= KNOCKS[R.heard]) SFX.knock(1 - R.heard++ * .2);
  if (R.heard === KNOCKS.length && t >= TUMBLE) { R.heard++; if (roll.n === 20) SFX.bell(); else SFX.knock(.5); }
  rolling = null; draw(was); rolling = R;
  ui.hot = []; drawRoll(roll, m.name, t, (x, y) => { const F = figure(m); enlarged(F, Math.round(x - F.width), y - F.height * 2 + 2, 2); });
  button(0, 0, W, H, () => endRoll(G));
}
/** Does something that may end the conversation, and then goes back to where the party was. */
function leave(G, fn) {
  G.act(S => fn(S));
  if (!G.S.talk) G.go(G.S.depth ? 'walk' : 'town');
}
/** The number keys choose an answer, and F or Enter goes on. Returns true if the key was used. */
export function talkKey(G, talk, e) {
  const S = G.S, T = S.talk; if (!T) return false;
  const go = uses(e); if (go && e.repeat) return true;
  if (isRolling(G)) { if (!go && !(+e.key > 0) && e.key !== ' ') return false; if (!e.repeat) endRoll(G); return true; }
  if (go && ui.now - since < full) { since = -1e9; return true; }
  if (T.said !== null) { if (go) leave(G, goOn); return go; }
  const O = optionsOf(talk.nodes[T.node], S), o = O[+e.key - 1] || (go && O.length === 1 ? O[0] : null);
  if (!o) return false;
  if (!o.live) SFX.no(); else pickAnswer(G, o);
  return true;
}

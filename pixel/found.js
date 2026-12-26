// Two screens that open over the halls: what the thief has found, and a lock that is worked by hand.
import * as Thief from './thief.js';
import { TOP, feltIn, nextGuess } from './locks.js';
import { drawResult } from './die.js';
import { figure, drawParty, isRolling, beforeRoll, showRoll, endRoll, drawRolling } from './talk.js';
import { W, CR, DIM, GOLD, OR, GREEN, RED, rect, text, mid, right, wrap, panel, icon, enlarged, ui, inBox, button, wideButton, big, wash, touch, uses, keyed } from './draw.js';
import { SFX } from './sound.js';

const by = (key, s) => touch ? s : `${key}   ${s}`;
const top = (G, s, sub) => { mid(W / 2, 10, s, GOLD); if (sub) mid(W / 2, 22, sub, DIM); text(8, 6, 'Menu', inBox({ x: 4, y: 4, w: 40, h: 14 }) ? GOLD : '#7a6c80'); button(4, 2, 40, 16, () => G.menu()); };
/** Somebody of the party, twice their size, with their feet on the point. */
const stands = (m, x, y) => { const F = figure(m); enlarged(F, Math.round(x - F.width), y - F.height * 2 + 2, 2); };
/** The words of an outcome in a frame, and the way back to the halls. */
function outcome(G, y, h) {
  const T = G.S.talk; panel(70, y, 340, h, T.ok ? '#6a9a58' : '#a04848', '#17121f'); const L = wrap(T.said, 316).slice(0, 5);
  L.forEach((l, i) => text(82, y + (h - L.length * 11) / 2 + 2 + i * 11, l, T.ok ? '#d8f0c8' : '#ffc0b0')); wideButton(W / 2 - 60, 200, 120, keyed('Go on'), () => close(G), true, 22);
}
function close(G) { SFX.tick(); G.act(Thief.leaveIt); G.halls(); }

// ---------- what was found
/** A stretch of hall as seen from low down: a wall of stone, a floor of flags. */
function hall(x, y, w, h, floor) {
  panel(x - 2, y - 2, w + 4, h + 4, '#5c4a46'); rect(x, y, w, h, '#4a4456');
  for (let j = 0; j * 11 < h - floor; j++) for (let i = -1; i * 24 < w; i++) { const a = Math.max(0, i * 24 + (j % 2) * 12), b = Math.min(w, i * 24 + (j % 2) * 12 + 23); if (b > a) rect(x + a, y + j * 11, b - a, Math.min(10, h - floor - j * 11), (i * 7 + j * 5) % 3 ? '#5c566a' : '#544e62'); }
  rect(x, y + h - floor, w, floor, '#383242'); for (let j = 0; j < 3; j++) rect(x, y + h - floor + [0, 6, 16][j], w, 1, '#262030');
  for (let i = 0; i < 9; i++) for (let k = 0; k < floor; k++) rect(x + Math.max(0, Math.min(w - 1, w / 2 + (i - 4) * (26 + k * .7))), y + h - floor + k, 1, 1, '#262030');
}
export function drawFound(G) {
  if (isRolling(G)) { drawRolling(G, drawFound); return; }
  const S = G.S, T = S.talk, m = S.party.find(q => q.id === T.who) || Thief.thiefOf(S) || S.party[0], x = 178, y = 42, w = 200, h = 84; wash(); top(G, 'A trap');
  hall(x, y, w, h, 28); stands(m, 128, 124);
  const slack = T.said && T.ok; for (let i = 0; i < w; i++) { const k = i / w, glint = !T.said && Math.abs(k - ui.now / 1400 % 1.6) < .04; if (!T.said || T.ok || i < 60 || i > 120) rect(x + i, y + h - 13 + (slack ? Math.round(Math.sin(k * Math.PI) * 9) : 0), 1, 1, glint ? '#ffffff' : '#ffd890'); }
  for (const i of [0, w - 5]) { rect(x + i, y + h - 18, 5, 9, '#2a2430'); rect(x + i + 1, y + h - 15, 3, 3, '#a8a0a8'); }
  if (T.said) { outcome(G, 134, 40); if (T.roll) drawResult(T.roll, 178); drawParty(G); return; }
  mid(W / 2, 142, T.who ? `${m.name} holds up a hand, and everybody stops.` : 'The wire is where it was.', OR);
  mid(W / 2, 156, 'A thin wire runs from wall to wall, a hand above the floor.'); mid(W / 2, 170, `It can be disarmed, or left where it is and jumped${touch ? '' : ' with Space'}.`, DIM);
  wideButton(W / 2 - 132, 194, 128, keyed('Disarm it'), () => disarm(G)); wideButton(W / 2 + 4, 194, 128, by('Esc', 'Leave it'), () => close(G)); drawParty(G);
}
function disarm(G) { const before = beforeRoll(G); if (G.act(Thief.disarm) !== false) showRoll(G, before); }

// ---------- a lock
/** What the dials show. It belongs to one lock, and starts again from what is known whenever another is opened or a try has been made. */
let dials = { key: '', at: 0, set: [] };
function dialsOf(G) { const t = Thief.subject(G.S), key = [G.S.seed, G.S.depth, t.id, t.lock.log.length].join('/'); if (dials.key !== key) { const set = nextGuess(t.lock), F = feltIn(t.lock); dials = { key, set, at: Math.max(0, F.findIndex(q => !q.right)) }; } return dials; }
const canPick = S => { const t = Thief.subject(S); return !S.talk.said && !t.used && t.lock.left > 0 && !!Thief.thiefOf(S); };
function turn(G, i, d) { const D = dialsOf(G); D.at = i; D.set[i] = (D.set[i] - 1 + d + TOP) % TOP + 1; SFX.tick(); }
function tryIt(G) {
  if (!canPick(G.S)) return; const set = [...dialsOf(G).set]; if (G.act(S => Thief.pick(S, set)) === false) return;
  const t = Thief.subject(G.S); if (t.used) SFX.heal(); else if (!t.lock.left) SFX.die(); else SFX.knock(.7);
}
function forceIt(G) { if (!G.S.talk.said && G.act(Thief.force) !== false) SFX.crash(); }

export function drawLock(G) {
  const S = G.S, T = S.talk, t = Thief.subject(S), K = t.lock, m = Thief.thiefOf(S), n = K.code.length, F = feltIn(K), D = dialsOf(G), live = canPick(S), x0 = 142 - n * 20; wash();
  top(G, 'A locked chest', T.said ? '' : !m ? 'Nobody in the party knows how to pick a lock.' : K.left ? `${m.name} works on the lock. ${K.left} ${K.left > 1 ? 'tries' : 'try'} left before it jams.` : 'The lock has jammed.');
  if (T.said) { icon('vault', W / 2 - 26, 52, 4); outcome(G, 124, 62); drawParty(G); return; }
  for (let i = 0; i < n; i++) {
    const x = x0 + i * 40, on = live && D.at === i, known = F[i].right === D.set[i], bad = F[i].wrong.includes(D.set[i]);
    if (live) for (const [d, y] of [[1, 38], [-1, 98]]) { const b = { x, y, w: 36, h: 14 }, h = inBox(b); panel(x, y, 36, 14, h ? GOLD : '#a88654', h ? '#7a3040' : '#2a2030'); for (let q = 0; q < 5; q++) rect(x + 18 - q, y + (d > 0 ? 5 + q : 9 - q), q * 2 + 1, 1, CR); button(x, y, 36, 14, () => turn(G, i, d)); }
    panel(x, 54, 36, 42, on ? '#ffffff' : known ? GREEN : bad ? RED : '#5c4a46', known ? '#1c3020' : '#221c2e'); rect(x + 4, 58, 28, 4, '#0a080e', .5); rect(x + 4, 88, 28, 4, '#0a080e', .5);
    big(x + 19, 65, String(m ? D.set[i] : '?'), known ? '#8af08a' : bad ? '#ff7a6a' : '#f0e6d0', 3); if (live) button(x, 54, 36, 42, () => { D.at = i; SFX.tick(); });
    // Which numbers are still possible on this tumbler.
    if (m) for (let q = 1; q <= TOP; q++) { const X = x + (q - 1) * 6 + 1, no = F[i].wrong.includes(q) || (F[i].right && F[i].right !== q); text(X, 117, q, F[i].right === q ? GREEN : no ? '#5a4650' : CR); if (no) rect(X - 1, 120, 6, 1, RED); }
  }
  panel(286, 36, 170, 120, '#5c4a46', '#15111d'); text(294, 41, 'Tries so far', OR); if (K.log.length) right(448, 41, `${K.log.length}`, DIM);
  if (!K.log.length) (m ? ['A lock opens when every number is right.', `After each try ${m.name} may feel which are right and which are wrong.`] : ['Somebody without the skill can only break it.']).flatMap(s => [...wrap(s, 154), '']).forEach((l, i) => text(294, 55 + i * 11, l, DIM));
  K.log.forEach((q, j) => q.guess.forEach((v, i) => { const X = 300 + i * 30, y = 54 + j * 11, f = q.felt[i]; text(X, y, v, f ? GREEN : f === false ? '#ff7a6a' : '#7a7084'); if (f) { rect(X + 9, y + 3, 1, 2, GREEN); rect(X + 10, y + 4, 1, 2, GREEN); rect(X + 11, y + 2, 1, 2, GREEN); rect(X + 12, y + 1, 1, 2, GREEN); } else if (f === false) for (let c = 0; c < 4; c++) { rect(X + 9 + c, y + 1 + c, 1, 1, '#ff7a6a'); rect(X + 12 - c, y + 1 + c, 1, 1, '#ff7a6a'); } else rect(X + 10, y + 3, 2, 2, '#7a7084'); }));
  const note = T.note || (live ? K.log.length ? 'Green is right, and red is wrong. Where nothing was felt, the number is grey.' : `${m.name} feels whether a number is right about ${Thief.chanceOf(m)} times in 100.` : K.left ? '' : 'It can still be broken open.');
  wrap(note, 262).slice(0, 2).forEach((l, i) => text(16, 134 + i * 11, l, T.note ? '#ffc0b0' : DIM));
  if (m && K.trap && live) mid(W / 2, 161, 'There is a needle in this lock. It strikes if the lock jams or is broken.', '#ff9a7a');
  mid(W / 2, 173, 'Breaking it open always works, but half of the gold and every potion inside is lost.', DIM);
  const L = [...(live ? [[keyed('Try these numbers'), () => tryIt(G)]] : []), [by('X', 'Break it open'), () => forceIt(G)], [by('Esc', 'Leave it'), () => close(G)]], w = 140, x1 = (W - L.length * (w + 8) + 8) / 2;
  L.forEach(([s, f], i) => wideButton(x1 + i * (w + 8), 194, w, s, f)); drawParty(G);
}

const TURN = { ArrowUp: 1, w: 1, W: 1, ArrowDown: -1, s: -1, S: -1 }, STEP = { ArrowRight: 1, d: 1, D: 1, ArrowLeft: -1, a: -1, A: -1 };
/** Keys on both screens. A key that is still held down from walking does nothing here. Returns true if the key was used. */
export function foundKey(G, e) {
  const S = G.S, lock = S.stage === 'lock', go = uses(e), esc = e.key === 'Escape', x = lock && /^x$/i.test(e.key), dial = lock && canPick(S) && (TURN[e.key] || STEP[e.key] || (+e.key >= 1 && +e.key <= TOP));
  if (isRolling(G)) { if (!go && !(+e.key > 0) && e.key !== ' ') return false; if (!e.repeat) endRoll(G); return true; }
  if (!go && !esc && !x && !dial) return false; if (e.repeat) return true;
  if (esc) close(G); else if (S.talk.said) { if (go) close(G); } else if (x) forceIt(G);
  else if (go) { if (lock) tryIt(G); else disarm(G); }
  else { const D = dialsOf(G), n = D.set.length; if (TURN[e.key]) turn(G, D.at, TURN[e.key]); else { if (!STEP[e.key]) D.set[D.at] = +e.key; D.at = (D.at + (STEP[e.key] || 1) + n) % n; SFX.tick(); } }
  return true;
}

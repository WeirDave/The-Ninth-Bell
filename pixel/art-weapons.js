// Pictures of the weapons: for the buttons, thirteen squares across, and in people's hands. Letters are colours, as in art.js.
export const WEAPON_ICON = {
  broad: '..........mmm/.........mwwm/........mwwmm/.......mwwmm./......mwwmm../.....mwwmm.../.y..mwwmm..../.yymwwmm...../..yymmm....../..lyyy......./.lLl.yy....../.yl........../.............',
  short: '............./............./.........mm../........mwm../.......mwm.../......mwm..../..y..mwm...../...ymwm....../...Yyn......./..lLYy......./.lL..Y......./.y.........../.............',
  great: '..........mmm/.........mwwm/........mwwm./.......mwwm../......mwwm.../.....mwwm..../.y..mwwm...../..ymwwm....../..Yynm......./...Yy......../..lLYy......./.lL..Y......./lL...........',
  axe: '............./......nmm..../.....nmwmL.../....nmwwmlL../....mwwmlL.../....mwmlLmm../.....mlLmwm../......Lmwwm../....lL.mmm.../...lL......../..lL........./.lL........../lL...........',
  spear: '..........www/.........mwmw/........mmwm./........nmm../.......lLn.../......lL...../.....lL....../....lL......./...lL......../..lL........./.lL........../lL.........../.............',
  halberd: '...........mw/..........mm./....nm...lm../...nmwm.lL.../...mwwmlL..../...mwwlL...../....mlLm...../....lLmm...../...lL.m....../..lL........./.lL........../lL.........../.............',
  flail: '............./.....nnnnn.../....n.....n../.lL.......n../.lL.....nmn../.lL....m.nMm./.lL....nnnnn./.lL....MnnMM./.lL....m.MMm./.lL.....mMm../.lL........../.lL........../.yY..........',
  hammer: '............./....nnm....../...nmmmn...../..nmmmmmn..../..Mnmmmmmn.../...MnmmmmM.../....MnmmM..../....lLMM...../...lL......../..lL........./.lL........../lL.........../.............',
  club: '.........LL../.......LllhL./......LllhlL./.....LllhlL../.....LhllL.../....LllhL..../....LllL...../...LllL....../..LllL......./..LlL......../.LlL........./LlL........../.L...........',
  staff: '..........yy./.........yFy./.........lyy./........lL.../.......lL..../......lL...../.....lL....../....lL......./...lL......../..lL........./.lL........../lL.........../.............',
  dirk: '............./............./............./.........mw../........mwm../.......mwm.../......mwm..../...y.mwm...../...yynm....../....yy......./...lLyy....../..lL........./.............',
  longbow: '...lll......./.w...lll...../.w......ll.../..w......l.../...w.....lL../....w....lLm./ooooooooooomm/....w....lLm./...w.....lL../..w......l.../.w......ll.../.w...lll...../...lll.......',
  crossbow: '............./..l......l.../.lw......wl../.l.w....w.l../.l..w..w..l../..l..wwm.l.../...ll.mll..../.....lmL...../.....lmL...../.....lmL...../.....lL....../....lLL....../....LL.......',
  sling: '............./..o......o.../..o......o.../..o......o.../...o....o..../...o....o..../...o....o..../....o..o...../....lnnl...../...lnmmnl..../...LnnnML..../....LLLL...../.............',
  darts: '...........m./....r.....m../...rr....m.../..rrl..lm..../....rll....../.....lr....m./.......r..m../.......rrm.../......rrl..../.....rrl..m../.......l.m.../........r..../.............',
  knives: '.......mm..../......mwm..../.....mwm...../....mwm....../...ynm....mm./...Yy....mwm./..lLY...mwm../.lL....mwm.../......ynm..../......Yy...../.....lLY...../....lL......./.............',
  knife: '............./.........mm../........mwm../.......mwm.../......mwm..../.....mwm...../....ynm....../....Yy......./...lLY......./..lL........./.lL........../............./.............',
};

/** Wood is drawn with 4 and 5, metal with 1, 2 and 3, and 6 is gold. The plus is where the hand is. */
const x = (row, n) => Array(n).fill(row);
const HELD = {
  sword: ['.1..', ...x('.12.', 7), '6666', '.+..', '.6..'],
  broad: ['.11.', ...x('.112', 6), '6666', '.+..', '.6..'],
  short: ['.1.', ...x('.12', 4), '666', '.+.'],
  great: ['.11.', ...x('.112', 9), '66666', '.+...', '.5...', '.6...'],
  axe: ['.5..', '1411', '1412', '1412', '2412', '.42.', ...x('.4..', 3), '.+..', ...x('.5..', 3)],
  spear: ['.1.', '.12', '.12', '.3.', ...x('.4.', 7), '.+.', ...x('.5.', 6)],
  halberd: ['.1..', '.1..', '2411', '2412', '.41.', ...x('.4..', 6), '.+..', ...x('.5..', 6)],
  mace: ['.22.', '2112', '2112', '.23.', ...x('.4..', 4), '.+..', '.6..'],
  flail: ['.43.', '.4.3', '.412', '.422', ...x('.4..', 3), '.+..', '.5..'],
  hammer: ['3222', '3112', '3222', ...x('.4..', 5), '.+..', '.5..'],
  club: ['.55.', '.545', '.545', '.54.', '.54.', '.4..', '.+..', '.5..'],
  staff: ['.6..', '.66.', ...x('.4..', 9), '.+..', ...x('.5..', 7)],
  dirk: ['.1.', '.12', '.12', '666', '.+.'],
  bow: ['44..', '3.4.', '3.4.', '3..4', '3..4', '3..+', '3..5', '3..5', '3.5.', '3.5.', '55..'],
  longbow: ['44..', '3.4.', '3.4.', ...x('3..4', 5), '3..+', ...x('3..5', 5), '3.5.', '3.5.', '55..'],
  crossbow: ['..1..', '3.1.3', '.323.', '..4..', '..4..', '..+..', '..5..', '..5..'],
  sling: ['.+.', '4.4', '4.4', '4.4', '4.4', '.33', '.3.'],
  darts: ['1.1.', '1.1.', '4141', '6464', '.+.6'],
  knives: ['1.1', '1.1', '2.2', '6.6', '.+.'],
};
const HANGS = ['sling'];
/** What each picture shows already, which part of it that is (from column a to b, from row c to d, only these letters), and where the hand is. `down` is for an arm that hangs. */
const HANDS = {
  brannoc: { has: 'sword', cut: [[14, 17, 1, 14, 'cwyYl']], at: [15, 12] },
  axe: { has: 'axe', cut: [[12, 17, 1, 17, 'lmwnM']], at: [14, 9] },
  vigil: { has: 'sword', cut: [[12, 16, 9, 22, 'cwy']], at: [14, 11] },
  shield: { has: 'hammer', cut: [[12, 17, 0, 9, 'nmwMl']], at: [14, 7] },
  longbow: { has: 'longbow', cut: [[12, 17, 1, 17, 'lt']], at: [15, 9] },
  blades: { has: 'sword', cut: [[13, 17, 0, 6, 'wcyY']], at: [14, 7] },
  isaude: { has: 'mace', cut: [[13, 17, 4, 13, 'nmMl']], at: [14, 9] },
  sunstaff: { has: 'staff', cut: [[12, 17, 0, 21, 'yFl']], at: [14, 9] },
  corvin: { has: 'staff', cut: [[0, 2, 15, 22, 'l']], at: [2, 14], down: 1 },
  orb: { has: '', cut: [], at: [15, 9], down: 1 },
  wren: { has: 'dirk', cut: [[13, 17, 10, 15, 'm']], at: [13, 11] },
  knives: { has: 'knives', cut: [[13, 17, 4, 8, 'wmy']], at: [13, 9] },
  rapier: { has: 'short', cut: [[13, 17, 4, 11, 'wmy']], at: [13, 10] },
};
/** Whether a picture has to be changed for a weapon. What people arrive with is how they have always been drawn. */
export const redrawn = (spr, wep, usual) => !!wep && wep !== usual && wep !== HANDS[spr].has;
/** The letters that a weapon in somebody's hand is mostly drawn with, for the colours of what the smith and the finds do to it. */
export const edgeOf = wep => ['bow', 'longbow', 'club', 'staff', 'sling'].includes(wep) ? ['4', '5'] : ['1', '2'];
/** Takes the weapon out of a picture and puts another in its hand. Changes `R`, which is rows of letters. */
export function rearm(R, spr, wep) {
  const { cut, at: [hx, hy], down } = HANDS[spr], row = y => [...R[y].padEnd(18, '.')];
  for (const [a, b, c, d, k] of cut) for (let y = c; y <= d; y++) { const L = row(y); for (let i = a; i <= b; i++) if (k.includes(L[i])) L[i] = '.'; R[y] = L.join(''); }
  const P = down && !HANGS.includes(wep) ? [...HELD[wep]].reverse() : [...HELD[wep]]; let gy = P.findIndex(r => r.includes('+'));
  // Where there is too little room above the hand, the shaft is shorter, so that a point or a blade is never cut off.
  while (gy > hy && P[gy - 1] === P[gy - 2]) { P.splice(gy - 1, 1); gy--; } const gx = P[gy].indexOf('+');
  P.forEach((r, j) => {
    const y = hy + j - gy; if (y < 0 || y >= R.length) return;
    const L = row(y); [...r].forEach((c, i) => { const X = hx + i - gx; if (c !== '.' && X >= 0 && X < 18 && L[X] === '.') L[X] = c === '+' ? 's' : c; }); R[y] = L.join('');
  });
}

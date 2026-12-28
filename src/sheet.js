// The numbers of a person by the rules of the pixel version, in the form that the fights of the 3D version work with.
// measure.js uses it to fit these numbers to the ones of `derive` in rules.js. test/sheet.test.mjs holds both versions together.
import { full } from '../pixel/sheet.js';
import { SAVES, saveOf, needOf, diceOf } from '../pixel/rules.js';
import { armed, armsOf } from '../pixel/weapons.js';

/** The order of the saving throws is that of `SV` in rules.js: death, wands, stone, blasts and spells. */
const KINDS = Object.keys(SAVES);
/** Metres that somebody of speed 1 walks in a second, and the seconds of a round. combat.js has both as well, and cannot be read from here. */
export const WALK = 4.7,
  ROUND = 1.7;

/** One weapon in somebody's hands. `hit` and `dmg` are everything that is added to the rolls. The dice are the same against large enemies. */
function inHand(u, F, k) {
  const W = armed(k),
    [n, s, dmg] = diceOf(u, k),
    again = W.throws && diceOf(u, k, null, true);
  return {
    k,
    n: W.n,
    d: `${n}d${s}`,
    hit: F.hit + (W.hit || 0),
    dmg,
    range: W.range || 0,
    reach: W.range ? 0 : W.reach || 1,
    wait: W.cd || 1,
    ...(again && { again: { d: `${again[0]}d${again[1]}`, dmg: again[2] } }),
  };
}
/**
 * Everything a fight needs to know about `m`, a person as the pixel version saves one. Lengths are in squares, which are as long as a square of the floor here.
 * `thac0`, `ac` and `saves` are meant for `attackRoll` and `save` in rules.js. `main` is the weapon somebody leads with, and `side` the one for near or far, or null.
 * `mind` is what a cantrip adds instead of the weapon's `hit` and `dmg`.
 */
export function sheet(m) {
  const F = full(m),
    arms = armsOf(m.cls, m.wep),
    u = { cls: m.cls, arms, plus: F.dmg, arc: F.arc };
  const other = arms.near === arms.lead ? arms.far : arms.near;
  return {
    ab: m.ab,
    lv: m.level,
    maxhp: F.max,
    ac: F.ac,
    thac0: F.thac0,
    saves: KINDS.map(k => needOf(saveOf(F.sv, m.cls, k))),
    main: inHand(u, F, arms.lead),
    side: other ? inHand(u, F, other) : null,
    mind: { hit: F.arc ? F.arc.hit : F.hit, dmg: F.arc ? F.arc.plus : F.dmg },
    pow: F.pow,
    heal: F.heal,
    squares: F.mv,
    speed: F.mv / (WALK * ROUND),
  };
}

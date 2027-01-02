// What somebody can cast or use between two rests, as a row of pictures with the number that is left. The page about a person and the inn show it.
import { ABIL, SPELLBOOK, PRAYERBOOK, about, explain } from './rules.js';
import { full, castsLeft } from './saga.js';
import { armsOf } from './weapons.js';
import { isA } from './classes.js';
import { cell } from './doll.js';
import { ui, button, right } from './draw.js';

export const SIZE = 18;
/** Spells first, then prayers, the cantrip and everything else, as { k, n, left }. A cantrip has no numbers. `casts` is what the next fight adds to every spell, and `uses` what is left during a fight. */
export function knownOf(m, { casts = 0, uses = null } = {}) {
  const can = isA(m, 'mage') ? [{ k: m.cantrip || 'ember' }] : [],
    rank = ({ k }) => [SPELLBOOK.includes(k), PRAYERBOOK.includes(k) || k === 'turn', !!ABIL[k].can, true].indexOf(true);
  return [...castsLeft(m).map(q => ({ ...q, left: uses?.[q.k] ?? q.left + (ABIL[q.k].sp && !uses ? casts : 0) })), ...can].sort(
    (a, b) => rank(a) - rank(b),
  );
}
/** Whether it belongs among the prayers: what a cleric or a paladin asks for, also where a talent or the class gives it. */
export const isPrayer = k => !!ABIL[k].pr || ['turn', 'lay', 'miracle', 'light'].includes(k);
/** Name, kind and words for one of them. */
export function aboutKnown(m, { k, left }) {
  const A = ABIL[k],
    F = full(m),
    u = { name: m.name, cls: m.cls, arms: armsOf(m.cls, m.wep), tal: m.talents, lv: m.level, plus: F.dmg, arc: F.arc },
    [kind, word] = A.can ? ['Cantrip'] : A.sp ? ['Spell', 'cast'] : isPrayer(k) ? ['Prayer', 'use'] : ['Skill', 'use'];
  return {
    n: A.n,
    d: A.sp || A.pr || A.can || k === 'turn' ? explain(u, k) : about(u, k),
    note: `${kind}: ${A.can ? 'unlimited' : left ? `${left} ${word}${left > 1 ? 's' : ''} left` : 'used up until the next rest'}`,
  };
}
/** Draws them side by side, closer together if there are many. Returns the one that is pointed at. */
export function drawKnown(L, x, y, w) {
  const step = Math.min(SIZE + 2, Math.floor((w - SIZE) / Math.max(1, L.length - 1)));
  L.forEach(({ k, left }, i) => {
    const X = x + i * step;
    cell(X, y, SIZE, k, { hot: ui.tip?.known === k, no: left === 0 });
    if (left !== undefined) right(X + SIZE - 1, y + SIZE - 9, left, '#ffffff');
    button(X, y, Math.min(step, SIZE), SIZE, null, { known: k });
  });
  return L.find(q => q.k === ui.tip?.known);
}

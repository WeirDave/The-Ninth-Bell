// Four people with fixed numbers for the tests of single rules, so that those do not depend on how a character is made. Nobody meets them in the game.
import { Fight as Real, ABIL, DEFAULT_SPELLS, castsOf } from '../pixel/rules.js';
import { TALENTS, TREE } from '../pixel/talents.js';

const FOUR = {
  corvin: { name: 'Corvin', hp: 20, ac: 6, thac0: 18, mv: 5, sv: 50, bar: ['ember'] },
  brannoc: { name: 'Brannoc', hp: 44, ac: 2, thac0: 16, mv: 5, sv: 55, bar: ['sword', 'bash', 'challenge'] },
  wren: { name: 'Wren', hp: 27, ac: 5, thac0: 16, mv: 6, sv: 55, bar: ['bow', 'dagger', 'hide'] },
  isaude: { name: 'Isaude', hp: 31, ac: 4, thac0: 17, mv: 5, sv: 60, bar: ['mace', 'cure', 'bless', 'turn'] },
};
/** The class whose talents each of them learns. */
export const CLASS = { corvin: 'mage', brannoc: 'fighter', wren: 'thief', isaude: 'cleric' };
/** Which of them can learn a talent. */
export const whose = id => Object.keys(CLASS).find(k => TREE[CLASS[k]].some(r => r.includes(id)));

/** A fight like any other, into which these four go if it is given no party. `spells` are those of Corvin, and `talents` what all of them have learned. */
export class Fight extends Real {
  enter(o) {
    if (o.party) {
      super.enter(o);
      return;
    }
    const { spells = DEFAULT_SPELLS, talents = [] } = o;
    this.home.slice(0, 4).forEach(([x, y], i) => {
      const kind = Object.keys(FOUR)[i],
        H = FOUR[kind],
        tal = talents.filter(t => whose(t) === kind),
        T = tal.map(t => TALENTS[t]),
        max = H.hp + T.reduce((n, t) => n + (t.hp || 0), 0),
        bar = [...H.bar, ...(kind === 'corvin' ? new Set(spells) : []), ...T.map(t => t.ab).filter(Boolean), 'potion', 'ready', 'defend'],
        uses = {};
      for (const a of bar)
        if (ABIL[a].uses) uses[a] = (ABIL[a].sp ? castsOf(spells, a) : ABIL[a].uses) + T.reduce((n, t) => n + (t.more?.[a] || 0), 0);
      const none = { hit: 0, plus: 0, pow: 0, blessed: 0, fire: 0, triple: 0, regen: 0 };
      this.fresh(this.put(kind, 'hero', x, y, { ...H, ...none, hp: max, max, tal, bar, uses, cd: {} }));
    });
  }
}

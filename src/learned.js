// Lore: what the members of the party can tell about a magical item just by looking at it.
import { partsOf } from '../pixel/classes.js';
import { displayName } from './items.js';

const EACH = { mage: 3, thief: 3 },
  wits = x => (x >= 18 ? 10 : x === 17 ? 5 : x >= 15 ? 3 : 0);
/** Mages and thieves learn the most with each level. Intelligence and Wisdom of 15 or more add to it. */
export const loreOf = a => a.st.lv * Math.max(...partsOf(a.ch.cls).map(c => EACH[c] || 1)) + wits(a.st.ab.int) + wits(a.st.ab.wis);
/** The lore that it takes to recognise something. Items with names of their own go by their value. */
export const loreFor = i =>
  i.key
    ? Math.min(40, 15 + Math.floor(i.value / 300))
    : Math.max(
        8,
        (i.plus || (i.base === 'robe' ? (i.props?.ac || 1) - 1 : 0)) * 10 +
          (i.base !== 'robe' && Object.keys(i.props || {}).length ? 5 : 0),
      );

/** Mixed into Game. */
export const Learned = {
  /** Whoever in the party knows the most. */
  scholar() {
    return this.party.filter(p => !p.dead).sort((a, b) => loreOf(b) - loreOf(a))[0];
  },
  /** Identifies something if anybody knows what it is. */
  appraise(i) {
    const a = this.scholar();
    if (i.known || !a || loreOf(a) < loreFor(i)) return null;
    i.known = true;
    this.log(`${a.name} recognises it: ${displayName(i)}`, 'good');
    return a;
  },
  /** Looks again at everything the party owns, after somebody has learned more or joined. */
  ponder() {
    let n = 0;
    for (const i of this.owned()) if (!i.known && this.appraise(i)) n++;
    if (n) this.refreshAll();
    return n;
  },
};

// The rules that extras.js offers, without anything that draws, because saga.js, market.js and past.js ask for them as well.
export const RULES = {
  camp: { n: 'No camping gear', pic: 'camp', short: 'no camping gear', d: 'Pell has none to sell. The only rest is a night at the inn.' },
  potion: {
    n: 'No potions for sale',
    pic: 'potion',
    short: 'no potions for sale',
    d: 'Pell has none to sell. Those that are found below still work.',
  },
  deep: {
    n: 'The dead are stronger',
    pic: 'fight',
    short: 'stronger dead',
    d: 'All enemies are as strong as they would be one level further down.',
  },
};
/** Those of a list that there are, each once and in the order above. */
export const rulesIn = L => Object.keys(RULES).filter(k => Array.isArray(L) && L.includes(k));
export const ruled = (S, k) => !!S.extra?.includes(k);

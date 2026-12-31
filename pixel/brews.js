// The potions that Pell sells besides the one that heals. The party carries them together, and drinks them in a fight. No drawing.
// `price` is what the 3D version asks, in the measure of this one, `there` is their name in that version, and `from` is the level that the party
// has to have reached before Pell has any. `gives` is the mark that a potion leaves on whoever drinks it, until the fight is over.
const drink = o => ({ brew: 1, range: 1.5, t: 'friend', ...o });
export const BREWS = {
  xheal: drink({
    n: 'Potion of Strong Healing',
    brief: 'Strong Healing',
    t: 'ally',
    price: 75,
    there: 'xheal',
    heals: [6, 4, 6],
    d: 'Heal yourself or someone beside you for 6d4+6. It gets the fallen up.',
    says: 'Heals 12 to 30 hit points, and gets the fallen up. It also works on a neighbour.',
  }),
  giant: drink({
    n: 'Potion of Great Strength',
    brief: 'Great Strength',
    price: 90,
    there: 'giant',
    gives: 'mighty',
    d: 'Until the end of the fight, blows from close by hit 10% more often and do 5 more damage.',
    says: 'Until the end of a fight, blows from close by hit 10% more often and do 5 more damage.',
  }),
  speed: drink({
    n: 'Potion of Speed',
    price: 85,
    there: 'speed',
    gives: 'quick',
    d: 'Whoever drinks it can move and act twice in this round, and in the next two.',
    says: 'In a fight, whoever drinks it can move and act twice for three rounds.',
  }),
  invis: drink({
    n: 'Potion of Invisibility',
    brief: 'Invisibility',
    price: 65,
    there: 'invis',
    from: 2,
    gives: 'hidden',
    d: 'Enemies cannot see whoever drinks it until they attack, cast something or use anything.',
    says: 'In a fight, enemies cannot see whoever drinks it until they attack, cast something or use anything.',
  }),
  antidote: drink({
    n: 'Antidote',
    price: 30,
    there: 'antidote',
    gives: 'proof',
    d: 'Ends paralysis and slowness. Until the end of the fight no touch can cause them again.',
    says: 'Ends paralysis and slowness in a fight, and no touch can cause them again until it is over.',
  }),
  fireward: drink({
    n: 'Potion of Fire Resistance',
    brief: 'Fire Resistance',
    price: 50,
    there: 'fire',
    gives: 'cooled',
    d: 'Fire does only half its damage until the end of the fight.',
    says: 'Fire does only half its damage to whoever drinks it, until the end of a fight.',
  }),
};
const whole = n => (Number.isFinite(n) && n > 0 ? Math.min(1e6, Math.floor(n)) : 0);
/** The potions out of something that may come from anywhere, as { kind: how many }, without those that there are none of. */
export const brewsIn = q =>
  Object.fromEntries(
    Object.keys(BREWS)
      .map(k => [k, q && typeof q === 'object' && Object.hasOwn(q, k) ? whole(q[k]) : 0])
      .filter(([, n]) => n),
  );

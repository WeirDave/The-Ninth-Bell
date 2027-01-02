// What each person carries besides gear: potions, flasks and camping gear, as { kind: how many } in `m.goods`. No drawing.
// `S.potions`, `S.brews` and `S.camps` are only the sums of the whole party. Everything that changes a bag goes through here, so that they always agree.
import { BREWS } from './brews.js';
import { leaderOf } from './classes.js';

/** Every kind, in the order in which they lie in a bag. */
export const GOODS = ['potion', ...Object.keys(BREWS), 'camp'];
/** What can be used in a fight. */
export const BOTTLES = GOODS.filter(k => k !== 'camp');
const whole = n => (Number.isFinite(n) && n > 0 ? Math.min(1e6, Math.floor(n)) : 0);
/** The goods out of something that may come from anywhere, without the kinds that there are none of. */
export const goodsIn = (q, kinds = GOODS) =>
  Object.fromEntries(kinds.map(k => [k, q && typeof q === 'object' && Object.hasOwn(q, k) ? whole(q[k]) : 0]).filter(([, n]) => n));
/** How many of a kind somebody has. */
export const has = (m, k) => m?.goods?.[k] || 0;
/** Puts `n` of a kind into somebody's bag, or takes them out of it. Nobody with an empty one keeps anything about it. */
export function put(m, k, n = 1) {
  const G = { ...m.goods, [k]: has(m, k) + n };
  if (G[k] <= 0) delete G[k];
  if (Object.keys(G).length) m.goods = G;
  else delete m.goods;
}
const sumOf = (L, k) => L.reduce((n, m) => n + has(m, k), 0);
/** Every kind of bottle that these people have together. */
export const allOf = L => goodsIn(Object.fromEntries(BOTTLES.map(k => [k, sumOf(L, k)])));
/** Counts what the party has. */
export function tally(S) {
  const { potion = 0, ...brews } = allOf(S.party);
  S.potions = potion;
  S.camps = sumOf(S.party, 'camp');
  if (Object.keys(brews).length) S.brews = brews;
  else delete S.brews;
}
/** The other way round: makes the bags agree with the sums, for a party from an older game or from the 3D version, which knows only those. What is too much goes to the leader, and what is missing is taken from whoever has the most of it. */
export function share(S) {
  const sums = goodsIn({ ...S.brews, potion: S.potions, camp: S.camps });
  for (const m of S.party) if (m.goods) put(Object.assign(m, { goods: goodsIn(m.goods) }), 'potion', 0);
  for (const k of GOODS) {
    let n = (sums[k] || 0) - sumOf(S.party, k);
    if (n > 0) put(leaderOf(S.party), k, n);
    while (n < 0) {
      const m = S.party.reduce((a, b) => (has(b, k) > has(a, k) ? b : a)),
        q = Math.min(-n, has(m, k));
      put(m, k, -q);
      n += q;
    }
  }
}
/** Gives the party `n` of a kind, into the bag of `m`. */
export function gain(S, k, n = 1, m = leaderOf(S.party)) {
  share(S);
  put(m, k, n);
  tally(S);
}
/** Takes one of a kind from `m`, or else from whoever has the most. Returns whose it was, or null. */
export function spend(S, k, m = null) {
  share(S);
  const o = has(m, k) ? m : S.party.reduce((a, b) => (has(b, k) > has(a, k) ? b : a));
  if (!has(o, k)) return null;
  put(o, k, -1);
  tally(S);
  return o;
}
/** Who picks up what is found: somebody living, whoever has the fewest bottles so far. */
export const finder = S =>
  S.party.filter(m => m.hp > 0).reduce((a, b) => (a && BOTTLES.reduce((n, k) => n + has(b, k) - has(a, k), 0) >= 0 ? a : b), null) ||
  leaderOf(S.party);

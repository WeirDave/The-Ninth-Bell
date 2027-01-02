// What somebody could do in their turn, and why: the suggestion for whoever is new to such fights. Nothing here draws, rolls or changes the fight.
//
// Every possible turn is a square to act from, an action and a target. It gets points for each thing that speaks for it or against it, and each of
// these carries its own sentence. The turn with the most points is suggested, and the sentences with the most points are its reasons. A reason can
// therefore never say something that was not counted. A point is worth about one hit point of the party.
//
// suggest(F, u) returns null if it is not the turn of `u`, and otherwise
//   walk    [x, y], the square to walk to first, or null to stay
//   ab      the key of the action in ABIL, 'seal', 'wick' and 'kick' among them, or null
//   at      [x, y], the square that Fight.use takes after the walk, or null without an action. For an action on oneself it is the square of the walk
//   what    one sentence that says all of this
//   why     one or two sentences: the weightiest one about the action itself, and then the weightiest of all the others
//   chance  the chance in a hundred to hit, or that the enemy does not resist, for an action on one enemy, and else null
//   end     true if nothing is left that helps, so that the turn can end. `walk` and `ab` are null then
// Some actions take no time, such as Hide, and somebody can slip on the way. So after each suggestion that was followed the next has to be asked for,
// until `end` is true or somebody else has the turn.
//
// planOf(F, u, s) turns a suggestion into what `consider` in view.js returns, for the picture and for `commit`. follow(F, u, s) carries it out.
import { ABIL, GW, GH, POTION_HEALS, basicOf, boltsOf, cureOf, diceOf, harmOf, nameOf, rangeOf, reachOf } from './rules.js';
import { armed } from './weapons.js';
import { strikes } from './threat.js';
import { has } from './goods.js';
import { FOES } from './foes.js';

const { abs, hypot, max, min, round } = Math;
const cheb = (a, b) => max(abs(a.x - b.x), abs(a.y - b.y)),
  far = (a, b) => hypot(a.x - b.x, a.y - b.y),
  sum = (L, f) => L.reduce((n, q) => n + f(q), 0),
  points = n => `${n} hit point${n === 1 ? '' : 's'}`,
  the = t => (t.boss || t.like || t.kind === 'marrow' ? t.name : `the ${t.name}`),
  cap = s => s[0].toUpperCase() + s.slice(1);
const AROUND = [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => [a, b]));
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'],
  count = n => COUNT[n] || `${n}`,
  times = k => ['', '', 'double', 'triple'][k] || `${count(k)} times the`;

// ---------- dice
const SUMS = {};
/** The chances of every sum of `n` dice with `s` sides, by the sum. */
function sums(n, s) {
  return (SUMS[`${n},${s}`] ||= (() => {
    let L = [1];
    for (let i = 0; i < n; i++) {
      const M = Array(L.length + s).fill(0);
      L.forEach((p, k) => {
        for (let d = 1; d <= s; d++) M[k + d] += p / s;
      });
      L = M;
    }
    return L;
  })());
}
/** What dice do to somebody with `hp` hit points: `n` on average, without what is too much, and `kill`, the chance to bring them down. */
function harm([n, s, p = 0], k, hp) {
  let kill = 0,
    mean = 0;
  sums(n, s).forEach((c, i) => {
    const d = max(0, Math.ceil((i + p) * k));
    mean += c * min(d, hp);
    if (d >= hp) kill += c;
  });
  return { n: mean, kill };
}

// ---------- what the enemies could do
const paceOf = f => (f.mv * (f.hasted ? 2 : 1)) / ((f.chill ? 2 : 1) * (f.prone ? 2 : 1) * (f.slowed ? 2 : 1));
/**
 * What the enemies may do in their next turn, as far as anybody can tell from the floor: who can get at whom, and how hard they strike.
 * `of(me)` says how much that will hurt the whole party if `u` is as in `me`. Somebody in front draws blows away from the others, so this does not
 * only count the blows on `u`.
 */
function dangers(F, u) {
  const others = F.up.filter(h => h !== u && h.hidden !== 1 && h.hidden !== 2);
  // The same fight without `u`, who may have left the way free by then.
  const G = Object.create(F, { at: { value: (x, y) => (q => (q === u ? undefined : q))(F.at(x, y)) } });
  const L = F.foes.filter(strikes).map(f => {
    const pace = paceOf(f),
      reach = new Set(),
      avg =
        ((f.dmg[0] * (f.dmg[1] + 1)) / 2 + f.dmg[2]) * (f.slowed ? 1 : f.swings || 1) * (f.para ? 1.3 : 1) +
        (f.fangs || 0) * 1.5 +
        (f.breath || 0) * 0.3;
    if (!f.range) {
      const { D } = G.reach({ ...f, left: pace }, pace);
      for (const k in D) {
        const [x, y] = k.split(',').map(Number),
          o = F.at(x, y);
        if (!o || o === f || o === u || o.side === 'foe') for (const [a, b] of AROUND) reach.add((y + b) * 64 + x + a);
      }
    }
    const can = q => (f.range ? far(f, q) <= f.range + pace : reach.has(q.y * 64 + q.x)),
      fear = (h, p) => {
        // Whoever is held in a web breaks free every second time.
        const n = (p / 100) * avg * (f.stuck && !f.range && cheb(f, h) > 1 ? 0.5 : 1);
        return { w: ((p / 100) * min(avg, h.hp) + (avg >= h.hp ? 3 : 0)) ** 2, n: n * (1 + min(2, (1.5 * avg) / h.hp)) };
      },
      odds = (h, from) => F.odds(f, h, null, { from }).p,
      seen = others.filter(can).map(h => ({ h, ...fear(h, odds(h, f)) })),
      base = odds({ ...u, challenge: 0, guard: 0 }, f.range ? u : f),
      dared = others.some(h => h.challenge && far(h, f) <= 5.3),
      open = dared ? seen.filter(q => q.h.challenge) : seen,
      rest = { w: sum(open, q => q.w), n: sum(open, q => q.n * q.w) };
    return {
      f,
      avg,
      can,
      fear,
      dared,
      rest,
      base,
      bite: (avg * sum([base, ...seen.map(q => odds(q.h, f))], p => p)) / (100 * (seen.length + 1)),
    };
  });
  // The room with every way open that may open before the enemies have moved: a friend can fall, a barrel can roll away, and grease and webs do not last.
  const wide = new Map(),
    bare = Object.create(F, {
      at: { value: (x, y) => (q => (q?.side === 'hero' ? undefined : q))(F.at(x, y)) },
      props: { value: Object.fromEntries(Object.entries(F.props).filter(q => q[1] !== 'barrel')) },
      surf: { value: {} },
    }),
    /** How far `f` could get then. What splits when it falls leaves others beside it, which may be faster. */
    widely = f => {
      if (!wide.has(f)) {
        const pace = max(paceOf(f), f.split ? FOES[f.split].mv + 1.5 : 0);
        wide.set(
          f,
          Object.keys(bare.reach({ ...f, left: pace }, pace).D).map(k => k.split(',').map(Number)),
        );
      }
      return wide.get(f);
    };
  const sight = new Map(),
    chance = (q, me) => {
      let p = q.base - (me.guard ? 20 : 0) - (me.challenge ? 15 : 0);
      if (q.f.range) {
        const k = `${q.f.id},${me.x},${me.y}`;
        if (!sight.has(k)) sight.set(k, far(q.f, me) <= q.f.range && F.sees(q.f, me) ? [0, 20, 35][F.cover(me, q.f)] : -1);
        const c = sight.get(k);
        // Whoever shoots can walk to a better place first, so cover is worth only half of what it says.
        p = c < 0 ? p * 0.6 : p - c / 2;
      }
      return max(5, min(95, p));
    };
  return {
    L,
    bite: f => L.find(q => q.f === f)?.bite || 0,
    near: me => L.filter(q => q.can(me)),
    /** Whether really nobody can strike at that square, whatever happens until then. */
    safe: me => !L.some(q => q.can(me) || widely(q.f).some(([x, y]) => max(abs(x - me.x), abs(y - me.y)) <= 1)),
    covered: me => L.filter(q => sight.get(`${q.f.id},${me.x},${me.y}`) > 0).length,
    of(me) {
      // Hiding only puts the blows off, and an attack ends it. If it counted in full, a hidden party would wait for ever.
      if (me.hidden) return (this.of({ ...me, hidden: 0 }) + this.with(me)) / 2;
      return this.with(me);
    },
    /** Without anybody hidden halfway. Danger counts for less and less in a very long fight, or the last one standing could stay away for ever. */
    with(me) {
      let all = 0;
      for (const q of L) {
        const mine = !me.hidden && q.can(me) && (!q.dared || me.challenge) ? q.fear({ ...me, hp: u.hp }, chance(q, me)) : null,
          only = me.challenge && mine && far(me, q.f) <= 5.3;
        let { w, n } = only ? { w: 0, n: 0 } : q.rest;
        if (mine) {
          w += mine.w;
          n += mine.n * mine.w;
        }
        if (w) all += n / w;
      }
      return all * max(0.1, 1 - max(0, F.round - 20) / 25);
    },
  };
}

// ---------- the squares
const spotsOf = (F, k) =>
  Object.keys(F.props)
    .filter(p => F.props[p] === k)
    .map(p => p.split(',').map(Number))
    .map(([x, y]) => ({ x, y }));
/** How many steps it is from every square to the closest of these. */
function stepsTo(F, L) {
  const D = {},
    q = [];
  for (const { x, y, n = 0 } of L) {
    D[[x, y]] = n;
    q.push([x, y]);
  }
  q.sort((a, b) => D[a] - D[b]);
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [a, b] of AROUND)
      if (F.canStep(x, y, x + a, y + b) && !(D[[x + a, y + b]] <= D[[x, y]] + 1)) {
        D[[x + a, y + b]] = D[[x, y]] + 1;
        q.push([x + a, y + b]);
      }
  }
  return D;
}
/** Everything that is the same for each action of a turn. `me` stands for `u`, and may be somewhere else or hidden already. */
function study(F, u, me = u, E = dangers(F, u)) {
  const R = me.stuck || me.held || me.left < 1 ? null : F.reach(me),
    here = { x: me.x, y: me.y },
    foes = F.foes.filter(f => !f.charmed),
    danger = foes.length ? foes : F.foes,
    marked = new Set((F.doom && !F.hush ? F.doom.tiles : []).map(String)),
    burst = 3.5 * (F.edge?.boss.doom || 3),
    first = E.of(me),
    lone = F.goal === 'glass' ? [F.bell] : F.goal === 'candles' ? spotsOf(F, 'lit') : [],
    free = lone.filter(p => !F.up.some(h => h !== u && cheb(h, p) <= 1));
  const aims = [
    ...danger.map(f => ({ x: f.x, y: f.y, f })),
    ...(F.goal === 'seal' && F.seal > 0 ? [{ ...F.bell, n: -1 }] : []),
    ...(F.goal === 'candles' ? spotsOf(F, 'candle').map(p => ({ ...p, n: -3 })) : []),
    ...(F.goal === 'glass' && free.length ? [{ ...F.bell, n: -4 }] : []),
  ];
  const steps = stepsTo(F, aims);
  const spots = [{ ...here, d: 0, path: [] }];
  if (R)
    for (const k in R.D) {
      const [x, y] = k.split(',').map(Number);
      if (R.ok(x, y) && (x !== u.x || y !== u.y) && (x !== me.x || y !== me.y)) spots.push({ x, y, d: R.D[k], path: R.path(x, y) });
    }
  const wounds = p => {
    const k = F.surf[p]?.k;
    return k === 'fire' ? (F.tamed ? 0 : 7) : k === 'web' ? 9 : k === 'grease' ? 3 : 0;
  };
  const near0 = E.near(here).length;
  for (const s of spots) {
    const risk = E.of({ ...me, ...s });
    s.risk = risk;
    s.T = [];
    s.known = {};
    const in0 = marked.has(`${here.x},${here.y}`),
      in1 = marked.has(`${s.x},${s.y}`);
    if (in0 !== in1) s.T.push([in0 ? burst * 1.3 : -burst * 1.3, () => 'The marked floor will burst, so it is dangerous to stay on it']);
    const hot = q => (F.surf[[q.x, q.y]]?.k === 'fire' && !F.tamed ? 5 : 0);
    if (hot(here) !== hot(s)) s.T.push([hot(here) - hot(s), () => `${u.name} is standing in fire, and it burns again in every round`]);
    if (s.path.length) s.T.push([-0.12 * s.d - sum(s.path, wounds)]);
    const post = free.find(p => cheb(s, p) <= 1);
    if (post)
      s.T.push(
        F.goal === 'glass'
          ? [F.seal > 1 ? 11 : 30, () => 'The sand runs only while somebody stands beside the hourglass']
          : [2.5, () => 'Enemies blow out a candle that nobody stands beside'],
      );
    s.safer = first - risk;
    s.says = () => {
      const n = E.near(s).length;
      return n < near0 && (n || E.safe(s))
        ? n
          ? `Only ${count(n)} of the enemies can strike at that square, instead of ${count(near0)}`
          : `No enemy in the room can strike at ${u.name} there in its next turn`
        : E.covered(s)
          ? 'There is cover on that square, so shots hit less often'
          : 'The blows of the enemies then do less harm to the party as a whole';
    };
    s.sum = sum(s.T, t => t[0]) + s.safer;
  }
  spots.sort((a, b) => b.sum - a.sum);
  return {
    F,
    u,
    me,
    E,
    spots,
    steps,
    foes,
    aims,
    here,
    first,
    sight: new Map(),
    weak: max(0, 1 - sum(F.up, h => h.hp) / sum(F.heroes, h => h.max)),
  };
}

// ---------- what an action is worth
/** What it is worth that an enemy falls. */
function worth(C, f) {
  const { F, E } = C;
  return (
    3 +
    1.6 * E.bite(f) +
    (f.boss ? 25 : 0) +
    (f.knit || f.call || f.sing || f.rally ? 4 : 0) +
    (f.turned || f.broken ? -1 : 0) +
    // The last one ends the fight, whatever else there is to do.
    (F.foes.length === 1 ? 12 : 0)
  );
}
/** The points for `n` hit points of harm to `f` and the chance `kill` that it falls. */
const blow = (C, f, n, kill) => n * max(0.45, min(1.3, (worth(C, f) * 1.4) / max(6, f.hp))) + kill * worth(C, f);

/** Whether a spell should wait, as points against it. One for an area is wasted on a single enemy. */
function price(C, ab, D) {
  const A = ABIL[ab],
    { F, u } = C;
  if (u.uses?.[ab] === undefined || !(A.sp || A.pr || ['turn', 'light', 'miracle', 'lay'].includes(ab))) return 0;
  const boss = F.foes.some(f => f.boss),
    left = sum(C.foes, f => f.hp),
    tight = left > sum(F.up, h => h.hp) * 0.8 || C.weak > 0.45;
  const waste = ['tile', 'cone', 'line'].includes(A.t) && D?.hits.length < 2 ? 5 : 0;
  return waste + (boss ? 1.5 : tight ? 3 : F.foes.length < 3 ? 10 : 5);
}
/** Fire that this would set to burning floor, oil and barrels, and whom of the party it would reach. `s` is where whoever does it stands by then. */
function backfire(C, tiles, s) {
  const { F, u } = C,
    burn = F.spread(tiles),
    casks = [...tiles, ...burn].flatMap(([x, y]) =>
      [
        [0, 0],
        ...(burn.length
          ? [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ]
          : []),
      ].map(([a, b]) => [x + a, y + b]),
    ),
    boom = casks.filter(p => F.props[p] === 'barrel');
  const at = h => (h === u ? s : h);
  let n = 0;
  for (const h of F.up) {
    if (!F.tamed && burn.some(([x, y]) => x === at(h).x && y === at(h).y)) n += 12;
    if (boom.some(([x, y]) => far({ x, y }, at(h)) <= 1.5)) n += 14;
  }
  return n;
}
/** Which of the party stand among these squares, when `u` acts from `s`. */
const inIt = ({ F, u }, tiles, s) => F.up.filter(h => tiles.some(([x, y]) => (h === u ? s.x === x && s.y === y : h.x === x && h.y === y)));
/** A Cinder and the like, which burst when they fall. */
const bursts = ({ F, u }, f, s, kill) => (f.burst ? -kill * f.burst * 1.5 * F.up.filter(h => far(h === u ? s : h, f) <= 1.5).length : 0);

/** One enemy struck with a weapon, a cantrip or a spell that has to hit. */
function struck(C, ab, f, s, D) {
  const { F, u, E } = C,
    T = [],
    h = D.hits[0],
    p = (h.p ?? 100) / 100,
    k = h.k || 1,
    half = D.notes.some(n => n[0] === 'Half damage') ? 0.5 : 1,
    dice = ab === 'missile' ? [boltsOf(u), 4, boltsOf(u)] : ab === 'acid' ? harmOf(u, 'acid') : diceOf(u, ab, f);
  const value = (chance, times) => {
    const H = harm(dice, times * half, f.hp);
    if (h.times) {
      // The second dart is lighter, and nothing improves it.
      const two = harm(diceOf(u, ab, f, true), half, max(1, f.hp - H.n));
      return { v: chance * blow(C, f, H.n + chance * two.n * (1 - H.kill), H.kill + (1 - H.kill) * chance * two.kill), kill: H.kill };
    }
    return { v: chance * blow(C, f, H.n, H.kill), kill: H.kill };
  };
  const all = value(p, k),
    H = harm(dice, k * half, f.hp),
    lo = h.lo,
    hi = h.hi;
  let rest = all.v;
  const flank = D.notes.some(n => n[0] === 'Flanked'),
    unseen = D.notes.some(n => n[0] === 'Unseen'),
    helpless = D.notes.some(n => n[0] === 'Helpless');
  if (flank) {
    const other = F.up.find(
        o => o !== u && !F.helpless(o) && cheb(o, f) === 1 && (o.x - f.x) * (s.x - f.x) + (o.y - f.y) * (s.y - f.y) < 0,
      ),
      before = h.p > 5 && h.p < 95 ? h.p - 10 : 0,
      v = all.v - value(max(0.05, p - 0.1), k > 1 && !unseen ? 1 : k).v;
    rest -= v;
    T.push([
      v,
      () =>
        k > 1 && !unseen
          ? `${other?.name || 'A friend'} stands on its far side, so a Backstab does ${times(k)} damage`
          : before
            ? `${other?.name || 'A friend'} stands on its far side, so the chance to hit rises from ${before}% to ${h.p}%`
            : `${other?.name || 'A friend'} stands on its far side, which makes it easier to hit`,
    ]);
  }
  if (unseen) {
    const v = all.v - value(max(0.05, p - 0.2), 1).v;
    rest = max(0, rest - v);
    T.push([v, () => `An attack from hiding hits ${h.p < 95 ? '20% ' : ''}more often${k > 1 ? `, and does ${times(k)} damage` : ''}`]);
  }
  if (helpless) {
    const v = all.v * 0.4;
    rest -= v;
    T.push([v, () => `${cap(the(f))} ${f.asleep ? 'is asleep' : 'cannot move'}, so every attack on it hits`]);
  }
  if (rest > 0)
    T.push([
      rest,
      () =>
        lo >= f.hp
          ? `It has ${points(f.hp)} left, and this does ${lo === hi ? lo : `${lo} or more`}`
          : hi >= f.hp
            ? `It has ${points(f.hp)} left, and this does ${lo} to ${hi}`
            : f.boss
              ? `The fight turns on ${f.name}, and this does ${lo} to ${hi} damage to him`
              : `This does ${lo} to ${hi} damage, and it has ${points(f.hp)} left`,
    ]);
  if (f.asleep && C.foes.length > 1) T.push([-(1 - H.kill) * WAKING]);
  T.push([bursts(C, f, s, p * H.kill)]);
  const bite = E.bite(f),
    alive = p * (1 - H.kill);
  if (ab === 'missile' && F.foes.some(o => o !== f && far(o, s) <= ABIL.missile.range && F.sees(s, o)))
    T.push([max(0, 3.5 * boltsOf(u) - f.hp) * 0.6, () => 'The darts that are left over fly on to the next enemy']);
  if (ab === 'acid') T.push([min(max(0, f.hp - H.n), 18) * 0.5, () => 'The acid goes on burning it for three more turns']);
  if (ab === 'rime' && !f.range && !f.chill)
    T.push([alive * bite * (cheb(f, s) > 2 ? 0.35 : 0.05), () => 'The frost halves how far it walks in its next turn']);
  if (ab === 'dazzle' && !f.dazed) T.push([alive * bite * 0.3, () => 'Whoever is dazzled hits 20% less often in its next turn']);
  if (ab === 'orb' && !f.blind) T.push([alive * bite * 0.8, () => 'It may also be blinded, and then hits 40% less often']);
  if (ab === 'pin' && !f.stuck && !f.range && cheb(f, s) > 1 && !F.up.some(o => o !== u && cheb(o, f) <= 1))
    T.push([alive * bite * 0.6, () => 'It cannot walk afterwards, and nobody is within its reach']);
  if (ab === 'bash') {
    const weak = F.up.find(o => o !== u && cheb(o, f) <= 1 && o.hp < o.max / 2);
    if (weak) T.push([alive * bite * 0.4, () => `This pushes it away from ${weak.name}, who is hurt`]);
  }
  if (ab === 'ember' || u.fire) T.push([-backfire(C, [[f.x, f.y]], s)]);
  return T;
}
/** How much is lost by waking somebody up. */
const WAKING = 5;
/** Several at once: a blast, a volley, oil, a barrel. `sure` counts the harm in full. Returns null if one of the party would be hurt. */
function many(C, ab, s, D, tiles = D.tiles) {
  const { F, u } = C,
    A = ABIL[ab],
    hits = D.hits.filter(h => !h.ally && h.id !== u.id),
    // A kick comes here only if the barrel rolls into fire and explodes.
    burning = ['ember', 'fireball', 'bolt', 'hands', 'flames', 'kick'].includes(ab);
  const spared = !A.pr && A.sp && F.knows(u, 'sculpt'),
    own = ['volley', 'light', 'whirl'].includes(ab) || A.only || spared ? [] : inIt(C, tiles, s);
  if (own.length || !hits.length) return null;
  const T = [];
  let v = 0,
    falls = 0;
  for (const h of hits) {
    const f = F.unit(h.id);
    if (!f || f.charmed) return null;
    if (h.lo === undefined) continue;
    const p = h.p / 100,
      weapon = ['volley', 'whirl'].includes(ab),
      dice = weapon ? diceOf(u, ab, f) : ab === 'light' ? [5, 6] : A.sp || A.pr ? harmOf(u, ab) : [h.lo, 6],
      full = harm(dice, h.k || 1, f.hp),
      less = weapon ? { n: 0, kill: 0 } : harm(dice, 0.5, f.hp),
      immune = burning && f.fireproof && !A.holy ? 0 : 1,
      kill = p * full.kill + (1 - p) * less.kill;
    v += immune * blow(C, f, p * full.n + (1 - p) * less.n, kill) + bursts(C, f, s, kill * immune) - (f.asleep ? WAKING * 0.5 : 0);
    if (kill * immune > 0.5) falls++;
  }
  T.push([
    v,
    () =>
      hits.length === 1
        ? `This does ${hits[0].lo} to ${hits[0].hi} damage to ${the(F.unit(hits[0].id))}, and none to the party`
        : falls > 1
          ? `It strikes ${count(hits.length)} enemies at once, and ${falls < hits.length ? count(falls) : falls === 2 ? 'both' : 'all of them'} will probably fall`
          : `It strikes ${count(hits.length)} enemies at once, and nobody of the party`,
  ]);
  if (burning) T.push([-backfire(C, tiles, s)]);
  return T;
}
/** Burning oil that is thrown at a square. It harms friends as well, and above all it stops wounds from closing. */
function flung(C, s, D, c) {
  const { F } = C,
    { fire, splash } = ABIL.flameoil,
    T = [];
  let v = 0,
    own = 0,
    slow = null;
  for (const h of D.hits) {
    const f = F.unit(h.id);
    if (f.side !== 'foe') continue;
    if (f.charmed) return null;
    if (f.fireproof) continue;
    const Q = harm(h.hi > splash[0] * splash[1] ? [...fire, 0] : [...splash, 0], 1, f.hp),
      p = h.p / 100;
    v += p * blow(C, f, Q.n, Q.kill) - (f.asleep ? WAKING : 0);
    // Whoever only gets a few hit points back each round is better fought with a weapon.
    if (f.mend > 2 && !f.burned && !f.acid && f.hp < f.max && f.hp > Q.n && (!slow || f.mend > slow.f.mend)) slow = { f, p };
  }
  for (const h of inIt(C, D.tiles, s)) own += h.hp < 8 ? 12 : 3;
  if (!v) return null;
  const rounds = slow ? min(slow.f.sear || 1, slow.f.hp / 12) : 0;
  if (slow) T.push([slow.p * slow.f.mend * 0.8 * rounds, () => `The wounds of ${the(slow.f)} close until something burns them`]);
  T.push([v, () => `It does up to ${fire[0] * fire[1]} fire damage, and a little to whoever stands beside`]);
  // It costs gold, and somebody has only a few of them.
  T.push([-own - 5 - backfire(C, [[c.x, c.y]], s)]);
  return T;
}
/** How much of its next turns an enemy loses, by the spell. The sentence is about all of them together. */
const HINDERS = {
  sleep: {
    k: 2.4,
    add: 2,
    off: ['asleep'],
    d: n => `${cap(count(n))} living ${n > 1 ? 'enemies fall' : 'enemy falls'} asleep, and ${n > 1 ? 'they' : 'it'} cannot resist`,
  },
  web: {
    k: 0.9,
    off: ['stuck', 'prone'],
    melee: 1,
    d: n =>
      n > 1
        ? `${cap(count(n))} of the enemies would be held fast before they reach the party`
        : 'It would be held fast before it reaches the party',
  },
  grease: {
    k: 0.8,
    off: ['prone', 'stuck'],
    melee: 1,
    d: n =>
      n > 1
        ? `${cap(count(n))} of the enemies may slip, and are then slower and easier to hit`
        : 'It may slip, and is then slower and easier to hit',
  },
  turn: {
    k: 1.5,
    off: ['turned'],

    d: n => `${cap(count(n))} undead ${n > 1 ? 'are' : 'is'} within four squares and may flee for two rounds`,
  },
  hold: {
    k: 2.4,
    add: 1,
    off: [],
    d: n => `${n > 1 ? `${cap(count(n))} of the enemies` : 'It'} may stand still for two rounds, and then every attack hits`,
  },
  command: { k: 1.4, off: [], d: () => 'It may kneel and lose its next turn, and is easier to hit until then' },
  slow: {
    k: 1.1,
    off: ['slowed'],
    d: n => `${n > 1 ? `${cap(count(n))} of the enemies` : 'It'} may walk only half as far and hit 20% less often`,
  },
  charm: { k: 3.5, off: [], d: () => 'It may fight for the party for three rounds, and the others do not strike back at it' },
};
function hindered(C, ab, s, D) {
  const { F, u, E } = C,
    Q = HINDERS[ab],
    own = ['web', 'grease'].includes(ab) ? inIt(C, D.tiles, s) : [];
  if (own.length) return null;
  let v = 0,
    n = 0;
  for (const h of D.hits) {
    const f = F.unit(h.id);
    if (h.ally || !f || f.side !== 'foe' || !strikes(f) || Q.off.some(k => f[k])) continue;
    // Whoever is beside somebody already, or shoots, strikes also from where they are held.
    if (Q.melee && (f.range || F.up.some(o => cheb(o === u ? s : o, f) <= 1))) continue;
    if (Q.melee && F.surf[[f.x, f.y]]) continue;
    n++;
    v += (h.p / 100) * (E.bite(f) * Q.k + (Q.add || 0));
    if (ab === 'turn' && F.knows(u, 'scour')) v += blow(C, f, min(7, f.hp), harm([2, 6], 1, f.hp).kill);
  }
  if (ab === 'charm' && F.foes.length < 2) return null;
  if (!n) return null;
  // "It" would not say which one, if the area holds others who lose nothing by it.
  const one = D.hits.length === 1;
  return [[v, () => (n === 1 && !one ? Q.d(1).replace(/^It /, 'One of them ') : Q.d(n))]];
}
/** Healing with `n` hit points on average. */
function healed(C, h, n) {
  const { E } = C;
  if (h.down) return [[24, () => `${h.name} has fallen, and any healing gets them up again`]];
  const lost = h.max - h.hp,
    low = h.hp / h.max,
    hard = max(0, ...E.L.filter(q => q.can(h)).map(q => q.avg));
  if (low > 0.6 && lost < n) return null;
  const v = min(n, lost) * (low < 0.35 ? 1.1 : low < 0.55 ? 0.7 : 0.35) + (hard >= h.hp ? 5 : 0);
  return [[v, () => `${h.name} has only ${h.hp} of ${points(h.max)} left`]];
}
const mean = ([n, s, p = 0]) => (n * (s + 1)) / 2 + p;
/** The best that somebody can do with a weapon in their hands. */
const bestOf = (h, close) =>
  max(0, ...h.bar.filter(k => (armed(k) || k === 'dagger') && (!close || ABIL[k].melee)).map(k => mean(diceOf(h, k))));
/** What one of the other potions would do for `h`, with `near` the closest enemy, `on` what they do to `h` in a round, and `long` how many rounds are left. */
function brewed(C, ab, h, near, on, long) {
  const { F } = C;
  if (ab === 'xheal') return healed(C, h, mean(ABIL[ab].heals))?.[0];
  if (ab === 'giant')
    return near < 5 && bestOf(h, true) ? [4.5 * long, () => `Every blow of ${h.name} does 5 more, and there is still much to fight`] : null;
  if (ab === 'speed')
    return near < 7 ? [bestOf(h) * min(2, long / 1.5), () => `${h.name} can move and act twice, in this round and the next two`] : null;
  if (ab === 'invis')
    return h.hp < h.max * 0.45 && on ? [on * 1.3 + 3, () => `Enemies cannot see ${h.name}, who has only ${points(h.hp)} left`] : null;
  if (ab === 'fireward') return C.foes.some(f => f.ignites) ? [on * 0.3 * long, () => `Fire does ${h.name} only half its damage`] : null;
  if (h.held) return [bestOf(h) + 4, () => `${h.name} cannot move, and could then act at once`];
  return h.race !== 'elf' && C.foes.some(f => f.para && far(f, h) < 5) ? [3, () => `A touch can no longer paralyse ${h.name}`] : null;
}
/** Whatever helps the party without touching an enemy, on `h` or on oneself. */
function helped(C, ab, h, s) {
  const { F, u, E } = C,
    near = min(99, ...C.foes.map(f => far(f, h === u ? s : h))),
    who = h === u ? { ...h, x: s.x, y: s.y } : h,
    L = E.near(who),
    on = sum(L, q => q.bite) / max(1, F.up.length * 0.6),
    long = min(4, sum(C.foes, f => f.hp) / 12);
  if (ab === 'potion') {
    const T = healed(C, h, mean(POTION_HEALS));
    return T && [...T, [has(u, ab) > 2 ? -1 : -2.5]];
  }
  if (ABIL[ab].brew) {
    const T = brewed(C, ab, h, near, on, long);
    // They cost gold, and the party has few of them.
    return T && [T, [ab === 'antidote' ? -2 : -5]];
  }
  if (['cure', 'serious', 'lay'].includes(ab)) return healed(C, h, mean(cureOf(ab, u.plus, u.pray, u.tal)));
  if (ab === 'miracle')
    return [
      [
        sum(F.heroes, q => (q.down ? 18 : min(15, q.max - q.hp) * 0.6)) - 8,
        () => 'It heals the whole party at once, and gets the fallen up',
      ],
    ];
  if (ab === 'bless' || ab === 'prayer') {
    if (u.blessed > 1 && ab === 'bless') return null;
    const n = F.up.filter(q => !q.acted || q === u).length;
    return near < 7 && long > 1.5
      ? [
          [
            (n + F.up.length) * (ab === 'prayer' ? 1.2 : 0.75) * min(1, long / 2),
            () =>
              `The whole party hits 10% more often for ${F.knows(u, 'ward') ? 'five' : 'three'} rounds, and there is still much to fight`,
          ],
        ]
      : null;
  }
  if (ab === 'haste') {
    return near < 7 ? [[bestOf(h) * 1.1, () => `${h.name} can move and act a second time, in this round and in the next`]] : null;
  }
  const T = {
    mirror: [on * 2.2, () => `The next three hits on ${u.name} only strike an image`],
    shield: [
      sum(L, q => q.bite * (q.f.range ? 0.4 : 0.1)) * long * 0.7,
      () => `Shots hit ${u.name} 40% less often for the rest of the fight`,
    ],
    protect: [on * 0.25 * long * 1.4, () => `Enemies hit ${h.name} 20% less often for the rest of the fight`],
    stone: [min(on, 4 * L.length) * 0.4 * long, () => `Every blow on ${h.name} does 4 less for the rest of the fight`],
    aid: [L.length ? 5 : 1, () => `${h.name} has 12 more hit points for this fight${L.length ? ', and enemies are close' : ''}`],
    unseen: [h.hp < h.max * 0.45 && L.length ? on * 1.3 + 3 : 0, () => `Enemies cannot see ${h.name}, who has only ${points(h.hp)} left`],
    spirit: [near < 8 ? 2.2 * long : 0, () => 'The hammer strikes by itself for four rounds'],
  }[ab];
  return T ? [T] : null;
}

/** Points for a plan, with everything about its square. `state` is what is true of `me` after the action, such as `guard`. */
function plan(C, ab, at, s, T, D, state = {}) {
  const { E, me } = C,
    after = { ...me, ...s, ...state },
    // Whoever strikes is not hidden any more.
    seen = ['hide', 'defend', 'ready', 'mark', null].includes(ab) ? after.hidden : 0,
    // The same few questions come up for every target.
    of = q => (s.known[`${q.hidden},${q.guard},${q.challenge}`] ??= E.of(q)),
    risk = seen === me.hidden && !state.guard && !state.challenge ? s.risk : of({ ...after, hidden: seen }),
    guarded = state.guard || state.challenge || state.hide,
    bare = guarded ? of({ ...after, hidden: me.hidden, guard: 0, challenge: 0 }) : risk;
  // A third entry marks what is about the action itself, and not about the square.
  const L = [...s.T, ...T.map(([n, say]) => [n, say, 1]), [C.first - bare, s.path.length ? s.says : null]];
  if (guarded) L.push([bare - risk, state.says, 1]);
  // The longer a fight goes on, the less there is to be won by waiting.
  if (ab && !SAME[ab]) L.push([0.15 * max(0, C.F.round - 8)]);
  const cost = ab ? price(C, ab, D) : 0;
  if (cost) L.push([-cost]);
  return { ab, at, s, T: L, D, cost, v: sum(L, t => t[0]) };
}
/** Whether an action has no chance at all from a square. The forecast would say so too, but slowly. */
function beyond(C, ab, A, g, s) {
  const { F, u, sight } = C;
  if (A.t === 'seal' || A.t === 'wick' || A.t === 'kick') return cheb(g, s) > 1;
  if (A.melee) return cheb(g, s) > reachOf(u, ab);
  if (far(g, s) > rangeOf(u, ab) + 0.3) return true;
  const k = ((s.y * GW + s.x) * GH + g.y) * GW + g.x;
  if (!sight.has(k)) sight.set(k, F.sees(s, g));
  return !sight.get(k);
}
const SAME = { hide: 1, ready: 1, defend: 1, surge: 1, step: 1, mark: 1 };
/** Every sensible turn. With `only` just the attacks with a weapon. */
function plansOf(C, only = false) {
  const { F, u, me, E, spots, foes } = C,
    out = [],
    add = (...q) => {
      const p = plan(C, ...q);
      out.push(p);
      top = max(top, p.v);
    };
  let top = -1e9;
  const live = F.foes.filter(f => !f.charmed || !foes.length);
  for (const ab of new Set([...u.bar, ...(u.bar.includes('potion') ? F.carried(me) : []), ...(only ? [] : ['seal', 'wick', 'kick'])])) {
    if (SAME[ab] || (only && !armed(ab) && ab !== 'dagger') || F.blocked(me, ab)) continue;
    const A = ABIL[ab];
    if (A.t === 'enemy' || (A.t === 'burn' && !only)) {
      for (const f of live) {
        // What does not depend on the square is done from the best square there is.
        const still = ['missile', 'acid', 'charm', 'command'].includes(ab),
          // More than anything could be worth against this enemy. The squares come in the order of their own worth, so the rest can be left out.
          most = blow(C, f, f.hp, 1) + (HINDERS[ab] ? 4 : 1.5) * E.bite(f) + (still ? 14 : 3);
        for (const s of spots) {
          if (s.sum + most + 0.15 * F.round < top) break;
          if (beyond(C, ab, A, f, s)) continue;
          const D = F.forecast(me, ab, f.x, f.y, s);
          if (!D.ok) continue;
          const T = HINDERS[ab] ? hindered(C, ab, s, D) : struck(C, ab, f, s, D);
          if (T) add(ab, [f.x, f.y], s, T, D);
          if (still) break;
        }
      }
      if (ab === 'ember')
        for (const k of [...Object.keys(F.props).filter(p => ['barrel', 'candle'].includes(F.props[p])), ...Object.keys(F.surf)]) {
          const [x, y] = k.split(',').map(Number),
            dark = F.props[k] === 'candle';
          for (const s of spots) {
            if (beyond(C, ab, A, { x, y }, s)) continue;
            if (F.at(x, y)?.side === 'foe') break;
            const D = F.forecast(me, ab, x, y, s);
            if (!D.ok) break;
            const T = dark ? candle(C) : many(C, ab, s, D);
            if (T) add(ab, [x, y], s, T, D);
            if (T) break;
          }
        }
    } else if (A.t === 'seal' || A.t === 'wick' || A.t === 'kick') {
      for (const g of A.t === 'seal' ? [F.bell] : spotsOf(F, A.t === 'wick' ? 'candle' : 'barrel'))
        for (const s of spots) {
          if (beyond(C, ab, A, g, s)) continue;
          const D = F.forecast(me, ab, g.x, g.y, s);
          if (!D.ok) continue;
          const T = A.t === 'seal' ? bell(C) : A.t === 'wick' ? candle(C) : rolled(C, s, D);
          if (T) add(ab, [g.x, g.y], s, T, D);
        }
    } else if (['ally', 'other', 'friend'].includes(A.t)) {
      for (const h of F.heroes) {
        if (h === u) {
          const D = F.forecast(u, ab, u.x, u.y);
          if (D.ok) for (const s of spots.slice(0, 8)) add(ab, [s.x, s.y], s, helped(C, ab, u, s) || [[-9]], D);
          continue;
        }
        const T = helped(C, ab, h, h);
        if (!T) continue;
        let n = 0;
        for (const s of spots) {
          if (beyond(C, ab, A, h, s)) continue;
          const D = F.forecast(me, ab, h.x, h.y, s);
          if (!D.ok) continue;
          add(ab, [h.x, h.y], s, T, D);
          if (++n > 3) break;
        }
      }
    } else if (A.t === 'self') {
      for (const s of ab === 'whirl' ? spots : spots.slice(0, 12)) {
        if (ab === 'whirl' && !F.reachable(s).length) continue;
        const D = F.forecast(me, ab, s.x, s.y, s);
        if (!D.ok) continue;
        if (ab === 'challenge') {
          const n = foes.filter(f => far(f, s) <= 5.3 && strikes(f)).length;
          if (n && u.hp > u.max / 2)
            add(ab, [s.x, s.y], s, [], D, {
              challenge: 1,
              says: () => `The enemies within five squares go for ${u.name}, and hit 15% less often`,
            });
          continue;
        }
        const T = ab === 'whirl' ? many(C, ab, s, D) : HINDERS[ab] ? hindered(C, ab, s, D) : helped(C, ab, u, s);
        if (T) add(ab, [s.x, s.y], s, T, D);
      }
    } else if (A.t === 'tile') {
      const best = [];
      for (let y = 0; y < GH; y++)
        for (let x = 0; x < GW; x++) {
          const c = { x, y };
          if (!live.some(f => far(f, c) <= A.rad)) continue;
          // From the square itself nothing is too far away, so this only asks what it would do there.
          const D = F.forecast(me, ab, x, y, c);
          if (!D.ok) continue;
          const out1 = { x: -9, y: -9 },
            T = ab === 'flameoil' ? flung(C, out1, D, c) : HINDERS[ab] ? hindered(C, ab, out1, D) : many(C, ab, out1, D);
          if (T) best.push([sum(T, t => t[0]) - far(c, live[0]) * 0.001, c]);
        }
      best.sort((a, b) => b[0] - a[0]);
      for (const [, c] of best.slice(0, 6)) {
        let n = 0;
        for (const s of spots) {
          if (beyond(C, ab, A, c, s)) continue;
          const D = F.forecast(me, ab, c.x, c.y, s);
          if (!D.ok) continue;
          const T = ab === 'flameoil' ? flung(C, s, D, c) : HINDERS[ab] ? hindered(C, ab, s, D) : many(C, ab, s, D);
          if (!T) continue;
          add(ab, [c.x, c.y], s, T, D);
          if (++n > 2) break;
        }
      }
    } else if (A.t === 'cone' || A.t === 'line') {
      for (const s of spots.slice(0, 25))
        for (const f of live) {
          if (far(f, s) > (A.t === 'cone' ? A.cone[0] + 0.5 : A.range)) continue;
          const D = F.forecast(me, ab, f.x, f.y, s);
          if (!D.ok) continue;
          const T = many(C, ab, s, D);
          if (T) add(ab, [f.x, f.y], s, T, D);
        }
    }
  }
  return out;
}
function bell({ F }) {
  const n = F.seal;
  return [
    [
      F.foes.length === 1 ? 5 : n === 1 ? 14 : 11,
      () =>
        n === 1
          ? 'This is the last strike: the seal breaks, and no more enemies rise'
          : `After ${count(n)} more strikes the seal breaks, and no more enemies rise`,
    ],
  ];
}
function candle({ F }) {
  const n = F.seal;
  return [
    [
      n === 1 ? 70 : 14,
      () =>
        n === 1
          ? 'This is the last dark candle, and lighting it wins the fight'
          : `The fight is won when all the candles burn, and ${count(n)} are still dark`,
    ],
  ];
}
/** A barrel that is kicked: it strikes whoever stops it, and the oil trips those round it. */
function rolled(C, s, D) {
  const { F, u } = C;
  if (inIt(C, D.tiles, s).length) return null;
  if (D.fiery) return many(C, 'kick', s, D);
  const f = D.struck && F.unit(D.struck);
  if (!f || f.side === u.side || f.charmed) return null;
  const H = harm([1, 6, 2], 1, f.hp),
    slip = sum(D.hits, h => (h.lo === undefined && F.unit(h.id).side === 'foe' ? (h.p / 100) * C.E.bite(F.unit(h.id)) * 0.4 : 0));
  return [
    [blow(C, f, H.n, H.kill), () => `The barrel always hits ${the(f)}, for 3 to 8 damage`],
    [slip, () => 'The oil from it trips the enemies that stand close by'],
  ];
}
/** What is left when there is nobody to strike and nothing to do: a better square, and Ready or Defend. */
function waits(C, idle) {
  const { F, u, me, spots, steps, E, aims, here: from } = C,
    out = [],
    b = basicOf(u),
    shoots = !ABIL[b]?.melee,
    can = k => u.bar.includes(k) && !F.blocked(me, k),
    way = s => steps[[s.x, s.y]] ?? 40,
    // Those who fight from afar stop before they are close.
    togo = s => max(shoots ? 4 : 1, way(s)),
    here = togo(C.here),
    pull = (u.hp < u.max * 0.35 ? 0.25 : shoots ? 0.55 : 0.8) + F.round * 0.03;
  for (const s of spots) {
    const T = [
      [
        (here - togo(s)) * pull,
        () => {
          const aim = [...aims].sort((p, q) => far(p, s) - far(p, from) - far(q, s) + far(q, from))[0],
            to = aim.f ? the(aim.f) : F.goal === 'glass' ? 'the hourglass' : F.goal === 'candles' ? 'a dark candle' : 'the bell';
          return `${idle ? 'No enemy is within reach yet, and this' : 'This'} comes closer to ${to}`;
        },
      ],
    ];
    if (can('ready') && F.up.some(h => !h.hidden)) {
      const near = E.near(s)
          .filter(q => cheb(q.f, s) > 1 && paceOf(q.f) && (shoots || !q.f.range))
          .sort((p, q) => far(p.f, s) - far(q.f, s)),
        q = near[0];
      if (q && !F.blocked(me, b) && (!shoots || !near.some(o => o.f.range))) {
        const D = diceOf(u, b, q.f),
          H = harm(D, 1, q.f.hp),
          p = F.odds(me, q.f, b, { from: { x: q.f.x + (s.x < q.f.x ? -1 : 1), y: q.f.y }, react: 1 }).p / 100;
        out.push(
          plan(
            C,
            'ready',
            [s.x, s.y],
            s,
            [...T, [0.6 * p * blow(C, q.f, H.n, H.kill), () => `${cap(the(q.f))} can come within reach, and Ready strikes it first`]],
            null,
          ),
        );
      }
    }
    if (can('defend'))
      out.push(
        plan(
          C,
          'defend',
          [s.x, s.y],
          s,
          [...T, [0.2, () => 'There is nothing better to do, and Defend at least makes enemies hit less often']],
          null,
          {
            guard: 1,
            says: () => 'Defend makes enemies hit 20% less often until the next turn',
          },
        ),
      );
    if (!can('defend') && s.path.length) out.push(plan(C, null, null, s, u.acted ? [] : T, null));
  }
  return out;
}

// ---------- words
/** Where a square is, for "Walk ...". `f` is the enemy or the thing that the walk is for. */
function whither({ F, u }, s, f) {
  const p = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ].map(([a, b]) => F.props[[s.x + a, s.y + b]]);
  if (f && cheb(f, s) <= 1) return `up to ${f.name ? (f.side === u.side ? f.name : the(f)) : f.n}`;
  if (F.goal === 'glass' && cheb(F.bell, s) <= 1) return 'to the hourglass';
  if (p.includes('pillar')) return 'to the pillar';
  if (p.includes('barrel')) return 'to the barrel';
  return s.path.length === 1 ? 'one square' : `${count(s.path.length)} squares`;
}
/** What is done, as the rest of "Walk to the pillar and ...". With `to` the walk has named the target already. */
function deed({ F, u }, { ab, at, s, D }, to) {
  const A = ABIL[ab],
    n = nameOf(u, ab),
    t = at && F.at(...at);
  if (ab === 'seal') return to ? 'strike it' : 'strike the bell';
  if (ab === 'wick') return to ? 'light it' : 'light the candle';
  if (A.t === 'self') return `use ${n}`;
  if (ab === 'step') return `use ${n} to come closer`;
  if (A.t === 'kick') return `kick ${to ? 'it' : 'the barrel'}${D?.struck ? ` at ${the(F.unit(D.struck))}` : ''}`;
  if (['ally', 'other', 'friend'].includes(A.t)) {
    const p = ab === 'potion' ? 'a Healing Potion' : A.brew && `${/^[AEIOU]/.test(n) ? 'an' : 'a'} ${n}`;
    if (at[0] === s.x && at[1] === s.y) return p ? `drink ${p}` : `use ${n} on themselves`;
    return p ? `give ${to ? 'them' : t.name} ${p}` : `use ${n}${to ? '' : ` on ${t.name}`}`;
  }
  if (A.t === 'burn' && t?.side !== 'foe') {
    const p = F.props[at];
    return `use ${n} on the ${p === 'candle' ? 'candle' : p === 'barrel' ? 'barrel' : F.surf[at]?.k === 'web' ? 'web' : 'grease'}`;
  }
  const L = D ? D.hits.map(h => F.unit(h.id)).filter(f => f?.side === 'foe') : [];
  if (ab === 'flameoil')
    return `throw a ${n} at ${t && t.side === 'foe' ? (to ? 'it' : the(t)) : L.length === 1 ? the(L[0]) : `${count(L.length)} enemies`}`;
  if (['tile', 'line', 'cone'].includes(A.t)) return `use ${n} on ${L.length === 1 ? the(L[0]) : `${count(L.length)} enemies`}`;
  return `use ${n}${to ? '' : ` on ${the(t)}`}`;
}
/** Turns the best plan into what is returned. `more` are reasons from outside of it. */
function told(C, q, more = []) {
  const { F, u } = C,
    A = q.ab && ABIL[q.ab],
    t = q.at && F.at(...q.at),
    goal =
      q.ab === 'seal'
        ? { ...F.bell, n: 'the bell' }
        : ['wick', 'kick'].includes(q.ab)
          ? { x: q.at[0], y: q.at[1], n: q.ab === 'wick' ? 'the candle' : 'the barrel' }
          : null,
    walk = q.s.path.length ? [q.s.x, q.s.y] : null,
    to = walk && whither(C, q.s, goal || (t !== u ? t : null)),
    what = walk ? `Walk ${to}${q.ab ? ` and ${deed(C, q, to.startsWith('up to'))}` : ''}` : cap(deed(C, q));
  const L = [...q.T, ...more].filter(r => r[0] > 0.05 && r[1]).sort((a, b) => b[0] - a[0]),
    // One reason has to be about the action. The other needs some weight to be worth its place.
    first = L.find(r => r[2]) || L[0],
    next = L.find(r => r !== first && r[0] > first[0] * 0.12),
    why = [first, next].filter(Boolean).map(r => r[1]());
  const h = q.D?.hits?.[0],
    one = A && ['enemy', 'burn'].includes(A.t) && t?.side === 'foe' && h?.p !== undefined;
  return {
    walk,
    ab: q.ab,
    at: q.ab ? q.at : null,
    what,
    why: why.length ? why : [walk ? 'It is a better square for the next turn' : 'Nothing better can be done in this turn'],
    chance: one ? round(h.p) : null,
    end: false,
  };
}
const over = why => ({ walk: null, ab: null, at: null, what: 'End the turn', why: [why], chance: null, end: true });

// ---------- actions that take no time
const best = L => L.reduce((a, b) => (!a || b.v > a.v ? b : a), null);
/** Hide first, if the attack after it is worth more, or if it keeps somebody out of harm. The attack comes with the next suggestion. */
function hiding(C, now) {
  const { F, u, E, spots } = C;
  if (!u.bar.includes('hide') || u.hidden) return null;
  const why = F.blocked(u, 'hide');
  if (why && why !== 'Must be beside cover') return null;
  const L = spots
    .filter(s => F.knows(u, 'dusk') || F.shelter(s.x, s.y))
    .filter(s => !s.path.some(p => F.surf[p]))
    .sort((a, b) => a.d - b.d);
  let out = null;
  if (!u.acted)
    for (const s of L.slice(0, 2)) {
      const me = { ...u, x: s.x, y: s.y, hidden: 1, left: u.left - s.d, cd: { ...u.cd, hide: 3 } },
        M = study(F, u, me, E),
        q = best(plansOf({ ...M, sight: C.sight }, true));
      if (!q) continue;
      // Both are compared with standing where they are now, in plain sight.
      const v = q.v - M.first + C.first + sum(s.T, t => t[0]),
        gain = v - now;
      if (gain > 1 && (!out || v > out.v))
        out = {
          ...plan(C, 'hide', [s.x, s.y], s, [], null),
          v,
          T: [
            [
              gain,
              () =>
                q.ab === 'dagger'
                  ? `Hiding takes no action, and a Backstab from hiding does ${times(q.D.hits[0].k)} damage`
                  : `Hiding takes no action, and an attack from hiding hits ${q.D.hits[0].p < 95 ? '20% ' : ''}more often`,
            ],
          ],
        };
    }
  if (out) return out;
  const q = best(
    L.map(s =>
      plan(C, 'hide', [s.x, s.y], s, [], null, {
        hidden: 1,
        hide: 1,
        says: () => `Hiding takes no action, and enemies cannot aim at ${u.name}`,
      }),
    ),
  );
  return q && q.v > (u.acted ? 1.5 : now + 0.5) ? q : null;
}

/** See the top of this file. */
export function suggest(F, u) {
  if (!u || F.over || F.side !== 'hero' || u.side !== 'hero' || u.down || !F.foes.length) return null;
  if (u.held) return over(`${u.name} is paralysed and cannot do anything until the next round`);
  if (u.passed) return over(`${u.name} has ended the turn already`);
  const C = study(F, u);
  if (u.acted) {
    const q = best([...plansOf(C), ...waits(C)]),
      h = hiding(C, 1.5);
    if (h && h.v > (q?.v || 0)) return told(C, h);
    // Walking on after an action is only worth it if it helps a good deal, or there would be no end of it.
    return q && q.v > (F.knows(u, 'fleet') ? 1 : 2.5) ? told(C, q) : over(`${u.name} has used the action of this turn`);
  }
  const P = plansOf(C),
    q = best([...P, ...waits(C, !P.some(p => p.D?.hits?.some(h => !h.good && !h.ally)))]);
  if (!q) return over('Nothing more can be done in this turn');
  const t = q.at && F.at(...q.at),
    fights = t?.side === 'foe' && !!q.D?.hits?.length;
  const can = k => u.bar.includes(k) && !F.blocked(u, k);
  if (can('surge') && (fights || q.ab === 'seal' || q.ab === 'wick'))
    return told(C, {
      ab: 'surge',
      at: [u.x, u.y],
      s: still(C),
      T: [[1, () => `It takes no action, and ${u.name} can then move and act twice in this turn`]],
    });
  const hide = hiding(C, q.v);
  if (hide) return told(C, hide);
  if (can('mark') && !F.foes.some(f => f.marked)) {
    const f = fights ? t : null,
      D = f && F.forecast(u, 'mark', f.x, f.y);
    if (D?.ok && f.hp > 4)
      return told(C, {
        ab: 'mark',
        at: [f.x, f.y],
        s: still(C),
        D,
        T: [[1, () => 'It takes no action, and everybody hits a marked enemy 10% more often']],
      });
  }
  if (can('step') && !fights && !['seal', 'wick'].includes(q.ab)) {
    const s = stepping(C, q.v);
    if (s) return told(C, s);
  }
  // Whether a spell would have been chosen if its uses did not run out.
  const kept = q.cost ? null : best(P.filter(p => p.cost && p.v + p.cost > q.v)),
    more =
      kept && !['potion', 'seal', 'wick'].includes(q.ab) && !ABIL[q.ab]?.brew
        ? [
            [
              kept.cost,
              () =>
                ABIL[q.ab]?.can && ABIL[kept.ab].sp
                  ? `A cantrip never runs out, so the spells are kept for ${F.foes.length < 4 ? 'a larger group' : 'a harder moment'}`
                  : `${nameOf(u, kept.ab)} is better kept, because it can only be used ${u.uses[kept.ab] > 1 ? `${count(u.uses[kept.ab])} more times` : 'once more'}`,
            ],
          ]
        : [];
  return told(C, q, more);
}
const still = C => C.spots.find(s => !s.path.length);
/** The Boots of the Short Way: a square from which somebody can be struck who is out of reach now. */
function stepping(C, now) {
  const { F, u } = C;
  let out = null;
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++) {
      if (F.surf[[x, y]] || !C.foes.some(f => cheb(f, { x, y }) <= 2) || !F.forecast(u, 'step', x, y).ok) continue;
      const s = { x, y, d: 0, path: [], T: [], known: {}, sum: 0, risk: C.E.of({ ...u, x, y }) },
        q = best(plansOf({ ...C, me: { ...u, x, y }, spots: [s] }, true));
      if (q && q.v > now + 1 && (!out || q.v > out.v)) {
        const f = F.at(...q.at);
        out = {
          ab: 'step',
          at: [x, y],
          s: still(C),
          v: q.v,
          T: [[q.v - now, () => `It takes no action, and ${the(f)} is within reach from there`]],
        };
      }
    }
  return out;
}

/** A suggestion in the form of `consider` in view.js: { ab, x, y, D, walk }, or { walk, x, y } without an action. Null if there is nothing to show. */
export function planOf(F, u, s) {
  if (!s || s.end) return null;
  const walk = s.walk ? F.reach(u).path(...s.walk) : undefined;
  if (!s.ab) return { walk, x: s.walk[0], y: s.walk[1] };
  const [x, y] = s.at,
    from = s.walk ? { x: s.walk[0], y: s.walk[1] } : undefined,
    self = from && x === from.x && y === from.y;
  let D = self && ABIL[s.ab].t !== 'self' ? F.forecast(u, s.ab, u.x, u.y) : F.forecast(u, s.ab, x, y, from);
  // Before the walk there may be no cover to hide beside.
  if (s.ab === 'hide' && !D.ok) D = { ok: true, why: '', tiles: [], hits: [], notes: [] };
  return { ab: s.ab, x, y, D, ...(walk && { walk }) };
}
/** Carries out a suggestion. Returns false if the fight did not accept it. Whoever slipped on the way does not act, and needs another suggestion. */
export function follow(F, u, s) {
  if (!s) return false;
  if (s.end) return F.pass(u, true);
  if (s.walk) {
    if (!F.move(u, ...s.walk)) return false;
    if (F.over || u.down || u.x !== s.walk[0] || u.y !== s.walk[1]) return true;
  }
  return s.ab ? F.use(u, s.ab, ...s.at) : true;
}

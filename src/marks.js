// How Prior Aldous, Abbot Corvane and Halvard Morrow fight by the rules of the pixel version: each marks the floor in one turn, and it bursts in his next. Each has
// two ways to do it, and the game decides which. At half of his strength he changes it. What the marks are called, and what is said, is in pixel/foes.js.
// In a fight that flows freely, a turn is a round, and everybody has a little longer to get away.
import { bossPack, OTHER, ROUSED } from '../pixel/foes.js';
import { END_ROOMS } from '../pixel/endrooms.js';
import { edgeOf } from '../pixel/danger.js';
import { S } from './audio.js';
import { ROUND, The } from './combat.js';
import { HERE } from './measure.js';
import { dist, rnd, roll } from './util.js';

/** The name that each has in foes.js, and the level of his group there. */
const SAME = { prior: ['prior', 2], corvane: ['corvane', 4], founder: ['halvard', 6] };
/** How many rounds the party has to leave the marks when nobody waits for a turn. */
const GRACE = 1.6;
/** As far as he can mark somebody, in squares. */
const REACH = 12;
/** What to do about each kind of mark. */
const HINT = {
  burst: 'Leave the circle, and do not stand close together.',
  cross: 'Step out of both arms of the cross.',
  line: 'Step out of the lane between him and the one he looks at.',
  steps: 'Everybody who stands on a mark has to move. Keep apart.',
  ring: 'Stand right beside him, or far away from him.',
  inner: 'Get away from him. Further out, the floor is safe.',
  front: 'Get behind him.',
  behind: 'Get in front of him.',
};
const towards = (a, b) => {
  const d = dist(a, b) || 1;
  return [(b.x - a.x) / d, (b.z - a.z) / d];
};
const lane = (x, z, dx, dz, len, r) => ({ x, z, dx, dz, len, r });
const cross = p => [lane(p.x - 3.5, p.z, 1, 0, 7, 0.55), lane(p.x, p.z - 3.5, 0, 1, 7, 0.55)];

export const Marks = {
  /** Whether `a` is a boss who marks the floor. */
  marker(a) {
    return !!(this.px && a?.M && SAME[a.mk]);
  },
  /** Which of his two ways he has in this game. */
  kitOf(a) {
    const seed = this.levels[this.levelId]?.seed || 0;
    return (((seed ^ (seed >>> 7)) >>> 0) + SAME[a.mk][1]) % 2;
  },
  /** He changes his numbers with his way of fighting. It is done again when a game is loaded. */
  altered(a) {
    const set = ROUSED[SAME[a.mk][0]].set;
    a.M = { ...a.M, ...('swings' in set && { apr: set.swings }), ...('call' in set && { call: 0 }) };
    a.changed = 1;
  },
  /** Those who wait with him in the pixel version come to his side as the fight begins, once. Whoever is there already counts. */
  rally(a) {
    const beast = this.px && a.mk === 'grummoch';
    if (!(beast || this.marker(a)) || this.flag('rally_' + a.mk)) return;
    this.set('rally_' + a.mk, 1);
    if (a.mk === 'founder' && this.flag('founderShaken')) return;
    const near = this.foes.filter(f => f !== a && !f.dead && dist(f, a) < 12).map(f => f.mk);
    const pack = beast ? END_ROOMS[4].pack : bossPack(SAME[a.mk][1], this.kitOf(a));
    for (const k of pack.slice(1)) {
      const m = HERE[k] || k,
        i = near.indexOf(m);
      if (i >= 0) near.splice(i, 1);
      else {
        let f = null;
        for (let t = 0; t < 12 && !f; t++) f = this.rises(m, a.x, a.z, 3.2 - t * 0.15);
        if (f) f.called = 0;
      }
    }
  },
  /** Comes round with every turn of his. `turn` is the time that has passed for him. */
  marking(a, turn) {
    if (!this.marker(a) || !a.alert || a.side !== 'foe') return;
    a.waited = (a.waited || 0) + turn;
    if (a.phase && !a.changed) this.altered(a);
    if (a.doom) {
      if (a.waited < ROUND * (this.turns ? 1 : GRACE) - 1e-6) return;
      a.waited = 0;
      this.burstMarks(a);
      return;
    }
    if (a.waited < ROUND * (this.turns ? 1 : 2 - GRACE) - 1e-6 || this.intro) return;
    a.waited = 0;
    if (!a.phase && !(a.mk === 'prior' && this.flag('priorName')) && a.hp * 2 <= a.maxhp && !a.immobile) this.changesWay(a);
    this.markFloor(a);
  },
  changesWay(a) {
    const [k] = SAME[a.mk],
      s = (this.kitOf(a) ? OTHER : ROUSED)[k].s;
    a.phase = 1;
    this.altered(a);
    S.roar();
    this.fx.shake = 0.5;
    this.log(s, 'warn');
    this.ui.turn?.(s, 'He has lost half of his strength, and marks the floor in another way.', 9);
    if (ROUSED[k].away) this.vanishes(a);
  },
  /** The Abbot is somewhere else all at once, as far from everybody as he can be. */
  vanishes(a) {
    let b = null,
      far = 3.5;
    for (let i = 0; i < 60; i++) {
      const q = rnd.f(0, 6.28),
        r = rnd.f(4, 9),
        p = { x: a.x + Math.cos(q) * r, z: a.z + Math.sin(q) * r };
      if (!this.world.walkable(p.x, p.z) || !this.world.los(a, p)) continue;
      const d = Math.min(...this.party.filter(h => h.up).map(h => dist(h, p)));
      if (d > far) [far, b] = [d, p];
    }
    if (!b) return;
    S.magic();
    this.fx.spray(40, { x: a.x, y: 1, z: a.z, v: 1.4, c: '#ffb060', b: 2, s: 0.12, life: 0.7 });
    this.fx.aura(b.x, b.z, '#ffb060', 30);
    a.x = b.x;
    a.z = b.z;
    a.path = null;
    a.op = 0.1;
    this.log(`${The(a)} disappears, and stands somewhere else`, 'warn');
  },
  /** The shapes that he marks now, and the name of the hint about them. */
  marksOf(a) {
    const prey = this.party.filter(p => p.up && dist(p, a) < REACH && this.world.los(a, p)),
      crowd = h => prey.filter(o => dist(o, h) < 1.6).length + rnd.f(0, 0.5),
      L = prey
        .map(h => [crowd(h), h])
        .sort((p, q) => q[0] - p[0])
        .map(q => q[1]),
      c = L[0];
    if (!c) return null;
    const [k] = SAME[a.mk],
      kind = this.kitOf(a) ? OTHER[k].doom : { prior: 'burst', corvane: 'line', halvard: 'ring' }[k],
      o = a.phase && L.find(h => dist(h, c) > 2.2);
    if (kind === 'burst') return [[c, o].filter(Boolean).map(h => ({ x: h.x, z: h.z, r: 1.9 })), kind];
    if (kind === 'cross') return [[c, o].filter(Boolean).flatMap(cross), kind];
    if (kind === 'line') {
      const [dx, dz] = towards(a, c);
      return [[lane(a.x, a.z, dx, dz, REACH, 0.9), ...(a.phase ? [lane(c.x - dz * 6, c.z + dx * 6, dz, -dx, REACH, 0.55)] : [])], kind];
    }
    if (kind === 'steps') return [L.slice(0, 3).map(h => ({ x: h.x, z: h.z, r: a.phase ? 1.9 : 1.3 })), kind];
    a.inward = !!a.phase && !a.inward;
    if (kind === 'front') {
      const t = [...prey].sort((p, q) => dist(p, a) - dist(q, a))[0],
        [dx, dz] = towards(a, t),
        s = a.inward ? -1 : 1;
      return [[{ x: a.x, z: a.z, r: 4.3, half: [dx * s, dz * s] }], a.inward ? 'behind' : kind];
    }
    return [[{ x: a.x, z: a.z, ...(a.inward ? { r: 2.5 } : { in: 1.7, r: 4 }) }], a.inward ? 'inner' : kind];
  },
  markFloor(a) {
    const M = this.marksOf(a);
    if (!M) return;
    const [L, hint] = M;
    a.doom = L.map(({ x, z, r, ...o }) => this.telegraph(x, z, r, Infinity, { ...o, from: a }));
    // Or the ring would not be round him any more.
    a.rooted = L.some(q => q.in || q.half || (q.x === a.x && !q.len)) ? 1 : 0;
    S.toll(0.5);
    this.log(`${The(a)} marks the floor, and it will burst`, 'warn');
    this.ui.turn?.('The floor is about to burst', HINT[hint], 3);
    this.heed('marks', `${a.name} has marked the floor`, HINT[hint]);
  },
  burstMarks(a) {
    const L = a.doom,
      n = edgeOf(this.diff.tough, this.depthNow(), this.headcount()).boss.doom;
    this.wipeMarks(a);
    S.boom();
    this.fx.shake = 0.5;
    for (const q of L) {
      if (q.len) for (let i = 1; i < q.len; i += 2) this.fx.ring(q.x + q.dx * i, q.z + q.dz * i, q.r + 0.6, '#9fd0ff', 0.4);
      else this.fx.ring(q.x, q.z, q.r, '#9fd0ff', 0.5);
      if (!q.len && !q.in && !q.half) this.fx.explode(q.x, q.z, q.r, '#9fd0ff');
    }
    for (const p of [...this.party]) if (p.up && L.some(q => this.inDanger(q, p.x, p.z, 0))) this.damage(p, roll(`${n}d6`), { src: a });
  },
  wipeMarks(a) {
    if (!a.doom) return;
    for (const q of a.doom) {
      q.until = 0;
      q.vis.l = 0;
    }
    this.danger = this.danger.filter(q => !a.doom.includes(q));
    a.doom = null;
    a.rooted = 0;
  },
  /** When he falls, his marks go out, and those who rose from his bell fall with him. */
  silenced(a) {
    if (!this.marker(a)) return;
    this.wipeMarks(a);
    for (const f of [...this.foes])
      if (f.called && !f.dead) {
        // They only lie down, and a Cinder does not burst.
        f.M = { ...f.M, burst: 0 };
        this.kill(f, null);
      }
  },
};

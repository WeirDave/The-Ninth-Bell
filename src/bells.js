// The small bells under the abbey. One hangs beside some of the packs of the Ossuary and the Foundry. In a fight near it, it tolls every other round,
// and one more of the dead gets up beside it, until it has been struck three times. Where they hang is decided on the first visit and saved with the level.
import * as THREE from 'three';
import { LEVELS } from './data.js';
import { Builder, mat, box, cyl, loft } from './builder.js';
import { ROUND } from './combat.js';
import { rnd, dist } from './util.js';
import { S } from './audio.js';

/** How many bells a level has, and who gets up when they toll. The Undercroft is where new characters learn to fight, and the mine was never the abbot's. */
export const BELLS = { l2: { n: 2, m: 'skeleton' }, l5: { n: 3, m: 'skelguard' } };
/** Strikes until a bell is silent, rounds between two tolls, how many of its dead can stand at once, and how often it tolls at most. */
export const STRIKES = 3,
  EVERY = 2,
  STANDING = 3,
  TOLLS = 8;
const NEAR = 11,
  WOOD = '#3e2c1e',
  BRASS = '#a8843c';

export const Bells = {
  /** Chooses where the bells hang: beside a pack, in the open, and never in a passage. */
  hangBells(id, spawns) {
    const Q = BELLS[id],
      W = this.world,
      start = W.map.start,
      out = [];
    if (!Q) return out;
    const packs = new Map();
    for (const s of spawns) if (s.pack && !s.boss && !s.unique) packs.set(s.pack, [...(packs.get(s.pack) || []), s]);
    const taken = (x, z) =>
      [...this.uses, ...this.npcs, ...this.traps].some(u => Math.hypot(u.x - x, u.z - z) < 1.9) ||
      spawns.some(s => Math.hypot(s.x - x, s.z - z) < 0.8);
    const open = (x, z) => {
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (!W.walkable(x + i, z + j, 0.3)) return false;
      return true;
    };
    for (const L of rnd.shuffle([...packs.values()])) {
      if (out.length >= Q.n) break;
      const c = L[0],
        spots = [];
      for (let i = -5; i < 6; i++)
        for (let j = -5; j < 6; j++) {
          const x = Math.floor(c.x) + i + 0.5,
            z = Math.floor(c.z) + j + 0.5;
          if (Math.hypot(i, j) > 5 || Math.hypot(x - start[0], z - start[1]) < 9 || out.some(b => Math.hypot(b.x - x, b.z - z) < 12))
            continue;
          if (open(x, z) && !taken(x, z) && W.los(c, { x, z })) spots.push({ x, z });
        }
      if (spots.length) out.push({ ...rnd.pick(spots), n: STRIKES, k: 0 });
    }
    return out;
  },
  /** Puts up the bells of this level. `first` is the first visit. Levels from before there were bells keep none. */
  setupBells(first, spawns) {
    const L = this.levels[this.levelId],
      W = this.world;
    if (first && L.v > 5) L.bells = this.hangBells(this.levelId, spawns);
    this.bells = [];
    for (const b of L.bells || []) {
      if (this.flag('corvaneDead')) b.n = 0;
      W.map.block[W.map.i(Math.floor(b.x), Math.floor(b.z))] = 1;
      const o = this.hangBell(b),
        q = { b, o, x: b.x, z: b.z, at: 0 };
      this.bells.push(q);
      this.uses.push({
        x: b.x,
        z: b.z,
        h: 1.5,
        r: 0.6,
        range: 1.75,
        bell: q,
        verb: 'Strike the bell',
        get label() {
          return `Small bell (${b.n > 1 ? `${b.n} more strikes` : 'one more strike'} to silence it)`;
        },
        gone: () => !(b.n > 0),
        act: (u, a) => this.strikeBell(a || this.lead, q),
      });
    }
  },
  hangBell(b) {
    const G = new THREE.Group(),
      f = new Builder(),
      c = new Builder(),
      wood = [0, 0.85, 0, 2];
    for (const s of [-1, 1]) {
      f.add(box(), mat(s * 0.46, 0.75, 0, 0, 0, 0, 0.09, 1.5, 0.09), WOOD, wood);
      f.add(box(), mat(s * 0.46, 0.05, 0, 0, 0, 0, 0.11, 0.1, 0.6), WOOD, wood);
    }
    f.add(box(), mat(0, 1.5, 0, 0, 0, 0, 1.12, 0.1, 0.11), WOOD, wood);
    c.add(cyl(1, 1, 7), mat(0, -0.1, 0, 0, 0, 0, 0.025, 0.2, 0.025), '#3a3a40', [0.9, 0.5, 0, 0]);
    c.add(
      loft(
        [
          [-0.62, 0.27, 0.27],
          [-0.56, 0.25, 0.25],
          [-0.42, 0.19, 0.19],
          [-0.27, 0.16, 0.16],
          [-0.2, 0.1, 0.1],
          [-0.17, 0.02, 0.02],
        ],
        16,
      ),
      mat(),
      BRASS,
      [1, 0.32, b.n > 0 ? 0.25 : 0, 0],
    );
    c.add(cyl(1, 1, 7), mat(0, -0.62, 0, 0, 0, 0, 0.04, 0.09, 0.04), '#3a3a40', [0.9, 0.5, 0, 0]);
    const frame = new THREE.Mesh(f.geometry(), this.fx.pmat),
      cup = new THREE.Mesh(c.geometry(), this.fx.pmat);
    frame.castShadow = cup.castShadow = true;
    cup.position.y = 1.46;
    if (!(b.n > 0)) cup.rotation.z = 0.5;
    G.add(frame, cup);
    G.position.set(b.x, this.world.floorY(b.x, b.z), b.z);
    this.world.group.add(G);
    return cup;
  },
  /** The cup swings for a moment. */
  sway(q, k = 0.5) {
    this.fx.temp.push({
      obj: new THREE.Object3D(),
      keep: 1,
      l: 1.6,
      life: 1.6,
      up: t => {
        q.o.rotation.z = q.b.n > 0 ? Math.sin(t * 22) * k * (1 - t) : 0.5;
      },
    });
  },
  /** The dead that a bell has raised and that are still standing. */
  risen(q) {
    return this.foes.filter(f => !f.dead && f.risen === q.b.k);
  },
  /** Checked a few times a second. A bell tolls only while there is a fight that can be seen from it. */
  bellTick() {
    if (!this.bells?.length) return;
    for (const q of this.bells) {
      const { b } = q;
      if (!(b.n > 0)) continue;
      if (!this.inFight) {
        q.at = 0;
        continue;
      }
      const here = p => p.up && dist(p, q) < NEAR && this.world.los(p, q);
      if (!this.party.some(here) || !this.foes.some(f => !f.dead && f.alert && !f.lost && dist(f, q) < NEAR + 3)) continue;
      if (!q.at) {
        q.at = this.rt + ROUND * EVERY;
        this.hint(
          'bell',
          'The small bell nearby will toll every other round, and each time one more of the dead gets up beside it. Click the bell to strike it. The third strike silences it, and those who rose from it fall.',
        );
        continue;
      }
      if (this.rt < q.at - 0.01) continue;
      q.at = this.rt + ROUND * EVERY;
      if ((b.tolls || 0) < TOLLS) this.tollBell(q);
    }
  },
  tollBell(q) {
    const { b } = q;
    b.k ||= 1 + this.bells.indexOf(q);
    b.tolls = (b.tolls || 0) + 1;
    S.toll(0.4);
    this.sway(q);
    this.fx.ring(b.x, b.z, 2.2, '#9fd0ff', 0.7);
    this.fx.light(b.x, 1.3, b.z, '#9fd0ff', 16, 7, 0.8);
    const an = rnd.f(0, 6.28),
      p = this.risen(q).length < STANDING && this.freeNear(b.x + Math.cos(an) * 1.3, b.z + Math.sin(an) * 1.3);
    if (!p) {
      this.log('The small bell tolls', 'warn');
      return;
    }
    const f = this.spawnFoe({ m: BELLS[this.levelId].m, ...p, alert: true, risen: b.k });
    f.op = 0;
    this.fx.aura(p.x, p.z, '#9fd0ff', 36, 0.6);
    this.fx.dust(p.x, 0.2, p.z, 10);
    this.log(
      `The small bell tolls, and another of the dead gets up. ${b.n > 1 ? `${b.n} strikes` : 'One strike'} would silence it`,
      'warn',
    );
    this.ui.dirty = true;
  },
  /** One strike. It takes the action of a turn, and whoever is asleep nearby hears it. */
  strikeBell(a, q) {
    const { b } = q;
    if (!(b.n > 0) || a.act || !this.mayAct(a, 1)) return false;
    a.path = null;
    a.rotT = Math.atan2(q.x - a.x, q.z - a.z);
    this.begin(a, 'swipe', 0.9, 0.45, () => {
      if (!(b.n > 0)) return;
      b.n--;
      S.clang();
      S.toll(0.15);
      this.fx.shake = Math.max(this.fx.shake, 0.2);
      this.fx.spray(14, { x: b.x, y: 1.1, z: b.z, v: 2.4, dy: 1, c: '#ffd27a', b: 2, s: 0.05, g: 6, life: 0.4 });
      for (const f of [...this.foes])
        if (!f.dead && !f.alert && !f.hold && !f.boss && dist(f, q) < 9 && this.world.los(f, q)) this.alertPack(f);
      this.sway(q, 0.8);
      if (b.n) {
        this.log(`${a.name} strikes the small bell. ${b.n > 1 ? `${b.n} more strikes` : 'One more strike'} will silence it`, 'good');
        if (!this.turns && a.up && !a.order && !a.queue?.length) this.give(a, { k: 'use', o: this.uses.find(u => u.bell === q) });
        return;
      }
      this.quiet(q);
      this.log(`${a.name} strikes the small bell, and it cracks. It will not call anybody again`, 'good');
      this.gainXP(60 * LEVELS[this.levelId].depth);
    });
    return true;
  },
  /** A bell falls silent, and those who rose from it lie down again. */
  quiet(q) {
    q.b.n = 0;
    q.o.rotation.z = 0.5;
    for (const f of this.risen(q)) this.kill(f, null);
    this.ui.dirty = true;
  },
  /** With the abbot, every small bell falls silent. */
  quietAll() {
    for (const q of this.bells || []) if (q.b.n > 0) this.quiet(q);
  },
};

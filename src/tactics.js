// How enemies fight: who they go for, how they move, when they lose their nerve, and what each boss can do.
import * as THREE from 'three';
import { SV } from './rules.js';
import { has } from './talents.js';
import { isA } from '../pixel/classes.js';
import { roll, d, dist, rnd } from './util.js';
import { S } from './audio.js';
import { ROUND, The } from './combat.js';

const SOFT = new Set(['ghoul', 'shadow', 'hound', 'spider', 'gravehound', 'shroud']),
  CLEVER = new Set([
    'gnoll',
    'gnollbow',
    'gnollchief',
    'cultist',
    'ringer',
    'corvane',
    'skelarcher',
    'prior',
    'frost',
    'stoker',
    'hammerman',
    'chainman',
  ]),
  GUARDS = new Set(['skelguard', 'cultist', 'gnoll', 'revenant']),
  DULL = new Set(['zombie', 'monk', 'doorward', 'cube', 'mimic', 'rat', 'tallow', 'heap', 'iron', 'slag', 'cinder', 'jelly']);
const LEADERS = new Set(['gnollchief', 'ringer']),
  RING = { x: 26.5, z: 21.5 };
const VOICE = {
  rat: 'scatter',
  gnoll: 'break and run',
  gnollbow: 'break and run',
  ogre: 'run',
  cultist: 'throw down their courage and run',
  spider: 'draw back into the dark',
  spiderling: 'scatter',
  hound: 'turn tail',
  troll: 'back away',
};

export const Tactics = {
  // ---- choosing somebody to attack ----
  /** How much a creature would rather attack someone else. Lower is more tempting, in units of distance. */
  taste(a, p) {
    let s = 0;
    const k = a.mk,
      casting = p.act?.k === 'cast';
    if (SOFT.has(k) && p.st.ac > 5) s -= 2;
    if (CLEVER.has(k)) {
      if (casting) s -= 3;
      if (p.hp < p.maxhp * 0.4) s -= 1.5;
      if (isA(p.ch, 'mage', 'cleric')) s -= 1;
    }
    if (
      GUARDS.has(k) &&
      this.foes.some(f => !f.dead && f !== a && f.alert && (f.M.ai === 'caster' || f.M.ai === 'archer') && dist(f, p) < 2.6)
    )
      s -= 3;
    if (!DULL.has(k)) {
      let n = 0;
      for (const f of this.foes) if (f !== a && !f.dead && f.target === p && !f.M.range && dist(f, p) < 3) n++;
      if (n > 2) s += (n - 2) * 1.4;
    }
    if (p.buffs.challenge) s -= 9;
    return s;
  },
  /** Where to stand to strike at someone. Creatures with any sense come at their victim from different sides. */
  flank(a, t, D) {
    if (D > 7 || D < 1.6 || DULL.has(a.mk) || a.boss) return t;
    const me = Math.atan2(a.z - t.z, a.x - t.x);
    let near = 0;
    for (const f of this.foes) {
      if (f === a || f.dead || f.target !== t || f.M.range || dist(f, t) > D) continue;
      let q = Math.atan2(f.z - t.z, f.x - t.x) - me;
      q = Math.atan2(Math.sin(q), Math.cos(q));
      if (Math.abs(q) < 0.85) near = near || (q > 0 ? -1 : 1);
    }
    if (!near) return t;
    const R = Math.max(1.05, a.r + t.r + 0.4),
      W = this.world;
    for (const k of [1.3, 2.1]) {
      const q = me + near * k,
        x = t.x + Math.cos(q) * R,
        z = t.z + Math.sin(q) * R;
      if (W.walkable(x, z, 0.22) && W.direct(a.x, a.z, x, z)) return { x, z };
    }
    return t;
  },
  // ---- nerve ----
  /** The dead do not run, and neither do things without minds. */
  cowed(f) {
    return !f.boss && !f.champ && !this.led(f) && !f.M.rank && !['cube', 'mimic', 'jelly'].includes(f.mk) && !!f.M.morale;
  },
  /** Called when an enemy dies. The living may decide that this is not worth it. They roll two ten-sided dice against their morale. */
  nerve(t) {
    const L = this.foes.filter(f => !f.dead && f.alert && this.cowed(f) && !(f.fear > 0) && !f.broke && dist(f, t) < 13);
    if (!L.length) return;
    const F = this.fight,
      gone = F?.gone?.length || 1,
      all = gone + L.length,
      led = L.some(f => LEADERS.has(f.mk) && f.mk !== t.mk),
      lost = LEADERS.has(t.mk);
    if (!lost && gone * 2 < all) return;
    const ran = L.filter(f => {
      if (!lost && f.shaken) return false;
      f.shaken = 1;
      return d(10) + d(10) > f.M.morale + (led ? 3 : 0) - (lost ? 3 : 0) - (L.length === 1 ? 1 : 0);
    });
    if (ran.length) this.rout(ran);
  },
  rout(L) {
    for (const f of L) {
      f.fear = rnd.f(8, 11);
      f.broke = 1;
      f.act = f.path = f.rush = null;
      this.fx.text('flees', f.x, f.rig.height + 0.2, f.z, 'heal');
    }
    const f = L[0],
      many = L.length > 1;
    S.voice(f.M.snd);
    this.log(
      many
        ? `The enemies have lost their nerve, and ${L.length} of them ${VOICE[f.mk] && L.every(q => q.mk === f.mk) ? VOICE[f.mk] : 'run'}`
        : `${The(f)} has lost its nerve, and runs`,
      'good',
    );
  },
  /** A creature that has run far enough goes quiet, unless it can still be seen. */
  settleDown(a) {
    if (a.broke === 1) {
      a.broke = 2;
      if (!this.party.some(p => p.up && dist(p, a) < 7 && this.world.los(a, p))) {
        a.alert = false;
        a.target = null;
        a.home = { x: a.x, z: a.z };
      }
    }
  },

  // ---- warnings on the floor ----
  inDanger(q, x, z, pad = 0.3) {
    const dx = x - q.x,
      dz = z - q.z;
    if (q.len) {
      const al = dx * q.dx + dz * q.dz;
      return al > -pad && al < q.len + pad && Math.abs(dx * q.dz - dz * q.dx) < q.r + pad;
    }
    if (q.half && dx * q.half[0] + dz * q.half[1] < -pad) return false;
    const D = Math.hypot(dx, dz);
    return D < q.r + pad && D > (q.in || 0) - pad;
  },
  /** Marks part of the floor that is about to be struck. `o.in` leaves a safe circle in the middle, and `o.len` makes it a lane. */
  telegraph(x, z, r, life, o = {}) {
    const q = { x, z, r, until: this.time + life, ...o };
    this.danger.push(q);
    const G = o.len
        ? new THREE.PlaneGeometry(r * 2, o.len).rotateX(-Math.PI / 2)
        : o.in
          ? new THREE.RingGeometry(o.in, r, 72).rotateX(-Math.PI / 2)
          : o.half
            ? new THREE.CircleGeometry(r, 48, -Math.PI / 2 - Math.atan2(o.half[1], o.half[0]), Math.PI).rotateX(-Math.PI / 2)
            : new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2),
      m = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ color: '#ff3a10', transparent: true, opacity: 0.2, depthWrite: false }));
    m.position.set(x, 0.05, z);
    if (o.len) {
      m.rotation.y = Math.atan2(o.dx, o.dz);
      m.position.x += (o.dx * o.len) / 2;
      m.position.z += (o.dz * o.len) / 2;
    }
    this.fx.g.add(m);
    q.vis = {
      obj: m,
      l: life,
      life,
      up: t => {
        m.material.opacity = life < Infinity ? 0.1 + t * 0.32 : 0.3 + 0.08 * Math.sin(this.time * 4);
      },
    };
    this.fx.temp.push(q.vis);
    return q;
  },
  /** Takes back whatever a creature was about to do. */
  callOff(a) {
    for (const q of this.danger)
      if (q.by === a) {
        q.until = 0;
        q.vis.l = Math.min(q.vis.l, 0.05);
      }
    this.danger = this.danger.filter(q => q.by !== a);
  },
  /** Steps out of the way of anything marked on the floor. True while doing so. */
  dodge(a) {
    if (a.immobile) return false;
    const g = this,
      W = g.world;
    if (!g.danger.length) {
      a.dodge = 0;
      return false;
    }
    g.danger = g.danger.filter(q => q.until > g.time);
    const hot = (x, z, pad) => g.danger.some(q => g.inDanger(q, x, z, pad));
    if (!hot(a.x, a.z)) {
      a.dodge = 0;
      return false;
    }
    if (!a.dodge) {
      a.dodge = 1;
      a.act = null;
      let b = null;
      for (let r = 0.8; r < 9 && !b; r += 0.6)
        for (let i = 0, o = rnd.f(0, 6.28); i < 14 && !b; i++) {
          const x = a.x + Math.cos(o + i * 0.449) * r,
            z = a.z + Math.sin(o + i * 0.449) * r;
          if (!hot(x, z, 0.55) && W.walkable(x, z) && W.clear(a.x, a.z, x, z)) b = { x, z };
        }
      if (b) a.path = [b];
      else {
        a.dodge = 0;
        return false;
      }
    }
    return true;
  },
  /** Pauses the first two times that something dangerous is about to happen, and says how to deal with it. */
  heed(k, why, more) {
    const H = (this.hints.heed ||= {});
    if ((H[k] || 0) > 1 || this.opt.auto.danger === false || this.turns) return;
    H[k] = (H[k] || 0) + 1;
    this.autoPause(why, more);
  },
  /** Damage that a saving throw halves. */
  scald(p, n, i, what, o) {
    const ok = this.svt(p, i, 0, what);
    if (ok && has(p.ch, 'evasion')) {
      this.fx.text('evaded', p.x, 1.9, p.z, 'heal');
      return 0;
    }
    return this.damage(p, Math.ceil(n * this.diff.dmg * (ok ? 0.5 : 1)), o);
  },
  /** Breaks a spell or a ritual when the one performing it is hurt badly enough. */
  jolt(t, n) {
    const A = t.act;
    if (!A?.brk || A.done || (A.brk -= n) > 0) return;
    t.act = null;
    this.callOff(t);
    this.fx.spell(t.x, 1.4, t.z, '#cfd8ff', 26);
    S.deny();
    this.fx.text('interrupted', t.x, t.rig.height + 0.3, t.z, 'heal');
    this.log(A.broke || `${The(t)} is hurt while casting, and the spell is lost`, 'good');
    if (A.stun) t.buff('stun', A.stun);
  },

  // ---- charging ----
  rush(a, t, o) {
    const g = this,
      dx = t.x - a.x,
      dz = t.z - a.z,
      L = Math.hypot(dx, dz) || 1,
      ux = dx / L,
      uz = dz / L;
    a.path = null;
    a.rotT = Math.atan2(dx, dz);
    const len = o.leap ? L - a.r - t.r - 0.1 : o.len;
    if (o.wind) {
      g.telegraph(a.x, a.z, a.r + 0.35, o.wind, { len, dx: ux, dz: uz, by: a });
      S.voice(a.M.snd);
      g.begin(a, 'raise', o.wind + 0.25, o.wind / (o.wind + 0.25), () => {
        a.act = null;
        a.rush = { dx: ux, dz: uz, left: len, hit: new Set(), ...o };
      });
    } else a.rush = { dx: ux, dz: uz, left: len, hit: new Set(), t, ...o };
    return true;
  },
  rushTick(a, dt) {
    const g = this,
      q = a.rush,
      W = g.world,
      s = Math.min(q.left, q.v * dt),
      x = a.x + q.dx * s,
      z = a.z + q.dz * s;
    q.left -= s;
    a.rotT = Math.atan2(q.dx, q.dz);
    a.vel = q.v;
    q.puff = (q.puff || 0) - dt;
    if (q.puff <= 0) {
      q.puff = 0.06;
      g.fx.dust(a.x, 0.15, a.z, 2);
    }
    if (!W.walkable(x, z, 0.3)) {
      a.rush = null;
      a.vel = 0;
      if (!q.leap) {
        S.boom();
        g.fx.shake = Math.max(g.fx.shake, 0.4);
        g.fx.dust(x, 0.6, z, 16);
        g.smashNear?.(x, z, 1);
        a.buff('stun', q.dazed || 2);
        g.fx.text('stunned', a.x, a.rig.height + 0.2, a.z, 'heal');
        g.log(`${The(a)} runs straight into the wall, and is stunned`, 'good');
      }
      return;
    }
    a.x = x;
    a.z = z;
    if (q.leap) {
      if (q.left <= 0) {
        a.rush = null;
        a.cd = 0;
        a.vel = 0;
        if (q.t?.up) g.tryAttack(a, q.t);
      }
      return;
    }
    for (const p of g.party)
      if (p.up && !q.hit.has(p) && dist(p, a) < a.r + p.r + 0.25) {
        q.hit.add(p);
        S.hit('B');
        g.fx.shake = Math.max(g.fx.shake, 0.3);
        g.log(`${The(a)} runs ${p.name} down`, 'bad');
        g.scald(p, roll(q.dmg), SV.BREATH, 'the charge', { src: a, crit: 1 });
        if (p.up && !g.svt(p, SV.DEATH, 2, 'being knocked down')) {
          p.buff('prone', ROUND * 0.9);
          p.act = null;
        }
        if (!q.through) q.left = Math.min(q.left, 0.6);
      }
    if (q.left <= 0) {
      a.rush = null;
      a.vel = 0;
      a.cd = Math.max(a.cd, 0.7);
    }
  },

  // ---- what ordinary creatures try ----
  /** True if the creature has begun something clever. */
  tactic(a, t, D, los, dt) {
    const g = this,
      k = a.mk;
    a.trick = (a.trick ?? rnd.f(1, 5)) - g.slowly(dt);
    if (a.buffs.pinned || a.trick > 0 || !los || (a.cd > 0.3 && !g.turns)) return false;
    const clear = () => g.world.clear(a.x, a.z, t.x, t.z);
    if (k === 'ogre' && D > 3.4 && D < 8 && clear()) {
      a.trick = rnd.f(11, 16);
      g.log(`${The(a)} lowers its head to charge ${t.name}`, 'warn');
      g.rush(a, t, { wind: 1.15, len: Math.min(9, D + 2.5), v: 11, dmg: '2d6+2' });
      g.heed(
        'charge',
        `${The(a)} is about to charge`,
        `Move ${t.name} out of the lane marked on the floor. A creature that charges into a wall is stunned.`,
      );
      return true;
    }
    if ((k === 'ghoul' || (k === 'hound' && !g.px) || k === 'gravehound') && D > 2.6 && D < 5.6 && clear()) {
      a.trick = rnd.f(7, 11);
      S.voice(a.M.snd);
      g.rush(a, t, { leap: 1, v: 10.5 });
      return true;
    }
    if (k === 'shadow' && !a.buffs.dazzle) {
      a.trick = rnd.f(8, 12);
      const v = g.party.filter(p => p.up && !p.unseen && dist(p, a) < 10).sort((p, q) => p.hp / p.maxhp - q.hp / q.maxhp)[0];
      if (!v) return false;
      const q = v.rot + Math.PI,
        x = v.x + Math.sin(q) * 1.05,
        z = v.z + Math.cos(q) * 1.05;
      if (!g.world.walkable(x, z, 0.22)) return false;
      const puff = () =>
        g.fx.spray(22, {
          smoke: 1,
          x: a.x,
          y: 0.8,
          z: a.z,
          sp: 0.3,
          v: 0.6,
          c: '#0a0c14',
          c1: '#04050a',
          b1: 1,
          s: 0.5,
          s1: 1.1,
          life: 0.9,
          a: 0.6,
        });
      puff();
      a.x = x;
      a.z = z;
      a.path = null;
      a.target = v;
      a.op = 0.1;
      puff();
      S.cold();
      g.log(`${The(a)} slips through the dark and rises behind ${v.name}`, 'warn');
      return true;
    }
    if (k === 'gnollchief') {
      const L = g.foes.filter(f => !f.dead && f !== a && f.M.snd === 'gnoll' && dist(f, a) < 10);
      if (!L.length) return false;
      a.trick = 15;
      g.begin(a, 'raise', 1, 0.4, () => {
        S.voice('gnoll', 1);
        g.fx.ring(a.x, a.z, 6, '#ff9a4a', 0.7);
        for (const f of L)
          if (!f.dead) {
            f.fear = 0;
            f.broke = 0;
            f.alert = true;
            f.target ||= a.target;
            f.buff('haste', 6);
          }
        g.log(`${The(a)} howls, and the pack comes on faster`, 'warn');
      });
      return true;
    }
    if (k === 'ringer') {
      const L = g.foes.filter(f => !f.dead && f.mk === 'cultist' && dist(f, a) < 9 && !f.buffs.haste);
      if (L.length < 2) return false;
      a.trick = 16;
      g.begin(a, 'raise', 1.1, 0.5, () => {
        S.toll(0.35);
        g.fx.ring(a.x, a.z, 5, '#ffb060', 0.7);
        for (const f of L)
          if (!f.dead) {
            f.fear = 0;
            f.buff('haste', 6);
            g.fx.aura(f.x, f.z, '#ffb060', 14);
          }
        g.log(`${The(a)} strikes a hand bell, and the Bell-Sworn fight like people possessed`, 'warn');
      });
      a.act.brk = 1;
      return true;
    }
    return false;
  },

  // ---- bosses ----
  /** How many stages a fight with this boss has, and the parts of its health at which they change. */
  stages(a) {
    if (this.marker(a)) return [0.5];
    // By the rules of the pixel version, Old Marrow only hits hard and heals: see `mend` and `fells`.
    if (this.px && a.mk === 'grummoch') return [];
    return { founder: [0.8, 0.55, 0.28], corvane: [0.8, 0.55, 0.3], grummoch: [0.35] }[a.mk] || [0.66, 0.33];
  },
  stageOf(a) {
    return a.mk === 'grummoch' ? (a.frenzy ? 2 : 1) : (a.phase || 0) + 1;
  },
  /** True if the boss has begun something. */
  bossTactic(a, t, D, los, dt) {
    const g = this;
    if (g.px && a.mk === 'grummoch') return false;
    if (g.marker(a)) {
      if (!a.rooted) return false;
      a.path = null;
      if (g.turns) g.turns.left = 0;
      return !g.turns && D > a.r + t.r + 1.2;
    }
    const f = a.hp / a.maxhp,
      T = (a.timers ||= { a: rnd.f(5, 7), b: rnd.f(9, 12) });
    T.a -= g.slowly(dt);
    T.b -= g.slowly(dt);
    const near = r => g.party.filter(p => p.up && dist(p, a) < r);
    if (a.mk === 'prior' && T.a <= 0 && near(6).length) {
      T.a = 13;
      g.telegraph(a.x, a.z, 3.7, 2.3, { by: a });
      S.cold();
      g.begin(a, 'raise', 2.6, 0.88, () => {
        S.cold();
        S.toll(0.3);
        g.fx.ring(a.x, a.z, 3.7, '#9fd0ff', 0.7);
        g.fx.aura(a.x, a.z, '#9fd0ff', 60, 3);
        for (const p of g.party)
          if (p.up && dist(p, a) < 3.7) {
            g.damage(p, Math.ceil(roll('1d8') * g.diff.dmg), { src: a });
            if (p.up && !p.st.free && !p.buffs.freeact && !g.svt(p, SV.SPELL, 1, 'the litany')) {
              p.buff('held', 2.6);
              g.fx.text('held', p.x, 1.9, p.z, 'warn');
            }
          }
      });
      Object.assign(a.act, { brk: 12, stun: 2.4, broke: 'Prior Aldous loses his place in the litany, and stands there helpless' });
      g.log('Prior Aldous begins to intone the litany of the dead', 'warn');
      g.ui.turn?.('The litany of the dead', 'Get out of the circle, or hurt him badly enough to interrupt him.', 3);
      g.heed(
        'litany',
        'Prior Aldous has begun a litany',
        'Anyone still inside the circle when he finishes may be unable to move. Get away from him, or hurt him badly enough to break his concentration.',
      );
      return true;
    }
    if (a.mk === 'grummoch') {
      if (f < 0.35 && !a.frenzy) {
        a.frenzy = 1;
        S.roar();
        g.fx.shake = 0.5;
        a.buff('haste', 999);
        g.log('Old Marrow is dying, and it knows it. It goes mad with rage', 'warn');
        g.ui.turn?.(
          'Old Marrow goes mad with rage',
          'It now moves and attacks twice as fast. Pull the wounded back, and finish it quickly.',
          9,
        );
        g.begin(a, 'raise', 1.1, 0.5, () => {});
        return true;
      }
      if (T.a <= 0 && D > 3.2 && D < 11 && los && g.world.clear(a.x, a.z, t.x, t.z)) {
        T.a = a.frenzy ? 7 : 10;
        g.log(`Old Marrow paws at the ground and fixes its eyes on ${t.name}`, 'warn');
        g.ui.turn?.('Old Marrow is about to charge', 'Leave the marked lane. If it runs into a wall, it is stunned.', 3);
        g.rush(a, t, { wind: 1.35, len: 13, v: 13, dmg: '3d6+4', through: 1, dazed: 3.6 });
        g.heed(
          'marrow',
          'Old Marrow is about to charge',
          'Get everybody out of the lane marked on the floor. If the beast runs into a wall, it is stunned for several seconds, and you can hit it as hard as you like.',
        );
        return true;
      }
      if (T.b <= 0 && near(2.9).length > 1) {
        T.b = 10;
        g.telegraph(a.x, a.z, 3.1, 1.25, { by: a });
        g.begin(a, 'raise', 1.5, 0.84, () => {
          S.boom();
          g.fx.shake = 0.6;
          g.fx.dust(a.x, 0.3, a.z, 26);
          g.fx.ring(a.x, a.z, 3.1, '#c8a880', 0.4);
          for (const p of g.party)
            if (p.up && dist(p, a) < 3.1) {
              g.scald(p, roll('2d8+2'), SV.BREATH, 'the blow', { src: a });
              if (p.up && !g.svt(p, SV.DEATH, 2, 'being knocked down')) p.buff('prone', ROUND * 0.8);
            }
        });
        g.log('Old Marrow raises both fists above its head', 'warn');
        g.ui.turn?.('Old Marrow raises both fists', 'Step out of the circle before they come down.', 2.5);
        return true;
      }
    }
    if (a.mk === 'corvane' && T.a <= 0 && near(2.3).length) {
      let b = null,
        bs = 0;
      for (let i = 0; i < 40; i++) {
        const q = rnd.f(0, 6.28),
          r = rnd.f(4, 9),
          x = a.x + Math.cos(q) * r,
          z = a.z + Math.sin(q) * r;
        if (!g.world.walkable(x, z) || !g.world.los(a, { x, z })) continue;
        const s = Math.min(...g.party.filter(p => p.up).map(p => Math.hypot(p.x - x, p.z - z)));
        if (s > bs) {
          bs = s;
          b = { x, z };
        }
      }
      T.a = 9;
      if (b && bs > 3.5) {
        S.magic();
        g.fx.spray(40, { x: a.x, y: 1, z: a.z, v: 1.4, c: '#ffb060', b: 2, s: 0.12, life: 0.7 });
        g.fx.bolt(a.aim(), new THREE.Vector3(b.x, 1, b.z), '#ffb060', 0.3);
        a.x = b.x;
        a.z = b.z;
        a.path = null;
        a.op = 0.1;
        g.fx.aura(b.x, b.z, '#ffb060', 30);
        g.log('Abbot Corvane disappears, and stands somewhere else', 'warn');
        g.ui.turn?.('Abbot Corvane has moved', 'Go after him before he casts again. He steps away only when somebody is close to him.', 5);
        return true;
      }
    }
    if (a.mk === 'founder' && a.phase > 0 && g.levelId === 'l6' && T.b <= 0 && a.spec > 1.5) {
      T.b = f < 0.4 ? 13 : 17;
      const outer = (a.ring = !a.ring),
        o = outer ? { in: 4.6, by: a } : { by: a },
        r = outer ? 13.2 : 4.9;
      g.telegraph(RING.x, RING.z, r, 3.1, o);
      S.toll(0.7);
      g.world.toll?.(0.1);
      g.begin(a, 'raise', 3.4, 0.92, () => {
        S.boom();
        g.fx.shake = 0.7;
        for (let i = 0; i < 26; i++) {
          const q = (i / 26) * 6.283,
            R = outer ? (i % 2 ? 7 : 11) : i % 2 ? 1.6 : 3.6;
          g.fx.spray(9, {
            x: RING.x + Math.cos(q) * R,
            y: 0.1,
            z: RING.z + Math.sin(q) * R,
            v: 0.5,
            dy: 3.2,
            sp: 0.5,
            c: '#ffb050',
            c1: '#a01c04',
            b: 2.2,
            s: 0.5,
            s1: 0.1,
            life: 0.7,
          });
        }
        g.fx.light(RING.x, 1.5, RING.z, '#ff7a2a', 160, 18, 0.7);
        for (const p of g.party)
          if (p.up && g.inDanger({ x: RING.x, z: RING.z, r, in: o.in }, p.x, p.z, 0))
            g.scald(p, roll('5d6'), SV.BREATH, 'the burning circle', { src: a, type: 'fire' });
      });
      g.log(
        outer ? 'The outer circles begin to burn. Get to the middle!' : 'The inner circle begins to burn. Get out of the middle!',
        'warn',
      );
      g.ui.turn?.(
        outer ? 'The outer circles are about to burn' : 'The inner circle is about to burn',
        outer ? 'Bring everybody into the middle.' : 'Get everybody out of the middle.',
        3.6,
      );
      g.heed(
        'rings',
        outer ? 'The outer circles are about to burn' : 'The inner circle is about to burn',
        outer ? 'Bring everybody inside the smallest circle, in the middle of the floor.' : 'Get everybody outside the smallest circle.',
      );
      return true;
    }
    return false;
  },
  /** Companions beside somebody with the Shield Wall talent are harder to hit. */
  wall() {
    for (const w of this.party)
      if (w.up && has(w.ch, 'shieldwall') && w.ch.equip.off?.base && !w.st.offhand)
        for (const p of this.party)
          if (p !== w && p.up && dist(p, w) < 1.9) {
            if (p.buffs.wall) p.buffs.wall.t = 0.5;
            else p.buff('wall', 0.5);
          }
  },
  /** Corvane is held up by the dead he has called. */
  warded(t) {
    return !this.px && t.mk === 'corvane' && this.foes.some(f => f.called && !f.dead);
  },

  // ---- introductions ----
  /** The first sight of a boss: the camera goes to it, and everything else waits. Any key or click ends it. */
  introduce(a) {
    if (!a.boss || this.flag('met_' + a.mk)) return;
    this.set('met_' + a.mk, 1);
    if (!this.world.sees(a.x, a.z) && dist(a, this.hero) > 14) return;
    this.intro = { a, t: 0, n: 3.4 };
    this.mouse.down = this.mouse.rdown = false;
    a.act = null;
    a.rotT = Math.atan2(this.hero.x - a.x, this.hero.z - a.z);
    this.begin(a, 'raise', 2.4, 2, null);
    this.fx.light(a.x + 2.2, a.rig.height + 1.2, a.z + 1.4, '#ffd2a4', this.levelId === 'l2' ? 14 : 60, 10, 0.9);
    this.fx.light(a.x - 2, 1.4, a.z - 1.6, '#7fa0ff', this.levelId === 'l2' ? 12 : 34, 7, 0.9);
    this.ui.reveal?.(a);
  },
  introTick(rdt) {
    const q = this.intro;
    if (!q) return;
    const a = q.a;
    q.t += rdt;
    if (a.act) {
      a.act.t = Math.min(1, a.act.t + rdt / a.act.dur);
      if (a.act.t >= 1) a.act = null;
    }
    if (q.t >= q.n || a.dead) this.endIntro();
  },
  endIntro() {
    const q = this.intro;
    if (!q) return;
    this.intro = null;
    if (q.a.act?.at === 2) q.a.act = null;
    this.ui.reveal?.(null);
  },

  // ---- skills that come from talents ----
  talentSkill(a, id, at, cd) {
    const g = this,
      F = g.fx;
    if (id === 'challenge') {
      if (!cd('challenge', 18)) return false;
      g.begin(a, 'raise', 0.8, 0.35, () => {
        S.roar();
        F.ring(a.x, a.z, 6, '#ffcf80', 0.6);
        a.buff('challenge', 8);
        let n = 0;
        for (const f of g.foes)
          if (!f.dead && f.alert && dist(f, a) < 6.5 && !(f.fear > 0)) {
            f.target = a;
            f.think = 2;
            n++;
          }
        g.log(`${a.name} challenges every enemy in sight${n ? '' : ', but nobody answers'}`, 'spell');
      });
      return true;
    }
    if (id === 'smoke') {
      if (!cd('smoke', 26)) return false;
      S.fire();
      F.spray(70, {
        smoke: 1,
        x: a.x,
        y: 0.4,
        z: a.z,
        sp: 0.5,
        v: 1.2,
        c: '#5a5a60',
        c1: '#2a2a2e',
        b1: 1,
        s: 0.6,
        s1: 1.8,
        life: 1.9,
        a: 0.5,
        drag: 2,
      });
      a.act = null;
      a.buff('stealth', 14);
      for (const f of g.foes)
        if (f.target === a) {
          f.target = null;
          f.think = 0.5;
        }
      g.log(`${a.name} vanishes in a cloud of smoke`, 'spell');
      return true;
    }
    if (id === 'sanctuary') {
      if (!cd('sanctuary', 30)) return false;
      g.begin(a, 'raise', 1, 0.4, () => {
        S.turn();
        F.ring(a.x, a.z, 3, '#ffe9b0', 0.9);
        g.zones.push({ k: 'holy', x: a.x, z: a.z, r: 3, t: 10, acc: 0 });
        g.log(`${a.name} makes the ground holy`, 'spell');
      });
      return true;
    }
    if (id === 'blink') {
      const x0 = at?.x ?? a.x,
        z0 = at?.z ?? a.z,
        D = Math.hypot(x0 - a.x, z0 - a.z),
        k = Math.min(1, 7 / (D || 1)),
        p = g.freeNear(a.x + (x0 - a.x) * k, a.z + (z0 - a.z) * k);
      if (!p || D < 0.5 || !g.world.los(a, p)) {
        if (a === g.lead) g.warn('You cannot blink to that place');
        return false;
      }
      if (!cd('blink', 14)) return false;
      S.magic();
      F.spell(a.x, 1, a.z, '#a9c4ff', 30);
      a.x = p.x;
      a.z = p.z;
      a.path = null;
      F.spell(a.x, 1, a.z, '#a9c4ff', 30);
      for (const f of g.foes) if (f.target === a && dist(f, a) > 4) f.think = 0;
      return true;
    }
    return g.featSkill(a, id, at, cd);
  },
};

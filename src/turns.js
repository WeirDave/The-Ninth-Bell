// Turn-based fights. Everyone rolls initiative at the start of a round, and then acts alone: one move and one action each.
// The game's clock keeps running, so that blows and spells can be seen, but anything measured in rounds changes only when somebody's turn comes round.
// g.turns = { n: round, order: [{ a, roll, init }], i, cur, phase, left: seconds of walking, acted, swings, t, still }
import { CANTRIPS } from './data.js';
import { METHODS, methodOf } from './methods.js';
import { ROUND, the } from './combat.js';
import { d } from './util.js';
import { S } from './audio.js';

/** Everything that somebody has to wait for before using it again. */
export const WAITS = [
  'turnCd',
  'stealthCd',
  'knockCd',
  'sweepCd',
  'trapsCd',
  'trackCd',
  ...CANTRIPS.map(k => k + 'Cd'),
  'challengeCd',
  'smokeCd',
  'sanctuaryCd',
  'blinkCd',
  'pinCd',
  'volleyCd',
  'smiteCd',
  'surgeCd',
  'miracleCd',
  'lightCd',
];
const EPS = 0.02;
export const MODES = {
  turns: {
    n: 'Turn-based',
    d: 'Everybody takes a turn, in an order decided by a roll of the dice. You choose every move and every attack for the whole party.',
  },
  free: {
    n: 'Free-flowing',
    d: 'The fight runs without stopping. You command one character, and the others follow the rules you give them.',
  },
};

export const Turns = {
  turnHint:
    'In a turn, a character can move once and act once. Click the floor to move, click an enemy to attack, and then press "End turn". If you are not sure what to do, press "Decide for me". "Defend" makes a character harder to hit until their next turn.',
  // ---- questions ----
  /** Time as the rules count it: by rounds in a turn-based fight, and by the clock otherwise. */
  get rt() {
    const T = this.turns;
    return T ? T.t0 + T.n * ROUND : this.time;
  },
  /** How much of this frame counts towards waits and effects. Nothing does during a turn-based fight. */
  slowly(dt) {
    return this.turns ? 0 : dt;
  },
  /** The character whose turn it is, if the player is to decide what they do. */
  get mover() {
    const T = this.turns;
    return T?.phase === 'act' && T.cur?.side === 'party' && T.cur.up && !T.auto ? T.cur : null;
  },
  /** Whether somebody may still take the one action of their turn. `say` tells the player why not. */
  mayAct(a, say, id) {
    const T = this.turns;
    if (!T) return true;
    if (T.cur !== a || T.phase !== 'act') {
      if (say) this.warn(this.notYet(a));
      return false;
    }
    if (this.costless(a, id)) return true;
    if (T.acted && !this.renewTurn(a)) {
      if (say) this.warn(`${a.name} has already acted this turn`);
      return false;
    }
    const no = this.narrowed(id);
    if (no) {
      if (say) this.warn(no);
      return false;
    }
    return true;
  },
  /** A potion takes no action, but nobody can drink more than one in a turn. */
  mayDrink(a) {
    const T = this.turns;
    if (!T) return true;
    if (T.cur !== a || T.phase !== 'act') {
      this.warn(this.notYet(a));
      return false;
    }
    if (T.drank) {
      this.warn(`${a.name} can drink only one potion in a turn`);
      return false;
    }
    return true;
  },
  /** Whether another blow is left. Somebody who can strike twice in a round may split the blows between two enemies. */
  mayStrike(a) {
    const T = this.turns;
    return !T || (T.cur === a && T.phase === 'act' && T.only !== 'can' && (!T.acted || T.swings > 0 || this.renewTurn(a)));
  },
  notYet(a) {
    const c = this.turns?.cur;
    return !c || c === a ? 'Wait a moment' : c.side === 'party' ? `It is ${c.name}'s turn` : `Wait until ${the(c)} has finished`;
  },
  /** Attacks this round. Three attacks in two rounds means one, and then two. */
  swingsNow(a) {
    const T = this.turns,
      M = a.M,
      b = a.buffs,
      k = a.ch ? a.st.apr * (METHODS[methodOf(a.ch)].rate || 1) : (M.apr || 1) * (b.haste ? 2 : 1) * (b.slow ? 0.5 : 1),
      n = Math.floor(k * T.n + 1e-6) - Math.floor(k * (T.n - 1) + 1e-6);
    return a.ch ? Math.max(1, n) : n;
  },
  /** How far somebody can still walk this turn, in tiles. */
  walkLeft(a) {
    const T = this.turns;
    return T && T.cur === a ? Math.max(0, T.left) * this.speed(a) : 0;
  },

  // ---- the course of a fight ----
  startTurns() {
    if (this.turns || this.mode !== 'turns' || !this.fight) return;
    const F = this.fight,
      T = (this.turns = {
        n: 0,
        order: [],
        i: -1,
        cur: null,
        phase: 'settle',
        left: 0,
        acted: 0,
        swings: 0,
        t: 0,
        still: 0,
        stamp: 0,
        stuck: 0,
        t0: this.time,
        seen: 0,
        first: F.first,
        side: F.side,
        // Whoever leads the party. Everybody is chosen once in a round, and afterwards it would be led by whoever came last.
        led: this.lead,
      });
    for (const p of this.party) {
      p.order = p.pend = p.path = p.hunt = null;
      p.queue = [];
      p.kb = 0;
      p.holdT = 0;
      p.dodge = 0;
    }
    for (const f of [...this.foes, ...this.thralls]) f.path = null;
    this.aim = null;
    this.mouse.down = this.mouse.rdown = false;
    T.wait = 0.4;
    this.ui.dirty = true;
    this.hint('turns', this.turnHint, true);
  },
  stopTurns() {
    const T = this.turns;
    if (!T) return;
    for (const f of [...this.foes, ...this.thralls, ...this.party])
      if (f.act?.cap !== undefined) {
        f.act = null;
        this.callOff(f);
      }
    for (const p of this.party) {
      p.order = p.pend = p.path = null;
      p.kb = 0;
    }
    this.turns = null;
    this.aim = null;
    this.ui.dirty = true;
    if (T.led?.up) this.select(T.led);
  },
  newRound() {
    const T = this.turns;
    T.n++;
    T.i = -1;
    for (const z of this.zones) z.t -= ROUND;
    const L = [
      ...this.party.filter(p => !p.dead),
      ...this.thralls.filter(f => !f.dead),
      ...this.foes.filter(f => !f.dead && f.alert && !f.lost),
    ];
    T.order = L.map(a => {
      const roll = d(10);
      return {
        a,
        roll,
        init: roll + this.quickness(a) - (T.n === 1 ? (a === T.first ? 20 : 0) + (T.side === (a.foe ? 'foe' : 'party') ? 40 : 0) : 0),
      };
    }).sort((p, q) => p.init - q.init || (p.a.foe ? 1 : 0) - (q.a.foe ? 1 : 0));
    if (T.n > 1) this.log(`Round ${T.n}`, 'round');
    this.ui.dirty = true;
  },
  /** What is added to the initiative roll, for which low is good: the speed of the weapon, or the size of the creature. */
  quickness(a) {
    const b = a.buffs;
    return (a.ch ? a.st.w.sf || 1 : a.M.size === 'L' ? 6 : 4) - (b.haste ? 2 : 0) + (b.slow ? 2 : 0);
  },
  /** Enemies that have just noticed the party act at the end of the round. */
  latecomers() {
    const T = this.turns;
    for (const f of [...this.foes, ...this.thralls])
      if (!f.dead && (f.alert || f.side === 'ally') && !f.lost && !T.order.some(o => o.a === f)) {
        T.order.push({ a: f, roll: 0, init: 99 });
        this.ui.dirty = true;
      }
  },
  nextTurn() {
    const T = this.turns;
    if (!T.n) this.newRound();
    this.latecomers();
    do {
      if (++T.i >= T.order.length) {
        this.newRound();
        T.i = 0;
      }
    } while (T.order.length && (T.order[T.i].a.dead || (T.order[T.i].a.foe && !this.foes.includes(T.order[T.i].a))));
    const a = T.order[T.i]?.a;
    if (!a) return this.stopTurns();
    Object.assign(T, {
      cur: a,
      phase: 'act',
      left: ROUND,
      acted: 0,
      swings: 0,
      again: 0,
      only: null,
      cleave: 0,
      t: 0,
      still: 0,
      auto: 0,
      duck: 0,
      drank: 0,
      wait: 0,
      stuck: 0,
    });
    T.stamp++;
    a.path = a.order = a.pend = null;
    a.cd = 0;
    a.unbuff('defend');
    this.ui.dirty = true;
    if (a.side === 'party') {
      for (const k of WAITS)
        if (a[k] > 0) {
          a[k] -= ROUND;
          if (a[k] < EPS) a[k] = 0;
        }
      if (!a.up) {
        T.wait = 0.1;
        return;
      }
      if (a.immobile) {
        this.log(`${a.name} cannot act this turn`, 'warn');
        T.wait = 0.8;
        return;
      }
      this.select(a);
      if (T.n === 1) this.firstLight(a);
      if (this.danger.some(q => this.inDanger(q, a.x, a.z))) this.warn(`${a.name} is standing where a blow is about to land`);
      return;
    }
    if (a.boss) this.ui.turnEnd = 0;
    for (const k of ['spec', 'trick']) if (a[k] > 0) a[k] -= ROUND;
    if (a.fear > 0 && (a.fear -= ROUND) < ROUND * 0.4) {
      a.fear = 0;
      this.settleDown(a);
    }
    if (a.timers) {
      a.timers.a -= ROUND;
      a.timers.b -= ROUND;
    }
    a.think = a.repath = 0;
    if (a.immobile) T.wait = this.world.sees(a.x, a.z) ? 0.5 : 0.05;
    if (a.act?.cap !== undefined) {
      const A = a.act;
      delete A.cap;
      A.t = Math.max(A.t, A.at - 0.4 / A.dur);
      T.acted = 1;
      for (const q of this.danger)
        if (q.by === a) {
          q.held = 0;
          q.until = this.time + (A.at - A.t) * A.dur + 0.1;
          q.vis.l = q.until - this.time;
        }
    }
  },
  /** The player has finished with this character. */
  endTurn() {
    const a = this.mover;
    if (!a || this.paused || this.modal) return false;
    if (a.act || a.pend) return false;
    this.finish();
    return true;
  },
  /** Spends the action on guarding, which also ends the turn. It lasts until this character's next turn begins, so it covers every enemy in between. */
  defend() {
    const a = this.mover;
    if (!a || this.paused || this.modal || a.act || a.pend || !this.mayAct(a, 1)) return false;
    this.turns.acted = 1;
    a.buff('defend', ROUND);
    S.clang();
    this.fx.shell(a, 0.75, '#c9d6e6', 0.9, 0, 0.9);
    this.fx.text('defending', a.x, 1.9, a.z, 'heal');
    this.log(`${a.name} takes a defensive stance`, 'good');
    this.finish();
    return true;
  },
  finish() {
    const T = this.turns,
      a = T.cur;
    T.phase = 'end';
    T.wait = a.foe ? 0.12 : 0.05;
    a.path = a.order = null;
    a.kb = 0;
    this.aim = null;
    this.ui.dirty = true;
  },
  /** Lets a character decide for themselves what to do with the rest of this turn. */
  handOver() {
    const a = this.mover;
    if (!a || a.act) return;
    this.turns.auto = 1;
    // A potion takes no action, and whoever asks for this does not know that it is time for one.
    if (!this.turns.drank && a.hp < a.maxhp / 3 && this.pack.some(i => i.base === 'potion' && ['heal', 'xheal'].includes(i.sub)))
      this.quaff(a);
    a.order = a.path = null;
    a.think = 0;
    a.kb = 0;
    this.aim = null;
    this.ui.dirty = true;
  },
  /** True while a blow, a spell or an arrow has still to land. */
  busy() {
    return (
      this.fx.proj.length > 0 ||
      this.tasks.some(q => q.at < this.time + 2) ||
      this.live.some(a => !a.npc && ((a.act && a.act.cap === undefined) || a.rush || a.offT > 0))
    );
  },

  // ---- one frame ----
  turnTick(dt) {
    const T = this.turns,
      c = T.cur,
      x = c?.x,
      z = c?.z;
    for (const a of [...this.party, ...this.foes, ...this.thralls]) if (!a.dead) this.tickActor(a, dt, 0);
    if (this.turns !== T) return;
    if (this.danger.length) this.danger = this.danger.filter(q => q.until > this.time);
    for (const q of [...this.danger])
      if (q.held) {
        if (!q.by || q.by.dead || !q.by.act) this.callOff(q.by);
        else q.vis.l = q.vis.life * (this.still ? 0.55 : 0.45 + 0.2 * Math.sin(this.time * 3.2));
      }
    this.turnStep(dt);
    if (this.turns !== T) return;
    for (const a of this.live) {
      if (a !== T.cur && !a.npc) a.path = null;
      this.move(a, dt);
    }
    this.separate(dt);
    if (
      c &&
      c === T.cur &&
      T.phase === 'act' &&
      !c.rush &&
      Math.hypot(c.x - x, c.z - z) > this.speed(c) * dt * 0.3 &&
      c.path !== undefined
    ) {
      if (c.vel > 0.4) {
        T.left -= dt;
        T.still = 0;
        for (const f of this.foes)
          if (!f.dead && !f.alert && Math.hypot(f.x - c.x, f.z - c.z) < 30) {
            this.aiFoe(f, dt);
            f.path = null;
          }
      }
      if (T.left <= 0) {
        T.left = 0;
        c.path = null;
      }
    }
    this.tickZones(dt);
    this.senses(dt);
  },
  turnStep(dt) {
    const T = this.turns,
      a = T.cur;
    T.t += dt;
    if (T.wait > 0) {
      T.wait -= dt;
      if (T.wait > 0) return;
      if (T.phase === 'act' && (!a?.up || a.immobile)) {
        this.finish();
        T.wait = 0;
      }
    }
    if (this.busy()) {
      T.stuck += dt;
      if (T.stuck > 7) {
        T.stuck = 0;
        for (const q of this.live) if (q.act?.cap === undefined) ((q.act = null), (q.offT = 0), (q.rush = null));
      }
    } else T.stuck = 0;
    if (T.phase === 'settle') {
      for (const f of this.foes) if (f.rush && !f.dead) this.rushTick(f, dt);
      if (!this.busy()) this.nextTurn();
      return;
    }
    if (T.phase === 'end') {
      if (this.busy()) return;
      T.phase = 'after';
      if (a && !a.dead) {
        this.tickActor(a, 0, ROUND);
        if (this.turns !== T) return;
      }
      T.wait = a?.foe ? 0.1 : 0.05;
      return;
    }
    if (T.phase === 'after') {
      if (!this.busy()) this.nextTurn();
      return;
    }
    // A creature caught by a web in the middle of a leap falls out of it. Otherwise everyone would wait for a leap that never lands.
    if (!a || !a.up || a.immobile) {
      if (a) a.rush = null;
      if (!this.busy()) this.finish();
      return;
    }
    if (a.side === 'party' && !T.auto) return this.myTurn(a, dt);
    const n = a.foe && !this.world.sees(a.x, a.z) ? 4 : 1;
    for (let i = 0; i < n && this.turns === T && T.phase === 'act'; i++) {
      if (i) {
        this.move(a, dt);
        T.left -= dt;
      }
      this.theirTurn(a, dt);
    }
  },
  /** A turn that the player is playing. */
  myTurn(a, dt) {
    const T = this.turns;
    if (a.pend && !a.act) a.pend = null;
    if (a === this.lead && !a.act && T.left > 0) this.steer(a, dt);
    else if (a.kb) {
      a.kb = 0;
      a.path = null;
    }
    if (a.order) this.orderTick(a, dt);
    if (T.acted && T.swings < 1 && !a.pend && !this.busy()) this.renewTurn(a);
    const done = T.acted && T.swings < 1 && T.left < ROUND * 0.08;
    T.still = done && !a.act && !a.order && !a.pend && !this.busy() ? T.still + dt : 0;
    if (T.still > 0.35) this.finish();
  },
  /** A turn played by an enemy, by a charmed creature, or by a companion who has been left to decide. */
  theirTurn(a, dt) {
    const T = this.turns;
    if (T.t > 14) {
      a.act = a.rush = null;
      return this.finish();
    }
    if (a.act || a.rush || a.offT > 0) {
      T.still = 0;
      if (a.rush && a.foe) this.aiFoe(a, dt);
      return;
    }
    if (this.fx.proj.length) return;
    if (T.acted && T.swings < 1) this.renewTurn(a);
    const spent = T.acted && T.swings < 1;
    if (spent) return this.finish();
    T.still += dt;
    if (a.side === 'party') {
      if (this.danger.length && T.left > 0 && (!T.duck || a.path?.length)) {
        T.duck = 1;
        if (this.dodge(a)) return;
      }
      a.dodge = 0;
      this.aiAlly(a, dt);
      if (
        !a.act &&
        !a.path?.length &&
        !(a.target && !a.target.dead) &&
        a !== this.hero &&
        T.left > 0 &&
        a.repath <= 0 &&
        Math.hypot(a.x - this.hero.x, a.z - this.hero.z) > 4
      ) {
        a.repath = 0.5;
        this.goto(a, this.hero);
      }
    } else if (a.foe) this.aiFoe(a, dt);
    else this.aiThrall(a, dt);
    if (this.turns !== T || T.cur !== a) return;
    if (T.left <= 0) a.path = null;
    if (a.act && !a.act.done && this.danger.some(q => q.by === a && !q.held)) {
      a.act.cap = a.act.at * 0.6;
      T.acted = 1;
      T.swings = 0;
      for (const q of this.danger)
        if (q.by === a) {
          q.held = 1;
          q.until = Infinity;
        }
      this.finish();
      return;
    }
    if (T.still > (T.left <= 0 ? 0.12 : a.fear > 0 ? 0.3 : 0.8)) this.finish();
  },
  /** Called when somebody runs out of movement before they could do what they were told. */
  fallShort(a, o) {
    a.order = a.path = null;
    const t = o.t || o.at?.target;
    this.warn(t ? `${a.name} cannot reach ${the(t)} this turn` : `${a.name} cannot get that far this turn`);
    this.ui.dirty = true;
  },

  // ---- where somebody can walk ----
  /** The tiles that can be reached this turn, as a map from tile number to distance. Worked out again only when something has changed. */
  reachable(a) {
    const W = this.world,
      L = this.walkLeft(a),
      key = [a.id, a.x.toFixed(1), a.z.toFixed(1), L.toFixed(1), W.doors.filter(o => o.isOpen).length].join();
    if (this.rcK === key) return this.rc;
    this.rcK = key;
    const out = (this.rc = new Map());
    if (L < 0.4) return out;
    const w = W.map.w,
      sx = Math.floor(a.x),
      sz = Math.floor(a.z),
      Q = [[Math.hypot(sx + 0.5 - a.x, sz + 0.5 - a.z) * 0.5, sx, sz]];
    out.set(sz * w + sx, 0);
    const ok = (x, z) => {
      const o = W.doorAt.get(W.map.i(x, z));
      return (W.walkable(x + 0.5, z + 0.5, 0.22) || (o && !o.locked && !o.hidden)) && !!W.known[W.map.i(x, z)];
    };
    while (Q.length) {
      let k = 0;
      for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[k][0]) k = i;
      const [c, x, z] = Q.splice(k, 1)[0];
      if (c > (out.get(z * w + x) ?? 1e9) + 1e-6 && c > 0.75) continue;
      for (let i = -1; i < 2; i++)
        for (let j = -1; j < 2; j++) {
          if (!i && !j) continue;
          const X = x + i,
            Z = z + j,
            n = c + (i && j ? 1.4142 : 1);
          if (
            X < 0 ||
            Z < 0 ||
            X >= w ||
            n > L + 0.2 ||
            n >= (out.get(Z * w + X) ?? 1e9) ||
            !ok(X, Z) ||
            (i && j && !(ok(x + i, z) && ok(x, z + j)))
          )
            continue;
          out.set(Z * w + X, n);
          Q.push([n, X, Z]);
        }
    }
    return out;
  },
  /** A few words on what is left of this turn. */
  turnText(a) {
    const T = this.turns;
    if (!T || T.cur !== a) return '';
    const n = T.swings;
    return `${Math.round((this.walkLeft(a) * 6) / 5) * 5} feet to move, ${T.only === 'can' ? 'one cantrip' : !T.acted ? (T.again ? 'two actions' : 'one action') : n > 0 ? (n > 1 ? `${n} more blows` : 'one more blow') : 'no action left'}`;
  },
};

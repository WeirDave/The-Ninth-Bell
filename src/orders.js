// Commanding the party: who is selected, what each of them has been told to do, and when the game pauses by itself.
// An order is { k: 'move' | 'attack' | 'use' | 'cast' | 'skill', p } where `p` marks one given while paused.
import { SPELLS } from './data.js';
import { SKILLS, skillsOf, the } from './combat.js';
import { clamp, d, dist } from './util.js';
import { METHODS, methodsOf, methodOf } from './methods.js';
import { S } from './audio.js';
import { laysOn } from './talents.js';

export const AUTO = {
  fight: 'Pause when enemies attack',
  hurt: 'Pause when someone is badly hurt',
  done: 'Pause when someone is waiting for an order',
  danger: 'Pause when an enemy prepares a dangerous attack',
};

export const Orders = {
  // ---- selection ----
  select(a) {
    if (!a || a.dead || !this.party.includes(a)) return false;
    if (a.down) {
      this.warn(`${a.name} has fallen and cannot act`);
      return false;
    }
    const was = this.lead;
    if (was !== a) {
      if (was?.kb) {
        was.kb = 0;
        was.path = null;
      }
      this.sel = a;
      this.mouse.rdown = false;
    }
    this.ui.who = this.party.indexOf(a);
    this.ui.dirty = true;
    return true;
  },
  /** Takes something off the bar for good, or puts it on. Whatever the player takes off stays off. Returns false if there is no room. */
  setBar(a, o, on) {
    const c = a.ch,
      B = (c.bar ||= this.makeBar(a)),
      k = B.findIndex(b => b.id === o.id);
    c.off = (c.off || []).filter(id => id !== o.id);
    if (!on) {
      if (k >= 0) B.splice(k, 1);
      c.off.push(o.id);
    } else if (k < 0) {
      if (B.length > 8) return false;
      B.push(o);
    }
    this.ui.dirty = true;
    return true;
  },
  /** Changes which cantrips a character knows. A new one takes the place on the bar of the one it replaces. */
  setCantrips(a, L) {
    const c = a.ch,
      was = this.cantrips(a),
      B = (c.bar ||= this.makeBar(a)),
      out = was.filter(k => !L.includes(k)),
      add = L.filter(k => !was.includes(k));
    c.cant = [...L];
    c.off = (c.off || []).filter(k => !add.includes(k));
    for (const k of out) {
      const i = B.findIndex(b => b.id === k);
      if (i >= 0) B.splice(i, 1);
    }
    for (const k of add) if (B.length < 9) B.splice(Math.min(B.length, L.indexOf(k)), 0, { t: 'spell', id: k });
    this.ui.dirty = true;
  },
  /** Chooses how somebody uses the weapon in their hand. It stays that way until it is changed. */
  setMethod(a, k) {
    if (!a?.up || !methodsOf(a.ch).includes(k)) return;
    (a.ch.how ||= {})[a.ch.equip.main?.base] = k;
    S.click();
    this.ui.dirty = true;
  },
  makeBar(a) {
    a.ch.cantrips = 1;
    a.ch.trade = 1;
    const c = a.ch,
      b = skillsOf(c).map(id => ({ t: 'skill', id }));
    for (const id of this.barSpells(a)) if (b.length < 9) b.push({ t: 'spell', id });
    return b;
  },
  /** Characters from saves made before some skills were on the bar are given them once. */
  addTrade(a) {
    const c = a.ch,
      B = c.bar;
    if (!B || c.trade) return;
    c.trade = 1;
    for (const id of skillsOf(c))
      if (['silent', 'locks', 'traps', 'track'].includes(id) && B.length < 9 && !B.some(b => b.id === id))
        B.splice(B.findLastIndex(b => b.t === 'skill') + 1, 0, { t: 'skill', id });
  },
  nextMethod(a) {
    if (!a) return;
    const L = methodsOf(a.ch),
      k = L[(L.indexOf(methodOf(a.ch)) + 1) % L.length];
    this.setMethod(a, k);
    this.toast(METHODS[k].n);
  },
  /** New skills and memorised spells join a bar that already exists, while there is room, unless the player has taken them off. */
  growBar(a) {
    const b = a.ch.bar;
    if (!b) return;
    for (const o of this.makeBar(a))
      if (b.length < 9 && !b.some(q => q.id === o.id) && !a.ch.off?.includes(o.id) && (o.t === 'skill' || this.casts(a, o.id))) b.push(o);
  },

  // ---- giving orders ----
  /** True while Shift is held on the pause screen, which adds an order after the current one. */
  get adding() {
    return this.paused && !!this.keys.shift;
  },
  give(a, o) {
    const T = this.turns;
    if (T) {
      if (T.cur !== a || T.phase !== 'act' || T.auto) {
        this.warn(this.notYet(a));
        return false;
      }
      if (a.act) return false;
      if (
        ['attack', 'cast', 'skill'].includes(o.k) &&
        !(o.id === 'stealth' && a.buffs.stealth) &&
        !(o.id === 'silent' && a.buffs.quiet) &&
        !(o.k === 'attack' ? this.mayStrike(a) : this.mayAct(a, 1, o.id))
      ) {
        if (o.k === 'attack') this.mayAct(a, 1);
        return false;
      }
      if (o.k === 'move' && T.left <= 0) {
        this.warn(`${a.name} cannot walk any further this turn`);
        return false;
      }
    }
    if (this.paused) {
      o.p = 1;
      this.ui.dirty = true;
      if (this.adding && a.order) {
        (a.queue ||= []).push(o);
        return true;
      }
    }
    a.order = o;
    a.pend = null;
    a.holdT = 0;
    a.repath = 0;
    a.queue = [];
    a.due = 0;
    return true;
  },
  cancelOrder(a) {
    a.order = a.pend = a.path = null;
    a.queue = [];
    a.due = 0;
    this.ui.dirty = true;
  },
  orderSpell(a, id, at) {
    if (!this.casts(a, id)) {
      this.warn(this.noSpell(a, id));
      return false;
    }
    if (this.turns && a[id + 'Cd'] > 0) {
      this.warn('That is not ready yet');
      return false;
    }
    const t = this.aimSpell(a, id, at);
    return t ? this.give(a, { k: 'cast', id, at: t }) : false;
  },
  orderSkill(a, id, at) {
    if ((a[id + 'Cd'] || 0) > 0) {
      this.warn('That is not ready yet');
      return false;
    }
    if (id === 'layhands' ? !laysOn(a.ch) : a.ch.abilUsed[id]) {
      this.warn(`${a.name} must rest before doing that again`);
      return false;
    }
    if (id === 'sweep' && a.st.w.range) {
      this.warn('You need a melee weapon');
      return false;
    }
    if (id === 'locks' || id === 'traps') {
      const u = this.tradeTarget(a, id, at.use);
      if (u) return !this.mayAct(a, 1) ? false : this.give(a, { k: 'use', o: u });
      if (id === 'locks') {
        this.warn('There is no locked door or chest nearby');
        return false;
      }
    }
    let t = null;
    if (['knock', 'smite', 'pin'].includes(id)) {
      t = this.skillTarget(a, id, at);
      if (!t) {
        this.warn(id === 'pin' ? 'There is no enemy in range' : 'There is no enemy within reach');
        return false;
      }
    }
    if (id === 'layhands') t = at.target?.side === 'party' ? at.target : this.weakest();
    return this.give(a, { k: 'skill', id, t, at: { x: at.x, z: at.z } });
  },
  /** What a thief's skill would be used on: whatever the pointer is over, or else the nearest lock or marked trap. */
  tradeTarget(a, id, over) {
    const g = this,
      W = g.world,
      P = g.levels[g.levelId].props,
      near = o => dist(o, a) < 9,
      by = (p, q) => dist(p, a) - dist(q, a);
    // The one who uses the skill does the work, even if there is a better thief in the party.
    const job = (o, range, verb, act) => ({
      x: o.x,
      z: o.z,
      range,
      verb,
      act: () => {
        if (!g.mayAct(a, 1)) return;
        g.picker = a;
        try {
          act();
        } finally {
          g.picker = null;
        }
        if (g.turns) g.turns.acted = 1;
      },
    });
    if (id === 'traps') {
      const L = g.traps.filter(t => t.seen && !t.done && near(t) && !(t.tried?.[a.name] >= a.st.lv)).sort(by),
        t = L.find(t => over && over.x === t.x && over.z === t.z) || L[0];
      return t && job(t, 1.5, 'Disarm the trap', () => g.disarm(t));
    }
    const shut = u =>
        !u.gone?.() && (u.door ? u.door.locked && !u.door.isOpen : u.d?.kind === 'chest' && u.p.locked && !u.p.mimic && !P[u.p.i]),
      L = g.uses.filter(u => shut(u) && near(u) && W.known[W.map.i(Math.floor(u.x), Math.floor(u.z))]).sort(by);
    const u = L.find(u => u === over) || L[0];
    return u && job(u, u.range || 1.5, 'Pick the lock', () => u.act(u));
  },
  /** A deliberate search. Each thief has one chance at each level to find each trap. */
  searchTraps(a) {
    const p = Math.min(95, a.st.skills.ft + 30);
    let n = 0;
    for (const t of this.traps) {
      if (t.seen || t.done || dist(t, a) > 7 || !this.world.los(a, t) || (t.sought ||= {})[a.name] >= a.st.lv) continue;
      t.sought[a.name] = a.st.lv;
      if (d(100) <= p) {
        t.seen = true;
        this.showTrap(t);
        n++;
      }
    }
    if (n) {
      S.lock();
      this.log(`${a.name} searches the floor and finds ${n === 1 ? 'a trap' : `${n} traps`}`, 'warn');
      this.spot(a, n === 1 ? 'There is a trap here' : 'There are traps here');
    } else this.log(`${a.name} searches the floor, but finds no new traps`, 'dim');
  },
  /** What a ranger can read from the ground: how many enemies are near, and where on the screen to look for the nearest. */
  track(a) {
    const L = this.foes.filter(f => !f.dead && dist(f, a) < 40).sort((p, q) => dist(p, a) - dist(q, a)),
      f = L[0];
    if (!f) {
      this.log(`${a.name} finds no tracks nearby`, 'dim');
      return;
    }
    const k = Math.round((Math.atan2(-(f.x - a.x) - (f.z - a.z), f.x - a.x - (f.z - a.z)) * -4) / Math.PI + 8) % 8,
      way = ['right', 'lower right', 'bottom', 'lower left', 'left', 'upper left', 'top', 'upper right'][k];
    const s = `${L.length === 1 ? 'One enemy is' : `${L.length} enemies are`} nearby. The nearest is about ${Math.max(5, Math.round(dist(f, a)) * 5)} feet away, towards the ${way} of the screen`;
    this.log(`${a.name} reads the tracks. ${s}`, 'good');
    this.fx.ring(a.x, a.z, 1.2, '#c8a860', 0.6);
    if (!this.inFight) this.spot(a, s);
  },
  weakest() {
    return this.party.filter(p => !p.dead).sort((p, q) => p.hp / p.maxhp - q.hp / q.maxhp)[0];
  },
  orderText(a) {
    const o = a.order || a.pend;
    if (!o) return a.down ? 'Fallen' : '';
    if (o.k === 'move') return 'Move';
    if (o.k === 'attack') return `Attack ${the(o.t)}`;
    if (o.k === 'skill') return SKILLS[o.id].n + (o.t && o.t !== a ? `: ${the(o.t)}` : '');
    if (o.k === 'cast') {
      const t = o.at.target;
      return SPELLS[o.id].n + (t && t !== a && SPELLS[o.id].target !== 'ground' ? `: ${the(t)}` : '');
    }
    return o.o.verb || 'Go there';
  },

  // ---- carrying them out ----
  orderTick(a, dt) {
    const g = this,
      W = g.world,
      o = a.order;
    a.repath = (a.repath || 0) - dt;
    if (a.immobile) {
      o.cut = 1;
      return;
    }
    const end = () => {
      a.order = null;
      a.path = null;
      g.orderDone(a, o);
    };
    // Walk towards something. Gives up if it cannot be reached.
    const T = g.turns,
      chase = t => {
        if (T && T.left <= 0) return g.fallShort(a, o);
        if (a.repath > 0 || a.act) return;
        a.repath = 0.22;
        if (W.los(a, t) && W.direct(a.x, a.z, t.x, t.z)) {
          a.path = [{ x: t.x, z: t.z }];
          return;
        }
        g.goto(a, t);
        const e = a.path?.at(-1);
        if (!e || (Math.hypot(e.x - t.x, e.z - t.z) > 2.5 && Math.hypot(e.x - a.x, e.z - a.z) < 0.4)) end();
      };
    if (o.k === 'move') {
      if (o.cut) {
        o.cut = 0;
        g.goto(a, o.p0);
      }
      // Somebody who stands on the spot, or right beside it, pushes the walker back at every step. Without this the walk would never end.
      const s = (o.at ||= { x: a.x, z: a.z, t: 0 });
      if (T || a.act || Math.hypot(a.x - s.x, a.z - s.z) > 0.15) o.at = null;
      else s.t += dt;
      if (!a.path?.length || s.t > 1.5) {
        a.holdT = 4;
        end();
      }
      return;
    }
    if (o.k === 'attack') {
      const t = o.t;
      if (t.dead || (T && !g.mayStrike(a))) {
        if (!a.act) end();
        return;
      }
      const w = a.st.w,
        D = dist(a, t);
      if (W.los(a, t) && (w.range ? D < w.range : D < g.reach(a, t))) {
        a.path = null;
        a.rotT = Math.atan2(t.x - a.x, t.z - a.z);
        a.target = t;
        g.tryAttack(a, t);
      } else if (!o.shift) chase(t);
      return;
    }
    if (o.k === 'use') {
      const u = o.o;
      if (Math.hypot(u.x - a.x, u.z - a.z) < (u.range || 1.5) && (!u.far || W.los(a, u))) {
        a.path = null;
        a.order = null;
        a.rotT = Math.atan2(u.x - a.x, u.z - a.z);
        u.act(u, a);
      } else if (T && T.left <= 0) g.fallShort(a, o);
      else if (a.repath <= 0) {
        a.repath = 0.4;
        if (!g.goto(a, u) && !a.path?.length) a.order = null;
        else if (a.path.length === 1 && Math.hypot(a.path[0].x - a.x, a.path[0].z - a.z) < 0.15) a.order = null;
      }
      return;
    }
    if (a.act) return;
    const begun = ok => {
      a.order = null;
      a.path = null;
      if (ok && a.act) a.pend = o;
      else g.orderDone(a, o);
    };
    if (o.k === 'cast') {
      const s = SPELLS[o.id],
        t = o.at.target;
      if (t) {
        if (t.dead) return end();
        o.at.x = t.x;
        o.at.z = t.z;
      }
      if (['enemy', 'ground', 'ally'].includes(s.target) && t !== a) {
        const D = dist(a, o.at),
          los = W.los(a, o.at);
        if (s.target === 'ground' && D > s.range && los) {
          const k = s.range / D;
          o.at.x = a.x + (o.at.x - a.x) * k;
          o.at.z = a.z + (o.at.z - a.z) * k;
        } else if (D > s.range || !los) return chase(o.at);
      }
      // A cantrip takes a moment to come back. Meanwhile the caster strikes with a weapon if the enemy is in reach.
      if (!s.lvl && !T && a[o.id + 'Cd'] > 0) {
        a.path = null;
        if (s.again && dist(a, t) < (a.st.w.range || g.reach(a, t))) g.tryAttack(a, t);
        return;
      }
      if (s.again && !T) {
        a.path = null;
        g.cast(a, o.id, o.at);
        return;
      }
      return begun(g.cast(a, o.id, o.at));
    }
    if (o.k === 'skill') {
      const t = o.t;
      if (t && t !== a) {
        if (t.dead) return end();
        if (dist(a, t) > g.skillReach(a, o.id, t) || (o.id === 'pin' && !W.los(a, t))) return chase(t);
      }
      return begun(g.skill(a, o.id, { target: t, x: t?.x ?? o.at?.x ?? a.x, z: t?.z ?? o.at?.z ?? a.z }));
    }
  },
  orderDone(a, o) {
    if (o.p) a.due = 1;
    this.ui.dirty = true;
  },
  /** The selected character's keyboard and mouse, then everyone's orders, then those who are thinking for themselves. */
  partyTick(dt) {
    const L = this.lead;
    if (L?.up && !L.immobile) this.steer(L, dt);
    for (const a of this.party) {
      if (!a.up) continue;
      if (a.holdT > 0) a.holdT -= dt;
      if (a.pend && !a.act) {
        const o = a.pend;
        a.pend = null;
        this.orderDone(a, o);
      }
      if (!a.order && !a.pend && !a.act && a.queue?.length) {
        a.order = a.queue.shift();
        a.repath = 0;
        if (a.order.k === 'move') a.order.cut = 1;
        this.ui.dirty = true;
      }
      if (a.kb) continue;
      if ((a !== L || a.cid) && this.dodge(a)) {
        if (a.order) a.order.cut = 1;
        continue;
      }
      if (a.order) {
        this.orderTick(a, dt);
        a.idleT = 0;
      } else if (this.inFight && !a.pend && this.stance(a) === 'wait' && (a.cid || a === L)) this.standGround(a, dt);
      else if (this.inFight && this.mode === 'turns') a.path = null;
      else if (a !== L || (this.inFight && !a.pend)) this.aiAlly(a, dt);
    }
  },
  steer(h, dt) {
    const { dx, dy } = this.way();
    this.steerT = (this.steerT || 0) - dt;
    if (dx || dy) {
      const a = 0.7071,
        vx = dx * a - dy * a,
        vz = -dx * a - dy * a,
        l = Math.hypot(vx, vz);
      h.order = null;
      h.queue = [];
      h.path = [{ x: h.x + (vx / l) * 0.7, z: h.z + (vz / l) * 0.7 }];
      h.kb = 1;
      return;
    }
    if (h.kb) {
      h.path = null;
      h.kb = 0;
      h.holdT = 1;
    }
    if (this.turns) return;
    if (this.mouse.down && !this.modal && (!h.order || h.order.k === 'move') && this.steerT <= 0) {
      this.pick();
      if (this.hover?.foe) this.give(h, { k: 'attack', t: this.hover });
      else {
        this.steerT = 0.13;
        const g = this.ground();
        if (Math.hypot(g.x - h.x, g.z - h.z) > 0.4) this.orderMove(g);
      }
    }
    if (this.mouse.rdown && !h.act && !h.order && !this.modal && h.cd <= 0) {
      this.pick();
      this.useReady(true);
    }
  },
  /** The hero, selected but without an order, strikes back at anything already in reach. They never move, cast or give away a hiding place. */
  standGround(a, dt) {
    a.idleT = (a.idleT || 0) + dt;
    if (a.idleT < 0.7 || a.act || a.immobile || a.unseen || a.path?.length) return;
    const w = a.st.w,
      t = this.foes
        .filter(
          f =>
            !f.dead &&
            f.alert &&
            !f.buffs.sleep &&
            this.canHurt(a, f) &&
            this.world.sees(f.x, f.z) &&
            dist(a, f) < (w.range || this.reach(a, f)) &&
            this.world.los(a, f),
        )
        .sort((p, q) => dist(p, a) - dist(q, a))[0];
    if (t) {
      a.target = t;
      this.tryAttack(a, t);
    }
  },

  // ---- pausing ----
  threat() {
    return this.foes.some(
      f => !f.dead && f.alert && !(f.fear > 0) && this.world.sees(f.x, f.z) && this.party.some(p => p.up && dist(p, f) < 14),
    );
  },
  autoPause(why, more = '') {
    // In the practice fight only its own lines stop the time.
    if (!this.playing || this.paused || this.modal || this.over || this.turns || this.drill) return false;
    this.hints.pauses = (this.hints.pauses || 0) + 1;
    this.setPause(true, why, more);
    this.mouse.down = this.mouse.rdown = false;
    return true;
  },

  // ---- loot and coffin lids ----
  /** The coffin whose open lid leans over this spot, if there is one. */
  lidOver(x, z) {
    const L = this.levels[this.levelId];
    return this.world.dyn.find(
      ({ kind, p }) => kind === 'sarcophagus' && L.props[p.i] && x > p.x - 0.55 && x < p.x + 1.3 && Math.abs(z - p.z) < 1.2,
    )?.p;
  },
  /** Somewhere visible and within reach for anything that would otherwise lie beneath a lid: beside the coffin if possible, or else the nearest clear floor. */
  offLid(x, z) {
    const W = this.world,
      p = this.lidOver(x, z);
    if (!p) return { x, z };
    const k = clamp(z - p.z, -0.7, 0.7),
      L = [
        [-1.05, k],
        [-1.05, 0],
        [1.6, k],
        [1.6, 0],
        [0, 1.6],
        [0, -1.6],
      ];
    for (let r = 1.6; r < 5; r += 0.4) for (let i = 0; i < 16; i++) L.push([Math.cos(i * 0.3927) * r, Math.sin(i * 0.3927) * r]);
    for (const [a, b] of L) {
      const X = p.x + a,
        Z = p.z + b;
      if (W.walkable(X, Z, 0.2) && !this.lidOver(X, Z) && W.ray(p.x, p.z, X, Z, (m, n) => W.blocksSight(m, n))) return { x: X, z: Z };
    }
    return { x, z };
  },
  clearLids() {
    for (const i of this.items) {
      const p = this.offLid(i.x, i.z);
      if (p.x !== i.x || p.z !== i.z) {
        i.x = p.x;
        i.z = p.z;
        i.mesh.position.x = p.x;
        i.mesh.position.z = p.z;
      }
    }
  },
};

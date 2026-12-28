// Plays the whole campaign with a simple bot. node test/sim/play.mjs <class> <race> <difficulty> <runs> [friends] [ending]
import { load, fakeUI, clock } from './load.mjs';
const M = await load();
const { D, R, I, NPCS, dist, rnd } = M;
const [, , cls = 'fighter', race = 'human', diff = 'standard', runs = '1', friends = 'brannoc,wren', ending = 'home', verbose = ''] =
  process.argv;
const PRI = {
  fighter: ['str', 'con', 'dex', 'int', 'wis', 'cha'],
  paladin: ['str', 'cha', 'con', 'wis', 'dex', 'int'],
  ranger: ['str', 'dex', 'con', 'wis', 'int', 'cha'],
  cleric: ['wis', 'con', 'str', 'dex', 'cha', 'int'],
  thief: ['dex', 'str', 'con', 'int', 'wis', 'cha'],
  mage: ['int', 'dex', 'con', 'wis', 'str', 'cha'],
};
const sum = {};
for (let n = 0; n < +runs; n++) {
  const ui = fakeUI(),
    g = new M.Game(ui);
  g.lights = () => {};
  g.poseActor = (a, dt) => {
    if (a.dead || a.down) a.deadT = Math.min(1, a.deadT + dt * 2.1);
    a.op = 1;
    a.rig.group.position.set(a.x, 0, a.z);
    a.rig.group.rotation.y = a.rot;
    if (a.dead && a.sink !== undefined) a.sink += dt;
  };
  let pauses = 0,
    deaths = 0,
    downs = 0,
    stuck = 0,
    pots = 0,
    rests = 0,
    dead = 0;
  const err = new Set();
  const cnt = {};
  ui.onlog = (s, c) => {
    const k = s.replace(/[\d“”]+/g, '#').slice(0, 60);
    cnt[k] = (cnt[k] || 0) + 1;
    if (verbose) console.log(g.time.toFixed(1), s);
  };
  let cur = null;
  ui.dialog = (id, node) => {
    const N = NPCS[id].d[node];
    if (!N) {
      err.add('missing node ' + id + '.' + node);
      return;
    }
    typeof N.t === 'function' && N.t(g);
    N.do?.(g);
    if (process.env.TALK) console.log(`[${id}.${node}]`, g.rolled?.text || '');
    cur = { id, o: N.o.filter(o => !o[2]?.if || o[2].if(g)) };
  };
  // An answer is found by where it leads, or by its words. `END` is the one that ends the conversation.
  const END = 'the end',
    words = o => (typeof o[0] === 'function' ? o[0](g) : o[0]);
  const pickO = re => {
    const o = cur?.o.find(o => (typeof re === 'string' ? (o[1] ?? END) === re : re.test(words(o))));
    if (!o) {
      err.add(`no option ${re} at ${cur?.id}`);
      return;
    }
    const x = o[2] || {},
      nx = g.follow(o);
    x.do?.(g);
    if (x.shop) {
      g.shopStock(x.shop);
      cur = null;
    } else if (nx) ui.dialog(cur.id, nx);
    else {
      cur = null;
      g.markers();
    }
  };
  const talk = (id, ...re) => {
    const p = g.npcs.find(q => q.npc === id);
    if (!p) {
      err.add('no npc ' + id + ' on ' + g.levelId);
      return;
    }
    g.talk(p);
    for (const r of re) pickO(r);
  };
  // In a turn-based fight, the bot drinks or casts if it should, and otherwise leaves the turn to the companions' own judgement.
  const TT = { t: 0, r: 0, fights: 0, rounds: 0, max: 0 },
    playTurn = () => {
      const m = g.mover;
      if (!m || m.act || m.order) return;
      if (g.turns.n % 5 === 4 && TT.geared !== g.turns.stamp) {
        TT.geared = g.turns.stamp;
        gear();
      }
      if (!g.turns.drank && m.hp < m.maxhp * 0.45 && g.pack.some(i => i.base === 'potion' && ['heal', 'xheal'].includes(i.sub))) {
        g.quaff();
        pots++;
      }
      const bell = !g.turns.acted && g.bells.find(q => q.b.n > 0 && q.at && dist(q, m) < 1.75 + g.walkLeft(m) * 0.8);
      if (bell && !g.danger.length && TT.rung !== g.turns.stamp) {
        TT.rung = g.turns.stamp;
        g.give(m, { k: 'use', o: g.uses.find(u => u.bell === bell) });
        return;
      }
      if (m === g.hero && !g.turns.acted && !g.danger.length && m.st.slots.length && spells(m)) return;
      if (g.turns.acted && !m.act) return void g.handOver();
      g.handOver();
    };
  const step = (k = 1) => {
    for (let i = 0; i < k; i++) {
      if (g.paused) {
        pauses++;
        g.setPause(false);
      }
      if (g.turns) playTurn();
      else if (g.danger.length && g.hero.up && !g.hero.act) g.dodge(g.hero);
      const R0 = g.turns;
      g.tick(0.05);
      if (R0) {
        TT.t += 0.05;
        TT.r = Math.max(TT.r, R0.n);
        if (g.turns !== R0) {
          TT.fights++;
          TT.rounds += R0.n;
          TT.max = Math.max(TT.max, R0.n);
          if (R0.n > 40) err.add('fight of ' + R0.n + ' rounds on ' + g.levelId);
        }
        if (g.turns && g.turns.n === 40 && !TT.said) {
          TT.said = 1;
          err.add(
            'round 40: ' +
              g.party.map(p => `${p.name} ${p.hp | 0}/${p.maxhp} ${p.x.toFixed(1)},${p.z.toFixed(1)} ${Object.keys(p.buffs)}`).join('; ') +
              ' | ' +
              g.foes
                .filter(f => f.alert && !f.dead)
                .map(
                  f =>
                    `${f.mk} ${f.hp}/${f.maxhp} ${f.x.toFixed(1)},${f.z.toFixed(1)} fear ${f.fear | 0} seen ${!!g.world.sees(f.x, f.z)} ${Object.keys(f.buffs)}`,
                )
                .join('; '),
          );
        }
        if (R0.stuck > 6.9)
          err.add(
            'turn stuck: ' +
              (R0.cur?.mk || R0.cur?.name) +
              ' ' +
              R0.phase +
              ' waiting for ' +
              JSON.stringify([
                g.fx.proj.length,
                g.tasks.map(q => +(q.at - g.time).toFixed(1)),
                g.live
                  .filter(a => a.act || a.rush || a.offT > 0)
                  .map(a => [
                    a.mk || a.name,
                    a === R0.cur,
                    a.dead,
                    a.down,
                    a.lost,
                    a.act && [a.act.k, a.act.t, a.act.cap, a.act.stop, a.act.dur],
                    a.rush && [a.rush.left, a.rush.leap],
                    a.offT,
                    Object.keys(a.buffs),
                  ]),
              ]),
          );
      }
      clock.run(0.05);
      for (const f of g.foes)
        if (f.boss || f.mk === 'gnollchief') {
          const B = (g.bossLog ||= {});
          if (f.alert && !f.dead && g.inFight) {
            const b = (B[f.mk] ||= { n: 0 });
            if (b.f !== f) {
              b.f = f;
              b.n++;
              b.t0 = g.time;
              b.hp = f.maxhp;
            }
            b.t1 = g.time;
          }
        }
    }
  };
  let ab = Array.from({ length: 6 }, () => {
    const r = [0, 0, 0, 0].map(() => rnd.i(1, 6)).sort();
    return r[1] + r[2] + r[3];
  }).sort((a, b) => b - a);
  ab[0] = Math.max(ab[0], 15);
  const A = {};
  PRI[cls].forEach((k, i) => (A[k] = ab[i]));
  if (cls === 'paladin') {
    A.str = Math.max(A.str, 13);
    A.cha = 17;
    A.wis = Math.max(13, A.wis);
    A.con = Math.max(9, A.con);
  }
  g.start(
    R.makeCharacter({
      name: 'Bot',
      race,
      cls,
      sex: 'f',
      align: 'Lawful Good',
      spec: cls === 'fighter' ? 'sword' : null,
      ab: A,
      exStr: 50,
      look: { hair: '#222', cloth: '#333', cloak: '#444' },
    }),
    diff,
    process.env.MODE || 'free',
  );
  const gear = () => {
    for (const it of [...g.pack]) {
      const B = I.BASES[it.base];
      if (!B.slot || !g.pack.includes(it)) continue;
      if (!it.known) {
        if (g.goldN >= 40) {
          g.goldN -= 40;
          it.known = true;
        } else continue;
      }
      let best = null,
        bv = 0.4;
      for (const a of g.party) {
        if (a.dead || !R.canUse(a.ch, it)) continue;
        const v = c => {
          const s = R.derive(c, {});
          const w = s.w;
          const roll = x => {
            const m = /(\d+)d(\d+)([+-]\d+)?/.exec(x);
            return m ? (m[1] * (+m[2] + 1)) / 2 + +(m[3] || 0) : 1;
          };
          return (
            -s.ac * 1.1 +
            (21 - s.thac0 + s.hit) * 0.5 +
            s.apr * Math.max(1, roll(w.d) + s.dmg) * 0.9 +
            s.maxhp * 0.2 +
            (s.regen || 0) * 2 -
            s.saves[0] * 0.2
          );
        };
        const E = { ...a.ch.equip };
        const s = B.t === 'ring' ? (E.ring1 && !E.ring2 ? 'ring2' : 'ring1') : B.slot;
        if (s === 'off' && B.t === 'weapon') continue;
        E[s] = it;
        if (s === 'main' && B.hands === 2) E.off = null;
        if (s === 'off' && E.main && I.BASES[E.main.base].hands === 2) continue;
        if (s === 'main' && !!B.range !== !!R.derive(a.ch, {}).w.range) continue;
        if (['cleric'].includes(a.ch.cls) && B.t === 'weapon' && B.range) continue;
        const q = v({ ...a.ch, equip: E }) - v(a.ch);
        if (q > bv) {
          bv = q;
          best = a;
        }
      }
      if (best) g.equip(it, best);
    }
  };
  const town = () => {
    const from = g.levelId;
    g.enter('town');
    g.quests.main && g.templeHeal();
    if (g.canSilver() && g.goldN > 150) g.silver();
    if (g.deadCompanion() && g.goldN >= 300) g.raise();
    gear();
    for (const i of [...g.pack]) if (!i.quest && I.BASES[i.base].slot) while (g.pack.includes(i)) g.sell(i);
    for (const it of g.shopStock('smith'))
      if (['armor', 'shield', 'helm'].includes(I.BASES[it.base].t) && !I.isMagic(it))
        for (const a of g.party) {
          const B = I.BASES[it.base],
            E = a.ch.equip;
          if (a.dead || !R.canUse(a.ch, it) || g.goldN < g.price(it) + 60 || (a.ch.cls === 'thief' && B.ac < 8) || a.ch.cls === 'ranger')
            continue;
          if (
            (B.t === 'armor' && (!E.armor || (I.BASES[E.armor.base].ac - E.armor.plus > B.ac && !E.armor.plus))) ||
            (B.slot === 'helm' && !E.helm)
          ) {
            const h = g.pack.length;
            g.buy('smith', it);
            if (g.pack.length > h) g.equip(g.pack.at(-1), a);
          }
        }
    for (const it of [...g.shopStock('temple')])
      while (
        ['heal', 'xheal'].includes(it.sub) &&
        g.shops.temple.i.includes(it) &&
        g.goldN > g.price(it) + 100 &&
        g.pack.filter(q => q.sub === it.sub).reduce((s, q) => s + q.qty, 0) < 8
      ) {
        const b = g.goldN;
        g.buy('temple', it);
        if (g.goldN === b) break;
      }
    if (cls === 'mage')
      for (const it of [...g.shopStock('sage')]) {
        const S = D.SPELLS[it.sub];
        if (S?.cls === 'mage' && S.lvl <= g.hero.st.slots.length && !g.hero.ch.known.includes(it.sub) && g.goldN > g.price(it) + 100) {
          g.buy('sage', it);
          const c = g.pack.find(q => q.sub === it.sub && q.base === 'scroll');
          if (c) g.learn(c, g.hero);
        }
      }
    for (let k = 0; k < 40; k++) {
      const L = g.party
        .filter(p => !p.dead)
        .flatMap(p => ['main', 'armor', 'off'].map(q => p.ch.equip[q]))
        .filter(i => g.mayTemper(i) && g.temper(i).gold < g.goldN * 0.7)
        .sort((p, q) => p.plus - q.plus);
      if (!L.length) break;
      g.improve(L[0]);
    }
    g.rest(true);
    step(5);
    return from;
  };
  const spells = h => {
    const c = h.ch,
      r = c.ready || {};
    const foes = g.foes.filter(f => !f.dead && f.alert && g.world.sees(f.x, f.z) && dist(f, h) < 11);
    if (!foes.length || h.act || h.cd > 0) return false;
    const t = foes.sort((a, b) => dist(a, h) - dist(b, h))[0];
    const hurt = g.party.filter(p => !p.dead && p.hp < p.maxhp * 0.45).sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp)[0];
    if (hurt)
      for (const s of ['cureCritical', 'cureSerious', 'cureLight'])
        if (r[s] > 0) return g.cast(h, s, { target: hurt, x: hurt.x, z: hurt.z });
    const hard = foes.reduce((s, f) => s + f.hp, 0) > 12 * h.st.lv || foes.some(f => f.boss);
    for (const s of ['stoneskin', 'mirrorImage', 'bless', 'prayer', 'shield', 'haste'])
      if (hard && r[s] > 0 && !h.buffs[{ stoneskin: 'stone', mirrorImage: 'images' }[s] || s])
        return g.cast(h, s, { target: h, x: h.x, z: h.z });
    const L =
      foes.length > 2
        ? [
            'coneOfCold',
            'flameStrike',
            'fireball',
            'iceStorm',
            'holdPerson',
            'sleep',
            'lightningBolt',
            'web',
            'burningHands',
            'acidArrow',
            'magicMissile',
          ]
        : ['flameStrike', 'coneOfCold', 'lightningBolt', 'acidArrow', 'spiritualHammer', 'command', 'magicMissile', 'sleep'];
    for (const s of L)
      if (r[s] > 0 && (hard || D.SPELLS[s].lvl < 3)) {
        if (D.SPELLS[s].r && dist(t, h) < 3 && s === 'fireball') continue;
        return g.cast(h, s, { target: t, x: t.x, z: t.z });
      }
    return false;
  };
  const turn = () => {
    const h = g.hero;
    if (
      R.CLASSES[h.ch.cls] &&
      M.skillsOf(h.ch).includes('turn') &&
      !(h.turnCd > 0) &&
      g.foes.some(f => !f.dead && f.alert && f.M.rank && dist(f, h) < 7)
    )
      g.skill(h, 'turn', {});
    if (
      M.skillsOf(h.ch).includes('sweep') &&
      !(h.sweepCd > 0) &&
      !h.act &&
      g.foes.filter(f => !f.dead && f.alert && dist(f, h) < 2).length > 1
    )
      g.skill(h, 'sweep', {});
    if (M.skillsOf(h.ch).includes('knock') && !(h.knockCd > 0) && !h.act && h.order?.t && dist(h, h.order.t) < 1.6)
      g.skill(h, 'knock', { target: h.order.t, x: h.order.t.x, z: h.order.t.z });
  };
  const bad = new Set();
  let lastPot = 0;
  // go: walk to something, fighting whatever turns up. Returns true on arrival.
  // A creature that has been charmed on the way there is no enemy any more, and there is nothing to use about it.
  const go = (o, done, limit = 90) => {
    let t = 0,
      sx = 0,
      sz = 0,
      still = 0;
    const h = g.hero;
    while (t < limit) {
      if (done()) return true;
      if (g.over || !h.up) {
        let w = 0;
        while (h.down && !h.dead && w < 40 && !g.over) {
          step(2);
          w += 0.1;
        }
        if (g.over || h.dead) {
          deaths++;
          if (process.env.PROG && deaths < 40) {
            const f = g.foes.find(f => f.boss);
            console.error(
              cls,
              'DIED',
              g.levelId,
              f ? f.mk + ' ' + f.hp + '/' + f.maxhp : '',
              'party',
              g.party
                .map(p => p.name + ' L' + p.ch.level + ' hp' + p.maxhp + ' ' + (p.st.weaponItem?.name || 'none') + (p.dead ? ' DEAD' : ''))
                .join('; '),
            );
          }
          if (deaths > 60) throw new Error('gave up after 60 deaths');
          if (verbose) console.log('*** DEATH');
          step(50);
          if (ui.last === 'death') {
            const l = g.levelId;
            g.carried();
            ui.last = null;
            town();
            g.enter(l, g.flags.lit?.[l] ? 'lantern' : 'start');
            return false;
          }
        }
        if (h.up) downs++;
      }
      if (g.turns) {
        step(2);
        t += 0.02;
        continue;
      }
      if (R.canLevel(h.ch)) g.levelHero();
      for (const a of g.party) while (M.owed(a.ch) > 0) g.learnTalent(a, rnd.pick(M.choicesOf(a.ch.cls).filter(k => !M.whyNot(a.ch, k))));
      if (h.hp < h.maxhp * 0.45 && g.time - lastPot > 1.2 && g.pack.some(i => i.base === 'potion' && ['heal', 'xheal'].includes(i.sub))) {
        g.quaff();
        pots++;
        lastPot = g.time;
      }
      const f = g.foes
        .filter(f => !f.dead && (f.alert || f === o) && g.world.sees(f.x, f.z) && dist(f, h) < 13 && !bad.has(f))
        .sort((a, b) => dist(a, h) - dist(b, h))[0];
      if (f) {
        turn();
        if (!h.act && h.st.slots.length && spells(h)) {
        } else if (!h.order || h.order.k !== 'attack' || h.order.t.dead || (h.order.t !== f && dist(h.order.t, h) > dist(f, h) + 1)) {
          h.order = { k: 'attack', t: f };
          h.target = f;
          g.repath = 0;
        }
      } else {
        if (h.hp < h.maxhp * 0.55 && !g.inFight && g.levelId !== 'l6') {
          const b = h.hp;
          g.rest(true);
          if (h.hp > b) rests++;
          else if (g.pack.some(i => i.sub === 'heal')) {
            g.quaff();
            pots++;
          }
        } else if (h.st.slots.length && !g.inFight && Object.values(h.ch.ready).reduce((a, b) => a + b, 0) === 0 && g.levelId !== 'l6') {
          g.rest(true);
          rests++;
        }
        if (!h.order) {
          h.order = o.foe
            ? { k: 'attack', t: o }
            : { k: 'use', o: { x: o.x, z: o.z, range: o.range || 1.5, act: o.rig ? () => {} : o.act } };
          g.repath = 0;
        }
      }
      step(2);
      t += 0.1;
      if (Math.hypot(h.x - sx, h.z - sz) < 0.3 && !f) {
        still += 0.1;
        if (still > 6) {
          if (process.env.STUCK)
            console.log(
              'stuck',
              g.levelId,
              h.x.toFixed(1),
              h.z.toFixed(1),
              '->',
              o.mk || o.label || 'thing',
              o.x.toFixed(1),
              o.z.toFixed(1),
              'order',
              h.order?.k,
              'path',
              h.path?.length,
              'imm',
              h.immobile,
              'act',
              JSON.stringify(h.act),
              'walk',
              g.world.walkable(h.x, h.z, 0.22),
              JSON.stringify(h.buffs, (k, v) => (k === 'src' ? 0 : v)),
              'P',
              JSON.stringify(g.world.path(h, o)?.slice(0, 2)),
              h.order?.t &&
                [
                  h.order.t.mk,
                  h.order.t.x.toFixed(1),
                  h.order.t.z.toFixed(1),
                  'los',
                  !!g.world.los(h, h.order.t),
                  'clear',
                  !!g.world.clear(h.x, h.z, h.order.t.x, h.order.t.z),
                  'walk',
                  g.world.walkable(h.x, h.z),
                  g.world.walkable(h.x, h.z, 0.22),
                  g.world.walkable(h.order.t.x, h.order.t.z),
                  'path',
                  !!g.world.path(h, h.order.t),
                  'act',
                  h.act?.k,
                  'imm',
                  h.immobile,
                  Object.keys(h.buffs).join(),
                ].join(' '),
            );
          return false;
        }
      } else {
        still = 0;
        sx = h.x;
        sz = h.z;
      }
    }
    return done();
  };
  const loot = () => {
    for (let k = 0; k < 14; k++) {
      const h = g.hero,
        i = g.items.filter(i => dist(i, h) < 9 && !bad.has(i) && (i.gold || g.pack.length < 47)).sort((a, b) => dist(a, h) - dist(b, h))[0];
      if (!i) break;
      if (!go({ x: i.x, z: i.z, range: 1.1, act: () => g.take(i) }, () => !g.items.includes(i), 20)) bad.add(i);
    }
  };
  const clear = id => {
    const t0 = g.time,
      d0 = deaths,
      w0 = downs,
      p0 = pots,
      r0 = rests,
      x0 = g.hero.ch.level;
    let fuel = 260;
    while (fuel-- > 0) {
      const h = g.hero;
      const T = [
        ...g.foes.filter(f => !f.dead && !bad.has(f)),
        ...g.uses.filter(
          u =>
            !bad.has(u) &&
            !u.done_ &&
            !u.gone?.() &&
            /chest|coffer|ore|Reliquary|Read|lantern: light|Altar: pray|Sarcophagus|Locked door/i.test(u.label) &&
            !/Empty/.test(u.label),
        ),
      ];
      if (!T.length) break;
      T.sort((a, b) => dist(a, h) + (g.world.los(a, h) ? 0 : 8) - dist(b, h) - (g.world.los(b, h) ? 0 : 8));
      let o = null;
      for (const x of T.slice(0, 12)) {
        const P = g.world.path(h, x),
          e = P?.at(-1);
        if (e && Math.hypot(e.x - x.x, e.z - x.z) < 2.3) {
          o = x;
          break;
        }
      }
      if (!o) {
        if (T.length <= 12) break;
        T.slice(0, 12).forEach(x => bad.add(x));
        continue;
      }
      if (o.foe) {
        if (!go(o, () => o.dead, 80)) {
          if (!g.over && g.hero.up && !o.dead) {
            bad.add(o);
            stuck++;
            if (process.env.STUCK)
              console.log(
                '  gave up on',
                o.mk,
                o.hp,
                '/',
                o.maxhp,
                'alert',
                o.alert,
                'lost',
                o.lost,
                'd',
                dist(o, g.hero).toFixed(1),
                'fight',
                g.inFight,
                g.turns && [
                  g.turns.n,
                  g.turns.phase,
                  g.turns.cur?.name,
                  g.turns.t,
                  JSON.stringify({ ...g.turns, order: g.turns.order.length, cur: 0, first: 0 }),
                  'busy',
                  g.busy(),
                  g.fx.proj.length,
                  g.tasks.length,
                  g.live.filter(a => a.act || a.rush || a.offT > 0).map(a => a.name + JSON.stringify(a.act) + !!a.rush + a.offT),
                  'path',
                  g.turns.cur?.path?.length,
                  'pause',
                  g.paused,
                ],
                'order',
                g.hero.order?.k,
                JSON.stringify(g.hero.act),
              );
          }
        }
      } else {
        let did = 0;
        go(
          {
            x: o.x,
            z: o.z,
            range: o.range,
            label: o.label,
            act: () => {
              did = 1;
              o.act(o);
            },
          },
          () => did,
          60,
        );
        step(14);
        if (/locked/.test(o.label) && (o.n_ = (o.n_ || 0) + 1) < 9) {
        } else o.done_ = 1;
        if (!did) stuck++;
      }
      loot();
      gear();
      if (g.pack.length > 40)
        for (const i of [...g.pack])
          if (I.BASES[i.base].slot && !i.quest) {
            g.sell(i);
          }
    }
    if (process.env.BOSS)
      for (const k in g.bossLog || {}) {
        const b = g.bossLog[k];
        console.log('   boss', k, 'lasted', (b.t1 - b.t0).toFixed(0) + 's', 'of', b.hp, 'hp, tries', b.n);
      }
    g.bossLog = {};
    if (process.env.PROG)
      console.error(
        cls,
        id,
        (performance.now() / 1000).toFixed(0) + 's',
        'deaths',
        deaths - d0,
        'stuck',
        stuck,
        'left',
        g.foes
          .filter(f => !f.dead)
          .map(f => f.mk)
          .join(),
      );
    const s = (sum[id] ||= { runs: 0, min: 0, deaths: 0, downs: 0, pots: 0, rests: 0, lv0: 0, lv: 0, xp: 0, gold: 0, left: 0 });
    s.runs++;
    s.min += (g.time - t0) / 60;
    s.deaths += deaths - d0;
    s.downs += downs - w0;
    s.pots += pots - p0;
    s.rests += rests - r0;
    s.lv0 += x0;
    s.lv += g.hero.ch.level;
    s.xp += g.hero.ch.xp;
    s.gold += g.goldN;
    s.left += g.foes.filter(f => !f.dead).length;
  };
  // Goes to each hand-made encounter and picks its way through with random choices.
  const scenes = () => {
    for (const s of g.world.map.scenes || []) {
      if (g.deed(s.id)) continue;
      go({ x: s.x, z: s.z, range: 1.8, act() {} }, () => dist(g.hero, s) < 2.6, 120);
      const n = g.npcs.find(q => q.npc === s.id),
        u = g.uses.find(q => q.scene === s.id && !q.gone?.());
      if (n) g.talk(n);
      else if (u) u.act(u);
      else {
        err.add('nothing at ' + s.id);
        continue;
      }
      for (let k = 0; cur && k < 14; k++) {
        const L = cur.o.filter(o => k > 9 || !/^(Leave|Walk|Goodbye|Go back|I will come back|Wait here|Step away)/.test(o[0])),
          o = rnd.pick(L.length ? L : cur.o);
        pickO({ test: s => s === o[0], toString: () => o[0] });
      }
      if (cur) {
        cur = null;
        err.add('endless talk ' + s.id);
      }
      step(30);
      if (process.env.TALK) console.log('=>', s.id, g.deed(s.id));
    }
  };
  try {
    talk('odile', 'what', 'task', 'go', 'go_0y', END);
    talk('edda', 'tam', 'ask', END);
    talk('bastien', 'iron', END);
    talk('anselm', 'down', 'look', 'start');
    talk('perpetua', 'rec', /./, 'start');
    const F = friends.split(',').filter(x => x && x !== 'none');
    for (const f of F) if (['brannoc', 'wren'].includes(f)) talk(f, /Come with/, /./);
    town();
    g.travel('l1');
    scenes();
    clear('l1');
    town();
    if (g.q('tam') === 2) talk('edda', 'ring', 'yes', 'yes_0y', END);
    else
      err.add(
        'tam quest at ' +
          g.q('tam') +
          JSON.stringify(g.levels.l1.items.filter(i => i.item?.quest)) +
          g.levels.l1.foes.filter(f => f.unique).map(f => f.unique),
      );
    g.enter('l2');
    scenes();
    clear('l2');
    console.log('  outcomes', JSON.stringify(g.flags.sc));
    if (g.npcs.some(q => q.npc === 'isaude')) talk('isaude', ...(F.includes('isaude') ? [/Come with/, /./] : [/Go up/, /./]));
    else err.add('no isaude');
    step(30);
    if (!g.hasItem('aldouskey'))
      err.add(
        'no key; prior alive ' +
          g.foes.some(f => f.mk === 'prior' && !f.dead) +
          ' on floor ' +
          g.items.filter(i => i.item?.quest).map(i => [i.item.key, i.x, i.z, bad.has(i), !!g.world.path(g.hero, i)]),
      );
    town();
    if (g.q('isaude') === 2) talk('anselm', 'alive', END);
    else err.add('isaude quest ' + g.q('isaude'));
    const down = g;
    g.enter('l2', 'start');
    {
      const u = g.uses.find(u => /Bronze|Stairs down/.test(u.label));
      for (let k = 0; k < 3 && g.levelId === 'l2'; k++) {
        let did = 0;
        go(
          {
            x: u.x,
            z: u.z,
            range: u.range,
            act: () => {
              did = 1;
              u.act(u);
            },
          },
          () => did,
          200,
        );
        step(20);
      }
      if (g.levelId !== 'l3') err.add('door to l3: ' + g.levelId);
    }
    if (g.levelId !== 'l3') g.enter('l3');
    scenes();
    clear('l3');
    town();
    if (g.q('iron') === 2) {
      talk('bastien', /found this/, cls === 'mage' ? /staff/ : ['cleric'].includes(cls) ? /mace/ : /long sword/, /beautiful/);
      gear();
    } else err.add('iron quest ' + g.q('iron'));
    g.enter('l4');
    if (g.npcs.some(q => q.npc === 'corvin'))
      talk('corvin', F.includes('corvin') ? /Come with/ : /Stay/, ...(F.includes('corvin') ? [/./] : []));
    scenes();
    clear('l4');
    town();
    g.enter('l5');
    scenes();
    clear('l5');
    if (g.npcs.some(q => q.npc === 'corvane')) {
      go(
        { ...(({ x, z }) => ({ x, z }))(g.npcs.find(q => q.npc === 'corvane')), range: 2, act() {} },
        () => dist(g.hero, g.npcs.find(q => q.npc === 'corvane') || g.hero) < 3,
        90,
      );
      talk('corvane', /Fight/);
      scenes();
      clear('l5');
    }
    if (!g.flag('corvaneDead')) err.add('corvane alive');
    town();
    if (g.q('ysolde') === 2) talk('perpetua', 'shoe', 'write', /tell|remember/);
    else err.add('ysolde quest ' + g.q('ysolde'));
    g.enter('l6');
    clear('l6');
    talk('founder', ...(g.flag('name') ? ['slate', 'turn', /Fight/] : [/Fight/]));
    for (let k = 0; k < 6 && !g.flag('founderDead'); k++) {
      clear('l6');
      if (!g.flag('founderDead') && g.levelId !== 'l6') g.enter('l6');
      bad.clear();
      if (g.npcs.some(q => q.npc === 'founder')) talk('founder', /Fight/);
    }
    if (!g.flag('founderDead')) err.add('founder alive');
    else {
      step(60);
      talk('ysolde', 'end', ending, END);
      if (ui.ended !== 1) err.add('no ending');
      step(20);
      talk('odile', /Goodbye/);
      g.save('1');
      if (!g.load('1')) err.add('load failed');
      step(20);
    }
  } catch (e) {
    err.add(e.stack.split('\n').slice(0, 5).join('\n'));
  }
  console.log(
    `run ${n + 1}: ${cls} level ${g.hero.ch.level}, hp ${g.hero.maxhp}, AC ${g.hero.st.ac}, ${(g.time / 60).toFixed(0)} min, deaths ${deaths}, knockdowns ${downs}, potions ${pots}, rests ${rests}, gold ${g.goldN}, kills ${g.stats.kills}, champions ${(g.flags.champs || []).filter(c => c.dead).length} of ${(g.flags.champs || []).length}, splinters left ${g.flags.iron || 0}, oil ${cnt['The lamp oil explodes for # damage, or half to anyone who ma'] || 0}, gave up ${stuck}${TT.fights ? `, ${TT.fights} fights of ${(TT.rounds / TT.fights).toFixed(1)} rounds (longest ${TT.max}), ${(TT.t / 60).toFixed(0)} min in turns` : ''}`,
  );
  for (const e of err) console.log('  !', e);
  if (process.env.JSON_OUT)
    console.log(
      'JSON ' +
        JSON.stringify({
          cls,
          diff,
          friends,
          level: g.hero.ch.level,
          xp: g.hero.ch.xp,
          deaths,
          downs,
          pots,
          rests,
          ended: ui.ended === 1,
          min: g.time / 60,
          fights: TT.fights,
          rounds: TT.rounds,
          sum,
        }),
    );
  if (process.env.LOG)
    console.log(
      Object.entries(cnt)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 60)
        .map(x => x[1] + ' ' + x[0])
        .join('\n'),
    );
}
console.table(
  Object.fromEntries(
    Object.entries(sum).map(([k, s]) => [
      k,
      Object.fromEntries(Object.entries(s).map(([q, v]) => [q, q === 'runs' ? v : +(v / s.runs).toFixed(1)])),
    ]),
  ),
);

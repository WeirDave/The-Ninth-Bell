// The battle screen: why the game has paused, the orders bar, the list of enemies, what is known about them, and the lines that show who is going where.
import { SPELLS } from './data.js';
import { SKILLS, ROUND } from './combat.js';
import { RULES } from './battle.js';
import { portrait, foeFace } from './icons.js';
import { LORE, traitText, traitsOf, range } from './lore.js';
import { MARKS } from './champions.js';
import { clamp, dist } from './util.js';
import { S } from './audio.js';
import { PLIGHT } from './tips.js';
import { further } from './talents.js';
/** How wide a spell or a skill of somebody reaches around the place it is aimed at. */
const wideOf = (a, id) => (SPELLS[id]?.rad || 0) * further(a.ch, id) || SKILLS[id]?.rad || 0;
import { METHODS, methodOf } from './methods.js';

const $ = s => document.querySelector(s),
  esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const GOLD = '#f0cf8e',
  RED = '#ff7a4a',
  FOE = '#d8432c';
/** Health in words, for enemies whose hit points are not known. */
export const cond = f => {
  const k = f.hp / f.maxhp;
  return k > 0.99 ? 'Unhurt' : k > 0.6 ? 'Wounded' : k > 0.25 ? 'Badly wounded' : 'Near death';
};
const state = f =>
  f.buffs.sleep
    ? 'Asleep'
    : f.buffs.held
      ? 'Held'
      : f.buffs.web
        ? 'Stuck in a web'
        : f.buffs.prone
          ? 'Knocked down'
          : f.buffs.stun
            ? 'Stunned'
            : f.buffs.orb
              ? f.buffs.orb.n
              : f.buffs.dazzle
                ? 'Dazzled'
                : f.fear > 0
                  ? 'Running away'
                  : '';

export const BattleUI = {
  buildBattle() {
    const F = $('#foes'),
      g = () => this.g,
      at = e => {
        const r = e.target.closest('[data-i]');
        return r ? g().fight?.foes[+r.dataset.i] : null;
      };
    F.addEventListener('pointermove', e => {
      const f = at(e);
      this.over = f && !f.dead ? f : null;
    });
    F.addEventListener('pointerleave', () => {
      this.over = null;
    });
    F._left = 1;
    F._tip = () => this.foeTip(this.over);
    F.addEventListener('mousedown', e => {
      const f = at(e);
      if (!f || f.dead || this.modal()) return;
      g().hover = this.over = f;
      if (e.button === 2) g().useReady();
      else if (e.button === 0) g().click(e.shiftKey);
      this.dirty = true;
    });
  },
  /** What is happening to an enemy, and what can be done about it from the list. */
  foeTip(f) {
    const g = this.g;
    if (!f || f.dead)
      return g.thralls.length
        ? '<b>Charmed</b><p>A charmed creature follows you and fights for you. It stays behind if you leave this level.</p>'
        : null;
    const L = Object.keys(PLIGHT)
      .filter(k => f.buffs[k])
      .map(k => [k === 'orb' ? f.buffs.orb.n : PLIGHT[k][0], PLIGHT[k][1]]);
    if (f.fear > 0) L.push(['Running away', 'It has lost its nerve, but it may come back.']);
    L.unshift(...(f.champ || []).map(k => [MARKS[k].n, MARKS[k].d]));
    return `<b>${esc(f.shown)}</b>${L.map(([n, d]) => `<p class="ef"><b>${n}</b><br>${d}</p>`).join('')}${!L.length && f.target?.up ? `<p>It is trying to reach ${esc(f.target.name)}.</p>` : ''}<p class="sub">Click to attack it. Right-click to use ${g.ready ? `${esc(SPELLS[g.ready.id]?.n || SKILLS[g.ready.id].n)}` : 'your chosen spell or skill'} on it.</p>`;
  },
  pause(p, why, more, recap) {
    const h = $('#hold'),
      f = this.g.fight;
    h.hidden = !p;
    if (p && why) S.page();
    h.innerHTML = `<b>${esc(why || 'Paused')}</b>${more || !f ? `<p>${esc(more || `Press ${this.keyOf('pause')} or click "Carry on" to continue.`)}</p>` : ''}${recap ? `<p class="recap"><i>Since your last orders</i> ${esc(recap)}</p>` : ''}${p && why && this.g.hints.pauses < 4 ? `<p class="tip">Time has stopped. Choose a character with ${this.g.party.length > 1 ? `${this.keyOf('hero1')} to ${this.keyOf('hero' + this.g.party.length)}` : this.keyOf('hero1')} or a portrait, and then click an enemy to attack it or the floor to move there. Press ${this.keyOf('pause')} when you are ready, and everyone will act at once.${this.g.lead?.ch.cls === 'mage' ? ` ${esc(this.g.lead.name)}'s cantrips can be cast as often as you like. Each memorised spell can be cast only once before you rest.` : ''}</p>` : ''}`;
    h.className = f ? 'fight' : '';
    document.body.classList.toggle('held', !!p);
    if (p) $('#after').classList.remove('on');
    this.cmd();
  },
  /** The top row of the panel at the bottom of the screen. It is always there and always the same height: what can be ordered in a turn, the rules that somebody follows in a free-flowing fight, and whatever there is to pick up. */
  cmd() {
    const g = this.g,
      C = $('#cmd'),
      a = g.lead,
      T = g.turns;
    if (!a || !g.world) return;
    const L = this.lootText(),
      way = METHODS[methodOf(a.ch)].n,
      spells = !!a.st.slots?.length,
      free = g.mode === 'free';
    const key = [
      a.id,
      g.mode,
      g.aim,
      way,
      L,
      g.paused,
      !!g.fight,
      T && [T.cur?.id, T.phase, T.acted, T.swings, T.auto, !!a.act],
      !!a.order,
      a.queue?.length,
      g.hold,
      g.party.length,
      spells,
      ...(free ? Object.keys(RULES).map(k => g.ruleOf(a, k)) : []),
    ].join('|');
    if (this.cmdK === key) {
      this.steps();
      return;
    }
    this.cmdK = key;
    this.keeping($('#hud'), () => this.buildCmd(C, L, way));
  },
  buildCmd(C, L, way) {
    const g = this.g,
      a = g.lead,
      T = g.turns,
      m = g.mover,
      spells = !!a.st.slots?.length,
      free = g.mode === 'free',
      my = !!T && m === a;
    C.innerHTML = '';
    const side = c => {
        const d = document.createElement('div');
        d.className = c;
        C.append(d);
        return d;
      },
      l = side('l'),
      r = side('r'),
      add = (to, h, f, c = '', tip = '') => {
        const b = document.createElement('button');
        b.className = c;
        b.innerHTML = h;
        b.onclick = () => {
          S.click();
          if (!this.aboard) b.blur();
          f();
          this.dirty = true;
        };
        if (/\bon\b/.test(c)) b.ariaPressed = 'true';
        if (tip) b._tip = () => tip;
        to.append(b);
        return b;
      },
      say = (to, h) => {
        const e = document.createElement('p');
        e.innerHTML = h;
        to.append(e);
      },
      aim = k => () => {
        g.aim = g.aim === k ? null : k;
      };
    if (T) {
      if (my) {
        const left = !T.acted,
          hit = g.mayStrike(a),
          dis = (b, off) => {
            b.disabled = off;
            return b;
          };
        dis(
          add(
            l,
            'Move',
            aim('move'),
            g.aim === 'move' ? 'on' : '',
            '<b>Move</b><p>The outline on the floor shows how far you can still go. Click anywhere inside it. You can move before you act, afterwards, or a little of each.</p>',
          ),
          T.left <= 0,
        ).id = 'mv';
        dis(
          add(
            l,
            `Attack: ${way}${T.acted && T.swings > 0 ? ` <u>${T.swings}</u>` : ''}`,
            aim('attack'),
            g.aim === 'attack' ? 'on' : '',
            `<b>Attack</b><p>Click this and then an enemy, or simply click the enemy. ${esc(a.name)} walks up to it first if that is needed.</p><p>The blow is the one chosen under "Attack style" in the bar below. Press ${this.keyOf('style')} to change it.</p><p>${T.acted && T.swings > 0 ? 'There are blows left this turn, and you can choose a new target for them.' : 'This uses the one action of the turn.'}</p>`,
          ),
          !hit,
        );
        dis(
          add(
            l,
            `Defend <kbd>${this.keyOf('defend')}</kbd>`,
            () => g.defend(),
            '',
            `<b>Defend</b><p>${esc(a.name)} stands on guard, and armour class is 4 better until their next turn begins.</p><p>This uses the one action and ends the turn, so move first.</p>`,
          ),
          !left || !!a.act,
        ).id = 'df';
        const p = document.createElement('div');
        p.className = 'left';
        p.innerHTML = `<span class="mv"><s></s><i></i></span><span class="ac${left || T.swings > 0 ? '' : ' no'}">${left ? 'Action ready' : T.swings > 0 ? 'Blows left' : 'Action used'}</span>`;
        p._tip = () =>
          `<b>This turn</b><p>${esc(a.name)} has ${g.turnText(a)}.</p><p>A turn is one move and one action. An action is an attack, a spell, a skill or "Defend". Drinking one potion takes no action.</p>`;
        r.append(p);
        add(
          r,
          `Decide for me <kbd>${this.keyOf('auto')}</kbd>`,
          () => g.handOver(),
          'dim',
          `<b>Decide for me</b><p>${esc(a.name)} chooses what to do with the rest of this turn, and drinks a healing potion first if badly hurt.</p>`,
        );
        add(
          r,
          `End turn <kbd>${this.keyOf('pause')}</kbd>`,
          () => g.endTurn(),
          'go' + (!left && T.swings < 1 ? ' glow' : ''),
          '<b>End turn</b><p>The next in line then takes their turn. Anything you have not used is lost.</p>',
        );
      } else if (m) {
        say(l, `It is <b>${esc(m.name)}'s</b> turn`);
        add(r, `Go to ${esc(m.name)}`, () => g.select(m), '');
        add(r, `End turn <kbd>${this.keyOf('pause')}</kbd>`, () => g.endTurn(), 'go');
      } else {
        const c = T.cur;
        say(
          l,
          !c || T.phase === 'settle'
            ? 'Rolling initiative'
            : c.side === 'party'
              ? `<b>${esc(c.name)}</b> ${T.auto ? 'is deciding what to do' : c.up ? 'has finished' : 'has fallen'}`
              : `<b>${esc(c.shown)}</b> is taking its turn`.replace('is taking its', c.boss ? 'is taking his' : 'is taking its'),
        );
        add(r, `End turn <kbd>${this.keyOf('pause')}</kbd>`, () => {}, 'go').disabled = true;
      }
      this.steps();
      return;
    }
    const loot = () => {
        const b = add(
          r,
          L,
          () => g.collect(),
          'loot',
          '<b>Pick up everything</b><p>The character you command walks around and collects whatever is lying nearby.</p>',
        );
        b.onclick = () => {
          if (!this.aboard) b.blur();
          g.collect();
        };
      },
      rule = (to, k) => {
        const R = RULES[k],
          cur = g.ruleOf(a, k),
          e = document.createElement('label'),
          q = document.createElement('select');
        e.className = 'rule';
        e.innerHTML = `<span>${R.n}</span>`;
        q.ariaLabel = R.n;
        for (const [v, [t]] of Object.entries(R.o)) {
          const o = document.createElement('option');
          o.value = v;
          o.textContent = t;
          o.selected = v === cur;
          q.append(o);
        }
        q.onchange = () => {
          S.click();
          g.setRule(a, k, q.value);
          if (!this.aboard) q.blur();
        };
        e.append(q);
        to.append(e);
        e._tip = () =>
          `<b>${R.n}</b><p>${R.d} ${esc(a.name)} follows this rule when there is no order from you.</p>${Object.values(R.o)
            .map(([t, d]) => `<p class="ef"><b>${t[0].toUpperCase() + t.slice(1)}</b><br>${d}</p>`)
            .join('')}`;
      };
    if (free) {
      rule(l, 'who');
      rule(l, 'where');
      if (L) return loot();
      if (spells) rule(r, 'magic');
      rule(r, 'drink');
      if (g.paused && (a.order || a.queue?.length)) add(r, 'Cancel order', () => g.cancelOrder(a), 'dim');
      if (g.fight)
        add(r, `${g.paused ? 'Carry on' : 'Pause'} <kbd>${this.keyOf('pause')}</kbd>`, () => g.setPause(!g.paused), g.paused ? 'go' : '');
      return;
    }
    if (g.party.length > 1) {
      const q = document.createElement('div');
      q.className = 'seg2';
      l.append(q);
      for (const [v, t, d] of [
        [false, 'Follow me', 'Your companions stay close behind the character you command.'],
        [true, 'Wait here', 'Your companions stay where they are.'],
      ])
        add(
          q,
          t,
          () => {
            g.hold = v;
          },
          g.hold === v ? 'on' : '',
          `<b>${t}</b><p>${d}</p><p class="sub">You can also press ${this.keyOf('hold')}.</p>`,
        );
    }
    if (L) loot();
    else if (g.paused) add(r, `Carry on <kbd>${this.keyOf('pause')}</kbd>`, () => g.setPause(false), 'go');
  },
  /** How much of the move is left, without building the row again. */
  steps() {
    const g = this.g,
      T = g.turns,
      e = $('#cmd .mv');
    if (!T || !e || !g.mover) return;
    const k = clamp(T.left / ROUND, 0, 1),
      f = Math.round((g.walkLeft(g.mover) * 6) / 5) * 5;
    e.firstChild.style.width = k * 100 + '%';
    const t = f ? `${f} feet` : 'No move left';
    if (e.lastChild.textContent !== t) e.lastChild.textContent = t;
    const b = $('#mv');
    if (b) b.disabled = k <= 0;
    $('#df')?.classList.toggle('go', k <= 0 && !T.acted);
  },
  /** The order of a turn-based fight, along the top of the screen. Those who have finished are dimmed. */
  strip() {
    const g = this.g,
      T = g.turns,
      E = $('#order'),
      on = !!T && T.n > 0 && !this.modal();
    if (E.hidden === on) {
      E.hidden = !on;
      document.body.classList.toggle('turns', on);
    }
    if (!on) {
      this.stripK = '';
      return;
    }
    const L = T.order
        .map((o, i) => [o, i])
        .filter(([o]) => !o.a.dead && (!o.a.foe || g.world.sees(o.a.x, o.a.z) || g.fight?.foes.includes(o.a))),
      hot = T.cur,
      key = [
        T.n,
        T.i,
        ...L.map(([o]) => `${o.a.id}${Math.ceil(o.a.hp)}${o.a.down}${o.a.shown}${!!o.a.act?.cap}${o.a.immobile}`),
        g.hover?.id,
      ].join('|');
    if (this.stripK === key) return;
    this.stripK = key;
    this.keeping($('#hud'), () => this.buildStrip(E, T, L, hot));
  },
  buildStrip(E, T, L, hot) {
    const g = this.g;
    E.innerHTML = `<h4>Round ${T.n}</h4>`;
    for (const [o, i] of L) {
      const a = o.a,
        f = clamp(a.hp / a.maxhp, 0, 1),
        b = document.createElement('button');
      b.className =
        (a.foe ? 'foe' : 'pal') + (a === hot ? ' now' : i < T.i ? ' done' : '') + (a === g.hover ? ' hov' : '') + (a.down ? ' down' : '');
      b.innerHTML = `<img src="${a.ch ? portrait(a.ch) : foeFace(a.mk)}" alt="${esc(a.shown)}"><s style="width:${f * 100}%"></s>${a.many ? `<em>${a.num}</em>` : ''}${a.act?.cap ? '<i>!</i>' : ''}`;
      E.append(b);
      b._tip = () =>
        `<b>${esc(a.shown)}</b><p>${o.init > 90 ? 'Joined the fight late, and so goes last.' : o.init < -20 ? (a.foe ? 'The enemies heard the party at the door, and move first.' : 'The party surprised them at the door, and moves first.') : `Rolled ${o.roll} for initiative, and ${a.ch ? `${esc(a.st.weaponItem ? 'the weapon' : 'a bare hand')} adds ${g.quickness(a)}` : `its size adds ${g.quickness(a)}`}. The lowest total goes first.`}</p>${a.act?.cap ? '<p>It is about to strike the marked part of the floor. The blow lands at the start of its next turn.</p>' : ''}${a.immobile ? '<p>Unable to act at the moment.</p>' : ''}`;
      if (a.foe) {
        b.onmouseenter = () => {
          this.over = a;
        };
        b.onmouseleave = () => {
          this.over = null;
        };
        b.onmousedown = e => {
          g.hover = this.over = a;
          e.button === 2 ? g.useReady() : g.click(false);
        };
      } else if (a.ch) b.onclick = () => g.select(a);
    }
  },
  /** Every enemy in the fight, listed beneath the map. */
  foeList() {
    const g = this.g,
      F = g.fight,
      E = $('#foes');
    if (!F || !F.foes.length || this.modal()) {
      E.hidden = true;
      $('#lore').hidden = true;
      if (!F) this.over = null;
      return;
    }
    const L = F.foes
        .map((f, i) => [f, i])
        .filter(([f]) => !f.dead || g.time - (f.deadAt ?? -9) < 4)
        .sort(([p], [q]) => !!p.dead - !!q.dead),
      alive = F.foes.filter(f => !f.dead).length,
      h = g.lead,
      tg = h?.order?.t || h?.order?.at?.target || h?.target;
    const max = innerHeight < 780 ? 4 : innerHeight < 880 ? 6 : 8,
      html =
        `<h4>${alive === 1 ? 'One enemy' : `${alive} enemies`}</h4>` +
        L.slice(0, max)
          .map(([f, i]) => {
            const see = g.world.sees(f.x, f.z),
              K = g.know(f.mk),
              n = f.dead ? 'Dead' : state(f) || (!see ? 'Out of sight' : f.target?.up ? `After ${f.target.name}` : '');
            return `<div class="fr${f.dead ? ' dead' : ''}${f === g.hover ? ' hov' : ''}${f === tg && !f.dead ? ' tg' : ''}" data-i="${i}"><b>${esc(f.shown)}</b><span>${esc(n)}</span><div class="bar"><s style="width:${clamp(f.hp / f.maxhp, 0, 1) * 100}%"></s></div><small>${f.dead ? '' : !f.boss && K.kills > 2 ? `${Math.max(0, Math.ceil(f.hp))}/${f.maxhp}` : f.hp < f.maxhp ? cond(f) : ''}</small></div>`;
          })
          .join('') +
        (L.length > max ? `<p>and ${L.length - max} more</p>` : '') +
        (g.thralls.length
          ? `<h4 class="pals">Charmed</h4>` +
            g.thralls
              .map(
                f =>
                  `<div class="fr pal"><b>${esc(f.shown)}</b><span>Fights for you</span><div class="bar"><s style="width:${clamp(f.hp / f.maxhp, 0, 1) * 100}%"></s></div><small>${f.hp < f.maxhp ? cond(f) : ''}</small></div>`,
              )
              .join('')
          : '');
    E.hidden = !L.length;
    if (this.foeH !== html) {
      E.innerHTML = html;
      this.foeH = html;
    }
    this.loreCard(g.hover?.foe ? g.hover : tg?.foe && !tg.dead ? tg : F.foes.find(f => !f.dead));
  },
  /** What the party knows about one enemy. */
  loreCard(f) {
    const g = this.g,
      E = $('#lore');
    E.hidden = !f || !(g.paused || g.hover === f);
    if (E.hidden) return;
    const K = g.know(f.mk),
      M = f.M,
      k = K.kills,
      q = '<i>not known yet</i>',
      m = g.px ? 1 : g.diff.dmg * (1 + g.vet() * 0.12),
      extra = g.px ? g.toughness(f).dmg : 0,
      dmg = [...new Set(M.at)].map(a =>
        range(a)
          .split(' to ')
          .map(n => Math.max(1, Math.round(n * m) + extra))
          .join(' to '),
      ),
      row = (n, v) => `<dt>${n}</dt><dd>${v}</dd>`,
      T = traitsOf(f.mk, g.px).filter(t => K.t[t]);
    const hp = f.boss
        ? '<i>more than you have ever seen</i>'
        : k > 2
          ? `${Math.max(0, Math.ceil(f.hp))} of ${f.maxhp}`
          : k > 0
            ? f.champ
              ? 'far more than others of its kind'
              : `usually ${g.px ? g.heartiness(f) : range(M.hd)}`
            : q,
      more = f.boss
        ? ''
        : k < 1
          ? 'Kill one to learn how much damage it can take.'
          : k < 3
            ? `Kill ${3 - k === 1 ? 'one' : 'two'} more to learn its armour class and exact hit points.`
            : '';
    const html = `<h3>${esc(f.shown)}</h3>${f.boss && M.title ? `<h5>${esc(M.title)}</h5>` : ''}<p>${esc(LORE[f.mk].d)}</p><dl>${row('Hit points', hp)}${row('Damage', k > 0 ? `${dmg.join(', ')} a hit` : q)}${row('Armour class', k > 2 ? f.ac() : q)}${(o => (o ? row(`${esc(g.lead.name)}'s chance to hit`, `${o.pct}%, needs ${o.need}`) : ''))(g.lead ? g.hitChance(g.lead, f) : null)}</dl>${(f.champ || []).map(k => `<p class="tr"><b>${MARKS[k].n}.</b> ${MARKS[k].d}</p>`).join('')}${T.map(t => `<p class="tr">${traitText(t, g.px)}</p>`).join('')}${more ? `<p class="more">${more}</p>` : ''}`;
    if (this.loreH !== html) {
      E.innerHTML = html;
      this.loreH = html;
    }
  },
  /** Takes the account of the last fight away, before the party is somewhere else. */
  before() {
    this.afterT = 0;
    $('#after').classList.remove('on');
  },
  /** A short account of the fight once it is over. */
  after(s, xp) {
    const E = $('#after');
    E.innerHTML = `<b>The fight is over</b><span>${esc(s)}</span>${xp ? `<em>${xp.toLocaleString()} experience</em>` : ''}`;
    this.topT = this.afterT = performance.now() + this.pop(E, 10) * 1000;
    this.makeRoom();
  },

  // ---- the plan, drawn on the floor ----
  route(a, from, to) {
    const W = this.g.world;
    if (!W.walkable(to.x, to.z)) return null;
    if (W.direct(from.x, from.z, to.x, to.z)) return [to];
    const p = W.path(from, to, true);
    return p?.length ? p : null;
  },
  /** Whether somebody can get close enough to a target this turn. */
  canGet(a, t, R) {
    const g = this.g,
      D = dist(a, t);
    if (D < R && g.world.los(a, t)) return true;
    const p = this.route(a, a, t);
    if (!p) return false;
    let l = 0,
      q = a;
    for (const k of p) {
      l += Math.hypot(k.x - q.x, k.z - q.z);
      q = k;
    }
    return l - Math.min(R, 2.2) <= g.walkLeft(a) + 0.1 || (D - R <= g.walkLeft(a) * 0.8 && g.world.los(a, t));
  },
  /** The outline of everywhere that can be reached this turn. */
  region(x, P, a) {
    const g = this.g,
      w = g.world.map.w,
      M = g.reachable(a);
    if (M.size < 2) return;
    if (this.rgM !== M) {
      this.rgM = M;
      const E = (this.rgE = []);
      for (const k of M.keys()) {
        const X = k % w,
          Z = (k / w) | 0;
        if (!M.has(k - 1)) E.push([X, Z, X, Z + 1]);
        if (!M.has(k + 1)) E.push([X + 1, Z, X + 1, Z + 1]);
        if (!M.has(k - w)) E.push([X, Z, X + 1, Z]);
        if (!M.has(k + w)) E.push([X, Z + 1, X + 1, Z + 1]);
      }
    }
    x.beginPath();
    for (const [a0, b0, a1, b1] of this.rgE) {
      const p = P(a0, b0),
        q = P(a1, b1);
      x.moveTo(p.x, p.y);
      x.lineTo(q.x, q.y);
    }
    x.globalAlpha = 0.55;
    x.strokeStyle = '#000';
    x.lineWidth = 5;
    x.stroke();
    x.globalAlpha = g.aim === 'move' ? 1 : 0.7;
    x.strokeStyle = '#8fc7e8';
    x.lineWidth = 2.2;
    x.stroke();
    x.globalAlpha = 1;
  },
  plan() {
    const g = this.g,
      c = $('#plan'),
      x = c.getContext('2d'),
      cue = $('#cue'),
      T = g.turns,
      my = T && !g.paused && g.mover === g.lead && !g.lead.act ? g.lead : null,
      on = (g.paused || my) && g.world && !this.modal() && !$('#hud').hidden;
    if (!on) {
      if (this.planOn) {
        x.clearRect(0, 0, c.width, c.height);
        cue.hidden = true;
        this.planOn = 0;
      }
      return;
    }
    this.planOn = 1;
    const r = Math.min(2, devicePixelRatio || 1),
      w = innerWidth,
      h = innerHeight;
    if (c.width !== ((w * r) | 0) || c.height !== ((h * r) | 0)) {
      c.width = w * r;
      c.height = h * r;
    }
    x.setTransform(r, 0, 0, r, 0, 0);
    x.clearRect(0, 0, w, h);
    x.lineCap = 'round';
    const W = g.world,
      P = (X, Z) => g.proj(X, W.floorY(X, Z) + 0.06, Z),
      stroke = (col, lw, al, dash) => {
        x.setLineDash(dash || []);
        x.globalAlpha = al * 0.7;
        x.strokeStyle = '#000';
        x.lineWidth = lw + 3;
        x.stroke();
        x.globalAlpha = al;
        x.strokeStyle = col;
        x.lineWidth = lw;
        x.stroke();
        x.globalAlpha = 1;
        x.setLineDash([]);
      };
    const line = (L, col, lw = 2.5, al = 1, dash) => {
        x.beginPath();
        L.forEach((p, i) => {
          const q = P(p.x, p.z);
          i ? x.lineTo(q.x, q.y) : x.moveTo(q.x, q.y);
        });
        stroke(col, lw, al, dash);
      },
      ring = (X, Z, R, col, al = 1, fill) => {
        x.beginPath();
        for (let i = 0; i <= 36; i++) {
          const q = P(X + Math.cos((i / 18) * Math.PI) * R, Z + Math.sin((i / 18) * Math.PI) * R);
          i ? x.lineTo(q.x, q.y) : x.moveTo(q.x, q.y);
        }
        if (fill) {
          x.globalAlpha = 0.16;
          x.fillStyle = col;
          x.fill();
        }
        stroke(col, 2, al);
      };
    // An arrow from one creature to another. `bend` keeps two opposing arrows apart.
    const arrow = (a, b, col, al, lw, bend = 0, dash) => {
      const dx = b.x - a.x,
        dz = b.z - a.z,
        l = Math.hypot(dx, dz) || 1,
        ux = dx / l,
        uz = dz / l,
        s = Math.min(l * 0.3, (a.r || 0) + 0.15),
        e = Math.min(l * 0.4, (b.r || 0.1) + 0.25),
        A = { x: a.x + ux * s, z: a.z + uz * s },
        B = { x: b.x - ux * e, z: b.z - uz * e },
        C = { x: (A.x + B.x) / 2 - uz * bend, z: (A.z + B.z) / 2 + ux * bend },
        L = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14,
          u = 1 - t;
        L.push({ x: u * u * A.x + 2 * u * t * C.x + t * t * B.x, z: u * u * A.z + 2 * u * t * C.z + t * t * B.z });
      }
      line(L, col, lw, al, dash);
      const p = P(L[14].x, L[14].z),
        q = P(L[12].x, L[12].z),
        n = Math.atan2(p.y - q.y, p.x - q.x);
      x.globalAlpha = al;
      x.fillStyle = col;
      x.beginPath();
      x.moveTo(p.x + Math.cos(n) * 8, p.y + Math.sin(n) * 8);
      for (const k of [2.3, -2.3]) x.lineTo(p.x + Math.cos(n + k) * 9, p.y + Math.sin(n + k) * 9);
      x.fill();
      x.globalAlpha = 1;
    };
    if (my) this.region(x, P, my);
    if (!T)
      for (const f of g.fight?.foes || [])
        if (!f.dead && f.target?.up && !(f.fear > 0) && !f.immobile && W.sees(f.x, f.z))
          arrow(f, f.target, FOE, f === g.hover ? 1 : 0.42, f === g.hover ? 3 : 1.8, 0.35, [3, 7]);
    const ends = new Map();
    for (const a of g.party) {
      if (!a.up) continue;
      let at = a;
      const me = a === g.lead,
        al = me ? 1 : 0.6;
      for (const o of [a.order || a.pend, ...(a.queue || [])]) {
        if (!o) continue;
        if (o.k === 'move') {
          const L = at === a && a.path?.length ? a.path : (o.L ||= this.route(a, at, o.p0) || [o.p0]);
          line([at, ...L], GOLD, 2.5, al, [2, 8]);
          const e = L.at(-1);
          ring(e.x, e.z, 0.34, GOLD, al, 1);
          at = { x: e.x, z: e.z };
        } else {
          const t = o.t || o.at?.target,
            sp = o.k === 'cast' && SPELLS[o.id],
            col = sp ? sp.col : o.k === 'use' ? GOLD : RED;
          if (t === a || (sp && sp.target === 'self')) {
            ring(a.x, a.z, 0.55, col, al, 1);
            continue;
          }
          const b = t || o.at || o.o;
          if (!b) continue;
          arrow(at, b, col, al, 3, at === a ? 0.35 : 0);
          if (sp?.rad) ring(b.x, b.z, sp.rad, col, al * 0.8, 1);
          if (o.k === 'attack' && dist(at, b) > (a.st.w.range || 2)) at = { x: b.x, z: b.z };
        }
      }
      ends.set(a, at);
    }
    // The pointer: what a click would do.
    const a = g.lead,
      m = g.mouse,
      hv = g.hover,
      s = g.ready,
      using = g.aim === 'use',
      nm = using && s ? SPELLS[s.id]?.n || SKILLS[s.id].n : '';
    let t,
      sub = '';
    if (!a?.up || !(m.over || this.over)) {
      cue.hidden = true;
      return;
    }
    const then = g.keys.shift && a.order ? 'Then ' : '',
      low = q => (then ? q[0].toLowerCase() + q.slice(1) : q),
      from = then ? ends.get(a) || a : a;
    if (hv?.foe && g.aim !== 'move') {
      t = using ? `${nm} on ${hv.shown}` : `Attack ${hv.shown}`;
      arrow(from, hv, using ? SPELLS[s.id]?.col || RED : RED, 0.8, 2.5, 0.35, [6, 6]);
      const far = my && !this.canGet(a, hv, using ? SPELLS[s.id]?.range || g.skillReach(a, s.id, hv) : a.st.w.range || g.reach(a, hv)),
        o = using || far ? null : g.hitChance(a, hv);
      if (far) sub = `Too far to reach this turn, but ${a.name} can move closer`;
      else if (o) sub = `Needs ${o.need} or more on a d20 (${o.pct}%)`;
      else if (!using) sub = `${cond(hv)}${state(hv) ? `, ${state(hv).toLowerCase()}` : ''}`;
      const w = using && wideOf(a, s.id);
      if (w) ring(hv.x, hv.z, w, SPELLS[s.id]?.col || GOLD, 0.8, 1);
    } else if (g.aim === 'attack') t = 'Click an enemy to attack it';
    else if (using) {
      const sp = SPELLS[s.id],
        G = g.ground();
      if (sp?.target === 'enemy' || ['knock', 'smite', 'pin'].includes(s.id)) t = `Click an enemy for ${nm}`;
      else {
        t = hv?.side === 'party' ? `${nm} on ${hv.name}` : `${nm} here`;
        if (wideOf(a, s.id)) ring(G.x, G.z, wideOf(a, s.id), sp?.col || GOLD, 0.9, 1);
        if (sp?.range && Math.hypot(G.x - a.x, G.z - a.z) > sp.range) sub = 'Out of range from here';
      }
    } else if (hv?.side === 'party' && g.aim !== 'move') t = hv.down ? `Help ${hv.name} up` : `Choose ${hv.name}`;
    else if (hv && g.aim !== 'move') t = hv.label || (hv.item || hv.gold ? 'Pick this up' : hv.name || '');
    else {
      const G = g.ground(),
        key = [G.x.toFixed(1), G.z.toFixed(1), from.x.toFixed(1), from.z.toFixed(1)].join();
      if (this.rk !== key) {
        this.rk = key;
        this.rt = W.known[W.map.i(Math.floor(G.x), Math.floor(G.z))] ? this.route(a, from, G) : null;
      }
      if (!this.rt) t = `${a.name} cannot get there`;
      else {
        line([from, ...this.rt], GOLD, 2.5, 0.75, [2, 8]);
        const e = this.rt.at(-1);
        ring(e.x, e.z, 0.34, GOLD, 0.9);
        let l = 0,
          p = from;
        for (const q of this.rt) {
          l += Math.hypot(q.x - p.x, q.z - p.z);
          p = q;
        }
        const n = Math.max(1, Math.round(l / g.speed(a))),
          can = my ? g.walkLeft(a) : 0;
        t = 'Move here';
        sub = my
          ? l > can + 0.1
            ? `Too far for this turn. ${a.name} will go as far as possible`
            : `Uses ${Math.round((l * 6) / 5) * 5} of ${Math.round((can * 6) / 5) * 5} feet`
          : `About ${n} second${n > 1 ? 's' : ''} away`;
      }
    }
    cue.hidden = !t || !!this.over;
    if (t) {
      const H = `<b>${esc(then + low(t))}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`;
      if (this.cueH !== H) {
        cue.innerHTML = H;
        this.cueH = H;
      }
      const tz = g.opt?.text || 1;
      const at = g.keyMark ? g.proj(g.keyMark.x, 1.2, g.keyMark.z) : m;
      cue.style.transform = `translate(${(clamp(at.x + 20, 0, w - 340 * tz) / tz) | 0}px,${(clamp(at.y + 18, 0, h - 80 * tz) / tz) | 0}px)`;
    }
  },
};

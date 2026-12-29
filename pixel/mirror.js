// The undead copies in the Mirror Room. Each is made from one person of the party when the fight begins, with the same weapon, armour, spells and prayers.
// The rules of a fight ask `plan` what a copy would cast, and `cast` does it. Whoever is not copied never comes here.
import { ABIL, aloud, boltsOf, cureOf, diceOf, harmOf, rangeOf } from './rules.js';
import { armed } from './weapons.js';
import { isA } from './classes.js';

/** What a copy has of the hit points of the person. With all of them, a room would be much harder than the others on its level. */
export const FAINT = 0.65;
export const copyHp = (max, grow, more = 1) => Math.max(1, Math.round(max * FAINT * grow * more));
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  near = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= 1;
/** Talents that only make numbers better, and work for both sides. */
const KEEPS = ['unbroken', 'steady', 'sculpt', 'bolts', 'balm', 'grace', 'triple'];

/** What a copy of `h` has on top of an ordinary enemy. `h` is somebody of the party in this fight. */
export function copyOf(h) {
  const u = {
    name: `Undead ${h.name}`,
    like: h.kind,
    cls: h.cls,
    lv: h.lv,
    ac: h.ac,
    thac0: h.thac0,
    sv: h.sv,
    mv: h.mv,
    own: h.hit || 0,
    plus: h.plus,
    arms: { ...h.arms },
    spells: [...(h.spells || [])],
    prayers: [...(h.prayers || [])],
    bar: [...h.bar],
    uses: { ...h.uses },
    cd: {},
    tal: h.tal.filter(t => KEEPS.includes(t)),
    ...(h.arc && { arc: { ...h.arc } }),
    ...(h.pow && { pow: h.pow }),
    ...(h.pray && { pray: h.pray }),
    ...(h.triple && { triple: h.triple }),
  };
  return Object.assign(u, wielding(u, waysOf(u)[0]));
}
/** What it can attack with, the one it likes best first: the weapon in its hand, the other one, and the cantrip of a mage. */
export function waysOf(u) {
  const { lead, near: close, far: away } = u.arms || {},
    can = u.bar.find(k => ABIL[k].can),
    L = [can, lead, away, close, ...(lead ? [] : [u.bar[0]])].filter(k => k && (ABIL[k] || armed(k)));
  return [...new Set(L)];
}
/** The numbers of an attack with `k`, under the names that every enemy has them by. */
export function wielding(u, k, more = { hit: 0, dmg: 0 }) {
  const W = armed(k),
    mind = !!ABIL[k]?.can,
    [n, s, p] = diceOf(u, k) || [1, 4, u.plus || 0];
  return {
    way: k,
    dmg: [n, s, p + more.dmg],
    hit: (mind && u.arc ? u.arc.hit : u.own) + (W?.hit || 0) + (ABIL[k]?.aim || 0) + more.hit,
    range: W?.near ? 0 : rangeOf(u, k) || 0,
    shot: ABIL[k]?.shot || W?.shot || 'arrow',
    swings: W?.throws ? 2 : 1,
  };
}
/** Before each turn it chooses how to attack: with a bow or a cantrip from afar, and with the other weapon when somebody stands beside it. */
export function choose(F, u) {
  for (const k in u.cd) if (u.cd[k]) u.cd[k]--;
  const L = waysOf(u).filter(k => !u.cd[k] && !(F.hush && aloud(k))),
    beset = F.up.some(h => near(h, u)),
    of = k => wielding(u, k, u.more),
    close = L.find(k => !of(k).range),
    ranged = L.find(k => of(k).range);
  // A thief who can stab somebody from behind puts the bow away.
  const k = (beset && close && !ABIL[ranged]?.can ? close : 0) || (L[0] ?? waysOf(u).at(-1));
  Object.assign(u, of(k));
}
/** A crossbow has to be loaded again. */
export function shotWith(u) {
  const W = armed(u.way);
  if (W?.cd && u.range) u.cd[u.way] = W.cd;
}

const mean = ([n, s, p = 0]) => (n * (s + 1)) / 2 + p,
  worthOf = (t, n) => Math.min(t.hp, n) + (n >= t.hp ? 3 : 0),
  lost = t => t.max - t.hp;
/** What a blast on these squares is worth: the harm to the party, less twice the harm to its own side. */
function blastWorth(F, u, k, tiles) {
  const A = ABIL[k],
    n = mean(harmOf(u, k)),
    seen = tiles.map(p => F.at(...p)).filter(q => q && !q.down && !q.dead);
  let v = 0;
  for (const q of seen) {
    const e = A.sure ? n : n * (1 - F.save(q, u, A.save || 'spell') / 200);
    if (q.side === 'hero') v += worthOf(q, e);
    else if (!F.spared(u, q, A)) v -= 2 * Math.min(q.hp, e);
  }
  return v;
}
/** Every spell and prayer that a copy knows how to use. `aim` is what it is meant for: somebody of the party, a square, one of its own side, or itself. `v` says what it is worth. */
const DEEDS = {
  missile: { aim: 'foe', v: (F, u, t) => worthOf(t, boltsOf(u) * 3.5) },
  acid: { aim: 'foe', v: (F, u, t) => Math.min(t.hp, mean(harmOf(u, 'acid')) + 12) },
  orb: { aim: 'foe', v: (F, u, t) => worthOf(t, mean(diceOf(u, 'orb')) * 0.7) },
  smite: { aim: 'foe', v: (F, u, t) => worthOf(t, mean(diceOf(u, 'smite')) * 0.7) },
  hold: { aim: 'area', v: (F, u, c, L) => dazed(F, u, L, 'hold', 7) },
  sleep: { aim: 'area', v: (F, u, c, L) => dazed(F, u, L, 'sleep', 6) },
  slow: { aim: 'area', v: (F, u, c, L) => dazed(F, u, L, 'slow', 2.5) },
  command: { aim: 'foe', v: (F, u, t) => (t.held ? 0 : 6 * (1 - F.save(t, u, 'spell') / 100)) },
  fireball: { aim: 'area', blast: 1 },
  ice: { aim: 'area', blast: 1 },
  flames: { aim: 'area', blast: 1 },
  light: { aim: 'area', v: (F, u, c, L) => L.reduce((n, p) => n + (F.at(...p)?.side === 'hero' && !F.at(...p).down ? 13 : 0), 0) },
  bolt: { aim: 'line', blast: 1 },
  hands: { aim: 'fan', blast: 1 },
  cone: { aim: 'fan', blast: 1 },
  web: { aim: 'area', v: (F, u, c, L) => trapped(F, L, 4) },
  grease: { aim: 'area', v: (F, u, c, L) => trapped(F, L, 2.5) },
  cure: { aim: 'own', v: (F, u, t) => healed(F, u, t, 'cure') },
  serious: { aim: 'own', v: (F, u, t) => healed(F, u, t, 'serious') },
  lay: { aim: 'own', v: (F, u, t) => healed(F, u, t, 'lay') },
  miracle: { aim: 'self', v: F => ours(F).reduce((n, q) => n + Math.min(15, lost(q)) * 0.5, 0) - 6 },
  bless: { aim: 'self', v: (F, u) => (u.blessed || !close(F, u, 6) ? 0 : 1.6 * ours(F).length) },
  prayer: { aim: 'self', v: (F, u) => (u.blessed || !close(F, u, 6) ? 0 : 1.7 * ours(F).length) },
  protect: { aim: 'own', v: (F, u, t) => (t.safe ? 0 : 2.5 * beside(F, t)) },
  aid: { aim: 'own', v: (F, u, t) => (t.aided ? 0 : 2.5 * beside(F, t)) },
  stone: { aim: 'own', v: (F, u, t) => (t.stone ? 0 : 3.5 * beside(F, t)) },
  haste: { aim: 'own', v: (F, u, t) => (t === u || t.hasted ? 0 : t.range ? 5 : 4 + 2 * beside(F, t)) },
  mirror: { aim: 'self', v: (F, u) => (u.images || !close(F, u, 5) ? 0 : 5.5) },
  shield: { aim: 'self', v: (F, u) => (u.disc ? 0 : F.up.filter(h => h.arms?.far).length * 2.5) },
};
const ours = F => F.foes.filter(f => !f.charmed),
  close = (F, u, d) => F.up.some(h => far(h, u) <= d),
  beside = (F, t) => F.up.filter(h => near(h, t)).length;
const healed = (F, u, t, k) => {
  const n = Math.min(lost(t), mean(cureOf(k, u.plus, u.pray, u.tal)));
  return t.hp < t.max * 0.6 ? n * 0.9 : 0;
};
function dazed(F, u, L, k, v) {
  return L.map(p => F.at(...p))
    .filter(q => q?.side === 'hero' && !q.down && !q.held)
    .reduce((n, q) => n + v * (1 - F.save(q, u, ABIL[k].save || 'spell') / 100), 0);
}
function trapped(F, L, v) {
  const on = L.map(p => F.at(...p)).filter(q => q && !q.down && !q.dead);
  return on.reduce((n, q) => n + (q.side === 'hero' ? (q.stuck || q.prone ? 0 : v) : -v * 1.5), 0) - 1;
}
const tilesOf = (F, u, k, c) => {
  const A = ABIL[k],
    how = DEEDS[k].aim;
  return how === 'line' ? F.ray(u, c) : how === 'fan' ? F.fan(u, c, A.cone) : F.area(c, A.rad || 0);
};
/** The best that it could cast from where it stands, as { k, t, v }, or null. */
export function plan(F, u, aims) {
  let best = null;
  for (const k of new Set(u.bar)) {
    const D = DEEDS[k],
      A = ABIL[k];
    if (!D || u.uses[k] === 0 || u.cd[k] || (F.hush && aloud(k))) continue;
    const goals = D.aim === 'self' ? [u] : D.aim === 'own' ? ours(F) : aims,
      reach = D.aim === 'line' ? A.range : D.aim === 'fan' ? A.range + 1 : rangeOf(u, k) || 99;
    for (const t of goals) {
      if (t !== u && (far(u, t) > reach + 0.3 || !F.sees(u, t))) continue;
      const L = ['area', 'line', 'fan'].includes(D.aim) ? tilesOf(F, u, k, t) : null,
        v = D.blast ? blastWorth(F, u, k, L) : D.v(F, u, t, L);
      if (v > (best?.v ?? 2)) best = { k, t, v };
    }
  }
  return best;
}
/** Does what `plan` found. */
export function cast(F, u, { k, t }) {
  const A = ABIL[k],
    { x, y } = t,
    D = DEEDS[k],
    say = (q, s, c = 'bad') => F.emit('txt', { t: q.id, s, c }),
    aura = (q, c, o = {}) => F.emit('aura', { u: u.id, t: q.id, c, ...o }),
    L = ['area', 'line', 'fan'].includes(D.aim) ? tilesOf(F, u, k, t) : [],
    prey = L.map(p => F.at(...p)).filter(q => q?.side === 'hero' && !q.down);
  if (u.uses[k]) u.uses[k]--;
  if (A.cd) u.cd[k] = A.cd;
  F.emit('txt', { t: u.id, s: A.n, c: 'bad' });
  if (k === 'missile') F.missiles(u, t);
  else if (['hands', 'cone', 'ice', 'flames', 'acid', 'fireball', 'bolt', 'web', 'grease'].includes(k)) F.hurl(u, k, x, y, L, t);
  else if (k === 'orb' || k === 'smite') {
    const was = { dmg: u.dmg, hit: u.hit, range: u.range, shot: u.shot };
    Object.assign(u, wielding(u, k, u.more), { swings: u.swings, range: A.range, shot: A.shot });
    F.strike(u, t, null);
    Object.assign(u, was);
  } else if (k === 'light') {
    F.emit('boom', { u: u.id, x, y, rad: A.rad, holy: 1 });
    const safe = F.saves(prey, 'spell', q => F.save(q, u));
    for (const q of prey) F.hurt(q, F.roll(5, 6) >> (safe.has(q.id) ? 1 : 0));
  } else if (['hold', 'sleep', 'slow', 'command'].includes(k)) {
    const M = k === 'command' ? [t] : prey;
    F.emit('shot', { u: u.id, ...(k === 'command' ? { t: t.id } : {}), to: [x, y], hit: 1, kind: k === 'sleep' ? 'dust' : k });
    const safe = F.saves(M, A.save || 'spell', q => F.save(q, u, A.save));
    for (const q of M) {
      if (safe.has(q.id)) say(q, 'Resists', 'dim');
      else if (k === 'slow') {
        q.chill = 1;
        say(q, 'Slowed');
      } else {
        // Like the touch of a ghoul, this costs the next turn and no more.
        q.held = 1;
        q.ready = 0;
        q.still = { hold: 'Paralysed', sleep: 'Asleep', command: 'Kneeling' }[k];
        say(q, q.still + '!');
      }
    }
  } else if (k === 'cure' || k === 'serious' || k === 'lay')
    F.mend(t, F.roll(...cureOf(k, u.plus, u.pray, u.tal)), k, u, k === 'lay' ? 'lay' : '');
  else if (k === 'miracle') {
    aura(u, 'ffe9a0', { fx: 'cure', s: 'miracle' });
    for (const q of ours(F)) F.mend(q, 15, 'cure');
  } else if (k === 'bless' || k === 'prayer') {
    aura(u, 'ffe9a0', { wide: 1, fx: 'bless', s: 'bless' });
    for (const q of ours(F)) q.blessed = 3;
  } else if (k === 'protect') {
    t.safe = 1;
    aura(t, 'fff0b0', { fx: 'protect', s: 'circle' });
  } else if (k === 'aid') {
    t.aided = 1;
    t.max += 12;
    t.hp += 12;
    aura(t, 'ffb0a0', { fx: 'aid', s: 'aid' });
  } else if (k === 'stone') {
    t.stone = 1;
    aura(t, 'b8b0a8', { fx: 'stone', s: 'stone' });
  } else if (k === 'haste') {
    t.hasted = 2;
    aura(t, 'ffe08a', { fx: 'haste', s: 'haste' });
  } else if (k === 'mirror') {
    u.images = 3;
    aura(u, 'b8d0ff', { fx: 'mirror', s: 'mirror' });
  } else if (k === 'shield') {
    u.disc = 1;
    aura(u, '7ab8ff', { fx: 'shield', s: 'shield' });
  }
}
/** Whether a blow of it comes from behind, which is what a thief waits for. */
export const sneaks = u => !!u.like && !u.range && isA(u, 'thief');

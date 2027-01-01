// Locks that are worked by hand, and what can be tried at a closed door with enemies behind it. The rules and the words are those of the pixel version:
// pixel/locks.js, pixel/approach.js and pixel/doorstep.js. This file fits them to the levels and the fights here.
// A level keeps its locks in `locks`, by 'd' or 'p' with the number of the door or the chest, and in `tries` what was tried, by the number of the room.
import { TOP, makeLock, tryLock as turn, nextGuess, bonusOf, score } from '../pixel/locks.js';
import { SKILLS as WAYS, ajar, angry, restless, surprised, triesOf, warned, worked } from '../pixel/approach.js';
import { isA } from '../pixel/classes.js';
import { areDead, tell } from '../pixel/doorstep.js';
import { clamp, d20, dist } from './util.js';
import { LEVELS } from './data.js';
import { ROUND } from './combat.js';
import { S } from './audio.js';

/** Which enemy of the pixel version each one here is like, when it comes to talking and praying. Whoever is not named understands no words, and is not dead. */
export const KIN = {
  skeleton: 'skel',
  skelarcher: 'archer',
  skelguard: 'guard',
  zombie: 'zombie',
  monk: 'monk',
  pall: 'pall',
  doorward: 'doorward',
  ghoul: 'ghoul',
  shadow: 'shadow',
  gravehound: 'hound',
  chorister: 'chorister',
  frost: 'frost',
  tallow: 'tallow',
  sexton: 'sexton',
  heap: 'heap',
  mender: 'mender',
  shroud: 'shroud',
  gnoll: 'gnoll',
  gnollbow: 'gnollbow',
  gnollchief: 'gnollchief',
  ogre: 'ogre',
  troll: 'troll',
  spider: 'spider',
  spiderling: 'spiderling',
  cube: 'cube',
  jelly: 'jelly',
  friar: 'friar',
  bard: 'bard',
  copy: 'copy',
  wight: 'wight',
  cultist: 'sworn',
  ringer: 'ringer',
  hound: 'hellhound',
  revenant: 'revenant',
  cinder: 'cinder',
  stoker: 'stoker',
  miner: 'miner',
  iron: 'iron',
  slag: 'slag',
  hammerman: 'hammerman',
  chainman: 'chainman',
};
const AREA = { l1: 'undercroft', l2: 'ossuary', l3: 'ossuary', l4: 'ossuary', l5: 'foundry', l6: 'foundry' },
  FOUR = 4;
const within = (o, a) => a.x >= o.x && a.x < o.x + o.w && a.z >= o.z && a.z < o.z + o.h;
/** Somebody whom the story, a reward or a post keeps where they are. */
const posted = f => f.boss || f.champ || f.unique || f.drop;
const weakest = L => [...L].sort((a, b) => a.maxhp - b.maxhp);

/** What the log says of it as the fight begins. Whoever sneaked in is seen to have done so. */
const SHOWS = {
  door: 'The closest enemies are on the floor',
  oath: 'The weakest enemies flee for two rounds',
  snare: 'The closest enemies are caught in snares',
  prayer: 'Some of the dead have lain down for good',
  marks: 'The ward that protected them is broken',
};

/** Mixed into Game. */
export const Doorway = {
  // ---- locks ----
  /** Opens the screen of a lock. `done` is called with whether it was broken. */
  workLock(key, { door = 0, pen = 0, needle = 0 }, done) {
    const L = this.levels[this.levelId],
      D = LEVELS[this.levelId].depth;
    const old = L.locks?.[key];
    // Before v4.136.0 a lock showed which numbers were right, and took three wrong tries. One that somebody had begun to work on starts again.
    if (!old || (old.left > 0 && !old.coded)) {
      const lock = makeLock(Math.random, AREA[this.levelId] || 'undercroft', D);
      lock.coded = 1;
      if (old) lock.trap = old.trap;
      else if (needle !== null) lock.trap = needle ? lock.trap || 3 + D : 0;
      L.locks = { ...L.locks, [key]: lock };
    }
    this.atLock = { lock: L.locks[key], door, pen, done, by: this.thief(), note: '' };
    this.ui.open('lock');
  },
  /** How good the thief is with this lock, in a hundred: what they know about locks, and how hard this one is. Skill adds guesses. */
  lightness() {
    const Q = this.atLock;
    return Q.by ? clamp(Math.round(Q.by.st.skills.ol - Q.pen * 0.4 + 12), 5, 90) : 0;
  },
  /** Numbers for the dials to start on, how many guesses are left, and what every guess so far has told. */
  dials() {
    const K = this.atLock.lock;
    return {
      set: nextGuess(K),
      top: TOP,
      left: K.left + (K.log.length ? 0 : bonusOf(this.lightness())),
      said: K.log.map(q => ({ guess: q.guess, ...score(K.code, q.guess) })),
    };
  },
  /** One try with these numbers. Returns 'open', 'jam' or 'go on', or null if it cannot be made. */
  tryNumbers(set) {
    const Q = this.atLock;
    if (!Q.by || Q.lock.log.some(q => String(q.guess) === String(set))) return null;
    const how = turn(Q.lock, set, this.lightness());
    if (!how) return null;
    S.lock();
    Q.note = '';
    if (how === 'jam') Q.note = `The lock has jammed. No pick will open it now.${this.prick(Q.by)}`;
    if (how === 'open') {
      const n = 40 * LEVELS[this.levelId].depth;
      this.log(`${Q.by.name} opens the lock, and the party gains ${this.award(n)} experience`, 'good');
      this.gainXP(n);
      this.lockDone(false);
    }
    return how;
  },
  /** Anybody can break a lock, and it always works. */
  breakLock() {
    const Q = this.atLock,
      m = this.party.filter(p => p.up).sort((a, b) => b.st.ab.str - a.st.ab.str)[0] || this.lead;
    S.smash();
    if (Q.door) {
      this.log(`${m.name} breaks the door in`, 'good');
      this.scathe(m, 3 + LEVELS[this.levelId].depth);
    } else this.log(`${m.name} breaks the lid. The potions inside are broken, and half of the gold is lost`, 'warn');
    this.prick(m);
    this.lockDone(true);
  },
  prick(m) {
    const n = this.atLock.lock.trap;
    if (!n) return '';
    this.atLock.lock.trap = 0;
    this.log(`A needle springs out of the lock`, 'bad');
    this.scathe(m, n);
    return ` A needle springs out of it, and ${m.name} loses ${n} hit points.`;
  },
  lockDone(broken) {
    const f = this.atLock.done;
    this.ui.closeAll();
    this.atLock = null;
    f(broken);
  },

  // ---- doors ----
  /** The room behind a door, and the enemies in it who have not noticed anything, or null. */
  behind(o, a) {
    const R = this.world.map.rooms?.find(r => r.id === o.d.room);
    if (!R || within(R, a)) return null;
    const L = this.foes.filter(f => !f.dead && !f.hold && within(R, f));
    return L.length && !L.some(f => f.alert) ? { R, L } : null;
  },
  /** What is known and was tried in a room, in the form that approach.js reads. */
  roomOf(R, L) {
    const T = ((this.levels[this.levelId].tries ||= {})[R.id] ||= { tries: [] });
    return Object.assign(Object.create(T), {
      T,
      tries: T.tries,
      pack: L.map(f => KIN[f.mk] || 'rat'),
      // Here a room can hold a single enemy. Nobody has to stay in it, unless the story or a reward needs them.
      mayEmpty: !L.some(posted),
      kind: R.type === 'vault' || L.some(posted) ? 'post' : 'crypt',
    });
  },
  /** Somebody of the party is about to open this door. Returns true if the party stops in front of it instead. */
  stopAt(o, a) {
    if (this.inFight || a.side !== 'party') return false;
    if (this.atDoor) return true;
    const B = this.behind(o, a);
    if (!B) return false;
    const r = this.roomOf(B.R, B.L);
    // Whoever has tried to break in or sneak in is through already.
    if (ajar(r)) return false;
    this.atDoor = { o, by: a, r, ...B, said: null };
    this.ui.open('door');
    return true;
  },
  /** Who would do something at this door: the best among those who can, and have not had their turn. */
  whoFor(k) {
    const Q = WAYS[k],
      T = this.atDoor.r.tries,
      done = k === 'listen' || Q.opens ? [] : T.filter(t => t.k !== 'listen' && !WAYS[t.k].opens).map(t => t.who),
      L = this.party.filter(p => p.up && (!Q.cls || isA(p.ch, Q.cls))),
      free = L.filter(p => !done.includes(p.name)),
      able = p => p.st.ab[Q.check] + (Q.keen && isA(p.ch, 'thief') ? 100 : 0),
      best = A => A.reduce((a, b) => (able(b) > able(a) ? b : a));
    return L.length ? { who: best(free.length ? free : L), spent: !free.length } : null;
  },
  /** Whether the party can tell the dead whom they are looking for. */
  knowsGirl() {
    return !!this.flag('corvaneDead') || this.q('main') >= 6;
  },
  /** Everything that can be tried here, with what opens the door at the end. `why` says what is in the way, or is ''. */
  waysIn() {
    const { r } = this.atDoor,
      heard = worked(r, 'listen'),
      knows = this.knowsGirl();
    return Object.entries(WAYS)
      .map(([k, Q]) => {
        const w = this.whoFor(k);
        if (!w) return null;
        const p = Q.keen && isA(w.who.ch, 'thief') ? Q.keen : Q.told && knows && areDead(r) ? Q.told : Q.p,
          had = triesOf(r).filter(t => t.k === k);
        return {
          k,
          who: w.who,
          n: Q.n.replaceAll('{who}', w.who.name),
          d: Q.news && knows ? Q.news : Q.d,
          ab: Q.check,
          need: clamp(w.who.st.ab[Q.check] + Math.round(p / 5) - 13, 1, 19),
          opens: Q.opens,
          why: had.some(t => t.ok)
            ? 'It worked'
            : (heard && Q.no?.(r)) ||
              (had.some(t => k === 'listen' || k === 'talk' || t.vain) || w.spent ? (had.length ? 'Tried already' : 'Had a turn') : ''),
        };
      })
      .filter(Boolean)
      .sort((a, b) => !!a.opens - !!b.opens);
  },
  /** Who is inside, in words, for a party that has heard them. */
  inside() {
    const { r, L } = this.atDoor;
    return worked(r, 'listen') ? this.foeWords(L.filter(f => !f.dead)) : '';
  },
  /** One roll. What it brings stays with the room, also when the party steps back. */
  tryAt(k) {
    const Q = this.atDoor,
      o = !Q.said && this.waysIn().find(q => q.k === k);
    if (!o || o.why) return false;
    const W = WAYS[k],
      r = Q.r,
      m = o.who,
      no = W.no?.(r),
      note = ok => {
        r.T.tries = r.tries = [...r.tries, { k, ok, who: m.name, ...(no && { vain: 1 }) }];
      };
    if (no) {
      note(false);
      Q.said = { who: m, ok: false, plain: `It failed. ${no}. Nothing else changes.`, tale: W.vain.replaceAll('{who}', m.name) };
      return true;
    }
    const n = d20(),
      ok = n <= o.need;
    S.dice();
    note(ok);
    const T = (Q.said = {
      who: m,
      ok,
      roll: { n, need: o.need, ab: o.ab },
      plain: W[ok ? 'won' : 'lost'],
      tale: tell({ heard: (this.flags.atDoors ||= {}), seed: this.seed >>> 0 }, r, k, ok, m.name, this.knowsGirl()),
    });
    let xp = ok ? 40 * LEVELS[this.levelId].depth : 0;
    if (ok && k === 'listen') T.plain = `It worked. Behind the door: ${this.inside()}.`;
    if (ok && k === 'talk') {
      xp = this.worthOf(Q.L);
      this.sendOff(Q.L);
      T.free = 1;
    }
    if (ok && k === 'prayer') {
      const gone = weakest(Q.L.filter(f => f.M.rank)).slice(0, restless(r));
      xp = this.worthOf(gone);
      this.sendOff(gone);
      Q.L = Q.L.filter(f => !gone.includes(f));
      r.pack = Q.L.map(f => KIN[f.mk] || 'rat');
      if (!Q.L.length) T.free = 1;
      T.plain = !Q.L.length
        ? `It worked. ${gone.length > 1 ? 'All of them lie' : 'The only one in there lies'} down for good, and nobody is left to fight.`
        : `It worked. ${gone.length > 1 ? `${gone.length} of the undead lie` : 'One of the undead lies'} down for good, and will not be in the fight.`;
    }
    if (ok) {
      T.xp = this.award(xp);
      this.gainXP(xp);
    }
    this.log(`${o.n}|rolled ${n}, needed ${o.need} or less`, ok ? 'good' : 'dim');
    this.ui.dirty = true;
    return true;
  },
  /** What these enemies would bring if they were beaten, with what the party earns on top by going on without resting. */
  worthOf(L) {
    const D = LEVELS[this.levelId].depth;
    return L.reduce((n, f) => n + Math.round(f.M.xp * (D === 1 ? 1.7 : 1) * this.diff.xp * (1 + this.unrested())), 0);
  },
  /** They are not there any more, without a fight and without leaving anything. */
  sendOff(L) {
    for (const f of L) f.dispose();
    this.foes = this.foes.filter(f => !L.includes(f));
  },
  /** From a result back to the door, or through it. */
  goOnAtDoor() {
    const Q = this.atDoor;
    if (!Q?.said) return;
    const through = Q.said.free || ajar(Q.r);
    Q.said = null;
    if (through) this.goIn();
    else this.ui.draw();
  },
  /** Sends the party through an open door into the room, unless it is on its way there already. Whoever clicked the door itself has no way to go on. */
  walkIn(o, R) {
    const h = this.lead;
    if (!h?.up || within(R, h) || h.path?.some(p => within(R, p))) return;
    const [x, z] = o.d.horiz ? [0, 1] : [1, 0],
      k = within(R, { x: o.x + x, z: o.z + z }) ? 1 : -1,
      p = [2.2, 1.5, 1]
        .map(n => ({ x: o.x + x * k * n, z: o.z + z * k * n }))
        .find(q => within(R, q) && this.world.walkable(q.x, q.z, 0.22));
    if (!p) return;
    h.queue = [];
    h.pend = h.hunt = null;
    h.order = { k: 'move', p0: p };
    this.goto(h, p);
  },
  /** The door opens, and the party goes in. */
  goIn() {
    const Q = this.atDoor;
    if (!Q) return;
    this.atDoor = null;
    this.ui.closeAll();
    const { r, L, R, o, by } = Q,
      side = surprised(r) ? 'party' : warned(r) ? 'foe' : '';
    this.ambush = side && { R, side };
    this.openDoor(o, by);
    const opener = r.tries.find(t => WAYS[t.k].opens);
    this.doorBy.a = this.party.find(p => p.name === opener?.who) || by;
    this.walkIn(o, R);
    if (worked(r, 'sneak'))
      for (const p of this.party)
        if (p.up) {
          p.buff('stealth', 45);
          p.crept = 1;
        }
    // A door that comes down is not to be missed, and neither is a hinge that screams.
    if (worked(r, 'door') || side === 'foe') for (const f of L) if (!f.dead) this.alertPack(f);
  },
  /** The door stays closed, and nobody walks on. */
  stepBack() {
    this.atDoor = null;
    for (const p of this.party) {
      p.path = p.order = p.pend = p.hunt = null;
      p.queue = [];
    }
  },
  /** Which side moves first in the fight that is beginning: 'party', 'foe', or nothing if the dice decide. */
  whoFirst() {
    const A = this.ambush;
    this.ambush = null;
    return A && this.foes.some(f => !f.dead && f.alert && within(A.R, { x: f.hx, z: f.hz })) ? A.side : '';
  },
  /** A fight begins, and what was done at the door shows. */
  doorDue(F) {
    const all = this.levels[this.levelId].tries;
    if (!all) return;
    for (const R of this.world.map.rooms || []) {
      const T = all[R.id];
      if (!T?.tries.length || T.due) continue;
      const L = this.foes.filter(f => !f.dead && within(R, { x: f.hx, z: f.hz }));
      if (!L.some(f => F.foes.includes(f))) continue;
      T.due = 1;
      const did = k => worked(T, k),
        plain = L.filter(f => !f.boss),
        o = this.world.doors.find(q => q.d.room === R.id) || R,
        near = [...plain].sort((a, b) => dist(a, o) - dist(b, o)),
        down = did('door') ? near.slice(0, FOUR) : [];
      for (const f of down) f.buff('prone', ROUND);
      if (did('snare')) for (const f of [...near.filter(f => !down.includes(f)), ...down].slice(0, FOUR)) f.buff('web', ROUND);
      // Half a round more, because the first of their turns takes one away before they have run.
      if (did('oath')) for (const f of weakest(plain).slice(0, FOUR)) f.fear = ROUND * (this.mode === 'turns' ? 2.5 : 2);
      if (did('marks')) for (const f of L) f.ward = 1;
      if (angry(T))
        for (const f of plain) {
          f.maxhp = Math.round(f.maxhp * 1.25);
          f.hp = Math.round(f.hp * 1.25);
        }
      if (F.side === 'party' && this.mode !== 'turns') for (const f of L) if (!f.boss) f.buff('stun', ROUND * 0.6);
      if (angry(T)) this.log('These enemies are angry, and harder to beat', 'warn');
      if (F.side === 'foe') this.log('They have heard the party, and move first', 'warn');
      for (const k in SHOWS) if (did(k)) this.log(SHOWS[k], 'good');
    }
  },
};

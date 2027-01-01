// The practice fight: before the party goes down for the first time, a skeleton stands behind Pell's stall. Here are the conversations about it, how it
// begins and ends, and the line for each moment of it. The pixel version has the same in pixel/lesson.js and pixel/practice.js.
//
// The game is put away as a saved game before the fight and taken out again afterwards, so nothing that happens in it is kept.
// `g.drill` is there as long as the fight goes on: { kept: that saved game, done: what has been learned, foes, shown, n: moments counted }.
import { SPELLS } from './data.js';
import { ROUND, skillsOf } from './combat.js';
import { dist, rnd } from './util.js';
import { potion } from './items.js';
import { isA } from '../pixel/classes.js';

const YES = 'We will fight it. Tell us what to do.',
  NO = 'We know how to fight. Bastien can deal with it.',
  LATER = 'We will come back later.';
const begin = { do: g => g.startDrill() },
  over = { do: g => g.set('drill', 1) };
/** What Pell says about it. */
export const PRACTICE = {
  call: {
    t: `"Please help me!" says Pell. "A skeleton has come up from the abbey, and it is standing behind my stall. It is slow and alone, so it is a good enemy to learn on. Bastien the smith is standing by with his hammer, so nobody can die. I will tell you at every step what you can do, and why."`,
    o: [
      [YES, null, begin],
      [NO, 'bastien', over],
      ['First we would like to talk about something else.', 'start'],
      [LATER, null],
    ],
  },
  bastien: {
    t: `"Then I will ask Bastien," says Pell. The smith walks past the stall with his hammer. A minute later he comes back, and the skeleton is destroyed.`,
    o: [['Thank you, Pell.', null]],
  },
  won: {
    t: `"Both of them are destroyed!" says Pell. "Thank you. The green is safe again." He gives the party one of his healing potions. "The fights in the abbey work in the same way, but there are more enemies, and nobody stands by to help. What to do next is always written at the left."`,
    o: [['Thank you, Pell.', null]],
  },
  lost: {
    t: `Bastien comes with his hammer, and he and Pell drive the enemy back behind the stall. Nobody is badly hurt, and nothing has been used up. "It is still there," says Pell. "Do you want to try again, or shall Bastien deal with it?"`,
    o: [
      ['We will try again.', null, begin],
      ['Bastien can deal with it.', 'bastien', over],
      [LATER, null],
    ],
  },
};

/** The second skeleton comes in this round, or when the first one falls. By then everybody has had a turn or two. */
const SECOND = 3;
/**
 * The hit points of each skeleton, for so many in the party. They are not rolled, and an ordinary one would fall before anybody has had time to read.
 * In a free-flowing fight everybody strikes at once, so it has to stand twice as long, and hits only half as hard: see `drillBlow`.
 */
const sturdy = (n, turns) => (turns ? Math.max(12, 4 * n) : 8 * n);
/** In a free-flowing fight, how many seconds pass between one line and the next. The time stands still while a line is read. */
const BREATH = 2.5;
/** Lines that stay until somebody has done what they say, but not for ever. All others have been read once the turn is over. */
const DEEDS = { walk: 2, hit: 4 };

/** What each class does well, if there is something that would help now: { k, t }. */
function own(g, a) {
  const c = a.ch,
    S = skillsOf(c),
    near = g.drill.foes.some(f => !f.dead && dist(f, a) < 5);
  if (S.includes('turn') && !(a.turnCd > 0) && near)
    return { k: 'turn', t: 'Skeletons are undead. "Turn Undead", in the bar below, may make them run away for a while.' };
  if (S.includes('stealth') && !(a.stealthCd > 0) && !a.buffs.stealth)
    return {
      k: 'stealth',
      t: `"Hide in Shadows", in the bar below, hides ${a.name}. The first blow from hiding is a backstab, which does at least double damage.`,
    };
  if (isA(c, 'mage')) {
    const id = g.cantrips(a)[0];
    if (id)
      return {
        k: 'cantrip',
        t: `"${SPELLS[id].n}", in the bar below, is a cantrip: a small spell that never runs out. The other spells are used up until the party rests.`,
      };
  }
  if (S.includes('knock') && !(a.knockCd > 0) && near)
    return { k: 'knock', t: '"Knockdown", in the bar below, can throw an enemy to the ground. It then loses time getting up.' };
  return null;
}
const weak = p => !p.dead && (p.down || p.hp < p.maxhp * 0.5);
/** What `a` can do about wounds. A potion only helps whoever drinks it, and nobody drinks lying on the ground. */
function healing(g, a) {
  const h = weak(a) ? a : g.party.find(weak);
  if (h && isA(a.ch, 'cleric') && g.casts(a, 'cureLight') > 0)
    return {
      k: 'heal',
      t: `${h.name} ${h.down ? 'has fallen' : 'is badly hurt'}. "${SPELLS.cureLight.n}" heals this. Click it in the bar below, and then click ${h.name}.`,
    };
  if (h === a && a.up && g.pack.some(i => i.base === 'potion' && i.sub === 'heal'))
    return {
      k: 'heal',
      t: `${a.name} is badly hurt, and at 0 hit points anybody falls. Press ${g.ui.keyOf('quaff')} to drink a healing potion. That does not use up the action.`,
    };
  return null;
}

/** Mixed into Game. */
export const Drill = {
  /** Whether Pell calls for help. Somebody alone is not sent into a fight, and whoever has been below has had a real one. */
  practice() {
    return this.levelId === 'town' && this.q('main') < 3 && !this.deepest() && !this.flag('drill') && !this.flag('ended') && !this.alone();
  },
  /** Whether the practice fight still has somebody to fight. */
  drilling() {
    const D = this.drill;
    return !!D && !D.ends && D.foes.some(f => !f.dead);
  },
  startDrill() {
    if (this.drill || !this.practice()) return false;
    this.save();
    const kept = JSON.stringify(this.record()),
      n = this.party.filter(p => !p.dead).length;
    this.drill = { kept, done: {}, foes: [], shown: null, tries: {}, calm: 0, next: 0, time: 0, hp: sturdy(n, this.mode === 'turns') };
    // For this fight only: everybody is well, and there is something to drink.
    for (const p of this.party) if (!p.dead) p.hp = p.maxhp;
    if (!this.pack.some(i => i.base === 'potion' && i.sub === 'heal')) this.pack.push(potion('heal', 1));
    if (!this.drillFoe()) {
      this.drill = null;
      return false;
    }
    this.ui.dirty = true;
    return true;
  },
  /** One more skeleton, a few steps away from the one in command and in plain sight. */
  drillFoe() {
    const h = this.lead,
      a0 = rnd.f(0, 6.28);
    let p = null,
      spare = null;
    for (const r of [6, 5, 7, 4, 3])
      for (let k = 0; k < 16 && !p; k++) {
        const x = h.x + Math.cos(a0 + k * 0.393) * r,
          z = h.z + Math.sin(a0 + k * 0.393) * r;
        if (this.world.walkable(x, z, 0.4) && this.world.clear(h.x, h.z, x, z) && !this.crowd(x, z)) {
          // Best is a place that no part of the screen covers.
          const s = this.proj(x, 1, z);
          if (s.x > 280 && s.x < innerWidth - 280 && s.y > 130 && s.y < innerHeight - 190) p = { x, z };
          else spare ||= { x, z };
        }
      }
    p ||= spare || this.freeNear(h.x, h.z);
    if (!p) return null;
    const f = this.spawnFoe({ m: 'skeleton', ...p, alert: true, risen: 1, paid: 1, rot: Math.atan2(h.x - p.x, h.z - p.z) });
    f.hp = f.maxhp = this.drill.hp;
    f.target = h;
    this.fx.dust(p.x, 0.4, p.z, 8);
    this.drill.foes.push(f);
    return f;
  },
  /** What a blow against the party does in the practice fight. */
  drillBlow(n) {
    return this.mode === 'turns' ? n : n / 2;
  },
  /** Called when an enemy dies, before the game looks whether the fight is over. */
  drillKill() {
    const D = this.drill;
    if (D && !D.ends && D.foes.length < 2) this.drillFoe();
  },
  drillTick(dt) {
    const D = this.drill;
    if (!D || D.ends) return;
    const T = this.turns,
      up = D.foes.filter(f => !f.dead);
    if (!this.party.some(p => p.up)) return this.endDrill(false);
    if (!up.length) return this.endDrill(true);
    if (this.fight) D.time += dt;
    for (const f of up) f.fear = Math.min(f.fear || 0, ROUND * 2);
    if (D.foes.length < 2 && (T ? T.n >= SECOND : D.time > ROUND * SECOND)) this.drillFoe();
    // Whoever was turned or lost sight of comes back, or the party would stand on the green with nobody to fight.
    if (this.inFight) D.calm = 0;
    else if ((D.calm += dt) > 2.5) {
      D.calm = 0;
      const f = up[0],
        p = dist(f, this.lead) > 9 && this.freeNear(this.lead.x + rnd.f(-4, 4), this.lead.z + rnd.f(-4, 4));
      if (p) Object.assign(f, p);
      Object.assign(f, { fear: 0, lost: 0, alert: true, path: null, target: this.lead });
    }
    if (this.mode === 'turns') this.drillLearn();
    else this.freeLesson();
  },
  /** Notes what has been done or read since the last look. */
  drillLearn() {
    const D = this.drill,
      T = this.turns,
      s = D.shown;
    if (T && this.mover) {
      if (T.left < ROUND * 0.85) D.done.walk = 1;
      if (T.acted) D.done.hit = 1;
      if (T.auto) D.done.auto = 1;
    }
    if (!s) return;
    if (!T || T.stamp === s.at) return;
    D.shown = null;
    D.tries[s.k] = (D.tries[s.k] || 0) + 1;
    if (D.tries[s.k] >= (DEEDS[s.k] || 1)) D.done[s.k] = 1;
  },
  /** The line for this moment, or an empty text. While the time stands still for a line, the box about that has it. */
  lesson() {
    const D = this.drill;
    if (!D || D.ends || !this.fight) return '';
    const T = this.turns;
    if (this.mode !== 'turns') return this.paused ? '' : D.line || '';
    const q = T && this.turnLesson();
    if (!q) return '';
    if (D.shown?.k !== q.k) D.shown = { k: q.k, at: T.stamp };
    return q.t;
  },
  turnLesson() {
    const { done, foes } = this.drill,
      T = this.turns,
      a = this.mover,
      key = k => this.ui.keyOf(k);
    if (!a) {
      if (T.cur?.foe && !done.foe)
        return { k: 'foe', t: 'Now the skeleton has its turn. Every roll of the dice is written at the lower left.' };
      return null;
    }
    const spent = T.acted && T.swings < 1,
      close = foes.some(f => !f.dead && dist(f, a) < 2);
    if (!done.walk && !close && !T.acted)
      return {
        k: 'walk',
        t: `It is ${a.name}'s turn. The outline on the ground shows how far ${a.name} can go. Click somewhere inside it to walk there.`,
      };
    if (!done.hit && !spent)
      return {
        k: 'hit',
        t: `Click the skeleton to attack it. Point at it first to see the chance to hit. Without a mouse, press ${key('foe')} and then ${key('act')}.`,
      };
    if (spent)
      return done.end
        ? null
        : {
            k: 'end',
            t: `In a turn, everybody can walk and act once, in either order. ${a.name} has acted. Walk on, or press "End turn".`,
          };
    const h = !done.heal && healing(this, a);
    if (h) return h;
    if (!done.auto)
      return { k: 'auto', t: `Not sure what to do? With "Decide for me", ${a.name} plays the rest of this turn without you.` };
    if (!done.second && foes.filter(f => !f.dead).length > 1)
      return { k: 'second', t: 'A second skeleton is here. Attack the same one together: the sooner it falls, the less it hits.' };
    const c = own(this, a);
    if (c && !done[c.k]) return c;
    if (!done.order)
      return { k: 'order', t: 'The pictures along the top show whose turn comes next. Dice decide the order anew in every round.' };
    if (!done.defend)
      return { k: 'defend', t: `"Defend" uses the action as well. Until the next turn, enemies then find it harder to hit ${a.name}.` };
    return null;
  },
  /** Stops a free-flowing fight for the next line, if it is time for one. */
  freeLesson() {
    const D = this.drill;
    if (!this.fight || D.time < D.next || this.paused || this.modal) return;
    D.next = D.time + BREATH;
    const q = this.nextFree();
    if (!q) return;
    D.done[q.k] = 1;
    D.line = q.t;
    this.setPause(true, 'Pell explains', q.t);
    this.mouse.down = this.mouse.rdown = false;
  },
  nextFree() {
    const { done, foes } = this.drill,
      key = k => this.ui.keyOf(k),
      a = this.lead,
      h = !done.heal && healing(this, a),
      L = [
        [
          'hit',
          `The time stands still now. Click the skeleton, and then press ${key('pause')}: ${a.name} attacks it until it falls. The others fight by themselves.`,
        ],
        [
          'pause',
          `Press ${key('pause')} whenever you want to stop the time. You can give orders meanwhile, and ${key('pause')} lets it go on.`,
        ],
        foes.length > 1 && ['second', 'A second skeleton is here. Attack the same one together: the sooner it falls, the less it hits.'],
        ['who', `Click a portrait to command somebody else, or press ${key('hero1')} to ${key('hero' + this.party.length)}.`],
        ['rules', 'The row above the bar says what somebody does without an order: whom to attack, where to stand, and when to drink.'],
      ];
    if (h && done.pause) return h;
    const q = L.find(q => q && !done[q[0]]) || null;
    if (q) return { k: q[0], t: q[1] };
    const c = own(this, a);
    return c && !done[c.k] ? c : null;
  },
  /** The fight is over: everything is as it was before, and Pell speaks. */
  endDrill(won) {
    const D = this.drill;
    if (!D || D.ends) return;
    D.ends = 1;
    // The last blow can still be seen.
    setTimeout(() => {
      // Another game may have been loaded meanwhile.
      if (this.drill !== D) return;
      this.ui.fade(won ? 'The practice fight is won' : 'Bastien steps in', () => {
        if (this.drill !== D) return;
        this.unfold(JSON.parse(D.kept));
        if (won) {
          this.set('drill', 1);
          // Whoever has won knows how a turn goes, so the first real fight does not say it again. It is still to be read under "Hints so far".
          if (this.mode === 'turns') this.hints.turns = this.turnHint;
          this.potion('heal');
        }
        this.save();
        this.markers();
        this.ui.dialog('pell', won ? 'won' : 'lost');
      });
    }, 1600);
  },
};

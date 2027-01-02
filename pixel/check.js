// A saved game that was damaged, by a full disk, a crash or a file that somebody changed, is put right before anything else looks at it. What can be made up for gets a harmless value, and what cannot makes the whole game unreadable, so that a copy of it is kept: see `recall` in view.js.
import { CLASSES, RACES } from './party.js';
import { FOES } from './foes.js';
import { PIECES } from './fittings.js';
import { STAND } from './goals.js';
import { ABIL, GEAR, GW, GH } from './rules.js';
import { BREWS, brewsIn } from './brews.js';
import { goodsIn } from './goods.js';
import { TALES } from './tales.js';
import { TRAPS } from './traps.js';
import { WEAPONS } from './weapons.js';
import { NOTES, talkOf } from './story.js';

const thing = q => !!q && typeof q === 'object' && !Array.isArray(q),
  number = q => typeof q === 'number' && Number.isFinite(q),
  string = q => typeof q === 'string',
  flag = q => typeof q === 'boolean';
const KIND = { n: number, s: string, b: flag, o: thing, a: Array.isArray };
/** Thrown for damage that cannot be put right. */
class Lost extends Error {}
const lost = s => {
  throw new Lost(s);
};

/** How often something had to be put right in the game that was checked last. */
let count = 0;
export const mended = () => count;
const put = (o, k, v) => {
  count++;
  if (v === undefined) delete o[k];
  else o[k] = v;
};
/** Every name in `keys` has to be of this kind, or gets the value. */
const need = (o, kind, keys, v) => {
  for (const k of keys.split(' ')) if (!KIND[kind](o[k])) put(o, k, v === undefined ? lost(k) : structuredClone(v));
};
/** The same for what may be missing. Older versions left some of it out, and `load` in saga.js looks for exactly that, so that nothing is filled in here. */
const may = (o, kind, keys) => {
  for (const k of keys.split(' ')) if (o[k] !== undefined && o[k] !== null && !KIND[kind](o[k])) put(o, k);
};
/** Takes whatever does not belong there out of a list. */
const only = (o, k, ok) => {
  const L = o[k].filter(ok);
  if (L.length !== o[k].length) put(o, k, L);
};
const numbers = (o, keep = 0) => {
  for (const k in o) if (!number(o[k])) put(o, k, keep ? 0 : undefined);
};
/** Whether `f` finds nothing that is lost. */
const sound = f => {
  try {
    f();
    return true;
  } catch (e) {
    if (e instanceof Lost || e instanceof TypeError) return false;
    throw e;
  }
};

/** What somebody carries: finds by name, and ordinary weapons with their improvements. */
const carried = q =>
  string(q) ||
  (thing(q) && Object.hasOwn(WEAPONS, q.k) && number(q.plus) && q.plus >= 0 && q.plus < 10 && (q.shot === undefined || number(q.shot)));
/** A step that can be taken back. It writes over what people have, so all of it has to be sound. */
const step = q =>
  thing(q) &&
  string(q.t) &&
  number(q.mark) &&
  Array.isArray(q.by) &&
  q.by.length === 3 &&
  q.by.every(number) &&
  thing(q.was) &&
  [q.was.stock, q.was.parts, q.was.party].every(Array.isArray) &&
  q.was.stock.every(string) &&
  q.was.parts.every(part) &&
  q.was.party.every(
    m =>
      thing(m) &&
      string(m.id) &&
      Object.hasOwn(WEAPONS, m.wep) &&
      thing(m.plus) &&
      [m.plus.w, m.plus.a].every(n => number(n) && n >= 0 && n < 10) &&
      [m.traded, m.shot].every(n => n === undefined || number(n)) &&
      [m.core, m.core2].every(k => k === undefined || string(k)) &&
      (m.low === undefined || (thing(m.low) && Object.values(m.low).every(number))) &&
      Array.isArray(m.finds) &&
      m.finds.every(string) &&
      (m.goods === undefined || thing(m.goods)) &&
      Array.isArray(m.pack) &&
      m.pack.every(carried),
  );
const part = q => thing(q) && Object.hasOwn(TRAPS, q.k) && number(q.n) && q.n >= 0;

function person(m) {
  if (!thing(m) || !string(m.id) || !CLASSES[m.cls]) lost('somebody');
  need(m, 's', 'name', CLASSES[m.cls].name);
  if (!Object.hasOwn(RACES, m.race)) put(m, 'race', 'human');
  need(m, 'n', 'hp level', 1);
  need(m, 'n', 'xp points look', 0);
  if (!(m.look >= 0 && Number.isInteger(m.look))) put(m, 'look', 0);
  may(m, 's', 'hair cloth');
  if (m.sex !== undefined && !['f', 'm'].includes(m.sex)) put(m, 'sex');
  if (!(m.level >= 1)) put(m, 'level', 1);
  need(m, 'o', 'ab plus', {});
  need(m.ab, 'n', 'str dex con int wis cha', 10);
  need(m.plus, 'n', 'w a', 0);
  for (const k of ['w', 'a']) if (m.plus[k] < 0 || m.plus[k] > 9) put(m.plus, k, 0);
  need(m, 'a', 'talents fresh finds spells rolls', []);
  for (const k of ['talents', 'fresh', 'finds', 'spells']) only(m, k, string);
  only(m, 'rolls', number);
  if (!m.rolls.length) put(m, 'rolls', [CLASSES[m.cls].hd]);
  may(m, 'n', 'raise shot trod fee since');
  may(m, 'a', 'raised prayers pack');
  if (m.pack) only(m, 'pack', carried);
  if (m.raised) only(m, 'raised', k => k in m.ab);
  if (m.prayers) only(m, 'prayers', string);
  may(m, 'o', 'spent tale did low goods');
  if (m.goods) m.goods = goodsIn(m.goods);
  if (m.spent) numbers(m.spent);
  if (m.low) numbers(m.low);
  may(m, 's', 'cantrip core core2 wep line lean tid');
  may(m, 'o', 'own3d');
  if (m.tale && (!TALES[m.tale.id] || !number(m.tale.at))) put(m, 'tale');
  if (m.tale) {
    may(m.tale, 'n', 'd due');
    may(m.tale, 's', 'end');
  }
}
/** The floor of a room: how high every square is, and what stands on it. */
function floor(q) {
  need(q, 'a', 'h');
  if (q.h.length !== GH || !q.h.every(L => Array.isArray(L) && L.length === GW && L.every(number))) lost('floor');
  need(q, 'o', 'props', {});
  for (const k in q.props) if (!/^\d+,\d+$/.test(k) || !string(q.props[k])) put(q.props, k);
  if (q.bell && !(number(q.bell.x) && number(q.bell.y))) lost('bell');
  // What the fight is about has a picture of its own, so it has to be a thing that there is.
  const at = q.bell && `${q.bell.x},${q.bell.y}`;
  if (q.props[at] && ![...Object.values(STAND), 'lit'].includes(q.props[at])) put(q.props, at);
}
const square = q => Array.isArray(q) && number(q[0]) && number(q[1]);
function level(L) {
  if (!thing(L)) lost('level');
  need(L, 'n', 'w h depth');
  need(L, 's', 'area name');
  need(L, 'a', 'cells rooms things');
  if (L.cells.length !== L.h || !L.cells.every(c => string(c) && c.length === L.w)) lost('cells');
  const inside = q => thing(q) && number(q.x) && number(q.y) && q.x >= 0 && q.y >= 0 && q.x < L.w && q.y < L.h;
  if (!inside(L.start)) lost('start');
  need(L.start, 'n', 'a', 0);
  may(L, 'o', 'seen');
  may(L, 'n', 'rev');
  for (const r of L.rooms) {
    if (!thing(r) || !inside(r) || !string(r.id) || !string(r.kind)) lost('room');
    need(r, 's', 'name', 'A room');
    need(r, 'b', 'cleared', false);
    need(r, 'a', 'doors pack');
    if (!r.doors.length) lost('doors');
    need(r, 'o', 'floor');
    floor(r.floor);
    only(r, 'pack', k => Object.hasOwn(FOES, k));
    may(r, 's', 'goal find');
    if (!r.cleared && !(r.goal && r.floor.bell)) lost('goal');
    for (const d of r.doors) if (!inside(d) || !['n', 's', 'w', 'e'].includes(d.side) || !square(d.at)) lost('door');
    may(r, 'b', 'flooded');
    may(r, 'a', 'tries');
    if (r.tries) only(r, 'tries', q => thing(q) && string(q.k));
    may(r, 'n', 'kit end worn met');
    may(r, 'o', 'had');
  }
  for (const t of L.things) {
    if (!inside(t) || !string(t.id) || !string(t.k)) lost('thing');
    may(t, 'n', 'gold potions dmg by sought');
    may(t, 's', 'event note find behind room');
    may(t, 'o', 'lock got');
    may(t, 'a', 'out strong');
    may(t, 'b', 'hidden found used');
    if (t.lock) {
      need(t.lock, 'a', 'code');
      if (!t.lock.code.length || !t.lock.code.every(number)) lost('lock');
      need(t.lock, 'n', 'left', 0);
      need(t.lock, 'a', 'log', []);
      only(t.lock, 'log', q => thing(q) && Array.isArray(q.guess) && q.guess.length === t.lock.code.length);
    }
    if (t.note && !NOTES[t.note]) lost('note');
  }
}
function battle(F, party) {
  floor(F);
  if (!F.bell) lost('bell');
  need(F, 'n', 'depth seed s round next seal toll');
  // Only in fights from before version 4.143.0.
  may(F, 'n', 'potions');
  may(F, 'o', 'brews');
  need(F, 's', 'goal side');
  need(F, 'a', 'units home lairs');
  need(F, 'o', 'surf', {});
  if (![F.home, F.lairs].every(L => L.every(square))) lost('places');
  if (F.ways && !(Array.isArray(F.ways) && F.ways.every(square))) put(F, 'ways');
  may(F, 'a', 'small');
  if (F.small) only(F, 'small', q => square(q) && Object.hasOwn(PIECES.small, q[3]));
  if (F.doom && !(thing(F.doom) || Array.isArray(F.doom))) put(F, 'doom', null);
  if (F.over && !['won', 'lost'].includes(F.over)) put(F, 'over', null);
  for (const u of F.units) {
    if (
      !thing(u) ||
      !number(u.id) ||
      !string(u.kind) ||
      !['hero', 'foe'].includes(u.side) ||
      ![u.x, u.y].every(Number.isInteger) ||
      u.x < 0 ||
      u.y < 0 ||
      u.x >= GW ||
      u.y >= GH
    )
      lost('unit');
    need(u, 's', 'name');
    need(u, 'n', 'hp max ac hit sv thac0 mv left');
    need(u, 'b', 'dead down', false);
    if (u.side === 'foe') {
      if (!Object.hasOwn(FOES, u.kind) || !Array.isArray(u.dmg) || !u.dmg.every(number)) lost('foe');
      if (u.kind === 'copy') {
        // The undead copy of somebody: see mirror.js.
        if (!CLASSES[u.cls] || !thing(u.arms) || !string(u.arms.lead)) lost('copy');
        need(u, 'a', 'bar tal spells prayers', []);
        need(u, 'o', 'uses cd', {});
        only(u, 'bar', k => Object.hasOwn(ABIL, k));
        numbers(u.uses, 1);
        numbers(u.cd, 1);
        need(u, 'n', 'own plus', 0);
        may(u, 's', 'like way still');
      }
      continue;
    }
    if (!party.some(m => m.id === u.kind)) lost('hero');
    need(u, 'a', 'bar tal kit');
    need(u, 'o', 'uses cd');
    for (const k of ['tal', 'kit']) only(u, k, string);
    only(u, 'bar', k => Object.hasOwn(ABIL, k));
    numbers(u.uses, 1);
    numbers(u.cd, 1);
    may(u, 'a', 'spells prayers finds');
    may(u, 'o', 'arms spent had goods');
    if (u.goods) u.goods = goodsIn(u.goods);
    /* missing before version 4.0.0 */ if (u.had) numbers(u.had, 1);
  }
  if (!F.units.some(u => u.side === 'hero') || !F.units.some(u => u.side === 'foe')) lost('sides');
}

const HOME = ['town', 'talk', 'spells', 'intro', 'done', 'lantern'],
  BELOW = ['walk', 'talk', 'note', 'found', 'lock', 'camp', 'spells', 'prep', 'skills', 'fight', 'reward', 'lost', 'lantern', 'done'];
/** Puts a saved game right in place. Returns false if it is of no use. */
export function check(S) {
  count = 0;
  return sound(() => {
    S.party.forEach(person);
    need(S, 'n', 'seed');
    need(S, 'n', 's', S.seed >>> 0);
    need(S, 'n', 'gold potions depth deepest', 0);
    need(S, 'n', 'made', 100);
    if (!string(S.stage)) lost('stage');
    may(S, 'n', 'camps tough visit smith gain paid aims');
    may(S, 'o', 'brews next flags heard enc talk fight haul past tally drill');
    may(S, 'a', 'offers told bag parts deals recruits friends rises rose stock extra seen');
    may(S, 's', 'says journey');
    // What journey.js keeps for the 3D version. That version looks at it when it gets it back.
    may(S, 'o', 'kept');
    if (S.brews) S.brews = brewsIn(S.brews);
    if (S.kept) may(S.kept, 'a', 'used');
    if (S.kept) may(S.kept, 'o', '3d');
    if (!S.tally) put(S, 'tally', {});
    for (const k of ['fights', 'foes', 'rounds', 'fell']) if (!number(S.tally[k])) put(S.tally, k, 0);
    numbers(S.tally);
    for (const k of ['told', 'bag', 'stock', 'extra', 'seen']) if (S[k]) only(S, k, string);
    if (S.parts) only(S, 'parts', part);
    // Each step leads to the one before, so one that is damaged makes all of them useless.
    if (S.deals && !S.deals.every(step)) put(S, 'deals');
    if (S.offers) {
      const n = S.offers.length;
      only(
        S,
        'offers',
        q =>
          thing(q) &&
          string(q.k) &&
          (q.k !== 'find' || Object.hasOwn(GEAR, q.id)) &&
          (q.k !== 'brew' || Object.hasOwn(BREWS, q.id)) &&
          ((!('who' in q) && q.k !== 'plus') || S.party.some(m => m.id === q.who)),
      );
      if (n && !S.offers.length && S.stage === 'reward') S.stage = 'walk';
    }
    for (const k of ['recruits', 'friends']) if (S[k]) only(S, k, m => sound(() => person(m)));
    if (S.rises)
      only(
        S,
        'rises',
        q => thing(q) && S.party.some(m => m.id === q.id) && [q.from, q.to].every(z => thing(z) && number(z.level) && number(z.max)),
      );
    // A level that is damaged is made anew the next time that somebody goes there.
    if (!thing(S.levels)) put(S, 'levels', {});
    for (const d in S.levels) if (!/^[1-6]$/.test(d) || !sound(() => level(S.levels[d])) || S.levels[d].depth !== +d) put(S.levels, d);
    if (![0, 1, 2, 3, 4, 5, 6].includes(S.depth) || (S.depth && !S.levels[S.depth])) {
      put(S, 'depth', 0);
      if (S.stage !== 'done') S.stage = 'town';
      S.enc = S.talk = S.fight = null;
    }
    const home = () => {
        count++;
        S.stage = S.depth ? 'walk' : 'town';
        S.talk = null;
      },
      L = S.levels[S.depth];
    // The only fight in town is the lesson in Pell's back room, see practice.js.
    if (S.drill && (S.depth || S.stage !== 'fight')) put(S, 'drill');
    if (!(S.depth ? BELOW : HOME).includes(S.stage) && !S.drill) home();
    if (!(S.deepest >= S.depth && S.deepest <= 6)) put(S, 'deepest', Math.max(S.depth, ...Object.keys(S.levels).map(Number)));
    if (L) {
      const p = S.pos;
      if (!(
        thing(p) &&
        number(p.x) &&
        number(p.y) &&
        L.cells[Math.floor(p.y)]?.[Math.floor(p.x)] !== undefined &&
        L.cells[Math.floor(p.y)][Math.floor(p.x)] !== '#'
      ))
        put(S, 'pos', { ...L.start });
      need(S.pos, 'n', 'a', 0);
    }
    if (S.enc && !L?.rooms.some(r => r.id === S.enc.room)) put(S, 'enc', null);
    if (S.fight && !(S.stage === 'fight' && (S.enc || S.drill) && sound(() => battle(S.fight, S.party)))) put(S, 'fight', null);
    if (S.talk) {
      may(S.talk, 's', 'said brief who thing id node note found lock');
      if (S.stage === 'talk') need(S.talk, 'a', 'gains', []);
    }
    if (S.stage === 'skills' && !S.talk) put(S, 'talk', { skills: 1 });
    if (
      S.stage === 'talk' &&
      !sound(() => {
        if (!talkOf(S.talk.id).nodes[S.talk.node]) lost('talk');
      })
    )
      home();
    if (S.stage === 'note' && !NOTES[S.talk?.note]) home();
  });
}

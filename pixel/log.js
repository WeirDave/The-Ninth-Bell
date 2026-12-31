// The record of a fight in plain sentences: "Ghoul hits Wren for 6. Paralysed." It is written from the same events that the screen plays back, as
// they are shown, so that it never tells what has not been seen yet. An event that is unknown here is left out.
import { ABIL, basicOf } from './rules.js';

/** How many rounds are kept. */
const KEPT = 6;
const WHAT = { fire: 'Fire', cold: 'Cold', acid: 'Acid', venom: 'Poison' };
const plain = s => s.replace(/[!.]+$/, '');

export const newLog = () => ({ L: [], now: null, order: null });
/** Somebody in the party is about to do something. It is written once something has come of it. */
export function begins(log, u, ab) {
  log.now = null;
  log.order = { u: u.id, s: ab === basicOf(u) || ab === 'seal' || ab === 'wick' ? '' : `${u.name}: ${ABIL[ab].n}.` };
}

const add = (log, e, o) => {
  const q = { r: e.snap?.round ?? log.L.at(-1)?.r ?? 1, side: '', more: [], ...o };
  log.L.push(q);
  return (log.now = q);
};
/** Several people hurt or healed by one thing stand in one line. */
function list(log, e, word, side) {
  const q = log.now?.word === word ? log.now : add(log, e, { word, who: [], side });
  q.who.push([e.t, e.n]);
  return q;
}
/** What happened to somebody goes to the sentence that is about them, or gets one of its own. */
function tell(log, F, e, s) {
  const q = log.now;
  if (q && (q.t === e.t || q.u === e.t)) {
    q.more.push(s);
    return;
  }
  const n = F.unit(e.t);
  if (q?.told === s) q.names.push(n.name);
  else add(log, e, { told: s, names: [n.name], side: n.side });
}
export function write(log, F, e) {
  const name = id => F.unit(id)?.name || '',
    side = id => F.unit(id)?.side || '';
  if (log.order && !['turn', 'move', 'saves'].includes(e.e)) {
    const { u, s } = log.order;
    log.order = null;
    if (s) add(log, e, { s, side: side(u), u });
  }
  switch (e.e) {
    case 'turn':
      log.now = null;
      break;
    case 'first':
      add(log, e, { s: e.first ? 'The party moves first.' : 'The enemies move first.' });
      log.now = null;
      break;
    // Only an attack brings its die, or `null` where none was needed. A spell that flies has none.
    case 'melee':
    case 'shot':
      if ('roll' in e) add(log, e, { u: e.u, t: e.t, a: name(e.u), b: name(e.t), hit: e.hit, side: side(e.u) });
      break;
    case 'dmg': {
      const q = log.now;
      if (q?.hit && q.t === e.t && q.n === undefined) {
        q.n = e.n;
        q.twice = e.kind === 'crit';
        break;
      }
      list(log, e, WHAT[e.kind] || 'Hurt', side(e.t) === 'hero' ? 'foe' : 'hero').t = e.t;
      break;
    }
    case 'heal':
      list(log, e, 'Healed', side(e.t)).t = e.t;
      break;
    case 'die': {
      const s = F.unit(e.t)?.side === 'hero' ? 'goes down' : 'falls';
      if (log.now) log.now.more.push(`${name(e.t)} ${s}`);
      else add(log, e, { s: `${name(e.t)} ${s}.`, side: side(e.t) });
      break;
    }
    case 'txt':
      if (e.s === 'Only an image') {
        if (log.now) log.now.image = 1;
      } else if (e.s !== 'Miss') tell(log, F, e, plain(e.s));
      break;
    case 'seal':
      add(log, e, { s: `${name(e.u)} strikes the bell. ${e.snap.seal ? `${e.snap.seal} left.` : 'The seal is broken.'}`, side: 'hero' });
      break;
    case 'wick':
      add(log, e, { s: e.u ? `${name(e.u)} lights a candle.` : 'Fire lights a candle.', side: 'hero' });
      break;
    case 'snuff':
      add(log, e, { s: `${name(e.u)} blows out a candle.`, side: 'foe' });
      break;
    case 'sand':
      add(log, e, { s: e.snap.seal ? `The sand runs. ${e.snap.seal} left.` : 'The sand has run out.', side: 'hero' });
      break;
    case 'rouse':
      add(log, e, { s: e.s ? `${name(e.u)}: ${plain(e.s)}.` : `${name(e.u)} fights harder.`, side: 'foe' });
      break;
    case 'vanish':
      add(log, e, { s: `${name(e.u)} is suddenly somewhere else.`, side: 'foe' });
      break;
    case 'rest':
      if (e.L.length) add(log, e, { s: `${e.L.map(name).join(', ')}: ${e.L.length === e.gone.length ? 'gone' : 'at rest'}.`, side: 'foe' });
      break;
    case 'toll':
      add(log, e, { s: 'The bell tolls.' });
      break;
    case 'rise':
      add(log, e, { s: e.late ? `Another ${name(e.t)} comes in.` : `${name(e.t)} rises.`, side: 'foe' });
      break;
    case 'gone':
      add(log, e, { s: `${name(e.t)} runs away.`, side: 'foe' });
      break;
    case 'nerve':
      add(log, e, {
        s: e.run
          ? `Half of them have fallen, and ${e.run} lose${e.run > 1 ? '' : 's'} heart.`
          : 'Half of them have fallen. The rest stand their ground.',
      });
      break;
  }
  const last = log.L.at(-1)?.r;
  if (last - log.L[0]?.r >= KEPT) log.L = log.L.filter(q => last - q.r < KEPT);
}
/** One entry in words. */
export function wordsOf(q, F) {
  const name = id => F.unit(id)?.name || '';
  const s = q.word
    ? `${q.word}: ${q.who.map(([t, n]) => `${name(t)} ${n}`).join(', ')}.`
    : q.told
      ? `${q.names.join(', ')}: ${q.told}.`
      : q.s ||
        (q.image
          ? `${q.a} hits only an image of ${q.b}.`
          : !q.hit
            ? `${q.a} misses ${q.b}.`
            : `${q.a} hits ${q.b}${q.n === undefined ? '' : ` for ${q.n}`}${q.twice ? ', a hard blow' : ''}.`);
  return [s, ...q.more.map(m => m + '.')].join(' ');
}
/** The rounds that are kept, each as { r, L: [[words, side]] }, the oldest first. */
export function rounds(log, F) {
  const out = [];
  for (const q of log.L) {
    if (out.at(-1)?.r !== q.r) out.push({ r: q.r, L: [] });
    out.at(-1).L.push([wordsOf(q, F), q.side]);
  }
  return out;
}

// Sums up a log that was saved from the dev tools. Usage: node test/sim/readlog.mjs "The Ninth Bell - play log - 2026-01-01.json"
// With --story it tells everything in order instead, and with --save out.json it writes the saved games in it to a file that "Backup" can load.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { pack, PIXEL } from '../../pixel/keep.js';

const span = ms => (ms < 60000 ? `${Math.round(ms / 1000)} s` : `${Math.floor(ms / 60000)} min ${Math.round((ms % 60000) / 1000)} s`),
  most = (o, n = 12) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n), // prettier-ignore
  hp = s => (s || '').split(' ').reduce((n, q) => n + Math.max(0, parseFloat(q.split(':')[1]) || 0), 0);
const called = e => (e.is ? `${e.s} (${e.is})` : e.s);
/** What stands out in the entries of a log. */
export function sum(L) {
  const out = {
    sessions: 0,
    played: 0,
    pages: {},
    nothing: {},
    buttons: {},
    keys: {},
    fights: [],
    waits: [],
    errors: [],
    slow: {},
    stalls: [],
    devices: [],
  };
  let now = {},
    fight = null,
    before = null;
  for (const e of L) {
    if (e.k === 'begin') {
      out.sessions++;
      out.devices.push(`${e.at}, version ${e.version}, ${e.size?.join(' x ')}${e.browser ? `, ${e.browser}, ${e.cores} cores` : ''}`);
      now = {};
      fight = before = null;
    }
    const where = [now.page, now.page === 'game' ? now.stage : '', now.room].filter(Boolean).join(', ') || 'title';
    if (before && e.t >= before.t) {
      const d = e.t - before.t;
      // Whoever has gone away does not play.
      if (before.k !== 'away') {
        out.played += Math.min(d, 60000);
        out.pages[where] = (out.pages[where] || 0) + Math.min(d, 60000);
        if (d > 20000) out.waits.push({ where, ms: d });
      }
    }
    before = e;
    if (e.k === 'nothing') out.nothing[where] = (out.nothing[where] || 0) + 1;
    if (e.k === 'button') out.buttons[called(e)] = (out.buttons[called(e)] || 0) + 1;
    if (e.k === 'key') out.keys[e.s] = (out.keys[e.s] || 0) + 1;
    if (e.k === 'error') out.errors.push({ where, s: e.s, n: e.n || 1 });
    if (e.k === 'stall') out.stalls.push({ where, ms: e.ms });
    if (e.k === 'over' && fight) fight.end = e.s;
    if (e.k === 'slow') {
      const q = (out.slow[where] ||= { times: 0, frames: 0, worst: 0, draw: 0 });
      q.times++;
      q.frames += e.frames;
      q.worst = Math.max(q.worst, e.worst);
      q.draw = Math.max(q.draw, e.draw || 0);
    }
    if (e.k !== 'now') continue;
    const was = now;
    now = { ...now, ...e };
    if (!was.round && now.round) fight = { level: now.level, foes: now.foes, from: e.t, hp: hp(now.heroes), goal: now.goal };
    else if (fight && was.round && !now.round) {
      out.fights.push({ ...fight, rounds: was.round, ms: e.t - fight.from, left: hp(was.heroes) });
      fight = null;
    }
  }
  out.waits.sort((a, b) => b.ms - a.ms);
  return out;
}
function print(q) {
  const say = (n, S) => console.log(`\n${n}\n${S.length ? S.map(s => '  ' + s).join('\n') : '  none'}`),
    counts = o => most(o).map(([k, n]) => `${n} x ${k}`);
  console.log(`${q.sessions} sessions, ${span(q.played)} played`);
  say('Started', q.devices);
  say('Time on each page', most(q.pages, 15).map(([k, n]) => `${span(n)}: ${k}`)); // prettier-ignore
  say('Clicks that hit nothing', counts(q.nothing));
  say('Longest times without anything', q.waits.slice(0, 10).map(w => `${span(w.ms)}: ${w.where}`)); // prettier-ignore
  say('Fights', q.fights.map(f => `level ${f.level}, ${f.goal}${f.end ? `, ${f.end}` : ''}: ${f.rounds} rounds, ${span(f.ms)}, hit points ${f.hp} to ${f.left}, against ${f.foes}`)); // prettier-ignore
  say('Buttons', counts(q.buttons));
  say('Keys', counts(q.keys));
  say('Slow pictures', Object.entries(q.slow).sort((a, b) => b[1].frames - a[1].frames).map(([k, s]) => `${s.frames} in ${s.times} times 20 s, the worst ${s.worst} ms${s.draw ? `, of which the game drew for ${s.draw} ms at most` : ''}: ${k}`)); // prettier-ignore
  say('Stood still for a second or more', q.stalls.map(s => `${span(s.ms)}: ${s.where}`)); // prettier-ignore
  say('Errors', q.errors.map(e => `${e.where}${e.n > 1 ? `, ${e.n} times` : ''}: ${e.s}`)); // prettier-ignore
}
/** Everything but the steps and the keys, one line each. */
export function story(L) {
  const out = [];
  for (const { t, k, save, ...e } of L) {
    if (k === 'key' || k === 'slow') continue;
    if (k === 'now') delete e.pos;
    if (k === 'now' && !Object.keys(e).length) continue;
    const s = k === 'fight' ? `round ${e.r}: ${e.s}` : k === 'button' ? called(e) : typeof e.s === 'string' ? e.s : JSON.stringify(e);
    out.push(`${span(t)}  ${k}  ${s}${save ? ' (with the game at that moment)' : ''}`);
  }
  return out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const q = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  if (q.kind !== 'log') throw new Error('This is no play log.');
  const to = process.argv.indexOf('--save');
  if (to > 0) {
    if (!q.saves?.saga) throw new Error('There is no saved game in this log.');
    if (!process.argv[to + 1]) throw new Error('Name a file after --save.');
    fs.writeFileSync(process.argv[to + 1], pack(PIXEL, q.saves));
  } else if (process.argv.includes('--story')) console.log(story(q.entries).join('\n'));
  else print(sum(q.entries));
}

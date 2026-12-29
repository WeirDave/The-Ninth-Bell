// Sums up a log that was saved from the dev tools. Usage: node test/sim/readlog.mjs "The Ninth Bell - play log - 2026-01-01.json"
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const span = ms => (ms < 60000 ? `${Math.round(ms / 1000)} s` : `${Math.floor(ms / 60000)} min ${Math.round((ms % 60000) / 1000)} s`),
  most = (o, n = 12) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n), // prettier-ignore
  hp = s => (s || '').split(' ').reduce((n, q) => n + Math.max(0, Number(q.split(':')[1]) || 0), 0);
/** What stands out in the entries of a log. */
export function sum(L) {
  const out = { sessions: 0, played: 0, pages: {}, nothing: {}, buttons: {}, keys: {}, fights: [], waits: [], errors: [], slow: [] };
  let now = {},
    fight = null,
    before = null;
  for (const e of L) {
    if (e.k === 'begin') {
      out.sessions++;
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
    if (e.k === 'button') out.buttons[e.s] = (out.buttons[e.s] || 0) + 1;
    if (e.k === 'key') out.keys[e.s] = (out.keys[e.s] || 0) + 1;
    if (e.k === 'error') out.errors.push({ where, s: e.s });
    if (e.k === 'slow') out.slow.push({ where, frames: e.frames, worst: e.worst });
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
  say('Time on each page', most(q.pages, 15).map(([k, n]) => `${span(n)}: ${k}`)); // prettier-ignore
  say('Clicks that hit nothing', counts(q.nothing));
  say('Longest times without anything', q.waits.slice(0, 10).map(w => `${span(w.ms)}: ${w.where}`)); // prettier-ignore
  say('Fights', q.fights.map(f => `level ${f.level}, ${f.goal}: ${f.rounds} rounds, ${span(f.ms)}, hit points ${f.hp} to ${f.left}, against ${f.foes}`)); // prettier-ignore
  say('Buttons', counts(q.buttons));
  say('Keys', counts(q.keys));
  say('Slow pictures', q.slow.map(s => `${s.frames} in 20 s, the worst ${s.worst} ms: ${s.where}`)); // prettier-ignore
  say('Errors', q.errors.map(e => `${e.where}: ${e.s}`)); // prettier-ignore
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const q = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  if (q.kind !== 'log') throw new Error('This is no play log.');
  print(sum(q.entries));
}

// Plays many campaigns at once and adds them up: node test/sim/table.mjs <runs for each class> <difficulty> <friends;friends;...> [classes]
// Settings for the game are passed on, such as MODE=turns. OUT=file keeps every campaign as a line of JSON.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const [, , runs = '2', diff = 'standard', parties = 'brannoc,wren', classes = 'fighter,paladin,ranger,cleric,thief,mage'] = process.argv;
const RACE = { fighter: 'human', paladin: 'human', ranger: 'elf', cleric: 'dwarf', thief: 'halfling', mage: 'gnome' },
  play = path.join(path.dirname(fileURLToPath(import.meta.url)), 'play.mjs');
const jobs = parties.split(';').flatMap(p => classes.split(',').flatMap(c => Array.from({ length: +runs }, () => [c, p]))),
  out = [],
  lost = [],
  errors = {};
const one = ([cls, friends]) =>
  new Promise(done => {
    const c = spawn(process.execPath, [play, cls, RACE[cls], diff, '1', friends], { env: { ...process.env, JSON_OUT: '1' } }),
      t = setTimeout(() => c.kill(), 1000 * (process.env.LIMIT || 400));
    let s = '';
    c.stdout.on('data', d => {
      s += d;
    });
    c.stderr.on('data', d => {
      s += d;
    });
    c.on('close', () => {
      clearTimeout(t);
      const j = s.split('\n').find(l => l.startsWith('JSON '));
      if (j) out.push(JSON.parse(j.slice(5)));
      else lost.push(`${cls} ${friends}: ${/^\w*Error.*/m.exec(s)?.[0] || 'out of time'}${/^ +at .*/m.exec(s)?.[0] || ''}`);
      for (const l of s.split('\n'))
        if (l.startsWith('  !')) {
          const k = l.slice(4, 90).replace(/\d+/g, '#');
          errors[k] = (errors[k] || 0) + 1;
        }
      done();
    });
  });
const queue = [...jobs];
await Promise.all(
  Array.from({ length: Math.min(queue.length, Math.max(1, os.cpus().length - 6)) }, async () => {
    while (queue.length) await one(queue.shift());
  }),
);
if (process.env.OUT) fs.writeFileSync(process.env.OUT, out.map(o => JSON.stringify(o)).join('\n'));
const mean = (L, f) => (L.length ? +(L.reduce((n, o) => n + f(o), 0) / L.length).toFixed(1) : 0),
  row = L => ({
    games: L.length,
    ended: L.filter(o => o.ended).length,
    level: mean(L, o => o.level),
    deaths: mean(L, o => o.deaths),
    downs: mean(L, o => o.downs),
    potions: mean(L, o => o.pots),
    rests: mean(L, o => o.rests),
    rounds: +(mean(L, o => o.rounds) / (mean(L, o => o.fights) || 1)).toFixed(1),
  });
console.table(
  Object.fromEntries(
    [...new Set(out.map(o => `${o.friends.split(',').filter(f => f && f !== 'none').length + 1} ${o.cls}`))]
      .sort()
      .map(k => [k, row(out.filter(o => k === `${o.friends.split(',').filter(f => f && f !== 'none').length + 1} ${o.cls}`))]),
  ),
);
const at = (o, l, k, each) => (o.sum[l] ? o.sum[l][k] / (each ? o.sum[l].runs : 1) : 0);
console.table(
  Object.fromEntries(
    ['l1', 'l2', 'l3', 'l4', 'l5', 'l6'].map(l => {
      const L = out.filter(o => o.sum[l]);
      return [
        l,
        {
          games: L.length,
          level: mean(L, o => at(o, l, 'lv', 1)),
          xp: mean(L, o => at(o, l, 'xp', 1)),
          deaths: mean(L, o => at(o, l, 'deaths')),
          downs: mean(L, o => at(o, l, 'downs')),
          potions: mean(L, o => at(o, l, 'pots')),
          left: mean(L, o => at(o, l, 'left', 1)),
        },
      ];
    }),
  ),
);
if (lost.length) console.log('without a result:', lost.join('; '));
for (const [k, n] of Object.entries(errors)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 12))
  console.log(n, k);

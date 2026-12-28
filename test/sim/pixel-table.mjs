// Plays many whole pixel games and says how many fights are lost at the first try, for each size of party and each level:
// node test/sim/pixel-table.mjs <games for each size> <strength of the enemies: 0 Gentle, 2 Ordinary, 1 Stronger> <sizes> [processes]
// The same numbers play the same parties again, so what is measured before and after a change can be compared.
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const [, me, runs = '60', tough = '2', sizes = '2,3,4', many = '4', only] = process.argv;
const FOUR = [
  ['fighter', 'cleric', 'thief', 'mage'],
  ['paladin', 'cleric', 'ranger', 'mage'],
  ['fighter', 'cleric', 'ranger', 'thief'],
  ['fighter', 'mage', 'cleric', 'fighter'],
  ['ranger', 'cleric', 'mage', 'thief'],
  ['thief', 'paladin', 'mage', 'fighter'],
];
/** The same people for every size: a smaller party goes without some of them, and not always without the same ones. */
export const partyOf = (i, size) => {
  const P = FOUR[i % FOUR.length],
    k = Math.floor(i / FOUR.length) % 4;
  return Array.from({ length: size }, (_, j) => P[(k + j) % 4]);
};
if (only !== undefined) {
  await import('./screen.mjs');
  const { campaign } = await import('./games.mjs');
  for (const n of sizes.split(',').map(Number))
    for (let i = +only; i < +runs; i += +many) {
      const o = campaign(5000 + i, partyOf(i, n), 8, +tough);
      process.send({ n, end: o.end, lost: o.log.lost, first: o.log.first });
    }
  process.exit(0);
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = [];
  await Promise.all(
    Array.from(
      { length: +many },
      (_, k) =>
        new Promise((done, no) => {
          const c = fork(me, [runs, tough, sizes, many, String(k)]);
          c.on('message', m => out.push(m));
          c.on('close', e => (e ? no(new Error('a game broke off')) : done()));
        }),
    ),
  );
  const pc = L => (L.length ? ((100 * L.filter(q => !q[2]).length) / L.length).toFixed(1) : '-').padStart(6);
  console.log(
    'Lost at the first try, in per cent\nparty  all    | level 1     2     3     4     5     6 | boss | lost per game, never lost, finished',
  );
  for (const n of sizes.split(',').map(Number)) {
    const G = out.filter(o => o.n === n),
      A = G.flatMap(o => o.first);
    console.log(
      `${n}   ${pc(A)}   |  ${[1, 2, 3, 4, 5, 6].map(d => pc(A.filter(q => q[0] === d))).join('')} |${pc(A.filter(q => q[1]))}| ${(G.reduce((s, o) => s + o.lost, 0) / G.length).toFixed(1)}, ${G.filter(o => !o.lost).length} of ${G.length}, ${G.filter(o => o.end === 7).length}`,
    );
  }
}

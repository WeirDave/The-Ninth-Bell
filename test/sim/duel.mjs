// Plays single fights by turns with the companions' own judgement, and prints the log. node test/sim/duel.mjs <level> <monster,monster…> [rounds]
import { load, fakeUI, clock } from './load.mjs';
const M = await load();
const { R, dist } = M;
const [, , lv = '1', ms = 'skeleton,skeleton', max = '30', boss = ''] = process.argv;
const ui = fakeUI(),
  g = new M.Game(ui);
g.lights = () => {};
g.poseActor = a => {
  a.op = 1;
};
ui.onlog = s => console.log('  ' + s);
g.start(
  R.makeCharacter({
    name: 'Ada',
    race: 'human',
    cls: 'fighter',
    sex: 'f',
    align: 'Lawful Good',
    spec: 'sword',
    ab: { str: 17, dex: 15, con: 15, int: 11, wis: 11, cha: 11 },
    look: {},
  }),
  'standard',
  'turns',
);
for (const c of ['brannoc', 'isaude']) g.join(c);
g.enter(boss || 'l1');
for (const f of g.foes) f.dispose();
g.foes = [];
g.traps = [];
const s = g.hero;
for (const k of ['prior', 'grummoch', 'corvane', 'founder']) g.set('met_' + k, 1);
for (const p of g.party) {
  while (p.ch.level < +lv) {
    R.levelUp(p.ch);
    p.refresh();
  }
  p.hp = p.maxhp;
}
ms.split(',').forEach((m, i) => {
  let p;
  for (let r = 5; r < 9 && !p; r++)
    for (let q = 0; q < 6.28 && !p; q += 0.3) {
      const x = s.x + Math.cos(q + i) * r,
        z = s.z + Math.sin(q + i) * r;
      if (g.world.walkable(x, z) && g.world.los(s, { x, z })) p = { x, z };
    }
  g.spawnFoe({ m, ...p, alert: true });
});
let k = 0,
  last = 0;
for (; k < 60000 && g.foes.some(f => !f.dead) && !g.over; k++) {
  const T = g.turns;
  if (T && T.n > +max) break;
  if (T && T.stamp !== last) {
    last = T.stamp;
    const c = T.cur;
    console.log(
      `${T.n}.${T.i} ${c.name} hp ${Math.round(c.hp)}/${c.maxhp} at ${c.x.toFixed(1)},${c.z.toFixed(1)} t=${g.time.toFixed(1)}`,
      Object.keys(c.buffs).join(),
    );
  }
  if (process.env.V && k % 10 === 0)
    console.log(
      g.time.toFixed(1),
      'fight',
      g.inFight,
      g.fight?.begun,
      'turns',
      T && [T.phase, T.wait, T.n],
      'busy',
      T && g.busy(),
      g.fx.proj.length,
      g.tasks.length,
    );
  if (g.mover && !g.mover.act) g.handOver();
  if (g.paused) g.setPause(false);
  g.tick(0.05);
  clock.run(0.05);
}
console.log(
  'end',
  g.turns ? 'still in turns ' + g.turns.phase + ' ' + g.turns.cur?.name : 'no turns',
  'fight',
  !!g.fight,
  'round',
  g.turns?.n,
  'foes',
  g.foes.filter(f => !f.dead).map(f => `${f.mk} ${f.hp} alert ${f.alert} lost ${f.lost} fear ${f.fear}`),
  'party',
  g.party.map(p => `${p.name} ${Math.round(p.hp)} ${p.up}`),
);

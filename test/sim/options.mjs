// Follows every option of every hand-made encounter, with both results of every check.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './load.mjs';
const M = await load(),
  { R, NPCS, dist } = M;
const LV = { choir: 'l1', wick: 'l1', cistern: 'l1', odo: 'l2', tomb: 'l2', watch: 'l2' };
function setup(cls = 'fighter', lvl = null, friends = []) {
  const ui = fakeUI(),
    g = new M.Game(ui);
  g.lights = () => {};
  g.said = [];
  ui.onlog = s => g.said.push(s);
  ui.dialog = (id, node) => {
    if (!node) {
      ui.at = null;
      return;
    }
    const N = NPCS[id].d[node];
    assert.ok(N, `${id}.${node}`);
    const t = typeof N.t === 'function' ? N.t(g) : N.t;
    assert.ok(t && !/undefined|\[object/.test(t), `${id}.${node}: ${t}`);
    N.do?.(g);
    ui.at = { id, node, o: N.o.filter(o => !o[2]?.if || o[2].if(g)) };
    assert.ok(ui.at.o.length, `${id}.${node} has no way out`);
  };
  g.start(
    R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls,
      sex: 'f',
      align: 'Lawful Good',
      spec: null,
      ab: { str: 15, dex: 15, con: 14, int: 15, wis: 13, cha: 17 },
      exStr: 50,
      look: { hair: '#222', cloth: '#333', cloak: '#444' },
    }),
    'standard',
  );
  for (const f of friends) assert.ok(g.join(f));
  if (lvl) at(g, lvl);
  return g;
}
function at(g, l) {
  g.enter(l);
  for (const f of g.foes) f.dispose();
  g.foes = [];
  g.traps = [];
}
const run = (g, s) => {
  for (let t = 0; t < s; t += 0.05) {
    g.tick(0.05);
    clock.run(0.05);
  }
};
const visit = (g, id) => {
  const n = g.npcs.find(n => n.npc === id),
    u = g.uses.find(u => u.scene === id && !u.gone?.());
  assert.ok(n || u, 'nothing to talk to at ' + id);
  if (n) g.talk(n);
  else u.act(u);
};
const pick = (g, re, ok) => {
  const a = g.ui.at,
    o = a.o.find(o => re.test(o[0]));
  assert.ok(o, `no ${re} at ${a.id}.${a.node}: ${a.o.map(o => o[0]).join(' | ')}`);
  const c = g.check;
  if (ok !== undefined) g.check = () => ok;
  const nx = g.follow(o);
  g.check = c;
  if (nx === null) {
    g.ui.at = null;
    o[2]?.do?.(g);
  } else {
    o[2]?.do?.(g);
    g.ui.dialog(a.id, nx);
  }
};
const slay = g => {
  for (const f of [...g.foes]) if (!f.dead) g.kill(f, g.hero);
};

// People may walk up to .22 from a wall, so nobody is asked to stand further from it than that.
export const walkAll = lv =>
  test(`every option of every encounter on ${lv} can be followed, whichever way its check falls`, () => {
    const all_ = new Set();
    let ends = 0,
      seen;
    for (const [cls, friends, extra] of [
      ['fighter', ['brannoc', 'wren'], {}],
      ['cleric', [], { read_l1_0: 1, word: 1 }],
      ['thief', [], {}],
    ])
      for (const [id, l] of Object.entries(LV)) {
        if (l !== lv) continue;
        seen = new Set();
        const Q = [[[], 0]],
          walk = (path, depth) => {
            const g = setup(cls, l, friends);
            Object.assign(g.flags, extra);
            visit(g, id);
            for (const [i, ok] of path) {
              const o = g.ui.at.o[i],
                c = g.check;
              g.check = () => ok;
              const key = `${id}.${g.ui.at.node}:${o[0]}:${o[2]?.chk ? ok : ''}`;
              const nx = g.follow(o);
              g.check = c;
              if (nx === null) {
                g.ui.at = null;
                o[2]?.do?.(g);
              } else {
                o[2]?.do?.(g);
                g.ui.dialog(id, nx);
              }
              seen.add(key);
              all_.add(key);
            }
            if (!g.ui.at) {
              ends++;
              run(g, 1);
              assert.ok(
                g.party.every(p => p.hp > 0 && g.world.walkable(p.x, p.z, 0.2)),
                `${id} ${JSON.stringify(path)}: ${g.party.map(p => `${p.name} hp ${p.hp} at ${p.x.toFixed(2)},${p.z.toFixed(2)} ${g.world.walkable(p.x, p.z, 0.2)}`).join('; ')}`,
              );
              return;
            }
            const O = g.ui.at.o,
              node = g.ui.at.node;
            O.forEach((o, i) => {
              for (const ok of o[2]?.chk ? [true, false] : [true])
                if (!seen.has(`${id}.${node}:${o[0]}:${o[2]?.chk ? ok : ''}`)) {
                  seen.add(`${id}.${node}:${o[0]}:${o[2]?.chk ? ok : ''}`);
                  Q.push([[...path, [i, ok]], depth + 1]);
                }
            });
          };
        while (Q.length) walk(...Q.shift());
      }
    const all = [];
    for (const id in LV)
      if (LV[id] === lv)
        for (const [n, v] of Object.entries(NPCS[id].d))
          for (const o of v.o) for (const ok of o[2]?.chk ? [true, false] : ['']) all.push(`${id}.${n}:${o[0]}:${ok}`);
    const miss = [...new Set(all)].filter(k => !all_.has(k));
    assert.ok(ends > 10, ends + ' endings');
    console.log(all_.size, 'options followed, not reached here:', miss.join(' / '));
    assert.ok(
      miss.every(k => /^tomb.choose|cistern.start:Turn the wheel back|wick.start:Jem. It is me again|What is the word|^odo.word/.test(k)),
      miss.join('\n'),
    );
  });

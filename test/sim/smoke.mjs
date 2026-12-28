// Builds every monster and level, and reports anything that throws.
import { load, fakeUI, clock } from './load.mjs';
const M = await load();
const ui = fakeUI();
const g = new M.Game(ui);
const { D, R } = M;
const ch = (cls, race = 'human') =>
  R.makeCharacter({
    name: 'T',
    race,
    cls,
    sex: 'm',
    align: 'Lawful Good',
    spec: 'sword',
    ab: { str: 16, dex: 14, con: 15, int: 14, wis: 14, cha: 17 },
    look: { hair: '#222', cloth: '#333', cloak: '#444' },
  });
let bad = 0;
const T = (n, f) => {
  try {
    f();
  } catch (e) {
    bad++;
    console.log(n, e.stack.split('\n').slice(0, 5).join('\n'));
  }
};
for (const c of Object.keys(R.CLASSES))
  T('start ' + c, () => {
    g.start(ch(c), 'standard');
    for (let i = 0; i < 60; i++) {
      g.tick(0.05);
      clock.run(0.05);
    }
  });
T('party', () => {
  g.join('brannoc');
  g.join('wren');
});
for (const k of Object.keys(D.MONSTERS)) T('monster ' + k, () => g.spawnFoe({ m: k, x: 30, z: 30 }));
for (const l of D.ORDER)
  T('level ' + l, () => {
    g.enter(l);
    for (let i = 0; i < 100; i++) {
      g.tick(0.05);
      clock.run(0.05);
    }
  });
for (const s of Object.keys(D.SPELLS))
  T('spell ' + s, () => {
    g.enter('l1');
    const f = g.spawnFoe({ m: 'skeleton', x: g.hero.x + 2, z: g.hero.z, alert: true });
    g.hero.hp = g.hero.maxhp = 500;
    g.hero.st.lv = 10;
    g.cast(g.hero, s, { target: f, x: f.x, z: f.z }, true);
    for (let i = 0; i < 120; i++) {
      g.tick(0.05);
      clock.run(0.05);
    }
  });
console.log(bad ? bad + ' failures' : 'all built');
// No model may contain invalid coordinates.
{
  const bad = new Set(),
    chk = n =>
      g.scene.traverse(o => {
        const p = o.geometry?.attributes?.position;
        if (!p || o.isPoints || (o.isInstancedMesh && !p)) return;
        for (let i = 0; i < p.array.length; i++)
          if (!Number.isFinite(p.array[i])) {
            bad.add(n + ' ' + (o.name || o.type) + ' verts ' + p.count + ' first ' + i);
            return;
          }
      });
  for (const l of D.ORDER) {
    g.enter(l);
    chk('level ' + l);
  }
  for (const k of Object.keys(D.MONSTERS)) {
    const f = g.spawnFoe({ m: k, x: 30, z: 30 });
    chk('monster ' + k);
    f.dispose();
  }
  for (const k of Object.keys(M.I.BASES)) {
    try {
      if (['weapon', 'armor', 'shield', 'helm'].includes(M.I.BASES[k].t)) {
        g.dropAt(M.I.mk(k), 30, 30);
        chk('drop ' + k);
        g.scene.remove(g.items.pop().mesh);
      }
    } catch (e) {
      console.log(k, e.message);
    }
  }
  for (let i = 0; i < 60; i++) {
    const it = M.I.genItem(1 + (i % 5), i % 3, D.SPELLS, g.found);
    g.dropAt(it, 30, 30);
    chk('gen ' + it.base + ' ' + it.name);
    g.scene.remove(g.items.pop().mesh);
  }
  g.dropAt(null, 30, 30, 50);
  chk('gold');
  g.dropAt(null, 30, 30, 2.5);
  console.log(bad.size ? [...bad].join('\n') : 'no invalid geometry');
}

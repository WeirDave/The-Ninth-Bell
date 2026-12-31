// Saving, loading and everything that has to survive a change of level, equipment or experience.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './sim/load.mjs';
import fs from 'node:fs';
const M = await load(),
  { R, I } = M,
  on = {};
globalThis.addEventListener = (k, f) => {
  on[k] = f;
};
function setup(cls = 'fighter', diff = 'standard') {
  const g = new M.Game(fakeUI());
  g.lights = () => {};
  g.start(
    R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls,
      sex: 'f',
      align: 'Lawful Good',
      spec: cls === 'fighter' ? 'sword' : null,
      ab: { str: 15, dex: 13, con: 14, int: 17, wis: 13, cha: 12 },
      exStr: 50,
      look: { hair: '#222', cloth: '#333', cloak: '#444' },
    }),
    diff,
  );
  return g;
}
const run = (g, s) => {
  for (let t = 0; t < s; t += 0.05) {
    g.tick(0.05);
    clock.run(0.05);
  }
};
const quiet = g => {
  g.enter('l1');
  for (const f of g.foes) f.dispose();
  g.foes = [];
  g.traps = [];
  return g;
};
const key = (k, o = {}) => {
  const e = {
    key: k,
    target: { tagName: 'BODY' },
    stopped: false,
    preventDefault() {
      this.stopped = true;
    },
    ...o,
  };
  on.keydown(e);
  return e;
};

test('F5 never reloads the page, whether it is held down, pressed on the title screen or pressed with a panel open', () => {
  const g = setup();
  let n = 0;
  g.save = () => {
    n++;
    return true;
  };
  assert.ok(key('F5').stopped);
  assert.equal(n, 1);
  assert.ok(key('F5', { repeat: true }).stopped);
  assert.equal(n, 1);
  g.ui.modal = () => true;
  assert.ok(key('F5').stopped);
  assert.equal(n, 2);
  assert.ok(key('r', { ctrlKey: true }).stopped);
  g.playing = false;
  assert.ok(key('F5').stopped);
  assert.equal(n, 2);
});
test('the game only says that it has saved when it has', () => {
  const g = setup();
  g.join('brannoc');
  const said = [],
    warned = [];
  g.toast = s => said.push(s);
  g.ui.warn = s => warned.push(s);
  key('F5');
  assert.deepEqual(said, ['Saved']);
  g.hero.hp = -1;
  g.fall(g.hero);
  said.length = 0;
  key('F5');
  assert.ok(!said.includes('Saved'));
  assert.match(warned[0], /cannot be saved while Ada is down/);
});
test('losing the window pauses the game, and leaving or closing it outside a fight saves', () => {
  const g = quiet(setup());
  on.blur();
  assert.equal(g.paused, true);
  let n = 0;
  g.save = () => {
    n++;
  };
  on.pagehide();
  assert.equal(n, 1);
  on.blur();
  assert.equal(n, 2);
  g.inFight = true;
  on.pagehide();
  on.blur();
  assert.equal(n, 2);
});
test('the game saves by itself every three minutes, but not during a fight', () => {
  const g = quiet(setup());
  let n = 0;
  const s = g.save;
  g.save = function (k) {
    n++;
    return s.call(this, k);
  };
  g.savedT = g.time - 181;
  run(g, 0.5);
  assert.equal(n, 1);
  run(g, 1);
  assert.equal(n, 1);
  const h = g.hero,
    p = g.freeNear(h.x, h.z),
    f = g.spawnFoe({ m: 'skeleton', ...p, alert: true });
  f.hp = 500;
  g.opt.auto.fight = g.opt.auto.hurt = false;
  run(g, 0.3);
  g.savedT = g.time - 181;
  run(g, 0.5);
  assert.equal(n, 1);
});
test('treasure from a chest is not lost or misplaced when the party leaves at once', () => {
  let seen = 0;
  for (let k = 0; k < 6; k++) {
    const g = quiet(setup()),
      u = g.uses.find(q => /^Chest$|coffer$/.test(q.label) && !q.p.mimic);
    if (!u) continue;
    seen++;
    u.p.trap = u.p.locked = 0;
    const before = g.items.length;
    u.act(u);
    g.enter('town');
    run(g, 1);
    assert.equal(g.items.length, 0);
    g.enter('l1');
    assert.ok(g.items.length > before);
  }
  assert.ok(seen);
});
test('changing equipment heals nobody', () => {
  const g = setup(),
    h = g.hero,
    b = I.named('stout');
  h.maxhp = h.st.maxhp;
  h.hp = 3;
  g.pack.push(b);
  for (let i = 0; i < 5; i++) {
    g.equip(b, h);
    assert.ok(h.hp > 3);
    g.unequip(h, 'belt');
    assert.equal(h.hp, 3);
  }
});
test('a dead companion who is sent home stays dead until Brother Anselm raises them', () => {
  const g = setup();
  g.join('brannoc');
  g.die(g.party[1]);
  g.dismiss(g.party[1]);
  const here = () => g.npcs.some(n => n.npc === 'brannoc');
  assert.ok(!here());
  g.save('2');
  assert.ok(g.load('2'));
  assert.ok(!here());
  assert.ok(g.deadCompanion());
  g.goldN = 1000;
  assert.ok(g.raise());
  assert.equal(g.goldN, 700);
  assert.ok(here());
  assert.ok(!g.deadCompanion());
  assert.equal(g.raise(), false);
  assert.equal(g.goldN, 700);
  assert.ok(g.join('brannoc'));
});
test('memorised spells that the player chose are kept on gaining a level and on resting', () => {
  const g = setup('mage'),
    c = g.hero.ch;
  c.memo = { shield: 2 };
  c.xp = 2500;
  g.levelHero();
  assert.equal(c.memo.shield, 2);
  const total = () => Object.values(c.memo).reduce((a, b) => a + b, 0),
    slots = () => g.hero.st.slots.reduce((a, b) => a + b, 0);
  assert.equal(total(), slots());
  c.memo = { shield: 9 };
  g.fullPrep(g.hero);
  assert.equal(total(), slots(), 'never more spells than slots');
  assert.deepEqual(c.ready, c.memo);
});
test('a companion who had fallen is on their feet with at least one hit point after loading', () => {
  const g = setup();
  g.join('brannoc');
  g.party[1].hp = -4;
  g.party[1].down = true;
  assert.ok(g.trySave('3'));
  g.load(M.Game.name('3'));
  assert.ok(g.party[1].up);
  assert.equal(g.party[1].hp, 1);
});
test('the experience shown in the log is the experience awarded', () => {
  const g = quiet(setup('fighter', 'merciful')),
    said = [];
  g.ui.onlog = s => said.push(s);
  const f = g.spawnFoe({ m: 'ghoul', x: g.hero.x + 1, z: g.hero.z });
  let got;
  g.gainXP = n => {
    got = n;
  };
  g.kill(f, g.hero);
  assert.match(said.join('\n'), new RegExp(`gains ${got} experience`));
});
test('a loaded game has no mirror images left over, and no death screen from the game before it', () => {
  const g = setup('mage'),
    h = g.hero;
  g.trySave('1');
  h.buff('mirror', 90, { n: 3 });
  g.poseActor(h, 0.05);
  const im = [...h.img];
  assert.equal(im.length, 3);
  g.gameOver();
  g.load(M.Game.name('1'));
  assert.ok(!im.some(m => g.scene.children.includes(m)));
  g.ui.last = null;
  run(g, 2.5);
  assert.notEqual(g.ui.last, 'death');
});
const up = k => on.keyup({ key: k, preventDefault() {} }),
  at = (x, y, o = {}) => ({
    button: 0,
    clientX: x,
    clientY: y,
    target: { closest: s => s === '#labels' },
    stopPropagation() {},
    preventDefault() {},
    ...o,
  });
test('a tap of Space pauses, and holding it to drag moves the view instead', () => {
  const g = quiet(setup());
  run(g, 1);
  key(' ');
  assert.ok(!g.paused);
  up(' ');
  assert.ok(g.paused);
  key(' ');
  up(' ');
  assert.ok(!g.paused);
  const f = { x: g.focus.x, z: g.focus.z };
  key(' ');
  on.mousedown(at(800, 450));
  const p = g.ground();
  on.mousemove(at(950, 520));
  run(g, 1);
  const q = g.ground();
  assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 0.05, 'the ground stays under the pointer');
  assert.ok(Math.hypot(g.focus.x - f.x, g.focus.z - f.z) > 0.5);
  assert.ok(!g.mouse.down && !g.hero.order);
  on.mouseup(at(950, 520));
  up(' ');
  assert.ok(!g.paused);
  assert.equal(g.space, null);
  run(g, 1);
  assert.ok(g.pan, 'the view stays where it was put');
  g.hero.x += 0.5;
  run(g, 2);
  assert.equal(g.pan, null);
  assert.ok(Math.hypot(g.focus.x - g.hero.x, g.focus.z - g.hero.z) < 0.1);
});
test('the view can be dragged while paused, and a click without Space does not take hold of it', () => {
  const g = quiet(setup());
  run(g, 1);
  on.mousedown(at(800, 450));
  assert.equal(g.space ?? null, null);
  g.setPause(true);
  key(' ');
  on.mousedown(at(800, 450));
  on.mousemove(at(700, 450));
  up(' ');
  on.mousemove(at(600, 450));
  on.mouseup(at(600, 450));
  run(g, 1);
  assert.ok(g.paused);
  assert.ok(g.pan);
  g.setPause(false);
  run(g, 0.1);
  assert.equal(g.pan, null);
});
test('a browser without 3D graphics is told so, where the page would only be black', () => {
  const get = document.getElementById;
  let said = 0;
  const ui = fakeUI();
  ui.no3D = () => said++;
  // The stand-in for the 3D library refuses in the same way as the real one when the page gives it nothing to draw on.
  document.getElementById = id => (id === 'view' ? { refuse: true } : get(id));
  try {
    assert.throws(() => new M.Game(ui));
  } finally {
    document.getElementById = get;
  }
  assert.equal(said, 1);
});
test('the loading screen counts the shaders, nothing is drawn before they are ready, and a failure does not keep it so', async () => {
  const g = setup(),
    was = globalThis.requestAnimationFrame,
    later = globalThis.setTimeout;
  globalThis.requestAnimationFrame = f => setImmediate(f);
  globalThis.setTimeout = f => setImmediate(f);
  try {
    const linked = [];
    class GL {
      getExtension() {
        return this.all;
      }
      linkProgram(p) {
        linked.push(p);
      }
    }
    const gl = new GL();
    gl.all = {};
    let drawn = 0,
      open = false,
      extra = 0;
    const said = [],
      see = g.hero.rig.mat.transparent,
      prog = ready => ({ isReady: ready, getUniforms() {} });
    g.comp.render = () => {
      drawn++;
    };
    g.ui.progress = (n, all) => said.push(`${n}/${all}`);
    Object.assign(g.renderer, {
      setRenderTarget() {},
      compile() {},
      getContext: () => gl,
      info: { programs: [prog(() => open), prog(() => true)] },
    });
    const done = g.warm(undefined, undefined, [
      () => {
        extra++;
      },
    ]);
    for (let k = 0; k < 20; k++) await new Promise(setImmediate);
    g.render();
    assert.equal(drawn, 0);
    assert.deepEqual(said, ['0/3', '1/3']);
    assert.equal(extra, 0);
    open = true;
    await done;
    g.render();
    assert.equal(drawn, 1);
    assert.deepEqual(said, ['0/3', '1/3', '2/3', '3/3']);
    assert.equal(extra, 1);
    assert.equal(g.hero.rig.mat.transparent, see);
    said.length = 0;
    await g.warm();
    assert.deepEqual(said, ['0/0'], 'what is ready is not counted again');
    // A browser that cannot say what is ready is given one shader at a time.
    gl.all = null;
    said.length = 0;
    const two = ['a', 'b'].map(p => ({
      program: p,
      isReady: () => true,
      getUniforms() {
        said.push(`${p} after ${linked}`);
      },
    }));
    g.renderer.compile = () => {
      if (!g.renderer.info.programs.includes(two[0])) {
        g.renderer.info.programs.push(...two);
        for (const p of two) gl.linkProgram(p.program);
      }
    };
    await g.warm();
    assert.deepEqual(said, ['0/2', 'a after a', '1/2', 'b after a,b', '2/2']);
    assert.equal(Object.hasOwn(gl, 'linkProgram'), false);
    g.renderer.compile = () => {
      throw new Error('lost');
    };
    await assert.rejects(g.warm());
    g.render();
    assert.equal(drawn, 2);
  } finally {
    globalThis.requestAnimationFrame = was;
    globalThis.setTimeout = later;
  }
});
test('the 3D page shows that it is loading before its script begins', () => {
  const page = fs.readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
  assert.ok(page.indexOf('id="boot"') > 0 && page.indexOf('id="boot"') < page.indexOf('<script>'));
  assert.match(page, /<script>requestAnimationFrame\(/);
});

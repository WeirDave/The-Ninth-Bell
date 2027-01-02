// The panels of the 3D version, opened and used as a player does.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { open } from './sim/ui.mjs';
import { downloads } from './sim/downloads.mjs';

test('Escape goes back one step on every panel of the title', () => {
  const { ui, key } = open();
  assert.equal(ui.panel, 'title');
  key('Escape');
  assert.equal(ui.panel, 'title');
  for (const p of ['create', 'settings', 'help', 'aid', 'saves', 'again', 'update', 'newer']) {
    ui.open(p, 'load');
    key('Escape');
    assert.equal(ui.panel, 'title', p);
  }
  ui.open('create');
  ui.open('choose');
  key('Escape');
  assert.equal(ui.panel, 'create');
  key('Escape', { repeat: true });
  assert.equal(ui.panel, 'create', 'a key held down goes back once');
});
test('a question before a save is replaced is one step of its own', () => {
  const { ui, key } = open();
  ui.open('saves', 'load');
  ui.sure = '1';
  ui.draw();
  key('Escape');
  assert.equal(ui.panel, 'saves');
  assert.equal(ui.sure, null);
  key('Escape');
  assert.equal(ui.panel, 'title');
});
test('the place where the game begins has one name, and the shadows ask for a kind that three.js has', () => {
  const src = fs
    .readdirSync('src')
    .map(f => fs.readFileSync('src/' + f, 'utf8'))
    .join('\n');
  assert.doesNotMatch(src, /village green/i);
  assert.doesNotMatch(src, /PCFSoftShadowMap/);
  assert.match(src, /town green/);
});

// ---- the keyboard, and what a screen reader is told ----
import { audit } from './sim/audit.mjs';
const R = {
  name: 'Ada',
  race: 'human',
  sex: 'f',
  align: 'Lawful Good',
  ab: { str: 15, dex: 13, con: 14, int: 17, wis: 13, cha: 12 },
  look: { hair: '#222', cloth: '#333', cloak: '#444' },
};
/** A game that has begun, with one companion. */
async function playing(cls = 'mage', opt) {
  const U = open(opt);
  U.ui.closeAll(true);
  U.g.start(U.M.R.makeCharacter({ ...R, cls, spec: cls === 'fighter' ? 'sword' : null, exStr: 50 }), 'standard', 'turns');
  U.g.endArrive();
  U.g.join('brannoc');
  await U.run(0.5);
  U.ui.frame(0.2);
  return U;
}
const at = U => U.named(U.doc.activeElement);
/** Presses Tab until the focus is on the button with this name, and then Enter. */
function go(U, name, press = 'Enter') {
  for (let i = 0; i < 220; i++) {
    if (name instanceof RegExp ? name.test(at(U)) : at(U) === name) {
      U.key(press);
      return;
    }
    U.key('Tab');
  }
  assert.fail(`Tab never came to ${name} on ${U.ui.panel}`);
}

test('every panel gives every control a name, a state and a place for the keyboard', async () => {
  const U = open(),
    { ui, doc } = U;
  for (const p of ['title', 'again', 'create', 'choose', 'settings', 'help', 'aid', 'about', 'saves']) {
    ui.open(p, 'load');
    assert.deepEqual(audit(doc), [], p);
  }
  for (const cls of ['fighter', 'paladin', 'ranger', 'cleric', 'thief', 'mage']) {
    ui.cr = null;
    ui.open('create');
    ui.cr.cls = cls;
    ui.cr.ab = U.M.R.rollFor(cls, 'human');
    if (cls === 'paladin') ui.cr.align = 'Lawful Good';
    for (const p of ['create', 'choose']) {
      ui.open(p);
      assert.deepEqual(audit(doc), [], `${p} ${cls}`);
    }
  }
  const G = await playing(),
    { g } = G;
  assert.deepEqual(audit(G.doc), [], 'the screen of the game');
  g.goldN = 5000;
  g.flags.lit = { town: 1, l1: 1 };
  for (const [p, a] of [
    ['inv'],
    ['spells'],
    ['journal'],
    ['map'],
    ['menu'],
    ['settings'],
    ['help'],
    ['aid'],
    ['about'],
    ['saves', 'save'],
    ['saves', 'load'],
    ['shop', 'smith'],
    ['shop', 'temple'],
    ['shop', 'sage'],
    ['inn'],
    ['travel'],
    ['talent'],
    ['death'],
  ]) {
    G.ui.open(p, a);
    assert.equal(G.ui.panel, p);
    assert.deepEqual(audit(G.doc), [], p + (a || ''));
    G.ui.closeAll(true);
  }
  g.sold = [];
  G.ui.read('A letter', 'Come.');
  assert.deepEqual(audit(G.doc), [], 'a letter');
  G.ui.closeAll(true);
  G.ui.dialog('odile', 'start');
  assert.deepEqual(audit(G.doc), [], 'a conversation');
  G.ui.closeAll(true);
  G.ui.ending(['The bell is silent.', 'The end.'], () => {});
  while (G.ui.panel === 'ending') {
    assert.deepEqual(audit(G.doc), []);
    G.btn(/Go on|The end|Return/).click();
  }
});
test('the focus moves into a panel, stays in it with Tab, and goes back to the game', async () => {
  const U = await playing(),
    { ui, key, doc, $ } = U;
  assert.equal(doc.activeElement, $('#view'));
  const inside = () => $('#modal').contains(doc.activeElement) || doc.activeElement === $('#speaker');
  key('i');
  assert.equal(ui.panel, 'inv');
  assert.equal(doc.activeElement.role, 'dialog');
  for (let i = 0; i < 90; i++) {
    key('Tab');
    assert.ok(inside());
  }
  key('Tab', { shiftKey: true });
  assert.ok(inside());
  key('Escape');
  assert.equal(ui.panel, null);
  assert.equal(doc.activeElement, $('#view'));
  key('Escape');
  go(U, 'Settings');
  go(U, 'Text size: Large');
  assert.equal(U.g.opt.text, 1.12);
  assert.equal(at(U), 'Text size: Large');
  go(U, /^Volume/, 'ArrowRight');
  key('Escape');
  assert.equal(ui.panel, null, 'Escape works from a slider too');
  key('Tab');
  assert.equal(ui.panel, 'map');
  key('Tab');
  assert.equal(ui.panel, null, 'Tab still opens and closes the map');
});
test('the settings that both versions have come first, with the names of the pixel version and in its order', async () => {
  const src = fs.readFileSync(new URL('../pixel/screens.js', import.meta.url), 'utf8'),
    shared = ['Fight speed', 'Sound', 'Music', 'Mist in the halls', 'Shaking and flashing'],
    at = shared.map(n => src.indexOf(`'${n}'`, src.indexOf('export function drawSettings')));
  assert.ok(
    at.every((n, i) => n > (at[i - 1] ?? 0)),
    'the pixel version has them in this order',
  );
  const U = await playing();
  U.ui.open('settings');
  const names = U.$$('.prefs .set span').map(e => e.textContent.split(':')[0]);
  assert.deepEqual(names.slice(0, 5), shared);
  assert.ok(names.indexOf('Text size') < names.indexOf('Volume of everything'));
  assert.ok(names.indexOf('Volume of everything') < names.indexOf('Graphics'));
});
test('the speed of a fight has the same choices in both versions', async () => {
  const { PACES, IN_ORDER, readPace } = await import('../pixel/pace.js'),
    U = await playing(),
    row = () => U.$$('.prefs .set').find(e => e.textContent.startsWith('Fight speed'));
  U.ui.open('settings');
  assert.deepEqual(
    [...row().querySelectorAll('button')].map(b => b.textContent),
    ['Slow', 'Normal', 'Fast', 'Very fast'],
  );
  for (const p of IN_ORDER) {
    [...row().querySelectorAll('button')].find(b => b.textContent === p.n).click();
    assert.equal(U.g.opt.speed, p.x);
  }
  U.g.opt.speed = 1;
  assert.deepEqual(
    PACES.slice(0, 3).map(p => p.n),
    ['Normal', 'Fast', 'Very fast'],
    'what the pixel version has saved keeps its meaning',
  );
  assert.deepEqual([0.5, 0.75, 1, 1.6, 2.5, undefined, 'x', 9].map(readPace), [0.5, 0.5, 1, 1.6, 2.5, 1, 1, 1]);
});
test('building a panel anew leaves the focus where it was', async () => {
  const U = await playing(),
    { ui, key, $ } = U;
  key('b');
  go(U, /^Memorise one more/);
  const n = at(U);
  assert.match(n, /^Memorise one more/);
  ui.draw();
  assert.equal(at(U), n);
  ui.dirty = true;
  ui.frame(0.2);
  assert.equal(at(U), n);
  assert.ok($('#modal').contains(U.doc.activeElement));
});
test('F6 steps to the buttons around the picture, and Escape goes back', async () => {
  const U = await playing(),
    { ui, g, key, doc, $ } = U;
  key('F6');
  assert.ok($('#hud').contains(doc.activeElement));
  go(U, /^Brannoc,/);
  assert.equal(g.lead.name, 'Brannoc');
  ui.dirty = true;
  ui.frame(0.2);
  assert.match(at(U), /^Brannoc,/);
  assert.equal(doc.activeElement.ariaPressed, 'true');
  go(U, 'Journal');
  assert.equal(ui.panel, 'journal');
  key('Escape');
  assert.equal(at(U), 'Journal');
  key('Escape');
  assert.equal(doc.activeElement, $('#view'));
  assert.equal(ui.panel, null);
  key('Escape');
  assert.equal(ui.panel, 'menu');
});
test('a key that is held down for the game sets nothing off in a panel that opens by itself', async () => {
  const U = await playing(),
    { ui, key, doc } = U;
  ui.open('death');
  key('Enter');
  key(' ');
  assert.equal(ui.panel, 'death');
  go(U, 'Load another save', 'Tab');
  assert.ok(doc.activeElement);
  ui.open('menu');
  key('Tab');
  key('Tab');
  const p = ui.panel;
  key('Enter', { repeat: true });
  assert.equal(ui.panel, p);
});
test('Settings, Inventory, a shop and Save without a mouse', async () => {
  const U = await playing('fighter'),
    { ui, g, key } = U;
  key('i');
  go(U, /^Shortbow|^Long sword|^Longsword|^Scale/);
  const worn = Object.values(g.hero.ch.equip).filter(Boolean).length;
  assert.ok(worn < 5);
  key('Escape');
  g.goldN = 160;
  ui.open('shop', 'temple');
  const n = g.goldN;
  go(U, /Potion of Healing|Healing/);
  go(U, /^Buy/);
  assert.ok(g.goldN < n);
  assert.ok(U.$('#modal').contains(U.doc.activeElement));
  key('Escape');
  key('Escape');
  go(U, 'Save');
  go(U, /^Save 1/);
  assert.ok(U.M.Game.peek('1'));
});

// ---- a new game ----
test('the story comes before the character, and the whole way into Vessen needs only the keyboard', async () => {
  const U = open(),
    { ui, g, key, $ } = U;
  assert.equal(at(U), 'New game');
  key('Enter');
  await U.run(3);
  assert.equal(ui.panel, 'intro');
  assert.equal(g.levelId, 'town', 'the town is behind the words');
  assert.ok(!g.playing);
  assert.equal(localStorage.getItem('ninthbell.auto'), null);
  assert.match($('#modal').textContent, /three hundred years/);
  assert.deepEqual(audit(U.doc), []);
  key('Enter', { repeat: true });
  assert.match($('#modal').textContent, /three hundred years/, 'a key held down turns no pages');
  key('Enter');
  assert.match($('#modal').textContent, /first snow/);
  key('Escape');
  assert.match($('#modal').textContent, /three hundred years/);
  for (let i = 0; i < 3; i++) key('Enter');
  assert.match($('#modal').textContent, /four letters/);
  assert.equal(at(U), 'Create a character');
  key('Enter');
  assert.equal(ui.panel, 'create');
  assert.equal(g.world, null, 'nothing of it is left');
  go(U, 'Choose for me');
  go(U, /^Next/);
  assert.equal(ui.panel, 'choose');
  go(U, 'Begin');
  await U.run(3);
  assert.ok(g.playing);
  assert.equal(ui.panel, 'intro');
  assert.match($('#modal').textContent, new RegExp(`${g.hero.name} has walked through the snow`));
  assert.ok(g.vista > 0, 'the first view waits');
  key('Enter');
  assert.equal(ui.panel, null);
  assert.ok(g.vista > 0);
  assert.equal(U.doc.activeElement, $('#view'));
  assert.equal(g.goldN, 10);
});
test('Escape on the first page of the story goes back to the title, and Skip goes on to the character', async () => {
  const U = open(),
    { ui, g, key } = U;
  ui.newGame();
  await U.run(3);
  key('Escape');
  assert.equal(ui.panel, 'title');
  assert.equal(g.world, null);
  ui.newGame();
  await U.run(3);
  U.btn('Skip').click();
  assert.equal(ui.panel, 'create');
});
test('"Choose for me" makes a character that the rules allow, and keeps a name that was typed', () => {
  const U = open(),
    { ui, M } = U;
  const seen = new Set();
  ui.open('create');
  for (let i = 0; i < 60; i++) {
    ui.cr.diff = 'stronger';
    U.btn('Choose for me').click();
    const K = ui.cr;
    seen.add(K.cls);
    assert.ok(M.R.RACES[K.race].classes.includes(K.cls));
    assert.ok(M.R.qualifies(K.cls, K.race, K.ab));
    assert.ok(K.name);
    assert.equal(K.diff, 'stronger');
    ui.open('choose');
    let begun = 0;
    ui.begin = () => {
      begun = 1;
    };
    U.btn('Begin').click();
    delete ui.begin;
    assert.ok(begun, `${K.race} ${K.cls} has nothing left to choose`);
    ui.open('create');
  }
  assert.equal(seen.size, 6);
  ui.cr.name = 'Ada';
  ui.cr.own = true;
  U.btn('Choose for me').click();
  assert.equal(ui.cr.name, 'Ada');
});
test('every choice has one that is recommended', () => {
  const { ui, $$ } = open();
  ui.open('create');
  for (const r of $$('.create .row'))
    if (/^(Race|Class|Enemies|Fights)$/.test(r.ariaLabel)) assert.equal(r.querySelectorAll('.rec').length, 1, r.ariaLabel);
  ui.open('choose');
  assert.equal($$('.choose .rec').length, 2);
  ui.cr.cls = 'mage';
  ui.open('choose');
  assert.equal($$('.choose .rec').length, 2 + 4 + 2);
});

test('before "Begin" the player reads everything that can be lost for good, and it is what the game does', async () => {
  const said = d => {
    const U = open();
    U.ui.open('create');
    U.ui.cr.diff = d;
    U.ui.open('choose');
    return U.$('.lost').textContent;
  };
  // Somebody can still die in a game that was begun with the older rules, but nobody can begin one.
  for (const [d, dies] of [
    ['gentle', false],
    ['ordinary', false],
    ['stronger', false],
    ['merciful', false],
    ['standard', true],
    ['grim', true],
  ]) {
    const U = await playing('fighter'),
      { g } = U;
    g.diffId = d;
    const b = g.party[1],
      con = b.ch.ab.con;
    if (g.px) {
      const t = said(d);
      assert.match(t, /cannot be chosen again/);
      assert.match(t, /half of your gold/);
      assert.match(t, /Nobody in the party can die/);
    }
    g.fall(b);
    b.hp = -10;
    g.fall(b);
    assert.equal(!!b.dead, dies);
    g.goldN = 1000;
    if (dies) {
      g.raise();
      assert.equal(b.ch.ab.con, con - 1);
    }
    const mine = g.hero.ch.ab.con;
    g.goldN = 1000;
    g.carried();
    assert.equal(g.goldN, 500);
    assert.equal(g.hero.ch.ab.con, mine - (dies ? 1 : 0));
    g.carried();
    g.carried();
    assert.equal(g.hero.ch.ab.con, mine - (dies ? 2 : 0));
  }
});
test('"How to play" is in sections, and a hint that was missed can be read there again, also after loading', async () => {
  const U = await playing('fighter'),
    { ui, g, $ } = U;
  ui.open('help');
  const L = U.$$('.parts button').map(U.named);
  assert.ok(L.length >= 8);
  assert.match($('.part').textContent, /Left click/);
  for (const n of L) {
    go(U, n);
    assert.ok($('.part').textContent.length > 100, n);
    assert.doesNotMatch($('.part').innerHTML, /undefined|\$\{/);
    assert.deepEqual(audit(U.doc), []);
  }
  ui.closeAll(true);
  g.quests.main = 1;
  g.hints = { turns: 1, pauses: 3 };
  g.hint('ident', 'Something to know.');
  g.hint('ident', 'Something else.');
  g.hint('turns', 'About turns.');
  assert.equal(g.save('1'), true);
  assert.ok(g.load(U.M.Game.name('1')));
  await U.run(1);
  g.endArrive();
  ui.open('help');
  go(U, 'Hints so far');
  const t = U.$$('.told li').map(e => e.textContent);
  assert.deepEqual(t.sort(), ['About turns.', 'Something to know.']);
  assert.equal(g.hints.pauses, 3);
});
test('with "Shaking and flashing" off nothing blinks or shakes and only the player moves the camera; at first it follows the system', async () => {
  const was = globalThis.matchMedia;
  try {
    const U = open(),
      { ui, g } = U;
    globalThis.matchMedia = q => ({ matches: /reduced-motion/.test(q), addEventListener() {} });
    ui.applyOpt();
    assert.ok(g.still);
    assert.ok(U.doc.body.classList.contains('still'));
    ui.open('settings');
    assert.equal(U.btn('Shaking and flashing: Off').ariaPressed, 'true');
    go(U, 'Shaking and flashing: On');
    assert.ok(!g.still, 'a choice counts for more than the system');
    assert.ok(!U.doc.body.classList.contains('still'));
    assert.equal(JSON.parse(localStorage.getItem('ninthbell.opt')).motion, 1);
    go(U, 'Shaking and flashing: Off');
  } finally {
    globalThis.matchMedia = was;
  }
  const U = await playing('fighter'),
    { g } = U;
  g.opt.motion = 0;
  g.flags.seenVessen = 0;
  g.enter('town');
  assert.ok(!(g.vista > 0), 'no flight over the town');
  const h = g.hero,
    calm = (n = 30) => {
      const L = [];
      for (let i = 0; i < n; i++) {
        g.tick(0.03);
        L.push([...g.cam.position.toArray(), g.grade.uniforms.hurt.value]);
      }
      return L;
    };
  calm();
  g.fx.shake = 1;
  h.hp = 1;
  g.grade.uniforms.hurt.value = 0.55;
  const L = calm();
  for (const a of L) for (let i = 0; i < 4; i++) assert.ok(Math.abs(a[i] - L[0][i]) < 1e-6, `${i}: ${a[i]} ${L[0][i]}`);
  const boss = g.party[1];
  g.intro = { a: { ...boss, x: h.x + 9, z: h.z + 9, rig: boss.rig }, t: 0, n: 3 };
  const at = g.cam.position.toArray();
  g.frame(h, 0.03);
  assert.ok(Math.abs(g.focus.x - h.x) < 0.01);
  g.intro = null;
  g.opt.motion = 1;
  g.fx.shake = 1;
  const M = calm();
  assert.ok(
    M.some(a => Math.abs(a[1] - M[0][1]) > 0.001),
    'with motion it shakes',
  );
  assert.ok(at);
});
test('the loading screen makes a picture of an item, and the first shop does not have to wait for the shader', async () => {
  const U = open(),
    { ui, g } = U;
  ui.newGame();
  await U.run(3);
  globalThis.pictured = [];
  try {
    for (const f of ui.firstSight()) f();
    assert.ok(g.world);
    assert.equal(globalThis.pictured[0], 'dagger');
  } finally {
    delete globalThis.pictured;
  }
});
test('the numbers under the character in a shop do not take their columns from the picking of locks', () => {
  const css = fs.readFileSync(new URL('../src/style.css', import.meta.url), 'utf8'),
    L = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m => m[1].trim() === '.nums' && m[2].includes('grid-template-columns'));
  assert.equal(L.length, 1);
  assert.match(L[0][2], /columns:1fr 1fr/);
});
test('a second belt like the one that is worn can be sold in a shop, but not swapped for the first', async () => {
  const { ui, g, $, M } = await playing('fighter'),
    a = g.hero,
    worn = M.I.named('stout'),
    other = M.I.named('stout');
  a.ch.equip.belt = worn;
  a.rebuild();
  g.pack = [other];
  ui.open('shop', 'smith');
  Object.assign(ui.sh, { side: 'sell', sel: other });
  ui.draw();
  const deal = $('.deal').textContent;
  assert.match(deal, /Ada is already using one of these/);
  assert.match(deal, /Sell for/);
  assert.doesNotMatch(deal, /Equip/);
  a.ch.equip.belt = null;
  a.rebuild();
  ui.draw();
  assert.match($('.deal').textContent, /Equip Ada/);
});
test('after "Equip" in a shop, the strip shows what was put on and not what came off', async () => {
  const { ui, g, $, M } = await playing('fighter'),
    a = g.hero,
    girdle = M.I.named('hill');
  a.ch.equip.belt = M.I.named('stout');
  a.rebuild();
  g.pack = [girdle];
  ui.open('shop', 'smith');
  Object.assign(ui.sh, { side: 'sell', sel: girdle });
  ui.draw();
  [...$('.deal').querySelectorAll('button')].find(b => /^Equip/.test(b.textContent)).onclick();
  assert.equal(a.ch.equip.belt, girdle);
  assert.match($('.deal .item').textContent, /Girdle of the Hill/);
  assert.match($('.deal').textContent, /Ada is using it now: Girdle of the Hill/);
  assert.deepEqual(
    g.pack.map(i => i.key),
    ['stout'],
  );
});
test('the inventory can let somebody go, after a question, and pays the fee back', async () => {
  const { g, ui, key, btn, doc } = await playing('mage');
  g.goldN = 1000;
  const q = g.atInn()[0];
  assert.ok(g.hire(q.id));
  const n = g.party.length,
    gold = g.goldN,
    a = g.party.find(p => p.cid === q.id);
  ui.open('inv');
  ui.who = 0;
  ui.draw();
  assert.ok(!btn('Let go'), 'not the main character');
  ui.who = g.party.indexOf(a);
  ui.draw();
  btn('Let go').click();
  assert.match(doc.querySelector('.parting').textContent, new RegExp(`whole fee of ${q.fee} gold`));
  assert.deepEqual(audit(doc), []);
  key('Escape');
  assert.equal(ui.panel, 'inv', 'Escape takes back the question and not the panel');
  assert.ok(!doc.querySelector('.parting') && g.party.length === n);
  btn('Let go').click();
  for (const who of [0, g.party.indexOf(a)]) {
    ui.who = who;
    ui.draw();
  }
  assert.ok(!doc.querySelector('.parting'), 'the question does not wait behind another person');
  btn('Let go').click();
  btn(`Keep ${a.name}`).click();
  assert.equal(g.party.length, n);
  g.inFight = true;
  ui.draw();
  assert.ok(!btn('Let go'), 'not during a fight');
  g.inFight = false;
  ui.draw();
  btn('Let go').click();
  btn('Yes, let go').click();
  assert.equal(g.party.length, n - 1);
  assert.equal(g.goldN, gold + q.fee);
  assert.ok(g.atInn().some(e => e.id === q.id));
});
test('"Help" is on the title and in the pause menu, leads to the web in a new tab, and goes back one step at a time', async () => {
  const was = globalThis.open,
    went = [],
    files = downloads();
  globalThis.window ||= globalThis;
  window.open = (...a) => went.push(a);
  try {
    // One after the other, because a new page takes the place of the one before.
    for (const begin of [open, playing]) {
      const { ui, key, btn, g } = await begin(),
        card = t => btn(new RegExp('^' + t)),
        above = g.playing ? 'menu' : 'title';
      went.length = 0;
      ui.open(above);
      assert.ok(!btn('About'), 'it is under "Help" only');
      btn('Help').click();
      assert.equal(ui.panel, 'aid');
      for (const t of ['User manual', 'Report a problem', 'Get help']) card(t).click();
      assert.equal(new Set(went.map(q => q[0])).size, 3);
      for (const [to, where, how] of went)
        assert.ok(to.startsWith('https://github.com/WeirDave/The-Ninth-Bell') && where === '_blank' && how.includes('noopener'), to);
      assert.ok(went[0][0].endsWith('/docs/3d-version.md') && fs.existsSync('docs/3d-version.md'));
      const log = JSON.parse(files.L.pop()),
        form = new URL(went[1][0]).searchParams;
      assert.equal(files.L.length, 0, 'one file for one report');
      assert.deepEqual([log.kind, log.of, form.get('which')], ['log', '3d', '3D version']);
      assert.ok(/Report - .+\.txt/.test(form.get('log')));
      if (g.playing) assert.ok(log.entries.some(e => e.k === 'says'));
      assert.equal(ui.panel, 'aid', 'the page stays open');
      for (const [t, p] of [
        ['How to play', 'help'],
        ['About', 'about'],
      ])
        for (const back of [() => key('Escape'), () => btn('Back').click()]) {
          card(t).click();
          assert.equal(ui.panel, p);
          back();
          assert.equal(ui.panel, 'aid');
        }
      btn('Back').click();
      assert.equal(ui.panel, above);
      btn('How to play').click();
      btn('Back').click();
      assert.equal(ui.panel, above, 'opened from elsewhere, it goes back there');
    }
  } finally {
    files.end();
    window.open = was;
  }
});

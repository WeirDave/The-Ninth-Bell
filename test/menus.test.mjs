// The panels of the 3D version, opened and used as a player does.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { open } from './sim/ui.mjs';

test('Escape goes back one step on every panel of the title', () => {
  const { ui, key, btn } = open(); assert.equal(ui.panel, 'title'); key('Escape'); assert.equal(ui.panel, 'title');
  for (const p of ['create', 'settings', 'help', 'saves', 'again', 'update']) { ui.open(p, 'load'); key('Escape'); assert.equal(ui.panel, 'title', p); }
  ui.open('create'); ui.open('choose'); key('Escape'); assert.equal(ui.panel, 'create'); key('Escape', { repeat: true }); assert.equal(ui.panel, 'create', 'a key held down goes back once');
});
test('a question before a save is replaced is one step of its own', () => {
  const { ui, key } = open(); ui.open('saves', 'load'); ui.sure = '1'; ui.draw(); key('Escape'); assert.equal(ui.panel, 'saves'); assert.equal(ui.sure, null); key('Escape'); assert.equal(ui.panel, 'title');
});
test('the place where the game begins has one name, and the shadows ask for a kind that three.js has', () => {
  const src = fs.readdirSync('src').map(f => fs.readFileSync('src/' + f, 'utf8')).join('\n'); assert.doesNotMatch(src, /village green/i); assert.doesNotMatch(src, /PCFSoftShadowMap/); assert.match(src, /town green/);
});

// ---- the keyboard, and what a screen reader is told ----
import { audit } from './sim/audit.mjs';
const R = { name: 'Ada', race: 'human', sex: 'f', align: 'Lawful Good', ab: { str: 15, dex: 13, con: 14, int: 17, wis: 13, cha: 12 }, look: { hair: '#222', cloth: '#333', cloak: '#444' } };
/** A game that has begun, with one companion. */
async function playing(cls = 'mage', opt) { const U = open(opt); U.ui.closeAll(true); U.g.start(U.M.R.makeCharacter({ ...R, cls, spec: cls === 'fighter' ? 'sword' : null, exStr: 50 }), 'standard', 'turns'); U.g.endArrive(); U.g.join('brannoc'); await U.run(.5); U.ui.frame(.2); return U; }
const at = U => U.named(U.doc.activeElement);
/** Presses Tab until the focus is on the button with this name, and then Enter. */
function go(U, name, press = 'Enter') { for (let i = 0; i < 220; i++) { if (name instanceof RegExp ? name.test(at(U)) : at(U) === name) { U.key(press); return; } U.key('Tab'); } assert.fail(`Tab never came to ${name} on ${U.ui.panel}`); }

test('every panel gives every control a name, a state and a place for the keyboard', async () => {
  const U = open(), { ui, doc } = U; for (const p of ['title', 'again', 'create', 'choose', 'settings', 'help', 'saves']) { ui.open(p, 'load'); assert.deepEqual(audit(doc), [], p); }
  for (const cls of ['fighter', 'paladin', 'ranger', 'cleric', 'thief', 'mage']) { ui.cr = null; ui.open('create'); ui.cr.cls = cls; ui.cr.ab = U.M.R.rollFor(cls, 'human'); if (cls === 'paladin') ui.cr.align = 'Lawful Good'; for (const p of ['create', 'choose']) { ui.open(p); assert.deepEqual(audit(doc), [], `${p} ${cls}`); } }
  const G = await playing(), { g } = G; assert.deepEqual(audit(G.doc), [], 'the screen of the game'); g.goldN = 5000; g.flags.lit = { town: 1, l1: 1 };
  for (const [p, a] of [['inv'], ['spells'], ['journal'], ['map'], ['menu'], ['settings'], ['help'], ['saves', 'save'], ['saves', 'load'], ['shop', 'smith'], ['shop', 'temple'], ['shop', 'sage'], ['inn'], ['travel'], ['talent'], ['death']]) { G.ui.open(p, a); assert.equal(G.ui.panel, p); assert.deepEqual(audit(G.doc), [], p + (a || '')); G.ui.closeAll(true); }
  g.sold = []; G.ui.read('A letter', 'Come.'); assert.deepEqual(audit(G.doc), [], 'a letter'); G.ui.closeAll(true); G.ui.dialog('odile', 'start'); assert.deepEqual(audit(G.doc), [], 'a conversation'); G.ui.closeAll(true);
  G.ui.ending(['The bell is silent.', 'The end.'], () => {}); while (G.ui.panel === 'ending') { assert.deepEqual(audit(G.doc), []); G.btn(/Go on|The end|Return/).click(); }
});
test('the focus moves into a panel, stays in it with Tab, and goes back to the game', async () => {
  const U = await playing(), { ui, key, doc, $ } = U; assert.equal(doc.activeElement, $('#view')); const inside = () => $('#modal').contains(doc.activeElement) || doc.activeElement === $('#speaker');
  key('i'); assert.equal(ui.panel, 'inv'); assert.equal(doc.activeElement.role, 'dialog'); for (let i = 0; i < 90; i++) { key('Tab'); assert.ok(inside()); } key('Tab', { shiftKey: true }); assert.ok(inside()); key('Escape'); assert.equal(ui.panel, null); assert.equal(doc.activeElement, $('#view'));
  key('Escape'); go(U, 'Settings'); go(U, 'Text size: Large'); assert.equal(U.g.opt.text, 1.12); assert.equal(at(U), 'Text size: Large'); go(U, /^Volume/, 'ArrowRight'); key('Escape'); assert.equal(ui.panel, null, 'Escape works from a slider too');
  key('Tab'); assert.equal(ui.panel, 'map'); key('Tab'); assert.equal(ui.panel, null, 'Tab still opens and closes the map');
});
test('building a panel anew leaves the focus where it was', async () => {
  const U = await playing(), { ui, key, $ } = U; key('b'); go(U, /^Memorise one more/); const n = at(U); assert.match(n, /^Memorise one more/); ui.draw(); assert.equal(at(U), n); ui.dirty = true; ui.frame(.2); assert.equal(at(U), n); assert.ok($('#modal').contains(U.doc.activeElement));
});
test('F6 steps to the buttons around the picture, and Escape goes back', async () => {
  const U = await playing(), { ui, g, key, doc, $ } = U; key('F6'); assert.ok($('#hud').contains(doc.activeElement)); go(U, /^Brannoc,/); assert.equal(g.lead.name, 'Brannoc'); ui.dirty = true; ui.frame(.2); assert.match(at(U), /^Brannoc,/); assert.equal(doc.activeElement.ariaPressed, 'true');
  go(U, 'Journal'); assert.equal(ui.panel, 'journal'); key('Escape'); assert.equal(at(U), 'Journal'); key('Escape'); assert.equal(doc.activeElement, $('#view')); assert.equal(ui.panel, null); key('Escape'); assert.equal(ui.panel, 'menu');
});
test('a key that is held down for the game sets nothing off in a panel that opens by itself', async () => {
  const U = await playing(), { ui, key, doc } = U; ui.open('death'); key('Enter'); key(' '); assert.equal(ui.panel, 'death'); go(U, 'Load another save', 'Tab'); assert.ok(doc.activeElement); ui.open('menu'); key('Tab'); key('Tab'); const p = ui.panel; key('Enter', { repeat: true }); assert.equal(ui.panel, p);
});
test('Settings, Inventory, a shop and Save without a mouse', async () => {
  const U = await playing('fighter'), { ui, g, key } = U; key('i'); go(U, /^Shortbow|^Long sword|^Longsword|^Scale/); const worn = Object.values(g.hero.ch.equip).filter(Boolean).length; assert.ok(worn < 5); key('Escape');
  ui.open('shop', 'temple'); const n = g.goldN; go(U, /Potion of Healing|Healing/); go(U, /^Buy/); assert.ok(g.goldN < n); assert.ok(U.$('#modal').contains(U.doc.activeElement)); key('Escape'); key('Escape'); go(U, 'Save'); go(U, /^Slot 1/); assert.ok(U.M.Game.peek('1'));
});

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

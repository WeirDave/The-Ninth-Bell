// The save folder in the 3D version: see pixel-folder.test.mjs for what both have in common.
import test from 'node:test';
import assert from 'node:assert/strict';
import { calm, disk } from './sim/folder.mjs';
import { open } from './sim/ui.mjs';
const U = open(),
  { ui, g, btn, $, run } = U,
  { Game, R } = U.M,
  has = k => [...disk.keys()].find(n => n.endsWith(`- ${k}.txt`)),
  read = n => JSON.parse(JSON.parse(disk.get(n).text).saves.auto);
g.start(
  R.makeCharacter({
    name: 'Ada',
    race: 'human',
    cls: 'fighter',
    sex: 'f',
    align: 'Lawful Good',
    spec: null,
    ab: { str: 16, dex: 14, con: 14, int: 15, wis: 14, cha: 14 },
    exStr: 50,
    look: { hair: '#222', cloth: '#333', cloak: '#444' },
  }),
  'standard',
  'turns',
);
ui.closeAll(true);
const title = () => {
  g.playing = false;
  g.world = null;
  ui.panel = null;
  ui.open('title');
};

test('a folder is chosen under "Save", and gets the autosave and every save of the player', async () => {
  g.goldN = 40;
  ui.open('saves', 'save');
  btn('Choose a save folder').click();
  await calm();
  assert.match($('#modal').textContent, /written to the folder "Saves"/);
  assert.equal(read(has('Autosave')).gold, 40);
  btn(/^Save 1/).click();
  await calm();
  assert.equal(read(has('Save 1')).gold, 40);
  assert.match(has('Autosave'), /^The Ninth Bell - 3D - Ada \(\w+\) - Autosave\.txt$/);
});
test('a game that has gone on elsewhere is asked about before "Continue", and can be taken', async () => {
  const n = has('Autosave'),
    q = JSON.parse(disk.get(n).text),
    when = Date.now() + 60000;
  q.saves.auto = JSON.stringify({ ...JSON.parse(q.saves.auto), gold: 900, when });
  q.saves.info = JSON.stringify({ ...JSON.parse(q.saves.info), when });
  disk.set(n, { text: JSON.stringify(q), at: when });
  title();
  // The page looks into the folder again when it comes to the front.
  for (const f of U.win.focus) f();
  await calm();
  btn(/^Continue/).click();
  assert.equal(ui.panel, 'newer');
  ui.panel = null;
  ui.open('newer');
  U.$$('.save')[0].click();
  await run(3);
  assert.equal(g.goldN, 900);
  assert.equal(Game.peek(Game.name('before')).gold, 40);
  assert.equal(Game.newer(), null);
});
test('"Load from the folder" shows the saves of this version', async () => {
  title();
  btn('Load game').click();
  btn('Load from the folder').click();
  await calm();
  assert.equal(ui.panel, 'folder');
  assert.equal(U.$$('.save').length, 2);
  btn('Back').click();
  assert.equal(ui.panel, 'saves');
});

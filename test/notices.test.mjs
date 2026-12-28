// What a character notices is shown over their head and in the middle of the screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './sim/load.mjs';
const M = await load();
function setup(join) {
  const g = new M.Game(fakeUI());
  g.lights = () => {};
  g.notes = [];
  g.ui.notice = (a, text, quote) => g.notes.push({ a, text, quote });
  g.start(
    M.R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls: 'fighter',
      sex: 'f',
      align: 'Lawful Good',
      spec: null,
      ab: { str: 15, dex: 15, con: 14, int: 15, wis: 13, cha: 17 },
      exStr: 50,
      look: { hair: '#222', cloth: '#333', cloak: '#444' },
    }),
    'standard',
  );
  if (join) g.join(join);
  g.enter('l1');
  for (const f of g.foes) f.dispose();
  g.foes = [];
  g.inFight = false;
  return g;
}
for (const who of ['brannoc', null])
  test(`an encounter ahead is announced once, ${who ? 'by a companion' : 'or by the hero when alone'}`, () => {
    const g = setup(who),
      s = g.world.map.scenes[0];
    g.world.sees = () => true;
    g.lead.x = s.x + 1;
    g.lead.z = s.z;
    g.notes.length = 0;
    g.flags.scSeen = Object.fromEntries(g.world.map.scenes.slice(1).map(o => [o.id, 1]));
    g.notice();
    g.notice();
    assert.equal(g.notes.length, 1);
    const n = g.notes[0];
    assert.equal(n.a, who ? g.party.find(p => p.cid === who) : g.hero);
    assert.equal(!!n.quote, !!who);
    assert.ok(n.a.speech.mark && n.a.speech.t >= 9);
  });

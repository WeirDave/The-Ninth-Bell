// The practice fight of the 3D version: Pell calls for help, a skeleton and then a second one are fought, and nothing of it is kept.
import test from 'node:test';
import assert from 'node:assert/strict';
import { open } from './sim/ui.mjs';

const CLASSES = ['fighter', 'cleric', 'thief', 'mage', 'paladin', 'ranger'];
async function fresh(cls = 'fighter', mode = 'turns', hire = true) {
  const U = open();
  U.ui.closeAll(true);
  U.g.start(
    U.M.R.makeCharacter({
      name: 'Ada',
      race: 'human',
      sex: 'f',
      align: 'Lawful Good',
      ab: { str: 15, dex: 13, con: 14, int: 17, wis: 13, cha: 12 },
      look: { hair: '#222', cloth: '#333', cloak: '#444' },
      cls,
      spec: cls === 'fighter' ? 'sword' : null,
    }),
    'standard',
    mode,
  );
  U.g.endArrive();
  U.g.quest('main', 1);
  U.g.goldN = 200;
  if (hire) U.g.hireBalanced();
  // Loading fills in what a new character does not have yet, and the practice fight ends with loading.
  U.g.save();
  U.g.load('auto');
  U.ui.closeAll(true);
  await U.run(0.3);
  return U;
}
/** What must be the same afterwards. The time and the moment of saving are not part of it, and Pell may remember what he said. */
const state = g => {
  const { gold, pack, party, stats, lore, flags, quests, hints, companions } = JSON.parse(JSON.stringify(g.record()));
  delete flags.heard;
  for (const p of party) if (!p.ch.off?.length) delete p.ch.off;
  return { gold, pack, party, stats, lore, flags, quests, hints, companions };
};
async function until(U, f, s = 240) {
  for (let t = 0; t < s; t += 0.25) {
    if (f()) return true;
    await U.run(0.25);
  }
  return false;
}
const meet = U => U.g.ui.dialog('pell', U.M.NPCS.pell.entry(U.g));
const pick = (U, re) => {
  const b = U.$$('#dialog button').find(b => re.test(b.textContent));
  assert.ok(b, `${re} is not among: ${U.$$('#dialog button').map(b => b.textContent)}`);
  b.click();
};
const says = U => U.$('#dialog').textContent;

test('Pell calls once there is a party, until it has been below or has settled it', async () => {
  const U = await fresh('fighter', 'turns', false),
    { g, M } = U;
  assert.equal(M.NPCS.pell.entry(g), 'start', 'nobody is sent into it alone');
  g.hireBalanced();
  g.markers();
  assert.equal(M.NPCS.pell.entry(g), 'call');
  assert.ok(g.npcs.find(n => n.npc === 'pell').mark);
  assert.match(M.SG.goalOf(g), /Pell Garrow/);
  meet(U);
  pick(U, /talk about something else/);
  assert.match(says(U), /apples/, 'he can still be talked to as before');
  g.ui.closeAll(true);
  meet(U);
  pick(U, /Bastien can deal with it/);
  assert.match(says(U), /destroyed/);
  assert.equal(M.NPCS.pell.entry(g), 'start');
  assert.match(M.SG.goalOf(g), /abbey door/);
  g.flags.drill = 0;
  g.enter('l1');
  g.enter('town');
  assert.equal(g.practice(), false, 'whoever has been below has had a real fight');
});

for (const mode of ['turns', 'free'])
  for (const cls of CLASSES)
    test(`${mode}: a ${cls} wins the practice fight, and only the potion and the flag are kept`, async () => {
      const U = await fresh(cls, mode),
        { g } = U;
      meet(U);
      const before = state(g),
        lines = new Set();
      pick(U, /We will fight it/);
      assert.ok(g.drill);
      let most = 0;
      const over = await until(U, () => {
        const s = U.$('#lesson');
        if (g.paused) {
          assert.equal(mode, 'free', 'a turn-based fight has no pauses');
          lines.add(U.$('#hold').textContent);
          g.setPause(false);
        } else if (s && !s.hidden) lines.add(s.textContent);
        if (g.drill) {
          most = Math.max(most, g.drill.foes.length);
          for (const p of g.party) p.hp = p.maxhp; // The dice must not decide this test.
          if (g.mover && !g.turns.auto) {
            if (lines.size > 2) g.handOver();
            else g.endTurn();
          }
        }
        return !g.drill;
      });
      assert.ok(over, 'it comes to an end');
      assert.equal(most, 2, 'a second skeleton comes');
      assert.match(says(U), /Both of them are destroyed/);
      assert.ok(lines.size >= 3, [...lines].join('\n'));
      for (const s of lines) assert.doesNotMatch(s, /undefined|null|NaN|\[object/);
      assert.equal(g.foes.length, 0);
      const now = state(g),
        heal = s => s.pack.filter(i => i.base === 'potion' && i.sub === 'heal').reduce((n, i) => n + i.qty, 0);
      assert.equal(heal(now), heal(before) + 1);
      assert.equal(now.flags.drill, 1);
      assert.deepEqual(now.party, before.party);
      assert.deepEqual(now.stats, before.stats);
      assert.deepEqual(now.lore, before.lore);
      assert.deepEqual(now.companions, before.companions);
      assert.equal(now.gold, before.gold);
      assert.equal(g.practice(), false);
    });

test('a party that falls is not dead: Bastien steps in, everything is as before, and it can try again', async () => {
  const U = await fresh(),
    { g } = U;
  meet(U);
  const before = state(g);
  pick(U, /We will fight it/);
  await until(U, () => g.turns, 20);
  g.pack.length = 0;
  for (const p of g.party) {
    p.hp = 0;
    p.down = true;
  }
  assert.ok(await until(U, () => !g.drill, 30));
  assert.equal(g.over, false);
  assert.notEqual(U.ui.panel, 'death');
  assert.match(says(U), /Do you want to try again/);
  assert.deepEqual(state(g), before);
  pick(U, /try again/);
  assert.ok(g.drill, 'the second try begins');
});

test('while it goes on nothing is saved, and nobody leaves, and loading leads back to before it', async () => {
  const U = await fresh(),
    { g } = U;
  meet(U);
  const before = state(g);
  pick(U, /We will fight it/);
  await until(U, () => g.fight, 20);
  g.goldN = 1;
  assert.equal(g.save(), false);
  g.travel('l1');
  g.rest(true);
  assert.equal(g.levelId, 'town');
  assert.ok(g.drill);
  assert.ok(g.load('auto'));
  assert.equal(g.drill, null);
  assert.equal(g.foes.length, 0);
  assert.deepEqual(state(g), before);
  assert.ok(g.practice());
  await U.run(4);
  assert.equal(g.inFight, false);
});

test('nobody strikes before the first round of a turn-based lesson', async () => {
  const U = await fresh('mage'),
    { g } = U;
  g.startDrill();
  assert.ok(await until(U, () => g.mover, 20));
  const f = g.drill.foes[0];
  assert.equal(f.hp, f.maxhp);
  assert.equal(g.turns.n, 1);
  assert.match(g.lesson(), /outline on the ground|Click the skeleton/);
});
test('a skeleton that was turned does not end the fight, and comes back', async () => {
  const U = await fresh('cleric'),
    { g } = U;
  g.startDrill();
  await until(U, () => g.turns, 20);
  const f = g.drill.foes[0];
  f.fear = 30;
  await U.run(0.5);
  assert.ok(g.inFight && f.fear < 4);
  assert.ok(
    await until(
      U,
      () => {
        if (g.mover) g.endTurn();
        return !(f.fear > 0);
      },
      60,
    ),
  );
  assert.ok(g.drill);
});
test('a potion is only suggested to somebody who can drink it', async () => {
  const U = await fresh(),
    { g } = U,
    D = () => Object.assign(g.drill.done, { walk: 1, hit: 1 });
  g.startDrill();
  await until(U, () => g.mover === g.hero || (g.mover && !g.endTurn()), 30);
  assert.equal(g.mover, g.hero);
  D();
  const mate = g.party[1];
  mate.hp = 0;
  mate.down = true;
  assert.doesNotMatch(g.lesson(), /potion/);
  g.hero.hp = 1;
  assert.match(g.lesson(), /Ada is badly hurt.*Press Q to drink/);
  g.quaff();
  assert.ok(g.hero.hp > 1);
});
test('a fight that ended by accident begins again, so the lesson cannot get stuck', async () => {
  const U = await fresh('cleric'),
    { g } = U;
  g.startDrill();
  await until(U, () => g.turns, 20);
  const f = g.drill.foes[0];
  f.fear = 30;
  g.endFight();
  assert.equal(g.inFight, false);
  assert.ok(await until(U, () => g.inFight, 20));
  assert.ok(g.drill);
});
test('the party cannot leave for the pixel version with what is lent for the practice fight', async () => {
  const U = await fresh('fighter'),
    { mayLeave } = await import('../src/journey.js'),
    { g } = U;
  assert.equal(mayLeave(g), '');
  assert.ok(g.startDrill());
  g.inFight = false;
  assert.ok(mayLeave(g), 'not in a quiet moment of it either');
});
test('somebody of two classes is told about what each half can do', async () => {
  for (const [half, re] of [
    ['mage', /is a cantrip/],
    ['cleric', /heals this/],
  ]) {
    const U = await fresh(half),
      { g } = U,
      a = g.party[0];
    a.ch.cls = half === 'mage' ? 'thief+mage' : 'fighter+cleric';
    g.drill = { done: { walk: 1, hit: 1, auto: 1, second: 1, order: 1, defend: 1, stealth: 1 }, foes: [], shown: null };
    g.turns = { cur: a, phase: 'act', acted: 0, swings: 1, left: 1, n: 1 };
    Object.defineProperty(g, 'mover', { value: a });
    a.stealthCd = 9;
    if (half === 'cleric') a.hp = 1;
    assert.match(g.turnLesson()?.t || '', re, a.ch.cls);
    g.drill = null;
    g.turns = null;
  }
});
test('the first line of a free-flowing lesson says how to let the time go on', async () => {
  const U = await fresh('fighter', 'free'),
    { g } = U;
  g.startDrill();
  assert.ok(await until(U, () => g.fight && g.paused, 20));
  assert.match(U.$('#hold').textContent, /time stands still now.*Click the skeleton, and then press Space/);
});

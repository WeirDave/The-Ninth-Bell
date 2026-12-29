// The making of a character, on the real screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { asked, begin, button, frame, key, playOn, push, saved, see, words } from './pixel-screen.mjs';
const B = await begin(),
  { nameable, shape } = await import('../pixel/letters.js'),
  { fits } = await import('../pixel/create.js'),
  { tw } = await import('../pixel/draw.js');
const Saga = await import('../pixel/saga.js'),
  { opt } = await import('../pixel/screens.js'),
  { GENTLE, ORDINARY, STRONGER } = await import('../pixel/danger.js'),
  { game } = await import('./sim/games.mjs');
/** The numbers beside the six abilities. */
const scores = () =>
  words()
    .filter(s => /^\d+$/.test(s))
    .join();
const dice = async () => {
  B.game.create();
  await frame();
  while (!button('Roll the dice')) await key('Enter');
};

test('a click that was meant to stop the dice does not throw them again', async () => {
  // They come to rest by themselves, a moment before the click.
  await dice();
  await push('Roll the dice');
  while (!button('Roll again')) await frame();
  await frame(3);
  const first = scores();
  assert.equal(first.split(',').length, 6);
  await push('Roll again');
  assert.equal(scores(), first);
  assert.ok(button('Roll again'));
  await frame(12);
  await push('Roll again');
  assert.ok(button('Stop the dice'), 'later it is a new throw');
  // And the same for a second click right after the one that stopped them.
  await push('Stop the dice');
  const second = scores();
  await push('Roll again');
  assert.equal(scores(), second);
});
test('names keep their accents, typed or on a phone', async () => {
  for (const [a, b] of [
    ['José', 'José'],
    ['Jose\u0301', 'José'],
    ['Ĳsbrand', 'sbrand'],
    ['Þóra', 'Þóra'],
    ['Łucja', 'Łucja'],
    ['Nguyễn', 'Nguyen'],
    ['a1<b>', 'ab'],
    ['O’Neill', "O'Neill"],
    ['Анна', ''],
  ])
    assert.equal(nameable(a), b);
  for (const c of 'àáâãäåæçèéêëìíîïðñòóôõöøùúûüýþÿßÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖØÙÚÛÜÝÞąćęłńśźżčďěňřšťůžőűœğıș') {
    const L = shape(c);
    assert.ok(
      L?.some(q => q),
      c,
    );
    const base = c.normalize('NFD')[0];
    if (base !== c) assert.notDeepEqual(L, shape(base), `${c} is no ${base}`);
  }
  assert.ok(tw('José') > tw('Jos') + 3);
  assert.ok(fits('José'));
  await dice();
  await push('Choose for me');
  await push('Totally random');
  for (const c of 'Jos') await key(c);
  await key('é', { code: 'Digit2' });
  assert.ok(see('José'));
  await key('Backspace');
  // With AltGr, as on a Polish keyboard.
  await key('ó', { code: 'KeyO', ctrlKey: true, altKey: true });
  assert.ok(see('Josó'));
  assert.equal(asked.answer, '');
});
test('"Follow the dice" keeps the dice that lie there, and takes the class that was named beside them', async () => {
  let n = 0;
  for (let i = 0; i < 6; i++) {
    await dice();
    await push('Roll the dice');
    while (!button('Roll again')) await frame();
    await frame(3);
    const told = words().find(s => /^Suits an? .* best$/.test(s));
    if (!told) continue;
    const cls = told.split(' ')[2];
    await push('Choose for me');
    await push('Follow the dice');
    assert.ok(see(`Human ${cls}`), `${told}: ${words().join(' | ')}`);
    n++;
  }
  assert.ok(n > 2, 'most dice suit somebody');
});
test('the last step shows how strong the enemies are, and a click changes it for the new game', async () => {
  opt.tough = ORDINARY;
  await dice();
  await push('Choose for me');
  await push('Totally random');
  assert.ok(see('Enemies') && see('Ordinary'));
  await push('Enemies');
  assert.ok(see('Stronger'));
  await push('Enemies');
  assert.ok(see('Gentle'));
  assert.equal(JSON.parse(saved['ninthbell.pixel.opt']).tough, GENTLE);
  await push('Begin');
  assert.equal(B.S.tough, GENTLE);
  opt.tough = ORDINARY;
});
test('after a second lost fight "Enemies" can be changed on the spot', async () => {
  const S = game(3, ['fighter', 'thief', 'cleric'], 50);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  S.talk = null;
  Saga.lose(S);
  await playOn(S);
  assert.ok(see('Everybody is down'));
  assert.ok(!see('nemies:'));
  await key('e');
  assert.equal(B.S.tough, ORDINARY, 'not after the first');
  await frame(20);
  await key('Enter');
  assert.equal(B.S.stage, 'prep');
  B.game.act(Saga.lose);
  await frame(2);
  assert.ok(see('(E)nemies: Ordinary'));
  await push('(E)nemies:');
  assert.deepEqual([B.S.tough, opt.tough], [STRONGER, STRONGER]);
  await frame(20);
  await key('e');
  assert.deepEqual([B.S.tough, opt.tough], [GENTLE, GENTLE]);
  assert.ok(see('(E)nemies: Gentle'));
  B.game.act(q => {
    q.grim = true;
  });
  await frame();
  assert.ok(!see('nemies:'));
  assert.ok(Saga.load(JSON.stringify(B.S)).losses === 2);
  opt.tough = ORDINARY;
});

// The making of a character, on the real screen.
import test from 'node:test'; import assert from 'node:assert/strict'; import { asked, begin, button, frame, key, push, see, words } from './pixel-screen.mjs';
const B = await begin(), { nameable, shape } = await import('../pixel/letters.js'), { fits } = await import('../pixel/create.js'), { tw } = await import('../pixel/draw.js');
/** The numbers beside the six abilities. */
const scores = () => words().filter(s => /^\d+$/.test(s)).join();
const dice = async () => { B.game.create(); await frame(); while (!button('Roll the dice')) await key('Enter'); };

test('a click that was meant to stop the dice does not throw them again', async () => {
  // They come to rest by themselves, a moment before the click.
  await dice(); await push('Roll the dice'); while (!button('Roll again')) await frame(); await frame(3); const first = scores(); assert.equal(first.split(',').length, 6); await push('Roll again'); assert.equal(scores(), first); assert.ok(button('Roll again'));
  await frame(12); await push('Roll again'); assert.ok(button('Stop the dice'), 'later it is a new throw');
  // And the same for a second click right after the one that stopped them.
  await push('Stop the dice'); const second = scores(); await push('Roll again'); assert.equal(scores(), second);
});
test('names keep their accents, typed or on a phone', async () => {
  for (const [a, b] of [['José', 'José'], ['Jose\u0301', 'José'], ['Ĳsbrand', 'sbrand'], ['Þóra', 'Þóra'], ['Łucja', 'Łucja'], ['Nguyễn', 'Nguyen'], ['a1<b>', 'ab'], ['O’Neill', "O'Neill"], ['Анна', '']]) assert.equal(nameable(a), b);
  for (const c of 'àáâãäåæçèéêëìíîïðñòóôõöøùúûüýþÿßÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖØÙÚÛÜÝÞąćęłńśźżčďěňřšťůžőűœğıș') { const L = shape(c); assert.ok(L?.some(q => q), c); const base = c.normalize('NFD')[0]; if (base !== c) assert.notDeepEqual(L, shape(base), `${c} is no ${base}`); }
  assert.ok(tw('José') > tw('Jos') + 3); assert.ok(fits('José'));
  await dice(); await push('Choose for me'); await push('Totally random'); for (const c of 'Jos') await key(c); await key('é', { code: 'Digit2' }); assert.ok(see('José')); await key('Backspace');
  // With AltGr, as on a Polish keyboard.
  await key('ó', { code: 'KeyO', ctrlKey: true, altKey: true }); assert.ok(see('Josó')); assert.equal(asked.answer, '');
});

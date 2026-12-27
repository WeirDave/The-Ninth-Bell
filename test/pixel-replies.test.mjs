// What is said and what can be answered both depend on what the party has done, so an answer can be right in one game and make no sense in
// another. These tests go through every pair of the two that a game can show. `node build/quests.mjs page.html` writes them out for reading.
import test from 'node:test';
import assert from 'node:assert/strict';
import { conversations, shown, page } from '../build/quests.mjs';
import { TALK, EVENTS, BOSS, optionsOf, textOf } from '../pixel/story.js';

const asks = t => /\?["']?$/.test(t || '');
/** Which answer replies to a question that somebody ends with. A new question needs a line here, and an answer that everybody can give. */
const REPLIES = {
  'bastien/a': /Halvard Morrow/, 'pell/a': /Prior Aldous/, 'pell/lamp': /Because people/, 'anselm/a': /thirty-six days|tongues|eight bells/, 'perpetua/a': /Ysolde Morrow/, 'edda/ring': /^Yes\./,
  'isaude/a': /^He did\./, 'tomb/a': /"Your name\."/, 'founder:after/a': /^Tap it out/,
};
const all = conversations().flatMap(({ id, T }) => Object.entries(T.nodes).map(([k, node]) => ({ at: `${id}/${k}`, node, says: shown(node) })));

test('whoever ends with a question can be given an answer to it, whatever the party has done', () => {
  const met = new Set();
  for (const { at, says } of all) for (const q of says) for (const t of [q.text, q.reminder]) if (asks(t)) {
    assert.ok(REPLIES[at], `${at} asks something, and no answer to it is written down here: ${t}`); met.add(at);
    for (const w of q.ways) assert.ok(w.options.some(o => REPLIES[at].test(o.n) && !o.o.need?.cls), `${at} (${w.when}): ${t}\n${w.options.map(o => o.n).join('\n')}`);
  }
  assert.deepEqual(Object.keys(REPLIES).filter(k => !met.has(k)), []);
  // The lines for coming back stand over any of the answers, so the girl may not ask for one of her own in them.
  for (const t of [...TALK.ysolde.again, ...TALK.ysolde.back]) assert.doesNotMatch(t, /\?/, t);
});

test('every text can be shown in some game, with at least one answer under it', () => {
  for (const { at, says } of all) for (const q of says) assert.ok(q.ways.length, `${at}: ${q.text}`);
});

test('an answer never tells somebody about themselves as if they were not there', () => {
  const said = [['innkeeper/pie', /\bhis\b/], ['pell/jars', /\bhim\b/], ['pell/nag', /\bhim\b/], ['isaude/b', /kept .* for her/]];
  for (const [at, wrong] of said) for (const o of all.find(q => q.at === at).node.o) assert.doesNotMatch(o.n, wrong, at);
});

const state = flags => ({ party: [{ id: 'm1', name: 'Ash', cls: 'fighter', hp: 9 }], gold: 0, potions: 0, depth: 0, deepest: 6, levels: {}, flags: Object.fromEntries(flags.split(' ').filter(Boolean).map(f => [f, 1])) });
const can = (N, flags) => optionsOf(N, state(flags)).map(o => o.n).join(' | ');
test('the answers follow what the party knows', () => {
  const { odile, pell, bastien, anselm, edda, perpetua, ysolde } = Object.fromEntries(Object.entries(TALK).map(([k, T]) => [k, T.nodes]));
  assert.match(can(odile.child, 'corvane'), /We will find out/); assert.doesNotMatch(can(odile.child, 'corvane name'), /find out/); assert.match(can(odile.child, 'corvane name'), /Ysolde/);
  assert.equal(can(odile.town, ''), 'Hold on a little longer.'); assert.doesNotMatch(can(odile.town, 'prior') + can(odile.town, 'prior corvane paid2'), /Hold on/);
  assert.doesNotMatch(can(pell.lamp, ''), /walk|next fight/); assert.equal(can(pell.lamp, 'pellno'), 'We will ask again after the next fight.');
  assert.doesNotMatch(can(pell.home, 'mrspell'), /child/); assert.match(can(pell.home, 'mrspell corvane'), /lost child/);
  assert.doesNotMatch(can(pell.home, 'mrspell corvane childtold'), /child/); assert.doesNotMatch(textOf(pell.home, state('mrspell corvane childtold')), /I wish I knew/);
  for (const [N, before] of [[bastien.bell, /Who would ring/], [anselm.saw, /strange thing/], [edda.dead, /What are they looking for/]]) { assert.match(can(N, ''), before); assert.doesNotMatch(can(N, 'corvane'), before); }
  for (const [N, f] of [[perpetua.how, 'corvane'], [perpetua.whose, '']]) { assert.doesNotMatch(can(N, f), /shoe/); assert.match(can(N, f + ' shoe'), /shoe/); }
  assert.match(can(anselm.small, 'beds'), /We will tell him/); assert.doesNotMatch(can(anselm.small, 'beds corvane'), /tell him/);
  assert.match(can(ysolde.home, 'name'), /not far/); assert.doesNotMatch(can(ysolde.home, 'name knew'), /not far/);
  assert.match(can(BOSS.corvane.before.nodes.cost, 'beds'), /The children did come/); assert.match(textOf(EVENTS.search.nodes.b, state('corvane')), /looking for her/);
});

test('the page for reading has every conversation on it', () => { const p = page(); for (const { T } of conversations()) assert.ok(p.includes(T.n.replaceAll("'", '&#39;')) || p.includes(T.n)); });

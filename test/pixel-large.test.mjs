// Large text: every conversation, note, journal and message is readable on a small phone, nothing overlaps or is cut, and everything is on some page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, button, frame, hover, key, playOn, push, rest, saved, words } from './pixel-screen.mjs';
const B = await begin(),
  Saga = await import('../pixel/saga.js'),
  Story = await import('../pixel/story.js'),
  { TALES } = await import('../pixel/tales.js'),
  { K, large } = await import('../pixel/large.js'),
  { ui, W, H } = await import('../pixel/draw.js'),
  { settings, opt } = await import('../pixel/screens.js'),
  Journal = await import('../pixel/journal.js'),
  { game } = await import('./sim/games.mjs');
const PHONE = 375 / H,
  big = () => ui.words.filter(q => q.h > 9.5 && q.y < 227);
function clean(what) {
  const L = ui.words.filter(q => q.s.trim() && (q.h > 9.5 || q.y > 227));
  /* the others are the signs of the town behind it */ for (const q of L)
    assert.ok(q.x >= 0 && q.x + q.w <= W + 1 && q.y >= 0 && q.y + (7 * q.h) / 9 <= H, `${what}: "${q.s}" is cut at ${q.x},${q.y}`);
  L.forEach((a, i) =>
    L.slice(i + 1).forEach(b =>
      assert.ok(
        Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) <= 1 ||
          Math.min(a.y + (a.h * 7) / 9, b.y + (b.h * 7) / 9) - Math.max(a.y, b.y) <= 0,
        `${what}: "${a.s}" lies on "${b.s}"`,
      ),
    ),
  );
}
const flat = s => s.replace(/\s+/g, ' ').trim();

test('it is switched in the settings, and stays', async () => {
  await push('Settings');
  await push('Text size: Normal');
  assert.ok(large.on && button('Text size: Large'));
  assert.equal(JSON.parse(saved['ninthbell.pixel.opt']).large, true);
  settings(false);
});
test('every conversation fits on its pages, with letters of 16 dots on a phone', async () => {
  assert.ok(7 * K * PHONE >= 16);
  const S = game(1, ['fighter', 'thief', 'cleric', 'mage'], 100);
  await playOn(S);
  const all = { ...Story.TALK, ...Story.EVENTS };
  let seen = 0,
    most = 0;
  opt.dice = false;
  for (const id in all)
    for (const n in all[id].nodes) {
      const T = all[id];
      B.S.stage = 'talk';
      B.S.talk = { id, node: n, said: null, gains: [], thing: null };
      await frame(2);
      if (B.S.stage !== 'talk' || B.S.talk?.id !== id) continue;
      const node = T.nodes[n],
        text = flat(Story.textOf(node, B.S)),
        O = Story.optionsOf(node, B.S);
      let got = '',
        pages = 0;
      for (;;) {
        clean(`${id} ${n} page ${pages + 1}`);
        assert.ok(big().every(q => ((q.h * 7) / 9) * PHONE >= 16));
        got +=
          ' ' +
          big()
            .map(q => q.s)
            .join(' ');
        pages++;
        if (!button('More')) break;
        assert.ok(pages < 9);
        await key('f');
      }
      got = flat(got);
      for (const w of [text, ...O.map(o => flat(o.o.n))])
        assert.ok(
          w.split(' ').every(q => got.includes(q)),
          `${id} ${n}: ${w}\n${got}`,
        );
      assert.ok(!O.length || O.every((o, i) => got.includes(String(i + 1))));
      seen++;
      most = Math.max(most, pages);
    }
  assert.ok(seen > 60, String(seen));
  assert.ok(most > 1);
  void TALES;
});
test('a number answers only what can be seen', async () => {
  B.S.stage = 'town';
  B.S.talk = null;
  B.S.flags = {};
  await frame(2);
  B.game.talk('odile');
  await frame(2);
  let i = 0;
  while (button('More')) {
    const n = B.S.talk.node;
    await key('1');
    assert.equal(B.S.talk.node, n);
    assert.equal(B.S.talk.said, null);
    await key('f');
    assert.ok(++i < 9);
  }
  const was = JSON.stringify(B.S.talk);
  await key('1');
  assert.notEqual(JSON.stringify(B.S.talk), was);
  opt.dice = true;
});
test('notes, the journal and messages', async () => {
  const S = game(1, ['fighter', 'thief', 'cleric', 'mage'], 100);
  Saga.descend(S, 1);
  S.talk = null;
  S.stage = 'walk';
  await playOn(S);
  for (const k in Story.NOTES) {
    B.S.talk = { note: k };
    B.S.stage = 'note';
    await frame(2);
    let got = '';
    for (let i = 0; i < 9; i++) {
      clean(`note ${k}`);
      got +=
        ' ' +
        big()
          .map(q => q.s)
          .join(' ');
      if (!button('More')) break;
      await key('f');
    }
    for (const w of flat(Story.NOTES[k].t).split(' ')) assert.ok(got.includes(w), k);
  }
  await key('f');
  assert.equal(B.S.stage, 'walk');
  B.S.says = 'Something moves behind the wall, and then it is quiet again. Whoever that was, they know that somebody is here now.';
  await frame(3);
  assert.ok(big().length > 1);
  clean('a message');
  for (const l of Object.values(B.S.levels)) for (const t of l?.things || []) t.used = true;
  B.game.journal();
  await frame(2);
  const { pages } = Journal.bookOf(B.S);
  for (let i = 0; i < pages.length; i += 2) {
    await frame();
    clean(`journal ${i}`);
    assert.ok(big().length);
    await key('ArrowRight');
  }
  await key('Escape');
});
test('the help in the first fight, and what is told about a button', async () => {
  const S = game(1, ['fighter', 'thief', 'cleric', 'mage'], 100);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  S.talk = null;
  S.stage = 'prep';
  opt.help = true;
  opt.helped = false;
  await playOn(S);
  B.game.fight();
  await rest();
  await frame(60);
  assert.ok(big().some(q => /Hide help/.test(q.s)));
  await push('Hide help');
  assert.equal(opt.help, false);
  const L = ui.hot.filter(b => b.tipKey?.ab);
  assert.ok(L.length > 2);
  for (const b of L) {
    await hover(b.x + 3, b.y + 3);
    await frame();
    const T = big();
    assert.ok(T.length > 1, b.tipKey.ab);
    for (const q of T) assert.ok(q.x >= 0 && q.x + q.w <= W && q.y > 0, q.s);
  }
  opt.large = large.on = false;
  await frame(2);
  assert.equal(big().filter(q => q.h === 15).length, 0);
});

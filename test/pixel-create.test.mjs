// The making of a character, on the real screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { asked, begin, button, click, frame, hover, key, playOn, push, saved, see, settle, tap, words } from './pixel-screen.mjs';
const B = await begin(),
  { nameable, shape } = await import('../pixel/letters.js'),
  { fits, made } = await import('../pixel/create.js'),
  { LOOKS, TINTS, paletteOf } = await import('../pixel/art-people.js'),
  { CLASSES, RACES, qualifies } = await import('../pixel/party.js'),
  Past = await import('../pixel/past.js'),
  { tw, ui, W, H } = await import('../pixel/draw.js'),
  { ringed } = await import('../pixel/focus.js'),
  { motion } = await import('../pixel/motion.js');
const Saga = await import('../pixel/saga.js'),
  { opt } = await import('../pixel/screens.js'),
  { GENTLE, ORDINARY, STRONGER } = await import('../pixel/danger.js'),
  { game } = await import('./sim/games.mjs');
const fresh = async () => {
  B.game.toTitle();
  B.game.create();
  await frame();
  while (!button('Choose for me')) await key('Enter');
};

test('a click that was meant to stop the dice does not throw them again', async () => {
  await fresh();
  // They come to rest by themselves, a moment before the click.
  while (!button('Roll again')) await frame();
  const first = made().ab;
  await push('Roll again');
  assert.deepEqual(made().ab, first);
  await settle();
  await push('Roll again');
  assert.ok(button('Stop'), 'later it is a new throw');
  await push('Stop');
  const second = made().ab;
  await push('Roll again');
  assert.deepEqual(made().ab, second);
});
test('hair and cloth are the colours of the 3D version, show on every look, and are kept', async () => {
  const src = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'),
    listed = n => [...src.match(new RegExp(`${n} = \\[([\\s\\S]*?)\\n  \\]`))[1].matchAll(/'([a-z ]+)'\]/g)].map(q => q[1]);
  assert.deepEqual(
    TINTS.hair.map(q => q[0]),
    listed('HAIR'),
  );
  assert.deepEqual(
    TINTS.cloth.map(q => q[0]),
    listed('CLOTH'),
  );
  await fresh();
  await settle();
  for (const s of ['Hair: red', 'Cloth: purple']) {
    const b = button(q => q.s === s);
    await click(b.x + 4, b.y + 4);
  }
  assert.deepEqual([made().hair, made().cloth], ['red', 'purple']);
  await push('Mage');
  await settle();
  assert.deepEqual([made().hair, made().cloth], ['red', 'purple'], 'another class changes neither');
  for (const cls in LOOKS)
    LOOKS[cls].forEach((_, look) => {
      const P = paletteOf({ cls, look, hair: 'red', cloth: 'purple' }),
        L = Object.values(P);
      for (const c of [...TINTS.hair[5].slice(1), ...TINTS.cloth[4].slice(1)]) assert.ok(L.includes(c), `${cls} ${look}`);
      assert.deepEqual(paletteOf({ cls, look }), LOOKS[cls][look].pal, 'nobody else changes');
    });
  await push('Begin');
  await push('Start');
  assert.deepEqual([B.S.party[0].hair, B.S.party[0].cloth], ['red', 'purple']);
  const S = Saga.load(JSON.stringify(B.S));
  assert.deepEqual([S.party[0].hair, S.party[0].cloth], ['red', 'purple']);
  const [e] = [Past.write([], S, 'home')];
  assert.deepEqual([e.party[0].hair, e.party[0].cloth], ['red', 'purple']);
});
test('whatever is chosen, the scores allow it', async () => {
  await fresh();
  await settle();
  const ok = () => assert.ok(qualifies(made().cls, made().race, was()), `${made().race} ${made().cls}`),
    was = () => {
      const m = made();
      return Object.fromEntries(Object.entries(m.ab).map(([k, v]) => [k, v - (RACES[m.race].adj[k] || 0)]));
    };
  for (const own of [false, true]) {
    if (own) await push('Roll again');
    await settle();
    for (const race in RACES) {
      const b = button(q => q.s === RACES[race].name);
      await click(b.x + 3, b.y + 3);
      await settle();
      assert.equal(made().race, race);
      ok();
      for (const cls of RACES[race].classes) {
        const two = cls.includes('+');
        if (two && button('Multi-class')) await push('Multi-class');
        if (!two && button('Single class')) await push('Single class');
        const c = button(q => q.s === CLASSES[cls].name);
        await click(c.x + 3, c.y + 3);
        await settle();
        assert.equal(made().cls, cls);
        ok();
      }
      if (button('Single class')) await push('Single class');
    }
  }
});
test('two scores can be exchanged, unless the class would be lost', async () => {
  await fresh();
  await push('Paladin');
  await settle();
  const a = made().ab;
  await push('Charisma');
  await push('Strength');
  const b = made().ab;
  if (a.str >= 17) assert.deepEqual([b.str, b.cha], [a.cha, a.str]);
  else assert.deepEqual(b, a, 'a paladin needs Charisma 17');
  await push('Fighter');
  await settle();
  const c = made().ab;
  await push('Wisdom');
  await push('Charisma');
  assert.deepEqual([made().ab.wis, made().ab.cha], [c.cha, c.wis]);
});
test('Enter, pressed to hurry through the story, does not begin the game at once', async () => {
  await fresh();
  await key('Enter');
  assert.ok(B.game.making);
  await settle();
  await key('Enter');
  assert.ok(B.game.making && see('Game setup'));
  await key('Enter');
  assert.ok(!B.game.making);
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
  await fresh();
  for (const c of 'Jos') await key(c);
  await key('é', { code: 'Digit2' });
  assert.ok(see('José'));
  await key('Backspace');
  // With AltGr, as on a Polish keyboard.
  await key('ó', { code: 'KeyO', ctrlKey: true, altKey: true });
  assert.ok(see('Josó'));
  await push('Choose for me');
  assert.ok(see('Josó'), 'a name that was typed stays');
  assert.equal(asked.answer, '');
});
test('"Game setup" shows how strong the enemies are, and a click changes it for the new game', async () => {
  opt.tough = ORDINARY;
  await fresh();
  await settle();
  assert.ok(!see('Enemies') && !see('If all fall'));
  await push('Begin');
  await push('Stronger');
  assert.equal(opt.tough, STRONGER);
  await push('Gentle');
  assert.equal(JSON.parse(saved['ninthbell.pixel.opt']).tough, GENTLE);
  await push('The game is over');
  assert.equal(JSON.parse(saved['ninthbell.pixel.opt']).grim, true);
  await push('Start');
  assert.deepEqual([B.S.tough, B.S.grim], [GENTLE, true]);
  opt.grim = false;
  opt.tough = ORDINARY;
});
test('"Game setup" has the usual choices made, fits, and leads back to the same character', async () => {
  opt.tough = ORDINARY;
  opt.grim = false;
  await fresh();
  await settle();
  for (const c of 'Jos') await key(c);
  const was = made();
  await push('Begin');
  assert.ok(see('Game setup') && see('Retry, or go home'));
  assert.equal(words().filter(s => s === 'Chosen').length, 2);
  const L = ui.words.filter(q => q.s.trim());
  L.forEach((q, i) => {
    assert.ok(q.x >= 2 && q.x + q.w <= W - 2 && q.y + 8 < H, `"${q.s}" is cut`);
    for (const o of L.slice(i + 1))
      assert.ok(Math.abs(q.y - o.y) >= 9 || q.x + q.w <= o.x || o.x + o.w <= q.x, `"${q.s}" lies on "${o.s}"`);
  });
  for (const b of ui.hot.filter(q => ['Gentle', 'Ordinary', 'Stronger', 'Retry, or go home', 'The game is over'].includes(q.s)))
    for (const q of L.filter(q => q.x >= b.x && q.x < b.x + b.w && q.y >= b.y && q.y < b.y + b.h))
      assert.ok(q.x + q.w <= b.x + b.w - 6 && q.y + 9 <= b.y + b.h - 2, `"${q.s}" leaves its card`);
  await key('m');
  assert.ok(B.game.making && see('Game setup'), 'other keys do nothing');
  await key('Escape');
  assert.ok(button('Choose for me'));
  assert.deepEqual(made(), was);
  await push('Begin');
  await push('Back');
  assert.deepEqual(made(), was);
});
test('the keys alone choose something in "Game setup", and F starts', async () => {
  opt.tough = ORDINARY;
  await fresh();
  await settle();
  await key('Enter');
  for (let i = 0; i < 20 && ringed()?.s !== 'Gentle'; i++) await key('Tab');
  await key('Enter');
  assert.equal(opt.tough, GENTLE);
  assert.ok(B.game.making);
  await key('ArrowRight');
  await key('f');
  assert.equal(opt.tough, ORDINARY);
  for (let i = 0; i < 20 && !/Start/.test(ringed()?.s); i++) await key('Tab');
  await key('f');
  assert.ok(!B.game.making);
});
test('a finger chooses and starts as well', async () => {
  opt.tough = ORDINARY;
  await fresh();
  await settle();
  for (const s of ['Begin', 'Gentle', 'Start']) {
    const b = button(s);
    await tap(b.x + 6, b.y + 6);
  }
  assert.ok(!B.game.making);
  assert.equal(B.S.tough, GENTLE);
  opt.tough = ORDINARY;
});
test('the dice lie there for a second before their sums, unless they are stopped or nothing may move', async () => {
  const sums = () => ui.words.filter(q => /^\d+$/.test(q.s) && q.h === 18 && q.y < 220).length;
  await fresh();
  await settle();
  await push('Roll again');
  // The last one comes to rest after 1190 milliseconds.
  await frame(22);
  assert.ok(button('Stop') && sums() < 6, 'the last dice still lie there');
  await frame(25);
  assert.equal(sums(), 6);
  assert.ok(button('Roll again'));
  await settle();
  await push('Roll again');
  await push('Stop');
  assert.equal(sums(), 6, 'at once');
  await settle();
  motion.on = false;
  await push('Roll again');
  assert.ok(button('Roll again') && sums() === 6, 'nothing to wait for');
  motion.on = true;
});
test('"Choose for me" shows the class that it chose, also one that is two', async () => {
  await fresh();
  const seen = new Set();
  for (let i = 0; i < 400 && seen.size < 2; i++) {
    await push('Choose for me');
    const two = made().cls.includes('+');
    seen.add(two);
    assert.ok(button(q => q.s === CLASSES[made().cls].name));
    assert.equal(!!button('Single class'), two);
  }
  assert.equal(seen.size, 2);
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
test('whatever is pointed at, its description stays inside the panel, and the classes inside their buttons', async () => {
  await fresh();
  await settle();
  const PANEL = { x: 4, y: 101, w: 348, h: 80 },
    within = (q, b) => q.y >= b.y && q.y < b.y + b.h,
    told = () => ui.words.filter(q => q.s.trim() && q.x < PANEL.x + PANEL.w && within(q, PANEL)),
    bad = new Set(),
    look = async (x, y) => {
      await hover(x, y);
      for (const q of told()) if (q.x < PANEL.x + 4 || q.x + q.w > PANEL.x + PANEL.w - 4 || q.y + 8 > PANEL.y + PANEL.h - 2) bad.add(q.s);
    },
    at = async s => {
      const b = button(q => q.s === s);
      await look(b.x + 3, b.y + 3);
      return b;
    };
  for (const s of ['Hit points', 'Armour class', 'Hit number', 'Saves', 'Squares a turn']) {
    const q = ui.words.find(q => q.s === s && q.x > PANEL.x + PANEL.w);
    await look(q.x + 2, q.y + 2);
    assert.ok(told().length, s);
  }
  for (const s of ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma']) {
    const q = ui.words.find(q => q.s === s && q.y > PANEL.y + PANEL.h);
    await look(q.x + 2, q.y + 2);
    assert.ok(
      told().some(q => q.s.startsWith(s)),
      s,
    );
  }
  for (const race in RACES) {
    const b = await at(RACES[race].name);
    await click(b.x + 3, b.y + 3);
    for (const cls of RACES[race].classes) {
      const two = cls.includes('+');
      if (two && button('Multi-class')) await push('Multi-class');
      if (!two && button('Single class')) await push('Single class');
      const c = await at(CLASSES[cls].name),
        q = ui.words.find(q => q.s === CLASSES[cls].name && q.y >= c.y && q.y < c.y + c.h);
      assert.ok(q.x >= c.x + 2 && q.x + q.w <= c.x + c.w - 2 && c.x + c.w <= PANEL.x + PANEL.w, `"${q.s}" lies on its edge`);
      await click(c.x + 3, c.y + 3);
      // What the class can do is described as well when it is pointed at.
      await hover(1, 1);
      for (const q of told()) await look(q.x + 2, q.y + 2);
    }
    if (button('Single class')) await push('Single class');
  }
  assert.deepEqual([...bad], []);
});

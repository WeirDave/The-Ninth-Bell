// Plays the pixel game through its screens, with nothing but clicks and keys, as somebody would who tries everything. It finds what crashes, what hangs and what is badly written.
// Usage: node test/sim/player.mjs [seed] [steps]. Everything it did last is printed with each finding.
import { begin, button, click, frame, key, rest, words, playOn } from '../pixel-screen.mjs';
import { game, rnd, settle } from './games.mjs';
import { seeded } from '../seeded.mjs';

const seed = Number(process.argv[2] || 1),
  STEPS = Number(process.argv[3] || 1500),
  r = rnd(seed);
seeded(r);
const B = await begin(),
  D = await import('../../pixel/draw.js'),
  { before } = await import('../../pixel/visit.js'),
  Walk = await import('../../pixel/walk.js');
const did = [],
  found = new Map(),
  seen = {};
let bad = 0;
const inFight = () => B.S?.stage === 'fight' && B.F && !B.F.over,
  where = () => `${B.S?.stage || 'title'}${B.S?.depth || ''}${inFight() ? ' fight' : ''}`,
  tell = (what, more = '') => {
    const k = what.split('\n')[0];
    if (found.has(k)) return void found.set(k, found.get(k) + 1);
    found.set(k, 1);
    bad++;
    console.log(`\n!! seed ${seed}, step ${did.length}, at ${where()}: ${what}\n${more}   after: ${did.slice(-12).join(' > ')}`);
  };
process.on('unhandledRejection', e => tell('rejected: ' + (e?.stack || e)));
const one = L => L[Math.floor(r() * L.length)],
  label = b => {
    const t = D.ui.words?.find(q => q.x >= b.x - 1 && q.y >= b.y - 1 && q.x + q.w <= b.x + b.w + 2 && q.y < b.y + b.h);
    return t?.s || `[${b.x | 0},${b.y | 0} ${b.w}x${b.h}]`;
  };
/** Does one thing, and says what came of it. */
async function doIt(name, f) {
  did.push(name);
  try {
    await f();
  } catch (e) {
    // The box that asks for the password of the dev tools needs a real page.
    if (/dev\.js/.test(e.stack)) return;
    tell(e.stack.split('\n').slice(0, 6).join('\n'));
  }
  for (const s of words()) if (/undefined|NaN|\[object|\{own\}|null\b|Infinity/.test(s)) tell(`text: "${s}"`);
  for (const q of D.ui.words || []) if (q.x < -1 || q.x + q.w > 482) tell(`runs off the screen: "${q.s}"`, `   x ${q.x} w ${q.w}\n`);
  const S = B.S;
  if (S) {
    if (!Number.isFinite(S.gold) || S.gold < 0) tell('gold is ' + S.gold);
    for (const m of S.party) if (!Number.isFinite(m.hp) || m.hp < 0) tell(`hp of ${m.cls} is ${m.hp}`);
  }
}
const four = one([['fighter', 'thief', 'cleric', 'mage'], ['paladin', 'ranger', 'cleric+mage', 'thief'], ['fighter+mage', 'cleric', 'thief', 'ranger'], ['fighter', 'fighter+thief', 'cleric', 'mage']]); // prettier-ignore
await playOn(game(seed, four, 150));
/** Stands in front of something in the halls, because finding the way there on foot takes most of the time and shows little. */
function near() {
  const S = B.S,
    L = S.levels[S.depth];
  if (!L) return;
  const things = (L.things || []).map(t => () => before(L, t)),
    doors = L.rooms.filter(q => q.doors?.length).map(q => () => Walk.outside(L, one(q.doors), true));
  const at = one([...things, ...doors, ...doors])();
  if (at) {
    S.pos = at;
    B.game.halls();
  }
}
const go = async (k, n) => {
  const e = { key: k, code: /^\w$/.test(k) ? 'Key' + k.toUpperCase() : k, preventDefault() {} };
  Walk.walkKey(e, true);
  await frame(n);
  Walk.walkKey(e, false);
};
let fights = 0,
  still = 0,
  same = 0,
  was = '',
  last = '';
for (let i = 0; i < STEPS; i++) {
  const S = B.S,
    st = where();
  seen[st] = (seen[st] || 0) + 1;
  const now = JSON.stringify([st, S?.pos, S?.gold, S?.talk, words().slice(0, 40)]);
  // Trying everything rarely opens a lock or ends a long talk. After a while it is done for the player, so that the rest of the game is seen too.
  same = st === was ? same + 1 : 0;
  was = st;
  if (process.env.TRACE && same && same % 70 === 0) console.log(st, '|', words().slice(0, 60).join(' | '));
  if (same && same % 70 === 0 && !inFight() && !B.busy) {
    await doIt('close all', async () => { for (let k = 0; k < 4 && (button('Done') || button('(Esc) Back')); k++) await key('Escape'); }); // prettier-ignore
    if (['talk', 'note', 'spells', 'found', 'lock'].includes(S?.stage)) {
      await doIt('settle', async () => {
        B.game.act(q => {
          settle(q, r);
          if (!q.depth) q.stage = 'town';
        });
        if (B.S.stage === 'walk') B.game.halls();
        await frame(3);
      });
    }
  }
  still = now === last ? still + 1 : 0;
  last = now;
  if (still > 60) {
    tell('nothing changes any more', `   on the screen: ${words().slice(0, 25).join(' | ')}\n`);
    await doIt('Escape', () => key('Escape'));
    still = 0;
  }
  if (B.busy) {
    await doIt('wait', rest);
    continue;
  }
  if (inFight() && ++fights % 45 === 0) {
    // Most fights are decided by the plain player of the tests, on a copy of the rules' side, so that the story goes on.
    for (const f of B.F.foes) f.hp = 1;
  }
  const hot = (D.ui.hot || []).filter(
      b => b.fn && !/Dev tools|^Keys$|Quit|Erase|Delete|full screen|Save to a file|From a file/i.test(label(b) + (b.tip || '')),
    ),
    n = r();
  if (inFight() && n < 0.45) {
    const F = B.F,
      to = r() < 0.7 && F.foes.length ? one(F.foes) : one(F.heroes),
      k = String(1 + Math.floor(r() * 9));
    await doIt('key ' + k, () => key(k));
    const [x, y] = B.spot(to.x, to.y, F.h?.[to.y]?.[to.x] || 0);
    await doIt(`click ${to.kind || to.id}`, () => click(x, y - 6));
    await doIt('rest', rest);
  } else if (r() < 0.35 && words().some(q => /\(Esc\) Back|^Settings$|^Done$|How to play|Talents and ability/.test(q)))
    await doIt('key Escape', () => key('Escape'));
  else if (inFight() && n < 0.6) await doIt('Space', async () => (await key(' '), await rest()));
  else if (S?.stage === 'walk' && !inFight() && n < 0.45)
    await doIt('near', async () => {
      for (let k = 0; k < 3 && (button('Done') || button('(Esc) Back')); k++) await key('Escape');
      near();
      await frame(3);
      await go('w', 14);
      await key('f');
      await frame(4);
    });
  else if (S?.stage === 'walk' && n < 0.6)
    await doIt('walk', async () => { const k = one(['w', 'a', 'd', 's', 'ArrowUp']); await go(k, 12); }); // prettier-ignore
  else if (n < 0.9 && hot.length) {
    const b = one(hot),
      s = label(b);
    await doIt(`"${s}"`, () => click(b.x + b.w / 2, b.y + b.h / 2));
  } else {
    const k = one([
      'Enter',
      'Escape',
      'f',
      'j',
      't',
      'c',
      'm',
      'Tab',
      ' ',
      'r',
      'p',
      'h',
      'g',
      'z',
      'l',
      '1',
      '2',
      'ArrowRight',
      'ArrowDown',
      'Delete',
    ]);
    await doIt('key ' + k, () => key(k));
  }
  if (!B.S || !B.S.party.some(m => m.hp > 0) || B.S.stage === 'lost') {
    await doIt('new game', () => playOn(game(seed * 100 + i, four, 150)));
  }
}
if (process.env.TRACE) console.log(did.join(' > '));
console.log(`seed ${seed}: ${bad} findings, seen ${Object.entries(seen).sort((a, b) => b[1] - a[1]).map(q => q.join(' ')).join(', ')}`); // prettier-ignore
process.exit(0);

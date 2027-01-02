// The fight on the screen, the pointer and keys, and the clock. The rules are in rules.js; this file only plays back what they report.
import { drawThrow, drawFirst, drawNerve, READ, FIRST } from './die.js';
import { has as carries } from './goods.js';
import { Fight, needOf, ABIL, about, basicOf, aboutBarrel, nameOf, rangeOf, shotsOf, handing, GW, GH } from './rules.js';
import * as Saga from './saga.js';
import * as Past from './past.js';
import * as Journey from './journey.js';
import { newSeed } from './chance.js';
import { PIXEL, backupName, holdOn, outcome, pack, save, unpack } from './keep.js';
import { rescue, rescued, closeRescue, watcher } from './rescue.js';
import { startFresh } from './fresh.js';
import { shelf, turn as turnShelf } from './shelf.js';
import { canFolder, flushFolder, folder, mirror, newerThan, readFolder, settled, wakeFolder } from './folder.js';
import { SAVES, SLOTS, chosen, keepChosen, keyOf, saveKey, slots } from './slots.js';
import { naming, newCreate } from './create.js';
import { newOpening, telling } from './opening.js';
import { drawSaga, sagaKey, unasked, unpacking } from './campaign.js';
import { thiefOf } from './thief.js';
import { zoomMap } from './map.js';
import { closeMap, enterWalk, mapShown, roomNow, walkKey, walkPointer, walkPos, walkStop } from './walk.js';
import {
  canvas,
  cv,
  g,
  W,
  H,
  clamp,
  CR,
  DIM,
  GOLD,
  RED,
  GREEN,
  OR,
  rect,
  dot,
  fine,
  touch,
  text,
  tw,
  mid,
  right,
  wrap,
  panel,
  sprite,
  tall,
  atRest,
  icon,
  flame,
  headOf,
  dress,
  palOf,
  shapeOf,
  ui,
  inBox,
  button,
  wideButton,
  big,
  wash,
  short,
  barAt,
  MOVE_AT,
  uses,
  withKey,
  written,
  menuButton,
} from './draw.js';
import { SHOT } from './art.js';
import { drawSmite, LANDS as STRIKES, GONE } from './smite.js';
import { BITE, BLASTS, CALLS, FOR_ALL, HUE, LANDS, clear as clearSpells, drawFlying, drawSpells, spell } from './spellfx.js';
import { MISS, SLIP, meant, whole, keep, inside, fitting, pinch, upon, follow } from './touch.js';
import { sheet, openSheet, openSpells, sheetKey } from './character.js';
import { inPlace, arrow, openPlace } from './town.js';
import { openGrowth, rising } from './growth.js';
import { journal, openJournal, journalKey } from './journal.js';
import { SFX, quell, wake } from './sound.js';
import { SILENCE, isSilent, themeOf } from './themes.js';
import { roomAt } from './dungeon.js';
import { soundOf } from './blows.js';
import { CRAFT, endOf, flightOf } from './cunning.js';
import { cap, translate } from './keys.js';
import { takeKey } from './keypage.js';
import { hear, never, readOut, tell, tellRing, waiting as wanted } from './voice.js';
import { blink, motion, pulse, tick } from './motion.js';
import * as Shop from './market.js';
import { drawRing, first, go as goRing, open as openAt, ring, ringed, step as stepRing } from './focus.js';
import { drawWho } from './whois.js';
import * as Bar from './bar.js';
import { badges, fits, wideOf } from './badges.js';
import { briefly, className, unheard } from './talk.js';
import { usual } from './weapons.js';
import { dangerOf } from './threat.js';
import { before, stepOf, undo } from './undo.js';
import { newLog, begins, wordsOf, write } from './log.js';
import { helping, learnt, graduate, lineIn, lineBox, acted, turnEnds, drawLine, helpOn } from './help.js';
import * as Practice from './practice.js';
import { suggest, planOf } from './advise.js';
import { drawHint } from './hint.js';
import { paused, pause, goOn as unpause, drawPause, pauseKey } from './pause.js';
import { tuneFor, updateMusic } from './music.js';
import { asleep, drawNight, nightfall, rise } from './night.js';
import { refresh as refreshDev, startDev } from './dev.js';
import { anyKey } from './belfry.js';
import { drawTitle, settings, tree, opt, keepOpt, filling, silence, drawSpeaker, SPEAKER, notThere, beside as across } from './screens.js';
import { crossing } from './crossing.js';
import { openOther } from './other.js';
import { VERSION_NOW } from './versions.js';
import * as Log from './playlog.js';
import { report as sendReport } from './report.js';
import { evenAt, fill, filledAlready, overlay } from './window.js';
import { spot, diamond } from './ground.js';
import { FINE } from './model.js';
import { large, zoomed } from './large.js';
import { paintRoom, roomKey } from './room.js';
import { AIM, NEED, status } from './goals.js';
import { drawStand } from './stands.js';
import { leaderOf } from './classes.js';
import { PACES } from './pace.js';

let room = null;
const hAt = (x, y) => {
  const X = clamp(Math.round(x), 0, GW - 1),
    Y = clamp(Math.round(y), 0, GH - 1);
  return F.h[Y][X];
};

// ---------- playback
let F = null,
  V = {},
  now = 0,
  /* how high the room is, above the tray */ VIEW = 227,
  busy = false,
  parts = [],
  floats = [],
  shots = [],
  shake = 0,
  banner = null,
  snap = null,
  /* the colours of whatever struck last */ bite = null,
  tweens = [],
  fast = 1;
/** The dice of attacks and saves that can still be read, and the two that wait to be read: who moves first, or whether the enemies lose their nerve. */
let thrown = [],
  opened = null;
/** Whose turn is being played back: the id of an enemy, null between two turns, or undefined while the party has its turn. */
let mover;
/** The game being played, or null. `title` is set while the title screen covers it. */
let S = null,
  making = false,
  title = true,
  sel = null,
  ab = null,
  hover = null,
  armed = '',
  preview = null;
const scene = () => !title && !making && S?.stage === 'fight' && !sheet.id && F;
/** Whether the fight hears the pointer and the keys. While something lies over it, it is only seen. */
const inFight = () => !paused() && scene();
/** The step that can be taken back, or null: see undo.js. `cursor` is the square that the arrow keys have chosen, and `log` what has happened. */
let back = null,
  cursor = null,
  log = newLog();
/** Since when a key or the pointer has been held, on a clock that never stands still. The enemies' turn is then played three times as fast, but not for a mere click. */
let clock = 0,
  heldAt = null;
const HOLD = 250,
  QUICK = 3,
  hurried = () => busy && heldAt !== null && clock - heldAt > HOLD;
const tween = (ms, f) => new Promise(ok => tweens.push({ t: 0, ms: ms / fast / PACES[opt.speed].x, f, ok })),
  wait = ms => tween(ms, () => {});
const heightOf = v => v.h ?? hAt(v.x, v.y),
  foot = v => {
    const [x, y] = spot(v.x, v.y, heightOf(v));
    return [x + (v.dx || 0), y + (v.dy || 0)];
  };
/** Since when something lies on a square, so that a web can be seen to spread. */
let laid = {};
function sync(s) {
  snap = s;
  for (const k in s.surf) if (laid[k]?.k !== s.surf[k].k) laid[k] = { k: s.surf[k].k, t: now };
  for (const k in laid) if (!s.surf[k]) delete laid[k];
  for (const u of s.units) {
    const v = (V[u.id] ||= { x: u.x, y: u.y, flip: false, fade: u.dead ? 0 : 1, born: now });
    v.u = u;
    if (!v.moving) {
      v.x = u.x;
      v.y = u.y;
    }
  }
  if (room?.key !== roomKey(s.props, s.surf)) room = paintRoom(F, s.props, s.surf);
}
/** The only one with a circle on the floor: whoever is chosen, or the enemy that moves. */
const current = () => (opened ? null : mover !== undefined ? mover : sel && !sel.down ? sel.id : null);
const face = (v, x, y) => {
  const d = x - v.x - (y - v.y);
  if (d) v.flip = v.u.side === 'hero' ? d < 0 : d > 0;
};
const say = (v, s, c) => {
  const same = floats.filter(f => f.v === v && now - f.t < 300).length;
  floats.push({ v, s: String(s), c, t: now + same * 230 });
};
const spray = (x, y, n, cols, o = {}) => {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28,
      p = Math.random() * (o.v || 40);
    parts.push({
      x,
      y,
      vx: Math.cos(a) * p,
      vy: Math.sin(a) * p * 0.6 - (o.up || 0),
      g: o.g ?? 90,
      life: (o.life || 0.5) * (0.5 + Math.random() * 0.6),
      t: 0,
      c: cols[Math.floor(Math.random() * cols.length)],
      s: Math.random() < 0.3 ? 2 : 1,
    });
  }
};
const HOT = ['#fff0a0', '#ffa62e', '#f0641e', '#8a2a1c'];
async function glide(v, path, ms, hop) {
  v.moving = 1;
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1],
      [bx, by] = path[i],
      ha = F.h[ay][ax],
      hb = F.h[by][bx];
    face(v, bx, by);
    if (hop) SFX.step();
    await tween(ms, k => {
      v.x = ax + (bx - ax) * k;
      v.y = ay + (by - ay) * k;
      v.h = ha + (hb - ha) * (hop ? k : k * k);
      v.dy = hop ? -Math.sin(k * 3.14) * 3 : 0;
    });
  }
  v.dy = 0;
  v.h = undefined;
  v.moving = 0;
}
/** The die of an attack, over whoever attacks. It begins to roll a moment before the blow and comes to rest as the blow lands, so that fights stay quick. */
async function cast(a, e) {
  if (!e.roll || !opt.rolls || !a) return;
  const q = { v: a, R: e.roll, left: 1, at: 0 };
  thrown = thrown.filter(o => o.v !== a);
  thrown.push(q);
  SFX.tumble(0.6, 0.31);
  tween(310, k => {
    q.left = k < 1 ? (1 - k) ** 2 : 0;
    if (k >= 1) {
      q.at = now;
    }
  });
  await wait(150);
}
const aim = () => {
  tell(status(F.goal, snap, 0, bossName(), F.kept)[0].replace(/^Still standing.*/, '') || AIM[F.goal]);
  banner = { s: F.goal === 'prior' ? `${bossName()} must fall` : AIM[F.goal], c: '#ffe9a0', t: now, ms: 1900 };
};
/** Somebody gathers strength for a spell. Whoever is struck by it is seen at the same moment, so it takes no time of its own. */
const charge = (a, k, holy) => {
  if (a && HUE[k]) spell('charge', ...foot(a), now, { c: HUE[k], holy });
};
/** Where a breath of the length `len` ends, as places on the floor from one edge of the fan to the other. A wall cuts it short. */
const fanLines = (a, e, [len, half]) => {
  const on = new Set(e.tiles.map(String)),
    { x, y } = a.u,
    to = Math.atan2(e.to[1] - y, e.to[0] - x),
    L = [];
  for (let i = -8; i <= 8; i++) {
    const w = to + (half * i) / 8;
    let end = null;
    for (let r = 0.5; r < len + 0.3; r += 0.1) {
      const X = x + Math.cos(w) * r,
        Y = y + Math.sin(w) * r,
        [p, q] = [Math.round(X), Math.round(Y)];
      if (on.has(p + ',' + q)) end = spot(X, Y, F.h[q][p]);
    }
    if (end) L.push(end);
  }
  return L;
};
const TRAIL = {
  dazzle: ['#ff6a5a', '#ffd84a', '#7ae08a', '#6ac8ff', '#c890ff'],
  acid: ['#c8f060', '#88cc34', '#3c7a1c'],
  venom: ['#d8b0ff', '#9a5cd0', '#4c2478'],
};
/** The hammers of light that are coming down, as { x, y, at }. */
let hammers = [];
const HOLY = ['#ffffff', '#fff4c0', '#ffd860', '#a87428'];
const COLD = ['#ffffff', '#d4f4ff', '#8ad0f8', '#4a94d8'];
/** Blows whose colours are remembered until the next one, for the sparks that fly off whoever is hurt. */
const BLOWS = ['shot', 'melee', 'zap', 'boom', 'cone', 'hail', 'pillar', 'flare', 'crash', 'turn'];
/** Whoever has just been struck up close. */
let landed;
/** Whether whoever is healed next is healed by a miracle. */
let wonder = false;
async function show(e) {
  const v = V[e.t],
    a = V[e.u],
    to =
      e.to &&
      (() => {
        const [x, y] = spot(...e.to, F.h[e.to[1]][e.to[0]]);
        return [x, y - (V[e.t] ? 12 : 2)];
      })();
  if (BLOWS.includes(e.e)) bite = BITE[e.kind || e.e] || null;
  const heard = e.e === 'dmg' && landed === e.t;
  landed = undefined;
  if (e.e !== 'heal' || e.u !== undefined) wonder = e.fx === 'miracle';
  switch (e.e) {
    case 'turn':
      sync(e.snap);
      mover = e.t;
      return;
    case 'move':
      await glide(a, e.path, a.u.side === 'foe' ? 95 : 105, true);
      sync(e.snap);
      return;
    case 'push':
      await glide(v, e.path, 80, false);
      sync(e.snap);
      return;
    case 'first':
      if (!opt.rolls || e.sure)
        banner = {
          s: e.sure
            ? e.first
              ? 'Surprise! The party moves first'
              : 'They heard the party! The enemies move first'
            : e.first
              ? 'The party moves first'
              : 'The enemies move first',
          c: e.first ? '#ffe9a0' : '#ff9a7a',
          t: now,
          ms: 1500,
        };
      else {
        banner = null;
        const q = (opened = { e, t: 0 });
        SFX.tumble(1, FIRST / 1000, 2);
        await tween(FIRST, k => {
          q.t = k * FIRST;
        });
        await new Promise(ok => {
          q.go = ok;
        });
        SFX.tick();
        opened = null;
        aim();
        return;
      }
      await wait(1100);
      aim();
      return;
    case 'nerve': {
      sync(e.snap);
      if (!opt.rolls) {
        banner = {
          s: e.run ? `${e.run} of them run${e.run > 1 ? '' : 's'} away` : 'They stand their ground',
          c: e.run ? '#ffe9a0' : '#ff9a7a',
          t: now,
          ms: 1700,
        };
        await wait(1300);
        return;
      }
      banner = null;
      const q = (opened = { e, t: 0, draw: drawNerve });
      SFX.tumble(1, FIRST / 1000, 2);
      await tween(FIRST, k => {
        q.t = k * FIRST;
      });
      await new Promise(ok => {
        q.go = ok;
      });
      SFX.tick();
      opened = null;
      return;
    }
    case 'gone': {
      SFX.step();
      const [x, y] = foot(v);
      say(v, 'Gone', '#c8c0d0');
      await tween(260, k => {
        v.fade = 1 - k;
      });
      spray(x, y - 2, 8, ['#8a7c90', '#5c5468'], { v: 18, life: 0.5 });
      sync(e.snap);
      v.fade = 0;
      return;
    }
    case 'saves': {
      // Everybody who has to save rolls at the same time.
      sync(e.snap);
      if (!opt.rolls) return;
      const L = e.L.map(({ t, n, need }) => ({ v: V[t], R: { n, need, save: 1, many: e.L.length > 2 }, left: 1, at: 0 }));
      thrown = [...thrown.filter(o => !L.some(q => q.v === o.v)), ...L];
      SFX.tumble(0.6, 0.42, Math.min(3, L.length));
      await tween(420, k => {
        for (const q of L) {
          q.left = k < 1 ? (1 - k) ** 2 : 0;
          if (k >= 1) q.at = now;
        }
      });
      await wait(e.L.length > 1 ? 420 : 260);
      return;
    }
    case 'melee': {
      face(a, ...e.to);
      await cast(a, e);
      const [x, y] = foot(a),
        k = Math.hypot(to[0] - x, to[1] - y) || 1,
        X = (to[0] - x) / k,
        Y = (to[1] + 12 - y) / k,
        swing = e.hit ? soundOf(e.with) : e.stopped ? 'stopped' : 'miss',
        lands = 160 / fast / PACES[opt.speed].x / 1000;
      if (e.sneak) SFX.craft('sneak', Math.max(1, CRAFT.sneak[3] / lands));
      else {
        if (swing) SFX.swing(swing, lands);
        if (e.hit && e.k > 1) SFX.swing('strong', lands);
      }
      await tween(90, q => {
        a.dx = -X * 3 * q;
        a.dy = -Y * 2 * q;
      });
      await tween(70, q => {
        a.dx = X * (13 * q - 3);
        a.dy = Y * (9 * q - 2);
      });
      if (!swing && !e.sneak) SFX.hit();
      // The harm that follows is the same blow, and is not heard again. Claws and teeth are heard with both, as they always were.
      else if (e.hit) landed = e.t;
      tween(130, q => {
        a.dx = X * 10 * (1 - q);
        a.dy = Y * 7 * (1 - q);
      });
      sync(e.snap);
      return;
    }
    case 'shot': {
      const flies = flightOf(e.kind, e.with),
        quick = fast * PACES[opt.speed].x;
      face(a, ...e.to);
      // A crossbow is drawn while the die rolls, and is only let go afterwards.
      const drawn = flies === 'bolt' && !e.next;
      if (drawn) SFX.craft('crank', quick);
      await cast(a, e);
      if (drawn) await wait(e.roll && opt.rolls ? 160 : 310);
      if (e.kind === 'smite') {
        // It does not fly from the caster but appears over the enemy. When it misses, it strikes the floor in front of them.
        const at = foot(a),
          X = to[0] - (e.hit ? 0 : 20),
          Y = to[1] + (e.hit ? -4 : 14);
        SFX.ward();
        charge(a, 'smite', true);
        spray(at[0], at[1] - 14, 14, HOLY, { v: 20, up: 30, life: 0.7, g: -10 });
        // It goes by the speed of the game, unlike the rest of what falls, so that the blow is heard when it is seen.
        const q = { x: X, y: Y, at: 0 };
        hammers.push(q);
        tween(GONE, k => {
          q.at = k * GONE;
          if (k >= 1) hammers.splice(hammers.indexOf(q), 1);
        });
        await wait(STRIKES);
        SFX.smite();
        shake = e.hit ? 9 : 5;
        spell('quake', X, Y + (e.hit ? 12 : 0), now, { r: e.hit ? 52 : 30 });
        spray(X, Y, e.hit ? 60 : 24, HOLY, { v: 95, up: 30, life: 0.8 });
        sync(e.snap);
        await wait(110);
        return;
      }
      const [x, y] = foot(a),
        s = { x, y: y - 14, kind: e.kind, from: [x, y - 14] },
        big = ['fireball', 'flask', 'web', 'grease', 'dust', 'slow', 'hold'].includes(e.kind),
        d = Math.hypot(to[0] - s.x, to[1] - s.y),
        miss = e.hit ? 0 : 9,
        [go, land] = CALLS[e.kind] || [];
      if (flies) SFX.craft(flies);
      else (SFX[go] || SFX.magic)(e.n);
      if (!e.leap && !e.n) charge(a, e.kind, ['command', 'hold', 'spirit'].includes(e.kind));
      shots.push(s);
      const x0 = s.x,
        y0 = s.y,
        arc = e.kind === 'missile' ? [30, -26, 14, -14, 40][e.n % 5] : big ? Math.min(60, d * 0.45) : 3;
      const T = tween(clamp(d * (big ? 4 : 2.6), 130, 560), k => {
        const px = s.x,
          py = s.y;
        s.x = x0 + (to[0] + miss - x0) * k;
        s.y = y0 + (to[1] - miss - y0) * k - Math.sin(k * 3.14) * arc;
        s.a = Math.atan2(s.y - py, s.x - px);
      }).then(() => {
        shots.splice(shots.indexOf(s), 1);
        if (flies) {
          SFX.craft(e.sneak ? 'sneak' : endOf(flies, e.hit));
          // As with a blow, the harm that follows is not heard again.
          if (e.hit) landed = e.t;
        }
        const L = LANDS[e.kind];
        if (!L || !e.hit) return;
        SFX[land]?.();
        spell(L.fx, to[0], to[1] + (L.feet ? (V[e.t] ? 12 : 2) : 0), now, { r: L.r });
      });
      if (e.quick) await wait(110);
      else await T;
      sync(e.snap);
      return;
    }
    case 'roll': {
      sync(e.snap);
      const L = e.path.map(([x, y]) => spot(x, y, F.h[y][x]));
      if (e.into) {
        const [x, y] = spot(...e.into, F.h[e.into[1]][e.into[0]]),
          [p, q] = L.at(-1);
        L.push([p + (x - p) * 0.6, q + (y - q) * 0.6]);
      }
      const at = [...e.path, ...(e.into ? [e.into] : [])],
        s = { kind: 'barrel', x: L[0][0], y: L[0][1], turn: 0, sort: 0 };
      shots.push(s);
      for (let i = 1; i < L.length; i++) {
        SFX.roll();
        await tween(85, k => {
          s.x = L[i - 1][0] + (L[i][0] - L[i - 1][0]) * k;
          s.y = L[i - 1][1] + (L[i][1] - L[i - 1][1]) * k;
          s.turn = i + k;
          s.sort = at[i - 1][0] + at[i - 1][1] + (at[i][0] + at[i][1] - at[i - 1][0] - at[i - 1][1]) * k;
        });
      }
      shots.splice(shots.indexOf(s), 1);
      return;
    }
    case 'crash': {
      const [x, y] = spot(e.x, e.y, F.h[e.y][e.x]);
      SFX.crash();
      shake = 5;
      spray(x, y - 5, 34, ['#8a5a34', '#a87444', '#5c3a28', '#c83a2a'], { v: 70, up: 35, life: 0.8 });
      spray(x, y - 3, 26, ['#6f7a34', '#3a3f22', '#d8e070'], { v: 60, up: 12, life: 0.7 });
      sync(e.snap);
      await wait(140);
      return;
    }
    case 'zap': {
      SFX.thunder();
      shake = 6;
      const L = e.tiles.map(([x, y]) => {
          const [i, j] = spot(x, y, F.h[y][x]);
          return [i, j - 10];
        }),
        [x, y] = foot(a);
      face(a, ...e.tiles[0]);
      charge(a, 'bolt');
      spell('zap', x, y, now, { L: [[x, y - 14], ...L] });
      for (const [i, j] of L) spell('static', i, j + 10, now, { late: 90 });
      await wait(260);
      sync(e.snap);
      return;
    }
    case 'boom': {
      (SFX[e.hear] || (e.holy ? SFX.radiance : e.cold ? SFX.boom : SFX.burst))();
      const [x, y] = spot(e.x, e.y, F.h[e.y][e.x]);
      if (e.holy) {
        charge(a, 'light', true);
        // Its sound gathers for half a second before the light strikes.
        await wait(480);
      }
      shake = 9;
      spell('blast', x, y, now, {
        C: BLASTS[e.holy ? 'holy' : e.cold ? 'cold' : 'fire'],
        r: e.rad * 24,
        holy: e.holy,
        big: 1,
        smoke: e.cold ? '#3a2a58' : '#4a3a40',
      });
      await wait(150);
      sync(e.snap);
      await wait(140);
      return;
    }
    case 'cone': {
      face(a, ...e.to);
      (e.cold ? SFX.gale : SFX.roar)();
      charge(a, e.cold ? 'cone' : 'hands');
      const T = e.tiles.map(([i, j]) => [...spot(i, j, F.h[j][i]), Math.hypot(i - a.u.x, j - a.u.y)]),
        L = fanLines(a, e, ABIL[e.cold ? 'cone' : 'hands'].cone);
      shake = 4;
      spell(e.cold ? 'gale' : 'breath', ...foot(a), now, { T, L: L.length ? L : T });
      await wait(60 * Math.ceil(Math.max(...T.map(q => q[2]))));
      await wait(110);
      sync(e.snap);
      await wait(120);
      return;
    }
    case 'hail': {
      SFX.hail();
      charge(a, 'ice');
      shake = 5;
      spell('storm', ...spot(e.x, e.y, F.h[e.y][e.x]), now, { r: e.rad * 23 });
      const S = e.tiles.map(([x, y]) => [Math.random(), ...spot(x, y, F.h[y][x])]).sort((p, q) => p[0] - q[0]),
        n = Math.max(20, S.length);
      for (let i = 0; i < n; i++) {
        const [, p, q] = S[i % S.length],
          x = p + Math.random() * 14 - 7,
          y = q + Math.random() * 6 - 3,
          r = [9, 5, 7, 4][i % 4],
          late = 90 + (i * 560) / n;
        spell('hail', x, y, now, { late, r });
        spell('splinter', x, y, now, { late: late + 230, r });
        spell('rubble', x, y, now, { late: late + 230, r, ms: 1180 - late });
      }
      await wait(750);
      sync(e.snap);
      await wait(80);
      return;
    }
    case 'pillar': {
      SFX.pillar();
      shake = 8;
      const [x, y] = spot(e.x, e.y, F.h[e.y][e.x]);
      charge(a, 'flames', true);
      spell('pillar', x, y, now);
      await wait(170);
      sync(e.snap);
      await wait(330);
      return;
    }
    case 'flare':
      SFX.fire();
      for (const [x, y] of e.tiles) {
        const [i, j] = spot(x, y, F.h[y][x]);
        spell('lick', i, j, now);
        spray(i, j, 9, HOT, { v: 30, up: 40, life: 0.7, g: 0 });
      }
      sync(e.snap);
      await wait(230);
      return;
    case 'dmg': {
      sync(e.snap);
      v.flash = now;
      const [x, y] = foot(v);
      if (e.kind === 'venom') {
        if (!heard) SFX.steam();
      } else if (e.kind === 'acid') {
        // The arrow itself has just hissed.
        if (bite !== BITE.acid) SFX.steam();
      } else if (e.kind !== 'fire' && !heard) SFX.hit();
      spray(
        x,
        y - 12,
        e.kind === 'crit' ? 22 : 10,
        bite && e.kind !== 'acid'
          ? bite
          : e.kind === 'fire'
            ? HOT
            : e.kind === 'cold'
              ? COLD
              : TRAIL[e.kind] && ['acid', 'venom'].includes(e.kind)
                ? TRAIL[e.kind]
                : v.u.kind === 'sworn' || v.u.side === 'hero'
                  ? ['#c83a3a', '#7a1f2c']
                  : ['#ece2c4', '#a89a7c'],
        { v: 55, up: 20 },
      );
      say(v, e.kind === 'crit' ? e.n + '!' : e.n, v.u.side === 'hero' ? '#ff7a6a' : e.kind === 'crit' ? GOLD : '#ffffff');
      shake = Math.max(shake, e.n > 9 ? 4 : 2);
      await wait(170);
      return;
    }
    case 'die':
      SFX.die();
      sync(e.snap);
      if (v.u.dead) {
        const [x, y] = foot(v);
        tween(330, k => {
          v.fade = 1 - k;
        });
        spray(x, y - 6, 24, ['#ece2c4', '#a89a7c', '#6c6470'], { v: 40, up: 25, life: 0.8 });
      }
      await wait(260);
      return;
    case 'heal':
      // One prayer can heal many, and is heard once: with the first of them, or when it was said.
      if (e.hear !== 'none' && (!e.fx || e.u !== undefined)) (SFX[e.hear || e.fx] || SFX.heal)();
      sync(e.snap);
      if (e.fx && a && a !== v) spell('charge', ...foot(a), now, { c: e.fx === 'lay' ? '#ffb850' : '#8af08a', holy: 1 });
      spell(wonder ? 'plume' : e.fx || 'soothe', ...foot(v), now, { from: a && a !== v && foot(a) });
      say(v, '+' + e.n, GREEN);
      await wait(300);
      return;
    case 'hear':
      SFX[e.s]();
      await wait(480);
      return;
    case 'txt':
      SFX[e.hear]?.();
      sync(e.snap);
      say(v, e.s, e.c === 'good' ? '#ffe9a0' : e.c === 'bad' ? '#ff9a7a' : '#c8c0d0');
      await wait(200);
      return;
    case 'aura': {
      if (e.s || !e.fx) (SFX[e.hear || e.s] || SFX.magic)();
      sync(e.snap);
      const [x, y] = foot(v);
      if (!e.fx) {
        if (e.s) spray(x, y - 10, 24, ['#' + e.c, '#ffffff'], { v: 26, up: 26, g: -8, life: 0.9 });
        spell('ring', x, y, now, { c: '#' + e.c, r: e.wide ? 90 : 26 });
      } else if (FOR_ALL[e.fx]) {
        const P = FOR_ALL[e.fx],
          of = side => Object.values(V).filter(q => q.u.side === side && !q.u.dead),
          o = { r: 110, tall: tall(shapeOf(v.u)) };
        let at = [x, y];
        if (e.fx === 'prayer') {
          // The window lies under the middle of the party, and is as wide as they stand apart.
          const L = of('hero').map(foot),
            [X, Y] = [0, 1].map(i => L.reduce((n, q) => n + q[i], 0) / L.length),
            r = Math.max(...L.map(q => Math.hypot(q[0] - X, (q[1] - Y) * 2))) + 22;
          at = [X, Y];
          o.r = Math.round(clamp(r, 48, 96) / 4) * 4;
        }
        spell(P.from, ...at, now, o);
        // It reaches one after the other.
        const reaches = (k, side) => {
          for (const [i, q] of of(side).entries())
            spell(k, ...foot(q), now, { late: 90 + i * 80, tall: q.u.down ? 14 : tall(shapeOf(q.u)) });
        };
        // An undead copy says its prayers for its own side.
        const [ours, against] = v.u.side === 'foe' ? ['foe', 'hero'] : ['hero', 'foe'];
        if (P.on) reaches(P.on, ours);
        if (P.foes) reaches(P.foes, against);
      } else {
        if (a && a !== v) spell('charge', ...foot(a), now, { c: '#' + e.c, holy: ['protect', 'aid'].includes(e.fx) });
        if (e.fx === 'mirror') v.split = now;
        if (e.fx === 'haste') v.sped = now;
        spell(e.fx, x, y, now, { flip: v.flip });
      }
      // The shield locks into place before the next in the party is called.
      await wait(e.hear === 'defend' ? 800 : 330);
      return;
    }
    case 'rise': {
      if (e.late) SFX.door();
      else SFX.die();
      sync(e.snap);
      const q = V[e.t];
      q.fade = 0;
      const [x, y] = foot(q);
      if (!e.late) spray(x, y, 26, ['#a060f0', '#ece2c4'], { v: 30, up: 40, life: 0.8 });
      await tween(420, k => {
        q.fade = k;
      });
      return;
    }
    case 'toll':
      SFX.toll();
      shake = 6;
      banner = { s: 'The bell tolls. Something rises.', c: '#d8b0ff', t: now, ms: 1500 };
      {
        const [x, y] = spot(F.bell.x, F.bell.y, 16);
        spell('ring', x, y - 10, now, { c: '#a060f0', r: 150 });
      }
      await wait(700);
      return;
    case 'seal': {
      const [x, y] = spot(F.bell.x, F.bell.y, 16);
      face(a, F.bell.x, F.bell.y);
      SFX.hit();
      SFX.bell();
      shake = 7;
      spray(x, y - 10, 40, ['#f0d8ff', '#a060f0', '#f0c050'], { v: 80, up: 20, life: 0.8 });
      sync(e.snap);
      banner = { s: e.snap.seal ? `The seal cracks: ${e.snap.seal} left` : 'The seal breaks!', c: '#f0d8ff', t: now, ms: 1200 };
      await wait(550);
      return;
    }
    case 'doom':
      SFX.bell();
      sync(e.snap);
      await wait(200);
      return;
    case 'rouse':
      SFX.toll();
      shake = 7;
      sync(e.snap);
      banner = { s: e.s, c: '#ff9a7a', t: now, ms: 2200 };
      {
        const [x, y] = foot(v);
        spell('ring', x, y, now, { c: '#ff6a3c', r: 90 });
      }
      await wait(900);
      return;
    case 'vanish': {
      SFX.blink();
      const [x, y] = spot(...e.from, F.h[e.from[1]][e.from[0]]);
      spray(x, y - 12, 40, ['#d8f4ff', '#8ae8ff', '#5c98b8'], { v: 45, up: 25, life: 0.8 });
      await wait(260);
      sync(e.snap);
      v.x = e.to[0];
      v.y = e.to[1];
      const [i, j] = foot(v);
      spray(i, j - 12, 40, ['#d8f4ff', '#8ae8ff', '#5c98b8'], { v: 45, up: 25, life: 0.8 });
      await wait(260);
      return;
    }
    case 'rest':
      SFX.die();
      sync(e.snap);
      for (const id of e.L) {
        const q = V[id];
        if (!q) continue;
        const [x, y] = foot(q);
        tween(420, k => {
          q.fade = 1 - k;
        });
        spray(x, y - 6, 20, ['#ece2c4', '#a89a7c', '#6c6470'], { v: 30, up: 20, life: 0.9 });
        if (e.gone.includes(id)) say(q, 'Flees!', '#c8c0d0');
        else if (e.L.length < 4) say(q, 'Falls to dust', '#c8c0d0');
      }
      await wait(460);
      return;
    case 'wick': {
      const [x, y] = spot(e.x, e.y, 16);
      if (a) face(a, e.x, e.y);
      SFX.fire();
      spray(x, y - 21, 22, HOT, { v: 30, up: 25, life: 0.7 });
      sync(e.snap);
      banner = { s: e.snap.seal ? `${e.snap.seal} more to light` : 'All three candles burn!', c: '#ffe9a0', t: now, ms: 1100 };
      await wait(420);
      return;
    }
    case 'snuff': {
      const [x, y] = spot(e.x, e.y, 16);
      face(a, e.x, e.y);
      SFX.cold();
      spray(x, y - 21, 14, ['#a89aa8', '#6c6470'], { v: 18, up: 25, g: -8, life: 1 });
      sync(e.snap);
      banner = { s: `${F.unit(e.u).name} blows out a candle`, c: '#ff9a7a', t: now, ms: 1200 };
      await wait(420);
      return;
    }
    case 'sand':
      SFX.glass();
      sync(e.snap);
      banner = { s: e.snap.seal ? `The sand runs: ${e.snap.seal} left` : 'The sand has run out!', c: '#ffe9a0', t: now, ms: 1100 };
      await wait(420);
      return;
    case 'won':
      SFX.won();
      sync(e.snap);
      await wait(1100);
      return;
    case 'banner':
      tell(e.s);
      sync(e.snap);
      banner = { s: e.s, c: e.c === 'bad' ? '#ff9a7a' : '#ffe9a0', t: now, ms: 1000 };
      await wait(420);
      return;
    default:
      sync(e.snap);
  }
}
/** Saved before it is shown: closing the game while the enemies move must not undo the turn. */
const keepFight = () => {
  S.fight = F.toJSON();
  store();
};
function settle(gave = 0) {
  Log.note('over', { s: gave ? 'given up' : F.over || 'lost', rounds: F.round });
  tell(F.over === 'won' ? 'The fight is won.' : 'The fight is lost.');
  if (S.drill) {
    if (F.over !== 'won') SFX.lost();
    Practice.ends(S, F);
  } else if (F.over === 'won') {
    Saga.won(S, F);
    if (!visit) graduate(S);
  } else {
    SFX.lost();
    Saga.lose(S, F);
    S.gaveUp = gave;
  }
  outfit();
  hover = null;
  store();
}
let turnOf = 1;
const waiting = () => F.waiting,
  done = h => h.acted || h.passed;
/** The next of these in the order of the cards, going round. */
const after = (u, L, d = 1) => {
  const A = F.heroes,
    i = A.indexOf(u);
  for (let n = 1; n <= A.length; n++) {
    const h = A[(i + d * n + A.length * 2) % A.length];
    if (L.includes(h)) return h;
  }
  return null;
};
/** What Tab does: picks whoever still has something to do first. */
const turnTo = d => {
  if (busy || !F.up.length) return;
  const L = waiting().filter(h => h !== sel),
    h = after(sel, L.length ? L : F.up, d);
  if (h) pickHero(h);
};
/** What the arrows do, on the screen and on the keyboard: the one beside whoever has the turn, as the portraits stand, also if that one has had a turn. */
const beside = d => {
  if (busy) return;
  const h = after(sel, F.up, d);
  if (!h || h === sel) SFX.no();
  else pickHero(h);
};
/** F1 to F4 stand for the portraits. With a healing prayer or the like in hand they choose whom it is meant for, as a click there does. */
function pickByKey(i) {
  const h = F.heroes[i];
  if (busy || F.over || !h) return;
  byKeys = true;
  if (forParty()) {
    cursor = [h.x, h.y];
    SFX.tick();
    return;
  }
  if (h.down) {
    SFX.no();
    say(V[h.id], 'Down', '#c8c0d0');
    return;
  }
  cursor = null;
  pickHero(h);
}
/** An event that could not be shown. The rules have already dealt with it, so the picture jumps to what it led to. */
function skip(e, why) {
  console.error(why);
  opened = null;
  thrown = [];
  for (const v of Object.values(V)) {
    v.moving = 0;
    v.dx = v.dy = 0;
    v.h = undefined;
  }
  try {
    sync(e.snap || F.snap());
  } catch (q) {
    console.error(q);
  }
}
/** Tells a screen reader what the record of the fight says. The last sentence waits, as something may still be added to it. */
function report(all = false) {
  for (const q of all ? log.L : log.L.slice(0, -1))
    if (!q.heard) {
      q.heard = 1;
      const s = wordsOf(q, F);
      Log.note('fight', { r: q.r, s });
      tell(s);
    }
}
/** Whether somebody has used their action. Hit and Run is the exception, as its point is to move afterwards. */
const spent = u => u.acted && !(F.knows(u, 'fleet') && u.left >= 1 && !u.stuck);
/** `u` is whoever was given the order, if they could still act before it. */
async function play(u) {
  keepFight();
  busy = true;
  preview = null;
  let bad = false;
  // Whatever happens here, the fight must be given back to the player at the end.
  try {
    for (let L = F.take(); L.length; L = F.take())
      for (const e of L)
        try {
          write(log, F, e);
          report();
          await show(e);
        } catch (q) {
          bad = true;
          skip(e, q);
        }
  } finally {
    report(true);
    busy = false;
    mover = undefined;
    ab = null;
    armed = '';
  }
  if (bad) skip({}, 'The fight goes on from what the rules say.');
  if (F.over) {
    settle();
    return;
  }
  // "End turn" makes this sound itself, before the enemies move, and uses no action.
  if (u && spent(u)) SFX.next();
  // Whoever has acted hands over to the next in line.
  if (F.round !== turnOf) {
    turnOf = F.round;
    sel = null;
  }
  const W = waiting();
  if (!sel || sel.down || sel.passed || spent(sel)) sel = after(sel, W) || (sel && !sel.down ? sel : F.up[0]);
  // Whoever could still hide has something left to do, because that takes no action.
  const lurks = h => h.bar.includes('hide') && !h.hidden && !F.blocked(h, 'hide');
  if (!opt.hold && !W.length && F.up.every(h => h.passed || h.held || ((h.left < 1 || h.stuck) && !lurks(h)))) endTurn();
}
const order = f => {
  if (busy || F.over) return;
  back = null;
  cursor = null;
  const u = sel && !spent(sel) ? sel : null;
  if (f() !== false) return play(u);
  SFX.no();
};
// ---------- the game, and keeping it
/** Which of the three games this window plays. Another window may play another one. */
let slot = chosen();
const KEYS = { saga: keyOf(slot), book: 'ninthbell.pixel.book' };
/** What lay in the browser when this window last read or wrote it. Anything else there was put there by another window. */
let stored = null,
  /** The game as it was read, which an older save is not word for word. */
  asRead = null;
/** The real game while the dev tools show a copy of it: { S, title }, or null. As long as there is one, nothing is saved, neither the game nor the book. */
let visit = null,
  /** Which of the three games the character that is being made will get. */
  into = null;
/** `elsewhere`: the game went on in another window, so this one must not save over it. `trouble`: why the game is not safe, in words, or ''. */
let elsewhere = false,
  trouble = '',
  since = -1e9,
  warned = false;
const MENDED = 'The saved game was damaged and has been repaired.',
  SHUT = 'The saved game could not be opened. "Backup" in the settings can copy it to a file.',
  UNSAVED = 'This browser does not save the game. "Backup" in the settings can.';
export function store() {
  if (elsewhere) return false;
  if (visit) return true;
  try {
    // A window that was asleep hears of nothing, so this looks as well. Nothing at all is no other game: the data of the browser was cleared, and this window has the only copy.
    const there = localStorage.getItem(KEYS.saga);
    if (there !== null && there !== stored) {
      elsewhere = true;
      return false;
    }
    if (S) {
      // The time is that of the last change, so that it can be compared with a save from another computer.
      let t = JSON.stringify(S);
      if (t !== stored && t !== asRead) {
        S.when = Date.now();
        t = JSON.stringify(S);
      }
      localStorage.setItem(KEYS.saga, t);
      stored = t;
      alsoThere('auto', t);
    } else {
      localStorage.removeItem(KEYS.saga);
      stored = null;
    }
    if (trouble === UNSAVED) trouble = '';
    return true;
  } catch {
    /* storage is switched off, or full */ if (trouble !== UNSAVED) since = now;
    trouble = UNSAVED;
    return false;
  }
}
/** The same save as a file in the save folder, if there is one. `t` is the text of it. */
function alsoThere(part, t) {
  if (folder.how === 'off') return;
  const m = leaderOf(S.party);
  mirror({
    kind: PIXEL,
    seed: S.seed,
    part: String(part),
    name: m.name,
    level: m.level,
    place: (S.depth && S.levels[S.depth]?.name) || 'Vessen',
    when: S.when,
    saves: { saga: t },
  });
}
/** Reads the saved game. One that cannot be read, such as one from a later version, is put aside before the next save would take its place, and tried again every time. */
function recall() {
  const aside = KEYS.saga + '.aside',
    t = localStorage.getItem(KEYS.saga),
    q = Saga.load(t);
  stored = t;
  if (q) {
    if ([MENDED, SHUT].includes(trouble)) trouble = '';
    if (Saga.repaired()) {
      trouble = MENDED;
      since = now;
      try {
        localStorage.setItem(KEYS.saga + '.broken', t);
      } catch {
        /* full: the repaired one is all there is */
      }
    }
    return q;
  }
  if (t) {
    try {
      localStorage.setItem(aside, t);
      trouble = 'The saved game could not be read. A copy of it is kept.';
    } catch {
      trouble = 'The saved game could not be read.';
    }
    return null;
  }
  const a = localStorage.getItem(aside),
    o = a && Saga.load(a);
  if (!o) return null;
  localStorage.setItem(KEYS.saga, a);
  stored = a;
  localStorage.removeItem(aside);
  return o;
}
/** The game that a new one took the place of, if it was not over. One is kept, and "Load game" shows it as "Earlier autosave". */
const beforeKey = () => KEYS.saga + '.before';
const setBy = () => {
  try {
    return Saga.load(localStorage.getItem(beforeKey()));
  } catch {
    return null;
  }
};
/** Whether something of a game would be lost with it. */
const worthKeeping = q => q && q.stage !== 'done' && !(q.grim && q.stage === 'lost');
/** Returns whether nothing is lost now if another one takes its place. */
function setAside() {
  if (!worthKeeping(S)) return true;
  try {
    localStorage.setItem(beforeKey(), JSON.stringify(S));
    return true;
  } catch {
    return false; /* private window, or full */
  }
}
/** The text of a save, or null. */
const rawOf = (n, k) => {
  try {
    return localStorage.getItem(saveKey(n, k));
  } catch {
    return null;
  }
};
const savedAt = (n, k) => {
  const t = rawOf(n, k),
    q = t ? Saga.load(t) : null;
  return { k, S: q, bad: !!t && !q };
};
const vacant = n => ['auto', 'before', ...SAVES].every(k => !rawOf(n, k)) && !(n === slot && S);
/** Goes over to another of the three games. Returns false if the one here cannot be saved: it must not be left, because this window has the only copy. */
function goOver(n) {
  if (n === slot) return true;
  if (S && !store()) return false;
  slot = n;
  KEYS.saga = keyOf(n);
  keepChosen(n);
  S = null;
  F = null;
  trouble = '';
  otherGame();
  readSaves();
  return true;
}
/** If the game chosen now is gone, "Continue" goes on with another one that is there. */
function pickAnother() {
  if (S || trouble) return;
  const n = SLOTS.find(n => n !== slot && worthKeeping(savedAt(n, 'auto').S));
  if (n) goOver(n);
}
function dropSaves(n) {
  for (const k of SAVES) localStorage.removeItem(saveKey(n, k));
}
const STAYS = 'The game chosen now could not be saved, so it stays. "Backup" copies it to a file.',
  FULL = 'The browser has no room left. "Backup" in the settings copies the game to a file.';
function readSaves() {
  try {
    S = recall();
    outfit();
    asRead = S && JSON.stringify(S);
  } catch (e) {
    console.error(e);
    trouble ||= UNSAVED;
  }
}
/** Every game that came to an end: see past.js. It is read again before each change, because the game may be open in a second window as well. */
let book = [];
const readBook = () => {
  try {
    book = Past.load(localStorage.getItem(KEYS.book));
  } catch {
    /* a private window has none */
  }
  return book;
};
function inBook(f) {
  const out = f(readBook());
  if (visit) return out;
  try {
    localStorage.setItem(KEYS.book, Past.save(book));
  } catch {
    /* private window, or full */
  }
  return out;
}
/** Everybody's looks follow from what they carry. */
function outfit() {
  for (const m of [...(S?.party || []), ...(S?.recruits || [])]) dress(m);
}
function open(f, words) {
  F = f;
  back = cursor = null;
  log = newLog();
  mover = undefined;
  V = {};
  room = null;
  parts = [];
  floats = [];
  clearSpells();
  hammers = [];
  laid = {};
  shots = [];
  thrown = [];
  opened = null;
  snap = null;
  sync(F.events[0]?.snap || F.snap());
  for (const v of Object.values(V)) {
    const t = v.u.side === 'hero' ? F.bell : F.heroes[0];
    face(v, t.x, t.y);
  }
  turnOf = F.round;
  sel = waiting()[0] || F.up[0];
  ab = null;
  hover = null;
  busy = false;
  banner = { s: words, c: '#ffe9a0', t: now, ms: 1900 };
}
const act = f => {
  const ok = f(S);
  if (ok === false) {
    SFX.no();
    return false;
  }
  if (S?.stage === 'town') {
    dealt = now;
    dealtAt = { ...ui.ptr, t: performance.now() };
  }
  outfit();
  store();
  if (S?.past?.grave?.had && Past.cross(readBook(), S)) inBook(L => Past.cross(L, S));
  return true;
};
/** When something was last bought, sold or hired. The button for it may have turned into the one that undoes it, so a second click in the same place straight after the first does not count. */
let dealt = -1e9,
  dealtAt = { x: -99, y: -99, t: 0 },
  hush = -1e9;
/** The real game takes the place of the copy again. */
function homeAgain() {
  if (!visit) return;
  S = visit.S;
  visit = null;
}
/** Another saved game takes the place of this one. Where somebody stood in the town, and what had been said, belongs to the one before. */
function otherGame() {
  openPlace();
  unasked();
  unheard();
}
/** Closes every page that lies over a game, and the fight. */
function clearAway() {
  walkStop();
  F = null;
  back = cursor = null;
  unpause();
  for (let i = 0; i < 4; i++) settings(false);
  tree(false);
  journal.open = false;
  sheet.id = null;
}
/** Everything the other screens can ask for. */
/** One page takes the place of another, so that closing it leads back to where the party was, and not to the page before. */
function aside() {
  sheet.id = null;
  journal.open = false;
  if (tree.open) tree(false);
}
const game = {
  get S() {
    return S;
  },
  get title() {
    return title;
  },
  get making() {
    return making;
  },
  get book() {
    return book;
  },
  act,
  /** Writes the game down when it is over, and returns what is written there. */
  record: end => inBook(L => Past.write(L, S, end)),
  /** Changes what the hero leaves behind. */
  leaveBehind: k =>
    inBook(L => {
      const e = L.find(q => q.id === S.seed);
      if (e) e.keep = k;
    }),
  get trouble() {
    return trouble;
  },
  /** The saved games as the text of a file. It is made from the game itself, so it works where the browser saves nothing. */
  toFile: () =>
    pack(PIXEL, {
      ...(game.real && { saga: JSON.stringify(game.real) }),
      book: Past.save(readBook()),
    }),
  /** What is in such a text: { S, book }, or { why } if it is of no use. */
  fromFile(text) {
    const P = unpack(Journey.PARTY, text).saves;
    if (P) {
      const guest = Journey.read(P.party);
      return guest ? { guest } : { why: 'The party in this file cannot be read.' };
    }
    const { saves: q, why } = unpack(PIXEL, text);
    if (why) return { why };
    const L = { S: q.saga ? Saga.load(q.saga) : null, book: Past.load(q.book ?? null) };
    return L.S || L.book.length ? L : { why: 'The saved game in this file cannot be read.' };
  },
  // ---------- the way to the 3D version and back: see crossing.js and journey.js
  get across() {
    return across();
  },
  /** Why the party cannot leave now, or ''. */
  stuck: () => (visit ? 'Not during a visit of the dev tools.' : busy ? 'Not while somebody moves.' : Journey.mayLeave(S)),
  /** The party as the text of a file, for another browser or another device. */
  partyFile() {
    const r = Journey.depart(S);
    store();
    return pack(Journey.PARTY, { party: JSON.stringify(r) });
  },
  // ---------- the three games and their saves: see slots.js
  /** Everything that is saved: { n, L } for each game, with { k, S, bad } for each of its saves. */
  saves: () =>
    SLOTS.map(n => ({
      n,
      L: ['auto', ...SAVES, 'before'].map(k => (k === 'auto' && n === slot && S ? { k, S } : savedAt(n, k))),
    })),
  /** The game that a new one gets: the first empty one, or null if the player has to choose. */
  fresh() {
    const n = vacant(slot) ? slot : SLOTS.find(vacant);
    return !n || (n !== slot && S && !store()) ? null : n;
  },
  /** Why the game chosen now cannot be left for another, or ''. */
  mayLeave: n => (n === slot || !S || store() ? '' : STAYS),
  /** Why the player cannot save now, or ''. */
  unsavable: () =>
    visit
      ? 'Not during a visit of the dev tools.'
      : busy
        ? 'Not while somebody moves.'
        : !S || making
          ? 'There is no game to save.'
          : S.grim
            ? 'In this game a lost fight is the end, so there is only the autosave.'
            : ['lost', 'done'].includes(S.stage)
              ? 'There is nothing to save here.'
              : '',
  /** Makes one of the saves of the game that is played now. Returns why that cannot be done, or ''. */
  saveTo(k) {
    const why = this.unsavable();
    if (why) return why;
    if (!store()) return elsewhere ? 'The game is open in another window.' : UNSAVED;
    try {
      const t = JSON.stringify(S);
      localStorage.setItem(saveKey(slot, k), t);
      alsoThere(k, t);
      return '';
    } catch {
      return FULL;
    }
  },
  /** Goes on from a save, on the title. The autosave that it takes the place of is kept as the earlier one. A save of a different game goes to that game, or to an empty place, so that both go on side by side. Returns why it cannot be done, or ''. */
  loadFrom(n, k) {
    if (busy || !title || visit) return 'Not now.';
    if (k === 'auto') return !goOver(n) ? STAYS : S ? '' : 'This save cannot be read.';
    const q = savedAt(n, k).S;
    if (!q) return 'This save cannot be read.';
    const at = this.placeFor(q, n);
    if (k === 'before' && at === n) return !goOver(n) ? STAYS : this.bringBack() ? '' : FULL;
    const no = this.takeIn(q, at);
    if (!no && k === 'before') localStorage.removeItem(saveKey(n, k));
    return no;
  },
  /** Which of the three a game belongs to: where it is played already, or `n` if that has no other game, or an empty one. */
  placeFor(q, n = slot) {
    const L = this.slots(),
      here = L.find(g => g.n === n);
    if (here.S?.seed === q.seed) return n;
    return L.find(g => g.S?.seed === q.seed)?.n || (!here.S && !here.bad && n) || SLOTS.find(vacant) || n;
  },
  /** Puts a game in the place of the autosave of `n`. */
  takeIn(q, n) {
    if (!goOver(n)) return STAYS;
    if (!setAside()) return FULL;
    const was = S;
    S = q;
    F = null;
    outfit();
    if (!store()) {
      S = was;
      outfit();
      return UNSAVED;
    }
    otherGame();
    return '';
  },
  // ---------- the save folder: see folder.js
  get folder() {
    return folder;
  },
  /** The saves of this version that lie in it. */
  get folderFiles() {
    return folder.files.filter(q => q.kind === PIXEL);
  },
  /** The game chosen now as it went on somewhere else, if it did. */
  get newer() {
    return (S && !visit && newerThan(PIXEL, S.seed, S.when || 0)) || null;
  },
  /** The game here stays, and nobody is asked about that file again. */
  keepMine: q => settled(q),
  /** Goes on from a save in the folder, on the title. Returns why it cannot be done, or ''. */
  loadFile(f) {
    if (busy || !title || visit) return 'Not now.';
    const q = this.fromFile(f.text).S;
    if (!q) return 'This save cannot be read.';
    const no = this.takeIn(q, this.placeFor(q));
    if (!no) settled(f);
    return no;
  },
  /** Why a game cannot be deleted now, or ''. One that went on in another window is not taken away from it. */
  mayErase: n =>
    visit ? 'Not during a visit of the dev tools.' : n === slot && !store() && elsewhere ? 'The game is open in another window.' : '',
  /** Deletes a game with all of its saves. */
  eraseGame(n) {
    if (n === slot) this.erase();
    else for (const k of ['auto', 'before', ...SAVES]) localStorage.removeItem(saveKey(n, k));
  },
  /** Sends the party over and goes after it. Returns why that cannot be done, or ''. */
  cross() {
    const why = this.stuck();
    if (why) return why;
    const r = Journey.depart(S);
    if (!store()) return 'This browser does not save the game, so the party cannot leave. "Save the party to a file" still works.';
    if (!Journey.leave(r)) return 'The browser has no room left. "Save the party to a file" still works.';
    crossing('');
    this.leave(across() + '#party');
    return '';
  },
  /** Which of the three games a party from there belongs to: { n, same, takes, lost }. The one that it left, or an empty place, or else the game chosen now. */
  homeOf(r) {
    const L = this.slots(),
      same = L.find(q => q.S?.journey === r.journey),
      free = L.find(q => vacant(q.n) && q.n === slot) || L.find(q => vacant(q.n)),
      n = (same || free)?.n || slot;
    let before = null;
    try {
      before = localStorage.getItem(keyOf(n) + '.before');
    } catch {
      /* no saves at all */
    }
    const takes = worthKeeping(L.find(q => q.n === n).S);
    return { n, same: !!same, takes: !!takes, lost: !!takes && !!before };
  },
  /** Lets them in, on the title. The game that they take the place of is kept, also their own. Returns why that cannot be done, or ''. */
  welcome(r) {
    const { n, same } = this.homeOf(r);
    if (!title || visit) return 'Not now.';
    if (!this.choose(n)) return 'The game chosen now could not be saved, so it stays.';
    const was = S,
      q = Journey.arrive(r, same ? structuredClone(S) : null, newSeed());
    if (!q) return 'This party cannot be read.';
    setAside();
    otherGame();
    S = q;
    F = null;
    outfit();
    if (!store()) {
      S = was;
      outfit();
      return 'This browser could not save the game. They are still waiting.';
    }
    Journey.gone(r);
    holdOn();
    return '';
  },
  /** Nobody is asked about this party any more. Its own game is still where it came from. */
  stay: r => Journey.gone(r),
  /** Where a game from a file will go: { n, keeps, takes }, with whether an autosave is there and whether it is kept as the earlier one. */
  landing(q) {
    const n = this.placeFor(q),
      there = this.slots().find(g => g.n === n).S;
    return { n, takes: !!there, keeps: !!worthKeeping(there) };
  },
  /** Puts them where they belong. What the file does not have stays as it is. Returns whether they are saved. */
  restore(L) {
    if (L.S) {
      goOver(this.placeFor(L.S));
      setAside();
      S = L.S;
      otherGame();
    }
    F = null;
    outfit();
    inBook(B => Past.join(B, L.book));
    holdOn();
    return store();
  },
  /** From the title to the story, the making of a character, and from there into the game. */
  create(n = slot) {
    into = n;
    this.begun();
    newOpening();
    newCreate();
    making = true;
    title = false;
    tree(false);
  },
  start(hero, grim, extra = []) {
    // Only now does it need its place, so that nothing is replaced if the player goes back to the title.
    const n = into ?? slot;
    into = null;
    if (!goOver(n)) {
      title = true;
      making = false;
      trouble = STAYS;
      SFX.no();
      return;
    }
    // Where nothing at all can be saved, a new game may still begin.
    if (!setAside() && store()) {
      title = true;
      making = false;
      trouble = FULL;
      SFX.no();
      return;
    }
    title = false;
    otherGame();
    S = Saga.newGame(newSeed(), hero, grim, opt.past ? Past.bequest(readBook()) : null, {
      extra,
      seen: Past.met(readBook()),
    });
    S.tough = opt.tough;
    opt.runs++;
    keepOpt();
    making = false;
    outfit();
    // What is left there belongs to the game that has made room.
    if (store() && !elsewhere) dropSaves(slot);
    holdOn();
  },
  /** "Continue" on the title. A game that has gone on in the save folder is asked about first. */
  goOn() {
    if (this.newer) {
      slots('newer', this);
      return;
    }
    SFX.bell();
    this.resume();
  },
  resume() {
    try {
      this.enter();
    } catch (e) {
      console.error(e);
      F = null;
      busy = false;
      title = true;
      making = false;
      walkStop();
      trouble = SHUT;
      SFX.no();
    }
  },
  enter() {
    this.begun();
    unpause();
    holdOn();
    title = false;
    making = false;
    outfit();
    if (S.stage === 'fight') {
      open(Fight.from(S.fight), 'Your turn');
      if (F.over) settle();
    } else if (S.stage === 'walk') this.halls();
  },
  /** The menu over the game, which stands still under it. A character that is only being made has nothing to stop. */
  menu() {
    if (title) return;
    if (making) {
      game.toTitle();
      return;
    }
    walkStop();
    if (S?.stage === 'walk') {
      S.pos = walkPos();
      store();
    }
    pause();
  },
  get F() {
    return F;
  },
  get log() {
    return log;
  },
  get busy() {
    return busy;
  },
  get fighting() {
    return !!scene() && !F.over;
  },
  /** Ends a fight that cannot be won any more. What follows is the same as when everybody has fallen. */
  giveUp() {
    if (busy || !scene() || F.over) return;
    back = null;
    F.over = 'lost';
    settle(1);
  },
  toTitle() {
    if (busy) return;
    if (visit) {
      this.endVisit(true);
      return;
    }
    walkStop();
    if (S?.stage === 'walk' && !making && !title) {
      S.pos = walkPos();
      store();
    }
    // Home opens the menu over these pages too, and they must not hear the keys of the title.
    journal.open = false;
    sheet.id = null;
    tree(false);
    closeMap();
    title = true;
    making = false;
    flushFolder();
    SFX.tick();
  },
  /** The earlier autosave of the game chosen now, or null. */
  get before() {
    return setBy();
  },
  get slot() {
    return slot;
  },
  /** What lies in each of the three places: { n, S, bad }. */
  slots: () =>
    SLOTS.map(n => {
      if (n === slot) return { n, S };
      try {
        const t = localStorage.getItem(keyOf(n)),
          q = t && Saga.load(t);
        return { n, S: q || null, bad: !!t && !q };
      } catch {
        return { n, S: null, bad: false };
      }
    }),
  /** Goes over to another of the three. One that could not be saved must not be left, because this window has the only copy. Returns whether it is done. */
  choose(n) {
    if (n === slot) return true;
    return !busy && title && goOver(n);
  },
  /** Exchanges it with the one that is played now, so that neither is lost. Returns whether it is back. */
  bringBack() {
    const q = setBy();
    if (!q) return false;
    const was = S,
      now = worthKeeping(S) ? S : null;
    S = q;
    F = null;
    outfit();
    if (!store()) {
      S = was;
      outfit();
      return false;
    }
    otherGame();
    try {
      if (now) localStorage.setItem(beforeKey(), JSON.stringify(now));
      else localStorage.removeItem(beforeKey());
    } catch {
      /* full: the older copy stays where it was */
    }
    return true;
  },
  forget() {
    if (visit) {
      this.endVisit(true);
      return;
    }
    S = null;
    F = null;
    title = true;
    store();
    pickAnother();
  },
  // ---------- for the dev tools: see dev.js
  get visiting() {
    return !!visit;
  },
  get options() {
    return opt;
  },
  /** The player's own game, also during a visit. */
  get real() {
    return visit ? visit.S : S;
  },
  /** The other saved games, and what finished games have shown. */
  get others() {
    return [setBy(), ...this.slots().map(q => q.n !== slot && q.S)].filter(Boolean);
  },
  get met() {
    return Past.met(readBook());
  },
  /** The party has slept. Called before the next page is painted. */
  nightfall: () => nightfall(cv),
  /** Nobody walks on while something lies over the game. */
  still: () => walkStop(),
  /** Shows a copy of the game in its place. Returns why that cannot be done now, or ''. */
  visit(copy) {
    if (busy) return 'Not while somebody moves.';
    if (making) return 'Not while a character is being made.';
    if (elsewhere) return 'The game is open in another window.';
    if (!visit) {
      if (!title && S?.stage === 'walk') S.pos = walkPos();
      if (S) store();
      visit = { S, title };
    }
    S = copy;
    clearAway();
    title = false;
    outfit();
    this.halls();
    return '';
  },
  /** Puts the real game back where it was, or shows the title. Returns whether that could be done. */
  endVisit(toTitle = false) {
    if (!visit) return true;
    if (busy) return false;
    const was = visit;
    homeAgain();
    clearAway();
    title = true;
    readBook();
    outfit();
    if (!toTitle && !was.title) this.resume();
    refreshDev();
    return true;
  },
  /** Closes the window. Everything is saved by the time the title is shown. */
  async quit() {
    store();
    if (folder.how === 'ready') await flushFolder();
    window.close();
  },
  /** Opens the 3D version in place of this one. The title comes first, so that "Back" leads to it and not into the middle of a game. A game that could not be saved would be lost with the page, so the title says so, and only a second click leaves. */
  leave(to) {
    if (busy) return;
    if (paused()) unpause();
    if (!title) game.toTitle();
    if (!store() && S && !warned) {
      warned = true;
      return;
    }
    openOther(to, notThere);
  },
  /** With a mouse, a game that is begun or continued fills the screen, unless the window does so by itself. A finger is dealt with in `hit`. */
  begun() {
    if (!touch && filling() && !filledAlready()) this.widen();
  },
  /** The whole screen or a page, whichever is set. */
  widen() {
    fill(filling());
  },
  /** Deletes the game chosen now, from the title. */
  erase() {
    S = null;
    F = null;
    outfit();
    if (!store()) return;
    localStorage.removeItem(beforeKey());
    dropSaves(slot);
    pickAnother();
  },
  fight() {
    S.stage = 'fight';
    // Whoever asks for the lesson wants to read it.
    if (S.drill && !opt.help) helpOn(S, true);
    open(S.drill ? Practice.battle(S) : Saga.battle(S), '');
    aim();
    if (F.events.length) play();
    else keepFight();
  },
  go(stage) {
    act(q => Saga.goOn(q, stage));
    if (S.stage === 'walk') this.halls();
  },
  halls() {
    enterWalk(S.levels[S.depth], S.pos, {
      lairs: (r, door) => Saga.placesIn(S, r, door).lairs,
      thief: !!thiefOf(S),
      kindles: !!S.flags.lanterns,
    });
  },
  /** A mage who goes down for the first time chooses spells before the first step. After that it takes a rest, unless there is still something to choose. */
  descend(d, from) {
    const green = Saga.choosersOf(S).some(m => !m.trod),
      short = Saga.lackingOf(S).length > 0;
    if (Saga.mustSleep(S)) return;
    act(q => {
      Saga.descend(q, d, from);
      if (green) {
        q.stage = 'spells';
        q.first = 1;
      } else if (short) {
        q.stage = 'spells';
        q.anew = 1;
      }
    });
    if (!green && !short) this.halls();
  },
  talk(id) {
    act(q => Saga.speak(q, id));
  },
  party(on = true, id = null) {
    walkStop();
    if (on && S) {
      aside();
      openGrowth(S, id);
    } else tree(on);
  },
  store,
  reload: () => goHere(),
  /** Opens the page about somebody, if this is a moment for it. */
  character(id) {
    if (making || title || !S || busy || ['intro', 'lost', 'done'].includes(S.stage)) return;
    walkStop();
    aside();
    openSheet(id);
  },
  /** Opens the page with what everybody has left to cast. In a fight the row itself says it. */
  spells(id) {
    if (making || title || !S || busy || ['intro', 'lost', 'done', 'fight'].includes(S.stage)) return;
    walkStop();
    aside();
    openSpells(id);
  },
  /** Opens the journal, in the street, in a house or in the halls. Elsewhere the story may be a step further than what has been said. */
  journal() {
    if (making || title || !S || busy || !['town', 'walk'].includes(S.stage)) return;
    walkStop();
    aside();
    openJournal(S);
  },
  /** Hit points now: during a fight the party's own are still those from before it. */
  /** What somebody has left to cast or use in the fight that is going on. */
  usesOf: m => (S?.stage === 'fight' && F?.heroes.find(h => h.kind === m.id)?.uses) || null,
  hpOf: m => (S?.stage === 'fight' && F?.heroes.find(h => h.kind === m.id)?.hp) || (S?.stage === 'fight' && F ? 0 : m.hp),
};
const bossName = () => F.units.find(u => u.boss)?.name || 'The master of this place';
readBook();
readSaves();
pickAnother();
if (canFolder()) {
  wakeFolder();
  document.addEventListener?.('visibilitychange', () => (document.hidden ? flushFolder() : readFolder()));
}
/** Another window has saved. On the title this one simply takes over what is there. In the middle of a game it stops. */
addEventListener('storage', e => {
  if (e.key === KEYS.book) readBook();
  if (e.key !== KEYS.saga) return;
  if (title && !making) {
    F = null;
    readSaves();
  } else if (e.newValue !== null) elsewhere = true;
});
// Coming back with the "Back" button shows the page as it was left, which may be long ago.
addEventListener('pageshow', e => {
  if (e.persisted && title && !making) {
    F = null;
    elsewhere = false;
    readBook();
    readSaves();
  }
});
/** Loads the page again, with the same one of the three games. */
function goHere() {
  keepChosen(slot);
  location.reload();
}
function drawElsewhere() {
  ui.hot = [];
  wash();
  big(W / 2, 60, 'Open in another window', '#ffd860', 2);
  mid(W / 2, 100, 'The game has gone on in another window or tab.', CR);
  mid(W / 2, 114, 'This one has stopped, so that it does not save over it.', DIM);
  wideButton(W / 2 - 60, 146, 120, 'Continue here', goHere);
}

// ---------- what is under the pointer
/** Whether whoever has the turn can still strike with what is chosen. */
const strikes = () => {
  const k = sel && !busy && (ab || basicOf(sel));
  return !!k && ['enemy', 'smite', 'line'].includes(ABIL[k].t) && !F.blocked(sel, k);
};
function under(px, py) {
  const L = Object.values(V)
    .filter(v => !v.u.dead)
    .sort((a, b) => b.x + b.y - a.x - a.y)
    .filter(v => {
      const [x, y] = foot(v);
      return Math.abs(px - x) <= 7 && py <= y + 3 && py >= y - (v.u.down ? 6 : 20);
    });
  // A finger covers more than one person at a time. Somebody of the party who stands in front of an enemy must not take the blow for them: they have a portrait as well.
  const v = (finger && strikes() && L.find(q => q.u.side === 'foe')) || L[0];
  if (v) return [v.u.x, v.u.y];
  // A barrel stands up over the square behind it, and whoever points at its lid means the barrel.
  for (const p of room.props)
    if (p.k === 'barrel') {
      const [x, y] = spot(p.x, p.y, F.h[p.y][p.x]);
      if (Math.abs(px - x) <= 6 && py <= y + 4 && py >= y - 14) return [p.x, p.y];
    }
  for (const k in F.props)
    if (F.props[k] === 'candle' || F.props[k] === 'glass') {
      const [i, j] = k.split(',').map(Number),
        [a, b] = spot(i, j, 16);
      if (Math.abs(px - a) < 8 && py < b + 4 && py > b - 24) return [i, j];
    }
  const [bx, by] = spot(F.bell.x, F.bell.y, 16);
  if (Math.abs(px - bx) < 9 && py < by + 4 && py > by - 16) return [F.bell.x, F.bell.y];
  return room.seen.at(px, py);
}
/** Where the pointer is in the room, or null while nothing is pointed at, and how many squares the wheel of the mouse has turned on from there. */
let pointed = null,
  wheeled = 0,
  wheelAt = '';
/**
 * The square to strike from: the one on the side of the target that is pointed at, or the best one while the pointer is on its middle. The wheel and V go
 * through the others.
 */
function sideOf(L, x, y) {
  if (L.length < 2) return L[0];
  const [cx, cy] = spot(x, y, F.h[y][x]);
  let i = 0;
  if (pointed) {
    const a = pointed.x - cx,
      b = (pointed.y - (cy - 7)) * 1.2;
    if (Math.hypot(a, b) > 4) {
      const near = q => {
        const [p, r] = spot(q.x, q.y, F.h[q.y][q.x]),
          d = Math.hypot(p - cx, (r - cy) * 2);
        return ((p - cx) * a + (r - cy) * 2 * b) / d;
      };
      i = L.reduce((n, q, j) => (near(q) > near(L[n]) + 0.01 ? j : n), 0);
    }
  }
  if (wheelAt !== [sel.id, x, y].join()) return L[i];
  // In a ring round the target, so that every step goes on to the next square beside it.
  const ring = [...L].sort((p, q) => Math.atan2(p.y - y, p.x - x) - Math.atan2(q.y - y, q.x - x));
  return ring[(((ring.indexOf(L[i]) + wheeled) % ring.length) + ring.length) % ring.length];
}
/** Whether the chosen action is meant for somebody of the party, so that a portrait can be its target as well. */
const forParty = () => !!ab && !!sel && !busy && F.side === 'hero' && !F.over && ['ally', 'other', 'friend'].includes(ABIL[ab].t);
/** Works out what a click on a square would do, for the picture and for the click itself. */
function consider(x, y, what = ab) {
  if (!sel || busy || sel.down) return null;
  const t = F.at(x, y),
    bell = F.taskAt(x, y);
  let k = what;
  const cask = F.props[[x, y]] === 'barrel';
  if (!k) {
    if (bell) k = bell;
    else if (cask) k = 'kick';
    else if (t && t.side === 'foe') k = basicOf(sel);
    else if (t && t.side === 'hero') return t === sel ? null : { pick: t };
    else {
      if (sel.stuck || sel.held) return { why: sel.stuck ? 'Stuck fast' : 'Paralysed' };
      const R = F.reach(sel);
      return R.ok(x, y)
        ? { walk: R.path(x, y), x, y }
        : { why: F.props[[x, y]] === 'glass' ? 'Stand beside it when the round ends' : F.props[[x, y]] ? '' : 'Too far to walk' };
    }
  }
  const A = ABIL[k],
    c = A.t === 'self' ? sel : { x, y },
    D = F.forecast(sel, k, c.x, c.y);
  if (D.ok || !(A.melee || A.t === 'seal' || A.t === 'wick' || A.t === 'kick') || F.blocked(sel, k) || !(bell || cask || t?.side === 'foe'))
    return { ab: k, x: c.x, y: c.y, D };
  const L = F.approaches(sel, { x, y }, k),
    w = sideOf(L, x, y);
  return w ? { ab: k, x, y, D: w.F, walk: w.path, from: L } : { ab: k, x, y, D };
}
function commit(p) {
  if (!p) return;
  if (p.pick) {
    sel = p.pick;
    ab = null;
    SFX.tick();
    return;
  }
  if (p.ab && !p.D.ok) {
    SFX.no();
    return;
  }
  if (!p.ab && !p.walk) {
    SFX.no();
    return;
  }
  const u = sel,
    only = p.walk?.length && !p.ab;
  if (busy || F.over) return;
  lessons(p);
  const was = only ? before(F) : '';
  let step = null;
  order(() => {
    if (p.walk?.length) {
      const e = p.walk.at(-1);
      F.move(u, ...e);
      if (u.x !== e[0] || u.y !== e[1]) return;
      if (only) step = stepOf(was, F, u.id);
    }
    if (p.ab) {
      begins(log, u, p.ab);
      return F.use(u, p.ab, p.x, p.y);
    }
  });
  // Set after the order, which forgets the step before.
  back = step;
}
/** The suggested move while its panel is open, as { s, plan, snap, sel }: see advise.js. Anything that is done or chosen puts it away. */
let hint = null;
const hinted = () => {
  if (hint && (hint.snap !== snap || hint.sel !== sel || busy || F.over || ab || cursor)) hint = null;
  return hint;
};
/** The game is made for a party. Somebody who fights alone gets no advice. */
const advised = () => F.heroes.length > 1;
function askHint() {
  if (hinted()) {
    hint = null;
    SFX.tick();
    return;
  }
  const s = advised() && !busy && !F.over && suggest(F, sel);
  if (!s) {
    SFX.no();
    return;
  }
  ab = cursor = null;
  armed = '';
  hint = { s, plan: planOf(F, sel, s), snap, sel };
  learnt(S, 'suggest');
  // What is announced across the room would hide it, and F would then do something that nobody has read.
  banner = null;
  SFX.tick();
  tell([`Suggested move: ${s.what}`, ...s.why].join('. ') + '.');
}
function takeHint() {
  const { s, plan } = hint;
  hint = null;
  if (s.end) endTurn();
  else commit(plan);
}
/** The button for it, and the panel with what it speaks of marked in the room. */
function drawSuggestion() {
  wideButton(160, 206, 70, withKey('N', 'Suggest'), askHint, true, 17);
  if (!hint) return;
  const p = hint.plan,
    at = [[sel.x, sel.y], p?.walk?.at(-1), p?.ab && [p.x, p.y]].filter(Boolean);
  drawHint(
    hint.s,
    at.map(([x, y]) => onScreen(...spot(x, y, F.h[y][x]))),
    takeHint,
    askHint,
  );
}
/** Puts whoever has walked last back where they stood, and gives them the turn again. */
async function takeBack() {
  if (!back || busy || !inFight()) return;
  const b = back,
    was = F;
  await order(() => undo(F, b));
  if (F === was && !F.over) {
    sel = F.unit(b.id);
    ab = null;
  }
}
/** What an order shows that the player has understood, so that the help goes on to something else. */
function lessons(p) {
  if (!helping(S)) return;
  if (told?.k === 'both') learnt(S, 'both');
  acted(S, p.ab, shown);
  if (p.walk?.length) learnt(S, 'walk');
  if (p.ab === 'seal' || p.ab === 'wick') learnt(S, 'goal');
  else if (p.ab && p.D.hits.some(h => F.unit(h.id).side === 'foe')) learnt(S, 'hit');
}
/** Why somebody cannot walk just now, or ''. */
const rooted = u => (u.down ? 'Down' : u.held ? 'Paralysed' : u.stuck ? 'Stuck fast' : u.left < 1 ? 'No steps left' : '');
/** Back to walking, which is what a click on the floor does while no action is chosen. */
const walkMode = () => {
  if (busy || !sel) return;
  const why = rooted(sel);
  ab = null;
  armed = '';
  if (why) {
    SFX.no();
    say(V[sel.id], why, '#c8c0d0');
  } else SFX.tick();
};
/** `atOnce` is for a click with the mouse: what needs no target is done at once, as pointing at it has shown what it does. A key or a finger shows it first. */
/** The shelf over the button for potions, as { snap, sel } while it is open. It only comes up for somebody who has more than one kind, and is put away by whatever happens next. */
let rack = null;
const shelved = () => {
  if (rack && (rack.snap !== snap || rack.sel !== sel || busy || F.over)) rack = null;
  return rack;
};
const bottles = () => ['potion', ...F.carried(sel)];
const isDrink = k => k === 'potion' || !!ABIL[k]?.brew || !!ABIL[k]?.give;
/** The bottle that an action is about: handing it over is an action of its own. */
const bottleOf = k => ABIL[k]?.give || k;
/** Why a kind of bottle is out of reach for now, or ''. After the action it can still be handed to somebody who stands beside them. */
const corked = k => {
  const why = F.blocked(sel, k);
  return why && sel.acted && F.up.some(h => F.forecast(sel, handing(k), h.x, h.y).ok) ? '' : why;
};
/** How many of a kind somebody carries. The button on the bar counts all of them. */
const drinksOf = (k, all = false) =>
  all ? bottles().reduce((n, q) => n + drinksOf(q), 0) : isDrink(k) ? carries(sel, bottleOf(k)) : undefined;
/** Why a button on the bar cannot be used now. The one for potions can be, as long as there is one of any kind. */
const barred = k => (k === 'potion' ? corked(!carries(sel, k) && F.carried(sel).length ? F.carried(sel)[0] : k) : F.blocked(sel, k));
const choose = (k, atOnce = false, taken = false) => {
  if (busy || !sel) return;
  if (k === 'potion' && !taken && F.carried(sel).length && !barred(k)) {
    SFX.tick();
    const open = shelved() || isDrink(ab);
    rack = open ? null : { snap, sel };
    ab = null;
    armed = '';
    return;
  }
  rack = null;
  if (ABIL[ab]?.give && bottleOf(ab) === k) {
    // Chosen again, it is put away.
    SFX.tick();
    ab = null;
    armed = '';
    return;
  }
  // Whoever has acted can no longer drink it, but hand it over.
  if (isDrink(k) && !ABIL[k].give && F.blocked(sel, k) && !corked(k)) k = handing(k);
  const why = F.blocked(sel, k);
  if (why) {
    SFX.no();
    say(V[sel.id], why, '#c8c0d0');
    return;
  }
  if (ABIL[k].t === 'self' && (atOnce || ab === k)) {
    const p = consider(sel.x, sel.y, k);
    if (!p.D.ok) say(V[sel.id], p.D.why, '#c8c0d0');
    commit(p);
    return;
  }
  SFX.tick();
  ab = ab === k ? null : k;
  armed = '';
};
/** Between using the chosen bottle and handing it over, or null if there is nothing to change. */
const otherUse = () => {
  if (!ab || !isDrink(ab) || busy || !sel || F.up.length < 2) return null;
  const k = bottleOf(ab),
    to = ABIL[ab].give ? k : handing(k);
  return ABIL[ab].give && F.blocked(sel, k) ? null : { k: to, why: F.blocked(sel, to) };
};
const turnBottle = () => {
  const o = otherUse();
  if (!o) return;
  armed = '';
  if (o.why) {
    SFX.no();
    say(V[sel.id], o.why, '#c8c0d0');
  } else {
    SFX.tick();
    ab = o.k;
  }
};
/** Defending has the same key for everybody, however many other things they can do. */
const keyAt = (u, i) => (u.bar[i] === 'defend' ? 'g' : barAt(u.bar.length, u.top)[i].key);
const pickHero = h => {
  if (!h.down) {
    sel = h;
    ab = null;
    armed = '';
    SFX.tick();
  }
};

// ---------- drawing a fight
const edge = (x, y, h, side, c) => {
  const [a, m] = spot(x, y, h),
    b = m - 8;
  for (let i = 0; i < 16; i++) {
    const [X, Y, d] =
      side === 0
        ? [a + i, b + i / 2, 1]
        : side === 1
          ? [a + 15 - i, b + 8 + i / 2, -1]
          : side === 2
            ? [a - 16 + i, b + 8 + i / 2, -1]
            : [a - 1 - i, b + i / 2, 1];
    if (room.seen.shows(x, y, X, Y)) {
      dot(X, Y, 1, 0.5, c);
      dot(X, Y + d * 0.5, 1, 0.5, c, 0.55);
    }
  }
};
/** What an enemy could do in its next turn, worked out once for each moment of the fight. */
let zone = {};
const zoneOf = t => (zone.snap === snap && zone.id === t.id ? zone : (zone = { snap, id: t.id, ...dangerOf(F, t) }));
/** The colour over one square, without the part of it that a ledge in front covers. */
function veil(c, x, y, a, b) {
  const k = [c, x, y].join();
  if (room.veils[k]) return room.veils[k];
  const q = (room.veils[k] = fine(32, 16)),
    z = q.getContext('2d');
  z.fillStyle = c;
  for (const [i, j] of diamond)
    if (room.seen.shows(x, y, a + i, b + j))
      for (const [p, q, a] of [
        [0, 0, 0.36],
        [0.5, 0, 0.24],
        [0, 0.5, 0.24],
        [0.5, 0.5, 0.36],
      ]) {
        z.globalAlpha = a;
        z.fillRect(i + 16 + p, j + q, 0.5, 0.5);
      }
  return q;
}
function area(L, c, line) {
  const S = new Set(L.map(p => p.join()));
  for (const [x, y] of L) {
    const h = F.h[y][x],
      [a, m] = spot(x, y, h);
    if (c) g.drawImage(veil(c, x, y, a, m - 8), a - 16, m - 8);
    for (const [s, X, Y] of [
      [0, x, y - 1],
      [1, x + 1, y],
      [2, x, y + 1],
      [3, x - 1, y],
    ])
      if (!S.has([X, Y].join())) edge(x, y, h, s, line);
  }
}
function shieldAt(x, y, full, c = '#9fd0ff') {
  rect(x - 1, y - 1, 7, 7, '#0c0912');
  ['11111', '11111', '11111', '01110', '00100'].forEach((r, j) =>
    [...r].forEach((q, i) => {
      if (q === '1') rect(x + i, y + j, 1, 1, full || i < 3 ? c : '#34425c');
    }),
  );
}
/** How solid somebody looks. */
const veilOf = T => (T.includes('Invisible') ? 0.28 : T.includes('Hidden') ? 0.45 : 1);
function drawUnit(v) {
  const u = v.u,
    [x, y] = foot(v),
    f = v.fade,
    solid = f * veilOf(u.tags);
  if (u.dead && f <= 0) return;
  // A polished floor shows everybody upside down.
  if (themeOf(F.look)?.gloss && !u.down) {
    const k = shapeOf(u),
      S = sprite(k, palOf(k), v.flip);
    g.save();
    g.globalAlpha = 0.26 * solid;
    g.translate(0, (y + 1) * 2);
    g.scale(1, -1);
    g.drawImage(S, x - S.width / 2, y - S.height + 2);
    g.restore();
  }
  // The shadow, and the circle of whoever has the turn.
  const low = y - (v.dy || 0),
    half = (j, r) => Math.round(r * 2 * Math.sqrt(Math.max(0, 1 - (j / (r * 0.49)) ** 2))) / 2;
  for (let j = -5; j < 5.5; j += 0.5) {
    const w = half(j, 11);
    dot(x - w, low + j, w * 2 + 0.5, 0.5, '#0a080e', f * 0.5);
  }
  const col = u.side === 'foe' ? RED : GOLD;
  if (u.id === current())
    for (let j = -5.5; j <= 5.5; j += 0.5) {
      const w = half(j, 11.5),
        n = Math.min(w - 0.5, half(Math.abs(j) + 0.5, 10.5));
      if (w <= 0) continue;
      const k = Math.max(1, w - Math.max(0, n));
      dot(x - w, low + j, k, 0.5, col, f);
      dot(x + w + 0.5 - k, low + j, k, 0.5, col, f);
    }
  const shape = shapeOf(u),
    S = sprite(shape, palOf(shape), v.flip, motion.on && now - (v.flash ?? -999) < 90 ? 'white' : ''),
    bx = x - S.width / 2,
    bot = y + 4,
    at = n => Math.round(n * 2) / 2;
  if (!u.down && u.tags.includes('Knocked down')) {
    g.save();
    g.globalAlpha = solid;
    g.translate(Math.round(x), y - 5);
    g.rotate(Math.PI / 2);
    g.drawImage(S, -S.width / 2 + 6, -S.height / 2);
    g.restore();
    return;
  }
  if (u.down) {
    g.save();
    g.globalAlpha = 0.9;
    g.translate(x + 11, y - 6);
    g.rotate(Math.PI / 2);
    g.drawImage(S, 0, 0);
    g.restore();
    return;
  }
  const T = u.tags,
    low5 = T.includes('Kneeling') ? 5 : 0,
    still = low5 || T.includes('Asleep') || T.includes('Paralysed') || T.includes('Knocked down'),
    bob = !still && !v.moving && Math.floor(now / 520 + u.id * 0.37) % 2 ? 0.5 : 0,
    cut = S.neck;
  if (u.images) {
    // They step out of the caster when the spell is cast. Each is a little blue, and shimmers.
    const far = 11 * Math.min(1, (now - (v.split ?? -999)) / 500);
    for (let i = 0; i < u.images; i++) {
      const w = now / 500 + i * 2.1,
        X = at(bx + Math.sin(w) * far),
        Y = at(bot - S.height + Math.cos(w) * 3);
      g.globalAlpha = 0.42 + 0.08 * pulse(now / 190 + i);
      g.drawImage(S, X, Y);
      g.globalAlpha = 0.2;
      const q = tinted(S, '#9ac0ff');
      g.drawImage(q, X, Y, S.width, S.height);
    }
  }
  const sped = (now - (v.sped ?? -9999)) / 900;
  if (sped < 1) {
    // Haste: they are here and there at once. The after-images dart out to both sides and snap back, twice.
    const p = (sped * 2) % 1,
      far = (sped < 0.5 ? 1 : 0.75) * Math.min(1, p / 0.25) * (1 - clamp((p - 0.6) / 0.4, 0, 1) ** 2),
      q = tinted(S, '#ffb838');
    for (let i = 2; i; i--)
      for (const s of [-1, 1]) {
        const X = at(bx + s * far * (i * 15 + 2)),
          Y = at(bot - S.height);
        g.globalAlpha = solid * (1 - i * 0.28);
        g.drawImage(S, X, Y);
        g.globalAlpha = solid * (0.62 - i * 0.1);
        g.drawImage(q, X, Y, S.width, S.height);
      }
  }
  if (T.includes('Protected'))
    for (let i = 0; i < 40; i++) {
      const q = (i / 40) * 6.28 + now / 1800;
      dot(x + Math.cos(q) * 14, low + Math.sin(q) * 7, 2, 1.5, i % 4 ? '#ffdc78' : '#ffffff');
    }
  // Whoever kneels sinks by a few dots, and is not drawn through the floor.
  const body = q => {
    g.drawImage(q, 0, cut, S.width, S.height - cut - low5, at(bx), at(bot - S.height + cut + low5), S.width, S.height - cut - low5);
    g.drawImage(q, 0, 0, S.width, cut, at(bx), at(bot - S.height + bob + low5), S.width, cut);
  };
  // Everything painted above leaves the pen solid, so this is set last: somebody hidden has to stay faint under every other spell.
  g.globalAlpha = solid;
  body(S);
  const hue = HUES.find(q => T.includes(q[0]));
  if (hue) {
    g.globalAlpha *= hue[2];
    body(tinted(S, hue[1]));
  }
  g.globalAlpha = 1;
  marks(u, T, x, y);
  if (T.includes('Asleep')) text(x + 6, y - 28 - (Math.floor(now / 400) % 4), 'z', '#c8b8ff');
}
/** What lies over the whole figure, so that it can be seen from across the room: the word for it, its colour and how strong it is. */
const HUES = [
  ['Stoneskin', '#b4aea4', 0.62],
  ['Paralysed', '#ffe49a', 0.45],
  ['Charmed', '#ff80b8', 0.42],
  ['Acid', '#8ad038', 0.45],
  ['Slow', '#a878ff', 0.4],
  ['Chilled', '#7ac8ff', 0.5],
];
const tints = new WeakMap();
/** The same picture in one colour. */
function tinted(S, c) {
  if (!tints.has(S)) tints.set(S, {});
  const K = tints.get(S);
  if (K[c]) return K[c];
  const q = fine(S.width, S.height),
    z = q.getContext('2d');
  z.drawImage(S, 0, 0, S.width, S.height);
  z.globalCompositeOperation = 'source-atop';
  z.fillStyle = c;
  z.fillRect(0, 0, S.width, S.height);
  return (K[c] = q);
}
/** Small signs beside somebody for what lasts longer than a moment. */
function marks(u, T, x, y) {
  const sway = Math.round(Math.sin(now / 320) * 2) / 2,
    top = y - tall(shapeOf(u));
  if (T.includes('Shielded')) {
    g.globalAlpha = 0.16 + 0.05 * pulse(now / 300);
    g.fillStyle = '#7ab8ff';
    g.beginPath();
    g.ellipse(x, y - 9, 12, 15, 0, 0, 7);
    g.fill();
    g.globalAlpha = 1;
  }
  if (T.includes('Shielded'))
    for (let i = 0; i < 48; i++) {
      const q = (i / 48) * 6.28,
        w = 0.75 + 0.25 * pulse(now / 260 + q * 2);
      rect(x + Math.cos(q) * 12, y - 9 + Math.sin(q) * 15, 1.5, 1.5, i % 6 ? '#7ab8ff' : '#ffffff', w);
    }
  // What somebody waits with stands over their head, as on the button that they chose.
  if (!busy || u.side === 'hero')
    for (const [i, k] of [T.includes('Defending') && 'defend', T.includes('Ready') && 'ready'].filter(Boolean).entries())
      icon(k, x - 7 + i * 14, top - 20 - lifted(u) + sway);
  if (T.includes('Hammer')) icon('spirit', x + 8, top - 4 + sway);
  if (T.includes('Charmed')) icon('charm', x + 6, top - 4 + sway);
  if (T.includes('Blinded')) {
    rect(x - 5, top + 5, 10, 3, '#14101c', 0.95);
    for (let i = 0; i < 3; i++) {
      const q = now / 400 + i * 2.1;
      rect(x + Math.cos(q) * 8, top + 4 + Math.sin(q) * 3, 2, 2, ['#c890ff', '#ffd84a', '#6ab8ff'][i]);
    }
  }
  if (T.includes('Dazzled'))
    for (let i = 0; i < 4; i++) {
      const q = now / 260 + i * 1.57;
      rect(x + Math.cos(q) * 9, top + 4 + Math.sin(q) * 3.5, 2, 2, TRAIL.dazzle[i]);
    }
  if (T.includes('Acid'))
    for (let i = 0; i < 3; i++) {
      const k = (now / 900 + i / 3) % 1;
      rect(x - 5 + i * 5, y - 14 + k * 14, 1, 2, '#c8f060', 1 - k * 0.6);
    }
  if (T.includes('Paralysed') && u.side === 'foe')
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 9; i++) {
        const q = (i / 9) * 3.14;
        rect(x - Math.cos(q) * 9, y - 7 - j * 6 + Math.sin(q) * 2.5, 1.5, 1.5, i % 2 ? '#ffdc78' : '#fff6cc');
      }
}
/** These are seen on the figure itself, and need no word over it. */
const QUIET = [
  'Ready',
  'Defending',
  'Blessed',
  'Prayer',
  'Protected',
  'Shielded',
  'Stoneskin',
  'Aided',
  'Great Strength',
  'Resists fire',
  'Antidote',
  'Hammer',
  'Mirror Image',
  'Acts twice',
];
/** These have a larger picture beside the figure already. */
const PICTURED = ['Ready', 'Defending', 'Hammer', 'Charmed'];
const wordOf = u => u.tags.find(q => !QUIET.includes(q));
/** The small signs over somebody: everything that neither a word nor a larger picture tells. */
const signsOf = u => u.tags.filter(q => !PICTURED.includes(q) && q !== wordOf(u));
/** How much higher everything else over the head stands because of them. */
const lifted = u => (signsOf(u).length ? 9 : 0);
function drawBars(v, F2) {
  const u = v.u;
  if (u.dead || u.down || v.fade < 1) return;
  const [x, y] = foot(v),
    t = y - (u.tags.includes('Knocked down') ? 24 : tall(shapeOf(u))) - 2,
    w = 18;
  rect(x - w / 2 - 1, t - 1, w + 2, 4, '#0c0912');
  rect(x - w / 2, t, w, 2, '#3a2a34');
  const h = F2?.hits.find(q => q.id === u.id),
    hp = Math.max(1, Math.round((w * u.hp) / u.max));
  rect(x - w / 2, t, hp, 2, u.side === 'foe' ? '#e85050' : GREEN);
  if (h?.lo && blink(now, 220)) {
    const n = Math.min(u.hp, h.avg ?? (h.lo + h.hi) / 2),
      a = Math.round((w * (u.hp - n)) / u.max);
    rect(x - w / 2 + a, t, hp - a, 2, '#fff');
  }
  const s = F.shelter(u.x, u.y);
  if (s && u.side === 'hero') shieldAt(x - w / 2 - 9, t - 2, s === 2);
  // The chance to hit takes their place while somebody aims.
  if (h) return;
  const L = signsOf(u),
    n = fits(L.length, 42);
  badges(L, Math.round(x - wideOf(n) / 2), t - 10, 42);
  const tag = wordOf(u);
  if (tag && !busy) mid(x, t - 10 - lifted(u), tag, u.side === 'foe' ? '#ffb0a0' : '#dfe6f4');
}
/** A barrel on its side. The planks and the dark lines between them pass over it as it turns. */
function drawCask({ x, y, turn }) {
  for (let j = 0; j < 22; j++)
    for (let i = -16; i <= 16; i++) {
      const r = Math.abs(i) > 13 ? 8.6 : 10,
        d = Math.abs(j - 10.5);
      if (d > r) continue;
      const hoop = Math.abs(i) > 8 && Math.abs(i) < 12,
        rim = d > r - 1 || Math.abs(i) === 16,
        gap = (j + Math.floor(turn * 18)) % 7,
        l = j < 5 ? 0 : j < 9 ? 1 : j < 14 ? 2 : 3;
      dot(
        x + i / 2,
        y - 7 + j / 2,
        0.5,
        0.5,
        rim
          ? '#140c12'
          : hoop
            ? ['#e8644c', '#c83a2a', '#9a2c24', '#641c20'][l]
            : gap === 0
              ? '#4a2e1c'
              : gap === 1 && l < 2
                ? '#d09a60'
                : ['#b47c48', '#a06a3c', '#7c4e2e', '#543422'][l],
      );
    }
}
function chip(x, y, s, bg) {
  const w = tw(s) + 6;
  x = Math.round(x - w / 2);
  rect(x - 1, y - 1, w + 2, 11, '#0c0912');
  rect(x, y, w, 9, bg);
  text(x + 3, y + 1, s, '#fff4d0', false);
}
/** How much of the room fills the picture, which two fingers can change. The rows above and below it keep their size. */
let near = whole(W, VIEW),
  nearOf = null,
  followed = null,
  chasing = false;
/** Keeps whoever has the turn in sight while the room is made larger. A finger that moves the picture has its way until the next turn. */
function chaseTurn(dt) {
  const id = current();
  if (id !== followed) {
    followed = id;
    chasing = true;
  }
  if (busy) chasing = true;
  if (fingers.size) chasing = false;
  if (chasing && V[id]) {
    const [x, y] = foot(V[id]);
    if (follow(near, { x, y: y - 30 }, motion.on ? Math.min(1, dt * 7) : 1) && !busy) chasing = false;
  }
}
/** An arrow from the square that an attack comes from to the one that it strikes. */
function aimArrow(from, to) {
  const [a, b] = spot(...from, F.h[from[1]][from[0]]),
    [c, d] = spot(...to, F.h[to[1]][to[0]]),
    n = Math.hypot(c - a, d - b) || 1,
    [u, v] = [(c - a) / n, (d - b) / n],
    end = n * 0.62 + pulse(now / 180) * 2;
  for (const [w, col] of [
    [2, '#0c0912'],
    [1, '#ffd060'],
  ]) {
    for (let i = n * 0.2; i < end; i++) rect(a + u * i - w / 2, b + v * i - w / 2, w, w, col);
    for (let i = 0; i < 6; i++)
      for (const s of [-1, 1]) rect(a + u * (end - i) - v * i * s * 0.7 - w / 2, b + v * (end - i) + u * i * s * 0.7 - w / 2, w, w, col);
  }
}
function drawFight(dt) {
  const s = snap,
    P = preview;
  if (nearOf !== F) {
    nearOf = F;
    near = whole(W, VIEW);
  }
  g.save();
  chaseTurn(dt);
  if (near.k > 1) {
    g.translate(near.x, near.y);
    g.scale(near.k, near.k);
  }
  if (shake > 0.3 && motion.on) {
    g.translate(Math.round((Math.random() - 0.5) * shake), Math.round((Math.random() - 0.5) * shake * 0.6));
    shake *= Math.exp(-dt * 9);
  }
  g.drawImage(room.floor, 0, 0);
  for (const [i, [x, y]] of room.torches.entries()) {
    const f = Math.floor(tick(now) / 110 + i * 3) % 4;
    g.globalAlpha = 0.07 + 0.02 * (f % 3);
    g.fillStyle = '#ffb050';
    g.beginPath();
    g.arc(x, y, 15, 0, 7);
    g.fill();
    g.globalAlpha = 1;
    flame(g, x, y - 0.5, f > 1, 1 + (f % 2));
  }
  if (s.doom) area(s.doom, blink(now, 260) ? '#a050ff' : '#7030d0', '#d8a0ff');
  const ready = !busy && F.side === 'hero' && !F.over;
  if (ready && sel && !sel.down) {
    if (!ab && sel.left >= 1 && !sel.stuck && !sel.held) {
      const R = F.reach(sel),
        L = Object.keys(R.D)
          .map(k => k.split(',').map(Number))
          .filter(([x, y]) => R.ok(x, y));
      if (L.length > 1) area(L, '#3a7ad0', '#4f94e0');
    }
    // Red is where it can walk, and the pale line goes round every square that it can strike from there.
    const eyed = ui.tip?.foe ? F.unit(ui.tip.foe) : hover && !ab && !P?.D?.ok && F.at(...hover);
    if (eyed?.side === 'foe') {
      const Z = zoneOf(eyed);
      area(Z.walk, '#c03838', '#e05050');
      if (Z.hit.length) area([...new Map([...Z.walk, ...Z.hit].map(p => [p.join(), p])).values()], '', '#ffc8b0');
    }
    if (P?.D?.tiles.length) area(P.D.tiles, '#ff7a28', '#ffd060');
    else if (P?.D && !P.D.ok && ab && hover) area([hover], '#806070', '#a89cac');
    else if (P?.D?.ok && hover && forParty()) area([hover], '#30e068', '#d0ffd8');
    if (ab && ABIL[ab].range && !P?.D?.tiles.length)
      for (let y = 0; y < GH; y++)
        for (let x = 0; x < GW; x++)
          if (Math.hypot(x - sel.x, y - sel.y) <= rangeOf(sel, ab) + 0.3 && F.sees(sel, { x, y }) && !F.props[[x, y]]) {
            const [a, m] = spot(x, y, F.h[y][x]);
            rect(a - 1, m, 2, 1, '#ffd060', 0.6);
          }
    if (P?.D?.ok && P.D.roll)
      for (const [i, [x, y]] of P.D.roll.entries())
        if (i) {
          const [a, b] = spot(x, y, F.h[y][x]),
            k = (Math.floor(tick(now) / 120) - i) % 3 === 0;
          rect(a - 2, b - 2, 5, 5, '#0c0912');
          rect(a - 1, b - 1, 3, 3, k ? '#ffffff' : '#ffb050');
        }
    if (P?.walk?.length) {
      let q = [sel.x, sel.y];
      for (const p of P.walk) {
        const [a, b] = spot(...q, F.h[q[1]][q[0]]),
          [c, d] = spot(...p, F.h[p[1]][p[0]]);
        for (let i = 0; i < 4; i++) {
          const k = (i + ((tick(now) / 160) % 1)) / 4;
          rect(a + (c - a) * k - 1, b + (d - b) * k - 1, 3, 3, '#0c0912');
          rect(a + (c - a) * k, b + (d - b) * k, 1, 1, '#fff');
        }
        q = p;
      }
      const e = P.walk.at(-1);
      // The other squares that the attack could come from, and an arrow from the one that is chosen.
      if (P.from?.length > 1)
        area(
          P.from.filter(q => q.x !== e[0] || q.y !== e[1]).map(q => [q.x, q.y]),
          '',
          '#6f9fd0',
        );
      area([e], '#9fd0ff', '#fff');
      if (P.from && P.x !== undefined) aimArrow(e, [P.x, P.y]);
    }
    if (cursor) area([cursor], '#e8e0ff', '#ffffff');
  }
  drawSpells(now, true);
  const things = [];
  for (const p of room.props)
    things.push([
      p.sort,
      () => {
        if (p.k === 'candle' || p.k === 'lit' || p.k === 'glass') {
          drawStand(g, sprite(p.k), p.k, ...spot(p.x, p.y, 16), now, { left: s.seal, all: NEED.glass, runs: F.kept }, rect);
          return;
        }
        if (p.bell) {
          const [x, y] = spot(p.x, p.y, 16),
            S = sprite(p.k),
            k = s.seal;
          if (p.k === 'chest') {
            g.drawImage(S, x - S.width / 2, y - S.height + 6);
            return;
          }
          g.drawImage(S, x - S.width / 2, y - S.height + 7);
          const q = 0.5 + 0.5 * pulse(now / 300);
          g.globalAlpha = 0.1 + 0.12 * q;
          g.fillStyle = '#a060f0';
          g.beginPath();
          g.arc(x, y - 4, 13, 0, 7);
          g.fill();
          g.globalAlpha = 1;
          if (F.goal === 'seal')
            for (let i = 0; i < 3; i++) {
              rect(x - 8 + i * 6, y - 18, 4, 4, '#0c0912');
              rect(x - 7 + i * 6, y - 17, 2, 2, i < k ? '#d0a0ff' : '#3a3048');
            }
          return;
        }
        const hid = Object.values(V).some(
          v => !v.u.dead && v.x + v.y < p.sort && v.x + v.y > p.sort - 5 && Math.abs(v.x - v.y - (p.x - p.y)) < 1.2 && p.k === 'pillar',
        );
        g.globalAlpha = hid ? 0.42 : 1;
        g.drawImage(p.c, p.px, p.py);
        g.globalAlpha = 1;
      },
    ]);
  for (const v of Object.values(V)) things.push([v.x + v.y + 0.1, () => drawUnit(v)]);
  for (const q of shots) if (q.kind === 'barrel') things.push([q.sort + 0.05, () => drawCask(q)]);
  for (const k in s.surf) {
    const [x, y] = k.split(',').map(Number),
      [a, b] = spot(x, y, F.h[y][x]),
      q = s.surf[k];
    if (q.k === 'fire')
      things.push([
        x + y + 0.2,
        () => {
          const f = Math.floor(tick(now) / 120 + x * 3 + y * 5);
          flame(g, a - 7, b + 2, f & 1, f % 3);
          flame(g, a + 6, b + 1, f & 2, ((f + 1) % 3) + 1);
          flame(g, a, b + 6, f & 1, (f + 2) % 3);
          if (Math.random() < dt * 2)
            parts.push({ x: a + Math.random() * 16 - 8, y: b - 6, vx: 0, vy: -22, g: -6, life: 0.9, t: 0, c: '#ffb040', s: 1 });
        },
      ]);
    else if (q.k === 'web')
      things.push([
        x + y + 0.15,
        () => {
          // It spreads from the middle of the square, and light runs along it now and then.
          const n = 7,
            o = Math.min(1, (now - (laid[k]?.t ?? -999)) / 320),
            shine = (tick(now) / 1700 + (x + y) * 0.13) % 1;
          for (let i = 0; i < n; i++) {
            const A = (i / n) * 6.28 + x,
              A2 = ((i + 1) / n) * 6.28 + x,
              [X, Y, X2, Y2] = [Math.cos(A) * 15, Math.sin(A) * 7.5, Math.cos(A2) * 15, Math.sin(A2) * 7.5];
            for (let j = 0; j < 30 * o; j++) {
              const hot = Math.abs(j / 30 - shine) < 0.05;
              dot(a + (X * j) / 30, b + (Y * j) / 30, hot ? 1 : 0.5, hot ? 1 : 0.5, hot ? '#ffffff' : '#dfe4ee', 0.85);
            }
            // The threads across sag between those that run outwards.
            for (const r of [0.3, 0.55, 0.8])
              if (r < o)
                for (let j = 0; j < 14; j++) {
                  const m = j / 14,
                    sag = r * (1 - 0.18 * Math.sin(m * 3.14));
                  dot(a + sag * (X + (X2 - X) * m), b + sag * (Y + (Y2 - Y) * m), 0.5, 0.5, '#c4ccda', 0.75);
                }
          }
          g.globalAlpha = 1;
        },
      ]);
  }
  things.sort((a, b) => a[0] - b[0]);
  for (const t of things) t[1]();
  for (const q of hammers) drawSmite(g, q.x, q.y, q.at);
  drawSpells(now, false);
  for (const q of shots) {
    if (q.kind === 'barrel' || drawFlying(q, now)) continue;
    if (['dart', 'knife'].includes(q.kind))
      for (let i = 0; i < 5; i++)
        rect(
          q.x - Math.cos(q.a || 0) * i,
          q.y - Math.sin(q.a || 0) * i,
          q.kind === 'knife' && i < 3 ? 2 : 1,
          1,
          i < 3 ? '#f0f4f8' : q.kind === 'dart' ? '#e04848' : '#a8703c',
        );
    else if (q.kind === 'arrow')
      for (let i = 0; i < 9; i++) rect(q.x - Math.cos(q.a || 0) * i, q.y - Math.sin(q.a || 0) * i, 1, 1, i < 2 ? '#fff' : '#c8a070');
    else {
      const [c, r] = SHOT[q.kind] || SHOT.missile;
      rect(q.x - r / 2 - 1, q.y - r / 2, r + 2, r, c);
      rect(q.x - r / 2, q.y - r / 2 - 1, r, r + 2, c);
      rect(q.x - r / 4, q.y - r / 4, Math.ceil(r / 2), Math.ceil(r / 2), '#fff');
    }
  }
  for (const p of parts) {
    p.t += dt;
    p.vy += p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    rect(p.x, p.y, p.s, p.s, p.c, clamp(2 - (p.t / p.life) * 2, 0, 1));
  }
  parts = parts.filter(p => p.t < p.life);
  if (ready && P?.D?.ok && P.D.tiles.length && ['tile'].includes(ABIL[P.ab].t)) {
    const [ax, ay] = foot(V[sel.id]),
      [bx, by] = spot(P.x, P.y, F.h[P.y][P.x]);
    for (let k = 0; k < 40; k++)
      if ((k + Math.floor(tick(now) / 70)) % 4 < 2) {
        const q = k / 40,
          X = ax + (bx - ax) * q,
          Y = ay - 14 + (by - ay + 14) * q - Math.sin(q * 3.14) * 40;
        rect(X - 1, Y - 1, 4, 4, '#280e0a');
        rect(X, Y, 2, 2, '#fff0a0');
      }
  }
  const D = ready && P?.D?.ok ? P.D : null,
    L = Object.values(V).sort((a, b) => a.x + a.y - b.x - b.y);
  for (const v of L) drawBars(v, D);
  if (D)
    for (const h of D.hits) {
      const v = V[h.id];
      if (!v || h.p === undefined) continue;
      const [x, y] = foot(v);
      chip(x, y - tall(shapeOf(v.u)) - 14, h.ally ? 'ALLY!' : h.p + '%', h.ally ? '#c01838' : '#b8481c');
    }
  if (ready && P?.walk?.length) {
    const [x, y] = P.walk.at(-1),
      c = F.shelter(x, y);
    if (c) {
      const [a, b] = spot(x, y, F.h[y][x]);
      shieldAt(a - 2, b - 14, c === 2);
    }
  }
  for (const f of floats) {
    const k = (now - f.t) / 1100;
    if (k < 0 || k > 1) continue;
    const [x, y] = foot(f.v);
    g.globalAlpha = 1;
    const under = thrown.some(q => q.v === f.v && q.R.save);
    // Somebody at the side of the hall may be told more than there is room for.
    mid(Math.round(fitting(near, x, tw(f.s))), y - (under ? 8 : tall(shapeOf(f.v.u)) + 12 + lifted(f.v.u)) - k * 14, f.s, f.c);
  }
  floats = floats.filter(f => now - f.t < 1100);
  thrown = thrown.filter(q => q.left || now - q.at < READ);
  for (const q of thrown) {
    const [x, y] = foot(q.v);
    drawThrow(q.R, x, y - tall(shapeOf(q.v.u)) - 22, q.left, now - q.at, q.v.u.side === 'foe');
  }
  g.restore();
  drawHud(ready, P);
  if (opened) (opened.draw || drawFirst)(opened.e, opened.t, goOn);
}
/** The keys are written under the buttons. A screen that is touched has none, and the buttons take their place. */
const TALL = touch ? 12 : 0,
  // The corner at the upper right belongs to the speaker.
  EDGE = SPEAKER[0] - 3;
/** Whether a spell of silence lies on the room where the party is. In the halls it says so the first time, or it would seem that the sound is broken. */
function inSilence() {
  if (title || making || !S?.depth) return false;
  if (S.stage === 'fight') return isSilent(F?.look);
  const p = S.stage === 'walk' ? walkPos() : S.pos,
    r = p && S.levels[S.depth] && roomAt(S.levels[S.depth], Math.floor(p.x), Math.floor(p.y));
  if (!r || !isSilent(r.name)) return false;
  const k = `silence${S.depth}${r.id}`;
  if (S.stage === 'walk' && !S.says && !S.told.includes(k)) {
    S.told.push(k);
    S.says = SILENCE;
  }
  return true;
}
/** Whoever has the turn, larger, and the way to the others: `n` is how far the round has come. */
function drawTurn(ready, n) {
  const m = Saga.member(S, sel.kind),
    u = snap.units.find(q => q.id === sel.id),
    y = 190,
    x = 4 + Bar.WIDE + 1,
    side = d => inBox({ x: d < 0 ? x : x + 16, y, w: 16, h: Bar.TALL });
  Bar.person(4, y, sprite(sel.kind, palOf(sel.kind)), m, briefly(className(m), 50), u.hp, u.max, m.wep || usual(m.cls), '', u.tags);
  button(4, y, Bar.WIDE, Bar.TALL, () => {
    SFX.tick();
    game.character(sel.kind);
  });
  Bar.plate(x, y, 32, Bar.TALL);
  mid(x + 16, y + 7, !ready ? 'Wait' : done(sel) ? 'Done' : `${n}/${F.up.length}`, ready && !done(sel) ? GOLD : DIM);
  const c = d => (ready ? (side(d) ? GOLD : CR) : DIM);
  for (let i = 0; i < 5; i++) {
    rect(x + 6 + i, y + 24 - i, 1, 1 + i * 2, c(-1));
    rect(x + 25 - i, y + 24 - i, 1, 1 + i * 2, c(1));
  }
  if (!ready) return;
  button(x, y, 16, Bar.TALL, () => beside(-1), { turn: -1 });
  button(x + 16, y, 16, Bar.TALL, () => beside(1), { turn: 1 });
}
/** The same in one line, while the room is shown larger and needs the place. */
function drawTurnSmall(ready, n) {
  Bar.plate(4, 208, 114, 17);
  const c = x => (ready ? (inBox({ x, y: 208, w: 18, h: 17 }) ? GOLD : CR) : DIM);
  for (let i = 0; i < 4; i++) {
    rect(9 + i, 216 - i, 1, 1 + i * 2, c(4));
    rect(112 - i, 216 - i, 1, 1 + i * 2, c(100));
  }
  mid(
    61,
    213,
    ready
      ? [done(sel) ? `${sel.name}: done` : `${sel.name}: ${n} of ${F.up.length}`, sel.name].find(q => tw(q) <= 76) || short(sel.name, 76)
      : 'Wait',
    ready ? (done(sel) ? DIM : GOLD) : DIM,
  );
  if (ready) {
    const w = touch ? 57 : 18;
    button(4, 208, w, 17, () => beside(-1), { turn: -1 });
    button(118 - w, 208, w, 17, () => beside(1), { turn: 1 });
  }
}
function drawHud(ready, P) {
  const s = snap,
    tip = ui.tip;
  const place = S.drill ? F.look : Saga.roomOf(S).name;
  text(8, 6, `Round ${s.round}`);
  text(8, 17, place, DIM);
  // Where a finger zooms, the button for it stands below the menu.
  if (isSilent(place)) text(touch ? 68 : 8, 46, F.hush ? 'No spells, no sound' : 'No sound', DIM);
  const end = menuButton(game.menu, 26, touch ? 2 : 0) + 1;
  if (near.k > 1) rect(end, 26, 29, 14, '#0d0a14', 0.8);
  if (!opened) {
    const b = { x: end, y: 26, w: 29, h: 14 };
    text(end + 2, touch ? 30 : 29, withKey('L', 'Log'), inBox(b) ? GOLD : '#b4a6ba');
    button(b.x, b.y, b.w, b.h, () => pause('log'));
  }
  if (touch && !opened) {
    panel(4, 46, 58, 22, near.k > 1 ? GOLD : '#a88654');
    mid(33, 54, near.k > 1 ? 'Zoom out' : 'Zoom', CR);
    button(4, 46, 58, 22, () => {
      SFX.tick();
      near = near.k > 1 ? whole(W, VIEW) : upon(near, 1.8, (([x, y]) => ({ x, y: y - 30 }))(foot(V[sel?.id] || Object.values(V)[0])));
    });
  }
  const left = s.units.filter(u => u.side === 'foe' && !u.dead).length,
    [aim1, aim2, warn] = status(F.goal, s, left, bossName(), F.kept);
  right(EDGE, 6, aim1);
  right(EDGE, 17, aim2, OR);
  if (warn) right(EDGE, 28, warn, '#ff9a7a');
  if (s.doom) right(EDGE, 28, 'The marked floor will burst', '#d8a0ff');
  const foes = s.units.filter(u => u.side === 'foe' && !u.dead),
    w0 = 20;
  // A crowd stands closer together, so that it covers neither the name of the room nor the goal.
  const from = 10 + Math.max(tw(`Round ${s.round}`), tw(place)),
    to = EDGE - 3 - Math.max(tw(aim1), tw(aim2)),
    step = Math.min(22, Math.max(10, Math.floor((to - from - w0) / Math.max(1, foes.length - 1)))),
    wide = foes.length * step - 2;
  let X = Math.round(clamp(W / 2 - wide / 2 - 1, from, Math.max(from, to - wide - 22 + step)));
  for (const u of foes) {
    const on = hover && F.at(...hover)?.id === u.id;
    panel(X, 2, w0, 18, on ? GOLD : RED, '#2c263a');
    headOf(shapeOf(u), X, 4, palOf(shapeOf(u)), 13);
    const bar = Math.min(16, step - 2);
    rect(X + 2, 21, bar, 2, '#3a2a34');
    rect(X + 2, 21, Math.max(1, Math.round((bar * u.hp) / u.max)), 2, '#e85050');
    button(X, 0, 20, 22, null, { foe: u.id });
    X += step;
  }
  // Who or what is under the pointer, on the left; what the order would do, on the right.
  const at = tip?.foe ? F.unit(tip.foe) : tip?.hero !== undefined ? F.unit(tip.hero) : hover && F.at(...hover);
  if (at && !tip?.ab && !opened) {
    // As shown, not as it will be: the dice may still be in the air.
    const v = V[at.id],
      D = tip?.hero !== undefined && hover && P?.ab === ab ? P.D : null,
      hint = D
        ? D.ok
          ? `${touch ? (armed ? 'Tap again' : 'Tap') : 'Click'} to ${D.heal ? 'heal' : ABIL[ab].give ? 'give it' : 'cast it'}`
          : D.why
        : tip?.hero !== undefined
          ? `${touch ? 'Tap' : 'Click'} ${at.id === sel?.id || at.down ? 'to read more' : 'to choose'}`
          : '';
    drawWho(F, at, !tip && v && onScreen(...foot(v)), { hp: v?.u.hp ?? at.hp, tags: v?.u.tags || F.tags(at), hint });
    // Whoever stands on the marked square hides most of it, so an arrow shows which figure belongs to the portrait.
    if (D && v) {
      const [x, y] = foot(v),
        [X, Y] = onScreen(x, y - (v.u.down ? 10 : tall(shapeOf(v.u)) + 6));
      // The line of the help is drawn over the room, so the arrow stands below it.
      const q = told && lineBox(told.t, warn ? 12 : 0),
        least = q && X > q.x - 6 && X < q.x + q.w + 6 ? q.y + q.h + 18 : 40;
      if (X > 6 && X < W - 6 && Y < 222) arrow(X, Math.max(Y, least));
    }
  }
  if (sel && !F.over) {
    const L = waiting(),
      n = F.up.length - L.length;
    if (near.k === 1) drawTurn(ready, L.length ? n + 1 : n);
    else drawTurnSmall(ready, L.length ? n + 1 : n);
  }
  const cask = !tip && !ab && hover && F.props[hover] === 'barrel',
    high = !tip && !ab && hover && !at && !F.props[hover] ? F.h[hover[1]][hover[0]] : 0,
    k = tip?.ab || P?.ab || ab,
    px = 362,
    note =
      ready &&
      sel &&
      (tip?.move
        ? ['Move', `${touch ? 'Tap' : 'Click'} a blue square to walk there. ${rooted(sel) || `Steps left: ${Math.floor(sel.left)}`}.`]
        : tip?.ab === 'potion' && !tip.taken && !tip.other && F.carried(sel).length
          ? ['Potions', `Healing, and other kinds that ${sel.name} carries. ${touch ? 'Tap' : 'Click'} here to choose one.`]
          : tip?.end
            ? !waiting().length
              ? ['End round', 'Everybody is finished. The enemies move next.']
              : [
                  'End turn',
                  (n =>
                    n
                      ? `Ends only the turn of ${sel.name}. ${n.name} is next.`
                      : opt.hold
                        ? `${sel.name} is the last. The enemies wait for "End round".`
                        : `${sel.name} is the last. The enemies move next.`)(
                    after(
                      sel,
                      waiting().filter(h => h !== sel),
                    ),
                  ),
                ]
            : cask
              ? ['Oil barrel', aboutBarrel([sel, ...F.up])]
              : high
                ? [
                    high > 8 ? 'High ground' : 'A step up',
                    `+10% to hit anybody lower down, and they have -10% to hit back.${P?.why ? ` ${P.why}.` : ''}`,
                  ]
                : null);
  // Two rows of buttons for fingers reach up beside this place, so that what is told about them stands higher.
  const two = touch && sel && barAt(sel.bar.length, sel.top)[0].h < 38,
    offer = back && ready,
    lift = Math.max(two ? 16 : 0, offer ? 19 : 0);
  if (offer) {
    const [x, w] = two ? [418, 58] : [362, 114],
      b = { x, y: 208, w, h: 17 },
      on = inBox(b);
    panel(x, 208, w, 17, on ? GOLD : '#a88654', on ? '#4a281e' : '#1a1524');
    mid(x + w / 2, 213, withKey('Z', 'Take back'), on ? GOLD : CR);
    button(x, 208, w, 17, takeBack, { back: 1 });
  }
  // In large text only what is told about a button is larger. While the room itself is pointed at, the words must not cover it.
  const explainIt = () => {
    if (note) {
      // What a kick would do comes first, and stands out from the description.
      const D = cask && P?.ab === 'kick' ? P.D : null,
        bad = D?.ok && D.hits.find(h => h.ally),
        hot = D && (!D.ok || bad),
        K = D
          ? wrap(
              !D.ok
                ? D.why
                : bad
                  ? `${F.unit(bad.id).name} is in the way!`
                  : D.fiery
                    ? 'Kick it into the fire'
                    : D.struck
                      ? `Kick it into ${F.unit(D.struck).name}: ${D.hits[0].lo}-${D.hits[0].hi}`
                      : `Kick it ${D.roll.length - 1} square${D.roll.length > 2 ? 's' : ''} away`,
              103,
            )
          : [];
      const L = [...K, ...wrap(note[1], 103)],
        far = (cask || high) && ui.ptr.x > W / 2,
        X = far ? 4 : px,
        // On the left it stands above whoever has the turn.
        over = far ? 38 : 0,
        up = Math.max(0, L.length - 3) * 10 + over,
        tall = 47 + up - over;
      // On the side of the room that is not pointed at, because it would cover the very square.
      panel(X, 178 - up, 114, tall);
      text(X + 6, 183 - up, note[0], OR);
      L.forEach((l, i) => text(X + 6, 194 - up + i * 10, l, i >= K.length ? DIM : hot ? '#ff9a7a' : CR));
      if (touch && D?.ok && armed) right(W - 6, 167 - up, 'Tap again to do it', GOLD);
    } else if (ready && k) {
      const A = ABIL[k],
        D = !tip?.ab && P?.ab === k ? P.D : null,
        many2 = k === 'fireball' || k === 'bolt' || !!A.dice,
        burns = !['ice', 'cone'].includes(k),
        bad = D && D.ok && D.hits.find(h => h.ally),
        told =
          (D && !D.ok && hover && A.t !== 'self') ||
          (D?.ok && D.hits.length && ((D.hits.length === 1 && !bad && !D.hits[0].avg && D.hits[0].lo) || many2 || D.hits[0].lo)),
        L = told ? [] : wrap(about(sel, k), 103);
      // The panel grows upwards, so that a long description is never cut.
      const up = Math.max(0, L.length - 3) * 10;
      panel(px, 178 - up, 114, 47 + up);
      text(px + 6, 183 - up, (tw(nameOf(sel, k)) > 88 && A.brief) || nameOf(sel, k), OR);
      const many = isDrink(k) ? drinksOf(k) : (sel.uses[k] ?? shotsOf(sel, k));
      if (many !== undefined) right(px + 108, 183 - up, `x${many}`);
      const one = D?.ok && D.hits.length === 1 && !bad && !D.hits[0].avg ? D.hits[0] : null;
      if (D && !D.ok && hover && A.t !== 'self') {
        wrap(D.why, 103).forEach((l, i) => text(px + 6, 195 + i * 10, l, '#ff9a7a'));
      } else if (D?.ok && one && one.lo) {
        text(px + 6, 194, `Hits ${one.p}%${opt.rolls && one.p < 100 ? ` (${needOf(one.p)}+)` : ''}`);
        right(px + 108, 194, one.lo === one.hi ? one.lo : `${one.lo}-${one.hi}`, '#ffffff');
        (D.notes.length ? D.notes : [[one.k > 1 ? '' : touch ? '' : 'Click to attack', '']])
          .slice(0, one.k > 1 ? 1 : 2)
          .forEach(([n, v], i) => {
            text(px + 6, 204 + i * 10, n, DIM);
            if (v) right(px + 108, 204 + i * 10, (v > 0 ? '+' : '') + v, v > 0 ? GREEN : '#ff9a7a');
          });
        if (one.k > 1) text(px + 6, 214, one.k > 2 ? 'Triple damage' : 'Double damage', GOLD);
      } else if (D?.ok && D.hits.length && (many2 || D.hits[0].lo)) {
        const n = D.hits.filter(h => !h.ally).length;
        text(px + 6, 194, n === 1 ? '1 enemy' : n ? `${n} enemies` : 'No enemies');
        const h = D.hits[0];
        right(px + 108, 194, `${h.lo}-${h.hi}`, '#ffffff');
        text(
          px + 6,
          204,
          ABIL[k].cd
            ? 'Each may be missed'
            : A.splash
              ? `Beside it: ${A.splash[0]}-${A.splash[0] * A.splash[1]}`
              : A.sure
                ? 'Nobody can resist'
                : 'Half if they save',
          DIM,
        );
        if (bad) {
          rect(px + 4, 213, 106, 9, '#6a1428');
          const { name } = F.unit(bad.id),
            all = `${name} ${burns ? 'will burn' : 'is in the way'}!`;
          mid(px + 57, 214, tw(all) > 104 ? `Hits ${short(name, 104 - tw('Hits !'))}!` : all, '#ffe8dc', false);
        } else if (burns && k !== 'light' && D.tiles.some(p => F.props[p] === 'barrel')) text(px + 6, 214, 'Sets off the oil', OR);
        else if (!A.sure) text(px + 6, 214, ABIL[k].cd || A.splash ? '% is the chance to hit' : '% is for full damage', DIM);
      } else L.forEach((l, i) => text(px + 6, 194 - up + i * 10, l, DIM));
      if (A.t === 'self' && ab === k) right(W - 6, 167 - up, finger ? 'Tap again to do it' : 'Press the key again to do it', GOLD);
      else if (touch && D?.ok && armed) right(W - 6, 167 - up, 'Tap again to do it', GOLD);
      else if (ab === k && !hover && forParty()) right(W - 6, 167 - up, `${touch ? 'Tap' : 'Click'} an ally or a portrait`, GOLD);
    } else if (ready && P?.why) {
      right(W - 6, 216, P.why, DIM);
    }
  };
  g.save();
  g.translate(0, -lift);
  if (large.on && tip && !hover && !(finger && ab)) zoomed(W - 4, 225, explainIt);
  else explainIt();
  g.restore();
  Bar.ground();
  F.heroes.forEach((live, i) => {
    const kind = live.kind,
      u = s.units.find(q => q.id === live.id),
      q = Bar.placeOf(i);
    Bar.face(i, sprite(kind, palOf(kind)), live.name, u.hp, u.max, {
      on: sel?.id === u.id,
      live: ready,
      dim: u.down || (done(live) && ready),
      key: !touch && `F${i + 1}`,
      tags: u.down ? [] : u.tags,
      left: ready && !u.down && [live.left >= 1 && !live.stuck, !done(live)],
    });
    button(
      q.x,
      q.y,
      q.w,
      q.h,
      () => {
        if (live.down || sel === live) {
          SFX.tick();
          game.character(live.kind);
        } else pickHero(live);
      },
      { hero: u.id },
    );
  });
  if (sel) {
    const { x, w, key } = MOVE_AT,
      no = rooted(sel),
      on = ready && !ab && !no;
    Bar.plate(x, 231, 24, 25 + TALL, on ? 'lit' : 'blue');
    icon('move', x + 3, 235 + TALL / 3);
    if (no || !ready) rect(x + 2, 233, 20, 21 + TALL, '#14101d', 0.62);
    else {
      const n = Math.floor(sel.left);
      text(x + 21 - tw(n), 247 + TALL, n, '#8ab0e0');
    }
    if (!touch) {
      // All four keys where they have room.
      const all = Object.keys(STRIDE)
        .sort((a, b) => 'wasd'.indexOf(a) - 'wasd'.indexOf(b))
        .map(cap)
        .join('');
      mid(x + 12, 259, tw(all) <= 25 ? all : short(cap(key), 23), on ? GOLD : DIM);
    }
    button(x, 231, w, 38, walkMode, { move: 1 });
  }
  const B = sel && barAt(sel.bar.length, sel.top);
  if (touch && B?.[0].h < 38) {
    const w = Math.max(...B.map(b => b.x + b.w)) - 206;
    panel(204, 209, w + 4, 32, '#d8b070', '#15102a');
    rect(206, 226, w, 16, '#15102a');
  }
  if (B?.[0].h < 38)
    sel.bar.forEach((a, i) => {
      const { x, y, w, h } = B[i],
        key = short(cap(keyAt(sel, i)), 21).toUpperCase(),
        why = barred(a),
        on = ab === a || (a === 'potion' && (!!shelved() || isDrink(ab)));
      Bar.plate(x, y, w - 1, h - 1, on ? 'lit' : 'blue');
      icon(a, x + 2, y + 3);
      if (why || !ready) rect(x + 2, y + 2, w - 5, h - 5, '#14101d', 0.62);
      if (!touch) right(x + w - 3, y + 2, key, on ? GOLD : DIM);
      const n = a === 'potion' ? drinksOf(a, true) : (sel.uses[a] ?? (sel.cd[a] || shotsOf(sel, a)));
      if (n !== null && n !== undefined) right(x + w - 3, y + h - 9, n, sel.cd[a] ? '#8ab0e0' : '#fff');
      button(x, y, w, h, () => choose(a, !finger), { ab: a });
    });
  else if (sel)
    sel.bar.forEach((a, i) => {
      const { x, w } = B[i],
        key = short(cap(keyAt(sel, i)), 21).toUpperCase(),
        why = barred(a),
        on = ab === a || (a === 'potion' && (!!shelved() || isDrink(ab)));
      Bar.plate(x, 231, 24, 25 + TALL, on ? 'lit' : 'blue');
      icon(a, x + 5, 237 + TALL / 3);
      if (why || !ready) rect(x + 2, 233, 20, 21 + TALL, '#14101d', 0.62);
      if (!touch) mid(x + 12, 259, key, on ? GOLD : DIM);
      const n = a === 'potion' ? drinksOf(a, true) : (sel.uses[a] ?? (sel.cd[a] || shotsOf(sel, a)));
      if (n !== null && n !== undefined) text(x + 21 - tw(n), 247 + TALL, n, sel.cd[a] ? '#8ab0e0' : '#fff');
      button(x, 231, w, 38, () => choose(a, !finger), { ab: a });
    });
  if (ready && sel && shelved()) drawShelf(B);
  else if (ready && sel) drawOtherUse(B);
  const all = ready && !waiting().length,
    p = all && blink(now, 350);
  Bar.plate(416, 231, 60, 25 + TALL, p ? 'lit' : ready ? 'red' : 'dull');
  if (mover !== undefined) {
    const q = hurried() ? GOLD : CR;
    mid(446, 241, 'Faster', q);
    if (touch) mid(446, 252, 'Hold', DIM);
    else mid(446, 259, `Hold ${cap('Space')}`, DIM);
  } else {
    mid(446, 241 + TALL / 2, all ? 'End round' : 'End turn', ready ? CR : DIM);
    mid(446, 259, touch ? '' : cap('Space'), DIM);
  }
  button(416, 231, 60, 38, endTurn, { end: 1 });
  if (banner && now - banner.t < banner.ms) {
    const k = clamp(Math.min((now - banner.t) / 120, (banner.t + banner.ms - now) / 200), 0, 1),
      w = tw(banner.s) + 40;
    g.globalAlpha = k;
    rect(W / 2 - w / 2, 34, w, 17, '#0a080e', 0.82 * k);
    g.globalAlpha = k;
    g.fillStyle = '#a88654';
    g.fillRect(W / 2 - w / 2, 34, w, 1);
    g.fillRect(W / 2 - w / 2, 50, w, 1);
    g.globalAlpha = 1;
    mid(W / 2, 39, banner.s, banner.c);
  } else if (hinted()) told = null;
  // The panel says more than the line of the help, and stands in its place.
  else drawHelp(ready, warn ? 12 : 0);
  if (ready && sel && !opened && !paused() && advised() && !shelved()) drawSuggestion();
}
/** Every kind of potion that somebody carries, in a row over the button that opens it. */
function drawShelf(B) {
  const L = bottles(),
    y = B[0].y - (touch ? 46 : 42),
    // To the right of it is what is told about them.
    x0 = Math.min(B[Math.max(0, sel.bar.indexOf('potion'))].x, 356 - L.length * 25);
  Bar.plate(x0 - 3, y - 3, L.length * 25 + 5, 41, 'dull');
  L.forEach((k, i) => {
    const x = x0 + i * 25,
      why = corked(k),
      n = drinksOf(k);
    Bar.plate(x, y, 24, 35, ui.tip?.ab === k && ui.tip.taken ? 'lit' : 'blue');
    icon(k, x + 5, y + 4);
    if (why) rect(x + 2, y + 2, 20, 31, '#14101d', 0.62);
    text(x + 21 - tw(n), y + 15, n, '#fff');
    if (!touch) mid(x + 12, y + 25, i + 1, DIM);
    button(x, y, 25, 35, () => choose(k, !finger, true), { ab: k, taken: 1 });
  });
}
/** Over the button for potions, while a bottle is chosen: hands it to somebody instead of using it, or the other way round. */
function drawOtherUse(B) {
  const o = otherUse();
  if (!o) return;
  const s = withKey('P', ABIL[o.k].give ? 'Hand it over' : 'Use it now'),
    w = tw(s) + 14,
    h = touch ? 22 : 17,
    b = { x: Math.min(B[Math.max(0, sel.bar.indexOf('potion'))].x - 2, 358 - w), y: B[0].y - h - 4, w, h },
    on = !o.why && inBox(b);
  panel(b.x, b.y, w, h, on ? GOLD : '#a88654', on ? '#4a281e' : '#1a1524');
  mid(b.x + w / 2, b.y + ((h - 7) >> 1), s, o.why ? DIM : on ? GOLD : CR);
  button(b.x, b.y, w, h, turnBottle, { ab: o.k, other: 1 });
}
/** Where a point of the room lies on the screen, however large the room is shown. */
const onScreen = (x, y) => [near.x + x * near.k, near.y + y * near.k];
/** The line of the help that is on the screen, and what it was worked out from. */
let told = null,
  toldOf = {},
  /** What the line was about before an action was chosen. */
  shown = '';
/** Whether the last thing was done with the arrow keys and Enter. The help then speaks of keys, until the pointer moves. */
let byKeys = false;
/** An enemy that whoever has the turn could attack at once: the closest one. */
function prey() {
  const L = F.foes.filter(f => consider(f.x, f.y, basicOf(sel))?.D?.ok).map(f => [Math.hypot(f.x - sel.x, f.y - sel.y), f]);
  return L.sort((a, b) => a[0] - b[0])[0]?.[1] || null;
}
/** The closest bell or candle that whoever has the turn could see to at once. */
function chore() {
  const L = Object.keys(F.props)
    .map(k => k.split(',').map(Number))
    .filter(p => F.taskAt(...p) && consider(...p)?.D?.ok);
  const [p] = L.sort((a, b) => Math.hypot(a[0] - sel.x, a[1] - sel.y) - Math.hypot(b[0] - sel.x, b[1] - sel.y));
  return p ? { x: p[0], y: p[1] } : null;
}
/** `down` keeps it below a warning at the upper right. */
function drawHelp(ready, down) {
  if (!ready || opened || paused() || !helping(S)) {
    told = null;
    return;
  }
  if (toldOf.snap !== snap || toldOf.sel !== sel)
    toldOf = { snap, sel, near: sel && prey(), task: sel && chore(), room: !!sel && !sel.down && Object.keys(F.reach(sel).D).length > 1 };
  told = lineIn(S, F, sel, {
    near: toldOf.near,
    task: toldOf.task,
    room: toldOf.room,
    ab,
    keys: byKeys,
    key: sel && cap(keyAt(sel, Math.max(0, sel.bar.indexOf(basicOf(sel))))),
  });
  if (told?.k !== 'chosen') shown = told?.k || '';
  if (!told) return;
  drawLine(
    told,
    () => {
      SFX.tick();
      helpOn(S, false);
    },
    down,
  );
  // The arrow goes as soon as the thing itself is pointed at, because then the chance to hit stands there.
  const { at } = told,
    q = lineBox(told.t, down);
  if (!at) return;
  if (at === 'end') {
    arrow(446, 230);
    return;
  }
  if (at.ab) {
    const b = barAt(sel.bar.length, sel.top)[sel.bar.indexOf(isDrink(at.ab) ? 'potion' : at.ab)];
    if (b && ui.tip?.ab !== at.ab) arrow(b.x + (b.w >> 1), b.y - 1);
    return;
  }
  const foe = at.id !== undefined,
    [x, y] = foe ? foot(V[at.id]) : spot(at.x, at.y, 16),
    [X, Y] = onScreen(x, y - (foe ? tall(shapeOf(at)) + 4 : F.goal === 'candles' ? 28 : 20));
  if ((hover && hover[0] === at.x && hover[1] === at.y) || X < 6 || X > W - 6 || Y > 222) return;
  arrow(X, X > q.x - 6 && X < q.x + q.w + 6 ? Math.max(Y, q.y + q.h + 18) : Math.max(Y, 40));
}
/** Closes the dice that wait to be read, once they have come to rest. */
const goOn = () => opened?.go?.();
const endTurn = () => {
  if (!busy && inFight() && !F.over && sel) {
    ab = null;
    turnEnds(S, F, S.drill ? shown : told?.k);
    if (waiting().length) SFX.next();
    else SFX.tick();
    order(() => (waiting().length ? F.pass(sel, opt.hold) : F.endTurn()));
  }
};

// ---------- a fight with the keys alone
/** The squares that the chosen action could be meant for, from left to right as they lie on the screen, or null if any square will do. */
function targets() {
  const A = ab && ABIL[ab],
    t = A?.t,
    all = q => Object.keys(q).map(k => k.split(',').map(Number));
  if (!A || !['enemy', 'burn', 'ally', 'other', 'friend'].includes(t)) return null;
  const L = (['enemy', 'burn'].includes(t) ? F.foes : F.heroes).map(u => [u.x, u.y]);
  if (t === 'burn') L.push(...all(F.props).filter(p => F.props[p] === 'barrel'), ...all(F.surf));
  const good = [...new Map(L.map(p => [p.join(), p])).values()].filter(p => consider(...p)?.D?.ok);
  return (good.length ? good : L).sort((a, b) => a[0] - a[1] - (b[0] - b[1]) || a[0] - b[0]);
}
const closest = L => [...L].sort((a, b) => Math.hypot(a[0] - sel.x, a[1] - sel.y) - Math.hypot(b[0] - sel.x, b[1] - sel.y))[0];
/** Where the choice begins: at the square that the pointer is on, or else at the closest that makes sense. */
const begin = () => {
  const L = targets(),
    on = hover && (!L || L.some(p => p.join() === hover.join()));
  return on ? hover : L?.length ? closest(L) : ab && F.foes.length ? closest(F.foes.map(f => [f.x, f.y])) : [sel.x, sel.y];
};
/** The arrow keys choose: a person before there is an action, one target after the other with an action that needs one, and else a square. Each goes along a row of squares, turned a little to the right of where it points. */
const STEER = { arrowup: [0, -1], arrowright: [1, 0], arrowdown: [0, 1], arrowleft: [-1, 0] };
function steer(k) {
  if (!sel || busy || F.over) return;
  byKeys = true;
  const L = targets(),
    was = cursor,
    [a, b] = STEER[k];
  if (!ab) {
    cursor = null;
    beside(a + b);
    return;
  }
  if (!was) {
    cursor = begin();
    SFX.tick();
    return;
  }
  if (L?.length) {
    const i = L.findIndex(p => p.join() === cursor.join());
    SFX.tick();
    cursor = L[(Math.max(0, i) + (a + b) + L.length) % L.length];
    return;
  }
  shift(a, b);
}
/** The square that is chosen goes on by one, as far as the walls. */
function shift(a, b) {
  const to = [clamp(cursor[0] + a, 0, GW - 1), clamp(cursor[1] + b, 0, GH - 1)];
  if (to.join() === cursor.join()) SFX.no();
  else {
    cursor = to;
    SFX.tick();
  }
}
/** The keys that walk in the halls lead over the floor here: from where that person stands, until Enter or F walks there. A chosen action is put away. */
const STRIDE = { w: [0, -1], d: [1, 0], s: [0, 1], a: [-1, 0] };
function stride(k, held) {
  if (!sel || busy || F.over) return;
  byKeys = true;
  if (ab || !cursor) {
    if (held) return;
    walkMode();
    cursor = rooted(sel) ? null : [sel.x, sel.y];
  }
  if (cursor) shift(...STRIDE[k]);
}
/** Enter does what is shown. Before anything is chosen it only shows where the choice begins, so that nobody ends a turn with it by accident. */
function confirm() {
  if (!sel || busy || F.over) return;
  byKeys = true;
  if (ab && ABIL[ab].t === 'self') {
    choose(ab);
    return;
  }
  if (cursor) {
    look();
    if (preview) commit(preview);
    else SFX.no();
  } else if (!waiting().length) endTurn();
  else {
    cursor = begin();
    SFX.tick();
  }
}

// ---------- what a screen reader hears of a fight, beside the record
let toldSel = null,
  toldAt = '';
/** Who has the turn, the action that is chosen, and what is on the chosen square and would come of it. */
function describe() {
  if (!inFight() || busy || opened || F.over || !sel) {
    toldSel = null;
    toldAt = '';
    return;
  }
  if (toldSel !== sel) {
    toldSel = sel;
    toldAt = '';
    tell(
      `${sel.name}: ${sel.hp} of ${sel.max} hit points. ${sel.acted ? 'Has acted. ' : ''}${rooted(sel) || `${Math.floor(sel.left)} steps left`}.`,
    );
  }
  const k = [ab, cursor].join();
  if (k === toldAt) return;
  const was = toldAt;
  toldAt = k;
  if (!cursor) {
    if (ab) tell(`${nameOf(sel, ab)}. ${about(sel, ab)}`);
    return;
  }
  if (ab && !was.startsWith(ab)) tell(nameOf(sel, ab) + '.');
  const [x, y] = cursor,
    u = F.at(x, y),
    p = F.props[cursor],
    P = preview,
    D = P?.D,
    hit = (D?.ok && D.hits.find(h => h.id === u?.id)) || (D?.ok && D.hits[0]);
  tell(
    [
      u
        ? `${u.name}, ${u.hp} of ${u.max} hit points`
        : p
          ? { barrel: 'Barrel', candle: 'Candle', lit: 'Burning candle', glass: 'Hourglass', pillar: 'Pillar' }[p] ||
            (F.taskAt(x, y) ? 'The bell' : 'Something in the way')
          : `Row ${y + 1}, square ${x + 1}`,
      u && F.tags(u).join(', '),
      D && !D.ok ? D.why : hit?.p !== undefined ? `${hit.p}% to hit` : '',
      D?.ok && D.hits.some(h => h.ally) && 'Somebody of the party is in the way',
      P?.walk?.length && `${P.walk.length} ${P.walk.length > 1 ? 'steps' : 'step'}`,
      P?.why,
    ]
      .filter(Boolean)
      .join('. ') + '.',
  );
}
/** The screens that are read out as they stand. The others tell their own words as they come. */
const readable = () =>
  paused() ||
  title ||
  making ||
  (!scene() && !walking() && (tree.open || sheet.id || journal.open || !['talk', 'note'].includes(S?.stage)));

// ---------- pointer, keys and the clock
/** Whatever is held counts as let go: a window that loses the focus never hears of it. */
function letGo() {
  heldAt = null;
  walkStop();
  fingers.clear();
  pair = press = null;
}
addEventListener('blur', letGo);
document.addEventListener?.('visibilitychange', () => {
  if (document.hidden) letGo();
  else if (touch && !title) unfilled = true;
});
/** A phone ends the full screen when another app comes to the front, and a page may only ask for it again when it is touched. */
let unfilled = false;
function fillAgain() {
  if (!unfilled || title) return;
  unfilled = false;
  if (opt.full) game.widen();
}
for (const k of ['pointerup', 'pointercancel'])
  addEventListener(k, () => {
    heldAt = null;
  });
const at = e => {
  const r = cv.getBoundingClientRect();
  return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height };
};
/** The view of every screen but the halls and the room of a fight. It is whole again on the next screen. */
let page = whole(W, H),
  pageIs = '';
const place = e => {
  ui.ptr = inside(page, at(e));
};
let finger = false;
function look() {
  const b = ui.hot.findLast(inBox),
    on = inFight();
  ui.tip = b?.tipKey || null;
  hover = null;
  if (on && !b && ui.ptr.y > 24 && ui.ptr.y < VIEW) {
    const p = inside(near, ui.ptr);
    hover = under(p.x, p.y);
    pointed = p;
  } else pointed = null;
  // With a healing prayer or the like in hand, a portrait stands for the square of that person.
  if (on && b?.tipKey?.hero !== undefined && forParty()) {
    const u = F.unit(b.tipKey.hero);
    hover = [u.x, u.y];
  }
  const on_ = hover && sel && [sel.id, ...hover].join();
  if (wheelAt && on_ !== wheelAt && !cursor) {
    wheelAt = '';
    wheeled = 0;
  }
  if (on && cursor) {
    hover = cursor;
    pointed = null;
    ui.tip = null;
  }
  preview =
    on && !busy && F.side === 'hero' && !F.over
      ? hover
        ? consider(...hover)
        : hinted()
          ? hint.plan
          : ab && ABIL[ab].t === 'self'
            ? consider(sel.x, sel.y)
            : ui.tip?.ab && ABIL[ui.tip.ab].t === 'self' && !F.blocked(sel, ui.tip.ab)
              ? consider(sel.x, sel.y, ui.tip.ab)
              : null
      : null;
}
const walking = () =>
  !paused() && !title && !making && S?.stage === 'walk' && !tree.open && !sheet.id && !journal.open && !rising(S) && !unpacking(S);
/** The fingers on the screen: where each came down and is now, and whether it moves the party in the halls. `press` is the one that may still be a tap, and `pair` two that make the picture larger. */
const fingers = new Map();
let press = null,
  pair = null;
/** Two fingers and a finger that drags change the room in a fight, and the whole picture on other screens. */
const seen = () => (inFight() ? near : page),
  see = z => {
    if (inFight()) near = z;
    else page = z;
  };
/** A finger is put on the button that it only just missed, unless it is on a square of the room. */
function snapTo() {
  look();
  if (!hover) ui.ptr = meant(ui.hot, ui.ptr, walking() && ui.ptr.y < VIEW ? MISS / 2 : MISS);
}
const onButton = p => ui.hot.some(b => b.fn && p.x >= b.x && p.y >= b.y && p.x < b.x + b.w && p.y < b.y + b.h);
/** What the log calls the page that is open. */
const pageName = () =>
  (visit ? 'visit: ' : '') +
  (elsewhere
    ? 'another window'
    : settings.open()
      ? 'settings'
      : paused()
        ? 'menu'
        : title
          ? 'title'
          : making
            ? 'new character'
            : sheet.id
              ? sheet.book
                ? 'spells'
                : 'person'
              : journal.open
                ? 'journal'
                : tree.open
                  ? 'talents'
                  : walking() && mapShown()
                    ? 'map'
                    : 'game');
function hit(byFinger) {
  look();
  const b = ui.hot.findLast(inBox),
    was = title;
  {
    const at = !b?.fn && inFight() && hover && F.up.concat(F.foes).find(u => u.x === hover[0] && u.y === hover[1]);
    Log.clicked(
      b?.fn && b,
      ui.ptr,
      !b?.fn && inFight() && hover ? { x: hover[0], y: hover[1], on: at ? at.cls || at.kind : '', by: sel?.cls, use: ab || 'walk' } : null,
    );
  }
  // Moving somebody twice in line takes two quick clicks, and neither turns into anything else.
  if (
    !title &&
    S?.stage === 'town' &&
    inPlace() &&
    !journal.open &&
    !sheet.id &&
    !b?.tipKey?.line &&
    now - dealt < 400 &&
    // The clock of the game is slow on a slow computer, and nobody should have to wait for it.
    performance.now() - dealtAt.t < 400 &&
    Math.hypot(ui.ptr.x - dealtAt.x, ui.ptr.y - dealtAt.y) < 8
  )
    return;
  if (elsewhere) {
    b?.fn?.();
    return;
  }
  const aimed = !!hover && ui.tip?.hero !== undefined;
  if (b?.fn && !aimed) {
    b.fn();
    if (byFinger && was && !title && opt.full) game.widen();
    return;
  }
  if ((b && !aimed) || !inFight() || busy || !preview) return;
  // A finger has no hover, so the first tap shows what would happen and the second one does it.
  if (byFinger && !preview.pick) {
    const k = [hover, ab, sel.id].join();
    if (armed !== k) {
      armed = k;
      SFX.tick();
      return;
    }
    armed = '';
  }
  const p = preview;
  commit(p);
}
const hold = e => {
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* an artificial pointer */
  }
};
/** The wheel over somebody goes through the squares that they can be attacked from. */
cv.addEventListener(
  'wheel',
  e => {
    if (walking() && mapShown() && e.deltaY) {
      place(e);
      // A pad for the fingers sends many small steps where a wheel sends a few large ones.
      zoomMap(Math.exp(-Math.max(-100, Math.min(100, e.deltaMode ? e.deltaY * 33 : e.deltaY)) / 400), ui.ptr.x, ui.ptr.y);
      e.preventDefault();
      return;
    }
    if (!turnSide(Math.sign(e.deltaY))) return;
    e.preventDefault();
  },
  { passive: false },
);
function turnSide(d) {
  if (!inFight() || busy || !d || !(preview?.from?.length > 1)) return false;
  const k = [sel.id, preview.x, preview.y].join();
  wheeled = wheelAt === k ? wheeled + d : d;
  wheelAt = k;
  SFX.tick();
  return true;
}
/** Where the mouse lay when the page opened, until it moves. A browser tells the page about it at once, and the button that happens to be there should not light up. */
let rested = null;
cv.addEventListener('pointermove', e => {
  if (rested !== false && e.pointerType === 'mouse' && !e.buttons) {
    const was = rested;
    rested ||= [e.clientX, e.clientY];
    if (!e.movementX && !e.movementY && (!was || (was[0] === e.clientX && was[1] === e.clientY))) return;
  }
  rested = false;
  ui.typed = byKeys = false;
  cursor = ring.at = null;
  ring.auto = keysOn = false;
  const f = fingers.get(e.pointerId);
  // A pen is seen before it comes down, like a mouse, so it can be shown what it points at.
  ui.pen = e.pointerType === 'pen';
  if (e.pointerType !== 'touch') {
    place(e);
    if (walking()) walkPointer('move', ui.ptr.x, ui.ptr.y);
    return;
  }
  if (!f) return;
  const was = f.at;
  f.at = at(e);
  if (f.walks) {
    if (walking()) walkPointer('move', f.at.x, f.at.y, e.pointerId);
    return;
  }
  if (pair) {
    if (pair.F === F && pair.is === pageIs)
      see(
        pinch(
          pair.z,
          pair.from,
          pair.of.map(q => q.at),
        ),
      );
    return;
  }
  if (Math.hypot(f.at.x - f.from.x, f.at.y - f.from.y) > SLIP && press === f) press = heldAt = null;
  const z = seen();
  if (!press && fingers.size === 1 && z.k > 1) see(keep({ ...z, x: z.x + f.at.x - was.x, y: z.y + f.at.y - was.y }));
});
for (const k of ['pointerup', 'pointercancel'])
  cv.addEventListener(k, e => {
    if (e.type === 'pointerup') wake();
    /* a browser allows sound only once a finger is lifted */ if (e.pointerType !== 'touch') {
      if (walking()) walkPointer('up', ui.ptr.x, ui.ptr.y);
      return;
    }
    const f = fingers.get(e.pointerId);
    fingers.delete(e.pointerId);
    pair = null;
    if (!f) return;
    if (f.walks) {
      if (walking()) walkPointer(k === 'pointerup' ? 'up' : 'cancel', f.at.x, f.at.y, e.pointerId);
      if (k === 'pointerup') fillAgain();
      return;
    }
    const taps = press === f && k === 'pointerup';
    if (press === f) press = null;
    if (taps) {
      finger = true;
      hit(true);
    }
    // After the tap, which may have been the one that turns the setting off.
    if (k === 'pointerup') fillAgain();
  });
/** A click or a key in the dark of a night only brings the morning. */
const sleeping = () => asleep() && !title && !paused();
cv.addEventListener('pointerdown', e => {
  ui.typed = byKeys = false;
  cursor = ring.at = null;
  ring.auto = keysOn = false;
  heldAt = fingers.size ? null : clock;
  e.preventDefault();
  wake();
  if (sleeping()) {
    rise();
    return;
  }
  finger = e.pointerType === 'touch';
  ui.pen = e.pointerType === 'pen';
  if (!finger) {
    place(e);
    if (e.button === 2) {
      ab = null;
      return;
    }
    look();
    if (!ui.hot.findLast(inBox)?.fn && walking() && ui.ptr.y < VIEW) {
      hold(e);
      walkPointer('down', ui.ptr.x, ui.ptr.y);
      return;
    }
    hit(false);
    return;
  }
  // What a finger means is known only when it is lifted: a second one may follow, to make the picture larger. In the halls it counts at once.
  // A browser can forget to say that a finger was lifted, for example when it opens a window of its own. The first finger of a new touch clears what is left.
  if (e.isPrimary) {
    for (const [id, q] of fingers) if (q.walks) walkPointer('cancel', q.at.x, q.at.y, id);
    fingers.clear();
    pair = press = null;
  }
  const f = { from: at(e), at: at(e) };
  fingers.set(e.pointerId, f);
  hold(e);
  const alone = fingers.size === 1,
    free = walking() && f.at.y < VIEW && !onButton(meant(ui.hot, f.at, MISS / 2));
  if (free) {
    f.walks = true;
    if (alone) ui.ptr = f.at;
    walkPointer('down', f.at.x, f.at.y, e.pointerId);
    return;
  }
  if (alone || walking()) {
    place(e);
    snapTo();
    press = f;
    return;
  }
  const of = [...fingers.values()].filter(q => !q.walks).slice(-2);
  press = null;
  if (of.length === 2 && !walking()) pair = { of, from: of.map(q => ({ ...q.at })), z: { ...seen() }, F, is: pageIs };
});
cv.addEventListener('contextmenu', e => e.preventDefault());
/** Whether the ring goes round the buttons here. A fight, the halls, the journal and the menu have keys of their own for everything. */
const rings = () => (paused() ? paused() !== 'menu' : !scene() && !walking() && !journal.open);
/** Whether the keys are in use: from the first one that is pressed until the pointer moves. All that time the ring is on a button, wherever it goes round them. */
let keysOn = false,
  /** Which screen the ring was on in the last frame, and its buttons. */
  ringOn = '',
  buttons = [],
  /** Since when the ring lies where it began, and when "yes" was last pressed. */
  lies = 0,
  agreed = -1e9;
function dropRing() {
  ring.auto = false;
  if (!ring.at) return;
  ring.at = null;
  ui.ptr = { x: -1, y: -1 };
}
/** Another answer to give is another screen, even if its buttons lie in the same places. So is one on which most of the buttons are new. */
function newScreen() {
  const T = S?.talk,
    k = [pageIs, T?.id, T?.node, T?.said !== null, T?.note].join(),
    was = buttons;
  buttons = ui.hot.map(b => [b.x, b.y, b.w, b.h].join());
  const other = k !== ringOn || (was.length > 3 && was.filter(b => buttons.includes(b)).length * 2 < was.length);
  ringOn = k;
  return other;
}
/** In the street no button is marked. F leads to where the party is sent next. */
const firstHere = () => {
  const goal = !title && !making && S?.stage === 'town' && !inPlace() && !sheet.id && !tree.open && !paused() && Shop.advice(S).place;
  return first(
    ui.hot,
    goal ? b => (goal === 'talents' ? b.s?.includes('alents') : b.tipKey?.place === goal) : undefined,
    title || making || paused() ? H : undefined,
  );
};
/** Puts the pointer on the button with the ring, so that it shows what a mouse would show. While it lies where it began, the pointer stays away, and the screen shows what it shows by itself. Without its button the ring goes back to the beginning. */
function holdRing() {
  if (!rings()) {
    dropRing();
    return;
  }
  const other = newScreen();
  if (ring.at && !ring.auto && !(other && keysOn)) {
    const b = ringed(),
      p = b && openAt(b, ui.hot);
    if (p) {
      ring.at = b;
      ui.ptr = p;
      return;
    }
  }
  if (!keysOn) {
    dropRing();
    return;
  }
  if (!ring.auto || other) {
    lies = clock;
    ui.ptr = { x: -1, y: -1 };
  }
  ring.at = firstHere();
  ring.auto = !!ring.at;
}
const showRing = b => {
  if (b) {
    SFX.tick();
    holdRing();
  } else SFX.no();
  ui.typed = false;
};
function pressIt() {
  holdRing();
  const b = ringed(),
    p = b && openAt(b, ui.hot);
  ui.typed = false;
  if (!b?.fn || !p) {
    SFX.no();
    return;
  }
  ui.ptr = p;
  finger = false;
  hit(false);
}
/** Whoever hurries through a conversation must not give an answer that they have not read, so where the ring lies by itself, "yes" waits for a moment without it. */
const HASTE = 450;
/**
 * Tab goes from button to button. Enter and F both mean "yes": they press the button with the ring, and so does the space bar once the ring has been moved.
 * Where the ring still lies on the button that a screen is there for, the screen hears the key itself, because some of them show the rest of a text first. True if the key was used.
 */
function ringKey(e, k) {
  if (!rings()) return false;
  if (k === 'tab') {
    showRing(ring.at ? stepRing(e.shiftKey ? -1 : 1) : begun());
    return true;
  }
  // While a name is typed, F and the space bar belong to it.
  const yes = k === 'enter' || (k === 'f' && !(making && !telling() && naming()));
  if (!ring.at || !(yes || (k === ' ' && !(making && naming()) && !ring.auto))) return false;
  if (e.repeat) return true;
  if (!ring.auto) {
    agreed = clock;
    pressIt();
    return true;
  }
  const soon = clock - agreed < HASTE || clock - lies < HASTE / 2;
  agreed = clock;
  if (!title && !paused() && (sheet.id ? sheetKey(game, k) : sagaKey(game, e))) return true;
  if (title || !soon) pressIt();
  return true;
}
/** The first arrow or Tab after the mouse only shows where the ring is. */
function begun() {
  ring.at = firstHere();
  ring.auto = false;
  return ring.at;
}
/** The arrow keys move it as well, where the screen has no other use for them. */
const ringArrow = k => {
  if (!rings() || !STEER[k]) return false;
  showRing(ring.at ? goRing(...STEER[k]) : begun());
  return true;
};
/** Another page in the place of the journal. */
const pageBy = k => {
  const id = (Saga.member(S, Bar.bigger.id) || S.party[0]).id;
  if (k === 't') game.party();
  else game[k === 'c' ? 'character' : 'spells'](id);
};
const HOLDS = [' ', 'enter', 'f'];
/** A key as it is meant. While a name is typed, every letter is only a letter. */
const heardAs = e => (making && !telling() && naming() ? e : translate(e));
addEventListener('keyup', raw => {
  const e = heardAs(raw);
  if (HOLDS.includes(e.key.toLowerCase())) heldAt = null;
  if (!title && !making && S?.stage === 'walk') walkKey(e, false);
});
addEventListener('keydown', raw => {
  // From now on, whatever the mouse says takes the cursor away.
  rested = false;
  if (!raw.ctrlKey && !raw.metaKey && !raw.altKey && !elsewhere && takeKey(raw)) {
    raw.preventDefault();
    ui.typed = true;
    return;
  }
  const e = heardAs(raw);
  // AltGr, and Option on a Mac, write letters with accents. A browser reports them like a shortcut.
  const accent = making && !e.metaKey && e.key.length === 1 && e.key > '\x7f';
  if ((!accent && (e.ctrlKey || e.metaKey || e.altKey)) || rescued()) return;
  if (elsewhere) {
    if (uses(e) && !e.repeat) goHere();
    return;
  }
  wake();
  if (sleeping()) {
    e.preventDefault();
    if (!e.repeat) rise();
    return;
  }
  // The name of a hero is nobody's business, so nothing is written down while one is made.
  if (!making && !e.repeat) Log.note('key', { s: e.key });
  ui.typed = true;
  /* The box about a person closes until the pointer moves again. */ const k = e.key.toLowerCase();
  if (HOLDS.includes(k) && !e.repeat) heldAt = clock;
  if (anyKey(e.key)) keysOn = true;
  if (ringKey(e, k)) {
    e.preventDefault();
    return;
  }
  const person = ['f1', 'f2', 'f3', 'f4'].indexOf(k);
  if (person >= 0 && !title) {
    e.preventDefault();
    if (!e.repeat && inFight() && !opened) pickByKey(person);
    return;
  }
  // Home opens the menu from every page of a game, also where Esc only goes one step back, and closes it again.
  if (k === 'home') {
    e.preventDefault();
    if (e.repeat || title) return;
    if (paused()) unpause();
    else game.menu();
    return;
  }
  if (paused() && k !== 'delete') {
    if (['settings', 'help', 'how', 'yield'].includes(paused()) && ringArrow(k)) {
      e.preventDefault();
      return;
    }
    if (k === 'tab' || k === ' ' || STEER[k]) e.preventDefault();
    pauseKey(game, e);
    return;
  }
  if (journal.open && k !== 'delete') {
    if (!e.repeat && ['c', 'b', 't'].includes(k)) pageBy(k);
    else if (journalKey(e)) e.preventDefault();
    return;
  }
  // The page with the spells names the key for a camp, so that key leads from there to the camp.
  if (sheet.id && sheet.book && k === 'r' && !e.repeat && S.stage === 'walk' && S.camps > 0) sheet.id = null;
  if (sheet.id && k !== 'delete') {
    // A key that is held does not open and close a page over and over.
    if (e.repeat && ['c', 't', 'b', 'j'].includes(k)) return;
    if (sheetKey(game, k, e.shiftKey)) {
      e.preventDefault();
      dropRing();
    }
    return;
  }
  if (!inFight() && !title && sagaKey(game, e)) {
    e.preventDefault();
    if (STEER[k]) dropRing();
    return;
  }
  if (opened && inFight() && (uses(e) || k === ' ')) {
    e.preventDefault();
    if (!e.repeat) goOn();
    return;
  }
  if (k === 'delete' && !e.repeat && !(making && naming())) quiet();
  if (k === 'j' && !e.repeat && !inFight()) {
    game.journal();
    return;
  }
  if (k === 'c' && !e.repeat && !title && S) {
    game.character(inFight() && sel ? sel.kind : (Saga.member(S, Bar.bigger.id) || S.party[0]).id);
    return;
  }
  if (k === 'b' && !e.repeat && !title && S && !inFight()) {
    game.spells((Saga.member(S, Bar.bigger.id) || S.party[0]).id);
    return;
  }
  if (!inFight()) {
    if (title) {
      const live = S && S.stage !== 'done',
        leaf = { arrowleft: -1, arrowright: 1 }[k];
      if (shelf() && leaf) {
        turnShelf(book, leaf);
        return;
      }
      if (ringArrow(k)) {
        e.preventDefault();
        return;
      }
      if (k === 'escape') {
        if (!settings(false) && live) game.goOn();
      } else if (k === 'enter' && !e.repeat && !settings.open()) {
        if (live || (S && Saga.canUndo(S))) game.goOn();
        else {
          SFX.bell();
          game.create(); /* as the first button */
        }
      }
      return;
    }
    if (ringArrow(k)) {
      e.preventDefault();
      return;
    }
    if (k === 'escape' && !tree(false)) game.menu();
    if (k === 't' && !e.repeat && !making && S) {
      if (!tree.open) game.party();
      else tree();
    }
    return;
  }
  if (k === ' ') {
    e.preventDefault();
    if (!e.repeat) endTurn();
  }
  if (k === 'escape') {
    if (shelved()) rack = null;
    else if (hinted()) askHint();
    else if (ab || cursor) ab = cursor = null;
    else game.menu();
    return;
  }
  if (k === 'l' && !e.repeat) pause('log');
  if (busy) return;
  if (k === 'tab') {
    e.preventDefault();
    cursor = null;
    turnTo(e.shiftKey ? -1 : 1);
    return;
  }
  if (STEER[k]) {
    e.preventDefault();
    steer(k);
    return;
  }
  if (uses(e)) {
    e.preventDefault();
    if (e.repeat) return;
    if (hinted()) takeHint();
    else confirm();
    return;
  }
  if (k === 'n') {
    if (!e.repeat) askHint();
    return;
  }
  if (k === 'v') {
    turnSide(1);
    return;
  }
  if (k === 'z') {
    if (!e.repeat) takeBack();
    return;
  }
  if (k === 'p' && otherUse()) {
    if (!e.repeat) turnBottle();
    if (cursor && ab) cursor = begin();
    return;
  }
  const sign = written(e);
  if (shelved() && bottles()[sign - 1]) {
    finger = false;
    choose(bottles()[sign - 1], false, true);
    if (cursor && ab) cursor = begin();
    return;
  }
  const at = sel ? sel.bar.findIndex((_, i) => keyAt(sel, i) === sign) : -1;
  if (at >= 0) {
    finger = false;
    choose(sel.bar[at]);
    if (cursor && ab) cursor = ABIL[ab].t === 'self' ? null : begin();
  }
  if (STRIDE[k]) stride(k, e.repeat);
});
addEventListener('keydown', () => {
  if (!elsewhere && readable()) readOut();
});
/** Every dot of the picture covers a whole number of dots of the screen where that nearly fills the window. Anywhere else dots of uneven size would show, so the picture is made larger smoothly: see window.js. */
const even = overlay(cv);
export const sizeOf = (w, h, d) => {
  const k = (Math.min(w / W, h / H) * d) / FINE,
    n = Math.floor(k),
    whole = n > 0 && n / k > 0.92;
  return { k: ((whole ? n : k) * FINE) / d, whole };
};
function fit() {
  const { k, whole } = sizeOf(innerWidth, innerHeight, devicePixelRatio || 1);
  cv.style.width = W * k + 'px';
  cv.style.height = H * k + 'px';
  cv.style.imageRendering = whole ? 'pixelated' : 'auto';
  even.fit(evenAt((k * (devicePixelRatio || 1)) / FINE, whole), cv.style.width, cv.style.height);
}
addEventListener('resize', fit);
fit();
const quiet = () => {
  silence();
  hush = clock;
};
// ---------- when the game itself fails
/** The saved games as text. If the game cannot say what it holds, what lies in the browser is taken as it is. */
function rawFile() {
  try {
    return game.toFile();
  } catch {
    const q = {};
    for (const k in KEYS) {
      const t = localStorage.getItem(KEYS[k]);
      if (t) q[k] = t;
    }
    return pack(PIXEL, q);
  }
}
/** Back to the title, from wherever the game failed. What is saved is read again, unless this window has the only copy. */
function recover() {
  homeAgain();
  tweens.length = 0;
  busy = false;
  opened = null;
  thrown = [];
  making = false;
  title = true;
  clearAway();
  if (trouble !== UNSAVED) readSaves();
  closeRescue();
  refreshDev();
  requestAnimationFrame(frame);
}
/** Takes the saved game out of the way when not even the title can be shown with it. Nothing reads it from there, but it is not deleted. */
function without() {
  homeAgain();
  if (S) {
    const t = localStorage.getItem(KEYS.saga);
    if (t) localStorage.setItem(KEYS.saga + '.broken', t);
    localStorage.removeItem(KEYS.saga);
    stored = null;
  }
  S = null;
  trouble = 'The saved game could not be shown. A copy of it is kept.';
  recover();
}
const watch = watcher(error => {
  Log.note('rescue');
  Log.flush();
  return rescue({
    error,
    version: VERSION_NOW,
    says: 'The game has run into an error and cannot go on by itself. The last saved state is still there. Loading the page again is usually enough.',
    L: [
      [
        'Reload the game',
        () => {
          location.reload();
        },
      ],
      ['Save to a file', async () => outcome(await save(backupName(leaderOf(S?.party)?.name), rawFile()))],
      ['Report a problem', () => sendReport(PIXEL, rawFile, error)],
      ...(!title || making ? [['Go to the title', recover]] : S ? [['Start without the saved game', without]] : []),
    ],
  });
});
watch.listen();
let last = performance.now();
function frame(t) {
  // The way out of an error starts the clock again.
  if (rescued()) return;
  // Asked for first: an error while drawing one frame must not stop the ones after it, or the fight would hang.
  requestAnimationFrame(frame);
  // The error goes on to the browser, which writes it down.
  try {
    const from = performance.now();
    drawFrame(t);
    Log.drew(performance.now() - from);
    watch.fine();
  } catch (e) {
    watch.failed(e);
    throw e;
  }
}
/** The game as it looked when it was stopped. Nothing moves under the menu, so the halls, which take the longest, are not painted again for every frame. */
let frozen = null,
  spare = null;
function drawFrame(t) {
  const now2 = [
    title,
    making,
    S?.stage,
    !!S?.talk,
    inPlace(),
    sheet.id,
    sheet.book,
    tree.open,
    journal.open,
    settings.open(),
    paused(),
    !!inFight(),
    walking(),
    elsewhere,
  ].join();
  if (now2 !== pageIs) {
    pageIs = now2;
    page = whole(W, H);
    frozen = null;
    if (elsewhere || readable()) readOut(true);
    else never();
  }
  // They are gathered for the names of buttons in the log, and read out only while somebody may want that.
  const read = ring.at || wanted(),
    lists = !ui.words;
  if (lists) ui.words = [];
  Log.watch(t - last, VERSION_NOW, opt, () => ({ S: title ? null : S, F: inFight() ? F : null, page: pageName(), trouble, ...(walking() && { room: roomNow(), pos: walkPos() }) })); // prettier-ignore
  // The first frame can be older than the moment it was asked for. A frame that failed must not leave its shift or its scale to the next.
  const dt = Math.max(0, Math.min(0.05, (t - last) / 1000));
  last = t;
  atRest();
  clock += dt * 1000;
  const still = paused(),
    flow = still ? 0 : dt * 1000 * (hurried() ? QUICK : 1);
  if (!still) now += dt * 1000;
  for (const w of [...tweens]) {
    w.t += flow;
    let k = Math.min(1, w.t / w.ms);
    try {
      w.f(k);
    } catch (e) {
      console.error(e);
      k = 1; /* or whoever waits for it would wait forever */
    }
    if (k >= 1) {
      tweens.splice(tweens.indexOf(w), 1);
      w.ok();
    }
  }
  ui.now = now;
  ui.wall = t;
  holdRing();
  look();
  ui.hot = [];
  g.clearRect(0, 0, W, H);
  rect(0, 0, W, H, '#09080e');
  if (page.k > 1) {
    g.translate(page.x, page.y);
    g.scale(page.k, page.k);
  }
  if (elsewhere) drawElsewhere();
  else if (still && frozen && page.k === 1) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(frozen, 0, 0);
    atRest();
  } else if (scene()) drawFight(still ? 0 : dt);
  else if (title) drawTitle(game);
  else {
    drawSaga(game, still ? 0 : dt);
    drawNight();
  }
  if (still && !elsewhere) {
    if (!frozen && page.k === 1) {
      spare ||= canvas(cv.width, cv.height);
      const q = spare.getContext('2d');
      q.clearRect(0, 0, cv.width, cv.height);
      q.drawImage(cv, 0, 0);
      frozen = spare;
    }
    ui.hot = [];
    drawPause(game);
  } else frozen = null;
  if (!elsewhere) drawSpeaker(...SPEAKER, quiet);
  if (ring.at && !elsewhere) drawRing();
  if (ui.words) {
    if (read || !lists) {
      hear(ui.words);
      tellRing(!ring.auto && ringed(), ui.words);
    }
    Log.heard(ui.words);
    if (lists) ui.words = null;
  }
  if (!elsewhere) describe();
  if (clock - hush < 1600) {
    const s = opt.mute ? 'Sound off' : 'Sound on',
      w = tw(s) + 24;
    rect(W / 2 - w / 2, 30, w, 15, '#0a080e', 0.88);
    mid(W / 2, 34, s, CR);
  }
  if (!title && trouble && now - since < 9000) {
    const w = tw(trouble) + 24;
    rect(W / 2 - w / 2, 30, w, 15, '#0a080e', 0.92);
    mid(W / 2, 34, trouble, '#ff9a7a');
  }
  even.copy();
  quell(inSilence());
  updateMusic(tuneFor({ title, making, S, F }), opt.music);
}
requestAnimationFrame(frame);
cv.focus?.();
startFresh({
  // The title has its own line for it. A character that is being made is not saved, and nobody wants to be asked in a fight.
  ready: () => !!S && !title && !making && !visit && !elsewhere && !busy && S.stage !== 'fight' && !rescued(),
  save: () => {
    if (S.stage === 'walk') S.pos = walkPos();
    return store();
  },
  reload: goHere,
});
startDev(game);
/** A party that comes from the 3D version is met on the title. Some browsers keep the saves of two files on disk apart, and then only the address says that somebody was on the way. */
{
  const r = Journey.waiting(),
    sent = globalThis.location?.hash === '#party';
  if (sent) history.replaceState(null, '', location.href.replace(/#.*$/, ''));
  if (r?.from === '3d') crossing('come', r);
  else if (sent && !trouble) {
    trouble = 'The party did not arrive. Save it to a file in the 3D version, and load it here with "Backup".';
    since = now;
  }
}
window.bell = {
  get F() {
    return F;
  },
  get sel() {
    return sel;
  },
  get ab() {
    return ab;
  },
  get S() {
    return S;
  },
  get busy() {
    return busy;
  },
  game,
  spot,
  set speed(v) {
    fast = v;
  },
};

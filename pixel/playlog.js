// A log of what somebody does while they play. The last part of it is always there, in memory only, for "Report a problem" (see report.js), and both
// versions keep it. The whole of it can be kept in the pixel version, to read later where the game is slow, unclear or too hard. That is switched on in
// the dev tools, only on the web page, and stays in the browser until it is saved to a file there. Nothing is ever sent anywhere.
import { maxOf } from './sheet.js';

const ON = 'ninthbell.log',
  /** One text for every few seconds. The oldest go first once there are more than this, which is many evenings. */
  MOST = 40000,
  /** How many entries are there for a report. */
  LAST = 1000,
  EVERY = 4000;

const read = () => {
  try {
    return localStorage.getItem(ON) === '1';
  } catch {
    return false;
  }
};
/** Whether this is the web page. A game that is opened from disk never records anything. */
export const online = () => /^https?:$/.test(globalThis.location?.protocol || '');
let on = online() && read(),
  begun = 0,
  waits = [],
  was = {},
  asked = 0,
  slow = null,
  set = {},
  gone = false,
  errors = new Map(),
  now = null;
const count = since => ({ n: 0, of: 0, worst: 0, draw: 0, sum: 0, since });
export const recording = () => on;
/** The last entries, whether the log is switched on or not. */
const late = [];
export const recent = () => [...late];

// ---------- keeping it. The saved games lie in the local storage, which is small, so the log has a place of its own.
let base = null;
const kept = []; // where there is no such place, as in a private window: it lasts until the page is closed
function store(mode, f) {
  if (!globalThis.indexedDB) return Promise.resolve(null);
  base ||= new Promise((ok, no) => {
    const q = indexedDB.open('ninthbell.log', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('parts', { autoIncrement: true });
    q.onsuccess = () => ok(q.result);
    q.onerror = () => no(q.error);
  });
  return base
    .then(
      db =>
        new Promise((ok, no) => {
          const t = db.transaction('parts', mode),
            q = f(t.objectStore('parts'));
          t.oncomplete = () => ok(q?.result ?? null);
          t.onerror = t.onabort = () => no(t.error);
        }),
    )
    .catch(() => null);
}
/** Writes down what has gathered. */
export function flush() {
  if (!waits.length) return Promise.resolve();
  const part = waits;
  waits = [];
  if (!globalThis.indexedDB) {
    kept.push(part);
    if (kept.length > MOST) kept.shift();
    return Promise.resolve();
  }
  return store('readwrite', q => {
    q.add(part);
    q.count().onsuccess = e => {
      if (e.target.result > MOST)
        q.openCursor().onsuccess = c => {
          c.target.result?.delete();
        };
    };
  });
}
/** Everything that was written down, in order. */
export async function entries() {
  await flush();
  return ((await store('readonly', q => q.getAll())) || kept).flat();
}
export async function wipe() {
  waits = [];
  kept.length = 0;
  was = {};
  // What comes next needs a beginning again, or nobody could tell the version and the time of it.
  begun = 0;
  await store('readwrite', q => q.clear());
}
/** `saves` holds the game as it is now, as in a file from "Backup", and `of` says which version of the game it belongs to. */
export const fileOf = (L, version, saves, of = 'pixel') =>
  JSON.stringify({ game: 'The Ninth Bell', kind: 'log', v: 2, of, version, entries: L, saves });

// ---------- what is written down. `k` is the kind of entry and `t` the milliseconds since `begin`.
const clock = () => Math.round(performance.now());
export function note(k, o = {}) {
  const e = { t: clock() - begun, k, ...o };
  late.push(e);
  if (late.length > LAST) late.shift();
  if (on) waits.push(e);
}
/** The first entry after the page has been opened, or after the log was switched on. */
function begin(version, settings) {
  begun = clock();
  was = {};
  asked = 0;
  slow = count(begun);
  set = { ...settings };
  gone = false;
  errors.clear();
  listen();
  const N = globalThis.navigator || {};
  note('begin', {
    at: new Date().toISOString(),
    zone: -new Date().getTimezoneOffset(),
    version,
    browser: N.userAgent,
    cores: N.hardwareConcurrency,
    memory: N.deviceMemory,
    dots: globalThis.devicePixelRatio,
    size: [innerWidth, innerHeight],
    touch: matchMedia('(pointer: coarse)').matches,
    settings: set,
  });
}
export function record(yes, version, settings) {
  if (yes === on || (yes && !online())) return on;
  if (!yes) {
    note('end');
    flush();
  }
  on = yes;
  try {
    if (yes) localStorage.setItem(ON, '1');
    else localStorage.removeItem(ON);
  } catch {
    /* it lasts until the page is closed */
  }
  if (yes) begin(version, settings);
  return on;
}

// ---------- what goes wrong
/** One that comes back with every frame would fill the log, so it is written down the first time, and then at the 10th, the 100th and so on. */
function failed(e) {
  const s = String(e?.stack || e?.message || e).slice(0, 2000),
    n = (errors.get(s) || 0) + 1;
  errors.set(s, n);
  if (n > 1 && !/^10+$/.test(n)) return;
  let save;
  // The first one brings the game along as it was at that moment.
  if (errors.size === 1 && n === 1)
    try {
      const S = now?.().S;
      if (S) save = JSON.stringify(S);
    } catch {
      /* the error alone has to do */
    }
  note('error', { s, ...(n > 1 && { n }), ...(save && { save }) });
  flush();
}
let listens = false;
/** The game catches some errors itself and only tells the console. They belong in the log as well. */
function listen() {
  if (listens) return;
  listens = true;
  const say = console.error;
  console.error = (...a) => {
    failed(a.find(q => q instanceof Error) || a.join(' '));
    say.apply(console, a);
  };
}

const people = (L, max) => L.map(m => `${m.cls || m.kind} ${m.level || ''}:${m.hp}/${max(m)}`).join(' '),
  places = L => L.map(m => `${m.x},${m.y}`).join(' '),
  short = s => String(s || '').slice(0, 300);
/** What a conversation, a find, a lock, a note or a closed door is about. */
const about = T => {
  if (!T) return '';
  if (T.id) return `${T.id}/${T.node}`;
  const k = ['found', 'lock', 'note', 'thing', 'skills'].find(q => T[q] !== undefined);
  return k ? `${k}:${T[k]}` : '';
};
/** The state of the game in a few words and numbers. `room` is the one that the party stands in, and `page` what lies over the game. */
function gist({ S, F, page, room, trouble }) {
  if (!S) return { page, trouble };
  const T = S.talk;
  return {
    page,
    trouble,
    seed: S.seed,
    stage: S.stage,
    level: S.depth,
    room: room?.name || '',
    talk: about(T),
    // What was rolled and what was needed, and how it ended.
    roll: T?.roll ? `${T.roll.n} of ${T.roll.need}` : '',
    result: T?.said ? `${T.ok === false ? 'no' : 'yes'}: ${short(T.said)}` : '',
    gains: short(T?.gains?.join(', ')),
    says: short(S.says),
    gold: S.gold,
    potions: S.potions,
    camps: S.camps,
    party: people(S.party, maxOf),
    points: S.party.reduce((n, m) => n + (m.points || 0), 0),
    ...(F
      ? {
          round: F.round,
          goal: F.goal,
          heroes: people(F.heroes, u => u.max),
          foes: people(F.foes, u => u.max),
          at: `${places(F.heroes)} / ${places(F.foes)}`,
        }
      : { round: 0, goal: '', heroes: '', foes: '', at: '' }),
  };
}
/** How long the last picture took to draw. The rest of the time between two pictures goes to the browser and the computer. */
export function drew(ms) {
  if (!slow) return;
  slow.draw = Math.max(slow.draw, ms);
  slow.sum += ms;
}
/** Called on every frame. `ms` is how long the last one took, and `state()` gives what gist() needs, or `is` with what the 3D version has to say instead. Only what has changed is written down. */
export function watch(ms, version, settings, state) {
  if (!begun) begin(version, settings);
  now = state;
  const at = clock();
  slow.of++;
  // Nothing is drawn while the page is hidden, so the first picture after that says nothing.
  if (gone) gone = document.hidden;
  else if (ms >= 1000) note('stall', { ms: Math.round(ms) });
  else if (ms > 50) {
    slow.n++;
    slow.worst = Math.max(slow.worst, Math.round(ms));
  }
  if (at - slow.since > 20000) {
    if (slow.n > 5)
      note('slow', {
        frames: slow.n,
        of: slow.of,
        worst: slow.worst,
        draw: Math.round(slow.draw),
        mean: Math.round((slow.sum / slow.of) * 10) / 10,
      });
    slow = count(at);
  }
  if (at < asked) return;
  asked = at + 400;
  const other = Object.fromEntries(Object.entries(settings).filter(([k, v]) => set[k] !== v));
  if (Object.keys(other).length) note('settings', other);
  set = { ...settings };
  const q = state(),
    is = q.is || { ...gist(q), ...(q.pos && { pos: `${Math.round(q.pos.x)},${Math.round(q.pos.y)}` }) },
    diff = Object.fromEntries(Object.entries(is).filter(([k, v]) => was[k] !== v));
  if (Object.keys(diff).length) note('now', diff);
  was = { ...was, ...is };
  if (waits.length > 60 || (waits.length && begun + waits[0].t < at - EVERY)) flush();
}
/** What is written on a button, from the words of the last picture, or its hint. */
export function nameOf(b, words) {
  const L = (words || []).filter(q => q.x >= b.x - 1 && q.y >= b.y - 1 && q.x + q.w <= b.x + b.w + 2 && q.y < b.y + b.h);
  const s = L.slice(0, 3).map(q => q.s).join(' '); // prettier-ignore
  return s || b.s || `${Math.round(b.x)},${Math.round(b.y)}`;
}
/** What a button without words of its own stands for, such as `ab: missile` for an action in a fight, which only shows its key. */
const meaning = b =>
  b.tipKey && typeof b.tipKey === 'object'
    ? Object.entries(b.tipKey)
        .filter(([, v]) => ['string', 'number'].includes(typeof v))
        .map(([k, v]) => `${k}: ${v}`)
        .join(', ')
    : '';
let last = null;
/** The words of the last picture, for the names of buttons. */
export const heard = words => {
  last = words;
};
/** A click. `b` is the button under it, if any, and `at` the place. `more` says what it aimed at in a fight. */
export function clicked(b, at, more) {
  const is = b && meaning(b);
  if (b) note('button', { s: nameOf(b, last), ...(is && { is }) });
  else note(more ? 'tile' : 'nothing', { at: [Math.round(at.x), Math.round(at.y)], ...more });
}
if (globalThis.addEventListener) {
  addEventListener('error', e => failed(e.error || e.message));
  addEventListener('unhandledrejection', e => failed(e.reason));
}
globalThis.document?.addEventListener?.('visibilitychange', () => {
  gone = true;
  note(document.hidden ? 'away' : 'back');
  flush();
});

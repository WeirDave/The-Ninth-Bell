// A log of what somebody does while they play, so that it can be read later where the game is slow, unclear or too hard. It is switched on in the dev
// tools, only on the web page, and stays in the browser until it is saved to a file there. Nothing is ever sent anywhere.
const ON = 'ninthbell.log',
  /** One text for every few seconds. The oldest go first once there are more than this, which is many evenings. */
  MOST = 40000,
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
  slow = { n: 0, worst: 0, since: 0 };
export const recording = () => on;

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
  await store('readwrite', q => q.clear());
}
export const fileOf = (L, version) => JSON.stringify({ game: 'The Ninth Bell', kind: 'log', v: 1, version, entries: L });

// ---------- what is written down. `k` is the kind of entry and `t` the milliseconds since `begin`.
const clock = () => Math.round(performance.now());
export function note(k, o = {}) {
  if (!on) return;
  waits.push({ t: clock() - begun, k, ...o });
}
/** The first entry after the page has been opened, or after the log was switched on. */
function begin(version, settings) {
  begun = clock();
  was = {};
  asked = 0;
  slow = { n: 0, worst: 0, since: begun };
  note('begin', {
    at: new Date().toISOString(),
    version,
    size: [innerWidth, innerHeight],
    touch: matchMedia('(pointer: coarse)').matches,
    settings,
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

const people = L => L.map(m => `${m.cls || m.kind} ${m.level || ''}:${m.hp}`).join(' ');
/** The state of the game in a few words and numbers. `room` is the one that the party stands in, and `page` what lies over the game. */
export function gist({ S, F, page, room }) {
  if (!S) return { page };
  return {
    page,
    stage: S.stage,
    level: S.depth,
    room: room?.name || '',
    talk: S.talk ? `${S.talk.id}/${S.talk.node}` : '',
    gold: S.gold,
    potions: S.potions,
    camps: S.camps,
    party: people(S.party),
    points: S.party.reduce((n, m) => n + (m.points || 0), 0),
    ...(F
      ? { round: F.round, goal: F.goal, heroes: people(F.heroes), foes: people(F.foes) }
      : { round: 0, goal: '', heroes: '', foes: '' }),
  };
}
/** Called on every frame. `ms` is how long the last one took, and `state()` gives what gist() needs. Only what has changed is written down. */
export function watch(ms, version, settings, state) {
  if (!on) return;
  if (!begun) begin(version, settings);
  const at = clock();
  if (ms > 50 && ms < 1000) {
    slow.n++;
    slow.worst = Math.max(slow.worst, Math.round(ms));
  }
  if (at - slow.since > 20000) {
    if (slow.n > 5) note('slow', { frames: slow.n, worst: slow.worst });
    slow = { n: 0, worst: 0, since: at };
  }
  if (at < asked) return;
  asked = at + 400;
  const q = state(),
    now = { ...gist(q), ...(q.pos && { pos: `${Math.round(q.pos.x)},${Math.round(q.pos.y)}` }) },
    diff = Object.fromEntries(Object.entries(now).filter(([k, v]) => was[k] !== v));
  if (Object.keys(diff).length) note('now', diff);
  was = { ...was, ...now };
  if (waits.length > 60 || (waits.length && begun + waits[0].t < at - EVERY)) flush();
}
/** What is written on a button, from the words of the last picture, or its hint. */
export function nameOf(b, words) {
  const L = (words || []).filter(q => q.x >= b.x - 1 && q.y >= b.y - 1 && q.x + q.w <= b.x + b.w + 2 && q.y < b.y + b.h);
  const s = L.slice(0, 3).map(q => q.s).join(' '); // prettier-ignore
  return s || (typeof b.tip === 'string' ? b.tip : '') || b.ab || `${Math.round(b.x)},${Math.round(b.y)}`;
}
let last = null;
/** The words of the last picture, for the names of buttons. */
export const heard = words => {
  last = words;
};
/** A click. `b` is the button under it, if any, and `at` the place. `more` says what it aimed at in a fight. */
export function clicked(b, at, more) {
  if (!on) return;
  if (b) note('button', { s: nameOf(b, last) });
  else note(more ? 'tile' : 'nothing', { at: [Math.round(at.x), Math.round(at.y)], ...more });
}
if (globalThis.addEventListener) {
  addEventListener('error', e => note('error', { s: String(e.error?.stack || e.message).slice(0, 600) }));
  addEventListener('unhandledrejection', e => note('error', { s: String(e.reason?.stack || e.reason).slice(0, 600) }));
}
globalThis.document?.addEventListener?.('visibilitychange', () => {
  if (!on) return;
  note(document.hidden ? 'away' : 'back');
  flush();
});

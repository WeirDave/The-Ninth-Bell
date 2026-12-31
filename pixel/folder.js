// The save folder: a folder on the computer that the player chooses once, into which both versions of the game also write every save as a file. The browser stays the place that the game is played from, so nothing here may ever stop a game.
//
// Only browsers that let a page write into a folder have it, such as Chrome and Edge on a computer. They may want to be asked again after a restart, and only a click can do that: `how` is 'asks' then, and nothing is written until `reconnect`.
import { pack, unpack } from './keep.js';

const BEGINS = 'The Ninth Bell - ',
  LABEL = { pixel: 'Pixel', '3d': '3D' },
  /** When each file was written that this browser wrote or read last, by its name. A file with another time comes from somewhere else. */
  KNOWN = 'ninthbell.folder',
  /** An autosave is written at most this often while a game goes on. */
  EVERY = 180e3,
  MOST = 20e6;
export const canFolder = () => typeof globalThis.showDirectoryPicker === 'function' && !!globalThis.indexedDB;

let dir = null,
  how = 'off',
  trouble = '',
  files = [],
  last = -Infinity,
  /** One thing after the other, so that no file is written twice at a time. */
  line = Promise.resolve();
const waits = new Map(),
  seen = new Map();
/** Called whenever something has changed that is shown somewhere. */
export const folder = {
  told: () => {},
  /** 'off', 'ready', 'asks' or 'lost'. */
  get how() {
    return how;
  },
  get name() {
    return dir?.name || '';
  },
  /** What went wrong last, in words, or ''. */
  get trouble() {
    return trouble;
  },
  /** What lies in it, the newest first: { file, kind, seed, part, name, level, place, when, text }. */
  get files() {
    return how === 'ready' ? files : [];
  },
};
const next = f => (line = line.then(f, f).catch(e => console.error(e)));

// ---------- the browser remembers which folder it is
let base = null;
function store(mode, f) {
  base ||= new Promise((ok, no) => {
    const q = indexedDB.open('ninthbell.folder', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('folder');
    q.onsuccess = () => ok(q.result);
    q.onerror = () => no(q.error);
  });
  return base.then(
    db =>
      new Promise((ok, no) => {
        const t = db.transaction('folder', mode),
          q = f(t.objectStore('folder'));
        t.oncomplete = () => ok(q?.result ?? null);
        t.onerror = t.onabort = () => no(t.error);
      }),
  );
}
const RW = { mode: 'readwrite' };
const known = () => {
  try {
    return JSON.parse(localStorage.getItem(KNOWN)) || {};
  } catch {
    return {};
  }
};
function know(file, when) {
  try {
    localStorage.setItem(KNOWN, JSON.stringify({ ...known(), [file]: when }));
  } catch {
    /* full: then the next one is taken for a stranger's, and only copied once more than needed */
  }
}
function failed(e) {
  console.warn(e);
  if (e?.name === 'NotAllowedError') how = 'asks';
  else if (e?.name === 'NotFoundError') {
    how = 'lost';
    trouble = `The save folder "${dir?.name}" was not found.`;
  } else trouble = 'The save folder could not be written to.';
  folder.told();
}
/** Finds the folder from last time, when the game starts. */
export const wakeFolder = () =>
  next(async () => {
    if (!canFolder()) return;
    dir = await store('readonly', q => q.get('dir'));
    if (!dir) return;
    how = (await dir.queryPermission(RW)) === 'granted' ? 'ready' : 'asks';
    folder.told();
    if (how === 'ready') await read();
  });
/** Lets the player choose a folder. This and `reconnect` have to be called straight from a click. Returns whether there is one now. */
export async function chooseFolder() {
  let d;
  try {
    d = await globalThis.showDirectoryPicker({ id: 'ninthbell-saves', mode: 'readwrite', startIn: 'documents' });
  } catch (e) {
    if (e?.name !== 'AbortError') {
      trouble = 'The browser did not open that folder.';
      folder.told();
    }
    return false;
  }
  dir = d;
  await store('readwrite', q => q.put(d, 'dir')).catch(e => console.warn(e)); // Without it, the folder is only forgotten with the page.
  return ready();
}
export async function reconnect() {
  if (!dir) return false;
  try {
    if ((await dir.requestPermission(RW)) !== 'granted') return false;
  } catch (e) {
    failed(e);
    return false;
  }
  return ready();
}
async function ready() {
  how = 'ready';
  trouble = '';
  last = -Infinity;
  await next(read);
  return how === 'ready';
}
/** Writes there no more. The files stay where they are. */
export async function leaveFolder() {
  dir = null;
  how = 'off';
  trouble = '';
  files = [];
  waits.clear();
  folder.told();
  await store('readwrite', q => q.delete('dir')).catch(e => console.warn(e));
}

// ---------- reading
/** What a file holds, or null if it is none of the game's. */
export function describe(file, text) {
  for (const kind of Object.keys(LABEL)) {
    const { saves } = unpack(kind, text);
    if (!saves?.info) continue;
    try {
      const q = JSON.parse(saves.info);
      return {
        file,
        kind,
        text,
        seed: q.seed,
        part: String(q.part),
        name: String(q.name),
        level: +q.level || 1,
        place: String(q.place),
        when: +q.when || 0,
      };
    } catch {
      return null;
    }
  }
  return null;
}
async function read() {
  if (how !== 'ready') return;
  const L = [];
  try {
    for await (const h of dir.values()) {
      if (h.kind !== 'file' || !h.name.startsWith(BEGINS) || !h.name.endsWith('.txt')) continue;
      try {
        const f = await h.getFile(),
          mark = `${f.lastModified}:${f.size}`,
          was = seen.get(h.name);
        if (was?.mark === mark) {
          if (was.q) L.push(was.q);
          continue;
        }
        const q = f.size <= MOST ? describe(h.name, await f.text()) : null;
        seen.set(h.name, { mark, q });
        if (q) L.push(q);
      } catch (e) {
        console.warn(e); // This one is being written by somebody else, or is locked.
      }
    }
  } catch (e) {
    failed(e);
    return;
  }
  files = L.sort((a, b) => b.when - a.when);
  folder.told();
}
export const readFolder = () => next(read);
/** The autosave of this game in the folder, if it is newer than `when` and was not written or seen by this browser: the game has gone on somewhere else. */
export function newerThan(kind, seed, when) {
  const K = known();
  return folder.files.find(q => q.kind === kind && q.part === 'auto' && q.seed === seed && q.when > when && K[q.file] !== q.when) || null;
}
/** The player has seen it and has decided, whether for it or against it. */
export const settled = q => know(q.file, q.when);

// ---------- writing
const PARTS = { auto: 'Autosave', 1: 'Save 1', 2: 'Save 2', 3: 'Save 3' };
export function nameFor({ kind, seed, name, part }) {
  const who = String(name || '')
    .replace(/[^\p{L}\p{N} '-]/gu, '')
    .trim();
  return `${BEGINS}${LABEL[kind]} - ${who || 'Somebody'} (${(seed >>> 0).toString(36)}) - ${PARTS[part]}.txt`;
}
async function put(file, text) {
  const w = await (await dir.getFileHandle(file, { create: true })).createWritable();
  await w.write(text);
  await w.close();
}
async function write(q) {
  if (how !== 'ready') return;
  const { kind, saves, ...info } = q,
    file = nameFor(q),
    text = pack(kind, { ...saves, info: JSON.stringify(info) });
  try {
    let old = null;
    try {
      const f = await (await dir.getFileHandle(file)).getFile();
      if (f.size <= MOST) old = { text: await f.text() };
    } catch (e) {
      if (e?.name !== 'NotFoundError') throw e;
      await dir.values().next(); // Whether only the file is missing, or the whole folder.
    }
    const was = old && describe(file, old.text);
    // Somebody else has written it: another computer that shares the folder. It is kept under a name of its own.
    if (was && known()[file] !== was.when) {
      if (was.when > q.when) return; // The player is asked about that one first: see `newerThan`.
      const d = new Date(was.when),
        two = n => String(n).padStart(2, '0');
      await put(
        file.replace(
          /\.txt$/,
          ` (other computer, ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}.${two(d.getMinutes())}).txt`,
        ),
        old.text,
      );
    }
    await put(file, text);
    know(file, q.when);
    trouble = '';
  } catch (e) {
    failed(e);
  }
}
/** Takes over a save: { kind, seed, part, name, level, place, when, saves }. One that the player makes is written at once, and an autosave when there is time. */
export function mirror(q) {
  if (how === 'off') return;
  waits.set(q.kind + q.seed + q.part, q);
  if (q.part !== 'auto' || Date.now() - last > EVERY) flushFolder();
}
/** Writes what is waiting: when a game is left, and when the page is hidden or closed. */
export function flushFolder() {
  if (how !== 'ready' || !waits.size) return line;
  last = Date.now();
  const L = [...waits.values()];
  waits.clear();
  return next(async () => {
    for (const q of L) await write(q);
    await read();
  });
}

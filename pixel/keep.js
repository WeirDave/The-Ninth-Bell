// Saved games outside the page: asking the browser to hold on to them, and copies of them in a file. Both versions of the game use this.
//
// A file: { game, kind, v, saves }. `kind` says which version of the game it belongs to, and `saves` holds the texts as they lie in the browser.
const GAME = 'The Ninth Bell';
export const PIXEL = 'pixel',
  DEEP = '3d';
/** Far more than a browser lets a page store, so that a film picked by mistake is not read into memory. */
const MOST = 20e6;

let asked = false;
/** Asks the browser not to clear the saves by itself when it runs out of room. It may refuse, and an old one cannot be asked. */
export function holdOn() {
  if (asked) return;
  asked = true;
  try {
    navigator.storage?.persist?.()?.catch?.(() => {});
  } catch {
    /* not every browser has it */
  }
}

export const pack = (kind, saves) => JSON.stringify({ game: GAME, kind, v: 1, saves });
/** What a file holds: { saves }, or { why } for a file that is of no use here. */
export function unpack(kind, text) {
  let q = null;
  try {
    q = JSON.parse(text);
  } catch {
    /* not one of ours */
  }
  if (q?.game !== GAME || !q.saves || typeof q.saves !== 'object') return { why: 'This file holds no saved game.' };
  if (q.kind !== kind)
    return { why: kind === PIXEL ? 'This file belongs to the 3D version.' : 'This file does not belong to the 3D version.' };
  return { saves: Object.fromEntries(Object.entries(q.saves).filter(([, t]) => typeof t === 'string')) };
}
/** The name of a file, with the day in it. It ends in .txt, because browsers refuse to share a file that ends in .json. Whatever a file system may refuse is left out of the name of the hero. */
export function fileName(hero, d = new Date()) {
  const n = String(hero || '')
      .replace(/[^\p{L}\p{N} '-]/gu, '')
      .trim(),
    two = x => String(x).padStart(2, '0');
  return `${[GAME, n, `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`].filter(Boolean).join(' - ')}.txt`;
}
/** The same with the time as well, so that two of one day are told apart, with a dot because Windows allows no colon in a name. */
export function timedName(what, d = new Date()) {
  const two = x => String(x).padStart(2, '0');
  return fileName(what, d).replace(/\.txt$/, ` ${two(d.getHours())}.${two(d.getMinutes())}.txt`);
}
/** The name of a file with saved games, which says that it is a backup. */
export const backupName = (hero, d) => timedName(['Backup', hero].filter(Boolean).join(' - '), d);
/** Hands a file to the browser, which puts it with the downloads. */
export function download(name, text) {
  const a = document.createElement('a'),
    url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000); // Some browsers fetch it only after the question where to put it.
}
/** Whether this browser can ask where to put a file. */
export const canAsk = () => !!globalThis.showSaveFilePicker;
/** Asks where to put a file and writes it there. A browser that cannot ask puts it with its downloads. It has to be called straight from a click or a tap. Returns what became of it, for `outcome`. */
export async function save(name, text) {
  if (canAsk()) {
    let to = null;
    try {
      to = await globalThis.showSaveFilePicker({
        id: 'ninthbell', // The browser remembers the folder under this name.
        suggestedName: name,
        types: [{ description: GAME, accept: { 'text/plain': ['.txt'] } }],
      });
    } catch (e) {
      if (e?.name === 'AbortError') return 'none';
      /* a page inside another one may not ask */
    }
    if (to)
      try {
        const w = await to.createWritable();
        await w.write(text);
        await w.close();
        return 'there';
      } catch (e) {
        console.error(e); // Some folders of a phone can be chosen but not written to.
      }
  }
  download(name, text);
  return 'downloads';
}
/** What to tell the player about it. */
export const outcome = how =>
  ({ there: 'The file is saved.', none: 'No file was saved.', downloads: 'The file is with the downloads of the browser.' })[how];
const toShare = (name, text) => new File([text], name, { type: 'text/plain' });
/** Whether this browser can hand a file to the share menu of the device. */
export function canShare() {
  try {
    return !!navigator.share && !!navigator.canShare?.({ files: [toShare('a.txt', '{}')] });
  } catch {
    return false;
  }
}
/** Opens the share menu with a file. It has to be called straight from a click or a tap. Returns false if the browser refuses, but not if the player only closes the menu. */
export async function share(name, text) {
  try {
    await navigator.share({ files: [toShare(name, text)] });
    return true;
  } catch (e) {
    return e?.name === 'AbortError';
  }
}
let picker = null; // Held here, because a browser may throw away an input that nothing refers to while its window is open.
/** Lets the player pick a file, and passes on its text, or null if it cannot be read. */
export function pick(then) {
  picker = document.createElement('input');
  picker.type = 'file';
  picker.accept = '.json,.txt,application/json,text/plain'; // Up to version 4.109.1, saved files ended in .json.
  picker.onchange = async e => {
    const f = e.target.files?.[0];
    if (!f) return;
    let t = null;
    try {
      if (f.size <= MOST) t = await f.text();
    } catch {
      /* moved or locked */
    }
    then(t);
  };
  picker.click();
}
/** A saved game from a file without the signs that make up HTML. The 3D version puts names from it into its pages, and a file can come from anybody. */
export function plain(q) {
  const s = t => t.replace(/[<>]/g, '').replace(/"/g, '”');
  return typeof q === 'string'
    ? s(q)
    : Array.isArray(q)
      ? q.map(plain)
      : q && typeof q === 'object'
        ? Object.fromEntries(Object.entries(q).map(([k, v]) => [s(k), plain(v)]))
        : q;
}

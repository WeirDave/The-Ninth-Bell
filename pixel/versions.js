// Whether there is a newer version, and how to update on this computer. It draws nothing, so both versions of the game use it.
const REPO = 'WeirDave/The-Ninth-Bell',
  KEY = 'ninthbell.pixel.update',
  HOUR = 36e5;
export const PAGE = `https://github.com/${REPO}/releases/latest`,
  LIST = `https://api.github.com/repos/${REPO}/releases?per_page=30`;
/** A copy on disk asks GitHub, and is updated by hand. */
export const onDisk = () => typeof location === 'object' && location.protocol === 'file:';
/** The web page only has to be loaded again. It asks the page itself, where build/site.mjs puts the version into a file, and never GitHub. */
export const web = () =>
  typeof location === 'object' && /^https?:$/.test(location.protocol) && !!globalThis.document?.documentElement?.dataset?.beside;
const HERE = '../version.json';
// Put in by build.mjs. The tests read the source files, which have no version.
export const VERSION_NOW = typeof VERSION === 'string' ? VERSION : globalThis.testVersion || '';

const parts = v => (/^v?\d+\.\d+\.\d+$/.test(v) ? v.replace('v', '').split('.').map(Number) : null);
/** Above 0 if `a` is newer than `b`. */
export function compare(a, b) {
  const A = parts(a),
    B = parts(b);
  if (!A || !B) return 0;
  const i = A.findIndex((n, j) => n !== B[j]);
  return i < 0 ? 0 : A[i] - B[i];
}
/** The letters of the game are plain ones, and everything else would leave a gap. */
const plain = s =>
  s
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s*[–—]\s*/g, ' - ')
    .replace(/[^ -~]/g, '')
    .trim();
/** What GitHub answers, as versions with the first line of their notes, newest first. */
export function read(answer) {
  if (!Array.isArray(answer)) return [];
  return answer
    .filter(r => r && !r.draft && !r.prerelease && parts(String(r.tag_name)))
    .map(r => ({ v: String(r.tag_name).replace('v', ''), s: plain(/^\s*# ([^\r\n]+)/.exec(r.body || '')?.[1] || '').slice(0, 200) }))
    .sort((a, b) => compare(b.v, a.v));
}

/** What is kept between starts: when GitHub was last asked, whether it answered, and the versions it named. */
function kept() {
  try {
    const q = JSON.parse(localStorage.getItem(KEY));
    return {
      at: +q.at || 0,
      bad: !!q.bad,
      list: Array.isArray(q.list) ? q.list.filter(r => parts(String(r?.v)) && typeof r.s === 'string') : [],
    };
  } catch {
    return { at: 0, bad: false, list: [] };
  }
}
let list = [];
/** The versions newer than this one. */
export const newer = () => list.filter(r => compare(r.v, VERSION_NOW) > 0);
/** What the web page says it holds now. Without an answer, what was known stays. */
async function here() {
  try {
    const r = await fetch(HERE, { cache: 'no-store' }),
      v = r.ok && String((await r.json())?.version);
    if (v && parts(v)) list = [{ v, s: '' }];
  } catch {
    /* no internet */
  }
}
/** Asks GitHub, at most once an hour, or half an hour after it could not be reached. Without an answer, nothing is said and what was known stays. */
export async function check(on) {
  if (web()) return here();
  if (!on || !onDisk() || !VERSION_NOW) {
    list = [];
    return;
  }
  const q = kept(),
    age = Date.now() - q.at;
  list = q.list;
  if (age >= 0 && age < (q.bad ? HOUR / 2 : HOUR)) return;
  let L = null;
  try {
    const r = await fetch(LIST);
    if (r.ok) L = read(await r.json());
  } catch {
    /* no internet */
  }
  if (L) list = L;
  try {
    localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), bad: !L, list }));
  } catch {
    /* private window */
  }
}

/** The folder this copy lies in, as the file manager of the computer writes it, or ''. */
export function folder() {
  try {
    const p = decodeURIComponent(location.pathname).replace(/\/[^/]*$/, '');
    return /^\/[A-Za-z]:/.test(p) ? p.slice(1).replace(/\//g, '\\') : location.host ? `\\\\${location.host}${p.replace(/\//g, '\\')}` : p;
  } catch {
    return '';
  }
}
/** How the updater is started on this computer, or '' where there is none, as on a phone. */
function starter() {
  const s = navigator.userAgent || '';
  if (/windows/i.test(s)) return 'Double-click "Update The Ninth Bell". It downloads and checks the new version.';
  if (/macintosh/i.test(s))
    return 'Double-click "Update The Ninth Bell.command". If macOS refuses to open it, go to "System Settings", then "Privacy & Security", and click "Open Anyway".';
  return /linux/i.test(s) && !/android/i.test(s)
    ? 'Right-click "Update The Ninth Bell.sh" and choose "Run as a Program", or run it in a terminal.'
    : '';
}
export const steps = () =>
  starter()
    ? [
        'Close the game. It is already saved.',
        `Open its folder${folder() ? `: ${folder()}` : '.'}`,
        starter(),
        'Start the game the same way as before.',
      ]
    : [
        'Download the ZIP from the release page and extract it.',
        `Put the new files in place of the old ones${folder() ? ` in ${folder()}` : '.'}`,
        'Open the game the same way as before.',
      ];

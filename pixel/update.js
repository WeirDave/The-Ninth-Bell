// News of a newer version, for copies that are opened from disk: the check, the line on the title, and the screen that says how to update.
// The page cannot replace its own file, so the installing is done by "Update The Ninth Bell", which lies beside it.
import { W, H, CR, DIM, GOLD, OR, big, inBox, mid, panel, button, rect, short, text, touch, tw, wash, wideButton, wrap } from './draw.js';
import { SFX } from './sound.js';

const REPO = 'WeirDave/The-Ninth-Bell', KEY = 'ninthbell.pixel.update', HOUR = 36e5, ROWS = 5;
export const PAGE = `https://github.com/${REPO}/releases/latest`, LIST = `https://api.github.com/repos/${REPO}/releases?per_page=30`;
/** Only a copy on disk can be out of date. The web page is always the latest release, and never asks. */
export const onDisk = () => typeof location === 'object' && location.protocol === 'file:';
// Put in by build.mjs. The tests read the source files, which have no version.
export const VERSION_NOW = typeof VERSION === 'string' ? VERSION : globalThis.testVersion || '';

const parts = v => /^v?\d+\.\d+\.\d+$/.test(v) ? v.replace('v', '').split('.').map(Number) : null;
/** Above 0 if `a` is newer than `b`. */
export function compare(a, b) { const A = parts(a), B = parts(b); if (!A || !B) return 0; const i = A.findIndex((n, j) => n !== B[j]); return i < 0 ? 0 : A[i] - B[i]; }
/** The letters of the game are plain ones, and everything else would leave a gap. */
const plain = s => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s*[–—]\s*/g, ' - ').replace(/[^ -~]/g, '').trim();
/** What GitHub answers, as versions with the first line of their notes, newest first. */
export function read(answer) {
  if (!Array.isArray(answer)) return [];
  return answer.filter(r => r && !r.draft && !r.prerelease && parts(String(r.tag_name))).map(r => ({ v: String(r.tag_name).replace('v', ''), s: plain(/^\s*# ([^\r\n]+)/.exec(r.body || '')?.[1] || '').slice(0, 200) })).sort((a, b) => compare(b.v, a.v));
}

/** What is kept between starts: when GitHub was last asked, whether it answered, and the versions it named. */
function kept() { try { const q = JSON.parse(localStorage.getItem(KEY)); return { at: +q.at || 0, bad: !!q.bad, list: Array.isArray(q.list) ? q.list.filter(r => parts(String(r?.v)) && typeof r.s === 'string') : [] }; } catch { return { at: 0, bad: false, list: [] }; } }
let list = [];
/** The versions newer than this one. */
export const newer = () => list.filter(r => compare(r.v, VERSION_NOW) > 0);
/** Asks GitHub, at most once an hour, or half an hour after it could not be reached. Without an answer, nothing is said and what was known stays. */
export async function check(on) {
  if (!on || !onDisk() || !VERSION_NOW) { list = []; return; }
  const q = kept(), age = Date.now() - q.at; list = q.list; if (age >= 0 && age < (q.bad ? HOUR / 2 : HOUR)) return;
  let L = null; try { const r = await fetch(LIST); if (r.ok) L = read(await r.json()); } catch { /* no internet */ }
  if (L) list = L;
  try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), bad: !L, list })); } catch { /* private window */ }
}

/** Whether the screen covers the title. Called without a value, it only says so. */
let open = false; export const news = v => { const was = open; if (v !== undefined && v !== was) { open = v; SFX.tick(); } return was; };
/** The line under the buttons of the title. */
export function drawNews(y) {
  const n = newer()[0]; if (!n) return;
  const s = `Version ${n.v} is out. ${touch ? 'Tap' : 'Click'} here to update.`, w = tw(s) + 16, x = (W - w) >> 1, h = inBox({ x, y: y - 4, w, h: 16 });
  if (h) rect(x, y - 4, w, 15, '#2a1e30'); mid(W / 2, y, s, h ? CR : GOLD); button(x, y - 4, w, 16, () => news(true));
}
/** The folder this copy lies in, as the file manager of the computer writes it, or ''. */
export function folder() {
  try { const p = decodeURIComponent(location.pathname).replace(/\/[^/]*$/, ''); return /^\/[A-Za-z]:/.test(p) ? p.slice(1).replace(/\//g, '\\') : location.host ? `\\\\${location.host}${p.replace(/\//g, '\\')}` : p; } catch { return ''; }
}
/** How the updater is started on this computer, or '' where there is none, as on a phone. */
function starter() {
  const s = navigator.userAgent || '';
  if (/windows/i.test(s)) return 'Double-click "Update The Ninth Bell". It downloads and checks the new version.';
  if (/macintosh/i.test(s)) return 'Double-click "Update The Ninth Bell.command". If macOS refuses to open it, go to "System Settings", then "Privacy & Security", and click "Open Anyway".';
  return /linux/i.test(s) && !/android/i.test(s) ? 'Right-click "Update The Ninth Bell.sh" and choose "Run as a Program", or run it in a terminal.' : '';
}
export const steps = () => starter()
  ? ['Close the game. It is already saved.', `Open its folder${folder() ? `: ${folder()}` : '.'}`, starter(), 'Start the game the same way as before.']
  : ['Download the ZIP from the release page and extract it.', `Put the new files in place of the old ones${folder() ? ` in ${folder()}` : '.'}`, 'Open the game the same way as before.'];
/** A path has no spaces to break at where it is too long, so it is cut wherever the line ends. */
function lines(s, w) { return wrap(s, w).flatMap(l => { const L = []; while (tw(l) > w) { let n = l.length; while (tw(l.slice(0, n)) > w) n--; L.push(l.slice(0, n)); l = l.slice(n); } return [...L, l]; }); }
export function drawUpdate() {
  const N = newer(); if (!N.length) { open = false; return; }
  wash(); big(W / 2, 10, `Version ${N[0].v} is out`, '#ffd860', 2); mid(W / 2, 33, `This is version ${VERSION_NOW}. Saved games and settings stay as they are.`, DIM);
  const more = N.length > ROWS, L = N.slice(0, more ? ROWS - 1 : ROWS), h = 22 + (L.length + more) * 12; panel(16, 46, 448, h, '#5c4a46'); text(24, 53, 'What is new', OR);
  L.forEach((r, i) => { text(24, 66 + i * 12, r.v, GOLD); text(66, 66 + i * 12, short(r.s || 'See the release page', 390), CR); });
  if (more) text(66, 66 + L.length * 12, `and ${N.length - L.length} more, on the release page`, DIM);
  let y = 46 + h + 9; text(24, y, 'How to update', OR); y += 13;
  steps().forEach((s, i) => { text(24, y, `${i + 1}.`, GOLD); lines(s, 420).slice(0, 3).forEach(l => { text(38, y, l); y += 11; }); y += 2; });
  wideButton(W / 2 - 114, H - 30, 110, 'Release page', () => { SFX.tick(); window.open(PAGE, '_blank', 'noopener,noreferrer'); }); wideButton(W / 2 + 4, H - 30, 110, 'Done', () => news(false));
}

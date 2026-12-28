// What a screen reader is told. The game is one painted picture, which it cannot read, so the words also go into a list beside the picture that nobody sees.
// Conversations, notes, messages and the record of a fight are told as they come. Any other screen is read out when it opens, and after that only what is new on it.

const region = document.getElementById('say'),
  KEPT = 30,
  LONG = 1600;
/** Adds one message. Older ones are taken away, as nobody goes back to them. */
export function tell(s) {
  s = String(s ?? '').trim();
  if (!s || typeof region?.append !== 'function') return;
  const q = document.createElement('div');
  q.textContent = s;
  region.append(q);
  while (region.children?.length > KEPT) region.children[0].remove();
}
/** Words as they stand on the screen, as { x, y, s }, joined to sentences: a line right below another one in the same colour goes on with it. */
export function sentences(L) {
  let out = '',
    last = null;
  const goesOn = q => {
    const d = q.y - last.y,
      k = (q.h || 9) / 9;
    return d > 7 && d < 13 * k && Math.abs(q.x - last.x) < 2 && q.c === last.c && q.bold === last.bold;
  };
  for (const q of L) {
    // The key on a button is said first, and its word whole: "(J)ournal" is "J, Journal".
    const s = q.s
      .replace(/^\((\S{1,5})\)( ?)/, (_, c, gap) => (gap ? `${c}, ` : `${c}, ${c}`))
      .replace(/ {2,}/g, ', ')
      .trim();
    if (!s || (last && s === last.t)) continue;
    out += !out ? s : goesOn(q) ? ' ' + s : (/[.?!:,]$/.test(out) ? ' ' : '. ') + s;
    last = { ...q, t: s };
    if (out.length > LONG) break;
  }
  return out;
}
let want = null,
  known = new Set(),
  was = '',
  calm = 0;
/** Asks for what is new on the screen, or for all of it if the screen itself is `fresh`. It is told once the picture has come to rest, so that rolling dice are not read out. */
export function readOut(fresh = false) {
  if (fresh) known = new Set();
  want = { n: 0 };
  calm = 0;
}
export const waiting = () => !!want;
/** The screen has gone before it was read out. */
export const never = () => {
  want = null;
};
/** Hears the words of every frame while something is wanted. The row of the party at the bottom is left out. */
export function hear(words) {
  if (!want) return;
  const s = words.map(q => q.s).join('|');
  calm = s === was ? calm + 1 : 0;
  was = s;
  if (++want.n > 400) want = null;
  if (calm < 5 || !want) return;
  want = null;
  const L = words.filter(q => q.y < 227 && !known.has(q.s));
  known = new Set(words.map(q => q.s));
  tell(sentences(L));
}
let ringed = '';
/** The button with the ring round it, by the words on it. It is told again if they change. */
export function tellRing(b, words) {
  if (!b) {
    ringed = '';
    return;
  }
  const L = words.filter(q => q.x >= b.x - 1 && q.y >= b.y - 1 && q.x + q.w <= b.x + b.w + 1 && q.y < b.y + b.h),
    s = sentences(L) || (b.w === 14 && b.h === 14 ? 'Sound on or off' : 'Button'),
    k = [b.x, b.y, s].join();
  if (k !== ringed) {
    ringed = k;
    tell(s);
  }
}

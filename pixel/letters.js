// The letters. The font in art.js has those of English, and the ones with accents are put together from them here, so that names from other languages can be written.
import { FONT } from './art.js';

/** An accent as columns of dots, for the two rows above a small letter. Those below a letter lie in the last row. */
const MARKS = {
  '\u0300': [1, 2],
  '\u0301': [2, 1],
  '\u0302': [2, 1, 2],
  '\u0303': [2, 1, 2, 1],
  '\u0304': [1, 1, 1],
  '\u0306': [1, 2, 1],
  '\u0307': [1],
  '\u0308': [1, 0, 1],
  '\u030a': [3, 3],
  '\u030b': [2, 1, 0, 2, 1],
  '\u030c': [1, 2, 1],
  '\u0327': [128, 128],
  '\u0328': [128, 128],
  '\u0326': [128],
};
/** Letters that are no other letter with an accent. */
const OWN = {
  ß: [0x7e, 1, 0x49, 0x36],
  æ: [0x20, 0x54, 0x54, 0x38, 0x54, 0x54, 0x18],
  Æ: [0x7c, 0x12, 0x11, 0x7f, 0x49, 0x49, 0x41],
  œ: [0x38, 0x44, 0x44, 0x38, 0x54, 0x54, 0x18],
  Œ: [0x3e, 0x41, 0x41, 0x7f, 0x49, 0x49, 0x41],
  ø: [0x38, 0x64, 0x54, 0x4c, 0x38],
  Ø: [0x7e, 0x51, 0x49, 0x45, 0x3f],
  ł: [0x51, 0x7f, 0x44],
  Ł: [0x10, 0x7f, 0x48, 0x44, 0x40],
  đ: [0x38, 0x44, 0x44, 0x2a, 0x7f, 2],
  Đ: [8, 0x7f, 0x49, 0x41, 0x22, 0x1c],
  Ð: [8, 0x7f, 0x49, 0x41, 0x22, 0x1c],
  ð: [0x30, 0x4a, 0x4b, 0x4e, 0x39],
  þ: [0xff, 0x24, 0x24, 0x24, 0x18],
  Þ: [0x7f, 0x22, 0x22, 0x22, 0x1c],
  ı: [0x44, 0x7c, 0x40],
};
function plain(c) {
  const b = FONT[c.charCodeAt(0) - 32];
  if (!b || c === ' ') return null;
  const L = b.match(/../g).map(q => parseInt(q, 16));
  while (L.length && !L[0]) L.shift();
  while (L.length && !L.at(-1)) L.pop();
  return L.length ? L : null;
}
/** A capital letter is seven rows high and would leave no room for an accent, so two rows are taken out of it. */
const lower = b => [0, 2, 3, 4, 6].reduce((n, from, to) => n | (((b >> from) & 1) << (to + 2)), 0);
/** The columns of a letter, or null if there is no picture of it. There is no room for two accents. */
export function shape(c) {
  if (OWN[c]) return OWN[c];
  const [a, ...marks] = c.normalize('NFD');
  let L = plain(a);
  if (!L || !marks.length) return L;
  if (!marks.every(m => MARKS[m]) || marks.length > 1) return null;
  const above = marks.some(m => m < '\u0326');
  if (above) L = /[A-Z]/.test(a) ? L.map(lower) : 'ij'.includes(a) ? L.map(b => b & ~3) : L;
  L = [...L];
  for (const m of marks) {
    const M = MARKS[m];
    while (L.length < M.length) L = [0, ...L, 0];
    const at = Math.ceil((L.length - M.length) / 2);
    M.forEach((b, i) => {
      L[at + i] |= b;
    });
  }
  return L;
}
/** A name as it can be written here. A letter without a picture gives up its accent, and what is no letter of ours is left out. */
export const nameable = s =>
  [...s.normalize('NFC').replace(/[\u2018\u2019]/g, "'")]
    .map(c => (/^[A-Za-z' -]$/.test(c) || (/\p{L}/u.test(c) && shape(c)) ? c : (c.normalize('NFD').match(/^[A-Za-z]/) || [''])[0]))
    .join('');

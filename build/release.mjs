// Gives the next release its number. A change for players comes with a note in docs/releases/next/, and nobody writes a version by hand:
// several pull requests are often open at once, and each of them would take the same number.
// `small-thing.fix.md` is a correction, and any other `big-thing.md` is something new.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const NOTES = 'docs/releases';
const TITLE = /^# +(\S.*)$/;

/** The notes that wait for a release, in the order of their names. */
export function waiting(root = '.') {
  const dir = path.join(root, NOTES, 'next');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter(f => f.endsWith('.md'))
    .sort()
    .map(file => {
      const text = fs.readFileSync(path.join(dir, file), 'utf8').replace(/\r\n/g, '\n').trim(),
        title = text.split('\n')[0].match(TITLE)?.[1].trim();
      if (!title || !text.includes('\n'))
        throw new Error(`${NOTES}/next/${file} needs "# " and a title in its first line, and text below it`);
      return { file, title, text, fix: file.endsWith('.fix.md') };
    });
}
/** The number after `version`: a new second part if there is anything new, and otherwise a new third part. */
export function following(version, notes) {
  const [a, b, c] = version.split('.').map(Number);
  return notes.every(n => n.fix) ? `${a}.${b}.${c + 1}` : `${a}.${b + 1}.0`;
}
export const titleOf = notes => notes.map(n => n.title).join(' · ');
/** One note stays as it is. Several become one, each under its own title. */
export function together(notes) {
  if (notes.length === 1) return notes[0].text + '\n';
  return [`# ${titleOf(notes)}`, ...notes.map(n => n.text.replace(/^(#+ )/gm, '#$1'))].join('\n\n') + '\n';
}
/** Writes the number into package.json and package-lock.json and makes the waiting notes those of the release. Nothing else in the two files changes. */
export function stamp(root = '.') {
  const notes = waiting(root),
    file = f => path.join(root, f),
    read = f => fs.readFileSync(file(f), 'utf8'),
    old = JSON.parse(read('package.json')).version;
  if (!notes.length) return { version: old, title: '' };
  const version = following(old, notes),
    to = file(`${NOTES}/v${version}.md`);
  if (fs.existsSync(to)) throw new Error(`There is already a note for v${version}`);
  // The version of the game is the first in package.json, and the first two in package-lock.json.
  for (const [f, times] of [
    ['package.json', 1],
    ['package-lock.json', 2],
  ]) {
    let s = read(f),
      n = 0;
    s = s.replace(/"version": "[^"]*"/g, m => (n++ < times ? `"version": "${version}"` : m));
    fs.writeFileSync(file(f), s);
  }
  fs.writeFileSync(to, together(notes));
  for (const n of notes) fs.rmSync(file(`${NOTES}/next/${n.file}`));
  return { version, title: titleOf(notes) };
}
// node build/release.mjs          checks the notes that wait and prints how many there are
// node build/release.mjs stamp    makes them a release and prints its version and its title, on two lines
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === 'stamp') {
    const { version, title } = stamp();
    console.log(version + '\n' + title);
  } else console.log(waiting().length);
}

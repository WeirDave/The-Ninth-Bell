// The note of a release, with the notes of versions before it that were never published.
// A release is lost when the workflow files change on main while it is being tested: GitHub
// then refuses the tag. Its changes go out with the next version, and its note has to follow.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const parts = v => v.replace(/^v/, '').split('.').map(Number);
const order = (a, b) => {
  const p = parts(a),
    q = parts(b);
  return p[0] - q[0] || p[1] - q[1] || p[2] - q[2];
};
const isVersion = v => /^v\d+\.\d+\.\d+$/.test(v);

/** `tags`: every tag of the repository. Only versions after the last published one are missing; an older gap was dealt with by the release that followed it. */
export function missing(version, tags, notes) {
  const last = tags
    .filter(t => isVersion(t) && order(t, version) < 0)
    .sort(order)
    .at(-1);
  if (!last) return [];
  return notes
    .filter(n => isVersion(n) && order(n, last) > 0 && order(n, version) < 0)
    .sort(order)
    .reverse();
}
export function note(version, tags, dir) {
  const read = v => fs.readFileSync(path.join(dir, v + '.md'), 'utf8').trim(),
    all = fs
      .readdirSync(dir)
      .filter(f => f.endsWith('.md'))
      .map(f => f.slice(0, -3));
  const old = missing(version, tags, all).map(v => read(v).replace(/^#/gm, '##').replace(/^## /, `## Also in this release, from ${v}: `));
  return [read(version), ...old].join('\n\n') + '\n';
}
// node build/note.mjs vX.Y.Z < tags > note.md
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  process.stdout.write(note(process.argv[2], fs.readFileSync(0, 'utf8').split(/\s+/), 'docs/releases'));

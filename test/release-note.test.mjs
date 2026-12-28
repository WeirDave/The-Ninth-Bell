// The note that is published with a release.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { missing, note } from '../build/note.mjs';

test('only the versions between the last published one and this one are missing', () => {
  const notes = ['v3.9.0', 'v3.18.0', 'v3.19.0', 'v3.20.0', 'v3.20.1', 'v3.21.0', 'draft'];
  assert.deepEqual(missing('v3.20.0', ['v3.9.0', 'v3.18.0'], notes), ['v3.19.0']);
  assert.deepEqual(missing('v3.21.0', ['v3.18.0', 'other'], notes), ['v3.20.1', 'v3.20.0', 'v3.19.0']);
  assert.deepEqual(missing('v3.21.0', ['v3.9.0', 'v3.18.0', 'v3.20.1'], notes), [], 'an older gap stays closed');
  assert.deepEqual(missing('v3.20.0', [], notes), []);
});

test('a missing note follows the one of the release, one heading lower', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ninthbell-note-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const [v, s] of [
    ['v1.0.0', 'Old'],
    ['v1.1.0', 'Lost'],
    ['v1.2.0', 'New'],
  ])
    fs.writeFileSync(path.join(dir, v + '.md'), `# ${s}\n\n## What changed\n\n- ${s} thing\n`);
  assert.equal(note('v1.2.0', ['v1.0.0', 'v1.1.0'], dir), '# New\n\n## What changed\n\n- New thing\n');
  assert.equal(
    note('v1.2.0', ['v1.0.0'], dir),
    '# New\n\n## What changed\n\n- New thing\n\n## Also in this release, from v1.1.0: Lost\n\n### What changed\n\n- Lost thing\n',
  );
});

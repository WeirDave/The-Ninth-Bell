// "updater.ps1" and "updater.sh" against a small server in place of GitHub: a whole update, and the ways it can go wrong.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn, spawnSync } from 'node:child_process';

const windows = process.platform === 'win32',
  GAME = 'The Ninth Bell.html',
  read = (...p) => fs.readFileSync(path.join(...p), 'utf8');
const runs = (f, a) => spawnSync(f, a, { windowsHide: true }).status === 0;
// The Windows start file uses the PowerShell that comes with Windows. The machines that test a release have the newer one.
const shell = windows ? 'powershell.exe' : 'pwsh';
const KINDS = [
  {
    file: 'updater.ps1',
    start: 'Update The Ninth Bell.bat',
    skip: !runs(shell, ['-NoProfile', '-Command', 'exit 0']) && 'there is no PowerShell here',
    command: (file, latest) => [shell, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', file, '-Latest', latest]],
  },
  {
    file: 'updater.sh',
    start: 'Update The Ninth Bell.sh',
    skip: (windows || !runs('bash', ['-c', 'command -v unzip'])) && 'needs bash and unzip',
    command: (file, latest) => ['bash', [file, latest]],
  },
];
const FILES = [
  GAME,
  'The Ninth Bell 3D.html',
  ...['bat', 'command', 'sh'].flatMap(k => [`Play The Ninth Bell.${k}`, `Update The Ninth Bell.${k}`]),
  'updater.ps1',
  'updater.sh',
];
const program = f => /\.(command|sh)$/.test(f);

/** A ZIP as the "Release" workflow makes it, with the rights of each file. `list` has a name, the words in it, and the rights where they are unusual. */
function pack(list) {
  const parts = [],
    ends = [];
  let at = 0;
  for (const [name, words, mode = program(name) ? 0o100755 : 0o100644] of list) {
    const n = Buffer.from(name),
      d = Buffer.from(words),
      head = Buffer.alloc(30),
      end = Buffer.alloc(46),
      sum = zlib.crc32(d);
    head.writeUInt32LE(0x04034b50);
    head.writeUInt16LE(10, 4);
    head.writeUInt16LE(0x5a21, 12);
    head.writeUInt32LE(sum, 14);
    head.writeUInt32LE(d.length, 18);
    head.writeUInt32LE(d.length, 22);
    head.writeUInt16LE(n.length, 26);
    end.writeUInt32LE(0x02014b50);
    end.writeUInt16LE(0x031e, 4);
    head.copy(end, 6, 4, 28);
    end.writeUInt32LE(mode * 0x10000, 38);
    end.writeUInt32LE(at, 42);
    parts.push(head, n, d);
    ends.push(end, n);
    at += 30 + n.length + d.length;
  }
  const middle = Buffer.concat(ends),
    last = Buffer.alloc(22);
  last.writeUInt32LE(0x06054b50);
  last.writeUInt16LE(list.length, 8);
  last.writeUInt16LE(list.length, 10);
  last.writeUInt32LE(middle.length, 12);
  last.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, middle, last]);
}
const page = (version, words) => `<html>${version ? `<meta name="version" content="${version}">` : ''}${words}</html>`;

/** Runs the updater of a copy with version `have`, while version 4.10.0 is on offer. */
async function update(t, kind, have, { spoil, without, more = [], inside = '4.10.0', env, down } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ninthbell update-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const mine = path.join(dir, 'My [old] games $1');
  fs.mkdirSync(mine);
  for (const f of FILES) fs.writeFileSync(path.join(mine, f), f === GAME ? page(have, 'old') : 'old', { mode: program(f) ? 0o755 : 0o644 });
  fs.copyFileSync(kind.file, path.join(mine, kind.file));
  fs.writeFileSync(path.join(mine, 'notes.txt'), 'mine');
  fs.writeFileSync(path.join(mine, 'more'), 'mine');
  const next = FILES.filter(f => f !== without).map(f => [`The Ninth Bell/${f}`, f === GAME ? page(inside, 'new') : 'new']),
    bytes = pack([...next, ['The Ninth Bell/Another file.txt', 'new'], ...more]);
  const sum = crypto.createHash('sha256').update(bytes).digest('hex'),
    name = 'The-Ninth-Bell-4.10.0.zip';
  if (spoil) bytes[40] ^= 1;
  const server = http.createServer((q, r) => {
    const at = `http://127.0.0.1:${server.address().port}`;
    if (down) {
      r.statusCode = 503;
      r.end();
    }
    // Spread over lines, as GitHub does it. The words of the note must not be taken for the answer.
    else if (q.url === '/latest') {
      r.setHeader('content-type', 'application/json');
      r.end(
        JSON.stringify(
          {
            body: '"tag_name": "v9.9.9"',
            tag_name: 'v4.10.0',
            assets: [name + '.sha256', name].map(n => ({ name: n, browser_download_url: `${at}/${n}` })),
          },
          null,
          2,
        ),
      );
    } else {
      r.setHeader('content-type', 'application/octet-stream');
      r.end(q.url.endsWith('.sha256') ? `${sum}  ${name}\n` : bytes);
    }
  });
  await new Promise(f => server.listen(0, '127.0.0.1', f));
  t.after(() => server.close());
  const run = spawn(...kind.command(path.join(mine, kind.file), `http://127.0.0.1:${server.address().port}/latest`), {
    env: { ...process.env, ...env },
    windowsHide: true,
  });
  let out = '';
  for (const s of [run.stdout, run.stderr])
    s.on('data', d => {
      out += d;
    });
  const code = await new Promise(f => run.on('close', f));
  return { mine, code, out };
}
function updated({ mine, code, out }) {
  assert.equal(code, 0, out);
  assert.match(out, /now version 4\.10\.0/);
  assert.match(read(mine, GAME), /4\.10\.0.*new/);
  for (const f of FILES.slice(1)) assert.equal(read(mine, f), 'new', f);
  assert.equal(read(mine, 'Another file.txt'), 'new');
  assert.equal(read(mine, 'notes.txt'), 'mine');
  assert.match(read(mine, 'Previous version', GAME), /old/);
  assert.ok(!fs.existsSync(path.join(mine, 'Previous version', 'notes.txt')));
}

for (const kind of KINDS) {
  const { file, skip } = kind;
  test(`${file}: an older copy becomes the new version, and keeps what it had`, { skip }, async t => {
    for (const have of ['4.9.0', '']) updated(await update(t, kind, have));
  });

  test(`${file}: a copy that is as new or newer is left alone`, { skip }, async t => {
    for (const have of ['4.10.0', '4.11.0', '5.0.0']) {
      const { mine, code, out } = await update(t, kind, have);
      assert.equal(code, 0, out);
      assert.match(out, /This is the latest version/);
      assert.match(read(mine, GAME), /old/);
      assert.ok(!fs.existsSync(path.join(mine, 'Previous version')));
    }
  });

  test(`${file}: a damaged, incomplete, wrong or unsafe download changes nothing`, { skip }, async t => {
    for (const [o, why] of [
      [{ down: true }, /did not work/],
      [{ spoil: true }, /damaged/],
      [{ without: 'The Ninth Bell 3D.html' }, /not complete/],
      [{ without: kind.start }, /not complete/],
      [{ inside: '4.8.0' }, /not version/],
      [{ more: [['The Ninth Bell/../../escaped.txt', 'new']] }, /unsafe path/],
      [{ more: [['The Ninth Bell/link', '/etc', 0o120777]] }, /a link/],
    ]) {
      const { mine, code, out } = await update(t, kind, '4.9.0', o);
      assert.equal(code, 1, out);
      assert.match(out.replace(/\s+/g, ' '), why);
      assert.match(out, /as it was before/);
      assert.match(read(mine, GAME), /4\.9\.0.*old/);
      assert.ok(!fs.existsSync(path.join(mine, 'Previous version')));
    }
  });

  test(`${file}: an update that stops half way puts the old files back`, { skip }, async t => {
    // The new version has a folder where this copy has a file of the same name. Folders come last, so the game has been replaced by then.
    const { mine, code, out } = await update(t, kind, '4.9.0', { more: [['The Ninth Bell/more/file.txt', 'new']] });
    assert.equal(code, 1, out);
    assert.match(out, /as it was before/);
    assert.match(read(mine, 'Previous version', GAME), /old/, 'it had begun');
    assert.match(read(mine, GAME), /4\.9\.0.*old/);
    assert.equal(read(mine, 'The Ninth Bell 3D.html'), 'old');
    assert.equal(read(mine, 'more'), 'mine');
  });
}

const sh = KINDS[1];
test('updater.sh: the start files can still be run after an update', { skip: sh.skip }, async t => {
  const r = await update(t, sh, '4.9.0');
  updated(r);
  for (const f of FILES.filter(program)) assert.ok(fs.statSync(path.join(r.mine, f)).mode & 0o100, f);
});

test(
  'updater.sh: wget is enough where there is no curl',
  { skip: sh.skip || (!runs('bash', ['-c', 'command -v wget && command -v sha256sum']) && 'needs wget') },
  async t => {
    const bin = fs.mkdtempSync(path.join(os.tmpdir(), 'ninthbell-bin-'));
    t.after(() => fs.rmSync(bin, { recursive: true, force: true }));
    for (const n of [
      'bash',
      'cp',
      'cut',
      'dirname',
      'find',
      'grep',
      'head',
      'mkdir',
      'mktemp',
      'mv',
      'rm',
      'sed',
      'sha256sum',
      'sort',
      'tr',
      'unzip',
      'wget',
    ])
      fs.symlinkSync(spawnSync('bash', ['-c', `command -v ${n}`], { encoding: 'utf8' }).stdout.trim(), path.join(bin, n));
    updated(await update(t, sh, '4.9.0', { env: { PATH: bin } }));
  },
);

test('updater.sh: the start files for macOS and Linux pass on what it says and how it ended', { skip: windows && 'needs bash' }, t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ninthbell update-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.copyFileSync('updater.sh', path.join(dir, 'updater.sh'));
  for (const k of ['command', 'sh']) {
    const f = `Update The Ninth Bell.${k}`;
    fs.copyFileSync(f, path.join(dir, f));
    const r = spawnSync('bash', [path.join(dir, f)], { encoding: 'utf8', input: '' });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /Extract the whole ZIP first/);
  }
});

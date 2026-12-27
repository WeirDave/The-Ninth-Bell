// "updater.ps1" against a small server in place of GitHub: a whole update, and the ways it can go wrong.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

// The start file uses the PowerShell that comes with Windows. The machines that test a release have the newer one.
const shell = process.platform === 'win32' ? 'powershell.exe' : 'pwsh', args = ['-NoProfile', '-ExecutionPolicy', 'Bypass'];
const skip = spawnSync(shell, ['-NoProfile', '-Command', 'exit 0']).status !== 0 && 'there is no PowerShell here';
const GAME = 'The Ninth Bell.html', UPDATER = 'updater.ps1', read = (...p) => fs.readFileSync(path.join(...p), 'utf8');

function copy(folder, version, words) {
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, GAME), `<html>${version ? `<meta name="version" content="${version}">` : ''}${words}</html>`);
  for (const f of ['The Ninth Bell 3D.html', 'Play The Ninth Bell.bat', 'Update The Ninth Bell.bat']) fs.writeFileSync(path.join(folder, f), words);
  fs.copyFileSync(UPDATER, path.join(folder, UPDATER));
}
/** Runs the updater of a copy with version `have`, while version 4.10.0 is on offer. */
async function update(t, have, { spoil, without, blocked, inside = '4.10.0' } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ninthbell update-')); t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const mine = path.join(dir, 'My [old] games'), next = path.join(dir, 'zip', 'The Ninth Bell'), zip = path.join(dir, 'new.zip');
  copy(mine, have, 'old'); fs.writeFileSync(path.join(mine, 'notes.txt'), 'mine'); copy(next, inside, 'new'); fs.writeFileSync(path.join(next, 'Another file.txt'), 'new'); if (without) fs.rmSync(path.join(next, without));
  if (blocked) { fs.writeFileSync(path.join(mine, 'more'), 'mine'); fs.mkdirSync(path.join(next, 'more')); fs.writeFileSync(path.join(next, 'more', 'file.txt'), 'new'); }
  const made = spawnSync(shell, ['-NoProfile', '-Command', 'Compress-Archive -LiteralPath $env:FROM -DestinationPath $env:TO'], { env: { ...process.env, FROM: next, TO: zip }, encoding: 'utf8' }); assert.equal(made.status, 0, made.stderr);
  const bytes = fs.readFileSync(zip), sum = crypto.createHash('sha256').update(bytes).digest('hex'), name = 'The-Ninth-Bell-4.10.0.zip'; if (spoil) bytes[40] ^= 1;
  const server = http.createServer((q, r) => {
    const at = `http://127.0.0.1:${server.address().port}`;
    if (q.url === '/latest') { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ tag_name: 'v4.10.0', assets: [name, name + '.sha256'].map(n => ({ name: n, browser_download_url: `${at}/${n}` })) })); }
    else { r.setHeader('content-type', 'application/octet-stream'); r.end(q.url.endsWith('.sha256') ? `${sum}  ${name}\n` : bytes); }
  });
  await new Promise(f => server.listen(0, '127.0.0.1', f)); t.after(() => server.close());
  const run = spawn(shell, [...args, '-File', path.join(mine, UPDATER), '-Latest', `http://127.0.0.1:${server.address().port}/latest`]); let out = ''; for (const s of [run.stdout, run.stderr]) s.on('data', d => { out += d; });
  const code = await new Promise(f => run.on('close', f)); return { mine, code, out };
}

test('an older copy becomes the new version, and keeps what it had', { skip }, async t => {
  for (const have of ['4.9.0', '']) {
    const { mine, code, out } = await update(t, have); assert.equal(code, 0, out); assert.match(out, /now version 4\.10\.0/);
    assert.match(read(mine, GAME), /4\.10\.0.*new/); assert.equal(read(mine, 'Play The Ninth Bell.bat'), 'new'); assert.equal(read(mine, 'Another file.txt'), 'new');
    assert.equal(read(mine, 'notes.txt'), 'mine'); assert.match(read(mine, 'Previous version', GAME), /old/); assert.ok(!fs.existsSync(path.join(mine, 'Previous version', 'notes.txt')));
  }
});

test('a copy that is as new or newer is left alone', { skip }, async t => {
  for (const have of ['4.10.0', '4.11.0']) { const { mine, code, out } = await update(t, have); assert.equal(code, 0, out); assert.match(out, /This is the latest version/); assert.match(read(mine, GAME), /old/); assert.ok(!fs.existsSync(path.join(mine, 'Previous version'))); }
});

test('a damaged, incomplete or wrong download changes nothing', { skip }, async t => {
  for (const [o, why] of [[{ spoil: true }, /damaged/], [{ without: 'The Ninth Bell 3D.html' }, /not complete/], [{ inside: '4.8.0' }, /not version/]]) {
    const { mine, code, out } = await update(t, '4.9.0', o); assert.equal(code, 1, out); assert.match(out.replace(/\s+/g, ' '), why); assert.match(read(mine, GAME), /4\.9\.0.*old/); assert.ok(!fs.existsSync(path.join(mine, 'Previous version')));
  }
});

test('an update that stops half way puts the old files back', { skip }, async t => {
  // The new version has a folder where this copy has a file of the same name. Folders come last, so the game has been replaced by then.
  const { mine, code, out } = await update(t, '4.9.0', { blocked: true }); assert.equal(code, 1, out); assert.match(out, /as it was before/); assert.match(read(mine, 'Previous version', GAME), /old/, 'it had begun');
  assert.match(read(mine, GAME), /4\.9\.0.*old/); assert.equal(read(mine, 'The Ninth Bell 3D.html'), 'old'); assert.equal(read(mine, 'more'), 'mine');
});

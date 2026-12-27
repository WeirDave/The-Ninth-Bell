// The files that are double-clicked to play, on Windows, macOS and Linux.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const NAMES = ['The Ninth Bell', 'The Ninth Bell 3D'], read = f => fs.readFileSync(f, 'utf8');
const flags = s => [...new Set(s.match(/--[a-z][a-z-]+(?==| |\n|\r)/g))].filter(f => f !== '--args').sort();

test('each version has a start file for Windows, macOS and Linux, which open it in the same way', () => {
  for (const kind of ['command', 'sh']) {
    for (const n of NAMES) {
      const bat = read(`Play ${n}.bat`), file = read(`Play ${n}.${kind}`);
      assert.ok(bat.includes(`%~dp0${n}.html"`)); assert.ok(file.includes(`/${n}.html"`));
      assert.deepEqual(flags(file), flags(bat)); assert.ok(flags(file).includes('--start-fullscreen'));
      assert.ok(file.startsWith('#!/bin/bash\n')); assert.ok(!file.includes('\r'), 'a carriage return stops the file from running');
    }
    const [a, b] = NAMES.map(n => read(`Play ${n}.${kind}`).split('\n').slice(2).join('\n').replaceAll(n, '')); assert.equal(a, b);
  }
});

test('the start files for macOS and Linux are marked as programs, and the ZIP holds all of them', () => {
  const list = execFileSync('git', ['ls-files', '-s', 'Play*.command', 'Play*.sh', 'Update*.command', 'Update*.sh', 'updater.sh'], { encoding: 'utf8' }).trim().split('\n');
  assert.equal(list.length, 7); for (const line of list) assert.match(line, /^100755 /);
  const copy = read('.github/workflows/release.yml').split('\n').find(l => l.includes('cp "Play'));
  for (const n of NAMES) for (const f of [`Play ${n}.bat`, `Play ${n}.command`, `Play ${n}.sh`, `${n}.html`]) assert.ok(copy.includes(`"${f}"`), f);
});

// The programs that the start files call are replaced by ones that write down what they were given.
function stage(t, kind) {
  const home = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'ninthbell-start-')); t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const bin = path.join(home, 'bin'), dir = path.join(home, '50% #1? games'), log = path.join(home, 'log'); fs.mkdirSync(bin); fs.mkdirSync(dir);
  const real = n => fs.symlinkSync(['/usr/bin', '/bin'].map(d => path.join(d, n)).find(p => fs.existsSync(p)), path.join(bin, n)); for (const n of ['bash', 'dirname', 'nohup', 'mv', 'sleep']) real(n);
  const fake = (n, code = 0) => fs.writeFileSync(path.join(bin, n), '#!/bin/bash\nprintf "%s\\n" "${0##*/}" "$@" > "$LOG.new"; mv "$LOG.new" "$LOG"\nexit ' + code + '\n', { mode: 0o755 });
  const file = path.join(dir, `Play The Ninth Bell.${kind}`), page = path.join(dir, 'The Ninth Bell.html'); fs.copyFileSync(`Play The Ninth Bell.${kind}`, file);
  const run = async () => {
    fs.rmSync(log, { force: true }); execFileSync(path.join(bin, 'bash'), [file], { env: { HOME: home, LOG: log, PATH: bin }, stdio: 'pipe' });
    for (let i = 0; i < 100 && !fs.existsSync(log); i++) await new Promise(r => setTimeout(r, 20)); return read(log).trim().split('\n');
  };
  const opens = given => { const app = given.find(a => a.startsWith('--app=')); assert.ok(!/[ ?#]/.test(app)); assert.equal(fs.realpathSync(fileURLToPath(app.slice(6))), page); };
  return { home, page, fake, run, opens };
}
const skip = process.platform === 'win32' && 'needs bash';

test('the macOS start file finds a browser, and falls back to the usual one', { skip }, async t => {
  const { home, page, fake, run, opens } = stage(t, 'command'); fake('open');
  await assert.rejects(run, 'without the game beside it, it says so and stops'); fs.writeFileSync(page, '');
  if (!fs.existsSync('/Applications')) assert.deepEqual(await run(), ['open', page]);
  fs.mkdirSync(path.join(home, 'Applications', 'Google Chrome.app'), { recursive: true });
  const given = await run(); opens(given); assert.ok(given.includes(`--user-data-dir=${home}/Library/Application Support/TheNinthBell`));
});

test('the Linux start file finds a browser, and falls back to the usual one', { skip }, async t => {
  const { home, page, fake, run, opens } = stage(t, 'sh'); fake('xdg-open');
  await assert.rejects(run, 'without the game beside it, it says so and stops'); fs.writeFileSync(page, '');
  assert.deepEqual(await run(), ['xdg-open', page]);
  const at = fs.existsSync('/snap/bin/chromium') ? 'snap/chromium/common' : '.local/share'; fake('chromium');
  let given = await run(); opens(given); assert.equal(given[0], 'chromium'); assert.ok(given.includes(`--user-data-dir=${home}/${at}/TheNinthBell`));
  fake('google-chrome', 1); assert.equal((await run())[0], 'chromium', 'a browser that cannot start is passed over');
  fake('google-chrome'); given = await run(); opens(given); assert.equal(given[0], 'google-chrome'); assert.ok(given.includes(`--user-data-dir=${home}/.local/share/TheNinthBell`));
});

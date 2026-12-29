// The files that are double-clicked to play, on Windows, macOS and Linux.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const NAMES = ['The Ninth Bell', 'The Ninth Bell 3D'],
  read = f => fs.readFileSync(f, 'utf8');
const flags = s => [...new Set(s.match(/--[a-z][a-z-]+(?==| |\n|\r)/g))].filter(f => f !== '--args').sort();

test('each version has a start file for Windows, macOS and Linux, which open it in the same way', () => {
  for (const kind of ['command', 'sh']) {
    for (const n of NAMES) {
      const bat = read(`Play ${n}.bat`),
        file = read(`Play ${n}.${kind}`);
      assert.ok(bat.includes(`%~dp0${n}.html"`));
      assert.ok(file.includes(`/${n}.html"`));
      assert.deepEqual(flags(file), flags(bat));
      assert.ok(flags(file).includes('--start-fullscreen'));
      assert.ok(file.startsWith('#!/bin/bash\n'));
      assert.ok(!file.includes('\r'), 'a carriage return stops the file from running');
    }
    const [a, b] = NAMES.map(n => read(`Play ${n}.${kind}`).split('\n').slice(2).join('\n').replaceAll(n, ''));
    assert.equal(a, b);
  }
});

test('the start files for macOS and Linux are marked as programs, and the ZIP holds all of them', () => {
  const list = execFileSync('git', ['ls-files', '-s', 'Play*.command', 'Play*.sh', 'Update*.command', 'Update*.sh', 'updater.sh'], {
    encoding: 'utf8',
  })
    .trim()
    .split('\n');
  assert.equal(list.length, 7);
  for (const line of list) assert.match(line, /^100755 /);
  const copy = read('.github/workflows/release.yml')
    .split('\n')
    .find(l => l.includes('cp "Play'));
  for (const n of NAMES)
    for (const f of [`Play ${n}.bat`, `Play ${n}.command`, `Play ${n}.sh`, `${n}.html`]) assert.ok(copy.includes(`"${f}"`), f);
});

// The programs that the start files call are replaced by ones that write down what they were given.
function stage(t, kind) {
  const home = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'ninthbell-start-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const bin = path.join(home, 'bin'),
    dir = path.join(home, '50% #1? games'),
    log = path.join(home, 'log');
  fs.mkdirSync(bin);
  fs.mkdirSync(dir);
  const real = n =>
    fs.symlinkSync(
      ['/usr/bin', '/bin'].map(d => path.join(d, n)).find(p => fs.existsSync(p)),
      path.join(bin, n),
    );
  for (const n of ['bash', 'dirname', 'nohup', 'mv', 'sleep']) real(n);
  const fake = (n, code = 0) =>
    fs.writeFileSync(
      path.join(bin, n),
      '#!/bin/bash\nprintf "%s\\n" "${0##*/}" "$@" > "$LOG.new"; mv "$LOG.new" "$LOG"\nexit ' + code + '\n',
      { mode: 0o755 },
    );
  const file = path.join(dir, `Play The Ninth Bell.${kind}`),
    page = path.join(dir, 'The Ninth Bell.html');
  fs.copyFileSync(`Play The Ninth Bell.${kind}`, file);
  const run = async () => {
    fs.rmSync(log, { force: true });
    execFileSync(path.join(bin, 'bash'), [file], { env: { HOME: home, LOG: log, PATH: bin }, stdio: 'pipe' });
    for (let i = 0; i < 100 && !fs.existsSync(log); i++) await new Promise(r => setTimeout(r, 20));
    return read(log).trim().split('\n');
  };
  const opens = given => {
    const app = given.find(a => a.startsWith('--app='));
    assert.ok(!/[ ?#]/.test(app));
    assert.equal(fs.realpathSync(fileURLToPath(app.slice(6))), page);
  };
  return { home, page, fake, run, opens };
}
const skip = process.platform === 'win32' && 'needs bash';

test('the macOS start file finds a browser, and falls back to the usual one', { skip }, async t => {
  const { home, page, fake, run, opens } = stage(t, 'command');
  fake('open');
  await assert.rejects(run, 'without the game beside it, it says so and stops');
  fs.writeFileSync(page, '');
  if (!fs.existsSync('/Applications')) assert.deepEqual(await run(), ['open', page]);
  fs.mkdirSync(path.join(home, 'Applications', 'Google Chrome.app'), { recursive: true });
  const given = await run();
  opens(given);
  assert.ok(given.includes(`--user-data-dir=${home}/Library/Application Support/TheNinthBell`));
});

test('the Linux start file finds a browser, and falls back to the usual one', { skip }, async t => {
  const { home, page, fake, run, opens } = stage(t, 'sh');
  fake('xdg-open');
  await assert.rejects(run, 'without the game beside it, it says so and stops');
  fs.writeFileSync(page, '');
  assert.deepEqual(await run(), ['xdg-open', page]);
  const at = fs.existsSync('/snap/bin/chromium') ? 'snap/chromium/common' : '.local/share';
  fake('chromium');
  let given = await run();
  opens(given);
  assert.equal(given[0], 'chromium');
  assert.ok(given.includes(`--user-data-dir=${home}/${at}/TheNinthBell`));
  fake('google-chrome', 1);
  assert.equal((await run())[0], 'chromium', 'a browser that cannot start is passed over');
  fake('google-chrome');
  given = await run();
  opens(given);
  assert.equal(given[0], 'google-chrome');
  assert.ok(given.includes(`--user-data-dir=${home}/.local/share/TheNinthBell`));
});

// A stand-in for the browser writes down what it was given. Windows PowerShell can build one. It is a windowed program without a window:
// for a console program, "start" would open a console on the desktop each time, in front of whatever is being done there.
test(
  'the Windows start files open the right page from any folder, and say what to do if the game is not beside them',
  { skip: process.platform !== 'win32' && 'needs Windows' },
  async t => {
    const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ninthbell-start-'));
    t.after(() => fs.rmSync(home, { recursive: true, force: true, maxRetries: 5 }));
    const app = path.join(home, 'programs', 'Microsoft', 'Edge', 'Application'),
      exe = path.join(app, 'msedge.exe'),
      log = path.join(home, 'log');
    fs.mkdirSync(app, { recursive: true });
    const code =
      'public class P { public static void Main(string[] a) { string f = System.Environment.GetEnvironmentVariable("LOG"); System.IO.File.WriteAllLines(f + ".new", a); System.IO.File.Move(f + ".new", f); } }';
    execFileSync(
      'powershell.exe',
      ['-NoProfile', '-Command', `Add-Type -TypeDefinition '${code}' -OutputType WindowsApplication -OutputAssembly '${exe}'`],
      { windowsHide: true },
    );
    const head = fs.readFileSync(exe);
    assert.equal(head.readUInt16LE(head.readUInt32LE(0x3c) + 92), 2, 'the stand-in opens no console');
    const env = { ...process.env, LOG: log, 'ProgramFiles(x86)': path.join(home, 'programs'), LOCALAPPDATA: home };
    const start = (dir, n) => {
      const bat = path.join(dir, `Play ${n}.bat`);
      fs.copyFileSync(`Play ${n}.bat`, bat);
      return spawnSync('cmd.exe', ['/d', '/s', '/c', `""${bat}""`], {
        env,
        input: '\r\n',
        encoding: 'utf8',
        windowsVerbatimArguments: true,
        windowsHide: true,
      });
    };
    for (const [i, name] of ['games #1', 'x%41y', 'a & b', '50% off', "it's !great! (1)", 'a^b', 'Glöckchen 鐘'].entries()) {
      const dir = path.join(home, name),
        n = NAMES[i % 2];
      fs.mkdirSync(dir);
      const r = start(dir, n);
      assert.equal(r.status, 1, name);
      assert.match(r.stdout, /Unpack the whole ZIP first/);
      await new Promise(q => setTimeout(q, 100));
      assert.ok(!fs.existsSync(log), 'no browser is started');
      const page = path.join(dir, `${n}.html`);
      fs.writeFileSync(page, '');
      assert.equal(start(dir, n).status, 0, name);
      for (let k = 0; k < 250 && !fs.existsSync(log); k++) await new Promise(q => setTimeout(q, 20));
      const given = read(log).trim().split(/\r?\n/),
        at = given.find(a => a.startsWith('--app=')).slice(6);
      assert.ok(!/[ #]/.test(at), at);
      assert.equal(fs.realpathSync(fileURLToPath(at)), fs.realpathSync(page), name);
      assert.ok(given.includes(`--user-data-dir=${home}\\TheNinthBell`));
      fs.rmSync(log);
    }
  },
);

// The 3D version's news of a newer version: the line on the title, the panel that says how to update, and the setting.
import test from 'node:test';
import assert from 'node:assert/strict';

class El {
  constructor(tag) {
    this.tag = tag;
    this.kids = [];
    this.className = '';
    this.textContent = '';
  }
  append(...a) {
    this.kids.push(...a);
  }
  get all() {
    return this.kids.flatMap(k => [k, ...k.all]);
  }
  get words() {
    return [this.textContent, ...this.all.map(k => k.textContent)].join('\n');
  }
  querySelector(s) {
    return this.all.find(k => k.className === s.slice(1)) || null;
  }
}
const saved = {},
  asked = [];
let title = null;
const release = (v, s) => ({ tag_name: 'v' + v, body: `# ${s}\n` });
Object.assign(globalThis, {
  testVersion: '4.9.0',
  location: { protocol: 'file:', pathname: '/C:/Games/Bell/The%20Ninth%20Bell%203D.html' },
  document: { createElement: t => new El(t), querySelector: () => title },
  localStorage: {
    getItem: k => saved[k] ?? null,
    setItem: (k, v) => {
      saved[k] = v;
    },
    removeItem: k => {
      delete saved[k];
    },
  },
  fetch: async u => {
    asked.push(u);
    return { ok: true, json: async () => [release('4.10.0', 'More rooms'), release('4.9.0', 'This one')] };
  },
});
Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Mozilla/5.0 (Windows NT 10.0)' }, configurable: true });
const { News } = await import('../src/news.js'),
  { newer } = await import('../pixel/versions.js');
const ui = opt => {
  const u = {
    ...News,
    g: { opt },
    panel: 'title',
    opened: [],
    rows: [],
    open(p) {
      this.opened.push(p);
    },
    seg(p, name, L, now, set) {
      this.rows.push({ name, now, set });
    },
    btn: t => {
      const b = new El('button');
      b.textContent = t;
      return b;
    },
    frameP(m, t) {
      const p = new El('section');
      p.textContent = t;
      m.append(p);
      return p;
    },
  };
  return u;
};

test('switched off, the 3D version never asks', async () => {
  title = new El('div');
  await ui({ updates: false }).lookForNews();
  assert.equal(asked.length, 0);
  assert.equal(title.kids.length, 0);
});

test('a newer version is told once on the title, and the line opens the panel', async () => {
  const u = ui({});
  title = new El('div');
  await u.lookForNews();
  u.newsLine(title);
  assert.equal(asked.length, 1);
  assert.equal(title.kids.length, 1);
  assert.match(title.kids[0].textContent, /Version 4\.10\.0 is out/);
  title.kids[0].onclick();
  assert.deepEqual(u.opened, ['update']);
  const m = new El('div');
  u.p_update(m);
  for (const w of [
    /Version 4\.10\.0 is out/,
    /This is version 4\.9\.0/,
    /More rooms/,
    /C:\\Games\\Bell/,
    /Double-click "Update The Ninth Bell"/,
    /Release page/,
  ])
    assert.match(m.words, w);
  assert.doesNotMatch(m.words, /This one/);
});

test('the setting belongs to copies on disk, and turning it off forgets the news', () => {
  const o = {},
    u = ui(o);
  u.newsSetting({});
  assert.equal(u.rows[0].name, 'Look for new versions');
  assert.equal(u.rows[0].now(), true);
  u.rows[0].set(false);
  assert.equal(o.updates, false);
  assert.deepEqual(newer(), []);
  location.protocol = 'https:';
  const w = ui({});
  w.newsSetting({});
  assert.equal(w.rows.length, 0);
  location.protocol = 'file:';
});

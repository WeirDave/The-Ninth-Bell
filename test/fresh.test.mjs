// The notice on the web page during a game that a newer version is out: when it is shown, and that nothing is reloaded that could not be saved.
import test from 'node:test';
import assert from 'node:assert/strict';

class El {
  constructor(tag) {
    this.tag = tag;
    this.kids = [];
  }
  append(...a) {
    for (const k of a) k.up = this;
    this.kids.push(...a);
  }
  remove() {
    this.up.kids = this.up.kids.filter(k => k !== this);
  }
  setAttribute() {}
  addEventListener() {}
}
const body = new El('body'),
  heard = {},
  asked = [];
let version = '4.9.0',
  tick = null,
  clock = 1e12;
Date.now = () => clock;
Object.assign(globalThis, {
  testVersion: '4.9.0',
  location: { protocol: 'https:' },
  document: {
    body,
    hidden: false,
    documentElement: { dataset: { beside: '../3d/' } },
    createElement: t => new El(t),
    querySelector: () => null,
    addEventListener: (k, f) => (heard[k] = f),
  },
  setInterval: f => (tick = f),
  fetch: async (u, o) => {
    asked.push([u, o?.cache]);
    if (!version) throw new Error('offline');
    return { ok: true, json: async () => ({ version }) };
  },
});
const { startFresh } = await import('../pixel/fresh.js'),
  { newer } = await import('../pixel/versions.js');
const at = async ms => {
    clock += ms;
    tick();
    await new Promise(setImmediate);
    tick();
  },
  box = () => body.kids[0],
  button = s => box().kids.find(k => k.tag === 'button' && k.textContent === s);
let ready = true,
  saves = true,
  reloads = 0,
  told = 0;

test('a newer version on the web page is told during a game, only while it can be saved, and "Later" puts it off', async () => {
  startFresh({ ready: () => ready, save: () => saves, reload: () => reloads++, told: () => told++ });
  await at(1000);
  assert.equal(asked.length, 0);
  await at(5 * 6e4);
  assert.deepEqual(asked, [['../version.json', 'no-store']], 'only the page itself is asked');
  assert.equal(told, 1);
  assert.ok(!box(), 'the same version is no news');
  version = '';
  await at(5 * 6e4);
  assert.ok(!box(), 'without the internet nothing is said');
  version = '4.10.0';
  ready = false;
  await at(5 * 6e4);
  assert.equal(newer()[0].v, '4.10.0');
  assert.ok(!box(), 'not in a fight');
  ready = true;
  await at(1000);
  assert.match(box().kids[1].textContent, /^Version 4\.10\.0 is out/);
  ready = false;
  await at(1000);
  assert.ok(!box(), 'it goes when a fight begins');
  ready = true;
  await at(1000);
  button('Later').onclick();
  await at(29 * 6e4);
  assert.ok(!box());
  await at(6e4);
  assert.ok(box());
});

test('the page is only reloaded after the game was saved', () => {
  saves = false;
  button('Reload now').onclick();
  assert.equal(reloads, 0);
  assert.match(box().kids[1].textContent, /could not be saved/);
  saves = true;
  button('Reload now').onclick();
  assert.equal(reloads, 1);
});

test('whoever comes back to the tab is told soon, and a copy on disk never asks this way', async () => {
  const n = asked.length;
  clock += 61000;
  heard.visibilitychange();
  assert.equal(asked.length, n + 1);
  heard.visibilitychange();
  assert.equal(asked.length, n + 1, 'not again within a minute');
  location.protocol = 'file:';
  const was = tick;
  startFresh({});
  assert.equal(tick, was);
});

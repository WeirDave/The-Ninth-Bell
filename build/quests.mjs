// Writes every conversation of the pixel game to one page: each text that can be shown, with exactly the answers that are offered under it.
//   node build/quests.mjs page.html
// It is for reading through the story without playing to it. An answer that is fine in the source can still be wrong on the screen, because
// what is said and what can be answered both depend on what the party has done.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { TALK, EVENTS, BOSS, AREAS, optionsOf, check } from '../pixel/story.js';

/** What has to have happened before something else can. Without this, pairs would be listed that no game can show. */
const AFTER = {
  corvane: ['prior'],
  founder: ['corvane'],
  paid1: ['prior'],
  paid2: ['corvane'],
  ringback: ['tam'],
  called: ['edda'],
  written: ['name'],
  knew: ['corvane'],
  met: ['founder'],
  mrspell: ['list'],
  childtold: ['corvane', 'mrspell'],
  lanterns: ['lantern'],
  pellno: ['lantern'],
  jemtold: ['jem'],
  tobintold: ['tobin'],
  toldsoldiers: ['soldiers'],
  supper: ['soldiers'],
  ringtaken: ['tam'],
  isaudetold: ['isaude'],
  clapperstold: ['clappers'],
  bedstold: ['beds'],
  resttold: ['corvane'],
  kind: ['odile'],
  stillkind: ['founder', 'kind'],
};
const DEEP = { prior: 2, corvane: 4, founder: 6, tobin: 5, isaude: 3, clappers: 3, beds: 2, list: 3 };
const PARTY = ['fighter', 'paladin', 'ranger', 'cleric', 'thief', 'mage'].map(cls => ({
  id: cls,
  name: `The ${cls}`,
  cls,
  race: 'human',
  hp: 20,
}));

export function conversations() {
  const L = [...Object.entries(TALK), ...Object.entries(EVENTS)].map(([id, T]) => ({
    id,
    T,
    part: TALK[id] ? 'In Vessen, and at the rope' : AREAS[T.area]?.n || 'Anywhere in the halls',
  }));
  for (const id in BOSS) for (const k of ['before', 'after']) L.push({ id: `${id}:${k}`, T: BOSS[id][k], part: 'The bosses' });
  return L;
}
/** Every text that one part of a conversation can show, each with every list of answers that can stand under it: [{ text, reminder, ways: [{ when, options }] }]. */
export function shown(node) {
  const texts = typeof node.t === 'string' ? [{ t: node.t }] : node.t,
    asked = [...texts, ...node.o]
      .flatMap(q => [q.if?.flag, q.if?.not, q.need?.flag])
      .flat()
      .filter(Boolean),
    flags = [...new Set(asked)];
  const out = texts.map(q => ({ text: q.t, reminder: q.b, ways: new Map() })),
    depths = [0, 1, 2, 3, 4, 5, 6];
  const needs = (F, f) => (AFTER[f] || []).every(q => F.has(q) && needs(F, q));
  for (let bits = 0; bits < 2 ** flags.length; bits++) {
    const on = flags.filter((_, i) => (bits >> i) & 1),
      F = new Set(on),
      add = f =>
        (AFTER[f] || []).forEach(q => {
          F.add(q);
          add(q);
        });
    on.forEach(add);
    // What follows from the others is not left out: such a case is counted where it is included.
    if (flags.some(f => F.has(f) && !on.includes(f)) || on.some(f => !needs(F, f))) continue;
    for (const deepest of depths) {
      if ([...F].some(f => DEEP[f] > deepest)) continue;
      const S = { party: PARTY, gold: 100, potions: 2, depth: 0, deepest, levels: {}, flags: Object.fromEntries([...F].map(f => [f, 1])) },
        i = texts.findIndex(q => check(q.if, S));
      if (i < 0) continue;
      const all = optionsOf(node, S),
        key = all.map(o => o.i).join(),
        W = out[i].ways;
      if (all.length && (!W.has(key) || W.get(key).when.length > F.size)) W.set(key, { when: [...F], options: all });
    }
  }
  return out.map(q => ({ ...q, ways: [...q.ways.values()] }));
}

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`),
  show = s => esc(s).replaceAll('{hero}', '<i>Hero</i>').replaceAll('{who}', '<i>Somebody</i>');
export function page() {
  const all = conversations(),
    parts = [...new Set(all.map(c => c.part))];
  const node = (T, k) =>
    shown(T.nodes[k])
      .filter(q => q.ways.length)
      .map(
        q =>
          `<div class="say"><p class="t">${show(q.text)}</p>${q.reminder ? `<p class="b">Said instead, once heard: ${show(q.reminder)}</p>` : ''}${q.ways
            .map(
              (w, i) =>
                `${q.ways.length > 1 ? `<p class="w">Version ${i + 1} of the replies</p>` : ''}<ol>${w.options
                  .map(o => {
                    const src = o.o,
                      to = src.to ? `<a href="#${esc(T.id)}-${src.to}">leads on</a>` : '',
                      said = [
                        src.ok && `<span class="ok">${show(src.ok.say)}</span>`,
                        src.bad && `<span class="bad">If it fails: ${show(src.bad.say)}</span>`,
                      ]
                        .filter(Boolean)
                        .join('');
                    return `<li><b>${show(src.n)}</b> ${src.check ? `<small>${src.check} check</small>` : ''} ${to}${said}</li>`;
                  })
                  .join('')}</ol>`,
            )
            .join('')}</div>`,
      )
      .join('');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Ninth Bell: Every Conversation</title><style>
:root{color-scheme:dark}body{margin:0;background:#17121f;color:#e8dcc4;font:17px/1.55 Georgia,serif}main{max-width:46rem;margin:0 auto;padding:2rem 1.1rem 5rem}h1{color:#f0c050;font-size:2rem;line-height:1.15;margin:0 0 .5rem}h2{color:#f0c050;margin:3rem 0 .5rem}h3{margin:0;font-size:1.15rem;display:inline}details{border-top:1px solid #4a4050;padding:.7rem 0}summary{cursor:pointer}summary:focus-visible,a:focus-visible{outline:2px solid #f0c050}.say{margin:1.2rem 0 1.8rem}.t{margin:0 0 .4rem}.b,.w{color:#b0a2b4;font-size:.9rem;margin:.4rem 0}ol{margin:.3rem 0;padding-left:1.6rem}li{margin:.35rem 0}li b{color:#f3b866;font-weight:600}small{color:#b0a2b4}a{color:#a8c4ec;font-size:.85rem}.ok,.bad{display:block;font-size:.95rem}.ok{color:#c4dfb4}.bad{color:#f0b0a0}
</style></head><body><main><h1>The Ninth Bell: every conversation</h1><p>Every text in the game, with exactly the replies that can stand under it. It gives the whole story away. Open a name to read it.</p>${parts
    .map(
      p =>
        `<h2>${esc(p)}</h2>${all
          .filter(c => c.part === p)
          .map(
            ({ id, T }) =>
              `<details><summary><h3>${esc(T.n)}${id.includes(':') ? (id.endsWith('before') ? ', before the fight' : ', after the fight') : ''}</h3></summary>${Object.keys(
                T.nodes,
              )
                .map(k => `<section id="${esc(T.id)}-${k}">${node(T, k)}</section>`)
                .join('')}</details>`,
          )
          .join('')}`,
    )
    .join('')}</main></body></html>`;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const to = process.argv[2];
  if (!to) {
    console.error('Say where to write the page: node build/quests.mjs page.html');
    process.exit(1);
  }
  writeFileSync(to, page());
  console.log(`Wrote ${to}`);
}

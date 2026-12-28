// Writes "START HERE.html" for the ZIP: how to start the game on each system, and then the whole manual, readable without the internet.
// It needs no packages, so the release workflow can run it without installing any.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { guarded } from './policy.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  HUB = 'https://github.com/WeirDave/The-Ninth-Bell/blob/main/';
const read = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8').replace(/\r\n/g, '\n');
/** The parts of the guide after its first page, each with the short name that its headings get, because two guides can have a heading of the same name. */
const PARTS = [
  ['getting-started.md', 'first'],
  ['user-manual.md', 'manual'],
  ['3d-version.md', 'solid'],
];

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** The name that GitHub gives to a heading, which the links in the guides use. */
export const slug = s =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_ -]/gu, '')
    .replace(/ /g, '-');

/** Where a link of one guide leads in the finished page. What is not in the page is on GitHub. */
function target(to, at) {
  if (/^https?:/.test(to)) return to;
  const [file, part = ''] = to.split('#'),
    own = file ? PARTS.find(p => p[0] === file)?.[1] : at;
  if (own) return `#${own}${part && '-' + part}`;
  return HUB + path.posix.normalize('docs/' + file) + (part && '#' + part);
}
function inline(s, at) {
  const code = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => `\0${code.push(`<code>${esc(c)}</code>`) - 1}\0`);
  s = esc(s)
    .replace(/&lt;(https?:[^\s&]+)&gt;/g, '<a href="$1">$1</a>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, to) => `<a href="${target(to, at)}">${t}</a>`)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^\w*])\*([^*\s](?:[^*]*[^*\s])?)\*(?![\w*])/g, '$1<em>$2</em>');
  return s.replace(/\0(\d+)\0/g, (_, i) => code[i]);
}

/** Turns the kinds of Markdown that the guides use into HTML: headings, paragraphs, tables, lists, quotes, code and pictures. */
export function html(md, at) {
  const L = md.split('\n'),
    out = [],
    names = new Set();
  let i = 0;
  const cells = l =>
      l
        .trim()
        .replace(/^\||\|$/g, '')
        .split('|')
        .map(c => inline(c.trim(), at)),
    ITEM = /^(\d+\.|[-*]) +/;
  const starts = l => !l.trim() || /^(#{1,6} |\||>|```|<|---+$)/.test(l) || ITEM.test(l);
  while (i < L.length) {
    const l = L[i],
      h = /^(#{1,6}) (.+)$/.exec(l),
      item = ITEM.exec(l);
    if (!l.trim()) i++;
    else if (h) {
      const n = h[1].length,
        s = n === 1 ? at : `${at}-${slug(h[2])}`;
      let id = s;
      for (let k = 1; names.has(id); k++) id = `${s}-${k}`;
      names.add(id);
      out.push(`<h${n} id="${id}">${inline(h[2], at)}</h${n}>`);
      i++;
    } else if (/^---+$/.test(l)) {
      out.push('<hr>');
      i++;
    } else if (l.startsWith('```')) {
      const from = ++i;
      while (i < L.length && !L[i].startsWith('```')) i++;
      out.push(`<pre>${esc(L.slice(from, i++).join('\n'))}</pre>`);
    } else if (l.startsWith('>')) {
      const from = i;
      while (i < L.length && L[i].startsWith('>')) i++;
      out.push(
        `<blockquote>${html(
          L.slice(from, i)
            .map(q => q.replace(/^> ?/, ''))
            .join('\n'),
          at,
        )}</blockquote>`,
      );
    } else if (l.startsWith('|')) {
      const from = i;
      while (i < L.length && L[i].startsWith('|')) i++;
      const [head, , ...rows] = L.slice(from, i).map(cells),
        row = (r, t) => `<tr>${r.map(c => `<${t}>${c}</${t}>`).join('')}</tr>`;
      out.push(
        `<div class="wide"><table><thead>${row(head, 'th')}</thead><tbody>${rows.map(r => row(r, 'td')).join('')}</tbody></table></div>`,
      );
    } else if (item) {
      // What stands further in belongs to the item above it, such as the table under a numbered step.
      const kind = /\d/.test(item[1]) ? 'ol' : 'ul',
        same = q => {
          const m = ITEM.exec(q);
          return m && /\d/.test(m[1]) === (kind === 'ol');
        },
        items = [],
        first = parseInt(item[1], 10);
      while (i < L.length && same(L[i])) {
        const body = [L[i].replace(ITEM, '')];
        i++;
        while (i < L.length && (/^ {2,}\S/.test(L[i]) || (!L[i].trim() && /^ {2,}\S/.test(L[i + 1] || ''))))
          body.push(L[i++].replace(/^ {2,3}/, ''));
        items.push(body.length > 1 ? html(body.join('\n'), at) : inline(body[0], at));
        if (!L[i]?.trim() && same(L[i + 1] || '')) i++;
      }
      out.push(`<${kind}${first > 1 ? ` start="${first}"` : ''}>${items.map(q => `<li>${q}</li>`).join('')}</${kind}>`);
    } else if (l.startsWith('<')) {
      out.push(l);
      i++;
    } else {
      const from = i++;
      while (i < L.length && !starts(L[i])) i++;
      out.push(`<p>${inline(L.slice(from, i).join(' '), at)}</p>`);
    }
  }
  return out.join('\n');
}

/** The pictures lie in the page itself. One that is shown twice is stored once, and the page fills in the second. */
function pictures(page) {
  const seen = new Set();
  return page.replace(/src="images\/([^"]+)"/g, (_, f) => {
    if (seen.has(f)) return `data-same="${f}"`;
    seen.add(f);
    return `data-name="${f}" src="data:image/${f.endsWith('.jpg') ? 'jpeg' : 'png'};base64,${fs.readFileSync(path.join(root, 'docs', 'images', f)).toString('base64')}"`;
  });
}

export function guide() {
  const version = JSON.parse(read('package.json')).version,
    page = read('build', 'guide.html');
  const parts = PARTS.map(([f, at]) => `<section>\n${html(read('docs', f), at)}\n</section>`).join('\n');
  return guarded(pictures(page.replaceAll('/*VERSION*/', version).replace('<!--PARTS-->', () => parts)));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = process.argv[2] || path.join(root, 'START HERE.html');
  fs.writeFileSync(out, guide());
  console.log('Wrote', out);
}

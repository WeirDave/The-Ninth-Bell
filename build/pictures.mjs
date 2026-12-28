// The pictures of the web page: the one that is shown beside a link to it, and the icon for a home screen. They are made when the page is
// written, from docs/images/title.png and from the bell below, with nothing but what Node brings along.
import zlib from 'node:zlib';

/** Reads a PNG with eight bits to a channel, as the pictures in docs/images are, into { w, h, d } with three bytes to a dot. */
export function readPng(file) {
  let at = 8,
    head = null,
    colours = null;
  const parts = [];
  while (at < file.length) {
    const n = file.readUInt32BE(at),
      kind = file.toString('latin1', at + 4, at + 8),
      body = file.subarray(at + 8, at + 8 + n);
    at += n + 12;
    if (kind === 'IHDR') head = body;
    else if (kind === 'PLTE') colours = body;
    else if (kind === 'IDAT') parts.push(body);
  }
  const w = head.readUInt32BE(0),
    h = head.readUInt32BE(4),
    type = head[9],
    many = { 2: 3, 3: 1, 6: 4 }[type];
  if (head[8] !== 8 || !many || head[12]) throw new Error('This kind of PNG cannot be read');
  const raw = zlib.inflateSync(Buffer.concat(parts)),
    line = w * many,
    rows = Buffer.alloc(line * h);
  for (let y = 0; y < h; y++)
    for (let i = 0, f = raw[y * (line + 1)]; i < line; i++) {
      const o = y * line + i,
        a = i < many ? 0 : rows[o - many],
        b = y ? rows[o - line] : 0,
        c = y && i >= many ? rows[o - line - many] : 0;
      const p = a + b - c,
        pa = Math.abs(p - a),
        pb = Math.abs(p - b),
        pc = Math.abs(p - c);
      rows[o] = raw[y * (line + 1) + 1 + i] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f];
    }
  const d = Buffer.alloc(w * h * 3);
  for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) d[i * 3 + k] = type === 3 ? colours[rows[i] * 3 + k] : rows[i * many + k];
  return { w, h, d };
}

/** Writes { w, h, d } as a PNG. Each row is stored as what changes from the dot before it or from the row above it, whichever is less. */
export function writePng({ w, h, d }) {
  const line = w * 3,
    out = Buffer.alloc((line + 1) * h);
  for (let y = 0; y < h; y++) {
    const row = f => {
      const L = Buffer.alloc(line);
      for (let i = 0; i < line; i++) {
        const o = y * line + i;
        L[i] = d[o] - (f === 1 ? (i < 3 ? 0 : d[o - 3]) : f === 2 && y ? d[o - line] : 0);
      }
      return L;
    };
    const sum = L => L.reduce((n, v) => n + (v > 127 ? 256 - v : v), 0),
      [f, best] = [0, 1, 2].map(k => [k, row(k)]).sort((a, b) => sum(a[1]) - sum(b[1]))[0];
    out[y * (line + 1)] = f;
    best.copy(out, y * (line + 1) + 1);
  }
  const part = (kind, body) => {
    const b = Buffer.alloc(body.length + 12);
    b.writeUInt32BE(body.length, 0);
    b.write(kind, 4, 'latin1');
    body.copy(b, 8);
    b.writeUInt32BE(zlib.crc32(b.subarray(4, body.length + 8)), body.length + 8);
    return b;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head[8] = 8;
  head[9] = 2;
  return Buffer.concat([
    Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'),
    part('IHDR', head),
    part('IDAT', zlib.deflateSync(out, { level: 9 })),
    part('IEND', Buffer.alloc(0)),
  ]);
}

/** Where the title screen ends and its buttons begin, in rows of the picture. */
const STREET = 432;
/** The title without its buttons, in the shape that links are shown in: a little less than twice as wide as it is high. */
export function cover(title) {
  const { w } = title,
    h = Math.round(w / 1.905),
    d = Buffer.alloc(w * h * 3),
    dark = [0x0d, 0x0a, 0x14];
  for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) d[i * 3 + k] = i < w * STREET ? title.d[i * 3 + k] : dark[k];
  return { w, h, d };
}

/** The bell of the icon. The one in the tab, in pixel/page.html, has the same shape. The dark edge is wide enough for a phone that cuts icons round. */
const BELL = [
  '................',
  '................',
  '.......hh.......',
  '......hyyd......',
  '.....hyyydd.....',
  '.....hyyydd.....',
  '.....hyyydd.....',
  '....hyyyyydd....',
  '....hyyyyydd....',
  '....hyyyyydd....',
  '...hyyyyyyydd...',
  '...oooooooooo...',
  '.......yy.......',
  '.......yd.......',
  '................',
  '................',
];
const COLOURS = { '.': [0x12, 0x0f, 0x1a], h: [0xff, 0xe9, 0xa0], y: [0xe0, 0xa8, 0x40], d: [0x9a, 0x62, 0x28], o: [0x6a, 0x3c, 0x20] };
/** The icon, `size` dots wide, which has to be a multiple of sixteen. */
export function icon(size) {
  const k = size / BELL.length,
    d = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) d.set(COLOURS[BELL[(y / k) | 0][(x / k) | 0]], (y * size + x) * 3);
  return { w: size, h: size, d };
}
/** The same as text for pixel/page.html. */
export function iconText() {
  const hex = c => '%23' + c.map(v => v.toString(16).padStart(2, '0')).join(''),
    P = {};
  BELL.forEach((r, y) => {
    for (const m of r.matchAll(/([hydo])\1*/g)) (P[m[1]] ||= []).push(`M${m.index} ${y}h${m[0].length}v1H${m.index}z`);
  });
  return `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' shape-rendering='crispEdges'><path fill='${hex(COLOURS['.'])}' d='M0 0h16v16H0z'/>${Object.entries(
    P,
  )
    .map(([c, L]) => `<path fill='${hex(COLOURS[c])}' d='${L.join('')}'/>`)
    .join('')}</svg>`;
}

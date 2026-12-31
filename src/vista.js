// The view behind the bell of the title: the night, the moon, the hill with the abbey and the roofs of Vessen, where the pixel version has them too.
import * as THREE from 'three';
import { ABBEY, FOOT, HOUSES, MOON, SEAS, SKY, STARS, glow, hillAt } from '../pixel/vista.js';

const FAR = '#1a1230',
  NEAR = '#0a0713',
  SNOW = '#8f88bd';
/** Paints it `w` by `h` dots large. The picture keeps its shape: in a wide window the hill and the roofs go on at the sides, and in a narrow one they are cut off there. */
export function paint(q, w, h) {
  const k = h / 270,
    side = (w / k - 480) / 2,
    left = -side,
    right = 480 + side;
  q.setTransform(k, 0, 0, k, side * k, 0);
  const sky = q.createLinearGradient(0, 0, 0, FOOT);
  for (let i = 0; i <= 24; i++) {
    const v = glow((i / 24) * FOOT) * (SKY.length - 1),
      a = Math.min(SKY.length - 2, Math.floor(v));
    sky.addColorStop(i / 24, '#' + new THREE.Color(SKY[a]).lerp(new THREE.Color(SKY[a + 1]), v - a).getHexString());
  }
  q.fillStyle = sky;
  q.fillRect(left, 0, right - left, 270);
  for (const s of STARS)
    for (const x of [s.x, s.x - 480, s.x + 480]) {
      q.fillStyle = s.bright ? '#e8e4ff' : '#6a62a0';
      q.beginPath();
      q.arc(x, s.y, s.bright ? 0.5 : 0.35, 0, 7);
      q.fill();
    }
  // The moon in its haze.
  const { x: mx, y: my, r, haze } = MOON,
    round = (x, y, s, c) => {
      q.fillStyle = c;
      q.beginPath();
      q.arc(x, y, s, 0, 7);
      q.fill();
    },
    mist = q.createRadialGradient(mx, my, r, mx, my, haze * 1.4);
  mist.addColorStop(0, '#6a60a880');
  mist.addColorStop(1, '#2c245000');
  round(mx, my, haze * 1.4, mist);
  const light = q.createRadialGradient(mx + 3, my - 3, 2, mx, my, r);
  light.addColorStop(0, '#d8d4c8');
  light.addColorStop(0.75, '#bdb7bf');
  light.addColorStop(1, '#8a84aa');
  round(mx, my, r, light);
  for (const [x, y, s] of SEAS) round(mx + x + s / 2, my + y + 1, s * 0.62, '#8f8a9c90');
  // The hill, and the abbey on it with a light that does not belong there.
  q.beginPath();
  q.moveTo(left, 270);
  for (let x = left; x <= right; x += 2) q.lineTo(x, hillAt(x));
  q.lineTo(right, 270);
  q.fillStyle = FAR;
  q.fill();
  q.strokeStyle = '#6a5c98';
  q.lineWidth = 0.6;
  q.stroke();
  const shape = (L, c) => {
      q.fillStyle = c;
      q.beginPath();
      L.forEach(([x, y]) => q.lineTo(x, y));
      q.fill();
    },
    ridge = L => {
      q.beginPath();
      L.forEach(([x, y]) => q.lineTo(x, y));
      q.stroke();
    };
  for (const n of ['tower', 'nave']) {
    const [x, y, a, b] = ABBEY[n],
      top = [x + a / 2, y - ABBEY.up[n]],
      flat = n === 'nave' ? [x + a / 2 + 7, y - ABBEY.up[n]] : top,
      from = n === 'nave' ? [x + a / 2 - 7, y - ABBEY.up[n]] : top;
    shape([[x, y + b], [x, y], from, flat, [x + a, y], [x + a, y + b]], FAR); // prettier-ignore
    ridge([[x, y], from, flat, [x + a, y]]); // prettier-ignore
  }
  ABBEY.windows.forEach(([x, y, a, b], i) => {
    const c = q.createRadialGradient(x + a / 2, y + b / 2, 0, x + a / 2, y + b / 2, 9);
    c.addColorStop(0, '#a868f070');
    c.addColorStop(1, '#a868f000');
    round(x + a / 2, y + b / 2, 9, c);
    q.fillStyle = i ? '#a868f0' : '#c890ff';
    q.fillRect(x, y, a, b);
  });
  // The roofs, with snow on them and a light here and there.
  const span = HOUSES.at(-1).x + HOUSES.at(-1).w - 2 - HOUSES[0].x;
  for (const by of [-span, 0, span])
    for (const { x: at, w: a, top, lit } of HOUSES) {
      const x = at + by,
        half = a / 2,
        peak = top - half + 9;
      shape([[x + 1, 270], [x + 1, top + 9], [x + half, peak], [x + a - 1, top + 9], [x + a - 1, 270]], NEAR); // prettier-ignore
      q.fillStyle = NEAR;
      q.fillRect(x + 5, top - 5, 4, 9);
      q.strokeStyle = SNOW;
      q.lineWidth = 1.1;
      ridge([[x - 1, top + 10], [x + half, peak], [x + a + 1, top + 10]]); // prettier-ignore
      ridge([[x + 4, top - 5], [x + 10, top - 5]]); // prettier-ignore
      (lit || []).forEach((c, i) => {
        q.fillStyle = c;
        q.fillRect(x + half + [-5, 2][i], top + 12, 3, 4);
      });
    }
}
/** The same as a background that is painted anew whenever the shape of the window has changed. */
export class Vista {
  constructor() {
    this.cv = document.createElement('canvas');
    this.shape = 0;
  }
  /** The texture for a window of this shape. */
  at(aspect) {
    const h = 1080,
      w = Math.min(3840, Math.max(540, Math.round((h * aspect) / 16) * 16));
    if (w === this.shape) return this.map;
    this.shape = w;
    this.cv.width = w;
    this.cv.height = h;
    paint(this.cv.getContext('2d'), w, h);
    this.map?.dispose();
    this.map = new THREE.CanvasTexture(this.cv);
    this.map.colorSpace = THREE.SRGBColorSpace;
    return this.map;
  }
}

// The abbey cat: large, grey, striped and rather fat, sitting up with its tail round its feet.
// It is modelled facing +Z, and turned towards the camera when it is placed.
import { mat, memo } from './builder.js';
import { clamp, lerp, smooth, hypot3 } from './util.js';
import { smin, smax, cap, ell, lines, sculpt, tube, curve } from './sculpt.js';

const FUR = [0, 0.95, 0, 14],
  SKIN = [0, 0.55, 0, 0],
  EYE = [0, 0.25, 0.55, 0],
  WHISKER = [0, 0.6, 0.1, 0];
// The tail lies on the floor: from the rump, round the cat's left side, to the front of its paws.
const BENDS = [
  [0.02, 0.05, -0.2],
  [0.13, 0.036, -0.19],
  [0.198, 0.032, -0.09],
  [0.205, 0.032, 0.03],
  [0.165, 0.032, 0.135],
  [0.085, 0.032, 0.197],
  [0.0, 0.03, 0.212],
  [-0.055, 0.028, 0.205],
].map((p, i) => [i / 7, ...p]);
const JOINTS = 18,
  TAIL = Array.from({ length: JOINTS + 1 }, (_, i) => curve(BENDS, i / JOINTS)),
  thick = k => lerp(0.031, 0.021, k);
const EAR = 2.2; // how much thinner an ear is from front to back than from side to side

function shape(x0, y, z) {
  const x = Math.abs(x0);
  let d = ell(x, y, z, 0, 0.138, -0.07, 0.152, 0.146, 0.15);
  d = smin(d, cap(x, y, z, 0, 0.17, -0.05, 0, 0.3, 0.035, 0.126, 0.08), 0.05);
  d = smin(d, ell(x, y, z, 0, 0.235, 0.062, 0.07, 0.095, 0.05), 0.035);
  // Hind legs, folded
  d = smin(d, ell(x, y, z, 0.12, 0.095, -0.025, 0.052, 0.09, 0.105), 0.018);
  d = smin(d, cap(x, y, z, 0.132, 0.022, 0.0, 0.126, 0.022, 0.092, 0.024, 0.027), 0.014);
  // Front legs
  let leg = cap(x, y, z, 0.046, 0.22, 0.075, 0.042, 0.03, 0.118, 0.037, 0.0235);
  leg = smin(leg, ell(x, y, z, 0.043, 0.02, 0.138, 0.028, 0.022, 0.034), 0.014);
  d = smin(d, leg, 0.016);
  // Neck and head
  d = smin(d, cap(x, y, z, 0, 0.3, 0.035, 0, 0.375, 0.065, 0.074, 0.062), 0.03);
  let h = ell(x, y, z, 0, 0.408, 0.085, 0.079, 0.066, 0.072);
  h = smin(h, ell(x, y, z, 0.043, 0.388, 0.1, 0.04, 0.034, 0.04), 0.02);
  h = smin(h, ell(x, y, z, 0, 0.402, 0.142, 0.017, 0.022, 0.026), 0.018);
  h = smin(h, ell(x, y, z, 0.0145, 0.379, 0.155, 0.02, 0.0155, 0.019), 0.008);
  h = smin(h, ell(x, y, z, 0, 0.363, 0.142, 0.017, 0.012, 0.018), 0.008);
  h = smax(h, -ell(x, y, z, 0.034, 0.412, 0.158, 0.019, 0.014, 0.014), 0.008); // eye sockets
  const ez = (z - 0.073) * EAR;
  if (y > 0.42) {
    let ear = cap(x, y, ez, 0.05, 0.445, 0, 0.066, 0.508, 0, 0.036, 0.004);
    ear = smax(ear, -cap(x, y, ez, 0.051, 0.452, 0.03, 0.065, 0.496, 0.014, 0.026, 0.002), 0.004);
    h = smin(h, ear / 1.5, 0.01);
  }
  d = smin(d, h, 0.02);
  if (y > 0.13) return d; // nothing of the tail is as high as this
  let t = 9;
  for (let i = 1; i <= JOINTS; i++) t = Math.min(t, cap(x0, y, z, ...TAIL[i - 1], ...TAIL[i], thick((i - 1) / JOINTS), thick(i / JOINTS)));
  return smin(d, t, 0.012);
}
const mix = (a, b, k) => a.map((e, i) => lerp(e, b[i], k)),
  step = (a, b, v) => smooth(clamp((v - a) / (b - a), 0, 1)),
  GREY = [0.17, 0.185, 0.23],
  DARK = [0.045, 0.044, 0.055],
  PALE = [0.56, 0.54, 0.5],
  PINK = [0.3, 0.17, 0.155];
/** Dark stripes over grey, with a pale bib, muzzle and feet. */
function coat(x0, y, z) {
  const x = Math.abs(x0),
    wave = 0.012 * Math.sin(x * 40 + y * 9);
  let s, pale;
  const along = tailAt(x0, y, z);
  if (along !== null) {
    s = along > 0.88 ? 1 : step(0.1, 0.7, Math.sin(along * 44));
    pale = 0;
  } else if (y > 0.335 + Math.max(0, 0.05 - z) * 0.4) {
    // Head: lines up the forehead, and bars across the cheeks
    s = step(0.2, 0.75, Math.cos(x * 210)) * step(0.428, 0.442, y) * step(0.05, 0.03, x);
    s = Math.max(s, step(0.35, 0.8, Math.sin((y + x * 0.35) * 190)) * step(0.05, 0.062, x) * step(0.45, 0.435, y));
    if (z < 0.05) s = Math.max(s, step(0.2, 0.8, Math.sin(y * 130)) * 0.8);
    pale = Math.max(step(0.398, 0.386, y) * step(0.115, 0.135, z), step(0.36, 0.348, y) * step(0.07, 0.1, z));
    if (y > 0.468 && z > 0.074 && ear(x, y)) return PINK;
  } else {
    s = step(0.1, 0.7, Math.sin((z * 0.75 - y * 0.35 + wave) * 125));
    if (z > 0.06) s = step(0.3, 0.8, Math.sin(y * 120)) * step(0.05, 0.08, y); // rings on the front legs
    const back = step(0.024, 0.012, x) * step(0.0, -0.05, z); // the dark line down the back
    s = Math.max(s, back);
    pale = Math.max(
      step(0.062, 0.044, x + (0.31 - y) * 0.12) * step(0.065, 0.085, z) * step(0.13, 0.17, y),
      step(0.05, 0.038, y) * step(0.03, 0.05, z),
    );
  }
  return mix(mix(GREY, DARK, s * 0.85), PALE, pale);
}
const ear = (x, y) => Math.abs(x - lerp(0.051, 0.066, (y - 0.452) / 0.058)) < lerp(0.02, 0.004, clamp((y - 0.452) / 0.058, 0, 1));
/** How far along the tail a point is, from 0 to 1, or null when it is on the body. */
function tailAt(x, y, z) {
  if (y > 0.07) return null;
  for (let i = 3; i <= JOINTS; i++) {
    const [a, , b] = TAIL[i - 1],
      [c, , e] = TAIL[i],
      t = clamp(((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2), 0, 1);
    if (hypot3(x - lerp(a, c, t), y - 0.031, z - lerp(b, e, t)) < 0.034) return (i - 1 + t) / JOINTS;
  }
  return null;
}
const cat = () =>
  memo('abbeycat', () =>
    sculpt(
      shape,
      lines(-0.19, [-0.1, 0.013], [0.1, 0.0085], [0.25, 0.013]),
      lines(-0.045, [0.33, 0.013], [0.54, 0.0075]),
      lines(-0.25, [0.02, 0.015], [0.25, 0.0085]),
      { tint: coat, ao: 0.016, dark: 0.6 },
    ),
  );
const ball = () => memo('abbeycateye', () => sculpt((x, y, z) => hypot3(x, y, z) - 1, ...[0, 0, 0].map(() => lines(-1.3, [1.3, 0.2]))));
const whisker = (s, i) =>
  memo(`abbeycatwhisker${s}${i}`, () =>
    tube(
      [0, 0.5, 1].map(t => [s * (0.026 + t * 0.085), 0.38 - i * 0.006 + t * (0.018 - i * 0.016) - t * t * 0.012, 0.166 - t * 0.03]),
      t => 0.0011 * (1 - t * 0.7),
      4,
    ),
  );
export function abbeyCat(A) {
  const size = 1.25, // large, so that it is still a cat from the height of the camera
    M = mat(0, 0, 0, 0, 0.6, 0, size),
    at = (...a) => M.clone().multiply(mat(...a));
  A(cat(), M, '#ffffff', FUR);
  for (const s of [-1, 1]) {
    A(ball(), at(s * 0.034, 0.412, 0.141, 0, s * 0.3, s * 0.2, 0.0165, 0.0135, 0.0125), '#b8cc48', EYE);
    A(ball(), at(s * 0.0355, 0.412, 0.1505, 0, s * 0.3, 0, 0.0055, 0.0118, 0.0042), '#050505', SKIN);
    for (let i = 0; i < 3; i++) A(whisker(s, i), M, '#d8d4cc', WHISKER);
  }
  A(ball(), at(0, 0.3915, 0.171, 0.3, 0, 0, 0.0075, 0.0052, 0.005), '#b06a68', SKIN);
}

// The instruments of the music, worked out sample by sample as they are first needed: harpsichord, harp, lute, flute, viol, humming voices, clapping hands, and light drums. There are no recordings.

/** Samples a second. Half of what a speaker plays is enough for these, and takes half the memory. */
export const RATE = 22050;
const TAU = Math.PI * 2;

/**
 * A plucked string is a row of partials that die away, the high ones first.
 * - `at`: where along the string it is plucked. Near the end is thin and bright, near the middle is round.
 * - `dull`: how much weaker each higher partial is. `fade`: how fast the note dies. `damp`: how much faster the high partials do.
 * - `rows`: the strings that sound together, as [times the pitch, loudness]. `soft`: seconds until it is at its loudest. `click`: the noise of the plectrum.
 */
const STRINGS = {
  harpsichord: {
    secs: 1.8,
    at: 0.11,
    dull: 0.75,
    fade: 1.7,
    damp: 0.05,
    rows: [
      [1, 1],
      [1.0012, 0.7],
      [2.001, 0.4],
    ],
    soft: 0.001,
    click: 0.1,
  },
  harp: { secs: 2.4, at: 0.42, dull: 1.7, fade: 1.5, damp: 0.3, rows: [[1, 1]], soft: 0.004, click: 0 },
  lute: {
    secs: 1.6,
    at: 0.23,
    dull: 1.25,
    fade: 2.6,
    damp: 0.13,
    rows: [
      [1, 1],
      [1.0015, 0.6],
    ],
    soft: 0.002,
    click: 0.03,
  },
};
function pluck(o, f, rnd) {
  const n = (o.secs * RATE) | 0,
    w = new Float32Array(n),
    slow = o.fade * Math.sqrt(f / 220);
  for (const [times, v] of o.rows)
    for (let k = 1; k <= 32 && f * times * k < RATE * 0.45; k++) {
      const a = (v * Math.sin(Math.PI * k * o.at)) / k ** o.dull,
        turn = (TAU * f * times * k) / RATE,
        r = Math.exp((-slow * (1 + o.damp * k)) / RATE),
        c = 2 * r * Math.cos(turn),
        rr = r * r;
      let before = 0,
        now = r * Math.sin(turn) * a;
      for (let i = 1; i < n; i++) {
        w[i] += now;
        const next = c * now - rr * before;
        before = now;
        now = next;
      }
    }
  for (let i = 0; i < 0.006 * RATE; i++) w[i] += (rnd() * 2 - 1) * o.click * (1 - i / (0.006 * RATE));
  for (let i = 0; i < o.soft * RATE; i++) w[i] *= i / (o.soft * RATE);
  return w;
}

/** A wooden flute: nearly a pure tone, with a little breath in it, that begins to waver once it is held. */
function flute(f, rnd) {
  const n = 3 * RATE,
    w = new Float32Array(n),
    q = 2 * Math.cos((TAU * f) / RATE) * 0.985;
  let turn = 0,
    b1 = 0,
    b2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE,
      held = Math.min(1, Math.max(0, (t - 0.22) / 0.4)),
      wave = Math.sin(TAU * 5.1 * t);
    turn += (TAU * f * (1 + 0.0045 * held * wave)) / RATE;
    const breath = (rnd() * 2 - 1) * 0.012 + q * b1 - 0.985 ** 2 * b2;
    b2 = b1;
    b1 = breath;
    const on = 1 - Math.exp(-t / 0.022);
    w[i] =
      on *
      ((1 + 0.1 * held * wave) *
        (Math.sin(turn) + 0.24 * Math.sin(2 * turn) * on + 0.13 * Math.sin(3 * turn) * on + 0.03 * Math.sin(4 * turn)) +
        breath * (0.35 + 1.2 * Math.exp(-t / 0.05)));
  }
  return w;
}

/** Four people humming, each a little beside the others in pitch and time. One turn of the voice is worked out first, or a note would take too long for a frame. */
function hum(f) {
  const n = 2.4 * RATE,
    w = new Float32Array(n),
    SIZE = 1024,
    turn = new Float32Array(SIZE);
  for (let k = 1; k <= 7 && f * k < RATE * 0.45; k++) {
    // A closed mouth lets through what lies near 330 hertz, and little above.
    const a = (1 + 1.2 * Math.exp(-(((f * k - 330) / 170) ** 2))) / k ** 1.9;
    for (let i = 0; i < SIZE; i++) turn[i] += a * Math.sin((TAU * k * i) / SIZE);
  }
  // Equal voices would cancel each other out on some notes. One leads, and all of them begin in step.
  for (const [p, [v, off]] of [
    [1, 0],
    [0.24, 0.0019],
    [0.2, -0.0024],
    [0.14, 0.0041],
  ].entries()) {
    const step = (f * (1 + off) * SIZE) / RATE,
      sway = (TAU * (4.6 + p * 0.35)) / RATE,
      late = (p * 0.025 * RATE) | 0;
    let at = step * late;
    for (let i = late; i < n; i++) {
      at += step * (1 + 0.003 * Math.sin(sway * i + p));
      w[i] += v * (1 - Math.exp((late - i) / (0.09 * RATE))) * turn[at & (SIZE - 1)];
    }
  }
  return w;
}

/** A viol, played with a bow: the note swells, and begins to waver once it is held. One turn of the string is worked out first, as for the voices. */
function viol(f, rnd) {
  const n = 3.8 * RATE,
    w = new Float32Array(n),
    SIZE = 1024,
    turn = new Float32Array(SIZE);
  for (let k = 1; k <= 24 && f * k < RATE * 0.4; k++) {
    // The wooden body answers best near 290 and 480 hertz, and lets little through above 1500.
    const g = f * k,
      a = (1 + 0.9 * Math.exp(-(((g - 290) / 90) ** 2)) + 0.7 * Math.exp(-(((g - 480) / 120) ** 2))) / k ** 0.95 / (1 + (g / 1500) ** 3);
    for (let i = 0; i < SIZE; i++) turn[i] += a * Math.sin((TAU * k * i) / SIZE + k * k * 0.7);
  }
  let at = 0,
    hair = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE,
      held = Math.min(1, Math.max(0, (t - 0.35) / 0.6));
    at += ((f * SIZE) / RATE) * (1 + 0.0035 * held * Math.sin(TAU * 4.7 * t));
    hair += 0.3 * (rnd() * 2 - 1 - hair);
    w[i] = (1 - Math.exp(-t / 0.075)) * (turn[at & (SIZE - 1)] * (1 + 0.05 * Math.sin(TAU * 0.9 * t)) + hair * 0.05);
  }
  return w;
}

/** A few people clapping, not quite together. */
function clap(rnd) {
  const n = (0.16 * RATE) | 0,
    w = new Float32Array(n);
  let a = 0,
    b = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    let v = 0;
    for (const o of [0, 0.009, 0.019, 0.028]) if (t >= o) v += Math.exp((o - t) * (o > 0.02 ? 38 : 160));
    a += 0.45 * (rnd() * 2 - 1 - a);
    b += 0.12 * (a - b);
    w[i] = (a - b) * v * Math.min(1, t / 0.0015);
  }
  return w;
}

/** A skin or a small bell: [pitch, loudness, how fast it dies] for each part, and a noise as [loudness, how fast it dies, how dull from 0 to 1]. */
const DRUMS = {
  // The flat of the hand in the middle of a frame drum.
  k: {
    secs: 0.5,
    parts: [
      [88, 1, 9],
      [140, 0.45, 14],
      [188, 0.25, 19],
      [203, 0.18, 22],
    ],
    noise: [0.5, 90, 0.85],
  },
  // Fingers at its rim.
  s: {
    secs: 0.22,
    parts: [
      [235, 0.5, 32],
      [374, 0.4, 38],
      [503, 0.3, 45],
      [624, 0.2, 50],
    ],
    noise: [0.8, 55, 0.45],
  },
  // The jingles of a tambourine.
  h: {
    secs: 0.22,
    parts: [
      [5210, 0.3, 30],
      [6380, 0.3, 26],
      [7450, 0.25, 34],
      [8630, 0.2, 38],
    ],
    noise: [0.25, 60, 0],
  },
};
function strike(o, rnd) {
  const n = (o.secs * RATE) | 0,
    w = new Float32Array(n),
    [v, fast, dull] = o.noise;
  let last = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    last = last * dull + (rnd() * 2 - 1) * (1 - dull);
    w[i] = v * last * Math.exp(-t * fast);
    // The skin is tightest at the stroke, so that the pitch sinks a little.
    for (const [f, a, d] of o.parts) w[i] += a * Math.exp(-t * d) * Math.sin(TAU * f * (t + 0.003 * (1 - Math.exp(-t * 40))));
    w[i] *= Math.min(1, t / 0.0015);
  }
  return w;
}

export const TUNED = [...Object.keys(STRINGS), 'flute', 'hum', 'viol'],
  BEATEN = [...Object.keys(DRUMS), 'c'];
/** One note of an instrument, from silence to silence, with its loudest sample at 1. `f` is in hertz, and means nothing to a drum. */
export function bandWave(what, f, rnd = Math.random) {
  const own = { flute, hum, viol, c: (_, r) => clap(r) }[what],
    w = DRUMS[what] ? strike(DRUMS[what], rnd) : own ? own(f, rnd) : pluck(STRINGS[what], f, rnd),
    end = (w.length * 0.12) | 0;
  let top = 0;
  for (let i = 0; i < w.length; i++) {
    if (i >= w.length - end) w[i] *= (w.length - 1 - i) / end;
    top = Math.max(top, Math.abs(w[i]));
  }
  for (let i = 0; i < w.length; i++) w[i] /= top;
  return w;
}

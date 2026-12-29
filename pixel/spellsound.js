// What spells and prayers sound like. `make` gets the tools of sound.js: a tone, a rush of noise, the small bell and the choir.
// Each family keeps to itself, so that a spell is known by ear: fire roars low, cold rings high, lightning cracks, prayers are bells and voices in D like the choir.
export const make = ({ tone, noise, bell, choir }) => {
  /** Notes one after the other, `gap` seconds apart. */
  const notes = (L, long, gap, o = {}) => L.forEach((f, i) => tone(f, long, { w: 'sine', v: 0.08, ...o, at: (o.at || 0) + i * gap }));
  /** Many tiny cracks within `long` seconds, as of embers, ice or static. */
  const crackle = (n, long, v, f = 5000, at = 0) => {
    for (let i = 0; i < n; i++)
      noise(0.012 + Math.random() * 0.025, f * (0.7 + Math.random() * 0.6), v * (0.4 + Math.random() * 0.6), f * 0.4, {
        at: at + (i / n) * long + Math.random() * 0.03,
        kind: 'bandpass',
      });
  };
  return {
    // ---- what flies, and where it strikes. `n` counts the bolts of one Magic Missile, each a little higher than the last.
    dart: (n = 0) => {
      const f = 740 * 2 ** ([0, 4, 7, 12, 16][n % 5] / 12);
      tone(f * 2, 0.2, { to: f, w: 'triangle', v: 0.08, rise: 0.012 });
      noise(0.16, 2200, 0.09, 6500, { kind: 'bandpass', rise: 0.04 });
    },
    sting: () => {
      tone(1760, 0.1, { to: 520, w: 'triangle', v: 0.1 });
      tone(190, 0.11, { to: 70, w: 'triangle', v: 0.18 });
      noise(0.08, 5200, 0.16, 900);
    },
    spark: () => {
      crackle(9, 0.2, 0.34, 6000);
      tone(2300, 0.17, { to: 260, w: 'sawtooth', v: 0.05 });
      tone(118, 0.2, { w: 'sawtooth', v: 0.05 });
    },
    flick: () => {
      noise(0.32, 500, 0.24, 1900, { kind: 'bandpass', rise: 0.05 });
      crackle(5, 0.25, 0.16, 3200, 0.05);
    },
    chill: () => {
      noise(0.4, 7500, 0.09, 2600, { kind: 'highpass', rise: 0.08 });
      notes([2349, 2960, 3520], 0.32, 0.05, { v: 0.035 });
    },
    freeze: () => {
      crackle(9, 0.22, 0.26, 6800);
      notes([3520, 2960, 4186, 2489], 0.4, 0.035, { v: 0.04 });
      noise(0.14, 1500, 0.14, 300);
    },
    lights: () => {
      for (let i = 0; i < 5; i++)
        tone([880, 1109, 1319, 1480, 1760][i], 0.12, { at: i * 0.03, to: [1760, 2217, 2637, 2960, 3520][i], w: 'triangle', v: 0.045 });
    },
    pops: () => {
      for (let i = 0; i < 5; i++) {
        noise(0.06, 3800 + i * 500, 0.2, 700, { at: i * 0.068 });
        tone([1175, 1480, 1760, 2217, 2349][i], 0.26, { at: i * 0.068, w: 'sine', v: 0.055 });
      }
    },
    hum: () => {
      tone(294, 0.42, { to: 587, w: 'triangle', v: 0.1, rise: 0.06 });
      tone(297, 0.42, { to: 592, w: 'triangle', v: 0.08, rise: 0.06 });
    },
    prism: () => {
      noise(0.1, 7000, 0.24, 1500);
      notes([2349, 1760, 1480, 1175, 880, 740], 0.55, 0.028, { v: 0.06 });
      tone(147, 0.4, { to: 60, w: 'triangle', v: 0.24 });
    },
    spit: () => {
      noise(0.24, 1300, 0.2, 4200, { kind: 'bandpass', rise: 0.03 });
      tone(520, 0.2, { to: 170, w: 'triangle', v: 0.09 });
    },
    sizzle: () => {
      noise(1.1, 6500, 0.13, 2600, { kind: 'highpass', rise: 0.03 });
      tone(240, 0.12, { to: 80, w: 'triangle', v: 0.2 });
      for (let i = 0; i < 8; i++) {
        const f = 260 + Math.random() * 320;
        tone(f, 0.07, { at: 0.08 + i * 0.09 + Math.random() * 0.04, to: f * 1.8, w: 'sine', v: 0.06 });
      }
    },
    charm: () => notes([784, 988, 1175, 1568, 1976, 2349], 0.4, 0.062, { v: 0.065, rise: 0.015 }),
    /** The voice of somebody who is not used to being disobeyed: two low notes with an open mouth, and the drum of knees on stone. */
    order: () => {
      for (const [f, at, t] of [
        [147, 0, 0.17],
        [110, 0.15, 0.5],
      ]) {
        tone(f, t, { at, to: f * 0.94, w: 'sawtooth', v: 0.13, rise: 0.02 });
        tone(f * 2, t, { at, to: f * 1.88, w: 'triangle', v: 0.13, rise: 0.02 });
        tone(f * 3.01, t, { at, to: f * 2.8, w: 'sine', v: 0.08, rise: 0.02 });
      }
      noise(0.35, 500, 0.16, 120, { at: 0.15 });
    },
    thud: () => {
      tone(98, 0.3, { to: 38, w: 'sine', v: 0.36 });
      noise(0.14, 700, 0.26, 120);
    },
    /** Links that run out, and a lock that shuts. */
    bind: () => {
      for (let i = 0; i < 7; i++) tone(1250 + ((i * 5) % 7) * 170, 0.09, { at: i * 0.04, w: 'triangle', v: 0.05 });
      tone(294, 0.7, { at: 0.28, w: 'triangle', v: 0.13 });
      tone(311, 0.6, { at: 0.28, w: 'sine', v: 0.06 });
      noise(0.07, 2400, 0.28, 400, { at: 0.28 });
    },
    slow: () => {
      tone(660, 1, { to: 82, w: 'triangle', v: 0.14 });
      tone(440, 1.1, { at: 0.05, to: 58, w: 'sine', v: 0.13 });
      // A clock that ticks ever more slowly.
      [0, 0.12, 0.28, 0.5, 0.82].forEach((at, i) => tone(1900 - i * 190, 0.03, { at, w: 'square', v: 0.06 }));
    },
    drowse: () => {
      noise(0.9, 1800, 0.07, 500, { kind: 'bandpass', rise: 0.3 });
      notes([1175, 880, 740, 587, 440], 0.7, 0.13, { v: 0.075, rise: 0.05 });
    },
    weave: () => {
      noise(0.3, 700, 0.18, 3800, { kind: 'bandpass', rise: 0.05 });
      crackle(8, 0.25, 0.1, 2600, 0.04);
    },
    cling: () => {
      for (let i = 0; i < 5; i++) tone(260 + i * 90, 0.12, { at: i * 0.035, to: 620 + i * 140, w: 'triangle', v: 0.07 });
      noise(0.2, 3200, 0.14, 700);
    },
    glug: () => {
      for (let i = 0; i < 3; i++) tone(150 + i * 40, 0.13, { at: i * 0.08, to: 340 + i * 60, w: 'sine', v: 0.14 });
    },
    splat: () => {
      noise(0.28, 1100, 0.4, 160);
      for (let i = 0; i < 4; i++) tone(130 + i * 55, 0.1, { at: 0.04 + i * 0.05, to: 70 + i * 20, w: 'sine', v: 0.16 });
    },
    swing: () => {
      noise(0.28, 500, 0.2, 1700, { kind: 'bandpass', rise: 0.09 });
    },
    clang: () => {
      bell(1.5, 0.3);
      noise(0.05, 4200, 0.24, 900);
      tone(160, 0.12, { to: 60, w: 'triangle', v: 0.2 });
    },
    // ---- fire
    whoosh: () => {
      noise(0.6, 260, 0.34, 1500, { kind: 'bandpass', rise: 0.12 });
      tone(70, 0.5, { to: 150, w: 'triangle', v: 0.16, rise: 0.1 });
      crackle(6, 0.4, 0.12, 2800);
    },
    burst: () => {
      noise(0.08, 6500, 0.34, 900);
      noise(1.5, 1500, 0.46, 55);
      tone(98, 0.9, { to: 27, w: 'sine', v: 0.44 });
      crackle(12, 0.9, 0.16, 2600, 0.25);
    },
    roar: () => {
      noise(0.95, 480, 0.34, 1700, { rise: 0.1 });
      noise(0.8, 2600, 0.12, 700, { kind: 'bandpass', at: 0.08, rise: 0.1 });
      tone(82, 0.8, { to: 50, w: 'triangle', v: 0.2, rise: 0.06 });
      crackle(9, 0.7, 0.15, 2800, 0.1);
    },
    /** Holy fire comes down with a bell in it. */
    pillar: () => {
      noise(0.16, 5200, 0.16, 1200, { rise: 0.1 });
      noise(1.5, 2000, 0.42, 70, { at: 0.13 });
      tone(73.4, 1.2, { at: 0.13, to: 36, w: 'sine', v: 0.36 });
      notes([293.7, 440, 587.3, 740], 1.3, 0, { at: 0.13, w: 'triangle', v: 0.06 });
      bell(0.75, 0.2);
    },
    // ---- lightning: the crack, and thunder that rolls away behind it
    thunder: () => {
      noise(0.06, 9000, 0.5, 2500);
      crackle(7, 0.24, 0.34, 6000, 0.02);
      noise(0.4, 3200, 0.3, 160, { at: 0.04 });
      noise(1.6, 260, 0.5, 60, { at: 0.12, rise: 0.12 });
      tone(66, 1.1, { at: 0.04, to: 28, w: 'sine', v: 0.32 });
    },
    // ---- cold
    gale: () => {
      noise(1, 900, 0.3, 3200, { kind: 'bandpass', rise: 0.14 });
      noise(0.9, 7000, 0.1, 3500, { kind: 'highpass', rise: 0.1 });
      for (let i = 0; i < 9; i++) tone(2093 + ((i * 7) % 9) * 260, 0.34, { at: 0.12 + i * 0.05, to: 1700, w: 'sine', v: 0.035 });
    },
    hail: () => {
      noise(1.2, 700, 0.24, 1700, { kind: 'bandpass', rise: 0.2 });
      for (let i = 0; i < 20; i++) {
        const at = 0.18 + i * 0.032 + Math.random() * 0.02;
        tone(1500 + Math.random() * 1900, 0.06, { at, to: 600, w: 'triangle', v: 0.06 });
        if (i % 3 === 0) noise(0.05, 2400, 0.2, 300, { at });
      }
      tone(82, 0.7, { at: 0.25, to: 40, w: 'triangle', v: 0.2, rise: 0.1 });
    },
    // ---- what is cast on oneself or on a friend
    /** Panes of force that lock into each other. */
    shield: () => {
      tone(147, 0.8, { to: 220, w: 'triangle', v: 0.16, rise: 0.12 });
      for (let i = 0; i < 4; i++) {
        tone([587, 740, 880, 1175][i], 0.5, { at: 0.08 + i * 0.07, w: 'sine', v: 0.075 });
        noise(0.03, 5000, 0.12, 2000, { at: 0.08 + i * 0.07, kind: 'bandpass' });
      }
    },
    mirror: () => {
      for (let i = 0; i < 9; i++) tone(2093 + ((i * 5) % 9) * 310, 0.36, { at: i * 0.028, w: 'sine', v: 0.045 });
      noise(0.22, 8000, 0.13, 3500, { kind: 'highpass' });
      [0.12, 0.24, 0.36].forEach((at, i) => tone(1175, 0.22, { at, w: 'triangle', v: 0.07 / (i + 1) }));
    },
    haste: () => {
      for (let i = 0; i < 10; i++)
        tone(440 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 24][i] / 12), 0.12, {
          at: 0.34 * (1 - (1 - i / 10) ** 1.7),
          w: 'triangle',
          v: 0.08,
        });
      noise(0.5, 600, 0.2, 4200, { kind: 'bandpass', rise: 0.25 });
    },
    /** A breath that is drawn in, and then nothing. */
    unseen: () => {
      noise(0.75, 4200, 0.15, 350, { kind: 'bandpass', rise: 0.28 });
      notes([1175, 880, 587, 392], 0.4, 0.1, { v: 0.055, rise: 0.05 });
    },
    stone: () => {
      noise(0.75, 240, 0.4, 130, { rise: 0.1 });
      for (let i = 0; i < 6; i++) {
        noise(0.07, 1000 + (i % 3) * 300, 0.3, 160, { at: 0.06 + i * 0.075 });
        tone(150 - i * 12, 0.11, { at: 0.06 + i * 0.075, to: 55, w: 'triangle', v: 0.2 });
      }
    },
    ward: () => {
      notes([587, 740, 880, 1175], 0.9, 0.09, { v: 0.07, rise: 0.02 });
      bell(1, 0.12);
    },
    aid: () => {
      // Two beats of a heart under a warm chord.
      for (const at of [0, 0.17]) tone(73, 0.16, { at, to: 42, w: 'sine', v: 0.36 });
      notes([293.7, 370, 440, 587], 0.9, 0.05, { at: 0.1, w: 'triangle', v: 0.07, rise: 0.05 });
    },
    cure: () => {
      notes([587, 740, 880, 1175, 1480], 0.5, 0.065, { w: 'triangle', v: 0.075, rise: 0.012 });
      tone(293.7, 0.8, { w: 'sine', v: 0.08, rise: 0.12 });
    },
    serious: () => {
      notes([293.7, 440, 587, 740, 880, 1175, 1480, 1760], 0.8, 0.07, { w: 'triangle', v: 0.07, rise: 0.012 });
      tone(146.8, 1.3, { w: 'sine', v: 0.14, rise: 0.2 });
      choir(0.14);
    },
    forge: () => {
      notes([587, 880, 1175], 0.3, 0.06, { v: 0.05, rise: 0.03 });
      bell(1.5, 0.26);
    },
    /** The choir of Bless, lower and with a bell, for the prayer that is said in earnest. */
    prayer: () => {
      choir(0.24, 0.75);
      bell(0.75, 0.12);
    },
    miracle: () => {
      choir(0.3, 1);
      bell(1, 0.2);
      notes([587, 880, 1175, 1480, 1760, 2349], 0.9, 0.09, { at: 0.1, v: 0.04, rise: 0.02 });
    },
    banish: () => {
      bell(0.75, 0.3);
      noise(1, 700, 0.18, 3600, { kind: 'bandpass', rise: 0.2 });
      notes([293.7, 440, 587, 880], 1.1, 0.03, { w: 'triangle', v: 0.075, rise: 0.04 });
    },
    /** The light of a mace that is held up at noon. */
    radiance: () => {
      bell(1, 0.24);
      noise(0.09, 7000, 0.24, 1500);
      noise(0.9, 1300, 0.3, 90);
      notes([587, 740, 880, 1175, 1760], 1, 0, { w: 'triangle', v: 0.05 });
    },
    blink: () => {
      tone(1175, 0.16, { to: 180, w: 'triangle', v: 0.1 });
      tone(180, 0.2, { at: 0.14, to: 1480, w: 'triangle', v: 0.09 });
      noise(0.3, 3000, 0.1, 900, { kind: 'bandpass', rise: 0.1 });
    },
  };
};

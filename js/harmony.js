"use strict";
/* Palette generator. Colour harmonies are hue patterns on the colour wheel. */
const HARMONIES = [["analogous", "Analogous"], ["complementary", "Complementary"], ["split", "Split complementary"], ["triadic", "Triadic"], ["square", "Square"], ["mono", "Monochrome"]];
const HUE_OFFSETS = {analogous: [-36, -18, 0, 18, 36], complementary: [0, 0, 180, 180, 20], split: [0, 150, 210, 0, 210], triadic: [0, 120, 240, 0, 120], square: [0, 90, 180, 270, 0], mono: [0, 0, 0, 0, 0]};
function generatePalette(type, rng = Math.random, locks = [null, null, null, null, null]) {
  const lockedHex = locks.find(Boolean), base = lockedHex ? oklchOf(parseColor(lockedHex)).h : rng() * 360;
  const offs = HUE_OFFSETS[type] || HUE_OFFSETS.analogous, ls = shuffle([0.3, 0.46, 0.62, 0.78, 0.92], rng);
  return Array.from({length: 5}, (_, i) => {
    if (locks[i]) return locks[i].toLowerCase();
    const C = type === "mono" ? 0.03 + rng() * 0.1 : 0.05 + rng() * 0.15;
    return fitOklch({L: ls[i], C, h: (base + offs[i] + (rng() - 0.5) * 12 + 360) % 360});
  });
}
function previewColors(colors) {                                   // pick roles for the sample page: background, text, accent
  const items = colors.map(h => ({h, o: oklchOf(parseColor(h))}));
  const bg = items.reduce((a, b) => b.o.L > a.o.L ? b : a), dark = items.reduce((a, b) => b.o.L < a.o.L ? b : a);
  const accent = items.filter(x => x !== bg).reduce((a, b) => b.o.C > a.o.C ? b : a);
  return {bg: bg.h, text: fixContrast(parseColor(dark.h), parseColor(bg.h), 4.5), accent: accent.h};
}

function padPalette(colors, n = 5) {                               // fill up to n colours with lighter and darker versions of the ones you have
  const out = colors.slice(0, n);
  for (let i = 0; out.length < n; i++) {
    const o = oklchOf(parseColor(colors[i % colors.length])), up = i % 2 === 0;
    out.push(fitOklch({L: clamp(o.L + (up ? 0.2 : -0.2) * (1 + Math.floor(i / colors.length) * 0.5), 0.1, 0.96), C: o.C * 0.8, h: o.h}));
  }
  return out;
}

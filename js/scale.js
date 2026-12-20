"use strict";
/* Shade scale: 11 steps (50 to 950) from one colour, with even lightness steps like Tailwind or Material. */
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const TARGET_L = [0.975, 0.94, 0.88, 0.8, 0.71, 0.62, 0.53, 0.45, 0.37, 0.29, 0.22];
const chromaEnvelope = L => Math.max(0.15, 1 - Math.pow((L - 0.62) / 0.5, 2));
function makeScale(hex) {
  const base = parseColor(hex), o = oklchOf(base);
  let anchor = 0, best = 9;
  TARGET_L.forEach((l, i) => { const d = Math.abs(l - o.L); if (d < best) { best = d; anchor = i; } });
  const k = o.C / chromaEnvelope(TARGET_L[anchor]);
  return STEPS.map((step, i) => i === anchor ? {step, hex: toHex(base), base: true} : {step, hex: fitOklch({L: TARGET_L[i], C: k * chromaEnvelope(TARGET_L[i]), h: o.h}), base: false});
}

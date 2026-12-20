"use strict";
/* Contrast checking with the WCAG 2.x formulas, plus a helper that nudges a colour until it passes. */
const luminance = ({r, g, b}) => 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
function contrastRatio(a, b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
const wcag = r => ({ratio: r, aa: r >= 4.5, aaLarge: r >= 3, aaa: r >= 7, aaaLarge: r >= 4.5, ui: r >= 3});
const bestText = bg => contrastRatio(bg, {r: 0, g: 0, b: 0}) >= contrastRatio(bg, {r: 255, g: 255, b: 255}) ? "#000000" : "#ffffff";
function fixContrast(fg, bg, target = 4.5) {
  if (contrastRatio(fg, bg) >= target) return toHex(fg);
  const o = oklchOf(fg), lighter = luminance(bg) < 0.5;            // move away from the background
  for (let k = 1; k <= 100; k++) {
    const hex = fitOklch({L: lighter ? Math.min(1, o.L + k * 0.01) : Math.max(0, o.L - k * 0.01), C: o.C, h: o.h});
    if (contrastRatio(parseColor(hex), bg) >= target) return hex;
  }
  return lighter ? "#ffffff" : "#000000";
}

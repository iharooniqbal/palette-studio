"use strict";
/* Colour vision deficiency simulation (Machado et al. 2009, full severity), and a check for colours that become hard to tell apart. */
const CVD_TYPES = [["none", "Normal vision"], ["protanopia", "Protanopia (no red cones)"], ["deuteranopia", "Deuteranopia (no green cones)"], ["tritanopia", "Tritanopia (no blue cones)"], ["achromatopsia", "Achromatopsia (no colour)"]];
const CVD = {
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]]
};
function simulate(hex, type) {
  const c = parseColor(hex);
  if (type === "none" || !c) return toHex(c || {r: 0, g: 0, b: 0});
  const lin = [c.r, c.g, c.b].map(toLin);
  if (type === "achromatopsia") { const y = fromLin(0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]); return toHex({r: y, g: y, b: y}); }
  const out = CVD[type].map(row => clamp(row[0] * lin[0] + row[1] * lin[1] + row[2] * lin[2], 0, 1));
  return toHex({r: fromLin(out[0]), g: fromLin(out[1]), b: fromLin(out[2])});
}
function deltaE(a, b) {                                            // distance in OKLab: under about 0.05 looks almost the same
  const x = rgbToOklab(parseColor(a)), y = rgbToOklab(parseColor(b));
  return Math.hypot(x.L - y.L, x.a - y.a, x.b - y.b);
}
function cvdReport(colors, threshold = 0.05) {
  const out = {};
  ["protanopia", "deuteranopia", "tritanopia", "achromatopsia"].forEach(type => {
    const sim = colors.map(c => simulate(c, type)), pairs = [];
    for (let i = 0; i < sim.length; i++) for (let j = i + 1; j < sim.length; j++) if (deltaE(sim[i], sim[j]) < threshold) pairs.push([i, j]);
    out[type] = pairs;
  });
  return out;
}

"use strict";
/* Colour maths: HEX, RGB, HSL and OKLCH (a modern space where equal steps look equal to the eye). */
function parseColor(s) {
  s = String(s).trim().toLowerCase(); let m;
  if ((m = s.match(/^#?([0-9a-f]{3})$/))) return {r: parseInt(m[1][0] + m[1][0], 16), g: parseInt(m[1][1] + m[1][1], 16), b: parseInt(m[1][2] + m[1][2], 16)};
  if ((m = s.match(/^#?([0-9a-f]{6})$/))) return {r: parseInt(m[1].slice(0, 2), 16), g: parseInt(m[1].slice(2, 4), 16), b: parseInt(m[1].slice(4), 16)};
  if ((m = s.match(/^rgb\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})\s*\)$/))) {
    const [r, g, b] = [+m[1], +m[2], +m[3]]; return r > 255 || g > 255 || b > 255 ? null : {r, g, b};
  }
  if ((m = s.match(/^hsl\(\s*(-?[\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%\s*\)$/))) return hslToRgb({h: +m[1], s: +m[2], l: +m[3]});
  return null;
}
const hex2 = n => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, "0");
const toHex = ({r, g, b}) => "#" + hex2(r) + hex2(g) + hex2(b);
function rgbToHsl({r, g, b}) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
  }
  return {h, s: s * 100, l: l * 100};
}
function hslToRgb({h, s, l}) {
  h = (h % 360 + 360) % 360; s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return {r: Math.round(f(0) * 255), g: Math.round(f(8) * 255), b: Math.round(f(4) * 255)};
}
const toLin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const fromLin = c => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
function rgbToOklab({r, g, b}) {
  const R = toLin(r), G = toLin(g), B = toLin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return {L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s};
}
function oklabToLinear({L, a, b}) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
function oklchOf(rgb) {
  const {L, a, b} = rgbToOklab(rgb);
  return {L, C: Math.hypot(a, b), h: (Math.atan2(b, a) * 180 / Math.PI + 360) % 360};
}
function oklchToRgb({L, C, h}) {
  const hr = h * Math.PI / 180, lin = oklabToLinear({L, a: C * Math.cos(hr), b: C * Math.sin(hr)});
  return {rgb: {r: fromLin(clamp(lin[0], 0, 1)), g: fromLin(clamp(lin[1], 0, 1)), b: fromLin(clamp(lin[2], 0, 1))}, inGamut: lin.every(v => v >= -1e-4 && v <= 1 + 1e-4)};
}
function fitOklch(o) {                    // keep lightness and hue, lower the chroma until the colour fits on a screen
  let C = Math.max(0, o.C); const L = clamp(o.L, 0, 1);
  for (let i = 0; i < 40; i++) { const r = oklchToRgb({L, C, h: o.h}); if (r.inGamut) return toHex(r.rgb); C *= 0.93; }
  return toHex(oklchToRgb({L, C: 0, h: o.h}).rgb);
}
const cssRgb = c => `rgb(${c.r}, ${c.g}, ${c.b})`;
const cssHsl = c => { const h = rgbToHsl(c); return `hsl(${Math.round(h.h)}, ${Math.round(h.s)}%, ${Math.round(h.l)}%)`; };
const cssOklch = c => { const o = oklchOf(c); return `oklch(${(o.L * 100).toFixed(1)}% ${o.C.toFixed(3)} ${o.C < 0.002 ? 0 : o.h.toFixed(1)})`; };
const isHex = s => /^#[0-9a-f]{6}$/i.test(s);

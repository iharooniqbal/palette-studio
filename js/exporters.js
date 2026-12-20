"use strict";
/* Turns a palette into code you can paste: CSS, SCSS, JSON, Tailwind config, SVG or plain text. */
const slug = s => (String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")) || "palette";
const toCSS = (colors, name = "palette") => `:root {\n${colors.map((c, i) => `  --${slug(name)}-${i + 1}: ${c};`).join("\n")}\n}\n`;
const toSCSS = (colors, name = "palette") => colors.map((c, i) => `$${slug(name)}-${i + 1}: ${c};`).join("\n") + "\n";
const toJSON = (colors, name = "Palette") => JSON.stringify({name, colors}, null, 2) + "\n";
const toText = colors => colors.map(c => c.toUpperCase()).join("\n") + "\n";
function toSVG(colors) {
  const w = 160, h = 200;
  const rects = colors.map((c, i) => `  <rect x="${i * w}" y="0" width="${w}" height="${h}" fill="${c}"/>\n  <text x="${i * w + w / 2}" y="${h - 14}" text-anchor="middle" font-family="monospace" font-size="16" fill="${bestText(parseColor(c))}">${c.toUpperCase()}</text>`).join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${colors.length * w}" height="${h}" viewBox="0 0 ${colors.length * w} ${h}">\n${rects}\n</svg>\n`;
}
const scaleToCSS = (scale, name = "brand") => `:root {\n${scale.map(s => `  --${slug(name)}-${s.step}: ${s.hex};`).join("\n")}\n}\n`;
const scaleToJSON = (scale, name = "brand") => JSON.stringify({[slug(name)]: Object.fromEntries(scale.map(s => [s.step, s.hex]))}, null, 2) + "\n";
const scaleToTailwind = (scale, name = "brand") => `/** Add inside theme.extend.colors in tailwind.config.js */\nmodule.exports = {\n  theme: {\n    extend: {\n      colors: {\n        ${slug(name)}: {\n${scale.map(s => `          ${s.step}: "${s.hex}",`).join("\n")}\n        },\n      },\n    },\n  },\n};\n`;

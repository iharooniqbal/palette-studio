"use strict";
/* HTML for each screen. */
const TABS = [["generate", "Generate"], ["contrast", "Contrast"], ["scale", "Shades"], ["image", "From image"], ["saved", "Saved"]];
const lockSvg = on => on ? "Locked" : "Lock";

function swatch(hex, i, locked) {
  const c = parseColor(hex), t = bestText(c), o = oklchOf(c);
  return `<div class="sw" style="background:${hex};color:${t}">
    <button class="lock" data-act="lock" data-i="${i}" aria-pressed="${locked}" style="color:${t};border-color:${t}">${lockSvg(locked)}</button>
    <div><button class="hex" data-copy="${hex}" style="color:${t}" title="Copy">${hex.toUpperCase()}</button>
    <small>${cssRgb(c)}<br>${cssHsl(c)}<br>L ${(o.L * 100).toFixed(0)}%</small></div>
    <label class="edit" style="color:${t}">Edit<input type="color" data-act="edit" data-i="${i}" value="${hex}" aria-label="Edit colour ${i + 1}"></label></div>`;
}
function previewCard(colors) {
  const p = previewColors(colors), r = contrastRatio(parseColor(p.text), parseColor(p.bg)), on = bestText(parseColor(p.accent));
  return `<div class="demo" style="background:${p.bg};color:${p.text}"><span class="demo-tag" style="background:${p.accent};color:${on}">New</span>
    <h3 style="color:${p.text}">Your palette in use</h3><p>Body text sits on the lightest colour, with the darkest colour adjusted to stay readable.</p>
    <span class="demo-btn" style="background:${p.accent};color:${on}">Call to action</span><small>Text contrast ${r.toFixed(1)}:1 ${r >= 4.5 ? "(passes AA)" : "(below AA)"}</small></div>`;
}
function generateView(S, ui) {
  const sim = S.settings.cvd, rep = cvdReport(ui.colors);
  const names = {protanopia: "protanopia", deuteranopia: "deuteranopia", tritanopia: "tritanopia", achromatopsia: "no colour vision"};
  const warn = Object.entries(rep).filter(([, p]) => p.length).map(([t, p]) => `<li>With ${names[t]}, colours ${p.map(([i, j]) => `${i + 1} and ${j + 1}`).join(", ")} look almost the same.</li>`).join("");
  const exp = ui.exportKind ? exportBlock(ui) : "";
  return `<div class="bar"><label>Harmony<select id="harmony">${HARMONIES.map(([v, l]) => `<option value="${v}" ${S.settings.harmony === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
    <button class="btn pri" data-act="generate">Generate <small>(Space)</small></button>
    <button class="btn" data-act="savepal">Save palette</button>
    <label>Preview as<select id="cvd">${CVD_TYPES.map(([v, l]) => `<option value="${v}" ${sim === v ? "selected" : ""}>${l}</option>`).join("")}</select></label></div>
  <div class="swatches">${ui.colors.map((c, i) => swatch(c, i, !!ui.locks[i])).join("")}</div>
  ${sim !== "none" ? `<h2>As seen with ${esc(CVD_TYPES.find(t => t[0] === sim)[1])}</h2><div class="simrow">${ui.colors.map(c => `<div style="background:${simulate(c, sim)}"><span style="color:${bestText(parseColor(simulate(c, sim)))}">${simulate(c, sim).toUpperCase()}</span></div>`).join("")}</div>` : ""}
  <section class="card"><h2>Colour-blind check</h2>${warn ? `<ul class="warn">${warn}</ul><p class="muted">Colours this close are hard to tell apart. Change the lightness of one of them.</p>` : `<p class="good">All five colours stay easy to tell apart for the main types of colour blindness.</p>`}</section>
  <div class="grid2"><section class="card"><h2>Try it on a page</h2>${previewCard(ui.colors)}</section>
  <section class="card"><h2>Export</h2><div class="row">${["css", "scss", "json", "svg", "text"].map(k => `<button class="btn sm" data-act="export" data-v="${k}" aria-pressed="${ui.exportKind === k}">${k.toUpperCase()}</button>`).join("")}</div>${exp || `<p class="muted">Pick a format to see the code.</p>`}</section></div>`;
}
function exportBlock(ui) {
  const code = ui.exportText;
  return `<pre class="code">${esc(code)}</pre><div class="row"><button class="btn sm pri" data-act="copyexport">Copy</button><button class="btn sm" data-act="dlexport">Download</button></div>`;
}
function badge(label, ok) { return `<span class="pass ${ok ? "yes" : "no"}"><b>${ok ? "Pass" : "Fail"}</b> ${label}</span>`; }
function contrastView(ui) {
  const fg = parseColor(ui.fg), bg = parseColor(ui.bg), r = contrastRatio(fg, bg), w = wcag(r), fix = r >= 4.5 ? null : fixContrast(fg, bg, 4.5);
  return `<div class="grid2"><section class="card"><h2>Colours</h2>
    <div class="pick"><label>Text colour<span class="two"><input type="color" id="fgp" value="${ui.fg}"><input type="text" id="fgt" value="${ui.fg}" maxlength="7" aria-label="Text colour hex"></span></label>
    <button class="btn sm" data-act="swap" aria-label="Swap colours">⇄ Swap</button>
    <label>Background<span class="two"><input type="color" id="bgp" value="${ui.bg}"><input type="text" id="bgt" value="${ui.bg}" maxlength="7" aria-label="Background hex"></span></label></div>
    <div class="ratio ${w.aa ? "ok" : w.aaLarge ? "mid" : "bad"}"><b>${r.toFixed(2)}</b><span>: 1 contrast ratio</span></div>
    <div class="passes">${badge("Normal text AA (4.5)", w.aa)}${badge("Large text AA (3)", w.aaLarge)}${badge("Normal text AAA (7)", w.aaa)}${badge("Large text AAA (4.5)", w.aaaLarge)}${badge("Icons and buttons (3)", w.ui)}</div>
    ${fix ? `<div class="fix"><span class="chipc" style="background:${fix}"></span><p>Closest readable text colour: <b>${fix.toUpperCase()}</b> (${contrastRatio(parseColor(fix), bg).toFixed(2)}:1)</p><button class="btn sm pri" data-act="applyfix" data-v="${fix}">Use it</button></div>` : `<p class="good">This pair meets WCAG AA for normal text.</p>`}</section>
  <section class="card"><h2>Preview</h2><div class="demo big" style="background:${ui.bg};color:${ui.fg}"><h3 style="color:${ui.fg}">Large heading text</h3><p>Normal body text looks like this. Can you read it comfortably, even on a phone outside?</p><p><b>Bold small label</b> · <a style="color:${ui.fg}" href="#/contrast">A link</a></p></div></section></div>
  <details class="help"><summary>What do the WCAG levels mean?</summary><p>WCAG is the web accessibility standard. <b>AA</b> is the usual legal and practical target: 4.5:1 for normal text, 3:1 for large text (about 24px, or 19px bold) and for icons and button borders. <b>AAA</b> is stricter: 7:1 and 4.5:1.</p></details>`;
}
function scaleView(ui) {
  const scale = makeScale(ui.base), white = {r: 255, g: 255, b: 255}, black = {r: 0, g: 0, b: 0};
  const rows = scale.map(s => { const c = parseColor(s.hex); return `<div class="step" style="background:${s.hex};color:${bestText(c)}"><b>${s.step}</b><button class="hex" data-copy="${s.hex}" style="color:inherit">${s.hex.toUpperCase()}</button><small>${s.base ? "your colour · " : ""}white ${contrastRatio(c, white).toFixed(1)} · black ${contrastRatio(c, black).toFixed(1)}</small></div>`; }).join("");
  return `<section class="card"><h2>Shade scale</h2><p class="muted">Pick one colour. You get 11 even steps from very light to very dark, the way design systems like Tailwind do it.</p>
  <div class="pick"><label>Base colour<span class="two"><input type="color" id="bp" value="${ui.base}"><input type="text" id="bt" value="${ui.base}" maxlength="7" aria-label="Base colour hex"></span></label>
  <label>Name<input type="text" id="sname" value="${esc(ui.scaleName)}" maxlength="20"></label></div></section>
  <div class="scale">${rows}</div>
  <section class="card"><h2>Export the scale</h2><div class="row">${["css", "json", "tailwind"].map(k => `<button class="btn sm" data-act="exportscale" data-v="${k}" aria-pressed="${ui.exportKind === k}">${k === "tailwind" ? "TAILWIND" : k.toUpperCase()}</button>`).join("")}</div>${ui.exportKind && ["css", "json", "tailwind"].includes(ui.exportKind) ? exportBlock(ui) : `<p class="muted">Pick a format to see the code.</p>`}</section>`;
}
function imageView(ui) {
  return `<section class="card"><h2>Palette from a photo</h2><p class="muted">Choose any image. The colours are found on your device and the picture is never uploaded.</p>
  <div class="drop" id="drop"><input type="file" id="imgf" accept="image/*" aria-label="Choose an image"><span>Drop an image here, or choose a file</span></div>
  <div class="row"><label>Number of colours <select id="kn">${[3, 4, 5, 6, 7, 8].map(n => `<option ${n === ui.k ? "selected" : ""}>${n}</option>`).join("")}</select></label></div></section>
  ${ui.imgUrl ? `<div class="grid2"><section class="card"><img class="preview-img" src="${ui.imgUrl}" alt="Your image"></section>
  <section class="card"><h2>Main colours</h2><div class="found">${ui.found.map(f => `<div style="background:${f.hex};color:${bestText(parseColor(f.hex))}"><button class="hex" data-copy="${f.hex}" style="color:inherit">${f.hex.toUpperCase()}</button><small>${Math.round(f.share * 100)}%</small></div>`).join("")}</div>
  <div class="row"><button class="btn pri" data-act="usefound">Use as palette</button></div></section></div>` : ""}`;
}
function savedView(S) {
  const list = S.saved.map(p => `<article class="saved"><div><h3>${esc(p.name)}</h3><div class="mini">${p.colors.map(c => `<span style="background:${c}" title="${c}"></span>`).join("")}</div></div>
    <div class="row"><button class="btn sm pri" data-act="loadpal" data-id="${p.id}">Open</button><button class="btn sm" data-act="delpal" data-id="${p.id}">Delete</button></div></article>`).join("");
  return `<div class="row between"><h1>Saved palettes</h1><div class="row"><button class="btn sm" data-act="samples">Add sample palettes</button><button class="btn sm" data-act="backup" ${S.saved.length ? "" : "disabled"}>Download all</button><label class="btn sm filebtn">Import<input type="file" id="bk" accept=".json" hidden></label></div></div>
  ${list || `<p class="muted">Nothing saved yet. Make a palette on the Generate page and press <b>Save palette</b>.</p>`}`;
}

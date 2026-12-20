"use strict";
/* Screens, clicks, keyboard shortcuts and file handling. */
let S = load();
const ui = {colors: [], locks: [false, false, false, false, false], exportKind: null, exportText: "", fg: "#3b4a6b", bg: "#ffffff", base: "#3b82f6", scaleName: "brand", k: 5, imgUrl: null, found: []};
const app = $("#app");
const route = () => location.hash.replace(/^#\/?/, "") || "generate";
const persist = () => { if (!save(S) && !persist.warned) { persist.warned = true; toast("Your browser blocks saving. Download your palettes before you leave."); } };
const locksArr = () => ui.colors.map((c, i) => ui.locks[i] ? c : null);
function regenerate() { ui.colors = generatePalette(S.settings.harmony, Math.random, locksArr()); S.current = ui.colors; persist(); ui.exportKind = null; render(); }
function render() {
  const rt = route();
  document.querySelectorAll(".nav a").forEach(a => a.setAttribute("aria-current", String(a.dataset.r === rt)));
  app.innerHTML = rt === "contrast" ? contrastView(ui) : rt === "scale" ? scaleView(ui) : rt === "image" ? imageView(ui) : rt === "saved" ? savedView(S) : generateView(S, ui);
}
function exportNow(kind) {
  const rt = route(), name = rt === "scale" ? ui.scaleName : "palette", scale = rt === "scale" ? makeScale(ui.base) : null;
  const map = rt === "scale" ? {css: [scaleToCSS(scale, name), "css"], json: [scaleToJSON(scale, name), "json"], tailwind: [scaleToTailwind(scale, name), "js"]}
    : {css: [toCSS(ui.colors, name), "css"], scss: [toSCSS(ui.colors, name), "scss"], json: [toJSON(ui.colors), "json"], svg: [toSVG(ui.colors), "svg"], text: [toText(ui.colors), "txt"]};
  ui.exportKind = kind; [ui.exportText, ui.exportExt] = map[kind]; render();
}
addEventListener("hashchange", () => { ui.exportKind = null; render(); });

app.addEventListener("click", e => {
  const cp = e.target.closest("[data-copy]"); if (cp) return copyText(cp.dataset.copy);
  const b = e.target.closest("[data-act]"); if (!b || b.tagName === "INPUT") return;
  const a = b.dataset.act, v = b.dataset.v, i = +b.dataset.i;
  if (a === "generate") regenerate();
  else if (a === "lock") { ui.locks[i] = !ui.locks[i]; render(); }
  else if (a === "savepal") { const name = "Palette " + (S.saved.length + 1); addSaved(S, name, ui.colors); persist(); toast("Saved as " + name); }
  else if (a === "export" || a === "exportscale") exportNow(v);
  else if (a === "copyexport") copyText(ui.exportText);
  else if (a === "dlexport") download((route() === "scale" ? ui.scaleName : "palette") + "." + ui.exportExt, ui.exportText);
  else if (a === "swap") { [ui.fg, ui.bg] = [ui.bg, ui.fg]; render(); }
  else if (a === "applyfix") { ui.fg = v; render(); }
  else if (a === "usefound") { ui.colors = padPalette(ui.found.map(f => f.hex)); ui.locks = [false, false, false, false, false]; S.current = ui.colors; persist(); location.hash = "#/generate"; }
  else if (a === "loadpal") { const p = S.saved.find(x => x.id === b.dataset.id); if (p) { ui.colors = padPalette(p.colors); ui.locks = [false, false, false, false, false]; location.hash = "#/generate"; } }
  else if (a === "delpal") { removeSaved(S, b.dataset.id); persist(); render(); }
  else if (a === "samples") { SAMPLES.forEach(p => addSaved(S, p.name, p.colors)); persist(); render(); toast("Sample palettes added"); }
  else if (a === "backup") { download("palette-studio-backup.json", exportJSON(S), "application/json"); toast("Downloaded"); }
});
function setColorInput(id, key, val) { if (isHex(val)) { ui[key] = val.toLowerCase(); const rt = route(); render(); const el = $("#" + id); if (el && el.type === "text") el.focus(); } }
app.addEventListener("input", e => {
  const t = e.target;
  if (t.dataset.act === "edit") { ui.colors[+t.dataset.i] = t.value.toLowerCase(); S.current = ui.colors; const sw = t.closest(".sw"); sw.style.background = t.value; persist(); }
  else if (t.id === "fgp" || t.id === "fgt") setColorInput(t.id, "fg", t.value);
  else if (t.id === "bgp" || t.id === "bgt") setColorInput(t.id, "bg", t.value);
  else if (t.id === "bp" || t.id === "bt") { if (isHex(t.value)) { ui.base = t.value.toLowerCase(); ui.exportKind = null; render(); if (t.type === "text") $("#bt").focus(); } }
  else if (t.id === "sname") { ui.scaleName = t.value || "brand"; }
});
app.addEventListener("change", e => {
  const t = e.target;
  if (t.dataset.act === "edit") { render(); }
  else if (t.id === "harmony") { S.settings.harmony = t.value; persist(); regenerate(); }
  else if (t.id === "cvd") { S.settings.cvd = t.value; persist(); render(); }
  else if (t.id === "kn") { ui.k = +t.value; if (ui.pixels) runExtract(); }
  else if (t.id === "imgf" && t.files[0]) loadImage(t.files[0]);
  else if (t.id === "bk" && t.files[0]) {
    const fr = new FileReader();
    fr.onload = () => { try { const items = importJSON(fr.result); S.saved.unshift(...items); persist(); render(); toast(items.length + " palettes imported"); } catch (err) { toast(err.message || "Could not read that file."); } };
    fr.readAsText(t.files[0]);
  }
});
function loadImage(file) {
  if (!file.type.startsWith("image/")) return toast("Please choose an image file.");
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas"), s = Math.min(1, 220 / Math.max(img.width, img.height));
    c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s));
    const x = c.getContext("2d"); x.drawImage(img, 0, 0, c.width, c.height);
    ui.pixels = x.getImageData(0, 0, c.width, c.height).data; ui.imgUrl = url; runExtract();
  };
  img.onerror = () => toast("That image could not be opened.");
  img.src = url;
}
function runExtract() { ui.found = dominantColors(ui.pixels, ui.k, 7); render(); }
app.addEventListener("dragover", e => { if (e.target.closest("#drop")) e.preventDefault(); });
app.addEventListener("drop", e => { if (e.target.closest("#drop")) { e.preventDefault(); if (e.dataTransfer.files[0]) loadImage(e.dataTransfer.files[0]); } });
document.addEventListener("keydown", e => {
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || route() !== "generate" || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === " ") { e.preventDefault(); regenerate(); }
});
try { const t = localStorage.getItem("palette:theme"); if (t) document.documentElement.dataset.theme = t; } catch (e) { /* ignore */ }
$("#tg").addEventListener("click", () => {
  const el = document.documentElement, dark = el.dataset.theme === "dark" || (!el.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches), n = dark ? "light" : "dark";
  el.dataset.theme = n; try { localStorage.setItem("palette:theme", n); } catch (e) { /* ignore */ }
});
ui.colors = S.current && S.current.length === 5 && S.current.every(isHex) ? S.current : generatePalette(S.settings.harmony);
render();

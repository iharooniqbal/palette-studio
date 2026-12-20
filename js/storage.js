"use strict";
/* Saves your palettes and settings in the browser. */
const KEY = "palette:v1";
let memory = null;
const blank = () => ({saved: [], settings: {harmony: "analogous", cvd: "none"}, current: null});
function load() {
  try { const t = localStorage.getItem(KEY); if (t) { const s = JSON.parse(t), b = blank(); return {...b, ...s, settings: {...b.settings, ...s.settings}}; } } catch (e) { /* ignore */ }
  return memory || blank();
}
function save(s) { memory = s; try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } }
function addSaved(S, name, colors) {
  const item = {id: uid(), name: String(name).trim().slice(0, 40) || "Untitled palette", colors: colors.slice(), created: Date.now()};
  S.saved.unshift(item); if (S.saved.length > 100) S.saved.length = 100;
  return item;
}
const removeSaved = (S, id) => { S.saved = S.saved.filter(p => p.id !== id); };
const exportJSON = s => JSON.stringify({saved: s.saved}, null, 2);
function importJSON(text) {
  const d = JSON.parse(text);
  if (!d || !Array.isArray(d.saved)) throw new Error("This file is not a Palette Studio backup.");
  return d.saved.filter(p => p && Array.isArray(p.colors) && p.colors.length && p.colors.every(isHex)).map(p => ({id: uid(), name: String(p.name || "Imported").slice(0, 40), colors: p.colors.map(c => c.toLowerCase()), created: p.created || Date.now()}));
}

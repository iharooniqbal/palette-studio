// Run with: node tests/run.js   (no packages needed)
const fs = require("fs"), vm = require("vm"), path = require("path"), assert = require("assert");
const ctx = {document: {querySelector: () => null}, console, Math, Date, JSON};
vm.createContext(ctx);
for (const f of ["util", "rng", "color", "contrast", "harmony", "scale", "cvd", "extract", "exporters", "samples", "storage"])
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "js", f + ".js"), "utf8"), ctx, {filename: f});
const run = c => vm.runInContext(c, ctx);
const J = c => JSON.parse(run(`JSON.stringify(${c})`));
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ""} expected ${b}, got ${a}`);
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok  " + name); };

t("parse hex, short hex, rgb() and hsl()", () => {
  assert.deepStrictEqual(J('parseColor("#ff8000")'), {r: 255, g: 128, b: 0});
  assert.deepStrictEqual(J('parseColor("#f80")'), {r: 255, g: 136, b: 0});
  assert.deepStrictEqual(J('parseColor("rgb(10, 20, 30)")'), {r: 10, g: 20, b: 30});
  assert.deepStrictEqual(J('parseColor("hsl(120, 100%, 50%)")'), {r: 0, g: 255, b: 0});
});
t("parse rejects nonsense", () => { assert.strictEqual(run('parseColor("blue")'), null); assert.strictEqual(run('parseColor("#12")'), null); assert.strictEqual(run('parseColor("rgb(300,0,0)")'), null); });
t("toHex pads and rounds", () => assert.strictEqual(run("toHex({r:0,g:15.6,b:255})"), "#0010ff"));
t("HSL round trip", () => assert.strictEqual(run('toHex(hslToRgb(rgbToHsl(parseColor("#3b82f6"))))'), "#3b82f6"));
t("known HSL values", () => { const h = J('rgbToHsl(parseColor("#ff0000"))'); assert.deepStrictEqual([h.h, h.s, h.l], [0, 100, 50]); });
t("OKLCH of red, white and black match reference values", () => {
  const r = J('oklchOf(parseColor("#ff0000"))'); near(r.L, 0.628, 0.002); near(r.C, 0.2577, 0.002); near(r.h, 29.23, 0.3);
  const w = J('oklchOf(parseColor("#ffffff"))'); near(w.L, 1, 0.001); near(w.C, 0, 0.001);
  near(J('oklchOf(parseColor("#000000"))').L, 0, 0.001);
});
t("OKLCH round trip returns the same colour", () => assert.ok(run('["#3b82f6","#ef4444","#10b981","#8b5cf6","#f59e0b"].every(h=>fitOklch(oklchOf(parseColor(h)))===h)')));
t("gamut fitting keeps a vivid colour valid", () => assert.ok(run('isHex(fitOklch({L:0.5,C:0.5,h:140}))')));
t("CSS colour strings", () => { assert.strictEqual(run('cssRgb(parseColor("#0a141e"))'), "rgb(10, 20, 30)"); assert.ok(run('cssOklch(parseColor("#ffffff"))').startsWith("oklch(100.0% 0.000")); });
t("contrast: black on white is 21 and equal colours are 1", () => { near(run('contrastRatio(parseColor("#000"),parseColor("#fff"))'), 21, 0.001); near(run('contrastRatio(parseColor("#777"),parseColor("#777"))'), 1, 0.001); });
t("contrast: #767676 on white just passes AA, #777777 just fails", () => {
  assert.strictEqual(run('wcag(contrastRatio(parseColor("#767676"),parseColor("#fff"))).aa'), true);
  assert.strictEqual(run('wcag(contrastRatio(parseColor("#777777"),parseColor("#fff"))).aa'), false);
});
t("WCAG thresholds", () => assert.deepStrictEqual(J("wcag(4.5)"), {ratio: 4.5, aa: true, aaLarge: true, aaa: false, aaaLarge: true, ui: true}));
t("best text colour: black on yellow, white on navy", () => { assert.strictEqual(run('bestText(parseColor("#ffd400"))'), "#000000"); assert.strictEqual(run('bestText(parseColor("#0b1f4b"))'), "#ffffff"); });
t("fixContrast leaves a good pair alone and repairs a bad one", () => {
  assert.strictEqual(run('fixContrast(parseColor("#000000"),parseColor("#ffffff"))'), "#000000");
  assert.ok(run('(()=>{const bg=parseColor("#ffffff"),fg=parseColor("#9ab0ff"),fx=fixContrast(fg,bg,4.5);return contrastRatio(parseColor(fx),bg)>=4.5})()'));
  assert.ok(run('(()=>{const bg=parseColor("#10131f"),fg=parseColor("#40507a"),fx=fixContrast(fg,bg,4.5);return contrastRatio(parseColor(fx),bg)>=4.5&&luminance(parseColor(fx))>luminance(fg)})()'));
});
t("fixContrast keeps the hue close to the original", () => near(run('(()=>{const fg=parseColor("#6f8cff"),fx=parseColor(fixContrast(fg,parseColor("#fff"),4.5));return Math.abs(oklchOf(fx).h-oklchOf(fg).h)})()'), 0, 8));
t("generatePalette gives 5 valid colours for every harmony", () => assert.ok(run('HARMONIES.every(([k])=>{const p=generatePalette(k,mulberry32(3));return p.length===5&&p.every(isHex)})')));
t("same seed gives the same palette", () => assert.strictEqual(run('generatePalette("triadic",mulberry32(9)).join()'), run('generatePalette("triadic",mulberry32(9)).join()')));
t("locked colours stay exactly as they were", () => assert.deepStrictEqual(J('generatePalette("analogous",mulberry32(2),[null,"#112233",null,null,"#aabbcc"])').filter((_, i) => i === 1 || i === 4), ["#112233", "#aabbcc"]));
t("monochrome palettes keep one hue", () => assert.ok(run('(()=>{const p=generatePalette("mono",mulberry32(4));const hs=p.map(h=>oklchOf(parseColor(h))).filter(o=>o.C>0.03).map(o=>o.h);return hs.every(h=>Math.min(Math.abs(h-hs[0]),360-Math.abs(h-hs[0]))<25)})()')));
t("preview roles: text is readable on the background", () => assert.ok(run('(()=>{const p=previewColors(["#0b3954","#087e8b","#bfd7ea","#ff5a5f","#c81d25"]);return contrastRatio(parseColor(p.text),parseColor(p.bg))>=4.5&&p.bg==="#bfd7ea"})()')));
t("padPalette fills to five with different colours and keeps the originals", () => {
  const out = J('padPalette(["#1e3cc8","#dc2828"])'); assert.strictEqual(out.length, 5); assert.deepStrictEqual(out.slice(0, 2), ["#1e3cc8", "#dc2828"]);
  assert.strictEqual(new Set(out).size, 5); assert.deepStrictEqual(J('padPalette(["#111111","#222222","#333333","#444444","#555555","#666666"])').length, 5);
});
t("scale has 11 steps and keeps your colour exactly", () => { const s = J('makeScale("#3b82f6")'); assert.strictEqual(s.length, 11); assert.strictEqual(s.filter(x => x.base).length, 1); assert.strictEqual(s.find(x => x.base).hex, "#3b82f6"); });
t("scale gets steadily darker and every step is valid", () => assert.ok(run('(()=>{const s=makeScale("#e11d48"),L=s.map(x=>oklchOf(parseColor(x.hex)).L);return s.every(x=>isHex(x.hex))&&L.every((v,i)=>i===0||v<L[i-1]+0.02)&&L[0]>0.9&&L[10]<0.35})()')));
t("scale of a very light colour anchors at the light end", () => assert.strictEqual(run('makeScale("#f0f7ff").findIndex(s=>s.base)'), 0));
t("colour-blind simulation: no change for normal vision and for grey", () => {
  assert.strictEqual(run('simulate("#3b82f6","none")'), "#3b82f6");
  const g = J('parseColor(simulate("#808080","deuteranopia"))'); near(g.r, 128, 3); near(g.g, 128, 3); near(g.b, 128, 3);
});
t("protanopia makes red much darker", () => assert.ok(run('luminance(parseColor(simulate("#ff0000","protanopia")))<luminance(parseColor("#ff0000"))*0.6')));
t("achromatopsia gives grey and keeps white white", () => { assert.strictEqual(run('simulate("#ffffff","achromatopsia")'), "#ffffff"); assert.ok(run('(()=>{const c=parseColor(simulate("#3b82f6","achromatopsia"));return c.r===c.g&&c.g===c.b})()')); });
t("deltaE is zero for equal colours and large for black and white", () => { near(run('deltaE("#336699","#336699")'), 0, 1e-9); assert.ok(run('deltaE("#000000","#ffffff")>0.9')); });
t("colour-blind report flags look-alikes and clears distinct colours", () => {
  const r = J('cvdReport(["#101010","#ffffff","#101010"])'); assert.deepStrictEqual(r.protanopia, [[0, 2]]);
  assert.deepStrictEqual(J('cvdReport(["#000000","#ffffff","#808080"])').deuteranopia, []);
});
t("image extraction finds two blocks of colour with their shares", () => {
  const px = []; for (let i = 0; i < 300; i++) px.push(i < 200 ? [200, 30, 30, 255] : [20, 40, 200, 255]);
  const out = J(`dominantColors(new Uint8ClampedArray(${JSON.stringify(px.flat())}),2,1)`);
  assert.deepStrictEqual(out.map(o => o.hex), ["#c81e1e", "#1428c8"]); near(out[0].share, 0.667, 0.01);
});
t("image extraction ignores transparent pixels and is repeatable", () => {
  const px = [255, 0, 0, 0, 0, 255, 0, 255, 0, 255, 0, 255]; const code = `dominantColors(new Uint8ClampedArray(${JSON.stringify(px)}),3,5)`;
  assert.deepStrictEqual(J(code).map(o => o.hex), ["#00ff00"]); assert.strictEqual(run(`JSON.stringify(${code})`), run(`JSON.stringify(${code})`));
  assert.deepStrictEqual(J("dominantColors(new Uint8ClampedArray([1,2,3,0]),3)"), []);
});
t("exporters: CSS, SCSS, JSON, text", () => {
  assert.strictEqual(run('toCSS(["#111111","#222222"],"My Brand")'), ":root {\n  --my-brand-1: #111111;\n  --my-brand-2: #222222;\n}\n");
  assert.strictEqual(run('toSCSS(["#111111"],"x")'), "$x-1: #111111;\n");
  assert.deepStrictEqual(J('JSON.parse(toJSON(["#111111"],"A"))'), {name: "A", colors: ["#111111"]});
  assert.strictEqual(run('toText(["#abcdef"])'), "#ABCDEF\n");
});
t("exporters: SVG has one rectangle per colour", () => { const s = run('toSVG(["#111111","#222222","#333333"])'); assert.ok(s.startsWith("<svg") && (s.match(/<rect/g) || []).length === 3); });
t("exporters: scale as CSS, JSON and Tailwind", () => {
  const css = run('scaleToCSS(makeScale("#3b82f6"),"Brand")'); assert.ok(css.includes("--brand-50:") && css.includes("--brand-950:"));
  assert.strictEqual(J('JSON.parse(scaleToJSON(makeScale("#3b82f6"),"brand"))').brand["500"] !== undefined, true);
  assert.ok(run('scaleToTailwind(makeScale("#3b82f6"),"brand")').includes('50: "#'));
});
t("slug cleans names", () => { assert.strictEqual(run('slug("  Ocean Blue!! ")'), "ocean-blue"); assert.strictEqual(run('slug("***")'), "palette"); });
t("saving, removing and capping palettes", () => {
  assert.strictEqual(run('(()=>{const S=blank();const a=addSaved(S,"A",["#111111"]);addSaved(S,"B",["#222222"]);removeSaved(S,a.id);return S.saved.map(p=>p.name).join()})()'), "B");
  assert.strictEqual(run('(()=>{const S=blank();for(let i=0;i<130;i++)addSaved(S,"p"+i,["#111111"]);return S.saved.length})()'), 100);
});
t("import accepts valid palettes and skips broken ones", () => {
  const out = J('importJSON(\'{"saved":[{"name":"Ok","colors":["#112233","#AABBCC"]},{"name":"Bad","colors":["red"]},null]}\')');
  assert.strictEqual(out.length, 1); assert.deepStrictEqual(out[0].colors, ["#112233", "#aabbcc"]);
  assert.throws(() => run("importJSON('{}')"), /not a Palette Studio backup/);
});
t("sample palettes are all valid", () => assert.ok(run("SAMPLES.length===6&&SAMPLES.every(p=>p.colors.length===5&&p.colors.every(isHex))")));
console.log(`\n${n} tests passed`);

"use strict";
/* Finds the main colours of an image with k-means clustering. Input is canvas pixel data (RGBA). */
const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
function dominantColors(px, k = 5, seed = 1, maxSamples = 4000) {
  const pts = [], total = px.length / 4, step = Math.max(1, Math.floor(total / maxSamples));
  for (let i = 0; i < total; i += step) if (px[i * 4 + 3] >= 128) pts.push([px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]);
  if (!pts.length) return [];
  const rng = mulberry32(seed), cent = [pts[Math.floor(rng() * pts.length)].slice()];
  while (cent.length < Math.min(k, pts.length)) {                  // k-means++: spread the starting points out
    const d = pts.map(p => Math.min(...cent.map(c => dist2(p, c)))), sum = d.reduce((a, b) => a + b, 0);
    if (sum === 0) break;
    let r = rng() * sum, idx = 0;
    for (; idx < d.length - 1; idx++) { r -= d[idx]; if (r <= 0) break; }
    cent.push(pts[idx].slice());
  }
  const assign = new Array(pts.length).fill(0);
  for (let it = 0; it < 15; it++) {
    let moved = false;
    pts.forEach((p, i) => {
      let b = 0, bd = Infinity;
      cent.forEach((c, j) => { const d = dist2(p, c); if (d < bd) { bd = d; b = j; } });
      if (assign[i] !== b) { assign[i] = b; moved = true; }
    });
    const sums = cent.map(() => [0, 0, 0, 0]);
    pts.forEach((p, i) => { const s = sums[assign[i]]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; });
    sums.forEach((s, j) => { if (s[3]) cent[j] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
    if (!moved) break;
  }
  const counts = cent.map(() => 0); assign.forEach(a => counts[a]++);
  return cent.map((c, j) => ({hex: toHex({r: c[0], g: c[1], b: c[2]}), share: counts[j] / pts.length})).filter(x => x.share > 0).sort((a, b) => b.share - a.share);
}

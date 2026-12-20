# Colour spaces used

| Space | Why it is used | File |
|---|---|---|
| HEX and RGB | What screens and CSS use | `js/color.js` |
| HSL | Familiar hue, saturation and lightness sliders | `js/color.js` |
| Linear RGB | The right place to do brightness maths and colour-blindness simulation | `js/color.js`, `js/cvd.js` |
| OKLab and OKLCH | Perceptual: the same change in L looks like the same change in lightness. Used for palettes, shade scales and distance | `js/color.js` |

**Gamut fitting.** Some OKLCH colours cannot be shown on a normal screen. `fitOklch` keeps lightness and hue and lowers chroma by 7% at a time until the colour fits.

**Colour-blindness.** Machado, Oliveira and Fernandes (2009) matrices at full severity, applied in linear RGB. Two colours are called look-alikes when their OKLab distance is under 0.05.

**Shade scales.** Target lightness values for 50 to 950 are 0.975 down to 0.22. The step closest to your colour is replaced by your exact colour. Chroma follows a bell curve, so very light and very dark steps are less colourful.

**Image colours.** k-means with k-means++ starting points on up to 4,000 sampled pixels, 15 rounds, seeded so the answer is repeatable.

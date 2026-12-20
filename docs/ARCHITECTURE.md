# Architecture

Plain HTML, CSS and JavaScript with no build step. `python build.py` only regenerates `js/samples.js` from `data/sample-palettes.json`. Scripts load in the order listed in `index.html` and share globals, so the app also opens straight from the folder.

```
color.js  contrast.js  harmony.js  scale.js  cvd.js  extract.js  exporters.js   pure logic, covered by tests
storage.js                                                                       saving in the browser
views.js                                                                         HTML strings per screen
main.js                                                                          events, files, routing (#/generate, #/contrast, #/scale, #/image, #/saved)
```

The five palette colours are kept as HEX strings. Everything else (HSL text, OKLCH, simulations) is calculated when the screen is drawn.

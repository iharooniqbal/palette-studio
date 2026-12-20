# Contrast and WCAG in plain words

**Contrast ratio** compares how bright two colours are, from 1:1 (identical) to 21:1 (black on white).

```
ratio = (lighter luminance + 0.05) / (darker luminance + 0.05)
luminance = 0.2126 R + 0.7152 G + 0.0722 B     (R, G, B converted to linear light first)
```

| Level | Normal text | Large text | Icons, borders |
|---|---|---|---|
| AA (the usual target) | 4.5:1 | 3:1 | 3:1 |
| AAA (stricter) | 7:1 | 4.5:1 | n/a |

Large text means 24 px or bigger, or 19 px or bigger in bold.

**How the fixer works** (`fixContrast` in `js/contrast.js`): it keeps your hue and chroma and moves only the lightness, away from the background, one percent at a time, until the target ratio is met. If nothing works it returns black or white.

Tip: grey text such as `#767676` on white is the lightest grey that still passes AA. `#777777` fails.

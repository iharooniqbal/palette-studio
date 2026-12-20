"""Regenerates js/samples.js from data/sample-palettes.json.  Run:  python build.py"""
import json, pathlib
root = pathlib.Path(__file__).parent
data = json.loads((root / "data" / "sample-palettes.json").read_text(encoding="utf-8"))["saved"]
(root / "js" / "samples.js").write_text('"use strict";\n/* Sample palettes. Generated from data/sample-palettes.json by build.py. */\nconst SAMPLES = ' + json.dumps(data, indent=1) + ';\n', encoding="utf-8")
print(f"{len(data)} sample palettes written")

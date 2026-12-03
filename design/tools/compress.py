"""Shrink the screenshots to 256-colour PNGs (about a third of the size): python3 design/tools/compress.py [dir ...]"""
import pathlib, sys
from PIL import Image
root = pathlib.Path(__file__).resolve().parent.parent / "screens"
dirs = sys.argv[1:] or ["a", "b", "c"]
before = after = 0
for d in dirs:
    for f in sorted((root / d).glob("*.png")):
        im = Image.open(f)
        if im.mode == "P":
            continue
        before += f.stat().st_size
        im.convert("RGB").quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(f, "PNG", optimize=True)
        after += f.stat().st_size
print(f"{before / 1e6:.1f} MB -> {after / 1e6:.1f} MB")

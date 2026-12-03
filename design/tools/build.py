"""Regenerate the static mock-ups: python3 design/tools/build.py"""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import importlib
for name in ("dir_a", "dir_b", "dir_c", "dir_r"):
    try:
        mod = importlib.import_module(name)
    except ModuleNotFoundError as e:
        if e.name != name: raise
        continue
    mod.build()
    print("built", name)

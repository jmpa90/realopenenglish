"""The units of the course (docs/course-plan.md), one file each, imported in the order of their names.

Units 1 and 2 (sessions 1 to 12) are the base tables of limits.py; their files here only say what each session
must contain. From unit 3, a unit's file holds all of its grammar rows. To add unit N:
  1. write units/unitNN.py (two digits) with registry.unit(N, sessions, ...) and one @needs function per kind of
     session, as unit03.py does;
  2. nothing else: limits.py takes its rows, and WRITTEN_UNTIL (the last session a lesson may have) follows.
The page has its own list of units (js/logic.js, UNIT_NAMES and the rest), which the engine owns.
"""
import importlib
import pkgutil

for _m in sorted(m.name for m in pkgutil.iter_modules(__path__)):
    importlib.import_module(f"{__name__}.{_m}")

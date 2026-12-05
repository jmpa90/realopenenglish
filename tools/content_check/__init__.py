"""The content validator as a package: tools/validate_content.py is its command line and its public face.

  paths       where the content is            report      errors and pending problems
  limits      limits and base grammar tables  registry    the lists lesson/ and units/ add to
  units/      one file per unit of the course (grammar rows and what each session needs)
  lesson/     one file per rule family of a lesson file (check_lesson runs them in order)
  say, spanish, english, catalogue, handoff, context, checkpoint, generated, topic, output, cli: the rest, one
  family each. docs/architecture.md says which agent owns which file.
API holds every public name of the modules, which validate_content.py exports as before the split.
"""
import importlib
import types

from . import limits
from . import units  # noqa: F401  (registers the units)

limits.apply_units()  # before any module that reads WRITTEN_UNTIL is imported

MODULES = ["limits", "report", "say", "spanish", "catalogue", "handoff", "context", "english", "checkpoint",
           "generated", "lesson", "topic", "output", "pronounce", "cli"]
API = {}
for _name in MODULES:
    for _k, _v in vars(importlib.import_module(f"{__name__}.{_name}")).items():
        if not _k.startswith("_") and not isinstance(_v, types.ModuleType):
            API.setdefault(_k, _v)

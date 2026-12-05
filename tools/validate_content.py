#!/usr/bin/env python3
"""Checks the lesson content against docs/content-spec.md. Standard library only.

  python3 tools/validate_content.py                 validate everything under content/
  python3 tools/validate_content.py --complete [TOPIC ...]   also require topics to be whole (1-3 or 1-12):
                                                    the topics named, or every started topic if none is named
  python3 tools/validate_content.py --render [ID]   print lessons with their slots filled in (all, or ids starting with ID)
  python3 tools/validate_content.py --prompt ID     print the ChatGPT hand-off for one lesson, with sample values
  python3 tools/validate_content.py --match "text"  show which topics and interests a learner's text matches
  python3 tools/validate_content.py --write-index   write content/index.json (which lessons exist per topic)
  python3 tools/validate_content.py --catalogue-table   print the catalogue as a Markdown table

Exits 0 when the content is valid, 1 when it is not, with one readable line per problem.
While a topic is being written, things that depend on a lesson that does not exist yet are listed as PENDING
and do not fail; --complete turns them into errors.
The matchers (match_topics, match_interests), the hand-off builder (build_handoff) and the note parser
(parse_note) are the reference implementations of the algorithms in the spec; the page must behave the same.

The rules live in the package tools/content_check/ (one file per rule family, one per unit of the course; see its
__init__.py and docs/architecture.md). This file is its command line and keeps every name the module had, so
`import validate_content` (the tests, the lesson generator) works as before. Setting ROOT or CONTENT here points
the whole package at another copy of the content.
"""
import sys
import types
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import content_check  # noqa: E402
from content_check import paths as _paths  # noqa: E402

globals().update(content_check.API)


class _Module(types.ModuleType):
    """ROOT and CONTENT are read and written in content_check.paths, where every rule reads them."""

    def __getattr__(self, name):
        if name in ("ROOT", "CONTENT"):
            return getattr(_paths, name)
        raise AttributeError(name)

    def __setattr__(self, name, value):
        if name in ("ROOT", "CONTENT"):
            setattr(_paths, name, value)
        else:
            super().__setattr__(name, value)


# The module object, also when it was loaded from its file without sys.modules (backend/generator/checks.py).
_me = sys.modules.get(__name__)
if _me is None or _me.__dict__ is not globals():
    import gc
    _me = next(o for o in gc.get_referrers(globals()) if isinstance(o, types.ModuleType) and o.__dict__ is globals())
_me.__class__ = _Module

if __name__ == "__main__":
    sys.exit(main())  # noqa: F821  (main comes from content_check.API)

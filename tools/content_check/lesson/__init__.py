"""A lesson file (docs/content-spec.md, section 4). check_lesson reads the header, then runs every rule of this
package in order (registry.lesson_rule): one file per rule family. A new family is a new file here with a
@lesson_rule(order) function; it reads and adds to the LessonState of state.py. A unit's grammar is in units/."""
import importlib
import pkgutil

from .. import paths
from ..checkpoint import check_checkpoint
from ..english import check_header
from ..limits import CHECKPOINTS, LESSON_FIELDS, WRITTEN_UNTIL
from ..registry import LESSON_RULES
from .state import LessonState

for _m in sorted(m.name for m in pkgutil.iter_modules(__path__)):
    if _m != "state":
        importlib.import_module(f"{__name__}.{_m}")


def check_lesson(rep, path, lesson, ctx):
    where = str(path.relative_to(paths.ROOT))
    if not isinstance(lesson, dict):
        rep.add(where, "the file must hold one JSON object")
        return False
    n, kind = lesson.get("lesson"), lesson.get("kind")
    if not isinstance(n, int) or isinstance(n, bool) or not 1 <= n <= WRITTEN_UNTIL:
        rep.add(where, f"lesson must be a session number, 1 to {WRITTEN_UNTIL} (later units wait for their grammar "
                       f"rows, docs/course-plan.md 4.3)")
        return False
    if kind not in ("lesson", "checkpoint") or (kind == "checkpoint") != (n in CHECKPOINTS):
        rep.add(where, f"kind must be 'checkpoint' for sessions {sorted(CHECKPOINTS)} and 'lesson' for the others")
        return False
    if kind == "checkpoint":
        return check_checkpoint(rep, path, lesson, ctx)
    if not check_header(rep, where, path, lesson, ctx, LESSON_FIELDS):
        return False
    generic = (ctx.topics.get(lesson["topic"]) or {}).get("kind") == "generic"
    st = LessonState(rep, where, lesson, ctx, n, generic)
    for _, _, rule in LESSON_RULES:
        rule(st)
    return True

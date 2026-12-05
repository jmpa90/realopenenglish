"""A checkpoint file (sessions 6 and 12)."""
import re
from . import paths
from .english import check_header
from .limits import CHECKPOINTS, CHECKPOINT_DIALOGUE, CHECKPOINT_FIELDS, CHECKPOINT_REVIEW, CORE, DIALOGUE
from .spanish import check_slash


def check_checkpoint(rep, path, lesson, ctx):
    where = str(path.relative_to(paths.ROOT))
    if not check_header(rep, where, path, lesson, ctx, CHECKPOINT_FIELDS):
        return False
    n, topic = lesson["lesson"], lesson["topic"]
    span = CHECKPOINTS[n]
    if "agree" in lesson:
        rep.add(where, "unknown fields ['agree']")
    check_slash(rep, where, lesson)
    for field, size, key, ids in (("review", CHECKPOINT_REVIEW, "phrase", [f"p{k + 1}" for k in range(CORE)]),
                                  ("dialogue", CHECKPOINT_DIALOGUE, "question", [f"q{k + 1}" for k in range(DIALOGUE)])):
        entries = lesson.get(field)
        if not isinstance(entries, list) or len(entries) != size:
            rep.add(where, f"{field}: a checkpoint has exactly {size} entries")
            continue
        seen_refs, sessions = set(), {}
        for i, r in enumerate(entries):
            w = f"{where}: {field}[{i}]"
            if not isinstance(r, dict) or set(r) != {"lesson", key}:
                rep.add(w, f"an entry has exactly lesson and {key}")
                continue
            m = re.fullmatch(re.escape(topic) + r"-(\d+)", str(r["lesson"]))
            if not m or int(m.group(1)) not in span:
                rep.add(w, f"{r['lesson']!r}: checkpoint {n} reviews sessions {span[0]} to {span[-1]} of {topic}")
                continue
            if r[key] not in ids:
                rep.add(w, f"{key} must be one of {ids}" + (" (core phrases only)" if key == "phrase" else ""))
            if (r["lesson"], r[key]) in seen_refs:
                rep.add(w, "the same entry appears twice")
            seen_refs.add((r["lesson"], r[key]))
            sessions[int(m.group(1))] = sessions.get(int(m.group(1)), 0) + 1
        if field == "review" and any(sessions.get(s, 0) < 2 for s in span):
            rep.add(where, f"review: at least two core phrases from each of sessions {span[0]} to {span[-1]}")
        if field == "dialogue" and len(sessions) < 3:
            rep.add(where, "dialogue: questions from at least three different sessions")
    return True

"""Checks across the lessons of one topic, and the variant wordings of a gated topic."""
import re
from . import paths
from .catalogue import apply_variant, gate_variants
from .english import proper_noun_positions
from .lesson import check_lesson
from .limits import (
    CHECKPOINTS, CORE, LISTEN_GLOSS, REUSE_FROM, REUSE_PHRASES, SESSIONS, STRAND_NEW_WORDS, UNIT_FROM, WRITTEN_UNTIL,
    strand_of, unit_of, unit_sessions)
from .report import VariantReport
from .say import en_tokens, lower_tokens


def check_topic(rep, topic, lessons, ctx, complete):
    """Checks that need the other lessons of the same topic. lessons: session -> (lesson, where)."""
    known, slot_defs, sounds = set(), {}, {}
    entry = ctx.topics.get(topic) or {}
    depth = entry.get("sessions", SESSIONS)
    by_id = {les["id"]: les for les, _ in lessons.values()}
    note = rep.add if complete else rep.wait
    writes = lambda k: bool(entry.get("fallback")) or (strand_of(k) == "life") == (entry.get("kind") == "life")
    if complete:
        missing = [s for s in range(1, depth + 1) if s not in lessons]
        if missing:
            rep.add(f"topic {topic}", f"sessions {missing} are missing; the topic goes from 1 to {depth}")
        # A unit is written whole for the topic's strand (the fallback writes both strands).
        for u in sorted({unit_of(k) for k in lessons if k >= UNIT_FROM}):
            gone = [k for k in unit_sessions(u) if k <= WRITTEN_UNTIL and writes(k) and k not in lessons]
            if gone:
                rep.add(f"topic {topic}", f"unit {u} is started but sessions {gone} are missing")
    # From unit 3 each strand stands on its own: a learner meets the topic strand in one topic and the life strand
    # in another, so a lesson may count only on the sessions 1 to 12 they walked and on earlier lessons of its own
    # strand. A three-session topic's learners walked sessions 4 to 12 in daily-life (ctx.walked).
    strand_known, phrases_seen, new_in = {"topic": set(), "life": set()}, {}, {}
    for n in sorted(lessons):
        lesson, where = lessons[n]
        strand = strand_of(n)
        if strand is None:
            gaps, have = [s for s in range(1, n) if s not in lessons and s not in CHECKPOINTS], known
        else:
            gaps = [s for s in range(1, depth + 1) if s not in lessons and s not in CHECKPOINTS] \
                + [s for s in range(UNIT_FROM, n) if strand_of(s) == strand and writes(s) and s not in lessons]
            have = known | strand_known[strand]
            if entry.get("fallback"):
                # The fallback's later lessons are met by learners of every topic, who walked only daily-life 4 to 12
                # (a three-session topic) before them: they may not count on daily-life 1 to 3.
                have = (ctx.walked or set()) | strand_known[strand]
            if depth < SESSIONS and not entry.get("fallback"):
                have = have | (ctx.walked or set())
                if ctx.walked is None:
                    gaps.append("daily-life 4 to 12")
        if lesson["kind"] == "checkpoint":
            for field, key, part in (("review", "phrase", "phrases"), ("dialogue", "question", "dialogue")):
                for i, r in enumerate(lesson.get(field) or []):
                    if not isinstance(r, dict) or not re.fullmatch(re.escape(topic) + r"-\d+", str(r.get("lesson"))):
                        continue
                    src = by_id.get(r["lesson"])
                    if src is None:
                        note(f"{where}: {field}[{i}]", f"{r['lesson']} is not written yet")
                    elif src["kind"] == "lesson" and r.get(key) not in {x["id"] for x in src[part]}:
                        rep.add(f"{where}: {field}[{i}]", f"{r['lesson']} has no {key} {r.get(key)!r}")
            continue
        # Vocabulary: every fixed word of a phrase is taught here or earlier in the topic.
        taught = lesson.pop("_taught", set())
        for i, p in enumerate(lesson["phrases"]):
            proper = proper_noun_positions(p["en"])
            for j, (k, v) in enumerate(en_tokens(p["en"])):
                tok = v.lower()
                if k == "slot" or j in proper or tok == "i" or tok.isdigit():
                    continue
                if tok not in taught and tok not in have:
                    msg = (f"'{v}' is not in 'words' of this lesson or an earlier one of the topic: "
                           f"every word the learner says is taught")
                    if gaps:
                        rep.wait(f"{where}: phrases[{i}]", msg + f" (sessions {gaps} are not written yet)")
                    else:
                        rep.add(f"{where}: phrases[{i}]", msg)
        for i, wd in enumerate(lesson["words"]):
            if isinstance(wd, dict) and wd.get("en") and all(t.lower().strip(".,?") in have for t in wd["en"].split()):
                rep.add(f"{where}: words[{i}]", f"{wd['en']!r} was already taught in an earlier lesson of {topic}; "
                                                f"'words' lists new words only")
        if strand is None:
            known |= taught
        else:
            strand_known[strand] |= taught
            options = {t.lower() for sl in lesson["slots"] for o in sl.get("options", []) for t in str(o.get("en", "")).split()}
            for i, p in enumerate(lesson["phrases"]):
                # The other person's answer is heard, not said: the words of the lesson, plus at most two new ones.
                if isinstance(p.get("reply"), dict):
                    new = sorted({t for t in lower_tokens(str(p["reply"].get("en", "")))
                                  if t not in taught | have | options and t != "i"})
                    if len(new) > 2:
                        rep.add(f"{where}: phrases[{i}].reply", f"{new} are not words of the learner: a reply uses "
                                                                f"taught words and at most two new ones")
                # A spiral re-uses words, not sentences (docs/course-plan.md, 4.3).
                same = phrases_seen.get(str(p.get("en", "")).lower())
                if same:
                    rep.add(f"{where}: phrases[{i}]", f"{p['en']!r} is already a phrase of {same}: a later unit "
                                                      f"re-uses words, not whole sentences")
        if strand is not None and n >= REUSE_FROM:
            check_unit_lesson(rep, where, lesson, n, taught, have, options, gaps, new_in.setdefault((unit_of(n), strand), []))
        for p in lesson["phrases"]:
            phrases_seen.setdefault(str(p.get("en", "")).lower(), lesson["id"])
        for s in lesson["slots"]:
            prev = slot_defs.get(s.get("id"))
            if prev is not None and prev != s:
                rep.add(where, f"slot {{{s.get('id')}}} differs from the same slot in an earlier lesson of {topic}; "
                               f"a slot keeps one definition so the learner's answer stays valid")
            slot_defs[s.get("id")] = s
        sid = isinstance(lesson.get("sound"), dict) and lesson["sound"].get("id")
        # Once per topic, counted apart in each stretch of the course (limits.py, "Pronunciation by level"): the
        # lessons of weeks 1 to 4 written before that decision, weeks 5 to 8 with their short list, weeks 9 to 12.
        sid = sid and (0 if unit_of(n) < 5 else 5 if unit_of(n) < 9 else 9, sid)
        if sid and sid in sounds:
            rep.add(where, f"sound '{sid[1]}' was already the sound of session {sounds[sid]} of {topic}")
        sounds[sid] = n
        for i, r in enumerate(lesson.get("review", []) or []):
            w = f"{where}: review[{i}]"
            if not isinstance(r, dict) or set(r) != {"lesson", "phrase"}:
                rep.add(w, "a review entry has exactly lesson and phrase")
                continue
            m = re.fullmatch(re.escape(topic) + r"-(\d+)", str(r["lesson"]))
            if not m or not int(m.group(1)) < n or int(m.group(1)) in CHECKPOINTS:
                rep.add(w, f"{r['lesson']!r} is not an earlier lesson of {topic}")
            elif strand and strand_of(int(m.group(1))) not in (None, strand):
                rep.add(w, f"{r['lesson']!r} is in the other strand: the learner may have taken it in another topic")
            elif r["lesson"] not in by_id:
                note(w, f"{r['lesson']} is not written yet")
            elif r["phrase"] not in {p["id"] for p in by_id[r["lesson"]]["phrases"]}:
                rep.add(w, f"{r['lesson']} has no phrase {r['phrase']!r}")
            if r["phrase"] not in [f"p{k + 1}" for k in range(CORE)]:
                rep.add(w, f"review names core phrases only (p1 to p{CORE}): a learner at three phrases never "
                           f"learned {r['phrase']!r}")


def check_unit_lesson(rep, where, lesson, n, taught, have, options, gaps, new_words):
    """From unit 4 (docs/course-plan.md 4.3): a lesson stands mostly on words the learner already has, a strand adds
    few new ones in a unit, and what the learner only hears ("listen") is made of their words. new_words: the new
    words of the strand's lessons of this unit so far, added to here."""
    def fixed(text):
        proper = proper_noun_positions(text)
        return [v.lower() for j, (k, v) in enumerate(en_tokens(text)) if k == "word" and j not in proper
                and v.lower() != "i" and not v.isdigit()]

    if not gaps:
        reused = sum(1 for p in lesson["phrases"]
                     if (lambda ws: not ws or 2 * sum(t in have for t in ws) >= len(ws))(fixed(str(p.get("en", "")))))
        if reused < REUSE_PHRASES:
            rep.add(where, f"only {reused} of the five phrases are made mostly of words of earlier sessions; at least "
                           f"{REUSE_PHRASES} are needed (a unit re-uses what the learner has; docs/course-plan.md 4.3)")
    new_words.extend(str(wd.get("en")) for wd in lesson["words"] if isinstance(wd, dict))
    if len(new_words) > STRAND_NEW_WORDS:
        rep.add(where, f"unit {unit_of(n)} now teaches {len(new_words)} new words or chunks in the {strand_of(n)} strand; "
                       f"the limit is {STRAND_NEW_WORDS} for its two lessons (overload; docs/course-plan.md 6)")
    lis = lesson.get("listen")
    if isinstance(lis, dict) and isinstance(lis.get("lines"), list):
        gloss = {t.lower() for g in (lis.get("gloss") or [])[:LISTEN_GLOSS] if isinstance(g, dict) for t in str(g.get("en", "")).split()}
        for i, x in enumerate(lis["lines"]):
            new = sorted({t for t in fixed(str(x.get("en", ""))) if t not in taught | have | options | gloss}) if isinstance(x, dict) else []
            if new:
                msg = f"{new} are not words the learner has: a line uses taught words, or the word is in 'gloss'"
                (rep.wait if gaps else rep.add)(f"{where}: listen.lines[{i}]", msg + (f" (sessions {gaps} are not written yet)" if gaps else ""))


def check_variants(rep, topic, lessons, ctx):
    """Every variant wording is a whole lesson and a whole topic for the learner who gets it: the lessons of the
    topic are rebuilt as that learner reads them and go through the same checks. lessons: session -> (lesson, where)."""
    for vid in gate_variants(ctx.topics.get(topic)):
        if not any(vid in (lesson.get("variants") or {}) for lesson, _ in lessons.values()):
            continue
        vrep, built = VariantReport(rep, vid), {}
        for n, (lesson, where) in lessons.items():
            copy = apply_variant(lesson, vid)
            copy.pop("_taught", None)
            if check_lesson(vrep, paths.ROOT / where, copy, ctx):
                built[n] = (copy, where)
        check_topic(vrep, topic, built, ctx, False)

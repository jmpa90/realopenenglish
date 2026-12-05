"""Exercises: five or six, three types at least, every phrase practised."""
from ..limits import EXERCISES, EXERCISE_TYPES
from ..registry import lesson_rule
from ..say import en_tokens, lower_tokens


@lesson_rule(80)
def rule_exercises(st):
    rep, where, lesson, phrases = st.rep, st.where, st.lesson, st.phrases
    literal = st.literal
    # Exercises
    exs = lesson["exercises"]
    covered, per_phrase = set(), {}
    if not isinstance(exs, list) or not EXERCISES[0] <= len(exs) <= EXERCISES[1]:
        rep.add(where, f"exercises: between {EXERCISES[0]} and {EXERCISES[1]} are needed")
    for i, ex in enumerate(exs if isinstance(exs, list) else []):
        w = f"{where}: exercises[{i}]"
        kind_, pid = ex.get("type"), ex.get("phrase")
        if kind_ not in EXERCISE_TYPES:
            rep.add(w, f"type must be one of {sorted(EXERCISE_TYPES)}")
            continue
        if pid not in phrases:
            rep.add(w, f"phrase {pid!r} is not in this lesson")
            continue
        covered.add(pid)
        per_phrase[pid] = per_phrase.get(pid, 0) + 1
        if kind_ == "fill_gap":
            if set(ex) != {"type", "phrase", "gap", "options"}:
                rep.add(w, "fill_gap has exactly type, phrase, gap and options")
                continue
            words = lower_tokens(phrases[pid]["en"])
            opts = [str(o).lower() for o in ex["options"]]
            if str(ex["gap"]).lower() not in words:
                rep.add(w, f"gap {ex['gap']!r} is not a fixed word of {phrases[pid]['en']!r}")
            if len(opts) != 3 or len(set(opts)) != 3 or str(ex["gap"]).lower() not in opts:
                rep.add(w, "options: exactly three different words, one of them the gap")
            unknown = [o for o in opts if o not in {t for seq in literal for t in seq}]
            if unknown:
                rep.add(w, f"options {unknown} are not words of this lesson's phrases")
        elif set(ex) != {"type", "phrase"}:
            rep.add(w, f"{kind_} has exactly type and phrase")
        if kind_ == "order_words" and len(en_tokens(phrases[pid]["en"])) < 3:
            rep.add(w, "order_words needs a phrase with at least three pieces")
    if isinstance(exs, list) and exs and len({ex.get("type") for ex in exs}) < 3:
        rep.add(where, "exercises: use at least three different types")
    for pid, count in per_phrase.items():
        if count > 2:
            rep.add(where, f"exercises: phrase {pid} is used {count} times, the limit is 2")
    for pid in phrases:
        if pid not in covered:
            rep.add(where, f"exercises: phrase {pid} is never practised")

""""words": the new words of the lesson, all of them in its phrases, few in the core."""
from ..limits import CORE, CORE_NEW_WORDS, RESERVED_WORDS, SLOT_RE, TEXT_LIMITS, new_words
from ..registry import lesson_rule
from ..say import check_say, lower_tokens
from ..spanish import check_es


@lesson_rule(50)
def rule_words(st):
    rep, where, lesson, n = st.rep, st.where, st.lesson, st.n
    lexicon, seen, phrases, slots = st.lexicon, st.seen, st.phrases, st.slots
    reserved_used = st.reserved_used
    # Words
    literal = [lower_tokens(p["en"]) for p in phrases.values()]
    core_literal = literal[:CORE]
    core_slots = {s for p in list(phrases.values())[:CORE] for s in SLOT_RE.findall(p["en"])}
    lo, hi = new_words(n)
    taught, in_core_words = set(), 0

    def inside(toks, seqs):
        return any(seq[k:k + len(toks)] == toks for seq in seqs for k in range(len(seq)))

    if not isinstance(lesson["words"], list) or not lo <= len(lesson["words"]) <= hi:
        rep.add(where, f"words: session {n} teaches between {lo} and {hi} new words or chunks")
    for i, wd in enumerate(lesson["words"] if isinstance(lesson["words"], list) else []):
        w = f"{where}: words[{i}]"
        if not isinstance(wd, dict) or not {"en", "es", "say"} <= set(wd) or set(wd) - {"en", "es", "say", "note_es"}:
            rep.add(w, "a word has en, es, say and optionally note_es")
            continue
        toks = [t.lower().strip(".,?") for t in wd["en"].split()]  # "Yes, I do" is taught with its comma
        if not 1 <= len(toks) <= 3 or SLOT_RE.search(wd["en"]):
            rep.add(w, f"{wd['en']!r}: one to three words, no slots")
        via = RESERVED_WORDS.get(toks[0]) if len(toks) == 1 else None
        if via:
            if via not in reserved_used:
                rep.add(w, f"{wd['en']!r} is listed but the lesson does not use {{{via}}}")
            in_core_words += via in core_slots
        else:
            if not inside(toks, literal):
                rep.add(w, f"{wd['en']!r} does not appear in any phrase of this lesson")
            in_core_words += inside(toks, core_literal)
            taught.update(toks)
        check_es(rep, f"{w}.es", wd["es"], TEXT_LIMITS["word.es"])
        if "note_es" in wd:
            check_es(rep, f"{w}.note_es", wd["note_es"], TEXT_LIMITS["note_es"])
        check_say(rep, w, wd["en"], wd["say"], lexicon, seen)
    if in_core_words > CORE_NEW_WORDS:
        rep.add(where, f"the core (p1 to p3) carries {in_core_words} new words; the limit is {CORE_NEW_WORDS}. "
                       f"Move a phrase to p4 or p5, or teach a chunk as one piece")
    lesson["_taught"] = taught
    in_lesson = {t for seq in literal for t in seq}
    in_lesson |= {t.lower() for s in slots.values() for o in s.get("options", []) for t in o.get("en", "").split()}
    in_lesson |= {wd for wd, via in RESERVED_WORDS.items() if via in reserved_used}
    st.literal = literal
    st.in_lesson = in_lesson

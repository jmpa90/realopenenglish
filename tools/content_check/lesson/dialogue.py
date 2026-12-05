"""The dialogue: three questions the learner hears and answers with a phrase of the lesson."""
from ..english import check_en_text
from ..limits import CORE, DIALOGUE, HEARD_EARLY, QUESTION_OPENERS, QUESTION_WORDS, TEXT_LIMITS
from ..registry import lesson_rule
from ..say import check_say, en_tokens, lower_tokens
from ..spanish import check_es


@lesson_rule(90)
def rule_dialogue(st):
    rep, where, lesson, n = st.rep, st.where, st.lesson, st.n
    lexicon, seen, phrases, slot_words = st.lexicon, st.seen, st.phrases, st.slot_words
    check_slot_use, check_skip = st.check_slot_use, st.check_skip
    # Dialogue
    dia = lesson["dialogue"]
    if not isinstance(dia, list) or len(dia) != DIALOGUE:
        rep.add(where, f"dialogue: exactly {DIALOGUE} questions are needed")
    answers = set()
    for i, q in enumerate(dia if isinstance(dia, list) else []):
        w = f"{where}: dialogue[{i}]"
        if not isinstance(q, dict) or set(q) - {"skip"} != {"id", "en", "es", "say", "answer", "keywords"}:
            rep.add(w, "a question has exactly id, en, es, say, answer and keywords (and skip, with an optional slot)")
            continue
        check_skip(w, q, True)
        if q["id"] != f"q{i + 1}":
            rep.add(w, f"id must be q{i + 1}")
        check_en_text(rep, w, q["en"], n, True, heard=True)
        check_es(rep, f"{w}.es", q["es"], TEXT_LIMITS["phrase.es"])
        check_say(rep, w, q["en"], q["say"], lexicon, seen)
        check_slot_use(w, q)
        toks = en_tokens(q["en"])
        heard_openers = {k: min(v, HEARD_EARLY.get(k, v)) for k, v in QUESTION_OPENERS.items()}
        if toks and (toks[0][0] != "word" or heard_openers.get(toks[0][1].lower(), 99) > n):
            rep.add(w, f"in session {n} a question starts with one of "
                       f"{sorted(k for k, v in heard_openers.items() if v <= n)}")
        if sum(1 if k == "word" else slot_words(v) for k, v in toks) > QUESTION_WORDS:
            rep.add(w, f"at most {QUESTION_WORDS} words")
        if q["answer"] not in phrases:
            rep.add(w, f"answer {q['answer']!r} is not a phrase of this lesson")
            continue
        if q["answer"] in answers:
            rep.add(w, f"two questions have the same answer {q['answer']}")
        answers.add(q["answer"])
        if i < 2 and q["answer"] not in [f"p{k + 1}" for k in range(CORE)]:
            rep.add(w, f"the first two questions are answered by core phrases (p1 to p{CORE}), "
                       f"so a learner who stops after the core still has a conversation")
        if phrases[q["answer"]]["en"].endswith("?"):
            rep.add(w, "the answer must be a statement, not a question")
        words = lower_tokens(phrases[q["answer"]]["en"])
        kws = q["keywords"]
        if not isinstance(kws, list) or not 1 <= len(kws) <= 3 or any(k not in words for k in kws):
            rep.add(w, f"keywords: one to three lower-case fixed words of the answer {phrases[q['answer']]['en']!r}")

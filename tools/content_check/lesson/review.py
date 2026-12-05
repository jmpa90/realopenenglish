"""The review entries, and the hand-off of the lesson in its worst case."""
from ..context import lesson_answers, pair, worst_values_es
from ..handoff import WORST_EXTRA, WORST_PAIR, build_handoff, sentence, worst_stages
from ..limits import REVIEW, unit_of
from ..registry import lesson_rule


@lesson_rule(100)
def rule_review(st):
    rep, where, lesson, ctx = st.rep, st.where, st.lesson, st.ctx
    n, phrases, worst = st.n, st.phrases, st.worst
    # Review
    review = lesson.get("review", [])
    if n == 1 and review:
        rep.add(where, "session 1 has no review")
    if n > 1 and (not isinstance(review, list) or not REVIEW[0] <= len(review) <= REVIEW[1]):
        rep.add(where, f"review: from session 2, a lesson revisits {REVIEW[0]} to {REVIEW[1]} earlier phrases")
    if ctx.handoff:
        worst_es = worst_values_es(lesson, ctx)
        h = ctx.handoff
        for stage in worst_stages(h, unit_of(n)):   # every conversation this class can be sent in
            text, _ = build_handoff(h, stage,
                                    [pair(sentence(p["en"], worst), sentence(p["es"], worst_es)) for p in phrases.values()],
                                    "W" * 30, "W" * 120, {"title": "W" * 80, "ok": 5, "total": 5, "comment": "W" * 200},
                                    [WORST_PAIR] * 2, "W" * 200, **WORST_EXTRA, answers=lesson_answers(lesson, worst),
                                    scene="W" * h["limits"]["scene"], scene_more="W" * h["limits"]["scene"],
                                    back="W" * h["limits"]["back"])
            if len(text) > h["max_chars"]:
                rep.add(where, f"the hand-off ({stage}) is {len(text)} characters in the worst case, after every cut; "
                               f"the limit is {h['max_chars']}. Shorten the phrases or the slot options")

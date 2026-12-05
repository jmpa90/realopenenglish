"""What a session must contain (section 4.4): questions, the needs each unit registers in units/, and
the slots that make the lesson about the learner."""
from ..limits import CORE, QUESTIONS_FROM_UNIT_3, REPLY_FROM, UNIT_FROM
from ..registry import lesson_rule
from ..registry import session_needs
from ..say import lower_tokens


@lesson_rule(40)
def rule_sessions(st):
    rep, where, n, generic = st.rep, st.where, st.n, st.generic
    slots, phrases, used_slots, personalised = st.slots, st.phrases, st.used_slots, st.personalised
    third_person, questions_at, reserved_used = st.third_person, st.questions_at, st.reserved_used
    texts = [p["en"] for p in phrases.values()]

    def has(*ws):
        return sum(bool(set(ws) & set(lower_tokens(t))) for t in texts)

    asked = len(questions_at)
    in_core = sum(1 for i in questions_at if i < CORE)
    if asked and n < 3:
        rep.add(where, f"session {n} phrases are statements; the learner asks questions from session 3")
    if asked > (QUESTIONS_FROM_UNIT_3 if n >= UNIT_FROM else 2):
        rep.add(where, f"at most {QUESTIONS_FROM_UNIT_3 if n >= UNIT_FROM else 'two'} of the five phrases are questions")
    if n < UNIT_FROM and in_core > (1 if n == 10 else 0):
        rep.add(where, "the core (p1 to p3) is made of statements"
                + (", with at most one question in session 10" if n == 10 else ""))
    if n >= REPLY_FROM:
        if not asked:
            rep.add(where, "from unit 4 every lesson has at least one question the learner asks, with its reply: "
                           "the page answers it in «Pregúntame tú» (docs/content-authoring.md, section 14)")
        for i in questions_at:
            if "reply" not in list(phrases.values())[i]:
                rep.add(f"{where}: phrases[{i}]", "from unit 4 a question the learner asks carries 'reply', the other "
                                                  "person's short answer")
    st.texts, st.has, st.asked = texts, has, asked   # what the needs of units/ read
    for ok, what in session_needs(st):
        if not ok:
            rep.add(where, f"session {n} needs {what} (section 4.4)")
    for sid in slots:
        if sid not in used_slots:
            rep.add(where, f"slot {{{sid}}} is declared but no phrase uses it")
    if personalised < 2:
        rep.add(where, "at least 2 of the 5 phrases must carry a slot (the lesson has to be about the learner)")
    if generic and not {"thing", "do"} & reserved_used:
        rep.add(where, "a generic lesson uses {thing} or {do}")

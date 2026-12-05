"""Unit 1, sessions 1 to 6 (docs/content-plan.md): what each session must contain (section 4.4). Its grammar rows are
the base tables of limits.py; session 6 is a checkpoint."""
from ..registry import needs, unit

unit(1, range(1, 7))


@needs(2)
def session_2(st):
    return [(st.has("don't", "not", "never") >= 1, "at least one phrase with don't, not or never"),
            (st.has("it's", "it") >= 1, "at least one phrase with It's + adjective")]


@needs(3)
def session_3(st):
    return [(st.asked == 2, f"exactly 2 questions the learner asks (found {st.asked})"),
            (st.has("want", "can", "can't") >= 1, "at least one phrase with want, can or can't")]


@needs(4)
def session_4(st):
    return [(st.has("because") >= 1, "at least one phrase with because"),
            (st.has("really", "very", "too") >= 1, "at least one phrase with really, very or too")]


@needs(5)
def session_5(st):
    return [(st.third_person >= 2, "at least two phrases about the learner's own person or pet "
                                   "({pron}, {poss}, a name, My ... is, They're)")]

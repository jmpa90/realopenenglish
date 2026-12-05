"""Unit 2, sessions 7 to 12 (docs/content-plan.md): what each session must contain (section 4.4). Its grammar rows
are the base tables of limits.py; session 12 is a checkpoint."""
from ..english import is_past_verb
from ..registry import needs, unit
from ..say import lower_tokens

unit(2, range(7, 13))


@needs(7)
def session_7(st):
    return [(st.has("there", "there's") >= 1, "at least one phrase with There are or There's"),
            (st.asked >= 1, "at least one question the learner asks (When is...? How many...?)")]


@needs(8)
def session_8(st):
    return [(st.has("was", "were") >= 2, "at least two phrases with was")]


@needs(9)
def session_9(st):
    return [(4 <= len({t for x in st.texts for t in lower_tokens(x) if is_past_verb(t)}) <= 6,
             "four to six different past verbs")]


@needs(10)
def session_10(st):
    return [(any("did" in lower_tokens(t) and t.endswith("?") for t in st.texts), "at least one question with Did"),
            (st.has("didn't") >= 1, "at least one phrase with didn't")]


@needs(11)
def session_11(st):
    return [(st.has("going") >= 2, "at least two phrases with going to")]

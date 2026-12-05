"""Unit 9, "Lo que pasó", sessions 37 to 40 (docs/course-plan.md 2.1): telling what happened, in order. About twenty
irregular pasts as words over the four lessons (saw, took, had, came, gave, got), first, then, after that, ago; and
the past of the learner's own people ({he} or their name as the subject). Never a result, never a team."""
from ..english import is_past_verb
from ..limits import BE_PAST
from ..registry import needs, unit
from ._shared import phrases_with

SESSIONS = range(37, 41)
unit(9, SESSIONS,
     statement_openers={"yesterday": 37, "last": 37, "and": 37, "but": 37},
     tips={"past-irregular": SESSIONS, "past-ed": SESSIONS, "first-then-after": SESSIONS, "ago": SESSIONS,
           "people-past": SESSIONS, "did-question": SESSIONS, "didnt": SESSIONS, "was": SESSIONS,
           "last-yesterday": SESSIONS})
ORDER = {"first", "then", "after", "ago", "yesterday", "last", "later"}


def past_phrases(st):
    return phrases_with(st, BE_PAST | {"didn't"}, test=is_past_verb)


@needs(*SESSIONS)
def what_happened(st):
    n = past_phrases(st)
    return [(n >= 2, f"at least two phrases in the past (found {n})"),
            (phrases_with(st, ORDER) >= 1, "at least one phrase that says when or in what order (first, then, after "
                                           "that, ago, yesterday, last...)")]

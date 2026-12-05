"""Unit 11, "Planes", sessions 45 to 48 (docs/course-plan.md 2.1, decision 2): plans, invitations, offers, comparing.
Let's..., Do you want to...?, I'll... as a chunk for offers (will stays out), better, bigger, more ... than."""
from ..registry import needs, unit
from ._shared import after, phrases_with

SESSIONS = range(45, 49)
unit(11, SESSIONS,
     statement_openers={"let's": 45, "i'll": 45, "sure": 45, "ok": 45, "okay": 45},
     allowed_from={"i'll": 45},
     tips={"lets": SESSIONS, "do-you-want-to": SESSIONS, "ill-offer": SESSIONS, "comparing": SESSIONS,
           "more-than": SESSIONS, "going-to": SESSIONS, "future-time": SESSIONS, "want-to": SESSIONS})


@needs(*SESSIONS)
def plans(st):
    n = phrases_with(st, {"let's", "i'll", "than", "better"}) + after(st, {"want"}, {"to"})
    return [(n >= 2, f"at least two phrases that plan, invite, offer or compare (Let's, Do you want to, I'll, "
                     f"better, more ... than; found {n})")]

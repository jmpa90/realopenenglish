"""Unit 10, "Cómo me siento y qué pienso", sessions 41 to 44 (docs/course-plan.md 2.1): feelings, health, opinions.
I feel..., My ... hurts, I think..., I don't think so, so."""
from ..registry import needs, unit
from ._shared import phrases_with

SESSIONS = range(41, 45)
unit(10, SESSIONS,
     statement_openers={"so": 41, "maybe": 41},
     my_verbs={"hurts": 41, "hurt": 41},
     tips={"i-feel": SESSIONS, "hurts": SESSIONS, "i-think": SESSIONS, "dont-think-so": SESSIONS, "so": SESSIONS,
           "because": SESSIONS, "its": SESSIONS, "really-very": SESSIONS})


@needs(*SESSIONS)
def feeling_and_thinking(st):
    n = phrases_with(st, {"feel", "hurts", "hurt", "think"})
    return [(n >= 2, f"at least two phrases with I feel, My ... hurts or I think (found {n})")]

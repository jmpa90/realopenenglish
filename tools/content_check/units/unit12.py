"""Unit 12, "Mi historia", sessions 49 to 52 (docs/course-plan.md 2.1): the learner's story for two minutes. When I
was young, I..., years ago, now I...; every thread of the course returns, so every earlier tip may."""
from ..limits import TIPS
from ..registry import UNITS, needs, unit
from ._shared import phrases_with
from .unit09 import past_phrases

SESSIONS = range(49, 53)
unit(12, SESSIONS,
     statement_openers={"when": 49},
     tips={t: SESSIONS for t in ["when-i-was", "years-ago", "now-i", "story-order", *TIPS,
                                 *(t for u in UNITS for t in u["tips"])]})


@needs(*SESSIONS)
def my_story(st):
    n = past_phrases(st)
    return [(n >= 1, "at least one phrase in the past (the story has a before)"),
            (phrases_with(st, {"when", "ago", "now", "then", "today"}) >= 1,
             "at least one phrase with when, ago, now, then or today (the story has a before and a now)")]

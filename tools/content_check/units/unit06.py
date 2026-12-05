"""Unit 6, "Mi día", sessions 25 to 28 (docs/course-plan.md 2.1): a normal day and a week. I get up, I have breakfast,
I take the bus; usually; first, then; in the morning; once a week."""
from ..registry import needs, unit
from ._shared import phrases_with

SESSIONS = range(25, 29)
unit(6, SESSIONS,
     statement_openers={"first": 25, "then": 25, "usually": 25, "every": 25, "once": 25, "twice": 25, "after": 25,
                        "sometimes": 25, "always": 25},
     tips={"routine": SESSIONS, "usually": SESSIONS, "first-then": SESSIONS, "in-the-morning": SESSIONS,
           "once-a-week": SESSIONS, "frequency": SESSIONS, "time-at-on": SESSIONS, "have-breakfast": SESSIONS})
ROUTINE = {"usually", "always", "sometimes", "never", "first", "then", "after", "every", "once", "twice", "morning",
           "afternoon", "evening", "night", "day", "week"}


@needs(*SESSIONS)
def a_normal_day(st):
    n = phrases_with(st, ROUTINE)
    return [(n >= 2, f"at least two phrases that say when or how often in a normal day or week (usually, first, then, "
                     f"every, once a week, in the morning...; found {n})")]

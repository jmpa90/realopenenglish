"""Unit 4, "Números y horas", sessions 17 to 20 (docs/course-plan.md 2.1): numbers to 100, age, the time, days,
months, prices in pesos, a phone number. {name} is seven. At seven thirty. How much is it? It's five thousand pesos.
What time...? How old...?

From this unit on (limits.py; docs/content-authoring.md, section 14): every question the learner asks carries its
reply and every lesson has one; a strand teaches at most 12 new words in a unit; three of the five phrases stand on
earlier words; a new word above the unit's level is an error; and no lesson of weeks 1 to 4 has a "sound"."""
from ..registry import needs, unit
from ._shared import DAYS, MONTHS, NUMBERS, phrases_with

SESSIONS = range(17, 21)
unit(4, SESSIONS,
     # short true answers to What time...? When...?: At seven thirty. On Monday. In March. Today.
     statement_openers={"at": 17, "on": 17, "in": 17, "today": 17},
     tips={"numbers": SESSIONS, "time-at-on": SESSIONS, "how-many": SESSIONS, "age-is": SESSIONS, "how-old": SESSIONS,
           "how-much": SESSIONS, "what-time": SESSIONS, "tens-teens": SESSIONS, "days-on": SESSIONS,
           "months-in": SESSIONS, "prices": SESSIONS, "phone-number": SESSIONS})
COUNTING = NUMBERS | DAYS | MONTHS | {"o'clock", "pesos", "years", "old", "time", "much", "many", "number"}


@needs(*SESSIONS)
def numbers_and_times(st):
    n = phrases_with(st, COUNTING, test=str.isdigit)
    return [(n >= 2, f"at least two phrases with a number, an age, a time, a day, a month or a price, fixed or in the "
                     f"options of a slot (found {n})")]

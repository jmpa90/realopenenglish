"""Unit 7, "Ahora mismo", sessions 29 to 32 (docs/course-plan.md 2.1): what the learner is doing now, as on a call.
I'm watching / cooking, now, What are you doing?, I'm at home."""
from ..registry import needs, unit
from ._shared import phrases_with

SESSIONS = range(29, 33)
unit(7, SESSIONS,
     statement_openers={"now": 29, "right": 29},
     tips={"ing-now": SESSIONS, "im-ing": SESSIONS, "what-are-you-doing": SESSIONS, "now": SESSIONS,
           "at-home": SESSIONS, "im": SESSIONS, "routine": SESSIONS})
NOT_ACTIONS = {"morning", "evening", "thing", "things", "something", "nothing", "anything", "everything",
               "interesting", "boring", "amazing", "exciting", "relaxing", "building", "ceiling", "spring", "string",
               "king", "ring", "wing", "sing", "bring", "during", "wedding", "pudding", "going"}


def is_action(word):
    return word.endswith("ing") and len(word) > 4 and word not in NOT_ACTIONS


@needs(*SESSIONS)
def doing_now(st):
    n = phrases_with(st, test=is_action)
    return [(n >= 2, f"at least two phrases with an action in -ing (I'm cooking. What are you doing?), fixed or in the "
                     f"options of a slot (found {n}; going to is the future of unit 2 and does not count)")]

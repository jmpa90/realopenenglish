"""Unit 3, "Conversemos de verdad", sessions 13 to 16 (docs/course-plan.md): answering with do, asking with where /
who / what, them, reacting, repairing. The model for a unit's file: its grammar rows and what its sessions need."""
from ..registry import needs, unit

SESSIONS = range(13, 17)
unit(3, SESSIONS,
     # short answers (Yes, I do. No, I don't.), reactions and repair
     statement_openers={"yes": 13, "no": 13, "me": 13, "that's": 13, "really": 13, "sorry": 13},
     question_openers={"really": 13, "sorry": 13},
     allowed_from={"them": 13, "neither": 13, "that's": 13},
     tips={"questions-do": SESSIONS, "and-you": SESSIONS, "too": SESSIONS, "we": SESSIONS,
           "short-answers": SESSIONS, "wh-do": SESSIONS, "them": SESSIONS, "reactions": SESSIONS, "repair": SESSIONS})


@needs(*SESSIONS)
def asking_back(st):
    # asking back is the function of the unit
    return [(st.asked >= 1, "at least one question the learner asks (asking back is the function of unit 3)")]

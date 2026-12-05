"""Unit 5, "Mi gente hace cosas", sessions 21 to 24 (docs/course-plan.md 2.1, decision 2): the lives of the learner's
own people. Third person -s (lives, plays, works, likes), has, doesn't, Does...?, and the reserved slot {he} (He /
She as a subject). Only about a person or pet the learner named: lesson/third_s.py refuses the forms anywhere else,
and after "My ..." the verbs stay is, are, can, was (a relative is told about by name)."""
from ..limits import SLOT_RE, SUBJECT_VERBS, THIRD_S
from ..registry import needs, unit
from ..say import en_tokens

SESSIONS = range(21, 25)
unit(5, SESSIONS,
     question_openers={"does": 21},
     allowed_from={**{w: 21 for w in THIRD_S}, "does": 21, "doesn't": 21, "has": 21},
     tips={"third-s": SESSIONS, "has": SESSIONS, "doesnt": SESSIONS, "does-question": SESSIONS, "he-she": SESSIONS,
           "his-her": SESSIONS, "be": SESSIONS, "too": SESSIONS})


def third_person_phrases(st):
    """Phrases about the named person with one of the unit's forms: a verb in -s, has, doesn't, or Does...?"""
    out = 0
    for p in st.phrases.values():
        en = str(p.get("en", ""))
        if not any(st.is_person(s) for s in SLOT_RE.findall(en)):
            continue
        words = [v.lower() for k, v in en_tokens(en) if k == "word"]
        out += any(w in ("does", "doesn't", "has") or w in THIRD_S
                   or (w.endswith("s") and len(w) > 2 and w not in SUBJECT_VERBS and i == 0) for i, w in enumerate(words))
    return out


@needs(*SESSIONS)
def their_lives(st):
    n = third_person_phrases(st)
    return [(n >= 2, f"at least two phrases about a person or pet the learner named, with a verb in -s, has, doesn't "
                     f"or Does...? ({{he}} or the slot with their name; found {n})")]

"""Unit 8, "Pedir y conseguir", sessions 33 to 36 (docs/course-plan.md 2.1, decision 2): asking for things in a shop,
a café, a pharmacy, the street. I'd like... as a chunk (would stays out), Can I have...? Can you...?, please, thank
you, Excuse me, Where is...? From this unit the second lesson of each strand has "listen" (lesson/listen.py)."""
from ..registry import needs, unit
from ..say import lower_tokens
from ._shared import after, phrases_with

SESSIONS = range(33, 37)
unit(8, SESSIONS,
     # I'd like a coffee. A coffee, please. Excuse me. Thank you. Just a water. Here you are (heard).
     statement_openers={"i'd": 33, "excuse": 33, "thank": 33, "thanks": 33, "please": 33, "a": 33, "an": 33,
                        "one": 33, "two": 33, "just": 33, "here": 33},
     question_openers={"excuse": 33},
     allowed_from={"i'd": 33},
     tips={"id-like": SESSIONS, "can-i-have": SESSIONS, "can-you": SESSIONS, "please-thank-you": SESSIONS,
           "excuse-me": SESSIONS, "where-is": SESSIONS, "how-much": SESSIONS, "can": SESSIONS, "prices": SESSIONS})


@needs(*SESSIONS)
def asking_for_things(st):
    n = phrases_with(st, {"i'd", "please", "excuse"}) + after(st, {"can"}, {"i", "you", "we"})
    chunk = all(b == "like" for t in st.texts for a, b in zip(lower_tokens(t), lower_tokens(t)[1:] + [""]) if a == "i'd")
    return [(n >= 2, f"at least two phrases that ask for something (I'd like, Can I, Can you, please, Excuse me; "
                     f"found {n})"),
            (chunk, "I'd only in the chunk I'd like")]

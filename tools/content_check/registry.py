"""The registry: what the files of lesson/ and units/ add to the validator when they are imported.

- lesson_rule(order): a check of one lesson file, run by check_lesson after the header checks, in order (the
  number, then the module's name). Each rule family is one file of lesson/; a new family is a new file there.
- unit(...): the grammar of a unit of the course (docs/course-plan.md): the session numbers it writes, the words a
  phrase may start with or use from those sessions, its tips, and what each of its sessions must contain. Each unit
  from 3 on is one file of units/; adding a unit is adding a file there (units/__init__.py says how).
Nothing here knows a rule: it only keeps the lists.
"""
LESSON_RULES = []  # (order, "module.function", function)
UNITS = []         # dicts, see unit()
NEEDS = {}         # session -> [function(st) -> [(ok, what), ...]]


def lesson_rule(order):
    """Decorator: function(st) is a check of a lesson; st is the LessonState of lesson/state.py."""
    def add(fn):
        LESSON_RULES.append((order, f"{fn.__module__}.{fn.__name__}", fn))
        LESSON_RULES.sort(key=lambda r: r[:2])
        return fn
    return add


def needs(*sessions):
    """Decorator: function(st) returns [(ok, what)] for a lesson of one of these sessions. A failed one is reported as
    "session N needs <what> (section 4.4)". st has texts (the phrases' English), has(*words) (how many phrases
    contain one of the words), asked (questions the learner asks) and third_person."""
    def add(fn):
        for s in sessions:
            NEEDS.setdefault(s, []).append(fn)
        return fn
    return add


def session_needs(st):
    """Every (ok, what) the units registered for the session of this lesson, in the order they were registered."""
    return [x for fn in NEEDS.get(st.n, []) for x in fn(st)]


def unit(number, sessions, statement_openers=None, question_openers=None, allowed_from=None, tips=None, my_verbs=None):
    """A unit's grammar rows (section 4.4). sessions: the session numbers of its lessons. statement_openers,
    question_openers, allowed_from: {word: first session}; tips: {tip id: sessions}, joined to the sessions a tip
    already has; a word of allowed_from that was banned (limits.NEVER) is allowed from its session; my_verbs:
    {verb: first session}, verbs that may follow "My ..." (My head hurts). limits.py adds them to its tables and sets WRITTEN_UNTIL to the last session of the units."""
    UNITS.append({"number": number, "sessions": set(sessions), "statement_openers": statement_openers or {},
                  "question_openers": question_openers or {}, "allowed_from": allowed_from or {}, "tips": tips or {},
                  "my_verbs": my_verbs or {}})

"""Phrases: five, the core first; openers, past, length and slots by session (sections 4.3 and 4.4)."""
import json
import re
from ..context import worst_values
from ..english import check_en_text, is_past_verb
from ..handoff import fill
from ..limits import (
    BE_PAST, CORE, MAX_PHRASE_CHARS, MIN_WORDS_IN_PHRASE, MY_VERBS, NOUN_AFTER, OWN_PAST_OPENERS, PAST_LEADS,
    PAST_NOUNS, PERSON_PAST_FROM, PHRASES, QUESTION_OPENERS, QUESTION_WORDS, REACTION_OPENERS, RESERVED, SLOT_RE,
    STATEMENT_OPENERS, SUBJECT_ADVERBS, SUBJECT_VERBS, TEXT_LIMITS, THIRD_PERSON_FROM, THIRD_S_FROM, UNIT_FROM,
    max_words, name_allowance)
from ..registry import lesson_rule
from ..say import check_say, en_tokens, lower_tokens
from ..spanish import check_es


def past_forms(words):
    """The words of a phrase (lower case, in order) that put it in the past: was, were, didn't and past verbs. A past
    form that is also a noun is the noun right after a determiner, as check_words_allowed reads it: "It's on the
    left." is a direction, "I left at six." is the past."""
    return [t for i, t in enumerate(words) if t in BE_PAST or t == "didn't" or (
        is_past_verb(t) and not (t in PAST_NOUNS and i and words[i - 1] in NOUN_AFTER))]


def subject_verb_ok(st, toks, n):
    """What follows a slot that opens a statement as its subject: is, can, can't, was; from unit 5, after {he} or the
    name of a person or pet, a third-person verb (-s, has, doesn't), with an adverb before it if any; from unit 9
    their past."""
    person = st.is_person(toks[0][1].lower())
    rest = [v.lower() for k, v in toks[1:] if k == "word"] if all(k == "word" for k, _ in toks[1:2]) else []
    if n >= THIRD_S_FROM and person:
        while rest and rest[0] in SUBJECT_ADVERBS:
            rest = rest[1:]
    if not rest:
        return False
    verb = rest[0]
    if verb in SUBJECT_VERBS:
        return True
    if n >= THIRD_S_FROM and person and (verb in ("doesn't", "has", "isn't") or (verb.endswith("s") and len(verb) > 2)):
        return True
    return n >= PERSON_PAST_FROM and person and (verb in ("didn't", "wasn't") or is_past_verb(verb))


@lesson_rule(30)
def rule_phrases(st):
    rep, where, lesson, ctx = st.rep, st.where, st.lesson, st.ctx
    n, lexicon, seen, slots = st.n, st.lexicon, st.seen, st.slots
    slot_words, check_slot_use, check_skip = st.slot_words, st.check_slot_use, st.check_skip
    # Phrases
    phrases, used_slots, personalised, third_person, questions_at = {}, set(), 0, 0, []
    worst = worst_values(lesson, ctx)   # what a learner can type: the hand-off is checked with it (review.py)
    shown = worst_values(lesson, ctx, name_allowance)   # the 48-character rule counts a typed name at its max
    if not isinstance(lesson["phrases"], list) or len(lesson["phrases"]) != PHRASES:
        rep.add(where, f"phrases: exactly {PHRASES} are needed")
    for i, p in enumerate(lesson["phrases"] if isinstance(lesson["phrases"], list) else []):
        w = f"{where}: phrases[{i}]"
        if not isinstance(p, dict) or set(p) - {"skip", "reply"} != {"id", "en", "es", "say"}:
            rep.add(w, "a phrase has exactly id, en, es and say (and skip, with an optional slot; reply, on a question "
                       "from unit 3)")
            continue
        check_skip(w, p, False)
        if "reply" in p:
            # What the other person answers when the learner asks this question: the page says it in "Tu repaso" and
            # the tutor may say it in the spoken class (the owner's answer of 3 Dec 2026). A short listed line.
            r = p["reply"]
            if n < UNIT_FROM or not str(p["en"]).endswith("?"):
                rep.add(w, "reply is only for a question the learner asks, from unit 3 (session 13)")
            if not isinstance(r, dict) or set(r) != {"en", "es", "say"} or SLOT_RE.search(json.dumps(r)):
                rep.add(w, "reply has exactly en, es and say, and no slots")
            else:
                check_en_text(rep, f"{w}.reply", r["en"], n, False, heard=True)
                check_es(rep, f"{w}.reply.es", r["es"], TEXT_LIMITS["phrase.es"])
                check_say(rep, f"{w}.reply", r["en"], r["say"], lexicon, seen)
                if len(lower_tokens(r["en"])) > QUESTION_WORDS:
                    rep.add(w, f"reply: at most {QUESTION_WORDS} words")
        if p["id"] != f"p{i + 1}":
            rep.add(w, f"id must be p{i + 1}")
        phrases[p["id"]] = p
        is_question = str(p["en"]).endswith("?")
        if is_question:
            questions_at.append(i)
        check_en_text(rep, w, p["en"], n, is_question)
        check_es(rep, f"{w}.es", p["es"], TEXT_LIMITS["phrase.es"])
        check_say(rep, w, p["en"], p["say"], lexicon, seen)
        here = check_slot_use(w, p)
        used_slots.update(here)
        # "Mi plato favorito es {dish}" with "las empanadas" is wrong Spanish (tester round 2): an option after
        # "es" is singular.
        for m in re.finditer(r"\b(?:es|está|era|fue) \{([a-z]+)\}", p["es"]):
            plural = [o["es"] for o in (slots.get(m.group(1)) or {}).get("options", [])
                      if isinstance(o, dict) and re.match(r"(?:los|las|unos|unas|mis) ", str(o.get("es", "")))]
            if plural:
                rep.add(w, f"«{p['es']}» with {plural}: «es» needs a singular option (or reword the phrase)")
        # From unit 5 the person the learner named may stand beside one more slot: "{gkname} lives in {city}."
        own = [x for x in here if x not in RESERVED and not (n >= THIRD_S_FROM and st.is_person(x))]
        if len(own) > 1 or len(here) > 2:
            rep.add(w, "at most one slot of the lesson per phrase (plus one reserved slot"
                       + (", or the name of the learner's person or pet)" if n >= THIRD_S_FROM else ")"))
        personalised += bool(here)
        toks = en_tokens(p["en"])
        if not toks:
            continue
        words = [v.lower() for k, v in toks if k == "word"]
        kind0, first = toks[0][0], toks[0][1].lower()
        if "pron" in here and (kind0, first) != ("slot", "pron"):
            rep.add(w, "{pron} (He's, She's) opens the phrase")
        if kind0 == "slot":
            third_person += first != "thing"
            if first == "do" or (n < THIRD_PERSON_FROM and first != "thing"):
                rep.add(w, f"{p['en']!r}: a phrase opens with a slot only from session {THIRD_PERSON_FROM} "
                           f"(a person or pet the learner names, {{pron}} or {{poss}})")
            if first not in ("pron", "poss") and not subject_verb_ok(st, toks, n):
                rep.add(w, f"after a name as subject only {sorted(SUBJECT_VERBS)} may follow "
                           + ("(no third-person verbs such as 'likes')" if n < THIRD_S_FROM else
                              "or, after {he} or the name of a person or pet the learner gave, a verb with -s, "
                              "has or doesn't" + (", or a past verb" if n >= PERSON_PAST_FROM else "")
                              + " (never the bare verb: 'Mateo plays', not 'Mateo play')"))
        else:
            table = QUESTION_OPENERS if is_question else STATEMENT_OPENERS
            if first in REACTION_OPENERS and not is_question and i < CORE:
                rep.add(w, f"{p['en']!r} is a reaction: it is true as an answer to someone else, so it is p4 or p5 "
                           f"(docs/course-plan.md, 2.1)")
            if table.get(first, 99) > n:
                allowed = sorted(k for k, v in table.items() if v <= n)
                rep.add(w, f"{p['en']!r}: in session {n} a {'question' if is_question else 'statement'} "
                           f"starts with one of {allowed}")
            third_person += first == "they're"
            if first == "my" and not is_question:
                verbs = {"is"} | ({"are"} if n > 1 else set()) | ({"can", "can't"} if n >= THIRD_PERSON_FROM else set()) \
                    | ({"was", "were"} if n >= 8 else set()) | {v for v, s in MY_VERBS.items() if s <= n}
                if not verbs & set(words):
                    rep.add(w, f"after 'My ...' the only verbs allowed in session {n} are {sorted(verbs)} "
                               f"(no third-person verbs such as 'likes')")
                third_person += n >= THIRD_PERSON_FROM
        past = past_forms(words)
        if past and not is_question:
            # From unit 9 the subject may come after a lead (First, I went. When I was young, I...), and may be the
            # person or pet the learner named (Mateo came to my house): still never a team, never a result.
            subj = next((t for t in toks if not (n >= PERSON_PAST_FROM and t[0] == "word" and t[1].lower() in PAST_LEADS)),
                        toks[0])
            kind0, first = subj[0], subj[1].lower()
            if kind0 == "slot" and n >= PERSON_PAST_FROM and st.is_person(first):
                pass
            elif kind0 != "word" or first not in OWN_PAST_OPENERS:
                rep.add(w, f"{p['en']!r}: a past phrase is about the learner and starts with I, It, We or My "
                           + ("or the person or pet they named " if n >= PERSON_PAST_FROM else "")
                           + "(own past, never a result)")
            elif first == "my" and any(t not in BE_PAST for t in past):
                rep.add(w, "after 'My ...' the past is only 'was' or 'were' (how it was, never a result)")
        count = sum(1 if k == "word" else slot_words(v) for k, v in toks)
        if not MIN_WORDS_IN_PHRASE <= count <= max_words(n):
            rep.add(w, f"{count} words with its longest slot value; session {n} allows "
                       f"{MIN_WORDS_IN_PHRASE} to {max_words(n)}")
        if len(fill(p["en"], shown)) > MAX_PHRASE_CHARS:
            rep.add(w, f"longer than {MAX_PHRASE_CHARS} characters with its longest slot value")
    st.phrases = phrases
    st.used_slots = used_slots
    st.personalised = personalised
    st.third_person = third_person
    st.questions_at = questions_at
    st.worst = worst

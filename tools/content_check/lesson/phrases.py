"""Phrases: five, the core first; openers, past, length and slots by session (sections 4.3 and 4.4)."""
import json
import re
from ..context import worst_values
from ..english import check_en_text, is_past_verb
from ..handoff import fill
from ..limits import (
    BE_PAST, CORE, MAX_PHRASE_CHARS, MIN_WORDS_IN_PHRASE, OWN_PAST_OPENERS, PHRASES, QUESTION_OPENERS,
    QUESTION_WORDS, REACTION_OPENERS, RESERVED, SLOT_RE, STATEMENT_OPENERS, SUBJECT_VERBS, TEXT_LIMITS,
    THIRD_PERSON_FROM, UNIT_FROM, max_words)
from ..registry import lesson_rule
from ..say import check_say, en_tokens, lower_tokens
from ..spanish import check_es


@lesson_rule(30)
def rule_phrases(st):
    rep, where, lesson, ctx = st.rep, st.where, st.lesson, st.ctx
    n, lexicon, seen, slots = st.n, st.lexicon, st.seen, st.slots
    slot_words, check_slot_use, check_skip = st.slot_words, st.check_slot_use, st.check_skip
    # Phrases
    phrases, used_slots, personalised, third_person, questions_at = {}, set(), 0, 0, []
    worst = worst_values(lesson, ctx)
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
        if sum(1 for x in here if x not in RESERVED) > 1 or len(here) > 2:
            rep.add(w, "at most one slot of the lesson per phrase (plus one reserved slot)")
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
            if first not in ("pron", "poss") and (len(toks) < 2 or toks[1][0] != "word"
                                                  or toks[1][1].lower() not in SUBJECT_VERBS):
                rep.add(w, f"after a name as subject only {sorted(SUBJECT_VERBS)} may follow "
                           f"(no third-person verbs such as 'likes')")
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
                    | ({"was", "were"} if n >= 8 else set())
                if not verbs & set(words):
                    rep.add(w, f"after 'My ...' the only verbs allowed in session {n} are {sorted(verbs)} "
                               f"(no third-person verbs such as 'likes')")
                third_person += n >= THIRD_PERSON_FROM
        past = [t for t in words if t in BE_PAST or t == "didn't" or is_past_verb(t)]
        if past and not is_question:
            if kind0 != "word" or first not in OWN_PAST_OPENERS:
                rep.add(w, f"{p['en']!r}: a past phrase is about the learner and starts with I, It, We or My "
                           f"(own past, never a result)")
            elif first == "my" and any(t not in BE_PAST for t in past):
                rep.add(w, "after 'My ...' the past is only 'was' or 'were' (how it was, never a result)")
        count = sum(1 if k == "word" else slot_words(v) for k, v in toks)
        if not MIN_WORDS_IN_PHRASE <= count <= max_words(n):
            rep.add(w, f"{count} words with its longest slot value; session {n} allows "
                       f"{MIN_WORDS_IN_PHRASE} to {max_words(n)}")
        if len(fill(p["en"], worst)) > MAX_PHRASE_CHARS:
            rep.add(w, f"longer than {MAX_PHRASE_CHARS} characters with its longest slot value")
    st.phrases = phrases
    st.used_slots = used_slots
    st.personalised = personalised
    st.third_person = third_person
    st.questions_at = questions_at
    st.worst = worst

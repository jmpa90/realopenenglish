"""Slots (section 4.2): choice and name slots, their options, what the learner may type or skip."""
import re
from ..english import check_words_allowed
from ..limits import (
    ES_ONLY, NAME_KINDS, NAME_SLOT_MAX, OPTIONS, OPTION_EN_CHARS, OPTION_ES_CHARS, OPTION_WORDS, RESERVED, SLOTS,
    TEXT_LIMITS)
from ..registry import lesson_rule
from ..say import check_say
from ..spanish import check_es


ACCENTED = "áéíóúüñÁÉÍÓÚÜÑ"


def spanish_name(option):
    """An option whose English may keep Spanish accents: a place or a name said in Spanish (Valparaíso, Pucón,
    Concepción), where every word with an accent is capitalized, or a Spanish word kept as it is (en == es). Only
    letters, spaces, hyphens and apostrophes; the respelling ("say") still has no accents, and the page's matching
    reads accented text as plain (js/logic.js strips accents when comparing)."""
    en = str(option.get("en", ""))
    if not re.fullmatch(rf"[A-Za-z0-9{ACCENTED}' -]+", en):
        return False
    words = [w for w in re.split(r"[ -]", en) if any(c in ACCENTED for c in w)]
    return all(w[:1].isupper() for w in words) or en == option.get("es")


@lesson_rule(20)
def rule_slots(st):
    rep, where, lesson, n = st.rep, st.where, st.lesson, st.n
    generic, agree, lexicon, seen = st.generic, st.agree, st.lexicon, st.seen
    # Slots
    slots = {}
    low = 0 if generic else SLOTS[0]
    if not isinstance(lesson["slots"], list) or not low <= len(lesson["slots"]) <= SLOTS[1]:
        rep.add(where, f"slots: between {low} and {SLOTS[1]} are needed")
    for i, s in enumerate(lesson["slots"] if isinstance(lesson["slots"], list) else []):
        w = f"{where}: slots[{i}]"
        sid = s.get("id", "")
        if not re.fullmatch(r"[a-z]{2,12}", sid) or sid in RESERVED or sid in ES_ONLY:
            rep.add(w, f"id {sid!r}: 2 to 12 lower-case letters, and not a reserved name "
                       f"{sorted(RESERVED | set(ES_ONLY))}")
        if sid in slots:
            rep.add(w, f"duplicate slot {sid}")
        slots[sid] = s
        check_es(rep, f"{w}.ask_es", s.get("ask_es"), TEXT_LIMITS["ask_es"])
        # Free text goes into an English sentence only as a proper name (tester round 1, coordinator's rule): a
        # typed slot says what kind of name it takes, and one about a person or a pet asks for the name itself,
        # never "¿Con quién…?" or "¿A quién…?", which invite "mi abuela" or a whole sentence.
        if s.get("type") == "name" or s.get("other"):
            if s.get("name_of") not in NAME_KINDS:
                rep.add(w, f"a slot the learner types into (type 'name' or 'other: true') must say which proper name "
                           f"it takes: name_of one of {sorted(NAME_KINDS)}; anything else is a choice")
            elif s.get("type") == "name" and s["name_of"] in ("person", "pet") and not re.search(r"\b(llama|nombre)\b", s.get("ask_es", "")) \
                    and not re.match(r"¿(Quién|Qué futbolista)", s.get("ask_es", "")):
                rep.add(w, "a slot for a person's or a pet's name asks for the name (\"¿Cómo se llama…?\")")
        elif "name_of" in s:
            rep.add(w, "name_of is only for a slot the learner types into")
        if s.get("type") == "name":
            extra = set(s) - {"id", "type", "ask_es", "placeholder_es", "max", "name_of", "optional"}
            # optional: the learner may tap «Prefiero saltar esta» (tester round 2); every item with the slot then
            # carries neutral words in 'skip'.
            if "optional" in s and s["optional"] is not True:
                rep.add(w, "optional is true or absent")
            check_es(rep, f"{w}.placeholder_es", s.get("placeholder_es"), TEXT_LIMITS["placeholder_es"])
            if not 2 <= int(s.get("max", NAME_SLOT_MAX)) <= NAME_SLOT_MAX:
                rep.add(w, f"max must be between 2 and {NAME_SLOT_MAX}")
        elif s.get("type") == "choice":
            extra = set(s) - {"id", "type", "ask_es", "options", "other", "name_of"}
            opts = s.get("options") or []
            if not OPTIONS[0] <= len(opts) <= OPTIONS[1]:
                rep.add(w, f"between {OPTIONS[0]} and {OPTIONS[1]} options are needed")
            # The learner's answer is stored as the option's English text, or as its key "k": where two options
            # share the English ("a cat": "un gato", "una gata"), or where an option's English was corrected after
            # learners saved it, the key being its earlier English ("the code", "k": "my code"), so a saved answer
            # still finds it (army round 5, C-5).
            if len({o.get("k", o.get("en")) for o in opts}) != len(opts):
                rep.add(w, "two options have the same English text: give one of them a key (\"k\")")
            ens = [o.get("en") for o in opts]
            for o in opts:
                k = str(o.get("k", ""))
                if "k" in o and (not re.fullmatch(r"[a-z]+( [a-z]+)*", k) or len(k) > OPTION_EN_CHARS or k in ens
                                 or (ens.count(o.get("en")) < 2 and len(k.split()) > OPTION_WORDS)):
                    rep.add(w, f"option key {o['k']!r}: lower-case words, not an option's English text; where no other "
                               f"option has the same English, the option's earlier English (at most {OPTION_WORDS} "
                               f"words), which learners saved")
            for j, o in enumerate(opts):
                ow = f"{w}.options[{j}]"
                if set(o) - ({"g"} if sid == agree else set()) - {"k"} != {"en", "es", "say"}:
                    rep.add(ow, "an option has exactly en, es and say (g in the slot named by 'agree'; k for a key)")
                    continue
                if not re.fullmatch(r"[A-Za-z0-9' -]+", o["en"]) and not spanish_name(o):
                    rep.add(ow, f"{o['en']!r}: no punctuation or slots inside an option (Spanish accents only in a "
                                f"proper name, or in a Spanish word kept as it is, en and es identical)")
                words = o["en"].split()
                if len(words) > OPTION_WORDS or len(o["en"]) > OPTION_EN_CHARS:
                    rep.add(ow, f"{o['en']!r}: at most {OPTION_WORDS} words and {OPTION_EN_CHARS} characters")
                check_words_allowed(rep, ow, [x.lower() for x in words], n)
                check_es(rep, f"{ow}.es", o["es"], OPTION_ES_CHARS)
                check_say(rep, ow, o["en"], o["say"], lexicon, seen)
                if s.get("other") and o["en"] != o["es"]:
                    rep.add(ow, "'other: true' is only for lists of proper names, where en and es are identical")
        else:
            extra = set()
            rep.add(w, "type must be 'choice' or 'name'")
        if extra:
            rep.add(w, f"unknown fields {sorted(extra)}")
    if sum(1 for s in slots.values() if s.get("type") == "name") > 1:
        rep.add(where, "at most one 'name' slot per lesson: it is the only place where the learner has to type")

    # A name the learner may skip (slot "optional"): every phrase or question with it has neutral words in "skip",
    # held to the rules of the phrase itself, with no slot of the lesson (tester round 2).
    optional = {sid for sid, s in slots.items() if s.get("optional") is True}
    st.slots = slots
    st.optional = optional

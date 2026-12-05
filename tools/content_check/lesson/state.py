"""The state of one lesson's check, handed from rule to rule (lesson/__init__.py runs them in order).

Each rule reads what the rules before it found (slots, phrases, ...) and adds what it finds. The three helpers
are the checks that several rules share."""
from ..english import check_en_text
from ..limits import (
    ES_ONLY, NAME_SLOT_WORDS, PERSON_KINDS, RESERVED, SLOT_RE, TEXT_LIMITS, THIRD_PERSON_FROM, THIRD_S_FROM)
from ..say import check_say
from ..spanish import check_es


class LessonState:
    def __init__(self, rep, where, lesson, ctx, n, generic):
        self.rep, self.where, self.lesson, self.ctx, self.n, self.generic = rep, where, lesson, ctx, n, generic
        self.lexicon, self.seen = ctx.lexicon, ctx.seen
        self.slots, self.optional = {}, set()  # set by rule_slots
        self.reserved_used = set()  # the reserved slots ({name}, {pron}...) the phrases and questions use

    def is_person(self, sid):
        """A slot that stands for a person or pet the learner named: {he}, or a typed name of a person or a pet."""
        s = self.slots.get(sid) or {}
        return sid == "he" or ((s.get("type") == "name" or bool(s.get("other"))) and s.get("name_of") in PERSON_KINDS)

    def slot_words(self, sid):
        """How many words the longest value of a slot counts in a phrase."""
        ctx, slots = self.ctx, self.slots
        if sid == "thing":
            return ctx.thing_words
        if sid == "do":
            return ctx.do_words
        if sid in RESERVED:
            return 1
        s = slots.get(sid)
        if not s:
            return 0
        longest = max((len(o.get("en", "").split()) for o in s.get("options", [])), default=0)
        return max(longest, NAME_SLOT_WORDS) if s.get("type") == "name" or s.get("other") else longest

    def check_slot_use(self, w, item):
        """The slots of an item (phrase or question): the same in en, es and say, and declared. Returns its English slots."""
        rep, n, generic, slots, reserved_used = self.rep, self.n, self.generic, self.slots, self.reserved_used
        en, say = (SLOT_RE.findall(item.get(f) or "") for f in ("en", "say"))
        es = [ES_ONLY.get(x, x) for x in SLOT_RE.findall(item.get("es") or "")]
        if sorted(en) != sorted(say):
            rep.add(w, "en and say must carry the same slots")
        quiet = ("poss", "he")  # Spanish says "su" and may leave the subject out ("Vive en Viña.")
        if sorted(x for x in en if x not in quiet) != sorted(x for x in es if x not in quiet):
            rep.add(w, "en and es must carry the same slots (only {poss} and {he} may be missing in Spanish)")
        if any(x in ES_ONLY for x in en + say):
            rep.add(w, f"{sorted(ES_ONLY)} only exist in Spanish text")
        for sid in en:
            if sid in RESERVED:
                reserved_used.add(sid)
                if sid in ("pron", "poss") and n < THIRD_PERSON_FROM:
                    rep.add(w, f"{{{sid}}} (he, she) starts at session {THIRD_PERSON_FROM}")
                if sid == "he" and n < THIRD_S_FROM:
                    rep.add(w, f"{{he}} (He, She as a subject) starts at session {THIRD_S_FROM}, unit 5")
                if sid in ("thing", "do") and not generic:
                    rep.add(w, f"{{{sid}}} only exists in the generic topic")
            elif sid not in slots:
                rep.add(w, f"slot {{{sid}}} is not declared")
        return en

    def check_skip(self, w, item, question):
        """The neutral words of an item with a slot the learner may skip."""
        rep, n, optional, lexicon, seen = self.rep, self.n, self.optional, self.lexicon, self.seen
        uses = set(SLOT_RE.findall(f"{item.get('en', '')} {item.get('es', '')}"))
        sk = item.get("skip")
        if uses & optional and sk is None:
            rep.add(w, f"uses {sorted(uses & optional)}, which the learner may skip: give neutral words in 'skip'")
            return
        if sk is None:
            return
        if not uses & optional:
            rep.add(w, "'skip' is only for an item with a slot the learner may skip (optional)")
        if not isinstance(sk, dict) or set(sk) != {"en", "es", "say"}:
            rep.add(w, "skip has exactly en, es and say")
            return
        if SLOT_RE.findall(f"{sk['en']} {sk['es']} {sk['say']}"):
            rep.add(w, "skip has no slots")
        if str(sk["en"]).endswith("?") != question:
            rep.add(w, "skip is a question exactly when the item is one")
        check_en_text(rep, f"{w}.skip", sk["en"], n, question, heard=question)
        check_es(rep, f"{w}.skip.es", sk["es"], TEXT_LIMITS["phrase.es"])
        check_say(rep, f"{w}.skip", sk["en"], sk["say"], lexicon, seen)

"""Both-genders Spanish: "o/a" only where the page resolves it; the variants of a gated topic (section 4.6)."""
import json
import re
from ..catalogue import gate_variants
from ..limits import VARIANT_BY_ID, VARIANT_FIELDS
from ..registry import lesson_rule
from ..spanish import check_slash, slash_forms


@lesson_rule(10)
def rule_gender(st):
    rep, where, lesson, ctx = st.rep, st.where, st.lesson, st.ctx
    # Both-genders Spanish: "o/a" only where the page resolves it
    agree = lesson.get("agree")
    person = bool(re.search(r"\{(pron|poss|he)\}", json.dumps([lesson.get("phrases"), lesson.get("dialogue")])))
    if agree is not None:
        target = next((s for s in lesson["slots"] if isinstance(s, dict) and s.get("id") == agree), None) \
            if isinstance(lesson["slots"], list) else None
        if person:
            rep.add(where, "agree: not in a lesson with {pron} or {poss}, where the person decides the endings")
        if not target or target.get("type") != "choice" or target.get("other") or any(
                not isinstance(o, dict) or o.get("g") not in ("m", "f") for o in target.get("options") or []):
            rep.add(where, f"agree: {agree!r} must be a choice slot of this lesson, without 'other', whose every "
                           f"option says its gender (\"g\": \"m\" or \"f\")")
    shown = {k: lesson.get(k) for k in ("slots", "phrases", "dialogue")}  # where the page resolves a bare "o/a"
    check_slash(rep, where, shown, resolved=person or agree is not None)
    check_slash(rep, where, {k: v for k, v in lesson.items() if k not in shown and k != "variants"})
    variants = lesson.get("variants")
    if variants is not None:  # each variant is checked as a whole lesson by check_variants
        known = gate_variants(ctx.topics.get(lesson["topic"]))
        if not isinstance(variants, dict) or not variants or any(
                v not in known or not isinstance(body, dict) or not body or set(body) - VARIANT_FIELDS
                or any(not isinstance(body.get(k, []), list) or any(not isinstance(x, dict) or "id" not in x for x in body.get(k, []))
                       for k in VARIANT_BY_ID)
                for v, body in variants.items()):
            rep.add(where, f"variants: one object per gate answer of the topic that has 'variant: true' {known}, "
                           f"with fields from {sorted(VARIANT_FIELDS)}; phrases and dialogue list whole items with their id")
    if person and isinstance(lesson.get("phrases"), list) and isinstance(lesson.get("slots"), list):
        # The page writes a bare form with the gender of the person or pet. That is only right in a sentence
        # about them: one whose English carries {pron}, {poss} or the slot that names them. In any other phrase
        # or question of the lesson, and in the options of a slot such a sentence shows, a bare form would give
        # the learner ("I was ...", "Were you ...?") the gender of someone else.
        names = [s.get("id") for s in lesson["slots"] if isinstance(s, dict) and s.get("type") == "name"]
        about_person = re.compile(r"\{(?:pron|poss|he" + "".join("|" + re.escape(str(x)) for x in names) + r")\}")
        choice = [s for s in lesson["slots"] if isinstance(s, dict) and s.get("type") == "choice"]
        items = [x for x in lesson["phrases"] if isinstance(x, dict)]
        items += [x for x in lesson.get("dialogue") or [] if isinstance(x, dict)] if isinstance(lesson.get("dialogue"), list) else []
        for p in items:
            en, es = str(p.get("en", "")), str(p.get("es", ""))
            if about_person.search(en):
                continue
            own = [s for s in choice if f"{{{s.get('id')}}}" in es]
            bare = slash_forms(es, learner=True) + slash_forms([o.get("es") for s in own for o in s.get("options") or []
                                                               if isinstance(o, dict)], learner=True)
            if bare:
                rep.add(where, f"{p.get('id')} ({en!r}) is not about the person or pet of this lesson, but "
                               f"{sorted(set(bare))} would follow their gender: about the learner write \"[x/a]\"")
    st.agree = agree

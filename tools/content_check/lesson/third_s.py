"""Third person -s (docs/course-plan.md 2.1, decision 2): from unit 5, and only about a person or pet the learner
named. A sentence with a verb in -s, has, does or doesn't carries {he} or the slot that names them; never a public
figure, never a team ("Colo-Colo plays" cannot be written). The list of verbs is limits.THIRD_S: a verb it does not
have is the reviewer's."""
from ..limits import SLOT_RE, THIRD_S, THIRD_S_FROM
from ..registry import lesson_rule
from ..say import lower_tokens

THIRD = THIRD_S | {"does", "doesn't", "has", "hasn't"}


@lesson_rule(35)
def rule_third_s(st):
    if st.n < THIRD_S_FROM:
        return  # before unit 5 the words themselves are refused (english.check_words_allowed)
    items = [(f"phrases[{i}]", p) for i, p in enumerate(st.phrases.values())]
    items += [(f"phrases[{i}].reply", p["reply"]) for i, p in enumerate(st.phrases.values()) if isinstance(p.get("reply"), dict)]
    dia = st.lesson.get("dialogue")
    items += [(f"dialogue[{i}]", q) for i, q in enumerate(dia if isinstance(dia, list) else []) if isinstance(q, dict)]
    lines = (st.lesson.get("listen") or {}).get("lines") if isinstance(st.lesson.get("listen"), dict) else None
    items += [(f"listen.lines[{i}]", x) for i, x in enumerate(lines if isinstance(lines, list) else []) if isinstance(x, dict)]
    for w, item in items:
        en = str(item.get("en", ""))
        used = SLOT_RE.findall(en)
        words = set(lower_tokens(en))
        for sid in used:
            for o in (st.slots.get(sid) or {}).get("options") or []:
                words |= {t.lower() for t in str(o.get("en", "")).split()} if isinstance(o, dict) else set()
        found = sorted(words & THIRD)
        if found and not any(st.is_person(s) for s in used):
            st.rep.add(f"{st.where}: {w}", f"{found} in {en!r}: the third person is only about a person or pet the "
                                           f"learner named, through {{he}} or the slot with their name")

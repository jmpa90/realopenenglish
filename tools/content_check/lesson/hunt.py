"""The hunt: three things to listen for this week."""
import re
from ..english import stems
from ..limits import HUNT, TEXT_LIMITS
from ..registry import lesson_rule
from ..say import check_say
from ..spanish import check_es


@lesson_rule(70)
def rule_hunt(st):
    rep, where, lesson, lexicon = st.rep, st.where, st.lesson, st.lexicon
    seen, in_lesson = st.seen, st.in_lesson
    # Hunt: what to listen for this week
    hunt = lesson["hunt"]
    w = f"{where}: hunt"
    if not isinstance(hunt, list) or len(hunt) != HUNT:
        rep.add(w, f"exactly {HUNT} things to listen for")
    else:
        heard, own = 0, {x for t in in_lesson for x in stems(t)}
        for j, item in enumerate(hunt):
            hw = f"{w}[{j}]"
            if not isinstance(item, dict) or not {"en", "es", "say"} <= set(item) \
                    or set(item) - {"en", "es", "say", "heard"}:
                rep.add(hw, "an item has en, es, say and optionally heard: true")
                continue
            if not re.fullmatch(r"[A-Za-z0-9' -]+", item["en"]) or not 1 <= len(item["en"].split()) <= 3:
                rep.add(hw, f"{item['en']!r}: one to three words, no punctuation")
            check_es(rep, f"{hw}.es", item["es"], TEXT_LIMITS["word.es"])
            check_say(rep, hw, item["en"], item["say"], lexicon, seen)
            if item.get("heard") is True:
                heard += 1
            elif "heard" in item:
                rep.add(hw, "heard is either true or absent")
            elif any(not stems(t.lower()) & own for t in item["en"].split()):
                rep.add(hw, f"{item['en']!r} is not made of this lesson's words; mark it heard: true if it is a "
                            f"line of real content the learner only listens for")
        if heard > 1:
            rep.add(w, "at most one item is heard-only; the others are the lesson's own words")
        if len({str(i.get("en", "")).lower() for i in hunt if isinstance(i, dict)}) != len(hunt):
            rep.add(w, "three different items")

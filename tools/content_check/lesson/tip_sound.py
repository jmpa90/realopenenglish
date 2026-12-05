"""The tip and the sound of the lesson."""
from ..limits import SOUNDS, TEXT_LIMITS, TIPS
from ..registry import lesson_rule
from ..say import check_say
from ..spanish import check_es


@lesson_rule(60)
def rule_tip_sound(st):
    rep, where, lesson, n = st.rep, st.where, st.lesson, st.n
    lexicon, seen, phrases, in_lesson = st.lexicon, st.seen, st.phrases, st.in_lesson
    # Tip and sound
    tip = lesson["tip"]
    w = f"{where}: tip"
    if not isinstance(tip, dict) or set(tip) - {"why_es"} != {"id", "title_es", "scene_es", "text_es", "phrases", "focus", "show"}:
        rep.add(w, "a tip has exactly id, title_es, scene_es, phrases, focus, show and text_es (and why_es); see lesson/notice.py")
    else:
        if n not in TIPS.get(tip["id"], set()):
            rep.add(w, f"tip id {tip['id']!r} is not in the list for session {n}: "
                       f"{sorted(k for k, v in TIPS.items() if n in v)}")
        check_es(rep, f"{w}.title_es", tip["title_es"], TEXT_LIMITS["tip.title_es"])
        if not isinstance(tip["phrases"], list) or not 1 <= len(tip["phrases"]) <= 2 \
                or any(p not in phrases for p in tip["phrases"]):
            rep.add(w, "phrases: one or two ids of phrases in this lesson")
    snd = lesson["sound"]
    w = f"{where}: sound"
    if not isinstance(snd, dict) or set(snd) - {"why_es"} != {"id", "title_es", "text_es", "words"}:
        rep.add(w, "a sound has exactly id, title_es, text_es and words (and why_es)")
    else:
        if snd["id"] not in SOUNDS:
            rep.add(w, f"sound id {snd['id']!r} is not in the list: {sorted(SOUNDS)}")
        check_es(rep, f"{w}.title_es", snd["title_es"], TEXT_LIMITS["sound.title_es"])
        if not isinstance(snd["words"], list) or not 1 <= len(snd["words"]) <= 3:
            rep.add(w, "words: one to three examples")
        for j, ex in enumerate(snd["words"] if isinstance(snd["words"], list) else []):
            if not isinstance(ex, dict) or set(ex) - {"mark_say"} != {"en", "say", "mark"}:
                rep.add(f"{w}.words[{j}]", "an example has exactly en, say and mark (and mark_say)")
                continue
            if ex["en"].lower() not in in_lesson:
                rep.add(f"{w}.words[{j}]", f"{ex['en']!r} is not a word of this lesson")
            check_say(rep, f"{w}.words[{j}]", ex["en"], ex["say"], lexicon, seen)

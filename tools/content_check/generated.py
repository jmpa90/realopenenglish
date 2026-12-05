"""Generated topics: about liking the topic, never an assumed life (docs/lesson-generator.md)."""
import re
from .limits import SLOT_RE


# ---------- Generated topics: about liking the topic, never an assumed life ----------
# A generated topic (id "gen-...", written by the lesson generator) knows only that the learner named an interest.
# Its lessons are about liking it or being interested in it, never about a life the learner did not describe
# (the owner's rule, docs/lesson-generator.md): no statement says what the learner has, owns, keeps, does, makes,
# uses, grows, sells or plays, where they work or live, what they are ("I'm a beekeeper"), or speaks of their own
# things or people ("my hives", "with my family"). "I like bees", "I want to learn about bees", "My favorite part
# is the honey", "I'm a big fan" and "Bees make honey" pass. Each phrase is read with every option of its slots.
# The hand-made topics are not held to it: a learner chose them from a list that names what they are about.
GENERATED_PREFIX = "gen-"
LIFE_VERBS = {
    "have", "own", "keep", "work", "live", "grow", "raise", "breed", "sell", "buy", "use", "run", "manage", "teach",
    "play", "practice", "do", "go", "make", "build", "fix", "repair", "cook", "bake", "drive", "ride", "take", "wear",
    "open", "harvest", "plant", "water", "feed", "collect", "train", "fly", "paint", "draw", "sing", "dance", "write",
    "study", "fish", "hike", "swim", "eat", "drink", "visit", "clean", "check", "help", "sew", "knit", "carry",
    "hold", "spend", "earn", "pay", "catch", "climb", "shoot", "film", "record", "wash", "walk", "lead", "find",
}
LIFE_LEAD = re.compile(
    r"^i (?:(?:really|also|still|just|always|usually|often|sometimes|never|rarely|don't|do|can|can't|cannot|x) )*("
    + "|".join(sorted(LIFE_VERBS)) + r")\b")
LEARNER_IS = re.compile(r"^(?:i'm|i am) (?:(?:not|also|really|still|just) )*(?:a|an) (.+)$")
LEARNER_IS_OK = re.compile(r"\b(?:fan|lover)$")
OWN_THING = re.compile(r"\bmy (?!favorite\b|name\b)([a-z']+)")


def life_claims(text):
    """What a statement the learner says claims about their life, as short reasons ([] when nothing)."""
    t = re.sub(r"[.,?]", "", text.lower()).strip()
    out = []
    m = LIFE_LEAD.match(t)
    if m:
        out.append(f"says what the learner does ({m.group(1)!r})")
    m = LEARNER_IS.match(t)
    if m and not LEARNER_IS_OK.search(m.group(1)):
        out.append(f"says what the learner is ({m.group(1)!r})")
    m = OWN_THING.search(t)
    if m:
        out.append(f"speaks of the learner's own {m.group(1)!r}")
    return out


def check_assumed_life(rep, where, lesson):
    """The rule of generated topics (GENERATED_PREFIX): no statement assumes a life, with any option of its slots."""
    slots = {s.get("id"): s for s in lesson.get("slots") or [] if isinstance(s, dict)}
    for i, p in enumerate(lesson.get("phrases") or []):
        if not isinstance(p, dict) or not isinstance(p.get("en"), str) or p["en"].endswith("?"):
            continue
        en = p["en"]
        texts = [(None, SLOT_RE.sub("x", en))]
        for sid in SLOT_RE.findall(en):
            for o in (slots.get(sid) or {}).get("options") or []:
                if isinstance(o, dict) and isinstance(o.get("en"), str):
                    texts.append((o["en"], SLOT_RE.sub("x", en.replace("{" + sid + "}", o["en"]))))
        found = {}
        for option, text in texts:
            for reason in life_claims(text):
                found.setdefault(reason, option)
        for reason, option in found.items():
            shown = repr(en) if option is None else f"{en!r} with {option!r}"
            rep.add(f"{where}: phrases[{i}]", f"{shown} {reason}: a generated topic is about liking the topic or "
                                              f"being interested in it, never a life the learner did not describe "
                                              f"(\"I like ...\", \"I want to learn about ...\", \"My favorite ... is ...\")")

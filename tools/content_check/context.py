"""What a lesson check needs besides the lesson, and the sample and worst-case slot values."""
from .handoff import sentence
from .limits import OPTION_EN_CHARS, OPTION_ES_CHARS, RESERVED_VALUES, name_max


class Context:
    """What a lesson check needs to know besides the lesson itself."""

    def __init__(self, topics, interests, lexicon, handoff):
        self.topics, self.lexicon, self.handoff = topics, lexicon, handoff
        rows = interests.get("rows") if isinstance(interests, dict) else None
        self.rows = [r for r in rows or [] if isinstance(r, dict) and isinstance(r.get("thing"), dict)
                     and isinstance(r.get("do"), dict)]
        self.seen = {}
        things = [str(r["thing"].get("en", "")) for r in self.rows] or ["W" * OPTION_EN_CHARS]
        dos = [str(r["do"].get("en", "")) for r in self.rows] or ["W" * OPTION_EN_CHARS]
        self.thing_words = max(len(x.split()) for x in things) if self.rows else 3
        self.do_words = max(len(x.split()) for x in dos) if self.rows else 4
        self.thing_long, self.do_long = max(things, key=len), max(dos, key=len)
        self.walked = None  # the words of daily-life sessions 4 to 12, set once the lessons are read


def worst_values(lesson, ctx, typed=name_max):
    """The longest value for every slot: the case the length limits must survive. typed: how long a typed name is
    taken to be (name_max, what the page lets a learner type; limits.name_allowance for the 48-character rule)."""
    vals = {"name": "W" * 30, "pron": "she's", "poss": "his", "thing": ctx.thing_long, "do": ctx.do_long}
    for s in lesson.get("slots", []):
        if s.get("type") == "name":
            vals[s["id"]] = "W" * typed(s)
        else:
            opts = [o.get("en", "") for o in s.get("options", [])]
            longest = max(opts, key=len, default="")
            vals[s["id"]] = max(longest, "W" * typed(s), key=len) if s.get("other") else longest
    return vals


def worst_values_es(lesson, ctx):
    """The longest Spanish value for every slot: the hand-off carries each phrase with its meaning."""
    longest = lambda xs: max(xs, key=len, default="")
    vals = {"name": "W" * 30, "pron": "ella", "poss": "su",
            "thing": longest([str(r["thing"].get("es", "")) for r in ctx.rows]) or "W" * OPTION_ES_CHARS,
            "do": longest([str(r["do"].get("es", "")) for r in ctx.rows]) or "W" * OPTION_ES_CHARS,
            "doinf": longest([str(r["do"].get("es_inf", "")) for r in ctx.rows]) or "W" * OPTION_ES_CHARS}
    for s in lesson.get("slots", []):
        if s.get("type") == "name":
            vals[s["id"]] = "W" * name_max(s)
        else:
            vals[s["id"]] = longest([o.get("es", "") for o in s.get("options", [])] + (["W" * name_max(s)] if s.get("other") else []))
    return vals


def lesson_answers(lesson, values=None):
    """The replies the tutor may say in English, as "question → reply" (handoff.json answers_line)."""
    return [f"{sentence(p['en'], values or {})} → {p['reply']['en']}" for p in lesson.get("phrases") or []
            if isinstance(p, dict) and isinstance(p.get("reply"), dict) and isinstance(p.get("en"), str)]


def pair(en, es):
    """A phrase as the hand-off carries it: English = Spanish."""
    return f"{en} = {es}"


def sample_values(lesson, ctx, field="en", row=None, person="he"):
    """One plausible value per slot, for --render and --prompt. field: en, es or say."""
    vals = {"name": "Camila"}
    for key, options in RESERVED_VALUES.items():
        vals[key] = next(o for o in options if o["id"] == person)[field]
    row = row or (ctx.rows[0] if ctx.rows else None)
    if row:
        vals["thing"] = row["thing"][field]
        vals["do"] = row["do"][field]
        vals["doinf"] = row["do"]["es_inf"]
    for s in lesson.get("slots", []):
        if s.get("type") == "name":
            vals[s["id"]] = "Santiago" if "ciudad" in s.get("ask_es", "").lower() else "Alex"
        elif s.get("options"):
            vals[s["id"]] = s["options"][0][field]
    return vals

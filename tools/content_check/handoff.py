"""The ChatGPT hand-off (build_handoff, a reference algorithm), the tutor's note (parse_note) and
content/handoff.json."""
import re
import unicodedata
from .limits import FORMAT, MAX_PHRASE_CHARS, PHRASES, SLOT_RE
from .spanish import strip_accents

UNITS = 12   # the twelve weeks of docs/course-plan.md


# ---------- Hand-off ----------
def fill(text, values):
    """Fills {slot} placeholders. values: slot id -> string."""
    return SLOT_RE.sub(lambda m: values.get(m.group(1), m.group(0)), text)


def sentence(text, values):
    s = fill(text, values)
    return s[:1].upper() + s[1:]


def clip(text, limit):
    text = re.sub(r"\s+", " ", str(text)).strip()
    return text if len(text) <= limit else text[: limit - 1].rstrip() + "…"


def stage_for(handoff, unit, door=""):
    """Which conversation a class gets: by its week, one stage further for the doors in stages.ahead."""
    st = handoff["stages"]
    u = min(max(unit or 1, 1), len(st["by_unit"]))
    return st["order"][min(st["order"].index(st["by_unit"][u - 1]) + st["ahead"].get(door, 0), len(st["order"]) - 1)]


def scene_for(handoff, unit, checkpoint=False, more=False):
    """The role-play of the week; a checkpoint has its own. more: the second one, with a twist (PARA SEGUIR)."""
    scenes = handoff["scenes_more" if more else "scenes"]
    return (scenes["minuto"] if checkpoint else scenes.get(str(unit))) or handoff["empty"]["scene_more" if more else "scene"]


def template_lines(handoff, template, kind="templates"):
    """A template is a list of parts; a line "{>part}" inside a part brings another part in. kind: "templates"
    (the text the link carries) or "continue_templates" (the continuation the page copies)."""
    out = []

    def add(part):
        for line in handoff["parts"][part]:
            m = re.fullmatch(r"\{>(\w+)\}", line)
            if m:
                add(m.group(1))
            else:
                out.append(line)
    for part in handoff[kind][template]:
        add(part)
    return out


def build_handoff(handoff, template, phrases, name, class_label, last=None, review=(), week="", about="", facts=(),
                  answers=(), scene="", scene_more="", back=""):
    """Reference builder for the ChatGPT text (docs/chatgpt-class.md).

    template: a stage of handoff.json (stage_for gives it from the week and the learner's door).
    phrases: today's sentences, filled in, each as "English = Spanish" (three or five; six for a checkpoint).
    last: None for a first class. With a pasted summary: {"title", "ok", "total", "comment"} (never sent as a count;
          the comment travels as the tutor's own words). With the two-tap report: {"title", "how": id from
          self_report.how, "hard": English phrase or None}. With neither: {"title"}, and "thread": the comment of the
          last talk's note when classes without a talk came after it, or nothing was reached in it (tester round 3, M7).
    review: sentences of the last class, as "English = Spanish", most in need of review first.
    week: one Spanish line about the learner's week ("Tuve inglés 3 días. ...").
    about: what the learner wrote about themselves in the first run. facts: short Spanish lines the site knows
    (how to address them, who is "ella"); both go under the first line.
    answers: from unit 3, "question → reply" for the questions the learner asks today: the tutor may say those
    replies in English (handoff.json answers_line; the owner's answer of 3 Dec 2026).
    scene: the role-play of the week (scene_for). scene_more: the second one, with a twist (scene_for(..., more=True)).
    back: how to come back to the page from ChatGPT (returns of handoff.json, chosen by the page: returnWay).
    Applies the cut order from handoff.json until the text fits max_chars. Returns (text, cuts applied).
    """
    lim, empty, selfr = handoff["limits"], handoff["empty"], handoff["self_report"]
    name = clip(name, lim["name"])
    review = list(review)[: lim["review_phrases"]]
    state = {"comment": True, "review": len(review), "week": True, "last_title_only": False, "about": True,
             "answers": True}
    about = clip(about, lim["about"]).replace('"', "'")
    facts = [clip(f, lim["fact"]) for f in list(facts)[: lim["facts"]] if str(f).strip()]
    answers = list(answers)[: lim.get("answers", 3)]
    lines = "\n".join(template_lines(handoff, template))

    def render():
        if last is None:
            last_line = empty["last"]
        else:
            last_line = clip(last["title"], lim["last_title"])
            if not last_line.endswith((".", "!", "?", "…")):  # a title that is a question keeps its own mark
                last_line += "."
            if not state["last_title_only"]:
                detail = ""
                if last.get("ok") is not None and last.get("total"):  # nothing reached: the title alone
                    last_line += " " + handoff["last_note"]["all" if last["ok"] >= last["total"] else "some"]
                    if last.get("comment"):
                        detail = handoff["last_comment"].replace(
                            "{comment}", clip(last["comment"], lim["last_comment"]).replace('"', "'"))
                elif last.get("how"):
                    last_line += " " + next(h["last"] for h in selfr["how"] if h["id"] == last["how"])
                    detail = clip(selfr["last_hard"].format(phrase=last["hard"]), lim["last_comment"]) if last.get("hard") else ""
                elif last.get("thread"):  # no talk after the last class: the last talk's note still travels
                    detail = handoff["last_comment"].replace(
                        "{comment}", clip(last["thread"], lim["last_comment"]).replace('"', "'"))
                if state["comment"] and detail:
                    last_line += " " + detail
        about_line = [handoff["about_line"].replace("{about}", about)] if state["about"] and about else []
        parts = {
            "name": name,
            "facts": "\n".join(about_line + facts),
            "recap": empty["recap"] if last is None else handoff["recap"],
            "class_label": clip(class_label, lim["class_label"]),
            "last": last_line,
            "week": clip(week, lim["week"]) if state["week"] and week else empty["week"],
            "review": "\n".join(f"R{i + 1}. {s}" for i, s in enumerate(review[: state["review"]])) or empty["review"],
            "phrases": "\n".join(f"{i + 1}. {s}" for i, s in enumerate(phrases)),
            "answers": handoff["answers_line"].replace("{answers}", "; ".join(answers))
            if answers and state["answers"] else "",
            "minutes": handoff["stages"]["minutes"][template],
            "scene": clip(scene or empty["scene"], lim["scene"]),
            "scene_more": clip(scene_more or empty["scene_more"], lim["scene"]),
            "return": clip(back or empty["return"], lim["back"]),
        }
        text = re.sub(r"\{(\w+)\}", lambda m: parts.get(m.group(1), m.group(0)), lines)
        return re.sub(r"\n{3,}", "\n\n", text)   # no facts: no empty paragraph

    cuts = []
    text = render()
    for cut in handoff["cut_order"][template]:
        if len(text) <= handoff["max_chars"]:
            break
        if cut == "week":
            state["week"] = False
        elif cut == "last_comment":
            state["comment"] = False
        elif cut == "review_to_1":
            state["review"] = min(state["review"], 1)
        elif cut == "review_to_0":
            state["review"] = 0
        elif cut == "last_to_title":
            state["last_title_only"] = True
        elif cut == "about":
            state["about"] = False
        elif cut == "answers":
            state["answers"] = False
        cuts.append(cut)
        text = render()
    return text, cuts


NUMBER_WORDS = {"uno": 1, "una": 1, "dos": 2, "tres": 3, "cuatro": 4, "cinco": 5, "seis": 6}
NOTE_LABELS = [("ok", "frases bien"), ("review", "frases por repasar"), ("skipped", "no alcanzamos"),
               ("comment", "comentario"), ("end", "fin de nota"), ("end", "fin del resumen")]
NOTE_STARTS = ("nota de clase", "resumen de clase")   # the tutor's summary, under its old and its new name


def build_continue(handoff, stage, phrases, name, about="", facts=(), answers=(), scene_more="", back=""):
    """Reference builder for "¿Quieres seguir conversando?" (buildContinue in js/logic.js): the message the page
    copies when the tutor closed too soon or the chat was closed. It stands alone; copied, never cut."""
    lim, empty = handoff["limits"], handoff["empty"]
    about = clip(about, lim["about"]).replace('"', "'")
    facts = [clip(f, lim["fact"]) for f in list(facts)[: lim["facts"]] if str(f).strip()]
    answers = list(answers)[: lim.get("answers", 3)]
    parts = {
        "name": clip(name, lim["name"]),
        "facts": "\n".join(([handoff["about_line"].replace("{about}", about)] if about else []) + facts),
        "phrases": "\n".join(f"{i + 1}. {s}" for i, s in enumerate(phrases)),
        "answers": handoff["answers_line"].replace("{answers}", "; ".join(answers)) if answers else "",
        "scene_more": clip(scene_more or empty["scene_more"], lim["scene"]),
        "return": clip(back or empty["return"], lim["back"]),
    }
    text = re.sub(r"\{(\w+)\}", lambda m: parts.get(m.group(1), m.group(0)),
                  "\n".join(template_lines(handoff, stage, "continue_templates")))
    return re.sub(r"\n{3,}", "\n\n", text)


def parse_note(pasted, phrases=PHRASES, raw_limit=300):
    """Reference parser for the note the learner pastes back (section 6.3). Never raises.

    phrases: how many phrases the class had (the numbers a note may name).
    Returns {"parsed": bool, "ok": [...], "review": [...], "skipped": [...], "comment": str, "raw": str}.
    It reads the last note in the text, with or without line breaks, and tolerates Markdown, text around
    the note and numbers written as words. A phrase named on two lines counts once: understood beats review,
    review beats not reached. The unfilled template that travels in the hand-off gives parsed: False.
    """
    text = unicodedata.normalize("NFC", pasted).strip()[-3000:]
    out = {"parsed": False, "ok": [], "review": [], "skipped": [], "comment": "", "raw": text[:raw_limit]}
    text = re.sub(r"[*_`#>]", " ", text)                      # Markdown marks become spaces: same length
    flat = "".join(strip_accents(c) or " " for c in text.lower())
    start = max(flat.rfind(x) for x in NOTE_STARTS)
    if start < 0:
        return out
    out["raw"] = " ".join(text[start:].split())[:raw_limit]
    marks = []
    for key, label in NOTE_LABELS:
        m = re.search(re.escape(label) + (r"\s*:" if key != "end" else ""), flat[start:])
        if m:
            marks.append((start + m.start(), start + m.end(), key))
    marks.sort()

    def numbers(value):
        found = [int(n) for n in re.findall(r"(?<![a-z0-9])([1-9])(?![0-9])", value)]
        found += [NUMBER_WORDS[w] for w in re.findall(r"[a-z]+", value) if w in NUMBER_WORDS]
        return sorted({n for n in found if 1 <= n <= phrases})

    for i, (_, value_from, key) in enumerate(marks):
        value_to = marks[i + 1][0] if i + 1 < len(marks) else len(flat)
        value, original = flat[value_from:value_to], " ".join(text[value_from:value_to].split())
        if key in ("ok", "review", "skipped"):
            out[key] = numbers(value)
        elif key == "comment" and not original.startswith("("):
            out[key] = original.strip(" -")[:200]
    out["review"] = [n for n in out["review"] if n not in out["ok"]]
    out["skipped"] = [n for n in out["skipped"] if n not in out["ok"] and n not in out["review"]]
    out["parsed"] = bool(out["ok"] or out["review"] or out["skipped"])
    if not out["parsed"]:
        out["comment"] = ""
    return out


def check_handoff(rep, h):
    where = "content/handoff.json"
    for key in ("url", "max_chars", "stages", "scenes", "scenes_more", "returns", "limits", "empty", "cut_order", "parts",
                "templates", "continue_templates", "self_report", "recap", "last_note", "last_comment", "about_line",
                "answers_line"):
        if key not in h:
            rep.add(where, f"missing '{key}'")
            return False
    if h.get("format") != FORMAT:
        rep.add(where, f"format must be {FORMAT}")
    st = h["stages"]
    if not all(k in st for k in ("by_unit", "order", "ahead", "minutes", "sell")) or len(st["by_unit"]) != UNITS:
        rep.add(where, f"stages needs by_unit ({UNITS} weeks), order, ahead, minutes and sell")
        return False
    for stage in st["order"]:
        if stage not in h["templates"] or stage not in h["continue_templates"] or stage not in st["minutes"] \
                or not st["sell"].get(stage):
            rep.add(where, f"stage {stage} needs a template, a continuation, its minutes and the page's line (sell)")
            return False
    for stage in st["by_unit"]:
        if stage not in st["order"]:
            rep.add(where, f"by_unit names the unknown stage {stage}")
            return False
    for kind in ("scenes", "scenes_more"):
        for key in [str(u) for u in range(1, UNITS + 1)] + ["minuto"]:
            scene = h[kind].get(key, "")
            if not scene or len(scene) > h["limits"]["scene"] or "Sam" not in scene:
                rep.add(where, f"{kind}.{key}: every week has a role-play with Sam, of at most {h['limits']['scene']} characters")
    # The way back to the page, by where it is open (js/logic.js returnWay): each one short, never a link.
    for k in ("named", "in_app", "icon", "android", "computer"):
        way = h["returns"].get(k, "")
        if not way or len(way.replace("{app}", "Instagram")) > h["limits"]["back"] or "http" in way or "{app}" in way and k != "named":
            rep.add(where, f"returns.{k}: how to come back, at most {h['limits']['back']} characters, never a link")
    # What every conversation promises (docs/chatgpt-class.md): nothing invented, no drill, no verdict, and the
    # learner, never the tutor, ends it, with material ready to go on.
    promises = ("De mí solo sabes lo que dice esta página", "me hagas repetir", "Nunca digas que está mal",
                "quiero terminar", "Yo decido cuándo terminamos", "¿Seguimos un ratito más?", "nunca por tu cuenta",
                "PARA SEGUIR", "Otra escena: {scene_more}")
    for kind, needed, cut in (("templates", ("{name}", "{class_label}", "{last}", "{week}", "{phrases}", "{review}",
                                             "{facts}", "{recap}", "{answers}", "{scene}", "{scene_more}", "{return}"), True),
                              ("continue_templates", ("{name}", "{phrases}", "{facts}", "{answers}", "{scene_more}",
                                                      "{return}"), False)):
        for name in h[kind]:
            try:
                text = "\n".join(template_lines(h, name, kind))
            except (KeyError, RecursionError):
                rep.add(where, f"{kind} {name} names a part that does not exist")
                return False
            for ph in needed:
                if ph not in text:
                    rep.add(where, f"{kind} {name} lacks {ph}")
            for marker in ("RESUMEN DE CLASE", "Frases bien:", "Frases por repasar:", "No alcanzamos:", "Comentario:",
                           "FIN DEL RESUMEN"):
                if marker not in text:
                    rep.add(where, f"{kind} {name} lacks the note line {marker!r} that the site parses")
            for promise in promises + (("hola profe",) if cut else ("Sigamos",)):
                if promise not in text:
                    rep.add(where, f"{kind} {name} lacks the promise {promise!r}")
            # After the talk the learner comes back to close the class (the owner, 5 Dec 2026): the line back is in
            # the plan, in the goodbye, and the last line on the screen, after the summary.
            back = "Ahora vuelve a Ya Entendí para cerrar tu clase: {return}."
            if back not in text.split("FIN DEL RESUMEN")[-1] or (cut and "vuelvo a Ya Entendí a cerrar mi clase" not in text):
                rep.add(where, f"{kind} {name} lacks the line back to the page after the summary ({back!r})")
            if cut and name not in h["cut_order"]:
                rep.add(where, f"template {name} has no cut order")
    sr = h["self_report"]
    if not all(k in sr for k in ("ask_how", "how", "ask_hard", "hard_none", "last_hard")) \
            or "{phrase}" not in sr.get("last_hard", ""):
        rep.add(where, "self_report needs ask_how, how, ask_hard, hard_none and last_hard with {phrase}")
        return False
    for i, test in enumerate(h.get("note_tests", [])):
        got = parse_note(test["text"], test.get("phrases", PHRASES), h["limits"].get("raw_note", 300))
        got.pop("raw")
        if got != test["expect"]:
            rep.add(f"{where}: note_tests[{i}]", f"parsed as {got}, expected {test['expect']}")
    # A checkpoint does not depend on the lesson: check its worst case once, in every stage.
    worst_last = {"title": "W" * 80, "ok": 5, "total": 5, "comment": "W" * 200}
    for stage in st["order"]:
        text, _ = build_handoff(h, stage, [WORST_PAIR] * h["limits"]["checkpoint_phrases"],
                                "W" * 30, "W" * 120, worst_last, (), "W" * 200, **WORST_EXTRA,
                                answers=["W" * MAX_PHRASE_CHARS + " → " + "W" * MAX_PHRASE_CHARS],
                                scene="W" * h["limits"]["scene"], scene_more="W" * h["limits"]["scene"],
                                back="W" * h["limits"]["back"])
        if len(text) > h["max_chars"]:
            rep.add(where, f"the checkpoint hand-off of stage {stage} is {len(text)} characters in the worst case, "
                           f"after every cut; the limit is {h['max_chars']}")
    return True


def worst_stages(h, unit):
    """The stages a class of this week can be sent in: the week's own, and the one for a door that is ahead."""
    return sorted({stage_for(h, unit, door) for door in [""] + list(h["stages"]["ahead"])})


WORST_PAIR = "W" * MAX_PHRASE_CHARS + " = " + "W" * 70   # a phrase of another class with its meaning
WORST_EXTRA = dict(about="W" * 200, facts=["W" * 100] * 6)

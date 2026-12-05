"""The ChatGPT hand-off (build_handoff, a reference algorithm), the tutor's note (parse_note) and
content/handoff.json."""
import re
import unicodedata
from .limits import FORMAT, MAX_PHRASE_CHARS, PHRASES, SLOT_RE
from .spanish import strip_accents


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


def build_handoff(handoff, template, phrases, name, class_label, last=None, review=(), week="", about="", facts=(),
                  answers=()):
    """Reference builder for the ChatGPT text (section 6).

    phrases: today's sentences, filled in, each as "English = Spanish" (three or five; six for a checkpoint).
    last: None for a first class. With a pasted summary: {"title", "ok", "total", "comment"} (never sent as a count).
          With the two-tap report: {"title", "how": id from self_report.how, "hard": English phrase or None}.
          With neither: {"title"}.
    review: sentences of the last class, as "English = Spanish", most in need of review first.
    week: one Spanish line about the learner's week ("Tuve inglés 3 días. ...").
    about: what the learner wrote about themselves in the first run. facts: short Spanish lines the site knows
    (how to address them, who is "ella"); both go under the first line.
    answers: from unit 3, "question → reply" for the questions the learner asks today: the tutor may say those
    replies in English (handoff.json answers_line; the owner's answer of 3 Dec 2026).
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

    def render():
        if last is None:
            last_line = empty["last"]
        else:
            last_line = clip(last["title"], lim["last_title"]) + "."
            if not state["last_title_only"]:
                detail = ""
                if last.get("ok") is not None and last.get("total"):  # nothing reached: the title alone
                    last_line += " " + handoff["last_note"]["all" if last["ok"] >= last["total"] else "some"]
                    detail = last.get("comment") or ""
                elif last.get("how"):
                    last_line += " " + next(h["last"] for h in selfr["how"] if h["id"] == last["how"])
                    detail = selfr["last_hard"].format(phrase=last["hard"]) if last.get("hard") else ""
                if state["comment"] and detail:
                    last_line += " " + clip(detail, lim["last_comment"])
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
            "answers": handoff.get("answers_line", "{answers}").replace("{answers}", "; ".join(answers))
            if answers and state["answers"] else "",
        }
        text = re.sub(r"\{(\w+)\}", lambda m: parts.get(m.group(1), m.group(0)), "\n".join(handoff["templates"][template]))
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
    for key in ("url", "max_chars", "levels", "limits", "empty", "cut_order", "templates", "self_report", "recap",
                "last_note", "about_line"):
        if key not in h:
            rep.add(where, f"missing '{key}'")
            return False
    if h.get("format") != FORMAT:
        rep.add(where, f"format must be {FORMAT}")
    for needed in ("beginner", "checkpoint"):
        if needed not in h["templates"]:
            rep.add(where, f"missing template {needed}")
            return False
    for level, tpl in h["levels"].items():
        if tpl not in h["templates"]:
            rep.add(where, f"door {level} points at unknown template {tpl}")
    for name, lines in h["templates"].items():
        text = "\n".join(lines)
        for ph in ("{name}", "{class_label}", "{last}", "{week}", "{phrases}"):
            if ph not in text:
                rep.add(where, f"template {name} lacks {ph}")
        for ph in ("{facts}", "{recap}"):
            if ph not in text:
                rep.add(where, f"template {name} lacks {ph}")
        for marker in ("RESUMEN DE CLASE", "Frases bien:", "Frases por repasar:", "No alcanzamos:", "Comentario:",
                       "FIN DEL RESUMEN"):
            if marker not in text:
                rep.add(where, f"template {name} lacks the note line {marker!r} that the site parses")
        if name not in h["cut_order"]:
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
    # The checkpoint class does not depend on the lesson: check its worst case once.
    worst_last = {"title": "W" * 80, "ok": 5, "total": 5, "comment": "W" * 200}
    text, _ = build_handoff(h, "checkpoint", [WORST_PAIR] * h["limits"]["checkpoint_phrases"],
                            "W" * 30, "W" * 120, worst_last, (), "W" * 200, **WORST_EXTRA,
                            answers=["W" * MAX_PHRASE_CHARS + " → " + "W" * MAX_PHRASE_CHARS])
    if len(text) > h["max_chars"]:
        rep.add(where, f"the checkpoint hand-off is {len(text)} characters in the worst case, after every cut; "
                       f"the limit is {h['max_chars']}")
    return True


WORST_PAIR = "W" * MAX_PHRASE_CHARS + " = " + "W" * 70   # a phrase of another class with its meaning
WORST_EXTRA = dict(about="W" * 200, facts=["W" * 100] * 6)

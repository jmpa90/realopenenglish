"""Spanish: banned forms, limits, and both-genders forms (section 4.2)."""
import re
import unicodedata
from .limits import ES_BANNED


# ---------- Spanish ----------
def strip_accents(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


def check_es(rep, where, text, limit=None):
    if not isinstance(text, str) or not text.strip():
        rep.add(where, "missing Spanish text")
        return
    shown = re.sub(r"\[([^\[\]/]+/a)\]", r"\1", text)  # the marks of a "[cansado/a]" are not shown
    if limit and len(shown) > limit:
        rep.add(where, f"{len(shown)} characters, the limit is {limit}")
    low = text.lower()
    for bad in ES_BANNED:
        if bad == "espana" and ".options[" in where:
            continue  # a place the learner may choose ("I want to see the race in Spain") is their own answer
        hay = low if bad == "futbol" else strip_accents(low)
        if re.search(rf"(?<![a-zñáéíóú]){bad}(?![a-zñáéíóú])", hay):
            hint = "write fútbol with its accent" if bad == "futbol" else \
                "a tip for a Chilean learner never points at Spain: compare with Chilean Spanish, or describe the sound" \
                if bad == "espana" else "not natural in Chile, or the wrong register"
            rep.add(where, f"Spanish word '{bad}': {hint}")
    plain = re.sub(r"«[^«»]*»", "", text)  # a quoted English question has no opening mark
    if plain.count("?") != plain.count("¿") or plain.count("!") != plain.count("¡"):
        rep.add(where, "Spanish questions and exclamations need the opening mark (¿ ¡)")
    if text != text.strip() or "  " in text:
        rep.add(where, "stray spaces")


# Spanish written with both genders (section 4.2). The learner never reads a slash, so every such form says whom
# it is about: "[cansado/a]" in square brackets is the learner (the page writes it from their own answer);
# a bare "divertido/a" is the person or pet of a lesson with {pron} or {poss}, or the thing chosen in the slot the
# lesson names in 'agree', and only in slot options, phrases and dialogue questions. Anything else is refused.
LETTER = "a-zñáéíóú"
LEARNER_FORM_RE = re.compile(rf"\[[{LETTER}]+/a\]", re.IGNORECASE)
SLASH_RE = re.compile(rf"[{LETTER}]+(?:/(?:a|o|as|os|es)|\(as?\))(?![{LETTER}])"
                      rf"|(?<![{LETTER}])(?:el|la|un|una|los|las|él|ella)/(?:el|la|un|una|los|las|él|ella)(?![{LETTER}])"
                      rf"|[\[\]]", re.IGNORECASE)
SLASH_OK = {"y/o"}
RESOLVED_SLASH_RE = re.compile(rf"[{LETTER}]+/a", re.IGNORECASE)  # what the page's genderize() resolves


def slash_forms(obj, resolved=False, learner=True):
    """Every both-genders form the page would not resolve, in the texts of a JSON value.

    learner: "[x/a]" is let through. resolved: bare "x/a" is let through too (a person or 'agree' decides it)."""
    if isinstance(obj, dict):
        return [f for v in obj.values() for f in slash_forms(v, resolved, learner)]
    if isinstance(obj, list):
        return [f for v in obj for f in slash_forms(v, resolved, learner)]
    if not isinstance(obj, str):
        return []
    if learner:
        obj = LEARNER_FORM_RE.sub("", obj)
    return [m.group(0) for m in SLASH_RE.finditer(obj) if m.group(0).lower() not in SLASH_OK
            and not (resolved and RESOLVED_SLASH_RE.fullmatch(m.group(0)))]


def check_slash(rep, where, obj, resolved=False, learner=True):
    found = sorted(set(slash_forms(obj, resolved, learner)))
    if found:
        rep.add(where, f"Spanish with both genders ({', '.join(found)}) that the page cannot resolve. About the learner, "
                       f"write it in square brackets: \"[cansado/a]\". About someone else, the lesson needs "
                       f"{{pron}} or {{poss}} (or 'agree' for a thing) and the form goes in a slot option, a phrase or "
                       f"a question; otherwise reword it (\"un amigo o una amiga\")")

"""Spanish: banned forms, limits, and both-genders forms (section 4.2)."""
import re
import unicodedata
from .limits import ES_BANNED


# ---------- Spanish ----------
MARKUP_RE = re.compile(r"[<>&]")
# One emoji: pictographs, with their joiners and modifiers, nothing else (a topic's "emoji"). The same ranges as the
# page's isEmoji (js/logic.js), which skips a generated topic whose emoji is anything else.
EMOJI_RE = re.compile("(?:[\u00a9\u00ae\u203c\u2049\u2122\u2139\u2190-\u21ff\u2300-\u23ff\u24c2\u25a0-\u25ff"
                      "\u2600-\u27bf\u2900-\u297f\u2b00-\u2bff\u3030\u303d\u3297\u3299\u200d\ufe0e\ufe0f\u20e3]"
                      "|[\U0001f000-\U0001faff]|[\U000e0020-\U000e007f]){1,10}")
EMOJI_PART = re.compile("[\u200d\ufe0e\ufe0f\u20e3\U000e0020-\U000e007f]")


def is_emoji(text):
    """True for one emoji (up to ten code points with its joiners and modifiers), never text or markup."""
    return isinstance(text, str) and bool(EMOJI_RE.fullmatch(text)) and bool(EMOJI_PART.sub("", text))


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
    if MARKUP_RE.search(text):
        rep.add(where, "no <, > or &: Spanish text is shown as text, never as markup (a generated topic's text comes "
                       "from a model fed by a stranger's words)")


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

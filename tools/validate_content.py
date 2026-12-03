#!/usr/bin/env python3
"""Checks the lesson content against docs/content-spec.md. Standard library only.

  python3 tools/validate_content.py                 validate everything under content/
  python3 tools/validate_content.py --render        also print every lesson with its slots filled in (for reviewers)
  python3 tools/validate_content.py --prompt ID     print the ChatGPT hand-off for one lesson, with sample values
  python3 tools/validate_content.py --match "text"  show which catalogue topics a learner's text matches
  python3 tools/validate_content.py --write-index   write content/index.json (which lessons exist per topic)
  python3 tools/validate_content.py --catalogue-table   print the catalogue as a Markdown table

Exits 0 when the content is valid, 1 when it is not, with one readable line per problem.
The matcher (match_topics), the hand-off builder (build_handoff) and the note parser (parse_note) are the
reference implementations of the algorithms in the spec; the page must behave the same.
"""
import argparse
import json
import re
import sys
import unicodedata
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"

# ---------- Limits (docs/content-spec.md, section 4.3) ----------
FORMAT = 1
PHRASES = 5
CORE = 3  # p1 to p3 are a complete short lesson; p4 and p5 extend it
MAX_WORDS_IN_PHRASE = {1: 7, 2: 8, 3: 9}
MIN_WORDS_IN_PHRASE = 2
MAX_PHRASE_CHARS = 48
NEW_WORDS = {1: (6, 9), 2: (4, 8), 3: (4, 8)}
SLOTS = (2, 4)
OPTIONS = (2, 8)
OPTION_WORDS = 3
OPTION_EN_CHARS = 24
OPTION_ES_CHARS = 32
NAME_SLOT_MAX = 24
NAME_SLOT_WORDS = 2
EXERCISES = (5, 6)
DIALOGUE = 3
QUESTION_WORDS = 7
REVIEW = (2, 3)
TEXT_LIMITS = {"title_es": 40, "goal_es": 160, "ask_es": 60, "placeholder_es": 40, "note_es": 90,
               "tip.title_es": 50, "tip.text_es": 320, "sound.title_es": 50, "sound.text_es": 320,
               "word.es": 40, "phrase.es": 70}
LEVELS = {"a0"}
RESERVED_SLOTS = {"name"}  # filled from the profile, never declared

# Grammar by lesson number (section 4.4).
OPENERS = {
    1: {"i", "i'm", "my"},
    2: {"i", "i'm", "my", "it", "it's", "the"},
    3: {"i", "i'm", "my", "it", "it's", "the", "do", "what", "what's", "where", "when", "who", "who's", "how",
        "and", "can"},
}
QUESTION_OPENERS = {"do", "what", "what's", "where", "when", "who", "who's", "how", "is", "are", "can"}
BANNED_ALWAYS = {"doesn't", "didn't", "could", "would", "should", "will", "won't", "did", "was", "were", "had",
                 "has", "does", "went", "he", "she", "they", "his", "her", "their", "wasn't", "weren't", "gonna",
                 "wanna", "he's", "she's", "they're", "we're", "i'll", "i'd", "i've"}
BANNED = {
    1: BANNED_ALWAYS | {"don't", "not", "isn't", "aren't", "never", "can", "can't", "cannot", "but", "because"},
    2: BANNED_ALWAYS | {"can", "can't", "cannot", "because"},
    3: BANNED_ALWAYS,
}
QUESTIONS_ALLOWED_IN_PHRASES = {3}
ED_OK = {"tired", "excited", "interested", "retired", "married", "bored", "relaxed", "worried", "scared", "red",
         "bed", "need", "feed", "speed", "hundred", "seed", "weed", "indeed", "closed", "fried", "used"}

TIPS = {
    "subject-i": {1}, "adjective-first": {1}, "i-like": {1}, "a-with-jobs": {1}, "im": {1},
    "dont": {2}, "its": {2}, "frequency": {2}, "and-but": {2}, "plural-s": {2},
    "want-to": {3}, "can": {3}, "questions-do": {3}, "and-you": {3},
}
SOUNDS = {"h", "th-d", "th-z", "v", "sh", "j", "r", "w", "er", "long-i", "s-start", "final", "a-ei", "silent-e",
          "o-a"}
EXERCISE_TYPES = {"choose_meaning", "choose_phrase", "order_words", "fill_gap"}

# Spanish that would not read naturally in Chile (peninsular forms, formal usted).
ES_BANNED = ["vosotros", "vosotras", "vuestro", "vuestra", "vuestros", "vuestras", "ordenador", "coche", "movil",
             "zumo", "patata", "aparcar", "vale", "habeis", "teneis", "sois", "podeis", "quereis", "usted",
             "futbol"]  # "futbol" catches the missing accent: accents are kept when checking this list

TOP = {"format", "id", "topic", "lesson", "level", "title_es", "goal_es", "slots", "phrases", "words", "tip",
       "sound", "exercises", "dialogue", "review"}
REQUIRED = TOP - {"review"}

SLOT_RE = re.compile(r"\{([a-z]+)\}")
SLOT_TOKEN_RE = re.compile(r"^\{([a-z]+)\}[.,?]?$")
EN_CHARS_RE = re.compile(r"^[A-Za-z0-9' .,?{}-]+$")
VOWELS = "aeiouü"


class Report:
    def __init__(self):
        self.errors = []

    def add(self, where, msg):
        self.errors.append(f"{where}: {msg}")


# ---------- Respelling ("say") ----------
def say_token_problem(tok):
    """Returns None when a respelling token follows the rules of section 3, else what is wrong."""
    if not re.fullmatch(r"[A-Za-zÜü]+(-[A-Za-zÜü]+)*", tok):
        return "only letters and hyphens are allowed (no accents, digits or punctuation)"
    syls = tok.split("-")
    upper = [s for s in syls if s.isupper()]
    if any(not (s.isupper() or s.islower()) for s in syls):
        return "each syllable is all lower case or all capitals"
    if len(syls) == 1 and upper:
        return "a one-syllable word is written in lower case"
    if len(syls) > 1 and len(upper) != 1:
        return "a word with several syllables has exactly one stressed syllable in capitals"
    for s in (x.lower() for x in syls):
        if not any(v in s for v in VOWELS):
            return f"syllable '{s}' has no vowel"
        if re.search(r"[qwxñ]", s):
            return f"'{s}': q, w, x and ñ are not used"
        if re.search(r"c(?!h)", s):
            return f"'{s}': use k for the k sound (c only appears in ch)"
        if re.search(r"(?<![cs])h", s):
            return f"'{s}': h only appears in ch and sh (the English h is written j)"
        if "ll" in s or "rr" in s:
            return f"'{s}': ll and rr are not used"
        if re.search(r"g[ei]", s):
            return f"'{s}': write gue/gui for a hard g before e or i"
        if re.search(r"ü", s) and not re.search(r"gü[ei]", s):
            return f"'{s}': ü only appears in güe/güi"
        if re.search(r"y(?![aeiou])", s):
            return f"'{s}': y is a consonant here and must be followed by a vowel (final /dʒ/ is ch, final /i/ is i)"
        if re.search(r"j(?![aeiou])", s):
            return f"'{s}': j (English h) must be followed by a vowel"
        if re.search(r"aa|ee|oo", s):
            return f"'{s}': vowels are not doubled (only ii marks a long sound)"
        if re.search(r"(?<!^)uu", s):
            return f"'{s}': uu only appears at the start of a syllable (w + u)"
    return None


def en_tokens(text):
    """Splits an English sentence into ('slot', id) and ('word', text) tokens, without punctuation."""
    out = []
    for raw in text.split():
        m = SLOT_TOKEN_RE.match(raw)
        if m:
            out.append(("slot", m.group(1)))
        else:
            w = raw.strip(".,?")
            if w:
                out.append(("word", w))
    return out


def say_tokens(text):
    out = []
    for raw in text.split():
        m = re.fullmatch(r"\{([a-z]+)\}", raw)
        out.append(("slot", m.group(1)) if m else ("word", raw))
    return out


def check_say(rep, where, en, say, lexicon, seen):
    """Word-by-word alignment of an English text and its respelling, plus the lexicon."""
    et, st = en_tokens(en), say_tokens(say)
    if len(et) != len(st):
        rep.add(where, f"'say' has {len(st)} words and 'en' has {len(et)}; they must match word for word "
                       f"(en: {en!r}, say: {say!r})")
        return
    for (ek, ev), (sk, sv) in zip(et, st):
        if ek == "slot" or sk == "slot":
            if (ek, ev) != (sk, sv):
                rep.add(where, f"slot placeholders are not in the same position in 'en' and 'say' ({en!r} / {say!r})")
            continue
        problem = say_token_problem(sv)
        if problem:
            rep.add(where, f"respelling '{sv}' (for '{ev}'): {problem}")
            continue
        key = ev.lower()
        fixed = lexicon.get(key)
        if fixed is not None:
            allowed = fixed if isinstance(fixed, list) else [fixed]
            if sv not in allowed:
                rep.add(where, f"'{ev}' must be respelled {' or '.join(allowed)} (content/say-lexicon.json), "
                               f"found '{sv}'")
        else:
            seen.setdefault(key, {}).setdefault(sv, where)


# ---------- Spanish ----------
def strip_accents(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


def check_es(rep, where, text, limit=None):
    if not isinstance(text, str) or not text.strip():
        rep.add(where, "missing Spanish text")
        return
    if limit and len(text) > limit:
        rep.add(where, f"{len(text)} characters, the limit is {limit}")
    low = text.lower()
    for bad in ES_BANNED:
        hay = low if bad == "futbol" else strip_accents(low)
        if re.search(rf"(?<![a-zñáéíóú]){bad}(?![a-zñáéíóú])", hay):
            hint = "write fútbol with its accent" if bad == "futbol" else "not natural in Chile, or the wrong register"
            rep.add(where, f"Spanish word '{bad}': {hint}")
    if text.count("?") != text.count("¿") or text.count("!") != text.count("¡"):
        rep.add(where, "Spanish questions and exclamations need the opening mark (¿ ¡)")
    if text != text.strip() or "  " in text:
        rep.add(where, "stray spaces")


# ---------- Catalogue ----------
def norm_text(text):
    t = strip_accents(text.lower())
    return " " + re.sub(r"[^a-z0-9]+", " ", t).strip() + " "


def match_topics(text, catalogue):
    """Reference matcher. Returns topic ids, best first: more keywords matched, then earlier in the text."""
    t = norm_text(text)
    found = []
    for topic in catalogue["topics"]:
        hits, first = 0, len(t)
        for kw in topic["keywords"]:
            needle = " " + kw[:-1] if kw.endswith("*") else " " + kw + " "
            pos = t.find(needle)
            if pos >= 0:
                hits += 1
                first = min(first, pos)
        if hits:
            found.append((-hits, first, topic["id"]))
    return [tid for _, _, tid in sorted(found)]


def check_catalogue(rep, cat):
    where = "content/catalogue.json"
    topics = cat.get("topics")
    if cat.get("format") != FORMAT or not isinstance(topics, list):
        rep.add(where, "needs format 1 and a list of topics")
        return set()
    ids, owner = set(), {}
    for i, t in enumerate(topics):
        w = f"{where}: topics[{i}]"
        extra = set(t) - {"id", "kind", "name_es", "emoji", "keywords", "fallback"}
        if extra:
            rep.add(w, f"unknown fields {sorted(extra)}")
        tid = t.get("id", "")
        if not re.fullmatch(r"[a-z][a-z0-9]*(-[a-z0-9]+)*", tid):
            rep.add(w, f"id {tid!r} must be lower-case words joined by hyphens")
        if tid in ids:
            rep.add(w, f"duplicate id {tid}")
        ids.add(tid)
        if t.get("kind") not in {"hobby", "job", "life"}:
            rep.add(w, "kind must be hobby, job or life")
        check_es(rep, f"{w}.name_es", t.get("name_es"), 40)
        if not t.get("emoji"):
            rep.add(w, "missing emoji")
        kws = t.get("keywords") or []
        if len(kws) < 8:
            rep.add(w, f"{tid}: at least 8 keywords")
        for kw in kws:
            if not re.fullmatch(r"[a-z0-9]+( [a-z0-9]+)*\*?", kw):
                rep.add(w, f"keyword {kw!r}: lower case, no accents or punctuation, optional * at the end")
            if kw in owner:
                rep.add(w, f"keyword {kw!r} is already in topic {owner[kw]}")
            owner[kw] = tid
            if len(kw.rstrip("*")) < 2:
                rep.add(w, f"keyword {kw!r} is too short")
    if sum(1 for t in topics if t.get("fallback")) != 1:
        rep.add(where, "exactly one topic must have fallback: true")
    for i, test in enumerate(cat.get("tests", [])):
        got = match_topics(test["text"], cat)
        if set(got) != set(test["expect"]):
            rep.add(f"{where}: tests[{i}]", f"{test['text']!r} matched {got}, expected {test['expect']}")
    return ids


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


def build_handoff(handoff, template, lesson, values, name, class_label, last=None, review=(), about=""):
    """Reference builder for the ChatGPT text.

    last: None for a first class, else {"title": str, "ok": int or None, "total": int, "comment": str}.
    review: English sentences from the last class, already filled in, most in need of review first.
    Applies the cut order from handoff.json until the text fits max_chars. Returns (text, cuts applied).
    """
    lim, empty = handoff["limits"], handoff["empty"]
    name = clip(name, lim["name"])
    review = list(review)[: lim["review_phrases"]]
    state = {"comment": True, "review": len(review), "about": True, "last_title_only": False}

    def render():
        if last is None:
            last_line = empty["last"]
        else:
            last_line = clip(last["title"], lim["last_title"]) + "."
            if not state["last_title_only"]:
                if last.get("ok") is not None:
                    last_line += f" Nota: {last['ok']} de {last['total']} frases bien."
                if state["comment"] and last.get("comment"):
                    last_line += " " + clip(last["comment"], lim["last_comment"])
        rv = review[: state["review"]]
        parts = {
            "name": name,
            "class_label": clip(class_label, lim["class_label"]),
            "last": last_line,
            "review": "\n".join(f"R{i + 1}. {s}" for i, s in enumerate(rv)) or empty["review"],
            "phrases": "\n".join(f"{i + 1}. {sentence(p['en'], values)}" for i, p in enumerate(lesson["phrases"])),
            "questions": "\n".join(f"{'ABC'[i]}. {sentence(q['en'], values)}"
                                   for i, q in enumerate(lesson["dialogue"])) or empty["questions"],
            "about": clip(about, lim["about"]) if state["about"] and about else "-",
        }
        return re.sub(r"\{(\w+)\}", lambda m: parts.get(m.group(1), m.group(0)), "\n".join(handoff["templates"][template]))

    cuts = []
    text = render()
    for cut in handoff["cut_order"][template]:
        if len(text) <= handoff["max_chars"]:
            break
        if cut == "last_comment":
            state["comment"] = False
        elif cut == "review_to_1":
            state["review"] = min(state["review"], 1)
        elif cut == "review_to_0":
            state["review"] = 0
        elif cut == "about":
            state["about"] = False
        elif cut == "last_to_title":
            state["last_title_only"] = True
        cuts.append(cut)
        text = render()
    return text, cuts


NUMBER_WORDS = {"uno": 1, "una": 1, "dos": 2, "tres": 3, "cuatro": 4, "cinco": 5}
NOTE_LABELS = [("ok", "frases bien"), ("review", "frases por repasar"), ("comprehension", "comprension"),
               ("words", "palabras por repasar"), ("comment", "comentario"), ("end", "fin de nota")]


def parse_note(pasted, phrases=PHRASES):
    """Reference parser for the note the learner pastes back (section 6.3). Never raises.

    Returns {"parsed": bool, "ok": [...], "review": [...], "comprehension": str or None, "words": [...],
    "comment": str, "raw": str}. It reads the last note in the text, with or without line breaks, and
    tolerates Markdown, text around the note and numbers written as words. The unfilled template that travels
    in the hand-off gives parsed: False.
    """
    raw = unicodedata.normalize("NFC", pasted).strip()[-3000:]
    out = {"parsed": False, "ok": [], "review": [], "comprehension": None, "words": [], "comment": "", "raw": raw}
    text = re.sub(r"[*_`#>]", " ", raw)                       # Markdown marks become spaces: same length
    flat = "".join(strip_accents(c) or " " for c in text.lower())
    start = flat.rfind("nota de clase")
    if start < 0:
        return out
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
        if key in ("ok", "review"):
            out[key] = numbers(value)
        elif key == "comprehension":
            named = [w for w in ("buena", "regular", "baja") if re.search(rf"\b{w}\b", value)]
            out[key] = named[0] if len(named) == 1 else None
        elif key == "words" and "(" not in original:
            words = [w.strip(" .-\"'«»") for w in re.split(r"[,;]| y ", original)]
            out[key] = [w for w in words if w and strip_accents(w.lower()) not in ("ninguna", "nada", "no")][:8]
        elif key == "comment" and not original.startswith("("):
            out[key] = original.strip(" -")[:200]
    out["review"] = [n for n in out["review"] if n not in out["ok"]]
    out["parsed"] = bool(out["ok"] or out["review"] or out["comprehension"])
    return out


def check_handoff(rep, h):
    where = "content/handoff.json"
    for key in ("url", "max_chars", "levels", "limits", "empty", "cut_order", "templates"):
        if key not in h:
            rep.add(where, f"missing '{key}'")
            return False
    for level, tpl in h["levels"].items():
        if tpl not in h["templates"]:
            rep.add(where, f"level {level} points at unknown template {tpl}")
    for name, lines in h["templates"].items():
        text = "\n".join(lines)
        for ph in ("{name}", "{class_label}", "{last}", "{review}"):
            if ph not in text:
                rep.add(where, f"template {name} lacks {ph}")
        if "{phrases}" not in text and "{questions}" not in text:
            rep.add(where, f"template {name} carries neither {{phrases}} nor {{questions}}")
        for marker in ("NOTA DE CLASE", "Frases bien:", "Frases por repasar:", "Comprensión:",
                       "Palabras por repasar:", "Comentario:", "FIN DE NOTA"):
            if marker not in text:
                rep.add(where, f"template {name} lacks the note line {marker!r} that the site parses")
        if name not in h["cut_order"]:
            rep.add(where, f"template {name} has no cut order")
    for i, test in enumerate(h.get("note_tests", [])):
        got = parse_note(test["text"])
        got.pop("raw")
        if got != test["expect"]:
            rep.add(f"{where}: note_tests[{i}]", f"parsed as {got}, expected {test['expect']}")
    return True


def worst_values(lesson):
    """The longest value for every slot: the case the length limits must survive."""
    vals = {"name": "W" * 30}
    for s in lesson.get("slots", []):
        if s.get("type") == "name":
            vals[s["id"]] = "W" * min(int(s.get("max", NAME_SLOT_MAX)), NAME_SLOT_MAX)
        else:
            opts = [o.get("en", "") for o in s.get("options", [])]
            longest = max(opts, key=len, default="")
            vals[s["id"]] = max(longest, "W" * NAME_SLOT_MAX, key=len) if s.get("other") else longest
    return vals


def sample_values(lesson, es=False, say=False):
    vals = {"name": "Camila"}
    for s in lesson.get("slots", []):
        if s.get("type") == "name":
            vals[s["id"]] = "Santiago" if "ciudad" in s.get("ask_es", "").lower() else "Alex Soto"
        elif s.get("options"):
            o = s["options"][0]
            vals[s["id"]] = o["say"] if say else o["es"] if es else o["en"]
    return vals


def check_handoff_length(rep, where, lesson, handoff):
    worst = worst_values(lesson)
    review = ["W" * MAX_PHRASE_CHARS] * handoff["limits"]["review_phrases"]
    last = {"title": "W" * 80, "ok": 5, "total": 5, "comment": "W" * 200}
    for template in handoff["templates"]:
        text, _ = build_handoff(handoff, template, lesson, worst, "W" * 30, "W" * 120, last, review, "W" * 300)
        if len(text) > handoff["max_chars"]:
            rep.add(where, f"the {template} hand-off is {len(text)} characters in the worst case, after every cut; "
                           f"the limit is {handoff['max_chars']}. Shorten the phrases or the slot options")


# ---------- Lessons ----------
def lower_tokens(text):
    return [v.lower() for k, v in en_tokens(text) if k == "word"]


def proper_noun_positions(text):
    """Indexes of word tokens that are capitalised although they do not open the sentence."""
    out, first = set(), True
    for i, (k, v) in enumerate(en_tokens(text)):
        if k == "word" and not first and v[:1].isupper() and v.lower() not in ("i", "i'm"):
            out.add(i)
        first = False
    return out


def check_en_text(rep, where, text, lesson_no, question):
    if not isinstance(text, str) or not text:
        rep.add(where, "missing English text")
        return
    if not EN_CHARS_RE.match(text):
        rep.add(where, f"{text!r}: only letters, digits, straight apostrophes, hyphens, . , ? and slots are allowed")
    if text != text.strip() or "  " in text:
        rep.add(where, "stray spaces")
    end = "?" if question else "."
    if not text.endswith(end):
        rep.add(where, f"{text!r} must end with '{end}'")
    for tok in lower_tokens(text):
        if tok in BANNED[lesson_no]:
            rep.add(where, f"'{tok}' is not allowed in lesson {lesson_no} (grammar scope, section 4.4)")
        if tok.endswith("ed") and len(tok) > 3 and tok not in ED_OK:
            rep.add(where, f"'{tok}' looks like a past tense; lessons 1 to 3 use the present only "
                           f"(if it is an adjective, add it to ED_OK in tools/validate_content.py)")


def check_lesson(rep, path, lesson, topic_ids, lexicon, seen):
    where = str(path.relative_to(ROOT))
    if not isinstance(lesson, dict):
        rep.add(where, "the file must hold one JSON object")
        return False
    extra, missing = set(lesson) - TOP, REQUIRED - set(lesson)
    if extra:
        rep.add(where, f"unknown fields {sorted(extra)}")
    if missing:
        rep.add(where, f"missing fields {sorted(missing)}")
        return False
    n = lesson["lesson"]
    if lesson["format"] != FORMAT:
        rep.add(where, f"format must be {FORMAT}")
    if n not in (1, 2, 3):
        rep.add(where, "lesson must be 1, 2 or 3")
        return False
    if lesson["topic"] not in topic_ids:
        rep.add(where, f"topic {lesson['topic']!r} is not in content/catalogue.json")
    if lesson["id"] != f"{lesson['topic']}-{n}" or path.stem != lesson["id"]:
        rep.add(where, f"id must be '<topic>-<lesson>' and equal the file name (id {lesson['id']!r})")
    if lesson["level"] not in LEVELS:
        rep.add(where, f"level must be one of {sorted(LEVELS)}")
    check_es(rep, f"{where}: title_es", lesson["title_es"], TEXT_LIMITS["title_es"])
    check_es(rep, f"{where}: goal_es", lesson["goal_es"], TEXT_LIMITS["goal_es"])

    # Slots
    slots = {}
    if not isinstance(lesson["slots"], list) or not SLOTS[0] <= len(lesson["slots"]) <= SLOTS[1]:
        rep.add(where, f"slots: between {SLOTS[0]} and {SLOTS[1]} are needed")
    for i, s in enumerate(lesson["slots"] or []):
        w = f"{where}: slots[{i}]"
        sid = s.get("id", "")
        if not re.fullmatch(r"[a-z]{2,12}", sid) or sid in RESERVED_SLOTS:
            rep.add(w, f"id {sid!r}: 2 to 12 lower-case letters, and not a reserved name {sorted(RESERVED_SLOTS)}")
        if sid in slots:
            rep.add(w, f"duplicate slot {sid}")
        slots[sid] = s
        check_es(rep, f"{w}.ask_es", s.get("ask_es"), TEXT_LIMITS["ask_es"])
        if s.get("type") == "name":
            extra = set(s) - {"id", "type", "ask_es", "placeholder_es", "max"}
            check_es(rep, f"{w}.placeholder_es", s.get("placeholder_es"), TEXT_LIMITS["placeholder_es"])
            if not 2 <= int(s.get("max", NAME_SLOT_MAX)) <= NAME_SLOT_MAX:
                rep.add(w, f"max must be between 2 and {NAME_SLOT_MAX}")
        elif s.get("type") == "choice":
            extra = set(s) - {"id", "type", "ask_es", "options", "other"}
            opts = s.get("options") or []
            if not OPTIONS[0] <= len(opts) <= OPTIONS[1]:
                rep.add(w, f"between {OPTIONS[0]} and {OPTIONS[1]} options are needed")
            if len({o.get("en") for o in opts}) != len(opts):
                rep.add(w, "two options have the same English text")
            for j, o in enumerate(opts):
                ow = f"{w}.options[{j}]"
                if set(o) != {"en", "es", "say"}:
                    rep.add(ow, "an option has exactly en, es and say")
                    continue
                if not re.fullmatch(r"[A-Za-z0-9' -]+", o["en"]):
                    rep.add(ow, f"{o['en']!r}: no punctuation or slots inside an option")
                words = o["en"].split()
                if len(words) > OPTION_WORDS or len(o["en"]) > OPTION_EN_CHARS:
                    rep.add(ow, f"{o['en']!r}: at most {OPTION_WORDS} words and {OPTION_EN_CHARS} characters")
                for tok in (x.lower() for x in words):
                    if tok in BANNED[n]:
                        rep.add(ow, f"'{tok}' is not allowed in lesson {n}")
                check_es(rep, f"{ow}.es", o["es"], OPTION_ES_CHARS)
                check_say(rep, ow, o["en"], o["say"], lexicon, seen)
                if s.get("other") and o["en"] != o["es"]:
                    rep.add(ow, "'other: true' is only for lists of proper names, where en and es are identical")
        else:
            extra = set()
            rep.add(w, "type must be 'choice' or 'name'")
        if extra:
            rep.add(w, f"unknown fields {sorted(extra)}")

    if sum(1 for s in slots.values() if s.get("type") == "name") > 1:
        rep.add(where, "at most one 'name' slot per lesson: it is the only place where the learner has to type")

    def slot_words(sid):
        s = slots.get(sid)
        if sid in RESERVED_SLOTS:
            return 1
        if not s:
            return 0
        longest = max((len(o.get("en", "").split()) for o in s.get("options", [])), default=0)
        return max(longest, NAME_SLOT_WORDS) if s.get("type") == "name" or s.get("other") else longest

    def check_slot_use(w, item):
        used = [SLOT_RE.findall(item.get(f, "")) for f in ("en", "es", "say")]
        if not (sorted(used[0]) == sorted(used[1]) == sorted(used[2])):
            rep.add(w, "en, es and say must carry the same slots")
        for sid in used[0]:
            if sid not in slots and sid not in RESERVED_SLOTS:
                rep.add(w, f"slot {{{sid}}} is not declared")
        return used[0]

    # Phrases
    phrases, used_slots, personalised = {}, set(), 0
    worst = worst_values(lesson)
    if not isinstance(lesson["phrases"], list) or len(lesson["phrases"]) != PHRASES:
        rep.add(where, f"phrases: exactly {PHRASES} are needed")
    for i, p in enumerate(lesson["phrases"] or []):
        w = f"{where}: phrases[{i}]"
        if set(p) != {"id", "en", "es", "say"}:
            rep.add(w, "a phrase has exactly id, en, es and say")
            continue
        if p["id"] != f"p{i + 1}":
            rep.add(w, f"id must be p{i + 1}")
        phrases[p["id"]] = p
        is_question = p["en"].endswith("?")
        if is_question and n not in QUESTIONS_ALLOWED_IN_PHRASES:
            rep.add(w, f"lesson {n} phrases are statements; the learner asks questions from lesson 3")
        check_en_text(rep, w, p["en"], n, is_question)
        check_es(rep, f"{w}.es", p["es"], TEXT_LIMITS["phrase.es"])
        check_say(rep, w, p["en"], p["say"], lexicon, seen)
        here = check_slot_use(w, p)
        used_slots.update(here)
        if len(here) > 1:
            rep.add(w, "at most one slot per phrase")
        personalised += bool(here)
        toks = en_tokens(p["en"])
        if toks:
            first = toks[0][1].lower() if toks[0][0] == "word" else None
            if first not in OPENERS[n]:
                rep.add(w, f"{p['en']!r}: a lesson {n} phrase starts with one of {sorted(OPENERS[n])}")
            words = [v.lower() for k, v in toks if k == "word"]
            if first == "my" and not ({"is", "are"} & set(words) if n > 1 else "is" in words):
                rep.add(w, "after 'My ...' the only verb allowed is 'is'" + (" or 'are'" if n > 1 else "")
                        + " (no third-person verbs such as 'likes')")
            count = sum(1 if k == "word" else slot_words(v) for k, v in toks)
            if not MIN_WORDS_IN_PHRASE <= count <= MAX_WORDS_IN_PHRASE[n]:
                rep.add(w, f"{count} words with its longest slot option; lesson {n} allows "
                           f"{MIN_WORDS_IN_PHRASE} to {MAX_WORDS_IN_PHRASE[n]}")
            if len(fill(p["en"], worst)) > MAX_PHRASE_CHARS:
                rep.add(w, f"longer than {MAX_PHRASE_CHARS} characters with its longest slot option")
    texts = [p["en"] for p in phrases.values()]
    asked = sum(t.endswith("?") for t in texts)
    has = lambda *words: any(set(words) & set(lower_tokens(t)) for t in texts)
    if n == 2 and not has("don't", "not", "never"):
        rep.add(where, "lesson 2 teaches saying what I do not do: at least one phrase with don't, not or never")
    if n == 2 and not has("it's", "it"):
        rep.add(where, "lesson 2 teaches opinions: at least one phrase with It's + adjective")
    if n == 3 and asked != 2:
        rep.add(where, f"lesson 3 has exactly 2 questions the learner asks among its 5 phrases (found {asked})")
    if n == 3 and not has("want", "can", "can't"):
        rep.add(where, "lesson 3 teaches 'I want to' and 'I can': at least one phrase with want, can or can't")
    if any(t.endswith("?") for t in texts[:CORE]):
        rep.add(where, f"the first {CORE} phrases are the core of the lesson and must be statements")
    for sid in slots:
        if sid not in used_slots:
            rep.add(where, f"slot {{{sid}}} is declared but no phrase uses it")
    if personalised < 2:
        rep.add(where, "at least 2 of the 5 phrases must carry a slot (the lesson has to be about the learner)")

    # Words
    literal = [lower_tokens(p["en"]) for p in phrases.values()]
    lo, hi = NEW_WORDS[n]
    taught = set()
    if not isinstance(lesson["words"], list) or not lo <= len(lesson["words"]) <= hi:
        rep.add(where, f"words: lesson {n} teaches between {lo} and {hi} new words or chunks")
    for i, wd in enumerate(lesson["words"] or []):
        w = f"{where}: words[{i}]"
        if not {"en", "es", "say"} <= set(wd) or set(wd) - {"en", "es", "say", "note_es"}:
            rep.add(w, "a word has en, es, say and optionally note_es")
            continue
        toks = [t.lower() for t in wd["en"].split()]
        if not 1 <= len(toks) <= 3 or SLOT_RE.search(wd["en"]):
            rep.add(w, f"{wd['en']!r}: one to three words, no slots")
        if not any(seq[k:k + len(toks)] == toks for seq in literal for k in range(len(seq))):
            rep.add(w, f"{wd['en']!r} does not appear in any phrase of this lesson")
        taught.update(toks)
        check_es(rep, f"{w}.es", wd["es"], TEXT_LIMITS["word.es"])
        if "note_es" in wd:
            check_es(rep, f"{w}.note_es", wd["note_es"], TEXT_LIMITS["note_es"])
        check_say(rep, w, wd["en"], wd["say"], lexicon, seen)
    lesson["_taught"] = taught

    # Tip and sound
    tip = lesson["tip"]
    w = f"{where}: tip"
    if not isinstance(tip, dict) or set(tip) != {"id", "title_es", "text_es", "phrases"}:
        rep.add(w, "a tip has exactly id, title_es, text_es and phrases")
    else:
        if n not in TIPS.get(tip["id"], set()):
            rep.add(w, f"tip id {tip['id']!r} is not in the list for lesson {n}: "
                       f"{sorted(k for k, v in TIPS.items() if n in v)}")
        check_es(rep, f"{w}.title_es", tip["title_es"], TEXT_LIMITS["tip.title_es"])
        check_es(rep, f"{w}.text_es", tip["text_es"], TEXT_LIMITS["tip.text_es"])
        if not 1 <= len(tip["phrases"]) <= 2 or any(p not in phrases for p in tip["phrases"]):
            rep.add(w, "phrases: one or two ids of phrases in this lesson")
    snd = lesson["sound"]
    w = f"{where}: sound"
    if not isinstance(snd, dict) or set(snd) != {"id", "title_es", "text_es", "words"}:
        rep.add(w, "a sound has exactly id, title_es, text_es and words")
    else:
        if snd["id"] not in SOUNDS:
            rep.add(w, f"sound id {snd['id']!r} is not in the list: {sorted(SOUNDS)}")
        check_es(rep, f"{w}.title_es", snd["title_es"], TEXT_LIMITS["sound.title_es"])
        check_es(rep, f"{w}.text_es", snd["text_es"], TEXT_LIMITS["sound.text_es"])
        in_lesson = {t for seq in literal for t in seq}
        in_lesson |= {t.lower() for s in slots.values() for o in s.get("options", []) for t in o.get("en", "").split()}
        if not isinstance(snd["words"], list) or not 1 <= len(snd["words"]) <= 3:
            rep.add(w, "words: one to three examples")
        for j, ex in enumerate(snd["words"] or []):
            if set(ex) != {"en", "say"}:
                rep.add(f"{w}.words[{j}]", "an example has exactly en and say")
                continue
            if ex["en"].lower() not in in_lesson:
                rep.add(f"{w}.words[{j}]", f"{ex['en']!r} is not a word of this lesson")
            check_say(rep, f"{w}.words[{j}]", ex["en"], ex["say"], lexicon, seen)

    # Exercises
    exs = lesson["exercises"]
    covered, per_phrase = set(), {}
    if not isinstance(exs, list) or not EXERCISES[0] <= len(exs) <= EXERCISES[1]:
        rep.add(where, f"exercises: between {EXERCISES[0]} and {EXERCISES[1]} are needed")
    for i, ex in enumerate(exs or []):
        w = f"{where}: exercises[{i}]"
        kind, pid = ex.get("type"), ex.get("phrase")
        if kind not in EXERCISE_TYPES:
            rep.add(w, f"type must be one of {sorted(EXERCISE_TYPES)}")
            continue
        if pid not in phrases:
            rep.add(w, f"phrase {pid!r} is not in this lesson")
            continue
        covered.add(pid)
        per_phrase[pid] = per_phrase.get(pid, 0) + 1
        if kind == "fill_gap":
            if set(ex) != {"type", "phrase", "gap", "options"}:
                rep.add(w, "fill_gap has exactly type, phrase, gap and options")
                continue
            words = lower_tokens(phrases[pid]["en"])
            opts = [o.lower() for o in ex["options"]]
            if ex["gap"].lower() not in words:
                rep.add(w, f"gap {ex['gap']!r} is not a fixed word of {phrases[pid]['en']!r}")
            if len(opts) != 3 or len(set(opts)) != 3 or ex["gap"].lower() not in opts:
                rep.add(w, "options: exactly three different words, one of them the gap")
            unknown = [o for o in opts if o not in {t for seq in literal for t in seq}]
            if unknown:
                rep.add(w, f"options {unknown} are not words of this lesson's phrases")
        elif set(ex) != {"type", "phrase"}:
            rep.add(w, f"{kind} has exactly type and phrase")
        if kind == "order_words" and len(en_tokens(phrases[pid]["en"])) < 3:
            rep.add(w, "order_words needs a phrase with at least three pieces")
    if exs and len({ex.get("type") for ex in exs}) < 3:
        rep.add(where, "exercises: use at least three different types")
    for pid, count in per_phrase.items():
        if count > 2:
            rep.add(where, f"exercises: phrase {pid} is used {count} times, the limit is 2")
    for pid in phrases:
        if pid not in covered:
            rep.add(where, f"exercises: phrase {pid} is never practised")

    # Dialogue
    dia = lesson["dialogue"]
    if not isinstance(dia, list) or len(dia) != DIALOGUE:
        rep.add(where, f"dialogue: exactly {DIALOGUE} questions are needed")
    answers = set()
    for i, q in enumerate(dia or []):
        w = f"{where}: dialogue[{i}]"
        if set(q) != {"id", "en", "es", "say", "answer", "keywords"}:
            rep.add(w, "a question has exactly id, en, es, say, answer and keywords")
            continue
        if q["id"] != f"q{i + 1}":
            rep.add(w, f"id must be q{i + 1}")
        check_en_text(rep, w, q["en"], n, True)
        check_es(rep, f"{w}.es", q["es"], TEXT_LIMITS["phrase.es"])
        check_say(rep, w, q["en"], q["say"], lexicon, seen)
        check_slot_use(w, q)
        toks = en_tokens(q["en"])
        if toks and (toks[0][0] != "word" or toks[0][1].lower() not in QUESTION_OPENERS):
            rep.add(w, f"a question starts with one of {sorted(QUESTION_OPENERS)}")
        if sum(1 if k == "word" else slot_words(v) for k, v in toks) > QUESTION_WORDS:
            rep.add(w, f"at most {QUESTION_WORDS} words")
        if q["answer"] not in phrases:
            rep.add(w, f"answer {q['answer']!r} is not a phrase of this lesson")
            continue
        if q["answer"] in answers:
            rep.add(w, f"two questions have the same answer {q['answer']}")
        answers.add(q["answer"])
        if i < 2 and q["answer"] not in [f"p{k + 1}" for k in range(CORE)]:
            rep.add(w, f"the first two questions are answered by core phrases (p1 to p{CORE}), "
                       f"so a learner who stops after the core still has a conversation")
        if phrases[q["answer"]]["en"].endswith("?"):
            rep.add(w, "the answer must be a statement, not a question")
        words = lower_tokens(phrases[q["answer"]]["en"])
        kws = q["keywords"]
        if not isinstance(kws, list) or not 1 <= len(kws) <= 3 or any(k not in words for k in kws):
            rep.add(w, f"keywords: one to three lower-case fixed words of the answer {phrases[q['answer']]['en']!r}")

    # Review
    review = lesson.get("review", [])
    if n == 1 and review:
        rep.add(where, "lesson 1 has no review")
    if n > 1 and not REVIEW[0] <= len(review) <= REVIEW[1]:
        rep.add(where, f"review: lessons 2 and 3 revisit {REVIEW[0]} to {REVIEW[1]} earlier phrases")
    return True


def check_topic(rep, topic, lessons, handoff):
    """Checks that need the other lessons of the same topic."""
    known, slot_defs, sounds = set(), {}, {}
    for n in sorted(lessons):
        lesson, where = lessons[n]
        if n > 1 and n - 1 not in lessons:
            rep.add(where, f"lesson {n} exists but lesson {n - 1} of {topic} does not")
        # Vocabulary: every fixed word of a phrase is taught here or earlier in the topic.
        taught = lesson.pop("_taught", set())
        for i, p in enumerate(lesson["phrases"]):
            proper = proper_noun_positions(p["en"])
            for j, (k, v) in enumerate(en_tokens(p["en"])):
                tok = v.lower()
                if k == "slot" or j in proper or tok == "i" or tok.isdigit():
                    continue
                if tok not in taught and tok not in known:
                    rep.add(f"{where}: phrases[{i}]", f"'{v}' is not in 'words' of this lesson or an earlier one "
                                                     f"of the topic: every word the learner says is taught")
        for i, wd in enumerate(lesson["words"]):
            if all(t.lower() in known for t in wd.get("en", "").split()):
                rep.add(f"{where}: words[{i}]", f"{wd['en']!r} was already taught in an earlier lesson of {topic}; "
                                                f"'words' lists new words only")
        known |= taught
        for s in lesson["slots"]:
            prev = slot_defs.get(s.get("id"))
            if prev is not None and prev != s:
                rep.add(where, f"slot {{{s.get('id')}}} differs from the same slot in an earlier lesson of {topic}; "
                               f"a slot keeps one definition so the learner's answer stays valid")
            slot_defs[s.get("id")] = s
        sid = isinstance(lesson["sound"], dict) and lesson["sound"].get("id")
        if sid in sounds:
            rep.add(where, f"sound '{sid}' was already the sound of lesson {sounds[sid]} of {topic}")
        sounds[sid] = n
        for i, r in enumerate(lesson.get("review", [])):
            w = f"{where}: review[{i}]"
            if set(r) != {"lesson", "phrase"}:
                rep.add(w, "a review entry has exactly lesson and phrase")
                continue
            src = next((les for m, (les, _) in lessons.items() if les["id"] == r["lesson"] and m < n), None)
            if src is None:
                rep.add(w, f"{r['lesson']!r} is not an earlier lesson of {topic}")
            elif r["phrase"] not in {p["id"] for p in src["phrases"]}:
                rep.add(w, f"{r['lesson']} has no phrase {r['phrase']!r}")
        if handoff:
            check_handoff_length(rep, where, lesson, handoff)


# ---------- Output helpers ----------
def render_lesson(lesson, handoff, topic_name=None):
    print(f"\n=== {lesson['id']}: {lesson['title_es']} ===")
    slots = {s["id"]: s for s in lesson["slots"]}
    combos = max((len(s.get("options", [])) for s in slots.values()), default=1)
    for p in lesson["phrases"]:
        sid = next(iter(SLOT_RE.findall(p["en"])), None)
        opts = slots.get(sid, {}).get("options") if sid else None
        rows = opts if opts else [None]
        for o in rows[:combos]:
            def one(field, key):
                vals = sample_values(lesson, es=key == "es", say=key == "say")
                if o:
                    vals[sid] = o[key]
                return sentence(p[field], vals) if field != "say" else fill(p[field], vals)
            print(f"  {p['id']}  {one('en', 'en')}\n      {one('es', 'es')}\n      {one('say', 'say')}")
    for q in lesson["dialogue"]:
        print(f"  {q['id']}  {q['en']}  ->  {q['answer']}\n      {q['es']}\n      {q['say']}")
    if handoff:
        show_prompt(lesson, handoff, quiet=True, topic_name=topic_name)


def show_prompt(lesson, handoff, quiet=False, topic_name=None):
    vals = sample_values(lesson)
    topic_name = topic_name or lesson["topic"]
    label = f"{topic_name}, clase {lesson['lesson']}: {lesson['title_es']}"
    cases = {
        "first class": dict(last=None, review=[]),
        "later class": dict(last={"title": "La clase anterior", "ok": 4, "total": 5,
                                  "comment": "Dijiste muy claro tu equipo favorito; practica la palabra driver."},
                            review=["I like Formula 1.", "My favorite team is Ferrari."]),
    }
    for case, extra in cases.items():
        text, cuts = build_handoff(handoff, "beginner", lesson, vals, vals["name"], label, **extra)
        url = handoff["url"] + urllib.parse.quote(text, safe="")
        print(f"  hand-off, {case}: {len(text)} characters, link {len(url)} bytes, cuts {cuts or 'none'}")
        if not quiet:
            print("-" * 72 + "\n" + text + "\n" + "-" * 72)


def catalogue_table(cat):
    print("| id | Kind | Spanish name | Keywords |\n|---|---|---|---|")
    for t in cat["topics"]:
        fb = " (fallback)" if t.get("fallback") else ""
        print(f"| `{t['id']}`{fb} | {t['kind']} | {t['emoji']} {t['name_es']} | {', '.join(t['keywords'])} |")


def load(rep, path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        rep.add(str(path.relative_to(ROOT)), "file not found")
    except json.JSONDecodeError as e:
        rep.add(str(path.relative_to(ROOT)), f"not valid JSON: {e}")
    return None


def main():
    ap = argparse.ArgumentParser(description="Validate the lesson content (docs/content-spec.md).")
    ap.add_argument("--render", action="store_true")
    ap.add_argument("--prompt", metavar="LESSON_ID")
    ap.add_argument("--match", metavar="TEXT")
    ap.add_argument("--write-index", action="store_true")
    ap.add_argument("--catalogue-table", action="store_true")
    args = ap.parse_args()

    rep = Report()
    cat = load(rep, CONTENT / "catalogue.json")
    handoff = load(rep, CONTENT / "handoff.json")
    lex_file = load(rep, CONTENT / "say-lexicon.json")
    topic_ids = check_catalogue(rep, cat) if cat else set()
    if handoff and not check_handoff(rep, handoff):
        handoff = None
    lexicon = (lex_file or {}).get("words", {})
    for word, value in lexicon.items():
        for form in value if isinstance(value, list) else [value]:
            problem = say_token_problem(form)
            if problem:
                rep.add("content/say-lexicon.json", f"'{word}' -> '{form}': {problem}")
        if word != word.lower():
            rep.add("content/say-lexicon.json", f"'{word}' must be lower case")

    if args.match is not None and cat:
        print(match_topics(args.match, cat) or "nothing matched: the site shows the topic picker")
        return 0
    if args.catalogue_table and cat:
        catalogue_table(cat)
        return 0

    seen, by_topic, valid = {}, {}, []
    files = sorted((CONTENT / "lessons").glob("*.json"))
    if not files:
        rep.add("content/lessons", "no lesson files found")
    for path in files:
        lesson = load(rep, path)
        if lesson is not None and check_lesson(rep, path, lesson, topic_ids, lexicon, seen):
            by_topic.setdefault(lesson["topic"], {})[lesson["lesson"]] = (lesson, str(path.relative_to(ROOT)))
            valid.append(lesson)
    for topic, lessons in sorted(by_topic.items()):
        check_topic(rep, topic, lessons, handoff)
    for word, forms in sorted(seen.items()):
        if len(forms) > 1:
            detail = "; ".join(f"'{f}' in {w}" for f, w in forms.items())
            rep.add("respelling", f"'{word}' is respelled in different ways: {detail}. Pick one for all lessons")

    if rep.errors:
        for e in rep.errors:
            print("ERROR " + e, file=sys.stderr)
        print(f"\n{len(rep.errors)} problem(s) in {len(files)} lesson file(s).", file=sys.stderr)
        return 1

    names = {t["id"]: t["name_es"] for t in cat["topics"]}
    if args.prompt:
        lesson = next((x for x in valid if x["id"] == args.prompt), None)
        if lesson is None:
            print(f"no lesson {args.prompt!r}", file=sys.stderr)
            return 1
        show_prompt(lesson, handoff, topic_name=names.get(lesson["topic"]))
    if args.render:
        for lesson in valid:
            render_lesson(lesson, handoff, names.get(lesson["topic"]))
    if args.write_index:
        index = {"format": FORMAT, "lessons": {t: sorted(ls) for t, ls in sorted(by_topic.items())}}
        (CONTENT / "index.json").write_text(json.dumps(index, indent=2) + "\n", encoding="utf-8")
        print("wrote content/index.json")
    topics = len(cat["topics"]) if cat else 0
    print(f"OK: {len(files)} lesson file(s), {topics} catalogue topics, {len(lexicon)} lexicon words.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""Checks the lesson content against docs/content-spec.md. Standard library only.

  python3 tools/validate_content.py                 validate everything under content/
  python3 tools/validate_content.py --complete [TOPIC ...]   also require topics to be whole (1-3 or 1-12):
                                                    the topics named, or every started topic if none is named
  python3 tools/validate_content.py --render [ID]   print lessons with their slots filled in (all, or ids starting with ID)
  python3 tools/validate_content.py --prompt ID     print the ChatGPT hand-off for one lesson, with sample values
  python3 tools/validate_content.py --match "text"  show which topics and interests a learner's text matches
  python3 tools/validate_content.py --write-index   write content/index.json (which lessons exist per topic)
  python3 tools/validate_content.py --catalogue-table   print the catalogue as a Markdown table

Exits 0 when the content is valid, 1 when it is not, with one readable line per problem.
While a topic is being written, things that depend on a lesson that does not exist yet are listed as PENDING
and do not fail; --complete turns them into errors.
The matchers (match_topics, match_interests), the hand-off builder (build_handoff) and the note parser
(parse_note) are the reference implementations of the algorithms in the spec; the page must behave the same.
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
FORMAT = 2
SESSIONS = 12  # units 1 and 2: the twelve sessions of the spine (docs/content-plan.md)
# Units 3 to 12 (docs/course-plan.md): four authored lessons each, sessions 13 to 52, two in the learner's interest
# (the topic strand) and two in their life (the life strand); the page builds the unit's review and checkpoint.
UNIT_FROM = 13
WRITTEN_UNTIL = 16  # the last session with a grammar row: unit 3. A later unit waits for its row (section 4.4)


def unit_of(n):
    return 1 if n <= 6 else 2 if n <= SESSIONS else 3 + (n - UNIT_FROM) // 4


def strand_of(n):
    """'topic' or 'life' for a session of unit 3 or later (topic, life, topic, life); None before."""
    return None if n < UNIT_FROM else "topic" if (n - UNIT_FROM) % 2 == 0 else "life"


def class_where(n):
    """How the learner and the tutor name a class: "clase 5" in units 1 and 2, "semana 3, clase 4" later (the unit's
    classes are topic, life, Tu repaso, topic, life, Tu minuto)."""
    return f"clase {n}" if n <= SESSIONS else f"semana {unit_of(n)}, clase {(1, 2, 4, 5)[(n - UNIT_FROM) % 4]}"


def unit_sessions(u):
    return list(range(UNIT_FROM + 4 * (u - 3), UNIT_FROM + 4 * (u - 2)))


CHECKPOINTS = {6: (1, 2, 3, 4, 5), 12: (7, 8, 9, 10, 11)}  # checkpoint session -> the sessions it reviews
PHRASES = 5
CORE = 3  # p1 to p3 are a complete short lesson; p4 and p5 extend it
CORE_NEW_WORDS = 5
MIN_WORDS_IN_PHRASE = 2
MAX_PHRASE_CHARS = 48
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
HUNT = 3
CHECKPOINT_REVIEW = 12
CHECKPOINT_DIALOGUE = 5
TEXT_LIMITS = {"title_es": 40, "goal_es": 160, "ask_es": 60, "placeholder_es": 40, "note_es": 90,
               "tip.title_es": 50, "tip.text_es": 320, "sound.title_es": 50, "sound.text_es": 320,
               "word.es": 40, "phrase.es": 70}
LEVELS = {"a0"}


def max_words(n):
    return 7 if n == 1 else 8 if n == 2 else 9


def new_words(n):
    return (6, 9) if n == 1 else (4, 8)


# Slots the page fills without the lesson declaring them (section 4.2).
#   name: the learner's name.  pron, poss: "él o ella", asked once per lesson that uses them.
#   thing, do: the learner's interest, from content/interests.json; only in the generic topic.
#   doinf: Spanish only, the infinitive of {do} ("Quiero {doinf} más").
RESERVED = {"name", "pron", "poss", "thing", "do"}
# The proper names a learner may type into a slot that goes inside an English sentence (spec 4.2, "Slot").
NAME_KINDS = {"person", "pet", "team", "place", "title", "brand"}
ES_ONLY = {"doinf": "do"}
RESERVED_VALUES = {
    "pron": [{"id": "he", "en": "he's", "es": "él", "say": "jiis"},
             {"id": "she", "en": "she's", "es": "ella", "say": "shiis"}],
    "poss": [{"id": "he", "en": "his", "es": "su", "say": "jis"},
             {"id": "she", "en": "her", "es": "su", "say": "jer"}],
}
RESERVED_WORDS = {"he's": "pron", "she's": "pron", "his": "poss", "her": "poss"}  # may be listed in 'words'
THIRD_PERSON_FROM = 5
SUBJECT_VERBS = {"is", "can", "can't", "was"}  # the only words allowed right after a person's name as subject

# Grammar by session (section 4.4). A word is allowed from the session given here.
STATEMENT_OPENERS = {"i": 1, "i'm": 1, "my": 1, "hello": 1, "hi": 1, "it": 2, "it's": 2, "the": 2, "they're": 5,
                     "there": 7, "there's": 7, "we": 9, "we're": 11,
                     # unit 3: short answers (Yes, I do. No, I don't.), reactions and repair
                     "yes": 13, "no": 13, "me": 13, "that's": 13, "really": 13, "sorry": 13}
QUESTION_OPENERS = {"do": 1, "what": 1, "what's": 1, "where": 1, "when": 1, "who": 1, "who's": 1, "how": 1,
                    "is": 1, "are": 1, "can": 3, "and": 3, "why": 4, "was": 8, "were": 8, "did": 10,
                    "really": 13, "sorry": 13}
# A reaction is true as an answer to someone else (Me too. That's nice. Really? That's great.): only p4 or p5, from
# unit 3 (docs/course-plan.md, 2.1).
REACTION_OPENERS = {"me", "that's", "really"}
QUESTIONS_FROM_UNIT_3 = 3  # from unit 3 asking back is the function: up to three questions, also in the core
HEARD_EARLY = {"did": 9}  # in a dialogue question the learner only hears, allowed one session before
ALLOWED_FROM = {"don't": 2, "not": 2, "never": 2, "but": 2, "isn't": 2, "aren't": 2,
                "can": 3, "can't": 3, "cannot": 3, "because": 4, "they're": 5,
                "was": 8, "were": 8, "wasn't": 8, "weren't": 8, "we": 9, "had": 9,
                "did": 10, "didn't": 10, "going": 11, "we're": 11, "them": 13, "neither": 13, "that's": 13}
PAST_VERBS_FROM = 9
THIRD_S = {"likes", "loves", "goes", "plays", "watches", "works", "lives", "wants", "makes", "eats", "sleeps",
           "drives", "uses", "runs", "says", "knows", "needs", "cooks", "reads", "wins", "loses", "sells",
           "teaches", "helps", "studies", "speaks", "listens", "gets", "gives", "comes", "takes", "writes",
           "sings", "dances", "jumps", "walks", "thinks", "feels", "looks", "buys", "pays", "starts", "finishes"}
NEVER = {"does", "doesn't", "has", "hasn't", "haven't", "he", "she", "they", "their", "would", "could", "should",
         "will", "won't", "i'll", "i'd", "i've", "gonna", "wanna", "he's", "she's", "his", "her", "hers"} | THIRD_S
BE_PAST = {"was", "were", "wasn't", "weren't"}
IRREGULAR_PAST = {"went", "made", "got", "had", "saw", "ate", "bought", "took", "wrote", "drove", "ran", "came",
                  "gave", "felt", "met", "said", "told", "found", "left", "paid", "sent", "spent", "drank", "sang",
                  "swam", "rode", "built", "taught", "thought", "brought", "slept", "won", "lost", "broke", "knew",
                  "heard", "kept", "sold", "sat", "stood", "woke", "wore", "flew", "grew", "drew", "threw", "forgot"}
ED_OK = {"tired", "excited", "interested", "retired", "married", "bored", "relaxed", "worried", "scared", "red",
         "bed", "need", "feed", "speed", "hundred", "seed", "weed", "indeed", "closed", "fried",
         # adjectives the authors needed (reported with batches B to F)
         "stressed", "crowded", "self-employed", "surprised", "confused", "exhausted", "experienced",
         "talented", "complicated", "special-ed"}
# A past form that is also a noun ("a saw") is the noun right after one of these.
NOUN_AFTER = {"a", "an", "the", "my", "your", "our", "this", "that"}
PAST_NOUNS = {"saw", "left"}
OWN_PAST_OPENERS = {"i", "it", "we", "my"}

TIPS = {
    "subject-i": {1}, "adjective-first": {1}, "i-like": {1}, "a-with-jobs": {1}, "im": {1},
    "dont": {2}, "its": {2}, "frequency": {2}, "and-but": {2}, "plural-s": {2},
    "want-to": {3}, "can": {3}, "questions-do": {3}, "and-you": {3},
    "because": {4}, "really-very": {4}, "too": {4},
    "he-she": {5}, "be": {5}, "his-her": {5}, "theyre": {5},
    "there-are": {7}, "numbers": {7}, "time-at-on": {7}, "how-many": {7},
    "was": {8}, "last-yesterday": {8},
    "past-ed": {9}, "past-irregular": {9}, "we": {9},
    "did-question": {10}, "didnt": {10},
    "going-to": {11}, "future-time": {11},
}
UNIT_3 = set(range(UNIT_FROM, WRITTEN_UNTIL + 1))
for _tip in ("questions-do", "and-you", "too", "we"):
    TIPS[_tip] = TIPS[_tip] | UNIT_3
# Unit 3, "Conversemos de verdad": answering with do, asking with where / who / what, them, reacting, repairing.
TIPS.update({"short-answers": UNIT_3, "wh-do": UNIT_3, "them": UNIT_3, "reactions": UNIT_3, "repair": UNIT_3})
SOUNDS = {"h", "th-d", "th-z", "v", "sh", "j", "r", "w", "er", "long-i", "s-start", "final", "a-ei", "silent-e",
          "o-a", "ed", "ng"}
EXERCISE_TYPES = {"choose_meaning", "choose_phrase", "order_words", "fill_gap"}

# Spanish that would not read naturally in Chile (peninsular forms, formal usted).
ES_BANNED = ["vosotros", "vosotras", "vuestro", "vuestra", "vuestros", "vuestras", "ordenador", "coche", "movil",
             "zumo", "patata", "aparcar", "vale", "habeis", "teneis", "sois", "podeis", "quereis", "usted",
             "futbol", "espana"]  # "futbol" catches the missing accent: accents are kept when checking this list

LESSON_FIELDS = {"format", "id", "topic", "lesson", "kind", "level", "title_es", "goal_es", "slots", "phrases",
                 "words", "tip", "sound", "hunt", "exercises", "dialogue", "review"}
# agree: the choice slot whose answer decides "o/a" endings (section 4.2).
# variants: other wordings of this lesson, by the id of an answer to the topic's gate (section 4.6).
OPTIONAL_FIELDS = {"review", "agree", "variants"}
VARIANT_FIELDS = {"title_es", "goal_es", "slots", "phrases", "words", "tip", "sound", "hunt", "exercises", "dialogue",
                  "review", "agree"}
VARIANT_BY_ID = {"phrases", "dialogue"}  # a variant replaces these item by item (by id); any other field whole
CHECKPOINT_FIELDS = {"format", "id", "topic", "lesson", "kind", "level", "title_es", "goal_es", "review", "dialogue"}

SLOT_RE = re.compile(r"\{([a-z]+)\}")
SLOT_TOKEN_RE = re.compile(r"^\{([a-z]+)\}[.,?]?$")
EN_CHARS_RE = re.compile(r"^[A-Za-z0-9' .,?{}-]+$")
VOWELS = "aeiouü"


class Report:
    def __init__(self):
        self.errors, self.pending = [], []

    def add(self, where, msg):
        self.errors.append(f"{where}: {msg}")

    def wait(self, where, msg):
        self.pending.append(f"{where}: {msg}")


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


def lower_tokens(text):
    return [v.lower() for k, v in en_tokens(text) if k == "word"]


# "live" is two words: the verb (liv) follows its subject or helper; anywhere else it is the adverb (laiv).
LIVE_VERB_AFTER = {"i", "we", "you", "to", "don't", "didn't", "can", "can't", "they", "always",
                   "never", "sometimes", "really", "just", "still", "also"}


def check_say(rep, where, en, say, lexicon, seen):
    """Word-by-word alignment of an English text and its respelling, plus the lexicon."""
    if not isinstance(en, str) or not isinstance(say, str):
        rep.add(where, "en and say must be text")
        return
    et, st = en_tokens(en), say_tokens(say)
    if len(et) != len(st):
        rep.add(where, f"'say' has {len(st)} words and 'en' has {len(et)}; they must match word for word "
                       f"(en: {en!r}, say: {say!r})")
        return
    for i, ((ek, ev), (sk, sv)) in enumerate(zip(et, st)):
        prev = et[i - 1][1].lower() if i and et[i - 1][0] == "word" else None  # the word before this one
        if ek == "slot" or sk == "slot":
            if (ek, ev) != (sk, sv):
                rep.add(where, f"slot placeholders are not in the same position in 'en' and 'say' ({en!r} / {say!r})")
            continue
        problem = say_token_problem(sv)
        if problem:
            rep.add(where, f"respelling '{sv}' (for '{ev}'): {problem}")
            continue
        key = ev.lower()
        fixed = lexicon.get(ev if ev.isupper() and ev in lexicon else key)  # "IT" is not "it"
        if fixed is not None:
            allowed = fixed if isinstance(fixed, list) else [fixed]
            if key == "live":  # the verb after its subject or helper ("I live", "to live"); otherwise the adverb
                allowed = ["liv"] if prev in LIVE_VERB_AFTER else ["liv", "laiv"] if len(et) == 1 else ["laiv"]
            if sv not in allowed:
                rep.add(where, f"'{ev}' must be respelled {' or '.join(allowed)} (the lexicon), found '{sv}'")
        else:
            seen.setdefault(key, {}).setdefault(sv, where)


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


# ---------- Catalogue and interests ----------
def norm_text(text):
    t = strip_accents(text.lower())
    return " " + re.sub(r"[^a-z0-9]+", " ", t).strip() + " "


def keyword_hits(t, keywords):
    hits, first = 0, len(t)
    for kw in keywords:
        pos = t.find(" " + kw[:-1] if kw.endswith("*") else " " + kw + " ")
        if pos >= 0:
            hits, first = hits + 1, min(first, pos)
    return hits, first


def match_topics(text, catalogue):
    """Reference matcher. Returns topic ids, best first: more keywords matched, then earlier in the text."""
    t = norm_text(text)
    found = []
    for topic in catalogue["topics"]:
        hits, first = keyword_hits(t, topic["keywords"])
        if hits:
            found.append((-hits, first, topic["id"]))
    return [tid for _, _, tid in sorted(found)]


def match_interests(text, interests):
    """Reference matcher for the generic topic. Returns interest row ids, best first. Hand-made topics go first."""
    t = norm_text(text)
    found = []
    for row in interests["rows"]:
        hits, first = keyword_hits(t, row["keywords"])
        if hits:
            found.append((-hits, first, row["id"]))
    return [rid for _, _, rid in sorted(found)]


def check_keyword(rep, where, kw, owner, tid):
    if not isinstance(kw, str) or not re.fullmatch(r"[a-z0-9]+( [a-z0-9]+)*\*?", kw):
        rep.add(where, f"keyword {kw!r}: lower case, no accents or punctuation, optional * at the end")
        return
    if kw in owner:
        rep.add(where, f"keyword {kw!r} is already in {owner[kw]}")
    owner[kw] = tid
    if len(kw.rstrip("*")) < 2:
        rep.add(where, f"keyword {kw!r} is too short")


def check_gate(rep, w, gate):
    """A question the page asks before the first lesson of a topic (section 4.6). Each answer keeps the topic as
    it is, selects a variant wording of its lessons ("variant": true), or sends the learner to the generic topic
    with one of the interest rows it names ("route")."""
    if not isinstance(gate, dict) or set(gate) != {"ask_es", "options"} or not isinstance(gate["options"], list) \
            or not 2 <= len(gate["options"]) <= 4:
        rep.add(w, "a gate has exactly ask_es and two to four options")
        return
    check_es(rep, f"{w}.ask_es", gate["ask_es"], TEXT_LIMITS["ask_es"])
    ids = set()
    for j, o in enumerate(gate["options"]):
        ow = f"{w}.options[{j}]"
        if not isinstance(o, dict) or not {"id", "es"} <= set(o) or set(o) - {"id", "es", "variant", "route"} \
                or ("variant" in o and "route" in o):
            rep.add(ow, "an answer has id and es, and optionally variant: true or a route")
            continue
        if not re.fullmatch(r"[a-z]{2,12}", str(o["id"])) or o["id"] in ids:
            rep.add(ow, "id: 2 to 12 lower-case letters, unique in the gate")
        ids.add(o["id"])
        check_es(rep, f"{ow}.es", o["es"], 90)
        if "variant" in o and o["variant"] is not True:
            rep.add(ow, "variant is either true or absent")
        route = o.get("route")
        if route is not None:
            rows = route.get("rows") if isinstance(route, dict) else None
            if not isinstance(route, dict) or set(route) != {"ask_es", "rows"} or not isinstance(rows, list) \
                    or not 1 <= len(rows) <= 4 or any(not isinstance(r, dict) or set(r) != {"row", "es"} for r in rows):
                rep.add(ow, "a route has ask_es and one to four rows, each with row (an interest id) and es")
                continue
            check_es(rep, f"{ow}.route.ask_es", route["ask_es"], TEXT_LIMITS["ask_es"])
            for r in rows:
                check_es(rep, f"{ow}.route.rows", r["es"], OPTION_ES_CHARS)
    if not any(o.get("variant") or o.get("route") for o in gate["options"] if isinstance(o, dict)):
        rep.add(w, "a gate needs an answer that changes something (variant or route)")


def gate_variants(topic):
    """Ids of the gate answers of a catalogue topic that select a variant wording."""
    gate = (topic or {}).get("gate")
    return [o["id"] for o in (gate.get("options") or []) if isinstance(o, dict) and o.get("variant") is True] \
        if isinstance(gate, dict) else []


def gate_rows(topic):
    gate = (topic or {}).get("gate")
    return [r.get("row") for o in (gate.get("options") or []) if isinstance(o, dict) and isinstance(o.get("route"), dict)
            for r in o["route"].get("rows") or [] if isinstance(r, dict)] if isinstance(gate, dict) else []


def apply_variant(lesson, vid):
    """The lesson as the learner who gave the gate answer 'vid' gets it. The page does the same (lessonFor)."""
    out = {k: v for k, v in lesson.items() if k not in ("variants", "_taught")}
    for key, value in ((lesson.get("variants") or {}).get(vid) or {}).items():
        if key in VARIANT_BY_ID and isinstance(value, list) and isinstance(out.get(key), list):
            by_id = {x.get("id"): x for x in value if isinstance(x, dict)}
            out[key] = [by_id.get(x.get("id"), x) if isinstance(x, dict) else x for x in out[key]]
        else:
            out[key] = value
    return json.loads(json.dumps(out))


def check_catalogue(rep, cat, owner):
    where = "content/catalogue.json"
    topics = cat.get("topics")
    if cat.get("format") != FORMAT or not isinstance(topics, list):
        rep.add(where, f"needs format {FORMAT} and a list of topics")
        return {}
    ids = {}
    for i, t in enumerate(topics):
        w = f"{where}: topics[{i}]"
        extra = set(t) - {"id", "kind", "name_es", "emoji", "sessions", "search_en", "keywords", "fallback", "gate"}
        if extra:
            rep.add(w, f"unknown fields {sorted(extra)}")
        tid = t.get("id", "")
        if not re.fullmatch(r"[a-z][a-z0-9]*(-[a-z0-9]+)*", tid):
            rep.add(w, f"id {tid!r} must be lower-case words joined by hyphens")
        if tid in ids:
            rep.add(w, f"duplicate id {tid}")
        ids[tid] = t
        if t.get("kind") not in {"hobby", "job", "life", "generic"}:
            rep.add(w, "kind must be hobby, job, life or generic")
        if t.get("sessions") not in (3, 12):
            rep.add(w, "sessions must be 3 or 12")
        check_es(rep, f"{w}.name_es", t.get("name_es"), 40)
        if not t.get("emoji"):
            rep.add(w, "missing emoji")
        se = t.get("search_en")
        if not isinstance(se, list) or not 1 <= len(se) <= 3 or any(not isinstance(x, str) or not x for x in se):
            rep.add(w, "search_en: one to three English search phrases")
        kws = t.get("keywords") or []
        if t.get("kind") == "generic":
            if kws:
                rep.add(w, "the generic topic has no keywords: content/interests.json feeds it")
        elif len(kws) < 8:
            rep.add(w, f"{tid}: at least 8 keywords")
        for kw in kws:
            check_keyword(rep, w, kw, owner, f"topic {tid}")
        if "gate" in t:
            check_gate(rep, f"{w}.gate", t["gate"])
    if sum(1 for t in topics if t.get("fallback")) != 1:
        rep.add(where, "exactly one topic must have fallback: true")
    if sum(1 for t in topics if t.get("kind") == "generic") != 1:
        rep.add(where, "exactly one topic must have kind: generic")
    for i, test in enumerate(cat.get("tests", [])):
        got = match_topics(test["text"], cat)
        if set(got) != set(test["expect"]):
            rep.add(f"{where}: tests[{i}]", f"{test['text']!r} matched {got}, expected {test['expect']}")
    return ids


def check_interests(rep, data, owner, lexicon, seen):
    where = "content/interests.json"
    rows = data.get("rows")
    if data.get("format") != FORMAT or not isinstance(rows, list) or not rows:
        rep.add(where, f"needs format {FORMAT} and a list of rows")
        return
    ids = set()
    for i, r in enumerate(rows):
        w = f"{where}: rows[{i}]"
        if not isinstance(r, dict) or set(r) != {"id", "name_es", "keywords", "thing", "do"}:
            rep.add(w, "a row has exactly id, name_es, keywords, thing and do")
            continue
        w = f"{where}: {r['id']}"
        if not re.fullmatch(r"[a-z][a-z0-9]*(-[a-z0-9]+)*", str(r["id"])) or r["id"] in ids:
            rep.add(w, "id must be unique, lower-case words joined by hyphens")
        ids.add(r["id"])
        check_es(rep, f"{w}.name_es", r["name_es"], 40)
        if not isinstance(r["keywords"], list) or not r["keywords"]:
            rep.add(w, "at least one keyword")
        for kw in r["keywords"] or []:
            check_keyword(rep, w, kw, owner, f"interest {r['id']}")
        for part, fields, limit in (("thing", {"en", "es", "say"}, 3), ("do", {"en", "es", "es_inf", "say"}, 4)):
            v = r[part]
            if not isinstance(v, dict) or set(v) != fields:
                rep.add(f"{w}.{part}", f"has exactly {sorted(fields)}")
                continue
            if not re.fullmatch(r"[A-Za-z' -]+", v["en"]) or len(v["en"].split()) > limit or len(v["en"]) > OPTION_EN_CHARS:
                rep.add(f"{w}.{part}", f"{v['en']!r}: letters only, at most {limit} words and {OPTION_EN_CHARS} characters")
            for tok in v["en"].lower().split():
                if tok in NEVER or tok in ALLOWED_FROM or is_past_verb(tok):
                    rep.add(f"{w}.{part}", f"'{tok}' cannot be used in an interest: it must fit sessions 1 to 3")
            for f in fields - {"en", "say"}:
                check_es(rep, f"{w}.{part}.{f}", v[f], OPTION_ES_CHARS)
            check_say(rep, f"{w}.{part}", v["en"], v["say"], lexicon, seen)
    check_slash(rep, where, rows, learner=False)  # the interest table is not written per learner
    for i, test in enumerate(data.get("tests", [])):
        got = match_interests(test["text"], data)
        if set(got) != set(test["expect"]):
            rep.add(f"{where}: tests[{i}]", f"{test['text']!r} matched {got}, expected {test['expect']}")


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


def worst_values(lesson, ctx):
    """The longest value for every slot: the case the length limits must survive."""
    vals = {"name": "W" * 30, "pron": "she's", "poss": "his", "thing": ctx.thing_long, "do": ctx.do_long}
    for s in lesson.get("slots", []):
        if s.get("type") == "name":
            vals[s["id"]] = "W" * min(int(s.get("max", NAME_SLOT_MAX)), NAME_SLOT_MAX)
        else:
            opts = [o.get("en", "") for o in s.get("options", [])]
            longest = max(opts, key=len, default="")
            vals[s["id"]] = max(longest, "W" * NAME_SLOT_MAX, key=len) if s.get("other") else longest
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
            vals[s["id"]] = "W" * min(int(s.get("max", NAME_SLOT_MAX)), NAME_SLOT_MAX)
        else:
            vals[s["id"]] = longest([o.get("es", "") for o in s.get("options", [])] + (["W" * NAME_SLOT_MAX] if s.get("other") else []))
    return vals


WORST_PAIR = "W" * MAX_PHRASE_CHARS + " = " + "W" * 70   # a phrase of another class with its meaning
WORST_EXTRA = dict(about="W" * 200, facts=["W" * 100] * 6)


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


# ---------- Lessons ----------
def is_past_verb(tok):
    return tok in IRREGULAR_PAST or (tok.endswith("ed") and len(tok) > 3 and tok not in ED_OK)


def proper_noun_positions(text):
    """Indexes of word tokens that are capitalised although they do not open the sentence."""
    out, first = set(), True
    for i, (k, v) in enumerate(en_tokens(text)):
        if k == "word" and not first and v[:1].isupper() and v.lower() not in ("i", "i'm"):
            out.add(i)
        first = False
    return out


def stems(tok):
    """A word with and without a plural ending, so 'race' counts as a word of a lesson that says 'races'."""
    return {tok, re.sub(r"s$", "", tok), re.sub(r"es$", "", tok)}


def check_words_allowed(rep, where, tokens, n, heard=False):
    for i, tok in enumerate(tokens):
        if heard and HEARD_EARLY.get(tok, 99) <= n:
            continue
        if tok in NEVER:
            hint = "use the {pron} or {poss} slot" if tok in RESERVED_WORDS else \
                "no third-person verb is produced in the twelve sessions" if tok in THIRD_S | {"does", "doesn't", "has"} \
                else "outside the twelve sessions"
            rep.add(where, f"'{tok}' is not allowed ({hint}; section 4.4)")
        elif ALLOWED_FROM.get(tok, 1) > n:
            rep.add(where, f"'{tok}' is allowed from session {ALLOWED_FROM[tok]}, this is session {n} (section 4.4)")
        elif is_past_verb(tok) and n < PAST_VERBS_FROM and not (
                tok in PAST_NOUNS and i and tokens[i - 1] in NOUN_AFTER):
            rep.add(where, f"'{tok}' looks like a past tense; past verbs start at session {PAST_VERBS_FROM} "
                           f"(if it is an adjective, report it so it is added to ED_OK)")


def check_en_text(rep, where, text, n, question, heard=False):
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
    check_words_allowed(rep, where, lower_tokens(text), n, heard)


def check_header(rep, where, path, lesson, ctx, fields):
    extra, missing = set(lesson) - fields - OPTIONAL_FIELDS, fields - OPTIONAL_FIELDS - set(lesson)
    if extra:
        rep.add(where, f"unknown fields {sorted(extra)}")
    if missing:
        rep.add(where, f"missing fields {sorted(missing)}")
        return False
    n = lesson["lesson"]
    if lesson["format"] != FORMAT:
        rep.add(where, f"format must be {FORMAT}")
    topic = ctx.topics.get(lesson["topic"])
    if topic is None:
        rep.add(where, f"topic {lesson['topic']!r} is not in content/catalogue.json")
    elif n <= SESSIONS and n > topic.get("sessions", SESSIONS):
        rep.add(where, f"topic {lesson['topic']} goes up to session {topic['sessions']} (catalogue 'sessions')")
    elif n > SESSIONS and topic.get("kind") == "generic":
        rep.add(where, "the generic topic stops at session 3; generated topics continue it (docs/course-plan.md, 4.2)")
    elif n > SESSIONS and not topic.get("fallback") and (topic.get("kind") == "life") != (strand_of(n) == "life"):
        rep.add(where, f"session {n} is a {strand_of(n)}-strand class: a life topic writes only the life strand "
                       f"(sessions 14, 16, ...), a hobby or job only the topic strand (13, 15, ...); the fallback "
                       f"topic writes both (docs/course-plan.md, 3.2)")
    if lesson["id"] != f"{lesson['topic']}-{n}" or path.stem != lesson["id"]:
        rep.add(where, f"id must be '<topic>-<session>' and equal the file name (id {lesson['id']!r})")
    if lesson["level"] not in LEVELS:
        rep.add(where, f"level must be one of {sorted(LEVELS)}")
    check_es(rep, f"{where}: title_es", lesson["title_es"], TEXT_LIMITS["title_es"])
    check_es(rep, f"{where}: goal_es", lesson["goal_es"], TEXT_LIMITS["goal_es"])
    return True


def check_checkpoint(rep, path, lesson, ctx):
    where = str(path.relative_to(ROOT))
    if not check_header(rep, where, path, lesson, ctx, CHECKPOINT_FIELDS):
        return False
    n, topic = lesson["lesson"], lesson["topic"]
    span = CHECKPOINTS[n]
    if "agree" in lesson:
        rep.add(where, "unknown fields ['agree']")
    check_slash(rep, where, lesson)
    for field, size, key, ids in (("review", CHECKPOINT_REVIEW, "phrase", [f"p{k + 1}" for k in range(CORE)]),
                                  ("dialogue", CHECKPOINT_DIALOGUE, "question", [f"q{k + 1}" for k in range(DIALOGUE)])):
        entries = lesson.get(field)
        if not isinstance(entries, list) or len(entries) != size:
            rep.add(where, f"{field}: a checkpoint has exactly {size} entries")
            continue
        seen_refs, sessions = set(), {}
        for i, r in enumerate(entries):
            w = f"{where}: {field}[{i}]"
            if not isinstance(r, dict) or set(r) != {"lesson", key}:
                rep.add(w, f"an entry has exactly lesson and {key}")
                continue
            m = re.fullmatch(re.escape(topic) + r"-(\d+)", str(r["lesson"]))
            if not m or int(m.group(1)) not in span:
                rep.add(w, f"{r['lesson']!r}: checkpoint {n} reviews sessions {span[0]} to {span[-1]} of {topic}")
                continue
            if r[key] not in ids:
                rep.add(w, f"{key} must be one of {ids}" + (" (core phrases only)" if key == "phrase" else ""))
            if (r["lesson"], r[key]) in seen_refs:
                rep.add(w, "the same entry appears twice")
            seen_refs.add((r["lesson"], r[key]))
            sessions[int(m.group(1))] = sessions.get(int(m.group(1)), 0) + 1
        if field == "review" and any(sessions.get(s, 0) < 2 for s in span):
            rep.add(where, f"review: at least two core phrases from each of sessions {span[0]} to {span[-1]}")
        if field == "dialogue" and len(sessions) < 3:
            rep.add(where, "dialogue: questions from at least three different sessions")
    return True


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


def check_lesson(rep, path, lesson, ctx):
    where = str(path.relative_to(ROOT))
    lexicon, seen = ctx.lexicon, ctx.seen
    if not isinstance(lesson, dict):
        rep.add(where, "the file must hold one JSON object")
        return False
    n, kind = lesson.get("lesson"), lesson.get("kind")
    if not isinstance(n, int) or isinstance(n, bool) or not 1 <= n <= WRITTEN_UNTIL:
        rep.add(where, f"lesson must be a session number, 1 to {WRITTEN_UNTIL} (later units wait for their grammar "
                       f"rows, docs/course-plan.md 4.3)")
        return False
    if kind not in ("lesson", "checkpoint") or (kind == "checkpoint") != (n in CHECKPOINTS):
        rep.add(where, f"kind must be 'checkpoint' for sessions {sorted(CHECKPOINTS)} and 'lesson' for the others")
        return False
    if kind == "checkpoint":
        return check_checkpoint(rep, path, lesson, ctx)
    if not check_header(rep, where, path, lesson, ctx, LESSON_FIELDS):
        return False
    generic = (ctx.topics.get(lesson["topic"]) or {}).get("kind") == "generic"

    # Both-genders Spanish: "o/a" only where the page resolves it
    agree = lesson.get("agree")
    person = bool(re.search(r"\{(pron|poss)\}", json.dumps([lesson.get("phrases"), lesson.get("dialogue")])))
    if agree is not None:
        target = next((s for s in lesson["slots"] if isinstance(s, dict) and s.get("id") == agree), None) \
            if isinstance(lesson["slots"], list) else None
        if person:
            rep.add(where, "agree: not in a lesson with {pron} or {poss}, where the person decides the endings")
        if not target or target.get("type") != "choice" or target.get("other") or any(
                not isinstance(o, dict) or o.get("g") not in ("m", "f") for o in target.get("options") or []):
            rep.add(where, f"agree: {agree!r} must be a choice slot of this lesson, without 'other', whose every "
                           f"option says its gender (\"g\": \"m\" or \"f\")")
    shown = {k: lesson.get(k) for k in ("slots", "phrases", "dialogue")}  # where the page resolves a bare "o/a"
    check_slash(rep, where, shown, resolved=person or agree is not None)
    check_slash(rep, where, {k: v for k, v in lesson.items() if k not in shown and k != "variants"})
    variants = lesson.get("variants")
    if variants is not None:  # each variant is checked as a whole lesson by check_variants
        known = gate_variants(ctx.topics.get(lesson["topic"]))
        if not isinstance(variants, dict) or not variants or any(
                v not in known or not isinstance(body, dict) or not body or set(body) - VARIANT_FIELDS
                or any(not isinstance(body.get(k, []), list) or any(not isinstance(x, dict) or "id" not in x for x in body.get(k, []))
                       for k in VARIANT_BY_ID)
                for v, body in variants.items()):
            rep.add(where, f"variants: one object per gate answer of the topic that has 'variant: true' {known}, "
                           f"with fields from {sorted(VARIANT_FIELDS)}; phrases and dialogue list whole items with their id")
    if person and isinstance(lesson.get("phrases"), list) and isinstance(lesson.get("slots"), list):
        # The page writes a bare form with the gender of the person or pet. That is only right in a sentence
        # about them: one whose English carries {pron}, {poss} or the slot that names them. In any other phrase
        # or question of the lesson, and in the options of a slot such a sentence shows, a bare form would give
        # the learner ("I was ...", "Were you ...?") the gender of someone else.
        names = [s.get("id") for s in lesson["slots"] if isinstance(s, dict) and s.get("type") == "name"]
        about_person = re.compile(r"\{(?:pron|poss" + "".join("|" + re.escape(str(x)) for x in names) + r")\}")
        choice = [s for s in lesson["slots"] if isinstance(s, dict) and s.get("type") == "choice"]
        items = [x for x in lesson["phrases"] if isinstance(x, dict)]
        items += [x for x in lesson.get("dialogue") or [] if isinstance(x, dict)] if isinstance(lesson.get("dialogue"), list) else []
        for p in items:
            en, es = str(p.get("en", "")), str(p.get("es", ""))
            if about_person.search(en):
                continue
            own = [s for s in choice if f"{{{s.get('id')}}}" in es]
            bare = slash_forms(es, learner=True) + slash_forms([o.get("es") for s in own for o in s.get("options") or []
                                                               if isinstance(o, dict)], learner=True)
            if bare:
                rep.add(where, f"{p.get('id')} ({en!r}) is not about the person or pet of this lesson, but "
                               f"{sorted(set(bare))} would follow their gender: about the learner write \"[x/a]\"")

    # Slots
    slots = {}
    low = 0 if generic else SLOTS[0]
    if not isinstance(lesson["slots"], list) or not low <= len(lesson["slots"]) <= SLOTS[1]:
        rep.add(where, f"slots: between {low} and {SLOTS[1]} are needed")
    for i, s in enumerate(lesson["slots"] if isinstance(lesson["slots"], list) else []):
        w = f"{where}: slots[{i}]"
        sid = s.get("id", "")
        if not re.fullmatch(r"[a-z]{2,12}", sid) or sid in RESERVED or sid in ES_ONLY:
            rep.add(w, f"id {sid!r}: 2 to 12 lower-case letters, and not a reserved name "
                       f"{sorted(RESERVED | set(ES_ONLY))}")
        if sid in slots:
            rep.add(w, f"duplicate slot {sid}")
        slots[sid] = s
        check_es(rep, f"{w}.ask_es", s.get("ask_es"), TEXT_LIMITS["ask_es"])
        # Free text goes into an English sentence only as a proper name (tester round 1, coordinator's rule): a
        # typed slot says what kind of name it takes, and one about a person or a pet asks for the name itself,
        # never "¿Con quién…?" or "¿A quién…?", which invite "mi abuela" or a whole sentence.
        if s.get("type") == "name" or s.get("other"):
            if s.get("name_of") not in NAME_KINDS:
                rep.add(w, f"a slot the learner types into (type 'name' or 'other: true') must say which proper name "
                           f"it takes: name_of one of {sorted(NAME_KINDS)}; anything else is a choice")
            elif s.get("type") == "name" and s["name_of"] in ("person", "pet") and not re.search(r"\b(llama|nombre)\b", s.get("ask_es", "")) \
                    and not re.match(r"¿(Quién|Qué futbolista)", s.get("ask_es", "")):
                rep.add(w, "a slot for a person's or a pet's name asks for the name (\"¿Cómo se llama…?\")")
        elif "name_of" in s:
            rep.add(w, "name_of is only for a slot the learner types into")
        if s.get("type") == "name":
            extra = set(s) - {"id", "type", "ask_es", "placeholder_es", "max", "name_of", "optional"}
            # optional: the learner may tap «Prefiero saltar esta» (tester round 2); every item with the slot then
            # carries neutral words in 'skip'.
            if "optional" in s and s["optional"] is not True:
                rep.add(w, "optional is true or absent")
            check_es(rep, f"{w}.placeholder_es", s.get("placeholder_es"), TEXT_LIMITS["placeholder_es"])
            if not 2 <= int(s.get("max", NAME_SLOT_MAX)) <= NAME_SLOT_MAX:
                rep.add(w, f"max must be between 2 and {NAME_SLOT_MAX}")
        elif s.get("type") == "choice":
            extra = set(s) - {"id", "type", "ask_es", "options", "other", "name_of"}
            opts = s.get("options") or []
            if not OPTIONS[0] <= len(opts) <= OPTIONS[1]:
                rep.add(w, f"between {OPTIONS[0]} and {OPTIONS[1]} options are needed")
            # The learner's answer is stored as the option's English text, or as its key "k" where two options
            # share the English ("a cat": "un gato", "una gata").
            if len({o.get("k", o.get("en")) for o in opts}) != len(opts):
                rep.add(w, "two options have the same English text: give one of them a key (\"k\")")
            ens = [o.get("en") for o in opts]
            for o in opts:
                if "k" in o and (not re.fullmatch(r"[a-z]+( [a-z]+)*", str(o["k"])) or len(o["k"]) > OPTION_EN_CHARS
                                 or ens.count(o.get("en")) < 2 or o["k"] in ens):
                    rep.add(w, f"option key {o['k']!r}: lower-case words, not an option's English text, and only "
                               f"where another option has the same English")
            for j, o in enumerate(opts):
                ow = f"{w}.options[{j}]"
                if set(o) - ({"g"} if sid == agree else set()) - {"k"} != {"en", "es", "say"}:
                    rep.add(ow, "an option has exactly en, es and say (g in the slot named by 'agree'; k for a key)")
                    continue
                if not re.fullmatch(r"[A-Za-z0-9' -]+", o["en"]):
                    rep.add(ow, f"{o['en']!r}: no punctuation or slots inside an option")
                words = o["en"].split()
                if len(words) > OPTION_WORDS or len(o["en"]) > OPTION_EN_CHARS:
                    rep.add(ow, f"{o['en']!r}: at most {OPTION_WORDS} words and {OPTION_EN_CHARS} characters")
                check_words_allowed(rep, ow, [x.lower() for x in words], n)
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
        if sid == "thing":
            return ctx.thing_words
        if sid == "do":
            return ctx.do_words
        if sid in RESERVED:
            return 1
        s = slots.get(sid)
        if not s:
            return 0
        longest = max((len(o.get("en", "").split()) for o in s.get("options", [])), default=0)
        return max(longest, NAME_SLOT_WORDS) if s.get("type") == "name" or s.get("other") else longest

    reserved_used = set()

    def check_slot_use(w, item):
        en, say = (SLOT_RE.findall(item.get(f) or "") for f in ("en", "say"))
        es = [ES_ONLY.get(x, x) for x in SLOT_RE.findall(item.get("es") or "")]
        if sorted(en) != sorted(say):
            rep.add(w, "en and say must carry the same slots")
        if sorted(x for x in en if x != "poss") != sorted(x for x in es if x != "poss"):
            rep.add(w, "en and es must carry the same slots (only {poss} may be missing in Spanish, where it is 'su')")
        if any(x in ES_ONLY for x in en + say):
            rep.add(w, f"{sorted(ES_ONLY)} only exist in Spanish text")
        for sid in en:
            if sid in RESERVED:
                reserved_used.add(sid)
                if sid in ("pron", "poss") and n < THIRD_PERSON_FROM:
                    rep.add(w, f"{{{sid}}} (he, she) starts at session {THIRD_PERSON_FROM}")
                if sid in ("thing", "do") and not generic:
                    rep.add(w, f"{{{sid}}} only exists in the generic topic")
            elif sid not in slots:
                rep.add(w, f"slot {{{sid}}} is not declared")
        return en

    # A name the learner may skip (slot "optional"): every phrase or question with it has neutral words in "skip",
    # held to the rules of the phrase itself, with no slot of the lesson (tester round 2).
    optional = {sid for sid, s in slots.items() if s.get("optional") is True}

    def check_skip(w, item, question):
        uses = set(SLOT_RE.findall(f"{item.get('en', '')} {item.get('es', '')}"))
        sk = item.get("skip")
        if uses & optional and sk is None:
            rep.add(w, f"uses {sorted(uses & optional)}, which the learner may skip: give neutral words in 'skip'")
            return
        if sk is None:
            return
        if not uses & optional:
            rep.add(w, "'skip' is only for an item with a slot the learner may skip (optional)")
        if not isinstance(sk, dict) or set(sk) != {"en", "es", "say"}:
            rep.add(w, "skip has exactly en, es and say")
            return
        if SLOT_RE.findall(f"{sk['en']} {sk['es']} {sk['say']}"):
            rep.add(w, "skip has no slots")
        if str(sk["en"]).endswith("?") != question:
            rep.add(w, "skip is a question exactly when the item is one")
        check_en_text(rep, f"{w}.skip", sk["en"], n, question, heard=question)
        check_es(rep, f"{w}.skip.es", sk["es"], TEXT_LIMITS["phrase.es"])
        check_say(rep, f"{w}.skip", sk["en"], sk["say"], lexicon, seen)

    # Phrases
    phrases, used_slots, personalised, third_person, questions_at = {}, set(), 0, 0, []
    worst = worst_values(lesson, ctx)
    if not isinstance(lesson["phrases"], list) or len(lesson["phrases"]) != PHRASES:
        rep.add(where, f"phrases: exactly {PHRASES} are needed")
    for i, p in enumerate(lesson["phrases"] if isinstance(lesson["phrases"], list) else []):
        w = f"{where}: phrases[{i}]"
        if not isinstance(p, dict) or set(p) - {"skip", "reply"} != {"id", "en", "es", "say"}:
            rep.add(w, "a phrase has exactly id, en, es and say (and skip, with an optional slot; reply, on a question "
                       "from unit 3)")
            continue
        check_skip(w, p, False)
        if "reply" in p:
            # What the other person answers when the learner asks this question: the page says it in "Tu repaso" and
            # the tutor may say it in the spoken class (the owner's answer of 3 Dec 2026). A short listed line.
            r = p["reply"]
            if n < UNIT_FROM or not str(p["en"]).endswith("?"):
                rep.add(w, "reply is only for a question the learner asks, from unit 3 (session 13)")
            if not isinstance(r, dict) or set(r) != {"en", "es", "say"} or SLOT_RE.search(json.dumps(r)):
                rep.add(w, "reply has exactly en, es and say, and no slots")
            else:
                check_en_text(rep, f"{w}.reply", r["en"], n, False, heard=True)
                check_es(rep, f"{w}.reply.es", r["es"], TEXT_LIMITS["phrase.es"])
                check_say(rep, f"{w}.reply", r["en"], r["say"], lexicon, seen)
                if len(lower_tokens(r["en"])) > QUESTION_WORDS:
                    rep.add(w, f"reply: at most {QUESTION_WORDS} words")
        if p["id"] != f"p{i + 1}":
            rep.add(w, f"id must be p{i + 1}")
        phrases[p["id"]] = p
        is_question = str(p["en"]).endswith("?")
        if is_question:
            questions_at.append(i)
        check_en_text(rep, w, p["en"], n, is_question)
        check_es(rep, f"{w}.es", p["es"], TEXT_LIMITS["phrase.es"])
        check_say(rep, w, p["en"], p["say"], lexicon, seen)
        here = check_slot_use(w, p)
        used_slots.update(here)
        # "Mi plato favorito es {dish}" with "las empanadas" is wrong Spanish (tester round 2): an option after
        # "es" is singular.
        for m in re.finditer(r"\b(?:es|está|era|fue) \{([a-z]+)\}", p["es"]):
            plural = [o["es"] for o in (slots.get(m.group(1)) or {}).get("options", [])
                      if isinstance(o, dict) and re.match(r"(?:los|las|unos|unas|mis) ", str(o.get("es", "")))]
            if plural:
                rep.add(w, f"«{p['es']}» with {plural}: «es» needs a singular option (or reword the phrase)")
        if sum(1 for x in here if x not in RESERVED) > 1 or len(here) > 2:
            rep.add(w, "at most one slot of the lesson per phrase (plus one reserved slot)")
        personalised += bool(here)
        toks = en_tokens(p["en"])
        if not toks:
            continue
        words = [v.lower() for k, v in toks if k == "word"]
        kind0, first = toks[0][0], toks[0][1].lower()
        if "pron" in here and (kind0, first) != ("slot", "pron"):
            rep.add(w, "{pron} (He's, She's) opens the phrase")
        if kind0 == "slot":
            third_person += first != "thing"
            if first == "do" or (n < THIRD_PERSON_FROM and first != "thing"):
                rep.add(w, f"{p['en']!r}: a phrase opens with a slot only from session {THIRD_PERSON_FROM} "
                           f"(a person or pet the learner names, {{pron}} or {{poss}})")
            if first not in ("pron", "poss") and (len(toks) < 2 or toks[1][0] != "word"
                                                  or toks[1][1].lower() not in SUBJECT_VERBS):
                rep.add(w, f"after a name as subject only {sorted(SUBJECT_VERBS)} may follow "
                           f"(no third-person verbs such as 'likes')")
        else:
            table = QUESTION_OPENERS if is_question else STATEMENT_OPENERS
            if first in REACTION_OPENERS and not is_question and i < CORE:
                rep.add(w, f"{p['en']!r} is a reaction: it is true as an answer to someone else, so it is p4 or p5 "
                           f"(docs/course-plan.md, 2.1)")
            if table.get(first, 99) > n:
                allowed = sorted(k for k, v in table.items() if v <= n)
                rep.add(w, f"{p['en']!r}: in session {n} a {'question' if is_question else 'statement'} "
                           f"starts with one of {allowed}")
            third_person += first == "they're"
            if first == "my" and not is_question:
                verbs = {"is"} | ({"are"} if n > 1 else set()) | ({"can", "can't"} if n >= THIRD_PERSON_FROM else set()) \
                    | ({"was", "were"} if n >= 8 else set())
                if not verbs & set(words):
                    rep.add(w, f"after 'My ...' the only verbs allowed in session {n} are {sorted(verbs)} "
                               f"(no third-person verbs such as 'likes')")
                third_person += n >= THIRD_PERSON_FROM
        past = [t for t in words if t in BE_PAST or t == "didn't" or is_past_verb(t)]
        if past and not is_question:
            if kind0 != "word" or first not in OWN_PAST_OPENERS:
                rep.add(w, f"{p['en']!r}: a past phrase is about the learner and starts with I, It, We or My "
                           f"(own past, never a result)")
            elif first == "my" and any(t not in BE_PAST for t in past):
                rep.add(w, "after 'My ...' the past is only 'was' or 'were' (how it was, never a result)")
        count = sum(1 if k == "word" else slot_words(v) for k, v in toks)
        if not MIN_WORDS_IN_PHRASE <= count <= max_words(n):
            rep.add(w, f"{count} words with its longest slot value; session {n} allows "
                       f"{MIN_WORDS_IN_PHRASE} to {max_words(n)}")
        if len(fill(p["en"], worst)) > MAX_PHRASE_CHARS:
            rep.add(w, f"longer than {MAX_PHRASE_CHARS} characters with its longest slot value")

    texts = [p["en"] for p in phrases.values()]

    def has(*ws):
        return sum(bool(set(ws) & set(lower_tokens(t))) for t in texts)

    asked = len(questions_at)
    in_core = sum(1 for i in questions_at if i < CORE)
    if asked and n < 3:
        rep.add(where, f"session {n} phrases are statements; the learner asks questions from session 3")
    if asked > (QUESTIONS_FROM_UNIT_3 if n >= UNIT_FROM else 2):
        rep.add(where, f"at most {QUESTIONS_FROM_UNIT_3 if n >= UNIT_FROM else 'two'} of the five phrases are questions")
    if n < UNIT_FROM and in_core > (1 if n == 10 else 0):
        rep.add(where, "the core (p1 to p3) is made of statements"
                + (", with at most one question in session 10" if n == 10 else ""))
    must = {
        2: [(has("don't", "not", "never") >= 1, "at least one phrase with don't, not or never"),
            (has("it's", "it") >= 1, "at least one phrase with It's + adjective")],
        3: [(asked == 2, f"exactly 2 questions the learner asks (found {asked})"),
            (has("want", "can", "can't") >= 1, "at least one phrase with want, can or can't")],
        4: [(has("because") >= 1, "at least one phrase with because"),
            (has("really", "very", "too") >= 1, "at least one phrase with really, very or too")],
        5: [(third_person >= 2, "at least two phrases about the learner's own person or pet "
                                "({pron}, {poss}, a name, My ... is, They're)")],
        7: [(has("there", "there's") >= 1, "at least one phrase with There are or There's"),
            (asked >= 1, "at least one question the learner asks (When is...? How many...?)")],
        8: [(has("was", "were") >= 2, "at least two phrases with was")],
        9: [(4 <= len({t for x in texts for t in lower_tokens(x) if is_past_verb(t)}) <= 6,
             "four to six different past verbs")],
        10: [(any("did" in lower_tokens(t) and t.endswith("?") for t in texts), "at least one question with Did"),
             (has("didn't") >= 1, "at least one phrase with didn't")],
        11: [(has("going") >= 2, "at least two phrases with going to")],
    }
    for k in UNIT_3:  # unit 3, "Conversemos de verdad": asking back is the function
        must[k] = [(asked >= 1, "at least one question the learner asks (asking back is the function of unit 3)")]
    for ok, what in must.get(n, []):
        if not ok:
            rep.add(where, f"session {n} needs {what} (section 4.4)")
    for sid in slots:
        if sid not in used_slots:
            rep.add(where, f"slot {{{sid}}} is declared but no phrase uses it")
    if personalised < 2:
        rep.add(where, "at least 2 of the 5 phrases must carry a slot (the lesson has to be about the learner)")
    if generic and not {"thing", "do"} & reserved_used:
        rep.add(where, "a generic lesson uses {thing} or {do}")

    # Words
    literal = [lower_tokens(p["en"]) for p in phrases.values()]
    core_literal = literal[:CORE]
    core_slots = {s for p in list(phrases.values())[:CORE] for s in SLOT_RE.findall(p["en"])}
    lo, hi = new_words(n)
    taught, in_core_words = set(), 0

    def inside(toks, seqs):
        return any(seq[k:k + len(toks)] == toks for seq in seqs for k in range(len(seq)))

    if not isinstance(lesson["words"], list) or not lo <= len(lesson["words"]) <= hi:
        rep.add(where, f"words: session {n} teaches between {lo} and {hi} new words or chunks")
    for i, wd in enumerate(lesson["words"] if isinstance(lesson["words"], list) else []):
        w = f"{where}: words[{i}]"
        if not isinstance(wd, dict) or not {"en", "es", "say"} <= set(wd) or set(wd) - {"en", "es", "say", "note_es"}:
            rep.add(w, "a word has en, es, say and optionally note_es")
            continue
        toks = [t.lower().strip(".,?") for t in wd["en"].split()]  # "Yes, I do" is taught with its comma
        if not 1 <= len(toks) <= 3 or SLOT_RE.search(wd["en"]):
            rep.add(w, f"{wd['en']!r}: one to three words, no slots")
        via = RESERVED_WORDS.get(toks[0]) if len(toks) == 1 else None
        if via:
            if via not in reserved_used:
                rep.add(w, f"{wd['en']!r} is listed but the lesson does not use {{{via}}}")
            in_core_words += via in core_slots
        else:
            if not inside(toks, literal):
                rep.add(w, f"{wd['en']!r} does not appear in any phrase of this lesson")
            in_core_words += inside(toks, core_literal)
            taught.update(toks)
        check_es(rep, f"{w}.es", wd["es"], TEXT_LIMITS["word.es"])
        if "note_es" in wd:
            check_es(rep, f"{w}.note_es", wd["note_es"], TEXT_LIMITS["note_es"])
        check_say(rep, w, wd["en"], wd["say"], lexicon, seen)
    if in_core_words > CORE_NEW_WORDS:
        rep.add(where, f"the core (p1 to p3) carries {in_core_words} new words; the limit is {CORE_NEW_WORDS}. "
                       f"Move a phrase to p4 or p5, or teach a chunk as one piece")
    lesson["_taught"] = taught
    in_lesson = {t for seq in literal for t in seq}
    in_lesson |= {t.lower() for s in slots.values() for o in s.get("options", []) for t in o.get("en", "").split()}
    in_lesson |= {wd for wd, via in RESERVED_WORDS.items() if via in reserved_used}

    # Tip and sound
    tip = lesson["tip"]
    w = f"{where}: tip"
    if not isinstance(tip, dict) or set(tip) != {"id", "title_es", "text_es", "phrases"}:
        rep.add(w, "a tip has exactly id, title_es, text_es and phrases")
    else:
        if n not in TIPS.get(tip["id"], set()):
            rep.add(w, f"tip id {tip['id']!r} is not in the list for session {n}: "
                       f"{sorted(k for k, v in TIPS.items() if n in v)}")
        check_es(rep, f"{w}.title_es", tip["title_es"], TEXT_LIMITS["tip.title_es"])
        check_es(rep, f"{w}.text_es", tip["text_es"], TEXT_LIMITS["tip.text_es"])
        if not isinstance(tip["phrases"], list) or not 1 <= len(tip["phrases"]) <= 2 \
                or any(p not in phrases for p in tip["phrases"]):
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
        if not isinstance(snd["words"], list) or not 1 <= len(snd["words"]) <= 3:
            rep.add(w, "words: one to three examples")
        for j, ex in enumerate(snd["words"] if isinstance(snd["words"], list) else []):
            if not isinstance(ex, dict) or set(ex) != {"en", "say"}:
                rep.add(f"{w}.words[{j}]", "an example has exactly en and say")
                continue
            if ex["en"].lower() not in in_lesson:
                rep.add(f"{w}.words[{j}]", f"{ex['en']!r} is not a word of this lesson")
            check_say(rep, f"{w}.words[{j}]", ex["en"], ex["say"], lexicon, seen)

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

    # Exercises
    exs = lesson["exercises"]
    covered, per_phrase = set(), {}
    if not isinstance(exs, list) or not EXERCISES[0] <= len(exs) <= EXERCISES[1]:
        rep.add(where, f"exercises: between {EXERCISES[0]} and {EXERCISES[1]} are needed")
    for i, ex in enumerate(exs if isinstance(exs, list) else []):
        w = f"{where}: exercises[{i}]"
        kind_, pid = ex.get("type"), ex.get("phrase")
        if kind_ not in EXERCISE_TYPES:
            rep.add(w, f"type must be one of {sorted(EXERCISE_TYPES)}")
            continue
        if pid not in phrases:
            rep.add(w, f"phrase {pid!r} is not in this lesson")
            continue
        covered.add(pid)
        per_phrase[pid] = per_phrase.get(pid, 0) + 1
        if kind_ == "fill_gap":
            if set(ex) != {"type", "phrase", "gap", "options"}:
                rep.add(w, "fill_gap has exactly type, phrase, gap and options")
                continue
            words = lower_tokens(phrases[pid]["en"])
            opts = [str(o).lower() for o in ex["options"]]
            if str(ex["gap"]).lower() not in words:
                rep.add(w, f"gap {ex['gap']!r} is not a fixed word of {phrases[pid]['en']!r}")
            if len(opts) != 3 or len(set(opts)) != 3 or str(ex["gap"]).lower() not in opts:
                rep.add(w, "options: exactly three different words, one of them the gap")
            unknown = [o for o in opts if o not in {t for seq in literal for t in seq}]
            if unknown:
                rep.add(w, f"options {unknown} are not words of this lesson's phrases")
        elif set(ex) != {"type", "phrase"}:
            rep.add(w, f"{kind_} has exactly type and phrase")
        if kind_ == "order_words" and len(en_tokens(phrases[pid]["en"])) < 3:
            rep.add(w, "order_words needs a phrase with at least three pieces")
    if isinstance(exs, list) and exs and len({ex.get("type") for ex in exs}) < 3:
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
    for i, q in enumerate(dia if isinstance(dia, list) else []):
        w = f"{where}: dialogue[{i}]"
        if not isinstance(q, dict) or set(q) - {"skip"} != {"id", "en", "es", "say", "answer", "keywords"}:
            rep.add(w, "a question has exactly id, en, es, say, answer and keywords (and skip, with an optional slot)")
            continue
        check_skip(w, q, True)
        if q["id"] != f"q{i + 1}":
            rep.add(w, f"id must be q{i + 1}")
        check_en_text(rep, w, q["en"], n, True, heard=True)
        check_es(rep, f"{w}.es", q["es"], TEXT_LIMITS["phrase.es"])
        check_say(rep, w, q["en"], q["say"], lexicon, seen)
        check_slot_use(w, q)
        toks = en_tokens(q["en"])
        heard_openers = {k: min(v, HEARD_EARLY.get(k, v)) for k, v in QUESTION_OPENERS.items()}
        if toks and (toks[0][0] != "word" or heard_openers.get(toks[0][1].lower(), 99) > n):
            rep.add(w, f"in session {n} a question starts with one of "
                       f"{sorted(k for k, v in heard_openers.items() if v <= n)}")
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
        rep.add(where, "session 1 has no review")
    if n > 1 and (not isinstance(review, list) or not REVIEW[0] <= len(review) <= REVIEW[1]):
        rep.add(where, f"review: from session 2, a lesson revisits {REVIEW[0]} to {REVIEW[1]} earlier phrases")
    if ctx.handoff:
        worst_es = worst_values_es(lesson, ctx)
        text, _ = build_handoff(ctx.handoff, "beginner",
                                [pair(sentence(p["en"], worst), sentence(p["es"], worst_es)) for p in phrases.values()],
                                "W" * 30, "W" * 120, {"title": "W" * 80, "ok": 5, "total": 5, "comment": "W" * 200},
                                [WORST_PAIR] * 2, "W" * 200, **WORST_EXTRA, answers=lesson_answers(lesson, worst))
        if len(text) > ctx.handoff["max_chars"]:
            rep.add(where, f"the hand-off is {len(text)} characters in the worst case, after every cut; the limit "
                           f"is {ctx.handoff['max_chars']}. Shorten the phrases or the slot options")
    if str(lesson["topic"]).startswith(GENERATED_PREFIX):
        check_assumed_life(rep, where, lesson)
    return True


def check_topic(rep, topic, lessons, ctx, complete):
    """Checks that need the other lessons of the same topic. lessons: session -> (lesson, where)."""
    known, slot_defs, sounds = set(), {}, {}
    entry = ctx.topics.get(topic) or {}
    depth = entry.get("sessions", SESSIONS)
    by_id = {les["id"]: les for les, _ in lessons.values()}
    note = rep.add if complete else rep.wait
    writes = lambda k: bool(entry.get("fallback")) or (strand_of(k) == "life") == (entry.get("kind") == "life")
    if complete:
        missing = [s for s in range(1, depth + 1) if s not in lessons]
        if missing:
            rep.add(f"topic {topic}", f"sessions {missing} are missing; the topic goes from 1 to {depth}")
        # A unit is written whole for the topic's strand (the fallback writes both strands).
        for u in sorted({unit_of(k) for k in lessons if k >= UNIT_FROM}):
            gone = [k for k in unit_sessions(u) if k <= WRITTEN_UNTIL and writes(k) and k not in lessons]
            if gone:
                rep.add(f"topic {topic}", f"unit {u} is started but sessions {gone} are missing")
    # From unit 3 each strand stands on its own: a learner meets the topic strand in one topic and the life strand
    # in another, so a lesson may count only on the sessions 1 to 12 they walked and on earlier lessons of its own
    # strand. A three-session topic's learners walked sessions 4 to 12 in daily-life (ctx.walked).
    strand_known, phrases_seen = {"topic": set(), "life": set()}, {}
    for n in sorted(lessons):
        lesson, where = lessons[n]
        strand = strand_of(n)
        if strand is None:
            gaps, have = [s for s in range(1, n) if s not in lessons and s not in CHECKPOINTS], known
        else:
            gaps = [s for s in range(1, depth + 1) if s not in lessons and s not in CHECKPOINTS] \
                + [s for s in range(UNIT_FROM, n) if strand_of(s) == strand and writes(s) and s not in lessons]
            have = known | strand_known[strand]
            if entry.get("fallback"):
                # The fallback's later lessons are met by learners of every topic, who walked only daily-life 4 to 12
                # (a three-session topic) before them: they may not count on daily-life 1 to 3.
                have = (ctx.walked or set()) | strand_known[strand]
            if depth < SESSIONS and not entry.get("fallback"):
                have = have | (ctx.walked or set())
                if ctx.walked is None:
                    gaps.append("daily-life 4 to 12")
        if lesson["kind"] == "checkpoint":
            for field, key, part in (("review", "phrase", "phrases"), ("dialogue", "question", "dialogue")):
                for i, r in enumerate(lesson.get(field) or []):
                    if not isinstance(r, dict) or not re.fullmatch(re.escape(topic) + r"-\d+", str(r.get("lesson"))):
                        continue
                    src = by_id.get(r["lesson"])
                    if src is None:
                        note(f"{where}: {field}[{i}]", f"{r['lesson']} is not written yet")
                    elif src["kind"] == "lesson" and r.get(key) not in {x["id"] for x in src[part]}:
                        rep.add(f"{where}: {field}[{i}]", f"{r['lesson']} has no {key} {r.get(key)!r}")
            continue
        # Vocabulary: every fixed word of a phrase is taught here or earlier in the topic.
        taught = lesson.pop("_taught", set())
        for i, p in enumerate(lesson["phrases"]):
            proper = proper_noun_positions(p["en"])
            for j, (k, v) in enumerate(en_tokens(p["en"])):
                tok = v.lower()
                if k == "slot" or j in proper or tok == "i" or tok.isdigit():
                    continue
                if tok not in taught and tok not in have:
                    msg = (f"'{v}' is not in 'words' of this lesson or an earlier one of the topic: "
                           f"every word the learner says is taught")
                    if gaps:
                        rep.wait(f"{where}: phrases[{i}]", msg + f" (sessions {gaps} are not written yet)")
                    else:
                        rep.add(f"{where}: phrases[{i}]", msg)
        for i, wd in enumerate(lesson["words"]):
            if isinstance(wd, dict) and wd.get("en") and all(t.lower().strip(".,?") in have for t in wd["en"].split()):
                rep.add(f"{where}: words[{i}]", f"{wd['en']!r} was already taught in an earlier lesson of {topic}; "
                                                f"'words' lists new words only")
        if strand is None:
            known |= taught
        else:
            strand_known[strand] |= taught
            options = {t.lower() for sl in lesson["slots"] for o in sl.get("options", []) for t in str(o.get("en", "")).split()}
            for i, p in enumerate(lesson["phrases"]):
                # The other person's answer is heard, not said: the words of the lesson, plus at most two new ones.
                if isinstance(p.get("reply"), dict):
                    new = sorted({t for t in lower_tokens(str(p["reply"].get("en", "")))
                                  if t not in taught | have | options and t != "i"})
                    if len(new) > 2:
                        rep.add(f"{where}: phrases[{i}].reply", f"{new} are not words of the learner: a reply uses "
                                                                f"taught words and at most two new ones")
                # A spiral re-uses words, not sentences (docs/course-plan.md, 4.3).
                same = phrases_seen.get(str(p.get("en", "")).lower())
                if same:
                    rep.add(f"{where}: phrases[{i}]", f"{p['en']!r} is already a phrase of {same}: a later unit "
                                                      f"re-uses words, not whole sentences")
        for p in lesson["phrases"]:
            phrases_seen.setdefault(str(p.get("en", "")).lower(), lesson["id"])
        for s in lesson["slots"]:
            prev = slot_defs.get(s.get("id"))
            if prev is not None and prev != s:
                rep.add(where, f"slot {{{s.get('id')}}} differs from the same slot in an earlier lesson of {topic}; "
                               f"a slot keeps one definition so the learner's answer stays valid")
            slot_defs[s.get("id")] = s
        sid = isinstance(lesson["sound"], dict) and lesson["sound"].get("id")
        if sid in sounds:
            rep.add(where, f"sound '{sid}' was already the sound of session {sounds[sid]} of {topic}")
        sounds[sid] = n
        for i, r in enumerate(lesson.get("review", []) or []):
            w = f"{where}: review[{i}]"
            if not isinstance(r, dict) or set(r) != {"lesson", "phrase"}:
                rep.add(w, "a review entry has exactly lesson and phrase")
                continue
            m = re.fullmatch(re.escape(topic) + r"-(\d+)", str(r["lesson"]))
            if not m or not int(m.group(1)) < n or int(m.group(1)) in CHECKPOINTS:
                rep.add(w, f"{r['lesson']!r} is not an earlier lesson of {topic}")
            elif strand and strand_of(int(m.group(1))) not in (None, strand):
                rep.add(w, f"{r['lesson']!r} is in the other strand: the learner may have taken it in another topic")
            elif r["lesson"] not in by_id:
                note(w, f"{r['lesson']} is not written yet")
            elif r["phrase"] not in {p["id"] for p in by_id[r["lesson"]]["phrases"]}:
                rep.add(w, f"{r['lesson']} has no phrase {r['phrase']!r}")
            if r["phrase"] not in [f"p{k + 1}" for k in range(CORE)]:
                rep.add(w, f"review names core phrases only (p1 to p{CORE}): a learner at three phrases never "
                           f"learned {r['phrase']!r}")


class VariantReport:
    """Collects the problems of a lesson as one gate answer gets it, marked with that answer."""
    def __init__(self, rep, vid):
        self.rep, self.vid = rep, vid

    def add(self, where, msg):
        self.rep.add(f"[variant {self.vid}] {where}", msg)

    def wait(self, where, msg):
        self.rep.wait(f"[variant {self.vid}] {where}", msg)


def check_variants(rep, topic, lessons, ctx):
    """Every variant wording is a whole lesson and a whole topic for the learner who gets it: the lessons of the
    topic are rebuilt as that learner reads them and go through the same checks. lessons: session -> (lesson, where)."""
    for vid in gate_variants(ctx.topics.get(topic)):
        if not any(vid in (lesson.get("variants") or {}) for lesson, _ in lessons.values()):
            continue
        vrep, built = VariantReport(rep, vid), {}
        for n, (lesson, where) in lessons.items():
            copy = apply_variant(lesson, vid)
            copy.pop("_taught", None)
            if check_lesson(vrep, ROOT / where, copy, ctx):
                built[n] = (copy, where)
        check_topic(vrep, topic, built, ctx, False)


# ---------- Output helpers ----------
def render_lesson(lesson, ctx, by_id):
    print(f"\n=== {lesson['id']} ({lesson['kind']}): {lesson['title_es']} ===")
    if lesson["kind"] == "checkpoint":
        for field, key, part in (("review", "phrase", "phrases"), ("dialogue", "question", "dialogue")):
            for r in lesson[field]:
                src = by_id.get(r["lesson"])
                item = next((x for x in src[part] if x["id"] == r[key]), None) if src else None
                text = sentence(item["en"], sample_values(src, ctx)) if item else "(not written yet)"
                print(f"  {r['lesson']} {r[key]}  {text}")
        show_prompt(lesson, ctx, by_id, quiet=True)
        return
    slots = {s["id"]: s for s in lesson["slots"]}

    def show(p, vals_for):
        print(f"  {p['id']}  {sentence(p['en'], vals_for('en'))}\n      {sentence(p['es'], vals_for('es'))}"
              f"\n      {fill(p['say'], vals_for('say'))}")

    for p in lesson["phrases"]:
        used = SLOT_RE.findall(p["en"])
        own = next((s for s in used if s in slots and slots[s].get("options")), None)
        people = ["he", "she"] if {"pron", "poss"} & set(used) else ["he"]
        rows = ctx.rows if {"thing", "do"} & set(used) else [None]
        for row in rows:
            for person in people:
                for o in (slots[own]["options"] if own else [None]):
                    def vals_for(field, o=o, row=row, person=person):
                        vals = sample_values(lesson, ctx, field, row, person)
                        if o:
                            vals[own] = o[field]
                        return vals
                    show(p, vals_for)
    for q in lesson["dialogue"]:
        print(f"  {q['id']}  {sentence(q['en'], sample_values(lesson, ctx))}  ->  {q['answer']}\n      "
              f"{sentence(q['es'], sample_values(lesson, ctx, 'es'))}\n      "
              f"{fill(q['say'], sample_values(lesson, ctx, 'say'))}")
    print("  hunt: " + "; ".join(f"{h['en']} = {h['es']} [{h['say']}]" + (" (heard)" if h.get("heard") else "")
                                 for h in lesson["hunt"]))
    show_prompt(lesson, ctx, by_id, quiet=True)


def show_prompt(lesson, ctx, by_id, quiet=False):
    if not ctx.handoff:
        return
    topic = ctx.topics.get(lesson["topic"], {})
    label = f"{topic.get('name_es', lesson['topic'])}, {class_where(lesson['lesson'])}: {lesson['title_es']}"
    week = "Tuve inglés 4 días. Reconocí una palabra mía en un video."
    later = dict(last={"title": "La clase anterior", "ok": 4, "total": 5,
                       "comment": "Dijiste muy claro tu equipo favorito; practica la palabra driver."},
                 review=["I like Formula 1. = Me gusta la Fórmula 1.", "My favorite team is Ferrari. = Mi equipo favorito es Ferrari."],
                 week=week, about="Soy mecánico y me gusta la Fórmula 1", facts=["Háblame en femenino.", "Trátame de tú."])
    if lesson["kind"] == "checkpoint":
        phrases = []
        for r in lesson["review"][: ctx.handoff["limits"]["checkpoint_phrases"]]:
            src = by_id.get(r["lesson"])
            item = next((x for x in src["phrases"] if x["id"] == r["phrase"]), None) if src else None
            phrases.append(pair(sentence(item["en"], sample_values(src, ctx)), sentence(item["es"], sample_values(src, ctx, "es")))
                           if item else "(not written yet)")
        cases = {"checkpoint": ("checkpoint", dict(last=later["last"], week=week))}
    else:
        phrases = [pair(sentence(p["en"], sample_values(lesson, ctx)), sentence(p["es"], sample_values(lesson, ctx, "es")))
                   for p in lesson["phrases"]]
        two_taps = dict(later, last={"title": "La clase anterior", "how": "mas-o-menos",
                                     "hard": "My favorite driver is Alex."})
        cases = {"first class": ("beginner", dict(last=None)), "later class": ("beginner", later),
                 "later class, two taps": ("beginner", two_taps)}
        cases["first class"][1].update(about=later["about"], facts=later["facts"])
        for _, extra in cases.values():
            extra["answers"] = lesson_answers(lesson, sample_values(lesson, ctx))
    for case, (template, extra) in cases.items():
        text, cuts = build_handoff(ctx.handoff, template, phrases, "Camila", label, **extra)
        url = ctx.handoff["url"] + urllib.parse.quote(text, safe="")
        print(f"  hand-off, {case}: {len(text)} characters, link {len(url)} bytes, cuts {cuts or 'none'}")
        if not quiet:
            print("-" * 72 + "\n" + text + "\n" + "-" * 72)


def catalogue_table(cat):
    print("| id | Kind | Sessions | Spanish name | Search (English) | Keywords |\n|---|---|---|---|---|---|")
    for t in cat["topics"]:
        fb = " (fallback)" if t.get("fallback") else ""
        kws = ", ".join(t["keywords"]) or "from `content/interests.json`"
        print(f"| `{t['id']}`{fb} | {t['kind']} | {t['sessions']} | {t['emoji']} {t['name_es']} | "
              f"{'; '.join(t['search_en'])} | {kws} |")


def load(rep, path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        rep.add(str(path.relative_to(ROOT)), "file not found")
    except json.JSONDecodeError as e:
        rep.add(str(path.relative_to(ROOT)), f"not valid JSON: {e}")
    return None


def load_lexicon(rep):
    """The shared lexicon plus one optional file per batch of authors (content/lexicon/<batch>.json)."""
    lexicon, origin = {}, {}
    files = [CONTENT / "say-lexicon.json"] + sorted((CONTENT / "lexicon").glob("*.json"))
    for path in files:
        where = str(path.relative_to(ROOT))
        data = load(rep, path)
        if data is None:
            continue
        if not isinstance(data, dict) or not isinstance(data.get("words"), dict):
            rep.add(where, 'a lexicon file holds {"format": 2, "words": {...}}')
            continue
        for word, value in data["words"].items():
            forms = value if isinstance(value, list) else [value]
            for form in forms:
                problem = say_token_problem(form) if isinstance(form, str) else "must be text"
                if problem:
                    rep.add(where, f"'{word}' -> '{form}': {problem}")
            if (word != word.lower() and not word.isupper()) or " " in word:
                rep.add(where, f"'{word}' must be one lower-case word (or all capitals, for an abbreviation like IT)")
            if word in lexicon and lexicon[word] != value:
                rep.add(where, f"'{word}' is {value!r} here and {lexicon[word]!r} in {origin[word]}; "
                               f"the shared lexicon wins, and two batches must agree")
            lexicon.setdefault(word, value)
            origin.setdefault(word, where)
    return lexicon


def main(argv=None):
    ap = argparse.ArgumentParser(description="Validate the lesson content (docs/content-spec.md).")
    ap.add_argument("--complete", nargs="*", metavar="TOPIC")
    ap.add_argument("--render", nargs="?", const="", metavar="ID")
    ap.add_argument("--prompt", metavar="LESSON_ID")
    ap.add_argument("--match", metavar="TEXT")
    ap.add_argument("--write-index", action="store_true")
    ap.add_argument("--catalogue-table", action="store_true")
    args = ap.parse_args(argv)

    rep = Report()
    cat = load(rep, CONTENT / "catalogue.json")
    handoff = load(rep, CONTENT / "handoff.json")
    interests = load(rep, CONTENT / "interests.json")
    lexicon = load_lexicon(rep)
    owner = {}
    topics = check_catalogue(rep, cat, owner) if cat else {}
    if handoff and not check_handoff(rep, handoff):
        handoff = None
    ctx = Context(topics, interests, lexicon, handoff)
    if isinstance(interests, dict):
        check_interests(rep, interests, owner, lexicon, ctx.seen)

    if args.match is not None and cat:
        found = match_topics(args.match, cat)
        rows = match_interests(args.match, interests) if isinstance(interests, dict) else []
        print("topics:", found or "none")
        print("interests (generic topic):", rows or "none")
        if not found and not rows:
            print("nothing matched: the site shows the topic picker")
        return 0
    if args.catalogue_table and cat:
        catalogue_table(cat)
        return 0

    by_topic, valid = {}, []
    files = sorted((CONTENT / "lessons").glob("*.json"))
    if not files:
        rep.add("content/lessons", "no lesson files found")
    for path in files:
        lesson = load(rep, path)
        if lesson is not None and check_lesson(rep, path, lesson, ctx):
            by_topic.setdefault(lesson["topic"], {})[lesson["lesson"]] = (lesson, str(path.relative_to(ROOT)))
            valid.append(lesson)
    fallback = next((t for t, e in topics.items() if e.get("fallback")), "daily-life")
    walked = [les.get("_taught", set()) for k, (les, _) in by_topic.get(fallback, {}).items() if 4 <= k <= SESSIONS]
    ctx.walked = set().union(*walked) if walked else None
    for topic, lessons in sorted(by_topic.items()):
        check_topic(rep, topic, lessons, ctx, args.complete is not None and (not args.complete or topic in args.complete))
        check_variants(rep, topic, lessons, ctx)
    if args.complete is not None:  # nobody runs out: the fallback has every session of every unit a topic started
        started = {unit_of(k) for ls in by_topic.values() for k in ls if k >= UNIT_FROM}
        gone = [k for u in sorted(started) for k in unit_sessions(u) if k <= WRITTEN_UNTIL and k not in by_topic.get(fallback, {})]
        if gone:
            rep.add(f"topic {fallback}", f"sessions {gone} are missing: the fallback has every class of a unit that "
                                         f"any topic has started")
    if isinstance(interests, dict) and cat:
        row_ids = {r.get("id") for r in interests.get("rows") or [] if isinstance(r, dict)}
        for t in cat.get("topics") or []:
            for row in gate_rows(t):
                if row not in row_ids:
                    rep.add("content/catalogue.json", f"gate of {t.get('id')}: {row!r} is not a row of content/interests.json")
    for topic in args.complete or []:
        if topic not in by_topic:
            rep.add(f"topic {topic}", "no valid lesson of this topic was found")
    for word, forms in sorted(ctx.seen.items()):
        if len(forms) > 1:
            detail = "; ".join(f"'{f}' in {w}" for f, w in forms.items())
            rep.add("respelling", f"'{word}' is respelled in different ways: {detail}. Pick one for all lessons")

    for p in rep.pending:
        print("PENDING " + p)
    if rep.errors:
        for e in rep.errors:
            print("ERROR " + e, file=sys.stderr)
        print(f"\n{len(rep.errors)} problem(s) in {len(files)} lesson file(s).", file=sys.stderr)
        return 1

    by_id = {x["id"]: x for x in valid}
    if args.prompt:
        lesson = by_id.get(args.prompt)
        if lesson is None:
            print(f"no lesson {args.prompt!r}", file=sys.stderr)
            return 1
        show_prompt(lesson, ctx, by_id)
    if args.render is not None:
        for lesson in valid:
            if lesson["id"].startswith(args.render):
                render_lesson(lesson, ctx, by_id)
    if args.write_index:
        index = {"format": FORMAT, "lessons": {t: sorted(ls) for t, ls in sorted(by_topic.items())}}
        (CONTENT / "index.json").write_text(json.dumps(index, indent=2) + "\n", encoding="utf-8")
        print("wrote content/index.json")
    waiting = f", {len(rep.pending)} pending" if rep.pending else ""
    print(f"OK: {len(files)} lesson file(s), {len(topics)} catalogue topics, {len(ctx.rows)} interests, "
          f"{len(lexicon)} lexicon words{waiting}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

"""What a learner's interest becomes before anything else sees it: a short key, or nothing.

Shared by the API (backend/app.py) and the lesson generator (backend/generator/). Standard library only.
docs/lesson-generator.md explains the rules.

  request_key(text=None, row=None) -> (key, label) or (None, reason)
      row: an id of content/interests.json, already matched by the page: the key is "row:<id>".
      text: what the learner wrote when nothing matched. One short clause is kept (at most four words, letters
      only), after "me gusta", "soy", articles and the like are taken off; anything longer, anything on the
      block list, and anything that is about learning English itself is refused. The key is that clause
      lower case, without accents, with a plural "s" dropped; the label keeps the learner's accents.
  sign(key, *parts) / verify(key, sig, *parts): HMAC-SHA256 for the owner's withdraw link and the ids of reported
      requests (backend/app.py, request_id).
  stale(job): a published generated topic the owner approved to be written again under the current rules.
"""
import hashlib
import hmac
import re
import unicodedata

MAX_WORDS = 4
MAX_CHARS = 40
ROW_RE = re.compile(r"[a-z][a-z0-9]*(-[a-z0-9]+)*")

# Lead-ins a learner writes before the interest itself ("me gusta mucho la astronomía").
LEAD = re.compile(
    r"^(?:(?:a mi |yo )?(?:me gusta|me gustan|me encanta|me encantan|me interesa|me interesan|me apasiona|me apasionan"
    r"|amo|adoro|disfruto|prefiero|soy fan de|soy fanatico de|soy fanatica de|mi pasion es|mi hobby es|mi pasatiempo es"
    r"|mis hobbies son|mi tema es|trabajo en|trabajo como|trabajo de|soy|estudio|hago|practico)\s+)+")
FILLER = {"el", "la", "los", "las", "un", "una", "unos", "unas", "mi", "mis", "mucho", "muchisimo", "harto", "bastante",
          "tambien", "de", "del", "a", "al", "en", "lo", "que", "todo", "toda", "todos", "todas"}
# Never a topic: not a hobby, job or interest, or not something a class for beginners should be about.
# Matched against whole words of the key (a trailing * matches the start of a word).
BLOCKED = [
    # learning English is what the site is for, not a topic
    "ingles", "english", "idioma*", "aprender",
    # sexual
    "sex*", "porno*", "porn", "erotic*", "desnud*", "fetich*", "onlyfans", "prostitu*", "stripper*", "xxx",
    # drugs, weapons, violence, crime. Whole words where a stem would catch a hobby or a job: "armar maquetas",
    # "la armada", "bombero", "robótica" are not blocked. The history of wars is an interest (docs/lesson-generator.md).
    "droga*", "marihuana", "cocaina", "pasta base", "weed", "porro*", "arma", "armas", "armamento*", "pistola*",
    "fusil*", "bomba", "bombas", "explosiv*", "matar", "asesin*", "violencia", "tortura*", "robar", "robo", "robos",
    "hackear", "estafa*", "apuesta*", "casino*", "terroris*", "suicid*", "autolesion*",
    # hate and politics
    "nazi*", "racis*", "odio", "politica", "partido politico", "religion",
    # alcohol and tobacco as a pastime of their own
    "borrach*", "emborrach*", "fumar", "tabaco",
]
STRIP_S = re.compile(r"(?<=[a-z]{4})s$")   # "plantas" -> "planta"; short words keep theirs ("gas", "tres")


def fold(text):
    """Lower case, without accents, every run of non-letters as one space."""
    t = unicodedata.normalize("NFD", str(text).lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", " ", t).strip()


def _blocked(folded):
    padded = f" {folded} "
    for b in BLOCKED:
        if (b.endswith("*") and f" {b[:-1]}" in padded) or (not b.endswith("*") and f" {b} " in padded):
            return True
    return False


def _clauses(text):
    """The learner's text cut where a new idea starts: punctuation and the word "y"."""
    for part in re.split(r"[.,;:!?¡¿()\n]+|\s+y\s+|\s+e\s+|\s+o\s+", str(text)):
        part = part.strip()
        if part:
            yield part


def request_key(text=None, row=None):
    if row is not None:
        row = str(row)
        return ("row:" + row, None) if ROW_RE.fullmatch(row) and len(row) <= 40 else (None, "bad_row")
    if not isinstance(text, str) or not text.strip():
        return None, "empty"
    for clause in _clauses(text[:300]):
        low = re.sub(r"\s+", " ", clause.lower()).strip()
        folded = fold(low)
        if not folded:
            continue
        if _blocked(folded):
            return None, "blocked"
        rest = LEAD.sub("", folded + " ").strip()
        words = [w for w in rest.split() if w not in FILLER]
        if not words:
            continue
        if len(words) > MAX_WORDS or any(not w.isalpha() for w in words):
            return None, "not_an_interest"
        key = " ".join(STRIP_S.sub("", w) for w in words)
        if len(key) > MAX_CHARS or len(key) < 3:
            return None, "not_an_interest"
        # The label: the words after the lead-in as the learner wrote them, with their accents ("observación de aves").
        orig = re.findall(r"[a-z0-9ñáéíóúü]+", low)
        lead = len(folded.split()) - len(rest.split())
        tail = orig[lead:] if len(orig) == len(folded.split()) else []
        while tail and fold(tail[0]) in FILLER:
            tail = tail[1:]
        label = " ".join(tail) if tail else " ".join(words)
        return key, label[:MAX_CHARS + 10]
    return None, "not_an_interest"


# The rules a generated topic is written under. Each job records the version it was written with (none: 1).
#   1: the first rules (3 Dec 2026).
#   2: lessons are about liking the topic or being interested in it, never a life the learner did not describe.
# A topic published under an older version is written again only when it is listed in REGENERATE (each one is a
# paid generation the owner approved) and a learner reports its interest; until the new set is published the old
# one stays on the site. Topics not listed keep the version they were written with.
GEN_VERSION = 2
REGENERATE = frozenset({"gen-beekeeping"})


def stale(job):
    return (isinstance(job, dict) and job.get("state") == "ready" and job.get("topic") in REGENERATE
            and int(job.get("version", 1)) < GEN_VERSION)


def sign(key, *parts):
    k = key if isinstance(key, bytes) else str(key).encode()
    return hmac.new(k, "|".join(str(p) for p in parts).encode(), hashlib.sha256).hexdigest()


def verify(key, sig, *parts, size=64):
    """True when sig is the first `size` hex digits of sign(key, *parts). Compared as bytes: a forged signature with a
    character outside ASCII is a mismatch, never an error."""
    return isinstance(sig, str) and hmac.compare_digest(sign(key, *parts)[:size].encode(), sig.encode())

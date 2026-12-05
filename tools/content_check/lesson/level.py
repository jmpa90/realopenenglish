"""The level of a lesson's new words ("words") against the CEFR-J Wordlist (data/cefrj-wordlist.tsv; source,
citation and terms in data/README.md).

docs/course-plan.md, section 1: units 1 to 8 work at A1 and units 9 to 12 reach the first edges of A2. A new word
may sit one level above its unit's target, because a learner's own interest brings its own words: up to A2 in
units 1 to 8, up to B1 in units 9 to 12. A word the list puts higher is a warning in units 1 to 3 (written
before this rule) and an error from unit 4 on, unless the author recorded it with a reason under "above_level" in a
file of content/lexicon/. Words the list does not have (names, the vocabulary of a trade) are counted, not judged.
Without the data file the rule is silent; the lesson generator's worker packs it with its terms."""
import json
import re
from pathlib import Path

from .. import paths
from ..forms import lemmas
from ..limits import RESERVED_WORDS, unit_of
from ..registry import lesson_rule

DATA = Path(__file__).resolve().parent.parent / "data" / "cefrj-wordlist.tsv"
LEVELS = ["A1", "A2", "B1", "B2"]
ENFORCED_FROM_UNIT = 4

# Words the course's own grammar rows prescribe (docs/content-spec.md, 4.4) that the list puts above the ceiling.
SPINE = {"sometimes": "the frequency word of session 2 (spec 4.4); the list has it at B1 beside always and never at A1"}

_levels = None
_allowed = {}


def ceiling(unit):
    """The highest level a new word of this unit may have."""
    return "A2" if unit <= 8 else "B1"


def levels():
    """{word: level} from the vendored list; {} when the file is not there."""
    global _levels
    if _levels is None:
        _levels = {}
        if DATA.is_file():
            for line in DATA.read_text(encoding="utf-8").splitlines():
                word, _, level = line.partition("\t")
                _levels[word] = level
    return _levels


def level_of(token, known=None):
    """The level of a word as a lesson writes it, or None when the list does not have it. A regular form has the
    level of its headword ("teams" -> team), a contraction that of its first part ("I'm" -> I), a hyphenated word
    the highest of its parts."""
    known = levels() if known is None else known
    token = token.lower().replace("’", "'").strip(".,?!")
    found = [known[c] for c in lemmas(token) + [token.split("'")[0]] if c in known]
    if found:
        return min(found, key=LEVELS.index)
    parts = [p for p in token.split("-") if p]
    if len(parts) > 1:
        each = [level_of(p, known) for p in parts]
        return None if None in each else max(each, key=LEVELS.index)
    return None


def allowed_above():
    """{word: reason} from "above_level" of every file of content/lexicon/ (read again when CONTENT moves)."""
    folder = paths.CONTENT / "lexicon"
    if folder not in _allowed:
        out = {}
        for path in sorted(folder.glob("*.json")):
            try:
                data = json.loads(path.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                continue  # the lexicon loader reports it
            for word, reason in (data.get("above_level") or {}).items() if isinstance(data, dict) and isinstance(data.get("above_level"), dict) else []:
                out[word.lower()] = (reason, str(path.relative_to(paths.ROOT)))
        _allowed.clear()
        _allowed[folder] = out
    return _allowed[folder]


def check_allowances(rep):
    """Every "above_level" entry is one lower-case word with a reason in words."""
    for word, (reason, where) in sorted(allowed_above().items()):
        if not re.fullmatch(r"[a-z]+(['-][a-z]+)*", word) or not isinstance(reason, str) or len(reason.split()) < 3:
            rep.add(where, f"above_level: '{word}' must be one lower-case word with its reason in a few words")


@lesson_rule(55)
def rule_level(st):
    known = levels()
    if not known or not isinstance(st.lesson.get("words"), list):
        return
    unit, stats = unit_of(st.n), st.ctx.__dict__.setdefault("level_stats", {"checked": 0, "unknown": 0, "flagged": 0, "allowed": 0})
    top = ceiling(unit)
    for i, wd in enumerate(st.lesson["words"]):
        if not isinstance(wd, dict) or not isinstance(wd.get("en"), str):
            continue
        for token in wd["en"].split():
            token = token.lower().strip(".,?!")
            if not token or token in RESERVED_WORDS:
                continue
            level = level_of(token, known)
            if level is None:
                stats["unknown"] += 1
                continue
            stats["checked"] += 1
            if LEVELS.index(level) <= LEVELS.index(top):
                continue
            if token in SPINE:
                continue
            if token in allowed_above():
                stats["allowed"] += 1
                continue
            stats["flagged"] += 1
            msg = (f"'{token}' is {level} in the CEFR-J Wordlist and unit {unit} teaches new words up to {top}: use an "
                   f"easier word, or record it with its reason under \"above_level\" in your content/lexicon/ file "
                   f"if it is the topic's own word")
            (st.rep.add if unit >= ENFORCED_FROM_UNIT else st.rep.warn)(f"{st.where}: words[{i}]", msg)

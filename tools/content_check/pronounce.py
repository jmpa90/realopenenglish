"""Respellings against CMUdict (docs/content-spec.md, section 3.3): the stressed syllable and the class of each
vowel. Warnings only: the dictionary knows American pronunciation, not what a Spanish reader makes of a
spelling, so a flag is a question for the author, not a verdict.

The data is data/cmudict-subset.txt.gz: the entries of the CMU Pronouncing Dictionary for the words this course
can meet (data/README.md: source, licence, how it is rebuilt). Without the file the check is silent; the lesson
generator's worker packs it with its licence (tools/build_worker.py)."""
import gzip
import re
from pathlib import Path

DATA = Path(__file__).resolve().parent / "data" / "cmudict-subset.txt.gz"

# What section 3.3 writes for each vowel of CMUdict. "*" is the weak vowel: any one Spanish vowel, because it
# is written with the letter it is spelled with.
ANY = {"a", "e", "i", "o", "u"}
VOWEL_SAY = {
    "IY": {"ii", "i"}, "IH": {"i"}, "EY": {"ei"}, "EH": {"e"}, "AE": {"a"}, "AA": {"a"}, "AH": {"a"},
    "AO": {"o"}, "OW": {"ou"}, "UW": {"u"}, "UH": {"u"}, "AY": {"ai"}, "AW": {"au"}, "OY": {"oi"}, "ER": {"e"},
}
WEAK = {"AH", "IH", "ER", "UH"}         # without the main stress these are the weak vowel
NUCLEI = {"a", "e", "i", "o", "u", "ii", "ai", "ei", "oi", "au", "ou"}

_dict = None


def cmudict():
    """{word: [[phone, ...], ...]} from the vendored subset; {} when the file is not there."""
    global _dict
    if _dict is None:
        _dict = {}
        if DATA.is_file():
            with gzip.open(DATA, "rt", encoding="utf-8") as f:
                for line in f:
                    word, _, variants = line.rstrip("\n").partition("\t")
                    _dict[word] = [v.split() for v in variants.split("|")]
    return _dict


def vowels_of(phones):
    """[(vowel, stress, next phone)] of one pronunciation: [("EY", 1, "V"), ("ER", 0, "IH0"), ("IH", 0, "T")]."""
    return [(p[:-1], int(p[-1]), phones[i + 1] if i + 1 < len(phones) else "") for i, p in enumerate(phones) if p[-1].isdigit()]


def nucleus(syl):
    """The vowel of a respelled syllable without the glide before it: "uach" -> "a", "miu" -> "u", "guet" ->
    "e", "tiim" -> "ii", "uii" -> "ii". None when the syllable has no single vowel group."""
    s = syl.lower()
    groups = re.findall(r"[aeiouü]+", s)
    if len(groups) != 1:
        return None
    g, start = groups[0], s.index(groups[0])
    if start and s[start - 1] == "g" and g[0] in "uü" and len(g) > 1 and g[1] in "ei":
        g = g[1:]                                   # gue, gui: the u only keeps the g hard
    while len(g) > 1 and g not in NUCLEI and g[0] in "ui":
        g = g[1:]                                   # "u" + vowel is the w sound, "i" + vowel the y sound
    return g if g in NUCLEI else None


def _allowed(word, vowel, stress, after, capital):
    """The spellings section 3.3 gives a vowel. capital: this is the syllable written in capitals."""
    if stress != 1 and vowel in WEAK:               # CMUdict's "2" on a weak vowel is the same weak vowel
        return ANY
    allowed = set(VOWEL_SAY[vowel])
    if vowel == "IY" and capital and after != "R":
        allowed = {"ii"}                            # the long sound of the stressed syllable; "ear" is "ir"
    if vowel == "OW" and stress != 1:
        allowed.add("o")                            # an unstressed "go" sound may shorten
    if vowel == "EH" and after == "R" and "ar" in word:
        allowed.add("a")                            # "marathon", "carry": CMUdict merges them with "merry"
    return allowed


def respelling_problems(word, say, entries):
    """What CMUdict disagrees with in one respelled word; [] when some pronunciation of the word agrees.
    Each problem is (kind, text), kind "stress", "vowel" or "syllables"."""
    word = word.lower()
    syls = say.split("-")
    written = [nucleus(s) for s in syls]
    if None in written:
        return []
    if len(syls) > 1 and len(syls) == len(re.sub(r"[^a-z]", "", word)):
        return []                                   # letters said one by one: "tv", "sql"
    capital = next((i for i, s in enumerate(syls) if s.isupper()), None)
    best = None
    for phones in entries:
        vs = vowels_of(phones)
        found = []
        if len(vs) != len(syls):
            found.append(("syllables", f"{len(syls)} syllable(s) written, the dictionary says {len(vs)}"))
            main = next((x for x in vs if x[1] == 1), None)   # the stressed vowel can still be compared
            if capital is not None and main and written[capital] not in _allowed(word, main[0], 1, main[2], True):
                found.append(("stress", f"the capital syllable '{syls[capital]}' does not hold the stressed vowel"))
        else:
            main = [i for i, x in enumerate(vs) if x[1] == 1]
            if capital is not None and main and capital not in main:
                found.append(("stress", f"stress is written on '{syls[capital]}', the dictionary puts it on "
                                        f"syllable {main[0] + 1} ('{syls[main[0]]}')"))
            for i, (v, stress, after) in enumerate(vs):
                allowed = _allowed(word, v, stress, after, i == capital)
                if written[i] not in allowed:
                    found.append(("vowel", f"'{syls[i]}' is written with '{written[i]}', the sound is {v} "
                                           f"(section 3.3 writes it '{' or '.join(sorted(allowed))}')"))
        if not found:
            return []
        if best is None or len(found) < len(best):
            best = found
    return best or []


def lookup(word, entries=None):
    """The dictionary's pronunciations of an English word as the lessons write it, or None (names, new words)."""
    d = cmudict() if entries is None else entries
    w = word.lower().replace("’", "'")
    return d.get(w) or d.get(w.strip("'"))


def check_respellings(rep, pairs):
    """pairs: (word, respelling, where). Adds one warning per disagreement; returns (checked, unknown, flagged)."""
    if not cmudict():
        return 0, 0, 0
    checked = unknown = flagged = 0
    for word, say, where in pairs:
        entries = lookup(word)
        if entries is None:
            unknown += 1
            continue
        checked += 1
        found = [] if (word.lower(), say) in ACCEPTED else respelling_problems(word, say, entries)
        if found:
            flagged += 1
            said = " | ".join(" ".join(p) for p in entries[:3])
            rep.warn(where, f"respelling '{say}' for '{word}': " + "; ".join(t for _, t in found) + f" [CMUdict: {said}]")
    return checked, unknown, flagged


# Respellings kept although CMUdict disagrees, each with its reason. The key is the pair, so a changed respelling
# is checked again; a new pair enters only with a reason an author can verify in a learner's dictionary.
ACCEPTED = {
    ("from", "from"): "function word: the short form of the lexicon (section 3.3, last note)",
    ("of", "ov"): "function word: the short form of the lexicon",
    ("wanted", "UAN-tid"): "as 'want' (uant), which CMUdict gives with both vowels",
    ("comfortable", "KAMF-ter-bol"): "the usual three-syllable pronunciation; CMUdict lists only the four-syllable one",
    ("email", "II-meil"): "learner's dictionaries stress the first syllable; CMUdict's entry stresses the second",
    ("emails", "II-meils"): "as 'email'",
    ("microwave", "MAI-krou-ueiv"): "Cambridge (US) gives the middle vowel as in 'go'",
    ("anime", "A-ni-mei"): "learner's dictionaries stress the first syllable",
    ("tarot", "TA-rou"): "learner's dictionaries stress the first syllable",
    ("mountaineering", "maun-te-NI-ring"): "the main stress is on -eer-; CMUdict marks the first syllable",
    ("volunteering", "va-lan-TI-ring"): "as 'volunteer', which CMUdict gives with the vowel of 'not'",
    ("courier", "KU-ri-er"): "Merriam-Webster's first pronunciation has the vowel of 'good'",
    ("opera", "A-pe-ra"): "three syllables in careful speech; CMUdict lists the two-syllable one",
    ("operas", "A-pe-ras"): "as 'opera'",
    ("paintball", "PEINT-bol"): "as 'ball' (bol)",
    ("solve", "solv"): "Merriam-Webster gives both vowels",
    ("honda", "JAN-da"): "the American pronunciation of the brand",
    ("toyota", "toi-OU-ta"): "the American pronunciation of the brand",
    ("alpine", "al-PIIN"): "the Formula 1 team, said as in French; not the adjective",
    ("inter", "IN-ter"): "the football club; not the verb",
    ("real", "rei-AL"): "Real Madrid, a Spanish name; not the English word",
    ("mate", "MA-tei"): "the drink; not the English word",
    ("cumbia", "KUM-bi-a"): "a Spanish word, said with the vowel of 'good'",
}

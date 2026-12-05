"""Regular English forms: the words a form may come from (data/build.py and the word-level rule share it)."""

SUFFIXES = ("'s", "n't", "s", "es", "ed", "d", "ing", "er", "est", "ly", "ies", "ied", "ier", "iest")


def lemmas(word):
    """The words a regular form may come from, the word itself first: "studies" -> study, "making" -> make,
    "running" -> run. Candidates, not a parse: the caller keeps those its list knows."""
    out = [word]
    for suffix in SUFFIXES:
        if word.endswith(suffix) and len(word) > len(suffix) + 1:
            stem = word[: -len(suffix)]
            out.append(stem)
            if suffix.startswith("i"):
                out.append(stem + "y")
            if suffix in ("ed", "ing", "er", "est", "es"):
                out.append(stem + "e")
                if len(stem) > 2 and stem[-1] == stem[-2]:
                    out.append(stem[:-1])
    return out

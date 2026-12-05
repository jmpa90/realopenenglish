"""Rebuilds the vendored data of the validator from its sources, pinned by commit and checked by SHA-256:

    python3 tools/content_check/data/build.py            (needs the network; nothing else does)

  cmudict-subset.txt.gz   CMUdict entries for the words the course can meet: every word of content/ and every
                          headword of the CEFR-J Wordlist with its regular forms (plays, played, playing...).
                          One line per word: word<TAB>pronunciation|pronunciation, phones separated by spaces.

Run it again when a lesson uses a word the check reports as unknown and the word is ordinary English. The
licences are in this folder (README.md); the full files are never committed.
"""
import csv
import gzip
import hashlib
import io
import json
import re
import sys
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent.parent
CMUDICT = ("https://raw.githubusercontent.com/cmusphinx/cmudict/74790861f652b15e4ac49015a90074ad62a27690/cmudict.dict",
           "81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22")
CEFRJ = ("https://raw.githubusercontent.com/openlanguageprofiles/olp-en-cefrj/d4e45b75b38f27b30dfc5c44d8c571aec7e7092f/"
         "cefrj-vocabulary-profile-1.5.csv", "b0dd3c635f1c9a4fdf1490c7e5b7c48e8bbe55b652ad0c9860a95f98e10ae498")


def fetch(source, cache=None):
    """The pinned file as text. cache: a folder with a copy under the same file name (for work offline)."""
    url, sha = source
    local = Path(cache) / url.rsplit("/", 1)[1] if cache else None
    data = local.read_bytes() if local and local.is_file() else urllib.request.urlopen(url, timeout=60).read()
    if hashlib.sha256(data).hexdigest() != sha:
        raise SystemExit(f"{url}: the file is not the pinned one (SHA-256 differs)")
    return data.decode("utf-8")


def cefrj_rows(text):
    """[(word, part of speech, level)] with one row per spelling of a headword ("airplane/aeroplane")."""
    rows = []
    for r in csv.DictReader(io.StringIO(text)):
        for w in r["headword"].split("/"):
            w = w.strip().lower()
            if w:
                rows.append((w, r["pos"].strip(), r["CEFR"].strip()))
    return rows


def lemmas(word):
    """The words a regular form may come from: "studies" -> study, "making" -> make, "running" -> run."""
    out = {word}
    for suffix in ("'s", "n't", "s", "es", "ed", "d", "ing", "er", "est", "ly", "ies", "ied", "ier", "iest"):
        if word.endswith(suffix) and len(word) > len(suffix) + 1:
            stem = word[: -len(suffix)]
            out.add(stem)
            if suffix.startswith("i"):
                out.add(stem + "y")
            if suffix in ("ed", "ing", "er", "est", "es"):
                out.add(stem + "e")
                if len(stem) > 2 and stem[-1] == stem[-2]:
                    out.add(stem[:-1])
    return out


def content_words():
    words = set()
    for path in [ROOT / "content" / "say-lexicon.json", *sorted((ROOT / "content" / "lexicon").glob("*.json"))]:
        words.update(w.lower() for w in json.loads(path.read_text(encoding="utf-8"))["words"])

    def walk(x):
        if isinstance(x, dict):
            for k, v in x.items():
                if k in ("en", "answer") and isinstance(v, str):
                    words.update(re.findall(r"[a-z]+(?:['’-][a-z]+)*", re.sub(r"\{[a-z]+\}", " ", v.lower())))
                else:
                    walk(v)
        elif isinstance(x, list):
            for v in x:
                walk(v)
    for path in sorted((ROOT / "content").rglob("*.json")):
        walk(json.loads(path.read_text(encoding="utf-8")))
    return {w.replace("’", "'") for w in words}


def main(cache=None):
    base = {w for w, _, _ in cefrj_rows(fetch(CEFRJ, cache))} | content_words()
    entries = {}
    for line in fetch(CMUDICT, cache).splitlines():
        parts = line.split(" #")[0].split()
        word = parts[0].split("(")[0]
        if lemmas(word) & base:
            entries.setdefault(word, []).append(" ".join(parts[1:]))
    body = "".join(f"{w}\t{'|'.join(v)}\n" for w, v in sorted(entries.items())).encode("utf-8")
    out = HERE / "cmudict-subset.txt.gz"
    with open(out, "wb") as raw, gzip.GzipFile(fileobj=raw, mode="wb", mtime=0, filename="") as f:   # the same bytes every time
        f.write(body)
    print(f"{out.name}: {len(entries)} words, {out.stat().st_size} bytes")


if __name__ == "__main__":
    main(*sys.argv[1:2])

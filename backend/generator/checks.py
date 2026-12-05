"""Runs the real content validator (tools/validate_content.py) on a generated topic. No rule is copied here.

The validator reads content/ under its ROOT. For a check, a scratch copy of content/ is made in which the
generated topic is one more topic of the catalogue, its lessons sit beside the 114 written by hand, and its
lexicon additions are one more batch file; then the validator's own main() runs with --complete on that topic,
exactly as CI runs it on the repository. What this module adds is only what a scratch copy needs:
  - the catalogue's and the interest table's own "tests" are left out (they test the shipped files, which CI runs;
    a new topic's keywords would make "nothing matches" tests fail by design);
  - when the topic takes over an interest row, that row leaves the copy of content/interests.json, as it would
    when a hand-made topic replaces a row;
  - topics generated earlier join the catalogue copy, so keywords never collide with theirs.
"""
import contextlib
import importlib.util
import io
import json
import re
import shutil
import tempfile
from pathlib import Path

from paths import REPO

STOP_KEYWORDS = {"ver", "jugar", "hacer", "trabajo", "trabajar", "casa", "musica", "cosas", "gente", "personas", "mundo",
                 "aprender", "clases", "curso", "hobby", "hobbies", "pasatiempo", "tiempo", "libre", "gusta", "encanta"}
KEYWORD_RE = re.compile(r"[a-z0-9]+( [a-z0-9]+)*\*?")

_vc = None


def validator():
    """tools/validate_content.py as a module, loaded once."""
    global _vc
    if _vc is None:
        spec = importlib.util.spec_from_file_location("validate_content", REPO / "tools" / "validate_content.py")
        _vc = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(_vc)
    return _vc


def _load(rel):
    return json.loads((REPO / rel).read_text(encoding="utf-8"))


def existing_keywords(extra_topics=()):
    """Every keyword of the shipped catalogue, the interest table and the topics generated before."""
    owner = {}
    for t in _load("content/catalogue.json")["topics"] + list(extra_topics):
        for k in t.get("keywords") or []:
            owner[k] = "topic " + t["id"]
    for r in _load("content/interests.json")["rows"]:
        for k in r["keywords"]:
            owner[k] = "interest " + r["id"]
    return owner


def clean_keywords(words, owner, replaces_row=None):
    """The topic's keywords that can be used: well formed, specific and nobody else's. Returns (kept, dropped)."""
    kept, dropped = [], []
    for raw in words or []:
        k = re.sub(r"\s+", " ", str(raw).strip().lower())
        stem = k.rstrip("*")
        mine = owner.get(k) == f"interest {replaces_row}" if replaces_row else False
        if (not KEYWORD_RE.fullmatch(k) or len(stem) < 3 or stem in STOP_KEYWORDS or (k.endswith("*") and len(stem) < 5)
                or (k in owner and not mine) or k in kept):
            dropped.append(k)
        else:
            kept.append(k)
    return kept[:24], dropped


def catalogue_entry(topic_id, topic):
    """The topic as content/catalogue.json writes a topic (the validator's fields only)."""
    return {"id": topic_id, "kind": topic.get("kind", "hobby"), "name_es": topic.get("name_es", ""),
            "emoji": topic.get("emoji", ""), "sessions": 3, "search_en": topic.get("search_en", []),
            "keywords": topic.get("keywords", [])}


def validate(entry, lessons, lexicon, extra_topics=(), replaces_row=None):
    """Errors of the validator for this topic, as its own lines ('ERROR ' taken off). [] means valid.
    entry: catalogue entry; lessons: list of lesson dicts; lexicon: {word: respelling}."""
    return validate_all(entry, lessons, lexicon, extra_topics, replaces_row)[0]


def own_warnings(lines, topic_id, lexicon):
    """The validator's WARNING lines that are about this topic: its lesson files, and the respellings of its own
    lexicon additions (which the validator reports under "lexicon"). The repository's own warnings are left out."""
    out = []
    for line in lines:
        if not line.startswith("WARNING "):
            continue
        text = line[8:]
        word = re.match(r"lexicon: respelling '[^']*' for '([^']*)'", text)
        if f"content/lessons/{topic_id}-" in text.split(": ", 1)[0] or (word and word.group(1) in (lexicon or {})):
            out.append(text)
    return out


def validate_all(entry, lessons, lexicon, extra_topics=(), replaces_row=None):
    """(errors, warnings) of the validator for this topic. Warnings never make a set invalid: they are the
    respellings CMUdict disagrees with and the new words above the unit's level (tools/content_check/pronounce.py,
    lesson/level.py), questions the writer answers in a repair round it already has, and the owner reads."""
    vc = validator()
    work = Path(tempfile.mkdtemp(prefix="vc-"))
    try:
        content = work / "content"
        (content / "lessons").mkdir(parents=True)
        cat = _load("content/catalogue.json")
        cat.pop("tests", None)
        cat["topics"] += [catalogue_entry(t["id"], t) for t in extra_topics if t["id"] != entry["id"]] + [entry]
        interests = _load("content/interests.json")
        interests.pop("tests", None)
        if replaces_row:
            interests["rows"] = [r for r in interests["rows"] if r["id"] != replaces_row]
        (content / "catalogue.json").write_text(json.dumps(cat, ensure_ascii=False), encoding="utf-8")
        (content / "interests.json").write_text(json.dumps(interests, ensure_ascii=False), encoding="utf-8")
        for name in ("handoff.json", "say-lexicon.json"):
            shutil.copy(REPO / "content" / name, content / name)
        shutil.copytree(REPO / "content" / "lexicon", content / "lexicon", ignore=shutil.ignore_patterns("*.md"))
        if lexicon:
            (content / "lexicon" / f"{entry['id']}.json").write_text(
                json.dumps({"format": 2, "words": lexicon}, ensure_ascii=False), encoding="utf-8")
        for f in (REPO / "content" / "lessons").glob("*.json"):
            (content / "lessons" / f.name).symlink_to(f)
        for n, lesson in enumerate(lessons, 1):
            name = f"{entry['id']}-{n}.json"
            (content / "lessons" / name).write_text(json.dumps(lesson, ensure_ascii=False, indent=1), encoding="utf-8")
        out, err = io.StringIO(), io.StringIO()
        saved = vc.ROOT, vc.CONTENT
        vc.ROOT, vc.CONTENT = work, content
        try:
            with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
                code = vc.main(["--complete", entry["id"]])
        finally:
            vc.ROOT, vc.CONTENT = saved
        errors = [line[6:] for line in err.getvalue().splitlines() if line.startswith("ERROR ")]
        if code != 0 and not errors:
            errors = ["the validator failed without a message: " + err.getvalue()[-300:]]
        return errors, own_warnings(out.getvalue().splitlines(), entry["id"], lexicon)
    finally:
        shutil.rmtree(work, ignore_errors=True)


def respellings():
    """{word: form} for every word the existing lessons respell, as the validator collects them (ctx.seen)."""
    vc = validator()
    rep = vc.Report()
    cat, interests = _load("content/catalogue.json"), _load("content/interests.json")
    ctx = vc.Context(vc.check_catalogue(rep, cat, {}), interests, vc.load_lexicon(rep), _load("content/handoff.json"))
    vc.check_interests(rep, interests, {}, ctx.lexicon, ctx.seen)
    for path in sorted((REPO / "content" / "lessons").glob("*.json")):
        vc.check_lesson(rep, path, json.loads(path.read_text(encoding="utf-8")), ctx)
    return {w: next(iter(forms)) for w, forms in ctx.seen.items() if len(forms) == 1}

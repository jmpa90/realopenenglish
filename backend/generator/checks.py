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

normalize() is the one thing the worker does to a draft before the validator sees it, and only where the content
has a single right answer the model may have missed: a notice the page never shows before week 5 is left out, a
lexicon addition of a word that already has a respelling is dropped (the existing form wins, as the validator
would insist, but on lessons the model never saw), and a word with a binding respelling is written in it.
"""
import contextlib
import importlib.util
import io
import json
import re
import shutil
import tempfile
import unicodedata
from pathlib import Path

from paths import REPO

STOP_KEYWORDS = {"ver", "jugar", "hacer", "trabajo", "trabajar", "casa", "musica", "cosas", "gente", "personas", "mundo",
                 "aprender", "clases", "curso", "hobby", "hobbies", "pasatiempo", "tiempo", "libre", "gusta", "encanta"}
KEYWORD_RE = re.compile(r"[a-z0-9]+( [a-z0-9]+)*\*?")
# Fields a generated lesson does not keep: "sound" (the page shows none before week 5, and a generated unit does not
# write one), "listen" before unit 5 (session 21) and a phrase's "reply" before unit 3 (session 13), where the
# validator refuses them.
UNSHOWN = {"sound": 99, "listen": 21}
REPLY_FROM = 13
# Words a generated topic never says, in English or in Spanish (without accents): history and war are written about
# liking to learn them, never describing violence (docs/lesson-generator.md, "History, war, mysteries"). A check of
# the generator's own, added to the validator's errors so a repair round fixes it; the validator itself is unchanged.
VIOLENT = {
    "kill", "kills", "killed", "killing", "killer", "murder", "murders", "murdered", "dead", "death", "deaths", "die",
    "dies", "died", "dying", "blood", "bloody", "bomb", "bombs", "bombing", "bombed", "gun", "guns", "rifle", "rifles",
    "weapon", "weapons", "shoot", "shooting", "massacre", "genocide", "torture", "tortured", "corpse", "corpses",
    "wound", "wounds", "wounded", "execution", "executed", "terrorist", "terrorists", "terrorism", "nazi", "nazis",
    "matar", "mato", "mataron", "muerte", "muertes", "muerto", "muertos", "murio", "murieron", "morir", "sangre",
    "sangriento", "bomba", "bombas", "bombardeo", "arma", "armas", "fusil", "fusiles", "pistola", "pistolas", "disparo",
    "disparos", "masacre", "genocidio", "tortura", "cadaver", "cadaveres", "herido", "heridos", "asesinato",
    "asesinatos", "asesino", "terrorista", "terroristas",
}

_vc = None
_cache = {}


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


def _plain(text):
    t = unicodedata.normalize("NFD", str(text).lower())
    return "".join(c for c in t if unicodedata.category(c) != "Mn")


def violent_words(lessons, topic_id):
    """Lines like the validator's for every place where a lesson says a word of VIOLENT ("say" and ids aside)."""
    out = []

    def walk(v, where):
        if isinstance(v, dict):
            for k, x in v.items():
                if k not in ("say", "id", "topic", "mark_say"):
                    walk(x, f"{where}.{k}" if where else k)
        elif isinstance(v, list):
            for i, x in enumerate(v):
                walk(x, f"{where}[{i}]")
        elif isinstance(v, str):
            found = sorted({w for w in re.findall(r"[a-z]+", _plain(v)) if w in VIOLENT})
            if found:
                out.append((where, found))
    for n, lesson in enumerate(lessons, 1):
        n = lesson.get("lesson") if isinstance(lesson.get("lesson"), int) else n
        walk(lesson, "")
        out[:] = [x if isinstance(x, str) else
                  f"content/lessons/{topic_id}-{n}.json: {x[0]}: {x[1]} describe violence; a generated topic never does "
                  f"(history and war are told through their stories, eras, maps, museums and documentaries)" for x in out]
    return out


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
        others = [t for t in extra_topics if t["id"] != entry["id"]]
        cat["topics"] += [catalogue_entry(t["id"], t) for t in others] + [entry]
        own_at = len(cat["topics"]) - 1
        interests = _load("content/interests.json")
        interests.pop("tests", None)
        # A row a generated topic was written for is replaced by it on the site (the topic has the row's keywords):
        # for this topic and for every generated topic published before, the row is left out here, unless a gate
        # sends learners to it (pets: cats, dogs, animals). Kept, it made every generation fail on "keyword
        # 'apicultura' is already in topic gen-beekeeping" (5 Dec 2026).
        replaced = ({replaces_row} | {t.get("row") for t in others}) - {None} - _gated(cat)
        interests["rows"] = [r for r in interests["rows"] if r["id"] not in replaced]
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
            name = f"{entry['id']}-{lesson.get('lesson', n) if isinstance(lesson.get('lesson'), int) else n}.json"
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
        # The topic's own entry is named by its id, not by its place in this scratch catalogue.
        errors = [e.replace(f"content/catalogue.json: topics[{own_at}]", f"content/catalogue.json: {entry['id']}", 1)
                  for e in errors]
        if code != 0 and not errors:
            errors = ["the validator failed without a message: " + err.getvalue()[-300:]]
        return errors + violent_words(lessons, entry["id"]), own_warnings(out.getvalue().splitlines(), entry["id"], lexicon)
    finally:
        shutil.rmtree(work, ignore_errors=True)


def _gated(cat):
    """The interest rows a topic's gate sends learners to (pets: cats, dogs, animals)."""
    out = set()
    for t in cat.get("topics") or []:
        gate = t.get("gate") if isinstance(t.get("gate"), dict) else {}
        for o in gate.get("options") or []:
            route = o.get("route") if isinstance(o, dict) else None
            out |= {r.get("row") for r in (route or {}).get("rows") or [] if isinstance(r, dict)}
    return out


def split_errors(errors, topic, sessions, entry=True, words=None):
    """(own, foreign): the validator's lines about what a job writes, and the others. Own: the job's lessons
    (`sessions` of `topic`), its lexicon additions (`words`; None: the whole lexicon file is the job's), its
    catalogue entry and a keyword of it that an interest row also has (`entry`: a job that writes the entry), the
    topic as a whole, a respelling one of its lessons uses, the generator's own check of its lessons, and a validator
    that failed outright. Foreign: lines about files the job did not write and cannot change (a generated topic
    published before against the shared content, another topic's lesson). A foreign line never sends a draft to
    repair and never fails a job: the worker logs it and the owner's email lists it (5 Dec 2026: two such lines failed
    every generation for hours)."""
    t = re.escape(topic)
    mine = re.compile(rf"(?<![\w-]){t}-({'|'.join(str(n) for n in sessions)})(?![\w-])")
    own, foreign = [], []
    for e in errors:
        line = re.sub(r"^\[variant [^\]]*\] ", "", e)
        m = re.match(rf"content/lessons/{t}-(\d+)\.json: ", line)
        if m:
            ok = int(m.group(1)) in sessions
        elif line.startswith(f"content/lexicon/{topic}.json"):
            ok = words is None or any(f"'{w}'" in line for w in words)
        elif line.startswith("content/catalogue.json"):
            # the entry itself, or one of its fields ("<topic>.name_es: ..."): a name the validator refused was taken
            # for another file's line and published as it was (tester sec, S-1)
            ok = entry and (re.match(rf"content/catalogue\.json: {t}[:.]", line) is not None or f"gate of {topic}:" in line)
        elif line.startswith("content/interests.json"):
            ok = entry and re.search(rf"already in topic {t}(?![\w-])", line) is not None
        elif line.startswith(f"topic {topic}:"):
            ok = entry or "unit " in line   # a week answers for its own completeness, not for sessions 1 to 3
        elif line.startswith("respelling: "):
            ok = mine.search(line) is not None
        else:
            ok = line.startswith("the validator failed")
        (own if ok else foreign).append(e)
    return own, foreign


def respellings():
    """{word: form} for every word the existing lessons respell, as the validator collects them (ctx.seen). Read once:
    the content does not change while the worker runs."""
    if "seen" not in _cache:
        vc = validator()
        rep = vc.Report()
        cat, interests = _load("content/catalogue.json"), _load("content/interests.json")
        ctx = vc.Context(vc.check_catalogue(rep, cat, {}), interests, vc.load_lexicon(rep), _load("content/handoff.json"))
        vc.check_interests(rep, interests, {}, ctx.lexicon, ctx.seen)
        walked = set()
        for path in sorted((REPO / "content" / "lessons").glob("*.json")):
            lesson = json.loads(path.read_text(encoding="utf-8"))
            vc.check_lesson(rep, path, lesson, ctx)
            if lesson.get("topic") == "daily-life" and isinstance(lesson.get("lesson"), int) and 4 <= lesson["lesson"] <= 12:
                walked |= set(lesson.get("_taught") or ())
        _cache["seen"] = {w: next(iter(forms)) for w, forms in ctx.seen.items() if len(forms) == 1}
        _cache["walked"] = walked
    return dict(_cache["seen"])


def walked_words():
    """The words a learner of a three-session topic was taught in daily-life sessions 4 to 12, as the validator
    counts them (ctx.walked): a unit of a generated topic may use them as known."""
    respellings()
    return set(_cache["walked"])


def shared_lexicon():
    """{word: form, or a list of forms} of content/say-lexicon.json and the batch files of content/lexicon/, the shared
    file winning, as the validator loads them."""
    if "lexicon" not in _cache:
        lex = dict(_load("content/say-lexicon.json")["words"])
        for path in sorted((REPO / "content" / "lexicon").glob("*.json")):
            for w, f in json.loads(path.read_text(encoding="utf-8")).get("words", {}).items():
                lex.setdefault(w, f)
        _cache["lexicon"] = lex
    return dict(_cache["lexicon"])


def spanish_names():
    """Words whose respelling in use is a name said its own way, not the English word (pronounce.ACCEPTED: "real" is
    rei-AL, Real Madrid): a lesson that means the English word has to say something else."""
    return {w: f for (w, f), why in validator().ACCEPTED.items() if "not the " in why}


def _say_fixed(en, say, forms):
    """say with each word that has a binding form (forms: {word: form}) written in it. Unchanged when en and say do
    not line up word for word: the validator reports that, as check_say does."""
    vc = validator()
    et, st = vc.en_tokens(en), vc.say_tokens(say)
    if len(et) != len(st):
        return say
    out = []
    for (ek, ev), (sk, sv) in zip(et, st):
        if sk == "slot":
            out.append("{" + sv + "}")
            continue
        if ek == "word":
            sv = forms.get(ev if ev.isupper() and ev in forms else ev.lower(), sv)
        out.append(sv)
    return " ".join(out)


def _spoken(lesson):
    """Every item of a lesson that carries en and say."""
    items = []
    for p in lesson.get("phrases") or []:
        items += [p, p.get("skip"), p.get("reply")] if isinstance(p, dict) else []
    for q in lesson.get("dialogue") or []:
        items += [q, q.get("skip")] if isinstance(q, dict) else []
    items += list(lesson.get("words") or []) + list(lesson.get("hunt") or [])
    for s in lesson.get("slots") or []:
        items += list(s.get("options") or []) if isinstance(s, dict) else []
    return [x for x in items if isinstance(x, dict) and isinstance(x.get("en"), str) and isinstance(x.get("say"), str)]


def normalize(lessons, additions, binding=None):
    """Fixes a draft in place where the content has one right answer (module docstring); returns (the lexicon additions
    kept, one note per change). additions: {word: respelling} as the model gave them. binding: more forms that win
    (a unit: the additions its topic made before)."""
    notes = []
    for lesson in lessons:
        n = lesson.get("lesson") if isinstance(lesson.get("lesson"), int) else 1
        for field, until in UNSHOWN.items():
            if n < until and lesson.pop(field, None) is not None:
                notes.append(f"{lesson.get('id')}: '{field}' left out (not before session {until})" if until < 99
                             else f"{lesson.get('id')}: '{field}' left out (a generated lesson shows none)")
        for i, p in enumerate(lesson.get("phrases") or []):
            if n < REPLY_FROM and isinstance(p, dict) and p.pop("reply", None) is not None:
                notes.append(f"{lesson.get('id')}: phrases[{i}].reply left out (replies start in unit 3)")
    shared, seen, names = shared_lexicon(), respellings(), spanish_names()
    kept = {}
    for word, form in additions.items():
        key = word if word.isupper() else word.lower()
        known = shared.get(key, seen.get(key))
        if known is not None:
            notes.append(f"lexicon: '{word}' is already respelled {known!r}; the addition {form!r} is dropped")
        else:
            kept[key] = form
    # The binding forms: the shared lexicon's (a single form), then the form every lesson already uses (but not a name
    # said its own way: an English "real" is not "rei-AL"), then the draft's own additions. "live" has two.
    forms = {w: f for w, f in shared.items() if isinstance(f, str)}
    for w, f in (binding or {}).items():
        kept.pop(w, None)
        forms.setdefault(w, f)
    for w, f in list(seen.items()) + list(kept.items()):
        if w not in names:
            forms.setdefault(w, f)
    forms.pop("live", None)
    for lesson in lessons:
        for item in _spoken(lesson):
            fixed = _say_fixed(item["en"], item["say"], forms)
            if fixed.split() != item["say"].split():
                notes.append(f"{lesson.get('id')}: «{item['en']}» respelled {fixed!r}, not {item['say']!r}")
                item["say"] = fixed
    return kept, notes


def normalized(answer):
    """A copy of a whole answer ({"lessons", "lexicon": [{word, say}]...}) as the worker would keep it: the prompt's
    example answer and the tests' fixture stay true to the content as it grows (a lesson written later may respell
    one of their words)."""
    out = json.loads(json.dumps(answer))
    additions = {x["word"]: x["say"] for x in out.get("lexicon") or []}
    kept, _ = normalize(out.get("lessons") or [], additions)
    out["lexicon"] = [{"word": w, "say": f} for w, f in sorted(kept.items())]
    return out


"""Loading the files and the command line (main)."""
import argparse
import json
import sys
from . import paths
from .catalogue import check_catalogue, check_interests, gate_rows, match_interests, match_topics
from .context import Context
from .handoff import check_handoff
from .lesson import check_lesson
from .lesson.level import check_allowances
from .limits import FORMAT, SESSIONS, UNIT_FROM, WRITTEN_UNTIL, unit_of, unit_sessions
from .output import catalogue_table, render_lesson, show_prompt
from .pronounce import check_respellings
from .report import Report
from .say import say_sound_problem, say_token_problem
from .topic import check_topic, check_variants


def load(rep, path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        rep.add(str(path.relative_to(paths.ROOT)), "file not found")
    except json.JSONDecodeError as e:
        rep.add(str(path.relative_to(paths.ROOT)), f"not valid JSON: {e}")
    return None


def load_lexicon(rep):
    """The shared lexicon plus one optional file per batch of authors (content/lexicon/<batch>.json)."""
    lexicon, origin = {}, {}
    files = [paths.CONTENT / "say-lexicon.json"] + sorted((paths.CONTENT / "lexicon").glob("*.json"))
    for path in files:
        where = str(path.relative_to(paths.ROOT))
        data = load(rep, path)
        if data is None:
            continue
        if not isinstance(data, dict) or not isinstance(data.get("words"), dict):
            rep.add(where, 'a lexicon file holds {"format": 2, "words": {...}}')
            continue
        for word, value in data["words"].items():
            forms = value if isinstance(value, list) else [value]
            for form in forms:
                problem = (say_token_problem(form) or say_sound_problem(word, form)) if isinstance(form, str) \
                    else "must be text"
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
    cat = load(rep, paths.CONTENT / "catalogue.json")
    handoff = load(rep, paths.CONTENT / "handoff.json")
    interests = load(rep, paths.CONTENT / "interests.json")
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

    check_allowances(rep)
    by_topic, valid = {}, []
    files = sorted((paths.CONTENT / "lessons").glob("*.json"))
    if not files:
        rep.add("content/lessons", "no lesson files found")
    for path in files:
        lesson = load(rep, path)
        if lesson is not None and check_lesson(rep, path, lesson, ctx):
            by_topic.setdefault(lesson["topic"], {})[lesson["lesson"]] = (lesson, str(path.relative_to(paths.ROOT)))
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

    # Questions for the author, never failures: every respelling against CMUdict (pronounce.py).
    pairs = [(w, f, "lexicon") for w, v in sorted(lexicon.items()) for f in (v if isinstance(v, list) else [v]) if isinstance(f, str)]
    pairs += [(w, f, where) for w, forms in sorted(ctx.seen.items()) for f, where in forms.items()]
    said = check_respellings(rep, pairs)

    for p in rep.pending:
        print("PENDING " + p)
    for w in rep.warnings:
        print("WARNING " + w)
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
        (paths.CONTENT / "index.json").write_text(json.dumps(index, indent=2) + "\n", encoding="utf-8")
        print("wrote content/index.json")
    waiting = f", {len(rep.pending)} pending" if rep.pending else ""
    if said[0]:
        waiting += f"; respellings: {said[0]} checked against CMUdict, {said[2]} flagged, {said[1]} not in it"
    lv = getattr(ctx, "level_stats", None)
    if lv:
        waiting += (f"; new words: {lv['checked']} with a CEFR-J level, {lv['flagged']} above their unit's, "
                    f"{lv['allowed']} allowed with a reason, {lv['unknown']} not in the list")
    if rep.warnings:
        waiting += f"; {len(rep.warnings)} warning(s)"
    print(f"OK: {len(files)} lesson file(s), {len(topics)} catalogue topics, {len(ctx.rows)} interests, "
          f"{len(lexicon)} lexicon words{waiting}.")
    return 0

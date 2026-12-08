"""The catalogue and the interest table: matching (match_topics, match_interests: reference algorithms),
gates and variants."""
import json
import re
from .english import is_past_verb
from .limits import ALLOWED_FROM, FORMAT, NEVER, OPTION_EN_CHARS, OPTION_ES_CHARS, TEXT_LIMITS, VARIANT_BY_ID
from .say import check_say
from .spanish import check_es, check_slash, is_emoji, strip_accents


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
        extra = set(t) - {"id", "kind", "name_es", "emoji", "sessions", "search_en", "keywords", "broad", "fallback", "gate"}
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
        elif not is_emoji(t["emoji"]):
            rep.add(w, f"emoji {t['emoji']!r} must be one emoji, nothing else")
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
        # 'broad': keywords that name a field of their own, which this topic only shelters (docs/lesson-generator.md).
        if "broad" in t:
            broad = t["broad"]
            if not isinstance(broad, list) or not broad or len(set(broad)) != len(broad) or any(b not in kws for b in broad):
                rep.add(w, "broad: a list of this topic's own keywords, each once")
            elif len(broad) == len(kws):
                rep.add(w, "broad: a topic whose every keyword is broad is about nothing")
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

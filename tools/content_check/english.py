"""English text of a lesson: words allowed by session, and the header every lesson file has."""
import re
from .limits import (
    ALLOWED_FROM, ED_OK, EN_CHARS_RE, FORMAT, HEARD_EARLY, IRREGULAR_PAST, LEVELS, NEVER, NOUN_AFTER,
    OPTIONAL_FIELDS, PAST_NOUNS, PAST_VERBS_FROM, RESERVED_WORDS, SESSIONS, TEXT_LIMITS, THIRD_S, strand_of)
from .say import en_tokens, lower_tokens
from .spanish import check_es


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

""""Escucha a alguien" (docs/course-plan.md E7; docs/content-authoring.md, section 14): a short exchange between two
voices that the learner only hears, with the Spanish hidden, and one tap afterwards, «¿De qué hablaron?».

    "listen": {"title_es": "Dos personas en un café",
               "lines": [{"who": "a", "en": "...", "es": "...", "say": "..."}, ...],   3 to 5, "a" and "b" in turns
               "about_es": ["De lo que van a pedir", "Del trabajo", "De la familia"],   the first one is right
               "gloss": [{"en": "bill", "es": "la cuenta", "say": "bil"}]}              optional, at most two

The words of the lines are checked with the topic's other lessons (topic.py): taught words, plus the glossed ones."""
from ..english import check_en_text
from ..limits import (
    LISTEN_FROM, LISTEN_GLOSS, LISTEN_LINES, LISTEN_NEEDED_FROM, MAX_PHRASE_CHARS, SLOT_RE, TEXT_LIMITS, UNIT_FROM,
    max_words)
from ..registry import lesson_rule
from ..say import check_say, lower_tokens
from ..spanish import check_es


def listen_needed(n):
    """From unit 8, the second lesson of each strand (the unit's third and fourth session)."""
    return n >= LISTEN_NEEDED_FROM and (n - UNIT_FROM) % 4 >= 2


@lesson_rule(95)
def rule_listen(st):
    rep, n, lis = st.rep, st.n, st.lesson.get("listen")
    w = f"{st.where}: listen"
    if lis is None:
        if listen_needed(n):
            rep.add(w, f"from unit 8 the second lesson of each strand has 'listen', a short exchange the learner only "
                       f"hears (session {n} is one; docs/content-authoring.md, section 14)")
        return
    if n < LISTEN_FROM:
        rep.add(w, f"'listen' starts at session {LISTEN_FROM}, unit 5")
    if not isinstance(lis, dict) or set(lis) - {"gloss"} != {"title_es", "lines", "about_es"}:
        rep.add(w, "listen has exactly title_es, lines and about_es (and gloss)")
        return
    check_es(rep, f"{w}.title_es", lis["title_es"], TEXT_LIMITS["title_es"])
    lines = lis["lines"] if isinstance(lis["lines"], list) else []
    if not LISTEN_LINES[0] <= len(lines) <= LISTEN_LINES[1]:
        rep.add(w, f"lines: {LISTEN_LINES[0]} to {LISTEN_LINES[1]} are needed")
    for i, x in enumerate(lines):
        lw = f"{w}.lines[{i}]"
        if not isinstance(x, dict) or set(x) != {"who", "en", "es", "say"} or SLOT_RE.search(f"{x.get('en')}{x.get('es')}{x.get('say')}"):
            rep.add(lw, "a line has exactly who, en, es and say, and no slots (two other people talk, not the learner)")
            continue
        if x["who"] != "ab"[i % 2]:
            rep.add(lw, "who: the two voices take turns, \"a\" first, then \"b\"")
        question = str(x["en"]).endswith("?")
        check_en_text(rep, lw, x["en"], n, question, heard=True)
        check_es(rep, f"{lw}.es", x["es"], TEXT_LIMITS["phrase.es"])
        check_say(rep, lw, x["en"], x["say"], st.lexicon, st.seen)
        if len(lower_tokens(str(x["en"]))) > max_words(n) or len(str(x["en"])) > MAX_PHRASE_CHARS:
            rep.add(lw, f"at most {max_words(n)} words and {MAX_PHRASE_CHARS} characters")
    about = lis["about_es"]
    if not isinstance(about, list) or len(about) != 3 or len(set(map(str, about))) != 3:
        rep.add(w, "about_es: three different short answers to «¿De qué hablaron?», the right one first")
    else:
        for j, a in enumerate(about):
            check_es(rep, f"{w}.about_es[{j}]", a, TEXT_LIMITS["placeholder_es"])
    gloss = lis.get("gloss", [])
    if not isinstance(gloss, list) or len(gloss) > LISTEN_GLOSS or ("gloss" in lis and not gloss):
        rep.add(w, f"gloss: at most {LISTEN_GLOSS} new words, each with en, es and say (leave the field out for none)")
        return
    heard = {t for x in lines if isinstance(x, dict) for t in lower_tokens(str(x.get("en", "")))}
    for j, g in enumerate(gloss):
        gw = f"{w}.gloss[{j}]"
        if not isinstance(g, dict) or set(g) != {"en", "es", "say"}:
            rep.add(gw, "a glossed word has exactly en, es and say")
            continue
        toks = [t.lower() for t in str(g["en"]).split()]
        if not 1 <= len(toks) <= 2 or any(t not in heard for t in toks):
            rep.add(gw, f"{g['en']!r}: one or two words that a line says")
        check_es(rep, f"{gw}.es", g["es"], TEXT_LIMITS["word.es"])
        check_say(rep, gw, g["en"], g["say"], st.lexicon, st.seen)

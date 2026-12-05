"""«Fíjate»: the tip and the sound are shown, not told (docs/content-spec.md 4.2, "Tip" and "Sound"; the page
draws them in js/app/notice.js). A learner on a phone met nine lines of yellow text about a letter the phrase under
it did not even mark (the owner's phone, 5 Dec 2026). So: the text is one or two short sentences and the longer
reason waits behind «¿Por qué?»; the words the point is about are named in `focus` and are really there, in the
learner's phrase, whichever option they chose; and one of three pictures shows it (`show`)."""
import itertools
import re
from ..handoff import fill, sentence
from ..limits import ES_ONLY, RESERVED, RESERVED_VALUES, SLOT_RE, TEXT_LIMITS
from ..registry import lesson_rule
from ..spanish import check_es

SENTENCES = 2            # of the text under the picture
FOCUS = (1, 3)           # how many words or groups of words a tip may mark
OPTIONS = (2, 3)         # words to tap for the hole of a `missing`
OPTION_CHARS = 12
CHUNKS = (2, 5)          # pieces of a `match`: they sit side by side on a phone
SHOWS = {"missing": {"kind", "options"}, "place": {"kind"}, "match": {"kind", "chunks"}}
TIP_FIELDS = {"id", "title_es", "scene_es", "text_es", "phrases", "focus", "show"}
SOUND_FIELDS = {"id", "title_es", "text_es", "words"}
LETTER = "A-Za-z0-9'"
FOCUS_RE = re.compile(rf"\{{[a-z]+\}}|[{LETTER} -]*<[{LETTER}-]+>[{LETTER} -]*|[{LETTER}][{LETTER} -]*")
PUNCT_RE = re.compile(r"[.,?!]+$")


def find(en, token, vals):
    """Where a focus is in an English sentence: (start, end, word start, word end), or None. The page's Notice.find."""
    word, pa, pl = token, 0, None
    slot, part = re.fullmatch(r"\{([a-z]+)\}", token), re.fullmatch(r"(.*)<(.+)>(.*)", token)
    if slot:
        word = vals.get(slot.group(1))
    elif part:
        word, pa, pl = "".join(part.groups()), len(part.group(1)), len(part.group(2))
    if not word:
        return None
    low, w = en.lower(), word.lower()
    i = low.find(w)
    while i >= 0:
        if not (i and re.match(f"[{LETTER}]", en[i - 1])) and not (i + len(w) < len(en) and re.match(f"[{LETTER}]", en[i + len(w)])):
            return i + pa, i + pa + (len(w) if pl is None else pl), i, i + len(w)
        i = low.find(w, i + 1)
    return None


def first_focus(en, focus, vals):
    return next((f for f in (find(en, t, vals) for t in focus) if f), None)


def fills(st, item):
    """Every way the learner may fill this phrase: (English values, Spanish values, what was chosen)."""
    used = [s for s in dict.fromkeys(SLOT_RE.findall(item["en"] + " " + item["es"]))]
    choices = []
    for sid in used:
        base = ES_ONLY.get(sid, sid)
        slot = st.slots.get(sid)
        if sid in RESERVED_VALUES:
            choices.append([(sid, o["en"], o["es"]) for o in RESERVED_VALUES[sid]])
        elif base in ("thing", "do"):
            rows = st.ctx.rows or [{"thing": {"en": "fishing", "es": "la pesca"}, "do": {"en": "go fishing", "es": "voy de pesca", "es_inf": "ir de pesca"}}]
            choices.append([(sid, r[base]["en"], r[base].get("es_inf" if sid in ES_ONLY else "es", "")) for r in rows])
        elif sid == "name" or (slot and slot.get("type") == "name"):
            choices.append([(sid, "Luna", "Luna")])
        elif slot and isinstance(slot.get("options"), list):
            choices.append([(sid, o.get("en", ""), o.get("es", "")) for o in slot["options"] if isinstance(o, dict)]
                           + ([(sid, "Luna", "Luna")] if slot.get("other") else []))
    for combo in itertools.islice(itertools.product(*choices), 400):
        yield {k: en for k, en, _ in combo}, {k: es for k, _, es in combo}, ", ".join(en for _, en, _ in combo)


def pieces(item, vals):
    """The pieces of a sentence as the page cuts it: one per word, a slot's value is one piece."""
    out = [fill(tok, vals) for tok in item["en"].split(" ")]
    return [p for p in out if p]


def short_text(rep, w, text, limit):
    """One or two short sentences on one line: never a wall."""
    check_es(rep, w, text, limit)
    if not isinstance(text, str):
        return
    if "\n" in text:
        rep.add(w, "one paragraph only: no line breaks")
    plain = re.sub(r"«[^«»]*»", "x", text)  # a quoted phrase keeps its own full stop
    n = len(re.findall(r"[.?!](?=\s|$)", plain))
    if n > SENTENCES:
        rep.add(w, f"{n} sentences, at most {SENTENCES}: the point is shown above; the longer reason goes in why_es")


def norm(text):
    return re.sub(r"\s+", " ", re.sub(r"[.,?!]", " ", text)).strip().lower()


@lesson_rule(61)
def rule_notice_tip(st):
    rep, lesson, tip = st.rep, st.lesson, st.lesson["tip"]
    w = f"{st.where}: tip"
    if not isinstance(tip, dict) or set(tip) - {"why_es"} != TIP_FIELDS:
        return  # rule_tip_sound has said so
    short_text(rep, f"{w}.text_es", tip["text_es"], TEXT_LIMITS["tip.text_es"])
    check_es(rep, f"{w}.scene_es", tip["scene_es"], TEXT_LIMITS["tip.scene_es"])
    if "why_es" in tip:
        check_es(rep, f"{w}.why_es", tip["why_es"], TEXT_LIMITS["tip.why_es"])
        if isinstance(tip["why_es"], str) and "\n" in tip["why_es"]:
            rep.add(f"{w}.why_es", "one paragraph only: no line breaks")
    focus, show, ids = tip["focus"], tip["show"], tip["phrases"]
    if not isinstance(focus, list) or not FOCUS[0] <= len(focus) <= FOCUS[1] \
            or any(not isinstance(t, str) or not FOCUS_RE.fullmatch(t) for t in focus):
        rep.add(w, f"focus: {FOCUS[0]} to {FOCUS[1]} of: a word or words of the phrase (\"going to\"), a slot "
                   f"(\"{{pron}}\"), or a word with the part to mark between < and > (\"plant<s>\")")
        return
    item = st.phrases.get(ids[0]) if isinstance(ids, list) and ids else None
    if not item:
        return  # rule_tip_sound has said so
    if not isinstance(show, dict) or show.get("kind") not in SHOWS or set(show) != SHOWS[show["kind"]]:
        rep.add(w, "show: {kind: 'missing', options}, {kind: 'place'} or {kind: 'match', chunks}")
        return
    kind = show["kind"]
    if kind == "missing":
        opts = show["options"]
        if not isinstance(opts, list) or not OPTIONS[0] <= len(opts) <= OPTIONS[1] or len({str(o).lower() for o in opts}) != len(opts) \
                or any(not isinstance(o, str) or not o.strip() or len(o) > OPTION_CHARS for o in opts):
            rep.add(w, f"show.options: {OPTIONS[0]} or {OPTIONS[1]} different words to tap, at most {OPTION_CHARS} characters each")
            return
    if kind == "match":
        chunks = show["chunks"]
        if not isinstance(chunks, list) or not CHUNKS[0] <= len(chunks) <= CHUNKS[1] or any(
                not isinstance(c, dict) or set(c) != {"es", "en"} or any(not isinstance(x, str) for x in c.values()) or not (c["es"] or c["en"]) for c in chunks):
            rep.add(w, f"show.chunks: {CHUNKS[0]} to {CHUNKS[1]} pairs {{es, en}}, in the order of the English; "
                       f"an empty text on one side means that language says nothing there")
            return
        allowed = set(SLOT_RE.findall(item["en"] + " " + item["es"]))
        for j, (es, en) in enumerate((c["es"], c["en"]) for c in chunks):
            if es:
                check_es(rep, f"{w}.show.chunks[{j}]", es, TEXT_LIMITS["tip.chunk_es"])
            if set(SLOT_RE.findall(es + en)) - allowed:
                rep.add(f"{w}.show.chunks[{j}]", "a slot the phrase does not have")
        if norm(" ".join(c["en"] for c in chunks if c["en"])) != norm(item["en"]):
            rep.add(w, f"show.chunks: the English pieces, in order, must spell the phrase {item['en']!r}")
    for en_vals, _, chosen in fills(st, item):
        en = sentence(item["en"], en_vals)
        hit = first_focus(en, focus, en_vals)
        said = f"{en!r}" + (f" (with {chosen})" if chosen else "")
        if not hit:
            rep.add(w, f"focus {focus} is not in the phrase {said}: nothing would be marked")
            break
        if kind == "missing" and en[hit[0]:hit[1]].lower() not in {o.lower() for o in show["options"]}:
            rep.add(w, f"show.options has no {en[hit[0]:hit[1]]!r}, which is what goes in the hole of {said}")
            break
        if kind == "place":
            ps, pos, inside = pieces(item, en_vals), 0, []
            for i, p in enumerate(ps):
                a, b = pos, pos + len(PUNCT_RE.sub("", p))
                pos += len(p) + 1
                if a >= hit[2] and b <= hit[3]:
                    inside.append(i)
            whole = inside and len(PUNCT_RE.sub("", " ".join(ps[inside[0]:inside[-1] + 1]))) == hit[3] - hit[2]
            if not whole or len(ps) - len(inside) < 2:
                rep.add(w, f"show 'place': the focus must be whole words of {said}, not part of what the learner chose, "
                           f"with at least two other pieces around it")
                break


@lesson_rule(62)
def rule_notice_sound(st):
    rep, snd = st.rep, st.lesson.get("sound")
    w = f"{st.where}: sound"
    if not isinstance(snd, dict) or set(snd) - {"why_es"} != SOUND_FIELDS:
        return
    short_text(rep, f"{w}.text_es", snd["text_es"], TEXT_LIMITS["sound.text_es"])
    if "why_es" in snd:
        check_es(rep, f"{w}.why_es", snd["why_es"], TEXT_LIMITS["sound.why_es"])
    for j, ex in enumerate(snd["words"] if isinstance(snd["words"], list) else []):
        if not isinstance(ex, dict) or not isinstance(ex.get("en"), str) or not isinstance(ex.get("say"), str):
            continue
        for field, word in (("mark", ex["en"]), ("mark_say", ex["say"])):
            mark = ex.get(field)
            if mark is None and field == "mark_say":
                continue
            br = re.fullmatch(r"(.*)<(.+)>(.*)", mark) if isinstance(mark, str) else None
            ok = isinstance(mark, str) and mark and ("".join(br.groups()).lower() == word.lower() if br else mark.lower() in word.lower())
            if not ok:
                rep.add(f"{w}.words[{j}]", f"{field}: the letters of {word!r} that carry the sound (\"or\"), or the word with them "
                                            f"between < and > (\"exercis<e>\")")

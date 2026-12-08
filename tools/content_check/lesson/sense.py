"""What a line says once it is filled: mistakes a reader of the lessons found (army round 5, tester `content`),
checked here so the next lesson does not make them again.

- A question someone asks the learner never puts the learner's own «my» in their mouth: «Did you finish my code?»,
  with the answer «my code» (C-5). The option is worded without it: «the code», «el código».
- «And you?» gives a question back: what follows it asks about the other person (you, your), never «And you? What day
  is it today?» (C-11).
- «a few» is «unos pocos» or «unos»; «pocos» alone is «few», «not many» (C-13).
- Spanish that speaks to the learner, or that the learner says, takes their gender in brackets: «no estoy
  [seguro/a]», never «no estoy seguro» to a woman (C-19). Only the common words of LEARNER_ADJ after a verb of the
  learner (LEARNER_VERB) are known here; a text that writes both forms («listo o lista») passes.
- Straight apostrophes, as in the phrases: «I didn't», never «I didn’t» (C-19).
- A list of years with «this year» and «last year» still has every year before them, whatever the year (C-12): a
  warning, as it depends on the date (the environment variable CONTENT_TODAY, YYYY-MM-DD, stands in for today).

A hand-written lesson fails on them; a generated one (GENERATED_PREFIX) gets warnings, which never send a draft to
repair (backend/generator/worker.py)."""
import datetime
import os
import re
from ..generated import GENERATED_PREFIX
from ..limits import SLOT_RE
from ..registry import lesson_rule

MY_OPTION = re.compile(r"(?:my|mine)\b|(?:mi|mis)\b", re.I)
AND_YOU = re.compile(r"^(?:And|How about|What about) you\?\s+(\S.*)$")
ABOUT_YOU = re.compile(r"\b(?:you|your|you're|yours|yourself)\b", re.I)
A_FEW = re.compile(r"\ba few\b", re.I)
FEW_ALONE = re.compile(r"(?<!\bunos )(?<!\bunas )\bpoc[oa]s\b", re.I)
LEARNER_VERB = (r"estoy|estás|estabas|estuve|estuviste|soy|eres|eras|fui|fuiste|me siento|te sientes|me sentí|"
                r"te sentiste|quedé|quedaste")
LEARNER_ADJ = ("seguro", "cansado", "listo", "contento", "aburrido", "nervioso", "preocupado", "ocupado", "emocionado",
               "tranquilo", "enfermo", "perdido", "asustado", "enojado", "molesto", "orgulloso", "agradecido",
               "equivocado", "atrasado", "apurado", "motivado", "interesado", "organizado", "estresado", "relajado",
               "sorprendido", "confundido", "jubilado", "casado", "soltero", "chico", "niño")
LEARNER_FORM = re.compile(r"\b(?:" + LEARNER_VERB + r")\s+(?:(?:muy|tan|un poco|bien|súper|algo|medio)\s+)?("
                          + "|".join(LEARNER_ADJ) + r")\b(?!/)", re.I)
CURLY = re.compile("[‘’]")
YEAR_ES = re.compile(r"^el ((?:19|20)\d\d)$")


def today():
    t = os.environ.get("CONTENT_TODAY", "")
    return datetime.date.fromisoformat(t) if t else datetime.date.today()


def learner_texts(lesson):
    """(where, Spanish) of every text that speaks to the learner or that the learner says: not the lines of others
    (listen, a reply) and not a word's gloss, which may list both forms («seguro, segura»)."""
    out = [(k, lesson.get(k)) for k in ("goal_es", "title_es")]
    for part in ("tip", "sound"):
        out += [(f"{part}.{k}", v) for k, v in (lesson.get(part) or {}).items() if k.endswith("_es")]
    for i, s in enumerate(lesson.get("slots") or []):
        out += [(f"slots[{i}].{k}", s.get(k)) for k in ("ask_es", "placeholder_es")]
        out += [(f"slots[{i}].options[{j}].es", o.get("es")) for j, o in enumerate(s.get("options") or []) if isinstance(o, dict)]
    for part in ("phrases", "dialogue"):
        out += [(f"{part}[{i}].es", x.get("es")) for i, x in enumerate(lesson.get(part) or []) if isinstance(x, dict)]
    out += [(f"words[{i}].note_es", w.get("note_es")) for i, w in enumerate(lesson.get("words") or []) if isinstance(w, dict)]
    return [(w, t) for w, t in out if isinstance(t, str)]


def pairs(v, where, out):
    """(where, item) of every object of the lesson with an English and a Spanish text."""
    if isinstance(v, dict):
        if isinstance(v.get("en"), str) and isinstance(v.get("es"), str):
            out.append((where, v))
        for k, x in v.items():
            pairs(x, f"{where}.{k}" if where else k, out)
    elif isinstance(v, list):
        for i, x in enumerate(v):
            pairs(x, f"{where}[{i}]", out)
    return out


def strings(v, where, out):
    if isinstance(v, str):
        out.append((where, v))
    elif isinstance(v, dict):
        for k, x in v.items():
            strings(x, f"{where}.{k}" if where else k, out)
    elif isinstance(v, list):
        for i, x in enumerate(v):
            strings(x, f"{where}[{i}]", out)
    return out


@lesson_rule(105)
def rule_sense(st):
    lesson, where = st.lesson, st.where
    flag = st.rep.warn if str(lesson.get("topic", "")).startswith(GENERATED_PREFIX) else st.rep.add
    slots = {s.get("id"): s for s in lesson.get("slots") or [] if isinstance(s, dict)}
    # «my» in the mouth of the one who asks
    for i, q in enumerate(lesson.get("dialogue") or []):
        if not isinstance(q, dict):
            continue
        for sid in dict.fromkeys(SLOT_RE.findall(f"{q.get('en', '')} {q.get('es', '')}")):
            mine = [o.get("en") for o in (slots.get(sid) or {}).get("options") or []
                    if isinstance(o, dict) and (MY_OPTION.match(str(o.get("en", ""))) or MY_OPTION.match(str(o.get("es", ""))))]
            if mine:
                flag(f"{where}: dialogue[{i}]", f"{q.get('en')!r} with {mine}: the one who asks would say «my» for the "
                                                f"learner's own («Did you finish my code?»); word the options without it "
                                                f"(«the code», «el código»)")
    items = pairs({k: v for k, v in lesson.items() if k != "variants"}, "", [])
    for w, item in items:
        en, es = item["en"], item["es"]
        m = AND_YOU.match(en)
        if m and not ABOUT_YOU.search(m.group(1)):
            flag(f"{where}: {w}", f"{en!r}: «And you?» gives the question back, so what follows asks about the other "
                                  f"person (you, your)")
        if A_FEW.search(en) and FEW_ALONE.search(es):
            flag(f"{where}: {w}", f"«{en}» = «{es}»: «a few» is «unos pocos» or «unos»; «pocos» alone is «few», not many")
    for w, text in learner_texts(lesson):
        for m in LEARNER_FORM.finditer(text):
            word = m.group(1)
            if not re.search(rf"\b{word[:-1]}a\b", text, re.I):
                flag(f"{where}: {w}", f"«{m.group(0)}»: Spanish about the learner takes their gender, «[{word.lower()}/a]» "
                                      f"(section 4.2)")
    for w, text in strings({k: v for k, v in lesson.items() if k != "variants"}, "", []):
        if CURLY.search(text):
            flag(f"{where}: {w}", f"{text[:60]!r}: write the straight apostrophe ' as the phrases do («I didn't»)")
    # years: «this year», «last year», then each year before them
    year = today().year
    for i, s in enumerate(lesson.get("slots") or []):
        opts = [o for o in (s.get("options") or []) if isinstance(o, dict)] if isinstance(s, dict) else []
        ens = {str(o.get("en", "")).lower() for o in opts}
        listed = {int(m.group(1)) for o in opts for m in [YEAR_ES.match(str(o.get("es", "")))] if m}
        if listed and {"this year", "last year"} <= ens:
            missing = [y for y in range(max(listed) + 1, year - 1)]
            if missing:
                st.rep.warn(f"{where}: slots[{i}]", f"no answer for {missing} in {year} («this year» is {year}, «last "
                                                    f"year» {year - 1}): add {missing[0]} to the years")

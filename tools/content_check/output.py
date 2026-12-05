"""Output helpers: --render, --prompt and --catalogue-table."""
import urllib.parse
from .context import lesson_answers, pair, sample_values
from .handoff import build_continue, build_handoff, fill, scene_for, sentence, stage_for
from .limits import SLOT_RE, class_where, unit_of


# ---------- Output helpers ----------
def render_lesson(lesson, ctx, by_id):
    print(f"\n=== {lesson['id']} ({lesson['kind']}): {lesson['title_es']} ===")
    if lesson["kind"] == "checkpoint":
        for field, key, part in (("review", "phrase", "phrases"), ("dialogue", "question", "dialogue")):
            for r in lesson[field]:
                src = by_id.get(r["lesson"])
                item = next((x for x in src[part] if x["id"] == r[key]), None) if src else None
                text = sentence(item["en"], sample_values(src, ctx)) if item else "(not written yet)"
                print(f"  {r['lesson']} {r[key]}  {text}")
        show_prompt(lesson, ctx, by_id, quiet=True)
        return
    slots = {s["id"]: s for s in lesson["slots"]}

    def show(p, vals_for):
        print(f"  {p['id']}  {sentence(p['en'], vals_for('en'))}\n      {sentence(p['es'], vals_for('es'))}"
              f"\n      {fill(p['say'], vals_for('say'))}")

    for p in lesson["phrases"]:
        used = SLOT_RE.findall(p["en"])
        own = next((s for s in used if s in slots and slots[s].get("options")), None)
        people = ["he", "she"] if {"pron", "poss", "he"} & set(used) else ["he"]
        rows = ctx.rows if {"thing", "do"} & set(used) else [None]
        for row in rows:
            for person in people:
                for o in (slots[own]["options"] if own else [None]):
                    def vals_for(field, o=o, row=row, person=person):
                        vals = sample_values(lesson, ctx, field, row, person)
                        if o:
                            vals[own] = o[field]
                        return vals
                    show(p, vals_for)
    for q in lesson["dialogue"]:
        print(f"  {q['id']}  {sentence(q['en'], sample_values(lesson, ctx))}  ->  {q['answer']}\n      "
              f"{sentence(q['es'], sample_values(lesson, ctx, 'es'))}\n      "
              f"{fill(q['say'], sample_values(lesson, ctx, 'say'))}")
    print("  hunt: " + "; ".join(f"{h['en']} = {h['es']} [{h['say']}]" + (" (heard)" if h.get("heard") else "")
                                 for h in lesson["hunt"]))
    show_prompt(lesson, ctx, by_id, quiet=True)


def show_prompt(lesson, ctx, by_id, quiet=False):
    if not ctx.handoff:
        return
    topic = ctx.topics.get(lesson["topic"], {})
    label = f"{topic.get('name_es', lesson['topic'])}, {class_where(lesson['lesson'])}: {lesson['title_es']}"
    week = "Tuve inglés 4 días. Reconocí una palabra mía en un video."
    later = dict(last={"title": "La clase anterior", "ok": 4, "total": 5,
                       "comment": "Dijiste muy claro tu equipo favorito; practica la palabra driver."},
                 review=["I like Formula 1. = Me gusta la Fórmula 1.", "My favorite team is Ferrari. = Mi equipo favorito es Ferrari."],
                 week=week, about="Soy mecánico y me gusta la Fórmula 1", facts=["Háblame en femenino.", "Trátame de tú."])
    unit = unit_of(lesson["lesson"])
    checkpoint = lesson["kind"] == "checkpoint"
    stage, scene = stage_for(ctx.handoff, unit), scene_for(ctx.handoff, unit, checkpoint)
    scene_more = scene_for(ctx.handoff, unit, checkpoint, more=True)
    if lesson["kind"] == "checkpoint":
        phrases = []
        for r in lesson["review"][: ctx.handoff["limits"]["checkpoint_phrases"]]:
            src = by_id.get(r["lesson"])
            item = next((x for x in src["phrases"] if x["id"] == r["phrase"]), None) if src else None
            phrases.append(pair(sentence(item["en"], sample_values(src, ctx)), sentence(item["es"], sample_values(src, ctx, "es")))
                           if item else "(not written yet)")
        cases = {"checkpoint": (stage, dict(last=later["last"], week=week))}
    else:
        phrases = [pair(sentence(p["en"], sample_values(lesson, ctx)), sentence(p["es"], sample_values(lesson, ctx, "es")))
                   for p in lesson["phrases"]]
        two_taps = dict(later, last={"title": "La clase anterior", "how": "mas-o-menos",
                                     "hard": "My favorite driver is Alex."})
        cases = {"first class": (stage, dict(last=None)), "later class": (stage, later),
                 "later class, two taps": (stage, two_taps)}
        cases["first class"][1].update(about=later["about"], facts=later["facts"])
        for _, extra in cases.values():
            extra["answers"] = lesson_answers(lesson, sample_values(lesson, ctx))
    for case, (template, extra) in cases.items():
        text, cuts = build_handoff(ctx.handoff, template, phrases, "Camila", label, scene=scene, scene_more=scene_more,
                                   **extra)
        url = ctx.handoff["url"] + urllib.parse.quote(text, safe="")
        print(f"  hand-off ({template}), {case}: {len(text)} characters, link {len(url)} bytes, cuts {cuts or 'none'}")
        if not quiet:
            print("-" * 72 + "\n" + text + "\n" + "-" * 72)
    # "¿Quieres seguir conversando?": what the page copies to go on (never in a link, never cut).
    extra = cases["checkpoint" if checkpoint else "first class"][1]
    text = build_continue(ctx.handoff, stage, phrases, "Camila", about=extra.get("about", ""), facts=extra.get("facts", ()),
                          answers=extra.get("answers", ()), scene_more=scene_more)
    print(f"  continuation ({stage}): {len(text)} characters")
    if not quiet:
        print("-" * 72 + "\n" + text + "\n" + "-" * 72)


def catalogue_table(cat):
    print("| id | Kind | Sessions | Spanish name | Search (English) | Keywords |\n|---|---|---|---|---|---|")
    for t in cat["topics"]:
        fb = " (fallback)" if t.get("fallback") else ""
        kws = ", ".join(t["keywords"]) or "from `content/interests.json`"
        print(f"| `{t['id']}`{fb} | {t['kind']} | {t['sessions']} | {t['emoji']} {t['name_es']} | "
              f"{'; '.join(t['search_en'])} | {kws} |")

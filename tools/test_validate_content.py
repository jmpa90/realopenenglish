"""Tests for tools/validate_content.py: the real content must pass, and each rule must reject a broken copy.

Run: python3 -m unittest tools/test_validate_content.py   (from the repository root)
"""
import copy
import json
import os
import shutil
import subprocess
import sys
import tempfile
import types
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
F1 = "content/lessons/formula1-1.json"
F5 = "content/lessons/formula1-5.json"
EX21 = "daily-life-21"                         # docs/examples/: a lesson of unit 5, with a sound
F6 = "content/lessons/formula1-6.json"
F8 = "content/lessons/formula1-8.json"


def phrase(i, **kw):
    return lambda d: d["phrases"][i].update(kw)


def generic_lesson():
    """A minimal valid lesson of the generic topic, to exercise {thing} and {do}."""
    return {
        "format": 2, "id": "my-interest-1", "topic": "my-interest", "lesson": 1, "kind": "lesson", "level": "a0",
        "title_es": "Lo mío", "goal_es": "Vas a poder decir qué te gusta y cuándo lo haces.",
        "slots": [
            {"id": "when", "type": "choice", "ask_es": "¿Cuándo?", "options": [
                {"en": "on weekends", "es": "los fines de semana", "say": "on UIIK-ends"},
                {"en": "sometimes", "es": "a veces", "say": "SAM-taims"}]},
            {"id": "who", "type": "choice", "ask_es": "¿Con quién?", "options": [
                {"en": "with friends", "es": "con amigos", "say": "uiz frends"},
                {"en": "alone", "es": "por mi cuenta", "say": "a-LOUN"}]}],
        "phrases": [
            {"id": "p1", "en": "I like {thing}.", "es": "Me gusta {thing}.", "say": "ai laik {thing}"},
            {"id": "p2", "en": "I {do} {when}.", "es": "{do} {when}.", "say": "ai {do} {when}"},
            {"id": "p3", "en": "I {do} {who}.", "es": "{do} {who}.", "say": "ai {do} {who}"},
            {"id": "p4", "en": "I'm a big fan.", "es": "Soy muy fan.", "say": "aim a big fan"},
            {"id": "p5", "en": "I like my free time.", "es": "Me gusta mi tiempo libre.", "say": "ai laik mai fri taim"}],
        "words": [
            {"en": "I like", "es": "me gusta", "say": "ai laik"}, {"en": "I'm", "es": "soy", "say": "aim"},
            {"en": "a big fan", "es": "muy fan", "say": "a big fan"}, {"en": "my", "es": "mi", "say": "mai"},
            {"en": "free", "es": "libre", "say": "fri"}, {"en": "time", "es": "tiempo", "say": "taim"}],
        "tip": {"id": "i-like", "title_es": "I like", "scene_es": "Cuentas qué te gusta.", "phrases": ["p1"],
                "focus": ["I"], "show": {"kind": "missing", "options": ["I", "Me"]}, "text_es": "I like es «me gusta»."},
        "sound": {"id": "silent-e", "title_es": "La e final", "text_es": "La e de like no suena.",
                  "words": [{"en": "like", "say": "laik", "mark": "lik<e>"}]},
        "hunt": [{"en": "fan", "es": "fanático", "say": "fan"}, {"en": "time", "es": "tiempo", "say": "taim"},
                 {"en": "free", "es": "libre", "say": "fri"}],
        "exercises": [{"type": "choose_meaning", "phrase": "p1"}, {"type": "order_words", "phrase": "p2"},
                      {"type": "choose_phrase", "phrase": "p3"}, {"type": "choose_meaning", "phrase": "p4"},
                      {"type": "fill_gap", "phrase": "p5", "gap": "time", "options": ["time", "fan", "big"]}],
        "dialogue": [
            {"id": "q1", "en": "Do you like {thing}?", "es": "¿Te gusta {thing}?", "say": "du iu laik {thing}",
             "answer": "p1", "keywords": ["like"]},
            {"id": "q2", "en": "When do you {do}?", "es": "¿Cuándo {do}?", "say": "uen du iu {do}",
             "answer": "p2", "keywords": ["i"]},
            {"id": "q3", "en": "Are you a fan?", "es": "¿Eres fan?", "say": "ar iu a fan",
             "answer": "p4", "keywords": ["fan"]}],
    }


def with_example(mutate=None, also=None):
    """run_copy's `write` and `remove` so that the two example lessons of docs/examples/ stand in for daily-life 17 on:
    daily-life-17 and daily-life-21, a lesson of unit 5, the first unit whose lessons may carry a sound (the written
    lessons after session 16 leave the copy, as in tools/test_units.py). `mutate` changes daily-life-21; `also` adds
    files made from the pair (a second lesson with the same sound)."""
    ex = {x: json.loads((ROOT / f"docs/examples/{x}.json").read_text(encoding="utf-8")) for x in ("daily-life-17", EX21)}
    if mutate:
        mutate(ex[EX21])
    files = {f"content/lessons/{x}.json": d for x, d in ex.items()}
    files.update(also(ex) if also else {})
    return {"write": files, "remove": ("daily-life-1[7-9].json", "daily-life-[2-9][0-9].json")}


class ValidatorTest(unittest.TestCase):
    maxDiff = None

    def run_copy(self, mutate=None, file=F1, args=(), write=None, remove=()):
        """Copies content/ and tools/ to a temporary folder, applies one change and runs the validator there."""
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            shutil.copytree(ROOT / "content", tmp / "content")
            shutil.copytree(ROOT / "tools", tmp / "tools", ignore=shutil.ignore_patterns("__pycache__"))
            for pattern in remove:
                for gone in (tmp / "content/lessons").glob(pattern):
                    gone.unlink()
            if mutate:
                path = tmp / file
                data = json.loads(path.read_text(encoding="utf-8"))
                mutate(data)
                path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
            for name, data in (write or {}).items():
                (tmp / name).parent.mkdir(parents=True, exist_ok=True)
                (tmp / name).write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
            return subprocess.run([sys.executable, str(tmp / "tools/validate_content.py"), *args],
                                  capture_output=True, text=True)

    def rejects(self, expect, mutate=None, file=F1, **kw):
        r = self.run_copy(mutate, file, **kw)
        self.assertEqual(r.returncode, 1, f"expected a failure mentioning {expect!r}\n{r.stdout}{r.stderr}")
        self.assertIn(expect, r.stderr)

    def accepts(self, mutate=None, file=F1, **kw):
        r = self.run_copy(mutate, file, **kw)
        self.assertEqual(r.returncode, 0, r.stderr)
        return r.stdout

    # ----- the real content -----
    def test_real_content_is_valid(self):
        r = subprocess.run([sys.executable, str(ROOT / "tools/validate_content.py")], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr)

    def test_render_and_prompt_run(self):
        out = self.accepts(args=["--render", "formula1", "--prompt", "formula1-6"])
        self.assertIn("He's my dad.", out)
        self.assertIn("She's a big fan.", out)
        self.assertIn("MIS FRASES DE HOY (con su significado):", out)
        self.assertIn("Escena: te presento a Sam", out)   # a checkpoint has its own role-play

    # ----- format, respelling, Spanish (kept from format 1) -----
    def test_format_and_fields(self):
        self.rejects("format must be 2", lambda d: d.update(format=1))
        self.rejects("unknown fields", lambda d: d.update(notes="x"))
        self.rejects("exactly 5", lambda d: d["phrases"].pop())
        self.rejects("not in content/catalogue.json", lambda d: d.update(topic="astronomy"))
        self.rejects("kind must be", lambda d: d.update(kind="checkpoint"))

    def test_free_text_only_as_a_proper_name(self):
        # Tester round 1: "I want to visit Mis nietos, que viven le." Typed text goes into English only as a name.
        def slot(sid):
            return lambda d: next(s for s in d["slots"] if s["id"] == sid)
        self.rejects("must say which proper name", lambda d: slot("driver")(d).pop("name_of"))
        self.rejects("must say which proper name", lambda d: slot("team")(d).pop("name_of"))
        self.rejects("must say which proper name", lambda d: slot("driver")(d).update(name_of="dish"))
        self.rejects("asks for the name", lambda d: slot("buddy")(d).update(ask_es="¿Con quién hablas de las carreras?"), file=F5)
        self.rejects("name_of is only for", lambda d: next(s for s in d["slots"] if s["type"] == "choice" and not s.get("other")).update(name_of="person"))

    def test_typed_names_as_the_page_takes_them(self):
        # js/logic.js nameMax (the coordinator, 8 Dec 2026): a title or an artist's name 40 characters, a person's 30,
        # whatever the slot's max says; the hand-off is checked with those, and the 48-character rule still counts a
        # typed name at its slot's max (24 if absent), which no learner's name can make an author break.
        sys.path.insert(0, str(ROOT / "tools"))
        from content_check.context import worst_values, worst_values_es
        from content_check.limits import name_allowance, name_max
        slots = [{"id": "title", "type": "name", "name_of": "title"}, {"id": "artist", "type": "name", "name_of": "person", "max": 20},
                 {"id": "buddy", "type": "name", "name_of": "person", "max": 15}, {"id": "pet", "type": "name", "name_of": "pet", "max": 12},
                 {"id": "team", "type": "choice", "other": True, "name_of": "team", "options": [{"en": "Colo-Colo", "es": "Colo-Colo"}]}]
        ctx, lesson = type("Ctx", (), {"thing_long": "x", "do_long": "y", "rows": []})(), {"slots": slots}
        self.assertEqual([name_max(s) for s in slots], [40, 40, 30, 12, 24])
        self.assertEqual([len(worst_values(lesson, ctx)[s["id"]]) for s in slots], [40, 40, 30, 12, 24])
        self.assertEqual([len(worst_values_es(lesson, ctx)[s["id"]]) for s in slots], [40, 40, 30, 12, 24])
        self.assertEqual([len(worst_values(lesson, ctx, name_allowance)[s["id"]]) for s in slots], [24, 20, 15, 12, 24])

    def test_spanish_accents_only_in_names(self):
        # A Chilean place keeps its accents (Valparaíso, Pucón); an English word may not carry one, nor punctuation.
        def option(slot, **kw):
            return lambda d: d["slots"][slot]["options"][-1].update(kw)
        bad = "no punctuation or slots inside an option"
        for en, say in (("Pucón", "pu-KON"), ("Viña del Mar", "BI-nia del mar"), ("Valparaíso", "bal-pa-ra-I-so")):
            self.assertNotIn(bad, self.run_copy(option(0, en=en, es=en, say=say)).stderr, en)
        self.rejects(bad, option(3, en="sólo", es="solo", say="SOU-lou"))   # lower case and not kept as Spanish
        self.rejects(bad, option(0, en="Pucón!", es="Pucón!", say="pu-KON"))
        self.rejects("only letters and hyphens", option(0, en="Pucón", es="Pucón", say="pu-KÓN"))   # say: no accents

    def test_respelling(self):
        self.rejects("word for word", phrase(0, say="ai laik FOR-miu-la"))
        self.rejects("must be respelled laik", phrase(0, say="ai lak FOR-miu-la uan"))
        self.rejects("exactly one stressed", phrase(0, say="ai laik FOR-MIU-la uan"))
        self.rejects("q, w, x", phrase(3, say="ai watch de REI-sis {when}"))
        self.rejects("different ways", lambda d: d["hunt"][2].update(en="the track", say="de trek"), F8)

    def test_spanish(self):
        self.rejects("ordenador", phrase(3, es="Veo las carreras en el ordenador {when}."))
        self.rejects("opening mark", lambda d: d["dialogue"][0].update(es="Te gusta la Fórmula 1?"))
        self.rejects("same slots", phrase(1, es="Mi equipo favorito es Ferrari."))

    def test_tester_round_2(self):
        # A tip never points at Spain; a place the learner chooses may be Spain.
        self.rejects("never points at Spain", lambda d: d["tip"].update(text_es=d["tip"]["text_es"] + " Como la z de España."))
        self.accepts(file="content/lessons/formula1-3.json")
        # "Mi plato favorito es las empanadas": an option after «es» is singular.
        self.rejects("needs a singular option", lambda d: next(s for s in d["slots"] if s["id"] == "dish")["options"][1].update(es="las empanadas"),
                     file="content/lessons/cooking-1.json")
        # A name the learner may skip: every item with it has neutral words, held to the phrase's own rules.
        sc = "content/lessons/soccer-1.json"
        self.rejects("give neutral words in 'skip'", lambda d: d["phrases"][2].pop("skip"), file=sc)
        self.rejects("skip has no slots", lambda d: d["phrases"][2]["skip"].update(en="I like {team}.", es="Me gusta {team}.", say="ai laik {team}"), file=sc)
        self.rejects("only for an item with a slot the learner may skip", lambda d: d["phrases"][0].update(skip={"en": "I like it.", "es": "Me gusta.", "say": "ai laik it"}), file=sc)
        self.rejects("optional is true or absent", lambda d: d["slots"][1].update(optional=False), file=sc)

    def test_generated_topics_assume_no_life(self):
        sys.path.insert(0, str(ROOT / "tools"))
        import validate_content as vc
        for ok in ("I like bees.", "I love honey.", "I want to learn about bees.", "I want to have bees.",
                   "My favorite part is the honey.", "Bees make honey.", "I'm a big fan.", "I'm a bee lover.",
                   "It's interesting.", "I don't like the stings.", "I can say bees in English."):
            self.assertEqual(vc.life_claims(ok), [], ok)
        for bad in ("I have two hives.", "I keep bees.", "I always eat honey.", "I don't sell honey.", "I can open a hive.",
                    "I'm a beekeeper.", "I'm a new beekeeper.", "I take care of my plants.", "I learn with my family.",
                    "I work with bees.", "I live in the country.", "I x use a smoker."):
            self.assertTrue(vc.life_claims(bad), bad)
        # Every option of a slot is read in its phrase; questions and hand-made topics are not held to it.
        lesson = {"topic": "gen-beekeeping", "slots": [{"id": "hives", "type": "choice", "options": [
                      {"en": "no hives yet"}, {"en": "one hive"}]}, {"id": "who", "type": "choice", "options": [
                      {"en": "a fan"}, {"en": "a beekeeper"}]}],
                  "phrases": [{"en": "I {who}."}, {"en": "I'm {who}."}, {"en": "Do you have bees?"}, {"en": "I like {hives}."}]}
        rep = vc.Report()
        vc.check_assumed_life(rep, "gen-beekeeping-1", lesson)
        self.assertEqual(len(rep.errors), 1, rep.errors)
        self.assertIn("phrases[1]", rep.errors[0])
        self.assertIn("with 'a beekeeper' says what the learner is", rep.errors[0])

    def test_words_and_exercises(self):
        self.rejects("is not in 'words'", phrase(0, en="I love Formula 1.", say="ai lav FOR-miu-la uan"))
        self.rejects("between 6 and 9", lambda d: d["words"].extend(
            [{"en": "I", "es": "yo", "say": "ai"}, {"en": "the", "es": "las", "say": "de"},
             {"en": "watch", "es": "ver", "say": "uach"}]))
        self.rejects("not words of this lesson", lambda d: d["exercises"][1].update(options=["favorite", "banana", "races"]))
        self.rejects("never practised", lambda d: d["exercises"].__setitem__(3, {"type": "choose_phrase", "phrase": "p1"}))
        self.rejects("keywords", lambda d: d["dialogue"][0].update(keywords=["love"]))
        self.rejects("core phrases", lambda d: d["dialogue"][0].update(answer="p5", keywords=["watch"]))

    # ----- the spine: grammar by session -----
    def test_grammar_waits_for_its_session(self):
        self.rejects("allowed from session 2", phrase(0, en="I don't like Formula 1.", say="ai dount laik FOR-miu-la uan"))
        self.rejects("allowed from session 4", phrase(0, en="I like Formula 1 because it's fast."))
        self.rejects("allowed from session 8", phrase(0, en="I was with {buddy}.", es="Estaba con {buddy}."), F5)
        self.rejects("past verbs start at session 9", phrase(4, en="I watched with {buddy}."), F8)
        self.rejects("allowed from session 11", phrase(4, en="I was going with {buddy}."), F8)
        self.rejects("in session 1 a statement starts with", phrase(0, en="We like Formula 1."))
        self.rejects("learner asks questions from session 3", phrase(4, en="Do you watch {who}?"))

    def test_no_third_person_verbs(self):
        self.rejects("no third-person verb", phrase(1, en="My favorite team wins {team}."))
        self.rejects("'has' is allowed from session 21", phrase(1, en="My team has {team}."))
        self.rejects("only verbs allowed", phrase(1, en="My favorite team and {team}."))
        self.rejects("use the {pron} or {poss} slot", phrase(2, en="He's a big fan.", es="Él es muy fanático.", say="jiis a big fan"), F5)
        self.rejects("after a name as subject", phrase(0, en="{buddy} and the races.", es="{buddy} y las carreras.", say="{buddy} and de REI-sis"), F5)
        self.rejects("starts at session 5", phrase(4, en="{pron} {who}.", es="{pron} {who}.", say="{pron} {who}"))

    def test_session_must_contain(self):
        def no_people(d):
            d["phrases"][1].update(en="I'm a big {relation}.", es="Soy {relation}.", say="aim a big {relation}")
            d["phrases"][2].update(en="I'm a big fan.", es="Soy muy fanático/a.", say="aim a big fan")
            d["phrases"][3].update(en="I'm {trait}.", es="Soy {trait}.", say="aim {trait}")
            d["phrases"][4].update(en="I like {buddyteam}.", es="Me gusta {buddyteam}.", say="ai laik {buddyteam}")
        self.rejects("session 5 needs at least two phrases about the learner's own person", no_people, F5)
        self.rejects("session 8 needs at least two phrases with was", lambda d: [
            d["phrases"][i].update(en=d["phrases"][i]["en"].replace("was", "am"), say=d["phrases"][i]["say"].replace("uas", "am"))
            for i in (0, 2, 3, 4)], F8)

    def test_own_past(self):
        self.rejects("starts with I, It, We or My", phrase(1, en="The race was {how}.", es="La carrera estuvo {how}.", say="de reis uas {how}"), F8)

    def test_core_carries_five_new_words(self):
        self.rejects("the core (p1 to p3) carries 6 new words", lambda d: d["words"].__setitem__(
            1, {"en": "my", "es": "mi", "say": "mai"}) or d["words"].insert(2, {"en": "favorite", "es": "favorito", "say": "FEI-vrit"}))

    # ----- hunt -----
    def test_hunt(self):
        self.rejects("exactly 3 things", lambda d: d["hunt"].pop())
        self.rejects("is not made of this lesson's words", lambda d: d["hunt"][0].update(en="engine", es="motor", say="EN-yin"))
        self.rejects("at most one item is heard-only", lambda d: d["hunt"][0].update(heard=True), F5)
        self.rejects("missing fields", lambda d: d.pop("hunt"))

    # ----- checkpoints -----
    def test_checkpoint(self):
        self.rejects("exactly 12 entries", lambda d: d["review"].pop(), F6)
        self.rejects("core phrases only", lambda d: d["review"][0].update(phrase="p5"), F6)
        self.rejects("reviews sessions 1 to 5", lambda d: d["review"][0].update(lesson="formula1-8"), F6)
        self.rejects("at least two core phrases from each", lambda d: d["review"].__setitem__(
            11, {"lesson": "formula1-2", "phrase": "p3"}), F6)
        self.rejects("exactly 5 entries", lambda d: d["dialogue"].pop(), F6)
        self.rejects("unknown fields", lambda d: d.update(phrases=[]), F6)
        self.rejects("kind must be", lambda d: d.update(kind="lesson"), F6)

    # ----- topics being written, and whole topics -----
    def test_pending_then_complete(self):
        # Every topic is whole now, so the unfinished topics are made here: Formula 1 with sessions 1, 5, 6 and 8,
        # data-science with session 1 only, and pets with nothing. A topic being written has nothing after the
        # sessions it has, so every later session goes too, however far the real topic is written.
        gone = [f"formula1-{k}.json" for k in (2, 3, 4, 7, 9)] + ["formula1-[1-9]?.json", "data-science-[2-9].json",
                                                                  "data-science-[1-9]?.json", "pets-*.json"]
        out = self.accepts(remove=gone)
        self.assertRegex(out, r"PENDING content/lessons/formula1-6\.json: review\[\d+\]: formula1-[234] is not written yet")
        self.rejects("sessions [2, 3, 4, 7, 9, 10, 11, 12] are missing", args=["--complete"], remove=gone)
        self.rejects("topic formula1: sessions", args=["--complete", "formula1"], remove=gone)
        self.rejects("topic data-science: sessions [2, 3", args=["--complete", "data-science"], remove=gone)
        self.rejects("no valid lesson of this topic", args=["--complete", "pets"], remove=gone)
        self.accepts(args=["--complete"])  # the real content: nothing pending, no session missing
        # a lesson past its topic's last session: business made a three-session topic in the copy (every real topic
        # goes to 12 now), with its later lessons gone
        cat = json.loads((ROOT / "content/catalogue.json").read_text(encoding="utf-8"))
        next(t for t in cat["topics"] if t["id"] == "business")["sessions"] = 3
        self.rejects("topic business goes up to session 3", lambda d: d.update(topic="business", id="business-5"), F5,
                     write={"content/catalogue.json": cat}, remove=["business-[4-9].json", "business-[1-9]?.json"])
        self.rejects("differs from the same slot", lambda d: d["slots"][3].update(ask_es="¿Con quién?"), F8)
        self.rejects("has no phrase", lambda d: d["review"][0].update(phrase="p9"), F8)
        # a sound is used once per topic in its stretch of the course: a second lesson of unit 5 with daily-life-21's
        again = lambda ex: {"content/lessons/daily-life-23.json": dict(ex[EX21], id="daily-life-23", lesson=23)}
        self.accepts(**with_example())
        self.rejects("sound 'final' was already the sound of session 21 of daily-life", **with_example(also=again))

    # ----- rules added when the batches were merged -----
    def test_both_genders_spanish(self):
        self.rejects("Spanish with both genders (solo/a)", lambda d: d["slots"][3]["options"][0].update(es="solo/a"))
        self.rejects("Spanish with both genders (profesor/a)", phrase(0, es="Soy profesor/a."))
        self.rejects("Spanish with both genders (El/la)", lambda d: d["tip"].update(text_es=d["tip"]["text_es"] + " El/la fan."))
        self.rejects("Spanish with both genders (amigo/a)", lambda d: d["hunt"][0].update(es="amigo/a"), F5)  # not resolved there
        self.accepts(lambda d: d["slots"][1]["options"][0].update(es="jefe/a"), F5)  # about the person the learner names
        # about the learner: in square brackets, anywhere; the page writes it from the learner's own answer
        self.accepts(phrase(0, es="Me gusta la Fórmula 1 y soy [profesor/a]."))
        self.accepts(lambda d: d["tip"].update(text_es=d["tip"]["text_es"] + " Estoy [cansado/a]."))
        self.rejects("Spanish with both genders ([, ])", phrase(0, es="Me gusta [la] Fórmula 1."))
        p8 = "content/lessons/pets-8.json"  # the learner's feeling must not follow the pet's gender
        self.rejects("is not about the person or pet", lambda d: d["slots"][1]["options"][0].update(es="preocupado/a"), p8)
        # the same in a question to the learner, and in any phrase that does not carry the person
        self.rejects("q3 ('Were you nervous?') is not about the person or pet",
                     lambda d: d["dialogue"][2].update(es="¿Estabas nervioso/a?"), p8)
        self.rejects("p3 ('It was {how}.') is not about the person or pet",
                     lambda d: d["slots"][2]["options"][0].update(es="rápido/a"), p8)
        self.accepts(lambda d: d["dialogue"][2].update(es="¿Estabas [nervioso/a]?"), p8)
        c2 = "content/lessons/cars-2.json"
        self.rejects("Spanish with both genders", lambda d: d.pop("agree"), c2)
        self.rejects("agree: 'ride' must be a choice slot", lambda d: d["slots"][0]["options"][0].pop("g"), c2)
        self.rejects("agree: 'nothing' must be a choice slot", lambda d: d.update(agree="nothing"), c2)

    # ----- a topic's gate, the variant wordings it selects, and options that share their English -----
    def test_gate_variants_and_option_keys(self):
        cat, p1, p2 = "content/catalogue.json", "content/lessons/pets-1.json", "content/lessons/pets-2.json"
        pets = lambda d: next(t for t in d["topics"] if t["id"] == "pets")
        self.rejects("is not a row of content/interests.json", lambda d: pets(d)["gate"]["options"][2]["route"]["rows"][0].update(row="unicorns"), cat)
        self.rejects("a gate has exactly ask_es and two to four options", lambda d: pets(d)["gate"].update(options=[]), cat)
        self.rejects("a gate needs an answer that changes something", lambda d: pets(d)["gate"].update(options=[{"id": "yes", "es": "Sí"}, {"id": "no", "es": "No"}]), cat)
        self.rejects("variants: one object per gate answer", lambda d: d["variants"].update(other=d["variants"]["loved"]), p1)
        self.rejects("variants: one object per gate answer", lambda d: d["variants"]["loved"].update(format=3), p1)
        # a variant is a whole lesson for its learner: the same rules, and the same words taught in order
        self.rejects("[variant loved] content/lessons/pets-1.json: phrases[1]", lambda d: d["variants"]["loved"]["phrases"][0].update(
            en="I don't have {pet}.", say="ai dount jav {pet}"), p1)
        self.rejects("[variant loved] content/lessons/pets-2.json: phrases[3]: 'forget' is not in 'words'",
                     lambda d: d["variants"]["loved"]["words"].pop(3), p2)
        self.rejects("[variant loved] content/lessons/pets-2.json: slot {petname} differs",
                     lambda d: d["variants"]["loved"]["slots"][0].update(ask_es="¿Cómo se llama?"), p2)
        self.accepts(lambda d: d.pop("variants"), "content/lessons/pets-12.json")  # a lesson may have no variant
        # two options with the same English need a key; a key is also an option's earlier English, which learners
        # saved before it was corrected (data-science-10: «the code», "k": "my code", army round 5), and nothing else
        self.rejects("two options have the same English text", lambda d: d["slots"][1]["options"][1].pop("k"), p1)
        self.rejects("option key 'a cat'", lambda d: d["slots"][1]["options"][1].update(k="a cat"), p1)
        self.rejects("option key 'two cats'", lambda d: d["slots"][1]["options"][5].update(k="two cats"), p1)
        self.rejects("option key 'a very big dog'", lambda d: d["slots"][1]["options"][5].update(k="a very big dog"), p1)
        self.rejects("option key 'Big dog'", lambda d: d["slots"][1]["options"][5].update(k="Big dog"), p1)
        self.accepts(lambda d: d["slots"][1]["options"][0].update(k="now"), "content/lessons/pets-19.json")

    # ----- what a line says once it is filled (army round 5, tester `content`) -----
    def test_respelling_sounds(self):
        # z is the th of think and nothing else; a th before a final s keeps the s; a number is spelled as it sounds
        sys.path.insert(0, str(ROOT / "tools"))
        from content_check.say import say_sound_problem
        for word, say in (("sandwiches", "SAND-ui-chis"), ("think", "zink"), ("months", "manzs"), ("baths", "bazs"),
                          ("myths", "mizs"), ("clothes", "klous"), ("3", "zrii"), ("music", "MIU-sik")):
            self.assertIsNone(say_sound_problem(word, say), word)
        self.assertIn("z is the th of think", say_sound_problem("sandwiches", "SAND-ui-chiz"))
        self.assertIn("z is the th of think", say_sound_problem("jazz", "yaz"))
        self.assertIn("the final s of 'months' is said", say_sound_problem("months", "manz"))
        self.rejects("slots[2].options[2]: respelling 'SAND-ui-chiz' (for 'sandwiches'): z is the th of think",
                     lambda d: d["slots"][2]["options"][2].update(say="de SAND-ui-chiz"), "content/lessons/travel-45.json")
        self.rejects("respelling 'manz' (for 'months'): the final s of 'months' is said",
                     lambda d: d["slots"][1]["options"][0].update(say="a fiu manz"), "content/lessons/pets-17.json")
        self.rejects("'jazz' -> 'yaz': z is the th of think",
                     write={"content/lexicon/zz-test.json": {"format": 2, "words": {"jazz": "yaz"}}})

    def test_what_a_filled_line_says(self):
        def my_code(d):
            d["slots"][0]["options"][6].update(en="my code", es="mi código", say="mai koud")
            d["slots"][0]["options"][6].pop("k")
        # a question someone asks the learner never says the learner's own «my» (C-5)
        self.rejects("dialogue[1]: 'Did you finish {unfinished}?' with ['my code']: the one who asks would say «my»",
                     my_code, "content/lessons/data-science-10.json")
        # «And you?» gives the question back: what follows asks about the other person (C-11)
        self.rejects("phrases[4]: 'And you? What day is it today?': «And you?» gives the question back",
                     phrase(4, en="And you? What day is it today?", es="¿Y tú? ¿Qué día es hoy?", say="and iu uat dei is it tu-DEI"),
                     "content/lessons/daily-life-20.json")
        # «a few» is «unos pocos» or «unos» (C-13)
        self.rejects("«a few books» = «pocos libros»: «a few» is «unos pocos» or «unos»",
                     lambda d: d["slots"][1]["options"][1].update(es="pocos libros"), "content/lessons/reading-23.json")
        # Spanish about the learner takes their gender; written out in both forms it passes (C-19)
        dl43 = "content/lessons/daily-life-43.json"
        self.rejects("tip.title_es: «estás seguro»: Spanish about the learner takes their gender, «[seguro/a]»",
                     lambda d: d["tip"].update(title_es="Cuando no estás seguro"), dl43)
        self.accepts(lambda d: d["tip"].update(title_es="Cuando no estás seguro o segura"), dl43)
        # straight apostrophes, as in the phrases (C-19)
        self.rejects("words[0].note_es: 'Después va la acción sin cambios: I didn’t finish.': write the straight apostrophe",
                     lambda d: d["words"][0].update(note_es="Después va la acción sin cambios: I didn’t finish."),
                     "content/lessons/programming-10.json")
        # a generated topic gets warnings, which never send a draft to repair
        sys.path.insert(0, str(ROOT / "tools"))
        from content_check.lesson.sense import rule_sense
        from content_check.report import Report
        lesson = json.loads((ROOT / dl43).read_text(encoding="utf-8"))
        lesson["tip"]["title_es"] = "Cuando no estás seguro"
        for topic, errors, warnings in (("daily-life", 1, 0), ("gen-beekeeping", 0, 1)):
            st = types.SimpleNamespace(rep=Report(), where="x", lesson=dict(lesson, topic=topic))
            rule_sense(st)
            self.assertEqual((len(st.rep.errors), len(st.rep.warnings)), (errors, warnings), (topic, st.rep.errors, st.rep.warnings))

    def test_years_still_answer(self):
        # «this year», «last year», then every year before them, whatever the year (C-12): a warning, as it depends on
        # the date
        p19 = "content/lessons/pets-19.json"
        with mock.patch.dict(os.environ, {"CONTENT_TODAY": "2027-12-31"}):
            self.assertNotIn("no answer for", self.accepts(file=p19))
        with mock.patch.dict(os.environ, {"CONTENT_TODAY": "2028-01-01"}):
            out = self.accepts(file=p19)
        self.assertIn("WARNING content/lessons/pets-19.json: slots[1]: no answer for [2026] in 2028", out)
        self.assertIn("WARNING [variant loved] content/lessons/pets-19.json: slots[1]: no answer for [2026] in 2028", out)

    def test_lines_of_round_5_stay_fixed(self):
        """What tester content found in round 5 and no rule of the validator reads: each line as it is fixed."""
        les = {f.stem: json.loads(f.read_text(encoding="utf-8")) for f in (ROOT / "content/lessons").glob("*.json")}
        item = lambda lid, part, i: next(x for x in les[lid][part] if x["id"] == i)
        slot = lambda lesson, sid: next(s for s in lesson["slots"] if s["id"] == sid)
        # C-8: «I use Python.» and then «I don't know Python.»: p5 says it is not known well
        self.assertEqual(item("programming-13", "phrases", "p5")["en"], "I don't know {newtech} well.")
        # C-10: reading-2's second question names no one answer of «¿Cómo es tu libro favorito?»
        q2 = item("reading-2", "dialogue", "q2")
        self.assertEqual(q2["answer"], "p3")
        named = [o["en"] for o in slot(les["reading-2"], "feel")["options"] if f" {o['en']} " in " " + q2["en"].rstrip("?") + " "]
        self.assertEqual(named, [], q2["en"])
        # C-14
        self.assertIn({"en": "gardening", "es": "la jardinería", "say": "GAR-de-ning"}, slot(les["daily-life-24"], "plike")["options"])
        # C-15: «¿Cómo fue la visita…?»: words that agree with «la visita»; the «loved» variant keeps «ese día»
        p8 = les["pets-8"]
        self.assertEqual([o["es"] for o in slot(p8, "how")["options"]], ["rápida", "cara", "fácil", "difícil", "larga"])
        self.assertEqual(item("pets-8", "phrases", "p3")["es"], "La visita fue {how}.")
        self.assertEqual(next(x for x in p8["variants"]["loved"]["phrases"] if x["id"] == "p3")["es"], "Fue {how}.")
        # C-16: one Spanish for «on the bus» in every lesson
        bus = {o["es"] for lesson in les.values() for s in lesson.get("slots", []) for o in s.get("options", []) if o["en"] == "on the bus"}
        self.assertEqual(bus, {"en la micro"})
        # C-17: every kind of reading in reading-5's list has its article («muy fanático de la ciencia ficción»)
        self.assertTrue(all(o["es"].split()[0] in ("el", "la", "los", "las") for o in slot(les["reading-5"], "bkind")["options"]))
        # C-19: a man's voice says «chico»
        line = next(x for x in les["cooking-51"]["listen"]["lines"] if x["en"] == "My mom. When I was young.")
        self.assertEqual((line["who"], line["es"]), ("b", "Mi mamá. Cuando era chico."))

    def test_review_is_core_only(self):
        self.rejects("review names core phrases only", lambda d: d["review"][0].update(phrase="p4"), F8)

    def test_small_allowances(self):
        fam = "content/lessons/family-1.json"  # teaches "I live"

        def verb_as_adverb(d):
            for p in d["phrases"]:
                p["say"] = p["say"].replace("ai liv ", "ai laiv ")
        self.rejects("'live' must be respelled liv", verb_as_adverb, fam)

        def live_alone(say):  # "live" alone in a sound (a lesson of unit 5: earlier ones have no sound) is either word
            def mutate(d):
                d["slots"][2]["options"][0] = {"en": "live music", "es": "la música en vivo", "say": "laiv MIU-sik"}
                d["sound"].update(id="long-i", words=[{"en": "live", "say": say, "mark": "i"}])
            return with_example(mutate)
        self.accepts(**live_alone("liv"))
        self.accepts(**live_alone("laiv"))
        self.rejects("'live'", **live_alone("lev"))
        self.accepts(lambda d: d["tip"].update(text_es=d["tip"]["text_es"] + " Se pregunta «Do you like it?»."))
        self.rejects("opening mark", lambda d: d["tip"].update(text_es=d["tip"]["text_es"] + " Se pregunta así?"))

    def test_note_with_nothing_reached(self):
        sys.path.insert(0, str(ROOT / "tools"))
        import validate_content as v
        h = json.loads((ROOT / "content/handoff.json").read_text(encoding="utf-8"))
        text, _ = v.build_handoff(h, "primeras", ["I like tea."], "Ana", "x", {"title": "Yo y mi tema", "ok": 0, "total": 0})
        self.assertIn("CLASE PASADA: Yo y mi tema.\n", text)
        self.assertNotIn("0 de 0", text)
        # a title that is a question keeps its own mark (tester round 4, p9: «¿Tienes mascota?.»)
        text, _ = v.build_handoff(h, "primeras", ["I like tea."], "Ana", "x", {"title": "¿Tienes mascota?", "ok": 0, "total": 0})
        self.assertIn("CLASE PASADA: ¿Tienes mascota?\n", text)

    # ----- the generic topic and the interest table -----
    def test_generic_topic(self):
        g = "content/lessons/my-interest-1.json"
        out = self.accepts(write={g: generic_lesson()}, args=["--render", "my-interest"])
        self.assertIn("I like fishing.", out)
        self.assertIn("Juego ajedrez los fines de semana.", out)
        bad = generic_lesson()
        bad["phrases"][0].update(en="I like my hobby.", es="Me gusta mi pasatiempo.", say="ai laik mai JA-bi")
        bad["phrases"][1].update(en="I'm happy {when}.", es="Estoy feliz {when}.", say="aim JA-pi {when}")
        bad["phrases"][2].update(en="I'm happy {who}.", es="Estoy feliz {who}.", say="aim JA-pi {who}")
        bad["dialogue"][0].update(en="Do you like fans?", es="¿Te gustan?", say="du iu laik fans")
        bad["dialogue"][1].update(en="When are you happy?", es="¿Cuándo?", say="uen ar iu JA-pi")
        self.rejects("a generic lesson uses {thing} or {do}", write={g: bad})
        self.rejects("only exists in the generic topic", phrase(0, en="I like {thing}.", es="Me gusta {thing}.", say="ai laik {thing}"))

    def test_interest_table(self):
        f = "content/interests.json"
        self.rejects("cannot be used in an interest", lambda d: d["rows"][0]["do"].update(en="can go fishing", say="kan gou FI-shing"), f)
        self.rejects("is already in topic", lambda d: d["rows"][0]["keywords"].append("futbol"), f)
        self.rejects("has exactly", lambda d: d["rows"][0]["do"].pop("es_inf"), f)
        self.rejects("expected", lambda d: d["tests"].append({"text": "me gusta la pesca", "expect": ["chess"]}), f)

    def test_catalogue(self):
        f = "content/catalogue.json"
        self.rejects("sessions must be 3 or 12", lambda d: d["topics"][0].update(sessions=5), f)
        self.rejects("search_en", lambda d: d["topics"][0].pop("search_en"), f)
        self.rejects("already in", lambda d: d["topics"][0]["keywords"].append("ferrari"), f)
        self.rejects("exactly one topic must have kind: generic", lambda d: d["topics"].pop(), f)
        # 'broad': keywords of the topic itself that only shelter a field of their own (docs/lesson-generator.md)
        office = lambda d: next(t for t in d["topics"] if t["id"] == "office")
        self.rejects("broad: a list of this topic's own keywords", lambda d: office(d)["broad"].append("futbol"), f)
        self.rejects("broad: a list of this topic's own keywords", lambda d: office(d).update(broad=[]), f)
        self.rejects("every keyword is broad", lambda d: office(d).update(broad=list(office(d)["keywords"])), f)
        # A name and an emoji are text, never markup: a generated topic's come from a model fed by a stranger's words
        # (tester sec, S-1), and the worker validates each one with these rules before it is published.
        self.rejects("no <, > or &", lambda d: d["topics"][0].update(name_es="Fútbol<img src=x onerror=alert(1)>"), f)
        self.rejects("no <, > or &", lambda d: d["topics"][0].update(name_es="Fútbol & más"), f)
        for bad in ("<b>⚽</b>", "⚽<img src=x>", "pelota", "⚽⚽⚽⚽⚽⚽⚽⚽⚽⚽⚽"):
            self.rejects("must be one emoji", lambda d, e=bad: d["topics"][0].update(emoji=e), f)
        self.accepts(lambda d: d["topics"][0].update(emoji="👨‍👩‍👧‍👦"), f)
        self.rejects("no <, > or &", lambda d: d["phrases"][0].update(es="Hola <b>soy</b> {name}."))

    # ----- lexicon: shared file plus one file per batch -----
    def test_batch_lexicon(self):
        ok = {"content/lexicon/z.json": {"format": 2, "words": {"engine": "EN-yin"}}}
        self.accepts(write=ok)
        self.rejects("must be respelled EN-yin", lambda d: d["hunt"][2].update(en="engine", es="motor", say="EN-chin", heard=True),
                     F5, write=ok)
        self.rejects("the shared lexicon wins", write={"content/lexicon/z.json": {"format": 2, "words": {"like": "lak"}}})
        self.rejects("two batches must agree", write={
            "content/lexicon/y.json": {"format": 2, "words": {"engine": "EN-yin"}},
            "content/lexicon/z.json": {"format": 2, "words": {"engine": "EN-chin"}}})

    # ----- hand-off and note -----
    def test_handoff(self):
        f = "content/handoff.json"
        self.rejects("note line", lambda d: d["parts"]["close_first"].remove("No alcanzamos: (números)"), f)
        self.rejects("lacks {week}", lambda d: d["parts"]["head"].remove("ESTA SEMANA: {week}"), f)
        self.rejects("lacks {scene}", lambda d: d["parts"]["historia"].pop(5), f)
        self.rejects("worst case", lambda d: d.update(max_chars=3000), f)
        self.rejects("a part that does not exist", lambda d: d["templates"]["primeras"].append("nothing"), f)
        self.rejects("role-play with Sam", lambda d: d["scenes"].pop("7"), f)
        self.rejects("the page's line", lambda d: d["stages"]["sell"].pop("situaciones"), f)
        self.rejects("lacks the promise", lambda d: d["parts"]["head"].pop(13), f)
        # The learner ends it, never the tutor, and there is material ready to go on (a real learner, 5 Dec 2026).
        self.rejects("lacks the promise '¿Seguimos un ratito más?'", lambda d: d["parts"]["keep_going"].pop(0), f)
        self.rejects("lacks the promise 'nunca por tu cuenta'", lambda d: d["parts"]["close_later"].__setitem__(
            2, d["parts"]["close_later"][2].replace("nunca por tu cuenta", "cuando te parezca")), f)
        self.rejects("lacks {scene_more}", lambda d: d["parts"]["more_situaciones"].pop(3), f)
        self.rejects("scenes_more.7", lambda d: d["scenes_more"].pop("7"), f)
        self.rejects("continue_templates conversemos lacks {phrases}", lambda d: d["parts"]["seguir_head"].remove("{phrases}"), f)
        self.rejects("continue_templates historia names a part", lambda d: d["continue_templates"]["historia"].append("nothing"), f)
        # After the talk the learner comes back to close the class: the line back, by where the page is open.
        self.rejects("lacks the line back to the page", lambda d: d["parts"]["close_first"].remove(
            "Ahora vuelve a Ya Entendí para cerrar tu clase: {return}."), f)
        self.rejects("returns.android", lambda d: d["returns"].pop("android"), f)
        self.rejects("returns.computer", lambda d: d["returns"].update(computer="abre https://ejemplo.cl"), f)
        self.rejects("parsed as", lambda d: d["note_tests"][0]["expect"].update(ok=[1]), f)
        self.rejects("self_report", lambda d: d["self_report"].pop("ask_hard"), f)

    def test_handoff_cuts_in_order(self):
        sys.path.insert(0, str(ROOT / "tools"))
        import validate_content as v
        h = json.loads((ROOT / "content/handoff.json").read_text(encoding="utf-8"))
        h = copy.deepcopy(h)
        phrases = ["I like Formula 1."] * 5
        last = {"title": "La clase anterior", "ok": 4, "total": 5, "comment": "Muy bien el equipo."}
        full, cuts = v.build_handoff(h, "primeras", phrases, "Camila", "Fórmula 1, clase 2", last,
                                     ["R one.", "R two."], "Tuve inglés 4 días.")
        self.assertEqual(cuts, [])
        self.assertIn("ESTA SEMANA: Tuve inglés 4 días.", full)
        self.assertIn('algunas quedaron para repasar. Mi profe anotó: "Muy bien el equipo."', full)
        self.assertNotRegex(full, r"\d de \d")
        h["max_chars"] = len(full) - 1
        text, cuts = v.build_handoff(h, "primeras", phrases, "Camila", "Fórmula 1, clase 2", last,
                                     ["R one.", "R two."], "Tuve inglés 4 días.")
        self.assertEqual(cuts, ["week"])
        self.assertIn("ESTA SEMANA: sin datos", text)
        two_taps = {"title": "La clase anterior", "how": "dificil", "hard": "I like Formula 1."}
        text, _ = v.build_handoff(json.loads((ROOT / "content/handoff.json").read_text(encoding="utf-8")),
                                  "primeras", phrases, "Camila", "x", two_taps)
        self.assertIn("Me costó bastante. La que más me costó: I like Formula 1.", text)
        first, _ = v.build_handoff(h, "primeras", phrases, "Camila", "x")
        self.assertIn("CLASE PASADA: ninguna, es mi primera clase", first)


    # ----- week 3 (docs/course-plan.md): strands, asking back, reactions, replies -----
    def test_unit_3(self):
        S13, S15, F14 = "content/lessons/soccer-13.json", "content/lessons/soccer-15.json", "content/lessons/family-14.json"
        # Questions from unit 3 may sit in the core (soccer-15 opens with one), up to three; at least one is needed.
        self.assertTrue(json.loads((ROOT / S15).read_text(encoding="utf-8"))["phrases"][0]["en"].endswith("?"))
        self.rejects("at most 3 of the five phrases are questions", lambda d: [d["phrases"][i].update(
            en="Do you like soccer?", es="¿Te gusta el fútbol?", say="du iu laik SA-ker") for i in (0, 3, 4)], S13)
        self.rejects("at least one question the learner asks", lambda d: d["phrases"][2].update(
            en="I like soccer.", es="Me gusta el fútbol.", say="ai laik SA-ker") or d["phrases"][2].pop("reply"), S13)
        # A reaction is true as an answer to someone else: p4 or p5 only; and nothing of unit 3 before it.
        self.rejects("is a reaction", phrase(0, en="Me too.", es="Yo también.", say="mi tu"), S13)
        self.rejects("a statement starts with", phrase(2, en="Me too.", es="Yo también.", say="mi tu"), "content/lessons/soccer-3.json")
        self.rejects("'them' is allowed from session 13", phrase(1, en="I {able} play them.", es="{able} jugarlos.", say="ai {able} plei dem"),
                     "content/lessons/soccer-3.json")
        # A reply is a short listed answer on a question, from unit 3, with taught words and at most two new ones.
        self.rejects("reply is only for a question", lambda d: d["phrases"][0].update(reply=d["phrases"][2]["reply"]), S13)
        self.rejects("reply has exactly en, es and say", lambda d: d["phrases"][2]["reply"].update(en="Yes, I do, {team}."), S13)
        self.rejects("are not words of the learner", lambda d: d["phrases"][2]["reply"].update(
            en="Absolutely, I adore football matches.", es="Claro, adoro los partidos.", say="AB-so-lut-li ai a-DOR FUT-bol MA-chis"), S13)
        # Strands: a life topic writes only life sessions, a hobby only topic sessions; later units wait for their rows.
        self.rejects("is a life-strand class", lambda d: d.update(topic="soccer", id="soccer-14"), F14)
        self.rejects("lesson must be a session number, 1 to 52", lambda d: d.update(id="soccer-53", lesson=53), S13)
        # Each strand stands alone: no review from the other strand, no word only the other strand taught, no
        # sentence said again word for word.
        self.rejects("is in the other strand", lambda d: d["review"].__setitem__(0, {"lesson": "daily-life-14", "phrase": "p1"}),
                     "content/lessons/daily-life-15.json")
        self.rejects("'fan' is not in 'words'", lambda d: d["words"].pop(next(i for i, w in enumerate(d["words"]) if w["en"] == "a fan of")), S13)
        # daily-life's later lessons are met by learners of every topic: they never count on daily-life 1 to 3.
        self.rejects("'lot' is not in 'words'", lambda d: d["words"].pop(0), "content/lessons/daily-life-14.json")
        self.rejects("'Sorry' is not in 'words'", phrase(4, en="Sorry? That's nice.", es="¿Perdón? Qué lindo.", say="SA-ri dats nais"),
                     "content/lessons/daily-life-16.json")
        self.rejects("is already a phrase of soccer-1", phrase(3, en="I watch the games {when}.", es="Veo los partidos {when}.",
                                                               say="ai uach de gueims {when}"), S13)
        # Whole units: started means every class of the topic's strand; the fallback has all four.
        self.rejects("unit 3 is started but sessions [15] are missing", args=["--complete"], remove=["soccer-15.json"])
        self.rejects("sessions [14] are missing: the fallback", args=["--complete"], remove=["daily-life-14.json"])
        out = self.accepts(remove=["soccer-15.json"])
        self.assertNotIn("PENDING", out.replace("PENDING content/lessons/soccer", ""))
        # The hand-off names the week and carries the replies the tutor may say.
        out = self.accepts(args=["--prompt", "soccer-13"])
        self.assertIn("CLASE DE HOY: Fútbol, semana 3, clase 1: ¿Y a ti te gusta?", out)
        self.assertIn("respuesta que va al lado: And you? Do you like soccer? → Yes, I do. Me too.", out)
        self.assertNotIn("respuesta que va al lado", self.accepts(args=["--prompt", "soccer-3"]))


if __name__ == "__main__":
    unittest.main()

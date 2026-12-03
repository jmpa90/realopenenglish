"""Tests for tools/validate_content.py: the real content must pass, and each rule must reject a broken copy.

Run: python3 -m unittest tools/test_validate_content.py   (from the repository root)
"""
import copy
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
F1 = "content/lessons/formula1-1.json"
F5 = "content/lessons/formula1-5.json"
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
            {"id": "p4", "en": "I'm a big fan.", "es": "Soy muy fanático/a.", "say": "aim a big fan"},
            {"id": "p5", "en": "I like my free time.", "es": "Me gusta mi tiempo libre.", "say": "ai laik mai fri taim"}],
        "words": [
            {"en": "I like", "es": "me gusta", "say": "ai laik"}, {"en": "I'm", "es": "soy", "say": "aim"},
            {"en": "a big fan", "es": "muy fanático/a", "say": "a big fan"}, {"en": "my", "es": "mi", "say": "mai"},
            {"en": "free", "es": "libre", "say": "fri"}, {"en": "time", "es": "tiempo", "say": "taim"}],
        "tip": {"id": "i-like", "title_es": "I like", "text_es": "I like es «me gusta».", "phrases": ["p1"]},
        "sound": {"id": "silent-e", "title_es": "La e final", "text_es": "La e de like no suena.",
                  "words": [{"en": "like", "say": "laik"}]},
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
            {"id": "q3", "en": "Are you a fan?", "es": "¿Eres fanático/a?", "say": "ar iu a fan",
             "answer": "p4", "keywords": ["fan"]}],
    }


class ValidatorTest(unittest.TestCase):
    maxDiff = None

    def run_copy(self, mutate=None, file=F1, args=(), write=None):
        """Copies content/ and tools/ to a temporary folder, applies one change and runs the validator there."""
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            shutil.copytree(ROOT / "content", tmp / "content")
            shutil.copytree(ROOT / "tools", tmp / "tools", ignore=shutil.ignore_patterns("__pycache__"))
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
        self.assertIn("MIS FRASES:", out)

    # ----- format, respelling, Spanish (kept from format 1) -----
    def test_format_and_fields(self):
        self.rejects("format must be 2", lambda d: d.update(format=1))
        self.rejects("unknown fields", lambda d: d.update(notes="x"))
        self.rejects("exactly 5", lambda d: d["phrases"].pop())
        self.rejects("not in content/catalogue.json", lambda d: d.update(topic="astronomy"))
        self.rejects("kind must be", lambda d: d.update(kind="checkpoint"))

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
        self.rejects("'has' is not allowed", phrase(1, en="My team has {team}."))
        self.rejects("only verbs allowed", phrase(1, en="My favorite team and {team}."))
        self.rejects("use the {pron} or {poss} slot", phrase(2, en="He's a big fan.", es="Él es muy fanático.", say="jis a big fan"), F5)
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
        out = self.accepts()
        self.assertIn("PENDING content/lessons/formula1-6.json: review[6]: formula1-2 is not written yet", out)
        self.rejects("sessions [2, 3, 4, 7, 9, 10, 11, 12] are missing", args=["--complete"])
        self.rejects("topic formula1: sessions", args=["--complete", "formula1"])
        self.rejects("topic data-science: sessions [2, 3", args=["--complete", "data-science"])
        self.rejects("no valid lesson of this topic", args=["--complete", "pets"])
        self.rejects("goes up to session 3", lambda d: d.update(topic="soccer", id="soccer-5"), F5)
        self.rejects("differs from the same slot", lambda d: d["slots"][3].update(ask_es="¿Con quién?"), F8)
        self.rejects("has no phrase", lambda d: d["review"][0].update(phrase="p9"), F8)
        self.rejects("already the sound", lambda d: d["sound"].update(id="silent-e"), F5)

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
        self.rejects("note line", lambda d: d["templates"]["beginner"].remove("No alcanzamos: (números)"), f)
        self.rejects("lacks {week}", lambda d: d["templates"]["checkpoint"].remove("ESTA SEMANA: {week}"), f)
        self.rejects("worst case", lambda d: d.update(max_chars=1200), f)
        self.rejects("parsed as", lambda d: d["note_tests"][0]["expect"].update(ok=[1]), f)
        self.rejects("self_report", lambda d: d["self_report"].pop("ask_hard"), f)

    def test_handoff_cuts_in_order(self):
        sys.path.insert(0, str(ROOT / "tools"))
        import validate_content as v
        h = json.loads((ROOT / "content/handoff.json").read_text(encoding="utf-8"))
        h = copy.deepcopy(h)
        phrases = ["I like Formula 1."] * 5
        last = {"title": "La clase anterior", "ok": 4, "total": 5, "comment": "Muy bien el equipo."}
        full, cuts = v.build_handoff(h, "beginner", phrases, "Camila", "Fórmula 1, clase 2", last,
                                     ["R one.", "R two."], "4 de 7 días con inglés.")
        self.assertEqual(cuts, [])
        self.assertIn("ESTA SEMANA: 4 de 7 días con inglés.", full)
        self.assertIn("Nota: 4 de 5 frases bien. Muy bien el equipo.", full)
        h["max_chars"] = len(full) - 1
        text, cuts = v.build_handoff(h, "beginner", phrases, "Camila", "Fórmula 1, clase 2", last,
                                     ["R one.", "R two."], "4 de 7 días con inglés.")
        self.assertEqual(cuts, ["week"])
        self.assertIn("ESTA SEMANA: sin datos", text)
        two_taps = {"title": "La clase anterior", "how": "dificil", "hard": "I like Formula 1."}
        text, _ = v.build_handoff(json.loads((ROOT / "content/handoff.json").read_text(encoding="utf-8")),
                                  "beginner", phrases, "Camila", "x", two_taps)
        self.assertIn("Me costó bastante. La que más me costó: I like Formula 1.", text)
        first, _ = v.build_handoff(h, "beginner", phrases, "Camila", "x")
        self.assertIn("CLASE PASADA: ninguna, es mi primera clase", first)


if __name__ == "__main__":
    unittest.main()

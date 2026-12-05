"""Tests for units 4 to 12 of the validator (tools/content_check/units/unit04.py to unit12.py and the rules they
lean on): the two example lessons of docs/examples/ are valid, and each rule rejects a broken copy.

Run: python3 -m unittest tools/test_units.py   (from the repository root)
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
sys.path.insert(0, str(ROOT / "tools"))
from content_check import limits, registry  # noqa: E402
from content_check.lesson.listen import listen_needed  # noqa: E402
from content_check.lesson.phrases import past_forms  # noqa: E402

EX17, EX21 = "daily-life-17", "daily-life-21"


class FakeLesson:
    """What a unit's @needs function reads of a lesson: its phrases, its slots, who is a person."""

    def __init__(self, n, *texts, slots=None, people=("he", "person")):
        self.n, self.texts, self.slots, self.people = n, list(texts), slots or {}, people
        self.phrases = {f"p{i + 1}": {"id": f"p{i + 1}", "en": t} for i, t in enumerate(texts)}
        self.asked = sum(t.endswith("?") for t in texts)

    def is_person(self, sid):
        return sid in self.people

    def has(self, *ws):
        return sum(bool(set(ws) & set(t.lower().replace(".", "").replace(",", "").replace("?", "").split())) for t in self.texts)


def failed(n, *texts, **kw):
    """The needs of session n that these phrases do not meet."""
    return [what for ok, what in registry.session_needs(FakeLesson(n, *texts, **kw)) if not ok]


class UnitRows(unittest.TestCase):
    def test_every_unit_has_its_rows(self):
        self.assertEqual(limits.WRITTEN_UNTIL, 52)
        self.assertEqual(sorted(u["number"] for u in registry.UNITS), list(range(1, 13)))
        for n in range(17, 53):
            self.assertTrue(registry.NEEDS.get(n), f"session {n} has no 'must contain'")
            self.assertTrue([t for t, s in limits.TIPS.items() if n in s], f"session {n} has no tips")
            self.assertEqual(limits.unit_of(n), 4 + (n - 17) // 4)

    def test_words_open_at_their_unit(self):
        for word, n in (("does", 21), ("doesn't", 21), ("has", 21), ("likes", 21), ("i'd", 33), ("i'll", 45)):
            self.assertEqual(limits.ALLOWED_FROM[word], n)
            self.assertNotIn(word, limits.NEVER)
        for word in ("would", "could", "should", "will", "he", "she", "they", "i've", "he's", "her"):
            self.assertIn(word, limits.NEVER)
        self.assertEqual(limits.STATEMENT_OPENERS["i'd"], 33)
        self.assertEqual(limits.STATEMENT_OPENERS["let's"], 45)
        self.assertEqual(limits.QUESTION_OPENERS["does"], 21)
        self.assertEqual(limits.MY_VERBS["hurts"], 41)
        # units 1 to 3 keep their rows
        self.assertEqual(limits.STATEMENT_OPENERS["yes"], 13)
        self.assertEqual(limits.ALLOWED_FROM["them"], 13)
        self.assertEqual(limits.TIPS["questions-do"] & set(range(1, 17)), {3, 13, 14, 15, 16})

    def test_listen_is_needed_in_the_second_lesson_of_each_strand_from_unit_8(self):
        self.assertEqual([n for n in range(13, 53) if listen_needed(n)],
                         [n for u in range(8, 13) for n in (limits.unit_sessions(u)[2], limits.unit_sessions(u)[3])])

    def test_what_each_unit_must_contain(self):
        ok = {
            17: ("I get up at seven.", "It's five thousand pesos."),
            21: ("{he} lives in Chile.", "{person} doesn't like Mondays."),
            25: ("I usually get up early.", "First, I have breakfast."),
            29: ("I'm cooking now.", "What are you doing?"),
            33: ("I'd like a coffee, please.", "Can I have the bill?"),
            37: ("First, we went to the park.", "I saw my friends."),
            41: ("I feel tired.", "My head hurts."),
            45: ("Let's go to the park.", "Do you want to come?"),
            49: ("When I was young, I played soccer.", "Now I watch it on TV."),
        }
        bad = {
            17: ("I like my home.", "I get up early."),
            21: ("{he} is my friend.", "I like soccer."),
            25: ("I get up.", "I have breakfast."),
            29: ("I'm going to cook.", "I like the morning."),
            33: ("I want a coffee.", "I like tea."),
            37: ("I like the park.", "I see my friends."),
            41: ("I am tired.", "I like my home."),
            45: ("I'm going to cook.", "I like the park."),
            49: ("I play soccer.", "I like it."),
        }
        for n in ok:
            for k in range(n, n + 4):
                self.assertEqual(failed(k, *ok[n]), [], f"session {k}")
                self.assertTrue(failed(k, *bad[n]), f"session {k} must ask for its unit's forms")
        # a form in the options of a slot counts: "I'm {doing}." with "cooking"
        slots = {"doing": {"options": [{"en": "cooking"}, {"en": "watching TV"}]}}
        self.assertEqual(failed(29, "I'm {doing}.", "What are you doing?", slots=slots), [])
        # I'd is a chunk with like
        self.assertTrue(any("chunk" in w for w in failed(33, "I'd love a coffee, please.", "Can I have it?")))
        # a third-person verb about a team is not about the learner's person
        self.assertTrue(failed(21, "{team} plays on Sundays.", "{team} wins a lot."))

    def test_left_after_a_determiner_is_a_direction_not_the_past(self):
        # "It's on the left." (driving-35) gives directions; "I left at six." is the past of leave
        self.assertEqual(past_forms(["it's", "near", "here", "on", "the", "left"]), [])
        self.assertEqual(past_forms(["it's", "on", "your", "left"]), [])
        self.assertEqual(past_forms(["i", "left", "at", "six"]), ["left"])
        self.assertEqual(past_forms(["the", "bus", "left", "early"]), ["left"])
        self.assertEqual(past_forms(["it", "was", "on", "the", "left"]), ["was"])
        self.assertEqual(past_forms(["i", "didn't", "see", "it"]), ["didn't"])


class Examples(unittest.TestCase):
    maxDiff = None

    @classmethod
    def setUpClass(cls):
        cls.tmp = Path(tempfile.mkdtemp())
        shutil.copytree(ROOT / "content", cls.tmp / "content")
        shutil.copytree(ROOT / "tools", cls.tmp / "tools", ignore=shutil.ignore_patterns("__pycache__"))
        cls.examples = {x: json.loads((ROOT / f"docs/examples/{x}.json").read_text(encoding="utf-8")) for x in (EX17, EX21)}

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.tmp, ignore_errors=True)

    def run_with(self, mutate=None, which=EX21, args=()):
        lessons = copy.deepcopy(self.examples)
        if mutate:
            mutate(lessons[which])
        for name, data in lessons.items():
            (self.tmp / f"content/lessons/{data['id']}.json").write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
        try:
            return subprocess.run([sys.executable, str(self.tmp / "tools/validate_content.py"), *args],
                                  capture_output=True, text=True)
        finally:
            for f in (self.tmp / "content/lessons").glob("daily-life-*.json"):
                if int(f.stem.rsplit("-", 1)[1]) > 16:
                    f.unlink()

    def rejects(self, expect, mutate, which=EX21):
        r = self.run_with(mutate, which)
        self.assertEqual(r.returncode, 1, f"expected a failure mentioning {expect!r}\n{r.stdout}{r.stderr}")
        self.assertIn(expect, r.stderr)

    def test_the_examples_are_valid(self):
        r = self.run_with()
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertNotIn("PENDING", r.stdout + r.stderr)
        r = self.run_with(args=["--render", "daily-life", "--prompt", EX21])
        self.assertEqual(r.returncode, 0, r.stderr)
        for line in ("Alex lives near my home.", "He likes music.", "She doesn't like Mondays."):
            self.assertIn(line, r.stdout)

    def test_unit_4_questions_carry_their_reply(self):
        self.rejects("carries 'reply'", lambda d: d["phrases"][3].pop("reply"), EX17)

        def no_question(d):
            d["phrases"][0] = {"id": "p1", "en": "I get up late.", "es": "Me levanto tarde.", "say": "ai guet ap leit"}
            d["phrases"][3] = {"id": "p4", "en": "It's time to get up.", "es": "Es hora de levantarse.", "say": "its taim tu guet ap"}
        self.rejects("at least one question the learner asks, with its reply", no_question, EX17)

    def test_no_pronunciation_work_in_weeks_1_to_4(self):
        sound = self.examples[EX21]["sound"]
        self.rejects("has no 'sound'", lambda d: d.update(sound=copy.deepcopy(sound)) or d["sound"]["words"][0].update(
            en="late", say="leit", mark="t", mark_say="t"), EX17)
        self.assertEqual(limits.SOUND_LEGACY_UNTIL, 3)  # 0 once the lessons of units 1 to 3 have lost their sound
        # weeks 5 to 8: only the few sounds that change the meaning; the field may be left out
        self.rejects("changes the meaning or blocks understanding", lambda d: d["sound"].update(id="th-d"))
        self.assertEqual(self.run_with(lambda d: d.pop("sound")).returncode, 0)

    def test_no_session_after_52(self):
        self.rejects("later units wait", lambda d: d.update(id="daily-life-53", lesson=53), EX17)

    def test_third_person_only_about_a_named_person(self):
        self.rejects("{he} (He, She as a subject) starts at session 21", lambda d: d["phrases"][4].update(
            en="{he} is late.", es="Está tarde.", say="{he} is leit"), EX17)
        self.rejects("'likes' is allowed from session 21", lambda d: d["phrases"][4].update(
            en="My family likes to sleep late.", es="A mi familia le gusta dormir.", say="mai FA-mi-li laiks tu sliip leit"), EX17)
        self.rejects("only about a person or pet the learner named", lambda d: d["phrases"][4].update(
            en="My family likes to talk.", es="A mi familia le gusta hablar.", say="mai FA-mi-li laiks tu tok"))
        self.rejects("never the bare verb", lambda d: d["phrases"][0].update(
            en="{person} live {lives}.", say="{person} liv {lives}"))
        self.rejects("'she' is not allowed", lambda d: d["phrases"][4].update(
            en="I love to talk to she.", es="Me encanta hablar con ella.", say="ai lav tu tok tu shi"))

    def test_listen(self):
        lis = self.examples[EX21]["listen"]
        self.rejects("'listen' starts at session 21", lambda d: d.update(listen=copy.deepcopy(lis)), EX17)
        # (reported as pending here, because daily-life-19, which could teach the word, is not among the examples)
        r = self.run_with(lambda d: d["listen"]["lines"][1].update(en="Yes, I do. It's wonderful.", say="ies ai du its UAN-der-ful"))
        self.assertIn("['wonderful'] are not words the learner has", r.stdout + r.stderr)
        r = self.run_with(lambda d: d["listen"]["lines"][1].update(en="Yes, I do. It's wonderful.", say="ies ai du its UAN-der-ful")
                          or d["listen"].update(gloss=[{"en": "wonderful", "es": "maravilloso", "say": "UAN-der-ful"}]))
        self.assertNotIn("wonderful", r.stdout + r.stderr)
        self.assertEqual(r.returncode, 0)
        self.rejects("the two voices take turns", lambda d: d["listen"]["lines"][1].update(who="a"))
        self.rejects("three different short answers", lambda d: d["listen"]["about_es"].pop())
        self.rejects("3 to 5 are needed", lambda d: d["listen"]["lines"].pop())
        self.rejects("no slots", lambda d: d["listen"]["lines"][0].update(en="Do you like {plike}?", say="du iu laik {plike}"))

    def test_a_direction_is_not_a_past_phrase(self):
        r = self.run_with(lambda d: d["phrases"][4].update(en="It's on the left.", es="Está a la izquierda.",
                                                           say="its on de left"))
        self.assertNotIn("a past phrase", r.stderr)
        self.rejects("a past phrase is about the learner", lambda d: d["phrases"][4].update(
            en="The bus left at six.", es="El bus salió a las seis.", say="de bas left at siks"))

    def test_a_strand_teaches_few_new_words_and_stands_on_old_ones(self):
        self.assertEqual(limits.STRAND_NEW_WORDS, 12)
        self.assertEqual(limits.REUSE_PHRASES, 3)


if __name__ == "__main__":
    unittest.main()

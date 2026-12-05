"""Tests for the rules of «Fíjate» (tools/content_check/lesson/notice.py): a tip and a sound are shown, not told.

Run: python3 -m unittest tools/test_notice_rules.py   (from the repository root)
"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import test_validate_content as base  # noqa: E402

DS1 = "content/lessons/data-science-1.json"    # missing: «a» or «an» before the job
DL11 = "content/lessons/daily-life-11.json"    # match: I'm going to, piece by piece
G2 = "content/lessons/gardening-2.json"        # match with the end of a word: plant<s>


def sound(change):
    """run_copy's arguments so that the example lesson of unit 5 is in the copy, its sound changed by `change`."""
    return base.with_example(lambda d: change(d["sound"]))


def tip(**kw):
    return lambda d: d["tip"].update(kw)


class NoticeRules(unittest.TestCase):
    run_copy, rejects, accepts = (getattr(base.ValidatorTest, k) for k in ("run_copy", "rejects", "accepts"))

    def test_never_a_wall_of_text(self):
        # the owner's phone, 5 Dec 2026: nine lines of yellow text about one letter
        wall = ("En español decimos «Soy analista», sin nada antes. En inglés, la profesión u ocupación lleva «a» "
                "adelante: «I'm a data analyst», «I'm a student». Sin esa «a» la frase suena incompleta.")
        self.rejects("characters, the limit is 140", tip(text_es=wall), DS1)
        self.rejects("3 sentences, at most 2", tip(text_es="Va «a» antes. No se salta. Con vocal, «an»."), DS1)
        self.rejects("no line breaks", tip(text_es="Va «a» antes.\nCon vocal, «an»."), DS1)
        self.accepts(tip(text_es="Va «a» antes: «I'm a nurse.». Con vocal, «an»."), DS1)   # a quoted phrase keeps its stop
        self.rejects("tip.why_es: 3", tip(why_es="x" * 321), DS1)
        self.rejects("the limit is 80", tip(scene_es="Alguien que no conoces te pregunta en una reunión a qué te dedicas tú ahora mismo."), DS1)
        # a sound is a lesson of unit 5 or later (docs/examples/daily-life-21): units 1 to 4 have none
        self.rejects("sound.text_es", **sound(lambda s: s.update(text_es="Se dice así. " * 12)))
        self.accepts(lambda d: d["tip"].pop("why_es"), DS1)   # the longer reason is optional

    def test_the_focus_is_named_and_is_in_the_phrase(self):
        self.rejects("a tip has exactly", lambda d: d["tip"].pop("focus"), DS1)
        self.rejects("a tip has exactly", lambda d: d["tip"].pop("show"), DS1)
        self.rejects("a tip has exactly", lambda d: d["tip"].pop("scene_es"), DS1)
        self.rejects("focus: 1 to 3", tip(focus=[]), DS1)
        self.rejects("focus: 1 to 3", tip(focus=["a", "an", "the", "to"]), DS1)
        self.rejects("focus: 1 to 3", tip(focus=["«a»"]), DS1)
        # every option of the learner's own answer must show it: "an ML engineer" has no "a"
        self.rejects("is not in the phrase \"I'm an ML engineer.\" (with an ML engineer)", tip(focus=["a"], show={"kind": "missing", "options": ["a", "the"]}), DS1)
        self.rejects("focus ['the'] is not in the phrase", tip(focus=["the"]), DS1)
        self.rejects("focus ['plant<es>'] is not in the phrase", tip(focus=["plant<es>"]), G2)
        self.accepts(tip(focus=["plant<s>", "are"]), G2)

    def test_the_picture(self):
        self.rejects("show: {kind: 'missing', options}", tip(show={"kind": "table"}), DS1)
        self.rejects("show: {kind: 'missing', options}", tip(show={"kind": "missing"}), DS1)
        self.rejects("show.options: 2 or 3 different words", tip(show={"kind": "missing", "options": ["a"]}), DS1)
        self.rejects("show.options: 2 or 3 different words", tip(show={"kind": "missing", "options": ["a", "A", "an"]}), DS1)
        self.rejects("show.options has no 'an'", tip(show={"kind": "missing", "options": ["a", "the"]}), DS1)
        # a place is between whole pieces: never inside what the learner chose
        self.rejects("show 'place': the focus must be whole words", tip(show={"kind": "place"}), DS1)
        self.accepts(tip(focus=["every week"], show={"kind": "place"}, phrases=["p4"]), DS1)   # I {task} every week.
        # a match spells the phrase, piece by piece
        self.rejects("must spell the phrase", lambda d: d["tip"]["show"]["chunks"].pop(), DL11)
        self.rejects("show.chunks: 2 to 5 pairs", tip(show={"kind": "match", "chunks": [{"es": "Voy a", "en": "I'm going to"}]}), DL11)
        self.rejects("a slot the phrase does not have", lambda d: d["tip"]["show"]["chunks"][1].update(es="{wkwho}"), DL11)
        self.rejects("the limit is 24", lambda d: d["tip"]["show"]["chunks"][0].update(es="Lo que yo voy a hacer es esto"), DL11)
        self.accepts(lambda d: d["tip"]["show"]["chunks"].insert(1, {"es": "de verdad", "en": ""}), DL11)   # Spanish says it, English does not

    def test_the_sound_marks_its_letters(self):
        # daily-life-21 (docs/examples/), a lesson of unit 5: its sound has one word, likes «laiks», marked s / s
        word = lambda **kw: sound(lambda s: s["words"][0].update(kw))
        self.rejects("an example has exactly en, say and mark", **sound(lambda s: s["words"][0].pop("mark")))
        self.rejects("mark: the letters of 'likes'", **word(mark="ea"))
        self.rejects("mark: the letters of 'likes'", **word(mark="like<d>"))
        self.rejects("mark_say: the letters of 'laiks'", **word(mark_say="or"))
        self.accepts(**word(mark="like<s>", mark_say="laik<s>"))
        self.accepts(**sound(lambda s: s["words"][0].pop("mark_say")))

if __name__ == "__main__":
    unittest.main()

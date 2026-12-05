"""Tests for the validator's rules that read vendored data (tools/content_check/data/): the respellings against
CMUdict (pronounce.py). These rules warn; none of them fails a run.

Run: python3 -m unittest tools/test_content_data.py   (from the repository root)
"""
import io
import sys
import unittest
from contextlib import redirect_stdout
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from content_check import pronounce  # noqa: E402
from content_check.cli import main  # noqa: E402
from content_check.report import Report  # noqa: E402


def problems(word, say):
    return [kind for kind, _ in pronounce.respelling_problems(word, say, pronounce.lookup(word))]


class Respellings(unittest.TestCase):
    def test_the_subset_is_there_with_its_licence(self):
        d = pronounce.cmudict()
        self.assertGreater(len(d), 15000)
        self.assertEqual(d["favorite"][0], "F EY1 V ER0 IH0 T".split())
        licence = (ROOT / "tools/content_check/data/LICENSE-cmudict.txt").read_text(encoding="utf-8")
        self.assertIn("Carnegie Mellon University", licence)
        self.assertLess((ROOT / "tools/content_check/data/cmudict-subset.txt.gz").stat().st_size, 200_000)

    def test_nucleus(self):
        for syl, want in (("uach", "a"), ("miu", "u"), ("guet", "e"), ("tiim", "ii"), ("uii", "ii"), ("laik", "ai"),
                          ("iu", "u"), ("ui", "i"), ("ior", "o"), ("kuik", "i"), ("joum", "ou"), ("uud", "u"),
                          ("AU", "au"), ("shon", "o")):
            self.assertEqual(pronounce.nucleus(syl), want, syl)

    def test_what_the_spec_writes_passes(self):
        # the examples of docs/content-spec.md, section 3.3
        for word, say in (("team", "tiim"), ("easy", "II-si"), ("happy", "JA-pi"), ("race", "reis"), ("every", "EV-ri"),
                          ("job", "yab"), ("small", "smol"), ("home", "joum"), ("food", "fud"), ("like", "laik"),
                          ("how", "jau"), ("boy", "boi"), ("work", "uerk"), ("driver", "DRAI-ver"), ("doctor", "DAK-ter"),
                          ("about", "a-BAUT"), ("seven", "SE-ven"), ("family", "FA-mi-li"), ("famous", "FEI-mas"),
                          ("music", "MIU-sik"), ("engineer", "en-yi-NIR"), ("usually", "IU-yu-a-li"),
                          ("station", "STEI-shon"), ("people", "PII-pol"), ("watches", "UA-chis"), ("computer", "kom-PIU-ter"),
                          ("here", "jir"), ("year", "yir"), ("give", "guiv"), ("favorite", "FEI-vrit"), ("you", "iu")):
            self.assertEqual(problems(word, say), [], f"{word} -> {say}")

    def test_stress_on_the_wrong_syllable(self):
        self.assertEqual(problems("computer", "KOM-piu-ter"), ["stress"])
        self.assertEqual(problems("hotel", "JOU-tel"), ["stress"])
        self.assertEqual(problems("family", "fa-MI-li"), ["stress"])

    def test_the_wrong_vowel(self):
        self.assertEqual(problems("like", "lik"), ["vowel"])          # the English spelling read as Spanish
        self.assertEqual(problems("race", "ras"), ["vowel"])
        self.assertEqual(problems("home", "jom"), ["vowel"])
        self.assertEqual(problems("easy", "I-si"), ["vowel"])         # the long sound of the stressed syllable is ii
        self.assertEqual(problems("morning", "MAR-ning"), ["vowel"])
        self.assertEqual(problems("driver", "DRI-ver"), ["vowel"])

    def test_syllables(self):
        self.assertIn("syllables", problems("like", "LAI-ke"))
        self.assertEqual(problems("tv", "ti-VII"), [])                # letters said one by one are not compared
        self.assertEqual(problems("sql", "es-kiu-EL"), [])

    def test_any_pronunciation_of_the_word_may_agree(self):
        self.assertEqual(problems("read", "riid"), [])
        self.assertEqual(problems("read", "red"), [])
        self.assertEqual(problems("live", "liv"), [])
        self.assertEqual(problems("live", "laiv"), [])

    def test_warnings_not_errors(self):
        rep = Report()
        checked, unknown, flagged = pronounce.check_respellings(rep, [
            ("computer", "KOM-piu-ter", "a.json: phrases[0]"), ("ferrari", "fe-RA-ri", "a.json"),
            ("zzyzx", "SAI-siks", "a.json"), ("email", "II-meil", "lexicon"), ("email", "i-MEIL", "a.json")])
        self.assertEqual((checked, unknown, flagged), (4, 1, 1))      # a name is skipped; an accepted pair is not flagged
        self.assertEqual(rep.errors, [])
        self.assertEqual(len(rep.warnings), 1)
        self.assertIn("a.json: phrases[0]: respelling 'KOM-piu-ter' for 'computer': stress", rep.warnings[0])
        self.assertIn("K AH0 M P Y UW1 T ER0", rep.warnings[0])

    def test_every_accepted_pair_is_still_needed(self):
        # an entry whose respelling changed, or that the rules no longer flag, leaves the list
        for (word, say), reason in pronounce.ACCEPTED.items():
            self.assertTrue(reason)
            self.assertTrue(pronounce.respelling_problems(word, say, pronounce.lookup(word)), f"{word} -> {say} is not flagged")

    def test_the_real_content_says_how_many_it_checked(self):
        out = io.StringIO()
        with redirect_stdout(out):
            self.assertEqual(main([]), 0)
        self.assertRegex(out.getvalue(), r"respellings: \d{4} checked against CMUdict, \d+ flagged, \d+ not in it")


if __name__ == "__main__":
    unittest.main()

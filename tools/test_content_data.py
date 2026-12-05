"""Tests for the validator's rules that read vendored data (tools/content_check/data/): the respellings against
CMUdict (pronounce.py, warnings) and the level of new words against the CEFR-J Wordlist (lesson/level.py, warnings
in units 1 to 3, errors from unit 4).

Run: python3 -m unittest tools/test_content_data.py   (from the repository root)
"""
import io
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
import zipfile
from contextlib import redirect_stdout
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from content_check import pronounce  # noqa: E402
from content_check import paths  # noqa: E402
from content_check.cli import main  # noqa: E402
from content_check.lesson import level  # noqa: E402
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


class State:
    """What rule_level reads of a lesson's state."""
    def __init__(self, n, words):
        self.rep, self.n, self.where, self.lesson = Report(), n, f"content/lessons/x-{n}.json", {"words": [{"en": w} for w in words]}
        self.ctx = type("Ctx", (), {})()


class WordLevel(unittest.TestCase):
    """The rule against a lexicon of its own: the real content/lexicon/ records words of its topics under
    "above_level" ("data" for data-science, maybe "adopt" one day), which would change what these tests see."""
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        (self.tmp / "content/lexicon").mkdir(parents=True)
        self.saved = paths.ROOT, paths.CONTENT
        paths.ROOT, paths.CONTENT = self.tmp, self.tmp / "content"

    def tearDown(self):
        paths.ROOT, paths.CONTENT = self.saved
        shutil.rmtree(self.tmp)

    def test_the_list_is_there_with_its_citation(self):
        known = level.levels()
        self.assertGreater(len(known), 6500)
        self.assertEqual((known["cat"], known["adopt"], known["data"]), ("A1", "B1", "B2"))
        readme = (ROOT / "tools/content_check/data/README.md").read_text(encoding="utf-8")
        self.assertIn("The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo University of Foreign Studies", readme)

    def test_level_of_a_word_as_written(self):
        for word, want in (("cat", "A1"), ("Cats", "A1"), ("I'm", "A1"), ("don't", "A1"), ("studies", "A1"),
                           ("making", "A1"), ("running", "A1"), ("adopted", "B1"), ("cat-dog", "A1"), ("hard-working", "B1"),
                           ("do.", "A1"), ("ferrari", None), ("beekeeper", None)):
            self.assertEqual(level.level_of(word), want, word)

    def test_ceiling_follows_the_course_plan(self):
        self.assertEqual([level.ceiling(u) for u in (1, 3, 4, 8, 9, 12)], ["A2", "A2", "A2", "A2", "B1", "B1"])

    def test_warning_until_unit_3_error_from_unit_4(self):
        for n, unit in ((1, 1), (12, 2), (16, 3)):
            st = State(n, ["favorite team", "adopt"])
            level.rule_level(st)
            self.assertEqual(st.rep.errors, [], n)
            self.assertEqual(len(st.rep.warnings), 1, n)
            self.assertIn(f"x-{n}.json: words[1]: 'adopt' is B1 in the CEFR-J Wordlist and unit {unit} teaches new words up to A2", st.rep.warnings[0])
        st = State(17, ["favorite team", "adopt", "data"])
        level.rule_level(st)
        self.assertEqual(st.rep.warnings, [])
        self.assertEqual(len(st.rep.errors), 2)
        self.assertIn("words[1]: 'adopt' is B1", st.rep.errors[0])
        self.assertIn('"above_level"', st.rep.errors[0])
        self.assertEqual(st.ctx.level_stats, {"checked": 4, "unknown": 0, "flagged": 2, "allowed": 0})

    def test_unit_9_takes_b1_and_no_unit_takes_b2(self):
        st = State(37, ["adopt", "data"])
        level.rule_level(st)
        self.assertEqual(len(st.rep.errors), 1)
        self.assertIn("'data' is B2", st.rep.errors[0])

    def test_names_and_the_words_of_the_spine_are_not_judged(self):
        st = State(17, ["Ferrari", "beekeeper", "sometimes", "he's"])
        level.rule_level(st)
        self.assertEqual((st.rep.errors, st.rep.warnings), ([], []))
        self.assertEqual(st.ctx.level_stats["unknown"], 2)

    def test_a_recorded_reason_allows_a_word(self):
        (self.tmp / "content/lexicon/u04-pets.json").write_text(json.dumps(
            {"format": 2, "words": {}, "above_level": {"vet": "the animal's doctor: the topic's own word", "Data": "no"}}), encoding="utf-8")
        level._allowed.clear()   # the same folder as setUp's empty one: read it again
        st = State(17, ["the vet", "adopt"])
        level.rule_level(st)
        self.assertEqual(len(st.rep.errors), 1)
        self.assertIn("'adopt'", st.rep.errors[0])
        self.assertEqual(st.ctx.level_stats["allowed"], 1)
        rep = Report()
        level.check_allowances(rep)       # a reason is a few words
        self.assertEqual(len(rep.errors), 1)
        self.assertIn("content/lexicon/u04-pets.json: above_level: 'data' must be one lower-case word with its reason", rep.errors[0])


class RealContentLevels(unittest.TestCase):
    def test_the_real_content_says_how_many_it_checked(self):
        out = io.StringIO()
        with redirect_stdout(out):
            self.assertEqual(main([]), 0)
        self.assertRegex(out.getvalue(), r"new words: \d{3,} with a CEFR-J level, \d+ above their unit's, \d+ allowed with a reason, \d+ not in the list")


class PackedWorker(unittest.TestCase):
    """The lesson generator's Lambda package (tools/build_worker.py) carries the data, so both rules run there."""

    def test_the_packed_validator_runs_both_data_rules(self):
        import build_worker
        tmp = Path(tempfile.mkdtemp())
        try:
            with zipfile.ZipFile(tmp / "repo.zip", "w", zipfile.ZIP_DEFLATED) as z:
                build_worker.write_repo(z)
            size = (tmp / "repo.zip").stat().st_size
            with zipfile.ZipFile(tmp / "repo.zip") as z:
                names = set(z.namelist())
                z.extractall(tmp)
            data = "repo/tools/content_check/data/"
            for f in ("cmudict-subset.txt.gz", "LICENSE-cmudict.txt", "cefrj-wordlist.tsv", "TERMS-cefrj.txt"):
                self.assertIn(data + f, names)      # the data never travels without its licence or terms
            # The package grows with the course (hundreds of lessons), so the bound is per part, not one total: the
            # validator, its data, the lexicon and the documents pack to under 450 KB, and a lesson to under 4 KB
            # (2.5 KB on average; a pretty-printed file, one value per line, is caught here), plus its zip headers.
            # At a full catalogue (every topic to session 52) that is a few MB, far below Lambda's 50 MB zipped limit.
            lessons = [i for i in z.infolist() if i.filename.startswith("repo/content/lessons/")]
            fixed = sum(i.compress_size for i in z.infolist() if i not in lessons)
            self.assertLess(fixed, 450_000, "the repo/ part of the worker without the lessons stays small")
            big = [(i.filename, i.compress_size) for i in lessons if i.compress_size > 4_000]
            self.assertEqual(big, [], "a lesson file packs to under 4 KB")
            self.assertLess(sum(i.compress_size for i in lessons), 2_500 * len(lessons), "lessons pack to 2.5 KB on average")
            self.assertLess(size, 500_000 + 2_700 * len(lessons), "headers and all")
            # as the worker loads it (backend/generator/checks.py with ROE_REPO), from the unpacked package only
            code = ("import sys, json; sys.path.insert(0, %r); import checks; vc = checks.validator(); "
                    "from content_check import pronounce; from content_check.lesson import level; "
                    "print(json.dumps([str(checks.REPO), pronounce.__file__, len(pronounce.cmudict()), len(level.levels())]))"
                    % str(ROOT / "backend" / "generator"))
            out = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, cwd=tmp,
                                 env={"ROE_REPO": str(tmp / "repo"), "PATH": "/usr/bin:/bin"})
            self.assertEqual(out.returncode, 0, out.stderr)
            repo, module, words, levels = json.loads(out.stdout)
            self.assertEqual(repo, str(tmp / "repo"))
            self.assertTrue(module.startswith(str(tmp / "repo")), module)
            self.assertGreater(words, 15000)
            self.assertGreater(levels, 6500)
            run = subprocess.run([sys.executable, str(tmp / "repo/tools/validate_content.py")], capture_output=True, text=True, cwd=tmp)
            self.assertEqual(run.returncode, 0, run.stderr[-500:])
            self.assertRegex(run.stdout, r"respellings: \d{4} checked against CMUdict")
            self.assertRegex(run.stdout, r"new words: \d{3,} with a CEFR-J level")
        finally:
            shutil.rmtree(tmp)


if __name__ == "__main__":
    unittest.main()

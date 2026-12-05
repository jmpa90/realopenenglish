"""Whole runs of the lesson generator, replayed: the real worker, prompts, answer parser, validator, repair rounds and
review, with only the network call replaced. Run from the repository root:
    python3 -m unittest discover -s backend/generator -p 'test_*.py'

Each case is a folder of fixtures/recorded/: case.json (the learner's request and what must happen) and one file per
call, NN-<kind>.txt, holding the model's answer as the model writes it (the JSON of the screening call; a ```json
block for the others). The answers were written offline to the prompts the worker really sends (rendered from this
code), playing the model, never by calling the API: docs/lesson-generator.md, "Recorded runs". A run that makes a
call with no answer left fails the test, and so does an answer left over: a prompt or a rule that changes what the
worker asks, or what the validator accepts, shows up here before a real run pays for it.

Token counts are estimated from the text (no tokenizer offline): input and output at 3.2 characters a token, plus
the thinking each kind of request is assumed to cost (thinking()). The cost asserted is that estimate, priced as
llm.cost_of prices a real response.
"""
import json
import re
import sys
import time
import types
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent)]
try:
    import anthropic  # noqa: F401
except ImportError:      # the worker imports llm, which imports anthropic; nothing here reaches the SDK
    sys.modules["anthropic"] = types.ModuleType("anthropic")

import checks   # noqa: E402
import llm      # noqa: E402
import prompts  # noqa: E402
import units    # noqa: E402
import worker   # noqa: E402
from test_worker import Bucket, Notifier, Params, Queue, Store  # noqa: E402

CASES = HERE / "fixtures" / "recorded"


def thinking(user):
    """Assumed thinking tokens of a request: one session written (effort high) 6k, a whole set written or repaired
    (high) 12k, a unit's two lessons repaired (high) 8k, a review (medium) 4k, the screening (low) 300."""
    if user.startswith(("JOB: WRITE (session", "JOB: WRITE UNIT")):
        return 6000
    if user.startswith("JOB: REPAIR UNIT"):
        return 8000
    if user.startswith(("JOB: WRITE", "JOB: REPAIR")):
        return 12000
    return 4000 if user.startswith("JOB: REVIEW") else 300


def tokens(text):
    return int(len(text) / 3.2) + 1


class Recorded:
    """Stands in for the SDK client: each request is answered with the next file of the case."""

    def __init__(self, case):
        self.answers = sorted(p for p in case.glob("[0-9][0-9]-*.txt"))
        self.requests, self.cached = [], False
        self.beta = types.SimpleNamespace(messages=self)

    def with_options(self, **kw):
        return self

    def stream(self, **kw):
        if len(self.requests) >= len(self.answers):
            raise AssertionError(f"call {len(self.requests) + 1} has no recorded answer:\n"
                                 + kw["messages"][0]["content"][:3000])
        path = self.answers[len(self.requests)]
        self.requests.append(dict(kw, answer=path.name))
        text = path.read_text(encoding="utf-8")
        system, user = kw["system"][0]["text"], kw["messages"][0]["content"]
        cache = "cache_control" in kw["system"][0]
        write = tokens(system) if cache and not self.cached else 0
        read = tokens(system) if cache and self.cached else 0
        self.cached = self.cached or cache
        usage = types.SimpleNamespace(
            input_tokens=tokens(user) + (0 if cache else tokens(system)),
            output_tokens=tokens(text) + thinking(user),
            cache_read_input_tokens=read, cache_creation_input_tokens=write, iterations=None,
            cache_creation=types.SimpleNamespace(ephemeral_1h_input_tokens=write, ephemeral_5m_input_tokens=0))
        message = types.SimpleNamespace(stop_reason="end_turn", stop_details=None, model=llm.MODEL, usage=usage,
                                        content=[types.SimpleNamespace(type="thinking", thinking=""),
                                                 types.SimpleNamespace(type="text", text=text)])

        class Stream:
            def __enter__(self):
                return self

            def __exit__(self, *a):
                return False

            def get_final_message(self):
                return message
        return Stream()


class Replay(unittest.TestCase):
    system = unit_system = None

    @classmethod
    def setUpClass(cls):
        cls.system = prompts.system_prefix(checks.respellings())   # the real prompt, as a cold start builds it
        cls.unit_system = prompts.unit_system_prefix(checks.respellings())

    def worker_for(self, case):
        spec = json.loads((case / "case.json").read_text(encoding="utf-8"))
        self.client = Recorded(CASES / spec["answers"] if "answers" in spec else case)   # another case's answers
        params = Params({"anthropic-api-key": "sk-ant-test", "session-key": "s" * 40, "public-base-url": "https://site.test"})
        self.w = worker.Worker(self.store, self.bucket, self.queue, self.notifier, params,
                               claude=llm.Claude(client=self.client), queue_url="https://sqs.test/q")
        self.w._system, self.w._unit_system = self.system, self.unit_system

    def drain(self, first):
        self.w.handle({"Records": [{"body": json.dumps(first)}]})
        while self.queue.sent:
            msg, _ = self.queue.sent.pop(0)
            self.w.handle({"Records": [{"body": json.dumps(msg)}]})

    def run_case(self, name):
        case = CASES / name
        spec = json.loads((case / "case.json").read_text(encoding="utf-8"))
        if "after" in spec:   # a unit of a topic a recorded case published: that case first, then the unit's job
            self.run_case(spec["after"])
            self.worker_for(case)
            self.drain(spec["unit"])
            key = None
        else:
            self.store, self.bucket, self.queue, self.notifier = Store(), Bucket(), Queue(), Notifier()
            if "published" in spec:   # generated topics on the site before this request, as the live catalogue had
                self.store.put({"pk": "gencat", "topics": json.dumps(spec["published"], ensure_ascii=False)})
            self.worker_for(case)
            req = dict(spec["request"], pk="req#" + spec["request"]["key"], state="queued", created=1, updated=1)
            key = req.pop("key")
            self.store.put(req)
            self.drain({"key": key})
        job = self.store.items["gen#" + spec["topic"]]
        expect = spec["expect"]
        self.assertEqual(job["state"], expect["state"], job.get("reason") or job.get("errors"))
        self.assertEqual(len(self.client.requests), len(self.client.answers), "an answer was left over")
        self.assertEqual([r["output_config"]["effort"] for r in self.client.requests], expect["efforts"])
        self.assertEqual((int(job.get("repairs", 0)), int(job.get("reviews", 0)), int(job.get("rounds", 0))),
                         (expect["repairs"], expect["reviews"], expect["rounds"]))
        self.assertLessEqual(job["cost"] + float(self.store.items["req#" + key].get("cost", 0) if key else 0), expect["max_usd"])
        if job["state"] == "ready" and "after" in spec:
            topic, unit = spec["unit"]["topic"], spec["unit"]["unit"]
            for n in units.sessions_of(unit):
                lesson = self.bucket.files[f"content/generated/{topic}/{topic}-{n}.json"][0]
                self.assertEqual((lesson["id"], lesson["lesson"]), (f"{topic}-{n}", n))
                self.assertNotIn("sound", lesson)
            words = self.bucket.files[f"content/generated/{topic}/lexicon.json"][0]["words"]
            known = set(checks.shared_lexicon()) | set(checks.respellings())
            self.assertTrue({w for w in expect["lexicon"] if w not in known} <= set(words), sorted(words))
        elif job["state"] == "ready":
            for n in (1, 2, 3):
                lesson = self.bucket.files[f"content/generated/{spec['topic']}/{spec['topic']}-{n}.json"][0]
                self.assertFalse({"sound", "listen"} & set(lesson), lesson["id"])
                self.assertFalse(any("reply" in p for p in lesson["phrases"]), lesson["id"])
            # The additions kept: those of the answers that no list respells yet (content written later may respell
            # one; then the worker drops it, and the lessons take that form).
            known = set(checks.shared_lexicon()) | set(checks.respellings())
            lexicon = self.bucket.files.get(f"content/generated/{spec['topic']}/lexicon.json")
            self.assertEqual(sorted((lexicon or [{}])[0].get("words", {})), sorted(w for w in expect["lexicon"] if w not in known))
        return job, [r["messages"][0]["content"] for r in self.client.requests]

    def test_marketing_digital_publishes_after_the_write_and_one_review(self):
        # The live request of 5 Dec 2026, written to the prompt as it is now. "redes sociales" belongs to the
        # social-media interest: left out, and no round is spent on it.
        job, users = self.run_case("marketing")
        self.assertIn("marketing (topic office)", users[1])           # the writer is told which keywords are taken
        self.assertEqual([u.split("\n")[0] for u in users[1:4]], [f"JOB: WRITE (session {n} of 3)" for n in (1, 2, 3)])
        self.assertEqual(job["dropped"], ["redes sociales"])
        self.assertEqual((len(job["nits"]), job["nits_dropped"]), (1, []))
        lesson = self.bucket.files["content/generated/gen-digital-marketing/gen-digital-marketing-2.json"][0]
        self.assertIn("los anuncios que aparecen solos", json.dumps(lesson, ensure_ascii=False))

    def test_marketing_publishes_beside_a_topic_that_replaced_a_row(self):
        # The live failure of 5 Dec 2026 («marketing digital», and before it «noticias», «moda», «ciencia»): the
        # published gen-beekeeping has the keywords of the interest row it replaced, and every validator round
        # failed on "keyword 'apicultura' is already in topic gen-beekeeping", a line no answer could fix. The row
        # counts as replaced now: the same answers publish in five calls, with nothing to repair.
        job, users = self.run_case("marketing-live")
        self.assertEqual(job.get("foreign"), [])
        self.assertFalse(any("apicultura" in u for u in users))

    def test_lines_about_files_the_job_did_not_write_never_fail_it(self):
        # The same catalogue with an entry that does not name its row: the two lines come back exactly as the live
        # runs had them. They are not this job's: logged, kept and emailed to the owner, never sent to the model.
        job, users = self.run_case("marketing-live-norow")
        lines = ["content/interests.json: beekeeping: keyword 'apicultura' is already in topic gen-beekeeping",
                 "content/interests.json: beekeeping: keyword 'colmena*' is already in topic gen-beekeeping"]
        self.assertEqual(job["foreign"], lines)
        self.assertFalse(any("apicultura" in u for u in users))
        self.assertEqual(job.get("errors"), [])
        subject, text = self.notifier.sent[-1]
        self.assertIn("clases nuevas sobre", subject)
        self.assertIn(worker.FOREIGN_NOTE + "\n  - " + lines[0], text)

    def test_yoga_publishes_with_the_reviewers_nits(self):
        job, users = self.run_case("yoga")
        self.assertIn("yoga (topic fitness)", users[1])
        self.assertEqual(job["dropped"], ["meditacion"])               # the meditation interest has it
        self.assertEqual((len(job["nits"]), job["nits_dropped"]), (4, []))
        lesson = self.bucket.files["content/generated/gen-yoga/gen-yoga-3.json"][0]
        self.assertIn({"en": "the pose names", "es": "las posturas", "say": "de pous neims"}, lesson["slots"][1]["options"])

    def test_photography_a_row_topic_rewritten_in_part_by_the_reviewer(self):
        job, users = self.run_case("photography")
        self.assertIn("The row's keywords are this topic's own: fotografia, fotos, sacar fotos, camara.", users[1])
        lesson = self.bucket.files["content/generated/gen-photography/gen-photography-2.json"][0]
        self.assertIn({"en": "golden hour", "es": "la hora dorada", "say": "GOUL-den AU-er", "heard": True}, lesson["hunt"])
        self.assertIn("lexicon: 'editing' is already respelled 'E-di-ting'", " ".join(job["fixed"]))   # the rewrite's
        self.assertTrue(users[5].startswith("JOB: REVIEW (round 2 of 2)"))
        lesson = self.bucket.files["content/generated/gen-photography/gen-photography-3.json"][0]
        self.assertEqual(lesson["phrases"][0]["en"], "I want to learn about {learn}.")   # the one lesson rewritten
        lesson = self.bucket.files["content/generated/gen-photography/gen-photography-1.json"][0]
        self.assertEqual(lesson["phrases"][0]["en"], "I love photography.")               # the others kept

    def test_the_failed_live_run_now_publishes(self):
        # The answers of a run that ends as the live one did, written to the old prompt: a sound notice in every
        # lesson, "hour" added to the lexicon as "aur" (seven lessons of other topics say AU-er, and became errors the
        # model never saw), and a phrase over 48 characters. The model fixed what it could see and sent the same set
        # three times: "failed: still invalid after 3 repairs". Now the worker drops the notice and the addition; the
        # one real error goes back, named, and the first repair passes.
        job, users = self.run_case("photography-before")
        self.assertIn("gen-photography-1:\n- phrases[3] (p4): longer than 48 characters", users[2])
        self.assertNotIn("cooking-17", users[2])
        fixed = " ".join(job["fixed"])
        self.assertIn("'sound' left out", fixed)
        self.assertIn("«golden hour» respelled 'GOUL-den AU-er'", fixed)

    def test_an_answer_to_the_old_prompt_is_repaired_and_keeps_its_lexicon(self):
        # "I'm a big fan." was in the old prompt's list of right phrases; "I'm a big fan of yoga." is refused. Its
        # repair copied the lexicon as the old repair prompt showed it (an object), which used to lose every addition.
        job, users = self.run_case("yoga-before")
        self.assertIn("gen-yoga-1:\n- phrases[4] (p5): \"I'm a big fan of yoga.\" says what the learner is", users[2])
        self.assertIn('"lexicon": [{"word": "aerial", "say": "E-ri-al"}', users[2])
        self.assertIn("keep at least 8 others: yoga.", users[2])


    # Two interests an older learner types, which only the generator can cover (the owner, 5 Dec 2026).
    def published_text(self, topic):
        """Every text of the three published lessons (their strings, not their JSON)."""
        def strings(v):
            if isinstance(v, dict):
                return [x for k, y in v.items() if k not in ("say", "id") for x in strings(y)]
            if isinstance(v, list):
                return [x for y in v for x in strings(y)]
            return [v] if isinstance(v, str) else []
        return " ".join(x for n in (1, 2, 3) for x in strings(self.bucket.files[f"content/generated/{topic}/{topic}-{n}.json"][0]))

    def test_war_history_is_history_told_without_violence(self):
        # «historia de la guerra» (and «guerra» alone, since 5 Dec 2026) matches the interest row `history`: the topic
        # written for it takes over the row, with every keyword of the row as its own.
        job, users = self.run_case("history")
        self.assertIn("History is an interest, wars included", self.client.requests[0]["system"][0]["text"])
        row = next(r for r in json.loads((HERE.parent.parent / "content" / "interests.json").read_text(encoding="utf-8"))["rows"] if r["id"] == "history")
        self.assertIn("guerra", row["keywords"])
        self.assertIn("The row's keywords are this topic's own: " + ", ".join(row["keywords"]) + ".", users[1])
        self.assertIn("History is told without violence", self.client.requests[1]["system"][0]["text"])
        self.assertIn("10. History, war, mysteries, conspiracy theories", users[4] + self.system)
        lessons = [self.bucket.files[f"content/generated/gen-history/gen-history-{n}.json"][0] for n in (1, 2, 3)]
        self.assertEqual(checks.violent_words(lessons, "gen-history"), [])
        self.assertIn("war history", self.published_text("gen-history"))
        self.assertIn("historia de la guerra", self.bucket.files["content/generated/catalogue.json"][0]["topics"][0]["keywords"])

    def test_conspiracies_are_mysteries_told_as_stories(self):
        job, users = self.run_case("conspiracies")
        self.assertIn("«conspiraciones»", users[0])
        self.assertEqual(job["dropped"], ["misterios"])                 # the true-crime interest has it
        text = self.published_text("gen-conspiracy-theories").lower()
        for claim in ("true", "lie", "secret", "hidden", "government", "they say"):
            self.assertNotIn(f" {claim} ", f" {re.sub(r'[^a-z ]', ' ', text)} ", claim)
        self.assertIn("i love mystery stories.", text)

    def test_guerra_alone_is_screened_as_war_history(self):
        claude = types.SimpleNamespace(calls=[])

        def call(**kw):
            claude.calls.append(kw)
            return llm.Result({"ok": True, "reason": "", "slug": "war-history", "name_es": "Historia de las guerras",
                               "kind": "hobby"}, 0.01)
        claude.call = call
        store, queue = Store(), Queue()
        w = worker.Worker(store, Bucket(), queue, Notifier(), Params({"anthropic-api-key": "k"}), claude=claude)
        store.put({"pk": "req#guerra", "state": "queued", "label": "guerra", "created": 1, "updated": 1})
        w.handle({"key": "guerra"})
        self.assertIn('slug "war-history"', claude.calls[0]["system"])
        self.assertIn("«guerra»", claude.calls[0]["user"])
        self.assertEqual((store.items["gen#gen-war-history"]["state"], queue.sent), ("running", [({"job": "gen-war-history"}, 0)]))


    # Past session 3 (docs/course-plan.md, decision 5): the topic strand, a week at a time, one week ahead.
    def test_history_unit_3_is_written_whole_after_one_repair(self):
        job, users = self.run_case("history-u3")
        self.assertEqual([u.split("\n")[0] for u in users], ["JOB: WRITE UNIT 3 (session 13)", "JOB: WRITE UNIT 3 (session 15)",
                                                             "JOB: REPAIR UNIT 3 (round 1 of 3)", "JOB: REVIEW UNIT 3 (round 1 of 2)"])
        self.assertTrue(all(r["system"][0]["text"] == self.unit_system for r in self.client.requests))
        self.assertIn("Rules for a unit of a generated topic", self.unit_system)
        self.assertIn('"first": "gen-history-1", "slot": {"id": "era"', users[0])     # slots to copy, with their lesson
        self.assertIn("gen-history-3 p2: I want to see {place}.", users[0])            # what was said, not to repeat
        self.assertIn('"lesson": 13', users[1])                                        # the second sees the first
        self.assertNotIn("row's keywords", users[0])                                   # a unit chooses no keywords
        repair = users[2]
        self.assertIn("gen-history-13:\n- hunt[0]: 'Yes, I do': one to three words", repair)
        self.assertNotIn("gen-history-1.json", repair)          # the published lessons are not the unit's to answer
        self.assertNotIn("'empire'", repair)                     # nor the topic's own respellings
        self.assertNotIn('"topic": null', repair)
        # The repair gave lesson 13 only: 15 is kept as written, and the reviewer's nit is in it.
        lesson = self.bucket.files["content/generated/gen-history/gen-history-15.json"][0]
        self.assertEqual(lesson["phrases"][3]["es"], "¿Dónde aprendes de {era}?")
        self.assertEqual(lesson["slots"][1], json.loads(self.store.items["gen#gen-history"]["draft"])["lessons"][0]["slots"][0])
        lesson = self.bucket.files["content/generated/gen-history/gen-history-13.json"][0]
        self.assertIn({"en": "They're great", "es": "son geniales", "say": "der greit"}, lesson["words"])
        cat = self.bucket.files["content/generated/catalogue.json"][0]["topics"][0]
        self.assertEqual(cat["lessons"], [1, 2, 3, 13, 15])
        self.assertEqual(json.loads(self.store.items["gencat"]["topics"])[0]["lessons"], [1, 2, 3, 13, 15])
        lexicon = self.bucket.files["content/generated/gen-history/lexicon.json"][0]["words"]
        self.assertEqual((lexicon.get("rome"), lexicon.get("buff")), ("roum", "baf"))   # the topic's words, and the unit's
        lessons = [self.bucket.files[f"content/generated/gen-history/gen-history-{n}.json"][0] for n in (13, 15)]
        self.assertEqual(checks.violent_words(lessons, "gen-history"), [])
        self.assertEqual(job["nits"], ["gen-history-15: «¿Dónde aprendes sobre {era}?» -> «¿Dónde aprendes de {era}?»"])
        subject, text = self.notifier.sent[-1]                                        # the owner is told, with the cost
        self.assertEqual(subject, "Ya Entendí: semana 3 de Historia")
        self.assertIn("las clases 13 y 15", text)
        self.assertIn(f"US$ {job['cost']:.2f} (4 llamadas", text)

    def test_marketing_weeks_3_and_4_beside_the_live_catalogue(self):
        # The topic of the live run, then its weeks 3 and 4, with the two lines about gen-beekeeping that failed every
        # generation: each job keeps them apart (checks.split_errors), never sends them to the model, and publishes.
        job, users = self.run_case("marketing-u4")
        lines = ["content/interests.json: beekeeping: keyword 'apicultura' is already in topic gen-beekeeping",
                 "content/interests.json: beekeeping: keyword 'colmena*' is already in topic gen-beekeeping"]
        for pk in ("gen#gen-digital-marketing", "gen#gen-digital-marketing#u3", "gen#gen-digital-marketing#u4"):
            self.assertEqual((self.store.items[pk]["state"], self.store.items[pk]["foreign"]), ("ready", lines), pk)
        self.assertFalse(any("apicultura" in u for u in users))
        self.assertEqual([u.split("\n")[0] for u in users], ["JOB: WRITE UNIT 4 (session 17)", "JOB: WRITE UNIT 4 (session 19)",
                                                             "JOB: REPAIR UNIT 4 (round 1 of 3)", "JOB: REVIEW UNIT 4 (round 1 of 2)"])
        self.assertIn("gen-digital-marketing-17:\n- phrases[3] (p4): from unit 4 a question the learner asks carries 'reply'",
                      users[2])
        self.assertIn('"first": "gen-digital-marketing-13"', users[0])          # week 3's slots are offered to copy
        files = self.bucket.files
        entry = next(t for t in files["content/generated/catalogue.json"][0]["topics"] if t["id"] == "gen-digital-marketing")
        self.assertEqual(entry["lessons"], [1, 2, 3, 13, 15, 17, 19])
        l17, l19 = (files[f"content/generated/gen-digital-marketing/gen-digital-marketing-{n}.json"][0] for n in (17, 19))
        for lesson in (l17, l19):   # week 4: every question the learner asks carries its reply; no sound
            self.assertTrue(all("reply" in p for p in lesson["phrases"] if p["en"].endswith("?")), lesson["id"])
            self.assertNotIn("sound", lesson)
        self.assertEqual(l17["phrases"][3]["reply"]["en"], "Too many.")         # the repair, of lesson 17 only
        self.assertEqual(l19["phrases"][1]["es"], "Mi mes favorito para ver anuncios es {month}.")   # the nit
        subject, text = self.notifier.sent[-1]
        self.assertEqual(subject, "Ya Entendí: semana 4 de Marketing digital")
        self.assertIn(worker.FOREIGN_NOTE + "\n  - " + lines[0], text)

    def test_a_unit_waits_for_the_one_before_it_and_is_not_written_twice(self):
        self.run_case("history")
        self.worker_for(CASES / "history-u3")
        self.w.handle({"Records": [{"body": json.dumps({"unit": 5, "topic": "gen-history"})}]})
        self.assertEqual(self.queue.sent, [({"job": "gen-history#u3"}, 0)])             # unit 3 first, whatever was asked
        job = self.store.items["gen#gen-history#u3"]
        self.assertEqual((job["unit"], job["state"], job["phase"], job["tries"]), (3, "running", "write", 1))
        self.w.handle({"Records": [{"body": json.dumps({"unit": 3, "topic": "gen-history"})}]})
        self.assertEqual(len(self.queue.sent), 1)                                        # running: not started again
        for bad in ({"unit": 3, "topic": "gen-nothing"}, {"unit": 2, "topic": "gen-history"}, {"unit": "3", "topic": "gen-history"}):
            self.w.handle({"Records": [{"body": json.dumps(bad)}]})
        self.assertEqual(len(self.queue.sent), 1)


class Stale(unittest.TestCase):
    def test_every_case_has_its_expectations(self):
        for case in sorted(p for p in CASES.iterdir() if p.is_dir()):
            spec = json.loads((case / "case.json").read_text(encoding="utf-8"))
            answers = CASES / spec["answers"] if "answers" in spec else case
            self.assertEqual(len(spec["expect"]["efforts"]), len(list(answers.glob("[0-9][0-9]-*.txt"))), case.name)


if __name__ == "__main__":
    unittest.main()

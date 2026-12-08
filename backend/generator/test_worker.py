"""Tests of the lesson generator with Claude mocked. Run from the repository root:
    python3 -m unittest discover -s backend/generator -p 'test_*.py'
The SDK-level tests need the anthropic package (CI installs the pinned one); without it they are skipped.
example_set.json is a valid answer (sessions 1 to 3 of gardening, rewritten by hand under rules version 2 and re-filed
under a generated topic id), so the real validator passes it; the writing prompt shows it as its example answer.
test_recorded.py replays whole runs whose answers were written to the real prompts (fixtures/recorded/).
"""
import copy
import json
import os
import sys
import time
import types
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent)]

try:
    import anthropic  # noqa: F401
    HAVE_SDK = True
except ImportError:      # the worker imports llm, which imports anthropic: give it a stand-in for the pipeline tests
    HAVE_SDK = False
    sys.modules["anthropic"] = types.ModuleType("anthropic")

import checks   # noqa: E402
import llm      # noqa: E402
import prompts  # noqa: E402
import worker   # noqa: E402

FIXTURE = checks.normalized(json.loads((HERE / "example_set.json").read_text(encoding="utf-8")))


def new_words():
    """Two words the dictionary knows and no lesson or lexicon respells yet, with a respelling whose stress is wrong and
    one that is right: (word, wrong, the syllable it stresses), (word, right). Lessons written later take words."""
    known = set(checks.shared_lexicon()) | set(checks.respellings())
    cmu = checks.validator().cmudict()
    pool = [("cabbage", "ka-BICH", "BICH", "KA-bich"), ("spinach", "spi-NICH", "NICH", "SPI-nich"),
            ("pumpkin", "pamp-KIN", "KIN", "PAMP-kin"), ("broccoli", "bra-KA-li", "KA", "BRA-ka-li"),
            ("cucumber", "kiu-KAM-ber", "KAM", "KIU-kam-ber"), ("carrot", "ke-RAT", "RAT", "KE-rat")]
    free = [x for x in pool if x[0] not in known and x[0] in cmu]
    return free[0][:3], (free[1][0], free[1][3])


(WORD, WRONG, STRESSED), (WORD2, RIGHT2) = new_words()
TOPIC = "gen-vegetable-garden"
SCREEN_OK = {"ok": True, "reason": "", "slug": "vegetable-garden", "name_es": "Huerta en casa", "kind": "hobby"}


class Store:
    def __init__(self):
        self.items = {}

    def get(self, pk):
        return copy.deepcopy(self.items.get(pk))

    def put(self, item, only_if_absent=False):
        if only_if_absent and item["pk"] in self.items:
            return False
        self.items[item["pk"]] = copy.deepcopy(item)
        return True

    def add(self, pk, field, amount):
        item = self.items.setdefault(pk, {"pk": pk})
        item[field] = item.get(field, 0) + amount
        return item[field]

    def acquire(self, pk, seconds):
        return self.put({"pk": pk, "until": time.time() + seconds}, only_if_absent=True)

    def release(self, pk):
        self.items.pop(pk, None)


class Bucket:
    def __init__(self):
        self.files = {}

    def put_json(self, key, obj, max_age):
        self.files[key] = (json.loads(json.dumps(obj)), max_age)

    def delete(self, key):
        self.files.pop(key, None)


class Queue:
    def __init__(self):
        self.sent = []

    def send(self, message, delay=0):
        self.sent.append((message, delay))


class Notifier:
    def __init__(self):
        self.sent = []

    def publish(self, subject, text):
        self.sent.append((subject, text))


class Params(dict):
    def get(self, name, default=""):
        return dict.get(self, name, default)


class ScriptedClaude:
    """Answers each call with the next item of the script: a dict (the JSON answer) or an exception."""
    def __init__(self, *script):
        self.script, self.calls = list(script), []

    def call(self, *, system, user, schema, effort, max_tokens=64000, cache=True, timeout=None):
        self.calls.append({"system": system, "user": user, "schema": schema, "effort": effort, "cache": cache})
        item = self.script.pop(0)
        if isinstance(item, Exception):
            raise item
        return llm.Result(copy.deepcopy(item), 0.25, {"input": 100, "output": 1000, "cache_write": 0, "cache_read": 40000})


def answer(decision="lessons", **changes):
    a = copy.deepcopy(FIXTURE)
    a["decision"] = decision
    a.update(changes)
    return a


class Pipeline(unittest.TestCase):
    def make(self, *script, key="sk-ant-test", spend=None):
        self.store, self.bucket, self.queue, self.notifier = Store(), Bucket(), Queue(), Notifier()
        self.claude = ScriptedClaude(*script)
        params = Params({"session-key": "s" * 40, "public-base-url": "https://site.test"})
        if key is not None:
            params["anthropic-api-key"] = key
        self.w = worker.Worker(self.store, self.bucket, self.queue, self.notifier, params, claude=self.claude,
                               queue_url="https://sqs.test/q")
        self.w._system = "SYSTEM PROMPT"   # the real one is tested on its own below
        if spend is not None:
            self.store.items["spend#" + worker.month(time.time())] = {"pk": "x", "usd": spend}
        return self.w

    def report(self, key, label=None):
        item = {"pk": "req#" + key, "state": "queued", "created": 1, "updated": 1}
        if label:
            item["label"] = label
        self.store.put(item)
        self.w.handle({"Records": [{"body": json.dumps({"key": key})}]})

    def drain(self):
        while self.queue.sent:
            msg, _ = self.queue.sent.pop(0)
            self.w.handle({"Records": [{"body": json.dumps(msg)}]})

    def job(self):
        return self.store.items.get("gen#" + TOPIC)

    def test_happy_path_publishes_and_tells_the_owner(self):
        self.make(SCREEN_OK, answer(), answer("approved", lessons=[], lexicon=[]))
        self.report("huerta", "huerta")
        self.drain()
        self.assertEqual(self.job()["state"], "ready")
        self.assertEqual([c["effort"] for c in self.claude.calls], ["low", "high", "medium"])
        self.assertFalse(self.claude.calls[0]["cache"])
        self.assertIn("«huerta»", self.claude.calls[0]["user"])          # only the interest text goes to Claude
        self.assertIn(f"Topic id: {TOPIC}", self.claude.calls[1]["user"])
        files = self.bucket.files
        for n in (1, 2, 3):
            lesson, age = files[f"content/generated/{TOPIC}/{TOPIC}-{n}.json"]
            self.assertEqual((lesson["id"], lesson["topic"], age), (f"{TOPIC}-{n}", TOPIC, worker.LESSON_MAX_AGE))
        cat, age = files["content/generated/catalogue.json"]
        entry = cat["topics"][0]
        self.assertEqual((entry["id"], entry["lessons"], entry["path"], entry["sessions"], age),
                         (TOPIC, [1, 2, 3], f"content/generated/{TOPIC}/", 3, worker.CATALOGUE_MAX_AGE))
        self.assertEqual(json.loads(self.store.items["gencat"]["topics"])[0]["id"], TOPIC)
        self.assertEqual(self.store.items["req#huerta"]["topic"], TOPIC)
        subject, text = self.notifier.sent[0]
        self.assertIn("Huerta en casa", subject)
        self.assertIn("https://site.test/api/admin/withdraw?topic=gen-vegetable-garden", text)
        self.assertIn('"action":"withdraw"', text)
        self.assertIn("US$ 0.75", text)            # three calls at 0.25
        self.assertAlmostEqual(self.store.items["spend#" + worker.month(time.time())]["usd"], 0.75)
        self.assertNotIn("sk-ant-test", text)

    def test_a_screening_name_with_markup_is_not_kept(self):
        """The topic's name comes from a model fed by a stranger's words: one with markup is replaced by the learner's
        own words, which the API kept to letters (tester sec, S-1)."""
        self.make({**SCREEN_OK, "name_es": "Huerta<img src=x onerror=alert(1)>"})
        self.report("huerta", "huerta")
        self.assertEqual(self.job()["name_es"], "huerta")

    def test_a_topic_entry_with_markup_or_a_bad_emoji_is_repaired_and_never_published(self):
        bad = answer(topic=dict(FIXTURE["topic"], name_es="Huerta <b>en casa</b>", emoji="🥕<img src=x onerror=alert(1)>"))
        self.make(SCREEN_OK, bad, answer(), answer("approved", lessons=[], lexicon=[]))
        self.report("huerta")
        self.drain()
        repair = self.claude.calls[2]["user"]
        self.assertTrue(repair.startswith("JOB: REPAIR"))
        self.assertIn("no <, > or &", repair)
        self.assertIn("must be one emoji", repair)
        self.assertEqual(self.job()["state"], "ready")
        entry = self.bucket.files["content/generated/catalogue.json"][0]["topics"][0]
        self.assertEqual((entry["name_es"], entry["emoji"]), ("Huerta en casa", "🥕"))

    def test_publishing_refuses_a_name_or_emoji_that_is_not_plain_text(self):
        """Never reached (the validator refuses both first), but nothing that is not plain text is ever written."""
        w = self.make()
        draft = {"topic": dict(FIXTURE["topic"], emoji="<svg onload=alert(1)>"), "lessons": FIXTURE["lessons"], "lexicon": {}}
        job = {"pk": "gen#" + TOPIC, "topic": TOPIC, "state": "running", "phase": "publish", "draft": json.dumps(draft)}
        with self.assertRaises(worker.Stop):
            w.publish(job)
        self.assertEqual(self.bucket.files, {})

    def test_validator_errors_go_back_for_repair(self):
        broken = answer()
        del broken["lessons"][1]["hunt"]
        broken["lessons"][2]["phrases"][0]["say"] = "Hello"
        self.make(SCREEN_OK, broken, answer(), answer("approved", lessons=[], lexicon=[]))
        self.report("huerta")
        self.drain()
        self.assertEqual(self.job()["state"], "ready")
        repair = self.claude.calls[2]
        self.assertEqual(repair["effort"], "high")
        self.assertTrue(repair["user"].startswith("JOB: REPAIR"))
        self.assertIn("gen-vegetable-garden-2:\n- missing fields ['hunt']", repair["user"])
        self.assertIn("the topic as a whole:\n- sessions [2] are missing", repair["user"])
        self.assertNotIn("elsewhere", repair["user"])
        self.assertIn("gen-vegetable-garden-3:\n- phrases[0] (p1): 'say' has 1 words", repair["user"])
        self.assertEqual(self.job()["repairs"], 1)

    def test_warnings_ride_on_a_repair_the_errors_caused(self):
        broken = answer(lexicon=[{"word": WORD, "say": WRONG}])
        del broken["lessons"][1]["hunt"]
        self.make(SCREEN_OK, broken, answer(), answer("approved", lessons=[], lexicon=[]))
        self.report("huerta")
        self.drain()
        repair = self.claude.calls[2]["user"]
        self.assertTrue(repair.startswith("JOB: REPAIR"))
        self.assertIn("hunt", repair)
        self.assertIn("They are warnings, not problems", repair)
        self.assertIn(f"lexicon: respelling '{WRONG}' for '{WORD}': stress is written on '{STRESSED}'", repair)
        asked = repair.split("They are warnings, not problems")[1].split("<draft>")[0]
        for line in (x for x in asked.splitlines() if x.startswith("- ")):   # the repository's own are not the writer's
            self.assertTrue(f"content/lessons/{TOPIC}-" in line or f"for '{WORD}'" in line, line)
        self.assertEqual((self.job()["state"], self.job()["repairs"]), ("ready", 1))

    def test_warnings_alone_cause_no_repair_and_are_published_and_told_to_the_owner(self):
        kept = answer(lexicon=[{"word": WORD, "say": WRONG}])
        self.make(SCREEN_OK, kept, answer("approved", lessons=[], lexicon=[]))
        self.report("huerta")
        self.drain()
        self.assertEqual(len(self.claude.calls), 3)                   # screening, writing, review: no repair round
        self.assertFalse(any(c["user"].startswith("JOB: REPAIR") for c in self.claude.calls))
        self.assertEqual((self.job()["state"], int(self.job().get("repairs", 0))), ("ready", 0))
        self.assertIn(f"content/generated/{TOPIC}/{TOPIC}-1.json", self.bucket.files)
        self.assertEqual(self.bucket.files[f"content/generated/{TOPIC}/lexicon.json"][0]["words"], {WORD: WRONG})
        text = self.notifier.sent[0][1]
        self.assertIn("Avisos del validador que quedaron (no impiden publicar", text)
        self.assertIn(f"  - lexicon: respelling '{WRONG}' for '{WORD}'", text)
        self.assertEqual([w for w in self.job()["warnings"] if "respelling" in w],
                         [w for w in self.job()["warnings"] if f"for '{WORD}'" in w])

    def test_three_failed_repairs_end_the_job_without_publishing(self):
        broken = answer()
        del broken["lessons"][0]["hunt"]
        self.make(SCREEN_OK, broken, broken, broken, broken)
        self.report("huerta")
        self.drain()
        self.assertEqual(self.job()["state"], "failed")
        self.assertEqual(len(self.claude.calls), 1 + 1 + worker.MAX_REPAIRS)
        self.assertEqual(self.bucket.files, {})
        self.assertEqual(self.notifier.sent, [])

    def test_reviewer_fixes_are_validated_reviewed_again_and_published(self):
        fixed = answer(issues=["p1 of session 1 reads better as ..."])
        fixed["lessons"][0]["title_es"] = "Mi huerta y yo"
        self.make(SCREEN_OK, answer(), fixed, answer("approved", lessons=[], lexicon=[]))
        self.report("huerta")
        self.drain()
        self.assertEqual([c["effort"] for c in self.claude.calls], ["low", "high", "medium", "medium"])
        self.assertTrue(self.claude.calls[3]["user"].startswith("JOB: REVIEW"))
        lesson, _ = self.bucket.files[f"content/generated/{TOPIC}/{TOPIC}-1.json"]
        self.assertEqual(lesson["title_es"], "Mi huerta y yo")
        self.assertIn("p1 of session 1", self.notifier.sent[0][1])

    def test_approval_with_nits_applies_them_and_publishes(self):
        nits = [{"lesson": f"{TOPIC}-1", "find": FIXTURE["lessons"][0]["title_es"], "replace": "Mi huerta y yo"},
                {"lesson": f"{TOPIC}-2", "find": "texto que no existe", "replace": "x"}]
        self.make(SCREEN_OK, answer(), answer("approved", lessons=[], lexicon=[], nits=nits))
        self.report("huerta")
        self.drain()
        self.assertEqual(self.job()["state"], "ready")
        lesson, _ = self.bucket.files[f"content/generated/{TOPIC}/{TOPIC}-1.json"]
        self.assertEqual(lesson["title_es"], "Mi huerta y yo")
        self.assertEqual(len(self.job()["nits"]), 1)
        self.assertIn("texto que no existe", self.job()["nits_dropped"][0])
        self.assertIn("Retoques aplicados", self.notifier.sent[0][1])

    def test_a_nit_the_validator_refuses_is_dropped_and_the_approved_set_published(self):
        en = FIXTURE["lessons"][0]["phrases"][0]["en"]
        nits = [{"lesson": f"{TOPIC}-1", "find": en, "replace": "He likes gardens."}]
        self.make(SCREEN_OK, answer(), answer("approved", lessons=[], lexicon=[], nits=nits))
        self.report("huerta")
        self.drain()
        lesson, _ = self.bucket.files[f"content/generated/{TOPIC}/{TOPIC}-1.json"]
        self.assertEqual(lesson["phrases"][0]["en"], en)
        self.assertIn("refused", self.job()["nits_dropped"][0])

    def test_not_approved_after_two_reviews_is_not_published_and_the_owner_is_told(self):
        fixed = answer(issues=["still wrong"])
        self.make(SCREEN_OK, answer(), fixed, fixed)
        self.report("huerta")
        self.drain()
        self.assertEqual(self.job()["state"], "failed-review")
        self.assertEqual(self.bucket.files, {})
        self.assertEqual(len(self.claude.calls), 4)
        subject, text = self.notifier.sent[0]
        self.assertIn("no publicado", subject)
        self.assertIn("still wrong", text)
        self.assertTrue(self.claude.calls[3]["user"].startswith("JOB: REVIEW (round 2 of 2)"))

    def test_a_refusal_keeps_the_generic_topic(self):
        self.make(SCREEN_OK, llm.Refused("refusal (None)", 0.01))
        self.report("huerta")
        self.drain()
        self.assertEqual(self.job()["state"], "declined")
        self.assertEqual((self.bucket.files, self.notifier.sent), ({}, []))
        self.assertAlmostEqual(self.job()["cost"], 0.01)   # a refused call is billed and counted
        self.assertAlmostEqual(self.store.items["spend#" + worker.month(time.time())]["usd"], 0.26)

    def test_the_writer_may_decline(self):
        self.make(SCREEN_OK, answer("declined", reason_es="No es un pasatiempo.", lessons=[], lexicon=[]))
        self.report("huerta")
        self.drain()
        self.assertEqual(self.job()["state"], "declined")
        self.assertIn("No es un pasatiempo", self.job()["reason"])

    def test_a_cut_answer_is_retried_once_then_fails(self):
        self.make(SCREEN_OK, llm.Truncated("max", 0.5), answer(), answer("approved", lessons=[], lexicon=[]))
        self.report("huerta")
        self.drain()
        self.assertEqual(self.job()["state"], "ready")
        self.make(SCREEN_OK, llm.Truncated("max", 0.5), llm.Truncated("max", 0.5))
        self.report("huerta")
        self.drain()
        self.assertEqual(self.job()["state"], "failed")
        self.assertEqual(self.bucket.files, {})

    def test_spend_cap_stops_new_and_running_work(self):
        self.make(spend=worker.MONTHLY_CAP_USD - 1)
        self.report("huerta")
        self.assertEqual(self.store.items["req#huerta"]["state"], "capped")
        self.assertEqual(self.claude.calls, [])
        self.make(SCREEN_OK, answer())
        self.report("huerta")
        self.store.items["spend#" + worker.month(time.time())] = {"pk": "s", "usd": worker.MONTHLY_CAP_USD}
        self.drain()
        self.assertEqual(self.job()["state"], "capped")
        self.assertEqual(len(self.claude.calls), 1)       # the screen only
        self.assertEqual(self.bucket.files, {})

    def test_past_the_new_topics_share_a_new_topic_waits_and_goes_on_later(self):
        """New topics stop at the cap minus NEW_TOPIC_RESERVE_USD: the rest of the month is for the weeks of the topics
        learners already have (the coordinator's decision of 8 Dec 2026). A request queued before the month got there
        waits without a call; a topic screened before it waits before its first call; reported again once the month has
        room, it goes on where it stopped. One already begun goes on."""
        share, spend = worker.MONTHLY_CAP_USD - worker.NEW_TOPIC_RESERVE_USD, "spend#" + worker.month(time.time())
        self.make(spend=share + 0.5)
        self.report("huerta")
        self.assertEqual((self.store.items["req#huerta"]["state"], self.claude.calls), ("capped", []))
        self.make(SCREEN_OK, SCREEN_OK, answer(), answer("approved", lessons=[], lexicon=[]), spend=share - 0.5)
        self.report("huerta")
        self.store.items[spend]["usd"] = share + 0.5
        self.drain()
        self.assertEqual(self.job()["state"], "capped")
        self.assertIn("the new topics' share", self.job()["reason"])
        self.assertEqual(len(self.claude.calls), 1)       # the screen only
        self.store.items[spend]["usd"] = 1.0                # a new month: the page reports it again (backend/app.py)
        self.report("huerta")
        self.assertEqual((self.job()["state"], self.store.items["req#huerta"]["topic"]), ("running", TOPIC))
        self.drain()
        self.assertEqual(self.job()["state"], "ready")
        self.assertEqual(len(self.claude.calls), 4)       # two screens, one write, one review
        # a topic that has made its first call goes on past the share, bounded by its budget and the cap
        self.make(SCREEN_OK, answer(), answer("approved", lessons=[], lexicon=[]), spend=share - 0.5)
        self.report("huerta")
        self.job()["cost"] = 0.4
        self.store.items[spend]["usd"] = share + 0.5
        self.drain()
        self.assertEqual(self.job()["state"], "ready")

    def test_the_same_interest_from_two_texts_is_written_once(self):
        self.make(SCREEN_OK, SCREEN_OK, answer(), answer("approved", lessons=[], lexicon=[]))
        self.report("huerta")
        self.report("huerto casero")
        self.drain()
        self.assertEqual(len(self.claude.calls), 4)          # two screens, one write, one review
        self.assertEqual(self.store.items["req#huerto casero"]["topic"], TOPIC)
        self.assertEqual(self.job()["state"], "ready")

    def test_without_a_key_nothing_runs(self):
        for key in (None, "unset", "  unset  ", ""):
            self.make(SCREEN_OK, key=key)
            self.report("huerta")
            self.drain()
            self.assertEqual((self.claude.calls, self.store.items["req#huerta"]["state"]), ([], "queued"), key)
            self.store.put({"pk": "gen#" + TOPIC, "state": "running", "phase": "write", "topic": TOPIC})
            self.w.run_job(TOPIC)
            self.assertEqual(self.claude.calls, [])

    def test_an_interest_that_is_not_one_is_declined_at_screening(self):
        self.make({"ok": False, "reason": "a person's name", "slug": "", "name_es": "", "kind": "hobby"})
        self.report("juan perez")
        self.assertEqual(self.store.items["req#juan perez"]["state"], "declined")
        self.assertNotIn("gen#", " ".join(self.store.items))
        self.make({"ok": True, "reason": "", "slug": "Robert'); drop", "name_es": "x", "kind": "hobby"})
        self.report("raro")
        self.assertEqual(self.store.items["req#raro"]["state"], "declined")
        self.make()
        self.report("row:cats")       # a row the pets gate routes to: the generic topic is deliberate there
        self.assertEqual((self.store.items["req#row:cats"]["state"], self.claude.calls), ("declined", []))

    def test_the_broad_topic_the_words_went_to_is_not_listed_as_existing(self):
        self.make({**SCREEN_OK, "slug": "digital-marketing", "name_es": "Marketing digital", "kind": "job"})
        self.store.put({"pk": "req#marketing digital", "state": "queued", "created": 1, "updated": 1,
                        "label": "marketing digital", "near": "office"})
        self.w.handle({"Records": [{"body": json.dumps({"key": "marketing digital"})}]})
        user = self.claude.calls[0]["user"]
        self.assertIn("«marketing digital»", user)
        self.assertNotIn("office (", user)
        self.assertIn("sales (", user)
        self.assertEqual(self.store.items["req#marketing digital"]["topic"], "gen-digital-marketing")
        self.assertEqual(self.store.items["gen#gen-digital-marketing"]["kind"], "job")
        self.assertIn("wider topic", prompts.SCREEN_SYSTEM)

    def test_a_row_sends_its_spanish_name_and_takes_the_rows_keywords(self):
        self.make({**SCREEN_OK, "slug": "chess", "name_es": "Ajedrez"})
        self.report("row:chess")
        self.assertIn("«el ajedrez»", self.claude.calls[0]["user"])
        job = self.store.items["gen#gen-chess"]
        self.assertEqual(job["row"], "chess")
        owner = checks.existing_keywords()
        kept, dropped = checks.clean_keywords(["ajedrez", "jaque mate", "ver", "futbol", "x"], owner, "chess")
        self.assertEqual((kept, dropped), (["ajedrez", "jaque mate"], ["ver", "futbol", "x"]))

    def test_a_rejected_first_call_is_a_failure_and_can_start_again(self):
        self.make(llm.Fatal("bad request 400: invalid schema", 0.0))
        self.report("huerta")
        self.assertEqual(self.store.items["req#huerta"]["state"], "failed")
        self.assertIn("invalid schema", self.store.items["req#huerta"]["reason"])
        self.make(llm.Refused("refusal", 0.0))
        self.report("huerta")
        self.assertEqual(self.store.items["req#huerta"]["state"], "declined")

    def test_a_failed_topic_starts_again_from_the_beginning(self):
        broken = answer()
        del broken["lessons"][0]["hunt"]
        self.make(SCREEN_OK, broken, broken, broken, broken, SCREEN_OK, answer(), answer("approved", lessons=[], lexicon=[]))
        self.report("huerta")
        self.drain()
        self.assertEqual(self.job()["state"], "failed")
        self.store.items["gen#" + TOPIC]["updated"] -= worker.RETRY_AFTER + 5
        self.report("huerta")      # the API put the request back in the queue
        self.drain()
        self.assertEqual((self.job()["state"], self.job()["repairs"]), ("ready", 0))
        self.assertAlmostEqual(self.job()["earlier_cost"], 1.0)   # the write and three repairs

    def test_a_row_request_carries_the_rows_spanish_name(self):
        self.make(llm.Transient("overloaded"))
        self.report("row:chess")
        self.assertEqual(self.store.items["req#row:chess"]["label"], "el ajedrez")

    def test_the_client_follows_the_stored_key_and_workspace(self):
        made = []
        real = llm.Claude
        llm.Claude = lambda api_key=None, workspace_id=None: made.append((api_key, workspace_id)) or object()
        try:
            self.make()
            self.w._injected = None
            self.w.params["anthropic-workspace-id"] = "unset"
            first = self.w.claude()
            self.assertIs(self.w.claude(), first)
            self.w.params["anthropic-workspace-id"] = "wrkspc_01abc"
            self.w.claude()
            self.assertEqual(made, [("sk-ant-test", None), ("sk-ant-test", "wrkspc_01abc")])
        finally:
            llm.Claude = real

    def test_an_answer_that_does_not_parse_is_asked_again(self):
        # A write that cannot be read asks for the same session once more; a repair that cannot be read is a repair
        # round like a validator error.
        broken = answer()
        del broken["lessons"][1]["hunt"]
        self.make(SCREEN_OK, llm.Unparsed("the JSON block does not parse: Expecting ','", 0.3), broken,
                  llm.Unparsed("the JSON block does not parse", 0.3), answer(), answer("approved", lessons=[], lexicon=[]))
        self.report("huerta")
        self.drain()
        self.assertEqual(self.job()["state"], "ready")
        self.assertIsNone(self.claude.calls[1]["schema"])        # the lesson set is a free answer, not structured output
        self.assertIs(self.claude.calls[0]["schema"], prompts.SCREEN)
        self.assertTrue(self.claude.calls[2]["user"].startswith("JOB: WRITE (session 1 of 3)"))
        self.assertTrue(self.claude.calls[4]["user"].startswith("JOB: REPAIR (round 2 of 3)"))
        self.assertIn("could not be read", self.claude.calls[4]["user"])

    def test_the_sessions_are_written_one_call_each(self):
        parts = [answer(lessons=[copy.deepcopy(FIXTURE["lessons"][0])], lexicon=[]),
                 answer(lessons=[copy.deepcopy(FIXTURE["lessons"][1])], lexicon=[{"word": WORD2, "say": RIGHT2}]),
                 answer(lessons=[copy.deepcopy(FIXTURE["lessons"][2])], lexicon=[])]
        del parts[1]["topic"], parts[2]["topic"]                 # sessions 2 and 3 come without the topic entry
        self.make(SCREEN_OK, parts[0], {"decision": "lessons", "lessons": []}, parts[1], parts[2],
                  answer("approved", lessons=[], lexicon=[]))
        self.report("huerta")
        self.drain()
        self.assertEqual(self.job()["state"], "ready")
        users = [c["user"] for c in self.claude.calls]
        self.assertEqual([u.split("\n")[0] for u in users[1:5]], ["JOB: WRITE (session 1 of 3)", "JOB: WRITE (session 2 of 3)",
                                                                  "JOB: WRITE (session 2 of 3)", "JOB: WRITE (session 3 of 3)"])
        self.assertIn('"title_es": "Me gustan las plantas"', users[3])      # session 2 sees session 1
        self.assertIn('"title_es": "Cómo son las plantas"', users[4])       # session 3 sees 1 and 2
        self.assertNotIn("Keywords that other topics", users[3])
        self.assertEqual(self.bucket.files[f"content/generated/{TOPIC}/lexicon.json"][0]["words"], {WORD2: RIGHT2})
        self.assertEqual(self.job()["calls"], 5)

    def test_temporary_errors_wait_and_resume(self):
        self.make(SCREEN_OK, llm.Transient("overloaded"), answer(), answer("approved", lessons=[], lexicon=[]))
        self.report("huerta")
        msg, _ = self.queue.sent.pop(0)
        self.w.handle({"Records": [{"body": json.dumps(msg)}]})
        self.assertEqual(self.queue.sent, [({"job": TOPIC}, worker.TRANSIENT_DELAY)])
        self.drain()
        self.assertEqual(self.job()["state"], "ready")

    def test_a_bad_key_alerts_the_owner_once_and_the_job_waits(self):
        self.make(SCREEN_OK, llm.KeyProblem("authentication"), llm.KeyProblem("authentication"))
        self.report("huerta")
        self.drain()
        self.store.items["gen#" + TOPIC]["phase"] = "write"
        self.w.run_job(TOPIC)
        self.assertEqual(self.job()["state"], "running")
        self.assertEqual(len(self.notifier.sent), 1)
        self.assertIn("clave", self.notifier.sent[0][0])

    def stale_topic(self, **job):
        """A topic published under the first rules, as gen-beekeeping was, and a new report of its interest."""
        self.store.put(dict({"pk": "gen#" + TOPIC, "state": "ready", "phase": "done", "topic": TOPIC, "interest": "huerta",
                             "name_es": "Huerta en casa", "kind": "hobby", "row": None, "key": "huerta", "cost": 1.7,
                             "updated": 1}, **job))
        self.store.put({"pk": "req#huerta", "state": "queued", "regen": TOPIC, "created": 1, "updated": 1})
        self.w.handle({"Records": [{"body": json.dumps({"key": "huerta"})}]})

    def test_a_listed_topic_written_under_older_rules_is_written_again(self):
        worker.interest.REGENERATE = frozenset({TOPIC})
        try:
            self.make(answer(), answer("approved", lessons=[], lexicon=[]))
            self.stale_topic()
            self.assertEqual(self.job()["state"], "running")
            self.drain()
            job = self.job()
            self.assertEqual((job["state"], job["version"], job["regen"], job["earlier_cost"]),
                             ("ready", worker.interest.GEN_VERSION, 1, 1.7))
            self.assertEqual([c["effort"] for c in self.claude.calls], ["high", "medium"])   # no screening call
            self.assertTrue(self.claude.calls[0]["user"].startswith("JOB: WRITE"))
            self.assertEqual(self.store.items["req#huerta"]["topic"], TOPIC)
            self.assertNotIn("regen", self.store.items["req#huerta"])
            meta, _ = self.bucket.files[f"content/generated/{TOPIC}/meta.json"]
            self.assertEqual((meta["version"], meta["cost_usd"], meta["calls"]), (worker.interest.GEN_VERSION, 0.5, 2))
            self.assertFalse(worker.interest.stale(job))
            # once written under the current rules, a new report changes nothing
            self.make()
            self.store.items.update({"gen#" + TOPIC: job})
            self.store.put({"pk": "req#huerta", "state": "queued", "regen": TOPIC, "created": 1, "updated": 1})
            self.w.handle({"Records": [{"body": json.dumps({"key": "huerta"})}]})
            self.assertEqual((self.claude.calls, self.queue.sent, self.job()["state"]), ([], [], "ready"))
        finally:
            worker.interest.REGENERATE = frozenset({"gen-beekeeping"})

    def test_a_regenerated_topic_that_is_not_published_leaves_the_site(self):
        worker.interest.REGENERATE = frozenset({TOPIC})
        try:
            self.make(answer(), answer(), answer())    # the reviewer rewrites twice: not approved
            self.bucket.files[f"content/generated/{TOPIC}/{TOPIC}-1.json"] = ({"old": True}, 300)
            self.stale_topic()
            self.drain()
            self.assertEqual(self.job()["state"], "withdrawn")
            self.assertNotIn(f"content/generated/{TOPIC}/{TOPIC}-1.json", self.bucket.files)
        finally:
            worker.interest.REGENERATE = frozenset({"gen-beekeeping"})

    def test_only_listed_topics_are_written_again(self):
        self.make()
        self.assertEqual(worker.interest.REGENERATE, frozenset({"gen-beekeeping"}))
        self.stale_topic()      # gen-vegetable-garden is not listed
        self.assertEqual((self.claude.calls, self.queue.sent, self.job()["state"]), ([], [], "ready"))
        self.assertFalse(worker.interest.stale({"state": "ready", "topic": "gen-beekeeping", "version": 2}))
        self.assertFalse(worker.interest.stale({"state": "failed", "topic": "gen-beekeeping"}))
        self.assertTrue(worker.interest.stale({"state": "ready", "topic": "gen-beekeeping"}))

    def test_withdraw_takes_the_topic_off(self):
        self.make(SCREEN_OK, answer(), answer("approved", lessons=[], lexicon=[]))
        self.report("huerta")
        self.drain()
        self.w.handle({"Records": [{"body": json.dumps({"action": "withdraw", "topic": TOPIC})}]})
        self.assertEqual(list(self.bucket.files), ["content/generated/catalogue.json"])
        self.assertEqual(self.bucket.files["content/generated/catalogue.json"][0]["topics"], [])
        self.assertEqual(self.job()["state"], "withdrawn")
        self.w.handle({"action": "withdraw", "topic": "formula1"})   # only generated topics, never a hand-made one
        self.assertEqual(self.job()["state"], "withdrawn")

    def test_the_withdraw_link_verifies_in_the_api(self):
        sys.path.insert(0, str(HERE.parent))
        import app
        self.make()
        link = self.w.withdraw_link(TOPIC)
        q = dict(p.split("=", 1) for p in link.split("?", 1)[1].split("&"))
        self.assertTrue(app.interest.verify(b"s" * 40, q["sig"], "withdraw", q["topic"], q["exp"]))


class Draft(unittest.TestCase):
    """What the worker does to an answer before the validator sees it (checks.normalize, worker.take)."""

    def test_unshown_fields_go_and_binding_respellings_are_written(self):
        lessons = copy.deepcopy(FIXTURE["lessons"])
        lessons[0]["sound"] = {"id": "r", "title_es": "La r", "text_es": "x", "words": []}
        lessons[2]["phrases"][3]["reply"] = {"en": "Yes, I do.", "es": "Sí.", "say": "ies ai du"}
        lessons[0]["phrases"][3]["say"] = "mai FEI-vo-rit SII-son is {season}"      # the lexicon says FEI-vrit
        lessons[1]["slots"][1]["options"][4]["say"] = "IN-te-res-ting"               # and IN-tres-ting
        lessons[0]["phrases"][0]["say"] = "ai lav"                                   # not word for word: left as is
        kept, notes = checks.normalize(lessons, {WORD: WRONG, WORD2.capitalize(): RIGHT2, "hour": "aur",
                                                 "season": "SI-son"})
        self.assertNotIn("sound", lessons[0])
        self.assertNotIn("reply", lessons[2]["phrases"][3])
        self.assertEqual(lessons[0]["phrases"][3]["say"], "mai FEI-vrit SII-son is {season}")
        self.assertEqual(lessons[1]["slots"][1]["options"][4]["say"], "IN-tres-ting")
        self.assertEqual(lessons[0]["phrases"][0]["say"], "ai lav")
        self.assertEqual(kept, {WORD: WRONG, WORD2: RIGHT2})      # hour and season already have one
        self.assertTrue(any("'hour' is already respelled 'AU-er'" in n for n in notes), notes)
        self.assertEqual(len(notes), 6, notes)

    def test_a_name_said_its_own_way_is_not_written_over_an_english_word(self):
        lessons = copy.deepcopy(FIXTURE["lessons"])
        lessons[2]["slots"][0]["options"][0].update(en="a real garden", say="a riil GAR-den")
        checks.normalize(lessons, {})
        self.assertEqual(lessons[2]["slots"][0]["options"][0]["say"], "a riil GAR-den")   # the validator asks the writer
        self.assertIn("real", checks.spanish_names())

    def test_a_repair_may_send_only_what_it_changed(self):
        w = worker.Worker(Store(), Bucket(), Queue(), Notifier(), Params({}), claude=ScriptedClaude())
        job = {"topic": TOPIC, "row": None}
        self.assertTrue(w.take(job, answer()))
        one = copy.deepcopy(FIXTURE["lessons"][1])
        one["title_es"] = "Cómo son"
        lexicon = {WORD: WRONG, WORD2: RIGHT2}
        self.assertTrue(w.take(job, {"decision": "lessons", "lessons": [one], "lexicon": lexicon}, partial=True))
        d = w.draft(job)
        self.assertEqual([l["title_es"] for l in d["lessons"]], [FIXTURE["lessons"][0]["title_es"], "Cómo son",
                                                                  FIXTURE["lessons"][2]["title_es"]])
        self.assertEqual((d["topic"]["name_es"], d["lexicon"]), (FIXTURE["topic"]["name_es"], lexicon))   # object kept
        self.assertFalse(w.take(job, {"decision": "lessons", "lessons": [one], "lexicon": []}))   # a write needs all three
        self.assertIn("lessons 1, 2 and 3", job["errors"][0])

    def test_a_row_topic_is_told_it_replaces_the_row(self):
        header = prompts.task_header({"topic": "gen-photography", "interest": "la fotografía", "row": "photography"})
        self.assertIn("the row `photography`", header)
        self.assertIn("about liking photography", header)
        self.assertNotIn("take photos", header)
        owner = checks.existing_keywords()
        self.assertEqual(prompts.near_keywords({"interest": "Yoga", "name_es": "Yoga"}, owner), ["yoga (topic fitness)"])
        self.assertNotIn("fotografia (interest photography)",
                         prompts.near_keywords({"interest": "la fotografía", "row": "photography"}, owner))

    def test_two_cuts_fail_a_job_only_in_a_row(self):
        broken = answer()
        del broken["lessons"][1]["hunt"]
        claude = ScriptedClaude(SCREEN_OK, llm.Truncated("max", 0.5), broken, llm.Truncated("max", 0.5), answer(),
                                answer("approved", lessons=[], lexicon=[]))
        store, bucket, queue = Store(), Bucket(), Queue()
        w = worker.Worker(store, bucket, queue, Notifier(), Params({"anthropic-api-key": "k", "session-key": "s" * 40}),
                          claude=claude, queue_url="q")
        w._system = "SYSTEM PROMPT"
        store.put({"pk": "req#huerta", "state": "queued", "created": 1, "updated": 1})
        w.handle({"key": "huerta"})
        while queue.sent:
            w.handle(queue.sent.pop(0)[0])
        self.assertEqual(store.items["gen#" + TOPIC]["state"], "ready")


class Validator(unittest.TestCase):
    def test_the_fixture_is_valid_and_a_broken_one_is_not(self):
        entry = checks.catalogue_entry(TOPIC, FIXTURE["topic"])
        self.assertEqual(checks.validate(entry, FIXTURE["lessons"], {}), [])
        bad = copy.deepcopy(FIXTURE["lessons"])
        bad[0]["phrases"][0]["en"] = "He likes gardens."
        errors = checks.validate(entry, bad, {"zzz": "Bad"})
        self.assertTrue(any("gen-vegetable-garden-1" in e for e in errors), errors)
        self.assertTrue(any("zzz" in e for e in errors), errors)
        self.assertTrue((checks.REPO / "content" / "lessons").is_dir())   # the scratch copy left the repository alone

    def test_warnings_are_only_those_of_the_topic(self):
        entry = checks.catalogue_entry(TOPIC, FIXTURE["topic"])
        errors, warnings = checks.validate_all(entry, FIXTURE["lessons"], {})
        self.assertEqual(errors, [])
        # the repository's own lessons have hundreds; the topic's (its words' level, if any) are all that come back
        self.assertTrue(all(w.startswith(f"content/lessons/{TOPIC}-") for w in warnings), warnings)
        errors, more = checks.validate_all(entry, FIXTURE["lessons"], {WORD: WRONG, WORD2: RIGHT2})
        self.assertEqual(errors, [])
        self.assertEqual([w for w in more if w not in warnings],     # a respelling the dictionary agrees with says nothing
                         [w for w in more if w.startswith(f"lexicon: respelling '{WRONG}' for '{WORD}': stress")])
        self.assertEqual(len(more), len(warnings) + 1, more)

    def test_an_assumed_life_is_refused(self):
        # The live gen-beekeeping of 3 Dec 2026 said "I have {hives}" with every option a number of hives.
        entry = checks.catalogue_entry(TOPIC, FIXTURE["topic"])
        bad = copy.deepcopy(FIXTURE["lessons"])
        p2 = bad[0]["phrases"][1]
        p2.update(en="I have {kind}.", es="Tengo {kind}.", say="ai jav {kind}")
        bad[0]["words"][2].update(en="I have", es="tengo", say="ai jav")
        errors = checks.validate(entry, bad, {})
        self.assertTrue(any("'I have {kind}.'" in e and "never a life the learner did not describe" in e for e in errors), errors)
        bad = copy.deepcopy(FIXTURE["lessons"])
        bad[1]["slots"][3]["options"][0].update(en="my plants", es="mis plantas", say="mai plants")   # one option is enough
        bad[1]["phrases"][3]["en"] = "I {often} want new plants."
        errors = checks.validate(entry, bad, {})
        self.assertTrue(any("with 'my plants'" in e for e in errors), errors)

    def test_a_bare_slash_about_the_learner_is_refused(self):
        entry = checks.catalogue_entry(TOPIC, FIXTURE["topic"])
        bad = copy.deepcopy(FIXTURE["lessons"])
        bad[0]["goal_es"] += " Para [aficionado/a] y aficionado/a."
        errors = checks.validate(entry, bad, {})
        self.assertTrue(any("aficionado/a" in e and "square brackets" in e for e in errors), errors)
        self.assertFalse(any("[aficionado/a]" in e for e in errors), errors)

    def test_a_row_replaced_by_a_generated_topic_is_left_out_and_other_files_are_apart(self):
        # The live failure of 5 Dec 2026: gen-beekeeping, published for the row beekeeping, has its keywords.
        bee = {"id": "gen-beekeeping", "name_es": "Apicultura", "emoji": "🐝", "kind": "hobby", "search_en": ["bees"],
               "keywords": ["apicultura", "colmena*", "apicultor*", "miel", "abeja*", "panal*", "polen", "enjambre*",
                            "zangano*"]}
        entry = checks.catalogue_entry(TOPIC, FIXTURE["topic"])
        lines = ["content/interests.json: beekeeping: keyword 'apicultura' is already in topic gen-beekeeping",
                 "content/interests.json: beekeeping: keyword 'colmena*' is already in topic gen-beekeeping"]
        errors = checks.validate(entry, FIXTURE["lessons"], {}, [bee])
        self.assertEqual(errors, lines)                                     # an entry that does not name its row
        self.assertEqual(checks.split_errors(errors, TOPIC, (1, 2, 3)), ([], lines))
        self.assertEqual(checks.validate(entry, FIXTURE["lessons"], {}, [dict(bee, row="beekeeping")]), [])
        # A row a gate sends learners to stays (pets: cats): its clash is reported, and it is not this job's.
        cats = dict(bee, id="gen-cats", keywords=bee["keywords"][2:] + ["felino*"], row="cats")
        errors = checks.validate(entry, FIXTURE["lessons"], {}, [cats])
        self.assertEqual(errors, ["content/interests.json: cats: keyword 'felino*' is already in topic gen-cats"])
        self.assertEqual(checks.split_errors(errors, TOPIC, (1, 2, 3))[0], [])

    def test_only_the_lines_about_what_a_job_writes_are_its_own(self):
        t = TOPIC
        own = [f"content/lessons/{t}-2.json: phrases[1]: x", f"[variant v1] content/lessons/{t}-1.json: hunt: x",
               f"content/lexicon/{t}.json: 'seo': x", f"content/catalogue.json: {t}: keyword 'jardin' is already in gardening",
               f"content/catalogue.json: {t}.name_es: no <, > or &: Spanish text is shown as text",
               f"content/interests.json: gardening: keyword 'huerta' is already in topic {t}", f"topic {t}: sessions [2] are missing",
               f"respelling: 'hour' is respelled in different ways: 'aur' in {t}-1; 'AU-er' in cooking-17. Pick one",
               "the validator failed without a message: boom"]
        foreign = ["content/interests.json: beekeeping: keyword 'apicultura' is already in topic gen-beekeeping",
                   f"content/interests.json: x: keyword 'y' is already in topic {t}-2", "content/catalogue.json: topics[3]: x",
                   f"content/catalogue.json: {t}-2.name_es: x",
                   f"content/lessons/{t}-13.json: phrases[1]: x", "content/lessons/cooking-17.json: phrases[1]: x",
                   "topic gen-beekeeping: sessions [2] are missing", "content/say-lexicon.json: x",
                   "respelling: 'hour' is respelled in different ways: 'aur' in gen-news-1; 'AU-er' in cooking-17. Pick one"]
        self.assertEqual(checks.split_errors(own + foreign, t, (1, 2, 3)), (own, foreign))
        # A week past session 3 answers for its two lessons, its own additions and its completeness only.
        unit = [f"content/lessons/{t}-15.json: phrases[1]: x", f"content/lexicon/{t}.json: 'buff': x",
                f"topic {t}: unit 3 is started but sessions [15] are missing"]
        published = [f"content/lessons/{t}-2.json: phrases[1]: x", f"content/lexicon/{t}.json: 'rome': x",
                     f"content/catalogue.json: {t}: x", f"topic {t}: sessions [2] are missing"]
        self.assertEqual(checks.split_errors(unit + published, t, (13, 15), entry=False, words={"buff"}), (unit, published))

    def test_keywords_that_collide_with_the_catalogue_are_reported(self):
        entry = dict(checks.catalogue_entry(TOPIC, FIXTURE["topic"]), keywords=["jardin"] + FIXTURE["topic"]["keywords"])
        self.assertTrue(any("jardin" in e for e in checks.validate(entry, FIXTURE["lessons"], {})))


class Prompt(unittest.TestCase):
    def test_the_system_prompt_is_stable_and_carries_the_rules(self):
        r = checks.respellings()
        a, b = prompts.system_prefix(r), prompts.system_prefix(dict(reversed(list(r.items()))))
        self.assertEqual(a, b)
        for part in ("<authors_brief>", "### 4.4 Grammar by session", "<example_answer>", "<shared_lexicon>",
                     "# When to decline", "# The review checklist", "# Answer format", "[aficionado/a]", "bacán",
                     "never an assumed life", "5. An assumed life", "\"I want to learn about bees.\"", "**No `sound`**",
                     "\"I'm a big fan of bees.\" is refused", "real: rei-AL", "paid, ran", "at least two other pieces"):
            self.assertIn(part, a)
        # What a generated topic must not imitate: units 4 to 12, gates, the generic topic, hand-made lessons about a
        # life ("I work", "I'm a nurse"), and a lesson schema that asks for a sound notice.
        for part in ("## 14. Units 4 to 12", "### 4.6 ", "### 5.2 ", "### 7.5 ", "<lesson id=\"health-1\">", "## 1. Your batch"):
            self.assertNotIn(part, a)
        self.assertNotIn("sound", prompts.LESSON["properties"])
        self.assertEqual(json.loads(prompts.example_answer())["lessons"][0]["id"], f"{TOPIC}-1")
        rows = json.loads((checks.REPO / "content" / "interests.json").read_text(encoding="utf-8"))["rows"]
        header = prompts.task_header({"topic": "gen-beekeeping", "interest": "la apicultura",
                                      "row_info": next(r for r in rows if r["id"] == "beekeeping")})
        self.assertIn("about liking beekeeping", header)
        self.assertNotIn("keep bees", header)       # the generic topic's "do" is not handed to the writer
        self.assertGreater(len(a), 80000)

    def test_schemas_close_every_object(self):
        def walk(s):
            if isinstance(s, dict):
                if s.get("type") == "object":
                    self.assertIs(s.get("additionalProperties"), False)
                    self.assertTrue(set(s["required"]) <= set(s["properties"]))
                for v in s.values():
                    walk(v)
            elif isinstance(s, list):
                for v in s:
                    walk(v)
        walk(prompts.LESSON_SET)
        walk(prompts.SCREEN)


@unittest.skipUnless(HAVE_SDK, "the anthropic package is not installed")
class SDK(unittest.TestCase):
    """llm.Claude against a stand-in for the SDK client: the request it builds and how it reads the answer."""
    def client(self, message=None, error=None):
        sent = {}

        class Stream:
            def __enter__(self):
                if error:
                    raise error
                return self

            def __exit__(self, *a):
                return False

            def get_final_message(self):
                return message

        class Messages:
            def stream(self, **kw):
                sent.update(kw)
                return Stream()

        c = types.SimpleNamespace(beta=types.SimpleNamespace(messages=Messages()))
        c.with_options = lambda **kw: c
        return c, sent

    @staticmethod
    def message(stop="end_turn", text='{"ok": true}', model="claude-opus-5-5", iterations=None):
        usage = types.SimpleNamespace(input_tokens=1000, output_tokens=2000, cache_read_input_tokens=50000,
                                      cache_creation_input_tokens=0, cache_creation=None, iterations=iterations)
        return types.SimpleNamespace(stop_reason=stop, stop_details=types.SimpleNamespace(category="cyber") if stop == "refusal" else None,
                                     content=[types.SimpleNamespace(type="thinking", thinking=""), types.SimpleNamespace(type="text", text=text)],
                                     usage=usage, model=model)

    def test_request_shape(self):
        c, sent = self.client(self.message())
        r = llm.Claude(client=c).call(system="S", user="U", schema={"type": "object"}, effort="high")
        self.assertEqual(r.data, {"ok": True})
        self.assertEqual(sent["model"], "claude-opus-5-5")
        self.assertEqual(sent["thinking"], {"type": "adaptive"})
        self.assertEqual(sent["output_config"]["effort"], "high")
        self.assertEqual(sent["output_config"]["format"]["type"], "json_schema")
        self.assertEqual((sent["fallbacks"], sent["betas"]), ("default", [llm.FALLBACK_BETA]))
        self.assertEqual(sent["system"][0]["cache_control"], {"type": "ephemeral", "ttl": "1h"})
        self.assertAlmostEqual(r.cost, (1000 * 4 + 2000 * 20 + 50000 * 0.2) / 1e6)

    def test_refusal_and_max_tokens_are_never_used_as_content(self):
        for stop, exc in (("refusal", llm.Refused), ("max_tokens", llm.Truncated)):
            c, _ = self.client(self.message(stop=stop, text='{"partial'))
            with self.assertRaises(exc) as ctx:
                llm.Claude(client=c).call(system="S", user="U", schema={}, effort="high")
            self.assertGreater(ctx.exception.cost, 0)

    def test_errors_are_typed(self):
        import httpx2
        req = httpx2.Request("POST", "https://api.anthropic.com/v1/messages")
        cases = ((anthropic.AuthenticationError("bad key", response=httpx2.Response(401, request=req), body=None), llm.KeyProblem),
                 (anthropic.RateLimitError("slow", response=httpx2.Response(429, request=req), body=None), llm.Transient),
                 (anthropic.InternalServerError("oops", response=httpx2.Response(500, request=req), body=None), llm.Transient),
                 (anthropic.BadRequestError("schema", response=httpx2.Response(400, request=req), body=None), llm.Fatal),
                 (anthropic.APIConnectionError(request=req), llm.Transient))
        for error, kind in cases:
            c, _ = self.client(error=error)
            with self.assertRaises(kind):
                llm.Claude(client=c).call(system="S", user="U", schema={}, effort="high")

    def test_a_free_answer_is_read_from_its_json_block(self):
        text = 'Here it is.\n```json\n{"decision": "lessons", "lessons": []}\n```\n'
        c, sent = self.client(self.message(text=text))
        r = llm.Claude(client=c).call(system="S", user="U", schema=None, effort="high")
        self.assertEqual(r.data, {"decision": "lessons", "lessons": []})
        self.assertNotIn("format", sent["output_config"])
        self.assertEqual(sent["output_config"]["effort"], "high")
        self.assertEqual(llm.json_block('{"a": 1}'), {"a": 1})
        for bad in ('```json\n{"a": 1,}\n```', "no json here", '```json\n[1]\n```'):
            c, _ = self.client(self.message(text=bad))
            with self.assertRaises(llm.Unparsed):
                llm.Claude(client=c).call(system="S", user="U", schema=None, effort="high")

    def test_the_workspace_header_is_sent_only_when_set(self):
        self.assertEqual(llm.WORKSPACE_HEADER, "anthropic-workspace-id")
        on = llm.Claude(api_key="sk-ant-x", workspace_id="wrkspc_01abc").client
        off = llm.Claude(api_key="sk-ant-x").client
        self.assertEqual(on.default_headers.get("anthropic-workspace-id"), "wrkspc_01abc")
        self.assertNotIn("anthropic-workspace-id", off.default_headers)

    def test_an_unscoped_key_is_a_key_problem_and_its_message_is_kept_whole(self):
        import httpx2
        req = httpx2.Request("POST", "https://api.anthropic.com/v1/messages")
        msg = "This API key is not scoped to a workspace, so this request must include the anthropic-workspace-id header. sk-ant-usr-abc"
        c, _ = self.client(error=anthropic.BadRequestError(msg, response=httpx2.Response(400, request=req), body=None))
        with self.assertRaises(llm.KeyProblem) as ctx:
            llm.Claude(client=c).call(system="S", user="U", schema={}, effort="high")
        self.assertIn("anthropic-workspace-id header", str(ctx.exception))
        self.assertNotIn("sk-ant-usr", str(ctx.exception))

    def test_a_fallback_iteration_is_priced_by_its_model(self):
        it = [types.SimpleNamespace(type="message", model="claude-opus-5-5", input_tokens=10, output_tokens=0,
                                    cache_read_input_tokens=0, cache_creation_input_tokens=0, cache_creation=None),
              types.SimpleNamespace(type="fallback_message", model="claude-opus-4-8", input_tokens=1000, output_tokens=1000,
                                    cache_read_input_tokens=0, cache_creation_input_tokens=0, cache_creation=None)]
        cost, tokens = llm.cost_of(self.message(iterations=it))
        self.assertAlmostEqual(cost, (10 * 4 + 1000 * 5 + 1000 * 25) / 1e6)
        self.assertEqual(tokens["input"], 1010)


if __name__ == "__main__":
    unittest.main()

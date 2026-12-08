"""The jobs of a generated topic's weeks past session 3 (units.py): which week is started, when it starts again, and
its budget. The writing itself is replayed in test_recorded.py (case history-u3). Run from the repository root:
    python3 -m unittest discover -s backend/generator -p 'test_*.py'
"""
import json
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

import prompts  # noqa: E402
import llm      # noqa: E402
import units    # noqa: E402
import worker   # noqa: E402
from test_worker import FIXTURE, TOPIC, Bucket, Notifier, Params, Queue, ScriptedClaude, Store  # noqa: E402


class Weeks(unittest.TestCase):
    def test_a_week_is_two_topic_strand_sessions(self):
        self.assertEqual([units.sessions_of(u) for u in (3, 4, 12)], [(13, 15), (17, 19), (49, 51)])
        self.assertEqual([units.unit_of_session(n) for n in (3, 13, 15, 16, 17, 51)], [None, 3, 3, 3, 4, 12])
        self.assertEqual(units.missing_units([1, 2, 3, 13, 15, 17], 5), [4, 5])
        self.assertEqual(units.missing_units([1, 2, 3, 13, 15], 3), [])
        self.assertEqual([units.lesson_no(x, 3) for x in ({"lesson": 15}, {"lesson": "13"}, {"id": "gen-x-15"},
                                                          {"lesson": 17}, {"id": "gen-x-1"}, "x")], [15, 13, 15, None, None, None])


class Kept(Bucket):
    def __init__(self):
        super().__init__()
        self.deleted = []

    def delete(self, key):
        self.deleted.append(key)
        super().delete(key)


class Packed(unittest.TestCase):
    def test_the_worker_package_carries_what_the_week_prompt_reads(self):
        sys.path.insert(0, str(HERE.parents[1] / "tools"))
        import io
        import zipfile
        import build_worker
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as z:
            build_worker.write_repo(z)
        names = set(zipfile.ZipFile(buf).namelist())
        for rel in ["docs/content-authoring.md", "docs/content-spec.md", "docs/content-plan.md", "docs/course-plan.md"] \
                + prompts.UNIT_EXAMPLES:
            self.assertIn("repo/" + rel, names)


class SameNumbers(unittest.TestCase):
    def test_the_api_and_the_worker_agree_on_the_cap_and_the_weeks_budget(self):
        import app
        self.assertEqual(app.MONTHLY_CAP_USD, worker.MONTHLY_CAP_USD)
        self.assertEqual(worker.MONTHLY_CAP_USD, 50.0)   # the owner's decision of 5 Dec 2026 (it was 20)
        self.assertEqual((app.START_MARGIN_USD, app.NEW_TOPIC_RESERVE_USD), (worker.START_MARGIN_USD, worker.NEW_TOPIC_RESERVE_USD))
        self.assertEqual(worker.NEW_TOPIC_RESERVE_USD, 15.0)   # the coordinator's decision of 8 Dec 2026
        self.assertEqual((app.UNIT_TRIES, app.UNIT_BUDGET_USD, app.UNIT_RETRY_USD),
                         (units.UNIT_TRIES, units.UNIT_BUDGET_USD, units.UNIT_RETRY_USD))


class StartUnit(unittest.TestCase):
    def setUp(self):
        self.now = time.time()
        self.store, self.bucket, self.queue = Store(), Kept(), Queue()
        self.claude = ScriptedClaude()
        self.w = worker.Worker(self.store, self.bucket, self.queue, Notifier(), Params({"anthropic-api-key": "sk-ant-test"}),
                               claude=self.claude, now=lambda: self.now)
        self.store.put({"pk": "gencat", "topics": json.dumps([{"id": TOPIC, "name_es": "Huerta", "kind": "hobby",
                                                               "lessons": [1, 2, 3]}])})
        self.store.put({"pk": "gen#" + TOPIC, "state": "ready", "interest": "huerta", "version": 1,
                        "draft": json.dumps(FIXTURE, ensure_ascii=False)})

    def ask(self, unit=3):
        self.queue.sent.clear()
        self.w.handle({"Records": [{"body": json.dumps({"unit": unit, "topic": TOPIC})}]})
        return self.store.items.get(f"gen#{TOPIC}#u3")

    def test_a_week_starts_with_what_its_topic_job_knows(self):
        job = self.ask(4)
        self.assertEqual(self.queue.sent, [({"job": f"{TOPIC}#u3"}, 0)])
        self.assertEqual({k: job[k] for k in ("unit", "topic", "interest", "name_es", "kind", "state", "phase", "tries", "cost")},
                         {"unit": 3, "topic": TOPIC, "interest": "huerta", "name_es": "Huerta", "kind": "hobby",
                          "state": "running", "phase": "write", "tries": 1, "cost": 0.0})

    def test_a_failed_week_starts_again_once_while_its_budget_lasts(self):
        old = self.now - worker.RETRY_AFTER - 5
        self.store.put({"pk": f"gen#{TOPIC}#u3", "state": "failed", "updated": self.now - 60, "cost": 0.5, "tries": 1})
        self.assertEqual((self.ask()["state"], self.queue.sent), ("failed", []))            # within the hour
        self.store.items[f"gen#{TOPIC}#u3"]["updated"] = old
        job = self.ask()
        self.assertEqual((job["state"], job["tries"], job["earlier_cost"], job["cost"]), ("running", 2, 0.5, 0.0))
        self.assertEqual(len(self.queue.sent), 1)
        for gone in ({"tries": 2, "cost": 0.2}, {"tries": 1, "cost": 1.2}, {"tries": 1, "cost": 0.6, "earlier_cost": 0.6}):
            self.store.put(dict({"pk": f"gen#{TOPIC}#u3", "state": "failed-review", "updated": old}, **gone))
            self.assertEqual((self.ask()["state"], self.queue.sent), ("failed-review", []), gone)

    def test_a_capped_week_goes_on_and_a_ready_one_missing_from_the_catalogue_is_new(self):
        self.store.put({"pk": f"gen#{TOPIC}#u3", "state": "capped", "updated": self.now, "cost": 0.3, "tries": 2})
        job = self.ask()
        self.assertEqual((job["state"], job["earlier_cost"], job["tries"]), ("running", 0.3, 2))
        self.store.put({"pk": f"gen#{TOPIC}#u3", "state": "ready", "updated": self.now, "cost": 0.9})   # the topic was rewritten
        job = self.ask()
        self.assertEqual((job["state"], "earlier_cost" in job), ("running", False))

    def test_a_week_goes_on_past_the_new_topics_share(self):
        """The next week of a topic in use keeps the whole cap, minus the start margin: past the new topics' share its
        first call is made (here a passing API error, which sends the job again later)."""
        self.store.put({"pk": "spend#" + worker.month(self.now), "usd": worker.MONTHLY_CAP_USD - worker.NEW_TOPIC_RESERVE_USD + 5})
        self.ask()
        self.claude.script = [llm.Transient("overloaded", 0.0)]
        self.w.handle({"Records": [{"body": json.dumps({"job": f"{TOPIC}#u3"})}]})
        self.assertEqual((len(self.claude.calls), self.store.items[f"gen#{TOPIC}#u3"]["state"]), (1, "running"))

    def test_a_topic_being_written_again_holds_its_weeks(self):
        self.store.items["gen#" + TOPIC]["state"] = "running"   # its rules changed: sessions 1 to 3 are rewritten
        self.assertEqual((self.ask(), self.queue.sent), (None, []))

    def test_a_week_stops_before_it_costs_more_than_its_budget(self):
        self.store.put({"pk": f"gen#{TOPIC}#u3", "state": "running", "phase": "write", "topic": TOPIC, "unit": 3,
                        "cost": 1.0, "earlier_cost": 0.75, "updated": self.now})
        self.w.handle({"Records": [{"body": json.dumps({"job": f"{TOPIC}#u3"})}]})
        job = self.store.items[f"gen#{TOPIC}#u3"]
        self.assertEqual(job["state"], "failed")
        self.assertIn("the unit's budget is spent (US$ 2.00 in all", job["reason"])
        self.assertEqual(self.claude.calls, [])

    def test_a_week_of_a_withdrawn_topic_is_not_published(self):
        self.store.put({"pk": f"gen#{TOPIC}#u3", "state": "running", "phase": "publish", "topic": TOPIC, "unit": 3,
                        "draft": json.dumps({"lessons": [], "lexicon": {}}), "updated": self.now})
        self.store.put({"pk": "gencat", "topics": "[]"})
        self.w.handle({"Records": [{"body": json.dumps({"job": f"{TOPIC}#u3"})}]})
        self.assertEqual(self.store.items[f"gen#{TOPIC}#u3"]["state"], "failed")
        self.assertEqual([k for k in self.bucket.files if TOPIC in k], [])
        self.assertIn("withdrawn", self.store.items[f"gen#{TOPIC}#u3"]["reason"])

    def test_withdrawing_a_topic_removes_its_weeks_too(self):
        self.w.withdraw(TOPIC)
        gone = set(self.bucket.deleted)
        self.assertTrue({f"content/generated/{TOPIC}/{TOPIC}-{n}.json" for n in (1, 2, 3, 13, 15, 49, 51)} <= gone)
        self.assertFalse(any(k.endswith(f"{TOPIC}-14.json") for k in gone))


if __name__ == "__main__":
    unittest.main()

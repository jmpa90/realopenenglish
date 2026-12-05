"""The scheduled sends: who gets them, exactly once, pacing, pausing and resuming, the newsletter's approval."""
import json
import tempfile
import time
import unittest
from pathlib import Path

from mail import campaign, config, prefs
from mail.ses import Rejected, Throttled
from mail.test_support import FakeMailer, FakeStore

CFG = config.MailConfig("https://site.test", b"k" * 32, "Ya Entendí <hola@ejemplo.cl>", "owner@ejemplo.cl")
NOW = 1796601600 + 10 * 3600   # Monday 2026-12-07, 10:00 UTC


def learner(store, n, lists=("weekly", "news"), state="confirmed", digest=True, at=NOW - 86400):
    item = {"pk": f"mail#a{n}", "email": f"l{n}@ejemplo.cl", "state": state,
            "lists": {k: k in lists for k in ("weekly", "ready", "news")}}
    if digest:
        item["digest"] = {"ph": [{"en": f"I like tea {n}."}], "days": 2, "at": at, "name": ""}
    store.put(item)
    store.put({"pk": f"acct#a{n}", "name": f"Learner {n}"})


class Weekly(unittest.TestCase):
    def setUp(self):
        self.store, self.mailer, self.sleeps = FakeStore(), FakeMailer(), []

    def run_it(self, kind="weekly", left=lambda: 10 ** 9, **kw):
        return campaign.run(kind, self.store, self.mailer, kw.pop("cfg", CFG), NOW, left, rate=kw.pop("rate", 2.0),
                            sleep=self.sleeps.append, **kw)

    def learners(self):
        return [s["to"] for s in self.mailer.sent if s["to"] != "owner@ejemplo.cl"]

    def test_period_names(self):
        self.assertEqual(campaign.period("weekly", NOW), "2026-W50")
        self.assertEqual(campaign.period("monthly", NOW), "2026-12")

    def test_off_sends_nothing(self):
        learner(self.store, 1)
        out = self.run_it(cfg=config.MailConfig("https://site.test", b"k" * 32, "unset"))
        self.assertEqual((out["state"], self.mailer.sent), ("off", []))

    def test_who_gets_it(self):
        learner(self.store, 1)
        learner(self.store, 2, lists=("news",))                        # did not ask for it
        learner(self.store, 3, state="pending")                          # never confirmed
        learner(self.store, 4, digest=False)                             # no phrases yet
        learner(self.store, 5, at=NOW - 40 * 86400)                      # phrases too old
        learner(self.store, 6)
        prefs.suppress(self.store, "l6@ejemplo.cl", "bounce", NOW)       # bounced
        out = self.run_it()
        self.assertEqual(self.learners(), ["l1@ejemplo.cl"])
        self.assertEqual((out["state"], out["sent"], out["no_material"], out["blocked"]), ("done", 1, 2, 1))
        msg = self.mailer.sent[0]["msg"]
        self.assertEqual(msg.kind, "weekly")
        self.assertIn("I like tea 1.", msg.text)
        self.assertEqual(self.mailer.sent[0]["bcc"], [])
        self.assertEqual(self.store.get("mlog#weekly#2026-W50#a1")["state"], "sent")

    def test_owner_gets_one_copy_with_sample_data_and_a_summary(self):
        for n in range(3):
            learner(self.store, n)
        self.run_it()
        owner = [s["msg"] for s in self.mailer.sent if s["to"] == "owner@ejemplo.cl"]
        self.assertEqual(len(owner), 2)
        self.assertTrue(owner[0].subject.startswith("[Copia] "))
        self.assertNotIn("I like tea", owner[0].text)              # no learner's phrases
        self.assertIn(campaign.COPY_ACCT, owner[0].headers["List-Unsubscribe"])   # its links touch nobody
        self.assertIn("Enviados: 3", owner[1].text)

    def test_exactly_once_whatever_happens(self):
        for n in range(5):
            learner(self.store, n)
        self.run_it()
        self.assertEqual(self.run_it()["state"], "done")
        self.store.delete("mrun#weekly#2026-W50")      # even if the run's record were lost, the log holds
        self.run_it()
        self.assertEqual(sorted(self.learners()), [f"l{n}@ejemplo.cl" for n in range(5)])

    def test_pacing(self):
        for n in range(4):
            learner(self.store, n)
        self.run_it(rate=4.0)
        self.assertEqual(self.sleeps, [0.25] * 4)

    def test_pauses_when_time_runs_short_and_goes_on_later(self):
        for n in range(250):
            learner(self.store, n)
        calls = {"n": 0}

        def left():
            calls["n"] += 1
            return 10 ** 9 if calls["n"] <= 120 else 1000
        out = self.run_it(left=left)
        self.assertEqual((out["state"], out["sent"]), ("paused", 120))
        self.assertIsNone(self.store.get("lock#mrun#weekly"))       # the lease is given back
        out = self.run_it()
        self.assertEqual((out["state"], out["sent"]), ("done", 250))
        self.assertEqual(len(set(self.learners())), 250)
        self.assertEqual(len(self.learners()), 250)

    def test_throttled_stops_and_resumes_without_losing_anyone(self):
        for n in range(3):
            learner(self.store, n)
        self.mailer.fail["l1@ejemplo.cl"] = Throttled("TooManyRequestsException")
        self.assertEqual(self.run_it()["state"], "throttled")
        self.assertIsNone(self.store.get("mlog#weekly#2026-W50#a1"))
        del self.mailer.fail["l1@ejemplo.cl"]
        self.assertEqual(self.run_it()["state"], "done")
        self.assertEqual(sorted(self.learners()), ["l0@ejemplo.cl", "l1@ejemplo.cl", "l2@ejemplo.cl"])

    def test_rejected_is_counted_and_never_retried(self):
        learner(self.store, 1)
        self.mailer.fail["l1@ejemplo.cl"] = Rejected("MessageRejected")
        out = self.run_it()
        self.assertEqual(out["rejected"], 1)
        self.assertEqual(self.store.get("mlog#weekly#2026-W50#a1")["state"], "rejected")

    def test_one_run_at_a_time(self):
        learner(self.store, 1)
        self.store.acquire("lock#mrun#weekly", 900)
        self.assertEqual(self.run_it()["state"], "busy")
        self.assertEqual(self.mailer.sent, [])


class Monthly(unittest.TestCase):
    def setUp(self):
        self.store, self.mailer = FakeStore(), FakeMailer()
        self.dir = Path(tempfile.mkdtemp())
        self.issue = json.loads((campaign.ISSUES / "2026-12.json").read_text(encoding="utf-8"))
        learner(self.store, 1, lists=("news",), digest=False)

    def run_it(self):
        return campaign.run("monthly", self.store, self.mailer, CFG, NOW, lambda: 10 ** 9, sleep=lambda s: None,
                            issues=self.dir)

    def test_not_sent_until_approved_and_the_owner_is_told_once(self):
        self.assertEqual(self.run_it()["state"], "no-issue")       # no file
        (self.dir / "2026-12.json").write_text(json.dumps(self.issue), encoding="utf-8")
        self.assertEqual(self.run_it()["state"], "no-issue")       # not approved
        self.assertEqual([s["to"] for s in self.mailer.sent], ["owner@ejemplo.cl"])
        self.assertIn("no está aprobado", self.mailer.sent[0]["msg"].subject)

    def test_approved_issue_goes_to_newsletter_learners_only(self):
        learner(self.store, 2, lists=("weekly",))
        (self.dir / "2026-12.json").write_text(json.dumps(dict(self.issue, approved=True)), encoding="utf-8")
        out = self.run_it()
        self.assertEqual((out["state"], out["sent"]), ("done", 1))
        got = [s for s in self.mailer.sent if s["to"] == "l1@ejemplo.cl"]
        self.assertEqual(got[0]["msg"].subject, self.issue["subject"])
        self.assertIn("Ana at the beach", got[0]["msg"].text)
        self.assertIn("l=news&", got[0]["msg"].headers["List-Unsubscribe"])

    def test_the_repository_issue_is_well_formed(self):
        for f in campaign.ISSUES.glob("*.json"):
            i = json.loads(f.read_text(encoding="utf-8"))
            self.assertEqual(f.stem, i["month"])
            self.assertEqual(len(i["phrases"]), 3, f.name)
            self.assertTrue(all(p["en"] and p["es"] for p in i["phrases"]))
            self.assertTrue(i["story"]["paragraphs"] and i["editorial"])
            self.assertIsInstance(i["approved"], bool)


if __name__ == "__main__":
    unittest.main()

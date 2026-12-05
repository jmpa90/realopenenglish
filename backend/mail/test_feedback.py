"""Bounces and complaints (SES -> SNS -> the mail Lambda), and "your topic is ready" (the worker's hook)."""
import json
import unittest

from mail import config, feedback, handler, prefs, ready
from mail.test_support import FakeMailer, FakeStore

CFG = config.MailConfig("https://site.test", b"k" * 32, "Ya Entendí <hola@ejemplo.cl>", "owner@ejemplo.cl")


def sns(*messages):
    return {"Records": [{"EventSource": "aws:sns", "Sns": {"Message": m if isinstance(m, str) else json.dumps(m)}}
                        for m in messages]}


class Feedback(unittest.TestCase):
    def test_permanent_bounce_and_complaint_suppress(self):
        store = FakeStore()
        out = feedback.handle(sns(
            {"eventType": "Bounce", "bounce": {"bounceType": "Permanent", "bouncedRecipients": [{"emailAddress": "A@x.cl"}]}},
            {"notificationType": "Complaint", "complaint": {"complainedRecipients": [{"emailAddress": "b@x.cl"}]}},
            "not json", {"eventType": "Delivery"}), store, 100)
        self.assertEqual(out, {"suppressed": 2, "soft": 0})
        self.assertTrue(prefs.suppressed(store, "a@x.cl"))
        self.assertTrue(prefs.suppressed(store, "b@x.cl"))
        self.assertEqual(store.get(prefs.sup_key("b@x.cl"))["reason"], "complaint")
        self.assertNotIn("x.cl", json.dumps(store.items))   # only hashes are kept

    def test_transient_bounces_suppress_on_the_third(self):
        store = FakeStore()
        soft = {"eventType": "Bounce", "bounce": {"bounceType": "Transient", "bouncedRecipients": [{"emailAddress": "c@x.cl"}]}}
        self.assertEqual(feedback.handle(sns(soft, soft), store, 100), {"suppressed": 0, "soft": 2})
        self.assertFalse(prefs.suppressed(store, "c@x.cl"))
        self.assertEqual(feedback.handle(sns(soft), store, 100)["suppressed"], 1)
        self.assertTrue(prefs.suppressed(store, "c@x.cl"))

    def test_lambda_entry_routes_sns_records(self):
        store = FakeStore()
        out = handler.handler(sns({"eventType": "Complaint", "complaint": {"complainedRecipients": [{"emailAddress": "d@x.cl"}]}}),
                              store=store, mcfg=CFG, mailer=FakeMailer())
        self.assertEqual(out["suppressed"], 1)
        self.assertEqual(handler.handler({"kind": "weekly"}, store=store, mcfg=CFG, mailer=FakeMailer())["state"], "done")


class Ready(unittest.TestCase):
    def setUp(self):
        self.store, self.mailer = FakeStore(), FakeMailer()
        for n, lists in ((1, {"ready": True}), (2, {"ready": False}), (3, {"ready": True})):
            self.store.put({"pk": f"mail#a{n}", "email": f"l{n}@x.cl", "state": "confirmed",
                            "lists": dict({"weekly": False, "news": False}, **lists)})
        self.store.put({"pk": "acct#a1", "name": "Ana"})
        prefs.suppress(self.store, "l3@x.cl", "bounce", 1)

    def test_link_then_send_once_with_the_owner_in_bcc(self):
        self.store.put({"pk": "mwait#astronomia", "accts": ["a1", "a2", "a3"]})
        ready.link(self.store, "astronomia", "gen-astronomy")
        self.assertIsNone(self.store.get("mwait#astronomia"))
        self.assertEqual(self.store.get("mwait#gen-astronomy")["accts"], ["a1", "a2", "a3"])
        sent, skipped = ready.send(self.store, self.mailer, CFG, "gen-astronomy", "Astronomía", "🔭", ["astronomia"], 10,
                                   words="astronomía")
        self.assertEqual((sent, skipped), (1, 2))
        s = self.mailer.sent[0]
        self.assertEqual((s["to"], s["bcc"]), ("l1@x.cl", ["owner@ejemplo.cl"]))
        self.assertEqual(s["msg"].subject, "Tus clases de Astronomía están listas")
        self.assertIn("«astronomía»", s["msg"].text)
        self.assertIsNone(self.store.get("mwait#gen-astronomy"))
        self.store.put({"pk": "mwait#gen-astronomy", "accts": ["a1"]})
        self.assertEqual(ready.send(self.store, self.mailer, CFG, "gen-astronomy", "Astronomía", "🔭", [], 10), (0, 1))

    def test_off_sends_nothing(self):
        self.store.put({"pk": "mwait#gen-x", "accts": ["a1"]})
        off = config.MailConfig("https://site.test", b"k" * 32, "")
        self.assertEqual(ready.send(self.store, self.mailer, off, "gen-x", "X", "", [], 10), (0, 0))
        self.assertEqual(self.mailer.sent, [])


if __name__ == "__main__":
    unittest.main()

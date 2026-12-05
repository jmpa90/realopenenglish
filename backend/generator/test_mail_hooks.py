"""The worker and email (backend/mail): off, the owner's emails stay plain text on SNS and nobody else is emailed;
on, the owner gets them in HTML through SES and the learners who waited get "tus clases de X están listas".
Run from the repository root: python3 -m unittest discover -s backend/generator -p 'test_*.py'"""
import unittest

import test_worker as tw
from mail.test_support import FakeMailer

worker = tw.worker


class MailHooks(unittest.TestCase):
    # The pipeline's helpers, borrowed (not inherited: the pipeline's own tests must not run twice).
    make, report, drain, job = tw.Pipeline.make, tw.Pipeline.report, tw.Pipeline.drain, tw.Pipeline.job

    def published(self, mail_on):
        self.make(tw.SCREEN_OK, tw.answer(), tw.answer("approved", lessons=[], lexicon=[]))
        self.mailer = FakeMailer()
        self.w.mailer = self.mailer
        if mail_on:
            self.w.params.update({"mail-from": "Ya Entendí <hola@ejemplo.cl>", "owner-email": "owner@ejemplo.cl"})
        self.store.put({"pk": "mail#a1", "email": "ana@ejemplo.cl", "state": "confirmed",
                        "lists": {"weekly": False, "ready": True, "news": False}})
        self.store.put({"pk": "mwait#huerta", "accts": ["a1"]})   # left by the API when she reported it
        self.report("huerta", "huerta")
        self.drain()
        self.assertEqual(self.job()["state"], "ready")

    def test_off_keeps_sns_and_emails_nobody(self):
        self.published(False)
        self.assertEqual(len(self.notifier.sent), 1)
        self.assertEqual(self.mailer.sent, [])

    def test_on_sends_the_owner_html_and_the_learner_her_email(self):
        self.published(True)
        self.assertEqual(self.notifier.sent, [])
        by_kind = {s["msg"].kind: s for s in self.mailer.sent}
        owner = by_kind["owner-ready"]
        self.assertEqual(owner["to"], "owner@ejemplo.cl")
        self.assertIn("Huerta en casa", owner["msg"].subject)
        self.assertIn("Retirar este tema", owner["msg"].html)
        self.assertIn("https://site.test/api/admin/withdraw?topic=gen-vegetable-garden", owner["msg"].text)
        learner = by_kind["ready"]
        self.assertEqual((learner["to"], learner["bcc"]), ("ana@ejemplo.cl", ["owner@ejemplo.cl"]))
        self.assertIn("Huerta en casa", learner["msg"].subject)
        self.assertIsNone(self.store.items.get("mwait#huerta"))

    def test_ses_failure_falls_back_to_sns(self):
        self.make()
        self.w.mailer = FakeMailer(fail={"owner@ejemplo.cl": RuntimeError("ses down")})
        self.w.params.update({"mail-from": "Ya Entendí <hola@ejemplo.cl>", "owner-email": "owner@ejemplo.cl"})
        self.w.tell_owner("Ya Entendí: prueba", "texto")
        self.assertEqual(self.notifier.sent, [("Ya Entendí: prueba", "texto")])


if __name__ == "__main__":
    unittest.main()

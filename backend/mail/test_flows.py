"""Opt-in, double opt-in, unsubscribe and the preference page through the real API handler (backend/app.py),
with an in-memory table and a mailer that only records."""
import json
import time
import unittest
import urllib.parse

import app
from mail import links, prefs
from mail.ses import Rejected, Throttled
from mail.test_support import FakeMailer, FakeStore

MAIL = {"mail-from": "Ya Entendí <hola@ejemplo.cl>", "owner-email": "owner@ejemplo.cl"}


def cfg(on=True):
    return app.Config("https://site.test", "k" * 32, "cid", "shh", "edge", generator_on=True, mail=MAIL if on else {})


class Flows(unittest.TestCase):
    def setUp(self):
        self.store, self.mailer, self.cfg = FakeStore(), FakeMailer(), cfg()
        self.store.put({"pk": "acct#a1", "google_sub": "g1", "name": "Ana María", "email": "ana@ejemplo.cl"})
        self.store.put({"pk": "google#g1", "account": "a1"})
        self.session = app.sign({"sub": "a1"}, self.cfg.session_key, "web", 3600)

    def call(self, method, path, body=None, query=None, signed_in=True, roe=True, raw=None, c=None):
        ev = {"rawPath": path, "requestContext": {"http": {"method": method}},
              "headers": {"x-origin-verify": "edge", **({"x-roe": "1"} if roe else {})},
              "queryStringParameters": query, "cookies": [f"roe_session={self.session}"] if signed_in else [],
              "body": raw if raw is not None else (json.dumps(body) if body is not None else None)}
        r = app.handler(ev, store=self.store, cfg=c or self.cfg, mailer=self.mailer)
        if r["headers"].get("content-type", "").startswith("application/json") and r.get("body"):
            r["json"] = json.loads(r["body"])
        return r

    def opt_in(self, lists=None):
        return self.call("PUT", "/api/mail", {"lists": lists or {"weekly": True, "ready": True, "news": False}})

    def confirm_query(self):
        url = self.mailer.sent[-1]["msg"].text.split("confirma que este correo es tuyo:\n")[1].split("\n")[0]
        return dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(url).query))

    # ---------- off ----------
    def test_off_says_so_and_sends_nothing(self):
        c = cfg(on=False)
        self.assertEqual(self.call("GET", "/api/mail", c=c)["json"], {"on": False})
        self.assertEqual(self.call("PUT", "/api/mail", {"lists": {"weekly": True}}, c=c)["json"], {"on": False})
        self.assertEqual(self.mailer.sent, [])
        self.assertEqual(self.call("GET", "/api/mail/confirm", query={"a": "a1"}, c=c)["statusCode"], 200)

    def test_guests_and_forged_requests(self):
        self.assertEqual(self.call("GET", "/api/mail", signed_in=False)["statusCode"], 401)
        self.assertEqual(self.call("PUT", "/api/mail", {"lists": {"weekly": True}}, roe=False)["statusCode"], 403)
        self.assertEqual(self.call("PUT", "/api/mail", {"lists": {"spam": True}})["statusCode"], 400)
        self.assertEqual(self.call("PUT", "/api/mail", {"lists": "yes"})["statusCode"], 400)

    def test_no_address_no_email(self):
        self.store.put({"pk": "acct#a1", "google_sub": "g1", "name": "Ana", "email": None})
        self.assertEqual(self.opt_in()["statusCode"], 409)
        self.assertEqual(self.mailer.sent, [])

    # ---------- double opt-in ----------
    def test_opt_in_needs_the_confirmation_button(self):
        r = self.opt_in()
        self.assertEqual((r["json"]["state"], r["json"]["outcome"], r["json"]["sent"]), ("pending", "confirm", True))
        self.assertEqual(r["json"]["lists"], {"weekly": True, "ready": True, "news": False})
        sent = self.mailer.sent[0]
        self.assertEqual((sent["to"], sent["bcc"], sent["msg"].kind), ("ana@ejemplo.cl", ["owner@ejemplo.cl"], "confirm"))
        self.assertIn("Hola, Ana:", sent["msg"].text)
        self.assertFalse(prefs.active(prefs.get(self.store, "a1"), "weekly"))
        q = self.confirm_query()
        page = self.call("GET", "/api/mail/confirm", query=q, roe=False, signed_in=False)   # a mail scanner opening it
        self.assertEqual(page["statusCode"], 200)
        self.assertIn('<form method="post">', page["body"])
        self.assertIn("noindex", page["body"])
        self.assertFalse(prefs.active(prefs.get(self.store, "a1"), "weekly"))
        done = self.call("POST", "/api/mail/confirm", query=q, roe=False, signed_in=False)
        self.assertIn("Correo confirmado", done["body"])
        item = prefs.get(self.store, "a1")
        self.assertTrue(prefs.active(item, "weekly") and prefs.active(item, "ready"))
        self.assertFalse(prefs.active(item, "news"))
        self.assertEqual(item["consent"][-1]["how"], "confirm")
        again = self.call("POST", "/api/mail/confirm", query=q, roe=False, signed_in=False)
        self.assertEqual(again["statusCode"], 403)   # a used link does nothing
        self.assertEqual(self.call("GET", "/api/mail")["json"]["state"], "confirmed")

    def test_forged_or_expired_confirmation(self):
        self.opt_in()
        q = self.confirm_query()
        self.assertEqual(self.call("POST", "/api/mail/confirm", query=dict(q, s="0" * 40), roe=False)["statusCode"], 403)
        self.assertEqual(self.call("POST", "/api/mail/confirm", query=dict(q, a="a2"), roe=False)["statusCode"], 403)
        old = dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(
            links.confirm(self.cfg.mail, "a1", q["n"], now=time.time() - 8 * 86400)).query))
        self.assertEqual(self.call("POST", "/api/mail/confirm", query=old, roe=False)["statusCode"], 403)
        self.assertFalse(prefs.active(prefs.get(self.store, "a1"), "weekly"))

    def test_once_confirmed_changes_apply_at_once(self):
        self.opt_in()
        self.call("POST", "/api/mail/confirm", query=self.confirm_query(), roe=False)
        r = self.opt_in({"weekly": False, "ready": True, "news": True})
        self.assertEqual(r["json"]["outcome"], "saved")
        self.assertEqual(len(self.mailer.sent), 1)
        self.assertTrue(prefs.active(prefs.get(self.store, "a1"), "news"))

    def test_moving_switches_while_pending_sends_no_second_email(self):
        self.opt_in({"weekly": True, "ready": False, "news": False})
        r = self.opt_in({"weekly": True, "ready": True, "news": False})
        self.assertEqual((r["json"]["outcome"], r["json"]["state"]), ("saved", "pending"))
        self.assertEqual(len(self.mailer.sent), 1)
        self.call("POST", "/api/mail/confirm", query=self.confirm_query(), roe=False)
        self.assertTrue(prefs.active(prefs.get(self.store, "a1"), "ready"))   # the first email's button, the latest choice

    def test_confirmation_emails_are_limited(self):
        t = time.time()
        for n in range(3):
            self.assertEqual(prefs.request(self.store, "a1", "ana@ejemplo.cl", {"weekly": True, "ready": False, "news": False},
                                           t + n * 3700)[0], "confirm")
        self.assertEqual(prefs.request(self.store, "a1", "ana@ejemplo.cl", {"weekly": True, "ready": False, "news": False},
                                       t + 3 * 3700)[0], "busy")
        self.assertEqual(prefs.request(self.store, "a1", "ana@ejemplo.cl", {"weekly": True, "ready": False, "news": False},
                                       t + 2 * 86400)[0], "confirm")

    def test_ses_trouble_is_reported_not_raised(self):
        self.mailer.fail["ana@ejemplo.cl"] = Throttled("x")
        self.assertEqual(self.opt_in()["json"]["sent"], False)
        self.mailer.fail["ana@ejemplo.cl"] = Rejected("x")
        self.assertEqual(self.opt_in()["json"]["sent"], False)
        del self.mailer.fail["ana@ejemplo.cl"]
        self.assertEqual(self.opt_in()["json"]["sent"], True)   # a failed send is not counted: the next tap sends

    def test_all_off_is_saved_without_email(self):
        r = self.opt_in({"weekly": False, "ready": False, "news": False})
        self.assertEqual((r["json"]["outcome"], r["json"]["state"]), ("saved", "none"))
        self.assertEqual(self.mailer.sent, [])

    # ---------- unsubscribe ----------
    def confirmed(self):
        self.opt_in({"weekly": True, "ready": True, "news": True})
        self.call("POST", "/api/mail/confirm", query=self.confirm_query(), roe=False)

    def q(self, url):
        return dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(url).query))

    def test_unsubscribe_link_opens_a_page_with_one_button(self):
        """A mail scanner opens every link: a GET only shows the button (tester sec, S-13); the button's POST, with the
        link's own query, unsubscribes."""
        self.confirmed()
        q = self.q(links.unsubscribe(self.cfg.mail, "a1", "weekly"))
        r = self.call("GET", "/api/mail/unsubscribe", query=q, roe=False, signed_in=False)
        self.assertEqual(r["statusCode"], 200)
        self.assertIn('<form method="post">', r["body"])
        self.assertIn("Dejar de recibirlo", r["body"])
        self.assertTrue(prefs.active(prefs.get(self.store, "a1"), "weekly"), "opening the link changes nothing")
        r = self.call("POST", "/api/mail/unsubscribe", query=q, raw=urllib.parse.urlencode(q), roe=False, signed_in=False)
        self.assertIn("Ya no vas a recibir", r["body"])
        item = prefs.get(self.store, "a1")
        self.assertFalse(prefs.active(item, "weekly"))
        self.assertTrue(prefs.active(item, "news"))
        self.assertEqual(item["consent"][-1]["how"], "link")

    def test_rfc8058_one_click_post(self):
        self.confirmed()
        r = self.call("POST", "/api/mail/unsubscribe", query=self.q(links.unsubscribe(self.cfg.mail, "a1", "all")),
                      raw="List-Unsubscribe=One-Click", roe=False, signed_in=False)
        self.assertEqual((r["statusCode"], r["body"]), (200, "unsubscribed"))
        item = prefs.get(self.store, "a1")
        self.assertFalse(any(prefs.active(item, k) for k in ("weekly", "ready", "news")))

    def test_unsubscribe_works_even_when_email_is_off_and_rejects_forgeries(self):
        self.confirmed()
        q = self.q(links.unsubscribe(self.cfg.mail, "a1", "news"))
        self.assertEqual(self.call("GET", "/api/mail/unsubscribe", query=dict(q, l="weekly"), roe=False)["statusCode"], 403)
        self.assertEqual(self.call("POST", "/api/mail/unsubscribe", query=dict(q, l="weekly"), raw="", roe=False)["statusCode"], 403)
        self.call("POST", "/api/mail/unsubscribe", query=q, raw="", roe=False, c=cfg(on=False))
        self.assertFalse(prefs.active(prefs.get(self.store, "a1"), "news"))

    def test_unsubscribe_cancels_a_pending_confirmation(self):
        self.opt_in()
        q = self.confirm_query()
        self.call("POST", "/api/mail/unsubscribe", query=self.q(links.unsubscribe(self.cfg.mail, "a1", "all")), raw="", roe=False)
        self.assertEqual(self.call("POST", "/api/mail/confirm", query=q, roe=False)["statusCode"], 403)

    def test_preference_page(self):
        self.confirmed()
        q = self.q(links.prefs(self.cfg.mail, "a1"))
        page = self.call("GET", "/api/mail/prefs", query=q, roe=False, signed_in=False)
        self.assertEqual(page["body"].count('type="checkbox"'), 3)
        self.assertEqual(page["body"].count(" checked"), 3)
        saved = self.call("POST", "/api/mail/prefs", query=q, raw="save=1&news=1", roe=False, signed_in=False)
        self.assertIn("Guardado", saved["body"])
        item = prefs.get(self.store, "a1")
        self.assertEqual(item["lists"], {"weekly": False, "ready": False, "news": True})
        self.call("POST", "/api/mail/prefs", query=q, raw="save=1", roe=False)
        self.assertEqual(prefs.get(self.store, "a1")["lists"], {"weekly": False, "ready": False, "news": False})
        self.assertEqual(self.call("GET", "/api/mail/prefs", query=dict(q, a="a2"), roe=False)["statusCode"], 403)

    # ---------- suppression, digest, waiting, deletion ----------
    def test_a_suppressed_address_is_blocked(self):
        prefs.suppress(self.store, "ANA@ejemplo.cl ", "complaint", time.time())
        r = self.opt_in()
        self.assertEqual(r["json"]["state"], "blocked")
        self.assertEqual(self.mailer.sent, [])
        page = self.call("GET", "/api/mail/prefs", query=self.q(links.prefs(self.cfg.mail, "a1")), roe=False)
        self.assertIn("rebotó", page["body"])

    def test_digest_is_kept_only_for_weekly_learners(self):
        body = {"ph": [{"en": "I like tea.", "es": "Me gusta el té.", "a": "k1/abc123def45"}, {"en": ""}, "x"], "days": 9}
        self.assertEqual(self.call("PUT", "/api/mail/digest", body)["json"]["kept"], False)
        self.confirmed()
        self.assertEqual(self.call("PUT", "/api/mail/digest", body)["json"]["kept"], True)
        d = prefs.get(self.store, "a1")["digest"]
        self.assertEqual((d["ph"], d["days"]), ([{"en": "I like tea.", "es": "Me gusta el té.", "a": "k1/abc123def45"}], 0))
        bad = {"ph": [{"en": "x" * 500, "a": "../../etc"}]}
        self.call("PUT", "/api/mail/digest", bad)
        d = prefs.get(self.store, "a1")["digest"]
        self.assertEqual((len(d["ph"][0]["en"]), "a" in d["ph"][0]), (prefs.TEXT_MAX, False))
        self.assertEqual(self.call("PUT", "/api/mail/digest", {"ph": "no"})["statusCode"], 400)

    def test_reporting_an_interest_remembers_who_waits_by_email(self):
        self.confirmed()
        queue = type("Q", (), {"enqueue": lambda self, m: None})()
        ev = {"rawPath": "/api/interest", "requestContext": {"http": {"method": "POST"}},
              "headers": {"x-origin-verify": "edge", "x-roe": "1"}, "cookies": [f"roe_session={self.session}"],
              "body": json.dumps({"text": "astronomía"})}
        r = app.handler(ev, store=self.store, cfg=self.cfg, mailer=self.mailer, queue=queue)
        self.assertEqual(json.loads(r["body"])["state"], "queued")
        self.assertEqual(self.store.get("mwait#astronomia")["accts"], ["a1"])

    def test_deleting_the_account_forgets_the_email_choices(self):
        self.confirmed()
        self.call("POST", "/api/me/delete", {"confirm": "ELIMINAR"})
        self.assertIsNone(self.store.get("mail#a1"))
        self.assertIsNone(self.store.get("acct#a1"))


if __name__ == "__main__":
    unittest.main()

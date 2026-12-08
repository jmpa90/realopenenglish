"""Nothing a stranger sends ends the API function (tester sec, S-6): every route, fed the malformed requests that used to
raise (deep JSON, digits past int()'s limit, characters outside ASCII where a signature is compared, a port that is
not a number, numbers that are not finite, a base64 body that is not base64), answers 2xx or 4xx. An exception is a
502 on Lambda and counts toward the owner's ApiErrorsAlarm email."""
import base64
import json
import time
import unittest
import urllib.parse

import app
import mail.links
import push
from mail.test_support import FakeMailer
from test_app import FakeQueue, FakeStore
from test_metrics import FakeMetrics
from test_push import FakePushStore, TEST_KEY

DEEP = "[" * 20000 + "]" * 20000
DIGITS = "9" * 5000


class Sweep(unittest.TestCase):
    def setUp(self):
        self.cfg = app.Config("https://site.test", "k" * 32, "cid", "shh", "edge", generator_on=True,
                              mail={"mail-from": "Ya Entendí <hola@example.cl>", "owner-email": "owner@example.cl"},
                              vapid_key=TEST_KEY, owners="owner@example.com")
        self.store, self.queue, self.metrics, self.push = FakeStore(), FakeQueue(), FakeMetrics(), FakePushStore()
        self.store.put({"pk": "acct#a-1", "google_sub": "g1", "name": "N", "email": "someone@example.com"})
        self.session = app.sign({"sub": "a-1"}, self.cfg.session_key, "web", 3600)

    def call(self, method, path, body=None, query=None, headers=None, cookies=None, b64=False):
        h = {"x-origin-verify": "edge", "x-forwarded-for": "203.0.113.7", "x-roe": "1"}
        h.update(headers or {})
        ev = {"rawPath": path, "requestContext": {"http": {"method": method, "sourceIp": "130.176.0.1"}}, "headers": h,
              "queryStringParameters": query, "cookies": [f"{k}={v}" for k, v in (cookies or {}).items()]}
        if body is not None:
            ev["body"], ev["isBase64Encoded"] = body, b64
        try:
            r = app.handler(ev, store=self.store, cfg=self.cfg, queue=self.queue, mailer=FakeMailer(),
                            push_store=self.push, mstore=self.metrics)
        except Exception as e:   # what Lambda turns into a 502
            self.fail(f"{method} {path} {str(body)[:40]!r} {str(query)[:80]}: {type(e).__name__}: {str(e)[:120]}")
        self.assertLess(r["statusCode"], 500, (method, path, str(query)[:80]))
        return r

    def test_deep_json_is_a_400_on_every_json_route(self):
        mine = {"roe_session": self.session}
        for method, path, cookies in (("POST", "/api/interest", None), ("POST", "/api/push/subscribe", None),
                                      ("POST", "/api/push/unsubscribe", None), ("PUT", "/api/profile", mine),
                                      ("POST", "/api/me/delete", mine), ("PUT", "/api/mail", mine), ("PUT", "/api/mail/digest", mine)):
            for body in (DEEP, "[" * 33 + "]" * 33, '{"a":' * 40 + "1" + "}" * 40):
                want = 413 if path == "/api/profile" and len(body) > app.PROFILE_MAX else 400   # too large comes first
                self.assertEqual(self.call(method, path, body, cookies=cookies)["statusCode"], want, (path, body[:20]))
        self.assertEqual(self.call("POST", "/api/e", "[" * 4000)["statusCode"], 204)
        self.cfg.generator_on = False
        self.assertEqual(self.call("POST", "/api/interest", DEEP)["statusCode"], 400)

    def test_what_the_page_sends_still_parses(self):
        """The page's profile nests six levels; a quoted bracket is text, not nesting."""
        profile = {"name": "Ana", "about": "[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[ {{{{", "classes": [{"lesson": "soccer-1", "note": {"ok": [1, 2], "review": [[3]]}}],
                   "vals": {"pets": {"pet": "cat", "deep": {"a": {"b": {"c": [1]}}}}}}
        r = self.call("PUT", "/api/profile", json.dumps(profile), cookies={"roe_session": self.session})
        self.assertEqual(r["statusCode"], 204)
        self.assertEqual(json.loads(self.store.get("acct#a-1")["profile"]), profile)
        big = json.dumps({"a": "x" * (app.JSON_MAX + 10)})
        self.assertEqual(self.call("PUT", "/api/profile", big, cookies={"roe_session": self.session})["statusCode"], 413)

    def test_digits_past_the_limit_and_digits_that_are_not_ascii(self):
        topic, sig = "gen-chess", "0" * 64
        for exp in (DIGITS, "²", "١٢٣٤٥٦٧٨٩٠١", "-1", "", "1e9"):
            r = self.call("GET", "/api/admin/withdraw", query={"topic": topic, "exp": exp, "sig": sig})
            self.assertEqual(r["statusCode"], 403, exp)
            form = urllib.parse.urlencode({"topic": topic, "exp": exp, "sig": sig})
            self.assertEqual(self.call("POST", "/api/admin/withdraw", form)["statusCode"], 403, exp)
            q = {"a": "a-1", "n": "x", "e": exp, "s": "0" * 40}
            self.assertEqual(self.call("GET", "/api/mail/confirm", query=q)["statusCode"], 403, exp)
        self.assertIsNone(mail.links.read(self.cfg.mail, "confirm", {"a": "a-1", "n": "x", "e": DIGITS, "s": "0"}))
        self.assertEqual(self.call("GET", "/api/admin/metrics", query={"days": DIGITS}, cookies={"roe_session": self.session})["statusCode"], 403)
        self.assertEqual(self.queue.sent, [])

    def test_signatures_with_characters_outside_ascii_are_a_mismatch(self):
        exp = str(int(time.time()) + 3600)
        for sig in ("é" * 64, "ñ", "💥"):
            self.assertEqual(self.call("GET", "/api/admin/withdraw", query={"topic": "gen-chess", "exp": exp, "sig": sig})["statusCode"], 403)
            for path in ("/api/mail/unsubscribe", "/api/mail/prefs"):
                self.assertEqual(self.call("GET", path, query={"a": "a-1", "l": "all", "s": sig})["statusCode"], 403, path)
            self.assertEqual(self.call("POST", "/api/mail/unsubscribe", "List-Unsubscribe=One-Click", query={"a": "a-1", "l": "all", "s": sig})["statusCode"], 403)
            self.assertEqual(self.call("GET", "/api/interest", query={"id": sig + ".ajedrez"})["statusCode"], 200)
        # the edge's secret: a header outside ASCII sent straight to the function URL
        self.assertEqual(self.call("GET", "/auth/providers", headers={"x-origin-verify": "édge"})["statusCode"], 403)
        # the sign-in's state, with a real flow cookie (anyone gets one from /auth/google/start)
        start = self.call("GET", "/auth/google/start")
        flow = dict(c.split(";")[0].split("=", 1) for c in start["cookies"])
        r = self.call("GET", "/auth/google/callback", query={"code": "x", "state": "é"}, cookies=flow)
        self.assertEqual((r["statusCode"], r["headers"]["location"]), (302, "https://site.test/?login=error"))

    def test_push_addresses_whose_port_does_not_parse(self):
        for endpoint in ("https://fcm.googleapis.com:abc/x/0123456789", "https://fcm.googleapis.com:99999/x/0123456789",
                         "https://fcm.googleapis.com:0/x/0123456789", "https://fcm.googleapis.com:8443/x/0123456789",
                         "https://[fcm.googleapis.com/x/0123456789", "https://u:p@fcm.googleapis.com/x/0123456789"):
            self.assertFalse(push.endpoint_ok(endpoint), endpoint)
            body = json.dumps({"endpoint": endpoint, "at": "19:00", "tz": "America/Santiago", "offset": -180})
            self.assertEqual(self.call("POST", "/api/push/subscribe", body)["statusCode"], 400, endpoint)
        self.assertTrue(push.endpoint_ok("https://fcm.googleapis.com:443/fcm/send/abc123"))
        self.assertEqual(self.push.items, {})

    def test_numbers_that_are_not_finite_in_a_beacon(self):
        for v in ("1e999", "-1e999", "NaN", "Infinity", DIGITS[:4000]):
            body = '{"v": 1, "e": [["open", {"dev": %s}], ["class_done", {"wk": %s, "topic": "soccer"}]]}' % (v, v)
            self.assertEqual(self.call("POST", "/api/e", body)["statusCode"], 204, v)

    def test_base64_bodies_that_are_not_base64(self):
        mine = {"roe_session": self.session}
        for method, path, cookies in (("POST", "/api/interest", None), ("PUT", "/api/profile", mine),
                                      ("POST", "/api/admin/withdraw", None), ("POST", "/api/e", None),
                                      ("POST", "/api/push/subscribe", None)):
            self.assertLess(self.call(method, path, "%%%not base64%%%", cookies=cookies, b64=True)["statusCode"], 500, path)
        q = {"a": "a-1", "l": "all", "s": mail.links.sign(self.cfg.mail.key, "unsub", "a-1", "all")}
        self.assertLess(self.call("POST", "/api/mail/prefs", "%%%", query=q, b64=True)["statusCode"], 500)
        self.assertEqual(base64.b64encode(b"x").decode(), "eA==")   # (the b64 flag above is the only thing sent wrong)


if __name__ == "__main__":
    unittest.main()

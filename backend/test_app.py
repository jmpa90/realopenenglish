"""Runs the login flow end to end against a fake Google on loopback and an in-memory store."""
import base64
import hashlib
import json
import threading
import time
import unittest
import urllib.parse
from http.server import BaseHTTPRequestHandler, HTTPServer

import app


class FakeStore:
    def __init__(self):
        self.items = {}

    def get(self, pk):
        return dict(self.items[pk]) if pk in self.items else None

    def put(self, item, only_if_absent=False):
        if only_if_absent and item["pk"] in self.items:
            return False
        self.items[item["pk"]] = dict(item)
        return True

    def delete(self, pk):
        self.items.pop(pk, None)


class FakeGoogle(BaseHTTPRequestHandler):
    challenge = None                      # set by the test from the authorize redirect
    user = {"sub": "g-123", "given_name": "Cata", "email": "cata@example.com", "email_verified": True}

    def _json(self, status, body):
        self.send_response(status)
        self.send_header("content-type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(body).encode())

    def do_POST(self):
        f = dict(urllib.parse.parse_qsl(self.rfile.read(int(self.headers["content-length"])).decode()))
        want = base64.urlsafe_b64encode(hashlib.sha256(f.get("code_verifier", "").encode()).digest()).rstrip(b"=").decode()
        ok = (f.get("code") == "good" and want == FakeGoogle.challenge and f.get("client_secret") == "shh"
              and f.get("redirect_uri") == "https://site.test/auth/google/callback")
        self._json(200 if ok else 400, {"access_token": "at"} if ok else {"error": "invalid_grant"})

    def do_GET(self):
        ok = self.headers.get("Authorization") == "Bearer at"
        self._json(200 if ok else 401, FakeGoogle.user if ok else {})

    def log_message(self, *a):
        pass


class Flow(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = HTTPServer(("127.0.0.1", 0), FakeGoogle)
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()

    def setUp(self):
        base = f"http://127.0.0.1:{self.srv.server_port}"
        self.cfg = app.Config("https://site.test", "k" * 32, "cid", "shh", "edge",
                              auth_url=base + "/auth", token_url=base + "/token", userinfo_url=base + "/userinfo")
        self.store = FakeStore()
        FakeGoogle.user = {"sub": "g-123", "given_name": "Cata", "email": "cata@example.com", "email_verified": True}

    def call(self, method, path, query=None, cookies=None, body=None, headers=None, edge="edge"):
        h = {"X-Origin-Verify": edge}
        if method not in ("GET", "HEAD"):
            h["x-roe"] = "1"
        h.update(headers or {})
        ev = {"rawPath": path, "requestContext": {"http": {"method": method}}, "headers": h,
              "queryStringParameters": query, "cookies": [f"{k}={v}" for k, v in (cookies or {}).items()]}
        if body is not None:
            ev["body"] = body if isinstance(body, str) else json.dumps(body)
        return app.handler(ev, store=self.store, cfg=self.cfg)

    @staticmethod
    def jar(resp):
        out = {}
        for c in resp.get("cookies", []):
            kv = c.split(";")[0]
            k, _, v = kv.partition("=")
            out[k] = v
        return out

    def login(self):
        r = self.call("GET", "/auth/google/start")
        self.assertEqual(r["statusCode"], 302)
        q = dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(r["headers"]["location"]).query))
        FakeGoogle.challenge = q["code_challenge"]
        flow = self.jar(r)
        r2 = self.call("GET", "/auth/google/callback", {"code": "good", "state": q["state"]}, flow)
        return q, flow, r2

    def test_full_flow_and_profile(self):
        q, _, r = self.login()
        self.assertEqual(q["redirect_uri"], "https://site.test/auth/google/callback")
        self.assertEqual(q["code_challenge_method"], "S256")
        self.assertEqual(r["headers"]["location"], "https://site.test/")
        session = self.jar(r)
        self.assertTrue(session["roe_session"])
        self.assertEqual(session["roe_logged_in"], "1")
        sc = [c for c in r["cookies"] if c.startswith("roe_session=")][0]
        self.assertIn("HttpOnly", sc)
        self.assertIn("Secure", sc)
        self.assertIn("SameSite=Lax", sc)

        me = self.call("GET", "/api/me", cookies=session)
        self.assertEqual(me["statusCode"], 200)
        body = json.loads(me["body"])
        self.assertEqual(body["account"]["display_name"], "Cata")
        self.assertEqual(body["account"]["email"], "cata@example.com")
        self.assertIsNone(body["profile"])

        put = self.call("PUT", "/api/profile", cookies=session, body={"name": "Cata", "level": "basico", "about": "fútbol"})
        self.assertEqual(put["statusCode"], 204)
        body = json.loads(self.call("GET", "/api/me", cookies=session)["body"])
        self.assertEqual(body["profile"]["about"], "fútbol")

        # A second login with the same Google account lands on the same account and keeps the profile.
        _, _, r2 = self.login()
        body2 = json.loads(self.call("GET", "/api/me", cookies=self.jar(r2))["body"])
        self.assertEqual(body2["account"]["id"], body["account"]["id"])
        self.assertEqual(body2["profile"]["level"], "basico")

    def test_two_people_get_separate_accounts(self):
        _, _, a = self.login()
        self.call("PUT", "/api/profile", cookies=self.jar(a), body={"name": "Cata"})
        FakeGoogle.user = {"sub": "g-999", "name": "Second Tester", "email": "x@example.com", "email_verified": False}
        _, _, b = self.login()
        me = json.loads(self.call("GET", "/api/me", cookies=self.jar(b))["body"])
        self.assertEqual(me["account"]["display_name"], "Second Tester")
        self.assertIsNone(me["account"]["email"])       # unverified email is not kept
        self.assertIsNone(me["profile"])

    def test_callback_rejects_bad_state_code_and_missing_flow(self):
        r = self.call("GET", "/auth/google/start")
        q = dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(r["headers"]["location"]).query))
        FakeGoogle.challenge = q["code_challenge"]
        flow = self.jar(r)
        for query, cookies in (({"code": "good", "state": "other"}, flow), ({"code": "bad", "state": q["state"]}, flow),
                               ({"code": "good", "state": q["state"]}, {}), ({"state": q["state"]}, flow)):
            bad = self.call("GET", "/auth/google/callback", query, cookies)
            self.assertEqual(bad["headers"]["location"], "https://site.test/?login=error")
            self.assertNotIn("roe_session", self.jar(bad))
        self.assertEqual(self.store.items, {})

    def test_sessions_cannot_be_forged_or_reused_after_expiry(self):
        _, _, r = self.login()
        s = self.jar(r)["roe_session"]
        self.assertEqual(self.call("GET", "/api/me", cookies={"roe_session": s[:-2] + "xx"})["statusCode"], 401)
        other = app.sign({"sub": "someone"}, b"another-key", "web", 60)
        self.assertEqual(self.call("GET", "/api/me", cookies={"roe_session": other})["statusCode"], 401)
        flow_as_session = app.sign({"sub": "x"}, self.cfg.session_key, "flow", 60)
        self.assertEqual(self.call("GET", "/api/me", cookies={"roe_session": flow_as_session})["statusCode"], 401)
        expired = app.sign({"sub": "x"}, self.cfg.session_key, "web", -5)
        self.assertEqual(self.call("GET", "/api/me", cookies={"roe_session": expired})["statusCode"], 401)
        self.assertEqual(self.call("GET", "/api/me")["statusCode"], 401)

    def test_writes_need_the_page_header_and_valid_bodies(self):
        _, _, r = self.login()
        s = self.jar(r)
        self.assertEqual(self.call("PUT", "/api/profile", cookies=s, body={"a": 1}, headers={"x-roe": "0"})["statusCode"], 403)
        self.assertEqual(self.call("PUT", "/api/profile", cookies=s, body="not json")["statusCode"], 400)
        self.assertEqual(self.call("PUT", "/api/profile", cookies=s, body=[1, 2])["statusCode"], 400)
        self.assertEqual(self.call("PUT", "/api/profile", cookies=s, body={"a": "x" * app.PROFILE_MAX})["statusCode"], 413)
        self.assertEqual(self.call("PUT", "/api/profile", body={"a": 1})["statusCode"], 401)

    def test_requests_that_skip_the_edge_are_refused(self):
        self.assertEqual(self.call("GET", "/auth/providers", edge="wrong")["statusCode"], 403)
        self.assertEqual(json.loads(self.call("GET", "/auth/providers")["body"]), {"providers": ["google"]})

    def test_logout_and_delete(self):
        _, _, r = self.login()
        s = self.jar(r)
        out = self.call("POST", "/auth/logout", cookies=s)
        self.assertEqual(out["statusCode"], 204)
        self.assertEqual(self.jar(out)["roe_session"], "")
        self.assertEqual(self.call("POST", "/api/me/delete", cookies=s, body={"confirm": "no"})["statusCode"], 400)
        self.assertEqual(self.call("POST", "/api/me/delete", cookies=s, body={"confirm": "ELIMINAR"})["statusCode"], 204)
        self.assertEqual(self.store.items, {})
        self.assertEqual(self.call("GET", "/api/me", cookies=s)["statusCode"], 401)

    def test_login_is_off_without_google_credentials(self):
        self.cfg.client_id = ""
        self.assertEqual(json.loads(self.call("GET", "/auth/providers")["body"]), {"providers": []})
        self.assertEqual(self.call("GET", "/auth/google/start")["headers"]["location"], "https://site.test/?login=off")

    def test_unknown_route(self):
        self.assertEqual(self.call("GET", "/api/nope")["statusCode"], 404)


if __name__ == "__main__":
    unittest.main()

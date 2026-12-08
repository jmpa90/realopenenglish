"""Runs the login flow end to end against a fake Google on loopback and an in-memory store."""
import base64
import hashlib
import json
import threading
import time
import unittest
import urllib.parse
import uuid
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

    def add(self, pk, field, amount=1, ttl=None):
        item = self.items.setdefault(pk, {"pk": pk})
        item[field] = item.get(field, 0) + amount
        if ttl:
            item.setdefault("ttl", ttl)
        return item[field]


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
        # One character inside the signature, changed: all six of its bits are the signature's. The last character's
        # two low bits are padding, which decoding drops, so "xx" over the last two left about 1 session in 1,000 valid.
        i = s.rindex(".") + 21
        forged = s[:i] + ("A" if s[i] != "A" else "B") + s[i + 1:]
        self.assertEqual(self.call("GET", "/api/me", cookies={"roe_session": forged})["statusCode"], 401)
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
        _, _, r2 = self.login()   # the same learner on another phone
        other = self.jar(r2)
        out = self.call("POST", "/auth/logout", cookies=s)
        self.assertEqual(out["statusCode"], 204)
        self.assertEqual(self.jar(out)["roe_session"], "")
        # The session ends on the server too: the same token, kept by whoever had it, is refused from now on (tester
        # sec, S-12); it was still 200 on /api/me for 30 days. The other phone stays signed in.
        self.assertEqual(self.call("GET", "/api/me", cookies=s)["statusCode"], 401)
        self.assertEqual(self.call("PUT", "/api/profile", cookies=s, body={"a": 1})["statusCode"], 401)
        self.assertEqual(self.call("GET", "/api/me", cookies=other)["statusCode"], 200)
        mark = [v for k, v in self.store.items.items() if k.startswith("out#")]
        self.assertEqual(len(mark), 1)
        self.assertLessEqual(mark[0]["ttl"], time.time() + app.SESSION_TTL + 5)
        self.assertNotIn(s["roe_session"], json.dumps(self.store.items))
        self.assertEqual(self.call("POST", "/auth/logout", cookies={"roe_session": "forged.token.x"})["statusCode"], 204)
        self.assertEqual(self.call("POST", "/api/me/delete", cookies=other, body={"confirm": "no"})["statusCode"], 400)
        self.assertEqual(self.call("POST", "/api/me/delete", cookies=other, body={"confirm": "ELIMINAR"})["statusCode"], 204)
        self.assertEqual([k for k in self.store.items if not k.startswith("out#")], [])
        self.assertEqual(self.call("GET", "/api/me", cookies=other)["statusCode"], 401)

    def test_login_is_off_without_google_credentials(self):
        self.cfg.client_id = ""
        self.assertEqual(json.loads(self.call("GET", "/auth/providers")["body"]), {"providers": []})
        self.assertEqual(self.call("GET", "/auth/google/start")["headers"]["location"], "https://site.test/?login=off")

    def test_unknown_route(self):
        self.assertEqual(self.call("GET", "/api/nope")["statusCode"], 404)


if __name__ == "__main__":
    unittest.main()


class FakeQueue:
    def __init__(self):
        self.sent = []

    def enqueue(self, message):
        self.sent.append(message)


EDGE_IP = "130.176.0.1"


class ClientAddress(unittest.TestCase):
    """The per-IP limit's key: a client-sent x-forwarded-for must not choose it."""
    def ip(self, xff, source=EDGE_IP):
        ev = {"requestContext": {"http": {"sourceIp": source}}}
        return app._client_ip({"x-forwarded-for": xff} if xff is not None else {}, ev)

    def test_the_hop_cloudfront_appended_wins_over_what_the_client_sent(self):
        self.assertEqual(self.ip("6.6.6.6, 1.2.3.4"), "1.2.3.4")
        self.assertEqual(self.ip("6.6.6.6,7.7.7.7 , 1.2.3.4"), "1.2.3.4")

    def test_the_edge_appended_after_the_viewer_is_dropped(self):
        self.assertEqual(self.ip(f"6.6.6.6, 1.2.3.4, {EDGE_IP}"), "1.2.3.4")

    def test_without_the_header_the_source_is_used(self):
        self.assertEqual(self.ip(None), EDGE_IP)
        self.assertEqual(self.ip(" , "), EDGE_IP)

    def test_a_viewer_address_header_is_not_trusted(self):
        ev = {"requestContext": {"http": {"sourceIp": EDGE_IP}}}
        h = {"x-forwarded-for": "1.2.3.4", "cloudfront-viewer-address": "6.6.6.6:443"}
        self.assertEqual(app._client_ip(h, ev), "1.2.3.4")


class OriginSecret(unittest.TestCase):
    """Direct calls to the function URL (not through CloudFront) are refused, also when no secret is configured."""
    def call(self, secret, sent):
        cfg = app.Config("https://site.test", "k" * 32, "", "", secret)
        h = {} if sent is None else {"x-origin-verify": sent}
        ev = {"rawPath": "/auth/providers", "requestContext": {"http": {"method": "GET"}}, "headers": h}
        return app.handler(ev, store=FakeStore(), cfg=cfg, queue=FakeQueue())["statusCode"]

    def test_wrong_or_missing_secret_is_refused(self):
        self.assertEqual(self.call("edge", "nope"), 403)
        self.assertEqual(self.call("edge", None), 403)

    def test_an_empty_secret_fails_closed(self):
        self.assertEqual(self.call("", ""), 403)
        self.assertEqual(self.call("", None), 403)
        self.assertEqual(self.call("", "anything"), 403)

    def test_the_right_secret_passes(self):
        self.assertEqual(self.call("edge", "edge"), 200)


class Generator(unittest.TestCase):
    """The routes of the lesson generator (docs/lesson-generator.md). The worker has its own tests."""
    def setUp(self):
        self.cfg = app.Config("https://site.test", "k" * 32, "", "", "edge", generator_on=True)
        self.store, self.queue = FakeStore(), FakeQueue()

    def call(self, method, path, body=None, query=None, ip="1.2.3.4", roe=True, raw=None, xff=None, gid=True):
        # CloudFront appends the viewer's address to x-forwarded-for; the function sees the edge as its source.
        h = {"x-origin-verify": "edge", "x-forwarded-for": xff if xff is not None else ip}
        if roe:
            h["x-roe"] = "1"
        ev = {"rawPath": path, "requestContext": {"http": {"method": method, "sourceIp": EDGE_IP}}, "headers": h,
              "queryStringParameters": query}
        if body is not None:
            if gid is True and isinstance(body, dict) and "gid" not in body:   # the page always sends its guest id
                body = dict(body, gid=uuid.uuid4().hex[:24])
            ev["body"] = json.dumps(body)
        if raw is not None:
            ev["body"] = raw
        r = app.handler(ev, store=self.store, cfg=self.cfg, queue=self.queue)
        return r["statusCode"], (json.loads(r["body"]) if r["headers"].get("content-type", "").startswith("application/json") else r["body"])

    def test_off_without_a_key_stores_and_sends_nothing(self):
        self.cfg.generator_on = False
        self.assertEqual(self.call("POST", "/api/interest", {"row": "chess"}), (200, {"on": False}))
        self.assertEqual(self.call("GET", "/api/interest", query={"key": "row:chess"}), (200, {"on": False}))
        self.assertEqual((self.store.items, self.queue.sent), ({}, []))

    def test_unset_and_missing_key_mean_off(self):
        class SSM:
            def __init__(self, value): self.value = value
            def get_parameters(self, Names, WithDecryption):
                if len(Names) > 10:   # as AWS does: GetParameters takes at most 10 names
                    raise ValueError("ValidationException: at most 10 names")
                p = {"/realopenenglish/public-base-url": "https://x", "/realopenenglish/session-key": "k" * 32,
                     "/realopenenglish/owner-emails": "owner@example.com"}
                if self.value is not None:
                    p["/realopenenglish/anthropic-api-key"] = self.value
                return {"Parameters": [{"Name": n, "Value": v} for n, v in p.items() if n in Names]}
        import sys, types
        for value, on in ((None, False), ("unset", False), (" unset\n", False), ("", False), ("sk-ant-test", True)):
            fake = types.SimpleNamespace(client=lambda name, v=value: SSM(v))
            sys.modules["boto3"], app._cached = fake, (0.0, None)
            try:
                self.assertEqual(app.load_config().generator_on, on, value)
                self.assertFalse(hasattr(app.load_config(), "anthropic_api_key"))
                self.assertEqual(app.load_config().owners, {"owner@example.com"})   # the eleventh name is read too
            finally:
                del sys.modules["boto3"]
                app._cached = (0.0, None)

    def test_a_row_is_queued_once_and_deduplicated(self):
        code, body = self.call("POST", "/api/interest", {"row": "chess", "gid": "g1"})
        self.assertEqual((code, body["state"], body["key"]), (200, "queued", "row:chess"))
        code, again = self.call("POST", "/api/interest", {"row": "chess", "gid": "g2"}, ip="5.6.7.8")
        self.assertEqual(again["state"], "queued")
        self.assertEqual(self.queue.sent, [{"key": "row:chess"}])
        self.assertEqual(self.call("GET", "/api/interest", query={"id": body["id"]})[1]["state"], "queued")

    def test_words_that_went_to_a_broad_topic_are_queued_with_that_topic(self):
        """«Marketing digital» matched the office topic on the page: the request names it (near), so the screening
        call does not take the office topic for the same thing. The usual rules, dedupe and cap still hold."""
        body = self.call("POST", "/api/interest", {"text": "Marketing digital", "near": "office", "gid": "g1"})[1]
        self.assertEqual((body["state"], body["key"], body["label"]), ("queued", "marketing digital", "marketing digital"))
        self.assertEqual(self.store.items["req#marketing digital"]["near"], "office")
        again = self.call("POST", "/api/interest", {"text": "trabajo en marketing digital", "gid": "g2"}, ip="5.6.7.8")[1]
        self.assertEqual((again["state"], again["key"]), ("queued", "marketing digital"))
        self.assertEqual(self.queue.sent, [{"key": "marketing digital"}])
        for text, near in (("contabilidad", "../x"), ("yoga", 7), ("mecánica", "x" * 41)):
            self.call("POST", "/api/interest", {"text": text, "near": near})
        self.assertFalse([k for k, v in self.store.items.items() if k.startswith("req#") and k != "req#marketing digital" and "near" in v])
        self.call("POST", "/api/interest", {"row": "chess", "near": "office"})
        self.assertNotIn("near", self.store.items["req#row:chess"])
        self.assertEqual(self.call("POST", "/api/interest", {"text": "me gusta el porno", "near": "office"})[1], {"on": True, "state": "rejected"})
        self.store.items["spend#" + time.strftime("%Y-%m", time.gmtime())] = {"pk": "x", "usd": app.MONTHLY_CAP_USD - 1}
        self.assertEqual(self.call("POST", "/api/interest", {"text": "psicología", "near": "health"})[1], {"on": True, "state": "capped"})

    def test_free_text_becomes_a_short_key_and_bad_text_is_rejected(self):
        body = self.call("POST", "/api/interest", {"text": "Me gusta mucho la astronomía, y mi gata"})[1]
        self.assertEqual((body["key"], body["label"]), ("astronomia", "astronomía"))
        for text in ("quiero aprender inglés para mi trabajo", "me gusta el porno", "juego al golf los domingos con mi papá", "", 7):
            self.assertEqual(self.call("POST", "/api/interest", {"text": text})[1], {"on": True, "state": "rejected"}, text)
        self.assertEqual(self.call("POST", "/api/interest", {"row": "../x"})[1]["state"], "rejected")
        self.assertEqual(self.queue.sent, [{"key": "astronomia"}])

    def test_war_history_conspiracies_and_hobbies_near_the_block_list_are_interests(self):
        # A learner writes these, and only the generator can cover them (docs/lesson-generator.md).
        for text, key in (("guerra", "guerra"), ("Me gusta la historia de la guerra", "historia guerra"),
                          ("conspiraciones", "conspiracione"), ("armar maquetas", "armar maqueta"),
                          ("bombero", "bombero"), ("la robótica", "robotica"), ("historia de la armada", "historia armada")):
            self.assertEqual(app.interest.request_key(text=text)[0], key, text)
        for text in ("las armas", "fabricar bombas", "robar autos", "matar zombies"):
            self.assertEqual(app.interest.request_key(text=text), (None, "blocked"), text)

    def test_ready_topic_and_name_come_from_the_job(self):
        self.call("POST", "/api/interest", {"row": "chess"})
        self.store.put({"pk": "req#row:chess", "state": "running", "topic": "gen-chess", "created": 1})
        self.store.put({"pk": "gen#gen-chess", "state": "running", "name_es": "Ajedrez"})
        rid = {"id": app.request_id(self.cfg, "row:chess")}
        self.assertNotIn("topic", self.call("GET", "/api/interest", query=rid)[1])
        self.store.items["gen#gen-chess"]["state"] = "ready"
        body = self.call("GET", "/api/interest", query=rid)[1]
        self.assertEqual((body["state"], body["topic"], body["name_es"]), ("ready", "gen-chess", "Ajedrez"))

    def test_rate_limits_per_ip_and_per_guest(self):
        for i in range(app.LIMIT_PER_IP_HOUR):
            self.assertEqual(self.call("POST", "/api/interest", {"row": f"r{i}"})[0], 200)
        self.assertEqual(self.call("POST", "/api/interest", {"row": "rx"})[0], 429)
        for i in range(app.LIMIT_PER_GUEST_DAY):
            self.assertEqual(self.call("POST", "/api/interest", {"row": f"g{i}", "gid": "same"}, ip=f"9.9.9.{i}")[0], 200)
        self.assertEqual(self.call("POST", "/api/interest", {"row": "gx", "gid": "same"}, ip="8.8.8.8")[0], 429)

    def test_a_spoofed_forwarded_for_does_not_reset_the_ip_limit(self):
        for i in range(app.LIMIT_PER_IP_HOUR):
            self.assertEqual(self.call("POST", "/api/interest", {"row": f"s{i}", "gid": f"s{i}"}, xff=f"6.6.6.{i}, 1.2.3.4")[0], 200)
        self.assertEqual(self.call("POST", "/api/interest", {"row": "sx", "gid": "sx"}, xff="7.7.7.7, 1.2.3.4")[0], 429)

    def test_spend_cap_stops_new_work(self):
        import time as t
        self.store.put({"pk": "spend#" + t.strftime("%Y-%m", t.gmtime()), "usd": app.MONTHLY_CAP_USD - 1})
        self.assertEqual(self.call("POST", "/api/interest", {"row": "chess"})[1], {"on": True, "state": "capped"})
        self.assertEqual(self.queue.sent, [])

    def test_report_needs_the_page_header(self):
        self.assertEqual(self.call("POST", "/api/interest", {"row": "chess"}, roe=False)[0], 403)

    def test_withdraw_link_shows_a_button_and_the_post_queues_the_withdrawal(self):
        exp = str(int(time.time()) + 3600)
        sig = app.interest.sign(self.cfg.session_key, "withdraw", "gen-chess", exp)
        code, page = self.call("GET", "/api/admin/withdraw", query={"topic": "gen-chess", "exp": exp, "sig": sig}, roe=False)
        self.assertEqual(code, 200)
        self.assertIn('<form method="post">', page)
        self.assertEqual(self.queue.sent, [])     # opening the link changes nothing
        form = urllib.parse.urlencode({"topic": "gen-chess", "exp": exp, "sig": sig})
        self.assertEqual(self.call("POST", "/api/admin/withdraw", raw=form, roe=False)[0], 200)
        self.assertEqual(self.queue.sent, [{"action": "withdraw", "topic": "gen-chess"}])
        for bad in ({"topic": "gen-other", "exp": exp, "sig": sig}, {"topic": "gen-chess", "exp": "1", "sig": sig},
                    {"topic": "gen-chess", "exp": exp, "sig": "0" * 64}, {"topic": "formula1", "exp": exp, "sig": sig}):
            self.assertEqual(self.call("POST", "/api/admin/withdraw", raw=urllib.parse.urlencode(bad), roe=False)[0], 403)
        self.assertEqual(len(self.queue.sent), 1)


class GeneratorUnits(unittest.TestCase):
    """The next week of a generated topic (docs/lesson-generator.md, "Past session 3"): the page of a learner in week N
    asks for week N + 1; the lowest week the topic lacks up to it is queued, once."""
    setUp, call = Generator.setUp, Generator.call

    def published(self, lessons=(1, 2, 3)):
        self.store.put({"pk": "gencat", "topics": json.dumps([{"id": "gen-history", "name_es": "Historia",
                                                               "lessons": list(lessons)}])})

    def test_the_lowest_week_missing_is_queued_once(self):
        self.published()
        code, body = self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 4, "gid": "g1"})
        rid = app.request_id(self.cfg, "unit:gen-history:3")
        self.assertEqual((code, body), (200, {"on": True, "state": "queued", "key": "unit:gen-history:3", "id": rid,
                                              "topic": "gen-history", "unit": 3}))
        self.assertEqual(self.queue.sent, [{"unit": 3, "topic": "gen-history"}])
        again = self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 3, "gid": "g2"}, ip="5.6.7.8")[1]
        self.assertEqual((again["state"], again["key"]), ("queued", "unit:gen-history:3"))
        self.store.put({"pk": "gen#gen-history#u3", "state": "running", "updated": int(time.time())})
        self.assertEqual(self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 4})[1]["state"], "running")
        running = {"on": True, "state": "running", "key": "unit:gen-history:3", "id": rid, "topic": "gen-history", "unit": 3}
        self.assertEqual(self.call("GET", "/api/interest", query={"key": "unit:gen-history:3"})[1], running)
        self.assertEqual(self.call("GET", "/api/interest", query={"id": rid})[1], running)
        self.assertEqual(len(self.queue.sent), 1)

    def test_a_published_week_is_ready_and_the_next_one_is_asked(self):
        self.published((1, 2, 3, 13, 15))
        self.assertEqual(self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 3})[1],
                         {"on": True, "state": "ready", "topic": "gen-history", "unit": 3})
        self.assertEqual(self.queue.sent, [])
        self.assertEqual(self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 4})[1]["key"], "unit:gen-history:4")
        self.assertEqual(self.queue.sent, [{"unit": 4, "topic": "gen-history"}])

    def test_unknown_topics_and_bad_weeks_queue_nothing(self):
        self.published()
        for body, state in (({"topic": "gen-nothing", "unit": 3}, "unknown"), ({"topic": "soccer", "unit": 3}, "rejected"),
                            ({"topic": "gen-history", "unit": 2}, "rejected"), ({"topic": "gen-history", "unit": 13}, "rejected"),
                            ({"topic": "gen-history", "unit": "3"}, "rejected"), ({"topic": "gen-history", "unit": True}, "rejected"),
                            ({"topic": "../gen-history", "unit": 3}, "rejected")):
            self.assertEqual(self.call("POST", "/api/interest", body)[1], {"on": True, "state": state}, body)
        self.assertEqual(self.queue.sent, [])

    def test_a_failed_week_starts_again_after_an_hour_while_it_has_tries_and_budget(self):
        self.published()
        self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 3})
        old = int(time.time()) - app.RETRY_AFTER - 5
        self.store.put({"pk": "gen#gen-history#u3", "state": "failed", "updated": int(time.time()) - 60, "cost": 0.5})
        self.assertEqual(self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 3})[1]["state"], "failed")
        self.store.items["gen#gen-history#u3"]["updated"] = old
        self.assertEqual(self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 3})[1]["state"], "queued")
        self.assertEqual(len(self.queue.sent), 2)
        for spent in ({"tries": 2, "cost": 0.5}, {"tries": 1, "cost": 1.2}):   # tried twice, or too much of US$ 2 spent
            self.store.put(dict({"pk": "gen#gen-history#u3", "state": "failed", "updated": old}, **spent))
            self.assertEqual(self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 3})[1]["state"], "failed")
        self.assertEqual(len(self.queue.sent), 2)

    def test_limits_and_the_cap_hold_for_weeks_too(self):
        self.published()
        import time as t
        self.store.put({"pk": "spend#" + t.strftime("%Y-%m", t.gmtime()), "usd": app.MONTHLY_CAP_USD - 1})
        self.assertEqual(self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 3})[1],
                         {"on": True, "state": "capped", "topic": "gen-history", "unit": 3})
        for i in range(app.LIMIT_PER_IP_HOUR - 1):
            self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 3})
        self.assertEqual(self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 3})[0], 429)
        self.assertEqual(self.queue.sent, [])
        self.assertEqual(self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 3}, roe=False)[0], 403)

    def test_a_stalled_week_is_nudged_after_an_hour(self):
        self.published()
        self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 3})
        self.store.put({"pk": "gen#gen-history#u3", "state": "running", "updated": int(time.time()) - app.NUDGE_AFTER - 5})
        self.call("GET", "/api/interest", query={"key": "unit:gen-history:3"})
        self.call("GET", "/api/interest", query={"key": "unit:gen-history:3"})
        self.assertEqual(self.queue.sent, [{"unit": 3, "topic": "gen-history"}, {"job": "gen-history#u3"}])
        # a message that never reached the worker (no job after an hour) is sent again, once
        self.store.delete("gen#gen-history#u3")
        self.store.items["req#unit:gen-history:3"]["updated"] = int(time.time()) - app.NUDGE_AFTER - 5
        self.call("GET", "/api/interest", query={"key": "unit:gen-history:3"})
        self.call("GET", "/api/interest", query={"key": "unit:gen-history:3"})
        self.assertEqual(self.queue.sent[2:], [{"unit": 3, "topic": "gen-history"}])


class GeneratorReserve(unittest.TestCase):
    """New topics stop at their share of the month; the next weeks of the topics learners already have keep the whole cap,
    minus the start margin (the coordinator's decision of 8 Dec 2026, tester sec S-2: a stranger's new topics could spend
    the month in two days, and a learner's next week would wait)."""
    setUp, call = Generator.setUp, Generator.call
    published = GeneratorUnits.published

    def spend(self, usd):
        self.store.put({"pk": "spend#" + time.strftime("%Y-%m", time.gmtime()), "usd": usd})

    def test_past_the_new_topics_share_a_new_topic_waits_and_a_week_starts(self):
        self.published()
        self.spend(app.MONTHLY_CAP_USD - app.NEW_TOPIC_RESERVE_USD + 0.5)
        self.assertEqual(self.call("POST", "/api/interest", {"row": "chess"})[1], {"on": True, "state": "capped"})
        self.assertEqual(self.call("POST", "/api/interest", {"text": "astronomía"}, ip="5.6.7.8")[1], {"on": True, "state": "capped"})
        self.assertEqual([k for k in self.store.items if k.startswith("req#")], [])
        self.assertEqual(self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 3}, ip="9.9.9.9")[1]["state"], "queued")
        self.assertEqual(self.queue.sent, [{"unit": 3, "topic": "gen-history"}])
        # under the share a new topic starts; within the start margin of the cap a week waits too
        self.spend(app.MONTHLY_CAP_USD - app.NEW_TOPIC_RESERVE_USD - 0.5)
        self.assertEqual(self.call("POST", "/api/interest", {"row": "chess"}, ip="1.1.1.1")[1]["state"], "queued")
        self.store.delete("req#unit:gen-history:3")
        self.spend(app.MONTHLY_CAP_USD - app.START_MARGIN_USD + 0.5)
        self.assertEqual(self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 3}, ip="2.2.2.2")[1]["state"], "capped")

    def test_a_request_that_waited_starts_again_once_the_month_has_room(self):
        self.spend(app.MONTHLY_CAP_USD - app.NEW_TOPIC_RESERVE_USD + 0.5)
        # held by the worker: queued just before the month got there, and a topic screened then that waited before its
        # first call. Until the month has room again each stays as it was, and says so.
        self.store.put({"pk": "req#row:chess", "state": "capped", "created": 1, "updated": 1})
        self.store.put({"pk": "req#row:pottery", "state": "running", "topic": "gen-pottery", "created": 1, "updated": 1})
        self.store.put({"pk": "gen#gen-pottery", "state": "capped", "updated": 1, "cost": 0.0})
        for row, ip in (("chess", "1.1.1.1"), ("pottery", "2.2.2.2")):
            self.assertEqual(self.call("POST", "/api/interest", {"row": row}, ip=ip)[1]["state"], "capped")
        self.assertEqual((self.queue.sent, self.store.items["req#row:chess"]["state"]), ([], "capped"))
        self.spend(1.0)   # a new month
        for row, ip in (("chess", "3.3.3.3"), ("pottery", "4.4.4.4")):
            self.assertEqual(self.call("POST", "/api/interest", {"row": row}, ip=ip)[1]["state"], "queued")
            self.assertEqual(self.store.items["req#row:" + row]["retries"], 1)
        self.assertEqual(self.queue.sent, [{"key": "row:chess"}, {"key": "row:pottery"}])


class GeneratorNudge(unittest.TestCase):
    setUp, call = Generator.setUp, Generator.call

    def test_stalled_work_is_queued_again_after_an_hour(self):
        rid = {"id": self.call("POST", "/api/interest", {"row": "chess"})[1]["id"]}
        self.store.items["req#row:chess"]["updated"] = int(time.time()) - app.NUDGE_AFTER - 5
        self.call("GET", "/api/interest", query=rid)
        self.call("GET", "/api/interest", query=rid)
        self.assertEqual(self.queue.sent, [{"key": "row:chess"}, {"key": "row:chess"}])   # the report, then one nudge
        self.store.items["req#row:chess"].update(state="running", topic="gen-chess")
        self.store.put({"pk": "gen#gen-chess", "state": "running", "updated": int(time.time()) - app.NUDGE_AFTER - 5})
        self.call("GET", "/api/interest", query=rid)
        self.call("GET", "/api/interest", query=rid)
        self.assertEqual(self.queue.sent[-1], {"job": "gen-chess"})
        self.assertEqual(len(self.queue.sent), 3)

    def test_a_failed_request_can_be_reported_again_after_an_hour(self):
        self.call("POST", "/api/interest", {"row": "chess"})
        self.store.items["req#row:chess"].update(state="failed", updated=int(time.time()) - 60)
        self.assertEqual(self.call("POST", "/api/interest", {"row": "chess"})[1]["state"], "failed")   # too soon
        self.store.items["req#row:chess"]["updated"] = int(time.time()) - app.RETRY_AFTER - 5
        self.assertEqual(self.call("POST", "/api/interest", {"row": "chess"})[1]["state"], "queued")
        self.assertEqual(self.queue.sent, [{"key": "row:chess"}, {"key": "row:chess"}])
        self.assertEqual(self.store.items["req#row:chess"]["retries"], 1)
        # a topic that failed: the request linked to it starts again too
        self.store.items["req#row:chess"].update(state="running", topic="gen-chess")
        self.store.put({"pk": "gen#gen-chess", "state": "failed", "updated": int(time.time()) - app.RETRY_AFTER - 5})
        r = self.call("POST", "/api/interest", {"row": "chess"})[1]
        self.assertEqual((r["state"], "topic" in self.store.items["req#row:chess"]), ("queued", False))
        self.assertEqual(len(self.queue.sent), 3)
        # declined stays declined
        self.store.items["req#row:chess"].update(state="declined", updated=0)
        self.assertEqual(self.call("POST", "/api/interest", {"row": "chess"})[1]["state"], "declined")

    def test_a_topic_the_owner_listed_is_written_again_under_the_current_rules(self):
        self.store.put({"pk": "req#row:beekeeping", "state": "running", "topic": "gen-beekeeping", "updated": 1})
        self.store.put({"pk": "gen#gen-beekeeping", "topic": "gen-beekeeping", "state": "ready", "updated": int(time.time())})
        r = self.call("POST", "/api/interest", {"row": "beekeeping"})[1]
        self.assertEqual(r["state"], "queued")
        self.assertEqual(self.queue.sent, [{"key": "row:beekeeping"}])
        self.assertEqual(self.store.items["req#row:beekeeping"]["regen"], "gen-beekeeping")
        # written under the current rules: ready, nothing queued
        self.store.items["req#row:beekeeping"].update(state="running", topic="gen-beekeeping")
        self.store.items["req#row:beekeeping"].pop("regen")
        self.store.items["gen#gen-beekeeping"]["version"] = app.interest.GEN_VERSION
        self.assertEqual(self.call("POST", "/api/interest", {"row": "beekeeping"})[1]["state"], "ready")
        # a topic that is not listed is never written again
        self.store.put({"pk": "req#row:chess", "state": "running", "topic": "gen-chess", "updated": 1})
        self.store.put({"pk": "gen#gen-chess", "topic": "gen-chess", "state": "ready", "updated": 1})
        self.assertEqual(self.call("POST", "/api/interest", {"row": "chess"})[1]["state"], "ready")
        self.assertEqual(len(self.queue.sent), 1)


class GeneratorAbuse(unittest.TestCase):
    """What a stranger can make the paid generator do (tester sec, S-2 and S-9)."""
    setUp, call = Generator.setUp, Generator.call

    def published(self, *topics):
        self.store.put({"pk": "gencat", "topics": json.dumps([{"id": t, "name_es": t, "lessons": [1, 2, 3]} for t in topics])})

    def test_requests_without_a_guest_id_share_one_guest_limit(self):
        """The page always sends its guest id; leaving it out (or sending something that is not one) no longer skips
        the per-guest limit: all of them are one guest."""
        for i, gid in enumerate((None, "", 7, "  ")):
            body = {"row": f"n{i}"} if gid is None else {"row": f"n{i}", "gid": gid}
            self.assertEqual(self.call("POST", "/api/interest", body, ip=f"9.9.8.{i}", gid=False)[0], 200, gid)
        self.assertEqual(self.call("POST", "/api/interest", {"row": "nx"}, ip="9.9.8.9", gid=False), (429, {"on": True, "state": "busy"}))
        self.published("gen-history")
        self.assertEqual(self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 12}, ip="9.9.8.10", gid=False)[0], 429)
        self.assertEqual(len(self.queue.sent), 4)

    def test_a_topic_goes_one_week_further_a_day(self):
        """{"topic", "unit": 12} from anyone queued the next missing week again and again, to week 12, with no limit
        but the month's cap. Now one new week of a topic a day, the lowest it lacks, which is what a learner needs."""
        self.published("gen-history")
        body = self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 12}, ip="7.0.0.1")[1]
        self.assertEqual((body["state"], body["unit"]), ("queued", 3))
        cat = json.loads(self.store.items["gencat"]["topics"])
        cat[0]["lessons"] += [13, 15]   # week 3 published
        self.store.items["gencat"]["topics"] = json.dumps(cat)
        busy = self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 12}, ip="7.0.0.2")
        self.assertEqual(busy, (200, {"on": True, "state": "busy", "topic": "gen-history", "unit": 4}))
        self.assertEqual(self.queue.sent, [{"unit": 3, "topic": "gen-history"}])
        # the next day the topic goes one week further
        day = time.strftime("%Y%m%d", time.gmtime())
        self.store.items[f"rl#weeks#gen-history#{day}"]["n"] = 0
        self.assertEqual(self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 12}, ip="7.0.0.3")[1]["state"], "queued")
        self.assertEqual(self.queue.sent[-1], {"unit": 4, "topic": "gen-history"})

    def test_weeks_of_every_topic_together_have_a_day_limit(self):
        topics = [f"gen-t{i}" for i in range(app.LIMIT_WEEKS_PER_DAY + 2)]
        self.published(*topics)
        states = [self.call("POST", "/api/interest", {"topic": t, "unit": 3}, ip=f"7.1.0.{i}")[1]["state"] for i, t in enumerate(topics)]
        self.assertEqual(states, ["queued"] * app.LIMIT_WEEKS_PER_DAY + ["busy", "busy"])
        self.assertEqual(len(self.queue.sent), app.LIMIT_WEEKS_PER_DAY)

    def test_a_learner_asking_again_for_the_week_being_written_is_not_refused(self):
        """The week a learner needs is the one being written: asking about it again joins it, whatever the day's limits."""
        self.published("gen-history")
        self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 4}, ip="7.2.0.1")
        for i in range(3):
            self.assertEqual(self.call("POST", "/api/interest", {"topic": "gen-history", "unit": 4}, ip=f"7.2.1.{i}")[1]["state"], "queued")
        self.assertEqual(len(self.queue.sent), 1)

    def test_rate_limit_keys_are_keyed_hashes_of_the_address(self):
        """sha256(ip)[:20] is undone for any IPv4 address in minutes; the key is now an HMAC with the session key."""
        import hashlib
        import hmac
        self.call("POST", "/api/interest", {"row": "chess"}, ip="203.0.113.9")
        keys = [k for k in self.store.items if k.startswith("rl#ip#")]
        self.assertEqual(len(keys), 1)
        plain = hashlib.sha256(b"203.0.113.9").hexdigest()[:20]
        keyed = hmac.new(self.cfg.session_key, b"limit|203.0.113.9", hashlib.sha256).hexdigest()[:20]
        self.assertNotIn(plain, keys[0])
        self.assertEqual(keys[0].split("#")[2], keyed)
        self.assertFalse([k for k in self.store.items if "203.0.113.9" in k or plain in k])


class InterestIds(unittest.TestCase):
    """GET /api/interest by an id only its report hands out (tester sec, S-10): on a two-learner site, guessing words
    told an outsider what someone had typed and whether it was refused."""
    setUp, call = Generator.setUp, Generator.call

    def test_the_state_of_words_needs_the_id_their_report_gave(self):
        body = self.call("POST", "/api/interest", {"text": "ajedrez"})[1]
        self.assertEqual((body["state"], body["key"], body["id"]), ("queued", "ajedrez", app.request_id(self.cfg, "ajedrez")))
        self.store.items["req#ajedrez"].update(state="declined")
        # guessing the words tells nothing, and touches nothing
        for q in ({"key": "ajedrez"}, {"key": "row:chess"}, {"key": "nadie escribio esto"}):
            self.assertEqual(self.call("GET", "/api/interest", query=q), (200, {"on": True, "state": "running"}), q)
        self.assertEqual(self.call("GET", "/api/interest", query={"id": body["id"]})[1],
                         {"on": True, "state": "declined", "key": "ajedrez", "id": body["id"], "label": "ajedrez"})
        sig = body["id"].split(".")[0]
        for forged in ("0" * 32 + ".ajedrez", sig + ".damas", sig, "." + "ajedrez", "é" * 32 + ".ajedrez", sig[:31] + ".ajedrez"):
            self.assertEqual(self.call("GET", "/api/interest", query={"id": forged}), (200, {"on": True, "state": "unknown"}), forged)
        self.assertEqual(self.queue.sent, [{"key": "ajedrez"}])

    def test_the_id_depends_on_the_session_key(self):
        other = app.Config("https://site.test", "z" * 32, "", "", "edge", generator_on=True)
        self.assertNotEqual(app.request_id(self.cfg, "ajedrez"), app.request_id(other, "ajedrez"))
        self.assertTrue(app.request_id(self.cfg, "ajedrez").endswith(".ajedrez"))

    def test_a_page_from_before_ids_reports_again_and_gets_its_id(self):
        """What js/app/generated.js (genCheck) does for a request it reported before ids: the same words, so the same
        request, its state and its id, and nothing new queued."""
        first = self.call("POST", "/api/interest", {"row": "chess"})[1]
        self.store.items["req#row:chess"].update(state="running", topic="gen-chess")
        self.store.put({"pk": "gen#gen-chess", "state": "ready", "name_es": "Ajedrez", "updated": int(time.time())})
        again = self.call("POST", "/api/interest", {"row": "chess"}, ip="5.6.7.8")[1]
        self.assertEqual((again["state"], again["topic"], again["id"]), ("ready", "gen-chess", first["id"]))
        self.assertEqual(self.queue.sent, [{"key": "row:chess"}])


class ProfileWrites(unittest.TestCase):
    """PUT /api/profile is limited per account (tester sec, S-7): a 32 KiB write costs 32 write units, and one account
    could make about 31 a second (US$ 2 an hour)."""
    def setUp(self):
        self.cfg = app.Config("https://site.test", "k" * 32, "", "", "edge")
        self.store = FakeStore()
        for a in ("a-1", "a-2"):
            self.store.put({"pk": f"acct#{a}", "google_sub": a, "name": "N", "email": None})

    def put(self, account, body):
        tok = app.sign({"sub": account}, self.cfg.session_key, "web", 3600)
        ev = {"rawPath": "/api/profile", "requestContext": {"http": {"method": "PUT"}}, "body": json.dumps(body),
              "headers": {"x-origin-verify": "edge", "x-roe": "1"}, "cookies": [f"roe_session={tok}"]}
        return app.handler(ev, store=self.store, cfg=self.cfg)["statusCode"]

    def test_a_minute_and_a_day_of_writes_per_account(self):
        for i in range(app.PROFILE_PER_MINUTE):
            self.assertEqual(self.put("a-1", {"n": i}), 204)
        self.assertEqual(self.put("a-1", {"n": "too many"}), 429)
        self.assertEqual(json.loads(self.store.get("acct#a-1")["profile"]), {"n": app.PROFILE_PER_MINUTE - 1})
        self.assertEqual(self.put("a-2", {"n": 1}), 204)   # another account is not held back
        # the next minute writes again, until the day's limit
        mine = app._hash(self.cfg, "acct|a-1")
        self.assertFalse([k for k in self.store.items if "a-1" in k and not k.startswith("acct#")], "keyed, never by the id")
        for k in [k for k in self.store.items if k.startswith(f"rl#prof#{mine}#") and len(k.rsplit("#", 1)[1]) == 12]:
            del self.store.items[k]
        self.assertEqual(self.put("a-1", {"n": "next minute"}), 204)
        day = [k for k in self.store.items if k.startswith(f"rl#prof#{mine}#") and len(k.rsplit("#", 1)[1]) == 8][0]
        self.store.items[day]["n"] = app.PROFILE_PER_DAY
        self.assertEqual(self.put("a-1", {"n": "past the day"}), 429)
        self.assertEqual(json.loads(self.store.get("acct#a-1")["profile"]), {"n": "next minute"})
        self.assertLess(self.store.items[day]["ttl"], time.time() + app.COUNTER_TTL + 5)

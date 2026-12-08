"""The daily reminder (backend/push.py): the ES256 signature against OpenSSL, the VAPID header, the routes through
app.handler, the quarter-hour slots with daylight saving, and a scheduled run against a fake push service."""
import base64
import datetime as dt
import json
import os
import shutil
import subprocess
import tempfile
import unittest

import app
import push
from test_app import FakeStore

UTC = dt.timezone.utc
# A key made for these tests only (never used anywhere else): the scalar 1..N-1 as 32 bytes, base64url.
TEST_D = 0x1f2e3d4c5b6a79881f2e3d4c5b6a79881f2e3d4c5b6a79881f2e3d4c5b6a7988
TEST_KEY = push.b64u(TEST_D.to_bytes(32, "big"))
FCM = "https://fcm.googleapis.com/fcm/send/abc123:APA91bTEST"
APPLE = "https://web.push.apple.com/QGuQyavXutnMH9TEST"


class FakePushStore:
    def __init__(self):
        self.items = {}

    def get(self, pk, sk):
        got = self.items.get((pk, sk))
        return dict(got) if got else None

    def put(self, item):
        self.items[(item["pk"], item["sk"])] = dict(item)

    def delete(self, pk, sk):
        self.items.pop((pk, sk), None)

    def query(self, pk):
        return [dict(v) for (p, _), v in sorted(self.items.items()) if p == pk]

    def slots(self):
        return sorted(p for (p, _) in self.items if p.startswith("slot#"))


def zoneinfo_ok():
    try:
        from zoneinfo import ZoneInfo
        ZoneInfo("America/Santiago")
        return True
    except Exception:
        return False


def der(sig):
    """r || s as the DER sequence OpenSSL reads."""
    def integer(b):
        b = b.lstrip(b"\x00") or b"\x00"
        if b[0] & 0x80:
            b = b"\x00" + b
        return b"\x02" + bytes([len(b)]) + b
    body = integer(sig[:32]) + integer(sig[32:])
    return b"\x30" + bytes([len(body)]) + body


class Signature(unittest.TestCase):
    def test_sign_and_verify(self):
        pub = push.public_key(TEST_D)
        self.assertEqual(len(pub), 65)
        self.assertTrue(push._on_curve((int.from_bytes(pub[1:33], "big"), int.from_bytes(pub[33:], "big"))))
        sig = push.sign(b"hello", TEST_D)
        self.assertTrue(push.verify(b"hello", sig, pub))
        self.assertFalse(push.verify(b"hellO", sig, pub))
        self.assertFalse(push.verify(b"hello", sig[:32] + bytes(32), pub))

    def test_private_key_form(self):
        self.assertEqual(push.private_key(TEST_KEY), TEST_D)
        self.assertIsNone(push.private_key(""))
        self.assertIsNone(push.private_key("unset"))
        self.assertIsNone(push.private_key(push.b64u(bytes(32))))
        self.assertIsNone(push.private_key(push.b64u(push.N.to_bytes(32, "big"))))

    @unittest.skipUnless(shutil.which("openssl"), "openssl is not installed")
    def test_against_openssl(self):
        """OpenSSL makes a key; ours derives the same public key from it, and OpenSSL accepts our signature."""
        with tempfile.TemporaryDirectory() as tmp:
            pem = os.path.join(tmp, "k.pem")
            subprocess.run(["openssl", "ecparam", "-name", "prime256v1", "-genkey", "-noout", "-out", pem], check=True)
            text = subprocess.run(["openssl", "ec", "-in", pem, "-text", "-noout"], check=True, capture_output=True,
                                  text=True).stdout
            hexes = {}
            cur = None
            for line in text.splitlines():
                if line.startswith("priv:"):
                    cur = "priv"; hexes[cur] = ""
                elif line.startswith("pub:"):
                    cur = "pub"; hexes[cur] = ""
                elif line.startswith(" ") and cur:
                    hexes[cur] += line.strip().replace(":", "")
                else:
                    cur = None
            d = int(hexes["priv"], 16)
            self.assertEqual(push.public_key(d).hex(), hexes["pub"])
            pubpem = os.path.join(tmp, "p.pem")
            subprocess.run(["openssl", "ec", "-in", pem, "-pubout", "-out", pubpem], check=True, capture_output=True)
            for i in range(3):
                msg = os.path.join(tmp, f"m{i}")
                with open(msg, "wb") as f:
                    f.write(b"vapid token %d" % i)
                sigf = msg + ".sig"
                with open(sigf, "wb") as f:
                    f.write(der(push.sign(b"vapid token %d" % i, d)))
                ok = subprocess.run(["openssl", "dgst", "-sha256", "-verify", pubpem, "-signature", sigf, msg],
                                    capture_output=True, text=True)
                self.assertIn("Verified OK", ok.stdout, ok.stderr)

    def test_vapid_header(self):
        h = push.vapid_auth(FCM, TEST_D, "https://site.test", now=1_700_000_000)
        self.assertTrue(h.startswith("vapid t="))
        token, k = h[len("vapid t="):].split(", k=")
        self.assertEqual(push.unb64u(k), push.public_key(TEST_D))
        head, payload, sig = token.split(".")
        self.assertEqual(json.loads(push.unb64u(head)), {"typ": "JWT", "alg": "ES256"})
        claims = json.loads(push.unb64u(payload))
        self.assertEqual(claims, {"aud": "https://fcm.googleapis.com", "exp": 1_700_003_600, "sub": "https://site.test"})
        self.assertTrue(push.verify(f"{head}.{payload}".encode(), push.unb64u(sig), push.public_key(TEST_D)))


class Slots(unittest.TestCase):
    def test_endpoint_allow_list(self):
        for ok in (FCM, APPLE, "https://updates.push.services.mozilla.com/wpush/v2/gAAAA",
                   "https://wns2-par02p.notify.windows.com/w/?token=BQYAAA", "https://fcm.googleapis.com:443/fcm/send/x12345"):
            self.assertTrue(push.endpoint_ok(ok), ok)
        for bad in ("http://fcm.googleapis.com/fcm/send/x1234567890", "https://evil.example/fcm.googleapis.com/x",
                    "https://fcm.googleapis.com.evil.example/x1234567890", "https://169.254.169.254/latest/meta",
                    "https://fcm.googleapis.com:8443/fcm/send/x12345", "https://u:p@fcm.googleapis.com/x123456789",
                    "https://fcm.googleapis.com:0/fcm/send/x12345", "https://fcm.googleapis.com:80/fcm/send/x12345",
                    "https://fcm.googleapis.com:x/fcm/send/x12345", "https://u@fcm.googleapis.com/fcm/send/x12345",
                    None, 42, "https://fcm.googleapis.com/" + "x" * 1100):
            self.assertFalse(push.endpoint_ok(bad), bad)

    def test_offset_without_zone(self):
        # 19:10 at UTC-3 is 22:00 UTC (rounded down to the quarter hour: 19:00 local).
        self.assertEqual(push.slot_for("19:10", "", -180, dt.date(2026, 12, 5)), "2200")
        self.assertEqual(push.slot_for("23:50", "", 330, dt.date(2026, 12, 5)), "1815")   # India, +5:30
        self.assertEqual(push.slot_of(dt.datetime(2026, 12, 5, 22, 14, tzinfo=UTC)), "2200")

    @unittest.skipUnless(zoneinfo_ok(), "no time zone data on this machine")
    def test_daylight_saving(self):
        # Santiago: UTC-3 in December (summer time), UTC-4 in June.
        self.assertEqual(push.slot_for("19:00", "America/Santiago", -180, dt.date(2026, 12, 5)), "2200")
        self.assertEqual(push.slot_for("19:00", "America/Santiago", -180, dt.date(2026, 6, 5)), "2300")
        self.assertEqual(push.slot_for("08:00", "Not/AZone", -300, dt.date(2026, 6, 5)), "1300")   # unknown: the offset


class Routes(unittest.TestCase):
    def setUp(self):
        self.store, self.ps = FakeStore(), FakePushStore()
        self.cfg = app.Config("https://site.test", "k" * 40, origin_secret="edge", vapid_key=TEST_KEY)

    def call(self, method, path, body=None, cfg=None, ps="same", ip="1.2.3.4"):
        ev = {"rawPath": path, "requestContext": {"http": {"method": method}},
              "headers": {"x-origin-verify": "edge", "x-roe": "1", "x-forwarded-for": ip},
              "body": json.dumps(body) if body is not None else None}
        r = app.handler(ev, store=self.store, cfg=cfg or self.cfg, push_store=self.ps if ps == "same" else ps)
        return r["statusCode"], json.loads(r["body"]) if r.get("body") else None

    def test_off_until_set_up(self):
        off = app.Config("https://site.test", "k" * 40, origin_secret="edge")
        self.assertEqual(self.call("GET", "/api/push/key", cfg=off), (200, {"on": False}))
        self.assertEqual(self.call("POST", "/api/push/subscribe", {"endpoint": FCM, "at": "19:00"}, cfg=off),
                         (200, {"on": False}))
        self.assertEqual(self.call("GET", "/api/push/key", ps=None), (200, {"on": False}))   # no table yet
        bad = app.Config("https://site.test", "k" * 40, origin_secret="edge", vapid_key="unset")
        self.assertEqual(self.call("GET", "/api/push/key", cfg=bad), (200, {"on": False}))

    def test_key(self):
        code, body = self.call("GET", "/api/push/key")
        self.assertEqual(code, 200)
        self.assertTrue(body["on"])
        self.assertEqual(push.unb64u(body["key"]), push.public_key(TEST_D))
        self.assertNotIn(TEST_KEY, json.dumps(body))

    def test_subscribe_move_and_unsubscribe(self):
        self.assertEqual(self.call("POST", "/api/push/subscribe", {"endpoint": FCM, "at": "19:00", "tz": "", "offset": -180})[0], 204)
        self.assertEqual(self.ps.slots(), ["slot#2200"])
        item = self.ps.query("slot#2200")[0]
        self.assertEqual((item["endpoint"], item["at"], item["offset"]), (FCM, "19:00", -180))
        # The same phone, another time: moved, never twice.
        self.assertEqual(self.call("POST", "/api/push/subscribe", {"endpoint": FCM, "at": "08:30", "tz": "", "offset": -180})[0], 204)
        self.assertEqual(self.ps.slots(), ["slot#1130"])
        self.assertEqual(self.call("POST", "/api/push/unsubscribe", {"endpoint": FCM})[0], 204)
        self.assertEqual(self.ps.items, {})
        self.assertEqual(self.call("POST", "/api/push/unsubscribe", {"endpoint": FCM})[0], 204)   # twice is fine

    def test_refusals(self):
        for body in ({"endpoint": "https://evil.example/x1234567890123", "at": "19:00"}, {"at": "19:00"}, [],
                     {"endpoint": FCM, "at": "25:00"}, {"endpoint": FCM, "at": "7pm"},
                     {"endpoint": FCM, "at": "19:00", "offset": 5000}, {"endpoint": FCM, "at": "19:00", "offset": "x"},
                     {"endpoint": FCM, "at": "19:00", "tz": "../../etc"}):
            self.assertEqual(self.call("POST", "/api/push/subscribe", body)[0], 400, body)
        self.assertEqual(self.ps.items, {})
        ev = {"rawPath": "/api/push/subscribe", "requestContext": {"http": {"method": "POST"}},
              "headers": {"x-origin-verify": "edge"}, "body": json.dumps({"endpoint": FCM, "at": "19:00"})}
        self.assertEqual(app.handler(ev, store=self.store, cfg=self.cfg, push_store=self.ps)["statusCode"], 403)   # no x-roe

    def test_rate_limit(self):
        codes = [self.call("POST", "/api/push/subscribe", {"endpoint": FCM, "at": "19:00"}, ip="9.9.9.9")[0]
                 for _ in range(push.LIMIT_PER_IP_HOUR + 1)]
        self.assertEqual(codes[-1], 429)
        self.assertEqual(set(codes[:-1]), {204})

    def test_schedule_only_by_direct_invocation(self):
        sent = []
        ev = {"task": "reminders", "time": "2026-12-05T22:00:00Z"}
        self.call("POST", "/api/push/subscribe", {"endpoint": FCM, "at": "19:00", "offset": -180})
        orig = push._post
        push._post = lambda url, headers: sent.append(url) or 201
        try:
            # Through the function URL (with a requestContext) the same body is an ordinary, unknown request.
            through_url = dict(ev, rawPath="/", requestContext={"http": {"method": "POST"}}, headers={"x-origin-verify": "edge"})
            self.assertEqual(app.handler(through_url, store=self.store, cfg=self.cfg, push_store=self.ps)["statusCode"], 403)
            self.assertEqual(sent, [])
            out = app.handler(ev, store=self.store, cfg=self.cfg, push_store=self.ps)
        finally:
            push._post = orig
        self.assertEqual(out["sent"], 1)
        self.assertEqual(sent, [FCM])


class Run(unittest.TestCase):
    def setUp(self):
        self.ps = FakePushStore()
        self.cfg = app.Config("https://site.test", "k" * 40, vapid_key=TEST_KEY)
        self.now = dt.datetime(2026, 12, 5, 22, 0, tzinfo=UTC)

    def test_sends_cleans_and_signs(self):
        push.save(self.ps, FCM, "19:00", "", -180, self.now)
        push.save(self.ps, APPLE, "19:05", "", -180, self.now)
        gone = "https://fcm.googleapis.com/fcm/send/gone1234567890"
        push.save(self.ps, gone, "19:00", "", -180, self.now)
        push.save(self.ps, "https://fcm.googleapis.com/fcm/send/other12345678", "07:00", "", -180, self.now)
        seen = []

        def post(url, headers):
            seen.append((url, headers))
            return 410 if url == gone else 201
        out = push.run(self.ps, self.cfg, self.now + dt.timedelta(minutes=3), post)
        self.assertEqual({k: out[k] for k in ("sent", "gone", "failed", "slot")}, {"sent": 2, "gone": 1, "failed": 0, "slot": "2200"})
        self.assertEqual(sorted(u for u, _ in seen), sorted([FCM, APPLE, gone]))
        self.assertIsNone(self.ps.get("sub#" + push.sub_id(gone), "-"))
        self.assertEqual(len(self.ps.query("slot#2200")), 2)
        for url, h in seen:
            self.assertEqual((h["TTL"], h["Content-Length"]), (str(push.TTL), "0"))
            token = h["Authorization"].split("t=")[1].split(",")[0]
            aud = json.loads(push.unb64u(token.split(".")[1]))["aud"]
            self.assertEqual(aud, "https://" + url.split("/")[2])

    def test_failures_are_kept(self):
        push.save(self.ps, FCM, "19:00", "", -180, self.now)
        out = push.run(self.ps, self.cfg, self.now, lambda u, h: 0)
        self.assertEqual((out["sent"], out["failed"]), (0, 1))
        self.assertEqual(len(self.ps.query("slot#2200")), 1)

    @unittest.skipUnless(zoneinfo_ok(), "no time zone data on this machine")
    def test_moves_with_daylight_saving(self):
        # Chile leaves summer time on the first Sunday of April 2027: Saturday 3 April at 19:00 is 22:00 UTC,
        # Sunday at 19:00 is 23:00 UTC.
        sat = dt.datetime(2027, 4, 3, 22, 0, tzinfo=UTC)
        self.assertEqual(push.save(self.ps, FCM, "19:00", "America/Santiago", -180, sat), "2200")
        out = push.run(self.ps, self.cfg, sat, lambda u, h: 201)
        self.assertEqual(out["moved"], 1)
        self.assertEqual(self.ps.slots(), ["slot#2300"])
        self.assertEqual(self.ps.get("sub#" + push.sub_id(FCM), "-")["slot"], "2300")

    def test_subscriptions_that_keep_failing_are_dropped_whatever_the_answer(self):
        """Only 404 and 410 were deleted: a host that does not exist (0), a push service that refuses (403, 429, 500)
        stayed forever and was posted every day (tester sec, S-8)."""
        ends = {code: f"https://fcm.googleapis.com/fcm/send/fail{code:03d}x1234" for code in (0, 403, 429, 500)}
        for url in list(ends.values()) + [FCM]:
            push.save(self.ps, url, "19:00", "", -180, self.now)
        answer = {u: c for c, u in ends.items()}
        for n in range(1, push.FAILS_MAX + 1):
            out = push.run(self.ps, self.cfg, self.now, lambda u, h: answer.get(u, 201))
            kept = sorted(x["endpoint"] for x in self.ps.query("slot#2200"))
            if n < push.FAILS_MAX:
                self.assertEqual((out["sent"], out["failed"], len(kept)), (1, 4, 5), n)
                self.assertEqual({x["fails"] for x in self.ps.query("slot#2200") if x["endpoint"] != FCM}, {n})
            else:
                self.assertEqual((out["sent"], out["dropped"], kept), (1, 4, [FCM]))
        self.assertEqual(sorted(k for k in self.ps.items if k[0].startswith("sub#")), [("sub#" + push.sub_id(FCM), "-")])
        # one success in between starts the count again
        push.save(self.ps, APPLE, "19:00", "", -180, self.now)
        for code in (0, 0, 201, 0, 0):
            push.run(self.ps, self.cfg, self.now, lambda u, h, c=code: c if u == APPLE else 201)
        self.assertEqual(self.ps.get("slot#2200", push.sub_id(APPLE))["fails"], 2)

    def test_working_reminders_go_first_and_no_post_starts_late(self):
        """A slot of addresses that never answer (6 s each, 8 at a time) ran past the function's 15 s and could drop
        real reminders: the ones that worked go first and no post starts past RUN_BUDGET."""
        for i in range(push.SLOT_MAX - 1):
            url = f"https://fcm.googleapis.com/fcm/send/slow{i:03d}x12345"
            push.save(self.ps, url, "19:00", "", -180, self.now)
            self.ps.items[("slot#2200", push.sub_id(url))]["fails"] = 1   # failed last time
        push.save(self.ps, FCM, "19:00", "", -180, self.now)
        clock, seen = [0.0], []

        def post(url, headers):
            seen.append(url)
            if url != FCM:
                clock[0] += push.POST_TIMEOUT   # never answers: the whole timeout
                return 0
            return 201
        workers, push.WORKERS = push.WORKERS, 1
        try:
            out = push.run(self.ps, self.cfg, self.now, post, clock=lambda: clock[0])
        finally:
            push.WORKERS = workers
        self.assertEqual(seen[0], FCM)
        self.assertEqual(out["sent"], 1)
        self.assertLessEqual(len(seen) - 1, push.RUN_BUDGET // push.POST_TIMEOUT + 1)
        self.assertEqual(out["failed"] + out["later"], push.SLOT_MAX - 1)
        self.assertEqual(len(self.ps.query("slot#2200")), push.SLOT_MAX)   # not tried is not failed
        self.assertEqual(sum(1 for x in self.ps.query("slot#2200") if x.get("fails") == 2), out["failed"])

    def test_a_full_quarter_hour_refuses_another_subscription(self):
        for i in range(push.SLOT_MAX):
            self.assertEqual(push.save(self.ps, f"https://fcm.googleapis.com/fcm/send/n{i:03d}x123456", "19:00", "", -180, self.now), "2200")
        self.assertIsNone(push.save(self.ps, FCM, "19:00", "", -180, self.now))
        self.assertEqual(push.save(self.ps, "https://fcm.googleapis.com/fcm/send/n000x123456", "19:10", "", -180, self.now), "2200")
        self.assertEqual(push.save(self.ps, FCM, "19:20", "", -180, self.now), "2215")   # the next quarter hour has room
        store = FakeStore()
        ev = {"rawPath": "/api/push/subscribe", "requestContext": {"http": {"method": "POST"}},
              "headers": {"x-origin-verify": "edge", "x-roe": "1", "x-forwarded-for": "1.2.3.4"},
              "body": json.dumps({"endpoint": APPLE, "at": "19:00", "offset": -180})}
        cfg = app.Config("https://site.test", "k" * 40, origin_secret="edge", vapid_key=TEST_KEY)
        r = app.handler(ev, store=store, cfg=cfg, push_store=self.ps)
        self.assertEqual((r["statusCode"], json.loads(r["body"])), (429, {"error": "full"}))
        self.assertIsNone(self.ps.get("sub#" + push.sub_id(APPLE), "-"))

    def test_off(self):
        off = app.Config("https://site.test", "k" * 40)
        self.assertEqual(push.run(self.ps, off, self.now), {"on": False})
        self.assertEqual(push.run(None, self.cfg, self.now), {"on": False})


if __name__ == "__main__":
    unittest.main()

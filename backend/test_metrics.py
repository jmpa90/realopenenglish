"""The beacon (POST /api/e), the daily counters, the owner's dashboard and its sign-in, with in-memory stores."""
import datetime
import json
import random
import re
import threading
import time
import unittest
import urllib.parse
from http.server import HTTPServer

import app
import dashboard
import metrics
from test_app import FakeGoogle, FakeStore


class FakeMetrics:
    """The metrics table in memory, with the calls MetricsTable makes."""
    def __init__(self):
        self.items = {}

    def bump(self, pk, counts, ttl):
        item = self.items.setdefault(pk, {"pk": pk})
        for k, n in counts.items():
            item[k] = item.get(k, 0) + n
        item.setdefault("ttl", ttl)

    def add(self, pk, field, amount, ttl):
        self.bump(pk, {field: amount}, ttl)
        return self.items[pk][field]

    def days(self, days):
        return {d: {k: v for k, v in self.items["m#" + d].items() if k not in ("pk", "ttl")}
                for d in days if "m#" + d in self.items}


def fixture(today, days=120, seed=7):
    """Made-up counters for the dashboard's tests and screenshot (the page says "Datos de ejemplo" when shown)."""
    rnd, data = random.Random(seed), {}
    topics = ["daily-life", "family", "soccer", "cooking", "pets", "music", "travel", "gen"]
    for k, d in enumerate(dashboard.window(today, days)):
        growth = 0.4 + 0.6 * k / days
        new = int(rnd.randint(8, 18) * growth)
        r = lambda x: int(x + rnd.random())   # noqa: E731 - rounded at random, so small shares are not always 0
        c = {"open|ret=new": new, "milestone|m=first_start": r(new * 0.7), "milestone|m=first_class": r(new * 0.55),
             "milestone|m=back_next_day": r(new * 0.3), "milestone|m=week2": r(new * 0.18),
             "milestone|m=week4": r(new * 0.1), "milestone|m=week8": r(new * 0.05), "milestone|m=week12": r(new * 0.02),
             "handoff": rnd.randint(0, 5), "pwa_install": rnd.randint(0, 2)}
        back = int(new * rnd.uniform(1.5, 2.5))
        c.update({"open|ret=d1": back // 3, "open|ret=d2_6": back // 3, "open|ret=d7_29": back // 4, "open|ret=d30": back // 8})
        c["open"] = sum(v for kk, v in c.items() if kk.startswith("open|ret="))
        c["open|app=1"] = c["open"] // 6
        for dev, share in (("android_phone", .58), ("iphone", .22), ("desktop", .12), ("ipad", .05), ("android_tablet", .03)):
            c[f"open|dev={dev}"] = round(c["open"] * share)
        starts = int(c["open"] * 0.9)
        c["class_start"], c["class_done"], c["left"] = starts, int(starts * 0.72), starts - int(starts * 0.72)
        for i, t in enumerate(topics):
            w = 1 / (i + 1.5)
            c[f"class_start|topic={t}"] = round(starts * w / 2.4)
            c[f"class_done|topic={t}"] = round(c["class_done"] * w / 2.4 * rnd.uniform(.85, 1.05))
        for step, share in (("slot", .24), ("phrase", .2), ("talk", .16), ("ex", .14), ("recall", .1), ("intro", .08),
                            ("hear", .05), ("tip", .03)):
            c[f"left|step={step}"] = round(c["left"] * share)
        y, w, _ = dashboard._d(d).isocalendar()
        for m, f in (("first_start", 1), ("first_class", .78), ("back_next_day", .45), ("week2", .3), ("week4", .17),
                     ("week8", .08), ("week12", .03)):
            c[f"milestone|m={m}|cohort={y}-W{w:02d}"] = int(new * 0.7 * f * min(1, (days - k) / (7 * (WEEK_AGE.get(m, 0) + 1)))
                                                            + rnd.random())
        c["gen_req|state=queued"], c["gen_req|state=ready"] = rnd.randint(0, 3), rnd.randint(0, 4)
        c["gen_req|state=rejected"] = rnd.randint(0, 1)
        c["gen_out|state=ready"], c["gen_out|state=failed"] = rnd.randint(0, 2), int(rnd.random() < .15)
        c["gen_usd_e4"] = c["gen_out|state=ready"] * rnd.randint(5000, 9000)
        data[d] = {k: v for k, v in c.items() if v}
    return data


WEEK_AGE = {"week2": 1, "week4": 3, "week8": 7, "week12": 11}


def call(path, method="GET", body=None, headers=None, cookies=None, query=None, store=None, cfg=None, mstore=None, b64=False):
    h = {"X-Origin-Verify": "edge", "x-forwarded-for": "203.0.113.9, 10.0.0.1"}
    h.update(headers or {})
    ev = {"rawPath": path, "requestContext": {"http": {"method": method}}, "headers": h, "queryStringParameters": query,
          "cookies": [f"{k}={v}" for k, v in (cookies or {}).items()]}
    if body is not None:
        ev["body"] = body
    if b64:
        import base64
        ev["body"], ev["isBase64Encoded"] = base64.b64encode(body.encode()).decode(), True
    return app.handler(ev, store=store or FakeStore(), cfg=cfg or app.Config("https://site.test", "k" * 32, "cid", "shh", "edge"),
                       mstore=mstore)


def beacon_body(*events):
    return json.dumps({"v": 1, "e": [list(x) for x in events]})


class Events(unittest.TestCase):
    def test_clean_keeps_only_known_events_props_and_values(self):
        self.assertIsNone(metrics.clean("pageview", {}))
        self.assertIsNone(metrics.clean("open", "x"))
        self.assertEqual(metrics.clean("open", {"dev": "iphone", "ret": "d1", "app": "1", "email": "a@b.c", "x": 1}),
                         ("open", {"dev": "iphone", "ret": "d1", "app": "1"}))
        self.assertEqual(metrics.clean("open", {"dev": "nokia", "ret": "d9"}), ("open", {}))
        self.assertEqual(metrics.clean("class_done", {"topic": "Me gusta el fútbol", "wk": 13}), ("class_done", {}))
        self.assertEqual(metrics.clean("class_done", {"topic": "pets", "wk": 3}), ("class_done", {"topic": "pets", "wk": "3"}))
        # A generated topic came from one learner's words: all of them count together.
        self.assertEqual(metrics.clean("left", {"topic": "gen-beekeeping", "step": "slot"})[1], {"topic": "gen", "step": "slot"})
        self.assertEqual(metrics.clean("milestone", {"m": "week4", "cohort": "2026-W49"})[1], {"m": "week4", "cohort": "2026-W49"})
        self.assertEqual(metrics.clean("milestone", {"m": "week5", "cohort": "2026-W60"})[1], {})

    def test_parse_drops_anything_malformed(self):
        for raw in ("", "nope", "[]", '{"e": 3}', json.dumps({"e": [["open"]]}), "x" * 5000, None):
            self.assertEqual(metrics.parse(raw), [])
        many = beacon_body(*[("handoff", {"dev": "iphone"})] * 40)
        self.assertEqual(len(metrics.parse(many)), metrics.BATCH_MAX)

    def test_counters_are_marginal_never_crossed(self):
        got = metrics.counters([("class_done", {"topic": "pets", "wk": "2", "dev": "iphone"}),
                                ("class_done", {"topic": "pets", "wk": "1", "dev": "desktop"}),
                                ("milestone", {"m": "week2", "cohort": "2026-W49", "dev": "iphone"})])
        self.assertEqual(got["class_done"], 2)
        self.assertEqual(got["class_done|topic=pets"], 2)
        self.assertEqual(got["class_done|dev=iphone"], 1)
        self.assertEqual(got["milestone|m=week2|cohort=2026-W49"], 1)
        self.assertFalse([k for k in got if k.startswith("class_done") and k.count("|") > 1])

    def test_steps_match_the_player_and_the_page(self):
        root = __import__("pathlib").Path(__file__).resolve().parent.parent
        player = (root / "js" / "player.js").read_text(encoding="utf-8")
        used = set(re.findall(r"S\.push\(\{ t: '([a-zA-Z0-9]+)'", player))
        self.assertTrue(used)
        self.assertEqual(used - set(metrics.STEPS), set())
        page = (root / "js" / "metrics.js").read_text(encoding="utf-8")
        listed = re.search(r"const STEPS = \[(.*?)\];", page, re.S).group(1)
        self.assertEqual(set(re.findall(r"'([a-zA-Z0-9]+)'", listed)) | {"other"}, set(metrics.STEPS))
        self.assertEqual(set(metrics.STEPS) - {"other"}, set(dashboard.STEPS) - {"other"})

    def test_chile_day(self):
        # 2 a.m. UTC on 6 Dec is still 5 Dec in Chile; 03:30 UTC on 6 Jul is still 5 Jul (winter, UTC-4).
        self.assertEqual(metrics.chile_day(1764986400), "2025-12-05")
        self.assertEqual(metrics.chile_day(1783308600), "2026-07-05")
        import sys
        sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parent / "generator"))
        import tally
        for ts in (1764986400, 1783308600, 1700000000):
            self.assertEqual(tally.chile_day(ts), metrics.chile_day(ts))


class Beacon(unittest.TestCase):
    def test_counts_and_answers_204_without_the_page_header(self):
        m = FakeMetrics()
        r = call("/api/e", "POST", beacon_body(("open", {"dev": "iphone", "ret": "new", "app": "0"}),
                                               ("class_start", {"dev": "iphone", "topic": "pets", "wk": 1})), mstore=m)
        self.assertEqual(r["statusCode"], 204)
        day = [v for k, v in m.items.items() if k.startswith("m#")]
        self.assertEqual(len(day), 1)
        self.assertEqual(day[0]["open|ret=new"], 1)
        self.assertEqual(day[0]["class_start|topic=pets"], 1)
        self.assertGreater(day[0]["ttl"], time.time() + 390 * 86400)

    def test_keeps_no_address(self):
        m = FakeMetrics()
        call("/api/e", "POST", beacon_body(("handoff", {"dev": "ipad"})), mstore=m)
        dump = json.dumps(m.items)
        self.assertNotIn("203.0.113.9", dump)
        rl = [k for k in m.items if k.startswith("rl#")]
        self.assertEqual(len(rl), 1)
        self.assertLess(m.items[rl[0]]["ttl"], time.time() + 3 * 86400)

    def test_base64_body(self):
        m = FakeMetrics()
        call("/api/e", "POST", beacon_body(("handoff", {"dev": "ipad"})), mstore=m, b64=True)
        self.assertEqual(sum(v.get("handoff", 0) for v in m.items.values()), 1)

    def test_one_address_is_capped_per_day(self):
        m = FakeMetrics()
        body = beacon_body(*[("handoff", {})] * 25)
        for _ in range(20):
            self.assertEqual(call("/api/e", "POST", body, mstore=m)["statusCode"], 204)
        counted = sum(v.get("handoff", 0) for k, v in m.items.items() if k.startswith("m#"))
        self.assertEqual(counted, metrics.LIMIT_PER_ADDRESS_DAY)

    def test_without_a_metrics_table_it_does_nothing(self):
        r = call("/api/e", "POST", beacon_body(("handoff", {})), mstore=None)
        self.assertEqual(r["statusCode"], 204)

    def test_garbage_and_a_failing_table_still_204(self):
        class Broken(FakeMetrics):
            def bump(self, *a):
                raise RuntimeError("down")
        self.assertEqual(call("/api/e", "POST", "{{{", mstore=FakeMetrics())["statusCode"], 204)
        self.assertEqual(call("/api/e", "POST", beacon_body(("handoff", {})), mstore=Broken())["statusCode"], 204)

    def test_only_post(self):
        self.assertEqual(call("/api/e", "GET", mstore=FakeMetrics())["statusCode"], 404)

    def test_interest_reports_are_counted(self):
        m = FakeMetrics()
        cfg = app.Config("https://site.test", "k" * 32, "", "", "edge", generator_on=False)
        call("/api/interest", "POST", json.dumps({"row": "astronomy"}), headers={"x-roe": "1"}, cfg=cfg, mstore=m)
        self.assertEqual([k for v in m.items.values() for k in v if k.startswith("gen_req")], [])   # off: nothing
        cfg.generator_on = True
        r = app.handler({"rawPath": "/api/interest", "requestContext": {"http": {"method": "POST"}},
                         "headers": {"X-Origin-Verify": "edge", "x-roe": "1"}, "body": json.dumps({"text": "fumar"})},
                        store=FakeStore(), cfg=cfg, queue=object(), mstore=m)
        self.assertEqual(json.loads(r["body"])["state"], "rejected")
        self.assertEqual(sum(v.get("gen_req|state=rejected", 0) for v in m.items.values()), 1)


class Page(unittest.TestCase):
    def setUp(self):
        self.store = FakeStore()
        self.cfg = app.Config("https://site.test", "k" * 32, "cid", "shh", "edge", owners="Owner@Example.com, other@x.cl")
        self.m = FakeMetrics()

    def session(self, email):
        self.store.put({"pk": "acct#a1", "google_sub": "g1", "name": "O", "email": email})
        return {app.SESSION_COOKIE: app.sign({"sub": "a1"}, self.cfg.session_key, "web", 3600)}

    def get(self, cookies=None, query=None, mstore="m"):
        return call("/api/admin/metrics", cookies=cookies, query=query, store=self.store, cfg=self.cfg,
                    mstore=self.m if mstore == "m" else mstore)

    def test_signed_out_goes_to_google_and_back(self):
        r = self.get()
        self.assertEqual(r["statusCode"], 302)
        self.assertEqual(r["headers"]["location"], "https://site.test/auth/google/start?next=/api/admin/metrics")

    def test_not_the_owner(self):
        r = self.get(self.session("someone@example.com"))
        self.assertEqual(r["statusCode"], 403)
        self.assertNotIn("Embudo", r["body"])
        self.assertEqual(Page.get(self, self.session(None))["statusCode"], 403)

    def test_owner_sees_the_dashboard(self):
        today = metrics.chile_day(time.time())
        for d, c in fixture(today, 60).items():
            self.m.bump("m#" + d, c, 0)
        r = self.get(self.session("owner@example.com"), {"days": "90", "by": "week"})
        self.assertEqual(r["statusCode"], 200)
        self.assertIn("default-src 'none'", r["headers"]["content-security-policy"])
        self.assertIn("noindex", r["body"])
        self.assertIn("Embudo del curso", r["body"])
        self.assertIn('aria-current=true>90 días', r["body"])
        self.assertNotIn("<script", r["body"])

    def test_before_the_stack_update(self):
        r = self.get(self.session("owner@example.com"), mstore=None)
        self.assertEqual(r["statusCode"], 200)
        self.assertIn("La tabla de métricas todavía no existe", r["body"])


class LoginNext(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = HTTPServer(("127.0.0.1", 0), FakeGoogle)
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()

    def run_login(self, nxt):
        base = f"http://127.0.0.1:{self.srv.server_port}"
        cfg = app.Config("https://site.test", "k" * 32, "cid", "shh", "edge", auth_url=base + "/auth",
                         token_url=base + "/token", userinfo_url=base + "/userinfo")
        store = FakeStore()
        r = call("/auth/google/start", query={"next": nxt}, store=store, cfg=cfg)
        q = dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(r["headers"]["location"]).query))
        FakeGoogle.challenge = q["code_challenge"]
        flow = {c.split("=", 1)[0]: c.split(";")[0].split("=", 1)[1] for c in r["cookies"]}
        r2 = call("/auth/google/callback", query={"code": "good", "state": q["state"]}, cookies=flow, store=store, cfg=cfg)
        return r2["headers"]["location"]

    def test_returns_to_the_dashboard(self):
        self.assertEqual(self.run_login("/api/admin/metrics"), "https://site.test/api/admin/metrics")

    def test_any_other_next_is_ignored(self):
        for nxt in ("https://evil.example/", "//evil.example", "/api/me"):
            self.assertEqual(self.run_login(nxt), "https://site.test/")


class Dashboard(unittest.TestCase):
    TODAY = "2026-12-05"

    def test_model_sums_the_window(self):
        data = {"2026-12-05": {"open|ret=new": 3, "class_done|topic=pets": 2, "class_start|topic=pets": 4},
                "2026-12-04": {"open|ret=new": 1}, "2026-11-01": {"open|ret=new": 100}}
        m = dashboard.model(data, self.TODAY, 7)
        self.assertEqual(m["tiles"]["new"], 4)
        self.assertEqual(m["topics"], [("pets", 2, 4)])
        self.assertEqual(len(m["activity"][0][2]), 7)
        self.assertEqual(len(dashboard.model(data, self.TODAY, 30, "week")["activity"][0][2]), 5)
        self.assertTrue(dashboard.model(data, self.TODAY, 30, "week")["activity"][0][2][-1][0].endswith("(incompleta)"))
        self.assertEqual(dashboard.model(data, self.TODAY, 12345)["days"], 30)

    def test_cohorts_use_every_loaded_day(self):
        data = {"2026-10-01": {"milestone|m=first_start|cohort=2026-W40": 10},
                "2026-12-01": {"milestone|m=week8|cohort=2026-W40": 2}}
        rows = dashboard.model(data, self.TODAY, 7)["cohorts"]
        self.assertEqual(rows, [("2026-W40", {"first_start": 10, "week8": 2})])
        html_ = dashboard.cohort_table(rows)
        self.assertIn("20 %", html_)

    def test_render_with_fixture_data(self):
        page = dashboard.render(dashboard.model(fixture(self.TODAY), self.TODAY, 90, "day", 6.4, 20.0, demo=True))
        for text in ("Embudo del curso", "Retención por grupo", "Dónde se quedan", "Generador de temas", "Datos de ejemplo",
                     "Teléfono Android", "Pregunta personal", "Ver los números", "US$ 6,40"):
            self.assertIn(text, page)
        self.assertEqual(page.count("<svg"), 2)          # the two lines over time; bars are HTML
        # Every chart can be read without colour: each has a name and a table with its numbers.
        self.assertEqual(len(re.findall(r'role=img aria-label="[^"]+"', page)), 9)
        self.assertGreaterEqual(page.count("<table"), 9)
        self.assertEqual(page.count('class="tile hero"'), 1)

    def test_render_escapes_and_handles_no_data(self):
        page = dashboard.render(dashboard.model({self.TODAY: {"class_done|topic=<b>": 1}}, self.TODAY, 7))
        self.assertNotIn("<b>", page)
        empty = dashboard.render(dashboard.model({}, self.TODAY))
        self.assertIn("Todavía no hay conteos", empty)
        self.assertIn("Sin datos en este período", empty)


if __name__ == "__main__":
    unittest.main()


class ClosedLists(unittest.TestCase):
    """Nothing a caller makes up can fill a day's item or the owner's dashboard (tester sec, S-5)."""
    def test_topics_are_the_catalogues_and_the_classes_the_page_builds(self):
        root = __import__("pathlib").Path(__file__).resolve().parent.parent
        cat = json.loads((root / "content" / "catalogue.json").read_text(encoding="utf-8"))
        self.assertEqual(metrics.TOPICS, {t["id"] for t in cat["topics"]},
                         "a topic was added to or taken from content/catalogue.json: list it in metrics.TOPICS")
        logic = (root / "js" / "logic.js").read_text(encoding="utf-8")
        built = re.search(r"const builtOf = id => \{ const m = /\^\(([a-z|]+)\)", logic).group(1).split("|")
        self.assertEqual(metrics.BUILT, set(built))

    def test_a_made_up_topic_counts_as_other(self):
        self.assertEqual(metrics.clean("left", {"topic": "zz0001x01aaaaaaaaaaaaaaa", "step": "intro"})[1], {"topic": "other", "step": "intro"})
        self.assertEqual(metrics.clean("class_done", {"topic": "repaso", "wk": 3})[1], {"topic": "repaso", "wk": "3"})
        m = FakeMetrics()
        for i in range(40):
            evs = [("left", {"dev": "iphone", "topic": f"zz{i:04d}x{j:02d}aaaaaaaaaaaaaaa", "step": "intro"}) for j in range(25)]
            call("/api/e", "POST", beacon_body(*evs), mstore=m, headers={"x-forwarded-for": f"10.1.0.{i}"})
        day = m.items["m#" + metrics.chile_day(time.time())]
        self.assertEqual(sorted(k for k in day if k.startswith("left|topic=")), ["left|topic=other"])
        self.assertLess(len(day), 10)

    def test_cohorts_are_weeks_from_the_sites_first_to_next(self):
        this = datetime.datetime.now(datetime.timezone.utc).date().isocalendar()
        week = f"{this[0]}-W{this[1]:02d}"
        for cohort, kept in ((week, True), ("2026-W49", True), ("2026-W47", False), ("2021-W10", False),
                             (f"{this[0] + 1}-W30", False), ("2099-W01", False)):
            got = metrics.clean("milestone", {"m": "week2", "cohort": cohort})[1]
            self.assertEqual(got.get("cohort"), cohort if kept else None, cohort)

    def test_the_limit_keys_on_the_address_cloudfront_saw(self):
        """The first x-forwarded-for entry is whatever the client wrote; a new one each beacon no longer resets the
        day's 300 events of one address."""
        m = FakeMetrics()
        body = beacon_body(*[("class_done", {"dev": "iphone", "topic": "pets", "wk": "1"})] * 25)
        for i in range(40):
            call("/api/e", "POST", body, mstore=m, headers={"x-forwarded-for": f"10.0.{i // 250}.{i % 250}, 203.0.113.7"})
        self.assertEqual(m.items["m#" + metrics.chile_day(time.time())]["class_done"], metrics.LIMIT_PER_ADDRESS_DAY)
        self.assertIs(app._client_ip, metrics.viewer_address)

    def test_the_dashboard_lists_a_bounded_number_of_topics(self):
        today = metrics.chile_day(time.time())
        data = {today: {f"class_done|topic=t{i:03d}": i + 1 for i in range(300)}}
        m = dashboard.model(data, today, 30)
        self.assertEqual(len(m["topics"]), dashboard.TOPIC_ROWS)
        self.assertEqual(m["topics"][-1][0], f"otros ({300 - dashboard.TOPIC_ROWS + 1})")
        self.assertEqual(sum(t[1] for t in m["topics"]), sum(range(1, 301)))
        self.assertLess(len(dashboard.render(m)), 200 * 1024)

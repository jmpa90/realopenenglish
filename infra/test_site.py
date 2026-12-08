"""Checks of infra/site.yaml that need no AWS: the metrics table and who may touch it, and references that resolve.

    python3 -m unittest infra/test_site.py      (PyYAML)
"""
import pathlib
import unittest

import yaml

TEMPLATE = pathlib.Path(__file__).resolve().parent / "site.yaml"


class Tag(dict):
    pass


def _tag(loader, suffix, node):
    if isinstance(node, yaml.ScalarNode):
        value = loader.construct_scalar(node)
    elif isinstance(node, yaml.SequenceNode):
        value = loader.construct_sequence(node, deep=True)
    else:
        value = loader.construct_mapping(node, deep=True)
    return Tag({suffix: value})


class Loader(yaml.SafeLoader):
    pass


Loader.add_multi_constructor("!", _tag)


def load():
    return yaml.load(TEMPLATE.read_text(encoding="utf-8"), Loader=Loader)


def statements(res, role):
    return [s for p in res[role]["Properties"]["Policies"] for s in p["PolicyDocument"]["Statement"]]


def on_table(stmts, name):
    out = set()
    for s in stmts:
        r = s["Resource"]
        if isinstance(r, Tag) and r.get("GetAtt") == f"{name}.Arn":
            out |= set(s["Action"] if isinstance(s["Action"], list) else [s["Action"]])
    return out


class Site(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.t = load()
        cls.res = cls.t["Resources"]

    def test_metrics_table_expires_everything_and_keeps_no_backups(self):
        t = self.res["MetricsTable"]
        p = t["Properties"]
        self.assertEqual(t["Type"], "AWS::DynamoDB::Table")
        self.assertEqual(p["BillingMode"], "PAY_PER_REQUEST")
        self.assertEqual(p["TimeToLiveSpecification"], {"AttributeName": "ttl", "Enabled": True})
        self.assertTrue(p["SSESpecification"]["SSEEnabled"])
        self.assertNotIn("PointInTimeRecoverySpecification", p)   # backups would outlive the retention
        self.assertEqual(t["DeletionPolicy"], "Delete")
        self.assertEqual(p["KeySchema"], [{"AttributeName": "pk", "KeyType": "HASH"}])

    def test_who_may_touch_the_counters(self):
        self.assertEqual(on_table(statements(self.res, "ApiRole"), "MetricsTable"),
                         {"dynamodb:UpdateItem", "dynamodb:BatchGetItem"})
        self.assertEqual(on_table(statements(self.res, "WorkerRole"), "MetricsTable"), {"dynamodb:UpdateItem"})
        # The accounts table keeps exactly the rights it had.
        self.assertEqual(on_table(statements(self.res, "ApiRole"), "Table"),
                         {"dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:DeleteItem", "dynamodb:UpdateItem"})

    def test_both_functions_know_the_table(self):
        for fn in ("ApiFunction", "WorkerFunction"):
            env = self.res[fn]["Properties"]["Environment"]["Variables"]
            self.assertEqual(env["METRICS_TABLE"], {"Ref": "MetricsTable"})

    def test_the_beacon_and_the_dashboard_reach_the_api(self):
        dist = self.res["Distribution"]["Properties"]["DistributionConfig"]
        api = [b for b in dist["CacheBehaviors"] if b["PathPattern"] == "/api/*"]
        self.assertEqual(len(api), 1)
        self.assertEqual(api[0]["TargetOriginId"], "api")
        self.assertIn("POST", api[0]["AllowedMethods"])
        # Owner decision (docs/metrics.md): no CloudFront access logs, so no viewer addresses are stored anywhere.
        self.assertNotIn("Logging", dist)

    def test_every_reference_resolves(self):
        names = set(self.res) | set(self.t.get("Parameters", {}))
        refs = []

        def walk(x):
            if isinstance(x, Tag):
                if "Ref" in x:
                    refs.append(x["Ref"])
                if "GetAtt" in x:
                    refs.append(x["GetAtt"].split(".")[0])
            if isinstance(x, dict):
                for v in x.values():
                    walk(v)
            elif isinstance(x, list):
                for v in x:
                    walk(v)
        walk(self.t)
        self.assertEqual({r for r in refs if not r.startswith("AWS::")} - names, set())


class SecurityHeaders(unittest.TestCase):
    """The response headers policies (docs/security-headers.md; tester sec, S-4)."""
    @classmethod
    def setUpClass(cls):
        cls.t = load()
        cls.res = cls.t["Resources"]
        cls.dist = cls.res["Distribution"]["Properties"]["DistributionConfig"]

    def csp(self, name):
        return self.res[name]["Properties"]["ResponseHeadersPolicyConfig"]["SecurityHeadersConfig"]["ContentSecurityPolicy"]

    def test_every_behaviour_has_its_policy(self):
        self.assertEqual(self.dist["DefaultCacheBehavior"]["ResponseHeadersPolicyId"], {"Ref": "SiteHeaders"})
        got = {b["PathPattern"]: b.get("ResponseHeadersPolicyId") for b in self.dist["CacheBehaviors"]}
        self.assertEqual(got, {"/auth/*": {"Ref": "ApiHeaders"}, "/api/*": {"Ref": "ApiHeaders"}, "/preview/*": {"Ref": "PreviewHeaders"}})
        preview = [b for b in self.dist["CacheBehaviors"] if b["PathPattern"] == "/preview/*"][0]
        default = self.dist["DefaultCacheBehavior"]
        for k in ("TargetOriginId", "ViewerProtocolPolicy", "CachePolicyId", "AllowedMethods", "Compress"):
            self.assertEqual(preview[k], default[k], k)   # served as before, with its own headers
        for name in ("SiteHeaders", "PreviewHeaders", "ApiHeaders"):
            sec = self.res[name]["Properties"]["ResponseHeadersPolicyConfig"]["SecurityHeadersConfig"]
            self.assertGreaterEqual(sec["StrictTransportSecurity"]["AccessControlMaxAgeSec"], 31536000, name)
            self.assertTrue(sec["ContentTypeOptions"]["Override"], name)
            self.assertEqual(sec["FrameOptions"], {"FrameOption": "DENY", "Override": True}, name)
            self.assertIn("frame-ancestors 'none'", sec["ContentSecurityPolicy"]["ContentSecurityPolicy"], name)
            self.assertLessEqual(len(sec["ContentSecurityPolicy"]["ContentSecurityPolicy"]), 1783, name)   # CloudFront's limit

    def test_the_pages_csp_allows_only_their_own_files_and_no_page_has_an_inline_script(self):
        """script-src 'self' and nothing else: CI deploys the pages but never the stack, so an inline script allowed by
        its hash would break on the site the day it changed. A script is a file (js/noindex.js was the one inline)."""
        import re
        csp = self.csp("SiteHeaders")
        self.assertTrue(csp["Override"])
        policy = dict((d.split(" ", 1) + [""])[:2] for d in csp["ContentSecurityPolicy"].split("; "))
        self.assertEqual(policy["default-src"], "'self'")
        self.assertEqual(policy["script-src"], "'self'")
        self.assertNotIn("unsafe-eval", csp["ContentSecurityPolicy"])
        self.assertEqual(policy["object-src"], "'none'")
        root = TEMPLATE.parent.parent
        inline = re.compile(r"<script(?![^>]*(?:\bsrc=|application/ld\+json))[^>]*>")   # JSON-LD is data, never run
        for page in ("index.html", "privacidad.html", "terminos.html", "404.html", "tools/site/layout.js"):
            self.assertEqual(inline.findall((root / page).read_text(encoding="utf-8")), [], page + " has an inline script")
        self.assertEqual(re.findall(r"\son[a-z]+=", (root / "index.html").read_text(encoding="utf-8")), [], "an inline handler")

    def test_the_apis_own_headers_win(self):
        api = self.res["ApiHeaders"]["Properties"]["ResponseHeadersPolicyConfig"]["SecurityHeadersConfig"]
        self.assertFalse(api["ContentSecurityPolicy"]["Override"])   # the dashboard's stricter CSP stays
        self.assertFalse(api["ReferrerPolicy"]["Override"])          # the email pages' no-referrer stays
        self.assertTrue(api["ContentSecurityPolicy"]["ContentSecurityPolicy"].startswith("default-src 'none'"))

    def test_the_local_server_sends_what_the_template_says(self):
        import sys
        sys.path.insert(0, str(TEMPLATE.parent.parent / "tests"))
        import edge_headers
        e = edge_headers.Edge(self.t)
        site = e.apply("/", {})
        self.assertEqual(site["Content-Security-Policy"], self.csp("SiteHeaders")["ContentSecurityPolicy"])
        self.assertEqual((site["X-Frame-Options"], site["X-Content-Type-Options"], site["Strict-Transport-Security"]),
                         ("DENY", "nosniff", "max-age=31536000"))
        self.assertEqual(e.apply("/preview/design/", {})["Content-Security-Policy"], self.csp("PreviewHeaders")["ContentSecurityPolicy"])
        dash = e.apply("/api/admin/metrics", {"content-security-policy": "default-src 'none'; form-action 'none'"})
        self.assertEqual(dash["content-security-policy"], "default-src 'none'; form-action 'none'")
        self.assertNotIn("Content-Security-Policy", dash)
        self.assertEqual(e.apply("/auth/providers", {})["Content-Security-Policy"], self.csp("ApiHeaders")["ContentSecurityPolicy"])


class Budget(unittest.TestCase):
    """A monthly AWS budget to the owner's alarm email (tester sec, S-7; docs/security-headers.md)."""
    @classmethod
    def setUpClass(cls):
        cls.t = load()
        cls.res = cls.t["Resources"]

    def test_the_budget_tells_the_owners_alarm_topic(self):
        b = self.res["MonthlyBudget"]["Properties"]
        self.assertEqual((b["Budget"]["BudgetType"], b["Budget"]["TimeUnit"]), ("COST", "MONTHLY"))
        self.assertEqual(b["Budget"]["BudgetLimit"], {"Amount": {"Ref": "MonthlyBudgetUsd"}, "Unit": "USD"})
        self.assertEqual(self.t["Parameters"]["MonthlyBudgetUsd"]["Type"], "Number")
        kinds = sorted((n["Notification"]["NotificationType"], n["Notification"]["Threshold"]) for n in b["NotificationsWithSubscribers"])
        self.assertEqual(kinds, [("ACTUAL", 80), ("FORECASTED", 100)])
        for n in b["NotificationsWithSubscribers"]:
            self.assertEqual(n["Subscribers"], [{"SubscriptionType": "SNS", "Address": {"Ref": "GeneratorTopic"}}])

    def test_the_topic_lets_the_budget_and_the_alarms_publish_and_keeps_the_owner(self):
        pol = self.res["GeneratorTopicPolicy"]["Properties"]
        self.assertEqual(pol["Topics"], [{"Ref": "GeneratorTopic"}])
        st = {s["Sid"]: s for s in pol["PolicyDocument"]["Statement"]}
        self.assertEqual(st["MonthlyBudget"]["Principal"], {"Service": "budgets.amazonaws.com"})
        self.assertEqual(st["CloudWatchAlarms"]["Principal"], {"Service": "cloudwatch.amazonaws.com"})
        for sid in ("MonthlyBudget", "CloudWatchAlarms"):
            self.assertEqual(st[sid]["Action"], "sns:Publish")
            self.assertEqual(st[sid]["Condition"]["StringEquals"], {"aws:SourceAccount": {"Ref": "AWS::AccountId"}})
        self.assertIn("sns:Publish", st["AccountOwner"]["Action"])
        self.assertEqual(st["AccountOwner"]["Condition"], {"StringEquals": {"AWS:SourceOwner": {"Ref": "AWS::AccountId"}}})
        alarms = [r for r in self.res.values() if r["Type"] == "AWS::CloudWatch::Alarm"]
        self.assertTrue(alarms and all(a["Properties"]["AlarmActions"] == [{"Ref": "GeneratorTopic"}] for a in alarms))


if __name__ == "__main__":
    unittest.main()

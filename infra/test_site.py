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


if __name__ == "__main__":
    unittest.main()

"""The worker's share of the owner's metrics (backend/metrics.py, docs/metrics.md): how generator work ended and
what it cost, added to the day's counters of the metrics table. Off while METRICS_TABLE is unset; never raises.

  Tally(table) or Tally.from_env() -> .add({"gen_out|state=ready": 1, "gen_usd_e4": 123})
"""
import datetime
import os
import time

RETENTION_DAYS = 400   # as backend/metrics.py
END_STATES = ("ready", "declined", "failed", "failed-review", "capped", "withdrawn")


def chile_day(ts):
    """Same rule as backend/metrics.py chile_day (tests/test_worker checks they agree)."""
    now = datetime.datetime.fromtimestamp(ts, datetime.timezone.utc)
    try:
        from zoneinfo import ZoneInfo
        return now.astimezone(ZoneInfo("America/Santiago")).strftime("%Y-%m-%d")
    except Exception:   # noqa: BLE001
        return (now - datetime.timedelta(hours=3)).strftime("%Y-%m-%d")


class DynamoCounters:
    def __init__(self, name):
        import boto3
        self.name, self.client = name, boto3.client("dynamodb")

    def bump(self, pk, counts, ttl):
        names, values, parts = {"#t": "ttl"}, {":t": {"N": str(ttl)}}, []
        for i, (k, n) in enumerate(sorted(counts.items())):
            names[f"#a{i}"], values[f":a{i}"] = k, {"N": str(int(n))}
            parts.append(f"#a{i} :a{i}")
        self.client.update_item(TableName=self.name, Key={"pk": {"S": pk}},
                                UpdateExpression="ADD " + ", ".join(parts) + " SET #t = if_not_exists(#t, :t)",
                                ExpressionAttributeNames=names, ExpressionAttributeValues=values)


class Tally:
    def __init__(self, table=None, now=time.time):
        self.table, self.now = table, now

    @classmethod
    def from_env(cls):
        name = os.environ.get("METRICS_TABLE", "")
        return cls(DynamoCounters(name) if name else None)

    def add(self, counts):
        counts = {k: int(v) for k, v in counts.items() if int(v)}
        if not self.table or not counts:
            return False
        try:
            now = self.now()
            self.table.bump("m#" + chile_day(now), counts, int(now) + RETENTION_DAYS * 86400)
            return True
        except Exception:   # noqa: BLE001 - a metric never stops the generator
            return False

    def ended(self, item):
        """Counts an item's arrival in an end state once: the state is noted on the item ("counted")."""
        state, pk = item.get("state"), str(item.get("pk", ""))
        if state not in END_STATES or item.get("counted") == state or not pk.startswith(("gen#", "req#")):
            return
        item["counted"] = state
        kind = "gen_screen" if pk.startswith("req#") else "gen_unit" if "#u" in pk[4:] else "gen_out"
        self.add({f"{kind}|state={state}": 1})

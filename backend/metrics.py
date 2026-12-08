"""Anonymous usage counts: the page's beacon (POST /api/e) and the daily counters the owner's dashboard reads.

What is counted, and what is not (docs/metrics.md, privacidad.html "Lo que contamos"):
  - a fixed list of events (EVENTS), each with a few properties from fixed lists; anything else is dropped;
  - no account, no install id, no address: the page decides on the phone whether an event is new ("the first class
    of this phone") and sends only the event; the server adds 1 to a counter of the day and keeps nothing else;
  - counters are marginal (an event with its topic, or with its device, never both together), so no cell describes
    one person by a combination of answers;
  - a day's item expires after RETENTION_DAYS (DynamoDB TTL). The abuse limit keys on a keyed hash of the address
    CloudFront saw and the day, unreadable without the session key and gone after two days;
  - every property comes from a closed list, so no caller can fill a day's item (400 KB at most) or the owner's
    dashboard with made-up names: a topic id the page does not have counts as "other", a cohort week is one from the
    site's first weeks to next week.

Storage: one item per day in the metrics table, pk "m#YYYY-MM-DD" (Chile's day), one number per counter:
  "class_done"                 every class finished
  "class_done|topic=pets"      by topic (generated topics together as "gen")
  "milestone|m=week2|cohort=2026-W49"
The generator's worker adds "gen_out|state=..." and "gen_usd_e4" to the same items (backend/generator/tally.py), and
the API adds "gen_req|state=..." for every interest reported.

While the stack has no metrics table (METRICS_TABLE unset) the beacon answers 204 and counts nothing.
"""
import base64
import datetime
import hashlib
import hmac
import json
import math
import os
import re

RETENTION_DAYS = 400            # a day's counters, then DynamoDB deletes them
LIMIT_PER_ADDRESS_DAY = 300     # events counted from one address in one day; the rest are dropped
BODY_MAX = 4096
BATCH_MAX = 25

DEVICES = ("android_phone", "android_tablet", "iphone", "ipad", "desktop", "other")
# The screens of a class (js/player.js, S.push({ t: ... })) and "end", the last screen of a class.
STEPS = ("hunt", "intro", "words0", "recall", "confirm", "learnerG", "slot", "gender", "try", "phrase", "tip", "sound",
         "ex", "talk", "chat", "askBack", "hear", "ext", "listenIntro", "listen", "minute", "end", "other")
MILESTONES = ("first_start", "first_class", "back_next_day", "week2", "week4", "week8", "week12")
RETURN = ("new", "d1", "d2_6", "d7_29", "d30")
WEEKS = tuple(str(n) for n in range(1, 13))
TOPIC_RE = re.compile(r"[a-z][a-z0-9]*(-[a-z0-9]+)*")
COHORT_RE = re.compile(r"20\d\d-W(0[1-9]|[1-4]\d|5[0-3])")
# The topics the page names: the ids of content/catalogue.json (test_metrics checks this list against it) and the
# classes it builds from the learner's own phrases (js/logic.js, builtOf). A well-formed id that is not here counts
# as "other" (tester sec, S-5: ~19,000 made-up topics pushed the dashboard past Lambda's 6 MB answer).
TOPICS = frozenset({
    "business", "cars", "cooking", "crafts", "daily-life", "data-science", "driving", "family", "fitness", "formula1",
    "gardening", "health", "hospitality", "movies-series", "music", "my-interest", "office", "pets", "programming",
    "reading", "sales", "soccer", "teaching", "trades", "travel", "video-games"})
BUILT = frozenset({"repaso", "minuto", "vuelta"})
COHORT_FIRST = (2026, 48)       # the site's first week with learners; an earlier cohort is a phone's wrong clock


def _topic(v):
    v = str(v)
    if v.startswith("gen-"):
        return "gen"                 # a generated topic came from one learner's words: never told apart here
    if len(v) > 24 or not TOPIC_RE.fullmatch(v):
        return None
    return v if v in TOPICS or v in BUILT else "other"


def _cohort(v):
    """An ISO week from the site's first to next week (a phone's clock may run a little ahead), else None."""
    if not isinstance(v, str) or not COHORT_RE.fullmatch(v):
        return None
    last = (datetime.datetime.now(datetime.timezone.utc).date() + datetime.timedelta(days=7)).isocalendar()
    return v if COHORT_FIRST <= (int(v[:4]), int(v[6:])) <= (last[0], last[1]) else None


# event -> (properties and how each is checked, the counters it adds to: tuples of properties)
EVENTS = {
    "open": ({"dev": DEVICES, "ret": RETURN, "app": ("0", "1")}, [(), ("dev",), ("ret",), ("app",)]),
    "class_start": ({"dev": DEVICES, "topic": _topic, "wk": WEEKS}, [(), ("topic",), ("dev",), ("wk",)]),
    "class_done": ({"dev": DEVICES, "topic": _topic, "wk": WEEKS}, [(), ("topic",), ("dev",), ("wk",)]),
    "left": ({"dev": DEVICES, "topic": _topic, "step": STEPS}, [(), ("step",), ("topic",), ("dev",)]),
    "milestone": ({"dev": DEVICES, "m": MILESTONES, "cohort": _cohort}, [("m",), ("m", "cohort"), ("m", "dev")]),
    "handoff": ({"dev": DEVICES}, [(), ("dev",)]),
    "pwa_install": ({"dev": DEVICES}, [(), ("dev",)]),
}
GEN_REQ_STATES = ("queued", "running", "ready", "declined", "failed", "failed-review", "capped", "withdrawn",
                  "rejected", "busy")


def chile_day(ts=None):
    """The day in Chile (the learners' day), as YYYY-MM-DD. Falls back to UTC-3 without the time zone database."""
    now = datetime.datetime.fromtimestamp(ts, datetime.timezone.utc) if ts is not None else \
        datetime.datetime.now(datetime.timezone.utc)
    try:
        from zoneinfo import ZoneInfo
        return now.astimezone(ZoneInfo("America/Santiago")).strftime("%Y-%m-%d")
    except Exception:   # noqa: BLE001 - no tz database on this machine
        return (now - datetime.timedelta(hours=3)).strftime("%Y-%m-%d")


def clean(name, props):
    """One event as (name, {prop: value}) with only known properties and allowed values, or None."""
    spec = EVENTS.get(name)
    if spec is None or not isinstance(props, dict):
        return None
    out = {}
    for k, check in spec[0].items():
        if k not in props:
            continue
        v = props[k]
        if isinstance(v, float) and not math.isfinite(v):   # 1e999 and NaN parse; int() of them is an error
            continue
        if isinstance(v, (int, float)) and not isinstance(v, bool):
            v = str(int(v))
        if not isinstance(v, str):
            continue
        v = check(v) if callable(check) else (v if v in check else None)
        if v is not None:
            out[k] = v
    return name, out


def parse(raw):
    """The beacon's body -> list of clean events. Anything malformed is dropped, never an error."""
    if not isinstance(raw, str) or len(raw.encode()) > BODY_MAX:
        return []
    try:
        body = json.loads(raw)
    except (ValueError, RecursionError):
        return []
    events = body.get("e") if isinstance(body, dict) else None
    if not isinstance(events, list):
        return []
    out = []
    for ev in events[:BATCH_MAX]:
        if isinstance(ev, list) and len(ev) == 2 and isinstance(ev[0], str):
            got = clean(ev[0], ev[1])
            if got:
                out.append(got)
    return out


def counters(events):
    """Clean events -> {counter name: amount}. A counter needing a property the event lacks is skipped."""
    out = {}
    for name, props in events:
        for keys in EVENTS[name][1]:
            if any(k not in props for k in keys):
                continue
            attr = "|".join([name] + [f"{k}={props[k]}" for k in keys])
            out[attr] = out.get(attr, 0) + 1
    return out


class MetricsTable:
    """The metrics table (infra/site.yaml MetricsTable): ADD on a day's counters, read days back."""
    def __init__(self, name):
        import boto3
        self.name = name
        self.client = boto3.client("dynamodb")

    def bump(self, pk, counts, ttl):
        names, values, parts = {"#t": "ttl"}, {":t": {"N": str(ttl)}}, []
        for i, (k, n) in enumerate(sorted(counts.items())):
            names[f"#a{i}"], values[f":a{i}"] = k, {"N": str(int(n))}
            parts.append(f"#a{i} :a{i}")
        self.client.update_item(TableName=self.name, Key={"pk": {"S": pk}},
                                UpdateExpression="ADD " + ", ".join(parts) + " SET #t = if_not_exists(#t, :t)",
                                ExpressionAttributeNames=names, ExpressionAttributeValues=values)

    def add(self, pk, field, amount, ttl):
        got = self.client.update_item(TableName=self.name, Key={"pk": {"S": pk}},
                                      UpdateExpression="ADD #f :n SET #t = if_not_exists(#t, :t)",
                                      ExpressionAttributeNames={"#f": field, "#t": "ttl"},
                                      ExpressionAttributeValues={":n": {"N": str(amount)}, ":t": {"N": str(ttl)}},
                                      ReturnValues="UPDATED_NEW")
        return int(got["Attributes"][field]["N"])

    def days(self, days):
        """{day: {counter: n}} for the days that have an item."""
        out, keys = {}, [{"pk": {"S": "m#" + d}} for d in days]
        for i in range(0, len(keys), 100):
            req = {self.name: {"Keys": keys[i:i + 100]}}
            while req:
                got = self.client.batch_get_item(RequestItems=req)
                for item in got["Responses"].get(self.name, []):
                    out[item["pk"]["S"][2:]] = {k: int(float(v["N"])) for k, v in item.items() if "N" in v and k != "ttl"}
                req = got.get("UnprocessedKeys") or None
        return out


_table = {}


def table_from_env():
    """The metrics table named by METRICS_TABLE (kept for the Lambda's life), or None before the stack update."""
    name = os.environ.get("METRICS_TABLE", "")
    if name and name not in _table:
        _table[name] = MetricsTable(name)
    return _table.get(name) if name else None


def viewer_address(headers, event):
    """The viewer's address, for the abuse limits (here and in backend/app.py). CloudFront appends the address it saw
    to x-forwarded-for, so the entries before it are whatever the client sent and are never trusted: the last entry
    is taken, after dropping trailing copies of the address that connected to the function (CloudFront's own edge, in
    case the function URL appends it). cloudfront-viewer-address is not used: the distribution's origin request policy
    (AllViewerExceptHostHeader) does not add it, so a value there could come from the client."""
    source = event.get("requestContext", {}).get("http", {}).get("sourceIp", "")
    hops = [h.strip() for h in headers.get("x-forwarded-for", "").split(",") if h.strip()]
    while hops and source and hops[-1] == source:
        hops.pop()
    return hops[-1] if hops else source


def count(mstore, counts, now):
    """Adds to today's counters. Never raises: a metric must not break what it measures."""
    if not mstore or not counts:
        return False
    try:
        mstore.bump("m#" + chile_day(now), counts, int(now) + RETENTION_DAYS * 86400)
        return True
    except Exception:   # noqa: BLE001
        return False


def beacon(event, headers, mstore, key, now):
    """POST /api/e. Always 204: the page never waits for it and learns nothing from it."""
    done = {"statusCode": 204, "headers": {"cache-control": "no-store"}}
    if not mstore:
        return done
    raw = event.get("body") or ""
    if event.get("isBase64Encoded"):
        try:
            raw = base64.b64decode(raw).decode("utf-8", "replace")
        except ValueError:
            return done
    events = parse(raw)
    if not events:
        return done
    day = chile_day(now)
    # A keyed hash of the address and the day: the same address on another day is another key, and without the
    # session key nobody can test an address against it. It expires after two days.
    tag = hmac.new(key, f"{day}|{viewer_address(headers, event)}".encode(), hashlib.sha256).hexdigest()[:20]
    try:
        if mstore.add("rl#" + tag, "n", len(events), int(now) + 2 * 86400) > LIMIT_PER_ADDRESS_DAY:
            return done
    except Exception:   # noqa: BLE001
        return done
    count(mstore, counters(events), now)
    return done

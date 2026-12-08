"""The daily reminder: Web Push with VAPID (RFC 8292), from our own API, with no third-party library.

The learner chooses a time in "Sobre mí" (js/app/pwa.js); the page subscribes with the browser's push service and
sends us the endpoint, the time and its time zone. Every fifteen minutes an EventBridge schedule invokes the API
function with {"task": "reminders"} and we send an empty push to every subscription of that quarter hour; the
service worker (sw.js) shows a gentle notification of its own. No payload is sent, so nothing needs encrypting
(RFC 8291) and nothing about the learner leaves our side: the push service only learns that "now" is a good time.

Routes (backend/app.py calls handle()):
  GET  /api/push/key            {"on": true, "key": "<VAPID public key>"} or {"on": false} while it is not set up
  POST /api/push/subscribe      {"endpoint", "at": "HH:MM", "tz": "America/Santiago", "offset": minutes east of UTC}
  POST /api/push/unsubscribe    {"endpoint"}

Storage: its own table (PUSH_TABLE, partition key pk and sort key sk; infra/site.yaml):
  pk "slot#HHMM" (UTC quarter hour), sk <id>   the subscription: endpoint, at, tz, offset, created, and "fails", the
                                               runs in a row its push service did not take it (dropped at FAILS_MAX)
  pk "sub#<id>", sk "-"                         where it is: its slot (to move or delete it)
<id> is a hash of the endpoint. Off (every route answers {"on": false}) until the table exists and the private
key is stored in SSM as /realopenenglish/vapid-private-key (docs/pwa.md).

The ECDSA P-256 signature below is the textbook algorithm on Python integers: the API signs one short token per
push service and run, so speed and constant time are not a concern here; the tests check it against OpenSSL.
"""
import base64
import datetime as dt
import hashlib
import json
import re
import secrets
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

# ---------- P-256 (NIST SP 800-186; SEC 2 secp256r1) ----------
P = 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff
A = P - 3
B = 0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b
N = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551
G = (0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296,
     0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5)


def _add(p, q):
    if p is None:
        return q
    if q is None:
        return p
    if p[0] == q[0] and (p[1] + q[1]) % P == 0:
        return None
    if p == q:
        m = (3 * p[0] * p[0] + A) * pow(2 * p[1], -1, P) % P
    else:
        m = (q[1] - p[1]) * pow(q[0] - p[0], -1, P) % P
    x = (m * m - p[0] - q[0]) % P
    return x, (m * (p[0] - x) - p[1]) % P


def _mul(k, p):
    out = None
    while k:
        if k & 1:
            out = _add(out, p)
        p = _add(p, p)
        k >>= 1
    return out


def _on_curve(p):
    return p is not None and (p[1] * p[1] - (p[0] ** 3 + A * p[0] + B)) % P == 0


def b64u(raw):
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


def unb64u(s):
    return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))


def private_key(text):
    """The private scalar from its stored form (32 bytes, base64url), or None when it is not a valid key."""
    try:
        raw = unb64u(str(text).strip())
    except (ValueError, TypeError):
        return None
    d = int.from_bytes(raw, "big") if len(raw) == 32 else 0
    return d if 0 < d < N else None


def public_key(d):
    """The uncompressed public point (65 bytes), as the page's applicationServerKey and the "k" of the header."""
    x, y = _mul(d, G)
    return b"\x04" + x.to_bytes(32, "big") + y.to_bytes(32, "big")


def sign(message, d, k=None):
    """ES256: r || s (64 bytes) over SHA-256 of the message."""
    z = int.from_bytes(hashlib.sha256(message).digest(), "big")
    while True:
        kk = k or (secrets.randbelow(N - 1) + 1)
        r = _mul(kk, G)[0] % N
        s = pow(kk, -1, N) * (z + r * d) % N
        if r and s:
            return r.to_bytes(32, "big") + s.to_bytes(32, "big")
        k = None


def verify(message, sig, pub):
    if len(sig) != 64 or len(pub) != 65 or pub[0] != 4:
        return False
    r, s = int.from_bytes(sig[:32], "big"), int.from_bytes(sig[32:], "big")
    q = (int.from_bytes(pub[1:33], "big"), int.from_bytes(pub[33:], "big"))
    if not (0 < r < N and 0 < s < N and _on_curve(q)):
        return False
    z = int.from_bytes(hashlib.sha256(message).digest(), "big")
    w = pow(s, -1, N)
    pt = _add(_mul(z * w % N, G), _mul(r * w % N, q))
    return pt is not None and pt[0] % N == r


def vapid_auth(endpoint, d, subject, now=None, ttl=3600):
    """The Authorization header of a push to this endpoint (RFC 8292, section 3)."""
    u = urllib.parse.urlsplit(endpoint)
    claims = {"aud": f"{u.scheme}://{u.netloc}", "exp": int(now or time.time()) + ttl, "sub": subject}
    head = b64u(b'{"typ":"JWT","alg":"ES256"}') + "." + b64u(json.dumps(claims, separators=(",", ":")).encode())
    return f"vapid t={head}.{b64u(sign(head.encode(), d))}, k={b64u(public_key(d))}"


# ---------- what may be stored ----------
# Only the push services of the browsers we serve: Chrome and Android (FCM), Firefox, Safari on iPhone and Mac,
# Edge. Anything else is refused, so the API never posts to an address a stranger chose.
PUSH_HOSTS = re.compile(r"(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com"
                        r"|push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com"
                        r"|[a-z0-9-]+\.notify\.windows\.com)")
AT_RE = re.compile(r"([01]\d|2[0-3]):([0-5]\d)")
TZ_RE = re.compile(r"[A-Za-z][A-Za-z0-9_+-]*(/[A-Za-z0-9_+-]+){0,2}")
LIMIT_PER_IP_HOUR = 12
TTL = 4 * 3600          # a reminder the phone gets four hours late is no longer a reminder
WORKERS = 8
POST_TIMEOUT = 4        # seconds a push service has to answer one post
RUN_BUDGET = 7          # seconds of a run in which posts may start: the function has 15 (infra/site.yaml, Timeout)
SLOT_MAX = 40           # subscriptions a quarter hour holds; a full one refuses another (429 "full")
FAILS_MAX = 3           # runs in a row a subscription may fail, whatever the answer, before it is dropped


def endpoint_ok(endpoint):
    """An https address of a known push service, on its own port. A port that is not a number or is out of range, or
    an address that does not parse, is refused, never an error; so is port 0, which "not u.port" let through."""
    if not isinstance(endpoint, str) or not 20 <= len(endpoint) <= 1024:
        return False
    try:
        u = urllib.parse.urlsplit(endpoint)
        port = u.port
    except ValueError:
        return False
    return (u.scheme == "https" and port in (None, 443) and bool(PUSH_HOSTS.fullmatch(u.hostname or ""))
            and u.username is None and u.password is None)


def sub_id(endpoint):
    return hashlib.sha256(endpoint.encode()).hexdigest()[:32]


def _zone(tz):
    if not isinstance(tz, str) or not TZ_RE.fullmatch(tz) or len(tz) > 64:
        return None
    try:
        from zoneinfo import ZoneInfo
        return ZoneInfo(tz)
    except Exception:   # unknown name, or a runtime without time zone data: the offset the page sent is used
        return None


def slot_for(at, tz, offset, local_day):
    """The UTC quarter hour ("HHMM") of `at` (local "HH:MM") on that local day. The learner's time zone decides
    (daylight saving included); without time zone data, the offset the page sent (minutes east of UTC)."""
    h, m = (int(x) for x in at.split(":"))
    m -= m % 15
    zone = _zone(tz)
    local = dt.datetime.combine(local_day, dt.time(h, m))
    if zone:
        utc = local.replace(tzinfo=zone).astimezone(dt.timezone.utc)
    else:
        utc = (local - dt.timedelta(minutes=int(offset or 0))).replace(tzinfo=dt.timezone.utc)
    return f"{utc.hour:02d}{utc.minute - utc.minute % 15:02d}"


def local_today(tz, offset, now):
    zone = _zone(tz)
    if zone:
        return now.astimezone(zone).date()
    return (now + dt.timedelta(minutes=int(offset or 0))).date()


def slot_of(now):
    return f"{now.hour:02d}{now.minute - now.minute % 15:02d}"


# ---------- storage ----------
class DynamoPushStore:
    def __init__(self, table_name):
        import boto3
        self.table = boto3.resource("dynamodb").Table(table_name)

    def get(self, pk, sk):
        return self.table.get_item(Key={"pk": pk, "sk": sk}, ConsistentRead=True).get("Item")

    def put(self, item):
        self.table.put_item(Item=item)

    def delete(self, pk, sk):
        self.table.delete_item(Key={"pk": pk, "sk": sk})

    def query(self, pk):
        from boto3.dynamodb.conditions import Key
        out, kw = [], {"KeyConditionExpression": Key("pk").eq(pk)}
        while True:
            got = self.table.query(**kw)
            out += got.get("Items", [])
            if "LastEvaluatedKey" not in got:
                return out
            kw["ExclusiveStartKey"] = got["LastEvaluatedKey"]


def save(store, endpoint, at, tz, offset, now):
    """The subscription's slot, or None when that quarter hour already holds SLOT_MAX others (junk an address can
    store, 12 an hour, could otherwise fill one past what a run can send in time)."""
    sid = sub_id(endpoint)
    slot = slot_for(at, tz, offset, local_today(tz, offset, now))
    others = [x for x in store.query("slot#" + slot) if x.get("sk") != sid]
    if len(others) >= SLOT_MAX:
        return None
    old = store.get("sub#" + sid, "-")
    if old and old.get("slot") != slot:
        store.delete("slot#" + old["slot"], sid)
    store.put({"pk": "slot#" + slot, "sk": sid, "endpoint": endpoint, "at": at, "tz": tz or "",
               "offset": int(offset or 0), "created": int(now.timestamp())})
    store.put({"pk": "sub#" + sid, "sk": "-", "slot": slot})
    return slot


def remove(store, endpoint):
    sid = sub_id(endpoint)
    old = store.get("sub#" + sid, "-")
    if old:
        store.delete("slot#" + old["slot"], sid)
        store.delete("sub#" + sid, "-")
    return bool(old)


# ---------- routes ----------
def handle(method, path, body, cfg, store, counter, ip_hash, now=None):
    """(status, body) for a push route, or None when the path is not one. counter(key) adds one to a rate counter
    and returns it (the main table's add)."""
    if not path.startswith("/api/push/"):
        return None
    d = private_key(cfg.vapid_key) if cfg.vapid_key else None
    if not (d and store):
        return 200, {"on": False}
    if (method, path) == ("GET", "/api/push/key"):
        return 200, {"on": True, "key": b64u(public_key(d))}
    if method != "POST" or path not in ("/api/push/subscribe", "/api/push/unsubscribe"):
        return 404, {"error": "not_found"}
    if not isinstance(body, dict) or not endpoint_ok(body.get("endpoint")):
        return 400, {"error": "invalid_subscription"}
    if counter(f"rl#push#{ip_hash}#{time.strftime('%Y%m%d%H', time.gmtime())}") > LIMIT_PER_IP_HOUR:
        return 429, {"error": "busy"}
    now = now or dt.datetime.now(dt.timezone.utc)
    if path == "/api/push/unsubscribe":
        remove(store, body["endpoint"])
        return 204, None
    at, tz, offset = body.get("at"), body.get("tz") or "", body.get("offset", 0)
    if not (isinstance(at, str) and AT_RE.fullmatch(at)):
        return 400, {"error": "invalid_time"}
    if not isinstance(offset, int) or isinstance(offset, bool) or not -840 <= offset <= 840:
        return 400, {"error": "invalid_offset"}
    if not isinstance(tz, str) or (tz and (len(tz) > 64 or not TZ_RE.fullmatch(tz))):
        return 400, {"error": "invalid_tz"}
    if save(store, body["endpoint"], at, tz, offset, now) is None:
        return 429, {"error": "full"}
    return 204, None


# ---------- the run every fifteen minutes ----------
def _post(url, headers):
    req = urllib.request.Request(url, data=b"", method="POST", headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=POST_TIMEOUT) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return e.code
    except (urllib.error.URLError, TimeoutError, OSError):
        return 0


def run(store, cfg, when, post=None, clock=time.monotonic):
    """Sends the reminders of the quarter hour `when` falls in. A subscription the push service no longer knows
    (404, 410) is deleted, and so is one that failed FAILS_MAX runs in a row whatever the answer (an address that
    never answers, a host that does not exist); one whose next day falls in another quarter hour (daylight saving)
    is moved there. The ones that worked last time go first, and no post starts past RUN_BUDGET seconds, so a slot of
    addresses that never answer can neither hold back a learner's reminder nor run past the function's timeout; one
    not tried for lack of time is tried in the next run, not counted as failed."""
    d = private_key(cfg.vapid_key) if cfg.vapid_key else None
    if not (d and store):
        return {"on": False}
    post = post or _post
    slot = slot_of(when)
    subs = sorted(store.query("slot#" + slot), key=lambda x: int(x.get("fails", 0)))
    auth = {}   # one token per push service and run
    deadline = clock() + RUN_BUDGET

    def one(item):
        if clock() > deadline:
            return None
        key = urllib.parse.urlsplit(item["endpoint"]).netloc
        return post(item["endpoint"], {"Authorization": auth[key], "TTL": str(TTL), "Urgency": "normal",
                                       "Content-Length": "0"})

    for item in subs:   # tokens first, in this thread (the dictionary is then only read)
        key = urllib.parse.urlsplit(item["endpoint"]).netloc
        if key not in auth:
            auth[key] = vapid_auth(item["endpoint"], d, cfg.vapid_subject, now=when.timestamp())
    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        codes = list(pool.map(one, subs))
    out = {"on": True, "slot": slot, "sent": 0, "gone": 0, "failed": 0, "dropped": 0, "moved": 0, "later": 0}
    for item, code in zip(subs, codes):
        if code is None:
            out["later"] += 1
            continue
        was = int(item.get("fails", 0))
        fails = 0 if 200 <= code < 300 else was + 1
        if code in (404, 410) or fails >= FAILS_MAX:
            store.delete("slot#" + slot, item["sk"])
            store.delete("sub#" + item["sk"], "-")
            out["gone" if code in (404, 410) else "dropped"] += 1
            continue
        out["sent" if not fails else "failed"] += 1
        tomorrow = local_today(item.get("tz"), item.get("offset"), when) + dt.timedelta(days=1)
        nxt = slot_for(item["at"], item.get("tz"), item.get("offset"), tomorrow)
        if nxt != slot:
            store.delete("slot#" + slot, item["sk"])
            store.put(dict(item, pk="slot#" + nxt, fails=fails))
            store.put({"pk": "sub#" + item["sk"], "sk": "-", "slot": nxt})
            out["moved"] += 1
        elif fails != was:
            store.put(dict(item, fails=fails))
    return out

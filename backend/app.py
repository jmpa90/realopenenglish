"""Accounts and login for the site.

Google sign-in (OAuth 2.0 authorization code + PKCE), a cookie session and the learner's profile.
A Lambda behind CloudFront, with DynamoDB.

Routes (all behind CloudFront, same origin as the page):
  GET  /auth/providers          {"providers": ["google"]} when Google credentials are configured
  GET  /auth/google/start       redirects to Google
  GET  /auth/google/callback    finishes the login, sets the session cookie, redirects to /
  POST /auth/logout             204; the session's token is refused from then on (an "out#" mark until it expires)
  GET  /api/me                  {"account": {...}, "profile": {...} | null} or 401
  PUT  /api/profile             stores the learner's profile (JSON object, 32 KiB at most), 204
  POST /api/me/delete           body {"confirm": "ELIMINAR"}; deletes the account, 204

The lesson generator (docs/lesson-generator.md), off while /realopenenglish/anthropic-api-key is missing or "unset":
  POST /api/interest            body {"row": id} or {"text": "..."}, and the page's "gid" (without one, the request
                                shares one guest's limit with every other); reports an interest with no topic, or
                                {"topic", "unit"} the next week of a generated topic. {"on": false} when off;
                                otherwise {"on": true, "state", "key", ...}
  GET  /api/interest?id=...     the state of a reported interest, by the "id" its report answered: queued, running,
                                ready (with topic), declined, failed, capped, withdrawn, rejected, unknown
  GET  /api/admin/withdraw      the owner's signed link from the notification email: a page with one button
  POST /api/admin/withdraw      takes a generated topic off the site (signed; no x-roe header: the signature is
                                the proof)

Email (docs/email.md, backend/mail/api.py), off while /realopenenglish/mail-from is missing or "unset":
  GET|PUT /api/mail, PUT /api/mail/digest       the signed-in learner's choices and the weekly email's material
  /api/mail/confirm, /api/mail/unsubscribe, /api/mail/prefs   the signed links of the emails (no x-roe header)
The daily reminder by Web Push (backend/push.py, docs/pwa.md), off until PUSH_TABLE and the VAPID key exist:
  GET  /api/push/key, POST /api/push/subscribe, POST /api/push/unsubscribe
  and {"task": "reminders"}, invoked directly by the EventBridge schedule every fifteen minutes (never by URL).
Anonymous usage counts (backend/metrics.py, docs/metrics.md):
  POST /api/e                   the page's beacon (navigator.sendBeacon, so no x-roe header); always 204
  GET  /api/admin/metrics       the owner's dashboard (backend/dashboard.py): only for a signed-in account whose
                                verified email is in /realopenenglish/owner-emails; ?days=7|30|90|365&by=day|week
"""
import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid

import dashboard
import interest
import mail.api
import mail.prefs
from mail.config import MailConfig
import push
import metrics

SESSION_COOKIE = "roe_session"   # HttpOnly, signed session
HINT_COOKIE = "roe_logged_in"    # readable by the page: only says a session exists
FLOW_COOKIE = "roe_flow"         # protects the OAuth round trip
SESSION_TTL = 30 * 24 * 3600
FLOW_TTL = 600
PROFILE_MAX = 32 * 1024
# Profile writes per account. The page saves 400 ms after a change, so a learner tapping through a class writes a few
# times a minute; a script writing 32 KiB 30 times a second cost about US$ 2 an hour (tester sec, S-7).
PROFILE_PER_MINUTE = 30
PROFILE_PER_DAY = 1500
JSON_MAX = 64 * 1024            # the most a JSON body may be (the profile, the largest, is 32 KiB at most)
JSON_DEPTH = 32                 # nesting levels a JSON body may have (the page's profile has six)
SSM_PREFIX = os.environ.get("SSM_PREFIX", "/realopenenglish")
CONFIG_TTL = 300
SSM_BATCH = 10   # the most names one SSM GetParameters call accepts (more is a ValidationException)
# Lesson generator: what the API enforces before anything is queued (the worker enforces the spend cap too).
MONTHLY_CAP_USD = 50.0          # the owner's cap, as in generator/worker.py (US$ 50 since 5 Dec 2026)
START_MARGIN_USD = 2.0          # a week of a topic in use starts only while the month has at least this much left
# A new topic starts only while the month has this much left: the rest is kept for the next weeks of the topics learners
# already have (the coordinator's decision of 8 Dec 2026, tester sec S-2: a stranger's new topics could spend the month's
# cap in two days). Weeks keep US$ 13 after new topics stop (48 - 35): at most US$ 2 a week, six weeks at least; about
# thirteen at the US$ 0.85-1.05 a week of the recorded runs (docs/lesson-generator.md, "Spend").
NEW_TOPIC_RESERVE_USD = 15.0
LIMIT_PER_IP_HOUR = 6
LIMIT_PER_GUEST_DAY = 4         # per guest id; requests without one share one guest's limit
LIMIT_NEW_PER_DAY = 25          # new interests queued per day, for everyone together
LIMIT_WEEKS_PER_TOPIC_DAY = 1   # new weeks of one generated topic started per day: a learner needs one a week
LIMIT_WEEKS_PER_DAY = 10        # new weeks started per day, every generated topic together
COUNTER_TTL = 3 * 24 * 3600
KEY_OFF = ("", "unset")
NUDGE_AFTER = 3600
RETRY_AFTER = 3600              # a failed request may be reported again after this long


class Config:
    def __init__(self, base_url, session_key, client_id="", client_secret="", origin_secret="",
                 auth_url="https://accounts.google.com/o/oauth2/v2/auth",
                 token_url="https://oauth2.googleapis.com/token",
                 userinfo_url="https://openidconnect.googleapis.com/v1/userinfo", generator_on=False, mail=None,
                 vapid_key="", vapid_subject="", owners=""):
        self.base_url = base_url.rstrip("/")
        self.session_key = session_key if isinstance(session_key, bytes) else session_key.encode()
        self.client_id, self.client_secret, self.origin_secret = client_id, client_secret, origin_secret
        self.auth_url, self.token_url, self.userinfo_url = auth_url, token_url, userinfo_url
        self.generator_on = generator_on   # only whether a key is stored; the key itself is never kept here
        m = mail or {}
        self.mail = MailConfig(self.base_url, self.session_key, m.get("mail-from", ""), m.get("owner-email", ""),
                               m.get("mail-reply-to", ""))
        self.vapid_key = vapid_key          # the daily reminder's signing key (backend/push.py); "" while not set up
        self.vapid_subject = vapid_subject or self.base_url
        # Who may see the metrics: verified Google emails, separated by commas or spaces (SSM owner-emails).
        self.owners = frozenset(x.lower() for x in re.split(r"[\s,]+", owners or "") if "@" in x)

    @property
    def google_enabled(self):
        return bool(self.client_id and self.client_secret)

    @property
    def secure(self):
        return self.base_url.startswith("https://")


_cached = (0.0, None)


def load_config():
    """Reads the configuration from SSM Parameter Store, cached for a few minutes."""
    global _cached
    if _cached[1] is not None and time.time() - _cached[0] < CONFIG_TTL:
        return _cached[1]
    import boto3
    names = ["public-base-url", "session-key", "google-client-id", "google-client-secret", "anthropic-api-key",
             "mail-from", "owner-email", "mail-reply-to", "vapid-private-key", "vapid-subject",
             "owner-emails"]
    ssm, p = boto3.client("ssm"), {}
    for i in range(0, len(names), SSM_BATCH):   # GetParameters takes at most 10 names a call
        got = ssm.get_parameters(Names=[f"{SSM_PREFIX}/{n}" for n in names[i:i + SSM_BATCH]], WithDecryption=True)
        p.update({x["Name"].rsplit("/", 1)[1]: x["Value"] for x in got["Parameters"]})
    cfg = Config(p["public-base-url"], p["session-key"], p.get("google-client-id", ""),
                 p.get("google-client-secret", ""), os.environ.get("ORIGIN_SECRET", ""),
                 generator_on=p.pop("anthropic-api-key", "").strip() not in KEY_OFF, mail=p,
                 vapid_key=p.get("vapid-private-key", ""), vapid_subject=p.get("vapid-subject", ""),
                 owners=p.get("owner-emails", ""))
    _cached = (time.time(), cfg)
    return cfg


class DynamoStore:
    def __init__(self, table_name):
        import boto3
        self.table = boto3.resource("dynamodb").Table(table_name)

    def get(self, pk):
        return self.table.get_item(Key={"pk": pk}, ConsistentRead=True).get("Item")

    def put(self, item, only_if_absent=False):
        """Returns False when only_if_absent is set and the item already exists."""
        from botocore.exceptions import ClientError
        try:
            if only_if_absent:
                self.table.put_item(Item=item, ConditionExpression="attribute_not_exists(pk)")
            else:
                self.table.put_item(Item=item)
            return True
        except ClientError as e:
            if e.response["Error"]["Code"] == "ConditionalCheckFailedException":
                return False
            raise

    def delete(self, pk):
        self.table.delete_item(Key={"pk": pk})

    def add(self, pk, field, amount=1, ttl=None):
        """Atomically adds to a number and returns the new value (a counter for rate limits)."""
        expr, values = "ADD #f :n", {":n": amount}
        if ttl:
            expr += " SET #t = if_not_exists(#t, :t)"
            values[":t"] = ttl
        got = self.table.update_item(Key={"pk": pk}, UpdateExpression=expr, ExpressionAttributeValues=values,
                                     ExpressionAttributeNames={"#f": field, **({"#t": "ttl"} if ttl else {})},
                                     ReturnValues="UPDATED_NEW")
        return got["Attributes"][field]


class SqsQueue:
    """Where the API leaves work for the generator worker (backend/generator/worker.py)."""
    def __init__(self, url):
        self.url = url

    def enqueue(self, message):
        import boto3
        boto3.client("sqs").send_message(QueueUrl=self.url, MessageBody=json.dumps(message))


def _http(url, form=None, bearer=None):
    """POSTs a form or GETs with a bearer token; returns the decoded JSON body."""
    data = urllib.parse.urlencode(form).encode() if form is not None else None
    req = urllib.request.Request(url, data=data)
    if bearer:
        req.add_header("Authorization", f"Bearer {bearer}")
    with urllib.request.urlopen(req, timeout=10) as r:
        return json.loads(r.read())


# ---------- signed tokens (HS256 JWT) ----------
def _b64(b):
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def _unb64(s):
    return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))


def sign(claims, key, aud, ttl):
    body = dict(claims, aud=aud, exp=int(time.time()) + ttl)
    head = _b64(b'{"alg":"HS256","typ":"JWT"}') + "." + _b64(json.dumps(body, separators=(",", ":")).encode())
    return head + "." + _b64(hmac.new(key, head.encode(), hashlib.sha256).digest())


def verify(token, key, aud):
    """Returns the claims, or None when the token is malformed, forged, expired or for another audience."""
    try:
        head, _, sig = token.rpartition(".")
        want = hmac.new(key, head.encode(), hashlib.sha256).digest()
        if not head or not hmac.compare_digest(want, _unb64(sig)):
            return None
        claims = json.loads(_unb64(head.split(".")[1]))
        if claims.get("aud") != aud or int(claims.get("exp", 0)) < time.time():
            return None
        return claims
    except (ValueError, TypeError, IndexError):
        return None


# ---------- responses ----------
def _cookie(cfg, name, value, ttl, http_only=True, path="/"):
    c = f"{name}={value}; Path={path}; Max-Age={ttl}; SameSite=Lax"
    return c + ("; HttpOnly" if http_only else "") + ("; Secure" if cfg.secure else "")


def _session_cookies(cfg, token, ttl):
    return [_cookie(cfg, SESSION_COOKIE, token, ttl), _cookie(cfg, HINT_COOKIE, "1" if ttl else "", ttl, http_only=False)]


def _resp(status, body=None, headers=None, cookies=None):
    h = {"cache-control": "no-store"}
    out = {"statusCode": status, "headers": h}
    if body is not None:
        h["content-type"] = "application/json; charset=utf-8"
        out["body"] = json.dumps(body, ensure_ascii=False)
    h.update(headers or {})
    if cookies:
        out["cookies"] = cookies
    return out


def _redirect(url, cookies=None):
    return _resp(302, headers={"location": url}, cookies=cookies)


def _cookies_of(event):
    jar = {}
    for c in event.get("cookies") or []:
        k, _, v = c.partition("=")
        jar[k.strip()] = v.strip()
    return jar


def _raw_body(event):
    """The request's body as text. ValueError (binascii.Error) for a base64 body that is not base64."""
    raw = event.get("body") or ""
    if event.get("isBase64Encoded"):
        raw = base64.b64decode(raw).decode("utf-8", "replace")
    return raw


def _too_deep(raw, limit):
    """True when the JSON text nests arrays and objects deeper than `limit` (what is inside strings is skipped). One
    pass over the text, so "[[[[..." is refused before a parser recurses into it."""
    if raw.count("[") + raw.count("{") <= limit:
        return False
    depth, in_str, esc = 0, False, False
    for c in raw:
        if in_str:
            if esc:
                esc = False
            elif c == "\\":
                esc = True
            elif c == '"':
                in_str = False
        elif c == '"':
            in_str = True
        elif c in "[{":
            depth += 1
            if depth > limit:
                return True
        elif c in "]}":
            depth -= 1
    return False


def _parse_json(raw):
    """A JSON body, or ValueError when it is not JSON, is too large or nests too deep: every caller answers 400, and a
    malformed request never reaches the parser's recursion limit, which ended the function (502; tester sec, S-6)."""
    if len(raw) > JSON_MAX or _too_deep(raw, JSON_DEPTH):
        raise ValueError("the body is too large or nested too deep")
    try:
        return json.loads(raw)
    except RecursionError as e:
        raise ValueError("the body is nested too deep") from e


def _body_json(event):
    raw = _raw_body(event)
    return raw, _parse_json(raw)


def _same(a, b):
    """A constant-time comparison of two texts that is never an error: compare_digest refuses str with characters
    outside ASCII (a TypeError), which anyone could send in a query or a header."""
    return hmac.compare_digest(str(a).encode(), str(b).encode())


# ---------- routes ----------
NEXT_ALLOWED = ("/api/admin/metrics",)   # where a login may return to besides the page itself


def _start(cfg, event=None):
    if not cfg.google_enabled:
        return _redirect(cfg.base_url + "/?login=off")
    nxt = ((event or {}).get("queryStringParameters") or {}).get("next", "")
    state, verifier = secrets.token_urlsafe(32), secrets.token_urlsafe(48)
    challenge = _b64(hashlib.sha256(verifier.encode()).digest())
    q = urllib.parse.urlencode({
        "response_type": "code", "client_id": cfg.client_id,
        "redirect_uri": cfg.base_url + "/auth/google/callback", "scope": "openid email profile",
        "state": state, "code_challenge": challenge, "code_challenge_method": "S256", "prompt": "select_account"})
    claims = {"state": state, "verifier": verifier}
    if nxt in NEXT_ALLOWED:
        claims["next"] = nxt
    flow = sign(claims, cfg.session_key, "flow", FLOW_TTL)
    return _redirect(f"{cfg.auth_url}?{q}", [_cookie(cfg, FLOW_COOKIE, flow, FLOW_TTL, path="/auth")])


def _callback(event, cfg, store, http):
    fail = _redirect(cfg.base_url + "/?login=error", [_cookie(cfg, FLOW_COOKIE, "", 0, path="/auth")])
    q = event.get("queryStringParameters") or {}
    flow = verify(_cookies_of(event).get(FLOW_COOKIE, ""), cfg.session_key, "flow")
    code, state = q.get("code"), q.get("state")
    if not (cfg.google_enabled and flow and code and state and _same(state, flow["state"])):
        return fail
    try:
        tok = http(cfg.token_url, form={
            "grant_type": "authorization_code", "code": code, "redirect_uri": cfg.base_url + "/auth/google/callback",
            "client_id": cfg.client_id, "client_secret": cfg.client_secret, "code_verifier": flow["verifier"]})
        info = http(cfg.userinfo_url, bearer=tok["access_token"])
        sub = str(info["sub"])
    except (urllib.error.URLError, KeyError, ValueError, TimeoutError):
        return fail
    name = (info.get("given_name") or info.get("name") or "").strip()[:60]
    email = info.get("email") if info.get("email_verified") is True else None

    ident = store.get(f"google#{sub}")
    if not ident:
        account_id = str(uuid.uuid4())
        if store.put({"pk": f"google#{sub}", "account": account_id}, only_if_absent=True):
            store.put({"pk": f"acct#{account_id}", "google_sub": sub, "name": name, "email": email,
                       "created": int(time.time())})
        else:  # two logins raced: the other one created it
            account_id = store.get(f"google#{sub}")["account"]
    else:
        account_id = ident["account"]
    # sid: two sign-ins in the same second are two sessions, each ended on its own (_logout).
    session = sign({"sub": account_id, "sid": secrets.token_urlsafe(9)}, cfg.session_key, "web", SESSION_TTL)
    back = flow.get("next") if flow.get("next") in NEXT_ALLOWED else "/"
    return _redirect(cfg.base_url + back, _session_cookies(cfg, session, SESSION_TTL) +
                     [_cookie(cfg, FLOW_COOKIE, "", 0, path="/auth")])


# ---------- lesson generator ----------
def _hash(cfg, text):
    """The key of a rate-limit counter for an address or a guest id: an HMAC with the session key, so the stored key
    cannot be tested against an address without that key (a plain hash of an IPv4 address is undone in minutes)."""
    return hmac.new(cfg.session_key, b"limit|" + str(text).encode(), hashlib.sha256).hexdigest()[:20]


_client_ip = metrics.viewer_address   # the address CloudFront saw, never one the client wrote (for every per-IP limit)


def _guest(body):
    """The guest id the page sends (js/app/generated.js, guestId). Every request without one is counted as one and the
    same guest: leaving it out never skips the per-guest limit."""
    gid = body.get("gid")
    return gid[:64] if isinstance(gid, str) and gid.strip() else "-"


def _over_limits(cfg, store, headers, event, body, now):
    """Counts the request for its address (this hour) and its guest (this day); True when either is past its limit."""
    gm, ttl = time.gmtime(now), now + COUNTER_TTL
    if store.add(f"rl#ip#{_hash(cfg, _client_ip(headers, event))}#{time.strftime('%Y%m%d%H', gm)}", "n", 1, ttl) > LIMIT_PER_IP_HOUR:
        return True
    return store.add(f"rl#gid#{_hash(cfg, _guest(body))}#{time.strftime('%Y%m%d', gm)}", "n", 1, ttl) > LIMIT_PER_GUEST_DAY


def _weeks_full(store, topic, now):
    """Counts a new week of a generated topic for that topic and for every topic together, this day; True when either is
    past its limit. Checked in that order, so a topic already at its limit never uses up everyone's."""
    day, ttl = time.strftime("%Y%m%d", time.gmtime(now)), now + COUNTER_TTL
    return (store.add(f"rl#weeks#{topic}#{day}", "n", 1, ttl) > LIMIT_WEEKS_PER_TOPIC_DAY
            or store.add(f"rl#weeks#{day}", "n", 1, ttl) > LIMIT_WEEKS_PER_DAY)


def _month_spend(store):
    item = store.get("spend#" + time.strftime("%Y-%m", time.gmtime()))
    return float(item.get("usd", 0)) if item else 0.0


STATES = ("queued", "running", "ready", "declined", "failed", "failed-review", "capped", "withdrawn")


def request_id(cfg, key):
    """The id GET /api/interest asks a request's state by: an HMAC of its key with the session key, then the key. Only
    its report (POST /api/interest) hands it out, so nobody learns what someone else typed, or that it was refused, by
    guessing words (tester sec, S-10)."""
    return interest.sign(cfg.session_key, "request", key)[:32] + "." + key


def _key_of(cfg, rid):
    """The request key of an id from request_id, or None when it is not one."""
    sig, _, key = rid.partition(".")
    return key if key and len(key) <= 80 and interest.verify(cfg.session_key, sig, "request", key, size=32) else None


def _interest_state(cfg, store, item):
    """A request's state as the page sees it. Once the worker has linked it to a topic, the topic's state wins."""
    key = item["pk"].split("#", 1)[1]
    if item.get("unit"):   # a unit of a generated topic: its job's state
        job = store.get(f"gen#{item['topic']}#u{item['unit']}") or {}
        state = job.get("state", item.get("state", "queued"))
        return {"on": True, "state": state if state in STATES else "running", "key": key, "id": request_id(cfg, key),
                "topic": item["topic"], "unit": item["unit"]}
    out = {"on": True, "state": item.get("state", "queued"), "key": key, "id": request_id(cfg, key)}
    if item.get("label"):
        out["label"] = item["label"]
    topic = item.get("topic")
    if topic:
        job = store.get("gen#" + topic) or {}
        out["topic"] = topic
        out["state"] = job.get("state", out["state"])
        if job.get("name_es"):
            out["name_es"] = job["name_es"]
    if out["state"] not in STATES:
        out["state"] = "running"
    if out["state"] != "ready":
        out.pop("topic", None)
    return out


def _retryable(store, item, now):
    """A request whose request or topic failed, at least RETRY_AFTER ago, or whose topic the owner approved to be
    written again under the current rules (interest.stale): a new report may start it again. So may one that waited
    at the month's cap or past the new topics' share of it (`capped`, the request or its topic): the check that follows
    decides, and the worker takes its topic up where it stopped (generator/worker.py, screen)."""
    if item.get("state") == "capped":
        return True
    if item.get("state") == "failed":
        return now - int(item.get("updated", now)) > RETRY_AFTER
    job = store.get("gen#" + item["topic"]) if item.get("topic") else None
    if interest.stale(job) or (job or {}).get("state") == "capped":
        return True
    return bool(job) and job.get("state") == "failed" and now - int(job.get("updated", now)) > RETRY_AFTER


def _nudge(store, queue, item):
    """Work that stopped (the key was missing or failing, a worker timed out) is queued again, at most once an hour."""
    now = int(time.time())
    if item.get("unit"):   # a week of a generated topic: its message, or its job, is sent again
        key = f"{item['topic']}#u{item['unit']}"
        job = store.get("gen#" + key)
        if job is None and now - int(item.get("updated", now)) > NUDGE_AFTER:
            store.put(dict(item, updated=now))
            queue.enqueue({"unit": item["unit"], "topic": item["topic"]})
        elif job and job.get("state") == "running" and now - int(job.get("updated", now)) > NUDGE_AFTER:
            store.put(dict(job, updated=now))
            queue.enqueue({"job": key})
        return
    if item.get("state") == "queued" and now - int(item.get("updated", now)) > NUDGE_AFTER:
        store.put(dict(item, updated=now))
        queue.enqueue({"key": item["pk"].split("#", 1)[1]})
    elif item.get("topic"):
        job = store.get("gen#" + item["topic"])
        if job and job.get("state") == "running" and now - int(job.get("updated", now)) > NUDGE_AFTER:
            store.put(dict(job, updated=now))
            queue.enqueue({"job": item["topic"]})


GEN_TOPIC_RE = re.compile(r"gen-[a-z0-9]+(-[a-z0-9]+)*")
UNIT_TRIES, UNIT_BUDGET_USD, UNIT_RETRY_USD = 2, 2.0, 1.0   # as in generator/units.py


def _report_unit(event, cfg, store, queue, headers, body):
    """A learner of a generated topic reached the unit before `unit` (docs/lesson-generator.md, "Past session 3"): the
    lowest unit of the topic strand not published yet, up to that one, is written, one unit ahead of the furthest
    learner. The same limits as any request: per IP and guest, the month's cap; a unit that failed starts again an
    hour later, when a learner reports it again. A unit never started counts against its topic's day and everyone's
    (LIMIT_WEEKS_PER_TOPIC_DAY, LIMIT_WEEKS_PER_DAY): a topic goes at most one week further a day, as fast as a learner
    can need it, so nobody can walk a topic to week 12 and spend the month's cap on it."""
    topic, unit = body.get("topic"), body.get("unit")
    if (not isinstance(topic, str) or len(topic) > 60 or not GEN_TOPIC_RE.fullmatch(topic) or not isinstance(unit, int)
            or isinstance(unit, bool) or not 3 <= unit <= 12):
        return _resp(200, {"on": True, "state": "rejected"})
    cat = store.get("gencat")
    entry = next((t for t in json.loads(cat["topics"]) if t.get("id") == topic), None) if cat and cat.get("topics") else None
    if entry is None:
        return _resp(200, {"on": True, "state": "unknown"})
    have = set(entry.get("lessons") or [])
    todo = [u for u in range(3, unit + 1) if not {13 + 4 * (u - 3), 15 + 4 * (u - 3)} <= have]
    if not todo:
        return _resp(200, {"on": True, "state": "ready", "topic": topic, "unit": unit})
    now = int(time.time())
    if _over_limits(cfg, store, headers, event, body, now):
        return _resp(429, {"on": True, "state": "busy"})
    u = todo[0]
    key = f"unit:{topic}:{u}"
    known, job = store.get("req#" + key), store.get(f"gen#{topic}#u{u}")
    # As the worker decides (generator/units.py, start_unit): a unit that failed starts again an hour later, while it
    # has tries and budget left.
    state, spent = (job or {}).get("state"), float((job or {}).get("cost", 0)) + float((job or {}).get("earlier_cost", 0))
    again = (job is None and known is None) or state in ("capped", "ready") or (
        state in ("failed", "failed-review") and now - int(job.get("updated", now)) > RETRY_AFTER
        and int(job.get("tries", 1)) < UNIT_TRIES and spent <= UNIT_BUDGET_USD - UNIT_RETRY_USD)
    if known and not again:
        _nudge(store, queue, known)
        return _resp(200, _interest_state(cfg, store, known))
    if _month_spend(store) > MONTHLY_CAP_USD - START_MARGIN_USD:
        return _resp(200, {"on": True, "state": "capped", "topic": topic, "unit": u})
    # A week that failed or waited at the cap starts again outside the day's limits: its tries and budget bound it.
    if (job is None or state == "ready") and _weeks_full(store, topic, now):
        return _resp(200, {"on": True, "state": "busy", "topic": topic, "unit": u})
    item = {"pk": "req#" + key, "state": "queued", "topic": topic, "unit": u, "created": now, "updated": now}
    store.put(item)
    queue.enqueue({"unit": u, "topic": topic})
    return _resp(200, {"on": True, "state": "queued", "key": key, "id": request_id(cfg, key), "topic": topic, "unit": u})


def _report_interest(event, cfg, store, queue, headers, body):
    if not cfg.generator_on:
        return _resp(200, {"on": False})
    if not isinstance(body, dict):
        return _resp(400, {"error": "invalid_body"})
    if "unit" in body:
        return _report_unit(event, cfg, store, queue, headers, body)
    key, label = interest.request_key(text=body.get("text") if "row" not in body else None, row=body.get("row"))
    if key is None:
        return _resp(200, {"on": True, "state": "rejected"})
    now = int(time.time())
    day, ttl = time.strftime("%Y%m%d", time.gmtime(now)), now + COUNTER_TTL
    if _over_limits(cfg, store, headers, event, body, now):
        return _resp(429, {"on": True, "state": "busy"})
    known = store.get("req#" + key)
    if known and not _retryable(store, known, now):
        _nudge(store, queue, known)
        return _resp(200, _interest_state(cfg, store, known))
    if _month_spend(store) > MONTHLY_CAP_USD - NEW_TOPIC_RESERVE_USD:   # the rest of the month is for weeks (above)
        return _resp(200, {"on": True, "state": "capped"})
    if store.add(f"rl#new#{day}", "n", 1, ttl) > LIMIT_NEW_PER_DAY:
        return _resp(200, {"on": True, "state": "capped"})
    item = {"pk": "req#" + key, "state": "queued", "created": now, "updated": now}
    if label:
        item["label"] = label
    # The broad topic the learner's words went to ("marketing digital" in the office topic): the screening call
    # does not take it for "the same topic", so a topic of their own is written (docs/lesson-generator.md).
    near = body.get("near")
    if isinstance(near, str) and interest.ROW_RE.fullmatch(near) and len(near) <= 40 and not key.startswith("row:"):
        item["near"] = near
    if known:   # a request that failed more than an hour ago, or waited at the cap, starts again (and so does its topic)
        item.update(created=known.get("created", now), retries=int(known.get("retries", 0)) + 1)
        if known.get("topic") and interest.stale(store.get("gen#" + known["topic"])):
            item["regen"] = known["topic"]   # the worker writes that topic again, without screening the text
        store.put(item)
        queue.enqueue({"key": key})
        return _resp(200, _interest_state(cfg, store, item))
    if not store.put(item, only_if_absent=True):   # the same interest, reported at the same moment by someone else
        return _resp(200, _interest_state(cfg, store, store.get("req#" + key)))
    queue.enqueue({"key": key})
    return _resp(200, _interest_state(cfg, store, item))


def _interest_status(event, cfg, store, queue):
    """GET /api/interest?id=<request_id>. A page from before ids asks ?key=<the request key>: a week of a generated
    topic is still answered that way (a public topic and a week number, nothing a learner typed); for words or an
    interest row, which anyone could guess, the answer says nothing about them, and that page's next version reports
    the request again, which answers its state and its id."""
    if not cfg.generator_on:
        return _resp(200, {"on": False})
    q = event.get("queryStringParameters") or {}
    rid, key = q.get("id"), q.get("key")
    if isinstance(rid, str) and rid:
        key = _key_of(cfg, rid)
    elif isinstance(key, str) and key and not key.startswith("unit:"):
        return _resp(200, {"on": True, "state": "running"})
    item = store.get("req#" + key) if isinstance(key, str) and 0 < len(key) <= 80 else None
    if item:
        _nudge(store, queue, item)
    return _resp(200, _interest_state(cfg, store, item) if item else {"on": True, "state": "unknown"})


def _page(status, title, body):
    html = ('<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex">'
            '<meta name="viewport" content="width=device-width,initial-scale=1"><title>' + _esc(title) + '</title>'
            '<style>body{font:18px system-ui,sans-serif;margin:2rem auto;max-width:30rem;padding:0 1rem}'
            'button{font:inherit;padding:.8rem 1.2rem;border-radius:.6rem;border:0;background:#b3261e;color:#fff}</style>'
            '</head><body><h1>' + _esc(title) + '</h1>' + body + '</body></html>')
    return {"statusCode": status, "headers": {"cache-control": "no-store", "content-type": "text/html; charset=utf-8",
                                              "referrer-policy": "no-referrer", "x-frame-options": "DENY"}, "body": html}


def _esc(s):
    return str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


def _withdraw(event, cfg, queue, method):
    if method == "GET":
        fields = event.get("queryStringParameters") or {}
    else:
        try:
            fields = dict(urllib.parse.parse_qsl(_raw_body(event)))
        except ValueError:
            fields = {}
    topic, exp, sig = str(fields.get("topic", "")), str(fields.get("exp", "")), str(fields.get("sig", ""))
    # exp: ASCII digits, as many as a time has ("²".isdigit() is True, and 5000 digits are past int()'s limit).
    ok = (re.fullmatch(r"gen-[a-z0-9]+(-[a-z0-9]+)*", topic) and re.fullmatch(r"[0-9]{1,12}", exp) and int(exp) > time.time()
          and interest.verify(cfg.session_key, sig, "withdraw", topic, exp))
    if not ok:
        return _page(403, "Enlace no válido", "<p>El enlace venció o no es correcto. Usa el comando del correo.</p>")
    if method == "GET":   # a mail scanner that opens the link only sees this page; the button does the work
        hidden = "".join(f'<input type="hidden" name="{k}" value="{_esc(v)}">' for k, v in
                         (("topic", topic), ("exp", exp), ("sig", sig)))
        return _page(200, "Retirar un tema generado",
                     f"<p>El tema <b>{_esc(topic)}</b> sale del sitio. Quien lo tenía sigue con su clase general.</p>"
                     f'<form method="post">{hidden}<button type="submit">Retirar este tema</button></form>')
    queue.enqueue({"action": "withdraw", "topic": topic})
    return _page(200, "Listo", f"<p>El tema <b>{_esc(topic)}</b> sale del sitio en menos de un minuto.</p>")


def _wait_for_mail(event, cfg, store, out):
    """A signed-in learner who asked for the "your topic is ready" email is remembered as waiting for this interest."""
    if not cfg.mail.on or out.get("statusCode") != 200:
        return
    body = json.loads(out.get("body") or "{}")
    acct = _account(event, cfg, store)
    if acct and body.get("key") and body.get("state") in ("queued", "running"):
        req = store.get("req#" + body["key"]) or {}
        mail.api.remember_waiting(store, acct["pk"].split("#", 1)[1], body["key"], req.get("topic"))


def _profile_busy(cfg, store, account_id, now):
    """Counts a profile write of this account in its minute and its day; True past either limit (the answer is 429 and
    the page sends the profile again a minute later). Keyed like every limit, never by the account's own id."""
    gm, who = time.gmtime(now), _hash(cfg, "acct|" + account_id)
    return (store.add(f"rl#prof#{who}#{time.strftime('%Y%m%d%H%M', gm)}", "n", 1, now + 3600) > PROFILE_PER_MINUTE
            or store.add(f"rl#prof#{who}#{time.strftime('%Y%m%d', gm)}", "n", 1, now + COUNTER_TTL) > PROFILE_PER_DAY)


def _token_id(token):
    return hashlib.sha256(token.encode()).hexdigest()[:32]


def _session(event, cfg, store):
    """The session's claims, or None when its token is missing, forged, expired, or ended by «Cerrar sesión»."""
    token = _cookies_of(event).get(SESSION_COOKIE, "")
    s = verify(token, cfg.session_key, "web")
    return s if s and store.get("out#" + _token_id(token)) is None else None


def _logout(event, cfg, store):
    """«Cerrar sesión» ends the session here too, not only on the phone (tester sec, S-12): its token is marked as ended
    until it would have expired anyway (then DynamoDB deletes the mark). Only that token: the learner's other phones
    stay signed in."""
    token = _cookies_of(event).get(SESSION_COOKIE, "")
    s = verify(token, cfg.session_key, "web")
    if s:
        store.put({"pk": "out#" + _token_id(token), "ttl": int(s["exp"])})
    return _resp(204, cookies=_session_cookies(cfg, "", 0))


def _account(event, cfg, store):
    s = _session(event, cfg, store)
    return store.get(f"acct#{s['sub']}") if s else None


def _metrics_page(event, cfg, store, mstore):
    acct = _account(event, cfg, store)
    if not acct:
        return _redirect(cfg.base_url + "/auth/google/start?next=/api/admin/metrics")
    if not acct.get("email") or acct["email"].lower() not in cfg.owners:
        return _page(403, "Solo para el dueño", "<p>Esta página es solo para quien administra el sitio.</p>")
    q = event.get("queryStringParameters") or {}
    try:
        days = int(q.get("days", 30))
    except ValueError:
        days = 30
    now = time.time()
    today = metrics.chile_day(now)
    data = mstore.days(dashboard.window(today, metrics.RETENTION_DAYS)) if mstore else {}
    m = dashboard.model(data, today, days, q.get("by", "day"), spend_usd=_month_spend(store), cap_usd=MONTHLY_CAP_USD,
                        ready=mstore is not None)
    out = _page(200, "", "")
    out["body"] = dashboard.render(m)
    out["headers"]["content-security-policy"] = ("default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; "
                                                 "base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
    return out


def _count_interest(mstore, resp):
    try:
        state = json.loads(resp.get("body") or "{}").get("state")
    except ValueError:
        return
    if state in metrics.GEN_REQ_STATES:
        metrics.count(mstore, {f"gen_req|state={state}": 1}, time.time())


_NO_METRICS = object()


def _when(text):
    """The moment of a scheduled run: the event's own time (EventBridge sends it), else now."""
    import datetime as dt
    try:
        return dt.datetime.fromisoformat(str(text).replace("Z", "+00:00")).astimezone(dt.timezone.utc)
    except ValueError:
        return dt.datetime.now(dt.timezone.utc)


def _push_store():
    name = os.environ.get("PUSH_TABLE", "")
    return push.DynamoPushStore(name) if name else None


def handler(event, context=None, store=None, cfg=None, http=_http, queue=None, mailer=None, push_store=None,
            mstore=_NO_METRICS):
    cfg = cfg or load_config()
    mstore = metrics.table_from_env() if mstore is _NO_METRICS else mstore
    # The reminders' schedule invokes the function directly; a request through the function URL always has a
    # requestContext, so no one on the internet can start a run.
    if "requestContext" not in event and event.get("task") == "reminders":
        when = _when(event.get("time"))
        return push.run(push_store or _push_store(), cfg, when)
    store = store or DynamoStore(os.environ["TABLE"])
    queue = queue or SqsQueue(os.environ.get("QUEUE_URL", ""))
    headers = {k.lower(): v for k, v in (event.get("headers") or {}).items()}
    # Only CloudFront knows the origin secret. With no secret configured nothing is let through (fail closed).
    if not cfg.origin_secret or not _same(headers.get("x-origin-verify", ""), cfg.origin_secret):
        return _resp(403, {"error": "forbidden"})
    method = event.get("requestContext", {}).get("http", {}).get("method", "GET")
    path = event.get("rawPath", "/")
    if (method, path) == ("POST", "/api/e"):   # sendBeacon cannot add the x-roe header; it changes nothing but counts
        return metrics.beacon(event, headers, mstore, cfg.session_key, time.time())
    if path == "/api/admin/withdraw" and method in ("GET", "POST"):
        return _withdraw(event, cfg, queue, method)   # signed by the worker; no x-roe header from an email link
    if path in mail.api.SIGNED and method in ("GET", "POST"):   # links in the emails: the signature is the proof
        return mail.api.signed(event, method, path, cfg.mail, store, mailer)
    # State-changing requests must come from the page itself: a custom header cannot be sent cross-site without CORS.
    if method not in ("GET", "HEAD") and headers.get("x-roe") != "1":
        return _resp(403, {"error": "forbidden"})
    clear = _session_cookies(cfg, "", 0)

    if (method, path) == ("GET", "/auth/providers"):
        return _resp(200, {"providers": ["google"] if cfg.google_enabled else []})
    if (method, path) == ("GET", "/auth/google/start"):
        return _start(cfg, event)
    if (method, path) == ("GET", "/auth/google/callback"):
        return _callback(event, cfg, store, http)
    if (method, path) == ("POST", "/auth/logout"):
        return _logout(event, cfg, store)

    if path.startswith("/api/push/"):
        body = None
        if method == "POST":
            try:
                _, body = _body_json(event)
            except ValueError:
                return _resp(400, {"error": "invalid_json"})
        got = push.handle(method, path, body, cfg, push_store or _push_store(),
                          lambda k: store.add(k, "n", 1, int(time.time()) + COUNTER_TTL),
                          _hash(cfg, _client_ip(headers, event)))
        return _resp(got[0], got[1])

    if (method, path) == ("GET", "/api/interest"):
        return _interest_status(event, cfg, store, queue)
    if (method, path) == ("POST", "/api/interest"):
        try:
            _, body = _body_json(event)
        except ValueError:
            return _resp(400, {"error": "invalid_json"})
        out = _report_interest(event, cfg, store, queue, headers, body)
        _wait_for_mail(event, cfg, store, out)
        _count_interest(mstore, out)
        return out
    if (method, path) == ("GET", "/api/admin/metrics"):
        return _metrics_page(event, cfg, store, mstore)

    if path in ("/api/me", "/api/profile", "/api/me/delete") + mail.api.SESSION:
        acct = _account(event, cfg, store)
        if not acct:
            return _resp(401, {"error": "unauthenticated"}, cookies=clear)
        account_id = acct["pk"].split("#", 1)[1]
        if path in mail.api.SESSION:
            if mailer is None and cfg.mail.on:
                from mail.ses import SesMailer
                mailer = SesMailer(cfg.mail)
            return mail.api.session(event, method, path, cfg.mail, store, mailer, acct, account_id, _resp)
        if (method, path) == ("GET", "/api/me"):
            profile = json.loads(acct["profile"]) if acct.get("profile") else None
            return _resp(200, {"account": {"id": account_id, "display_name": acct.get("name") or "",
                                           "email": acct.get("email")}, "profile": profile})
        try:
            raw = _raw_body(event)
            if (method, path) == ("PUT", "/api/profile") and len(raw.encode()) > PROFILE_MAX:
                return _resp(413, {"error": "too_large"})
            body = _parse_json(raw)
        except ValueError:
            return _resp(400, {"error": "invalid_json"})
        if (method, path) == ("PUT", "/api/profile"):
            if not isinstance(body, dict):
                return _resp(400, {"error": "invalid_profile"})
            if _profile_busy(cfg, store, account_id, int(time.time())):
                return _resp(429, {"error": "busy"})
            store.put(dict(acct, profile=json.dumps(body, ensure_ascii=False), updated=int(time.time())))
            return _resp(204)
        if (method, path) == ("POST", "/api/me/delete"):
            if not isinstance(body, dict) or body.get("confirm") != "ELIMINAR":
                return _resp(400, {"error": "confirm_required"})
            store.delete(f"google#{acct['google_sub']}")
            mail.prefs.forget(store, account_id)   # the email choices and address go too (docs/email.md)
            store.delete(acct["pk"])
            return _resp(204, cookies=clear)
    return _resp(404, {"error": "not_found"})

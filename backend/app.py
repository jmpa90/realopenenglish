"""Accounts and login for the site.

Google sign-in (OAuth 2.0 authorization code + PKCE), a cookie session and the learner's profile.
Same routes and cookie model as the web flow of the game's account service, on Lambda + DynamoDB.

Routes (all behind CloudFront, same origin as the page):
  GET  /auth/providers          {"providers": ["google"]} when Google credentials are configured
  GET  /auth/google/start       redirects to Google
  GET  /auth/google/callback    finishes the login, sets the session cookie, redirects to /
  POST /auth/logout             204
  GET  /api/me                  {"account": {...}, "profile": {...} | null} or 401
  PUT  /api/profile             stores the learner's profile (JSON object, 32 KiB at most), 204
  POST /api/me/delete           body {"confirm": "ELIMINAR"}; deletes the account, 204
"""
import base64
import hashlib
import hmac
import json
import os
import secrets
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid

SESSION_COOKIE = "roe_session"   # HttpOnly, signed session
HINT_COOKIE = "roe_logged_in"    # readable by the page: only says a session exists
FLOW_COOKIE = "roe_flow"         # protects the OAuth round trip
SESSION_TTL = 30 * 24 * 3600
FLOW_TTL = 600
PROFILE_MAX = 32 * 1024
SSM_PREFIX = os.environ.get("SSM_PREFIX", "/realopenenglish")
CONFIG_TTL = 300


class Config:
    def __init__(self, base_url, session_key, client_id="", client_secret="", origin_secret="",
                 auth_url="https://accounts.google.com/o/oauth2/v2/auth",
                 token_url="https://oauth2.googleapis.com/token",
                 userinfo_url="https://openidconnect.googleapis.com/v1/userinfo"):
        self.base_url = base_url.rstrip("/")
        self.session_key = session_key if isinstance(session_key, bytes) else session_key.encode()
        self.client_id, self.client_secret, self.origin_secret = client_id, client_secret, origin_secret
        self.auth_url, self.token_url, self.userinfo_url = auth_url, token_url, userinfo_url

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
    names = ["public-base-url", "session-key", "google-client-id", "google-client-secret"]
    got = boto3.client("ssm").get_parameters(Names=[f"{SSM_PREFIX}/{n}" for n in names], WithDecryption=True)
    p = {x["Name"].rsplit("/", 1)[1]: x["Value"] for x in got["Parameters"]}
    cfg = Config(p["public-base-url"], p["session-key"], p.get("google-client-id", ""),
                 p.get("google-client-secret", ""), os.environ.get("ORIGIN_SECRET", ""))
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


def _body_json(event):
    raw = event.get("body") or ""
    if event.get("isBase64Encoded"):
        raw = base64.b64decode(raw).decode("utf-8", "replace")
    return raw, json.loads(raw)


# ---------- routes ----------
def _start(cfg):
    if not cfg.google_enabled:
        return _redirect(cfg.base_url + "/?login=off")
    state, verifier = secrets.token_urlsafe(32), secrets.token_urlsafe(48)
    challenge = _b64(hashlib.sha256(verifier.encode()).digest())
    q = urllib.parse.urlencode({
        "response_type": "code", "client_id": cfg.client_id,
        "redirect_uri": cfg.base_url + "/auth/google/callback", "scope": "openid email profile",
        "state": state, "code_challenge": challenge, "code_challenge_method": "S256", "prompt": "select_account"})
    flow = sign({"state": state, "verifier": verifier}, cfg.session_key, "flow", FLOW_TTL)
    return _redirect(f"{cfg.auth_url}?{q}", [_cookie(cfg, FLOW_COOKIE, flow, FLOW_TTL, path="/auth")])


def _callback(event, cfg, store, http):
    fail = _redirect(cfg.base_url + "/?login=error", [_cookie(cfg, FLOW_COOKIE, "", 0, path="/auth")])
    q = event.get("queryStringParameters") or {}
    flow = verify(_cookies_of(event).get(FLOW_COOKIE, ""), cfg.session_key, "flow")
    code, state = q.get("code"), q.get("state")
    if not (cfg.google_enabled and flow and code and state and hmac.compare_digest(state, flow["state"])):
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
    session = sign({"sub": account_id}, cfg.session_key, "web", SESSION_TTL)
    return _redirect(cfg.base_url + "/", _session_cookies(cfg, session, SESSION_TTL) +
                     [_cookie(cfg, FLOW_COOKIE, "", 0, path="/auth")])


def _account(event, cfg, store):
    s = verify(_cookies_of(event).get(SESSION_COOKIE, ""), cfg.session_key, "web")
    return store.get(f"acct#{s['sub']}") if s else None


def handler(event, context=None, store=None, cfg=None, http=_http):
    cfg = cfg or load_config()
    store = store or DynamoStore(os.environ["TABLE"])
    headers = {k.lower(): v for k, v in (event.get("headers") or {}).items()}
    if cfg.origin_secret and not hmac.compare_digest(headers.get("x-origin-verify", ""), cfg.origin_secret):
        return _resp(403, {"error": "forbidden"})
    method = event.get("requestContext", {}).get("http", {}).get("method", "GET")
    path = event.get("rawPath", "/")
    # State-changing requests must come from the page itself: a custom header cannot be sent cross-site without CORS.
    if method not in ("GET", "HEAD") and headers.get("x-roe") != "1":
        return _resp(403, {"error": "forbidden"})
    clear = _session_cookies(cfg, "", 0)

    if (method, path) == ("GET", "/auth/providers"):
        return _resp(200, {"providers": ["google"] if cfg.google_enabled else []})
    if (method, path) == ("GET", "/auth/google/start"):
        return _start(cfg)
    if (method, path) == ("GET", "/auth/google/callback"):
        return _callback(event, cfg, store, http)
    if (method, path) == ("POST", "/auth/logout"):
        return _resp(204, cookies=clear)

    if path in ("/api/me", "/api/profile", "/api/me/delete"):
        acct = _account(event, cfg, store)
        if not acct:
            return _resp(401, {"error": "unauthenticated"}, cookies=clear)
        account_id = acct["pk"].split("#", 1)[1]
        if (method, path) == ("GET", "/api/me"):
            profile = json.loads(acct["profile"]) if acct.get("profile") else None
            return _resp(200, {"account": {"id": account_id, "display_name": acct.get("name") or "",
                                           "email": acct.get("email")}, "profile": profile})
        try:
            raw, body = _body_json(event)
        except ValueError:
            return _resp(400, {"error": "invalid_json"})
        if (method, path) == ("PUT", "/api/profile"):
            if len(raw.encode()) > PROFILE_MAX:
                return _resp(413, {"error": "too_large"})
            if not isinstance(body, dict):
                return _resp(400, {"error": "invalid_profile"})
            store.put(dict(acct, profile=json.dumps(body, ensure_ascii=False), updated=int(time.time())))
            return _resp(204)
        if (method, path) == ("POST", "/api/me/delete"):
            if not isinstance(body, dict) or body.get("confirm") != "ELIMINAR":
                return _resp(400, {"error": "confirm_required"})
            store.delete(f"google#{acct['google_sub']}")
            store.delete(acct["pk"])
            return _resp(204, cookies=clear)
    return _resp(404, {"error": "not_found"})

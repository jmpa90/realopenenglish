"""The /api/mail/* routes of the API Lambda (backend/app.py hands them over). docs/email.md has the flows.

Signed in (the session cookie; x-roe header on writes, like every other write of the page):
  GET  /api/mail          {"on": false} while email is off; else {"on", "email", "state", "lists"}
  PUT  /api/mail          {"lists": {"weekly", "ready", "news"}}: saves; the first "yes" sends the confirmation
  PUT  /api/mail/digest   {"ph": [{"en", "es", "say", "a"}], "days", "name"}: the weekly email's material
Signed links from the emails (no session, no x-roe header: the signature is the proof):
  GET|POST /api/mail/confirm       a page with one button (a scanner that opens links confirms nothing); POST confirms
  GET      /api/mail/unsubscribe   a page with one button (a scanner that opens links unsubscribes nobody)
  POST     /api/mail/unsubscribe   the button: stops that list and says so; or RFC 8058 one-click, what a mail app's
                                   own "unsubscribe" button sends (body List-Unsubscribe=One-Click)
  GET|POST /api/mail/prefs         the preference page
"""
import base64
import json
import time
import urllib.parse

from . import LISTS, links, messages, pages, prefs
from .ses import Rejected, Throttled

SIGNED = ("/api/mail/confirm", "/api/mail/unsubscribe", "/api/mail/prefs")
SESSION = ("/api/mail", "/api/mail/digest")
WAIT_MAX = 50


def _form(event):
    raw = event.get("body") or ""
    try:
        if event.get("isBase64Encoded"):
            raw = base64.b64decode(raw).decode("utf-8", "replace")
    except ValueError:   # a base64 body that is not base64: no form
        return {}
    return dict(urllib.parse.parse_qsl(raw))


def signed(event, method, path, mcfg, store, mailer, now=None):
    """The links in the emails. Unsubscribing works even after email is switched off."""
    now = time.time() if now is None else now
    q = {k: v for k, v in (event.get("queryStringParameters") or {}).items() if k in ("a", "l", "n", "e", "s")}
    form = _form(event) if method == "POST" else {}
    if path == "/api/mail/unsubscribe":
        acct = links.read(mcfg, "unsub", q)
        if not acct:
            return pages.invalid()
        if method == "GET":   # mail scanners open every link: only the button below unsubscribes (tester sec, S-13)
            return pages.unsubscribe_ask(q)
        one_click = form.get("List-Unsubscribe") == "One-Click"
        prefs.unsubscribe(store, acct, q["l"], now, how="one-click" if one_click else "link")
        if one_click:
            return {"statusCode": 200, "headers": {"cache-control": "no-store", "content-type": "text/plain; charset=utf-8"},
                    "body": "unsubscribed"}
        return pages.unsubscribed(q["l"], links.prefs(mcfg, acct))
    if path == "/api/mail/prefs":
        acct = links.read(mcfg, "prefs", q)
        if not acct:
            return pages.invalid()
        item = prefs.get(store, acct)
        if item and prefs.suppressed(store, item.get("email")):
            return pages.prefs_form(q, item, blocked=True)
        if method == "POST" and form.get("save") == "1":
            lists = {k: form.get(k) == "1" for k in LISTS}
            item = prefs.set_by_link(store, acct, lists, now) if any(lists.values()) else prefs.unsubscribe(store, acct, "all", now, "link")
            return pages.prefs_form(q, item, saved=True)
        return pages.prefs_form(q, item)
    # /api/mail/confirm
    if not mcfg.on:
        return pages.off()
    acct = links.read(mcfg, "confirm", q, now)
    if not acct:
        return pages.invalid()
    if method == "GET":
        item = prefs.get(store, acct)
        if not item or item.get("state") != "pending" or item.get("nonce") != q.get("n"):
            return pages.invalid()
        return pages.confirm_ask(q, item)
    item = prefs.confirm(store, acct, q.get("n", ""), now)
    return pages.confirmed(item, links.prefs(mcfg, acct)) if item else pages.invalid()


def session(event, method, path, mcfg, store, mailer, acct, account_id, resp, now=None):
    """The page's own requests, for the signed-in learner acct (the account item)."""
    now = time.time() if now is None else now
    if not mcfg.on:
        return resp(200, {"on": False})
    email = acct.get("email")
    if method == "GET" and path == "/api/mail":
        item = prefs.get(store, account_id)
        if item and item.get("email") != email:
            item = None
        return resp(200, dict(prefs.view(item, store), on=True, email=email or None))
    try:
        body = json.loads(event.get("body") or "null")
    except (ValueError, RecursionError):   # not JSON, or nested past the parser's limit
        return resp(400, {"error": "invalid_json"})
    if method == "PUT" and path == "/api/mail/digest":
        digest = prefs.clean_digest(body, now)
        if digest is None:
            return resp(400, {"error": "invalid_digest"})
        return resp(200, {"on": True, "kept": prefs.set_digest(store, account_id, digest)})
    if method == "PUT" and path == "/api/mail":
        if not email:
            return resp(409, {"on": True, "error": "no_email"})
        lists = prefs.clean_lists(body.get("lists") if isinstance(body, dict) else None)
        if lists is None:
            return resp(400, {"error": "invalid_lists"})
        outcome, item, nonce = prefs.request(store, account_id, email, lists, now)
        sent = None
        if outcome == "confirm":
            msg = messages.confirm(mcfg, account_id, email, lists, nonce, acct.get("name") or "", now)
            try:
                mailer.send(msg, email, bcc=[mcfg.owner] if mcfg.owner else ())
                sent = True
            except (Throttled, Rejected):
                sent = False   # not counted: the next tap tries again
                item["asks"] = item.get("asks", [])[:-1]
                store.put(item)
        out = dict(prefs.view(item, store), on=True, email=email, outcome=outcome)
        if sent is not None:
            out["sent"] = sent
        return resp(200, out)
    return resp(404, {"error": "not_found"})


def remember_waiting(store, account_id, key, topic=None):
    """A signed-in learner who wants the "ready" email reported an interest: keep who is waiting for it, by the
    request's key (the worker moves them to the topic once it knows it, ready.link)."""
    item = prefs.get(store, account_id)
    if not item or not ((item.get("lists") or {}).get("ready") or (item.get("want") or {}).get("ready")):
        return False
    pk = f"mwait#{topic}" if topic else f"mwait#{key}"
    w = store.get(pk) or {"pk": pk, "accts": []}
    if account_id not in w["accts"] and len(w["accts"]) < WAIT_MAX:
        w["accts"] = w["accts"] + [account_id]
        w["ttl"] = int(time.time()) + 60 * 86400
        store.put(w)
    return True

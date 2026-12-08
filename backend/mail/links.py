"""Signed links in the emails. A link is its own proof: whoever holds it acts for that account and nothing else.

  unsubscribe(cfg, acct, lst)   never expires: an old email must always let its reader stop (lst: a list or "all")
  prefs(cfg, acct)              the preference page, never expires
  confirm(cfg, acct, nonce)     double opt-in; the nonce is stored on the learner's item and dies when used,
                                and the link carries its own expiry (7 days)
"""
import hashlib
import hmac
import re
import time
import urllib.parse

from . import LISTS

CONFIRM_TTL = 7 * 86400


def sign(key, *parts):
    return hmac.new(key, "|".join(["mail"] + [str(p) for p in parts]).encode(), hashlib.sha256).hexdigest()[:40]


def check(key, sig, *parts):
    """Compared as bytes: a forged signature with a character outside ASCII is a mismatch, never an error."""
    return isinstance(sig, str) and hmac.compare_digest(sign(key, *parts).encode(), sig.encode())


def _url(cfg, path, **q):
    return f"{cfg.base_url}{path}?" + urllib.parse.urlencode(q)


def unsubscribe(cfg, acct, lst):
    return _url(cfg, "/api/mail/unsubscribe", a=acct, l=lst, s=sign(cfg.key, "unsub", acct, lst))


def prefs(cfg, acct):
    return _url(cfg, "/api/mail/prefs", a=acct, s=sign(cfg.key, "prefs", acct))


def confirm(cfg, acct, nonce, now=None):
    exp = int(now if now is not None else time.time()) + CONFIRM_TTL
    return _url(cfg, "/api/mail/confirm", a=acct, n=nonce, e=exp, s=sign(cfg.key, "confirm", acct, nonce, exp))


def read(cfg, kind, q, now=None):
    """The account id of a valid link of this kind ("unsub", "prefs", "confirm"), or None."""
    acct, sig = str(q.get("a", "")), str(q.get("s", ""))
    if not acct or len(acct) > 64:
        return None
    if kind == "unsub":
        lst = str(q.get("l", ""))
        ok = (lst in LISTS or lst == "all") and check(cfg.key, sig, "unsub", acct, lst)
    elif kind == "prefs":
        ok = check(cfg.key, sig, "prefs", acct)
    elif kind == "confirm":
        nonce, exp = str(q.get("n", "")), str(q.get("e", ""))
        ok = (re.fullmatch(r"[0-9]{1,12}", exp) and int(exp) > (now if now is not None else time.time())
              and check(cfg.key, sig, "confirm", acct, nonce, exp))
    else:
        ok = False
    return acct if ok else None

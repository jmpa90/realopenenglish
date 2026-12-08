"""A learner's email choices, the double opt-in, the suppression list and deleting it all.

One item per signed-in learner who ever touched the switches, mail#<account id>:
  email       the address the choices are for (Google's verified address, copied when the learner asks)
  lists       {"weekly", "ready", "news"}: what is sent, only once state is "confirmed"
  want        what the learner asked for while the address is not confirmed yet
  state       "none" | "pending" (a confirmation email is out) | "confirmed"
  nonce       the confirmation link's secret, gone once used
  asks        when confirmation emails were sent (the last day's), at most ASKS_PER_DAY
  consent     the last CONSENT_KEEP changes: when, what, how ("page", "confirm", "link", "unsubscribe"...)
  digest      the weekly email's material, sent by the page: {"ph": [{"en", "es", "say", "a"}], "days", "at"}

Suppressed addresses are kept apart, sup#<sha256 of the address>, with no address in them, so that a bounce or a
complaint stops all email to that address even after the account is deleted and made again.
"""
import hashlib
import re
import secrets

from . import LISTS

ASKS_PER_DAY = 3
RESEND_AFTER = 3600       # while a confirmation is younger than this, moving a switch sends no new one
CONSENT_KEEP = 20
SOFT_BOUNCES = 3          # transient bounces within SOFT_TTL before an address is suppressed
SOFT_TTL = 30 * 86400
DIGEST_PHRASES = 6
TEXT_MAX = 160
AUDIO_RE = re.compile(r"k[0-9]{1,3}/[0-9a-z]{6,16}")   # "k1/<audio key>": a recording of the site (js/audiokey.js)


def key(acct):
    return "mail#" + acct


def sup_key(email):
    return "sup#" + hashlib.sha256(str(email).strip().lower().encode()).hexdigest()


def get(store, acct):
    return store.get(key(acct))


def blank(acct, email):
    return {"pk": key(acct), "email": email, "lists": {k: False for k in LISTS}, "state": "none", "consent": []}


def clean_lists(raw):
    """Only the three known switches, as booleans; None when the body is not a mapping of them."""
    if not isinstance(raw, dict) or not raw or any(k not in LISTS for k in raw):
        return None
    return {k: raw.get(k) is True for k in LISTS}


def suppressed(store, email):
    return bool(email) and store.get(sup_key(email)) is not None


def suppress(store, email, reason, now):
    store.put({"pk": sup_key(email), "reason": reason, "at": int(now)})


def soft_bounce(store, email, now):
    """A transient bounce; the third in a month suppresses the address. Returns True when it did."""
    n = store.add("soft#" + sup_key(email)[4:], "n", 1, int(now) + SOFT_TTL)
    if n >= SOFT_BOUNCES:
        suppress(store, email, "bounce-transient", now)
        return True
    return False


def _consent(item, now, how, lists):
    item["consent"] = (item.get("consent") or [])[-(CONSENT_KEEP - 1):] + [
        {"at": int(now), "how": how, "lists": {k: bool(lists.get(k)) for k in LISTS}}]


def active(item, lst):
    """Whether this learner gets emails of this list today."""
    return bool(item and item.get("state") == "confirmed" and item.get("email") and (item.get("lists") or {}).get(lst))


def view(item, store):
    """What the page sees: the state and the switches (the pending ones while unconfirmed)."""
    if not item:
        return {"state": "none", "lists": {k: False for k in LISTS}}
    if suppressed(store, item.get("email")):
        return {"state": "blocked", "lists": {k: False for k in LISTS}}
    shown = item.get("want") if item.get("state") == "pending" else item.get("lists")
    return {"state": item.get("state", "none"), "lists": {k: bool((shown or {}).get(k)) for k in LISTS}}


def request(store, acct, email, lists, now):
    """The learner moved the switches in «Sobre mí». Returns (outcome, item, nonce):
      "saved"     applied at once (the address is confirmed, or everything is off), or, while a confirmation
                  sent within the hour is out, kept as what its button will turn on
      "confirm"   a confirmation email must be sent with this nonce; nothing is sent to the lists until then
      "busy"      kept as pending, but no new confirmation email today (ASKS_PER_DAY)
      "blocked"   the address bounced or complained: nothing can be sent to it
    """
    item = get(store, acct) or blank(acct, email)
    if suppressed(store, email):
        item["email"] = email
        store.put(item)   # so the preference page can say why
        return "blocked", item, None
    if item.get("email") != email:   # another address: what was confirmed is not confirmed for this one
        item.update(email=email, state="none", lists={k: False for k in LISTS})
    if not any(lists.values()):
        item.update(lists=lists, state="confirmed" if item.get("state") == "confirmed" else "none")
        item.pop("want", None)
        item.pop("nonce", None)
        _consent(item, now, "page", lists)
        store.put(item)
        return "saved", item, None
    if item.get("state") == "confirmed":
        item["lists"] = lists
        _consent(item, now, "page", lists)
        store.put(item)
        return "saved", item, None
    recent = item.get("state") == "pending" and item.get("nonce") and any(now - t < RESEND_AFTER for t in item.get("asks") or [])
    item.update(state="pending", want=lists)
    if recent:   # a confirmation went out a moment ago: its button now confirms these switches, no second email
        store.put(item)
        return "saved", item, None
    asks = [t for t in item.get("asks") or [] if now - t < 86400]
    if len(asks) >= ASKS_PER_DAY:
        item["asks"] = asks
        store.put(item)
        return "busy", item, None
    item.update(nonce=secrets.token_urlsafe(18), asks=asks + [int(now)])
    store.put(item)
    return "confirm", item, item["nonce"]


def confirm(store, acct, nonce, now):
    """The confirmation link's button. Returns the item, or None when the link is used or stale."""
    item = get(store, acct)
    if not item or item.get("state") != "pending" or not nonce or not secrets.compare_digest(str(item.get("nonce", "")).encode(), str(nonce).encode()):
        return None
    if suppressed(store, item.get("email")):
        return None
    lists = {k: bool((item.get("want") or {}).get(k)) for k in LISTS}
    item.update(state="confirmed", lists=lists, confirmed=int(now))
    item.pop("want", None)
    item.pop("nonce", None)
    _consent(item, now, "confirm", lists)
    store.put(item)
    return item


def unsubscribe(store, acct, lst, now, how="unsubscribe"):
    """One list, or "all". Returns the item (None when there is none: nothing to stop)."""
    item = get(store, acct)
    if not item:
        return None
    lists = dict(item.get("lists") or {})
    for k in (LISTS if lst == "all" else (lst,)):
        lists[k] = False
    item["lists"] = {k: bool(lists.get(k)) for k in LISTS}
    if item.get("state") == "pending":   # a confirmation still out: its link no longer turns anything on
        item.update(state="none")
        item.pop("want", None)
        item.pop("nonce", None)
    _consent(item, now, how, item["lists"])
    store.put(item)
    return item


def set_by_link(store, acct, lists, now, how="link"):
    """The preference page or "volver a recibirlos": the link came by email, so the address is the reader's."""
    item = get(store, acct)
    if not item or suppressed(store, item.get("email")):
        return None
    item.update(lists=lists, state="confirmed")
    item.pop("want", None)
    item.pop("nonce", None)
    _consent(item, now, how, lists)
    store.put(item)
    return item


def clean_digest(body, now):
    """The page's material for the weekly email; None when it is not usable. Only short plain strings are kept."""
    if not isinstance(body, dict) or not isinstance(body.get("ph"), list):
        return None
    out = []
    for p in body["ph"][:DIGEST_PHRASES]:
        if not isinstance(p, dict) or not isinstance(p.get("en"), str) or not p["en"].strip():
            continue
        e = {f: " ".join(p[f].split())[:TEXT_MAX] for f in ("en", "es", "say") if isinstance(p.get(f), str)}
        if isinstance(p.get("a"), str) and AUDIO_RE.fullmatch(p["a"]):
            e["a"] = p["a"]
        out.append(e)
    days = body.get("days")
    name = body.get("name") if isinstance(body.get("name"), str) else ""
    return {"ph": out, "days": days if isinstance(days, int) and 0 <= days <= 7 else 0,
            "name": " ".join(name.split())[:30], "at": int(now)}


def set_digest(store, acct, digest):
    item = get(store, acct)
    if not active(item, "weekly"):
        return False
    item["digest"] = digest
    store.put(item)
    return True


def forget(store, acct):
    """Part of deleting an account (/api/me/delete): the choices, the address and the digest go. A suppression
    stays (it holds no address, only its hash) so that the address is never emailed after a bounce or complaint."""
    store.delete(key(acct))

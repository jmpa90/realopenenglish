"""Bounces and complaints: SES (configuration set realopenenglish-mail) -> SNS topic -> the mail Lambda.

    handle(event, store, now) -> {"suppressed": n, "soft": n}

A permanent bounce or a complaint suppresses the address at once (sup#<hash>: every later send skips it and
«Sobre mí» says it is blocked); a transient bounce counts, and the third within 30 days suppresses it too. Ignoring
these is what gets an SES account paused. Both SES formats are read: event publishing ("eventType") and identity
notifications ("notificationType").
"""
import json

from . import prefs


def _events(event):
    for r in event.get("Records", []):
        body = (r.get("Sns") or {}).get("Message")
        if body is None:
            continue
        try:
            yield json.loads(body)
        except ValueError:
            continue


def handle(event, store, now):
    suppressed = soft = 0
    for msg in _events(event):
        kind = msg.get("eventType") or msg.get("notificationType")
        if kind == "Bounce":
            b = msg.get("bounce") or {}
            for r in b.get("bouncedRecipients") or []:
                email = r.get("emailAddress")
                if not email:
                    continue
                if b.get("bounceType") == "Permanent":
                    prefs.suppress(store, email, "bounce", now)
                    suppressed += 1
                elif prefs.soft_bounce(store, email, now):
                    suppressed += 1
                else:
                    soft += 1
        elif kind == "Complaint":
            for r in (msg.get("complaint") or {}).get("complainedRecipients") or []:
                if r.get("emailAddress"):
                    prefs.suppress(store, r["emailAddress"], "complaint", now)
                    suppressed += 1
    return {"suppressed": suppressed, "soft": soft}

""""Tus clases de X están listas": the generator's worker calls these (backend/generator/worker.py).

  link(store, key, topic)      the request <key> turned out to be <topic>: who waits for the key now waits for it
  send(store, mailer, mcfg, topic, name_es, emoji, keys, now) -> (sent, skipped)
      after a topic is published: one email to each waiting learner who still wants it (confirmed, "ready" on,
      not suppressed), each once (mlog#ready#<topic>#<account>), BCC the owner; then the waiting lists go.
"""
from . import messages, prefs
from .ses import Rejected, Throttled

LOG_TTL = 400 * 86400


def _delete(store, pk):
    (getattr(store, "delete", None) or store.release)(pk)   # the worker's table calls it release


def link(store, key, topic):
    src = store.get(f"mwait#{key}")
    if not src or not src.get("accts"):
        return
    dst = store.get(f"mwait#{topic}") or {"pk": f"mwait#{topic}", "accts": []}
    dst["accts"] = (dst["accts"] + [a for a in src["accts"] if a not in dst["accts"]])[:50]
    dst["ttl"] = src.get("ttl", 0)
    store.put(dst)
    _delete(store, f"mwait#{key}")


def send(store, mailer, mcfg, topic, name_es, emoji, keys, now, words=""):
    if not mcfg.on or mailer is None:
        return 0, 0
    waiting = []
    for pk in [f"mwait#{topic}"] + [f"mwait#{k}" for k in keys if k]:
        for a in (store.get(pk) or {}).get("accts", []):
            if a not in waiting:
                waiting.append(a)
    sent = skipped = 0
    for acct in waiting:
        item = prefs.get(store, acct)
        if not prefs.active(item, "ready") or prefs.suppressed(store, item["email"]):
            skipped += 1
            continue
        if not store.put({"pk": f"mlog#ready#{topic}#{acct}", "at": int(now), "ttl": int(now) + LOG_TTL}, only_if_absent=True):
            skipped += 1
            continue
        account = store.get(f"acct#{acct}") or {}
        msg = messages.ready(mcfg, acct, account.get("name") or "", name_es, emoji, words or name_es)
        try:
            mailer.send(msg, item["email"], bcc=[mcfg.owner] if mcfg.owner else ())
            sent += 1
        except Rejected:
            skipped += 1
        except Throttled:   # rare at this volume; the page still tells them on their next visit
            _delete(store, f"mlog#ready#{topic}#{acct}")
            skipped += 1
    for pk in [f"mwait#{topic}"] + [f"mwait#{k}" for k in keys if k]:
        _delete(store, pk)
    return sent, skipped

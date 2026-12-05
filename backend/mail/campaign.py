"""The weekly encouragement and the monthly newsletter: one run per list and period, started by EventBridge
Scheduler every hour of the sending day (infra/site.yaml, disabled while email is off).

    run(kind, store, mailer, mcfg, now, time_left, rate=1.0, sleep=time.sleep) -> summary dict

kind "weekly" (period: ISO week, "2026-W50") or "monthly" (period: "2026-12", sent only when
issues/<period>.json exists and has "approved": true).

Safe to start as often as it likes:
  - a lease (lock#mrun#<kind>) keeps two runs from overlapping;
  - each email is claimed before it is sent (mlog#<kind>#<period>#<account>, a conditional put), so nobody gets
    the same email twice, whatever stops and starts again;
  - the run keeps its place (mrun#<kind>#<period>: cursor and counts) and stops cleanly when the Lambda's time
    runs short or SES throttles; the next hourly start goes on from there; a finished run makes the later
    starts of that period return at once.
SES's rate is respected by pacing: one email every 1/rate seconds (MAIL_RATE: 1 in the sandbox, raise it to the
account's limit once out of it). The owner gets one copy (with sample data and harmless links) and a summary.
"""
import datetime
import json
import time
from pathlib import Path

from . import messages, owner, prefs
from .ses import Rejected, Throttled

ISSUES = Path(__file__).resolve().parent / "issues"
LIST = {"weekly": "weekly", "monthly": "news"}
LOG_TTL = 400 * 86400
PAGE = 100
MARGIN_MS = 30000
FRESH_DAYS = 21          # a weekly email needs phrases the page sent within this many days
COPY_ACCT = "copia-para-el-dueno"
SAMPLE_DIGEST = {"name": "", "days": 3, "ph": [{"en": "I like it a lot.", "es": "Me gusta mucho.", "say": "ai laik it a lat"},
                                               {"en": "I want to learn more.", "es": "Quiero aprender más."}]}


def period(kind, now):
    if kind == "weekly":
        y, w, _ = datetime.datetime.fromtimestamp(now, datetime.timezone.utc).isocalendar()
        return f"{y}-W{w:02d}"
    return time.strftime("%Y-%m", time.gmtime(now))


def issue(month, folder=ISSUES):
    f = Path(folder) / f"{month}.json"
    return json.loads(f.read_text(encoding="utf-8")) if f.is_file() else None


def _message(kind, mcfg, acct, item, account, now, the_issue):
    if kind == "monthly":
        return messages.monthly(mcfg, acct, the_issue, (account or {}).get("name") or "")
    return messages.weekly(mcfg, acct, item["digest"], (account or {}).get("name") or "", now)


def _wants(kind, item, now):
    """Whether this learner has material for this email (the newsletter is the same for everyone)."""
    if kind == "monthly":
        return True
    d = item.get("digest") or {}
    return bool(d.get("ph")) and now - int(d.get("at") or 0) <= FRESH_DAYS * 86400


def run(kind, store, mailer, mcfg, now, time_left, rate=1.0, sleep=time.sleep, issues=ISSUES):
    if kind not in LIST:
        raise ValueError(kind)
    if not mcfg.on:
        return {"kind": kind, "state": "off"}
    per = period(kind, now)
    rk = f"mrun#{kind}#{per}"
    state = store.get(rk) or {"pk": rk, "state": "running", "cursor": None, "started": int(now), "ttl": int(now) + LOG_TTL,
                              "counts": {"sent": 0, "no_material": 0, "rejected": 0, "blocked": 0}}
    if state.get("state") == "done":
        return {"kind": kind, "period": per, "state": "done"}
    the_issue = issue(per, issues) if kind == "monthly" else None
    if kind == "monthly" and not (the_issue and the_issue.get("approved") is True):
        if not state.get("noted") and mcfg.owner:
            mailer.send(owner.note(mcfg, f"Ya Entendí: el boletín de {per} no está aprobado",
                                   f"Hoy toca el boletín mensual, pero backend/mail/issues/{per}.json no existe o no tiene "
                                   "\"approved\": true. No se envió nada.\n\nSi lo apruebas y lo subes hoy, sale en la "
                                   "próxima hora del día de envío.", "Boletín pendiente"), mcfg.owner)
        store.put(dict(state, state="no-issue", noted=True))
        return {"kind": kind, "period": per, "state": "no-issue"}
    lock = f"lock#mrun#{kind}"
    if not store.acquire(lock, 900):
        return {"kind": kind, "period": per, "state": "busy"}
    counts, gap = state["counts"], 1.0 / max(rate, 0.01)
    try:
        cursor = state.get("cursor")
        while True:
            items, nxt = store.scan("mail#", cursor, PAGE)
            for item in items:
                if time_left() < MARGIN_MS:
                    store.put(dict(state, state="running", cursor=cursor, counts=counts))
                    return {"kind": kind, "period": per, "state": "paused", **counts}
                acct = item["pk"].split("#", 1)[1]
                if not prefs.active(item, LIST[kind]):
                    continue
                if prefs.suppressed(store, item["email"]):
                    counts["blocked"] += 1
                    continue
                if not _wants(kind, item, now):
                    counts["no_material"] += 1
                    continue
                log = f"mlog#{kind}#{per}#{acct}"
                if not store.put({"pk": log, "state": "sending", "at": int(now), "ttl": int(now) + LOG_TTL}, only_if_absent=True):
                    continue
                msg = _message(kind, mcfg, acct, item, store.get(f"acct#{acct}"), now, the_issue)
                try:
                    mid = mailer.send(msg, item["email"])
                except Throttled:
                    store.delete(log)
                    store.put(dict(state, state="running", cursor=cursor, counts=counts))
                    return {"kind": kind, "period": per, "state": "throttled", **counts}
                except Rejected as e:
                    counts["rejected"] += 1
                    store.put({"pk": log, "state": "rejected", "why": str(e)[:80], "at": int(now), "ttl": int(now) + LOG_TTL})
                    continue
                counts["sent"] += 1
                store.put({"pk": log, "state": "sent", "id": mid, "at": int(now), "ttl": int(now) + LOG_TTL})
                if mcfg.owner and not state.get("copied"):
                    sample = dict(item, digest=dict(SAMPLE_DIGEST, at=int(now)))
                    copy = _message(kind, mcfg, COPY_ACCT, sample, {}, now, the_issue)
                    copy.subject = "[Copia] " + copy.subject
                    mailer.send(copy, mcfg.owner)
                    state["copied"] = True
                sleep(gap)
            if not nxt:
                break
            cursor = nxt
        state.update(state="done", cursor=None, counts=counts, finished=int(now))
        store.put(state)
        if mcfg.owner:
            name = "semanal" if kind == "weekly" else "del boletín"
            mailer.send(owner.note(mcfg, f"Ya Entendí: envío {name} {per} terminado",
                                   f"El envío {name} de {per} terminó.\n\nEnviados: {counts['sent']}. Sin frases recientes: "
                                   f"{counts['no_material']}. Rechazados por SES: {counts['rejected']}. Direcciones "
                                   f"bloqueadas (rebote o queja): {counts['blocked']}.", "Envío terminado",
                                   facts=[("Enviados", str(counts["sent"])), ("Sin frases recientes", str(counts["no_material"])),
                                          ("Rechazados", str(counts["rejected"])),
                                          ("Direcciones bloqueadas", str(counts["blocked"]))]), mcfg.owner)
        return {"kind": kind, "period": per, "state": "done", **counts}
    finally:
        store.release(lock)

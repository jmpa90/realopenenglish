"""What the tools read and write, as plain functions over the store. No MCP in this file.

Everything lives in the learner's profile, the JSON object the site already stores in the account item
(backend/app.py, PUT /api/profile). Keys the page has today: name, level, about, xp, lessons, facts.
Keys used here:

  classes     [{"lesson": "daily-life-1", "date": "2026-12-01", "values": {...}, "note": {...}}]
              One entry per class finished on the site (docs/content-spec.md, section 6.3). The spoken class
              is the last entry while it has no note; save_class_note adds the note.
  contact     [{"date": "2026-12-02", "what": "song", "understood": "algo", "title": "..."}]
              Daily contact with English (docs/debate/habits-and-progress.md, section 1, rule 5).
  milestones  [{"date": "2026-12-02", "kind": "song_word", "text": "..."}]
              Lived moments in the learner's own words (docs/north-star.md).

A write is read-modify-write of the whole profile, exactly like the page's PUT. The page and the plugin can
therefore overwrite each other; docs/plugin/findings.md, section 4, says what production needs instead.
"""
import datetime
import json
import time
from zoneinfo import ZoneInfo

from .lessons import fill

PROFILE_MAX = 32 * 1024            # same cap as backend/app.py
TZ = ZoneInfo("America/Santiago")
PHRASES = 5
COMPREHENSION = ("buena", "regular", "baja")
CONTACT_WHAT = ("song", "video", "audio", "game", "conversation")
UNDERSTOOD = ("nada", "algo", "harto")
MILESTONE_KINDS = ("song_word", "sign_or_menu", "video_sentence", "overheard", "joke", "other")
CONTACT_KEPT, MILESTONES_KEPT = 60, 100
SAY_TO_START, SAY_TO_FINISH = "hola profe", "quiero terminar"


class ClassError(Exception):
    """A refusal the tutor can explain. `code` is stable; the message is for the model, in English."""

    def __init__(self, code, message):
        super().__init__(f"{code}: {message}")
        self.code = code


def _today(today):
    return today or datetime.datetime.now(TZ).date()


def _load(store, account_id, need_profile=True):
    acct = store.get(f"acct#{account_id}")
    if not acct:
        raise ClassError("no_account", "This sign-in has no account on the site any more. Ask the learner to "
                                       "reconnect the plugin.")
    profile = json.loads(acct["profile"]) if acct.get("profile") else None
    if need_profile and not profile:
        raise ClassError("no_profile", "The learner has not set up their profile on the site yet. Ask them to "
                                       "open the site and do their first class there.")
    return acct, profile


def _save(store, acct, profile):
    raw = json.dumps(profile, ensure_ascii=False)
    if len(raw.encode()) > PROFILE_MAX:
        raise ClassError("profile_full", "The learner's profile is full. Nothing was saved. Ask them to delete "
                                         "old entries on the site.")
    store.put(dict(acct, profile=raw, updated=int(time.time())))


def _numbers(values, field):
    out = set()
    for v in values or []:
        if isinstance(v, bool) or not isinstance(v, int) or not 1 <= v <= PHRASES:
            raise ClassError("invalid_note", f"{field} must hold phrase numbers from 1 to {PHRASES}.")
        out.add(v)
    return out


def _phrases(lesson, values):
    return [{"n": i + 1, **{lang: fill(p[lang], values, lang) for lang in ("en", "es", "say")}}
            for i, p in enumerate(lesson["phrases"])]


def learner_identity(store, account_id):
    """The stable, opaque id of the signed-in learner and the name to show for the connection."""
    acct, profile = _load(store, account_id, need_profile=False)
    name = (profile or {}).get("name") or acct.get("name") or ""
    return {"id": account_id, **({"name": name} if name else {})}


def next_class(store, lessons, account_id):
    """Everything the tutor needs to open and run the spoken class. Reads only."""
    acct, profile = _load(store, account_id, need_profile=False)
    name = (profile or {}).get("name") or acct.get("name") or ""
    classes = (profile or {}).get("classes") or []
    base = {"status": "no_class", "learner_name": name, "say_to_start": SAY_TO_START,
            "say_to_finish": SAY_TO_FINISH}
    if not classes:
        return dict(base, message_es="Todavía no tienes una clase lista. Haz tu clase de hoy en el sitio y "
                                     "después vuelve a hablar con tu profe.")
    current = classes[-1]
    if current.get("note"):
        return dict(base, message_es="Ya guardé la nota de tu última clase. Haz tu próxima clase en el sitio y "
                                     "después vuelve a hablar con tu profe.")
    lesson = lessons.get(current["lesson"])
    if not lesson:
        raise ClassError("lesson_missing", "The site has no content for this class. Tell the learner there is a "
                                           "problem on our side and to try again later.")
    out = dict(base, status="ready", lesson_id=lesson["id"], first_class=len(classes) == 1,
               class_number=len(classes), level=(profile or {}).get("level") or "cero",
               class_label_es=f"{lessons.topic_name(lesson['topic'])}, clase {lesson['lesson']}: "
                              f"{lesson['title_es']}",
               phrases=_phrases(lesson, current.get("values")),
               words=[{"en": w["en"], "es": w["es"]} for w in lesson.get("words", [])],
               last_class=None, review=[],
               recent_contact=[{k: c[k] for k in ("date", "what", "understood", "title") if c.get(k)}
                               for c in (profile.get("contact") or [])[-3:]])
    if len(classes) > 1:
        last = classes[-2]
        last_lesson = lessons.get(last["lesson"])
        note = last.get("note") or {}
        out["last_class"] = {
            "title_es": last_lesson["title_es"] if last_lesson else last["lesson"],
            **({"result_es": f"{len(note['ok'])} de {PHRASES} frases bien"} if note else {}),
            **({"comment_es": note["comment"][:100]} if note.get("comment") else {})}
        if last_lesson:
            done = _phrases(last_lesson, last.get("values"))
            marked = [p for p in done if p["n"] in (note.get("review") or [])]
            rest = [p for p in done if p not in marked]
            out["review"] = [{"id": f"R{i + 1}", "en": p["en"], "es": p["es"]}
                             for i, p in enumerate((marked + rest)[:2])]
    out["allowed_english"] = [p["en"] for p in out["review"]] + [p["en"] for p in out["phrases"]]
    return out


def save_class_note(store, account_id, lesson_id, ok, review, comprehension, words=None, comment="",
                    today=None):
    """Stores the tutor's judgement of a class on that class. Adds; never replaces a different note."""
    acct, profile = _load(store, account_id)
    ok_set = _numbers(ok, "understood")
    review_set = _numbers(review, "to_review") - ok_set   # a number on both lists counts as understood
    if comprehension not in COMPREHENSION:
        raise ClassError("invalid_note", "comprehension must be one of: " + ", ".join(COMPREHENSION) + ".")
    clean_words = [w.strip()[:30] for w in words or [] if isinstance(w, str)]
    note = {"ok": sorted(ok_set), "review": sorted(review_set), "comprehension": comprehension,
            "words": [w for w in clean_words if w and w.lower() != "ninguna"][:9],
            "comment": " ".join(str(comment or "").split())[:200], "source": "plugin"}
    entry = next((c for c in reversed(profile.get("classes") or []) if c.get("lesson") == lesson_id), None)
    if not entry:
        raise ClassError("unknown_class", "The learner has no class with that lesson_id. Use the lesson_id "
                                          "that get_next_class returned.")
    already = entry.get("note") == note
    if entry.get("note") and not already:
        raise ClassError("note_exists", "This class already has a different note. Nothing was changed.")
    if not already:
        entry["note"] = note
        if note["comment"]:   # the page of today lists `facts` under "Lo que aprendí en tus clases"
            when = _today(today).strftime("%d-%m-%Y")
            profile.setdefault("facts", []).insert(0, {"when": when, "topic": "chatgpt",
                                                       "es": "Mi tutor me dijo: " + note["comment"]})
        _save(store, acct, profile)
    msg = f"Guardé tu nota: tu profe te entendió {len(note['ok'])} de {PHRASES} frases."
    if note["review"]:
        msg += " Para repasar: " + ("frase " if len(note["review"]) == 1 else "frases ") + \
               ", ".join(map(str, note["review"])) + "."
    return {"saved": True, "already_saved": already, "understood": len(note["ok"]), "of": PHRASES,
            "suggest_repeat": len(note["review"]) >= 3 or comprehension == "baja", "message_es": msg}


def log_daily_contact(store, account_id, what, understood, title="", day="today", today=None):
    """Records one contact with English outside class, for today or yesterday."""
    acct, profile = _load(store, account_id)
    if what not in CONTACT_WHAT:
        raise ClassError("invalid_contact", "what must be one of: " + ", ".join(CONTACT_WHAT) + ".")
    if understood not in UNDERSTOOD:
        raise ClassError("invalid_contact", "understood must be one of: " + ", ".join(UNDERSTOOD) + ".")
    if day not in ("today", "yesterday"):
        raise ClassError("invalid_contact", "day must be today or yesterday.")
    now = _today(today)
    date = now - datetime.timedelta(days=1 if day == "yesterday" else 0)
    title = " ".join(str(title or "").split())[:80]
    entry = {"date": date.isoformat(), "what": what, "understood": understood, **({"title": title} if title else {})}
    contact = profile.setdefault("contact", [])
    same = next((c for c in contact if (c["date"], c["what"], c.get("title", "")) == (entry["date"], what, title)),
                None)
    if same != entry:
        if same:
            same["understood"] = understood   # the same thing logged again: keep one entry, latest rating
        else:
            contact.append(entry)
        profile["contact"] = sorted(contact, key=lambda c: c["date"])[-CONTACT_KEPT:]
        _save(store, acct, profile)
    week = {(now - datetime.timedelta(days=d)).isoformat() for d in range(7)}
    days = {c["date"] for c in profile["contact"]} | {c.get("date") for c in profile.get("classes") or []}
    n = len(week & days)   # a class counts as that day's contact
    return {"saved": True, "date": entry["date"], "days_this_week": n,
            "message_es": f"Anotado. Llevas {n} de 7 días con inglés."}


def record_milestone(store, account_id, text, kind="other", today=None):
    """Keeps a lived moment in the learner's own words."""
    acct, profile = _load(store, account_id)
    text = " ".join(str(text or "").split())[:200]
    if not text:
        raise ClassError("invalid_milestone", "text is required: what happened, in the learner's own words.")
    if kind not in MILESTONE_KINDS:
        raise ClassError("invalid_milestone", "kind must be one of: " + ", ".join(MILESTONE_KINDS) + ".")
    entry = {"date": _today(today).isoformat(), "kind": kind, "text": text}
    milestones = profile.setdefault("milestones", [])
    if entry not in milestones:
        milestones.append(entry)
        profile["milestones"] = milestones[-MILESTONES_KEPT:]
        _save(store, acct, profile)
    return {"saved": True, "total": len(profile["milestones"]),
            "message_es": f"Guardé tu momento. Ya llevas {len(profile['milestones'])}."}

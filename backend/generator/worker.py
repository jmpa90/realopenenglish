"""The lesson generator's worker: an SQS-triggered Lambda. docs/lesson-generator.md has the whole design.

Messages (JSON bodies on the queue):
  {"key": "<request key>"}                  screen a reported interest and start (or join) its topic's job
  {"job": "<topic id>"}                     run the next steps of a topic's job
  {"action": "withdraw", "topic": "<id>"}   take a generated topic off the site (the owner's link or command)

A job is one DynamoDB item, gen#<topic>, that moves through phases: write (one call per session, so that no answer
nears max_tokens or the Lambda's 15 minutes) -> validate -> (repair -> validate)* -> review -> (validate -> review)?
-> publish. Each phase saves the item, so a job resumes where it stopped: when
time runs short the worker sends itself the job again; a temporary API error waits a few minutes. Nothing runs
while /realopenenglish/anthropic-api-key is missing or "unset", and nothing starts past the monthly spend cap.
"""
import json
import logging
import os
import re
import time
import urllib.parse

import checks
import interest
import llm
import units
import mail.owner
import mail.ready
import prompts
from mail.config import MailConfig
import tally
from paths import REPO

log = logging.getLogger("generator")
log.setLevel(logging.INFO)

# The owner's cap (US$ 50 from 5 Dec 2026; it was 20): estimated from each response's usage, per calendar month (UTC).
MONTHLY_CAP_USD = 50.0
START_MARGIN_USD = 2.0      # a week of a topic in use starts only while the month has this much left (backend/app.py)
NEW_TOPIC_RESERVE_USD = 15.0  # a new topic starts only while the month has this much left: the rest is for the weeks of
                              # topics learners already have (backend/app.py; the coordinator's decision of 8 Dec 2026)
CALL_RESERVE_USD = 1.5      # the most one call can cost (64k output tokens at US$ 20/M, plus input): no call starts
                            # unless it fits under the cap, so the month never goes past it
TOPIC_BUDGET_USD = 8.0      # one topic never costs more than this; past it the job fails
MAX_REPAIRS = 3             # validator rounds fed back to the writer, per draft
MAX_REVIEWS = 2             # review rounds; a set the reviewer has not approved after the second is not published
MAX_ATTEMPTS = 16           # phase runs of one job, whatever happened
MIN_TIME_MS = 9 * 60 * 1000  # a Claude call is started only with this much of the Lambda's 15 minutes left
TRANSIENT_DELAY = 180
RETRY_AFTER = 3600            # a failed request or topic may start again after an hour, when a learner asks again
WITHDRAW_DAYS = 90
KEY_OFF = ("", "unset")
MARKUP = re.compile(r"[<>&]")   # never in a name the page shows (the validator refuses it too: check_es)
EFFORT = {"screen": "low", "write": "high", "repair": "high", "review": "medium"}
LESSON_MAX_AGE, CATALOGUE_MAX_AGE = 300, 60
FOREIGN_NOTE = ("Errores del validador en archivos que este trabajo no escribió (no impidieron publicar; no son de este "
                "tema y hay que corregirlos aparte):")


def month(now):
    return time.strftime("%Y-%m", time.gmtime(now))


class Stop(Exception):
    """The job left the running state; the message says why."""


class Worker(units.UnitJobs):
    RETRY_AFTER = RETRY_AFTER
    LESSON_MAX_AGE = LESSON_MAX_AGE
    FOREIGN_NOTE = FOREIGN_NOTE
    Stop = Stop

    def __init__(self, store, bucket, queue, notifier, params, claude=None, now=time.time,
                 prefix=None, base_url=None, queue_url=None, mailer=None, metrics=None):
        self.store, self.bucket, self.queue, self.notifier, self.params = store, bucket, queue, notifier, params
        self._injected, self._claude, self._creds, self.now = claude, None, None, now
        self.prefix = prefix or os.environ.get("GEN_PREFIX", "content/generated/")
        self.queue_url = queue_url or os.environ.get("QUEUE_URL", "")
        self._base = base_url
        self._system = None
        self._unit_system = None
        self.mailer = mailer   # email through SES (backend/mail), used only while /realopenenglish/mail-from is set
        self.tally = metrics or tally.Tally()   # the owner's counters (tally.py); off without a metrics table

    # ---------- small helpers ----------
    def api_key(self):
        key = (self.params.get("anthropic-api-key") or "").strip()
        return None if key in KEY_OFF else key

    def workspace_id(self):
        wid = (self.params.get("anthropic-workspace-id") or "").strip()
        return None if wid in KEY_OFF else wid

    def claude(self):
        """The client, made again when the stored key or workspace id changed (they are read with a 2-minute cache)."""
        if self._injected is not None:
            return self._injected
        creds = (self.api_key(), self.workspace_id())
        if self._claude is None or creds != self._creds:
            self._claude, self._creds = llm.Claude(api_key=creds[0], workspace_id=creds[1]), creds
        return self._claude

    def base_url(self):
        return (self._base or self.params.get("public-base-url") or "").rstrip("/")

    def mail_cfg(self):
        return MailConfig.from_params(self.params.get, base_url=self.base_url())

    def tell_owner(self, subject, text, html=None):
        """The owner's email. While email is on (a sending domain and /realopenenglish/owner-email exist) it goes
        through SES with an HTML part (html(cfg) builds it); otherwise as before, plain text through SNS."""
        cfg = self.mail_cfg()
        if cfg.on and cfg.owner and self.mailer is not None:
            try:
                msg = html(cfg) if html else mail.owner.note(cfg, subject, text)
                self.mailer.send(msg, cfg.owner)
                return
            except Exception as e:   # never lose the owner's email: SNS still has it
                log.warning("owner email through SES failed (%s); using SNS", type(e).__name__)
        self.notifier.publish(subject, text)

    def spend(self):
        item = self.store.get("spend#" + month(self.now()))
        return float(item.get("usd", 0)) if item else 0.0

    def charge(self, item, cost, tokens):
        """Adds a call's cost to the month and to the job or request it served."""
        if cost:
            self.store.add("spend#" + month(self.now()), "usd", cost)
            self.tally.add({"gen_usd_e4": round(cost * 10000)})
        item["cost"] = round(float(item.get("cost", 0)) + cost, 6)
        t = item.setdefault("tokens", {})
        for k, v in (tokens or {}).items():
            t[k] = int(t.get(k, 0)) + int(v)
        item["calls"] = int(item.get("calls", 0)) + 1

    def save(self, item):
        self.tally.ended(item)
        item["updated"] = int(self.now())
        self.store.put(item)

    def system(self, job=None):
        """The cached system prompt: the topic's (sessions 1 to 3), or the units' for a unit job."""
        if job and job.get("unit"):
            if self._unit_system is None:
                self._unit_system = prompts.unit_system_prefix(checks.respellings())
            return self._unit_system
        if self._system is None:
            self._system = prompts.system_prefix(checks.respellings())
        return self._system

    def generated(self):
        item = self.store.get("gencat")
        return json.loads(item["topics"]) if item and item.get("topics") else []

    def catalogue(self):
        return json.loads((REPO / "content" / "catalogue.json").read_text(encoding="utf-8"))

    # ---------- entry point ----------
    def handle(self, event, context=None):
        messages = [json.loads(r["body"]) for r in event.get("Records", [])] if "Records" in event else [event]
        for msg in messages:
            if msg.get("action") == "withdraw":
                self.withdraw(str(msg.get("topic", "")))
            elif "key" in msg:
                self.screen(str(msg["key"]))
            elif "unit" in msg:   # a learner reached the unit before it (backend/app.py, units.py)
                self.start_unit(str(msg.get("topic", "")), msg.get("unit"))
            elif "job" in msg:
                self.run_job(str(msg["job"]), context)

    # ---------- 1. screen a reported interest ----------
    def screen(self, key):
        req = self.store.get("req#" + key)
        if not req or req.get("state") != "queued":
            return
        if not self.api_key():
            log.info("generator off: %s stays queued", key)
            return
        if self.spend() > MONTHLY_CAP_USD - NEW_TOPIC_RESERVE_USD:   # a request queued before the month got there waits too
            req["state"] = "capped"
            return self.save(req)
        if req.get("regen"):
            return self.regenerate(req)
        cat = self.catalogue()
        row = None
        if key.startswith("row:"):
            rows = json.loads((REPO / "content" / "interests.json").read_text(encoding="utf-8"))["rows"]
            row = next((r for r in rows if r["id"] == key[4:]), None)
            gate_rows = {x for t in cat["topics"] for x in _gate_rows(t)}
            if row is None or row["id"] in gate_rows:
                req.update(state="declined", reason="not a row the generator serves")
                return self.save(req)
            text = row["name_es"]
            req.setdefault("label", text)   # what the page says while the topic is written
        else:
            text = req.get("label") or key
        # The broad topic the learner's words went to is not "the same topic": it only sheltered them.
        topics = [{"id": t["id"], "name_es": t["name_es"]} for t in cat["topics"] if t["id"] != req.get("near")] + \
                 [{"id": t["id"], "name_es": t["name_es"]} for t in self.generated()]
        try:
            r = self.claude().call(system=prompts.SCREEN_SYSTEM, user=prompts.screen_user(text, topics),
                                   schema=prompts.SCREEN, effort=EFFORT["screen"], max_tokens=8000, cache=False)
        except llm.Transient as e:
            self.charge(req, e.cost, e.usage)
            req["attempts"] = int(req.get("attempts", 0)) + 1
            if req["attempts"] > 5:
                req.update(state="failed", reason=str(e)[:1500])
                return self.save(req)
            self.save(req)
            return self.queue.send({"key": key}, delay=TRANSIENT_DELAY)
        except llm.KeyProblem as e:
            self.charge(req, e.cost, e.usage)
            self.save(req)
            return self.key_alert(e)
        except llm.Refused as e:     # the model would not take this interest: it is not served
            self.charge(req, e.cost, e.usage)
            req.update(state="declined", reason=f"{e.kind}: {e}"[:1500])
            return self.save(req)
        except llm.CallError as e:   # cut, malformed, a request the API rejected: ours to fix, a later report retries
            self.charge(req, e.cost, e.usage)
            req.update(state="failed", reason=f"{e.kind}: {e}"[:1500])
            log.info("screen %s failed: %s", key, req["reason"])
            return self.save(req)
        self.charge(req, r.cost, r.usage)
        d = r.data
        slug = str(d.get("slug", "")).strip().lower()
        if not d.get("ok") or not prompts.slug_ok(slug):
            req.update(state="declined", reason=str(d.get("reason", "not ok"))[:200])
            return self.save(req)
        topic = "gen-" + slug
        name_es = re.sub(r"\s+", " ", str(d.get("name_es") or text)).strip()[:30]
        if MARKUP.search(name_es) or not name_es:   # a model fed by a stranger's words: plain text only (tester sec, S-1)
            name_es = re.sub(r"\s+", " ", MARKUP.sub("", str(text))).strip()[:30] or slug
        job = self.new_job(topic, text, name_es, d.get("kind"), row["id"] if row else None, key)
        old = None if self.store.put(job, only_if_absent=True) else self.store.get("gen#" + topic)
        if old is None or (old.get("state") == "failed" and self.now() - int(old.get("updated", 0)) > RETRY_AFTER):
            if old is not None:   # a topic that failed before starts again from the beginning
                job["earlier_cost"] = round(float(old.get("cost", 0)) + float(old.get("earlier_cost", 0)), 6)
                self.store.put(job)
            log.info("new topic %s for %s", topic, key)
            self.queue.send({"job": topic})
        elif old.get("state") == "capped":   # it waited at the cap or past the new topics' share: it goes on where it stopped
            old.update(state="running", updated=int(self.now()))
            old.pop("reason", None)
            self.store.put(old)
            log.info("topic %s goes on for %s", topic, key)
            self.queue.send({"job": topic})
        req.update(topic=topic, state="running")
        self.save(req)
        mail.ready.link(self.store, key, topic)   # whoever waits by email for this interest now waits for the topic

    def new_job(self, topic, text, name_es, kind, row, key):
        return {"pk": "gen#" + topic, "state": "running", "phase": "write", "topic": topic, "interest": text,
                "name_es": name_es, "kind": kind if kind in ("hobby", "job") else "hobby", "row": row, "key": key,
                "version": interest.GEN_VERSION, "created": int(self.now()), "updated": int(self.now()),
                "cost": 0.0, "attempts": 0, "repairs": 0, "reviews": 0}

    def regenerate(self, req):
        """A published topic the owner approved to be written again under the current rules (interest.stale): its
        job starts again from the beginning with the same interest, without screening. The old lessons stay on the
        site until the new ones are published; if the new set is not published, the old topic is withdrawn."""
        topic = str(req["regen"])
        old = self.store.get("gen#" + topic)
        if interest.stale(old):
            job = self.new_job(topic, old.get("interest", ""), old.get("name_es", ""), old.get("kind"), old.get("row"),
                               old.get("key", req["pk"].split("#", 1)[1]))
            job.update(regen=int(old.get("version", 1)),
                       earlier_cost=round(float(old.get("cost", 0)) + float(old.get("earlier_cost", 0)), 6))
            self.store.put(job)
            log.info("regenerating %s under version %s", topic, interest.GEN_VERSION)
            self.queue.send({"job": topic})
        if old is None:
            req.update(state="failed", reason="nothing to regenerate")
        else:
            req.update(topic=topic, state="running")
            if old.get("interest"):
                req.setdefault("label", old["interest"])
        req.pop("regen", None)
        self.save(req)

    # ---------- 2. a topic's job ----------
    def run_job(self, topic, context=None):
        for _ in range(20):
            job = self.store.get("gen#" + topic)
            if not job or job.get("state") != "running":
                return
            if not self.api_key():
                log.info("generator off: %s waits", topic)
                return
            if context is not None and context.get_remaining_time_in_millis() < MIN_TIME_MS:
                return self.queue.send({"job": topic})
            job["attempts"] = int(job.get("attempts", 0)) + 1
            try:
                if job["attempts"] > MAX_ATTEMPTS:
                    raise Stop("failed: too many attempts")
                if self.spend() > MONTHLY_CAP_USD - CALL_RESERVE_USD:
                    job["state"] = "capped"
                    raise Stop("capped: the month's spend reached the cap")
                # A new topic that has not made its first call waits once the month is past the new topics' share (it
                # may have been screened before): the rest is the weeks'. One already begun goes on, as a week does.
                if (not job.get("unit") and not float(job.get("cost", 0))
                        and self.spend() > MONTHLY_CAP_USD - NEW_TOPIC_RESERVE_USD):
                    job["state"] = "capped"
                    raise Stop("capped: the month's spend reached the new topics' share of the cap")
                if job.get("unit") and units.budget_left(job) <= 0:
                    raise Stop(f"failed: the unit's budget is spent (US$ {units.UNIT_BUDGET_USD:.2f} in all, its tries together)")
                if not job.get("unit") and float(job.get("cost", 0)) >= TOPIC_BUDGET_USD:
                    raise Stop("failed: the topic's budget is spent")
                self.step(job)
                self.save(job)
            except Stop as s:
                if job["state"] == "running":
                    job["state"] = str(s).split(":")[0] if str(s).split(":")[0] in ("failed", "declined", "failed-review") else "failed"
                job["reason"] = str(s)[:1500]
                log.info("job %s: %s", topic, s)
                self.save(job)
                if job.get("regen") and job["state"] in ("failed", "failed-review", "declined"):
                    self.withdraw(topic)   # the old set broke the current rules: the generic topic is better
                return
            except llm.Transient as e:
                self.charge(job, e.cost, e.usage)
                self.save(job)
                log.info("job %s: %s; again in %ss", topic, e, TRANSIENT_DELAY)
                return self.queue.send({"job": topic}, delay=TRANSIENT_DELAY)
            except llm.KeyProblem as e:
                self.charge(job, e.cost, e.usage)
                job["attempts"] -= 1      # not the job's fault: it resumes when the key works
                self.save(job)
                return self.key_alert(e)

    def call(self, job, kind, user):
        """One call for a job; its cost is charged whatever happens. Refusals end the job, a cut answer is retried once."""
        try:
            r = self.claude().call(system=self.system(job), user=user, schema=None, effort=EFFORT[kind],
                                   max_tokens=64000)
        except llm.Refused as e:
            self.charge(job, e.cost, e.usage)
            raise Stop("declined: the model refused") from e
        except llm.Truncated as e:
            self.charge(job, e.cost, e.usage)
            return self.again(job, "the answer was cut", e)
        except llm.Unparsed as e:
            self.charge(job, e.cost, e.usage)
            if kind == "write":   # one session is asked again, as for a cut answer
                return self.again(job, "the answer could not be read", e)
            job["errors"] = [f"your answer could not be read: {e}. Answer with one ```json block holding the whole set"]
            job["phase"] = "repair"   # a repair round, like a validator error
            return None
        except llm.Fatal as e:
            self.charge(job, e.cost, e.usage)
            raise Stop(f"failed: {e}") from e
        self.charge(job, r.cost, r.usage)
        job.pop("cut", None)   # "cut twice" means twice in a row, not twice in the life of the job
        log.info("job %s: %s cost %.4f tokens %s", job["topic"], kind, r.cost, r.usage)
        return r.data

    @staticmethod
    def again(job, what, error=None):
        """A call that brought nothing usable is made once more; the second time in a row the job fails."""
        if job.get("cut"):
            raise Stop(f"failed: {what}, twice in a row") from error
        job["cut"] = True
        return None

    def write_session(self, job):
        """One call of the write phase: the next session not written yet, shown what the earlier ones say. An answer
        may hold more sessions than asked (all three, as one call used to): they are kept and not asked again."""
        written = json.loads(job.get("written") or "{}")
        have = written.setdefault("lessons", {})
        n = next(k for k in (1, 2, 3) if str(k) not in have)
        data = self.call(job, "write", prompts.write_user(job, self.taken(job) if n == 1 else (), n, written))
        if data is None:
            return
        if data.get("decision") == "declined":
            raise Stop("declined: " + str(data.get("reason_es", ""))[:200])
        got = {k: x for k, x in ((_session(x), x) for x in data.get("lessons") or []) if k is not None}
        entry = data.get("topic") if isinstance(data.get("topic"), dict) else written.get("topic")
        if data.get("decision") != "lessons" or n not in got or not isinstance(entry, dict):
            return self.again(job, f"the answer for session {n} held no lesson {n}" + ("" if entry else " or no topic entry"))
        job.pop("cut", None)
        have.update({str(k): x for k, x in got.items() if str(k) not in have or k == n})
        raw = data.get("lexicon")
        pairs = raw.items() if isinstance(raw, dict) else [(x.get("word"), x.get("say")) for x in raw or [] if isinstance(x, dict)]
        written["lexicon"] = dict(written.get("lexicon") or {}, **{w: f for w, f in pairs if isinstance(w, str) and isinstance(f, str)})
        written["topic"] = entry
        if len(have) < 3:
            job["written"] = json.dumps(written, ensure_ascii=False)
            return
        job.pop("written", None)
        whole = {"decision": "lessons", "topic": entry, "lessons": [have[str(k)] for k in (1, 2, 3)],
                 "lexicon": written["lexicon"], "issues": data.get("issues")}
        job["phase"] = "validate" if self.take(job, whole) else "repair"

    def take(self, job, data, partial=False):
        """Keeps a lesson set from an answer. False when the answer has no usable set (the next repair says so).
        partial: a repair or a review rewrite, which may give only the lessons it changed (each whole) and may leave
        out the topic entry; what it leaves out stays as in the current draft."""
        if data.get("decision") == "declined":
            raise Stop("declined: " + str(data.get("reason_es", ""))[:200])
        old = self.draft(job) if partial and job.get("draft") else None
        got = {}
        for x in data.get("lessons") or []:
            n = _session(x)
            if n is not None:
                got[n] = x
        for n, lesson in enumerate((old or {}).get("lessons") or [], 1):
            got.setdefault(n, lesson)
        entry = data.get("topic") if isinstance(data.get("topic"), dict) else (old or {}).get("topic")
        if data.get("decision") != "lessons" or sorted(got) != [1, 2, 3] or not isinstance(entry, dict):
            job["errors"] = ["the answer must be decision \"lessons\" with the topic entry and lessons 1, 2 and 3 "
                             "(a repair may give only the lessons it changes)"]
            return False
        topic = job["topic"]
        lessons = [got[n] for n in (1, 2, 3)]
        for n, lesson in enumerate(lessons, 1):   # the ids we gave, whatever came back
            lesson["topic"], lesson["id"], lesson["lesson"] = topic, f"{topic}-{n}", n
        entry = dict(entry)
        owner = checks.existing_keywords(self.generated())
        entry["keywords"], dropped = checks.clean_keywords(list(entry.get("keywords") or []) + [], owner, job.get("row"))
        # The lexicon additions: a list of {word, say} as the schema asks, or a {word: say} object as a stored draft
        # used to show it (a model that copied it lost every addition). An answer that gives none keeps the draft's.
        raw = data.get("lexicon")
        pairs = raw.items() if isinstance(raw, dict) else [(x.get("word"), x.get("say")) for x in raw or [] if isinstance(x, dict)]
        lexicon = {w.strip(): f.strip() for w, f in pairs if isinstance(w, str) and isinstance(f, str) and w.strip()}
        if not lexicon and old:
            lexicon = dict(old.get("lexicon") or {})
        lexicon, fixed = checks.normalize(lessons, lexicon)
        job["draft"] = json.dumps({"topic": entry, "lessons": lessons, "lexicon": lexicon}, ensure_ascii=False)
        job["dropped"], job["fixed"] = dropped, fixed[:40]
        if fixed:
            log.info("job %s: the worker fixed %d things: %s", topic, len(fixed), " | ".join(fixed[:10]))
        if data.get("issues"):
            job["issues"] = [str(i)[:300] for i in data["issues"]][:40]
        return True

    def draft(self, job):
        return json.loads(job["draft"])

    def apply_nits(self, job, nits):
        """The reviewer's small fixes, applied as given (exact text in the named lesson's strings). The result must
        still pass the validator; otherwise the approved draft is kept as it was and the nits are reported dropped."""
        d = self.draft(job)
        by_id = {l.get("id"): l for l in d["lessons"]}
        applied, dropped = [], []
        def sub(v, find, new):
            if isinstance(v, str):
                return v.replace(find, new)
            if isinstance(v, list):
                return [sub(x, find, new) for x in v]
            if isinstance(v, dict):
                return {k: sub(x, find, new) for k, x in v.items()}
            return v
        for n in nits:
            lesson, find, new = by_id.get(n.get("lesson")), str(n.get("find", "")), str(n.get("replace", ""))
            line = f"{n.get('lesson')}: «{find}» -> «{new}»"[:300]
            if lesson is None or not find or find not in json.dumps(lesson, ensure_ascii=False):
                dropped.append(line)
                continue
            fixed = sub(lesson, find, new)
            if fixed == lesson:
                dropped.append(line)
                continue
            lesson.clear(); lesson.update(fixed); applied.append(line)
        if applied:
            if job.get("unit"):   # a unit: checked with the whole topic, as its validate phase does (units.py)
                errors, warnings = self.validate_unit(dict(job, draft=json.dumps(d, ensure_ascii=False)))
            else:
                entry = checks.catalogue_entry(job["topic"], d["topic"])
                errors, warnings = checks.validate_all(entry, d["lessons"], d["lexicon"], self.generated(), job.get("row"))
                errors = self.own_errors(job, errors)
            if errors:
                dropped, applied = dropped + [a + " (the validator refused the result)" for a in applied], []
            else:
                job["draft"], job["warnings"] = json.dumps(d, ensure_ascii=False), warnings[:40]
        job["nits"], job["nits_dropped"] = applied, dropped

    def own_errors(self, job, errors, sessions=(1, 2, 3), entry=True, words=None):
        """The validator's lines this job must answer (checks.split_errors). The others, about files the job did not
        write, are logged and kept for the owner's email; they never send a draft to repair or fail a job."""
        own, foreign = checks.split_errors(errors, job["topic"], sessions, entry, words)
        if foreign:
            log.info("job %s: %d validator lines about files this job does not write, not its to answer: %s",
                     job["pk"], len(foreign), " | ".join(foreign[:8]))
        job["foreign"] = foreign[:40]
        return own

    def taken(self, job):
        """The keywords near this interest that other topics and interests already have (prompts.near_keywords)."""
        return prompts.near_keywords(job, checks.existing_keywords(self.generated()))

    def step(self, job):
        if job.get("unit"):
            return self.step_unit(job)
        phase = job.get("phase", "write")
        if phase == "write":
            self.write_session(job)
        elif phase == "repair":
            job["repairs"] = int(job.get("repairs", 0)) + 1
            if job["repairs"] > MAX_REPAIRS:
                raise Stop("failed: still invalid after %d repairs: %s" % (MAX_REPAIRS, "; ".join(job.get("errors", []))))
            draft = self.draft(job) if job.get("draft") else {}
            data = self.call(job, "repair", prompts.repair_user(job, draft, job.get("errors") or [], job.get("warnings") or [],
                                                                job.get("dropped") or [], job.get("fixed") or []))
            if data is not None:
                job["phase"] = "validate" if self.take(job, data, partial=bool(draft)) else "repair"
        elif phase == "validate":
            d = self.draft(job)
            entry = checks.catalogue_entry(job["topic"], d["topic"])
            # Warnings (respellings against CMUdict, word level) never send a set to repair on their own: they go
            # along when errors do, and what is left of them is published and listed in the owner's email.
            errors, warnings = checks.validate_all(entry, d["lessons"], d["lexicon"], self.generated(), job.get("row"))
            errors = self.own_errors(job, errors)   # only what this job writes: its lessons, lexicon and entry
            job["warnings"] = warnings[:40]
            job["rounds"] = int(job.get("rounds", 0)) + 1
            log.info("job %s: validator round %d: %d errors, %d warnings%s", job["topic"], job["rounds"], len(errors),
                     len(warnings), (": " + " | ".join(errors[:8])) if errors else "")
            if not errors:
                job["errors"] = []
                job["phase"] = "publish" if job.get("approved") else "review"
            else:
                job["errors"] = errors[:120]
                job["phase"] = "repair"
        elif phase == "review":
            data = self.call(job, "review", prompts.review_user(job, self.draft(job), job.get("warnings") or []))
            if data is None:
                return
            job["reviews"] = int(job.get("reviews", 0)) + 1
            if data.get("issues"):
                job["issues"] = [str(i)[:300] for i in data["issues"]][:40]
            if data.get("decision") == "approved":
                self.apply_nits(job, data.get("nits") or [])
                job["approved"], job["phase"] = True, "publish"
            elif job["reviews"] >= MAX_REVIEWS:   # the owner's rule: published only when the reviewer approves
                job["state"] = "failed-review"
                self.notify_failed_review(job)
                raise Stop("failed-review: not approved after %d review rounds" % MAX_REVIEWS)
            elif self.take(job, data, partial=True):   # the reviewer's rewrite: validated again, with a fresh repair budget
                job["approved"], job["repairs"], job["phase"] = False, 0, "validate"
            else:
                raise Stop("failed: the review answered neither approval nor a lesson set")
        elif phase == "publish":
            self.publish(job)
        else:
            raise Stop(f"failed: unknown phase {phase}")

    def step_unit(self, job):
        """The phases of a unit's job (units.py): as a topic's, on the unit's two lessons."""
        phase = job.get("phase", "write")
        if phase == "write":
            self.write_unit_session(job)
        elif phase == "repair":
            job["repairs"] = int(job.get("repairs", 0)) + 1
            if job["repairs"] > MAX_REPAIRS:
                raise Stop("failed: still invalid after %d repairs: %s" % (MAX_REPAIRS, "; ".join(job.get("errors", []))))
            draft = json.loads(job["draft"]) if job.get("draft") else {}
            data = self.call(job, "repair", prompts.repair_user(job, draft, job.get("errors") or [], job.get("warnings") or [],
                                                                (), job.get("fixed") or []))
            if data is not None:
                job["phase"] = "validate" if self.take_unit(job, data, partial=bool(draft)) else "repair"
        elif phase == "validate":
            errors, warnings = self.validate_unit(job)
            job["warnings"] = warnings[:40]
            job["rounds"] = int(job.get("rounds", 0)) + 1
            log.info("job %s: validator round %d: %d errors, %d warnings%s", job["pk"], job["rounds"], len(errors),
                     len(warnings), (": " + " | ".join(errors[:8])) if errors else "")
            job["errors"] = errors[:120]
            job["phase"] = "repair" if errors else ("publish" if job.get("approved") else "review")
        elif phase == "review":
            data = self.call(job, "review", prompts.unit_review_user(job, json.loads(job["draft"]), self.unit_context(job),
                                                                     job.get("warnings") or []))
            if data is None:
                return
            job["reviews"] = int(job.get("reviews", 0)) + 1
            if data.get("issues"):
                job["issues"] = [str(i)[:300] for i in data["issues"]][:40]
            if data.get("decision") == "approved":
                self.apply_nits(job, data.get("nits") or [])
                job["approved"], job["phase"] = True, "publish"
            elif job["reviews"] >= MAX_REVIEWS:
                job["state"] = "failed-review"
                raise Stop("failed-review: not approved after %d review rounds" % MAX_REVIEWS)
            elif self.take_unit(job, data, partial=True):
                job["approved"], job["repairs"], job["phase"] = False, 0, "validate"
            else:
                raise Stop("failed: the review answered neither approval nor a lesson set")
        elif phase == "publish":
            self.publish_unit(job)
        else:
            raise Stop(f"failed: unknown phase {phase}")

    # ---------- 3. publishing and withdrawing ----------
    def with_catalogue(self, change):
        """Runs change(list of generated topics) -> new list under a lease, then writes the table and the public file."""
        for _ in range(20):
            if self.store.acquire("lock#gencat", 60):
                break
            time.sleep(1.5)
        else:
            raise llm.Transient("the generated catalogue is busy")
        try:
            topics = change(self.generated())
            self.store.put({"pk": "gencat", "topics": json.dumps(topics, ensure_ascii=False), "updated": int(self.now())})
            self.bucket.put_json(self.prefix + "catalogue.json", {"format": 2, "topics": topics}, CATALOGUE_MAX_AGE)
        finally:
            self.store.release("lock#gencat")

    def publish(self, job):
        topic, d = job["topic"], self.draft(job)
        # The validator refused both before this point (check_es, is_emoji); nothing but plain text is ever published.
        named = d.get("topic") if isinstance(d.get("topic"), dict) else {}
        if MARKUP.search(str(named.get("name_es", ""))) or not checks.validator().is_emoji(named.get("emoji")):
            raise Stop("failed: the topic's name or emoji is not plain text")
        path = f"{self.prefix}{topic}/"
        for lesson in d["lessons"]:
            self.bucket.put_json(f"{path}{lesson['id']}.json", lesson, LESSON_MAX_AGE)
        if d["lexicon"]:
            self.bucket.put_json(f"{path}lexicon.json", {"format": 2, "words": d["lexicon"]}, LESSON_MAX_AGE)
        entry = dict(checks.catalogue_entry(topic, d["topic"]), generated=True, path=path, lessons=[1, 2, 3],
                     added=time.strftime("%Y-%m-%d", time.gmtime(self.now())))
        if job.get("row"):
            entry["row"] = job["row"]
        # What the set cost and under which rules it was written, for whoever checks the site (no learner data).
        self.bucket.put_json(f"{path}meta.json", {
            "format": 1, "topic": topic, "version": int(job.get("version", 1)), "published": entry["added"],
            "cost_usd": round(float(job.get("cost", 0)), 4), "calls": int(job.get("calls", 0)),
            "repairs": int(job.get("repairs", 0)), "reviews": int(job.get("reviews", 0))}, LESSON_MAX_AGE)
        self.with_catalogue(lambda ts: [t for t in ts if t["id"] != topic] + [entry])
        job.update(state="ready", phase="done", name_es=entry["name_es"], published=int(self.now()))
        self.save(job)
        self.notify_ready(job, entry)
        cfg = self.mail_cfg()
        if cfg.on:
            sent, skipped = mail.ready.send(self.store, self.mailer, cfg, topic, entry["name_es"], entry.get("emoji", ""),
                                            [job.get("key")], self.now(), words=job.get("interest", ""))
            log.info("ready emails for %s: %s sent, %s skipped", topic, sent, skipped)

    def withdraw(self, topic):
        if not re.fullmatch(r"gen-[a-z0-9]+(-[a-z0-9]+)*", topic):
            return
        self.with_catalogue(lambda ts: [t for t in ts if t["id"] != topic])
        for n in [1, 2, 3] + [k for u in units.UNITS for k in units.sessions_of(u)]:
            self.bucket.delete(f"{self.prefix}{topic}/{topic}-{n}.json")
        self.bucket.delete(f"{self.prefix}{topic}/lexicon.json")
        self.bucket.delete(f"{self.prefix}{topic}/meta.json")
        job = self.store.get("gen#" + topic)
        if job:
            job.update(state="withdrawn", withdrawn=int(self.now()))
            self.save(job)
        log.info("withdrew %s", topic)
        self.tell_owner(f"Ya Entendí: tema retirado ({topic})", f"El tema {topic} ya no está en el sitio.")

    # ---------- 4. the owner ----------
    def withdraw_link(self, topic):
        exp = str(int(self.now()) + WITHDRAW_DAYS * 86400)
        sig = interest.sign(self.params.get("session-key"), "withdraw", topic, exp)
        return f"{self.base_url()}/api/admin/withdraw?" + urllib.parse.urlencode({"topic": topic, "exp": exp, "sig": sig})

    def notify_ready(self, job, entry):
        topic = job["topic"]
        files = "\n".join(f"  {self.base_url()}/{entry['path']}{topic}-{n}.json" for n in (1, 2, 3))
        t = job.get("tokens") or {}
        text = (f"Se publicó un tema nuevo, escrito por Claude, aprobado por el validador y por el revisor.\n\n"
                f"Tema: {entry['emoji']} {entry['name_es']} ({topic})\n"
                f"Interés que lo pidió: «{job['interest']}»\n"
                f"Costo estimado de este tema: US$ {float(job.get('cost', 0)):.2f} "
                f"({int(job.get('calls', 0))} llamadas; tokens: entrada {t.get('input', 0)}, caché escrita {t.get('cache_write', 0)}, "
                f"caché leída {t.get('cache_read', 0)}, salida {t.get('output', 0)})\n"
                f"Gastado este mes: US$ {self.spend():.2f} de {MONTHLY_CAP_USD:.0f}\n"
                f"Rondas: {int(job.get('repairs', 0))} reparaciones tras la última revisión, {int(job.get('reviews', 0))} revisiones\n"
                + (f"Cambios de la revisión:\n" + "\n".join(f"  - {i}" for i in job.get("issues", [])) + "\n" if job.get("issues") else "")
                + (f"Retoques aplicados al aprobar:\n" + "\n".join(f"  - {i}" for i in job.get("nits", [])) + "\n" if job.get("nits") else "")
                + (f"Retoques descartados:\n" + "\n".join(f"  - {i}" for i in job.get("nits_dropped", [])) + "\n" if job.get("nits_dropped") else "")
                + (f"Avisos del validador que quedaron (no impiden publicar; son preguntas sobre cómo se lee una palabra "
                   f"o sobre su nivel):\n" + "\n".join(f"  - {i}" for i in job.get("warnings", [])) + "\n" if job.get("warnings") else "")
                + (FOREIGN_NOTE + "\n" + "\n".join(f"  - {i}" for i in job.get("foreign", [])) + "\n" if job.get("foreign") else "")
                + f"\nLas tres clases:\n{files}\n\n"
                f"Para retirarlo (vale {WITHDRAW_DAYS} días; abre una página con un botón):\n  {self.withdraw_link(topic)}\n\n"
                f"O con un comando:\n  aws sqs send-message --region us-east-2 --queue-url {self.queue_url} "
                f"--message-body '{{\"action\":\"withdraw\",\"topic\":\"{topic}\"}}'\n")
        urls = [f"{self.base_url()}/{entry['path']}{topic}-{n}.json" for n in (1, 2, 3)]
        command = (f"aws sqs send-message --region us-east-2 --queue-url {self.queue_url} "
                   f"--message-body '{{\"action\":\"withdraw\",\"topic\":\"{topic}\"}}'")
        self.tell_owner(f"Ya Entendí: clases nuevas sobre {entry['name_es']}", text, lambda cfg: mail.owner.topic_ready(
            cfg, job, entry, text, self.spend(), MONTHLY_CAP_USD, urls, self.withdraw_link(topic), command, WITHDRAW_DAYS))

    def notify_failed_review(self, job):
        t = job.get("tokens") or {}
        text = (f"Un tema generado NO se publicó: el revisor no lo aprobó en {MAX_REVIEWS} rondas.\n\n"
                f"Tema: {job.get('name_es', '')} ({job['topic']})\n"
                f"Interés que lo pidió: «{job.get('interest', '')}»\n"
                f"Costo estimado: US$ {float(job.get('cost', 0)):.2f} ({int(job.get('calls', 0))} llamadas; salida {t.get('output', 0)} tokens)\n"
                f"Gastado este mes: US$ {self.spend():.2f} de {MONTHLY_CAP_USD:.0f}\n"
                + (f"Lo que pidió cambiar en la última ronda:\n" + "\n".join(f"  - {i}" for i in job.get("issues", [])) + "\n" if job.get("issues") else "")
                + "\nQuien tenía ese interés sigue con su clase general. El borrador queda guardado en la tabla (gen#"
                + job["topic"] + ").\n")
        self.tell_owner(f"Ya Entendí: tema no publicado ({job.get('name_es') or job['topic']})", text,
                        lambda cfg: mail.owner.failed_review(cfg, job, text, self.spend(), MONTHLY_CAP_USD, MAX_REVIEWS))

    def key_alert(self, error):
        if self.store.acquire("alert#key", 6 * 3600):
            self.tell_owner("Ya Entendí: la clave de Claude no funciona",
                                  f"El generador de clases no pudo usar la clave guardada.\n\nRespuesta de la API: {error}\n\n"
                                  f"Revisa /realopenenglish/anthropic-api-key y, si la clave no pertenece a un espacio de trabajo "
                                  f"(workspace), guarda su ID en /realopenenglish/anthropic-workspace-id. Lo pendiente sigue en cola.")


def _session(lesson):
    """The session (1 to 3) of a lesson in an answer: its "lesson" field, else the number its id ends with."""
    if not isinstance(lesson, dict):
        return None
    n = lesson.get("lesson")
    if not isinstance(n, int) or isinstance(n, bool):
        m = re.search(r"-(\d)$", str(lesson.get("id", "")))
        n = int(m.group(1)) if m else None
    return n if n in (1, 2, 3) else None


def _gate_rows(topic):
    gate = topic.get("gate") or {}
    return [r["row"] for o in gate.get("options", []) if isinstance(o.get("route"), dict) for r in o["route"].get("rows", [])]


_worker = None


def handler(event, context=None):
    global _worker
    if _worker is None:
        import awsio
        _worker = Worker(**awsio.from_env(), metrics=tally.Tally.from_env())
    _worker.handle(event, context)
    return {"ok": True}

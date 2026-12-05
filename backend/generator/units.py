"""Generated topics past session 3 (docs/course-plan.md, decision 5; docs/lesson-generator.md, "Past session 3").

A generated topic goes on in the topic strand only, one unit at a time: unit N is sessions 13 + 4(N-3) and
15 + 4(N-3). A unit is written when a learner of the topic reaches the unit before it (the page asks for it through
/api/interest, backend/app.py), so it waits one unit ahead of the furthest learner; until it is published, its
learners take that week's topic classes in daily-life. Its job is one more item, gen#<topic>#u<N>, with the phases of
a topic's job: write (one call per session) -> validate -> (repair -> validate)* -> review -> publish. It is checked
with the whole topic (sessions 1 to 3 and every unit before it), by the same validator and reviewer, and may cost at
most UNIT_BUDGET_USD.
"""
import json
import logging
import re

import checks
import prompts

log = logging.getLogger("generator")

UNITS = range(3, 13)
# A unit costs at most UNIT_BUDGET_USD in all, its tries together: a job stops before a call once less than
# UNIT_CALL_RESERVE_USD of it is left. A unit that failed starts again (an hour later, when a learner asks) only while
# it has run fewer than UNIT_TRIES times and at least UNIT_RETRY_USD of the budget is left; else its learners keep
# daily-life for that week, at no further cost.
UNIT_BUDGET_USD = 2.0
UNIT_CALL_RESERVE_USD = 0.3
UNIT_TRIES = 2
UNIT_RETRY_USD = 1.0
FAILED = ("failed", "failed-review")


def budget_left(job):
    """What a unit's job may still spend before its next call."""
    return UNIT_BUDGET_USD - UNIT_CALL_RESERVE_USD - float(job.get("cost", 0)) - float(job.get("earlier_cost", 0))


def sessions_of(unit):
    """The two topic-strand sessions of a unit: (13, 15) for unit 3."""
    first = 13 + 4 * (unit - 3)
    return first, first + 2


def unit_of_session(n):
    return 3 + (n - 13) // 4 if n >= 13 else None


def run_key(topic, unit):
    return f"{topic}#u{unit}"


def lesson_no(lesson, unit):
    """The session of a lesson in an answer for a unit: its "lesson" field, else the number its id ends with; None
    when it is not one of the unit's two."""
    if not isinstance(lesson, dict):
        return None
    n = lesson.get("lesson")
    if isinstance(n, str) and n.isdigit():
        n = int(n)
    if not isinstance(n, int) or isinstance(n, bool):
        m = re.search(r"-(\d+)$", str(lesson.get("id", "")))
        n = int(m.group(1)) if m else None
    return n if n in sessions_of(unit) else None


def missing_units(lessons, upto):
    """The units 3..upto whose two sessions are not both in a topic's published lessons."""
    have = set(lessons or [])
    return [u for u in UNITS if u <= upto and not set(sessions_of(u)) <= have]


class UnitJobs:
    """The unit jobs of the Worker (worker.py mixes this in)."""

    def start_unit(self, topic, unit):
        """Starts the job of a unit of a published generated topic, unless it is written or being written. Only the
        lowest unit missing is started: units are written in order."""
        entry = next((t for t in self.generated() if t.get("id") == topic), None)
        if entry is None or not isinstance(unit, int) or unit not in UNITS:
            return None
        todo = missing_units(entry.get("lessons"), unit)
        if not todo:
            return None
        unit, key = todo[0], run_key(topic, todo[0])
        old = self.store.get("gen#" + key)
        state = (old or {}).get("state")
        # Started again: never written, capped (the month may have room now), ready but not in the catalogue (the
        # topic was written again since: a new unit, with a new budget), or failed more than an hour ago with tries
        # and budget left (above). Anything else waits as it is.
        tries = int((old or {}).get("tries", 1))
        spent = float((old or {}).get("cost", 0)) + float((old or {}).get("earlier_cost", 0))
        again = (old is None or state in ("capped", "ready")
                 or (state in FAILED and self.now() - int(old.get("updated", 0)) > self.RETRY_AFTER and tries < UNIT_TRIES
                     and spent <= UNIT_BUDGET_USD - UNIT_RETRY_USD))
        if not again:
            return key
        topic_job = self.store.get("gen#" + topic) or {}
        if topic_job.get("state") != "ready" or not topic_job.get("draft"):
            return None   # the topic itself is being written again: its weeks wait for it (a learner asks again)
        job = {"pk": "gen#" + key, "state": "running", "phase": "write", "topic": topic, "unit": unit,
               "interest": topic_job.get("interest", entry.get("name_es", "")), "name_es": entry.get("name_es", ""),
               "kind": entry.get("kind", "hobby"), "row": entry.get("row"), "version": topic_job.get("version", 1),
               "created": int(self.now()), "updated": int(self.now()), "cost": 0.0, "attempts": 0, "repairs": 0,
               "reviews": 0, "tries": tries + 1 if state in FAILED else tries if state == "capped" else 1}
        if old and state != "ready":
            job["earlier_cost"] = round(spent, 6)
        self.store.put(job)
        self.queue.send({"job": key})
        return key

    # ---------- what the learner has: the topic as published ----------
    def published(self, job):
        """The topic's published lessons ({session: lesson}), its topic entry and its lexicon, from the drafts the
        jobs kept: sessions 1 to 3 (gen#<topic>) and every unit before this one (gen#<topic>#u<N>, ready)."""
        topic = job["topic"]
        base = self.store.get("gen#" + topic) or {}
        d = json.loads(base.get("draft") or "{}")
        lessons = {int(x.get("lesson", i)): x for i, x in enumerate(d.get("lessons") or [], 1)}
        lexicon = dict(d.get("lexicon") or {})
        for u in UNITS:
            if u >= job["unit"]:
                break
            uj = self.store.get("gen#" + run_key(topic, u)) or {}
            if uj.get("state") != "ready" or not uj.get("draft"):
                continue
            ud = json.loads(uj["draft"])
            lessons.update({int(x["lesson"]): x for x in ud.get("lessons") or []})
            lexicon.update(ud.get("lexicon") or {})
        return lessons, d.get("topic") or {}, lexicon

    def unit_context(self, job):
        """What a unit's requests show of the topic: slots, earlier phrases and the words the learner has."""
        lessons, entry, lexicon = self.published(job)
        return prompts.unit_context(job, lessons, entry, lexicon, checks.walked_words())

    # ---------- the phases of a unit's job ----------
    def write_unit_session(self, job):
        written = json.loads(job.get("written") or "{}")
        have = written.setdefault("lessons", {})
        n = next(k for k in sessions_of(job["unit"]) if str(k) not in have)
        data = self.call(job, "write", prompts.unit_write_user(job, n, self.unit_context(job), written))
        if data is None:
            return
        got = {k: x for k, x in ((lesson_no(x, job["unit"]), x) for x in data.get("lessons") or []) if k is not None}
        if data.get("decision") != "lessons" or n not in got:
            return self.again(job, f"the answer for session {n} held no lesson {n}")
        job.pop("cut", None)
        have.update({str(k): x for k, x in got.items() if k in sessions_of(job["unit"])})
        raw = data.get("lexicon")
        pairs = raw.items() if isinstance(raw, dict) else [(x.get("word"), x.get("say")) for x in raw or [] if isinstance(x, dict)]
        written["lexicon"] = dict(written.get("lexicon") or {}, **{w: f for w, f in pairs if isinstance(w, str) and isinstance(f, str)})
        if len(have) < 2:
            job["written"] = json.dumps(written, ensure_ascii=False)
            return
        job.pop("written", None)
        whole = {"lessons": [have[str(k)] for k in sessions_of(job["unit"])], "lexicon": written["lexicon"]}
        job["phase"] = "validate" if self.take_unit(job, whole) else "repair"

    def take_unit(self, job, data, partial=False):
        """Keeps a unit's lessons (both, or those a repair or a review rewrite changed) and its lexicon additions."""
        old = json.loads(job["draft"]) if partial and job.get("draft") else {"lessons": [], "lexicon": {}}
        s1, s2 = sessions_of(job["unit"])
        got = {int(x.get("lesson")): x for x in old["lessons"]}
        got.update({k: x for k, x in ((lesson_no(x, job["unit"]), x) for x in data.get("lessons") or []) if k is not None})
        if sorted(got) != [s1, s2]:
            job["errors"] = [f"the answer must be decision \"lessons\" with lessons {s1} and {s2} (a repair may give only the "
                             f"lesson it changes)"]
            return False
        topic = job["topic"]
        lessons = [got[s1], got[s2]]
        for n, lesson in ((s1, lessons[0]), (s2, lessons[1])):
            lesson.update(topic=topic, id=f"{topic}-{n}", lesson=n, format=2, kind="lesson", level="a0")
        raw = data.get("lexicon")
        pairs = raw.items() if isinstance(raw, dict) else [(x.get("word"), x.get("say")) for x in raw or [] if isinstance(x, dict)]
        lexicon = {w.strip(): f.strip() for w, f in pairs if isinstance(w, str) and isinstance(f, str) and w.strip()}
        if not lexicon:
            lexicon = dict(old.get("lexicon") or {})
        earlier, _, known = self.published(job)   # the topic's earlier additions stay theirs, and their forms win
        lexicon, fixed = checks.normalize(lessons, lexicon, binding=known)
        # A slot asked before is the same slot (the learner's answer stays valid): its first definition wins.
        first = {}
        for k in sorted(earlier):
            for sl in earlier[k].get("slots") or []:
                if isinstance(sl, dict):
                    first.setdefault(sl.get("id"), (sl, earlier[k].get("id")))
        for lesson in lessons:
            for i, sl in enumerate(lesson.get("slots") or []):
                if isinstance(sl, dict) and sl.get("id") in first and sl != first[sl["id"]][0]:
                    lesson["slots"][i] = json.loads(json.dumps(first[sl["id"]][0]))
                    fixed.append(f"{lesson['id']}: slot {{{sl['id']}}} copied from {first[sl['id']][1]}, where it was first asked")
        job["draft"] = json.dumps({"lessons": lessons, "lexicon": lexicon}, ensure_ascii=False)
        job["fixed"] = fixed[:40]
        if data.get("issues"):
            job["issues"] = [str(i)[:300] for i in data["issues"]][:40]
        return True

    def validate_unit(self, job):
        """The validator on the whole topic with this unit in it. Only the unit's own lines count (its two lessons,
        its lexicon additions, its completeness): the lessons published before are on the site already and this job
        cannot change them, nor the shared content (logged, and listed in the owner's email)."""
        d = json.loads(job["draft"])
        earlier, entry, lexicon = self.published(job)
        mine = {int(x["lesson"]) for x in d["lessons"]}
        lessons = [earlier[k] for k in sorted(earlier) if k not in mine] + d["lessons"]
        cat_entry = checks.catalogue_entry(job["topic"], entry)
        errors, warnings = checks.validate_all(cat_entry, lessons, dict(lexicon, **d["lexicon"]), self.generated(), job.get("row"))
        errors = self.own_errors(job, errors, sessions_of(job["unit"]), entry=False, words=set(d["lexicon"]))

        # Warnings about what is published (an earlier lesson, a respelling of the topic's lexicon) are not this
        # unit's to answer: its forms are binding.
        def own(w):
            if any(f"content/lessons/{job['topic']}-{k}.json" in w for k in earlier if k not in mine):
                return False
            m = re.search(r"for '([^']+)'", w) if w.startswith("lexicon") else None
            return not (m and m.group(1) in lexicon and m.group(1) not in d["lexicon"])
        return errors, [w for w in warnings if own(w)]

    def publish_unit(self, job):
        topic, unit, d = job["topic"], job["unit"], json.loads(job["draft"])
        if not any(t.get("id") == topic for t in self.generated()):
            raise self.Stop("failed: the topic was withdrawn while its unit was written")
        path = f"{self.prefix}{topic}/"
        for lesson in d["lessons"]:
            self.bucket.put_json(f"{path}{lesson['id']}.json", lesson, self.LESSON_MAX_AGE)
        _, _, lexicon = self.published(job)
        lexicon = dict(lexicon, **d["lexicon"])
        if lexicon:
            self.bucket.put_json(f"{path}lexicon.json", {"format": 2, "words": lexicon}, self.LESSON_MAX_AGE)
        added = [int(x["lesson"]) for x in d["lessons"]]

        def change(ts):
            out = []
            for t in ts:
                if t.get("id") == topic:
                    t = dict(t, lessons=sorted(set(t.get("lessons") or []) | set(added)))
                out.append(t)
            return out
        self.with_catalogue(change)
        job.update(state="ready", phase="done", published=int(self.now()))
        self.save(job)
        t = job.get("tokens") or {}
        self.tell_owner(f"Ya Entendí: semana {unit} de {job.get('name_es') or topic}",
                        f"Se publicó la semana {unit} del tema generado {job.get('name_es', '')} ({topic}): las clases "
                        f"{added[0]} y {added[1]}, aprobadas por el validador y por el revisor.\n"
                        f"Costo estimado: US$ {float(job.get('cost', 0)):.2f} ({int(job.get('calls', 0))} llamadas; salida "
                        f"{t.get('output', 0)} tokens). Gastado este mes: US$ {self.spend():.2f}.\n"
                        + (f"Avisos del validador que quedaron:\n" + "\n".join(f"  - {w}" for w in job.get("warnings", [])) + "\n"
                           if job.get("warnings") else "")
                        + (self.FOREIGN_NOTE + "\n" + "\n".join(f"  - {w}" for w in job.get("foreign", [])) + "\n"
                           if job.get("foreign") else "")
                        + "".join(f"  {self.base_url()}/{path}{x['id']}.json\n" for x in d["lessons"]))

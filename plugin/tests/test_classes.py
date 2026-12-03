"""The tools' reads and writes against the in-memory store, without MCP."""
import datetime
import json
import unittest

from roe_mcp import classes
from roe_mcp.lessons import Lessons
from roe_mcp.server import demo_store
from roe_mcp.store import MemoryStore, seed_account

DAY = datetime.date(2026, 12, 3)


def profile(store, account="camila"):
    return json.loads(store.get(f"acct#{account}")["profile"])


class NextClass(unittest.TestCase):
    def setUp(self):
        self.store, self.lessons = demo_store(), Lessons()

    def test_second_class_carries_the_welcome_and_the_plan(self):
        c = classes.next_class(self.store, self.lessons, "camila")
        self.assertEqual((c["status"], c["learner_name"], c["class_number"], c["first_class"]),
                         ("ready", "Camila", 2, False))
        self.assertEqual(c["class_label_es"], "Mi día a día, clase 2: Mi tarde")
        self.assertEqual(c["last_class"], {"title_es": "Mi mañana", "result_es": "4 de 5 frases bien",
                                           "comment_es": "Dijiste muy claro a qué hora te levantas."})
        self.assertEqual([p["n"] for p in c["phrases"]], [1, 2, 3, 4, 5])
        self.assertEqual(c["phrases"][3], {"n": 4, "en": "I watch TV with my sister.",
                                           "es": "Veo tele con mi hermana.", "say": "Ai uach ti-VI uiz mai SIS-ter"})

    def test_review_starts_with_what_the_last_note_marked(self):
        c = classes.next_class(self.store, self.lessons, "camila")
        self.assertEqual(c["review"], [{"id": "R1", "en": "I work in a hospital.", "es": "Trabajo en un hospital."},
                                       {"id": "R2", "en": "I get up at seven.", "es": "Me levanto a las siete."}])

    def test_allowed_english_is_review_then_new_and_nothing_else(self):
        c = classes.next_class(self.store, self.lessons, "camila")
        self.assertEqual(c["allowed_english"], [p["en"] for p in c["review"]] + [p["en"] for p in c["phrases"]])
        self.assertEqual(len(c["allowed_english"]), 7)

    def test_first_class_has_no_last_class_and_no_review(self):
        seed_account(self.store, "ana", "Ana", "g-3", profile={
            "name": "Ana", "level": "cero", "about": "", "xp": 0, "lessons": 1, "facts": [],
            "classes": [{"lesson": "daily-life-1", "date": "2026-12-03", "values": {"time": "six", "place": "Lima"}}]})
        c = classes.next_class(self.store, self.lessons, "ana")
        self.assertEqual((c["first_class"], c["last_class"], c["review"]), (True, None, []))
        self.assertEqual(c["phrases"][0]["en"], "I get up at six.")   # a typed value fills all three languages
        self.assertEqual(c["phrases"][3]["es"], "Trabajo en Lima.")

    def test_no_class_when_nothing_was_done_on_the_site(self):
        c = classes.next_class(self.store, self.lessons, "pedro")
        self.assertEqual((c["status"], c["learner_name"]), ("no_class", "Pedro"))
        self.assertIn("sitio", c["message_es"])

    def test_no_class_once_the_note_is_in(self):
        classes.save_class_note(self.store, "camila", "daily-life-2", [1, 2], [3], "regular", today=DAY)
        self.assertEqual(classes.next_class(self.store, self.lessons, "camila")["status"], "no_class")

    def test_unknown_account_is_refused(self):
        with self.assertRaises(classes.ClassError) as e:
            classes.next_class(self.store, self.lessons, "nobody")
        self.assertEqual(e.exception.code, "no_account")

    def test_reading_changes_nothing(self):
        before = dict(self.store.items)
        classes.next_class(self.store, self.lessons, "camila")
        self.assertEqual(self.store.items, before)


class SaveNote(unittest.TestCase):
    def setUp(self):
        self.store = demo_store()

    def save(self, **kw):
        args = dict(lesson_id="daily-life-2", ok=[1, 2, 4], review=[3, 5], comprehension="buena",
                    words=["dinner", "late"], comment="Dijiste muy claro con quién ves tele.", today=DAY)
        args.update(kw)
        return classes.save_class_note(self.store, "camila", **args)

    def test_note_lands_on_the_class_in_the_shape_the_site_reads(self):
        r = self.save()
        self.assertEqual(r["message_es"], "Guardé tu nota: tu profe te entendió 3 de 5 frases. "
                                          "Para repasar: frases 3, 5.")
        self.assertFalse(r["suggest_repeat"])
        entry = profile(self.store)["classes"][-1]
        self.assertEqual(entry["lesson"], "daily-life-2")
        self.assertEqual(entry["note"], {"ok": [1, 2, 4], "review": [3, 5], "comprehension": "buena",
                                         "words": ["dinner", "late"], "source": "plugin",
                                         "comment": "Dijiste muy claro con quién ves tele."})

    def test_comment_shows_on_todays_page_as_a_fact(self):
        self.save()
        self.assertEqual(profile(self.store)["facts"][0],
                         {"when": "03-12-2026", "topic": "chatgpt",
                          "es": "Mi tutor me dijo: Dijiste muy claro con quién ves tele."})

    def test_everything_else_in_the_profile_is_kept(self):
        before = profile(self.store)
        self.save()
        after = profile(self.store)
        for k in ("name", "level", "about", "xp", "lessons", "contact"):
            self.assertEqual(after[k], before[k])
        self.assertEqual(after["classes"][0], before["classes"][0])

    def test_a_number_on_both_lists_counts_as_understood(self):
        self.save(ok=[1, 3], review=[3, 5])
        self.assertEqual(profile(self.store)["classes"][-1]["note"]["review"], [5])

    def test_saving_the_same_note_again_changes_nothing(self):
        self.save()
        once = dict(self.store.items)
        r = self.save()
        self.assertTrue(r["already_saved"])
        self.assertEqual(self.store.items, once)
        self.assertEqual(len(profile(self.store)["facts"]), 1)

    def test_a_different_note_does_not_replace_the_first(self):
        self.save()
        with self.assertRaises(classes.ClassError) as e:
            self.save(ok=[1, 2, 3, 4, 5], review=[])
        self.assertEqual(e.exception.code, "note_exists")
        self.assertEqual(profile(self.store)["classes"][-1]["note"]["ok"], [1, 2, 4])

    def test_bad_values_are_refused_and_nothing_is_written(self):
        before = dict(self.store.items)
        for kw, code in (({"ok": [0]}, "invalid_note"), ({"review": [6]}, "invalid_note"),
                         ({"ok": ["1"]}, "invalid_note"), ({"ok": [True]}, "invalid_note"),
                         ({"comprehension": "excelente"}, "invalid_note"),
                         ({"lesson_id": "formula1-9"}, "unknown_class")):
            with self.assertRaises(classes.ClassError) as e:
                self.save(**kw)
            self.assertEqual(e.exception.code, code, kw)
        self.assertEqual(self.store.items, before)

    def test_long_text_is_cut_to_the_sites_limits(self):
        self.save(comment="a" * 500, words=["ninguna", " dinner "] + ["w"] * 20)
        note = profile(self.store)["classes"][-1]["note"]
        self.assertEqual(len(note["comment"]), 200)
        self.assertEqual((note["words"][0], len(note["words"])), ("dinner", 9))

    def test_three_to_review_or_low_comprehension_suggests_repeating(self):
        self.assertTrue(self.save(ok=[1, 2], review=[3, 4, 5])["suggest_repeat"])
        store2 = demo_store()
        self.assertTrue(classes.save_class_note(store2, "camila", "daily-life-2", [1, 2, 3, 4, 5], [], "baja",
                                                today=DAY)["suggest_repeat"])

    def test_one_learner_cannot_write_on_another(self):
        seed_account(self.store, "ana", "Ana", "g-3", profile={"name": "Ana", "classes": [
            {"lesson": "daily-life-1", "date": "2026-12-03", "values": {}}]})
        for account, code in (("pedro", "no_profile"), ("ana", "unknown_class")):
            with self.assertRaises(classes.ClassError) as e:
                classes.save_class_note(self.store, account, "daily-life-2", [1], [], "buena", today=DAY)
            self.assertEqual(e.exception.code, code)
        self.assertNotIn("note", profile(self.store)["classes"][-1])

    def test_a_full_profile_refuses_the_write(self):
        acct = self.store.get("acct#camila")
        p = json.loads(acct["profile"])
        p["about"] = "x" * (classes.PROFILE_MAX - 900)
        self.store.put(dict(acct, profile=json.dumps(p)))
        with self.assertRaises(classes.ClassError) as e:
            self.save()
        self.assertEqual(e.exception.code, "profile_full")
        self.assertNotIn("note", profile(self.store)["classes"][-1])


class ContactAndMilestones(unittest.TestCase):
    def setUp(self):
        self.store = demo_store()

    def test_contact_is_logged_for_today_and_counted_with_classes(self):
        r = classes.log_daily_contact(self.store, "camila", "video", "algo", "Una carrera", today=DAY)
        self.assertEqual(profile(self.store)["contact"][-1],
                         {"date": "2026-12-03", "what": "video", "understood": "algo", "title": "Una carrera"})
        # 1 Dec: class. 2 Dec: song. 3 Dec: class and video.
        self.assertEqual((r["days_this_week"], r["message_es"]), (3, "Anotado. Llevas 3 de 7 días con inglés."))

    def test_yesterday_can_be_logged(self):
        r = classes.log_daily_contact(self.store, "camila", "game", "nada", day="yesterday", today=DAY)
        self.assertEqual(r["date"], "2026-12-02")
        self.assertNotIn("title", profile(self.store)["contact"][-1])

    def test_the_same_contact_twice_is_one_entry_with_the_latest_rating(self):
        classes.log_daily_contact(self.store, "camila", "song", "algo", "Yellow", day="yesterday", today=DAY)
        self.assertEqual(len(profile(self.store)["contact"]), 1)
        classes.log_daily_contact(self.store, "camila", "song", "harto", "Yellow", day="yesterday", today=DAY)
        self.assertEqual([(c["title"], c["understood"]) for c in profile(self.store)["contact"]], [("Yellow", "harto")])

    def test_old_contact_entries_roll_off(self):
        for i in range(classes.CONTACT_KEPT + 5):
            classes.log_daily_contact(self.store, "camila", "audio", "algo", f"n{i}", today=DAY)
        self.assertEqual(len(profile(self.store)["contact"]), classes.CONTACT_KEPT)

    def test_bad_contact_values_are_refused(self):
        for args in (("podcast", "algo"), ("song", "todo")):
            with self.assertRaises(classes.ClassError):
                classes.log_daily_contact(self.store, "camila", *args, today=DAY)
        with self.assertRaises(classes.ClassError):
            classes.log_daily_contact(self.store, "camila", "song", "algo", day="last week", today=DAY)

    def test_milestone_is_kept_in_the_learners_words(self):
        r = classes.record_milestone(self.store, "camila", "  Entendí  'coffee' en una serie. ", "video_sentence",
                                     today=DAY)
        self.assertEqual(r["total"], 1)
        self.assertEqual(profile(self.store)["milestones"],
                         [{"date": "2026-12-03", "kind": "video_sentence", "text": "Entendí 'coffee' en una serie."}])
        self.assertEqual(classes.record_milestone(self.store, "camila", "Entendí 'coffee' en una serie.",
                                                  "video_sentence", today=DAY)["total"], 1)

    def test_empty_or_unknown_milestones_are_refused(self):
        for args in (("  ", "other"), ("Algo", "trophy")):
            with self.assertRaises(classes.ClassError):
                classes.record_milestone(self.store, "camila", *args, today=DAY)

    def test_identity_is_the_account_id_and_the_first_name(self):
        self.assertEqual(classes.learner_identity(self.store, "camila"), {"id": "camila", "name": "Camila"})
        self.assertEqual(classes.learner_identity(self.store, "pedro"), {"id": "pedro", "name": "Pedro"})
        store = MemoryStore()
        seed_account(store, "x", "", "g-9")
        self.assertEqual(classes.learner_identity(store, "x"), {"id": "x"})


if __name__ == "__main__":
    unittest.main()

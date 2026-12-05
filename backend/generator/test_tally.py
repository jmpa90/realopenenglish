"""The worker's counters for the owner's dashboard (tally.py): how work ended and what it cost, counted once."""
import unittest

import test_worker as tw   # sets the import path and the SDK stand-in
import tally


class Counts:
    def __init__(self):
        self.items = {}

    def bump(self, pk, counts, ttl):
        item = self.items.setdefault(pk, {})
        for k, n in counts.items():
            item[k] = item.get(k, 0) + n


class Tally(unittest.TestCase):
    def test_off_without_a_table_and_never_raises(self):
        self.assertFalse(tally.Tally().add({"gen_usd_e4": 5}))

        class Broken:
            def bump(self, *a):
                raise RuntimeError("down")
        self.assertFalse(tally.Tally(Broken()).add({"gen_usd_e4": 5}))

    def test_end_states_count_once(self):
        c = Counts()
        t = tally.Tally(c, now=lambda: 1764986400)
        job = {"pk": "gen#gen-x", "state": "running"}
        t.ended(job)
        job["state"] = "failed"
        t.ended(job)
        t.ended(job)
        t.ended({"pk": "req#k", "state": "declined"})
        t.ended({"pk": "spend#2026-12", "state": "ready"})
        self.assertEqual(c.items, {"m#2025-12-05": {"gen_out|state=failed": 1, "gen_screen|state=declined": 1}})

    def test_a_published_topic_and_its_cost(self):
        p = tw.Pipeline("test_happy_path_publishes_and_tells_the_owner")
        p.make(tw.SCREEN_OK, tw.answer(), tw.answer("approved", lessons=[], lexicon=[]))
        c = Counts()
        p.w.tally = tally.Tally(c)
        p.report("huerta", "huerta")
        p.drain()
        day = list(c.items.values())[0]
        self.assertEqual(day["gen_out|state=ready"], 1)
        self.assertEqual(day["gen_usd_e4"], 7500)   # three calls at US$ 0.25
        self.assertNotIn("gen_screen|state=declined", day)


if __name__ == "__main__":
    unittest.main()

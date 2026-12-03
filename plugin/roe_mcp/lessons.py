"""Reads lesson files in the format of docs/content-spec.md, section 4 (only the fields the spoken class needs)."""
import json
from pathlib import Path

FIXTURES = Path(__file__).parent / "fixtures"


class Lessons:
    def __init__(self, root=FIXTURES):
        self.root = Path(root)
        self.catalogue = json.loads((self.root / "catalogue.json").read_text(encoding="utf-8"))
        self.cache = {}

    def get(self, lesson_id):
        """Returns the lesson, or None when there is no such file."""
        if lesson_id not in self.cache:
            path = self.root / "lessons" / f"{lesson_id}.json"
            safe = lesson_id.replace("-", "").isalnum() and path.is_file()
            self.cache[lesson_id] = json.loads(path.read_text(encoding="utf-8")) if safe else None
        return self.cache[lesson_id]

    def topic_name(self, topic):
        return self.catalogue.get(topic, {}).get("name_es", topic)


def fill(text, values, lang="en"):
    """Fills {slot} with the learner's value and capitalises the first letter, as the page does.

    A value is the chosen option, {"en", "es", "say"}, or plain text for a typed name (the same in all three).
    """
    for k, v in (values or {}).items():
        text = text.replace("{" + k + "}", str(v.get(lang) or v.get("en") or "") if isinstance(v, dict) else str(v))
    return text[:1].upper() + text[1:]

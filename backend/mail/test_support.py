"""In-memory stand-ins for the tests: the table (with scan and lease) and a mailer that only records.
Nothing here can send an email."""
import time


class FakeStore:
    def __init__(self):
        self.items = {}

    def get(self, pk):
        return dict(self.items[pk]) if pk in self.items else None

    def put(self, item, only_if_absent=False):
        if only_if_absent and item["pk"] in self.items:
            return False
        self.items[item["pk"]] = dict(item)
        return True

    def delete(self, pk):
        self.items.pop(pk, None)

    def add(self, pk, field, amount=1, ttl=None):
        item = self.items.setdefault(pk, {"pk": pk})
        item[field] = item.get(field, 0) + amount
        if ttl:
            item.setdefault("ttl", ttl)
        return item[field]

    def acquire(self, pk, seconds):
        held = self.items.get(pk)
        if held and held.get("until", 0) > time.time():
            return False
        self.items[pk] = {"pk": pk, "until": time.time() + seconds}
        return True

    def release(self, pk):
        self.items.pop(pk, None)

    def scan(self, prefix, start=None, limit=100):
        keys = sorted(k for k in self.items if k.startswith(prefix))
        if start:
            keys = [k for k in keys if k > start]
        page = keys[:limit]
        return [dict(self.items[k]) for k in page], (page[-1] if len(keys) > limit else None)


class FakeMailer:
    def __init__(self, fail=None):
        self.sent, self.fail = [], fail or {}

    def send(self, msg, to, bcc=()):
        err = self.fail.get(to)
        if err:
            raise err
        self.sent.append({"msg": msg, "to": to, "bcc": list(bcc)})
        return f"id-{len(self.sent)}"

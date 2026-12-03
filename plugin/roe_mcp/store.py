"""In-memory store with the interface and item shapes of backend/app.py's DynamoStore.

Items, as the site's backend writes them:
  {"pk": "google#<sub>", "account": "<account id>"}
  {"pk": "acct#<account id>", "google_sub", "name", "email", "created", "profile": "<JSON string>", "updated"}
"""
import json
import threading
import time


class MemoryStore:
    def __init__(self):
        self.items = {}
        self.lock = threading.Lock()   # the server calls the store from one request at a time per account at most

    def get(self, pk):
        with self.lock:
            return dict(self.items[pk]) if pk in self.items else None

    def put(self, item, only_if_absent=False):
        with self.lock:
            if only_if_absent and item["pk"] in self.items:
                return False
            self.items[item["pk"]] = dict(item)
            return True

    def delete(self, pk):
        with self.lock:
            self.items.pop(pk, None)


def seed_account(store, account_id, name, google_sub, email=None, profile=None):
    """Creates the two items a first Google sign-in creates, plus an optional profile."""
    store.put({"pk": f"google#{google_sub}", "account": account_id})
    acct = {"pk": f"acct#{account_id}", "google_sub": google_sub, "name": name, "email": email,
            "created": int(time.time())}
    if profile is not None:
        acct["profile"] = json.dumps(profile, ensure_ascii=False)
    store.put(acct)
    return acct

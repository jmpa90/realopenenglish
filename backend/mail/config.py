"""The email switch and the addresses. Read from SSM by whoever runs (the API, the worker, the mail Lambda) and
passed in; nothing here talks to AWS.

  /realopenenglish/mail-from      "Ya Entendí <hola@example.cl>"; missing or "unset": email is off
  /realopenenglish/owner-email    the owner's inbox (copies, summaries, the generator's emails in HTML)
  /realopenenglish/mail-reply-to  optional Reply-To; missing or "unset": none
"""
import os

OFF = ("", "unset")
PARAMS = ("mail-from", "owner-email", "mail-reply-to")
CONFIG_SET = os.environ.get("MAIL_CONFIG_SET", "realopenenglish-mail")


class MailConfig:
    def __init__(self, base_url, key, sender="", owner="", reply_to="", config_set=CONFIG_SET):
        self.base_url = (base_url or "").rstrip("/")
        self.key = key if isinstance(key, bytes) else str(key or "").encode()
        clean = lambda v: "" if (v or "").strip() in OFF else v.strip()   # noqa: E731
        self.sender, self.owner, self.reply_to = clean(sender), clean(owner), clean(reply_to)
        self.config_set = config_set

    @property
    def on(self):
        """Email to learners: a sender exists (which means a verified domain) and links can be signed."""
        return bool(self.sender and self.base_url and self.key)

    @classmethod
    def from_params(cls, get, base_url=None, key=None):
        """get(name) -> value or "" for the SSM parameters above (names without the prefix)."""
        return cls(base_url if base_url is not None else get("public-base-url"),
                   key if key is not None else get("session-key"),
                   get("mail-from"), get("owner-email"), get("mail-reply-to"))

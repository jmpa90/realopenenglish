"""The raw message SES sends: multipart/alternative (plain text first, then HTML), UTF-8, with the headers that let
a mail app offer its own unsubscribe button (RFC 2369 List-Unsubscribe and RFC 8058 one-click POST).
Bcc never appears in the message: it goes only to SES's envelope (ses.SesMailer)."""
from email.message import EmailMessage
from email.policy import SMTP
from email.utils import formatdate, make_msgid

# Long header values (the unsubscribe URL) stay whole on one line: SMTP allows 998 characters.
POLICY = SMTP.clone(max_line_length=998)


def build(msg, sender, to, reply_to="", now=None):
    m = EmailMessage(policy=POLICY)
    m["From"] = sender
    m["To"] = to
    m["Subject"] = msg.subject
    m["Date"] = formatdate(now, localtime=False)
    domain = sender.rpartition("@")[2].strip(" >") or None
    m["Message-ID"] = make_msgid(domain=domain)
    if reply_to:
        m["Reply-To"] = reply_to
    for k, v in msg.headers.items():
        m[k] = v
    m.set_content(msg.text, charset="utf-8", cte="quoted-printable")
    m.add_alternative(msg.html, subtype="html", charset="utf-8", cte="quoted-printable")
    return m.as_bytes()

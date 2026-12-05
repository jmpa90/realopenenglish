"""Email to signed-in learners and to the owner, sent by our own system on Amazon SES (docs/email.md).

Off until a sending domain exists: while the SSM parameter /realopenenglish/mail-from is missing or "unset",
nothing is sent, every learner route answers {"on": false} and the owner keeps the plain-text SNS emails.

Modules (each small, each with its test_*.py):
  render     the template renderer (a strict Mustache subset)          templates/  the emails, HTML and text
  config     the switch and the addresses, from SSM                     links       signed links (unsubscribe...)
  prefs      a learner's choices, double opt-in, suppression, delete     messages    builds each email
  mime       the raw message with List-Unsubscribe headers              ses         the SES sender
  api        /api/mail/* routes of the API Lambda                       pages       the pages those links open
  campaign   the weekly and monthly sends (scheduled)                   feedback    bounces and complaints (SNS)
  ready      "your topic is ready", from the generator's worker          owner       the owner's emails in HTML
  handler    the mail Lambda's entry point                              preview     preview/emails/ for the owner
"""
LISTS = ("weekly", "ready", "news")

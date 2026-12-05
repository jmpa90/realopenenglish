"""The mail Lambda: the scheduled sends ({"kind": "weekly"} or {"kind": "monthly"} from EventBridge Scheduler) and
SES's bounces and complaints (SNS records). The package's root has mail_handler.py: from mail.handler import handler.
"""
import logging
import os
import time

from . import campaign, feedback
from .config import PARAMS, MailConfig

log = logging.getLogger("mail")
log.setLevel(logging.INFO)
CACHE_S = 120
_cached = (0.0, None)


def params(prefix):
    """The SSM parameters, cached for two minutes. Values are never logged."""
    global _cached
    if _cached[1] is None or time.time() - _cached[0] > CACHE_S:
        import boto3
        names = [f"{prefix}/{n}" for n in ("public-base-url", "session-key") + PARAMS]
        got = boto3.client("ssm").get_parameters(Names=names, WithDecryption=True)
        _cached = (time.time(), {p["Name"].rsplit("/", 1)[1]: p["Value"] for p in got["Parameters"]})
    return _cached[1]


def handler(event, context=None, store=None, mailer=None, mcfg=None, now=None):
    from .ses import SesMailer
    from .store import Table
    store = store or Table(os.environ["TABLE"])
    now = time.time() if now is None else now
    if "Records" in event:
        out = feedback.handle(event, store, now)
        log.info("feedback %s", out)
        return out
    if mcfg is None:
        p = params(os.environ.get("SSM_PREFIX", "/realopenenglish"))
        mcfg = MailConfig.from_params(lambda n: p.get(n, ""))
    mailer = mailer or SesMailer(mcfg)
    left = (lambda: context.get_remaining_time_in_millis()) if context else (lambda: 10 ** 9)
    out = campaign.run(str(event.get("kind", "")), store, mailer, mcfg, now, left,
                       rate=float(os.environ.get("MAIL_RATE", "1")))
    log.info("campaign %s", out)
    return out

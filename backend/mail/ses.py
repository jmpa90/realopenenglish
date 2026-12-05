"""The SES sender (API v2, SendEmail with raw content). The only code that sends email; tests use a fake.

    SesMailer(cfg).send(msg, to, bcc=()) -> message id

Every message goes through the configuration set (cfg.config_set), so its bounces and complaints reach
feedback.handle. Throttling is raised as Throttled for the caller to stop and resume later.
"""
from . import mime


class Throttled(Exception):
    """SES said slow down (or the daily quota is used up): stop this run; the next one goes on."""


class Rejected(Exception):
    """SES refused this one message (a bad address, a suppressed one): skip it, never retry it."""


class SesMailer:
    def __init__(self, cfg, client=None):
        self.cfg, self._client = cfg, client

    def client(self):
        if self._client is None:
            import boto3
            self._client = boto3.client("sesv2")
        return self._client

    def send(self, msg, to, bcc=()):
        if not self.cfg.on:
            raise RuntimeError("email is off: no sender address is configured")
        raw = mime.build(msg, self.cfg.sender, to, self.cfg.reply_to)
        dest = {"ToAddresses": [to]}
        if bcc:
            dest["BccAddresses"] = list(bcc)
        try:
            got = self.client().send_email(
                FromEmailAddress=self.cfg.sender, Destination=dest, Content={"Raw": {"Data": raw}},
                ConfigurationSetName=self.cfg.config_set,
                EmailTags=[{"Name": k, "Value": v} for k, v in msg.tags.items()])
        except Exception as e:   # botocore's ClientError, without importing botocore here
            code = getattr(e, "response", {}).get("Error", {}).get("Code", "")
            if code in ("TooManyRequestsException", "LimitExceededException", "Throttling", "SendingPausedException"):
                raise Throttled(code) from e
            if code in ("MessageRejected", "MailFromDomainNotVerifiedException", "BadRequestException",
                        "AccountSuspendedException", "NotFoundException"):
                raise Rejected(code) from e
            raise
        return got.get("MessageId", "")

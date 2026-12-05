"""The worker's reach into AWS: the table, the site bucket, the queue, the owner's notifications and the two
parameters it reads. Thin on purpose: test_worker.py replaces each with an in-memory fake."""
import json
import os
import time
from decimal import Decimal


def _plain(v):
    if isinstance(v, Decimal):
        return int(v) if v == int(v) else float(v)
    if isinstance(v, dict):
        return {k: _plain(x) for k, x in v.items()}
    if isinstance(v, list):
        return [_plain(x) for x in v]
    return v


def _dyn(v):
    if isinstance(v, float):
        return Decimal(str(round(v, 6)))
    if isinstance(v, dict):
        return {k: _dyn(x) for k, x in v.items()}
    if isinstance(v, list):
        return [_dyn(x) for x in v]
    return v


class Table:
    def __init__(self, name):
        import boto3
        self.t = boto3.resource("dynamodb").Table(name)

    def get(self, pk):
        item = self.t.get_item(Key={"pk": pk}, ConsistentRead=True).get("Item")
        return _plain(item) if item else None

    def put(self, item, only_if_absent=False):
        from botocore.exceptions import ClientError
        try:
            kw = {"ConditionExpression": "attribute_not_exists(pk)"} if only_if_absent else {}
            self.t.put_item(Item=_dyn(item), **kw)
            return True
        except ClientError as e:
            if e.response["Error"]["Code"] == "ConditionalCheckFailedException":
                return False
            raise

    def add(self, pk, field, amount):
        got = self.t.update_item(Key={"pk": pk}, UpdateExpression="ADD #f :n", ExpressionAttributeNames={"#f": field},
                                 ExpressionAttributeValues={":n": _dyn(amount)}, ReturnValues="UPDATED_NEW")
        return _plain(got["Attributes"][field])

    def acquire(self, pk, seconds):
        """A lease: True when this caller holds it for the next 'seconds'."""
        from botocore.exceptions import ClientError
        now = int(time.time())
        try:
            self.t.put_item(Item={"pk": pk, "until": now + seconds}, ConditionExpression="attribute_not_exists(pk) OR #u < :now",
                            ExpressionAttributeNames={"#u": "until"}, ExpressionAttributeValues={":now": now})
            return True
        except ClientError as e:
            if e.response["Error"]["Code"] == "ConditionalCheckFailedException":
                return False
            raise

    def release(self, pk):
        self.t.delete_item(Key={"pk": pk})


class Bucket:
    def __init__(self, name):
        import boto3
        self.s3, self.name = boto3.client("s3"), name

    def put_json(self, key, obj, max_age):
        self.s3.put_object(Bucket=self.name, Key=key, Body=json.dumps(obj, ensure_ascii=False, indent=1).encode(),
                           ContentType="application/json; charset=utf-8", CacheControl=f"public, max-age={max_age}")

    def delete(self, key):
        self.s3.delete_object(Bucket=self.name, Key=key)


class Queue:
    def __init__(self, url):
        import boto3
        self.sqs, self.url = boto3.client("sqs"), url

    def send(self, message, delay=0):
        self.sqs.send_message(QueueUrl=self.url, MessageBody=json.dumps(message), DelaySeconds=min(900, int(delay)))


class Notifier:
    def __init__(self, topic_arn):
        import boto3
        self.sns, self.arn = boto3.client("sns"), topic_arn

    def publish(self, subject, text):
        self.sns.publish(TopicArn=self.arn, Subject=subject[:99], Message=text)


class Params:
    """SSM parameters, read when needed and kept for a few minutes. The key is never logged."""
    def __init__(self, prefix):
        import boto3
        self.ssm, self.prefix, self.cache = boto3.client("ssm"), prefix, (0.0, {})

    def _all(self):
        if time.time() - self.cache[0] > 120:
            names = [f"{self.prefix}/{n}" for n in ("anthropic-api-key", "anthropic-workspace-id", "session-key", "public-base-url",
                                                    "mail-from", "owner-email", "mail-reply-to")]
            got = self.ssm.get_parameters(Names=names, WithDecryption=True)
            self.cache = (time.time(), {p["Name"].rsplit("/", 1)[1]: p["Value"] for p in got["Parameters"]})
        return self.cache[1]

    def get(self, name):
        return self._all().get(name, "")


class Mailer:
    """SES through backend/mail, configured from the parameters each time (email may be switched on or off)."""
    def __init__(self, params):
        self.params = params

    def send(self, msg, to, bcc=()):
        from mail.config import MailConfig
        from mail.ses import SesMailer
        return SesMailer(MailConfig.from_params(self.params.get)).send(msg, to, bcc)


def from_env():
    env = os.environ
    params = Params(env.get("SSM_PREFIX", "/realopenenglish"))
    return dict(store=Table(env["TABLE"]), bucket=Bucket(env["BUCKET"]), queue=Queue(env["QUEUE_URL"]),
                notifier=Notifier(env["NOTIFY_TOPIC"]), params=params, mailer=Mailer(params))

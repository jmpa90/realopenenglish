"""The site's DynamoDB table as the mail Lambda uses it: the API's operations plus a lease and a scan of one key
prefix (the subscribers, mail#...). Tests use an in-memory stand-in with the same methods (test_support.py)."""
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

    def delete(self, pk):
        self.t.delete_item(Key={"pk": pk})

    def add(self, pk, field, amount=1, ttl=None):
        expr, values, names = "ADD #f :n", {":n": _dyn(amount)}, {"#f": field}
        if ttl:
            expr += " SET #t = if_not_exists(#t, :t)"
            values[":t"], names["#t"] = ttl, "ttl"
        got = self.t.update_item(Key={"pk": pk}, UpdateExpression=expr, ExpressionAttributeValues=values,
                                 ExpressionAttributeNames=names, ReturnValues="UPDATED_NEW")
        return _plain(got["Attributes"][field])

    def acquire(self, pk, seconds):
        from botocore.exceptions import ClientError
        now = int(time.time())
        try:
            self.t.put_item(Item={"pk": pk, "until": now + seconds, "ttl": now + seconds + 86400},
                            ConditionExpression="attribute_not_exists(pk) OR #u < :now",
                            ExpressionAttributeNames={"#u": "until"}, ExpressionAttributeValues={":now": now})
            return True
        except ClientError as e:
            if e.response["Error"]["Code"] == "ConditionalCheckFailedException":
                return False
            raise

    def release(self, pk):
        self.t.delete_item(Key={"pk": pk})

    def scan(self, prefix, start=None, limit=100):
        """One page of items whose key starts with prefix: (items, next start or None). A scan reads the whole
        table page by page; the table is small (accounts, counters, generator jobs), so this costs cents."""
        from boto3.dynamodb.conditions import Attr
        kw = {"FilterExpression": Attr("pk").begins_with(prefix), "Limit": limit}
        if start:
            kw["ExclusiveStartKey"] = {"pk": start}
        got = self.t.scan(**kw)
        nxt = got.get("LastEvaluatedKey")
        return [_plain(i) for i in got.get("Items", [])], (nxt["pk"] if nxt else None)

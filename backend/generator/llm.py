"""The Claude API calls of the lesson generator, through the official anthropic SDK (vendored into the Lambda package).

Every call: model claude-opus-5-5, adaptive thinking, an explicit effort, streaming with get_final_message(), the
server-side refusal fallback ("default"), structured output, and stop_reason checked before the content is used.
The large system prompt carries a cache breakpoint (1 hour), so repairs and the review read it from the cache.
"""
import json
import re
from dataclasses import dataclass, field

import anthropic

MODEL = "claude-opus-5-5"
FALLBACK_BETA = "server-side-fallback-2026-07-01"
# USD per million tokens: input, output, cache read. Cache writes: 1.25x input (5 minutes), 2x input (1 hour).
PRICES = {"claude-opus-5-5": (4.0, 20.0, 0.20), "claude-opus-5": (5.0, 25.0, 0.50), "claude-opus-4-8": (5.0, 25.0, 0.50)}
WORST = (5.0, 25.0, 0.50)   # an unknown model (a fallback we did not expect) is priced high, never low


class CallError(Exception):
    """A call that produced nothing usable. cost and usage are what it was billed anyway."""
    kind = "error"

    def __init__(self, message, cost=0.0, usage=None):
        super().__init__(message)
        self.cost, self.usage = cost, usage or {}


class Refused(CallError):
    kind = "refused"      # stop_reason refusal, after the fallback model too


class Truncated(CallError):
    kind = "max_tokens"   # stop_reason max_tokens: the JSON is cut and never used


class Transient(CallError):
    kind = "transient"    # rate limit, overload, server error, network: try again later


class KeyProblem(CallError):
    kind = "key"          # the stored key is wrong, revoked or lacks permission


class Unparsed(CallError):
    kind = "unparsed"     # a free-form answer whose JSON block does not parse: the repair loop gets the reason


class Fatal(CallError):
    kind = "fatal"        # a request we built wrongly; trying again will not help


@dataclass
class Result:
    data: dict
    cost: float
    usage: dict = field(default_factory=dict)
    model: str = MODEL


def _n(x):
    return int(x or 0)


def cost_of(message):
    """Estimated USD of one response, from its usage (per iteration when a fallback model served part of it)."""
    usage = message.usage
    iterations = [i for i in (getattr(usage, "iterations", None) or []) if getattr(i, "type", "") in ("message", "fallback_message")]
    rows = iterations or [usage]
    total, tokens = 0.0, {"input": 0, "output": 0, "cache_write": 0, "cache_read": 0}
    for it in rows:
        model = getattr(it, "model", None) or getattr(message, "model", None) or MODEL
        p_in, p_out, p_read = PRICES.get(str(model), WORST)
        write = _n(getattr(it, "cache_creation_input_tokens", 0))
        cc = getattr(it, "cache_creation", None)
        w1h = _n(getattr(cc, "ephemeral_1h_input_tokens", 0)) if cc else 0
        w5m = write - w1h
        total += (_n(it.input_tokens) * p_in + _n(it.output_tokens) * p_out + _n(getattr(it, "cache_read_input_tokens", 0)) * p_read
                  + w5m * p_in * 1.25 + w1h * p_in * 2.0) / 1e6
        tokens["input"] += _n(it.input_tokens)
        tokens["output"] += _n(it.output_tokens)
        tokens["cache_write"] += write
        tokens["cache_read"] += _n(getattr(it, "cache_read_input_tokens", 0))
    return round(total, 6), tokens


WORKSPACE_HEADER = "anthropic-workspace-id"   # required with a key that is not scoped to a workspace


def _clean(text, limit=1500):
    """An error message as stored and logged: whole (up to limit), with anything shaped like a key taken out."""
    return re.sub(r"sk-ant-[A-Za-z0-9_-]+", "[key]", str(text))[:limit]


_FENCE = re.compile(r"```(?:json)?[ \t]*\n(.*?)\n```", re.S)


def json_block(text, cost=0.0, tokens=None):
    """The JSON object of a free answer: its last ```json block, else the text from the first { to the last }."""
    blocks = _FENCE.findall(text)
    body = blocks[-1] if blocks else text[text.find("{"):text.rfind("}") + 1]
    try:
        data = json.loads(body)
    except ValueError as e:
        raise Unparsed(f"the JSON block does not parse: {e}", cost, tokens) from e
    if not isinstance(data, dict):
        raise Unparsed("the JSON block is not an object", cost, tokens)
    return data


class Claude:
    def __init__(self, api_key=None, client=None, workspace_id=None):
        # max_retries: the SDK retries rate limits, overloads and connection errors itself before raising.
        # A workspace id goes in the SDK's default headers, which it sends on every request.
        headers = {WORKSPACE_HEADER: workspace_id} if workspace_id else None
        self.client = client or anthropic.Anthropic(api_key=api_key, max_retries=3, timeout=840.0, default_headers=headers)

    def call(self, *, system, user, schema, effort, max_tokens=64000, cache=True, timeout=None):
        """schema: a JSON Schema for structured output, or None for a free answer holding one ```json block."""
        sys_block = {"type": "text", "text": system}
        if cache:
            sys_block["cache_control"] = {"type": "ephemeral", "ttl": "1h"}
        client = self.client.with_options(timeout=timeout) if timeout else self.client
        try:
            with client.beta.messages.stream(
                model=MODEL,
                max_tokens=max_tokens,
                system=[sys_block],
                messages=[{"role": "user", "content": user}],
                thinking={"type": "adaptive"},
                output_config={"effort": effort, **({"format": {"type": "json_schema", "schema": schema}} if schema else {})},
                betas=[FALLBACK_BETA],
                fallbacks="default",
            ) as stream:
                message = stream.get_final_message()
        except anthropic.AuthenticationError as e:
            raise KeyProblem(_clean(f"authentication {e.status_code}: {e.message}")) from e
        except anthropic.PermissionDeniedError as e:
            raise KeyProblem(_clean(f"permission {e.status_code}: {e.message}")) from e
        except anthropic.BadRequestError as e:
            if "workspace" in str(e.message).lower():   # a key not scoped to a workspace, sent without the header
                raise KeyProblem(_clean(f"workspace {e.status_code}: {e.message}")) from e
            raise Fatal(_clean(f"bad request {e.status_code}: {e.message}")) from e
        except anthropic.NotFoundError as e:
            raise Fatal(_clean(f"not found {e.status_code}: {e.message}")) from e
        except anthropic.RateLimitError as e:
            raise Transient(_clean(f"rate limited {e.status_code}: {e.message}")) from e
        except anthropic.APIStatusError as e:   # 5xx, overloaded, and an error event in the middle of the stream
            if e.status_code and 400 <= e.status_code < 500 and e.status_code not in (408, 409, 429):
                raise Fatal(_clean(f"api error {e.status_code}: {e.message}")) from e
            raise Transient(_clean(f"api error {e.status_code}: {e.message}")) from e
        except anthropic.APIConnectionError as e:   # includes timeouts
            raise Transient(_clean(f"connection: {e}")) from e

        cost, tokens = cost_of(message)
        if message.stop_reason == "refusal":
            details = getattr(message, "stop_details", None)
            raise Refused(f"refusal ({getattr(details, 'category', None)})", cost, tokens)
        if message.stop_reason == "max_tokens":
            raise Truncated("the answer reached max_tokens", cost, tokens)
        text = next((b.text for b in message.content if b.type == "text"), None)
        if text is None:
            raise Fatal(f"no text in the answer (stop_reason {message.stop_reason})", cost, tokens)
        if schema is None:
            data = json_block(text, cost, tokens)
        else:
            try:
                data = json.loads(text)
            except ValueError as e:
                raise Fatal("the answer is not JSON", cost, tokens) from e
        return Result(data, cost, tokens, str(getattr(message, "model", MODEL)))

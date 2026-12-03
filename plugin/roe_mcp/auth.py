"""Who is calling: resolves the bearer token ChatGPT sends to an account on the site.

The MCP server is an OAuth resource server only. Access tokens are the site's own signed tokens
(backend/app.py sign/verify, HS256) with the MCP endpoint as audience, the account id as subject and a scope
list. Nothing issues them in production yet: the authorization server in front of the site's Google sign-in is
future work (docs/plugin/findings.md, section 3). `mint_access_token` is what it would do; tests and local
runs use it.
"""
import time
import types
from pathlib import Path

from mcp.server.auth.middleware.auth_context import get_access_token
from mcp.server.auth.provider import AccessToken

from .classes import ClassError

SCOPE = "classes"
ACCESS_TTL = 3600

_path = Path(__file__).resolve().parents[2] / "backend" / "app.py"
site_backend = types.ModuleType("roe_site_backend")   # the site's backend: one token scheme, not two
site_backend.__file__ = str(_path)
exec(compile(_path.read_text(encoding="utf-8"), str(_path), "exec"), site_backend.__dict__)   # writes no .pyc


def mint_access_token(account_id, key, resource, scopes=(SCOPE,), ttl=ACCESS_TTL):
    return site_backend.sign({"sub": account_id, "scope": " ".join(scopes)}, key, resource, ttl)


class SiteTokenVerifier:
    """mcp.server.auth.provider.TokenVerifier: accepts only unexpired tokens signed for this MCP endpoint."""

    def __init__(self, key, resource):
        self.key = key if isinstance(key, bytes) else key.encode()
        self.resource = resource

    async def verify_token(self, token):
        claims = site_backend.verify(token, self.key, self.resource)
        if not claims or not isinstance(claims.get("sub"), str) or not claims["sub"]:
            return None
        return AccessToken(token=token, client_id=str(claims.get("client_id") or "chatgpt"),
                           scopes=str(claims.get("scope") or "").split(), expires_at=int(claims["exp"]),
                           resource=self.resource, subject=claims["sub"])


def account_id(dev_account=None):
    """The account of the current request. `dev_account` is the fixed account of a server run without auth."""
    if dev_account:
        return dev_account
    token = get_access_token()
    if not token or not token.subject or token.expires_at < time.time():
        raise ClassError("unauthenticated", "No learner is signed in.")
    return token.subject

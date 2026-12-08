"""The security headers CloudFront adds to every answer: the response headers policies of infra/site.yaml, read from
the template itself. tests/local_server.py sends them, so the browser walk runs under the very policy the site gets
(docs/security-headers.md); infra/test_site.py checks this reading against the template. Needs PyYAML.

  Edge().apply(path, headers) -> the headers of an answer to `path` after CloudFront: the behaviour whose path pattern
  matches first (else the default) adds its policy's headers; one with Override false keeps the origin's own.
"""
import fnmatch
from pathlib import Path

TEMPLATE = Path(__file__).resolve().parent.parent / "infra" / "site.yaml"


def load(text=None):
    """infra/site.yaml as data; a !Ref or !Sub is kept as {"Ref": ...} / {"Sub": ...}."""
    import yaml

    class Loader(yaml.SafeLoader):
        pass

    def tag(loader, suffix, node):
        if isinstance(node, yaml.ScalarNode):
            value = loader.construct_scalar(node)
        elif isinstance(node, yaml.SequenceNode):
            value = loader.construct_sequence(node, deep=True)
        else:
            value = loader.construct_mapping(node, deep=True)
        return {suffix: value}
    Loader.add_multi_constructor("!", tag)
    return yaml.load(text if text is not None else TEMPLATE.read_text(encoding="utf-8"), Loader=Loader)


def headers_of(config):
    """[(header, value, override)] of a ResponseHeadersPolicyConfig, as CloudFront writes them."""
    sec = config.get("SecurityHeadersConfig") or {}
    out = []
    h = sec.get("StrictTransportSecurity")
    if h:
        value = f"max-age={h['AccessControlMaxAgeSec']}" + ("; includeSubDomains" if h.get("IncludeSubdomains") else "") \
            + ("; preload" if h.get("Preload") else "")
        out.append(("Strict-Transport-Security", value, bool(h.get("Override"))))
    if "ContentTypeOptions" in sec:
        out.append(("X-Content-Type-Options", "nosniff", bool(sec["ContentTypeOptions"].get("Override"))))
    if "FrameOptions" in sec:
        out.append(("X-Frame-Options", sec["FrameOptions"]["FrameOption"], bool(sec["FrameOptions"].get("Override"))))
    if "ReferrerPolicy" in sec:
        out.append(("Referrer-Policy", sec["ReferrerPolicy"]["ReferrerPolicy"], bool(sec["ReferrerPolicy"].get("Override"))))
    if "ContentSecurityPolicy" in sec:
        csp = sec["ContentSecurityPolicy"]
        out.append(("Content-Security-Policy", csp["ContentSecurityPolicy"], bool(csp.get("Override"))))
    return out


class Edge:
    def __init__(self, template=None):
        t = template if template is not None else load()
        res = t["Resources"]
        dist = res["Distribution"]["Properties"]["DistributionConfig"]

        def policy(behaviour):
            ref = behaviour.get("ResponseHeadersPolicyId")
            return headers_of(res[ref["Ref"]]["Properties"]["ResponseHeadersPolicyConfig"]) if ref else []
        self.paths = [(b["PathPattern"], policy(b)) for b in dist.get("CacheBehaviors") or []]
        self.default = policy(dist["DefaultCacheBehavior"])

    def policy(self, path):
        for pattern, headers in self.paths:   # CloudFront: "*" matches "/" too, and the first pattern that matches wins
            if fnmatch.fnmatchcase(path, pattern):
                return headers
        return self.default

    def apply(self, path, headers):
        out = dict(headers)
        for name, value, override in self.policy(path):
            mine = [k for k in out if k.lower() == name.lower()]
            if override or not mine:
                for k in mine:
                    del out[k]
                out[name] = value
        return out

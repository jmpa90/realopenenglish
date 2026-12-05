"""A small template renderer for the emails: a strict subset of Mustache, standard library only.

    render(template, context, partials=None, html=True) -> str

  {{name}}         the value, HTML-escaped when html=True (the .txt templates render with html=False)
  {{{name}}}       the value as it is (markup built by the code, never learner text)
  {{a.b}}          a dotted name; {{.}} is the current item of a list
  {{#name}}..{{/name}}  a list: once per item, the item on top of the context; a dict: once, on top; any other
                   true value: once; false, None, "" and [] render nothing
  {{^name}}..{{/name}}  only when the value is false or empty
  {{> name}}       a partial (from the partials mapping), rendered with the current context
  {{! text}}       a comment
A section, comment or partial tag alone on its line leaves no empty line behind (Mustache's "standalone" rule).

Strict on purpose: a name that is not in the context raises KeyError (a typo in a template fails its test instead
of sending an email with a hole in it), and so does an unclosed or mismatched section.
"""
import re

TAG = re.compile(r"\{\{(\{|[#^/>!]?)\s*([^}]*?)\s*\}?\}\}")
_ESC = {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}
_MISSING = object()
# A section, comment or partial tag alone on its line takes the line with it, as in Mustache ("standalone").
STANDALONE = re.compile(r"^[ \t]*(\{\{[#^/!>][^}]*\}\})[ \t]*\n", re.M)


def escape(value):
    return "".join(_ESC.get(c, c) for c in str(value))


def _parse(template):
    """The template as a tree: strings, ("var", name, raw), ("partial", name), ("section"|"inverted", name, children)."""
    template = STANDALONE.sub(lambda m: m.group(1), template)
    root, stack, pos = [], [], 0
    cur = root
    for m in TAG.finditer(template):
        if m.start() > pos:
            cur.append(template[pos:m.start()])
        pos = m.end()
        kind, name = m.group(1), m.group(2)
        if kind == "!":
            continue
        if kind in ("#", "^"):
            node = ("section" if kind == "#" else "inverted", name, [])
            cur.append(node)
            stack.append((node, cur))
            cur = node[2]
        elif kind == "/":
            if not stack or stack[-1][0][1] != name:
                raise ValueError(f"closing {{{{/{name}}}}} without its opening tag")
            cur = stack.pop()[1]
        elif kind == ">":
            cur.append(("partial", name))
        else:
            if kind == "{" and not m.group(0).endswith("}}}"):
                raise ValueError(f"unclosed {{{{{{{name}}}")
            cur.append(("var", name, kind == "{"))
    if stack:
        raise ValueError(f"section {{{{#{stack[-1][0][1]}}}}} is never closed")
    if pos < len(template):
        cur.append(template[pos:])
    return root


def _lookup(stack, name):
    if name == ".":
        return stack[-1]
    first, *rest = name.split(".")
    value = _MISSING
    for ctx in reversed(stack):
        if isinstance(ctx, dict) and first in ctx:
            value = ctx[first]
            break
    if value is _MISSING:
        raise KeyError(f"the template asks for '{name}', which is not in the context")
    for part in rest:
        if not isinstance(value, dict) or part not in value:
            raise KeyError(f"the template asks for '{name}', which is not in the context")
        value = value[part]
    return value


def _render(nodes, stack, partials, html):
    out = []
    for node in nodes:
        if isinstance(node, str):
            out.append(node)
            continue
        kind, name = node[0], node[1]
        if kind == "partial":
            if name not in partials:
                raise KeyError(f"no partial named '{name}'")
            out.append(_render(_parse(partials[name]), stack, partials, html))
            continue
        value = _lookup(stack, name)
        if kind == "var":
            text = "" if value is None else str(value)
            out.append(text if node[2] or not html else escape(text))
        elif kind == "inverted":
            if not value:
                out.append(_render(node[2], stack, partials, html))
        elif isinstance(value, (list, tuple)):
            for item in value:
                out.append(_render(node[2], stack + [item], partials, html))
        elif isinstance(value, dict):
            out.append(_render(node[2], stack + [value], partials, html))
        elif value:
            out.append(_render(node[2], stack, partials, html))
    return "".join(out)


def render(template, context, partials=None, html=True):
    return _render(_parse(template), [context], partials or {}, html)

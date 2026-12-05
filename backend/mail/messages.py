"""Every email the site sends, built from the templates in templates/: HTML and plain text, Spanish.

  confirm(cfg, acct, email, lists, nonce, name)           double opt-in (the welcome)
  ready(cfg, acct, name, topic_name, emoji, words)        "tus clases de X están listas"
  weekly(cfg, acct, digest, name)                         the learner's own phrases of the week, with audio links
  monthly(cfg, acct, issue, name)                         the newsletter (issues/YYYY-MM.json)
  owner(cfg, kind, subject, text, **parts)                the owner's emails: the plain text they always had, and HTML

No tracking: no pixels, no redirects, no parameters added to links. Images come only from the site itself.
"""
import time
from dataclasses import dataclass, field
from pathlib import Path

from . import links
from .render import render

TEMPLATES = Path(__file__).resolve().parent / "templates"
LIST_INFO = {
    "weekly": ("Ánimo semanal", "Los lunes, tus frases de la semana para escucharlas otra vez."),
    "ready": ("Tus clases propias", "Un aviso cuando estén listas las clases de un tema que pediste."),
    "news": ("Boletín mensual", "Una vez al mes: tres frases, un cuento corto y novedades del sitio."),
}
UNSUB_LABEL = {"weekly": "Dejar de recibir el ánimo semanal", "ready": "Dejar de recibir estos avisos",
               "news": "Dejar de recibir el boletín", "all": "No quiero ningún correo"}
REASON = {
    "confirm": "Te llega porque alguien pidió correos de Ya Entendí con esta dirección, en «Sobre mí».",
    "ready": "Te llega porque pediste un aviso cuando tus clases propias estén listas (Sobre mí → Correos).",
    "weekly": "Te llega porque pediste el ánimo semanal de Ya Entendí (Sobre mí → Correos).",
    "monthly": "Te llega porque pediste el boletín mensual de Ya Entendí (Sobre mí → Correos).",
}
LIST_OF = {"confirm": "all", "ready": "ready", "weekly": "weekly", "monthly": "news"}
_cache = {}


def template(name):
    if name not in _cache:
        _cache[name] = (TEMPLATES / name).read_text(encoding="utf-8")
    return _cache[name]


PARTIALS = {n: lambda n=n: template(f"_{n}.html") for n in ("head", "button", "phrase", "facts", "groups")}


@dataclass
class Message:
    kind: str
    subject: str
    html: str
    text: str
    headers: dict = field(default_factory=dict)
    tags: dict = field(default_factory=dict)


def _partials(fmt):
    if fmt == "txt":
        return {"groups": template("_groups.txt")}
    return {n: f() for n, f in PARTIALS.items()}


def _build(cfg, kind, ctx, footer_html, footer_text, headers=None, tmpl=None):
    tmpl = tmpl or kind
    ctx = dict(ctx, base_url=cfg.base_url)
    body = render(template(tmpl + ".html"), ctx, _partials("html"))
    html = render(template("layout.html"), dict(ctx, body=body.rstrip("\n"), footer=footer_html.rstrip("\n")))
    text = render(template(tmpl + ".txt"), ctx, _partials("txt"), html=False).strip("\n") + "\n"
    if footer_text:
        text += "\n" + footer_text
    return Message(kind, ctx["subject"], html, text, headers or {}, {"kind": kind})


def _learner(cfg, kind, acct, ctx):
    lst = LIST_OF[kind]
    unsub = links.unsubscribe(cfg, acct, lst)
    foot = {"reason": REASON[kind], "unsub_url": unsub, "unsub_label": UNSUB_LABEL[lst],
            "prefs_url": links.prefs(cfg, acct), "base_url": cfg.base_url}
    headers = {"List-Unsubscribe": f"<{unsub}>", "List-Unsubscribe-Post": "List-Unsubscribe=One-Click"}
    return _build(cfg, kind, ctx, render(template("_footer.html"), foot), render(template("_footer.txt"), foot, html=False),
                  headers)


def _first(name):
    return (name or "").strip().split(" ")[0][:30]


def confirm(cfg, acct, email, lists, nonce, name="", now=None):
    chosen = [{"label": LIST_INFO[k][0], "hint": LIST_INFO[k][1]} for k in LIST_INFO if lists.get(k)]
    return _learner(cfg, "confirm", acct, {
        "subject": "Confirma tus correos de Ya Entendí", "preheader": "Un toque y listo: sin confirmar, no te enviamos nada.",
        "eyebrow": "Un paso más", "title": "Confirma tu correo", "pic": "rosa", "name": _first(name), "email": email,
        "lists": chosen, "button": {"label": "Sí, quiero recibirlos", "url": links.confirm(cfg, acct, nonce, now)}})


def ready(cfg, acct, name, topic_name, emoji, words):
    title = f"Tus clases de {topic_name} están listas"
    return _learner(cfg, "ready", acct, {
        "subject": title, "preheader": f"Tres clases sobre {topic_name}, con frases para contarlo en inglés.",
        "eyebrow": "Nuevo", "title": title, "pic": "explica", "name": _first(name), "words": words or topic_name,
        "button": {"label": f"Empezar con {emoji} {topic_name}".replace("  ", " "), "url": cfg.base_url + "/"}})


def audio_url(cfg, a):
    """A phrase's recording on the site, "k1/<key>" -> audio/k1/f/<key>-n.mp3 (MP3 plays in every mail app's
    browser; the page's own files, tools/audio/README.md). Empty when the phrase has no recording."""
    if not a or "/" not in a:
        return ""
    ver, k = a.split("/", 1)
    return f"{cfg.base_url}/audio/{ver}/f/{k}-n.mp3"


def _phrases(cfg, items):
    return [{"en": p["en"], "es": p.get("es", ""), "say": p.get("say", ""), "audio": audio_url(cfg, p.get("a", ""))}
            for p in items]


def weekly(cfg, acct, digest, name="", now=None):
    now = time.time() if now is None else now
    ph, days = digest.get("ph") or [], int(digest.get("days") or 0)
    fresh = now - int(digest.get("at") or 0) <= 8 * 86400
    who = _first(digest.get("name") or name)
    if fresh and days >= 3:
        lead = f"¡Qué buena semana! Practicaste {days} días. Lo que dices en inglés ya es bastante."
    elif fresh and days >= 1:
        lead = ("Esta semana practicaste un día, y eso cuenta." if days == 1 else
                f"Esta semana practicaste {days} días, y eso cuenta.") + " Lo que aprendiste no se va."
    else:
        lead = "Esta semana no alcanzaste a practicar, y no pasa nada. Tus frases siguen aquí, esperándote."
    first = ph[0]["en"] if ph else ""
    return _learner(cfg, "weekly", acct, {
        "subject": f"Esta semana dijiste: «{first}»" if len(first) <= 48 else "Tus frases de la semana",
        "preheader": "Tus propias frases en inglés, para escucharlas otra vez.", "eyebrow": "Tu semana en inglés",
        "title": f"{who}, esto ya lo dices en inglés" if who else "Esto ya lo dices en inglés", "pic": "cafe",
        "lead": lead, "intro": "Son frases tuyas, de tus clases. Escúchalas una vez y repítelas en voz alta:",
        "phrases": _phrases(cfg, ph),
        "tip": "escuchar y repetir una de tus frases ya cuenta como tu inglés del día. Son dos minutos.",
        "button": {"label": "Seguir con mi clase", "url": cfg.base_url + "/"}})


def monthly(cfg, acct, issue, name=""):
    story = dict(issue["story"])
    story["has_words"] = bool(story.get("words"))
    story.setdefault("words", [])
    return _learner(cfg, "monthly", acct, {
        "subject": issue["subject"], "preheader": issue["preheader"], "eyebrow": issue["eyebrow"],
        "title": issue["title"], "pic": issue.get("pic", "cafe"), "editorial": issue["editorial"],
        "phrases_intro": issue["phrases_intro"], "phrases": _phrases(cfg, issue["phrases"]), "story": story,
        "closing": issue.get("closing", ""), "button": {"label": issue.get("button", "Practicar hoy"), "url": cfg.base_url + "/"}})


def owner(cfg, kind, subject, text, eyebrow, title, paragraphs=(), facts=(), groups=(), files=(), button=None,
          command="", withdraw_days=0):
    """The owner's email: the plain text exactly as the SNS email had it, and the same in HTML."""
    ctx = {"subject": subject, "preheader": title, "eyebrow": eyebrow, "title": title, "pic": "", "text": text.rstrip("\n"),
           "paragraphs": list(paragraphs), "facts": [{"k": k, "v": v} for k, v in facts],
           "groups": [g for g in groups if g.get("items")], "files": list(files), "button": button or "",
           "command": command, "withdraw_days": withdraw_days}
    foot = render(template("_footer_owner.html"), {"base_url": cfg.base_url})
    return _build(cfg, kind, ctx, foot, "", tmpl="owner_ready" if kind == "owner-ready" else "owner_note")

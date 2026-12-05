#!/usr/bin/env python3
"""Writes every email, rendered with sample data, to preview/emails/ so the owner can look at them on the site
(noindex, linked from nowhere). The same files are the snapshots the tests compare against.

    python3 backend/mail/preview.py            write them
    python3 backend/mail/preview.py --check    fail when a template changed and the previews were not rebuilt

Sample data only: a made-up learner, a dummy signing key, links relative to the site (so images and links work on
the site itself and on tests/local_server.py).
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))

from mail import config, messages, owner  # noqa: E402
from mail.render import escape  # noqa: E402

ROOT = HERE.parent.parent
OUT = ROOT / "preview" / "emails"
NOW = 1796601600            # Monday 2026-12-07 00:00 UTC: fixed, so the previews never change by themselves
CFG = config.MailConfig("", b"preview-key-not-a-secret", "Ya Entendí <hola@example.cl>", "owner@example.cl")
ACCT = "muestra"
JOB = {"topic": "gen-digital-marketing", "interest": "Marketing digital", "name_es": "Marketing digital", "cost": 1.07,
       "calls": 4, "repairs": 1, "reviews": 1, "tokens": {"input": 2100, "cache_write": 34120, "cache_read": 68240,
                                                         "output": 21380},
       "nits": ["«I like the ads» → «I like good ads» (sesión 2, frase 3)"],
       "warnings": ["«campaign»: la palabra está sobre el nivel de la unidad 1 (B1)"]}
ENTRY = {"emoji": "📣", "name_es": "Marketing digital", "path": "content/generated/gen-digital-marketing/"}


def issue(month):
    return json.loads((HERE / "issues" / f"{month}.json").read_text(encoding="utf-8"))


def samples():
    """(file name, title for the index, message)."""
    digest = {"name": "Catalina", "days": 4, "at": NOW - 86400, "ph": [
        {"en": "I like bees a lot.", "es": "Me gustan mucho las abejas.", "say": "ai laik bis a lat", "a": "k1/0b3kq9z1x7m"},
        {"en": "My favorite part is the honey.", "es": "Mi parte favorita es la miel.",
         "say": "mai FEI-vrit part is de JA-ni", "a": "k1/1c8ve2r0d4t"},
        {"en": "I want to see a hive.", "es": "Quiero ver una colmena.", "say": "ai uant tu si a jaiv"},
        {"en": "I'm from Valparaíso.", "es": "Soy de Valparaíso.", "say": "aim from Valparaíso"}]}
    quiet = dict(digest, days=0, at=NOW - 20 * 86400, ph=digest["ph"][:2])
    files = [f"/{ENTRY['path']}gen-digital-marketing-{n}.json" for n in (1, 2, 3)]
    text_ready = ("Se publicó un tema nuevo, escrito por Claude, aprobado por el validador y por el revisor.\n\n"
                  "Tema: 📣 Marketing digital (gen-digital-marketing)\n(… el texto completo que el generador ya envía …)\n")
    return [
        ("confirmar", "Confirmar el correo (doble confirmación)",
         messages.confirm(CFG, ACCT, "catalina@example.cl", {"weekly": True, "ready": True, "news": True}, "muestra-nonce",
                          "Catalina", now=NOW)),
        ("clases-listas", "«Tus clases de Marketing digital están listas»",
         messages.ready(CFG, ACCT, "Catalina", "Marketing digital", "📣", "marketing digital")),
        ("semanal", "Ánimo semanal (con sus frases y audio)", messages.weekly(CFG, ACCT, digest, now=NOW)),
        ("semanal-sin-practica", "Ánimo semanal, una semana sin práctica", messages.weekly(CFG, ACCT, quiet, now=NOW)),
        ("boletin-2026-12", "Boletín mensual: diciembre 2026", messages.monthly(CFG, ACCT, issue("2026-12"))),
        ("dueno-tema-nuevo", "Para el dueño: tema nuevo publicado",
         owner.topic_ready(CFG, JOB, ENTRY, text_ready, 3.42, 20, files, "/api/admin/withdraw?topic=gen-digital-marketing",
                           "aws sqs send-message --region us-east-2 --queue-url https://sqs.example/q --message-body "
                           "'{\"action\":\"withdraw\",\"topic\":\"gen-digital-marketing\"}'", 90)),
        ("dueno-no-publicado", "Para el dueño: tema no publicado",
         owner.failed_review(CFG, dict(JOB, issues=["La sesión 2 supone que la persona trabaja en marketing."]),
                             "Un tema generado NO se publicó…\n", 3.42, 20, 2)),
        ("dueno-resumen", "Para el dueño: resumen de un envío",
         owner.note(CFG, "Ya Entendí: envío semanal 2026-W50 terminado",
                    "El envío semanal terminó.\n\nUna copia de uno de los correos llegó aparte.", "Envío terminado",
                    facts=[("Enviados", "128"), ("Omitidos (sin frases)", "17"), ("Rechazados", "1"),
                           ("Direcciones bloqueadas", "2")])),
    ]


def page(name, msg):
    """The email as a preview page: the same HTML with noindex added."""
    return msg.html.replace("<head>\n", '<head>\n<meta name="robots" content="noindex, nofollow">\n', 1)


def index(items):
    rows = "\n".join(
        f'<li><a href="{n}.html">{escape(t)}</a> <span class="soft">· asunto: «{escape(m.subject)}» · '
        f'<a href="{n}.txt">texto plano</a></span></li>' for n, t, m in items)
    return f"""<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Correos de Ya Entendí (vista previa)</title>
<style>body{{font:18px/1.6 Lexend,system-ui,sans-serif;background:#FFFCF8;color:#1F2D5C;margin:0 auto;max-width:44rem;padding:1.5rem}}
h1{{font-family:'Bricolage Grotesque',system-ui,sans-serif}}a{{color:#2F4CB3;font-weight:600}}.soft{{color:#555A63;font-size:1rem}}
li{{margin:.6rem 0}}</style></head>
<body><h1>Correos de Ya Entendí</h1>
<p class="soft">Vista previa con datos de muestra. Ningún correo se envía mientras no haya un dominio (docs/email.md).
Ábrelos en el teléfono y en el computador; los enlaces de baja no funcionan aquí.</p>
<ul>
{rows}
</ul></body></html>
"""


def build():
    items = samples()
    out = {f"{n}.html": page(n, m) for n, _, m in items}
    out.update({f"{n}.txt": m.text for n, _, m in items})
    out["index.html"] = index(items)
    return out


def main(argv):
    files = build()
    if "--check" in argv:
        stale = [n for n, body in files.items() if not (OUT / n).is_file() or (OUT / n).read_text(encoding="utf-8") != body]
        extra = [p.name for p in OUT.glob("*") if p.name not in files] if OUT.is_dir() else []
        if stale or extra:
            print("preview/emails/ is out of date; run python3 backend/mail/preview.py:", ", ".join(stale + extra))
            return 1
        print(f"preview/emails/: {len(files)} files up to date")
        return 0
    OUT.mkdir(parents=True, exist_ok=True)
    for n, body in files.items():
        (OUT / n).write_text(body, encoding="utf-8")
    print(f"wrote {len(files)} files to {OUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

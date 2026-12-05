"""The owner's emails in HTML. The lesson generator's worker writes the same plain text as before (the SNS email
and the text part are that text, unchanged); this module lays the same facts out for the HTML part.

  topic_ready(cfg, job, entry, text, spend, cap, files, withdraw_url, command, withdraw_days)
  failed_review(cfg, job, text, spend, cap, max_reviews)
  note(cfg, subject, text, eyebrow="Aviso")      any other notice: the text in paragraphs
"""
from . import messages


def _tokens(job):
    t = job.get("tokens") or {}
    return (f"entrada {t.get('input', 0)}, caché escrita {t.get('cache_write', 0)}, caché leída {t.get('cache_read', 0)}, "
            f"salida {t.get('output', 0)}")


def _groups(job):
    return [
        {"name": "Cambios de la revisión", "note": "", "items": list(job.get("issues") or [])},
        {"name": "Retoques aplicados al aprobar", "note": "", "items": list(job.get("nits") or [])},
        {"name": "Retoques descartados", "note": "", "items": list(job.get("nits_dropped") or [])},
        {"name": "Avisos del validador que quedaron",
         "note": "No impiden publicar: son preguntas sobre cómo se lee una palabra o sobre su nivel.",
         "items": list(job.get("warnings") or [])},
        {"name": "Errores en archivos que este trabajo no escribió",
         "note": "No impidieron publicar: no son de este tema y hay que corregirlos aparte.",
         "items": list(job.get("foreign") or [])},
    ]


def topic_ready(cfg, job, entry, text, spend, cap, files, withdraw_url, command, withdraw_days):
    subject = f"Ya Entendí: clases nuevas sobre {entry['name_es']}"
    facts = [("Tema", f"{entry['emoji']} {entry['name_es']} ({job['topic']})"),
             ("Interés que lo pidió", f"«{job.get('interest', '')}»"),
             ("Costo de este tema", f"US$ {float(job.get('cost', 0)):.2f} en {int(job.get('calls', 0))} llamadas"),
             ("Tokens", _tokens(job)),
             ("Gastado este mes", f"US$ {spend:.2f} de {cap:.0f}"),
             ("Rondas", f"{int(job.get('repairs', 0))} reparaciones tras la última revisión, "
                        f"{int(job.get('reviews', 0))} revisiones")]
    return messages.owner(cfg, "owner-ready", subject, text, "Tema nuevo publicado", f"{entry['emoji']} {entry['name_es']}",
                          facts=facts, groups=_groups(job), files=[{"name": u.rsplit("/", 1)[-1], "url": u} for u in files],
                          button={"label": "Retirar este tema", "url": withdraw_url}, command=command,
                          withdraw_days=withdraw_days)


def failed_review(cfg, job, text, spend, cap, max_reviews):
    name = job.get("name_es") or job["topic"]
    t = job.get("tokens") or {}
    facts = [("Tema", f"{job.get('name_es', '')} ({job['topic']})"),
             ("Interés que lo pidió", f"«{job.get('interest', '')}»"),
             ("Costo estimado", f"US$ {float(job.get('cost', 0)):.2f} ({int(job.get('calls', 0))} llamadas; "
                                f"salida {t.get('output', 0)} tokens)"),
             ("Gastado este mes", f"US$ {spend:.2f} de {cap:.0f}")]
    groups = [{"name": "Lo que pidió cambiar en la última ronda", "note": "", "items": list(job.get("issues") or [])}]
    return messages.owner(cfg, "owner-failed", f"Ya Entendí: tema no publicado ({name})", text, "Tema no publicado", name,
                          paragraphs=[f"El revisor no lo aprobó en {max_reviews} rondas. Quien tenía ese interés sigue con "
                                      f"su clase general. El borrador queda guardado en la tabla (gen#{job['topic']})."],
                          facts=facts, groups=groups)


def note(cfg, subject, text, eyebrow="Aviso", facts=(), groups=()):
    title = subject.split(": ", 1)[-1]
    paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
    return messages.owner(cfg, "owner-note", subject, text, eyebrow, title[:1].upper() + title[1:],
                          paragraphs=paragraphs, facts=facts, groups=groups)

"""The small pages the email links open (confirm, unsubscribe, preferences), in the site's design D. Not indexed,
never framed, no referrer. Every form posts back to the same signed address."""
from . import LISTS
from .messages import LIST_INFO
from .render import escape

STYLE = """
@font-face{font-family:"Bricolage Grotesque";src:url("/assets/fonts/bricolage-grotesque-wght.woff2") format("woff2");font-weight:600 800}
@font-face{font-family:"Lexend";src:url("/assets/fonts/lexend-wght.woff2") format("woff2");font-weight:400 600}
*{box-sizing:border-box}body{margin:0;background:#FFFCF8;color:#1F2D5C;font:18px/1.6 Lexend,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
.wrap{max-width:34rem;margin:0 auto;padding:1rem 1.25rem 3rem}
.logo{display:inline-block;font:800 1.6rem/3rem "Bricolage Grotesque",system-ui,sans-serif;color:#1F2D5C;text-decoration:none;margin-bottom:.5rem}
.logo i{font-style:normal;color:#3E63DD;border-bottom:.14em solid #FFC53D}
.card{background:#fff;border:2px solid #E6E0D8;border-radius:1.6rem;padding:1.6rem 1.4rem}
h1{font:800 1.75rem/1.2 "Bricolage Grotesque",system-ui,sans-serif;margin:0 0 .6rem;letter-spacing:-.02em}
p{margin:0 0 .9rem}.soft{color:#555A63;font-size:1rem}
button{font:600 1.05rem Lexend,system-ui,sans-serif;min-height:3rem;padding:.75rem 1.4rem;border:0;border-bottom:4px solid #2A45A8;border-radius:.9rem;background:#3E63DD;color:#fff;cursor:pointer;width:100%}
a{color:#2F4CB3;font-weight:600}button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #1F2D5C;outline-offset:3px}
label{display:flex;gap:.8rem;align-items:flex-start;padding:.8rem 0;border-top:1px solid #E6E0D8;cursor:pointer}
input[type=checkbox]{width:1.6rem;height:1.6rem;margin:.15rem 0 0;accent-color:#3E63DD;flex:none}
label small{display:block;color:#555A63;font-size:1rem}
@media (prefers-color-scheme:dark){body{background:#12151D;color:#EEF1FA}.card{background:#1B2030;border-color:#2E3550}
.logo{color:#EEF1FA}.soft,label small{color:#BCC2D0}a{color:#A9BCFF}label{border-color:#2E3550}}
"""


def page(status, title, body):
    html = ('<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow">'
            '<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark">'
            f'<title>{escape(title)} · Ya Entendí</title><style>{STYLE}</style></head><body><div class="wrap">'
            '<a class="logo" href="/" aria-label="Ya Entendí, inicio"><span aria-hidden="true">Ya</span> <i aria-hidden="true">entendí</i></a>'
            f'<main class="card"><h1>{escape(title)}</h1>{body}</main></div></body></html>')
    return {"statusCode": status, "headers": {"cache-control": "no-store", "content-type": "text/html; charset=utf-8",
                                              "referrer-policy": "no-referrer", "x-frame-options": "DENY",
                                              "x-robots-tag": "noindex"}, "body": html}


def _hidden(q):
    return "".join(f'<input type="hidden" name="{escape(k)}" value="{escape(v)}">' for k, v in q.items())


def _names(lists):
    return ", ".join(LIST_INFO[k][0].lower() for k in LISTS if lists.get(k)) or "ninguno"


def invalid():
    return page(403, "Este enlace no sirve", '<p>El enlace venció, ya se usó o no está completo.</p>'
                '<p class="soft">Puedes elegir tus correos en Ya Entendí, en «Sobre mí» → «Correos».</p><p><a href="/">Ir a Ya Entendí</a></p>')


def off():
    return page(200, "Los correos están apagados", "<p>Por ahora Ya Entendí no envía correos. No te vamos a escribir.</p>"
                '<p><a href="/">Ir a Ya Entendí</a></p>')


def confirm_ask(q, item):
    want = (item or {}).get("want") or {}
    return page(200, "Confirma tu correo", f"<p>Vas a recibir: <b>{escape(_names(want))}</b>.</p>"
                f'<form method="post">{_hidden(q)}<button type="submit">Sí, quiero recibirlos</button></form>'
                '<p class="soft" style="margin-top:1rem">Si no fuiste tú, cierra esta página: no pasa nada.</p>')


def confirmed(item, prefs_url):
    return page(200, "¡Listo! Correo confirmado", f"<p>Vas a recibir: <b>{escape(_names(item['lists']))}</b>.</p>"
                f'<p class="soft">Puedes cambiarlo cuando quieras en «Sobre mí» o en <a href="{escape(prefs_url)}">esta página</a>. '
                'Cada correo trae un enlace para dejar de recibirlo, sin iniciar sesión.</p><p><a href="/">Ir a mi clase</a></p>')


def unsubscribe_ask(q):
    """What the link in an email opens: one button, so a scanner that follows every link unsubscribes nobody."""
    lst = q.get("l", "all")
    what = "ningún correo de Ya Entendí" if lst == "all" else f"el correo «{LIST_INFO[lst][0]}»"
    return page(200, "¿Dejar de recibirlo?", f"<p>Si tocas el botón, ya no vas a recibir {escape(what)}.</p>"
                f'<form method="post">{_hidden(q)}<button type="submit">Dejar de recibirlo</button></form>'
                '<p class="soft" style="margin-top:1rem">Si llegaste aquí sin querer, cierra esta página: no cambia nada.</p>')


def unsubscribed(lst, prefs_url):
    what = "ningún correo de Ya Entendí" if lst == "all" else f"el correo «{LIST_INFO[lst][0]}»"
    return page(200, "Listo, no te lo enviamos más", f"<p>Ya no vas a recibir {escape(what)}.</p>"
                f'<p class="soft">¿Fue sin querer? <a href="{escape(prefs_url)}">Elige qué correos recibir</a>.</p>'
                '<p><a href="/">Ir a Ya Entendí</a></p>')


def prefs_form(q, item, saved=False, blocked=False):
    if blocked:
        return page(200, "Tus correos", "<p>No podemos enviar correos a esta dirección: un correo anterior rebotó o se "
                    "marcó como no deseado. Por eso no te escribimos.</p><p><a href=\"/\">Ir a Ya Entendí</a></p>")
    lists = (item or {}).get("lists") or {}
    boxes = "".join(
        f'<label><input type="checkbox" name="{k}" value="1"{" checked" if lists.get(k) else ""}>'
        f'<span><b>{escape(LIST_INFO[k][0])}</b><small>{escape(LIST_INFO[k][1])}</small></span></label>' for k in LISTS)
    note = '<p role="status"><b>Guardado.</b></p>' if saved else ""
    return page(200, "Tus correos", f"{note}<p class=\"soft\">Marca los que quieres recibir. Sin marcar, no te escribimos.</p>"
                f'<form method="post">{_hidden(q)}<input type="hidden" name="save" value="1">{boxes}'
                '<button type="submit" style="margin-top:1rem">Guardar</button></form>')

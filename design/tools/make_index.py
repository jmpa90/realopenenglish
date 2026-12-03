"""Write design/index.html, the review page: python3 design/tools/make_index.py

The page shows the overview pictures that are committed and links every mock-up. The per-device screenshots
are not committed (see design/README.md); `node design/tools/shots.js --variants` writes them to screens/.
"""
import json
import pathlib
from common import VIEWS, NAME, DOMAIN

ROOT = pathlib.Path(__file__).resolve().parent.parent
R = json.loads((ROOT / "r" / "views.json").read_text())
DIRS = [
    ("a", "Cuaderno", "El sitio es tu cuaderno de inglés: papel, tinta y fechas. Calmado, adulto y muy fácil de leer."),
    ("b", "Conversa", "El sitio es una conversación, como las que ya tienes en el celular. Respondes con un solo botón grande, abajo."),
    ("c", "Álbum", "El sitio es un álbum de láminas, dibujado igual que los avatares. Cada momento vivido es una lámina."),
]
GROUPS = [
    ("La clase, paso a paso", "1"), ("Llegar por primera vez", "0a"), ("Hoy", "0b"), ("Después de la clase", "2a"),
    ("Diario, momentos, avance y Yo", "2b"), ("Cuando algo no funciona", "4"),
]


def group_of(slug):
    n = int(slug.split("-")[0])
    if n <= 4: return "0a"
    if n <= 7: return "0b"
    if n <= 21: return "1"
    if n <= 23: return "2a"
    if n <= 31: return "2b"
    return "4"


CSS = """
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;font:1.125rem/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#f4f2ee;color:#17203a}
a{color:#2847c4;font-weight:600}
.wrap{max-width:72rem;margin:0 auto;padding:1.25rem 1rem 4rem}
h1{font-size:1.875rem;line-height:1.15;margin:.25rem 0 .75rem}h2{font-size:1.625rem;line-height:1.2;margin:0}h3{font-size:1.1875rem;margin:1.25rem 0 .5rem}
p{margin:.5rem 0}
.jump{display:flex;gap:.5rem;margin:1rem 0;position:sticky;top:0;background:#f4f2ee;padding:.5rem 0;z-index:5;overflow-x:auto}
.jump a,.open{display:inline-flex;align-items:center;min-height:3rem;padding:.5rem 1rem;border:2px solid #17203a;border-radius:.75rem;background:#fff;color:#17203a;text-decoration:none}
.jump a{flex:none;white-space:nowrap}
.dir{margin-top:2.5rem;background:#fff;border:2px solid #17203a;border-radius:1rem;padding:1.25rem 1rem}
.dir>*+*{margin-top:1rem}
.scroll{overflow-x:auto;-webkit-overflow-scrolling:touch;border-radius:.5rem;border:1px solid #c9c4b8}
.scroll img{display:block;height:min(80vh,44rem);width:auto;max-width:none}
.scroll.tall img{height:min(150vh,90rem)}
.cap{font-size:1rem;color:#454c63}
.links{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,17rem),1fr));gap:.5rem}
.links a{display:flex;align-items:center;min-height:3rem;padding:.5rem .875rem;border:2px solid #d8d2c4;border-radius:.75rem;background:#fbfaf7;color:#17203a;text-decoration:none;line-height:1.25}
.note{background:#fff7d6;border:2px solid #17203a;border-radius:.75rem;padding:1rem;margin-top:2.5rem}
.note ul{margin:.5rem 0 0;padding-left:1.25rem}
@media(min-width:48em){.wrap{padding-inline:2rem}.dir{padding:2rem}}
"""


def pic(name, alt, tall=False):
    return (f'<div class="scroll{" tall" if tall else ""}"><a href="screens/{name}.png"><img loading="lazy" src="screens/{name}.png" alt="{alt}"></a></div>'
            '<p class="cap">Desliza la imagen hacia el lado. Tócala para verla completa.</p>')


def build():
    out = [f"""<!doctype html>
<html lang="es-CL"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{NAME} · propuesta de diseño</title><meta name="robots" content="noindex"><style>{CSS}</style></head><body><div class="wrap">
<p>{DOMAIN} · propuesta de diseño, 3 de diciembre de 2026</p>
<h1>{NAME}: la propuesta y las tres direcciones</h1>
<p>Primero está <b>la propuesta</b>: una sola versión completa, con la clase 1 real de Fórmula 1. Después, las tres direcciones originales, tal como se dibujaron, para comparar. Toca cualquier enlace para usar esa pantalla en tu celular.</p>
<p>Las razones, la respuesta a la revisión y lo que no está verificado están en <a href="README.md">README.md</a> (en inglés).</p>
<nav class="jump" aria-label="Ir a"><a href="#r">La propuesta</a>{"".join(f'<a href="#{d}">{d.upper()} · {n}</a>' for d, n, _ in DIRS)}</nav>
<section class="dir" id="r"><h2>La propuesta</h2>
<p>Cuaderno como base. De Conversa toma el micrófono siempre en el mismo lugar, tu voz como nota de voz y tu grabación de ayer al abrir el día. De Álbum, los momentos con nombre y su espacio vacío. La clase sigue el plan de contenidos: preguntas en español, cada frase con español, inglés y «así se lee», audio lento y después normal, decirla en voz alta, practicar, conversar, «¿otra?» y tres palabras para poner oído.</p>
<h3>La clase, paso a paso</h3>{pic("overview-r-lesson", "La clase 1 de Fórmula 1 en catorce pantallas de celular")}
<h3>Todas las pantallas</h3>{pic("overview-r", "Las cuarenta pantallas de la propuesta en un celular", True)}
<h3>Con letra muy grande y con más contraste</h3>{pic("overview-r-settings", "Ocho pantallas con los ajustes de lectura activados en un iPhone chico")}
<h3>En tablet y computador</h3>{pic("overview-r-wide", "Seis pantallas en iPad horizontal y en computador")}"""]
    for title, key in GROUPS:
        links = "".join(f'<a href="r/{slug}.html">{name}</a>' for slug, name in R if group_of(slug) == key)
        out.append(f'<h3>{title}</h3><div class="links">{links}</div>')
    out.append("</section>")
    for d, name, idea in DIRS:
        links = "".join(f'<a href="{d}/{slug}.html">{title}</a>' for slug, title in VIEWS)
        out.append(f'<section class="dir" id="{d}"><h2>{d.upper()} · {name}</h2><p>{idea} Se dejó como estaba, para comparar; la clase que muestra es anterior al plan de contenidos.</p>'
                   f'{pic("overview-" + d, "Las 13 vistas de la dirección " + name + " en un celular")}<div class="links">{links}</div></section>')
    out.append("""<section class="note"><h3 style="margin-top:0">Lo que estas imágenes no prueban</h3>
<p>Todas salen de Chromium con emulación de pantalla. No son los navegadores reales.</p>
<ul><li>No se probó Safari en iPhone, iPad ni Mac, ni Firefox.</li><li>El micrófono y el audio son dibujos: no se probó el reconocimiento de voz ni las voces del celular.</li><li>Falta probar en los celulares de las dos primeras personas.</li></ul></section>
</div></body></html>""")
    (ROOT / "index.html").write_text("\n".join(out), encoding="utf-8")


if __name__ == "__main__":
    build()
    print("wrote index.html")

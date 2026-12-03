"""Write design/index.html, the review page: python3 design/tools/make_index.py"""
import pathlib
from common import VIEWS, NAME, DOMAIN

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIRS = [
    ("a", "Cuaderno", "El sitio es tu cuaderno de inglés: papel, tinta y fechas. Lo que dices y lo que vives queda escrito con tus palabras, y la clase es una página más. Calmado, adulto y muy fácil de leer.",
     "Literata y Atkinson Hyperlegible Next"),
    ("b", "Conversa", "El sitio es una conversación, como las que ya tienes en el celular. El sitio escribe y habla; tú respondes con un solo botón grande, abajo, y tu voz queda como nota de voz. No hay que aprender a usarlo.",
     "Lexend"),
    ("c", "Álbum", "El sitio es un álbum de láminas, dibujado igual que los avatares. Cada momento vivido en inglés es una lámina; las que faltan ya tienen nombre y un espacio vacío. El avatar está al centro.",
     "Bricolage Grotesque y Nunito"),
]
DEVICES = [("iphone-small", "iPhone chico · 375"), ("iphone-large", "iPhone grande · 440"), ("android-mid", "Android medio · 480"),
           ("ipad-portrait", "iPad vertical · 810"), ("ipad-landscape", "iPad horizontal · 1080"),
           ("desktop-1280", "Computador · 1280"), ("desktop-1920", "Computador · 1920")]
VARIANTS = [("iphone-small--letra-muy-grande", "Letra muy grande"), ("iphone-small--contraste-alto", "Más contraste"),
            ("iphone-small--texto-200", "Texto del navegador al 200%"), ("reflow-320", "Pantalla de 320"),
            ("desktop-1280-zoom-200", "Computador con zoom al 200%"), ("ipad-mini-landscape", "iPad mini horizontal · 1024"), ("iphone-landscape", "Celular horizontal")]
VARIANT_VIEWS = ["04-home", "05-lesson-listen", "06-lesson-speak", "09-log", "12-avatar"]
TITLES = dict(VIEWS)

CSS = """
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;font:1.125rem/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#f4f2ee;color:#17203a}
a{color:#2847c4;font-weight:600}
.wrap{max-width:72rem;margin:0 auto;padding:1.25rem 1rem 4rem}
h1{font-size:1.875rem;line-height:1.15;margin:.25rem 0 .75rem}h2{font-size:1.625rem;line-height:1.2;margin:0}h3{font-size:1.1875rem;margin:0}
p{margin:.5rem 0}
.jump{display:flex;gap:.5rem;margin:1rem 0;position:sticky;top:0;background:#f4f2ee;padding:.5rem 0;z-index:5;overflow-x:auto}
.jump a{flex:none;white-space:nowrap}
.jump a,.open{display:inline-flex;align-items:center;min-height:3rem;padding:.5rem 1rem;border:2px solid #17203a;border-radius:.75rem;background:#fff;color:#17203a;text-decoration:none}
.dir{margin-top:2.5rem;background:#fff;border:2px solid #17203a;border-radius:1rem;padding:1.25rem 1rem}
.dir>*+*{margin-top:1rem}
.over{display:block;width:100%;height:auto;border-radius:.5rem;border:1px solid #c9c4b8}
.scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}
.scroll .over{width:auto;height:min(70vh,36rem);max-width:none}
.views{display:grid;grid-template-columns:minmax(0,1fr);gap:.75rem}
details{min-width:0}
details{border:2px solid #d8d2c4;border-radius:.75rem;background:#fbfaf7}
summary{display:flex;align-items:center;justify-content:space-between;gap:1rem;min-height:3.25rem;padding:.5rem 1rem;cursor:pointer;font-weight:700}
summary span{font-weight:500;color:#454c63;font-size:1rem}
.inner{padding:0 1rem 1rem}
.strip{display:flex;gap:1rem;overflow-x:auto;padding:.5rem 0 1rem;-webkit-overflow-scrolling:touch;align-items:flex-start}
figure{margin:0;flex:none}
figure img{display:block;height:auto;border:1px solid #c9c4b8;border-radius:.5rem;background:#fff}
figure.ph img{width:min(78vw,20rem)}figure.tb img{width:min(88vw,34rem)}figure.dk img{width:min(92vw,48rem)}
figcaption{font-size:1rem;color:#454c63;padding-top:.25rem}
.note{background:#fff7d6;border:2px solid #17203a;border-radius:.75rem;padding:1rem}
.note ul{margin:.5rem 0 0;padding-left:1.25rem}
@media(min-width:48em){.wrap{padding-inline:2rem}.dir{padding:2rem}}
"""


def fig(d, name, label, cls):
    f = ROOT / "screens" / d / f"{name}.png"
    if not f.exists():
        return ""
    return (f'<figure class="{cls}"><a href="screens/{d}/{name}.png"><img loading="lazy" src="screens/{d}/{name}.png" alt="{label}"></a>'
            f"<figcaption>{label}</figcaption></figure>")


def build():
    out = [f"""<!doctype html>
<html lang="es-CL"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{NAME} · tres direcciones de diseño</title><meta name="robots" content="noindex"><style>{CSS}</style></head><body><div class="wrap">
<p>{DOMAIN} · propuesta de diseño, 3 de diciembre de 2026</p>
<h1>{NAME}: tres direcciones de diseño</h1>
<p>Son tres maneras distintas de entender el sitio, no tres colores del mismo. Cada una tiene las mismas 13 vistas con el mismo contenido, para que se puedan comparar. Toca una imagen para verla grande, o «Abrir la maqueta» para usarla en tu celular.</p>
<p>La comparación completa, la recomendación y lo que no está verificado están en <a href="README.md">README.md</a> (en inglés).</p>
<nav class="jump" aria-label="Ir a">{"".join(f'<a href="#{d}">{d.upper()} · {n}</a>' for d, n, _, _ in DIRS)}<a href="#r">Recomendación</a><a href="#ajustes">Letra grande y contraste</a></nav>"""]
    for d, name, idea, fonts in DIRS:
        out.append(f'<section class="dir" id="{d}"><h2>{d.upper()} · {name}</h2><p>{idea}</p><p>Letra: {fonts}. <a href="{d}/system.html">Colores, letra y componentes</a></p>')
        out.append(f'<div class="scroll"><a href="screens/overview-{d}.png"><img class="over" src="screens/overview-{d}.png" alt="Resumen de la dirección {name}: la primera pantalla de las 13 vistas en un celular"></a></div><p style="font-size:1rem;color:#454c63">Desliza la imagen hacia el lado para ver las 13 vistas.</p>')
        out.append('<div class="views">')
        for slug, title in VIEWS:
            n = slug.split("-")[0]
            label = f"{int(n)}. {title}" if n.isdigit() else title
            strip = "".join(fig(d, f"{slug}--{k}", lab, "ph" if "iphone" in k or "android" in k else "tb" if "ipad" in k else "dk") for k, lab in DEVICES)
            out.append(f'<details><summary>{label}<span>ver en 7 tamaños</span></summary><div class="inner"><a class="open" href="{d}/{slug}.html">Abrir la maqueta</a><div class="strip">{strip}</div></div></details>')
        out.append("</div></section>")
    rviews = [("r1-speak", "Hablar: el micrófono siempre en el mismo lugar y tu voz como nota de voz"), ("r2-moments", "Momentos: los vividos con sello, los que faltan con nombre y espacio vacío"),
              ("r3-capture", "Anotar un momento en tres toques"), ("r4-handoff", "Fin de la clase: un solo botón hacia ChatGPT")]
    out.append('<section class="dir" id="r"><h2>Recomendación · Cuaderno con dos ideas prestadas</h2><p>Mi propuesta es construir sobre A (Cuaderno) y tomar de C los espacios vacíos con nombre para los momentos, y de B el micrófono fijo abajo, la voz como nota de voz y el botón único hacia ChatGPT. Estas cuatro vistas muestran cómo quedaría.</p>')
    out.append('<div class="scroll"><a href="screens/overview-r.png"><img class="over" src="screens/overview-r.png" alt="Resumen de la recomendación: cuatro vistas en un celular"></a></div><div class="views">')
    for slug, label in rviews:
        strip = "".join(fig("r", f"{slug}--{k}", lab, "ph" if "iphone" in k or "android" in k else "tb" if "ipad" in k else "dk") for k, lab in DEVICES)
        out.append(f'<details><summary>{label}<span>ver en 7 tamaños</span></summary><div class="inner"><a class="open" href="r/{slug}.html">Abrir la maqueta</a><div class="strip">{strip}</div></div></details>')
    out.append("</div></section>")
    out.append('<section class="dir" id="ajustes"><h2>Letra grande, más contraste y pantallas chicas</h2><p>Las mismas maquetas con los ajustes de lectura activados. Sirven para ver cómo responde cada dirección a una persona que necesita letra grande.</p><div class="views">')
    for slug in VARIANT_VIEWS:
        strip = ""
        for d, name, _, _ in DIRS:
            for k, lab in VARIANTS:
                strip += fig(d, f"{slug}--{k}", f"{d.upper()} · {lab}", "dk" if "desktop" in k or "ipad" in k else "ph")
        out.append(f'<details><summary>{TITLES[slug]}<span>3 direcciones × 7 ajustes</span></summary><div class="inner"><div class="strip">{strip}</div></div></details>')
    out.append("""</div></section>
<section class="note"><h3>Lo que estas imágenes no prueban</h3>
<p>Todas las capturas salen de Chromium con emulación de pantalla. No son los navegadores reales.</p>
<ul><li>No se probó Safari en iPhone, iPad ni Mac, ni Firefox.</li><li>La letra puede verse distinta en cada sistema.</li><li>El micrófono y el audio son dibujos: no se probó el reconocimiento de voz.</li><li>Falta probar en los celulares de las dos primeras personas.</li></ul></section>
</div></body></html>""")
    (ROOT / "index.html").write_text("\n".join(out), encoding="utf-8")


if __name__ == "__main__":
    build()
    print("wrote index.html")

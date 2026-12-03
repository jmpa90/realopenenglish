"""The recommended blend: direction A plus the two borrowings named in design/README.md. Four views only."""
from common import icon, avatar, write, NAME
import dir_a as A

D = "r"
BANNER = '<p class="banner">Recomendación: Cuaderno, con dos ideas prestadas de Conversa y de Álbum</p>'


def wave(n=24, seed=9):
    hs, x = [], seed
    for _ in range(n):
        x = (x * 37 + 11) % 97
        hs.append(25 + (x % 70))
    return '<span class="wave" aria-hidden="true">' + "".join(f'<i style="height:{h}%"></i>' for h in hs) + "</span>"


def speak():
    segs = "".join(f'<i class="{"done" if i < 3 else "now" if i == 3 else ""}"></i>' for i in range(1, 7))
    return f"""{BANNER}<div class="lesson">
<header class="lesson-top"><a class="exit" href="../a/04-home.html">{icon("x")}<span>Salir</span></a>
  <div class="stepper"><span>Paso 3 de 6</span><div class="segs" aria-hidden="true">{segs}</div></div></header>
<main id="contenido" class="lesson-page">
  <div class="lesson-cols">
    <div>
      <p class="kind">{icon("mic")}Dilo tú</p>
      <h1>Ahora en voz alta</h1>
      <div class="sheet">
        <p class="en" lang="en">It is from Chile.</p>
        <p class="gloss">Es de Chile.</p>
        <div class="phrase" style="border:0;padding:0"><button type="button" class="play sm" aria-label="Escuchar el modelo">{icon("play")}</button><span>Escuchar cómo suena</span></div>
      </div>
    </div>
    <div>
      <div class="mine" role="status">
        <p class="who">{avatar(*A.LUNA, label="Tú")}Tu voz</p>
        <div class="row"><button type="button" class="play sm" aria-label="Escuchar tu grabación">{icon("play")}</button>{wave()}<span class="fine" style="color:var(--ink)">0:02</span></div>
        <div class="heardline"><p class="status ok" style="color:var(--ink)">{icon("check")}Se entendió. Escuché:</p><p class="en" lang="en">It is from Chile.</p></div>
      </div>
      <p class="pattern">En inglés siempre se dice quién: <s lang="en">Is from Chile</s> → <b lang="en">It is from Chile.</b></p>
    </div>
  </div>
</main>
<footer class="dock"><div class="dock-in talk"><button type="button" class="mic" aria-label="Decirlo otra vez">{icon("mic")}</button><a class="btn primary" href="r4-handoff.html">Seguir {icon("arrow-right")}</a></div>
  <p class="under"><button type="button" class="btn quiet">Prefiero no usar el micrófono: lo dije en voz alta</button></p></footer>
</div>"""


def lived(title, day, month, quote):
    return (f'<li class="mslot lived"><span class="ring" aria-hidden="true"><span>{day}</span><small>{month}</small></span><b>{title}</b>'
            f"<q>{quote}</q></li>")


def empty(title, ic):
    return f'<li class="mslot"><span class="ring">{icon(ic)}</span><b>{title}</b><a class="btn secondary" href="r3-capture.html">Me pasó</a></li>'


def moments():
    page = _moments()
    for slug in ("01-landing", "04-home", "09-log", "11-progress", "12-avatar"):   # the tabs lead back into direction A
        page = page.replace(f'href="{slug}.html"', f'href="../a/{slug}.html"')
    return page


def _moments():
    return BANNER + A.app("09-log", f"""
  <header class="page-head"><div><p class="date">Mi diario</p><h1>Momentos</h1></div></header>
  <p>Tienen nombre para que los reconozcas cuando te pasen. No tienen orden, ni fecha, ni puntaje.</p>
  <ul class="slots-grid">
    {lived("Entendí algo sin traducirlo", "1", "DIC", 'Vi <i lang="en">chicken soup</i> en una receta y lo entendí.')}
    {lived("Entendí una palabra en una canción", "2", "DIC", 'Escuché <i lang="en">kitchen</i> y supe qué era.')}
    {empty("Entendí una frase de una serie sin subtítulos", "screen")}
    {empty("Me reí con un chiste en inglés", "smile")}
    {empty("Hablé con alguien en inglés", "people")}
    <li class="mslot big"><span class="ring">{icon("sparkle")}</span><div class="txt"><b>Entendí inglés sin darme cuenta</b><span class="fine" style="color:var(--ink)">Para este día es todo lo demás.</span><a class="btn secondary" href="r3-capture.html">Me pasó</a></div></li>
  </ul>
  <a class="btn quiet" href="../a/09-log.html">Ver mi diario día por día</a>""")


def capture():
    places = [("En una canción", False), ("En una serie o video", False), ("En algo que leí", True), ("En la calle", False), ("En el trabajo", False), ("En un juego", False)]
    return f"""{BANNER}<div class="lesson">
<header class="lesson-top"><a class="exit" href="r2-moments.html">{icon("x")}<span>Cerrar</span></a><div class="stepper"><span>Anotar un momento</span></div></header>
<main id="contenido" class="lesson-page">
  <div class="stack"><p class="kind">{icon("star")}Me pasó</p><h1>Entendí algo sin traducirlo</h1><p>Anótalo ahora, mientras te acuerdas. Son tres toques.</p></div>
  <div class="sheet stack-lg">
    <div class="capture-step"><span class="n">1</span><div>
      <h2>Dilo con tus palabras</h2>
      <div class="say"><button type="button" class="mic" aria-label="Dictar en español">{icon("mic")}</button><p>Toca y cuéntalo en español. También puedes escribirlo.</p></div>
      <p class="dictated">«Vi <i lang="en">chicken soup</i> en una receta y lo entendí sin traducir.»</p>
      <button type="button" class="btn quiet" style="padding-inline:0">{icon("edit")}Corregir el texto</button>
    </div></div>
    <div class="capture-step"><span class="n">2</span><div>
      <h2>¿Dónde fue?</h2>
      <div class="chips" role="radiogroup" aria-label="Dónde fue">{"".join(A.chip(l, on, None, "radio") for l, on in places)}</div>
    </div></div>
    <div class="capture-step"><span class="n">3</span><div>
      <h2>¿Cuándo?</h2>
      <div class="chips" role="radiogroup" aria-label="Cuándo">{A.chip("Hoy", True, None, "radio")}{A.chip("Ayer", False, None, "radio")}{A.chip("Otro día", False, None, "radio")}</div>
    </div></div>
  </div>
  <p class="fine">{icon("shield", "sm")}Nadie lo revisa ni lo pone en duda. Es tuyo.</p>
</main>
<footer class="dock"><div class="dock-in"><a class="btn primary block" href="../a/10-milestone.html">Guardar en mi diario {icon("arrow-right")}</a></div></footer>
</div>"""


def handoff():
    return f"""{BANNER}<div class="lesson">
<header class="lesson-top"><a class="exit" href="../a/04-home.html">{icon("x")}<span>Cerrar</span></a><div class="stepper"><span>Clase 3 terminada</span></div></header>
<main id="contenido" class="lesson-page">
  <div class="stack"><p class="kind">{icon("check")}Jueves 3 de diciembre</p><h1>Hoy dijiste tres cosas sobre tu plato favorito</h1></div>
  <div class="lesson-cols">
    <div>
      <section class="sheet" aria-label="Tus frases de hoy"><ul>
        {A.phrase("Cazuela is a soup.", "La cazuela es una sopa.")}{A.phrase("It is from Chile.", "Es de Chile.")}{A.phrase("It is my favourite dish.", "Es mi plato favorito.")}
      </ul></section>
      <section class="sheet tinted tonight"><p class="eyebrow" style="color:var(--green)">Para esta noche</p><p>Díselo a alguien de tu casa:</p><p class="en" lang="en">Cazuela is my favourite dish.</p></section>
    </div>
    <div>
      <section class="sheet featured" aria-labelledby="gpt">
        <p class="eyebrow">Si quieres seguir · 5 minutos</p>
        <h2 id="gpt">Conversa esto con tu ChatGPT</h2>
        <p>Hace de tutor: te habla lento, solo con tus frases, y te espera.</p>
        <ol class="handoff">
          <li><div><p><b>Toca el botón de abajo.</b> Copio tu clase y abro ChatGPT.</p></div></li>
          <li><div><p><b>Pega y habla.</b> En ChatGPT mantén el dedo en el recuadro, elige «Pegar» y toca su micrófono.</p></div></li>
          <li><div><p><b>Trae la nota.</b> Al final te da una nota corta. Cópiala y vuelve aquí.</p></div></li>
        </ol>
      </section>
      <section class="sheet" aria-labelledby="nuevo"><p class="eyebrow">Nuevo para Luna</p>
        <div class="unlock">{avatar(*A.LUNA_NEW, label="Luna con jockey en la cocina")}<div class="stack"><h2 id="nuevo">Jockey y fondo de cocina</h2><button type="button" class="btn secondary">Ponérselos</button></div></div></section>
    </div>
  </div>
</main>
<footer class="dock"><div class="dock-in"><a class="btn primary block" href="../a/08-tutor-note.html">{icon("external")}Copiar mi clase y abrir ChatGPT</a><a class="btn secondary block" href="r2-moments.html">Listo por hoy</a></div></footer>
</div>"""


def build():
    for slug, title, fn in [("r1-speak", "Hablar, con el micrófono fijo", speak), ("r2-moments", "Momentos con espacios vacíos", moments),
                            ("r3-capture", "Anotar un momento en tres toques", capture), ("r4-handoff", "Un solo botón hacia ChatGPT", handoff)]:
        write(D, slug, title + " · Recomendación", fn(), "dir-a dir-r")

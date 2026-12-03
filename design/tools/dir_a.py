"""Direction A · Cuaderno: the product as the learner's own notebook."""
from common import icon, avatar, write, VIEWS, NAME, NAME_FIRST, NAME_SECOND, DOMAIN

D = "a"
LUNA = ("cat-calico", ["bg-mint", "neck-bowtie", "head-chef"])
LUNA_NEW = ("cat-calico", ["bg-kitchen", "head-cap", "neck-bowtie"])
LUNA_LABEL = "Luna, gata calicó con gorro de chef y humita"


def wordmark(href="01-landing.html", cls=""):
    """Type-only wordmark: the first word upright, the second in the serif italic with a marker stroke."""
    return f'<a class="wordmark {cls}" href="{href}" aria-label="{NAME}">{NAME_FIRST} <i>{NAME_SECOND.lower()}</i></a>'


def nav(current):
    tabs = [("04-home", "home", "Hoy"), ("09-log", "notebook", "Diario"), ("11-progress", "chart", "Avance"), ("12-avatar", "user", "Yo")]
    out = ['<nav class="index" aria-label="Secciones">',
           wordmark(cls="brand")]
    for slug, ic, label in tabs:
        cur = ' aria-current="page"' if slug == current else ""
        out.append(f'<a class="tab" href="{slug}.html"{cur}>{icon(ic)}<span>{label}</span></a>')
    out.append(f'<div class="owner exlibris">{avatar(*LUNA, label=LUNA_LABEL)}<p class="cap">Este cuaderno es de <b>Carolina</b></p></div>')
    out.append("</nav>")
    return "".join(out)


def app(current, content, cls=""):
    return f'<div class="app">{nav(current)}<main id="contenido" class="page {cls}">{content}</main></div>'


def lesson(step, total, content, dock):
    segs = "".join(f'<i class="{"done" if i < step else "now" if i == step else ""}"></i>' for i in range(1, total + 1))
    return f"""<div class="lesson">
<header class="lesson-top">
  <a class="exit" href="04-home.html">{icon("x")}<span>Salir</span></a>
  <div class="stepper"><span>Paso {step} de {total}</span><div class="segs" aria-hidden="true">{segs}</div></div>
</header>
<main id="contenido" class="lesson-page">{content}</main>
<footer class="dock"><div class="dock-in">{dock}</div></footer>
</div>"""


def week(days, cls=""):
    """days: list of (label, state) with state in '', 'on', 'star', 'today'."""
    out = [f'<ol class="week {cls}">']
    names = {"Lu": "lunes", "Ma": "martes", "Mi": "miércoles", "Ju": "jueves", "Vi": "viernes", "Sá": "sábado", "Do": "domingo"}
    for lab, st in days:
        mark, txt = "", "sin inglés anotado"
        if "on" in st:
            mark, txt = icon("check"), "con inglés"
        if "star" in st:
            mark, txt = icon("star"), "con un momento vivido"
        if st == "today":
            txt = "hoy"
        out.append(f'<li class="day {st}"><span aria-hidden="true">{lab}</span><span class="box">{mark}</span><span class="vh">{names[lab]}: {txt}</span></li>')
    out.append("</ol>")
    return "".join(out)


def und(level):
    words = ["nada", "algo", "mucho"]
    bars = "".join(f'<i class="{"f" if i < level else ""}"></i>' for i in range(3))
    return f'<span class="und"><span class="lvl" aria-hidden="true">{bars}</span>Entendí: {words[level - 1] if level else "nada"}</span>'


def chip(label, on=False, ic=None, role="pressed"):
    attr = f'aria-pressed="{str(on).lower()}"' if role == "pressed" else f'role="radio" aria-checked="{str(on).lower()}"'
    return f'<button type="button" class="chip" {attr}>{icon(ic) if ic else ""}<span>{label}</span>{icon("check", "tick sm")}</button>'


def choice(label, on=False, small="", cls=""):
    s = f"<small>{small}</small>" if small else ""
    return (f'<button type="button" class="choice {cls}" role="radio" aria-checked="{str(on).lower()}">'
            f'<span class="radio">{icon("check")}</span><span>{label}{s}</span></button>')


STAMP = f"""<svg class="stamp" viewBox="0 0 200 200" role="img" aria-label="Sello: lo viví, 1 de diciembre de 2026">
<defs><path id="a-stamp-arc" d="M100 100m-74 0a74 74 0 1 1 148 0a74 74 0 1 1-148 0"/></defs>
<g fill="none" stroke="currentColor"><circle cx="100" cy="100" r="94" stroke-width="5"/><circle cx="100" cy="100" r="85" stroke-width="2" stroke-dasharray="2 5"/><circle cx="100" cy="100" r="56" stroke-width="2"/></g>
<text fill="currentColor" font-family="Atkinson Hyperlegible Next, system-ui, sans-serif" font-size="15.5" font-weight="700" ><textPath href="#a-stamp-arc" textLength="458" lengthAdjust="spacing">{NAME.upper()} · LO VIVÍ · SIN TRADUCIR ·</textPath></text>
<text x="100" y="96" text-anchor="middle" fill="currentColor" font-family="Literata, Georgia, serif" font-size="40" font-weight="700">1</text>
<text x="100" y="122" text-anchor="middle" fill="currentColor" font-family="Atkinson Hyperlegible Next, system-ui, sans-serif" font-size="16" font-weight="700" letter-spacing="2">DIC 2026</text>
</svg>"""


def audio(title, dur="0:02", pct=0, slow=False):
    return f"""<div class="audio">
  <button type="button" class="play" aria-label="Escuchar: {title}">{icon("play")}</button>
  <div class="track"><b>{title}</b><div class="bar" aria-hidden="true"><i style="width:{pct}%"></i></div><span class="fine">{dur}</span></div>
  <div class="opts">
    <button type="button" class="toggle">{icon("replay")}Otra vez</button>
    <button type="button" class="toggle" aria-pressed="{str(slow).lower()}">{icon("check", "sm") if slow else ""}Más lento</button>
  </div>
</div>"""


def landing():
    return f"""<header class="top">
  {wordmark()}
  <a class="btn quiet" href="04-home.html">Ya tengo cuenta</a>
</header>
<main id="contenido" class="landing">
  <section class="hero">
    <div class="copy">
      <p class="eyebrow">Inglés desde cero, explicado en español</p>
      <h1>Un día vas a entender algo en inglés <mark>sin haberlo intentado.</mark></h1>
      <p class="lead">Este es tu cuaderno para llegar a ese día: clases cortas sobre tu vida, en voz alta desde la primera, y un poco de inglés cada día.</p>
      <div class="btn-row col">
        <a class="btn primary" href="02-calibration.html">Empezar ahora {icon("arrow-right")}</a>
        <a class="btn secondary" href="02-calibration.html">Continuar con Google</a>
      </div>
      <p class="fine">Gratis. Sin tarjeta, sin contrato y sin anuncios. Puedes empezar sin cuenta.</p>
    </div>
    <figure class="sheet sample" aria-label="Ejemplo de una página del cuaderno">
      <div class="sheet-head"><span class="eyebrow">Jueves 3 de diciembre</span><span class="fine">Clase 3</span></div>
      <p class="fine">Hoy dije:</p>
      <p class="en" lang="en">Cazuela is a soup.<br>It is from Chile.<br>It is my favourite dish.</p>
      <div class="sample-foot">{avatar(*LUNA, label=LUNA_LABEL)}<p class="fine">Carolina, Valparaíso.<br>Le gusta cocinar.</p></div>
    </figure>
  </section>

  <section class="stack-lg" aria-labelledby="como">
    <h2 id="como">Cómo es una clase</h2>
    <ol class="steps-list">
      <li><h3>Trata de ti</h3><p>Tu comida, tu equipo, tu gente. Nada de diálogos de aeropuerto.</p></li>
      <li><h3>Dura cinco minutos</h3><p>Escuchas tres frases y las dices en voz alta. Nadie te pone nota.</p></li>
      <li><h3>Sigue en tu ChatGPT</h3><p>Si quieres, continúas la conversación hablando con tu propio ChatGPT.</p></li>
      <li><h3>Queda anotada</h3><p>Lo que dijiste y lo que viviste en inglés queda en tu diario.</p></li>
    </ol>
  </section>

  <section class="sheet stack" aria-labelledby="momentos">
    <h2 id="momentos">Momentos que vas a reconocer</h2>
    <p>No vas a recordar una nota. Vas a recordar el día en que te pasó algo como esto:</p>
    <ul class="moments-list">
      <li>{icon("music")}<span>Entendiste una palabra en una canción.</span></li>
      <li>{icon("sign")}<span>Entendiste un letrero, un menú o un botón sin traducirlo.</span></li>
      <li>{icon("screen")}<span>Entendiste una frase de una serie sin subtítulos.</span></li>
      <li>{icon("smile")}<span>Te reíste con un chiste en inglés.</span></li>
    </ul>
    <p>Aquí los anotas con tus palabras cuando ocurren.</p>
  </section>

  <section class="sheet note stack" aria-labelledby="honesto">
    <h2 id="honesto">Lo que esta página no hace sola</h2>
    <p>Esta página y ChatGPT ayudan, pero no alcanzan solos. Lo que más cambia es escuchar un poco de inglés cada día. Cinco minutos cuentan.</p>
  </section>

  <div class="btn-row col"><a class="btn primary" href="02-calibration.html">Empezar ahora {icon("arrow-right")}</a></div>
  <footer class="foot"><p>{DOMAIN} · Gratis, hecho en Chile para quienes hablan español.</p></footer>
</main>"""


def calibration():
    return f"""<header class="top">{wordmark()}<span class="fine">Menos de un minuto</span></header>
<main id="contenido" class="page narrow" style="border:0">
  <div class="stack">
    <h1>Antes de empezar, tres ajustes</h1>
    <p>Para que se escuche y se lea bien en tu celular. Puedes cambiarlos después.</p>
  </div>

  <section class="sheet">
    <div class="numbered"><span class="n">1</span><h2>¿Se escucha bien?</h2></div>
    {audio("Frase de prueba", "0:03", 100)}
    <p class="sample-text en" lang="en">Hello! Nice to meet you.</p>
    <div class="choices two" role="radiogroup" aria-label="Velocidad del audio">
      {choice("Así está bien", True)}
      {choice("Más lento, por favor")}
    </div>
  </section>

  <section class="sheet">
    <div class="numbered"><span class="n">2</span><h2>¿Lees bien esta letra?</h2></div>
    <p class="sample-text">Esta es la letra de las clases. <span class="en" lang="en" style="display:block">I love cooking.</span></p>
    <div class="choices" role="radiogroup" aria-label="Tamaño de la letra">
      {choice("Así está bien", True)}
      {choice("Más grande")}
      {choice("Mucho más grande")}
    </div>
  </section>

  <section class="sheet">
    <div class="numbered"><span class="n">3</span><h2>Probemos el micrófono</h2></div>
    <p>Todavía en español. Toca el micrófono y di tu nombre.</p>
    <div class="speak">
      <button type="button" class="mic sm" aria-label="Probar otra vez el micrófono">{icon("mic")}</button>
      <div class="heard"><p class="status ok">{icon("check")}Te escuché bien</p><p>Escuché: <b>«Carolina»</b></p></div>
    </div>
    <p class="fine">{icon("shield", "sm")} Para reconocer tu voz, tu navegador puede enviar el audio a su propio servicio. Aquí no se guarda ninguna grabación sin que tú lo pidas.</p>
    <button type="button" class="btn quiet">Prefiero no usar el micrófono</button>
  </section>

  <div class="btn-row col"><a class="btn primary" href="03-about-you.html">Seguir {icon("arrow-right")}</a></div>
</main>"""


def about_you():
    return f"""<header class="top">{wordmark()}<span class="fine">Primera página</span></header>
<main id="contenido" class="page narrow" style="border:0">
  <div class="stack">
    <h1>Cuéntame de ti</h1>
    <p>Tus clases se arman con esto. No es un examen y puedes cambiarlo cuando quieras.</p>
  </div>
  <form class="sheet stack-lg" action="04-home.html">
    <div class="field">
      <label class="label" for="nombre">Este cuaderno es de</label>
      <input class="input line" id="nombre" name="nombre" value="Carolina" autocomplete="given-name" autocapitalize="words">
    </div>
    <fieldset class="field">
      <legend>¿Para qué quieres inglés?</legend>
      <p class="hint">Marca todas las que quieras.</p>
      <div class="chips">
        {chip("Entender series y videos", True)}{chip("Viajar", True)}{chip("El trabajo")}{chip("Hablar con alguien")}{chip("Por gusto")}
      </div>
    </fieldset>
    <fieldset class="field">
      <legend>Elige tres cosas de tu vida</legend>
      <p class="hint">De esto van a hablar tus primeras clases. Llevas 3 de 3.</p>
      <div class="chips">
        {chip("Cocinar", True, "heart")}{chip("Series y películas", True, "screen")}{chip("Mi mascota", True, "heart")}{chip("Fútbol")}{chip("Música")}{chip("Mi familia")}{chip("Mi trabajo")}{chip("Autos y carreras")}{chip("Mis nietos")}{chip("Jardín y plantas")}{chip("Viajes")}
        <button type="button" class="chip">{icon("mic")}<span>Otra cosa: dímela</span></button>
      </div>
    </fieldset>
    <fieldset class="field">
      <legend>¿Has estudiado inglés antes?</legend>
      <div class="choices" role="radiogroup">
        {choice("Parto de cero")}
        {choice("He empezado varias veces y siempre quedo en lo mismo", True)}
        {choice("Me defiendo")}
      </div>
    </fieldset>
    <div class="btn-row col"><button class="btn primary block">Armar mi primera clase {icon("arrow-right")}</button></div>
  </form>
  <p class="fine">{icon("shield", "sm")} Todo lo que anoto de ti lo puedes ver, corregir y borrar en «Lo que sé de ti».</p>
</main>"""


def home():
    wk = [("Lu", "on"), ("Ma", "on star"), ("Mi", "on star"), ("Ju", "today"), ("Vi", ""), ("Sá", ""), ("Do", "")]
    kinds = [("music", "Canción", False), ("screen", "Video o serie", True), ("headphones", "Podcast o radio", False), ("game", "Juego", False), ("people", "Conversación", False)]
    return app("04-home", f"""
  <header class="page-head">
    <div><p class="date">Jueves 3 de diciembre</p><h1>Hola, Carolina</h1></div>
    <a href="12-avatar.html" aria-label="Ver a Luna, tu avatar">{avatar(*LUNA, label=LUNA_LABEL)}</a>
  </header>
  <div class="cols">
    <div class="main-col">
      <section class="sheet featured" aria-labelledby="hoy">
        <p class="eyebrow">Clase 3 · 5 minutos</p>
        <h2 id="hoy">Tu plato favorito</h2>
        <p>Ayer dijiste <q class="en" lang="en" style="font-size:1.25rem">I cook on Sundays.</q> Hoy seguimos desde ahí: tres frases nuevas sobre la cazuela.</p>
        <a class="btn primary block" href="05-lesson-listen.html">Empezar la clase {icon("arrow-right")}</a>
      </section>

      <section class="sheet" aria-labelledby="contacto">
        <h2 id="contacto">¿Tuviste inglés hoy fuera de la clase?</h2>
        <fieldset class="field"><legend class="vh">Qué fue</legend>
          <div class="chips" role="radiogroup">{"".join(chip(l, on, ic, "radio") for ic, l, on in kinds)}</div>
        </fieldset>
        <fieldset class="field"><legend class="hint" style="font-family:inherit;font-weight:700;color:var(--ink)">¿Cuánto entendiste?</legend>
          <div class="chips" role="radiogroup">{chip("Nada", False, None, "radio")}{chip("Algo", True, None, "radio")}{chip("Mucho", False, None, "radio")}</div>
        </fieldset>
        <button type="button" class="btn secondary block">Anotarlo en mi diario</button>
      </section>

      <section class="sheet note" aria-labelledby="pasa">
        <p class="eyebrow">¿Te pasó algo así?</p>
        <h2 id="pasa">Entendiste una frase de una serie sin subtítulos</h2>
        <p>Si te pasa, anótalo. Es lo más valioso de tu diario.</p>
        <div class="btn-row col"><a class="btn secondary" href="10-milestone.html">{icon("star")}Me pasó</a><a class="btn quiet" href="09-log.html">Ver todos los momentos</a></div>
      </section>
    </div>
    <aside class="margin" aria-label="Tu semana">
      <section class="sheet" aria-labelledby="semana">
        <h2 id="semana">Esta semana</h2>
        {week(wk)}
        <p>Llevas <b>3 días con inglés</b>. Hoy sería el cuarto.</p>
        <p class="fine">Los días en blanco no se castigan. Mañana se sigue.</p>
      </section>
      <section class="sheet" aria-labelledby="prox">
        <h2 id="prox">Lo próximo para Luna</h2>
        <div class="unlock">{avatar(*LUNA_NEW, label="Luna con jockey en la cocina")}<p>Con la clase de hoy llegan el <b>jockey</b> y el <b>fondo de cocina</b>.</p></div>
      </section>
    </aside>
  </div>""")


def lesson_listen():
    return lesson(2, 6, f"""
  <div class="lesson-cols">
    <div>
      <p class="kind">{icon("ear")}Escucha</p>
      <h1>¿Qué dice?</h1>
      <p>Escucha la frase las veces que quieras. Después elige qué significa.</p>
      <div class="sheet">{audio("Frase 1 de 3", "0:02", 100)}</div>
    </div>
    <div>
      <div class="choices" role="radiogroup" aria-label="Qué significa la frase">
        {choice("Cocino cazuela los domingos.")}
        {choice("La cazuela es una sopa.", True, cls="right")}
        {choice("La cazuela es de Chile.")}
      </div>
      <div class="heard" role="status">
        <p class="status ok">{icon("check")}Eso es. Lo entendiste al oído.</p>
        <p class="en" lang="en">Cazuela is a soup.</p>
        <p class="gloss">La cazuela es una sopa.</p>
      </div>
    </div>
  </div>""", f'<a class="btn primary block" href="06-lesson-speak.html">Seguir {icon("arrow-right")}</a>')


def lesson_speak():
    return lesson(3, 6, f"""
  <div class="lesson-cols">
    <div>
      <p class="kind">{icon("mic")}Dilo tú</p>
      <h1>Ahora en voz alta</h1>
      <div class="sheet">
        <p class="en" lang="en">It is from Chile.</p>
        <p class="gloss">Es de Chile.</p>
        <div class="phrase" style="border:0;padding:0"><button type="button" class="play sm" aria-label="Escuchar el modelo">{icon("play")}</button><span>Escuchar cómo suena</span></div>
      </div>
      <p class="pattern">En inglés siempre se dice quién: <s lang="en">Is from Chile</s> → <b lang="en">It is from Chile.</b></p>
    </div>
    <div class="speak">
      <div class="heard" role="status">
        <p class="status ok">{icon("check")}Se entendió</p>
        <p>Escuché:</p>
        <p class="en" lang="en">It is from Chile.</p>
      </div>
      <button type="button" class="mic" aria-label="Decirlo otra vez">{icon("mic")}</button>
      <p class="label">Toca para decirlo otra vez</p>
      <button type="button" class="btn quiet">Prefiero no usar el micrófono: lo dije en voz alta</button>
    </div>
  </div>""", f'<a class="btn primary block" href="07-lesson-end.html">Seguir {icon("arrow-right")}</a>')


def phrase(en, es):
    return f'<li class="phrase"><button type="button" class="play sm" aria-label="Escuchar: {en}">{icon("play")}</button><div><p class="en" lang="en">{en}</p><p class="gloss">{es}</p></div></li>'


def lesson_end():
    return f"""<div class="lesson">
<header class="lesson-top"><a class="exit" href="04-home.html">{icon("x")}<span>Cerrar</span></a><div class="stepper"><span>Clase 3 terminada</span></div></header>
<main id="contenido" class="lesson-page">
  <div class="stack">
    <p class="kind">{icon("check")}Jueves 3 de diciembre</p>
    <h1>Hoy dijiste tres cosas sobre tu plato favorito</h1>
  </div>
  <div class="lesson-cols">
    <div>
      <section class="sheet" aria-label="Tus frases de hoy"><ul>
        {phrase("Cazuela is a soup.", "La cazuela es una sopa.")}
        {phrase("It is from Chile.", "Es de Chile.")}
        {phrase("It is my favourite dish.", "Es mi plato favorito.")}
      </ul></section>
      <section class="sheet tinted tonight">
        <p class="eyebrow" style="color:var(--green)">Para esta noche</p>
        <p>Díselo a alguien de tu casa:</p>
        <p class="en" lang="en">Cazuela is my favourite dish.</p>
      </section>
      <section class="sheet" aria-labelledby="nuevo">
        <p class="eyebrow">Nuevo para Luna</p>
        <div class="unlock">{avatar(*LUNA_NEW, label="Luna con jockey en la cocina")}<div class="stack"><h2 id="nuevo">Jockey y fondo de cocina</h2><button type="button" class="btn secondary">Ponérselos</button></div></div>
      </section>
    </div>
    <div>
      <section class="sheet featured" aria-labelledby="gpt">
        <p class="eyebrow">Si quieres seguir · 5 minutos</p>
        <h2 id="gpt">Conversa esto con tu ChatGPT</h2>
        <p>Tu ChatGPT hace de tutor: te habla lento, solo con tus frases, y te espera.</p>
        <ol class="handoff">
          <li><div><p><b>Copia tu clase.</b> Lleva tus frases y las instrucciones para el tutor.</p>
            <p class="prompt">Soy Carolina y estoy aprendiendo inglés desde cero. Sé tu tutor por 5 minutos. Habla lento y usa solo estas frases: «I love cooking», «I cook on Sundays», «Cazuela is a soup»…</p>
            <button type="button" class="btn secondary block">{icon("copy")}Copiar mi clase</button></div></li>
          <li><div><p><b>Abre ChatGPT y pégala.</b> Después toca el micrófono de ChatGPT y conversa.</p>
            <a class="btn primary block" href="#">{icon("external")}Abrir ChatGPT</a></div></li>
          <li><div><p><b>Trae la nota de vuelta.</b> Al final, ChatGPT te da una nota corta. Pégala aquí y la uso en tu próxima clase.</p>
            <a class="btn secondary block" href="08-tutor-note.html">{icon("paste")}Pegar la nota</a></div></li>
        </ol>
      </section>
      <fieldset class="sheet field">
        <legend>¿Mañana a qué hora?</legend>
        <div class="chips" role="radiogroup">{chip("En la mañana", False, None, "radio")}{chip("Al almuerzo", False, None, "radio")}{chip("En la tarde", False, None, "radio")}{chip("En la noche", True, None, "radio")}</div>
        <p class="hint">Es solo para que lo tengas pensado. No te voy a mandar avisos si no los pides.</p>
      </fieldset>
    </div>
  </div>
</main>
<footer class="dock"><div class="dock-in"><a class="btn secondary block" href="09-log.html">Listo por hoy</a></div></footer>
</div>"""


NOTE = """NOTA PARA TU INGLÉS · 3 de diciembre
Hablamos 5 minutos sobre tu plato favorito.
Dijiste bien: «Cazuela is a soup.» «It is from Chile.»
Para repasar: «I am 27.» (no «I have 27 years»).
Frase nueva tuya: «My mum makes the best cazuela.»"""


def tutor_note():
    return app("04-home", f"""
  <header class="stack">
    <p class="eyebrow">Después de hablar con ChatGPT</p>
    <h1>La nota de tu tutor</h1>
    <p>Al terminar, ChatGPT te escribió una nota corta. Cópiala allá y pégala aquí.</p>
  </header>
  <div class="cols even">
    <section class="sheet" aria-labelledby="pegar">
      <h2 id="pegar" class="vh">Pegar la nota</h2>
      <button type="button" class="btn secondary block">{icon("paste")}Pegar lo que copié</button>
      <label class="label vh" for="nota">Nota de ChatGPT</label>
      <textarea class="input" id="nota" rows="8">{NOTE}</textarea>
      <p class="hint">Si no aparece nada, mantén el dedo sobre el recuadro y elige «Pegar».</p>
      <button type="button" class="btn primary block">Guardar la nota</button>
    </section>
    <div class="margin" style="border:0;padding:0;position:static">
      <section class="sheet tinted" role="status" aria-labelledby="leido">
        <p class="status ok">{icon("check")}Nota guardada en tu diario</p>
        <h2 id="leido">Esto anoté</h2>
        <ul class="stack">
          <li class="line">{icon("check")}<span><b>Dijiste bien</b> dos frases de hoy.<small lang="en">Cazuela is a soup. · It is from Chile.</small></span></li>
          <li class="line">{icon("replay")}<span><b>Para repasar</b> en la próxima clase.<small><span lang="en">I am 27.</span> En inglés la edad va con «ser».</small></span></li>
          <li class="line">{icon("plus")}<span><b>Una frase nueva tuya.</b><small lang="en">My mum makes the best cazuela.</small></span></li>
        </ul>
        <a class="link" href="13-profile.html">Ver o corregir lo que anoté</a>
      </section>
      <section class="sheet" aria-labelledby="regalo">
        <p class="eyebrow">Por tu primera nota</p>
        <div class="unlock">{avatar("cat-calico", ["bg-mint", "head-headphones", "neck-bowtie", "held-microphone"], label="Luna con audífonos y micrófono")}<div class="stack"><h2 id="regalo">Audífonos y micrófono para Luna</h2><button type="button" class="btn secondary">Ponérselos</button></div></div>
      </section>
    </div>
  </div>""")


def mo(text, lived=None, quote=None, ic="star", big=False):
    if lived:
        return (f'<li class="mo lived"><span class="seal">{icon("check")}</span><span class="txt"><b>{text}</b>'
                f'<small>Lo viviste el {lived}. <q>{quote}</q></small></span></li>')
    cls = "mo big" if big else "mo"
    return (f'<li class="{cls}"><span class="seal">{icon(ic)}</span><span class="txt"><b>{text}</b></span>'
            f'<a class="btn secondary" href="10-milestone.html">Me pasó</a></li>')


def log():
    wk = [("Lu", "on"), ("Ma", "on star"), ("Mi", "on star"), ("Ju", "on today"), ("Vi", ""), ("Sá", ""), ("Do", "")]
    return app("09-log", f"""
  <header class="page-head">
    <div><p class="date">Semana del 30 de noviembre</p><h1>Mi diario</h1></div>
  </header>
  <div class="cols">
    <div class="main-col">
      <section class="sheet" aria-label="Esta semana">
        {week(wk)}
        <p><b>4 de 7 días con inglés.</b> Dos momentos vividos.</p>
        <a class="btn primary block" href="04-home.html">{icon("plus")}Anotar algo de hoy</a>
      </section>
      <section class="sheet" aria-labelledby="dias">
        <h2 id="dias" class="vh">Día por día</h2>
        <ol class="log">
          <li class="entry"><div class="when"><b>3</b><span>Jue</span></div><div class="what">
            <p class="line">{icon("notebook")}<span><b>Clase 3: tu plato favorito</b><small>Dijiste 3 frases nuevas en voz alta.</small></span></p>
            <p class="line">{icon("chat")}<span><b>5 minutos con tu ChatGPT</b><small>Trajiste la nota del tutor.</small></span></p></div></li>
          <li class="entry"><div class="when"><b>2</b><span>Mié</span></div><div class="what">
            <p class="line">{icon("music")}<span><b>Una canción, tres veces, con la letra</b><small>{und(2)}</small></span></p>
            <p class="line moment">{icon("star")}<span><small>Momento vivido</small><q>Escuché <i lang="en">kitchen</i> en la canción y supe qué era.</q></span></p></div></li>
          <li class="entry"><div class="when"><b>1</b><span>Mar</span></div><div class="what">
            <p class="line moment">{icon("star")}<span><small>Momento vivido</small><q>Vi <i lang="en">chicken soup</i> en una receta y lo entendí sin traducir.</q></span></p></div></li>
          <li class="entry"><div class="when"><b>30</b><span>Lun</span></div><div class="what">
            <p class="line">{icon("notebook")}<span><b>Clase 2: lo que te gusta</b><small>Le dijiste a tu mamá: <span lang="en">I love cooking.</span></small></span></p>
            <p class="line">{icon("screen")}<span><b>Video de cocina con subtítulos en español</b><small>{und(1)}</small></span></p></div></li>
          <li class="entry blank"><div class="when"><b>29</b><span>Dom</span></div><div class="what">Día en blanco. No pasa nada.</div></li>
          <li class="entry"><div class="when"><b>28</b><span>Sáb</span></div><div class="what">
            <p class="line">{icon("notebook")}<span><b>Clase 1: quién eres</b><small>Tu primera frase: <span lang="en">I'm Carolina.</span></small></span></p></div></li>
        </ol>
      </section>
    </div>
    <aside class="margin" aria-labelledby="mom">
      <h2 id="mom">Momentos por reconocer</h2>
      <p class="fine">Están nombrados para que los reconozcas cuando ocurran. No tienen orden ni fecha.</p>
      <ul class="moments">
        {mo("Entendí algo sin traducirlo", "1 de diciembre", "Vi <i lang=\"en\">chicken soup</i> en una receta…")}
        {mo("Entendí una palabra en una canción", "2 de diciembre", "Escuché <i lang=\"en\">kitchen</i> y supe qué era.")}
        {mo("Entendí una frase de una serie sin subtítulos", ic="screen")}
        {mo("Me reí con un chiste en inglés", ic="smile")}
        {mo("Hablé con alguien en inglés", ic="people")}
        {mo("Entendí inglés sin darme cuenta", ic="sparkle", big=True)}
      </ul>
    </aside>
  </div>""")


def milestone():
    return app("09-log", f"""
  <div class="moment-page">
    {STAMP}
    <div class="stack">
      <p class="eyebrow">Momento vivido</p>
      <h1>Entendiste algo sin traducirlo</h1>
    </div>
    <blockquote>«Vi <i lang="en">chicken soup</i> en una receta y lo entendí sin traducir.»</blockquote>
    <p class="meta"><span>{icon("calendar", "sm")}Martes 1 de diciembre</span><span>{icon("book", "sm")}En una receta</span><span>{icon("notebook", "sm")}Día 4 de tu cuaderno</span></p>
    <p style="max-width:34ch">Esto vale más que cualquier número. Quedó guardado con tus palabras, en la primera página de tu diario.</p>
    <div class="btn-row col" style="justify-content:center;width:100%">
      <a class="btn primary" href="09-log.html">Volver a mi diario</a>
      <button type="button" class="btn secondary">Contárselo a alguien</button>
    </div>
    <section class="sheet" style="text-align:left;width:100%">
      <p class="eyebrow">Un recuerdo de este momento</p>
      <div class="unlock">{avatar("cat-calico", ["bg-mint", "head-idea", "neck-bowtie"], label="Luna con una ampolleta encendida sobre la cabeza")}<div class="stack"><h2>La ampolleta, para Luna</h2><p class="fine">No es un premio por estudiar. Es un recuerdo de lo que te pasó.</p><button type="button" class="btn secondary">Ponérsela</button></div></div>
    </section>
    <section class="sheet" style="text-align:left;width:100%">
      <p class="eyebrow">El próximo que podrías reconocer</p>
      <p class="line">{icon("screen")}<span><b>Entender una frase de una serie sin subtítulos.</b><small>Una serie de cocina que ya viste es un buen lugar para que pase.</small></span></p>
    </section>
  </div>""", "narrow")


def progress():
    wk = [("Lu", "on"), ("Ma", "on star"), ("Mi", "on star"), ("Ju", "on today"), ("Vi", ""), ("Sá", ""), ("Do", "")]
    return app("11-progress", f"""
  <header class="stack">
    <p class="eyebrow">Día 6 de tu cuaderno</p>
    <h1>Mi avance</h1>
    <p>Aquí no hay notas ni niveles. Hay lo que viviste, lo que hiciste y lo que ya es tuyo.</p>
  </header>
  <div class="cols">
    <div class="main-col">
      <div class="tiles">
        <a class="tile wide top" href="09-log.html" style="text-decoration:none"><span class="num">2</span><span class="what">momentos vividos</span><span class="fine">El último: escuchaste <i lang="en">kitchen</i> en una canción y supiste qué era.</span></a>
        <div class="tile"><span class="num">8</span><span class="what">frases que ya son tuyas</span><span class="fine">Las dijiste en voz alta y las recordaste días después.</span></div>
        <div class="tile"><span class="num">9 <small>de 12</small></span><span class="what">frases entendidas al oído</span>
          <div class="meter" role="img" aria-label="9 de 12"><i style="width:75%"></i></div><span class="fine">Prueba del día 1. La próxima es en la clase 6.</span></div>
        <div class="tile wide"><span class="what">Días con inglés esta semana: 4 de 7</span>{week(wk)}<span class="fine">Es lo que hiciste, no una nota. Los días en blanco no restan.</span></div>
      </div>
      <section class="sheet" aria-labelledby="voz">
        <h2 id="voz">Tu voz, antes y ahora</h2>
        <p>La mejor medida es tu propio oído. Escúchate el día 1 y compárate cuando quieras.</p>
        <ul>
          <li class="phrase"><button type="button" class="play sm" aria-label="Escuchar tu grabación del día 1">{icon("play")}</button><div><p><b>Día 1 · sábado 28 de noviembre</b></p><p class="fine">23 segundos. Guardada solo en este celular.</p></div></li>
          <li class="phrase"><span class="play sm" style="background:var(--sheet);color:var(--ink-2);border-style:dashed" aria-hidden="true">{icon("lock")}</span><div><p><b>Próxima grabación: clase 6</b></p><p class="fine">Faltan 3 clases.</p></div></li>
        </ul>
        <button type="button" class="btn secondary">Guardar una copia de mi grabación</button>
      </section>
    </div>
    <aside class="margin">
      <section class="sheet note" aria-labelledby="no">
        <h2 id="no">Lo que no vas a ver aquí</h2>
        <ul class="notlist">
          <li>{icon("x")}<span>Una nota de pronunciación de 0 a 100.</span></li>
          <li>{icon("x")}<span>Un nivel o un porcentaje de mejora.</span></li>
          <li>{icon("x")}<span>Comparaciones con otras personas.</span></li>
        </ul>
        <p class="fine" style="color:var(--ink)">Todavía no se pueden medir con honestidad, así que no los inventamos.</p>
      </section>
      <section class="sheet" aria-labelledby="frases">
        <h2 id="frases">Tus últimas frases</h2>
        <ul>{phrase("I cook on Sundays.", "Cocino los domingos.")}{phrase("It is from Chile.", "Es de Chile.")}</ul>
        <a class="link" href="#">Ver las 8</a>
      </section>
    </aside>
  </div>""")


def item(name, base, items, state="", rule=""):
    av = avatar(base, items)
    if state == "on":
        return f'<li><button type="button" class="item" aria-pressed="true">{av}<b>{name}</b><span class="rule">{icon("check", "sm")}Puesto</span></button></li>'
    if state == "locked":
        return f'<li><div class="item locked">{av}<b>{name}</b><span class="rule">{icon("lock", "sm")}{rule}</span></div></li>'
    if state == "keep":
        return f'<li><button type="button" class="item keep" aria-pressed="false">{av}<b>{name}</b><span class="rule">{icon("star", "sm")}{rule}</span></button></li>'
    if state == "next":
        return f'<li><div class="item next">{av}<b>{name}</b><span class="rule" style="color:var(--accent-dark);font-weight:700">{icon("gift", "sm")}{rule}</span></div></li>'
    return f'<li><button type="button" class="item" aria-pressed="false">{av}<b>{name}</b><span class="rule">Tuyo</span></button></li>'


def subnav(cur):
    a = ' aria-current="page"'
    return (f'<nav class="subnav" aria-label="Yo"><a href="12-avatar.html"{a if cur == "avatar" else ""}>Mi avatar</a>'
            f'<a href="13-profile.html"{a if cur == "profile" else ""}>Lo que sé de ti</a></nav>')


def avatar_view():
    b = "cat-calico"
    return app("12-avatar", f"""
  {subnav("avatar")}
  <div class="cols even">
    <div class="main-col">
      <div class="exlibris big">{avatar(*LUNA, label=LUNA_LABEL)}<p class="cap">Este cuaderno es de <b>Carolina y Luna</b></p></div>
      <section class="sheet note" aria-labelledby="sig">
        <p class="eyebrow">Lo próximo</p>
        <h2 id="sig">Con la clase de hoy: jockey y fondo de cocina</h2>
        <p class="fine" style="color:var(--ink)">Las cosas de Luna llegan con lo que haces y con lo que vives: clases, días con inglés, notas de tu tutor y momentos. No se compran.</p>
      </section>
    </div>
    <div class="main-col">
      <div class="slots" role="tablist" aria-label="Qué cambiar">
        {chip("Cabeza", True, None, "radio")}{chip("Animal", False, None, "radio")}{chip("Fondo", False, None, "radio")}{chip("Lentes", False, None, "radio")}{chip("Cuello", False, None, "radio")}{chip("En la mano", False, None, "radio")}
      </div>
      <ul class="items">
        {item("Gorro de chef", b, ["head-chef"], "on")}
        {item("Gorro de lana", b, ["head-beanie"])}
        {item("Flor", b, ["head-flower"])}
        {item("Ampolleta", b, ["head-idea"], "keep", "Recuerdo del 1 de diciembre")}
        {item("Jockey", b, ["head-cap"], "next", "Con la clase de hoy")}
        {item("Audífonos", b, ["head-headphones"], "locked", "Primera nota de tu tutor")}
        {item("Birrete", b, ["head-graduation"], "locked", "Repaso de la clase 5")}
        {item("Gorro de cumpleaños", b, ["head-party"], "locked", "7 días con inglés")}
        {item("Boina", b, ["head-beret"], "locked", "Clase 9")}
      </ul>
      <button type="button" class="btn secondary block">Quitarle todo de la cabeza</button>
    </div>
  </div>""")


def fact(text, src=""):
    s = f'<span class="fine">{src}</span>' if src else ""
    return (f'<li class="fact"><div><p>{text}</p>{s}</div><div class="acts">'
            f'<button type="button" class="iconbtn" aria-label="Corregir: {text}">{icon("edit")}</button>'
            f'<button type="button" class="iconbtn" aria-label="Borrar: {text}">{icon("trash")}</button></div></li>')


def profile():
    return app("12-avatar", f"""
  {subnav("profile")}
  <header class="stack">
    <h1>Lo que sé de ti</h1>
    <p>Con esto armo tus clases. Es todo lo que guardo: puedes corregir o borrar cada línea.</p>
  </header>
  <div class="cols even">
    <div class="main-col">
      <section class="sheet" aria-labelledby="tu"><h2 id="tu">Tú y tu gente</h2><ul class="facts">
        {fact("Te llamas Carolina.")}{fact("Vives en Valparaíso.")}{fact("Trabajas en una farmacia.")}{fact("Tu mamá se llama Rosa.")}{fact("Tu gata se llama Luna.")}
      </ul></section>
      <section class="sheet" aria-labelledby="gusta"><h2 id="gusta">Lo que te gusta</h2><ul class="facts">
        {fact("Cocinar. Tu plato favorito es la cazuela.")}{fact("Las series de cocina.")}{fact("Quieres inglés para entender series y para viajar.")}
      </ul></section>
      <section class="sheet" aria-labelledby="tutor"><h2 id="tutor">De la nota de tu tutor</h2><ul class="facts">
        {fact("Para repasar: «I am 27», no «I have 27 years».", "Nota del 3 de diciembre")}{fact("Frase nueva tuya: «My mum makes the best cazuela.»", "Nota del 3 de diciembre")}
      </ul>
      <button type="button" class="btn secondary block">{icon("mic")}Contarme algo más</button></section>
    </div>
    <div class="main-col">
      <section class="sheet" aria-labelledby="aj"><h2 id="aj">Cómo lo ves y lo escuchas</h2>
        <div class="setting"><p class="label">Letra</p><div class="seg" role="radiogroup" aria-label="Tamaño de la letra">{chip("Normal", True, None, "radio")}{chip("Grande", False, None, "radio")}{chip("Muy grande", False, None, "radio")}</div></div>
        <div class="setting"><p class="label">Velocidad del audio</p><div class="seg" role="radiogroup" aria-label="Velocidad del audio">{chip("Normal", True, None, "radio")}{chip("Lenta", False, None, "radio")}</div></div>
        <div class="setting"><p class="label">Español debajo de cada frase</p><div class="seg" role="radiogroup" aria-label="Español">{chip("Siempre", True, None, "radio")}{chip("Solo si lo toco", False, None, "radio")}</div></div>
        <div class="setting"><button type="button" class="switch" role="switch" aria-checked="false"><span>Más contraste</span><span class="state">No</span><span class="knob"></span></button></div>
        <div class="setting"><button type="button" class="switch" role="switch" aria-checked="false"><span>Menos movimiento</span><span class="state">No</span><span class="knob"></span></button></div>
        <div class="setting"><button type="button" class="switch" role="switch" aria-checked="true"><span>Usar el micrófono</span><span class="state">Sí</span><span class="knob"></span></button></div>
      </section>
      <section class="sheet note" aria-labelledby="cuenta"><h2 id="cuenta">Tu cuaderno vive solo en este celular</h2>
        <p>Estás como invitada. Si cambias de celular o borras el navegador, se pierde.</p>
        <button type="button" class="btn secondary block">Guardarlo con mi cuenta de Google</button>
        <button type="button" class="btn quiet">Borrar todo y empezar de nuevo</button>
      </section>
    </div>
  </div>""")


def system():
    from contrast import PAIRS, ratio
    spec = PAIRS["A Cuaderno"]
    t = spec["tokens"]
    sw = "".join(f'<div class="sw"><i style="background:{v}"></i><div><b>{k}</b><br><code>{v}</code></div></div>' for k, v in t.items() if k != "white")
    rows = "".join(f"<tr><td>{fg} sobre {bg}</td><td>{ratio(t[fg], t[bg]):.2f}</td><td>{'decorativo' if not need else ('cumple AA' if ratio(t[fg], t[bg]) >= need else 'NO cumple')} {'' if not need else f'(pide {need})'}</td><td>{use}</td></tr>" for fg, bg, need, use in spec["pairs"])
    return f"""<header class="top">{wordmark("../index.html")}<span class="fine">Dirección A · Cuaderno</span></header>
<main id="contenido" class="sys">
  <section><p class="eyebrow">Dirección A</p><h1>Cuaderno</h1>
    <p class="lead" style="max-width:60ch">El sitio es el cuaderno de inglés de la persona: papel, tinta y fechas. Lo que dice y lo que vive queda escrito con sus palabras, y la clase es una página más. Calmado, adulto y fácil de leer; el avatar es el dueño del cuaderno y sus cosas llegan como sellos.</p></section>

  <section><h2>Colores</h2><div class="swatches">{sw}</div>
    <div class="tablewrap"><table class="spec"><thead><tr><th>Par</th><th>Contraste</th><th>WCAG</th><th>Uso</th></tr></thead><tbody>{rows}</tbody></table></div></section>

  <section><h2>Letra</h2>
    <p><b>Literata</b> (SIL Open Font License 1.1) para títulos y para las frases en inglés. <b>Atkinson Hyperlegible Next</b> (SIL Open Font License 1.1) para todo lo demás: distingue bien I, l y 1, y se lee con poca vista.</p>
    <div class="tablewrap"><table class="spec"><thead><tr><th>Uso</th><th>Tamaño</th><th>Muestra</th></tr></thead><tbody>
      <tr><td>Portada</td><td>34 a 56 px</td><td><span style="font-family:var(--font-read);font-size:var(--t-display);font-weight:650;line-height:1.1">Tu cuaderno</span></td></tr>
      <tr><td>Título de página</td><td>30 px (34 desde 600 px)</td><td><span style="font-family:var(--font-read);font-size:var(--t-h1);font-weight:650">Mi diario</span></td></tr>
      <tr><td>Frase en inglés</td><td>26 px (30 desde 600 px)</td><td><span class="en" lang="en">It is from Chile.</span></td></tr>
      <tr><td>Título de sección</td><td>24 px</td><td><span style="font-family:var(--font-read);font-size:var(--t-h2);font-weight:650">Esta semana</span></td></tr>
      <tr><td>Texto</td><td>18 px</td><td>Hoy seguimos desde ahí.</td></tr>
      <tr><td>Mínimo (notas, etiquetas)</td><td>16 px</td><td><span class="fine">Guardada solo en este celular.</span></td></tr>
    </tbody></table></div></section>

  <section><h2>Espacios y esquinas</h2>
    <div class="scale-row">{"".join(f'<div><i style="width:{px}px"></i><span>{px}</span></div>' for px in (4, 8, 12, 16, 24, 32, 48, 64))}</div>
    <div class="radii"><i style="border-radius:2px">2 · hojas</i><i style="border-radius:6px">6 · botones</i><i style="border-radius:10px">10 · avisos</i><i style="border-radius:999px">píldora</i></div>
    <p class="fine">Todo se mide en rem. Zona de toque mínima: 48 px. Entre dos zonas de toque: 8 px o más.</p></section>

  <section><h2>Componentes</h2><div class="demo">
    <div><p class="cap">Botones</p><div class="btn-row col" style="flex-direction:column"><button class="btn primary">Empezar la clase {icon("arrow-right")}</button><button class="btn secondary">{icon("copy")}Copiar mi clase</button><button class="btn quiet">Lo dije en voz alta</button></div></div>
    <div><p class="cap">Hoja (tarjeta)</p><div class="sheet featured"><p class="eyebrow">Clase 3 · 5 minutos</p><h3>Tu plato favorito</h3><p>Tres frases nuevas sobre la cazuela.</p></div></div>
    <div><p class="cap">Paso de la clase</p><div class="sheet"><p class="kind">{icon("ear")}Escucha</p><p class="en" lang="en">Cazuela is a soup.</p><p class="gloss">La cazuela es una sopa.</p><div class="stepper" style="justify-items:start"><span>Paso 2 de 6</span><div class="segs"><i class="done"></i><i class="now"></i><i></i><i></i><i></i><i></i></div></div></div></div>
    <div><p class="cap">Audio</p><div class="sheet">{audio("Frase 1 de 3", "0:02", 40, True)}</div></div>
    <div><p class="cap">Hablar: en espera</p><div class="sheet speak"><button class="mic" aria-label="Hablar">{icon("mic")}</button><p class="label">Toca y dilo en voz alta</p></div></div>
    <div><p class="cap">Hablar: escuchando</p><div class="sheet speak"><button class="mic live" aria-label="Terminar">{icon("wave")}</button><p class="label">Te escucho… toca para terminar</p></div></div>
    <div><p class="cap">Hablar: se entendió</p><div class="heard"><p class="status ok">{icon("check")}Se entendió</p><p>Escuché:</p><p class="en" lang="en">It is from Chile.</p></div></div>
    <div><p class="cap">Hablar: el micrófono falló</p><div class="heard miss"><p class="status">{icon("info")}El micrófono no captó bien. Sigamos.</p><p class="fine">No es tu culpa. A la segunda vez, basta con que lo digas en voz alta.</p></div></div>
    <div><p class="cap">Avance de la semana</p><div class="sheet">{week([("Lu", "on"), ("Ma", "on star"), ("Mi", "on star"), ("Ju", "today"), ("Vi", ""), ("Sá", ""), ("Do", "")])}<p><b>3 de 7 días con inglés.</b></p></div></div>
    <div><p class="cap">Marco del avatar</p><div class="exlibris">{avatar(*LUNA, label=LUNA_LABEL)}<p class="cap">Este cuaderno es de <b>Carolina</b></p></div></div>
    <div><p class="cap">Entrada del diario</p><div class="sheet"><ol class="log"><li class="entry"><div class="when"><b>2</b><span>Mié</span></div><div class="what"><p class="line">{icon("music")}<span><b>Una canción, tres veces</b><small>{und(2)}</small></span></p></div></li></ol></div></div>
    <div><p class="cap">Momento vivido</p><div class="sheet" style="display:grid;justify-items:center;text-align:center">{STAMP.replace('class="stamp"', 'class="stamp" style="width:8rem;height:8rem"').replace("a-stamp-arc", "a-stamp-arc2")}<p style="font-family:var(--font-read);font-style:italic;font-size:1.25rem">«Lo entendí sin traducir.»</p></div></div>
    <div><p class="cap">Selección (nunca solo color)</p><div class="chips">{chip("Cocinar", True)}{chip("Fútbol")}</div><div class="choices">{choice("Parto de cero", True)}{choice("Me defiendo")}</div></div>
    <div><p class="cap">Navegación</p><div style="border:1px solid var(--edge)">{nav("04-home").replace('class="index"', 'class="index" style="position:static;height:auto;flex-direction:row;border-right:0;border-top:2px solid var(--ink);padding:.25rem"').replace('class="wordmark brand"', 'class="wordmark brand" hidden').replace('class="owner exlibris"', 'class="owner exlibris" hidden')}</div><p class="fine">Abajo en el celular y la tablet vertical; al costado desde 1024 px.</p></div>
  </div></section>

  <section><h2>Cómo habla</h2><p>Tranquilo, de tú, en primera persona. Frases completas, sin signos de exclamación de más. El error siempre es del aparato, nunca de la persona.</p>
    <ul class="voice">
      <li><small>Saludo</small>Hola, Carolina. Ayer dijiste «I cook on Sundays». Hoy seguimos desde ahí.</li>
      <li><small>Acierto</small>Eso es. Lo entendiste al oído.</li>
      <li><small>Falla del micrófono</small>El micrófono no captó bien. Sigamos.</li>
      <li><small>Día en blanco</small>Día en blanco. No pasa nada.</li>
      <li><small>Momento vivido</small>Esto vale más que cualquier número. Quedó guardado con tus palabras.</li>
      <li><small>Honestidad</small>Esta página y ChatGPT ayudan, pero no alcanzan solos. Cinco minutos de inglés al día cuentan.</li>
    </ul></section>
</main>"""


def build():
    pages = {
        "01-landing": landing, "02-calibration": calibration, "03-about-you": about_you, "04-home": home,
        "05-lesson-listen": lesson_listen, "06-lesson-speak": lesson_speak, "07-lesson-end": lesson_end,
        "08-tutor-note": tutor_note, "09-log": log, "10-milestone": milestone, "11-progress": progress,
        "12-avatar": avatar_view, "13-profile": profile, "system": system,
    }
    titles = dict(VIEWS)
    for slug, fn in pages.items():
        write(D, slug, titles[slug] + " · Cuaderno", fn(), "dir-a")

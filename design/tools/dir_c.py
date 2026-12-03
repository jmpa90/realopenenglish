"""Direction C · Álbum: the product as a sticker album."""
import math
from common import icon, avatar, write, VIEWS, NAME, NAME_FIRST, NAME_SECOND, DOMAIN

D = "c"
LUNA = ("cat-calico", ["bg-mint", "neck-bowtie", "head-chef"])
LUNA_NEW = ("cat-calico", ["bg-kitchen", "head-cap", "neck-bowtie"])
LUNA_LABEL = "Luna, gata calicó con gorro de chef y humita"


def wm(href="01-landing.html"):
    """Type-only wordmark: the name as a sticker with a tick."""
    return f'<a class="wm" href="{href}" aria-label="{NAME}"><b>{NAME_FIRST} {NAME_SECOND.lower()}{icon("check")}</b></a>'


def burst(text1="¡Ya", text2="entendí!", idp="c-burst"):
    pts = []
    for i in range(32):
        r = 96 if i % 2 == 0 else 80
        a = math.pi * 2 * i / 32 - math.pi / 2
        pts.append(f"{100 + r * math.cos(a):.1f},{100 + r * math.sin(a):.1f}")
    return f"""<svg class="burst" viewBox="0 0 200 200" role="img" aria-label="{text1} {text2}">
<polygon points="{' '.join(pts)}" fill="#FF6B4A" stroke="#17203A" stroke-width="5" stroke-linejoin="round"/>
<circle cx="100" cy="100" r="62" fill="#FFFFFF" stroke="#17203A" stroke-width="5"/>
<text x="100" y="94" text-anchor="middle" fill="#17203A" font-family="Bricolage Grotesque, system-ui, sans-serif" font-size="31" font-weight="800">{text1}</text>
<text x="100" y="124" text-anchor="middle" fill="#17203A" font-family="Bricolage Grotesque, system-ui, sans-serif" font-size="27" font-weight="800">{text2}</text>
</svg>"""


def rail(current):
    tabs = [("04-home", "home", "Hoy"), ("09-log", "star", "Álbum"), ("11-progress", "chart", "Avance"), ("12-avatar", "user", "Yo")]
    group = {"04-home": "04-home", "09-log": "09-log", "10-milestone": "09-log", "11-progress": "11-progress", "12-avatar": "12-avatar", "13-profile": "12-avatar", "08-tutor-note": "04-home"}[current]
    out = [f'<nav class="rail" aria-label="Secciones">{wm()}']
    for slug, ic, label in tabs:
        cur = ' aria-current="page"' if slug == group else ""
        out.append(f'<a class="tab" href="{slug}.html"{cur}>{icon(ic)}<span>{label}</span></a>')
    out.append(f'<a class="me" href="12-avatar.html">{avatar(*LUNA, label=LUNA_LABEL)}<span>Carolina y Luna</span></a></nav>')
    return "".join(out)


def app(current, content):
    return f'<div class="app">{rail(current)}<main id="contenido" class="page">{content}</main></div>'


def stage(step, total, content, dock, cls=""):
    segs = "".join(f'<i class="{"done" if i < step else "now" if i == step else ""}"></i>' for i in range(1, total + 1))
    return f"""<div class="stage {cls}">
<header class="stage-top"><a class="xbtn" href="04-home.html" aria-label="Salir de la clase">{icon("x")}</a>
<div class="track" aria-hidden="true">{segs}</div><span class="count">{step} de {total}</span></header>
<main id="contenido" class="stage-main">{content}</main>
<footer class="dock"><div class="dock-in">{dock}</div></footer></div>"""


def chip(label, on=False, ic=None, role="pressed"):
    attr = f'aria-pressed="{str(on).lower()}"' if role == "pressed" else f'role="radio" aria-checked="{str(on).lower()}"'
    return f'<button type="button" class="chip" {attr}>{icon(ic, "sm") if ic else ""}<span>{label}</span>{icon("check", "tick sm")}</button>'


def choice(key, label, on=False, cls=""):
    return (f'<button type="button" class="choice {cls}" role="radio" aria-checked="{str(on).lower()}">'
            f'<span class="key"><span>{key}</span>{icon("check")}</span><span>{label}</span></button>')


def week(days):
    names = {"Lu": "lunes", "Ma": "martes", "Mi": "miércoles", "Ju": "jueves", "Vi": "viernes", "Sá": "sábado", "Do": "domingo"}
    out = ['<ol class="week">']
    for lab, st in days:
        mark, txt = "", "sin inglés anotado"
        if "on" in st: mark, txt = icon("check"), "con inglés"
        if "star" in st: mark, txt = icon("star"), "con un momento vivido"
        out.append(f'<li class="{st}"><span aria-hidden="true">{lab}</span><i>{mark}</i><span class="vh">{names[lab]}: {txt}</span></li>')
    return "".join(out) + "</ol>"


WK_BEFORE = [("Lu", "on"), ("Ma", "on star"), ("Mi", "on star"), ("Ju", "today"), ("Vi", ""), ("Sá", ""), ("Do", "")]
WK_AFTER = [("Lu", "on"), ("Ma", "on star"), ("Mi", "on star"), ("Ju", "on today"), ("Vi", ""), ("Sá", ""), ("Do", "")]


def und(level):
    words = ["nada", "algo", "mucho"]
    bars = "".join(f'<i class="{"f" if i < level else ""}"></i>' for i in range(3))
    return f'<span class="und"><span class="lvl" aria-hidden="true">{bars}</span>Entendí: {words[level - 1]}</span>'


def eq():
    hs = [40, 75, 55, 100, 65, 85, 45, 70, 35]
    return '<span class="eq" aria-hidden="true">' + "".join(f'<i style="height:{h}%"></i>' for h in hs) + "</span>"


def landing():
    return f"""<header class="top">{wm()}<a class="btn secondary sm" href="04-home.html">Entrar</a></header>
<main id="contenido" class="landing">
  <section class="hero">
    <div class="copy">
      <span class="tag">Inglés desde cero, explicado en español</span>
      <h1>Un día vas a entender algo en inglés <em>sin haberlo intentado.</em></h1>
      <p class="lead">Ese momento es la lámina más importante de tu álbum. Para llegar: clases cortas sobre tu vida, en voz alta, y un poco de inglés cada día.</p>
      <div class="btn-row col">
        <a class="btn primary" href="02-calibration.html">Empezar ahora {icon("arrow-right")}</a>
        <a class="btn secondary" href="02-calibration.html">Continuar con Google</a>
      </div>
      <p class="fine">Gratis. Sin tarjeta, sin contrato y sin anuncios. Puedes empezar sin cuenta.</p>
    </div>
    <div class="pile" aria-hidden="true">
      {avatar("cat-calico", ["bg-kitchen", "head-chef", "neck-bowtie", "held-spoon"])}
      {avatar("dog-quiltro", ["bg-mint", "head-cap", "neck-scarf-striped", "held-ball"])}
      {avatar("fox", ["bg-night", "head-headphones", "face-reading", "held-microphone"])}
    </div>
  </section>
  <section class="stack-lg" aria-labelledby="como"><h2 id="como">Cómo funciona</h2>
    <ol class="how">
      <li><div class="card sky"><h3>La clase trata de ti</h3><p>Tu comida, tu equipo, tu gente. Nada de diálogos de aeropuerto.</p></div></li>
      <li><div class="card blush"><h3>Hablas desde el minuto uno</h3><p>Cinco minutos: escuchas tres frases y las dices en voz alta. Sin notas.</p></div></li>
      <li><div class="card cream"><h3>Sigues con tu ChatGPT</h3><p>Si quieres, continúas la conversación hablando con tu propio ChatGPT.</p></div></li>
      <li><div class="card yellow"><h3>Llenas tu álbum</h3><p>Cada momento que vives en inglés es una lámina. Y tu animal se viste con lo que ganas.</p></div></li>
    </ol>
  </section>
  <section class="card flat stack" aria-labelledby="honesto"><h2 id="honesto">La parte honesta</h2>
    <p>Esta página y ChatGPT ayudan, pero no alcanzan solos. Lo que más cambia es escuchar un poco de inglés cada día. Cinco minutos cuentan.</p></section>
  <div class="btn-row col"><a class="btn primary" href="02-calibration.html">Empezar ahora {icon("arrow-right")}</a></div>
  <footer class="foot"><p>{DOMAIN} · Gratis, hecho en Chile para quienes hablan español.</p></footer>
</main>"""


def wizard(step, total, label):
    dots = "".join(f'<i class="{"done" if i < step else "now" if i == step else ""}"></i>' for i in range(1, total + 1))
    return f'<div class="wizard-head">{wm()}<div class="dots" role="img" aria-label="{label}">{dots}</div></div>'


def calibration():
    return f"""<div class="stage">
<header class="stage-top" style="display:block">{wizard(2, 3, "Ajuste 2 de 3")}</header>
<main id="contenido" class="stage-main">
  <span class="tag">Ajuste 2 de 3 · menos de un minuto</span>
  <h1>¿Lees bien esta letra?</h1>
  <div class="card stack">
    <p>Así se ven las clases:</p>
    <p class="en" lang="en">I love cooking.</p>
    <p class="gloss">Me encanta cocinar.</p>
  </div>
  <div class="choices" role="radiogroup" aria-label="Tamaño de la letra">
    {choice("A", "Así está bien", True)}
    {choice("B", "Más grande")}
    {choice("C", "Mucho más grande")}
  </div>
  <div class="card flat cream stack">
    <p class="status ok">{icon("check")}Ajuste 1 listo: el sonido se escucha bien.</p>
    <p class="fine ink">{icon("mic", "sm")}Falta uno: probar el micrófono, en español.</p>
  </div>
</main>
<footer class="dock"><div class="dock-in"><a class="btn primary block" href="03-about-you.html">Seguir {icon("arrow-right")}</a></div></footer></div>"""


def about_you():
    lives = [("Cocinar", True), ("Series y películas", True), ("Mi mascota", True), ("Fútbol", False), ("Música", False), ("Mi familia", False),
             ("Mi trabajo", False), ("Autos y carreras", False), ("Mis nietos", False), ("Jardín y plantas", False), ("Viajes", False)]
    return f"""<div class="stage done-stage">
<header class="stage-top" style="display:block">{wizard(1, 2, "Paso 1 de 2")}</header>
<main id="contenido" class="stage-main">
  <div class="hello">{avatar("cat-calico", ["bg-mint"], label="Tu animal: gata calicó")}<div><h1>Cuéntame de ti</h1><p class="fine">No es un examen. Puedes cambiarlo cuando quieras.</p></div></div>
  <form class="card stack-lg" action="04-home.html">
    <div class="field"><label class="label" for="nombre">¿Cómo te llamas?</label>
      <input class="input" id="nombre" value="Carolina" autocomplete="given-name" autocapitalize="words"></div>
    <fieldset class="field"><legend>¿Para qué quieres inglés?</legend>
      <div class="chips">{chip("Entender series y videos", True)}{chip("Viajar", True)}{chip("El trabajo")}{chip("Hablar con alguien")}{chip("Por gusto")}</div></fieldset>
    <fieldset class="field"><legend>Elige tres cosas de tu vida</legend><p class="hint">De esto van a tratar tus primeras clases. Llevas 3 de 3.</p>
      <div class="chips">{"".join(chip(l, on) for l, on in lives)}<button type="button" class="chip">{icon("mic", "sm")}<span>Otra cosa: dímela</span></button></div></fieldset>
    <fieldset class="field"><legend>¿Has estudiado inglés antes?</legend>
      <div class="choices" role="radiogroup">{choice("A", "Parto de cero")}{choice("B", "He empezado varias veces y siempre quedo en lo mismo", True)}{choice("C", "Me defiendo")}</div></fieldset>
  </form>
  <p class="fine">{icon("shield", "sm")}Todo lo que anoto de ti lo puedes ver, corregir y borrar en «Lo que sé de ti».</p>
</main>
<footer class="dock"><div class="dock-in"><a class="btn primary block" href="04-home.html">Armar mi primera clase {icon("arrow-right")}</a></div></footer></div>"""


def ktile(ic, label, on=False):
    return f'<button type="button" class="ktile" role="radio" aria-checked="{str(on).lower()}">{icon("check", "tick")}{icon(ic)}<span>{label}</span></button>'


def home():
    kinds = [("music", "Canción", False), ("screen", "Video o serie", True), ("headphones", "Podcast o radio", False), ("game", "Juego", False), ("people", "Conver&shy;sación", False)]
    return app("04-home", f"""
  <header class="hello">{avatar(*LUNA, label=LUNA_LABEL)}<div><p class="date">Jueves 3 de diciembre</p><h1>¡Hola, Carolina!</h1></div></header>
  <div class="spread three">
    <div class="col">
      <section class="card" aria-labelledby="hoy">
        <div class="band"><span>Clase 3</span><span class="tag white">{icon("clock", "sm")}5 minutos</span></div>
        <h2 id="hoy">Tu plato favorito</h2>
        <p>Ayer dijiste <b lang="en">«I cook on Sundays.»</b> Hoy seguimos desde ahí: tres frases nuevas sobre la cazuela.</p>
        <div class="unlock" style="grid-template-columns:4rem 1fr">{avatar(*LUNA_NEW, cls="mini", label="Luna con jockey")}<p class="fine">Con esta clase llegan dos láminas para Luna: el jockey y el fondo de cocina.</p></div>
        <a class="btn primary block" href="05-lesson-listen.html">Empezar la clase {icon("arrow-right")}</a>
      </section>
      <section class="card cream" aria-labelledby="contacto">
        <h2 id="contacto">¿Tuviste inglés hoy fuera de la clase?</h2>
        <div class="tiles5" role="radiogroup" aria-label="Qué fue">{"".join(ktile(i, l, on) for i, l, on in kinds)}</div>
        <fieldset class="field"><legend style="font-size:var(--t-body)">¿Cuánto entendiste?</legend>
          <div class="chips" role="radiogroup">{chip("Nada", False, None, "radio")}{chip("Algo", True, None, "radio")}{chip("Mucho", False, None, "radio")}</div></fieldset>
        <button type="button" class="btn secondary block">Pegarlo en mi álbum</button>
      </section>
    </div>
    <div class="col">
      <section class="card" aria-labelledby="semana">
        <h2 id="semana">Esta semana</h2>
        {week(WK_BEFORE)}
        <p>Llevas <b>3 días con inglés</b>. Hoy sería el cuarto.</p>
        <p class="fine">Los días en blanco no se castigan. Mañana se sigue.</p>
      </section>
      <section aria-labelledby="pasa" class="stack">
        <h2 id="pasa">¿Te pasó?</h2>
        <div class="album" style="grid-template-columns:1fr">
          <div class="slot big"><span class="shape">{icon("screen")}</span><div class="txt"><b>Entendiste una frase de una serie sin subtítulos</b><span class="fine ink">Esta lámina te está esperando.</span><div class="btn-row"><a class="btn yellow sm" href="10-milestone.html">{icon("star")}Me pasó</a><a class="btn quiet" href="09-log.html">Ver mi álbum</a></div></div></div>
        </div>
      </section>
    </div>
  </div>""")


def lesson_listen():
    return stage(2, 6, f"""
  <p class="kind">{icon("ear")}Escucha</p>
  <div class="lcols">
    <div>
      <h1>¿Qué dice?</h1>
      <div class="card audio">
        <button type="button" class="play" aria-label="Escuchar la frase 1 de 3">{icon("play")}</button>
        {eq()}
        <div class="opts"><button type="button" class="toggle">{icon("replay")}Otra vez</button><button type="button" class="toggle" aria-pressed="false">Más lento</button></div>
      </div>
    </div>
    <div>
      <div class="choices" role="radiogroup" aria-label="Qué significa la frase">
        {choice("A", "Cocino cazuela los domingos.")}
        {choice("B", "La cazuela es una sopa.", True, "right")}
        {choice("C", "La cazuela es de Chile.")}
      </div>
      <div class="heard" role="status"><p class="status ok">{icon("check")}¡Eso es! Lo entendiste al oído.</p><p class="en" lang="en">Cazuela is a soup.</p><p class="gloss" style="color:var(--ink)">La cazuela es una sopa.</p></div>
    </div>
  </div>""", f'<a class="btn primary block" href="06-lesson-speak.html">Seguir {icon("arrow-right")}</a>')


def lesson_speak():
    return stage(3, 6, f"""
  <p class="kind">{icon("mic")}Dilo tú</p>
  <div class="lcols">
    <div>
      <h1>Ahora en voz alta</h1>
      <div class="card">
        <p class="en" lang="en">It is from Chile.</p>
        <p class="gloss">Es de Chile.</p>
        <div style="display:flex;align-items:center;gap:.75rem"><button type="button" class="play sm" aria-label="Escuchar cómo suena">{icon("play")}</button><b>Escuchar cómo suena</b></div>
      </div>
    </div>
    <div class="speak">
      <button type="button" class="mic" aria-label="Decirlo otra vez">{icon("mic")}</button>
      <p class="label">Toca para decirlo otra vez</p>
      <div class="heard" role="status"><p class="status ok">{icon("check")}Se entendió</p><p>Escuché:</p><p class="en" lang="en">It is from Chile.</p></div>
      <button type="button" class="btn quiet">Prefiero no usar el micrófono: lo dije en voz alta</button>
    </div>
  </div>
  <p class="pattern">En inglés siempre se dice quién: <s lang="en">Is from Chile</s> → <b lang="en">It is from Chile.</b></p>""", f'<a class="btn primary block" href="07-lesson-end.html">Seguir {icon("arrow-right")}</a>', "speak-stage")


def pl(en, es):
    return f'<li><button type="button" class="play sm" aria-label="Escuchar: {en}">{icon("play")}</button><div><p class="en" lang="en">{en}</p><p class="gloss">{es}</p></div></li>'


def lesson_end():
    times = [("En la mañana", False), ("Al almuerzo", False), ("En la tarde", False), ("En la noche", True)]
    return f"""<div class="stage done-stage">
<header class="stage-top"><a class="xbtn" href="04-home.html" aria-label="Cerrar">{icon("x")}</a><span class="tag">{icon("check", "sm")}Clase 3 lista</span></header>
<main id="contenido" class="stage-main">
  <h1>¡Listo! Hoy dijiste tres cosas sobre tu plato favorito</h1>
  <div class="lcols">
    <div>
      <section class="card yellow" aria-labelledby="nuevo">
        <span class="tag">{icon("gift", "sm")}Dos láminas nuevas</span>
        <div class="unlock">{avatar(*LUNA_NEW, cls="tilt-l", label="Luna con jockey en la cocina")}<div class="stack"><h2 id="nuevo">Jockey y fondo de cocina</h2><button type="button" class="btn secondary sm">Ponérselos a Luna</button></div></div>
      </section>
      <section class="card" aria-label="Tus frases de hoy"><ul class="plist">
        {pl("Cazuela is a soup.", "La cazuela es una sopa.")}{pl("It is from Chile.", "Es de Chile.")}{pl("It is my favourite dish.", "Es mi plato favorito.")}
      </ul></section>
      <section class="card mint"><span class="tag">Para esta noche</span><p><b>Díselo a alguien de tu casa:</b></p><p class="en" lang="en">Cazuela is my favourite dish.</p></section>
    </div>
    <div>
      <section class="card" aria-labelledby="gpt">
        <div class="band"><span>Si quieres seguir</span><span class="tag white">{icon("clock", "sm")}5 minutos</span></div>
        <h2 id="gpt">Conversa esto con tu ChatGPT</h2>
        <p>Hace de tutor: te habla lento, solo con tus frases, y te espera.</p>
        <ol class="handoff">
          <li><div><p><b>Copia tu clase.</b> Lleva tus frases y las instrucciones para el tutor.</p><button type="button" class="btn secondary block">{icon("copy")}Copiar mi clase</button></div></li>
          <li><div><p><b>Abre ChatGPT, pega y habla.</b> Toca el micrófono de ChatGPT y conversa.</p><a class="btn primary block" href="#">{icon("external")}Abrir ChatGPT</a></div></li>
          <li><div><p><b>Trae la nota.</b> Al final te da una nota corta. Pégala en tu álbum.</p><a class="btn secondary block" href="08-tutor-note.html">{icon("paste")}Pegar la nota</a></div></li>
        </ol>
      </section>
      <fieldset class="card cream field"><legend class="vh">Mañana</legend><h2 style="font-size:var(--t-h3)">¿Mañana a qué hora?</h2>
        <div class="chips" role="radiogroup">{"".join(chip(l, on, None, "radio") for l, on in times)}</div>
        <p class="hint">Es solo para que lo tengas pensado. No mando avisos si no los pides.</p></fieldset>
    </div>
  </div>
</main>
<footer class="dock"><div class="dock-in"><a class="btn secondary block" href="09-log.html">Listo por hoy</a></div></footer></div>"""


NOTE = """NOTA PARA TU INGLÉS · 3 de diciembre
Hablamos 5 minutos sobre tu plato favorito.
Dijiste bien: «Cazuela is a soup.» «It is from Chile.»
Para repasar: «I am 27.» (no «I have 27 years»).
Frase nueva tuya: «My mum makes the best cazuela.»"""


def tutor_note():
    return app("08-tutor-note", f"""
  <header class="stack"><span class="tag">Después de hablar con ChatGPT</span><h1>Pega la nota de tu tutor</h1><p>Al terminar, ChatGPT te escribió una nota corta. Cópiala allá y pégala aquí, como una lámina más.</p></header>
  <div class="spread two">
    <section class="col" aria-label="Pegar la nota">
      <button type="button" class="btn primary block">{icon("paste")}Pegar lo que copié</button>
      <label class="vh" for="nota">Nota de ChatGPT</label>
      <textarea class="input" id="nota" rows="8">{NOTE}</textarea>
      <p class="fine">Si no aparece nada, mantén el dedo sobre el recuadro y elige «Pegar».</p>
      <button type="button" class="btn secondary block">Guardar la nota</button>
    </section>
    <div class="col">
      <section class="card mint" role="status" aria-labelledby="leido">
        <p class="status">{icon("check")}¡Pegada en tu álbum!</p>
        <h2 id="leido">Esto anoté</h2>
        <ul class="checks">
          <li>{icon("check")}<span><b>Dijiste bien</b> dos frases de hoy.<small lang="en">Cazuela is a soup. · It is from Chile.</small></span></li>
          <li>{icon("replay")}<span><b>Para repasar</b> en la próxima clase.<small><span lang="en">I am 27.</span> En inglés la edad va con «ser».</small></span></li>
          <li>{icon("plus")}<span><b>Una frase nueva tuya.</b><small lang="en">My mum makes the best cazuela.</small></span></li>
        </ul>
        <a class="link" href="13-profile.html">Ver o corregir lo que anoté</a>
      </section>
      <section class="card yellow" aria-labelledby="regalo"><span class="tag">{icon("gift", "sm")}Por tu primera nota</span>
        <div class="unlock">{avatar("cat-calico", ["bg-mint", "head-headphones", "neck-bowtie", "held-microphone"], cls="tilt-r", label="Luna con audífonos y micrófono")}<div class="stack"><h2 id="regalo" style="font-size:var(--t-h3)">Audífonos y micrófono</h2><button type="button" class="btn secondary sm">Ponérselos a Luna</button></div></div>
      </section>
    </div>
  </div>""")


def got(title, date, quote, items, cls=""):
    return (f'<li class="slot got {cls}">{avatar("cat-calico", items, label="Luna con el recuerdo de este momento")}<b>{title}</b>'
            f'<small><q>{quote}</q></small><span class="tag white">{icon("star", "sm")}{date}</span></li>')


def empty(title, ic):
    return f'<li class="slot"><span class="shape">{icon(ic)}</span><b>{title}</b><a class="btn secondary sm" href="10-milestone.html">Me pasó</a></li>'


def log():
    return app("09-log", f"""
  <header class="stack"><h1>Mi álbum</h1><p>Aquí se pega lo que vives en inglés. Las láminas vacías tienen nombre para que las reconozcas cuando te pasen.</p></header>
  <div class="spread three">
    <section class="col" aria-labelledby="mom">
      <h2 id="mom">Momentos · 2 de 6</h2>
      <ul class="album">
        {got("Entendí algo sin traducirlo", "1 dic", "Vi <i lang='en'>chicken soup</i> en una receta…", ["bg-sky", "head-idea"], "tilt-l")}
        {got("Entendí una palabra en una canción", "2 dic", "Escuché <i lang='en'>kitchen</i> y supe qué era.", ["bg-mint", "held-vinyl"], "tilt-r")}
        {empty("Entendí una frase de una serie sin subtítulos", "screen")}
        {empty("Me reí con un chiste en inglés", "smile")}
        {empty("Hablé con alguien en inglés", "people")}
        <li class="slot big"><span class="shape">{icon("sparkle")}</span><div class="txt"><b>La lámina grande: entendí inglés sin darme cuenta</b><span class="fine ink">Para este día es todo lo demás.</span><div class="btn-row"><a class="btn secondary sm" href="10-milestone.html">Me pasó</a></div></div></li>
      </ul>
    </section>
    <section class="col" aria-labelledby="sem">
      <h2 id="sem">Esta semana</h2>
      <div class="card">{week(WK_AFTER)}<p><b>4 de 7 días con inglés.</b></p><a class="btn primary block" href="04-home.html">{icon("plus")}Pegar algo de hoy</a></div>
      <div class="card"><ol class="days">
        <li><span class="when"><b>3</b>Jue</span><div class="what"><p class="line">{icon("notebook")}<span>Clase 3: tu plato favorito<small>Dijiste 3 frases nuevas en voz alta.</small></span></p><p class="line">{icon("chat")}<span>5 minutos con tu ChatGPT<small>Trajiste la nota del tutor.</small></span></p></div></li>
        <li><span class="when"><b>2</b>Mié</span><div class="what"><p class="line">{icon("music")}<span>Una canción, tres veces, con la letra<small>{und(2)}</small></span></p><p class="line star">{icon("star")}<span>Momento: una palabra en una canción</span></p></div></li>
        <li><span class="when"><b>1</b>Mar</span><div class="what"><p class="line star">{icon("star")}<span>Momento: algo sin traducirlo</span></p></div></li>
        <li><span class="when"><b>30</b>Lun</span><div class="what"><p class="line">{icon("notebook")}<span>Clase 2: lo que te gusta<small>Le dijiste a tu mamá: <span lang="en">I love cooking.</span></small></span></p><p class="line">{icon("screen")}<span>Video de cocina con subtítulos en español<small>{und(1)}</small></span></p></div></li>
        <li><span class="when"><b>29</b>Dom</span><p class="blank">Día en blanco. No pasa nada.</p></li>
        <li><span class="when"><b>28</b>Sáb</span><div class="what"><p class="line">{icon("notebook")}<span>Clase 1: quién eres<small>Tu primera frase: <span lang="en">I'm Carolina.</span></small></span></p></div></li>
      </ol></div>
    </section>
  </div>""")


def milestone():
    return f"""<div class="stage moment-stage">
<header class="stage-top"><a class="xbtn" href="09-log.html" aria-label="Cerrar">{icon("x")}</a><span class="tag">{icon("star", "sm")}Lámina nueva en tu álbum</span></header>
<main id="contenido" class="stage-main">
  <div class="lcols">
    <div class="moment">
      {burst()}
      <h1>Entendiste algo sin traducirlo</h1>
      <div class="card tilt-l" style="width:100%"><p class="quote">«Vi <i lang="en">chicken soup</i> en una receta y lo entendí sin traducir.»</p></div>
      <p class="meta"><span class="tag white">{icon("calendar", "sm")}Martes 1 de diciembre</span><span class="tag white">{icon("book", "sm")}En una receta</span><span class="tag white">Tu día 4</span></p>
    </div>
    <div>
      <p style="font-weight:800;font-size:var(--t-lead)">Esto vale más que cualquier número. Quedó pegado en tu álbum con tus palabras.</p>
      <section class="card"><span class="tag">{icon("gift", "sm")}Un recuerdo de este momento</span>
        <div class="unlock">{avatar("cat-calico", ["bg-sky", "head-idea", "neck-bowtie"], label="Luna con una ampolleta encendida")}<div class="stack"><h2 style="font-size:var(--t-h3)">La ampolleta, para Luna</h2><p class="fine">No es un premio por estudiar. Es un recuerdo de lo que te pasó.</p><button type="button" class="btn secondary sm">Ponérsela</button></div></div></section>
      <section class="card cream"><p class="line">{icon("screen")}<span>La próxima que podrías pegar: entender una frase de una serie sin subtítulos.<small>Una serie de cocina que ya viste es un buen lugar para que pase.</small></span></p></section>
    </div>
  </div>
</main>
<footer class="dock"><div class="dock-in"><button type="button" class="btn secondary block">Contárselo a alguien</button><a class="btn primary block" href="09-log.html">Ver mi álbum</a></div></footer></div>"""


def progress():
    return app("11-progress", f"""
  <header class="stack"><span class="tag">Día 6</span><h1>Mi avance</h1><p>Aquí no hay notas ni niveles. Hay lo que viviste, lo que hiciste y lo que ya es tuyo.</p></header>
  <div class="spread three">
    <div class="col">
      <div class="stats">
        <a class="stat wide yellow" href="09-log.html" style="text-decoration:none"><span class="num">2</span><span class="what">momentos vividos</span><span class="fine">El último: escuchaste <i lang="en">kitchen</i> en una canción y supiste qué era.</span></a>
        <div class="stat sky"><span class="num">8</span><span class="what">frases que ya son tuyas</span><span class="fine">Las dijiste en voz alta y las recordaste días después.</span></div>
        <div class="stat blush"><span class="num">9 <small>de 12</small></span><span class="what">frases entendidas al oído</span><div class="meter" role="img" aria-label="9 de 12"><i style="width:75%"></i></div><span class="fine">Prueba del día 1. La próxima es en la clase 6.</span></div>
        <div class="stat wide"><span class="what">Días con inglés esta semana: 4 de 7</span>{week(WK_AFTER)}<span class="fine">Es lo que hiciste, no una nota. Los días en blanco no restan.</span></div>
      </div>
    </div>
    <div class="col">
      <section class="card" aria-labelledby="voz"><h2 id="voz">Tu voz, antes y ahora</h2><p>La mejor medida es tu propio oído.</p>
        <ul class="plist">
          <li><button type="button" class="play sm" aria-label="Escuchar tu grabación del día 1">{icon("play")}</button><div><p><b>Día 1 · sábado 28 de noviembre</b></p><p class="fine">23 segundos. Guardada solo en este celular.</p></div></li>
          <li><span class="play sm" style="background:var(--sand);border-style:dashed;box-shadow:none" aria-hidden="true">{icon("lock")}</span><div><p><b>Próxima grabación: clase 6</b></p><p class="fine">Faltan 3 clases.</p></div></li>
        </ul>
        <button type="button" class="btn secondary block">Guardar una copia</button></section>
      <section class="card flat cream" aria-labelledby="no"><h2 id="no" style="font-size:var(--t-h3)">Lo que no vas a ver aquí</h2>
        <ul class="nolist"><li>{icon("x")}<span>Una nota de pronunciación de 0 a 100.</span></li><li>{icon("x")}<span>Un nivel o un porcentaje de mejora.</span></li><li>{icon("x")}<span>Comparaciones con otras personas.</span></li></ul>
        <p class="fine ink">Todavía no se pueden medir con honestidad, así que no los inventamos.</p></section>
    </div>
  </div>""")


def subnav(cur):
    a = ' aria-current="page"'
    return (f'<nav class="subnav" aria-label="Yo"><a href="12-avatar.html"{a if cur == "avatar" else ""}>{icon("check", "tick sm")}Luna</a>'
            f'<a href="13-profile.html"{a if cur == "profile" else ""}>{icon("check", "tick sm")}Lo que sé de ti</a></nav>')


def item(name, items, state="", rule=""):
    av = avatar("cat-calico", items)
    if state == "on":
        return f'<li><button type="button" class="item" aria-pressed="true">{av}<b>{name}</b><span class="rule">{icon("check", "sm")}Puesto</span></button></li>'
    if state == "locked":
        return f'<li><div class="item locked">{av}<b>{name}</b><span class="rule">{icon("lock", "sm")}{rule}</span></div></li>'
    if state == "next":
        return f'<li><div class="item next">{av}<b>{name}</b><span class="rule">{icon("gift", "sm")}{rule}</span></div></li>'
    if state == "keep":
        return f'<li><button type="button" class="item keep" aria-pressed="false">{av}<b>{name}</b><span class="rule">{icon("star", "sm")}{rule}</span></button></li>'
    return f'<li><button type="button" class="item" aria-pressed="false">{av}<b>{name}</b><span class="rule">Tuyo</span></button></li>'


def avatar_view():
    slots = [("Cabeza", True), ("Animal", False), ("Fondo", False), ("Lentes", False), ("Cuello", False), ("En la mano", False)]
    return app("12-avatar", f"""
  {subnav("avatar")}
  <div class="spread three">
    <div class="col">
      <div class="card sky stage-av">{avatar(*LUNA, label=LUNA_LABEL)}<h1>Carolina y Luna</h1><span class="tag white">23 de 56 láminas</span></div>
      <div class="card yellow"><span class="tag">{icon("gift", "sm")}Lo próximo</span><h2 style="font-size:var(--t-h3)">Con la clase de hoy: jockey y fondo de cocina</h2><p class="fine">Las láminas de Luna llegan con lo que haces y con lo que vives. No se compran.</p></div>
    </div>
    <div class="col">
      <div class="slots" role="radiogroup" aria-label="Qué cambiar">{"".join(chip(l, on, None, "radio") for l, on in slots)}</div>
      <ul class="items">
        {item("Gorro de chef", ["head-chef"], "on")}
        {item("Gorro de lana", ["head-beanie"])}
        {item("Flor", ["head-flower"])}
        {item("Ampolleta", ["head-idea"], "keep", "Recuerdo del 1 dic")}
        {item("Jockey", ["head-cap"], "next", "Con la clase de hoy")}
        {item("Audífonos", ["head-headphones"], "locked", "Primera nota de tu tutor")}
        {item("Birrete", ["head-graduation"], "locked", "Repaso de la clase 5")}
        {item("Gorro de cumpleaños", ["head-party"], "locked", "7 días con inglés")}
      </ul>
      <button type="button" class="btn secondary block">Quitarle todo de la cabeza</button>
    </div>
  </div>""")


def fact(text):
    return (f'<li class="fact"><span>{text}</span><span class="acts"><button type="button" class="iconbtn" aria-label="Corregir: {text}">{icon("edit")}</button>'
            f'<button type="button" class="iconbtn" aria-label="Borrar: {text}">{icon("trash")}</button></span></li>')


def switch(label, on):
    return f'<div class="setting"><button type="button" class="switch" role="switch" aria-checked="{str(on).lower()}"><span>{label}</span><span class="state">{"Sí" if on else "No"}</span><span class="knob"></span></button></div>'


def profile():
    def seg(name, opts):
        return f'<div class="setting"><p class="name">{name}</p><div class="chips" role="radiogroup" aria-label="{name}">{"".join(chip(l, on, None, "radio") for l, on in opts)}</div></div>'
    return app("13-profile", f"""
  {subnav("profile")}
  <header class="stack"><h1>Lo que sé de ti</h1><p>Con esto armo tus clases. Es todo lo que guardo: puedes corregir o borrar cada etiqueta.</p></header>
  <div class="spread three">
    <div class="col">
      <section class="stack" aria-labelledby="tu"><h2 id="tu">Tú y tu gente</h2><ul class="facts">
        {fact("Te llamas Carolina.")}{fact("Vives en Valparaíso.")}{fact("Trabajas en una farmacia.")}{fact("Tu mamá se llama Rosa.")}{fact("Tu gata se llama Luna.")}</ul></section>
      <section class="stack" aria-labelledby="gusta"><h2 id="gusta">Lo que te gusta</h2><ul class="facts">
        {fact("Cocinar. Tu plato favorito es la cazuela.")}{fact("Las series de cocina.")}{fact("Quieres inglés para entender series y para viajar.")}</ul></section>
      <section class="stack" aria-labelledby="tutor"><h2 id="tutor">De la nota de tu tutor</h2><ul class="facts">
        {fact("Para repasar: «I am 27», no «I have 27 years».")}{fact("Frase nueva tuya: «My mum makes the best cazuela.»")}</ul>
        <button type="button" class="btn primary block">{icon("mic")}Contarme algo más</button></section>
    </div>
    <div class="col">
      <section class="card" aria-labelledby="aj"><h2 id="aj">Cómo lo ves y lo escuchas</h2>
        {seg("Letra", [("Normal", True), ("Grande", False), ("Muy grande", False)])}
        {seg("Velocidad del audio", [("Normal", True), ("Lenta", False)])}
        {seg("Español debajo de cada frase", [("Siempre", True), ("Solo si lo toco", False)])}
        {switch("Más contraste", False)}{switch("Menos movimiento", False)}{switch("Usar el micrófono", True)}
      </section>
      <section class="card blush" aria-labelledby="cta"><h2 id="cta" style="font-size:var(--t-h3)">Tu álbum vive solo en este celular</h2>
        <p>Estás como invitada. Si cambias de celular o borras el navegador, se pierde.</p>
        <button type="button" class="btn secondary block">Guardarlo con mi cuenta de Google</button>
        <button type="button" class="btn quiet">Borrar todo y empezar de nuevo</button></section>
    </div>
  </div>""")


def system():
    from contrast import PAIRS, ratio
    spec = PAIRS["C Album"]
    t = spec["tokens"]
    sw = "".join(f'<div class="sw"><i style="background:{v}"></i><div><b>{k}</b><br><code>{v}</code></div></div>' for k, v in t.items() if k != "white")
    rows = "".join(f"<tr><td>{fg} sobre {bg}</td><td>{ratio(t[fg], t[bg]):.2f}</td><td>{'no se usa' if not need else ('cumple AA' if ratio(t[fg], t[bg]) >= need else 'NO cumple')} {'' if not need else f'(pide {need})'}</td><td>{use}</td></tr>" for fg, bg, need, use in spec["pairs"])
    return f"""<header class="top">{wm("../index.html")}<span class="tag">Dirección C · Álbum</span></header>
<main id="contenido" class="sys">
  <section><h1>Álbum</h1><p style="font-size:var(--t-lead);max-width:60ch">El sitio es un álbum de láminas, dibujado igual que los avatares: color plano, contorno de tinta y sombra dura. Cada momento vivido en inglés es una lámina; las que faltan ya tienen nombre y un espacio vacío. El avatar está al centro y se viste con lo que la persona gana y vive.</p></section>
  <section><h2>Colores</h2><div class="swatches">{sw}</div>
    <div class="tablewrap"><table class="spec"><thead><tr><th>Par</th><th>Contraste</th><th>WCAG</th><th>Uso</th></tr></thead><tbody>{rows}</tbody></table></div>
    <p class="fine">Regla de esta dirección: el texto siempre va en tinta. El blanco solo se usa sobre tinta.</p></section>
  <section><h2>Letra</h2><p><b>Bricolage Grotesque</b> (SIL Open Font License 1.1) para títulos, botones y frases en inglés. <b>Nunito</b> (SIL Open Font License 1.1) para el texto.</p>
    <div class="tablewrap"><table class="spec"><thead><tr><th>Uso</th><th>Tamaño</th><th>Muestra</th></tr></thead><tbody>
      <tr><td>Portada</td><td>38 a 64 px</td><td><span style="font-family:var(--font-head);font-size:var(--t-display);font-weight:800;line-height:1;letter-spacing:-.03em">Ya entendí</span></td></tr>
      <tr><td>Título</td><td>32 px (40 desde 600 px)</td><td><span style="font-family:var(--font-head);font-size:var(--t-h1);font-weight:750">Mi álbum</span></td></tr>
      <tr><td>Frase en inglés</td><td>28 px (34 desde 600 px)</td><td><span class="en" lang="en">It is from Chile.</span></td></tr>
      <tr><td>Texto</td><td>18 px</td><td>Hoy seguimos desde ahí.</td></tr>
      <tr><td>Mínimo</td><td>16 px</td><td><span class="fine">Guardada solo en este celular.</span></td></tr>
    </tbody></table></div></section>
  <section><h2>Espacios y esquinas</h2>
    <div class="scale-row">{"".join(f'<div><i style="width:{px}px"></i><span>{px}</span></div>' for px in (4, 8, 12, 16, 24, 32, 48, 64))}</div>
    <div class="radii"><i style="border-radius:10px">10 · etiquetas</i><i style="border-radius:16px">16 · botones</i><i style="border-radius:24px">24 · láminas</i><i style="border-radius:999px">píldora</i></div>
    <p class="fine">Contorno de 2,5 px y sombra dura de 4 px en todo lo que se toca. Zona de toque mínima: 48 px; botón principal 56 px; micrófono 112 px.</p></section>
  <section><h2>Componentes</h2><div class="demo">
    <div><p class="cap">Botones</p><button class="btn primary">Empezar la clase {icon("arrow-right")}</button><button class="btn secondary">{icon("copy")}Copiar mi clase</button><button class="btn quiet">Lo dije en voz alta</button></div>
    <div><p class="cap">Lámina (tarjeta)</p><div class="card"><div class="band"><span>Clase 3</span><span class="tag white">{icon("clock", "sm")}5 minutos</span></div><h3>Tu plato favorito</h3><p>Tres frases nuevas sobre la cazuela.</p></div></div>
    <div><p class="cap">Paso de la clase</p><div class="card sky"><div class="stage-top" style="padding:0"><span class="xbtn">{icon("x")}</span><div class="track"><i class="done"></i><i class="now"></i><i></i><i></i><i></i><i></i></div><span class="count">2 de 6</span></div><p class="kind">{icon("ear")}Escucha</p><p class="en" lang="en">Cazuela is a soup.</p></div></div>
    <div><p class="cap">Audio</p><div class="card audio"><button class="play" aria-label="Escuchar">{icon("play")}</button>{eq()}<div class="opts"><button class="toggle">{icon("replay")}Otra vez</button><button class="toggle" aria-pressed="true">{icon("check", "sm")}Más lento</button></div></div></div>
    <div><p class="cap">Hablar: en espera</p><div class="card blush speak"><button class="mic" aria-label="Hablar">{icon("mic")}</button><p class="label">Toca y dilo en voz alta</p></div></div>
    <div><p class="cap">Hablar: escuchando</p><div class="card blush speak"><button class="mic live" aria-label="Terminar">{icon("wave")}</button><p class="label">Te escucho… toca para terminar</p></div></div>
    <div><p class="cap">Hablar: se entendió</p><div class="heard"><p class="status ok">{icon("check")}Se entendió</p><p>Escuché:</p><p class="en" lang="en">It is from Chile.</p></div></div>
    <div><p class="cap">Hablar: el micrófono falló</p><div class="heard miss"><p class="status">{icon("info")}El micrófono no captó bien. Sigamos.</p><p class="fine">No fuiste tú. A la segunda, basta con que lo digas en voz alta.</p></div></div>
    <div><p class="cap">Avance de la semana</p><div class="card">{week(WK_BEFORE)}<p><b>3 de 7 días con inglés.</b></p></div></div>
    <div><p class="cap">Marco del avatar</p><div class="card sky stage-av">{avatar(*LUNA, label=LUNA_LABEL)}<b>Carolina y Luna</b></div></div>
    <div><p class="cap">Entrada del día</p><div class="card"><ol class="days"><li><span class="when"><b>2</b>Mié</span><div class="what"><p class="line">{icon("music")}<span>Una canción, tres veces<small>{und(2)}</small></span></p></div></li></ol></div></div>
    <div><p class="cap">Momento vivido y espacio vacío</p><ul class="album">{got("Entendí algo sin traducirlo", "1 dic", "Vi chicken soup…", ["bg-sky", "head-idea"])}{empty("Me reí con un chiste en inglés", "smile")}</ul></div>
    <div><p class="cap">Selección (nunca solo color)</p><div class="chips">{chip("Cocinar", True)}{chip("Fútbol")}</div><div class="choices">{choice("A", "Parto de cero", True)}{choice("B", "Me defiendo")}</div></div>
    <div><p class="cap">Navegación</p><div>{rail("04-home").replace('class="rail"', 'class="rail" style="position:static;height:auto;flex-direction:row;border-radius:16px"').replace('class="wm"', 'class="wm" hidden').replace('class="me"', 'class="me" hidden')}</div><p class="fine">Abajo en el celular y la tablet vertical; al costado, con el avatar, desde 1024 px.</p></div>
  </div></section>
  <section><h2>Cómo habla</h2><p>Con energía y de tú, sin infantilizar: celebra lo que la persona hizo, nunca la reta. Usa signos de exclamación con medida. El error siempre es del aparato.</p>
    <ul class="voice">
      <li><small>Saludo</small>¡Hola, Carolina! Ayer dijiste «I cook on Sundays». Hoy seguimos desde ahí.</li>
      <li><small>Acierto</small>¡Eso es! Lo entendiste al oído.</li>
      <li><small>Falla del micrófono</small>El micrófono no captó bien. No fuiste tú. Sigamos.</li>
      <li><small>Día en blanco</small>Día en blanco. No pasa nada.</li>
      <li><small>Momento vivido</small>¡Lámina nueva! Esto vale más que cualquier número.</li>
      <li><small>Honestidad</small>La parte honesta: esta página y ChatGPT ayudan, pero no alcanzan solos. Cinco minutos de inglés al día cuentan.</li>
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
        write(D, slug, titles[slug] + " · Álbum", fn(), "dir-c")

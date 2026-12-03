"""The proposal: direction A plus the borrowings, redrawn to docs/content-plan.md.

Lesson text is taken from content/lessons/formula1-1.json on main (title, goal, slots, phrases, words, tip,
sound, exercises, dialogue). The learner is Camila; her slot answers are Ferrari, Leclerc, on Sundays and
with my family. Nothing a learner says in English here was written for the mock-up.
"""
from common import icon, avatar, write, NAME, DOMAIN
import dir_a as A

D = "r"
DOG = "dog-quiltro"
DAY1 = (DOG, ["bg-cream"])
DAY2 = (DOG, ["bg-mint", "neck-bowtie", "head-racing-cap"])
DOG_LABEL = "Tu animal: un quiltro con jockey de carreras y humita"

# formula1-1, filled with Camila's answers: (id, English, Spanish, respelling)
P = {
    "p1": ("I like Formula 1.", "Me gusta la Fórmula 1.", "ai laik FOR-miu-la uan"),
    "p2": ("My favorite team is Ferrari.", "Mi equipo favorito es Ferrari.", "mai FEI-vrit tiim is fe-RA-ri"),
    "p3": ("My favorite driver is Leclerc.", "Mi piloto favorito es Leclerc.", "mai FEI-vrit DRAI-ver is Leclerc"),
    "p4": ("I watch the races on Sundays.", "Veo las carreras los domingos.", "ai uach de REI-sis on SAN-deis"),
    "p5": ("I watch with my family.", "Las veo con mi familia.", "ai uach uiz mai FA-mi-li"),
}
TITLE = "La Fórmula 1 y yo"
GOAL = "Vas a poder decir en inglés que te gusta la Fórmula 1, cuál es tu equipo, quién es tu piloto y cuándo ves las carreras."
STEPS = ["Tu clase de hoy", "Cuéntame de ti", "Escucha y repite", "Fíjate", "Practica", "Conversa", "Ya puedes decir"]


def nav(current, av=DAY2):
    tabs = [("06-home-next", "home", "Hoy"), ("24-log", "notebook", "Diario"), ("28-progress", "chart", "Avance"), ("31-profile", "user", "Yo")]
    out = ['<nav class="index" aria-label="Secciones">', A.wordmark(cls="brand")]
    for slug, ic, label in tabs:
        cur = ' aria-current="page"' if slug == current else ""
        out.append(f'<a class="tab" href="{slug}.html"{cur}>{icon(ic)}<span>{label}</span></a>')
    if av:
        out.append(f'<div class="owner exlibris">{avatar(*av, label=DOG_LABEL)}<p class="cap">Este cuaderno es de <b>Camila</b></p></div>')
    out.append("</nav>")
    return "".join(out)


def app(current, content, cls="", av=DAY2, before="", dock=None):
    """dock: (href, label) of the screen's one primary action. Below 1024 px it is docked above the tabs, so it is
    on the first screen at any text size; from 1024 px the same button sits in its card (class only-wide)."""
    d = f'<div class="app-dock"><a class="btn primary block" data-must-see href="{dock[0]}">{dock[1]}</a></div>' if dock else ""
    return f'{before}<div class="app"><main id="contenido" class="page {cls}">{content}</main><div class="bottom">{d}{nav(current, av)}</div></div>'


def lesson(step, content, dock, sub="", cls="", exit_label="Salir", title=None):
    """step: 1-based index into STEPS, or 0 for screens outside the seven steps."""
    if step:
        segs = "".join(f'<i class="{"done" if i < step else "now" if i == step else ""}"></i>' for i in range(1, len(STEPS) + 1))
        label = STEPS[step - 1] + (f" · {sub}" if sub else "")
        right = f'<div class="stepper"><span>{label}</span><div class="segs" role="img" aria-label="Paso {step} de {len(STEPS)}">{segs}</div></div>'
    else:
        right = f'<span class="title">{title or ""}</span>'
    foot = f'<footer class="dock"><div class="dock-in {dock[0]}">{dock[1]}</div></footer>' if dock else ""
    return f"""<div class="lesson">
<header class="lesson-top"><a class="exit" href="06-home-next.html">{icon("x")}<span>{exit_label}</span></a>{right}</header>
<main id="contenido" class="lesson-page {cls}">{content}</main>
{foot}</div>"""


def triple(pid, big=True):
    en, es, say = P[pid]
    return (f'<div class="triple"><p class="es"><span class="label-sm">En español</span>{es}</p><p class="en" lang="en">{en}</p>'
            f'<p class="say"><span class="label-sm">Así se lee</span>{say}</p></div>')


def listen(label="Escuchar"):
    return f"""<div class="listen">
  <button type="button" class="listen-main">{icon("play", "lg")}<span><b>{label}</b><small>Primero lento, después normal</small></span></button>
  <div class="again"><button type="button" class="toggle">{icon("replay", "sm")}Solo lento</button><button type="button" class="toggle">{icon("replay", "sm")}Solo normal</button></div>
</div>"""


def words(rows):
    out = ['<ul class="words">']
    for en, es, say, note in rows:
        n = f'<span class="note">{note}</span>' if note else ""
        out.append(f'<li><span><b lang="en">{en}</b><small>{say}</small></span><span>{es}</span>{n}</li>')
    return "".join(out) + "</ul>"


def wave(n=24, seed=9):
    hs, x = [], seed
    for _ in range(n):
        x = (x * 37 + 11) % 97
        hs.append(25 + (x % 70))
    return '<span class="wave" aria-hidden="true">' + "".join(f'<i style="height:{h}%"></i>' for h in hs) + "</span>"


def take(en, when="Tu voz", dur="0:02", heard=True, fine=""):
    h = f'<div class="heardline"><p class="status ok" style="color:var(--ink)">{icon("check")}Se entendió. Escuché:</p><p class="en" lang="en">{en}</p></div>' if heard else ""
    f = f'<p class="fine">{fine}</p>' if fine else ""
    return f"""<div class="mine" role="status"><p class="who">{when}</p>
  <div class="row"><button type="button" class="play sm" aria-label="Escuchar tu grabación">{icon("play")}</button>{wave()}<span class="fine">{dur}</span></div>{h}{f}</div>"""


KEYS_SAY = f'<span class="keys"><kbd>Espacio</kbd> para hablar</span>'
KEYS_GO = f'<span class="keys"><kbd>Enter</kbd> para seguir</span>'


def dock_say(hint="Ahora dilo tú"):
    """Before a take: the microphone is the only filled control; the opt-out is an outlined button beside it."""
    return ("say-dock", f'<button type="button" class="btn secondary grow">Lo dije en voz alta</button><span class="hint">{hint}{KEYS_SAY}</span>'
            f'<button type="button" class="mic" data-must-see aria-label="Tocar para hablar">{icon("mic")}</button>')


def dock_go(href, label="Seguir", again=True):
    mic = f'<button type="button" class="mic ghost" aria-label="Decirlo otra vez">{icon("mic")}</button>' if again else ""
    return ("say-dock", f'{mic}{KEYS_GO}<a class="btn primary grow" data-must-see href="{href}">{label} {icon("arrow-right")}</a>')


def dock_self(href):
    """No recognition, or two misses: saying it aloud is the main action and the lesson never waits."""
    return ("say-dock", f'<button type="button" class="mic ghost" aria-label="Probar el micrófono">{icon("mic")}</button>'
            f'<a class="btn primary grow" data-must-see href="{href}">{icon("check")}Lo dije en voz alta</a>')


def chip(label, on=False, ic=None, role="radio"):
    return A.chip(label, on, ic, role)


WK1 = [("Lu", ""), ("Ma", ""), ("Mi", ""), ("Ju", "today"), ("Vi", ""), ("Sá", ""), ("Do", "")]
WK2 = [("Lu", ""), ("Ma", ""), ("Mi", ""), ("Ju", "on star"), ("Vi", "today"), ("Sá", ""), ("Do", "")]
WK2B = [("Lu", ""), ("Ma", ""), ("Mi", ""), ("Ju", "on star"), ("Vi", "on star today"), ("Sá", ""), ("Do", "")]


# ------------------------------------------------------------------ onboarding

def landing():
    en, es, say = P["p2"]
    return f"""<header class="top">{A.wordmark()}<a class="btn quiet" href="06-home-next.html">Ya tengo cuenta</a></header>
<main id="contenido" class="landing">
  <section class="hero">
    <div class="copy">
      <p class="eyebrow">Inglés desde cero, explicado en español</p>
      <h1>Un día vas a entender algo en inglés <mark>sin haberlo intentado.</mark></h1>
      <p class="lead">Este es tu cuaderno para llegar a ese día: clases de seis minutos sobre lo que te gusta, en voz alta desde la primera.</p>
      <div class="btn-row col">
        <a class="btn primary" href="03-about-you.html">Empezar ahora {icon("arrow-right")}</a>
        <a class="btn secondary" href="03-about-you.html">Continuar con Google</a>
      </div>
      <p class="fine">Gratis. Sin tarjeta, sin contrato y sin anuncios. Puedes empezar sin cuenta.</p>
    </div>
    <figure class="sheet sample" aria-label="Ejemplo de una frase de la primera clase">
      <div class="sheet-head"><span class="eyebrow">Clase 1</span><span class="fine">Fórmula 1</span></div>
      <div class="triple"><p class="es"><span class="label-sm">En español</span>{es}</p><p class="en" lang="en" style="font-size:1.375rem">{en}</p><p class="say"><span class="label-sm">Así se lee</span>{say}</p></div>
    </figure>
  </section>
  <section class="stack-lg" aria-labelledby="como"><h2 id="como">Cómo es una clase</h2>
    <ol class="steps-list">
      <li><h3>Trata de ti</h3><p>Tu equipo, tu trabajo, tu gato. Cada frase es un dato verdadero sobre ti.</p></li>
      <li><h3>Dura seis minutos</h3><p>Tres frases. Las escuchas lento y normal, y las dices en voz alta. Nadie te pone nota.</p></li>
      <li><h3>Sigue con tu profe</h3><p>Si quieres, una clase hablada con tu propio ChatGPT, que hace de profesor en español.</p></li>
      <li><h3>Queda anotada</h3><p>Tus frases y lo que vives en inglés quedan en tu diario, con tus palabras.</p></li>
    </ol></section>
  <section class="sheet note stack" aria-labelledby="honesto"><h2 id="honesto">Lo que esta página no hace sola</h2>
    <p>Esta página y tu profe ayudan, pero no bastan. Lo que más cambia es oír un poco de inglés cada día. Cinco minutos cuentan.</p></section>
  <div class="btn-row col"><a class="btn primary" href="03-about-you.html">Empezar ahora {icon("arrow-right")}</a></div>
  <footer class="foot"><p>{DOMAIN} · Gratis, hecho en Chile para quienes hablan español.</p></footer>
</main>"""


def about_you():
    topics = [("Fórmula 1", True), ("Fútbol", False), ("Mascotas", False), ("Cocina", False), ("Familia", False), ("Música y baile", False), ("Series y películas", False),
              ("Jardín y plantas", False), ("Viajes", False), ("Autos y motos", False), ("Mi día a día", False), ("Mi negocio", False)]
    return f"""<header class="top">{A.wordmark()}<span class="fine">Primera página</span></header>
<main id="contenido" class="page narrow" style="border:0">
  <div class="stack"><h1>Cuéntame de ti</h1><p>Con esto se arman tus clases. No es un examen y puedes cambiarlo cuando quieras.</p></div>
  <form class="sheet stack-lg" action="04-animal.html">
    <div class="field"><label class="label" for="nombre">Este cuaderno es de</label>
      <input class="input line" id="nombre" value="Camila" autocomplete="given-name" autocapitalize="words">
      <button type="button" class="btn quiet" style="padding-inline:0">{icon("mic")}Decir mi nombre en vez de escribirlo</button></div>
    <fieldset class="field"><legend>¿Has estudiado inglés antes?</legend>
      <div class="choices" role="radiogroup">{A.choice("Parto de cero")}{A.choice("He empezado varias veces y siempre quedo en lo mismo", True)}{A.choice("Me defiendo")}</div></fieldset>
    <fieldset class="field"><legend>¿De qué te gusta hablar?</legend><p class="hint">De eso van a tratar tus clases. Puedes elegir más de una.</p>
      <div class="chips">{"".join(chip(l, on, None, "pressed") for l, on in topics)}<button type="button" class="chip">{icon("mic")}<span>Otra cosa: dímela</span></button></div></fieldset>
    <div class="btn-row col"><button class="btn primary block">Seguir {icon("arrow-right")}</button></div>
  </form>
  <p class="fine">{icon("shield", "sm")}Todo lo que anoto de ti lo puedes ver, corregir y borrar en «Yo».</p>
</main>"""


def animal():
    opts = [("cat-orange", "Gato naranjo", False), ("cat-tuxedo", "Gato de esmoquin", False), ("cat-calico", "Gata calicó", False), ("dog-beagle", "Beagle", False), ("dog-quiltro", "Quiltro", True)]
    cells = "".join(f'<li><button type="button" class="animal" role="radio" aria-checked="{str(on).lower()}">{avatar(b, ["bg-cream"])}<span>{n}</span>{icon("check", "tick sm")}</button></li>' for b, n, on in opts)
    return f"""<header class="top">{A.wordmark()}<span class="fine">Si quieres</span></header>
<main id="contenido" class="page narrow" style="border:0">
  <div class="stack"><h1>Elige un animal para tu cuaderno</h1><p>Va en la portada. Con el tiempo guarda recuerdos de lo que vas viviendo en inglés.</p></div>
  <ul class="animals" role="radiogroup" aria-label="Animal">{cells}</ul>
  <div class="btn-row col"><a class="btn primary" href="02-calibration.html">Seguir {icon("arrow-right")}</a><a class="btn quiet" href="02-calibration.html">Prefiero no elegir ahora</a></div>
</main>"""


def calibration():
    return f"""<header class="top">{A.wordmark()}<span class="fine">Menos de un minuto</span></header>
<main id="contenido" class="page narrow" style="border:0">
  <div class="stack"><h1>Tres ajustes para tu celular</h1><p>Para que se escuche y se lea bien. Puedes cambiarlos después.</p></div>
  <section class="sheet"><div class="numbered"><span class="n">1</span><h2>¿Se escucha bien?</h2></div>
    {listen("Escuchar la frase de prueba")}
    <p class="sample-text en" lang="en">Hello, I'm Camila.</p>
    <div class="choices two" role="radiogroup" aria-label="Velocidad del audio">{A.choice("Así está bien", True)}{A.choice("Más lento, por favor")}</div></section>
  <section class="sheet"><div class="numbered"><span class="n">2</span><h2>¿Lees bien esta letra?</h2></div>
    <p class="sample-text">Hola, soy Camila.<span class="en" lang="en" style="display:block">Hello, I'm Camila.</span></p>
    <div class="choices" role="radiogroup" aria-label="Tamaño de la letra">{A.choice("Así está bien", True)}{A.choice("Más grande")}{A.choice("Mucho más grande")}</div></section>
  <section class="sheet"><div class="numbered"><span class="n">3</span><h2>Probemos el micrófono</h2></div>
    <p>Todavía en español. Toca el micrófono y di tu nombre.</p>
    <div class="speak"><button type="button" class="mic sm" aria-label="Probar otra vez el micrófono">{icon("mic")}</button>
      <div class="heard"><p class="status ok">{icon("check")}Te escuché bien</p><p>Escuché: <b>«Camila»</b></p></div></div>
    <p class="fine">{icon("shield", "sm")}Para reconocer tu voz, tu navegador puede enviar el audio a su propio servicio. Aquí no se guarda ninguna grabación sin que tú lo pidas.</p>
    <button type="button" class="btn quiet">Prefiero no usar el micrófono</button></section>
  <div class="btn-row col"><a class="btn primary" href="05-home-first.html">Ir a mi primera clase {icon("arrow-right")}</a></div>
</main>"""


# ------------------------------------------------------------------ home

def head(date, hello, av, name="Camila"):
    a = f'<a href="30-avatar.html" aria-label="Ver tu animal">{avatar(*av, label=DOG_LABEL)}</a>' if av else ""
    return f'<header class="page-head"><div><p class="date">{date}</p><h1>{hello}</h1></div>{a}</header>'


def contact_log():
    kinds = [("music", "Canción"), ("screen", "Video o serie"), ("headphones", "Podcast o radio"), ("game", "Juego"), ("people", "Conversación")]
    return f"""<section class="sheet" aria-labelledby="contacto"><h2 id="contacto">¿Tuviste inglés hoy fuera de la clase?</h2>
  <div class="chips" role="radiogroup" aria-label="Qué fue">{"".join(chip(l, False, ic) for ic, l in kinds)}</div>
  <p class="hint">Después te pregunto cuánto entendiste: nada, algo o mucho. Son dos toques.</p></section>"""


def home_first(av=DAY1, slug="06-home-next"):
    return app(slug, f"""
  {head("Jueves 3 de diciembre", "Hola, Camila", av)}
  <div class="cols">
    <div class="main-col">
      <section class="sheet featured" aria-labelledby="hoy">
        <p class="eyebrow">Tu primera clase · unos 6 minutos</p>
        <h2 id="hoy">{TITLE}</h2>
        <p>{GOAL}</p>
        <a class="btn primary block only-wide" data-must-see href="10-lesson-intro.html">Empezar {icon("arrow-right")}</a>
      </section>
      <section class="sheet note" aria-labelledby="oir"><h2 id="oir">Y un poco de inglés cada día</h2>
        <p>Esta página y tu profe ayudan, pero no bastan. Lo que más cambia es oír un poco de inglés cada día: una canción con la letra, un video de Fórmula 1 con subtítulos. Cinco minutos cuentan.</p></section>
    </div>
    <aside class="margin" aria-label="Tu semana">
      <section class="sheet" aria-labelledby="semana"><h2 id="semana">Esta semana</h2>{A.week(WK1)}<p class="fine">Aquí se marcan los días en que tuviste inglés. Los días en blanco no se castigan.</p></section>
      <section class="sheet" aria-labelledby="mom"><h2 id="mom">Hay ocho momentos con nombre</h2><p>El primero puede pasar hoy mismo: decirle una frase tuya a alguien.</p><a class="link" href="25-moments.html">Verlos</a></section>
    </aside>
  </div>""", av=av, dock=("10-lesson-intro.html", f'Empezar mi primera clase {icon("arrow-right")}'))


def home_next(av=DAY2, slug="06-home-next", name="Camila", before=""):
    en = P["p2"][0]
    keep = f"""<section class="sheet" aria-labelledby="rec"><p class="eyebrow">De tu primera clase</p>
        <div class="keepsake">{avatar(*av, label=DOG_LABEL)}<div class="stack"><h2 id="rec">Tu animal guardó tres recuerdos</h2><p class="fine">Un jockey de carreras, una humita y un fondo nuevo.</p><a class="link" href="30-avatar.html">Verlos</a></div></div></section>""" if av else ""
    return app(slug, f"""
  {head("Viernes 4 de diciembre", f"Hola, {name}", av)}
  <div class="cols">
    <div class="main-col">
      <section aria-label="Ayer dijiste esto">{take(en, "Ayer dijiste esto", "0:02", heard=False, fine=f'<span class="en" lang="en" style="font-size:1.25rem">{en}</span><br>Tu grabación está guardada solo en este celular.')}</section>
      <section class="sheet featured" aria-labelledby="hoy">
        <p class="eyebrow">Clase 2 · unos 6 minutos</p>
        <h2 id="hoy">Lo que hago</h2>
        <p>Partimos recordando tus frases de ayer. Después, tres frases nuevas sobre lo que haces cuando hay carrera.</p>
        <a class="btn primary block only-wide" data-must-see href="21-lesson-recall.html">Empezar la clase {icon("arrow-right")}</a>
      </section>
      <section class="sheet" aria-labelledby="pasa">
        <p class="eyebrow">¿Te pasó?</p>
        <h2 id="pasa">Ayer quedaste de poner oído a tres palabras</h2>
        <p>Toca las que escuchaste en una canción, un video o una carrera.</p>
        <div class="heard-chips">{A.chip("race", False, None, "pressed")}{A.chip("team", True, None, "pressed")}{A.chip("driver", False, None, "pressed")}</div>
        <p class="status ok">{icon("star")}Eso es un momento: reconociste una palabra tuya. Quedó en tu diario.</p>
        <a class="btn secondary block" href="26-moment-capture.html">{icon("star")}Me pasó otra cosa</a>
      </section>
      {contact_log()}
    </div>
    <aside class="margin" aria-label="Tu semana">
      <section class="sheet" aria-labelledby="semana"><h2 id="semana">Esta semana</h2>{A.week(WK2)}<p class="fine">Los días en blanco no se castigan. Mañana se sigue.</p></section>
      {keep}
    </aside>
  </div>""", av=av, before=before, dock=("21-lesson-recall.html", f'Empezar la clase 2 {icon("arrow-right")}'))


def home_return():
    return app("06-home-next", f"""
  {head("Martes 12 de enero", "Qué bueno verte, Camila", DAY2)}
  <div class="cols">
    <div class="main-col">
      <section class="sheet note"><p>Tu última clase fue el 3 de diciembre. <b>Sigues donde quedaste: no hay que empezar de nuevo.</b></p></section>
      <section class="sheet featured" aria-labelledby="hoy">
        <p class="eyebrow">Para volver · 2 minutos</p>
        <h2 id="hoy">Primero, tres frases tuyas</h2>
        <p>Las vas a ver en español y a decirlas en inglés. Las que no salgan vuelven en la próxima clase; no pasa nada.</p>
        <a class="btn primary block only-wide" data-must-see href="21-lesson-recall.html">Recordar mis frases {icon("arrow-right")}</a>
      </section>
      <section class="sheet" aria-labelledby="desp"><p class="eyebrow">Después · unos 6 minutos</p><h2 id="desp">Clase 2: lo que hago</h2>
        <a class="btn secondary block" href="10-lesson-intro.html">Ir directo a la clase</a></section>
    </div>
    <aside class="margin"><section class="sheet" aria-labelledby="mf"><h2 id="mf">Tus frases siguen aquí</h2><p>Tienes 3 frases tuyas guardadas. Escucharlas también cuenta como inglés de hoy.</p><a class="link" href="29-phrases.html">Abrir Mis frases</a></section></aside>
  </div>""", dock=("21-lesson-recall.html", f'Recordar mis frases {icon("arrow-right")}'))


# ------------------------------------------------------------------ the lesson (formula1-1)

def lesson_intro():
    return lesson(1, f"""
  <div class="stack"><p class="kind">{icon("notebook")}Clase 1 · Fórmula 1</p><h1>{TITLE}</h1><p class="lead">{GOAL}</p></div>
  <div class="sheet stack"><p><b>Tres frases, unos seis minutos.</b> Primero me cuentas un par de cosas en español, y con eso se arman tus frases.</p>
    <p class="fine">Al final puedes seguir con dos frases más o dejarlo ahí.</p></div>""",
                  ("", f'<a class="btn primary block" data-must-see href="11-lesson-slots.html">Empezar {icon("arrow-right")}</a>'), cls="center")


def lesson_slots():
    teams = ["Ferrari", "McLaren", "Mercedes", "Red Bull", "Williams", "Aston Martin", "Alpine", "Haas"]
    return lesson(2, f"""
  <div class="stack"><p class="kind">{icon("edit")}En español</p><h1>¿Cuál es tu equipo favorito?</h1></div>
  <div class="choices two" role="radiogroup" aria-label="Equipo favorito">{"".join(A.choice(t, t == "Ferrari") for t in teams)}
    <button type="button" class="choice" role="radio" aria-checked="false"><span class="radio">{icon("check")}</span><span>Otro: escribirlo</span></button></div>""",
                  ("", f'<a class="btn primary block" data-must-see href="12-lesson-slot-name.html">Seguir {icon("arrow-right")}</a>'), sub="pregunta 1 de 4")


def lesson_slot_name():
    return lesson(2, f"""
  <div class="stack"><p class="kind">{icon("edit")}En español</p><h1><label for="piloto">¿Quién es tu piloto favorito?</label></h1></div>
  <div class="sheet stack">
    <input class="input" id="piloto" value="Leclerc" placeholder="Escribe su nombre" autocapitalize="words" autocomplete="off">
    <button type="button" class="btn secondary block">{icon("mic")}Decirlo en vez de escribirlo</button>
    <p class="hint">Es lo único que se escribe en la clase. Un nombre es igual en español y en inglés.</p>
  </div>""", ("", f'<a class="btn primary block" data-must-see href="13-lesson-repeat.html">Seguir {icon("arrow-right")}</a>'), sub="pregunta 2 de 4")


WORDS_P2 = [("my", "mi", "mai", ""), ("favorite", "favorito, favorita", "FEI-vrit", ""), ("team", "equipo", "tiim", ""), ("is", "es", "is", "")]


def repeat_body(pid="p2", extra="", note=""):
    return f"""
  <div class="lesson-cols">
    <div>
      {note}
      <div class="sheet">{triple(pid)}</div>
      {listen()}
      {extra}
    </div>
    <div>
      <section class="sheet" aria-labelledby="pal"><h2 id="pal" style="font-size:var(--t-h3)">Palabras de esta frase</h2>{words(WORDS_P2)}</section>
    </div>
  </div>"""


def lesson_repeat():
    return lesson(3, repeat_body(), dock_say(), sub="frase 2 de 3", cls="wide")


def lesson_repeat_heard():
    return lesson(3, repeat_body(extra=take(P["p2"][0])), dock_go("15-lesson-notice.html"), sub="frase 2 de 3", cls="wide")


def lesson_notice():
    return lesson(4, f"""
  <div class="lesson-cols">
    <section class="sheet" aria-labelledby="tip"><p class="kind">{icon("eye")}Un patrón</p><h1 id="tip" style="font-size:var(--t-h2)">Primero favorite, después team</h1>
      <p>En español decimos «equipo favorito». En inglés el orden es al revés: primero cómo es y después la cosa. Por eso se dice «favorite team» y «favorite driver», siempre en ese orden.</p>
      <p class="en" lang="en" style="font-size:1.375rem">My <mark>favorite team</mark> is Ferrari.</p></section>
    <section class="sheet" aria-labelledby="snd"><p class="kind">{icon("ear")}Un sonido</p><h2 id="snd">La e del final no suena</h2>
      <p>En muchas palabras en inglés, la e del final se escribe pero no se dice. Like no es «li-ke»: es «laik». Favorite no termina en «te»: es «FEI-vrit».</p>
      {words([("like", "", "laik", ""), ("favorite", "", "FEI-vrit", "")])}</section>
  </div>""", ("", f'<a class="btn primary block" data-must-see href="16-lesson-practice-gap.html">Seguir {icon("arrow-right")}</a>'), cls="wide")


def practice_gap():
    return lesson(5, f"""
  <div class="lesson-cols">
    <div><p class="kind">{icon("edit")}Completa la frase</p>
      <div class="sheet stack"><p class="triple"><span class="es"><span class="label-sm">En español</span>{P["p2"][1]}</span></p>
        <p class="gapline" lang="en">My <span class="gap filled">favorite</span> team is Ferrari.</p></div></div>
    <div><div class="choices" role="radiogroup" aria-label="Palabra que falta">
        {A.choice("favorite", True, cls="right")}{A.choice("watch")}{A.choice("races")}</div>
      <div class="heard" role="status"><p class="status ok">{icon("check")}Eso es.</p><p class="say-sm">mai FEI-vrit tiim is fe-RA-ri</p></div></div>
  </div>""", ("", f'<a class="btn primary block" data-must-see href="17-lesson-practice-order.html">Seguir {icon("arrow-right")}</a>'), sub="2 de 4", cls="wide")


def practice_order():
    def piece(t, state=""):
        return f'<button type="button" class="piece {state}" lang="en"><span>{t}</span></button>'
    return lesson(5, f"""
  <div class="lesson-cols">
    <div><p class="kind">{icon("edit")}Ordena las palabras</p>
      <div class="sheet stack"><p class="triple"><span class="es"><span class="label-sm">En español</span>{P["p2"][1]}</span></p>
        <div class="built" aria-label="Tu frase hasta ahora">{piece("My", "placed")}{piece("favorite", "placed")}</div></div></div>
    <div><p><b>Toca la palabra que sigue.</b></p>
      <div class="pieces">{piece("Ferrari")}{piece("favorite", "used")}{piece("is")}{piece("My", "used")}{piece("team")}</div>
      <button type="button" class="btn quiet" style="padding-inline:0">{icon("replay")}Borrar y empezar de nuevo</button></div>
  </div>""", ("", '<p class="hint" style="text-align:center;font-weight:700;color:var(--ink)">Faltan tres palabras</p>'), sub="3 de 4", cls="wide")


def lesson_talk():
    return lesson(6, f"""
  <div class="lesson-cols">
    <div><p class="kind">{icon("chat")}Te pregunto en inglés</p>
      <div class="sheet stack"><div class="phrase" style="border:0;padding:0"><button type="button" class="play sm" aria-label="Escuchar la pregunta otra vez">{icon("play")}</button><p class="en" lang="en">What's your favorite team?</p></div>
        <p class="es">¿Cuál es tu equipo favorito?</p><p class="say-sm">uats ior FEI-vrit tiim</p></div></div>
    <div><p><b>Responde en voz alta con tu frase.</b></p>
      <div class="reveal"><p class="label-sm">Tu respuesta, en español</p><p class="cue">{P["p2"][1]}</p>
        <button type="button" class="btn secondary">{icon("eye")}Ver mi frase en inglés</button></div></div>
  </div>""", dock_say("Responde tú"), sub="pregunta 2 de 2", cls="wide")


def lesson_more():
    return lesson(6, f"""
  <div class="state">
    <span class="big">{icon("check")}</span>
    <h1>Ya dijiste tres frases sobre ti</h1>
    <p>Eso es una clase completa. Quedan dos frases más de este tema: cuándo ves las carreras y con quién.</p>
    <h2>¿Otra?</h2>
    <p class="fine">Si paras aquí, las dos quedan guardadas para otro día.</p>
  </div>""", ("", f'<a class="btn primary block" data-must-see href="20-lesson-end.html">Terminar por hoy</a><a class="btn secondary block" href="13-lesson-repeat.html">Dos frases más · unos 4 minutos</a>'), sub="listo", cls="center")


def phrase_li(pid):
    en, es, say = P[pid]
    return f'<li class="phrase"><button type="button" class="play sm" aria-label="Escuchar: {en}">{icon("play")}</button><div><p class="en" lang="en">{en}</p><p class="gloss">{es}</p><p class="say-sm">{say}</p></div></li>'


def lesson_end():
    times = [("En la mañana", False), ("Al almuerzo", False), ("En la tarde", False), ("En la noche", True)]
    return lesson(7, f"""
  <div class="stack"><p class="kind">{icon("check")}Jueves 3 de diciembre · clase 1</p><h1>Ya puedes decir</h1></div>
  <div class="lesson-cols">
    <div>
      <section class="sheet" aria-label="Tus frases de hoy"><ul>{phrase_li("p1")}{phrase_li("p2")}{phrase_li("p3")}</ul></section>
      <section class="sheet tinted tonight"><p class="eyebrow" style="color:var(--green)">Hoy, a alguien de tu casa</p><p>Dile una de tus frases. Es el primer momento de tu diario.</p><p class="en" lang="en">{P["p2"][0]}</p></section>
    </div>
    <div>
      <section class="sheet featured" aria-labelledby="caza"><p class="eyebrow">Esta semana, escucha</p>
        <h2 id="caza" class="vh">Tres palabras para poner oído</h2>
        <ul class="hunt"><li><b lang="en">race</b><small>reis</small><span>carrera</span></li><li><b lang="en">team</b><small>tiim</small><span>equipo</span></li><li><b lang="en">driver</b><small>DRAI-ver</small><span>piloto</span></li></ul>
        <p>Van a aparecer en canciones, videos y carreras. Mañana te pregunto si escuchaste alguna.</p></section>
      <fieldset class="sheet field"><legend>¿Mañana en qué momento?</legend>
        <div class="chips" role="radiogroup">{"".join(chip(l, on) for l, on in times)}</div>
        <p class="hint">Es solo para que lo tengas pensado. No mando avisos si no los pides.</p></fieldset>
      <section class="sheet" aria-labelledby="profe"><h2 id="profe" style="font-size:var(--t-h3)">Si quieres seguir hablando</h2>
        <p>Una clase hablada con tu profe, en tu propio ChatGPT. Unos cinco minutos, en español, con estas mismas frases.</p>
        <a class="btn secondary block" href="22-handoff.html">{icon("chat")}Clase hablada con mi profe</a>
        <button type="button" class="btn secondary block">{icon("mic")}Grabar mis tres frases</button>
        <p class="fine">La grabación queda solo en este celular, para que te escuches más adelante.</p></section>
    </div>
  </div>""", ("", f'<a class="btn primary block" data-must-see href="06-home-next.html">Listo por hoy</a>'), cls="wide")


def lesson_recall():
    en, es, say = P["p2"]
    return lesson(0, f"""
  <div class="lesson-cols">
    <div class="stack"><p class="kind">{icon("replay")}Recuerda · 2 de 3</p><h1 style="font-size:var(--t-h2)">¿Cómo lo dices en inglés?</h1>
      <div class="sheet"><p class="label-sm">Tu frase, en español</p><p class="cue">{es}</p></div>
      <p>Dila en voz alta. Después mira si era así.</p></div>
    <div class="stack">
      <div class="reveal"><p class="label-sm">Era así</p><div class="phrase" style="border:0;padding:0"><button type="button" class="play sm" aria-label="Escuchar la frase">{icon("play")}</button><p class="en" lang="en">{en}</p></div><p class="say-sm">{say}</p></div>
      <p class="fine">Nadie lleva la cuenta. Las que no salgan vuelven en la próxima clase.</p></div>
  </div>""", ("say-dock", f'<button type="button" class="btn secondary grow" data-must-see>Todavía no</button><button type="button" class="btn secondary grow" data-must-see>{icon("check")}Me acordé</button>'),
                  title="Clase 2 · Lo que hago", cls="wide")


# ------------------------------------------------------------------ the spoken class and its note

def handoff():
    return lesson(0, f"""
  <div class="stack"><p class="kind">{icon("chat")}Si quieres · unos 5 minutos</p><h1>Clase hablada con tu profe</h1>
    <p>Tu propio ChatGPT hace de profesor. Te habla en español, corto y con calma; en inglés solo dice tus tres frases.</p></div>
  <div class="lesson-cols">
    <section class="sheet" aria-label="Pasos"><ol class="steps-say">
      <li><p><b>Toca el botón de abajo.</b> Copio tu clase y abro ChatGPT.</p></li>
      <li><p><b>Envía el mensaje</b> que aparece escrito. Si no aparece, mantén el dedo en el recuadro y elige «Pegar».</p></li>
      <li><p><b>Toca el botón de voz y di:</b> <span class="sayit">hola profe</span></p></li>
      <li><p><b>Para terminar, di:</b> <span class="sayit">quiero terminar</span></p></li>
      <li><p><b>Copia la nota</b> que te da y pégala aquí. ¿No la ves escrita? Escribe en ChatGPT: <span class="sayit">dame mi nota</span></p></li>
    </ol></section>
    <div class="stack"><section class="sheet note"><p><b>La primera vez, hazla con alguien al lado</b> si te acomoda.</p><p class="fine" style="color:var(--ink)">Tu clase de hoy ya está completa sin esto. Es un extra.</p></section>
      <a class="btn secondary block" href="23-tutor-note.html">{icon("paste")}Ya la hice: pegar mi nota</a></div>
  </div>""", ("col", f'<a class="btn primary block" data-must-see href="23-tutor-note.html">{icon("external")}Copiar mi clase y abrir ChatGPT</a>'),
                  title="Clase 1", exit_label="Volver", cls="wide")


NOTE = """NOTA DE CLASE
Frases bien: 1, 2
Frases por repasar: 3
No alcanzamos: ninguna
Comentario: Dijiste muy claro tu equipo favorito.
FIN DE NOTA"""


def tutor_note(failed=False):
    if failed:
        result = f"""<section class="sheet note" role="status" aria-labelledby="leido"><p class="status">{icon("info")}No encontré la nota en ese texto</p>
        <h2 id="leido" style="font-size:var(--t-h3)">Busca el mensaje que empieza con NOTA DE CLASE</h2>
        <p>Tu clase cuenta igual como hecha. Lo que pegaste quedó guardado.</p>
        <p class="fine" style="color:var(--ink)">¿No ves la nota escrita? Escribe en ChatGPT: <span class="sayit">dame mi nota</span></p></section>"""
        text = "Listo, Camila. Toca el botón de voz y di: hola profe"
    else:
        result = f"""<section class="sheet tinted" role="status" aria-labelledby="leido"><p class="status ok">{icon("check")}Guardé tu nota</p>
        <h2 id="leido">Tu profe te entendió 2 de 3 frases</h2>
        <p>«Dijiste muy claro tu equipo favorito.»</p>
        <p><b>Para repasar:</b> frase 3. Con ella parte tu próxima clase.</p>
        <p class="fine" style="color:var(--ink)">Queda en tu diario, en la clase de hoy, con la marca «con profe». Es un dato de esta clase, no una nota tuya.</p></section>"""
        text = NOTE
    return app("06-home-next", f"""
  <header class="stack"><a class="back" href="06-home-next.html">{icon("arrow-left")}Volver</a><p class="eyebrow">Después de la clase hablada</p><h1>La nota de tu profe</h1>
    <p>Cuando dijiste «quiero terminar», tu profe te dio una nota. Cópiala allá y pégala aquí.</p></header>
  <div class="cols even">
    <section class="sheet" aria-labelledby="pegar"><h2 id="pegar" class="vh">Pegar la nota</h2>
      <button type="button" class="btn secondary block">{icon("paste")}Pegar lo que copié</button>
      <label class="vh" for="nota">Nota de tu profe</label>
      <textarea class="input" id="nota" rows="7" style="min-height:10.5rem">{text}</textarea>
      <button type="button" class="btn primary block">Guardar la nota</button></section>
    <div class="main-col">{result}
      <section class="sheet" aria-labelledby="sin"><h2 id="sin" style="font-size:var(--t-h3)">¿No tienes la nota?</h2><p>Cuéntame tú, en dos toques.</p>
        <fieldset class="field"><legend style="font-size:var(--t-body);font-family:var(--font-ui)">¿Cómo te fue?</legend><div class="chips" role="radiogroup">{chip("Bien")}{chip("Más o menos")}{chip("Me costó")}</div></fieldset>
        <fieldset class="field"><legend style="font-size:var(--t-body);font-family:var(--font-ui)">¿Cuál te costó?</legend><div class="chips" role="radiogroup">{chip("Frase 1")}{chip("Frase 2")}{chip("Frase 3")}{chip("Ninguna")}</div></fieldset></section>
    </div>
  </div>""")


# ------------------------------------------------------------------ diary, moments, progress, phrases

MOMENTS = [
    ("Le dije una frase mía a alguien", "people", "Puede pasar hoy mismo."),
    ("Reconocí una palabra mía en una canción o un video", "music", "Suele pasar en los primeros días."),
    ("Entendí un letrero o un botón sin traducir", "sign", "Suele pasar en las primeras semanas."),
    ("Entendí la pregunta sin mirar el español", "chat", "Suele pasar en las primeras clases."),
    ("Entendí una frase entera de mi tema", "screen", ""),
    ("Crucé unas frases en inglés con alguien", "people", ""),
    ("Entendí algo sin querer", "sparkle", ""),
    ("Me reí de un chiste sin intentarlo", "smile", ""),
]


def rung(i, lived=None):
    title, ic, hint = MOMENTS[i]
    if lived:
        day, mon, quote = lived
        q = f"<small><q>{quote}</q></small>" if quote else ""
        return f'<li class="rung lived"><span class="ring" aria-hidden="true">{day}<small>{mon}</small></span><span><b>{title}</b>{q}</span></li>'
    h = f"<small>{hint}</small>" if hint else ""
    last = " last" if i == 6 else ""
    return f'<li class="rung{last}"><span class="ring" aria-hidden="true"></span><span><b>{title}</b>{h}</span><a class="btn secondary" href="27-moment-saved.html">Me pasó</a></li>'


def moments():
    rows = [rung(0, ("3", "dic", "A mi hermano: My favorite team is Ferrari.")), rung(1, ("4", "dic", "Escuché <i lang='en'>team</i> en un video de la carrera."))] + [rung(i) for i in range(2, 8)]
    return app("24-log", f"""
  <header class="stack"><a class="back" href="24-log.html">{icon("arrow-left")}Mi diario</a><h1>Momentos</h1>
    <p>Son ocho, de los primeros a los que llegan con el tiempo. Tienen nombre para que los reconozcas cuando te pasen. Nadie los revisa: son tuyos.</p></header>
  <ol class="ladder cols">{"".join(rows)}</ol>""")


def moment_capture():
    def opt(i):
        title, ic, _ = MOMENTS[i]
        return f'<a class="choice" href="27-moment-saved.html">{icon(ic)}<span>{title}</span></a>'
    return lesson(0, f"""
  <div class="stack"><p class="kind">{icon("star")}Me pasó</p><h1>¿Qué te pasó?</h1><p>Con un toque queda guardado con la fecha de hoy.</p></div>
  <div class="next-moments row">{opt(2)}{opt(3)}<a class="choice" href="25-moments.html">{icon("plus")}<span>Otra cosa</span></a></div>
  <p class="fine">{icon("shield", "sm")}Nadie lo revisa ni lo pone en duda.</p>""", None, title="Anotar un momento", exit_label="Cerrar", cls="center")


def moment_saved():
    stamp = A.STAMP.replace(">1</text>", ">4</text>").replace("1 de diciembre de 2026", "4 de diciembre de 2026").replace("SIN TRADUCIR", "SIN TRADUCIR")
    return app("24-log", f"""
  <div class="calm">
    {stamp}
    <div class="stack"><p class="eyebrow">Guardado · viernes 4 de diciembre</p><h1>Entendí un letrero o un botón sin traducir</h1></div>
    <section class="sheet" style="width:100%;text-align:left" aria-labelledby="donde"><h2 id="donde" style="font-size:var(--t-h3)">¿Quieres contar dónde fue?</h2>
      <p>Es opcional. Lo dices en español y queda escrito con tus palabras.</p>
      <div class="btn-row"><button type="button" class="btn secondary">{icon("mic")}Contarlo</button><a class="btn quiet" href="24-log.html">Ahora no</a></div></section>
    <section class="sheet" style="width:100%;text-align:left" aria-labelledby="rec"><p class="eyebrow">Un recuerdo de este momento</p>
      <div class="keepsake">{avatar(DOG, ["bg-mint", "head-idea", "neck-bowtie"], label="Tu animal con una ampolleta encendida")}<div class="stack"><h2 id="rec" style="font-size:var(--t-h3)">Una ampolleta para tu animal</h2><button type="button" class="btn secondary">Ponérsela</button></div></div></section>
    <a class="btn primary only-wide" data-must-see href="24-log.html" style="min-width:16rem">Listo</a>
  </div>""", "narrow", dock=("24-log.html", "Listo"))


def log():
    return app("24-log", f"""
  <header class="page-head"><div><p class="date">Semana del 30 de noviembre</p><h1>Mi diario</h1></div></header>
  <div class="cols">
    <div class="main-col">
      <section class="sheet" aria-labelledby="mom"><div class="sheet-head"><h2 id="mom">Tus momentos</h2><a class="link" href="25-moments.html">Ver los ocho</a></div>
        <ol class="ladder">{rung(0, ("3", "dic", "A mi hermano: My favorite team is Ferrari."))}{rung(1, ("4", "dic", "Escuché <i lang='en'>team</i> en un video de la carrera."))}</ol>
        <a class="btn secondary block" href="26-moment-capture.html">{icon("star")}Me pasó algo</a></section>
      <section class="sheet" aria-labelledby="dias"><h2 id="dias" class="vh">Día por día</h2><ol class="log">
        <li class="entry"><div class="when"><b>4</b><span>Vie</span></div><div class="what">
          <p class="line">{icon("screen")}<span><b>Video de Fórmula 1 con subtítulos</b><small>{A.und(2)}</small></span></p>
          <p class="line moment">{icon("star")}<span><small>Momento</small><q>Escuché <i lang="en">team</i> en un video de la carrera.</q></span></p></div></li>
        <li class="entry"><div class="when"><b>3</b><span>Jue</span></div><div class="what">
          <p class="line">{icon("notebook")}<span><b>Clase 1: {TITLE}</b><small>Dijiste 3 frases en voz alta.</small></span></p>
          <p class="line">{icon("chat")}<span><b>Con profe</b><small>Tu profe te entendió 2 de 3 frases. «Dijiste muy claro tu equipo favorito.»</small></span></p>
          <p class="line moment">{icon("star")}<span><small>Momento</small><q>A mi hermano: <span lang="en">My favorite team is Ferrari.</span></q></span></p></div></li>
      </ol></section>
    </div>
    <aside class="margin"><section class="sheet" aria-labelledby="sem"><h2 id="sem">Esta semana</h2>{A.week(WK2B)}<p class="fine">Los días con inglés. Los días en blanco no se castigan.</p>
      <a class="btn primary block" href="06-home-next.html">{icon("plus")}Anotar algo de hoy</a></section></aside>
  </div>""")


def progress():
    return app("28-progress", f"""
  <header class="stack"><p class="eyebrow">Tu segundo día</p><h1>Mi avance</h1><p>Aquí no hay notas ni niveles. Hay lo que viviste y lo que ya es tuyo.</p></header>
  <div class="cols">
    <div class="main-col">
      <div class="tiles">
        <a class="tile wide lead" href="25-moments.html" style="text-decoration:none"><span class="num">2</span><span class="what">momentos vividos</span><span class="fine">El último: reconociste <i lang="en">team</i> en un video.</span></a>
        <a class="tile" href="29-phrases.html" style="text-decoration:none"><span class="num">3</span><span class="what">frases tuyas</span><span class="fine">Las dijiste en voz alta. Toca para escucharlas.</span></a>
        <div class="tile"><span class="what">Frases que recuerdas después de una semana</span><span class="fine">Se empieza a contar el 10 de diciembre, cuando tu primera frase cumpla siete días.</span></div>
        <div class="tile wide"><span class="what">Días con inglés esta semana</span>{A.week(WK2B)}</div>
      </div>
      <section class="sheet" aria-labelledby="voz"><h2 id="voz">Tu voz</h2><p>La mejor medida es tu propio oído. Después de la clase 6 grabas las mismas tres frases y te comparas.</p>
        <ul><li class="phrase"><button type="button" class="play sm" aria-label="Escuchar tu grabación de la clase 1">{icon("play")}</button><div><p><b>Clase 1 · jueves 3 de diciembre</b></p><p class="fine">Tres frases. Guardada solo en este celular; no se sube ni se califica.</p></div></li></ul>
        <button type="button" class="btn secondary">Guardar una copia</button></section>
    </div>
    <aside class="margin">
      <section class="sheet" aria-labelledby="priv"><h2 id="priv">Tu avance es privado</h2>
        <button type="button" class="switch" role="switch" aria-checked="false"><span>Compartir mi avance</span><span class="state">No</span><span class="knob"></span></button>
        <p class="fine">Hoy nadie más lo ve. Si lo activas, quien te invitó ve tus momentos y tus conteos, nunca tus grabaciones.</p></section>
      <section class="sheet note" aria-labelledby="no"><h2 id="no">Lo que no vas a ver aquí</h2>
        <ul class="notlist"><li>{icon("x")}<span>Notas de pronunciación.</span></li><li>{icon("x")}<span>Niveles, puntos o rachas.</span></li><li>{icon("x")}<span>Comparaciones con otras personas.</span></li></ul></section>
    </aside>
  </div>""")


def phrases():
    return app("28-progress", f"""
  <header class="stack"><a class="back" href="28-progress.html">{icon("arrow-left")}Mi avance</a><h1>Mis frases</h1><p>Todo lo que ya dijiste sobre ti. Escucharlas cuenta como tu inglés de hoy.</p></header>
  <div class="cols">
    <div class="main-col">
      <button type="button" class="listen-main">{icon("play", "lg")}<span><b>Escuchar las tres</b><small>Un minuto. Queda anotado en tu diario.</small></span></button>
      <section class="sheet" aria-labelledby="f1"><div class="sheet-head"><h2 id="f1">{TITLE}</h2><span class="fine">Clase 1</span></div><ul>{phrase_li("p1")}{phrase_li("p2")}{phrase_li("p3")}</ul></section>
    </div>
    <aside class="margin"><section class="sheet" aria-labelledby="pend"><h2 id="pend">Te esperan dos más</h2><p>De la clase 1 quedaron dos frases: cuándo ves las carreras y con quién.</p><a class="btn secondary block" href="13-lesson-repeat.html">Verlas ahora · 4 minutos</a></section></aside>
  </div>""")


# ------------------------------------------------------------------ animal and "Yo"

def kept(name, items, why, on=False):
    worn = f'<span class="rule">{icon("check", "sm")}Puesto</span>' if on else ""
    w = f"<small>{why}</small>" if why else ""
    return f'<li><button type="button" class="item" aria-pressed="{str(on).lower()}">{avatar(DOG, items)}<b>{name}</b>{w}{worn}</button></li>'


def avatar_view():
    return app("31-profile", f"""
  <a class="back" href="31-profile.html">{icon("arrow-left")}Yo</a>
  <div class="cols even">
    <div class="main-col">
      <div class="exlibris big">{avatar(*DAY2, label=DOG_LABEL)}<p class="cap">Este cuaderno es de <b>Camila</b></p></div>
      <p class="fine">Lo que tiene tu animal son recuerdos de lo que ya hiciste y viviste. No se compran ni se ganan por apuro.</p>
      <a class="linkrow" href="04-animal.html"><span>Cambiar de animal</span>{icon("chevron")}</a>
    </div>
    <div class="main-col">
      <section class="stack" aria-labelledby="recs"><h2 id="recs">Recuerdos</h2><ul class="kept">
        {kept("Jockey de carreras", ["head-racing-cap"], "De tu clase 1 de Fórmula 1", True)}
        {kept("Humita", ["neck-bowtie"], "De tu clase 1", True)}
        {kept("Fondo menta", ["bg-mint"], "De tu clase 1", True)}
        {kept("Audífonos", ["head-headphones"], "De tu primera clase con tu profe")}
        {kept("Micrófono", ["held-microphone"], "De tu primera clase con tu profe")}
        {kept("Disco de vinilo", ["held-vinyl"], "Del día que reconociste una palabra tuya")}
      </ul></section>
      <section class="stack" aria-labelledby="ini"><h2 id="ini">Desde el comienzo</h2><ul class="kept">
        {kept("Gorro de lana", ["head-beanie"], "")}{kept("Lentes redondos", ["face-round"], "")}{kept("Bufanda", ["neck-scarf"], "")}{kept("Taza de café", ["held-mug"], "")}
      </ul></section>
    </div>
  </div>""")


def profile(av=DAY2, slug="31-profile"):
    def seg(name, opts, note=""):
        n = f'<p class="hint">{note}</p>' if note else ""
        return f'<div class="setting"><p class="label">{name}</p><div class="seg" role="radiogroup" aria-label="{name}">{"".join(chip(l, on) for l, on in opts)}</div>{n}</div>'

    def sw(name, on):
        return f'<div class="setting"><button type="button" class="switch" role="switch" aria-checked="{str(on).lower()}"><span>{name}</span><span class="state">{"Sí" if on else "No"}</span><span class="knob"></span></button></div>'
    if av:
        small = avatar(*av, label=DOG_LABEL).replace('class="av "', 'class="av" style="width:3.5rem"')
        top = f'<a class="linkrow" href="30-avatar.html"><span style="display:flex;align-items:center;gap:.75rem">{small}Mi animal y sus recuerdos</span>{icon("chevron")}</a>'
    else:
        top = f'<a class="linkrow" href="04-animal.html"><span style="display:flex;align-items:center;gap:.75rem"><span class="noav">{icon("plus")}</span>Elegir un animal para mi cuaderno</span>{icon("chevron")}</a>'
    f = A.fact
    return app(slug, f"""
  <header class="stack"><h1>Yo</h1><p>Lo que sé de ti, cómo ves y escuchas las clases, y quién ve tu avance.</p></header>
  {top}
  <div class="cols even">
    <div class="main-col">
      <section class="sheet" aria-labelledby="se"><h2 id="se">Lo que sé de ti</h2><p class="fine">Con esto se arman tus frases. Es todo lo que guardo; puedes corregir o borrar cada línea.</p><ul class="facts">
        {f("Te llamas Camila.")}{f("Has empezado inglés varias veces.")}{f("Tu tema: Fórmula 1.")}{f("Tu equipo favorito es Ferrari.")}{f("Tu piloto favorito es Leclerc.")}{f("Ves las carreras los domingos.")}{f("Las ves con tu familia.")}
        {f("Nota de tu profe, clase 1: te entendió 2 de 3 frases.", "3 de diciembre")}
      </ul></section>
      <section class="sheet" aria-labelledby="priv"><h2 id="priv">Tu avance es privado</h2>{sw("Compartir mi avance", False)}<p class="fine">Hoy nadie más lo ve.</p></section>
    </div>
    <div class="main-col">
      <section class="sheet" aria-labelledby="aj"><h2 id="aj">Cómo son tus clases</h2>
        {seg("Frases por clase", [("Tres", True), ("Cinco", False)])}
        {seg("Velocidad del audio", [("Normal", True), ("Lenta", False)])}
        {seg("Letra", [("Normal", True), ("Grande", False), ("Muy grande", False)])}
        {seg("Español junto a cada frase", [("Siempre", True), ("Solo si lo toco", False)], "«Solo si lo toco» se puede elegir después de la clase 6.")}
        {seg("Para decir las frases", [("Con micrófono", True), ("Lo digo y toco «Lo dije»", False)])}
        {sw("Intentarlo yo primero, antes de ver la frase", True)}{sw("Primera clase con profe acompañada", False)}{sw("Más contraste", False)}{sw("Menos movimiento", False)}
      </section>
      <section class="sheet note" aria-labelledby="cuenta"><h2 id="cuenta">Tu cuaderno vive solo en este celular</h2><p>Estás como invitada. Si cambias de celular o borras el navegador, se pierde.</p>
        <button type="button" class="btn secondary block">Guardarlo con mi cuenta de Google</button><button type="button" class="btn quiet">Borrar todo y empezar de nuevo</button></section>
    </div>
  </div>""", av=av)


# ------------------------------------------------------------------ states

def state_loading():
    return app("06-home-next", f"""
  <header class="page-head"><div><p class="date">Viernes 4 de diciembre</p><h1>Hola, Camila</h1></div></header>
  <section class="sheet featured" aria-busy="true" aria-label="Abriendo tu cuaderno"><p class="status">{icon("clock")}Abriendo tu cuaderno…</p><div class="skel"><i class="t"></i><i></i><i class="s"></i><i class="b"></i></div></section>
  <section class="sheet" aria-hidden="true"><div class="skel"><i class="t"></i><i></i><i></i></div></section>""")


def state_error():
    return lesson(0, f"""<div class="state" role="alert"><span class="big">{icon("info")}</span><h1>No pude abrir tu clase</h1>
    <p>No es algo que hayas hecho tú. Lo que dijiste hoy quedó guardado en este celular.</p>
    <a class="btn secondary" href="29-phrases.html">Ir a Mis frases</a></div>""",
                  ("", f'<a class="btn primary block" data-must-see href="10-lesson-intro.html">{icon("replay")}Intentar de nuevo</a>'), title="Clase 2", cls="center")


def state_offline():
    return app("06-home-next", f"""
  {head("Viernes 4 de diciembre", "Hola, Camila", DAY2)}
  <section class="sheet featured" aria-labelledby="hoy"><p class="eyebrow">Sin conexión · 1 minuto</p><h2 id="hoy">Escucha tus tres frases</h2>
    <p>Están guardadas en este celular y cuentan como tu inglés de hoy.</p>
    <a class="btn primary block only-wide" data-must-see href="29-phrases.html">Abrir Mis frases {icon("arrow-right")}</a></section>
  <section class="sheet" aria-labelledby="c2"><p class="eyebrow">Clase 2</p><h2 id="c2">Lo que hago</h2><p>La clase nueva necesita conexión. Va a estar aquí cuando vuelva.</p>
    <button type="button" class="btn secondary block">{icon("replay")}Revisar la conexión</button></section>""",
               before=f'<p class="notice" role="status">{icon("info")}<span>Estás sin conexión. Lo que anotes hoy se guarda en este celular.</span></p>',
               dock=("29-phrases.html", f'Abrir Mis frases {icon("arrow-right")}'))


def state_mic_ask():
    return lesson(3, f"""<div class="state"><span class="big">{icon("mic")}</span><h1>Tu celular te va a preguntar por el micrófono</h1>
    <p>Va a aparecer un aviso del navegador. Toca <b>«Permitir»</b> para que pueda escucharte.</p>
    <p class="fine">Tu voz solo se usa para mostrarte lo que escuché. No se guarda si tú no lo pides.</p>
    </div>""",
                  ("", f'<button type="button" class="btn primary block" data-must-see>{icon("mic")}Probar el micrófono</button><a class="btn secondary block" href="45-state-no-recognition.html">Seguir sin micrófono</a>'), sub="frase 1 de 3", cls="center")


def state_mic_denied():
    return lesson(3, f"""<div class="state"><span class="big">{icon("info")}</span><h1>El micrófono quedó bloqueado</h1>
    <p>No importa. La clase sigue igual: dices cada frase en voz alta y tocas <b>«Lo dije en voz alta»</b>.</p>
    <section class="sheet" style="text-align:left;width:100%"><h2 style="font-size:var(--t-h3)">Si quieres activarlo después</h2>
      <p>Toca el candado que está junto a la dirección de esta página, busca «Micrófono» y elige «Permitir». Pídele ayuda a alguien si no lo encuentras.</p></section></div>""",
                  ("", f'<a class="btn primary block" data-must-see href="45-state-no-recognition.html">Seguir sin micrófono {icon("arrow-right")}</a>'), sub="frase 1 de 3", cls="center")


def state_no_recognition():
    note = f'<p class="sheet note status">{icon("info")}<span>Este navegador no puede escucharte. Di la frase en voz alta y sigue: la clase es la misma. Si abriste este enlace desde una aplicación de mensajes, ábrelo en el navegador de tu celular.</span></p>'
    return lesson(3, repeat_body(note=note), dock_self("15-lesson-notice.html"), sub="frase 2 de 3", cls="wide")


def state_self_report():
    note = f'<div class="heard miss" role="status"><p class="status">{icon("info")}El micrófono no captó bien. Sigamos.</p><p class="fine">No es tu voz. Desde ahora basta con que lo digas en voz alta.</p></div>'
    return lesson(3, repeat_body(extra=note), dock_self("15-lesson-notice.html"), sub="frase 2 de 3", cls="wide")


def state_no_avatar():
    return home_next(av=None)


def state_long():
    global P
    keep = dict(P)
    P = dict(P)
    P["p2"] = ("My favorite driver is Juan Manuel Fangio Déramo.", "Mi piloto favorito es Juan Manuel Fangio Déramo.", "mai FEI-vrit DRAI-ver is Juan Manuel Fangio Déramo")
    body = repeat_body(note='<p class="fine">Prueba de textos largos: un nombre escrito por la persona, de cuatro palabras.</p>')
    P = keep
    return lesson(3, body, dock_say("Ahora dilo tú, María de los Ángeles"), sub="frase 3 de 3", cls="wide")


def state_long_home():
    page = home_next(name="María de los Ángeles")
    return (page.replace("Lo que hago", "Lo que hago cuando hay carrera y lo que no alcanzo a ver")
            .replace("Este cuaderno es de <b>Camila</b>", "Este cuaderno es de <b>María de los Ángeles Fernández-Valdivieso</b>"))


VIEWS_R = [
    ("01-landing", "Portada", landing), ("03-about-you", "Cuéntame de ti", about_you), ("04-animal", "Elegir un animal", animal),
    ("02-calibration", "Tres ajustes", calibration), ("05-home-first", "Hoy: el primer día", home_first), ("10-lesson-intro", "Clase: tu clase de hoy", lesson_intro),
    ("11-lesson-slots", "Clase: cuéntame de ti", lesson_slots), ("12-lesson-slot-name", "Clase: el único nombre que se escribe", lesson_slot_name),
    ("13-lesson-repeat", "Clase: escucha y repite", lesson_repeat), ("14-lesson-repeat-heard", "Clase: después de decirla", lesson_repeat_heard),
    ("15-lesson-notice", "Clase: fíjate", lesson_notice), ("16-lesson-practice-gap", "Clase: completa", practice_gap), ("17-lesson-practice-order", "Clase: ordena", practice_order),
    ("18-lesson-talk", "Clase: conversa", lesson_talk), ("19-lesson-more", "Clase: ¿otra?", lesson_more), ("20-lesson-end", "Clase: ya puedes decir", lesson_end),
    ("22-handoff", "Clase hablada con tu profe", handoff), ("23-tutor-note", "La nota de tu profe", tutor_note),
    ("06-home-next", "Hoy: el día siguiente", home_next), ("21-lesson-recall", "Clase 2: recuerda", lesson_recall),
    ("26-moment-capture", "Me pasó: un toque", moment_capture), ("27-moment-saved", "Momento guardado", moment_saved), ("25-moments", "Los ocho momentos", moments),
    ("24-log", "Mi diario", log), ("28-progress", "Mi avance", progress), ("29-phrases", "Mis frases", phrases), ("30-avatar", "Mi animal y sus recuerdos", avatar_view), ("31-profile", "Yo", profile),
    ("07-home-return", "Hoy: volver después de semanas", home_return),
    ("40-state-loading", "Estado: cargando", state_loading), ("41-state-error", "Estado: error", state_error), ("42-state-offline", "Estado: sin conexión", state_offline),
    ("43-state-mic-ask", "Estado: permiso del micrófono", state_mic_ask), ("44-state-mic-denied", "Estado: micrófono bloqueado", state_mic_denied),
    ("45-state-no-recognition", "Estado: navegador que no escucha", state_no_recognition), ("46-state-self-report", "Estado: el micrófono falló dos veces", state_self_report),
    ("47-state-no-avatar", "Estado: sin animal elegido", state_no_avatar), ("48-state-long-strings", "Estado: textos largos en la clase", state_long),
    ("49-state-long-home", "Estado: textos largos en Hoy", state_long_home), ("50-state-paste-failed", "Estado: la nota no se pudo leer", lambda: tutor_note(failed=True)),
]


def build():
    import json
    from common import ROOT
    for slug, title, fn in VIEWS_R:
        write(D, slug, title, fn(), "dir-a dir-r")
    (ROOT / D / "views.json").write_text(json.dumps([[slug, title] for slug, title, _ in VIEWS_R], ensure_ascii=False, indent=1), encoding="utf-8")

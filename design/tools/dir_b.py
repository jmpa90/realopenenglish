"""Direction B · Conversa: the product as one conversation thread."""
from common import icon, avatar, write, VIEWS, NAME, NAME_FIRST, NAME_SECOND, DOMAIN

D = "b"
LUNA = ("cat-calico", ["bg-mint", "neck-bowtie", "head-chef"])
LUNA_NEW = ("cat-calico", ["bg-kitchen", "head-cap", "neck-bowtie"])
LUNA_LABEL = "Luna, gata calicó con gorro de chef y humita"
ME = avatar(*LUNA, label="Tú")


def wm(href="01-landing.html"):
    """Type-only wordmark: the first word sits in a speech bubble."""
    return f'<a class="wm" href="{href}" aria-label="{NAME}"><b>{NAME_FIRST}</b><span>{NAME_SECOND.lower()}</span></a>'


def side(current):
    rows = [
        ("04-home", icon("chat"), "Hoy", "Clase 3: tu plato favorito"),
        ("09-log", icon("notebook"), "Diario", "4 de 7 días con inglés"),
        ("11-progress", icon("chart"), "Avance", "2 momentos vividos"),
        ("12-avatar", avatar(*LUNA), "Luna", "Llega algo con la clase de hoy"),
        ("13-profile", icon("user"), "Lo que sé de ti", "10 cosas que me contaste"),
    ]
    out = [f'<aside class="side" aria-label="Secciones">{wm()}']
    for slug, ic, title, sub in rows:
        cur = ' aria-current="page"' if slug == current else ""
        ico = ic if "av" in ic[:20] else f'<span class="ico">{ic}</span>'
        out.append(f'<a class="conv" href="{slug}.html"{cur}>{ico}<span><b>{title}</b><span>{sub}</span></span></a>')
    out.append("</aside>")
    return "".join(out)


def tabs(current):
    t = [("04-home", "chat", "Hoy"), ("09-log", "notebook", "Diario"), ("12-avatar", "user", "Yo")]
    group = {"04-home": "04-home", "09-log": "09-log", "11-progress": "09-log", "12-avatar": "12-avatar", "13-profile": "12-avatar"}[current]
    return '<nav class="tabs" aria-label="Secciones">' + "".join(
        f'<a class="tab" href="{s}.html"{" aria-current=page" if s == group else ""}>{icon(i)}<span>{l}</span></a>' for s, i, l in t) + "</nav>"


def bar(title, sub="", left=None, right=True):
    l = left if left is not None else wm().replace('class="wm"', 'class="wm short"')
    r = f'<a href="12-avatar.html" aria-label="Tú y Luna">{avatar(*LUNA)}</a>' if right else ""
    s = f"<span>{sub}</span>" if sub else ""
    return f'<header class="bar">{l}<div class="title"><b>{title}</b>{s}</div>{r}</header>'


def app(current, title, sub, thread, composer="", context="", pinned="", top=""):
    comp = f'<div class="composer"><div class="composer-in">{composer}</div></div>' if composer else ""
    ctx = f'<aside class="context">{context}</aside>' if context else ""
    return f"""<div class="shell {"has-context" if context else ""}">
{side(current)}
<div class="chat">
{bar(title, sub)}{pinned}
<main id="contenido" class="thread">{top}{thread}</main>
<div class="foot">{comp}{tabs(current)}</div>
</div>
{ctx}
</div>"""


def lesson(step, total, thread, composer, title="Clase 3"):
    segs = "".join(f'<i class="{"done" if i < step else "now" if i == step else ""}"></i>' for i in range(1, total + 1))
    left = f'<a class="close" href="04-home.html" aria-label="Salir de la clase">{icon("x")}</a>'
    return f"""<div class="shell focus">
<div class="chat">
<header class="bar">{left}<div class="title"><b>{title} · Paso {step} de {total}</b><div class="segs" aria-hidden="true">{segs}</div></div></header>
<main id="contenido" class="thread">{thread}</main>
<div class="foot"><div class="composer"><div class="composer-in">{composer}</div></div></div>
</div></div>"""


def site(html, cls="", wide=False):
    return f'<div class="msg site {"wide" if wide else ""}"><div class="bubble {cls}">{html}</div></div>'


def me(html, cls=""):
    return f'<div class="msg me">{ME}<div class="bubble {cls}">{html}</div></div>'


def wave(n=26, played=0, seed=3):
    hs = []
    x = seed
    for i in range(n):
        x = (x * 37 + 11) % 97
        hs.append(25 + (x % 70))
    return '<span class="wave" aria-hidden="true">' + "".join(f'<i class="{"p" if i < played else ""}" style="height:{h}%"></i>' for i, h in enumerate(hs)) + "</span>"


def voice(label, dur="0:02", played=0, extra="", seed=3, slow=None):
    sl = ""
    if slow is not None:
        sl = f'<button type="button" class="pill" aria-pressed="{str(slow).lower()}">{icon("check", "tick sm")}Más lento</button>'
    return f"""<div class="voice"><button type="button" class="play" aria-label="Escuchar: {label}">{icon("play")}</button>{wave(played=played, seed=seed)}
<div class="meta"><span>{dur}</span>{sl}</div></div>{extra}"""


def pill(label, on=False, ic=None, role="radio"):
    attr = f'role="radio" aria-checked="{str(on).lower()}"' if role == "radio" else f'aria-pressed="{str(on).lower()}"'
    return f'<button type="button" class="pill" {attr}>{icon(ic, "sm") if ic else ""}<span>{label}</span>{icon("check", "tick sm")}</button>'


def reply(label, ic=None):
    return f'<button type="button" class="reply">{icon(ic) if ic else ""}<span>{label}</span></button>'


def und(level):
    words = ["nada", "algo", "mucho"]
    bars = "".join(f'<i class="{"f" if i < level else ""}"></i>' for i in range(3))
    return f'<span class="und"><span class="lvl" aria-hidden="true">{bars}</span>Entendí: {words[level - 1]}</span>'


def weekrow(days):
    names = {"Lu": "lunes", "Ma": "martes", "Mi": "miércoles", "Ju": "jueves", "Vi": "viernes", "Sá": "sábado", "Do": "domingo"}
    out = ['<ol class="weekrow">']
    for lab, st in days:
        mark, txt = "", "sin inglés anotado"
        if "on" in st: mark, txt = icon("check"), "con inglés"
        if "star" in st: mark, txt = icon("star"), "con un momento vivido"
        out.append(f'<li class="{st}"><span aria-hidden="true">{lab}</span><i>{mark}</i><span class="vh">{names[lab]}: {txt}</span></li>')
    return "".join(out) + "</ol>"


WK_BEFORE = [("Lu", "on"), ("Ma", "on star"), ("Mi", "on star"), ("Ju", "today"), ("Vi", ""), ("Sá", ""), ("Do", "")]
WK_AFTER = [("Lu", "on"), ("Ma", "on star"), ("Mi", "on star"), ("Ju", "on today"), ("Vi", ""), ("Sá", ""), ("Do", "")]


def mo(text, lived=None, quote=None, ic="star"):
    if lived:
        return f'<li class="mo lived"><span class="dot">{icon("check")}</span><span><b>{text}</b><small>{lived}. <q>{quote}</q></small></span></li>'
    return f'<li class="mo"><span class="dot">{icon(ic)}</span><span><b>{text}</b></span><a class="btn secondary sm" href="10-milestone.html">Me pasó</a></li>'


def moments_list():
    return f"""<ul>
{mo("Entendí algo sin traducirlo", "1 de diciembre", "Vi <i lang='en'>chicken soup</i> en una receta…")}
{mo("Entendí una palabra en una canción", "2 de diciembre", "Escuché <i lang='en'>kitchen</i> y supe qué era.")}
{mo("Entendí una frase de una serie sin subtítulos", ic="screen")}
{mo("Me reí con un chiste en inglés", ic="smile")}
{mo("Hablé con alguien en inglés", ic="people")}
{mo("Entendí inglés sin darme cuenta", ic="sparkle")}
</ul>"""


def week_context(days, text):
    return f"""<section><h2>Esta semana</h2>{weekrow(days)}<p>{text}</p><p class="fine">Los días en blanco no se castigan.</p></section>
<section><h2>Momentos por reconocer</h2><p class="fine">Tienen nombre para que los reconozcas cuando pasen.</p>{moments_list()}</section>"""


def landing():
    return f"""<header class="bar">{wm()}<div class="title"></div><a class="close" href="04-home.html">Entrar</a></header>
<main id="contenido">
<section class="land-hero"><div>
  <h1>Un día vas a entender algo en inglés <em>sin haberlo intentado.</em></h1>
  <p class="lead">Aquí conversamos para llegar a ese día: cinco minutos sobre tu vida, en voz alta, y un poco de inglés cada día.</p>
  <div class="cta-row">
    <a class="btn primary" href="02-calibration.html">Empezar ahora {icon("arrow-right")}</a>
    <a class="btn secondary" href="02-calibration.html">Continuar con Google</a>
  </div>
  <p class="fine">Gratis. Sin tarjeta, sin contrato y sin anuncios. Puedes empezar sin cuenta.</p>
</div></section>
<section class="land-thread" aria-label="Así es una clase">
<div class="thread">
  <span class="daysep">Así es una clase</span>
  {site("<p>Hola. ¿Cómo te llamas y qué te gusta hacer?</p>")}
  {me("<p>Soy Carolina y me gusta cocinar.</p>")}
  {site("<p>Entonces tu primera frase es esta. Escúchala:</p>" + voice("I love cooking", "0:02", 0) + '<p class="en" lang="en">I love cooking.</p><p class="gloss">Me encanta cocinar.</p>')}
  {me(voice("Tu voz", "0:02", 26, '<p class="heardline">Escuché: <b lang="en">I love cooking.</b></p>', seed=7))}
  {site('<p class="status">' + icon("check") + "Se entendió. Ya dijiste algo sobre ti en inglés.</p>")}
  <span class="daysep">Y después</span>
  {site("<p><b>Sigues con tu ChatGPT.</b> Si quieres, continúas la conversación hablando con tu propio ChatGPT. Yo le paso de qué hablamos.</p>")}
  {site("<p><b>Anotas lo que vives.</b> El día que entiendas una palabra en una canción o un letrero sin traducir, lo guardas aquí con tus palabras.</p>")}
  {site("<p><b>Y te digo la verdad:</b> esta página y ChatGPT ayudan, pero no alcanzan solos. Lo que más cambia es escuchar un poco de inglés cada día. Cinco minutos cuentan.</p>")}
  <p class="fine" style="text-align:center;margin-top:1rem">{DOMAIN} · Gratis, hecho en Chile para quienes hablan español.</p>
</div></section>
</main>
<div class="foot"><div class="composer"><div class="composer-in"><a class="btn primary block" href="02-calibration.html">Empezar ahora {icon("arrow-right")}</a></div></div></div>"""


def calibration():
    return f"""<div class="shell focus"><div class="chat">
{bar("Antes de empezar", "Ajuste 3 de 3", right=False)}
<main id="contenido" class="thread">
  {site("<p>Hola. Antes de empezar probemos tres cosas en tu celular. Primero el sonido:</p>" + voice("Frase de prueba", "0:03", 26, '<p class="en" lang="en">Hello! Nice to meet you.</p>'))}
  {me("<p>Se escucha bien.</p>")}
  {site('<p>¿Lees bien esta letra?</p><p class="en" lang="en">I love cooking.</p>')}
  {me("<p>Así está bien.</p>")}
  {site("<p>Lo último: el micrófono. Todavía en español. Toca el botón rojo y di tu nombre.</p>")}
  {me(voice("Tu voz", "0:01", 26, '<p class="heardline">Escuché: <b>Carolina</b></p>', seed=5))}
  {site('<p class="status">' + icon("check") + 'Te escuché bien, Carolina.</p><p class="fine">' + icon("shield", "sm") + "Para reconocer tu voz, tu navegador puede enviar el audio a su propio servicio. Aquí no se guarda ninguna grabación sin que tú lo pidas.</p>")}
</main>
<div class="foot"><div class="composer"><div class="composer-in">
  <div class="row"><button type="button" class="mic" aria-label="Probar otra vez el micrófono">{icon("mic")}</button><a class="btn primary" href="03-about-you.html">Seguir {icon("arrow-right")}</a></div>
  <button type="button" class="btn quiet">Prefiero no usar el micrófono</button>
</div></div></div>
</div></div>"""


def about_you():
    chips = [("Cocinar", True), ("Series y películas", True), ("Mi mascota", True), ("Fútbol", False), ("Música", False), ("Mi familia", False),
             ("Mi trabajo", False), ("Autos y carreras", False), ("Mis nietos", False), ("Jardín y plantas", False), ("Viajes", False)]
    return f"""<div class="shell focus"><div class="chat">
{bar("Cuéntame de ti", "Pregunta 3 de 4", right=False)}
<main id="contenido" class="thread">
  {site("<p>Tus clases se arman con lo que me cuentes. No es un examen y puedes cambiarlo cuando quieras.</p><p>¿Cómo te llamas?</p>")}
  {me("<p>Carolina</p>")}
  {site("<p>Mucho gusto, Carolina. ¿Para qué quieres inglés?</p>")}
  {me("<p>Para entender series y videos, y para viajar.</p>")}
  {site("<p><b>Elige tres cosas de tu vida.</b> De eso van a hablar tus primeras clases.</p>")}
</main>
<div class="foot"><div class="composer"><div class="composer-in">
  <p class="ask">Llevas 3 de 3. Toca para cambiar.</p>
  <div class="pills">{"".join(pill(l, on, None, "pressed") for l, on in chips)}<button type="button" class="pill">{icon("mic", "sm")}Otra cosa: dímela</button></div>
  <a class="btn primary block" href="04-home.html">Listo {icon("arrow-right")}</a>
</div></div></div>
</div></div>"""


def home():
    kinds = [("music", "Canción"), ("screen", "Video o serie"), ("headphones", "Podcast o radio"), ("game", "Juego"), ("people", "Conversación")]
    pinned = f"""<div class="pinned dup-in-context" aria-label="Esta semana: 3 de 7 días con inglés"><span class="dots" aria-hidden="true">
<i class="on">{icon("check")}</i><i class="star">{icon("star")}</i><i class="star">{icon("star")}</i><i></i><i></i><i></i><i></i></span><span>3 de 7 días con inglés</span></div>"""
    thread = f"""
  <span class="daysep">Ayer, miércoles 2</span>
  {me('<p class="label ink">' + icon("star", "sm") + 'Momento vivido</p><p>Escuché <i lang="en">kitchen</i> en la canción y supe qué era.</p>', "card sun")}
  {site("<p>Ese momento ya es tuyo. Lo guardé arriba en tu diario.</p>")}
  <span class="daysep">Hoy, jueves 3 de diciembre</span>
  {site("<p>Hola, Carolina. Ayer dijiste esto:</p>" + voice("I cook on Sundays", "0:02", 0) + '<p class="en" lang="en" style="font-size:1.25rem">I cook on Sundays.</p>')}
  {site('<p class="label">' + icon("clock", "sm") + 'Clase 3 · 5 minutos</p><h2>Tu plato favorito</h2><p>Hoy seguimos desde ahí: tres frases nuevas sobre la cazuela.</p><div class="unlock mini">' + avatar(*LUNA_NEW, label="Luna con jockey") + '<p class="fine">Con esta clase llegan el jockey y el fondo de cocina para Luna.</p></div>', "card lesson", True)}
  {site("<p>¿Tuviste inglés hoy fuera de la clase? Toca lo que fue y lo anoto.</p>" + '<div class="pills" role="radiogroup" aria-label="Qué fue">' + "".join(pill(l, False, i) for i, l in kinds) + "</div>", wide=False)}"""
    comp = f'<a class="btn primary block" href="05-lesson-listen.html">Empezar la clase de hoy {icon("arrow-right")}</a><a class="btn quiet" href="10-milestone.html">{icon("star")}Me pasó algo en inglés</a>'
    return app("04-home", "Hoy", "jueves 3 de diciembre", thread, comp, week_context(WK_BEFORE, "Llevas <b>3 días con inglés</b>. Hoy sería el cuarto."), pinned)


def lesson_listen():
    thread = f"""
  {site("<p>Escucha la frase las veces que quieras. Después dime qué significa.</p>")}
  {site(voice("Frase 1 de 3", "0:02", 26, slow=False), wide=False)}
  {me("<p>La cazuela es una sopa.</p>")}
  {site('<p class="status">' + icon("check") + 'Eso es. Lo entendiste al oído.</p><p class="en" lang="en">Cazuela is a soup.</p><p class="gloss">La cazuela es una sopa.</p>', "card good")}"""
    comp = f'<div class="row end"><button type="button" class="btn secondary">{icon("replay")}Otra vez</button><a class="btn primary" href="06-lesson-speak.html">Seguir {icon("arrow-right")}</a></div>'
    return lesson(2, 6, thread, comp)


def lesson_speak():
    thread = f"""
  {site('<p>Ahora dilo tú, en voz alta:</p><p class="en" lang="en">It is from Chile.</p><p class="gloss">Es de Chile.</p>' + '<div class="row" style="display:flex;align-items:center;gap:.75rem"><button type="button" class="play sm" aria-label="Escuchar cómo suena">' + icon("play") + "</button><span>Escuchar cómo suena</span></div>")}
  {site('<p class="pattern">En inglés siempre se dice quién: <s lang="en">Is from Chile</s> → <b lang="en">It is from Chile.</b></p>')}
  {me(voice("Tu voz", "0:02", 26, '<p class="heardline">Escuché: <b lang="en">It is from Chile.</b></p>', seed=9))}
  {site('<p class="status">' + icon("check") + "Se entendió.</p>", "card good")}"""
    comp = f"""<div class="row"><button type="button" class="mic" aria-label="Decirlo otra vez">{icon("mic")}</button><a class="btn primary" href="07-lesson-end.html">Seguir {icon("arrow-right")}</a></div>
<button type="button" class="btn quiet">Prefiero no usar el micrófono: lo dije en voz alta</button>"""
    return lesson(3, 6, thread, comp)


def pl(en, es):
    return f'<li><button type="button" class="play sm" aria-label="Escuchar: {en}">{icon("play")}</button><div><p class="en" lang="en">{en}</p><p class="gloss">{es}</p></div></li>'


def lesson_end():
    times = [("En la mañana", False), ("Al almuerzo", False), ("En la tarde", False), ("En la noche", True)]
    thread = f"""
  {site('<p class="label green">' + icon("check", "sm") + 'Clase 3 terminada</p><h1 style="font-size:var(--t-h2)">Hoy dijiste tres cosas sobre tu plato favorito</h1><ul class="plist">' + pl("Cazuela is a soup.", "La cazuela es una sopa.") + pl("It is from Chile.", "Es de Chile.") + pl("It is my favourite dish.", "Es mi plato favorito.") + "</ul>", "card", True)}
  {site('<p class="label">' + icon("gift", "sm") + 'Llegó algo para Luna</p><div class="unlock">' + avatar(*LUNA_NEW, label="Luna con jockey en la cocina") + '<div class="stack"><h2 style="font-size:var(--t-h3)">Jockey y fondo de cocina</h2><button type="button" class="btn secondary sm">Ponérselos</button></div></div>')}
  {site('<p>Para esta noche, díselo a alguien de tu casa:</p><p class="en" lang="en">Cazuela is my favourite dish.</p>')}
  {site("<p>¿Mañana a qué hora seguimos? Es solo para que lo tengas pensado; no mando avisos si no los pides.</p>" + '<div class="pills" role="radiogroup" aria-label="Mañana a qué hora">' + "".join(pill(l, on) for l, on in times) + "</div>")}
  {site('<p class="label">' + icon("chat", "sm") + 'Si quieres seguir · 5 minutos</p><h2 style="font-size:var(--t-h3)">Conversa esto con tu ChatGPT</h2><p>Hace de tutor: te habla lento, solo con tus frases, y te espera.</p><ol class="steps3"><li><span><b>Toca el botón azul.</b> Copio tu clase y abro ChatGPT.</span></li><li><span><b>Pega y habla.</b> En ChatGPT mantén el dedo en el recuadro, elige «Pegar» y toca su micrófono.</span></li><li><span><b>Trae la nota.</b> Al final te da una nota corta. Cópiala y vuelve aquí.</span></li></ol>', "card lesson", True)}"""
    comp = f"""<a class="btn primary block" href="08-tutor-note.html">{icon("external")}Copiar mi clase y abrir ChatGPT</a>
<a class="btn quiet" href="04-home.html">Listo por hoy</a>"""
    return f"""<div class="shell focus"><div class="chat">
<header class="bar"><a class="close" href="04-home.html" aria-label="Cerrar">{icon("x")}</a><div class="title"><b>Clase 3 terminada</b><span>jueves 3 de diciembre</span></div></header>
<main id="contenido" class="thread">{thread}</main>
<div class="foot"><div class="composer"><div class="composer-in">{comp}</div></div></div>
</div></div>"""


NOTE = """NOTA PARA TU INGLÉS · 3 de diciembre
Hablamos 5 minutos sobre tu plato favorito.
Dijiste bien: «Cazuela is a soup.» «It is from Chile.»
Para repasar: «I am 27.» (no «I have 27 years»).
Frase nueva tuya: «My mum makes the best cazuela.»"""


def tutor_note():
    thread = f"""
  <span class="daysep">Hoy, jueves 3 de diciembre</span>
  {site("<p>¿Cómo te fue con tu ChatGPT? Si te dio una nota, pégala aquí abajo y la uso en tu próxima clase.</p>")}
  {me('<p class="label ink">' + icon("paste", "sm") + 'Nota de mi ChatGPT</p><p class="notetext">' + NOTE + "</p>")}
  {site('<p class="status">' + icon("check") + 'Guardada en tu diario. Esto anoté:</p><ul class="checks"><li>' + icon("check") + '<span><b>Dijiste bien</b> dos frases de hoy.<small lang="en">Cazuela is a soup. · It is from Chile.</small></span></li><li>' + icon("replay") + '<span><b>Para repasar</b> en la próxima clase.<small><span lang="en">I am 27.</span> En inglés la edad va con «ser».</small></span></li><li>' + icon("plus") + '<span><b>Una frase nueva tuya.</b><small lang="en">My mum makes the best cazuela.</small></span></li></ul><a class="link" href="13-profile.html">Ver o corregir lo que anoté</a>', "card good", True)}
  {site('<p class="label">' + icon("gift", "sm") + 'Por tu primera nota</p><div class="unlock">' + avatar("cat-calico", ["bg-mint", "head-headphones", "neck-bowtie", "held-microphone"], label="Luna con audífonos y micrófono") + '<div class="stack"><h2 style="font-size:var(--t-h3)">Audífonos y micrófono para Luna</h2><button type="button" class="btn secondary sm">Ponérselos</button></div></div>')}"""
    comp = f"""<label class="ask" for="nota">Pega aquí otra nota de tu ChatGPT</label>
<div class="field"><input class="input" id="nota" placeholder="Pega aquí"><button type="button" class="btn primary">{icon("paste")}Pegar</button></div>"""
    return app("04-home", "Hoy", "La nota de tu tutor", thread, comp, week_context(WK_AFTER, "<b>4 de 7 días con inglés.</b>"))


def diary_seg(cur):
    a = ' aria-current="page"'
    return (f'<nav class="seg" aria-label="Diario y avance"><a href="09-log.html"{a if cur == "log" else ""}>{icon("check", "tick sm")}Día por día</a>'
            f'<a href="11-progress.html"{a if cur == "progress" else ""}>{icon("check", "tick sm")}Mi avance</a></nav>')


def entry(ic, title, small):
    return f'<li>{icon(ic)}<span><b>{title}</b><small>{small}</small></span></li>'


def log():
    thread = f"""
  <section class="rowcard dup-in-context" aria-labelledby="mom"><h2 id="mom" style="font-size:var(--t-h3)">Momentos por reconocer</h2><p class="fine">Tienen nombre para que los reconozcas cuando pasen. Llevas 2.</p>{moments_list()}</section>
  <span class="daysep">Hoy, jueves 3 de diciembre</span>
  {site('<ul class="checks">' + entry("notebook", "Clase 3: tu plato favorito", "Dijiste 3 frases nuevas en voz alta.") + entry("chat", "5 minutos con tu ChatGPT", "Trajiste la nota del tutor.") + "</ul>", "card", True)}
  <span class="daysep">Miércoles 2</span>
  {site('<ul class="checks">' + entry("music", "Una canción, tres veces, con la letra", und(2)) + "</ul>", "card", True)}
  {me('<p class="label ink">' + icon("star", "sm") + 'Momento vivido</p><p>Escuché <i lang="en">kitchen</i> en la canción y supe qué era.</p>', "card sun")}
  <span class="daysep">Martes 1</span>
  {me('<p class="label ink">' + icon("star", "sm") + 'Momento vivido</p><p>Vi <i lang="en">chicken soup</i> en una receta y lo entendí sin traducir.</p>', "card sun")}
  <span class="daysep">Lunes 30 de noviembre</span>
  {site('<ul class="checks">' + entry("notebook", "Clase 2: lo que te gusta", 'Le dijiste a tu mamá: <span lang="en">I love cooking.</span>') + entry("screen", "Video de cocina con subtítulos en español", und(1)) + "</ul>", "card", True)}
  <span class="daysep">Domingo 29 · día en blanco, no pasa nada</span>
  <span class="daysep">Sábado 28</span>
  {site('<ul class="checks">' + entry("notebook", "Clase 1: quién eres", 'Tu primera frase: <span lang="en">I\'m Carolina.</span>') + "</ul>", "card", True)}"""
    comp = f'<a class="btn primary block" href="04-home.html">{icon("plus")}Anotar algo de hoy</a>'
    return app("09-log", "Diario", "4 de 7 días con inglés esta semana", thread, comp, week_context(WK_AFTER, "<b>4 de 7 días con inglés.</b> Dos momentos vividos."), top=diary_seg("log"))


def milestone():
    thread = f"""
  <span class="daysep">Martes 1 de diciembre</span>
  <div class="msg wide"><div class="bubble card sun moment">
    <span class="burst">{icon("star")}</span>
    <p class="label ink">{icon("pin", "sm")}Momento vivido · fijado arriba en tu diario</p>
    <h1>Entendiste algo sin traducirlo</h1>
    <blockquote>«Vi <i lang="en">chicken soup</i> en una receta y lo entendí sin traducir.»</blockquote>
    <p class="meta"><span>{icon("calendar", "sm")}Martes 1 de diciembre</span><span>{icon("book", "sm")}En una receta</span><span>{icon("notebook", "sm")}Tu día 4</span></p>
  </div></div>
  {site("<p>Esto vale más que cualquier número. Lo guardé con tus palabras.</p>")}
  {site('<p class="label">' + icon("gift", "sm") + 'Un recuerdo de este momento</p><div class="unlock">' + avatar("cat-calico", ["bg-mint", "head-idea", "neck-bowtie"], label="Luna con una ampolleta encendida") + '<div class="stack"><h2 style="font-size:var(--t-h3)">La ampolleta, para Luna</h2><p class="fine">No es un premio por estudiar. Es un recuerdo de lo que te pasó.</p><button type="button" class="btn secondary sm">Ponérsela</button></div></div>')}
  {site("<p>El próximo que podrías reconocer: <b>entender una frase de una serie sin subtítulos.</b> Una serie de cocina que ya viste es un buen lugar para que pase.</p>")}"""
    comp = f'<div class="row wrap"><a class="btn primary" href="09-log.html">Volver a mi diario</a><button type="button" class="btn secondary">Contárselo a alguien</button></div>'
    return app("09-log", "Diario", "Un momento vivido", thread, comp)


def progress():
    thread = f"""
  {site("<p>Aquí no hay notas ni niveles. Hay lo que viviste, lo que hiciste y lo que ya es tuyo.</p>")}
  <div class="tiles">
    <a class="tile wide sun" href="09-log.html" style="text-decoration:none"><span class="num">2</span><span class="what">momentos vividos</span><span class="fine">El último: escuchaste <i lang="en">kitchen</i> en una canción y supiste qué era.</span></a>
    <div class="tile"><span class="num">8</span><span class="what">frases que ya son tuyas</span><span class="fine">Las dijiste en voz alta y las recordaste días después.</span></div>
    <div class="tile"><span class="num">9 <small>de 12</small></span><span class="what">frases entendidas al oído</span><div class="meter" role="img" aria-label="9 de 12"><i style="width:75%"></i></div><span class="fine">Prueba del día 1. La próxima es en la clase 6.</span></div>
    <div class="tile wide dup-in-context"><span class="what">Días con inglés esta semana: 4 de 7</span>{weekrow(WK_AFTER)}<span class="fine">Es lo que hiciste, no una nota. Los días en blanco no restan.</span></div>
  </div>
  {site("<p><b>Tu voz, antes y ahora.</b> La mejor medida es tu propio oído. Esta eres tú el día 1:</p>")}
  {me('<p class="label ink">Día 1 · sábado 28 de noviembre</p>' + voice("Tu grabación del día 1", "0:23", 0, seed=4) + '<p class="heardline">Guardada solo en este celular.</p>')}
  {site('<p>La próxima grabación es en la <b>clase 6</b>. Faltan 3 clases. Ahí vas a poder compararte.</p><button type="button" class="btn secondary sm">Guardar una copia de mi grabación</button>')}
  {site('<p><b>Lo que no vas a ver aquí:</b></p><ul class="checks"><li>' + icon("x") + "<span>Una nota de pronunciación de 0 a 100.</span></li><li>" + icon("x") + "<span>Un nivel o un porcentaje de mejora.</span></li><li>" + icon("x") + "<span>Comparaciones con otras personas.</span></li></ul><p>Todavía no se pueden medir con honestidad, así que no los invento.</p>")}"""
    return app("11-progress", "Avance", "Día 6", thread, "", week_context(WK_AFTER, "<b>4 de 7 días con inglés.</b>"), top=diary_seg("progress"))


def yo_seg(cur):
    a = ' aria-current="page"'
    return (f'<nav class="seg" aria-label="Yo"><a href="12-avatar.html"{a if cur == "avatar" else ""}>{icon("check", "tick sm")}Luna</a>'
            f'<a href="13-profile.html"{a if cur == "profile" else ""}>{icon("check", "tick sm")}Lo que sé de ti</a></nav>')


def item(name, items, state="", rule=""):
    av = avatar("cat-calico", items)
    if state == "on":
        return f'<li><button type="button" class="item" aria-pressed="true">{av}<b>{name}</b><span class="rule">{icon("check", "sm")}Puesto</span></button></li>'
    if state == "locked":
        return f'<li><div class="item locked">{av}<b>{name}</b><span class="rule">{icon("lock", "sm")}{rule}</span></div></li>'
    if state == "next":
        return f'<li><div class="item next">{av}<b>{name}</b><span class="rule" style="color:var(--ink);font-weight:600">{icon("gift", "sm")}{rule}</span></div></li>'
    if state == "keep":
        return f'<li><button type="button" class="item keep" aria-pressed="false">{av}<b>{name}</b><span class="rule" style="color:var(--ink)">{icon("star", "sm")}{rule}</span></button></li>'
    return f'<li><button type="button" class="item" aria-pressed="false">{av}<b>{name}</b><span class="rule">Tuyo</span></button></li>'


def avatar_view():
    slots = [("Cabeza", True), ("Animal", False), ("Fondo", False), ("Lentes", False), ("Cuello", False), ("En la mano", False)]
    thread = f"""
  <div class="profile-head">{avatar(*LUNA, label=LUNA_LABEL)}<h1>Carolina y Luna</h1></div>
  {site("<p>Las cosas de Luna llegan con lo que haces y con lo que vives: clases, días con inglés, notas de tu tutor y momentos. No se compran.</p><p><b>Con la clase de hoy</b> llegan el jockey y el fondo de cocina.</p>")}
  <div class="slots" role="radiogroup" aria-label="Qué cambiar">{"".join(pill(l, on) for l, on in slots)}</div>
  <ul class="items">
    {item("Gorro de chef", ["head-chef"], "on")}
    {item("Gorro de lana", ["head-beanie"])}
    {item("Flor", ["head-flower"])}
    {item("Ampolleta", ["head-idea"], "keep", "Recuerdo del 1 de diciembre")}
    {item("Jockey", ["head-cap"], "next", "Con la clase de hoy")}
    {item("Audífonos", ["head-headphones"], "locked", "Primera nota de tu tutor")}
    {item("Birrete", ["head-graduation"], "locked", "Repaso de la clase 5")}
    {item("Gorro de cumpleaños", ["head-party"], "locked", "7 días con inglés")}
  </ul>
  <button type="button" class="btn secondary block">Quitarle todo de la cabeza</button>"""
    return app("12-avatar", "Yo", "Carolina y Luna", thread, top=yo_seg("avatar"))


def fact(text, src=""):
    s = f'<p class="fine">{src}</p>' if src else ""
    return (f'<div class="fact"><button type="button" class="iconbtn" aria-label="Corregir: {text}">{icon("edit")}</button>'
            f'<button type="button" class="iconbtn" aria-label="Borrar: {text}">{icon("trash")}</button><div class="bubble"><p>{text}</p>{s}</div></div>')


def switch(label, on):
    return f'<div class="setting"><button type="button" class="switch" role="switch" aria-checked="{str(on).lower()}"><span>{label}</span><span class="state">{"Sí" if on else "No"}</span><span class="knob"></span></button></div>'


def profile():
    def seg(name, opts):
        return f'<div class="setting"><p class="name">{name}</p><div class="pills" role="radiogroup" aria-label="{name}">{"".join(pill(l, on) for l, on in opts)}</div></div>'
    thread = f"""
  {site("<p>Esto es todo lo que me contaste y lo que guardo. Con esto armo tus clases. Puedes corregir o borrar cada cosa.</p>")}
  <p class="group-label">Tú y tu gente</p>
  {fact("Me llamo Carolina.")}{fact("Vivo en Valparaíso.")}{fact("Trabajo en una farmacia.")}{fact("Mi mamá se llama Rosa.")}{fact("Mi gata se llama Luna.")}
  <p class="group-label">Lo que te gusta</p>
  {fact("Me gusta cocinar. Mi plato favorito es la cazuela.")}{fact("Veo series de cocina.")}{fact("Quiero inglés para entender series y para viajar.")}
  <p class="group-label">De la nota de tu tutor</p>
  {fact("Para repasar: «I am 27», no «I have 27 years».", "Nota del 3 de diciembre")}{fact("Frase nueva: «My mum makes the best cazuela.»", "Nota del 3 de diciembre")}
  <section class="rowcard" aria-labelledby="aj"><h2 id="aj" style="font-size:var(--t-h3)">Cómo lo ves y lo escuchas</h2>
    {seg("Letra", [("Normal", True), ("Grande", False), ("Muy grande", False)])}
    {seg("Velocidad del audio", [("Normal", True), ("Lenta", False)])}
    {seg("Español debajo de cada frase", [("Siempre", True), ("Solo si lo toco", False)])}
    {switch("Más contraste", False)}{switch("Menos movimiento", False)}{switch("Usar el micrófono", True)}
  </section>
  <section class="rowcard" aria-labelledby="cta"><h2 id="cta" style="font-size:var(--t-h3)">Todo esto vive solo en este celular</h2>
    <p>Estás como invitada. Si cambias de celular o borras el navegador, se pierde.</p>
    <button type="button" class="btn secondary block">Guardarlo con mi cuenta de Google</button>
    <button type="button" class="btn quiet">Borrar todo y empezar de nuevo</button>
  </section>"""
    comp = f'<button type="button" class="btn primary block">{icon("mic")}Contarme algo más</button>'
    return app("13-profile", "Yo", "Lo que sé de ti", thread, comp, top=yo_seg("profile"))


def system():
    from contrast import PAIRS, ratio
    spec = PAIRS["B Conversa"]
    t = spec["tokens"]
    sw = "".join(f'<div class="sw"><i style="background:{v}"></i><div><b>{k}</b><br><code>{v}</code></div></div>' for k, v in t.items() if k != "white")
    rows = "".join(f"<tr><td>{fg} sobre {bg}</td><td>{ratio(t[fg], t[bg]):.2f}</td><td>{'decorativo' if not need else ('cumple AA' if ratio(t[fg], t[bg]) >= need else 'NO cumple')} {'' if not need else f'(pide {need})'}</td><td>{use}</td></tr>" for fg, bg, need, use in spec["pairs"])
    return f"""<header class="bar">{wm("../index.html")}<div class="title"><b>Dirección B · Conversa</b></div></header>
<main id="contenido" class="sys">
  <section><h1>Conversa</h1>
    <p style="font-size:var(--t-lead);max-width:60ch">El sitio es una conversación, como las que la persona ya tiene en su celular todos los días. El sitio escribe y habla; la persona responde con un solo botón grande, abajo, y su voz queda como nota de voz. No hay que aprender a usarlo. El avatar es la cara de la persona en la conversación.</p></section>
  <section><h2>Colores</h2><div class="swatches">{sw}</div>
    <div class="tablewrap"><table class="spec"><thead><tr><th>Par</th><th>Contraste</th><th>WCAG</th><th>Uso</th></tr></thead><tbody>{rows}</tbody></table></div></section>
  <section><h2>Letra</h2><p><b>Lexend</b> (SIL Open Font License 1.1), una sola familia para todo. Es ancha y abierta, pensada para leer con menos esfuerzo.</p>
    <div class="tablewrap"><table class="spec"><thead><tr><th>Uso</th><th>Tamaño</th><th>Muestra</th></tr></thead><tbody>
      <tr><td>Portada</td><td>32 a 52 px</td><td><span style="font-size:var(--t-display);font-weight:700;line-height:1.1">Ya entendí</span></td></tr>
      <tr><td>Título</td><td>28 px (32 desde 600 px)</td><td><span style="font-size:var(--t-h1);font-weight:700">Tu plato favorito</span></td></tr>
      <tr><td>Frase en inglés</td><td>24 px (28 desde 600 px)</td><td><span class="en" lang="en">It is from Chile.</span></td></tr>
      <tr><td>Texto de los mensajes</td><td>18 px</td><td>Hoy seguimos desde ahí.</td></tr>
      <tr><td>Mínimo</td><td>16 px</td><td><span class="fine">Guardada solo en este celular.</span></td></tr>
    </tbody></table></div></section>
  <section><h2>Espacios y esquinas</h2>
    <div class="scale-row">{"".join(f'<div><i style="width:{px}px"></i><span>{px}</span></div>' for px in (4, 8, 12, 16, 24, 32, 48, 64))}</div>
    <div class="radii"><i style="border-radius:8px">8 · campos</i><i style="border-radius:14px">14 · tarjetas</i><i style="border-radius:22px 22px 22px 6px">22 y 6 · mensaje</i><i style="border-radius:999px">píldora · botones</i></div>
    <p class="fine">Todo se mide en rem. Zona de toque mínima: 48 px; el botón principal mide 56 px y el micrófono 72 px.</p></section>
  <section><h2>Componentes</h2><div class="demo">
    <div><p class="cap">Botones</p><button class="btn primary">Empezar la clase de hoy {icon("arrow-right")}</button><button class="btn secondary">{icon("replay")}Otra vez</button><button class="btn quiet">Lo dije en voz alta</button></div>
    <div><p class="cap">Mensaje del sitio y respuesta</p>{site("<p>¿Cómo te llamas?</p>")}{me("<p>Carolina</p>")}</div>
    <div><p class="cap">Tarjeta de la clase</p>{site('<p class="label">' + icon("clock", "sm") + 'Clase 3 · 5 minutos</p><h3>Tu plato favorito</h3><p>Tres frases nuevas sobre la cazuela.</p>', "card lesson", True)}</div>
    <div><p class="cap">Paso de la clase</p><div class="bar" style="position:static;border-radius:14px"><span class="close">{icon("x")}</span><div class="title"><b>Clase 3 · Paso 2 de 6</b><div class="segs"><i class="done"></i><i class="now"></i><i></i><i></i><i></i><i></i></div></div></div></div>
    <div><p class="cap">Audio (nota de voz del sitio)</p>{site(voice("Frase 1 de 3", "0:02", 10, slow=True))}</div>
    <div><p class="cap">Hablar: en espera</p><div class="composer" style="border:2px solid var(--line);border-radius:14px"><div class="mic-wrap"><button class="mic" aria-label="Hablar">{icon("mic")}</button><span>Toca y dilo en voz alta</span></div></div></div>
    <div><p class="cap">Hablar: escuchando</p><div class="composer" style="border:2px solid var(--line);border-radius:14px"><div class="mic-wrap"><button class="mic live" aria-label="Terminar">{icon("wave")}</button><span>Te escucho… toca para terminar</span></div></div></div>
    <div><p class="cap">Hablar: se entendió</p>{me(voice("Tu voz", "0:02", 26, '<p class="heardline">Escuché: <b lang="en">It is from Chile.</b></p>', seed=9))}</div>
    <div><p class="cap">Hablar: el micrófono falló</p>{site("<p>No te escuché bien. Fue el micrófono, no tú. Sigamos.</p>")}<button class="reply">{icon("check")}<span>Lo dije en voz alta</span></button></div>
    <div><p class="cap">Respuestas rápidas</p><div class="replies">{reply("Cocino cazuela los domingos.")}{reply("La cazuela es una sopa.")}</div></div>
    <div><p class="cap">Avance de la semana</p><div class="rowcard">{weekrow(WK_BEFORE)}<p><b>3 de 7 días con inglés.</b></p></div></div>
    <div><p class="cap">Marco del avatar</p><div class="rowcard profile-head">{avatar(*LUNA, label=LUNA_LABEL)}<b>Carolina y Luna</b></div></div>
    <div><p class="cap">Entrada del diario</p>{site('<ul class="checks">' + entry("music", "Una canción, tres veces", und(2)) + "</ul>", "card", True)}</div>
    <div><p class="cap">Momento vivido</p>{me('<p class="label ink">' + icon("star", "sm") + 'Momento vivido</p><p>Escuché <i lang="en">kitchen</i> en la canción y supe qué era.</p>', "card sun")}</div>
    <div><p class="cap">Selección (nunca solo color)</p><div class="pills">{pill("Cocinar", True)}{pill("Fútbol")}</div>{yo_seg("avatar")}</div>
    <div><p class="cap">Navegación</p><div style="border:2px solid var(--line)">{tabs("04-home")}</div><p class="fine">Tres pestañas abajo en el celular. Desde 1024 px, lista de conversaciones a la izquierda.</p></div>
  </div></section>
  <section><h2>Cómo habla</h2><p>Como alguien que te escribe: frases cortas, de tú, una idea por mensaje. Cercano sin hacerse el simpático. El error siempre es del aparato.</p>
    <div class="voicelist">
      <div><small>Saludo</small>{site("<p>Hola, Carolina. Ayer dijiste «I cook on Sundays». Hoy seguimos desde ahí.</p>")}</div>
      <div><small>Acierto</small>{site("<p>Eso es. Lo entendiste al oído.</p>")}</div>
      <div><small>Falla del micrófono</small>{site("<p>No te escuché bien. Fue el micrófono, no tú. Sigamos.</p>")}</div>
      <div><small>Día en blanco</small>{site("<p>Ayer no anotaste nada. No pasa nada: hoy seguimos.</p>")}</div>
      <div><small>Momento vivido</small>{site("<p>Esto vale más que cualquier número. Lo guardé con tus palabras.</p>")}</div>
      <div><small>Honestidad</small>{site("<p>Te digo la verdad: esta página y ChatGPT ayudan, pero no alcanzan solos. Cinco minutos de inglés al día cuentan.</p>")}</div>
    </div></section>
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
        write(D, slug, titles[slug] + " · Conversa", fn(), "dir-b")

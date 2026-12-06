"""The stamps of «Mi bitácora» (docs/ux-bitacora.md, «Las estampillas»): writes img/stamps/*.svg and
content/stamps.json. Needs fontTools and uharfbuzz (requirements.txt beside this file):
    python3 tools/stamps/build.py          # writes the files, then lists each one's size and the total, gzipped
The pictures are in art.py, the paper in frame.py, the categories in categories.py."""
import gzip
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import art                                   # noqa: E402
from categories import CATS, ORDER, ROW_CAT, category_of  # noqa: E402
from frame import HOT, INK, SHAPES, SUN, SUN2, mask, place, stamp, view  # noqa: E402
from glyphs import ROOT, Font                # noqa: E402

# A topic's name set in type over its category's stamp (content/stamps.json "type"; the page does it, typeLayer in
# preview/bitacora/stamps.html): where the icon, the name and the caption go, in the stamp's units.
TYPE = {
    'icon': [22, 20, 66],                 # x, y, size of the category's icon on the panel (drawn in a 60 x 60 box)
    'name': {'x': 26, 'base': 160, 'width': 150, 'lines': 3, 'size': [15, 34], 'size3': 26, 'step': 1.0, 'spacing': .6},
    'rule': 'M27 171h76',                 # the coral line under the name, drawn in the file
    'caption': {'x': 100, 'base': 212, 'width': 164, 'size': [11, 23], 'spacing': 1.5, 'two': [203, 221], 'size2': 15},
}
OUT = ROOT / 'img' / 'stamps'
JSON = ROOT / 'content' / 'stamps.json'
F = Font()
ROSE, SUNSOFT, SKY, TGREEN, SOFT, NIGHT = art.ROSE, art.SUNSOFT, art.SKY, art.TGREEN, art.SOFT, art.NIGHT
WEEK_PAPER = '#fff3c4'
WEEK_FRAME = (f'<rect x="9" y="9" width="182" height="222" rx="5" fill="none" stroke="{SUN2}" stroke-width="2.5"/>'
              f'<rect x="12.5" y="12.5" width="175" height="215" rx="3.5" fill="none" stroke="{SUN2}" stroke-width="1.2"/>')

# id: (picture, tint, caption, what the picture shows, for VoiceOver). The captions are the page's own (TOPIC_EN in
# js/bitacora.js, the topic in English as its first class says it), but RACES for formula1: no trademark on a stamp.
TOPICS = {
    'soccer': ('soccer', SKY, 'SOCCER', 'una pelota de fútbol frente a un arco'),
    'formula1': ('races', SUNSOFT, 'RACES', 'un auto de carrera'),
    'fitness': ('sneaker', ROSE, 'EXERCISE', 'una zapatilla de correr'),
    'cooking': ('pot', SUNSOFT, 'COOKING', 'una olla humeante y una cuchara de palo'),
    'music': ('violin', SUNSOFT, 'MUSIC', 'un violín'),
    'movies-series': ('popcorn', SOFT, 'MOVIES', 'unas cabritas y una entrada'),
    'video-games': ('gamepad', SKY, 'VIDEO GAMES', 'un control de videojuegos'),
    'travel': ('plane', SKY, 'TRAVEL', 'un avión entre nubes'),
    'reading': ('book', SOFT, 'BOOKS', 'un libro abierto'),
    'pets': ('cat', ROSE, 'PETS', 'un gato'),
    'gardening': ('plant', TGREEN, 'PLANTS', 'una planta en su macetero y una regadera'),
    'cars': ('car', SUNSOFT, 'CARS', 'un auto'),
    'crafts': ('yarn', ROSE, 'CRAFTS', 'un ovillo de lana con palillos'),
    'family': ('family', SUNSOFT, 'FAMILY', 'una familia de tres y un corazón'),
    'daily-life': ('alarm', SKY, 'MY DAY', 'un despertador y una taza de café'),
    'data-science': ('laptop', SKY, 'DATA', 'un computador con un gráfico que sube'),
    'programming': ('code', SOFT, 'TECH', 'una ventana con código'),
    'office': ('clipboard', TGREEN, 'WORK', 'un portapapeles con una lista'),
    'sales': ('bag', ROSE, 'SALES', 'una bolsa de compras con su etiqueta de precio'),
    'health': ('stetho', SKY, 'HEALTH', 'un corazón y un estetoscopio'),
    'teaching': ('chalkboard', SUNSOFT, 'TEACHING', 'una pizarra con las letras ABC y una manzana'),
    'trades': ('hardhat', SKY, 'MY TRADE', 'un casco de obra, un martillo y una llave'),
    'driving': ('truck', SUNSOFT, 'DRIVING', 'un camión de reparto'),
    'hospitality': ('bell', ROSE, 'TOURISM', 'un timbre de recepción y la llave de una pieza'),
    'business': ('shop', SKY, 'BUSINESS', 'un almacén con su toldo'),
    'my-interest': ('bigstar', SUNSOFT, 'I LOVE IT', 'una estrella y un corazón'),
}
# The classes the page builds (js/logic.js BUILT_NAMES): «Tu repaso» is a class, its caption in English as every class's;
# «Tu minuto» (a milestone: its class takes the week's stamp in the ritual) and «De vuelta» keep Spanish ones.
BUILT = {
    'repaso': ('cards', SKY, 'REVIEW', 'unas tarjetas y una flecha que da la vuelta', 'class'),
    'minuto': ('stopwatch', SUNSOFT, 'TU MINUTO', 'un cronómetro', 'class'),
    'vuelta': ('door', ROSE, 'DE VUELTA', 'una puerta abierta con luz', 'special'),
}
TUTOR = ('talk', SOFT, 'MI PROFE', 'dos globos de conversación')
# The eight moments (js/logic.js MILESTONES), each with its keepsake's own picture (KEEPSAKES).
MOMENTS = {
    'said_it': ('hello', TGREEN, 'un letrero que dice Hi'),
    'caught_word': ('vinyl', SUNSOFT, 'un disco de vinilo'),
    'read_it': ('glasses', SKY, 'unos lentes frente a un letrero que dice Open'),
    'got_question': ('question_bulb', SOFT, 'un signo de pregunta y una ampolleta encendida'),
    'whole_sentence': ('clapper', ROSE, 'una claqueta de cine'),
    'real_exchange': ('mugs', TGREEN, 'dos tazas de café y dos globos de conversación'),
    'by_accident': ('night', NIGHT, 'una noche estrellada con luna'),
    'laughed': ('starglasses', ROSE, 'unos lentes de estrella y una risa: HA HA'),
}
# A week completed, after its name (L.UNIT_NAMES): one picture each.
WEEKS = [
    ('path_flag', SKY, 'un camino que llega a una bandera'),            # Yo en un minuto
    ('notebook', ROSE, 'un cuaderno abierto y un lápiz'),                # Mi semana
    ('tincans', SOFT, 'un teléfono de tarros unidos por un hilo'),       # Conversemos de verdad
    ('wallclock', TGREEN, 'un reloj de pared'),                          # Números y horas
    ('hats', SKY, 'tres gorros colgados: de cocinero, de obra y una jockey'),   # Mi gente hace cosas
    ('dayarc', SKY, 'el sol y la luna en los dos extremos del día'),     # Mi día
    ('phone', ROSE, 'un celular que suena'),                             # Ahora mismo
    ('coffee_coin', TGREEN, 'un café para llevar y una moneda'),         # Pedir y conseguir
    ('photos', SOFT, 'dos fotos instantáneas'),                          # Lo que pasó
    ('feel_think', SKY, 'un corazón y una nube de pensamiento'),         # Cómo me siento y qué pienso
    ('map_route', TGREEN, 'un mapa con una ruta hasta una cruz'),        # Planes
    ('summit', SKY, 'una montaña con una bandera en la cima'),           # Mi historia
]


class Ctx:
    def __init__(self, pid):
        self.pid, self.F = pid, F


def caption(shape, text):
    s = SHAPES[shape]
    size = F.fit(text, 23, s['cap_w'], 1.5)
    return F.path(text, size, s['w'] / 2, s['cap_y'], 1.5, 'middle')


def picture(pid, shape, tint, fn, text, paper='#fff', under=''):
    box = (-30, 0, 180, 120) if shape == 'special' else (0, 0, 120, 120)
    body = f'<g transform="{place(shape, box)}">{fn(Ctx(pid))}</g>'
    return stamp(pid, shape, tint, body, caption(shape, text), paper, under)


def type_base(pid, key):
    """A category's stamp: its icon and the coral line; the page sets the topic's name in type over it."""
    x, y, sz = TYPE['icon']
    icon = f'<g transform="translate({x} {y}) scale({sz / 60:.4f})">{getattr(art, "i_" + key)(Ctx(pid))}</g>'
    return stamp(pid, 'class', CATS[key]['tint'], icon + f'<path d="{TYPE["rule"]}" stroke="{HOT}" stroke-width="6.5" stroke-linecap="round"/>')


def edition(shape):
    """«Edición especial», laid over any stamp of its shape (the same box): warm paper, a ribbon across the upper
    corner, a dotted gold frame and two sparkles, as in the prototype (preview/bitacora/stamps.js). The warmth stays on
    the margins: laid over the caption it would grey the letters."""
    s, p = SHAPES[shape], 'ed' + shape[0]
    w, h = s['w'], s['h']
    x, y, pw, ph = s['panel']
    vb, vw, vh = view(shape)
    word = F.path('ESPECIAL', 10.5, 27, 30.6, 1.2, 'middle', rotate=(-45, 27, 27))
    small = (x + 10, y + ph + 6)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{vw}" height="{vh}"><defs>{mask(p, shape)}</defs>'
            f'<g mask="url(#{p}m)"><path d="M0 0h{w}v{h}H0zM{x} {y}v{h - 12 - y}h{pw}V{y}z" fill="{SUN}" fill-opacity=".14" fill-rule="evenodd"/>'
            f'<path d="M0 42L42 0h24L0 66z" fill="{HOT}"/><path d="{word}" fill="#fff"/></g>'
            f'<rect x="9" y="9" width="{w - 18}" height="{h - 18}" rx="5" fill="none" stroke="{SUN2}" stroke-width="2.6" stroke-dasharray=".5 5.5" stroke-linecap="round"/>'
            + art.sparkle(w - 18, 22, 9, SUN) + art.sparkle(small[0], small[1], 5.5, SUN) + '</svg>')


def entry(file, alt, shape, label=None, label_es=None, **extra):
    e = {'file': f'img/stamps/{file}.svg'}
    if label:
        e['label_en'] = label
    if label_es:
        e['label_es'] = label_es
    e['alt_es'] = f'Estampilla: {alt}'
    e['shape'] = shape
    e.update(extra)
    return e


def dump(o, ind=0):
    """JSON with one entry a line and every list on one line."""
    flat = json.dumps(o, ensure_ascii=False)
    scalars = isinstance(o, dict) and all(not isinstance(v, (dict, list)) for v in o.values())
    if not isinstance(o, dict) or (scalars and ((len(flat) < 150 and ind > 1) or all(isinstance(v, float) for v in o.values()))):
        return flat
    pad = ' ' * (ind + 1)
    return '{\n' + ',\n'.join(f'{pad}{json.dumps(k, ensure_ascii=False)}: {dump(v, ind + 1)}' for k, v in o.items()) + '\n' + ' ' * ind + '}'


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    files, data = {}, {
        'format': 1,
        'about': ("The stamps of «Mi bitácora» (docs/ux-bitacora.md, «Las estampillas»), made by tools/stamps/build.py. "
                  "Every stamp is one SVG file with no outside reference, so it can be an <img> (lazy, one file a stamp) or a picture on a "
                  "canvas. 'shape' says its box: 'class' is portrait (viewBox -6 -6 212 252), 'special' is wide (-6 -6 252 212). "
                  "'label_en' is the caption drawn on a class stamp: the topic in English as its first class says it (js/bitacora.js "
                  "TOPIC_EN), but RACES for formula1, since a stamp carries no trademark. The milestones (the tutor, the moments, the "
                  "weeks, «Tu minuto», «De vuelta») keep the prototype's Spanish captions ('label_es'). 'alt_es' is what VoiceOver "
                  "says: always «Estampilla: » and the picture, so the page can take the picture's words for its own label («…, con "
                  "un violín.»). 'edition' is laid over any stamp of "
                  "its shape, in the same box. A topic with no stamp of its own (generated, gen-*, or an interest row of 'my-interest') "
                  "takes its category's stamp: 'rows' maps every interest row, and 'categories' carries the keywords and emoji its "
                  "category is found by; the page sets the topic's name in type over it ('type')."),
        'topics': {}, 'built': {}, 'tutor': None, 'moments': {}, 'weeks': {}, 'edition': {}, 'categories': {}, 'order': ORDER,
        'rows': {}, 'type': {},
    }
    for tid, (fn, tint, cap, alt) in TOPICS.items():
        files[tid] = picture(tid, 'class', tint, getattr(art, fn), cap)
        data['topics'][tid] = entry(tid, alt, 'class', label=cap)
    for bid, (fn, tint, cap, alt, shape) in BUILT.items():
        files[bid] = picture(bid, shape, tint, getattr(art, fn), cap)
        data['built'][bid] = entry(bid, alt, shape, **({'label': cap} if bid == 'repaso' else {'label_es': cap}))
    fn, tint, cap, alt = TUTOR
    files['tutor'] = picture('tutor', 'special', tint, getattr(art, fn), cap)
    data['tutor'] = entry('tutor', alt, 'special', label_es=cap)
    for mid, (fn, tint, alt) in MOMENTS.items():
        files['ms-' + mid] = picture('ms-' + mid, 'special', tint, getattr(art, fn), 'ME PASÓ')
        data['moments'][mid] = entry('ms-' + mid, alt, 'special', label_es='ME PASÓ')
    for i, (fn, tint, alt) in enumerate(WEEKS, 1):
        files[f'week-{i}'] = picture(f'week-{i}', 'class', tint, getattr(art, fn), f'SEMANA {i}', WEEK_PAPER, WEEK_FRAME)
        data['weeks'][str(i)] = entry(f'week-{i}', alt, 'class', label_es=f'SEMANA {i}')
    for shape, name in (('class', 'edition'), ('special', 'edition-wide')):
        files[name] = edition(shape)
        data['edition'][shape] = f'img/stamps/{name}.svg'
    data['edition']['alt_es'] = ', edición especial'
    for key in ORDER:
        c = CATS[key]
        files['cat-' + key] = type_base('cat-' + key, key)
        data['categories'][key] = dict(entry('cat-' + key, c['icon_es'] + ' y las palabras «{name}»', 'class', label=c['label_en']),
                                       keywords=c['keywords'], emoji=c['emoji'].replace('️', '').split())
    rows = json.loads((ROOT / 'content' / 'interests.json').read_text(encoding='utf-8'))['rows']
    missing = [r['id'] for r in rows if r['id'] not in ROW_CAT]
    if missing:
        sys.exit('rows without a category: ' + ', '.join(missing))
    data['rows'] = {r['id']: ROW_CAT[r['id']] for r in rows}
    # The rows are listed by hand; the keyword rule a generated topic goes by should agree with most of them.
    odd = [f"{r['id']} ({category_of({'id': 'gen-' + r['id'], 'name_es': r['name_es'], 'keywords': r.get('keywords', []) + [r['thing']['en']]}, {})})"
           for r in rows if category_of({'id': 'gen-' + r['id'], 'name_es': r['name_es'], 'keywords': r.get('keywords', []) + [r['thing']['en']]}, {}) != ROW_CAT[r['id']]]
    chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZÁÉÍÓÚÑÜ0123456789 -'&.,!?¿¡:"
    data['type'] = dict(
        about=("A topic with its category's stamp: the page writes its name over the file, in an <svg> with the same viewBox, in the "
               "site's Bricolage Grotesque at weight 800, in capitals (typeLayer in preview/bitacora/stamps.html does it). The name: "
               "left-aligned at name.x, its last line's baseline at name.base, as large as fits name.width (name.size, at most "
               "name.size3 on three lines), at most name.lines lines; a word too long breaks after a vowel before a consonant. "
               "The caption: the topic's English name, centred at caption.x on caption.base, as large as fits caption.width; a "
               "name that would need less than 13 goes on two lines (caption.two, at most caption.size2). Widths are em advances "
               "('em', no kerning) times the size, plus spacing between letters."),
        viewBox=view('class')[0], fill=INK, font='Bricolage Grotesque', weight=800,
        name={k: v for k, v in TYPE['name'].items()}, caption={k: v for k, v in TYPE['caption'].items()},
        em=F.advances(chars))
    for f in OUT.glob('*.svg'):
        f.unlink()
    total = 0
    for name, svg in files.items():
        (OUT / f'{name}.svg').write_text(svg + '\n', encoding='utf-8')
        total += len(gzip.compress((svg + '\n').encode(), 9))
    JSON.write_text(dump(data) + '\n', encoding='utf-8')
    raw = sum(len(s) + 1 for s in files.values())
    print(f'{len(files)} files in img/stamps/: {raw / 1024:.1f} kB, {total / 1024:.1f} kB gzipped (each file on its own); '
          f'content/stamps.json {JSON.stat().st_size / 1024:.1f} kB, {len(gzip.compress(JSON.read_bytes(), 9)) / 1024:.1f} kB gzipped')
    print(f'rows the keyword rule would put elsewhere ({len(odd)} of {len(rows)}): ' + (', '.join(odd) or 'none'))


if __name__ == '__main__':
    main()

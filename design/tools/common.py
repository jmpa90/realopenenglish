"""Shared pieces for the mock-up generator: icons, avatar stack, page shell.

The mock-ups under design/a, design/b and design/c are plain static HTML and CSS.
This generator only saves retyping the <head> and the navigation thirty-nine times;
it is a convenience for the design work, not a proposal for the real build.
"""
import html
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent

# The working name lives here and nowhere else. Change these three lines and run build.py.
# (Owner, 3 Dec 2026: "Ya Entendí" is option 1 for now, not final.)
NAME_FIRST, NAME_SECOND = "Ya", "Entendí"
NAME = f"{NAME_FIRST} {NAME_SECOND}"
DOMAIN = "yaentendi.cl"
MANIFEST = json.loads((ROOT / "assets/avatars/manifest.json").read_text())
ITEMS = {i["id"]: i for i in MANIFEST["items"]}
BASES = {b["id"]: b for b in MANIFEST["bases"]}

# Original icons drawn for this project on a 24 x 24 grid, stroke only.
ICONS = {
    "play": '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
    "pause": '<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="3"/>',
    "replay": '<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4.5 4.5v4.6h4.6"/>',
    "mic": '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
    "check": '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    "x": '<path d="M6 6l12 12M18 6L6 18"/>',
    "arrow-right": '<path d="M5 12h14M13 6l6 6-6 6"/>',
    "arrow-left": '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    "chevron": '<path d="M9 6l6 6-6 6"/>',
    "home": '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>',
    "notebook": '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v18M12.5 8H16M12.5 12H16"/>',
    "chart": '<path d="M4 20h16M7 20v-6M12 20V6M17 20v-9"/>',
    "user": '<circle cx="12" cy="8" r="4"/><path d="M4 20c1-4 4-6 8-6s7 2 8 6"/>',
    "lock": '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    "star": '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8L3.5 9.7l5.9-.8z"/>',
    "plus": '<path d="M12 5v14M5 12h14"/>',
    "copy": '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    "paste": '<rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/>',
    "external": '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    "chat": '<path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-5 4v-4H6a2 2 0 0 1-2-2z"/>',
    "music": '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
    "screen": '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
    "headphones": '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
    "game": '<rect x="2.5" y="8" width="19" height="10" rx="5"/><path d="M7 11.5v3M5.5 13h3"/><circle cx="16" cy="13" r="1"/>',
    "people": '<circle cx="8" cy="9" r="3"/><circle cx="17" cy="10" r="2.5"/><path d="M2.5 19c.6-3 2.6-4.5 5.5-4.5s4.9 1.5 5.5 4.5M15.5 15c2.8-.3 4.9 1 5.7 3.5"/>',
    "edit": '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
    "trash": '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
    "sliders": '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    "ear": '<path d="M7 10a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-6 .5"/><path d="M10 10.5a2 2 0 0 1 4 0"/>',
    "calendar": '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
    "sparkle": '<path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8z"/><path d="M19 15v5M16.5 17.5h5"/>',
    "clock": '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
    "volume": '<path d="M4 10v4h3l5 4V6l-5 4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
    "info": '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.5v.5"/>',
    "heart": '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    "shield": '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>',
    "pin": '<path d="M9 3h6l-1 6 3 3H7l3-3zM12 12v8"/>',
    "gift": '<rect x="4" y="10" width="16" height="10" rx="1.5"/><path d="M3 7h18v3H3zM12 7v13M12 7c-1.5-4-6-3-4 0M12 7c1.5-4 6-3 4 0"/>',
    "contrast": '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor"/>',
    "eye": '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    "moon": '<path d="M19 14.5A8 8 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>',
    "book": '<path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5v13c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5zM12 6v13"/>',
    "sign": '<rect x="4" y="4" width="16" height="9" rx="1.5"/><path d="M12 13v8M8 8.5h8"/>',
    "smile": '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14c1 1.5 2.2 2.2 3.5 2.2s2.5-.7 3.5-2.2M9 9.5v.5M15 9.5v.5"/>',
    "door": '<path d="M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M3.5 21h17M14.5 12v1"/>',
    "wave": '<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10.5v3"/>',
}


def icon(name, cls="", label=None):
    a11y = f'role="img" aria-label="{html.escape(label)}"' if label else 'aria-hidden="true"'
    return (f'<svg class="ic {cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
            f'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" {a11y}>{ICONS[name]}</svg>')


def avatar(base, items=(), cls="", label="", prefix="../"):
    """Stack the avatar layers exactly as assets/avatars/README.md describes."""
    layers = []
    names = set(items)
    if not any(ITEMS[i]["slot"] == "background" for i in names):
        names.add(MANIFEST["defaults"]["background"])
    for i in names:
        layers.append((ITEMS[i]["order"], ITEMS[i]["file"]))
    layers.append((10, BASES[base]["file"]))
    if any(ITEMS[i]["slot"] == "held" for i in names):
        layers.append((MANIFEST["paw_order"], BASES[base]["paw_file"]))
    layers.sort()
    imgs = "".join(f'<img src="{prefix}assets/avatars/{f}" alt="" loading="lazy">' for _, f in layers)
    lab = f'role="img" aria-label="{html.escape(label)}"' if label else 'aria-hidden="true"'
    return f'<span class="av {cls}" {lab}>{imgs}</span>'


def item_thumb(item_id, cls="", prefix="../"):
    f = ITEMS[item_id]["file"] if item_id in ITEMS else BASES[item_id]["file"]
    return f'<span class="thumb {cls}" aria-hidden="true"><img src="{prefix}assets/avatars/{f}" alt="" loading="lazy"></span>'


SETTINGS_JS = """<script>
/* Reader settings. The real build stores these in the profile; the mock-ups read them
   from the address (?texto=grande&contraste=alto&movimiento=menos) so each state can be rendered. */
(function(){var q=new URLSearchParams(location.search),d=document.documentElement;
['texto','contraste','movimiento'].forEach(function(k){var v=q.get(k);if(v)d.setAttribute('data-'+k,v);});})();
</script>"""

VIEWS = [
    ("01-landing", "Portada"),
    ("02-calibration", "Primeros ajustes"),
    ("03-about-you", "Cuéntame de ti"),
    ("04-home", "Hoy"),
    ("05-lesson-listen", "Clase: escuchar"),
    ("06-lesson-speak", "Clase: hablar"),
    ("07-lesson-end", "Fin de la clase y ChatGPT"),
    ("08-tutor-note", "Pegar la nota del tutor"),
    ("09-log", "Diario y momentos"),
    ("10-milestone", "Un momento vivido"),
    ("11-progress", "Avance"),
    ("12-avatar", "Avatar y desbloqueos"),
    ("13-profile", "Lo que sé de ti"),
    ("system", "Sistema: colores, letra y componentes"),
]


def shell(direction, slug, title, body, body_cls=""):
    return f"""<!doctype html>
<html lang="es-CL">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{html.escape(title)} · {NAME}</title>
<meta name="robots" content="noindex">
{SETTINGS_JS}
<link rel="stylesheet" href="../shared/base.css">
<link rel="stylesheet" href="styles.css">
</head>
<body class="{body_cls}">
<a class="skip" href="#contenido">Saltar al contenido</a>
{body}
</body>
</html>
"""


def write(direction, slug, title, body, body_cls=""):
    out = ROOT / direction / f"{slug}.html"
    out.write_text(shell(direction, slug, title, body, body_cls), encoding="utf-8")

#!/usr/bin/env python3
"""Generate the base animals (bases/*.svg and bases/*.paw.svg) from one shared template.

All animals share the same canvas, head outline, body outline, eye positions and paw, so every
item fits every animal. Edit the parameters below and run:

    python3 assets/avatars/tools/build_bases.py

Items (items/**.svg) are hand-written and are not touched by this script.
"""
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "bases")
INK = "#17203a"

# Shared geometry (see README.md, "Anchor points").
HEAD = "M120 50C160 50 188 76 188 110C188 146 158 168 120 168C82 168 52 146 52 110C52 76 80 50 120 50Z"
BODY = "M46 244C48 196 78 150 120 150C162 150 192 196 194 244Z"
EAR_POINTED = "M56 100L51 36Q50 27 58 31L110 58Z"
EAR_POINTED_INNER = "M63 86L60 46L90 62Z"
EAR_BIG = "M56 102L42 26Q41 15 51 20L114 58Z"
EAR_BIG_INNER = "M62 88L52 38L92 62Z"
EAR_FLOPPY = "M72 58C50 52 34 72 34 104C34 132 46 148 58 144C70 140 72 114 76 96C78 82 84 72 88 62Z"
EAR_TUFT = "M62 92L50 44Q50 36 58 40L102 60Z"
CHEST = '<ellipse cx="120" cy="244" rx="34" ry="46" fill="{c}" stroke="none"/>'


def mirror(snippet):
    """The snippet plus its mirror image across the vertical centre line (x = 120)."""
    return snippet + '<g transform="matrix(-1 0 0 1 240 0)">' + snippet + "</g>"


def eyes_iris(colour, pupil_rx=4):
    out = ""
    for cx in (96, 144):
        out += (f'<ellipse cx="{cx}" cy="108" rx="10" ry="11" fill="{colour}" stroke-width="3"/>'
                f'<ellipse cx="{cx}" cy="108" rx="{pupil_rx}" ry="8" fill="{INK}" stroke="none"/>'
                f'<circle cx="{cx - 3}" cy="104" r="2" fill="#fff" stroke="none"/>')
    return out


def eyes_dot():
    out = ""
    for cx in (96, 144):
        out += (f'<ellipse cx="{cx}" cy="108" rx="7" ry="8.5" fill="{INK}" stroke="none"/>'
                f'<circle cx="{cx - 2.5}" cy="105" r="2.4" fill="#fff" stroke="none"/>')
    return out


def cat_face(light, nose, iris, muzzle=True):
    out = ""
    if muzzle:
        out += f'<ellipse cx="120" cy="137" rx="25" ry="17" fill="{light}" stroke="none"/>'
    out += eyes_iris(iris)
    out += f'<path d="M113 124Q120 121 127 124Q125 131 120 132Q115 131 113 124Z" fill="{nose}" stroke-width="3"/>'
    out += '<path d="M120 132v5M120 137q-6 7-13 2M120 137q6 7 13 2" stroke-width="3"/>'
    return out


def dog_face(light):
    return (f'<ellipse cx="120" cy="141" rx="31" ry="24" fill="{light}" stroke="none"/>'
            + eyes_dot()
            + f'<ellipse cx="120" cy="128" rx="10.5" ry="7.5" fill="{INK}" stroke="none"/>'
            + '<path d="M120 135v8M120 143q-7 8-15 2M120 143q7 8 15 2" stroke-width="3"/>')


WHISKERS = mirror('<path d="M62 126L37 120M62 137L39 141" stroke-width="3"/>')


def cat(coat, light, inner, iris, nose="#f08a80", ear_l=None, ear_r=None, head_marks="", body_marks="",
        muzzle=True, chest=True):
    ear_l, ear_r = ear_l or coat, ear_r or coat
    ear = '<path d="%s" fill="{c}"/><path d="%s" fill="%s" stroke="none"/>' % (EAR_POINTED, EAR_POINTED_INNER, inner)
    return dict(
        back=WHISKERS + ear.format(c=ear_l) + '<g transform="matrix(-1 0 0 1 240 0)">' + ear.format(c=ear_r) + "</g>",
        coat=coat, body_marks=(CHEST.format(c=light) if chest else "") + body_marks, head_marks=head_marks,
        face=cat_face(light, nose, iris, muzzle), front="", paw=coat)


def stripe(d, colour, w=7):
    return f'<path d="{d}" stroke="{colour}" stroke-width="{w}"/>'


ANIMALS = {}

# ---- cats -------------------------------------------------------------------------------------
ANIMALS["cat-orange"] = ("Orange tabby cat", cat(
    coat="#f3a556", light="#fff1dc", inner="#f7b7a8", iris="#8fca7a",
    head_marks=stripe("M120 48v22M103 52l3 17M137 52l-3 17", "#d87f35")
    + mirror(stripe("M50 106l17 3M51 123l16-1", "#d87f35")),
    body_marks=mirror(stripe("M52 214l15 4M49 232l15 3", "#d87f35"))))

ANIMALS["cat-tuxedo"] = ("Tuxedo cat", cat(
    coat="#3d465e", light="#fffaf2", inner="#f7b7a8", iris="#ffc94d", muzzle=False, chest=False,
    head_marks='<path d="M120 88C114 108 92 120 86 140C90 160 106 170 120 170C134 170 150 160 154 140C148 120 126 108 120 88Z" fill="#fffaf2" stroke="none"/>',
    body_marks='<path d="M92 150H148C152 190 150 220 144 244H96C90 220 88 190 92 150Z" fill="#fffaf2" stroke="none"/>'))
ANIMALS["cat-tuxedo"][1]["paw"] = "#fffaf2"  # white mittens

ANIMALS["cat-calico"] = ("Calico cat", cat(
    coat="#fffaf2", light="#fffaf2", inner="#f7b7a8", iris="#8fca7a", ear_l="#f3a556", ear_r="#3d465e",
    muzzle=False, chest=False,
    head_marks='<path d="M40 40H118C120 78 112 108 84 128C66 126 52 120 40 112Z" fill="#f3a556" stroke="none"/>'
               '<path d="M148 40H200V100C176 104 152 86 148 40Z" fill="#3d465e" stroke="none"/>',
    body_marks='<path d="M40 250C44 216 54 196 72 182C88 196 92 226 86 250Z" fill="#3d465e" stroke="none"/>'
               '<path d="M200 250C198 222 190 204 176 192C160 206 158 232 162 250Z" fill="#f3a556" stroke="none"/>'))

ANIMALS["cat-siamese"] = ("Siamese cat", cat(
    coat="#f6e7cf", light="#f6e7cf", inner="#a87453", iris="#6fa8e8", nose="#4a3340",
    ear_l="#7a5646", ear_r="#7a5646", muzzle=False, chest=False,
    head_marks='<path d="M120 90C110 104 96 112 92 130C90 152 106 172 120 172C134 172 150 152 148 130C144 112 130 104 120 90Z" fill="#7a5646" stroke="none"/>'))
ANIMALS["cat-siamese"][1].update(paw="#7a5646", toes="#f6e7cf")

# ---- dogs -------------------------------------------------------------------------------------
ANIMALS["dog-beagle"] = ("Beagle", dict(
    back="", coat="#fff1dc",
    body_marks='<path d="M30 250V170H86C76 200 74 226 78 250Z" fill="#c07a42" stroke="none"/>'
               '<path d="M210 250V170H154C164 200 166 226 162 250Z" fill="#c07a42" stroke="none"/>',
    head_marks=mirror('<path d="M40 40H112C112 84 108 118 92 138C72 142 52 134 40 120Z" fill="#c07a42" stroke="none"/>'),
    face=dog_face("#fff1dc"),
    front=mirror(f'<path d="{EAR_FLOPPY}" fill="#8a5536"/>'), paw="#fff1dc"))

# The mixed-breed dog must not read as a cat: no upright triangle ears (one ear folds over at the tip, the
# other hangs), a long shaggy muzzle with a beard, a large nose, a tongue and a shaggy chest.
QUILTRO_BEARD = ("M86 140C86 124 102 115 120 115C138 115 154 124 154 140L158 149L149 149L151 158L141 154L135 163"
                 "L127 157L120 165L113 157L105 163L99 154L89 158L91 149L82 149Z")
ANIMALS["dog-quiltro"] = ("Scruffy grey mixed-breed dog", dict(
    back='<path d="M58 98L44 52L80 36L112 58Z" fill="#737b91"/>',
    coat="#a4abbc",
    body_marks='<path d="M86 250L84 212L95 220L101 204L112 216L120 200L128 216L139 204L145 220L156 212L154 250Z" fill="#fff1dc" stroke="none"/>',
    head_marks='<ellipse cx="92" cy="104" rx="23" ry="26" fill="#8790a6" stroke="none" transform="rotate(-12 92 104)"/>',
    face=f'<path d="{QUILTRO_BEARD}" fill="#fff1dc" stroke="none"/>'
    + eyes_dot()
    + '<path d="M112 146C111 162 129 162 128 146Z" fill="#f08a80" stroke-width="3"/>'
    + '<path d="M120 150v6" stroke-width="2.5"/>'
    + f'<ellipse cx="120" cy="128" rx="13" ry="9" fill="{INK}" stroke="none"/>'
    + '<path d="M120 136v7M120 143q-7 8-16 2M120 143q7 8 16 2" stroke-width="3"/>',
    front=f'<g transform="matrix(-1 0 0 1 240 0)"><path d="{EAR_FLOPPY}" fill="#737b91"/></g>'
          '<path d="M44 52L80 36C88 50 84 68 68 78C54 74 46 64 44 52Z" fill="#8790a6"/>'
          '<path d="M104 53q2-16 13-6q6-13 15 0q9-4 6 8" fill="#a4abbc"/>',
    paw="#a4abbc"))

# ---- other animals ----------------------------------------------------------------------------
ANIMALS["fox"] = ("Fox", dict(
    back=mirror(f'<path d="{EAR_BIG}" fill="#4a3340"/><path d="{EAR_BIG_INNER}" fill="#fff1dc" stroke="none"/>'),
    coat="#ee7b3c", body_marks=CHEST.format(c="#fffaf2"),
    head_marks='<path d="M120 116C102 116 80 104 44 118V180H196V118C160 104 138 116 120 116Z" fill="#fffaf2" stroke="none"/>',
    face=eyes_dot()
    + f'<path d="M111 125Q120 121 129 125Q126 134 120 135Q114 134 111 125Z" fill="{INK}" stroke="none"/>'
    + '<path d="M120 135v5M120 140q-6 7-13 2M120 140q6 7 13 2" stroke-width="3"/>',
    front="", paw="#4a3340", toes="#fff1dc"))

ANIMALS["penguin"] = ("Penguin", dict(
    back="", coat="#3d465e",
    body_marks='<ellipse cx="120" cy="244" rx="46" ry="62" fill="#fffaf2" stroke="none"/>',
    head_marks='<path d="M120 86C108 70 74 74 72 108C70 142 96 162 120 162C144 162 170 142 168 108C166 74 132 70 120 86Z" fill="#fffaf2" stroke="none"/>',
    face=eyes_dot()
    + '<path d="M106 124Q120 116 134 124Q128 139 120 141Q112 139 106 124Z" fill="#ffc94d" stroke-width="3"/>'
    + '<path d="M108 126q12 5 24 0" stroke-width="2.5"/>',
    front="", paw="#3d465e", toes="#a4abbc", flipper=True))

ANIMALS["owl"] = ("Owl", dict(
    back=mirror(f'<path d="{EAR_TUFT}" fill="#7d5239"/>'),
    coat="#a87453",
    body_marks='<ellipse cx="120" cy="244" rx="40" ry="56" fill="#f6e7cf" stroke="none"/>'
               + stripe("M104 206q5 6 10 0M126 206q5 6 10 0M115 222q5 6 10 0M96 224q4 5 8 0M136 224q4 5 8 0", "#a87453", 3),
    head_marks='<circle cx="94" cy="110" r="31" fill="#f6e7cf" stroke="none"/><circle cx="146" cy="110" r="31" fill="#f6e7cf" stroke="none"/>'
               '<path d="M84 60L120 96L156 60Z" fill="#7d5239" stroke="none"/>',
    face=eyes_iris("#ffc94d", pupil_rx=6)
    + '<path d="M111 121H129Q127 136 120 140Q113 136 111 121Z" fill="#f3a556" stroke-width="3"/>',
    front="", paw="#7d5239", toes="#f6e7cf"))


def render(key, title, a):
    g = f'<g fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">'
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">',
        f"<title>{title}</title>",
        f'<defs><clipPath id="{key}-head"><path d="{HEAD}"/></clipPath>'
        f'<clipPath id="{key}-body"><path d="{BODY}"/></clipPath></defs>',
        g,
    ]
    if a["back"]:
        parts += ["<!-- behind the head: ears, whiskers -->", a["back"]]
    parts += ["<!-- body -->", f'<path d="{BODY}" fill="{a["coat"]}" stroke="none"/>']
    if a["body_marks"]:
        parts.append(f'<g clip-path="url(#{key}-body)">{a["body_marks"]}</g>')
    parts.append(f'<path d="{BODY}"/>')
    parts += ["<!-- head -->", f'<path d="{HEAD}" fill="{a["coat"]}" stroke="none"/>']
    if a["head_marks"]:
        parts.append(f'<g clip-path="url(#{key}-head)">{a["head_marks"]}</g>')
    parts.append(f'<path d="{HEAD}"/>')
    if a["front"]:
        parts += ["<!-- in front of the head: floppy ears, tufts -->", a["front"]]
    parts += ["<!-- face -->", a["face"], "</g>", "</svg>"]
    return "\n".join(parts).replace("><", ">\n<") + "\n"


# The paw is a mitten with three toes, so its outline reads as a paw even when the coat is dark. Dark paws
# draw the lines between the toes in a light colour ("toes"); the penguin has a flipper instead.
PAW = ("M165 218C164 208 167 203 172 203C175 203 177 205 177.500 207C178 203 180 200 182 200C184 200 186 203 186.500 207"
       "C187 205 189 203 192 203C197 203 200 208 199 218C198 225 191 229 182 229C173 229 166 225 165 218Z").replace(".500", ".5")
FLIPPER = "M163 226C160 210 170 199 186 198C196 197 201 203 199 211C196 222 186 230 172 231C167 231 164 230 163 226Z"


def render_paw(key, title, a):
    if a.get("flipper"):
        shape = (f'<path d="{FLIPPER}" fill="{a["paw"]}"/>\n'
                 f'<path d="M170 225C172 213 181 205 193 204C196 212 188 223 175 227Z" fill="{a["toes"]}" stroke="none"/>\n')
    else:
        shape = (f'<path d="{PAW}" fill="{a["paw"]}"/>\n'
                 f'<path d="M177.5 207v7M186.5 207v7" stroke="{a.get("toes", INK)}" stroke-width="3"/>\n')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">\n'
            f"<title>{title}: paw holding an object</title>\n"
            f'<g fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">\n'
            + shape + "</g>\n</svg>\n")


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for key, (title, a) in ANIMALS.items():
        with open(os.path.join(OUT, key + ".svg"), "w") as f:
            f.write(render(key, title, a))
        with open(os.path.join(OUT, key + ".paw.svg"), "w") as f:
            f.write(render_paw(key, title, a))
    print(f"wrote {len(ANIMALS)} bases to {os.path.normpath(OUT)}")

"""The paper of a stamp: the perforated sheet with its shadow, the tinted panel the picture sits on, the caption.
Two shapes, as in the prototype (preview/bitacora/stamps.js): a class stamp is portrait (200 x 240, 5:6) and a special
one wide (240 x 200). Each file has a margin of 6 around the paper for the shadow, and its own id prefix, so stamps put
inline in one page never share a mask."""

INK, SUN, SUN2, HOT = '#1f2d5c', '#ffc53d', '#e2a336', '#f47b5d'
SHAPES = {
    # w, h: the paper; panel: x, y, w, h; cap_y, cap_w: the caption's baseline and room
    'class': dict(w=200, h=240, panel=(16, 16, 168, 168), cap_y=212, cap_w=164),
    'special': dict(w=240, h=200, panel=(16, 16, 208, 128), cap_y=172, cap_w=204),
}
R, STEP = 5.4, 15   # the perforation: holes of radius 5.4 about every 15


def fmt(v, nd=2):
    s = f'{v:.{nd}f}'.rstrip('0').rstrip('.')
    s = '0' if s in ('', '-0') else s
    return s.replace('0.', '.', 1) if s.startswith(('0.', '-0.')) else s


def view(shape):
    s = SHAPES[shape]
    return f'-6 -6 {s["w"] + 12} {s["h"] + 12}', s['w'] + 12, s['h'] + 12


def holes(shape):
    """The perforation as dotted strokes: one line per side whose dots (round caps on a half-unit dash) fall every
    ~15 units, with a dot on every corner. Each side is its own path, so each starts its pattern on a corner."""
    s = SHAPES[shape]
    w, h = s['w'], s['h']
    sx, sy = w / round(w / STEP), h / round(h / STEP)
    dx, dy = f'.5 {fmt(sx - .5, 3)}', f'.5 {fmt(sy - .5, 3)}'
    side = f'v{fmt(h - 2 * sy + .5)}'
    return (f'<g stroke="#000" stroke-width="{fmt(2 * R)}" stroke-linecap="round">'
            f'<path d="M-.25 0h{fmt(w + .5)}" stroke-dasharray="{dx}"/><path d="M-.25 {h}h{fmt(w + .5)}" stroke-dasharray="{dx}"/>'
            f'<path d="M0 {fmt(sy - .25)}{side}" stroke-dasharray="{dy}"/><path d="M{w} {fmt(sy - .25)}{side}" stroke-dasharray="{dy}"/></g>')


def mask(p, shape):
    s = SHAPES[shape]
    return f'<mask id="{p}m"><path d="M0 0h{s["w"]}v{s["h"]}H0z" fill="#fff"/>{holes(shape)}</mask>'


def stamp(p, shape, tint, art, caption='', paper='#fff', under='', over=''):
    """A whole stamp. art: the picture, already placed in stamp units (it is clipped to the panel). under: drawn on
    the paper before the panel (a frame); over: drawn last."""
    s = SHAPES[shape]
    vb, vw, vh = view(shape)
    x, y, pw, ph = s['panel']
    rect = f'x="{x}" y="{y}" width="{pw}" height="{ph}" rx="3"'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{vw}" height="{vh}">'
            f'<defs>{mask(p, shape)}'
            f'<filter id="{p}s" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.3" flood-color="{INK}" flood-opacity=".32"/></filter>'
            f'<clipPath id="{p}c"><rect {rect}/></clipPath></defs>'
            f'<g filter="url(#{p}s)"><path d="M0 0h{s["w"]}v{s["h"]}H0z" fill="{paper}" mask="url(#{p}m)"/></g>{under}'
            f'<rect {rect} fill="{tint}"/><g clip-path="url(#{p}c)">{art}</g>'
            f'<rect {rect} fill="none" stroke="{INK}" stroke-width="2.5"/>'
            + (f'<path d="{caption}" fill="{INK}"/>' if caption else '') + f'{over}</svg>')


def place(shape, box=(0, 0, 120, 120)):
    """The transform that puts a picture drawn in box (x, y, w, h; the prototype's motifs use 120 x 120) on the
    panel, centred, at the prototype's scale: the panel's shorter side over 120, times 1.04."""
    s = SHAPES[shape]
    x, y, pw, ph = s['panel']
    bx, by, bw, bh = box
    sc = min(pw, ph) / 120 * 1.04
    mx, my = x + (pw - bw * sc) / 2 - bx * sc, y + (ph - bh * sc) / 2 - by * sc
    return f'translate({fmt(mx)} {fmt(my)}) scale({fmt(sc, 4)})'

"""Text set as outlines in the site's own display font (Bricolage Grotesque, OFL 1.1, assets/fonts/), so a stamp drawn
as an <img> shows the same letters in every browser and on the shared picture's canvas: an SVG image cannot use the
page's fonts. The variable font's default instance is weight 800, the weight the stamps use."""
import io
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
FONT = ROOT / 'assets' / 'fonts' / 'bricolage-grotesque-wght.woff2'


def num(v):
    """A short number: 12, 1.5, .5, -.5."""
    s = f'{v:.1f}'.rstrip('0').rstrip('.')
    if s in ('-0', ''):
        s = '0'
    if s.startswith('0.'):
        s = s[1:]
    elif s.startswith('-0.'):
        s = '-' + s[2:]
    return s


def nums(vals):
    """Numbers joined as SVG path data allows: a minus sign or a leading dot needs no space before it."""
    out = ''
    for v in vals:
        s = num(v)
        if out and not (s.startswith('-') or (s.startswith('.') and '.' in out.split(' ')[-1].split('-')[-1])):
            out += ' '
        out += s
    return out


class _Pen(BasePen):
    """Collects a glyph's outline in stamp units, rounded to a tenth."""

    def __init__(self, gs, tf):
        super().__init__(gs)
        self.tf, self.cmds = tf, []

    def _p(self, p):
        x, y = self.tf(p)
        return (round(x, 1), round(y, 1))

    def _moveTo(self, p): self.cmds.append(('M', [self._p(p)]))
    def _lineTo(self, p): self.cmds.append(('L', [self._p(p)]))
    def _qCurveToOne(self, a, b): self.cmds.append(('Q', [self._p(a), self._p(b)]))
    def _curveToOne(self, a, b, c): self.cmds.append(('C', [self._p(a), self._p(b), self._p(c)]))
    def _closePath(self): self.cmds.append(('Z', []))
    _endPath = _closePath


def _join(tokens):
    """Commands with their numbers; a command that repeats the one before it is left implicit (never m or z)."""
    out, last = '', ''
    for op, vals in tokens:
        s = nums(vals)
        if op == last and op not in 'mMzZ':
            tail = out.rsplit(' ', 1)[-1].split('-')[-1]
            sep = '' if s.startswith('-') or (s.startswith('.') and '.' in tail) else ' '
            out += sep + s
        else:
            out += op + s
        last = op
    return out


def path_data(cmds, tol=.15):
    """Relative commands from rounded absolute points (so nothing drifts): h and v where they fit, and t for a
    quadratic whose control point mirrors the one before (TrueType's implied points), within tol."""
    tokens, cur, start, ctrl = [], (0.0, 0.0), (0.0, 0.0), None
    for i, (op, pts) in enumerate(cmds):
        if op == 'M':
            p = pts[0]
            tokens.append(('m', [p[0] - cur[0], p[1] - cur[1]]) if tokens else ('M', list(p)))
            cur = start = p
            ctrl = None
        elif op == 'L':
            p = pts[0]
            nxt = cmds[i + 1][0] if i + 1 < len(cmds) else 'Z'
            dx, dy = round(p[0] - cur[0], 1), round(p[1] - cur[1], 1)
            if (dx == 0 and dy == 0) or (nxt == 'Z' and p == start):
                cur = p
                continue
            tokens.append(('v', [dy]) if dx == 0 else ('h', [dx]) if dy == 0 else ('l', [dx, dy]))
            cur, ctrl = p, None
        elif op == 'Q':
            c, p = pts
            if ctrl is not None:
                mx, my = 2 * cur[0] - ctrl[0], 2 * cur[1] - ctrl[1]
                if abs(mx - c[0]) <= tol and abs(my - c[1]) <= tol:
                    tokens.append(('t', [p[0] - cur[0], p[1] - cur[1]]))
                    cur, ctrl = p, (mx, my)
                    continue
            tokens.append(('q', [c[0] - cur[0], c[1] - cur[1], p[0] - cur[0], p[1] - cur[1]]))
            cur, ctrl = p, c
        elif op == 'C':
            tokens.append(('c', [v for q in pts for v in (q[0] - cur[0], q[1] - cur[1])]))
            cur, ctrl = pts[-1], None
        else:
            tokens.append(('z', []))
            cur, ctrl = start, None
    return _join(tokens)


class Font:
    def __init__(self, path=FONT):
        self.tt = TTFont(str(path))
        self.tt.flavor = None
        buf = io.BytesIO()
        self.tt.save(buf)
        self.hb = hb.Font(hb.Face(hb.Blob(buf.getvalue())))
        self.upm = self.tt['head'].unitsPerEm
        self.gs = self.tt.getGlyphSet()
        self.order = self.tt.getGlyphOrder()
        self.cap = self.tt['OS/2'].sCapHeight / self.upm

    def shape(self, text):
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        hb.shape(self.hb, buf, {'kern': True, 'liga': False})
        return [(self.order[i.codepoint], p.x_advance, p.x_offset, p.y_offset) for i, p in zip(buf.glyph_infos, buf.glyph_positions)]

    def width(self, text, size, spacing=0.0):
        g = self.shape(text)
        return sum(a for _, a, _, _ in g) * size / self.upm + spacing * max(len(g) - 1, 0)

    def path(self, text, size, x, y, spacing=0.0, anchor='start', rotate=None):
        """The outline of text at size (stamp units), its baseline at y; anchor start, middle or end at x.
        rotate: (degrees, cx, cy) turns the points before rounding."""
        import math
        g = self.shape(text)
        s = size / self.upm
        w = self.width(text, size, spacing)
        x0 = x - (w / 2 if anchor == 'middle' else w if anchor == 'end' else 0)
        cmds, pen_x = [], 0.0
        if rotate:
            a = math.radians(rotate[0])
            ca, sa = math.cos(a), math.sin(a)
        for name, adv, xo, yo in g:
            ox = x0 + (pen_x + xo) * s

            def tf(p, ox=ox, yo=yo):
                px, py = ox + p[0] * s, y - (p[1] + yo) * s
                if rotate:
                    dx, dy = px - rotate[1], py - rotate[2]
                    px, py = rotate[1] + dx * ca - dy * sa, rotate[2] + dx * sa + dy * ca
                return px, py
            pen = _Pen(self.gs, tf)
            self.gs[name].draw(pen)
            cmds += pen.cmds
            pen_x += adv + spacing / s
        return path_data(cmds)

    def fit(self, text, max_size, max_width, spacing=0.0, min_size=8.0):
        """The largest size up to max_size at which text fits max_width."""
        w1 = self.width(text, 1.0, 0.0)
        n = len(self.shape(text))
        size = (max_width - spacing * max(n - 1, 0)) / w1 if w1 else max_size
        return max(min(max_size, size), min_size)

    def advances(self, chars):
        """Advance widths in em, for the page's own setting of a name in type."""
        cmap = self.tt.getBestCmap()
        hm = self.tt['hmtx']
        return {c: round(hm[cmap[ord(c)]][0] / self.upm, 3) for c in chars if ord(c) in cmap}

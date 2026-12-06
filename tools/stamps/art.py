"""The pictures of the stamps, all original, in the site's illustration style (design D: flat colours of the palette,
an ink outline #1f2d5c with round joins; preview/interactions/art.js and the prototype's preview/bitacora/stamps.js,
whose motifs are reused here as they were drawn). Each picture is drawn in a 120 x 120 box, as the prototype's; a wide
stamp's picture may use the panel's extra width (x from -30 to 150). No real country, flag, coat of arms, brand,
logo, person or character, and nothing that depicts war."""
import math

INK, SUN, SUN2, BLUE, SOFT, SOFT2 = '#1f2d5c', '#ffc53d', '#e2a336', '#3e63dd', '#eef3ff', '#d2deff'
GRASS, GRASS2, LGRASS, CREAM, CORAL, HOT = '#46a758', '#3d9a50', '#8fd19e', '#fff8f0', '#ffcab8', '#f47b5d'
NIGHT, WOOD, PAPER, BROWN, RED, STEEL, DARK = '#2c3b75', '#e8b98a', '#f6e7c8', '#c98a4b', '#c2290c', '#aab6e0', '#26314f'
ROSE, SUNSOFT, SKY, TGREEN = '#ffe9e2', '#fff3c4', '#e1f6fd', '#e9f6e9'
S = f'stroke="{INK}" stroke-linecap="round" stroke-linejoin="round"'


def g(body, sw=3, fill=None):
    """A group outlined in ink."""
    return f'<g stroke-width="{sw}" {S}' + (f' fill="{fill}"' if fill else '') + f'>{body}</g>'


def n(v):
    s = f'{v:.1f}'.rstrip('0').rstrip('.')
    return '0' if s in ('', '-0') else s


def sparkle_d(x, y, r):
    """A four-pointed sparkle, as the prototype's."""
    k = r * .15
    return (f'M{n(x)} {n(y - r)}C{n(x + k)} {n(y - k)} {n(x + k)} {n(y - k)} {n(x + r)} {n(y)}C{n(x + k)} {n(y + k)} {n(x + k)} {n(y + k)} {n(x)} {n(y + r)}'
            f'C{n(x - k)} {n(y + k)} {n(x - k)} {n(y + k)} {n(x - r)} {n(y)}C{n(x - k)} {n(y - k)} {n(x - k)} {n(y - k)} {n(x)} {n(y - r)}Z')


def sparkle(x, y, r, c=SUN):
    return f'<path d="{sparkle_d(x, y, r)}" fill="{c}"/>'


def star(cx, cy, ro, ri, points=5, rot=-90):
    pts = []
    for i in range(2 * points):
        a = math.radians(rot + i * 180 / points)
        r = ro if i % 2 == 0 else ri
        pts.append(f'{cx + r * math.cos(a):.1f} {cy + r * math.sin(a):.1f}')
    return 'M' + 'L'.join(pts) + 'Z'


def heart(cx, cy, w):
    """A heart w wide, its notch at (cx, cy - w*.18)."""
    h = w / 2
    return (f'M{cx:g} {cy + w * .42:g}C{cx - w * .12:g} {cy + w * .3:g} {cx - h:g} {cy + w * .06:g} {cx - h:g} {cy - w * .2:g}'
            f'C{cx - h:g} {cy - w * .42:g} {cx - w * .16:g} {cy - w * .5:g} {cx:g} {cy - w * .26:g}'
            f'C{cx + w * .16:g} {cy - w * .5:g} {cx + h:g} {cy - w * .42:g} {cx + h:g} {cy - w * .2:g}'
            f'C{cx + h:g} {cy + w * .06:g} {cx + w * .12:g} {cy + w * .3:g} {cx:g} {cy + w * .42:g}Z')


def ball(pid, x, y, r, sw=3):
    """A football: a dark pentagon in the middle, five seams to the rim and a patch at each."""
    pent = lambda cx, cy, rr, a0: 'M' + 'L'.join(f'{cx + rr * math.cos(a0 + i * 2 * math.pi / 5):.1f} {cy + rr * math.sin(a0 + i * 2 * math.pi / 5):.1f}' for i in range(5)) + 'Z'
    a0 = -math.pi / 2
    seams, patches = '', ''
    for i in range(5):
        t = a0 + i * 2 * math.pi / 5
        x1, y1 = x + r * .36 * math.cos(t), y + r * .36 * math.sin(t)
        x2, y2 = x + r * .72 * math.cos(t), y + r * .72 * math.sin(t)
        seams += f'M{x1:.1f} {y1:.1f}L{x2:.1f} {y2:.1f}'
        patches += pent(x + r * .98 * math.cos(t), y + r * .98 * math.sin(t), r * .3, t + math.pi)
    return (f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" stroke="{INK}" stroke-width="{sw}"/>'
            f'<clipPath id="{pid}b"><circle cx="{x}" cy="{y}" r="{r}"/></clipPath>'
            f'<g clip-path="url(#{pid}b)" fill="{INK}"><path d="{pent(x, y, r * .36, a0)}{patches}"/></g>'
            f'<path d="{seams}" fill="none" stroke="{INK}" stroke-width="{sw * .7:g}" stroke-linecap="round"/>'
            f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="{INK}" stroke-width="{sw}"/>')


# ---------- the prototype's motifs (preview/bitacora/stamps.js), as drawn there ----------
def cat(c):
    return (f'<g stroke-width="3" {S}><path d="M81 99c16 2 24-10 19-21-1-3-5-3-5 0 2 8-4 14-14 13z" fill="{SUN2}"/>'
            f'<path d="M38 106c-4-22 2-40 22-40s26 18 22 40z" fill="{SUN2}"/><path d="M52 77c4 7 12 7 16 0" fill="{CREAM}"/>'
            f'<path d="M38 54c-1-8 0-18 3-25l12 10c4-1 10-1 14 0l12-10c3 7 4 17 3 25 0 13-10 20-22 20s-22-7-22-20z" fill="{SUN2}"/></g>'
            f'<path d="M43 35l1 6 5-2zM77 35l-1 6-5-2z" fill="{HOT}"/>'
            f'<g fill="none" stroke-width="2.6" {S}><path d="M47 52q4.5-4 9 0M64 52q4.5-4 9 0M56 42l1 5M60 41v6M64 42l-1 5"/>'
            f'<path d="M60 61.5v2M60 63.5q-3 3-6 1M60 63.5q3 3 6 1" stroke-width="2"/><path d="M46 59h-11M46 63l-10 3M74 59h11M74 63l10 3" stroke-width="1.8"/>'
            f'<path d="M52 106v-9M68 106v-9"/></g><path d="M57 57.5h6l-3 3.5z" fill="{HOT}"/>')


def violin(c):
    return (f'<g stroke-width="3" {S}><g transform="rotate(-30 60 62)">'
            f'<path d="M60 30c-10 0-14 6-12 13 2 6-7 6-7 15 0 6 6 8 6 13-2 9 2 16 13 16s15-7 13-16c0-5 6-7 6-13 0-9-9-9-7-15 2-7-2-13-12-13z" fill="{BROWN}"/>'
            f'<rect x="56.5" y="6" width="7" height="34" rx="2" fill="{INK}"/><circle cx="60" cy="7" r="4.5" fill="{BROWN}"/>'
            f'<path d="M52 60c-2 4 2 7 0 11M68 60c2 4-2 7 0 11M54 77h12" fill="none" stroke-width="2.4"/>'
            f'<path d="M57 82l3 10 3-10z" fill="{INK}"/><path d="M58.5 12v66M61.5 12v66" stroke-width="1.1" fill="none"/></g>'
            f'<path d="M20 100L100 24" fill="none" stroke-width="3.4"/><path d="M24 96L100 24" stroke="{WOOD}" stroke-width="1.2" fill="none"/></g>')


def laptop(c):
    return (f'<g stroke-width="3" {S}><rect x="20" y="24" width="80" height="56" rx="6" fill="#fff"/>'
            f'<rect x="27" y="31" width="66" height="42" rx="2" fill="{SOFT}" stroke-width="2"/><path d="M10 84h100l-7 10H17z" fill="{SOFT2}"/></g>'
            f'<g {S} stroke-width="2"><rect x="35" y="56" width="9" height="13" fill="{BLUE}"/><rect x="49" y="49" width="9" height="20" fill="{SUN}"/>'
            f'<rect x="63" y="44" width="9" height="25" fill="{GRASS}"/><rect x="77" y="37" width="9" height="32" fill="{HOT}"/></g>'
            f'<path d="M35 49l14-7 13 2 20-12M76 32h7v7" fill="none" stroke-width="2.6" {S}/>')


def book(c):
    return (f'<g stroke-width="3" {S}><path d="M12 38v58c16-4 34-3 48 4 14-7 32-8 48-4V38" fill="{BLUE}"/>'
            f'<path d="M60 34c-12-8-30-9-44-5v58c14-4 32-3 44 5zM60 34c12-8 30-9 44-5v58c-14-4-32-3-44 5z" fill="#fff"/></g>'
            f'<path d="M24 44h26M24 52h26M24 60h20M70 44h26M70 52h26M70 60h22" stroke="{INK}" stroke-width="2" stroke-linecap="round" opacity=".45"/>')


def talk(c):
    return (f'<g stroke-width="3" {S}><path d="M18 22h54a8 8 0 0 1 8 8v24a8 8 0 0 1-8 8H40l-14 12v-12h-8a8 8 0 0 1-8-8V30a8 8 0 0 1 8-8z" fill="#fff"/>'
            f'<path d="M102 52H56a8 8 0 0 0-8 8v22a8 8 0 0 0 8 8h22l14 12V90h10a8 8 0 0 0 8-8V60a8 8 0 0 0-8-8z" fill="{BLUE}"/></g>'
            f'<path d="{c.F.path("Hi!", 22, 45, 50, 0, "middle")}" fill="{INK}"/>'
            f'<g fill="#fff"><circle cx="68" cy="71" r="3.6"/><circle cx="80" cy="71" r="3.6"/><circle cx="92" cy="71" r="3.6"/></g>')


def vinyl(c):
    return (f'<circle cx="56" cy="64" r="42" fill="{DARK}" stroke="{INK}" stroke-width="3"/>'
            f'<g fill="none" stroke="#6d7bab" stroke-width="1.6"><circle cx="56" cy="64" r="35"/><circle cx="56" cy="64" r="28"/><circle cx="56" cy="64" r="21"/></g>'
            f'<path d="M30 44a35 35 0 0 1 16-12" fill="none" stroke="{STEEL}" stroke-width="2.6" stroke-linecap="round"/>'
            f'<circle cx="56" cy="64" r="12" fill="{SUN}" stroke="{INK}" stroke-width="2.4"/><circle cx="56" cy="64" r="2.6" fill="{INK}"/>'
            f'<g {S} stroke-width="3"><path d="M100 14v26M100 14q9 3 10 12" fill="none"/><ellipse cx="94" cy="41" rx="6.5" ry="5" fill="{INK}" transform="rotate(-20 94 41)"/></g>')


def hello(c):
    return (f'<g stroke-width="3" {S}><rect x="55" y="60" width="10" height="50" rx="2" fill="{WOOD}"/><rect x="18" y="20" width="84" height="48" rx="9" fill="{SUN}"/></g>'
            f'<path d="{c.F.path("HI!", 30, 60, 56, 0, "middle")}" fill="{INK}"/>')


def glasses(c):
    return (f'<g stroke-width="3" {S}><path d="M40 22l20-12 20 12" fill="none" stroke-width="2.4"/><rect x="18" y="22" width="84" height="40" rx="6" fill="#fff"/></g>'
            f'<path d="{c.F.path("OPEN", 22, 60, 51, 1, "middle")}" fill="{INK}"/>'
            f'<g stroke-width="3" {S}><circle cx="42" cy="88" r="15" fill="{SOFT}" fill-opacity=".8"/><circle cx="78" cy="88" r="15" fill="{SOFT}" fill-opacity=".8"/>'
            f'<path d="M57 86q3-5 6 0M27 85l-10-6M93 85l10-6" fill="none"/></g>')


def door(c):
    return (f'<path d="M30 104h60l18 12H12z" fill="{SUN}" opacity=".55"/>'
            f'<g stroke-width="3" {S}><rect x="30" y="16" width="60" height="88" rx="3" fill="{SUN}"/><path d="M30 16L14 24v88l16-8z" fill="{WOOD}"/>'
            f'<rect x="36" y="104" width="48" height="8" rx="3" fill="{HOT}"/></g><circle cx="21" cy="64" r="2.6" fill="{INK}"/>'
            f'<path d="M60 30v18M50 40h20" stroke="#fff" stroke-width="3" stroke-linecap="round"/>')


def path_flag(c):
    return (f'<rect x="-20" y="-20" width="160" height="160" fill="{SKY}"/>'
            f'<g stroke-width="3" {S}><circle cx="90" cy="32" r="13" fill="{SUN}"/>'
            f'<path d="M-10 78c22-16 44-10 62-4 18-10 40-14 78-6v60H-10z" fill="{LGRASS}"/><path d="M-10 96c30-12 64-4 140-12v40H-10z" fill="{GRASS}"/></g>'
            f'<path d="M52 130c-2-14 14-20 10-32-2-7 6-11 14-16" fill="none" stroke="{INK}" stroke-width="10" stroke-linecap="round"/>'
            f'<path d="M52 130c-2-14 14-20 10-32-2-7 6-11 14-16" fill="none" stroke="{CREAM}" stroke-width="5" stroke-linecap="round"/>'
            f'<g stroke-width="3" {S}><path d="M76 82V58" fill="none"/><path d="M76 58l15 5-15 5z" fill="{HOT}"/></g>')


def map_route(c):
    return (f'<g stroke-width="3" {S}><path d="M12 24l15-4 15 3 15-3 15 3 15-3 21 4v70l-15 4-15-3-15 3-15-3-15 3-21-4z" fill="{PAPER}"/>'
            f'<path d="M42 22v74M78 22v74" stroke-opacity=".3" fill="none" stroke-width="2"/></g>'
            f'<path d="M14 64c8-6 13 4 22-2 8-5 6-15 16-18 6-2 10 2 15-2" fill="none" stroke="{BLUE}" stroke-width="2.6" stroke-linecap="round"/>'
            f'<path d="M26 82c14-4 22-14 34-16 12-2 18-12 26-18" fill="none" stroke="{RED}" stroke-width="3" stroke-linecap="round" stroke-dasharray=".5 6.5"/>'
            f'<path d="M86 38l9 9M95 38l-9 9" fill="none" stroke="{RED}" stroke-width="3.6" stroke-linecap="round"/>'
            f'<path d="M32 26l3 10 10 3-10 3-3 10-3-10-10-3 10-3z" fill="{SUN}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/><circle cx="32" cy="39" r="2" fill="{INK}"/>')


# ---------- the catalogue's topics ----------
def soccer(c):
    net = ''.join(f'M{x} 31v59' for x in (34, 47, 60, 73, 86)) + ''.join(f'M21 {y}h78' for y in (43, 55, 67, 79))
    return (f'<path d="M-10 90h140v40H-10z" fill="{GRASS}" stroke="{INK}" stroke-width="3"/>'
            f'<path d="M-10 104h140" stroke="{LGRASS}" stroke-width="7" opacity=".55"/>'
            f'<path d="{net}" stroke="{INK}" stroke-width="1.4" opacity=".35"/>'
            f'<path d="M14 90V24h92v66h-7V31H21v59z" fill="#fff" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
            f'<path d="M26 74h12M22 84h14M28 94h8" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>'
            + ball(c.pid, 64, 84, 18))


def races(c):
    return (f'<path d="M-10 98h140" stroke="{INK}" stroke-width="3"/>'
            f'<path d="M0 56h9M-2 67h12M1 78h7" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>'
            + g(f'<path d="M18 64V50" fill="none" stroke-width="3.4"/><rect x="6" y="42" width="26" height="7" rx="2" fill="{INK}"/>'
                f'<path d="M14 82V67c0-2 1-3 3-3h25l6-8h12l3 6h10l9 5 30 7c4 1 6 3 6 6v2z" fill="{HOT}"/>'
                f'<path d="M46 72h26" stroke="#fff" stroke-width="4" fill="none"/>'
                f'<circle cx="57" cy="54" r="8" fill="{SUN}"/><path d="M57 51h7" stroke-width="4" fill="none"/>'
                f'<path d="M98 88h22v5H98z" fill="{INK}" stroke-width="2.4"/>'
                f'<circle cx="30" cy="83" r="14" fill="{DARK}"/><circle cx="92" cy="85" r="12" fill="{DARK}"/>')
            + f'<circle cx="30" cy="83" r="5" fill="{STEEL}"/><circle cx="92" cy="85" r="4.5" fill="{STEEL}"/>')


def sneaker(c):
    return (f'<path d="M-2 62h10M-4 74h12M0 86h6" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>'
            + g(f'<path d="M16 86c-3-14-2-28 4-38 8 3 17 4 25 1l9 10c12 7 28 12 42 15 9 2 14 7 14 12z" fill="{BLUE}"/>'
                f'<path d="M84 70c11 2 21 7 23 16H80c-2-5-1-12 4-16z" fill="{SOFT2}"/>'
                f'<path d="M20 48c-4 10-5 24-3 38h10c-2-14-1-27 3-36z" fill="{HOT}"/>'
                f'<path d="M14 86h96c4 0 7 3 7 7s-3 7-7 7H18c-3 0-6-3-6-7s1-7 2-7z" fill="#fff"/>'
                f'<path d="M45 49l7 15M51 58l9-5M57 65l9-5M63 71l9-5" fill="none" stroke-width="2.6"/>')
            + f'<path d="M28 100v-5M44 100v-5M60 100v-5M76 100v-5M92 100v-5" stroke="{INK}" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>')


def pot(c):
    return (f'<path d="M42 30c-6-6 6-10 0-18M58 28c-6-6 6-10 0-18M74 30c-6-6 6-10 0-18" fill="none" stroke="{INK}" stroke-width="2.6" stroke-linecap="round" opacity=".5"/>'
            f'<path d="M72 54L104 16" stroke="{INK}" stroke-width="10" stroke-linecap="round"/><path d="M72 54L104 16" stroke="{WOOD}" stroke-width="5" stroke-linecap="round"/>'
            f'<path d="M12 60H4M108 60h8" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>'
            + g(f'<path d="M20 52h80v32c0 12-8 20-20 20H40c-12 0-20-8-20-20z" fill="{HOT}"/>'
                f'<path d="M14 44h92a4 4 0 0 1 0 8H14a4 4 0 0 1 0-8z" fill="{HOT}"/>')
            + f'<path d="M30 62v18" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>')


def popcorn(c):
    xs_top = [30 + i * 56 / 5 for i in range(6)]
    xs_bot = [37 + i * 42 / 5 for i in range(6)]
    bands = ''.join(f'M{xs_top[i]:.1f} 52L{xs_top[i + 1]:.1f} 52L{xs_bot[i + 1]:.1f} 108L{xs_bot[i]:.1f} 108Z' for i in (0, 2, 4))
    pops = [(36, 47, 8, CREAM), (48, 41, 9, '#fff'), (61, 39, 9, CREAM), (74, 42, 8, '#fff'), (84, 49, 7, CREAM), (55, 49, 7, SUN), (69, 50, 7, CREAM)]
    return (f'<g transform="rotate(14 88 40)">' + g(f'<rect x="66" y="22" width="46" height="28" rx="3" fill="{SUN}"/><path d="M78 22v28" fill="none" stroke-width="2" stroke-dasharray="2 4"/>')
            + f'<path d="{star(95, 36, 7, 3)}" fill="{INK}"/></g>'
            + g(''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}"/>' for x, y, r, f in pops), 2.6)
            + f'<path d="M30 52h56l-7 56H37z" fill="#fff"/><path d="{bands}" fill="{HOT}"/>'
            + f'<path d="M30 52h56l-7 56H37z" fill="none" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>')


def gamepad(c):
    return (g(f'<path d="M60 42c0-10 6-16 16-22" fill="none"/>'
              f'<path d="M32 42h56c13 0 21 10 24 26 3 17-1 32-12 32-8 0-12-7-17-14H37c-5 7-9 14-17 14-11 0-15-15-12-32 3-16 11-26 24-26z" fill="#fff"/>')
            + f'<path d="M30 54h8v6h6v8h-6v6h-8v-6h-6v-8h6z" fill="{INK}"/>'
            + g(f'<circle cx="82" cy="58" r="5.5" fill="{HOT}"/><circle cx="93" cy="68" r="5.5" fill="{SUN}"/>', 2.4)
            + f'<path d="M53 62h5M63 62h5" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>')


def cloud(x, y, s, fill='#fff'):
    """A flat-bottomed cloud s wide (drawn 60 wide), its bottom left corner at (x, y)."""
    k = s / 60
    return (f'<path d="M8 26h44a9 9 0 0 0 1-18 13 13 0 0 0-24-6 9 9 0 0 0-15 6 9 9 0 0 0-6 18z" transform="translate({x:g} {y - 26 * k:g}) scale({k:g})" '
            f'fill="{fill}" stroke="{INK}" stroke-width="{3 / k:.2f}" stroke-linejoin="round"/>')


def plane(c):
    return (cloud(-4, 104, 62) + cloud(70, 44, 54)
            + f'<path d="M18 110c8-6 16-10 24-13" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round" stroke-dasharray=".5 7"/>'
            + f'<g transform="rotate(40 62 58)">'
            + g(f'<path d="M54 44L12 66v9l42-9zM70 44l42 22v9l-42-9z" fill="{SOFT2}"/>'
                f'<rect x="29" y="56" width="8" height="15" rx="3" fill="{STEEL}"/><rect x="87" y="56" width="8" height="15" rx="3" fill="{STEEL}"/>'
                f'<path d="M56 88l-14 8v6l14-3zM68 88l14 8v6l-14-3z" fill="{SOFT2}"/>'
                f'<path d="M62 8c6 0 9 7 9 16v68c0 7-4 12-9 12s-9-5-9-12V24c0-9 3-16 9-16z" fill="#fff"/>'
                f'<path d="M57 22h10" fill="none" stroke="{BLUE}" stroke-width="4"/><path d="M62 88v14" fill="none" stroke="{HOT}" stroke-width="4"/>')
            + '</g>')


def leaf(x, y, ang, ln, fill):
    return f'<path d="M0 0c{ln * .25:.1f}-{ln * .35:.1f} {ln * .7:.1f}-{ln * .4:.1f} {ln:.1f}-{ln * .2:.1f}-{ln * .2:.1f} {ln * .4:.1f}-{ln * .7:.1f} {ln * .45:.1f}-{ln:.1f} {ln * .2:.1f}z" transform="translate({x} {y}) rotate({ang})" fill="{fill}"/>'


def plant(c):
    drops = ''.join(f'<path d="M{x} {y}c-3 4-4 6-4 8a4 4 0 0 0 8 0c0-2-1-4-4-8z" fill="{BLUE}"/>' for x, y in ((50, 24), (42, 34), (55, 38)))
    return (g(f'<path d="M52 72c0-14 2-26 8-36M52 72c-2-10-8-18-16-22M53 72c4-8 12-12 22-12" fill="none" stroke-width="3"/>'
              + leaf(60, 37, -62, 26, GRASS) + leaf(36, 50, -150, 24, LGRASS) + leaf(74, 60, -20, 26, LGRASS) + leaf(52, 58, -120, 20, GRASS)
              + leaf(60, 46, -10, 18, GRASS))
            + g(f'<path d="M34 78h38l-5 30H39z" fill="{BROWN}"/><rect x="30" y="70" width="46" height="9" rx="2" fill="{BROWN}"/>')
            + f'<path d="M84 46L62 24" stroke="{INK}" stroke-width="9" stroke-linecap="round"/><path d="M84 46L62 24" stroke="{BLUE}" stroke-width="3.6" stroke-linecap="round"/>'
            + g(f'<path d="M86 24a12 12 0 0 1 22 2" fill="none" stroke-width="3.4"/><path d="M80 30h30v24a5 5 0 0 1-5 5H85a5 5 0 0 1-5-5z" fill="{BLUE}"/>'
                f'<rect x="51" y="17" width="16" height="7" rx="2" transform="rotate(-45 59 20.5)" fill="{SUN2}"/>', 3)
            + g(drops, 2.2))


def car(c):
    return (f'<path d="M-10 99h140" stroke="{INK}" stroke-width="3"/>'
            + g(f'<path d="M10 86V71c0-4 2-6 6-7l14-3 12-14c3-3 6-4 10-4h28c4 0 7 2 9 5l10 13 10 2c4 1 7 4 7 8v8c0 2-1 3-3 3H13c-2 0-3-1-3-3z" fill="{BLUE}"/>'
                f'<path d="M36 61l9-11c1-1 3-2 5-2h12v13zM68 48h11c2 0 4 1 5 3l7 10H68z" fill="{SOFT2}" stroke-width="2.6"/>'
                f'<path d="M66 64v20M71 68h6" fill="none" stroke-width="2.4"/>'
                f'<circle cx="32" cy="88" r="11" fill="{DARK}"/><circle cx="90" cy="88" r="11" fill="{DARK}"/>')
            + f'<rect x="106" y="70" width="6" height="5" rx="1" fill="{SUN}"/><rect x="10" y="70" width="5" height="6" rx="1" fill="{HOT}"/>'
            + f'<circle cx="32" cy="88" r="4.5" fill="{STEEL}"/><circle cx="90" cy="88" r="4.5" fill="{STEEL}"/>')


def yarn(c):
    return (f'<path d="M56 100c0 10 12 14 24 12s20-2 28 4" fill="none" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>'
            f'<path d="M64 54L102 14M74 60L112 30" stroke="{INK}" stroke-width="8" stroke-linecap="round"/><path d="M64 54L102 14M74 60L112 30" stroke="{WOOD}" stroke-width="3.6" stroke-linecap="round"/>'
            f'<circle cx="54" cy="70" r="31" fill="{HOT}"/>'
            f'<path d="M28 56c14 3 30 15 37 40M25 72c17-1 33 8 44 25M33 46c18-1 35 9 47 30M46 40c14 5 27 19 35 38M30 86c10-10 26-20 46-22" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>'
            f'<circle cx="54" cy="70" r="31" fill="none" stroke="{INK}" stroke-width="3"/>'
            + g(f'<circle cx="103" cy="13" r="4.5" fill="{SUN}"/><circle cx="113" cy="29" r="4.5" fill="{SUN}"/>', 2.4))


def family(c):
    return (f'<path d="{heart(60, 24, 24)}" fill="{HOT}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
            + g(f'<path d="M12 112c0-17 11-28 26-28s26 11 26 28z" fill="{BLUE}"/><circle cx="38" cy="62" r="13" fill="{WOOD}"/>'
                f'<path d="M25 61c-1-10 5-16 13-16s15 6 13 16c-4-5-8-7-13-7s-9 2-13 7z" fill="{DARK}"/>'
                f'<path d="M56 112c0-17 11-28 26-28s26 11 26 28z" fill="{HOT}"/>'
                f'<path d="M67 76c-3-4-4-10-2-16 2-7 9-12 17-12s15 5 17 12c2 6 1 12-2 16z" fill="{BROWN}"/><circle cx="82" cy="63" r="12" fill="{CORAL}"/>'
                f'<path d="M70 59c4 1 10-2 13-8 3 5 8 7 11 7" fill="none" stroke-width="2.6"/>'
                f'<path d="M40 116c0-13 9-21 20-21s20 8 20 21z" fill="{SUN}"/><circle cx="60" cy="82" r="10" fill="{WOOD}"/>'
                f'<path d="M50 80c0-7 4-11 10-11s10 4 10 11c-3-3-6-4-10-4s-7 1-10 4z" fill="{SUN2}"/>'))


def alarm(c):
    bells = ''.join(f'<path d="M-11 0a11 11 0 0 1 22 0z" transform="translate({x} {y}) rotate({a})" fill="{SUN}"/>' for x, y, a in ((33, 37, -42), (71, 37, 42)))
    ticks = 'M52 41v4M52 75v4M33 60h4M67 60h4'
    return (g(f'<path d="M36 84l-7 9M68 84l7 9M52 33v-4" fill="none" stroke-width="3.4"/>' + bells
              + f'<circle cx="52" cy="60" r="27" fill="{BLUE}"/><circle cx="52" cy="60" r="20" fill="#fff" stroke-width="2.6"/>'
              + f'<path d="{ticks}" fill="none" stroke-width="2.4"/><path d="M52 60V47M52 60l9 6" fill="none" stroke-width="3"/>')
            + f'<circle cx="52" cy="60" r="2.6" fill="{INK}"/>'
            + f'<path d="M86 66c-4-4 4-7 0-12M95 66c-4-4 4-7 0-12" fill="none" stroke="{INK}" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>'
            + g(f'<path d="M102 80h3a6 6 0 0 1 0 12h-4" fill="none"/><path d="M78 72h24v22c0 5-4 8-8 8h-8c-4 0-8-3-8-8z" fill="{SUN}"/>'))


def code(c):
    return (g(f'<rect x="12" y="22" width="96" height="74" rx="6" fill="#fff"/><path d="M12 28a6 6 0 0 1 6-6h84a6 6 0 0 1 6 6v8H12z" fill="{BLUE}"/>')
            + f'<g fill="#fff"><circle cx="21" cy="29" r="2.6"/><circle cx="30" cy="29" r="2.6"/><circle cx="39" cy="29" r="2.6"/></g>'
            + f'<path d="M42 48L29 60l13 12M78 48l13 12-13 12M67 44L53 76" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'
            + f'<path d="M24 86h18" stroke="{HOT}" stroke-width="4" stroke-linecap="round"/><path d="M50 86h30" stroke="{GRASS}" stroke-width="4" stroke-linecap="round"/>'
            + f'<path d="M88 86h8" stroke="{SUN2}" stroke-width="4" stroke-linecap="round"/>')


def clipboard(c):
    rows = ''.join(f'<path d="M41 {y - 4}h8v8h-8z" fill="#fff"/>' for y in (46, 64, 82))
    return (g(f'<rect x="26" y="18" width="66" height="94" rx="6" fill="{WOOD}"/><rect x="34" y="28" width="50" height="76" rx="2" fill="#fff" stroke-width="2.4"/>'
              f'<path d="M48 12h22a3 3 0 0 1 3 3v12H45V15a3 3 0 0 1 3-3z" fill="{STEEL}"/>')
            + f'<circle cx="59" cy="18" r="2.4" fill="{INK}"/>'
            + g(rows, 2.2)
            + f'<path d="M55 46h22M55 64h22M55 82h16" stroke="{INK}" stroke-width="2.6" stroke-linecap="round" opacity=".45"/>'
            + f'<path d="M42 46l3 3 6-7M42 64l3 3 6-7" fill="none" stroke="{GRASS2}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
            + f'<path d="M104 36L84 96" stroke="{INK}" stroke-width="10" stroke-linecap="round"/><path d="M104 36L86 90" stroke="{BLUE}" stroke-width="5" stroke-linecap="round"/>'
            + f'<path d="M84 96l-1.5 6 4.5-4" fill="{INK}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>')


def bag(c):
    dollar = c.F.path('$', 20, 0, 7, 0, 'middle')
    return (g(f'<path d="M38 46c0-15 5-22 16-22s16 7 16 22M48 46c0-9 2-14 6-14" fill="none" stroke-width="3.4"/>'
              f'<path d="M24 46h60l4 62H20z" fill="{HOT}"/><path d="M24 46l-4 62" fill="none"/>')
            + f'<path d="M30 56h48" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>'
            + f'<path d="M70 34c10 2 16 8 20 16" fill="none" stroke="{INK}" stroke-width="2" stroke-linecap="round"/>'
            + f'<g transform="translate(98 64) rotate(28)">' + g(f'<path d="M-12-16h24v32l-12 10-12-10z" fill="{SUN}"/>', 3)
            + f'<circle cx="0" cy="-10" r="3" fill="#fff" stroke="{INK}" stroke-width="2"/><path d="{dollar}" fill="{INK}" transform="translate(0 6)"/></g>')


def stetho(c):
    return (f'<path d="{heart(54, 58, 66)}" fill="{HOT}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
            f'<path d="M24 58h13l5-10 7 21 7-16 4 5h18" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="M86 14v18c0 12 6 18 14 18s12-6 12-18V14" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>'
            f'<path d="M100 50v22c0 16-8 26-20 28" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>'
            + g(f'<circle cx="76" cy="100" r="9" fill="{STEEL}"/><circle cx="76" cy="100" r="3.6" fill="#fff"/>', 3)
            + f'<path d="M83 13h6M109 13h6" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>')


def chalkboard(c):
    abc = c.F.path('ABC', 30, 56, 63, 3, 'middle')
    return (g(f'<rect x="8" y="16" width="100" height="68" rx="4" fill="{WOOD}"/><rect x="15" y="23" width="86" height="54" rx="2" fill="{GRASS2}" stroke-width="2.4"/>')
            + f'<path d="{abc}" fill="#fff"/><path d="M30 71h40" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>'
            + g(f'<rect x="2" y="84" width="112" height="7" rx="2" fill="{WOOD}"/>')
            + g(f'<path d="M96 66c-6-4-15 0-15 9 0 10 7 15 11 15 2 0 3-1 4-1s2 1 4 1c4 0 11-5 11-15 0-9-9-13-15-9z" fill="{HOT}"/>'
                f'<path d="M96 66l2-7" fill="none"/><path d="M98 61c4-5 9-5 12-3-3 4-8 5-12 3z" fill="{GRASS}" stroke-width="2.2"/>')
            + f'<path d="M88 74c0-3 2-5 4-6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>')


def hardhat(c):
    return (f'<path d="M28 104L86 34" stroke="{INK}" stroke-width="10" stroke-linecap="round"/><path d="M28 104L86 34" stroke="{WOOD}" stroke-width="5" stroke-linecap="round"/>'
            + g(f'<path d="M74 22l24 20-7 8-24-20z" fill="{STEEL}"/>', 3)
            + f'<path d="M92 104L38 38" stroke="{INK}" stroke-width="10" stroke-linecap="round"/><path d="M92 104L38 38" stroke="{STEEL}" stroke-width="5" stroke-linecap="round"/>'
            + g(f'<path d="M-6-15v11h12v-11a14 14 0 1 1-12 0z" transform="translate(30 28) rotate(-39.5)" fill="{STEEL}"/>', 3)
            + g(f'<path d="M26 82c0-22 14-34 34-34s34 12 34 34z" fill="{SUN}"/><path d="M14 80h92a5 5 0 0 1 0 10H14a5 5 0 0 1 0-10z" fill="{SUN}"/>'
                f'<path d="M52 49v31h16V49" fill="{SUN2}" stroke-width="2.6"/>'))


def truck(c):
    return (f'<path d="M-10 100h140" stroke="{INK}" stroke-width="3"/>'
            f'<path d="M-4 52h8M-6 64h12M-2 76h6" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>'
            + g(f'<rect x="10" y="30" width="64" height="58" rx="3" fill="#fff"/>'
                f'<path d="M74 50h20c4 0 6 2 8 5l8 12c1 2 2 4 2 6v15H74z" fill="{BLUE}"/><path d="M80 56h12l7 11H80z" fill="{SOFT2}" stroke-width="2.6"/>'
                f'<path d="M30 46h24v22H30z" fill="{WOOD}" stroke-width="2.6"/><path d="M42 46v8" fill="none" stroke-width="2.6"/>'
                f'<circle cx="30" cy="90" r="11" fill="{DARK}"/><circle cx="92" cy="90" r="11" fill="{DARK}"/>')
            + f'<rect x="106" y="74" width="6" height="5" rx="1" fill="{SUN}"/>'
            + f'<circle cx="30" cy="90" r="4.5" fill="{STEEL}"/><circle cx="92" cy="90" r="4.5" fill="{STEEL}"/>')


def bell(c):
    return (f'<path d="M26 38l-7-7M54 30v-9M82 38l7-7" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>'
            + g(f'<path d="M54 52v6" fill="none" stroke-width="4"/><circle cx="54" cy="48" r="5.5" fill="{SUN2}"/>'
                f'<path d="M20 86a34 34 0 0 1 68 0z" fill="{SUN}"/><path d="M10 86h88a4 4 0 0 1 4 4v6H6v-6a4 4 0 0 1 4-4z" fill="{DARK}"/>')
            + f'<path d="M32 76a24 24 0 0 1 12-16" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>'
            + f'<g transform="rotate(12 100 60)">' + g(f'<path d="M92 44h16a3 3 0 0 1 3 3v22l-11 9-11-9V47a3 3 0 0 1 3-3z" fill="{BLUE}"/>', 2.6)
            + f'<circle cx="100" cy="52" r="3" fill="#fff" stroke="{INK}" stroke-width="2"/></g>')


def shop(c):
    w = 104 / 6
    bands = ''.join(f'<path d="M{8 + i * w:.1f} 26h{w:.1f}v14a{w / 2:.1f} {w / 2:.1f} 0 0 1-{w:.1f} 0z" fill="{HOT if i % 2 == 0 else "#fff"}"/>' for i in range(6))
    return (f'<path d="M-10 108h140" stroke="{INK}" stroke-width="3"/>'
            + g(f'<rect x="14" y="38" width="92" height="70" fill="#fff"/>'
                f'<rect x="64" y="60" width="28" height="48" fill="{BLUE}"/><rect x="70" y="66" width="16" height="14" rx="1" fill="{SOFT2}" stroke-width="2.4"/>'
                f'<rect x="24" y="60" width="30" height="28" rx="1" fill="{SOFT2}"/><path d="M24 76h30" fill="none" stroke-width="2.4"/>'
                f'<rect x="34" y="8" width="52" height="14" rx="3" fill="{WOOD}"/>' + bands, 2.6)
            + f'<path d="M46 15h28" stroke="{INK}" stroke-width="3" stroke-linecap="round" opacity=".4"/>'
            + f'<circle cx="87" cy="86" r="2" fill="{INK}"/>'
            + g(f'<circle cx="32" cy="70" r="4" fill="{HOT}"/><circle cx="42" cy="70" r="4" fill="{SUN}"/><rect x="29" y="78" width="7" height="10" rx="1" fill="{GRASS}"/><rect x="40" y="80" width="7" height="8" rx="1" fill="{SUN2}"/>', 2))


def bigstar(c):
    return (f'<path d="{star(58, 60, 44, 20)}" fill="{SUN}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
            + f'<path d="{heart(94, 94, 26)}" fill="{HOT}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
            + sparkle(20, 26, 8, HOT) + sparkle(100, 24, 6, BLUE) + sparkle(18, 96, 5, BLUE))


# ---------- the icons of the categories (a generated topic's stamp: its icon, its name set in type by the page) ----------
# Each is drawn in a 60 x 60 box.
def i_history(c):
    return g(f'<rect x="10" y="3" width="40" height="7" rx="2" fill="{WOOD}"/><rect x="10" y="50" width="40" height="7" rx="2" fill="{WOOD}"/>'
             f'<path d="M15 10c0 12 9 15 13 20-4 5-13 8-13 20h30c0-12-9-15-13-20 4-5 13-8 13-20z" fill="{SOFT}"/>', 3.2) + \
        (f'<path d="M20 15h20c-2 6-7 9-10 11-3-2-8-5-10-11zM18 47c1-6 6-9 12-10 6 1 11 4 12 10z" fill="{SUN}"/>'
         f'<path d="M30 28v11" stroke="{SUN2}" stroke-width="2.4" stroke-linecap="round"/>')


def i_science(c):
    return (sparkle(9, 11, 6, SUN2) + sparkle(52, 50, 4, BLUE)
            + f'<g transform="rotate(38 30 30)">'
            + g(f'<path d="M24 47c0 8 6 12 6 12s6-4 6-12z" fill="{SUN}"/><path d="M30 3c10 9 13 24 11 44H19c-2-20 1-35 11-44z" fill="#fff"/>'
                f'<path d="M19 34l-8 14 8-2zM41 34l8 14-8-2z" fill="{HOT}"/><circle cx="30" cy="22" r="5" fill="{SOFT2}"/>', 3)
            + '</g>')


def i_music(c):
    return (f'<path d="M20 46V14l28-7v32" fill="none" stroke="{INK}" stroke-width="3.6" stroke-linejoin="round"/>'
            f'<path d="M20 13l28-7v8l-28 7z" fill="{INK}"/>'
            + g(f'<ellipse cx="13" cy="47" rx="8" ry="6" transform="rotate(-18 13 47)" fill="{BLUE}"/><ellipse cx="41" cy="40" rx="8" ry="6" transform="rotate(-18 41 40)" fill="{BLUE}"/>', 3))


def i_animals(c):
    return g(f'<path d="M30 56c-10 0-17-5-17-12 0-8 9-16 17-16s17 8 17 16c0 7-7 12-17 12z" fill="{WOOD}"/>'
             f'<ellipse cx="9" cy="26" rx="5.5" ry="7.5" transform="rotate(-20 9 26)" fill="{WOOD}"/><ellipse cx="21" cy="13" rx="5.5" ry="7.5" transform="rotate(-8 21 13)" fill="{WOOD}"/>'
             f'<ellipse cx="39" cy="13" rx="5.5" ry="7.5" transform="rotate(8 39 13)" fill="{WOOD}"/><ellipse cx="51" cy="26" rx="5.5" ry="7.5" transform="rotate(20 51 26)" fill="{WOOD}"/>', 3)


def i_food(c):
    return (g(f'<circle cx="30" cy="31" r="17" fill="#fff"/><circle cx="30" cy="31" r="10" fill="none" stroke-width="2" opacity=".45"/>', 3)
            + g(f'<path d="M4 6v12c0 3 2 5 4 5s4-2 4-5V6M8 6v11M8 23v31" fill="none"/>'
                f'<path d="M52 5c-5 4-7 14-7 22h7z" fill="{STEEL}"/><path d="M52 27v27" fill="none" stroke-width="4"/>', 3))


def i_work(c):
    return g(f'<path d="M22 17v-5a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v5" fill="none" stroke-width="3.4"/>'
             f'<rect x="5" y="17" width="50" height="36" rx="5" fill="{BROWN}"/><path d="M5 31h50" fill="none"/>'
             f'<rect x="25" y="26" width="10" height="10" rx="2" fill="{SUN}"/>', 3)


def i_tech(c):
    return (g(f'<rect x="8" y="7" width="44" height="31" rx="3" fill="{BLUE}"/><path d="M2 42h56l-4 8H6z" fill="{SOFT2}"/>', 3)
            + f'<path d="M14 31l8-8 7 4 9-10 8-4" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>')


def i_travel(c):
    return (g(f'<path d="M23 15V8h14v7" fill="none" stroke-width="3.4"/><rect x="12" y="15" width="36" height="37" rx="5" fill="{HOT}"/>'
              f'<circle cx="19" cy="55" r="3" fill="{INK}"/><circle cx="41" cy="55" r="3" fill="{INK}"/>', 3)
            + f'<path d="M23 21v25M37 21v25" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".7"/>')


def i_sport(c):
    return g(f'<circle cx="30" cy="30" r="24" fill="{SUN2}"/>'
             f'<path d="M30 6v48M6 30h48M13 13c8 8 8 26 0 34M47 13c-8 8-8 26 0 34" fill="none" stroke-width="2.6"/>', 3)


def i_family(c):
    return g(f'<path d="M2 58c0-11 7-18 16-18s16 7 16 18z" fill="{BLUE}"/><circle cx="18" cy="28" r="9" fill="{WOOD}"/>'
             f'<path d="M26 58c0-11 7-18 16-18s16 7 16 18z" fill="{HOT}"/><circle cx="42" cy="27" r="9" fill="{CORAL}"/>'
             f'<path d="M17 60c0-8 6-13 13-13s13 5 13 13z" fill="{SUN}"/><circle cx="30" cy="39" r="7" fill="{WOOD}"/>', 2.8)


def i_home(c):
    return g(f'<rect x="39" y="8" width="7" height="14" fill="{HOT}"/><rect x="10" y="27" width="40" height="28" fill="#fff"/>'
             f'<path d="M3 30L30 7l27 23z" fill="{HOT}"/><rect x="25" y="37" width="10" height="18" fill="{BLUE}"/><rect x="39" y="34" width="7" height="7" fill="{SUN}" stroke-width="2.4"/>', 3)


def i_health(c):
    return (f'<path d="{heart(30, 32, 54)}" fill="{HOT}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
            f'<path d="M7 32h10l4-8 6 16 5-12 3 4h17" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>')


def i_arts(c):
    return (g(f'<path d="M30 5C15 5 4 15 4 29s10 25 24 25c5 0 7-3 7-6s-3-4-3-7 3-5 6-5h7c8 0 12-5 12-11C57 13 45 5 30 5z" fill="{WOOD}"/>'
              f'<circle cx="17" cy="22" r="4" fill="{HOT}" stroke-width="2.2"/><circle cx="29" cy="15" r="4" fill="{SUN}" stroke-width="2.2"/>'
              f'<circle cx="41" cy="18" r="4" fill="{BLUE}" stroke-width="2.2"/><circle cx="15" cy="35" r="4" fill="{GRASS}" stroke-width="2.2"/>', 3)
            + f'<path d="M42 54L58 30" stroke="{INK}" stroke-width="6" stroke-linecap="round"/><path d="M42 54l-3 5 6-2z" fill="{INK}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>')


def i_nature(c):
    return g(f'<circle cx="44" cy="16" r="9" fill="{SUN}"/><path d="M2 55L22 21l12 18 8-10 16 26z" fill="{GRASS}"/>'
             f'<path d="M22 21l-6 10 4 2 3-3 4 3 2-3z" fill="#fff" stroke-width="2.4"/>', 3)


def i_general(c):
    return f'<path d="{star(28, 33, 26, 12)}" fill="{SUN}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>' + sparkle(51, 10, 7, HOT)


# ---------- the special stamps: a moment («ME PASÓ», each with its keepsake's own picture), the built classes ----------
def question_bulb(c):
    return (g(f'<path d="M-18 26h46a8 8 0 0 1 8 8v28a8 8 0 0 1-8 8H6l-14 12V70h-10a8 8 0 0 1-8-8V34a8 8 0 0 1 8-8z" fill="#fff"/>', 3)
            + f'<path d="{c.F.path("?", 40, 5, 63, 0, "middle")}" fill="{BLUE}"/>'
            + f'<path d="M70 18l-7-6M122 18l7-6M64 40h-9M128 40h9" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>'
            + g(f'<path d="M96 14c-16 0-27 12-27 26 0 10 6 16 10 22 2 3 3 6 3 10h28c0-4 1-7 3-10 4-6 10-12 10-22 0-14-11-26-27-26z" fill="{SUN}"/>'
                f'<rect x="82" y="74" width="28" height="7" rx="2" fill="{STEEL}"/><rect x="84" y="82" width="24" height="7" rx="2" fill="{STEEL}"/>'
                f'<path d="M89 90h14l-3 6h-8z" fill="{DARK}"/><path d="M88 58l4-10 4 10 4-10 4 10M88 58v16M104 58v16" fill="none" stroke-width="2.2"/>')
            + f'<path d="M80 34a16 16 0 0 1 8-10" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" opacity=".85"/>')


def clapper(c):
    stripes = lambda y: ''.join(f'M{14 + i * 17} {y}h9l-6 12h-9z' for i in range(6))
    return (f'<g transform="translate(0 8)">' + g(f'<rect x="10" y="50" width="100" height="56" rx="4" fill="{NIGHT}"/>')
            + f'<path d="M10 70h100M60 70v36M20 88h28M70 88h28" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>'
            + g(f'<rect x="10" y="38" width="100" height="12" fill="#fff"/>', 3) + f'<path d="{stripes(38)}" fill="{INK}"/>'
            + f'<g transform="rotate(-14 10 38)">' + g(f'<rect x="10" y="26" width="100" height="12" fill="#fff"/>', 3)
            + f'<path d="{stripes(26)}" fill="{INK}"/></g>'
            + f'<circle cx="12" cy="38" r="3.4" fill="{STEEL}" stroke="{INK}" stroke-width="2"/></g>')


def mugs(c):
    dots = lambda x, y: ''.join(f'<circle cx="{x + d}" cy="{y}" r="2.6" fill="{INK}"/>' for d in (-7, 0, 7))
    return (f'<path d="M8 50c-4-4 4-7 0-12M18 50c-4-4 4-7 0-12M102 50c-4-4 4-7 0-12M112 50c-4-4 4-7 0-12" fill="none" stroke="{INK}" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>'
            + g(f'<path d="M-4 66h-5a7 7 0 0 0 0 14h5M124 66h5a7 7 0 0 1 0 14h-5" fill="none" stroke-width="3.4"/>'
                f'<path d="M-4 56h34v32c0 7-5 12-12 12H8c-7 0-12-5-12-12z" fill="{SUN}"/><path d="M90 56h34v32c0 7-5 12-12 12h-10c-7 0-12-5-12-12z" fill="{BLUE}"/>'
                f'<path d="M30 14h26a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H40l-9 8v-8h-1a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6z" fill="#fff"/>'
                f'<path d="M64 36h26a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6h-1v8l-9-8H64a6 6 0 0 1-6-6V42a6 6 0 0 1 6-6z" fill="{SUN}"/>')
            + dots(43, 27) + dots(77, 49))


def night(c):
    stars = ''.join(sparkle(x, y, r, '#fff') for x, y, r in ((-14, 26, 6), (18, 92, 3.5), (112, 22, 5), (136, 66, 6), (100, 100, 3.5), (28, 30, 3.5), (-22, 80, 3.5), (146, 30, 3)))
    return (f'<rect x="-40" y="-10" width="200" height="140" fill="{NIGHT}"/>' + stars
            + f'<path d="M132 36l-28 16" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".7"/>' + sparkle(134, 35, 5, SUN)
            + f'<path d="M64 20a36 36 0 1 0 32 54 29 29 0 1 1-32-54z" fill="{SUN}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
            + f'<path d="M-40 124c30-22 60-22 90-10 30-14 70-14 110 6v30H-40z" fill="{DARK}"/>')


def starglasses(c):
    return (f'<path d="{c.F.path("HA HA", 26, 60, 34, 2, "middle")}" fill="{INK}"/>'
            + f'<g transform="rotate(-5 60 74)">'
            + g(f'<path d="M10 66l-18-8M110 66l18-8M50 70q10-8 20 0" fill="none" stroke-width="3.4"/>'
                f'<path d="{star(32, 74, 27, 13)}" fill="{SUN}"/><path d="{star(88, 74, 27, 13)}" fill="{SUN}"/>'
                f'<path d="{star(32, 75, 15, 7)}" fill="{SOFT2}" stroke-width="2.4"/><path d="{star(88, 75, 15, 7)}" fill="{SOFT2}" stroke-width="2.4"/>')
            + '</g>')


def cards(c):
    front = f'<path d="M44 52h32M44 62h32M44 72h22" stroke="{INK}" stroke-width="2.6" stroke-linecap="round" opacity=".45"/>'
    return (g(f'<rect x="34" y="28" width="52" height="68" rx="5" fill="{SOFT2}" transform="rotate(-14 60 62)"/>'
              f'<rect x="34" y="28" width="52" height="68" rx="5" fill="{SUN}" transform="rotate(8 60 62)"/>'
              f'<rect x="34" y="30" width="52" height="68" rx="5" fill="#fff"/>') + front
            + g(f'<circle cx="88" cy="94" r="19" fill="#fff"/>', 3)
            + f'<path d="M98 90a11 11 0 1 1-4-9" fill="none" stroke="{BLUE}" stroke-width="5" stroke-linecap="round"/>'
            + f'<path d="M88 74l10 5-8 7z" fill="{BLUE}" stroke="{BLUE}" stroke-width="2" stroke-linejoin="round"/>')


def stopwatch(c):
    return (g(f'<rect x="51" y="8" width="18" height="8" rx="2" fill="{BLUE}"/><rect x="56" y="16" width="8" height="7" fill="{STEEL}"/>'
              f'<path d="M86 24l8-8 6 6-8 8z" fill="{BLUE}"/><circle cx="60" cy="66" r="42" fill="{BLUE}"/>'
              f'<circle cx="60" cy="66" r="33" fill="#fff" stroke-width="2.4"/>')
            + f'<path d="M60 66V35a31 31 0 1 1-31 31z" fill="{SUN}"/>'
            + f'<path d="M60 36v6M90 66h-6M60 96v-6M30 66h6" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>'
            + f'<path d="M60 66H34" stroke="{INK}" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="66" r="4" fill="{INK}"/>'
            + f'<circle cx="60" cy="66" r="33" fill="none" stroke="{INK}" stroke-width="2.4"/>')


# ---------- a week completed: one picture per week, after the week's name (L.UNIT_NAMES) ----------
def notebook(c):
    rings = ''.join(f'<circle cx="60" cy="{y}" r="4" fill="none"/>' for y in range(40, 101, 10))
    return (g(f'<path d="M10 32c13-4 30-4 46 0v72c-16-4-33-4-46 0zM64 32c16-4 33-4 46 0v72c-13-4-30-4-46 0z" fill="#fff"/>')
            + f'<path d="M18 50h30M18 60h30M18 70h22M72 50h30M72 60h24" stroke="{INK}" stroke-width="2.4" stroke-linecap="round" opacity=".4"/>'
            + f'<path d="{heart(92, 82, 15)}" fill="{HOT}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>'
            + g(rings, 2.6)
            + f'<g transform="translate(22 104) rotate(-38)">'
            + g(f'<rect x="0" y="-5" width="44" height="10" fill="{SUN}"/><path d="M44-5l11 5-11 5z" fill="{WOOD}"/><rect x="-9" y="-5" width="9" height="10" rx="2" fill="{HOT}"/>', 2.6)
            + f'<path d="M51.5-1.6L55 0l-3.5 1.6z" fill="{INK}"/></g>')


def tincans(c):
    def can(x, y, ang, band):
        return (f'<g transform="translate({x} {y}) rotate({ang})">'
                + g(f'<path d="M-15-22v44a15 6 0 0 0 30 0v-44z" fill="{STEEL}"/><path d="M-15-6h30v16h-30z" fill="{band}" stroke-width="2.4"/>'
                    f'<ellipse cx="0" cy="-22" rx="15" ry="6" fill="{DARK}"/>')
                + f'<path d="M-10 18v-2M10 18v-2" stroke="{INK}" stroke-width="2" stroke-linecap="round" opacity=".4"/></g>')
    return (f'<path d="M28 92c20 14 44 14 64 0" fill="none" stroke="{INK}" stroke-width="2.2" stroke-linecap="round"/>'
            + can(24, 70, -28, SUN) + can(96, 70, 28, BLUE)
            + f'<path d="M6 30q6-8 14-8M14 40q4-5 10-5M114 30q-6-8-14-8M106 40q-4-5-10-5" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>')


def wallclock(c):
    ticks = ''
    for h in (1, 2, 4, 5, 7, 8, 10, 11):
        a = math.radians(h * 30)
        ticks += f'M{60 + 33 * math.sin(a):.1f} {62 - 33 * math.cos(a):.1f}L{60 + 37 * math.sin(a):.1f} {62 - 37 * math.cos(a):.1f}'
    nums_ = ''.join(f'<path d="{c.F.path(t, 15, x, y, 0, "middle")}" fill="{INK}"/>' for t, x, y in (('12', 60, 40), ('3', 89, 67), ('6', 60, 95), ('9', 31, 67)))
    return (g(f'<circle cx="60" cy="62" r="49" fill="{BLUE}"/><circle cx="60" cy="62" r="41" fill="#fff" stroke-width="2.4"/>')
            + f'<path d="{ticks}" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/>' + nums_
            + f'<path d="M60 62L45 53" stroke="{INK}" stroke-width="4.4" stroke-linecap="round"/><path d="M60 62L83 48" stroke="{INK}" stroke-width="3.2" stroke-linecap="round"/>'
            + f'<circle cx="60" cy="62" r="4.4" fill="{SUN}" stroke="{INK}" stroke-width="2.2"/>')


def hats(c):
    return (g(f'<rect x="4" y="36" width="112" height="8" rx="2" fill="{WOOD}"/><path d="M26 44v8M60 44v8M94 44v8" fill="none" stroke-width="3.4"/>')
            + g(f'<path d="M15 76c-6-2-7-11-1-14 0-7 8-10 13-6 3-5 11-5 13 1 6-2 11 4 8 10 4 3 3 9-2 9z" fill="#fff"/>'
                f'<rect x="14" y="74" width="24" height="13" rx="2" fill="#fff"/>'
                f'<path d="M44 80c0-13 7-22 16-22s16 9 16 22z" fill="{SUN}"/><path d="M38 79h44a3.5 3.5 0 0 1 0 7H38a3.5 3.5 0 0 1 0-7z" fill="{SUN}"/>'
                f'<path d="M55 59v20h10V59" fill="{SUN2}" stroke-width="2.4"/>'
                f'<path d="M80 78c0-12 6-20 14-20s14 8 14 20z" fill="{BLUE}"/><path d="M104 76h12a3.5 3.5 0 0 1 0 7h-14z" fill="{BLUE}"/>')
            + f'<circle cx="94" cy="57" r="2.6" fill="{INK}"/>'
            + f'<path d="M24 66c2-2 5-2 7 0M88 66l6-6 6 6" fill="none" stroke="{INK}" stroke-width="2" stroke-linecap="round" opacity=".4"/>')


def dayarc(c):
    return (f'<path d="M18 86C22 22 98 22 102 86" fill="none" stroke="{INK}" stroke-width="3.4" stroke-linecap="round" stroke-dasharray=".5 8"/>'
            + sparkle(60, 30, 6, SUN2)
            + g(f'<path d="M-10 92c30-8 60-8 140 0v34H-10z" fill="{GRASS}"/><circle cx="20" cy="78" r="13" fill="{SUN}"/>'
                f'<path d="M104 62a15 15 0 1 0 12 24 12 12 0 1 1-12-24z" fill="{SOFT2}"/>')
            + f'<path d="M20 58v-5M4 62l-4-3M36 62l4-3" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>')


def phone(c):
    return (f'<path d="M30 42q-7 12 0 24M21 36q-11 18 0 36M90 42q7 12 0 24M99 36q11 18 0 36" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>'
            + g(f'<rect x="38" y="12" width="44" height="90" rx="9" fill="{DARK}"/><rect x="43" y="22" width="34" height="64" rx="3" fill="{BLUE}" stroke-width="2"/>')
            + f'<path d="M54 17h12M53 95h14" stroke="{STEEL}" stroke-width="2.6" stroke-linecap="round"/>'
            + g(f'<circle cx="60" cy="42" r="9" fill="#fff"/>', 2.4)
            + f'<path d="M52 58h16" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>'
            + g(f'<circle cx="51" cy="74" r="5" fill="{GRASS}"/><circle cx="69" cy="74" r="5" fill="{HOT}"/>', 2.2))


def coffee_coin(c):
    return (f'<path d="M58 16c-4-4 4-7 0-12" fill="none" stroke="{INK}" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>'
            + g(f'<path d="M36 34h42l-6 72H42z" fill="#fff"/><path d="M38 56h38l-2 24H40z" fill="{WOOD}" stroke-width="2.6"/>'
                f'<path d="M50 26v-4h14v4M32 26h50a2 2 0 0 1 2 2v6H30v-6a2 2 0 0 1 2-2z" fill="{BLUE}"/>'
                f'<circle cx="94" cy="94" r="15" fill="{SUN}"/><circle cx="94" cy="94" r="10" fill="none" stroke-width="2" opacity=".5"/>')
            + f'<path d="{star(94, 94, 6, 2.6)}" fill="{INK}"/>')


def photos(c):
    return (f'<g transform="rotate(-9 38 54)">' + g(f'<rect x="12" y="22" width="52" height="64" rx="2" fill="#fff"/><rect x="17" y="27" width="42" height="40" fill="{SKY}" stroke-width="2"/>')
            + f'<circle cx="47" cy="38" r="6" fill="{SUN}" stroke="{INK}" stroke-width="2"/>'
            + f'<path d="M18 54c6-3 10 3 16 0s10-3 16 0 6 3 8 1v11H18z" fill="{BLUE}"/><rect x="17" y="27" width="42" height="40" fill="none" stroke="{INK}" stroke-width="2"/></g>'
            + f'<g transform="rotate(8 82 70)">' + g(f'<rect x="56" y="38" width="52" height="64" rx="2" fill="#fff"/><rect x="61" y="43" width="42" height="40" fill="{TGREEN}" stroke-width="2"/>')
            + f'<path d="M62 73c10-8 22-10 40-4v13H62z" fill="{GRASS}"/><rect x="79" y="56" width="4" height="12" fill="{BROWN}"/>'
            + f'<circle cx="81" cy="53" r="8" fill="{GRASS2}" stroke="{INK}" stroke-width="2"/><rect x="61" y="43" width="42" height="40" fill="none" stroke="{INK}" stroke-width="2"/></g>')


def feel_think(c):
    cloud_ = 'M64 26c4-9 18-11 23-3 8-5 20 1 19 11 8 3 9 15 1 18 1 8-9 13-16 9-5 7-18 7-22-1-9 2-17-6-13-14-8-5-4-17 6-16 0-2 1-3 2-4z'
    return (g(f'<path d="{cloud_}" fill="#fff"/><circle cx="56" cy="62" r="5" fill="#fff" stroke-width="2.4"/><circle cx="47" cy="71" r="3.4" fill="#fff" stroke-width="2.2"/>')
            + f'<circle cx="74" cy="38" r="3" fill="{INK}"/><circle cx="85" cy="38" r="3" fill="{INK}"/><circle cx="96" cy="38" r="3" fill="{INK}"/>'
            + f'<path d="{heart(34, 84, 46)}" fill="{HOT}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
            + f'<path d="M20 76a10 10 0 0 1 6-8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>')


def summit(c):
    trail = 'M34 126c4-12 20-14 18-26-2-8 6-14 2-24-2-6 2-10 0-16'
    return (g(f'<circle cx="94" cy="26" r="11" fill="{SUN}"/><path d="M50 120L84 50l44 70z" fill="{LGRASS}"/>'
              f'<path d="M-14 122L46 30l66 92z" fill="{GRASS}"/><path d="M46 30l-11 17 5 4 6-6 6 6 5-4z" fill="#fff" stroke-width="2.4"/>')
            + f'<path d="{trail}" fill="none" stroke="{INK}" stroke-width="9" stroke-linecap="round"/><path d="{trail}" fill="none" stroke="{CREAM}" stroke-width="4.4" stroke-linecap="round"/>'
            + g(f'<path d="M46 30V8" fill="none"/><path d="M46 8l16 5-16 5z" fill="{HOT}"/>'))

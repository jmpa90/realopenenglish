"""The owner's metrics page (GET /api/admin/metrics): the daily counters of backend/metrics.py as charts.

Rendered here as HTML with inline SVG: no script, no third party, nothing public (the route checks the owner's
session first). Every chart has its numbers in a table under "Ver los números", a title per mark for hover, and
one colour per series; design D's type and inks (docs/design-applied.md). Pure functions: tests/fixtures render it.

  model(data, today, days, by, spend_usd, cap_usd, ready) -> dict     (data: {"YYYY-MM-DD": {counter: n}})
  render(model) -> str
"""
import datetime
import html

MONTHS = ("ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic")
RANGES = (7, 30, 90, 365)
FUNNEL = [("open|ret=new", "Llegaron por primera vez"), ("milestone|m=first_start", "Empezaron la clase 1"),
          ("milestone|m=first_class", "Terminaron la clase 1"), ("milestone|m=back_next_day", "Volvieron al día siguiente"),
          ("milestone|m=week2", "Llegaron a la semana 2"), ("milestone|m=week4", "Llegaron a la semana 4"),
          ("milestone|m=week8", "Llegaron a la semana 8"), ("milestone|m=week12", "Llegaron a la semana 12")]
COHORT_COLS = [("first_class", "Clase 1"), ("back_next_day", "Día siguiente"), ("week2", "Sem. 2"), ("week4", "Sem. 4"),
               ("week8", "Sem. 8"), ("week12", "Sem. 12")]
DEVICES = {"android_phone": "Teléfono Android", "iphone": "iPhone", "android_tablet": "Tablet Android", "ipad": "iPad",
           "desktop": "Computador", "other": "Otro"}
STEPS = {"hunt": "¿Escuchaste alguna?", "intro": "Inicio de la clase", "words0": "Palabras anteriores", "recall": "Recuerda",
         "confirm": "Confirmar lo que dijo", "learnerG": "¿Cansado o cansada?", "slot": "Pregunta personal",
         "gender": "Él o ella", "try": "Inténtalo primero", "phrase": "Frase nueva", "tip": "Fíjate", "sound": "Sonido",
         "ex": "Ejercicio", "talk": "Conversación", "chat": "Arma la conversación", "askBack": "Pregúntame tú", "hear": "Escucha a alguien",
         "ext": "¿Dos frases más?", "listenIntro": "Repaso: escuchar", "listen": "Repaso: escuchar una frase",
         "minute": "Tu minuto", "end": "Pantalla final", "other": "Otro"}
GEN_STATES = {"queued": "En cola", "running": "Escribiéndose", "ready": "Publicado", "declined": "No corresponde",
              "failed": "Falló", "failed-review": "No pasó la revisión", "capped": "Tope del mes", "withdrawn": "Retirado",
              "rejected": "Texto rechazado", "busy": "Demasiadas seguidas"}
C1, C2 = "#3e63dd", "#d5662f"   # categorical slots 1 and 2, validated against white (dataviz validator, light)
TOPIC_ROWS = 40                 # rows of the topics chart at most; past them, one row adds up the rest


# ---------- numbers ----------
def _d(s):
    return datetime.date.fromisoformat(s)


def _label(day):
    return f"{day.day} {MONTHS[day.month - 1]}"


def window(today, days):
    t = _d(today)
    return [(t - datetime.timedelta(days=k)).isoformat() for k in range(days - 1, -1, -1)]


def total(data, days, attr):
    return sum(data.get(d, {}).get(attr, 0) for d in days)


def by_value(data, days, prefix):
    """{value: sum} of the counters "prefix=value" (and nothing after it)."""
    out = {}
    for d in days:
        for k, n in data.get(d, {}).items():
            if k.startswith(prefix + "=") and "|" not in k[len(prefix) + 1:]:
                v = k[len(prefix) + 1:]
                out[v] = out.get(v, 0) + n
    return out


def buckets(days, by):
    """[(label, [days])]: each day, or ISO weeks (a partial first and last week keep their days)."""
    if by != "week":
        return [(_label(_d(d)), [d]) for d in days]
    out = []
    for d in days:
        y, w, _ = _d(d).isocalendar()
        if not out or out[-1][0] != (y, w):
            out.append(((y, w), []))
        out[-1][1].append(d)
    return [(f"sem. {_label(_d(ds[0]))}" + (" (incompleta)" if len(ds) < 7 else ""), ds) for _, ds in out]


def model(data, today, days=30, by="day", spend_usd=0.0, cap_usd=50.0, ready=True, demo=False):
    days = days if days in RANGES else 30
    by = by if by in ("day", "week") else "day"
    span = window(today, days)
    bk = buckets(span, by)
    seq = lambda attr, scale=1: [(lab, total(data, ds, attr) / scale) for lab, ds in bk]   # noqa: E731
    funnel = [(label, total(data, span, attr)) for attr, label in FUNNEL]
    starts, dones = by_value(data, span, "class_start|topic"), by_value(data, span, "class_done|topic")
    topics = sorted(((t, dones.get(t, 0), starts.get(t, 0)) for t in set(starts) | set(dones)), key=lambda x: (-x[1], x[0]))
    if len(topics) > TOPIC_ROWS:   # days counted before topics were a closed list (tester sec, S-5) stay readable
        rest = topics[TOPIC_ROWS - 1:]
        topics = topics[:TOPIC_ROWS - 1] + [(f"otros ({len(rest)})", sum(x[1] for x in rest), sum(x[2] for x in rest))]
    every = sorted(data)   # cohorts use every loaded day: a milestone comes weeks after the cohort's first day
    cohorts = {}
    for d in every:
        for k, n in data[d].items():
            parts = k.split("|")
            if len(parts) == 3 and parts[0] == "milestone" and parts[2].startswith("cohort="):
                c = cohorts.setdefault(parts[2][7:], {})
                c[parts[1][2:]] = c.get(parts[1][2:], 0) + n
    cohort_rows = [(c, cohorts[c]) for c in sorted(cohorts, reverse=True) if cohorts[c].get("first_start")][:12]
    left = by_value(data, span, "left|step")
    gen_req = by_value(data, span, "gen_req|state")
    gen_out = by_value(data, span, "gen_out|state")
    return {
        "today": today, "days": days, "by": by, "ready": ready, "demo": demo, "has_data": any(data.get(d) for d in span),
        "tiles": {"new": total(data, span, "open|ret=new"), "started": total(data, span, "milestone|m=first_start"),
                  "class1": total(data, span, "milestone|m=first_class"),
                  "back": total(data, span, "milestone|m=back_next_day"), "handoff": total(data, span, "handoff"),
                  "pwa": total(data, span, "pwa_install"), "opens": total(data, span, "open"),
                  "app_opens": total(data, span, "open|app=1")},
        "activity": [("Abrieron la página (un teléfono cuenta una vez al día)", C1, seq("open")),
                     ("Clases terminadas", C2, seq("class_done"))],
        "funnel": funnel,
        "topics": topics,
        "devices": sorted(by_value(data, span, "open|dev").items(), key=lambda x: (-x[1], x[0])),
        "returning": [(k, by_value(data, span, "open|ret").get(k, 0)) for k in ("new", "d1", "d2_6", "d7_29", "d30")],
        "left": sorted(left.items(), key=lambda x: (-x[1], x[0])),
        "class_starts": total(data, span, "class_start"), "class_dones": total(data, span, "class_done"),
        "lefts": total(data, span, "left"),
        "cohorts": cohort_rows,
        "gen": {"req": sorted(gen_req.items(), key=lambda x: -x[1]), "out": sorted(gen_out.items(), key=lambda x: -x[1]),
                "usd": seq("gen_usd_e4", 10000), "usd_range": total(data, span, "gen_usd_e4") / 10000,
                "month": spend_usd, "cap": cap_usd},
    }


# ---------- marks ----------
e = lambda s: html.escape(str(s), quote=True)   # noqa: E731


def _num(n):
    n = round(n, 2) if isinstance(n, float) and n != int(n) else int(n)
    return f"{n:,}".replace(",", ".") if isinstance(n, int) else f"{n:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")


def _pct(a, b):
    return f"{round(100 * a / b)} %" if b else "—"


def _nice(top):
    if top <= 0:
        return 1, [0, 1]
    import math
    raw = top / 4
    mag = 10 ** math.floor(math.log10(raw))
    step = next(s * mag for s in (1, 2, 2.5, 5, 10) if s * mag >= raw)
    step = max(step, 1) if top >= 4 else step
    ticks, v = [], 0
    while v < top + step * 0.999:
        ticks.append(round(v, 6))
        v += step
    return ticks[-1], ticks


def _table(caption, head, rows):
    th = "".join(f"<th scope=col>{e(h)}</th>" for h in head)
    body = "".join("<tr>" + "".join((f"<th scope=row>{e(c)}</th>" if i == 0 else f"<td>{e(c)}</td>") for i, c in enumerate(r))
                   + "</tr>" for r in rows)
    return (f'<details class=nums><summary>Ver los números</summary><table><caption>{e(caption)}</caption>'
            f"<thead><tr>{th}</tr></thead><tbody>{body}</tbody></table></details>")


def line_chart(title, series, money=False):
    """One axis; 2 px lines, end dots with a surface ring, the last value labelled; a hover band per point."""
    W, H, L, R, T, B = 720, 240, 48, 96 if money else 64, 14, 30
    n = max(len(s[2]) for s in series)
    top, ticks = _nice(max([v for s in series for _, v in s[2]] + [0]))
    x = lambda i: L + (W - L - R) * (i / max(n - 1, 1))   # noqa: E731
    y = lambda v: T + (H - T - B) * (1 - v / top)          # noqa: E731
    fmt = (lambda v: "US$ " + _num(float(v))) if money else _num
    out = [f'<svg viewBox="0 0 {W} {H}" role=img aria-label="{e(title)}" class=chart>']
    for t in ticks:
        out.append(f'<line x1={L} x2={W - R} y1="{y(t):.1f}" y2="{y(t):.1f}" class=grid />'
                   f'<text x={L - 8} y="{y(t) + 4:.1f}" class=tick text-anchor=end>{e(fmt(t) if not money else _num(t))}</text>')
    labels = series[0][2]
    for i in sorted({0, n // 2, n - 1}):
        if i < len(labels):
            anchor = "start" if i == 0 else "end" if i == n - 1 else "middle"
            out.append(f'<text x="{x(i):.1f}" y={H - 8} class=tick text-anchor={anchor}>{e(labels[i][0])}</text>')
    for name, color, pts in series:
        d = " ".join(f"{'M' if i == 0 else 'L'}{x(i):.1f},{y(v):.1f}" for i, (_, v) in enumerate(pts))
        out.append(f'<path d="{d}" fill=none stroke="{color}" stroke-width=2 stroke-linejoin=round stroke-linecap=round />')
        if pts:
            lx, ly = x(len(pts) - 1), y(pts[-1][1])
            out.append(f'<circle cx="{lx:.1f}" cy="{ly:.1f}" r=4 fill="{color}" stroke="#fff" stroke-width=2 />'
                       f'<text x="{lx + 9:.1f}" y="{ly + 4:.1f}" class=val>{e(fmt(pts[-1][1]))}</text>')
    step = (W - L - R) / max(n - 1, 1)
    for i in range(n):
        tip = labels[i][0] + ": " + "; ".join(f"{s[0].split(' (')[0]} {fmt(s[2][i][1])}" for s in series)
        out.append(f'<rect x="{x(i) - step / 2:.1f}" y={T} width="{max(step, 4):.1f}" height={H - T - B} class=hit>'
                   f"<title>{e(tip)}</title></rect>")
    out.append("</svg>")
    legend = "" if len(series) < 2 else '<ul class=legend>' + "".join(
        f'<li><span class=key style="background:{c}"></span>{e(nm)}</li>' for nm, c, _ in series) + "</ul>"
    rows = [[labels[i][0]] + [fmt(s[2][i][1]) for s in series] for i in range(n)]
    return legend + '<div class=chartbox>' + "".join(out) + "</div>" + _table(title, ["Período"] + [s[0] for s in series], rows)


def bar_chart(title, rows, note=None, fmt=_num):
    """Ranked horizontal bars, one colour, in HTML so the text keeps its size on a phone: rows are
    (label, value[, sub-label]). 18 px bars, square at the baseline and rounded at the end, the value at the tip."""
    if not rows:
        return '<p class=empty>Sin datos en este período.</p>'
    top = max(r[1] for r in rows) or 1
    out = [f'<div class=bars role=img aria-label="{e(title)}">']
    for r in rows:
        sub = r[2] if len(r) > 2 and r[2] else ""
        share = r[1] / top
        out.append(f'<div class=brow title="{e(r[0])}: {e(fmt(r[1]))}{(" · " + e(sub)) if sub else ""}">'
                   f'<span class=blab>{e(r[0])}{f"<small>{e(sub)}</small>" if sub else ""}</span><span class=track>'
                   + (f'<span class=bar style="width:calc((100% - 4.5rem) * {share:.4f})"></span>' if r[1] > 0 else "")
                   + f'<span class=bval>{e(fmt(r[1]))}</span></span></div>')
    out.append("</div>")
    head = ["", "Cantidad"] + (["Detalle"] if any(len(r) > 2 for r in rows) else [])
    return ((f'<p class=note>{e(note)}</p>' if note else "") + "".join(out)
            + _table(title, head, [[r[0], fmt(r[1])] + ([r[2]] if len(r) > 2 else []) for r in rows]))


def _tile(label, value, sub="", hero=False):
    return (f'<div class="tile{" hero" if hero else ""}"><p class=tl>{e(label)}</p><p class=tv>{e(value)}</p>'
            + (f'<p class=ts>{e(sub)}</p>' if sub else "") + "</div>")


def cohort_table(rows):
    if not rows:
        return '<p class=empty>Todavía no hay grupos: aparecen cuando alguien empieza la clase 1.</p>'
    head = "".join(f"<th scope=col>{e(h)}</th>" for h in ["Semana en que empezaron", "Empezaron"] + [c[1] for c in COHORT_COLS])
    body = []
    for c, v in rows:
        base = v.get("first_start", 0)
        cells = []
        for key, _ in COHORT_COLS:
            n = v.get(key, 0)
            share = n / base if base else 0
            # One hue, light to dark (sequential); the number is always printed, so colour never carries it alone.
            bg = f"rgba(62,99,221,{0.08 + 0.5 * min(share, 1):.2f})"
            ink = "#fff" if share > 0.75 else "#1f2d5c"
            cells.append(f'<td style="background:{bg};color:{ink}" title="{e(c)}: {n} de {base}">{_pct(n, base)}'
                         f'<span class=n>{n}</span></td>')
        body.append(f"<tr><th scope=row>{e(c)}</th><td>{base}</td>{''.join(cells)}</tr>")
    return (f'<div class=scroll><table class=cohort><caption>Qué parte de cada grupo llegó a cada punto</caption>'
            f"<thead><tr>{head}</tr></thead><tbody>{''.join(body)}</tbody></table></div>")


# ---------- the page ----------
CSS = """
@font-face{font-family:"Bricolage Grotesque";src:url("/assets/fonts/bricolage-grotesque-wght.woff2") format("woff2");font-weight:600 800;font-display:swap}
@font-face{font-family:"Lexend";src:url("/assets/fonts/lexend-wght.woff2") format("woff2");font-weight:400 600;font-display:swap}
:root{--page:#fffcf8;--sheet:#fff;--ink:#1f2d5c;--ink-2:#555a63;--rule:#e6e0d8;--primary:#3e63dd;--soft:#eef3ff;--coral:#c2290c}
*{box-sizing:border-box}body{margin:0;background:var(--page);color:var(--ink);font:400 1rem/1.5 Lexend,system-ui,sans-serif}
main{max-width:64rem;margin:0 auto;padding:1.25rem}h1,h2{font-family:"Bricolage Grotesque",system-ui,sans-serif;font-weight:700;line-height:1.2}
h1{font-size:2rem;margin:.25rem 0}h2{font-size:1.4rem;margin:0 0 .25rem}.lead{color:var(--ink-2);margin:0 0 1rem}
.card{background:var(--sheet);border:2px solid var(--rule);border-radius:1.6rem;padding:1.25rem;margin:1rem 0}
.filters{display:flex;flex-wrap:wrap;gap:.5rem 1.5rem;align-items:center;margin:1rem 0}.filters span{color:var(--ink-2)}
.filters a{display:inline-block;min-height:2.75rem;padding:.55rem .9rem;border:2px solid var(--rule);border-radius:1.1rem;color:var(--ink);text-decoration:none;background:var(--sheet)}
.filters a[aria-current=true]{border-color:var(--primary);background:var(--soft);font-weight:600}
a:focus-visible,summary:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(9.5rem,1fr));gap:.75rem}
.tile{background:var(--sheet);border:2px solid var(--rule);border-radius:1.1rem;padding:.9rem 1rem}.tile p{margin:0}
.tl{color:var(--ink-2);font-size:.95rem}.tv{font-size:1.9rem;font-weight:600}.ts{color:var(--ink-2);font-size:.9rem}
.tile.hero{grid-column:span 2}.tile.hero .tv{font-size:3.25rem;line-height:1.1}
.chart{width:100%;height:auto;display:block;margin:.5rem 0}.chart text{font:400 13px Lexend,system-ui,sans-serif;fill:#555a63}
.chart .val{fill:#1f2d5c;font-weight:600}.chart .lab{fill:#1f2d5c}.chart .sub{font-size:11.5px}
.grid{stroke:#ece7e0;stroke-width:1}.hit{fill:transparent}.hit:hover{fill:rgba(31,45,92,.05)}
.legend{list-style:none;display:flex;flex-wrap:wrap;gap:.25rem 1.25rem;padding:0;margin:.5rem 0 0;color:var(--ink)}
.key{display:inline-block;width:1rem;height:4px;border-radius:2px;margin-right:.45rem;vertical-align:middle}
.nums summary{cursor:pointer;color:var(--primary);min-height:2.75rem;padding:.6rem 0}
table{border-collapse:collapse;font-variant-numeric:tabular-nums}caption{text-align:left;color:var(--ink-2);padding:.25rem 0}
th,td{padding:.4rem .6rem;border-bottom:1px solid var(--rule);text-align:right}th[scope=row],thead th:first-child{text-align:left}
.cohort td{min-width:4.5rem}.cohort .n{display:block;font-size:.8rem;opacity:.8}.scroll{overflow-x:auto}
.note,.empty{color:var(--ink-2)}.warn{border-color:#ecd9a0;background:#fff3c4}
.meter{height:8px;border-radius:4px;background:#d2deff;margin:.4rem 0}.meter span{display:block;height:8px;border-radius:4px;background:var(--primary)}
.two{display:block}
.bars{margin:.75rem 0}.brow{display:flex;align-items:center;gap:.25rem .75rem;padding:.3rem 0;border-radius:.4rem}.brow:hover{background:rgba(31,45,92,.05)}
.blab{flex:0 0 14rem;text-align:right;line-height:1.25}.blab small{display:block;color:var(--ink-2);font-size:.82rem}
.track{flex:1;display:flex;align-items:center;gap:.4rem;min-width:0}.bar{height:18px;background:#3e63dd;border-radius:0 4px 4px 0;min-width:2px}
.bval{font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.chartbox{overflow-x:auto}
@media(max-width:600px){.brow{flex-wrap:wrap}.blab{flex-basis:100%;text-align:left}.chartbox .chart{min-width:560px}}
@media(max-width:520px){.tile.hero{grid-column:auto}}
"""


def _filters(m):
    def link(label, days, by, on):
        return f'<a href="?days={days}&amp;by={by}"{" aria-current=true" if on else ""}>{e(label)}</a>'
    rng = "".join(link(f"{d} días", d, m["by"], d == m["days"]) for d in RANGES)
    grp = link("Por día", m["days"], "day", m["by"] == "day") + link("Por semana", m["days"], "week", m["by"] == "week")
    return f'<nav class=filters aria-label="Período"><span>Período</span>{rng}<span>Agrupar</span>{grp}</nav>'


def render(m):
    t, g = m["tiles"], m["gen"]
    notice = ""
    if m.get("demo"):
        notice = '<div class="card warn"><p><b>Datos de ejemplo.</b> Inventados para revisar la página; no son visitas reales.</p></div>'
    elif not m["ready"]:
        notice = ('<div class="card warn"><p><b>La tabla de métricas todavía no existe.</b> La página ya manda los conteos, '
                  "pero nadie los guarda hasta que se actualice el stack (docs/metrics.md).</p></div>")
    elif not m["has_data"]:
        notice = '<div class="card warn"><p>Todavía no hay conteos en este período.</p></div>'
    funnel_rows, prev = [], None
    for label, n in m["funnel"]:
        funnel_rows.append((label, n, "" if prev is None else f"{_pct(n, prev)} del paso anterior"))
        prev = n
    topics = [(tid, done, f"{_pct(done, start)} de las {start} empezadas") for tid, done, start in m["topics"]]
    steps = [(STEPS.get(k, k), n) for k, n in m["left"]]
    ret_names = {"new": "Primera vez", "d1": "Al día siguiente", "d2_6": "De 2 a 6 días después",
                 "d7_29": "De 7 a 29 días después", "d30": "30 días o más después"}
    meter = min(100, round(100 * g["month"] / g["cap"])) if g["cap"] else 0
    body = f"""
<header><p class=lead>Ya Entendí · solo para el dueño</p><h1>Cómo se usa el curso</h1>
<p class=lead>Conteos anónimos del día (hora de Chile). Sin cookies, sin identificadores, sin direcciones IP. Al {e(_label(_d(m["today"])))}.</p></header>
{_filters(m)}{notice}
<section class=tiles aria-label="Resumen">
{_tile("Empezaron la clase 1", _num(t["started"]), f"{_num(t['new'])} llegaron por primera vez", hero=True)}
{_tile("Terminaron la clase 1", _num(t["class1"]), _pct(t["class1"], t["started"]) + " de los que empezaron")}
{_tile("Volvieron al día siguiente", _num(t["back"]), _pct(t["back"], t["class1"]) + " de los que terminaron")}
{_tile("Pasaron a ChatGPT", _num(t["handoff"]))}
{_tile("Instalaron la app", _num(t["pwa"]), _pct(t["app_opens"], t["opens"]) + " de las visitas, desde la app")}
</section>
<section class=card><h2>Actividad</h2><p class=lead>Cada línea en su propia unidad: teléfonos distintos al día y clases terminadas.</p>
{line_chart("Actividad por " + ("semana" if m["by"] == "week" else "día"), m["activity"])}</section>
<section class=card><h2>Embudo del curso</h2><p class=lead>Cuántos teléfonos llegaron a cada punto en este período (cada uno cuenta una vez por punto).</p>
{bar_chart("Embudo del curso", funnel_rows)}</section>
<section class=card><h2>Retención por grupo</h2><p class=lead>Grupo: la semana en que empezaron la clase 1. Porcentaje de ese grupo que llegó a cada punto, hasta hoy.</p>
{cohort_table(m["cohorts"])}</section>
<div class=two>
<section class=card><h2>Temas</h2><p class=lead>Clases terminadas por tema. Los temas generados van juntos como «gen».</p>
{bar_chart("Clases terminadas por tema", topics)}</section>
<section class=card><h2>Dispositivos</h2><p class=lead>Visitas del día por tipo de dispositivo.</p>
{bar_chart("Visitas por dispositivo", [(DEVICES.get(k, k), n) for k, n in m["devices"]])}</section>
</div>
<section class=card><h2>Dónde se quedan</h2><p class=lead>{_num(m["lefts"])} clases quedaron a medias de {_num(m["class_starts"])} empezadas
({_num(m["class_dones"])} terminadas). La pantalla en que se dejó cada una:</p>
{bar_chart("Clases dejadas a medias, por pantalla", steps)}</section>
<div class=two>
<section class=card><h2>Vuelven</h2><p class=lead>Visitas del día según cuánto pasó desde la primera.</p>
{bar_chart("Visitas por tiempo desde la primera", [(ret_names[k], n) for k, n in m["returning"]])}</section>
<section class=card><h2>Generador de temas</h2>
<div class=tiles>{_tile("Gasto del mes", "US$ " + _num(float(g["month"])), f"de US$ {_num(float(g['cap']))} de tope")}
{_tile("Gasto en el período", "US$ " + _num(float(g["usd_range"])))}</div>
<div class=meter role=meter aria-label="Gasto del mes contra el tope" aria-valuemin=0 aria-valuemax=100 aria-valuenow={meter}><span style="width:{meter}%"></span></div>
<h3>Pedidos</h3>{bar_chart("Pedidos de temas por respuesta", [(GEN_STATES.get(k, k), n) for k, n in g["req"]])}
<h3>Resultados</h3>{bar_chart("Resultados del generador", [(GEN_STATES.get(k, k), n) for k, n in g["out"]])}
<h3>Gasto</h3>{line_chart("Gasto del generador por " + ("semana" if m["by"] == "week" else "día"), [("Gasto (US$)", C1, g["usd"])], money=True)}
</section></div>
"""
    return ('<!doctype html><html lang=es><head><meta charset=utf-8><meta name=robots content="noindex,nofollow">'
            '<meta name=viewport content="width=device-width,initial-scale=1"><title>Métricas · Ya Entendí</title>'
            f"<style>{CSS}</style></head><body><main>{body}</main></body></html>")

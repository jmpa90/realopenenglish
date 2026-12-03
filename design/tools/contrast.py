"""WCAG 2.x contrast ratios for the three palettes. Run: python3 design/tools/contrast.py"""
import sys

def lum(h):
    h = h.lstrip('#'); r, g, b = (int(h[i:i+2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)

def ratio(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)

# (direction, foreground name, fg, background name, bg, minimum, use)
PAIRS = {
 "A Cuaderno": {
  "tokens": {"paper": "#F7F1E5", "sheet": "#FFFDF8", "ink": "#17203A", "ink-2": "#454C63", "accent": "#A8371F",
             "accent-dark": "#7F2814", "green": "#17694A", "marker": "#FFE28A", "edge": "#877D66", "rule": "#D8CEB8",
             "focus": "#2847C4", "tint-green": "#E2F0E7", "tint-accent": "#F8E3DA", "white": "#FFFFFF"},
  "pairs": [("ink", "paper", 4.5, "body text on the page"), ("ink", "sheet", 4.5, "body text on a card"),
            ("ink-2", "paper", 4.5, "secondary text on the page"), ("ink-2", "sheet", 4.5, "secondary text on a card"),
            ("white", "accent", 4.5, "primary button label"), ("accent", "paper", 4.5, "links and accents on the page"),
            ("accent", "sheet", 4.5, "links on a card"), ("white", "green", 4.5, "done badge label"),
            ("green", "sheet", 4.5, "done text on a card"), ("green", "tint-green", 4.5, "done text on a green tint"),
            ("ink", "marker", 4.5, "highlighted words"), ("ink", "tint-green", 4.5, "text on a green tint"),
            ("ink", "tint-accent", 4.5, "text on an accent tint"), ("accent-dark", "tint-accent", 4.5, "accent text on its tint"),
            ("edge", "sheet", 3.0, "control borders on a card"), ("edge", "paper", 3.0, "control borders on the page"),
            ("focus", "paper", 3.0, "focus ring on the page"), ("focus", "sheet", 3.0, "focus ring on a card"),
            ("white", "ink", 4.5, "label on the play button"), ("rule", "paper", 0, "decorative rules, no requirement")],
 },
 "B Conversa": {
  "tokens": {"bg": "#EEF1F8", "surface": "#FFFFFF", "ink": "#141B33", "ink-2": "#475069", "primary": "#2F45C5",
             "primary-dark": "#22339A", "mine": "#FFE9A6", "mine-edge": "#8A6A00", "record": "#C2331A", "green": "#156B4A",
             "edge": "#7A8299", "line": "#D5DAE8", "focus": "#B3270F", "tint-primary": "#E3E8FF", "tint-green": "#DDF1E6",
             "night": "#1B2247", "white": "#FFFFFF", "sun": "#FFC94D"},
  "pairs": [("ink", "bg", 4.5, "text on the thread background"), ("ink", "surface", 4.5, "text in a site bubble"),
            ("ink", "mine", 4.5, "text in the learner's bubble"), ("ink-2", "bg", 4.5, "secondary text on the background"),
            ("ink-2", "surface", 4.5, "secondary text in a bubble"), ("ink-2", "mine", 4.5, "secondary text in the learner's bubble"),
            ("white", "primary", 4.5, "primary button label"), ("primary", "surface", 4.5, "links in a bubble"),
            ("primary", "bg", 4.5, "links on the background"), ("primary-dark", "tint-primary", 4.5, "text on a primary tint"),
            ("white", "record", 4.5, "icon on the record button"), ("white", "green", 4.5, "done badge label"),
            ("green", "surface", 4.5, "done text in a bubble"), ("ink", "tint-green", 4.5, "text on a green tint"),
            ("ink", "sun", 4.5, "text on the milestone yellow"), ("white", "night", 4.5, "text on the dark top bar"),
            ("sun", "night", 4.5, "accent on the dark top bar"),
            ("edge", "surface", 3.0, "control borders in a bubble"), ("edge", "bg", 3.0, "control borders on the background"),
            ("mine-edge", "mine", 3.0, "borders inside the learner's bubble"),
            ("focus", "bg", 3.0, "focus ring on the background"), ("focus", "surface", 3.0, "focus ring on a bubble"),
            ("line", "bg", 0, "decorative dividers, no requirement")],
 },
 "C Album": {
  "tokens": {"bg": "#FFFAF2", "surface": "#FFFFFF", "ink": "#17203A", "ink-2": "#434B63", "coral": "#FF6B4A",
             "yellow": "#FFC94D", "mint": "#8CC7A6", "sky": "#CFDCFF", "blush": "#FFCFC2", "cream": "#FFF1DC",
             "green": "#12694A", "blue": "#2B49C8", "brick": "#B5361C", "focus": "#2B49C8", "white": "#FFFFFF",
             "sand": "#F1E2C8"},
  "pairs": [("ink", "bg", 4.5, "body text on the page"), ("ink", "surface", 4.5, "text on a sticker card"),
            ("ink-2", "bg", 4.5, "secondary text on the page"), ("ink-2", "surface", 4.5, "secondary text on a card"),
            ("ink", "coral", 4.5, "primary button label (ink, never white)"), ("ink", "yellow", 4.5, "text on yellow"),
            ("ink", "mint", 4.5, "text on mint"), ("ink", "sky", 4.5, "text on sky"), ("ink", "blush", 4.5, "text on blush"),
            ("ink", "cream", 4.5, "text on cream"), ("ink-2", "cream", 4.5, "secondary text on cream"),
            ("ink-2", "sky", 4.5, "secondary text on sky"), ("ink-2", "blush", 4.5, "secondary text on blush"),
            ("white", "ink", 4.5, "label on ink buttons and the nav"), ("yellow", "ink", 4.5, "active tab on the ink nav"),
            ("blue", "bg", 4.5, "links on the page"), ("blue", "surface", 4.5, "links on a card"),
            ("green", "surface", 4.5, "done text on a card"), ("brick", "surface", 4.5, "attention text on a card"),
            ("ink", "bg", 3.0, "outlines of every control"), ("focus", "bg", 3.0, "focus ring on the page"),
            ("white", "coral", 0, "NOT used: white on coral fails"), ("ink", "sand", 4.5, "text on an empty slot")],
 },
}

def table(md=True):
    ok = True
    out = []
    for d, spec in PAIRS.items():
        t = spec["tokens"]
        out.append(f"\n### {d}\n")
        out.append("| Foreground | Background | Ratio | Needs | Result | Use |")
        out.append("|---|---|---|---|---|---|")
        for fg, bg, need, use in spec["pairs"]:
            r = ratio(t[fg], t[bg])
            res = "n/a" if need == 0 else ("pass" if r >= need else "FAIL")
            if res == "FAIL": ok = False
            out.append(f"| {fg} `{t[fg]}` | {bg} `{t[bg]}` | {r:.2f} | {need if need else '-'} | {res} | {use} |")
    return "\n".join(out), ok

if __name__ == "__main__":
    text, ok = table()
    print(text)
    sys.exit(0 if ok else 1)

"""Writes the version of the app shell into sw.js: the hash of every file the service worker keeps as the shell.

    python3 tools/pwa/stamp.py            rewrites sw.js in place (the deploy job, before the upload)
    python3 tools/pwa/stamp.py --print    prints the version only

A changed script, font, icon or page is a new hash, so browsers install a new worker; a deploy that changes only
lessons keeps the same worker (lessons are refreshed on their own). tests/local_server.py stamps on the fly.
"""
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
VERSION_RE = re.compile(r"^const VERSION = '[^']*';", re.M)
SHELL_GLOBS = ("index.html", "privacidad.html", "terminos.html", "404.html", "manifest.webmanifest", "js/**/*.js",
               "intro/*", "assets/fonts/*.woff2", "assets/icons/*.png", "assets/people/*.svg", "assets/emoji/*.svg")


def version(root=ROOT):
    h = hashlib.sha256()
    files = sorted({p for g in SHELL_GLOBS for p in root.glob(g) if p.is_file()})
    for p in files:
        h.update(p.relative_to(root).as_posix().encode() + b"\0" + p.read_bytes() + b"\0")
    # The worker's own code, without its version line.
    h.update(VERSION_RE.sub("", (root / "sw.js").read_text(encoding="utf-8")).encode())
    return h.hexdigest()[:12]


def stamped(root=ROOT):
    text = (root / "sw.js").read_text(encoding="utf-8")
    if not VERSION_RE.search(text):
        raise SystemExit("sw.js has no VERSION line")
    return VERSION_RE.sub(f"const VERSION = '{version(root)}';", text, count=1)


if __name__ == "__main__":
    if "--print" in sys.argv:
        print(version())
    else:
        (ROOT / "sw.js").write_text(stamped(), encoding="utf-8")
        print("sw.js version", version())

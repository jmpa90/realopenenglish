#!/usr/bin/env python3
"""The email package (backend/mail, docs/email.md) in the Lambda zips.

    python3 tools/build_mail.py mail.zip     the mail Lambda (scheduled sends, bounces and complaints)

write_mail(z) is also used for the API zip (CI's deploy job, infra/deploy.sh) and the generator's worker
(tools/build_worker.py): backend/mail/*.py without the tests, the templates and the newsletter issues.
Standard library and boto3 only, both already in the Lambda runtime.
"""
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MAIL = ROOT / "backend" / "mail"


def files():
    out = [f for f in sorted(MAIL.glob("*.py")) if not f.name.startswith("test_")]
    out += sorted((MAIL / "templates").glob("*.html")) + sorted((MAIL / "templates").glob("*.txt"))
    out += sorted((MAIL / "issues").glob("*.json"))
    return out


def write_mail(z):
    """Writes mail/ into an open zip; returns how many files."""
    fs = files()
    for f in fs:
        z.write(f, "mail/" + f.relative_to(MAIL).as_posix())
    return len(fs)


def build(out):
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        n = write_mail(z)
        z.writestr("mail_handler.py", "from mail.handler import handler  # noqa: F401\n")
    print(f"{out}: {n + 1} files, {Path(out).stat().st_size // 1024} KB")


if __name__ == "__main__":
    build(sys.argv[1] if len(sys.argv) > 1 else "mail.zip")

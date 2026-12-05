#!/usr/bin/env python3
"""Builds the lesson generator's Lambda package (docs/lesson-generator.md).

    python3 tools/build_worker.py worker.zip

The zip holds, at its root, the worker modules (backend/generator/*.py without the tests, and example_set.json,
the whole answer its writing prompt shows) and backend/interest.py,
the email package mail/ (backend/mail, tools/build_mail.py), the anthropic SDK installed for the Lambda runtime (python3.13, x86_64) from backend/generator/requirements.txt
with --require-hashes, and under repo/ the files the worker reads: the real content validator (validate_content.py
and its package tools/content_check/ with the data its rules read: the CMUdict subset and the CEFR-J word list,
each with its licence or terms, about 160 KB), the content it checks against and the three content documents its
prompt quotes. The function sets ROE_REPO=/var/task/repo.
"""
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from build_mail import write_mail  # noqa: E402  (backend/mail: the owner's HTML emails, "your topic is ready")
GEN = ROOT / "backend" / "generator"
REPO_FILES = ["tools/validate_content.py", "content/catalogue.json", "content/interests.json", "content/handoff.json",
              "content/say-lexicon.json", "docs/content-spec.md", "docs/content-plan.md", "docs/content-authoring.md",
              # what the prompt of a week past session 3 reads besides (generator/prompts.py, unit_system_prefix)
              "docs/course-plan.md", "docs/examples/daily-life-17.json", "docs/examples/daily-life-21.json"]
REPO_DIRS = [("content/lexicon", "*.json"), ("content/lessons", "*.json")]
# What the validator's data rules read (tools/content_check/data/README.md), never without its licence or terms.
DATA = "tools/content_check/data/"
REPO_DATA = [DATA + "cmudict-subset.txt.gz", DATA + "LICENSE-cmudict.txt", DATA + "cefrj-wordlist.tsv",
             DATA + "TERMS-cefrj.txt", DATA + "README.md"]


def write_repo(z):
    """Writes the repo/ part of the package into an open zip; returns how many files."""
    count = 0
    for rel in REPO_FILES:
        z.write(ROOT / rel, "repo/" + rel)
        count += 1
    for f in sorted((ROOT / "tools" / "content_check").rglob("*.py")):  # the validator's rules (a package)
        z.write(f, "repo/" + f.relative_to(ROOT).as_posix())
        count += 1
    for rel in REPO_DATA:
        # the dictionary is already compressed: stored as it is
        z.write(ROOT / rel, "repo/" + rel, zipfile.ZIP_STORED if rel.endswith(".gz") else zipfile.ZIP_DEFLATED)
        count += 1
    for rel, pattern in REPO_DIRS:
        for f in sorted((ROOT / rel).glob(pattern)):
            z.write(f, f"repo/{rel}/{f.name}")
            count += 1
    return count


def build(out):
    work = Path(tempfile.mkdtemp(prefix="worker-"))
    try:
        sdk = work / "sdk"
        subprocess.run([sys.executable, "-m", "pip", "install", "--quiet", "--no-compile", "--target", str(sdk),
                        "--platform", "manylinux2014_x86_64", "--python-version", "3.13", "--implementation", "cp",
                        "--only-binary=:all:", "--no-deps", "--require-hashes", "-r", str(GEN / "requirements.txt")],
                       check=True)
        count = 0
        with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
            for f in sorted(sdk.rglob("*")):
                if f.is_file() and "__pycache__" not in f.parts and not f.name.endswith(".pyc"):
                    z.write(f, f.relative_to(sdk).as_posix())
                    count += 1
            for f in sorted(GEN.glob("*.py")):
                if not f.name.startswith("test_"):
                    z.write(f, f.name)
                    count += 1
            z.write(GEN / "example_set.json", "example_set.json")   # the whole answer the writing prompt shows
            count += 1
            z.write(ROOT / "backend" / "interest.py", "interest.py")
            count += 1 + write_repo(z) + write_mail(z)
        print(f"{out}: {count} files, {Path(out).stat().st_size // 1024} KB")
    finally:
        shutil.rmtree(work, ignore_errors=True)


if __name__ == "__main__":
    build(sys.argv[1] if len(sys.argv) > 1 else "worker.zip")

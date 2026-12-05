"""Where the content is. Read at call time (paths.ROOT, paths.CONTENT), so a caller may point the validator at a
copy of the repository: backend/generator/checks.py sets validate_content.ROOT and .CONTENT, which land here."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
CONTENT = ROOT / "content"

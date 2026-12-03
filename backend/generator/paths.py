"""Where the repository's files are: next to the code in the Lambda package (ROE_REPO=/var/task/repo), the
checkout itself when run from the repository."""
import os
from pathlib import Path

REPO = Path(os.environ.get("ROE_REPO") or Path(__file__).resolve().parents[2])

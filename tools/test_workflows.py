"""The AWS account number stays out of the Actions logs: how .github/workflows/*.yml read the deploy role and sign in
to AWS. No AWS call and no GitHub call.

Run: python3 -m unittest tools/test_workflows.py   (from the repository root; PyYAML)
"""
import unittest
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
WORKFLOWS = sorted((ROOT / ".github" / "workflows").glob("*.yml"))
SIGN_IN = "aws-actions/configure-aws-credentials@"
ROLE = "${{ secrets.DEPLOY_ROLE || vars.DEPLOY_ROLE }}"


class Workflows(unittest.TestCase):
    """Every step's log prints the workflow's, the job's and the step's env, and a `uses:` step its `with:` too."""

    def load(self, path):
        return yaml.safe_load(path.read_text(encoding="utf-8"))

    def test_the_role_is_in_no_env_block(self):
        for path in WORKFLOWS:
            wf = self.load(path)
            self.assertNotIn("DEPLOY_ROLE", yaml.safe_dump(wf.get("env") or {}), path.name)
            for name, job in wf["jobs"].items():
                self.assertNotIn("DEPLOY_ROLE", yaml.safe_dump(job.get("env") or {}), f"{path.name} {name}")
                for step in job.get("steps", []):
                    self.assertNotIn("DEPLOY_ROLE", yaml.safe_dump(step.get("env") or {}), f"{path.name} {name}")

    def test_every_sign_in_reads_the_secret_first_and_is_masked(self):
        seen = set()
        for path in WORKFLOWS:
            for name, job in self.load(path)["jobs"].items():
                for i, step in enumerate(job.get("steps", [])):
                    if not str(step.get("uses", "")).startswith(SIGN_IN):
                        continue
                    where = f"{path.name} {name}, step {i + 1}"
                    seen.add(path.name)
                    self.assertEqual(step["with"]["role-to-assume"], ROLE, where)
                    self.assertIs(step["with"].get("mask-aws-account-id"), True, where)
        self.assertEqual(seen, {"ci.yml", "audio.yml", "promo.yml"})

    def test_the_role_is_read_nowhere_else(self):
        for path in WORKFLOWS:
            for n, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
                if "DEPLOY_ROLE" in line and not line.lstrip().startswith("#"):
                    self.assertEqual(line.strip(), f"role-to-assume: {ROLE}", f"{path.name}:{n}")


if __name__ == "__main__":
    unittest.main()

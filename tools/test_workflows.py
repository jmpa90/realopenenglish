"""The AWS account number stays out of the Actions logs: tools/ci_mask.py, and the sign-in steps of
.github/workflows/*.yml. No AWS call and no GitHub call; the account numbers here are made up.

Run: python3 -m unittest tools/test_workflows.py   (from the repository root; PyYAML)
"""
import base64
import os
import random
import subprocess
import sys
import unittest
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import ci_mask  # noqa: E402

WORKFLOWS = sorted((ROOT / ".github" / "workflows").glob("*.yml"))
SIGN_IN = "aws-actions/configure-aws-credentials@"
ROLE = "${{ secrets.DEPLOY_ROLE || vars.DEPLOY_ROLE }}"
B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"


def decode(unique_id):
    """The published way to read the account number out of an AWS key or unique id made since 2019."""
    raw = base64.b32decode(unique_id[4:20])
    return str((int.from_bytes(raw[:6], "big") & 0x7FFFFFFFFF80) >> 7).zfill(12)


def role_id(account, rng):
    """A role's unique id laid out as AWS makes them: AROA, a set top bit, the account number, random bits."""
    head = (1 << 47) | (int(account) << 7) | rng.getrandbits(7)
    raw = head.to_bytes(6, "big") + rng.getrandbits(32).to_bytes(4, "big")
    return "AROA" + base64.b32encode(raw).decode() + rng.choice(B32)


def arn(account):
    return f"arn:aws:iam::{account}:role/realopenenglish-github-deploy"


class Masks(unittest.TestCase):
    def test_the_number_and_its_form_inside_the_role_id(self):
        rng = random.Random(7)
        accounts = ["000000000001", "123456789012", "999999999999"]
        accounts += [f"{rng.randrange(10**12):012d}" for _ in range(300)]
        for account in accounts:
            number, in_ids = ci_mask.masks(arn(account))
            self.assertEqual(number, account)
            rid = role_id(account, rng)
            self.assertEqual(decode(rid), account)  # the id the sign-in prints carries the number,
            # in the 8 characters after its prefix: masked, the 9 left carry at most the number's last bit.
            self.assertEqual(rid[4:12], in_ids)
            self.assertEqual(rid.replace(in_ids, "***"), "AROA***" + rid[12:])

    def test_other_partitions_and_stray_whitespace(self):
        self.assertEqual(ci_mask.masks("arn:aws-us-gov:iam::123456789012:role/x")[0], "123456789012")
        self.assertEqual(ci_mask.masks(f" {arn('123456789012')}\n")[0], "123456789012")

    def test_no_mask_without_a_role_arn(self):
        for role in ["", "  ", None, "123456789012", "arn:aws:iam::12345:role/x", "arn:aws:s3:::bucket",
                     "arn:aws:iam::123456789012:user/x", "arn:aws:iam::123456789012:role/"]:
            self.assertEqual(ci_mask.masks(role), [], role)

    def test_prints_only_mask_commands(self):
        def run(role):
            return subprocess.run([sys.executable, str(ROOT / "tools" / "ci_mask.py")],
                                  env={**os.environ, "ROLE": role}, capture_output=True, text=True, check=True)
        out = run(arn("123456789012"))
        self.assertEqual(out.stdout.splitlines(), [f"::add-mask::{m}" for m in ci_mask.masks(arn("123456789012"))])
        self.assertEqual(out.stderr, "")
        out = run("")
        self.assertNotIn("::add-mask::", out.stdout)
        self.assertEqual(out.stderr, "")


class Workflows(unittest.TestCase):
    """Every step's log prints the workflow's, the job's and the step's env, and a `uses:` step its `with:` too."""

    def load(self, path):
        return yaml.safe_load(path.read_text(encoding="utf-8"))

    def test_the_role_is_in_no_env_block_but_the_masking_steps(self):
        for path in WORKFLOWS:
            wf = self.load(path)
            self.assertNotIn("DEPLOY_ROLE", yaml.safe_dump(wf.get("env") or {}), path.name)
            for name, job in wf["jobs"].items():
                self.assertNotIn("DEPLOY_ROLE", yaml.safe_dump(job.get("env") or {}), f"{path.name} {name}")
                for step in job.get("steps", []):
                    for key, value in (step.get("env") or {}).items():
                        if "DEPLOY_ROLE" in str(value):
                            self.assertEqual((key, value), ("ROLE", ROLE), f"{path.name} {name}")
                            self.assertEqual(step["run"].strip(), "python3 tools/ci_mask.py", f"{path.name} {name}")

    def test_every_sign_in_reads_the_secret_first_and_is_masked(self):
        seen = set()
        for path in WORKFLOWS:
            for name, job in self.load(path)["jobs"].items():
                steps = job.get("steps", [])
                for i, step in enumerate(steps):
                    if not str(step.get("uses", "")).startswith(SIGN_IN):
                        continue
                    where = f"{path.name} {name}, step {i + 1}"
                    seen.add(path.name)
                    self.assertEqual(step["with"]["role-to-assume"], ROLE, where)
                    self.assertIs(step["with"].get("mask-aws-account-id"), True, where)
                    # Right before it, under the same condition, the step that masks the number and the role's id.
                    mask = steps[i - 1]
                    self.assertEqual(mask.get("run", "").strip(), "python3 tools/ci_mask.py", where)
                    self.assertEqual(mask.get("env"), {"ROLE": ROLE}, where)
                    self.assertEqual(mask.get("if"), step.get("if"), where)
        self.assertEqual(seen, {"ci.yml", "audio.yml", "promo.yml"})

    def test_the_role_is_read_nowhere_else(self):
        allowed = {f"ROLE: {ROLE}", f"role-to-assume: {ROLE}"}
        for path in WORKFLOWS:
            for n, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
                if "DEPLOY_ROLE" in line and not line.lstrip().startswith("#"):
                    self.assertIn(line.strip(), allowed, f"{path.name}:{n}")


if __name__ == "__main__":
    unittest.main()

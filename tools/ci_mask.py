#!/usr/bin/env python3
"""Keeps the AWS account number out of the rest of a GitHub Actions job's log. Runs just before the AWS sign-in step.

    ROLE=<the deploy role's ARN> python3 tools/ci_mask.py

The sign-in step (aws-actions/configure-aws-credentials) prints the role it assumes (`role-to-assume` under `with:`)
before anything is masked, and then `Authenticated as assumedRoleId AROA...`: the role's unique id. That id carries
the account number too: the 8 characters after its 4-letter prefix are the number in base32 (a set top bit, then the
number's top 39 bits), as in every AWS key and unique id made since 2019, and published tools decode it. This registers
the number and those 8 characters as masks (`::add-mask::`, a line the runner never shows), so from here on the job's
log shows *** in their place. With the role in the secret DEPLOY_ROLE, the log masks the whole value as well; with the
repository variable of that name (the fallback), this step's own env line still shows it.

It prints nothing else and never fails the job: a ROLE that is not an IAM role ARN adds no mask.
"""
import base64
import os
import re

ROLE_ARN = re.compile(r"arn:aws[a-z-]*:iam::(\d{12}):role/\S+")


def masks(role):
    """What to mask for this role ARN: the account number, and its 8-character form inside AWS unique ids."""
    m = ROLE_ARN.fullmatch((role or "").strip())
    if not m:
        return []
    account = m.group(1)
    in_ids = base64.b32encode(((1 << 39) | (int(account) >> 1)).to_bytes(5, "big")).decode()
    return [account, in_ids]


def main():
    found = masks(os.environ.get("ROLE", ""))
    for value in found:
        print(f"::add-mask::{value}")
    if not found:
        print("ROLE holds no IAM role ARN: nothing masked")


if __name__ == "__main__":
    main()

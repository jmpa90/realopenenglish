# CI/CD: from what exists to the smallest pipeline that is enough

Status: proposal for the owner, 3 Dec 2026, revised after the independent review. The first version designed
three GitHub roles, a release store, automatic rollback, pipeline-applied infrastructure and screenshot
baselines. For a static site with a handful of users that was too much. This version keeps what protects
learners from a bad change and defers the rest, each with the event that would bring it back (section 6).

## 1. What exists today

Read from `.github/workflows/ci.yml`, `infra/ci.yaml`, `infra/site.yaml`, `infra/deploy.sh` and the run history.

| Area | Today |
|---|---|
| Trigger | One workflow, on every push to `main` and on pull requests |
| Checks | Backend unit tests only. The content validator is not run. No page tests |
| Deploy | On push to `main`, after the tests: update the function's code in place, copy `index.html` to the bucket, invalidate everything, check that `/` and `/auth/providers` answer 200. About 30 seconds |
| Identity | GitHub OIDC assumes `realopenenglish-github-deploy`. No stored keys. The role is trusted only for the `main` branch of this repository (by immutable owner and repository ids) and may only update this function, write to this bucket and invalidate this distribution |
| Infrastructure | `infra/site.yaml` and `infra/ci.yaml` are applied by hand through the AWS connector, with the owner signed in |
| Secrets | In SSM Parameter Store under `/realopenenglish/`. None in GitHub |
| Environments | Production only |
| Way back | None defined. The bucket keeps no versions; the function is overwritten in place |
| Branch rules | None. GitHub refuses branch protection for this private repository on its current plan (the API answered "Upgrade to GitHub Pro or make this repository public" today) |
| Logs | The function's logs never expire |

## 2. Phase 0: two small changes to what exists

Only what the phase 0 tests need (`roadmap.md`):

1. The deploy copies the phone check page and the audio samples beside `index.html` (today it copies one
   file).
2. The content validator runs with the tests, and a push that changes only documentation does not deploy.

Nothing else changes until phase 0 has reported.

## 3. Phase 1: the pipeline

```
pull request ──► checks ──► reviewer verdict on the same commit ──► merge script (the only way onto main)
                                                                         │
main ──► build once ──► staging ──► check ──► production ──► check ──► report
                                                               │
                                                     fails: stop, alert; the coordinator reverts
```

**Checks on pull requests**, all green on the exact commit that is merged, under ten minutes:

| Check | What runs |
|---|---|
| Types and lint | The checkers, the linter, the import rule between packages |
| Unit tests | Shared logic, including the content's own test vectors |
| Content | `tools/validate_content.py` and the lesson-format check in the build |
| API tests | The account service's tests, with a fake Google and an in-memory store |
| Build | The production build |
| Browser walk-through | Playwright on the built site, once as an Android phone and once as an iPhone (emulation) |
| Accessibility | axe on every view; text-size and target-size assertions |

A content-only change runs the content check, the build and the walk-through. A documentation-only change
runs nothing. A new push cancels the previous run. GitHub's free plan includes US$12 of Actions compute a
month, about 2,000 minutes on a standard runner
([Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)); if agents'
pushes approach that, the answer is fewer runs, not paying.

**Staging** (D4): one second copy of the site stack from the same template, holding no real learner data.
Zero cost when idle. It is where the pipeline tests each merge and where the owner looks at work in progress
on his phone. It is created by hand with the owner, in the project's own AWS account if D22 says so.

**On merge**, one workflow, one run at a time:

1. Build the site and the function's package once, with the commit written into both.
2. Deploy to staging; check that the site (`/version.json`) and the API (`/api/health`) report that commit,
   and walk the main path as a guest.
3. Deploy the same files to production; the same two checks.
4. On any failure: stop, and send the coordinator one line. Nothing is rolled back automatically.

The same deploy role serves both stages; its policy is widened by hand, with the owner, to the staging
bucket, function and distribution. No new roles.

Details that prevent the usual breakages:

- Files with content-hashed names are cached for a year and never overwritten; HTML and `version.json` are
  always revalidated; old files are not deleted, so a phone holding yesterday's page still finds its files.
- Addresses without a file name (`/hoy/`) need a small CloudFront Function to find `index.html`
  ([AWS example](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/example_cloudfront_functions_url_rewrite_single_page_apps_section.html)).
  It is part of the site template and is applied by hand once.
- Invalidations stay free at this volume
  ([pricing](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/PayingForInvalidation.html)).
- The function's log group keeps 30 days.

**The merge script** refuses unless the pull request's current commit has a reviewer verdict `ok`, green
checks, and contains the current `main`; then it squash-merges. It is a few dozen lines, not a system.

## 4. The way back

| What went wrong | Way back |
|---|---|
| A bad change reached production | The coordinator reverts the merge commit through the merge script; the pipeline redeploys the previous state. Minutes |
| The pipeline itself is broken | Bucket versioning (switched on in phase 1) lets the owner or the coordinator restore the previous files by hand |
| Bad data written by a bug | Point-in-time recovery on the table (already on, 35 days). A data operation: the owner's decision |
| A bad lesson went live | Revert the content commit |

Two rules keep reverting safe: new code must read old records, and a change to stored data is made in two
compatible steps (first read both shapes, later write the new one). The revert is practised once on staging
in phase 1.

## 5. Infrastructure, secrets, branch protection

- **Infrastructure stays by hand, with the owner**, through the AWS connector, as today. The stacks change a
  few times a year; a pipeline role able to change them would be the most powerful thing in the project. A
  pull request that touches `infra/` runs `cfn-lint` and is reviewed like any sensitive change; applying it
  is a separate, deliberate act.
- **Secrets**: no long-lived cloud keys anywhere; GitHub obtains short-lived credentials through OIDC, with
  trust conditions on the immutable repository ids
  ([GitHub OIDC](https://docs.github.com/en/actions/reference/security/oidc)). Runtime secrets live in SSM
  Parameter Store, one prefix per stage. Workflows never print them, agents never see them, and the Google
  client secret is entered by the owner on his own machine.
- **Workflows** ask for no permissions by default and for the identity token only in the deploy job. Actions
  are pinned to a commit, as today. Dependencies are installed from the lockfile only.
- **Nothing is loaded by learners' browsers from a third party.**
- **Branch protection** (D3): on the current plan "nobody pushes to `main`" is a convention. For now the
  deploy job refuses a commit on `main` that did not arrive through a merged pull request with green checks,
  which costs nothing. A real lock needs GitHub Pro, with the rule applied to administrators too, since
  agents act with the owner's access; recommended before anyone beyond the first testers is invited.

## 6. Left out, and what would bring each back

| Left out of phase 1 | Why it can wait | Comes back when |
|---|---|---|
| A preview address per pull request, with a second role trusted for pull requests | The owner can look at staging; a role that any branch can use is a risk to carry only when needed | Two visible changes need his look separately, or a second person reviews |
| A store of releases, the function behind an alias, automatic rollback | A revert takes minutes and there are two learners | Before anyone beyond the first testers is invited, or after a revert that took too long |
| Infrastructure applied by the pipeline (plan and apply), with a third role | Section 5 | The stacks change more often than about monthly, or a separate account (D22) has made a broad role safe |
| Screenshot comparison against approved images | Agents would approve their own new images; the owner's weekly look is the real check | The design has settled and a visual break has reached learners unnoticed |
| A size and speed budget | The build prints the lesson page's size | A slow phone shows a problem |
| A walk-through without a connection | There is no service worker until phase 2 | Phase 2 |
| Alarms and a cost alert | The two learners will say so | Phase 6 (D21) |

## 7. Not verified

- Nothing here was run or applied.
- The price of GitHub Pro.
- CloudFront Functions are listed at US$0.10 per million invocations; expected to be cents.
- Whether one deploy role for both stages stays within what the owner is comfortable with; the alternative
  is a second role for staging.

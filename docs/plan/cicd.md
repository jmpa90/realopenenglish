# CI/CD: from what exists to the target pipeline

Status: proposal for the owner, 3 Dec 2026. It starts from the pipeline that is running today and adds only
what the methodology needs: checks before a merge, somewhere to look at a change on a phone, one build that is
promoted, and a way back. Decisions for the owner are marked D3, D4, … (`open-decisions.md`).

## 1. What exists today

Read from `.github/workflows/ci.yml`, `infra/ci.yaml`, `infra/site.yaml`, `infra/deploy.sh` and the run history.

| Area | Today |
|---|---|
| Trigger | One workflow, on every push to `main` and on pull requests |
| Checks | Backend unit tests only (`python3 -m unittest`). The content validator is not run. No page tests |
| Deploy | On push to `main`, after the tests: update the function's code in place, copy `index.html` to the bucket, invalidate everything, check that `/` and `/auth/providers` answer 200. About 30 seconds |
| Identity | GitHub OIDC assumes `realopenenglish-github-deploy`. No stored keys. The role is trusted only for the `main` branch of this repository (by immutable owner and repository ids) and may only update this function, write to this bucket and invalidate this distribution |
| Infrastructure | `infra/site.yaml` and `infra/ci.yaml` are applied by hand through the AWS connector, with the owner signed in. CI cannot change them |
| Secrets | In SSM Parameter Store under `/realopenenglish/`. None in GitHub |
| Environments | Production only: `https://d1r7cqnu0knji5.cloudfront.net` |
| Rollback | None defined. The bucket keeps no versions; the function is overwritten in place |
| Branch rules | None. GitHub refuses branch protection and rulesets for this repository on its current plan (the API answered "Upgrade to GitHub Pro or make this repository public" today) |

Gaps that matter for the real build:

1. Nothing checks a change before it is on `main`, and being on `main` is being in production.
2. `content/` is not validated or uploaded (the content spec notes this).
3. No place to see a change on a phone before it is live.
4. No way back except pushing another commit.
5. Two deploy paths exist (`deploy.sh` and the workflow) that can drift apart.
6. Resource names are written into the workflow and the role template by hand.
7. A documentation-only push redeploys the site.

## 2. The target in one picture

```
pull request ──► checks ──► preview address on the pull request
                   │
     reviewer verdict + checks green on the same commit
                   │
          merge tool (the only way onto main)
                   │
main ──► build once ──► staging ──► tests on staging ──► production ──► production check
            │                                                │               │
      artefact kept by commit                          same artefact     fails: redeploy the
                                                                         previous artefact, stop
```

Three rules hold it together:

- **Build once, promote the same files.** What was tested on staging is byte for byte what goes to production.
- **Every running thing can say which commit it is.** The site serves `/version.json`; the API answers
  `/api/health`; both carry the commit. A deploy is checked by comparing them with the merged commit.
- **The pipeline cannot change its own permissions.** The stack that defines GitHub's roles stays outside it.

## 3. Checks on pull requests

All must be green on the exact commit that is merged. Target: under ten minutes in total.

| Check | What runs | Blocks merge |
|---|---|---|
| Types and lint | The TypeScript and Astro checkers, the linter, the import-direction rule between packages | Yes |
| Unit tests | Shared logic, including the content's own test vectors | Yes |
| Content | `tools/validate_content.py` and the schema check in the build | Yes |
| API tests | Black-box HTTP tests against a local API with a fake Google and an in-memory store | Yes |
| Build | The production build; fails on any broken link between pages | Yes |
| Browser tests | Playwright on the built site, as an Android phone and an iPhone in emulation, including one run offline | Yes |
| Accessibility | axe on every view; text-size and target-size assertions | Yes |
| Appearance | Screenshots against approved images. A difference blocks until the images are updated in the same pull request, which makes the change visible to the reviewer | Yes |
| Weight | Size and speed budget for the lesson page | Yes |
| Templates | `cfn-lint` on `infra/` when it changed | Yes |
| Dependencies | Known-vulnerability report | Reports only |

To keep runs short and inside the plan's allowance:

- Path filters: a content-only change runs content, build and one lesson walk-through; a documentation-only
  change runs nothing but a link check; `infra/` changes run the template check.
- A new push cancels the previous run of the same pull request.
- The browser jobs run only on pull requests marked ready, not on drafts.

GitHub's free plan includes US$12 of Actions compute a month for private repositories, about 2,000 minutes
on a standard Linux runner at the listed rate
([Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)). A ten-minute
run fits about 200 times a month. If agents' pushes approach that, the fix is fewer redundant runs, not paying:
paying is the owner's decision.

## 4. Preview and staging (D4)

**Worth it, and nearly free.** The owner reviews on a phone and the learner cannot run code; an address they
can open is the cheapest verification a person can give. Two additions:

- **Staging**: a second copy of the site stack (`realopenenglish-staging`) from the same template, with its
  own bucket, function, table and parameters under `/realopenenglish-staging/`. It holds no real learner data.
  Idle cost is zero on pay-as-you-go; it is new infrastructure in the shared AWS account, so creating it needs
  the owner's yes.
- **Preview per pull request**: the built site is uploaded to the staging bucket under `/_pr/<number>/` and
  served by the staging distribution, talking to the staging API. The address is posted on the pull request.
  It is removed when the pull request closes, and a bucket rule deletes anything under `/_pr/` after 14 days
  in case that is missed. The service worker is off in previews so that an old preview never serves stale
  pages.

GitHub's identity for pull requests is a second role, `realopenenglish-github-preview`, trusted only for this
repository's `pull_request` runs, and allowed only to write and delete under `/_pr/` in the staging bucket and
to invalidate the staging distribution. Any branch can open a pull request, so this role must be harmless by
construction: it cannot touch production, the staging API, or any data.

Sign-in on staging: browser tests on staging run as a guest. Real Google sign-in on staging needs a second
redirect address registered in the Google client, which only the owner can do; until then, sign-in is proven by
the API tests with the fake Google and by one manual sign-in on production after any change to it.

## 5. Deploy on merge

One workflow on push to `main`, one deploy at a time (a queue, never two in parallel).

1. **Build once**: the site (hashed assets, HTML, content files, `version.json`) and the API bundle with the
   commit baked in. Store both under `releases/<commit>/` in a bucket prefix. Record the list of releases.
2. **Deploy to staging**: publish the API bundle as a new function version and point the staging alias at it;
   upload hashed assets first, then HTML and the service worker; invalidate HTML only.
3. **Test staging**: version check, then the guest walk-through in Playwright against the staging address.
4. **Deploy to production**: the same artefact, the same steps (D5 decides whether this step is automatic).
5. **Production check**: `/version.json` and `/api/health` report the merged commit; the guest walk-through
   passes against production.
6. **Report**: one line for the coordinator with commit, duration and result. On failure, section 8.

Details that prevent the usual breakages:

- **Assets with content-hashed names** are cached for a year and never overwritten. **HTML, `version.json` and
  the service worker** are always revalidated. Old assets are not deleted on deploy, so a phone holding
  yesterday's page still finds yesterday's files.
- **Addresses without a file name** (`/hoy/`) are mapped to `/hoy/index.html` by a small CloudFront Function,
  following AWS's own example ([CloudFront Functions example](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/example_cloudfront_functions_url_rewrite_single_page_apps_section.html)).
  Today only `/` works, through the distribution's default root object.
- **The function is deployed as a published version behind an alias**, and the function URL points at the
  alias. Switching the alias is the deploy; switching it back is the rollback.
- **Invalidations** stay free: a wildcard counts as one path and the first 1,000 paths a month cost nothing
  ([invalidation pricing](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/PayingForInvalidation.html)).
- **Documentation-only merges do not deploy.**
- Resource names come from the stack's outputs, saved once as repository variables, not typed into workflows.

The deploy role gains what this needs and nothing else: publish a version and move the alias on this function
and its staging twin; read and write the release prefix; write both site buckets; invalidate both
distributions. That change is made in the bootstrap stack, by hand, with the owner (section 7).

## 6. Infrastructure changes

Today they are applied by hand through the AWS connector. The owner's rule is that deploys go through CI/CD, so
the site stack moves into the pipeline, in two steps that keep a person in the loop:

1. **On a pull request** touching `infra/`: `cfn-lint`, and the template difference is visible in the review.
   No AWS access.
2. **On merge**: a job creates a CloudFormation change set for each changed stack (staging first) and prints
   what would be added, modified, replaced or removed. **It does not execute it.**
3. **Apply**: a manually started job executes that exact change set. The coordinator starts it. It needs the
   owner's yes first when the change set replaces or removes anything that holds data, touches permissions,
   or adds something that costs; otherwise the owner is told afterwards.
4. Staging is applied and checked before production, always.

Rules that keep this safe:

- A line changes `infra/` or application code, not both, and an infrastructure change must work with the code
  that is live at that moment. Changes that need both go in two steps: add, switch, remove.
- Stateful resources keep `DeletionPolicy: Retain`, as the table and bucket have today.
- The identity for this is a third role, `realopenenglish-github-infra`, trusted only for `main`, allowed to
  manage only this project's two site stacks and resources named for this project, and able to create
  function roles only under a permissions boundary so that it cannot grant more than it has. This is the most
  powerful of the three roles; that is the reason it has one job and cannot be reached from a pull request.
- CloudFormation reuses a parameter's previous value on update when none is given, so the pipeline never
  reads the origin secret.

## 7. What stays outside the pipeline

**The bootstrap stack (`infra/ci.yaml`)**: the GitHub identity provider and the three roles. It is applied by
hand through the AWS connector with the owner present, because whatever could change it could grant itself
anything. A pull request may propose a change to the file; merging it deploys nothing.

Also by hand, by the owner: creating the Google client and storing its secret; buying or pointing a domain;
anything else in the methodology's section 13.

## 8. Rollback

| What went wrong | Way back | Time |
|---|---|---|
| The production check fails after a deploy | Automatic: redeploy the previous release's artefact (site files and function alias), re-run the check, stop the queue, report | Minutes |
| A problem found later | A manually started "rollback" job with a commit (default: the previous release) does the same | Minutes |
| A bad infrastructure change | Apply the previous template as a new change set, through the same two steps. CloudFormation also rolls back by itself when an update fails midway | Longer; distribution changes take minutes to spread |
| Bad data written by a bug | Point-in-time recovery on the table (already on). Restoring is a data operation: the owner's decision | Hours, rarely |
| A bad lesson went live | Revert the content commit; it deploys like any change | Minutes |

Two design rules make code rollback always safe:

- **Data changes come in compatible steps.** New code must read old records, and old code must not break on
  new ones: first ship code that understands both shapes, then start writing the new shape, and only later
  drop the old. So yesterday's code can always run on today's data.
- **The service worker is versioned by commit** and takes over on the next visit, so a rollback reaches phones
  that had already fetched the bad version.

A rollback is rehearsed once on staging before the first real release (roadmap, phase 1), and is an incident
line every time it happens for real.

## 9. Secrets and supply chain

- **No long-lived cloud keys anywhere.** GitHub obtains short-lived credentials through OIDC, as today. The
  trust conditions use the immutable owner and repository ids, as today
  ([GitHub OIDC reference](https://docs.github.com/en/actions/reference/security/oidc)).
- **Runtime secrets** live in SSM Parameter Store as secure strings, one prefix per stage. Functions read
  them at start; workflows never print them; agents never see them. The Google client secret is entered by
  the owner on his own machine.
- **Workflows** request no permissions by default and ask for the identity token only in deploy jobs. No
  workflow uses the `pull_request_target` trigger. Third-party actions are pinned to a commit, as today.
- **Dependencies** are installed from the lockfile only. A new dependency is named in the pull request and
  recorded as a decision when it ships to learners. Updates are a monthly line of their own; major versions
  wait three months (see `architecture-options.md`, section 5).
- **Nothing is loaded by learners' browsers from a third party**: fonts, scripts and images are served from
  the site's own bucket.

## 10. Watching production

Cheap and quiet, sized for ten learners:

- CloudWatch alarms on the function's errors and on 5xx responses at the distribution, sent by e-mail to the
  owner (D21 covers the address and a monthly cost alert).
- Page errors arrive as one of the first-party events (`architecture-options.md`, section 11).
- The verifier reads the function's logs after each deploy and after any alarm; the coordinator does not.

## 11. Branch protection (D3)

On the current plan, "nobody pushes to `main`" is a convention kept by the merge tool. The production deploy
role trusts whatever is on `main`, so a direct push is a direct deploy. Three ways to turn the rule into a lock:

- **GitHub Pro** for the owner's account: protected branches in private repositories
  ([GitHub's plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans)). Require a
  pull request and the checks above, and apply the rule to administrators too, since agents act with the
  owner's access. It costs money (the price was not confirmed today), so it is the owner's call.
- **Make the repository public**: branch protection becomes free, but the lessons, issues and plans become
  public. Not recommended.
- **Stay as is**: accept the convention, and have the deploy workflow refuse to deploy a commit on `main` that
  did not arrive through a merged pull request with green checks. This is a real guard at zero cost, though a
  determined mistake could still edit the workflow itself.

Recommended: the third now, the first when the first learner other than family is invited.

## 12. Getting there from here

In order; each step is its own line and leaves the proof of concept deployable throughout.

1. Add the content validator to the existing workflow, and stop deploying on documentation-only pushes.
2. Give the site `/version.json` and the API `/api/health`, and check them after deploy.
3. Bootstrap change, with the owner: the preview and infrastructure roles, the wider deploy permissions.
4. Create the staging stack from the same template.
5. Move to build-once artefacts, the function alias, hashed assets and the address-rewrite function.
6. Add the rollback job; rehearse it on staging.
7. Add previews per pull request.
8. Add the pull-request checks as the new codebase gains something to check, and the merge tool with them.
9. Move the site stack's changes into plan-and-apply jobs; retire `infra/deploy.sh` except as the documented
   way to create a stack from nothing.

## 13. Not verified

- Nothing here was run or applied. Role policies are described, not written.
- Whether GitHub environments (and with them a per-environment identity) can be used at all in a private
  repository on the free plan was not confirmed; the design does not depend on them. GitHub's documentation
  says required reviewers and wait timers are not available for private repositories on Free, Pro or Team
  ([deployments and environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments)).
- The price of GitHub Pro.
- CloudFront Functions are listed at US$0.10 per million invocations; the cost of the alarms was not looked
  up. Both are expected to be cents.
- That the function URL can stay protected by the shared origin header when the plugin arrives was reasoned,
  not tested. The alternative AWS offers (CloudFront signing requests to the function) requires every POST to
  carry a hash of its body, which our page can do and ChatGPT cannot
  ([restricting access to a function URL](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-lambda.html)).

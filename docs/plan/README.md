# The plan for the real build

Proposal of 3 Dec 2026, written for the owner to decide on. Nothing here is in force until he agrees, and
nothing has been built.

| Read | For | Time |
|---|---|---|
| [`open-decisions.md`](open-decisions.md) | What the owner has to decide, with a recommended answer for each. Start here | 5 min for the table |
| [`roadmap.md`](roadmap.md) | Phases from the proof of concept to a first release, with exit criteria | 5 min |
| [`methodology.md`](methodology.md) | How the work is run: roles, delegation, review, the learner's issues, lessons, what never happens without the owner | 15 min |
| [`architecture-options.md`](architecture-options.md) | Four options for the build, one recommendation, the best case against it | 15 min |
| [`cicd.md`](cicd.md) | The pipeline, from what runs today to the target | 10 min |

In three lines:

- **Build:** a static site (Astro 7 with Svelte 5 for the interactive parts), all lesson logic in one
  framework-free TypeScript package, on the S3, CloudFront, Lambda and DynamoDB that already exist.
- **Work:** every change is one branch and one pull request; tests are written before the code; a different
  model reviews; a merge tool is the only way onto `main`; the same build goes to staging and then production.
- **First:** five decisions (stack, server language, a staging copy, how releases are approved, the learners'
  phones) unblock everything else.

Written without touching `main`: these files live on the branch `docs/methodology`.

# Real Open English

Free, AI-assisted, highly personalised English learning site.

Current state: static proof of concept (`index.html`). Open it in a browser; sign-in and the AI tutor are simulated, and the profile is stored in the browser only.

## Layout

- `index.html`: the page. Opened as a local file it runs as a demo; served from the site it uses real accounts.
- `backend/app.py`: login (Google) and profile API, a single Lambda. Tests: `cd backend && python3 -m unittest test_app`.
- `infra/site.yaml`, `infra/deploy.sh`: S3 + CloudFront + Lambda + DynamoDB, deployed with one command.
- `docs/google-login.md`: how to turn on Google sign-in.
- `content/`: version 2 lesson content as static files: lessons, the interest catalogue and table, the ChatGPT
  hand-off templates. `docs/content-plan.md` is the binding plan, `docs/content-spec.md` the design and
  `docs/content-authoring.md` the brief for authors. `python3 tools/validate_content.py` checks it and runs in
  CI with its tests. The page does not read `content/` yet, and CI does not upload it yet.

## Status (3 Dec 2026)

Live at https://d1r7cqnu0knji5.cloudfront.net (stack `realopenenglish-site`, account of the game, `us-east-2`,
separate from every game resource). Page, API, table and secrets are deployed and answer. Google sign-in is
still off: the two Google parameters in SSM do not exist yet. Until then the site runs in guest mode: the main
button starts without an account and the profile stays in that browser (`localStorage`); the first Google
sign-in moves a guest profile to the account.

Next steps, in order:

1. Turn on Google sign-in (`docs/google-login.md`). Redirect URI:
   `https://d1r7cqnu0knji5.cloudfront.net/auth/google/callback`.
2. Pick the public name and domain ("Tu Inglés" is a placeholder; the repo name is not the brand). Then update
   `/realopenenglish/public-base-url` and the redirect URI.
3. Later: a ChatGPT plugin so the spoken class runs inside ChatGPT without copy and paste
   (`reports/Competencia para aprender inglés.md` has the background).

Deploying: every push to `main` runs the tests and then deploys the API code and the page
(`.github/workflows/ci.yml`). GitHub authenticates through OIDC as the role `realopenenglish-github-deploy`
(stack `realopenenglish-ci`, `infra/ci.yaml`): no keys are stored anywhere, and the role can only update this
function, write to this bucket and invalidate this distribution. Infrastructure changes (`infra/site.yaml`,
`infra/ci.yaml`) are not applied by CI; they go through the AWS connector (AWS sign-in from claude.ai, valid
12 hours), where binary uploads go to S3 with a presigned URL.

The owner is often on a phone: do the work, keep instructions to him minimal, and talk to him in Spanish.

## How the owner wants this run

- **Coordinator delegates.** The main session plans, briefs and reviews; implementation, research and long reads
  go to subagents, with the model and effort chosen per task. Budget is not a constraint; the coordinator's
  context is. (Owner, 3 Dec 2026.)
- **This is a proof of concept.** Messy, non-modular code and rough edges are accepted for now.
- **Before real development starts, stop and plan**: language and architecture, modules, the CI/CD pipeline,
  the views, behaviour across screen sizes, typography, colours, images and other assets. Nothing of the real
  build starts before that plan is agreed with the owner.
- **Deploys go through CI/CD.** Done with GitHub OIDC. The game's docs say the organisation's SCP denies the
  OIDC provider; as of 3 Dec 2026 no attached SCP denies it, and creating the provider and role worked.
- **Issues**: the owner's partner files issues with the Spanish templates; the coordinator reads and resolves them.

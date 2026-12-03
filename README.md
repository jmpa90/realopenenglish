# Real Open English

Free, AI-assisted, highly personalised English learning site.

Current state: static proof of concept (`index.html`). Open it in a browser; sign-in and the AI tutor are simulated, and the profile is stored in the browser only.

## Layout

- `index.html`: the page. Opened as a local file it runs as a demo; served from the site it uses real accounts.
- `backend/app.py`: login (Google) and profile API, a single Lambda. Tests: `cd backend && python3 -m unittest test_app`.
- `infra/site.yaml`, `infra/deploy.sh`: S3 + CloudFront + Lambda + DynamoDB, deployed with one command.
- `docs/google-login.md`: how to turn on Google sign-in.

## Status (3 Dec 2026)

Nothing is deployed yet. Next steps, in order:

1. Deploy to the owner's AWS account (the one that hosts the game; region `us-east-2`), as a separate stack that
   touches no game resource. `infra/deploy.sh` does it with the AWS CLI; with the AWS connector instead, apply
   `infra/site.yaml` and then follow the same steps the script lists (secrets in SSM, API code, page, checks).
   The first real deploy is untested and may need fixes.
2. Turn on Google sign-in (`docs/google-login.md`).
3. Pick the public name and domain ("Tu Inglés" is a placeholder; the repo name is not the brand).
4. Later: a ChatGPT plugin so the spoken class runs inside ChatGPT without copy and paste
   (`reports/Competencia para aprender inglés.md` has the background).

The owner is non-technical-user-facing and often on a phone: do the work, keep instructions to him minimal, and
talk to him in Spanish.

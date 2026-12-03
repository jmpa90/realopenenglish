# Real Open English

Free, AI-assisted, highly personalised English learning site.

Current state: static proof of concept (`index.html`). Open it in a browser; sign-in and the AI tutor are simulated, and the profile is stored in the browser only.

## Layout

- `index.html`: the page. Opened as a local file it runs as a demo; served from the site it uses real accounts.
- `backend/app.py`: login (Google) and profile API, a single Lambda. Tests: `cd backend && python3 -m unittest test_app`.
- `infra/site.yaml`, `infra/deploy.sh`: S3 + CloudFront + Lambda + DynamoDB, deployed with one command.
- `docs/google-login.md`: how to turn on Google sign-in.

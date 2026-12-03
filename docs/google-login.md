# Turning on Google sign-in

The login service is already deployed with the site. It stays off until it has a Google OAuth client.

1. Run `infra/deploy.sh` once. Its last line prints the redirect URI, of the form
   `https://<site address>/auth/google/callback`.
2. In Google Cloud Console, create a project for this site (so the consent screen shows this site's name, not
   another project's).
3. **APIs & Services → OAuth consent screen**: user type External, app name, support email. Scopes: `openid`,
   `email`, `profile`. While the app is in "Testing", add each learner's Google address as a test user; publish
   it later to let anyone in.
4. **APIs & Services → Credentials → Create credentials → OAuth client ID**: type "Web application". Under
   "Authorised redirect URIs" add the URI from step 1.
5. Store the two values in AWS (region `us-east-2`). Run these on your own machine so the secret never goes
   through chat:

   ```
   aws ssm put-parameter --name /realopenenglish/google-client-id --type String --value "<client id>"
   aws ssm put-parameter --name /realopenenglish/google-client-secret --type SecureString --value "<client secret>"
   ```

6. Within five minutes `https://<site address>/auth/providers` answers `{"providers": ["google"]}` and the
   button on the page works.

When a domain is attached, update `/realopenenglish/public-base-url` to the new address and add the new redirect
URI to the OAuth client.

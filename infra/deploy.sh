#!/usr/bin/env bash
# Deploys the site: stack (S3 + CloudFront + Lambda + DynamoDB), API code, page, cache invalidation, smoke checks.
#   infra/deploy.sh
# Credentials: the standard AWS variables or profile. If ROE_AWS_ACCESS_KEY_ID and ROE_AWS_SECRET_ACCESS_KEY are set,
# they are used instead. Secrets are generated into SSM Parameter Store and never printed.
#
# Google sign-in stays off until these two parameters exist (see docs/google-login.md):
#   /realopenenglish/google-client-id       (String)
#   /realopenenglish/google-client-secret   (SecureString)
set -euo pipefail
export AWS_PAGER="" MSYS_NO_PATHCONV=1
export AWS_DEFAULT_REGION="${AWS_DEFAULT_REGION:-us-east-2}"
if [[ -n "${ROE_AWS_ACCESS_KEY_ID:-}" ]]; then
  export AWS_ACCESS_KEY_ID="$ROE_AWS_ACCESS_KEY_ID" AWS_SECRET_ACCESS_KEY="$ROE_AWS_SECRET_ACCESS_KEY"
  unset AWS_SESSION_TOKEN AWS_PROFILE
fi
STACK="${ROE_STACK:-realopenenglish-site}"
SSM=/realopenenglish
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PY="$(command -v python3 || command -v python)"
log() { printf '[deploy] %s\n' "$*"; }

aws sts get-caller-identity --query Account --output text >/dev/null || { echo "No valid AWS credentials." >&2; exit 1; }

have() { aws ssm get-parameter --name "$SSM/$1" --query Parameter.Name --output text >/dev/null 2>&1; }
secret() { # secret <name>: creates a random SecureString once; never prints it
  have "$1" || aws ssm put-parameter --name "$SSM/$1" --type SecureString --tags Key=project,Value=realopenenglish \
    --value "$("$PY" -c 'import secrets; print(secrets.token_urlsafe(48))')" >/dev/null
}
secret session-key
secret origin-secret
# The daily reminder's VAPID signing key (docs/pwa.md): a P-256 private scalar, base64url, made once and never printed.
# Never replaced on a later run: a new key would silence every phone that turned the reminder on.
have vapid-private-key || aws ssm put-parameter --name "$SSM/vapid-private-key" --type SecureString --tags Key=project,Value=realopenenglish \
  --value "$("$PY" -c 'import base64, secrets; n = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551; print(base64.urlsafe_b64encode((secrets.randbelow(n - 1) + 1).to_bytes(32, "big")).rstrip(b"=").decode())')" >/dev/null

log "stack $STACK"
aws cloudformation deploy --stack-name "$STACK" --template-file "$ROOT/infra/site.yaml" \
  --capabilities CAPABILITY_IAM --no-fail-on-empty-changeset --tags project=realopenenglish \
  --parameter-overrides "OriginSecret=$(aws ssm get-parameter --name "$SSM/origin-secret" --with-decryption \
    --query Parameter.Value --output text)" >/dev/null
out() { aws cloudformation describe-stacks --stack-name "$STACK" --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text; }
BUCKET="$(out Bucket)"; DIST="$(out DistributionId)"; FN="$(out Function)"; CF_URL="$(out Url)"

# The public URL decides the OAuth redirect URI. It starts as the CloudFront address; change the parameter when a
# domain is attached.
have public-base-url || aws ssm put-parameter --name "$SSM/public-base-url" --type String --value "$CF_URL" >/dev/null
URL="$(aws ssm get-parameter --name "$SSM/public-base-url" --query Parameter.Value --output text)"

log "API code"
ZIP="$(mktemp -d)/api.zip"
"$PY" - "$ROOT/backend" "$ZIP" "$ROOT/tools" <<'PYEOF'
import sys, zipfile
sys.path.insert(0, sys.argv[3])
from build_mail import write_mail
with zipfile.ZipFile(sys.argv[2], "w", zipfile.ZIP_DEFLATED) as z:
    for name in ("app.py", "interest.py", "push.py", "metrics.py", "dashboard.py"):
        z.write(f"{sys.argv[1]}/{name}", name)
    write_mail(z)
    z.writestr("index.py", "from app import handler\n")
PYEOF
aws lambda update-function-code --function-name "$FN" --zip-file "fileb://$ZIP" >/dev/null
aws lambda wait function-updated --function-name "$FN"

log "lesson generator worker (off until /realopenenglish/anthropic-api-key holds a key; docs/lesson-generator.md)"
have anthropic-api-key || aws ssm put-parameter --name "$SSM/anthropic-api-key" --type SecureString --value unset \
  --tags Key=project,Value=realopenenglish >/dev/null
# Only for a key that is not scoped to a workspace; never overwritten once it exists.
have anthropic-workspace-id || aws ssm put-parameter --name "$SSM/anthropic-workspace-id" --type String --value unset \
  --tags Key=project,Value=realopenenglish >/dev/null
WZIP="$(mktemp -d)/worker.zip"
"$PY" "$ROOT/tools/build_worker.py" "$WZIP" >/dev/null
aws lambda update-function-code --function-name "$(out WorkerFunction)" --zip-file "fileb://$WZIP" >/dev/null
aws lambda wait function-updated --function-name "$(out WorkerFunction)"

log "email (off until /realopenenglish/mail-from holds a sender; docs/email.md)"
have mail-from || aws ssm put-parameter --name "$SSM/mail-from" --type String --value unset \
  --tags Key=project,Value=realopenenglish >/dev/null
MZIP="$(mktemp -d)/mail.zip"
"$PY" "$ROOT/tools/build_mail.py" "$MZIP" >/dev/null
aws lambda update-function-code --function-name realopenenglish-mail --zip-file "fileb://$MZIP" >/dev/null
aws lambda wait function-updated --function-name realopenenglish-mail

log "page"
aws s3 cp --only-show-errors "$ROOT/index.html" "s3://$BUCKET/index.html" \
  --content-type "text/html; charset=utf-8" --cache-control "public, max-age=300"
aws cloudfront create-invalidation --distribution-id "$DIST" --paths '/*' --query Invalidation.Id --output text >/dev/null

fail=0
for path in / /auth/providers; do
  code="$(curl -s -o /dev/null -w '%{http_code}' "$URL$path")"
  printf '  %s  %s\n' "$code" "$URL$path"
  [[ "$code" == 200 ]] || fail=1
done
log "Google sign-in: $(curl -s "$URL/auth/providers")"
log "OAuth redirect URI to register in Google: $URL/auth/google/callback"
[[ $fail == 0 ]]

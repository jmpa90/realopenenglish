#!/usr/bin/env bash
# Deploys the static site: creates or updates the stack, uploads index.html, invalidates the cache.
#   infra/deploy.sh
# Credentials: the standard AWS variables or profile. If ROE_AWS_ACCESS_KEY_ID and
# ROE_AWS_SECRET_ACCESS_KEY are set, they are used instead. Nothing secret is printed.
set -euo pipefail
export AWS_PAGER=""
export AWS_DEFAULT_REGION="${AWS_DEFAULT_REGION:-us-east-2}"
if [[ -n "${ROE_AWS_ACCESS_KEY_ID:-}" ]]; then
  export AWS_ACCESS_KEY_ID="$ROE_AWS_ACCESS_KEY_ID" AWS_SECRET_ACCESS_KEY="$ROE_AWS_SECRET_ACCESS_KEY"
  unset AWS_SESSION_TOKEN AWS_PROFILE
fi
STACK="${ROE_STACK:-realopenenglish-site}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

aws sts get-caller-identity --query Account --output text >/dev/null || { echo "No valid AWS credentials." >&2; exit 1; }
aws cloudformation deploy --stack-name "$STACK" --template-file "$ROOT/infra/site.yaml" \
  --no-fail-on-empty-changeset --tags project=realopenenglish
out() { aws cloudformation describe-stacks --stack-name "$STACK" --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text; }
BUCKET="$(out Bucket)"; DIST="$(out DistributionId)"; URL="$(out Url)"

aws s3 cp --only-show-errors "$ROOT/index.html" "s3://$BUCKET/index.html" \
  --content-type "text/html; charset=utf-8" --cache-control "public, max-age=300"
aws cloudfront create-invalidation --distribution-id "$DIST" --paths '/*' --query Invalidation.Id --output text >/dev/null
code="$(curl -s -o /dev/null -w '%{http_code}' "$URL/")"
echo "$code $URL"
[[ "$code" == 200 ]]

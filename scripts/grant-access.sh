#!/usr/bin/env bash
# Lets your own Google account open Folio. Run it after turning on Identity-Aware Proxy.
# Usage: bash scripts/grant-access.sh PROJECT_ID [REGION]
set -euo pipefail
PROJECT=${1:?Usage: grant-access.sh PROJECT_ID [REGION]}
REGION=${2:-europe-west2}
OWNER=$(gcloud config get-value account 2>/dev/null)
export CLOUDSDK_CORE_PROJECT="$PROJECT"
gcloud iap web add-iam-policy-binding --member="user:$OWNER" --role=roles/iap.httpsResourceAccessor \
  --region="$REGION" --resource-type=cloud-run --service=folio >/dev/null
echo "Open $(gcloud run services describe folio --region="$REGION" --format='value(status.url)') and sign in as $OWNER."

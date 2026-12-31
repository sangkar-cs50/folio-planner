#!/usr/bin/env bash
# Deploys Folio to your own Google Cloud project. Run it in Google Cloud Shell.
# Usage: bash scripts/deploy.sh PROJECT_ID SPREADSHEET_ID [REGION] [YEAR]
set -euo pipefail
PROJECT=${1:?Usage: deploy.sh PROJECT_ID SPREADSHEET_ID [REGION] [YEAR]}
BOOK=${2:?Give the spreadsheet ID: the part of its address between /d/ and /edit}
REGION=${3:-europe-west2}
YEAR=${4:-2027}
SERVICE=folio
[[ "$BOOK" =~ ^[A-Za-z0-9_-]+$ ]] || { echo "Give only the spreadsheet ID, not the whole address."; exit 1; }
[[ "$YEAR" =~ ^20[0-9]{2}$ ]] || { echo "YEAR must look like 2027."; exit 1; }
command -v gcloud >/dev/null || { echo "Run this in Google Cloud Shell."; exit 1; }
OWNER=$(gcloud config get-value account 2>/dev/null)
export CLOUDSDK_CORE_PROJECT="$PROJECT"
NUM=$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')
RUNTIME=folio-run@$PROJECT.iam.gserviceaccount.com
WRITER=folio-sheet@$PROJECT.iam.gserviceaccount.com
BUILDER=folio-build@$PROJECT.iam.gserviceaccount.com
AUDIENCE="/projects/$NUM/locations/$REGION/services/$SERVICE"

cd "$(dirname "$0")/../app"
node test.mjs

echo
echo "Project:     $PROJECT ($REGION)"
echo "Owner:       $OWNER (the only account Folio will accept)"
echo "Spreadsheet: $BOOK"
echo "This turns on Google Cloud services, creates three service accounts and deploys Folio."
echo "Google Cloud charges may apply."
read -rp 'Type DEPLOY to continue: ' ok
[[ "$ok" == DEPLOY ]] || exit 1

gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  iam.googleapis.com iamcredentials.googleapis.com sheets.googleapis.com iap.googleapis.com \
  cloudresourcemanager.googleapis.com

services=$(gcloud run services list --region="$REGION" --format='value(metadata.name)')
if grep -Fxq "$SERVICE" <<< "$services"; then
  label=$(gcloud run services describe "$SERVICE" --region="$REGION" --format='value(metadata.labels.folioplanner)')
  [[ "$label" == yes ]] || { echo "Another service is already called $SERVICE. Stopped."; exit 1; }
else
  for account in folio-run folio-sheet folio-build; do
    gcloud iam service-accounts describe "$account@$PROJECT.iam.gserviceaccount.com" >/dev/null 2>&1 ||
      gcloud iam service-accounts create "$account" --display-name="Folio planner $account"
  done
  gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$BUILDER" \
    --role=roles/run.builder --condition=None --quiet >/dev/null
  gcloud iam service-accounts add-iam-policy-binding "$WRITER" --member="serviceAccount:$RUNTIME" \
    --role=roles/iam.serviceAccountTokenCreator --condition=None --quiet >/dev/null
  echo "Waiting a minute for the new permissions to take effect..."
  sleep 60
fi

gcloud run deploy "$SERVICE" --source=. --region="$REGION" --service-account="$RUNTIME" \
  --build-service-account="projects/$PROJECT/serviceAccounts/$BUILDER" --no-allow-unauthenticated \
  --labels=folioplanner=yes --max-instances=1 --concurrency=1 --min-instances=0 \
  --set-env-vars="OWNER=$OWNER,BOOK=$BOOK,WRITER=$WRITER,AUDIENCE=$AUDIENCE,YEAR=$YEAR"

cat <<MSG

Deployed. If this was an update, you are finished.
For a first deployment, follow steps 4 to 6 in the README:
  - share the spreadsheet with $WRITER as Editor
  - turn on Identity-Aware Proxy:
    https://console.cloud.google.com/run/detail/$REGION/$SERVICE/security?project=$PROJECT
  - then run: bash scripts/grant-access.sh $PROJECT $REGION
MSG

#!/usr/bin/env bash
# TransMonitor deployment script
# Usage:
#   ./scripts/deploy.sh production   — build and deploy the app
#   ./scripts/deploy.sh maintenance  — put up the maintenance page
#   ./scripts/deploy.sh status       — show what's currently live

set -euo pipefail

BUCKET="transmonitor-prod-static"
REGION="eu-west-1"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

print_flag() {
  echo ""
  echo "  🏳️‍⚧️  TransMonitor Deploy"
  echo ""
}

cmd_production() {
  print_flag
  echo "  Building production bundle..."
  cd "$PROJECT_DIR"
  npm run build

  echo "  Syncing assets to S3..."
  aws s3 sync dist/ "s3://${BUCKET}/" \
    --delete \
    --cache-control "public, max-age=3600" \
    --region "$REGION" \
    --exclude "index.html" \
    --exclude "hansard_trans.db"

  echo "  Uploading index.html (no-cache)..."
  aws s3 cp dist/index.html "s3://${BUCKET}/index.html" \
    --cache-control "no-cache, no-store, must-revalidate" \
    --content-type "text/html" \
    --region "$REGION"

  # Upload Hansard database if it exists
  DB_PATH="$HOME/hansard-scraper/hansard_trans.db"
  if [[ -f "$DB_PATH" ]]; then
    echo "  Uploading Hansard database ($(du -sh "$DB_PATH" | cut -f1))..."
    aws s3 cp "$DB_PATH" "s3://${BUCKET}/hansard_trans.db" \
      --cache-control "public, max-age=86400" \
      --content-type "application/octet-stream" \
      --region "$REGION"
    echo "  ✓ Hansard DB uploaded"
  else
    echo "  ⚠ No Hansard DB found at $DB_PATH — skipping"
  fi

  echo ""
  echo "  ✅ Production deployed → https://trans-news.com"
  echo ""
}

cmd_maintenance() {
  print_flag
  MAINT_FILE="$SCRIPT_DIR/maintenance.html"

  if [[ ! -f "$MAINT_FILE" ]]; then
    echo "  ERROR: $MAINT_FILE not found" >&2
    exit 1
  fi

  aws s3 cp "$MAINT_FILE" "s3://${BUCKET}/index.html" \
    --cache-control "no-cache, no-store, must-revalidate" \
    --content-type "text/html" \
    --region "$REGION"

  echo ""
  echo "  ✅ Maintenance page live → https://trans-news.com"
  echo ""
}

cmd_status() {
  print_flag
  echo "  Checking what's live..."
  CONTENT=$(curl -s --max-time 5 https://trans-news.com/ | head -5)

  if echo "$CONTENT" | grep -q "Coming Soon\|Launching"; then
    echo "  📋 Status: MAINTENANCE PAGE"
  elif echo "$CONTENT" | grep -q "assets"; then
    echo "  🟢 Status: PRODUCTION APP"
  else
    echo "  ❓ Status: UNKNOWN"
  fi
  echo ""
}

case "${1:-}" in
  production|prod|live)   cmd_production ;;
  maintenance|maint|down) cmd_maintenance ;;
  status|check)           cmd_status ;;
  *)
    echo ""
    echo "  Usage: $0 [production|maintenance|status]"
    echo ""
    echo "    production   — build and deploy the app to trans-news.com"
    echo "    maintenance  — switch to maintenance page"
    echo "    status       — check what is currently live"
    echo ""
    exit 1
    ;;
esac

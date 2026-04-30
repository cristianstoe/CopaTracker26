#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SERVICE_NAME="${COPA_SERVICE_NAME:-copatracker26-server}"
HEALTH_URL="${COPA_HEALTH_URL:-http://127.0.0.1:3030/api/v1/health}"
SERVER_ENV_FILE="${COPA_SERVER_ENV_FILE:-/etc/copatracker26/server.env}"

cd "$ROOT_DIR"

step() {
  printf '\n==> %s\n' "$1"
}

step "Installing npm dependencies"
npm install

step "Running TypeScript typecheck (frontend + backend)"
npm run build:server

step "Building frontend for production"
cd apps/web
# Ensure dist is writable by current user (previous deploys may have left root-owned files)
sudo rm -rf dist
VITE_API_URL=/api/v1 npx vite build
cd "$ROOT_DIR"

step "Running database migrations"
if [[ -f "$SERVER_ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$SERVER_ENV_FILE"
  set +a
fi
npm run db:migrate -w apps/server

step "Restarting ${SERVICE_NAME}"
sudo systemctl restart "$SERVICE_NAME"

step "Checking ${SERVICE_NAME} status"
sudo systemctl status "$SERVICE_NAME" --no-pager

step "Checking backend health at ${HEALTH_URL}"
curl -f -i "$HEALTH_URL"

step "Deploy complete"

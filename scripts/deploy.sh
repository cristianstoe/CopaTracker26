#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SERVICE_NAME="${COPA_SERVICE_NAME:-copatracker26-server}"
HEALTH_URL="${COPA_HEALTH_URL:-http://127.0.0.1:3030/api/v1/health}"
SERVER_ENV_FILE="${COPA_SERVER_ENV_FILE:-/etc/copatracker26/server.env}"
SKIP_DOCKER_DB="${COPA_SKIP_DOCKER_DB:-0}"
SKIP_MIGRATIONS="${COPA_SKIP_MIGRATIONS:-0}"
MIGRATIONS_MODE="${COPA_MIGRATIONS_MODE:-auto}"

cd "$ROOT_DIR"

step() {
  printf '\n==> %s\n' "$1"
}

if [[ -f "$SERVER_ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$SERVER_ENV_FILE"
  set +a
fi

uses_local_postgres() {
  local url="${DATABASE_URL:-}"
  [[ -z "$url" ]] && return 0
  [[ "$url" == *"@127.0.0.1:"* || "$url" == *"@localhost:"* || "$url" == *"@postgres:"* ]]
}

step "Installing npm dependencies"
npm install --include=dev --legacy-peer-deps

step "Running TypeScript typecheck (frontend + backend)"
npm run build:server

step "Building frontend for production"
cd apps/web
# Ensure dist is writable by current user (previous deploys may have left root-owned files)
sudo rm -rf dist
VITE_API_URL=/api/v1 VITE_TIKTOK_PIXEL_ID="${VITE_TIKTOK_PIXEL_ID:-}" npx vite build
cd "$ROOT_DIR"

if [[ "$SKIP_DOCKER_DB" == "1" ]]; then
  step "Skipping local PostgreSQL container (COPA_SKIP_DOCKER_DB=1)"
elif uses_local_postgres; then
  step "Starting PostgreSQL container"
  docker compose up -d postgres
  for attempt in {1..20}; do
    if docker compose exec -T postgres pg_isready -U "${POSTGRES_USER:-copatracker26}" -d "${POSTGRES_DB:-copatracker26}"; then
      break
    fi
    if [[ "$attempt" == "20" ]]; then
      echo "PostgreSQL did not become ready in time" >&2
      exit 1
    fi
    sleep 2
  done
else
  step "Skipping local PostgreSQL container (remote DATABASE_URL detected)"
fi

if [[ "$SKIP_MIGRATIONS" == "1" ]]; then
  step "Skipping database migrations (COPA_SKIP_MIGRATIONS=1)"
elif [[ "$MIGRATIONS_MODE" == "skip" ]]; then
  step "Skipping database migrations (COPA_MIGRATIONS_MODE=skip)"
elif [[ "$MIGRATIONS_MODE" == "auto" ]] && ! uses_local_postgres; then
  step "Checking remote database schema"
  if npm run db:check-schema; then
    step "Skipping database migrations (remote schema already satisfies deploy requirements)"
  else
    step "Remote schema check failed; running database migrations"
    npm run db:migrate -w apps/server
  fi
else
  step "Running database migrations"
  npm run db:migrate -w apps/server
fi

step "Restarting ${SERVICE_NAME}"
sudo systemctl restart "$SERVICE_NAME"

step "Checking ${SERVICE_NAME} status"
sudo systemctl status "$SERVICE_NAME" --no-pager

step "Checking backend health at ${HEALTH_URL}"
for attempt in {1..20}; do
  if curl -f -i "$HEALTH_URL"; then
    break
  fi

  if [[ "$attempt" == "20" ]]; then
    echo "Backend health check did not pass in time" >&2
    exit 1
  fi

  sleep 1
done

step "Deploy complete"

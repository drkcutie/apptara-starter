#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$repo_root"

export COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-apptara-e2e}"
export DATABASE_PORT="${DATABASE_PORT:-5432}"
export API_PORT="${API_PORT:-8080}"
export WEB_PORT="${WEB_PORT:-3000}"
export AUTH_DEV_PORT="${AUTH_DEV_PORT:-8081}"
export APP_ENV="local"
export DATABASE_URL="postgres://apptara:apptara@localhost:$DATABASE_PORT/apptara"
export AUTH_DEV_URL="http://localhost:$AUTH_DEV_PORT"
export WEB_URL="http://localhost:$WEB_PORT"
export VERIFY_API_URL="http://localhost:$API_PORT"
export SEED_ADMIN_PASSWORD="${SEED_ADMIN_PASSWORD:-e2e-admin-password}"
export SEED_MEMBER_PASSWORD="${SEED_MEMBER_PASSWORD:-e2e-member-password}"
export AGENT_DB_READONLY_USER="${AGENT_DB_READONLY_USER:-agent_readonly}"
export AGENT_DB_READONLY_PASSWORD="${AGENT_DB_READONLY_PASSWORD:-e2e-readonly-password}"

compose=(docker compose --env-file /dev/null -f compose.yml -f compose.dev.yml)

cleanup() {
  if [[ "${E2E_KEEP_STACK:-}" != "true" ]]; then
    "${compose[@]}" down --volumes --remove-orphans >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

if ! "${compose[@]}" up --build --detach --wait --wait-timeout 300; then
  "${compose[@]}" ps --all >&2 || true
  "${compose[@]}" logs --no-color --tail 40 >&2 || true
  exit 1
fi

pnpm --filter @repo/verify exec playwright install chromium
pnpm seed
pnpm --filter @repo/verify e2e

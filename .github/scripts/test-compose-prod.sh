#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$repo_root"

export COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-apptara-prod-test}"
export HTTP_PORT="${HTTP_PORT:-8080}"
export HTTPS_PORT="${HTTPS_PORT:-8443}"
export IMAGE_REPOSITORY="apptara-prod-test"
export IMAGE_TAG="local"
export SITE_ADDRESS="localhost"
export POSTGRES_USER="apptara"
export POSTGRES_PASSWORD="prod-test-password"
export POSTGRES_DB="apptara"
export DATABASE_URL="postgres://apptara:prod-test-password@postgres:5432/apptara"
export AUTH_JWKS_URL="https://auth.invalid/.well-known/jwks.json"
export AUTH_ISSUER="apptara-prod-test"
export AUTH_AUDIENCE="apptara-api"
export AUTH_SIGN_IN_URL="https://auth.invalid/token"

work_dir="$(mktemp -d)"
compose=(docker compose --env-file /dev/null -f compose.yml -f compose.prod.yml)

cleanup() {
  "${compose[@]}" down --volumes --remove-orphans >/dev/null 2>&1 || true
  rm -rf "$work_dir"
}
trap cleanup EXIT

fail() {
  echo "FAIL: $1" >&2
  "${compose[@]}" ps --all >&2 || true
  "${compose[@]}" logs --no-color --tail 40 >&2 || true
  exit 1
}

pass() {
  echo "PASS: $1"
}

if [[ "${SKIP_IMAGE_BUILD:-}" != "true" ]]; then
  docker build --file apps/api/Dockerfile --tag "$IMAGE_REPOSITORY-api:$IMAGE_TAG" .
  docker build --file apps/web/Dockerfile --tag "$IMAGE_REPOSITORY-web:$IMAGE_TAG" .
fi

"${compose[@]}" config --quiet || fail "compose.yml + compose.prod.yml is not a valid Compose file"
if "${compose[@]}" config --services | grep --quiet --line-regexp seed; then
  fail "the prod stack must not contain the seed service"
fi
pass "prod Compose file is valid and has no seed service"

"${compose[@]}" up --detach --wait --wait-timeout 180 || fail "prod stack did not become healthy"
pass "prod stack started with migrate gating the API"

"${compose[@]}" exec -T caddy cat /data/caddy/pki/authorities/local/root.crt >"$work_dir/root.crt" \
  || fail "Caddy did not create a local certificate authority"

redirect_status="$(curl --silent --output /dev/null --write-out '%{http_code}' "http://localhost:$HTTP_PORT/notes")"
[[ "$redirect_status" == "308" ]] || fail "plain HTTP returned $redirect_status, expected a 308 redirect to HTTPS"
pass "plain HTTP redirects to HTTPS"

api_status="$(curl --silent --output "$work_dir/api-body.json" --write-out '%{http_code}' --cacert "$work_dir/root.crt" "https://localhost:$HTTPS_PORT/api/notes")" \
  || fail "GET https://localhost:$HTTPS_PORT/api/notes failed"
api_body="$(cat "$work_dir/api-body.json")"
[[ "$api_status" == "401" && "$api_body" == *"bearer token"* ]] \
  || fail "/api/notes without a token returned $api_status: $api_body"
pass "HTTPS /api/notes reaches the API, which asks for a bearer token: $api_body"

web_body="$(curl --silent --show-error --fail --location --cacert "$work_dir/root.crt" "https://localhost:$HTTPS_PORT/")" \
  || fail "GET https://localhost:$HTTPS_PORT/ failed"
[[ "$web_body" == *"<h1>Sign in</h1>"* ]] || fail "the web app did not render the sign-in page over HTTPS"
pass "HTTPS / reaches the web app and asks a signed-out visitor to sign in"

"${compose[@]}" exec -T postgres sh -c 'pg_dump --format=custom --username="$POSTGRES_USER" "$POSTGRES_DB"' >"$work_dir/backup.dump" \
  || fail "pg_dump inside the postgres service failed"
.github/scripts/verify-backup.sh "$work_dir/backup.dump" || fail "the backup did not restore"
pass "a backup taken from the prod stack restores into a scratch database"

"${compose[@]}" down --volumes --remove-orphans
"${compose[@]}" up --detach --wait postgres || fail "postgres did not start"
"${compose[@]}" exec -T postgres psql --host=127.0.0.1 --username="$POSTGRES_USER" --dbname="$POSTGRES_DB" --quiet --command \
  "CREATE TABLE _sqlx_migrations (version BIGINT PRIMARY KEY, description TEXT NOT NULL, installed_on TIMESTAMPTZ NOT NULL DEFAULT now(), success BOOLEAN NOT NULL, checksum BYTEA NOT NULL, execution_time BIGINT NOT NULL); INSERT INTO _sqlx_migrations VALUES (20261207000000, 'notes create table', now(), true, '\\x00', 0);" \
  || fail "could not plant a modified migration"
if "${compose[@]}" up --detach --wait --wait-timeout 120; then
  fail "the stack started although migrate failed"
fi
api_state="$("${compose[@]}" ps --all --format '{{.State}}' api)"
[[ "$api_state" != "running" ]] || fail "the API is running although migrate failed"
pass "the API does not start when migrate fails (api state: ${api_state:-not created})"

echo "All prod Compose checks passed"

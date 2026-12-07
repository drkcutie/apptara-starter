#!/usr/bin/env bash
set -euo pipefail

dump_file="${1:?usage: verify-backup.sh <pg_dump custom-format file>}"
container="apptara-restore-check-$$"

cleanup() {
  docker rm --force --volumes "$container" >/dev/null 2>&1 || true
}
trap cleanup EXIT

docker run --detach --name "$container" \
  --env POSTGRES_USER=restore --env POSTGRES_PASSWORD=restore --env POSTGRES_DB=restore \
  --health-cmd "pg_isready --username=restore --dbname=restore --host=127.0.0.1" \
  --health-interval 1s --health-retries 60 \
  postgres:19.0-trixie >/dev/null

until [[ "$(docker inspect --format '{{.State.Health.Status}}' "$container")" == "healthy" ]]; do
  if [[ "$(docker inspect --format '{{.State.Running}}' "$container")" != "true" ]]; then
    echo "scratch database exited before becoming healthy" >&2
    exit 1
  fi
  sleep 1
done

docker exec --interactive "$container" pg_restore --username=restore --dbname=restore --no-owner --exit-on-error <"$dump_file"

applied_migrations="$(docker exec "$container" psql --username=restore --dbname=restore --tuples-only --no-align \
  --command "SELECT count(*) FROM _sqlx_migrations WHERE success")"
if [[ "$applied_migrations" -lt 1 ]]; then
  echo "restored database has no applied migrations" >&2
  exit 1
fi
echo "backup restored: $applied_migrations migrations applied"

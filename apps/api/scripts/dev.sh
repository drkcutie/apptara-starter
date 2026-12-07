#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
cd "$repo_root"

compose=(docker compose -f compose.yml -f compose.dev.yml)

trap '"${compose[@]}" stop' EXIT

"${compose[@]}" up --build --detach --wait --wait-timeout 300 api
if ! pnpm seed; then
  echo "pnpm seed failed, so there are no test accounts or seeded Notes yet. Fix the error above (usually a missing .env.local), then run pnpm seed." >&2
fi
"${compose[@]}" logs --follow api

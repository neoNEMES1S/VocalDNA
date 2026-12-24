#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
export VD_DB_PASSWORD="$(openssl rand -hex 24)"
export VD_REDIS_PASSWORD="$(openssl rand -hex 24)"
export COMPOSE_PROJECT_NAME="vd-test-$(openssl rand -hex 8)"
stack() { docker compose -f compose.yaml -p "$COMPOSE_PROJECT_NAME" "$@"; }
trap 'stack down -v --remove-orphans' EXIT
stack build api
stack up -d --no-build api worker beat
stack run --rm --no-deps api python -m services.migrate
stack run --rm --no-deps api python -m services.check_stack || {
  stack logs --tail 20 api worker
  exit 1
}

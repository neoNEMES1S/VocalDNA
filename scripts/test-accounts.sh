#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
export VD_DB_PASSWORD="$(openssl rand -hex 24)"
export VD_REDIS_PASSWORD="$(openssl rand -hex 24)"
export COMPOSE_PROJECT_NAME="vd-ui-$(openssl rand -hex 8)"
stack() { docker compose -f compose.yaml -f compose.review.yaml -p "$COMPOSE_PROJECT_NAME" "$@"; }
trap 'stack down -v --remove-orphans; unset VD_ACCOUNT_REVIEW; npm run build' EXIT
stack build api
stack up -d --no-build api worker beat
export VD_ACCOUNT_REVIEW=1
npm run build
node node_modules/@playwright/test/cli.js test -c tests/account.config.ts

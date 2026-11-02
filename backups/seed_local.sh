#!/usr/bin/env bash
set -euo pipefail

if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  . ./.env
  set +a
fi

[ -n "${DATABASE_URL:-}" ] || {
  echo "DATABASE_URL is not set. Add it to .env or export it first."
  exit 1
}

[ -f migrations/postgres_seed.sql ] || {
  echo "Missing migrations/postgres_seed.sql, run 'npm run etl' first"
  exit 1
}

echo "Applying PostgreSQL schema..."
npm run pg:schema

echo "Loading generated seed chunks..."
npm run pg:seed

echo "lemmas:    $(bash scripts/psql.sh -Atc 'SELECT COUNT(*) FROM lemmas;')"
echo "baku_map:  $(bash scripts/psql.sh -Atc 'SELECT COUNT(*) FROM baku_map;')"

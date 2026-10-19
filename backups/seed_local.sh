#!/usr/bin/env bash
set -euo pipefail

SEED=build_sql/seed_0001.sql
[ -f "$SEED" ] || { echo "Missing $SEED, run 'npm run etl' first"; exit 1; }

echo "Reset local D1..."
rm -rf .wrangler/state
npm run d1:schema

DB=$(ls .wrangler/state/v3/d1/miniflare-D1DatabaseObject/*.sqlite | grep -v metadata | head -n 1)
echo "Loading into $DB"

( echo "PRAGMA synchronous=OFF; PRAGMA journal_mode=MEMORY; BEGIN;"
  cat "$SEED"
  echo "COMMIT;" ) | sqlite3 -bail "$DB" > /dev/null

sqlite3 "$DB" "PRAGMA journal_mode=WAL;" > /dev/null
echo "lemmas:     $(sqlite3 "$DB" 'SELECT COUNT(*) FROM lemmas;')"
echo "lemmas_fts: $(sqlite3 "$DB" 'SELECT COUNT(*) FROM lemmas_fts;')"
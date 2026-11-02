#!/usr/bin/env bash
# Loads .env (if present) and runs psql with the project DATABASE_URL.
# Usage: bash scripts/psql.sh -v ON_ERROR_STOP=1 -f ./schema/postgres_schema.sql
set -euo pipefail

if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  . ./.env
  set +a
fi

if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL is not set. Add it to .env or export it first." >&2
  exit 1
fi

# psql does not read DATABASE_URL directly. Export standard PG* variables
# instead of putting the URI (and password) on the command line.
eval "$(DATABASE_URL="$DATABASE_URL" python3 - <<'PY'
import os
import shlex
from urllib.parse import parse_qsl, unquote, urlparse

u = urlparse(os.environ["DATABASE_URL"])
values = {
    "PGHOST": u.hostname or "",
    "PGPORT": str(u.port) if u.port else "",
    "PGUSER": unquote(u.username or ""),
    "PGPASSWORD": unquote(u.password or ""),
    "PGDATABASE": unquote(u.path.lstrip("/")),
    "PGSSLMODE": dict(parse_qsl(u.query)).get("sslmode", ""),
}
for key, value in values.items():
    if value:
        print(f"export {key}={shlex.quote(value)}")
PY
)"

exec psql "$@"

#!/usr/bin/env python3
"""Refresh `src/lib/fallback-corpus.json` from the live PostgreSQL database.

The fallback corpus is only used when Hyperdrive/PostgreSQL is unreachable, but
it must never contain fabricated entries (the old hand-written sample invented
forms such as `integriti`, `kualitet`, and `realitet`). This script keeps the
*existing* slug coverage, drops rows that do not exist in the database, adds a
few everyday headwords, and rewrites every row from real KBBI data.

Usage:
    python3 scripts/refresh_fallback_corpus.py \
        --out ./src/lib/fallback-corpus.json \
        --extra kucing,surga,bintang,tentang
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

EXTRA_SLUGS = ["kucing", "surga", "bintang", "tentang", "integritas", "kualitas", "realitas"]

SELECT_COLUMNS = """
    slug,
    kata,
    lema_raw,
    syllables,
    pelafalan,
    etimologi,
    dasar_slug,
    dasar_kata,
    rhyme_suffix,
    prefix_2,
    prefix_3,
    is_tidak_baku,
    baku_redirect_from AS "baku_RedirectFrom",
    baku_pair_slug AS "baku_PairSlug",
    tags_kelas_json,
    tags_bahasa_json,
    tags_bidang_json,
    tags_ragam_json,
    senses_json,
    relations_json,
    rhymes_json,
    makna_expanded,
    popularity_rank
"""


def load_env() -> None:
    env_file = ROOT / ".env"
    if not env_file.exists():
        return
    for line in env_file.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def psql_json(sql: str) -> list[dict]:
    """Run psql and parse a single JSON aggregate result."""
    from urllib.parse import parse_qsl, unquote, urlparse

    url = urlparse(os.environ["DATABASE_URL"])
    env = {
        **os.environ,
        "PGHOST": url.hostname or "",
        "PGPORT": str(url.port) if url.port else "",
        "PGUSER": unquote(url.username or ""),
        "PGPASSWORD": unquote(url.password or ""),
        "PGDATABASE": unquote(url.path.lstrip("/")),
    }
    sslmode = dict(parse_qsl(url.query)).get("sslmode")
    if sslmode:
        env["PGSSLMODE"] = sslmode

    proc = subprocess.run(
        ["psql", "-At", "-c", sql],
        env=env,
        check=True,
        capture_output=True,
        text=True,
    )
    payload = proc.stdout.strip()
    return json.loads(payload) if payload else []


def sql_literal(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", default="src/lib/fallback-corpus.json")
    parser.add_argument("--extra", default="")
    args = parser.parse_args()

    load_env()
    if not os.environ.get("DATABASE_URL"):
        print("DATABASE_URL is not set (see .env).", file=sys.stderr)
        return 1

    out_path = ROOT / args.out
    existing: list[dict] = []
    if out_path.exists():
        existing = json.loads(out_path.read_text(encoding="utf-8"))

    slugs: list[str] = []
    for row in existing:
        slug = str(row.get("slug") or "").strip()
        if slug and slug not in slugs:
            slugs.append(slug)
    for slug in EXTRA_SLUGS + [s.strip() for s in args.extra.split(",") if s.strip()]:
        if slug not in slugs:
            slugs.append(slug)

    slug_list = ", ".join(sql_literal(s) for s in slugs)
    rows = psql_json(
        f"SELECT coalesce(json_agg(row_to_json(t)), '[]'::json) FROM "
        f"(SELECT {SELECT_COLUMNS} FROM lemmas WHERE slug IN ({slug_list})) t;"
    )
    by_slug = {str(r["slug"]): r for r in rows}

    refreshed: list[dict] = []
    for slug in slugs:
        row = by_slug.get(slug)
        if not row:
            continue
        row["is_tidak_baku"] = 1 if row.get("is_tidak_baku") else 0
        refreshed.append(row)

    out_path.write_text(
        json.dumps(refreshed, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    print(f"Wrote {len(refreshed)} fallback rows ({len(slugs) - len(refreshed)} dropped) -> {out_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

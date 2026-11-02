-- =============================================================================
-- KBBI Edisi VI (v6.1.0) — PostgreSQL + Cloudflare Hyperdrive Schema (v5.0)
-- =============================================================================
-- Apply with: npm run pg:schema
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS lemmas (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  kata TEXT NOT NULL,
  lema_raw TEXT NOT NULL,
  syllables TEXT NOT NULL,
  pelafalan TEXT NOT NULL DEFAULT '',
  etimologi TEXT NOT NULL DEFAULT '',
  dasar_slug TEXT NOT NULL DEFAULT '',
  dasar_kata TEXT NOT NULL DEFAULT '',
  rhyme_suffix TEXT NOT NULL DEFAULT '',
  prefix_2 TEXT NOT NULL DEFAULT '',
  prefix_3 TEXT NOT NULL DEFAULT '',
  is_tidak_baku BOOLEAN NOT NULL DEFAULT FALSE,
  baku_redirect_from TEXT NOT NULL DEFAULT '',
  baku_pair_slug TEXT NOT NULL DEFAULT '',
  tags_kelas_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  tags_bahasa_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  tags_bidang_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  tags_ragam_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  senses_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  relations_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  rhymes_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  makna_raw TEXT NOT NULL DEFAULT '',
  makna_expanded TEXT NOT NULL DEFAULT '',
  popularity_rank INTEGER NOT NULL DEFAULT 100,
  fts_doc tsvector GENERATED ALWAYS AS (
    to_tsvector(
      'simple',
      coalesce(kata, '') || ' ' ||
      coalesce(dasar_kata, '') || ' ' ||
      coalesce(makna_expanded, '')
    )
  ) STORED
);

CREATE INDEX IF NOT EXISTS idx_lemmas_rhyme_valid_rank_slug
  ON lemmas (rhyme_suffix, is_tidak_baku, popularity_rank ASC, slug ASC);

CREATE INDEX IF NOT EXISTS idx_lemmas_prefix2_rank_slug
  ON lemmas (prefix_2, popularity_rank ASC, slug ASC);

CREATE INDEX IF NOT EXISTS idx_lemmas_prefix3_rank_slug
  ON lemmas (prefix_3, popularity_rank ASC, slug ASC);

CREATE INDEX IF NOT EXISTS idx_lemmas_dasar_slug
  ON lemmas (dasar_slug);

CREATE INDEX IF NOT EXISTS idx_lemmas_bidang_gin
  ON lemmas USING GIN (tags_bidang_json jsonb_path_ops);

CREATE INDEX IF NOT EXISTS idx_lemmas_kelas_gin
  ON lemmas USING GIN (tags_kelas_json jsonb_path_ops);

CREATE INDEX IF NOT EXISTS idx_lemmas_kata_trgm
  ON lemmas USING GIN (kata gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_lemmas_fts_gin
  ON lemmas USING GIN (fts_doc);

CREATE TABLE IF NOT EXISTS baku_map (
  id SERIAL PRIMARY KEY,
  pair_slug TEXT NOT NULL UNIQUE,
  baku_slug TEXT NOT NULL,
  baku_kata TEXT NOT NULL,
  tidak_baku_slug TEXT NOT NULL,
  tidak_baku_kata TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_baku_map_tidak_baku_slug
  ON baku_map (tidak_baku_slug);

CREATE INDEX IF NOT EXISTS idx_baku_map_baku_slug
  ON baku_map (baku_slug);

ANALYZE lemmas;
ANALYZE baku_map;

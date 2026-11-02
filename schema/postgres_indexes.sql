-- =============================================================================
-- KBBI VI v5.0 — re-apply PostgreSQL indexes WITHOUT re-seeding 194k rows
-- =============================================================================
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f schema/postgres_indexes.sql
--
-- Use this after restoring a dump, or after `pg_restore` skipped indexes.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_lemmas_rhyme_valid_rank_slug
  ON lemmas (rhyme_suffix, is_tidak_baku, popularity_rank, slug);

CREATE INDEX IF NOT EXISTS idx_lemmas_prefix2_rank_slug
  ON lemmas (prefix_2, is_tidak_baku, popularity_rank, slug);

CREATE INDEX IF NOT EXISTS idx_lemmas_prefix3_rank_slug
  ON lemmas (prefix_3, is_tidak_baku, popularity_rank, slug);

CREATE INDEX IF NOT EXISTS idx_lemmas_dasar_slug
  ON lemmas (dasar_slug, slug);

CREATE INDEX IF NOT EXISTS idx_lemmas_baku_slug
  ON lemmas (is_tidak_baku, slug);

CREATE INDEX IF NOT EXISTS idx_lemmas_bidang_gin
  ON lemmas USING GIN (tags_bidang_json jsonb_path_ops);

CREATE INDEX IF NOT EXISTS idx_lemmas_bidang_norm_gin
  ON lemmas USING GIN (bidang_norm);

CREATE INDEX IF NOT EXISTS idx_lemmas_kelas_gin
  ON lemmas USING GIN (tags_kelas_json jsonb_path_ops);

CREATE INDEX IF NOT EXISTS idx_lemmas_pos_exp_gin
  ON lemmas USING GIN ((jsonb_path_query_array(senses_json, '$[*].pos_expanded ? (@ != "")')) jsonb_path_ops);

CREATE INDEX IF NOT EXISTS idx_lemmas_kata_trgm
  ON lemmas USING GIN (kata gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_lemmas_fts_gin
  ON lemmas USING GIN (fts_doc);

CREATE INDEX IF NOT EXISTS idx_baku_map_tidak_baku_slug
  ON baku_map (tidak_baku_slug);

CREATE INDEX IF NOT EXISTS idx_baku_map_baku_slug
  ON baku_map (baku_slug);

ANALYZE lemmas;
ANALYZE baku_map;

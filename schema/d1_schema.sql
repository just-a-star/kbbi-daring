-- ============================================================================
-- KBBI VI (v6.1.0) Ultra-Low-Read Denormalized D1 Schema (v4.0 + Workers KV)
-- ============================================================================
-- 1. Word Lookups (`/[kata]`):
--    `SELECT * FROM lemmas WHERE slug = ?1 LIMIT 1` -> 1 row read (~0.3ms),
--    cached in Cloudflare Workers KV (`kbbi:v4:lemma:<slug>`) for 0 D1 reads on repeat hits!
-- 2. Rhyme Queries (`/rima/[suku]`):
--    Uses full composite index `idx_lemmas_rhyme_valid_rank_slug` on
--    `(rhyme_suffix, is_tidak_baku, popularity_rank, slug)` so SQLite executes
--    `SEARCH lemmas USING INDEX idx_lemmas_rhyme_valid_rank_slug` with NO temp B-tree sort,
--    and caches the result in Workers KV (`kbbi:v4:rhyme:<suku>`).
-- ============================================================================

PRAGMA foreign_keys = OFF;

DROP TABLE IF EXISTS lemmas;
DROP TABLE IF EXISTS senses;
DROP TABLE IF EXISTS relations;
DROP TABLE IF EXISTS baku_map;
DROP TABLE IF EXISTS trigrams;
DROP TABLE IF EXISTS lemmas_fts;

CREATE TABLE lemmas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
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
  is_tidak_baku INTEGER NOT NULL DEFAULT 0,
  baku_RedirectFrom TEXT NOT NULL DEFAULT '',
  baku_PairSlug TEXT NOT NULL DEFAULT '',
  tags_kelas_json TEXT NOT NULL DEFAULT '[]',
  tags_bahasa_json TEXT NOT NULL DEFAULT '[]',
  tags_bidang_json TEXT NOT NULL DEFAULT '[]',
  tags_ragam_json TEXT NOT NULL DEFAULT '[]',
  senses_json TEXT NOT NULL DEFAULT '[]',
  relations_json TEXT NOT NULL DEFAULT '[]',
  rhymes_json TEXT NOT NULL DEFAULT '[]',
  makna_expanded TEXT NOT NULL DEFAULT '',
  popularity_rank INTEGER NOT NULL DEFAULT 100
);

-- Full composite B-Tree indexes matching exact WHERE + ORDER BY column order (NO partial WHERE clauses!)
CREATE INDEX idx_lemmas_rhyme_valid_rank_slug
ON lemmas (rhyme_suffix, is_tidak_baku, popularity_rank, slug);

CREATE INDEX idx_lemmas_prefix2_rank_slug
ON lemmas (prefix_2, is_tidak_baku, popularity_rank, slug);

CREATE INDEX idx_lemmas_prefix3_rank_slug
ON lemmas (prefix_3, is_tidak_baku, popularity_rank, slug);

CREATE INDEX idx_lemmas_dasar_slug
ON lemmas (dasar_slug, slug);

CREATE INDEX idx_lemmas_baku_slug
ON lemmas (is_tidak_baku, slug);

CREATE VIRTUAL TABLE lemmas_fts USING fts5(
  slug UNINDEXED,
  kata,
  makna_expanded,
  tokenize = 'unicode61 remove_diacritics 2',
  prefix = '3 4'
);

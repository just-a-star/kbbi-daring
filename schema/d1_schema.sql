-- ============================================================================
-- KBBI VI (v6.1.0) Ultra-Low-Read Denormalized D1 Schema (v3.1)
-- ============================================================================
-- 1-Row-Read Design:
-- `senses_json`, `relations_json`, and `rhymes_json` are pre-computed during ETL
-- and embedded directly in `lemmas`. Non-standard (`tidak_baku`) variants and
-- sublemmas (`turunan`, `gabungan_kata`) are also indexed so every word lookup
-- `/[kata]` executes ONLY ONE query:
--   SELECT * FROM lemmas WHERE slug = ?1 LIMIT 1  (1 row read, ~0.3ms!)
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

-- Full covering B-Tree indexes (no partial WHERE clauses that fail with ?1 parameters!)
CREATE INDEX idx_lemmas_prefix2_cov ON lemmas(prefix_2, popularity_rank, slug, kata, syllables);
CREATE INDEX idx_lemmas_prefix3_cov ON lemmas(prefix_3, popularity_rank, slug, kata, syllables);
CREATE INDEX idx_lemmas_rhyme_cov ON lemmas(rhyme_suffix, is_tidak_baku, popularity_rank, slug, kata, syllables);
CREATE INDEX idx_lemmas_dasar_cov ON lemmas(dasar_slug, slug, kata);
CREATE INDEX idx_lemmas_baku_cov ON lemmas(is_tidak_baku, slug, kata, baku_RedirectFrom, baku_PairSlug);

CREATE VIRTUAL TABLE lemmas_fts USING fts5(
  slug UNINDEXED,
  kata,
  makna_expanded,
  tokenize = 'unicode61 remove_diacritics 2',
  prefix = '3 4'
);

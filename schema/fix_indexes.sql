-- ============================================================================
-- Non-Destructive Index Migration for Existing D1 Databases (v4.0)
-- ============================================================================
-- Run this on your existing D1 database WITHOUT re-seeding the 194,675 rows:
--   Local:  npm run d1:fix-indexes
--   Remote: npm run d1:fix-indexes:prod
--
-- Why this fixes the 389.35k rows read on `rhyme_suffix = ?1`:
-- 1. Drops legacy partial indexes (`WHERE rhyme_suffix != ''`) that SQLite skips
--    when given a bound parameter `?1`.
-- 2. Creates `idx_lemmas_rhyme_valid_rank_slug (rhyme_suffix, is_tidak_baku, popularity_rank, slug)`
--    so SQLite satisfies both `WHERE rhyme_suffix = ?1 AND is_tidak_baku = 0` AND
--    `ORDER BY popularity_rank ASC, slug ASC` directly from the index without a temp B-tree sort!
-- ============================================================================

DROP INDEX IF EXISTS idx_lemmas_rhyme;
DROP INDEX IF EXISTS idx_lemmas_prefix2;
DROP INDEX IF EXISTS idx_lemmas_prefix3;
DROP INDEX IF EXISTS idx_lemmas_dasar;
DROP INDEX IF EXISTS idx_lemmas_baku;
DROP INDEX IF EXISTS idx_lemmas_rhyme_cov;
DROP INDEX IF EXISTS idx_lemmas_prefix2_cov;
DROP INDEX IF EXISTS idx_lemmas_prefix3_cov;
DROP INDEX IF EXISTS idx_lemmas_dasar_cov;
DROP INDEX IF EXISTS idx_lemmas_baku_cov;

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

ANALYZE;
PRAGMA optimize;

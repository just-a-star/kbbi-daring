-- =============================================================================
-- Verify the v5.0 PostgreSQL indexes and query plans (Cloudflare Hyperdrive)
-- Run with: npm run pg:verify
-- =============================================================================

SELECT COUNT(*) AS total_lemmas FROM lemmas;
SELECT COUNT(*) AS total_baku_pairs FROM baku_map;

SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename IN ('lemmas', 'baku_map')
ORDER BY indexname;

-- Rhyme lookup: expect an Index Scan on idx_lemmas_rhyme_valid_rank_slug
EXPLAIN (ANALYZE, BUFFERS)
SELECT slug, kata, syllables, pelafalan, makna_expanded
FROM lemmas
WHERE rhyme_suffix = 'tas' AND is_tidak_baku = FALSE
ORDER BY popularity_rank ASC, slug ASC
LIMIT 24;

-- JSONB domain lookup: expect a Bitmap Index Scan on idx_lemmas_bidang_gin
EXPLAIN (ANALYZE, BUFFERS)
SELECT slug, kata
FROM lemmas
WHERE tags_bidang_json @> '["Hukum"]'::jsonb
ORDER BY popularity_rank ASC
LIMIT 24;

-- pg_trgm typo search: expect a Bitmap Index Scan on idx_lemmas_kata_trgm
EXPLAIN (ANALYZE, BUFFERS)
SELECT slug, kata, similarity(kata, 'intgritas') AS sim
FROM lemmas
WHERE kata % 'intgritas'
ORDER BY sim DESC
LIMIT 5;

-- Full-text search: expect a Bitmap Index Scan on idx_lemmas_fts_gin
EXPLAIN (ANALYZE, BUFFERS)
SELECT slug, kata
FROM lemmas
WHERE fts_doc @@ plainto_tsquery('simple', 'bintang')
ORDER BY popularity_rank ASC
LIMIT 5;

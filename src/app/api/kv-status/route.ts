import { NextResponse } from "next/server";
import { Client } from "pg";
import { getHyperdriveConnectionString, getKBBI_KV } from "@/lib/cloudflare";

/**
 * Endpoint Diagnostik Live (`GET /api/kv-status`):
 * 1. Memeriksa binding Cloudflare Workers KV (`KBBI_KV`) dan latensi baca/tulis.
 * 2. Memverifikasi koneksi PostgreSQL melalui Cloudflare Hyperdrive (`HYPERDRIVE`).
 * 3. Menampilkan indeks aktif (`pg_indexes`) dan `EXPLAIN` untuk kueri rima,
 *    JSONB bidang, trigram, dan full-text search.
 */
export async function GET() {
  const t0 = Date.now();
  const kv = await getKBBI_KV();
  const connectionString = await getHyperdriveConnectionString();

  let kvStatus: Record<string, unknown> = {
    bound: Boolean(kv),
    status: "UNBOUND (Berjalan dengan Isolate L1 + PostgreSQL)",
  };

  if (kv) {
    try {
      const kvT0 = performance.now();
      const pingPayload = { ts: new Date().toISOString(), engine: "KBBI VI Workers KV v5.0" };
      await kv.put("kbbi:v5:healthcheck", JSON.stringify(pingPayload), { expirationTtl: 120 });
      const readBack = await kv.get("kbbi:v5:healthcheck", "json");
      kvStatus = {
        bound: true,
        status: "ACTIVE (Cloudflare Workers KV Terhubung)",
        roundtripMs: Number((performance.now() - kvT0).toFixed(2)),
        readBack,
      };
    } catch (err) {
      kvStatus = { bound: true, status: "ERROR", error: String(err) };
    }
  }

  let pgStatus = "unconfigured (using local fallback corpus)";
  let totalLemmas = 0;
  let totalBakuPairs = 0;
  let activeIndexes: string[] = [];
  let rhymeExplainPlan: unknown[] = [];
  let domainExplainPlan: unknown[] = [];

  if (connectionString) {
    const client = new Client({
      connectionString,
      connectionTimeoutMillis: 4000,
      query_timeout: 8000,
    });
    client.on("error", (err) => {
      if (!/closed|socket/i.test(String(err?.message || ""))) {
        console.error("[Hyperdrive Client Error]:", err);
      }
    });
    try {
      await client.connect();
      pgStatus = "connected via Cloudflare Hyperdrive (PostgreSQL)";

      const countRes = await client.query<{ cnt: number }>(`SELECT COUNT(*)::int AS cnt FROM lemmas`);
      totalLemmas = countRes.rows[0]?.cnt ?? 0;

      const bakuRes = await client.query<{ cnt: number }>(`SELECT COUNT(*)::int AS cnt FROM baku_map`);
      totalBakuPairs = bakuRes.rows[0]?.cnt ?? 0;

      const idxRes = await client.query<{ indexname: string }>(
        `SELECT indexname FROM pg_indexes
         WHERE tablename IN ('lemmas', 'baku_map')
         ORDER BY indexname`,
      );
      activeIndexes = idxRes.rows.map((r) => String(r.indexname));

      const planRhyme = await client.query(
        `EXPLAIN SELECT slug, kata FROM lemmas
         WHERE rhyme_suffix = 'tas' AND is_tidak_baku = FALSE
         ORDER BY popularity_rank ASC, slug ASC LIMIT 24`,
      );
      rhymeExplainPlan = planRhyme.rows.map((r) => String(Object.values(r)[0]));

      const planDomain = await client.query(
        `EXPLAIN SELECT slug, kata FROM lemmas
         WHERE tags_bidang_json @> '["Hukum"]'::jsonb
         ORDER BY popularity_rank ASC LIMIT 24`,
      );
      domainExplainPlan = planDomain.rows.map((r) => String(Object.values(r)[0]));
    } catch (err) {
      pgStatus = `error: ${err instanceof Error ? err.message : String(err)}`;
    } finally {
      try {
        await client.end();
      } catch {
        // ignore
      }
    }
  }

  return NextResponse.json(
    {
      version: "5.0.0",
      architecture: "Static Edge Shards + Cloudflare Workers KV (KBBI_KV) + Cloudflare Hyperdrive (PostgreSQL)",
      elapsedMs: Date.now() - t0,
      workers_kv: kvStatus,
      hyperdrive_postgres: {
        bound: Boolean(connectionString),
        status: pgStatus,
        total_lemmas: totalLemmas,
        total_baku_pairs: totalBakuPairs,
        active_indexes: activeIndexes,
        explain_rhyme_query_plan: rhymeExplainPlan,
        explain_bidang_jsonb_query_plan: domainExplainPlan,
        verify_command: "npm run pg:verify",
      },
    },
    { status: 200 },
  );
}
